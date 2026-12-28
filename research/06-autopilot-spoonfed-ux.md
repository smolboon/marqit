# Maximally Spoonfed & On Autopilot: Product UX, 60-Second Onboarding, Brand DNA & Trust Ladder Architecture

> **Scope & Epistemic Boundary:** Every statement tagged **[Verified]** is grounded in inspected source repositories under `/tmp/gtm-sources/` or retrieved product/crate documentation. Everything tagged **[Recommended]** is our original product and Rust systems architecture for the unified Marketing + GTM + AEO + SEO + UGC platform. No external metrics, quotes, or undocumented capabilities are fabricated.

---

## 1. Grounded Design Priors (Verified Evidence)

| Source | Verified Capability / Pattern | Architectural Takeaway for Our Platform |
|---|---|---|
| **Brandfetch API** (web) | Domain/URL input triggers live crawl if unindexed; returns SVG/PNG logos (light/dark), hex palettes, fonts, firmographics, and UI design heuristics. | First-2-second "instant brand paint" skins the workspace from the user's URL before LLMs finish. |
| **Jasper Brand Voice** (web) | Ingests URLs/docs to analyze tone, vocabulary, and cadence; users toggle extracted excerpts on/off and test live sample outputs before saving. | Make Brand DNA editable via toggleable verbatim snippets + live voice sandbox, not a static form. |
| **Semrush Copilot** (web) | Domain-only project init synthesizes rankings, technical health, keyword gaps, and rival shifts into proactive dashboard cards. | Replace empty multi-tab reports with ranked, ready-to-act cards surfaced on first load. |
| **Linear Triage Inbox** (web) | Dedicated `Triage` holding pen separate from active backlog; single-key actions (`1` Accept, `2` Decline, `3`/`MM` Duplicate, `H` Snooze), `J`/`K` traversal, `G`+`I` jump, `Cmd+K` palette, `<50ms` optimistic card advance. | Adopt exact keyboard-first triage speed for the Autopilot Queue so founders clear 15 deliverables in 90 seconds. |
| **`coreyhaines31/marketingskills`** (`/tmp/gtm-sources/marketingskills`) | `product-marketing` (v2.4.0) defines a 15-section canonical context doc (`.agents/product-marketing.md`, multi-brand `.agents/brands/<slug>/`) read by every skill; `marketing-loops` (v1.9.1) enforces 9-part loop anatomy (`Check cadence` vs `Acts when`, self-check, idempotency, stop/bail-out) and `loop-guardrails.md` splits **Tier 1 (autonomous-safe)** vs **Tier 2 (gated)** with spend caps (`<=20%` per-run shift), suppression checks, always-escalate list, and mandatory kill switch. | Compile Brand DNA as the single root dependency for every skill; enforce Tier-1 vs Tier-2 boundaries and signal-matched cadences in Rust policy code. |
| **`aaron-marketing-skills`** (`/tmp/gtm-sources/aaron-marketing-skills`) | v20.2.0 structures 120 skills across 7 disciplines + 8 protocol skills (7 truth registries), Lite/Pro/Governed capability ceilings with always-on safety overlays, 8 auditor gates (`SHIP`/`FIX`/`BLOCK`/`UNDECIDED`; 1 veto caps score at `59`, 2+ vetoes emit `BLOCK`; missing evidence returns `NOT_SCORED`), and a 9-module `Skill Dashboard` that refuses to fabricate outcome numbers without a bound `measurement-contract`. | Never fabricate readiness or ROI metrics; enforce deterministic auditor verdicts before any Level-2/3 publish or spend mutation. |
| **`ai-marketing-claude`** (`/tmp/gtm-sources/ai-marketing-claude`) | `/market quick <url>` 60s snapshot and `/market audit <url>` 5 parallel subagents; `scripts/analyze_page.py` deterministically parses HTML meta/headings/alt/CTAs/forms/social links, 18 tracking-script signatures, JSON-LD `@type`, `robots.txt`, and `sitemap.xml`; detects 6 business types (SaaS, E-commerce, Agency, Local, Creator, Marketplace). | Run fast deterministic Rust extractors immediately at `t=0–8s` to populate UI and seed parallel LLM specialists. |
| **`ericosiu/ai-marketing-skills`** (`/tmp/gtm-sources/ai-marketing-skills`) | `ai-visibility-and-ad-gap-snapshot` probes 5 buyer prompts across ChatGPT/Perplexity (10 answers), derives top 3 rivals directly from AI answers, computes `CombinedGapScore`; `content-os-portable-starter` enforces `SIGNAL -> ... -> DRAFT -> APPROVED_FOR_DRAFT_WRITE -> APPROVED_FOR_PUBLISH -> PUBLISHED -> READBACK -> LEARNING`, separating drafting from publishing with zero secrets in config. | Separate `DraftWritten` from `Published` in our state machine; derive initial AEO rival set from live AI answers when connected, or label `Unverified` when keyless. |
| **AEO Crawler & `llms.txt` Standards** (web) | Distinguishes training crawlers (`GPTBot`, `ClaudeBot`) from retrieval/search bots (`OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`), checks WAF `403`/`429` blocks, `/llms.txt` Markdown manifest, JSON-LD identity, and raw HTML parsability. | Include deterministic AEO crawler + `/llms.txt` + raw-HTML checks in the first 10 seconds of onboarding. |
| **Rust Crate Ecosystem** (web) | `reqwest` (async HTTP), `scraper` (`html5ever` + CSS selectors), `spider` (high-throughput crawler w/ optional headless fallback), `robotstxt`, `sitemap`, `tokio-stream`, `axum::response::sse::{Sse, Event, KeepAlive}`. | Native zero-GIL Rust fan-out delivers sub-60s crawling + real-time SSE streaming with minimal memory overhead. |

---

## 2. The 60-Second Zero-Blank-Screen Onboarding Flow (Recommended Architecture)

**Core Principle:** The user enters **only** a domain URL (e.g., `acme.dev`). No multi-page wizard, no blank dashboard, no API keys required on Day 1. The frontend immediately opens an SSE stream (`GET /api/v1/onboarding/sessions/{id}/events`) and progressively hydrates the workspace as Rust Tokio tasks finish.

### 2.1 60-Second Async Pipeline Budget (`tokio::task::JoinSet`)

| Window | Stage | Parallel Rust Tasks | Immediate UI Reveal (Zero Blank Screen) |
|---|---|---|---|
| **0–2s** | `Probe` | DNS/TLS check + HTTP `GET /` (`reqwest`), parse `<title>`, OG tags, favicon/logo, CSS custom properties & inline hex colors (`scraper`). | Workspace shell skins itself in the brand's logo + primary accent; "Scanning `acme.dev`..." header replaces input. |
| **2–8s** | `CrawlSurface` | Parallel fetch of `/robots.txt` (`robotstxt`), `/sitemap.xml` (`sitemap`), `/llms.txt`, and top 8 high-signal internal pages (`/pricing`, `/about`, `/features`, `/docs`, `/blog`, `/customers`, `/integrations`, `/security`) via `reqwest` (fallback to `spider` headless only if raw HTML text `< 150` words). | Live Crawl Map widget lights up: indexed URL count, detected business model (`SaaS`/`E-commerce`/etc.), AI-bot permissions matrix, and detected martech stack chips. |
| **8–18s** | `DeterministicAudit` | Pure-Rust scoring of raw HTML parsability, JSON-LD `@type` graph, heading/meta/alt hygiene, CTA/form friction, tracking pixel coverage, and AI crawler `robots.txt` + `403`/`429` bot-header simulation. | **Instant SEO + AEO Technical Readiness Gauges** animate into place (deterministic scores; unobserved off-site items explicitly badged `NOT_SCORED` / `Connect to unlock`). |
| **18–34s** | `BrandDnaSynthesis` | Structured-output LLM extraction over cleaned page corpus (strict JSON schema) producing ICP, personas, JTBD/pain points, value props, pricing cues, inferred direct/secondary/indirect competitors, and voice rules grounded in verbatim quotes from crawled pages. | **Brand DNA Preview Drawer** populates with inline 1-click chips (`Looks right` / `Edit` / toggleable verbatim voice excerpts). |
| **34–48s** | `AeoLiveProbe` | Run 5 buyer-intent prompts (generated from Brand DNA category + ICP) against enabled AEO probe providers (or cached keyless mode with explicit `Unverified` badge) + score GTM Readiness (positioning clarity, proof density, capture flow, channel footprint). | **Unified Readiness Scorecard** locks in (`AEO` / `SEO` / `GTM` 0–100 + Top 3 Gaps + AI-cited rivals). |
| **48–60s** | `QueueSeed` | 5 parallel skill-worker tasks compile **ready-to-approve Day-1 deliverables** and schedule a 30-day rolling backlog into the Autopilot Queue, passing each draft through the Brand Voice & Auditor Gate (`SHIP`/`FIX`). | **"12 Ready-to-Ship Actions Prepared"** banner fades in; first card opens immediately in Linear/Tinder triage focus (`Press 1 to Approve`). |

### 2.2 Brand DNA Extractor Coverage (10 Structured Domains)
Synthesizing `marketingskills`'s 15-section `product-marketing.md`, Brandfetch visual extraction, and `ai-marketing-claude`'s deterministic parser, the extractor populates a versioned `BrandDna` record with per-field confidence (`VerifiedFromDom`, `InferredByLlm`, `UserConfirmed`):
1. **Identity & Business Type:** Canonical name, one-liner, category shelf, business model (`SaaS`, `Ecom`, `Agency`, `Local`, `Creator`, `Marketplace`).
2. **Visual Tokens:** SVG/PNG logos (light/dark), extracted primary/secondary/surface hex palette, detected webfont families, favicon, OG image.
3. **ICP & Personas:** Target firmographics/size, buyer roles (User, Champion, Decision Maker, Financial Buyer), anti-personas, top 3 JTBD.
4. **Value Props & Proof Points:** Core differentiation, verbatim customer metrics/testimonials, trust badges, notable logos (never fabricated; empty if absent).
5. **Voice & Vocabulary:** 3–5 voice attributes (`Means` / `Doesn't mean` / `Verbatim example`), words to own, banned hype words, tone shifts by channel.
6. **Pricing & Conversion Cues:** Detected tiers/currency, trial/freemium/demo motion, primary CTA copy, form field friction count.
7. **Competitive Set:** Direct, secondary, and indirect competitors mined from comparison links, site copy, and AEO probes.
8. **Tech & Tracking Stack:** Detected CMS/framework, analytics/pixels (GA4/GTM, Meta, LinkedIn, PostHog, Segment, HubSpot, Intercom, Clarity), email/SPF/DMARC DNS cues.
9. **AEO/SEO Structural Surface:** `robots.txt` per-bot rules (`OAI-SearchBot`, `GPTBot`, `PerplexityBot`, `ClaudeBot`), `/llms.txt` status, sitemap URL count, JSON-LD `@type` inventory, SSR vs CSR HTML ratio.
10. **Governance Boundaries:** Approved claim registry seeds (verified numbers only), compliance jurisdiction flags (CAN-SPAM/GDPR/FTC), and channel allowlists.

### 2.3 Instant Readiness Scorecard & Honest Scoring Invariants
- **SEO Readiness (0–100):** Technical crawlability (25%), On-page meta/headings/alt (25%), Structured data/JSON-LD (20%), Internal linking & sitemap health (15%), Raw HTML speed/SSR ratio (15%).
- **AEO Readiness (0–100):** Search-bot access (`OAI-SearchBot`/`PerplexityBot`/`ChatGPT-User` not blocked by `robots.txt` or WAF `403`, 30%), Entity clarity (`Organization`/`Product`/`FAQPage` JSON-LD + `sameAs`, 25%), Extractable answer blocks & `/llms.txt` (20%), Live 5-prompt AI citation share (25% — marked `NOT_SCORED` if keyless, re-weighting visible sub-score with an explicit `Partial — Technical Only` badge).
- **GTM Readiness (0–100):** Above-the-fold positioning clarity (25%), CTA/form conversion friction (20%), Social proof & trust signals (20%), Pricing & offer clarity (15%), Tracking & lifecycle capture (20%).
- **Zero-Hallucination Rule (from `aaron-marketing-skills`):** Any single verified critical veto (e.g., `Disallow: /` blocking `OAI-SearchBot`, missing `noindex` leak on homepage) caps that pillar at **59 (`FIX`)**; 2+ critical vetoes emit **`BLOCK`** and auto-pin a P0 fix card to slot #1 of the Autopilot Queue.

### 2.4 Pre-Populated 30-Day Autopilot Action Queue (Seeded at `t=60s`)
Rather than a generic checklist, Day 1 delivers **compiled, previewable artifacts** partitioned across Weeks 1–4:
- **Ready Now (Day 1, 6–8 Complete Artifacts):** (1) Ready-to-deploy `robots.txt` AI-bot diff, (2) Generated `/llms.txt` manifest, (3) Validated JSON-LD `Organization` + `Product`/`FAQPage` snippet, (4) Homepage Hero + Primary CTA rewrite (before/after diff), (5) Top-3 competitor "X vs Y" comparison brief + outline, (6) 3-email onboarding/welcome sequence draft in Brand Voice, (7) 10-prompt AEO monitoring watchlist, (8) 1-page UGC/creator campaign brief with FTC disclosure checklist.
- **Scheduled Rolling Cadence (Days 2–30):** Week 1 (Technical SEO/AEO fixes + schema PRs + brand DNA lock), Week 2 (2 citation-optimized pillar articles + 5 LinkedIn/X social derivatives + directory submission pack), Week 3 (Creator discovery batch of 15 scored profiles + lifecycle nurture sequence + landing-page A/B hypothesis), Week 4 (AEO citation delta readback + content decay/gap audit + Month-2 budget/channel plan).

---

## 3. The 3-Level Autopilot Trust Ladder (Recommended Architecture)

Autonomy is configured **per workspace and per channel** (so a founder can run SEO technical drafts at Level 2 while keeping Cold Outbound and Paid Ads at Level 1). Every action is classified into **Tier 1 (Read/Analyze/Draft/Stage — reversible)** or **Tier 2 (Publish/Send/Spend/Delete/Settings — externally visible or irreversible)**, mirroring `marketingskills`'s two-tier model and `aaron-marketing-skills`'s fail-closed overlays.

| Dimension | Level 1: Spoonfed Co-Pilot *(Default)* | Level 2: Guarded Autopilot | Level 3: Full Autopilot *(Policy-Bounded)* |
|---|---|---|---|
| **Tier-1 Actions** (crawls, AEO probes, audits, drafts, internal-link suggestions, creator scouting/scoring) | Runs on user click or daily seed; surfaces drafts as cards. | **Runs automatically** on signal-matched cadences (daily mentions/churn, 2–3d ads, weekly SEO/AEO). | **Runs automatically** + triggers self-healing follow-up skills on drift detection. |
| **Tier-2 Actions** (CMS publish, PR merge, email/social send, creator outreach, ad budget/bid shifts) | **100% manual 1-click approval** per card (`Approve` / `Edit` / `Snooze` / `Reject`). Zero autonomous external writes. | **Batched 1-click approval** OR opt-in **Timed Auto-Approve** (e.g., 4h–24h countdown window with push/Slack alert and 1-click `Cancel`/`Undo`) for allowlisted low-impact actions (e.g., meta tags, schema, internal links). Outbound/spend still requires explicit click. | **Policy-bounded autonomous execution** ONLY when: Auditor Verdict = `SHIP`, Brand Voice score `>= threshold`, channel is on explicit allowlist, within spend/volume caps, and suppression/consent checks pass. |
| **Human UX Rhythm** | 5 min/day clearing individual cards in Autopilot Queue. | 10 min 2x/week batch-approving queued packs + reviewing countdown notices. | Concise **Daily Pulse** (actions shipped + undo links) & **Weekly Executive Digest** (outcome deltas + exceptions). |
| **Mandatory Gates** | Schema validation + Brand Voice check. | + Auditor Gate (`SHIP` required for timed auto-approve) + Idempotency keys. | + Budget hard caps (`<=20%` per-run shift), rate limits, anomaly circuit-breakers, cryptographic audit receipt. |

### 3.1 Hard Safety Invariants, Circuit-Breakers & Progressive Trust Promotion
- **Always-Escalate List (Never Auto-Executed Even at Level 3):** Crisis/negative brand replies, legal/medical/financial claims not in the Verified Claims Registry, enterprise/VIP accounts on CRM protect list, destructive deletes/redirects, and any revenue/spend anomaly (`>25%` CPA spike, `>20%` bounce/unsubscribe jump, or broken conversion tracking).
- **Anomaly Circuit-Breaker:** Automatic trip to `PausedForReview` (downgrading the affected channel to Level 1) upon: (a) 2 consecutive `BLOCK` auditor verdicts, (b) daily spend reaching 85% of hard cap ahead of pacing, (c) email bounce rate `>2%` or spam complaint `>0.1%`, (d) connector auth/429 error storm (`>=5` failures in 10 min).
- **Global & Per-Channel Kill Switch:** Persistent top-bar **Pause Autopilot** button (`Shift+Esc` confirm) + `POST /api/v1/workspaces/{id}/kill-switch` atomically flips `autopilot_halted = true`, revokes active worker leases, cancels pending timed auto-approves, and preserves all queued work safely in `PendingReview`.
- **Earned Promotion Nudges:** System never silently escalates autonomy. After a workspace records `>=15` consecutive approvals with `<10%` edit rate and `0` auditor vetoes on a specific action class (e.g., `SeoMetaPatch`), the UI shows a 1-click promotion banner: *"You approved 15/15 SEO meta patches unchanged — graduate this action to Level 2 Guarded?"*

---

## 4. Core Dashboard Surfaces (Recommended Architecture)

Six primary navigation surfaces keep cognitive load minimal while unifying AEO, SEO, GTM, UGC, and Lifecycle:

1. **Autopilot Queue (Default Home — Linear/Tinder-Speed Triage UX)**
   - **Layout:** Left column shows prioritized card stack grouped by `Ready Now`, `Auto-Approving Soon (Countdown)`, and `Escalated / Blocked`; right split-pane renders the live deliverable preview (visual HTML/email/social mockup, unified diff for code/CMS patches, Brand Voice score badge, Auditor Verdict pill `SHIP`/`FIX`/`BLOCK`, and evidence citations).
   - **Keyboard-First Speed (grounded in Linear Triage):** `J`/`K` next/prev card, `1` or `A` Approve & execute (optimistic `<50ms` slide-out + auto-advance), `2` or `D` Reject (inline reason popover that feeds Brand DNA Learnings), `E` inline edit + instant voice re-check, `H` Snooze (1d / 3d / next week), `Shift+A` Batch-Approve filtered `SHIP` cards, `Cmd+K` command palette.
   - **Undo Safety Net:** Every approved Tier-2 action enters a configurable `30s–5m` dispatch grace buffer ("Publishing in 45s — `Z` to Undo") before the external connector fires.

2. **Unified Growth Scoreboard (AEO + SEO + UGC + Lifecycle)**
   - **4-Pillar North-Star Strip:** `AEO Citation Share` (prompt share-of-voice across ChatGPT/Perplexity/AI Overviews + `CombinedGapScore`), `SEO Health & Traffic`, `UGC / Creator Reach & EMV`, and `Lifecycle Pipeline / Activation`.
   - **Honest Measurement Contract (from `aaron-marketing-skills` Skill Dashboard):** Strictly separates **Operational Counters** (cards shipped, pages patched, briefs sent) from **Verified Business Outcomes** (clicks, signups, revenue). Outcomes render numeric before/after deltas **only** when a live analytics/CRM connector is bound; otherwise they show an honest `Unbound — Connect GA4/GSC/Stripe to measure` callout rather than synthetic ROI estimates.
   - **Attribution Timeline:** Maps shipped Autopilot Queue receipts directly onto metric trendlines so founders see which exact approved card moved the needle.

3. **Brand DNA Vault**
   - **Living Canonical Context:** Renders the 10-domain Brand DNA with semantic versioning (`v1.0`, `v1.1`), full diff changelog, and multi-brand workspace switcher (for agencies).
   - **Interactive Curation:** Visual token board (logos, hex swatches, font previews), Jasper-style toggleable verbatim voice excerpts + live **"Test Voice" playground**, and 4 lightweight embedded **Truth Registries** (Verified Claims & Numbers, Entity/Schema Facts, Competitor Dossiers, Compliance/Suppression Rules). Every edit re-validates queued drafts for claim drift.

4. **Compiled Marketing Skills Launcher**
   - **Intent Router + Catalog:** Single natural-language bar ("Build a Product Hunt launch kit" or "Audit our pricing page for AEO") backed by a browsable catalog organized into 7 disciplines (Narrative, AEO/SEO, CRO/Landing, Lifecycle Email, Social/Short-Form, Paid Ads, Creator/UGC, Launch).
   - **Transparent Run Cards:** Every skill card displays required Brand DNA sections, connector mode (`Keyless Ready` vs `Needs GSC/Meta`), estimated execution time/credits, output deliverable type, and 1-click **Run to Queue** (or **Schedule as Loop** with signal-matched cadence presets).

5. **Creator Hub (UGC & Influencer Pipeline)**
   - **End-to-End Creator Kanban:** `Scouted (Auto)` -> `Fit-Scored (STAR)` -> `Brief Ready` -> `Outreach Queued` -> `Active` -> `Content Audit` -> `Amplified`.
   - **Spoonfed Workflows:** Auto-discovers niche creators matching Brand DNA ICP, scores suitability & audience authenticity, pre-generates tailored creator briefs + hook scripts + FTC `#ad` compliance blocks, stages personalized outreach DMs/emails into the Autopilot Queue, and runs `creator-content-auditor` checks on submitted UGC before whitelisting/repurposing.

6. **Integrations & Policy Console**
   - **Scoped Adapter Matrix (from `content-os-portable-starter`):** Categorized connectors (CMS/Git: Webflow, WordPress, Shopify, GitHub PR; Search/AEO: GSC, GA4, Perplexity/OpenAI probes; Outbound/CRM: Resend, HubSpot, PostHog; Paid/Social: Meta, Google Ads, LinkedIn, X, TikTok; Creators: Modash/email).
   - **Explicit Permission Scopes:** Every connector separates `Read`, `DraftWrite`, and `LivePublish/Spend` toggles via OAuth/device flow (secrets live in encrypted KMS vault, never in project config). Includes the **Trust Ladder Matrix** (L1/L2/L3 toggles per channel), budget/rate caps, and emergency kill-switch audit log.

---

## 5. Rust Domain Models, State Machines, API & SSE Contract (Recommended Implementation Spec)

### 5.1 Core Domain Models & State Machine Enums (`crates/gtm-domain/src/autopilot.rs`)

```rust
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum AutonomyLevel { CoPilot, GuardedAutopilot, FullAutopilot }

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ActionRiskTier { Tier1AutonomousSafe, Tier2GatedExternal, AlwaysEscalate }

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum AuditorVerdict { Ship, Fix, Block, Undecided }

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ScoreState { Scored, PartialTechnicalOnly, NotScored }

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum CardState {
    Drafting,
    PendingReview,            // Default landing state for L1 & gated L2
    AutoApproveScheduled,     // L2 timed countdown; cancellable before execute_after
    ApprovedGraceBuffer,      // 30s-5m reversible undo buffer prior to external write
    Executing,                // Connector mutation in flight (idempotency_key locked)
    DraftWritten,             // Written to CMS/PR draft only (distinct from Published)
    Published,                // Live external effect confirmed w/ ActionReceipt
    Snoozed,                  // Hidden until snoozed_until
    Rejected,                 // Terminal; optional reason logged to BrandDna learnings
    BlockedByGate,            // AuditorVerdict::Block or missing evidence/consent
    RolledBack,               // Undo or post-publish rollback completed
}

impl CardState {
    pub fn can_transition_to(self, next: Self) -> bool {
        use CardState::*;
        matches!((self, next),
            (Drafting, PendingReview | AutoApproveScheduled | BlockedByGate)
            | (PendingReview, ApprovedGraceBuffer | Snoozed | Rejected | BlockedByGate)
            | (AutoApproveScheduled, ApprovedGraceBuffer | PendingReview | Rejected)
            | (Snoozed, PendingReview | Rejected)
            | (BlockedByGate, Drafting | PendingReview | Rejected)
            | (ApprovedGraceBuffer, Executing | PendingReview) // PendingReview = Undo!
            | (Executing, DraftWritten | Published | BlockedByGate)
            | (DraftWritten, ApprovedGraceBuffer | Published | RolledBack)
            | (Published, RolledBack)
        )
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrandDna {
    pub workspace_id: Uuid, pub version: u32, pub domain: String, pub business_model: String,
    pub visual_tokens: VisualTokens, pub icp_summary: String, pub value_props: Vec<String>,
    pub voice_attributes: Vec<VoiceAttribute>, pub banned_terms: Vec<String>,
    pub competitors: Vec<CompetitorRef>, pub detected_stack: Vec<String>,
    pub verified_claims: Vec<VerifiedClaim>, pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VisualTokens {
    pub logo_light_url: Option<String>, pub logo_dark_url: Option<String>,
    pub primary_hex: Option<String>, pub accent_hex: Option<String>, pub fonts: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VoiceAttribute {
    pub attribute: String, pub means: String, pub does_not_mean: String,
    pub verbatim_example: Option<String>, pub enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CompetitorRef { pub name: String, pub domain: String, pub tier: String }

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VerifiedClaim { pub claim_id: Uuid, pub statement: String, pub source_url: String }

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReadinessScorecard {
    pub aeo_score: Option<u8>, pub aeo_state: ScoreState,
    pub seo_score: Option<u8>, pub seo_state: ScoreState,
    pub gtm_score: Option<u8>, pub gtm_state: ScoreState,
    pub verdict: AuditorVerdict, pub veto_reasons: Vec<String>, pub top_gaps: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ActionCard {
    pub id: Uuid,
    pub workspace_id: Uuid,
    pub skill_slug: String,
    pub channel: String,
    pub title: String,
    pub impact_rank: u8,
    pub risk_tier: ActionRiskTier,
    pub state: CardState,
    pub verdict: AuditorVerdict,
    pub brand_voice_score: f32,
    pub idempotency_key: String,
    pub preview_payload: serde_json::Value,
    pub execute_after: Option<DateTime<Utc>>,
    pub snoozed_until: Option<DateTime<Utc>>,
    pub receipt_ref: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AutopilotPolicy {
    pub workspace_id: Uuid,
    pub default_level: AutonomyLevel,
    pub channel_overrides: std::collections::BTreeMap<String, AutonomyLevel>,
    pub daily_spend_cap_cents: u64,
    pub max_budget_shift_pct: u8,          // Hard cap <= 20
    pub max_daily_sends: u32,
    pub min_brand_voice_score: f32,        // e.g. 0.85 for L3
    pub grace_buffer_secs: u64,            // Undo window before connector fire
    pub autopilot_halted: bool,            // Global kill switch
    pub circuit_breaker: CircuitBreakerState,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "status", rename_all = "snake_case")]
pub enum CircuitBreakerState {
    Closed,
    Open { reason: String, tripped_at: DateTime<Utc>, affected_channel: Option<String> },
}
```

### 5.2 REST & SSE API Surface (`axum` Router)

| Method & Path | Purpose | Key Contract / Guarantee |
|---|---|---|
| `POST /api/v1/onboarding/sessions` | Start URL-only onboarding (`{"url": "https://acme.dev"}`) | Normalizes URL, checks SSRF blocklist, spawns `tokio::task::JoinSet`, returns `202 { session_id, workspace_id, sse_url }`. |
| `GET /api/v1/onboarding/sessions/{id}/events` | Real-time 60s onboarding SSE stream | Supports `Last-Event-ID` replay from Postgres/Redis ring buffer; `KeepAlive::new().interval(10s)`. |
| `GET/PATCH /api/v1/workspaces/{id}/brand-dna` | Read or update Brand DNA Vault | Optimistic concurrency (`expected_version`), appends immutable changelog entry, flags drifted drafts. |
| `GET /api/v1/workspaces/{id}/queue` | List Autopilot Queue cards | Cursor-paginated, filterable by `state`, `channel`, `verdict`, `risk_tier`; returns pending countdowns. |
| `POST /api/v1/workspaces/{id}/queue/{card_id}/decision` | Single-card triage (`approve` / `edit_approve` / `snooze` / `reject` / `undo`) | Enforces `CardState::can_transition_to`, writes audit event, schedules grace buffer on `approve`. |
| `POST /api/v1/workspaces/{id}/queue/batch-approve` | 1-click batch approval for `SHIP` cards | Rejects any card with `verdict != Ship` or `AlwaysEscalate` fail-closed. |
| `PUT /api/v1/workspaces/{id}/trust-policy` | Update L1/L2/L3 policy, caps & allowlists | Validates `max_budget_shift_pct <= 20`; never enables L3 on `AlwaysEscalate` actions. |
| `POST /api/v1/workspaces/{id}/kill-switch` | Global or per-channel emergency halt | Atomic DB write + Redis pubsub broadcast cancels in-flight grace buffers & worker leases in `<500ms`. |
| `POST /api/v1/workspaces/{id}/skills/{slug}/run` | Launch compiled marketing skill | Hydrates Brand DNA automatically; streams progress or emits drafted `ActionCard`s to Queue. |
| `GET /api/v1/workspaces/{id}/scoreboard` | Fetch Unified Growth Scoreboard | Separates `operational_counters` from `verified_outcomes` (`unbound` when connectors absent). |

### 5.3 Real-Time Onboarding SSE Event Schema & Axum Handler Pattern

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "payload", rename_all = "snake_case")]
pub enum OnboardingSseEvent {
    SessionStarted { session_id: Uuid, domain: String, budget_secs: u16 },
    VisualTokensReady { tokens: VisualTokens, page_title: String },              // ~1-2s
    CrawlProgress { pages_fetched: u32, sitemap_urls: u32, stack: Vec<String> }, // ~2-8s
    TechnicalAuditReady { aeo_partial: u8, seo_score: u8, vetoes: Vec<String> }, // ~8-18s
    BrandDnaDraftReady { brand_dna: BrandDna, low_confidence_fields: Vec<String> }, // ~18-34s
    ScorecardFinalized { scorecard: ReadinessScorecard },                        // ~34-48s
    ActionCardSeeded { card: ActionCard, seeded_count: u32, target_count: u32 }, // ~48-60s
    OnboardingCompleted { workspace_id: Uuid, total_cards: u32, elapsed_ms: u64 },
    StageDegraded { stage: String, reason: String, fallback_applied: String },   // Graceful fail-closed notice
}
```

**Axum SSE Implementation Notes:** Persist every emitted `(seq_id: u64, OnboardingSseEvent)` row per session and fan out via `tokio::sync::broadcast::Sender<(u64, OnboardingSseEvent)>`. On reconnect with `Last-Event-ID`, stream missed DB rows first, then attach the live `BroadcastStream` mapped into `axum::response::sse::Event::default().id(seq.to_string()).event(event_type).json_data(&evt)?`, wrapped in `Sse::new(stream).keep_alive(KeepAlive::new().interval(Duration::from_secs(10)).text("ping"))`. If any sub-task times out (e.g., slow sitemap or rate-limited AEO probe), emit `StageDegraded` with explicit `NotScored` fields rather than stalling the 60-second completion SLA.
