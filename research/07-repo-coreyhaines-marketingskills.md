# Audit: `coreyhaines31/marketingskills` for `gtm-skills` Compilation

- **Repository:** `https://github.com/coreyhaines31/marketingskills` (audited locally at `/tmp/gtm-sources/marketingskills`)
- **Snapshot:** commit `52e78c7` (`2026-12-21`), release `v2.14.65`, **MIT License** (safe for commercial compilation & adaptation with attribution)
- **Verified Footprint:** **957 files** — **53 skills** (`skills/*/SKILL.md`), **305** recursive reference files (`skills/*/references/**`), **5** executable skill scripts, **63** skill assets (26 GTM detection recipes, 6 ad-platform send recipes, 26 JS conversion snippets, 1 interactive HTML creative review template), **71** zero-dependency Node CLIs (`tools/clis/*.js`), **153** tool integration guides (`tools/integrations/*.md`), **186** contract/asset tests (`tests/`), **502** skill-level eval assertions (`skills/*/evals/evals.json`), and **627** trigger-routing eval prompts (`evals/triggers/*.json`).

> **Fact vs. Recommendation Boundary:** Sections 1–3 report verified facts directly inspected in `/tmp/gtm-sources/marketingskills`. Autopilot tier classifications in Section 2 and the Rust `gtm-skills` architecture in Section 4 are engineering recommendations for our platform.

---

## 1. Repository Architecture & Quality-Engineering Patterns (Verified)

1. **Cross-Agent Skill Spec & Multi-Surface Packaging:** Every skill follows the Agent Skills spec (`SKILL.md` < 500 lines, YAML `name`, `description`, `metadata.version`), dual-manifested in `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, and `.codex-plugin/plugin.json`, plus release ZIP builders (`scripts/package_skills.py`) for Claude Web and Perplexity.
2. **Shared Context Bus (`product-marketing.md`):** **53/53** skills instruct the agent to read `.agents/product-marketing.md` first (51/53 retain legacy `.claude/product-marketing-context.md` fallback). Agencies isolate clients in `.agents/brands/<slug>/product-marketing.md`. Five visual/creative skills (`ad-creative`, `image`, `sales-enablement`, `social`, `video`) also ingest `.agents/brand.md` and `.agents/design.md` (cross-repo convention with `zstvns/design-skills`). `AGENTS.md` documents Claude Code's `` !`cat .agents/product-marketing.md` `` inline injection, keeping core `SKILL.md` files shell-free for portability.
3. **Empirically Tuned Routing Budget:** `scripts/check-versions.mjs` enforces `<= 500` chars per skill description and `<= 24,000` chars across the pack (currently **18,772 chars**, max **498** on `link-building`). `evals/triggers/README.md` documents why: Claude Code truncates listings around ~30k chars (at 42,105 chars, 26/53 skills became name-only). Rewriting descriptions to include *action + judgement questions + operative rules + scope boundaries* raised crowded (+90 other skills) judgement routing on `heldout3` from `58.5–62.3%` to `96.2–97.2%` and heldout `heldout4` to `89.6–92.5%` with **0 false triggers** across non-marketing prompts.
4. **CI Integrity & Prompt-Injection Security:** `scripts/check-versions.mjs` rejects orphan reference files not linked from `SKILL.md` or a sibling ref, mismatched `VERSIONS.md` tables, and unbumped `metadata.version`. `scripts/check-hidden-content.mjs` scans `skills/` and `tools/` for 10 supply-chain/injection vectors: HTML comments, markdown link-comments, >20 blank-line runs, invisible/bidi/tag Unicode, pipe-to-shell commands, exfil webhooks (`ngrok`, Discord/Slack hooks, `webhook.site`), secret-exfil patterns, NUL bytes, symlinks, and >100k-char lines.
5. **Tool Layer & Partner Governance:** `tools/REGISTRY.md` indexes 153 integrations (API/MCP/CLI/SDK matrix), 71 zero-dep Node CLIs supporting `--dry-run` with mocked contract tests, a Composio OAuth MCP bridge (`tools/composio/`), and 8 disclosed Verified Partners (`partners.json`, synced by `scripts/sync-partners.mjs`) governed by the "swap test" neutrality rule in `tools/PARTNERS.md`.

---

## 2. Complete Categorized Inventory of All 53 Skills

**Recommended Autopilot Tiers:**
- **Full-Auto:** Read-only audits, telemetry checks, competitive recon, scoring, or structured drafting with zero external side effects (maps to `marketing-loops` Tier 1).
- **One-Click:** Generates ready-to-ship copy, creatives, GTM JSON, sequences, or campaign changes staged in a review queue for 1-click user approval before send/publish/spend (Tier 2 with guardrails).
- **Guided:** Requires founder taste, strategic trade-offs, live human interviews, relationship outreach, or legal/pricing sign-off.

### A. Foundation, Strategy & Market Intelligence (9)
| Exact Relative Path | Purpose | Required Inputs | Key Outputs | Autopilot |
|---|---|---|---|---|
| `skills/product-marketing/SKILL.md` (v2.4.0) | Build/version shared Brand DNA & Learnings ledger | Repo/URL scrape or founder Q&A, VOC quotes | Versioned `.agents/product-marketing.md` + Changelog | **One-Click** (auto-draft from URL/repo, user confirms) |
| `skills/customer-research/SKILL.md` (v2.0.9) | Synthesize interviews, surveys, Reddit & review VOC | Transcripts, reviews, tickets, Reddit threads | JTBD, verbatim language bank, personas, next Qs | **Full-Auto** (scraping/mining); **Guided** (interviews) |
| `skills/competitor-profiling/SKILL.md` (v2.1.9) | Dated competitor dossiers separating facts vs inference | Competitor URLs, G2/Trustpilot, SEO/pricing tools | Structured dated profile + raw evidence log | **Full-Auto** |
| `skills/reverse-engineer-marketing/SKILL.md` (v1.2.2) | Historical growth teardown mapped to traffic spikes | Target domain, Wayback/SEO/ads/jobs (`teardown.mjs`) | 8-stage timeline playbook + routed plays | **Full-Auto** |
| `skills/marketing-plan/SKILL.md` (v1.2.8) | Full AARRR GTM plan, budget, team & market sizing | Stage, budget, team, goals, funnel baseline | Prioritized AARRR roadmap, budget & KPI model | **Guided** |
| `skills/marketing-ideas/SKILL.md` (v2.0.5) | Select growth tactics from 139-idea SaaS library | Stage, budget, time, audience, past attempts | Ranked shortlist of tailored tactics + execution next steps | **Full-Auto** |
| `skills/marketing-council/SKILL.md` (v1.0.3) | Simulated board (Godin, Ogilvy, Dunford, Sharp, etc.) | Strategic decision prompt + product context | Multi-advisor critiques, disagreements, synthesis | **Full-Auto** |
| `skills/marketing-psychology/SKILL.md` (v2.0.3) | Apply behavioral biases & ethical persuasion models | Funnel/pricing/copy problem & buyer context | Mapped mental models + ethical copy/UX applications | **Full-Auto** |
| `skills/marketing-loops/SKILL.md` (v1.9.1) | Design recurring scheduled agent workflows (61 loops) | Goal, cadence, connected tools, caps/allowlists | 9-part loop spec, state schema, SEO/Outbound operators | **One-Click** (config); **Full-Auto** (Tier-1 runs) |

### B. SEO, AEO & Discovery (8)
| Exact Relative Path | Purpose | Required Inputs | Key Outputs | Autopilot |
|---|---|---|---|---|
| `skills/seo-audit/SKILL.md` (v2.3.1) | Technical, on-page, CWV, intl & local SEO diagnosis | URL/sitemap, GSC, rendered DOM / crawler export | Priority-ranked audit (Crawl→Tech→On-page→Content→Links) | **Full-Auto** |
| `skills/ai-seo/SKILL.md` (v2.14.2) | AEO/GEO citation visibility & agent-readable sites | Target queries, URL, `check-ai-crawlers.mjs` probe | Visibility matrix, extractable blocks, `/pricing.md`, `llms.txt` | **Full-Auto** (audit); **One-Click** (publish files) |
| `skills/programmatic-seo/SKILL.md` (v2.1.3) | Scaled template+data SEO pages across 12 playbooks | Keyword pattern, proprietary/structured dataset, CMS | pSEO strategy, hub-and-spoke template, indexation plan | **One-Click** |
| `skills/schema/SKILL.md` (v2.0.5) | Generate/validate JSON-LD per current rich-result rules | Page type, visible facts, rendered HTML check | Validated JSON-LD block + eligibility & test steps | **One-Click** |
| `skills/site-architecture/SKILL.md` (v2.1.3) | Information architecture, nav, URLs & internal linking | Site type, page inventory, SEO/business goals | Mermaid visual sitemap, URL patterns, nav & link plan | **Guided** |
| `skills/content-strategy/SKILL.md` (v2.1.9) | Topic clusters, buyer-stage keywords & 60/30/10 plan | Product context, ICP, search gaps, team bandwidth | Pillar/cluster map, prioritized editorial roadmap | **One-Click** |
| `skills/competitors/SKILL.md` (v2.3.4) | Public "X vs Y" & "X alternative" comparison pages | Verified competitor profile, honest differentiators | Fair, structured comparison/alternative page copy + SEO | **One-Click** |
| `skills/link-building/SKILL.md` (v1.1.0) | Earned backlinks & third-party mentions for SEO/AEO | Domain DR, link gap/unlinked mentions, risk tolerance | Prospect targets, outreach angles, risk-disclosed plan | **Guided** |

### C. Conversion Optimization & Activation (5)
| Exact Relative Path | Purpose | Required Inputs | Key Outputs | Autopilot |
|---|---|---|---|---|
| `skills/cro/SKILL.md` (v2.2.1) | Optimize landing/pricing pages & lead forms | URL/HTML, traffic source, CVR, `screen-counts.mjs` | Quick wins, high-impact fixes, test ideas, copy alts | **Full-Auto** (audit); **One-Click** (PR/patch) |
| `skills/signup/SKILL.md` (v2.0.4) | Reduce pre-account registration & trial-start friction | Current signup steps, fields, SSO, drop-off stats | Field audit, single vs multi-step redesign, copy fixes | **One-Click** |
| `skills/onboarding/SKILL.md` (v2.0.8) | Accelerate activation via MPTV, checklists & empty states | Activation event/cohort data, post-signup UX | First-run flow, 3–7 item checklist, empty states, triggers | **Guided** |
| `skills/popups/SKILL.md` (v2.0.4) | Design exit-intent, scroll/time modals & sticky bars | Page type, offer, frequency caps, mobile constraints | Trigger rules, modal copy/layout, compliance checklist | **One-Click** |
| `skills/paywalls/SKILL.md` (v2.1.5) | In-app upgrade gates, limit-reached & mobile paywalls | Free/paid gates, aha moment, pricing tiers | Trigger map, upgrade screen copy, experiment backlog | **Guided** |

### D. Copywriting, Creative & Multi-Channel Content (8)
| Exact Relative Path | Purpose | Required Inputs | Key Outputs | Autopilot |
|---|---|---|---|---|
| `skills/copywriting/SKILL.md` (v2.4.1) | Draft homepage, landing, pricing, feature & about copy | Brand DNA, page goal, traffic source, verified proof | Structured page copy, annotations, 2–3 alts, meta tags | **One-Click** |
| `skills/copy-editing/SKILL.md` (v2.2.5) | Seven-Sweep editing, Expert Panel & AI-tell removal | Existing draft, mode (A/B/C), proof sources | Cleaned copy, sweep findings, `[NEED:...]` proof flags | **Full-Auto** (QA); **One-Click** (apply edits) |
| `skills/emails/SKILL.md` (v2.2.4) | Lifecycle sequences (welcome, nurture, win-back, price) | Trigger, segment, Brand DNA, exit conditions | Sequence overview + per-email subject/preview/body/CTA | **One-Click** |
| `skills/sms/SKILL.md` (v1.1.5) | SMS/MMS/WhatsApp flows with TCPA/10DLC/GDPR gates | Business type, opt-in posture, region, goal | Compliance gate check + short-form message sequences | **One-Click** (compliance-gated) |
| `skills/social/SKILL.md` (v2.7.1) | Organic posts, threads, carousels, ship-posts, listening | Brand voice, pillars, commits/blog inputs, platforms | Platform-native posts, repurposing tree, calendar | **One-Click** |
| `skills/image/SKILL.md` (v2.1.0) | Marketing visuals (heroes, OG, mockups, banners) | `.agents/brand.md`, placement specs, goal | Production route choice + structured image prompts | **One-Click** |
| `skills/video/SKILL.md` (v2.4.9) | Demos, AI video (Veo/Sora), avatars, Remotion/Hyperframes | Goal, brand tokens, repo/script, budget | Approach pick + shot list / Remotion or AI prompt spec | **One-Click** |
| `skills/ad-creative/SKILL.md` (v2.13.7) | Grounded static/video/UGC ad batches & HTML review UI | `inputs/` corpus (winners/reviews/comments), platform | Spec-checked copy/CSV, `outputs/` batch, review HTML | **One-Click** |

### E. Paid Media, Distribution & Partnerships (9)
| Exact Relative Path | Purpose | Required Inputs | Key Outputs | Autopilot |
|---|---|---|---|---|
| `skills/ads/SKILL.md` (v2.8.3) | Paid ads strategy, RSAs, Andromeda Meta & live checks | Paid Ads DNA (target/floor), exports, search terms | `HOLD/FIX/TEST/INVESTIGATE` readout, RSAs, bid/budget plan | **Full-Auto** (checks); **One-Click** (changes) |
| `skills/aso/SKILL.md` (v2.1.2) | Audit & optimize App Store and Google Play listings | App URL/metadata, keywords, screenshots, competitors | Scored ASO audit + title/subtitle/keyword/visual fixes | **Full-Auto** (audit); **One-Click** (copy) |
| `skills/launch/SKILL.md` (v2.3.0) | ORB launch plan, SLC gate, 5 phases, PH & PR-changelog | Product/feature diff, audience size, timeline | Readiness verdict, phased calendar, PH kit, release notes | **One-Click** (changelog/assets); **Guided** (PH) |
| `skills/directory-submissions/SKILL.md` (v2.2.3) | SaaS, AI, MCP & review directory submission kits | Brand DNA, screenshots, logos, pricing | Listing kit, positioning variants, tracker CSV | **One-Click** |
| `skills/influencer-marketing/SKILL.md` (v1.4.4) | Creator/UGC/newsletter/podcast vetting, briefs & FTC | Budget, ICP, channel, usage-rights needs | Vetting rubric, creator brief, comp structure, disclosure | **Guided** |
| `skills/public-relations/SKILL.md` (v1.3.2) | Media pitches, press releases, newsjacking, crisis | News angle, spokespeople, press assets | Pitch/release drafts, media kit, crisis statements | **Guided** (always human-gated) |
| `skills/events/SKILL.md` (v1.0.6) | Webinars, conferences, booths, speaking & ROI math | Budget, ICP, event options, sales capacity | Event portfolio score, webinar funnel, follow-up plan | **Guided** |
| `skills/co-marketing/SKILL.md` (v2.0.7) | Partner vetting, joint campaigns & lead-split deals | Target audience, assets, partner shortlist | Partner fit scorecard, outreach, joint campaign brief | **Guided** |
| `skills/community-marketing/SKILL.md` (v2.0.5) | Slack/Discord/forum design & member engagement loops | Business model, audience behavior, mod capacity | Community model, platform pick, launch & health metrics | **Guided** |

### F. Growth Loops, Retention & Monetization (6)
| Exact Relative Path | Purpose | Required Inputs | Key Outputs | Autopilot |
|---|---|---|---|---|
| `skills/pricing/SKILL.md` (v2.1.8) | Value metrics, tiers, increases & AI-readable teardown | Market, current pricing, ARPU/churn, pricing URL | Tier/metric design, rollout plan, 10-axis teardown | **Full-Auto** (teardown); **Guided** (price changes) |
| `skills/offers/SKILL.md` (v1.0.6) | Value equation, bonus stacking, guarantees, urgency | Core service/B2B offer, buyer objections, margins | Restructured offer stack, guarantee & risk reversal | **Guided** |
| `skills/churn-prevention/SKILL.md` (v2.0.9) | Cancel flows, exit surveys, save offers & dunning | Churn reasons, billing stack (Stripe/Paddle), plans | Branched cancel flow, save-offer matrix, dunning cadence | **One-Click** |
| `skills/referrals/SKILL.md` (v2.2.8) | Viral loops, refer-a-friend, affiliates & review engines | LTV/CAC, product sharing moments, billing tool | Incentive structure, commission model, review workflow | **One-Click** |
| `skills/free-tools/SKILL.md` (v2.0.6) | Plan SEO/lead-gen calculators, graders & generators | ICP pain points, keyword demand, dev budget | Scored tool concepts, MVP spec, lead-capture flow | **One-Click** (buildable by coding agent) |
| `skills/lead-magnets/SKILL.md` (v2.1.5) | Gated templates, checklists & content-to-skill packs | Audience pain, funnel stage, existing IP/content | Format choice, gating rules, deliverable outline | **One-Click** |

### G. Outbound, Sales & RevOps (4)
| Exact Relative Path | Purpose | Required Inputs | Key Outputs | Autopilot |
|---|---|---|---|---|
| `skills/prospecting/SKILL.md` (v1.10.0) | Signal-based ICP sourcing, enrichment & compliance | ICP, buying signals, regions, enrichment APIs | Qualified/verified prospect list + signal citations | **One-Click** (compliance-gated) |
| `skills/cold-email/SKILL.md` (v2.4.0) | B2B outbound sequences, deliverability & reply triage | Verified leads + signal URL, Brand DNA, calendar | 2–3 step spintax sequences, 4-slot ledger, reply drafts | **One-Click** (send/reply gated) |
| `skills/sales-enablement/SKILL.md` (v2.4.5) | Pitch decks, one-pagers, battle cards, call/demo scripts | Brand DNA, competitor dossiers, win-loss notes | Deck outline, objection library, battle cards, scripts | **One-Click** |
| `skills/revops/SKILL.md` (v2.3.0) | Lifecycle stages (MQL/SQL), scoring, routing & CRM | CRM schema, sales capacity, conversion rates | Lifecycle defs, scoring model, SLA routing & automations | **Guided** |

### H. Analytics, Tracking & Experimentation (4)
| Exact Relative Path | Purpose | Required Inputs | Key Outputs | Autopilot |
|---|---|---|---|---|
| `skills/analytics/SKILL.md` (v2.3.2) | Event tracking plans, GA4/GTM, UTMs & matched-window RPV | Business goals, stack, raw cohort/campaign tables | Object-action tracking plan, UTM sheet, reconciled RPV | **Full-Auto** (audit/math); **One-Click** (plan) |
| `skills/conversion-tracking/SKILL.md` (v1.1.0) | Pixels, CAPI, Enhanced Conv & GTM recipe compilation | Site URL, form/ecom tool, ad IDs, consent setup | Merged GTM JSON (`build_recipe.py`), snippets, audit | **One-Click** (verify-before-done) |
| `skills/attribution/SKILL.md` (v1.2.1) | Reconcile channel credit, MMM, holdouts & dark social | Multi-platform revenue/spend, sales cycle length | Model comparison, confidence gaps, incrementality plan | **Full-Auto** (analysis) |
| `skills/ab-testing/SKILL.md` (v2.0.9) | Hypothesis design, power/sample size & experiment readout | Baseline CVR, traffic, MDE, variant metrics | Pre-committed test spec, sample size, stop/ship verdict | **Full-Auto** (sizing/readout) |

---

## 3. Strongest Marketing Frameworks, Checklists & Decision Rubrics (Verified)

1. **Brand DNA with Enforcement & Compounding Memory (`skills/product-marketing/SKILL.md`):**
   - 15 structured sections including **JTBD Four Forces** (Push, Pull, Habit, Anxiety), Direct/Secondary/Indirect competitors, Paid Ads guardrails (target CPA/ROAS, hard floor, allowed vs. prohibited agent actions), append-only **Changelog**, and an evidence-gated **Learnings** table (`Date | Learning | Evidence (n, duration) | Applies to | Status: active/watch/retired`, capped at ~20 active rows).
   - **Brand Values Cost Test:** Every value requires a *"What it costs us"* line plus an enforcement citation (code, published doc, or refused feature); any value with no cost is rejected as a slogan.
2. **Copywriting Diagnosis, Claims Substantiation & Anti-AI-Tell Gate (`skills/copywriting/SKILL.md`, `skills/copy-editing/SKILL.md`):**
   - **3-Mode Triage:** Mode A (blank/slop → build from facts), Mode B (real voice → preserve vocabulary/angle, fix structure), Mode C (point edit → touch only asked line; skips Seven Sweeps).
   - **Decompose-and-Lock + Three-Question Gate:** Every line is tested for (1) *Can the reader picture it?*, (2) *Is it falsifiable?*, (3) *Swap test — could a competitor write it unchanged?* Unsupported claims are declined with an **unlock path** (`[NEED: verified source]`) and guarded against 4 smuggling bugs (dropped conditions, implications stated as facts, softened proxies, unverified credentials).
   - **6 Hard-Banned AI Tells:** Contrast reveals (`"It's not X, it's Y"`), negation lists (`"No X, no Y, no Z"`), trailing comma pile-ons, self-answered questions/colon reveals (`"The result? 3x"`), stock openers, and em dashes in short copy.
   - **Seven Sweeps + Expert Panel Gate:** Sequential passes (Clarity → Voice/Tone → So What → Prove It → Specificity → Heightened Emotion → Zero Risk) with regression checks back to Sweep 1, followed by 3–5 persona scoring (iterate until every persona `>= 7/10` and mean `>= 8/10`).
3. **AEO / AI Search Visibility & Agent Readiness (`skills/ai-seo/SKILL.md`, `skills/pricing/SKILL.md`):**
   - **Three Pillars (Structure, Authority, Presence)** + **Citations ≠ Recommendations** ladder (`retrieved → cited → mentioned → recommended`), noting emerging brands' self-promotional listicles often get cited in answers recommending rivals.
   - **Princeton GEO Ranking:** Quotations (`+41%`), Statistics (`+31%`), Fluency (`+28%`), Source citations (`+27%`) vs. Keyword stuffing (`-8%`).
   - **Crawler Separation (`scripts/check-ai-crawlers.mjs`):** Audits 14 tokens split across 4 orthogonal classes—Search Discovery (`OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`, `meta-webindexer`, `Googlebot`, `Bingbot`), User Retrieval (`ChatGPT-User`, `Claude-User`, `Perplexity-User`, `meta-externalfetcher`), Training (`GPTBot`, `ClaudeBot`, `meta-externalagent`), and Product Control (`Google-Extended`)—using RFC 9309 status semantics + WAF/CDN probing.
   - **Agentic Buyer Surface:** Public `/pricing.md`, `/llms.txt`, proof-as-text (never images/JS-only), and the dual-axis Pricing Page Teardown (Human UX + AI-agent "paste test").
4. **Launch, Outbound & Paid Media Execution Rubrics (`skills/launch/SKILL.md`, `skills/cold-email/SKILL.md`, `skills/ads/SKILL.md`, `skills/ad-creative/SKILL.md`):**
   - **Launch:** **ORB Framework** (Owned / Rented / Borrowed — all channels funnel into Owned), **SLC Gate** (Simple, Lovable, Complete — blocks Stealth Mode and "Just One More Feature"), 5-phase rollout (Internal → Alpha → Beta → Early Access → Full), and PR-diff-to-changelog automation.
   - **Cold Outbound:** 35–50 word target (75w hard cap), **AI-summary-first** (subject + first 20 words must read like a colleague note), **3-word verbatim signal rule** with source URL, 2–3 step default, secondary warmed domains + `<2%` bounce + open/click tracking off + cross-channel stop-on-reply, and **4-slot standard experiment matrix** (`V1` control, `V2` signal + DFY sample, `V3` proof + call ask, `V4` 1/2/3 numbered menu) with keep/extend/kill rules (`2+` positives or `1` call per ~80 leads).
   - **Paid Media & Creative:** 6-step weekly operating check (`spend → traffic → conversions → creative → landing page → tracking`) resolving to exactly one verdict (`HOLD`, `FIX`, `TEST`, `INVESTIGATE`); split **brand vs. non-brand**; label unavailable inputs **`MISSING`** (never estimate); **Grounded Inputs** corpus (`winning-ads/`, `reviews/`, `comments/`) refusing ungrounded generation; S→F Meta format taxonomy; falsifiable test hypotheses; and a self-contained HTML Creative Review Page (`assets/creative-review-template.html`).
5. **Measurement Rigor & Autopilot Loop Safety (`skills/analytics/SKILL.md`, `skills/conversion-tracking/SKILL.md`, `skills/ab-testing/SKILL.md`, `skills/marketing-loops/SKILL.md`):**
   - **Compute-Don't-Eyeball + Matched Closed Windows:** Never divide full-period spend by partial-period conversions; exclude immature cohorts from denominators; tag every claim **Observed / Reported / Inferred**; pair CVR with matched-cohort **RPV**.
   - **Conversion Tracking:** Fire only on confirmed success (never submit click); verify arrival separately from tag fire; compile mergeable GTM JSON via `scripts/build_recipe.py` with consent-mode checks (`ad_storage`/`analytics_storage`).
   - **9-Part Marketing Loop + Two-Tier Action Model (`references/loop-guardrails.md`):** Splits **Check cadence** from **Acts when**, mandates state/idempotency/cooldowns, stop/bail-out conditions, kill switch, zero PII in logs, hard spend/send caps, and Tier-1 (autonomous read/analyze/draft/stage) vs. Tier-2 (human-gated spend/send/publish/delete).

---

## 4. Compiling into Typed Rust Skill Definitions (`gtm-skills`)

To turn these 53 markdown playbooks into a deterministic, spoonfed Rust platform, compile upstream markdown + YAML at build time (`build.rs`) into a strongly typed `gtm-skills` crate rather than relying on an LLM to remember rules or read local `.agents/` files.

### 4.1 Core Rust Schema & Brand DNA Auto-Injection

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum AutopilotTier { FullAuto, OneClick, Guided }

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ActionTier { Tier1ReadDraftStage, Tier2SpendSendPublish }

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrandDna {
    pub workspace_id: String,
    pub version: u32,                      // Maps to .agents/product-marketing.md version
    pub overview: ProductOverview,         // One-liner, category, model, pricing URL
    pub icp: AudienceAndPersonas,          // Segments, JTBD, B2B buying committee
    pub switching: FourForces,             // Push, Pull, Habit, Anxiety
    pub competitors: Vec<CompetitorEntry>, // Direct / Secondary / Indirect
    pub voice: BrandVoice,                 // Attributes, context tones, owned/banned words
    pub values: Vec<EnforcedValue>,        // Phrase + cost_to_us + enforcement_ref
    pub proof_vault: Vec<VerifiedProof>,   // ONLY approved stats, quotes, logos w/ source_url
    pub visual_tokens: Option<DesignDna>,  // Maps to .agents/brand.md + design.md
    pub paid_ads: Option<PaidAdsPolicy>,   // Target CPA/ROAS, hard floor, allowlist, caps
    pub learnings: Vec<LearningEntry>,     // Active/Watch/Retired tested lessons (<=20 active)
}

pub struct CompiledSkill {
    pub id: &'static str,                  // e.g. "ai-seo", validated regex ^[a-z0-9-]+$
    pub version: &'static str,             // semver synced with upstream
    pub routing_desc: &'static str,        // <=500 chars; build.rs enforces total <=24,000
    pub autopilot: AutopilotTier,
    pub required_dna: &'static [DnaSlot],  // Auto-injected; missing slots prompt spoonfed wizard
    pub references: &'static [(&'static str, &'static str)], // Lazy-loaded via ReferenceRoute
    pub pre_checks: &'static [PreCheckId], // Deterministic gates run BEFORE LLM call
    pub post_checks: &'static [PostCheckId], // Deterministic linters run AFTER LLM call
    pub tool_caps: &'static [ToolCap],     // ReadOnly vs GatedWrite (forces Tier2 approval)
}
```

### 4.2 Build-Time Compiler (`gtm-skills/build.rs`) & Security Pipeline
1. **Static Ingestion & Validation:** Parse `skills/*/SKILL.md` frontmatter, reference links, and `evals/evals.json` into generated Rust `phf::Map<&'static str, CompiledSkill>` (zero runtime disk I/O). Fail `cargo build` on orphan references, description budget breaches (`>500` single / `>24,000` pack), or duplicate JSON keys (porting `scripts/check-versions.mjs` & `check-json-duplicates.mjs`).
2. **Supply-Chain Content Sanitizer:** Port all 10 rules of `scripts/check-hidden-content.mjs` into `build.rs` so upstream syncs cannot smuggle invisible Unicode, HTML comments, or exfil prompts into compiled prompts. Strip or quarantine `partners.json` vendor disclosures behind a feature flag.
3. **Router Benchmark Harness:** Run `evals/triggers/*.json` (627 prompts) in CI against our Rust intent router (embedding + lightweight classifier over `routing_desc`) to enforce `>= 95%` routing accuracy and `0%` false triggers.

### 4.3 Deterministic Pre-Checks & Post-Checks (Porting & Extending Repo Scripts)
Execute cheap, deterministic Rust checks in a `SkillPipeline` before and after every LLM turn:

| Check ID | Stage | Concrete Rust Implementation (Grounded in Repo) | Blocks / Behavior |
|---|---|---|---|
| `BrandDnaCompleteness` | Pre | Verify `required_dna` slots are populated; auto-run URL/codebase extractor if empty | Triggers 1-click DNA onboarding instead of 15 chat questions |
| `GroundedInputsGate` | Pre | For `ad-creative` Mode 3 / `cold-email`, require non-empty `proof_vault` / signal URLs | Hard-stops ungrounded generation (`ad-creative` rule) |
| `ComplianceRegionGate` | Pre | Check recipient country (`cold-email` DE/IT opt-in; `sms` TCPA/10DLC/GDPR; `conversion-tracking` EEA consent) | Blocks unlawful sends; injects mandatory footer/consent rules |
| `AiCrawlerProbe` | Pre | Native `reqwest` port of `skills/ai-seo/scripts/check-ai-crawlers.mjs` (14 tokens, RFC 9309 + WAF probe) | Injects **Observed** crawler table directly into `ai-seo` context |
| `ScreenCountsMetrics` | Pre/Post | Native port of `skills/cro/scripts/screen-counts.mjs` (word count, 12 jargon, 8 self-praise, 5 weak CTAs) | Quantifies before/after simplification diffs deterministically |
| `AiTellLinter` | Post | Regex/AST detector for the 6 banned AI tells (contrast reveals, negation triplets, em dashes in short copy, stock openers, fake `Re:`) | Auto-rejects & triggers targeted LLM repair loop before user sees draft |
| `ClaimProofVerifier` | Post | Cross-check numeric claims & quotes against `BrandDna::proof_vault` + run inputs | Rewrites unsupported claims to `[NEED: <unlock evidence>]` |
| `PlatformSpecValidator` | Post | Enforce hard char limits (Google RSA 30/90/15, Meta 125/40/30, LinkedIn, TikTok), spintax balance, spam-word list, cold-email `<=75` words, UTM lowercase/no-PII | Deterministic pass/fail with exact overflow diff |
| `WindowAndMathGuard` | Post | Recompute totals/RPV/sample sizes in Rust (`statrs`/decimal), reject mismatched observation windows or summed multi-platform attribution | Replaces LLM arithmetic with verified tables + `MISSING` markers |
| `GtmRecipeCompiler` | Post | Rust port of `skills/conversion-tracking/scripts/build_recipe.py` merging bundled detect+send JSON | Outputs validated, import-ready GTM container JSON |
| `LoopGuardrailEnforcer` | Runtime | Enforce Tier-1 vs Tier-2, per-run budget delta `<=20%`, daily send/spend caps, cooldown keys (SQLite/Postgres), global kill switch | Stages all Tier-2 mutations into 1-Click Approval Queue |

### 4.4 End-to-End Autopilot Execution Flow
1. **Zero-Friction Trigger:** User enters URL once → Rust crawler + `product-marketing` extractor drafts `BrandDna` v1 (One-Click confirm).
2. **Typed Injection:** On any skill or scheduled loop run, `BrandDnaInjector` compiles only the skill's `required_dna` slots + matching `active` `Learnings` + live PreCheck facts (tagged `Observed`) into the system prompt—eliminating multi-turn interrogation and file-read tool waste.
3. **Lazy Reference Loading:** Only the `ReferenceRoute` entries matching the classified sub-intent are appended to context, keeping token cost low across 305 reference files.
4. **Verified Staging & Compounding Memory:** Every draft passes `PostCheck` linters before landing in the UI (e.g., Creative Review HTML, GTM JSON, PR diff, or 1-Click Send/Publish queue). Once a shipped experiment reaches sample size (`ab-testing` / `cold-email` / `ads`), the runtime proposes a typed `LearningEntry` row to write back into `BrandDna` on 1-click approval.

---

## 5. Gaps, Risks & Retrieval Notes

- **No Native Rust/Typed Runtime Upstream:** The repo is pure Markdown + Node.js/Python helper scripts; all 53 skills currently rely on LLM compliance rather than hard runtime enforcement (only 5 skills ship executable scripts).
- **Node CLI Coupling:** The 71 scripts in `tools/clis/*.js` are Node 18+ wrappers; our Rust platform should expose native `reqwest` connectors or MCP clients behind a unified `ToolExecutor` trait while keeping `--dry-run` contract tests as fixtures.
- **Commercial/Partner Hygiene:** Partner disclosures (`partners.json`, Verified Partner callouts, maintainer house tools `Magister`/`Truelist`) are embedded inside several `SKILL.md` and `tools/` files and must be stripped or mapped to our own native connectors during build-time compilation.
- **Time-Sensitive Platform Claims:** Several references cite late-2026 platform policies (e.g., Google FAQ rich results retirement May 2026, Shopify Additional Scripts removal Aug 2026, Gmail third-party Send As retirement Jan 2027, ChatGPT 5.6 citation shifts); build-time lint should surface `Checked <date>` annotations for periodic re-verification.
- **Retrieval Scope:** All repository files were audited locally from `/tmp/gtm-sources/marketingskills` (no external web fetches required; 100% grounded in local clone at `52e78c7`).
