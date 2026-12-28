use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum BusinessModel {
    Saas,
    DevTools,
    Ecommerce,
    AgencyServices,
    CreatorCourse,
    Marketplace,
    LocalBusiness,
}

impl BusinessModel {
    pub fn as_label(self) -> &'static str {
        match self {
            Self::Saas => "B2B SaaS",
            Self::DevTools => "Developer Tools",
            Self::Ecommerce => "E-Commerce",
            Self::AgencyServices => "Agency & Services",
            Self::CreatorCourse => "Creator & Education",
            Self::Marketplace => "Marketplace",
            Self::LocalBusiness => "Local Business",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct VisualTokens {
    pub logo_url: Option<String>,
    pub favicon_url: Option<String>,
    pub primary_hex: Option<String>,
    pub accent_hex: Option<String>,
    pub surface_hex: Option<String>,
    pub fonts: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VoiceAttribute {
    pub attribute: String,
    pub means: String,
    pub does_not_mean: String,
    pub verbatim_example: Option<String>,
    pub enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CompetitorRef {
    pub name: String,
    pub domain: String,
    pub tier: String, // direct | secondary | indirect
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VerifiedClaim {
    pub claim_id: Uuid,
    pub statement: String,
    pub source_url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrandDna {
    pub workspace_id: Uuid,
    pub version: u32,
    pub brand_name: String,
    pub domain: String,
    pub one_liner: String,
    pub category: String,
    pub business_model: BusinessModel,
    pub visual_tokens: VisualTokens,
    pub icp_summary: String,
    pub value_props: Vec<String>,
    pub voice_attributes: Vec<VoiceAttribute>,
    pub banned_terms: Vec<String>,
    pub competitors: Vec<CompetitorRef>,
    pub detected_stack: Vec<String>,
    pub verified_claims: Vec<VerifiedClaim>,
    pub docs_ready: u8,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CrawledPageSummary {
    pub url: String,
    pub final_url: String,
    pub status_code: u16,
    pub ttfb_ms: u32,
    pub payload_bytes: usize,
    pub title: Option<String>,
    pub meta_description: Option<String>,
    pub canonical: Option<String>,
    pub meta_robots: Option<String>,
    pub og_title: Option<String>,
    pub og_description: Option<String>,
    pub og_image: Option<String>,
    pub twitter_card: Option<String>,
    pub headings: Vec<(u8, String)>,
    pub visible_word_count: u32,
    pub images_total: u32,
    pub images_missing_alt: u32,
    pub cta_texts: Vec<String>,
    pub form_field_count: u32,
    pub jsonld_types: Vec<String>,
    pub jsonld_errors: Vec<String>,
    pub internal_links: Vec<String>,
    pub social_links: Vec<String>,
    pub excerpt_text: String,
    pub needs_js_verification: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SiteSnapshot {
    pub normalized_url: String,
    pub domain: String,
    pub live_fetched: bool,
    pub fetch_note: Option<String>,
    pub homepage: CrawledPageSummary,
    pub subpages: Vec<CrawledPageSummary>,
    pub robots_txt: Option<String>,
    pub sitemap_url_count: u32,
    pub llms_txt_present: bool,
    pub llms_txt_bytes: usize,
    pub detected_stack: Vec<String>,
    pub visual_tokens: VisualTokens,
    pub crawled_at: DateTime<Utc>,
}
