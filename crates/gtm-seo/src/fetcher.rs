use chrono::Utc;
use gtm_core::{
    CrawledPageSummary, GtmError, GtmResult, SiteSnapshot, SsrfPolicy, VisualTokens,
    is_blocked_ip, normalize_and_validate_url,
};
use regex::Regex;
use reqwest::Client;
use scraper::{Html, Selector};
use std::collections::BTreeSet;
use std::sync::LazyLock;
use std::time::{Duration, Instant};
use url::Url;

static HEX_COLOR_RE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?i)#([0-9a-f]{6})\b").expect("valid regex"));
static FONT_FAMILY_RE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)family=([A-Za-z0-9+_-]+)").expect("valid regex")
});

const USER_AGENT: &str = "Mozilla/5.0 (compatible; AutopilotGTM-Bot/1.0; +https://autopilotgtm.dev/bot)";

async fn verify_host_ips(url: &Url, policy: &SsrfPolicy) -> GtmResult<()> {
    if policy.allow_loopback_for_tests {
        return Ok(());
    }
    let host = url
        .host_str()
        .ok_or_else(|| GtmError::InvalidUrl("missing host".into()))?;
    let port = url.port_or_known_default().unwrap_or(443);
    let addrs = tokio::net::lookup_host((host, port))
        .await
        .map_err(|e| GtmError::Crawl(format!("DNS lookup failed for {host}: {e}")))?;

    let mut found = false;
    for addr in addrs {
        found = true;
        if is_blocked_ip(addr.ip()) {
            return Err(GtmError::SsrfBlocked(format!(
                "host '{host}' resolved to blocked IP {}",
                addr.ip()
            )));
        }
    }
    if !found {
        return Err(GtmError::Crawl(format!("DNS returned no addresses for {host}")));
    }
    Ok(())
}

/// SSRF-safe HTTP GET validating DNS and lexical host rules across every redirect hop.
async fn safe_get(
    client: &Client,
    start_url: &Url,
    policy: &SsrfPolicy,
) -> GtmResult<(Url, u16, u32, String)> {
    let mut current = start_url.clone();
    let started = Instant::now();

    for hop in 0..=policy.max_redirects {
        verify_host_ips(&current, policy).await?;

        let resp = client
            .get(current.clone())
            .header(reqwest::header::USER_AGENT, USER_AGENT)
            .header(
                reqwest::header::ACCEPT,
                "text/html,application/xhtml+xml,text/plain,application/xml;q=0.9,*/*;q=0.8",
            )
            .send()
            .await
            .map_err(|e| GtmError::Crawl(format!("request failed for {current}: {e}")))?;

        let status = resp.status().as_u16();
        if (300..400).contains(&status) {
            if hop == policy.max_redirects {
                return Err(GtmError::Crawl("too many redirects".into()));
            }
            if let Some(loc) = resp.headers().get(reqwest::header::LOCATION)
                && let Ok(loc_str) = loc.to_str()
            {
                let next = current
                    .join(loc_str)
                    .map_err(|e| GtmError::InvalidUrl(format!("bad redirect '{loc_str}': {e}")))?;
                let validated = normalize_and_validate_url(next.as_str(), policy)?;
                current = validated;
                continue;
            }
        }

        let ttfb_ms = started.elapsed().as_millis() as u32;
        let bytes = resp
            .bytes()
            .await
            .map_err(|e| GtmError::Crawl(format!("body read failed for {current}: {e}")))?;
        let capped = if bytes.len() > policy.max_body_bytes {
            &bytes[..policy.max_body_bytes]
        } else {
            &bytes[..]
        };
        let text = String::from_utf8_lossy(capped).into_owned();
        return Ok((current, status, ttfb_ms, text));
    }

    Err(GtmError::Crawl("redirect loop exhausted".into()))
}

pub async fn crawl_site(raw_url: &str, policy: &SsrfPolicy) -> GtmResult<SiteSnapshot> {
    let normalized = normalize_and_validate_url(raw_url, policy)?;
    let domain = normalized
        .host_str()
        .unwrap_or("example.com")
        .trim_start_matches("www.")
        .to_ascii_lowercase();

    let client = Client::builder()
        .redirect(reqwest::redirect::Policy::none())
        .connect_timeout(Duration::from_secs(4))
        .timeout(Duration::from_secs(8))
        .build()
        .map_err(|e| GtmError::Crawl(format!("http client build failed: {e}")))?;

    let (final_url, status, ttfb_ms, html, live_fetched, fetch_note) =
        match safe_get(&client, &normalized, policy).await {
            Ok((u, st, ms, body)) => (u, st, ms, body, true, None),
            Err(GtmError::SsrfBlocked(msg)) => return Err(GtmError::SsrfBlocked(msg)),
            Err(GtmError::InvalidUrl(msg)) => return Err(GtmError::InvalidUrl(msg)),
            Err(e) => {
                // Graceful fail-closed fallback: preserve honest live_fetched=false note
                let note = format!("Live fetch degraded ({e}); synthesized structural baseline for {domain}.");
                let synthetic = format!(
                    "<html><head><title>{domain}</title></head><body><h1>{domain}</h1></body></html>"
                );
                (normalized.clone(), 0, 0, synthetic, false, Some(note))
            }
        };

    let (homepage, mut stack, mut visual_tokens) =
        parse_html_page(normalized.as_str(), final_url.as_str(), status, ttfb_ms, &html);

    let mut robots_txt = None;
    let mut sitemap_url_count = 0u32;
    let mut llms_txt_present = false;
    let mut llms_txt_bytes = 0usize;
    let mut subpages = Vec::new();

    if live_fetched {
        let origin = format!(
            "{}://{}{}",
            final_url.scheme(),
            final_url.host_str().unwrap_or(&domain),
            final_url.port().map(|p| format!(":{p}")).unwrap_or_default()
        );
        let robots_u = Url::parse(&format!("{origin}/robots.txt")).ok();
        let sitemap_u = Url::parse(&format!("{origin}/sitemap.xml")).ok();
        let llms_u = Url::parse(&format!("{origin}/llms.txt")).ok();

        let (r_res, s_res, l_res) = tokio::join!(
            async {
                if let Some(u) = robots_u {
                    safe_get(&client, &u, policy).await.ok()
                } else {
                    None
                }
            },
            async {
                if let Some(u) = sitemap_u {
                    safe_get(&client, &u, policy).await.ok()
                } else {
                    None
                }
            },
            async {
                if let Some(u) = llms_u {
                    safe_get(&client, &u, policy).await.ok()
                } else {
                    None
                }
            }
        );

        if let Some((_, st, _, body)) = r_res
            && (200..300).contains(&st)
        {
            robots_txt = Some(body);
        }
        if let Some((_, st, _, body)) = s_res
            && (200..300).contains(&st)
        {
            sitemap_url_count = body.matches("<loc>").count() as u32;
        }
        if let Some((_, st, _, body)) = l_res
            && (200..300).contains(&st)
            && !body.trim().is_empty()
            && !body.trim_start().starts_with("<!DOCTYPE")
            && !body.trim_start().starts_with("<html")
        {
            llms_txt_present = true;
            llms_txt_bytes = body.len();
        }

        // Crawl up to 3 high-signal internal subpages concurrently (/pricing, /features, /about, /docs)
        let candidate_paths = ["/pricing", "/features", "/about", "/docs"];
        let mut targets = Vec::new();
        for p in candidate_paths {
            if let Ok(u) = Url::parse(&format!("{origin}{p}"))
                && homepage
                    .internal_links
                    .iter()
                    .any(|l| l.to_ascii_lowercase().contains(p))
            {
                targets.push(u);
            }
            if targets.len() >= 3 {
                break;
            }
        }
        if targets.is_empty()
            && let Ok(u) = Url::parse(&format!("{origin}/pricing"))
        {
            targets.push(u);
        }

        let mut join_set = tokio::task::JoinSet::new();
        for t in targets {
            let c = client.clone();
            let p = policy.clone();
            join_set.spawn(async move {
                match safe_get(&c, &t, &p).await {
                    Ok((fu, st, ms, body)) if (200..300).contains(&st) => {
                        Some(parse_html_page(t.as_str(), fu.as_str(), st, ms, &body))
                    }
                    _ => None,
                }
            });
        }
        while let Some(res) = join_set.join_next().await {
            if let Ok(Some((summary, sub_stack, sub_vis))) = res {
                for s in sub_stack {
                    if !stack.contains(&s) {
                        stack.push(s);
                    }
                }
                if visual_tokens.primary_hex.is_none() {
                    visual_tokens.primary_hex = sub_vis.primary_hex;
                }
                subpages.push(summary);
            }
        }
    }

    Ok(SiteSnapshot {
        normalized_url: final_url.to_string(),
        domain,
        live_fetched,
        fetch_note,
        homepage,
        subpages,
        robots_txt,
        sitemap_url_count,
        llms_txt_present,
        llms_txt_bytes,
        detected_stack: stack,
        visual_tokens,
        crawled_at: Utc::now(),
    })
}

/// Deterministic HTML parser stripping `<script>/<style>/<noscript>/<template>/<svg>/<title>`
/// before counting visible words.
pub fn parse_html_page(
    url: &str,
    final_url: &str,
    status_code: u16,
    ttfb_ms: u32,
    html: &str,
) -> (CrawledPageSummary, Vec<String>, VisualTokens) {
    let doc = Html::parse_document(html);
    let sel = |q: &str| Selector::parse(q).ok();

    let title = sel("title")
        .and_then(|s| doc.select(&s).next())
        .map(|el| clean_ws(&el.text().collect::<Vec<_>>().join(" ")))
        .filter(|t| !t.is_empty());

    let mut meta_description = None;
    let mut meta_robots = None;
    let mut og_title = None;
    let mut og_description = None;
    let mut og_image = None;
    let mut twitter_card = None;
    let mut visual_tokens = VisualTokens::default();

    if let Some(meta_sel) = sel("meta") {
        for el in doc.select(&meta_sel) {
            let name = el
                .value()
                .attr("name")
                .or_else(|| el.value().attr("property"))
                .unwrap_or("")
                .to_ascii_lowercase();
            let content = el.value().attr("content").map(clean_ws).unwrap_or_default();
            if content.is_empty() {
                continue;
            }
            match name.as_str() {
                "description" => meta_description = Some(content),
                "robots" => meta_robots = Some(content),
                "og:title" => og_title = Some(content),
                "og:description" => og_description = Some(content),
                "og:image" => og_image = Some(content),
                "twitter:card" => twitter_card = Some(content),
                "theme-color" => visual_tokens.primary_hex = Some(content),
                _ => {}
            }
        }
    }

    let mut canonical = None;
    if let Some(link_sel) = sel("link") {
        for el in doc.select(&link_sel) {
            let rel = el.value().attr("rel").unwrap_or("").to_ascii_lowercase();
            let href = el.value().attr("href").unwrap_or("").trim();
            if href.is_empty() {
                continue;
            }
            if rel.split_whitespace().any(|r| r == "canonical") {
                canonical = Some(resolve_href(final_url, href));
            }
            if rel.contains("icon") && visual_tokens.favicon_url.is_none() {
                visual_tokens.favicon_url = Some(resolve_href(final_url, href));
            }
            if href.contains("fonts.googleapis.com") {
                for cap in FONT_FAMILY_RE.captures_iter(href) {
                    let f = cap[1].replace('+', " ");
                    if !visual_tokens.fonts.contains(&f) && visual_tokens.fonts.len() < 4 {
                        visual_tokens.fonts.push(f);
                    }
                }
            }
        }
    }

    // Extract headings H1..H6
    let mut headings = Vec::new();
    for level in 1u8..=6 {
        if let Some(h_sel) = sel(&format!("h{level}")) {
            for el in doc.select(&h_sel) {
                let txt = clean_ws(&el.text().collect::<Vec<_>>().join(" "));
                if !txt.is_empty() {
                    headings.push((level, txt));
                }
            }
        }
    }

    // Visible text excluding script/style/noscript/template/svg/title
    let visible_text = extract_visible_text(&doc);
    let visible_word_count = visible_text.split_whitespace().count() as u32;
    let excerpt_text: String = visible_text.chars().take(1200).collect();

    // Images & alt hygiene
    let mut images_total = 0u32;
    let mut images_missing_alt = 0u32;
    if let Some(img_sel) = sel("img") {
        for el in doc.select(&img_sel) {
            images_total += 1;
            let role = el.value().attr("role").unwrap_or("");
            let aria_hidden = el.value().attr("aria-hidden").unwrap_or("");
            if role == "presentation" || aria_hidden == "true" {
                continue;
            }
            let alt = el.value().attr("alt").map(str::trim).unwrap_or("");
            if alt.is_empty() {
                images_missing_alt += 1;
            }
            if visual_tokens.logo_url.is_none() {
                let src = el.value().attr("src").unwrap_or("");
                if (src.to_ascii_lowercase().contains("logo")
                    || alt.to_ascii_lowercase().contains("logo"))
                    && !src.is_empty()
                {
                    visual_tokens.logo_url = Some(resolve_href(final_url, src));
                }
            }
        }
    }

    // CTAs & links
    let mut cta_texts = Vec::new();
    let mut internal_links_set = BTreeSet::new();
    let mut social_links_set = BTreeSet::new();
    let base_host = Url::parse(final_url)
        .ok()
        .and_then(|u| u.host_str().map(|h| h.trim_start_matches("www.").to_ascii_lowercase()))
        .unwrap_or_default();

    if let Some(btn_sel) = sel("button, a") {
        for el in doc.select(&btn_sel) {
            let txt = clean_ws(&el.text().collect::<Vec<_>>().join(" "));
            let tag = el.value().name();
            if (tag == "button" || is_cta_text(&txt))
                && !txt.is_empty()
                && txt.len() <= 48
                && !cta_texts.contains(&txt)
                && cta_texts.len() < 12
            {
                cta_texts.push(txt);
            }
            if let Some(href) = el.value().attr("href") {
                let resolved = resolve_href(final_url, href);
                let lower = resolved.to_ascii_lowercase();
                if lower.contains("x.com/")
                    || lower.contains("twitter.com/")
                    || lower.contains("linkedin.com/")
                    || lower.contains("github.com/")
                    || lower.contains("youtube.com/")
                    || lower.contains("tiktok.com/")
                {
                    social_links_set.insert(resolved.clone());
                } else if let Ok(u) = Url::parse(&resolved)
                    && let Some(h) = u.host_str()
                    && h.trim_start_matches("www.").eq_ignore_ascii_case(&base_host)
                {
                    internal_links_set.insert(resolved);
                }
            }
        }
    }

    // Form field count
    let form_field_count = sel("form input, form textarea, form select")
        .map(|s| {
            doc.select(&s)
                .filter(|el| el.value().attr("type").unwrap_or("text") != "hidden")
                .count() as u32
        })
        .unwrap_or(0);

    // JSON-LD extraction & validation
    let mut jsonld_types = Vec::new();
    let mut jsonld_errors = Vec::new();
    if let Some(ld_sel) = sel(r#"script[type="application/ld+json"]"#) {
        for el in doc.select(&ld_sel) {
            let raw = el.text().collect::<Vec<_>>().join("");
            match serde_json::from_str::<serde_json::Value>(raw.trim()) {
                Ok(val) => collect_jsonld_types(&val, &mut jsonld_types),
                Err(e) => jsonld_errors.push(format!("Invalid JSON-LD block: {e}")),
            }
        }
    }

    // Detect martech & framework stack (18 signatures)
    let html_lower = html.to_ascii_lowercase();
    let stack_sigs: &[(&str, &str)] = &[
        ("googletagmanager.com", "Google Tag Manager"),
        ("gtag(", "Google Analytics 4"),
        ("posthog", "PostHog"),
        ("plausible.io", "Plausible"),
        ("cdn.segment.com", "Segment"),
        ("hs-scripts.com", "HubSpot"),
        ("intercom", "Intercom"),
        ("clarity.ms", "Microsoft Clarity"),
        ("connect.facebook.net", "Meta Pixel"),
        ("snap.licdn.com", "LinkedIn Insight"),
        ("analytics.tiktok.com", "TikTok Pixel"),
        ("js.stripe.com", "Stripe"),
        ("sentry.io", "Sentry"),
        ("challenges.cloudflare.com/turnstile", "Cloudflare Turnstile"),
        ("/_next/static", "Next.js"),
        ("webflow.com", "Webflow"),
        ("wp-content", "WordPress"),
        ("cdn.shopify.com", "Shopify"),
    ];
    let mut stack = Vec::new();
    for (needle, label) in stack_sigs {
        if html_lower.contains(needle) {
            stack.push((*label).to_string());
        }
    }

    // Extract dominant hex color hints if theme-color absent
    if visual_tokens.primary_hex.is_none() {
        for cap in HEX_COLOR_RE.captures_iter(html) {
            let hex_val = format!("#{}", cap[1].to_ascii_uppercase());
            if !matches!(
                hex_val.as_str(),
                "#FFFFFF" | "#000000" | "#FAFAFA" | "#F5F5F5" | "#111111" | "#333333"
            ) {
                if visual_tokens.primary_hex.is_none() {
                    visual_tokens.primary_hex = Some(hex_val);
                } else if visual_tokens.accent_hex.is_none() {
                    visual_tokens.accent_hex = Some(hex_val);
                    break;
                }
            }
        }
    }

    let needs_js_verification = visible_word_count < 150
        && (html_lower.contains("id=\"__next\"")
            || html_lower.contains("id=\"root\"")
            || html_lower.contains("id=\"app\""));

    let summary = CrawledPageSummary {
        url: url.to_string(),
        final_url: final_url.to_string(),
        status_code,
        ttfb_ms,
        payload_bytes: html.len(),
        title,
        meta_description,
        canonical,
        meta_robots,
        og_title,
        og_description,
        og_image,
        twitter_card,
        headings,
        visible_word_count,
        images_total,
        images_missing_alt,
        cta_texts,
        form_field_count,
        jsonld_types,
        jsonld_errors,
        internal_links: internal_links_set.into_iter().take(60).collect(),
        social_links: social_links_set.into_iter().take(20).collect(),
        excerpt_text,
        needs_js_verification,
    };

    (summary, stack, visual_tokens)
}

fn extract_visible_text(doc: &Html) -> String {
    let mut out = String::new();
    if let Ok(body_sel) = Selector::parse("body")
        && let Some(body) = doc.select(&body_sel).next()
    {
        walk_visible(body, &mut out);
    }
    clean_ws(&out)
}

fn walk_visible(node: scraper::ElementRef<'_>, out: &mut String) {
    let tag = node.value().name();
    if matches!(
        tag,
        "script" | "style" | "noscript" | "template" | "svg" | "title" | "iframe"
    ) {
        return;
    }
    for child in node.children() {
        match child.value() {
            scraper::Node::Text(t) => {
                out.push_str(t);
                out.push(' ');
            }
            scraper::Node::Element(_) => {
                if let Some(el) = scraper::ElementRef::wrap(child) {
                    walk_visible(el, out);
                }
            }
            _ => {}
        }
    }
}

fn collect_jsonld_types(val: &serde_json::Value, out: &mut Vec<String>) {
    match val {
        serde_json::Value::Object(map) => {
            if let Some(t) = map.get("@type") {
                match t {
                    serde_json::Value::String(s) if !out.contains(s) => out.push(s.clone()),
                    serde_json::Value::Array(arr) => {
                        for item in arr {
                            if let Some(s) = item.as_str()
                                && !out.contains(&s.to_string())
                            {
                                out.push(s.to_string());
                            }
                        }
                    }
                    _ => {}
                }
            }
            if let Some(graph) = map.get("@graph") {
                collect_jsonld_types(graph, out);
            }
        }
        serde_json::Value::Array(arr) => {
            for item in arr {
                collect_jsonld_types(item, out);
            }
        }
        _ => {}
    }
}

fn is_cta_text(text: &str) -> bool {
    let lower = text.to_ascii_lowercase();
    [
        "start",
        "try",
        "get started",
        "sign up",
        "book",
        "demo",
        "free",
        "audit",
        "launch",
        "pricing",
        "join",
    ]
    .iter()
    .any(|kw| lower.contains(kw))
}

fn resolve_href(base: &str, href: &str) -> String {
    Url::parse(base)
        .ok()
        .and_then(|b| b.join(href).ok())
        .map(|u| u.to_string())
        .unwrap_or_else(|| href.to_string())
}

fn clean_ws(s: &str) -> String {
    s.split_whitespace().collect::<Vec<_>>().join(" ")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn strips_scripts_and_styles_before_word_count() {
        let html = r#"
        <html><head>
            <title>Acme — Fast Rust Marketing</title>
            <meta name="description" content="Acme puts technical SEO, AEO, and creator UGC on autopilot for lean teams.">
            <script>const huge = "word ".repeat(500);</script>
            <style>.foo { color: #EB6928; }</style>
            <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","name":"Acme"},{"@type":"SoftwareApplication","name":"Acme"}]}</script>
        </head><body>
            <h1>Ship GTM on autopilot</h1>
            <p>Drop your URL to audit technical SEO and AI citations in seconds.</p>
            <button>Start free</button>
        </body></html>"#;

        let (summary, _stack, _tokens) =
            parse_html_page("https://acme.dev", "https://acme.dev", 200, 42, html);
        assert!(summary.visible_word_count < 30, "got {}", summary.visible_word_count);
        assert_eq!(summary.jsonld_types, vec!["Organization", "SoftwareApplication"]);
        assert_eq!(summary.headings.len(), 1);
    }
}
