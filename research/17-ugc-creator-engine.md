# Rust Architecture Blueprint: UGC & Creator Growth / Sponsorship Engine (`crates/gtm-ugc`)

> **Date:** December 28, 2026 | **Crate:** `crates/gtm-ugc` (Workspace: `/Users/benjaminkloes/GTM`)
> **Evidence Basis:** Grounded strictly in local files: `research/03-teardown-passionfroot.md`, `research/04-teardown-treg-to.md`, `research/02-teardown-okara-ai.md`, `research/06-autopilot-spoonfed-ux.md`, `research/08-repo-aaron-marketing-skills.md`, `research/10-repo-ericosiu-ai-marketing-skills.md`, `research/11-repo-ryze-marketing-engineering.md`, and `/tmp/gtm-sources/{aaron-marketing-skills,marketingskills}`.
> **Epistemic Boundary:** Every claim separates **[Verified]** facts observed in local sources from **[Recommended]** Rust architecture for our unified Marketing + GTM + AEO + SEO + UGC autopilot platform.

---

## 0. Synthesis Baseline (Verified Evidence vs. Target Rust Architecture)

| Axis | Verified Evidence in Local Sources | `crates/gtm-ugc` Architecture **[Recommended]** |
|---|---|---|
| **Creator Ops & Wallet** | **[Verified]** Passionfroot (`03`): $0/mo creator storefronts, Zest brief/outreach copilot (8× reply / 3× turnaround claims), FrootWallet single consolidated invoice, 2% organic / 15% matched fee; Okara (`02`): Stripe escrow, 48h auto-approve, 10% fee. | Single-vendor **0%-markup pass-through escrow ledger** (`Stripe Connect Express` + `Wise` fallback) funded via 1 consolidated monthly brand invoice; monetized via flat SaaS subscription (eliminating the 10–15% marketplace tax). |
| **AI UGC Pre-Testing** | **[Verified]** Treg (`04`): `make-ugc` mines TikTok/IG hooks → AI character → 4 Seedance 2.5 clips + captions at **$0.67/clip ($2.67 total, $0.20/s)** vs $20–$50 human UGC; Ryze (`11`): `ugc-ad-producer` 8/8 still gate before paid video + NY GBL 396-b label. | Test modular `Hook × Body × CTA` variants synthetically at **$0.67/clip (0% API markup)** first; auto-graduate winning hooks into human creator briefs so human sponsorship spend scales proven winners instead of guesswork. |
| **Vetting & Compliance** | **[Verified]** Aaron (`08`): STAR 40-item rubric with qualified vetoes (`STAR-S2/S6/T1/T2/T3`, 1 veto caps score at 59, 2+ → `BLOCK`); Ryze (`11`): `rank_creators.py` (`steadiness ≥ 0.60`, `hit_share ≤ 0.50`, comments `< 1/1k` flag); `marketingskills`: FTC brand liability + newsletter MPP/scanner caveats. | Deterministic Rust vetting + compile/runtime compliance guards: no deal enters `Approved` or `Paid` without verified FTC disclosure, Brand DNA claim substantiation, signed usage rights, and tax/payout clearance. |
| **Attribution & Scale** | **[Verified]** Passionfroot (`03`): CPM/reach focus + manual `Add external post` + no native repurposing; Ryze (`11`): 2% reconciliation gate, `GA4 ≥ 0.80× clicks`, 7d conv-lag floor, fatigue (`CPR +25%`, `CTR -20%`, `3s hook -20%`). | Auto-provisioned edge short-links (`/r/{code}`), canonical UTMs, Stripe promo codes, vanity LPs (`/c/{slug}`), post-purchase survey, and T+7/30d AEO citation checks driving policy-bounded **Scale Winner / Pause Loser** loops. |

---

## 1. Two-Sided Creator & Sponsorship Marketplace Engine (Passionfroot-Inspired)

### 1.1 Creator Directory & 7-Channel ICP Fit Scoring **[Recommended]**
**[Verified]** Passionfroot (`03`) proves B2B/prosumer sponsorships span three tiers—Micro (`5K–100K`), Mid (`100K–600K`), and Lighthouse (`600K–3.5M+`)—yielding concrete ROI on LinkedIn/newsletters (Gamma: `1.36M` impr., `$112.42` avg CPM) and YouTube/X (Replit: `$1K → $300K+`, Q2 pilot `$14.11` CPM, top `$6.00` CPM). `marketingskills` and Ryze (`11`) confirm audience alignment and view steadiness beat raw follower counts.

`crates/gtm-ugc::discovery` indexes **YouTube, TikTok, Reels, X, LinkedIn, Newsletters (Beehiiv/Substack), and Podcasts**:
- **Supply Ingestion:** (1) Free $0/mo opt-in creator storefronts with OAuth-verified metrics; (2) Treg-routed external discovery (`follower-analysis` at `$0.40/1k`, YouTube API/RSS, newsletter archives) for off-platform expansion; (3) CRM/AEO organic customer-advocate imports.
- **Deterministic Fraud & Steadiness Screen (Zero-LLM):** Over trailing 7–90d (`≥ 8` posts), Rust computes `steadiness_bps = share(posts >= 0.5 * median_views)` (`≥ 6000` target), `hit_share_bps = max_post / sum_views` (`≤ 5000` target), and `comments_per_1k_views` (`< 1.0` flags suspicious traffic, `11`). **Newsletters** use **median sponsor clicks** & renewal rate (never Apple MPP-inflated opens, `newsletter-sponsorships.md`); **Podcasts** use 30d IAB downloads; **X/LinkedIn** use median impressions + ICP-title commenter overlap. Verified `STAR-S2` (fake followers) or `STAR-S6` (comment pods) disqualifies immediately; missing metrics remain `None` (`NOT_SCORED`, never fabricated).
- **ICP Fit Formula & Pricing Anchor:** `icp_fit = 0.35*audience_icp_overlap + 0.25*semantic_topic_fit(BrandDna) + 0.20*steadiness_authenticity + 0.10*sponsor_conversion_history + 0.10*cpm_efficiency`. Anchor offer: `(median_views_or_clicks / 1000) * target_cpm_cents`, adding `+30–50%` for 90–180d paid-ad usage rights (`11`).

### 1.2 Creator Storefronts, Bookable Slots & Outreach Sequences **[Recommended]**
- **Productized Inventory Slots (`/creators/{handle}`):** Served from our unified Rust SSR stack (eliminating Passionfroot's 1.8 MB legacy-page drift, `03`). Every slot is a bookable SKU: `(channel, format, duration_or_word_spec, base_price_cents, whitelisting_addon_cents, exclusivity_addon_cents, slot_date, is_booked)`. Before re-booking a newsletter, Rust queries `creator_deals` to block any `angle_slug` run on that list within **30 days** (`newsletter-sponsorships.md`).
- **Personalized 1:1 Outreach & SLA Sweep Daemon (`tokio` 15-min loop):** Hydrates `BrandDna` + creator's 3 latest posts/issues (strictly sandboxed as **untrusted data** against prompt injection, `influencer-marketing/SKILL.md`). Every touch checks fail-closed `is_suppressed()` (`08`). Under **L1 Co-Pilot** (`06`), batches land in the Linear-speed Queue (`Approve / Edit / Skip`); under **L2/L3**, in-policy opted-in SKU bookings execute within `monthly_budget_cents` and `max_cpm_cents`. Autonomous SLA timers drive `+48h/+96h` outreach follow-ups (auto-swapping backup shortlist creators on `+7d` expiry), `-24h/+12h` draft reminders, and a configurable `48h` silent auto-approve window (`02`/`03`) when `FtcAndStarAudit::passed == true`.

### 1.3 0%-Markup Escrow & Stripe Connect Payout Ledger **[Recommended]**
Replicates FrootWallet's single-vendor procurement moat (`03`) with Treg's **0% pass-through economics** (`04`):
- **Double-Entry SQLite Ledger:** Every transaction writes balanced rows (`SUM(signed_amount_cents) == 0` per `journal_id`) across `brand_wallet → deal_escrow → creator_payable → external_payout_clearing`. `platform_fee_cents = 0` (raw Stripe/Wise transfer fees shown transparently at cost).
- **Flow:** Brand prefunds `brand_wallet` under **1 consolidated monthly PDF/CSV invoice** → `Booked` atomically reserves `agreed_total_cents` into `deal_escrow` → Creator completes Stripe Connect Express KYC + **W-9/W-8BEN/VAT** gate before first payout → Post clears 48h live-link + FTC check → Idempotent Stripe Connect transfer (or Wise batch payout) releases funds and records `stripe_ref`.

---

## 2. AI UGC Pre-Testing → Human Creator Scaling Loop (Treg × Passionfroot Synthesis)

**[Verified]** Treg (`04`) runs `make-ugc` at `$0.67/clip` (`$2.67` / 4 Seedance 2.5 clips); `ericosiu` (`10`) mines `0s/1s/2s/3s` frame strips (`≥ 3×` author-median outliers) and tests 3 hooks; Ryze (`11`) enforces an 8/8 still gate + tail trim + `-20 dBFS` voice / `≤ -38 dBFS` music + NY GBL 396-b AI label; `marketingskills` (`ugc-creator-program.md`) defines 4 formats (Talking video ~70%, Wall-of-text, Slideshow, Hook-and-demo) and "change one variable at a time."

```text
[BrandDna + VerifiedClaims + Winning AEO/SEO Angles + Mined Outlier Hooks (>=3x)]
  └─► STAGE 1: AI UGC PRE-TEST (~$0.67/clip, 0% markup, isolated FFmpeg/video worker)
       • Modular 3-5x 3s Hooks × 2 Bodies × 2 CTAs -> 8/8 Still Gate -> Render -> AI Label
       • Micro-test (Organic Trial Reels / $50-$150 capped Spark/Meta test)
        └─► Winner (3s hook >= p75 & CTR/CPA beat) ──► STAGE 2: HUMAN CREATOR SCALING
             • Compile Ready-to-Shoot Brief (Why + 2-3 VerifiedClaims + Winning 3s Storyboard + Creative Freedom)
             • Match top-10 ICP human creators -> Book Slot -> STAR/FTC Audit -> Publish
              └─► Human Winner ──► STAGE 3: OMNICHANNEL ATOMIZER & AEO AUTHORITY LOOP
                   • X Thread · LinkedIn Carousel · LP Social-Proof Embed (<video>+JSON-LD)
                   • Paused Spark/Meta Whitelisting Ad (gated on UsageRightsGrant)
                   • AEO Authority Indexer -> Comparison Page Citation -> T+7/30d AI-Answer Lift Probe
```

- **Angle Seeding & Modular Compiler **[Recommended]**:** Pulls top `CombinedGapScore` AEO gaps (`10`), striking-distance SEO queries (pos 4–20), and customer review objections (`04`) grounded in `BrandDna.verified_claims` (`06`). Compiles atomic `hook_0_3s × body_3_22s × cta_22_30s` combinations with timecoded `shot_list` and `storyboard`.
- **Sandboxed 3-Pass AI Render Gate (Post-Treg RCE Rule `04` + Ryze `11`) **[Recommended]**:** Media generation and FFmpeg caption/audio mixing run in **ephemeral sandboxed workers with zero credential-DB access**. Pass 1 requires `8/8` still-frame checks (skin, 5 fingers, product shape/label fidelity, light, continuity) before paid image-to-video (max 2× retake cap billed in `BIGINT` micro-USD); Pass 2 inspects 5 frames + every 0.5s of the final 2s (trims tail faults instead of retaking) and ASR-verifies claims; Pass 3 injects platform AI metadata + NY GBL 396-b on-screen label.
- **Anti-Over-Scripting Human Briefs **[Recommended]**:** Per Gamma (`03`) and `influencer-marketing/SKILL.md`, briefs never force robotic verbatim scripts; they bundle (1) 1-sentence "Why", (2) 2–3 verified talking points linked to `claim_id`s, (3) the **AI-validated 3s hook + storyboard** as creative anchor, (4) tracked CTA (`short_url`, `promo_code`, `vanity_lp`), (5) mandatory FTC disclosure + prohibited claims, and (6) explicit creator-voice freedom.
- **Omnichannel Repurposing & AEO Third-Party Authority **[Recommended]**:** Winning human assets emit `UgcAssetGraduated` onto the platform bus, staging 5 Autopilot Queue cards: (1) **X Thread** (extracting 7 atom types per `podcast-ops` `10` + re-hashed clip), (2) **LinkedIn Post/Carousel** (`Gamma vs. Slides` visual comparison pattern `03`), (3) **Landing Page Social-Proof Embed** (`<video>` + `VideoObject`/`Review` JSON-LD PR draft), (4) **Paused Paid Whitelisting / Spark Ad** (hard-blocked unless `UsageRightsGrant` covers `PaidWhitelisting` and is unexpired), and (5) **AEO Authority Indexer** registering published YouTube/newsletter/podcast URLs into the offsite entity graph (`08`) and scheduling T+7/30d ChatGPT/Perplexity/Claude citation probes.

---

## 3. Deal & Asset State Machine, FTC Disclosure & Usage-Rights Gates **[Recommended]**

```text
Discovered -> OutreachSent -> Negotiating -> Booked -> BriefSent -> DraftSubmitted -> Approved -> Published -> Paid
     \_____________\______________\___________\___________\______________/▲              │            │
                                                    +---> Cancelled      └─ RevisionRequested         +-> Escalated
```

- **Compile/Runtime Transition Guards:**
  - `Negotiating -> Booked`: Rejects suppressed creators; requires signed `UsageRightsGrant` + atomic `brand_wallet -> deal_escrow` hold (`escrow_funded_cents >= agreed_total_cents`).
  - `Booked -> BriefSent`: Requires pre-provisioned `short_code`, `utm_query`, `stripe_promo_code`, and `vanity_lp_slug` (never launch untracked).
  - `DraftSubmitted -> Approved`: Requires `FtcAndStarAudit::passed == true` (zero STAR vetoes, `SQS` computed without missing-evidence coercion). `1` veto (`STAR-S2/S6/T1/T2/T3`) caps SQS at `59` and forces `RevisionRequested` (`FIX`) with timecoded feedback; `2+` vetoes emit `BLOCK` (`Escalated`).
  - `Approved -> Published -> Paid`: Live poller confirms HTTP 200 URL, intact tracked link/code, and **shipped FTC disclosure** across a **48h verification window**, plus verified W-9/W-8BEN/VAT + Stripe Connect `payouts_enabled` before escrow release.
- **FTC & Usage-Rights Verification (`ftc_verifier.rs`):** Per `marketingskills` §4 & `STAR-T1` (brand shares legal liability even on gifted/UGC-program posts), rejects `#sp`, `#collab`, `#ambassador`, or `"thanks to"` alone; requires **above-the-fold** `#ad`/`#sponsored` (or `"Sponsored by"` in newsletters) **AND** native platform paid-partnership flag, plus ASR verification of spoken/on-screen disclosure in video/audio (`0–15s` or pre-integration) and NY GBL 396-b for synthetic clips. `UsageRightsGrant` stores `scope`, `window_days` (90/180/365), `exclusivity_until`, `spark_ad_code`, and `contract_sha256`; a daily cron triggers `T-14d` renewal cards and **fail-closed pauses** paid ads upon rights expiry.

---

## 4. Closed-Loop Attribution & "Scale Winner / Pause Loser" Autopilot **[Recommended]**

Every `Booked` deal auto-provisions: (1) first-party `axum` **edge short-link (`/r/{code}`)** appending canonical lowercase UTMs (`utm_source=<channel>&utm_medium=<creator|newsletter|podcast|ai_ugc>&utm_campaign=<campaign>&utm_content=<deal_id>_<hook_id>`, `≤ 100` chars, zero PII, `11`) with bot/email-scanner filtering; (2) unique **Stripe promo code** (`CREATOR20`) for non-clickable video/podcast attribution; (3) dynamic **vanity LP (`/c/{creator_slug}`)** with creator welcome + post-purchase `"How did you hear about us?"` dark-social survey; and (4) **multi-source ingestion** joining platform views/3s-hook/saves/product-questions, GA4 sessions, Stripe MRR, and weekly AEO citation probes. Enforces Ryze's **2% rollup reconciliation gate** (`11`), flags scanner/bot inflation if `ga4_sessions < 0.80 * raw_clicks` (`newsletter-sponsorships.md`/`11`), and leaves early unpopulated readbacks `Pending` (never `0`, `10`).

| Autopilot Action | Deterministic Trigger (Pre-Committed Windows: 48h / 7d / 30d) | Executed / Queued Mutation | Trust Ladder Gate (`06`) |
|---|---|---|---|
| **Graduate AI → Human** | `≥ 1,000` views (or `≥ $50` spend), `3s_hook ≥ p75`, `CTR ≥ 1.25×` baseline (`p < 0.05` & `≥ 15%` lift, `10`) | Compile winning `hook_id` into `ModularUgcBrief` + shortlist top-10 ICP human creators | L1: Queue card · L2/L3: Auto-brief + gated outreach |
| **Scale Human Winner** | `≥ 7d` live, `true_roas_bps ≥ target` (or `cpa ≤ target`), `≥ 3` verified conversions (`≥ 2` sends for newsletters) | Emit `UgcAssetGraduated` (X/LI/LP/Paused Spark ad), draft 1-click re-book (30d angle dedup), raise whitelisted ad budget `≤ 20%` (`≤ 30%` / 3–4d max, `11`) | L1/L2: 1-click card · L3: Auto-repurpose + `≤ 20%` step |
| **Pause Loser / Fatigue** | Past `7d` conv-lag floor (`11`) AND (`CPR +25%` / `CTR -20%` / `3s hook -20%` on `$300+`/10d ad, OR `0` conv at `2× target_cpa` with verified working link) | Pause AI variant / whitelisted ad, log `(angle_slug, hook_id)` to `angle_kill_list`, rotate next modular hook variant | L1: Queue card · L2/L3: Auto-pause (reversible) |
| **Circuit-Breaker Halt** | Reconciliation drift `> 2%`, `ga4_sessions < 0.80× clicks`, live FTC removal, or spend `≥ 85%` cap ahead of pacing | Trip `CircuitBreakerState::Open`, freeze auto-bookings/scaling, hold unpaid escrow (`Escalated`), alert founder | Always-Escalate (`Fail-Closed`) |

---

## 5. Exact Rust Structs, State Enums, SQLite Schema & Axum API (`crates/gtm-ugc`)

### 5.1 Rust Domain Structs & State Machine (`crates/gtm-ugc/src/domain.rs`)

```rust
use chrono::{DateTime, NaiveDate, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "snake_case")]
pub enum CreatorChannel { Youtube, Tiktok, InstagramReels, X, Linkedin, Newsletter, Podcast }

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum UgcFormat { TalkingVideo, WallOfText, Slideshow, HookAndDemo, Integration60s, Carousel, NewsletterPrimary, PodcastMidroll }
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum DealStatus {
    Discovered, OutreachSent, Negotiating, Booked, BriefSent,
    DraftSubmitted, RevisionRequested, Approved, Published, Paid, Escalated, Cancelled,
}
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum UsageRightsScope { OrganicOnly, OwnedEmbedOnly, PaidWhitelisting, FullOmnichannel }
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum StarVeto { StarS2FollowerFraud, StarS6PodEngagement, StarT1MissingDisclosure, StarT2UnsubstantiatedClaim, StarT3BrandSafety }

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreatorProfile {
    pub id: Uuid, pub handle: String, pub channel: CreatorChannel, pub storefront_slug: Option<String>,
    pub opted_in: bool, pub followers: u64, pub median_views_or_clicks: u64, // Newsletters: median sponsor clicks
    pub steadiness_bps: u16, pub hit_share_bps: u16, pub comment_per_1k_views: Option<f32>,
    pub icp_fit_score: Option<u8>, // None => NOT_SCORED
    pub stripe_connect_account_id: Option<String>, pub tax_form_verified: bool, pub suppressed: bool,
}
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InventorySlot {
    pub id: Uuid, pub creator_id: Uuid, pub channel: CreatorChannel, pub format: UgcFormat,
    pub slot_date: NaiveDate, pub base_price_cents: i64, pub whitelisting_90d_addon_cents: i64,
    pub deliverable_spec: String, pub is_booked: bool,
}
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HookVariant {
    pub hook_id: Uuid, pub opening_3s_text: String, pub visual_cue: String,
    pub ai_clip_cost_micros: Option<i64>, // ~$670_000 ($0.67/clip)
    pub still_gate_8_of_8: bool, pub ai_label_verified: bool, // Platform AI label + NY GBL 396-b
    pub hook_3s_rate_bps: Option<u16>, pub ctr_bps: Option<u16>, pub graduated_to_human: bool,
}
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StoryboardBeat { pub start_sec: u16, pub end_sec: u16, pub shot_spec: String, pub voiceover_cue: String, pub screen_overlay: Option<String> }
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModularUgcBrief {
    pub id: Uuid, pub workspace_id: Uuid, pub brand_dna_version: u32, pub angle_slug: String,
    pub source_aeo_angle: String, pub format: UgcFormat, pub core_why: String,
    pub talking_points: Vec<String>, pub verified_claim_ids: Vec<Uuid>, // 2-3 max, bound to VerifiedClaims
    pub hook_variants_3s: Vec<HookVariant>, pub storyboard: Vec<StoryboardBeat>,
    pub prohibited_claims: Vec<String>, pub ftc_disclosure_required: String,
}
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FtcAndStarAudit {
    pub sqs_raw: Option<u8>, pub sqs_final: Option<u8>, pub vetoes: Vec<StarVeto>,
    pub disclosure_above_fold: bool, pub platform_paid_label: bool, pub audio_visual_disclosure: bool,
    pub ai_synthetic_label_ok: bool, pub claims_all_verified: bool, pub passed: bool,
}
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UsageRightsGrant {
    pub scope: UsageRightsScope, pub window_days: u16, pub expires_at: Option<DateTime<Utc>>,
    pub exclusivity_until: Option<DateTime<Utc>>, pub spark_ad_code: Option<String>, pub contract_sha256: String,
}
#[derive(Debug, Clone)]
pub struct TransitionGuardCtx {
    pub creator_suppressed: bool, pub escrow_funded_cents: i64, pub agreed_total_cents: i64,
    pub tracking_provisioned: bool, pub audit: Option<FtcAndStarAudit>, pub live_post_verified_48h: bool,
    pub live_ftc_present: bool, pub creator_tax_and_payout_ready: bool, pub usage_rights_signed: bool,
}

impl DealStatus {
    pub fn try_transition(self, next: Self, ctx: &TransitionGuardCtx) -> Result<Self, &'static str> {
        use DealStatus::*;
        if ctx.creator_suppressed && matches!(next, OutreachSent | Booked | BriefSent) {
            return Err("fail-closed: creator is suppressed in consent registry");
        }
        match (self, next) {
            (Discovered, OutreachSent) | (OutreachSent, Negotiating) | (_, Cancelled) | (_, Escalated) => Ok(next),
            (Negotiating, Booked) if !ctx.usage_rights_signed => Err("usage rights agreement required"),
            (Negotiating, Booked) if ctx.escrow_funded_cents < ctx.agreed_total_cents => Err("escrow underfunded"),
            (Negotiating, Booked) => Ok(Booked),
            (Booked, BriefSent) if !ctx.tracking_provisioned => Err("short-link, UTM, promo code & LP required"),
            (Booked, BriefSent) => Ok(BriefSent),
            (BriefSent | RevisionRequested, DraftSubmitted) | (DraftSubmitted, RevisionRequested) => Ok(next),
            (DraftSubmitted, Approved) => match &ctx.audit {
                Some(a) if a.passed => Ok(Approved),
                _ => Err("STAR/FTC pre-publish audit failed or incomplete"),
            },
            (Approved, Published) if !ctx.live_ftc_present => Err("live post missing FTC disclosure"),
            (Approved, Published) => Ok(Published),
            (Published, Paid) if !ctx.live_post_verified_48h || !ctx.live_ftc_present => Err("48h live check failed"),
            (Published, Paid) if !ctx.creator_tax_and_payout_ready => Err("W-9/W-8BEN or Stripe Connect incomplete"),
            (Published, Paid) => Ok(Paid),
            _ => Err("illegal deal state transition"),
        }
    }
}
```

### 5.2 SQLite Schema (`crates/gtm-ugc/migrations/001_ugc_engine.sql`)

```sql
PRAGMA foreign_keys = ON;
CREATE TABLE creators (
    id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, handle TEXT NOT NULL,
    channel TEXT NOT NULL CHECK (channel IN ('youtube','tiktok','instagram_reels','x','linkedin','newsletter','podcast')),
    storefront_slug TEXT UNIQUE, opted_in INTEGER NOT NULL DEFAULT 0, followers INTEGER NOT NULL DEFAULT 0,
    median_views_or_clicks INTEGER NOT NULL DEFAULT 0, steadiness_bps INTEGER NOT NULL DEFAULT 0,
    hit_share_bps INTEGER NOT NULL DEFAULT 10000, icp_fit_score INTEGER CHECK (icp_fit_score BETWEEN 0 AND 100),
    stripe_connect_account_id TEXT, tax_form_verified INTEGER NOT NULL DEFAULT 0,
    suppressed INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, UNIQUE (workspace_id, channel, handle)
);
CREATE TABLE inventory_slots (
    id TEXT PRIMARY KEY, creator_id TEXT NOT NULL REFERENCES creators(id), channel TEXT NOT NULL,
    format TEXT NOT NULL, slot_date TEXT NOT NULL, base_price_cents INTEGER NOT NULL CHECK (base_price_cents >= 0),
    whitelisting_90d_addon_cents INTEGER NOT NULL DEFAULT 0, deliverable_spec TEXT NOT NULL,
    is_booked INTEGER NOT NULL DEFAULT 0, UNIQUE (creator_id, slot_date, format)
);
CREATE TABLE ugc_briefs (
    id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, brand_dna_version INTEGER NOT NULL,
    angle_slug TEXT NOT NULL, source_aeo_angle TEXT NOT NULL, format TEXT NOT NULL,
    brief_json TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE ai_ugc_variants (
    id TEXT PRIMARY KEY, brief_id TEXT NOT NULL REFERENCES ugc_briefs(id), hook_id TEXT NOT NULL,
    opening_3s_text TEXT NOT NULL, provider_route TEXT NOT NULL,
    render_cost_micros INTEGER NOT NULL CHECK (render_cost_micros >= 0),
    still_gate_8_of_8 INTEGER NOT NULL DEFAULT 0, ai_label_verified INTEGER NOT NULL DEFAULT 0,
    asset_uri TEXT, views INTEGER NOT NULL DEFAULT 0, hook_3s_rate_bps INTEGER, ctr_bps INTEGER,
    status TEXT NOT NULL CHECK (status IN ('rendering','qa_failed','testing','graduated','paused')), created_at TEXT NOT NULL
);
CREATE TABLE creator_deals (
    id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, creator_id TEXT NOT NULL REFERENCES creators(id),
    slot_id TEXT REFERENCES inventory_slots(id), brief_id TEXT REFERENCES ugc_briefs(id), angle_slug TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('discovered','outreach_sent','negotiating','booked','brief_sent',
        'draft_submitted','revision_requested','approved','published','paid','escalated','cancelled')),
    agreed_total_cents INTEGER NOT NULL DEFAULT 0, usage_rights_scope TEXT NOT NULL DEFAULT 'organic_only',
    usage_rights_expires_at TEXT, spark_ad_code TEXT, contract_sha256 TEXT,
    short_code TEXT UNIQUE, utm_query TEXT, stripe_promo_code TEXT UNIQUE, vanity_lp_slug TEXT,
    draft_due_at TEXT, auto_approve_at TEXT, published_url TEXT, published_verified_at TEXT,
    ftc_audit_json TEXT, idempotency_key TEXT NOT NULL UNIQUE, updated_at TEXT NOT NULL
);
-- Double-entry 0%-markup escrow ledger (application enforces SUM(signed_amount_cents) = 0 per journal_id)
CREATE TABLE escrow_ledger_entries (
    id TEXT PRIMARY KEY, journal_id TEXT NOT NULL, workspace_id TEXT NOT NULL,
    deal_id TEXT REFERENCES creator_deals(id),
    account_type TEXT NOT NULL CHECK (account_type IN ('brand_wallet','deal_escrow','creator_payable','external_payout_clearing')),
    signed_amount_cents INTEGER NOT NULL, currency TEXT NOT NULL DEFAULT 'USD',
    stripe_ref TEXT, idempotency_key TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL
);
CREATE TABLE attribution_events (
    id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, deal_id TEXT REFERENCES creator_deals(id),
    ai_variant_id TEXT REFERENCES ai_ugc_variants(id),
    event_type TEXT NOT NULL CHECK (event_type IN ('view_snapshot','click_raw','click_human','signup','stripe_conversion','survey_mention','aeo_citation_probe')),
    source_system TEXT NOT NULL, metric_value INTEGER NOT NULL, metadata_json TEXT NOT NULL DEFAULT '{}', observed_at TEXT NOT NULL
);
CREATE TABLE autopilot_decisions (
    id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL,
    target_kind TEXT NOT NULL CHECK (target_kind IN ('ai_variant','creator_deal','whitelisted_ad')),
    target_id TEXT NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('graduate_to_human','scale_rebook','repurpose_omnichannel','pause_loser','circuit_breaker_halt')),
    rationale_json TEXT NOT NULL, reconciliation_drift_bps INTEGER NOT NULL DEFAULT 0, executed_at TEXT
);
CREATE INDEX idx_deals_sla ON creator_deals(workspace_id, status, draft_due_at, auto_approve_at);
CREATE INDEX idx_deals_angle_dedup ON creator_deals(creator_id, angle_slug, published_verified_at);
CREATE INDEX idx_ledger_journal ON escrow_ledger_entries(journal_id, account_type);
CREATE INDEX idx_attr_deal_time ON attribution_events(deal_id, event_type, observed_at);
```

### 5.3 HTTP, Webhook & Edge-Redirect API Surface (`axum` Router)

| Method & Route | Subsystem | Contract & Safety Guarantees |
|---|---|---|
| `POST /api/v1/ugc/creators/discover` | Discovery | Scores 7-channel creators vs `BrandDna`; filters `STAR-S2/S6` fraud & `suppressed`; emits explicit `NOT_SCORED` for missing data. |
| `GET /creators/{handle}` & `POST /api/v1/ugc/storefronts/{id}/slots` | Storefront | Unified Rust SSR media kit + calendar booking SKUs; unique constraint prevents double-booking `(creator_id, slot_date, format)`. |
| `POST /api/v1/ugc/ai-pretest/generate` | AI Pre-Test | Compiles `ModularUgcBrief` + 3–5 hooks, returns pre-flight micro-USD quote (`~$0.67/clip`), dispatches sandboxed 3-pass render. |
| `POST /api/v1/ugc/ai-pretest/{variant_id}/graduate` | Synthesis | Auto-compiles winning AI hook into human brief + top-10 ICP shortlist; enforces 30d newsletter angle dedup. |
| `POST /api/v1/ugc/deals/{id}/transition` | Deal FSM | Executes `DealStatus::try_transition`; atomically locks escrow (`Booked`), mints tracking (`BriefSent`), blocks failed FTC/STAR (`Approved`). |
| `POST /api/v1/ugc/deals/{id}/audit-draft` | Compliance | Runs deterministic FTC disclosure + `VerifiedClaim` + STAR scorer; outputs timecoded revision notes or starts 48h auto-approve timer. |
| `POST /api/v1/ugc/wallet/fund` & `GET /api/v1/ugc/wallet/invoice/{yyyy_mm}` | 0% Ledger | Prefunds `brand_wallet` and emits single consolidated monthly Finance invoice; zero platform markup on creator payouts. |
| `POST /api/v1/ugc/deals/{id}/release-payout` | Settlement | Verifies 48h live post + FTC + W-9/W-8BEN + Stripe Connect; posts balanced ledger journal + idempotent Connect transfer. |
| `POST /api/v1/ugc/deals/{id}/repurpose` | Repurposing | Emits `UgcAssetGraduated` staging X thread, LinkedIn carousel, LP embed PR, Paused Spark ad (only if rights active), and AEO probe. |
| `GET /r/{short_code}` & `GET /c/{creator_slug}` | Attribution | Edge short-link redirect (canonical UTMs + bot/scanner filter) and dynamic creator vanity LP with post-purchase attribution survey. |
| `POST /api/v1/ugc/webhooks/{stripe\|platform}` & `POST /api/v1/ugc/autopilot/evaluate` | Closed Loop | Ingests Stripe promo revenue & platform metrics, enforces 2% reconciliation + `GA4 ≥ 0.80× clicks`, executes/queues `Scale`/`Pause` decisions. |
