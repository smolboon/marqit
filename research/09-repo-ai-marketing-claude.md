# Repository Audit: `ai-marketing-claude`

- **Source:** https://github.com/zubair-trabzada/ai-marketing-claude
- **Local Clone:** `/tmp/gtm-sources/ai-marketing-claude`
- **Audited Commit:** `e5aa0ea4c5f30d8bc08771e8ea932463e76d3356` (`2026-03-01`, *"Initial release: AI Marketing Suite for Claude Code"*)
- **License:** MIT (Copyright 2026 Zubair Trabzada)
- **Footprint:** 36 files, 9,297 total lines (1 orchestrator skill, 14 sub-skills, 5 parallel subagents, 4 Python scripts, 6 Markdown templates, installer/uninstaller, README/SVG/requirements).

> **Evidence boundary:** Sections 1–5 report **verified facts** extracted directly from files in `/tmp/gtm-sources/ai-marketing-claude`. Section 6 contains **engineering recommendations** for porting these patterns into Rust (`gtm-skills` + `gtm-autopilot`).

---

## 1. Verified Repository Inventory & Architecture

The repository implements a prompt-driven Claude Code marketing suite installed into `~/.claude/skills/` and `~/.claude/agents/` via `install.sh` (222 lines) and removed via `uninstall.sh` (37 lines). Python runtime dependencies are stdlib-only for crawling/calendar scripts, plus optional `reportlab>=4.0` (`requirements.txt`).

| Layer | Files (Count / Lines) | Verified Responsibility |
|---|---|---|
| **Orchestrator** | `market/SKILL.md` (1 / 94) | Routes 15 `/market <cmd>` invocations, defines `/market quick` fast path, 6-type business classifier, and cross-skill handoff rules. |
| **Parallel Subagents** | `agents/market-{content,conversion,competitive,technical,strategy}.md` (5 / 695) | Prompt definitions for 5 concurrent audit workers invoked by `/market audit <url>`. |
| **Sub-Skills** | `skills/market-{audit,copy,emails,social,ads,funnel,competitors,landing,launch,proposal,report,report-pdf,seo,brand}/SKILL.md` (14 / 5,924) | Domain playbooks specifying discovery, checklists, rubrics, Markdown output schemas, and terminal summaries. |
| **Python Scripts** | `scripts/{analyze_page,competitor_scanner,generate_pdf_report,social_calendar}.py` (4 / 1,473) | Deterministic HTML extraction (`HTMLParser`), competitor pricing probe, ReportLab PDF builder, and 30-day calendar JSON generator. |
| **Templates** | `templates/{content-calendar,email-welcome,email-nurture,email-launch,launch-checklist,proposal-template}.md` (6 / 648) | Standalone Markdown scaffolds copied by `install.sh` to `~/.claude/skills/market/templates/`. |

### 1.1 Complete Command-to-Artifact Contract Table (Verified)

| Command | Skill File (Lines) | Emitted Artifact | Report Skill Expected Name | Script Dependency |
|---|---|---|---|---|
| `/market audit <url>` | `skills/market-audit/SKILL.md` (370) | `MARKETING-AUDIT.md` | `MARKETING-AUDIT.md` (match) | None called (despite README) |
| `/market quick <url>` | `market/SKILL.md` (94, inline) | Terminal (`<30` lines) | N/A | None |
| `/market copy <url>` | `skills/market-copy/SKILL.md` (336) | `COPY-SUGGESTIONS.md` | `CONTENT-AUDIT.md` (**mismatch**) | None |
| `/market emails <topic/url>` | `skills/market-emails/SKILL.md` (414) | `EMAIL-SEQUENCES.md` | `EMAIL-AUDIT.md` (**mismatch**) | None |
| `/market social <topic/url>` | `skills/market-social/SKILL.md` (427) | `SOCIAL-CALENDAR.md` | `SOCIAL-AUDIT.md` (**mismatch**) | `social_calendar.py` (**unreferenced**) |
| `/market ads <url>` | `skills/market-ads/SKILL.md` (458) | `AD-CAMPAIGNS.md` | `AD-AUDIT.md` (**mismatch**) | None |
| `/market funnel <url>` | `skills/market-funnel/SKILL.md` (443) | `FUNNEL-ANALYSIS.md` | `FUNNEL-ANALYSIS.md` (match) | None |
| `/market competitors <url>` | `skills/market-competitors/SKILL.md` (537) | `COMPETITOR-REPORT.md` | `COMPETITOR-ANALYSIS.md` (**mismatch**) | `competitor_scanner.py` (**wrong CLI flags**) |
| `/market landing <url>` | `skills/market-landing/SKILL.md` (328) | `LANDING-CRO.md` | `LANDING-CRO.md` (match) | None |
| `/market launch <product>` | `skills/market-launch/SKILL.md` (456) | `LAUNCH-PLAYBOOK.md` | Not consumed | None |
| `/market proposal <client>` | `skills/market-proposal/SKILL.md` (381) | `CLIENT-PROPOSAL.md` | Not consumed | None |
| `/market report <url>` | `skills/market-report/SKILL.md` (371) | `MARKETING-REPORT.md` | Consumer | Mentions `analyze_page.py` |
| `/market report-pdf <url>` | `skills/market-report-pdf/SKILL.md` (348) | `MARKETING-REPORT-<domain>.pdf` | Consumer | `generate_pdf_report.py`, `analyze_page.py` |
| `/market seo <url>` | `skills/market-seo/SKILL.md` (482) | `SEO-AUDIT.md` | `SEO-AUDIT.md` (match) | `analyze_page.py` |
| `/market brand <url>` | `skills/market-brand/SKILL.md` (471) | `BRAND-VOICE.md` | `BRAND-VOICE.md` (match) | Mentions `analyze_page.py` |

---

## 2. Multi-Agent Orchestration & Cross-Skill Data Flow (Verified)

### 2.1 Hub-and-Spoke Command Router (`market/SKILL.md`)
All entry points share one namespace (`/market <subcommand>`):
- **Fast path (`/market quick <url>`):** Explicitly forbids subagent spawning; fetches homepage via `WebFetch`, evaluates headline clarity, CTA strength, value proposition, trust signals, and mobile readiness, and emits a `<30`-line terminal scorecard (top 3 wins + top 3 fixes).
- **Flagship fan-out (`/market audit <url>` -> `skills/market-audit/SKILL.md`):** Executes a 3-phase pipeline:
  1. **Phase 1 — Discovery & Context Classification:** Fetches homepage + up to 5 interior pages (pricing, about, product/features, blog, contact), maps site architecture (8 page types), and classifies the business into 1 of 6 archetypes (`SaaS/Software`, `E-commerce`, `Agency/Services`, `Local Business`, `Creator/Course`, `Marketplace`) with signal heuristics and focus shifts.
  2. **Phase 2 — Parallel Subagent Execution:** Dispatches 5 subagents concurrently with shared `(business_type, page_map, fetched_content)`. Note the **5-agents-to-6-categories mapping**:
     - `market-content` -> **Content & Messaging** (25%)
     - `market-conversion` -> **Conversion Optimization** (20%)
     - `market-technical` -> **SEO & Discoverability** (20%)
     - `market-competitive` -> **Competitive Positioning** (15%)
     - `market-strategy` -> **Brand & Trust** (10%) **and** **Growth & Strategy** (10%)
  3. **Phase 3 — Weighted Synthesis & Dual Delivery:** Aggregates subagent scores, buckets actions into 3 time horizons (`Quick Wins <1wk`, `Strategic 1–4wk`, `Long-Term 1–3mo`), calculates monthly revenue lift, prints an ASCII-bar terminal digest, and writes `MARKETING-AUDIT.md`.
- **Graceful degradation (`skills/market-audit/SKILL.md:358-363`):** Instructs the orchestrator to continue if a subagent fails, log the gap, adapt for single-page sites, and flag auth-gated routes.

### 2.2 File-Mediated Cross-Skill Graph
Downstream skills are instructed to scan the working directory for upstream Markdown artifacts before running:
- `MARKETING-AUDIT.md` feeds `proposal`, `report`, `report-pdf`, `funnel`, `copy`, `emails`, `competitors`, `landing`, `seo`, `launch`.
- `BRAND-VOICE.md` calibrates `copy`, `emails`, `social`, `audit`, `launch`.
- `COMPETITOR-REPORT.md` feeds `audit`, `copy`, `ads`, `funnel`, `brand`, `proposal`, `report`.
- `FUNNEL-ANALYSIS.md` and `COPY-SUGGESTIONS.md` feed `emails`, `ads`, `social`.
- This forms an implicit **agency sales pipeline**: `audit` -> `competitors` / `seo` / `landing` -> `report-pdf` (prospect hook) -> `proposal` (close) -> `brand` / `copy` / `funnel` / `emails` / `ads` / `social` / `launch` (fulfillment).

---

## 3. Extracted Audit Rubrics, Scoring Formulas & Domain Frameworks (Verified)

### 3.1 Composite Scoring Models Found in the Repo
Audit inspection reveals **three distinct scoring systems** across the codebase:

1. **Primary Audit & PDF Composite Model** (`market/SKILL.md:38-48`, `skills/market-audit/SKILL.md:133-153`, `skills/market-report-pdf/SKILL.md:142-167`, `scripts/generate_pdf_report.py:228-232`):
   ```text
   Overall_0_100 = 0.25*Content + 0.20*Conversion + 0.20*SEO
                 + 0.15*Competitive + 0.10*Brand + 0.10*Growth
   ```
   - `skills/market-audit/SKILL.md` grades: `A (85-100)`, `B (70-84)`, `C (55-69)`, `D (40-54)`, `F (0-39)`.
   - `scripts/generate_pdf_report.py:203` grades: `A+ (>=90)`, `A (>=80)`, `B (>=70)`, `C (>=60)`, `D (>=50)`, `F (<50)`; bar colors: green `>=80`, blue `>=60`, amber `>=40`, red `<40`.
   - Subagent internal rubrics (`agents/market-*.md`, each scored `0-10` with anchor bands `9-10 / 7-8 / 5-6 / 3-4 / 0-2`):
     - `market-content`: Headline Clarity, Value Proposition Strength, Copy Persuasion, Content Depth, CTA Effectiveness (5 dims).
     - `market-conversion`: CTA Strategy, Social Proof, Friction Analysis (inverted: 10 = frictionless), Trust Signals, Urgency & Scarcity (5 dims).
     - `market-competitive`: Positioning Clarity, Pricing Competitiveness, Feature Messaging, Market Awareness, Content Authority (5 dims).
     - `market-technical`: **Explicitly weighted** — Page Structure (25%), Crawlability (20%), Performance (15%), Content Architecture (20%), Schema & Tracking (20%).
     - `market-strategy`: Brand Consistency, Trust Architecture, Authority Signals (Brand & Trust); Pricing Strategy, Acquisition Channels, Retention & Expansion (Growth & Strategy).

2. **Channel-Weighted 100-Point Factor Model** (`skills/market-report/SKILL.md:38-118`):
   Uses 6 *different* channel categories (`Website & Conversion 25%`, `SEO & Organic 20%`, `Content & Messaging 15%`, `Social Media & Community 15%`, `Email & Automation 15%`, `Paid Advertising 10%`), where every category has explicit point-budgeted sub-factors summing to 100 (e.g., Website = Page load speed 15 + Mobile 15 + Value prop 20 + CTA 20 + Social proof 15 + Forms 15; SEO = Title/meta 15 + Headers 10 + E-E-A-T 25 + Technical 20 + Internal links 15 + Schema 15).

3. **Deterministic HTML Heuristic Model** (`scripts/analyze_page.py:390-450`):
   Unweighted mean of 4 rule-based `0-10` sub-scores:
   - `seo`: starts at `10`, subtracts missing title (`-3`) or title outside `30..=60` chars (`-1`), missing meta desc (`-3`) or outside `120..=160` (`-1`), missing H1 (`-2`), images lacking alt (`-min(2, count)`), heading issues (`-1`), missing viewport (`-1`), clamped `>=0`.
   - `cta`: baseline `5`; `0` CTAs -> `1`; `>=2` -> `7`; `>=4` -> `8`; `+1` (max 10) if any CTA text length `>10` chars (matched against 19 hardcoded CTA phrases + all `<button>` tags).
   - `trust`: baseline `5`; `+1` for `>=1` or `+2` for `>=3` social links; `+1` if JSON-LD schema count `>0` (max `8` achievable despite `min(10, ...)`!).
   - `tracking`: `3` (0 tools), `5` (1 tool), `7` (2 tools), `9` (`>=3` tools) across 18 script-src patterns + inline `gtag`/`dataLayer`/`fbq`.

### 3.2 Domain Skill Rubrics & Revenue Formulas
- **Revenue Impact & RPV** (`skills/market-audit/SKILL.md:184-199`, `market-report/SKILL.md:132-143`, `market-funnel/SKILL.md:195-206`):
  - `Monthly_Revenue_Lift = Monthly_Traffic * Delta_CR * ARPU * Confidence_Factor` (report uses conservative `0.5` confidence; audit classifies High `>$5k/mo or >20%`, Medium `$1k-$5k/mo or 5-20%`, Low `<$1k/mo or <5%`).
  - `RPV = Monthly_Revenue / Monthly_Visitors`; ties every CRO/SEO recommendation to dollar lift.
- **Landing CRO (`skills/market-landing/SKILL.md`):** 7-section weighted rubric (`Hero 25%`, `Value Prop 20%`, `Social Proof 15%`, `Features & Benefits 15%`, `Objection Handling 10%`, `CTA 10%`, `Footer 5%`), 8 page-type CR benchmark tiers, 4U value-prop check, 9-rank social proof hierarchy, 5-dim Copy Score (`Clarity, Urgency, Specificity, Proof, Action Orientation`, avg `x10`), form-field penalty benchmark (`~7%` CR loss/field), speed-to-CR degradation table (`2-3s: -7%`, `3-5s: -20%`, `5-8s: -35%`, `8s+: -50%+`), and structured A/B hypothesis template (`If we [CHANGE], then [METRIC] will [IMPROVE] because [REASON]`).
- **Funnel (`skills/market-funnel/SKILL.md`):** 8 funnel archetypes (Lead Gen, SaaS Trial, SaaS Demo, E-commerce, Webinar, Application, Community, Content), 5-dim per-step scoring (`Clarity, Continuity, Motivation, Friction, Trust` 0–10 avg), 6-dim Lead Magnet rubric, P1–P5 Impact/Effort matrix, 12-item Pricing Page checklist, and 7-stage Funnel-to-Email mapping.
- **Copy & Brand (`skills/market-copy/SKILL.md`, `skills/market-brand/SKILL.md`):** Copy uses PAS/AIDA/BAB/4U headline formulas, 6-field Value Prop Canvas, 5-dim Copy Score (`/50 x 2`), 5+ mandatory before/after rewrites + swipe file. Brand uses 4 bipolar 1–10 voice spectra (`Formal<->Casual`, `Serious<->Playful`, `Technical<->Simple`, `Reserved<->Bold`), 5 archetypes (Authority, Innovator, Friend, Rebel, Guide), 5-level messaging hierarchy (Tagline -> Value Props -> 75w Elevator -> 150w Boilerplate -> 500w Story), Do/Don't chart, and 8 context copy samples.
- **Ads, SEO, Competitors, Social, Emails, Launch, Proposal:**
  - `market-ads`: Platform specs/limits for Google RSA/PMax, Meta, LinkedIn, TikTok (30s script beats), X; 10 ad copy angles; 3-stage retargeting split (`40% Awareness / 35% Consideration / 25% Conversion`); 6-business-type channel budget matrix; ROAS/CPA benchmarks; Message Match score (1–10, flag `<7`); kill rule (`2x CPA`) and scale rule (`+20%` increments).
  - `market-seo`: On-page checklists, E-E-A-T 4-pillar scoring, search intent matrix, Core Web Vitals thresholds + bounce/CR impacts, 10 JSON-LD schema types, featured snippet 40–60w paragraph rules, hub-and-spoke internal linking.
  - `market-competitors`: 3-tier competitor taxonomy (Direct/Indirect/Aspirational), 2x2 positioning map, review mining (G2/Capterra/Trustpilot/Reddit), `/vs/` and `/alternatives/` 8-section page blueprint, switching narratives, steal-worthy tactics, competitive response SLA table.
  - `market-emails` & `market-launch` & `market-social` & `market-proposal`: 7 email sequence types + CAN-SPAM/GDPR/CASL compliance; 8-week launch playbook + day-by-day launch week + 4 budget tiers; 1-to-10 content repurposing workflow + 4-tier hashtag system; 11-section agency proposal with Good-Better-Best pricing (`Growth / Accelerate / Dominate`), ROI math, 6-touch follow-up cadence, and 8 objection scripts.

---

## 4. Spoonfed Executive Deliverables & Script Automation (Verified)

The suite's strongest product UX choice is **opinionated, client-ready packaging**:
1. **Dual output contract:** Every major skill emits both a scannable terminal digest (ASCII 10-block bars like `████████░░`, top 3 fixes, revenue lift range) and a canonical Markdown artifact (`MARKETING-AUDIT.md`, `COPY-SUGGESTIONS.md`, etc.).
2. **Concrete over abstract enforcement (`market/SKILL.md:72-77`):** Prompts mandate exact quoted "Before" strings paired with rewritten "After" copy, concrete meta tags, ready-to-paste ESP emails, and designer creative briefs.
3. **LLM-to-JSON-to-PDF decoupling (`skills/market-report-pdf/SKILL.md` + `scripts/generate_pdf_report.py`):** Instead of asking the LLM to emit layout markup, the skill specifies a strict JSON payload (`url`, `date`, `brand_name`, `overall_score`, `categories`, `findings`, `quick_wins`, `medium_term`, `strategic`, `competitors`), writes `/tmp/report_data.json`, and invokes `generate_pdf_report.py` to deterministically render a 5–6 page branded ReportLab PDF (Navy `#1B2A4A` / Electric Blue `#2D5BFF` palette, Cover + Gauge, Bar Chart + Score Table, Severity-Colored Findings, 3-Tier Action Plan, Competitor Matrix, Methodology Page).

---

## 5. Verified Gaps, Bugs & Engineering Anti-Patterns

Direct code inspection uncovered material defects that must **not** be replicated in Rust:

1. **Zero GEO / AEO / AI-Search coverage and minimal UGC:** Repo-wide grep across all 9,297 lines confirms **0 mentions** of GEO, AEO, Answer Engine Optimization, `llms.txt`, AI Overviews, ChatGPT/Perplexity/Claude search visibility, citation readiness, or AI crawler directives (`GPTBot`, `PerplexityBot`, `ClaudeBot`). UGC appears only 3 times in passing (`scripts/social_calendar.py:44`, `skills/market-landing/SKILL.md:82`, `skills/market-social/SKILL.md:170`) with no creator-brief, hook-testing, or UGC ad-production workflow.
2. **Zero YAML frontmatter on skills and agents:** None of the 15 `SKILL.md` files or 5 `agents/*.md` files include YAML frontmatter (`name`, `description`, `tools`, `model`), breaking modern Claude Code automatic skill/subagent discovery metadata conventions.
3. **Orphaned assets & broken script wiring:**
   - All 6 files in `templates/` and `scripts/social_calendar.py` are installed by `install.sh` yet referenced **0 times** across `market/`, `skills/`, and `agents/`.
   - `install.sh:127` installs scripts to `~/.claude/skills/market/scripts/`, while `market-seo`, `market-report-pdf`, and `market-competitors` invoke relative paths `scripts/*.py` from the user's current working directory.
   - `skills/market-competitors/SKILL.md:55-64` tells the agent to run `python scripts/competitor_scanner.py --url [competitor-url] --output json` and claims it gathers blog counts, social follower counts, tech stack, and page speed — **false**: `scripts/competitor_scanner.py` only reads positional `sys.argv[1:]` (no flag parsing; `--url` would attempt `https://--url`), and only parses homepage HTML plus `/pricing`, `/plans`, `/price`.
   - `skills/market-audit/SKILL.md` never calls `analyze_page.py` or `competitor_scanner.py`, contradicting `README.md:154`.
4. **Cross-skill contract & schema drift:**
   - Filename mismatches: `market-report` and `market-report-pdf` search for `COMPETITOR-ANALYSIS.md`, `AD-AUDIT.md`, `SOCIAL-AUDIT.md`, `EMAIL-AUDIT.md`, while producer skills write `COMPETITOR-REPORT.md`, `AD-CAMPAIGNS.md`, `SOCIAL-CALENDAR.md`, `EMAIL-SEQUENCES.md`.
   - Scale/grade/weight conflicts: subagents return `X/10` while `market-audit` expects `0-100`; `market-audit` vs `market-report` use incompatible 6-category taxonomies; `market-audit` vs `generate_pdf_report.py` use incompatible grade cutoffs; `market-copy` uses 5 `1-5` voice scales vs `market-brand`'s 4 `1-10` bipolar spectra.
5. **Concrete Python script bugs:**
   - `scripts/generate_pdf_report.py:349`: `row = [row_name, data.get("brand_name", "Target")]` prints the target's *brand name* in every row of the competitor comparison table instead of target attributes; `Wedge` (line 22) is unused and `draw_score_gauge` draws static full circles rather than a score-proportional arc.
   - `scripts/analyze_page.py`: disables SSL cert validation (`ssl.CERT_NONE`, lines 307–308, 343–344); counts `<script>`/`<style>` code in `word_count` (line 227 appends all tag data indiscriminately); no JS rendering (fails on SPAs); overly broad substring match (`"analytics"` in script URL); `trust` maxes at 8/10 despite `min(10, ...)`.
   - `scripts/competitor_scanner.py:87-90`: double-counts logos when both `alt` and `src` contain `"logo"`; silently swallows all exceptions with bare `except:`.
   - `scripts/social_calendar.py:158-167`: declares `pillar_distribution` as `40/15/15/20/10` (while `market-social` says `40/20/15/15/10`), yet `pillar_rotation` actually yields `50/10/10/20/10`; comment `# Skip weekends for LinkedIn-heavy calendars` (line 166) has no code implementing it.

---

## 6. Actionable Rust Port Blueprint (`gtm-skills` + `gtm-autopilot`)

*(Recommendations synthesized from Sections 1–5 for a native Rust GTM + Marketing + AEO + SEO + UGC autopilot platform.)*

### 6.1 Crate & Module Decomposition
Split the monolithic prompt pack into typed, testable Rust crates:
1. **`gtm-crawl` (Deterministic Telemetry Engine — replaces `analyze_page.py` & `competitor_scanner.py`):**
   - Async multi-page fetcher (`reqwest` with strict rustls verification, configurable headless-browser fallback via `chromiumoxide` for JS SPAs, bounded concurrency via `tokio::sync::Semaphore`, robots-aware politeness).
   - DOM parser (`scraper`) that **strips `<script>`/`<style>`/`<noscript>` before word counting**, extracts titles/meta/OG/canonical/robots-meta, H1–H6 tree validation, image alt + `srcset`/`loading="lazy"`, forms (field count, input types, labels), CTA classification, JSON-LD graph parsing (`serde_json::Value` with `@graph` expansion), tracking pixel fingerprinting (GA4, GTM, Meta, LinkedIn, TikTok, PostHog, Segment, Clarity), and sitemap/robots inspection.
   - **Net-new AEO/GEO telemetry collector:** Fetches `/llms.txt` and `/llms-full.txt`, checks `robots.txt` rules for AI bots (`GPTBot`, `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`), scores entity/schema completeness (`Organization`, `SoftwareApplication`/`Product`, `FAQPage`, `HowTo`, `Person` author E-E-A-T), measures concise 40–60w answer-block density under question headings, and checks third-party citation surfaces.
2. **`gtm-scoring` (Single-Source-of-Truth Rubric & Grade Engine):**
   - Unify the 3 conflicting scoring systems into one canonical `AuditScorecard` struct where **every subagent returns normalized `0..=100` dimension scores + structured evidence citations** (no `0-10` vs `0-100` ambiguity) and one `GradeScale` enum (`A+..F`).
   - Expand the 6-category audit to an **8-dimension GTM + AEO + UGC composite** (weights configurable per `BusinessType` preset):
     - `ContentMessaging (18%)`, `ConversionCro (18%)`, `TechnicalSeo (14%)`, `AeoGeoVisibility (15%)`, `CompetitivePositioning (12%)`, `BrandTrust (8%)`, `UgcSocialProof (7%)`, `GrowthRetention (8%)`.
   - Encode the deterministic sub-factors (`gtm-crawl` measurements) separately from LLM-judged persuasion dimensions so re-audits produce reproducible diffs over time (`AuditDelta`).
   - Implement typed `RevenueImpactModel { monthly_traffic, baseline_cr, projected_cr_delta, arpu, confidence_factor }` returning conservative/base/upside ranges and `RpvDelta`.
3. **`gtm-skills` (Declarative Skill Registry + Typed Artifact Graph):**
   - Represent every skill (Audit, Quick, Copy, Brand, Landing CRO, Funnel, Competitors, SEO, **AEO/GEO**, Emails, Social, **UGC Scripts/Briefs**, Ads, Launch, Proposal, Executive Report) as a compiled manifest (`SkillSpec`) with explicit `inputs: Vec<ArtifactKind>`, `outputs: Vec<ArtifactKind>`, and `JsonSchema` (`schemars`) output contracts — eliminating filename mismatches and orphaned templates forever.
   - Persist workspace artifacts in SQLite/JSON (`WorkspaceStore`) keyed by `(project_id, run_id, artifact_kind)` so `BrandVoiceProfile` (unified 4 bipolar `1..=10` axes + archetype + vocabulary rules), `CompetitorMatrix`, and `AuditScorecard` automatically inject into downstream `Copy`, `Ads`, `Emails`, `Social`, `Launch`, and `Proposal` runs.
4. **`gtm-autopilot` (Parallel DAG Orchestrator & Spoonfed Execution Loop):**
   - Run Phase 1 (`gtm-crawl` + `BusinessType` classification) once, cache structured `SiteSnapshot`, then fan out specialized LLM subagents concurrently with `tokio::task::JoinSet` using strict structured outputs (`serde` deserialization + retry-on-schema-error) and partial-failure resilience (`Result<DimensionReport, AgentError>`).
   - Port the **spoonfed deliverable philosophy** directly into autopilot actions: every finding emits a `ConcretePatch` (`before_quote`, `after_replacement`, `target_url_or_selector`, `effort_tier`, `estimated_monthly_lift_usd`, `ab_hypothesis`), enabling 1-click export to PR diffs, CMS patches, ESP sequence JSON, ad-platform CSVs, and UGC creator briefs.
   - Add a **verified calendar scheduler** (replacing `social_calendar.py`) using `chrono` with exact pillar quota constraints, no consecutive promo days, and optional weekday-only LinkedIn scheduling enforced by unit tests.
5. **`gtm-report` (Native Rust Executive Deliverable Renderer — replaces `generate_pdf_report.py`):**
   - Render both **terminal scorecards** (colored ANSI + progress bars) and **client-ready PDFs/HTML** natively from `AuditScorecard` JSON using **Typst** (embedded `typst` crate -> deterministic vector PDF with zero Python/ReportLab dependency) or SVG charts + PDF pipeline.
   - Fix `generate_pdf_report.py`'s visual bugs natively: render true SVG radial arc gauges proportional to score, populate the Target brand's actual attributes in the competitor matrix, embed before/after copy diff cards, and auto-generate the 30-60-90 day roadmap + tiered `Proposal` PDF from the same typed workspace state.

### 6.2 Core Rust Type & Trait Blueprints

```rust
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub enum BusinessType {
    Saas, Ecommerce, AgencyServices, LocalBusiness, CreatorCourse, Marketplace,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DimensionReport {
    pub category: AuditCategory,        // 8 canonical categories incl. AeoGeo & UgcSocialProof
    pub score_0_100: u8,                // Single normalized scale across all subagents
    pub sub_scores: Vec<SubFactorScore>,// Deterministic telemetry + LLM rubric items
    pub evidence: Vec<QuotedEvidence>,  // Exact URL + DOM selector + verbatim quote
    pub patches: Vec<ConcretePatch>,    // Before/after copy, meta, schema, or funnel diffs
    pub hypotheses: Vec<AbHypothesis>,  // Structured If/Then/Because test specs
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RevenueImpact {
    pub monthly_traffic: u64,
    pub baseline_cr: f64,
    pub delta_cr_conservative: f64,
    pub delta_cr_upside: f64,
    pub arpu_usd: f64,
    pub confidence: f64,                // Default 0.5 conservative haircut
}

#[async_trait]
pub trait AuditAgent: Send + Sync {
    fn id(&self) -> &'static str;
    fn categories(&self) -> &'static [AuditCategory];
    async fn run(&self, ctx: &AuditContext) -> Result<Vec<DimensionReport>, AgentError>;
}

#[async_trait]
pub trait GtmSkill: Send + Sync {
    fn spec(&self) -> SkillSpec;        // Typed inputs/outputs -> eliminates filename drift
    async fn execute(&self, store: &WorkspaceStore, req: SkillRequest) -> Result<ArtifactEnvelope, SkillError>;
}
```

### 6.3 Porting Priority Matrix

| Action | Source Pattern in `ai-marketing-claude` | Rust Target & Upgrade |
|---|---|---|
| **Port Directly** | 3-phase Audit fan-out, 6-type Business classifier, Before/After + Swipe File copy standard, RPV/Revenue-lift math, 7-section Landing CRO weights, 8 Funnel archetypes, `/vs/` & `/alternatives/` blueprints, 3-stage `40/35/25` retargeting split, Good-Better-Best proposal + ROI math, JSON->PDF separation. | `gtm-skills` manifests + `gtm-autopilot` DAG + `gtm-report` Typst templates. |
| **Fix & Unify** | 3 conflicting scoring models, `0-10` vs `0-100` scale drift, broken `competitor_scanner.py` CLI, unsafe `ssl.CERT_NONE` & raw-HTML word counts, mismatched handoff filenames, PDF competitor-row bug & static gauge. | Single `gtm-scoring` schema, `gtm-crawl` strict HTTP/DOM engine, typed `WorkspaceStore`, tested Typst/SVG renderer. |
| **Build Net-New** | Absent in repo: AEO/GEO/AI-search readiness, `llms.txt` & AI bot crawl auditing, entity/citation tracking, UGC script/hook/brief generation & creator-ad testing loops, real analytics/ESP/ad-API connectors. | New `AeoGeoAgent` + `UgcBriefSkill` + `gtm-crawl::ai_search` + autopilot execution connectors. |
