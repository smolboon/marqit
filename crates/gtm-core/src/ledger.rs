use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum CredentialTier {
    WorkspaceCustomEndpoint,
    WorkspaceByokSecret,
    VerifiedFreePublicRoute,
    PlatformPooledKey,
}

impl CredentialTier {
    pub fn label(self) -> &'static str {
        match self {
            Self::WorkspaceCustomEndpoint => "Tier 1 · Custom ($0)",
            Self::WorkspaceByokSecret => "Tier 2 · BYOK ($0)",
            Self::VerifiedFreePublicRoute => "Tier 3 · Keyless ($0)",
            Self::PlatformPooledKey => "Tier 4 · Pooled (0% Markup)",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReceiptLine {
    pub id: Uuid,
    pub workspace_id: Uuid,
    pub label: String,
    pub tier: CredentialTier,
    pub cost_micro_usd: i64, // 1 USD = 1_000_000 micro-USD
    pub created_at: DateTime<Utc>,
}

impl ReceiptLine {
    pub fn formatted_usd(&self) -> String {
        format_micro_usd(self.cost_micro_usd)
    }
}

pub fn format_micro_usd(micro: i64) -> String {
    let neg = if micro < 0 { "-" } else { "" };
    let abs = micro.unsigned_abs();
    let dollars = abs / 1_000_000;
    let ten_thousandths = (abs % 1_000_000) / 100;
    format!("{neg}${dollars}.{ten_thousandths:04}")
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ThermalReceipt {
    pub workspace_id: Uuid,
    pub lines: Vec<ReceiptLine>,
    pub subtotal_micro_usd: i64,
    pub markup_micro_usd: i64, // Always 0 (0% data markup invariant)
    pub total_micro_usd: i64,
    pub total_formatted: String,
}

impl ThermalReceipt {
    pub fn from_lines(workspace_id: Uuid, lines: Vec<ReceiptLine>) -> Self {
        let subtotal: i64 = lines.iter().map(|l| l.cost_micro_usd).sum();
        Self {
            workspace_id,
            lines,
            subtotal_micro_usd: subtotal,
            markup_micro_usd: 0,
            total_micro_usd: subtotal,
            total_formatted: format_micro_usd(subtotal),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WalletSnapshot {
    pub workspace_id: Uuid,
    pub balance_micro_usd: i64,
    pub reserved_micro_usd: i64,
    pub daily_spent_micro_usd: i64,
    pub daily_hard_cap_micro_usd: i64,
    pub available_micro_usd: i64,
    pub available_formatted: String,
    pub daily_cap_formatted: String,
}
