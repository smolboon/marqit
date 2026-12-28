use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "snake_case")]
pub enum ScoreDimension {
    Fit,
    Intent,
    Engagement,
    CreatorAffinity,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum DncReason {
    Unsubscribed,
    HardBounced,
    SoftBounceExhausted,
    Complained,
    Manual,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ManualOverride {
    None,
    Pinned,
    Excluded,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Contact {
    pub id: Uuid,
    pub workspace_id: Uuid,
    pub email: String,
    pub name: Option<String>,
    pub company_domain: Option<String>,
    pub stage_weight: i16,
    pub timezone: String,
    pub attrs: serde_json::Value,
    pub scores: ContactScores,
    pub suppressed_channels: Vec<String>,
    pub last_active_at: DateTime<Utc>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct ContactScores {
    pub fit: i32,
    pub intent: i32,
    pub engagement: i32,
    pub creator_affinity: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FrequencyRule {
    pub workspace_id: Uuid,
    pub channel: String,
    pub max_count: u16,
    pub window_days: u16,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BotRatioAssessment {
    pub points: u8,
    pub is_suspected_bot: bool,
    pub reasons: Vec<String>,
}

/// Clean-room 3-signal bot ratio filter preventing email security scanners
/// (Proofpoint, Mimecast, Apple MPP pre-fetchers) from triggering false campaign branches.
pub fn evaluate_bot_ratio(
    seconds_since_send: i64,
    user_agent: &str,
    is_known_scanner_cidr: bool,
) -> BotRatioAssessment {
    let mut points = 0u8;
    let mut reasons = Vec::new();
    let ua = user_agent.to_ascii_lowercase();

    if seconds_since_send < 2 {
        points += 1;
        reasons.push(format!("sub-2s hit delta ({seconds_since_send}s)"));
    }
    if is_known_scanner_cidr {
        points += 1;
        reasons.push("known datacenter/security scanner CIDR".into());
    }
    if ua.contains("bot")
        || ua.contains("crawler")
        || ua.contains("proofpoint")
        || ua.contains("mimecast")
        || ua.contains("barracuda")
        || ua.contains("headless")
        || ua.is_empty()
    {
        points += 1;
        reasons.push("automated/scanner user-agent".into());
    }

    BotRatioAssessment {
        points,
        is_suspected_bot: points >= 2,
        reasons,
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BlueprintStep {
    pub step_id: String,
    pub kind: String, // action | decision | delay | condition
    pub title: String,
    pub timing: String,
    pub guardrails: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LifecycleBlueprint {
    pub id: Uuid,
    pub workspace_id: Uuid,
    pub slug: String,
    pub name: String,
    pub trigger_summary: String,
    pub status: String, // staged | armed | paused
    pub allow_restart: bool,
    pub steps: Vec<BlueprintStep>,
    pub updated_at: DateTime<Utc>,
}

/// Generates the 4 zero-config clean-room lifecycle blueprints hydrated from Brand DNA.
pub fn default_blueprints(workspace_id: Uuid, brand_name: &str) -> Vec<LifecycleBlueprint> {
    let now = Utc::now();
    vec![
        LifecycleBlueprint {
            id: Uuid::now_v7(),
            workspace_id,
            slug: "bp_welcome_v1".into(),
            name: format!("{brand_name} — Welcome & First Value"),
            trigger_summary: "On signup or instant audit claim (allow_restart: false)".into(),
            status: "staged".into(),
            allow_restart: false,
            steps: vec![
                BlueprintStep {
                    step_id: "t0_welcome".into(),
                    kind: "action".into(),
                    title: "Send Welcome + Brand DNA Quickstart".into(),
                    timing: "Immediate (T+0m)".into(),
                    guardrails: vec!["DNC fail-closed".into(), "RFC 8058 One-Click Unsubscribe".into()],
                },
                BlueprintStep {
                    step_id: "d1_engaged".into(),
                    kind: "decision".into(),
                    title: "Wait for non-bot Click or /docs visit".into(),
                    timing: "48h timeout window".into(),
                    guardrails: vec!["BotRatioFilter (<2s/scanner ignored)".into()],
                },
                BlueprintStep {
                    step_id: "t2_founder_note".into(),
                    kind: "action".into(),
                    title: "Plain-text Founder Check-in + 1-Click Micro-Poll".into(),
                    timing: "Peak-optimized local hour (on timeout)".into(),
                    guardrails: vec!["Max 2 touches / 7d cap".into()],
                },
            ],
            updated_at: now,
        },
        LifecycleBlueprint {
            id: Uuid::now_v7(),
            workspace_id,
            slug: "bp_activation_v1".into(),
            name: format!("{brand_name} — 60s Aha Activation"),
            trigger_summary: "Segment: SignedUp_NotActivated (>4h without aha_event)".into(),
            status: "staged".into(),
            allow_restart: false,
            steps: vec![
                BlueprintStep {
                    step_id: "t4h_quickstart".into(),
                    kind: "action".into(),
                    title: "Send Personalized 60-Second Quickstart".into(),
                    timing: "T+4h".into(),
                    guardrails: vec!["Auto-exit on aha_event".into()],
                },
                BlueprintStep {
                    step_id: "d2_aha".into(),
                    kind: "decision".into(),
                    title: "Wait for aha_event webhook".into(),
                    timing: "48h timeout -> branch to friction-buster or proof case study".into(),
                    guardrails: vec!["Frequency deferral queue".into()],
                },
            ],
            updated_at: now,
        },
        LifecycleBlueprint {
            id: Uuid::now_v7(),
            workspace_id,
            slug: "bp_winback_v1".into(),
            name: format!("{brand_name} — 21-Day Winback & Sunset"),
            trigger_summary: "Segment: Dormant_21d (90d rotation cooldown)".into(),
            status: "staged".into(),
            allow_restart: true,
            steps: vec![
                BlueprintStep {
                    step_id: "w1_digest".into(),
                    kind: "action".into(),
                    title: "Send 'What Shipped Since You Left' Auto-Digest".into(),
                    timing: "Peak-optimized window".into(),
                    guardrails: vec!["Pulls real shipped SEO/AEO/product wins".into()],
                },
                BlueprintStep {
                    step_id: "w2_sunset".into(),
                    kind: "decision".into(),
                    title: "Non-bot click/session within 5d else Deliverability Sunset".into(),
                    timing: "5d -> 1-click frequency preference or auto-suppress".into(),
                    guardrails: vec!["Protects sender domain (<2% bounce ceiling)".into()],
                },
            ],
            updated_at: now,
        },
        LifecycleBlueprint {
            id: Uuid::now_v7(),
            workspace_id,
            slug: "bp_creator_nurture_v1".into(),
            name: format!("{brand_name} — Creator & UGC Nurture"),
            trigger_summary: "Segment: Creator_Discovered or Storefront Inquiry".into(),
            status: "staged".into(),
            allow_restart: true,
            steps: vec![
                BlueprintStep {
                    step_id: "c1_brief".into(),
                    kind: "action".into(),
                    title: "Send Personalized Brief Invite + Trackable Shortlink".into(),
                    timing: "T+0 (after 1-click approval)".into(),
                    guardrails: vec!["Max 1 outreach / 7d per creator".into(), "FTC #ad attached".into()],
                },
                BlueprintStep {
                    step_id: "c2_accept".into(),
                    kind: "decision".into(),
                    title: "Wait for BriefAccepted -> Auto-Provision UTM & Promo Code".into(),
                    timing: "72h window -> 1 polite follow-up -> halt on reply/DNC".into(),
                    guardrails: vec!["Instant stop on reply or DNC".into()],
                },
            ],
            updated_at: now,
        },
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bot_ratio_blocks_sub2s_scanner_clicks() {
        let bot = evaluate_bot_ratio(1, "Proofpoint URL Defense Bot", true);
        assert!(bot.is_suspected_bot);
        assert_eq!(bot.points, 3);

        let human = evaluate_bot_ratio(120, "Mozilla/5.0 (Macintosh; Intel Mac OS X)", false);
        assert!(!human.is_suspected_bot);
        assert_eq!(human.points, 0);
    }
}
