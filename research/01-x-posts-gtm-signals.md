# 01 — X Posts GTM Signals Analysis (`@juampitech` & `@tomosman`)

> **Scope & Provenance:** Every factual claim in Sections 1–3 is grounded exclusively in local primary artifacts under `/tmp/gtm-x/`: `juampitech.json`, `juampitech_article.md`, `tomosman.json`, and all 12 carousel slide images (`tomosman_slides/slide_01.jpg`–`slide_12.jpg`). Product synthesis and Rust architecture in Sections 4–6 are explicitly marked as **Recommendations** extrapolated from those verified signals.

---

## 1. Executive Summary & Verified Source Metadata

Two high-signal late-2026 practitioner posts—both exhibiting >2× bookmark-to-like ratios, signaling strong operational reference value—document the maturation of **GTM Engineering** from ad-hoc outbound scripting into a repeatable, AI-agent-operated revenue discipline. Together they expose a stark build-vs-buy pain point: small and mid-sized teams (49.4% of US GTM Engineer roles sit at ≤250-person companies) are paying **$158k–$265k** per engineer to glue together 10–15 disconnected SaaS tools while struggling with data decay (68% stale static DBs), domain reputation risk, and stateless automations that never learn from prior runs.

| Field | Source 1: `@juampitech` | Source 2: `@tomosman` |
|---|---|---|
| **Post URL** | `https://x.com/juampitech/status/2118692067513598176` | `https://x.com/tomosman/status/2136096197991694657` |
| **Title / Format** | *"Complete guide to GTM engineering (2026)"* — X Article (`2117615125561536513`, 7,211 chars, 102 extracted lines) | *"How to become a GTM Engineer in 2027"* / *"The GTM Engineer Playbook 2027"* — 12-slide field manual (`1536×2048` JPGs) |
| **Author & Role** | Juampi (`@juampitech`, 13,708 followers) — *"Growth @firecrawl"*, `juampi.dev` | Tom Osman (`@tomosman`, 32,041 followers) — *"Member of Staff at @treg_ai \| Initiator of @JunoAgent"*, `zhcinstitute.com`, `treg.to` |
| **Published (UTC)** | `2026-11-06T13:08:46Z` | `2026-12-24T13:46:35Z` |
| **Captured Engagement** | 41,239 views · 840 bookmarks · 375 likes · 34 RTs · 36 replies · 7 quotes | 35,364 views · 744 bookmarks · 364 likes · 26 RTs · 13 replies · 5 quotes |
| **Local Evidence Files** | `/tmp/gtm-x/juampitech_article.md`, `/tmp/gtm-x/juampitech.json` | `/tmp/gtm-x/tomosman.json`, `/tmp/gtm-x/tomosman_slides/slide_01.jpg`–`slide_12.jpg` |
| **Local Capture Gaps** | 2 inline article images (`2118430055680319488`, `2118430566747885568`) and 2 embedded tweets (`2115803402185625681`, `2108646063091470445`) referenced in JSON are not stored locally. | External companion site `treg.to/gtm-engineering` referenced on Slide 12 is outside local `/tmp/gtm-x/` capture. |

**Core Strategic Signal:** `@juampitech` maps the **8-layer SaaS stack and fleet-of-narrow-agents vision** (explicitly integrating SEO via Ahrefs and GEO/AEO via Profound alongside outbound and product signals). `@tomosman` supplies the **production engineering backbone**: a 5-layer stateful architecture, Git-versioned 6-file `gtm-brain/`, live-check anti-decay proof, waterfall deliverability rules, and hard-coded budget/suppression guardrails.

---

## 2. Deep Dive: `@juampitech` — *"Complete guide to GTM engineering (2026)"*

### Verified Thesis, Lineage & Role Operating Model
- **Market Velocity:** Claims *"GTM engineering job postings grew +200% in one year."*
- **Core Definition:** GTM covers *"everything a company does to find, win and keep customers."* Rather than scaling sales linearly by adding reps, a GTM engineer builds autonomous machines that *"find the right accounts, research them, reach out at the right moment and keep the CRM clean."*
- **Title Lineage:** Clay popularized *"GTM Engineer"* in 2023; Scale AI posted an earlier client-facing *"GTM Engineer"* role on Hacker News in 2021.
- **RevOps vs. GTM Engineering:** *"RevOps keeps the machine accurate. A GTM engineer keeps building new parts for it, mostly around outbound and prospecting."*
- **Four Daily Buckets:** (1) **Building workflows** (automating manual rep work like account research), (2) **Connecting the stack** (wiring APIs across CRM, data, email, and AI agents), (3) **Owning the data** (*"Bad data breaks every workflow downstream"*), and (4) **Running experiments** (small-batch tests of new signals, messages, and segments; scale what works).

### Verified 8-Layer Tech Stack (16 Named Tools)
| Layer | Role in System | Exact Tools Named (with X handles from JSON `entityMap`) |
|---|---|---|
| **1. Data** | Who to talk to & what is happening at their company | **Apollo.io** (`@useapolloio`, contacts/companies/work emails), **Firecrawl** (`@firecrawl`, web context from pricing/careers/changelogs), **Clay** (`@clay`, multi-provider enrichment) |
| **2. Product signals** | In-product behavior & sales-readiness | **PostHog** (`@posthog`, signups, feature usage, sales-ready triggers) |
| **3. Orchestration** | Data movement & workflow logic | **Zapier** (`@zapier`, no-code), **n8n** (`@n8n_io`, technical workflow control) |
| **4. System of record** | Canonical accounts, contacts, deals (read/write hub) | **HubSpot** (`@HubSpot`, #1 requested CRM per Bloomberry), **Salesforce** (`@salesforce`, larger/complex teams) |
| **5. Outreach and calls** | Turning signals into conversations & learning | **Customer.io** (`@Customerio`, product-triggered emails), **Gong** (`@Gong_io`, call recording & analysis) |
| **6. Content and visibility** | Getting found before reaching out | **Ahrefs** (`@Ahrefs`, SEO search demand/rankings), **Profound** (`@Profound`, GEO — how AI answers like ChatGPT describe you vs. competitors) |
| **7. Comms and playbooks** | Rep alerts & team documentation | **Slack** (`@Slackhq`, signal alerts), **Notion** (`@NotionHQ`, documented playbooks) |
| **8. AI agents** | Fastest-changing layer: research, writing, workflow creation | **GrokBot** (`@bot`, natural-language workflow building/research), **Claude** (`@claudeai`, models powering workflows) |

### Verified 5 Core Workflows & Agentic Operating Signals
1. **Champion who changed jobs:** Detect product champion moving to a non-customer → check ICP fit → draft warm-intro rep note.
2. **Job post signal:** Detect hiring signaling your problem (e.g., new RevOps hire, first SDR, Head of Growth) → inspect site for fit → find buyers → use tools mentioned in the JD as the opening line.
3. **Research before every call:** Multi-agent chain replacing manual CRM/funding/site tab-hopping: Agent 1 reads internal history → Agent 2 gathers news & hiring → Agent 3 maps decision-makers → Agent 4 drafts email; rep enters a company name and gets a brief in minutes.
4. **Inbound in minutes (easiest starter workflow):** Demo form starts clock → identify lead → score company → route to rep → draft reply while lead is actively thinking about the problem.
5. **A CRM that cleans itself:** Merge duplicates, refresh stale fields, flag departed contacts (*"Nobody gets excited about this one. Every other workflow depends on it."*).
- **Agentic Shift & Hiring Signals:** Transition from spreadsheets/automations to directing agents (describe play → agent builds, runs, proposes edits → human reviews/approves). Every rep edit and prospect reply teaches the system; humans still define *"what good looks like, which signals matter and when a play should stop."* Quotes Genspark's job post: **`"a fleet of narrow agents that each own one motion and one number."`** Citing Bloomberry: most GTM engineers come from **SDR/BDR → RevOps → startup generalists → marketing** (SWEs are rarest); **SQL and Python each appear in 38% of job posts**.

---

## 3. Deep Dive: `@tomosman` — *"The GTM Engineer Playbook 2027"* (All 12 Slides)

Every slide below is transcribed and synthesized directly from `/tmp/gtm-x/tomosman_slides/slide_01.jpg` through `slide_12.jpg` (`TREG.TO`, Dec 2026).

| Slide | Section Title | Key Verified Facts, Frameworks, Metrics & Golden Rule |
|---|---|---|
| **01** | **Why GTM Engineering Is Different** | Outbound volume is commoditized (10k emails mean nothing); scarcity is a fresh reason to write, accurate contact, and a learning system. Compares Legacy Outbound vs. GTM Eng across Targeting (static list → dated signals), Data (1 trusted DB → multiple live-checked sources), Copy (merge-tag template → 1 true fact/buyer), Iteration (buy new list → weekly log retunes rules). **Rule 1:** *"Fix targeting and data before touching the copy. A great email sent to a stale buyer still fails."* |
| **02** | **The Market, Pay and Stack** | Dec 24, 2026 30-day US scrape: **322 open roles** (77 that week), **median posted pay $158,150** (n=200; IQR $129,850–$198,313; 62.7% disclose pay, 19.6% remote, 49.4% at teams ≤250, 17.7% agencies). Level medians: Jr $130,000 (n=21), Mid $137,998 (n=61), Sr $165,000 (n=88), Staff/Lead $184,300 (n=27). Mode: hybrid $164,060, on-site $153,800, remote $152,000. Live ATS benchmarks (Dec 18–23, 2026): Modal Labs ($230k–$265k), Mattermost ($165,722–$244,801), Notion ($183k–$225k base), Clay ($170k–$220k), Nooks ($160k–$220k), Higgsfield AI ($140k–$220k), Sigma Computing ($150k–$200k base), Huntress ($147k–$157k base). **Top 10 of 12 stack tools:** `Python` (123 listings), `Salesforce`, `SQL`, `Clay`, `JavaScript`, `HubSpot`, `TypeScript`, `Claude`, `AWS`, `MCP`. Distinguishes **Marketing engineer** (*"How do we win attention?"* → *"Content, search, ads"*) vs. **GTM engineer** (*"How do live signals become pipeline?"* → *"Runs that repeat weekly"*). **Rule 2:** *"Build one run that works every Monday. The system you leave behind is the job."* |
| **03** | **The Five-Layer GTM System** | Teams own point tools but lack **memory**. Five bottom-up layers: `01 State & logs` (dedupe keys, outcomes, history) → `02 Data & routing` (swappable data sources) → `03 Context brain` (buyer rules, voice, proof) — all 3 owned locally in your DB/files — feeding `04 Coding agent` (plan, filter, run scripts, draft) → `05 Outbound & CRM` gated by **human approval**. Defines **3 Agent Trust Levels:** `Readers` (signals/reviews/jobs/ads → run alone), `Enrichers` (contact lookups → run capped), `Senders` (email/CRM/anything public → wait for a human). **Swap Test:** survive losing any vendor by changing 1 setting. Debug bottom-up (Layer 02/03 before copy). **Rule 3:** *"Rent the data, own the rules. Your logic and logs should outlive any single tool."* |
| **04** | **The Context Brain** | Version-controlled 6-file `gtm-brain/` (<1 page/file): `icp.md` (size, sector, 5 real customers, hard disqualifiers), `signals.md` ("ready now" events + freshness TTL), `personas.md` (buy/block/skip titles), `proof.md` (confirmed customer results + links), `voice.md` (10 real emails: 5 won replies + 5 rejected + banned phrases), `suppression.md` (customers, competitors, opt-outs). Built in 30 mins from a 15-min debrief; **folder locked** (*"Agents may propose a change. Only a human commits it."*). Pipeline: **Count → Filter → Score → Enrich shortlist only**. **Rule 4:** *"Decide who you will never sell to before you enrich anyone. Qualify first, enrich last."* |
| **05** | **Buying Signals and Data Decay** | Oct 2026 empirical test (n=148 recent job changers, 1–29 days post-move): **68%** of static DB answers named old employer (avg of 5 DBs); **64%** of the time when two DBs agreed, **both missed the move**; **96%** found by a **live check** were current (47/49 found). **6 High-Intent Signals (Keep / Drop):** Pain posts (1st-person ≤7d / rival vendors), Post engagers (commented buyer title / colleagues), Local reviews (low stars on your pain / >1 quarter old), Hiring surge (role implies your tool / agencies & reposts), Live ad spend (active on their domain / same-name brands), Job changes (new fit role / static exports). 4-step scoring: Fit → Timing → Strength (stated > inferred; 2 > 1) → Source (URL + check date) + plain `"Why now:"` sentence. **Rule 5:** *"No link, no signal. If you cannot open the source and see the date, drop the row."* |
| **06** | **A Live Workflow, Worked** | Real example: **Just Salad (`justsalad.com`)**, checked Dec 23, 2026. 5 gated steps using domain as canonical key: (1) Confirm storefront (map ↔ website match), (2) Read newest reviews & owner replies (spot same complaint twice verbatim), (3) Read homepage offer & social link, (4) Check live ads **by domain** (name search had false matches; domain returned 10/10 active ads pointing to `order.justsalad.com`), (5) Match CEO + verify email → flagged **`catch_all`** → **HOLD**. *"A hold is a result."* **Rule 6:** *"Trace one company by hand before you automate five hundred."* |
| **07** | **Waterfall Enrichment and Deliverability** | Waterfall: `Source 1 (fast/broad)` → misses only → `Source 2 (specialist)` → misses left **blank (never guess)**; every hit verified for deliverability before CRM save (with source + date). Action table: `Valid` (send post-approval), `Catch-all` (deeper check or slow small batch — never treat as valid), `Shared inbox` (`info@` → skip, find person), `Invalid/unknown` (drop email, keep company). **2% hard-bounce ceiling** (AWS SES guidance; <10 on 500 emails). Pre-flight checks: suppression applied, ≤30-day check freshness, catch-all split, unknowns removed, prior bounce rate logged. **Rule 7:** *"Leave it blank before you guess. A missing email is a gap. A wrong one is a bounce."* |
| **08** | **Research-Backed First Lines** | 4-part opener (<55 words, 3 sentences): (1) Dated signal (observation date, not assumed launch date), (2) Specific observation, (3) Verified `proof.md` result (missing proof → **DROP** row), (4) Single low-pressure ask (e.g., *"Worth sending a 60s teardown?"*). Bans clichés (*"hope you're well"*, *"supercharge"*, *"seamless"*). Human owns offer/angle, send approval, reply handling, `proof.md`. **No auto-replies in public** (X/LinkedIn): *"One odd reply becomes a screenshot."* Approve first 20 drafts manually and feed edits into `voice.md`. **Rule 8:** *"If the first line would fit 500 other companies, delete it. Name one dated fact."* |
| **09** | **Speed to Lead and Inbound Routing** | Sep 30, 2026 latency benchmark (20 new signup domains): **1.15s repeat · 2.2s median · 4.5s p90 · 4.8s slowest**. UX rule: **1-field form (work email)**, show thank-you immediately, enrich asynchronously behind it. Flow: Save lead *before* lookup → enrich by domain → route top-row-first (Enterprise 200+ → Slack brief <5m; Mid-market 20–199 → CRM task + draft same day; Self-serve <20 → instant onboarding; Non-fit free/student → tag & skip enrichment) → **5-line rep brief** (Who, Company, Why now, Stack, Next/owner) → fallback to human if lookup fails. **Rule 9:** *"Ask for one field and look up the rest. Your buyer should not do your data entry."* |
| **10** | **Guardrails, Code and Weekly Loops** | Canonical `run_weekly(rows, suppression, seen, weekly_cap)` order: **(1) Suppress first** (`domain in suppression`), **(2) Dedupe composite key** `(person_url, signal, source_url)` (blocks repeat triggers, allows genuinely new signal), **(3) Hard cost cap tested BEFORE API call** (`spent + est_cost > weekly_cap → break`), **(4) Human approval queue**, **(5) Log 5 weekly baseline metrics** (`Rows kept`, `Bounce rate`, `Replies`, `Opt-outs`, `Meetings`). Compliance: EU/UK written lawful basis, unsubscribe link, pre-run opt-out sync, approver audit log, 10-row cap test. **Rule 10:** *"Put the limit in code. A prompt can ask for care, but only a hard stop can refuse."* |
| **11** | **Mistakes and Interview Questions** | Catalogs 8 production mistakes (enrich raw list, fragile monolith, guess email patterns, send catch-all as valid, trust 2 matching static DBs, agents writing `proof.md`/sending, skipping suppression, counting raw leads instead of booked meetings) + 10 GTM interview questions covering prompt git-versioning with fixed test rows, dirty CSVs, EU compliance, and VP ROI without jargon. **Rule 11:** *"Bring one run you can explain line by line. It beats a long list of tools."* |
| **12** | **Every Rule + First 7 Days** | Consolidates all 11 rules + **7-Day Sprint** (D1 `gtm-brain/` → D2 agent+1 source → D3 25 linked accounts → D4 qualify+enrich → D5 15 approved emails → D6 5-line inbound Slack brief → D7 caps+Monday schedule) + starter stack (`Claude Code / Codex / Cursor`, `Python, SQL, a CRM and git`) + 6 readiness checks. |

---

## 4. Cross-Signal Synthesis: Turning GTM Engineering Into a Maximally Spoonfed Autopilot Product *(Recommendations)*

Both sources expose the same structural gap: **GTM engineering currently requires a $158k+ human to stitch together 8 SaaS layers (Juampi) while manually maintaining 5 architectural layers, 6 context files, waterfall scripts, and weekly logs (Osman).** Yet Bloomberry's data (cited by Juampi) proves most practitioners are **not software engineers** (SDRs, RevOps, generalists, marketers), and 49.4% of demand sits at teams ≤250 people (Osman) who cannot afford dedicated GTM Infra squads.

**Product Thesis for Our One-Stop Rust Platform:** Collapse the entire 8-layer SaaS sprawl + 5-layer agent architecture into a **single, maximally spoonfed autopilot binary/platform** that turns Tom Osman's 7-Day Sprint into a **15-minute zero-code onboarding** and runs Juampi's **"fleet of narrow agents"** continuously across **Outbound, Inbound, AEO/GEO, SEO, and UGC**.

| Practitioner Pain (Verified) | DIY Reality Today | Maximally Spoonfed Rust Autopilot Capability *(Recommendation)* |
|---|---|---|
| **Fragmented 8-layer stack** (Juampi) + vendor lock-in (Osman Slide 3) | Stitching Apollo, Firecrawl, Clay, PostHog, n8n, HubSpot, Customer.io, Gong, Ahrefs, Profound, Slack, Notion, Claude | **Unified Rust core** with hot-swappable provider adapters (`Swap Test` built in), embedded SQLite/Postgres memory, built-in MCP server, and 1-click OAuth for existing CRM/Slack. |
| **Context Brain setup friction** (Osman Slide 4) | Manually authoring & Git-committing 6 markdown files | **Auto-Bootstrapped `gtm-brain/`:** User pastes their URL + optional 15-min voice debrief/call recording → Rust crawler & LLM draft all 6 files (`icp`, `signals`, `personas`, `proof`, `voice`, `suppression`) as a visual diff for 1-click human lock-in. |
| **Stateless tools that don't learn** (Osman Slide 3; Juampi feedback loop) | Edits in Gmail, call insights in Gong, and bounce logs never update targeting/copy | **Closed-Loop Memory Engine:** Every approved edit diffs `voice.md` proposals; every reply/meeting updates signal-source weights; every bounce auto-updates suppression & provider health scores. |
| **Siloed Outbound vs. Marketing** (Juampi Layer 6 `Ahrefs`/`Profound`; Osman Slide 2 Marketing Eng) | Outbound scrapes signals; SEO/AEO/UGC teams guess topics in separate tools | **Single Signal Bus Feeding 4 Revenue Loops:** One verified live signal (e.g., pain post, 2× verbatim 1-star review, job-post tool stack, competitor ad) simultaneously triggers: (1) **Outbound** 4-part draft, (2) **AEO/GEO** answer-page gap fill, (3) **Programmatic SEO** comparison/use-case page, and (4) **UGC** creator script/60s teardown brief. |
| **Fear of runaway agents & domain burn** (Osman Slides 3, 7, 8, 10) | Prompts politely asking LLMs to "be careful" | **Progressive Autonomy + Hard Rust Guardrails:** Readers auto-run; Enrichers obey pre-call cent caps; Senders/Publishers land in a mobile-friendly **5-line Daily Approval Queue** with 1-tap Approve/Edit/Drop. |

---

## 5. Concrete Rust Platform Requirements *(Recommendations)*

Translating both sources directly into idiomatic, strongly-typed Rust crates and invariants ensures safety properties are enforced by the **compiler and runtime**, not by fragile prompts.

### 5.1 Workspace Crate Topology & Event-Driven Pipelines
1. **`gtm-state` (Layer 1 — Durable Ledger, Dedupe & Self-Cleaning CRM):**
   - Append-only event log + relational state (PostgreSQL / embedded SQLite via `sqlx`).
   - Enforces **suppression-first middleware** (O(1) domain/email lookup before any enrichment or draft) and **composite net-new dedupe** `(person_url, signal_kind, source_url)` (Osman Slide 10).
   - Scheduled **CRM Self-Cleaner** job (Juampi Workflow 5): canonical domain normalization, fuzzy duplicate merge proposals, and live-check tenure re-verification to defeat the 68% static-DB decay rate (Osman Slide 5).
2. **`gtm-sources` (Layer 2 — Swappable Adapters & Waterfall Engine):**
   - Trait `SignalReader` (web context pages like pricing/careers/changelogs, job boards, review feeds, Meta/social ad libraries by domain, X/LinkedIn pain posts, PostHog webhooks, Ahrefs/SERP & AI answer-engine probes for AEO/GEO).
   - Trait `ContactEnricher` + `DeliverabilityChecker` wired into a **Misses-Only Waterfall**: invoke `Source[n+1]` strictly on `Miss`; never guess `first.last@domain`; verify every hit and stamp `verified_at` (30-day freshness TTL).
3. **`gtm-brain` (Layer 3 — Versioned Context Store):**
   - Stores the 6 canonical documents (`icp`, `signals`, `personas`, `proof`, `voice`, `suppression`) plus optional marketing extensions (`aeo_queries`, `ugc_hooks`) as Git-tracked structured TOML/Markdown.
   - Enforces Osman's lock rule: agents can only write `BrainProposal` records; mutating live rules requires a `HumanCommitSignature`.
4. **`gtm-agents` (Layer 4 — Narrow Agent Fleet & Inbound Fast Path):**
   - Implements Genspark's **"fleet of narrow agents"** via Tokio tasks where each motion owns one KPI (`OutboundSignalAgent`, `InboundSpeedAgent`, `PreCallBriefAgent`, `CrmHygieneAgent`, `AeoCitationAgent`, `SeoPageAgent`, `UgcBriefAgent`) and exposes typed MCP tools (matching Osman Slide 2's top-12 `MCP` stack trend).
   - **Inbound Speed-to-Lead Service** (Osman Slide 9; Juampi Workflow 4): 1-field work-email endpoint returns HTTP `202` immediately *after* persisting the raw lead (`<50ms`), then spawns parallel Tokio domain enrichment targeting `<2.2s` median / `<4.5s` p90, evaluates top-row-first routing tiers, dispatches a **max 5-line Slack/UI brief**, and auto-routes to a human fallback on lookup timeout/error.
5. **`gtm-loops` (Layer 5 — Unified Outbound + AEO + SEO + UGC Execution):**
   - **Outbound Loop:** Qualify-first (`Count → Filter → Score → Enrich shortlist`) → Deliverability gate → 4-part opener (<55 words, observation date, verbatim `proof.md` link, 1 ask) → fail-closed `Drop` if any element is missing → Human approval queue.
   - **AEO / GEO Loop (Juampi Layer 6 `Profound`):** Scheduled multi-LLM prompt probes tracking brand citation share, sentiment, and competitor mentions; outputs dated gap signals that draft structured schema/FAQ/comparison updates backed by `proof.md`.
   - **Programmatic SEO Loop (Juampi Layer 6 `Ahrefs` + Osman Marketing Eng):** Clusters verified job-post stacks, buyer pain posts, and review complaints into search-intent templates; generates draft pages with linked customer proof for human publish approval.
   - **UGC & Creative Loop:** Converts recurring verbatim customer complaints (≥2 independent reviews/calls, Osman Slide 6) and active domain-verified competitor ad patterns into structured creator briefs, video hooks, and 60-second teardown scripts; strictly blocks unapproved public posting/replies (Osman Slide 8).

### 5.2 Core Rust Domain Types & Compile-Time/Runtime Invariants
```rust
use chrono::{DateTime, Utc};
use url::Url;

/// Osman Slide 3: Agent capabilities separated by blast radius.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AgentTrustTier {
    Reader,                      // Signals, reviews, SERP/AEO probes: autonomous
    Enricher { cap_cents: u64 }, // Contact/deliverability APIs: hard pre-call budget
    SenderOrPublisher,           // Email, CRM write, SEO/UGC publish: human approval required
}

/// Osman Rule 5 ("No link, no signal"): non-optional provenance enforced by the type system.
#[derive(Debug, Clone)]
pub struct VerifiedSignal {
    pub company_domain: String,          // Canonical key (Osman Slide 6)
    pub person_url: Option<Url>,
    pub signal_kind: SignalKind,         // PainPost, JobPost, ChampionMove, LiveAd, ReviewPain, AeoGap, ProductUsage
    pub source_url: Url,                 // Mandatory clickable evidence
    pub observed_at: DateTime<Utc>,      // Exact date we checked (Osman Slide 8)
    pub why_now: String,                 // Single plain sentence (Osman Slide 5)
    pub is_live_checked: bool,           // Guards against 68% static-DB decay
}

/// Osman Slide 10: Composite net-new idempotency key.
#[derive(Debug, Clone, Hash, PartialEq, Eq)]
pub struct SeenSignalKey {
    pub subject_key: String, // person_url or canonical domain
    pub signal_kind: String,
    pub source_url: String,
}

/// Osman Slide 7: Explicit deliverability state machine — catch_all is never Valid.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum DeliverabilityStatus {
    Valid { verified_at: DateTime<Utc>, provider: String },
    CatchAllHold { verified_at: DateTime<Utc> }, // Quarantine / slow micro-batch only
    SharedInboxSkip,                             // e.g. info@, sales@
    InvalidOrUnknownDrop,                        // Drop email, retain company record
    BlankUnfound,                                // Waterfall missed all sources; never guess
}

/// Osman Slide 8: Fail-closed drafting — missing signal, link, or proof returns Drop.
#[derive(Debug, Clone)]
pub enum DraftOutcome {
    QueuedForApproval {
        body_under_55_words: String,
        proof_ref_id: String,
        observed_at: DateTime<Utc>,
        channel: Channel, // OutboundEmail, InboundReply, AeoUpdate, SeoPage, UgcBrief
    },
    Dropped { reason: DropReason },
}

/// Osman Slide 10: Hard budget & compliance guard executed BEFORE any paid API call.
pub struct RunGuard {
    pub spent_cents: u64,
    pub weekly_cap_cents: u64,
    pub hard_bounce_rate_bps: u16, // Circuit breaker trips at >= 200 bps (2.0% AWS SES ceiling)
}

/// Osman Slide 10 + Juampi Layer 6: Unified weekly baseline logged before changing any rule.
#[derive(Debug, Clone)]
pub struct WeeklyRunSnapshot {
    pub week_start: DateTime<Utc>,
    pub brain_git_sha: String,       // Versioned prompts & rules for rollback (Osman Slide 11)
    pub rows_kept: u32,              // Signal looseness indicator
    pub hard_bounce_rate_bps: u16,   // Data staleness indicator (<200 bps required)
    pub replies: u32,                // Reason-to-write validation
    pub opt_outs: u32,               // Relevance / fatigue indicator
    pub meetings_booked: u32,        // Ground-truth pipeline ROI (never count raw leads)
    pub aeo_citations_gained: u32,   // GEO/AEO visibility delta (Juampi Layer 6)
    pub seo_ugc_assets_shipped: u32, // Approved content/creative throughput
}

/// Osman Slide 9: Top-row-first inbound routing with mandatory human fallback.
#[derive(Debug, Clone)]
pub enum InboundRoute {
    EnterpriseSlackBrief { owner_id: String, sla_minutes: u16 }, // 200+ staff, <5 min
    MidMarketCrmTask { owner_id: String, draft_id: String },     // 20-199 staff, same day
    SelfServeInstantOnboarding { template_id: String },          // <20 staff, instant
    NonFitTagSkipEnrichment { reason: String },                  // Free/student domains
    LookupFailedHumanFallback { owner_id: String, raw_email: String },
}
```

---

## 6. Risks, Anti-Patterns & Hard Guardrails

Grounded in `@tomosman` Slides 5, 7, 8, 10, 11 and `@juampitech`'s data/agent warnings, our Rust runtime **must enforce the following non-negotiable guardrails in code** (never in prompts alone):

1. **Static-DB Mirage (68% Stale / 64% Correlated Misses):** Never equate agreement between two static contact providers with truth. Enforce `freshness_ttl` per signal class (e.g., ≤7 days for pain posts, ≤90 days for local reviews, ≤30 days for email verification) and require live-check verification on high-value/job-change motions.
2. **Pre-Qualification Spend Bleed:** Enriching raw lists wastes credits on disqualified accounts. Enforce strict pipeline ordering in the Rust DAG: `SuppressionCheck → Count → IcpFilter → SignalScore → BudgetCheck → WaterfallEnrich`.
3. **Domain Burn & The 2% Hard-Bounce Ceiling:** Never guess email patterns (`first@domain`), never classify `catch_all` as `Valid`, and skip role/shared inboxes (`info@`). Implement an automatic **Sender Circuit Breaker** that pauses outbound campaigns if trailing bounce rate approaches **2.0%** (AWS SES threshold) or if `verified_at` exceeds 30 days.
4. **Suppression & Compliance Violations (EU/UK):** Suppression (`customers`, `competitors`, `opt-outs`) must be the **first check** of every run, synced from CRM/unsubscribes prior to execution. Persist EU/UK lawful basis records, mandatory unsubscribe links, and immutable approver audit logs (`who approved what, when`).
5. **Runaway Agent Cost & Loops:** Test `spent_cents + est_call_cents <= weekly_cap_cents` *before* every external API or LLM invocation, halt cleanly while preserving completed rows, alert the human owner, and support a built-in **10-row dry-run cap test** before enabling weekly schedules.
6. **Public Brand Disasters & Hallucinated Claims:** Strictly disable autonomous public replies on X/LinkedIn/social (*"One odd reply becomes a screenshot"*), reject any outbound/AEO/SEO/UGC draft lacking a verified `proof.md` citation, and forbid agents from directly modifying `proof.md` or committing `gtm-brain/` mutations without human sign-off.
7. **Vanity Metrics & Silent Failures:** Never hide failed enrichment/routing steps (log every failure + fallback-route broken inbound lookups to a human). Report weekly baselines on real outcomes (**Meetings booked, Replies, Opt-outs, Bounce rate, Rows kept, AEO citations, Qualified traffic**), never raw scraped leads; version every prompt/rule in Git against a **fixed regression dataset** with 1-click rollback.
