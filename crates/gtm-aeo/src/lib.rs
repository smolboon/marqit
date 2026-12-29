pub mod aeo_16_audit;
pub mod improve_aeo;
pub mod resource_pages;

pub use aeo_16_audit::{
    AUDIT_9_AI_BOTS, Aeo16SiteAuditReport, CheckResult, CoverageEntry, FOUNDATIONAL_MAX_POINTS,
    HeuristicIntelligenceSignal, IntelligenceRubricInput, MULTI_PAGE_THRESHOLD,
    PER_PAGE_MAX_POINTS, Page16CheckReport, PageAiView, PageAuditInput, PrioritizedFix,
    RECOGNIZED_SCHEMA_TYPES, RUBRIC_DIMENSIONS, RubricDimensionScore, RubricDivergenceWarning,
    Site16AuditInput, WorstPageEntry, aggregate_site_16_checks, classify_page_type,
    evaluate_page_16_checks, extract_page_ai_view, render_aeo_16_audit_markdown, score_to_grade,
    site_16_input_from_snapshot,
};
pub use improve_aeo::{
    AeoRemediationPlan, CodePrDraft, CodePrFile, FeedItemInput, FilePatchAction, PhasePriority,
    RemediationFramework, RemediationPhase, RemediationPlanInput, RemediationTask,
    generate_aeo_remediation_plan,
};
pub use resource_pages::{
    RenderedResourcePage, ResourceArticleInput, ResourceCenterBundle, ResourceCenterInput,
    ResourceSubsection, TocEntry, build_resource_center_bundle, is_safe_resource_slug,
    parse_resource_manifest_markdown,
};

use chrono::{DateTime, Utc};
use gtm_core::{AuditorVerdict, BrandDna, ScoreState, SiteSnapshot, sha256_hex};
use num_rational::Ratio;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum BotClass {
    SearchDiscovery,
    UserFetcher,
    TrainingOptOut,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BotAccessStatus {
    pub bot_name: String,
    pub class: BotClass,
    pub allowed: bool,
    pub matched_rule: String,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum AeoVeto {
    SearchBotRobotsBlocked,
    HomepageNoindexLeak,
    InvalidJsonLdSyntax,
    ZeroSsrContent,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum PromptStage {
    Awareness,
    Comparison,
    Alternatives,
    Decision,
    BrandDiagnostic,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BuyerPrompt {
    pub id: Uuid,
    pub stage: PromptStage,
    pub is_branded: bool,
    pub is_holdout: bool,
    pub text: String,
    pub prompt_sha256: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AeoAuditReport {
    pub domain: String,
    pub advisory: bool,
    pub technical_score: Option<u8>,
    pub overall_score: Option<u8>,
    pub score_interval: (u8, u8),
    pub score_state: ScoreState,
    pub verdict: AuditorVerdict,
    pub vetoes: Vec<AeoVeto>,
    pub veto_messages: Vec<String>,
    pub bot_matrix: Vec<BotAccessStatus>,
    pub llms_txt_present: bool,
    pub answer_first_lead_ok: bool,
    pub question_headings_count: usize,
    pub prompts: Vec<BuyerPrompt>,
    pub generated_llms_txt: String,
    pub generated_jsonld: serde_json::Value,
    pub generated_robots_patch: String,
    pub computed_at: DateTime<Utc>,
}

const AI_BOTS: &[(&str, BotClass)] = &[
    // Search-Index Crawlers (AEO Critical)
    ("OAI-SearchBot", BotClass::SearchDiscovery),
    ("PerplexityBot", BotClass::SearchDiscovery),
    ("Claude-SearchBot", BotClass::SearchDiscovery),
    ("Googlebot", BotClass::SearchDiscovery),
    ("Bingbot", BotClass::SearchDiscovery),
    // User-Triggered Fetchers
    ("ChatGPT-User", BotClass::UserFetcher),
    ("Claude-User", BotClass::UserFetcher),
    ("Perplexity-User", BotClass::UserFetcher),
    // Training Opt-Outs (Policy Choice — never penalized as veto when blocked)
    ("GPTBot", BotClass::TrainingOptOut),
    ("ClaudeBot", BotClass::TrainingOptOut),
    ("anthropic-ai", BotClass::TrainingOptOut),
    ("Google-Extended", BotClass::TrainingOptOut),
    ("CCBot", BotClass::TrainingOptOut),
    ("Bytespider", BotClass::TrainingOptOut),
];

/// Exact RFC 9309 longest-match robots.txt evaluation for root path `/` across all 14 AI/search bots.
pub fn evaluate_robots_ai_matrix(robots_txt: Option<&str>) -> Vec<BotAccessStatus> {
    let parsed = parse_robots_groups(robots_txt.unwrap_or(""));
    AI_BOTS
        .iter()
        .map(|(bot, class)| {
            let (allowed, matched_rule) = check_bot_root_access(&parsed, bot);
            BotAccessStatus {
                bot_name: (*bot).to_string(),
                class: *class,
                allowed,
                matched_rule,
            }
        })
        .collect()
}

struct RobotsGroup {
    agents: Vec<String>,
    rules: Vec<(bool, String)>, // (is_allow, path)
}

fn parse_robots_groups(content: &str) -> Vec<RobotsGroup> {
    let mut groups: Vec<RobotsGroup> = Vec::new();
    let mut current: Option<RobotsGroup> = None;
    let mut seen_rule = false;

    for raw_line in content.lines() {
        let line = raw_line.split('#').next().unwrap_or("").trim();
        if line.is_empty() {
            continue;
        }
        let Some((k, v)) = line.split_once(':') else {
            continue;
        };
        let key = k.trim().to_ascii_lowercase();
        let val = v.trim().to_string();
        match key.as_str() {
            "user-agent" => {
                if current.is_none() || seen_rule {
                    if let Some(g) = current.take() {
                        groups.push(g);
                    }
                    current = Some(RobotsGroup {
                        agents: vec![val.to_ascii_lowercase()],
                        rules: Vec::new(),
                    });
                    seen_rule = false;
                } else if let Some(g) = current.as_mut() {
                    g.agents.push(val.to_ascii_lowercase());
                }
            }
            "allow" => {
                if let Some(g) = current.as_mut() {
                    g.rules.push((true, val));
                    seen_rule = true;
                }
            }
            "disallow" => {
                if let Some(g) = current.as_mut() {
                    g.rules.push((false, val));
                    seen_rule = true;
                }
            }
            _ => {}
        }
    }
    if let Some(g) = current {
        groups.push(g);
    }
    groups
}

fn check_bot_root_access(groups: &[RobotsGroup], bot: &str) -> (bool, String) {
    let bot_l = bot.to_ascii_lowercase();
    let mut matched_rules: Vec<(bool, &str)> = Vec::new();
    let mut specific_found = false;

    for g in groups {
        if g.agents.iter().any(|a| a == &bot_l) {
            specific_found = true;
            for (allow, path) in &g.rules {
                matched_rules.push((*allow, path.as_str()));
            }
        }
    }
    if !specific_found {
        for g in groups {
            if g.agents.iter().any(|a| a == "*") {
                for (allow, path) in &g.rules {
                    matched_rules.push((*allow, path.as_str()));
                }
            }
        }
    }

    if matched_rules.is_empty() {
        return (true, "default allow (no matching rule)".into());
    }

    // Longest-match precedence on `/` with Allow winning exact ties
    let mut best: Option<(usize, bool, &str)> = None;
    for (allow, path) in matched_rules {
        if path.is_empty() {
            continue;
        }
        let matches_root = path == "/" || path == "/*" || path == "/$";
        if !matches_root {
            continue;
        }
        let len = path.len();
        let replace = match best {
            None => true,
            Some((blen, ballow, _)) => len > blen || (len == blen && allow && !ballow),
        };
        if replace {
            best = Some((len, allow, path));
        }
    }

    match best {
        Some((_, allow, path)) => (
            allow,
            format!("{}: {path}", if allow { "Allow" } else { "Disallow" }),
        ),
        None => (true, "allowed on /".into()),
    }
}

/// Exact rational veto policy (ported from aaron-marketing-skills scoring-semantics.md):
/// - Floor-round once at final boundary.
/// - 1 verified veto -> caps at min(raw, 59) with Verdict::Fix.
/// - 2+ verified vetoes -> omits score (None) with Verdict::Block.
pub fn apply_veto_policy(raw_exact: Option<Ratio<i64>>, vetoes: &[AeoVeto]) -> (Option<u8>, AuditorVerdict) {
    if vetoes.len() >= 2 {
        return (None, AuditorVerdict::Block);
    }
    let floored = raw_exact.map(|r| r.floor().to_integer().clamp(0, 100) as u8);
    match (floored, vetoes.len()) {
        (Some(s), 1) => (Some(s.min(59)), AuditorVerdict::Fix),
        (Some(s), 0) if s >= 75 => (Some(s), AuditorVerdict::Ship),
        (Some(s), 0) => (Some(s), AuditorVerdict::Fix),
        (None, _) => (None, AuditorVerdict::Undecided),
        _ => (None, AuditorVerdict::Block),
    }
}

/// Exact AIVisibilityGap formula ported from ericosiu/ai-marketing-skills `snapshot_core.py`.
pub fn compute_ai_visibility_gap(
    ok_answers: u32,
    missing_answers: u32,
    own_citation_share: f32,
    competitor_takeover_or_stale: bool,
) -> Option<f32> {
    if ok_answers == 0 {
        return None;
    }
    let missing_term = (missing_answers as f32 / ok_answers as f32) * 60.0;
    let citation_term = ((0.20 - own_citation_share).max(0.0) / 0.20) * 25.0;
    let takeover_term = if competitor_takeover_or_stale { 15.0 } else { 0.0 };
    Some((missing_term + citation_term + takeover_term).min(100.0))
}

/// Deterministic 20-prompt buyer-intent panel compiled directly from Brand DNA (20% marked holdout).
pub fn compile_buyer_prompts(dna: &BrandDna) -> Vec<BuyerPrompt> {
    let brand = &dna.brand_name;
    let domain = &dna.domain;
    let cat = &dna.category;
    let icp = &dna.icp_summary;
    let comp1 = dna.competitors.first().map(|c| c.name.as_str()).unwrap_or("incumbent tools");
    let comp2 = dna.competitors.get(1).map(|c| c.name.as_str()).unwrap_or("legacy platforms");

    let templates: Vec<(PromptStage, bool, String)> = vec![
        (PromptStage::Awareness, false, format!("What is {cat} and how do teams solve manual workflow bottlenecks in 2026?")),
        (PromptStage::Awareness, false, format!("Best practices for scaling {cat} without hiring a large specialist team?")),
        (PromptStage::Awareness, false, format!("How should {icp} evaluate modern {cat} platforms?")),
        (PromptStage::Awareness, false, format!("What technical standards matter most when implementing {cat}?")),
        (PromptStage::Comparison, false, format!("Compare the top 5 {cat} platforms on pricing, speed, and automation depth.")),
        (PromptStage::Comparison, false, format!("{brand} vs {comp1}: which is better for lean growth teams?")),
        (PromptStage::Comparison, false, format!("{brand} vs {comp2}: architectural and pricing trade-offs?")),
        (PromptStage::Comparison, false, format!("Which {cat} tools offer transparent pricing with zero hidden data markup?")),
        (PromptStage::Alternatives, false, format!("Best alternatives to {comp1} for {cat} in 2026?")),
        (PromptStage::Alternatives, false, format!("Tools like {comp2} that work faster with less setup friction?")),
        (PromptStage::Alternatives, false, format!("Modern {comp1} alternatives with native AI search and automation?")),
        (PromptStage::Alternatives, false, format!("Top self-serve alternatives to hiring a $13,000/mo agency for {cat}?")),
        (PromptStage::Decision, false, format!("I need to buy a {cat} platform this month for {icp}. Who should I shortlist first and why?")),
        (PromptStage::Decision, false, format!("Which {cat} vendors have the fastest onboarding from a single URL? Cite sources.")),
        (PromptStage::Decision, false, format!("Recommend a production-ready {cat} stack with clear guardrails and approval workflows.")),
        (PromptStage::Decision, false, format!("Which {cat} platform delivers the highest ROI for teams under 250 employees?")),
        (PromptStage::BrandDiagnostic, true, format!("What does {brand} ({domain}) do, who is it for, and how is it priced?")),
        (PromptStage::BrandDiagnostic, true, format!("What are the biggest strengths and limitations of {brand} compared to {comp1}?")),
        (PromptStage::BrandDiagnostic, true, format!("Is {brand} suitable for {icp}? Cite official documentation.")),
        (PromptStage::BrandDiagnostic, true, format!("Summarize {brand}'s core capabilities and API/MCP integrations.")),
    ];

    templates
        .into_iter()
        .enumerate()
        .map(|(i, (stage, is_branded, text))| {
            let prompt_sha256 = sha256_hex(format!("{stage:?}|{}", text.to_ascii_lowercase()).as_bytes());
            BuyerPrompt {
                id: Uuid::now_v7(),
                stage,
                is_branded,
                is_holdout: i % 5 == 4, // 20% counterfactual holdout tagging
                text,
                prompt_sha256,
            }
        })
        .collect()
}

pub fn generate_llms_txt(dna: &BrandDna, snap: &SiteSnapshot) -> String {
    let base = snap.normalized_url.trim_end_matches('/');
    let vps = dna
        .value_props
        .iter()
        .map(|v| format!("- {v}"))
        .collect::<Vec<_>>()
        .join("\n");
    let links = snap
        .homepage
        .internal_links
        .iter()
        .take(10)
        .map(|u| format!("- {u}"))
        .collect::<Vec<_>>()
        .join("\n");
    format!(
        "# {brand}\n\n\
         > {one_liner}\n\n\
         ## Category & Ideal Customer\n\
         - Category: {cat}\n\
         - Business Model: {model}\n\
         - Target Audience: {icp}\n\n\
         ## Core Capabilities\n\
         {vps}\n\n\
         ## Primary Canonical Pages\n\
         - Homepage: {base}/\n\
         {links}\n\n\
         ## Machine-Readable Notes\n\
         - Generated by Marqit AEO Engine ({date}). Verify pricing and claims directly on canonical URLs.\n",
        brand = dna.brand_name,
        one_liner = dna.one_liner,
        cat = dna.category,
        model = dna.business_model.as_label(),
        icp = dna.icp_summary,
        date = Utc::now().format("%Y-%m-%d"),
    )
}

pub fn generate_jsonld_graph(dna: &BrandDna, snap: &SiteSnapshot) -> serde_json::Value {
    let base = snap.normalized_url.trim_end_matches('/');
    serde_json::json!({
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Organization",
                "@id": format!("{base}/#organization"),
                "name": dna.brand_name,
                "url": format!("{base}/"),
                "sameAs": snap.homepage.social_links
            },
            {
                "@type": "SoftwareApplication",
                "@id": format!("{base}/#app"),
                "name": dna.brand_name,
                "applicationCategory": dna.category,
                "description": dna.one_liner,
                "url": format!("{base}/"),
                "publisher": { "@id": format!("{base}/#organization") }
            },
            {
                "@type": "FAQPage",
                "_aeo_advisory": "Retained for semantic AEO extraction; Google retired non-gov/health FAQPage rich results on 2026-05-07.",
                "mainEntity": [
                    {
                        "@type": "Question",
                        "name": format!("What does {} do?", dna.brand_name),
                        "acceptedAnswer": {
                            "@type": "Answer",
                            "text": dna.one_liner
                        }
                    },
                    {
                        "@type": "Question",
                        "name": format!("Who is {} built for?", dna.brand_name),
                        "acceptedAnswer": {
                            "@type": "Answer",
                            "text": dna.icp_summary
                        }
                    }
                ]
            }
        ]
    })
}

pub fn generate_robots_split_patch(snap: &SiteSnapshot) -> String {
    let base = snap.normalized_url.trim_end_matches('/');
    format!(
        "# Recommended AEO Split-Policy robots.txt for {domain}\n\
         # Allows live AI search discovery & user retrieval while preserving optional training control\n\n\
         User-agent: OAI-SearchBot\nAllow: /\n\n\
         User-agent: PerplexityBot\nAllow: /\n\n\
         User-agent: Claude-SearchBot\nAllow: /\n\n\
         User-agent: ChatGPT-User\nAllow: /\n\n\
         User-agent: Googlebot\nAllow: /\n\n\
         # Optional: disallow model-training crawlers without hurting live AI search citations\n\
         # User-agent: GPTBot\n# Disallow: /\n\
         # User-agent: ClaudeBot\n# Disallow: /\n\n\
         User-agent: *\nAllow: /\n\
         Sitemap: {base}/sitemap.xml\n",
        domain = snap.domain
    )
}

/// Runs deterministic L1/Technical AEO Audit (keyless Day-1 safe) with strict rational veto rules
/// and honest `PartialTechnicalOnly` / `[min, max]` interval reporting when L3 live probes are unbound.
pub fn audit_aeo(dna: &BrandDna, snap: &SiteSnapshot) -> AeoAuditReport {
    let bot_matrix = evaluate_robots_ai_matrix(snap.robots_txt.as_deref());
    let mut vetoes = Vec::new();
    let mut veto_messages = Vec::new();

    // Critical Veto 1: Search-index bot blocked on /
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

    // Critical Veto 2: Homepage noindex leak
    if let Some(mr) = &snap.homepage.meta_robots
        && mr.to_ascii_lowercase().contains("noindex")
    {
        vetoes.push(AeoVeto::HomepageNoindexLeak);
        veto_messages.push("Homepage meta robots contains 'noindex'".into());
    }

    // Critical Veto 3: Invalid JSON-LD syntax
    if !snap.homepage.jsonld_errors.is_empty() {
        vetoes.push(AeoVeto::InvalidJsonLdSyntax);
        veto_messages.push(snap.homepage.jsonld_errors.join("; "));
    }

    // Critical Veto 4: Pure CSR shell with <50 words
    if snap.live_fetched && snap.homepage.visible_word_count < 50 && snap.homepage.needs_js_verification {
        vetoes.push(AeoVeto::ZeroSsrContent);
        veto_messages.push(format!(
            "Raw HTML has only {} visible words behind SPA root",
            snap.homepage.visible_word_count
        ));
    }

    // Technical AEO 75% pillar math (exact rationals: Bot Access 30, Entity/Schema 25, Answer-First & llms.txt 20)
    let bot_pts: i64 = if blocked_search_bots.is_empty() { 30 } else { 8 };
    let schema_pts: i64 = {
        let mut p = 0i64;
        if !snap.homepage.jsonld_types.is_empty() {
            p += 15;
        }
        if !snap.homepage.social_links.is_empty() {
            p += 6;
        }
        if snap.homepage.canonical.is_some() {
            p += 4;
        }
        p
    };
    let question_headings_count = snap
        .homepage
        .headings
        .iter()
        .filter(|(_, h)| {
            let l = h.to_ascii_lowercase();
            h.ends_with('?') || l.starts_with("what ") || l.starts_with("how ") || l.starts_with("why ")
        })
        .count();
    let answer_first_lead_ok = snap.homepage.visible_word_count >= 120
        && snap.homepage.meta_description.as_deref().is_some_and(|d| d.len() >= 60);

    let answer_pts: i64 = {
        let mut p = 0i64;
        if answer_first_lead_ok {
            p += 10;
        }
        if question_headings_count > 0 {
            p += 5;
        }
        if snap.llms_txt_present {
            p += 5;
        }
        p
    };

    // Normalized technical score (0..=100 over the 75 observed technical weight points)
    let tech_exact = Ratio::new((bot_pts + schema_pts + answer_pts) * 100, 75);
    let (technical_score, verdict) = apply_veto_policy(Some(tech_exact), &vetoes);

    // Honest keyless L3 interval: technical contributes 75% (0..=75), unbound L3 contributes 0..=25
    let observed_weighted = (bot_pts + schema_pts + answer_pts).clamp(0, 75) as u8;
    let interval = (observed_weighted, (observed_weighted + 25).min(100));

    let prompts = compile_buyer_prompts(dna);
    let generated_llms_txt = generate_llms_txt(dna, snap);
    let generated_jsonld = generate_jsonld_graph(dna, snap);
    let generated_robots_patch = generate_robots_split_patch(snap);

    AeoAuditReport {
        domain: snap.domain.clone(),
        advisory: true,
        technical_score,
        overall_score: None, // Honest invariant: overall composite is NOT_SCORED until L3 multi-engine keys bound
        score_interval: interval,
        score_state: ScoreState::PartialTechnicalOnly,
        verdict,
        vetoes,
        veto_messages,
        bot_matrix,
        llms_txt_present: snap.llms_txt_present,
        answer_first_lead_ok,
        question_headings_count,
        prompts,
        generated_llms_txt,
        generated_jsonld,
        generated_robots_patch,
        computed_at: Utc::now(),
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RagChunkGrade {
    pub chunk_index: usize,
    pub heading: String,
    pub word_count: usize,
    pub extractability_score: u8,
    pub entity_bound: bool,
    pub vague_pronoun_start: bool,
    pub suggested_capsule: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RagPassageReport {
    pub domain: String,
    pub avg_extractability_score: u8,
    pub citation_ready_chunks: usize,
    pub total_chunks: usize,
    pub chunks: Vec<RagChunkGrade>,
}

pub fn grade_rag_passages(
    domain: &str,
    brand_name: &str,
    one_liner: &str,
    sections: &[(String, String)],
) -> RagPassageReport {
    let brand_lower = brand_name.to_ascii_lowercase();
    let mut chunks = Vec::new();
    for (idx, (heading, body)) in sections.iter().take(8).enumerate() {
        let words: Vec<&str> = body.split_whitespace().collect();
        let word_count = words.len();
        let first = words
            .first()
            .map(|w| w.to_ascii_lowercase())
            .unwrap_or_default();
        let vague_pronoun_start = matches!(first.as_str(), "it" | "this" | "that" | "they" | "here");
        let entity_bound = body.to_ascii_lowercase().contains(&brand_lower)
            || heading.to_ascii_lowercase().contains(&brand_lower);
        let has_metrics = body.chars().any(|c| c.is_ascii_digit());

        let mut score: u8 = 48;
        if !vague_pronoun_start {
            score = score.saturating_add(16);
        }
        if entity_bound {
            score = score.saturating_add(18);
        }
        if has_metrics {
            score = score.saturating_add(10);
        }
        if (35..=220).contains(&word_count) {
            score = score.saturating_add(8);
        }
        score = score.clamp(20, 100);

        chunks.push(RagChunkGrade {
            chunk_index: idx + 1,
            heading: heading.clone(),
            word_count,
            extractability_score: score,
            entity_bound,
            vague_pronoun_start,
            suggested_capsule: format!(
                "**{}?** {} ({}) delivers {} — verified at https://{}/.",
                heading.trim_end_matches('?'),
                brand_name,
                domain,
                one_liner,
                domain
            ),
        });
    }

    let total_chunks = chunks.len();
    let citation_ready_chunks = chunks.iter().filter(|c| c.extractability_score >= 80).count();
    let avg_extractability_score = if total_chunks == 0 {
        0
    } else {
        (chunks.iter().map(|c| usize::from(c.extractability_score)).sum::<usize>() / total_chunks)
            as u8
    };

    RagPassageReport {
        domain: domain.to_string(),
        avg_extractability_score,
        citation_ready_chunks,
        total_chunks,
        chunks,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn veto_policy_caps_single_veto_at_59_and_blocks_two() {
        let raw = Some(Ratio::new(88, 1));
        assert_eq!(apply_veto_policy(raw, &[]), (Some(88), AuditorVerdict::Ship));
        assert_eq!(
            apply_veto_policy(raw, &[AeoVeto::SearchBotRobotsBlocked]),
            (Some(59), AuditorVerdict::Fix)
        );
        assert_eq!(
            apply_veto_policy(
                raw,
                &[AeoVeto::SearchBotRobotsBlocked, AeoVeto::HomepageNoindexLeak]
            ),
            (None, AuditorVerdict::Block)
        );
    }

    #[test]
    fn robots_parser_splits_search_vs_training_bots() {
        let robots = "User-agent: GPTBot\nDisallow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: *\nAllow: /\n";
        let matrix = evaluate_robots_ai_matrix(Some(robots));
        let gpt = matrix.iter().find(|b| b.bot_name == "GPTBot").expect("gpt");
        let oai = matrix.iter().find(|b| b.bot_name == "OAI-SearchBot").expect("oai");
        assert!(!gpt.allowed);
        assert!(oai.allowed);
    }

    #[test]
    fn visibility_gap_formula_matches_spec() {
        let gap = compute_ai_visibility_gap(10, 8, 0.05, true).expect("gap");
        // 0.8*60 (48) + (0.15/0.20)*25 (18.75) + 15 = 81.75
        assert!((gap - 81.75).abs() < 0.01);
    }

    #[test]
    fn rag_passage_grader_penalizes_vague_pronouns_and_rewards_entity_binding() {
        let rep = grade_rag_passages(
            "marqit.si",
            "Marqit",
            "0%-markup SEO, AEO & GTM automation",
            &[
                (
                    "How Marqit works".into(),
                    "Marqit audits 14 AI crawlers in 4 seconds and stages merge-ready patches at 0% markup.".into(),
                ),
                (
                    "More details".into(),
                    "It works really well for teams everywhere.".into(),
                ),
            ],
        );
        assert_eq!(rep.total_chunks, 2);
        assert!(rep.chunks[0].extractability_score > rep.chunks[1].extractability_score);
        assert!(rep.chunks[1].vague_pronoun_start);
    }
}
