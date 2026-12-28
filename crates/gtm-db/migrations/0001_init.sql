CREATE TABLE IF NOT EXISTS _schema_migrations (
    version INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    sha256 TEXT NOT NULL,
    applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS workspaces (
    id TEXT PRIMARY KEY,
    domain TEXT NOT NULL UNIQUE,
    brand_name TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS brand_dna_versions (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    version INTEGER NOT NULL,
    dna_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE(workspace_id, version)
);

CREATE TABLE IF NOT EXISTS onboarding_sessions (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    domain TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL,
    finished_at TEXT
);

CREATE TABLE IF NOT EXISTS onboarding_events (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL REFERENCES onboarding_sessions(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_onboarding_events_session ON onboarding_events(session_id, seq);

CREATE TABLE IF NOT EXISTS action_cards (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    skill_slug TEXT NOT NULL,
    channel TEXT NOT NULL,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    impact_rank INTEGER NOT NULL,
    risk_tier TEXT NOT NULL,
    dispatch_mode TEXT NOT NULL,
    state TEXT NOT NULL,
    verdict TEXT NOT NULL,
    brand_voice_score INTEGER NOT NULL,
    anti_slop_score INTEGER NOT NULL,
    estimated_cost_micro_usd INTEGER NOT NULL DEFAULT 0,
    idempotency_key TEXT NOT NULL UNIQUE,
    artifact_sha256 TEXT NOT NULL,
    preview_markdown TEXT NOT NULL,
    preview_payload_json TEXT NOT NULL,
    execute_after TEXT,
    snoozed_until TEXT,
    rejection_reason TEXT,
    receipt_hash TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_action_cards_ws_state ON action_cards(workspace_id, state, impact_rank);

CREATE TABLE IF NOT EXISTS autopilot_policies (
    workspace_id TEXT PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
    policy_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS action_receipts (
    receipt_id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    action_card_id TEXT NOT NULL,
    idempotency_key TEXT NOT NULL,
    input_sha256 TEXT NOT NULL,
    output_sha256 TEXT NOT NULL,
    prev_receipt_hash TEXT NOT NULL,
    receipt_hash TEXT NOT NULL,
    gate_verdict TEXT NOT NULL,
    approver_actor TEXT NOT NULL,
    cost_micro_usd INTEGER NOT NULL,
    executed_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_action_receipts_ws ON action_receipts(workspace_id, executed_at DESC);

CREATE TABLE IF NOT EXISTS workspace_wallets (
    workspace_id TEXT PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
    balance_micro_usd INTEGER NOT NULL,
    reserved_micro_usd INTEGER NOT NULL DEFAULT 0,
    daily_spent_micro_usd INTEGER NOT NULL DEFAULT 0,
    daily_reserved_micro_usd INTEGER NOT NULL DEFAULT 0,
    daily_hard_cap_micro_usd INTEGER NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS thermal_receipt_lines (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    tier TEXT NOT NULL,
    cost_micro_usd INTEGER NOT NULL,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_thermal_lines_ws ON thermal_receipt_lines(workspace_id, created_at DESC);

CREATE TABLE IF NOT EXISTS contacts (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    name TEXT,
    company_domain TEXT,
    stage_weight INTEGER NOT NULL DEFAULT 1,
    timezone TEXT NOT NULL DEFAULT 'UTC',
    attrs_json TEXT NOT NULL DEFAULT '{}',
    fit_score INTEGER NOT NULL DEFAULT 0,
    intent_score INTEGER NOT NULL DEFAULT 0,
    engagement_score INTEGER NOT NULL DEFAULT 0,
    creator_affinity_score INTEGER NOT NULL DEFAULT 0,
    last_active_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE(workspace_id, email)
);

CREATE TABLE IF NOT EXISTS dnc_entries (
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    contact_email TEXT NOT NULL,
    channel TEXT NOT NULL,
    reason TEXT NOT NULL,
    source_ref TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (workspace_id, contact_email, channel)
);

CREATE TABLE IF NOT EXISTS lifecycle_blueprints (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    slug TEXT NOT NULL,
    name TEXT NOT NULL,
    trigger_summary TEXT NOT NULL,
    status TEXT NOT NULL,
    allow_restart INTEGER NOT NULL DEFAULT 0,
    steps_json TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(workspace_id, slug)
);

CREATE TABLE IF NOT EXISTS aeo_seo_audits (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    domain TEXT NOT NULL,
    audit_json TEXT NOT NULL,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audits_ws ON aeo_seo_audits(workspace_id, created_at DESC);

CREATE TABLE IF NOT EXISTS creator_deals (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    creator_handle TEXT NOT NULL,
    channel TEXT NOT NULL,
    status TEXT NOT NULL,
    agreed_total_cents INTEGER NOT NULL DEFAULT 0,
    deal_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_creator_deals_ws ON creator_deals(workspace_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS escrow_ledger_entries (
    id TEXT PRIMARY KEY,
    journal_id TEXT NOT NULL,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    deal_id TEXT,
    account_type TEXT NOT NULL,
    signed_amount_cents INTEGER NOT NULL,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_escrow_ws ON escrow_ledger_entries(workspace_id, created_at DESC);
