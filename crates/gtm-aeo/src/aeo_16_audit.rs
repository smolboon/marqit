use crate::{AeoVeto, BotAccessStatus, BotClass, apply_veto_policy, evaluate_robots_ai_matrix};
use chrono::{DateTime, Utc};
use gtm_core::{AuditorVerdict, GtmError, GtmResult, ScoreState, SiteSnapshot};
use num_rational::Ratio;
use regex::Regex;
use scraper::{Html, Node, Selector};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashSet};
use std::sync::LazyLock;
use url::Url;

pub const FOUNDATIONAL_MAX_POINTS: u16 = 142;
pub const PER_PAGE_MAX_POINTS: u16 = 112;
pub const MULTI_PAGE_THRESHOLD: f64 = 0.80;

pub const RECOGNIZED_SCHEMA_TYPES: &[&str] = &[
    "Organization",
    "WebSite",
    "WebPage",
    "Article",
    "Product",
    "FAQPage",
    "BreadcrumbList",
    "LocalBusiness",
    "Person",
    "Event",
    "HowTo",
    "Recipe",
    "VideoObject",
    "SoftwareApplication",
];

pub const AUDIT_9_AI_BOTS: &[&str] = &[
    "gptbot",
    "claudebot",
    "perplexitybot",
    "google-extended",
    "oai-searchbot",
    "anthropic-ai",
    "chatgpt-user",
    "bytespider",
    "ccbot",
];

pub const RUBRIC_DIMENSIONS: &[&str] = &[
    "Answer Readiness",
    "Quotability",
    "Evidence Density",
    "Content Depth",
    "Freshness",
    "Structural Clarity",
];

static RE_H1_LINE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?m)^#\s+.+").expect("valid h1 regex"));
static RE_MD_LINK: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\[.+?\]\(.+?\)").expect("valid md link regex"));
static RE_RSS_XML: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?i)<rss[\s>]|<feed[\s>]|<channel[\s>]").expect("valid rss regex"));
static RE_FAQ_HEADING: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\?|faq|how to|what is|guide").expect("valid faq heading regex")
});
static RE_ANSWER_FIRST: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b(?:is|are|was|means|refers to|defined as)\b")
        .expect("valid answer-first regex")
});
static RE_LOC_TAG: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?is)<loc>\s*([^<\s][^<]*)\s*</loc>").expect("valid loc regex"));

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct PageAuditInput {
    pub url: String,
    #[serde(default = "default_status_code")]
    pub status_code: u16,
    pub html: String,
    #[serde(default)]
    pub headers: BTreeMap<String, String>,
}

fn default_status_code() -> u16 {
    200
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RubricDimensionScore {
    pub dimension: String,
    pub rationale: String,
    pub score: u8,
    #[serde(default)]
    pub key_finding: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct IntelligenceRubricInput {
    pub dimensions: Vec<RubricDimensionScore>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct Site16AuditInput {
    pub domain: String,
    pub base_url: String,
    pub pages: Vec<PageAuditInput>,
    #[serde(default)]
    pub robots_txt: Option<String>,
    #[serde(default)]
    pub llms_txt: Option<String>,
    #[serde(default)]
    pub well_known_llms_txt: Option<String>,
    #[serde(default)]
    pub llms_full_txt: Option<String>,
    #[serde(default)]
    pub sitemap_xml: Option<String>,
    #[serde(default)]
    pub rss_feed: Option<String>,
    #[serde(default)]
    pub discovered_from_sitemap: Option<usize>,
    #[serde(default)]
    pub failed_pages: usize,
    #[serde(default)]
    pub max_pages: Option<usize>,
    #[serde(default)]
    pub llm_rubric: Option<IntelligenceRubricInput>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct CheckResult {
    pub id: String,
    pub label: String,
    pub passed: bool,
    pub score: u16,
    #[serde(rename = "maxScore")]
    pub max_score: u16,
    pub details: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PageAiView {
    pub url: String,
    #[serde(rename = "pageType")]
    pub page_type: String,
    pub title: String,
    #[serde(rename = "metaDescription")]
    pub meta_description: String,
    pub canonical: String,
    pub h1: Vec<String>,
    #[serde(rename = "h1Count")]
    pub h1_count: usize,
    pub headings: Vec<String>,
    #[serde(rename = "headingLevels")]
    pub heading_levels: Vec<u8>,
    #[serde(rename = "jsonLdCount")]
    pub json_ld_count: usize,
    #[serde(rename = "schemaTypes")]
    pub schema_types: Vec<String>,
    #[serde(rename = "jsonLdSummaries")]
    pub json_ld_summaries: Vec<String>,
    pub jsonld_errors: Vec<String>,
    #[serde(rename = "internalLinkCount")]
    pub internal_link_count: usize,
    #[serde(rename = "bodyWordCount")]
    pub body_word_count: usize,
    #[serde(rename = "textExcerpt")]
    pub text_excerpt: String,
    #[serde(rename = "publishedDate")]
    pub published_date: String,
    #[serde(rename = "modifiedDate")]
    pub modified_date: String,
    pub author: String,
    #[serde(rename = "aiMetaTags")]
    pub ai_meta_tags: Vec<String>,
    #[serde(rename = "hasNoindex")]
    pub has_noindex: bool,
    #[serde(rename = "hasOg")]
    pub has_og: bool,
    #[serde(rename = "hasRssLink")]
    pub has_rss_link: bool,
    #[serde(rename = "imgCount")]
    pub img_count: usize,
    #[serde(rename = "imgsWithAlt")]
    pub imgs_with_alt: usize,
    pub needs_js_verification: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Page16CheckReport {
    pub url: String,
    pub status_code: u16,
    #[serde(rename = "pageType")]
    pub page_type: String,
    pub score: u16,
    #[serde(rename = "maxScore")]
    pub max_score: u16,
    #[serde(rename = "scorePct")]
    pub score_pct: u8,
    pub checks: Vec<CheckResult>,
    #[serde(rename = "aiView")]
    pub ai_view: PageAiView,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct CoverageEntry {
    #[serde(rename = "pageType")]
    pub page_type: String,
    pub pages: usize,
    #[serde(rename = "avgScore")]
    pub avg_score: u8,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct PrioritizedFix {
    pub id: String,
    pub title: String,
    pub impact: String,
    pub effort: String,
    pub why: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct WorstPageEntry {
    pub url: String,
    pub score: u16,
    #[serde(rename = "maxScore")]
    pub max_score: u16,
    #[serde(rename = "scorePct")]
    pub score_pct: u8,
    #[serde(rename = "pageType")]
    pub page_type: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct HeuristicIntelligenceSignal {
    pub id: String,
    pub label: String,
    pub score: u8,
    pub status: String,
    #[serde(rename = "fixPriority")]
    pub fix_priority: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct RubricDivergenceWarning {
    pub dimension: String,
    pub rubric_score: u8,
    pub heuristic_score: u8,
    pub delta: u8,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Aeo16SiteAuditReport {
    pub domain: String,
    pub base_url: String,
    pub advisory: bool,
    pub pages_crawled: usize,
    #[serde(rename = "foundationalEarned")]
    pub foundational_earned: u16,
    #[serde(rename = "foundationalMax")]
    pub foundational_max: u16,
    #[serde(rename = "foundationalScore")]
    pub foundational_score: u8,
    pub technical_score: Option<u8>,
    #[serde(rename = "heuristicIntelligenceScore")]
    pub heuristic_intelligence_score: u8,
    #[serde(rename = "provisionalScore")]
    pub provisional_score: u8,
    #[serde(rename = "provisionalGrade")]
    pub provisional_grade: String,
    #[serde(rename = "intelligenceScore")]
    pub intelligence_score: Option<u8>,
    pub overall_score: Option<u8>,
    #[serde(rename = "letterGrade")]
    pub letter_grade: Option<String>,
    pub score_interval: (u8, u8),
    pub score_state: ScoreState,
    pub verdict: AuditorVerdict,
    pub vetoes: Vec<AeoVeto>,
    pub veto_messages: Vec<String>,
    #[serde(rename = "llmsValid")]
    pub llms_valid: bool,
    pub llms_txt_paths_found: Vec<String>,
    pub llms_full_txt_found: bool,
    #[serde(rename = "aiBotBlocked")]
    pub ai_bot_blocked: Vec<String>,
    pub bot_matrix: Vec<BotAccessStatus>,
    #[serde(rename = "rssFeedFound")]
    pub rss_feed_found: bool,
    pub checks: Vec<CheckResult>,
    pub coverage: Vec<CoverageEntry>,
    #[serde(rename = "prioritizedFixes")]
    pub prioritized_fixes: Vec<PrioritizedFix>,
    #[serde(rename = "worstPages")]
    pub worst_pages: Vec<WorstPageEntry>,
    #[serde(rename = "pagesForReview")]
    pub pages_for_review: Vec<Page16CheckReport>,
    #[serde(rename = "intelligenceSignals")]
    pub intelligence_signals: Vec<HeuristicIntelligenceSignal>,
    pub rubric_dimensions: Vec<RubricDimensionScore>,
    pub divergence_warnings: Vec<RubricDivergenceWarning>,
    #[serde(rename = "pageAudits")]
    pub page_audits: Vec<Page16CheckReport>,
    pub computed_at: DateTime<Utc>,
}

pub fn score_to_grade(score: u8) -> String {
    match score {
        95..=100 => "A+",
        90..=94 => "A",
        85..=89 => "A-",
        80..=84 => "B+",
        75..=79 => "B",
        70..=74 => "B-",
        65..=69 => "C+",
        60..=64 => "C",
        55..=59 => "C-",
        40..=54 => "D",
        _ => "F",
    }
    .to_string()
}

pub fn classify_page_type(url_str: &str) -> String {
    let path = Url::parse(url_str)
        .map(|u| u.path().to_ascii_lowercase())
        .unwrap_or_else(|_| url_str.to_ascii_lowercase());
    let trimmed = path.trim_matches('/');
    if trimmed.is_empty() {
        return "home".into();
    }
    let segments: Vec<&str> = trimmed.split('/').collect();
    if segments.contains(&"pricing") {
        "pricing".into()
    } else if segments
        .iter()
        .any(|s| matches!(*s, "product" | "products" | "features"))
    {
        "product".into()
    } else if segments
        .iter()
        .any(|s| matches!(*s, "docs" | "documentation" | "guide" | "api"))
    {
        "docs".into()
    } else if segments
        .iter()
        .any(|s| matches!(*s, "blog" | "news" | "article" | "articles"))
    {
        "blog".into()
    } else if segments
        .iter()
        .any(|s| matches!(*s, "about" | "company" | "team"))
    {
        "about".into()
    } else if segments
        .iter()
        .any(|s| matches!(*s, "contact" | "support"))
    {
        "contact".into()
    } else {
        "other".into()
    }
}

fn collapse_ws(s: &str) -> String {
    s.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn walk_element_text(
    node: scraper::ElementRef<'_>,
    skip_tags: &[&str],
    out: &mut String,
) {
    let tag = node.value().name().to_ascii_lowercase();
    if skip_tags.contains(&tag.as_str()) {
        return;
    }
    for child in node.children() {
        match child.value() {
            Node::Text(t) => {
                out.push_str(t);
                out.push(' ');
            }
            Node::Element(_) => {
                if let Some(el) = scraper::ElementRef::wrap(child) {
                    walk_element_text(el, skip_tags, out);
                }
            }
            _ => {}
        }
    }
}

fn collect_jsonld_from_value(
    val: &serde_json::Value,
    schema_types: &mut Vec<String>,
    summaries: &mut Vec<String>,
) {
    match val {
        serde_json::Value::Object(map) => {
            if let Some(graph) = map.get("@graph") {
                collect_jsonld_from_value(graph, schema_types, summaries);
            }
            let mut item_types: Vec<String> = Vec::new();
            if let Some(t) = map.get("@type") {
                match t {
                    serde_json::Value::String(s) => item_types.push(s.clone()),
                    serde_json::Value::Array(arr) => {
                        for v in arr {
                            if let Some(s) = v.as_str() {
                                item_types.push(s.to_string());
                            }
                        }
                    }
                    _ => {}
                }
            }
            for t in &item_types {
                if !schema_types.contains(t) {
                    schema_types.push(t.clone());
                }
            }
            if !item_types.is_empty() && summaries.len() < 5 {
                let mut parts = vec![format!("@type={}", item_types.join(","))];
                if let Some(name) = map.get("name").and_then(|v| v.as_str()) {
                    parts.push(format!("name={}", name.chars().take(80).collect::<String>()));
                } else if let Some(hl) = map.get("headline").and_then(|v| v.as_str()) {
                    parts.push(format!("name={}", hl.chars().take(80).collect::<String>()));
                }
                if let Some(author) = map.get("author") {
                    let a_str = match author {
                        serde_json::Value::String(s) => Some(s.as_str()),
                        serde_json::Value::Object(am) => am.get("name").and_then(|v| v.as_str()),
                        _ => None,
                    };
                    if let Some(a) = a_str {
                        parts.push(format!("author={}", a.chars().take(60).collect::<String>()));
                    }
                }
                if let Some(dp) = map.get("datePublished").and_then(|v| v.as_str()) {
                    parts.push(format!("datePublished={}", dp.chars().take(20).collect::<String>()));
                }
                if let Some(dm) = map.get("dateModified").and_then(|v| v.as_str()) {
                    parts.push(format!("dateModified={}", dm.chars().take(20).collect::<String>()));
                }
                if let Some(pub_val) = map.get("publisher") {
                    let p_str = match pub_val {
                        serde_json::Value::String(s) => Some(s.as_str()),
                        serde_json::Value::Object(pm) => pm.get("name").and_then(|v| v.as_str()),
                        _ => None,
                    };
                    if let Some(p) = p_str {
                        parts.push(format!("publisher={}", p.chars().take(60).collect::<String>()));
                    }
                }
                if let Some(desc) = map.get("description").and_then(|v| v.as_str()) {
                    parts.push(format!(
                        "description={}",
                        desc.chars().take(100).collect::<String>()
                    ));
                }
                summaries.push(parts.join(" | "));
            }
        }
        serde_json::Value::Array(arr) => {
            for item in arr {
                collect_jsonld_from_value(item, schema_types, summaries);
            }
        }
        _ => {}
    }
}

pub fn extract_page_ai_view(input: &PageAuditInput) -> PageAiView {
    let doc = Html::parse_document(&input.html);
    let page_type = classify_page_type(&input.url);
    let base_url = Url::parse(&input.url).ok();

    // Title
    let title = Selector::parse("title")
        .ok()
        .and_then(|sel| doc.select(&sel).next())
        .map(|el| collapse_ws(&el.text().collect::<String>()))
        .unwrap_or_default();

    // Meta tags (name & property, any attribute order handled by scraper)
    let mut meta_by_name: BTreeMap<String, String> = BTreeMap::new();
    let mut meta_by_prop: BTreeMap<String, String> = BTreeMap::new();
    let mut robots_contents: Vec<String> = Vec::new();
    let mut googlebot_contents: Vec<String> = Vec::new();

    if let Ok(meta_sel) = Selector::parse("meta") {
        for el in doc.select(&meta_sel) {
            let content = el.value().attr("content").unwrap_or("").trim().to_string();
            if let Some(name) = el.value().attr("name") {
                let nl = name.trim().to_ascii_lowercase();
                if nl == "robots" {
                    robots_contents.push(content.clone());
                } else if nl == "googlebot" {
                    googlebot_contents.push(content.clone());
                }
                meta_by_name.entry(nl).or_insert_with(|| content.clone());
            }
            if let Some(prop) = el.value().attr("property") {
                let pl = prop.trim().to_ascii_lowercase();
                meta_by_prop.entry(pl).or_insert(content);
            }
        }
    }

    // Also inspect X-Robots-Tag HTTP header if present
    let mut x_robots_contents: Vec<String> = Vec::new();
    for (k, v) in &input.headers {
        if k.eq_ignore_ascii_case("x-robots-tag") {
            x_robots_contents.push(v.clone());
        }
    }

    let meta_description = meta_by_name
        .get("description")
        .map(|s| s.trim().to_string())
        .unwrap_or_default();

    // Canonical + RSS alternate link
    let mut canonical = String::new();
    let mut has_rss_link = false;
    if let Ok(link_sel) = Selector::parse("link") {
        for el in doc.select(&link_sel) {
            let rel = el.value().attr("rel").unwrap_or("").to_ascii_lowercase();
            let rel_tokens: Vec<&str> = rel.split_whitespace().collect();
            if canonical.is_empty()
                && rel_tokens.contains(&"canonical")
                && let Some(href) = el.value().attr("href")
            {
                let trimmed = href.trim();
                if !trimmed.is_empty() {
                    canonical = trimmed.to_string();
                }
            }
            if rel_tokens.contains(&"alternate")
                && let Some(tp) = el.value().attr("type")
            {
                let tpl = tp.to_ascii_lowercase();
                if tpl.contains("rss+xml") || tpl.contains("atom+xml") {
                    has_rss_link = true;
                }
            }
        }
    }

    // Headings
    let mut h1 = Vec::new();
    let mut h1_count = 0usize;
    let mut headings = Vec::new();
    let mut heading_levels = Vec::new();
    if let Ok(hsel) = Selector::parse("h1, h2, h3, h4, h5, h6") {
        for el in doc.select(&hsel) {
            let tag = el.value().name().to_ascii_lowercase();
            let level = tag
                .strip_prefix('h')
                .and_then(|d| d.parse::<u8>().ok())
                .unwrap_or(0);
            if (1..=6).contains(&level) {
                heading_levels.push(level);
            }
            let text = collapse_ws(&el.text().collect::<String>());
            if level == 1 {
                h1_count += 1;
                if !text.is_empty() && h1.len() < 8 {
                    h1.push(text);
                }
            } else if (level == 2 || level == 3) && !text.is_empty() && headings.len() < 16 {
                headings.push(text);
            }
        }
    }

    // JSON-LD blocks
    let mut json_ld_count = 0usize;
    let mut schema_types = Vec::new();
    let mut json_ld_summaries = Vec::new();
    let mut jsonld_errors = Vec::new();
    if let Ok(script_sel) = Selector::parse("script") {
        for el in doc.select(&script_sel) {
            let is_ld = el
                .value()
                .attr("type")
                .is_some_and(|t| t.trim().eq_ignore_ascii_case("application/ld+json"));
            if !is_ld {
                continue;
            }
            json_ld_count += 1;
            let raw = el.text().collect::<String>();
            let trimmed = raw.trim();
            if trimmed.is_empty() {
                jsonld_errors.push("Empty JSON-LD script block".into());
                continue;
            }
            match serde_json::from_str::<serde_json::Value>(trimmed) {
                Ok(val) => collect_jsonld_from_value(&val, &mut schema_types, &mut json_ld_summaries),
                Err(err) => jsonld_errors.push(format!("Invalid JSON-LD syntax: {err}")),
            }
        }
    }

    // Internal links (same host, non-empty, not #, mailto:, tel:)
    let mut internal_link_count = 0usize;
    if let Ok(a_sel) = Selector::parse("a[href]") {
        for el in doc.select(&a_sel) {
            let Some(raw_href) = el.value().attr("href") else {
                continue;
            };
            let href = raw_href.trim();
            if href.is_empty() {
                continue;
            }
            let lower = href.to_ascii_lowercase();
            if lower.starts_with('#') || lower.starts_with("mailto:") || lower.starts_with("tel:") {
                continue;
            }
            if let Some(ref base) = base_url {
                if let Ok(resolved) = base.join(href)
                    && resolved.host_str() == base.host_str()
                    && resolved.port_or_known_default() == base.port_or_known_default()
                {
                    internal_link_count += 1;
                }
            } else if href.starts_with('/') {
                internal_link_count += 1;
            }
        }
    }

    // Body word count & excerpt
    let body_el = Selector::parse("body")
        .ok()
        .and_then(|sel| doc.select(&sel).next());
    let mut body_text_buf = String::new();
    if let Some(body) = body_el {
        walk_element_text(body, &["script", "style", "noscript"], &mut body_text_buf);
    } else {
        walk_element_text(
            doc.root_element(),
            &["script", "style", "noscript"],
            &mut body_text_buf,
        );
    }
    let visible_body = collapse_ws(&body_text_buf);
    let body_word_count = visible_body.split_whitespace().count();

    let excerpt_root = Selector::parse("main")
        .ok()
        .and_then(|sel| doc.select(&sel).next())
        .or_else(|| {
            Selector::parse("article")
                .ok()
                .and_then(|sel| doc.select(&sel).next())
        })
        .or(body_el)
        .unwrap_or_else(|| doc.root_element());
    let mut excerpt_buf = String::new();
    walk_element_text(
        excerpt_root,
        &[
            "script", "style", "noscript", "nav", "header", "footer", "iframe", "svg", "form",
        ],
        &mut excerpt_buf,
    );
    let text_excerpt: String = collapse_ws(&excerpt_buf).chars().take(2000).collect();

    // Date & author signals
    let time_datetime = Selector::parse("time[datetime]")
        .ok()
        .and_then(|sel| doc.select(&sel).next())
        .and_then(|el| el.value().attr("datetime"))
        .map(|s| s.trim().to_string())
        .unwrap_or_default();

    let published_date = meta_by_prop
        .get("article:published_time")
        .filter(|s| !s.is_empty())
        .or_else(|| meta_by_name.get("date").filter(|s| !s.is_empty()))
        .or_else(|| meta_by_name.get("dc.date").filter(|s| !s.is_empty()))
        .cloned()
        .unwrap_or(time_datetime);

    let modified_date = meta_by_prop
        .get("article:modified_time")
        .filter(|s| !s.is_empty())
        .or_else(|| meta_by_name.get("last-modified").filter(|s| !s.is_empty()))
        .cloned()
        .unwrap_or_default();

    let author = meta_by_name
        .get("author")
        .filter(|s| !s.is_empty())
        .or_else(|| meta_by_prop.get("article:author").filter(|s| !s.is_empty()))
        .cloned()
        .unwrap_or_default();

    // AI meta tags & indexability
    let mut ai_meta_tags = Vec::new();
    let combined_ai_directives: Vec<&str> = robots_contents
        .iter()
        .chain(googlebot_contents.iter())
        .chain(x_robots_contents.iter())
        .map(String::as_str)
        .collect();
    for directive_tag in ["nosnippet", "noai", "noimageai"] {
        if combined_ai_directives
            .iter()
            .any(|c| c.to_ascii_lowercase().contains(directive_tag))
        {
            ai_meta_tags.push(directive_tag.to_string());
        }
    }

    let has_noindex = robots_contents
        .iter()
        .chain(x_robots_contents.iter())
        .any(|c| c.to_ascii_lowercase().contains("noindex"));

    let has_og = meta_by_prop
        .get("og:title")
        .is_some_and(|s| !s.trim().is_empty())
        && meta_by_prop
            .get("og:description")
            .is_some_and(|s| !s.trim().is_empty());

    // Images
    let mut img_count = 0usize;
    let mut imgs_with_alt = 0usize;
    if let Ok(img_sel) = Selector::parse("img") {
        for el in doc.select(&img_sel) {
            img_count += 1;
            if el.value().attr("alt").is_some_and(|a| !a.trim().is_empty()) {
                imgs_with_alt += 1;
            }
        }
    }

    let html_lower = input.html.to_ascii_lowercase();
    let has_spa_marker = html_lower.contains("id=\"root\"")
        || html_lower.contains("id=\"app\"")
        || html_lower.contains("id=\"__next\"")
        || html_lower.contains("id=\"__nuxt\"")
        || html_lower.contains("<script");
    let needs_js_verification = body_word_count < 50 && has_spa_marker;

    PageAiView {
        url: input.url.clone(),
        page_type,
        title,
        meta_description,
        canonical,
        h1,
        h1_count,
        headings,
        heading_levels,
        json_ld_count,
        schema_types,
        json_ld_summaries,
        jsonld_errors,
        internal_link_count,
        body_word_count,
        text_excerpt,
        published_date,
        modified_date,
        author,
        ai_meta_tags,
        has_noindex,
        has_og,
        has_rss_link,
        img_count,
        imgs_with_alt,
        needs_js_verification,
    }
}

fn check_heading_hierarchy(levels: &[u8]) -> (bool, usize, bool) {
    let unique: HashSet<u8> = levels.iter().copied().collect();
    let mut skipped = false;
    for pair in levels.windows(2) {
        if pair[1] > pair[0] + 1 {
            skipped = true;
            break;
        }
    }
    let passed = !skipped && !levels.is_empty() && unique.len() >= 2;
    (passed, unique.len(), skipped)
}

pub fn evaluate_page_16_checks(input: &PageAuditInput) -> Page16CheckReport {
    let v = extract_page_ai_view(input);
    let mut checks = Vec::with_capacity(13);

    let title_ok = v.title.chars().count() >= 10;
    checks.push(CheckResult {
        id: "title".into(),
        label: "Clear page title".into(),
        passed: title_ok,
        score: if title_ok { 10 } else { 0 },
        max_score: 10,
        details: if v.title.is_empty() {
            "No <title> found.".into()
        } else {
            format!("Found title ({} chars).", v.title.chars().count())
        },
    });

    let desc_ok = v.meta_description.chars().count() >= 50;
    checks.push(CheckResult {
        id: "meta-description".into(),
        label: "Meta description".into(),
        passed: desc_ok,
        score: if desc_ok { 10 } else { 0 },
        max_score: 10,
        details: if v.meta_description.is_empty() {
            "No meta description found.".into()
        } else {
            format!(
                "Found description ({} chars).",
                v.meta_description.chars().count()
            )
        },
    });

    let canonical_ok = !v.canonical.is_empty();
    checks.push(CheckResult {
        id: "canonical".into(),
        label: "Canonical URL".into(),
        passed: canonical_ok,
        score: if canonical_ok { 8 } else { 0 },
        max_score: 8,
        details: if canonical_ok {
            format!("Canonical: {}", v.canonical)
        } else {
            "No canonical tag found.".into()
        },
    });

    let h1_ok = v.h1_count == 1;
    checks.push(CheckResult {
        id: "h1".into(),
        label: "Single H1 heading".into(),
        passed: h1_ok,
        score: if h1_ok { 8 } else { 0 },
        max_score: 8,
        details: format!("Found {} h1 tag(s).", v.h1_count),
    });

    let schema_ok = v.json_ld_count > 0;
    checks.push(CheckResult {
        id: "schema".into(),
        label: "Structured data present".into(),
        passed: schema_ok,
        score: if schema_ok { 8 } else { 0 },
        max_score: 8,
        details: if schema_ok {
            format!("Found {} JSON-LD block(s).", v.json_ld_count)
        } else {
            "No JSON-LD structured data found.".into()
        },
    });

    let recognized_found: Vec<&str> = v
        .schema_types
        .iter()
        .filter_map(|t| {
            RECOGNIZED_SCHEMA_TYPES
                .iter()
                .copied()
                .find(|r| *r == t.as_str())
        })
        .collect();
    let schema_types_ok = !recognized_found.is_empty();
    checks.push(CheckResult {
        id: "schema-types".into(),
        label: "Schema types identified".into(),
        passed: schema_types_ok,
        score: if schema_types_ok { 8 } else { 0 },
        max_score: 8,
        details: if schema_types_ok {
            format!("Types: {}", recognized_found.join(", "))
        } else {
            "No recognized @type found in JSON-LD.".into()
        },
    });

    checks.push(CheckResult {
        id: "og".into(),
        label: "Open Graph basics".into(),
        passed: v.has_og,
        score: if v.has_og { 8 } else { 0 },
        max_score: 8,
        details: if v.has_og {
            "og:title and og:description found.".into()
        } else {
            "Missing og:title and/or og:description.".into()
        },
    });

    let links_ok = v.internal_link_count >= 5;
    checks.push(CheckResult {
        id: "internal-links".into(),
        label: "Internal linking".into(),
        passed: links_ok,
        score: if links_ok { 10 } else { 0 },
        max_score: 10,
        details: format!("Found {} internal links.", v.internal_link_count),
    });

    let alt_ratio = if v.img_count == 0 {
        1.0
    } else {
        v.imgs_with_alt as f64 / v.img_count as f64
    };
    let alt_ok = alt_ratio >= 0.8;
    checks.push(CheckResult {
        id: "image-alt".into(),
        label: "Image alt coverage".into(),
        passed: alt_ok,
        score: if alt_ok { 8 } else { 0 },
        max_score: 8,
        details: if v.img_count == 0 {
            "No images on page.".into()
        } else {
            format!("{}/{} images include alt text.", v.imgs_with_alt, v.img_count)
        },
    });

    let depth_ok = v.body_word_count >= 250;
    checks.push(CheckResult {
        id: "text-depth".into(),
        label: "Readable content depth".into(),
        passed: depth_ok,
        score: if depth_ok { 12 } else { 0 },
        max_score: 12,
        details: format!("Estimated {} words in body text.", v.body_word_count),
    });

    let indexable_ok = !v.has_noindex;
    checks.push(CheckResult {
        id: "indexability".into(),
        label: "Indexable for discovery".into(),
        passed: indexable_ok,
        score: if indexable_ok { 10 } else { 0 },
        max_score: 10,
        details: if v.has_noindex {
            "Page has noindex directive.".into()
        } else {
            "No noindex directive found.".into()
        },
    });

    let ai_meta_ok = v.ai_meta_tags.is_empty();
    checks.push(CheckResult {
        id: "ai-meta-tags".into(),
        label: "AI-accessible meta tags".into(),
        passed: ai_meta_ok,
        score: if ai_meta_ok { 6 } else { 0 },
        max_score: 6,
        details: if ai_meta_ok {
            "No restrictive AI meta tags.".into()
        } else {
            format!("Restrictive tags: {}", v.ai_meta_tags.join(", "))
        },
    });

    let (heading_ok, unique_levels, skipped) = check_heading_hierarchy(&v.heading_levels);
    let heading_details = if v.heading_levels.is_empty() {
        "No headings found on page.".into()
    } else if unique_levels < 2 {
        format!("Only {unique_levels} heading level used — add H2/H3 structure for AI chunking.")
    } else if skipped {
        "Skipped heading level detected (e.g. H1 -> H3).".into()
    } else {
        format!(
            "Clean heading structure ({unique_levels} levels) — easy for AI agents to chunk and cite."
        )
    };
    checks.push(CheckResult {
        id: "heading-hierarchy".into(),
        label: "Content structure".into(),
        passed: heading_ok,
        score: if heading_ok { 6 } else { 0 },
        max_score: 6,
        details: heading_details,
    });

    let score: u16 = checks.iter().map(|c| c.score).sum();
    let score_pct = ((f64::from(score) / f64::from(PER_PAGE_MAX_POINTS)) * 100.0)
        .round()
        .clamp(0.0, 100.0) as u8;

    Page16CheckReport {
        url: v.url.clone(),
        status_code: input.status_code,
        page_type: v.page_type.clone(),
        score,
        max_score: PER_PAGE_MAX_POINTS,
        score_pct,
        checks,
        ai_view: v,
    }
}

fn validate_llms_txt_content(content: &str) -> (bool, bool, bool, usize) {
    let trimmed = content.trim();
    let len = trimmed.chars().count();
    let has_h1 = RE_H1_LINE.is_match(trimmed);
    let has_link = RE_MD_LINK.is_match(trimmed);
    let valid = has_h1 && has_link && len > 100;
    (valid, has_h1, has_link, len)
}

fn tokenize_for_alignment(text: &str) -> HashSet<String> {
    let mut cleaned = String::with_capacity(text.len());
    for ch in text.to_ascii_lowercase().chars() {
        if ch.is_ascii_alphanumeric() || ch.is_ascii_whitespace() {
            cleaned.push(ch);
        } else {
            cleaned.push(' ');
        }
    }
    cleaned
        .split_whitespace()
        .filter(|w| w.len() >= 4)
        .map(str::to_string)
        .collect()
}

fn token_overlap(a: &HashSet<String>, b: &HashSet<String>) -> f64 {
    if a.is_empty() || b.is_empty() {
        return 0.0;
    }
    let intersection = a.intersection(b).count();
    let denom = a.len().min(b.len()).max(1);
    intersection as f64 / denom as f64
}

fn intent_alignment(v: &PageAiView) -> f64 {
    let title_toks = tokenize_for_alignment(&v.title);
    let desc_toks = tokenize_for_alignment(&v.meta_description);
    let h1_toks = tokenize_for_alignment(v.h1.first().map(String::as_str).unwrap_or(""));
    (token_overlap(&title_toks, &desc_toks) + token_overlap(&title_toks, &h1_toks)) / 2.0
}

fn round_pct(val: f64) -> u8 {
    val.clamp(0.0, 100.0).round() as u8
}

fn page_richness(p: &Page16CheckReport) -> f64 {
    let v = &p.ai_view;
    let mut r = v.text_excerpt.chars().count() as f64 / 200.0;
    if !v.schema_types.is_empty() {
        r += 3.0;
    }
    if !v.json_ld_summaries.is_empty() {
        r += 2.0;
    }
    if !v.author.is_empty() {
        r += 2.0;
    }
    if !v.published_date.is_empty() || !v.modified_date.is_empty() {
        r += 2.0;
    }
    r += (v.headings.len().min(6)) as f64;
    if matches!(v.page_type.as_str(), "blog" | "docs" | "product") {
        r += 4.0;
    } else if matches!(v.page_type.as_str(), "pricing" | "other") {
        r += 2.0;
    }
    r
}

fn build_intelligence_signals(
    page_audits: &[Page16CheckReport],
    coverage: &[CoverageEntry],
    rss_feed_found: bool,
    discovered_from_sitemap: usize,
    failed_pages: usize,
    max_pages: usize,
) -> Vec<HeuristicIntelligenceSignal> {
    let total = page_audits.len().max(1) as f64;
    let frac = |count: usize| -> f64 { count as f64 / total };
    let passes_check = |check_id: &str| -> f64 {
        let count = page_audits
            .iter()
            .filter(|p| {
                p.checks
                    .iter()
                    .find(|c| c.id == check_id)
                    .is_some_and(|c| c.passed)
            })
            .count();
        frac(count)
    };

    let title_ratio = frac(
        page_audits
            .iter()
            .filter(|p| p.ai_view.title.chars().count() >= 20)
            .count(),
    );
    let meta_ratio = frac(
        page_audits
            .iter()
            .filter(|p| p.ai_view.meta_description.chars().count() >= 80)
            .count(),
    );
    let single_h1_ratio = frac(
        page_audits
            .iter()
            .filter(|p| p.ai_view.h1_count == 1)
            .count(),
    );
    let text_depth_ratio = passes_check("text-depth");
    let heading_hierarchy_ratio = passes_check("heading-hierarchy");
    let indexable_ratio = passes_check("indexability");

    let alignment_ratio = page_audits
        .iter()
        .map(|p| intent_alignment(&p.ai_view))
        .sum::<f64>()
        / total;
    let avg_internal_links = page_audits
        .iter()
        .map(|p| p.ai_view.internal_link_count as f64)
        .sum::<f64>()
        / total;
    let internal_links_norm = (avg_internal_links / 12.0).clamp(0.0, 1.0);
    let template_diversity = (coverage.len() as f64 / 5.0).clamp(0.0, 1.0);
    let sitemap_discovery =
        (discovered_from_sitemap as f64 / max_pages.max(1) as f64).clamp(0.0, 1.0);
    let crawl_success =
        (1.0 - (failed_pages as f64 / (failed_pages + page_audits.len()).max(1) as f64))
            .clamp(0.0, 1.0);

    let numeric_evidence_ratio = frac(
        page_audits
            .iter()
            .filter(|p| p.ai_view.text_excerpt.chars().any(|c| c.is_ascii_digit()))
            .count(),
    );
    let heading_rich_ratio = frac(
        page_audits
            .iter()
            .filter(|p| p.ai_view.headings.len() >= 4)
            .count(),
    );
    let faq_heading_ratio = frac(
        page_audits
            .iter()
            .filter(|p| p.ai_view.headings.iter().any(|h| RE_FAQ_HEADING.is_match(h)))
            .count(),
    );
    let answer_first_ratio = frac(
        page_audits
            .iter()
            .filter(|p| {
                let head: String = p.ai_view.text_excerpt.chars().take(200).collect();
                RE_ANSWER_FIRST.is_match(&head)
            })
            .count(),
    );
    let has_date_signals = frac(
        page_audits
            .iter()
            .filter(|p| {
                !p.ai_view.published_date.is_empty() || !p.ai_view.modified_date.is_empty()
            })
            .count(),
    );
    let has_author_ratio = frac(
        page_audits
            .iter()
            .filter(|p| !p.ai_view.author.is_empty())
            .count(),
    );

    let mk_sig = |id: &str, label: &str, raw_score: f64| -> HeuristicIntelligenceSignal {
        let score = round_pct(raw_score);
        let status = if score >= 80 {
            "Strong"
        } else if score >= 60 {
            "Moderate"
        } else {
            "Weak"
        };
        let fix_priority = if score < 45 {
            "Critical"
        } else if score < 65 {
            "High ROI"
        } else if score < 82 {
            "Quick Win"
        } else {
            "Monitor"
        };
        HeuristicIntelligenceSignal {
            id: id.into(),
            label: label.into(),
            score,
            status: status.into(),
            fix_priority: fix_priority.into(),
        }
    };

    let mut signals = vec![
        mk_sig(
            "answer-readiness",
            "Answer Readiness",
            30.0 * faq_heading_ratio
                + 30.0 * answer_first_ratio
                + 20.0 * meta_ratio
                + 20.0 * text_depth_ratio,
        ),
        mk_sig(
            "quotability",
            "Quotability",
            30.0 * heading_rich_ratio
                + 25.0 * text_depth_ratio
                + 25.0 * heading_hierarchy_ratio
                + 20.0 * alignment_ratio,
        ),
        mk_sig(
            "evidence-density",
            "Evidence Density",
            35.0 * numeric_evidence_ratio
                + 25.0 * has_author_ratio
                + 20.0 * text_depth_ratio
                + 20.0 * internal_links_norm,
        ),
        mk_sig(
            "content-depth",
            "Content Depth",
            35.0 * text_depth_ratio
                + 25.0 * template_diversity
                + 25.0 * internal_links_norm
                + 15.0 * heading_rich_ratio,
        ),
        mk_sig(
            "freshness",
            "Freshness",
            30.0 * has_date_signals
                + 25.0 * if rss_feed_found { 1.0 } else { 0.0 }
                + 20.0 * sitemap_discovery
                + 15.0 * crawl_success
                + 10.0 * indexable_ratio,
        ),
        mk_sig(
            "structural-clarity",
            "Structural Clarity",
            30.0 * heading_hierarchy_ratio
                + 25.0 * title_ratio
                + 25.0 * single_h1_ratio
                + 20.0 * heading_rich_ratio,
        ),
    ];

    signals.sort_by(|a, b| a.score.cmp(&b.score).then_with(|| a.id.cmp(&b.id)));
    signals
}

fn validate_and_score_rubric(
    rubric: &IntelligenceRubricInput,
    signals: &[HeuristicIntelligenceSignal],
) -> GtmResult<(u8, Vec<RubricDimensionScore>, Vec<RubricDivergenceWarning>)> {
    if rubric.dimensions.len() != RUBRIC_DIMENSIONS.len() {
        return Err(GtmError::Validation(format!(
            "6-dimension intelligence rubric requires exactly {} dimensions, got {}",
            RUBRIC_DIMENSIONS.len(),
            rubric.dimensions.len()
        )));
    }
    let mut seen = HashSet::new();
    let mut total_score: u16 = 0;
    let mut warnings = Vec::new();
    let mut ordered = Vec::with_capacity(RUBRIC_DIMENSIONS.len());

    for dim in &rubric.dimensions {
        if dim.rationale.trim().is_empty() {
            return Err(GtmError::Validation(format!(
                "rubric dimension '{}' requires non-empty rationale before score",
                dim.dimension
            )));
        }
        if dim.score > 5 {
            return Err(GtmError::Validation(format!(
                "rubric dimension '{}' score {} must be 0..=5",
                dim.dimension, dim.score
            )));
        }
        let norm_name = RUBRIC_DIMENSIONS
            .iter()
            .copied()
            .find(|expected| expected.eq_ignore_ascii_case(dim.dimension.trim()))
            .ok_or_else(|| {
                GtmError::Validation(format!("unknown rubric dimension '{}'", dim.dimension))
            })?;
        if !seen.insert(norm_name) {
            return Err(GtmError::Validation(format!(
                "duplicate rubric dimension '{norm_name}'"
            )));
        }
        total_score += u16::from(dim.score);

        let dim_score_100 = dim.score * 20;
        if let Some(sig) = signals.iter().find(|s| s.label == norm_name) {
            let delta = dim_score_100.abs_diff(sig.score);
            if delta > 25 {
                warnings.push(RubricDivergenceWarning {
                    dimension: norm_name.into(),
                    rubric_score: dim_score_100,
                    heuristic_score: sig.score,
                    delta,
                });
            }
        }

        ordered.push(RubricDimensionScore {
            dimension: norm_name.into(),
            rationale: dim.rationale.trim().to_string(),
            score: dim.score,
            key_finding: dim.key_finding.trim().to_string(),
        });
    }

    let intelligence_score = round_pct((f64::from(total_score) / 6.0) * 20.0);
    Ok((intelligence_score, ordered, warnings))
}

pub fn aggregate_site_16_checks(input: &Site16AuditInput) -> GtmResult<Aeo16SiteAuditReport> {
    if input.pages.is_empty() {
        return Err(GtmError::Validation(
            "cannot aggregate 16-check AEO audit with 0 crawled pages".into(),
        ));
    }

    let page_audits: Vec<Page16CheckReport> =
        input.pages.iter().map(evaluate_page_16_checks).collect();
    let total_pages = page_audits.len();

    // Aggregate the 13 per-page checks with >=80% pass threshold
    let mut checks = Vec::with_capacity(16);
    for idx in 0..13 {
        let template = &page_audits[0].checks[idx];
        let pass_count = page_audits
            .iter()
            .filter(|p| p.checks[idx].passed)
            .count();
        let passed = (pass_count as f64 / total_pages as f64) >= MULTI_PAGE_THRESHOLD;
        checks.push(CheckResult {
            id: template.id.clone(),
            label: template.label.clone(),
            passed,
            score: if passed { template.max_score } else { 0 },
            max_score: template.max_score,
            details: format!("{pass_count}/{total_pages} pages passed this check."),
        });
    }

    // Site check 14: llms-txt (probe both /llms.txt and /.well-known/llms.txt; track /llms-full.txt)
    let mut llms_txt_paths_found = Vec::new();
    let mut chosen_llms: Option<&str> = None;
    if let Some(ref root_llms) = input.llms_txt
        && !root_llms.trim().is_empty()
    {
        llms_txt_paths_found.push("/llms.txt".into());
        chosen_llms = Some(root_llms.as_str());
    }
    if let Some(ref wk_llms) = input.well_known_llms_txt
        && !wk_llms.trim().is_empty()
    {
        llms_txt_paths_found.push("/.well-known/llms.txt".into());
        let root_valid = chosen_llms.is_some_and(|c| validate_llms_txt_content(c).0);
        if !root_valid {
            chosen_llms = Some(wk_llms.as_str());
        }
    }
    let llms_full_txt_found = input
        .llms_full_txt
        .as_deref()
        .is_some_and(|s| !s.trim().is_empty());

    let (llms_valid, llms_details) = match chosen_llms {
        None => (
            false,
            "No /llms.txt or /.well-known/llms.txt found.".to_string(),
        ),
        Some(content) => {
            let (valid, has_h1, has_link, len) = validate_llms_txt_content(content);
            if valid {
                (
                    true,
                    format!(
                        "Valid llms.txt at {} ({len} chars, H1 + links).",
                        llms_txt_paths_found.join(", ")
                    ),
                )
            } else {
                (
                    false,
                    format!(
                        "llms.txt incomplete (len={len}, hasH1={has_h1}, hasLink={has_link})."
                    ),
                )
            }
        }
    };
    checks.push(CheckResult {
        id: "llms-txt".into(),
        label: "llms.txt valid".into(),
        passed: llms_valid,
        score: if llms_valid { 10 } else { 0 },
        max_score: 10,
        details: llms_details,
    });

    // Site check 15: ai-bot-access (9 AI bots + full 14-bot RFC 9309 matrix)
    let bot_matrix = evaluate_robots_ai_matrix(input.robots_txt.as_deref());
    let ai_bot_blocked: Vec<String> = AUDIT_9_AI_BOTS
        .iter()
        .filter_map(|target| {
            bot_matrix
                .iter()
                .find(|b| b.bot_name.eq_ignore_ascii_case(target))
                .filter(|b| !b.allowed)
                .map(|b| b.bot_name.clone())
        })
        .collect();
    let ai_bot_ok = ai_bot_blocked.is_empty();
    checks.push(CheckResult {
        id: "ai-bot-access".into(),
        label: "AI bot access".into(),
        passed: ai_bot_ok,
        score: if ai_bot_ok { 12 } else { 0 },
        max_score: 12,
        details: if ai_bot_ok {
            "All 9 monitored AI bots are allowed in robots.txt.".into()
        } else {
            format!("Blocked AI bots: {}", ai_bot_blocked.join(", "))
        },
    });

    // Site check 16: rss-feed
    let rss_feed_found = page_audits.iter().any(|p| p.ai_view.has_rss_link)
        || input
            .rss_feed
            .as_deref()
            .is_some_and(|xml| RE_RSS_XML.is_match(xml));
    checks.push(CheckResult {
        id: "rss-feed".into(),
        label: "RSS/Atom feed".into(),
        passed: rss_feed_found,
        score: if rss_feed_found { 8 } else { 0 },
        max_score: 8,
        details: if rss_feed_found {
            "Discoverable RSS/Atom feed detected.".into()
        } else {
            "No RSS or Atom feed discovered.".into()
        },
    });

    let foundational_earned: u16 = checks.iter().map(|c| c.score).sum();
    let foundational_score =
        round_pct((f64::from(foundational_earned) / f64::from(FOUNDATIONAL_MAX_POINTS)) * 100.0);

    // Coverage grouped by pageType, descending by pages count
    let mut by_type: BTreeMap<String, Vec<u8>> = BTreeMap::new();
    for p in &page_audits {
        by_type
            .entry(p.page_type.clone())
            .or_default()
            .push(p.score_pct);
    }
    let mut coverage: Vec<CoverageEntry> = by_type
        .into_iter()
        .map(|(page_type, scores)| {
            let pages = scores.len();
            let avg =
                (scores.iter().map(|s| f64::from(*s)).sum::<f64>() / pages as f64).round() as u8;
            CoverageEntry {
                page_type,
                pages,
                avg_score: avg,
            }
        })
        .collect();
    coverage.sort_by(|a, b| b.pages.cmp(&a.pages).then_with(|| a.page_type.cmp(&b.page_type)));

    // Prioritized fixes (11 rules -> top 8)
    let failed = |id: &str| -> bool { checks.iter().find(|c| c.id == id).is_some_and(|c| !c.passed) };
    let mut prioritized_fixes = Vec::new();
    let mut push_fix = |id: &str, title: &str, impact: &str, effort: &str, why: &str| {
        if prioritized_fixes.len() < 8 {
            prioritized_fixes.push(PrioritizedFix {
                id: id.into(),
                title: title.into(),
                impact: impact.into(),
                effort: effort.into(),
                why: why.into(),
            });
        }
    };

    if !ai_bot_blocked.is_empty() {
        push_fix(
            "ai-bot-access",
            "Unblock major AI crawlers in robots.txt",
            "High",
            "Low",
            &format!("AI bots currently blocked: {}", ai_bot_blocked.join(", ")),
        );
    }
    if failed("ai-meta-tags") {
        push_fix(
            "ai-meta-tags",
            "Remove restrictive AI meta tags",
            "High",
            "Low",
            "nosnippet/noai/noimageai directives suppress AI search snippet extraction.",
        );
    }
    if failed("schema") {
        push_fix(
            "schema",
            "Add structured data (JSON-LD) on key templates",
            "High",
            "Medium",
            "Pages lack machine-readable JSON-LD blocks for entity and graph grounding.",
        );
    }
    if failed("meta-description") || failed("title") {
        push_fix(
            "metadata-quality",
            "Standardize title and meta description quality",
            "High",
            "Low",
            "Titles >=10 chars and meta descriptions >=50 chars anchor snippet selection.",
        );
    }
    if failed("text-depth") {
        push_fix(
            "text-depth",
            "Expand answer-first content on thin pages",
            "High",
            "Medium",
            "Pages under 250 body words lack sufficient retrievable prose for AI citations.",
        );
    }
    if failed("internal-links") {
        push_fix(
            "internal-links",
            "Improve internal linking between key pages",
            "Medium",
            "Low",
            "At least 5 internal links per page strengthen crawl discovery and entity context.",
        );
    }
    if !llms_valid {
        push_fix(
            "llms-txt",
            "Publish a valid llms.txt with heading, links, and policy info",
            "Medium",
            "Low",
            "Publish /llms.txt and /.well-known/llms.txt with an H1, markdown links, and >100 chars.",
        );
    }
    if failed("rss-feed") {
        push_fix(
            "rss-feed",
            "Add an RSS or Atom feed",
            "Medium",
            "Low",
            "Syndication feeds accelerate fresh-content discovery across AI search engines.",
        );
    }
    if failed("heading-hierarchy") {
        push_fix(
            "heading-hierarchy",
            "Improve content structure with clear heading levels",
            "Medium",
            "Low",
            "Use >=2 heading levels without skipping levels (H1 -> H2 -> H3) for clean chunking.",
        );
    }
    if failed("schema-types") {
        push_fix(
            "schema-types",
            "Add recognized schema types to JSON-LD",
            "Medium",
            "Medium",
            "Include recognized Schema.org @type entities (Organization, WebSite, Article, Product, FAQPage).",
        );
    }
    if !coverage.iter().any(|c| c.page_type == "docs") {
        push_fix(
            "docs-coverage",
            "Create a docs/knowledge section for product facts",
            "Medium",
            "Medium",
            "Documentation and guide templates consistently attract high AI citation share.",
        );
    }

    // Worst pages (bottom 5 ascending by score/maxScore)
    let mut sorted_worst: Vec<&Page16CheckReport> = page_audits.iter().collect();
    sorted_worst.sort_by(|a, b| {
        let ra = f64::from(a.score) / f64::from(a.max_score.max(1));
        let rb = f64::from(b.score) / f64::from(b.max_score.max(1));
        ra.partial_cmp(&rb)
            .unwrap_or(std::cmp::Ordering::Equal)
            .then_with(|| a.url.cmp(&b.url))
    });
    let worst_pages: Vec<WorstPageEntry> = sorted_worst
        .into_iter()
        .take(5)
        .map(|p| WorstPageEntry {
            url: p.url.clone(),
            score: p.score,
            max_score: p.max_score,
            score_pct: p.score_pct,
            page_type: p.page_type.clone(),
        })
        .collect();

    // Pages for review (top 5: first home page, then descending by pageRichness)
    let mut pages_for_review: Vec<Page16CheckReport> = Vec::new();
    let mut seen_urls = HashSet::new();
    if let Some(home) = page_audits.iter().find(|p| p.page_type == "home") {
        seen_urls.insert(home.url.clone());
        pages_for_review.push(home.clone());
    }
    let mut by_richness: Vec<&Page16CheckReport> = page_audits.iter().collect();
    by_richness.sort_by(|a, b| {
        page_richness(b)
            .partial_cmp(&page_richness(a))
            .unwrap_or(std::cmp::Ordering::Equal)
            .then_with(|| a.url.cmp(&b.url))
    });
    for p in by_richness {
        if pages_for_review.len() >= 5 {
            break;
        }
        if seen_urls.insert(p.url.clone()) {
            pages_for_review.push(p.clone());
        }
    }

    let discovered_from_sitemap = input.discovered_from_sitemap.unwrap_or_else(|| {
        input
            .sitemap_xml
            .as_deref()
            .map(|xml| RE_LOC_TAG.find_iter(xml).count())
            .unwrap_or(0)
    });
    let max_pages = input.max_pages.unwrap_or_else(|| total_pages.max(1));

    let intelligence_signals = build_intelligence_signals(
        &page_audits,
        &coverage,
        rss_feed_found,
        discovered_from_sitemap,
        input.failed_pages,
        max_pages,
    );

    let heuristic_intelligence_score = round_pct(
        intelligence_signals
            .iter()
            .map(|s| f64::from(s.score))
            .sum::<f64>()
            / intelligence_signals.len().max(1) as f64,
    );
    let provisional_score = round_pct(
        0.5 * f64::from(foundational_score) + 0.5 * f64::from(heuristic_intelligence_score),
    );
    let provisional_grade = score_to_grade(provisional_score);

    // Marqit Rational Vetoes (SearchBotRobotsBlocked ONLY on BotClass::SearchDiscovery!)
    let mut vetoes = Vec::new();
    let mut veto_messages = Vec::new();

    let blocked_search_bots: Vec<String> = bot_matrix
        .iter()
        .filter(|b| b.class == BotClass::SearchDiscovery && !b.allowed)
        .map(|b| b.bot_name.clone())
        .collect();
    if !blocked_search_bots.is_empty() {
        vetoes.push(AeoVeto::SearchBotRobotsBlocked);
        veto_messages.push(format!(
            "robots.txt blocks AI search-index crawlers: {}",
            blocked_search_bots.join(", ")
        ));
    }

    let homepage = page_audits
        .iter()
        .find(|p| p.page_type == "home")
        .unwrap_or(&page_audits[0]);
    if homepage.ai_view.has_noindex {
        vetoes.push(AeoVeto::HomepageNoindexLeak);
        veto_messages.push("Homepage meta robots or X-Robots-Tag contains 'noindex'".into());
    }

    let all_jsonld_errors: Vec<String> = page_audits
        .iter()
        .flat_map(|p| p.ai_view.jsonld_errors.iter().cloned())
        .collect();
    if !all_jsonld_errors.is_empty() {
        vetoes.push(AeoVeto::InvalidJsonLdSyntax);
        veto_messages.push(all_jsonld_errors.join("; "));
    }

    if homepage.ai_view.body_word_count < 50 && homepage.ai_view.needs_js_verification {
        vetoes.push(AeoVeto::ZeroSsrContent);
        veto_messages.push(format!(
            "Homepage raw HTML has only {} visible words behind SPA shell",
            homepage.ai_view.body_word_count
        ));
    }

    let raw_tech_ratio = Ratio::new(
        i64::from(foundational_earned) * 100,
        i64::from(FOUNDATIONAL_MAX_POINTS),
    );
    let (technical_score, tech_verdict) = apply_veto_policy(Some(raw_tech_ratio), &vetoes);

    let (
        intelligence_score,
        overall_score,
        letter_grade,
        score_state,
        verdict,
        score_interval,
        rubric_dimensions,
        divergence_warnings,
    ) = if let Some(ref rubric) = input.llm_rubric {
        let (intel, dims, warnings) = validate_and_score_rubric(rubric, &intelligence_signals)?;
        let raw_composite =
            round_pct(0.5 * f64::from(foundational_score) + 0.5 * f64::from(intel));
        let (final_score, final_verdict) =
            apply_veto_policy(Some(Ratio::new(i64::from(raw_composite), 1)), &vetoes);
        let grade = final_score.map(score_to_grade);
        let lo = final_score.unwrap_or(0);
        let hi = final_score.unwrap_or(0);
        (
            Some(intel),
            final_score,
            grade,
            ScoreState::Scored,
            final_verdict,
            (lo, hi),
            dims,
            warnings,
        )
    } else {
        let half_foundational = (f64::from(foundational_score) * 0.5).round() as u8;
        let max_unbound = (half_foundational.saturating_add(50)).min(100);
        (
            None,
            None,
            None,
            ScoreState::PartialTechnicalOnly,
            tech_verdict,
            (half_foundational, max_unbound),
            Vec::new(),
            Vec::new(),
        )
    };

    Ok(Aeo16SiteAuditReport {
        domain: input.domain.clone(),
        base_url: input.base_url.clone(),
        advisory: input.llm_rubric.is_none(),
        pages_crawled: total_pages,
        foundational_earned,
        foundational_max: FOUNDATIONAL_MAX_POINTS,
        foundational_score,
        technical_score,
        heuristic_intelligence_score,
        provisional_score,
        provisional_grade,
        intelligence_score,
        overall_score,
        letter_grade,
        score_interval,
        score_state,
        verdict,
        vetoes,
        veto_messages,
        llms_valid,
        llms_txt_paths_found,
        llms_full_txt_found,
        ai_bot_blocked,
        bot_matrix,
        rss_feed_found,
        checks,
        coverage,
        prioritized_fixes,
        worst_pages,
        pages_for_review,
        intelligence_signals,
        rubric_dimensions,
        divergence_warnings,
        page_audits,
        computed_at: Utc::now(),
    })
}

/// Adapter converting Marqit's existing `SiteSnapshot` into a `Site16AuditInput`
/// by synthesizing representative HTML for the homepage and crawled subpages.
pub fn site_16_input_from_snapshot(snap: &SiteSnapshot) -> Site16AuditInput {
    let synthesize_page = |p: &gtm_core::CrawledPageSummary| -> PageAuditInput {
        let title_tag = p
            .title
            .as_deref()
            .map(|t| format!("<title>{t}</title>"))
            .unwrap_or_default();
        let desc_tag = p
            .meta_description
            .as_deref()
            .map(|d| format!("<meta name=\"description\" content=\"{d}\" />"))
            .unwrap_or_default();
        let canonical_tag = p
            .canonical
            .as_deref()
            .map(|c| format!("<link rel=\"canonical\" href=\"{c}\" />"))
            .unwrap_or_default();
        let robots_tag = p
            .meta_robots
            .as_deref()
            .map(|r| format!("<meta name=\"robots\" content=\"{r}\" />"))
            .unwrap_or_default();
        let og_title = p
            .og_title
            .as_deref()
            .map(|t| format!("<meta property=\"og:title\" content=\"{t}\" />"))
            .unwrap_or_default();
        let og_desc = p
            .og_description
            .as_deref()
            .map(|d| format!("<meta property=\"og:description\" content=\"{d}\" />"))
            .unwrap_or_default();

        let jsonld_scripts = if !p.jsonld_errors.is_empty() {
            "<script type=\"application/ld+json\">{invalid-json-ld</script>".to_string()
        } else if !p.jsonld_types.is_empty() {
            let graph: Vec<serde_json::Value> = p
                .jsonld_types
                .iter()
                .map(|t| serde_json::json!({ "@type": t }))
                .collect();
            let payload = serde_json::json!({
                "@context": "https://schema.org",
                "@graph": graph
            });
            format!("<script type=\"application/ld+json\">{payload}</script>")
        } else {
            String::new()
        };

        let headings_html = p
            .headings
            .iter()
            .map(|(lvl, text)| {
                let l = (*lvl).clamp(1, 6);
                format!("<h{l}>{text}</h{l}>")
            })
            .collect::<Vec<_>>()
            .join("\n");

        let links_html = p
            .internal_links
            .iter()
            .map(|href| format!("<a href=\"{href}\">Link</a>"))
            .collect::<Vec<_>>()
            .join("\n");

        let mut imgs_html = String::new();
        let with_alt = p.images_total.saturating_sub(p.images_missing_alt);
        for _ in 0..with_alt {
            imgs_html.push_str("<img src=\"/img.png\" alt=\"Descriptive visual\" />");
        }
        for _ in 0..p.images_missing_alt {
            imgs_html.push_str("<img src=\"/missing.png\" />");
        }

        // Pad body text up to visible_word_count if excerpt_text is shorter than observed count
        let excerpt_words = p.excerpt_text.split_whitespace().count();
        let padding_needed = (p.visible_word_count as usize).saturating_sub(excerpt_words);
        let padding = if padding_needed > 0 {
            vec!["context"; padding_needed].join(" ")
        } else {
            String::new()
        };

        let html = format!(
            "<!doctype html><html><head>{title_tag}{desc_tag}{canonical_tag}{robots_tag}{og_title}{og_desc}{jsonld_scripts}</head><body><nav>{links_html}</nav><main>{headings_html}<p>{}</p><p>{padding}</p>{imgs_html}</main></body></html>",
            p.excerpt_text
        );
        PageAuditInput {
            url: p.url.clone(),
            status_code: p.status_code,
            html,
            headers: BTreeMap::new(),
        }
    };

    let mut pages = vec![synthesize_page(&snap.homepage)];
    for sub in &snap.subpages {
        pages.push(synthesize_page(sub));
    }

    let llms_txt = if snap.llms_txt_present {
        let base = snap.normalized_url.trim_end_matches('/');
        Some(format!(
            "# {}\n\n> Machine-readable index for {} covering product facts, documentation, and canonical URLs.\n\n- [Home]({}/)\n",
            snap.domain, snap.domain, base
        ))
    } else {
        None
    };

    Site16AuditInput {
        domain: snap.domain.clone(),
        base_url: snap.normalized_url.clone(),
        pages,
        robots_txt: snap.robots_txt.clone(),
        llms_txt,
        well_known_llms_txt: None,
        llms_full_txt: None,
        sitemap_xml: None,
        rss_feed: None,
        discovered_from_sitemap: Some(snap.sitemap_url_count as usize),
        failed_pages: 0,
        max_pages: None,
        llm_rubric: None,
    }
}

pub fn render_aeo_16_audit_markdown(report: &Aeo16SiteAuditReport) -> String {
    let mut out = String::new();
    let date_str = report.computed_at.format("%Y-%m-%d").to_string();

    out.push_str(&format!("# AEO/GEO Audit — {}\n\n", report.domain));
    out.push_str(&format!(
        "**Audited:** {} · **Pages crawled:** {}\n\n",
        date_str, report.pages_crawled
    ));

    // Score section
    out.push_str("## Score\n\n");
    out.push_str("| Pillar | Score | Status / Notes |\n");
    out.push_str("|---|---:|---|\n");
    out.push_str(&format!(
        "| Foundational (16 checks) | {}/100 ({}/{} pts) | Deterministic technical & crawl foundation |\n",
        report.foundational_score, report.foundational_earned, report.foundational_max
    ));
    match (report.intelligence_score, report.overall_score, &report.letter_grade) {
        (Some(intel), Some(overall), Some(grade)) => {
            out.push_str(&format!(
                "| Intelligence (6 dimensions) | {intel}/100 | Grounded 6-dimension rubric evaluation |\n"
            ));
            out.push_str(&format!(
                "| **Final Composite** | **{overall}/100 ({grade})** | Verdict: {:?} (State: {:?}) |\n\n",
                report.verdict, report.score_state
            ));
        }
        (Some(intel), None, None) => {
            out.push_str(&format!(
                "| Intelligence (6 dimensions) | {intel}/100 | Grounded 6-dimension rubric evaluation |\n"
            ));
            out.push_str(&format!(
                "| **Final Composite** | **BLOCKED (vetoes: {})** | Verdict: {:?} (State: {:?}) |\n\n",
                report.vetoes.len(),
                report.verdict,
                report.score_state
            ));
        }
        _ => {
            out.push_str(&format!(
                "| Intelligence (Heuristic Prior) | {}/100 (unbound) | `ScoreState::PartialTechnicalOnly` — provisional estimate only |\n",
                report.heuristic_intelligence_score
            ));
            out.push_str(&format!(
                "| **Provisional Estimate** | **{} / 100 ({})** | Unbound overall score (`null`); interval [{}, {}], Verdict: {:?} |\n\n",
                report.provisional_score,
                report.provisional_grade,
                report.score_interval.0,
                report.score_interval.1,
                report.verdict
            ));
        }
    }

    if !report.veto_messages.is_empty() {
        out.push_str("### Critical Technical Vetoes\n\n");
        for msg in &report.veto_messages {
            out.push_str(&format!("- **VETO:** {msg}\n"));
        }
        out.push('\n');
    }

    // Foundational Checks (failures grouped at the top)
    out.push_str("## Foundational Checks\n\n");
    out.push_str("| Status | Check | Points | Details |\n");
    out.push_str("|---|---|---:|---|\n");
    let mut ordered_checks: Vec<&CheckResult> = report.checks.iter().collect();
    ordered_checks.sort_by_key(|c| c.passed);
    for c in ordered_checks {
        let icon = if c.passed { "✓" } else { "✗" };
        out.push_str(&format!(
            "| {icon} | {} | {}/{} | {} |\n",
            c.label, c.score, c.max_score, c.details
        ));
    }
    out.push('\n');

    // Intelligence Evaluation
    out.push_str("## Intelligence Evaluation\n\n");
    if !report.rubric_dimensions.is_empty() {
        for dim in &report.rubric_dimensions {
            let finding = if dim.key_finding.is_empty() {
                String::new()
            } else {
                format!(" *{}*", dim.key_finding)
            };
            out.push_str(&format!(
                "**{} — {}/5 ({}/100).** {}{}\n\n",
                dim.dimension,
                dim.score,
                dim.score * 20,
                dim.rationale,
                finding
            ));
        }
        if !report.divergence_warnings.is_empty() {
            out.push_str("### Rubric vs. Heuristic Divergence Warnings (>25 pts)\n\n");
            for w in &report.divergence_warnings {
                out.push_str(&format!(
                    "- **{}**: rubric {} vs heuristic {} (delta {} pts) — verify grounding in `pagesForReview`.\n",
                    w.dimension, w.rubric_score, w.heuristic_score, w.delta
                ));
            }
            out.push('\n');
        }
    } else {
        out.push_str("_6-dimension LLM rubric unbound (`ScoreState::PartialTechnicalOnly`). Showing deterministic heuristic intelligence priors below:_\n\n");
    }

    out.push_str("| Signal | Score | Status | Priority |\n");
    out.push_str("|---|---:|---|---|\n");
    for s in &report.intelligence_signals {
        out.push_str(&format!(
            "| {} | {}/100 | {} | {} |\n",
            s.label, s.score, s.status, s.fix_priority
        ));
    }
    out.push('\n');

    // Prioritized Fixes
    out.push_str("## Prioritized Fixes\n\n");
    if report.prioritized_fixes.is_empty() {
        out.push_str("No prioritized foundational fixes triggered — all deterministic thresholds passed.\n\n");
    } else {
        for (i, fix) in report.prioritized_fixes.iter().enumerate() {
            out.push_str(&format!(
                "{}. **{}** (Impact: {}, Effort: {}) — {}\n",
                i + 1,
                fix.title,
                fix.impact,
                fix.effort,
                fix.why
            ));
        }
        out.push('\n');
    }

    // Weakest Pages
    out.push_str("## Weakest Pages\n\n");
    out.push_str("| Score | Points | Page Type | URL |\n");
    out.push_str("|---:|---:|---|---|\n");
    for w in &report.worst_pages {
        out.push_str(&format!(
            "| {}% | {}/{} | {} | {} |\n",
            w.score_pct, w.score, w.max_score, w.page_type, w.url
        ));
    }
    out.push('\n');

    // Recommendation
    out.push_str("## Recommendation\n\n");
    if report.prioritized_fixes.is_empty() && report.vetoes.is_empty() {
        out.push_str(&format!(
            "{} passes all 16 foundational AEO checks ({}/142). Next, hand off to `improve-aeo-geo` for GEO quotability, citation density, and fresh `sitemap.xml` `<lastmod>` optimization.",
            report.domain, report.foundational_earned
        ));
    } else {
        out.push_str(&format!(
            "{} scored {}/100 foundational ({}/142 points) with {} prioritized fix(es). Hand off this report to `improve-aeo-geo` to generate framework-specific P1–P4 remediation patches as a `CodePrDraft`.",
            report.domain,
            report.foundational_score,
            report.foundational_earned,
            report.prioritized_fixes.len()
        ));
    }
    out.push('\n');

    out
}
