# Landing Page Crossover Specification: Okara × Passionfroot × Treg (Rust-Served)

> **Epistemic Boundary**: Section 1 documents **verified facts** fetched directly from live HTML, CSS, JSON-LD, and `/llms.txt` responses of `https://okara.ai/`, `https://www.passionfroot.me/`, and `https://treg.to/`. Sections 2–5 define the **recommended build-ready specification** for our Rust-served Marketing + GTM + AEO + SEO + UGC autopilot platform (brand placeholder `{{BRAND}}`, e.g. *AutopilotGTM*). Any illustrative demo numbers or testimonials in Sections 3–5 are template scaffolding marked `[POPULATE WITH VERIFIED TELEMETRY]` and must never ship as unverified claims.

---

## 1. Verified Reference Audit & Crossover Synthesis

### 1.1 Grounded Evidence from Live Site Inspection

| Dimension | Okara (`okara.ai`) — Verified | Passionfroot (`passionfroot.me`) — Verified | Treg (`treg.to`) — Verified |
| :--- | :--- | :--- | :--- |
| **Core Positioning** | "Okara, AI that does Marketing for you" (AI CMO on autopilot; SEO, GEO/AEO, Reddit, X, LinkedIn, UGC, Coding, Ads agents) | "The Agentic Marketing OS for the AI era" / "Meet Zest, Creator marketing, finally simple" (Dual-sided Brands + Creators) | "One API to supercharge your agent" ("OpenRouter for agent tools and data, pay per call", 4,600+ tools / 150+ providers) |
| **Typography** | Display: `Sora`; Body: `DM Sans`; Telemetry/Code: `JetBrains Mono` | Display: `new-kansas` (Adobe Typekit serif); Body: `Nunito Sans`; Notes: `Caveat` | Body: `Geist`; Mono: `Geist Mono`; Display accent: `TregPixel` |
| **Surface Palette** | Crisp white `--bg: #ffffff`, `--wash: #fafafa`, `--line: #e8e8ea`, dark oatmeal theme tokens | Warm editorial cream `--surface-50: oklch(99.3% .004 96)`, `--playbook-cream: #fff8ef`, `--playbook-paper: #f7f3ec`, `--ink-200: #edeae4` | Architectural off-white `--bg: #FBFBF8`, `--bg2: #F3F3EF`, `--card: #FFFFFF`, `--line: rgba(16,17,15,.1)` |
| **Ink & Accents** | `--ink: #16171a`, `--green: #16a34a`, `--amber: #c98a12`, `--launchpad-orange: #f97316` | `--playbook-ink: #1c1d1e`, coral `#EB6928` / `#fd8856`, violet `#B26BF5`, rose `#EE5968`, emerald `#3EBB85` | `--ink: #10110F`, `--acc: #118453`, `--acc2: #3DDC97`, `--bad: #E2553F`, `--key: #B07C00` |
| **Hero & Signature UX** | Zero-friction URL-drop input (`placeholder="yourcompany.com"`, auto-favicon); 5 Strategy Docs first; live ChatGPT/Perplexity proof + `APPROVED BY YOU` badges; `$13,000/mo` vs `$129/mo` anchor | Multi-layer optical `oklch` border shadows (`--shadow-border-subtle`); `24px` tactile cards; 3-step tabs (`Plan strategy`/`Run campaign`/`Measure results`); goal pills & `FrootWallet` payout controls | Sticky frosted glass `.nav.scrolled` (`64px`, `blur(14px)`); radial dot-grid `.hero::before`; `20px`-radius `1px`-hairline `.bento`; real-time benchmark routing; `0% Markup` vendor cost math |
| **AEO / Structured Data** | 2 JSON-LD blocks (`@graph` + `FAQPage`); **`/llms.txt` live (200 OK, ~32 KB)** | 4 JSON-LD blocks (`Organization`, `WebSite`, `SoftwareApplication`, `FAQPage`); `/llms.txt` returned `404` | 1 JSON-LD block (`SoftwareApplication`); **`/llms.txt` live (200 OK, ~21 KB)** |

### 1.2 Harmonization Strategy: "Warm Editorial Telemetry"
Rather than stitching three clashing aesthetics together, our crossover unifies them into one coherent visual grammar:
1. **Canvas & Geometry from Treg**: `#FBFBF8` architectural off-white canvas, `1px` hairlines (`rgba(16,17,15,.10)`), sticky `64px` frosted glass navbar, masked `22px` hero dot-grid, `20px` bento containers, and `cubic-bezier(.2,.8,.2,1)` motion discipline.
2. **Warmth, Serif Authority & Human Energy from Passionfroot**: Warm paper/cream highlight bands (`#F7F3EC` / `#FFF8EF`), high-contrast editorial serif display headlines paired with humanist sans, multi-layer optical card shadows, `24px` creator cards, and restrained coral (`#EB6928`) + violet (`#7C3AED`) human/UGC accents.
3. **Zero-Friction Proof & AEO Authority from Okara**: Immediate `yourcompany.com` URL-drop hero input producing a live 4-card audit (Brand DNA, AI Citation Score, SEO Code Diff, UGC Angle), explicit `APPROVED BY YOU` governance gates, value-replacement pricing anchor, and first-class `/llms.txt` + MCP readiness.

---

## 2. Unified Design System (Build-Ready CSS)

> **Font Licensing Note**: Passionfroot's `new-kansas` requires Adobe Typekit. For a self-hosted, zero-tracking Rust binary, we recommend open-source variable **`Fraunces`** (soft editorial display serif, OFL) paired with **`Geist`** (crisp UI sans, OFL) and **`JetBrains Mono`** (telemetry/code, OFL), served locally from `/static/fonts/*.woff2` with `font-display: swap`.

```css
:root {
  /* Surfaces — Treg architectural ground + Passionfroot warm cream */
  --bg-canvas: #FBFBF8;
  --bg-subtle: #F3F3EF;
  --bg-paper: #F7F3EC;
  --bg-cream: #FFF8EF;
  --bg-card: #FFFFFF;
  --bg-dark: #10110F;
  --bg-glass: rgba(251, 251, 248, 0.86);

  /* Ink Hierarchy */
  --ink-primary: #10110F;
  --ink-secondary: #3B3E44;
  --ink-muted: rgba(16, 17, 15, 0.62);
  --ink-soft: rgba(16, 17, 15, 0.42);
  --ink-inverse: #FBFBF8;

  /* Borders & Hairlines */
  --line: rgba(16, 17, 15, 0.10);
  --line-subtle: rgba(16, 17, 15, 0.06);
  --line-strong: rgba(16, 17, 15, 0.22);

  /* Semantic Accents — Okara/Treg live telemetry + Passionfroot editorial warmth */
  --accent-aeo: #118453;        /* Primary live citation / verified signal */
  --accent-aeo-bright: #3DDC97; /* Dark-panel telemetry highlight */
  --accent-aeo-tint: #EFFBF4;   /* Positive delta badge fill */
  --accent-coral: #EB6928;      /* Expressive CTA / Creator warmth */
  --accent-coral-tint: #FFF1E8;
  --accent-violet: #7C3AED;     /* AI synthesis / strategy badge */
  --accent-violet-tint: #F3EEFF;
  --accent-amber: #B07C00;      /* Supervised / pending approval state */
  --accent-alert: #E2553F;      /* Missing citation / SEO error */

  /* Typography Stack & Fluid Scale */
  --font-display: "Fraunces", Georgia, "Times New Roman", serif;
  --font-sans: "Geist", ui-sans-serif, system-ui, -apple-system, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace;

  --text-h1: clamp(2.35rem, 4.6vw, 4.1rem);     /* 38px -> 66px; lh 1.04, ls -0.03em */
  --text-h2: clamp(1.75rem, 3.1vw, 2.75rem);    /* 28px -> 44px; lh 1.10, ls -0.025em */
  --text-h3: clamp(1.15rem, 1.5vw, 1.375rem);   /* 18px -> 22px; lh 1.25, ls -0.015em */
  --text-lead: clamp(1.05rem, 1.3vw, 1.22rem);  /* 17px -> 19.5px; lh 1.55 */
  --text-body: 0.96875rem;                      /* 15.5px; lh 1.6 */
  --text-sm: 0.875rem;                          /* 14px */
  --text-xs: 0.75rem;                           /* 12px mono tags */

  /* Layout, Spacing & Radii */
  --max-w: 1280px;
  --pad-x: clamp(20px, 4vw, 48px);
  --section-y: clamp(64px, 8vw, 112px);
  --gap-grid: 20px;
  --r-sm: 8px;
  --r-md: 12px;
  --r-bento: 20px;
  --r-card: 24px;
  --r-pill: 9999px;

  /* Optical Elevation (Passionfroot multi-layer + Treg hairline discipline) */
  --shadow-card: 0 0 0 1px var(--line), 0 1px 1px -0.5px rgba(16,17,15,.03),
                 0 4px 8px -4px rgba(16,17,15,.04), 0 12px 24px -12px rgba(16,17,15,.06);
  --shadow-hover: 0 0 0 1px var(--line-strong), 0 16px 36px -18px rgba(16,17,15,.18);
  --shadow-urlbar: 0 0 0 1px rgba(16,17,15,.12), 0 0 0 6px rgba(17,132,83,.06),
                   0 24px 48px -20px rgba(16,17,15,.22);

  /* Motion */
  --ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --t-fast: 160ms;
  --t-med: 320ms;
  --t-slow: 680ms;
}
```

**Core Component Primitives (Copy-Paste Ready)**:
```css
.nav { position: sticky; top: 0; z-index: 90; height: 64px; border-bottom: 1px solid transparent; transition: background var(--t-med) var(--ease), border-color var(--t-med) var(--ease); }
.nav.scrolled { background: var(--bg-glass); -webkit-backdrop-filter: saturate(1.4) blur(14px); backdrop-filter: saturate(1.4) blur(14px); border-color: var(--line); }
.nav-inner { width: min(var(--max-w), 100% - 2 * var(--pad-x)); height: 100%; margin: 0 auto; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; }
.hero { position: relative; background: radial-gradient(60% 50% at 82% 8%, rgba(235,105,40,.07), transparent 70%), var(--bg-canvas); }
.hero::before { content: ""; position: absolute; inset: 0; pointer-events: none; background: radial-gradient(rgba(16,17,15,.14) 1px, transparent 1.4px) 0 0/22px 22px; mask: radial-gradient(ellipse 60% 70% at 50% 42%, #000 18%, transparent 78%); }
.url-bar { display: flex; align-items: center; gap: 10px; max-width: 580px; margin: 28px auto 14px; padding: 6px 6px 6px 16px; border-radius: 14px; background: var(--bg-card); box-shadow: var(--shadow-urlbar); }
.bento { display: grid; border: 1px solid var(--line); border-radius: var(--r-bento); background: var(--bg-card); overflow: hidden; }
.creator-card { border-radius: var(--r-card); background: var(--bg-card); box-shadow: var(--shadow-card); transition: transform var(--t-med) var(--ease), box-shadow var(--t-med) var(--ease); }
.creator-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-hover); }
@media (max-width: 768px) { .url-bar { flex-direction: column; align-items: stretch; padding: 10px; } .nav-inner { grid-template-columns: auto auto; justify-content: space-between; } }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition-duration: 0.01ms !important; } }
```

**Responsive Rules & Micro-Animations**:
- **Breakpoints**: `>1024px` 12-col bento + 3-col nav (`1fr auto 1fr`); `<=1024px` 2-col bento (`--pad-x: 28px`); `<=768px` single-col stack + stacked `.url-bar` (`46px` full-width submit) + mobile menu drawer; `<=480px` horizontal-scroll tab pills (`scroll-snap-type: x mandatory`).
- **Micro-Animations**: `.rv` scroll reveal (`translateY(12px) -> 0` via `IntersectionObserver`), `2.2s` emerald ring pulse on live AEO dot, animated width fill on scoreboard bars when visible, `translateX(3px)` arrow nudge on button hover.

---

## 3. Section-by-Section Landing Page Specification (Top to Bottom)

| # | Section | Layout & Surface | Exact Copy Blueprint & Interactive Mechanics |
| :- | :--- | :--- | :--- |
| **1** | **Sticky Glass Navbar** | `height: 64px`, `position: sticky; top: 0; z-index: 90`, `grid-template-columns: 1fr auto 1fr`. Transparent at `y=0`, adds `.scrolled` (`--bg-glass`, `backdrop-filter: saturate(1.4) blur(14px)`, `1px` bottom `--line`). | **Left**: Wordmark + `8px` pulsing green dot (`v1 · MCP Ready`). **Center**: `How it works` (`#pillars`), `Autopilot` (`#trust-ladder`), `Creators & UGC` (`#creators`), `Pricing` (`#pricing`). **Right**: `Sign in` (ghost button) + `Audit my site` (solid `--bg-dark` pill, scrolls/focuses hero URL input). |
| **2** | **URL-Drop Interactive Hero + Instant Preview** | Centered editorial stack (`max-width: 820px`) over masked dot-grid, transitioning directly into a `1280px` 4-card `.bento` preview container (`#instant-audit-stage`). | **Eyebrow pill**: `AEO · SEO · GTM · CREATOR UGC — ONE AUTOPILOT ENGINE` (mono `12px`). **H1 (`Fraunces`)**: `Drop your URL. Run your entire GTM on autopilot.` **Subcopy**: `In 15 seconds, {{BRAND}} reads your site, builds your Brand DNA, scores your ChatGPT & Perplexity visibility, writes ready-to-merge SEO fixes, and matches ICP creators.` **Input Bar (`--shadow-urlbar`, `max-width: 580px`)**: Globe/live favicon slot + `<input name="url" inputmode="url" placeholder="yourcompany.com" required>` + coral/dark primary CTA `Run Instant Audit →`. **Quick-Try Chips**: `Try: linear.app` · `Try: cal.com` · `Try: resend.com` (1-click fills & submits HTMX form). **Micro-proof**: `Free live scan · No credit card · Keep full report`. **Live Preview Stage (`#instant-audit-stage`)**: Defaults to an interactive preloaded sample (tabs/blur-free) and immediately morphs via HTMX/SSE on submit into **4 Bento Cards**: (1) *Brand DNA & 5-Doc Readiness* (ICP, positioning, tone tags), (2) *Live AEO Citation Pulse* (ChatGPT / Perplexity / Claude / Gemini mention status), (3) *1-Click Technical SEO Diff* (exact `<meta>`/`canonical`/`FAQ` patch preview), (4) *Matched UGC Creator Angle* (recommended creator niche + 15-sec hook script + `Claim Full Workspace →` CTA). |
| **3** | **Trust & Creator Proof Strip** | `--bg-paper` full-bleed band with `1px` top/bottom `--line`, compact dual-tier layout (`padding: 28px 0`). | **Top row**: `Built for lean founders, PLG SaaS & B2B growth teams` + grayscale logo rail (`[POPULATE WITH VERIFIED LAUNCH LOGOS]`). **Bottom row**: 3 crisp horizontal proof chips pairing founder & creator voices (`[POPULATE WITH VERIFIED QUOTES]`, slot format: avatar + 1-sentence concrete outcome + handle + channel pill). |
| **4** | **4-Pillar Interactive Switcher** | `1280px` framed `.bento` (`grid-template-columns: 320px 1fr`, collapsing to top pills on mobile) on `--bg-card`. | **Heading**: `One Brand Brain. Four compounding growth engines.` **Left vertical tablist (`role="tablist"`)**: **01 · AEO / AI Search** (*Get cited in ChatGPT, Perplexity, Claude & Gemini*), **02 · Technical & Programmatic SEO** (*Ship schema, llms.txt & high-intent pages*), **03 · Full-Funnel GTM & Social** (*Turn Reddit, X & LinkedIn threads into pipeline*), **04 · Creator & UGC Engine** (*Brief, book, approve & pay ICP creators*). **Right live stage (`hx-get="/partials/pillar/{slug}"` or CSS-toggled SSR panes)**: Split view showing (a) concrete artifact card (e.g., live AI answer citation diff, GitHub PR diff, Reddit thread reply with `APPROVED BY YOU` chip, or creator brief + FrootWallet-style escrow breakdown) and (b) 3 bulleted mechanics + `Try on your URL ↑` link. |
| **5** | **3-Level Autopilot Trust Ladder** | Warm `--bg-cream` outer container (`border-radius: 28px`, `padding: 48px`) housing an interactive 3-step selector + live policy telemetry card (`--bg-dark` dark terminal/control panel contrast block). | **Heading**: `Stay in the driver's seat—until you don't want to.` **Subcopy**: `Graduate each channel independently from draft-only to guardrailed autonomy.` **Interactive Step Selector**: **Level 1 · Copilot** (*Researches, audits & drafts every asset; zero external writes*), **Level 2 · Supervised** (*Queues SEO PRs, replies & creator briefs for 1-click Approve/Edit/Reject in Slack or dashboard*), **Level 3 · Full Autopilot** (*Executes continuously inside hard spend caps, brand-voice drift checks & instant kill switch*). Clicking any level updates the dark policy preview panel showing exact JSON/UI guardrails (`max_daily_spend_usd`, `require_human_approval`, `auto_merge_seo_prs`, `kill_switch: armed`). |
| **6** | **Creator & UGC Marketplace Showcase** | `--bg-canvas` section with Passionfroot-inspired 3-column `24px`-radius tactile cards (`--shadow-card`, hover `--shadow-hover`), filter pills (`All`, `YouTube`, `LinkedIn`, `TikTok UGC`, `Newsletters`). | **Heading**: `Human trust, orchestrated at software speed.` **Subcopy**: `AI agents earn citations; vetted creators earn belief. Match, brief, and pay without spreadsheets.` **Each Card (illustrative template slots `[POPULATE VERIFIED CREATORS]`)**: Creator portrait + verified badge + platform pill (`LinkedIn · 84k`), **ICP Match Score** (`96% fit` emerald pill), deliverable format & transparent rate (`$450 / breakdown post` or `$300 / 30s UGC hook`), historical median reach/CTR bar, and interactive `Inspect AI Brief` drawer button + `0% Escrow Markup` trust footer. |
| **7** | **Before / After AEO + SEO Scoreboard** | Split architectural `.bento` (`1fr 1fr`) with interactive pill toggle (`Day 1: Unoptimized` vs `Day 60: Autopilot Modeled Benchmark`, explicitly badged `Illustrative Benchmark` until wired to verified case studies). | **Heading**: `From invisible in AI answers to default category recommendation.` **Left panel (Before)**: Red/muted status badges (`robots.txt` blocks `OAI-SearchBot`, missing `/llms.txt`, `0/20` buyer prompts citing brand, `0` creator mentions). **Right panel (After)**: Emerald telemetry bars (`14/20` buyer prompts citing brand across ChatGPT & Perplexity, `llms.txt` + `FAQPage` JSON-LD live, automated PR log, attributed UGC clicks). Includes a compact live prompt-log table (`Prompt`, `Engine`, `Rank/Citation`, `Delta`). |
| **8** | **Transparent Pricing + Stack Replacement** | Top compact replacement-cost strip (Okara + Treg synthesis: shows typical stack cost *SEO tool + AEO tracker + Content agency + Creator coordinator* vs single plan, with dated footnote) above 3 crisp pricing cards + monthly/annual toggle (`Save 20%`). | **Heading**: `Replace five subscriptions and an agency—with zero hidden markup.` **Tiers (Recommended Launch Structure)**: **Free Instant Audit ($0)** — Unlimited URL snapshot previews, Brand DNA card, AEO readiness checklist; **Starter ($79/mo)** — 1 brand, Level 1–2 Copilot/Supervised, weekly AEO+SEO tracking, 10 published assets/mo, BYOK or pass-through data calls; **Growth Autopilot ($199/mo, Coral Highlight)** — Up to 3 brands, Level 3 Full Autopilot, GitHub/CMS auto-PRs, Creator/UGC matching with `0%` escrow markup, MCP server access; **Scale ($499/mo)** — Unlimited brands, SSO/roles, dedicated SLA, custom webhooks & Zero Data Retention. |
| **9** | **Structured FAQ Accordion** | Centered `840px` single-column stack using native HTML `<details>/<summary>` (zero JS, accessible, `1px` `--line` dividers, `+` rotates `45deg` on `[open]`). | **6 High-Intent Questions** (mirrored verbatim in `FAQPage` JSON-LD): (1) *What does {{BRAND}} actually automate end-to-end?* (2) *How is AEO different from traditional SEO—and do I need both?* (3) *Will agents ever publish or pay creators without my approval?* (4) *How fast is the free URL audit and what data does it inspect?* (5) *Can I connect Claude, Cursor, or my own API keys (BYOK)?* (6) *How does creator & UGC pricing work?* |
| **10** | **Dark Final CTA Banner & Architectural Footer** | Full-width `--bg-dark` rounded `28px` banner repeating the URL-drop form (inverted light input + coral submit button), followed by a 4-column `--bg-canvas` footer (`border-top: 1px solid var(--line)`). | **Banner H2**: `Drop your URL. Watch your marketing run itself.` **Footer Columns**: `Platform` (AEO, SEO, GTM, Creator UGC, Trust Ladder), `Playbooks` (AEO Checklist, `llms.txt` Generator, UGC Brief Templates), `For Agents & Devs` (**`/llms.txt`**, `/llms-full.txt`, MCP Setup, OpenAPI, Status), `Company` (Pricing, Security/ZDR, Privacy, Terms). |

---

## 4. Self-Optimizing SEO + AEO Blueprint (Eat Our Own Dogfood)

To prove our AEO authority on day one (closing the `/llms.txt` gap observed on Passionfroot while matching Okara and Treg's live agent-readiness):
1. **Crawler Access (`GET /robots.txt`)**: Explicitly allow `User-agent: *`, `GPTBot`, `OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`, and `Google-Extended` on `/` and `/llms.txt`; disallow `/dashboard` and `/api/`. Link `Sitemap: https://{{DOMAIN}}/sitemap.xml`.
2. **Metadata & OpenGraph**: Emit canonical `<link rel="canonical">`, `meta[name="description"]` (<=155 chars, factual category definition), `og:title`, `og:description`, `og:image` (`1200x630` crisp card matching the warm `#FBFBF8` + `Fraunces` aesthetic), `twitter:card="summary_large_image"`, and `<link rel="alternate" type="text/markdown" href="/llms.txt" title="LLM Context">`.
3. **Unified `@graph` JSON-LD** (emitted inline in `<head>` by Askama template):
   ```json
   {
     "@context": "https://schema.org",
     "@graph": [
       {"@type": "Organization", "@id": "https://{{DOMAIN}}/#org", "name": "{{BRAND}}", "url": "https://{{DOMAIN}}/"},
       {"@type": "WebSite", "@id": "https://{{DOMAIN}}/#website", "url": "https://{{DOMAIN}}/", "publisher": {"@id": "https://{{DOMAIN}}/#org"}},
       {"@type": "SoftwareApplication", "name": "{{BRAND}}", "applicationCategory": "BusinessApplication", "operatingSystem": "Web, HTTP API, MCP", "offers": {"@type": "AggregateOffer", "lowPrice": "0", "highPrice": "499", "priceCurrency": "USD"}},
       {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": "...", "acceptedAnswer": {"@type": "Answer", "text": "..."}}]}
     ]
   }
   ```
4. **First-Class `GET /llms.txt` & `GET /llms-full.txt`** (`Content-Type: text/markdown; charset=utf-8`): Generated dynamically from the same Rust config struct as pricing/FAQ so human copy and agent context never drift:
   ```markdown
   # {{BRAND}}
   > Autonomous Marketing, AEO (AI Search Visibility), Technical SEO, GTM, and Creator/UGC platform—drop a URL to audit and run growth across 3 graduated trust levels.
   ## Core Engines
   - AEO / AI Search: Tracks & improves citations in ChatGPT, Perplexity, Claude, Gemini.
   - SEO & Technical Fixes: Generates llms.txt, JSON-LD, canonicals, and merge-ready PRs.
   - Creator & UGC Marketplace: ICP matching, AI briefs, and 0%-markup escrow payouts.
   ## Pricing & Entry Points
   - Free Instant Audit: POST https://{{DOMAIN}}/api/audit/instant ({"url": "example.com"})
   - Plans: Starter $79/mo | Growth Autopilot $199/mo | Scale $499/mo
   ```

---

## 5. Rust-Served Architecture & Exact HTTP / HTMX Contracts

### 5.1 Rendering Stack & Performance Budget
- **Server**: `axum` + `askama` (compile-time checked HTML templates, zero runtime template panics) + `tower-http` (`CompressionLayer::new().br(true).gzip(true)`, immutable `max-age=31536000` on content-hashed `/static/*`).
- **Frontend Payload Budget**: Single minified CSS bundle (`<18 KB` gzipped), `htmx.min.js` (`~14 KB` gzipped) + optional `htmx-ext-sse.js` (`~2 KB`), and `<3 KB` vanilla JS (`landing.js`: sticky `.nav.scrolled` listener, `IntersectionObserver` for `.rv`, domain favicon preview, billing period & trust-ladder state). Target: **TTFB <40 ms**, **LCP <1.0 s**, **CLS = 0.00**.

### 5.2 Endpoint Contracts

#### 1. `GET /` — SSR Landing Page
- **Headers**: `Content-Type: text/html; charset=utf-8`, `Cache-Control: public, max-age=60, stale-while-revalidate=300`, `Vary: Accept-Encoding`, `X-Content-Type-Options: nosniff`, `Content-Security-Policy` (nonce-scoped inline JSON-LD only).
- **Preloads**: `Link: </static/fonts/fraunces-var.woff2>; rel=preload; as=font; type=font/woff2; crossorigin` and `geist-var.woff2`.
- **HTML Hook**: Hero form binds directly to HTMX with graceful non-JS fallback:
  ```html
  <form action="/api/audit/instant" method="post"
        hx-post="/api/audit/instant" hx-target="#instant-audit-stage"
        hx-swap="innerHTML transition:true" hx-indicator="#audit-spinner">
    <input type="text" name="url" inputmode="url" placeholder="yourcompany.com" required />
    <button type="submit">Run Instant Audit &rarr;</button>
  </form>
  ```

#### 2. `POST /api/audit/instant` — Instant URL-Drop Audit
- **Request**: Accepts `application/x-www-form-urlencoded` (`url=acme.com`) or `application/json` (`{"url":"https://acme.com"}`). Rate-limited via `tower_governor` (e.g., `5 req/min` per IP + burst `2`).
- **Security & Validation**: Normalize scheme (`https://` default), parse host via `url::Url`, resolve DNS and **reject** loopback (`127.0.0.0/8`, `::1`), RFC1918 private ranges, link-local (`169.254.0.0/16`), and metadata IPs to prevent SSRF; enforce `5s` connect/read timeout and `2 MB` body cap.
- **Content Negotiation**:
  - **When `HX-Request: true`** (browser HTMX flow): Returns `200 OK` (`text/html; charset=utf-8`) containing either the completed 4-card bento fragment (if cached in SQLite/Redis `<15 min`) or an immediate skeleton fragment wired to SSE:
    ```html
    <div id="audit-live" hx-ext="sse" sse-connect="/api/audit/instant/aud_01J.../stream" sse-close="done">
      <article class="bento-card" sse-swap="brand_dna"><!-- Skeleton -> Brand DNA --></article>
      <article class="bento-card" sse-swap="aeo_score"><!-- Skeleton -> AI Citation Score --></article>
      <article class="bento-card" sse-swap="seo_diff"><!-- Skeleton -> Meta/Schema/robots Diff --></article>
      <article class="bento-card" sse-swap="ugc_match"><!-- Skeleton -> Creator Niche + Hook --></article>
    </div>
    ```
  - **When `Accept: application/json`** (API / CLI / MCP callers): Returns `200 OK` (or `202 Accepted` with `Location: /api/audit/instant/{audit_id}`):
    ```json
    {
      "audit_id": "aud_01JXYZ...",
      "normalized_url": "https://acme.com",
      "cached": false,
      "brand_dna": {"category": "B2B SaaS", "icp": "Engineering leaders", "tone": ["direct", "technical"], "docs_ready": 5},
      "aeo": {"score": 38, "llms_txt": false, "robots_ai_allowed": true, "cited_engines": ["perplexity"], "missing_engines": ["chatgpt", "claude"]},
      "seo_quick_wins": [{"path": "/pricing", "issue": "Missing FAQPage JSON-LD & canonical", "patch_preview": "<link rel=\"canonical\" ...>"}],
      "ugc_angles": [{"format": "30s founder teardown", "icp_fit": 94, "sample_hook": "Why teams ditch 4 tools for one..."}],
      "claim_url": "/dashboard?claim=aud_01JXYZ..."
    }
    ```
- **Error Responses**: `400 Bad Request` (invalid URL / blocked private host — returns inline HTMX error banner with `HX-Retarget: #audit-error`), `429 Too Many Requests` (`Retry-After` header), `504 Gateway Timeout` (target site unreachable).

#### 3. `GET /api/audit/instant/{audit_id}/stream` — Progressive SSE Fragments
- **Response**: `200 OK`, `Content-Type: text/event-stream`, `Cache-Control: no-cache`, `X-Accel-Buffering: no`.
- **Events**: Emits `event: brand_dna` (~1.2s), `event: seo_diff` (~2.0s), `event: aeo_score` (~3.5s), `event: ugc_match` (~4.5s), and `event: done` (carries CTA banner `<a href="/dashboard?claim={audit_id}">Open Full Workspace &rarr;</a>`), each with escaped single-line Askama HTML fragments.

#### 4. `GET /dashboard` — Authenticated Autopilot Workspace Handoff
- **Query Params**: Optional `claim={audit_id}` (persisted into an `HttpOnly; SameSite=Lax; Secure` session cookie if user must authenticate first).
- **Auth Behavior**:
  - **Unauthenticated**: `302 Found` → `/login?next=/dashboard&claim={audit_id}` (preserves instant audit seamlessly through magic-link/OAuth signup so users never re-enter their URL).
  - **Authenticated**: `200 OK` (`text/html; charset=utf-8`, `Cache-Control: private, no-store`). Hydrates the claimed audit directly into the workspace's 4 live modules: **5-Doc Brand Strategy Hub**, **Trust Ladder Policy Controls (L1/L2/L3)**, **Unified Approval Queue (`Approve` / `Edit` / `Reject` via HTMX)**, and **Creator Escrow & AEO Scoreboard**.

#### 5. Supporting Routes & Axum Wiring Blueprint
- `GET /partials/pillar/{slug}` (`aeo|seo|gtm|ugc`): Returns `200 OK` HTML fragment for HTMX pillar tab swaps (SSR pre-renders all 4 panels for zero-latency SEO crawlability).
- `GET /llms.txt`, `GET /robots.txt`, `GET /sitemap.xml`: Served directly by Axum with ETag/cache headers from compiled Rust metadata.

```rust
pub fn landing_router(state: AppState) -> axum::Router {
    axum::Router::new()
        .route("/", get(handlers::landing_page))
        .route("/dashboard", get(handlers::dashboard_page))
        .route("/api/audit/instant", post(handlers::instant_audit)) // Negotiates HX-Request HTML vs JSON
        .route("/api/audit/instant/{audit_id}/stream", get(handlers::instant_audit_sse))
        .route("/partials/pillar/{slug}", get(handlers::pillar_partial))
        .route("/llms.txt", get(handlers::llms_txt))
        .route("/robots.txt", get(handlers::robots_txt))
        .route("/sitemap.xml", get(handlers::sitemap_xml))
        .with_state(state)
}
```
