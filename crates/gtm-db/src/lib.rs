use chrono::{DateTime, Utc};
use gtm_core::{
    ActionCard, ActionReceiptInput, ActionRiskTier, AuditorVerdict, AutopilotPolicy, BrandDna,
    CardState, CircuitBreakerState, Contact, ContactScores, CredentialTier,
    CryptographicActionReceipt, DispatchMode, DncReason, GtmError, GtmResult, LifecycleBlueprint,
    OnboardingSseEvent, ReceiptLine, ThermalReceipt, WalletSnapshot, format_micro_usd, sha256_hex,
};
use rusqlite::{Connection, OptionalExtension, params};
use serde::{Deserialize, Serialize};
use std::path::Path;
use std::sync::{Arc, Mutex};
use uuid::Uuid;

const MIGRATION_0001: &str = include_str!("../migrations/0001_init.sql");

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WorkspaceSummary {
    pub id: Uuid,
    pub domain: String,
    pub brand_name: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EscrowSummary {
    pub workspace_id: Uuid,
    pub brand_wallet_cents: i64,
    pub deal_escrow_cents: i64,
    pub creator_payable_cents: i64,
    pub platform_markup_cents: i64,
}

#[derive(Clone)]
pub struct DbPool {
    conn: Arc<Mutex<Connection>>,
}

pub struct CreatorDealRecord<'a> {
    pub id: Uuid,
    pub workspace_id: Uuid,
    pub creator_handle: &'a str,
    pub channel: &'a str,
    pub status: &'a str,
    pub agreed_total_cents: i64,
    pub deal_json: &'a serde_json::Value,
}

impl DbPool {
    pub fn open_file(path: impl AsRef<Path>) -> GtmResult<Self> {
        if let Some(parent) = path.as_ref().parent()
            && !parent.as_os_str().is_empty()
        {
            std::fs::create_dir_all(parent)
                .map_err(|e| GtmError::Storage(format!("create db dir failed: {e}")))?;
        }
        let conn = Connection::open(path)
            .map_err(|e| GtmError::Storage(format!("open sqlite failed: {e}")))?;
        Self::init(conn)
    }

    pub fn open_in_memory() -> GtmResult<Self> {
        let conn = Connection::open_in_memory()
            .map_err(|e| GtmError::Storage(format!("open in-memory sqlite failed: {e}")))?;
        Self::init(conn)
    }

    fn init(conn: Connection) -> GtmResult<Self> {
        conn.execute_batch(
            "PRAGMA journal_mode = WAL;
             PRAGMA synchronous = NORMAL;
             PRAGMA foreign_keys = ON;
             PRAGMA busy_timeout = 5000;",
        )
        .map_err(|e| GtmError::Storage(format!("pragma init failed: {e}")))?;

        let pool = Self {
            conn: Arc::new(Mutex::new(conn)),
        };
        pool.migrate()?;
        Ok(pool)
    }

    fn with_conn<T>(&self, f: impl FnOnce(&mut Connection) -> GtmResult<T>) -> GtmResult<T> {
        let mut guard = self
            .conn
            .lock()
            .map_err(|_| GtmError::Storage("sqlite mutex poisoned".into()))?;
        f(&mut guard)
    }

    fn migrate(&self) -> GtmResult<()> {
        let hash = sha256_hex(MIGRATION_0001.as_bytes());
        self.with_conn(|conn| {
            let tx = conn
                .transaction()
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            tx.execute_batch(MIGRATION_0001)
                .map_err(|e| GtmError::Storage(format!("migration 0001 failed: {e}")))?;
            let existing: Option<String> = tx
                .query_row(
                    "SELECT sha256 FROM _schema_migrations WHERE version = 1",
                    [],
                    |r| r.get(0),
                )
                .optional()
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            if let Some(prev) = existing {
                if prev != hash {
                    return Err(GtmError::Storage(
                        "schema migration 0001 checksum mismatch".into(),
                    ));
                }
            } else {
                tx.execute(
                    "INSERT INTO _schema_migrations (version, name, sha256, applied_at) VALUES (?1, ?2, ?3, ?4)",
                    params![1, "0001_init", hash, Utc::now().to_rfc3339()],
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            }
            tx.commit().map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(())
        })
    }

    // ---- Workspaces & Brand DNA ----

    pub fn upsert_workspace(&self, domain: &str, brand_name: &str) -> GtmResult<WorkspaceSummary> {
        let domain_norm = domain.trim().to_ascii_lowercase();
        let now = Utc::now();
        self.with_conn(|conn| {
            let existing: Option<(String, String)> = conn
                .query_row(
                    "SELECT id, created_at FROM workspaces WHERE domain = ?1",
                    params![&domain_norm],
                    |r| Ok((r.get(0)?, r.get(1)?)),
                )
                .optional()
                .map_err(|e| GtmError::Storage(e.to_string()))?;

            if let Some((id_str, created_str)) = existing {
                conn.execute(
                    "UPDATE workspaces SET brand_name = ?1, updated_at = ?2 WHERE id = ?3",
                    params![brand_name, now.to_rfc3339(), &id_str],
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;
                let id = Uuid::parse_str(&id_str)
                    .map_err(|e| GtmError::Storage(e.to_string()))?;
                let created_at = DateTime::parse_from_rfc3339(&created_str)
                    .map(|dt| dt.with_timezone(&Utc))
                    .unwrap_or(now);
                Ok(WorkspaceSummary {
                    id,
                    domain: domain_norm,
                    brand_name: brand_name.to_string(),
                    created_at,
                    updated_at: now,
                })
            } else {
                let id = Uuid::now_v7();
                conn.execute(
                    "INSERT INTO workspaces (id, domain, brand_name, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5)",
                    params![
                        id.to_string(),
                        &domain_norm,
                        brand_name,
                        now.to_rfc3339(),
                        now.to_rfc3339()
                    ],
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;

                // Seed default wallet ($2.00 free starter credit = 2_000_000 micro-USD, $15/day hard cap)
                conn.execute(
                    "INSERT INTO workspace_wallets (workspace_id, balance_micro_usd, reserved_micro_usd, daily_spent_micro_usd, daily_reserved_micro_usd, daily_hard_cap_micro_usd, updated_at)
                     VALUES (?1, ?2, 0, 0, 0, ?3, ?4)",
                    params![id.to_string(), 2_000_000i64, 15_000_000i64, now.to_rfc3339()],
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;

                // Seed default Trust Ladder policy
                let policy = AutopilotPolicy::default_for(id);
                let pjson = serde_json::to_string(&policy)
                    .map_err(|e| GtmError::Storage(e.to_string()))?;
                conn.execute(
                    "INSERT INTO autopilot_policies (workspace_id, policy_json, updated_at) VALUES (?1, ?2, ?3)",
                    params![id.to_string(), pjson, now.to_rfc3339()],
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;

                Ok(WorkspaceSummary {
                    id,
                    domain: domain_norm,
                    brand_name: brand_name.to_string(),
                    created_at: now,
                    updated_at: now,
                })
            }
        })
    }

    pub fn list_workspaces(&self) -> GtmResult<Vec<WorkspaceSummary>> {
        self.with_conn(|conn| {
            let mut stmt = conn
                .prepare("SELECT id, domain, brand_name, created_at, updated_at FROM workspaces ORDER BY updated_at DESC")
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let rows = stmt
                .query_map([], |r| {
                    let id_s: String = r.get(0)?;
                    let domain: String = r.get(1)?;
                    let brand_name: String = r.get(2)?;
                    let c_s: String = r.get(3)?;
                    let u_s: String = r.get(4)?;
                    Ok((id_s, domain, brand_name, c_s, u_s))
                })
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let mut out = Vec::new();
            for row in rows {
                let (id_s, domain, brand_name, c_s, u_s) =
                    row.map_err(|e| GtmError::Storage(e.to_string()))?;
                if let Ok(id) = Uuid::parse_str(&id_s) {
                    out.push(WorkspaceSummary {
                        id,
                        domain,
                        brand_name,
                        created_at: DateTime::parse_from_rfc3339(&c_s)
                            .map(|d| d.with_timezone(&Utc))
                            .unwrap_or_else(|_| Utc::now()),
                        updated_at: DateTime::parse_from_rfc3339(&u_s)
                            .map(|d| d.with_timezone(&Utc))
                            .unwrap_or_else(|_| Utc::now()),
                    });
                }
            }
            Ok(out)
        })
    }

    pub fn save_brand_dna(&self, dna: &BrandDna) -> GtmResult<u32> {
        self.with_conn(|conn| {
            let max_v: i64 = conn
                .query_row(
                    "SELECT COALESCE(MAX(version), 0) FROM brand_dna_versions WHERE workspace_id = ?1",
                    params![dna.workspace_id.to_string()],
                    |r| r.get(0),
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let next_v = (max_v + 1) as u32;
            let mut versioned = dna.clone();
            versioned.version = next_v;
            versioned.updated_at = Utc::now();
            let json = serde_json::to_string(&versioned)
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            conn.execute(
                "INSERT INTO brand_dna_versions (id, workspace_id, version, dna_json, created_at) VALUES (?1, ?2, ?3, ?4, ?5)",
                params![
                    Uuid::now_v7().to_string(),
                    dna.workspace_id.to_string(),
                    next_v as i64,
                    json,
                    versioned.updated_at.to_rfc3339()
                ],
            )
            .map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(next_v)
        })
    }

    pub fn get_latest_brand_dna(&self, workspace_id: Uuid) -> GtmResult<Option<BrandDna>> {
        self.with_conn(|conn| {
            let json: Option<String> = conn
                .query_row(
                    "SELECT dna_json FROM brand_dna_versions WHERE workspace_id = ?1 ORDER BY version DESC LIMIT 1",
                    params![workspace_id.to_string()],
                    |r| r.get(0),
                )
                .optional()
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            match json {
                Some(j) => serde_json::from_str(&j)
                    .map(Some)
                    .map_err(|e| GtmError::Storage(e.to_string())),
                None => Ok(None),
            }
        })
    }

    // ---- Onboarding SSE Replay ----

    pub fn create_onboarding_session(&self, session_id: Uuid, workspace_id: Uuid, domain: &str) -> GtmResult<()> {
        self.with_conn(|conn| {
            conn.execute(
                "INSERT INTO onboarding_sessions (id, workspace_id, domain, status, created_at) VALUES (?1, ?2, ?3, 'running', ?4)",
                params![session_id.to_string(), workspace_id.to_string(), domain, Utc::now().to_rfc3339()],
            )
            .map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(())
        })
    }

    pub fn append_onboarding_event(&self, session_id: Uuid, event: &OnboardingSseEvent) -> GtmResult<i64> {
        let json = serde_json::to_string(event).map_err(|e| GtmError::Storage(e.to_string()))?;
        let ev_type = match event {
            OnboardingSseEvent::SessionStarted { .. } => "session_started",
            OnboardingSseEvent::VisualTokensReady { .. } => "visual_tokens_ready",
            OnboardingSseEvent::CrawlProgress { .. } => "crawl_progress",
            OnboardingSseEvent::TechnicalAuditReady { .. } => "technical_audit_ready",
            OnboardingSseEvent::BrandDnaDraftReady { .. } => "brand_dna_draft_ready",
            OnboardingSseEvent::ScorecardFinalized { .. } => "scorecard_finalized",
            OnboardingSseEvent::ActionCardSeeded { .. } => "action_card_seeded",
            OnboardingSseEvent::OnboardingCompleted { .. } => "onboarding_completed",
            OnboardingSseEvent::StageDegraded { .. } => "stage_degraded",
        };
        self.with_conn(|conn| {
            conn.execute(
                "INSERT INTO onboarding_events (session_id, event_type, payload_json, created_at) VALUES (?1, ?2, ?3, ?4)",
                params![session_id.to_string(), ev_type, json, Utc::now().to_rfc3339()],
            )
            .map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(conn.last_insert_rowid())
        })
    }

    pub fn list_onboarding_events(&self, session_id: Uuid, after_seq: i64) -> GtmResult<Vec<(i64, OnboardingSseEvent)>> {
        self.with_conn(|conn| {
            let mut stmt = conn
                .prepare("SELECT seq, payload_json FROM onboarding_events WHERE session_id = ?1 AND seq > ?2 ORDER BY seq ASC")
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let rows = stmt
                .query_map(params![session_id.to_string(), after_seq], |r| {
                    Ok((r.get::<_, i64>(0)?, r.get::<_, String>(1)?))
                })
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let mut out = Vec::new();
            for row in rows {
                let (seq, json) = row.map_err(|e| GtmError::Storage(e.to_string()))?;
                let evt: OnboardingSseEvent = serde_json::from_str(&json)
                    .map_err(|e| GtmError::Storage(e.to_string()))?;
                out.push((seq, evt));
            }
            Ok(out)
        })
    }

    // ---- Action Cards & Triage Queue ----

    pub fn upsert_action_card(&self, card: &ActionCard) -> GtmResult<()> {
        self.with_conn(|conn| {
            let risk_s = serde_json::to_string(&card.risk_tier).unwrap_or_default();
            let disp_s = serde_json::to_string(&card.dispatch_mode).unwrap_or_default();
            let state_s = serde_json::to_string(&card.state).unwrap_or_default();
            let verd_s = serde_json::to_string(&card.verdict).unwrap_or_default();
            let payload_s = serde_json::to_string(&card.preview_payload).unwrap_or_else(|_| "{}".into());

            conn.execute(
                "INSERT INTO action_cards (
                    id, workspace_id, skill_slug, channel, title, summary, impact_rank,
                    risk_tier, dispatch_mode, state, verdict, brand_voice_score, anti_slop_score,
                    estimated_cost_micro_usd, idempotency_key, artifact_sha256, preview_markdown,
                    preview_payload_json, execute_after, snoozed_until, rejection_reason, receipt_hash,
                    created_at, updated_at
                ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,?21,?22,?23,?24)
                ON CONFLICT(idempotency_key) DO UPDATE SET
                    title = excluded.title,
                    summary = excluded.summary,
                    verdict = excluded.verdict,
                    brand_voice_score = excluded.brand_voice_score,
                    anti_slop_score = excluded.anti_slop_score,
                    artifact_sha256 = excluded.artifact_sha256,
                    preview_markdown = excluded.preview_markdown,
                    preview_payload_json = excluded.preview_payload_json,
                    updated_at = excluded.updated_at",
                params![
                    card.id.to_string(),
                    card.workspace_id.to_string(),
                    &card.skill_slug,
                    &card.channel,
                    &card.title,
                    &card.summary,
                    card.impact_rank as i64,
                    risk_s,
                    disp_s,
                    state_s,
                    verd_s,
                    card.brand_voice_score as i64,
                    card.anti_slop_score as i64,
                    card.estimated_cost_micro_usd,
                    &card.idempotency_key,
                    &card.artifact_sha256,
                    &card.preview_markdown,
                    payload_s,
                    card.execute_after.map(|d| d.to_rfc3339()),
                    card.snoozed_until.map(|d| d.to_rfc3339()),
                    &card.rejection_reason,
                    &card.receipt_hash,
                    card.created_at.to_rfc3339(),
                    card.updated_at.to_rfc3339()
                ],
            )
            .map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(())
        })
    }

    pub fn list_action_cards(&self, workspace_id: Uuid) -> GtmResult<Vec<ActionCard>> {
        self.with_conn(|conn| {
            let mut stmt = conn
                .prepare(
                    "SELECT id, workspace_id, skill_slug, channel, title, summary, impact_rank,
                            risk_tier, dispatch_mode, state, verdict, brand_voice_score, anti_slop_score,
                            estimated_cost_micro_usd, idempotency_key, artifact_sha256, preview_markdown,
                            preview_payload_json, execute_after, snoozed_until, rejection_reason,
                            receipt_hash, created_at, updated_at
                     FROM action_cards WHERE workspace_id = ?1
                     ORDER BY impact_rank ASC, created_at DESC",
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let rows = stmt
                .query_map(params![workspace_id.to_string()], Self::map_action_card)
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let mut out = Vec::new();
            for row in rows {
                out.push(row.map_err(|e| GtmError::Storage(e.to_string()))?);
            }
            Ok(out)
        })
    }

    pub fn get_action_card(&self, workspace_id: Uuid, card_id: Uuid) -> GtmResult<ActionCard> {
        self.with_conn(|conn| {
            conn.query_row(
                "SELECT id, workspace_id, skill_slug, channel, title, summary, impact_rank,
                        risk_tier, dispatch_mode, state, verdict, brand_voice_score, anti_slop_score,
                        estimated_cost_micro_usd, idempotency_key, artifact_sha256, preview_markdown,
                        preview_payload_json, execute_after, snoozed_until, rejection_reason,
                        receipt_hash, created_at, updated_at
                 FROM action_cards WHERE workspace_id = ?1 AND id = ?2",
                params![workspace_id.to_string(), card_id.to_string()],
                Self::map_action_card,
            )
            .optional()
            .map_err(|e| GtmError::Storage(e.to_string()))?
            .ok_or_else(|| GtmError::NotFound(format!("action card {card_id}")))
        })
    }

    pub fn update_action_card_state(&self, card: &ActionCard) -> GtmResult<()> {
        let state_s = serde_json::to_string(&card.state).unwrap_or_default();
        self.with_conn(|conn| {
            conn.execute(
                "UPDATE action_cards SET state = ?1, preview_markdown = ?2, artifact_sha256 = ?3,
                        execute_after = ?4, snoozed_until = ?5, rejection_reason = ?6,
                        receipt_hash = ?7, updated_at = ?8
                 WHERE workspace_id = ?9 AND id = ?10",
                params![
                    state_s,
                    &card.preview_markdown,
                    &card.artifact_sha256,
                    card.execute_after.map(|d| d.to_rfc3339()),
                    card.snoozed_until.map(|d| d.to_rfc3339()),
                    &card.rejection_reason,
                    &card.receipt_hash,
                    card.updated_at.to_rfc3339(),
                    card.workspace_id.to_string(),
                    card.id.to_string(),
                ],
            )
            .map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(())
        })
    }

    fn map_action_card(r: &rusqlite::Row<'_>) -> rusqlite::Result<ActionCard> {
        let id_s: String = r.get(0)?;
        let ws_s: String = r.get(1)?;
        let risk_s: String = r.get(7)?;
        let disp_s: String = r.get(8)?;
        let state_s: String = r.get(9)?;
        let verd_s: String = r.get(10)?;
        let payload_s: String = r.get(17)?;
        let exec_after: Option<String> = r.get(18)?;
        let snooze: Option<String> = r.get(19)?;
        let created_s: String = r.get(22)?;
        let updated_s: String = r.get(23)?;

        Ok(ActionCard {
            id: Uuid::parse_str(&id_s).unwrap_or_else(|_| Uuid::nil()),
            workspace_id: Uuid::parse_str(&ws_s).unwrap_or_else(|_| Uuid::nil()),
            skill_slug: r.get(2)?,
            channel: r.get(3)?,
            title: r.get(4)?,
            summary: r.get(5)?,
            impact_rank: r.get::<_, i64>(6)? as u8,
            risk_tier: serde_json::from_str(&risk_s).unwrap_or(ActionRiskTier::Tier2GatedExternal),
            dispatch_mode: serde_json::from_str(&disp_s).unwrap_or(DispatchMode::CopyAndOpen),
            state: serde_json::from_str(&state_s).unwrap_or(CardState::PendingReview),
            verdict: serde_json::from_str(&verd_s).unwrap_or(AuditorVerdict::Fix),
            brand_voice_score: r.get::<_, i64>(11)? as u8,
            anti_slop_score: r.get::<_, i64>(12)? as u8,
            estimated_cost_micro_usd: r.get(13)?,
            idempotency_key: r.get(14)?,
            artifact_sha256: r.get(15)?,
            preview_markdown: r.get(16)?,
            preview_payload: serde_json::from_str(&payload_s).unwrap_or_else(|_| serde_json::json!({})),
            execute_after: exec_after
                .and_then(|s| DateTime::parse_from_rfc3339(&s).ok())
                .map(|d| d.with_timezone(&Utc)),
            snoozed_until: snooze
                .and_then(|s| DateTime::parse_from_rfc3339(&s).ok())
                .map(|d| d.with_timezone(&Utc)),
            rejection_reason: r.get(20)?,
            receipt_hash: r.get(21)?,
            created_at: DateTime::parse_from_rfc3339(&created_s)
                .map(|d| d.with_timezone(&Utc))
                .unwrap_or_else(|_| Utc::now()),
            updated_at: DateTime::parse_from_rfc3339(&updated_s)
                .map(|d| d.with_timezone(&Utc))
                .unwrap_or_else(|_| Utc::now()),
        })
    }

    // ---- Policy & Kill Switch ----

    pub fn get_policy(&self, workspace_id: Uuid) -> GtmResult<AutopilotPolicy> {
        self.with_conn(|conn| {
            let json: Option<String> = conn
                .query_row(
                    "SELECT policy_json FROM autopilot_policies WHERE workspace_id = ?1",
                    params![workspace_id.to_string()],
                    |r| r.get(0),
                )
                .optional()
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            match json {
                Some(j) => serde_json::from_str(&j).map_err(|e| GtmError::Storage(e.to_string())),
                None => Ok(AutopilotPolicy::default_for(workspace_id)),
            }
        })
    }

    pub fn save_policy(&self, policy: &AutopilotPolicy) -> GtmResult<()> {
        policy.validate()?;
        let json = serde_json::to_string(policy).map_err(|e| GtmError::Storage(e.to_string()))?;
        self.with_conn(|conn| {
            conn.execute(
                "INSERT INTO autopilot_policies (workspace_id, policy_json, updated_at) VALUES (?1, ?2, ?3)
                 ON CONFLICT(workspace_id) DO UPDATE SET policy_json = excluded.policy_json, updated_at = excluded.updated_at",
                params![policy.workspace_id.to_string(), json, Utc::now().to_rfc3339()],
            )
            .map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(())
        })
    }

    /// Global Kill Switch: atomically halts autopilot, moves pending grace-buffer / auto-approve cards back to PendingReview.
    pub fn trigger_kill_switch(&self, workspace_id: Uuid, halted: bool, reason: &str) -> GtmResult<AutopilotPolicy> {
        let mut policy = self.get_policy(workspace_id)?;
        policy.autopilot_halted = halted;
        policy.circuit_breaker = if halted {
            CircuitBreakerState::Open {
                reason: reason.to_string(),
                tripped_at: Utc::now(),
                affected_channel: None,
            }
        } else {
            CircuitBreakerState::Closed
        };
        policy.updated_at = Utc::now();
        self.save_policy(&policy)?;

        if halted {
            let pending_s = serde_json::to_string(&CardState::PendingReview).unwrap_or_default();
            let grace_s = serde_json::to_string(&CardState::ApprovedGraceBuffer).unwrap_or_default();
            let auto_s = serde_json::to_string(&CardState::AutoApproveScheduled).unwrap_or_default();
            self.with_conn(|conn| {
                conn.execute(
                    "UPDATE action_cards SET state = ?1, execute_after = NULL, updated_at = ?2
                     WHERE workspace_id = ?3 AND state IN (?4, ?5)",
                    params![pending_s, Utc::now().to_rfc3339(), workspace_id.to_string(), grace_s, auto_s],
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;
                Ok(())
            })?;
        }

        Ok(policy)
    }

    // ---- Hash-Chained Action Receipts ----

    pub fn append_action_receipt(
        &self,
        input: ActionReceiptInput,
    ) -> GtmResult<CryptographicActionReceipt> {
        self.with_conn(|conn| {
            let prev: String = conn
                .query_row(
                    "SELECT receipt_hash FROM action_receipts WHERE workspace_id = ?1 ORDER BY executed_at DESC LIMIT 1",
                    params![input.workspace_id.to_string()],
                    |r| r.get(0),
                )
                .optional()
                .map_err(|e| GtmError::Storage(e.to_string()))?
                .unwrap_or_else(|| "0".repeat(64));

            let receipt = CryptographicActionReceipt::build(input, prev);
            let verd_s = serde_json::to_string(&receipt.gate_verdict).unwrap_or_default();
            conn.execute(
                "INSERT INTO action_receipts (
                    receipt_id, workspace_id, action_card_id, idempotency_key,
                    input_sha256, output_sha256, prev_receipt_hash, receipt_hash,
                    gate_verdict, approver_actor, cost_micro_usd, executed_at
                ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12)",
                params![
                    receipt.receipt_id.to_string(),
                    receipt.workspace_id.to_string(),
                    receipt.action_card_id.to_string(),
                    &receipt.idempotency_key,
                    &receipt.input_sha256,
                    &receipt.output_sha256,
                    &receipt.prev_receipt_hash,
                    &receipt.receipt_hash,
                    verd_s,
                    &receipt.approver_actor,
                    receipt.cost_micro_usd,
                    receipt.executed_at.to_rfc3339()
                ],
            )
            .map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(receipt)
        })
    }

    pub fn list_action_receipts(&self, workspace_id: Uuid, limit: usize) -> GtmResult<Vec<CryptographicActionReceipt>> {
        self.with_conn(|conn| {
            let mut stmt = conn
                .prepare(
                    "SELECT receipt_id, workspace_id, action_card_id, idempotency_key,
                            input_sha256, output_sha256, prev_receipt_hash, receipt_hash,
                            gate_verdict, approver_actor, cost_micro_usd, executed_at
                     FROM action_receipts WHERE workspace_id = ?1
                     ORDER BY executed_at DESC LIMIT ?2",
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let rows = stmt
                .query_map(params![workspace_id.to_string(), limit as i64], |r| {
                    let verd_s: String = r.get(8)?;
                    let ts_s: String = r.get(11)?;
                    Ok(CryptographicActionReceipt {
                        receipt_id: Uuid::parse_str(&r.get::<_, String>(0)?).unwrap_or_else(|_| Uuid::nil()),
                        workspace_id: Uuid::parse_str(&r.get::<_, String>(1)?).unwrap_or_else(|_| Uuid::nil()),
                        action_card_id: Uuid::parse_str(&r.get::<_, String>(2)?).unwrap_or_else(|_| Uuid::nil()),
                        idempotency_key: r.get(3)?,
                        input_sha256: r.get(4)?,
                        output_sha256: r.get(5)?,
                        prev_receipt_hash: r.get(6)?,
                        receipt_hash: r.get(7)?,
                        gate_verdict: serde_json::from_str(&verd_s).unwrap_or(AuditorVerdict::Ship),
                        approver_actor: r.get(9)?,
                        cost_micro_usd: r.get(10)?,
                        executed_at: DateTime::parse_from_rfc3339(&ts_s)
                            .map(|d| d.with_timezone(&Utc))
                            .unwrap_or_else(|_| Utc::now()),
                    })
                })
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let mut out = Vec::new();
            for row in rows {
                out.push(row.map_err(|e| GtmError::Storage(e.to_string()))?);
            }
            Ok(out)
        })
    }

    // ---- Atomic Micro-USD Wallet & Thermal Receipts ----

    pub fn get_wallet(&self, workspace_id: Uuid) -> GtmResult<WalletSnapshot> {
        self.with_conn(|conn| {
            let (bal, res, spent, cap): (i64, i64, i64, i64) = conn
                .query_row(
                    "SELECT balance_micro_usd, reserved_micro_usd, daily_spent_micro_usd, daily_hard_cap_micro_usd
                     FROM workspace_wallets WHERE workspace_id = ?1",
                    params![workspace_id.to_string()],
                    |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
                )
                .optional()
                .map_err(|e| GtmError::Storage(e.to_string()))?
                .ok_or_else(|| GtmError::NotFound(format!("wallet for {workspace_id}")))?;
            let avail = bal - res;
            Ok(WalletSnapshot {
                workspace_id,
                balance_micro_usd: bal,
                reserved_micro_usd: res,
                daily_spent_micro_usd: spent,
                daily_hard_cap_micro_usd: cap,
                available_micro_usd: avail,
                available_formatted: format_micro_usd(avail),
                daily_cap_formatted: format_micro_usd(cap),
            })
        })
    }

    /// Atomic pre-call micro-USD budget reservation. Fails closed with GtmError::BudgetExceeded (HTTP 402).
    pub fn reserve_micro_usd(&self, workspace_id: Uuid, est_micro_usd: i64) -> GtmResult<i64> {
        if est_micro_usd <= 0 {
            return Ok(self.get_wallet(workspace_id)?.available_micro_usd);
        }
        self.with_conn(|conn| {
            let changed = conn
                .execute(
                    "UPDATE workspace_wallets
                     SET reserved_micro_usd = reserved_micro_usd + ?2,
                         daily_reserved_micro_usd = daily_reserved_micro_usd + ?2,
                         updated_at = ?3
                     WHERE workspace_id = ?1
                       AND (balance_micro_usd - reserved_micro_usd) >= ?2
                       AND (daily_spent_micro_usd + daily_reserved_micro_usd + ?2) <= daily_hard_cap_micro_usd",
                    params![workspace_id.to_string(), est_micro_usd, Utc::now().to_rfc3339()],
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;

            if changed == 0 {
                let avail: i64 = conn
                    .query_row(
                        "SELECT balance_micro_usd - reserved_micro_usd FROM workspace_wallets WHERE workspace_id = ?1",
                        params![workspace_id.to_string()],
                        |r| r.get(0),
                    )
                    .unwrap_or(0);
                return Err(GtmError::BudgetExceeded {
                    available_micro_usd: avail,
                    estimated_micro_usd: est_micro_usd,
                });
            }

            let avail: i64 = conn
                .query_row(
                    "SELECT balance_micro_usd - reserved_micro_usd FROM workspace_wallets WHERE workspace_id = ?1",
                    params![workspace_id.to_string()],
                    |r| r.get(0),
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(avail)
        })
    }

    pub fn settle_micro_usd(
        &self,
        workspace_id: Uuid,
        reserved_micro_usd: i64,
        actual_micro_usd: i64,
        label: &str,
        tier: CredentialTier,
    ) -> GtmResult<ReceiptLine> {
        let now = Utc::now();
        let line = ReceiptLine {
            id: Uuid::now_v7(),
            workspace_id,
            label: label.to_string(),
            tier,
            cost_micro_usd: actual_micro_usd,
            created_at: now,
        };
        let tier_s = serde_json::to_string(&tier).unwrap_or_default();
        self.with_conn(|conn| {
            let tx = conn
                .transaction()
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            if reserved_micro_usd > 0 || actual_micro_usd > 0 {
                tx.execute(
                    "UPDATE workspace_wallets
                     SET balance_micro_usd = balance_micro_usd - ?2,
                         reserved_micro_usd = MAX(0, reserved_micro_usd - ?3),
                         daily_spent_micro_usd = daily_spent_micro_usd + ?2,
                         daily_reserved_micro_usd = MAX(0, daily_reserved_micro_usd - ?3),
                         updated_at = ?4
                     WHERE workspace_id = ?1",
                    params![
                        workspace_id.to_string(),
                        actual_micro_usd,
                        reserved_micro_usd,
                        now.to_rfc3339()
                    ],
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            }
            tx.execute(
                "INSERT INTO thermal_receipt_lines (id, workspace_id, label, tier, cost_micro_usd, created_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                params![
                    line.id.to_string(),
                    workspace_id.to_string(),
                    &line.label,
                    tier_s,
                    line.cost_micro_usd,
                    now.to_rfc3339()
                ],
            )
            .map_err(|e| GtmError::Storage(e.to_string()))?;
            tx.commit().map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(line)
        })
    }

    pub fn get_thermal_receipt(&self, workspace_id: Uuid, limit: usize) -> GtmResult<ThermalReceipt> {
        self.with_conn(|conn| {
            let mut stmt = conn
                .prepare(
                    "SELECT id, workspace_id, label, tier, cost_micro_usd, created_at
                     FROM thermal_receipt_lines WHERE workspace_id = ?1
                     ORDER BY created_at DESC LIMIT ?2",
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let rows = stmt
                .query_map(params![workspace_id.to_string(), limit as i64], |r| {
                    let tier_s: String = r.get(3)?;
                    let ts_s: String = r.get(5)?;
                    Ok(ReceiptLine {
                        id: Uuid::parse_str(&r.get::<_, String>(0)?).unwrap_or_else(|_| Uuid::nil()),
                        workspace_id: Uuid::parse_str(&r.get::<_, String>(1)?).unwrap_or_else(|_| Uuid::nil()),
                        label: r.get(2)?,
                        tier: serde_json::from_str(&tier_s).unwrap_or(CredentialTier::VerifiedFreePublicRoute),
                        cost_micro_usd: r.get(4)?,
                        created_at: DateTime::parse_from_rfc3339(&ts_s)
                            .map(|d| d.with_timezone(&Utc))
                            .unwrap_or_else(|_| Utc::now()),
                    })
                })
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let mut lines = Vec::new();
            for row in rows {
                lines.push(row.map_err(|e| GtmError::Storage(e.to_string()))?);
            }
            Ok(ThermalReceipt::from_lines(workspace_id, lines))
        })
    }

    // ---- Fail-Closed DNC & Contacts ----

    pub fn add_dnc(
        &self,
        workspace_id: Uuid,
        contact_email: &str,
        channel: &str,
        reason: DncReason,
        source_ref: &str,
    ) -> GtmResult<()> {
        let email = contact_email.trim().to_ascii_lowercase();
        let reason_s = serde_json::to_string(&reason).unwrap_or_default();
        self.with_conn(|conn| {
            conn.execute(
                "INSERT INTO dnc_entries (workspace_id, contact_email, channel, reason, source_ref, created_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6)
                 ON CONFLICT(workspace_id, contact_email, channel) DO UPDATE SET
                     reason = excluded.reason, source_ref = excluded.source_ref, created_at = excluded.created_at",
                params![workspace_id.to_string(), email, channel, reason_s, source_ref, Utc::now().to_rfc3339()],
            )
            .map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(())
        })
    }

    /// Fail-closed suppression check: returns true if suppressed on this channel OR globally ("*").
    pub fn is_suppressed(&self, workspace_id: Uuid, contact_email: &str, channel: &str) -> GtmResult<bool> {
        let email = contact_email.trim().to_ascii_lowercase();
        self.with_conn(|conn| {
            let count: i64 = conn
                .query_row(
                    "SELECT COUNT(*) FROM dnc_entries
                     WHERE workspace_id = ?1 AND contact_email = ?2 AND channel IN (?3, '*')",
                    params![workspace_id.to_string(), email, channel],
                    |r| r.get(0),
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(count > 0)
        })
    }

    pub fn list_dnc(&self, workspace_id: Uuid) -> GtmResult<Vec<serde_json::Value>> {
        self.with_conn(|conn| {
            let mut stmt = conn
                .prepare(
                    "SELECT contact_email, channel, reason, created_at
                     FROM dnc_entries WHERE workspace_id = ?1 ORDER BY created_at DESC LIMIT 200",
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let rows = stmt
                .query_map(params![workspace_id.to_string()], |r| {
                    let email: String = r.get(0)?;
                    let channel: String = r.get(1)?;
                    let reason: String = r.get(2)?;
                    let added_at: String = r.get(3)?;
                    Ok(serde_json::json!({
                        "email": email,
                        "channel": channel,
                        "reason": reason.trim_matches('"'),
                        "added_at": added_at
                    }))
                })
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let mut out = Vec::new();
            for row in rows {
                out.push(row.map_err(|e| GtmError::Storage(e.to_string()))?);
            }
            Ok(out)
        })
    }

    pub fn remove_dnc(&self, workspace_id: Uuid, contact_email: &str) -> GtmResult<()> {
        let email = contact_email.trim().to_ascii_lowercase();
        self.with_conn(|conn| {
            conn.execute(
                "DELETE FROM dnc_entries WHERE workspace_id = ?1 AND contact_email = ?2",
                params![workspace_id.to_string(), email],
            )
            .map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(())
        })
    }

    pub fn upsert_contact(&self, contact: &Contact) -> GtmResult<()> {
        let email = contact.email.trim().to_ascii_lowercase();
        let attrs = serde_json::to_string(&contact.attrs).unwrap_or_else(|_| "{}".into());
        self.with_conn(|conn| {
            conn.execute(
                "INSERT INTO contacts (
                    id, workspace_id, email, name, company_domain, stage_weight, timezone, attrs_json,
                    fit_score, intent_score, engagement_score, creator_affinity_score, last_active_at, created_at
                ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14)
                ON CONFLICT(workspace_id, email) DO UPDATE SET
                    name = COALESCE(excluded.name, contacts.name),
                    fit_score = MAX(contacts.fit_score, excluded.fit_score),
                    intent_score = MAX(contacts.intent_score, excluded.intent_score),
                    engagement_score = MAX(contacts.engagement_score, excluded.engagement_score),
                    creator_affinity_score = MAX(contacts.creator_affinity_score, excluded.creator_affinity_score),
                    last_active_at = excluded.last_active_at",
                params![
                    contact.id.to_string(),
                    contact.workspace_id.to_string(),
                    email,
                    &contact.name,
                    &contact.company_domain,
                    contact.stage_weight as i64,
                    &contact.timezone,
                    attrs,
                    contact.scores.fit,
                    contact.scores.intent,
                    contact.scores.engagement,
                    contact.scores.creator_affinity,
                    contact.last_active_at.to_rfc3339(),
                    contact.created_at.to_rfc3339()
                ],
            )
            .map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(())
        })
    }

    pub fn list_contacts(&self, workspace_id: Uuid) -> GtmResult<Vec<Contact>> {
        self.with_conn(|conn| {
            let mut stmt = conn
                .prepare(
                    "SELECT id, workspace_id, email, name, company_domain, stage_weight, timezone, attrs_json,
                            fit_score, intent_score, engagement_score, creator_affinity_score, last_active_at, created_at
                     FROM contacts WHERE workspace_id = ?1 ORDER BY last_active_at DESC LIMIT 100",
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let rows = stmt
                .query_map(params![workspace_id.to_string()], |r| {
                    let attrs_s: String = r.get(7)?;
                    let la_s: String = r.get(12)?;
                    let cr_s: String = r.get(13)?;
                    Ok(Contact {
                        id: Uuid::parse_str(&r.get::<_, String>(0)?).unwrap_or_else(|_| Uuid::nil()),
                        workspace_id: Uuid::parse_str(&r.get::<_, String>(1)?).unwrap_or_else(|_| Uuid::nil()),
                        email: r.get(2)?,
                        name: r.get(3)?,
                        company_domain: r.get(4)?,
                        stage_weight: r.get::<_, i64>(5)? as i16,
                        timezone: r.get(6)?,
                        attrs: serde_json::from_str(&attrs_s).unwrap_or_else(|_| serde_json::json!({})),
                        scores: ContactScores {
                            fit: r.get(8)?,
                            intent: r.get(9)?,
                            engagement: r.get(10)?,
                            creator_affinity: r.get(11)?,
                        },
                        suppressed_channels: Vec::new(),
                        last_active_at: DateTime::parse_from_rfc3339(&la_s)
                            .map(|d| d.with_timezone(&Utc))
                            .unwrap_or_else(|_| Utc::now()),
                        created_at: DateTime::parse_from_rfc3339(&cr_s)
                            .map(|d| d.with_timezone(&Utc))
                            .unwrap_or_else(|_| Utc::now()),
                    })
                })
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let mut contacts = Vec::new();
            for row in rows {
                let mut c = row.map_err(|e| GtmError::Storage(e.to_string()))?;
                let mut dnc_stmt = conn
                    .prepare("SELECT channel FROM dnc_entries WHERE workspace_id = ?1 AND contact_email = ?2")
                    .map_err(|e| GtmError::Storage(e.to_string()))?;
                let chans = dnc_stmt
                    .query_map(params![workspace_id.to_string(), &c.email], |r| r.get::<_, String>(0))
                    .map_err(|e| GtmError::Storage(e.to_string()))?;
                for ch in chans.flatten() {
                    c.suppressed_channels.push(ch);
                }
                contacts.push(c);
            }
            Ok(contacts)
        })
    }

    // ---- Lifecycle Blueprints ----

    pub fn upsert_blueprint(&self, bp: &LifecycleBlueprint) -> GtmResult<()> {
        let steps_json = serde_json::to_string(&bp.steps).map_err(|e| GtmError::Storage(e.to_string()))?;
        self.with_conn(|conn| {
            conn.execute(
                "INSERT INTO lifecycle_blueprints (id, workspace_id, slug, name, trigger_summary, status, allow_restart, steps_json, updated_at)
                 VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)
                 ON CONFLICT(workspace_id, slug) DO UPDATE SET
                    name = excluded.name,
                    trigger_summary = excluded.trigger_summary,
                    status = excluded.status,
                    steps_json = excluded.steps_json,
                    updated_at = excluded.updated_at",
                params![
                    bp.id.to_string(),
                    bp.workspace_id.to_string(),
                    &bp.slug,
                    &bp.name,
                    &bp.trigger_summary,
                    &bp.status,
                    if bp.allow_restart { 1i64 } else { 0i64 },
                    steps_json,
                    bp.updated_at.to_rfc3339()
                ],
            )
            .map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(())
        })
    }

    pub fn list_blueprints(&self, workspace_id: Uuid) -> GtmResult<Vec<LifecycleBlueprint>> {
        self.with_conn(|conn| {
            let mut stmt = conn
                .prepare(
                    "SELECT id, workspace_id, slug, name, trigger_summary, status, allow_restart, steps_json, updated_at
                     FROM lifecycle_blueprints WHERE workspace_id = ?1 ORDER BY slug ASC",
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let rows = stmt
                .query_map(params![workspace_id.to_string()], |r| {
                    let steps_s: String = r.get(7)?;
                    let ts_s: String = r.get(8)?;
                    Ok(LifecycleBlueprint {
                        id: Uuid::parse_str(&r.get::<_, String>(0)?).unwrap_or_else(|_| Uuid::nil()),
                        workspace_id: Uuid::parse_str(&r.get::<_, String>(1)?).unwrap_or_else(|_| Uuid::nil()),
                        slug: r.get(2)?,
                        name: r.get(3)?,
                        trigger_summary: r.get(4)?,
                        status: r.get(5)?,
                        allow_restart: r.get::<_, i64>(6)? != 0,
                        steps: serde_json::from_str(&steps_s).unwrap_or_default(),
                        updated_at: DateTime::parse_from_rfc3339(&ts_s)
                            .map(|d| d.with_timezone(&Utc))
                            .unwrap_or_else(|_| Utc::now()),
                    })
                })
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let mut out = Vec::new();
            for row in rows {
                out.push(row.map_err(|e| GtmError::Storage(e.to_string()))?);
            }
            Ok(out)
        })
    }

    pub fn set_blueprint_status(&self, workspace_id: Uuid, slug: &str, status: &str) -> GtmResult<()> {
        self.with_conn(|conn| {
            let n = conn
                .execute(
                    "UPDATE lifecycle_blueprints SET status = ?1, updated_at = ?2 WHERE workspace_id = ?3 AND slug = ?4",
                    params![status, Utc::now().to_rfc3339(), workspace_id.to_string(), slug],
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            if n == 0 {
                return Err(GtmError::NotFound(format!("blueprint {slug}")));
            }
            Ok(())
        })
    }

    // ---- Audits & Creator Deals / 0%-Markup Escrow ----

    pub fn save_audit_blob(&self, workspace_id: Uuid, domain: &str, audit: &serde_json::Value) -> GtmResult<Uuid> {
        let id = Uuid::now_v7();
        let json = serde_json::to_string(audit).map_err(|e| GtmError::Storage(e.to_string()))?;
        self.with_conn(|conn| {
            conn.execute(
                "INSERT INTO aeo_seo_audits (id, workspace_id, domain, audit_json, created_at) VALUES (?1,?2,?3,?4,?5)",
                params![id.to_string(), workspace_id.to_string(), domain, json, Utc::now().to_rfc3339()],
            )
            .map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(id)
        })
    }

    pub fn get_latest_audit_blob(&self, workspace_id: Uuid) -> GtmResult<Option<serde_json::Value>> {
        self.with_conn(|conn| {
            let json: Option<String> = conn
                .query_row(
                    "SELECT audit_json FROM aeo_seo_audits WHERE workspace_id = ?1 ORDER BY created_at DESC LIMIT 1",
                    params![workspace_id.to_string()],
                    |r| r.get(0),
                )
                .optional()
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            match json {
                Some(j) => serde_json::from_str(&j)
                    .map(Some)
                    .map_err(|e| GtmError::Storage(e.to_string())),
                None => Ok(None),
            }
        })
    }

    pub fn list_audit_history(&self, workspace_id: Uuid, limit: usize) -> GtmResult<Vec<serde_json::Value>> {
        self.with_conn(|conn| {
            let mut stmt = conn
                .prepare(
                    "SELECT audit_json, created_at FROM aeo_seo_audits WHERE workspace_id = ?1 ORDER BY created_at DESC LIMIT ?2",
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let rows = stmt
                .query_map(params![workspace_id.to_string(), limit as i64], |r| {
                    Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?))
                })
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let mut out = Vec::new();
            for row in rows {
                let (json_s, ts) = row.map_err(|e| GtmError::Storage(e.to_string()))?;
                if let Ok(v) = serde_json::from_str::<serde_json::Value>(&json_s) {
                    out.push(serde_json::json!({
                        "timestamp": ts,
                        "aeo_score": v["aeo"]["technical_score"].as_u64().unwrap_or(0),
                        "seo_score": v["seo"]["seo_score"].as_u64().unwrap_or(0),
                        "gtm_score": v["seo"]["gtm_score"].as_u64().unwrap_or(0),
                        "pages_crawled": v["seo"]["pages_crawled"].as_u64().unwrap_or(1),
                        "llms_txt_present": v["aeo"]["llms_txt_present"].as_bool().unwrap_or(false),
                        "verdict": v["aeo"]["verdict"].as_str().unwrap_or("FIX"),
                    }));
                }
            }
            Ok(out)
        })
    }

    pub fn save_creator_deal_json(&self, rec: CreatorDealRecord<'_>) -> GtmResult<()> {
        let json = serde_json::to_string(rec.deal_json).map_err(|e| GtmError::Storage(e.to_string()))?;
        self.with_conn(|conn| {
            conn.execute(
                "INSERT INTO creator_deals (id, workspace_id, creator_handle, channel, status, agreed_total_cents, deal_json, updated_at)
                 VALUES (?1,?2,?3,?4,?5,?6,?7,?8)
                 ON CONFLICT(id) DO UPDATE SET
                    status = excluded.status, agreed_total_cents = excluded.agreed_total_cents,
                    deal_json = excluded.deal_json, updated_at = excluded.updated_at",
                params![
                    rec.id.to_string(),
                    rec.workspace_id.to_string(),
                    rec.creator_handle,
                    rec.channel,
                    rec.status,
                    rec.agreed_total_cents,
                    json,
                    Utc::now().to_rfc3339()
                ],
            )
            .map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(())
        })
    }

    pub fn list_creator_deals_json(&self, workspace_id: Uuid) -> GtmResult<Vec<serde_json::Value>> {
        self.with_conn(|conn| {
            let mut stmt = conn
                .prepare("SELECT deal_json FROM creator_deals WHERE workspace_id = ?1 ORDER BY updated_at DESC")
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let rows = stmt
                .query_map(params![workspace_id.to_string()], |r| r.get::<_, String>(0))
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            let mut out = Vec::new();
            for row in rows {
                let s = row.map_err(|e| GtmError::Storage(e.to_string()))?;
                if let Ok(v) = serde_json::from_str(&s) {
                    out.push(v);
                }
            }
            Ok(out)
        })
    }

    /// Double-entry 0%-markup escrow journal: asserts SUM(signed_amount_cents) == 0 before committing.
    pub fn post_balanced_escrow_journal(
        &self,
        workspace_id: Uuid,
        deal_id: Option<Uuid>,
        entries: &[(&str, i64)],
    ) -> GtmResult<Uuid> {
        let sum: i64 = entries.iter().map(|(_, amt)| *amt).sum();
        if sum != 0 {
            return Err(GtmError::Validation(format!(
                "unbalanced double-entry escrow journal: sum={sum}"
            )));
        }
        let journal_id = Uuid::now_v7();
        let now = Utc::now().to_rfc3339();
        self.with_conn(|conn| {
            let tx = conn
                .transaction()
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            for (account_type, amount) in entries {
                tx.execute(
                    "INSERT INTO escrow_ledger_entries (id, journal_id, workspace_id, deal_id, account_type, signed_amount_cents, created_at)
                     VALUES (?1,?2,?3,?4,?5,?6,?7)",
                    params![
                        Uuid::now_v7().to_string(),
                        journal_id.to_string(),
                        workspace_id.to_string(),
                        deal_id.map(|d| d.to_string()),
                        account_type,
                        amount,
                        &now
                    ],
                )
                .map_err(|e| GtmError::Storage(e.to_string()))?;
            }
            tx.commit().map_err(|e| GtmError::Storage(e.to_string()))?;
            Ok(journal_id)
        })
    }

    pub fn get_escrow_summary(&self, workspace_id: Uuid) -> GtmResult<EscrowSummary> {
        self.with_conn(|conn| {
            let query = |acct: &str| -> i64 {
                conn.query_row(
                    "SELECT COALESCE(SUM(signed_amount_cents), 0) FROM escrow_ledger_entries WHERE workspace_id = ?1 AND account_type = ?2",
                    params![workspace_id.to_string(), acct],
                    |r| r.get(0),
                )
                .unwrap_or(0)
            };
            Ok(EscrowSummary {
                workspace_id,
                brand_wallet_cents: query("brand_wallet"),
                deal_escrow_cents: query("deal_escrow"),
                creator_payable_cents: query("creator_payable"),
                platform_markup_cents: 0, // Hard invariant: 0% creator payout markup
            })
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn atomic_micro_usd_cap_and_fail_closed_dnc() {
        let db = DbPool::open_in_memory().expect("db");
        let ws = db.upsert_workspace("acme.dev", "Acme").expect("ws");

        // Reserve $1.50 from $2.00 starter credit -> succeeds ($0.50 left)
        let rem = db.reserve_micro_usd(ws.id, 1_500_000).expect("reserve");
        assert_eq!(rem, 500_000);

        // Next $1.00 reservation fails closed with BudgetExceeded
        let err = db.reserve_micro_usd(ws.id, 1_000_000).expect_err("must fail");
        assert!(matches!(err, GtmError::BudgetExceeded { .. }));

        // Settle $0.40 actual (refunding $1.10 unused reservation)
        db.settle_micro_usd(
            ws.id,
            1_500_000,
            400_000,
            "AEO 40-prompt probe",
            CredentialTier::PlatformPooledKey,
        )
        .expect("settle");
        let w = db.get_wallet(ws.id).expect("wallet");
        assert_eq!(w.balance_micro_usd, 1_600_000);
        assert_eq!(w.reserved_micro_usd, 0);

        // Fail-closed DNC check
        assert!(!db.is_suppressed(ws.id, "alex@acme.dev", "email").expect("dnc"));
        db.add_dnc(ws.id, "alex@acme.dev", "email", DncReason::Unsubscribed, "rfc8058")
            .expect("add dnc");
        assert!(db.is_suppressed(ws.id, "ALEX@ACME.DEV", "email").expect("dnc"));

        // Double-entry escrow balance check
        assert!(db.post_balanced_escrow_journal(ws.id, None, &[("brand_wallet", 50_000)]).is_err());
        db.post_balanced_escrow_journal(
            ws.id,
            None,
            &[("external_funding", -50_000), ("brand_wallet", 50_000)],
        )
        .expect("balanced");
        let esc = db.get_escrow_summary(ws.id).expect("escrow");
        assert_eq!(esc.brand_wallet_cents, 50_000);
        assert_eq!(esc.platform_markup_cents, 0);
    }
}
