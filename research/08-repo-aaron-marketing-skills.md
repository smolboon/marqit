# Audit Report: `aaron-marketing-skills`

- **Source Repository**: `https://github.com/aaron-he-zhu/aaron-marketing-skills`
- **Local Clone Audited**: `/tmp/gtm-sources/aaron-marketing-skills` (`HEAD` `b45a9cb`, 2026-12-27; bundle `v20.2.0`; Apache-2.0)
- **Verified Repo Footprint**: **961 files / 242,142 lines** total:
  - **120 skills** (`SKILL.md` across 7 disciplines × 16 skills + 8 protocol skills) and **8 slash commands** (`commands/*.md`)
  - **105 scripts** (`scripts/`, 67,534 lines, Python 3 stdlib + Bash, zero `pip` deps), including **28 CLI connectors** (+2 internal loaders) in `scripts/connectors/`
  - **274 reference/schema/wiki files** (`references/`, 83,494 lines, incl. 17 maintainer wiki files excluded from runtime assembly)
  - **69 test suites** (`tests/test_*`, 35,517 lines) and **120 per-skill eval files** (`evals/*/cases.md`, 606 `type: eval-case` entries + `evals/routing-retrieval/cases.json`)
  - **Registry badges on disk (`badges/*.json`)**: `skills.sh` 290.9k, `SkillHub` 285k, `ClawHub` 238.1k, `ClaudeSkills` 214.3k (auto-refreshed badge JSONs; treated as reported install counters, not active usage proof).
- **Evidence Boundary**: Sections 1–3 contain **verified facts** extracted directly from files in `/tmp/gtm-sources/aaron-marketing-skills`. Section 4 contains **engineering recommendations** for a Rust autopilot platform. Per `README.md` (L241), `v20.2.0` is **engineering-validated only**: CI, golden math, and simulated fixtures pass, while **real-project business outcomes remain unvalidated** (`Lite` remains the fresh-project default over `Governed`).

---

## 1. Architecture & Complete Asset Inventory (Verified Facts)

Rather than a loose prompt pack, `aaron-marketing-skills` is architected as a **Four-Layer Marketing Operating System** governed by a typed topology (`references/system-catalog.json`), shared execution contract (`references/skill-contract.md`), consumer-separated context assembly (`scripts/context-resolver.py`, `scripts/context-assembly.py`), and fail-closed Claude Code lifecycle hooks (`hooks/hooks.json`, `hooks/claude-hook.sh`).

### 1.1 Four-Layer System & Complete 120-Skill Catalog

Each of the 7 disciplines enforces an exact **4 phases × 4 skills = 16** symmetry (`scripts/check-architecture.py`), plus **8 protocol skills**. Skills marked `⛩` are the **8 auditor-class gates** permitted to emit typed gate verdicts.

| Layer | Discipline · Framework · Command | Phase → Exact Skill Directories (`<discipline>/<phase>/<skill>/SKILL.md`) | Local Refs |
|---|---|---|---|
| **L1 Strategy** | **Narrative** · TALE · `commands/narrative.md` | **trace**: `narrative-baseline-mapper`, `category-narrative-mapper`, `audience-belief-mapper`, `positioning-truth-tracer` · **architect**: `strategic-narrative-designer`, `message-system-architect`, `brand-language-codifier`, `story-bank-builder` · **land**: `narrative-cascade-planner`, `pitch-narrative-builder`, `narrative-enablement-kit`, `proof-point-packager` · **evaluate**: `⛩ narrative-quality-auditor`, `message-test-designer`, `narrative-resonance-monitor`, `narrative-drift-monitor` | 2 files (`stimulus-binding.md`, `auditor-runtime.md`) |
| **L2 Channel** | **SEO/GEO** · SITE + CORE-EEAT & CITE · `commands/seo-geo.md` | **survey**: `keyword-research`, `competitor-analysis`, `serp-analysis`, `content-gap-analysis` · **implement**: `content-writer`, `geo-content-optimizer`, `serp-markup-builder`, `page-play-builder` · **tune**: `⛩ content-quality-auditor`, `technical-seo-checker`, `on-page-seo-checker`, `site-structure-optimizer` · **evaluate**: `⛩ domain-authority-auditor`, `rank-tracker`, `performance-monitor`, `offsite-signal-analyzer` | **73 files** (playbooks, templates, rubrics, examples) |
| **L2 Channel** | **Organic Social** · ECHO · `commands/social.md` | **explore**: `channel-portfolio-planner`, `voice-dossier-builder`, `platform-norm-profiler`, `participation-warmup-planner` · **craft**: `social-calendar-builder`, `social-creative-builder`, `short-video-scripter`, `advocacy-program-designer` · **host**: `⛩ social-quality-auditor`, `engagement-inbox-manager`, `social-selling-planner`, `crisis-response-planner` · **observe**: `social-pulse-monitor`, `share-of-voice-tracker`, `dark-social-attributor`, `social-measurement-loop` | 2 files (`human-action-control.md`, `auditor-runtime.md`); **no auto-posting** |
| **L2 Channel** | **Email** · SEND · `commands/email.md` | **setup**: `deliverability-qa`, `list-segment-builder`, `list-growth-designer`, `list-hygiene-monitor` · **engage**: `email-creative-builder`, `subject-line-lab`, `email-render-builder`, `dynamic-content-personalizer` · **nurture**: `email-sequence-designer`, `newsletter-monetization-planner`, `preference-frequency-manager`, `reactivation-specialist` · **deliver**: `⛩ email-quality-auditor`, `send-experiment-designer`, `inbox-placement-monitor`, `cold-outbound-sequencer` | 10 files (render matrix, spam triggers, hygiene, send control) |
| **L2 Channel** | **Paid Ads** · ROAS · `commands/ad.md` | **research**: `campaign-architect`, `audience-segment-builder`, `search-term-miner`, `product-feed-optimizer` · **orchestrate**: `ad-creative-builder`, `ad-test-designer`, `bid-strategy-planner`, `landing-experience-checker` · **activate**: `⛩ ad-account-auditor`, `conversion-signal-qa`, `placement-exclusion-manager`, `conversion-value-mapper` · **scale**: `paid-measurement-loop`, `attribution-reconciler`, `budget-pacing-monitor`, `fatigue-frequency-manager` | 9 files (bid matrix, UTM/event spec, angle matrix, feed titles) |
| **L2 Channel** | **Influencer** · STAR · `commands/influencer.md` | **scout**: `audience-mapper`, `trend-spotter`, `influencer-discovery`, `fit-scorer` · **target**: `competitor-tracker`, `campaign-planner`, `brief-generator`, `budget-optimizer` · **activate**: `outreach-manager`, `⛩ creator-content-auditor`, `contract-helper`, `content-amplifier` · **report**: `landing-optimizer`, `performance-analyzer`, `roi-calculator`, `report-generator` | 25 files (templates, atom extraction, creator dossier, cold copy) |
| **L3 Orch.** | **Product Launch** · RAMP · `commands/launch.md` | **research**: `positioning-mapper`, `launch-tier-planner`, `launch-window-planner`, `early-access-designer` · **assemble**: `message-house-builder`, `launch-asset-packager`, `pricing-packaging-planner`, `sales-enablement-kit` · **mobilize**: `⛩ launch-readiness-auditor`, `launch-day-conductor`, `community-launch-runner`, `press-media-relations` · **prove**: `launch-monitor`, `launch-feedback-synthesizer`, `launch-retro-analyzer`, `momentum-planner` | 4 files (asset specs, channel matrix, action control, auditor) |
| **L4 Protocol** | **Shared Truth & Memory** · `commands/auto.md` | `protocol/entity-registry/SKILL.md`, `protocol/creator-registry/SKILL.md`, `protocol/offer-claims-registry/SKILL.md`, `protocol/consent-registry/SKILL.md`, `protocol/launch-registry/SKILL.md`, `protocol/channel-registry/SKILL.md`, `protocol/narrative-registry/SKILL.md`, `protocol/memory-management/SKILL.md` | 14 files (KG/Wikidata, claims ledger, GDPR purge, HOT/WARM/COLD) |

### 1.2 Detailed SEO/GEO Skill & Asset Map (`seo-geo/`)

| Phase | Exact `SKILL.md` Path | Bundled Connector Bindings | Key Standout Local Assets (`references/`) |
|---|---|---|---|
| **Survey** | `seo-geo/survey/keyword-research/SKILL.md` | `suggest.py`, `firecrawl.py`, `pageviews.py` | `keyword-intent-taxonomy.md`, `keyword-prioritization-framework.md`, `topic-cluster-templates.md` |
| **Survey** | `seo-geo/survey/competitor-analysis/SKILL.md` | `firecrawl.py` | `battlecard-template.md`, `positioning-frameworks.md`, `analysis-templates.md` |
| **Survey** | `seo-geo/survey/serp-analysis/SKILL.md` | `firecrawl.py`, `tavily.py` | `serp-feature-taxonomy.md`, `analysis-templates.md` |
| **Survey** | `seo-geo/survey/content-gap-analysis/SKILL.md` | `firecrawl.py`, `rss_monitor.py` | `gap-analysis-frameworks.md`, `analysis-templates.md` |
| **Implement** | `seo-geo/implement/content-writer/SKILL.md` | `indexpush.py` (gated `--live`) | `content-decay-signals.md`, `content-structure-templates.md`, `refresh-templates.md`, `title-formulas.md` |
| **Implement** | `seo-geo/implement/geo-content-optimizer/SKILL.md` | `tavily.py` (`--answer` probe) | `ai-overview-recovery.md`, `ai-citation-patterns.md`, `geo-optimization-techniques.md`, `medium-github-surfaces.md`, `quotable-content-examples.md` |
| **Implement** | `seo-geo/implement/serp-markup-builder/SKILL.md` | `schema_lint.py` | `schema-decision-tree.md`, `schema-templates.md`, `meta-tag-formulas.md`, `validation-guide.md` |
| **Implement** | `seo-geo/implement/page-play-builder/SKILL.md` | `indexpush.py` (batch ≤10k) | `programmatic.md`, `parasite.md`, `comparison.md`, `local.md` |
| **Tune** | `seo-geo/tune/content-quality-auditor/SKILL.md` | `scripts/rubric-score.py` | `auditor-runtime.md` (1,103L), `item-reference.md`, `recursive-refinement.md` |
| **Tune** | `seo-geo/tune/technical-seo-checker/SKILL.md` | `firecrawl.py`, `psi.py`, `robots.py`, `indexpush.py`, `ledger.py` | `llm-crawler-handling.md`, `pre-migration-playbook.md`, `ecommerce-platform-patterns.md`, `bulk-audit-playbook.md` |
| **Tune** | `seo-geo/tune/on-page-seo-checker/SKILL.md` | `onpage.py`, `firecrawl.py` | `scoring-rubric.md`, `bulk-audit-playbook.md`, `audit-templates.md` |
| **Tune** | `seo-geo/tune/site-structure-optimizer/SKILL.md` | `crawl.py`, `linkgraph.py` | `link-architecture-patterns.md`, `site-type-patterns.md`, `mermaid-templates.md` |
| **Evaluate** | `seo-geo/evaluate/domain-authority-auditor/SKILL.md` | `scripts/rubric-score.py` | `auditor-runtime.md` (637L), `example-report.md` |
| **Evaluate** | `seo-geo/evaluate/rank-tracker/SKILL.md` | `ledger.py` | `ranking-analysis-templates.md`, `tracking-setup-guide.md` |
| **Evaluate** | `seo-geo/evaluate/performance-monitor/SKILL.md` | `ledger.py` | `evidence-and-cycle-control.md`, `alert-threshold-guide.md`, `kpi-definitions.md` |
| **Evaluate** | `seo-geo/evaluate/offsite-signal-analyzer/SKILL.md` | `gdelt.py`, `tavily.py`, `ledger.py` | `link-quality-rubric.md`, `backlinks-analysis-templates.md`, `outreach-templates.md` |

### 1.3 Protocol Layer Registries, Commands & Memory Authority (`protocol/`, `commands/`, `memory/`)

The 7 canonical registries (`references/system-catalog.json`) separate append-only NDJSON event streams from rebuildable JSON projections and optional Markdown dossiers. Ordinary skills may only submit `operation: propose` (or deny-only consent `suppress`); only the owning registry principal may accept/transition canonical state.

| Registry Key | Owning Skill (`protocol/`) | Canonical Event Stream | Rebuildable Projection | Optional Human View |
|---|---|---|---|---|
| `entities` | `protocol/entity-registry/SKILL.md` | `memory/events/entities.ndjson` | `memory/projections/entities.json` | `memory/entities/` |
| `creators` | `protocol/creator-registry/SKILL.md` | `memory/events/creators.ndjson` | `memory/projections/creators.json` | `memory/creators/` |
| `claims` | `protocol/offer-claims-registry/SKILL.md` | `memory/events/claims.ndjson` | `memory/projections/claims.json` | `memory/claims/` |
| `consent` | `protocol/consent-registry/SKILL.md` | `memory/events/consent.ndjson` | `memory/projections/consent.json` | `memory/consent/` |
| `launches` | `protocol/launch-registry/SKILL.md` | `memory/events/launches.ndjson` | `memory/projections/launches.json` | `memory/launch-registry/` |
| `channels` | `protocol/channel-registry/SKILL.md` | `memory/events/channels.ndjson` | `memory/projections/channels.json` | `memory/channels/` |
| `narrative` | `protocol/narrative-registry/SKILL.md` | `memory/events/narrative.ndjson` | `memory/projections/narrative.json` | `memory/narrative-registry/` |

- **Working Memory (`protocol/memory-management/SKILL.md`, `memory/templates/*`)**: Enforces a strict **6-tier conflict authority order**: (1) live consent suppression replay → (2) accepted registry projection at named offset → (3) user-approved `memory/decisions.md` with provenance → (4) dated WARM artifacts (`memory/<discipline>/<skill>/`, archival candidate >90d) → (5) HOT index (`memory/hot-cache.md`, capped at 80 lines / 25 KB, demotion >30d) → (6) COLD archive (`memory/archive/YYYY-MM-DD-*`). `memory/session-checkpoint.md` is capped at 40 lines / 8 KB.
- **8 Slash Commands (`commands/*.md`)**: `auto.md` (universal router + `--deep`), `narrative.md` (`trace|architect|land|evaluate`), `seo-geo.md` (`survey|implement|tune|evaluate` + `--competitors|--map|--brief|--series|--refresh|--publish|--meta|--schema|--full|--tech|--visibility|--authority|--alert|--report|--remember`), `social.md`, `email.md`, `ad.md`, `influencer.md`, and `launch.md`.

### 1.4 Bundled Zero-Dependency Connectors (`scripts/connectors/`) & Core Runtimes (`scripts/`)

All 28 CLI helpers use Python 3 stdlib only, emit JSON to stdout, and share `scripts/connectors/_http.py` (727L: SSRF public-only enforcement, connect-time DNS IP pinning, redirect revalidation, bounded gzip/response sizes, capped `429`/`503` backoff, robots pre-flight) and `_loader.py` (28L, source-only sibling loader preventing `.pyc` residue).

| Category | Exact Script Paths (`scripts/connectors/*.py`) & Verified Capabilities |
|---|---|
| **SEO / Crawl / Schema (12)** | `crawl.py` (polite BFS), `onpage.py` (HTML tags/H1–H3/canonical/hreflang/OG/JSON-LD `@type`/words), `robots.py` (`*`/`$` longest-match + `--check-ai-bots`), `sitemap.py` (recursive index/`.xml.gz`/`llms.txt`, 25 MB & 200-fetch budgets), `linkgraph.py` (internal PageRank/orphans/click-depth), `schema_lint.py` (JSON-LD required/recommended + FAQ/HowTo deprecations), `psi.py` (Lighthouse + CrUX), `kg.py` (Wikidata `search`/`entity`/`sparql`/`reconcile`), `wayback.py` (CDX history), `openpagerank.py` (free-key domain rank), `suggest.py` (Google Autocomplete, flagged unofficial), `indexpush.py` (**mutation-class**, dry-run default, `--live` for IndexNow ≤10k/call + Baidu). |
| **AI Search / Email / Launch / Listening (14)** | `firecrawl.py` (keyless SERP/JS `scrape`/`map`/`crawl`; local `robots.txt` pre-flight refuses Disallow w/ exit 4 unless `--own-site`), `tavily.py` (keyless `search --answer` AI-citation probe + `extract`), `doh.py` (keyless Google/Cloudflare DoH `auth`: SPF/DMARC/BIMI/MX/DKIM selectors, facts-only), `resend.py` (**mutation-class**, dry-run default, `--live` + `Idempotency-Key` on `send`/`seed`/`batch`, `domains`, `suppress`, `broadcast-create`/`send`), `pageviews.py` (Wikimedia attention), `gdelt.py` (news mentions, ≥5s throttle), `youtube.py` (API v3 shortlist vetting + keyless `rss` 15-video feed), `hn.py` (Algolia + Firebase), `producthunt.py` (GraphQL v2, non-commercial ToS), `appstore.py` (iTunes Search + RSS charts), `bluesky.py` (keyless AppView; `search` needs app password), `fediverse.py` (Mastodon + Lemmy), `discourse.py` (forum health + time-to-first-response), `rss_monitor.py`. |
| **Measurement Spine (2)** | `ledger.py` (`memory/data` JSON snapshots + dotted-key `diff`/`trend`), `experiment.py` (`proportion` pooled z-test + Wilson CIs + separate practical-lift flag; `continuous` Mann-Whitney U + bootstrap CI; `samplesize` MDE — deliberately emits no winner verdict). |
| **Core Runtime Scripts (`scripts/`)** | `rubric-score.py` (804L), `registry-events.py` (2,088L), `run-events.py` (3,833L), `audit-loop.py` (1,668L), `workflow-graph.py` (1,571L), `workflow_loop.py` (2,486L), `validate-audit-artifact.py` (735L), `validate-control-artifact.py` (1,485L), `context-resolver.py` (1,913L), `context-assembly.py` (867L), `runtime-controller.py` (764L), `profile-resolver.py` (813L), `skill-dashboard.py` (1,324L, local HTML dashboard), `generate-bot-projections.py` (893L, 8-bot Hermes/Grok staff), `check-memory-private.py` (405L), `check-pii.py` (235L), `check-context-budget.py` (212L). |

---

## 2. Deep Dive: SEO, GEO/AEO, Content, Analytics & GTM Workflows

- **Keyword Research & Demand Qualification (`seo-geo/survey/keyword-research/SKILL.md`)**: Enforces an 8-phase flow (`[Phase 1/8]`–`[Phase 8/8]`): Scope → Discover → Variations → Classify → Score → GEO-Check → Cluster → Deliver. Computes `Opportunity = (Volume × Intent Value) / Difficulty` (Intent Value `1/1/2/3`), optional `Impact × Confidence` overlay, and BOFU/MOFU/TOFU tags. Enforces provenance discipline: `pageviews.py` attention proxies may rank relative interest but never substitute as search volume, and any `Unknown` decision-critical metric yields `NOT_SCORED`. Includes a **GSC striking-distance shortcut**: pull high `rowLimit` from Search Analytics API and client-side filter positions `5–20`.
- **Content Production & Decay Refresh (`seo-geo/implement/content-writer/SKILL.md`)**: Every draft/refresh reads `memory/projections/narrative.json` and `claims.json` first and outputs a mandatory L1 dependency tuple (`narrative_canon_id`, `narrative_canon_version`, `claims_projection_offset`, `dependency_status: verified | approved-fallback | blocked`). Refresh mode triggers on **>30% organic traffic drop vs trailing baseline** (28d vs prior 28d or YoY), applies deterministic republish-date rules (>50% new → new publish date; 20–50% → last-updated; <20% → keep original), binds `page_ref` + `content_sha256`, and gates `indexpush.py` behind an immutable index intent + live HTTP receipt (`evidence-and-cycle-control.md`).
- **GEO Optimization, AI Overview Recovery & Agent-Readable Stack (`seo-geo/implement/geo-content-optimizer/`)**:
  - Consults `memory/entities/<slug>.md` (`references/entity-geo-handoff-schema.md`; flags `DONE_WITH_CONCERNS` if missing or >90d stale), targets 14 CORE-EEAT GEO items (`C02, C04, C09, O02, O03, O05, O06, R01, R02, R04, R07, E01, Exp10, Ept08`), and runs `references/humanizer-slop.md`.
  - **`references/ai-overview-recovery.md`**: Triggered when ≥5 queries lose 20–60% CTR with flat/rising impressions: (1) GSC 28d-vs-28d filter (`CTR < -20%`, `impressions > -10%`) segmented into A (AIO cites you), **B (AIO omits you — HIGH)**, **C (AIO cites competitor — HIGH)**, D (intent shift); (2) 4-part check (answerability, freshness, E-E-A-T/KG, initial-HTML crawlability); (3) ≤30-word answer-first lead + 2–3 quotable stat chunks + 6–10 PAA FAQs (40–60 words) + matching schema; (4) T+7/T+14/T+28 recovery gates.
  - **`references/ai-citation-patterns.md` & `llm-crawler-handling.md`**: Re-verified 2026-07-30 matrix distinguishing **search-index crawlers** (`Googlebot`, `Bingbot`, `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`), **user fetchers** (`ChatGPT-User`, `Claude-User`, `Perplexity-User`), and **training opt-outs** (`GPTBot`, `ClaudeBot`, `CCBot`, `Google-Extended`). Flags the **Cloudflare edge-override gotcha** (WAF/Workers overriding origin `robots.txt`) and frames `references/llms-txt-okf.md` (`sitemap.xml` + `robots.txt` + `llms.txt` + `/pricing.md` + Google v0.1 `/okf/` bundle + JSON-LD) honestly as low-cost protocol registration and an internal-linking audit rather than a proven ranking signal.
- **Programmatic, Parasite, Comparison & Local SEO (`seo-geo/implement/page-play-builder/`)**: Mode router with isolated guardrails: **programmatic** (`references/programmatic.md`: 12 playbooks, 5-tier data defensibility from Tier 1 product-generated to Tier 5 scraped hard-check, **N-gram dedup flagging shared phrases in >30% of same-category pages** with 8–15 rotating semantic variants, selective `noindex`, and P0/P1/P2 homogenization remediation); **parasite** (site-reputation-abuse + ToS screen + `medium-github-surfaces.md`); **comparison** (single-source competitor JSON + honesty rule); **local** (canonical NAP + GBP).
- **Cross-Channel GTM Routing & Multi-Agent Staff (`commands/auto.md`, `references/workflow-graph.source.json`)**: `/aaron-marketing:auto` resolves cross-discipline word-sense collisions ("launch with creators" vs product launch vs email broadcast vs paid campaign; net-new social vs boost/repurpose vs launch-day PH/HN) using bounded progressive loading (max 3 shards from `references/auto-routing/`, visited-set loop guard, max 3 automatic handoffs). `workflow-graph.source.json` defines **378 edges across 10 SHA-256-pinned shards**, 120 node stopping policies, and a multi-lane `product-launch-execution` DAG. `scripts/generate-bot-projections.py` projects the 120 skills into an **8-bot AI Staff** (`aaron-chief` + 7 discipline specialists) for Hermes/Grok.

---

## 3. Unique Differentiators, Scoring Rubrics & Multi-Step Protocols

What separates `aaron-marketing-skills` from typical prompt repos is **offloading trust, arithmetic, state transitions, and context budgets from LLM prose into deterministic controllers**:

### 3.1 Eight Typed Advisory Frameworks — 320 Items (`references/framework-catalog.json`, `scripts/rubric-score.py`)

| Framework | Auditor Gate Skill | Items / Dims | Profiles | Qualified Veto Items |
|---|---|---:|---:|---|
| **CORE-EEAT** | `content-quality-auditor` | 80 / 8 (`C,O,R,E,Exp,Ept,A,T`) | 9 content types | `CORE-EEAT-C01`, `R10`, `T04` |
| **CITE** | `domain-authority-auditor` | 40 / 4 (`C,I,T,E`) | 7 domain types | `CITE-T03`, `T05`, `T09` |
| **STAR** | `creator-content-auditor` | 40 / 4 (`S,T,A,R`) | 4 campaign goals | `STAR-S2`, `S6`, `T1`, `T2`, `T3` |
| **ROAS** | `ad-account-auditor` | 20 / 4 (`R,O,A,S`) | 3 account goals | `ROAS-R1`, `R2`, `O1`, `O2`, `A1` |
| **SEND** | `email-quality-auditor` | 20 / 4 (`S,E,N,D`) | 4 program types | `SEND-S1`, `S2`, `N1`, `D1` |
| **RAMP** | `launch-readiness-auditor` | 40 / 4 (`R,A,M,P`) | 3 lifecycle reads | `RAMP-R1`, `A1`, `M1`, `P1` |
| **ECHO** | `social-quality-auditor` | 40 / 4 (`E,C,H,O`) | 4 asset/program modes | `ECHO-E1`, `C1`, `C2`, `H1`, `H2`, `O1` |
| **TALE** | `narrative-quality-auditor` | 40 / 4 (`T,A,L,E`) | 3 modes | `TALE-T1`, `A1`, `L1`, `E1` |

- **Exact Scoring Semantics (`references/scoring-semantics.md`)**: Item states are `pass` (10), `partial` (5), `fail` (0), `unknown` (missing evidence — **never coerced to fail or renormalized**), and `na` (conditional items only). Computes with exact fractions (`exact_fraction`), **floor-rounds once** at the final composite boundary, and requires **100% applicable coverage** to emit a comparable score (else `NOT_SCORED` + best/worst interval). Execution `status` (`DONE | DONE_WITH_CONCERNS | NEEDS_INPUT | BLOCKED`) is strictly orthogonal to `verdict` (`SHIP | FIX | BLOCK | UNDECIDED`): **1 verified veto → `FIX` + `min(raw, 59)` cap**; **2+ verified vetoes → `BLOCK` + final score omitted** (even when other items are `unknown`). Low-confidence `SHIP` forces a `confidence_caveat` headline.

### 3.2 Measurement, Quality, Governance & Context-Engineering Protocols
- **4-Layer GEO/SEO Latency & Counterfactual Model (`references/measurement-protocol.md`)**: Separates **L1 Crawler Access** (instant precondition: 200 raw HTML + bot UA + server logs), **L2 Citability** (minutes-scale **proxy** via explicit-URL live fetch — noting Perplexity-User/Claude `web_fetch` fetch live while ChatGPT/Claude `web_search` hit cached indexes, requiring N-run rate sampling), **L3 Surfacing** (days–weeks **GEO outcome** via unprompted query panel vs holdout control), and **L4 Rankings/Clicks** (weeks–months **SEO outcome** vs control). Pre-commits readback windows (refresh 7/14/28/56d, new content 14/28/56/90d, tech fix daily×7+28d, GEO weekly, influencer post+7/30d, paid post-learning+7/14d) and forbids claiming attribution without `delta-vs-control`.
- **18-Pattern Structural AI-Slop Rubric (`references/humanizer-slop.md`)**: Penalizes sentence-shape AI tells (−5 to −10 pts each, capped at 2× per pattern from 100: significance inflation, shallow `-ing` analysis, vague attribution, formulaic future-outlook endings, negative parallelism, copula avoidance, rule-of-three filler, em-dash-as-drama >1/200 words, cutoff disclaimers, collaborative artifacts). Bands: 90–100 clean, 70–89 quick fix, 50–69 rewrite, <50 full rewrite; soft penalty only, never a CORE-EEAT/STAR veto.
- **Capped 3-Round Recursive Refinement Loop (`recursive-refinement.md`)**: Ranks dimensions by **weighted contribution** (`dimension_score × profile_weight`), surgically edits top-3 weak dimensions only, and halts early on band met, plateau (0 gain), or any veto failure (terminal exit).
- **Event-Sourced Registries & Control Plane (`registry-event-protocol.md`, `audit-loop-protocol.md`, `workflow-loop-protocol.md`, `hooks/claude-hook.sh`)**:
  - **7 Truth Registries** (`memory/events/<registry>.ndjson` → `memory/projections/<registry>.json`): append-only SHA-256 hash chain, idempotency keys, optimistic `expected_revision` CAS, governed state graphs, and **HMAC-signed single-use host capabilities** (`owner-append`/`safety-append`). Consent `suppress` is **deny-only and fail-closed** across all profiles; `is-suppressed` replays the stream and errors closed on corruption.
  - **5 Closed Control Artifacts (`references/control-artifact.schema.json`)**: `evidence-observation`, `measurement-contract`, `action-intent`, `action-receipt`, and `cycle-retro`, linked via immutable `{ref, sha256, version}` locator-free bindings.
  - **Event-First Bounded Loops**: `audit-loop.py` (1–3 cycles, 128-step cap with reserved final terminal slot, 30–900s fenced leases, exponential backoff `1..32s`) and `workflow_loop.py` (run-scoped consumed-evidence ledger across ≤32 loops preventing receipt replay, monotonic server `recorded_at`, RS256 externally pinned trust-anchor approval with single-use nonces for `launch-readiness-auditor → launch-day-conductor`).
  - **Hook Runtime Enforcement (`hooks/claude-hook.sh`)**: Redacts prompt-injection lines in `SessionStart` hot-cache loads (80L/25KB cap, >30d staleness & >14d pending-proposal warnings), enforces `PreToolUse` memory-privacy/reserved-sink preflight, and blocks `PostToolUse`/`Stop` on fail-closed `validate-audit-artifact.py` failures.
  - **Consumer-Separated Context Assembly (`docs/context-engineering.md`)**: Splits controller, model, and tool contexts with explicit `### Runtime Reads`, documented as reducing root `CLAUDE.md` by **−53.2%** (30,776 B → 14,407 B), aggregate required ref bytes across 120 skills by **−70.0%** (2.81 MB → 842 KB), and worst `/auto` static assembly by **−42.2%** (83.4 KB → 48.2 KB).

---

## 4. Mapping to a Rust Autopilot Marketing + GTM + AEO/SEO + UGC Platform (Recommendations)

### 4.1 Recommended Rust Workspace Architecture

Port the repo's deterministic Python/Bash spine into a compiled Rust workspace where **Rust owns 100% of crawling, linting, exact scoring, event state, capabilities, and scheduling**, while LLMs are restricted to creative synthesis, classification, and evidence-cited qualitative grading:

| Rust Crate | Source Pattern in Repo | Concrete Rust Implementation & Deterministic Checks |
|---|---|---|
| `gtm-rubric` | `framework-catalog.json`, `rubric-score.py`, `golden-auditor-math.py` | Embed `framework-catalog.json` via `include_str!`; score with `num_rational::Ratio<i64>` or `rust_decimal` (floor-once); enforce type-level orthogonality (`ExecutionStatus` vs `GateVerdict`), qualified veto enums (`FrameworkVeto::CoreEeatT04`), 100% coverage intervals, and port `tests/fixtures/benchmark-boundary-cases.json` directly into `cargo test`. |
| `gtm-connectors` | `_http.py` + 28 helpers | Build an SSRF-safe `reqwest` client with `hickory-dns` connect-time IP pinning (reject private/loopback/link-local on every redirect), gzip/body size caps, and `governor` per-host rate limits. Implement native deterministic analyzers: HTML/tag parser (`scraper` ← `onpage.py`), JSON-LD validator (`schema_lint.py`), RFC `robots.txt` + AI-bot matrix (`robots.py`), recursive sitemap/`llms.txt`/OKF parser (`sitemap.py`), `petgraph` internal PageRank/orphan/click-depth solver (`linkgraph.py`), DoH SPF/DMARC/DKIM checker (`doh.py`), and `statrs` Wilson + Mann-Whitney + bootstrap engine (`experiment.py`). |
| `gtm-lint` | `humanizer-slop.md`, `programmatic.md`, `on-page-seo-checker` | Zero-LLM pre-publish quality gate: compiled `regex`/`aho-corasick` scorer for the 18 AI-slop patterns + em-dash density (>1/200 words) + banned phrases; rolling shingling/MinHash **N-gram dedup checker (>30% corpus phrase collision)** for pSEO batches; `[needs source]` claim-citation blocker; L1 narrative canon digest verifier. |
| `gtm-registry` | `registry-events.py`, `control-artifact.schema.json`, `memory-management` | Replace flat NDJSON full-replay (explicitly O(N) per append per `registry-event-protocol.md` L142) with Postgres/SQLite append-only `registry_events` + materialized `registry_projections` + `sha2` hash chains + Ed25519/KMS request-bound capability tokens. Enforce **fail-closed `is_suppressed()`** middleware before every email/outreach/UGC send. |
| `gtm-workflow` | `workflow-graph.source.json`, `workflow_loop.py`, `audit-loop.py` | Compile the 378-edge skill graph into a `tokio` DAG state machine with optimistic CAS, fenced lease generations, run-scoped consumed-evidence tables (preventing receipt reuse across retries), reserved terminal budget slots, and a `MutationGate` requiring both `GateVerdict::Ship` and a signed user approval token before any `MutationClass` side effect (`IndexNow`, `Resend`, CMS publish, ad spend). |
| `gtm-ledger` | `ledger.py`, `measurement-protocol.md`, `skill-dashboard.py` | Time-series snapshot table keyed by `(target_id, content_sha256, source, locale, device)` with automated control-group pairing and scheduled T+7/14/28/56/90d readback jobs emitting `delta_vs_control` and `cycle-retro` records to the live web dashboard. |

### 4.2 Core Rust Invariants to Encode at Compile Time

Translate the repo's highest-leverage governance rules into Rust types so illegal states (e.g., conflating execution failure with a business veto, renormalizing missing evidence, or shipping unapproved claims) cannot compile:

```rust
// 1. Orthogonal execution status vs gate verdict (references/scoring-semantics.md)
pub enum ExecutionStatus { Done, DoneWithConcerns, NeedsInput, Blocked }
pub enum GateVerdict { Ship, Fix { cap_applied: bool }, Block, Undecided }

// 2. Provenance-tagged item grading — Unknown never coerces to Fail
pub enum EvidenceLabel { Measured, UserProvided, Calculated, Estimated, Proxy }
pub enum ItemState {
    Observed { grade: Grade, label: EvidenceLabel, source_ref: String, observed_at: NaiveDate, confidence: Confidence },
    Unknown { gap_reason: String },
    NotApplicable { conditional_rule_id: String, reason: String }, // rejected if item is unconditional
}

// 3. Mandatory L1 Narrative + Claims binding on every generated asset (references/skill-contract.md)
pub struct NarrativeDependency {
    pub canon_id: Option<String>,
    pub canon_version: Option<u32>,
    pub claims_projection_offset: Option<u64>,
    pub status: DependencyStatus, // Verified | ApprovedFallback | Blocked
}

// 4. Fail-closed mutation gate: requires SHIP + fresh KMS/Ed25519 approval + consent replay
pub struct ApprovedMutation<T> {
    pub intent_sha256: [u8; 32],
    pub audit_verdict: GateVerdict,      // must be GateVerdict::Ship for gated edges
    pub approval_nonce: Uuid,            // single-use, consumed atomically in DB
    pub consent_checked_at: DateTime<Utc>,
    pub payload: T,
}
```

### 4.3 Four Concrete Spoonfed Autopilot Pipelines

1. **Autopilot SEO/GEO & pSEO Content Factory**:
   - *Discover*: Scheduled GSC striking-distance scan (pos 5–20) + `suggest` expansion + `firecrawl` top-10 SERP + `pageviews` trend → deterministic `(Volume × Intent) / Difficulty` + BOFU/MOFU/TOFU queue (`NOT_SCORED` if volume/KD absent).
   - *Produce*: Inject accepted `Narrative` + `Claims` + `Entity` projections (fail closed on unapproved claims) → draft (`content-writer`) or batch-render pSEO pages from Tier 1–2 product data (`page-play-builder`) + emit JSON-LD, `llms.txt`, and `/okf/` bundle.
   - *Gate & Refine*: Run `gtm-lint` (slop ≥90, N-gram collision ≤30%, `schema_lint`, `onpage`) → CORE-EEAT 80-item scorer → if `FIX` (no 2+ vetoes), auto-run **≤3-round weighted-weakest refinement loop** (`gtm-workflow`).
   - *Publish & Prove*: Present one-click approval card (mints Ed25519 `action-intent`) → CMS publish + `--live` `IndexNow` push → bind `content_sha256` + `action-receipt` → auto-schedule T+7/14/28/56d `gtm-ledger` readbacks vs unedited control URLs.
2. **AEO Citability & AI Overview Recovery Loop**:
   - *Detect*: Weekly L1 bot-access probe (`robots.py` AI-bot split + origin vs edge WAF diff + server bot logs) + GSC 28d-vs-28d CTR-drop detector (`CTR < -20%`, `impressions > -10%`).
   - *Patch & Probe*: Segment queries A/B/C/D → for B/C, draft ≤30-word answer-first lead, dated stat blocks, 6–10 PAA FAQs, and `kg` entity disambiguation → run N-sampled L2 `tavily --answer` / live-fetch probe (labeled **Proxy**).
   - *Track Outcome*: Execute weekly unprompted L3 query panel vs holdout URLs into `gtm-ledger` (`delta_vs_control`).
3. **Autonomous Technical SEO, Deliverability & Authority Hygiene Daemon**:
   - *Run*: Weekly `crawl` → `linkgraph` (orphans, click-depth, internal PageRank) + `sitemap` + `psi`/CrUX History + `doh` SPF/DMARC/DKIM + `wayback` competitor diffs + `openpagerank` → `ledger diff` → alert only on verified threshold breaches or CITE vetoes (`T03`/`T05`/`T09`).
4. **Cross-Channel GTM Launch & UGC/Creator Autopilot**:
   - *Coordinate*: Lock L1 TALE canon → fan out parallel `gtm-workflow` lanes: RAMP launch kit, STAR creator pipeline (`youtube` + partner CSV/MCP, per-creator SQS + FTC disclosure vetoes `STAR-T1`/`T2`), ECHO social copy queue (human-approved publishing), and SEND email campaigns (`doh` auth + fail-closed `is_suppressed` + idempotent Resend dry-run → `--live`).
   - *Release*: Gate launch-day execution on `launch-readiness-auditor` `SHIP` + signed human approval, then ingest `hn`, `producthunt`, `appstore`, `bluesky`, `fediverse`, `discourse`, and `gdelt` telemetry into `cycle-retro`.

### 4.4 Verified Gaps & What Not to Port Blindly
- **Advisory Rubrics Only**: All 8 frameworks carry `external_validity: advisory-until-outcome-calibrated` (`scoring-semantics.md`); never market scores as guaranteed ranking/citation/ROAS predictors until calibrated on real tenant outcome data.
- **Proposed-But-Unbuilt Connectors**: `measurement-protocol.md` (L223–225) lists `botlog.py`, `citations.py`, and `gsc.py` as *proposed* — our Rust platform must build first-class OAuth GSC/GA4/Bing/Postmaster clients, edge/server bot-log ingestion, and multi-engine AI citation runners.
- **Replace the Solo "Owner Ritual"**: The repo's manual shell-exported `AARON_REGISTRY_HOST_KEY` + `issue_host_capability` ritual (`registry-event-protocol.md` L117–125) breaks spoonfed SaaS UX; keep the cryptographic capability guarantee, but mint capabilities transparently via backend KMS/HSM when an authenticated user clicks Approve.
- **Fragile/Restricted Public Endpoints**: `suggest.py` is unofficial, `appstore.py` flags iTunes reviews RSS as "zombie", Reddit keyless `.json` returns 403 (as of 2026-07), `producthunt.py` free tokens forbid commercial use without approval, and `social` ships zero posting automation — commercial SaaS publishing must use official OAuth APIs with strict ToS and consent guards.
