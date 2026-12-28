# Audit: `EdoStra/Marketing-for-Founders` & Translation into Rust Daily Growth Missions

> **Epistemic Boundary:** Facts tagged **[Verified]** come directly from reading all four tracked files in `/tmp/gtm-sources/Marketing-for-Founders` (commit `590152f`) and 6 targeted web lookups. Design specs tagged **[Recommended]** are original product and Rust architecture proposals for our unified Marketing + GTM + AEO + SEO + UGC autopilot platform.

---

## 1. Repository Inventory, Governance & Retrieval Gaps **[Verified]**

- **Source & Popularity:** `https://github.com/EdoStra/Marketing-for-Founders` by Edoardo Stradella (`@e_stradella`), inspired by `goabstract/Marketing-for-Engineers` (`README.md:L451-L452`). Web search records **~7.4k stars** and **~699 forks**.
- **Complete File Inventory (4 tracked files, zero code/schemas):**
  - `README.md` (`454` lines, `37.8 KB`): 19 topic sections + 1 `About` section containing **270 external links** (**269 unique URLs**; `https://marketingexamples.com/content/reddit` is duplicated at `L247` and `L251`).
  - `CONTRIBUTING.md` (`29` lines): Enforces 1 PR per resource, firsthand usage notes, English-only media, **no shameless self-promotion**, and **no enterprise/agency-priced tools** (paid tools must offer individual/founder pricing).
  - `LICENSE.md` (`427` lines): **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**.
  - `.github/FUNDING.yml` (`15` lines): Ko-fi sponsorship (`marketingforfounders`).
- **Editorial DNA & Link Durability:** Unwrapping **18 Wayback Machine** (`web.archive.org`) snapshots used to preserve paywalled/moved newsletters reveals a strong bootstrapped B2B/dev-tool bias: `reddit.com` (`31` links), `mrrunlocked.com` (`26`), `growthunhinged.com` (`15`), `knowledge.gtmstrategist.com` (`15`), `posthog.com` + `newsletter.posthog.com` (`12`), `markepear.dev` (`9`), `marketingideas.com` (`6`), `x.com` (`6`), `marketingexamples.com` (`5`), `deployempathy.substack.com` (`5`), `lennysnewsletter.com` (`4`), and `newsletter.mkt1.co` (`4`). Notably, `L447` cross-links `coreyhaines31/marketingskills`.
- **CC BY-SA 4.0 Legal Constraint:** Because `README.md` is ShareAlike, our commercial platform **must not** bundle its curated prose or link list verbatim; instead, we treat its taxonomy as a blueprint and maintain an independently curated, telemetry-verified directory registry.
- **Retrieval & Scope Gaps:** The repository is a pure link aggregator with no inline playbooks or machine-readable datasets. We audited 100% of local repo files plus 6 targeted web searches (GitHub metadata, F5Bot, Show HN guidelines, Markepear, OpenPhone/Marketing Examples, April Dunford/MRR Unlocked, PostHog/Tally/Ethan Smith AEO). We did not scrape all 269 third-party destinations (many sit behind Substack/Medium paywalls or X/LinkedIn/Pinterest/Facebook login gates); external claims below are strictly restricted to verified repo text and retrieved search summaries.

---

## 2. Full Taxonomy of Founder-Led GTM Channels **[Verified]**

`README.md:L18-L37` organizes zero-to-1,000-user acquisition into **19 topic pillars**:

| # | Section (`README.md`) | Links | Primary Stage | Core Founder Pattern | Platform Automation Fit **[Recommended]** |
|---|---|---:|---|---|---|
| 1 | Places To Launch Your Startup (`L42-L122`) | 71 | `0 -> 100` | Launch boards, directories, LTD groups, 28 subreddits | Semi-auto asset kit + human submit (`CopyAndOpen`) |
| 2 | Product Hunt Launch (`L125-L133`) | 4 | `10 -> 100` | Pre-launch warmup, launch-day ops, follow-up | 14-day countdown mission pack + copy kit |
| 3 | Social Media Marketing (`L137-L162`) | 18 | `0 -> 1,000` | Build in Public (X/LinkedIn), social listening, TikTok/IG/Pinterest UGC | Intent stream + voice-checked draft queue |
| 4 | Sales & Cold Outreach (`L165-L194`) | 25 | `0 -> 100` | Early Customer Profile -> ICP, signal-based outbound, DMs, demos | Trigger watcher + personalized 1:1 draft review |
| 5 | SEO (`L197-L216`) | 13 | `100 -> 1,000` | Deferred early; use-case SEO, UGC SEO, AI pSEO, iOS ASO | Technical audit Day 1; pSEO unlocked post-PMF |
| 6 | LLM SEO, AEO, GEO (`L219-L235`) | 12 | `10 -> 1,000` | Immediate citation wins across ChatGPT/Claude/Perplexity/Gemini | Prompt probing + citation-surface missions |
| 7 | Marketing on Reddit (`L238-L258`) | 11 | `0 -> 1,000` | Anti-marketing storytelling, high-intent threads, Reddit SEO/AEO | Listening + anti-spam-gated human replies |
| 8 | Email Marketing (`L261-L276`) | 12 | `10 -> 1,000` | Behavior-based onboarding, trial-to-paid, feedback loops | Lifecycle templates + event-trigger specs |
| 9 | Content Marketing (`L279-L289`) | 9 | `10 -> 1,000` | Trend hijacking, PR, dev content, distribution checklists, lead magnets | Repurposing pipeline + distribution checklist |
| 10 | Ads (`L292-L305`) | 9 | `100 -> 1,000` | Competitor ad spying, Google/LinkedIn/FB/Reddit native meme ads | Spying & creative briefs; gated until unit econ |
| 11 | Influencer Marketing (`L308-L317`) | 6 | `100 -> 1,000` | Dev YouTube (Clerk), short-form UGC (Jenny AI), B2B creators (Lovable/n8n) | Creator discovery + brief generator |
| 12 | Affiliates & Referrals (`L320-L328`) | 5 | `100 -> 1,000` | Zero-upfront CAC word-of-mouth + social proof (Rewardful) | Program config + referral email missions |
| 13 | Free-Tool Marketing (`L331-L338`) | 4 | `10 -> 1,000` | Engineering-as-Marketing mini-tools for viral PR, backlinks & SEO | Interactive tool ideation + spec generator |
| 14 | Landing Pages, Messaging & Positioning (`L341-L364`) | 20 | `0 -> 100` | Clear who/what/why homepage, differentiation, social proof, pricing page | Automated tear-down + headline/hero A/B drafts |
| 15 | Pricing (`L367-L381`) | 8 | `10 -> 1,000` | WTP discovery, price testing, reverse trials, annual plan tactics | Pricing page audit + customer interview scripts |
| 16 | Conversion Rate Optimization (`L384-L392`) | 5 | `100 -> 1,000` | High-leverage CTA/paywall/above-the-fold A/B tests | Funnel diagnostics + micro-experiment backlog |
| 17 | Idea Validation (`L395-L407`) | 7 | `0 -> 10` | 2/20/200 & 7-Day validation, Reddit pain mining, pre-build discovery | Pre-launch problem-mining & interview missions |
| 18 | User Research (`L410-L432`) | 16 | `0 -> 1,000` | JTBD, Superhuman PMF survey, MaxDiff, 5 Michele Hansen scripts | Automated user-interview invite & script prep |
| 19 | Other Resources (`L435-L448`) | 12 | `0 -> 1,000` | GitHub SEO/README/stars, PostHog 0->1k, consumer 0->1k, AI skills | Repo README/SEO grader for dev-tool founders |

---

## 3. Deep-Dive Extraction of Core Founder Playbooks **[Verified]**

### 3.1 Launch Directories & Communities (`README.md:L42-L133`)
- **Launch Platforms (`11`):** BetaList, Fazier, Uneed, Microlaunch, Peerlist, Indie Hackers (`/products`), Hacker News (`Show HN`), Product Hunt, SideProjectors, LaunchIgniter, PeerPush.
- **Software Directories (`14`):** Toolfolio, toools.design, OpenAlternative, LibHunt, SaaSHub, SaaS Genius, G2, TrustPilot, Capterra, There's An AI For That, AlternativeTo, SourceForge, Softonic, TrustMRR. *(Plus external lists at `L120`: Sandra's launch spreadsheet and `best-of-ai/ai-directories`.)*
- **Lifetime Deal (LTD) Channels (`14`):** 10 marketplaces (AppSumo, RocketHub, StackSocial, SaaS Mantra, Prime Club, SaasZilla, SaaSPirate, ProductCanyon, Dealmirror, Dealify) and 4 Facebook groups (Saas Warrior, LTD Hunt, KEN Moo, Lifetimo).
- **Launch Subreddits (`28`, `L90-L118`):** Explicitly prefixed *"always check the rules before posting anything"*; **11 encode mandatory flair/day constraints**:
  - *Day-gated:* `r/webdev` (`"Showoff Saturday"`), `r/iOSProgramming` (`"App Saturday"`).
  - *Flair-gated:* `r/selfhosted` (`"Product Announcement"`), `r/indiehackers` (`"Self Promotion"`), `r/iosapps` (`"Dev - Self Promotion"`), `r/BuyFromEU` (`"European Product"`), `r/developersIndia` (`"I made this"`), `r/androidapps` (`"Self Promotion"`), `r/TheFounders` (`"Show"`), `r/apps` (`"App"`), `r/chrome_extensions` (`"Self Promotion"`).
  - *General/vertical launch subs (`17`):* `r/SideProject`, `r/Startup_Ideas`, `r/InternetIsBeautiful`, `r/roastmystartup`, `r/alphaandbetausers`, `r/saasbuild`, `r/buildinpublic`, `r/scaleinpublic`, `r/ShowMeYourSaaS`, `r/MVPLaunch`, `r/macapps`, `r/LaunchMyStartup`, `r/ProductHunters`, `r/startups_promotion`, `r/TestMyApp`, `r/ProductivityApps`, `r/ShowYourApp`.
- **Product Hunt & Show HN Mechanics:** `README.md:L125-L133` highlights PH as high-effort/high-upside (requiring prep, promotion, follow-up via Tibo, Lenny, Genesys, Olena Bomko workbooks). Verified `Show HN` guidelines and Markepear's dev-tool HN guide (`L121`) require: (a) an interactive artifact runnable immediately without signup/paywall/waitlist, (b) plain factual copy using the `Problem -> Obvious Solution -> Why It Falls Short -> Our Approach` arc with zero marketing superlatives, (c) **6–8 hours** of live founder Q&A availability, and (d) zero vote solicitation.

### 3.2 Community & Intent Listening Tactics (`L137-L162`, `L238-L258`)
- **Reddit's Dual Leverage (Users + AEO):** `L239-L241` explicitly notes both humans and LLMs rely on Reddit to bypass SEO spam, while Redditors have *"an almost supernatural ability to detect marketing"* and downvote/ban sneaky self-promotion. Verified case studies linked in the repo (OpenPhone's $0-budget first 1,000 customers by Daryna Kulya; Marketing Examples' value-first rule; Storytelling hack; Rewardful; HackTheAlgo's Reddit SEO) converge on leading with complete standalone answers/stories, owning a niche subreddit, and earning citations that feed Google & AI answers.
- **High-Intent Social Listening Stack (`L152-L157`):** Tracks bottom-of-funnel (BOFU) keywords (`alternative to X`, competitor complaints, problem queries) across Reddit, Hacker News, Lobsters, and X/LinkedIn using tools like **F5Bot** (verified: free tier tracks up to 5 keywords with ~2h email alerts; paid tiers add instant webhooks/Slack/API), paired with Simple Analytics' first-100 listening workflow and MRR Unlocked's social-listening pipeline.
- **Build in Public (`L140-L151`):** Personal founder profiles on LinkedIn and X sharing behind-the-scenes lessons, product updates, and domain expertise (Failory, MRR Unlocked, Markepear, Growth Unhinged, GTM Strategist, Dagobert Renouf), optionally reverse-engineering top posts via SuperX analytics.

### 3.3 Positioning, Messaging, Validation & Research Frameworks (`L165-L194`, `L341-L432`)
- **Early Customer Profile -> ICP (`L170-L174`):** Start with an **Early Customer Profile** (GTM Strategist) before rigid enterprise ICPs, then refine via PostHog/MRR Unlocked early-customer analysis.
- **Positioning & Homepage Architecture (`L342-L363`):** Fixes the #1 failure mode—websites failing to state *who it is for, what it does, and why it is better*—via April Dunford's positioning quickstart (Lenny's Newsletter), Growth Unhinged's positioning/differentiation guides, Markepear's dev-tool value propositions, and MKT1/ConversionFactory/MRR Unlocked homepage & pricing page frameworks.
- **Pre-Build Validation & Continuous Research (`L395-L432`):** 2/20/200 and 7-Day validation frameworks, Reddit problem-mining (`scratch-their-itch`), Jason Cohen's validation cold email, Superhuman's PMF engine, MaxDiff prioritization, JTBD switch interviews, and **Michele Hansen's 5 lifecycle scripts** (Discovery, New Customer, Happy Customer, Churned Customer, Feature Request).

### 3.4 Zero-to-One Growth Playbooks & Compounding Loops (`L165-L338`, `L435-L448`)
1. **`0 -> 10` (Manual & Unscalable):** Validate pain via Reddit/interviews, send hyper-targeted founder cold emails/DMs (ConvertKit, Tally, PostHog manual onboarding), and ship crisp homepage positioning before scaling traffic.
2. **`10 -> 100` (Launch Wave + Listening + AEO Quick Wins):** Sequence directory/launch-platform submissions + Show HN + Product Hunt; run daily BOFU social listening on Reddit/HN/X; publish Build-in-Public updates; capture early **AEO/GEO** visibility (`L220`: *"you can get mentioned by a citation tomorrow and start showing up immediately, even if you're an early-stage startup"* — Tally, Vercel, PostHog, Ethan Smith).
3. **`100 -> 1,000` (Compounding Loops):** Launch **Free Mini-Tools** ("Engineering as Marketing", `L331-L338`) for backlinks/PR, layer **Use-Case / UGC / AI Programmatic SEO** (`L207-L209`), add behavior-based lifecycle emails (`L264-L275`), partner with niche YouTube/short-form creators (`L312-L316`), enable B2B referral/affiliate loops (`L320-L327`), and only then layer selective paid ads (`L292-L305`).

---

## 4. Translating Founder Tactics into Rust "Daily Growth Missions" **[Recommended]**

Rather than dumping 269 links on a technical founder, our Rust backend compiles `BrandDna` + current `TractionStage` into **1–3 high-ROI "Daily Growth Missions"** surfaced in a Linear-style triage queue (`Approve`, `Copy & Open`, `Snooze`, `Skip`), taking **< 15 minutes/day**.

### 4.1 Stage-Gated High-ROI Mission Catalog

| Mission ID | Repo Pillar Grounding | Stage Gate | Cadence / Trigger | Rust Autopilot Prep | Human Action (`DispatchMode`) |
|---|---|---|---|---|---|
| `M01_DIR_SUBMIT` | Places to Launch (`L42-L88`) | `0->100` | Daily (1–2/day until catalog complete) | Pre-fills tagline, 3 description lengths, screenshots, UTM link, JSON-LD check | `CopyAndOpen` (founder submits; avoids CAPTCHA/ToS violations) |
| `M02_INTENT_REPLY` | Social Listening + Reddit (`L152-L157`, `L238-L258`) | `0->1,000` | Real-time polling (HN Firebase / RSS / Reddit OAuth) | Scores BOFU intent, checks 90/10 ratio & cooldown, drafts value-first answer | `CopyAndOpen` (zero auto-post on Reddit/HN) |
| `M03_SUBREDDIT_LAUNCH` | Launch Subreddits (`L90-L118`) | `0->100` | Day/flair-matched schedule (e.g., Sat for `r/webdev`) | Enforces flair, day-of-week window, storytelling template, self-promo cap | `CopyAndOpen` (founder posts & stays online to reply) |
| `M04_SHOW_HN_PACK` | HN Launch (`L52`, `L121`) | `10->100` | One-shot when live interactive demo URL passes check | Verifies no-paywall demo, rewrites in Markepear 4-step arc, strips hype | `HumanChecklist` (requires 6–8h calendar lock) |
| `M05_BIP_POST` | Build in Public (`L140-L151`) | `0->1,000` | 3x/week from git commits/changelogs/metrics | Extracts real shipped diffs/milestones -> X & LinkedIn founder drafts | `OneClickSchedule` (API-permitted on founder's OAuth X/LI) |
| `M06_SIGNAL_DM` | Cold Outreach (`L165-L194`) | `0->100` | Daily cap (max 5/day) on verified trigger events | Enriches ICP match + trigger quote -> 3-sentence non-salesy email/DM | `ApproveToSend` / `CopyAndOpen` |
| `M07_AEO_CITATION_GAP` | LLM SEO / AEO (`L219-L235`) | `10->1,000` | Weekly prompt probe diff | Identifies buyer prompts citing rivals on Reddit/G2/SaaSHub/docs | Generates `M01` + `M02` + comparison-page PR missions |
| `M08_HERO_POSITIONING` | Positioning & CRO (`L341-L392`) | `0->100` | Triggered on onboarding or conversion dip | Audits who/what/why clarity + pricing page DNA -> concrete diff PR | `ApprovePr` |
| `M09_JTBD_INTERVIEW` | Idea Val & Research (`L395-L432`) | `0->1,000` | Triggered by signup/activation/churn webhook | Selects matching Hansen script (New/Happy/Churned) + personalized invite | `ApproveToSend` |
| `M10_MINI_TOOL_SHIP` | Free-Tool Marketing (`L331-L338`) | `100->1,000` | Monthly growth sprint | Mines top search/Reddit micro-problems -> scopes single-page free tool | `ExportSpec` (hands off to coding agent) |

### 4.2 Core Rust Domain Model & Deterministic Policy Pipeline

```rust
use chrono::{DateTime, Utc, Weekday};
use serde::{Deserialize, Serialize};
use url::Url;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, Hash)]
pub enum Platform {
    Reddit, HackerNews, IndieHackers, ProductHunt, FacebookGroup, Directory, X, LinkedIn, Email,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum TractionStage { ZeroToTen, TenToHundred, HundredToThousand }

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum DispatchMode {
    /// Hard policy for Reddit, HN, Indie Hackers, FB LTD groups: never auto-post.
    CopyAndOpen { require_founder_presence_hours: u8 },
    /// Allowed only on founder-owned OAuth channels (X, LinkedIn, Email) after approval.
    ApiAfterApproval,
    /// Opens a Git PR / landing-page diff for technical founder review.
    CodePrDraft,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DailyMission {
    pub id: String,
    pub code: String,                  // e.g., "M02_INTENT_REPLY", "M03_SUBREDDIT_LAUNCH"
    pub stage_gate: TractionStage,
    pub platform: Platform,
    pub dispatch: DispatchMode,
    pub source_signal_url: Option<Url>,// e.g., matched Reddit/HN thread URL
    pub estimated_minutes: u8,         // kept <= 15 min for spoonfed daily execution
    pub draft: DraftPayload,
    pub verdict: GuardrailVerdict,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommunityRulebook {
    pub platform: Platform,
    pub community_id: String,          // e.g., "r/webdev", "show_hn"
    pub allowed_weekdays: Vec<Weekday>,// e.g., [Weekday::Sat] for Showoff Saturday / App Saturday
    pub required_flair: Option<String>,// e.g., Some("Showoff Saturday")
    pub allow_product_link: bool,
    pub min_cooldown_hours: u32,       // per-community posting/mention cooldown
    pub require_live_demo_no_gate: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DraftPayload {
    pub title: Option<String>,
    pub body: String,
    pub mentions_own_product: bool,
    pub includes_founder_disclosure: bool,
    pub target_url: Option<Url>,
    pub cited_proof_ids: Vec<String>,  // must resolve to verified BrandDna proof nodes
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub enum GuardrailVerdict {
    Ship { voice_score: u8, warnings: Vec<String> },
    Fix { violations: Vec<PolicyViolation> },
    Block { hard_violations: Vec<PolicyViolation> },
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub enum PolicyViolation {
    AutoPostForbiddenOnPlatform(Platform),
    WrongWeekday { allowed: Vec<Weekday> },
    MissingRequiredFlair(String),
    SelfPromoRatioExceeded { promo_pct: u8, max_pct: u8 },
    CommunityCooldownActive { retry_after: DateTime<Utc> },
    NearDuplicateCopyDetected { prior_mission_id: String, simhash_distance: u32 },
    MissingFounderDisclosure,
    MarketingFluffDetected(Vec<String>),
    UnverifiedMetricClaim(String),
    ShowHnInteractiveCheckFailed(String),
    VoteSolicitationDetected,
}

/// Deterministic pre-queue policy gate: hard violations return Block; soft tone/dup issues return Fix.
pub fn enforce_dispatch_mode(platform: Platform, requested: DispatchMode) -> Result<DispatchMode, PolicyViolation> {
    match (platform, requested) {
        (Platform::Reddit | Platform::HackerNews | Platform::IndieHackers | Platform::FacebookGroup | Platform::ProductHunt,
         DispatchMode::ApiAfterApproval) => Err(PolicyViolation::AutoPostForbiddenOnPlatform(platform)),
        (_, mode) => Ok(mode),
    }
}
```

### 4.3 Strict Anti-Spam & Authentic Brand-Voice Guardrails (Rust Enforcement)

All community and outreach missions **must pass** a deterministic Rust guardrail chain (`evaluate_mission`) before entering the user's daily queue—LLM self-checking is treated as advisory only, never authoritative:

1. **Zero-Autopost Platform Lock (`Hard Block`):** `Reddit`, `HackerNews`, `IndieHackers`, `FacebookGroup`, and `ProductHunt` are compile-time mapped to `DispatchMode::CopyAndOpen`. Our platform **never** stores Reddit/HN posting bots, automates upvotes, or coordinates comment rings (preventing permanent domain/account bans and respecting `Show HN` anti-manipulation rules).
2. **Community Rulebook & Flair/Day Gate (`Hard Block`):** Before generating a Reddit launch mission, the scheduler checks `CommunityRulebook`: `r/webdev` and `r/iOSProgramming` missions only unlock on Saturdays; flair-gated subs inject the exact verified flair badge into the UI card (`"Product Announcement"`, `"Dev - Self Promotion"`, etc.) and force a 1-click live sidebar-rule confirmation link so stale rules never burn a founder's account.
3. **90/10 Value-to-Promotion Ledger (`Hard Block`):** Persisted in Postgres/SQLite per workspace + platform. Every logged community reply is tagged `mentions_own_product: bool`. If trailing 30-day promotional replies exceed **10%** (or `> 2` mentions in any single subreddit within 14 days), the engine automatically switches `M02_INTENT_REPLY` into **Pure-Helpfulness Mode** (`mentions_own_product = false`, zero links)—building authentic karma and domain authority while preventing spam flags.
4. **Mandatory Transparent Disclosure & Anti-Astroturfing (`Hard Block`):** Whenever `mentions_own_product == true` on Reddit, HN, or Indie Hackers, a deterministic regex/AST check verifies explicit first-person affiliation (e.g., *"Full disclosure: I'm the founder/builder of X"*). Multi-account persona rotation or pretending to be a random "happy user" is prohibited by architecture (single verified founder identity per workspace).
5. **Cross-Thread Deduplication (`Fix` -> `Block`):** Every outbound draft is fingerprinted with 64-bit SimHash over normalized 3-grams (`simhash` / `ngram` in Rust). Any draft within Hamming distance `<= 6` of a post sent in the past 60 days is rejected so founders never paste templated replies across subreddits or X threads.
6. **Show HN Live-Artifact Preflight (`Hard Block`):** Before unlocking `M04_SHOW_HN_PACK`, an async `reqwest` probe verifies the target URL returns HTTP `200`, is not a pure waitlist/login redirect wall, and includes a clear interactive path or public repo; the copy linter rejects `"game-changing"`, `"revolutionary"`, `"AI-powered disruption"`, and any phrase asking readers to upvote.
7. **Authentic Brand-Voice & Anti-Slop Verifier (`Fix` / `Block`):** Compiles directly from `BrandDna`:
   - **Banned-Lexicon Scanner (`aho-corasick`):** Flags AI/marketing clichés (*"delve"*, *"unleash"*, *"supercharge"*, *"elevate"*, *"seamless"*, *"10x your workflow"*, excessive emojis/em-dashes) with stricter thresholds on HN/Reddit (`max_marketing_terms = 0`) than LinkedIn.
   - **Fact & Proof Grounding (`UnverifiedMetricClaim`):** Regex-extracts numeric claims (`%`, `$`, `x`, user counts) from every draft and cross-checks them against `BrandDna.verified_proof_nodes` (or live telemetry connectors). Unbacked numbers trigger `Block`, eliminating hallucinated social proof.
   - **Founder Cadence & Specificity Score:** Computes sentence-length variance, first-person technical concreteness (references to actual trade-offs, architecture, or failure modes pulled from founder notes/git diffs), and requires `voice_score >= 80` before surfacing `Ship`.

---

## 5. High-Leverage Architecture Takeaways for Our Rust Platform **[Recommended]**

- **Unify Community Listening with AEO/GEO:** `Marketing-for-Founders` highlights the exact bridge our platform should exploit: helpful Reddit threads (`L239`), software directories (`L58-L72`), and comparison assets are the fastest Day-1 citation surfaces for ChatGPT, Claude, and Perplexity (`L220`). One verified `M02_INTENT_REPLY` or `M01_DIR_SUBMIT` mission simultaneously drives direct users *and* trains AI retrieval layers.
- **Stage-Gate Noise Out of Day 1:** Follow `README.md:L198` (*"Should you focus on SEO in the early days? Probably not"*) and `L295` (ads burn budget early). Default new `ZeroToTen` workspaces to **Positioning (`M08`), Validation/Research (`M09`), Launch Kits (`M01`/`M03`), and High-Intent Listening (`M02`)**, unlocking Programmatic SEO (`M10`), Influencer workflows, and Paid Ads only when verified activation/retention milestones are met.
- **Build Native Rust Ingestion Instead of Wrapping F5Bot:** Replicate F5Bot's verified value proposition natively in Rust via a Tokio background worker polling Hacker News Algolia/Firebase APIs, Lobsters RSS, and official Reddit/X APIs (respecting per-provider rate limits via `governor`), filtering noise through an embedding/BM25 BOFU intent classifier (`alternative to`, `looking for`, `how do you handle`, `tired of <competitor>`) before drafting 1–3 curated daily missions.
- **Keep Directory Metadata Fresh via Telemetry, Not Static Markdown:** Because static awesome-lists drift (evidenced by 18 Wayback links and 1 duplicate URL in `README.md`), maintain our own clean-room `DirectoryRegistry` in Postgres with automated monthly `reqwest` health checks (HTTP status, submission URL liveness, pricing tier free vs. paid, Domain Rating/AEO citation frequency, and user-reported traffic yield) so founders only spend time on living, high-ROI launch surfaces.
