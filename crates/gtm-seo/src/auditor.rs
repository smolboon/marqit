use chrono::Utc;
use gtm_core::{
    BrandDna, BusinessModel, CompetitorRef, SiteSnapshot, VerifiedClaim, VoiceAttribute,
};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum Severity {
    Critical,
    High,
    Medium,
    Advisory,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SeoFinding {
    pub rule_code: String,
    pub severity: Severity,
    pub title: String,
    pub detail: String,
    pub impact_points: u8,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConcretePatch {
    pub id: Uuid,
    pub target_url: String,
    pub rule_code: String,
    pub title: String,
    pub before_snippet: String,
    pub after_snippet: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SeoAuditReport {
    pub domain: String,
    pub normalized_url: String,
    pub seo_score: u8,
    pub gtm_score: u8,
    pub findings: Vec<SeoFinding>,
    pub patches: Vec<ConcretePatch>,
    pub pages_crawled: usize,
    pub sitemap_url_count: u32,
    pub visible_word_count: u32,
    pub needs_js_verification: bool,
}

pub fn audit_site_snapshot(snap: &SiteSnapshot) -> SeoAuditReport {
    let hp = &snap.homepage;
    let mut seo_score: i32 = 100;
    let mut gtm_score: i32 = 100;
    let mut findings = Vec::new();
    let mut patches = Vec::new();

    // 1. Title check
    match hp.title.as_deref() {
        None => {
            seo_score -= 18;
            findings.push(SeoFinding {
                rule_code: "SEO_MISSING_TITLE".into(),
                severity: Severity::Critical,
                title: "Missing <title> tag on homepage".into(),
                detail: "Search engines and AI retrieval bots rely on <title> for primary entity framing.".into(),
                impact_points: 18,
            });
            patches.push(ConcretePatch {
                id: Uuid::now_v7(),
                target_url: snap.normalized_url.clone(),
                rule_code: "SEO_MISSING_TITLE".into(),
                title: "Add descriptive 50–60 char <title>".into(),
                before_snippet: "<head>\n  <!-- missing title -->\n</head>".into(),
                after_snippet: format!(
                    "<head>\n  <title>{} — Official Platform & Documentation</title>\n</head>",
                    capitalize_brand(&snap.domain)
                ),
            });
        }
        Some(t) if t.len() < 25 || t.len() > 65 => {
            seo_score -= 6;
            findings.push(SeoFinding {
                rule_code: "SEO_TITLE_LENGTH".into(),
                severity: Severity::Medium,
                title: format!("Homepage <title> length is {} chars (target 30–60)", t.len()),
                detail: format!("Observed: \"{t}\""),
                impact_points: 6,
            });
        }
        _ => {}
    }

    // 2. Meta description
    match hp.meta_description.as_deref() {
        None => {
            seo_score -= 14;
            findings.push(SeoFinding {
                rule_code: "SEO_MISSING_META_DESC".into(),
                severity: Severity::High,
                title: "Missing <meta name=\"description\">".into(),
                detail: "Add a factual 140–155 char category + ICP description to boost SERP CTR.".into(),
                impact_points: 14,
            });
            patches.push(ConcretePatch {
                id: Uuid::now_v7(),
                target_url: snap.normalized_url.clone(),
                rule_code: "SEO_MISSING_META_DESC".into(),
                title: "Inject factual meta description".into(),
                before_snippet: "<head>\n  <!-- missing meta description -->\n</head>".into(),
                after_snippet: format!(
                    "<meta name=\"description\" content=\"{} — category-defining platform built for teams that ship faster. Explore features, pricing, and documentation.\">",
                    capitalize_brand(&snap.domain)
                ),
            });
        }
        Some(d) if d.len() < 80 || d.len() > 165 => {
            seo_score -= 5;
            findings.push(SeoFinding {
                rule_code: "SEO_META_DESC_LENGTH".into(),
                severity: Severity::Medium,
                title: format!("Meta description is {} chars (target 120–160)", d.len()),
                detail: "Tighten to 120–155 chars so SERPs and AI previews do not truncate core value.".into(),
                impact_points: 5,
            });
        }
        _ => {}
    }

    // 3. Canonical URL
    if hp.canonical.is_none() {
        seo_score -= 10;
        findings.push(SeoFinding {
            rule_code: "SEO_MISSING_CANONICAL".into(),
            severity: Severity::High,
            title: "Missing self-referencing <link rel=\"canonical\">".into(),
            detail: "Prevents duplicate URL fragmentation across UTM parameters and trailing slashes.".into(),
            impact_points: 10,
        });
        patches.push(ConcretePatch {
            id: Uuid::now_v7(),
            target_url: snap.normalized_url.clone(),
            rule_code: "SEO_MISSING_CANONICAL".into(),
            title: "Add canonical URL link tag".into(),
            before_snippet: "<head>\n  <!-- no canonical link -->\n</head>".into(),
            after_snippet: format!(
                "<link rel=\"canonical\" href=\"{}\">",
                snap.normalized_url
            ),
        });
    }

    // 4. H1 structure
    let h1_count = hp.headings.iter().filter(|(lvl, _)| *lvl == 1).count();
    if h1_count == 0 {
        seo_score -= 12;
        gtm_score -= 15;
        findings.push(SeoFinding {
            rule_code: "SEO_MISSING_H1".into(),
            severity: Severity::High,
            title: "No <h1> headline detected in initial HTML".into(),
            detail: "Both human visitors and search crawlers need one clear primary H1 stating who it's for and what it does.".into(),
            impact_points: 12,
        });
    } else if h1_count > 1 {
        seo_score -= 4;
        findings.push(SeoFinding {
            rule_code: "SEO_MULTIPLE_H1".into(),
            severity: Severity::Medium,
            title: format!("Multiple <h1> tags detected ({h1_count})"),
            detail: "Consolidate to a single primary H1 and demote secondary section headers to H2.".into(),
            impact_points: 4,
        });
    }

    // 5. Structured data (JSON-LD) + 2026 deprecation advisory
    if hp.jsonld_types.is_empty() {
        seo_score -= 12;
        findings.push(SeoFinding {
            rule_code: "SEO_MISSING_JSONLD".into(),
            severity: Severity::High,
            title: "Zero Schema.org JSON-LD blocks detected".into(),
            detail: "Missing Organization and SoftwareApplication/Product JSON-LD weakens entity disambiguation.".into(),
            impact_points: 12,
        });
    } else if hp.jsonld_types.iter().any(|t| t == "FAQPage" || t == "HowTo") {
        findings.push(SeoFinding {
            rule_code: "SEO_SCHEMA_DEPRECATION_NOTE".into(),
            severity: Severity::Advisory,
            title: "FAQPage/HowTo JSON-LD present (2026 Google rich-result advisory)".into(),
            detail: "Google retired FAQPage rich results for non-gov/health sites on May 7, 2026; retain strictly for semantic AEO extraction.".into(),
            impact_points: 0,
        });
    }

    // 6. OpenGraph & Twitter cards
    if hp.og_title.is_none() || hp.og_image.is_none() {
        seo_score -= 6;
        gtm_score -= 8;
        findings.push(SeoFinding {
            rule_code: "SEO_INCOMPLETE_OG".into(),
            severity: Severity::Medium,
            title: "Incomplete OpenGraph social preview metadata".into(),
            detail: "Missing og:title or og:image reduces click-through rates across X, LinkedIn, Slack, and creator shares.".into(),
            impact_points: 6,
        });
    }

    // 7. Image alt hygiene
    if hp.images_total > 0 && hp.images_missing_alt > 0 {
        let penalty = ((hp.images_missing_alt * 3).min(10)) as i32;
        seo_score -= penalty;
        findings.push(SeoFinding {
            rule_code: "SEO_MISSING_IMG_ALT".into(),
            severity: Severity::Medium,
            title: format!(
                "{} of {} images missing alt text",
                hp.images_missing_alt, hp.images_total
            ),
            detail: "Descriptive alt text improves accessibility and visual search indexing.".into(),
            impact_points: penalty as u8,
        });
    }

    // 8. Sitemap & Robots
    if snap.sitemap_url_count == 0 {
        seo_score -= 8;
        findings.push(SeoFinding {
            rule_code: "SEO_NO_SITEMAP".into(),
            severity: Severity::Medium,
            title: "No /sitemap.xml URLs discovered".into(),
            detail: "Publish a clean XML sitemap (<=50,000 URLs/shard) and reference it from /robots.txt.".into(),
            impact_points: 8,
        });
    }

    // 9. GTM / CRO Readiness signals
    if hp.cta_texts.is_empty() {
        gtm_score -= 20;
        findings.push(SeoFinding {
            rule_code: "GTM_WEAK_CTA".into(),
            severity: Severity::High,
            title: "No clear action CTA detected above the fold".into(),
            detail: "Add one specific primary CTA (e.g., 'Start free' or 'Run instant audit') with low-friction microcopy.".into(),
            impact_points: 20,
        });
    }
    if hp.form_field_count > 5 {
        gtm_score -= 10;
        findings.push(SeoFinding {
            rule_code: "GTM_FORM_FRICTION".into(),
            severity: Severity::Medium,
            title: format!("High form friction: {} visible input fields", hp.form_field_count),
            detail: "Per Tom Osman's 1-field inbound rule & CRO benchmarks (~7% drop/field), ask for work email only and enrich behind the thank-you screen.".into(),
            impact_points: 10,
        });
    }
    if snap.detected_stack.is_empty() {
        gtm_score -= 12;
        findings.push(SeoFinding {
            rule_code: "GTM_NO_ANALYTICS_DETECTED".into(),
            severity: Severity::Medium,
            title: "No client-side analytics or telemetry tag detected in initial HTML".into(),
            detail: "Verify GA4, PostHog, or Plausible instrumentation (server-side proxy or script tag) so GTM attribution stays closed-loop.".into(),
            impact_points: 12,
        });
    }
    if hp.social_links.is_empty() {
        gtm_score -= 8;
        findings.push(SeoFinding {
            rule_code: "GTM_NO_SOCIAL_ENTITY_LINKS".into(),
            severity: Severity::Medium,
            title: "No official social/GitHub entity links detected".into(),
            detail: "Add Organization sameAs links (X, LinkedIn, GitHub, YouTube) to strengthen both human trust and AEO entity resolution.".into(),
            impact_points: 8,
        });
    }
    if hp.needs_js_verification {
        seo_score -= 15;
        findings.push(SeoFinding {
            rule_code: "SEO_CSR_SPA_RISK".into(),
            severity: Severity::Critical,
            title: format!("Thin raw HTML ({} visible words) with SPA root marker", hp.visible_word_count),
            detail: "Client-side rendered shells hide core copy and JSON-LD from non-JS AI retrieval bots. Enable SSR/SSG for marketing routes.".into(),
            impact_points: 15,
        });
    }

    SeoAuditReport {
        domain: snap.domain.clone(),
        normalized_url: snap.normalized_url.clone(),
        seo_score: seo_score.clamp(0, 100) as u8,
        gtm_score: gtm_score.clamp(0, 100) as u8,
        findings,
        patches,
        pages_crawled: 1 + snap.subpages.len(),
        sitemap_url_count: snap.sitemap_url_count,
        visible_word_count: hp.visible_word_count,
        needs_js_verification: hp.needs_js_verification,
    }
}

/// Deterministically synthesizes the 10-domain Brand DNA from a crawled SiteSnapshot
/// without fabricating customer proof or metrics.
pub fn extract_brand_dna_from_snapshot(workspace_id: Uuid, snap: &SiteSnapshot) -> BrandDna {
    let hp = &snap.homepage;
    let brand_name = hp
        .og_title
        .as_deref()
        .or(hp.title.as_deref())
        .and_then(|t| t.split(['—', '|', '-', ':']).next())
        .map(str::trim)
        .filter(|s| !s.is_empty() && s.len() <= 40)
        .map(ToString::to_string)
        .unwrap_or_else(|| capitalize_brand(&snap.domain));

    let one_liner = hp
        .meta_description
        .clone()
        .or_else(|| hp.og_description.clone())
        .or_else(|| {
            hp.headings
                .iter()
                .find(|(lvl, _)| *lvl == 1)
                .map(|(_, t)| t.clone())
        })
        .unwrap_or_else(|| format!("{brand_name} ({}) digital product and web presence.", snap.domain));

    let corpus_lower = format!(
        "{} {} {}",
        hp.title.as_deref().unwrap_or(""),
        hp.meta_description.as_deref().unwrap_or(""),
        hp.excerpt_text
    )
    .to_ascii_lowercase();

    let (business_model, category, icp_summary) = if corpus_lower.contains("api")
        || corpus_lower.contains("sdk")
        || corpus_lower.contains("developer")
        || corpus_lower.contains("github")
        || corpus_lower.contains("cli")
    {
        (
            BusinessModel::DevTools,
            "Developer Tools & Infrastructure".to_string(),
            "Engineering leaders, staff developers, and technical founders shipping production software.".to_string(),
        )
    } else if corpus_lower.contains("cart")
        || corpus_lower.contains("checkout")
        || corpus_lower.contains("shopify")
        || corpus_lower.contains("store")
    {
        (
            BusinessModel::Ecommerce,
            "Direct-to-Consumer E-Commerce".to_string(),
            "High-intent online shoppers comparing quality, reviews, and fast fulfillment.".to_string(),
        )
    } else if corpus_lower.contains("creator")
        || corpus_lower.contains("marketplace")
        || corpus_lower.contains("sponsor")
    {
        (
            BusinessModel::Marketplace,
            "Creator & Two-Sided Marketplace".to_string(),
            "Growth teams and creators seeking transparent booking, briefs, and attribution.".to_string(),
        )
    } else if corpus_lower.contains("agency") || corpus_lower.contains("consulting") {
        (
            BusinessModel::AgencyServices,
            "B2B Agency & Services".to_string(),
            "VP Marketing, Heads of Growth, and founders buying specialized execution capacity.".to_string(),
        )
    } else {
        (
            BusinessModel::Saas,
            "B2B SaaS Platform".to_string(),
            "Lean founders, product-led growth teams, and B2B operators consolidating manual workflows.".to_string(),
        )
    };

    // Extract observed H1/H2/H3 value props directly from page DOM
    let mut value_props: Vec<String> = hp
        .headings
        .iter()
        .filter(|(lvl, t)| (*lvl == 1 || *lvl == 2) && t.len() >= 12 && t.len() <= 110)
        .map(|(_, t)| t.clone())
        .take(5)
        .collect();
    if value_props.is_empty() {
        value_props.push(one_liner.clone());
    }

    // Grounded verbatim voice attributes (editable/toggleable in Brand DNA Vault)
    let first_h1 = hp
        .headings
        .iter()
        .find(|(l, _)| *l == 1)
        .map(|(_, t)| t.clone());
    let voice_attributes = vec![
        VoiceAttribute {
            attribute: "Direct & Evidence-Led".into(),
            means: "Lead with concrete mechanics, observed outcomes, and clear trade-offs.".into(),
            does_not_mean: "Empty superlatives like 'revolutionary', 'game-changing', or 'seamless'.".into(),
            verbatim_example: first_h1,
            enabled: true,
        },
        VoiceAttribute {
            attribute: "Builder-Peer Clarity".into(),
            means: "Write like a sharp founder explaining how the system works in plain English.".into(),
            does_not_mean: "Corporate jargon, passive voice, or AI contrast-reveal tropes.".into(),
            verbatim_example: hp.meta_description.clone(),
            enabled: true,
        },
        VoiceAttribute {
            attribute: "Zero-Hype Specificity".into(),
            means: "Cite real URLs, schemas, prices, and measurable deltas; mark missing data explicitly.".into(),
            does_not_mean: "Fabricated ROI estimates or unverifiable customer metrics.".into(),
            verbatim_example: hp.cta_texts.first().cloned(),
            enabled: true,
        },
    ];

    // Seed verified claims strictly from observed homepage headings/description (never fabricated stats)
    let mut verified_claims = Vec::new();
    if let Some(desc) = &hp.meta_description {
        verified_claims.push(VerifiedClaim {
            claim_id: Uuid::now_v7(),
            statement: format!("Homepage positioning: \"{desc}\""),
            source_url: snap.normalized_url.clone(),
        });
    }
    if snap.sitemap_url_count > 0 {
        verified_claims.push(VerifiedClaim {
            claim_id: Uuid::now_v7(),
            statement: format!(
                "Public sitemap currently indexes {} URLs at {}/sitemap.xml",
                snap.sitemap_url_count,
                snap.normalized_url.trim_end_matches('/')
            ),
            source_url: format!("{}/sitemap.xml", snap.normalized_url.trim_end_matches('/')),
        });
    }

    let competitors = default_competitor_slots(&business_model, &snap.domain);

    BrandDna {
        workspace_id,
        version: 1,
        brand_name,
        domain: snap.domain.clone(),
        one_liner,
        category,
        business_model,
        visual_tokens: snap.visual_tokens.clone(),
        icp_summary,
        value_props,
        voice_attributes,
        banned_terms: vec![
            "delve".into(),
            "unleash".into(),
            "supercharge".into(),
            "game-changing".into(),
            "revolutionary".into(),
            "seamless".into(),
            "elevate your workflow".into(),
            "hope this email finds you well".into(),
        ],
        competitors,
        detected_stack: snap.detected_stack.clone(),
        verified_claims,
        docs_ready: 5,
        updated_at: Utc::now(),
    }
}

fn default_competitor_slots(model: &BusinessModel, own_domain: &str) -> Vec<CompetitorRef> {
    let presets: &[(&str, &str, &str)] = match model {
        BusinessModel::DevTools => &[
            ("Vercel", "vercel.com", "secondary"),
            ("Linear", "linear.app", "indirect"),
            ("PostHog", "posthog.com", "secondary"),
        ],
        BusinessModel::Marketplace => &[
            ("Passionfroot", "passionfroot.me", "direct"),
            ("Modash", "modash.io", "direct"),
            ("Grin", "grin.co", "secondary"),
        ],
        _ => &[
            ("HubSpot", "hubspot.com", "indirect"),
            ("Semrush", "semrush.com", "secondary"),
            ("Okara", "okara.ai", "direct"),
        ],
    };
    presets
        .iter()
        .filter(|(_, d, _)| !d.eq_ignore_ascii_case(own_domain))
        .map(|(n, d, t)| CompetitorRef {
            name: (*n).into(),
            domain: (*d).into(),
            tier: (*t).into(),
        })
        .collect()
}

pub fn capitalize_brand(domain: &str) -> String {
    let stem = domain.split('.').next().unwrap_or(domain);
    let mut chars = stem.chars();
    match chars.next() {
        Some(c) => format!("{}{}", c.to_uppercase(), chars.as_str()),
        None => "Brand".into(),
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ContentEntityCoverage {
    pub term: String,
    pub covered: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ContentOptimizationReport {
    pub query: String,
    pub search_intent: String,
    pub optimization_score: u8,
    pub word_count: usize,
    pub entity_coverage_pct: u8,
    pub entities: Vec<ContentEntityCoverage>,
    pub missing_entities: Vec<String>,
}

pub fn optimize_content_for_query(
    query: &str,
    draft: &str,
    dna: &BrandDna,
) -> ContentOptimizationReport {
    let q_lower = query.to_ascii_lowercase();
    let search_intent = if q_lower.contains("vs")
        || q_lower.contains("alternative")
        || q_lower.contains("compare")
        || q_lower.contains("best")
    {
        "Commercial Investigation"
    } else if q_lower.contains("price")
        || q_lower.contains("pricing")
        || q_lower.contains("buy")
        || q_lower.contains("demo")
    {
        "Transactional"
    } else if q_lower.contains("how") || q_lower.contains("what") || q_lower.contains("guide") {
        "Informational"
    } else {
        "Navigational / Category"
    };

    let mut targets: Vec<String> = Vec::new();
    for raw in format!("{} {} {}", query, dna.brand_name, dna.category)
        .to_ascii_lowercase()
        .split(|c: char| !c.is_ascii_alphanumeric() && c != '-')
    {
        if raw.len() >= 4 && !targets.iter().any(|t| t == raw) {
            targets.push(raw.to_string());
        }
    }
    for extra in ["pricing", "comparison", "proof", "setup", "faq"] {
        if !targets.iter().any(|t| t == extra) {
            targets.push(extra.to_string());
        }
    }
    targets.truncate(12);

    let draft_lower = draft.to_ascii_lowercase();
    let word_count = draft.split_whitespace().count();
    let entities: Vec<ContentEntityCoverage> = targets
        .into_iter()
        .map(|term| {
            let covered = draft_lower.contains(&term);
            ContentEntityCoverage { term, covered }
        })
        .collect();
    let covered_count = entities.iter().filter(|e| e.covered).count();
    let entity_coverage_pct = if entities.is_empty() {
        0
    } else {
        ((covered_count * 100) / entities.len()) as u8
    };
    let missing_entities: Vec<String> = entities
        .iter()
        .filter(|e| !e.covered)
        .map(|e| e.term.clone())
        .collect();

    let mut score = ((u16::from(entity_coverage_pct) * 60) / 100) as u8;
    if word_count >= 300 {
        score = score.saturating_add(25);
    } else if word_count >= 120 {
        score = score.saturating_add(14);
    }
    if draft.contains("## ") {
        score = score.saturating_add(15);
    }
    score = score.clamp(10, 100);

    ContentOptimizationReport {
        query: query.trim().to_string(),
        search_intent: search_intent.to_string(),
        optimization_score: score,
        word_count,
        entity_coverage_pct,
        entities,
        missing_entities,
    }
}

#[cfg(test)]
mod optimizer_tests {
    use super::*;

    #[test]
    fn content_optimizer_classifies_intent_and_scores_entities() {
        let dna = BrandDna {
            workspace_id: Uuid::new_v4(),
            version: 1,
            brand_name: "Marqit".into(),
            domain: "marqit.si".into(),
            one_liner: "Full-suite SEO, AEO & GTM platform at 0% markup".into(),
            category: "Growth Platform".into(),
            business_model: BusinessModel::Saas,
            visual_tokens: Default::default(),
            icp_summary: "Founders and marketing leads".into(),
            value_props: vec![],
            voice_attributes: vec![],
            banned_terms: vec![],
            competitors: vec![],
            detected_stack: vec![],
            verified_claims: vec![],
            docs_ready: 5,
            updated_at: Utc::now(),
        };
        let rep = optimize_content_for_query(
            "Marqit vs legacy SEO suites",
            "## Comparison\nMarqit delivers verified pricing, comparison tables, proof, fast setup, and FAQ schema.",
            &dna,
        );
        assert_eq!(rep.search_intent, "Commercial Investigation");
        assert!(rep.entity_coverage_pct >= 50);
        assert!(rep.optimization_score >= 45);
    }
}
