use crate::contracts::{
    ImportedKeywordRecord, KeywordIntent, KeywordPriority, KeywordRow, KeywordSource,
    render_keywords_csv, validate_keywords_csv,
};
use crate::fetcher::{
    HttpFetcher, ReqwestSsrfFetcher, redact_error_with_secret, validate_seo_url,
};
use chrono::Utc;
use gtm_core::{BrandDna, GtmError, GtmResult, SsrfPolicy};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap, HashSet};
use url::Url;

pub const AUTOCOMPLETE_SUFFIXES: [&str; 13] = [
    "",
    " for",
    " vs",
    " best",
    " how to",
    " without",
    " free",
    " alternative",
    " comparison",
    " review",
    " is",
    " can",
    " why",
];

pub const BIG_DOMAINS: [&str; 12] = [
    "nvidia.com",
    "ibm.com",
    "microsoft.com",
    "google.com",
    "deloitte.com",
    "wikipedia.org",
    "amazon.com",
    "forbes.com",
    "techcrunch.com",
    "coinmarketcap.com",
    "coingecko.com",
    "coindesk.com",
];

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum KeywordDiscoveryMethod {
    Autocomplete,
    PeopleAlsoAsk,
    Reddit,
    CompetitorSite,
    ProblemQuestion,
    AiCitation,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum KeywordExplorerDepth {
    Quick,
    Normal,
    Deep,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum KeywordExplorerMode {
    Free,
    Serpapi,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KdPriorityRule {
    pub kd_range: String,
    pub priority: KeywordPriority,
    pub rationale: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KeywordDiscoveryPlan {
    pub brand_name: String,
    pub phases: Vec<String>,
    pub discovery_methods: Vec<KeywordDiscoveryMethod>,
    pub seeds: Vec<String>,
    pub autocomplete_patterns: Vec<String>,
    pub reddit_queries: Vec<String>,
    pub competitor_queries: Vec<String>,
    pub ai_citation_queries: Vec<String>,
    pub seo_target_keywords: Vec<String>,
    pub blog_topics: Vec<String>,
    pub kd_priority_rules: Vec<KdPriorityRule>,
}

pub fn discover_keywords_plan(
    dna: &BrandDna,
    seeds: &[String],
    competitors: &[String],
) -> KeywordDiscoveryPlan {
    let mut effective_seeds: Vec<String> = seeds
        .iter()
        .map(|s| s.trim().to_ascii_lowercase())
        .filter(|s| !s.is_empty())
        .collect();
    if effective_seeds.is_empty() {
        let cat = dna.category.to_ascii_lowercase();
        effective_seeds.push(cat);
        effective_seeds.push(dna.brand_name.to_ascii_lowercase());
    }
    effective_seeds.truncate(5);

    let primary = effective_seeds[0].clone();
    let autocomplete_patterns = vec![
        primary.clone(),
        format!("{primary} for"),
        format!("{primary} vs"),
        format!("{primary} best"),
        format!("{primary} how to"),
        format!("{primary} without"),
        format!("best {primary} for teams"),
    ];

    let reddit_queries = vec![
        format!("site:reddit.com {primary} recommendation"),
        format!("site:reddit.com best {primary} 2026"),
        format!("site:reddit.com {primary} vs"),
        format!("{primary} reddit review"),
    ];

    let comp_list: Vec<String> = if competitors.is_empty() {
        dna.competitors.iter().map(|c| c.domain.clone()).collect()
    } else {
        competitors.to_vec()
    };
    let mut competitor_queries = Vec::new();
    for c in comp_list.iter().take(3) {
        let clean = c.trim().trim_start_matches("https://").trim_end_matches('/');
        if !clean.is_empty() {
            competitor_queries.push(format!("site:{clean} blog"));
            competitor_queries.push(format!("{clean} alternative"));
        }
    }

    let ai_citation_queries = vec![
        format!("what is the best {primary}"),
        format!("{primary} comparison 2026"),
        format!("how does {primary} work"),
        format!("{} pros and cons", dna.category.to_ascii_lowercase()),
    ];

    let mut seo_target_keywords = Vec::new();
    let mut blog_topics = Vec::new();
    for candidate in autocomplete_patterns
        .iter()
        .chain(ai_citation_queries.iter())
    {
        let words: Vec<&str> = candidate.split_whitespace().collect();
        if words.len() <= 3 {
            seo_target_keywords.push(candidate.clone());
        } else {
            blog_topics.push(candidate.clone());
            let core = words.iter().take(3).copied().collect::<Vec<_>>().join(" ");
            if !seo_target_keywords.contains(&core) {
                seo_target_keywords.push(core);
            }
        }
    }

    let kd_priority_rules = vec![
        KdPriorityRule {
            kd_range: "0-15".into(),
            priority: KeywordPriority::EasyWin,
            rationale: "Low competition, rapid ranking potential".into(),
        },
        KdPriorityRule {
            kd_range: "16-50".into(),
            priority: KeywordPriority::Target,
            rationale: "Balanced competition and commercial/GEO value".into(),
        },
        KdPriorityRule {
            kd_range: "broad/tangential".into(),
            priority: KeywordPriority::Content,
            rationale: "Topical authority & internal linking support".into(),
        },
        KdPriorityRule {
            kd_range: "51-100".into(),
            priority: KeywordPriority::Hard,
            rationale: "High authority required; defer to pillar clusters".into(),
        },
    ];

    KeywordDiscoveryPlan {
        brand_name: dna.brand_name.clone(),
        phases: vec![
            "brand_intelligence".into(),
            "discovery_6_methods".into(),
            "validation_pruning".into(),
            "intent_priority_clustering".into(),
            "csv_emission".into(),
        ],
        discovery_methods: vec![
            KeywordDiscoveryMethod::Autocomplete,
            KeywordDiscoveryMethod::PeopleAlsoAsk,
            KeywordDiscoveryMethod::Reddit,
            KeywordDiscoveryMethod::CompetitorSite,
            KeywordDiscoveryMethod::ProblemQuestion,
            KeywordDiscoveryMethod::AiCitation,
        ],
        seeds: effective_seeds,
        autocomplete_patterns,
        reddit_queries,
        competitor_queries,
        ai_citation_queries,
        seo_target_keywords,
        blog_topics,
        kd_priority_rules,
    }
}

pub fn build_google_suggest_url(
    query: &str,
    gl: &str,
    hl: &str,
    policy: &SsrfPolicy,
) -> GtmResult<Url> {
    build_google_suggest_url_with_base("https://www.google.com/complete/search", query, gl, hl, policy)
}

pub fn build_google_suggest_url_with_base(
    base: &str,
    query: &str,
    gl: &str,
    hl: &str,
    policy: &SsrfPolicy,
) -> GtmResult<Url> {
    let url = Url::parse_with_params(
        base,
        &[
            ("q", query),
            ("client", "firefox"),
            ("gl", gl),
            ("hl", hl),
        ],
    )
    .map_err(|e| GtmError::InvalidUrl(format!("google suggest url error: {e}")))?;
    validate_seo_url(url.as_str(), policy)
}

pub fn build_serpapi_url(
    params: &[(&str, &str)],
    api_key: &str,
    policy: &SsrfPolicy,
) -> GtmResult<Url> {
    build_serpapi_url_with_base("https://serpapi.com/search.json", params, api_key, policy)
}

pub fn build_serpapi_url_with_base(
    base: &str,
    params: &[(&str, &str)],
    api_key: &str,
    policy: &SsrfPolicy,
) -> GtmResult<Url> {
    let key = api_key.trim();
    if key.is_empty() {
        return Err(GtmError::Validation(
            "BYOK serpapi_key is required for SerpAPI queries".into(),
        ));
    }
    let mut query_pairs: Vec<(&str, &str)> = params.to_vec();
    query_pairs.push(("api_key", key));
    let url = Url::parse_with_params(base, &query_pairs).map_err(|e| {
        redact_error_with_secret(
            GtmError::InvalidUrl(format!("serpapi url error: {e}")),
            Some(key),
        )
    })?;
    validate_seo_url(url.as_str(), policy).map_err(|e| redact_error_with_secret(e, Some(key)))
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExplorerMeta {
    pub generated: String,
    pub mode: KeywordExplorerMode,
    pub total_keywords: usize,
    pub paa_count: usize,
    pub related_search_count: usize,
    pub queries_with_ai_overview: Vec<String>,
    pub note: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExploredKeyword {
    pub keyword: String,
    pub source: String,
    pub query: String,
    pub seed: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PaaEntry {
    pub question: String,
    pub snippet: String,
    pub source: String,
    pub link: String,
    pub from_query: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RelatedSearchEntry {
    pub query: String,
    pub from_query: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KeywordExplorerResult {
    pub meta: ExplorerMeta,
    pub keywords: Vec<ExploredKeyword>,
    pub people_also_ask: Vec<PaaEntry>,
    pub related_searches: Vec<RelatedSearchEntry>,
    pub serp_features: BTreeMap<String, Vec<String>>,
}

#[derive(Debug, Clone)]
pub struct ExplorerEndpointConfig {
    pub google_suggest_base: String,
    pub serpapi_base: String,
}

impl Default for ExplorerEndpointConfig {
    fn default() -> Self {
        Self {
            google_suggest_base: "https://www.google.com/complete/search".to_string(),
            serpapi_base: "https://serpapi.com/search.json".to_string(),
        }
    }
}

pub async fn run_keyword_explorer(
    seeds: &[String],
    gl: &str,
    hl: &str,
    depth: KeywordExplorerDepth,
    serpapi_key: Option<&str>,
    policy: &SsrfPolicy,
) -> GtmResult<KeywordExplorerResult> {
    let fetcher = ReqwestSsrfFetcher::new()?;
    run_keyword_explorer_with_fetcher(
        seeds,
        gl,
        hl,
        depth,
        serpapi_key,
        policy,
        &fetcher,
        &ExplorerEndpointConfig::default(),
    )
    .await
}

#[allow(clippy::too_many_arguments)]
pub async fn run_keyword_explorer_with_fetcher(
    seeds: &[String],
    gl: &str,
    hl: &str,
    depth: KeywordExplorerDepth,
    serpapi_key: Option<&str>,
    policy: &SsrfPolicy,
    fetcher: &dyn HttpFetcher,
    endpoints: &ExplorerEndpointConfig,
) -> GtmResult<KeywordExplorerResult> {
    let clean_seeds: Vec<String> = seeds
        .iter()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .collect();
    if clean_seeds.is_empty() {
        return Err(GtmError::Validation(
            "at least one seed keyword is required".into(),
        ));
    }

    let suffix_slice = match depth {
        KeywordExplorerDepth::Quick => &AUTOCOMPLETE_SUFFIXES[..5],
        KeywordExplorerDepth::Normal => &AUTOCOMPLETE_SUFFIXES[..9],
        KeywordExplorerDepth::Deep => &AUTOCOMPLETE_SUFFIXES[..13],
    };

    let active_key = serpapi_key.map(str::trim).filter(|s| !s.is_empty());
    let mut keyword_map: BTreeMap<String, ExploredKeyword> = BTreeMap::new();
    let mut people_also_ask = Vec::new();
    let mut related_searches = Vec::new();
    let mut serp_features: BTreeMap<String, Vec<String>> = BTreeMap::new();
    let mut queries_with_ai_overview = Vec::new();

    if let Some(key) = active_key {
        // SerpAPI BYOK mode (key stays strictly in-memory for request URLs only)
        for seed in &clean_seeds {
            for suffix in suffix_slice {
                let query = format!("{seed}{suffix}").trim().to_string();
                let url = build_serpapi_url_with_base(
                    &endpoints.serpapi_base,
                    &[
                        ("engine", "google_autocomplete"),
                        ("q", &query),
                        ("gl", gl),
                        ("hl", hl),
                    ],
                    key,
                    policy,
                )?;
                let resp = match fetcher.get(url.as_str(), policy).await {
                    Ok(r) => r,
                    Err(e @ GtmError::SsrfBlocked(_)) | Err(e @ GtmError::InvalidUrl(_)) => {
                        return Err(redact_error_with_secret(e, Some(key)));
                    }
                    Err(_) => continue,
                };
                if (200..300).contains(&resp.status_code)
                    && let Ok(val) = serde_json::from_str::<serde_json::Value>(&resp.body)
                    && let Some(arr) = val.get("suggestions").and_then(|v| v.as_array())
                {
                    for item in arr {
                        if let Some(s) = item.get("value").and_then(|v| v.as_str()) {
                            let lower = s.trim().to_ascii_lowercase();
                            if !lower.is_empty() {
                                keyword_map.entry(lower).or_insert(ExploredKeyword {
                                    keyword: s.trim().to_string(),
                                    source: "autocomplete".into(),
                                    query: query.clone(),
                                    seed: seed.clone(),
                                });
                            }
                        }
                    }
                }
            }

            let mut serp_queries = vec![
                seed.clone(),
                format!("best {seed}"),
                format!("what is {seed}"),
            ];
            if matches!(depth, KeywordExplorerDepth::Normal | KeywordExplorerDepth::Deep) {
                serp_queries.push(format!("{seed} vs"));
                serp_queries.push(format!("how does {seed} work"));
            }
            if matches!(depth, KeywordExplorerDepth::Deep) {
                serp_queries.push(format!("{seed} comparison 2026"));
                serp_queries.push(format!("is {seed} worth it"));
            }

            for sq in serp_queries {
                let url = build_serpapi_url_with_base(
                    &endpoints.serpapi_base,
                    &[
                        ("engine", "google"),
                        ("q", &sq),
                        ("gl", gl),
                        ("hl", hl),
                        ("num", "10"),
                    ],
                    key,
                    policy,
                )?;
                let resp = match fetcher.get(url.as_str(), policy).await {
                    Ok(r) => r,
                    Err(e @ GtmError::SsrfBlocked(_)) | Err(e @ GtmError::InvalidUrl(_)) => {
                        return Err(redact_error_with_secret(e, Some(key)));
                    }
                    Err(_) => continue,
                };
                if (200..300).contains(&resp.status_code)
                    && let Ok(data) = serde_json::from_str::<serde_json::Value>(&resp.body)
                {
                    let mut features = Vec::new();
                    if data.get("ai_overview").is_some_and(|v| !v.is_null()) {
                        features.push("ai_overview".to_string());
                        queries_with_ai_overview.push(sq.clone());
                    }
                    if data.get("answer_box").is_some_and(|v| !v.is_null()) {
                        features.push("featured_snippet".to_string());
                    }
                    if data.get("knowledge_graph").is_some_and(|v| !v.is_null()) {
                        features.push("knowledge_graph".to_string());
                    }
                    if let Some(p_arr) = data.get("related_questions").and_then(|v| v.as_array())
                        && !p_arr.is_empty()
                    {
                        features.push("people_also_ask".to_string());
                        for pq in p_arr {
                            let question = pq
                                .get("question")
                                .and_then(|v| v.as_str())
                                .unwrap_or("")
                                .trim()
                                .to_string();
                            if !question.is_empty() {
                                let snippet = pq
                                    .get("snippet")
                                    .and_then(|v| v.as_str())
                                    .unwrap_or("")
                                    .to_string();
                                let source = pq
                                    .get("source")
                                    .and_then(|s| s.get("name"))
                                    .and_then(|v| v.as_str())
                                    .unwrap_or("")
                                    .to_string();
                                let link = pq
                                    .get("link")
                                    .and_then(|v| v.as_str())
                                    .unwrap_or("")
                                    .to_string();
                                people_also_ask.push(PaaEntry {
                                    question: question.clone(),
                                    snippet,
                                    source,
                                    link,
                                    from_query: sq.clone(),
                                });
                                let lower = question.to_ascii_lowercase();
                                keyword_map.entry(lower).or_insert(ExploredKeyword {
                                    keyword: question,
                                    source: "people_also_ask".into(),
                                    query: sq.clone(),
                                    seed: seed.clone(),
                                });
                            }
                        }
                    }
                    if data.get("top_stories").is_some_and(|v| !v.is_null()) {
                        features.push("top_stories".to_string());
                    }
                    if data
                        .get("video_results")
                        .and_then(|v| v.as_array())
                        .is_some_and(|a| !a.is_empty())
                    {
                        features.push("video_results".to_string());
                    }
                    if data
                        .get("shopping_results")
                        .and_then(|v| v.as_array())
                        .is_some_and(|a| !a.is_empty())
                    {
                        features.push("shopping".to_string());
                    }
                    if data.get("local_results").is_some_and(|v| !v.is_null()) {
                        features.push("local_pack".to_string());
                    }
                    if let Some(rs_arr) = data.get("related_searches").and_then(|v| v.as_array()) {
                        for rs in rs_arr {
                            if let Some(q) = rs.get("query").and_then(|v| v.as_str()) {
                                let q_trim = q.trim().to_string();
                                if !q_trim.is_empty() {
                                    related_searches.push(RelatedSearchEntry {
                                        query: q_trim.clone(),
                                        from_query: sq.clone(),
                                    });
                                    let lower = q_trim.to_ascii_lowercase();
                                    keyword_map.entry(lower).or_insert(ExploredKeyword {
                                        keyword: q_trim,
                                        source: "related_search".into(),
                                        query: sq.clone(),
                                        seed: seed.clone(),
                                    });
                                }
                            }
                        }
                    }
                    serp_features.insert(sq, features);
                }
            }
        }

        let keywords: Vec<ExploredKeyword> = keyword_map.into_values().collect();
        Ok(KeywordExplorerResult {
            meta: ExplorerMeta {
                generated: Utc::now().to_rfc3339(),
                mode: KeywordExplorerMode::Serpapi,
                total_keywords: keywords.len(),
                paa_count: people_also_ask.len(),
                related_search_count: related_searches.len(),
                queries_with_ai_overview,
                note: None,
            },
            keywords,
            people_also_ask,
            related_searches,
            serp_features,
        })
    } else {
        // Keyless Free Mode (Google Suggest)
        for seed in &clean_seeds {
            for suffix in suffix_slice {
                let query = format!("{seed}{suffix}").trim().to_string();
                let url = build_google_suggest_url_with_base(
                    &endpoints.google_suggest_base,
                    &query,
                    gl,
                    hl,
                    policy,
                )?;
                let resp = match fetcher.get(url.as_str(), policy).await {
                    Ok(r) => r,
                    Err(e @ GtmError::SsrfBlocked(_)) | Err(e @ GtmError::InvalidUrl(_)) => {
                        return Err(e);
                    }
                    Err(_) => continue,
                };
                if (200..300).contains(&resp.status_code)
                    && let Ok(val) = serde_json::from_str::<serde_json::Value>(&resp.body)
                    && let Some(suggestions) = val.get(1).and_then(|v| v.as_array())
                {
                    for item in suggestions {
                        if let Some(s) = item.as_str() {
                            let clean = s.trim();
                            if !clean.is_empty() {
                                keyword_map
                                    .entry(clean.to_ascii_lowercase())
                                    .or_insert(ExploredKeyword {
                                        keyword: clean.to_string(),
                                        source: "autocomplete".into(),
                                        query: query.clone(),
                                        seed: seed.clone(),
                                    });
                            }
                        }
                    }
                }
            }

            if matches!(depth, KeywordExplorerDepth::Deep) {
                for ch in 'a'..='z' {
                    let query = format!("{seed} {ch}");
                    let url = build_google_suggest_url_with_base(
                        &endpoints.google_suggest_base,
                        &query,
                        gl,
                        hl,
                        policy,
                    )?;
                    let resp = match fetcher.get(url.as_str(), policy).await {
                        Ok(r) => r,
                        Err(e @ GtmError::SsrfBlocked(_)) | Err(e @ GtmError::InvalidUrl(_)) => {
                            return Err(e);
                        }
                        Err(_) => continue,
                    };
                    if (200..300).contains(&resp.status_code)
                        && let Ok(val) = serde_json::from_str::<serde_json::Value>(&resp.body)
                        && let Some(suggestions) = val.get(1).and_then(|v| v.as_array())
                    {
                        for item in suggestions {
                            if let Some(s) = item.as_str() {
                                let clean = s.trim();
                                if !clean.is_empty() {
                                    keyword_map
                                        .entry(clean.to_ascii_lowercase())
                                        .or_insert(ExploredKeyword {
                                            keyword: clean.to_string(),
                                            source: "autocomplete-alpha".into(),
                                            query: query.clone(),
                                            seed: seed.clone(),
                                        });
                                }
                            }
                        }
                    }
                }
            }
        }

        let keywords: Vec<ExploredKeyword> = keyword_map.into_values().collect();
        Ok(KeywordExplorerResult {
            meta: ExplorerMeta {
                generated: Utc::now().to_rfc3339(),
                mode: KeywordExplorerMode::Free,
                total_keywords: keywords.len(),
                paa_count: 0,
                related_search_count: 0,
                queries_with_ai_overview: Vec::new(),
                note: Some(
                    "Free mode: autocomplete only. Provide per-request BYOK X-Marqit-SerpApi-Key for PAA, Related Searches, and SERP feature detection.".into(),
                ),
            },
            keywords,
            people_also_ask,
            related_searches,
            serp_features,
        })
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OrganicResult {
    pub position: usize,
    pub title: String,
    pub link: String,
    pub domain: String,
    pub snippet: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AiOverviewSource {
    pub title: String,
    pub link: String,
    pub domain: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AiOverviewSummary {
    pub text: String,
    pub sources: Vec<AiOverviewSource>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FeaturedSnippetSummary {
    #[serde(rename = "type")]
    pub snippet_type: String,
    pub snippet: String,
    pub source: String,
    pub domain: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SerpKeywordResult {
    pub keyword: String,
    pub features: Vec<String>,
    pub organic_results: Vec<OrganicResult>,
    pub domains: Vec<String>,
    pub ai_overview: Option<AiOverviewSummary>,
    pub featured_snippet: Option<FeaturedSnippetSummary>,
    pub paa_questions: Vec<String>,
    pub related_searches: Vec<String>,
    pub difficulty: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SerpAnalysisMeta {
    pub generated: String,
    pub keywords_analyzed: usize,
    pub tracked_domains: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SerpAnalysisReport {
    pub meta: SerpAnalysisMeta,
    pub results: Vec<SerpKeywordResult>,
}

fn extract_domain(raw: &str) -> String {
    Url::parse(raw)
        .ok()
        .and_then(|u| {
            u.host_str()
                .map(|h| h.trim_start_matches("www.").to_ascii_lowercase())
        })
        .unwrap_or_else(|| raw.to_string())
}

pub fn classify_serp_difficulty(domains: &[String]) -> &'static str {
    if domains.is_empty() {
        return "unknown";
    }
    let big_count = domains
        .iter()
        .filter(|d| BIG_DOMAINS.iter().any(|bd| d.contains(bd)))
        .count();
    if big_count >= 5 {
        "hard"
    } else if big_count >= 3 {
        "medium"
    } else if big_count >= 1 {
        "easy-medium"
    } else {
        "easy"
    }
}

pub async fn run_serp_analyzer(
    keywords: &[String],
    tracked_domains: &[String],
    gl: &str,
    hl: &str,
    serpapi_key: &str,
    policy: &SsrfPolicy,
) -> GtmResult<SerpAnalysisReport> {
    let fetcher = ReqwestSsrfFetcher::new()?;
    run_serp_analyzer_with_fetcher(
        keywords,
        tracked_domains,
        gl,
        hl,
        serpapi_key,
        policy,
        &fetcher,
        "https://serpapi.com/search.json",
    )
    .await
}

#[allow(clippy::too_many_arguments)]
pub async fn run_serp_analyzer_with_fetcher(
    keywords: &[String],
    tracked_domains: &[String],
    gl: &str,
    hl: &str,
    serpapi_key: &str,
    policy: &SsrfPolicy,
    fetcher: &dyn HttpFetcher,
    serpapi_base: &str,
) -> GtmResult<SerpAnalysisReport> {
    let key = serpapi_key.trim();
    if key.is_empty() {
        return Err(GtmError::Validation(
            "BYOK serpapi_key is required for run_serp_analyzer".into(),
        ));
    }
    if keywords.is_empty() {
        return Err(GtmError::Validation(
            "at least one keyword is required for run_serp_analyzer".into(),
        ));
    }

    let mut results = Vec::new();
    for kw in keywords {
        let url = build_serpapi_url_with_base(
            serpapi_base,
            &[
                ("engine", "google"),
                ("q", kw),
                ("gl", gl),
                ("hl", hl),
                ("num", "10"),
            ],
            key,
            policy,
        )?;
        let resp = fetcher
            .get(url.as_str(), policy)
            .await
            .map_err(|e| redact_error_with_secret(e, Some(key)))?;
        let data: serde_json::Value = serde_json::from_str(&resp.body).map_err(|e| {
            redact_error_with_secret(
                GtmError::Crawl(format!("invalid SerpAPI JSON: {e}")),
                Some(key),
            )
        })?;

        let mut features = Vec::new();
        let ai_overview = if let Some(aio) = data.get("ai_overview").filter(|v| !v.is_null()) {
            features.push("ai_overview".to_string());
            let text_full = aio
                .get("text_blocks")
                .and_then(|v| v.as_array())
                .map(|blocks| {
                    blocks
                        .iter()
                        .filter_map(|b| {
                            b.get("snippet")
                                .or_else(|| b.get("text"))
                                .and_then(|v| v.as_str())
                        })
                        .collect::<Vec<_>>()
                        .join(" ")
                })
                .unwrap_or_default();
            let text: String = text_full.chars().take(300).collect();
            let refs_arr = aio
                .get("references")
                .or_else(|| aio.get("organic_results"))
                .and_then(|v| v.as_array())
                .cloned()
                .unwrap_or_default();
            let sources = refs_arr
                .into_iter()
                .take(5)
                .map(|r| {
                    let link = r
                        .get("link")
                        .and_then(|v| v.as_str())
                        .unwrap_or("")
                        .to_string();
                    let domain = r
                        .get("source")
                        .and_then(|v| v.as_str())
                        .map(ToString::to_string)
                        .unwrap_or_else(|| extract_domain(&link));
                    AiOverviewSource {
                        title: r
                            .get("title")
                            .and_then(|v| v.as_str())
                            .unwrap_or("")
                            .to_string(),
                        link,
                        domain,
                    }
                })
                .collect();
            Some(AiOverviewSummary { text, sources })
        } else {
            None
        };

        let featured_snippet = if let Some(ab) = data.get("answer_box").filter(|v| !v.is_null()) {
            features.push("featured_snippet".to_string());
            let snippet_full = ab
                .get("snippet")
                .or_else(|| ab.get("answer"))
                .and_then(|v| v.as_str())
                .unwrap_or("");
            let source = ab
                .get("link")
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_string();
            Some(FeaturedSnippetSummary {
                snippet_type: ab
                    .get("type")
                    .and_then(|v| v.as_str())
                    .unwrap_or("paragraph")
                    .to_string(),
                snippet: snippet_full.chars().take(300).collect(),
                domain: extract_domain(&source),
                source,
            })
        } else {
            None
        };

        if data.get("knowledge_graph").is_some_and(|v| !v.is_null()) {
            features.push("knowledge_graph".to_string());
        }
        let paa_questions: Vec<String> = data
            .get("related_questions")
            .and_then(|v| v.as_array())
            .map(|arr| {
                arr.iter()
                    .filter_map(|q| q.get("question").and_then(|v| v.as_str()).map(ToString::to_string))
                    .collect()
            })
            .unwrap_or_default();
        if !paa_questions.is_empty() {
            features.push("people_also_ask".to_string());
        }
        if data.get("top_stories").is_some_and(|v| !v.is_null()) {
            features.push("top_stories".to_string());
        }
        if data
            .get("video_results")
            .and_then(|v| v.as_array())
            .is_some_and(|a| !a.is_empty())
        {
            features.push("video_results".to_string());
        }
        if data
            .get("shopping_results")
            .and_then(|v| v.as_array())
            .is_some_and(|a| !a.is_empty())
        {
            features.push("shopping".to_string());
        }

        let organic_results: Vec<OrganicResult> = data
            .get("organic_results")
            .and_then(|v| v.as_array())
            .map(|arr| {
                arr.iter()
                    .take(10)
                    .enumerate()
                    .map(|(i, r)| {
                        let link = r
                            .get("link")
                            .and_then(|v| v.as_str())
                            .unwrap_or("")
                            .to_string();
                        let snippet: String = r
                            .get("snippet")
                            .and_then(|v| v.as_str())
                            .unwrap_or("")
                            .chars()
                            .take(200)
                            .collect();
                        OrganicResult {
                            position: i + 1,
                            title: r
                                .get("title")
                                .and_then(|v| v.as_str())
                                .unwrap_or("")
                                .to_string(),
                            domain: extract_domain(&link),
                            link,
                            snippet,
                        }
                    })
                    .collect()
            })
            .unwrap_or_default();

        let domains: Vec<String> = organic_results.iter().map(|r| r.domain.clone()).collect();
        let difficulty = classify_serp_difficulty(&domains).to_string();

        let related_searches: Vec<String> = data
            .get("related_searches")
            .and_then(|v| v.as_array())
            .map(|arr| {
                arr.iter()
                    .filter_map(|rs| rs.get("query").and_then(|v| v.as_str()).map(ToString::to_string))
                    .collect()
            })
            .unwrap_or_default();

        results.push(SerpKeywordResult {
            keyword: kw.clone(),
            features,
            organic_results,
            domains,
            ai_overview,
            featured_snippet,
            paa_questions,
            related_searches,
            difficulty,
        });
    }

    Ok(SerpAnalysisReport {
        meta: SerpAnalysisMeta {
            generated: Utc::now().to_rfc3339(),
            keywords_analyzed: results.len(),
            tracked_domains: tracked_domains.to_vec(),
        },
        results,
    })
}

fn classify_intent(keyword: &str, hint: Option<&str>) -> KeywordIntent {
    if let Some(h) = hint {
        let lower = h.to_ascii_lowercase();
        if lower.contains("transactional") {
            return KeywordIntent::Transactional;
        }
        if lower.contains("commercial") {
            return KeywordIntent::Commercial;
        }
        if lower.contains("research") {
            return KeywordIntent::Research;
        }
        if lower.contains("informational") {
            return KeywordIntent::Informational;
        }
    }
    let k = keyword.to_ascii_lowercase();
    if k.contains("buy") || k.contains("pricing") || k.contains("price") || k.contains("discount") || k.contains("trial") {
        KeywordIntent::Transactional
    } else if k.contains("best")
        || k.contains("top")
        || k.contains("vs")
        || k.contains("alternative")
        || k.contains("review")
        || k.contains("platform")
        || k.contains("tool")
    {
        KeywordIntent::Commercial
    } else if k.contains("benchmark") || k.contains("dataset") || k.contains("report") || k.contains("study") {
        KeywordIntent::Research
    } else {
        KeywordIntent::Informational
    }
}

fn classify_priority(kd: Option<u8>, serp_diff: Option<&str>) -> KeywordPriority {
    if let Some(k) = kd {
        if k <= 15 {
            return KeywordPriority::EasyWin;
        }
        if k <= 50 {
            return KeywordPriority::Target;
        }
        return KeywordPriority::Hard;
    }
    match serp_diff {
        Some("easy") => KeywordPriority::EasyWin,
        Some("easy-medium") | Some("medium") => KeywordPriority::Target,
        Some("hard") => KeywordPriority::Hard,
        _ => KeywordPriority::Target,
    }
}

fn normalize_1_to_3_words(raw: &str) -> Option<String> {
    let words: Vec<String> = raw
        .split_whitespace()
        .map(|w| w.trim_matches(|c: char| !c.is_ascii_alphanumeric() && c != '-').to_ascii_lowercase())
        .filter(|w| !w.is_empty())
        .collect();
    if words.is_empty() {
        return None;
    }
    Some(words.into_iter().take(3).collect::<Vec<_>>().join(" "))
}

fn infer_cluster(keyword: &str, default_cluster: &str) -> String {
    let k = keyword.to_ascii_lowercase();
    if k.contains("vs") || k.contains("alternative") || k.contains("comparison") || k.contains("review") {
        "comparisons".to_string()
    } else if k.contains("pricing") || k.contains("cost") || k.contains("buy") {
        "pricing_eval".to_string()
    } else if k.contains("how") || k.contains("guide") || k.contains("audit") {
        "how_to_workflows".to_string()
    } else {
        default_cluster.to_string()
    }
}

pub fn build_keywords_csv_from_research(
    dna: &BrandDna,
    explorer: Option<&KeywordExplorerResult>,
    serp: Option<&SerpAnalysisReport>,
    imported: &[ImportedKeywordRecord],
) -> GtmResult<String> {
    let default_cluster = dna
        .category
        .to_ascii_lowercase()
        .split_whitespace()
        .filter(|w| w.chars().any(|c| c.is_ascii_alphanumeric()))
        .take(2)
        .collect::<Vec<_>>()
        .join("_");
    let default_cluster = if default_cluster.is_empty() {
        "core_category".to_string()
    } else {
        default_cluster
    };

    let serp_by_kw: HashMap<String, &SerpKeywordResult> = serp
        .map(|s| {
            s.results
                .iter()
                .map(|r| (r.keyword.to_ascii_lowercase(), r))
                .collect()
        })
        .unwrap_or_default();

    let mut rows: Vec<KeywordRow> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();

    for rec in imported {
        if rec.volume == Some(0) {
            continue;
        }
        let Some(kw) = normalize_1_to_3_words(&rec.keyword) else {
            continue;
        };
        if !seen.insert(kw.clone()) {
            continue;
        }
        let serp_hit = serp_by_kw.get(&kw);
        let aio = rec
            .ai_overview_present
            .or_else(|| serp_hit.map(|r| r.ai_overview.is_some()));
        rows.push(KeywordRow {
            keyword: kw.clone(),
            volume: rec.volume,
            kd: rec.kd,
            intent: classify_intent(&kw, rec.intent.as_deref()),
            priority: classify_priority(rec.kd, serp_hit.map(|r| r.difficulty.as_str())),
            cluster: infer_cluster(&kw, &default_cluster),
            is_pillar: false,
            ai_overview_present: aio,
            source: rec.source,
            notes: "imported keyword".into(),
        });
    }

    if let Some(exp) = explorer {
        for item in &exp.keywords {
            let Some(kw) = normalize_1_to_3_words(&item.keyword) else {
                continue;
            };
            if !seen.insert(kw.clone()) {
                continue;
            }
            let serp_hit = serp_by_kw.get(&kw);
            let source = match item.source.as_str() {
                "people_also_ask" => KeywordSource::Paa,
                "related_search" => KeywordSource::Serpapi,
                _ => KeywordSource::Autocomplete,
            };
            rows.push(KeywordRow {
                keyword: kw.clone(),
                volume: None,
                kd: None,
                intent: classify_intent(&kw, None),
                priority: classify_priority(None, serp_hit.map(|r| r.difficulty.as_str())),
                cluster: infer_cluster(&kw, &default_cluster),
                is_pillar: false,
                ai_overview_present: serp_hit.map(|r| r.ai_overview.is_some()),
                source,
                notes: format!("from seed '{}'", item.seed),
            });
        }
    }

    // Supplement deterministically from BrandDna to guarantee >= 10 compliant rows
    let brand_slug = dna
        .brand_name
        .split_whitespace()
        .next()
        .unwrap_or("brand")
        .to_ascii_lowercase();
    let cat_words: Vec<String> = dna
        .category
        .split_whitespace()
        .map(|w| w.trim_matches(|c: char| !c.is_ascii_alphanumeric()).to_ascii_lowercase())
        .filter(|w| !w.is_empty())
        .take(2)
        .collect();
    let cat_core = if cat_words.is_empty() {
        "software".to_string()
    } else {
        cat_words.join(" ")
    };

    let fallback_candidates = [
        format!("{cat_core} platform"),
        format!("best {cat_core}"),
        format!("{brand_slug} alternative"),
        format!("{brand_slug} pricing"),
        format!("{brand_slug} review"),
        format!("{cat_core} comparison"),
        format!("how {cat_core} works"),
        format!("{cat_core} guide"),
        format!("{cat_core} tools"),
        format!("{cat_core} workflow"),
        format!("{cat_core} audit"),
        format!("{cat_core} benchmark"),
    ];

    for cand in fallback_candidates {
        if rows.len() >= 10 {
            break;
        }
        let Some(kw) = normalize_1_to_3_words(&cand) else {
            continue;
        };
        if !seen.insert(kw.clone()) {
            continue;
        }
        rows.push(KeywordRow {
            keyword: kw.clone(),
            volume: None,
            kd: None,
            intent: classify_intent(&kw, None),
            priority: KeywordPriority::Target,
            cluster: infer_cluster(&kw, &default_cluster),
            is_pillar: false,
            ai_overview_present: None,
            source: KeywordSource::Manual,
            notes: "synthesized from Brand DNA".into(),
        });
    }

    // Ensure every cluster has >= 1 is_pillar=true row
    let mut cluster_has_pillar: HashMap<String, bool> = HashMap::new();
    for r in &mut rows {
        let entry = cluster_has_pillar.entry(r.cluster.clone()).or_insert(false);
        if !*entry {
            r.is_pillar = true;
            *entry = true;
        }
    }

    let csv = render_keywords_csv(&rows);
    let validation = validate_keywords_csv(&csv);
    if !validation.valid {
        let msg = validation
            .errors
            .iter()
            .map(|e| e.message.clone())
            .collect::<Vec<_>>()
            .join("; ");
        return Err(GtmError::Validation(format!(
            "generated keywords.csv failed validation: {msg}"
        )));
    }
    Ok(csv)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fetcher::FetchResponse;
    use gtm_core::BusinessModel;
    use std::sync::Arc;
    use tokio::io::{AsyncReadExt, AsyncWriteExt};
    use tokio::net::TcpListener;

    fn sample_dna() -> BrandDna {
        BrandDna {
            workspace_id: uuid::Uuid::new_v4(),
            version: 1,
            brand_name: "Acme".into(),
            domain: "acme.dev".into(),
            one_liner: "AI visibility platform".into(),
            category: "AI Visibility".into(),
            business_model: BusinessModel::Saas,
            visual_tokens: Default::default(),
            icp_summary: "B2B SaaS growth teams".into(),
            value_props: vec!["Track citations".into()],
            voice_attributes: vec![],
            banned_terms: vec![],
            competitors: vec![],
            detected_stack: vec![],
            verified_claims: vec![],
            docs_ready: 5,
            updated_at: Utc::now(),
        }
    }

    #[test]
    fn google_suggest_url_and_serpapi_byok_checks() {
        let p = SsrfPolicy::default();
        let u = build_google_suggest_url("ai visibility", "us", "en", &p).expect("valid");
        assert_eq!(u.host_str(), Some("www.google.com"));
        assert!(u.query().unwrap().contains("client=firefox"));

        assert!(build_serpapi_url(&[("q", "test")], "", &p).is_err());
        let su = build_serpapi_url(&[("q", "test")], "sk-secret-key", &p).expect("valid");
        assert_eq!(su.host_str(), Some("serpapi.com"));
    }

    #[tokio::test]
    async fn keyless_keyword_explorer_over_loopback_builds_valid_keywords_csv() {
        let listener = TcpListener::bind("127.0.0.1:0").await.expect("bind");
        let addr = listener.local_addr().expect("addr");

        tokio::spawn(async move {
            loop {
                let Ok((mut socket, _)) = listener.accept().await else {
                    break;
                };
                tokio::spawn(async move {
                    let mut buf = [0u8; 2048];
                    let _ = socket.read(&mut buf).await;
                    let body = r#"["ai visibility",["ai visibility tool","ai visibility platform","best ai visibility","ai visibility vs seo","how ai visibility works"]]"#;
                    let resp = format!(
                        "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
                        body.len()
                    );
                    let _ = socket.write_all(resp.as_bytes()).await;
                });
            }
        });

        let policy = SsrfPolicy {
            allow_loopback_for_tests: true,
            ..Default::default()
        };
        let fetcher = ReqwestSsrfFetcher::new().expect("fetcher");
        let cfg = ExplorerEndpointConfig {
            google_suggest_base: format!("http://{addr}/complete/search"),
            serpapi_base: format!("http://{addr}/search.json"),
        };

        let res = run_keyword_explorer_with_fetcher(
            &["ai visibility".into()],
            "us",
            "en",
            KeywordExplorerDepth::Quick,
            None,
            &policy,
            &fetcher,
            &cfg,
        )
        .await
        .expect("explorer");

        assert_eq!(res.meta.mode, KeywordExplorerMode::Free);
        assert!(res.keywords.len() >= 4);

        let csv = build_keywords_csv_from_research(&sample_dna(), Some(&res), None, &[])
            .expect("valid csv");
        let val = validate_keywords_csv(&csv);
        assert!(val.valid, "errors: {:?}", val.errors);
        assert!(val.rows.len() >= 10);
    }

    struct MockSerpFetcher {
        payload: Arc<String>,
    }

    impl HttpFetcher for MockSerpFetcher {
        fn get<'a>(&'a self, raw_url: &'a str, policy: &'a SsrfPolicy) -> crate::fetcher::FetchFuture<'a> {
            let body = self.payload.clone();
            Box::pin(async move {
                let u = validate_seo_url(raw_url, policy)?;
                Ok(FetchResponse {
                    requested_url: raw_url.to_string(),
                    final_url: u.to_string(),
                    status_code: 200,
                    ttfb_ms: 5,
                    content_type: Some("application/json".into()),
                    location: None,
                    body: (*body).clone(),
                    truncated: false,
                })
            })
        }
    }

    #[tokio::test]
    async fn serp_analyzer_requires_byok_key_and_scores_difficulty_without_key_leak() {
        let p = SsrfPolicy::default();
        let fetcher = MockSerpFetcher {
            payload: Arc::new(
                serde_json::json!({
                    "ai_overview": {
                        "text_blocks": [{"snippet": "AI visibility tracks brand mentions across LLMs."}],
                        "references": [{"title": "Ref 1", "link": "https://forbes.com/ai", "source": "forbes.com"}]
                    },
                    "answer_box": {
                        "type": "paragraph",
                        "snippet": "AI visibility measures citation share.",
                        "link": "https://acme.dev/learn"
                    },
                    "related_questions": [{"question": "What is AI visibility?"}],
                    "related_searches": [{"query": "ai visibility software"}],
                    "organic_results": [
                        {"title": "1", "link": "https://forbes.com/1", "snippet": "s1"},
                        {"title": "2", "link": "https://techcrunch.com/2", "snippet": "s2"},
                        {"title": "3", "link": "https://google.com/3", "snippet": "s3"},
                        {"title": "4", "link": "https://acme.dev/4", "snippet": "s4"}
                    ]
                })
                .to_string(),
            ),
        };

        let missing = run_serp_analyzer_with_fetcher(
            &["ai visibility".into()],
            &["acme.dev".into()],
            "us",
            "en",
            "",
            &p,
            &fetcher,
            "https://serpapi.com/search.json",
        )
        .await;
        assert!(missing.is_err());

        let secret = "byok-secret-token-999";
        let report = run_serp_analyzer_with_fetcher(
            &["ai visibility".into()],
            &["acme.dev".into()],
            "us",
            "en",
            secret,
            &p,
            &fetcher,
            "https://serpapi.com/search.json",
        )
        .await
        .expect("serp report");

        assert_eq!(report.results.len(), 1);
        assert_eq!(report.results[0].difficulty, "medium"); // 3 BIG_DOMAINS
        assert!(report.results[0].ai_overview.is_some());
        assert!(report.results[0].featured_snippet.is_some());
        let serialized = serde_json::to_string(&report).unwrap();
        assert!(!serialized.contains(secret), "BYOK key leaked in report!");
    }

    #[tokio::test]
    async fn redacts_byok_secret_on_reqwest_failure_and_propagates_explorer_ssrf() {
        let listener = TcpListener::bind("127.0.0.1:0").await.expect("bind");
        let closed_addr = listener.local_addr().expect("addr");
        drop(listener); // Closed port to trigger real ReqwestSsrfFetcher connection refused

        let secret = "RUST_BYOK_SECRET_XYZ_987";
        let fetcher = ReqwestSsrfFetcher::new().expect("fetcher");
        let loop_policy = SsrfPolicy {
            allow_loopback_for_tests: true,
            ..Default::default()
        };

        let err = run_serp_analyzer_with_fetcher(
            &["geo".into()],
            &[],
            "us",
            "en",
            secret,
            &loop_policy,
            &fetcher,
            &format!("http://{closed_addr}/search.json"),
        )
        .await
        .expect_err("closed port must fail");
        let err_str = err.to_string();
        assert!(
            !err_str.contains(secret),
            "BYOK secret leaked in Reqwest error: {err_str}"
        );
        assert!(
            err_str.contains("api_key=[REDACTED]"),
            "expected api_key=[REDACTED] in error: {err_str}"
        );

        // build_serpapi_url_with_base with blocked base must also redact secret
        let url_err = build_serpapi_url_with_base(
            "http://169.254.169.254/search.json",
            &[("q", "geo")],
            secret,
            &SsrfPolicy::default(),
        )
        .expect_err("IMDS must be blocked");
        assert!(!url_err.to_string().contains(secret));

        // run_keyword_explorer_with_fetcher propagates SSRF errors instead of swallowing them
        struct RedirectToImdsFetcher;
        impl HttpFetcher for RedirectToImdsFetcher {
            fn get<'a>(
                &'a self,
                _raw_url: &'a str,
                _policy: &'a SsrfPolicy,
            ) -> crate::fetcher::FetchFuture<'a> {
                Box::pin(async {
                    Err(GtmError::SsrfBlocked(
                        "blocked target api_key=RUST_BYOK_SECRET_XYZ_987".into(),
                    ))
                })
            }
        }
        let exp_err = run_keyword_explorer_with_fetcher(
            &["geo".into()],
            "us",
            "en",
            KeywordExplorerDepth::Quick,
            Some(secret),
            &SsrfPolicy::default(),
            &RedirectToImdsFetcher,
            &ExplorerEndpointConfig::default(),
        )
        .await
        .expect_err("explorer must propagate SSRF error");
        assert!(matches!(exp_err, GtmError::SsrfBlocked(_)));
        assert!(!exp_err.to_string().contains(secret));
    }
}
