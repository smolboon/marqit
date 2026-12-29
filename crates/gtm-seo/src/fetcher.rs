use chrono::Utc;
use gtm_core::{
    CrawledPageSummary, GtmError, GtmResult, SiteSnapshot, SsrfPolicy, VisualTokens,
    is_blocked_ip, normalize_and_validate_url,
};
use regex::Regex;
use reqwest::Client;
use scraper::{Html, Selector};
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;
use std::future::Future;
use std::net::IpAddr;
use std::pin::Pin;
use std::sync::LazyLock;
use std::time::{Duration, Instant};
use url::Url;

static HEX_COLOR_RE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?i)#([0-9a-f]{6})\b").expect("valid regex"));
static FONT_FAMILY_RE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)family=([A-Za-z0-9+_-]+)").expect("valid regex")
});
static API_KEY_PARAM_RE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r#"(?i)api_key=[^&\s"'\)]+"#).expect("valid regex"));

pub fn redact_url_secrets(input: &str) -> String {
    API_KEY_PARAM_RE
        .replace_all(input, "api_key=[REDACTED]")
        .into_owned()
}

pub fn redact_error_with_secret(err: GtmError, secret: Option<&str>) -> GtmError {
    let scrub = |mut msg: String| -> String {
        if let Some(sec) = secret.map(str::trim).filter(|k| !k.is_empty()) {
            msg = msg.replace(sec, "[REDACTED]");
            if let Ok(u) = Url::parse_with_params("https://x.invalid/", &[("k", sec)])
                && let Some(q) = u.query()
                && let Some(form_encoded) = q.strip_prefix("k=")
                && !form_encoded.is_empty()
            {
                if form_encoded != sec {
                    msg = msg.replace(form_encoded, "[REDACTED]");
                }
                let pct20 = form_encoded.replace('+', "%20");
                if pct20 != form_encoded && pct20 != sec {
                    msg = msg.replace(&pct20, "[REDACTED]");
                }
            }
        }
        redact_url_secrets(&msg)
    };
    match err {
        GtmError::InvalidUrl(m) => GtmError::InvalidUrl(scrub(m)),
        GtmError::SsrfBlocked(m) => GtmError::SsrfBlocked(scrub(m)),
        GtmError::Crawl(m) => GtmError::Crawl(scrub(m)),
        GtmError::IllegalTransition(m) => GtmError::IllegalTransition(scrub(m)),
        GtmError::AutopilotHalted(m) => GtmError::AutopilotHalted(scrub(m)),
        GtmError::BudgetExceeded {
            available_micro_usd,
            estimated_micro_usd,
        } => GtmError::BudgetExceeded {
            available_micro_usd,
            estimated_micro_usd,
        },
        GtmError::ComplianceBlocked(m) => GtmError::ComplianceBlocked(scrub(m)),
        GtmError::NotFound(m) => GtmError::NotFound(scrub(m)),
        GtmError::Storage(m) => GtmError::Storage(scrub(m)),
        GtmError::Validation(m) => GtmError::Validation(scrub(m)),
    }
}

/// Hardened M1 URL validator layered over `gtm_core::normalize_and_validate_url`:
/// - Case-folds `http://`/`https://` scheme prefixes before calling `gtm_core`
/// - Strips trailing `.` from `host_str()` before hostname/suffix/IP/.arpa checks
/// - Scopes `allow_loopback_for_tests: true` strictly to explicit loopback targets
///   (`localhost`, `localhost.`, `127.0.0.1`, `::1`); all non-loopback targets are
///   validated with `allow_loopback_for_tests: false`.
pub fn validate_seo_url(raw: &str, policy: &SsrfPolicy) -> GtmResult<Url> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err(GtmError::InvalidUrl("URL cannot be empty".into()));
    }

    let scheme_normalized = if trimmed.len() >= 7 && trimmed[..7].eq_ignore_ascii_case("http://") {
        format!("http://{}", &trimmed[7..])
    } else if trimmed.len() >= 8 && trimmed[..8].eq_ignore_ascii_case("https://") {
        format!("https://{}", &trimmed[8..])
    } else {
        trimmed.to_string()
    };

    let url = normalize_and_validate_url(&scheme_normalized, policy)
        .map_err(|e| redact_error_with_secret(e, None))?;

    let host = url
        .host_str()
        .ok_or_else(|| GtmError::InvalidUrl("URL must include a hostname".into()))?;
    let host_lower = host.to_ascii_lowercase();
    let host_stripped = host_lower.trim_end_matches('.');
    let bare_ip = host_stripped.trim_start_matches('[').trim_end_matches(']');
    let is_explicit_loopback = matches!(bare_ip, "localhost" | "127.0.0.1" | "::1");

    if !policy.allow_loopback_for_tests || !is_explicit_loopback {
        if policy.allow_loopback_for_tests {
            let strict_policy = SsrfPolicy {
                allow_loopback_for_tests: false,
                ..policy.clone()
            };
            normalize_and_validate_url(&scheme_normalized, &strict_policy)
                .map_err(|e| redact_error_with_secret(e, None))?;
        }

        if host_stripped.is_empty() {
            return Err(GtmError::InvalidUrl("URL must include a hostname".into()));
        }

        if host_stripped == "localhost"
            || host_stripped.ends_with(".localhost")
            || host_stripped.ends_with(".local")
            || host_stripped.ends_with(".internal")
            || host_stripped.ends_with(".arpa")
            || host_stripped == "metadata.google.internal"
        {
            return Err(GtmError::SsrfBlocked(format!(
                "internal hostname '{host_stripped}' blocked"
            )));
        }

        if let Ok(ip) = bare_ip.parse::<IpAddr>()
            && is_blocked_ip(ip)
        {
            return Err(GtmError::SsrfBlocked(format!(
                "blocked IP address '{ip}'"
            )));
        }

        if !host_stripped.contains('.') && bare_ip.parse::<IpAddr>().is_err() {
            return Err(GtmError::InvalidUrl(format!(
                "hostname '{host_stripped}' must be a valid public domain"
            )));
        }
    }

    Ok(url)
}

const USER_AGENT: &str = "Mozilla/5.0 (compatible; Marqit-Bot/1.0; +https://marqit.si/bot)";

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FetchResponse {
    pub requested_url: String,
    pub final_url: String,
    pub status_code: u16,
    pub ttfb_ms: u32,
    pub content_type: Option<String>,
    pub location: Option<String>,
    pub body: String,
    pub truncated: bool,
}

pub type FetchFuture<'a> =
    Pin<Box<dyn Future<Output = GtmResult<FetchResponse>> + Send + 'a>>;

pub trait HttpFetcher: Send + Sync {
    fn get<'a>(&'a self, raw_url: &'a str, policy: &'a SsrfPolicy) -> FetchFuture<'a>;
}

#[derive(Debug, Clone)]
pub struct ReqwestSsrfFetcher {
    client: Client,
}

impl ReqwestSsrfFetcher {
    pub fn new() -> GtmResult<Self> {
        Ok(Self {
            client: build_http_client()?,
        })
    }
}

impl HttpFetcher for ReqwestSsrfFetcher {
    fn get<'a>(&'a self, raw_url: &'a str, policy: &'a SsrfPolicy) -> FetchFuture<'a> {
        Box::pin(async move {
            let url = validate_seo_url(raw_url, policy)?;
            safe_get(&self.client, &url, policy).await
        })
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrandPageCapture {
    pub group: String,
    pub path: String,
    pub summary: CrawledPageSummary,
    pub visible_text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrandCrawlSnapshot {
    pub snapshot: SiteSnapshot,
    pub pages: Vec<BrandPageCapture>,
    pub attempted_urls: Vec<(String, u16)>,
}

pub fn build_http_client() -> GtmResult<Client> {
    Client::builder()
        .redirect(reqwest::redirect::Policy::none())
        .no_proxy()
        .connect_timeout(Duration::from_secs(4))
        .timeout(Duration::from_secs(8))
        .build()
        .map_err(|e| GtmError::Crawl(format!("http client build failed: {e}")))
}

pub async fn verify_host_ips(url: &Url, policy: &SsrfPolicy) -> GtmResult<()> {
    let host = url
        .host_str()
        .ok_or_else(|| GtmError::InvalidUrl("missing host".into()))?;
    let host_lower = host.to_ascii_lowercase();
    let host_stripped = host_lower.trim_end_matches('.');
    let bare_ip = host_stripped.trim_start_matches('[').trim_end_matches(']');
    let is_explicit_loopback = matches!(bare_ip, "localhost" | "127.0.0.1" | "::1");

    if (!policy.allow_loopback_for_tests || !is_explicit_loopback)
        && let Ok(ip) = bare_ip.parse::<IpAddr>()
        && is_blocked_ip(ip)
    {
        return Err(GtmError::SsrfBlocked(format!(
            "host '{host}' is blocked IP {ip}"
        )));
    }

    let port = url.port_or_known_default().unwrap_or(443);
    let addrs = tokio::net::lookup_host((bare_ip, port))
        .await
        .map_err(|e| GtmError::Crawl(format!("DNS lookup failed for {host}: {e}")))?;

    let mut found = false;
    for addr in addrs {
        found = true;
        let ip = addr.ip();
        if policy.allow_loopback_for_tests && is_explicit_loopback && ip.is_loopback() {
            continue;
        }
        if is_blocked_ip(ip) {
            return Err(GtmError::SsrfBlocked(format!(
                "host '{host}' resolved to blocked IP {ip}"
            )));
        }
    }
    if !found {
        return Err(GtmError::Crawl(format!("DNS returned no addresses for {host}")));
    }
    Ok(())
}

/// SSRF-safe HTTP GET validating DNS and lexical host rules across every redirect hop.
pub async fn safe_get(
    client: &Client,
    start_url: &Url,
    policy: &SsrfPolicy,
) -> GtmResult<FetchResponse> {
    let requested_url = start_url.to_string();
    let mut current = validate_seo_url(start_url.as_str(), policy)?;
    let started = Instant::now();

    for hop in 0..=policy.max_redirects {
        verify_host_ips(&current, policy).await?;

        let resp = client
            .get(current.clone())
            .header(reqwest::header::USER_AGENT, USER_AGENT)
            .header(
                reqwest::header::ACCEPT,
                "text/html,application/xhtml+xml,text/plain,application/json,application/xml;q=0.9,*/*;q=0.8",
            )
            .send()
            .await
            .map_err(|e| {
                GtmError::Crawl(redact_url_secrets(&format!("request failed for {current}: {e}")))
            })?;

        let status = resp.status().as_u16();
        let location = resp
            .headers()
            .get(reqwest::header::LOCATION)
            .and_then(|v| v.to_str().ok())
            .map(ToString::to_string);

        if (300..400).contains(&status) {
            if hop == policy.max_redirects {
                return Err(GtmError::Crawl("too many redirects".into()));
            }
            if let Some(loc_str) = location.as_deref() {
                let next = current.join(loc_str).map_err(|e| {
                    GtmError::InvalidUrl(redact_url_secrets(&format!("bad redirect '{loc_str}': {e}")))
                })?;
                let validated = validate_seo_url(next.as_str(), policy)?;
                current = validated;
                continue;
            }
        }

        let content_type = resp
            .headers()
            .get(reqwest::header::CONTENT_TYPE)
            .and_then(|v| v.to_str().ok())
            .map(ToString::to_string);
        let ttfb_ms = started.elapsed().as_millis() as u32;
        let bytes = resp.bytes().await.map_err(|e| {
            GtmError::Crawl(redact_url_secrets(&format!("body read failed for {current}: {e}")))
        })?;
        let truncated = bytes.len() > policy.max_body_bytes;
        let capped = if truncated {
            &bytes[..policy.max_body_bytes]
        } else {
            &bytes[..]
        };
        let body = String::from_utf8_lossy(capped).into_owned();
        return Ok(FetchResponse {
            requested_url,
            final_url: current.to_string(),
            status_code: status,
            ttfb_ms,
            content_type,
            location,
            body,
            truncated,
        });
    }

    Err(GtmError::Crawl("redirect loop exhausted".into()))
}

pub async fn safe_get_url(raw_url: &str, policy: &SsrfPolicy) -> GtmResult<FetchResponse> {
    let url = validate_seo_url(raw_url, policy)?;
    let client = build_http_client()?;
    safe_get(&client, &url, policy).await
}

pub async fn crawl_site(raw_url: &str, policy: &SsrfPolicy) -> GtmResult<SiteSnapshot> {
    let normalized = validate_seo_url(raw_url, policy)?;
    let domain = normalized
        .host_str()
        .unwrap_or("example.com")
        .trim_start_matches("www.")
        .to_ascii_lowercase();

    let client = build_http_client()?;

    let (final_url, status, ttfb_ms, html, live_fetched, fetch_note) =
        match safe_get(&client, &normalized, policy).await {
            Ok(res) => {
                let fu = Url::parse(&res.final_url).unwrap_or_else(|_| normalized.clone());
                (fu, res.status_code, res.ttfb_ms, res.body, true, None)
            }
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

        if let Some(res) = r_res
            && (200..300).contains(&res.status_code)
        {
            robots_txt = Some(res.body);
        }
        if let Some(res) = s_res
            && (200..300).contains(&res.status_code)
        {
            sitemap_url_count = res.body.matches("<loc>").count() as u32;
        }
        if let Some(res) = l_res
            && (200..300).contains(&res.status_code)
            && !res.body.trim().is_empty()
            && !res.body.trim_start().starts_with("<!DOCTYPE")
            && !res.body.trim_start().starts_with("<html")
        {
            llms_txt_present = true;
            llms_txt_bytes = res.body.len();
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
                    Ok(res) if (200..300).contains(&res.status_code) => {
                        Some(parse_html_page(t.as_str(), &res.final_url, res.status_code, res.ttfb_ms, &res.body))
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

pub const BRAND_PAGE_GROUPS: [(&str, &[&str]); 6] = [
    ("homepage", &["/"]),
    ("about", &["/about", "/about-us"]),
    ("pricing", &["/pricing"]),
    ("product", &["/product", "/features"]),
    ("blog", &["/blog"]),
    ("customers", &["/customers", "/case-studies"]),
];

pub async fn crawl_brand_pages(
    raw_url: &str,
    policy: &SsrfPolicy,
) -> GtmResult<BrandCrawlSnapshot> {
    let fetcher = ReqwestSsrfFetcher::new()?;
    crawl_brand_pages_with_fetcher(raw_url, policy, &fetcher).await
}

pub async fn crawl_brand_pages_with_fetcher(
    raw_url: &str,
    policy: &SsrfPolicy,
    fetcher: &dyn HttpFetcher,
) -> GtmResult<BrandCrawlSnapshot> {
    let normalized = validate_seo_url(raw_url, policy)?;
    let domain = normalized
        .host_str()
        .unwrap_or("example.com")
        .trim_start_matches("www.")
        .to_ascii_lowercase();

    let mut attempted_urls = Vec::new();
    let (final_url, status, ttfb_ms, html, live_fetched, fetch_note) =
        match fetcher.get(normalized.as_str(), policy).await {
            Ok(res) => {
                attempted_urls.push((res.final_url.clone(), res.status_code));
                let fu = Url::parse(&res.final_url).unwrap_or_else(|_| normalized.clone());
                (fu, res.status_code, res.ttfb_ms, res.body, true, None)
            }
            Err(GtmError::SsrfBlocked(msg)) => return Err(GtmError::SsrfBlocked(msg)),
            Err(GtmError::InvalidUrl(msg)) => return Err(GtmError::InvalidUrl(msg)),
            Err(e) => {
                attempted_urls.push((normalized.to_string(), 0));
                let note = format!(
                    "Live fetch degraded ({e}); synthesized structural baseline for {domain}."
                );
                let synthetic = format!(
                    "<html><head><title>{domain}</title></head><body><h1>{domain}</h1></body></html>"
                );
                (normalized.clone(), 0, 0, synthetic, false, Some(note))
            }
        };

    let (homepage, mut stack, mut visual_tokens) =
        parse_html_page(normalized.as_str(), final_url.as_str(), status, ttfb_ms, &html);
    let home_visible = extract_visible_text(&Html::parse_document(&html));
    let mut pages = vec![BrandPageCapture {
        group: "homepage".to_string(),
        path: "/".to_string(),
        summary: homepage.clone(),
        visible_text: home_visible,
    }];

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

        for (group, paths) in BRAND_PAGE_GROUPS.iter().skip(1) {
            for path in *paths {
                let target = format!("{origin}{path}");
                match fetcher.get(&target, policy).await {
                    Ok(res) => {
                        attempted_urls.push((target.clone(), res.status_code));
                        if (200..300).contains(&res.status_code) {
                            let (summary, sub_stack, sub_vis) = parse_html_page(
                                &target,
                                &res.final_url,
                                res.status_code,
                                res.ttfb_ms,
                                &res.body,
                            );
                            for s in sub_stack {
                                if !stack.contains(&s) {
                                    stack.push(s);
                                }
                            }
                            if visual_tokens.primary_hex.is_none() {
                                visual_tokens.primary_hex = sub_vis.primary_hex;
                            }
                            let vis = extract_visible_text(&Html::parse_document(&res.body));
                            subpages.push(summary.clone());
                            pages.push(BrandPageCapture {
                                group: (*group).to_string(),
                                path: (*path).to_string(),
                                summary,
                                visible_text: vis,
                            });
                            break;
                        }
                    }
                    Err(GtmError::SsrfBlocked(msg)) => return Err(GtmError::SsrfBlocked(msg)),
                    Err(GtmError::InvalidUrl(msg)) => return Err(GtmError::InvalidUrl(msg)),
                    Err(_) => {
                        attempted_urls.push((target, 0));
                    }
                }
            }
        }

        if let Ok(res) = fetcher.get(&format!("{origin}/robots.txt"), policy).await
            && (200..300).contains(&res.status_code)
        {
            robots_txt = Some(res.body);
        }
        if let Ok(res) = fetcher.get(&format!("{origin}/sitemap.xml"), policy).await
            && (200..300).contains(&res.status_code)
        {
            sitemap_url_count = res.body.matches("<loc>").count() as u32;
        }
        if let Ok(res) = fetcher.get(&format!("{origin}/llms.txt"), policy).await
            && (200..300).contains(&res.status_code)
            && !res.body.trim().is_empty()
            && !res.body.trim_start().starts_with("<!DOCTYPE")
            && !res.body.trim_start().starts_with("<html")
        {
            llms_txt_present = true;
            llms_txt_bytes = res.body.len();
        }
    }

    let snapshot = SiteSnapshot {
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
    };

    Ok(BrandCrawlSnapshot {
        snapshot,
        pages,
        attempted_urls,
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
                    || lower.contains("discord.")
                    || lower.contains("tiktok.com/")
                    || lower.contains("apps.apple.com")
                    || lower.contains("play.google.com")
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

    #[test]
    fn validate_seo_url_blocks_trailing_dot_and_scopes_loopback_policy() {
        let default_policy = SsrfPolicy::default();
        for bad in [
            "http://localhost./",
            "http://metadata.google.internal./",
            "http://printer.local./",
            "http://foo.arpa./",
            "http://127.0.0.1./",
        ] {
            assert!(
                validate_seo_url(bad, &default_policy).is_err(),
                "expected {bad} to be blocked under default policy"
            );
        }

        // Case-insensitive scheme preserved
        let upper = validate_seo_url("HTTPS://example.com/Path?q=1", &default_policy)
            .expect("uppercase scheme valid");
        assert_eq!(upper.scheme(), "https");
        assert_eq!(upper.as_str(), "https://example.com/Path?q=1");

        // allow_loopback_for_tests permits ONLY explicit loopback targets
        let loop_policy = SsrfPolicy {
            allow_loopback_for_tests: true,
            ..Default::default()
        };
        for ok in [
            "http://127.0.0.1:8080/test",
            "http://localhost:8080/test",
            "http://localhost.:8080/test",
            "http://[::1]:8080/test",
        ] {
            assert!(
                validate_seo_url(ok, &loop_policy).is_ok(),
                "expected {ok} to be allowed under loopback test policy"
            );
        }
        for blocked in [
            "http://169.254.169.254/latest/meta-data",
            "http://10.0.0.1/admin",
            "http://metadata.google.internal/computeMetadata/v1/",
            "http://metadata.google.internal./computeMetadata/v1/",
            "http://printer.local./",
            "http://foo.arpa./",
        ] {
            assert!(
                validate_seo_url(blocked, &loop_policy).is_err(),
                "expected non-loopback {blocked} to be blocked even with allow_loopback_for_tests=true"
            );
        }
    }

    #[tokio::test]
    async fn safe_get_blocks_hop2_imds_redirect_under_loopback_policy() {
        use tokio::io::{AsyncReadExt, AsyncWriteExt};
        use tokio::net::TcpListener;

        let listener = TcpListener::bind("127.0.0.1:0").await.expect("bind");
        let addr = listener.local_addr().expect("addr");
        tokio::spawn(async move {
            if let Ok((mut socket, _)) = listener.accept().await {
                let mut buf = [0u8; 1024];
                let _ = socket.read(&mut buf).await;
                let resp = "HTTP/1.1 302 Found\r\nLocation: http://169.254.169.254/latest/meta-data\r\nContent-Length: 0\r\nConnection: close\r\n\r\n";
                let _ = socket.write_all(resp.as_bytes()).await;
            }
        });

        let policy = SsrfPolicy {
            allow_loopback_for_tests: true,
            ..Default::default()
        };
        let err = safe_get_url(&format!("http://{addr}/redirect"), &policy)
            .await
            .expect_err("hop-2 IMDS redirect must be blocked");
        assert!(
            matches!(err, GtmError::SsrfBlocked(_)),
            "expected SsrfBlocked, got {err:?}"
        );
    }

    #[test]
    fn redact_error_with_secret_scrubs_unencoded_ampersand_and_encoded_variants() {
        let secret = "sk+a/b=c&d";
        let raw_err = GtmError::Crawl(
            "https://serpapi.com/search.json?q=geo&api_key=sk+a/b=c&d&num=10".into(),
        );
        let redacted = redact_error_with_secret(raw_err, Some(secret)).to_string();
        assert!(
            !redacted.contains("sk+a/b=c") && !redacted.contains("&d&"),
            "unencoded ampersand suffix leaked: {redacted}"
        );
        assert_eq!(
            redacted,
            "crawl error: https://serpapi.com/search.json?q=geo&api_key=[REDACTED]&num=10"
        );

        let enc_err = GtmError::Crawl(
            "https://serpapi.com/search.json?q=geo&api_key=sk%2Ba%2Fb%3Dc%26d&num=10".into(),
        );
        let redacted_enc = redact_error_with_secret(enc_err, Some(secret)).to_string();
        assert!(
            !redacted_enc.contains("sk%2Ba"),
            "encoded secret leaked: {redacted_enc}"
        );
        assert!(redacted_enc.contains("api_key=[REDACTED]&num=10"));
    }
}
