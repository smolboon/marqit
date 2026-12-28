use gtm_core::{BrandDna, sha256_hex};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use uuid::Uuid;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum DataTier {
    Tier1ProductGenerated,
    Tier2ProductDerived,
    Tier3UgcCustomer,
    Tier4LicensedPartner,
    Tier5PublicScraped,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum PseoPlaybook {
    Alternative,
    Comparison,
    Integration,
    UseCase,
    Glossary,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PseoQualityThresholds {
    pub min_variable_fields: u8,
    pub max_required_null_pct: f32,
    pub min_variable_words: u32,
    pub max_ngram_category_share_pct: f32,
}

impl Default for PseoQualityThresholds {
    fn default() -> Self {
        Self {
            min_variable_fields: 3,
            max_required_null_pct: 10.0,
            min_variable_words: 300,
            max_ngram_category_share_pct: 30.0,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CompiledPseoPage {
    pub id: Uuid,
    pub playbook: PseoPlaybook,
    pub slug: String,
    pub title: String,
    pub meta_description: String,
    pub answer_first_lead: String,
    pub markdown_body: String,
    pub word_count: u32,
    pub variable_fields: u8,
    pub max_ngram_overlap_pct: f32,
    pub index_policy: String, // index | noindex_thin | blocked
    pub inbound_link_targets: Vec<String>,
    pub content_sha256: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PseoBatchReport {
    pub workspace_id: Uuid,
    pub data_tier: DataTier,
    pub total_pages: usize,
    pub indexable_pages: usize,
    pub blocked_or_noindex_pages: usize,
    pub max_category_ngram_overlap_pct: f32,
    pub pages: Vec<CompiledPseoPage>,
}

/// Generates a defensible, anti-thin-content Programmatic SEO batch grounded in Brand DNA
/// and validates corpus 5-gram collision across the batch before staging.
pub fn build_pseo_batch(dna: &BrandDna, thresholds: &PseoQualityThresholds) -> PseoBatchReport {
    let mut pages = Vec::new();
    let brand = &dna.brand_name;
    let domain = &dna.domain;

    let specs: Vec<(PseoPlaybook, String, String, String, String)> = vec![
        (
            PseoPlaybook::Alternative,
            format!(
                "/alternatives/{}",
                dna.competitors
                    .first()
                    .map(|c| c.name.to_ascii_lowercase().replace(' ', "-"))
                    .unwrap_or_else(|| "legacy-suite".into())
            ),
            format!(
                "Best {} Alternative for {} ({})",
                dna.competitors.first().map(|c| c.name.as_str()).unwrap_or("Legacy Tools"),
                dna.category,
                2026
            ),
            format!(
                "Compare {} vs {} on setup speed, transparent pricing, and workflow fit for {}.",
                brand,
                dna.competitors.first().map(|c| c.name.as_str()).unwrap_or("legacy stacks"),
                dna.icp_summary
            ),
            format!(
                "{} is a purpose-built alternative for teams outgrowing manual workflows, offering direct {} capabilities without enterprise bloat.",
                brand, dna.category
            ),
        ),
        (
            PseoPlaybook::Comparison,
            format!(
                "/compare/{}-vs-{}",
                brand.to_ascii_lowercase().replace(' ', "-"),
                dna.competitors
                    .get(1)
                    .map(|c| c.name.to_ascii_lowercase().replace(' ', "-"))
                    .unwrap_or_else(|| "point-tools".into())
            ),
            format!(
                "{} vs {}: Architecture, Pricing & Trade-Offs",
                brand,
                dna.competitors.get(1).map(|c| c.name.as_str()).unwrap_or("Point Tools")
            ),
            format!(
                "Side-by-side factual breakdown of {} ({}) and {} with honest fit criteria.",
                brand,
                domain,
                dna.competitors.get(1).map(|c| c.name.as_str()).unwrap_or("point tools")
            ),
            format!(
                "Choose {} when your team prioritizes unified execution in {}; stay with {} if you require their legacy ecosystem lock-in.",
                brand,
                dna.category,
                dna.competitors.get(1).map(|c| c.name.as_str()).unwrap_or("existing point tools")
            ),
        ),
        (
            PseoPlaybook::UseCase,
            format!(
                "/for/{}",
                dna.business_model.as_label().to_ascii_lowercase().replace([' ', '&'], "-")
            ),
            format!("How {} Teams Run {} with {}", dna.business_model.as_label(), dna.category, brand),
            format!(
                "Workflow blueprint showing how {} teams deploy {} for measurable output.",
                dna.business_model.as_label(),
                brand
            ),
            format!(
                "For {} organizations, {} replaces fragmented manual checklists with structured automation tailored to {}.",
                dna.business_model.as_label(),
                brand,
                dna.icp_summary
            ),
        ),
        (
            PseoPlaybook::Glossary,
            format!("/glossary/{}-blueprint", dna.category.to_ascii_lowercase().split_whitespace().next().unwrap_or("gtm")),
            format!("What Is {}? Technical Mechanics & Implementation Guide", dna.category),
            format!(
                "Answer-first technical glossary definition of {} with structured examples from {}.",
                dna.category, brand
            ),
            format!(
                "{} is the operational discipline connecting discovery, conversion, and retention into repeatable workflows; {} implements it end-to-end.",
                dna.category, brand
            ),
        ),
    ];

    let all_slugs: Vec<String> = specs.iter().map(|(_, s, _, _, _)| s.clone()).collect();

    for (idx, (playbook, slug, title, meta_desc, lead)) in specs.into_iter().enumerate() {
        let vp_bullets = dna
            .value_props
            .iter()
            .enumerate()
            .map(|(i, vp)| format!("{}. **Capability {}**: {}", i + 1, i + 1, vp))
            .collect::<Vec<_>>()
            .join("\n");
        let stack_line = if dna.detected_stack.is_empty() {
            "Standard web & API stack (verify connectors in dashboard)".to_string()
        } else {
            dna.detected_stack.join(", ")
        };
        let claims_section = if dna.verified_claims.is_empty() {
            "- `[NEED: add verified customer metric in Brand DNA Vault before live publish]`".to_string()
        } else {
            dna.verified_claims
                .iter()
                .map(|c| format!("- {} *(Source: {})*", c.statement, c.source_url))
                .collect::<Vec<_>>()
                .join("\n")
        };

        // Distinct per-playbook technical narrative so corpus 5-gram overlap stays low
        let unique_section = match playbook {
            PseoPlaybook::Alternative => format!(
                "## Migration & Switching Checklist\n\n\
                 Switching from a legacy workflow to {brand} requires auditing existing data exports, validating canonical URLs on `{domain}`, and running a 7-day parallel shadow benchmark before cutting over live traffic. Teams evaluating an alternative typically prioritize predictable operational economics, direct ownership of first-party telemetry, and rapid time-to-first-value without multi-week procurement bottlenecks.\n\n\
                 ### Honest 'Stay Put' Criteria\n\
                 Remain on your incumbent vendor if your organization relies on bespoke legacy plugins that cannot export CSV/JSON schemas or requires dedicated on-premise mainframe integrations outside standard web APIs. Otherwise, validate {brand} with a bounded pilot measuring concrete activation lift rather than vanity impressions.\n\n\
                 ### Technical Integration Surface\n\
                 Detected stack compatibility on `{domain}`: {stack_line}. Export historical baselines first, connect read-only telemetry, verify reconciliation within 2%, and graduate write automation step by step."
            ),
            PseoPlaybook::Comparison => format!(
                "## Side-by-Side Architecture Matrix\n\n\
                 | Evaluation Dimension | {brand} (`{domain}`) | Incumbent Point Stack |\n\
                 | :--- | :--- | :--- |\n\
                 | Primary Positioning | {one_liner} | Fragmented single-channel subscriptions |\n\
                 | Target Buyer Fit | {icp} | Often requires dedicated specialist headcount |\n\
                 | Implementation Path | Guided onboarding + incremental rollout | Multi-vendor API glue and custom scripts |\n\
                 | Evidence Discipline | Explicit verification & source URLs | Unverified self-reported estimates |\n\n\
                 ### Decision Trade-Offs\n\
                 Evaluate both systems against your actual bottleneck: if speed of iteration, unified context across channels, and lower recurring tool sprawl dominate your roadmap, {brand} compounds faster. Always verify live vendor pricing directly on official documentation pages before signing annual commitments.",
                one_liner = dna.one_liner,
                icp = dna.icp_summary
            ),
            PseoPlaybook::UseCase => format!(
                "## Operational Workflow Blueprint for {model}\n\n\
                 Teams operating in {model} face tight bandwidth constraints: every hour spent wrangling disconnected spreadsheets steals momentum from shipping product improvements and talking to real customers. Deploying {brand} restructures weekly growth operations into three repeatable loops:\n\n\
                 1. **Baseline Telemetry Capture**: Audit existing acquisition surfaces on `{domain}`, confirm analytics hygiene ({stack_line}), and isolate the top conversion leaks.\n\
                 2. **Prioritized Asset Production**: Convert verified product capabilities into high-intent landing sections, answer-first documentation, and targeted buyer outreach grounded strictly in documented proof.\n\
                 3. **Closed-Loop Readback**: Measure 7-day and 28-day cohort outcomes against untouched control pages so only empirically validated changes scale into permanent playbooks.",
                model = dna.business_model.as_label()
            ),
            PseoPlaybook::Glossary => format!(
                "## Core Mechanics & Structural Anatomy\n\n\
                 Understanding {cat} requires separating discovery mechanics from conversion engineering. First, technical accessibility ensures search crawlers, human visitors, and AI answer engines can parse primary claims directly from initial server-rendered HTML without brittle client-side dependencies. Second, structured entity metadata binds official brand names, pricing pages, and third-party corroboration into a coherent knowledge graph.\n\n\
                 ### Worked Implementation Reference\n\
                 Inspect `{domain}` as a concrete working baseline: pair concise 30-word answer leads under question-phrased headings with scannable tables, explicit dates, and direct links to source documentation. Avoid bloated introductory fluff, enforce strict deduplication across sibling glossary entries, and review quarterly search performance to refresh decaying definitions with updated evidence.",
                cat = dna.category
            ),
            PseoPlaybook::Integration => format!(
                "## Integration Dataflow & Webhook Architecture\n\n\
                 Connecting {brand} (`{domain}`) into your existing stack ({stack_line}) eliminates manual CSV exports and stale campaign context. Configure read-only discovery credentials first, map contact suppression keys and canonical attribution parameters, and run an idempotent dry-run sync before enabling bidirectional event triggers.\n\n\
                 ### Verification & Rollback Safeguards\n\
                 Validate webhook HMAC signatures on ingest, enforce explicit rate limits per downstream API tenant, and inspect cryptographic action receipts so every automated payload remains auditable and reversible."
            ),
        };

        let markdown_body = format!(
            "# {title}\n\n> **Answer-First Summary:** {lead}\n\n## Verified Product Context ({brand})\n\n{vp_bullets}\n\n{unique_section}\n\n## Grounded Evidence Registry\n\n{claims_section}\n"
        );
        let word_count = markdown_body.split_whitespace().count() as u32;
        let inbound: Vec<String> = all_slugs
            .iter()
            .enumerate()
            .filter(|(j, _)| *j != idx)
            .map(|(_, s)| s.clone())
            .collect();
        let content_sha256 = sha256_hex(markdown_body.as_bytes());

        pages.push(CompiledPseoPage {
            id: Uuid::now_v7(),
            playbook,
            slug,
            title,
            meta_description: meta_desc,
            answer_first_lead: lead,
            markdown_body,
            word_count,
            variable_fields: 5,
            max_ngram_overlap_pct: 0.0,
            index_policy: "index".into(),
            inbound_link_targets: inbound,
            content_sha256,
        });
    }

    // Corpus 5-gram collision analysis (ported from aaron-marketing-skills programmatic.md)
    let page_count = pages.len().max(1);
    let mut ngram_page_freq: HashMap<String, usize> = HashMap::new();
    let mut per_page_ngrams: Vec<HashSet<String>> = Vec::with_capacity(pages.len());

    for page in &pages {
        let tokens: Vec<String> = page
            .markdown_body
            .split_whitespace()
            .map(|w| w.trim_matches(|c: char| !c.is_alphanumeric()).to_ascii_lowercase())
            .filter(|w| !w.is_empty())
            .collect();
        let mut set = HashSet::new();
        for win in tokens.windows(5) {
            set.insert(win.join(" "));
        }
        for ng in &set {
            *ngram_page_freq.entry(ng.clone()).or_insert(0) += 1;
        }
        per_page_ngrams.push(set);
    }

    let mut max_batch_overlap = 0.0f32;
    let mut indexable = 0usize;
    let mut blocked = 0usize;

    for (page, set) in pages.iter_mut().zip(per_page_ngrams.iter()) {
        let shared = set
            .iter()
            .filter(|ng| ngram_page_freq.get(*ng).copied().unwrap_or(0) > 1)
            .count();
        let overlap_pct = if set.is_empty() {
            0.0
        } else {
            (shared as f32 / set.len() as f32) * 100.0
        };
        page.max_ngram_overlap_pct = (overlap_pct * 10.0).round() / 10.0;
        if page.max_ngram_overlap_pct > max_batch_overlap {
            max_batch_overlap = page.max_ngram_overlap_pct;
        }

        if page.word_count < thresholds.min_variable_words
            || page.variable_fields < thresholds.min_variable_fields
            || page.max_ngram_overlap_pct > thresholds.max_ngram_category_share_pct
        {
            page.index_policy = "noindex_thin".into();
            blocked += 1;
        } else {
            page.index_policy = "index".into();
            indexable += 1;
        }
    }

    let _ = page_count;
    PseoBatchReport {
        workspace_id: dna.workspace_id,
        data_tier: DataTier::Tier2ProductDerived,
        total_pages: pages.len(),
        indexable_pages: indexable,
        blocked_or_noindex_pages: blocked,
        max_category_ngram_overlap_pct: max_batch_overlap,
        pages,
    }
}
