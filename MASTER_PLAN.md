# AutopilotGTM — Holistic Master Plan (Rust Marketing + GTM + AEO + SEO + UGC Platform)

> **Synthesized from 20 parallel primary-source research & architecture reports** ([research/01-x-posts-gtm-signals.md](research/01-x-posts-gtm-signals.md) through [research/20-integrations-economics-roadmap.md](research/20-integrations-economics-roadmap.md)) covering both X posts (`@juampitech`, `@tomosman`), all 3 product pillars (`okara.ai`, `passionfroot.me`, `treg.to`), and all 8 GitHub repositories (`coreyhaines31/marketingskills`, `aaron-he-zhu/aaron-marketing-skills`, `zubair-trabzada/ai-marketing-claude`, `ericosiu/ai-marketing-skills`, `Ryze-AI-Adgent/marketing-engineering-skills`, `draftdev/startup-marketing-checklist`, `EdoStra/Marketing-for-Founders`, and `mautic/mautic`).

---

## 1. Unified Product Thesis: The Crossover Advantage

Modern teams face a brutal fragmentation tax: hiring a GTM Engineer costs **$158k–$265k/yr** (`@tomosman` 2026 ATS scrape, 49.4% at teams ≤250), stitching together 8–16 SaaS tools (`@juampitech` stack) or a **$13,000+/mo** marketing team (`okara.ai` benchmark), paying **10–15% marketplace fees** on creator spend (`okara.ai` / `passionfroot.me`), and fighting **68% stale static contact databases** (`@tomosman` empirical test, n=148).

**AutopilotGTM** unifies all three reference pillars and 10 practitioner sources into a **single, fast, compiled Rust binary**:

| Reference Pillar / Source | Verified Superpower Adopted | Structural Gap We Eliminate in Rust |
| :--- | :--- | :--- |
| **Okara.ai** ([02](research/02-teardown-okara-ai.md)) | Single-URL "AI CMO" framing, 5-doc Brand Brain grounding, GitHub PR fixes, MCP distribution, `/llms.txt`, `$13K/mo` replacement anchor. | **Ungated sub-15s live SSE URL audit directly on `/`** (no login or `$1` card wall before value); deeper 100+ AEO prompts; native lifecycle/CRM attribution; no hard 2,000-credit freeze. |
| **Passionfroot.me** ([03](research/03-teardown-passionfroot.md)) | Creator storefronts & SKU slots, Zest brief/outreach copilot, FrootWallet single-vendor consolidated invoice moat, warm editorial aesthetic & fanned creator proof. | **Hybrid AI-UGC pre-test (`~$0.67/clip`) → Human Creator scaling** (test hooks synthetically first, scale proven winners with vetted human B2B creators); **0% platform markup** on escrow payouts; automated omnichannel repurposing into X/LI/LP/AEO. |
| **Treg.to** ([04](research/04-teardown-treg-to.md)) | **0% data markup**, 4-tier credential ladder (`Custom > BYOK $0 > Keyless Free > Pooled micro-USD`), atomic pre-call caps, live thermal cost receipt, `llms.txt` agent bootstrap, architectural hairline grid. | Full visual Command Center, Linear-speed approval queue, persistent Brand DNA, and human creator ops for founders who don't want to orchestrate raw CLI prompts—while exposing the **exact same Rust engine over `POST /mcp`**. |
| **`@juampitech` & `@tomosman`** ([01](research/01-x-posts-gtm-signals.md)) | Fleet of narrow agents owning one motion/KPI; 5-layer stateful bottom-up architecture; Git-versioned 6-file Context Brain; `Qualify before enrich`; `No link, no signal`; `catch_all = HOLD`; `<2%` bounce ceiling; `<55w` 4-part proof-backed openers; 1-field inbound fast path. | Turns Tom Osman's 7-day manual engineering sprint into a **60-second zero-blank-screen URL onboarding** with every rule enforced in Rust types & runtime middleware rather than brittle prompts. |
| **8 GitHub Marketing & GTM Repos** ([07](research/07-repo-coreyhaines-marketingskills.md)–[14](research/14-repo-mautic-architecture.md)) | 300 raw skills deduplicated into **48 native Rust skills** across 8 pillars; exact rational veto scoring (`SHIP`/`FIX`/`BLOCK`/`NOT_SCORED`); 24-pattern Anti-Slop & 6 banned AI tells; 14-bot 4-class AI crawler split; 7 non-LLM circuit breakers; 126-node GTM Readiness DAG; clean-room Mautic lifecycle DAG + `BotRatioFilter` + fail-closed DNC + 4 zero-config blueprints. | Zero runtime PHP/MySQL/Python sprawl, zero filename/scale drift, zero unverified demo metrics, and strict clean-room license hygiene. |

---

## 2. Clean-Room License & IP Firewall

| Source Repositories | Verified License | Mandatory Architectural Rule |
| :--- | :--- | :--- |
| `coreyhaines31/marketingskills`, `zubair-trabzada/ai-marketing-claude`, `ericosiu/ai-marketing-skills`, `Ryze-AI-Adgent/marketing-engineering-skills`, `draftdev/startup-marketing-checklist` | **MIT** | Permitted skill taxonomy synthesis, rubric porting, and compilation with attribution metadata. |
| `aaron-he-zhu/aaron-marketing-skills` | **Apache-2.0** | Permitted scoring/veto semantics, crawler matrix, and protocol design with Apache-2.0 attribution. |
| `EdoStra/Marketing-for-Founders` | **CC BY-SA 4.0** | **Clean-room only:** conceptual stage-gated founder mission taxonomy; zero copied prose or link lists. |
| `mautic/mautic` | **GPL-3.0** | **Strict clean-room only:** original Rust lifecycle domain primitives (DNC, frequency deferral, bot filter, unified DAG); zero copied PHP or SQL schemas. |
| `superdesigndev/treg` | **Apache-2.0 + Additional Terms** | **Clean-room only:** original Rust micro-USD ledger & 4-tier credential precedence; never fork/host a competing Treg registry. |

---

## 3. Landing Page Crossover: "Warm Editorial Telemetry"

Harmonizing `okara.ai` × `passionfroot.me` × `treg.to` ([05-landing-page-crossover-spec.md](research/05-landing-page-crossover-spec.md)) into one zero-Node, Rust-served design system:

- **Palette & Framing**: Treg architectural warm off-white canvas (`#FBFBF8`), subtle tint (`#F3F3EF`), crisp ink (`#10110F`), `1px solid rgba(16,17,15,.10)` framed `1280px` rails with `7px` corner crosshairs, sticky frosted glass `64px` navbar, masked `22px` hero dot-grid, and `#0B0C0B` dark closing chapters—paired with Passionfroot warm cream/paper editorial bands (`#F7F3EC`, `#FFF8EF`), `24px` multi-layer optical-shadow tactile cards, warm coral (`#EB6928`) & violet (`#7C3AED`) accents, and Okara/Treg live emerald telemetry (`#118453`, `#3DDC97`).
- **Typography**: Editorial display serif (`Fraunces` / serif fallback) + crisp UI sans (`Geist` / system sans) + monospace telemetry/receipts (`JetBrains Mono`).
- **Signature Conversion Sequence**:
  1. **Sticky Glass Navbar**: Wordmark + live status pulse (`v1 · Rust · MCP Ready`), 4 nav links, `Open Command Center`, `Audit my site`.
  2. **Ungated URL-Drop Interactive Hero**: Paste any URL (or 1-click try `linear.app` / `resend.com` / `cal.com`) → calls live Rust `POST /api/audit/instant` + SSE stream → morphs the 4-card Bento stage into **Brand DNA**, **Live AEO Pulse**, **Technical SEO Patch Diff**, and **Matched UGC Angle + Hook** with an itemized **$0.0000 Keyless Thermal Receipt** and 1-click `Open Full Autopilot Workspace →`.
  3. **4-Pillar Interactive Switcher**: `01 AEO / AI Search` · `02 Technical & Programmatic SEO` · `03 Full-Funnel GTM & Lifecycle` · `04 Creator & UGC Engine` with concrete artifact mockups (`APPROVED BY YOU` gates, JSON-LD diffs, creator briefs, lifecycle DAGs).
  4. **3-Level Autopilot Trust Ladder**: Interactive `L1 Co-Pilot` / `L2 Guarded Autopilot` / `L3 Full Autopilot` switcher backed by live dark JSON guardrail policy preview (`max_budget_shift_pct: 20`, `kill_switch: armed`, `always_escalate`).
  5. **Seat-Price Killer → Live Scrolling Thermal Receipt Bento (Treg × Okara)**: Left card crosses out `$13,000/mo` team / `$650+/mo` point tools; right card prints itemized micro-USD workflow costs + **`0% data markup`** terminal equation.
  6. **Creator & UGC Marketplace Showcase (Passionfroot × Treg)**: Tactile `24px` cards with channel filters, ICP fit & steadiness scores, transparent rates, `0% Escrow Markup`, and hybrid `$0.67` AI-UGC → Human Creator flow.
  7. **Before / After AEO + SEO Scoreboard & Agent Bootstrap (`Give this to your agent`)**: Copyable `/llms.txt` & `POST /mcp` command box.
  8. **Transparent 4-Tier Pricing** (`$0 Free Audit` / `$79 Starter` / `$199 Growth Autopilot` / `$499 Scale`) + **Accessible `<details>` FAQ** mirrored verbatim in inline `@graph` JSON-LD + Dark Final CTA + `/llms.txt`, `/robots.txt`, `/sitemap.xml`.

---

## 4. Full-Stack Rust Architecture (`rustc 1.94.1`, Edition 2024)

Strict 4-layer acyclic Cargo workspace ([18-rust-workspace-architecture.md](research/18-rust-workspace-architecture.md)) booting with a single command (`cargo run -p gtm-server`) with **zero Docker, zero external Postgres, and zero Node.js build step**:

```mermaid
flowchart TD
    core["Layer 0: gtm-core (BrandDna, CardState FSM, TrustPolicy, SSRF IPv4/IPv6 Rules, Micro-USD Ledger, Lifecycle Types)"]
    db["Layer 1: gtm-db (Embedded SQLite WAL via rusqlite bundled, SHA-256 migrations, Atomic Wallet & Queue Repos)"]
    skills["Layer 1: gtm-skills (48 Compiled Skills across 8 Pillars, Anti-Slop/Voice/Claim/pSEO/Compliance Gates, MissionComposer)"]
    aeo["Layer 1: gtm-aeo (14-Bot RFC 9309 Audit, /llms.txt & JSON-LD Generators, Rational Veto Scorer, 20-Prompt Compiler)"]
    seo["Layer 1: gtm-seo (SSRF-Pinned Async Crawler, HTML/Meta/Schema/Link Auditor, ConcretePatch Diffs, pSEO Factory)"]
    ugc["Layer 1: gtm-ugc (7-Channel Creator Storefronts, Steadiness/STAR Scorer, Modular Brief Studio, 0% Escrow Deal FSM)"]
    auto["Layer 2: gtm-autopilot (60s JoinSet SSE Onboarding, Linear Triage Queue, Kill Switch, Clean-Room Lifecycle Engine)"]
    srv["Layer 3: gtm-server (Axum 0.8 HTTP/SSE, Warm Editorial UI & Command Center, POST /mcp JSON-RPC, Edge Tracking)"]

    db --> core
    skills --> core
    aeo --> core
    seo --> core
    ugc --> core
    auto --> core & db & skills & aeo & seo & ugc
    srv --> core & db & skills & aeo & seo & ugc & auto
```

---

## 5. Non-Negotiable Safety & Correctness Invariants (Enforced in Rust)

1. **4-Layer SSRF Defense (`gtm-core::ssrf` + `gtm-seo::fetcher`)**: Rejects non-HTTP(S) schemes, userinfo, non-standard ports, loopback, RFC 1918 private ranges, CGNAT (`100.64.0.0/10`), link-local/IMDS (`169.254.0.0/16`), IPv6 ULA/link-local, and **unwrapped IPv4-mapped IPv6 (`::ffff:169.254.169.254`)** across every redirect hop (`<=5` hops, 2 MiB body cap).
2. **Zero Shell Execution on Web Tier (Post-Treg Oct 2026 RCE Rule)**: `unsafe_code = "forbid"` workspace-wide and zero `std::process::Command` in `gtm-server` / web handlers; future PR-bot and FFmpeg tasks run strictly in ephemeral Firecracker/gVisor sandboxes with zero secret-DB access.
3. **Exact Rational Veto & Honest Scoring (`gtm-aeo`, `gtm-core`)**: Missing evidence (`Unknown`) NEVER coerces to `0` (`ScoreState::PartialTechnicalOnly` / `NotScored` with `[min, max]` interval); `1` verified critical veto caps score at `min(raw, 59)` (`FIX`); `2+` vetoes emit `BLOCK` with score omitted (`None`).
4. **Pure-Rust Anti-Slop, Proof & Platform Locks (`gtm-skills::gates`)**: Rejects the 6 hard-banned AI tells + 24 structural slop patterns, blocks unverified numeric claims not grounded in `BrandDna.verified_claims`, hard-locks Reddit/HN/PH/IH/FB to `DispatchMode::CopyAndOpen` (zero autopost bots), and enforces pSEO anti-thin gates (`>=3` variable fields, `<=10%` nulls, `>=300` words, `<=30%` N-gram overlap).
5. **Fail-Closed Compliance, Atomic Micro-USD Ledger & `<500ms` Kill Switch (`gtm-db`, `gtm-autopilot`)**: Channel-scoped `dnc_entries` always win on contact merge; `BotRatioFilter` prevents `<2s` scanner clicks from triggering campaign branches; atomic SQLite `UPDATE` enforces micro-USD balance & daily hard caps returning structured HTTP `402`; every approved Tier-2 card enters a reversible grace buffer (`Z` to Undo) and logs a SHA-256 hash-chained `CryptographicActionReceipt`.

---

## 6. Phased Execution Plan

- **Phase 1 — Full Working Local-First Rust Platform (BUILDING NOW)**:
  - Complete 8-crate Rust Edition 2024 workspace (`gtm-core`, `gtm-db`, `gtm-skills`, `gtm-aeo`, `gtm-seo`, `gtm-ugc`, `gtm-autopilot`, `gtm-server`).
  - Live SSRF-safe URL crawler + Brand DNA extractor + deterministic SEO/AEO/GTM readiness scorer + `/llms.txt`, JSON-LD, `robots.txt`, pSEO, and FTC-locked UGC brief generators.
  - All 48 deduplicated marketing skills compiled & runnable into the persistent SQLite Autopilot Queue + 5-pillar flagship mission + 4 clean-room Mautic-inspired lifecycle blueprints (`Welcome`, `Activation`, `Winback`, `Creator Nurture`) + `POST /mcp` JSON-RPC 2.0 endpoint.
  - Full interactive **Warm Editorial Telemetry** crossover landing page (`/`) and **Linear-speed Autopilot Command Center** (`/dashboard`) verified via `cargo test`, `cargo clippy`, live HTTP/SSE/MCP checks, and visual proof screenshots in Synara's integrated browser.
- **Phase 2 — Live OAuth/BYOK Connectors & Sandboxed PR Bot**: KMS + `aes-gcm` Secret Vault, single-flight OAuth2 for GSC/GA4/GitHub/Webflow/WordPress/Ghost/Shopify/X/LinkedIn, Firecracker sandboxed GitHub PR Bot, live Resend/SES bounce webhooks, and `clap` Rust CLI.
- **Phase 3 — Multi-Tenant Cloud Scale & 0%-Markup Stripe Connect Escrow**: PostgreSQL `SKIP LOCKED` + `pgvector` backend, WorkOS SSO/RBAC, agency pinned scopes, live Stripe Connect Express creator payouts + W-9/W-8BEN gates, RFC 9421 Agent Storefront edge middleware, and Level-3 policy-bounded autonomy.
