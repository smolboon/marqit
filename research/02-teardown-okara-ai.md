# Teardown: Okara.ai — Product, UX, Design System, GTM & Technical Architecture

> **Audit Date:** December 28, 2026 | **Target:** `https://okara.ai/` (Pillar #1 Benchmark)  
> **Evidence Basis:** Live HTTP/DOM/CSS/JS inspection of `okara.ai` (`/`, `/pricing`, `/agency`, `/mcp`, `/about`, `/subprocessors`, `/affiliates`, `/creators`, `/changelog`, `/login`, `/dashboard-preview.html`, `/tools/*`, `/agent/*`), `llms.txt`, `sitemap.xml`, Mintlify `/docs/*.md`, and published Vercel/Stripe case studies. Every section separates **Verified Facts** from **Rust Platform Recommendations**.

---

## 1. Executive Summary & Verified Product Positioning

### Verified Facts
- **Company & Origin:** Operated by **StreamOye Pte Ltd** (Singapore), founded by **Fatima Rizwan** and built by a lean 4-person core team (Vercel case study). Originally launched in late 2025 as a privacy-first multi-model AI chat workspace before pivoting in March 2026 to its flagship **"AI CMO"** autonomous marketing suite.
- **Category Claim & Core Hook:** *"Okara: The Only AI CMO That Puts Marketing on Autopilot"* (HTML `<title>`) and hero H1 *"Okara, AI that does Marketing for you — Add your website and it starts bringing you traffic, users and revenue every day."*
- **Value Anchor:** Frames itself as a direct replacement for a **$13,000–$14,000+/month marketing team** (homepage/pricing comparison table cites `$13,000+/mo` across a $5K hire, $4K SEO agency, $1.5K writer, $1.5K social manager, and $1K Reddit growth; `llms.txt` cites `$14,000+/mo`) starting at **$129/mo** (`$108/mo` annual).
- **ICP Hierarchy:** Primary ICP is **solo founders, indie hackers, and lean startups without a marketing hire**. Secondary ICPs are **digital agencies** (`/agency`, volume-tiered multi-client workspaces) and **developers/AI-native operators** (`/mcp`, 22 dedicated MCP connector pages for Claude, ChatGPT, Codex, Cursor/Grok Build, etc.), backed by 26 programmatic vertical pages (`/marketing-automation/*`, from SaaS and Ecommerce to Law Firms and Wineries).
- **Traction Signals (Self-Reported & Partner Case Studies):** Claims **150,000+ businesses/websites** across homepage and `llms.txt`; **19.9M views** across X launches (14.1M on the Mar 2026 AI CMO launch video alone); Vercel case study cites **120,000 companies** and billions of daily tokens; Stripe case study cites thousands of paying customers and surpassing **$1M ARR within two hours of launch**.
- **Verified Technical Stack (HTTP Headers, `/subprocessors`, Vercel Case Study):**
  - **Frontend / Edge:** Next.js App Router on Vercel (`Server: Vercel`, `X-Powered-By: Next.js`), Mintlify docs at `/docs` with machine-readable `/docs/llms.txt` and `agent:endpoint` (`https://okara.ai/docs/.well-known/search?q={query}`).
  - **Backend / Data / AI:** AWS (Singapore & US), Supabase (PostgreSQL), Upstash (Redis, Vector DB, message queue), Vercel AI Gateway routing OpenAI + Anthropic models, Replicate (media/video inference), **Vercel Sandboxes** (isolated execution for the Coding Agent's GitHub PRs), Stripe (subscriptions + influencer escrow wallet), PostHog, Sentry, Resend, ConvertKit, Cloudflare Turnstile.
  - **Crawler:** `Mozilla/5.0 (compatible; OkaraBot/1.0; +https://okara.ai/bot)`.

### Strategic Positioning Takeaway (Recommendation)
Okara wins mindshare by collapsing 10 fragmented point tools (Ahrefs, Semrush, Peec/Profound, Buffer, Taplio, F5Bot, Jasper, Arcads, Modash) into a single persona (**"AI CMO"**) triggered by a **single URL input**. Our Rust platform should preserve this one-URL, single-command-center framing while expanding beyond "draft queue + light distribution" into **true closed-loop GTM execution** (deep crawl + real conversion/CRM attribution + outbound/lifecycle + faster native UGC & AEO loops).

---

## 2. Core Feature & Autopilot Workflow Inventory

### Verified Architecture: The 4-Layer Operating Loop
Inspection of Mintlify docs (`/docs/dashboard/*`), `/dashboard-preview.html`, and `/changelog` (v9.4–v10.4, Nov–Dec 2026) shows Okara operates as a **shared-context multi-agent pipeline with human-in-the-loop approval**:
1. **Shared Context Layer (`Company` Panel):** Crawls the URL to synthesize 5–8 editable Markdown foundation docs—`product-information.md`, `marketing-strategy.md`, `competitor-analysis.md`, `brand-voice.md`, `content-strategy.md`, plus `Design Guide`, `Content Calendar`, `llms.txt`, `Competitor Pulse`, and global **`General instructions`** (v10.1 enforces rules across every draft and auto-fixes violations). Every agent reads these before drafting.
2. **Orchestration & Queue (`AI CMO Terminal` + `Agents Feed`):** Real-time activity terminal logs daily background runs; outputs land as actionable cards in the `Agents Feed` (`Today` / `Current` queue) with `Approve`, `Edit`, `Schedule`, `Fix`, `Reply`, `Skip`, or `Ignore` actions, plus a unified drag-to-reschedule **Calendar** and dated **Marketing Campaigns** ribbons.
3. **Conversational Control (`Talk to AI CMO` + `Okara MCP` + WhatsApp/Telegram):** Chat interface with **context pills** (attach a live Reddit thread, article, or tweet), live PageSpeed audits, public X/LinkedIn/Reddit lookups, image generation/editing (7 aspect ratios), file creation (DOCX/PDF/XLSX/CSV/MD + Google Drive in v10.4), and remote **MCP Server (`https://okara.ai/api/mcp`)** enabling execution inside ChatGPT, Claude, Codex, and IDEs with publishing/ad-spend gated off by default.
4. **Analytics Layer (Refreshed Every 6 Hours):** Six tabs—**SEO Health** (0–100 score, CWV FCP/LCP/CLS/TBT, meta/headings), **Technical** (timing, render-blocking, errors), **Backlinks**, **GEO** (0–100 score, AI readiness checklist, top citation sources, competitor share-of-voice, prompt-level answers), **Traffic** (GA4 + GSC), and **Social** (X, LinkedIn, IG, TikTok, FB).

### Verified Agent & Integration Matrix
| Agent / Module | Tier | Core Capabilities (Verified) | Execution / Publishing Mode | Credit Cost |
| :--- | :--- | :--- | :--- | :--- |
| **SEO Agent** (`/agent/seo`) | Lite+ | Sitemap/page audits, CWV, keyword gaps, ranked severity to-do list | 1-click live meta/OG/alt fixes on WP & Webflow; manual for layout/speed | 10 / analysis |
| **GEO Agent** (`/agent/geo`) | Lite+ | Tracks 15–20 buyer prompts across ChatGPT, Perplexity, Claude, Gemini; 2 daily fixes + `llms.txt` | Copy-paste snippets, 1-click "Write GEO article" (v10.2), or Coding PR | 10 / analysis |
| **Coding Agent** (`/agent/coding`) | Lite+ | Reads SEO/GEO audit, spins up Vercel Sandbox, edits repo (`schema`, `canonical`, `llms.txt`, `meta`) | Opens reviewable GitHub Pull Requests daily; human merges | Included in plan |
| **X (Twitter) Agent** (`/agent/twitter`) | Lite+ | 60+ brand-voice posts & threads/mo; cross-posting (v10.4) | OAuth auto-schedule & auto-publish or manual review | 5 / post |
| **Influencer Agent** (`/agent/influencer`) | Lite+ | Two-sided network of 300–400+ X/LinkedIn creators; brief -> ranked shortlist -> Stripe escrow -> 48h outreach -> payout | Automated email outreach & payouts; 48h auto-approve window | **10% fee** on spend |
| **Ads Agent** (`/agent/ads`) | Lite+ | Google Search plans (keywords, copy, budget) + Meta (FB/IG) image ad sets in brand colors | Always created **Paused**; explicit human confirmation to spend | ~25 Google; 20/Meta draft |
| **Writer Agent** (`/agent/writer`) | Pro | 30+ full 800–2,000 word articles/mo (6 formats: SEO, How-To, Comparison, Listicle, Case Study, Thought Leadership) + OG image | Auto-publish to WordPress, Webflow, Framer, Wix, HubSpot, Sanity, GitHub | 18 / article (+5 img) |
| **Reddit Agent** (`/agent/reddit`) | Pro | Monitors niche subreddits daily for buyer-intent threads; drafts helpful non-promotional replies | **Manual copy-paste only** (no Reddit posting API to avoid bans) | 8 / thread+reply |
| **LinkedIn Agent** (`/agent/linkedin`) | Pro | 60+ founder-voice posts/mo for personal profile or company page | OAuth auto-schedule & auto-publish or manual review | 7 / post |
| **Facebook Agent** (`/agent/facebook`) | Pro | 60+ Page posts, videos & Reels/mo + reactions/shares analytics (v9.4) | OAuth auto-schedule & auto-publish | Per-post metered |
| **UGC Videos Agent** (`/agent/ugc-video`) | Pro | Guided brief or real-person photo -> 480p/720p/1080p clips (9:16, 16:9, 1:1, etc.); up to 10-min render | Direct publish/schedule to TikTok, Instagram Reels, Facebook, or MP4 | 60 (15s); 4–10/sec |
| **Hacker News Agent** (Docs) | Pro | Show HN pitch variations in technical builder voice | Manual copy-paste | 9 / post |
| **Roadmap ("Coming Soon")** | — | Link Building Agent (homepage chip) and YouTube Agent (`/about`) | Not yet shipped | — |

---

## 3. Section-by-Section Landing Page, Copy & Design System Teardown

### Verified Design System Tokens (`25f1b2cd8f65ae88.css` & `0f0c4860bc58b6ca.css`)
Okara's `.landing` stylesheet uses a **high-craft monochrome architectural grid aesthetic** (reminiscent of Vercel/Linear/Stripe editorial systems)—pure light-mode canvas with subtle 1px hairlines, `9px × 9px` corner crosshair squares (`before:size-[9px]`) at section intersections, and a warm obsidian/oatmeal dark mode toggled in the footer:

| Token Role | Light Mode (`.landing` Default) | Dark Mode (`.dark .landing`) | Usage & Observations |
| :--- | :--- | :--- | :--- |
| **Canvas / Wash** | `--bg: #ffffff` / `--wash: #fafafa` | `hsl(20 10% 6%)` / `hsl(0 3% 10%)` | Stark white light mode; warm espresso-black dark mode |
| **Panels / Surfaces** | `--panel: #ffffff` / `--panel-2: #fafafa` | `hsl(20 6% 15%)` / `hsl(20 6% 19%)` | Elevated flat cards; subtle `--shadow: 0 24px 60px -24px rgba(22,23,26,.22)` |
| **Ink Hierarchy** | `--ink: #16171a`, `--ink-2: #3b3e44`, `--mute: #6b7079`, `--soft: #9a9ea6` | `hsl(34 23% 94%)` -> `hsl(42 10% 52%)` | 4-step neutral scale; high-contrast black/cream H1s |
| **Hairline Grid** | `--line: #e8e8ea` / `--line-2: #f0f0f1` | `hsl(30 9% 18%)` / `rgba(255,255,255,.06)` | Outer frame `border-x`, section `border-t`, chip borders |
| **Primary CTA Button** | `--btn: #16171a`, `--btn-fg: #ffffff`, `--btn-hover: #2a2c31` | `--btn: hsl(34 23% 94%)`, `--btn-fg: hsl(20 10% 6%)` | Monochrome inverted pills (`rounded-[9px]`), inset top highlight |
| **Semantic Accents** | `--green: #16a34a`, `--green-bg: #f0fdf4`, `--amber: #c98a12` | `--green: #4ade80`, `--amber: #e2b340` | Used sparingly for live metrics, citations, passed checks |
| **Typography** | **Display:** `Sora` (400–600) · **Body:** `DM Sans` (400–700) · **Mono:** `JetBrains Mono` (400–500) | Same (`next/font` self-hosted `.woff2`) | H1 `60px`/`1.05`/`-.04em`; H2 `40px`/`1.15`/`-.03em`; Mono badges `11px` uppercase `.06em` |
| **Grid & Breakpoints** | `--frame: min(1344px, calc(100% - 64px))`, `--pad: 64px` | Responsive steps at `1360px`, `1080px`, `680px` | Crisp `cubic-bezier(.2,.7,.2,1)` scroll-reveal (`.rv`) & marquee pause-on-hover |

*(Verified technical debt: The 552 KB global CSS also ships legacy `:root` tokens `--oatmeal-*`, `--auric-red-*`, `--aqua-green-*`, and `--launchpad-orange: #f97316`, and Band 10 leaks legacy `font-sora` / `max-w-7xl` styling outside the `.landing` hairline grid.)*

### Section-by-Section Landing Page Anatomy (`https://okara.ai/`)
1. **Sticky Glass Header (`backdrop-filter: saturate(1.6) blur(14px)`):** Brand mark + 5 nav items (`Products` mega-menu with 11 agents + 22 MCP targets, `Integrations` 17 connectors, `Use Cases` 12 verticals, `Pricing`, `Resources` with handbook promo card) + `Start free` & `Login` CTAs.
2. **Hero (`#start`):** Announcement pill (`New - Okara MCP | Run marketing from any chat`) -> 60px Sora H1 (*"Okara, AI that does Marketing for you"*) -> subhead -> **single-input URL form** (`placeholder="yourcompany.com"`, submit `Start trial`, disabled until non-empty) + microcopy (`7-day trial for $1 · Cancel anytime`) -> 3-column channel chip strip (**Social** 6 chips, **Organic** 5 chips incl. "Link Building Coming soon", **Paid** 4 chips) -> **Hero Interactive Product Demo**: lazy-loaded `1440×900` (`scale(0.8)`) `<iframe>` serving `/dashboard-preview.html`, a 196 KB self-contained interactive "Acme" SaaS workspace where visitors click through `Today` approvals, `Analytics`, `Context` docs, `Calendar`, and `Chat` without signing in.
3. **Trust Marquee:** *"Trusted by 150,000+ businesses, including teams at"* — clickable case-study cards (Docquity, Relate, WIS Accountancy, Synergy) + 15 recognizable brand favicons (Greystar, Lugg, Ngrok, Airbase, Instawork, Kong, Crowd Cow, MUD\WTR, Locket, etc.).
4. **Step 1 — Research (Interactive 5-Doc Preview):** H2 *"Okara researches and prepares all strategy documents first."* Tabbed document viewer for `Product Information`, `Marketing Strategy`, `Competitor Analysis`, `Brand Voice`, and `Content Strategy` with animated skeleton-fill bars (`.sk-bar`), capped by the architectural punchline: *"The handoff. Every agent reads these five documents before it writes a word."*
5. **Step 2 — Execution (`#agents`, Interactive 9-Agent Showcase):** Numbered (`01`–`09`) vertical stepper paired with rich, realistic interactive UI mockups for each agent—creator rate cards (`$300–$900`), a real-looking `r/SaaS` thread with `Full disclosure` reply & `Skip / Open in Reddit / Comment`, inline SEO meta-tag editor with keyword KD table, Writer article preview, X & LinkedIn post approval cards, GEO citation diff (*"Acme cited in 2 of 10 prompts"*), **actual TypeScript GitHub PR diff** (`+6 -1 · 2 files`, `Review / Merge`), and a vertical `9:16` muted looping `<video>` (`ugc-sample.mp4`) with timestamped script storyboard.
6. **Step 3 — Publish (`#integrations`, High-Contrast Dark Band):** Breaks visual monotony with an inverted `#110f0e` (`hsl(20 10% 6%)`) band featuring an animated SVG data-flow diagram (`landing-flow` dash-offset): **Inputs** (Website, GSC, GA4) -> **OKARA (Approved by you)** -> **9 Outputs** -> 12 publishing destinations.
7. **Okara MCP Distribution Band (`#mcp`):** *"Skip the dashboard. Ask from ChatGPT, Claude or Cursor."* One-click copyable endpoint (`https://okara.ai/api/mcp`) + `Connect Okara` CTA.
8. **Viral Launches Video Grid:** *"Launches that went viral — 19.9M views."* 6 hover-zoom 16:9 X launch videos (14.1M, 2.3M, 2.1M, 708K, 543K, 173K views) linking directly to live X posts + `/launch-library` (450+ curated launch videos).
9. **Customer Stories (8 Metric Cards) & Testimonials Grid:** Hard outcome cards (`Foremark Legal 385K+`, `HeMed +56% GA4`, `Relate +105% clicks`, `Unlayer 171,600 views / $2K`, `Qlero 8.5x impressions`) followed by a hero pull-quote and expandable 6-card testimonial wall (with `Show more`).
10. **ROI Replacement Table:** *"The $13,000/mo job from $129/mo — What CMO replaces vs. what it costs"* (7-row breakdown highlighting *"not possible"* for GEO and 24/7 availability without Okara).
11. **Dual Handbook Lead-Magnet Cards:** *The Marketing to AI Agents Handbook* + *The Viral Launch Handbook* (editorial authority + organic distribution).
12. **SEO/AEO Accordion FAQ (`#faq`) & Final URL-Input CTA (`#get-started`):** 9 FAQ items mirrored in `FAQPage` JSON-LD, followed by a `64px` H2 (*"Ready to grow?"*), repeating the exact URL input + `Start trial` bar and 5 favicons (JetBrains, Chili Piper, Sticker Mule, Photoroom, Seeking Alpha).
13. **Mega-Footer + AEO "Request AI Summary" Hack + Theme Toggle:** 8 dense link columns (for internal PageRank distribution) plus **pre-filled prompt links to ChatGPT, Claude, and Perplexity** asking the LLMs *"Why is Okara better than other marketing tools?"* / *"Explain what it's actually like to use Okara"*—an explicit AEO/GEO brand-priming tactic—plus Light/Dark buttons.

---

## 4. Onboarding & Spoonfed UX Analysis

### Verified Onboarding Flow & Friction Audit
- **Step 1 — Hero URL Input (`POST /api/agents/growth/create`):** Code inspection of chunk `64847-3e00a38bce5a1068.js` reveals that submitting `yourcompany.com` while logged out receives `401` and **redirects to `/login?website=<encoded_url>`** (Google OAuth or email magic link). Visitors do **not** get an instant unauthenticated crawl on the homepage (though the separate free tool `/tools/marketing-plan-generator` runs no-signup and outputs an ICP + top 3 channels + Week 1 plan).
- **Step 2 — Post-Login Qualification & `$1` Trial Gate (`/docs/plans.md`):** After signup and onboarding questions, users hit a Lite/Pro plan picker pushing the **7-day $1 trial** (credit card required, strictly 1 trial per card globally; reusing a card immediately cancels the trial and converts the $1 to wallet credits), with a secondary **"Continue with the free plan"** escape hatch (5 credits ≈ 50 messages; strategy docs & audit only).
- **Step 3 — Live Terminal Theater (2–8 Minutes):** Once provisioned, the **AI CMO Terminal** streams step-by-step logs (*scraping site -> building strategy docs -> running SEO audit -> seeding channels*). Lite setup takes **3–5 minutes**; Pro takes **5–8 minutes** (auto-retries 3×, preserves checkpoint progress). As of v10.1 (Dec 2026), new agents auto-initialize Articles, Reddit, X, and LinkedIn with zero "Set up" clicks required.
- **Step 4 — Spoonfed Daily Habit Loop:** Every morning, `Talk to AI CMO` posts an unprompted **Daily Rundown**, WhatsApp/Telegram push daily digests, and the `Today` queue in `Agents Feed` narrows the work to 5–7 bite-sized cards (`Approve`, `Edit`, `Skip`).

### Verified Onboarding Friction & Failure Modes (`/docs/guides/cmo-setup-guide.md`, `/docs/faq.md`)
- **Strict URL Normalization Bug/Limit:** Rejects `www.okara.ai`, deep paths (`site.com/blog/post/123`), query strings, and protocols in docs guidance.
- **Fragile Non-JS Crawler:** `OkaraBot/1.0` fails with *"Content could not be extracted"* on SPA/client-rendered sites without SSR HTML, or behind Cloudflare/Fastly WAFs (requiring manual WAF allowlisting).
- **Destructive URL Edits:** Changing a project's URL permanently **deletes all historical SEO/GEO/article/strategy data** and cannot run while onboarding is active.
- **Zero-to-Live Cold Wait:** 5–8 minutes behind a login + $1 card wall before seeing your own site's real output—creating avoidable drop-off compared to streaming a live audit within 15 seconds pre-auth.

---

## 5. Pricing, Packaging & GTM Motion

### Verified Pricing & Unit Economics (`/pricing`, `/agency`, `/docs/plans.md`, `/docs/credits.md`)
| Tier | Monthly | Annual (2 Mos Free) | Included Credits | Key Entitlements & Gating |
| :--- | :--- | :--- | :--- | :--- |
| **Free** | `$0` | `$0` | 5 credits (~50 msgs) | Website crawl, strategy docs, competitor analysis, SEO audit (no GEO tab, no daily execution) |
| **AI CMO Lite** | `$129/mo` | `$1,290/yr` (`$108/mo`) | 2,000 / mo (no rollover) | 7-day `$1` trial; Strategy docs, SEO, GEO (15–20 prompts), X (60+/mo), Influencer (+10% fee), Coding PRs, Ads, MCP |
| **AI CMO Pro** | `$249/mo` | `$2,490/yr` (`$208/mo`) | 2,000 / mo (no rollover) | 7-day `$1` trial; Everything in Lite + Writer (30+ articles/mo), Reddit (60+/mo), LinkedIn (60+/mo), Facebook (60+/mo), UGC Videos (30+/mo) |
| **Enterprise** | Custom | Custom | Custom volume | SSO, RBAC, audit logs, contractual uptime SLAs, private Slack, custom multi-site pricing |
| **Agency Volume** (`/agency`) | `$129` (1st) -> `$117` -> `$104` -> `$91` -> **`$78` (`$77.40`)** (5th+) | `$1,290` -> `$774/yr` (5th+, 40% off) | Per-client workspace | Automated progressive discount (10%–40% off); no client minimums; separate context per site |
| **Top-Up Packs** (Never Expire) | — | — | **Starter:** 860 for `$45` (`$0.052/cr`) · **Growth:** 2,000 for `$90` (`$0.045/cr`) · **Scale:** 4,600 for `$180` (`$0.039/cr`) | Required when monthly balance hits 0 (hard pause on scheduled runs & chat); typical Pro full-blast uses ~1,700 cr/mo |

### Verified Multi-Engine GTM Flywheel (486 Sitemap URLs!)
Okara practices aggressive, multi-channel **dogfooding** that explains its rapid rise to 150K+ signups:
1. **Programmatic SEO & Editorial Machine (486 indexed URLs):** **217 `/blog` posts** (heavily dominated by high-traffic "Startup Valuation & Revenue" teardowns like Stripe/Linear/Anthropic/Ramp + competitor "Alternatives" listicles for Typefully, Taplio, Surfer, F5Bot, GummySearch, Clearscope), **80 `/skills/*` methodology pages** (each bundling a downloadable skill + live agent CTA), **27 `/marketing-automation/*` vertical pages**, **22 `/mcp` AI-app pages**, **17 `/integration/*` pages**, **16 `/prompts/*` pages**, and **11 `/customers/*` case studies**.
2. **11 Free Engineering-as-Marketing Tools (`/tools/*`):** `Site Audit`, `Marketing Plan Generator`, `AI Humanizer`, `LLMs.txt Generator`, `Schema Markup Generator`, `Meta Tag Checker`, `Meta Description Generator`, `Robots.txt` & `Sitemap.xml` Generators, `UTM Builder`, `X Video Downloader`. Plus `/launch-library` (450+ viral X launch videos) and `/viral-launch-x-handbook`.
3. **Self-Feeding Viral Launch & Creator Marketplace Flywheel:** Okara runs its own launches on X via its own **400+ creator network** (`/creators`, $100K+ spent, 120+ campaigns, 10% platform take-rate)—simultaneously generating 19.9M brand impressions and proving the Influencer Agent in public.
4. **Distribution-First Partnerships & Paid Retargeting:** Dual affiliate stack (**Rewardful + Impact.com**, 20% recurring for 6 months, 60-day cookie, instant approval, 400+ active affiliates), infrastructure co-marketing (Vercel, Stripe, Deel case studies), and full retargeting pixel coverage (GA4, Meta, LinkedIn, X, Reddit, Google Ads, Microsoft Clarity, and OpenAI `oaiq.min.js`).
5. **AEO-Native Self-Optimization:** Full `Organization` + `SoftwareApplication` + `FAQPage` + `OfferCatalog` JSON-LD, exhaustive 32 KB `llms.txt`, Mintlify agent-search endpoint, and footer "Request AI summary" prompt links to ChatGPT/Claude/Perplexity.

---

## 6. Strengths, Weaknesses & Opportunities to Surpass Okara in Rust

### Verified Strengths to Adopt in Our Platform & Landing Page
- **Single-URL Command Framing & 5-Doc Grounding Contract:** Making editable Markdown strategy docs the single source of truth read by every downstream agent prevents brand drift and creates immediate user trust.
- **Hero Interactive Sandbox (`dashboard-preview.html`):** Embedding a fast, zero-auth, clickable static workspace directly below the hero fold lets visitors *feel* the approval-queue UX in 5 seconds.
- **Architectural Editorial Visual Language:** Monochrome obsidian/white hairline grid, corner crosshairs, `Sora` + `DM Sans` + `JetBrains Mono`, and realistic artifact previews (actual GitHub PR diffs, Reddit cards, GEO prompt diffs, looping 9:16 UGC previews) signal engineering credibility over generic "purple-gradient AI slop."
- **MCP-First Distribution + Guardrailed Autonomy:** Exposing the entire marketing engine as an authenticated MCP server (`publishing` and `ad spend` off by default) captures developer and AI-native buyers where they already live.
- **Engineering-as-Marketing & Skills Library:** Free, instant diagnostic tools (`Site Audit`, `llms.txt`, `Schema`, `Marketing Plan`) + downloadable skills build organic SEO/AEO authority that compounds.

### Verified Gaps & Weaknesses Exposed in This Audit
1. **Auth-Walled Hero Hook & Slow 5–8 Min Setup:** Submitting a URL on `/` hits a `401` -> `/login` -> `$1` card wall before delivering any personalized value, then waits 3–8 minutes on sequential serverless jobs.
2. **Shallow Crawling & JS Blindness:** `OkaraBot/1.0` fails on SPAs, WAFs, `www.` prefixes, and deep URLs, and only refreshes analytics every 6 hours.
3. **Thin GEO/AEO Coverage (15–20 Prompts Cap) & No Attribution Loop:** Capping GEO tracking at 15–20 prompts (with inconsistent copy claiming 15 vs. 20 across `/pricing`) is superficial for multi-product SaaS; analytics stop at GA4/GSC/social vanity metrics with **zero CRM/Stripe/pipeline revenue attribution**.
4. **Missing Core GTM Channels:** Zero **email marketing / outbound cold sequences / lifecycle drip automation**, no CRM sync (HubSpot CRM/Attio/Salesforce pipeline), no automated programmatic SEO page builder (only 1-by-1 blog drafts), no YouTube/podcast repurposing, and **Reddit is manual copy-paste only**.
5. **Slow, Low-Res UGC & Strict Credit Cliffs:** Default UGC clips render at `480p` and take up to 10 minutes; 60–120 credits per video quickly exhausts the fixed 2,000-credit Pro cap (same 2,000-credit ceiling on Lite and Pro!), hard-pausing all agents at zero.
6. **Copy & Packaging Drift:** Contradictory homepage vs. `/pricing` FAQ on auto-posting ("No — by design" vs. "Yes"), `$13K` vs. `$14K` replacement claims, legacy "Max plan" doc references, and non-white-labeled agency workspaces ($77.40+/site with zero shared cross-client intelligence).

### Concrete Blueprint: How Our Rust Autopilot Platform Surpasses Okara (Recommendations)
| Dimension | Okara Baseline (Verified) | Our Rust Platform Advantage (Target Architecture) |
| :--- | :--- | :--- |
| **Zero-Friction Hero Magic** | Hero form redirects to `/login` + `$1` card wall; 5–8 min setup | **Sub-15s unauthenticated SSE live stream** directly on `/` (Rust `reqwest` + headless Chromium/CDP fallback + streaming HTML/JSON-LD/GEO probe) generating a live scorecard + 3 ready assets *before* signup. |
| **Crawler & Technical SEO/AEO** | `OkaraBot/1.0` HTML-only; fails SPAs/deep paths; 6h refresh | **Native Rust async crawler (`tokio` + `scraper`/`lol_html` + optional headless renderer)** crawling 500+ URLs/sec with real CWV, broken-link graph, JS hydration diff, canonical/redirect tree, and continuous webhook-triggered re-audits. |
| **AEO / GEO Depth** | 15–20 prompts across 4 engines; 2 daily tips | **100–500+ clustered buyer-intent prompts** with deterministic citation-graph tracking, RAG-readiness scoring, automated entity/FAQ/comparison-page PRs, and live `llms.txt` + `llms-full.txt` + JSON-LD generation kept in sync via GitHub App. |
| **True Closed-Loop GTM** | Traffic/clicks/impressions; no email/outbound/CRM | **Full-funnel revenue loop:** Connect Stripe/PostHog/CRM (HubSpot/Attio) so agents see *which* SEO page, Reddit thread, UGC hook, or cold sequence drove paid conversions—automatically reallocating effort via multi-armed bandit scoring. |
| **UGC & Creative Velocity** | Up to 10-min render, 480p default, isolated clips | **Rust media pipeline (`ffmpeg`/FFmpeg-next + parallel provider routing)** generating multi-hook A/B variations (hook/body/CTA modular assembly, auto-captions, brand overlays, 1080p native) in <90s, feeding directly into Meta/TikTok/Shorts performance feedback. |
| **Spoonfed Autonomy & Cost** | Hard pause at 2,000 credits; same cap on Lite & Pro; manual Reddit | **Rust single-binary efficiency + BYOK/transparent compute metering** (10× lower infra overhead than serverless Node/Vercel Sandboxes), tiered autonomy dial (*Copilot -> Review Queue -> Guardrailed Autopilot*), and **multi-workspace white-label agency mode** with client approval links. |
| **Developer & Agent Native** | Remote MCP (`1 credit/call`) | **First-class Rust CLI + local/remote MCP server + GitHub App** with zero-latency local repo inspection, compile-verified SEO/AEO PRs (`cargo`/`next build` check before PR), and Git-versioned Brand Brain (`brand.toml` + Markdown docs). |
