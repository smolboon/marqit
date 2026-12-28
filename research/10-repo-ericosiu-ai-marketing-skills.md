# Audit: `ericosiu/ai-marketing-skills` — Agency Growth Systems & Rust Autopilot Blueprint

> **Audit Basis (Verified Local Clone):** `/tmp/gtm-sources/ai-marketing-skills` · Source: `https://github.com/ericosiu/ai-marketing-skills` · Commit: `791b607e07340ba6eae9ae7680512eaa6671c367` (`VERSION`: `1.0.0`, MIT, author: Eric Siu / Single Grain / Single Brain). Sections 1–3 report **verified repository facts**; Sections 4–5 provide **architecture recommendations** for our Rust Marketing/GTM/AEO/SEO/UGC autopilot platform.

---

## 1. Repository Footprint & Architecture (Verified Facts)

- **Scale & Composition:** **474** non-`.git` files containing **58 `SKILL.md` files** (**52** direct top-level `<slug>/SKILL.md` + **1** nested top-level `reimagine-work/skills/reimagine-work/SKILL.md` = **53 installable skills**, plus **5** portable mirror skills under `content-os-portable-starter/skills/*/SKILL.md` excluded from direct install via `NO_SKILL_ALLOWLIST` in `tests/test_repo_contract.py`). Code footprint: **132** executable/test code files (**124** `.py`, plus `.ts`/`.mjs`/`.sh`), totaling **38,728 LOC** including **27** test files.
- **Distribution & Contract Verification:** Packaged as an Agent Skills / Agent Plugin repo (`plugin.json`, `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/ai-marketing-skills.mdc`, `scripts/install-openclaw.sh`, `skills/` symlink index). Running `python3 tests/test_repo_contract.py` passes **23/23 tests**; `.github/scripts/skills_format_check.py` (with resolved root) reports **58 checked, 0 failing, 1 warning** (`personal-strategic-signal-intelligence/SKILL.md` at 504 lines vs 500-line guideline). Packaging nuance: `skills/` holds **52** symlinks — `page-gap-rebuild` is omitted from `skills/`.
- **Dual Execution Model (Single Brain Gateway MCP + Local Python):** Every installable skill embeds Single Brain Gateway links (`gateway.singlebrain.com/mcp?sg_template=<slug>`) validated by `test_repo_contract.py` against **32** allowed live services. **14** skills define explicit `## Connected mode` tables tagging tools as `free` vs `paid, uses credits` and referencing **20** named Gateway workflows (e.g., `weekly-seo-report`, `content-gap-finder`, `traffic-drop-diagnosis`, `gong-objection-digest`, `closed-lost-win-back`, `positive-reply-watch`, `reddit-content-ideas`). Local Python scripts remain the bring-your-own-key fallback.
- **Shared Repo Infrastructure (Non-Skill Directories):** `eval/run-eval.ts` (500L TypeScript eval runner with 12 criterion types including `no_hallucination` and `preserves_numbers`), `security/sanitizer.py` (stdlib PII/secret/entity redactor + pre-commit hook), `telemetry/{version_check,telemetry_init,telemetry_log,telemetry_report}.py` (local JSONL at `~/.ai-marketing-skills/analytics/skill-usage.jsonl`, opt-in remote), `content-os-portable-starter/` (24-file vendor-neutral Content OS schema, approval policy, connector capability matrix, readback template), and `decision-2-leadership-skills.md` (Gemini Decision 2 rubric suite).

---

## 2. Complete Skill Inventory (All 58 `SKILL.md` Files — Exact Paths)

### 2.1 Installable Skills (53 Top-Level Packages)

| # | Exact `SKILL.md` Path | Domain | Key Code / Helper Files | Safety / Cadence Pattern |
|---|---|---|---|---|
| 1 | `seo-ops/SKILL.md` | SEO / AEO | `content_attack_brief.py`, `gsc_client.py`, `gsc_auth.py`, `trend_scout.py` | Read-only intel; Daily/2x-wk/Weekly/Monthly |
| 2 | `ai-visibility-and-ad-gap-snapshot/SKILL.md` | AEO / Paid Gap | `scripts/{run_snapshot,snapshot_core,crm_hook}.py` | Fail-closed CRM gate, draft note only; On-demand/Weekly |
| 3 | `page-gap-rebuild/SKILL.md` | SEO / AEO Rebuild | Prompt-orchestrated (no `.py` script) | Draft-only CMS write, `$0.25/page` spend cap |
| 4 | `content-ops/SKILL.md` | Content QA Gate | `scripts/{content-quality-gate,content-quality-scorer,content-transform,editorial-brain,quote-mining-engine}.py` | 7–10 expert panel, 90+ target, max 3 rounds |
| 5 | `content-eval/SKILL.md` | Content Ideation | Prompt + `references/{panel,pillars,competitors,voice-rules}.md` | 7-expert panel (`85+` pass); Weekly 4-wk calendar |
| 6 | `x-longform-post/SKILL.md` | X Longform | Prompt + `references/{founder-voice,voice-template}.md` | 24-pattern humanizer + mandatory ASCII diagrams |
| 7 | `social-post-carousel/SKILL.md` | Social Visuals | `scripts/render_carousel.py` | Local 1080px PNG card renderer, brand-neutral |
| 8 | `growth-signal-charts/SKILL.md` | Data Viz / Social | Prompt + `references/{desk-edition-style,editorial-and-evidence,selection-and-performance}.md` | Cited signal charts from first-party metrics |
| 9 | `podcast-ops/SKILL.md` | Omnichannel Repurp. | `podcast_pipeline.py` (1,069L) | 1 episode → 15–20 pieces, 30d dedup, JSON calendar |
| 10 | `video-content-engine/SKILL.md` | Video Portfolio OS | `scripts/{audit_edit_boundaries,validate_delivery}.py` | Claim/rights ledgers, boundary audit, draft-first |
| 11 | `leveling-up-content-engine/SKILL.md` | Video Editorial Ops | `scripts/{audit_edit_boundaries,validate_delivery}.py` | Proof-led cuts, version-bound review, release plan |
| 12 | `video-clip-pipeline/SKILL.md` | Long→Short Clips | `clip_cutter.py`, `clip_segmenter.py`, `longform_pipeline.py`, `scored_pipeline.py` | Score-first clip extraction from Whisper transcripts |
| 13 | `short-form-pipeline/SKILL.md` | Short-Form Pipeline | `scripts/{clip_sender,shortform_pipeline,video_clipper}.py` | Hook validation, layout-aware crop, 60–90s cuts |
| 14 | `shortform-production/SKILL.md` | Short-Form Delivery | `scripts/metricool.py` + `references/eval/{rubric,scorecard.schema}.json` | V5 style, 3-hook test, Metricool API (dry-run default) |
| 15 | `shortform-idea-grill/SKILL.md` | Short-Form Ideation | `scripts/score_ideas.py` | Interview + deterministic 5s-hook/3s-score ranker |
| 16 | `shortform-format-library/SKILL.md` | Format Library | `scripts/validate_library.py` | Visual format catalog matched to recording briefs |
| 17 | `monday-reel-ideas/SKILL.md` | Weekly Reels Slate | Prompt-orchestrated (Connected mode) | Monday weekly run → 3 scripted ideas; nothing posts |
| 18 | `hook-steal-engine/SKILL.md` | Hook/Format Intel | `strips.py` + Jev classifier via Gateway | 2x/wk watchlist + saves → frame strips + HTML shelf |
| 19 | `trial-reel-distribution/SKILL.md` | Trial Reel Growth | Prompt-orchestrated | Proven feed winners reposted (5/day), 48–72h readback |
| 20 | `net-new-video-editor/SKILL.md` | Talking-Head Edit | `scripts/net_new_video_editor.py` | Reversible JSON edit plans + FFmpeg vertical drafts |
| 21 | `video-caption-generator/SKILL.md` | Captions / Titles | `scripts/process_videos.py` | Drive ingest, content dedupe, SRT + social captions |
| 22 | `video-analysis/SKILL.md` | Video Inspection | Prompt + `references/gemini.md` | Transcript-first, silent Gemini visual check |
| 23 | `agentic-video-understanding/SKILL.md` | Multimodal Mining | Prompt-orchestrated (Gemini watch) | Goal-directed quote/moment extraction from calls/pods |
| 24 | `show-and-tell-video-slate/SKILL.md` | Long-Form Slate | `scripts/evaluate_slate.py` | Proof-first 15-min episode slate (`9.0/10` gate) |
| 25 | `yt-competitive-analysis/SKILL.md` | YT Outlier Intel | `analyze.py` (257L) | `>2.0x` channel-avg outlier & title-skeleton finder |
| 26 | `packaging-youtube-thumbnails/SKILL.md` | YT Packaging QA | `scripts/{thumbnail_guard,thumbnail_learning}.py` | Safe-zone/pixel-diff QA + 24h/72h/7d Studio ledger |
| 27 | `yt-packaging-page/SKILL.md` | YT/Reels Packaging | Prompt-orchestrated | Unified title/thumb/hook/chop packaging page; drafts |
| 28 | `autoresearch/SKILL.md` | Pre-Launch Creative | `autoresearch.py` (454L) | 5-persona batched evolution (10 vars × 3 rds + cross) |
| 29 | `growth-engine/SKILL.md` | Live Experiment OS | `experiment-engine.py`, `pacing-alert.py`, `autogrowth-weekly-scorecard.py` | Mann-Whitney U + bootstrap CI, auto-playbook promo |
| 30 | `conversion-ops/SKILL.md` | CRO & Lead Magnets | `cro_audit.py`, `survey_lead_magnet.py` | 8-dim HTML CRO audit + CSV pain-point magnet briefs |
| 31 | `clone-site/SKILL.md` | Site Teardown/Clone | Prompt + `references/FULL_METHODOLOGY.md` (458L) | Design reverse-engineering into Next.js replica |
| 32 | `deck-generator/SKILL.md` | Sales/Exec Decks | `scripts/generate-deck.py` | Styled image generation + Google Slides assembly |
| 33 | `manychat-ig-lead-magnet/SKILL.md` | IG DM Lead Capture | Prompt + `references/{captured-workflow,lead-fit-and-routing}.md` | Consent-gated newsletter capture + 5-lane triage |
| 34 | `outbound-engine/SKILL.md` | Cold Outbound Ops | `scripts/{instantly-audit,lead-pipeline,competitive-monitor,cross-signal-detector,cold-outbound-sender}.py` | Warmup gate, 10-expert 90+ copy gate, never auto-send |
| 35 | `lead-dossier/SKILL.md` | B2B Enrichment | `scripts/{account-researcher,cascade-enricher,lead-enricher,lead-pipeline}.py` | Multi-provider cascade enrichment + account dossier |
| 36 | `sales-pipeline/SKILL.md` | Visitor→Pipeline | `rb2b_{webhook_ingest,suppression_pipeline,instantly_router}.py`, `deal_resurrector.py`, `trigger_prospector.py`, `icp_learning_analyzer.py` | Webhook intent score, 5-layer suppression, deal revival |
| 37 | `sales-playbook/SKILL.md` | Pricing & Sales QA | `call_analyzer.py`, `pricing_pattern_library.py`, `value_pricing_{briefing,packager}.py` | Tiered value pricing proposals + call analysis |
| 38 | `relationship-intelligence/SKILL.md` | Touch Attribution | `scripts/touch_summary.py` | Cross-feed identity reconciliation + 5 opportunity lanes |
| 39 | `proactive-helpfulness/SKILL.md` | Follow-Up Triage | `scripts/funnel.mjs` | Evidence-backed commitment & follow-up priority gates |
| 40 | `event-research-follow-up/SKILL.md` | Event GTM Ops | Prompt + `references/{event-leads,event-state,outreach-execution,reply-outcomes}.md` | Approved-only event outreach with delivery ledgers |
| 41 | `revenue-intelligence/SKILL.md` | Exec BI & ROI | `gong_insight_pipeline.py`, `revenue_attribution.py`, `client_report_generator.py` | Gong mining, 4-model attribution, multi-source BI |
| 42 | `closed-loop-analytics-upgrade/SKILL.md` | Closed-Loop Readback | Prompt-orchestrated (Connected mode) | Baseline vs candidate readback contract across 4 surfaces |
| 43 | `finance-ops/SKILL.md` | CFO & Cost Modeling | `scripts/{cfo-analyzer,scenario-modeler}.py` | QuickBooks CFO briefings + Claude ROI/cost models |
| 44 | `team-ops/SKILL.md` | Team Performance | `meeting_action_extractor.py`, `team_performance_audit.py` | Meeting→action extraction + Elon-algorithm audit |
| 45 | `ai-native-team-scoring/SKILL.md` | Leadership Audit | `scripts/decision2.py` (Gemini Decision 2) | 1–10 shipped-AI scoring across 4 buckets w/ proof line |
| 46 | `team-deference-rigor-audit/SKILL.md` | Leadership Audit | `scripts/decision2.py` | Leader-present vs leader-absent rigor gap (4 dims) |
| 47 | `client-expansion-audit/SKILL.md` | Account Expansion | `scripts/decision2.py` | Account calls + CRM + billing → S-to-D upsell plays |
| 48 | `commenter-talent-scan/SKILL.md` | Social Recruiting | `references/sieve-domain-template/{build_states,route}.py` | Score social commenters as hires/partners |
| 49 | `recruiting-boomerang/SKILL.md` | Talent Re-Engage | Prompt-orchestrated | Yearly read-only scan + quarterly trigger check |
| 50 | `personal-strategic-signal-intelligence/SKILL.md` | Decision Intel | Prompt-orchestrated (504L) | Reading/notes → attention drift & decision court |
| 51 | `sidebar-prioritizer/SKILL.md` | Agent Task Triage | `scripts/plan_labels.py` | P0–P4 priorities + B7 inactivity labels (read-only plan) |
| 52 | `software-factory/SKILL.md` | Guarded Agent CI/CD | `scripts/{automerge,blast_score,daily_card,factory_ledger,not_live_sweep,portback,postrelease_watch,record_attempt,scrub_snapshot}.py` + `.sh` | Pinned-SHA merges, cap 2/day, shadow test, 24h watch |
| 53 | `reimagine-work/skills/reimagine-work/SKILL.md` | Fleet Autonomy OS | `reimagine-work/judge/{judge,principles,shadow_compare}.py`, `tools/self_check.py` | Weekly Elon pass + 4-rung shadow-judge escalation ladder |

### 2.2 Portable Content OS Mirror Skills (5 Files Under `content-os-portable-starter/skills/`)

| # | Exact `SKILL.md` Path | Governing Role Inside `content-os-portable-starter/` |
|---|---|---|
| 54 | `content-os-portable-starter/skills/ai-native-content-os/SKILL.md` | Evidence-backed content OS lifecycle (`SIGNAL` → `LEARNING`) with mandatory info gain & claim support |
| 55 | `content-os-portable-starter/skills/clickflow-seo-aeo-pipeline/SKILL.md` | Vendor-neutral SEO/AEO adapter: read-only default; intent, SERP-sameness, info-gain & canonical-owner gates |
| 56 | `content-os-portable-starter/skills/content-internal-linking/SKILL.md` | `plan` mode (pre-draft) + `audit-repair` mode (final bytes, hash-bound receipt invalidated by later edits) |
| 57 | `content-os-portable-starter/skills/loops-creator/SKILL.md` | Formal closed-loop contract: exit condition, evaluator hard-fails, retry/concurrency budgets, stop reasons |
| 58 | `content-os-portable-starter/skills/rolling-cohort-optimization-loops/SKILL.md` | Rolling measure-diagnose-propose-decide cohorts; cron wakes controller but is not the loop; weak samples fail closed |

---

## 3. Agency-Grade Growth Systems Extracted (Verified Mechanics)

### 3.1 Content Velocity & Anti-Slop Quality Gates
- **Ideation-to-Calendar Engine (`content-eval/SKILL.md`):**
  - Ingests 7-day podcast transcripts, meeting notes, Gong call objections, and YouTube outliers (`>2x` channel average).
  - Generates 20–30 pillar-bound ideas (8–10 long-form, 8–10 Shorts, 5–7 articles) and deduplicates against the last 30 days.
  - Scores via a 7-expert panel (`references/panel.md`) with an **85+ pass bar**; routes passing items into a 4-week effort-vs-impact schedule and records failed ideas in an explicit kill list.
- **Self-Refreshing Hook Shelf (`hook-steal-engine/SKILL.md`, `strips.py`):**
  - Refreshes 2x/week across 3–6 watchlist creators (25 posts each) plus optional 100 user Instagram saves; promotes any saves author with `>=2` `STEAL`/`WATCH` hits onto the watchlist automatically.
  - Sends **1 Jev classification call per post** via Single Brain Gateway (`STEAL`/`WATCH`/`SKIP`), bounded by an eval gate that refuses stale/closed batches.
  - Extracts dense `0s/1s/2s/3s` + `20/40/60/80%` frame strips, computes author-median outlier multiples (`>=3x` outlier, `1.5–3x` above normal, `<0.7x` weak), groups pattern families (`>=3` creators outranks one-offs), and renders an interactive HTML shelf with star/kill/shoot verdict round-trips.
- **Recursive Pre-Publish Gate (`content-ops/SKILL.md`, `experts/humanizer.md`, `x-longform-post/SKILL.md`):**
  - Auto-assembles 7–10 experts from `experts/*.md`, always including `Brand Voice Match` and the **24-pattern AI Writing Detector** weighted **1.5x** (significance inflation `-10`, AI vocabulary clustering `-10`, formulaic "Challenges and Future" `-10`, superficial `-ing` `-8`, vague attributions `-8`, em-dash `>1/200w` `-5`, negative parallelisms `-5`).
  - Applies tenant rejection point-docks from `references/patterns.md` before expert scoring and loops up to **3 rounds** to reach **90/100**.
  - When scoring another skill's output, Step 6 emits a `Source Improvement Brief` to patch the upstream skill's prompt/rubric.

### 3.2 Omnichannel Repurposing & Video/UGC Factories
- **Podcast-to-Everything (`podcast-ops/podcast_pipeline.py`, 1,069L):**
  - Ingests RSS audio (Whisper API) or SRT/VTT transcripts and extracts **7 content atom types** (narrative arcs, quotes, controversial takes, data points, stories, frameworks, predictions).
  - Expands one episode into **15–20 derivatives** (3–5 short clips, 2–3 X threads, 1 LinkedIn article, 1 newsletter section, 3–5 quote cards, 1 SEO blog outline, 1 Shorts script).
  - Ranks via `Viral Score = 0.4*Novelty + 0.3*Controversy + 0.3*Utility` (`80+` priority, `60–79` standard, `<40` cut), enforces 30-day `>70%` semantic dedup (`content_history.json`), and emits a slotted weekly JSON calendar.
- **Quota-Free Video Portfolio (`video-content-engine/SKILL.md`, `leveling-up-content-engine/SKILL.md`):**
  - Builds separate **claim** and **rights** ledgers before editing; selects the least destructive mode (`Polish`, `Tighten`, `Re-architect`, `Rebuild`) rather than forcing a fixed clip quota.
  - Enforces exact transcript boundary audits (`scripts/audit_edit_boundaries.py`), manifest/hash checks (`scripts/validate_delivery.py`), and explicit `technical integrity != coherent edit` review gates plus 24h/72h/7d measurement plans.
- **Proven-Winner Trial Reel Distribution (`trial-reel-distribution/SKILL.md` + `shortform-production/scripts/metricool.py`):**
  - Reframes Instagram trial reels from creative testing to **proven-winner distribution**: take top ~30 feed winners from the last 90 days, keep the video unchanged, re-export to obtain a fresh file hash, write a new caption, and post ~5 trials/day via dry-run-default Metricool delivery.
  - Reads reach at 48–72h (empty analytics stay `pending`, never zero), graduates winners clearing `1,000` reach back to the main feed (respecting daily feed caps), pauses batches to analyze each bar-breaker, then raises the bar to `10,000` (anonymized worked example reports `~11x` reach per post vs 5 rounds of edit-variant testing).

### 3.3 SEO / AEO / GEO Briefs & Skyscraper Rebuilds
- **Keyword Attack & Decay Monitor (`seo-ops/content_attack_brief.py` 951L, `gsc_client.py` 250L, `trend_scout.py` 440L):**
  - Combines Ahrefs v3, GSC, Google Trends RSS, Hacker News, Reddit, and Brave X search; classifies BOFU/MOFU/TOFU intent and ranks `Priority = Impact (0–10) * Confidence (0–10)`.
  - Flags striking-distance queries (pos 4–20) and decaying pages (`>30%` traffic drop).
  - Mandates explicit readback windows: content refresh (`7/14/28/56d`), new content (`14/28/56/90d`), tech SEO (`daily x 7d + 28d`), and AEO/GEO (`weekly`).
- **Dual AEO + Ad-Gap Snapshot (`ai-visibility-and-ad-gap-snapshot/scripts/{run_snapshot,snapshot_core,crm_hook}.py`):**
  - Runs **5 buyer prompts × 2 engines** (OpenAI Responses web search + Perplexity Sonar = 10 calls), discovers the top 3 AI-recommended rivals dynamically, and compares live Meta/Google/LinkedIn ads (ScrapeCreators) with strict domain/advertiser matching (`unverified` on lookup failure, never estimated).
  - Exact verified formulas (`references/scoring-and-gates.md`):
    - `AIVisibilityGap = min(100, (Missing/Ok)*60 + max(0, (0.20 - OwnCitationShare)/0.20)*25 + (15 if TakeoverOrStaleExec else 0))`
    - `AdVolumeGap = min(100, (1 - ProspectSOV)*70 + min(30, CompetitorMultiple*15))`
    - `CombinedGapScore = round(0.5 * AIVisibilityGap + 0.5 * AdVolumeGap)`
  - Fail-closed `crm_hook.py` plus a `>=8/10` answer gate and concrete gap thresholds (`CombinedGapScore >= 50`, missing `2+` unbranded prompts, `<20%` own citations, or rival `>=2x` and `>=10` live ads) must pass before drafting a 4-line note.
- **Skyscraper at Scale (`page-gap-rebuild/SKILL.md`):**
  - Pulls top-5 organic + Google AI Overview/PAA + ChatGPT + Perplexity (`~$0.06/page`, hard stop at `$0.25/page`), builds an 8–10 row unbiased coverage matrix before reading the current draft, and closes `nobody covers` (0/8) → `thin` (1–2/8) → `stale` gaps with dated first-party evidence.
  - Guards regressions (retains earning first-party tables & internal links) and scores old vs new blindly with the **same judge** (Net-new 30, Unique input 25, Evidence precision 20, AI-answer closure 15, Hygiene 10; pass `>=75`, `>=15` net-new, 0 `UNVERIFIABLE` vetoes; internal 22-page test reported `~50 -> ~86`), writing only to CMS draft IDs with 390px mobile contact sheets.

### 3.4 Creative Testing, Thumbnails & Statistical Experimentation
- **Pre-Launch Simulated Evolution (`autoresearch/autoresearch.py`, 454L):**
  - Generates 10 variants/round per conversion element (LP, email, ad, form), batch-scores all 10 in **1 API call** across 5 personas (mid-market CMO, skeptical founder, CRO, senior copywriter, CEO), evolves top 3 up to 3 rounds, then cross-breeds 5 holistic combinations (ship gate `>=80`, strong `>=85`). Strictly pre-launch; never substitutes for live traffic.
- **Live Statistical Experimentation (`growth-engine/experiment-engine.py`, 493L):**
  - Runs A/B and batch tests (up to 10 variants) with adaptive sample floors (`HIGH_VOLUME_AGENTS=10/variant`, `LOW_VOLUME_AGENTS=30/variant`).
  - Computes **Mann-Whitney U** + **1,000-iteration 95% bootstrap CI** (`scipy` + `numpy`); auto-promotes winners to a living playbook only at `p < 0.05` AND `>=15%` lift (`p < 0.10` + `n >= 15` → `trending`; `lift <= -15%` at `p < 0.05` → `crash`).
- **Thumbnail QA & Studio Ledger (`packaging-youtube-thumbnails/scripts/{thumbnail_guard,thumbnail_learning}.py`):**
  - Enforces copy-off visual hierarchy (hero 2–3x subordinate area), bounding-box safe-zone validation, and outside-region pixel-diff guards for surgical edits.
  - Tracks 24h/72h/7d Studio readbacks in a locked JSONL ledger; requires `>=3` distinct 72h evidence videos before writing a durable channel lesson.

### 3.5 CRO, Visitor-to-Pipeline & Cold Outbound Systems
- **Headless-Free CRO & Survey Mining (`conversion-ops/{cro_audit,survey_lead_magnet}.py`):**
  - Scores URLs locally across 8 weighted HTML dimensions (`cta_visibility` 20%, `headline_clarity`/`social_proof`/`form_friction` 15% each, `trust_signals`/`mobile_responsiveness`/`page_speed_indicators` 10% each, `urgency` 5%) against 8 industry benchmarks; `survey_lead_magnet.py` clusters CSV pain points into ranked lead-magnet briefs.
- **Visitor-to-Pipeline & Outbound Ops (`sales-pipeline/` + `outbound-engine/` + `lead-dossier/`):**
  - `rb2b_webhook_ingest.py` → 5-layer `rb2b_suppression_pipeline.py` → `rb2b_instantly_router.py`, complemented by `deal_resurrector.py` (time-decay + POC expansion + champion tracking), `trigger_prospector.py`, and Postgres `icp_learning_analyzer.py`.
  - `outbound-engine` enforces warmup readiness (`score >= 80`, `>=14d`), capacity math (`accounts × 30–50/day × 22d`), 10-expert `90+` sequence scoring, and explicit human confirmation before activating or enrolling leads into active Instantly campaigns.

### 3.6 Executive Reporting, Closed-Loop Attribution & Fleet Governance
- **Attribution & Multi-Source BI (`revenue-intelligence/` + `closed-loop-analytics-upgrade/SKILL.md`):**
  - `gong_insight_pipeline.py` (705L) mines sales calls for objections, buying signals, and competitors to feed content topics and follow-ups.
  - `revenue_attribution.py` (797L) runs first-touch, last-touch, linear, and time-decay GA4+HubSpot content attribution + CPA; `client_report_generator.py` (1,011L) unifies GA4, HubSpot, Ahrefs, and Gong with anomaly detection.
  - `closed-loop-analytics-upgrade` standardizes readback verdicts (`promote / keep testing / rollback / unproven`) across X, YouTube, SEO/AEO, and Revenue, blocking promotion when volume is low, confounders dominate, or "only the author liked it."
- **Earned-Autonomy Fleet Governance (`reimagine-work/` + `software-factory/`):**
  - `reimagine-work` establishes a 4-rung escalation ladder (**Rung 1** deterministic hard-gate/tamper/cap code → **Rung 2a/2b** pinned second-opinion text/image models → **Rung 3** citation-backed owner judge `judge/judge.py` → **Rung 4** human).
  - Grants **earned autonomy per ask type** (`shadow` → `live-sampled` → `live` after `>=30` shadow cases with **0 misses**), enforces an automatic **1-miss demotion tripwire** back to `shadow`, caps human yes-lines at `<=2/lane/day`, and runs a weekly Elon-algorithm pass ranking delete vs double-down candidates by **cost per changed outcome**.
  - `software-factory` layers blast-radius scoring (`blast_score.py`), pinned-SHA merges capped at `2/day`, shadow tests, dated backups, and 24h all-or-nothing rollback watches (`postrelease_watch.py`).

---

## 4. Autopilot Cadence Mapping for Our Rust Platform (Recommendations)

| Cadence | Rust Autopilot Jobs (Source Skills) | Inputs / Triggers | Deterministic Gates & Human Escalation |
|---|---|---|---|
| **Daily** | **1. SEO & Tech Watch:** GSC striking-distance (pos 4–20) + 7d tech-SEO readbacks (`seo-ops`)<br>**2. Pacing & Deliverability:** Pipeline pacing + Instantly warmup check (`growth-engine`, `outbound-engine`)<br>**3. Trial Reel Dispatch:** 5 proven-winner re-exports/day + 48–72h reach readbacks (`trial-reel-distribution`, `shortform-production`)<br>**4. Experiment & Release Watch:** Experiment scoring tick (`growth-engine`) + 24h post-release watch & daily priority card (`software-factory`) | `tokio-cron` schedule backstop + GSC, GA4, Instantly, Metricool, YouTube Studio APIs | Hard-fail warmup `<80` or `<14d`; exit-code pacing alert; empty analytics remain `pending` (never `0`); external publishes/sends require standing cap or approval receipt; max `2` yes-lines/lane/day |
| **Weekly** | **1. AEO/SEO Attack & Visibility:** `content_attack_brief` + 10-prompt ChatGPT/Perplexity + ad-gap snapshot (`seo-ops`, `ai-visibility-and-ad-gap-snapshot`)<br>**2. Trend & Hook Shelf (2x/wk):** `trend_scout` + `hook-steal-engine` watchlist/saves classification & frame strips<br>**3. Editorial Slate & Reels:** `content-eval` (4-wk calendar, `85+`) + `monday-reel-ideas` + `yt-competitive-analysis`<br>**4. CRO & Call Intel:** `cro_audit` on top LPs + `gong_insight_pipeline --days 7` objection digest → content briefs<br>**5. Scorecard & Elon Loop:** `autogrowth-weekly-scorecard` + `reimagine-work` bottleneck & cost-per-outcome audit | Weekly cron (Mon 06:00 tenant TZ; Tue/Fri for 2x/wk scouts); shared Postgres/JSONL ledgers | `>=8/10` AI answer gate + fail-closed CRM exclusion; `85+` idea bar; `>=3x` outlier flag; AEO readbacks stamped with run date; Elon pass is propose-only; single batched yes-line for all ask types passing the 30-case shadow bar |
| **Monthly** *(+ Quarterly)* | **1. Executive BI & ROI:** Multi-touch `revenue_attribution` + `client_report_generator` + `finance-ops` CFO brief<br>**2. Skyscraper Consolidation:** Batch up to 10 decaying/high-impression pages via `page-gap-rebuild` + `content-internal-linking`<br>**3. Benchmark & Expansion:** Competitor CRO/SEO gap refresh (`conversion-ops`, `seo-ops`), `icp_learning_analyzer`, `client-expansion-audit`<br>**4. Quarterly Rollups:** Attribution funnel-gap audit, `team-deference-rigor-audit`, `ai-native-team-scoring`, `recruiting-boomerang` | Monthly 1st-business-day / quarterly cron + mature 28/30/56/90d readback windows | `$0.25/page` spend ceiling; blind same-judge rubric (`>=75`, `>=15` net-new, 0 `UNVERIFIABLE` vetoes); draft-only CMS writes; privacy isolation for people/client audits; inconclusive cohorts never update priors |
| **Triggered** *(Continuous Stream)* | **1. Visitor Intent → Outbound:** RB2B webhook → intent score → 5-layer suppression → campaign queue (`sales-pipeline`, `lead-dossier`)<br>**2. Asset Ingest → Omnichannel:** New podcast RSS / Drive video → `podcast-ops` + `video-content-engine` + `packaging-youtube-thumbnails`<br>**3. Pre-Launch Gate:** Draft LP/email/ad → `autoresearch` (`>=80`) → `content-ops` (`90+`, 1.5x humanizer) → `content-internal-linking` hash audit<br>**4. Reactive Safeguards:** Page drop `>30%` → queue `page-gap-rebuild`; trial reel clears bar → pause batch & graduate; survey CSV → `survey_lead_magnet`; **1 judge miss / watch breach** → auto-demote to `shadow` or restore backup | Webhooks (RB2B, CMS, ManyChat, RSS, Stripe), DB inserts, metric anomalies, error tripwires | Continuous-stream rule (`reimagine-work`): move items as soon as checks clear; deterministic Rung 1 runs before any LLM call; copy edits invalidate SHA-256 receipts; retries/continue never auto-approve sends |

---

## 5. Rust Platform Architecture Blueprint & Verified Gaps

### 5.1 Core Rust Domain Contracts to Adopt (Recommendations)
```rust
pub enum ContentState {
    Signal, Candidate, EvidenceReady, Draft, Review,
    ApprovedForDraftWrite, DraftWritten, ApprovedForPublish, Published, Readback, Learning,
}
pub enum Capability {
    PublicInventoryRead, PrivateSourceRead, RoadmapWrite, LocalDraftWrite,
    CmsDraftWrite, CmsPublish, DestructiveContentChange, OutboundEnroll, AdMutate,
}
pub enum AutonomyLevel { Shadow, LiveSampled, Live } // >=30 shadow, 0 misses -> promote; 1 miss -> Shadow
pub struct ApprovalReceipt {
    pub request_id: String, pub capability: Capability, pub artifact_sha256: [u8; 32],
    pub approver: String, pub expires_at_utc: i64, pub rollback_ref: Option<String>,
}
```
1. **Hash-Bound, Non-Cascading Capabilities:** Enforce `content-os-portable-starter/policies/approval-policy.template.md` in Rust types so `CmsDraftWrite` can never escalate to `CmsPublish`, and any byte mutation invalidates both `content-internal-linking` receipts and `ApprovalReceipt.artifact_sha256`.
2. **Native Deterministic Rung-1 Crates (Zero-LLM Fast Path):**
   - **Stats & Readbacks:** Port `experiment-engine.py` (Mann-Whitney U + 1,000-iter bootstrap CI + sample floors) and `readback.template.yaml` checkpoints (`24h/72h/7d`, `7/14/28/30/56/90d`) to eliminate Python/SciPy cold starts.
   - **CRO, Slop, Sanitizer & Visual QA:** Port `cro_audit.py` (8 weighted HTML heuristics via `scraper`), `experts/humanizer.md` (24 slop patterns + tenant `patterns.md` docks), `security/sanitizer.py` (Aho-Corasick/regex PII + secret redactor), and `thumbnail_guard.py` (safe-zone + outside-region pixel-diff via `image`).
   - **AEO + Ad-Gap Worker:** Port `snapshot_core.py`'s exact scoring math, advertiser matching, and fail-closed CRM suppression into an async `reqwest` pipeline with hard per-run cost ledgers (`$0.25/page` ceiling).
3. **Unified Connector Gateway & Shadow Judge Router:** Mirror Single Brain Gateway + `connector-capability-matrix.yaml` as a tenant-isolated Rust MCP/connector proxy (OAuth/device flow, `free` vs `paid` cost tags, rate-limit budgets), fronted by `reimagine-work`'s 4-rung escalation router and a single global kill-switch (`KILL`).

### 5.2 Verified Gaps & Operational Caveats in the Source Repo
- **No Multi-Tenant Runtime or Scheduler:** All state is local JSON/JSONL/Markdown (`./output/`, `./data/`, `~/.ai-marketing-skills/`); recurring execution depends on external cron or Single Brain Gateway's hosted workflows.
- **Uneven Code-vs-Prompt Maturity:** High-value playbooks (`page-gap-rebuild`, `trial-reel-distribution`, `monday-reel-ideas`, `closed-loop-analytics-upgrade`, `content-eval`) ship zero standalone scripts, and video/creative pipelines assume external FFmpeg, Whisper, imagegen, or hosted editors (`video-content-engine` notes its shared workspace is a spec, not deployed software).
- **Vendor Coupling & Silent Demo Fallbacks:** Local scripts hardcode specific vendors (Ahrefs v3, Instantly v2, HubSpot, Gong, Metricool, ScrapeCreators, Apollo, LeadMagic, Jev, Gemini Decision 2), and BI scripts (`revenue_attribution.py`, `client_report_generator.py`) include `_sample_*` fallback functions when credentials are absent — our Rust platform must **fail closed** (`unverified`/`blocked`) rather than emitting synthetic fixture numbers.
- **Packaging Discrepancies (Verified):** `skills/page-gap-rebuild` symlink is absent (52 symlinks vs 53 top-level skills), and `personal-strategic-signal-intelligence/SKILL.md` exceeds the 500-line format guideline (504 lines).
