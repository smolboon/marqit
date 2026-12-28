use chrono::{Duration, Utc};
use gtm_aeo::{AeoAuditReport, audit_aeo};
use gtm_core::{
    ActionCard, ActionReceiptInput, ActionRiskTier, AuditorVerdict, AutopilotPolicy, BrandDna,
    CardState, CredentialTier, CryptographicActionReceipt, GtmError, GtmResult, OnboardingSseEvent,
    ReadinessScorecard, ScoreState, SiteSnapshot, SsrfPolicy, ThermalReceipt, default_blueprints,
    sha256_hex,
};
use gtm_db::{DbPool, WorkspaceSummary};
use gtm_seo::{
    PseoBatchReport, PseoQualityThresholds, SeoAuditReport, audit_site_snapshot, build_pseo_batch,
    crawl_site, extract_brand_dna_from_snapshot,
};
use gtm_skills::{evaluate_artifact, execute_skill_keyless};
use gtm_ugc::{CreatorStorefront, ModularUgcBrief, generate_modular_ugc_brief, match_creators_for_brand};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use std::time::Instant;
use tokio::sync::broadcast;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstantAuditBundle {
    pub session_id: Uuid,
    pub workspace_id: Uuid,
    pub normalized_url: String,
    pub domain: String,
    pub live_fetched: bool,
    pub fetch_note: Option<String>,
    pub elapsed_ms: u64,
    pub brand_dna: BrandDna,
    pub scorecard: ReadinessScorecard,
    pub seo: SeoAuditReport,
    pub aeo: AeoAuditReport,
    pub pseo: PseoBatchReport,
    pub matched_creators: Vec<CreatorStorefront>,
    pub ugc_brief: ModularUgcBrief,
    pub thermal_receipt: ThermalReceipt,
    pub seeded_cards_count: usize,
    pub claim_url: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct TriageDecisionRequest {
    pub action: String, // approve | edit_approve | snooze | reject | undo
    pub edited_markdown: Option<String>,
    pub reason: Option<String>,
    pub actor: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct TriageDecisionResponse {
    pub card: ActionCard,
    pub receipt: Option<CryptographicActionReceipt>,
}

type SessionStreamMap = HashMap<Uuid, broadcast::Sender<(i64, OnboardingSseEvent)>>;

#[derive(Clone)]
pub struct AutopilotEngine {
    pub db: DbPool,
    pub ssrf_policy: SsrfPolicy,
    streams: Arc<Mutex<SessionStreamMap>>,
}

impl AutopilotEngine {
    pub fn new(db: DbPool, ssrf_policy: SsrfPolicy) -> Self {
        Self {
            db,
            ssrf_policy,
            streams: Arc::new(Mutex::new(HashMap::new())),
        }
    }

    pub fn subscribe_session(&self, session_id: Uuid) -> broadcast::Receiver<(i64, OnboardingSseEvent)> {
        let mut guard = self.streams.lock().expect("streams lock");
        let tx = guard
            .entry(session_id)
            .or_insert_with(|| broadcast::channel(64).0);
        tx.subscribe()
    }

    fn emit_event(&self, session_id: Uuid, event: OnboardingSseEvent) {
        if let Ok(seq) = self.db.append_onboarding_event(session_id, &event)
            && let Ok(mut guard) = self.streams.lock()
        {
            let tx = guard
                .entry(session_id)
                .or_insert_with(|| broadcast::channel(64).0);
            let _ = tx.send((seq, event));
        }
    }

    /// Runs the full URL-first 60-second (typically <5s) onboarding pipeline:
    /// SSRF-safe crawl -> SEO + AEO + GTM Audit -> Brand DNA -> Readiness Scorecard ->
    /// Seeded Action Cards + 4 Clean-Room Lifecycle Blueprints + $0.0000 Keyless Thermal Receipt.
    pub async fn run_instant_audit(&self, raw_url: &str) -> GtmResult<InstantAuditBundle> {
        let started = Instant::now();
        let snap = crawl_site(raw_url, &self.ssrf_policy).await?;
        let bundle = self.ingest_snapshot(snap, started)?;
        Ok(bundle)
    }

    /// Deterministic offline seed used if DB starts empty so `/dashboard` never shows a blank screen.
    pub fn ensure_default_workspace(&self) -> GtmResult<WorkspaceSummary> {
        let existing = self.db.list_workspaces()?;
        if let Some(first) = existing.into_iter().next() {
            return Ok(first);
        }
        let sample_html = r#"<!doctype html><html lang="en"><head>
            <title>AcmeCloud — Fast Infrastructure for Lean Dev Teams</title>
            <meta name="description" content="AcmeCloud automates preview environments, observability, and zero-downtime rollouts for B2B software teams.">
            <link rel="canonical" href="https://acmecloud.dev/">
            <meta property="og:title" content="AcmeCloud — Fast Infrastructure">
            <script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"AcmeCloud","url":"https://acmecloud.dev/"}</script>
        </head><body>
            <h1>Ship production infrastructure without a DevOps hire</h1>
            <h2>Zero-config preview environments on every PR</h2>
            <h2>How does AcmeCloud cut cloud bills by 40%?</h2>
            <p>AcmeCloud gives lean engineering teams predictable Rust-powered deployments, instant rollbacks, and real-time latency telemetry directly from GitHub pull requests. Start free with one repository URL and zero YAML boilerplate.</p>
            <a href="https://acmecloud.dev/pricing">Pricing</a>
            <a href="https://acmecloud.dev/docs">Docs</a>
            <a href="https://github.com/acmecloud">GitHub</a>
            <a href="https://x.com/acmecloud">X</a>
            <button>Start free</button>
        </body></html>"#;

        let (homepage, stack, visual_tokens) = gtm_seo::fetcher::parse_html_page(
            "https://acmecloud.dev/",
            "https://acmecloud.dev/",
            200,
            34,
            sample_html,
        );
        let snap = SiteSnapshot {
            normalized_url: "https://acmecloud.dev/".into(),
            domain: "acmecloud.dev".into(),
            live_fetched: false,
            fetch_note: Some("Starter sample workspace — paste any live URL on the landing page or top bar to crawl your own site.".into()),
            homepage,
            subpages: Vec::new(),
            robots_txt: Some("User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n".into()),
            sitemap_url_count: 14,
            llms_txt_present: false,
            llms_txt_bytes: 0,
            detected_stack: if stack.is_empty() {
                vec!["PostHog".into(), "Stripe".into()]
            } else {
                stack
            },
            visual_tokens,
            crawled_at: Utc::now(),
        };

        let bundle = self.ingest_snapshot(snap, Instant::now())?;
        Ok(WorkspaceSummary {
            id: bundle.workspace_id,
            domain: bundle.domain,
            brand_name: bundle.brand_dna.brand_name,
            created_at: Utc::now(),
            updated_at: Utc::now(),
        })
    }

    fn ingest_snapshot(&self, snap: SiteSnapshot, started: Instant) -> GtmResult<InstantAuditBundle> {
        let prelim_dna = extract_brand_dna_from_snapshot(Uuid::nil(), &snap);
        let ws = self.db.upsert_workspace(&snap.domain, &prelim_dna.brand_name)?;
        let session_id = Uuid::now_v7();
        self.db.create_onboarding_session(session_id, ws.id, &snap.domain)?;

        self.emit_event(
            session_id,
            OnboardingSseEvent::SessionStarted {
                session_id,
                workspace_id: ws.id,
                domain: snap.domain.clone(),
                budget_secs: 60,
            },
        );

        self.emit_event(
            session_id,
            OnboardingSseEvent::VisualTokensReady {
                tokens: snap.visual_tokens.clone(),
                page_title: snap
                    .homepage
                    .title
                    .clone()
                    .unwrap_or_else(|| snap.domain.clone()),
            },
        );

        self.emit_event(
            session_id,
            OnboardingSseEvent::CrawlProgress {
                pages_fetched: (1 + snap.subpages.len()) as u32,
                sitemap_urls: snap.sitemap_url_count,
                stack: snap.detected_stack.clone(),
                live_fetched: snap.live_fetched,
            },
        );

        if let Some(note) = &snap.fetch_note {
            self.emit_event(
                session_id,
                OnboardingSseEvent::StageDegraded {
                    stage: "live_crawl".into(),
                    reason: note.clone(),
                    fallback_applied: "deterministic_baseline".into(),
                },
            );
        }

        let mut brand_dna = extract_brand_dna_from_snapshot(ws.id, &snap);
        let version = self.db.save_brand_dna(&brand_dna)?;
        brand_dna.version = version;

        let seo = audit_site_snapshot(&snap);
        let aeo = audit_aeo(&brand_dna, &snap);
        let pseo = build_pseo_batch(&brand_dna, &PseoQualityThresholds::default());
        let matched_creators = match_creators_for_brand(&brand_dna);
        let primary_gap = aeo
            .veto_messages
            .first()
            .cloned()
            .or_else(|| seo.findings.first().map(|f| f.title.clone()))
            .unwrap_or_else(|| "missing /llms.txt and comparison answer blocks".into());
        let ugc_brief = generate_modular_ugc_brief(&brand_dna, &primary_gap);

        self.emit_event(
            session_id,
            OnboardingSseEvent::TechnicalAuditReady {
                aeo_technical: aeo.technical_score,
                seo_score: seo.seo_score,
                vetoes: aeo.veto_messages.clone(),
            },
        );

        self.emit_event(
            session_id,
            OnboardingSseEvent::BrandDnaDraftReady {
                brand_dna: Box::new(brand_dna.clone()),
            },
        );

        let mut top_gaps: Vec<String> = aeo.veto_messages.clone();
        for f in seo.findings.iter().take(3) {
            if !top_gaps.contains(&f.title) {
                top_gaps.push(f.title.clone());
            }
        }
        if !aeo.llms_txt_present {
            top_gaps.push("Missing /llms.txt manifest for coding & retrieval agents".into());
        }
        top_gaps.truncate(5);

        let scorecard = ReadinessScorecard {
            aeo_technical_score: aeo.technical_score,
            aeo_overall_score: aeo.overall_score,
            aeo_interval: aeo.score_interval,
            aeo_state: aeo.score_state,
            seo_score: Some(seo.seo_score),
            seo_state: ScoreState::Scored,
            gtm_score: Some(seo.gtm_score),
            gtm_state: ScoreState::Scored,
            verdict: aeo.verdict,
            veto_reasons: aeo.veto_messages.clone(),
            top_gaps,
            advisory: true,
        };

        self.emit_event(
            session_id,
            OnboardingSseEvent::ScorecardFinalized {
                scorecard: scorecard.clone(),
            },
        );

        // Seed 8 ready-to-approve Day-1 ActionCards spanning AEO, SEO, pSEO, UGC, Community, Lifecycle & UTMs
        let seed_skills = [
            "aeo-crawler-ssr-audit",
            "llms-entity-manifest",
            "jsonld-schema-linter",
            "comparison-page-builder",
            "creator-brief-builder",
            "community-intent-radar",
            "lifecycle-blueprint-compile",
            "utm-naming-validator",
        ];

        let mut seeded_count = 0u32;
        for (idx, slug) in seed_skills.iter().enumerate() {
            if let Ok(mut card) = execute_skill_keyless(slug, &brand_dna, Some(&snap), (idx + 1) as u8) {
                // Inject live generated artifacts into the top AEO/SEO cards
                if *slug == "aeo-crawler-ssr-audit" {
                    card.preview_markdown = format!(
                        "### Split-Policy `robots.txt` Patch for `{}`\n\n```txt\n{}\n```",
                        snap.domain, aeo.generated_robots_patch
                    );
                    card.artifact_sha256 = sha256_hex(card.preview_markdown.as_bytes());
                } else if *slug == "llms-entity-manifest" {
                    card.preview_markdown = format!(
                        "### Generated `/llms.txt` for `{}`\n\n```markdown\n{}\n```",
                        brand_dna.brand_name, aeo.generated_llms_txt
                    );
                    card.artifact_sha256 = sha256_hex(card.preview_markdown.as_bytes());
                } else if *slug == "jsonld-schema-linter" {
                    let pretty = serde_json::to_string_pretty(&aeo.generated_jsonld).unwrap_or_default();
                    card.preview_markdown = format!(
                        "### Validated Schema.org `@graph` JSON-LD\n\n```json\n{pretty}\n```"
                    );
                    card.artifact_sha256 = sha256_hex(card.preview_markdown.as_bytes());
                }
                self.db.upsert_action_card(&card)?;
                seeded_count += 1;
                self.emit_event(
                    session_id,
                    OnboardingSseEvent::ActionCardSeeded {
                        card_id: card.id,
                        title: card.title,
                        channel: card.channel,
                        seeded_count,
                        target_count: seed_skills.len() as u32,
                    },
                );
            }
        }

        // Seed 4 clean-room Mautic-inspired lifecycle blueprints
        for bp in default_blueprints(ws.id, &brand_dna.brand_name) {
            self.db.upsert_blueprint(&bp)?;
        }

        // Record itemized $0.0000 Keyless Thermal Cost Receipt lines
        let _ = self.db.settle_micro_usd(
            ws.id,
            0,
            0,
            &format!("SSRF-Safe Crawl ({} page(s) · {})", 1 + snap.subpages.len(), snap.domain),
            CredentialTier::VerifiedFreePublicRoute,
        );
        let _ = self.db.settle_micro_usd(
            ws.id,
            0,
            0,
            "Deterministic SEO + 14-Bot AEO Audit + Brand DNA",
            CredentialTier::VerifiedFreePublicRoute,
        );
        let _ = self.db.settle_micro_usd(
            ws.id,
            0,
            0,
            "Seeded 8 Action Cards + 4 Lifecycle Blueprints",
            CredentialTier::VerifiedFreePublicRoute,
        );
        let thermal_receipt = self.db.get_thermal_receipt(ws.id, 12)?;

        let elapsed_ms = started.elapsed().as_millis() as u64;
        self.emit_event(
            session_id,
            OnboardingSseEvent::OnboardingCompleted {
                workspace_id: ws.id,
                total_cards: seeded_count,
                elapsed_ms,
            },
        );

        let bundle = InstantAuditBundle {
            session_id,
            workspace_id: ws.id,
            normalized_url: snap.normalized_url.clone(),
            domain: snap.domain.clone(),
            live_fetched: snap.live_fetched,
            fetch_note: snap.fetch_note.clone(),
            elapsed_ms,
            brand_dna,
            scorecard,
            seo,
            aeo,
            pseo,
            matched_creators,
            ugc_brief,
            thermal_receipt,
            seeded_cards_count: seeded_count as usize,
            claim_url: format!("/dashboard?workspace={}", ws.id),
        };

        if let Ok(blob) = serde_json::to_value(&bundle) {
            let _ = self.db.save_audit_blob(ws.id, &snap.domain, &blob);
        }

        Ok(bundle)
    }

    /// Executes a single-card Linear-speed triage decision enforcing FSM transitions,
    /// global kill-switch halt, Brand Voice re-check on edits, and SHA-256 hash-chained receipts.
    pub fn decide_card(
        &self,
        workspace_id: Uuid,
        card_id: Uuid,
        req: TriageDecisionRequest,
    ) -> GtmResult<TriageDecisionResponse> {
        let policy = self.db.get_policy(workspace_id)?;
        let mut card = self.db.get_action_card(workspace_id, card_id)?;
        let actor = req.actor.unwrap_or_else(|| "founder".into());
        let mut receipt = None;

        match req.action.as_str() {
            "approve" | "edit_approve" => {
                if policy.is_halted() {
                    return Err(GtmError::AutopilotHalted(
                        "Autopilot is halted by Kill Switch. Resume policy before approving external actions.".into(),
                    ));
                }
                if card.verdict == AuditorVerdict::Block {
                    return Err(GtmError::ComplianceBlocked(
                        "Card has AuditorVerdict::Block and cannot be approved until vetoes are resolved.".into(),
                    ));
                }
                if let Some(edited) = req.edited_markdown {
                    if let Some(dna) = self.db.get_latest_brand_dna(workspace_id)? {
                        let eval = evaluate_artifact(&dna, &card.channel, card.dispatch_mode, &edited);
                        card.brand_voice_score = eval.voice_score;
                        card.anti_slop_score = eval.anti_slop_score;
                        card.verdict = eval.verdict;
                    }
                    card.preview_markdown = edited;
                    card.artifact_sha256 = sha256_hex(card.preview_markdown.as_bytes());
                }
                let next = card.state.try_transition(CardState::ApprovedGraceBuffer)?;
                card.state = next;
                card.execute_after = Some(Utc::now() + Duration::seconds(policy.grace_buffer_secs as i64));
                card.updated_at = Utc::now();

                let rec = self.db.append_action_receipt(ActionReceiptInput {
                    workspace_id,
                    action_card_id: card.id,
                    idempotency_key: card.idempotency_key.clone(),
                    input_sha256: card.artifact_sha256.clone(),
                    output_sha256: card.artifact_sha256.clone(),
                    gate_verdict: card.verdict,
                    approver_actor: actor,
                    cost_micro_usd: card.estimated_cost_micro_usd,
                })?;
                card.receipt_hash = Some(rec.receipt_hash.clone());
                receipt = Some(rec);
            }
            "finalize" => {
                if policy.is_halted() {
                    return Err(GtmError::AutopilotHalted(
                        "Autopilot is halted by Kill Switch.".into(),
                    ));
                }
                let next = card.state.try_transition(CardState::Published)?;
                card.state = next;
                card.execute_after = None;
                card.updated_at = Utc::now();
            }
            "undo" => {
                let next = card.state.try_transition(CardState::PendingReview)?;
                card.state = next;
                card.execute_after = None;
                card.updated_at = Utc::now();
            }
            "snooze" => {
                let next = card.state.try_transition(CardState::Snoozed)?;
                card.state = next;
                card.snoozed_until = Some(Utc::now() + Duration::days(2));
                card.updated_at = Utc::now();
            }
            "reject" => {
                let next = card.state.try_transition(CardState::Rejected)?;
                card.state = next;
                card.rejection_reason = req.reason.or_else(|| Some("Dismissed by operator".into()));
                card.updated_at = Utc::now();
            }
            other => {
                return Err(GtmError::Validation(format!(
                    "unknown triage action '{other}' (expected approve|edit_approve|snooze|reject|undo)"
                )));
            }
        }

        self.db.update_action_card_state(&card)?;
        Ok(TriageDecisionResponse { card, receipt })
    }

    /// Fail-closed batch approval: approves ONLY PendingReview cards with Verdict::Ship and non-AlwaysEscalate risk.
    pub fn batch_approve_ship(&self, workspace_id: Uuid) -> GtmResult<Vec<ActionCard>> {
        let policy = self.db.get_policy(workspace_id)?;
        if policy.is_halted() {
            return Err(GtmError::AutopilotHalted(
                "Kill switch active — batch approval refused.".into(),
            ));
        }
        let cards = self.db.list_action_cards(workspace_id)?;
        let mut approved = Vec::new();
        for card in cards {
            if card.state == CardState::PendingReview
                && card.verdict == AuditorVerdict::Ship
                && card.risk_tier != ActionRiskTier::AlwaysEscalate
            {
                let res = self.decide_card(
                    workspace_id,
                    card.id,
                    TriageDecisionRequest {
                        action: "approve".into(),
                        edited_markdown: None,
                        reason: None,
                        actor: Some("batch_approve_ship".into()),
                    },
                )?;
                approved.push(res.card);
            }
        }
        Ok(approved)
    }

    pub fn run_skill_to_queue(&self, workspace_id: Uuid, slug: &str) -> GtmResult<ActionCard> {
        let policy = self.db.get_policy(workspace_id)?;
        if policy.is_halted() {
            return Err(GtmError::AutopilotHalted(
                "Kill switch active — resume autopilot to run skills.".into(),
            ));
        }
        let dna = self
            .db
            .get_latest_brand_dna(workspace_id)?
            .ok_or_else(|| GtmError::NotFound(format!("brand dna for {workspace_id}")))?;
        let mut card = execute_skill_keyless(slug, &dna, None, 1)?;
        // Unique idempotency key per manual invocation timestamp so operator can re-run skills
        card.idempotency_key = sha256_hex(
            format!("{workspace_id}|{slug}|{}", Utc::now().timestamp_millis()).as_bytes(),
        );
        self.db.upsert_action_card(&card)?;
        let _ = self.db.settle_micro_usd(
            workspace_id,
            0,
            0,
            &format!("Skill Run: {slug} (Keyless Rung-1)"),
            CredentialTier::VerifiedFreePublicRoute,
        );
        Ok(card)
    }

    /// Flagship & Goal-Based Playbooks:
    /// Chains tailored multi-pillar skills straight into the Autopilot Queue.
    pub fn run_flagship_mission(&self, workspace_id: Uuid) -> GtmResult<Vec<ActionCard>> {
        self.run_playbook(workspace_id, "flagship")
    }

    pub fn run_playbook(&self, workspace_id: Uuid, playbook: &str) -> GtmResult<Vec<ActionCard>> {
        let steps: &[&str] = match playbook {
            "aeo_fix" => &[
                "aeo-crawler-ssr-audit",
                "llms-entity-manifest",
                "jsonld-schema-linter",
                "aeo-content-optimizer",
            ],
            "comparison_pack" => &[
                "competitor-dossier",
                "comparison-page-builder",
                "programmatic-seo-factory",
            ],
            "creator_launch" => &[
                "small-creator-scorer",
                "creator-brief-builder",
                "community-intent-radar",
            ],
            "lifecycle_arm" => &[
                "deliverability-dns-qa",
                "lifecycle-blueprint-compile",
                "email-sequence-writer",
            ],
            _ => &[
                "aeo-citation-probe",
                "comparison-page-builder",
                "creator-brief-builder",
                "community-intent-radar",
                "lifecycle-blueprint-compile",
            ],
        };
        let mut out = Vec::new();
        for slug in steps {
            out.push(self.run_skill_to_queue(workspace_id, slug)?);
        }
        Ok(out)
    }

    pub fn update_policy(&self, policy: AutopilotPolicy) -> GtmResult<AutopilotPolicy> {
        self.db.save_policy(&policy)?;
        Ok(policy)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_workspace_triage_undo_and_kill_switch_work() {
        let db = DbPool::open_in_memory().expect("db");
        let engine = AutopilotEngine::new(db.clone(), SsrfPolicy::default());
        let ws = engine.ensure_default_workspace().expect("seed");
        let cards = db.list_action_cards(ws.id).expect("cards");
        assert!(cards.len() >= 8);

        let first = cards
            .iter()
            .find(|c| c.verdict == AuditorVerdict::Ship)
            .expect("ship card");
        let approved = engine
            .decide_card(
                ws.id,
                first.id,
                TriageDecisionRequest {
                    action: "approve".into(),
                    edited_markdown: None,
                    reason: None,
                    actor: Some("test".into()),
                },
            )
            .expect("approve");
        assert_eq!(approved.card.state, CardState::ApprovedGraceBuffer);
        assert!(approved.receipt.is_some());

        // Trigger global kill switch -> atomically moves ApprovedGraceBuffer back to PendingReview
        let halted = db.trigger_kill_switch(ws.id, true, "test drill").expect("halt");
        assert!(halted.is_halted());
        let reloaded = db.get_action_card(ws.id, first.id).expect("card");
        assert_eq!(reloaded.state, CardState::PendingReview);

        // Further approvals blocked while halted
        assert!(
            engine
                .decide_card(
                    ws.id,
                    first.id,
                    TriageDecisionRequest {
                        action: "approve".into(),
                        edited_markdown: None,
                        reason: None,
                        actor: None,
                    }
                )
                .is_err()
        );
    }
}
