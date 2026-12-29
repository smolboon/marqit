pub mod auditor;
pub mod brand_research;
pub mod content_audit;
pub mod contracts;
pub mod fetcher;
pub mod geo_planning;
pub mod keywords;
pub mod pseo;

pub use auditor::{
    ConcretePatch, ContentEntityCoverage, ContentOptimizationReport, SeoAuditReport, SeoFinding,
    Severity, audit_site_snapshot, extract_brand_dna_from_snapshot, optimize_content_for_query,
};
pub use brand_research::{
    BRAND_DNA_SECTIONS, BrandDnaDocument, BrandResearchPlan, BrandSearchQuery, CompetitorBrief,
    build_brand_research_plan, render_brand_dna_markdown, research_brand_from_site,
    research_brand_from_site_with_fetcher,
};
pub use content_audit::{
    AuditSeverity, AuditSummaryCounts, ClaimType, ContentAuditIssue, ContentAuditReport,
    ExtractedClaim, UrlAuditResult, UrlVerificationStatus, audit_content_markdown,
    audit_content_markdown_with_fetcher,
};
pub use contracts::{
    AiEngine, Citability, Competition, CsvValidationError, CsvValidationReport,
    ImportedKeywordRecord, KEYWORDS_HEADER, KeywordIntent, KeywordPriority, KeywordRow,
    KeywordSource, PLAN_HEADER, PROMPTS_HEADER, PlanPageType, PlanPriority, PlanRow, PlanSection,
    PlanSubsection, PromptPriority, PromptRow, PromptTier, QueryType, RequiredSection,
    normalize_prompt_ref, parse_ahrefs_or_semrush_csv, parse_rfc4180_csv, render_keywords_csv,
    render_plan_csv, render_prompts_csv, validate_keywords_csv, validate_plan_csv,
    validate_plan_csv_with_raw_refs, validate_prompts_csv,
};
pub use fetcher::{
    BRAND_PAGE_GROUPS, BrandCrawlSnapshot, BrandPageCapture, FetchResponse, HttpFetcher,
    ReqwestSsrfFetcher, build_http_client, crawl_brand_pages, crawl_brand_pages_with_fetcher,
    crawl_site, redact_error_with_secret, redact_url_secrets, safe_get, safe_get_url,
    validate_seo_url, verify_host_ips,
};
pub use geo_planning::{
    AiEvalDimension, GeoContentPlanReport, GeoPromptResearchReport, TrustedSourceTarget,
    compile_geo_content_plan, compile_geo_prompt_research,
};
pub use keywords::{
    AUTOCOMPLETE_SUFFIXES, AiOverviewSource, AiOverviewSummary, BIG_DOMAINS,
    ExploredKeyword, ExplorerEndpointConfig, ExplorerMeta, FeaturedSnippetSummary,
    KdPriorityRule, KeywordDiscoveryMethod, KeywordDiscoveryPlan, KeywordExplorerDepth,
    KeywordExplorerMode, KeywordExplorerResult, OrganicResult, PaaEntry, RelatedSearchEntry,
    SerpAnalysisMeta, SerpAnalysisReport, SerpKeywordResult, build_google_suggest_url,
    build_google_suggest_url_with_base, build_keywords_csv_from_research, build_serpapi_url,
    build_serpapi_url_with_base, classify_serp_difficulty, discover_keywords_plan,
    run_keyword_explorer, run_keyword_explorer_with_fetcher, run_serp_analyzer,
    run_serp_analyzer_with_fetcher,
};
pub use pseo::{
    CompiledPseoPage, DataTier, PseoBatchReport, PseoPlaybook, PseoQualityThresholds,
    build_pseo_batch,
};
