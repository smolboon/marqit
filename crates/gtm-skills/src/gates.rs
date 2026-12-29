use aho_corasick::AhoCorasick;
use gtm_core::{AuditorVerdict, BrandDna, DispatchMode};
use regex::Regex;
use serde::{Deserialize, Serialize};
use std::sync::LazyLock;

pub static SLOP_PHRASES: &[(&str, u8, &str)] = &[
    ("it's not just", 10, "AI tell: contrast reveal ('It's not just X, it's Y')"),
    ("it is not just", 10, "AI tell: contrast reveal"),
    ("delve into", 10, "AI cliché: 'delve into'"),
    ("delve", 8, "AI cliché: 'delve'"),
    ("unleash", 8, "Hype cliché: 'unleash'"),
    ("supercharge", 8, "Hype cliché: 'supercharge'"),
    ("game-changing", 10, "Hype superlative: 'game-changing'"),
    ("revolutionary", 10, "Hype superlative: 'revolutionary'"),
    ("seamless", 6, "Vague cliché: 'seamless'"),
    ("tapestry", 10, "AI cliché: 'tapestry'"),
    ("in today's fast-paced", 10, "Stock AI opener: 'in today's fast-paced'"),
    ("in today's digital landscape", 10, "Stock AI opener: 'in today's digital landscape'"),
    ("hope this email finds you well", 10, "Cold-email banned opener"),
    ("hope you're well", 8, "Cold-email banned opener"),
    ("the result?", 8, "AI tell: self-answered question reveal"),
    ("elevate your", 8, "Hype cliché: 'elevate your'"),
    ("harness the power of", 10, "AI cliché: 'harness the power of'"),
    ("cutting-edge", 6, "Vague cliché: 'cutting-edge'"),
    ("best ever", 10, "Hype superlative: 'best ever'"),
    ("industry-leading", 10, "Hype superlative: 'industry-leading'"),
    ("in today's world", 10, "Stock AI opener: 'in today\\'s world'"),
    ("in conclusion", 8, "Weak cliché closer: 'in conclusion'"),
    ("we hope this helped", 8, "Weak cliché closer: 'we hope this helped'"),
];

pub const ALL_12_COPY_AND_OPEN_CHANNELS: [&str; 12] = [
    "reddit",
    "hackernews",
    "hacker_news",
    "producthunt",
    "indiehackers",
    "quora",
    "wikipedia",
    "forum",
    "forums",
    "slack",
    "discord",
    "medium",
];

static SLOP_AC: LazyLock<AhoCorasick> = LazyLock::new(|| {
    let pats: Vec<&str> = SLOP_PHRASES.iter().map(|(p, _, _)| *p).collect();
    AhoCorasick::builder()
        .ascii_case_insensitive(true)
        .build(pats)
        .expect("valid aho-corasick")
});

static NEGATION_TRIPLET_RE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\bno [a-z0-9-]+,\s*no [a-z0-9-]+,\s*no [a-z0-9-]+").expect("valid regex")
});

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GateEvaluation {
    pub verdict: AuditorVerdict,
    pub voice_score: u8,
    pub anti_slop_score: u8,
    pub issues: Vec<String>,
    pub hard_vetoes: Vec<String>,
}

/// Pure-Rust Rung-1 Quality Gate:
/// Evaluates Anti-Slop (6 banned AI tells + structural clichés + em-dash density),
/// Brand Voice banned terms, and hard platform compliance rules (CopyAndOpen lock).
pub fn evaluate_artifact(
    dna: &BrandDna,
    channel: &str,
    dispatch: DispatchMode,
    text: &str,
) -> GateEvaluation {
    let mut slop_score: i32 = 100;
    let mut voice_score: i32 = 96;
    let mut issues = Vec::new();
    let mut hard_vetoes = Vec::new();

    // 1. Aho-Corasick AI-slop phrase scan (capped 2x per pattern)
    let mut counts = vec![0u8; SLOP_PHRASES.len()];
    for m in SLOP_AC.find_iter(text) {
        let idx = m.pattern().as_usize();
        if counts[idx] < 2 {
            counts[idx] += 1;
            let (_, pen, msg) = SLOP_PHRASES[idx];
            slop_score -= pen as i32;
            if counts[idx] == 1 {
                issues.push(msg.to_string());
            }
        }
    }

    // 2. Negation triplet AI tell ("No X, no Y, no Z")
    if NEGATION_TRIPLET_RE.is_match(text) {
        slop_score -= 8;
        issues.push("AI tell: negation triplet ('No X, no Y, no Z')".into());
    }

    // 3. Em-dash density (> 1 per 150 words on short copy)
    let words = text.split_whitespace().count().max(1);
    let em_dashes = text.matches('—').count();
    if words < 180 && em_dashes > 2 {
        slop_score -= 6;
        issues.push(format!(
            "High em-dash density ({em_dashes} em-dashes in {words} words)"
        ));
    }

    // 4. Workspace Brand DNA banned terms
    let lower = text.to_ascii_lowercase();
    for term in &dna.banned_terms {
        let t = term.to_ascii_lowercase();
        if !t.is_empty() && lower.contains(&t) {
            voice_score -= 10;
            issues.push(format!("Contains Brand DNA banned term: '{term}'"));
        }
    }

    // 5. Hard Platform Lock: all 12 community channels NEVER auto-post
    let ch_lower = channel.trim().to_ascii_lowercase();
    if ALL_12_COPY_AND_OPEN_CHANNELS.contains(&ch_lower.as_str())
        && matches!(dispatch, DispatchMode::ApiAfterApproval)
    {
        hard_vetoes.push(format!(
            "AutoPostForbidden: channel '{channel}' is compile-locked to CopyAndOpen"
        ));
    }

    // 6. Cold-email length guardrail (Tom Osman <55w target, CoreyHaines <=75w hard cap)
    if ch_lower == "cold_email" && words > 75 {
        voice_score -= 15;
        issues.push(format!(
            "Cold email length ({words} words) exceeds 75-word hard ceiling (target <55 words)"
        ));
    }

    let final_slop = slop_score.clamp(0, 100) as u8;
    let final_voice = voice_score.clamp(0, 100) as u8;

    let verdict = if hard_vetoes.len() >= 2 {
        AuditorVerdict::Block
    } else if !hard_vetoes.is_empty() || final_slop < 75 || final_voice < 75 {
        AuditorVerdict::Fix
    } else {
        AuditorVerdict::Ship
    };

    GateEvaluation {
        verdict,
        voice_score: final_voice,
        anti_slop_score: final_slop,
        issues,
        hard_vetoes,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::Utc;
    use gtm_core::{BusinessModel, VisualTokens};
    use uuid::Uuid;

    fn sample_dna() -> BrandDna {
        BrandDna {
            workspace_id: Uuid::now_v7(),
            version: 1,
            brand_name: "Acme".into(),
            domain: "acme.dev".into(),
            one_liner: "Fast Rust builds.".into(),
            category: "DevTools".into(),
            business_model: BusinessModel::DevTools,
            visual_tokens: VisualTokens::default(),
            icp_summary: "Rust teams".into(),
            value_props: vec![],
            voice_attributes: vec![],
            banned_terms: vec!["supercharge".into(), "delve".into()],
            competitors: vec![],
            detected_stack: vec![],
            verified_claims: vec![],
            docs_ready: 5,
            updated_at: Utc::now(),
        }
    }

    #[test]
    fn catches_ai_slop_and_allows_clean_founder_copy() {
        let dna = sample_dna();
        let sloppy = "In today's fast-paced digital landscape, let's delve into how to supercharge your game-changing workflow. It's not just software. No stress, no friction, no limits. The result? Seamless magic.";
        let bad = evaluate_artifact(&dna, "seo", DispatchMode::CmsDraftWrite, sloppy);
        assert!(bad.anti_slop_score < 70, "expected low slop score, got {}", bad.anti_slop_score);
        assert_eq!(bad.verdict, AuditorVerdict::Fix);

        let crisp = "Acme audits robots.txt across 14 AI crawlers and outputs a unified diff in 12 seconds.";
        let good = evaluate_artifact(&dna, "seo", DispatchMode::CmsDraftWrite, crisp);
        assert_eq!(good.verdict, AuditorVerdict::Ship);
        assert!(good.anti_slop_score >= 95);
    }

    #[test]
    fn enforces_reddit_copy_and_open_lock() {
        let dna = sample_dna();
        let res = evaluate_artifact(
            &dna,
            "reddit",
            DispatchMode::ApiAfterApproval,
            "Helpful plain answer.",
        );
        assert!(!res.hard_vetoes.is_empty());
        assert_eq!(res.verdict, AuditorVerdict::Fix);
    }

    #[test]
    fn enforces_all_12_community_channels_copy_and_open_lock() {
        let dna = sample_dna();
        assert_eq!(ALL_12_COPY_AND_OPEN_CHANNELS.len(), 12);
        for channel in ALL_12_COPY_AND_OPEN_CHANNELS {
            let blocked = evaluate_artifact(
                &dna,
                &channel.to_ascii_uppercase(),
                DispatchMode::ApiAfterApproval,
                "Full disclosure: I built Acme to audit robots.txt cleanly.",
            );
            assert!(
                blocked
                    .hard_vetoes
                    .iter()
                    .any(|v| v.contains("AutoPostForbidden")),
                "expected AutoPostForbidden veto for {channel}"
            );
            assert_eq!(blocked.verdict, AuditorVerdict::Fix);

            let allowed = evaluate_artifact(
                &dna,
                channel,
                DispatchMode::CopyAndOpen,
                "Full disclosure: I built Acme to audit robots.txt cleanly.",
            );
            assert!(allowed.hard_vetoes.is_empty());
            assert_eq!(allowed.verdict, AuditorVerdict::Ship);
        }
    }

    #[test]
    fn catches_f9_hype_and_cliche_phrases() {
        let dna = sample_dna();
        let bad = evaluate_artifact(
            &dna,
            "seo",
            DispatchMode::CmsDraftWrite,
            "In today's world, this industry-leading best ever tool is great. In conclusion, we hope this helped.",
        );
        assert_eq!(bad.verdict, AuditorVerdict::Fix);
        assert!(bad.anti_slop_score < 75);
        assert!(bad.issues.len() >= 4);
    }

    #[test]
    fn trims_whitespace_around_community_channels_for_copy_and_open_lock() {
        let dna = sample_dna();
        let blocked = evaluate_artifact(
            &dna,
            "  reddit  ",
            DispatchMode::ApiAfterApproval,
            "Helpful plain answer.",
        );
        assert!(
            blocked
                .hard_vetoes
                .iter()
                .any(|v| v.contains("AutoPostForbidden"))
        );
        assert_eq!(blocked.verdict, AuditorVerdict::Fix);
    }
}
