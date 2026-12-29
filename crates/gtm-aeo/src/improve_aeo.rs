use crate::aeo_16_audit::Aeo16SiteAuditReport;
use chrono::Utc;
use gtm_core::{
    ActionRiskTier, BrandDna, DispatchMode, GtmError, GtmResult, SsrfPolicy,
    normalize_and_validate_url,
};
use serde::{Deserialize, Serialize};
use url::{Host, Url};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum RemediationFramework {
    NextJsAppRouter,
    Nuxt3,
    SvelteKit,
    Astro,
    WordPress,
    Hugo,
    Jekyll,
    #[serde(alias = "11ty")]
    Eleventy,
    Remix,
    PlainHtml,
}

impl RemediationFramework {
    pub const ALL: [Self; 10] = [
        Self::NextJsAppRouter,
        Self::Nuxt3,
        Self::SvelteKit,
        Self::Astro,
        Self::WordPress,
        Self::Hugo,
        Self::Jekyll,
        Self::Eleventy,
        Self::Remix,
        Self::PlainHtml,
    ];

    pub fn as_id(self) -> &'static str {
        match self {
            Self::NextJsAppRouter => "next_js_app_router",
            Self::Nuxt3 => "nuxt3",
            Self::SvelteKit => "svelte_kit",
            Self::Astro => "astro",
            Self::WordPress => "word_press",
            Self::Hugo => "hugo",
            Self::Jekyll => "jekyll",
            Self::Eleventy => "eleventy",
            Self::Remix => "remix",
            Self::PlainHtml => "plain_html",
        }
    }

    pub fn as_label(self) -> &'static str {
        match self {
            Self::NextJsAppRouter => "Next.js App Router",
            Self::Nuxt3 => "Nuxt 3",
            Self::SvelteKit => "SvelteKit",
            Self::Astro => "Astro",
            Self::WordPress => "WordPress",
            Self::Hugo => "Hugo",
            Self::Jekyll => "Jekyll",
            Self::Eleventy => "11ty (Eleventy)",
            Self::Remix => "Remix",
            Self::PlainHtml => "Plain HTML",
        }
    }

    pub fn from_str_lenient(raw: &str) -> Option<Self> {
        let norm = raw.trim().to_ascii_lowercase().replace(['-', ' ', '.'], "_");
        match norm.as_str() {
            "nextjs" | "next" | "next_js" | "nextjs_app_router" | "next_js_app_router" => {
                Some(Self::NextJsAppRouter)
            }
            "nuxt" | "nuxt3" | "nuxt_3" => Some(Self::Nuxt3),
            "svelte" | "sveltekit" | "svelte_kit" => Some(Self::SvelteKit),
            "astro" => Some(Self::Astro),
            "wordpress" | "word_press" | "wp" => Some(Self::WordPress),
            "hugo" => Some(Self::Hugo),
            "jekyll" => Some(Self::Jekyll),
            "11ty" | "eleventy" => Some(Self::Eleventy),
            "remix" => Some(Self::Remix),
            "html" | "plain_html" | "static" => Some(Self::PlainHtml),
            _ => None,
        }
    }

    pub fn static_prefix(self) -> &'static str {
        match self {
            Self::NextJsAppRouter | Self::Nuxt3 | Self::Astro | Self::Remix => "public/",
            Self::SvelteKit | Self::Hugo => "static/",
            Self::WordPress | Self::Jekyll | Self::Eleventy | Self::PlainHtml => "",
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum FilePatchAction {
    Create,
    Update,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct CodePrFile {
    pub path: String,
    pub content: String,
    pub action: FilePatchAction,
    pub bytes: usize,
}

impl CodePrFile {
    pub fn new(path: impl Into<String>, content: impl Into<String>, action: FilePatchAction) -> Self {
        let path = path.into();
        let content = content.into();
        let bytes = content.len();
        Self {
            path,
            content,
            action,
            bytes,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CodePrDraft {
    pub domain: String,
    pub framework: RemediationFramework,
    pub dispatch_mode: DispatchMode,
    pub risk_tier: ActionRiskTier,
    pub base_branch: String,
    pub head_branch: String,
    pub pr_title: String,
    pub pr_body: String,
    pub files: Vec<CodePrFile>,
    pub preview_markdown: String,
    pub notes: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FeedItemInput {
    pub title: String,
    pub url: String,
    pub description: String,
    pub published_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RemediationPlanInput {
    pub dna: BrandDna,
    pub framework: RemediationFramework,
    #[serde(default)]
    pub audit: Option<Aeo16SiteAuditReport>,
    #[serde(default)]
    pub routes: Vec<String>,
    #[serde(default)]
    pub include_training_opt_out: bool,
    #[serde(default)]
    pub rss_items: Vec<FeedItemInput>,
    #[serde(default)]
    pub base_branch: Option<String>,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "UPPERCASE")]
pub enum PhasePriority {
    P1,
    P2,
    P3,
    P4,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct RemediationTask {
    pub id: String,
    pub priority: PhasePriority,
    pub check_id: String,
    pub points: u16,
    pub title: String,
    pub summary: String,
    pub target_files: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RemediationPhase {
    pub priority: PhasePriority,
    pub label: String,
    pub tasks: Vec<RemediationTask>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AeoRemediationPlan {
    pub domain: String,
    pub framework: RemediationFramework,
    pub target_score: u8,
    pub phases: Vec<RemediationPhase>,
    pub pr_draft: CodePrDraft,
    pub llms_txt: String,
    pub well_known_llms_txt: String,
    pub llms_full_txt: String,
    pub robots_txt: String,
    pub rss_xml: String,
    pub sitemap_xml: String,
    pub jsonld_graph: serde_json::Value,
    pub checklist_items: Vec<String>,
}

pub(crate) fn escape_xml(s: &str) -> String {
    s.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
        .replace('\'', "&apos;")
}

pub(crate) fn escape_template_html(s: &str) -> String {
    escape_xml(s)
        .replace('{', "&#123;")
        .replace('}', "&#125;")
}

pub(crate) fn safe_json_for_script(json: &str) -> String {
    let mut out = String::with_capacity(json.len());
    let mut in_string = false;
    let mut escaped = false;
    for ch in json.chars() {
        if in_string {
            if escaped {
                out.push(ch);
                escaped = false;
                continue;
            }
            match ch {
                '\\' => {
                    out.push('\\');
                    escaped = true;
                }
                '"' => {
                    out.push('"');
                    in_string = false;
                }
                '<' => out.push_str("\\u003c"),
                '>' => out.push_str("\\u003e"),
                '&' => out.push_str("\\u0026"),
                '{' => out.push_str("\\u007b"),
                '}' => out.push_str("\\u007d"),
                '\u{2028}' => out.push_str("\\u2028"),
                '\u{2029}' => out.push_str("\\u2029"),
                _ => out.push(ch),
            }
        } else {
            match ch {
                '"' => {
                    in_string = true;
                    out.push('"');
                }
                '<' => out.push_str("\\u003c"),
                '>' => out.push_str("\\u003e"),
                '&' => out.push_str("\\u0026"),
                '\u{2028}' => out.push_str("\\u2028"),
                '\u{2029}' => out.push_str("\\u2029"),
                _ => out.push(ch),
            }
        }
    }
    out
}

pub(crate) fn safe_json_value(val: &serde_json::Value, pretty: bool) -> String {
    let raw = if pretty {
        serde_json::to_string_pretty(val).unwrap_or_else(|_| "{}".into())
    } else {
        serde_json::to_string(val).unwrap_or_else(|_| "{}".into())
    };
    safe_json_for_script(&raw)
}

pub(crate) fn safe_json_str(s: &str) -> String {
    let raw = serde_json::to_string(s).unwrap_or_else(|_| "\"\"".into());
    safe_json_for_script(&raw)
}

pub(crate) fn escape_php_single_quoted(s: &str) -> String {
    s.replace('\\', "\\\\").replace('\'', "\\'")
}

fn sanitize_php_comment(s: &str) -> String {
    escape_template_html(&s.replace("*/", "* /").replace(['\r', '\n'], " "))
}

pub(crate) fn validate_public_domain_url(raw: &str) -> GtmResult<Url> {
    let trimmed = raw.trim();
    let lower = trimmed.to_ascii_lowercase();
    let normalized_scheme = if lower.starts_with("http://") {
        format!("http://{}", &trimmed["http://".len()..])
    } else if lower.starts_with("https://") {
        format!("https://{}", &trimmed["https://".len()..])
    } else {
        trimmed.to_string()
    };

    let url = normalize_and_validate_url(&normalized_scheme, &SsrfPolicy::default())?;
    let host_lower = url.host_str().unwrap_or("").to_ascii_lowercase();
    if host_lower == "arpa" || host_lower.ends_with(".arpa") {
        return Err(GtmError::SsrfBlocked(format!(
            "internal hostname '{host_lower}' blocked"
        )));
    }
    match url.host() {
        Some(Host::Ipv4(v4)) if v4.octets()[0] == 0 => {
            return Err(GtmError::SsrfBlocked(format!("blocked IP address '{v4}'")));
        }
        Some(Host::Ipv6(v6)) => {
            if let Some(v4) = v6.to_ipv4_mapped()
                && v4.octets()[0] == 0
            {
                return Err(GtmError::SsrfBlocked(format!("blocked IP address '{v6}'")));
            }
        }
        _ => {}
    }
    Ok(url)
}

fn build_robots_txt(base_url: &str, include_training_opt_out: bool) -> String {
    let training_rule = if include_training_opt_out {
        "Disallow: /"
    } else {
        "Allow: /"
    };
    format!(
        "# AEO/GEO AI Crawler Policy for {base_url}\n\
         User-agent: *\n\
         Allow: /\n\n\
         # AI Search Discovery & User Fetchers\n\
         User-agent: OAI-SearchBot\n\
         Allow: /\n\n\
         User-agent: PerplexityBot\n\
         Allow: /\n\n\
         User-agent: Claude-SearchBot\n\
         Allow: /\n\n\
         User-agent: ChatGPT-User\n\
         Allow: /\n\n\
         User-agent: Claude-User\n\
         Allow: /\n\n\
         User-agent: Perplexity-User\n\
         Allow: /\n\n\
         User-agent: Googlebot\n\
         Allow: /\n\n\
         User-agent: Bingbot\n\
         Allow: /\n\n\
         # Model Training Crawlers\n\
         User-agent: GPTBot\n\
         {training_rule}\n\n\
         User-agent: ClaudeBot\n\
         {training_rule}\n\n\
         User-agent: anthropic-ai\n\
         {training_rule}\n\n\
         User-agent: Google-Extended\n\
         {training_rule}\n\n\
         User-agent: CCBot\n\
         {training_rule}\n\n\
         User-agent: Bytespider\n\
         {training_rule}\n\n\
         Sitemap: {base_url}/sitemap.xml\n"
    )
}

fn build_llms_txt(dna: &BrandDna, base_url: &str, routes: &[String]) -> String {
    let route_links: String = routes
        .iter()
        .take(8)
        .map(|r| {
            let clean = if r.starts_with('/') {
                r.clone()
            } else {
                format!("/{r}")
            };
            let label = clean.trim_matches('/');
            let title = if label.is_empty() { "Home" } else { label };
            format!("- [{title}]({base_url}{clean})")
        })
        .collect::<Vec<_>>()
        .join("\n");

    let value_props: String = if dna.value_props.is_empty() {
        format!("- {}", dna.one_liner)
    } else {
        dna.value_props
            .iter()
            .take(5)
            .map(|v| format!("- {v}"))
            .collect::<Vec<_>>()
            .join("\n")
    };

    format!(
        "# {brand}\n\n\
         > {one_liner}\n\n\
         ## Documentation\n\
         - [Resources Hub]({base_url}/resources)\n\
         - [Guides]({base_url}/resources/guides)\n\
         - [Learn]({base_url}/resources/learn)\n\n\
         ## Key Pages\n\
         - [Home]({base_url}/)\n\
         {route_links}\n\n\
         ## Capabilities & Policy\n\
         - Category: {cat}\n\
         - Ideal Customer: {icp}\n\
         {value_props}\n\n\
         ## Policies\n\
         - [RSS Feed]({base_url}/feed.xml)\n\
         - [Sitemap]({base_url}/sitemap.xml)\n",
        brand = dna.brand_name,
        one_liner = dna.one_liner,
        cat = dna.category,
        icp = dna.icp_summary,
    )
}

fn build_llms_full_txt(dna: &BrandDna, base_url: &str, routes: &[String]) -> String {
    let claims: String = if dna.verified_claims.is_empty() {
        format!("- {} ({})", dna.one_liner, base_url)
    } else {
        dna.verified_claims
            .iter()
            .map(|c| format!("- {} (Source: {})", c.statement, c.source_url))
            .collect::<Vec<_>>()
            .join("\n")
    };
    let pages: String = routes
        .iter()
        .map(|r| {
            let clean = if r.starts_with('/') {
                r.clone()
            } else {
                format!("/{r}")
            };
            format!("### {base_url}{clean}\n- Canonical page for {} in category {}.\n", dna.brand_name, dna.category)
        })
        .collect::<Vec<_>>()
        .join("\n");

    format!(
        "# {} — Full AI Knowledge Context\n\n\
         > {}\n\n\
         ## Brand Summary\n\
         - Domain: {}\n\
         - Business Model: {}\n\
         - Category: {}\n\
         - Target Audience: {}\n\n\
         ## Verified Claims & Evidence\n\
         {}\n\n\
         ## Indexed Pages\n\
         {}\n",
        dna.brand_name,
        dna.one_liner,
        dna.domain,
        dna.business_model.as_label(),
        dna.category,
        dna.icp_summary,
        claims,
        pages
    )
}

fn build_rss_xml(dna: &BrandDna, base_url: &str, items: &[FeedItemInput], today_rfc2822: &str) -> String {
    let effective_items = if items.is_empty() {
        vec![
            FeedItemInput {
                title: format!("{} Overview & Product Documentation", dna.brand_name),
                url: format!("{base_url}/"),
                description: dna.one_liner.clone(),
                published_at: today_rfc2822.to_string(),
            },
            FeedItemInput {
                title: format!("{} Resources & Guides", dna.brand_name),
                url: format!("{base_url}/resources/guides"),
                description: format!("Technical guides and AEO-ready resources for {}.", dna.category),
                published_at: today_rfc2822.to_string(),
            },
        ]
    } else {
        items.to_vec()
    };

    let items_xml: String = effective_items
        .iter()
        .map(|it| {
            let link = if it.url.starts_with("http") {
                it.url.clone()
            } else if it.url.starts_with('/') {
                format!("{base_url}{}", it.url)
            } else {
                format!("{base_url}/{}", it.url)
            };
            format!(
                "    <item>\n\
                 \x20\x20\x20\x20\x20\x20<title>{}</title>\n\
                 \x20\x20\x20\x20\x20\x20<link>{}</link>\n\
                 \x20\x20\x20\x20\x20\x20<guid>{}</guid>\n\
                 \x20\x20\x20\x20\x20\x20<description>{}</description>\n\
                 \x20\x20\x20\x20\x20\x20<pubDate>{}</pubDate>\n\
                 \x20\x20\x20\x20</item>",
                escape_xml(&it.title),
                escape_xml(&link),
                escape_xml(&link),
                escape_xml(&it.description),
                escape_xml(&it.published_at),
            )
        })
        .collect::<Vec<_>>()
        .join("\n");

    format!(
        "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n\
         <rss version=\"2.0\" xmlns:atom=\"http://www.w3.org/2005/Atom\">\n\
         \x20\x20<channel>\n\
         \x20\x20\x20\x20<title>{} Feed</title>\n\
         \x20\x20\x20\x20<link>{}/</link>\n\
         \x20\x20\x20\x20<description>{}</description>\n\
         \x20\x20\x20\x20<lastBuildDate>{}</lastBuildDate>\n\
         \x20\x20\x20\x20<atom:link href=\"{}/feed.xml\" rel=\"self\" type=\"application/rss+xml\" />\n\
         {}\n\
         \x20\x20</channel>\n\
         </rss>\n",
        escape_xml(&dna.brand_name),
        escape_xml(base_url),
        escape_xml(&dna.one_liner),
        escape_xml(today_rfc2822),
        escape_xml(base_url),
        items_xml
    )
}

fn build_sitemap_xml(base_url: &str, routes: &[String], lastmod_iso: &str) -> String {
    let mut all_routes = vec!["/".to_string()];
    for r in routes {
        let clean = if r.starts_with('/') {
            r.clone()
        } else {
            format!("/{r}")
        };
        if !all_routes.contains(&clean) {
            all_routes.push(clean);
        }
    }
    let urls_xml: String = all_routes
        .iter()
        .map(|r| {
            format!(
                "  <url>\n    <loc>{}{}</loc>\n    <lastmod>{}</lastmod>\n  </url>",
                escape_xml(base_url),
                escape_xml(r),
                escape_xml(lastmod_iso),
            )
        })
        .collect::<Vec<_>>()
        .join("\n");

    format!(
        "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n\
         <urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n\
         {urls_xml}\n\
         </urlset>\n"
    )
}

fn build_jsonld_graph(dna: &BrandDna, base_url: &str, today_iso: &str) -> serde_json::Value {
    serde_json::json!({
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Organization",
                "@id": format!("{base_url}/#organization"),
                "name": dna.brand_name,
                "url": format!("{base_url}/"),
                "description": dna.one_liner
            },
            {
                "@type": "WebSite",
                "@id": format!("{base_url}/#website"),
                "url": format!("{base_url}/"),
                "name": dna.brand_name,
                "publisher": { "@id": format!("{base_url}/#organization") },
                "potentialAction": {
                    "@type": "SearchAction",
                    "target": format!("{base_url}/resources?q={{search_term_string}}"),
                    "query-input": "required name=search_term_string"
                }
            },
            {
                "@type": "WebPage",
                "@id": format!("{base_url}/#webpage"),
                "url": format!("{base_url}/"),
                "name": format!("{} | {}", dna.brand_name, dna.category),
                "dateModified": today_iso,
                "isPartOf": { "@id": format!("{base_url}/#website") }
            }
        ]
    })
}

fn generate_framework_code_files(
    framework: RemediationFramework,
    dna: &BrandDna,
    base_url: &str,
    jsonld: &serde_json::Value,
    today_iso: &str,
    include_training_opt_out: bool,
) -> Vec<CodePrFile> {
    let jsonld_safe = safe_json_value(jsonld, true);
    let title = format!("{} | {}", dna.brand_name, dna.category);
    let desc = if dna.one_liner.chars().count() >= 50 {
        dna.one_liner.clone()
    } else {
        format!(
            "{} — {} built for {}.",
            dna.brand_name, dna.one_liner, dna.icp_summary
        )
    };
    let title_q = safe_json_str(&title);
    let desc_q = safe_json_str(&desc);
    let template_q = safe_json_str(&format!("%s | {}", dna.brand_name));
    let brand_feed_q = safe_json_str(&format!("{} Feed", dna.brand_name));
    let desc_e = escape_xml(&desc);
    let brand_e = escape_xml(&dna.brand_name);
    let title_t = escape_template_html(&title);
    let desc_t = escape_template_html(&desc);
    let brand_t = escape_template_html(&dna.brand_name);
    let cat_t = escape_template_html(&dna.category);
    let icp_t = escape_template_html(&dna.icp_summary);
    let safe_stringify_expr = "JSON.stringify(jsonLd).replace(/</g, \"\\\\u003c\").replace(/>/g, \"\\\\u003e\").replace(/&/g, \"\\\\u0026\").replace(/\\u2028/g, \"\\\\u2028\").replace(/\\u2029/g, \"\\\\u2029\")";

    match framework {
        RemediationFramework::NextJsAppRouter => {
            let training_rules = if include_training_opt_out {
                "      { userAgent: [\"GPTBot\", \"ClaudeBot\", \"anthropic-ai\", \"Google-Extended\", \"CCBot\", \"Bytespider\"], disallow: \"/\" },"
            } else {
                "      { userAgent: [\"GPTBot\", \"ClaudeBot\", \"anthropic-ai\", \"Google-Extended\", \"CCBot\", \"Bytespider\"], allow: \"/\" },"
            };
            let feed_xml_literal = safe_json_str(&format!(
                "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<rss version=\"2.0\"><channel><title>{brand_e} Feed</title><link>{base_url}/</link><description>{desc_e}</description></channel></rss>"
            ));
            vec![
                CodePrFile::new(
                    "app/layout.tsx",
                    format!(
                        "import type {{ Metadata }} from \"next\";\n\n\
                         export const metadata: Metadata = {{\n\
                         \x20\x20metadataBase: new URL(\"{base_url}\"),\n\
                         \x20\x20title: {{ default: {title_q}, template: {template_q} }},\n\
                         \x20\x20description: {desc_q},\n\
                         \x20\x20alternates: {{\n\
                         \x20\x20\x20\x20canonical: \"{base_url}/\",\n\
                         \x20\x20\x20\x20types: {{ \"application/rss+xml\": \"{base_url}/feed.xml\" }},\n\
                         \x20\x20}},\n\
                         \x20\x20robots: {{ index: true, follow: true }},\n\
                         \x20\x20openGraph: {{\n\
                         \x20\x20\x20\x20title: {title_q},\n\
                         \x20\x20\x20\x20description: {desc_q},\n\
                         \x20\x20\x20\x20url: \"{base_url}/\",\n\
                         \x20\x20\x20\x20type: \"website\",\n\
                         \x20\x20}},\n\
                         }};\n\n\
                         const jsonLd = {jsonld_safe};\n\n\
                         export default function RootLayout({{ children }}: {{ children: React.ReactNode }}) {{\n\
                         \x20\x20return (\n\
                         \x20\x20\x20\x20<html lang=\"en\">\n\
                         \x20\x20\x20\x20\x20\x20<head>\n\
                         \x20\x20\x20\x20\x20\x20\x20\x20<link rel=\"alternate\" type=\"application/rss+xml\" title={{{brand_feed_q}}} href=\"/feed.xml\" />\n\
                         \x20\x20\x20\x20\x20\x20\x20\x20<script type=\"application/ld+json\" dangerouslySetInnerHTML={{{{ __html: {safe_stringify_expr} }}}} />\n\
                         \x20\x20\x20\x20\x20\x20</head>\n\
                         \x20\x20\x20\x20\x20\x20<body>{{children}}</body>\n\
                         \x20\x20\x20\x20</html>\n\
                         \x20\x20);\n\
                         }}\n"
                    ),
                    FilePatchAction::Update,
                ),
                CodePrFile::new(
                    "app/robots.ts",
                    format!(
                        "import type {{ MetadataRoute }} from \"next\";\n\n\
                         export default function robots(): MetadataRoute.Robots {{\n\
                         \x20\x20return {{\n\
                         \x20\x20\x20\x20rules: [\n\
                         \x20\x20\x20\x20\x20\x20{{ userAgent: \"*\", allow: \"/\" }},\n\
                         \x20\x20\x20\x20\x20\x20{{ userAgent: [\"OAI-SearchBot\", \"PerplexityBot\", \"Claude-SearchBot\", \"ChatGPT-User\", \"Googlebot\", \"Bingbot\"], allow: \"/\" }},\n\
                         {training_rules}\n\
                         \x20\x20\x20\x20],\n\
                         \x20\x20\x20\x20sitemap: \"{base_url}/sitemap.xml\",\n\
                         \x20\x20}};\n\
                         }}\n"
                    ),
                    FilePatchAction::Create,
                ),
                CodePrFile::new(
                    "app/sitemap.ts",
                    format!(
                        "import type {{ MetadataRoute }} from \"next\";\n\n\
                         export default function sitemap(): MetadataRoute.Sitemap {{\n\
                         \x20\x20return [\n\
                         \x20\x20\x20\x20{{ url: \"{base_url}/\", lastModified: new Date(\"{today_iso}\"), changeFrequency: \"weekly\", priority: 1.0 }},\n\
                         \x20\x20\x20\x20{{ url: \"{base_url}/resources\", lastModified: new Date(\"{today_iso}\"), changeFrequency: \"weekly\", priority: 0.9 }},\n\
                         \x20\x20];\n\
                         }}\n"
                    ),
                    FilePatchAction::Create,
                ),
                CodePrFile::new(
                    "app/feed.xml/route.ts",
                    format!(
                        "import {{ NextResponse }} from \"next/server\";\n\n\
                         export async function GET() {{\n\
                         \x20\x20const xml = {feed_xml_literal};\n\
                         \x20\x20return new NextResponse(xml, {{ headers: {{ \"Content-Type\": \"application/rss+xml; charset=utf-8\" }} }});\n\
                         }}\n"
                    ),
                    FilePatchAction::Create,
                ),
            ]
        }
        RemediationFramework::Nuxt3 => vec![CodePrFile::new(
            "app.vue",
            format!(
                "<script setup lang=\"ts\">\n\
                 const jsonLd = {jsonld_safe};\n\
                 useSeoMeta({{\n\
                 \x20\x20title: {title_q},\n\
                 \x20\x20description: {desc_q},\n\
                 \x20\x20ogTitle: {title_q},\n\
                 \x20\x20ogDescription: {desc_q},\n\
                 \x20\x20robots: \"index, follow\",\n\
                 }});\n\
                 useHead({{\n\
                 \x20\x20link: [\n\
                 \x20\x20\x20\x20{{ rel: \"canonical\", href: \"{base_url}/\" }},\n\
                 \x20\x20\x20\x20{{ rel: \"alternate\", type: \"application/rss+xml\", title: {brand_feed_q}, href: \"/feed.xml\" }},\n\
                 \x20\x20],\n\
                 \x20\x20script: [{{ type: \"application/ld+json\", innerHTML: {safe_stringify_expr} }}],\n\
                 }});\n\
                 // If using nuxt-schema-org: useSchemaOrg([defineArticle({{ headline: {title_q}, dateModified: \"{today_iso}\" }})]);\n\
                 </script>\n\
                 <template>\n\
                 \x20\x20<main><NuxtPage /></main>\n\
                 </template>\n"
            ),
            FilePatchAction::Update,
        )],
        RemediationFramework::SvelteKit => vec![CodePrFile::new(
            "src/routes/+layout.svelte",
            format!(
                "<script lang=\"ts\">\n\
                 \x20\x20const pageTitle = {title_q};\n\
                 \x20\x20const pageDescription = {desc_q};\n\
                 \x20\x20const feedTitle = {brand_feed_q};\n\
                 \x20\x20const jsonLd = {jsonld_safe};\n\
                 \x20\x20const safeJsonLd = {safe_stringify_expr};\n\
                 \x20\x20const jsonLdScript = `<script type=\"application/ld+json\">${{safeJsonLd}}<\\/script>`;\n\
                 </script>\n\n\
                 <svelte:head>\n\
                 \x20\x20<title>{{pageTitle}}</title>\n\
                 \x20\x20<meta name=\"description\" content={{pageDescription}} />\n\
                 \x20\x20<meta name=\"robots\" content=\"index, follow\" />\n\
                 \x20\x20<link rel=\"canonical\" href=\"{base_url}/\" />\n\
                 \x20\x20<meta property=\"og:title\" content={{pageTitle}} />\n\
                 \x20\x20<meta property=\"og:description\" content={{pageDescription}} />\n\
                 \x20\x20<link rel=\"alternate\" type=\"application/rss+xml\" title={{feedTitle}} href=\"/feed.xml\" />\n\
                 \x20\x20{{@html jsonLdScript}}\n\
                 </svelte:head>\n\n\
                 <main><slot /></main>\n"
            ),
            FilePatchAction::Update,
        )],
        RemediationFramework::Astro => vec![CodePrFile::new(
            "src/layouts/Base.astro",
            format!(
                "---\n\
                 interface Props {{\n\
                 \x20\x20title?: string;\n\
                 \x20\x20description?: string;\n\
                 \x20\x20canonical?: string;\n\
                 \x20\x20publishedDate?: string;\n\
                 }}\n\
                 const {{\n\
                 \x20\x20title = {title_q},\n\
                 \x20\x20description = {desc_q},\n\
                 \x20\x20canonical = \"{base_url}/\",\n\
                 \x20\x20publishedDate = \"{today_iso}\",\n\
                 }} = Astro.props;\n\
                 const feedTitle = {brand_feed_q};\n\
                 const jsonLd = {jsonld_safe};\n\
                 const safeJsonLd = {safe_stringify_expr};\n\
                 ---\n\
                 <!doctype html>\n\
                 <html lang=\"en\">\n\
                 \x20\x20<head>\n\
                 \x20\x20\x20\x20<meta charset=\"utf-8\" />\n\
                 \x20\x20\x20\x20<title>{{title}}</title>\n\
                 \x20\x20\x20\x20<meta name=\"description\" content={{description}} />\n\
                 \x20\x20\x20\x20<meta name=\"robots\" content=\"index, follow\" />\n\
                 \x20\x20\x20\x20<link rel=\"canonical\" href={{canonical}} />\n\
                 \x20\x20\x20\x20<meta property=\"og:title\" content={{title}} />\n\
                 \x20\x20\x20\x20<meta property=\"og:description\" content={{description}} />\n\
                 \x20\x20\x20\x20<meta property=\"article:published_time\" content={{publishedDate}} />\n\
                 \x20\x20\x20\x20<link rel=\"alternate\" type=\"application/rss+xml\" title={{feedTitle}} href=\"/feed.xml\" />\n\
                 \x20\x20\x20\x20<script type=\"application/ld+json\" set:html={{safeJsonLd}} />\n\
                 \x20\x20</head>\n\
                 \x20\x20<body><main><slot /></main></body>\n\
                 </html>\n"
            ),
            FilePatchAction::Update,
        )],
        RemediationFramework::WordPress => {
            let brand_comment = sanitize_php_comment(&dna.brand_name);
            let brand_json_php = escape_php_single_quoted(&safe_json_str(&dna.brand_name));
            let brand_attr_php = escape_php_single_quoted(&brand_t);
            vec![CodePrFile::new(
                "functions.php",
                format!(
                    "<?php\n\
                     /**\n * Marqit AEO/GEO Head Metadata, RSS Link & JSON-LD Injection for {brand_comment}\n */\n\
                     function marqit_add_json_ld_schema() {{\n\
                     \x20\x20$schema = array(\n\
                     \x20\x20\x20\x20'@context' => 'https://schema.org',\n\
                     \x20\x20\x20\x20'@type' => is_singular() ? 'Article' : 'Organization',\n\
                     \x20\x20\x20\x20'headline' => get_the_title(),\n\
                     \x20\x20\x20\x20'name' => json_decode('{brand_json_php}', true),\n\
                     \x20\x20\x20\x20'url' => esc_url(get_permalink() ?: '{base_url}/'),\n\
                     \x20\x20\x20\x20'datePublished' => get_the_date('c'),\n\
                     \x20\x20\x20\x20'dateModified' => get_the_modified_date('c'),\n\
                     \x20\x20\x20\x20'author' => array('@type' => 'Person', 'name' => get_the_author()),\n\
                     \x20\x20);\n\
                     \x20\x20echo '<link rel=\"alternate\" type=\"application/rss+xml\" title=\"{brand_attr_php} Feed\" href=\"/feed.xml\" />' . \"\\n\";\n\
                     \x20\x20echo '<script type=\"application/ld+json\">' . wp_json_encode($schema, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) . '</script>' . \"\\n\";\n\
                     }}\n\
                     add_action('wp_head', 'marqit_add_json_ld_schema');\n"
                ),
                FilePatchAction::Update,
            )]
        }
        RemediationFramework::Hugo => vec![
            CodePrFile::new(
                "layouts/partials/head.html",
                format!(
                    "<title>{{{{ if .IsHome }}}}{title_t}{{{{ else }}}}{{{{ .Title }}}} | {{{{ .Site.Title }}}}{{{{ end }}}}</title>\n\
                     <meta name=\"description\" content=\"{{{{ with .Description }}}}{{{{ . }}}}{{{{ else }}}}{desc_t}{{{{ end }}}}\" />\n\
                     <meta name=\"robots\" content=\"index, follow\" />\n\
                     <link rel=\"canonical\" href=\"{{{{ .Permalink }}}}\" />\n\
                     <meta property=\"og:title\" content=\"{{{{ .Title }}}}\" />\n\
                     <meta property=\"og:description\" content=\"{{{{ with .Description }}}}{{{{ . }}}}{{{{ else }}}}{desc_t}{{{{ end }}}}\" />\n\
                     {{{{ if .IsPage }}}}<meta property=\"article:published_time\" content=\"{{{{ .Date.Format \"2006-01-02T15:04:05Z07:00\" }}}}\" />\n\
                     <meta property=\"article:modified_time\" content=\"{{{{ .Lastmod.Format \"2006-01-02T15:04:05Z07:00\" }}}}\" />{{{{ end }}}}\n\
                     <link rel=\"alternate\" type=\"application/rss+xml\" title=\"{brand_t} Feed\" href=\"/index.xml\" />\n"
                ),
                FilePatchAction::Update,
            ),
            CodePrFile::new(
                "layouts/partials/schema.html",
                format!(
                    "{{{{ if .IsPage }}}}\n\
                     <script type=\"application/ld+json\">\n\
                     {{\n\
                     \x20\x20\"@context\": \"https://schema.org\",\n\
                     \x20\x20\"@type\": \"Article\",\n\
                     \x20\x20\"headline\": {{{{ .Title | jsonify }}}},\n\
                     \x20\x20\"datePublished\": \"{{{{ .Date.Format \"2006-01-02T15:04:05Z07:00\" }}}}\",\n\
                     \x20\x20\"dateModified\": \"{{{{ .Lastmod.Format \"2006-01-02T15:04:05Z07:00\" }}}}\"\n\
                     }}\n\
                     </script>\n\
                     {{{{ else }}}}\n\
                     <script type=\"application/ld+json\">\n{jsonld_safe}\n</script>\n\
                     {{{{ end }}}}\n"
                ),
                FilePatchAction::Create,
            ),
        ],
        RemediationFramework::Jekyll => vec![CodePrFile::new(
            "_includes/head.html",
            format!(
                "<!-- Ensure jekyll-seo-tag, jekyll-sitemap, and jekyll-feed are enabled in _config.yml -->\n\
                 <title>{{{{ page.title | default: \"{title_t}\" }}}}</title>\n\
                 <meta name=\"description\" content=\"{{{{ page.description | default: \"{desc_t}\" }}}}\" />\n\
                 <meta name=\"robots\" content=\"index, follow\" />\n\
                 <link rel=\"canonical\" href=\"{{{{ page.url | absolute_url }}}}\" />\n\
                 <meta property=\"og:title\" content=\"{{{{ page.title | default: \"{title_t}\" }}}}\" />\n\
                 <meta property=\"og:description\" content=\"{{{{ page.description | default: \"{desc_t}\" }}}}\" />\n\
                 <link rel=\"alternate\" type=\"application/rss+xml\" title=\"{brand_t} Feed\" href=\"/feed.xml\" />\n\
                 <script type=\"application/ld+json\">\n{jsonld_safe}\n</script>\n"
            ),
            FilePatchAction::Update,
        )],
        RemediationFramework::Eleventy => vec![CodePrFile::new(
            "_includes/base.njk",
            format!(
                "<!-- Enable @11ty/eleventy-plugin-rss and eleventy-plugin-sitemap in .eleventy.js -->\n\
                 <!doctype html>\n\
                 <html lang=\"en\">\n\
                 <head>\n\
                 \x20\x20<meta charset=\"utf-8\" />\n\
                 \x20\x20<title>{{{{ title or \"{title_t}\" }}}}</title>\n\
                 \x20\x20<meta name=\"description\" content=\"{{{{ description or \"{desc_t}\" }}}}\" />\n\
                 \x20\x20<meta name=\"robots\" content=\"index, follow\" />\n\
                 \x20\x20<link rel=\"canonical\" href=\"{base_url}{{{{ page.url }}}}\" />\n\
                 \x20\x20<meta property=\"og:title\" content=\"{{{{ title or \"{title_t}\" }}}}\" />\n\
                 \x20\x20<meta property=\"og:description\" content=\"{{{{ description or \"{desc_t}\" }}}}\" />\n\
                 \x20\x20<link rel=\"alternate\" type=\"application/rss+xml\" title=\"{brand_t} Feed\" href=\"/feed.xml\" />\n\
                 \x20\x20<script type=\"application/ld+json\">\n{jsonld_safe}\n\x20\x20</script>\n\
                 </head>\n\
                 <body><main>{{{{ content | safe }}}}</main></body>\n\
                 </html>\n"
            ),
            FilePatchAction::Update,
        )],
        RemediationFramework::Remix => vec![CodePrFile::new(
            "app/root.tsx",
            format!(
                "import type {{ MetaFunction }} from \"@remix-run/node\";\n\
                 import {{ Links, Meta, Outlet, Scripts, ScrollRestoration }} from \"@remix-run/react\";\n\n\
                 export const meta: MetaFunction = () => [\n\
                 \x20\x20{{ title: {title_q} }},\n\
                 \x20\x20{{ name: \"description\", content: {desc_q} }},\n\
                 \x20\x20{{ name: \"robots\", content: \"index, follow\" }},\n\
                 \x20\x20{{ property: \"og:title\", content: {title_q} }},\n\
                 \x20\x20{{ property: \"og:description\", content: {desc_q} }},\n\
                 \x20\x20{{ tagName: \"link\", rel: \"canonical\", href: \"{base_url}/\" }},\n\
                 ];\n\n\
                 const jsonLd = {jsonld_safe};\n\n\
                 export default function App() {{\n\
                 \x20\x20return (\n\
                 \x20\x20\x20\x20<html lang=\"en\">\n\
                 \x20\x20\x20\x20\x20\x20<head>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<Meta />\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<Links />\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<link rel=\"alternate\" type=\"application/rss+xml\" title={{{brand_feed_q}}} href=\"/feed.xml\" />\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<script type=\"application/ld+json\" dangerouslySetInnerHTML={{{{ __html: {safe_stringify_expr} }}}} />\n\
                 \x20\x20\x20\x20\x20\x20</head>\n\
                 \x20\x20\x20\x20\x20\x20<body>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<main><Outlet /></main>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<ScrollRestoration />\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<Scripts />\n\
                 \x20\x20\x20\x20\x20\x20</body>\n\
                 \x20\x20\x20\x20</html>\n\
                 \x20\x20);\n\
                 }}\n"
            ),
            FilePatchAction::Update,
        )],
        RemediationFramework::PlainHtml => vec![CodePrFile::new(
            "index.html",
            format!(
                "<!doctype html>\n\
                 <html lang=\"en\">\n\
                 <head>\n\
                 \x20\x20<meta charset=\"utf-8\" />\n\
                 \x20\x20<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />\n\
                 \x20\x20<title>{title_t}</title>\n\
                 \x20\x20<meta name=\"description\" content=\"{desc_t}\" />\n\
                 \x20\x20<meta name=\"robots\" content=\"index, follow\" />\n\
                 \x20\x20<link rel=\"canonical\" href=\"{base_url}/\" />\n\
                 \x20\x20<meta property=\"og:title\" content=\"{title_t}\" />\n\
                 \x20\x20<meta property=\"og:description\" content=\"{desc_t}\" />\n\
                 \x20\x20<meta property=\"article:published_time\" content=\"{today_iso}\" />\n\
                 \x20\x20<meta property=\"article:modified_time\" content=\"{today_iso}\" />\n\
                 \x20\x20<link rel=\"alternate\" type=\"application/rss+xml\" title=\"{brand_t} Feed\" href=\"/feed.xml\" />\n\
                 \x20\x20<script type=\"application/ld+json\">\n{jsonld_safe}\n\x20\x20</script>\n\
                 </head>\n\
                 <body>\n\
                 \x20\x20<main>\n\
                 \x20\x20\x20\x20<article>\n\
                 \x20\x20\x20\x20\x20\x20<h1>{brand_t}: {cat_t}</h1>\n\
                 \x20\x20\x20\x20\x20\x20<p>{desc_t}</p>\n\
                 \x20\x20\x20\x20\x20\x20<section>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<h2>What does {brand_t} do?</h2>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<p>{brand_t} serves {icp_t}.</p>\n\
                 \x20\x20\x20\x20\x20\x20</section>\n\
                 \x20\x20\x20\x20</article>\n\
                 \x20\x20</main>\n\
                 </body>\n\
                 </html>\n"
            ),
            FilePatchAction::Update,
        )],
    }
}

pub fn generate_aeo_remediation_plan(input: &RemediationPlanInput) -> GtmResult<AeoRemediationPlan> {
    let base_url_parsed = validate_public_domain_url(&input.dna.domain)?;
    let base_url = base_url_parsed.as_str().trim_end_matches('/').to_string();
    let now = Utc::now();
    let today_iso = now.format("%Y-%m-%d").to_string();
    let today_rfc2822 = now.to_rfc2822();
    let prefix = input.framework.static_prefix();

    let routes = if input.routes.is_empty() {
        vec![
            "/".into(),
            "/resources".into(),
            "/resources/learn".into(),
            "/resources/guides".into(),
            "/resources/blog".into(),
            "/resources/comparisons".into(),
        ]
    } else {
        input.routes.clone()
    };

    let robots_txt = build_robots_txt(&base_url, input.include_training_opt_out);
    let llms_txt = build_llms_txt(&input.dna, &base_url, &routes);
    let well_known_llms_txt = llms_txt.clone();
    let llms_full_txt = build_llms_full_txt(&input.dna, &base_url, &routes);
    let rss_xml = build_rss_xml(&input.dna, &base_url, &input.rss_items, &today_rfc2822);
    let sitemap_xml = build_sitemap_xml(&base_url, &routes, &today_iso);
    let jsonld_graph = build_jsonld_graph(&input.dna, &base_url, &today_iso);

    let failed = |check_id: &str| -> bool {
        match &input.audit {
            None => true, // full baseline when no prior audit provided
            Some(rep) => rep
                .checks
                .iter()
                .find(|c| c.id == check_id)
                .is_some_and(|c| !c.passed),
        }
    };

    let mut p1 = Vec::new();
    let mut p2 = Vec::new();
    let mut p3 = Vec::new();

    if failed("ai-bot-access") {
        p1.push(RemediationTask {
            id: "fix-ai-bot-access".into(),
            priority: PhasePriority::P1,
            check_id: "ai-bot-access".into(),
            points: 12,
            title: "Allow AI discovery and assistant crawlers in robots.txt".into(),
            summary: "Emit explicit Allow: / rules for SearchDiscovery and 9 monitored AI bots plus Sitemap URL.".into(),
            target_files: vec![format!("{prefix}robots.txt")],
        });
    }
    if failed("ai-meta-tags") {
        p1.push(RemediationTask {
            id: "fix-ai-meta-tags".into(),
            priority: PhasePriority::P1,
            check_id: "ai-meta-tags".into(),
            points: 6,
            title: "Remove restrictive nosnippet/noai/noimageai directives".into(),
            summary: "Ensure robots/googlebot meta tags and X-Robots-Tag omit nosnippet, noai, and noimageai.".into(),
            target_files: vec![format!("{} metadata head", input.framework.as_label())],
        });
    }
    if failed("indexability") {
        p1.push(RemediationTask {
            id: "fix-indexability".into(),
            priority: PhasePriority::P1,
            check_id: "indexability".into(),
            points: 10,
            title: "Remove noindex directives from public pages".into(),
            summary: "Set robots index=true, follow=true on public templates.".into(),
            target_files: vec![format!("{} metadata head", input.framework.as_label())],
        });
    }

    if failed("schema") || failed("schema-types") {
        p2.push(RemediationTask {
            id: "fix-schema".into(),
            priority: PhasePriority::P2,
            check_id: "schema".into(),
            points: 16,
            title: "Inject Organization, WebSite, and WebPage JSON-LD".into(),
            summary: "Embed valid Schema.org JSON-LD graph in framework head template.".into(),
            target_files: vec![format!("{} JSON-LD head", input.framework.as_label())],
        });
    }
    if failed("title") {
        p2.push(RemediationTask {
            id: "fix-title".into(),
            priority: PhasePriority::P2,
            check_id: "title".into(),
            points: 10,
            title: "Standardize descriptive <title> tags (>=10 chars, 50-60 target)".into(),
            summary: "Use [Page Topic] | [Brand] convention.".into(),
            target_files: vec![format!("{} metadata head", input.framework.as_label())],
        });
    }
    if failed("meta-description") {
        p2.push(RemediationTask {
            id: "fix-meta-description".into(),
            priority: PhasePriority::P2,
            check_id: "meta-description".into(),
            points: 10,
            title: "Add answer-first meta descriptions (>=50 chars, 120-160 target)".into(),
            summary: "Provide concise entity summary in <meta name=\"description\">.".into(),
            target_files: vec![format!("{} metadata head", input.framework.as_label())],
        });
    }
    if failed("text-depth") {
        p2.push(RemediationTask {
            id: "fix-text-depth".into(),
            priority: PhasePriority::P2,
            check_id: "text-depth".into(),
            points: 12,
            title: "Ensure SSR/SSG body copy >=250 words on key pages".into(),
            summary: "Replace client-only shells with server-rendered answer-first prose.".into(),
            target_files: vec![format!("{} page templates", input.framework.as_label())],
        });
    }
    if failed("llms-txt") {
        p2.push(RemediationTask {
            id: "fix-llms-txt".into(),
            priority: PhasePriority::P2,
            check_id: "llms-txt".into(),
            points: 10,
            title: "Publish /llms.txt, /.well-known/llms.txt, and /llms-full.txt".into(),
            summary: "Serve dual-path llms.txt (>100 chars, H1, markdown links) plus full knowledge index.".into(),
            target_files: vec![
                format!("{prefix}llms.txt"),
                format!("{prefix}.well-known/llms.txt"),
                format!("{prefix}llms-full.txt"),
            ],
        });
    }

    if failed("heading-hierarchy") || failed("h1") {
        p3.push(RemediationTask {
            id: "fix-headings".into(),
            priority: PhasePriority::P3,
            check_id: "heading-hierarchy".into(),
            points: 14,
            title: "Enforce single <h1> and clean H1 -> H2 -> H3 hierarchy".into(),
            summary: "Avoid skipped heading levels and structure 120-180 words per section.".into(),
            target_files: vec![format!("{} layout", input.framework.as_label())],
        });
    }
    if failed("internal-links") {
        p3.push(RemediationTask {
            id: "fix-internal-links".into(),
            priority: PhasePriority::P3,
            check_id: "internal-links".into(),
            points: 10,
            title: "Add >=5 contextual internal links per page".into(),
            summary: "Include breadcrumbs, navigation links, and related resource links.".into(),
            target_files: vec![format!("{} layout", input.framework.as_label())],
        });
    }
    if failed("canonical") {
        p3.push(RemediationTask {
            id: "fix-canonical".into(),
            priority: PhasePriority::P3,
            check_id: "canonical".into(),
            points: 8,
            title: "Add absolute <link rel=\"canonical\"> URLs".into(),
            summary: "Normalize trailing slashes and emit canonical link tags.".into(),
            target_files: vec![format!("{} head", input.framework.as_label())],
        });
    }
    if failed("og") {
        p3.push(RemediationTask {
            id: "fix-og".into(),
            priority: PhasePriority::P3,
            check_id: "og".into(),
            points: 8,
            title: "Add Open Graph og:title and og:description metadata".into(),
            summary: "Populate og:title, og:description, og:url, and og:type.".into(),
            target_files: vec![format!("{} head", input.framework.as_label())],
        });
    }
    if failed("image-alt") {
        p3.push(RemediationTask {
            id: "fix-image-alt".into(),
            priority: PhasePriority::P3,
            check_id: "image-alt".into(),
            points: 8,
            title: "Ensure >=80% of <img> elements carry descriptive alt text".into(),
            summary: "Use conclusion-stating alt text on content images and charts.".into(),
            target_files: vec![format!("{} templates", input.framework.as_label())],
        });
    }
    if failed("rss-feed") {
        p3.push(RemediationTask {
            id: "fix-rss-feed".into(),
            priority: PhasePriority::P3,
            check_id: "rss-feed".into(),
            points: 8,
            title: "Publish RSS 2.0 / Atom feed and <link rel=\"alternate\">".into(),
            summary: "Serve /feed.xml and link it from document <head>.".into(),
            target_files: vec![format!("{prefix}feed.xml")],
        });
    }
    p3.push(RemediationTask {
        id: "fix-sitemap-lastmod".into(),
        priority: PhasePriority::P3,
        check_id: "sitemap".into(),
        points: 0,
        title: "Emit sitemap.xml with ISO-8601 <lastmod> dates".into(),
        summary: "Provide machine-readable freshness timestamps for every canonical URL.".into(),
        target_files: vec![format!("{prefix}sitemap.xml")],
    });

    let p4 = vec![
        RemediationTask {
            id: "geo-answer-first".into(),
            priority: PhasePriority::P4,
            check_id: "geo-answer-first".into(),
            points: 0,
            title: "Lead key sections with 40-60w standalone Answer-First blocks".into(),
            summary: "Avoid leading pronouns ('it'/'this') so AI engines can quote passages directly.".into(),
            target_files: vec!["content/resources/*".into()],
        },
        RemediationTask {
            id: "geo-evidence-stats".into(),
            priority: PhasePriority::P4,
            check_id: "geo-evidence".into(),
            points: 0,
            title: "Add verifiable statistics, named citations, and FAQPage sections".into(),
            summary: "Target concrete numbers every 150-200 words plus visible article:modified_time.".into(),
            target_files: vec!["content/resources/*".into()],
        },
    ];

    let phases = vec![
        RemediationPhase {
            priority: PhasePriority::P1,
            label: "P1 — Crawl & Indexability Blockers".into(),
            tasks: p1,
        },
        RemediationPhase {
            priority: PhasePriority::P2,
            label: "P2 — High-Impact Structure & Machine Manifests".into(),
            tasks: p2,
        },
        RemediationPhase {
            priority: PhasePriority::P3,
            label: "P3 — Content Quality, Metadata & Freshness Signals".into(),
            tasks: p3,
        },
        RemediationPhase {
            priority: PhasePriority::P4,
            label: "P4 — GEO Quotability & Evidence Optimization".into(),
            tasks: p4,
        },
    ];

    let mut files = vec![
        CodePrFile::new(format!("{prefix}robots.txt"), robots_txt.clone(), FilePatchAction::Create),
        CodePrFile::new(format!("{prefix}llms.txt"), llms_txt.clone(), FilePatchAction::Create),
        CodePrFile::new(
            format!("{prefix}.well-known/llms.txt"),
            well_known_llms_txt.clone(),
            FilePatchAction::Create,
        ),
        CodePrFile::new(
            format!("{prefix}llms-full.txt"),
            llms_full_txt.clone(),
            FilePatchAction::Create,
        ),
        CodePrFile::new(format!("{prefix}sitemap.xml"), sitemap_xml.clone(), FilePatchAction::Create),
    ];

    if input.framework != RemediationFramework::NextJsAppRouter {
        files.push(CodePrFile::new(
            format!("{prefix}feed.xml"),
            rss_xml.clone(),
            FilePatchAction::Create,
        ));
    }

    files.extend(generate_framework_code_files(
        input.framework,
        &input.dna,
        &base_url,
        &jsonld_graph,
        &today_iso,
        input.include_training_opt_out,
    ));

    let checklist_items = vec![
        "robots.txt allows OAI-SearchBot, PerplexityBot, Claude-SearchBot, ChatGPT-User, Googlebot, Bingbot (and training bots unless opted out)".into(),
        "No noindex, nosnippet, noai, or noimageai directives on public pages".into(),
        "/llms.txt and /.well-known/llms.txt published with H1, markdown links, >100 chars".into(),
        "/llms-full.txt published with brand summary and verified claims".into(),
        "RSS/Atom feed published and linked via <link rel=\"alternate\" type=\"application/rss+xml\">".into(),
        "sitemap.xml published with ISO-8601 <lastmod> dates".into(),
        format!("{} head metadata, canonical URL, Open Graph, and JSON-LD template staged", input.framework.as_label()),
    ];

    let file_summary: String = files
        .iter()
        .map(|f| format!("- `{}` ({} bytes)", f.path, f.bytes))
        .collect::<Vec<_>>()
        .join("\n");

    let pr_title = format!(
        "feat(aeo): {} P1-P4 remediation kit for {}",
        input.framework.as_label(),
        input.dna.domain
    );
    let pr_body = format!(
        "## Marqit AEO/GEO Remediation Pull Request ({})\n\n\
         Targets foundational + intelligence composite score `>= 80 (B+)` for **{}**.\n\n\
         ### Staged Files\n\
         {}\n",
        input.framework.as_label(),
        input.dna.domain,
        file_summary
    );

    let preview_markdown = format!(
        "### CodePrDraft Preview — {} ({})\n\n{}\n\n#### Checklist\n{}",
        input.dna.domain,
        input.framework.as_label(),
        file_summary,
        checklist_items
            .iter()
            .map(|c| format!("- [ ] {c}"))
            .collect::<Vec<_>>()
            .join("\n")
    );

    let slug_domain = input
        .dna
        .domain
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() { c.to_ascii_lowercase() } else { '-' })
        .collect::<String>();

    let pr_draft = CodePrDraft {
        domain: input.dna.domain.clone(),
        framework: input.framework,
        dispatch_mode: DispatchMode::CodePrDraft,
        risk_tier: ActionRiskTier::Tier2GatedExternal,
        base_branch: input.base_branch.clone().unwrap_or_else(|| "main".into()),
        head_branch: format!("marqit/aeo-{slug_domain}-{today_iso}"),
        pr_title,
        pr_body,
        files,
        preview_markdown,
        notes: vec![
            "Staged strictly as CodePrDraft; zero shell execution or direct local disk writes.".into(),
            "Compatible with executeGitHubFixPr (dry-run or session-only GitHub PAT).".into(),
        ],
    };

    Ok(AeoRemediationPlan {
        domain: input.dna.domain.clone(),
        framework: input.framework,
        target_score: 80,
        phases,
        pr_draft,
        llms_txt,
        well_known_llms_txt,
        llms_full_txt,
        robots_txt,
        rss_xml,
        sitemap_xml,
        jsonld_graph,
        checklist_items,
    })
}
