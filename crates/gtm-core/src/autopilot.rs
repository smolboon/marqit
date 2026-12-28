use crate::brand_dna::{BrandDna, VisualTokens};
use crate::error::{GtmError, GtmResult};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;
use uuid::Uuid;

pub fn sha256_hex(input: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(input);
    hex::encode(hasher.finalize())
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum AutonomyLevel {
    CoPilot,
    GuardedAutopilot,
    FullAutopilot,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ActionRiskTier {
    Tier1AutonomousSafe,
    Tier2GatedExternal,
    AlwaysEscalate,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum DispatchMode {
    ReadOnly,
    CopyAndOpen,
    CodePrDraft,
    CmsDraftWrite,
    ApiAfterApproval,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ExecutionStatus {
    Done,
    DoneWithConcerns,
    NeedsInput,
    Blocked,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum AuditorVerdict {
    Ship,
    Fix,
    Block,
    Undecided,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ScoreState {
    Scored,
    PartialTechnicalOnly,
    NotScored,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum CardState {
    Drafting,
    PendingReview,
    AutoApproveScheduled,
    ApprovedGraceBuffer,
    Executing,
    DraftWritten,
    Published,
    Snoozed,
    Rejected,
    BlockedByGate,
    RolledBack,
}

impl CardState {
    pub fn can_transition_to(self, next: Self) -> bool {
        use CardState::*;
        matches!(
            (self, next),
            (Drafting, PendingReview | AutoApproveScheduled | BlockedByGate)
                | (
                    PendingReview,
                    ApprovedGraceBuffer | Snoozed | Rejected | BlockedByGate
                )
                | (
                    AutoApproveScheduled,
                    ApprovedGraceBuffer | PendingReview | Rejected
                )
                | (Snoozed, PendingReview | Rejected)
                | (BlockedByGate, Drafting | PendingReview | Rejected)
                | (ApprovedGraceBuffer, Executing | PendingReview | Published | DraftWritten)
                | (Executing, DraftWritten | Published | BlockedByGate)
                | (DraftWritten, ApprovedGraceBuffer | Published | RolledBack)
                | (Published, RolledBack)
        )
    }

    pub fn try_transition(self, next: Self) -> GtmResult<Self> {
        if self.can_transition_to(next) {
            Ok(next)
        } else {
            Err(GtmError::IllegalTransition(format!(
                "cannot move ActionCard from {:?} to {:?}",
                self, next
            )))
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReadinessScorecard {
    pub aeo_technical_score: Option<u8>,
    pub aeo_overall_score: Option<u8>,
    pub aeo_interval: (u8, u8),
    pub aeo_state: ScoreState,
    pub seo_score: Option<u8>,
    pub seo_state: ScoreState,
    pub gtm_score: Option<u8>,
    pub gtm_state: ScoreState,
    pub verdict: AuditorVerdict,
    pub veto_reasons: Vec<String>,
    pub top_gaps: Vec<String>,
    pub advisory: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ActionCard {
    pub id: Uuid,
    pub workspace_id: Uuid,
    pub skill_slug: String,
    pub channel: String,
    pub title: String,
    pub summary: String,
    pub impact_rank: u8,
    pub risk_tier: ActionRiskTier,
    pub dispatch_mode: DispatchMode,
    pub state: CardState,
    pub verdict: AuditorVerdict,
    pub brand_voice_score: u8,
    pub anti_slop_score: u8,
    pub estimated_cost_micro_usd: i64,
    pub idempotency_key: String,
    pub artifact_sha256: String,
    pub preview_markdown: String,
    pub preview_payload: serde_json::Value,
    pub execute_after: Option<DateTime<Utc>>,
    pub snoozed_until: Option<DateTime<Utc>>,
    pub rejection_reason: Option<String>,
    pub receipt_hash: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "status", rename_all = "snake_case")]
pub enum CircuitBreakerState {
    Closed,
    Open {
        reason: String,
        tripped_at: DateTime<Utc>,
        affected_channel: Option<String>,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AutopilotPolicy {
    pub workspace_id: Uuid,
    pub default_level: AutonomyLevel,
    pub channel_overrides: BTreeMap<String, AutonomyLevel>,
    pub daily_spend_cap_micro_usd: i64,
    pub max_budget_shift_pct: u8, // Hard invariant: <= 20
    pub max_daily_sends: u32,
    pub min_brand_voice_score: u8,
    pub grace_buffer_secs: u64,
    pub autopilot_halted: bool,
    pub circuit_breaker: CircuitBreakerState,
    pub updated_at: DateTime<Utc>,
}

impl AutopilotPolicy {
    pub fn default_for(workspace_id: Uuid) -> Self {
        let mut overrides = BTreeMap::new();
        overrides.insert("aeo".into(), AutonomyLevel::GuardedAutopilot);
        overrides.insert("seo".into(), AutonomyLevel::GuardedAutopilot);
        overrides.insert("ugc".into(), AutonomyLevel::CoPilot);
        overrides.insert("lifecycle".into(), AutonomyLevel::CoPilot);
        overrides.insert("community".into(), AutonomyLevel::CoPilot);
        overrides.insert("paid_ads".into(), AutonomyLevel::CoPilot);

        Self {
            workspace_id,
            default_level: AutonomyLevel::CoPilot,
            channel_overrides: overrides,
            daily_spend_cap_micro_usd: 15_000_000, // $15.00 default cap
            max_budget_shift_pct: 20,
            max_daily_sends: 50,
            min_brand_voice_score: 80,
            grace_buffer_secs: 45,
            autopilot_halted: false,
            circuit_breaker: CircuitBreakerState::Closed,
            updated_at: Utc::now(),
        }
    }

    pub fn is_halted(&self) -> bool {
        self.autopilot_halted || matches!(self.circuit_breaker, CircuitBreakerState::Open { .. })
    }

    pub fn validate(&self) -> GtmResult<()> {
        if self.max_budget_shift_pct > 20 {
            return Err(GtmError::Validation(
                "max_budget_shift_pct cannot exceed hard safety limit of 20%".into(),
            ));
        }
        if self.daily_spend_cap_micro_usd < 0 {
            return Err(GtmError::Validation(
                "daily_spend_cap_micro_usd cannot be negative".into(),
            ));
        }
        Ok(())
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CryptographicActionReceipt {
    pub receipt_id: Uuid,
    pub workspace_id: Uuid,
    pub action_card_id: Uuid,
    pub idempotency_key: String,
    pub input_sha256: String,
    pub output_sha256: String,
    pub prev_receipt_hash: String,
    pub receipt_hash: String,
    pub gate_verdict: AuditorVerdict,
    pub approver_actor: String,
    pub cost_micro_usd: i64,
    pub executed_at: DateTime<Utc>,
}

#[derive(Debug, Clone)]
pub struct ActionReceiptInput {
    pub workspace_id: Uuid,
    pub action_card_id: Uuid,
    pub idempotency_key: String,
    pub input_sha256: String,
    pub output_sha256: String,
    pub gate_verdict: AuditorVerdict,
    pub approver_actor: String,
    pub cost_micro_usd: i64,
}

impl CryptographicActionReceipt {
    pub fn build(input: ActionReceiptInput, prev_receipt_hash: String) -> Self {
        let receipt_id = Uuid::now_v7();
        let executed_at = Utc::now();
        let preimage = format!(
            "{receipt_id}|{}|{}|{}|{}|{}|{prev_receipt_hash}|{:?}|{}|{}|{}",
            input.workspace_id,
            input.action_card_id,
            input.idempotency_key,
            input.input_sha256,
            input.output_sha256,
            input.gate_verdict,
            input.approver_actor,
            input.cost_micro_usd,
            executed_at.to_rfc3339()
        );
        let receipt_hash = sha256_hex(preimage.as_bytes());
        Self {
            receipt_id,
            workspace_id: input.workspace_id,
            action_card_id: input.action_card_id,
            idempotency_key: input.idempotency_key,
            input_sha256: input.input_sha256,
            output_sha256: input.output_sha256,
            prev_receipt_hash,
            receipt_hash,
            gate_verdict: input.gate_verdict,
            approver_actor: input.approver_actor,
            cost_micro_usd: input.cost_micro_usd,
            executed_at,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "payload", rename_all = "snake_case")]
pub enum OnboardingSseEvent {
    SessionStarted {
        session_id: Uuid,
        workspace_id: Uuid,
        domain: String,
        budget_secs: u16,
    },
    VisualTokensReady {
        tokens: VisualTokens,
        page_title: String,
    },
    CrawlProgress {
        pages_fetched: u32,
        sitemap_urls: u32,
        stack: Vec<String>,
        live_fetched: bool,
    },
    TechnicalAuditReady {
        aeo_technical: Option<u8>,
        seo_score: u8,
        vetoes: Vec<String>,
    },
    BrandDnaDraftReady {
        brand_dna: Box<BrandDna>,
    },
    ScorecardFinalized {
        scorecard: ReadinessScorecard,
    },
    ActionCardSeeded {
        card_id: Uuid,
        title: String,
        channel: String,
        seeded_count: u32,
        target_count: u32,
    },
    OnboardingCompleted {
        workspace_id: Uuid,
        total_cards: u32,
        elapsed_ms: u64,
    },
    StageDegraded {
        stage: String,
        reason: String,
        fallback_applied: String,
    },
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn card_state_transitions_enforce_fsm() {
        assert!(CardState::PendingReview.can_transition_to(CardState::ApprovedGraceBuffer));
        assert!(CardState::ApprovedGraceBuffer.can_transition_to(CardState::PendingReview)); // Undo
        assert!(!CardState::Rejected.can_transition_to(CardState::Published));
        assert!(!CardState::BlockedByGate.can_transition_to(CardState::Published));
    }

    #[test]
    fn policy_enforces_20pct_budget_shift_cap() {
        let mut p = AutopilotPolicy::default_for(Uuid::now_v7());
        assert!(p.validate().is_ok());
        p.max_budget_shift_pct = 25;
        assert!(p.validate().is_err());
    }
}
