# Full-Stack Rust Cargo Workspace Architecture (`rustc 1.94.1`, Edition 2024)

> **Epistemic Boundary:** Items tagged **[Verified]** are grounded in our local toolchain (`rustc 1.94.1 (e408947bf 2026-03-25)`, `cargo 1.94.1 (29ea6fb6a 2026-03-24)`) and sibling local research specs (`02`–`14` under `/Users/benjaminkloes/GTM/research/`). Items tagged **[Recommended]** are our concrete, clean-room Rust engineering architecture for the unified Marketing + GTM + AEO + SEO + UGC autopilot platform. **Licensing invariant [Verified]:** Mautic (`14-repo-mautic-architecture.md`) is `GPL-3.0`; every lifecycle workflow and schema below is 100% clean-room Rust.

---

## 1. Grounded Requirements & Non-Negotiable Constraints

| Requirement | Grounded Source **[Verified]** | Architectural Consequence **[Recommended]** |
|---|---|---|
| **Zero-config single-command boot** | User mandate + local `rustc 1.94.1` / `cargo 1.94.1` | `cargo run -p gtm-server` boots SQLite + HTTP/SSE + `/mcp` + UI with **zero Docker, zero Postgres daemon, and zero Node.js build step**. |
| **Warm Editorial Telemetry UI + instant URL audit** | `05-landing-page-crossover-spec.md` (`#FBFBF8`, `#F7F3EC`, `#118453`, `#EB6928`, `Fraunces`/`Geist`/`JetBrains Mono`, `POST /api/audit/instant` HTMX/JSON + SSE) | `askama` compile-time templates + `include_str!` hand-authored CSS & vanilla `EventSource`/triage JS embedded inside `gtm-server`. |
| **60s onboarding + 3-Level Trust Ladder + Linear triage** | `06-autopilot-spoonfed-ux.md` (`JoinSet` 6-stage budget, 10-domain `BrandDna`, 11-state `CardState`, `AuditorVerdict`, `KillSwitch`) | Pure domain types & state machines in `gtm-core`; async pipeline & policy/circuit-breaker enforcement in `gtm-autopilot`. |
| **Lean lifecycle engine (no cron/DDL bloat)** | `14-repo-mautic-architecture.md` (10 tables vs 80+, `ContactMerger`, `ManualOverride`, `BotRatioFilter`, `dnc_entries`, `deferred_messages`, 4 blueprints) | Embedded SQLite WAL engine in `gtm-db` with single-winner `dag_jobs` claiming and clean repository boundary for future Postgres `SKIP LOCKED`. |
| **Compiled skills, deterministic Rung-1 checks, no fabricated metrics** | `07`, `08`, `09`, `10`, `11` (`AiTellLinter`, `ClaimProofVerifier`, `ScoreState::NotScored`, `AssetPublishBreaker`, hash-bound `ApprovalReceipt`) | Deterministic zero-LLM Rust auditors run before LLM/publish edges; `gtm-skills`, `gtm-aeo`, `gtm-seo`, `gtm-ugc` compile in parallel. |
| **MCP-first & post-RCE security posture** | `02`, `04-teardown-treg-to.md` (Streamable HTTP `/mcp`, Treg Oct 2026 RCE lesson) | Mount `POST /mcp` JSON-RPC 2.0 directly in `gtm-server` behind Trust Ladder gates; **never invoke shell/CLI binaries** from the web tier. |

---

## 2. Cargo Workspace Layout & Acyclic Dependency DAG **[Recommended]**

Strict 4-layer DAG (**zero cycles**, max depth 3). Because `gtm-core` has **zero async, HTTP, DB, or template crates**, all five Layer-1 domain/storage crates compile concurrently and incremental edits to handlers or UI only recompile `gtm-server`.

```mermaid
flowchart TD
    core["Layer 0: gtm-core (Pure domain types, Trust Ladder, SSRF IP/URL rules, GtmError)"]
    db["Layer 1: gtm-db (Embedded SQLite WAL, migrations, repos)"]
    skills["Layer 1: gtm-skills (Skill registry, BrandDna injector, Rung-1 linters)"]
    aeo["Layer 1: gtm-aeo (AEO auditor, llms.txt, JSON-LD, prompt prober)"]
    seo["Layer 1: gtm-seo (SSRF-safe crawler, SEO auditor, clusters, pSEO)"]
    ugc["Layer 1: gtm-ugc (Creator storefronts, fit scorer, briefs, escrow FSM)"]
    auto["Layer 2: gtm-autopilot (60s JoinSet, lifecycle DAG, triage queue, kill switch)"]
    srv["Layer 3: gtm-server (Axum HTTP/SSE, /mcp JSON-RPC, embedded UI binary)"]

    db --> core
    skills --> core
    aeo --> core
    seo --> core
    ugc --> core
    auto --> core & db & skills & aeo & seo & ugc
    srv --> core & db & skills & aeo & seo & ugc & auto
```

```text
gtm/
├── Cargo.toml                         # Workspace root (edition 2024, resolver = "3", shared lints/deps)
├── crates/
│   ├── gtm-core/src/                  # brand_dna.rs, autopilot.rs, lifecycle.rs, aeo_seo.rs, ugc.rs, ssrf.rs, error.rs
│   ├── gtm-db/
│   │   ├── migrations/                # 0001_core_workspace.sql, 0002_lifecycle_dag.sql, 0003_aeo_seo_ugc.sql
│   │   └── src/                       # pool.rs, migrate.rs, repos/{workspace,queue,lifecycle,audit,ugc}.rs
│   ├── gtm-skills/src/                # registry.rs, injector.rs, checks/{ai_tells,claims,platform_spec}.rs, runner.rs
│   ├── gtm-aeo/src/                   # robots_ai.rs, llms_txt.rs, jsonld.rs, auditor.rs, prober.rs, planner.rs
│   ├── gtm-seo/src/                   # fetcher.rs (SSRF-pinned reqwest), parser.rs, auditor.rs, cluster.rs, pseo.rs
│   ├── gtm-ugc/src/                   # storefront.rs, fit_scorer.rs, brief_studio.rs, campaign_fsm.rs
│   ├── gtm-autopilot/src/             # onboarding.rs, queue.rs, policy.rs, circuit_breaker.rs, lifecycle/{dag,delivery,bot_filter,blueprints}.rs
│   └── gtm-server/
│       ├── static/                    # styles.css (Warm Editorial tokens), app.js (SSE + Linear keys), fonts/
│       ├── templates/                 # landing.html, dashboard.html, partials/{audit_cards,pillar,queue_card}.html
│       └── src/                       # main.rs, state.rs, routes/{landing,onboarding,queue,lifecycle,aeo_seo,ugc,mcp}.rs
```

### 2.1 Crate Responsibilities & Clean Boundaries

| Crate | Owns (Single Responsibility) | Consumes / Emits | Avoids (Anti-Bloat Guard) |
|---|---|---|---|
| **`gtm-core`** | 10-domain `BrandDna`, `SiteSnapshot`, `ActionCard` + `CardState` FSM (`06` §5.1), `AutopilotPolicy` + `AutonomyLevel` + `AuditorVerdict`, `ScoreState`, `OnboardingSseEvent`, `DagNode`, `DncReason`, `CreatorCampaignState` (`03`), `ApprovalReceipt` (`artifact_sha256`), `SsrfPolicy` + IPv4/IPv6 validator, `GtmError`. | Pure Rust structs & pure validation functions. | Zero `tokio`, `reqwest`, `rusqlite`, `axum`, or `scraper`. |
| **`gtm-db`** | Embedded SQLite (`rusqlite` bundled), WAL/pragma init, transactional `migrations/*.sql`, single-writer + multi-reader async pool, typed repositories for all entities & SSE replay logs. | `gtm-core` domain structs -> persisted rows & atomic state transitions. | Zero business heuristics, HTTP calls, or HTML rendering. |
| **`gtm-skills`** | Compiled catalog of structured marketing skills (seeded cleanly from `07`/`08`/`09`/`10` patterns), `BrandDnaInjector`, hidden-content supply-chain sanitizer, deterministic Rung-1 `PreCheck`/`PostCheck` (`AiTellLinter`, `ClaimProofVerifier`, `PlatformSpecValidator`, `AuditorGate`). | `BrandDna` + `SiteSnapshot` -> validated `ActionCard` drafts & `AuditorVerdict`. | Zero raw shell execution; never mutates external APIs directly. |
| **`gtm-aeo`** | Deterministic AI crawler `robots.txt`/WAF audit (14 crawler tokens: `OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`, etc.), `/llms.txt` & JSON-LD `@graph` generator, buyer-prompt prober (or explicit `PartialTechnicalOnly`/`NotScored` when keyless), remediation planner. | `gtm_core::SiteSnapshot` + `BrandDna` -> `AeoReport`, `llms.txt`, JSON-LD patch cards. | Never duplicates target-site crawling (reuses `SiteSnapshot` from `gtm-seo`). |
| **`gtm-seo`** | **Sole untrusted-URL crawler** (SSRF-pinned `reqwest` + `scraper` + `quick-xml` sitemap + RFC 9309 robots), deterministic on-page/technical SEO auditor (headings, meta, canonicals, alt, internal linkgraph, SSR word ratio), TF-IDF/keyword topic clusterer, pSEO page factory enforcing Ryze `AssetPublishBreaker` (`>=3` variable fields, `<=10%` nulls, `>=300` variable words, `<=60%` overlap). | Normalized URL -> `SiteSnapshot`, `SeoReport`, clusters, validated pSEO diffs. | Zero DB ownership; never dials unverified DNS/private IPs. |
| **`gtm-ugc`** | Creator storefronts & rate cards, deterministic ICP/STAR fit scorer (`03`/`08`), AI/template UGC brief + 15–30s hook studio with mandatory FTC `#ad` disclosure check, campaign state machine (`Proposed -> Negotiating -> Booked -> DraftSubmitted -> Published -> Settled \| Escalated`) & `0%`-markup escrow ledger math. | `BrandDna` + `CreatorProfile` -> ranked shortlist, briefs, validated state transitions. | Zero direct payment gateway side effects without approved `ActionCard`. |
| **`gtm-autopilot`** | 60s URL onboarding orchestrator (`tokio::task::JoinSet` + `broadcast` SSE + DB replay), Mautic-inspired clean-room lifecycle engine (`ContactMerger`, hybrid segments w/ `ManualOverride`, unified `dag_jobs` timer/event worker, `BotRatioFilter`, DNC/frequency-cap/`deferred_messages` compliance guard, `PeakInteractionTimer`, 4 zero-config blueprints), Linear triage queue + grace buffer + Trust Ladder + circuit breakers + atomic kill switch. | Coordinates `gtm-db`, `gtm-skills`, `gtm-aeo`, `gtm-seo`, `gtm-ugc`. | Zero HTTP/Axum routing or HTML template coupling. |
| **`gtm-server`** | `axum` router (`/` SSR, `/dashboard`, `/api/audit/instant` HTMX/JSON + SSE, `/api/v1/*`, tracking edges `/t/o`, `/t/c`, `/t/u`, `/llms.txt`, `/robots.txt`, `/sitemap.xml`), Streamable HTTP **`POST /mcp`**, compile-time embedded Warm Editorial UI, `tower-http` compression/tracing/limits, graceful shutdown. | Translates HTTP/SSE/MCP JSON-RPC -> `gtm-autopilot` & `gtm-db` calls. | Thin edge only; zero duplicated domain math or SQL strings. |

---

## 3. Embedded Persistence, Zero-Node UI & `/mcp` Server **[Recommended]**

### 3.1 Why `rusqlite` (`bundled`) Beats `sqlx` for Day-1 `cargo run`
- **Compile-time & DX win:** `rusqlite` (`features = ["bundled"]`) compiles SQLite once into `target/` via `cc`, requires **zero system `libsqlite3`**, **zero `DATABASE_URL` or `.sqlx/` offline cache during compilation**, and **zero proc-macro overhead** on every incremental rebuild. Running `cargo run -p gtm-server` creates `./data/gtm.sqlite3` automatically (or `:memory:` in tests) and is ready in `<150 ms`.
- **Zero `SQLITE_BUSY` async architecture:** Open SQLite with `journal_mode = WAL`, `synchronous = NORMAL`, `busy_timeout = 5000`, `foreign_keys = ON`, `cache_size = -16000`. Inside `gtm-db::DbPool`, separate:
  1. **Single dedicated writer** (`Arc<tokio::sync::Mutex<rusqlite::Connection>>` dispatched via `tokio::task::spawn_blocking`) executing writes inside `BEGIN IMMEDIATE` so concurrent onboarding/triage/DAG tasks serialize cleanly without lock thrashing.
  2. **Read-only pool** (`r2d2_sqlite` with `SQLITE_OPEN_READ_ONLY`, 4–8 connections) allowing parallel dashboard, SSE replay, and MCP reads concurrently with writes under WAL.
- **Embedded transactional migrations:** Bundle `migrations/0001_*.sql`..`000N_*.sql` with `include_str!`, track `(version INTEGER PRIMARY KEY, name TEXT, sha256 TEXT, applied_at TEXT)` in `_schema_migrations`, verify SHA-256 drift on boot, and apply pending migrations atomically inside `BEGIN IMMEDIATE ... COMMIT`.
- **Lean 14-table schema & 1:1 Postgres path (reconciling `14-repo-mautic-architecture.md`):** Use `UUIDv7` text keys (`Uuid::now_v7()` for B-tree locality) and JSON columns guarded by `CHECK(json_valid(col))` across 14 tables: `workspaces`, `brand_dna_versions`, `onboarding_sessions`, `onboarding_events`, `action_cards`, `autopilot_policies`, `audit_receipts`, `contacts` (+ `contact_scores`, `dnc_entries`, `frequency_rules`), `segments` (+ `segment_memberships`), `blueprints` (+ `enrollments`, `dag_jobs`, `outbound_stats`, `deferred_messages`), `aeo_seo_audits`, and `creators` (+ `ugc_campaigns`). Single-winner `dag_jobs` claiming uses SQLite's atomic `UPDATE dag_jobs SET status='claimed', claimed_at=?1 WHERE id IN (SELECT id FROM dag_jobs WHERE status='pending' AND run_at <= ?1 ORDER BY run_at ASC LIMIT 50) RETURNING *`, mapping cleanly to PostgreSQL `FOR UPDATE SKIP LOCKED` if a `sqlx` backend crate is added later behind `gtm-db`'s repository traits.

### 3.2 Zero-Node Warm Editorial Telemetry UI (`gtm-server`)
To satisfy `05-landing-page-crossover-spec.md` and `06-autopilot-spoonfed-ux.md` with **zero Node.js / npm / Tailwind CLI**:
- **Templates (`askama`):** Compile-time type-checked HTML templates (`landing.html`, `dashboard.html`, `partials/*.html`) guaranteeing zero runtime template panics and automatic HTML escaping.
- **Embedded assets (`include_str!` / `include_bytes!`):** Hand-authored CSS (`static/styles.css`, `<18 KB` gzipped, directly implementing the exact Warm Editorial Telemetry `:root` tokens from `05` §2), a `<6 KB` vanilla ES module (`static/app.js`) powering `EventSource` SSE streaming, sticky `.nav.scrolled`, `IntersectionObserver` reveals, and Linear triage hotkeys (`J`/`K`/`1`/`2`/`E`/`H`/`Z`/`Shift+A`/`Cmd+K`/`Shift+Esc`), plus optional vendored `htmx.min.js` (`~14 KB` gzipped) served with `ETag` and `Cache-Control: public, max-age=31536000, immutable`.
- **Dual Content Negotiation:** `POST /api/audit/instant` inspects `HX-Request: true` (returns Askama HTML bento skeleton wired to SSE `/api/audit/instant/{audit_id}/stream`) vs `Accept: application/json` (returns typed JSON report). `GET /llms.txt`, `/robots.txt`, and `/sitemap.xml` render dynamically from the same Rust config struct as the landing page so human and agent copy never drift (`05` §4).

### 3.3 Embedded Streamable HTTP MCP Endpoint (`POST /mcp`)
Mounted directly in `gtm-server` using standard JSON-RPC 2.0 (`serde_json`) with zero external MCP sidecar process:
- **Protocol:** `POST /mcp` handles `initialize`, `tools/list`, `tools/call`, and `resources/read` (`gtm://workspace/{id}/brand-dna`, `gtm://workspace/{id}/scoreboard`), validating `MCP-Protocol-Version` and bearer auth (permitting local loopback dev mode when bound to `127.0.0.1`).
- **Capability-gated toolset:** Read/Tier-1 tools (`gtm.audit_url`, `gtm.get_brand_dna`, `gtm.aeo_check`, `gtm.generate_llms_txt`, `gtm.seo_audit`, `gtm.run_skill`, `gtm.match_creators`, `gtm.list_queue`, `gtm.get_scoreboard`) execute immediately and return structured JSON + cost/score state (`ScoreState::PartialTechnicalOnly` when keyless). Write/Tier-2 tools (`gtm.stage_action`, `gtm.approve_card`, `gtm.trigger_kill_switch`) pass through the **exact same `gtm-autopilot` Trust Ladder, `AuditorVerdict`, and `kill_switch` checks** as the web UI—MCP can never bypass human approval or spend caps.

---

## 4. Exact Crate Choices, Rust 2024 Idioms & SSRF Defense **[Recommended]**

### 4.1 Pragmatic Crate Selection Matrix

| Concern | Chosen Crate(s) & Key Features | Why Chosen (Pragmatism + Compile Speed) |
|---|---|---|
| **Web & Middleware** | `axum` (`0.8`, `{param}` routing), `tower`, `tower-http` (`compression-br`, `compression-gzip`, `trace`, `limit`, `cors`, `request-id`) | Industry-standard, hyper-fast, native `axum::response::sse::Sse` + `KeepAlive`, minimal macro bloat. |
| **Async Runtime** | `tokio` (`rt-multi-thread`, `macros`, `net`, `sync`, `time`, `signal`), `tokio-stream` (`sync`) | Explicit feature set avoids compiling unused `tokio` modules; `JoinSet` + `broadcast` power 60s onboarding SSE. |
| **HTTP Client & TLS** | `reqwest` (`default-features = false`, `rustls-tls`, `json`, `gzip`, `brotli`, `stream`, `hickory-dns`) | Pure-Rust `rustls` avoids OpenSSL cross-platform linking failures; exposes `dns_resolver()` & custom `redirect::Policy` for SSRF pinning. |
| **HTML / XML / URL** | `scraper`, `quick-xml`, `url` | `html5ever` + CSS selectors for deterministic DOM/JSON-LD extraction; streaming zero-DOM XML for large sitemaps. |
| **Database** | `rusqlite` (`bundled`, `modern_sqlite`), `r2d2`, `r2d2_sqlite` | Zero external services, zero compile-time DB macro coupling, sub-millisecond embedded WAL queries. |
| **Templates & Text** | `askama`, `regex`, `aho-corasick` | Compile-time HTML safety; fast zero-backtracking pattern scanning for `AiTellLinter`, PII redactor, and `BotRatioFilter`. |
| **Data, IDs & Crypto** | `serde` (`derive`), `serde_json`, `uuid` (`v4`, `v7`, `serde`), `chrono` (`serde`), `sha2`, `hmac`, `base64`, `subtle` | Time-ordered `UUIDv7` keys, `artifact_sha256` hash-bound receipts, constant-time HMAC-SHA256 webhooks & RFC 8058 unsubscribe tokens. |
| **Errors & Logs** | `thiserror` (libs), `anyhow` (`gtm-server` boot), `tracing`, `tracing-subscriber` (`env-filter`, `json`) | Typed `GtmError` -> HTTP/MCP status mapping; structured per-request spans with `request_id`. |
| **Rate Limiting** | `governor` | Lock-free GCRA token bucket for `POST /api/audit/instant` (`5 req/min/IP + burst 2`, per `05` §5.2). |
| **Rust 2024 Idioms** | `resolver = "3"`, `std::sync::LazyLock`, `let-else`, native `async fn` in traits, `[workspace.lints]` | Drops `once_cell`/`lazy_static`; minimizes `async_trait` proc-macro usage (use `Pin<Box<dyn Future + Send>>` only on object-safe `dyn Skill`). |

### 4.2 4-Layer SSRF Protection Architecture (`gtm-core::ssrf` + `gtm-seo::fetcher`)
To stop SSRF, DNS rebinding, IPv4-mapped IPv6 bypasses, and redirect-to-metadata attacks (**note:** `IpAddr::is_global()` remains unstable in stable Rust `1.94.1`, so we enforce an explicit IANA/RFC 6890 bitmask filter):

1. **Layer 1 — Lexical & Scheme Gate (`gtm-core`):** Default missing scheme to `https://`, permit only `http`/`https`, reject userinfo (`@`), restrict ports to `80`/`443` (configurable in tests), reject `localhost`, `*.local`, `*.internal`.
2. **Layer 2 — Exhaustive IPv4/IPv6 + Mapped-IPv6 Blocklist (`gtm-core`):** Reject IPv4 `0.0.0.0/8`, `10.0.0.0/8`, `100.64.0.0/10` (CGNAT), `127.0.0.0/8`, `169.254.0.0/16` (link-local + cloud IMDS), `172.16.0.0/12`, `192.0.0.0/24`, `192.168.0.0/16`, `198.18.0.0/15`, `224.0.0.0/4`, `240.0.0.0/4`; for IPv6 reject `::`, `::1`, `fc00::/7`, `fe80::/10`, `ff00::/8`, `2001:db8::/32`, **and unwrap `ip.to_ipv4_mapped()`** to re-check against the IPv4 blocklist.
3. **Layer 3 — DNS-Pinning `reqwest::dns::Resolve` (`gtm-seo`):** Resolve DNS once, fail closed if *any* returned IP is blocked, and return the pinned `SocketAddr` directly to `reqwest`—eliminating TOCTOU DNS-rebinding races.
4. **Layer 4 — Redirect Re-Validation & Resource Caps:** Custom `reqwest::redirect::Policy` (`<=5` hops, re-checking lexical rules per hop while the pinned resolver re-checks DNS per hop), `connect_timeout(3s)`, `timeout(8s)`, `2 MiB` streaming body cap before DOM parsing, and zero shell/CLI execution in `gtm-server`.

```rust
// crates/gtm-core/src/ssrf.rs (pure std::net — zero async/HTTP deps, stable Rust 1.94)
use std::net::{IpAddr, Ipv4Addr, Ipv6Addr};

pub fn is_blocked_ip(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(v4) => is_blocked_v4(v4),
        IpAddr::V6(v6) => {
            if let Some(mapped) = v6.to_ipv4_mapped() {
                return is_blocked_v4(mapped);
            }
            is_blocked_v6(v6)
        }
    }
}
fn is_blocked_v4(ip: Ipv4Addr) -> bool {
    let [a, b, c, _] = ip.octets();
    ip.is_unspecified() || ip.is_loopback() || ip.is_private() || ip.is_link_local()
        || ip.is_multicast() || ip.is_broadcast() || ip.is_documentation()
        || (a == 100 && (64..=127).contains(&b))            // RFC 6598 CGNAT
        || (a == 192 && b == 0 && c == 0)                   // IETF protocol assignments
        || (a == 198 && (b == 18 || b == 19))               // Benchmarking
        || a >= 240                                         // Reserved
}
fn is_blocked_v6(ip: Ipv6Addr) -> bool {
    let seg0 = ip.segments()[0];
    ip.is_unspecified() || ip.is_loopback() || ip.is_multicast()
        || (seg0 & 0xfe00) == 0xfc00                        // fc00::/7 ULA
        || (seg0 & 0xffc0) == 0xfe80                        // fe80::/10 link-local
        || (seg0 == 0x2001 && ip.segments()[1] == 0x0db8)   // 2001:db8::/32 docs
}
```

---

## 5. Exact `Cargo.toml` Blueprint (`rustc 1.94.1`, Edition 2024) **[Recommended]**

### 5.1 Root Workspace `Cargo.toml`

```toml
[workspace]
resolver = "3"
members = [
    "crates/gtm-core",
    "crates/gtm-db",
    "crates/gtm-skills",
    "crates/gtm-aeo",
    "crates/gtm-seo",
    "crates/gtm-ugc",
    "crates/gtm-autopilot",
    "crates/gtm-server",
]
default-members = ["crates/gtm-server"]

[workspace.package]
version = "0.1.0"
edition = "2024"
rust-version = "1.94"
license = "Apache-2.0"

[workspace.lints.rust]
unsafe_code = "forbid"
future_incompatible = { level = "warn", priority = -1 }

[workspace.lints.clippy]
unwrap_used = "deny"
expect_used = "deny"
dbg_macro = "warn"

[workspace.dependencies]
# Internal workspace crates
gtm-core      = { path = "crates/gtm-core" }
gtm-db        = { path = "crates/gtm-db" }
gtm-skills    = { path = "crates/gtm-skills" }
gtm-aeo       = { path = "crates/gtm-aeo" }
gtm-seo       = { path = "crates/gtm-seo" }
gtm-ugc       = { path = "crates/gtm-ugc" }
gtm-autopilot = { path = "crates/gtm-autopilot" }

# Async, Web & HTTP
axum          = { version = "0.8", features = ["macros"] }
tokio         = { version = "1", features = ["rt-multi-thread", "macros", "net", "sync", "time", "signal"] }
tokio-stream  = { version = "0.1", features = ["sync"] }
tower         = { version = "0.5", features = ["util"] }
tower-http    = { version = "0.6", features = ["compression-br", "compression-gzip", "cors", "limit", "request-id", "set-header", "trace"] }
reqwest       = { version = "0.12", default-features = false, features = ["rustls-tls", "json", "gzip", "brotli", "stream", "hickory-dns"] }
governor      = "0.10"

# Data, Parsing, DB & Templates
rusqlite      = { version = "0.37", features = ["bundled", "modern_sqlite"] }
r2d2          = "0.8"
r2d2_sqlite   = "0.31"
scraper       = "0.24"
quick-xml     = "0.38"
askama        = "0.14"
serde         = { version = "1", features = ["derive"] }
serde_json    = "1"
url           = { version = "2", features = ["serde"] }
uuid          = { version = "1", features = ["v4", "v7", "serde"] }
chrono        = { version = "0.4", features = ["serde"] }
regex         = "1"
aho-corasick  = "1"

# Security, Errors & Telemetry
sha2          = "0.10"
hmac          = "0.12"
base64        = "0.22"
subtle        = "2"
thiserror     = "2"
anyhow        = "1"
tracing       = "0.1"
tracing-subscriber = { version = "0.3", features = ["env-filter", "json"] }

# Testing
wiremock      = "0.6"
proptest      = "1"
tempfile      = "3"

# Fast incremental dev builds: optimize heavy deps once, keep workspace crates near-instant
[profile.dev.package."*"]
opt-level = 2

[profile.release]
lto = "thin"
codegen-units = 1
strip = "symbols"
```

### 5.2 Per-Crate Dependency Manifest Map (All Inherit `[lints] workspace = true`)

| Crate | Workspace Deps | External Deps (from `[workspace.dependencies]`) | Dev Deps |
|---|---|---|---|
| `gtm-core` | *(none)* | `serde`, `serde_json`, `url`, `uuid`, `chrono`, `sha2`, `hmac`, `base64`, `subtle`, `thiserror` | `proptest` |
| `gtm-db` | `gtm-core` | `rusqlite`, `r2d2`, `r2d2_sqlite`, `tokio` (sync/rt), `serde_json`, `uuid`, `chrono`, `sha2`, `tracing` | `tempfile`, `tokio` |
| `gtm-skills` | `gtm-core` | `serde`, `serde_json`, `regex`, `aho-corasick`, `sha2`, `chrono`, `tracing` | `proptest` |
| `gtm-aeo` | `gtm-core` | `reqwest`, `serde`, `serde_json`, `url`, `regex`, `chrono`, `tracing` | `wiremock`, `tokio` |
| `gtm-seo` | `gtm-core` | `reqwest`, `scraper`, `quick-xml`, `url`, `tokio`, `serde`, `serde_json`, `regex`, `tracing` | `wiremock`, `tokio` |
| `gtm-ugc` | `gtm-core` | `serde`, `serde_json`, `uuid`, `chrono`, `sha2`, `tracing` | `proptest` |
| `gtm-autopilot` | `gtm-core`, `gtm-db`, `gtm-skills`, `gtm-aeo`, `gtm-seo`, `gtm-ugc` | `tokio`, `tokio-stream`, `serde_json`, `uuid`, `chrono`, `sha2`, `hmac`, `base64`, `subtle`, `tracing` | `wiremock`, `tempfile` |
| `gtm-server` | All 7 crates above | `axum`, `tokio`, `tokio-stream`, `tower`, `tower-http`, `askama`, `governor`, `serde`, `serde_json`, `uuid`, `chrono`, `anyhow`, `tracing`, `tracing-subscriber` | `tower`, `wiremock`, `tempfile` |

---

## 6. Testing Strategy, CI Gate & Zero-Config Boot Contract **[Recommended]**

1. **4-Tier Offline-First Test Pyramid (Zero External Network Calls):**
   - **Pure Unit + Property Tests (`gtm-core`, `gtm-skills`, `gtm-aeo`, `gtm-ugc`):** Exhaustively verify `CardState::can_transition_to`, `CreatorCampaignState`, `AutopilotPolicy` caps (`max_budget_shift_pct <= 20`, `AlwaysEscalate` never auto-executes), `AiTellLinter`, `AssetPublishBreaker`, and `proptest` fuzzing of `gtm_core::ssrf` against IPv4-mapped IPv6 (`::ffff:169.254.169.254`), octal/hex hosts, and bad schemes.
   - **SQLite Migration & Concurrency Tests (`gtm-db`):** `DbPool::open_in_memory()` runs the full migration chain in `<5 ms`, verifying schema SHA-256 checks, `ContactMerger` transactional DNC preservation, and `tokio::join!` racing two workers on one `dag_jobs` `decision_wait` row (asserting exactly one winner).
   - **Mocked Crawler & Pipeline Tests (`gtm-seo`, `gtm-aeo`, `gtm-autopilot`):** Local `wiremock::MockServer` (with explicit test-only loopback allowlist override on `SsrfPolicy`) serves deterministic HTML/SPA/robots/sitemap fixtures plus a redirect-to-private-IP SSRF trap (asserting hard rejection), verifying the full 60s `JoinSet` emits ordered `OnboardingSseEvent`s and degrades gracefully via `StageDegraded` on timeouts.
   - **In-Process Router, SSE & MCP Integration Tests (`gtm-server`):** Drive `build_router(state)` via `tower::ServiceExt::oneshot` (zero TCP port flakiness) to test `GET /` (Warm Editorial HTML + `@graph` JSON-LD), `GET /llms.txt`, `POST /api/audit/instant` (both `HX-Request: true` and JSON), SSE `Last-Event-ID` replay, `POST /mcp` (`initialize` -> `tools/list` -> `tools/call`), and `POST /api/v1/workspaces/{id}/kill-switch`.
2. **Single-Command Developer Boot & CI Gate:**
   - **Boot:** `cargo run -p gtm-server` -> binds `http://127.0.0.1:3000`, runs embedded SQLite WAL migrations on `./data/gtm.sqlite3`, serves the Warm Editorial landing page at `/`, Command Center at `/dashboard`, `/llms.txt`, and Streamable HTTP MCP at `POST /mcp`.
   - **CI Gate:** `cargo fmt --all -- --check && cargo clippy --workspace --all-targets -- -D warnings && cargo test --workspace`.
3. **Recommended Build Sequence:** **(1)** `gtm-core` + `gtm-db` migrations & tests -> **(2)** `gtm-seo` SSRF crawler + `gtm-aeo` auditor/generators -> **(3)** `gtm-skills` + `gtm-ugc` -> **(4)** `gtm-autopilot` 60s onboarding, triage queue, Trust Ladder & 4 lifecycle blueprints -> **(5)** `gtm-server` Warm Editorial UI, SSE streams, and `/mcp`.
