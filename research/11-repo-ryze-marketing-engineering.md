# Audit: `Ryze-AI-Adgent/marketing-engineering-skills`

> **Source**: `/tmp/gtm-sources/marketing-engineering-skills` (`https://github.com/Ryze-AI-Adgent/marketing-engineering-skills`, v2.1.0, commit `401a570`, MIT license)
> **Scope**: Full static inspection of all 122 files (54 skills, 4 executable scripts, plugin manifests, standard spec) + offline execution of `test-agent-storefront.mjs` and `rank_creators.py`.
> **Epistemic Boundary**: Sections 1–3 report **verified repository facts** grounded in inspected files. Sections 4–6 provide **architectural recommendations** translating those patterns into our Rust autopilot platform.

---

## 1. Repository Inventory & Structural Anatomy (Verified Facts)

The repository packages 54 marketing procedures as Claude skills plus a remote HTTP MCP declaration (`https://connector.get-ryze.ai/mcp`) in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`.

| Component | Path(s) | Verified Count / Size | Role |
|---|---|---|---|
| Canonical skills | `skills/<slug>/SKILL.md` | 54 files (2,571 lines, 236.7 KB) | Authoritative v2.1 skill definitions |
| Legacy category mirrors | `Claude skills for {Google Ads, Meta Ads, AI visibility, SEO, Social}/` | 56 files (54 exact MD5 mirrors + 2 `# Merged` stubs: `28-*`, `39-*`) | Backward-compatible numbered paths |
| Executable code helpers | `skills/agent-storefront-builder/scripts/*.mjs` (3), `skills/small-creator-finder/scripts/rank_creators.py` (1) | 4 scripts (478 lines total) | Deterministic edge proxy, HTML readability checker, offline test harness (41/41 passing), creator ranker |
| Governance & distribution | `SKILL-STANDARD.md`, `README.md`, `all-marketing-skills.zip`, `.claude-plugin/*.json` | 5 files (zip holds 114 entries) | 5-part engineering contract, Claude Code plugin bundle |

### The 5-Part "Marketing Engineering" Contract (`SKILL-STANDARD.md`)
1. **Disambiguated routing frontmatter**: YAML `description` explicitly states `Use when ...` and names neighboring exclusions (`Not for ...`) to prevent routing collisions across 54 skills.
2. **Strict input contract**: Exact report menu path, granularity, lookback window, and required columns; live Ryze MCP pulls and manual CSV exports share identical schemas. Missing columns halt execution ("ask; never estimate").
3. **2% reconciliation gate**: Step 1 echoes date range, row count, and primary total; **45/54 skills** hard-stop if two inputs or rollups disagree by `> 2%`.
4. **Externalized numeric thresholds**: Every decision cites version-controlled baselines, floors, multiples, and minimum samples (overridable by user targets).
5. **Closed verdict vocabularies & dollar-first summaries**: Fixed table schemas, deterministic sort orders, closed verdict enums (e.g., `scale | keep | add creative | consolidate | cut`), and fixed-sentence summaries leading with the largest dollar impact. All analysis skills are read-only; external Ryze MCP writes are approval-gated.

---

## 2. Programmatic Marketing Engineering Patterns (Verified Facts)

### 2.1 UTM Hygiene, Naming & Cross-Platform Taxonomy
- **`utm-tracking-generator`**: Enforces lowercase, hyphens inside values, zero spaces/PII, `<= 100` chars, and `utm_campaign == campaign_name`. Maps strictly to GA4 Default Channel Groups (`utm_medium=cpc` + search source; `paid-social` or `cpc` + social; `email`; `affiliate`).
  - **Google Ads template** (auto-tagging kept ON): `{lpurl}?utm_source=google&utm_medium=cpc&utm_campaign={_campaign}&utm_id={campaignid}&utm_content={creative}&utm_term={keyword}` (campaign-level `{_campaign}` custom param).
  - **Meta Ads template**: `utm_source={{site_source_name}}&utm_medium=paid-social&utm_campaign={{campaign.name}}&utm_id={{campaign.id}}&utm_content={{adset.name}}&utm_term={{ad.name}}`.
  - **Audit rules**: Flags case/separator collisions (`Facebook` vs `facebook`), non-standard mediums, `Unassigned + (not set) > 5%` of GA4 sessions, redirect parameter stripping, and GA4 events violating `snake_case` / letter-start / `<= 40` chars.
- **`campaign-naming-convention-builder`**: Encodes max 7 underscore-delimited fields (`platform_objective_funnel_targeting_market_theme_yyyymm`), each from a closed `<= 12`-char dictionary so the campaign name drops directly into `utm_campaign` (`<= 100` chars). Ads encode `format_concept_version` (e.g., `vid_ugc-hook-a_v2`). Preserves an old-to-new lookup map before renaming to prevent breaking historical joins, hardcoded UTMs, and scripts.

### 2.2 Conversion APIs, Signal Quality & Attribution Truth
- **Meta CAPI & Deduplication (`meta-ads-audit`)**: Explicitly retires Aggregated Event Measurement (no longer used for web). Flags: (a) optimization event without server events, (b) Event Match Quality (EMQ) `< 7.0`, (c) server events `< 75%` of browser events, (d) missing `event_id` deduplication, (e) Meta-vs-backend orders `> 110%` (double counting) or `< 60%` (lost signal).
- **Google Ads Signal Integrity (`google-ads-audit`, `bid-strategy-recommendations`)**: Flags duplicate primary conversion actions for one event, `"every"` counting on leads, Enhanced Conversions off or `"needs attention"`, missing Consent Mode v2 for EEA traffic, and `> 20%` divergence vs backend/GA4. Failing this gate forces verdict `fix tracking first` and blocks all bid target changes.
- **Reddit & LinkedIn Gaps (`reddit-ads-audit`, `linkedin-ads-audit`)**: Explicitly note no first-party MCP server exists. Reddit requires Pixel/CAPI conversion columns and flags feed-vs-conversation CPA `>= 1.5x` or communities with `>= 10%` spend at `< 0.5x` account CVR. LinkedIn joins CRM qualified leads (`CPQL` overrides `CPL`), flags entry/student leads `> 20%`, off-ICP impressions `> 30%`, and Lead Gen Forms `< 10%` completion with `>= 5` fields.
- **Attribution & Funnel Truth (`attribution-model-comparison`, `conversion-path-analysis`, `retargeting-window-analysis`)**:
  - Notes GA4 removed first-click, linear, time-decay, and position-based models in 2023; compares only GA4 DDA vs Last Click plus platform reports (Meta `1d-click`, `7d-click`, `1d-view`, `7d-click/1d-view`).
  - Flags: `GA4_DDA / GA4_LC >= 1.25` (undervalued) or `<= 0.80` (over-credited), `Platform / GA4_DDA >= 1.5` (overclaimed), Meta view-through share `> 30%`, and **model-sensitivity** (on target under one model, `>= 20%` off under another) requiring a 2–4 week geo holdout / conversion lift tie-breaker on campaigns holding `>= 10%` of spend.
  - Classifies channels as `opener` (`>= 50%` early, `<= 20%` late), `closer`, `solo` (`>= 60%` 1-touch), or `assister`; flags Meta's 7-day click window whenever 80th-percentile time-to-convert `> 7` days; sets retargeting windows at the 90th-percentile conversion lag (95th outer cap) and flags Advantage+ engaged+existing spend `> 30%`.

### 2.3 Creative Iteration, UGC & Experimentation Loops
- **Self-Baseline Creative Fatigue (`creative-fatigue-detection`, `tiktok-ads-audit`)**: Under Advantage+ broad delivery, fatigue is scored per ad against its own best rolling 7-day window (`$100+` floor), limited to ads with `$300+` spend, `10+` days live, and `20+` results. Decay triggers: CPR `+25%`, CTR `-20%`, 3s hook rate `-20%`, CPM `+30%` (after subtracting account-wide seasonal CPM inflation `>= 30%`). Frequency `>= 2.5` strengthens but never solo-triggers a verdict. TikTok adds 2s/6s view-rate hook diagnostics (`-25%` decay) and 100%-completion vs CVR split.
- **3-Pass Gated AI UGC Pipeline (`ugc-ad-producer`)**: Requires `>= 3` real product photos and consent. Step 1 enforces pre-flight budget check (`2.7 words/s`; `(stills + video_sec + voice_chars) * 2` for retakes). Pass 1 forces realistic bystander-phone prompt block and an **8-point still gate** (skin texture, neutral color, 5 fingers, product shape, label/angle fidelity, light source, plausible background, shot-1 continuity); only `8/8` advances to paid image-to-video (max 3 tries; wrong product shape/label is an instant fail). Pass 2 inspects 5 distributed frames + every 0.5s of the final 2s (cuts early rather than retaking tail faults; max 2 retakes) and verifies spoken-word transcription. Pass 3 mixes voice at `-20 dBFS`, music `<= -38 dBFS`, `1080x1920`, platform AI label, and NY GBL 396-b on-screen disclosure.
- **Deterministic Creator Ranking (`small-creator-finder/scripts/rank_creators.py`)**: Deduplicates by post URL, enforces 7–90d post age, splits `short`/`long` via format or `/shorts/` URL, and scores `strong` iff `followers in [1k, 50k]`, `posts >= 8`, `median_views >= 1,000`, `steadiness >= 0.60` (share `>= 0.5 * median`), and `hit_share <= 0.50` (top post share). Prices via `median_views / 1000 * max_cpm` (+30–50% for 90d ad usage rights); flags comments `< 1 / 1,000` views as suspicious.
- **Calibrated Pre-Flight Copy & A/B Rigor (`customer-message-tester`, `ab-test-analyzer`, `ad-copy-variant-generator`)**:
  - `customer-message-tester` requires `>= 30` anonymized quotes from `>= 8` buyers (`>= 5` "no"s) and refuses to rank copy until synthetic personas achieve `>= 70%` accuracy across 3 runs on `>= 10` historical message pairs separated at `z >= 1.96` (`10+` human responses). Enforces CAN-SPAM opt-out + postal address.
  - `ab-test-analyzer` computes Bonferroni-adjusted two-proportion power (`alpha = 0.05 / k`, 80% power), enforces 14d min / 42d max whole-week runs, invalidates any test with Sample Ratio Mismatch chi-square `p < 0.001`, restricts interim peeking to a single 50% look at `p < 0.001`, requires CI lower bound `>= MDE` to `ship`, and floors segment splits at `100+` conversions/arm.

### 2.4 Landing Pages, Programmatic SEO & AI Agent Storefronts
- **Landing Page Instrumentation (`landing-page-audit`)**: Evaluates 5-point ad message match, mobile `390x844` + desktop `1366x768` ATF, CrUX 75th-percentile CWV (`LCP <= 2.5s / > 4.0s fail`, `INP <= 200ms / > 500ms fail`, `CLS <= 0.1 / > 0.25 fail`), top-of-funnel form `<= 5` fields (no required phone), **tracking failure** if `GA4_sessions < 0.80 * ad_clicks`, key event fires on page load, or redirects drop UTM/`gclid`/`fbclid`.
- **Executable Agent Storefront Middleware (`skills/agent-storefront-builder/scripts/`)**:
  - `agent-storefront.mjs` (223 lines) implements **RFC 9421 Web Bot Auth** (`Ed25519`, `tag="web-bot-auth"`, allowlisted signers `https://chatgpt.com` and `https://muse.ai`, `/.well-known/http-message-signatures-directory`, 60s skew, 24h max TTL, required `signature-agent` + `@authority`/`@target-uri` coverage) and **published IPv4 range verification** (`https://claude.com/.well-known/sail` for `Claude-Agent`/`Claude-User`, `openai.com/chatgpt-user.json`, `perplexity.ai/perplexity-user.json`) with 1h fresh / 24h stale-while-revalidate caching and 2s fetch timeout.
  - Extracts same-request JSON-LD `Product`/`ProductGroup` (rejects `Article`/`BlogPosting` or missing price/currency/stock), emits escaped plain HTML with `Cache-Control: private, no-store`, `x-agent-copy` header, `javascript:` URL stripping, and `?agent-copy=off` buy links. Shopify stores bypass proxy via native `/agents.md`. Local run of `node test-agent-storefront.mjs` verified **41/41 checks passing**.
- **AEO & pSEO Quality Gates (`ai-visibility-audit`, `content-aeo-optimizer`, `brand-answer-monitoring`, `programmatic-seo-builder`)**: Polls 30–40 fixed prompts x 3 fresh runs within 72h across ChatGPT, Perplexity, Gemini, Claude, and Google AI Overviews (2/3 majority separates signal from noise). `content-aeo-optimizer` enforces a 14-point checklist including `robots.txt` allow for `OAI-SearchBot`, `ChatGPT-User`, `GPTBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`, Bing indexing, `< 60`-word direct lead, and matching JSON-LD. `programmatic-seo-builder` enforces `>= 3` variable fields, `<= 10%` required-field null rate, `>= 300` variable words, `<= 60%` sentence overlap across 10 sample pages, 21d 0-click prune candidates, and 90d 0-impression `noindex`.

### 2.5 Paid/Organic Budget Guardrails, Pacing & Telemetry
- **Pacing (`pacing-monitor`)**: Drops partial "today"; projects from 7-day complete run rate (splits weekday/weekend if weekend spend is `>= 25%` lower). Flags outside `85–115%` (`95–105%` or `> 100%` for hard caps). Respects Google's 2x daily overdelivery / `30.4x` monthly ceiling. Marks under-pacers `cannot absorb` on Google `IS_lost_rank >= 20%` or Meta learning-limited / prospecting audience `< 1M`.
- **Daily Anomaly Watch (`anomaly-detection`)**: Evaluates campaigns `>= $10/day` on 14-day rolling z-score (`|z| > 2.0`, dollar impact `>= $10`). **Hard breaks bypass z-score**: `$0` spend on `$10+/d` campaign, `0` conversions when baseline predicts `>= 3`, or Google spend `> 2x` daily budget. Any hard break or `>= $250` impact triggers `act now`.
- **CPA Decomposition (`cpa-diagnostics`)**: Uses multiplicative log-ratios (`ln(CPC_ratio)/ln(CPA_ratio)`, `-ln(CVR_ratio)/ln(CPA_ratio)`) and mix-vs-rate recomputation (flags budget shift if mix explains `>= 30%`).
- **Budget & Bid Rate-Limiters (`ad-spend-allocator`, `budget-scenario-planner`, `channel-mix-optimizer`, `bid-strategy-recommendations`, `wasted-spend-finder`)**:
  - Diminishing-returns power law `conversions = a * spend^b` (`b in [0.3, 1.0]`, `R^2 >= 0.5`, 7d conversion-lag exclusion).
  - Intra-platform moves: exclude learning campaigns (`< 50` conv/7d Meta, Google learning) and `< $10/d`; trim donors `10–15%` (max `20%`), raise recipients `<= 30%` every `3–4` days (never `>= 50%` learning reset).
  - Cross-channel moves: max `15%`/cycle, minimum viable monthly budgets (Google Search `$1,000`, PMax `$1,500`, Meta Manual `$600`, Meta Advantage+ `$1,000`), deduplicated GA4 DDA/MMM outcome only.
  - Google Smart Bidding: tCPA requires `>= 30` conv/30d; tROAS requires `>= 50` conv/30d + `>= 90%` value pass; target adjustments `<= 15%` every `max(14d, 3 * conv_lag)`; zero edits within 14d of prior change.
  - Wasted-spend safety: excludes trailing `conv_lag` days (default 7) from zero-conv cuts; never adds a negative blocking a converting term in the window.

---

## 3. Verified Gaps & Limitations in the Ryze Repo

1. **Prompt-heavy, code-light**: 52 of 54 skills are prose Markdown SOPs—LLMs perform arithmetic (log-regressions, z-scores, chi-square SRM, 2% reconciliations) unless backed by native tools.
2. **Closed connector layer**: `https://connector.get-ryze.ai/mcp` is a hosted black box with zero open-source connector, OAuth, rate-limit, or write-execution code in the repo. LinkedIn, Reddit, and TikTok lack live MCP parity in the skill contracts.
3. **No write-path or instrumentation SDKs**: Zero CAPI/Enhanced Conversions event emitters, server-side GTM templates, webhook ingestors, or pixel/click-ID preservation middleware.
4. **Minor repo inconsistencies**: `tiktok-ads-audit` omits the 2% reconciliation step (45/54 include it; the other 8 are non-rollup generative/qualitative skills). `README.md` + 49 skills call the Ryze MCP "free", whereas the 5 v2.1 skills state "reading account data needs a Ryze plan or the 7-day free trial".
5. **Edge script technical debt**: `agent-storefront.mjs` drops `ipv6_prefixes` from Claude's SAIL file (IPv4-only `inPrefix`) and parses SAIL/JSON-LD/HTML with regex instead of proper parsers.

---

## 4. Rust Platform Architecture: Connectors & Telemetry (Recommendations)

To build a maximally spoonfed autopilot platform, compile Ryze's prose contracts into deterministic Rust crates rather than trusting an LLM with math, reconciliation, or mutation safety.

### 4.1 Recommended Workspace Crates & Connector Traits
- `gtm-connectors`: Uniform async traits abstracting live APIs (Google Ads gRPC/REST, Meta Graph + CAPI, TikTok, Microsoft, LinkedIn, Reddit, GA4 Data API, GSC, Shopify Admin, PageSpeed/CrUX) plus CSV importers implementing the **exact same normalized schema**.
- `gtm-telemetry`: Strongly typed canonical fact tables (ClickHouse/Postgres + Parquet) with built-in cross-source reconciliation and click-ID/UTM lineage.
- `gtm-guardrails`: Deterministic pure-Rust evaluator implementing all Ryze numeric rules, statistical tests (z-test, chi-square SRM, log-OLS diminishing returns, multiplicative CPA bridge), and hard circuit-breakers.
- `gtm-edge-storefront`: Native Rust (`tower`/`axum` middleware or `worker-rs` Cloudflare Worker) port of `agent-storefront.mjs` using `ed25519-dalek` (RFC 9421), `ipnet` (both **IPv4 and IPv6** SAIL/JSON prefixes), `toml`, and `scraper` + `serde_json` (replacing brittle regexes).

```rust
#[async_trait::async_trait]
pub trait AdPlatformConnector: Send + Sync {
    fn platform(&self) -> Platform;
    async fn fetch_daily_metrics(&self, q: MetricQuery) -> Result<Vec<DailyMetricRow>, ConnectorError>;
    async fn fetch_signal_health(&self, account_id: &str, window_days: u16) -> Result<SignalHealthSnapshot, ConnectorError>;
    async fn fetch_change_history(&self, account_id: &str, range: DateRange) -> Result<Vec<ChangeEvent>, ConnectorError>;
    /// Dry-run produces deterministic diff + dollar-at-stake; live write requires SignedApprovalToken.
    async fn apply_mutation(&self, plan: MutationPlan, approval: &ApprovalReceipt) -> Result<MutationOutcome, ConnectorError>;
}

#[async_trait::async_trait]
pub trait ConversionEmitter: Send + Sync {
    /// Emits deduplicated server-side events (Meta CAPI, Google Enhanced/Offline, Reddit/TikTok CAPI)
    /// with deterministic SHA-256 normalized PII match keys and mandatory `event_id`.
    async fn emit_batch(&self, events: &[CanonicalConversionEvent]) -> Result<EmitReport, ConnectorError>;
}
```

### 4.2 Canonical Telemetry & Hygiene Schemas (Rust)

```rust
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct DailyMetricRow {
    pub date: chrono::NaiveDate,
    pub platform: Platform,
    pub account_id: String,
    pub campaign_id: String,
    pub ad_group_id: Option<String>,
    pub ad_id: Option<String>,
    pub delivery_state: DeliveryState, // Active, Learning, LearningLimited, Paused, Disapproved
    pub spend_micros: i64,             // Integer micros prevent float drift in 2% reconciliation
    pub impressions: u64,
    pub clicks: u64,
    pub video_3s_views: Option<u64>,   // Meta hook rate; TikTok maps 2s/6s/100% in extensions
    pub conversions: f64,
    pub conversion_value_micros: i64,
    pub search_is_lost_budget: Option<f32>,
    pub search_is_lost_rank: Option<f32>,
    pub frequency_7d: Option<f32>,
}

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct SignalHealthSnapshot {
    pub platform: Platform,
    pub optimization_event: String,
    pub browser_events_7d: u64,
    pub server_events_7d: u64,
    pub event_match_quality: Option<f32>,      // Meta floor: >= 7.0
    pub dedup_event_id_coverage: f32,          // Require 1.0 on dual browser+server events
    pub enhanced_conversions_ok: Option<bool>, // Google Ads gate
    pub consent_mode_v2_eea_ok: Option<bool>,  // Google Ads EEA gate
    pub duplicate_primary_actions: bool,
    pub platform_to_backend_ratio: f32,        // Meta healthy [0.60, 1.10]; Google [0.80, 1.20]
    pub click_to_session_ratio: Option<f32>,   // Landing page gate: >= 0.80
    pub utm_unassigned_share: Option<f32>,     // GA4 hygiene gate: <= 0.05
}

#[derive(Debug, Clone)]
pub struct ValidatedUtmSpec {
    pub landing_url: url::Url,
    pub utm_source: LowerSlug,   // <= 100 chars, [a-z0-9-], zero PII regex guard
    pub utm_medium: Ga4Medium,   // Closed enum: Cpc | PaidSocial | Email | Affiliate | Organic
    pub utm_campaign: CampaignSlug, // 1:1 with <=7-field NamingConvention
    pub utm_id: String,
    pub utm_content: Option<LowerSlug>,
    pub utm_term: Option<LowerSlug>,
}
```

---

## 5. Deterministic Safety Circuit-Breakers (Recommendations)

Every autonomous or spoonfed action in our Rust engine must pass a **non-LLM circuit-breaker pipeline** before generating recommendations or requesting/executing writes.

| Circuit-Breaker | Trigger Condition (Grounded in Ryze Thresholds) | Enforcement Action |
|---|---|---|
| **1. `ReconciliationBreaker`** | Rollup sum vs platform/account total differs by `> 2%`, or conversion action changed mid-period, or export age `> 30d` (creators) | `HaltAnalysis`: block downstream optimization and surface exact delta + hidden `"other search terms"` share |
| **2. `SignalHealthBreaker`** | Meta EMQ `< 7.0`, CAPI `< 75%` of browser, missing `event_id` dedup, Meta/backend outside `[0.60, 1.10]`; Google duplicate primaries, EC off, EEA Consent Mode v2 missing, Google/backend `> 20%` diff; LP `sessions/clicks < 0.80` or redirect strips `gclid`/`fbclid` | `BlockOptimizationWrites`: force `FixTrackingFirst`; allow only read diagnostics and CAPI/UTM repair tasks |
| **3. `SpendVelocityBreaker`** | Hard-cap projected month-end `> 100%` (or soft pacing outside `[85%, 115%]`, hard cap `[95%, 105%]`); `$0` spend on `$10+/d` campaign; `0` conv when 14d baseline predicts `>= 3`; Google daily spend `> 2x` daily budget; `|z| > 2.0` with `>= $250` dollar impact | `TripAlert` (`ActNow`): freeze budget raises, emit P0 alert with cross-metric cause fingerprint (tracking vs site vs auction vs disapproval), optionally auto-cap if autopilot hard-cap mode is enabled |
| **4. `LearningCooldownBreaker`** | Budget raise `> 30%` (or any delta `>= 50%`); donor trim `> 20%`; budget edit `< 3` days since last edit; bid target delta `> 15%` or `< max(14d, 3 * conv_lag)` since last edit; tCPA `< 30` conv/30d or tROAS `< 50` conv/30d; channel below min viable floor (`$600–$1,500/mo`); Meta `< 50` conv/7d learning | `ClampOrDefer`: automatically clamp deltas to safe bands or schedule deferred execution at cooldown expiry |
| **5. `AttributionTieBreaker`** | Campaign is model-sensitive (on target in one model, `>= 20%` off in another) AND holds `>= 10%` of spend, or Meta view-through share `> 30%`, or `80th_pct_lag > 7d` | `RequireLiftExperiment`: block automatic cuts/scales; enqueue 2–4 week geo holdout or conversion lift design |
| **6. `ExperimentIntegrityBreaker`** | SRM chi-square `p < 0.001`; run `< 14d` or non-whole-week; peeking outside single 50% look (`p < 0.001`); CI lower bound `< MDE`; segment `< 100` conv/arm | `RejectShip`: mark `Invalid` (SRM) or `Extend`; prohibit autonomous winner rollout |
| **7. `AssetPublishBreaker`** | UGC still score `< 8/8` or wrong product shape/label or projected `2x` retake cost `> budget`; pSEO row `< 3` variable fields, null rate `> 10%`, `< 300` variable words, or `> 60%` sentence overlap; Agent Storefront price/stock parity mismatch on staging | `QuarantineAsset`: block paid video render / page publish / edge route deploy; log exact failing check |

### Two-Phase Write & Approval State Machine
```rust
pub enum BreakerDecision {
    Allow { clamped_plan: MutationPlan, warnings: Vec<String> },
    RequireHumanApproval { plan: MutationPlan, dollars_at_stake_30d: i64, reason: String },
    TripAndHalt { breaker: &'static str, severity: Severity, remediation: &'static str },
}
```
1. **Default Read-Only / Approval-Gated**: Mirror Ryze's safety posture—every mutation computes `dollars_at_stake_30d`, passes all 7 circuit-breakers, and writes an idempotent `MutationPlan` to an approval queue (with rollback snapshot + scheduled check date at `7–14` days).
2. **Bounded Autopilot Tier**: Only pre-authorized, reversible actions (e.g., exact-match zero-conv negatives passing `conv_lag` + converting-term protection, hard-cap pacing trims within `<= 20%`, UTM/CAPI auto-healing, pSEO `noindex` after 90d zero-impression) may auto-execute inside an explicit per-account daily dollar-delta envelope.

---

## 6. High-Leverage Build Priorities for Our One-Stop Platform

1. **Port the math first**: Implement `gtm-guardrails` (reconciliation, multiplicative CPA bridge, 14d z-score anomalies, log-OLS diminishing returns, SRM/two-proportion tests, `rank_creators` logic) as deterministic Rust functions exposed via MCP/internal RPC so AI agents orchestrate decisions without hallucinating math.
2. **Close Ryze's biggest product gap—first-party instrumentation**: Ship native Rust `ConversionEmitter` (Meta CAPI + Google Enhanced Conversions + Reddit/TikTok CAPI with unified `event_id` dedup and SHA-256 PII normalization) plus a redirect-safe UTM/`gclid`/`fbclid` validator, verified continuously by `SignalHealthBreaker`.
3. **Productionize the Agent Storefront edge worker in Rust**: Upgrade `agent-storefront.mjs` to a Rust edge/origin middleware supporting **both IPv4 and IPv6** SAIL/OpenAI/Perplexity lists, real RFC 9421 Ed25519 verification, HTML/JSON-LD DOM parsing, and automated 20-page parity smoke tests in CI/cron.
4. **Enforce single-schema dual ingestion**: Preserve Ryze's best UX insight—every diagnostic and autopilot loop accepts either live OAuth connector streams or zero-friction CSV drops through the exact same `DailyMetricRow` contract, letting users see dollar-ranked findings within 60 seconds of onboarding.
