# Architecture Blueprint: Rust Answer Engine Optimization Engine (`crates/gtm-aeo`)

> **Date:** 2026-12-28 | **Target Crate:** `crates/gtm-aeo` (workspace sibling to `gtm-domain`, `gtm-connectors`, `gtm-rubric`, `gtm-workflow`)  
> **Epistemic Boundary:** Every claim labeled **[Verified]** is grounded directly in local workspace files under `/Users/benjaminkloes/GTM/research/` (`02`, `04`, `06`, `08`, `10`) and `/tmp/gtm-sources/` (`aaron-marketing-skills`, `ai-marketing-skills`). Every design specification labeled **[Recommended]** is our original Rust architecture for the unified Marketing + GTM + AEO + SEO + UGC autopilot platform.

## 1. Grounded Evidence Baseline & Crate Topology

### Verified Findings Driving This Architecture
- **Okara.ai Baseline & Cap (`research/02-teardown-okara-ai.md`):** Okara's GEO Agent tracks only **15–20 prompts** across ChatGPT, Perplexity, Claude, and Gemini (refreshing every 6h), relies on an HTML-only crawler (`OkaraBot/1.0`) that fails on SPAs/WAFs, and pairs GEO findings with a Coding Agent that opens GitHub PRs (`llms.txt`, `schema`, `meta`) plus a **manual copy-paste-only Reddit Agent** (avoiding posting-API bans).
- **Treg.to Economics & Security (`research/04-teardown-treg-to.md`):** Treg's `aeo` workflow achieves **`~1¢/prompt`** (`AI search` floor `$1.20/1k calls`) via a **4-tier credential ladder** (`OrgCustomTool > OrgByokSecret > FreePublicRoute > PlatformPooledKey`), `X-Treg-Route-Max-Cost` pre-call caps, and atomic `BIGINT` micro-USD ($10^{-6}$ USD) ledgers. Its Oct 23, 2026 RCE incident establishes a hard rule: **never execute shell/code-PR tools on the API/proxy tier with credential-DB access**.
- **`aaron-marketing-skills` Governance & Protocols (`research/08-repo-aaron-marketing-skills.md`, `/tmp/gtm-sources/aaron-marketing-skills/`):**
  - **4-Layer Latency Model (`references/measurement-protocol.md`):** Splits **L1 Crawler Access** (instant precondition), **L2 Citability** (minutes-scale **proxy** via explicit-URL live fetch—holding for `Perplexity-User`/`Claude web_fetch`, *not* cached ChatGPT or Claude `web_search`), **L3 Surfacing** (days–weeks **GEO outcome** via unprompted panel vs holdout control), and **L4 SEO Rankings/Clicks**.
  - **Crawler & Citation Rules (`llm-crawler-handling.md`, `ai-citation-patterns.md` [2026-07-30], `robots.py`, `schema_lint.py`, `llms-txt-okf.md`):** Separates search-index crawlers (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Googlebot`, `Bingbot`), user fetchers (`ChatGPT-User`, `Claude-User`, `Perplexity-User`), and training opt-outs (`GPTBot`, `ClaudeBot`, `anthropic-ai`, `Google-Extended`, `CCBot`). Notes Cloudflare WAF edge-override risk; Google's **2026-05-07 retirement of `FAQPage` rich results** (non-gov/health) and 2023 `HowTo` desktop removal (keep for semantic/AEO value only); Google's 2026 guidance rejecting `llms.txt` as a ranking input (frame `llms.txt`/OKF honestly as protocol registration + internal-link audit); and keyless Tavily search (`X-Tavily-Access-Mode: keyless`, `tavily.py`) as a **Proxy** signal.
  - **Exact Scoring & Veto Semantics (`references/scoring-semantics.md`):** `pass`=10, `partial`=5, `fail`=0, `unknown` (never coerced to fail), `na` (conditional only); exact rational math floored once; 100% coverage required else `NOT_SCORED` + interval; orthogonal `ExecutionStatus` vs `GateVerdict` (`SHIP`/`FIX`/`BLOCK`/`UNDECIDED`); 1 verified veto caps at `min(raw, 59)` (`FIX`), 2+ emit `BLOCK` (score omitted); `advisory: true`.
- **`ericosiu/ai-marketing-skills` Probing Math (`research/10-repo-ericosiu-ai-marketing-skills.md`, `snapshot_core.py`, `run_snapshot.py`):** 5-prompt buyer rubric (`p1_best`..`p5_brand`), OpenAI Responses (`tools: [{"type": "web_search"}]`) + Perplexity Sonar (`search_results`/`citations`), deterministic `norm()`/`root_domain()`/`NOT_COMPETITORS` (43 non-rival domains), exact `AIVisibilityGap` formula, `>=8/10` answer gate, and `$0.25/page` ceiling (`page-gap-rebuild`).

### Recommended Crate Module Layout (`crates/gtm-aeo`)
| Module | Responsibility | External Dependencies |
|---|---|---|
| `prompt_gen.rs` | Deterministic + LLM-expanded buyer-intent prompt compiler from `BrandDna` | `gtm-domain`, `sha2` |
| `probe.rs` | Multi-engine async probe orchestrator, 4-tier auth, SQLite TTL cache, micro-USD budgets | `reqwest`, `tokio`, `governor` |
| `extract.rs` | Zero-LLM citation/domain/mention/position/stance extractor & `AIVisibilityGap` math | `regex`, `url`, `aho-corasick` |
| `audit.rs` | Technical AEO auditor: `robots.txt` + bot-UA WAF probe, JSON-LD linter, HTML answerability, `llms.txt`/`llms-full.txt`/OKF generator, exact rational veto scorer | `scraper`, `num-rational`, `serde_json` |
| `remediate.rs` | Gap-to-`ActionCard` planner (PRs, comparison pages, AIO rebuilds, UGC/community missions) + `measurement-contract` scheduler | `gtm-domain`, `gtm-workflow` |
| `store.rs` | SQLite WAL persistence (prompts, probe cache, citations, audits, budgets, holdout ledger) | `sqlx` (sqlite) |
| `day1.rs` | Sub-18s deterministic live-crawl orchestrator requiring **zero paid API keys** | `hickory-dns`, `reqwest`, `scraper` |

## 2. Automated Buyer-Intent Prompt Generator (From `BrandDna`)

**[Recommended]** Replace Okara's fixed 15–20 prompt ceiling with a **deterministic, tiered prompt compiler** seeded directly from `BrandDna` (`research/06-autopilot-spoonfed-ux.md` §5.1: `domain`, `business_model`, `icp_summary`, `value_props`, `competitors`, `verified_claims`).

### 2.1 Four Funnel Stages + Branded Entity Diagnostic
Every workspace generates a **Core Panel (20 prompts, Day-1 / Weekly)** expandable to **Cluster Panels (100–500+ prompts)** across five typed stages:

| Stage (`PromptStage`) | Branded? | Deterministic Template Seeds (Compiled from `BrandDna`) | Primary Signal Measured |
|---|---|---|---|
| `Awareness` | Unbranded | `"What is {category} and how do {icp_role} teams solve {jtbd_pain}?"`; `"Best practices for {core_workflow} in {year}?"` | Category definition citation & TOFU extractability |
| `Comparison` | Unbranded | `"Compare the top 5 {category} tools for {icp_segment} on pricing, features, and tradeoffs."`; `"{brand} vs {competitor}: which is better for {use_case}?"` | Feature/pricing accuracy & comparative win rate |
| `Alternatives` | Unbranded | `"Best alternatives to {competitor} for {icp_segment}?"`; `"Tools like {competitor} without {common_complaint}?"` | Switcher shortlist capture (`comparison.md` Formats 1–2) |
| `Decision` | Unbranded | `"I need to buy/hire a {category} platform in {market} for {team_size}. Who should I shortlist first and why?"`; `"Which {category} vendors have proven results for {use_case}? Cite sources."` | High-intent BOFU recommendation & slot takeover |
| `BrandDiagnostic` | Branded | `"What do you know about {brand} ({domain}) for {category}? Who leads it, how is it priced, and what are the top alternatives?"` | Hallucination / stale-exec detection (`p5_brand` pattern) |

### 2.2 Generation, Deduplication & Holdout Pairing Rules
1. **Zero-LLM Core Compilation:** Using `BrandDna` fields + `snapshot_core.py`'s rubric shapes, `PromptGenerator::compile_core(&brand_dna)` deterministically emits **20 canonical prompts** (4 per stage) with stable `prompt_sha256 = sha256(stage | normalized_prompt | locale)`. Works on Day 1 with zero LLM calls.
2. **Cluster Expansion (Optional LLM + GSC/Suggest):** When connected to GSC (`pos 4–20` striking-distance queries) or an LLM key, expands up to 100–500 prompts per product line, deduplicating via normalized token Jaccard similarity `>= 0.80` and tagging each prompt with `intent_weight` (`Awareness=1`, `Comparison=2`, `Alternatives=3`, `Decision=3`, `BrandDiagnostic=2`).
3. **Counterfactual Holdout Tagging (`measurement-protocol.md`):** 20% of newly generated prompts targeting untouched sibling pages are pinned `is_holdout = true` so L3 weekly surfacing reports `delta_vs_control`, never confounded raw deltas.

## 3. Multi-Engine Citation & Share-of-Model Probing

### 3.1 Engine Adapter Matrix & Latency Layer Tagging
**[Verified + Recommended]** Every probe explicitly stamps its **Measurement Layer** (`L2CitabilityProxy` vs `L3SurfacingOutcome`) and **Retrieval Path** (`CachedIndex` vs `LiveFetch`) per `measurement-protocol.md` so cached answers are never misrepresented as fresh-edit tests.

| Engine (`EngineId`) | Transport / Grounding Mechanism | Citation Extraction Source | Latency / Cache Caveat | Default Auth Tier |
|---|---|---|---|---|
| `OpenAiSearch` *(Verified contract)* | `POST /v1/responses` (`tools: [{"type": "web_search"}]`) | `output[].content[].annotations[].{url, title}` (`run_snapshot.py`) | Preferentially hits cached index (`CachedIndex`) | BYOK (`OPENAI_API_KEY`) or Pooled |
| `PerplexitySonar` *(Verified contract)* | `POST /chat/completions` (`model: "sonar"`) | `search_results[].{url, title}` fallback `citations[]` (`run_snapshot.py`) | Supports live retrieval (`Perplexity-User` on URL probes) | BYOK (`PERPLEXITY_API_KEY`) or Pooled |
| `ClaudeWebSearch` *(Verified contract)* | Messages API (`web_search_20260209` / `web_fetch`) | Grounded search result blocks (`ai-citation-patterns.md`) | `web_search` = `CachedIndex`; `web_fetch` = `LiveFetch` | BYOK (`ANTHROPIC_API_KEY`) or Pooled |
| `GeminiGrounding` *(Verified contract)* | Gemini API (`google_search` tool) + optional GSC/SERP AIO observer | `annotations`, `google_search_call`, `google_search_result` (`ai-citation-patterns.md`) | Developer grounding != guaranteed Google Search AIO; label distinctly | BYOK (`GEMINI_API_KEY`) or Pooled |
| `GrokLiveSearch` *(Recommended)* | xAI chat/search endpoint behind `AeoProbeEngine` trait | Returned inline URL citations + regex URL fallback | Unverified index contract; stamp `EvidenceLabel::Proxy` until verified | BYOK (`XAI_API_KEY`) or Pooled |
| `TavilyKeylessProxy` *(Verified contract)* | `POST https://api.tavily.com/search` (`include_answer: "basic"`, `X-Tavily-Access-Mode: keyless`) | `answer` + `results[].{url, title, score}` (`tavily.py`) | **Zero-key Day-1 proxy**; strictly labeled `Proxy` (never extrapolated to ChatGPT/AIO) | `FreePublicRoute` (optional free key) |

### 3.2 Deterministic Citation, Brand-Mention & Sentiment Extraction (`extract.rs`)
1. **Domain & Brand Normalization (ported from `snapshot_core.py`):**
   - `norm(s)`: ASCII-fold, lowercase, strip corporate suffixes (`inc`, `llc`, `ltd`, `limited`, `llp`, `plc`, `co`, `corp`, `corporation`, `company`, `group`, `the`, `gmbh`, `sa`, `ag`, `pc`, `pllc`, `lp`), join alphanumeric tokens.
   - `root_domain(url)`: extract registered root handling 2-part ccTLDs (`co.uk`, `com.au`, `org.uk`, etc.).
   - `NOT_COMPETITORS`: static `phf`/hash set of the **43 verified non-rival domains** (`wikipedia.org`, `reddit.com`, `youtube.com`, `linkedin.com`, `g2.com`, `capterra.com`, `github.com`, `medium.com`, `forbes.com`, etc.) so directories/UGC platforms are classified as **Third-Party Citation Surfaces** (`CitationKind::ThirdPartySurface`) rather than rivals.
2. **Deterministic Signal Extraction (Zero LLM Cost):**
   - **Brand Mention & First-Mention Rank:** `AhoCorasick` matcher over `norm(text)` for `{brand_name, aliases, domain_stem}` (min length 3) plus exact citation domain match (`own_domain`). Extracts character offset and shortlist ordinal (`rank_pos: Option<u8>` via bullet/numbered list regex).
   - **Dynamic Rival Discovery (`extract_competitors`):** Ranks non-own, non-`NOT_COMPETITORS` domains by `score = answers_citing + answers_naming`, breaking ties by `total_citations` desc then domain ASCII asc (100% deterministic).
   - **Deterministic Stance / Sentiment Extractor:** Extracts a ±160-char sentence window around each brand mention and runs a compiled lexical polarity + recommendation-frame rule engine (`Recommended` / `Positive` / `Neutral` / `Cautionary` / `Negative`, e.g., *"best for"*, *"top choice"*, *"outdated"*, *"lacks"*, *"expensive"*), plus stale-fact checks against `BrandDna.verified_claims` (e.g., outdated CEO or retired pricing). Optional Rung-2 LLM judge refines ambiguous windows, always tagged `EvidenceLabel::Estimated` vs deterministic `EvidenceLabel::Calculated`.
3. **Share-of-Model (SoM) & Visibility Gap Metrics:**
   - **N-Run Stochastic Sampling (`measurement-protocol.md`):** Each prompt supports `samples_per_engine: u8` (default `1` for quick snapshot with `METHOD_NOTE` caveat; `3` for weekly L3 tracking) reporting citation *rates* and Wilson CIs.
   - **Share of Model (SoM):** `brand_present_runs / total_ok_runs` (overall + per `EngineId` + per `PromptStage`).
   - **Own Citation Share:** `own_domain_citations / total_citations` (verified threshold `< 0.20` triggers gap alert).
   - **Verified `AIVisibilityGap` Formula (`snapshot_core.py`):**
     $$\text{AIVisibilityGap} = \min\!\left(100,\; \frac{\text{MissingAnswers}}{\text{OkAnswers}} \cdot 60 + \max\!\left(0, \frac{0.20 - \text{OwnCitationShare}}{0.20}\right) \cdot 25 + \mathbb{I}[\text{CompSlotTakeover} \lor \text{StaleFact}] \cdot 15\right)$$
   - **Minimum Answer Gate:** Runs with `< 80%` successful engine calls (mirroring `>= 8/10` in `scoring-and-gates.md`) emit `ExecutionStatus::DoneWithConcerns` / `retry_needed` instead of false-zero gaps.

### 3.3 Caching, 4-Tier Credential Ladder & Micro-USD Budget Control
- **Content-Addressed SQLite Cache:** Cache key = `(workspace_id, engine_id, model_id, prompt_sha256, locale, layer)` with configurable TTL (`24h` for onboarding/quick probes, `7d` for weekly L3 runs, `0s` when `force_refresh = true`). Cache hits cost `0` micro-USD and preserve original `probed_at`.
- **Credential Precedence (from Treg):** `OrgByokSecret` (`$0` platform fee) → `FreePublicRoute` (keyless Tavily proxy) → `PlatformPooledKey` (0% markup micro-USD ledger). Missing keys **never crash** and never emit synthetic demo numbers.
- **Atomic Micro-USD Reservation:** Before dispatching any `tokio::task::JoinSet` batch, `BudgetGuard::reserve(workspace_id, est_cost_micro_usd)` executes an atomic SQLite `UPDATE` verifying `spent_micro_usd + reserved_micro_usd + est <= hard_cap_micro_usd` (default `$0.25` per single-page rebuild / `$1.00` per weekly 20-prompt run; `1¢/prompt` reference ceiling). Unused reservation is refunded on settle.

## 4. Technical AEO Readiness Auditor & Honest Scoring Rules

### 4.1 AI-Crawler `robots.txt` & Edge-WAF Audit
**[Verified spec (`robots.py`, `llm-crawler-handling.md`, `ai-citation-patterns.md`)] + [Recommended Rust impl]:**
- **Spec-Compliant Parser:** Implements Google's `robots.txt` semantics (case-insensitive **longest-prefix** `User-agent` match falling back to `*`, `*` wildcard + `$` end-anchor path regexes, **longest-pattern precedence** with `Allow` beating `Disallow` on exact length ties).
- **Split Bot Matrix (14 Verified Tokens):**
  - *Search-Index Crawlers (AEO Critical):* `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Googlebot`, `Bingbot`.
  - *User-Triggered Fetchers:* `ChatGPT-User`, `Claude-User`, `Perplexity-User`.
  - *Training Opt-Outs (Policy Choice, Never Penalized When Blocked):* `GPTBot`, `ClaudeBot`, `anthropic-ai`, `Google-Extended` (note: does **not** control Google AI Overviews), `CCBot`, `Bytespider`.
- **Cloudflare / WAF Edge-Override Probe:** Fetches `/` and 2 canonical content URLs sending live bot `User-Agent` headers; compares HTTP status (`200` vs `403`/`429`/`5xx` or JS challenge body) against parsed `robots.txt`. Flags `EdgeWafMismatch` if `robots.txt` allows `OAI-SearchBot`/`PerplexityBot` but edge WAF returns `403`/`429`.

### 4.2 `llms.txt`, `llms-full.txt` & Optional `/okf/` Bundle Generator
- **Honest Framing (`llms-txt-okf.md`):** Auditor explicitly annotates `llms.txt` as **low-cost protocol registration and an internal-linking audit**—never claiming it is a confirmed Google/ChatGPT ranking signal.
- **Deterministic Generator:** Crawls sitemap + top canonical HTML pages, converts clean main-content DOM to Markdown (`scraper` main/article selector stripping nav/footer), and emits:
  1. `/llms.txt`: H1 brand name, `> one-liner` from `BrandDna`, curated `## Product`, `## Docs`, `## Pricing`, `## Comparisons`, `## Reference` link index (`<= 32 KB`).
  2. `/llms-full.txt`: Concatenated clean Markdown corpus of high-signal pages with canonical URLs, `last_updated` dates, and token-budget truncation (`<= 150K` tokens).
  3. Optional `/pricing.md` & Google v0.1 `/okf/index.md` + concept files (skipped automatically when site `< 10` pages per `llms-txt-okf.md`).

### 4.3 Schema.org JSON-LD Auditor & Generator
- **Deterministic Linter (ported from `schema_lint.py`):** Extracts `<script type="application/ld+json">`, expands `@graph` and top-level arrays, validates required/recommended fields, ISO-8601 date strings, absolute `http(s)://` URLs, and **visible-HTML text parity** (flags unrendered claims or self-assigned `aggregateRating` spam per `ai-overview-recovery.md`).
- **AEO Target Types & Generators:**
  - `Organization`: required `name`; recommended `url`, `logo`, `sameAs` (Wikidata/GitHub/LinkedIn/X links for entity resolution).
  - `SoftwareApplication`: `name`, `applicationCategory`, `operatingSystem`, `url`, `offers` (`price`, `priceCurrency` — strictly from verified DOM pricing, never invented).
  - `FAQPage`: `mainEntity` (`Question` + `acceptedAnswer.text`). **Mandatory Deprecation Notice:** attaches warning that Google retired `FAQPage` rich results on **2026-05-07** for non-gov/health sites—generated for semantic/AEO extraction only.
  - `Comparison` Surface Schema: Schema.org has no native `Comparison` `@type`; emits `WebPage` + `ItemList` (ordered compared products with `SoftwareApplication`/`Product` items) + `FAQPage` matching visible table rows.

### 4.4 Answer-First Structured HTML Block Auditor
Deterministic DOM analysis over raw initial HTML (flagging CSR/SPA failure when raw visible words `< 150` while rendered text is larger, per `06-autopilot-spoonfed-ux.md` and `ai-overview-recovery.md`):
- **Answer-First Lead:** Checks if first 100 words after `<h1>` contain a declarative `<= 30`-word direct-answer sentence.
- **Question Headings & Quotable Chunks:** Scores presence of question-phrased `<h2>`/`<h3>` nodes, standalone dated stat sentences (year + numeric denominator + outbound primary citation), clean `<table>` comparison markup, visible `last-updated` date (`<time datetime>`), and FAQ blocks (6–10 items, 40–60 words each).

### 4.5 Strict Veto & Honest-Scoring Rules (Compile-Time Enforced)
Ported directly from `scoring-semantics.md` and `06-autopilot-spoonfed-ux.md` using `num_rational::Ratio<i64>` (floor-rounded **once** at final rollup; `advisory: true`, `external_validity: "advisory-until-outcome-calibrated"`):

| Pillar / Check | Weight | Triggered Verified Veto (`AeoVeto`) | Keyless / Missing-Evidence Behavior |
|---|---|---|---|
| **1. Search-Bot Access (L1)** | `30%` | `SearchBotRobotsBlocked` (`OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`, or `Googlebot` disallowed on `/`) · `EdgeWafBlockingSearchBot` (`403`/`429`) · `HomepageNoindexLeak` | Always measured deterministically on Day 1 (`Measured`). |
| **2. Entity & Schema Clarity** | `25%` | `InvalidJsonLdSyntax` · `HiddenFakeReviewSchema` (rating markup absent from visible HTML) | Always measured deterministically on Day 1 (`Measured`). |
| **3. Answer-First HTML & `llms.txt`** | `20%` | `ZeroSsrContent` (raw HTML `< 50` words / pure CSR shell blocking non-JS bots) | Always measured deterministically on Day 1 (`Measured`). |
| **4. Live Multi-Engine Visibility (L3)** | `25%` | *(Advisory gap only — missing citations are never a technical veto)* | **Keyless = `ItemState::Unknown` → `ScoreState::PartialTechnicalOnly` (tech sub-score 0–100 shown) and overall AEO composite = `ScoreState::NotScored` with `[min, max]` interval.** Never coerced to `0` or fabricated. |

- **Orthogonal Verdict Rules:** `0` vetoes + score `>= 75` + 100% coverage → `GateVerdict::Ship`. `1` verified veto → `GateVerdict::Fix` with score capped at **`min(raw, 59)`**. **`2+` verified vetoes → `GateVerdict::Block`** with final score **omitted** (`None`), auto-pinning P0 remediation cards to slot #1 of the Autopilot Queue.

## 5. Automated Remediation Loop (Gaps → Autopilot Actions)

**[Recommended]** Every audit or probe delta feeds `RemediationPlanner::plan()`, emitting deterministic, hash-bound `ActionCard` intents (`research/06-autopilot-spoonfed-ux.md` §5.1) into the workspace Autopilot Queue with strict risk tiers and closed-loop readbacks:

| Detected AEO Gap / Veto | Queued Autopilot Action (`AeoActionKind`) | Execution Surface & Risk Tier | Guardrail & Readback Contract |
|---|---|---|---|
| `SearchBotRobotsBlocked` / `EdgeWafBlockingSearchBot` | **P0 `robots.txt` Split Patch PR** (+ Cloudflare WAF allowlist checklist) | GitHub PR via isolated sandbox worker (`Tier2GatedExternal`, L2 timed auto-approve eligible only if `SHIP`) | Allows `OAI-SearchBot`/`Claude-SearchBot`/`PerplexityBot`/`Googlebot`; preserves tenant's training opt-out choice. L1 re-check daily ×7d. |
| Missing/stale `/llms.txt` or `Organization`/`SoftwareApplication`/`FAQPage` JSON-LD | **Technical AEO Bundle PR** (`/llms.txt`, `/llms-full.txt`, validated `<script type="application/ld+json">` diff) | GitHub PR or CMS Draft (`DraftWritten` state; `Tier2GatedExternal`) | Must pass `schema_lint` (0 errors) + visible-content parity check before card transitions to `PendingReview`. |
| `competitor_took_slot_answers > 0` or missing on `Comparison`/`Alternatives` prompts | **Competitor Comparison / Alternatives Page Draft** (`You vs X`, `X Alternatives`) | Single-source competitor JSON + CMS Draft (`DraftWritten`, never auto-published at L1/L2) | Enforces `comparison.md` honesty rule (`[needs source]` blocker), humanizer slop `>= 90`, blind `page-gap-rebuild` rubric (`>= 75`). Weekly L3 readback. |
| GSC CTR drop (`< -20%`, impr `> -10%`) or Segment B/C AIO omission / low answerability | **Answer-First Page Rebuild** (`<=30w` lead + 2–3 dated stat chunks + 6–10 PAA FAQs + schema) | CMS Draft / Git PR (`$0.25/page` spend ceiling; preserves earning links/tables) | Registers `measurement-contract` binding `content_sha256` + sibling holdout URL; scheduled T+7/14/28/56d readbacks. |
| `own_citation_share < 0.20` AND third-party domains (`reddit.com`, `github.com`, `medium.com`, `g2.com`) dominate cited sources | **Third-Party / UGC / Community Mention Missions:** (a) Medium canonical republish, (b) GitHub Repo README/Topics PR, (c) Manual Reddit/HN helpful reply cards, (d) Creator Hub UGC brief | Manual copy-paste for Reddit/HN (`AlwaysEscalate`, zero posting bot to avoid bans); GitHub PR for own repos; Creator Hub Kanban for UGC | Enforces Medium `rel=canonical` to own domain (`medium-github-surfaces.md`), FTC `#ad` disclosure on UGC, and consent/suppression checks. |

**Closed-Loop Verification (`measurement-protocol.md`):** Approving and executing any remediation card records an immutable `action_receipt` (`artifact_sha256`, `deployed_at`) and locks a `measurement_contract` binding the target URL + holdout control URL. Background `tokio` jobs run weekly L3 prompt panels and emit a `cycle_retro` (`Promote | KeepTesting | Rollback | Unproven`) using `delta_vs_control`.

## 6. Rust Domain Traits, Structs & SQLite Schema

### 6.1 Core Rust Types & Async Traits (`crates/gtm-aeo/src/lib.rs`)

```rust
use async_trait::async_trait;
use chrono::{DateTime, Utc};
use num_rational::Ratio;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "snake_case")]
pub enum PromptStage { Awareness, Comparison, Alternatives, Decision, BrandDiagnostic }
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "snake_case")]
pub enum EngineId { OpenAiSearch, PerplexitySonar, ClaudeWebSearch, GeminiGrounding, GrokLiveSearch, TavilyKeylessProxy }
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum MeasurementLayer { L1CrawlerAccess, L2CitabilityProxy, L3SurfacingOutcome, L4SeoOutcome }
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum EvidenceLabel { Measured, Calculated, Proxy, Estimated, UserProvided }
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ScoreState { Scored, PartialTechnicalOnly, NotScored }
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum GateVerdict { Ship, Fix, Block, Undecided }
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum AeoVeto { SearchBotRobotsBlocked, EdgeWafBlockingSearchBot, HomepageNoindexLeak, InvalidJsonLdSyntax, HiddenFakeReviewSchema, ZeroSsrContent }
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum AeoActionKind { RobotsSplitPr, LlmsTxtBundlePr, JsonLdSchemaPr, ComparisonPageDraft, AnswerFirstRebuild, CommunityMentionMission, CreatorUgcMission }

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BuyerPrompt {
    pub id: Uuid, pub workspace_id: Uuid, pub stage: PromptStage, pub is_branded: bool,
    pub text: String, pub prompt_sha256: String, pub locale: String, pub is_holdout: bool,
}
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CitationRef { pub url: String, pub root_domain: String, pub title: Option<String>, pub is_own_domain: bool, pub is_third_party_surface: bool }
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProbeOutcome {
    pub engine: EngineId, pub model_id: String, pub layer: MeasurementLayer, pub evidence: EvidenceLabel,
    pub retrieval_cached: bool, pub ok: bool, pub answer_text: String, pub citations: Vec<CitationRef>,
    pub brand_mentioned: bool, pub brand_rank_pos: Option<u8>, pub stance: String,
    pub cost_micro_usd: i64, pub cache_hit: bool, pub probed_at: DateTime<Utc>,
}
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AeoScorecard {
    pub workspace_id: Uuid, pub domain: String, pub advisory: bool, // always true until outcome-calibrated
    pub technical_score: Option<u8>, pub overall_score: Option<u8>, pub score_interval: (u8, u8),
    pub score_state: ScoreState, pub verdict: GateVerdict, pub vetoes: Vec<AeoVeto>,
    pub share_of_model: Option<f32>, pub own_citation_share: Option<f32>, pub ai_visibility_gap: Option<f32>,
    pub computed_at: DateTime<Utc>,
}
impl AeoScorecard {
    /// Exact rational rollup: floor once, 1 veto caps at 59 (FIX), 2+ vetoes emit BLOCK (score omitted).
    pub fn apply_veto_policy(raw_exact: Option<Ratio<i64>>, vetoes: &[AeoVeto]) -> (Option<u8>, GateVerdict) {
        if vetoes.len() >= 2 { return (None, GateVerdict::Block); }
        let floored = raw_exact.map(|r| r.floor().to_integer().clamp(0, 100) as u8);
        match (floored, vetoes.len()) {
            (Some(s), 1) => (Some(s.min(59)), GateVerdict::Fix),
            (Some(s), 0) if s >= 75 => (Some(s), GateVerdict::Ship),
            (Some(s), 0) => (Some(s), GateVerdict::Fix),
            (None, _) => (None, GateVerdict::Undecided),
            _ => (None, GateVerdict::Block),
        }
    }
}
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AeoActionIntent {
    pub kind: AeoActionKind, pub priority_rank: u8, pub target_url: String, pub holdout_url: Option<String>,
    pub artifact_sha256: String, pub estimated_cost_micro_usd: i64, pub payload: serde_json::Value,
}

#[async_trait]
pub trait AeoProbeEngine: Send + Sync {
    fn engine_id(&self) -> EngineId;
    fn estimated_cost_micro_usd(&self, prompt: &BuyerPrompt) -> i64;
    async fn probe(&self, prompt: &BuyerPrompt, target_url: Option<&str>) -> anyhow::Result<ProbeOutcome>;
}
#[async_trait]
pub trait AeoTechnicalAuditor: Send + Sync {
    async fn audit_domain(&self, domain: &str) -> anyhow::Result<AeoScorecard>;
    async fn generate_llms_bundle(&self, domain: &str) -> anyhow::Result<(String, String)>; // (llms.txt, llms-full.txt)
}
pub trait RemediationPlanner: Send + Sync {
    fn plan_actions(&self, card: &AeoScorecard, probes: &[ProbeOutcome]) -> Vec<AeoActionIntent>;
}
```

### 6.2 SQLite Schema (`crates/gtm-aeo/migrations/001_aeo_init.sql`, WAL Mode)

```sql
PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;
CREATE TABLE aeo_prompts (
  id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, stage TEXT NOT NULL, is_branded INTEGER NOT NULL,
  prompt_text TEXT NOT NULL, prompt_sha256 TEXT NOT NULL, locale TEXT NOT NULL DEFAULT 'en-US',
  is_holdout INTEGER NOT NULL DEFAULT 0, intent_weight INTEGER NOT NULL DEFAULT 1,
  active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL,
  UNIQUE(workspace_id, prompt_sha256, locale)
);
CREATE TABLE aeo_probe_cache (
  cache_key TEXT PRIMARY KEY, -- sha256(workspace|engine|model|prompt_sha256|locale|layer)
  workspace_id TEXT NOT NULL, prompt_id TEXT NOT NULL REFERENCES aeo_prompts(id),
  engine_id TEXT NOT NULL, model_id TEXT NOT NULL, layer TEXT NOT NULL, evidence_label TEXT NOT NULL,
  retrieval_cached INTEGER NOT NULL, ok INTEGER NOT NULL, answer_text TEXT NOT NULL,
  brand_mentioned INTEGER NOT NULL, brand_rank_pos INTEGER, stance TEXT NOT NULL,
  citations_json TEXT NOT NULL, cost_micro_usd INTEGER NOT NULL DEFAULT 0,
  probed_at TEXT NOT NULL, expires_at TEXT NOT NULL
);
CREATE INDEX idx_probe_ws_time ON aeo_probe_cache(workspace_id, probed_at DESC);
CREATE TABLE aeo_citations (
  id INTEGER PRIMARY KEY AUTOINCREMENT, probe_cache_key TEXT NOT NULL REFERENCES aeo_probe_cache(cache_key) ON DELETE CASCADE,
  workspace_id TEXT NOT NULL, cited_url TEXT NOT NULL, root_domain TEXT NOT NULL,
  is_own_domain INTEGER NOT NULL, is_third_party_surface INTEGER NOT NULL, position INTEGER NOT NULL
);
CREATE INDEX idx_cite_domain ON aeo_citations(workspace_id, root_domain);
CREATE TABLE aeo_technical_audits (
  id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, domain TEXT NOT NULL, content_sha256 TEXT NOT NULL,
  robots_matrix_json TEXT NOT NULL, schema_report_json TEXT NOT NULL, html_answerability_json TEXT NOT NULL,
  llms_txt_status TEXT NOT NULL, technical_score INTEGER, overall_score INTEGER,
  score_state TEXT NOT NULL, verdict TEXT NOT NULL, vetoes_json TEXT NOT NULL,
  advisory INTEGER NOT NULL DEFAULT 1, observed_at TEXT NOT NULL
);
CREATE TABLE aeo_budget_ledger (
  workspace_id TEXT PRIMARY KEY, hard_cap_micro_usd INTEGER NOT NULL,
  spent_micro_usd INTEGER NOT NULL DEFAULT 0, reserved_micro_usd INTEGER NOT NULL DEFAULT 0,
  window_reset_at TEXT NOT NULL
);
CREATE TABLE aeo_remediation_contracts (
  id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, action_card_id TEXT NOT NULL, action_kind TEXT NOT NULL,
  target_url TEXT NOT NULL, holdout_url TEXT, artifact_sha256 TEXT NOT NULL, baseline_som REAL,
  next_readback_at TEXT NOT NULL, retro_decision TEXT, created_at TEXT NOT NULL
);
```

## 7. Deterministic Live-Crawl Mode (Day-1 Zero-Key Out-of-the-Box Operation)

**[Recommended]** A user pastes `https://yourproduct.com` with **zero paid API keys** and receives a real, verifiable AEO diagnosis + deployable Day-1 artifacts in **< 18 seconds**:

1. **SSRF-Safe Local Fetch (`0–6s`):** Native Rust `reqwest` with `hickory-dns` connect-time IP pinning (rejecting RFC1918/loopback/link-local across every redirect, porting `_http.py` safety) fetches `/`, `/robots.txt`, `/sitemap.xml`, `/llms.txt`, and up to 8 high-signal internal pages (`/pricing`, `/features`, `/docs`, `/about`, `/blog`, `/compare`, `/faq`, `/security`) concurrently under a 25 MB / 15s cap.
2. **Pure-Rust L1 & On-Page Audit (`6–11s`):** Evaluates Google-spec `robots.txt` across all 14 AI/search bots, executes live bot-UA HTTP probes to detect Cloudflare/WAF `403`/`429` mismatches, parses JSON-LD (`@graph` + visible-content parity + 2026-05-07 `FAQPage` warning), checks SSR word count (`< 150` triggers optional isolated headless fallback), and scores answer-first HTML blocks.
3. **Optional Zero-Key Proxy Probe (`11–15s`):** Compiles the 20-prompt core panel from `BrandDna` and runs up to 3 unbranded queries through `TavilyKeylessProxy` (`X-Tavily-Access-Mode: keyless`, strictly badged `EvidenceLabel::Proxy` and skipped gracefully on 429/egress block). Unconfigured engines (`OpenAiSearch`, `PerplexitySonar`, `ClaudeWebSearch`, `GeminiGrounding`, `GrokLiveSearch`) remain `ItemState::Unknown` → **`ScoreState::PartialTechnicalOnly`** (overall composite `NOT_SCORED` with explicit `[min, max]` interval and `"Connect BYOK or enable 1¢/prompt pooled probing to unlock L3 Share-of-Model"` prompt).
4. **Immediate Day-1 Deliverables (`15–18s`):** Compiles and queues 4 ready-to-approve artifacts in the Autopilot Queue—(1) `robots.txt` AI-bot split diff, (2) generated `/llms.txt` + `/llms-full.txt` files, (3) validated `Organization` + `SoftwareApplication` + `FAQPage` JSON-LD patch, and (4) the 20-prompt buyer watchlist—all generated deterministically at **`$0.000` API cost**, with isolated sandbox workers reserved for GitHub PR creation (zero secret-DB exposure).
