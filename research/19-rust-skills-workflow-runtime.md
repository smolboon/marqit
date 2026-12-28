# Native Rust Marketing-Skills & Autonomous Workflow Runtime (`crates/gtm-skills`)

> **Epistemic Boundary & License Hygiene:** Statements tagged **[Verified]** are grounded directly in the 8 repository audits (`research/07`–`14`) and UX/Autopilot spec (`research/06`) under `/Users/benjaminkloes/GTM/research/`. All crate designs, deduplication mappings, traits, and code blueprints are **[Recommended]** specifications for `crates/gtm-skills`.
> **License Partitioning [Verified]:** Five repos are **MIT** (`coreyhaines31/marketingskills`, `zubair-trabzada/ai-marketing-claude`, `ericosiu/ai-marketing-skills`, `Ryze-AI-Adgent/marketing-engineering-skills`, `draftdev/startup-marketing-checklist`) and one is **Apache-2.0** (`aaron-he-zhu/aaron-marketing-skills`) — safe for commercial adaptation/compilation with attribution notices. Two repos carry copyleft/ShareAlike licenses — **`EdoStra/Marketing-for-Founders` (CC BY-SA 4.0)** and **`mautic/mautic` (GPL-3.0)** — so `crates/gtm-skills` strictly implements **clean-room** domain primitives and taxonomies from them with **zero copied prose, link lists, PHP code, or SQL schemas**.

---

## 1. Unified, Deduplicated Marketing Skill Taxonomy (8 Repos → 48 Bundled Skills)

### 1.1 Corpus Consolidation & Compile-Time Hygiene **[Verified → Recommended]**
Across all 8 audited repositories, raw assets span **300 `SKILL.md` files** (`53` `marketingskills` + `120` `aaron-marketing-skills` + `15` `ai-marketing-claude` + `58` `ericosiu` + `54` `Ryze`), **119 checklist items** (`startup-marketing-checklist`, `82.4%` autopilot-addressable), **19 founder channels** (`Marketing-for-Founders`), and **10 lifecycle bundles** (`mautic`). Heavy overlap exists on SEO audits, landing copy, email sequences, paid ads, and launches, while critical gaps exist inside individual repos (e.g., `ai-marketing-claude` has `0` AEO/GEO mentions; `marketingskills` ships only `5` executable scripts; `Ryze` leaves math to LLM prose).

We deduplicate all 8 repos into **8 canonical pillars (`SkillCategory`) × 6 compiled skills = 48 native Rust skills** bundled directly inside our binary via `build.rs` (`phf::Map<&'static str, SkillDefinition>`):
- **Routing Budget Invariant:** Enforces `marketingskills`'s empirically verified routing ceiling (`<= 500` chars/skill, `<= 24,000` chars total pack — 48 skills × `<= 450` chars = `<= 21,600` chars, preserving `~96%` crowded routing accuracy and `0%` false triggers) plus `Ryze`'s disambiguated `Use when ... / Not for ...` frontmatter.
- **Supply-Chain & Context Hygiene:** Ports `marketingskills`'s 10-rule `check-hidden-content.mjs` sanitizer into `build.rs` (blocking invisible/bidi Unicode, HTML comments, pipe-to-shell, and exfil webhooks) and `aaron-marketing-skills`'s consumer-separated lazy reference loading (`-70.0%` ref bytes) while stripping third-party partner callouts (`partners.json`, Single Brain Gateway URLs, Ryze MCP URLs).

### 1.2 Deduplicated 8-Pillar Skill Matrix (48 Bundled Skills) **[Recommended, Grounded in 07–14]**

| Pillar (`SkillCategory`) | Bundled `crates/gtm-skills` Slugs (6 per Pillar) | Primary Source Repos & Exact Top Skills Unified | Deterministic Rust Core (Keyless) | Default `AutopilotTier` |
|---|---|---|---|---|
| **1. Positioning & Brand DNA** | `brand-dna-extract`, `strategic-narrative`, `competitor-dossier`, `customer-voc-mine`, `pricing-teardown`, `offer-claims-audit` | `marketingskills` (`product-marketing`, `competitor-profiling`, `customer-research`, `pricing`); `aaron` (`narrative/*`, `TALE`, `protocol/offer-claims-registry`); `ai-marketing-claude` (`market-brand`, 4 bipolar voice spectra, 6 business types); `Founders` (clean-room ECP/Hansen scripts) | DOM visual/stack scraper, pricing-table extractor, 10-axis AI paste test, Brand Values Cost Test, Verified Claims Registry hash lock | `FullAuto` (extract/dossier) / `OneClick` (DNA confirm) |
| **2. AEO / AI Search** | `aeo-crawler-ssr-audit`, `aeo-citation-probe`, `aeo-content-optimizer`, `aeo-overview-recovery`, `agent-storefront-serve`, `llms-entity-manifest` | `marketingskills` (`ai-seo`, `check-ai-crawlers.mjs`); `aaron` (`geo-content-optimizer`, `ai-overview-recovery`, `robots.py`, `kg.py`); `ericosiu` (`ai-visibility-and-ad-gap-snapshot`); `Ryze` (`agent-storefront-builder`, `ai-visibility-audit`); `checklist` (`AEO-01..08`) | 14-bot RFC 9309 + WAF probe, raw-HTML vs headless SSR diff, RFC 9421 Ed25519 + IPv4/IPv6 SAIL storefront middleware, `AIVisibilityGap`/`CombinedGapScore` math, `/llms.txt` & `/pricing.md` generator | `FullAuto` (audits/probes) / `OneClick` (diffs/files) |
| **3. Technical & Programmatic SEO** | `tech-seo-crawler`, `keyword-attack-brief`, `programmatic-seo-factory`, `comparison-page-builder`, `page-gap-rebuild`, `jsonld-schema-linter` | `aaron` (`technical-seo-checker`, `site-structure-optimizer`, `page-play-builder`, `CORE-EEAT`/`CITE`, `linkgraph.py`, `schema_lint.py`); `marketingskills` (`seo-audit`, `programmatic-seo`, `competitors`, `schema`); `ericosiu` (`seo-ops`, `page-gap-rebuild`, `content-internal-linking`); `Ryze` (`programmatic-seo-builder`) | Polite BFS crawler (`spider`/`scraper`), `petgraph` PageRank/orphan/click-depth, JSON-LD validator (FAQ/HowTo deprecations), N-gram `<=30%` / `<=60%` pSEO dedup, `$0.25/page` spend guard, `IndexNow` dry-run | `FullAuto` (crawl/audit) / `OneClick` (CMS draft/PR) |
| **4. CRO & Landing Pages** | `landing-cro-audit`, `copy-draft-and-edit`, `funnel-signup-audit`, `ab-test-analyzer`, `autoresearch-evolve`, `pricing-cro-patch` | `ai-marketing-claude` (`market-landing` 7-section weights, `market-funnel`, `RPV`/revenue-lift); `marketingskills` (`cro` `screen-counts.mjs`, `copywriting`, `copy-editing`, `signup`, `ab-testing`); `ericosiu` (`conversion-ops`, `autoresearch`, `growth-engine`); `Ryze` (`landing-page-audit`, `ab-test-analyzer`, `customer-message-tester`) | 8-dim HTML CRO & form-friction scorer, `screen-counts` jargon/CTA diff, `statrs` Bonferroni power + SRM chi-square (`p<0.001`) + Mann-Whitney U + 1,000-iter bootstrap CI, RPV dollar-lift calculator | `FullAuto` (audit/stats) / `OneClick` (copy/PR diffs) |
| **5. UGC & Creator Growth** | `small-creator-scorer`, `creator-brief-builder`, `ugc-ad-gate-producer`, `hook-steal-shelf`, `trial-reel-distributor`, `podcast-clip-repurposer` | `Ryze` (`small-creator-finder/rank_creators.py`, `ugc-ad-producer`); `aaron` (`influencer/*`, `STAR` 40-item auditor, `creator-registry`); `ericosiu` (`hook-steal-engine`, `trial-reel-distribution`, `podcast-ops`, `video-content-engine`, `packaging-youtube-thumbnails`); `marketingskills` (`ad-creative`, `influencer-marketing`); `checklist` (`UGC-01..06`) | Creator `steadiness>=0.60` / `hit_share<=0.50` + CPM/rights ranker, `>=3x` outlier detector, 8-point UGC/thumbnail safe-zone + audio dBFS + FTC/NY GBL 396-b checklist, 30d `>70%` atom dedup, fresh-hash reel re-export | `FullAuto` (scout/score) / `OneClick` (briefs/reels) |
| **6. Founder Launch & Distribution** | `gtm-readiness-dag`, `directory-launch-kit`, `community-intent-radar`, `subreddit-showhn-pack`, `build-in-public-draft`, `free-tool-ideator` | `checklist` (126-node `petgraph` readiness DAG); `Founders` (clean-room `M01..M10` stages `0->10->100->1k`, `CommunityRulebook`, 90/10 ledger); `marketingskills` (`launch` ORB/SLC, `directory-submissions`, `social`, `free-tools`); `aaron` (`launch/*`, `RAMP`, `ECHO`, `hn.py`/`producthunt.py`) | Stage-gated `petgraph` unlock evaluator (`ActiveFocus<=5`), HN/Lobsters/RSS BOFU listener, day/flair rulebook lock, `CopyAndOpen` non-autopost lock, 64-bit 3-gram SimHash (`Hamming<=6`), `Show HN` live no-paywall HTTP probe | `FullAuto` (radar/DAG) / `OneClick` (`CopyAndOpen` / OAuth) |
| **7. Lifecycle & Email Automation** | `deliverability-dns-qa`, `lifecycle-blueprint-compile`, `email-sequence-writer`, `cold-outbound-sequencer`, `churn-winback-flow`, `consent-dnc-guard` | `mautic` (clean-room DAG, `dnc_entries`, `frequency_rules`, `BotRatioFilter`, `PeakInteractionTimer`, RFC 8058, 4 blueprints); `aaron` (`email/*`, `SEND`, `doh.py`, `resend.py`, `protocol/consent-registry`); `marketingskills` (`emails`, `cold-email`, `churn-prevention`, `sms`); `ericosiu` (`outbound-engine`, `sales-pipeline`) | DoH SPF/DKIM/DMARC/BIMI check, fail-closed `is_suppressed()` DNC & 5-layer suppression, warmup gate (`>=80`, `>=14d`), `<=75`-word cold-email & spintax linter, TCPA/GDPR/RFC 8058 compliance check | `FullAuto` (DNS/hygiene) / `OneClick` (arm/send) |
| **8. Paid & Marketing Engineering** | `utm-naming-validator`, `capi-signal-auditor`, `ad-pacing-anomaly-watch`, `cpa-budget-allocator`, `creative-fatigue-detector`, `revenue-attribution-reconcile` | `Ryze` (`utm-tracking-generator`, `campaign-naming-convention-builder`, `meta-ads-audit`, `google-ads-audit`, `pacing-monitor`, `anomaly-detection`, `cpa-diagnostics`, `ad-spend-allocator`, `creative-fatigue-detection`, `attribution-model-comparison`); `marketingskills` (`ads`, `conversion-tracking/build_recipe.py`, `analytics`, `attribution`); `aaron` (`ROAS`); `ericosiu` (`revenue-intelligence`) | Integer-micro 2% reconciliation gate, EMQ/CAPI/Consent v2/UTM hygiene checker, 14d z-score + hard-break detector, log-ratio CPA bridge, OLS `a*spend^b` allocator (`<=30%` raise / `<=20%` trim), self-baseline fatigue, GTM JSON compiler | `FullAuto` (audit/watch) / `OneClick` (clamped writes) |

---

## 2. Typed Rust Skill Schema & Dual-Mode Execution Runtime **[Recommended]**

### 2.1 Execution Model: Deterministic Rung-1 First + Optional BYOK LLM Enhancement
Adopting `ericosiu/reimagine-work`'s 4-rung escalation ladder, `aaron-marketing-skills`'s deterministic scoring spine, and `Ryze`'s strict reconciliation contract, every skill runs a **two-phase pipeline** where Rust owns 100% of crawling, arithmetic, schema validation, suppression, and safety gates:

```mermaid
flowchart LR
    Ctx["SkillExecutionContext (BrandDna + Observed Telemetry + Policy)"] --> Pre["Rung 1: Deterministic Pre-Checks & Analysis (Zero-LLM, Always Runs)"]
    Pre -->|Hard Precondition Fail| Block["AuditorVerdict::Block (No LLM Spend)"]
    Pre -->|Pass| Branch{"BYOK LLM Configured & Skill Needs Synthesis?"}
    Branch -->|No / Keyless| DetOut["Deterministic Artifact + Diff / Template (Missing Live Metrics -> NotScored)"]
    Branch -->|Yes: OpenAI/Anthropic/Gemini/xAI| Llm["Bounded LLM Synthesis (Lazy Refs + Strict JSON Schema + Cost Cap)"]
    Llm --> Gates["Pure-Rust Post-Gates: Brand Voice + 24-Pattern Anti-Slop + Claim Proof + Compliance"]
    DetOut --> Gates
    Gates -->|"Fix & round < 3"| Llm
    Gates --> Verdict["Orthogonal (ExecutionStatus, AuditorVerdict) -> ActionCard in Autopilot Queue"]
```

1. **Out-of-the-Box Deterministic Mode (Keyless Ready):** Running without an LLM key still delivers immediate value across all 48 skills — crawling sites, probing 14 AI bots, checking SSR HTML, linting JSON-LD, computing `petgraph` PageRank/orphans, validating SPF/DMARC/DKIM, scoring creators (`rank_creators`), auditing UTMs/CAPI/2% reconciliations, computing SRM/Mann-Whitney/bootstrap stats, compiling GTM JSON recipes, and rendering Typst PDFs/diffs from structured templates. Unobserved metrics emit `ScoreState::NotScored` (never synthetic `_sample_*` fixture numbers as warned in `research/10`).
2. **Optional BYOK LLM Enhancement (`OpenAi | Anthropic | Gemini | XAi`):** When a workspace binds a BYOK key in KMS, `SkillRuntime` injects only the skill's declared `required_dna: &[DnaSlot]`, active `BrandDna.learnings` (`<= 20` rows), matched `ReferenceShard`s, and `Observed` Rung-1 telemetry into a strict `schemars`-validated JSON-output prompt with a hard USD cap (e.g., `$0.25/page` from `page-gap-rebuild`). If Post-Gates return `Fix`, the runtime executes a **capped `<= 3`-round weighted-weakest refinement loop** (`aaron` / `content-ops`), halting immediately on `Ship`, zero-gain plateau, or any hard veto.

### 2.2 Pure-Rust Brand Voice, Anti-Slop, Proof & Safety Gate Pipeline
Every textual or external-facing `SkillArtifact` must clear four deterministic Rust gates before receiving an `AuditorVerdict`:
1. **Unified Anti-Slop & AI-Tell Linter (`aho-corasick` + `regex`):** Combines `marketingskills`'s 6 hard-banned AI tells (contrast reveals `"It's not X, it's Y"`, negation triplets, stock openers, self-answered colon reveals, fake `Re:`, em-dash abuse) with `aaron`'s 18-pattern (`humanizer-slop.md`) and `ericosiu`'s 24-pattern (`humanizer.md`, 1.5× weight) structural rubrics plus tenant rejection docks. Bands: `90..=100` clean, `70..=89` auto-repair (`Fix`), `< 70` rewrite.
2. **Brand Voice & Channel Cadence Scorer:** Scores drafts against `BrandDna.voice` (unified 4 bipolar `1..=10` spectra from `ai-marketing-claude`, owned vs. banned vocabulary, sentence-length variance) and channel rules (`Marketing-for-Founders`: `0` marketing superlatives on Reddit/HN).
3. **Claims Substantiation & Math Guard:** Regex-extracts numeric metrics (`%`, `$`, `x`, counts) and verifies every claim against `BrandDna.verified_claims` or `Observed` run telemetry; unbacked claims rewrite to `[NEED: verified source]` and trigger `VetoCode::UnverifiedClaim`. Recomputes ratios/totals in Rust integer micros / `num_rational` (enforcing `Ryze`'s 2% reconciliation gate).
4. **Dedup, Disclosure & Fail-Closed Compliance Gate:** Enforces 64-bit 3-gram SimHash (`Hamming <= 6` across 60d), pSEO N-gram collision (`<= 30%` corpus / `<= 60%` sample overlap), platform character limits (Google RSA `30/90`, Meta `125/40/30`, cold email `<= 75` words), 90/10 community value ratio + mandatory founder disclosure, `DispatchMode::CopyAndOpen` non-autopost lock on Reddit/HN/PH/IH/FB, FTC/NY GBL 396-b UGC labels, RFC 8058 unsubscribe, and fail-closed `is_suppressed()` DNC checks.

**Orthogonal Verdict Rule (from `aaron-marketing-skills`):** `ExecutionStatus` (`Done | DoneWithConcerns | NeedsInput | Blocked`) is strictly orthogonal to `AuditorVerdict` (`Ship | Fix | Block | Undecided`). **1 verified veto** yields `Fix` with score capped at `min(raw, 59)`; **2+ verified vetoes** yield `Block` with score omitted (`None`).

---

## 3. Multi-Step Mission Composer & Autopilot Queue Emission **[Recommended]**

Single skills create silos; `MissionComposer` chains skills across `SkillCategory` pillars as a typed `petgraph` DAG where each step consumes immutable, SHA-256-hashed `SkillArtifact`s from upstream steps and emits ready-to-approve `ActionCard`s into the Linear-speed Autopilot Queue (`research/06`).

### 3.1 Flagship 5-Pillar Autopilot Mission: `aeo_gap_to_full_funnel_v1`

| Step | Pillar & Bundled Skill(s) | Consumed Typed Inputs | Deterministic Checks & Gates | Emitted `ActionCard` & Dispatch Mode |
|---|---|---|---|---|
| **1** | **AEO / AI Search** `aeo-citation-probe` + `aeo-crawler-ssr-audit` | `BrandDna`, 10 ICP buyer prompts | Verify retrieval bots (`OAI-SearchBot`/`PerplexityBot`) unblocked; compute `AIVisibilityGap` & `CombinedGapScore >= 50`; cite winning rival URLs | `Tier1AutonomousSafe` → auto-persists `AeoGapReport` (or pins P0 `robots.txt` PR card if bot blocked) |
| **2** | **Technical & pSEO** `comparison-page-builder` + `jsonld-schema-linter` | `AeoGapReport` (Step 1), `CompetitorDossier`, `verified_claims` | `<60`-word answer-first lead, valid JSON-LD `Product`/`FAQPage`, N-gram collision `<= 30%`, `<= 3` refinement rounds, Anti-Slop `>= 90`, `0` unverified claims | `ActionCard` (`CmsDraftWrite` / `CodePrDraft`, `OneClick` — never auto-published on draft write) |
| **3** | **UGC & Creator Growth** `small-creator-scorer` + `creator-brief-builder` | `AeoGapReport` talking points, `ComparisonPage` URL, `ValidatedUtmSpec` | `followers 1k..50k`, `posts >= 8`, `median_views >= 1k`, `steadiness >= 0.60`, `hit_share <= 0.50`, comment-fraud flag, FTC `#ad` + usage-rights block | `ActionCard` (`Tier2GatedExternal` → Creator Hub Kanban brief + outreach draft, `OneClick`) |
| **4** | **Founder Launch & Distribution** `build-in-public-draft` + `community-intent-radar` | `ComparisonPage` insight, live HN/Reddit BOFU threads | X/LI OAuth drafts (`ApiAfterApproval`, voice `>= 80`); Reddit/HN replies hard-locked to `CopyAndOpen`, 90/10 ledger, founder disclosure, SimHash `> 6` | 2 `ActionCard`s: X/LI social pack (`OneClickSchedule`) + Reddit/HN reply (`CopyAndOpen`) |
| **5** | **Lifecycle & Email** `deliverability-dns-qa` + `email-sequence-writer` + `lifecycle-blueprint-compile` | `ComparisonPage` URL, Creator proof, `bp_activation_v1` / `bp_creator_nurture_v1` | DoH SPF/DKIM/DMARC pass, fail-closed `is_suppressed()`, frequency cap `<= 2/7d`, RFC 8058 `List-Unsubscribe-Post`, bot-filtered decision triggers | `ActionCard` (`Tier2GatedExternal` → arms/updates lifecycle DAG step in Triage Inbox, `OneClick`) |

### 3.2 Composer Execution Invariants & Trust Ladder Mapping
- **Idempotency & Replay Prevention:** Every emitted card computes `idempotency_key = blake3(workspace_id || mission_id || step_id || inputs_sha256)`. Consumed artifacts are recorded in a run-scoped ledger (from `aaron`'s `workflow_loop.py`) so retries never replay stale receipts.
- **Hash-Bound, Non-Cascading Approvals:** Editing a card mutates `artifact_sha256`, invalidating any prior approval and re-running the pure-Rust Gate Pipeline. `CmsDraftWrite` approval never escalates to `CmsPublish` (`ericosiu/content-os-portable-starter`).
- **Trust Ladder & Kill-Switch Enforcement:** Before enqueueing each step's `ActionCard`, `MissionComposer` reads `AutopilotPolicy` (`research/06`): if `autopilot_halted` or `CircuitBreakerState::Open`, execution halts immediately; `AuditorVerdict::Block` routes to `CardState::BlockedByGate`; `Ship` routes to `PendingReview` (L1 `CoPilot`), `AutoApproveScheduled` (L2 `GuardedAutopilot` on allowlisted non-`AlwaysEscalate` skills), or `ApprovedGraceBuffer` (L3 `FullAutopilot` with `30s–5m` undo window). `CopyAndOpen` platforms never auto-execute at any level.

---

## 4. Concrete Rust Implementation Blueprint (`crates/gtm-skills`) **[Recommended]**

### 4.1 Crate Layout & Dependencies
```text
crates/gtm-skills/
├── Cargo.toml         # tokio, async-trait, serde, serde_json, schemars, petgraph, blake3,
│                      # chrono, uuid, phf, aho-corasick, regex, reqwest, scraper, statrs, thiserror
├── build.rs           # Compiles bundled skill specs -> phf::Map; enforces <=500/<=24,000 char
│                      # routing budget, 10-rule hidden-content sanitizer, and zero orphan refs
└── src/
    ├── lib.rs         # Public exports + SkillRuntime facade
    ├── schema.rs      # SkillDefinition, SkillCategory, AutopilotTier, AuditorVerdict, ActionCard
    ├── context.rs     # SkillExecutionContext, BrandDna, AutopilotPolicy, ObservedTelemetry
    ├── llm.rs         # LlmProvider (OpenAi|Anthropic|Gemini|XAi), LlmClient trait, cost ledger
    ├── gates.rs       # BrandVoiceScorer, AntiSlopLinter, ClaimProofGuard, ComplianceGate
    ├── runtime.rs     # Deterministic-first + optional BYOK LLM + <=3-round refinement executor
    ├── composer.rs    # petgraph MissionComposer DAG chaining skills -> ActionCard queue
    └── skills/        # 8 pillar modules implementing SkillExecutor for all 48 bundled skills
```

### 4.2 Core Typed Schema, BYOK LLM & Gate Contracts (`src/schema.rs`, `src/llm.rs`, `src/gates.rs`)
```rust
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use uuid::Uuid;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SkillCategory {
    PositioningBrandDna, AeoAiSearch, TechnicalProgrammaticSeo, CroLandingPages,
    UgcCreatorGrowth, FounderLaunchDistribution, LifecycleEmailAutomation, PaidMarketingEngineering,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AutopilotTier { FullAuto, OneClick, Guided }

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DispatchMode { ReadOnly, CopyAndOpen, CodePrDraft, CmsDraftWrite, ApiAfterApproval }

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ExecutionStatus { Done, DoneWithConcerns, NeedsInput, Blocked }

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum VetoCode {
    UnverifiedClaim, ReconciliationDriftOver2Pct, ConsentSuppressed, AutoPostForbidden,
    AiCrawlerBlocked, MissingFounderDisclosure, SrmInvalidExperiment, SpendCapExceeded,
    UnhealthyAdSignal, DuplicateContentHash,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "verdict", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum AuditorVerdict {
    Ship { quality_score: u8, voice_score: u8, slop_score: u8 },
    Fix { capped_score: u8, voice_score: u8, slop_score: u8, issues: Vec<String>, veto: Option<VetoCode> },
    Block { vetoes: Vec<VetoCode>, reasons: Vec<String> }, // >=2 vetoes or hard stop; score omitted
    Undecided { missing_inputs: Vec<String> },
}

#[derive(Debug, Clone, Copy)]
pub struct SkillDefinition {
    pub slug: &'static str,                // e.g. "comparison-page-builder"
    pub version: &'static str,             // semver
    pub category: SkillCategory,
    pub routing_desc: &'static str,        // <=500 chars; build.rs enforces sum <=24,000
    pub default_tier: AutopilotTier,
    pub dispatch: DispatchMode,
    pub requires_llm: bool,                // false => full deterministic output when keyless
    pub supports_llm: bool,                // true => BYOK LLM enhances/synthesizes when configured
    pub max_llm_cost_micros: u64,          // e.g. 250_000 = $0.25 hard cap per run
    pub source_attribution: &'static str,  // e.g. "MIT:marketingskills+ericosiu;Apache-2.0:aaron"
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum LlmProvider { OpenAi, Anthropic, Gemini, XAi }

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LlmRequest {
    pub provider: LlmProvider,
    pub model: String,
    pub system_prompt: String,
    pub user_prompt: String,
    pub json_schema: serde_json::Value,
    pub max_cost_micros: u64,
}

#[async_trait::async_trait]
pub trait LlmClient: Send + Sync {
    async fn complete_json(&self, req: LlmRequest) -> Result<(serde_json::Value, u64), SkillError>;
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SkillArtifact {
    pub id: Uuid,
    pub skill_slug: String,
    pub artifact_kind: String,             // Typed graph contract (eliminates filename drift)
    pub content_sha256: [u8; 32],          // Hash-bound to ApprovalReceipt
    pub markdown_body: Option<String>,     // Evaluated by Voice + Anti-Slop + Claim gates
    pub structured_data: serde_json::Value,
    pub is_partial_unverified: bool,       // True if keyless/unbound connectors omitted live metrics
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ActionCard { // Aligned with research/06-autopilot-spoonfed-ux.md
    pub id: Uuid, pub workspace_id: Uuid, pub skill_slug: String, pub channel: String,
    pub title: String, pub impact_rank: u8, pub dispatch: DispatchMode,
    pub execution_status: ExecutionStatus, pub verdict: AuditorVerdict,
    pub idempotency_key: String, pub artifact: SkillArtifact, pub execute_after: Option<DateTime<Utc>>,
}
```

### 4.3 Dual-Mode Runtime & Multi-Step Mission Composer (`src/runtime.rs`, `src/composer.rs`)
```rust
pub struct SkillExecutionContext {
    pub workspace_id: Uuid,
    pub brand_dna: BrandDna,               // Versioned 10-domain Brand DNA + verified_claims
    pub policy: AutopilotPolicy,           // Trust level, caps, kill switch, circuit breaker
    pub upstream: BTreeMap<String, SkillArtifact>, // Typed outputs from prior mission steps
    pub llm: Option<(LlmProvider, std::sync::Arc<dyn LlmClient>)>, // None => 100% keyless mode
    pub gates: std::sync::Arc<QualityGatePipeline>,
}

#[async_trait::async_trait]
pub trait SkillExecutor: Send + Sync {
    fn def(&self) -> &'static SkillDefinition;
    async fn run_deterministic(&self, ctx: &SkillExecutionContext) -> Result<SkillArtifact, SkillError>;
    async fn enhance_with_llm(
        &self, ctx: &SkillExecutionContext, base: SkillArtifact, repair_feedback: Option<&[String]>,
    ) -> Result<(SkillArtifact, u64), SkillError> {
        let _ = (ctx, repair_feedback);
        Ok((base, 0)) // Default: pure-deterministic skills skip LLM cleanly
    }
}

pub struct SkillRuntime {
    executors: BTreeMap<&'static str, std::sync::Arc<dyn SkillExecutor>>,
}

impl SkillRuntime {
    pub async fn execute(&self, slug: &str, ctx: &SkillExecutionContext) -> Result<ActionCard, SkillError> {
        if ctx.policy.is_halted() { return Err(SkillError::AutopilotHalted); } // Kill switch or open breaker
        let exec = self.executors.get(slug).ok_or(SkillError::UnknownSkill(slug.into()))?;
        let def = exec.def();

        // Rung 1: Always run deterministic analysis / baseline artifact first
        let mut artifact = exec.run_deterministic(ctx).await?;
        let (mut status, mut verdict) = ctx.gates.evaluate(def, &ctx.brand_dna, &artifact);
        let mut spent_micros = 0u64;

        // Optional BYOK LLM synthesis + bounded <=3-round Voice/Anti-Slop refinement loop
        if ctx.llm.is_some() && def.supports_llm && !matches!(verdict, AuditorVerdict::Block { .. }) {
            for round in 0..3u8 {
                let feedback = match &verdict {
                    AuditorVerdict::Block { .. } => break,
                    AuditorVerdict::Ship { .. } if round > 0 => break,
                    AuditorVerdict::Fix { issues, .. } => Some(issues.as_slice()),
                    _ if round == 0 => None, // Initial BYOK synthesis pass over Rung-1 baseline
                    _ => break,
                };
                if spent_micros >= def.max_llm_cost_micros { break; }
                let (next, cost) = exec.enhance_with_llm(ctx, artifact, feedback).await?;
                spent_micros = spent_micros.saturating_add(cost);
                let (next_status, next_verdict) = ctx.gates.evaluate(def, &ctx.brand_dna, &next);
                let plateau = round > 0 && verdict.score() >= next_verdict.score();
                artifact = next; status = next_status; verdict = next_verdict;
                if plateau { break; } // Halt early on zero-gain refinement plateau
            }
        }
        Ok(ActionCard::from_outcome(ctx, def, artifact, status, verdict))
    }
}

#[derive(Debug, Clone)]
pub struct MissionStep {
    pub step_id: &'static str,
    pub skill_slug: &'static str,
    pub depends_on: &'static [&'static str],
    pub halt_on_block: bool,
}

pub struct MissionComposer { runtime: std::sync::Arc<SkillRuntime> }

impl MissionComposer {
    /// Executes a topologically sorted multi-pillar DAG (e.g. AEO Gap -> pSEO -> UGC -> Launch -> Email),
    /// feeding SHA-256-verified upstream artifacts forward and emitting typed ActionCards.
    pub async fn run_mission(
        &self, steps: &[MissionStep], mut ctx: SkillExecutionContext,
    ) -> Result<Vec<ActionCard>, SkillError> {
        let mut emitted = Vec::with_capacity(steps.len());
        for step in steps { // Validated acyclic via petgraph::algo::toposort at mission compile time
            for dep in step.depends_on {
                if !ctx.upstream.contains_key(*dep) {
                    return Err(SkillError::MissingUpstreamArtifact((*dep).into()));
                }
            }
            let card = self.runtime.execute(step.skill_slug, &ctx).await?;
            let blocked = matches!(card.verdict, AuditorVerdict::Block { .. });
            ctx.upstream.insert(step.step_id.to_string(), card.artifact.clone());
            emitted.push(card);
            if blocked && step.halt_on_block { break; } // Fail-closed: preserve P0 remediation card
        }
        Ok(emitted)
    }
}
```

### 4.4 Engineering Rollout Sequence & Verification Targets
1. **Milestone 1 (`build.rs` + Schema + Gates):** Implement `schema.rs`, `gates.rs` (6+18+24 anti-slop patterns, bipolar Brand Voice scorer, numeric claim grounding, SimHash/N-gram dedup, 2% reconciliation), and `build.rs` routing-budget (`<= 24k`) + 10-rule hidden-content checks; port `aaron`'s `benchmark-boundary-cases.json` and `marketingskills`'s `627` trigger evals into `cargo test`.
2. **Milestone 2 (Deterministic Rung-1 Pillar Pack):** Ship keyless Rust executors for the 16 highest-leverage skills (`brand-dna-extract`, `aeo-crawler-ssr-audit`, `agent-storefront-serve`, `tech-seo-crawler`, `jsonld-schema-linter`, `landing-cro-audit`, `ab-test-analyzer`, `small-creator-scorer`, `gtm-readiness-dag`, `community-intent-radar`, `deliverability-dns-qa`, `consent-dnc-guard`, `utm-naming-validator`, `capi-signal-auditor`, `ad-pacing-anomaly-watch`, `cpa-budget-allocator`).
3. **Milestone 3 (BYOK LLM + `MissionComposer` + Queue):** Wire `LlmClient` adapters (`OpenAi`, `Anthropic`, `Gemini`, `XAi`) with per-run micro-dollar caps, ship the `aeo_gap_to_full_funnel_v1` 5-step mission and 30-day onboarding mission seeders, and bind `ActionCard` emission to `axum` SSE streaming and the Trust Ladder approval queue (`research/06`).
