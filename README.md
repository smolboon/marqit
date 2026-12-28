<div align="center">

  <img src="assets/logo.svg" alt="Marqit Logo" width="120" height="120" />

  <h1>Marqit</h1>

  <p>
    <strong>Full-suite SEO, Answer Engine Optimization (AEO), Go-To-Market (GTM), and 0%-fee Creator Ops operating system—built in Rust and deployed globally on Cloudflare Edge.</strong>
  </p>

  <p>
    <a href="https://github.com/smolboon/marqit/releases"><img src="https://img.shields.io/badge/version-0.1.0-111111.svg" alt="Version" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-157A45.svg" alt="License" /></a>
    <a href="https://marqit.si/health"><img src="https://img.shields.io/badge/build-passing-157A45.svg" alt="Build Status" /></a>
    <a href="https://marqit.si"><img src="https://img.shields.io/badge/Rust-2024%20%7C%20unsafe%20forbid-111111.svg" alt="Rust Edition 2024" /></a>
    <a href="https://marqit.si/llms.txt"><img src="https://img.shields.io/badge/MCP-18%20Live%20Tools-157A45.svg" alt="MCP Server" /></a>
  </p>

  <p>
    <a href="#getting-started">Quick Start</a> •
    <a href="MASTER_PLAN.md">Architecture Spec</a> •
    <a href="https://marqit.si">Live Demo</a> •
    <a href="https://marqit.si/leaderboard">AI Leaderboard</a> •
    <a href="https://github.com/smolboon/marqit/issues">Report Bug</a> •
    <a href="https://github.com/smolboon/marqit/issues">Request Feature</a>
  </p>

</div>

---

![Marqit Command Center Demo](assets/demo.png)

## Table of Contents

- [Why Marqit?](#why-marqit)
- [Use Cases](#use-cases)
- [Functionality & Features](#functionality--features)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Usage](#usage)
- [Configuration](#configuration)
- [Running Tests](#running-tests)
- [Roadmap](#roadmap)
- [Troubleshooting & FAQ](#troubleshooting--faq)
- [Contributing](#contributing)
- [License](#license)

---

## Why Marqit?

Modern growth teams juggle 6–10 disconnected subscriptions across technical SEO crawlers, AI search trackers, content optimizers, enrichment/outbound sequencers, and creator marketplaces that take 10–20% platform fees—while each tool remains blind to the others and leaks unverified AI slop. Marqit unifies **SEO, AEO, GTM, and Creator Ops** around one deterministic **Brand DNA** and human-in-the-loop **Autopilot Queue** at **0% data and escrow markup**.

- **Zero Platform Markup (BYOK & 0% Escrow Fee):** Run audits, crawling, DNS checks, and 48 marketing playbooks keyless at `$0`, or connect your own OpenAI, Perplexity, Anthropic, Gemini, Resend, Postmark, or GitHub tokens in browser session headers—never persisted on the server.
- **Deterministic Quality & Compliance Gates:** Every draft passes Anti-Slop, Brand Voice, 5-gram anti-thin pSEO (`<=30%` overlap), RFC 8058 unsubscribe, fail-closed DNC, FTC `#ad` verification, and 4-layer SSRF defenses before execution.
- **Dual Runtime—Cloud Edge or Local-First Rust:** Run instantly on Cloudflare Workers + KV (`https://marqit.si`), or compile and self-host the 8-crate **Rust Edition 2024** (`unsafe_code = "forbid"`) binary backed by local SQLite WAL with zero vendor lock-in.

### How It Compares

| Feature | Marqit | Legacy SEO / AEO Suites | Outbound & Creator Point Tools |
| :--- | :---: | :---: | :---: |
| **Full-Suite SEO + AEO + GTM + Creators Unified** | ✅ | ❌ | ❌ |
| **0% Usage Markup (BYOK) & 0% Creator Escrow Fee** | ✅ | ❌ | ❌ |
| **1-Click GitHub PR Bot, Hosted Proxy & CMS Drafts** | ✅ | ⚠️ Partial | ❌ |
| **Native 18-Tool Streamable HTTP MCP Server** | ✅ | ❌ | ❌ |
| **Self-Hostable Rust Binary + Portable JSON Backup** | ✅ | ❌ | ❌ |

---

## Use Cases

- **AI-Era Search & Agent Readiness (AEO):** Drop any domain to run a 14-bot RFC 9309 crawler audit, grade RAG passage extractability, ship a 6-file Agentic Web Kit (`/llms.txt`, `/llms-full.txt`, `/.well-known/ai-business.json`, `robots.txt`, JSON-LD `@graph`, GitHub CI gate), or serve manifests via Marqit's zero-code Hosted Proxy (`/proxy/<domain>/*`).
- **Technical & Safe Programmatic SEO:** Crawl multi-page site graphs for broken links, orphan pages, duplicate metadata, and Core Web Vitals, then compile comparison/alternatives/integration batches guarded by real 5-gram anti-thin collision checks.
- **Signal-Based GTM & Multi-Client Agency Ops:** Verify live hiring/AEO/DNS buying signals before outreach, dispatch via BYOK Resend/Postmark with fail-closed DNC, run 0%-fee creator sponsorships with consolidated W-9/1099 invoicing, and manage multiple clients with zero-login review portals and executive rollups.
- **Agent-Native Growth Automation (MCP):** Drive audits, content optimization, RAG grading, signal scanning, and PR previews directly from Claude Code, Cursor, or Codex via `POST /mcp` while keeping external writes behind human approval.

> **When *not* to use this:** Not designed as a bulk spam-blasting cold email farm, an automated Reddit/HN/X bot poster (community channels are hard-locked to manual Copy & Open), or a heavy petabyte-scale data warehouse.

---

## Functionality & Features

- **Full-Suite SEO OS:** Multi-page BFS crawler (4xx/5xx, orphans, canonicals, alt tags, link graph), Live Google PageSpeed Insights v5 Core Web Vitals, Semantic Content & Keyword Cannibalization Studio, and Safe 5-gram-gated pSEO Batch Factory.
- **Full-Suite AEO OS:** 14-bot RFC 9309 search-vs-training crawler matrix with rational veto scoring, AI Agent X-Ray lens, Chunk-Level RAG Passage Grader with 50-word Answer Capsules, Citation Source Reverse-Engineer & Hallucination Firewall, 1-line cookie-free AI Referral Beacon (`/beacon.js`), Custom Buyer Prompt Lab, Live `robots.txt`/Schema.org Playground Validator, and Public AI-Era Readiness Leaderboard (`/leaderboard`).
- **Full-Suite GTM & Creator Ops:** Live Buying-Signal Radar ("No Link, No Signal"), Enterprise DNS Auth Auditor (SPF, DMARC, 8 DKIM selectors, MX, BIMI), Lightweight Multi-Touch CRM, 4 Zero-Config Lifecycle Blueprints, Bring-Your-Own-Creator (BYOC) scorer, two-way zero-login `/brief/<token>` portals, FTC `#ad`-gated 0%-fee escrow FSM, W-9/1099 tracking, and printable Consolidated Invoices (`/invoice/<token>`).
- **Last-Mile Connectors & 24/7 Self-Healing Monitor:** 1-click inline Queue → Connector handoff to the Live GitHub PR Bot, BYOK Resend/Postmark Email Dispatch, Direct CMS Draft Publisher (WordPress, Webflow, Webhooks—always `draft_only`), Zero-Code Hosted Agentic Proxy, 24/7 Cron Drift Monitor, Multi-Client Agency Portfolio Rollup, and Portable Workspace JSON Export.
- **48 Compiled Marketing Skills & 18-Tool MCP Server:** Deduplicated skill pack across 8 pillars with a Linear-speed keyboard triage queue (`J`/`K`, `1` Approve with 45s undo buffer, `2` Reject & Teach Brand DNA, `Shift+Esc` Kill Switch) and Streamable HTTP JSON-RPC 2.0 MCP at `POST /mcp`.

---

## Architecture

Marqit pairs a clean-room **8-crate Rust Edition 2024** core (for self-hosted, local-first SQLite execution) with a modular **Cloudflare Workers + KV + Static Assets** edge runtime serving the exact same UI, security invariants, and MCP contract globally.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/architecture-light.svg" />
    <img src="assets/architecture-light.svg" alt="Marqit System Architecture — generated with Archify" width="100%" />
  </picture>
</p>

> *Architecture diagram generated with [Archify](https://github.com/tt-a1i/archify) from repository source. Both the Cloudflare Edge Worker and self-hosted Rust Axum server expose the same HTTP API, `/proxy/<domain>/*` manifest proxy, and 18-tool `POST /mcp` interface; every crawl, draft, and outbound call passes deterministic SSRF, Anti-Slop, FTC `#ad`, and fail-closed DNC gates before staging 11-state `ActionCard` items for human-approved connector dispatch and SHA-256 receipt logging.*

### Key Components

| Component | Responsibility | Location |
| :--- | :--- | :--- |
| **Core Domain & Security** | Brand DNA, 11-state ActionCard FSM, Trust Ladder, 4-layer SSRF IPv4/IPv6 guard, micro-USD ledger | `crates/gtm-core/` |
| **Persistence & Ledgers** | SQLite WAL migrations, atomic spend caps, fail-closed DNC, hash-chained receipts, double-entry escrow | `crates/gtm-db/` |
| **SEO & AEO Engines** | Async SSRF-pinned crawler, 14-bot RFC 9309 auditor, RAG passage grader, content optimizer, anti-thin pSEO | `crates/gtm-seo/`, `crates/gtm-aeo/` |
| **Skills, UGC & Autopilot** | 48 compiled skills, Anti-Slop/Voice/CopyAndOpen gates, FTC-gated creator FSM, lifecycle orchestration | `crates/gtm-skills/`, `crates/gtm-ugc/`, `crates/gtm-autopilot/` |
| **Rust HTTP + MCP Server** | Axum web server, embedded unified UI, `/mcp`, `/proxy/*`, `/leaderboard`, `/llms-full.txt`, `/beacon.js` | `crates/gtm-server/` |
| **Cloudflare Edge Runtime** | Modular ESM Worker (`worker.js`, `seo-suite.js`, `aeo-suite.js`, `gtm-suite.js`, `connectors-suite.js`, `growth-os.js`) | `cloudflare/` |

<details>
<summary><strong>📂 View Project Directory Structure</strong></summary>

```text
marqit/
├── assets/                     # Brand logo, Command Center demo, and Archify architecture SVGs
├── cloudflare/                 # Cloudflare Workers modular ESM edge runtime
│   ├── worker.js               # Main HTTP router, session isolation, 18-tool MCP, cron monitor
│   ├── seo-suite.js            # BFS crawler, CWV telemetry, semantic optimizer, 5-gram pSEO
│   ├── aeo-suite.js            # RAG passage grader, citation reverse-engineer, AI beacon
│   ├── gtm-suite.js            # Enterprise DNS auth, buying-signal radar, CRM attribution
│   ├── connectors-suite.js     # GitHub PR bot, BYOK email, CMS drafts, Google PSI, invoices, agency rollup
│   └── growth-os.js            # Live robots/schema validator, leaderboard, self-healing drift monitor
├── crates/                     # 8-crate Rust Edition 2024 workspace (unsafe_code = "forbid")
│   ├── gtm-core/               # Domain models, FSMs, SSRF policy, micro-USD types
│   ├── gtm-db/                 # SQLite WAL store, atomic caps, DNC, hash-chained receipts
│   ├── gtm-seo/                # Technical SEO crawler, content optimizer, pSEO gates
│   ├── gtm-aeo/                # 14-bot RFC 9309 auditor, rational veto scoring, RAG grader
│   ├── gtm-skills/             # 48 compiled skills + deterministic Anti-Slop/Voice gates
│   ├── gtm-ugc/                # Creator steadiness screening, briefs, 0% escrow FSM
│   ├── gtm-autopilot/          # Workspace orchestration, queue triage, kill switch
│   └── gtm-server/             # Axum server + embedded static landing & Command Center UI
├── scripts/                    # Cloudflare Build Output v1 & static export build scripts
├── research/                   # 20 primary-source architecture & UX teardown reports
├── MASTER_PLAN.md              # Synthesized architecture & product specification
├── Cargo.toml                  # Rust workspace manifest
├── Dockerfile                  # Multi-stage Debian/Rust self-host container
├── docker-compose.yml          # Self-hosted Marqit + Caddy HTTPS stack
└── .env.example                # Sample environment configuration
```

</details>

---

## Getting Started

### Prerequisites

- **Rust** `>= 1.94` (Edition 2024) for self-hosting the local binary
- **Node.js** `>= 20.0` for syntax verification & Cloudflare Build Output v1 packaging
- **Docker** (optional) for containerized self-hosting with automatic HTTPS via Caddy

### Installation

```bash
# Clone the repository
git clone https://github.com/smolboon/marqit.git

# Navigate to the project directory
cd marqit

# Copy environment template
cp .env.example .env

# Run the self-hosted Rust server locally (serves UI, API & MCP on http://127.0.0.1:3000)
cargo run -p gtm-server
```

Or run with Docker Compose:

```bash
docker compose up --build -d
```

---

## Usage

### CLI / Self-Hosted Server

```bash
# Start with custom bind address and SQLite path
GTM_BIND=0.0.0.0:3000 GTM_DB_PATH=./data/gtm.sqlite3 cargo run --release -p gtm-server
```

Open `http://127.0.0.1:3000/` for the landing page & instant URL audit, `http://127.0.0.1:3000/dashboard` for the 8-tab Command Center, or `http://127.0.0.1:3000/leaderboard` for the AI-Era Readiness Index.

### Programmatic HTTP & MCP API

```bash
# 1. Run a free, keyless instant SEO + AEO + DNS + X-Ray audit
curl -sS -X POST https://marqit.si/api/audit/instant \
  -H "Content-Type: application/json" \
  -d '{"url": "https://resend.com"}' | jq '{domain, aeo: .aeo.technical_score, seo: .seo.seo_score, grade: .agent_xray.letter_grade}'

# 2. Connect Claude Code to Marqit's live 18-tool MCP server
claude mcp add --transport http marqit https://marqit.si/mcp

# 3. Call an MCP tool directly over Streamable HTTP JSON-RPC 2.0
curl -sS -X POST https://marqit.si/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}' | jq '.result.tools | length'
```

---

## Configuration

Configure the self-hosted Rust server via environment variables in `.env` (see [`.env.example`](.env.example)):

| Variable | Description | Required | Default |
| :--- | :--- | :---: | :--- |
| `GTM_BIND` | Exact `host:port` bind address (overrides `PORT`) | No | `127.0.0.1:3000` |
| `PORT` | HTTP listen port when `GTM_BIND` is unset (binds `0.0.0.0`) | No | `3000` |
| `GTM_BASE_URL` | Canonical public URL for `/llms.txt`, `/robots.txt`, and `/sitemap.xml` | No | `https://marqit.si` |
| `GTM_DB_PATH` | Path to local SQLite WAL database file | No | `./data/gtm.sqlite3` |
| `RUST_LOG` | Tracing filter (`error`, `warn`, `info`, `debug`, `trace`) | No | `info,tower_http=info` |

> **Session-Only BYOK Headers (Zero Server Storage):** Optional provider keys (`X-Marqit-Byok-Key`, `X-Marqit-Github-Token`, `X-Marqit-Email-Key`, `X-Marqit-Cms-Token`, `X-Marqit-Psi-Key`) stay strictly in browser session headers and are never written to KV or SQLite.

---

## Running Tests

```bash
# Run all 18 Rust workspace unit & integration tests
cargo test --workspace

# Enforce zero Clippy warnings across all 8 crates
cargo clippy --workspace --all-targets -- -D warnings

# Verify Cloudflare Edge ESM modules and Command Center JS syntax
node --check cloudflare/seo-suite.js cloudflare/aeo-suite.js cloudflare/gtm-suite.js \
  cloudflare/connectors-suite.js cloudflare/growth-os.js cloudflare/worker.js \
  crates/gtm-server/static/app.js

# Package Cloudflare Build Output v1 artifact
bash scripts/build-cloudflare.sh
```

---

## Roadmap

- [x] **Wave 1 — Core Engine & Unified Design System:** 8-crate Rust Edition 2024 workspace, 48 compiled skills, Anti-Slop/Voice gates, 14-bot RFC 9309 AEO auditor, 4-layer SSRF defense, Gallery Monochrome UI (`v0.1.0`)
- [x] **Wave 2 — Full-Suite SEO, AEO & GTM OS:** Multi-page BFS crawler, semantic optimizer, 5-gram pSEO factory, RAG passage grader, citation reverse-engineer, AI referral beacon, buying-signal radar, enterprise DNS audit, lightweight CRM
- [x] **Wave 3 & 4 — Last-Mile Connectors & Agency OS:** 1-click Live GitHub PR Bot, BYOK Resend/Postmark dispatch (DNC + RFC 8058), draft-only WordPress/Webflow CMS publisher, Zero-Code Hosted Agentic Proxy, Live Google PSI CWV, W-9/1099 consolidated creator invoicing, Multi-Client Portfolio Rollup
- [x] **Wave 5 — Viral Distribution & Self-Healing:** Public AI-Era Readiness Leaderboard (`/leaderboard`), 24/7 Self-Healing Drift Monitor, Live `robots.txt` & Schema.org Playground Validator, Custom Buyer Prompt Lab, 1-click inline Queue → Connector handoff, Portable JSON Export, 18-tool MCP server
- [ ] **v0.2 — OAuth Team Sync & Scheduled Reports:** Multi-user team RBAC, automated weekly executive email digests, and live Stripe Connect / ACH creator payout rails
- [ ] **v0.3 — Multi-Region Rank & Citation Tracking:** Historical SERP position tracking paired with scheduled multi-engine ChatGPT/Perplexity/Claude/Gemini citation share diffs

See the [open issues](https://github.com/smolboon/marqit/issues) for a full list of proposed features and known issues.

---

## Troubleshooting & FAQ

<details>
<summary><strong>Cargo fails to reach crates.io behind a corporate/local TLS proxy</strong></summary>
<br />
Cargo reads <code>CARGO_HTTP_CAINFO</code> rather than <code>SSL_CERT_FILE</code>. Export your CA bundle before building:

```bash
CARGO_HTTP_CAINFO="$SSL_CERT_FILE" cargo test --workspace
```
</details>

<details>
<summary><strong>Google PageSpeed Insights (CWV) returns a daily keyless quota warning</strong></summary>
<br />
Google's shared keyless PSI v5 quota can rate-limit high-volume requests. Pass your own free Google PageSpeed Insights API key via the <code>X-Marqit-Psi-Key</code> header for dedicated live Lighthouse + CrUX scores while edge CWV telemetry remains active as fallback.
</details>

<details>
<summary><strong>Will Marqit ever auto-publish, post to Reddit/HN, or spend money without approval?</strong></summary>
<br />
No. New workspaces default to Level 1 Co-Pilot (100% manual approval with a live 45-second undo buffer), Reddit/HN/Product Hunt are hard-locked to manual Copy &amp; Open, CMS publishing enforces <code>draft_only</code>, and the <code>Shift+Esc</code> Kill Switch halts all queued execution immediately.
</details>

<details>
<summary><strong>Can I self-host Marqit for commercial or agency client work?</strong></summary>
<br />
Yes. Marqit is licensed under the Apache-2.0 License and can be self-hosted via Rust or Docker with full portable workspace JSON exports and zero vendor lock-in.
</details>

---

## Contributing

Contributions make open source better. To contribute:

1. Fork the repository.
2. Create your feature branch (`git checkout -b feat/amazing-feature`).
3. Commit your changes using [Conventional Commits](https://www.conventionalcommits.org/) (`git commit -m 'feat: add amazing feature'`).
4. Push to the branch (`git push origin feat/amazing-feature`).
5. Open a Pull Request.

For larger changes, please open an issue first to discuss what you would like to change.

---

## License

Distributed under the Apache-2.0 License. See [`LICENSE`](LICENSE) for more information.

<p align="right">(<a href="#marqit">back to top</a>)</p>
