use crate::fetcher::{FetchResponse, HttpFetcher, ReqwestSsrfFetcher};
use chrono::{Datelike, Utc};
use gtm_core::{BrandDna, GtmError, GtmResult, SsrfPolicy};
use regex::Regex;
use scraper::{Html, Selector};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::sync::LazyLock;
use url::Url;

static MD_LINK_RE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\[([^\]]*)\]\((https?://[^)\s]+)\)").expect("valid regex"));
static BARE_URL_RE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r#"https?://[^\s)\]>,"']+"#).expect("valid regex"));
static ANCHOR_LINK_RE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\[([^\]]+)\]\(#([A-Za-z0-9_-]+)\)").expect("valid regex"));
static STAT_RE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)(?:[$€£]\s?\d[\d,]*(?:\.\d+)?(?:\s*(?:million|billion|thousand|[kmb]))?|\b\d+(?:\.\d+)?%|\b\d+(?:\.\d+)?x\b|\b\d[\d,]*\s+(?:million|billion|thousand)\b)")
        .expect("valid regex")
});
static ARXIV_RE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?i)arxiv\.org/abs/([^\s)\]>]+)").expect("valid regex"));
static ARXIV_VALID_ID_RE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"^(\d{2})(\d{2})\.(\d{4,5})(?:v\d+)?$").expect("valid regex"));
static AUTHORITY_RE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b(McKinsey|Gartner|Forrester|Harvard(?:\s+Business\s+Review)?|Stanford|MIT|Deloitte|IDC|Pew\s+Research|Statista|Oxford|G2)\b")
        .expect("valid regex")
});
static CITATION_RE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)(?:[A-Z][a-z]+\s+et\s+al\.(?:,?\s*\d{4})?|arxiv\.org/abs/\S+|\b(?:KDD|NeurIPS|ICML|ACL|EMNLP|CHI)\s+20\d{2}\b)")
        .expect("valid regex")
});
static FOUNDED_YEAR_RE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\bfounded\s+(?:in\s+)?(19\d{2}|20\d{2})\b").expect("valid regex")
});
static REPORT_YEAR_RE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b(20\d{2})\s+(?:report|study|survey|benchmark|whitepaper|research|index)\b|\b(?:published|released)\s+(?:in\s+)?(20\d{2})\b")
        .expect("valid regex")
});
static OVER_SPECIFIC_STAT_RE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\bexact(?:ly)?\s+(?:\d+%|\$[\d,]+)\b|\b100%\s+of\s+(?:enterprises|companies|users|teams|customers)\b")
        .expect("valid regex")
});

const PAYWALL_DOMAINS: [&str; 6] = [
    "wsj.com",
    "ft.com",
    "bloomberg.com",
    "economist.com",
    "hbr.org",
    "nytimes.com",
];

const STOPWORDS: [&str; 32] = [
    "the", "and", "for", "that", "with", "this", "from", "your", "have", "are", "you", "our",
    "not", "but", "was", "were", "they", "what", "when", "will", "into", "about", "more", "than",
    "also", "been", "their", "them", "can", "all", "study", "report",
];

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ClaimType {
    ExternalUrl,
    Statistic,
    CompanyClaim,
    SourceAttribution,
    ResearchCitation,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum UrlVerificationStatus {
    Pass,
    Broken,
    Mismatch,
    Unverifiable,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum AuditSeverity {
    Critical,
    Warning,
    Pass,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExtractedClaim {
    pub claim_type: ClaimType,
    pub text: String,
    pub line: usize,
    pub url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UrlAuditResult {
    pub url: String,
    pub final_url: Option<String>,
    pub status_code: Option<u16>,
    pub verdict: UrlVerificationStatus,
    pub ssrf_blocked: bool,
    pub context: String,
    pub reason: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ContentAuditIssue {
    pub severity: AuditSeverity,
    pub claim: String,
    pub category: String,
    pub issue: String,
    pub suggested_fix: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuditSummaryCounts {
    pub total_urls_checked: usize,
    pub passed: usize,
    pub broken: usize,
    pub mismatch: usize,
    pub unverifiable: usize,
    pub unsourced_stats: usize,
    pub fabrication_flags: usize,
    pub brand_dna_conflicts: usize,
    pub consistency_issues: usize,
    pub total_claims_checked: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ContentAuditReport {
    pub slug: String,
    pub summary: AuditSummaryCounts,
    pub claims: Vec<ExtractedClaim>,
    pub url_checks: Vec<UrlAuditResult>,
    pub critical_issues: Vec<ContentAuditIssue>,
    pub warnings: Vec<ContentAuditIssue>,
    pub passed_checks: Vec<ContentAuditIssue>,
    pub audit_markdown: String,
}

pub async fn audit_content_markdown(
    slug: &str,
    markdown: &str,
    dna: Option<&BrandDna>,
    policy: &SsrfPolicy,
) -> GtmResult<ContentAuditReport> {
    let fetcher = ReqwestSsrfFetcher::new()?;
    audit_content_markdown_with_fetcher(slug, markdown, dna, policy, &fetcher).await
}

fn extract_body_text(html_or_text: &str) -> String {
    let trimmed = html_or_text.trim_start();
    if trimmed.starts_with('<') {
        let doc = Html::parse_document(html_or_text);
        let mut parts = Vec::new();
        if let Ok(title_sel) = Selector::parse("title") {
            for el in doc.select(&title_sel) {
                parts.push(el.text().collect::<Vec<_>>().join(" "));
            }
        }
        if let Ok(body_sel) = Selector::parse("body")
            && let Some(body) = doc.select(&body_sel).next()
        {
            parts.push(body.text().collect::<Vec<_>>().join(" "));
        } else {
            parts.push(doc.root_element().text().collect::<Vec<_>>().join(" "));
        }
        parts.join(" ")
    } else {
        html_or_text.to_string()
    }
}

fn extract_context_tokens(context: &str) -> (Vec<String>, Vec<String>) {
    let clean_ctx = BARE_URL_RE.replace_all(context, " ");
    let words: Vec<String> = clean_ctx
        .split(|c: char| !c.is_ascii_alphanumeric())
        .map(|w| w.to_ascii_lowercase())
        .filter(|w| w.len() >= 4 && !STOPWORDS.contains(&w.as_str()))
        .collect();
    let numbers: Vec<String> = STAT_RE
        .find_iter(&clean_ctx)
        .filter_map(|m| {
            m.as_str()
                .chars()
                .filter(|c| c.is_ascii_digit() || *c == '.')
                .collect::<String>()
                .into()
        })
        .filter(|n| !n.is_empty())
        .collect();
    (words, numbers)
}

fn is_paywall_or_challenge(url_str: &str, status_code: u16, body_lower: &str) -> bool {
    let host_paywall = Url::parse(url_str)
        .ok()
        .and_then(|u| u.host_str().map(|h| h.to_ascii_lowercase()))
        .is_some_and(|h| PAYWALL_DOMAINS.iter().any(|pd| h.ends_with(pd)));
    let path_login = url_str.to_ascii_lowercase().contains("/login")
        || url_str.to_ascii_lowercase().contains("/signin")
        || url_str.to_ascii_lowercase().contains("/subscribe")
        || url_str.to_ascii_lowercase().contains("/paywall");
    let cue = body_lower.contains("paywall")
        || body_lower.contains("subscribe to continue")
        || body_lower.contains("sign in to")
        || body_lower.contains("log in to")
        || body_lower.contains("just a moment")
        || body_lower.contains("enable javascript")
        || body_lower.contains("cf-chl")
        || body_lower.contains("captcha");

    if status_code == 401 || status_code == 403 {
        return host_paywall || path_login || cue;
    }
    if (200..300).contains(&status_code) {
        return path_login || cue;
    }
    false
}

fn check_arxiv_id(id_raw: &str, current_year: i32) -> Option<String> {
    let clean = id_raw.trim_end_matches(|c: char| !c.is_ascii_alphanumeric() && c != '.');
    if clean == "1234.56789" || clean == "0000.00000" || clean == "9999.99999" {
        return Some(format!("placeholder arXiv ID '{clean}'"));
    }
    let Some(caps) = ARXIV_VALID_ID_RE.captures(clean) else {
        return Some(format!("malformed arXiv ID '{clean}' (expected YYMM.NNNNN)"));
    };
    let yy = caps[1].parse::<i32>().unwrap_or(99);
    let mm = caps[2].parse::<u32>().unwrap_or(99);
    let current_yy = current_year % 100;
    if !(7..=current_yy).contains(&yy) || !(1..=12).contains(&mm) {
        return Some(format!("invalid or future-dated arXiv ID '{clean}'"));
    }
    None
}

fn heading_to_anchor(h: &str) -> String {
    let trimmed = h.trim().trim_start_matches('#').trim();
    let mut out = String::new();
    let mut prev_dash = false;
    for c in trimmed.chars() {
        if c.is_ascii_alphanumeric() {
            out.push(c.to_ascii_lowercase());
            prev_dash = false;
        } else if (c.is_whitespace() || c == '-') && !prev_dash && !out.is_empty() {
            out.push('-');
            prev_dash = true;
        }
    }
    out.trim_matches('-').to_string()
}

pub async fn audit_content_markdown_with_fetcher(
    slug: &str,
    markdown: &str,
    dna: Option<&BrandDna>,
    policy: &SsrfPolicy,
    fetcher: &dyn HttpFetcher,
) -> GtmResult<ContentAuditReport> {
    let mut claims = Vec::new();
    let mut url_occurrences: Vec<(String, String, usize)> = Vec::new();
    let mut headings_anchors = HashSet::new();

    for (idx, raw_line) in markdown.lines().enumerate() {
        let line_no = idx + 1;
        let line = raw_line.trim();
        if line.is_empty() {
            continue;
        }
        if line.starts_with('#') {
            headings_anchors.insert(heading_to_anchor(line));
        }

        // 1. External URLs (100% coverage of every citation occurrence)
        let mut md_spans: Vec<(usize, usize)> = Vec::new();
        for cap in MD_LINK_RE.captures_iter(line) {
            if let Some(full) = cap.get(0) {
                md_spans.push((full.start(), full.end()));
            }
            let url = cap[2].trim().to_string();
            claims.push(ExtractedClaim {
                claim_type: ClaimType::ExternalUrl,
                text: line.to_string(),
                line: line_no,
                url: Some(url.clone()),
            });
            url_occurrences.push((url, line.to_string(), line_no));
        }
        for m in BARE_URL_RE.find_iter(line) {
            if md_spans.iter().any(|&(s, e)| m.start() >= s && m.start() < e) {
                continue;
            }
            let url = m.as_str().trim_end_matches(['.', ',', ';']).to_string();
            claims.push(ExtractedClaim {
                claim_type: ClaimType::ExternalUrl,
                text: line.to_string(),
                line: line_no,
                url: Some(url.clone()),
            });
            url_occurrences.push((url, line.to_string(), line_no));
        }

        // 2. Statistics
        for m in STAT_RE.find_iter(line) {
            claims.push(ExtractedClaim {
                claim_type: ClaimType::Statistic,
                text: format!("{} ({})", m.as_str(), line),
                line: line_no,
                url: None,
            });
        }

        // 3. Company claims
        if let Some(d) = dna {
            let lower = line.to_ascii_lowercase();
            if lower.contains(&d.brand_name.to_ascii_lowercase())
                || lower.contains("our platform")
                || lower.contains("our tool")
            {
                claims.push(ExtractedClaim {
                    claim_type: ClaimType::CompanyClaim,
                    text: line.to_string(),
                    line: line_no,
                    url: None,
                });
            }
        }

        // 4. Source attributions
        if AUTHORITY_RE.is_match(line) {
            claims.push(ExtractedClaim {
                claim_type: ClaimType::SourceAttribution,
                text: line.to_string(),
                line: line_no,
                url: None,
            });
        }

        // 5. Research citations
        if CITATION_RE.is_match(line) {
            claims.push(ExtractedClaim {
                claim_type: ClaimType::ResearchCitation,
                text: line.to_string(),
                line: line_no,
                url: None,
            });
        }
    }

    enum CachedFetch {
        Ok(FetchResponse),
        SsrfOrInvalid(String),
        OtherErr(String),
    }

    // Check 100% of external URL citation occurrences through SSRF-safe fetcher (cached 1 fetch per unique URL)
    let mut fetch_cache: HashMap<String, CachedFetch> = HashMap::new();
    let mut url_checks = Vec::new();
    let mut critical_issues = Vec::new();
    let mut warnings = Vec::new();
    let mut passed_checks = Vec::new();
    let mut fabrication_flags = 0usize;
    let mut research_issue_lines: HashSet<usize> = HashSet::new();

    let current_year = Utc::now().year();

    for (url, context, line_no) in url_occurrences {
        // Validate arXiv ID syntax up front
        let mut arxiv_syntax_issue = None;
        if let Some(caps) = ARXIV_RE.captures(&url) {
            arxiv_syntax_issue = check_arxiv_id(&caps[1], current_year);
        }

        if !fetch_cache.contains_key(&url) {
            let outcome = match fetcher.get(&url, policy).await {
                Ok(resp) => CachedFetch::Ok(resp),
                Err(GtmError::SsrfBlocked(msg)) | Err(GtmError::InvalidUrl(msg)) => {
                    CachedFetch::SsrfOrInvalid(msg)
                }
                Err(e) => CachedFetch::OtherErr(e.to_string()),
            };
            fetch_cache.insert(url.clone(), outcome);
        }

        match fetch_cache.get(&url).expect("just inserted") {
            CachedFetch::SsrfOrInvalid(msg) => {
                research_issue_lines.insert(line_no);
                url_checks.push(UrlAuditResult {
                    url: url.clone(),
                    final_url: None,
                    status_code: None,
                    verdict: UrlVerificationStatus::Broken,
                    ssrf_blocked: true,
                    context: context.clone(),
                    reason: format!("SSRF guard blocked URL: {msg}"),
                });
                critical_issues.push(ContentAuditIssue {
                    severity: AuditSeverity::Critical,
                    claim: context,
                    category: "SSRF BLOCKED URL".into(),
                    issue: format!("External URL '{url}' blocked by SSRF policy ({msg})"),
                    suggested_fix: "Remove internal/private/invalid URL and cite a public HTTPS source".into(),
                });
            }
            CachedFetch::OtherErr(err_msg) => {
                research_issue_lines.insert(line_no);
                if let Some(bad_arxiv) = arxiv_syntax_issue {
                    fabrication_flags += 1;
                    url_checks.push(UrlAuditResult {
                        url: url.clone(),
                        final_url: None,
                        status_code: None,
                        verdict: UrlVerificationStatus::Broken,
                        ssrf_blocked: false,
                        context: context.clone(),
                        reason: bad_arxiv.clone(),
                    });
                    critical_issues.push(ContentAuditIssue {
                        severity: AuditSeverity::Critical,
                        claim: context,
                        category: "FABRICATED CITATION".into(),
                        issue: format!("Suspected hallucinated arXiv citation ({bad_arxiv})"),
                        suggested_fix: "Verify the paper on arxiv.org and fix the exact arXiv ID".into(),
                    });
                } else {
                    url_checks.push(UrlAuditResult {
                        url: url.clone(),
                        final_url: None,
                        status_code: None,
                        verdict: UrlVerificationStatus::Broken,
                        ssrf_blocked: false,
                        context: context.clone(),
                        reason: format!("Fetch failed: {err_msg}"),
                    });
                    critical_issues.push(ContentAuditIssue {
                        severity: AuditSeverity::Critical,
                        claim: context,
                        category: "BROKEN URL".into(),
                        issue: format!("URL '{url}' failed to resolve: {err_msg}"),
                        suggested_fix: "Verify URL spelling or replace with an accessible canonical source".into(),
                    });
                }
            }
            CachedFetch::Ok(resp) => {
                let body_text = extract_body_text(&resp.body);
                let body_lower = body_text.to_ascii_lowercase();
                let body_no_commas = body_lower.replace(',', "");

                if let Some(bad_arxiv) = arxiv_syntax_issue {
                    fabrication_flags += 1;
                    research_issue_lines.insert(line_no);
                    url_checks.push(UrlAuditResult {
                        url: url.clone(),
                        final_url: Some(resp.final_url.clone()),
                        status_code: Some(resp.status_code),
                        verdict: UrlVerificationStatus::Broken,
                        ssrf_blocked: false,
                        context: context.clone(),
                        reason: bad_arxiv.clone(),
                    });
                    critical_issues.push(ContentAuditIssue {
                        severity: AuditSeverity::Critical,
                        claim: context,
                        category: "FABRICATED CITATION".into(),
                        issue: format!("Suspected hallucinated arXiv citation ({bad_arxiv})"),
                        suggested_fix: "Verify the paper on arxiv.org and fix the exact arXiv ID".into(),
                    });
                    continue;
                }

                if is_paywall_or_challenge(&resp.final_url, resp.status_code, &body_lower) {
                    research_issue_lines.insert(line_no);
                    url_checks.push(UrlAuditResult {
                        url: url.clone(),
                        final_url: Some(resp.final_url.clone()),
                        status_code: Some(resp.status_code),
                        verdict: UrlVerificationStatus::Unverifiable,
                        ssrf_blocked: false,
                        context: context.clone(),
                        reason: format!("Paywall/login/anti-bot blocked confirmation (HTTP {})", resp.status_code),
                    });
                    warnings.push(ContentAuditIssue {
                        severity: AuditSeverity::Warning,
                        claim: context,
                        category: "UNVERIFIABLE".into(),
                        issue: format!("Paywall or challenge on '{url}' blocks verification (HTTP {})", resp.status_code),
                        suggested_fix: "Add note 'cited from [source], paywalled' or cite an open-access source".into(),
                    });
                } else if !(200..300).contains(&resp.status_code) {
                    research_issue_lines.insert(line_no);
                    url_checks.push(UrlAuditResult {
                        url: url.clone(),
                        final_url: Some(resp.final_url.clone()),
                        status_code: Some(resp.status_code),
                        verdict: UrlVerificationStatus::Broken,
                        ssrf_blocked: false,
                        context: context.clone(),
                        reason: format!("URL returned HTTP {}", resp.status_code),
                    });
                    critical_issues.push(ContentAuditIssue {
                        severity: AuditSeverity::Critical,
                        claim: context,
                        category: "BROKEN URL".into(),
                        issue: format!("URL '{url}' returned HTTP {}", resp.status_code),
                        suggested_fix: "Find updated URL or remove dead citation".into(),
                    });
                } else {
                    // 2xx OK -> verify claim/content alignment (check MISMATCH)
                    let (tokens, numbers) = extract_context_tokens(&context);
                    let number_mismatch = !numbers.is_empty()
                        && numbers.iter().any(|n| {
                            !body_lower.contains(n.as_str()) && !body_no_commas.contains(n.as_str())
                        });
                    let topic_hits = tokens
                        .iter()
                        .filter(|t| body_lower.contains(t.as_str()))
                        .count();
                    let topic_mismatch = tokens.len() >= 2 && topic_hits == 0;

                    if number_mismatch || topic_mismatch {
                        fabrication_flags += 1;
                        research_issue_lines.insert(line_no);
                        let reason = if number_mismatch {
                            "Cited numeric statistic does not appear in target page content".to_string()
                        } else {
                            "Target page content does not support key topic tokens in citing claim".to_string()
                        };
                        url_checks.push(UrlAuditResult {
                            url: url.clone(),
                            final_url: Some(resp.final_url.clone()),
                            status_code: Some(resp.status_code),
                            verdict: UrlVerificationStatus::Mismatch,
                            ssrf_blocked: false,
                            context: context.clone(),
                            reason: reason.clone(),
                        });
                        critical_issues.push(ContentAuditIssue {
                            severity: AuditSeverity::Critical,
                            claim: context,
                            category: "MISMATCH".into(),
                            issue: format!("{reason} ({url})"),
                            suggested_fix: "Update claim to match source content or link directly to the primary source".into(),
                        });
                    } else {
                        url_checks.push(UrlAuditResult {
                            url: url.clone(),
                            final_url: Some(resp.final_url.clone()),
                            status_code: Some(resp.status_code),
                            verdict: UrlVerificationStatus::Pass,
                            ssrf_blocked: false,
                            context: context.clone(),
                            reason: "HTTP 2xx and source text aligns with claim".into(),
                        });
                        passed_checks.push(ContentAuditIssue {
                            severity: AuditSeverity::Pass,
                            claim: url,
                            category: "URL VERIFIED".into(),
                            issue: "Resolved 2xx and content matched".into(),
                            suggested_fix: String::new(),
                        });
                    }
                }
            }
        }
    }

    // Check unsourced stats & 5 fabrication patterns
    let mut unsourced_stats = 0usize;
    let mut metric_values: HashMap<String, Vec<String>> = HashMap::new();
    let mut founded_years: HashSet<String> = HashSet::new();

    for (idx, raw_line) in markdown.lines().enumerate() {
        let line_no = idx + 1;
        let line = raw_line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }

        // Check arXiv citations even if not fetched as URL (check each match not inside an http(s):// URL span)
        let http_spans: Vec<(usize, usize)> = MD_LINK_RE
            .captures_iter(line)
            .filter_map(|c| c.get(2).map(|m| (m.start(), m.end())))
            .chain(BARE_URL_RE.find_iter(line).map(|m| (m.start(), m.end())))
            .collect();
        for caps in ARXIV_RE.captures_iter(line) {
            if let Some(full) = caps.get(0)
                && !http_spans
                    .iter()
                    .any(|&(s, e)| full.start() >= s && full.start() < e)
                && let Some(bad) = check_arxiv_id(&caps[1], current_year)
            {
                fabrication_flags += 1;
                research_issue_lines.insert(line_no);
                critical_issues.push(ContentAuditIssue {
                    severity: AuditSeverity::Critical,
                    claim: line.to_string(),
                    category: "FABRICATED CITATION".into(),
                    issue: bad,
                    suggested_fix: "Replace with verified arXiv URL and confirmed paper ID".into(),
                });
            }
        }

        let has_link = MD_LINK_RE.is_match(line) || BARE_URL_RE.is_match(line);
        if STAT_RE.is_match(line) && !has_link {
            unsourced_stats += 1;
            warnings.push(ContentAuditIssue {
                severity: AuditSeverity::Warning,
                claim: line.to_string(),
                category: "UNSOURCED".into(),
                issue: "Numeric statistic lacks a source URL or citation".into(),
                suggested_fix: "Add primary source hyperlink or remove unverified statistic".into(),
            });
        }

        if OVER_SPECIFIC_STAT_RE.is_match(line) {
            fabrication_flags += 1;
            critical_issues.push(ContentAuditIssue {
                severity: AuditSeverity::Critical,
                claim: line.to_string(),
                category: "FABRICATED STAT".into(),
                issue: "Suspiciously round or absolute unverified claim ('exact'/'100% of ...')".into(),
                suggested_fix: "Replace with exact empirically measured figure from cited primary source".into(),
            });
        }

        if AUTHORITY_RE.is_match(line) && !has_link {
            fabrication_flags += 1;
            critical_issues.push(ContentAuditIssue {
                severity: AuditSeverity::Critical,
                claim: line.to_string(),
                category: "MISATTRIBUTED SOURCE".into(),
                issue: "Names authoritative institution without a verifiable source URL".into(),
                suggested_fix: "Link directly to the original institution report or remove attribution".into(),
            });
        }

        for cap in REPORT_YEAR_RE.captures_iter(line) {
            let yr_str = cap.get(1).or_else(|| cap.get(2)).map(|m| m.as_str()).unwrap_or("");
            if let Ok(yr) = yr_str.parse::<i32>()
                && yr > current_year
            {
                fabrication_flags += 1;
                research_issue_lines.insert(line_no);
                critical_issues.push(ContentAuditIssue {
                    severity: AuditSeverity::Critical,
                    claim: line.to_string(),
                    category: "FUTURE-DATED SOURCE".into(),
                    issue: format!("References future-dated study/report year {yr} (current year {current_year})"),
                    suggested_fix: "Update to actual publication year or remove fabricated citation".into(),
                });
            }
        }

        // Collect internal consistency signals (one representative value/range per line so single-line ranges don't self-conflict)
        for cap in FOUNDED_YEAR_RE.captures_iter(line) {
            founded_years.insert(cap[1].to_string());
        }
        let lower = line.to_ascii_lowercase();
        for metric_key in ["conversion rate", "reply rate", "citation rate", "market share", "accuracy"] {
            if lower.contains(metric_key) {
                let line_vals: Vec<String> = STAT_RE
                    .find_iter(line)
                    .map(|m| m.as_str().to_string())
                    .collect();
                if !line_vals.is_empty() {
                    let representative = if line_vals.len() == 1 {
                        line_vals[0].clone()
                    } else {
                        line_vals.join("..")
                    };
                    metric_values
                        .entry(metric_key.to_string())
                        .or_default()
                        .push(representative);
                }
            }
        }
    }

    // Brand DNA cross-checks (5 dimensions)
    let mut brand_dna_conflicts = 0usize;
    if let Some(d) = dna {
        let md_lower = markdown.to_ascii_lowercase();
        for term in &d.banned_terms {
            let t_lower = term.to_ascii_lowercase();
            if !t_lower.is_empty() && md_lower.contains(&t_lower) {
                brand_dna_conflicts += 1;
                warnings.push(ContentAuditIssue {
                    severity: AuditSeverity::Warning,
                    claim: format!("Banned/avoided term: '{term}'"),
                    category: "BRAND DNA POSITIONING".into(),
                    issue: format!("Draft uses term '{term}' explicitly avoided in Brand DNA"),
                    suggested_fix: "Rewrite using concrete, evidence-led Brand Voice terminology".into(),
                });
            }
        }

        // Check unverified company percentage claims not backed by verified_claims
        let verified_corpus = d
            .verified_claims
            .iter()
            .map(|c| c.statement.to_ascii_lowercase())
            .collect::<Vec<_>>()
            .join(" ");
        for claim in claims
            .iter()
            .filter(|c| c.claim_type == ClaimType::CompanyClaim)
        {
            for stat in STAT_RE.find_iter(&claim.text) {
                let s = stat.as_str().to_ascii_lowercase();
                if !verified_corpus.contains(&s) && !MD_LINK_RE.is_match(&claim.text) {
                    brand_dna_conflicts += 1;
                    warnings.push(ContentAuditIssue {
                        severity: AuditSeverity::Warning,
                        claim: claim.text.clone(),
                        category: "BRAND DNA METRIC".into(),
                        issue: format!("Company metric '{s}' is not present in Brand DNA verified_claims"),
                        suggested_fix: "Ground claim in Brand DNA verified_claims or attach primary proof link".into(),
                    });
                }
            }
        }
    }

    // Internal consistency (3 checks)
    let mut consistency_issues = 0usize;
    if founded_years.len() > 1 {
        consistency_issues += 1;
        let years: Vec<String> = founded_years.into_iter().collect();
        critical_issues.push(ContentAuditIssue {
            severity: AuditSeverity::Critical,
            claim: format!("Conflicting founding years: {}", years.join(", ")),
            category: "INTERNAL CONSISTENCY".into(),
            issue: "Multiple conflicting founding years appear across sections".into(),
            suggested_fix: "Standardize founding year to verified company record".into(),
        });
    }
    for (metric, vals) in metric_values {
        let uniq: HashSet<&String> = vals.iter().collect();
        if uniq.len() > 1 {
            consistency_issues += 1;
            let joined = uniq.into_iter().cloned().collect::<Vec<_>>().join(" vs ");
            warnings.push(ContentAuditIssue {
                severity: AuditSeverity::Warning,
                claim: format!("{metric}: {joined}"),
                category: "INTERNAL CONSISTENCY".into(),
                issue: format!("Metric '{metric}' has conflicting figures across sections ({joined})"),
                suggested_fix: "Reconcile metric figures across all sections".into(),
            });
        }
    }
    for cap in ANCHOR_LINK_RE.captures_iter(markdown) {
        let anchor = cap[2].to_ascii_lowercase();
        if !headings_anchors.contains(&anchor) {
            consistency_issues += 1;
            warnings.push(ContentAuditIssue {
                severity: AuditSeverity::Warning,
                claim: format!("[{}](#{})", &cap[1], &cap[2]),
                category: "BROKEN ANCHOR".into(),
                issue: format!("Internal anchor '#{}' does not match any heading in the article", &cap[2]),
                suggested_fix: "Update anchor slug to match an existing section heading".into(),
            });
        }
    }

    let total_urls = url_checks.len();
    let passed = url_checks
        .iter()
        .filter(|u| u.verdict == UrlVerificationStatus::Pass)
        .count();
    let broken = url_checks
        .iter()
        .filter(|u| u.verdict == UrlVerificationStatus::Broken)
        .count();
    let mismatch = url_checks
        .iter()
        .filter(|u| u.verdict == UrlVerificationStatus::Mismatch)
        .count();
    let unverifiable = url_checks
        .iter()
        .filter(|u| u.verdict == UrlVerificationStatus::Unverifiable)
        .count();

    let summary = AuditSummaryCounts {
        total_urls_checked: total_urls,
        passed,
        broken,
        mismatch,
        unverifiable,
        unsourced_stats,
        fabrication_flags,
        brand_dna_conflicts,
        consistency_issues,
        total_claims_checked: claims.len(),
    };

    let research_issues = claims
        .iter()
        .filter(|c| {
            c.claim_type == ClaimType::ResearchCitation
                && research_issue_lines.contains(&c.line)
        })
        .count();

    let audit_markdown = render_audit_markdown(
        slug,
        dna,
        &summary,
        &claims,
        &critical_issues,
        &warnings,
        research_issues,
    );

    Ok(ContentAuditReport {
        slug: slug.to_string(),
        summary,
        claims,
        url_checks,
        critical_issues,
        warnings,
        passed_checks,
        audit_markdown,
    })
}

fn render_audit_markdown(
    slug: &str,
    dna: Option<&BrandDna>,
    summary: &AuditSummaryCounts,
    claims: &[ExtractedClaim],
    critical: &[ContentAuditIssue],
    warnings: &[ContentAuditIssue],
    research_issues: usize,
) -> String {
    let today = Utc::now().format("%Y-%m-%d").to_string();
    let dna_label = dna
        .map(|d| format!("{} ({})", d.brand_name, d.domain))
        .unwrap_or_else(|| "Not provided".to_string());
    let total_issues = critical.len() + warnings.len();

    let stats_total = claims
        .iter()
        .filter(|c| c.claim_type == ClaimType::Statistic)
        .count();
    let company_total = claims
        .iter()
        .filter(|c| c.claim_type == ClaimType::CompanyClaim)
        .count();
    let source_total = claims
        .iter()
        .filter(|c| c.claim_type == ClaimType::SourceAttribution)
        .count();
    let research_total = claims
        .iter()
        .filter(|c| c.claim_type == ClaimType::ResearchCitation)
        .count();

    let url_issues = summary.broken + summary.mismatch + summary.unverifiable;
    let stats_issues = summary.unsourced_stats;
    let company_issues = summary.brand_dna_conflicts;

    let mut out = String::new();
    out.push_str("# Content Audit Report\n\n");
    out.push_str(&format!("> Audited: {today}\n"));
    out.push_str("> Articles checked: 1\n");
    out.push_str(&format!("> Brand DNA: {dna_label}\n\n"));

    out.push_str("## Summary\n\n");
    out.push_str("| Category | Total | Pass | Issues |\n");
    out.push_str("|---|---|---|---|\n");
    out.push_str(&format!(
        "| External URLs | {} | {} | {} |\n",
        summary.total_urls_checked, summary.passed, url_issues
    ));
    out.push_str(&format!(
        "| Statistics | {} | {} | {} |\n",
        stats_total,
        stats_total.saturating_sub(stats_issues),
        stats_issues
    ));
    out.push_str(&format!(
        "| Company claims | {} | {} | {} |\n",
        company_total,
        company_total.saturating_sub(company_issues),
        company_issues
    ));
    out.push_str(&format!(
        "| Source attributions | {} | {} | {} |\n",
        source_total,
        source_total.saturating_sub(summary.fabrication_flags.min(source_total)),
        summary.fabrication_flags.min(source_total)
    ));
    out.push_str(&format!(
        "| Research citations | {} | {} | {} |\n\n",
        research_total,
        research_total.saturating_sub(research_issues),
        research_issues
    ));

    out.push_str(&format!(
        "**Overall: {total_issues} issues found across {} claims checked**\n\n",
        summary.total_claims_checked
    ));

    out.push_str("## Issues\n\n");
    out.push_str("### Critical (must fix before publishing)\n\n");
    out.push_str("These will damage credibility if published as-is.\n\n");
    out.push_str("| # | Article | Claim | Category | Issue | Suggested Fix |\n");
    out.push_str("|---|---|---|---|---|---|\n");
    if critical.is_empty() {
        out.push_str("| - | - | None | - | No critical issues detected | - |\n");
    } else {
        for (i, c) in critical.iter().enumerate() {
            out.push_str(&format!(
                "| {} | {} | \"{}\" | {} | {} | {} |\n",
                i + 1,
                slug,
                c.claim.replace('|', "\\|"),
                c.category,
                c.issue.replace('|', "\\|"),
                c.suggested_fix.replace('|', "\\|")
            ));
        }
    }
    out.push('\n');

    out.push_str("### Warnings (should fix)\n\n");
    out.push_str("These are not necessarily wrong but need attention.\n\n");
    out.push_str("| # | Article | Claim | Category | Issue | Suggested Fix |\n");
    out.push_str("|---|---|---|---|---|---|\n");
    if warnings.is_empty() {
        out.push_str("| - | - | None | - | No warnings detected | - |\n");
    } else {
        for (i, w) in warnings.iter().enumerate() {
            out.push_str(&format!(
                "| {} | {} | \"{}\" | {} | {} | {} |\n",
                i + 1,
                slug,
                w.claim.replace('|', "\\|"),
                w.category,
                w.issue.replace('|', "\\|"),
                w.suggested_fix.replace('|', "\\|")
            ));
        }
    }
    out.push('\n');

    out.push_str("### Passed\n\n");
    out.push_str("All other claims that checked out. List count per article, not individual items.\n\n");
    out.push_str("| Article | URLs OK | Stats OK | Company Claims OK | Total Checked |\n");
    out.push_str("|---|---|---|---|---|\n");
    out.push_str(&format!(
        "| {} | {}/{} | {}/{} | {}/{} | {} |\n",
        slug,
        summary.passed,
        summary.total_urls_checked,
        stats_total.saturating_sub(stats_issues),
        stats_total,
        company_total.saturating_sub(company_issues),
        company_total,
        summary.total_claims_checked
    ));

    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fetcher::{FetchResponse, validate_seo_url};
    use gtm_core::{BusinessModel, VerifiedClaim};
    use std::collections::HashMap;
    use std::sync::Arc;
    use std::sync::atomic::{AtomicUsize, Ordering};
    use tokio::io::{AsyncReadExt, AsyncWriteExt};
    use tokio::net::TcpListener;
    use uuid::Uuid;

    struct MapFetcher {
        responses: Arc<HashMap<String, (u16, String)>>,
    }

    impl HttpFetcher for MapFetcher {
        fn get<'a>(&'a self, raw_url: &'a str, policy: &'a SsrfPolicy) -> crate::fetcher::FetchFuture<'a> {
            let map = self.responses.clone();
            Box::pin(async move {
                let url = validate_seo_url(raw_url, policy)?;
                if let Some((status, body)) = map.get(raw_url).or_else(|| map.get(url.as_str())) {
                    Ok(FetchResponse {
                        requested_url: raw_url.to_string(),
                        final_url: url.to_string(),
                        status_code: *status,
                        ttfb_ms: 4,
                        content_type: Some("text/html".into()),
                        location: None,
                        body: body.clone(),
                        truncated: false,
                    })
                } else {
                    Ok(FetchResponse {
                        requested_url: raw_url.to_string(),
                        final_url: url.to_string(),
                        status_code: 404,
                        ttfb_ms: 4,
                        content_type: Some("text/html".into()),
                        location: None,
                        body: "Not found".into(),
                        truncated: false,
                    })
                }
            })
        }
    }

    #[tokio::test]
    async fn verifies_100_pct_urls_and_flags_broken_mismatch_unverifiable_ssrf_and_fabrication() {
        let mut responses = HashMap::new();
        responses.insert(
            "https://arxiv.org/abs/2311.09735".to_string(),
            (
                200,
                "<html><title>GEO: Generative Engine Optimization</title><body>Aggarwal et al. show 40% visibility boost in generative engines.</body></html>".to_string(),
            ),
        );
        responses.insert(
            "https://example.org/dead-link".to_string(),
            (404, "Not found".to_string()),
        );
        responses.insert(
            "https://example.org/mismatch-stat".to_string(),
            (
                200,
                "<html><body>Survey found 48% adoption among teams.</body></html>".to_string(),
            ),
        );
        responses.insert(
            "https://wsj.com/paywalled-report".to_string(),
            (
                403,
                "<html><body>Subscribe to continue reading on WSJ.</body></html>".to_string(),
            ),
        );

        let fetcher = MapFetcher {
            responses: Arc::new(responses),
        };

        let dna = BrandDna {
            workspace_id: Uuid::new_v4(),
            version: 1,
            brand_name: "Acme".into(),
            domain: "acme.dev".into(),
            one_liner: "AI visibility platform".into(),
            category: "GEO Platform".into(),
            business_model: BusinessModel::Saas,
            visual_tokens: Default::default(),
            icp_summary: "Growth teams".into(),
            value_props: vec![],
            voice_attributes: vec![],
            banned_terms: vec!["revolutionary".into()],
            competitors: vec![],
            detected_stack: vec![],
            verified_claims: vec![VerifiedClaim {
                claim_id: Uuid::new_v4(),
                statement: "Acme tracks 5 AI engines".into(),
                source_url: "https://acme.dev".into(),
            }],
            docs_ready: 5,
            updated_at: Utc::now(),
        };

        let draft = r#"# GEO Guide
According to [Aggarwal et al.](https://arxiv.org/abs/2311.09735), visibility improved 40%.
See [broken](https://example.org/dead-link) and [mismatch](https://example.org/mismatch-stat) showing 52% adoption.
Also read [WSJ](https://wsj.com/paywalled-report) and [IMDS](http://169.254.169.254/latest/meta-data).
Unlinked stat: conversion rate jumped 35% last quarter.
Conversion rate reached 42% in another section.
Gartner says 78% of teams struggle without citations.
A 2029 report claims exactly 50% growth.
Founded in 2023 and later founded in 2024.
Acme is a revolutionary tool with 99% accuracy.
Fake paper: https://arxiv.org/abs/9999.99999
"#;

        let report = audit_content_markdown_with_fetcher(
            "geo-guide",
            draft,
            Some(&dna),
            &SsrfPolicy::default(),
            &fetcher,
        )
        .await
        .expect("audit completes safely");

        assert_eq!(report.summary.total_urls_checked, 6);
        assert_eq!(report.summary.passed, 1);
        assert_eq!(report.summary.mismatch, 1);
        assert_eq!(report.summary.unverifiable, 1);
        assert!(report.summary.broken >= 2); // dead-link + ssrf-blocked + bad arxiv
        assert!(report.url_checks.iter().any(|u| u.ssrf_blocked));
        assert!(report.summary.unsourced_stats >= 1);
        assert!(report.summary.brand_dna_conflicts >= 1);
        assert!(report.summary.consistency_issues >= 2);
        assert_eq!(report.summary.fabrication_flags, 4);
        assert!(report.audit_markdown.contains("| Research citations | 2 | 1 | 1 |"));
        assert!(report.audit_markdown.contains("# Content Audit Report"));
        assert!(report.audit_markdown.contains("### Critical (must fix before publishing)"));
    }

    #[tokio::test]
    async fn blocks_redirect_to_imds_from_loopback_server() {
        let listener = TcpListener::bind("127.0.0.1:0").await.expect("bind");
        let addr = listener.local_addr().expect("addr");

        tokio::spawn(async move {
            let Ok((mut socket, _)) = listener.accept().await else {
                return;
            };
            let mut buf = [0u8; 1024];
            let _ = socket.read(&mut buf).await;
            let resp = "HTTP/1.1 302 Found\r\nLocation: http://169.254.169.254/latest/meta-data\r\nContent-Length: 0\r\nConnection: close\r\n\r\n";
            let _ = socket.write_all(resp.as_bytes()).await;
        });

        // With allow_loopback_for_tests=true, initial loopback connects to TcpListener,
        // and hop-2 302 -> 169.254.169.254 is blocked empirically by validate_seo_url/verify_host_ips.
        let policy = SsrfPolicy {
            allow_loopback_for_tests: true,
            ..Default::default()
        };
        let md = format!("Check http://{addr}/redirect and http://169.254.169.254/latest/meta-data");
        let report = audit_content_markdown("ssrf-test", &md, None, &policy)
            .await
            .expect("returns blocked report cleanly");
        assert_eq!(report.url_checks.len(), 2);
        assert!(report.url_checks.iter().all(|u| u.ssrf_blocked));
    }

    #[tokio::test]
    async fn handles_comma_numbers_single_line_ranges_arxiv_flags_and_repeated_url_claims() {
        struct CountingFetcher {
            calls: Arc<AtomicUsize>,
        }
        impl HttpFetcher for CountingFetcher {
            fn get<'a>(
                &'a self,
                raw_url: &'a str,
                policy: &'a SsrfPolicy,
            ) -> crate::fetcher::FetchFuture<'a> {
                let calls = self.calls.clone();
                Box::pin(async move {
                    let url = validate_seo_url(raw_url, policy)?;
                    calls.fetch_add(1, Ordering::SeqCst);
                    let body = if raw_url.contains("pricing") {
                        "<html><body>Pricing starts at $1,200 per year for teams.</body></html>"
                    } else if raw_url.contains("report") {
                        "<html><body>Study shows 40% visibility improvement across teams.</body></html>"
                    } else {
                        "<html><body>Not found</body></html>"
                    };
                    Ok(FetchResponse {
                        requested_url: raw_url.to_string(),
                        final_url: url.to_string(),
                        status_code: 200,
                        ttfb_ms: 2,
                        content_type: Some("text/html".into()),
                        location: None,
                        body: body.to_string(),
                        truncated: false,
                    })
                })
            }
        }

        let calls = Arc::new(AtomicUsize::new(0));
        let fetcher = CountingFetcher {
            calls: calls.clone(),
        };
        let draft = r#"# Audit Accuracy Test
Plans start at [$1,200 per year](https://example.com/pricing).
Our conversion rate jumped from 10% to 20%.
First claim: [study](https://example.com/report) shows 40% visibility improvement.
Second claim: [study again](https://example.com/report) claims 99% visibility improvement.
Bad paper: https://arxiv.org/abs/9999.99999
"#;

        let report = audit_content_markdown_with_fetcher(
            "accuracy-test",
            draft,
            None,
            &SsrfPolicy::default(),
            &fetcher,
        )
        .await
        .expect("audit succeeds");

        // 3 unique URLs fetched once each despite 4 URL citations
        assert_eq!(calls.load(Ordering::SeqCst), 3);
        // Comma-formatted $1,200 must PASS
        assert_eq!(report.url_checks[0].verdict, UrlVerificationStatus::Pass);
        // First claim on /report must PASS, second bogus claim must MISMATCH
        assert_eq!(report.url_checks[1].verdict, UrlVerificationStatus::Pass);
        assert_eq!(report.url_checks[2].verdict, UrlVerificationStatus::Mismatch);
        // Single-line range "from 10% to 20%" must NOT trigger consistency_issues
        assert_eq!(report.summary.consistency_issues, 0);
        // Mismatch + fabricated arXiv => fabrication_flags == 2
        assert_eq!(report.summary.fabrication_flags, 2);
        assert!(report.audit_markdown.contains("| Research citations | 1 | 0 | 1 |"));
    }

    #[tokio::test]
    async fn flags_both_bare_and_https_arxiv_citations_on_same_line() {
        let fetcher = MapFetcher {
            responses: Arc::new(HashMap::new()),
        };
        let draft = "See arxiv.org/abs/9999.99999 and https://arxiv.org/abs/1234.56789.";
        let report = audit_content_markdown_with_fetcher(
            "mixed-arxiv",
            draft,
            None,
            &SsrfPolicy::default(),
            &fetcher,
        )
        .await
        .expect("audit completes");

        assert_eq!(report.summary.fabrication_flags, 2);
        assert_eq!(report.url_checks.len(), 1);
        assert_eq!(
            report
                .critical_issues
                .iter()
                .filter(|c| c.category == "FABRICATED CITATION")
                .count(),
            2
        );
    }
}
