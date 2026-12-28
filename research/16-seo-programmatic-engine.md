# Architecture Blueprint: Technical SEO & Programmatic SEO Engine (`crates/gtm-seo`)

> **Epistemic Boundary:** Facts tagged **[Verified]** are grounded directly in local repository audits ([07-repo-coreyhaines-marketingskills.md](file:///Users/benjaminkloes/GTM/research/07-repo-coreyhaines-marketingskills.md), [08-repo-aaron-marketing-skills.md](file:///Users/benjaminkloes/GTM/research/08-repo-aaron-marketing-skills.md), [09-repo-ai-marketing-claude.md](file:///Users/benjaminkloes/GTM/research/09-repo-ai-marketing-claude.md)) and primary files inspected under `/tmp/gtm-sources/`. All Rust crate architectures, traits, SQLite schemas, and MVP plans are **[Recommended]** engineering specifications for our autopilot GTM platform.

---

## 0. Grounded Evidence Baseline & Crate Boundaries

| Source Asset Inspected (**[Verified]**) | Key Proven Mechanics & Defect Lessons | Direct Design Mandate for `crates/gtm-seo` |
|---|---|---|
| `marketingskills` (`seo-audit`, `programmatic-seo`, `content-strategy`, `competitors`, `schema`, `seo-operator.md`, `implementation-platforms.md`, `tools/integrations/*.md`) | 12 pSEO playbooks; 5-tier data defensibility; 1-page-per-query anti-cannibalization; Information-Gain gate; `60/30/10` editorial mix; Google rich-result retirements (`FAQPage` May 7, 2026; `HowTo` Sep 2023; `WebSite/SearchAction` Nov 2024); static HTML misses JS-injected JSON-LD; Webflow/WP/Shopify/GSC/GitHub REST limits. | Enforce 1:1 query ownership, Information-Gain & Tier-5 hard checks, rich-result deprecation warnings, optional headless fallback for SPAs, and rate-limited CMS adapters with PR/draft default. |
| `aaron-marketing-skills` (`_http.py`, `onpage.py`, `robots.py`, `sitemap.py`, `linkgraph.py`, `schema_lint.py`, `indexpush.py`, `programmatic.md`, `content-decay-signals.md`) | Connect-time DNS IP pinning SSRF defense; `<script>`/`<style>`/`<noscript>`/`<template>`/`<svg>`/`<title>` text stripping; RFC 9309 `*`/`$` robots precedence + AI-bot matrix; sitemap caps (depth 8, 200 files, 25 MB); power-iteration PageRank (`alpha=0.85`); `>30%` N-gram collision dedup; 5-weight composite decay score; dry-run-first `IndexNow` (`<=10k` URLs, `retries=1`). | Port 100% of crawling, linting, graph math, N-gram dedup, and decay scoring into deterministic Rust; keep `Unknown` metrics `NOT_SCORED` and gate all external writes behind human approval. |
| `ai-marketing-claude` (`analyze_page.py`, `competitor_scanner.py`, `market-seo`, `market-competitors`) | Concrete before/after patch UX; `/vs/` & `/alternatives/` 8-section layouts. **Defects to avoid:** `ssl.CERT_NONE` disabled TLS, raw `<script>` counted as words, conflicting score scales, broken CLI flags. | Strict `rustls` TLS verification, clean visible-text tokenizer, unified `0..=100` scoring, and typed `ConcretePatch` diff objects instead of loose Markdown advice. |

**Crate Layout (`[Recommended]`):** `crates/gtm-seo` sits alongside `gtm-core` (shared `BrandDna`, `VerifiedProof`, `ApprovedMutation` capability tokens), `gtm-lint` (18-pattern AI-slop + claim verifier), and `gtm-aeo` (AI-search prompt telemetry). Modules: `audit/`, `planner/`, `pseo/`, `publish/`, `decay/`, `store/`.

---

## 1. High-Speed Async Rust Site Auditor (`crates/gtm-seo/src/audit/`)

**[Recommended]** Zero-GIL async crawler built on `tokio`, `reqwest` (`rustls-tls`, `gzip`, `brotli`), `hickory-dns`, `governor`, `scraper` (`html5ever`), `url`, `quick-xml`, `flate2`, `petgraph`, and `similar`.

### 1.1 SSRF-Safe Fetcher & SPA Fallback
1. **Transport Safety:** Resolve DNS via `hickory-dns` before opening sockets; reject loopback, RFC 1918, link-local, CGNAT, and IPv6 ULA targets on **every** redirect hop (`<= 5` hops, tracking full `301/302/307/308` chain) using `reqwest::redirect::Policy::none()` + manual hop validation (porting `_http.py` **[Verified]**). Strict `rustls` cert verification (no `CERT_NONE`).
2. **Concurrency & Politeness:** Bounded `tokio::sync::Semaphore` (`default: 16` in-flight) + per-host `governor::RateLimiter` honoring `Crawl-delay`, hard `25 MB` post-decompression body budget, `Content-Type` HTML guard (skip parsing non-HTML 200s like PDFs/JSON per `onpage.py` **[Verified]**), and strict **data-not-instructions** boundary (scraped HTML never enters raw system prompts).
3. **JS/SPA Detection:** Static `reqwest` covers fast path; if `visible_word_count < 150` AND root contains SPA mount markers (`#__next`, `#root`, `<div id="app">`) OR `jsonld_blocks == 0` on CMS-detected domains (`Yoast`/`RankMath`/`AIOSEO`), flag `RenderMode::NeedsJsVerification` and optionally invoke a pluggable `JsRenderer` (`chromiumoxide` or Firecrawl) — solving `seo-audit`'s static JSON-LD blindspot **[Verified]**.

### 1.2 Deterministic Single-Pass Page & Site Extraction
| Audit Dimension | Exact Deterministic Checks (`scraper` + `url`) | Severity / Rule Basis |
|---|---|---|
| **HTTP & Payload** | Status code, full redirect chain/loops, TTFB ms, compressed + decoded byte size (`>2 MB` HTML warn), `X-Robots-Tag`, HTTPS + HSTS + mixed-content URLs. | `technical-seo.md` **[Verified]** |
| **Canonicals & Hreflang** | Resolve `<link rel="canonical">` via `url::Url::join(final_url)`; check self-reference, HTTP->HTTPS, `www`/trailing-slash consistency, canonical-vs-`noindex` conflicts, and reciprocal `hreflang` + `x-default` across crawled locales. | `technical-seo.md`, `onpage.py` **[Verified]** |
| **Meta, OG & Twitter** | `<title>` (unique, `50..=60` chars, H1 alignment), `<meta name="description">` (`150..=160` chars), `<meta name="robots">`, `tdm-reservation`, `viewport`, `og:{title,description,image,url,type}`, `twitter:{card,title,image}` (supporting both `name=` and `property=`). | `on-page-and-content.md`, `onpage.py` **[Verified]** |
| **Heading Tree & Words** | Ordered `H1..H6` AST: enforce exactly one `H1`, flag skipped levels (`H1->H3`), empty headings. Compute visible word count by skipping `script, style, noscript, template, svg, title` subtrees (fixing `analyze_page.py` **[Verified]**). | `onpage.py`, `ai-marketing-claude` **[Verified]** |
| **Images** | Alt-text coverage ratio (`missing_alt`, `empty_alt` excluding `role="presentation"` / `aria-hidden="true"`), filename hygiene, `loading="lazy"`, `srcset` responsiveness, modern format (`webp`/`avif`) ratio. | `on-page-and-content.md` **[Verified]** |
| **`robots.txt` & Sitemaps** | Custom RFC 9309 `*`/`$` matcher (longest match wins; `Allow` beats `Disallow` on tie) + 14-token 4-class AI-bot audit (`OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`, `ChatGPT-User`, `GPTBot`, `ClaudeBot`, `Google-Extended`, etc.). Recursive `<sitemapindex>` + `.xml.gz` + `/llms.txt` walker capped at depth `8`, `200` child files, `25 MB` decoded, flagging `>50,000` URLs/file and sampling `>=1` URL per path template for 4xx/5xx/redirect leaks. | `robots.py`, `sitemap.py`, `check-ai-crawlers.mjs`, `technical-seo.md` **[Verified]** |
| **JSON-LD Validator** | Parse all `<script type="application/ld+json">`, flatten `@graph` + top-level arrays; validate required/recommended fields across 13 Schema.org types (`Article`, `BlogPosting`, `Product`, `Offer`, `SoftwareApplication`, `Organization`, `BreadcrumbList`, `LocalBusiness`, `Event`, `VideoObject`, `Recipe`, `FAQPage`, `HowTo`), ISO-8601 dates, absolute URLs; emit deprecation advisories for retired Google rich results (`FAQPage`, `HowTo`, `SearchAction`) and detect Microdata/RDFa fallback. | `schema_lint.py`, `schema/SKILL.md` **[Verified]** |
| **Internal Link Graph** | Build directed `petgraph::DiGraph` over crawled canonical URLs (deduping self-loops & parallel edges). Flag broken internal `4xx/5xx` links, redirect-hopping internal links, orphans (`in_degree == 0 && depth > 0`), deep pages (`depth > 3`), and compute power-iteration internal PageRank (`alpha = 0.85`, `max_iter = 100`, `tol = 1e-6`). | `linkgraph.py` **[Verified]** |

### 1.3 Actionable HTML & Git PR Diff Generator
Following `seo-operator.md` (*"The output is changes to the site"*) **[Verified]**, every audit finding emits a typed `AuditPatch`:
- **HTML Mode (CMS / Hosted sites):** Uses `scraper` CSS selectors to capture exact verbatim `before_html` (e.g., `<title>Home</title>`, missing `<link rel="canonical">`, broken `<a href>`, or `<script type="application/ld+json">` injection block) and synthesizes deterministic `after_html` + unified diff via `similar::TextDiff`.
- **Repo PR Mode (Next.js / Astro / Hugo / Markdown):** Maps URL path `/docs/foo` -> repo file via configured route globs (`content/**/*.mdx`, `app/**/page.tsx`, `public/robots.txt`), patches frontmatter/head metadata/links deterministically, runs repo build/lint check, and stages a single-click PR branch.

---

## 2. Keyword, Intent & Topic Cluster Planner (`crates/gtm-seo/src/planner/`)

**[Recommended]** Converts versioned `BrandDna` (ICP, JTBD Four Forces, competitors, product features, `proof_vault`) + optional GSC/keyword CSV/API imports into a deduplicated, cannibalization-free roadmap.

1. **Brand DNA -> Pillar & Cluster Expansion:** Extracts 3–5 product/audience/competitor pillars (`content-strategy/SKILL.md` **[Verified]**), expands seed terms via buyer-stage modifier matrices (**Awareness:** `what is`, `how to`, `guide to`; **Consideration:** `best`, `vs`, `alternatives`, `comparison`; **Decision:** `pricing`, `reviews`, `demo`; **Implementation:** `templates`, `examples`, `setup`, `integration`), and tags each node `Searchable | Shareable | Both` targeting a configurable `60/30/10` mix.
2. **Strict Non-Fabricating Scoring:**
   - *Keyword Opportunity* (`keyword-research/SKILL.md` **[Verified]**): `score = (monthly_volume * intent_weight) / max(difficulty, 1.0)` with `intent_weight` `{Informational: 1.0, Navigational: 1.0, Commercial: 2.0, Transactional: 3.0}`. If `monthly_volume` or `difficulty` is missing, emit `ScoreState::NotScored { missing_fields }` — never coerce `Unknown` to `0` or substitute Wikimedia attention proxies as volume.
   - *Editorial Priority* (`content-strategy/SKILL.md` **[Verified]**): `priority = 0.40*CustomerImpact + 0.30*ContentMarketFit + 0.20*SearchPotential + 0.10*ResourceFeasibility` (all `0..=10`).
   - *Competitor Gap & Information-Gain Gate:* Diffs competitor sitemaps weekly (`seo-operator.md` **[Verified]**) to find missing commercial/comparison/integration topics, scoring gap lift by `competitor_coverage_count * intent_weight * brand_fit`. Blocks any candidate from entering `Planned` without a non-empty `information_gain_thesis` referencing `BrandDna::proof_vault`, proprietary data, or a working tool/template.
3. **Anti-Cannibalization Engine (3-Layer Check):** Enforces `seo-operator.md`'s invariants (*1 primary query per page; `<=1` page per query*) **[Verified]**:
   - *Exact/Stemmed Query Lock:* Normalizes query (lowercase, stopword/punctuation fold, singularize) against `query_map` (`UNIQUE(project_id, normalized_query)`).
   - *Semantic Collision Check:* Computes token Jaccard + optional embedding cosine similarity across existing titles/H1s/target queries in the same intent bucket; similarity `>= 0.85` flags `CannibalizationConflict::SemanticOverlap`.
   - *Live GSC Split Detector:* Scans 28-day `(query, page)` rows; if `>= 2` URLs each receive `>= 20%` of impressions on the same query with average position `> 3`, auto-queues a `MergeAnd301` or `ReTargetSecondary` remediation task.

---

## 3. Programmatic SEO (pSEO) Factory (`crates/gtm-seo/src/pseo/`)

**[Recommended]** Compiles structured, defensible datasets into high-utility, interlinked pages while deterministically blocking thin/doorway content before publish.

### 3.1 Typed Dataset Schemas & Data Defensibility Gate
Grounds the 6 priority SaaS/B2B playbooks from `programmatic-seo/SKILL.md` and `page-play-builder/references/programmatic.md` **[Verified]** in Rust enums (`PseoRecord`) backed by strict JSON Schema validation:
1. **`Alternative`** (`/alternatives/{competitor_slug}`): centralized competitor dossier (`as_of_date`, verified pricing/feature rows tagged `Observed | NotListed | ConfirmedAbsent` — enforcing `competitors/SKILL.md`'s *"not observed != doesn't have"* rule **[Verified]**), switcher pain points, honest "stay with X if..." criteria, migration steps, switcher proof.
2. **`Integration`** (`/integrations/{partner_slug}`): real triggers, actions, auth method, setup steps, concrete combined workflows, API/webhook specs (rejects vaporware records with `< 2` verified capabilities).
3. **`UseCase`** (`/for/{persona_slug}`): target role/industry, JTBD, workflow before/after, relevant feature bindings, segment proof from `BrandDna::proof_vault`.
4. **`Comparison`** (`/compare/{a}-vs-{b}`): references two canonical competitor/self records (single source of truth so pricing updates propagate automatically), dimension matrix, scenario verdicts.
5. **`Template`** (`/templates/{template_slug}`): downloadable/copyable asset payload (Markdown/JSON/CSV/embed), live preview metadata, customization instructions, product-upgrade callout.
6. **`Glossary`** (`/glossary/{term_slug}`): `<= 30`-word answer-first definition (aligned with GEO/AEO extractability **[Verified]**), technical mechanics, worked example, related terms (1.47x backlink multiplier per `content-strategy/SKILL.md` **[Verified]**).

**5-Tier Defensibility Gate (`programmatic.md` **[Verified]**):** Every dataset declares `DataTier::{Tier1ProductGenerated, Tier2ProductDerived, Tier3UgcCustomer, Tier4LicensedPartner, Tier5PublicScraped}`. A pure `Tier5PublicScraped` dataset with `has_editorial_synthesis == false && has_interactive_tool == false` is **hard-blocked** at plan time (`PseoGateError::CommodityTier5Blocked`).

### 3.2 Blueprint Compiler, Anti-Thin Originality Gate & Link Graph Injection
- **Structured Blueprint & Conditional Rendering:** Each record compiles via Tera/MiniJinja into `Intro -> EvidenceBlock (per-row tables/metrics/code/assets) -> DecisionSection -> ContextualFaq -> IntentCta` + `@graph` JSON-LD (`BreadcrumbList` + type-specific schema). Empty optional fields hide their section cleanly; if LLM prose shaping is enabled, prompts receive **only** the row JSON + `BrandDna::proof_vault` and post-check rejects any numeric claim or quote absent from inputs (`programmatic.md`, `copy-editing` **[Verified]**).
- **Deterministic Anti-Thin & Similarity Gate (runs across full category batch before staging):**
  1. *Minimum Unique Substance:* `unique_body_words >= 300` (excluding global nav/footer boilerplate) AND `evidence_block_facts >= 3`.
  2. *Corpus N-gram Collision Check (`programmatic.md` **[Verified]**):* Indexes all 5-grams and 7-grams across same-playbook pages; any non-boilerplate phrase appearing in `> 30%` of pages fails the gate and triggers deterministic rotation across `8..=15` registered semantic slot variants (or P0/P1/P2 remediation report).
  3. *Pairwise MinHash / SimHash Check:* 128-perm MinHash over 5-word shingles; any pair with estimated Jaccard `>= 0.65` is rejected or downgraded to `IndexPolicy::NoIndex`.
  4. *AI-Slop Gate:* Calls `gtm-lint` (18 structural patterns, 6 banned AI tells, em-dash density `> 1 / 200` words; requires score `>= 90` or triggers capped 3-round refinement per `humanizer-slop.md` **[Verified]**).
- **Selective Indexation & Automatic Internal-Link Injection:**
  - Low-demand/borderline rows emit `meta robots="noindex,follow"` and stay out of sitemaps; indexable rows split into per-playbook XML sitemaps (`<= 50,000` URLs, `<= 50 MB` uncompressed) and default to **phased batch rollout** (top `20–50` highest-priority pages first per `implementation-platforms.md` **[Verified]**).
  - *Link Injector:* Generates (a) Category Hub (`/{playbook}/`) linking all indexable spokes, (b) Breadcrumb back-link to Hub, (c) `4–6` related-spoke cross-links ranked by shared tag/taxonomy cosine similarity (avoiding linear chains), and (d) `>= 3` contextual inbound link patches targeting existing high-PageRank site pages (`seo-operator.md` **[Verified]**), then runs `audit::linkgraph` in-memory to assert `orphans == 0 && max_click_depth <= 3`.

---

## 4. Publishing Adapters & Search Console Decay Refresh Loop (`publish/`, `decay/`)

### 4.1 Unified `PublishAdapter` & Fail-Closed Mutation Boundary
Every write path enforces **Draft-First + Human Approval** (`ApprovedMutation<PublishPayload>` carrying `content_sha256`, `GateVerdict::Ship`, single-use `approval_nonce`, and `dry_run: bool` default per `loop-guardrails.md` & `aaron-marketing-skills` **[Verified]**):

| Adapter | Protocol / Auth & Rate Controls | Publish Semantics & Notes |
|---|---|---|
| **`GitMarkdownPrAdapter`** | GitHub REST API (`api.github.com`, `X-GitHub-Api-Version: 2022-11-28`, PAT/App `5k–15k req/hr` **[Verified]**) | Creates branch `gtm-seo/<slug>-<short_sha>`, writes MDX/frontmatter + JSON-LD + sitemap shard + inbound-link patches, opens PR (default); auto-merge only if `ship_mode == AutoMergeOnChecks`. |
| **`WebflowCmsAdapter`** | Webflow API v2 (`Bearer`, `60 req/m` general, `10 req/m` publish **[Verified]**) | Upserts collection item (`POST/PATCH /v2/collections/{id}/items`), checks plan item cap, optionally calls `/items/publish` after approval. |
| **`WordPressRestAdapter`** | WP REST `/wp-json/wp/v2/{posts\|pages\|cpt}` (Basic Auth App Password **[Verified]**) | Creates `status: "draft"` by default; writes Yoast/RankMath/ACF SEO meta + canonical + `noindex`; transitions to `publish` on approval. |
| **`GhostAdminAdapter`** | Ghost Admin API v5 (`HS256` JWT from `{id}:{secret}`, `POST/PUT /ghost/api/admin/posts/?source=html`) **[Recommended]** | Noted as a supported publish target in `the-seo-agent.md` **[Verified]**; endpoint/JWT details are standard Ghost Admin v5 recommendations. Supports `draft`/`published`, custom `codeinjection_head` for JSON-LD. |
| **`ShopifyAdminAdapter`** | Shopify Admin GraphQL/REST (`X-Shopify-Access-Token`, `2 req/s` REST / `50 pts/s` GraphQL **[Verified]**) | Targets Online Store `Article`/`Page`/`Metaobject` + SEO metafields (`global.title_tag`, `global.description_tag`). |
| **`SignedWebhookAdapter`** | HTTPS `POST` with `X-Gtm-Signature: sha256=...` + `Idempotency-Key` **[Recommended]** | Powers custom Next.js/Astro/Sanity/Contentful/PloyDB consumers; retries only on `5xx`/network timeout with exponential backoff. |

**Post-Publish Indexing:** After live HTTP `200` verification on the published URL, optionally submits via `IndexNow` (`POST https://api.indexnow.org/indexnow`, single-host `<= 10,000` URLs, `retries = 1` per `indexpush.py` **[Verified]**) and pings GSC Sitemaps (`PUT /webmasters/v3/sites/{site}/sitemaps/{url}` **[Verified]**).

### 4.2 Search Console Sync, Decay Scorer & Refresh Loop
- **GSC Client (`google-search-console.md` **[Verified]**):** OAuth2/Service Account (`webmasters.readonly` + optional `webmasters`), queries `searchAnalytics/query` with explicit fixed dates (`28d` current vs prior `28d` and YoY `28d`), `rowLimit <= 25,000`, `startRow` paging (tagged `PartialTopRows` — never claiming exhaustive export), `200 qpm` / `1,200 rpm` limiter, plus `urlInspection/index:inspect` to verify real index status (never assuming sitemap URLs are indexed).
- **Composite Decay Scorer (`content-decay-signals.md` **[Verified]**):**
  - `decay_score = 0.30*TrafficDecline + 0.25*PositionDrop + 0.15*CtrDecline + 0.15*FreshnessRisk + 0.15*CompetitiveDisplacement` (`0..=100`).
  - *Seasonality & AIO Filter:* Compares YoY delta to suppress seasonal false positives; flags **AIO CTR Erosion** (`ctr_delta < -20% && impressions_delta > -10%` per `ai-overview-recovery.md` **[Verified]**) for answer-first lead + quotable stats + PAA FAQ refresh, and pulls **Striking-Distance** pages (`position in 5.0..=20.0`) weekly.
  - *Stage Actions & Safety Locks:* `0–20 Healthy` -> monitor; `21–40 Early` -> monthly queue; `41–60 Active` -> weekly refresh; `61–80 Significant` -> immediate refresh/rewrite; `81–100 Terminal` -> `Rewrite | Consolidate | Redirect301 | Delete410`. **Hard Safety Lock (`seo-operator.md` **[Verified]**):** Never auto-delete, `noindex`, or `301` any URL with non-zero trailing clicks or recorded backlinks without explicit owner approval.
  - *Republish Date Integrity (`content-writer/SKILL.md`, `on-page-and-content.md` **[Verified]**):* Compute semantic text diff ratio `d`: `d > 0.50` -> update `datePublished` & `dateModified`; `0.20..=0.50` -> update `dateModified` only; `d < 0.20` -> preserve both dates (blocks deceptive date-only freshness bumps). Auto-schedules T+7/14/28/56d readbacks against matched unedited control URLs (`measurement-protocol.md` **[Verified]**).

---

## 5. Core Rust Traits, Structs, SQLite Schema & Runnable MVP Scope

### 5.1 Rust Traits & Domain Models (`crates/gtm-seo/src/lib.rs`, **[Recommended]**)

```rust
use async_trait::async_trait;
use chrono::NaiveDate;
use serde::{Deserialize, Serialize};
use url::Url;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CrawlConfig {
    pub seed_url: Url, pub max_pages: usize, pub max_depth: u8,         // Defaults: 500, 6
    pub concurrency: usize, pub requests_per_sec: u32,                  // Defaults: 16, governor limit
    pub max_body_bytes: usize, pub respect_robots: bool, pub enable_js_fallback: bool, // 25_000_000
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PageAuditRecord {
    pub url: Url, pub final_url: Url, pub status_code: u16,
    pub redirect_chain: Vec<(u16, Url)>, pub ttfb_ms: u32, pub payload_bytes: usize,
    pub canonical: Option<Url>, pub meta_robots: Option<String>, pub x_robots_tag: Option<String>,
    pub title: Option<String>, pub meta_description: Option<String>,
    pub og_tags: Vec<(String, String)>, pub twitter_tags: Vec<(String, String)>,
    pub headings: Vec<(u8, String)>, pub visible_word_count: u32,       // (H1..=H6, text)
    pub images_total: u32, pub images_missing_alt: u32,
    pub jsonld_types: Vec<String>, pub jsonld_errors: Vec<String>,
    pub internal_links_out: Vec<(Url, String)>,                         // (resolved_url, anchor)
    pub click_depth: Option<u8>, pub internal_pagerank: Option<f64>, pub needs_js_verification: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuditPatch {
    pub finding_id: Uuid, pub url: Url, pub rule_code: String, pub severity: Severity,
    pub target_locator: String, pub before_snippet: String, pub after_snippet: String, pub unified_diff: String,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub enum DataTier { Tier1ProductGenerated, Tier2ProductDerived, Tier3UgcCustomer, Tier4LicensedPartner, Tier5PublicScraped }

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "playbook", rename_all = "snake_case")]
pub enum PseoDatasetRecord {
    Alternative { competitor_slug: String, as_of: NaiveDate, facts: Vec<VerifiedFact>, migration_steps: Vec<String> },
    Integration { partner_slug: String, triggers: Vec<String>, actions: Vec<String>, setup_steps: Vec<String> },
    UseCase { persona_slug: String, jtbd: Vec<String>, workflow_steps: Vec<String>, proof_ids: Vec<Uuid> },
    Comparison { left_slug: String, right_slug: String, as_of: NaiveDate, dimensions: Vec<ComparisonRow> },
    Template { slug: String, asset_format: String, download_or_body: String, variations: Vec<String> },
    Glossary { term_slug: String, answer_first_30w: String, examples: Vec<String>, related_terms: Vec<String> },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OriginalityReport {
    pub unique_word_count: u32, pub max_corpus_ngram_overlap_pct: f32,  // Fails if > 30.0
    pub max_pairwise_jaccard: f32, pub ai_slop_score: u8,               // NoIndex if >= 0.65; fails if < 90
    pub index_policy: IndexPolicy, pub offending_ngrams: Vec<String>,   // Index | NoIndexThin | Blocked
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PublishRequest {
    pub page_id: Uuid, pub slug: String, pub canonical_url: Url,
    pub title: String, pub meta_description: String, pub body_html: String, pub body_markdown: String,
    pub jsonld_graph: serde_json::Value, pub index_policy: IndexPolicy,
    pub content_sha256: [u8; 32], pub approval_nonce: Option<Uuid>, pub dry_run: bool, // dry_run default true
}

#[async_trait]
pub trait SiteAuditor: Send + Sync {
    async fn crawl_and_audit(&self, cfg: &CrawlConfig) -> anyhow::Result<SiteAuditReport>;
    fn generate_patches(&self, report: &SiteAuditReport, repo_root: Option<&std::path::Path>) -> Vec<AuditPatch>;
}
#[async_trait]
pub trait KeywordPlanner: Send + Sync {
    async fn build_cluster_plan(&self, project_id: Uuid, dna: &BrandDna, seeds: &[KeywordMetric]) -> anyhow::Result<ClusterPlan>;
    async fn check_cannibalization(&self, project_id: Uuid, candidate_query: &str, intent: SearchIntent) -> anyhow::Result<Option<CannibalizationConflict>>;
}
#[async_trait]
pub trait PseoFactory: Send + Sync {
    fn validate_dataset(&self, tier: DataTier, records: &[PseoDatasetRecord], has_synthesis_or_tool: bool) -> Result<(), PseoGateError>;
    async fn compile_batch(&self, project_id: Uuid, batch: &[PseoDatasetRecord], site_graph: &LinkGraphSnapshot) -> anyhow::Result<Vec<CompiledPseoPage>>;
    fn run_originality_gate(&self, pages: &[CompiledPseoPage]) -> Vec<(Uuid, OriginalityReport)>;
}
#[async_trait]
pub trait PublishAdapter: Send + Sync {
    fn adapter_kind(&self) -> &'static str; // "git_pr" | "webflow" | "wordpress" | "ghost" | "shopify" | "webhook"
    async fn stage_or_publish(&self, req: &PublishRequest) -> anyhow::Result<PublishReceipt>;
}
#[async_trait]
pub trait DecayMonitor: Send + Sync {
    async fn sync_gsc_window(&self, project_id: Uuid, start: NaiveDate, end: NaiveDate) -> anyhow::Result<usize>;
    async fn evaluate_decay(&self, project_id: Uuid, as_of: NaiveDate) -> anyhow::Result<Vec<DecayAction>>;
}
```

### 5.2 SQLite Schema (`crates/gtm-seo/migrations/0001_seo_init.sql`, **[Recommended]**)
Use `PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;` with `sqlx::SqlitePool`:

```sql
CREATE TABLE crawl_runs (
    id TEXT PRIMARY KEY, project_id TEXT NOT NULL, seed_url TEXT NOT NULL, started_at TEXT NOT NULL,
    finished_at TEXT, pages_crawled INTEGER NOT NULL DEFAULT 0, robots_json TEXT, sitemap_summary_json TEXT, health_score INTEGER
) STRICT;
CREATE TABLE crawled_pages (
    id TEXT PRIMARY KEY, crawl_run_id TEXT NOT NULL REFERENCES crawl_runs(id) ON DELETE CASCADE,
    url TEXT NOT NULL, final_url TEXT NOT NULL, status_code INTEGER NOT NULL, ttfb_ms INTEGER NOT NULL,
    payload_bytes INTEGER NOT NULL, canonical_url TEXT, meta_robots TEXT, title TEXT, meta_description TEXT,
    visible_words INTEGER NOT NULL, images_total INTEGER NOT NULL, images_missing_alt INTEGER NOT NULL,
    click_depth INTEGER, internal_pagerank REAL, jsonld_types_json TEXT NOT NULL, raw_signals_json TEXT NOT NULL,
    UNIQUE(crawl_run_id, url)
) STRICT;
CREATE TABLE internal_links (
    crawl_run_id TEXT NOT NULL REFERENCES crawl_runs(id) ON DELETE CASCADE,
    src_url TEXT NOT NULL, dst_url TEXT NOT NULL, anchor_text TEXT NOT NULL, dst_status INTEGER,
    PRIMARY KEY (crawl_run_id, src_url, dst_url)
) STRICT;
CREATE TABLE audit_findings (
    id TEXT PRIMARY KEY, crawl_run_id TEXT NOT NULL REFERENCES crawl_runs(id) ON DELETE CASCADE,
    url TEXT NOT NULL, rule_code TEXT NOT NULL, severity TEXT NOT NULL, evidence_json TEXT NOT NULL,
    patch_diff TEXT, status TEXT NOT NULL DEFAULT 'open'
) STRICT;
CREATE TABLE query_map (
    id TEXT PRIMARY KEY, project_id TEXT NOT NULL, cluster_slug TEXT NOT NULL, raw_query TEXT NOT NULL,
    normalized_query TEXT NOT NULL, intent TEXT NOT NULL, buyer_stage TEXT NOT NULL, monthly_volume INTEGER,
    difficulty REAL, opportunity_score REAL, priority_score REAL, assigned_url TEXT, info_gain_thesis TEXT,
    status TEXT NOT NULL, UNIQUE(project_id, normalized_query) -- status: gap|planned|live|merge_candidate
) STRICT;
CREATE TABLE pseo_pages (
    id TEXT PRIMARY KEY, project_id TEXT NOT NULL, playbook TEXT NOT NULL, data_tier TEXT NOT NULL,
    slug TEXT NOT NULL, canonical_url TEXT NOT NULL, record_json TEXT NOT NULL, compiled_html TEXT NOT NULL,
    compiled_md TEXT NOT NULL, jsonld_json TEXT NOT NULL, content_sha256 TEXT NOT NULL, unique_words INTEGER NOT NULL,
    max_ngram_overlap REAL NOT NULL, max_pairwise_jaccard REAL NOT NULL, ai_slop_score INTEGER NOT NULL,
    index_policy TEXT NOT NULL, inbound_links_json TEXT NOT NULL, state TEXT NOT NULL, -- drafted|approved|published
    UNIQUE(project_id, canonical_url)
) STRICT;
CREATE TABLE publish_receipts (
    id TEXT PRIMARY KEY, project_id TEXT NOT NULL, page_id TEXT NOT NULL, adapter_kind TEXT NOT NULL,
    external_id TEXT, live_url TEXT, content_sha256 TEXT NOT NULL, approval_nonce TEXT,
    dry_run INTEGER NOT NULL, indexnow_status INTEGER, published_at TEXT NOT NULL
) STRICT;
CREATE TABLE gsc_snapshots (
    project_id TEXT NOT NULL, window_start TEXT NOT NULL, window_end TEXT NOT NULL, page_url TEXT NOT NULL,
    query TEXT NOT NULL, clicks REAL NOT NULL, impressions REAL NOT NULL, ctr REAL NOT NULL, avg_position REAL NOT NULL,
    PRIMARY KEY (project_id, window_start, window_end, page_url, query)
) STRICT;
CREATE TABLE decay_events (
    id TEXT PRIMARY KEY, project_id TEXT NOT NULL, page_url TEXT NOT NULL, evaluated_on TEXT NOT NULL,
    decay_score REAL NOT NULL, stage TEXT NOT NULL, aio_ctr_erosion INTEGER NOT NULL DEFAULT 0,
    recommended_action TEXT NOT NULL, diff_ratio REAL, control_url TEXT, readback_due_at TEXT, status TEXT NOT NULL
) STRICT;
CREATE INDEX idx_gsc_page_win ON gsc_snapshots(project_id, page_url, window_end);
CREATE INDEX idx_findings_run_sev ON audit_findings(crawl_run_id, severity);
```

### 5.3 Runnable MVP Scope (2-Week Engineering Cutline, **[Recommended]**)
- **Cargo Dependencies:** `tokio`, `reqwest` (`rustls-tls`, `gzip`, `brotli`), `hickory-resolver`, `governor`, `scraper`, `url`, `quick-xml`, `flate2`, `petgraph`, `similar`, `tera`, `sha2`, `hmac`, `jsonwebtoken`, `sqlx` (`sqlite`, `runtime-tokio`), `serde`, `serde_json`, `chrono`, `uuid`, `clap`, `anyhow`, `async-trait`.
- **Phase 1 — Runnable Core CLI (`gtm-seo` binary, Days 1–7):**
  1. `gtm-seo audit <url> --max-pages 500 --db gtm.db --repo ./site`: runs SSRF-safe async crawl, RFC 9309 + AI-bot `robots.txt`, recursive `.xml`/`.xml.gz` sitemap walker, JSON-LD linter (with 2026 deprecation advisories), `petgraph` PageRank/orphan/depth analyzer, and writes unified HTML/MDX PR diffs.
  2. `gtm-seo plan --dna brand-dna.json --gsc-csv queries.csv`: builds pillar/cluster map, flags `NotScored` on missing metrics, runs 3-layer anti-cannibalization checks into `query_map`.
  3. `gtm-seo pseo build --playbook alternatives --data competitors.json --tier tier2`: compiles Tera blueprints, executes 300-word + `>30%` N-gram + MinHash + AI-slop gate, injects hub/spoke + `>=3` inbound links, and writes dry-run bundle + split XML sitemap.
- **Phase 2 — Live Adapters & Decay Daemon (Days 8–14):**
  1. Implement `GitMarkdownPrAdapter`, `WebflowCmsAdapter`, `WordPressRestAdapter`, `GhostAdminAdapter`, `ShopifyAdminAdapter`, `SignedWebhookAdapter`, and `IndexNow` pusher — all defaulting to `--dry-run` with wiremock contract tests.
  2. Implement `GscClient` (OAuth2 + `25k` paging + URL Inspection) and `gtm-seo decay run` computing the 5-weight composite score, striking-distance `5–20` list, AIO CTR erosion alerts, and T+7/14/28/56d readback scheduling.
- **Deterministic Verification Gate:** `cargo test` must pass golden fixtures ported from `aaron-marketing-skills` (`robots.py` wildcard precedence, `schema_lint.py` `@graph` + deprecations, `linkgraph.py` PageRank sum `~1.0`), SSRF private-IP redirect block tests, `>30%` N-gram collision rejection tests, and dry-run adapter contract snapshots.
