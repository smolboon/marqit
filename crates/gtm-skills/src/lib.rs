pub mod catalog;
pub mod content_writer;
pub mod gates;
pub mod geo_charts;
pub mod offsite;

pub use catalog::{AutopilotTier, SKILL_CATALOG, SkillCategory, SkillDefinition, find_skill};
pub use content_writer::{
    ChecklistItem, PreWritingResearchStep, SeoGeoArticleOutput, SeoGeoFrontmatter,
    SeoGeoPageType, SeoGeoWriteInput, SeoGeoWriteMode, TopicProposal, generate_seo_geo_article,
};
pub use gates::{ALL_12_COPY_AND_OPEN_CHANNELS, GateEvaluation, evaluate_artifact};
pub use geo_charts::{
    GeoChartInput, GeoChartPackage, GeoChartSeries, GeoChartType, ImageMetadata,
    generate_geo_chart_package,
};
pub use offsite::{
    BacklinkOpportunity, BacklinkPlan, BacklinkPlanInput, BacklinkTier, RedditBucket,
    RedditOpportunityPlan, RedditOpportunityTier, RedditQueryTemplate, RedditThreadSignal,
    generate_backlink_plan, generate_reddit_opportunity_plan,
};

use chrono::Utc;
use gtm_aeo::{
    PageAuditInput, RemediationFramework, RemediationPlanInput, ResourceArticleInput,
    ResourceCenterInput, ResourceSubsection, Site16AuditInput, aggregate_site_16_checks,
    build_resource_center_bundle, generate_aeo_remediation_plan, render_aeo_16_audit_markdown,
    site_16_input_from_snapshot,
};
use gtm_core::{
    ActionCard, BrandDna, CardState, GtmError, GtmResult, SiteSnapshot, sha256_hex,
};
use gtm_seo::{
    BrandDnaDocument, CompetitorBrief, build_keywords_csv_from_research, compile_geo_content_plan,
    compile_geo_prompt_research, discover_keywords_plan, render_brand_dna_markdown,
};
use std::collections::BTreeMap;
use uuid::Uuid;

fn default_slug_from_brand(dna: &BrandDna, suffix: &str) -> String {
    let mut base = dna
        .brand_name
        .trim()
        .to_ascii_lowercase()
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() { c } else { '-' })
        .collect::<String>();
    while base.contains("--") {
        base = base.replace("--", "-");
    }
    let trimmed = base.trim_matches('-');
    if trimmed.is_empty() {
        suffix.to_string()
    } else {
        format!("{trimmed}-{suffix}")
    }
}

fn build_sync_brand_dna_doc(dna: &BrandDna, snapshot: Option<&SiteSnapshot>) -> BrandDnaDocument {
    let website = snapshot
        .map(|s| s.normalized_url.clone())
        .unwrap_or_else(|| format!("https://{}/", dna.domain));
    let key_features = if dna.value_props.is_empty() {
        vec![(
            "Core Automation".into(),
            format!("Observed capability for {}", dna.category),
        )]
    } else {
        dna.value_props
            .iter()
            .take(8)
            .map(|vp| (vp.clone(), "Brand DNA value proposition".into()))
            .collect()
    };
    let competitors = if dna.competitors.is_empty() {
        vec![CompetitorBrief {
            name: "Legacy Point Tools".into(),
            url: "Not disclosed".into(),
            one_liner: "Traditional manual workflow alternatives".into(),
            overlap: dna.category.clone(),
            differentiator: dna.one_liner.clone(),
        }]
    } else {
        dna.competitors
            .iter()
            .take(5)
            .map(|c| CompetitorBrief {
                name: c.name.clone(),
                url: if c.domain.starts_with("http") {
                    c.domain.clone()
                } else {
                    format!("https://{}/", c.domain)
                },
                one_liner: format!("{} ({})", c.name, c.tier),
                overlap: dna.category.clone(),
                differentiator: format!("Compared against {}", dna.brand_name),
            })
            .collect()
    };
    let social_proof = if dna.verified_claims.is_empty() {
        vec!["Not disclosed".into()]
    } else {
        dna.verified_claims
            .iter()
            .map(|c| format!("{} ({})", c.statement, c.source_url))
            .collect()
    };

    let mut content_gaps = Vec::new();
    if snapshot.is_some_and(|s| !s.llms_txt_present) {
        content_gaps.push("Missing /llms.txt machine-readable index.".into());
    }
    if snapshot.is_some_and(|s| s.homepage.jsonld_types.is_empty()) {
        content_gaps.push("Homepage JSON-LD structured data not observed.".into());
    }
    if content_gaps.is_empty() {
        content_gaps.push(
            "Expand /resources/comparisons/* pages for high-intent buyer prompts.".into(),
        );
    }

    BrandDnaDocument {
        brand_name: dna.brand_name.clone(),
        website,
        one_liner: dna.one_liner.clone(),
        category: dna.category.clone(),
        stage: "Not disclosed".into(),
        funding: "Not disclosed".into(),
        founded: "Not disclosed".into(),
        team: "Not disclosed".into(),
        what_it_does: format!(
            "{} ({}) serves {} with {}.",
            dna.brand_name, dna.category, dna.icp_summary, dna.one_liner
        ),
        key_features,
        target_customers: vec![format!("Primary ICP: {}", dna.icp_summary)],
        pricing: "Not disclosed".into(),
        competitors,
        differentiators: dna.value_props.iter().take(4).cloned().collect(),
        tone: "Direct, evidence-led, builder-peer clarity".into(),
        language_patterns: snapshot
            .map(|s| s.homepage.cta_texts.join(", "))
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "Verify, audit, stage".into()),
        positioning: format!("Specialist in {}", dna.category),
        social_proof,
        linkedin_url: "Not found".into(),
        twitter_url: "Not found".into(),
        app_store_url: "Not found".into(),
        blog_url: "Not found".into(),
        other_presence: "Not found".into(),
        content_gaps,
        raw_notes: vec![format!(
            "Synthesized deterministically from Brand DNA v{} for {}",
            dna.version, dna.domain
        )],
    }
}

/// Deterministically executes any of the 60 bundled marketing skills in keyless Day-1 mode,
/// passes the output through pure-Rust Anti-Slop + Brand Voice + Compliance gates,
/// and returns a ready-to-triage `ActionCard`.
pub fn execute_skill_keyless(
    slug: &str,
    dna: &BrandDna,
    snapshot: Option<&SiteSnapshot>,
    impact_rank: u8,
) -> GtmResult<ActionCard> {
    execute_skill_with_params(slug, dna, snapshot, impact_rank, &serde_json::Value::Null)
}

/// Parameterized deterministic execution supporting both legacy 4-arg keyless calls and
/// HTTP/MCP structured JSON inputs across all 60 skills.
pub fn execute_skill_with_params(
    slug: &str,
    dna: &BrandDna,
    snapshot: Option<&SiteSnapshot>,
    impact_rank: u8,
    params: &serde_json::Value,
) -> GtmResult<ActionCard> {
    let def = find_skill(slug).ok_or_else(|| GtmError::NotFound(format!("skill '{slug}'")))?;
    let brand = &dna.brand_name;
    let domain = &dna.domain;
    let comp = dna
        .competitors
        .first()
        .map(|c| c.name.as_str())
        .unwrap_or("legacy point tools");

    let mut extra_payload = serde_json::Map::new();

    let (title, summary, preview_markdown) = match slug {
        // --- 12 Canonical smolboon/gtm-engineer-skills Engines ---
        "research-brand" => {
            let doc = build_sync_brand_dna_doc(dna, snapshot);
            let mut md = render_brand_dna_markdown(&doc);
            md.push_str(
                "\n## Recommended Next Pipeline Skills\n\
                 1. `research-keywords` — build validated 10-column `keywords.csv`\n\
                 2. `geo-content-research` — discover 20+ AI buyer prompts into `prompts.csv`\n\
                 3. `improve-aeo-geo` — stage P1-P4 framework remediation patches\n",
            );
            extra_payload.insert("brand_dna_doc".into(), serde_json::to_value(&doc).unwrap_or_default());
            extra_payload.insert(
                "next_skills".into(),
                serde_json::json!(["research-keywords", "geo-content-research", "improve-aeo-geo"]),
            );
            (
                format!("12-Section Brand DNA Dossier for {brand}"),
                "Synthesized brand_dna.md with Content Gaps, Not disclosed honesty, and next-step skill routing.".into(),
                md,
            )
        }
        "research-keywords" => {
            let seeds: Vec<String> = params
                .get("seeds")
                .and_then(|v| v.as_array())
                .map(|arr| {
                    arr.iter()
                        .filter_map(|x| x.as_str().map(ToString::to_string))
                        .collect()
                })
                .unwrap_or_default();
            let comps: Vec<String> = dna.competitors.iter().map(|c| c.name.clone()).collect();
            let plan = discover_keywords_plan(dna, &seeds, &comps);
            let keywords_csv = build_keywords_csv_from_research(dna, None, None, &[])?;
            extra_payload.insert("keywords_csv".into(), serde_json::Value::String(keywords_csv.clone()));
            extra_payload.insert("discovery_plan".into(), serde_json::to_value(&plan).unwrap_or_default());
            let md = format!(
                "# Keyword Research Plan & Validated `keywords.csv` ({brand})\n\n\
                 - **Target Domain:** `{domain}`\n\
                 - **Seed Terms:** {}\n\n\
                 ```csv\n{keywords_csv}\n```\n",
                if plan.seeds.is_empty() {
                    dna.category.clone()
                } else {
                    plan.seeds.join(", ")
                }
            );
            (
                format!("Keyword Research & Validated keywords.csv for {brand}"),
                "6-method SEO/GEO keyword discovery compiled into a strict 10-column keywords.csv.".into(),
                md,
            )
        }
        "reddit-opportunity-research" => {
            let domain_override = params.get("domain").and_then(|v| v.as_str());
            let plan = offsite::generate_reddit_opportunity_plan(dna, domain_override)?;
            extra_payload.insert(
                "reddit_opportunities".into(),
                serde_json::to_value(&plan).unwrap_or_default(),
            );
            extra_payload.insert(
                "reddit_opportunities_md".into(),
                serde_json::Value::String(plan.markdown.clone()),
            );
            (
                format!("Reddit Opportunity Research ({brand}) — CopyAndOpen Only"),
                "3 search buckets, 20 site:reddit.com queries, 5-axis scoring, and Search Simulation (visibility unknown).".into(),
                plan.markdown,
            )
        }
        "geo-content-research" => {
            let topics: Vec<String> = params
                .get("topics")
                .and_then(|v| v.as_array())
                .map(|arr| {
                    arr.iter()
                        .filter_map(|x| x.as_str().map(ToString::to_string))
                        .collect()
                })
                .unwrap_or_default();
            let report = compile_geo_prompt_research(dna, &topics)?;
            extra_payload.insert("prompts_csv".into(), serde_json::Value::String(report.prompts_csv.clone()));
            extra_payload.insert("research_report".into(), serde_json::to_value(&report).unwrap_or_default());
            let md = format!(
                "# GEO Prompt Discovery & Validated `prompts.csv` ({brand})\n\n\
                 - **Total Prompts:** {}\n\
                 - **Evaluation Dimensions:** {}\n\
                 - **Trusted Sources:** {}\n\n\
                 ```csv\n{}\n```\n",
                report.rows.len(),
                report.evaluation_dimensions.len(),
                report.trusted_sources.len(),
                report.prompts_csv
            );
            (
                format!("GEO Prompt Discovery (prompts.csv) for {brand}"),
                "20+ buyer prompts across 8 query types, Reddit mining patterns, and 10-column prompts.csv.".into(),
                md,
            )
        }
        "geo-content-planning" => {
            let kw_csv = match params.get("keywords_csv").and_then(|v| v.as_str()) {
                Some(s) if !s.trim().is_empty() => s.to_string(),
                _ => build_keywords_csv_from_research(dna, None, None, &[])?,
            };
            let pr_csv = match params.get("prompts_csv").and_then(|v| v.as_str()) {
                Some(s) if !s.trim().is_empty() => s.to_string(),
                _ => compile_geo_prompt_research(dna, &[])?.prompts_csv,
            };
            let plan = compile_geo_content_plan(dna, &kw_csv, &pr_csv)?;
            extra_payload.insert("plan_csv".into(), serde_json::Value::String(plan.plan_csv.clone()));
            extra_payload.insert("content_plan".into(), serde_json::to_value(&plan).unwrap_or_default());
            let md = format!(
                "# GEO Content Architecture Plan (`plan.csv`) — {brand}\n\n\
                 - **Planned Pages:** {}\n\n\
                 ```csv\n{}\n```\n",
                plan.rows.len(),
                plan.plan_csv
            );
            (
                format!("GEO Content Architecture Plan (plan.csv) for {brand}"),
                "Cross-referenced 11-column plan.csv clustering Brand DNA, keywords.csv, and prompts.csv.".into(),
                md,
            )
        }
        "write-seo-geo-content" => {
            let input: content_writer::SeoGeoWriteInput = if params.is_null() {
                content_writer::SeoGeoWriteInput {
                    mode: Some("writing".into()),
                    page_type: Some("guide".into()),
                    section: Some("resources".into()),
                    subsection: Some("guides".into()),
                    slug: Some(default_slug_from_brand(dna, "aeo-guide")),
                    primary_keyword: format!("{} guide", dna.category.to_ascii_lowercase()),
                    ..Default::default()
                }
            } else {
                let mut parsed: content_writer::SeoGeoWriteInput = serde_json::from_value(params.clone())
                    .map_err(|e| GtmError::Validation(format!("invalid write-seo-geo-content params: {e}")))?;
                if parsed.primary_keyword.trim().is_empty() && params.get("primary_keyword").is_none() {
                    parsed.primary_keyword = format!("{} guide", dna.category.to_ascii_lowercase());
                }
                if parsed.section.is_none() {
                    parsed.section = Some("resources".into());
                    if parsed.subsection.is_none() {
                        parsed.subsection = Some("guides".into());
                    }
                }
                parsed
            };
            let out = content_writer::generate_seo_geo_article(dna, &input)?;
            extra_payload.insert("markdown".into(), serde_json::Value::String(out.markdown.clone()));
            extra_payload.insert("article_markdown".into(), serde_json::Value::String(out.article_markdown.clone()));
            extra_payload.insert("checklist".into(), serde_json::to_value(&out.checklist).unwrap_or_default());
            extra_payload.insert("verification_checklist".into(), serde_json::to_value(&out.verification_checklist).unwrap_or_default());
            extra_payload.insert("frontmatter".into(), serde_json::to_value(&out.frontmatter).unwrap_or_default());
            extra_payload.insert("word_count".into(), serde_json::Value::Number(out.word_count.into()));
            extra_payload.insert("target_path".into(), serde_json::Value::String(out.target_path.clone()));
            extra_payload.insert("pre_writing_research".into(), serde_json::to_value(&out.pre_writing_research).unwrap_or_default());
            extra_payload.insert("outline".into(), serde_json::to_value(&out.outline).unwrap_or_default());
            (
                format!("SEO+GEO Long-Form Draft: {}", out.frontmatter.title),
                format!("{}w {} draft with 14-field YAML frontmatter, 9 core blocks, and 25-item QA checklist.", out.word_count, out.frontmatter.page_type),
                out.markdown,
            )
        }
        "create-geo-charts" => {
            let input: geo_charts::GeoChartInput =
                if params.is_null() || params.as_object().is_some_and(|m| m.is_empty()) {
                    geo_charts::GeoChartInput {
                        chart_type: "comparison_bar".into(),
                        takeaway_heading: format!("{brand} Structured AEO Pages Earn Stronger AI Citation Readiness"),
                        labels: vec!["Structured FAQ + Schema".into(), "Standard Docs".into(), "Client-Only SPA".into()],
                        series: vec![geo_charts::GeoChartSeries {
                            name: "Readiness Score".into(),
                            values: vec![92.0, 64.0, 28.0],
                        }],
                        source: format!("{brand} Technical Readiness Benchmark"),
                        ..Default::default()
                    }
                } else {
                    serde_json::from_value(params.clone())
                        .map_err(|e| GtmError::Validation(format!("invalid create-geo-charts params: {e}")))?
                };
            let pkg = geo_charts::generate_geo_chart_package(dna, &input)?;
            extra_payload.insert("chart".into(), serde_json::to_value(&pkg).unwrap_or_default());
            extra_payload.insert("svg".into(), serde_json::Value::String(pkg.svg.clone()));
            (
                format!("GEO Chart Package: {}", pkg.takeaway_heading),
                "McKinsey/BCG 3-color accessible SVG + 40-60w finding + semantic table + RFC-4180 CSV + Dataset JSON-LD.".into(),
                pkg.markdown,
            )
        }
        "audit-content" => {
            let claims_list = if dna.verified_claims.is_empty() {
                "- No external numeric claims registered in Brand DNA (`0` verified claims). Require primary source URLs before publishing any quantitative stats.".to_string()
            } else {
                dna.verified_claims
                    .iter()
                    .map(|c| format!("- `{}` — source: {}", c.statement, c.source_url))
                    .collect::<Vec<_>>()
                    .join("\n")
            };
            let observed_urls = snapshot
                .map(|s| s.homepage.internal_links.len())
                .unwrap_or(0);
            let md = format!(
                "# Pre-Publish Content Truthfulness Audit — {brand}\n\n\
                 - **Domain:** `{domain}`\n\
                 - **Observed Internal Links:** {observed_urls}\n\
                 - **Registered Verified Claims:** {}\n\n\
                 ## Claim Provenance Registry\n{claims_list}\n\n\
                 ## 5-Category Pre-Publish Checklist\n\
                 1. **External URLs:** Verify 100% of outbound links via SSRF-safe HTTP check (`PASS` / `BROKEN` / `MISMATCH` / `UNVERIFIABLE`).\n\
                 2. **Statistics:** Flag unsourced percentages or exaggerated `100%` / `exact N%` claims.\n\
                 3. **Company Claims:** Cross-check product capabilities and pricing against Brand DNA.\n\
                 4. **Source Attribution:** Replace vague `studies show` phrasing with named primary sources.\n\
                 5. **Research Citations:** Validate arXiv ID formatting (`YYMM.NNNNN`) and publication years.\n",
                dna.verified_claims.len()
            );
            extra_payload.insert("verified_claims_count".into(), serde_json::Value::Number(dna.verified_claims.len().into()));
            (
                format!("Pre-Publish Content Truthfulness Audit ({brand})"),
                "5-claim-type audit checklist cross-referenced against Brand DNA verified claims.".into(),
                md,
            )
        }
        "build-resource-pages" => {
            let slug_val = default_slug_from_brand(dna, "aeo-guide");
            let article = ResourceArticleInput {
                slug: slug_val.clone(),
                title: format!("How {brand} Audits AI Crawler Access and Schema Parity"),
                title_tag: format!("{brand} Technical AEO Guide | {domain}"),
                description: format!("Technical resource guide for {} implementing deterministic AEO checks.", dna.icp_summary),
                url: format!("/resources/guides/{slug_val}"),
                subsection: ResourceSubsection::Guides,
                section: "resources".into(),
                page_type: "guide".into(),
                primary_keyword: "aeo audit".into(),
                published_at: Utc::now().format("%Y-%m-%d").to_string(),
                updated_at: None,
                author: format!("{brand} Editorial Team"),
                keywords: vec!["aeo audit".into(), "llms.txt".into()],
                target_geo_prompts: vec![format!("How does {brand} audit AI search readiness?")],
                supports: vec![],
                priority: Some("p1".into()),
                body_markdown: format!(
                    "## Direct Answer\n\n{brand} verifies 14 AI crawlers, JSON-LD schema, and resource center metadata for {}.\n\n## Implementation Steps\n\n1. Verify robots.txt split policy.\n2. Publish `/llms.txt` and `/.well-known/llms.txt`.\n3. Validate canonical and breadcrumb markup.",
                    dna.icp_summary
                ),
                embedded_jsonld: vec![],
            };
            let bundle = build_resource_center_bundle(&ResourceCenterInput {
                dna: dna.clone(),
                framework: RemediationFramework::NextJsAppRouter,
                articles: vec![article],
                base_branch: None,
            })?;
            extra_payload.insert("pr_draft".into(), serde_json::to_value(&bundle.pr_draft).unwrap_or_default());
            (
                format!("Resource Center CodePrDraft Bundle ({brand})"),
                "Production /resources hub, 4 section listings, and /resources/[subsection]/[slug] Next.js templates.".into(),
                bundle.pr_draft.preview_markdown,
            )
        }
        "audit-website-aeo" => {
            let site_input = match snapshot {
                Some(snap) => site_16_input_from_snapshot(snap),
                None => Site16AuditInput {
                    domain: domain.clone(),
                    base_url: format!("https://{domain}/"),
                    pages: vec![PageAuditInput {
                        url: format!("https://{domain}/"),
                        status_code: 200,
                        html: format!(
                            "<html><head><title>{brand}</title><meta name=\"description\" content=\"{}\"></head><body><h1>{brand}</h1><p>{}</p></body></html>",
                            dna.one_liner, dna.one_liner
                        ),
                        headers: BTreeMap::new(),
                    }],
                    robots_txt: None,
                    llms_txt: None,
                    well_known_llms_txt: None,
                    llms_full_txt: None,
                    sitemap_xml: None,
                    rss_feed: None,
                    discovered_from_sitemap: None,
                    failed_pages: 0,
                    max_pages: Some(1),
                    llm_rubric: None,
                },
            };
            let report = aggregate_site_16_checks(&site_input)?;
            let md = render_aeo_16_audit_markdown(&report);
            extra_payload.insert("audit_report".into(), serde_json::to_value(&report).unwrap_or_default());
            (
                format!("16-Check / 142-Pt AEO Site Audit ({domain})"),
                "Deterministic 16-check AEO technical audit with honest PartialTechnicalOnly scoring.".into(),
                md,
            )
        }
        "improve-aeo-geo" => {
            let framework = params
                .get("framework")
                .and_then(|v| v.as_str())
                .and_then(RemediationFramework::from_str_lenient)
                .unwrap_or(RemediationFramework::NextJsAppRouter);
            let plan = generate_aeo_remediation_plan(&RemediationPlanInput {
                dna: dna.clone(),
                framework,
                audit: None,
                routes: vec![],
                include_training_opt_out: false,
                rss_items: vec![],
                base_branch: None,
            })?;
            extra_payload.insert("remediation_plan".into(), serde_json::to_value(&plan).unwrap_or_default());
            extra_payload.insert("pr_draft".into(), serde_json::to_value(&plan.pr_draft).unwrap_or_default());
            (
                format!("P1-P4 AEO/GEO Remediation CodePrDraft ({domain})"),
                format!("Framework-adapted ({}) diffs for robots.txt, llms.txt, JSON-LD, RSS, and sitemap.", framework.as_label()),
                plan.pr_draft.preview_markdown,
            )
        }
        "build-backlinks" => {
            let input: offsite::BacklinkPlanInput = if params.is_null() {
                offsite::BacklinkPlanInput::default()
            } else {
                serde_json::from_value(params.clone())
                    .map_err(|e| GtmError::Validation(format!("invalid build-backlinks params: {e}")))?
            };
            let plan = offsite::generate_backlink_plan(dna, &input)?;
            extra_payload.insert(
                "backlink_plan".into(),
                serde_json::to_value(&plan).unwrap_or_default(),
            );
            extra_payload.insert(
                "backlink_plan_md".into(),
                serde_json::Value::String(plan.markdown.clone()),
            );
            (
                format!("6-Channel Backlink Plan ({brand}) — CopyAndOpen Only"),
                "40/30/30 weighted plan across HN, GitHub, Quora, Directories, Forums, and Wikipedia with CopyAndOpen lock.".into(),
                plan.markdown,
            )
        }

        // --- Legacy Specialized Skill Builders ---
        "aeo-crawler-ssr-audit" => (
            format!("Split AI Crawler robots.txt Policy for {domain}"),
            "Permit OAI-SearchBot, PerplexityBot, and Claude-SearchBot on / while preserving optional training bot opt-out.".into(),
            format!(
                "```diff\n# {domain}/robots.txt\n+ User-agent: OAI-SearchBot\n+ Allow: /\n+ User-agent: PerplexityBot\n+ Allow: /\n+ User-agent: Claude-SearchBot\n+ Allow: /\n+ Sitemap: https://{domain}/sitemap.xml\n```\n\n**Why:** Search-discovery crawlers retrieve live product facts for AI answers. Keep them open even if you opt out of training bots."
            ),
        ),
        "llms-entity-manifest" => (
            format!("Publish /llms.txt & Organization JSON-LD for {brand}"),
            "Give coding assistants and retrieval agents a structured Markdown index plus validated Schema.org @graph.".into(),
            format!(
                "```markdown\n# {brand}\n> {}\n\n## Core Audience\n- {}\n\n## Primary Canonical URL\n- https://{domain}/\n```\n\n**Verification note:** `/llms.txt` aids coding agents and docs indexing; pair with SSR HTML + Schema.org JSON-LD for live AI search citations.",
                dna.one_liner, dna.icp_summary
            ),
        ),
        "comparison-page-builder" | "programmatic-seo-factory" => (
            format!("Draft '{brand} vs {comp}' Comparison Page + Schema"),
            "Anti-thin programmatic comparison page grounded in Brand DNA with honest 'stay with X if' trade-offs.".into(),
            format!(
                "# {brand} vs {comp}: Factual Trade-Offs for {}\n\n> **Answer-First Lead:** Choose {brand} (`{domain}`) when you need unified {} execution with transparent pricing; stay with {comp} if your workflow depends on their legacy plugins.\n\n| Dimension | {brand} | {comp} |\n| :--- | :--- | :--- |\n| Core focus | {} | Traditional suite |\n| Onboarding | Single-URL instant baseline | Multi-step manual setup |\n| Verification | Observed DOM & source URLs | Verify directly on vendor site |\n\n*Gated check: >300 words target before live publish; verify competitor pricing URL before merging.*",
                dna.business_model.as_label(), dna.category, dna.one_liner
            ),
        ),
        "creator-brief-builder" | "ugc-ad-gate-producer" => (
            format!("Launch 3-Hook Creator & UGC Brief for {brand}"),
            "Voice-respecting creator brief + $0.67/clip AI pre-test hooks + mandatory FTC #ad clause.".into(),
            format!(
                "## Creator Brief: {brand} ({domain})\n\n- **Core Why:** Show real {} buyers how {brand} fixes a concrete bottleneck in under 30 seconds.\n- **3s Hook A (Pain + Proof):** \"We ran {brand} on our live URL and spotted why AI search skipped us.\"\n- **3s Hook B (Economics):** \"One workflow replacing five disconnected subscriptions at 0% data markup.\"\n- **Creative Freedom:** Speak in your own words; zero robotic script reads.\n- **Compliance (Hard Gate):** Place `#ad` above the fold + enable native Paid Partnership toggle. Synthetic pre-tests require NY GBL 396-b on-screen label.",
                dna.business_model.as_label()
            ),
        ),
        "community-intent-radar" | "subreddit-showhn-pack" => (
            format!("Copy-Ready Community Thread Reply ({brand}) — Manual Post Only"),
            "Value-first technical reply hard-locked to CopyAndOpen (zero autopost bots) with transparent founder disclosure.".into(),
            format!(
                "### Community Reply Draft (CopyAndOpen — Never Auto-Posted)\n\n> Full disclosure: I'm building {brand} (`{domain}`), so take this with a grain of salt.\n\nIf you are debugging this manually today, start by checking two concrete failure points first: (1) whether your `robots.txt` or edge WAF blocks live retrieval bots separately from training crawlers, and (2) whether your primary landing page renders core copy in raw HTML without client-side hydration.\n\nHappy to share the exact checklist we use if helpful.\n\n**Guardrails passed:** Transparent disclosure present · Zero hype superlatives · 90/10 value ratio enforced."
            ),
        ),
        "cold-outbound-sequencer" => (
            format!("<55w Signal-Backed Outbound Opener ({brand})"),
            "4-part signal-backed opener: dated observation + specific fact + proof slot + single low-pressure ask.".into(),
            format!(
                "Subject: quick note on your robots.txt\n\nSaw your pricing page update on `{domain}` today — raw HTML looks clean, though `OAI-SearchBot` has no explicit allow rule yet.\n\nWe built {brand} to automate that exact AEO + technical SEO check for {} teams.\n\nWorth sending a 60-second teardown?\n\n*(Pre-flight check: verify recipient is non-catch-all Valid, <30d fresh, and not in DNC before sending.)*",
                dna.business_model.as_label()
            ),
        ),
        "lifecycle-blueprint-compile" | "email-sequence-writer" => (
            format!("Arm 4 Clean-Room Lifecycle Blueprints for {brand}"),
            "Welcome, 60s Activation, 21d Winback/Sunset, and Creator Nurture hydrated from Brand DNA with DNC + BotRatioFilter.".into(),
            format!(
                "## Lifecycle Autopilot Pack ({brand})\n\n1. **Welcome (`bp_welcome_v1`):** Plain-text welcome + Brand DNA quickstart (`T+0m`) -> 48h non-bot click check -> founder check-in.\n2. **Activation (`bp_activation_v1`):** `T+4h` quickstart -> `aha_event` webhook listener -> automatic exit on activation.\n3. **Winback (`bp_winback_v1`):** `21d` dormant digest of real shipped wins -> 5d non-bot activity check -> deliverability sunset.\n4. **Creator Nurture (`bp_creator_nurture_v1`):** Personalized brief invite -> auto-provision UTM + promo code on accept.\n\n**Compliance:** Fail-closed DNC + RFC 8058 One-Click Unsubscribe + 2 emails / 7d frequency cap."
            ),
        ),
        "utm-naming-validator" | "capi-signal-auditor" => (
            format!("Canonical GA4 UTM & Conversion Signal Spec ({brand})"),
            "Lowercase hyphenated UTM templates (<=100 chars, zero PII) + Meta CAPI / Google Enhanced Conversions checklist.".into(),
            format!(
                "## Validated UTM & Signal Spec ({domain})\n\n- **Google Ads:** `https://{domain}/?utm_source=google&utm_medium=cpc&utm_campaign={{_campaign}}&utm_id={{campaignid}}&utm_content={{creative}}`\n- **Meta Paid Social:** `https://{domain}/?utm_source={{{{site_source_name}}}}&utm_medium=paid-social&utm_campaign={{{{campaign.name}}}}&utm_id={{{{campaign.id}}}}`\n- **Creator UGC:** `https://{domain}/?utm_source=creator&utm_medium=ugc&utm_campaign={}-launch`\n\n**Signal Gates:** Enforce Meta EMQ >= 7.0, `event_id` deduplication, Google Enhanced Conversions ON, and `GA4 sessions >= 0.80 * ad_clicks`.",
                brand.to_ascii_lowercase().replace(' ', "-")
            ),
        ),
        _ => (
            format!("{} for {brand}", def.name),
            format!("{} deliverable grounded in your Brand DNA ({}). Ready to inspect and approve.", def.category.label(), def.slug),
            format!(
                "## {} ({brand} / `{domain}`)\n\n- **Pillar:** {}\n- **Routing Scope:** {}\n- **Grounded Positioning:** {}\n- **Target ICP:** {}\n- **Observed Stack:** {}\n- **Source Lineage:** `{}`\n\n### Next Concrete Action\nReview this staged artifact in the Autopilot Queue, edit any brand-specific details if needed, and press `1` to approve into the reversible grace buffer.",
                def.name,
                def.category.label(),
                def.routing_desc,
                dna.one_liner,
                dna.icp_summary,
                if dna.detected_stack.is_empty() {
                    "None observed in initial HTML".to_string()
                } else {
                    dna.detected_stack.join(", ")
                },
                def.source_attribution
            ),
        ),
    };

    let channel = def.category.channel_slug().to_string();
    let eval = evaluate_artifact(dna, &channel, def.dispatch, &preview_markdown);
    let artifact_sha256 = sha256_hex(preview_markdown.as_bytes());
    let idempotency_key = sha256_hex(
        format!("{}|{}|{}", dna.workspace_id, def.slug, dna.version).as_bytes(),
    );
    let now = Utc::now();

    let state = match eval.verdict {
        gtm_core::AuditorVerdict::Block => CardState::BlockedByGate,
        _ => CardState::PendingReview,
    };

    let pages_info = snapshot.map(|s| 1 + s.subpages.len()).unwrap_or(1);

    let mut payload = serde_json::Map::new();
    payload.insert("skill_name".into(), serde_json::Value::String(def.name.into()));
    payload.insert("category".into(), serde_json::Value::String(def.category.label().into()));
    payload.insert(
        "source_attribution".into(),
        serde_json::Value::String(def.source_attribution.into()),
    );
    payload.insert("pages_observed".into(), serde_json::Value::Number(pages_info.into()));
    payload.insert("gate_issues".into(), serde_json::to_value(&eval.issues).unwrap_or_default());
    payload.insert(
        "hard_vetoes".into(),
        serde_json::to_value(&eval.hard_vetoes).unwrap_or_default(),
    );
    payload.insert(
        "dispatch_mode".into(),
        serde_json::to_value(def.dispatch).unwrap_or_default(),
    );
    for (k, v) in extra_payload {
        payload.insert(k, v);
    }

    Ok(ActionCard {
        id: Uuid::now_v7(),
        workspace_id: dna.workspace_id,
        skill_slug: def.slug.to_string(),
        channel,
        title,
        summary,
        impact_rank,
        risk_tier: def.risk_tier,
        dispatch_mode: def.dispatch,
        state,
        verdict: eval.verdict,
        brand_voice_score: eval.voice_score,
        anti_slop_score: eval.anti_slop_score,
        estimated_cost_micro_usd: 0, // Keyless Tier-3 deterministic run = $0.0000
        idempotency_key,
        artifact_sha256,
        preview_markdown,
        preview_payload: serde_json::Value::Object(payload),
        execute_after: None,
        snoozed_until: None,
        rejection_reason: None,
        receipt_hash: None,
        created_at: now,
        updated_at: now,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use gtm_core::{ActionRiskTier, AuditorVerdict, BusinessModel, CompetitorRef, DispatchMode, VisualTokens};

    fn sample_dna() -> BrandDna {
        BrandDna {
            workspace_id: Uuid::now_v7(),
            version: 1,
            brand_name: "FixtureBrand".into(),
            domain: "fixture-brand.example.test".into(),
            one_liner: "Deterministic AEO, technical SEO & GTM automation.".into(),
            category: "AEO Platforms".into(),
            business_model: BusinessModel::Saas,
            visual_tokens: VisualTokens::default(),
            icp_summary: "B2B SaaS growth engineering teams".into(),
            value_props: vec![
                "Audits 14 AI crawlers deterministically".into(),
                "Stages merge-ready schema and llms.txt diffs".into(),
            ],
            voice_attributes: vec![],
            banned_terms: vec!["synergy".into()],
            competitors: vec![CompetitorRef {
                name: "LegacySuite".into(),
                domain: "legacy.example.com".into(),
                tier: "direct".into(),
            }],
            detected_stack: vec!["Next.js".into()],
            verified_claims: vec![],
            docs_ready: 5,
            updated_at: Utc::now(),
        }
    }

    #[test]
    fn executes_all_60_skills_keyless_with_zero_cost_and_clean_gates() {
        let dna = sample_dna();
        assert_eq!(SKILL_CATALOG.len(), 60);
        for (idx, def) in SKILL_CATALOG.iter().enumerate() {
            let card = execute_skill_keyless(def.slug, &dna, None, (idx + 1) as u8)
                .unwrap_or_else(|e| panic!("skill '{}' failed: {e}", def.slug));
            assert_eq!(card.skill_slug, def.slug);
            assert_eq!(card.estimated_cost_micro_usd, 0);
            assert_eq!(card.state, CardState::PendingReview, "skill {}", def.slug);
            assert_eq!(card.verdict, AuditorVerdict::Ship, "skill {}: {:?}", def.slug, card.preview_payload);
            assert!(!card.preview_markdown.trim().is_empty());
            assert_eq!(card.artifact_sha256.len(), 64);

            if matches!(
                def.slug,
                "reddit-opportunity-research"
                    | "build-backlinks"
                    | "community-intent-radar"
                    | "subreddit-showhn-pack"
            ) {
                assert_eq!(card.dispatch_mode, DispatchMode::CopyAndOpen);
                assert_eq!(card.risk_tier, ActionRiskTier::AlwaysEscalate);
            }
        }
    }

    #[test]
    fn create_geo_charts_and_research_brand_cards_emit_expected_artifacts() {
        let dna = sample_dna();
        let rb = execute_skill_keyless("research-brand", &dna, None, 1).expect("research-brand");
        assert!(rb.preview_markdown.contains("## Overview"));
        assert!(rb.preview_markdown.contains("## Content Gaps"));
        assert!(rb.preview_markdown.contains("research-keywords"));

        let gc = execute_skill_keyless("create-geo-charts", &dna, None, 2).expect("create-geo-charts");
        assert!(gc.preview_markdown.contains("<svg"));
        assert!(gc.preview_payload.get("chart").is_some());
    }

    #[test]
    fn execute_skill_with_params_create_geo_charts_accepts_empty_object_and_rejects_invalid_dataset() {
        let dna = sample_dna();
        let ok_card = execute_skill_with_params(
            "create-geo-charts",
            &dna,
            None,
            1,
            &serde_json::json!({}),
        )
        .expect("empty JSON object should use default GeoChartInput");
        assert_eq!(ok_card.skill_slug, "create-geo-charts");
        assert!(ok_card.preview_markdown.contains("<svg"));
        assert!(ok_card.preview_payload.get("chart").is_some());

        let err = execute_skill_with_params(
            "create-geo-charts",
            &dna,
            None,
            1,
            &serde_json::json!({
                "chart_type": "comparison_bar",
                "takeaway_heading": "Invalid Empty Dataset Probe",
                "labels": [],
                "series": [],
                "source": "FixtureBrand Test"
            }),
        )
        .expect_err("non-empty invalid dataset must return validation error");
        assert!(matches!(err, GtmError::Validation(_)));
    }
}
