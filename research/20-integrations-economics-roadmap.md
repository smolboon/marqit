# Integrations Ecosystem, Unit Economics, Compliance Matrix & Phased Rust Roadmap

> **Audit & Synthesis Date:** December 28, 2026 | **Target Workspace:** `/Users/benjaminkloes/GTM`  
> **Evidence Basis:** Grounded strictly in verified local research reports (`02-teardown-okara-ai.md`, `03-teardown-passionfroot.md`, `04-teardown-treg-to.md`, `05-landing-page-crossover-spec.md`, `06-autopilot-spoonfed-ux.md`, `07`–`14` repository audits).  
> **Epistemic Boundary:** Every market benchmark, incumbent price, incident, repo count, and license marked **[Verified]** is sourced directly from the local files above. All architecture specs, modeled COGS, pricing tiers, and roadmap milestones marked **[Recommended]** are our engineering blueprint for the Rust Marketing + GTM + AEO + SEO + UGC autopilot platform.

---

## 1. Integrations Hub & 4-Tier Credential Ladder

### 1.1 Grounded Ecosystem Priors **[Verified]**
- **Treg (`04-teardown-treg-to.md`):** Implements a 4-tier credential precedence ladder (`org tool > org BYOK secret > verified :free public route > Treg pooled key billed per micro-USD`), single-flight OAuth refresh across GA4/GSC/Ads/Social, encrypted server vault (Fernet + optional KMS), `X-Treg-End-User` managed auth, and 8 MiB settlement buffering with temp-file media spooling.
- **Okara (`02-teardown-okara-ai.md`):** Connects GSC, GA4, GitHub Coding PRs (isolated in Vercel Sandboxes), CMS publishers (WordPress, Webflow, Framer, Wix, HubSpot, Sanity), X/LinkedIn/FB/TikTok, Resend, Stripe subscriptions + influencer escrow (10% fee), and exposes remote MCP (`/api/mcp`) with publishing and ad-spend disabled by default. Reddit stays **manual copy-paste only** to avoid account bans.
- **Passionfroot (`03-teardown-passionfroot.md`):** Solves enterprise procurement friction via **FrootWallet** (single Merchant-of-Record vendor onboarding, one consolidated monthly invoice, 1-click batch payouts via Stripe/PayPal), syncing X, LinkedIn, YouTube, TikTok, IG, Beehiiv, and Substack.
- **Ryze & Repo Ecosystem (`11-repo-ryze-marketing-engineering.md`, `08-repo-aaron-marketing-skills.md`):** Dual-mode ingestion lets live APIs and CSV uploads share one `DailyMetricRow` schema; mutation helpers (`resend.py`, `indexpush.py`) default to **dry-run** and require explicit `--live` + `Idempotency-Key`; keyless probes (`crawl.py`, `doh.py`, `robots.py`, `sitemap.py`, `youtube.py rss`, `hn.py`) deliver immediate Day-1 value without credentials.

### 1.2 The 4-Tier Credential Precedence Ladder **[Recommended]**
Every capability call (`llm.complete`, `aeo.probe`, `seo.crawl`, `cms.draft`, `email.send`, `payout.release`) resolves credentials deterministically in Rust before opening an outbound connection:

| Precedence | Tier Variant | Billing & Metering | Purpose & Day-1 Keyless Guarantee |
| :--- | :--- | :--- | :--- |
| **1 (Highest)** | `WorkspaceCustomEndpoint` | `$0` (Unmetered) | Private org MCP/HTTP bridge, self-hosted vLLM/Ollama, or internal CRM proxy. |
| **2** | `WorkspaceByokSecret` | **`$0` Platform Fee (Unmetered)** | Customer's own OpenAI/Anthropic/Gemini/xAI key, OAuth2 token (GSC/GA4/GitHub/CMS), or ESP key sealed in envelope vault. UI displays `BYOK · $0`. |
| **3** | `VerifiedFreePublicRoute` | **`$0` (Fair-Use Rate Limit)** | **100% functional keyless Day-1 mode:** SSRF-safe Rust HTTP crawler, HTML/JSON-LD/`robots.txt`/`sitemap.xml`/`llms.txt` extractor, DoH SPF/DKIM/DMARC check, PageSpeed/CrUX, RSS/YouTube RSS/HN, and single-schema CSV upload. |
| **4 (Fallback)** | `PlatformPooledKey` | **0% Markup Pass-Through (Micro-USD)** | Managed pool for multi-engine AEO probing, AI-UGC renders, enrichment, and managed LLMs; requires atomic pre-call reservation against wallet balance + hard cap. |

### 1.3 Complete Integrations Hub Matrix **[Recommended]**

| Domain | Adapters | Auth & Refresh Pattern | Day-1 Keyless Mode | Write Posture & Safety Gate |
| :--- | :--- | :--- | :--- | :--- |
| **LLM Routers** | **OpenAI, Anthropic, Gemini, xAI** | Tier 2 BYOK (`Bearer`/`x-api-key`) or Tier 4 0%-markup pooled | Deterministic Rust crawler/audit/template compilers run zero-key; `$1` starter credit unlocks LLM Brand DNA | Task-class router (`FastExtract` vs `DeepWrite` vs `VisionQa`); pre-flight token+cost quote; `ZeroDataRetention` header support. |
| **Search & Analytics** | **GSC, GA4, PostHog, Plausible** | OAuth2 (`GSC`/`GA4`, single-flight refresh) or API key (`PostHog`/`Plausible`) | Native crawler + Ryze-pattern **single-schema CSV drop**; unbound metrics honestly badged `NOT_SCORED` | Read-only ingestion; 2% rollup check (`ReconciliationBreaker`); never fabricates traffic/revenue attribution. |
| **CMS & Code Publishers** | **GitHub (PR Bot), Webflow, WordPress, Ghost, Shopify** | GitHub App installation token; OAuth2 / Admin API token | Exports copy-ready unified `git diff`, `/llms.txt`, JSON-LD, Markdown, and Shopify `/agents.md` bundle | **Draft-First Invariant:** Writes to GitHub PR branch or CMS `draft` status (`CardState::DraftWritten`); live merge/publish requires L2/L3 approval + undo grace buffer. |
| **Email & Lifecycle** | **Resend, Postmark, AWS SES** | Scoped API key / IAM SigV4 + verified sending domain | Keyless DoH SPF/DKIM/DMARC audit + Brand-DNA-hydrated blueprints in Triage Queue | Mandatory DNC + frequency-cap + RFC 8058 middleware; dry-run default; `Idempotency-Key`; signed ESP bounce/complaint webhooks. |
| **Billing & Creator Escrow** | **Stripe + Stripe Connect Express** | Platform Stripe OAuth + Creator Connect Express KYC | Instant Creator Brief + CPM calculator + budget estimator (no wallet required) | **0% platform markup on payouts** (pass-through Stripe fees only); immutable double-entry escrow ledger; W-9/W-8BEN gate before first payout; consolidated monthly brand invoice. |
| **Social & Creator Channels** | **X, LinkedIn, YouTube, TikTok** *(+ manual Reddit/HN)* | OAuth2 PKCE (`X`/`LinkedIn`/`YouTube`/`TikTok`) | Keyless YouTube RSS + public metadata + ready-to-paste thread/script/carousel previews | OAuth scheduling gated by L1/L2 approval; Reddit & HN remain **strict manual copy-paste** (matching Okara/Aaron anti-ban posture). |
| **Digests & Agent Surfaces** | **Slack, Discord, Remote MCP (`/mcp`)** | OAuth Bot token / signed Webhook; Bearer/OAuth2 for MCP | Live web Triage Inbox + local/remote MCP `read`/`audit`/`draft` tools | Interactive 1-click Approve/Reject cards in Slack/Discord; MCP write/publish/spend tools **disabled by default**. |

### 1.4 Rust Credential Vault, Single-Flight OAuth & Proxy Contract **[Recommended]**
```rust
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CredentialTier { CustomEndpoint, ByokSecret, FreePublicRoute, PooledPassThrough }

pub struct ResolvedCredential {
    pub tier: CredentialTier,
    pub injector: AuthInjector,              // Bearer | Header(k, v) | OAuth2(secret_id) | None
    pub estimated_unit_micro_usd: i64,       // Strictly 0 for Custom, Byok, FreePublicRoute
    pub zero_data_retention: bool,
}

#[async_trait::async_trait]
pub trait CredentialResolver: Send + Sync {
    async fn resolve(&self, ws_id: Uuid, capability: &str) -> Result<ResolvedCredential, VaultError>;
    /// Prevents concurrent refresh storms via DashMap<Uuid, Arc<tokio::sync::Mutex<()>>>
    async fn refresh_oauth_single_flight(&self, secret_id: Uuid) -> Result<Zeroizing<String>, VaultError>;
}
```
- **Envelope Encryption & Header Hygiene:** Seal all Tier-2 secrets with KMS KEK + local `aes-gcm` 256-bit DEK (`zeroize` on drop, comma-separated rotation key support). Outbound gateway strips hop-by-hop and internal headers (`Cookie`, `X-Platform-*`, `Authorization` replaced strictly by `AuthInjector`), enforces an 8 MiB settlement buffer for JSON metering, and spools media/video artifacts to ephemeral storage.

---

## 2. Unit Economics & SaaS Pricing Model

### 2.1 Verified Market & Unit-Cost Benchmarks **[Verified]**
- **Team Replacement Anchor (`02-teardown-okara-ai.md`):** Okara anchors against a **$13,000–$14,000+/mo** marketing team ($5K hire, $4K SEO agency, $1.5K writer, $1.5K social manager, $1K Reddit growth), pricing **Lite at `$129/mo`** and **Pro at `$249/mo`** (both hard-capped at `2,000 credits/mo` with hard pause at zero; top-ups `$0.039–$0.052/cr`; **10% fee** on influencer spend).
- **Creator Marketplace Take-Rates (`03-teardown-passionfroot.md`):** Creators pay `$0/mo`; brands pay **2%** transaction fee on organic direct deals and **15% sourcing fee** on network-matched deals; self-serve brand SaaS pricing is unpublished behind approval/demo calls.
- **Measured Pass-Through Unit Costs (`04-teardown-treg-to.md`):** Treg charges **0% markup** in integer micro-USD (`1 USD = 1,000,000 µUSD`), reporting measured rates of **`$0.00603`** per verified work email, **`~$0.01/prompt`** for AEO citation probing, **`$0.58`** per full competitor growth teardown, **`$2.67`** for 4× AI-UGC clips w/ captions (**`$0.67/clip`**, `$0.20/sec`), and `10,000` free public calls/mo + `$1.00` no-card signup credit.

### 2.2 Modeled Monthly COGS per Active Workspace **[Recommended]**
Running a compiled `axum` + `tokio` binary with SQLite/Postgres eliminates Node/serverless cold-start overhead and multi-vendor seat inflation:

| Monthly Cost Driver | Free Audit ($0) | Starter ($79) | Growth Autopilot ($199) | Scale / Agency ($499) | Unit Assumption |
| :--- | ---: | ---: | ---: | ---: | :--- |
| **Core Compute, DB & Crawl Egress** | `$0.04` | `$1.80` | `$5.50` | `$18.00` | Shared Rust API + `tokio` workers; keyless crawl ≈ `$0.0002/page` |
| **Included 0%-Markup Pass-Through Pool** *(~75% avg burn)* | `$1.00` *(once)* | `$11.25` *(of `$15`)* | `$37.50` *(of `$50`)* | `$112.50` *(of `$150`)* | Pooled LLM, AEO probes, AI-UGC, enrichment (`$0` on BYOK!) |
| **Ephemeral Sandbox Exec** (PR Bot / FFmpeg) | `$0.00` | `$0.45` | `$2.50` | `$9.00` | Per-second Firecracker/gVisor workers |
| **Transactional Email & Telemetry** | `$0.01` | `$0.50` | `$1.50` | `$4.50` | Digests, OTP auth, traces, metrics |
| **Stripe Subscription Fee** (`2.9% + $0.30`) | `$0.00` | `$2.59` | `$6.07` | `$14.77` | Card processing on SaaS MRR |
| **Modeled Total Monthly COGS** | **`$0.05`** *(+$1 once)* | **`$16.59`** | **`$53.07`** | **`$158.77`** | **Blended Gross Margin:** **79.0% / 73.3% / 68.2%** (**88–94%** on BYOK) |

### 2.3 SaaS Tiers, Hard Pre-Call Budget Caps & Value Anchor **[Recommended]**

| Tier | Monthly / Annual (-20%) | Included 0%-Markup Pool | Workspaces & Autonomy | Key Entitlements & Hard Budget Guardrails |
| :--- | :--- | :--- | :--- | :--- |
| **Free Instant Audit** | **`$0`** *(no card)* | **`$1.00`** one-time (`1M µUSD`) + 1k keyless crawls/mo | 1 preview · **Read / Draft** | Ungated URL-drop live crawl, Brand DNA preview, Technical SEO/AEO score, `/llms.txt` + JSON-LD + UGC brief export, BYOK unmetered (rate-limited). |
| **Starter** | **`$79/mo`** (`$63/mo` yr) | **`$15/mo`** pooled (`15M µUSD`) + unlimited BYOK | 1 workspace · **L1 + L2 low-risk** | 30-day Autopilot Queue, 300+ compiled skills, GSC/GA4/PostHog sync, GitHub/CMS draft PRs, 4 Mautic-inspired lifecycle blueprints, default hard cap = `$15` (zero surprise bills). |
| **Growth Autopilot** | **`$199/mo`** (`$159/mo` yr) | **`$50/mo`** pooled (`50M µUSD`) + unlimited BYOK | 3 workspaces · **L2 + opt-in L3** | 100+ AEO prompt monitor, pSEO builder w/ anti-thin gates, AI-UGC + **Creator Hub w/ 0%-markup Stripe Connect escrow**, Slack/Discord 1-click approvals, MCP server, configurable hard cap + auto top-up. |
| **Scale / Agency** | **`$499/mo`** (`$399/mo` yr) | **`$150/mo`** pooled (`150M µUSD`) + unlimited BYOK | 10 workspaces (+`$39/extra`) · **Full L3** | Client-scoped `X-Tenant-Meta` pinning & hard per-client ceilings, white-label client approval portals, WorkOS SAML/OIDC SSO + RBAC, RFC 9421 Agent Storefront edge kit, audit export. |

- **ROI Positioning vs. Verified Incumbents:** Growth Autopilot (`$199/mo`) delivers a **98.5% fixed-seat reduction** vs. Okara's `$13,000/mo` marketing-team baseline, undercuts Okara Pro (`$249/mo`) while eliminating hard credit freezes (BYOK is always unmetered; top-ups carry **0% markup**), and saves `$2,000–$3,000/mo` on every `$20,000/mo` creator budget vs. Okara's 10% or Passionfroot's 15% network take-rates.

### 2.4 Atomic Micro-USD Ledger & Live Thermal Cost Receipt **[Recommended]**
Every wallet balance, daily ceiling, and tool quote uses integer **micro-USD (`i64`, $10^{-6}$ USD)**. Pre-call reservation, post-call settlement (refunding unused reservation delta), and structured `402` exhaustion prevent parallel autopilot workers from ever overshooting a cap:
```sql
-- 1. Atomic pre-call reservation (fails closed with 0 rows if balance OR daily cap exceeded)
UPDATE workspace_wallets
   SET reserved_micro_usd       = reserved_micro_usd + $2,
       daily_reserved_micro_usd = daily_reserved_micro_usd + $2
 WHERE workspace_id = $1
   AND (balance_micro_usd - reserved_micro_usd) >= $2
   AND (daily_spent_micro_usd + daily_reserved_micro_usd + $2) <= daily_hard_cap_micro_usd
RETURNING balance_micro_usd - reserved_micro_usd AS available_micro_usd;

-- 2. Post-call settlement (actual_micro_usd <= reserved_delta; appends immutable thermal receipt row)
UPDATE workspace_wallets
   SET balance_micro_usd        = balance_micro_usd - $3,
       reserved_micro_usd       = reserved_micro_usd - $2,
       daily_spent_micro_usd    = daily_spent_micro_usd + $3,
       daily_reserved_micro_usd = daily_reserved_micro_usd - $2
 WHERE workspace_id = $1;
```
- **HTTP 402 Machine-Readable Exhaustion:** Returns `{"error":"budget_cap_exceeded","available_micro_usd":4200,"estimated_micro_usd":10000,"byok_hint":"Add OpenAI/Anthropic key for $0 platform billing","topup_url":"/dashboard/billing"}`.
- **Live Thermal Cost Receipt (Treg `v2` Pattern):** Every instant audit and Autopilot Queue run renders an itemized scrolling receipt:
  - `Crawl 10 URLs (Tier 3 Keyless) ......... $0.0000`
  - `Brand DNA Synthesis (Tier 2 BYOK) ...... $0.0000`
  - `AEO 10-Prompt Probe (Tier 4 Pooled) .... $0.1000`
  - `Platform Data Markup (0%) .............. $0.0000`
  - **`TOTAL BILLED ........................... $0.1000`**

---

## 3. Compliance, Deliverability & Brand-Safety Guardrail Matrix

All safety boundaries compile into **deterministic Rust middleware**—never relying on LLM prompt compliance alone.

| Domain | Verified Precedent / Evidence | Mandatory Rust Gate & Circuit-Breaker **[Recommended]** |
| :--- | :--- | :--- |
| **1. SSRF-Safe Crawling & Webhooks** | `05`, `08` (`_http.py`), `14` (`PrivateAddressChecker` + HTTP `410` kill switch) | Custom `hickory-dns` resolver pins resolved IP at connect time, rejects non-global CIDRs (`127.0.0.0/8`, `::1`, RFC 1918 `10/8`, `172.16/12`, `192.168/16`, link-local/IMDS `169.254.0.0/16`, `fc00::/7`, CGNAT `100.64.0.0/10`), and **re-validates every redirect hop** (max 5 hops, 5s timeout, 2 MB body cap, `governor` per-host rate limit, `robots.txt` compliance). Outbound webhooks sign `X-GTM-Signature: sha256=<b64>` and auto-kill on `410 Gone` or `>=5` consecutive `5xx`/timeouts. |
| **2. Sandbox Isolation (Post-Treg RCE Rule)** | **Treg Oct 23, 2026 security incident (`04`):** unauthorized server-side command execution forced permanent global shutdown of `--server` CLI exec and full secret rotation; Okara uses **Vercel Sandboxes** (`02`). | **Hard Architectural Invariant:** *Zero* `std::process::Command`, shell execution, or untrusted CLI invocation on the web/API/proxy tier. Headless Chromium/CDP, FFmpeg rendering, and Coding Agent git/build jobs execute strictly inside ephemeral **Firecracker/gVisor** sandboxes (non-root UID, read-only rootfs, egress allowlist, wall-clock kill timer, and **zero secret-vault DB access**—ephemeral scoped tokens only). |
| **3. Email Hygiene (SPF/DKIM/DMARC, CAN-SPAM, GDPR, DNC)** | `08` (`doh.py`, fail-closed `is_suppressed`), `11` (CAN-SPAM postal+opt-out), `14` (`DoNotContact`, RFC 8058 headers, `BotRatioHelper`, `FrequencyRule`) | Pre-send DoH gate validates SPF, DKIM selector, and DMARC (`p=quarantine|reject`). Outbound emails mandate **RFC 8058** `List-Unsubscribe` + `List-Unsubscribe-Post: List-Unsubscribe=One-Click` and verified physical postal address. Channel-scoped `dnc_entries` are **deny-only and fail-closed** (suppression always wins on contact merge; DB error aborts send). `BotRatioFilter` (`<2s` delta + scanner IP/UA) blocks false campaign branches. Auto-trips channel circuit-breaker to Level 1 if bounce `>2%` or complaint `>0.1%`. Supports GDPR erasure purge + `ZeroDataRetention` (`archive=false`). |
| **4. FTC `#ad` & Synthetic-Media Disclosures** | `03` (post-publish `#ad` check before escrow release), `08` (`STAR-T1`/`T2` FTC vetoes), `11` (`ugc-ad-producer` AI label + NY GBL 396-b) | Every creator brief binds a mandatory FTC disclosure clause (`#ad`, `#sponsored`, or native Paid Partnership toggle). Escrow release verifier holds funds (`EscrowHold::MissingDisclosure`) if live post lacks clear disclosure. AI-generated UGC enforces platform AI metadata tags, NY GBL 396-b on-screen synthetic-performer label, and Ryze's 8-point still quality gate before paid video render. |
| **5. Anti-Thin-Content pSEO & Paid Signal Gates** | `08` (`programmatic.md` `>30%` N-gram dedup, 18-pattern AI-slop rubric), `11` (`programmatic-seo-builder`, `ReconciliationBreaker`, `SignalHealthBreaker`) | Pure-Rust `gtm-lint` blocks pSEO publishing unless every page satisfies: **`>=3` variable fields**, **`<=10%` required-field null rate**, **`>=300` variable words**, **`<=60%` sentence overlap** across 10-page sample, **N-gram dedup (`<=30%` phrase collision across same-category pages)**, and AI-slop score `>=70/100`; schedules 21d 0-click prune alerts and 90d 0-impression `noindex`. Paid-ad writes halt if `ReconciliationBreaker >2%` or Meta EMQ `<7.0` / CAPI `<75%` / missing `event_id`. |
| **6. Cryptographic Audit Receipts & Prompt Hygiene** | `07` (`check-hidden-content.mjs` 10 injection vectors), `08` (SHA-256 hash chains + signed capabilities) | Every Tier-2 mutation appends a hash-chained `action_receipts` row (`prev_hash`, `idempotency_key`, `input_sha256`, `output_sha256`, `verdict`, `actor`, `cost_micro_usd`, `ed25519_sig`), preceded by a `30s–5m` reversible grace buffer and global Kill Switch (`<500ms` halt). Sanitizer rejects hidden Unicode/bidi/comment prompt-injection payloads before LLM ingestion. |

### 3.1 Cryptographic Audit Receipt & Compliance Gate Types (`gtm-core`) **[Recommended]**
```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CryptographicActionReceipt {
    pub receipt_id: Uuid,
    pub workspace_id: Uuid,
    pub action_card_id: Uuid,
    pub idempotency_key: String,
    pub credential_tier: CredentialTier,
    pub input_sha256: [u8; 32],
    pub output_sha256: [u8; 32],
    pub prev_receipt_hash: [u8; 32],        // Append-only hash chain per workspace
    pub gate_verdict: String,               // "SHIP" | "FIX" | "BLOCK"
    pub approver_actor: String,             // user_id or "policy:l3_bounded"
    pub cost_micro_usd: i64,                // 0 for BYOK / FreePublicRoute
    pub executed_at: DateTime<Utc>,
    pub ed25519_signature_b64: String,      // Signed with workspace audit key
}

pub struct PseoQualityThresholds {
    pub min_variable_fields: u8,            // >= 3 (Ryze)
    pub max_required_null_pct: f32,         // <= 10.0% (Ryze)
    pub min_variable_words: u32,            // >= 300 (Ryze)
    pub max_sentence_overlap_pct: f32,      // <= 60.0% across 10-page sample (Ryze)
    pub max_ngram_category_share_pct: f32,  // <= 30.0% across same-category pages (Aaron)
    pub min_ai_slop_score: u8,              // >= 70/100 across 18 patterns (Aaron)
}
```

### 3.2 Clean-Room License & IP Firewall **[Verified Licenses -> Mandatory Rule]**
| Source Repo / Reference | Verified License | Permitted Phase-1/2 Usage Rule |
| :--- | :--- | :--- |
| `coreyhaines31/marketingskills` (`07`), `ai-marketing-claude` (`09`), `ericosiu/ai-marketing-skills` (`10`), `Ryze` (`11`), `startup-marketing-checklist` (`12`) | **MIT** | Direct skill catalog compilation, rubric porting, and adaptation with MIT attribution notices. |
| `aaron-he-zhu/aaron-marketing-skills` (`08`) | **Apache-2.0** | Direct catalog compilation and deterministic scoring/rubric porting with Apache-2.0 notice. |
| `EdoStra/Marketing-for-Founders` (`13`) | **CC BY-SA 4.0** (ShareAlike) | **Clean-room only:** adopt 19-channel founder taxonomy conceptually; never bundle verbatim prose or link lists. |
| `mautic/mautic` (`14`) | **GPL-3.0** (Copyleft) | **Strict clean-room only:** re-implement domain concepts (DNC, frequency deferral, DAG waits, bot ratio) from scratch in Rust; zero copied PHP or SQL schemas. |
| `superdesigndev/treg` (`04`) | **Apache-2.0 + Additional Terms** (Fair-code) | Never self-host a competing Treg fork; clean-room Rust gateway or permitted hosted API pass-through only. |

---

## 4. Pragmatic Phased Implementation Roadmap

### Phase 1: Immediate Working Rust Build — TODAY (Local-First Single Binary) **[Recommended]**
**Objective:** Compile and boot an 8-crate Rust workspace aligned with `18-rust-workspace-architecture.md` (`rustc 1.94.1`, Edition 2024, `resolver = "3"`, `cargo run -p gtm-server` — **zero Docker, zero Postgres daemon, zero Node build step**), delivering 100% functional keyless live-crawling, deterministic AEO/SEO/pSEO/UGC generators, compiled skills, lifecycle automation, MCP, and both interactive web surfaces today.

```text
/Users/benjaminkloes/GTM/
├── Cargo.toml                       # Workspace root (edition = "2024", resolver = "3")
└── crates/
    ├── gtm-core/                    # Layer 0: BrandDna, ReadinessScorecard, ActionCard/CardState,
    │                                # TrustPolicy, MicroUsdLedger, CryptographicActionReceipt, SSRF rules
    ├── gtm-db/                      # Layer 1: Embedded SQLite WAL, migrations (workspaces, queue,
    │                                # wallets, receipts, contacts, dnc, freq_rules, dag_jobs, audits)
    ├── gtm-skills/                  # Layer 1: Compiled catalog across all 8 repos (300 MIT/Apache
    │                                # skills + 119 missions + clean-room GTM/lifecycle) + Rung-1 lint
    ├── gtm-aeo/                     # Layer 1: AI-bot robots audit, /llms.txt, JSON-LD, AEO scorer
    ├── gtm-seo/                     # Layer 1: SSRF-safe reqwest crawler + Brand DNA extractor +
    │                                # SEO auditor + anti-thin-content pSEO builder & gtm-lint
    ├── gtm-ugc/                     # Layer 1: Creator storefronts, fit scorer, FTC #ad brief studio,
    │                                # DealState escrow FSM (dry-run / estimator ready on Day 1)
    ├── gtm-autopilot/               # Layer 2: 60s JoinSet pipeline, Trust Ladder queue, Kill Switch,
    │                                # clean-room Mautic-inspired lifecycle DAG + BotRatioFilter
    └── gtm-server/                  # Layer 3: Axum + Askama SSR + HTMX/SSE + POST /mcp JSON-RPC
                                     # + Warm Editorial Telemetry landing (/) & Linear Command Center
```

- **Phase-1 Concrete Deliverables & Endpoints:**
  1. **SSRF-Safe Live Crawl & Brand DNA (`gtm-seo`, `POST /api/audit/instant` + `/stream`):** Ungated URL-drop input resolves DNS once, rejects private/loopback/metadata IPs on every hop, crawls `/` + `/robots.txt` + `/sitemap.xml` + `/llms.txt` + key internal pages, and streams 4 SSE cards (`brand_dna`, `seo_diff`, `aeo_score`, `ugc_match`) plus live thermal cost receipt (`$0.0000 Keyless`) in `<15s`, honestly marking unobserved off-site metrics `NOT_SCORED`.
  2. **Deterministic Artifact Generators (`gtm-aeo`, `gtm-seo`, `gtm-ugc`):** Produces copy-ready `/llms.txt`, validated `Organization` + `Product` + `FAQPage` JSON-LD, `robots.txt` AI-bot access diff, anti-thin-content pSEO pack validated against `PseoQualityThresholds` (variable fields/words, null rate, sentence/N-gram overlap, 18-pattern AI-slop check), and FTC `#ad`-locked UGC creator brief.
  3. **Compiled Marketing Skills Catalog (`gtm-skills`):** Searchable, discipline-filtered Rust registry indexing verified MIT/Apache-2.0 skills across `coreyhaines31/marketingskills` (53), `aaron-marketing-skills` (120), `ai-marketing-claude` (15), `ericosiu/ai-marketing-skills` (58), `Ryze` (54), and `startup-marketing-checklist` (119 missions), plus clean-room Founder GTM (`13`) and Mautic lifecycle (`14`) templates—each tagged with `RiskTier` and `KeylessReady` and runnable into the Action Queue.
  4. **Persistent SQLite Queue, Lifecycle Engine & MCP (`gtm-db`, `gtm-autopilot`, `gtm-server`):** SQLite WAL persists `workspaces`, `brand_dna`, `action_cards` (full `CardState` FSM + `30s` undo grace buffer), `action_receipts` (SHA-256 chain), `workspace_wallets` (atomic micro-USD cap), `contacts`, 4-axis `contact_scores`, fail-closed `dnc_entries`, `frequency_rules`, and 4 Brand-DNA-hydrated blueprints (`Welcome`, `Activation`, `Winback`, `Creator Nurture`). Exposes `POST /mcp` JSON-RPC 2.0 (`audit_url`, `get_brand_dna`, `list_skills`, `run_skill_draft`, `generate_llms_txt`, `list_queue`, `get_cost_receipt`) with Tier-2 mutations disabled by default.
  5. **Warm Editorial Telemetry UI (`/` & `/dashboard`):** `/` implements the `okara.ai × passionfroot.me × treg.to` crossover (`#FBFBF8` canvas, `Fraunces` + `Geist` + `JetBrains Mono`, `1px` hairlines, live URL-drop SSE audit, 4-pillar switcher, live thermal cost receipt, `$13,000/mo -> $199/mo` ROI table, `/llms.txt` & JSON-LD). `/dashboard` delivers the **Linear-speed Autopilot Command Center** (`J`/`K` navigate, `1`/`A` approve, `2`/`D` reject, `E` edit, `H` snooze, `Shift+Esc` Kill Switch, Brand DNA Vault, Skills Launcher, Lifecycle & Creator Hub, Integrations/Credential Ladder Console).
- **Phase-1 Exit Gate (Verified Today):** `cargo test --workspace` green (SSRF private-IP rejection, rubric single-veto `59` cap & 2-veto `BLOCK`, pSEO lint rejection, fail-closed DNC, atomic micro-USD `402` cap, MCP JSON-RPC); `cargo run -p gtm-server` serves `GET /`, `GET /dashboard`, `GET /llms.txt`, `POST /api/audit/instant`, and `POST /mcp` cleanly on localhost.

### Phase 2: Live OAuth/BYOK Connectors, GitHub PR Bot & Scheduled Loops (Weeks 2–6) **[Recommended]**
- **Vault & 4-Tier Live Routing (`gtm-connectors`):** Deploy KMS + `aes-gcm` Secret Vault, Tier-2 BYOK settings for **OpenAI, Anthropic, Gemini, xAI** (`BYOK · $0` live receipts), and `SingleFlightOAuthManager` for **GSC, GA4, PostHog, Plausible, GitHub App, Webflow, WordPress, Ghost, Shopify, X, LinkedIn, YouTube, TikTok**.
- **Sandboxed GitHub PR Bot & Draft-First CMS Publishers:** Provision ephemeral Firecracker/gVisor worker pool (zero secret DB access) executing Coding Agent SEO/schema/`llms.txt` PRs with build checks (`next build`/`cargo check`) before opening human-reviewable PRs; wire Webflow/WordPress/Ghost/Shopify draft-only writes with undo grace buffers.
- **Live AEO Probing, ESP Senders & Scheduled Loops:** Enable 30–100+ prompt multi-engine AEO polling (`3×` fresh runs, 2/3 majority), live **Resend/Postmark/SES** sending with signed bounce/complaint webhooks auto-populating `dnc_entries`, **Slack/Discord** 1-click approval digests, Ryze `gtm-guardrails` statistical breakers (14d z-score anomalies, SRM chi-square, Meta CAPI EMQ `<7.0`), `tokio` signal-matched cadence loops, and native cross-compiled Rust `clap` CLI (`gtm login/scan/call/mcp`).
- **Phase-2 Exit Gate:** End-to-end live PR opened from a real audit finding via isolated sandbox; live Resend webhook trips DNC + bounce breaker in integration test; 100% OAuth refresh race-free under concurrent load.

### Phase 3: Multi-Tenant Cloud Scale, Creator Payouts & Full Policy-Bounded Autonomy (Months 2–4) **[Recommended]**
- **Multi-Tenant Cloud & Agency Scale:** Swap `gtm-db` SQLite backend to PostgreSQL (`FOR UPDATE SKIP LOCKED` timer wheel + `pgvector` creator/content embeddings) + Redis/Valkey rate limits; ship WorkOS SAML/OIDC SSO + RBAC, agency `X-Tenant-Meta` pinned scopes, per-client hard micro-USD budget caps, and white-label client approval links.
- **Two-Sided Creator Hub & 0%-Markup Stripe Connect Escrow:** Launch creator storefronts + verified social sync, immutable double-entry **Stripe Connect Express** escrow ledger (`brand_wallet -> deal_escrow -> creator_payout`), W-9/W-8BEN tax gating, consolidated monthly brand Finance invoice, automated post-publish FTC `#ad` + live-link verification (48h auto-release), and hybrid **AI-UGC -> Human Creator** workflow (sandboxed FFmpeg 1080p workers testing hooks at ~$0.67/clip before briefing human B2B creators on proven winners).
- **Closed-Loop Attribution & Level-3 Autonomy:** Join Stripe MRR + CRM pipeline + edge redirect links + AEO citation lift to compute true CAC/ROAS per shipped card; activate Treg-style benchmarked **Smart Router (`Pro`/`Flash`)** fed by `mark`/`review` quality telemetry; ship native Rust **RFC 9421 Agent Storefront** edge middleware (IPv4 + IPv6 SAIL verification); unlock earned Level-2/Level-3 policy-bounded autonomy backed by Ed25519 cryptographic audit exports.
- **Phase-3 Exit Gate:** Multi-tenant isolation penetration test passed; real Stripe Connect test payout completes full `Booked -> Verified(#ad) -> Settled` cycle with consolidated invoice; L3 autopilot passes chaos drill (budget spike, bounce surge, kill switch `<500ms`).
