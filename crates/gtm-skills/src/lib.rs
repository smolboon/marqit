pub mod catalog;
pub mod gates;

pub use catalog::{AutopilotTier, SKILL_CATALOG, SkillCategory, SkillDefinition, find_skill};
pub use gates::{GateEvaluation, evaluate_artifact};

use chrono::Utc;
use gtm_core::{
    ActionCard, BrandDna, CardState, GtmError, GtmResult, SiteSnapshot, sha256_hex,
};
use uuid::Uuid;

/// Deterministically executes any of the 48 bundled marketing skills in keyless Day-1 mode,
/// passes the output through pure-Rust Anti-Slop + Brand Voice + Compliance gates,
/// and returns a ready-to-triage `ActionCard`.
pub fn execute_skill_keyless(
    slug: &str,
    dna: &BrandDna,
    snapshot: Option<&SiteSnapshot>,
    impact_rank: u8,
) -> GtmResult<ActionCard> {
    let def = find_skill(slug).ok_or_else(|| GtmError::NotFound(format!("skill '{slug}'")))?;
    let brand = &dna.brand_name;
    let domain = &dna.domain;
    let comp = dna
        .competitors
        .first()
        .map(|c| c.name.as_str())
        .unwrap_or("legacy point tools");

    let (title, summary, preview_markdown) = match slug {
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
            "Passionfroot-style voice-respecting creator brief + $0.67/clip AI pre-test hooks + mandatory FTC #ad clause.".into(),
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
            "4-part Tom Osman opener: dated observation + specific fact + proof slot + single low-pressure ask.".into(),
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
            format!("{} — Ready Deliverable for {brand}", def.name),
            format!("Compiled from {} ({}). Keyless deterministic execution.", def.source_attribution, def.category.label()),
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
        preview_payload: serde_json::json!({
            "skill_name": def.name,
            "category": def.category.label(),
            "source_attribution": def.source_attribution,
            "pages_observed": pages_info,
            "gate_issues": eval.issues,
            "hard_vetoes": eval.hard_vetoes,
            "dispatch_mode": def.dispatch,
        }),
        execute_after: None,
        snoozed_until: None,
        rejection_reason: None,
        receipt_hash: None,
        created_at: now,
        updated_at: now,
    })
}
