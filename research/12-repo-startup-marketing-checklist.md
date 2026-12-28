# Audit of `draftdev/startup-marketing-checklist` & Rust Progressive Autopilot Checklist Engine

> **Scope & Epistemic Boundary:** Every claim marked **[Verified]** is grounded in the locally cloned repository at `/tmp/gtm-sources/startup-marketing-checklist` (`https://github.com/draftdev/startup-marketing-checklist`, MIT License, Copyright 2021 Portable CTO LLC, single shallow commit `f2a86d6` dated `2021-11-08` by Karl L. Hughes) or targeted web verification performed for this audit. Everything marked **[Recommended]** is our original Rust systems architecture and 2026 modernization blueprint for the unified Marketing + GTM + AEO + SEO + UGC autopilot platform.

---

## 1. Repository Inventory & Structural Audit [Verified]

### 1.1 File Manifest & Quantitative Breakdown
The cloned repository contains **3 tracked files** totaling **352 lines** (19,907 bytes): `.gitignore` (2 lines: `.idea`, `.DS_Store`), `README.md` (58 lines), and `marketing-checklist.md` (292 lines). Originally published in 2017 as the *Side Project Marketing Checklist* (`README.md:L8`), it organizes startup marketing chronologically across **4 lifecycle stages** and **14 `###` subsections** (with `Optimizations` listing 24 flat items without subsections):

| Lifecycle Stage | Subsections (`###`) | Top-Level `- [ ]` | Nested `  - [ ]` | Plain `- ` Bullets | Total Bullets | Share of Top-Level |
|---|---|---:|---:|---:|---:|---:|
| **1. Pre-Launch** (`L1–L124`) | 7 (`Competitor Research`, `Customer Research`, `PR Prep`, `Website Setup`, `Email Setup`, `Blog Setup`, `Social Media Setup`) | 47 | 32 | 8 | 87 | 39.5% |
| **2. Post-Launch** (`L125–L175`) | 2 (`Free Promotional Channels`, `Paid Promotional Channels`) | 19 | 18 | 0 | 37 | 16.0% |
| **3. Recurring** (`L176–L264`) | 5 (`Blogging`, `Email`, `Social Media`, `Public Relations`, `External Sites`) | 29 | 32 | 0 | 61 | 24.4% |
| **4. Optimizations** (`L265–L292`) | 0 (flat list) | 24 | 0 | 0 | 24 | 20.2% |
| **Total** | **14 subsections + 1 flat stage** | **119** | **82** | **8** | **209** | **100.0%** |

### 1.2 Structural Weaknesses, Link Rot & 2017–2021 Decay [Verified]
- **Static flat markdown with zero execution semantics:** There is no dependency DAG, priority weighting, effort/friction scoring, business-model branching (B2B SaaS vs. e-commerce vs. devtools vs. local), verification proof, or recurring cadence metadata. Founders confront a 201-checkbox wall on Day 1.
- **Confirmed duplicates & formatting inconsistencies:** Checkbot SEO/speed/security testing appears twice (`L076`, `L291`); user polling/surveying is duplicated inside Optimizations (`L269`, `L289`, plus social polls `L221`); 8 keyword research tools (`L096–L103`) omit `[ ]` checkboxes; 4 top-level checkboxes (`L020`, `L063`, `L071`, `L095`) act as tool-directory containers rather than discrete tasks; and `marketing-checklist.md` embeds **81 markdown links** (70 `https://`, 10 legacy `http://`, and **1 broken relative link** `/2018/f5bot-tracking` on `L258` carried over from `sideprojectchecklist.com`, which also remains on `L214`).
- **Dated channels & point tools:** References `google.com/webmasters/tools` (`L067`, now Google Search Console), `adwords.google.com` (`L102`, now Google Ads), `dev.twitter.com/cards` (`L273`), Twitter/Twitter chats (`L034`, `L116`, `L226–L227`), Pay With a Tweet (`L123`), Slideshare comments (`L256`, `L263`), Prezi (`L261`), Snapchat (`L120`), and 2017–2021 point tools (Deep Dive Duck `L021`, Instaaa `L133`, Monkey Test It `L290`, Frederick `L166`, Girafi `L172`). For **HARO (`L151`)**, web verification confirms Cision rebranded HARO into Connectively and permanently shut Connectively down on Dec 9, 2024, before **Featured** acquired and relaunched both HARO (April 2025, free daily email digest) and Connectively (mid-2026, web dashboard).
- **2026 Paradigm Blind Spots:** Completely absent are **AEO / AI Search readiness** (training vs. retrieval crawler splits in `robots.txt`, SSR raw-HTML verification, JSON-LD entity graphs, AI citation share tracking, `/llms.txt`), **modern UGC/creator loops** (TikTok/Reels/Shorts, Reddit/GitHub/Discord corroboration, FTC disclosure gates), and **closed-loop telemetry readback**.

---

## 2. Exhaustive Item-by-Item Automation Classification [Verified Inventory + Recommended Tiers]

Every one of the **119 top-level checklist items** (with all **82 nested checkboxes** and **8 plain tool bullets** accounted for) is mapped into three execution tiers aligned with our progressive Trust Ladder:
- **Tier A — Fully Automated in Rust (`34 / 119` = `28.6%`):** Zero founder effort after domain/connector setup. Deterministic Rust crawlers, extractors, DNS/TLS/HTML/tag/link auditors, RSS/diff/mention listeners, keyword/trend miners, and scheduled weekly reports.
- **Tier B — One-Click Spoonfed Draft + Approve (`64 / 119` = `53.8%`):** Rust + LLM compiles complete, Brand-Voice-verified pages, sequences, blog posts, directories, outreach pitches, A/B variants, or social packs into the Triage Queue for 1-click `Approve` / `Edit` / `Snooze`.
- **Tier C — Guided Founder Input (`21 / 119` = `17.6%`):** Strategic brand/pricing/legal ownership, live human presence (events, interviews, user observation), external spend contracts, or obsolete tactics requiring explicit opt-in.

**Key Finding:** **98 of 119 legacy checklist items (82.4%)** can be fully automated or spoonfed to 1-click approval in Rust.

### 2.1 Rollup by Lifecycle Stage

| Stage | Total Top-Level | Tier A (Automated) | Tier B (1-Click Draft) | Tier C (Founder Input) | Autopilot-Addressable (A+B) |
|---|---:|---:|---:|---:|---:|
| **Pre-Launch** | 47 | 18 (38.3%) | 20 (42.6%) | 9 (19.1%) | 38 (80.9%) |
| **Post-Launch** | 19 | 0 (0.0%) | 15 (78.9%) | 4 (21.1%) | 15 (78.9%) |
| **Recurring** | 29 | 4 (13.8%) | 20 (69.0%) | 5 (17.2%) | 24 (82.8%) |
| **Optimizations** | 24 | 12 (50.0%) | 9 (37.5%) | 3 (12.5%) | 21 (87.5%) |
| **Total** | **119** | **34 (28.6%)** | **64 (53.8%)** | **21 (17.6%)** | **98 (82.4%)** |

### 2.2 Complete 119-Item + 90-Sub-Item Classification Matrix

| Stage / Subsection | Tier A: Fully Automated in Rust (Count & Items) | Tier B: 1-Click Spoonfed Draft + Approve (Count & Items) | Tier C: Guided Founder Input (Count & Items) |
|---|---|---|---|
| **1.1 Competitor Research** (`L5–L25`, 8 top / 8 sub) | **(7)** `L009` Competitor list discovery; `L010` Collect competitor data (`L011–L016`: URL, taglines, pricing/model, RSS, social, key staff); `L017` Subscribe to rival RSS; `L019` Monitor site changes; `L020` Diff tools (`L021–L022` Deep Dive Duck, Versionista -> native Rust diff); `L023` Industry newsletter/journal aggregator; `L024` Google Trends demand check. | **(1)** `L018` Follow rivals & key employees on social (curated watchlist + 1-click follow pack; avoids anti-bot auto-follow bans). | **(0)** — |
| **1.2 Customer Research** (`L26–L40`, 6 top / 4 sub) | **(1)** `L033` List rivals' customers (`L034–L037`: public X mentions, FB/LI public signals*, website customer stories/logos). | **(2)** `L038` Reach out to rivals' customers (review-mined discovery outreach drafts); `L039` Early-access waitlist page & email segment. | **(3)** `L030` Contact personal network for idea feedback; `L031` Attend target meetups/conferences; `L032` Meet peer/rival founder. |
| **1.3 PR Prep** (`L41–L47`, 4 top / 0 sub) | **(3)** `L043` List tech/startup/industry blogs; `L044` List local business journals; `L045` List local bloggers/journalists (auto-mined bylines + geo). | **(1)** `L046` Build Media Kit page (`/press` compiled from Brand DNA logos, palette, boilerplate, founder bio). | **(0)** — |
| **1.4 Website Setup** (`L48–L77`, 14 top / 13 sub) | **(3)** `L063` Analytics detection (`L064–L069`: GA, Mixpanel, Kiss Metrics, GSC, Plausible, Smartlook); `L071` Error-tool detection (`L072–L074`: Bugsnag, Rollbar, Sentry); `L076` SEO/speed/security/broken-link audit (Checkbot -> native Rust). | **(8)** `L051` Tagline & elevator pitch; `L053` Landing page; `L054` About & Contact pages; `L055` Pricing page; `L061` Social follow links + `sameAs`; `L062` Analytics install PR/OAuth; `L070` Error-logging SDK PR; `L075` On-site chat widget config. | **(3)** `L050` Name & domain selection/purchase; `L052` Final logo approval; `L056` Pricing policy choices (`L057–L060`: free/trial tier, money-back guarantee, invite-only, early-adopter discounts). |
| **1.5 Email Setup** (`L78–L88`, 4 top / 0 sub) | **(0)** *(SPF/DKIM/DMARC DNS verification runs Tier A inside `L084`)* | **(4)** `L084` Branded send/receive email + DNS records; `L085` Email list & signup form; `L086` Branded responsive HTML template; `L087` Transactional signup/purchase emails. | **(0)** — |
| **1.6 Blog Setup** (`L89–L108`, 7 top / 8 raw) | **(3)** `L094` Keyword & topic-cluster research; `L095` Keyword tools (`L096–L103`: Ahrefs, SpyFu, SEMrush, KeywordTool.io, Moz, KWFinder, Google Ads Planner, Ubersuggest -> native); `L105` Continuous blog topic backlog. | **(3)** `L104` Create anchor/pillar posts for target keywords; `L106` Add email signup CTA to all posts; `L107` Add social follow bar to all posts. | **(1)** `L093` Choose blogging platform/CMS architecture (guided connector-aware selector). |
| **1.7 Social Setup** (`L109–L124`, 4 top / 7 sub) | **(1)** `L113` Cross-network handle availability probe (replaces KnowEm). | **(1)** `L122` Standardize avatars, banners, bios & UTM CTAs across networks. | **(2)** `L114` Select & register social channels (`L115–L121`: FB, X, LI, Pinterest, IG, Snapchat, YT); `L123` "Pay with a tweet" (*LegacyDeprecated*). |
| **2.1 Free Promo** (`L129–L153`, 12 top / 8 sub) | **(0)** *(Broken-link discovery & HARO matching run Tier A internally)* | **(12)** `L133` Directory/review packs (PlacesToPostYourStartup/Instaaa); `L134` Press release; `L135` Lead-magnet eBook; `L136` White paper; `L137` Free access + blogger outreach; `L138` "Best of" Sneeze Page; `L139` High-res blog images/alt; `L140` Online course/guide*; `L141` Influencer campaign brief/outreach; `L142` Link-building campaign; `L143` Starter Story draft; `L144` Link tactics (`L145–L152`: Skyscraper, Ego bait, Expert Q&A, Guest post, Broken-link, Podcasts*, HARO, Backlinko). | **(0)** *(See Sub-Item Overrides below for `L150` podcast interviews & `L140` video filming)* |
| **2.2 Paid Promo** (`L154–L175`, 7 top / 10 sub) | **(0)** — | **(3)** `L162` Referral marketing engine (`L163–L172`: replaces 10 legacy tools from Prelaunchr to Girafi); `L173` Engagement contest kit; `L174` Capped retargeting ad campaigns (once ad account + cap exist). | **(4)** `L158` Launch paid ad platforms (billing/budget); `L159` Sponsor meetup/conference; `L160` Sponsor podcasts; `L161` Sponsor industry newsletters (external spend contracts). |
| **3.1 Blogging** (`L180–L200`, 6 top / 10 sub) | **(1)** `L184` Auto-maintained rolling publishing calendar (driven by decay & AEO gaps). | **(5)** `L185` Regular blog publishing; `L186` Solicit customer guest posts; `L187` Repurpose posts (`L188–L191`: YT script*, podcast outline*, SVG infographic, slides); `L192` Multi-channel blog promo (`L193–L198`: email, social, friends*, bloggers, email sig, communities); `L199` 6–12mo content refresh diffs. | **(0)** *(See Sub-Item Overrides for `L188–L189` founder video/audio & `L195` friends/relatives)* |
| **3.2 Email** (`L201–L209`, 4 top / 0 sub) | **(1)** `L208` Webhook-triggered plain-text founder welcome email on signup (auto-fires after initial template approval). | **(3)** `L205` Regular newsletter digest; `L206` Promote email list on social; `L207` 20/wk ICP cold feedback emails (compliance-capped batch). | **(0)** — |
| **3.3 Social Media** (`L210–L229`, 7 top / 8 sub) | **(1)** `L214` Native social queue scheduler (replaces 2017 Buffer/Hootsuite list). | **(4)** `L215` Social content drafts (`L216–L223`: BTS*, blog, offers, news, quotes, polls, books, tools); `L225` Exclusive perks to LI/FB group admins; `L227` X problem-mention listener + reply drafts; `L228` Early-user photo discount UGC trigger. | **(2)** `L224` Join FB/LinkedIn groups personally; `L226` Join Twitter chats (*LegacyDeprecated*). |
| **3.4 Public Relations** (`L230–L247`, 7 top / 6 sub) | **(0)** *(Listicle/journalist prospecting runs Tier A automatically)* | **(6)** `L234` Listicle inclusion pitches; `L235` Journal/reporter coverage pitches; `L236` Podcast guest pitches*; `L237` `.edu` resource outreach (low-priority); `L238` Similar-product review/list outreach; `L239` 6-step guest-post pipeline (`L240–L245`: list*, demo posts, pitch ideas, outreach, promo, 30d follow-up). | **(1)** `L246` Authentic personal participation in industry forums. |
| **3.5 External Sites** (`L248–L264`, 5 top / 8 sub) | **(1)** `L258` Reddit & Hacker News mention alerts (replaces broken `/2018/f5bot-tracking`). | **(2)** `L250` Q&A monitoring & answer drafts (`L251–L254`: Stack Overflow, Quora, niche forums, Product Hunt launch pack); `L259` Industry slide decks (`L260–L263`: Google Slides, Prezi, Slides.com, Slideshare -> LinkedIn carousels). | **(2)** `L256` Comment on Slideshare (*LegacyDeprecated*); `L257` Review books on Amazon/Goodreads (*LegacyDeprecated*). |
| **4. Optimizations** (`L265–L292`, 24 top / 0 sub) | **(12)** `L273` X/OG meta cards; `L274` Google rich snippets/JSON-LD; `L275` Signup-flow funnel audit; `L276` Cross-platform speed/CWV tests; `L277` Website Grader (-> native Scorecard); `L278` Weekly traffic/growth KPI tracking; `L279` Optimal send-time timing; `L280` Per-page CTA DOM audit; `L282` Auto weekly analytics email; `L286` Tag verification (replaces Tag Assistant); `L290` Broken-link/bug alerts (replaces Monkey Test It); `L291` Checkbot SEO/security (dup of `L076`). | **(9)** `L269` Customer poll -> content; `L271` Landing/payment A/B tests; `L272` Email A/B tests; `L281` CRO audit & fix diffs; `L283` Signup form location/style tests; `L284` Exit-intent popup; `L285` FAQs page + `FAQPage` schema; `L288` Collect & display testimonials; `L289` User feedback survey (overlaps `L269`). | **(3)** `L270` Build marketing side-project (engineering scope); `L287` Watch first-time user session; `L292` GDPR legal compliance sign-off (assisted by Tier A cookie/privacy pre-scan). |

*\*Sub-Item Tier Overrides (granularity inside parent checkboxes):* Within `L033`, `L034–L036` private FB/LI follower scraping violates platform ToS and falls back to official APIs/guided exports (**Tier C**); within `L144`/`L236`, `L150` podcast guest recording is **Tier C**; within `L140`/`L187`, authentic founder video/audio (`L188–L189`) is **Tier C**; within `L192`, `L195` emailing friends/relatives is **Tier C**; within `L215`, `L216` raw behind-the-scenes photo capture is **Tier C**; within `L239`, `L240` target-blog prospecting is **Tier A**.

---

## 3. 2026 Modernization Delta: AEO, AI Search & UGC Loops [Verified Priors + Recommended Nodes]

### 3.1 Verified 2026 Shift vs. 2017–2021 Checklist Assumptions
Web verification of 2025–2026 AI search infrastructure confirms three structural shifts absent from `draftdev/startup-marketing-checklist`:
1. **Training vs. Retrieval Crawler Split [Verified]:** Blanket AI blocks in `robots.txt` destroy AI search citations. Major providers split **training crawlers** (`GPTBot`, `ClaudeBot`, `Google-Extended`) from **live retrieval/search crawlers** (`OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`, `ChatGPT-User`). Sites can block model training while explicitly permitting retrieval bots.
2. **SSR HTML + Schema Outweigh `llms.txt` for Search Citations [Verified]:** Empirical CDN and crawler log studies show `llms.txt` receives near-zero hits from live AI search retrieval bots (most requests come from coding assistants and developer tooling). Clean `robots.txt`, raw server-rendered HTML, structured JSON-LD, and answer-first definitions carry real search-citation weight; `/llms.txt` stays a lightweight bonus for docs and agent ergonomics.
3. **Reddit & Community UGC Corroboration Loop [Verified]:** ChatGPT Search, Perplexity, and Google AI Overviews heavily cross-reference third-party community consensus—especially authentic Reddit discussions and review platforms—over first-party brand copy when synthesizing recommendations.

### 3.2 Deprecated Legacy Items & 14 New 2026 Checklist Nodes [Recommended]
The engine marks 5 top-level low-ROI legacy items (`L123`, `L226`, `L237`, `L256`, `L257`, plus legacy sub-targets `L261`/`L263` Prezi & Slideshare) as `LegacyDeprecated` (hidden unless opted in), deduplicates 2 exact overlaps (`L291` -> `L076`, `L289` -> `L269`), and injects **14 first-class 2026 nodes** (`119 - 5 - 2 + 14 = 126` active canonical graph nodes):

| Node ID | Modernization Track | Tier | Automated Trigger / Deliverable in Rust Platform |
|---|---|---|---|
| `AEO-01` | AI Crawler Access & WAF Audit | **A** | Parses `/robots.txt` (`robotstxt`) + simulates `OAI-SearchBot`/`PerplexityBot`/`Claude-SearchBot`/`ChatGPT-User` headers to catch WAF `403`/`429`; emits 1-click split policy diff. |
| `AEO-02` | SSR Raw-HTML Parsability Check | **A** | Compares raw `reqwest` HTML text word-count vs. headless DOM on `/`, `/pricing`, `/features`; flags JS-only CSR pages invisible to retrieval bots. |
| `AEO-03` | Entity Graph & JSON-LD Completeness | **A/B** | Audits/generates `Organization`, `SoftwareApplication`/`Product`, `FAQPage`, `Review` JSON-LD with verified `sameAs` links (GitHub, LinkedIn, G2, Wikidata). |
| `AEO-04` | Answer-First Citation Blocks | **B** | Rewrites landing/comparison intros into concise 40–60 word canonical definitions + scannable spec tables engineered for direct LLM extraction. |
| `AEO-05` | `/llms.txt` & `/llms-full.txt` Manifest | **A** | Auto-compiles Markdown index from sitemap/docs for coding agents (weighted modestly so it never inflates search-citation scores). |
| `AEO-06` | 10-Prompt AI Citation Share Probe | **A** | Weekly probe of 10 ICP buyer prompts across enabled AI answer engines; tracks brand share-of-voice, cited URLs & rival displacement (`NotScored` if keyless). |
| `AEO-07` | Cited-Listicle Inclusion Loop | **B** | Extracts top third-party "Best X" URLs cited in `AEO-06` where brand is absent; drafts targeted editor/listicle inclusion pitches (upgrades `L234`/`L238`). |
| `AEO-08` | Citable Original-Data Benchmark | **B** | Converts `L269` polls + anonymized usage metrics into quarterly citable stat pages attracting both journalist links and AI citations. |
| `UGC-01` | Multi-Community Mention Radar | **A** | Continuous Rust listener across Reddit, HN, X, GitHub Discussions & public review feeds with buyer-intent scoring (replaces broken `L258` F5Bot). |
| `UGC-02` | Anti-Shill Community Reply Engine | **B** | Drafts helpful, non-promotional Reddit/HN/forum answers with subreddit-rule checks, founder disclosure flags, and strict rate/karma throttles. |
| `UGC-03` | Short-Form Creator & Micro-UGC Seeding | **B** | Scores niche TikTok/Reels/Shorts/YouTube creators, generates hook scripts + unique UTM/affiliate codes + FTC `#ad` disclosure checklist (modernizes `L141`/`L228`). |
| `UGC-04` | Post-Aha Review & Case-Study Loop | **B** | Triggers on activation or NPS >= 9 webhooks to request G2/Capterra/Trustpilot reviews + formats wall-of-love testimonials & `Review` schema (`L288`). |
| `UGC-05` | Product-Led Shareable Artifacts | **B** | Generates embeddable "Powered by" badges, shareable result cards, and mini-tool templates turning users into organic loops (`L162`/`L270`). |
| `UGC-06` | UGC-to-AEO Attribution Readback | **A** | Weekly correlation job measuring whether newly landed Reddit threads, creator posts, and reviews lift `AEO-06` AI citation share. |

---

## 4. Rust GTM Readiness Score & Progressive Autopilot Checklist Engine [Recommended]

### 4.1 Core Domain Model, DAG & Scoring Structs (Rust)
The 126 active canonical nodes compile at boot into an acyclic `petgraph::DiGraph<ChecklistNode, EdgeKind>` persisted per workspace in PostgreSQL (`sqlx`):

```rust
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum GtmStage { PreLaunch, PostLaunch, Recurring, Optimizations }

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum ReadinessPillar {
    TechnicalFoundation,   // 20%: crawl, speed, tags, broken links, CTA DOM
    AeoAndAiSearch,        // 25%: bot split, SSR, JSON-LD, answer blocks, citation share
    PositioningAndCro,     // 20%: Brand DNA, landing/pricing/FAQ/media-kit, proof
    OwnedContentLifecycle, // 15%: SPF/DKIM/DMARC, welcome/email, pillars, refresh
    DistributionAndUgc,    // 20%: directories, rivals, Reddit/UGC loops, PR/listicles
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum AutomationTier { TierA, TierB, TierC }

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum NodeStatus {
    Locked, Ready, AutoVerified, DraftQueued, Approved, Completed,
    Snoozed, NotScored, NotApplicable, LegacyDeprecated,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChecklistNode {
    pub id: String,                  // e.g. "AEO-01", "L076", "UGC-02"
    pub stage: GtmStage,
    pub pillar: ReadinessPillar,
    pub tier: AutomationTier,
    pub weight: u16,                 // Impact weight inside pillar (10..100)
    pub critical_veto: bool,         // Fails closed if broken
    pub depends_on: Vec<String>,     // DAG prerequisite node IDs
    pub business_models: u16,        // Bitmask: SaaS | DevTools | Ecom | Local | Creator
    pub cadence_secs: Option<u64>,   // Converts Recurring nodes to persistent cron loops
    pub status: NodeStatus,
    pub evidence_ref: Option<String>,// Crawl snapshot hash, PR URL, or audit receipt
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum PillarVerdict { Ship, Fix, Block, PartialUnverified }

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PillarScore {
    pub pillar: ReadinessPillar,
    pub score: Option<u8>,           // None if 0% scorable; never fabricated
    pub coverage_pct: u8,            // % of applicable weight actually observed
    pub active_vetoes: Vec<String>,  // Failed critical_veto node IDs
    pub verdict: PillarVerdict,
}
```

### 4.2 Honest Readiness Scoring Formula, Veto Caps & Worked Example
For each `ReadinessPillar`, let $S$ be applicable nodes excluding `NotApplicable`, `LegacyDeprecated`, and `NotScored` (e.g., keyless `AEO-06` probes or unbound GA4 `L278`):
1. **Node credit $c_i$:** `AutoVerified` / `Completed` $= 1.0$; `Approved` (deploying) $= 0.75$; `DraftQueued` (compiled artifact awaiting 1-click ship) $= 0.25$; `Ready` / `Locked` / `Snoozed` $= 0.0$.
2. **Pillar score & coverage:** $\text{raw}_p = 100 \times \frac{\sum_{i \in S} w_i c_i}{\sum_{i \in S} w_i}$ and $\text{coverage}_p = 100 \times \frac{\sum_{i \in S} w_i}{\sum_{i \in \text{Applicable}} w_i}$.
3. **Fail-Closed Critical Vetoes:** A verified failure on any `critical_veto` node (`AEO-01` search-bot block, `AEO-02` JS-only blank homepage, `L076` homepage `5xx`/`noindex`, `L084` missing SPF/DMARC before outbound, `L275` broken signup form) **caps that pillar at `59` (`Fix`)**; **2+ vetoes** emit `Block` and pin P0 remediation cards to slot `#1` of the Autopilot Queue.
4. **Composite Score (0–100):** Weighted mean across scorable pillars (`20/25/20/15/20`), dynamically re-normalized if an off-site pillar is `NotScored`, always paired with a visible `coverage_pct` badge.

| Day-1 Example (`acme.dev`, Keyless Onboarding) | Raw Score | Active Vetoes | Reported Score | Verdict | Auto-Pinned Slot #1 Card |
|---|---:|---|---:|---|---|
| **Before 1-Click Fix** (`robots.txt` blocks `OAI-SearchBot`; `AEO-06` keyless) | `74` (on 75% cov.) | `AEO-01` (1 veto) | **59** *(capped)* | `Fix` | `robots.txt` split-policy PR diff (`Approve` -> +15 pts) |
| **After 1-Click Fix** (PR merged & re-probed in 3s) | `86` (on 75% cov.) | `None` | **86** *(75% cov.)* | `PartialUnverified` | Prompt: *"Connect AI Probe Key to unlock remaining 25%"* |

### 4.3 Progressive Autopilot Progression Engine (DAG + Trust Ladder)
- **Phase 0 — `t=0–60s` Deterministic Hydration (`tokio::task::JoinSet`):** Entering only a domain URL executes all 34 Tier-A detectors + `AEO-01..05` in parallel, prunes irrelevant nodes via detected `BusinessModel` bitmask (e.g., hiding `L118` Pinterest and `L159` local meetups for remote B2B devtools), auto-checks already-passing items, computes the instant **GTM Readiness Score**, and queues the top **5–8 compiled Tier-B artifacts** in the Linear-style Triage Inbox.
- **Phase 1 — DAG Anti-Overwhelm Gating (`ActiveFocus <= 5`):** `UnlockEvaluator` enforces topological dependencies so founders never see premature tactics:
  - `L207` (Cold Email) remains `Locked` until `L084` (SPF/DKIM/DMARC verified via `hickory-resolver`).
  - `L158` / `L174` (Paid Ads / Retargeting) remain `Locked` until `L053` (Landing Page), `L062` (Analytics), and `L280` (CTA DOM Audit) pass.
  - `AEO-07` (Cited-Listicle Outreach) unlocks automatically once `AEO-06` detects AI-cited listicles omitting the brand.
  - Unlocked `Ready` nodes rank by $\text{priority} = \frac{\text{weight} \times \text{veto\_multiplier}}{\text{tier\_friction}}$ (`TierA=1.0`, `TierB=1.5`, `TierC=3.0`), surfacing at most **5 focus cards** at a time.
- **Phase 2 — Recurring Cadences & Earned Autonomy:** Completing recurring nodes (`L017`, `L019`, `L184`, `L199`, `L258`, `L282`, `L290`, `AEO-06`, `UGC-01`, `UGC-06`) promotes them into idempotent PostgreSQL-backed `tokio` cron jobs (`workspace_id + node_id + period_key` unique idempotency constraint). Tier-B actions begin at **Level 1 (1-click approve)** and earn opt-in graduation to **Level 2 (Timed Auto-Approve)** or **Level 3 (Policy-Bounded Autopilot)** only after `>=15` consecutive approvals with `<10%` edit rate and `0` auditor vetoes, always subordinate to a global kill switch.

### 4.4 Recommended Rust Implementation Stack
| Subsystem | Recommended Rust Crates | Role in Checklist Engine |
|---|---|---|
| Crawl, HTML, Feeds & DNS | `reqwest`, `scraper`, `spider`, `robotstxt`, `sitemap`, `feed-rs`, `hickory-resolver` | Parallel Tier-A site/AEO/SSR/RSS/handle/tag/broken-link/SPF-DMARC probes (`t=0–18s`). |
| DAG, State & Job Loops | `petgraph`, `sqlx` (PostgreSQL), `tokio`, `cron`, `uuid` | Prerequisite DAG topological evaluation, idempotent cron loops, cryptographic audit receipts. |
| API, Streaming & Schemas | `axum` (SSE), `serde`, `serde_json`, `schemars` | Sub-60s SSE workspace hydration, JSON-LD emission & strict LLM structured-output validation. |

---

## 5. Audit Gaps, Constraints & Engineering Risks [Verified]
- **Unspidered external reference guides:** `marketing-checklist.md` links to 81 external URLs (including 12 `draft.dev/learn/*` guides and 10 `http://` links). This audit verified every file inside `/tmp/gtm-sources/startup-marketing-checklist` and performed targeted web checks on HARO/Connectively and 2026 AEO crawler standards rather than crawling all 81 external pages; exact live HTTP 404 link-rot ratios across third-party destinations were therefore not exhaustively probed.
- **Single-commit local clone:** The local repository contains 1 shallow commit (`f2a86d6`, `2021-11-08`), so pre-2021 changelog history was not inspected locally.
- **Platform ToS & Keyless Telemetry Ceilings:** Automated scraping of private Facebook/LinkedIn follower lists (`L034–L036`) or automated social following (`L018`) violates platform Terms of Service and must use official APIs, public web/review surfaces, or guided imports. Likewise, keyless onboarding cannot observe true GA4 conversions (`L278`) or live paid AI-engine citation share (`AEO-06`), strictly requiring `NotScored` disclosure until credentials are bound.
