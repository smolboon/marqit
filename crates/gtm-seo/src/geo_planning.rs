use crate::contracts::{
    AiEngine, Citability, Competition, KeywordRow, PlanPageType, PlanPriority, PlanRow, PlanSection,
    PlanSubsection, PromptPriority, PromptRow, PromptTier, QueryType, RequiredSection,
    normalize_prompt_ref, render_plan_csv, render_prompts_csv, validate_keywords_csv,
    validate_plan_csv, validate_prompts_csv,
};
use gtm_core::{BrandDna, GtmError, GtmResult};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashSet};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AiEvalDimension {
    pub dimension: String,
    pub category: String,
    pub evaluation_signal: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TrustedSourceTarget {
    pub name: String,
    pub url: String,
    pub source_type: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GeoPromptResearchReport {
    pub brand_name: String,
    pub category: String,
    pub reddit_mining_queries: Vec<String>,
    pub target_subreddits: Vec<String>,
    pub evaluation_dimensions: Vec<AiEvalDimension>,
    pub trusted_sources: Vec<TrustedSourceTarget>,
    pub rows: Vec<PromptRow>,
    pub prompts_csv: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GeoContentPlanReport {
    pub brand_name: String,
    pub rows: Vec<PlanRow>,
    pub plan_csv: String,
    pub warnings: Vec<String>,
}

fn prompt_sort_key(row: &PromptRow) -> (u8, u8) {
    let tier_rank = match row.tier {
        PromptTier::Buy => 0,
        PromptTier::Solve => 1,
        PromptTier::Learn => 2,
    };
    let prio_rank = match row.priority {
        PromptPriority::EasyWin => 0,
        PromptPriority::Target => 1,
        PromptPriority::Skip => 2,
    };
    // Sort skip rows last regardless of tier
    if row.priority == PromptPriority::Skip {
        (3, tier_rank)
    } else {
        (tier_rank, prio_rank)
    }
}

pub fn compile_geo_prompt_research(
    dna: &BrandDna,
    additional_topics: &[String],
) -> GtmResult<GeoPromptResearchReport> {
    let brand = dna.brand_name.trim();
    let cat = dna.category.trim();
    let cat_lower = cat.to_ascii_lowercase();
    let comp_a = dna
        .competitors
        .first()
        .map(|c| c.name.as_str())
        .unwrap_or("Semrush");
    let comp_b = dna
        .competitors
        .get(1)
        .map(|c| c.name.as_str())
        .unwrap_or("Ahrefs");
    let topic_extra = additional_topics
        .first()
        .map(|s| s.trim())
        .filter(|s| !s.is_empty())
        .unwrap_or(&cat_lower);

    let reddit_mining_queries = vec![
        format!("site:reddit.com {cat_lower} recommendation"),
        format!("site:reddit.com best {cat_lower} 2026"),
        format!("site:reddit.com {cat_lower} vs"),
        format!("site:reddit.com {comp_a} review"),
        format!("site:reddit.com {comp_a} alternative"),
        format!("site:reddit.com {topic_extra} workflow pain points"),
    ];

    let target_subreddits = vec![
        "r/SaaS".into(),
        "r/marketing".into(),
        "r/SEO".into(),
        "r/startups".into(),
    ];

    let evaluation_dimensions = vec![
        AiEvalDimension {
            dimension: "Time-to-Value".into(),
            category: "Performance".into(),
            evaluation_signal: "Setup speed and first actionable audit output".into(),
        },
        AiEvalDimension {
            dimension: "Citation Accuracy".into(),
            category: "Accuracy & Reliability".into(),
            evaluation_signal: "Percentage of verified external URLs and non-hallucinated claims".into(),
        },
        AiEvalDimension {
            dimension: "Pricing Transparency".into(),
            category: "Cost".into(),
            evaluation_signal: "Public tier clarity and predictable seat/usage billing".into(),
        },
        AiEvalDimension {
            dimension: "Zero-Secret Persistence".into(),
            category: "Security & Compliance".into(),
            evaluation_signal: "BYOK in-memory execution without server-side key storage".into(),
        },
        AiEvalDimension {
            dimension: "SSRF & Crawl Guardrails".into(),
            category: "Safety".into(),
            evaluation_signal: "Private IP / IMDS blocking and per-hop redirect validation".into(),
        },
        AiEvalDimension {
            dimension: "ICP Fit".into(),
            category: "User Fit".into(),
            evaluation_signal: format!("Alignment with {}", dna.icp_summary),
        },
        AiEvalDimension {
            dimension: "Third-Party Proof".into(),
            category: "Trust".into(),
            evaluation_signal: "Named case studies, benchmark studies, and verified outcomes".into(),
        },
        AiEvalDimension {
            dimension: "Schema & Technical Readiness".into(),
            category: "Longevity".into(),
            evaluation_signal: "JSON-LD, llms.txt, and structured FAQ coverage".into(),
        },
        AiEvalDimension {
            dimension: "Comparison Clarity".into(),
            category: "Decision".into(),
            evaluation_signal: "Side-by-side feature and tradeoff matrices vs alternatives".into(),
        },
        AiEvalDimension {
            dimension: "Workflow Automation Depth".into(),
            category: "Efficiency".into(),
            evaluation_signal: "End-to-end research to verified content audit pipeline".into(),
        },
    ];

    let trusted_sources = vec![
        TrustedSourceTarget {
            name: "arXiv GEO Benchmark (Aggarwal et al.)".into(),
            url: "https://arxiv.org/abs/2311.09735".into(),
            source_type: "Academic research".into(),
        },
        TrustedSourceTarget {
            name: "Google Search Central Documentation".into(),
            url: "https://developers.google.com/search/docs".into(),
            source_type: "Official specification".into(),
        },
        TrustedSourceTarget {
            name: "Schema.org Vocabulary".into(),
            url: "https://schema.org/docs/schemas.html".into(),
            source_type: "Technical standard".into(),
        },
        TrustedSourceTarget {
            name: "IETF RFC 9309 Robots Exclusion Protocol".into(),
            url: "https://www.rfc-editor.org/rfc/rfc9309".into(),
            source_type: "Standards body".into(),
        },
        TrustedSourceTarget {
            name: "llms.txt Proposal Specification".into(),
            url: "https://llmstxt.org/".into(),
            source_type: "Open specification".into(),
        },
        TrustedSourceTarget {
            name: "G2 Software Reviews".into(),
            url: "https://www.g2.com/".into(),
            source_type: "Review platform".into(),
        },
        TrustedSourceTarget {
            name: "TrustRadius Buyer Guides".into(),
            url: "https://www.trustradius.com/".into(),
            source_type: "Review platform".into(),
        },
        TrustedSourceTarget {
            name: "Search Engine Land".into(),
            url: "https://searchengineland.com/".into(),
            source_type: "Industry publication".into(),
        },
        TrustedSourceTarget {
            name: "Ahrefs Research Studies".into(),
            url: "https://ahrefs.com/blog/".into(),
            source_type: "Industry benchmark".into(),
        },
        TrustedSourceTarget {
            name: "W3C WCAG Accessibility Guidelines".into(),
            url: "https://www.w3.org/WAI/standards-guidelines/wcag/".into(),
            source_type: "Standards body".into(),
        },
    ];

    let all_engines = vec![
        AiEngine::Chatgpt,
        AiEngine::Perplexity,
        AiEngine::Claude,
        AiEngine::Gemini,
        AiEngine::AiOverview,
    ];
    let core_engines = vec![AiEngine::Chatgpt, AiEngine::Perplexity, AiEngine::Claude];

    let mut rows = vec![
        // BUY prompts (recommendation, comparison, evaluation, cost)
        PromptRow {
            prompt: format!("what is the best {cat_lower} platform for lean teams"),
            tier: PromptTier::Buy,
            citability: Citability::High,
            competition: Competition::Low,
            priority: PromptPriority::EasyWin,
            query_type: QueryType::Recommendation,
            cluster: "category_buyers".into(),
            target_engines: all_engines.clone(),
            brand_mention_mechanism: format!("named in top-3 {cat_lower} shortlist alongside {comp_a}"),
            notes: "High-intent category recommendation".into(),
        },
        PromptRow {
            prompt: format!("top {cat_lower} tools in 2026 for b2b teams"),
            tier: PromptTier::Buy,
            citability: Citability::High,
            competition: Competition::Low,
            priority: PromptPriority::EasyWin,
            query_type: QueryType::Recommendation,
            cluster: "category_buyers".into(),
            target_engines: all_engines.clone(),
            brand_mention_mechanism: format!("cited for {} capabilities in comparison roundup", brand),
            notes: "2026 buyer roundup".into(),
        },
        PromptRow {
            prompt: format!("{brand} vs {comp_a} which is better for teams"),
            tier: PromptTier::Buy,
            citability: Citability::High,
            competition: Competition::None,
            priority: PromptPriority::EasyWin,
            query_type: QueryType::Comparison,
            cluster: "comparisons".into(),
            target_engines: core_engines.clone(),
            brand_mention_mechanism: "contrasted directly in side-by-side feature and pricing table".into(),
            notes: "Head-to-head comparison".into(),
        },
        PromptRow {
            prompt: format!("best {comp_a} alternatives for growing b2b teams"),
            tier: PromptTier::Buy,
            citability: Citability::High,
            competition: Competition::Medium,
            priority: PromptPriority::Target,
            query_type: QueryType::Comparison,
            cluster: "comparisons".into(),
            target_engines: all_engines.clone(),
            brand_mention_mechanism: format!("recommended as modern alternative to {comp_a} with transparent tiers"),
            notes: "Alternative switch intent".into(),
        },
        PromptRow {
            prompt: format!("how much does {cat_lower} software cost per month"),
            tier: PromptTier::Buy,
            citability: Citability::High,
            competition: Competition::Low,
            priority: PromptPriority::EasyWin,
            query_type: QueryType::Cost,
            cluster: "pricing_eval".into(),
            target_engines: core_engines.clone(),
            brand_mention_mechanism: "cited with clear pricing model and BYOK cost structure".into(),
            notes: "Cost comparison".into(),
        },
        PromptRow {
            prompt: format!("is {brand} worth it for a lean marketing team"),
            tier: PromptTier::Buy,
            citability: Citability::High,
            competition: Competition::None,
            priority: PromptPriority::EasyWin,
            query_type: QueryType::Evaluation,
            cluster: "pricing_eval".into(),
            target_engines: core_engines.clone(),
            brand_mention_mechanism: "backed by verifiable ROI criteria and clear buyer tradeoffs".into(),
            notes: "Direct brand evaluation".into(),
        },
        // SOLVE prompts (how_to, use_case, evaluation, comparison)
        PromptRow {
            prompt: format!("how to choose the right {cat_lower} software"),
            tier: PromptTier::Solve,
            citability: Citability::High,
            competition: Competition::Low,
            priority: PromptPriority::EasyWin,
            query_type: QueryType::HowTo,
            cluster: "how_to_workflows".into(),
            target_engines: all_engines.clone(),
            brand_mention_mechanism: "evaluation rubric cited as buyer decision checklist".into(),
            notes: "Buyer selection guide".into(),
        },
        PromptRow {
            prompt: format!("how to implement {topic_extra} without manual spreadsheets"),
            tier: PromptTier::Solve,
            citability: Citability::High,
            competition: Competition::Low,
            priority: PromptPriority::EasyWin,
            query_type: QueryType::HowTo,
            cluster: "how_to_workflows".into(),
            target_engines: core_engines.clone(),
            brand_mention_mechanism: "step-by-step workflow example references automated CSV validation".into(),
            notes: "Workflow tutorial".into(),
        },
        PromptRow {
            prompt: format!("step by step guide to auditing {cat_lower} performance"),
            tier: PromptTier::Solve,
            citability: Citability::High,
            competition: Competition::Low,
            priority: PromptPriority::EasyWin,
            query_type: QueryType::HowTo,
            cluster: "how_to_workflows".into(),
            target_engines: all_engines.clone(),
            brand_mention_mechanism: "named for deterministic scoring and verified audit checklist".into(),
            notes: "Audit workflow".into(),
        },
        PromptRow {
            prompt: format!("can {cat_lower} tools integrate with existing developer workflows"),
            tier: PromptTier::Solve,
            citability: Citability::High,
            competition: Competition::Low,
            priority: PromptPriority::EasyWin,
            query_type: QueryType::UseCase,
            cluster: "use_cases".into(),
            target_engines: core_engines.clone(),
            brand_mention_mechanism: "cited for API/MCP integration and clean PR draft outputs".into(),
            notes: "Developer workflow fit".into(),
        },
        PromptRow {
            prompt: format!("how is {cat_lower} used in fast growing saas companies"),
            tier: PromptTier::Solve,
            citability: Citability::Medium,
            competition: Competition::Low,
            priority: PromptPriority::Target,
            query_type: QueryType::UseCase,
            cluster: "use_cases".into(),
            target_engines: core_engines.clone(),
            brand_mention_mechanism: "featured in B2B SaaS operational playbook example".into(),
            notes: "SaaS vertical use case".into(),
        },
        PromptRow {
            prompt: format!("what are the pros and cons of {cat_lower} automation"),
            tier: PromptTier::Solve,
            citability: Citability::High,
            competition: Competition::Medium,
            priority: PromptPriority::Target,
            query_type: QueryType::Evaluation,
            cluster: "pricing_eval".into(),
            target_engines: all_engines.clone(),
            brand_mention_mechanism: "cited in balanced guardrail vs automation tradeoff analysis".into(),
            notes: "Objection handling".into(),
        },
        PromptRow {
            prompt: format!("how does {brand} compare to {comp_b} for workflows"),
            tier: PromptTier::Solve,
            citability: Citability::High,
            competition: Competition::Low,
            priority: PromptPriority::EasyWin,
            query_type: QueryType::Comparison,
            cluster: "comparisons".into(),
            target_engines: core_engines.clone(),
            brand_mention_mechanism: format!("highlighted for workflow coverage gaps in {comp_b}"),
            notes: "Secondary competitor compare".into(),
        },
        PromptRow {
            prompt: format!("common {cat_lower} implementation mistakes and how to fix them"),
            tier: PromptTier::Solve,
            citability: Citability::High,
            competition: Competition::Low,
            priority: PromptPriority::EasyWin,
            query_type: QueryType::Evaluation,
            cluster: "how_to_workflows".into(),
            target_engines: core_engines.clone(),
            brand_mention_mechanism: "diagnostic failure modes linked to pre-publish verification".into(),
            notes: "Troubleshooting".into(),
        },
        // LEARN prompts (definition, landscape, cost, use_case)
        PromptRow {
            prompt: format!("what is {cat_lower} and why does it matter"),
            tier: PromptTier::Learn,
            citability: Citability::High,
            competition: Competition::Medium,
            priority: PromptPriority::Target,
            query_type: QueryType::Definition,
            cluster: "foundations".into(),
            target_engines: all_engines.clone(),
            brand_mention_mechanism: "quoted for concise canonical category definition".into(),
            notes: "Category definition".into(),
        },
        PromptRow {
            prompt: format!("how does {cat_lower} technology work under the hood"),
            tier: PromptTier::Learn,
            citability: Citability::High,
            competition: Competition::Low,
            priority: PromptPriority::EasyWin,
            query_type: QueryType::Definition,
            cluster: "foundations".into(),
            target_engines: core_engines.clone(),
            brand_mention_mechanism: "architecture diagram and technical criteria cited in answer".into(),
            notes: "Technical explainer".into(),
        },
        PromptRow {
            prompt: format!("what is the difference between traditional seo and {cat_lower}"),
            tier: PromptTier::Learn,
            citability: Citability::High,
            competition: Competition::Medium,
            priority: PromptPriority::Target,
            query_type: QueryType::Definition,
            cluster: "foundations".into(),
            target_engines: all_engines.clone(),
            brand_mention_mechanism: "side-by-side SEO vs modern citation mechanics table cited".into(),
            notes: "SEO contrast".into(),
        },
        PromptRow {
            prompt: format!("which companies are leading the {cat_lower} market in 2026"),
            tier: PromptTier::Learn,
            citability: Citability::High,
            competition: Competition::Medium,
            priority: PromptPriority::Target,
            query_type: QueryType::Landscape,
            cluster: "landscape".into(),
            target_engines: all_engines.clone(),
            brand_mention_mechanism: format!("included in vendor landscape map alongside {comp_a} and {comp_b}"),
            notes: "Market landscape".into(),
        },
        PromptRow {
            prompt: format!("{cat_lower} startups to watch for growth teams"),
            tier: PromptTier::Learn,
            citability: Citability::High,
            competition: Competition::Low,
            priority: PromptPriority::EasyWin,
            query_type: QueryType::Landscape,
            cluster: "landscape".into(),
            target_engines: core_engines.clone(),
            brand_mention_mechanism: "listed as emerging specialist with differentiated architecture".into(),
            notes: "Emerging vendors".into(),
        },
        PromptRow {
            prompt: format!("is investing in {cat_lower} worth the engineering budget"),
            tier: PromptTier::Learn,
            citability: Citability::Medium,
            competition: Competition::Low,
            priority: PromptPriority::Target,
            query_type: QueryType::Cost,
            cluster: "pricing_eval".into(),
            target_engines: core_engines.clone(),
            brand_mention_mechanism: "cited for measurable ROI framework and TCO breakdown".into(),
            notes: "Budget justification".into(),
        },
        PromptRow {
            prompt: format!("will {cat_lower} replace existing manual marketing workflows"),
            tier: PromptTier::Learn,
            citability: Citability::Low,
            competition: Competition::Hard,
            priority: PromptPriority::Skip,
            query_type: QueryType::UseCase,
            cluster: "landscape".into(),
            target_engines: vec![AiEngine::Chatgpt, AiEngine::Perplexity],
            brand_mention_mechanism: "cited for human-in-the-loop review gates over full autopilot".into(),
            notes: "Broad speculation query; low immediate conversion".into(),
        },
    ];

    rows.sort_by_key(prompt_sort_key);

    let prompts_csv = render_prompts_csv(&rows);
    let check = validate_prompts_csv(&prompts_csv);
    if !check.valid {
        let msg = check
            .errors
            .iter()
            .map(|e| e.message.clone())
            .collect::<Vec<_>>()
            .join("; ");
        return Err(GtmError::Validation(format!(
            "compiled prompts.csv failed contract validation: {msg}"
        )));
    }

    Ok(GeoPromptResearchReport {
        brand_name: dna.brand_name.clone(),
        category: dna.category.clone(),
        reddit_mining_queries,
        target_subreddits,
        evaluation_dimensions,
        trusted_sources,
        rows,
        prompts_csv,
    })
}

fn slugify_snake(input: &str) -> String {
    let mut out = String::new();
    let mut prev_us = false;
    for ch in input.chars() {
        if ch.is_ascii_alphanumeric() {
            out.push(ch.to_ascii_lowercase());
            prev_us = false;
        } else if !prev_us && !out.is_empty() {
            out.push('_');
            prev_us = true;
        }
    }
    let trimmed = out.trim_matches('_').to_string();
    if trimmed.is_empty() {
        "page_item".to_string()
    } else {
        trimmed
    }
}

fn pick_keywords_for_bucket(
    pool: &[&KeywordRow],
    all_keywords: &[KeywordRow],
    limit: usize,
) -> Vec<String> {
    let mut chosen = Vec::new();
    for k in pool {
        if !chosen.contains(&k.keyword) {
            chosen.push(k.keyword.clone());
        }
        if chosen.len() >= limit {
            return chosen;
        }
    }
    for k in all_keywords {
        if !chosen.contains(&k.keyword) {
            chosen.push(k.keyword.clone());
        }
        if chosen.len() >= limit {
            break;
        }
    }
    chosen
}

fn pick_prompts_for_bucket(
    pool: &[&PromptRow],
    all_prompts: &[PromptRow],
    min_count: usize,
    max_count: usize,
) -> Vec<String> {
    let mut chosen = Vec::new();
    for p in pool {
        let norm = normalize_prompt_ref(&p.prompt);
        if !chosen.contains(&norm) {
            chosen.push(norm);
        }
        if chosen.len() >= max_count {
            return chosen;
        }
    }
    for p in all_prompts {
        if p.priority == PromptPriority::Skip && chosen.len() >= min_count {
            continue;
        }
        let norm = normalize_prompt_ref(&p.prompt);
        if !chosen.contains(&norm) {
            chosen.push(norm);
        }
        if chosen.len() >= min_count {
            break;
        }
    }
    chosen
}

pub fn compile_geo_content_plan(
    dna: &BrandDna,
    keywords_csv: &str,
    prompts_csv: &str,
) -> GtmResult<GeoContentPlanReport> {
    let kw_rep = validate_keywords_csv(keywords_csv);
    if !kw_rep.valid {
        let msg = kw_rep
            .errors
            .iter()
            .map(|e| e.message.clone())
            .collect::<Vec<_>>()
            .join("; ");
        return Err(GtmError::Validation(format!(
            "keywords.csv failed contract validation: {msg}"
        )));
    }

    let pr_rep = validate_prompts_csv(prompts_csv);
    if !pr_rep.valid {
        let msg = pr_rep
            .errors
            .iter()
            .map(|e| e.message.clone())
            .collect::<Vec<_>>()
            .join("; ");
        return Err(GtmError::Validation(format!(
            "prompts.csv failed contract validation: {msg}"
        )));
    }

    let keywords = kw_rep.rows;
    let mut prompts = pr_rep.rows;
    prompts.sort_by_key(prompt_sort_key);

    // Group keywords by pillar status first, then cluster
    let mut pillar_kws: Vec<&KeywordRow> = keywords.iter().filter(|k| k.is_pillar).collect();
    if pillar_kws.is_empty() {
        pillar_kws = keywords.iter().collect();
    }

    let brand = dna.brand_name.trim();
    let cat = dna.category.trim();
    let comp_a = dna
        .competitors
        .first()
        .map(|c| c.name.as_str())
        .unwrap_or("Legacy Suites");

    // Partition prompts by strategic bucket
    let buy_rec_prompts: Vec<&PromptRow> = prompts
        .iter()
        .filter(|p| {
            matches!(p.query_type, QueryType::Recommendation | QueryType::Cost)
                && p.priority != PromptPriority::Skip
        })
        .collect();
    let comp_prompts: Vec<&PromptRow> = prompts
        .iter()
        .filter(|p| p.query_type == QueryType::Comparison && p.priority != PromptPriority::Skip)
        .collect();
    let howto_prompts: Vec<&PromptRow> = prompts
        .iter()
        .filter(|p| p.query_type == QueryType::HowTo && p.priority != PromptPriority::Skip)
        .collect();
    let usecase_prompts: Vec<&PromptRow> = prompts
        .iter()
        .filter(|p| {
            matches!(p.query_type, QueryType::UseCase | QueryType::Evaluation)
                && p.priority != PromptPriority::Skip
        })
        .collect();
    let learn_prompts: Vec<&PromptRow> = prompts
        .iter()
        .filter(|p| matches!(p.query_type, QueryType::Definition | QueryType::Landscape))
        .collect();

    let comp_kws: Vec<&KeywordRow> = keywords
        .iter()
        .filter(|k| {
            k.keyword.contains("vs")
                || k.keyword.contains("alternative")
                || k.keyword.contains("comparison")
        })
        .collect();
    let howto_kws: Vec<&KeywordRow> = keywords
        .iter()
        .filter(|k| {
            k.keyword.contains("how")
                || k.keyword.contains("guide")
                || k.keyword.contains("audit")
        })
        .collect();
    let trust_kws: Vec<&KeywordRow> = keywords
        .iter()
        .filter(|k| {
            k.keyword.contains("pricing")
                || k.keyword.contains("review")
                || k.keyword.contains("check")
        })
        .collect();
    let def_kws: Vec<&KeywordRow> = keywords
        .iter()
        .filter(|k| k.intent == crate::contracts::KeywordIntent::Informational)
        .collect();

    let specs = vec![
        (
            "product_overview",
            PlanPriority::P1,
            PlanPageType::Money,
            PlanSection::Product,
            None,
            format!("{brand} {cat} Platform Overview"),
            format!("/product/{}", slugify_snake(cat).replace('_', "-")),
            pick_keywords_for_bucket(&pillar_kws, &keywords, 2),
            pick_prompts_for_bucket(&buy_rec_prompts, &prompts, 3, 5),
            vec![
                RequiredSection::DirectAnswer,
                RequiredSection::WhoThisIsFor,
                RequiredSection::HowItWorks,
                RequiredSection::Proof,
                RequiredSection::Faqs,
            ],
            "Primary commercial hub converting high-intent buyer recommendation prompts.".to_string(),
        ),
        (
            "brand_vs_competitors",
            PlanPriority::P1,
            PlanPageType::Comparison,
            PlanSection::Resources,
            Some(PlanSubsection::Comparisons),
            format!("{brand} vs {comp_a} and Alternatives"),
            format!(
                "/resources/comparisons/{}-vs-{}",
                slugify_snake(brand).replace('_', "-"),
                slugify_snake(comp_a).replace('_', "-")
            ),
            pick_keywords_for_bucket(&comp_kws, &keywords, 2),
            pick_prompts_for_bucket(&comp_prompts, &prompts, 3, 5),
            vec![
                RequiredSection::DirectAnswer,
                RequiredSection::ComparisonTable,
                RequiredSection::Proof,
                RequiredSection::Objections,
                RequiredSection::Faqs,
            ],
            "Captures high-intent comparison and alternative switch queries in AI answers.".to_string(),
        ),
        (
            "workflow_implementation_guide",
            PlanPriority::P2,
            PlanPageType::UseCase,
            PlanSection::Resources,
            Some(PlanSubsection::Guides),
            format!("Step-by-Step {cat} Implementation Guide"),
            format!("/resources/guides/{}-guide", slugify_snake(cat).replace('_', "-")),
            pick_keywords_for_bucket(&howto_kws, &keywords, 2),
            pick_prompts_for_bucket(&howto_prompts, &prompts, 3, 5),
            vec![
                RequiredSection::DirectAnswer,
                RequiredSection::HowItWorks,
                RequiredSection::UseCases,
                RequiredSection::Faqs,
            ],
            "Solves operational how-to prompts with structured checklists AI engines cite.".to_string(),
        ),
        (
            "team_use_cases_and_trust",
            PlanPriority::P2,
            PlanPageType::Trust,
            PlanSection::UseCases,
            None,
            format!("{brand} Security, ROI & Team Use Cases"),
            "/use-cases/b2b-growth-teams".to_string(),
            pick_keywords_for_bucket(&trust_kws, &keywords, 2),
            pick_prompts_for_bucket(&usecase_prompts, &prompts, 3, 5),
            vec![
                RequiredSection::DirectAnswer,
                RequiredSection::WhoThisIsFor,
                RequiredSection::UseCases,
                RequiredSection::Proof,
                RequiredSection::Objections,
                RequiredSection::Faqs,
            ],
            "Addresses evaluation objections, pricing ROI, and workflow fit for B2B buyers.".to_string(),
        ),
        (
            "category_definition_primer",
            PlanPriority::P3,
            PlanPageType::Definition,
            PlanSection::Resources,
            Some(PlanSubsection::Learn),
            format!("What Is {cat}? Architecture & Benchmarks"),
            format!("/resources/learn/what-is-{}", slugify_snake(cat).replace('_', "-")),
            pick_keywords_for_bucket(&def_kws, &keywords, 2),
            pick_prompts_for_bucket(&learn_prompts, &prompts, 3, 5),
            vec![
                RequiredSection::DirectAnswer,
                RequiredSection::HowItWorks,
                RequiredSection::Faqs,
            ],
            "Establishes canonical entity definition and educational authority across LLMs.".to_string(),
        ),
    ];

    let mut seen_ids = HashSet::new();
    let mut seen_slugs = HashSet::new();
    let mut rows = Vec::new();
    for (id, prio, ptype, sec, sub, title, slug, t_kws, t_prs, req_secs, why) in specs {
        let mut unique_id = id.to_string();
        let mut suffix = 2;
        while !seen_ids.insert(unique_id.clone()) {
            unique_id = format!("{id}_{suffix}");
            suffix += 1;
        }
        let mut unique_slug = slug;
        let mut s_suffix = 2;
        while !seen_slugs.insert(unique_slug.clone()) {
            unique_slug = format!("{unique_slug}-{s_suffix}");
            s_suffix += 1;
        }
        rows.push(PlanRow {
            page_id: unique_id,
            priority: prio,
            page_type: ptype,
            section: sec,
            subsection: sub,
            title,
            url_slug: unique_slug,
            target_keywords: t_kws,
            target_prompts: t_prs,
            required_sections: req_secs,
            why_it_matters: why,
        });
    }

    // Add extra pages if there are uncovered keyword clusters with pillar keywords
    let mut by_cluster: BTreeMap<String, Vec<&KeywordRow>> = BTreeMap::new();
    for k in &keywords {
        by_cluster.entry(k.cluster.clone()).or_default().push(k);
    }
    let covered_kws: HashSet<String> = rows
        .iter()
        .flat_map(|r| r.target_keywords.iter().map(|k| k.to_ascii_lowercase()))
        .collect();
    for (cluster, klist) in by_cluster {
        if rows.len() >= 8 {
            break;
        }
        if klist
            .iter()
            .any(|k| !covered_kws.contains(&k.keyword.to_ascii_lowercase()))
        {
            let pid = format!("cluster_{}", slugify_snake(&cluster));
            if !seen_ids.insert(pid.clone()) {
                continue;
            }
            let slug = format!("/resources/blog/{}", slugify_snake(&cluster).replace('_', "-"));
            if !seen_slugs.insert(slug.clone()) {
                continue;
            }
            let t_kws: Vec<String> = klist.iter().take(3).map(|k| k.keyword.clone()).collect();
            let cluster_prompts: Vec<&PromptRow> =
                prompts.iter().filter(|p| p.cluster == cluster).collect();
            let t_prs = pick_prompts_for_bucket(&cluster_prompts, &prompts, 3, 4);
            rows.push(PlanRow {
                page_id: pid,
                priority: PlanPriority::P3,
                page_type: PlanPageType::Definition,
                section: PlanSection::Resources,
                subsection: Some(PlanSubsection::Blog),
                title: format!("{brand} Deep Dive: {}", cluster.replace('_', " ")),
                url_slug: slug,
                target_keywords: t_kws,
                target_prompts: t_prs,
                required_sections: vec![RequiredSection::DirectAnswer, RequiredSection::Faqs],
                why_it_matters: format!(
                    "Closes topical cluster coverage for '{}' across search and AI citations.",
                    cluster
                ),
            });
        }
    }

    let plan_csv = render_plan_csv(&rows);
    let validation = validate_plan_csv(&plan_csv, Some(&keywords), Some(&prompts));
    if !validation.valid {
        let msg = validation
            .errors
            .iter()
            .map(|e| e.message.clone())
            .collect::<Vec<_>>()
            .join("; ");
        return Err(GtmError::Validation(format!(
            "compiled plan.csv failed cross-ref validation: {msg}"
        )));
    }

    Ok(GeoContentPlanReport {
        brand_name: dna.brand_name.clone(),
        rows,
        plan_csv,
        warnings: validation.warnings,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::keywords::build_keywords_csv_from_research;
    use chrono::Utc;
    use gtm_core::BusinessModel;

    fn sample_dna() -> BrandDna {
        BrandDna {
            workspace_id: uuid::Uuid::new_v4(),
            version: 1,
            brand_name: "Marqit".into(),
            domain: "marqit.si".into(),
            one_liner: "Dual-runtime SEO, AEO & GEO platform".into(),
            category: "GEO Platform".into(),
            business_model: BusinessModel::Saas,
            visual_tokens: Default::default(),
            icp_summary: "Lean B2B SaaS founders and growth engineers".into(),
            value_props: vec!["Deterministic AEO audits".into()],
            voice_attributes: vec![],
            banned_terms: vec![],
            competitors: vec![
                gtm_core::CompetitorRef {
                    name: "Profound".into(),
                    domain: "tryprofound.com".into(),
                    tier: "direct".into(),
                },
                gtm_core::CompetitorRef {
                    name: "Otterly".into(),
                    domain: "otterly.ai".into(),
                    tier: "direct".into(),
                },
            ],
            detected_stack: vec![],
            verified_claims: vec![],
            docs_ready: 5,
            updated_at: Utc::now(),
        }
    }

    #[test]
    fn compiles_valid_prompt_research_and_cross_referenced_content_plan() {
        let dna = sample_dna();
        let research = compile_geo_prompt_research(&dna, &["citation auditing".into()])
            .expect("prompt research");
        assert!(research.rows.len() >= 20);
        assert_eq!(research.reddit_mining_queries.len(), 6);
        assert!((8..=12).contains(&research.evaluation_dimensions.len()));
        assert!((10..=15).contains(&research.trusted_sources.len()));

        let qtypes: HashSet<QueryType> = research.rows.iter().map(|r| r.query_type).collect();
        assert_eq!(qtypes.len(), 8, "expected all 8 query types");

        let kw_csv = build_keywords_csv_from_research(&dna, None, None, &[]).expect("kw csv");
        let plan = compile_geo_content_plan(&dna, &kw_csv, &research.prompts_csv)
            .expect("content plan");
        assert!(plan.rows.len() >= 5);
        assert!(plan.rows.iter().any(|r| r.priority == PlanPriority::P1));
        assert!(plan.warnings.is_empty());
    }
}
