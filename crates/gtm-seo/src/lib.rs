pub mod auditor;
pub mod fetcher;
pub mod pseo;

pub use auditor::{
    ConcretePatch, ContentEntityCoverage, ContentOptimizationReport, SeoAuditReport, SeoFinding,
    Severity, audit_site_snapshot, extract_brand_dna_from_snapshot, optimize_content_for_query,
};
pub use fetcher::crawl_site;
pub use pseo::{
    CompiledPseoPage, DataTier, PseoBatchReport, PseoPlaybook, PseoQualityThresholds,
    build_pseo_batch,
};
