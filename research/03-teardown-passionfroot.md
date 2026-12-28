# Teardown: Passionfroot — Creator-Led GTM, Marketplace Mechanics, Warm Editorial Design & Rust Autopilot Blueprint

> **Audit Date:** December 28, 2026 | **Target:** `https://www.passionfroot.me/` (Pillar #2: UGC / Creator Partnerships + Warm High-Trust Aesthetics)  
> **Evidence Basis:** Live HTTP/DOM/CSS inspection of `/` (336 KB), `/sitemap.xml` (162 URLs), `/_pfweb/assets/root-CAKbHuAc.css` (180 KB), Adobe Typekit `iur2yej.css`, `/creators`, `/creator-pricing`, `/amplify`, `/partner-story/{replit,comet,gamma}`, `/impressum`, plus targeted web search (Google Cloud / Capterra / OMR / CreatorStackClub). Every section separates **Verified Facts** from **Rust Platform Recommendations**.  
> **Transparent Retrieval Gaps:** (1) `root-CAKbHuAc.css` contains 665 CSS variables, but extraction truncated after index 160 (covering Tailwind v4 `--tw-*` and OKLCH color ramps), so literal values for downstream semantic tokens (`--bg-brand-surface`, `--bg-foundation`, `--bg-elevated`, `--ink-800`, `--shadow-border-*`) were not printed; (2) authenticated app flows at `workspace.passionfroot.me` and an individual creator's live slug page were not fetched behind login; (3) brand-side self-serve SaaS pricing is not published on `/`.

---

## 1. Executive Summary & Verified Positioning

### Verified Facts
- **Company, Leadership & Funding (`/impressum`, `/amplify`):** Operated by **Passionfroot GmbH** (Chausseestraße 40A, 10115 Berlin, Germany; HRB 235 083 B; VAT DE350317246), led by Co-founder & CEO **Phuong Ann Jennifer Phan**. Raised a **$15M Series A** (verified on `/amplify`, where Passionfroot showcases launching its own Series A with its creator playbook: 70K impressions, 1,500+ likes, 500+ comments, 3.2% 24h engagement on the founder post).
- **Category Repositioning (`/`):** Originally a creator storefront and sponsorship CRM, Passionfroot has repositioned its homepage into **"The AI Agent for Creator-led GTM"** (`<title>`) with Hero H1 **"The Agentic Marketing OS for the AI era"** and subhead *"Drive growth through trusted, human voices at scale. Find them, pay them, see the impact — no spreadsheets, no guesswork, no chaos."*
- **Three Product Pillars:**
  1. **Zest (Brand AI Agent, `/`):** Prompt-driven campaign strategist and execution copilot (*"Meet Zest, Creator marketing, finally simple"* — reported by Google Cloud sources as powered by Gemini 2.5 Flash) that generates GTM strategy, curates creators, drafts personalized briefs/pitches, monitors deadlines, and extracts cross-campaign learnings.
  2. **Passionfroot Amplify (`/amplify`):** Fully managed launch-moment distribution (*"Make your biggest moments impossible to miss"*) coordinating 150–450+ creators for product launches, fundraises, and milestones, with a dedicated VC channel hook (*"Investors? Get preferred access for your portfolio"*).
  3. **Creator Storefront & Network (`/creators`, `/creator-pricing`):** *"Where creators do brand deals"* — verified media kits, booking forms, single calendar, messaging, 1-click payouts, Live Campaigns board, and a self-reported **"$50M ad network"**.
- **ICP & Channel Focus:** Deliberately centered on **B2B SaaS, AI, developer tools, and tech/finance** (logos: Intercom, ElevenLabs, Figma, Framer, Auth0, Replit, Gamma, HubSpot, Graphite, Attio) across **X, Beehiiv, Substack, LinkedIn, YouTube, Instagram, TikTok, and podcasts**—explicitly framed against paid ads (*"The best GTM teams aren't buying ads"*).
- **Observed Web Architecture:** Dual-era stack—`/` and `/amplify` run on a modern `/_pfweb` Tailwind v4 + Cloudinary (`dpr_2.0/f_auto/q_auto`) app, while `/creators`, `/creator-pricing`, `/partner-story/*`, and `/impressum` still render heavier legacy CMS templates (507 KB–1.81 MB, retaining old *"Make Creator Marketing a Breeze"* footers and uncleaned template links like `Example H3` on case studies). Sitemap (`162` URLs) leans heavily on creator podcast SEO (`/creators-on-air/*`).

### Strategic Takeaway (Recommendation)
Passionfroot wins B2B creator budgets by turning a chaotic, relationship-heavy channel into a **single-vendor, agent-assisted operating system** wrapped in **warm editorial trust**. For our Rust platform, Pillar #2 should adopt Passionfroot's B2B/creator-trust framing and single-invoice wallet model, while eliminating its human-managed bottlenecks and uniting creator distribution directly with AEO, SEO, and paid repurposing.

---

## 2. Brand-Side & Creator-Side Workflow Teardown

### Verified Brand-Side End-to-End Loop (`/` + `/partner-story/{replit,comet,gamma}`)
| Stage | Verified Passionfroot Capability & UI Pattern | Automation vs. Human Gate |
| :--- | :--- | :--- |
| **1. Strategy & Planning** | Single prompt or preset chip (`Launch a product`, `Announce a fundraise`, `Stay top of mind`); Zest inspects brand site + competitors and outputs ICP, platform mix, budget, messaging, and live-updating reach estimates (Comet story). | AI drafts plan in minutes; marketer refines goals/budget. |
| **2. Discovery & Curation** | Curates vetted B2B creators matched on audience fit, style, and performance (plus reaching creators *"outside the platform when needed"*). Displays 1-line positioning cards + live campaign rollup (`Impressions`, `Engagement`, `Budget`). | AI shortlists; human filters/adds creators. |
| **3. Briefing & Outreach** | Zest generates campaign brief + personalized per-creator proposals. Presents batch gate: *"Review outreach to creators"* with `Edit`, `Don't send`, and `Send to all 25 creators`. | **Explicit human approval gate** before batch dispatch. |
| **4. Pipeline & Negotiation** | Tracks `contacted creators` -> `in negotiation` -> `confirmed collaborations` (`Budget locked`) -> `live posts`. Claims **8x response rates vs. cold outreach** and **3x faster turnaround vs. manual campaigns** (`/`). | Zest monitors response rates and suggests expanding pool if below average. |
| **5. Revisions & Deadlines** | Centralized messaging + content review inside workspace. Exception-driven Action Center flags blockers (e.g., *"4 creators missed their draft deadline"*) with 1-click options: `Send reminder`, `Extend deadline by 5 days`, or custom prompt. | Semi-autonomous: Zest flags + suggests; human clicks action. |
| **6. Publishing & Tracking** | Auto-syncs posts across X, LinkedIn, YouTube, TikTok, IG, Beehiiv, Substack (`Reach`, `Engagement` split by `Reactions/Comments/Other`, `Eng. rate`, `Avg. CPM`), plus manual `Add external post` button. | Automated sync for linked posts; manual add for off-platform posts. |
| **7. Payouts & Learning Loop** | Batch payouts via **FrootWallet** (`23 Creators to pay · Total $34,550 · Pay with FrootWallet`) under one vendor onboarding/invoice. Zest surfaces post-mortem insights (e.g., *"20K–150K creators delivered 45% better CPM"*) and carries learnings into `Start a new campaign`. | 1-click batch pay; AI feeds insights into next campaign prompt. |

### Verified Creator-Side End-to-End Loop (`/creators`, `/creator-pricing`, Web Search)
1. **Verified Storefront & Media Kit:** Creator builds a shareable public storefront displaying verified audience analytics, niche tags, content examples, and a productized sponsorship rate menu (newsletter slots, 60s video integrations, LinkedIn/X posts, shoutouts) with full creator pricing control.
2. **Three Converging Demand Streams:** (a) Organic inbound via storefront link + custom scoping/booking intake form; (b) Matched proposals from Zest / Passionfroot's "$50M ad network"; (c) Self-serve applications to active brand briefs via **Live Campaigns**.
3. **Single Source-of-Truth Calendar & Deal CRM:** Automated scheduling/slot availability prevents double-booking; unified deal stages (`Inquiries -> Booked -> In Progress -> Completed`) replace scattered email threads, DMs, and Google Forms.
4. **In-App Collaboration & Approvals:** Direct messaging thread handles scoping, creative brief review, draft submission, and revision sign-off without leaving the workspace.
5. **Automated Invoicing & Payouts:** Integrated Stripe/PayPal/wallet invoicing tracks payment clearance and deposits funds in USD/EUR directly to the creator's bank account (`Get paid at the click of a button`).

### Verified Customer Case Study Proof Matrix
| Customer | Mode Used | Verified Quantitative Results | Workflow Bottleneck Solved |
| :--- | :--- | :--- | :--- |
| **Replit** (`/partner-story/replit`, `/amplify`) | Self-serve + Amplify | Scaled **$1K pilot -> $300K+ program** (>10x, approved for 7-figure annual budget). Q2 pilot: **85,952+ views** (5 creators) at **$14.11 CPM** (top: $6.00 CPM). Agent 3/4 + Series D: **21M+ reach, 400K+ engagements, 224 creators**. | Global creator payouts via single wallet invoice; multi-channel discovery post-Joe Rogan viral spike. |
| **Gamma** (`/partner-story/gamma`) | **Managed Plan** | Q2 2025: **1.36M+ impressions** (36 LinkedIn/newsletter posts) at **$112.42 avg CPM** (vs. $150–$300 AI LinkedIn benchmarks); top post hit **223,782 views** with positive tracked-link ROAS. | Dedicated campaign manager + format discovery (carousels, `Gamma vs. Slides` comparisons, walkthroughs). |
| **Comet** (`/partner-story/comet`) | **Zest AI Agent** + Wallet | Cut launch timelines from **weeks to days (<1 week)** for AI/DevRel campaigns. | Replaced Slack threads, Trello boards, per-creator contracts, and tiny scattered payments. |
| **Luma AI** (`/amplify`) | **Amplify** (Managed) | **31M impressions, 1,000+ posts, 450+ creators in 7 days to live** (Uni-1/1.1 API launch). | High-velocity coordinated launch swarm from zero prior creator presence. |
| **Figma / Hyperagent** (`/amplify`) | **Amplify** (Managed) | Figma Make: **#1 Trending on X, 2.5M impressions**; Hyperagent: **150+ posts, 2.5M impressions**. | Synchronized weekly/launch-day social density. |
| *Other linked stories (titles verified)* | Mixed | **viktor.com** (40M views/mo via AI employee), **VEED** (+17% creator activations), **Miro** (3.6x faster activation), **Vanta** (performance channel). | Centralized pipeline + AI sourcing. |

---

## 3. Discovery, Storefronts, Booking, Briefing & Payout Mechanics

### Verified Mechanics Breakdown
- **Discovery & Warm-Network Advantage:** Unlike raw scraping databases that produce cold-email spam, Passionfroot pairs an opted-in B2B creator directory (showcasing operators like Ali Abdaal, Not Boring / Packy, Elena Verna, Aakash Gupta, Superhuman, Hackernoon, Katelyn Bourgoin) with AI-driven ICP and competitor-overlap matching (Comet noted Zest suggested competitor-aligned creators to justify budget). Because creators already expect commercial deals inside Passionfroot, outreach behaves like warm inbound (**8x response rate** claim).
- **Storefront-as-Productized-Inventory:** Treating sponsorship slots like SKUs (specific deliverable format + audience metric + calendar slot + fixed or starting price) removes 3–5 back-and-forth emails before a campaign even starts. Custom booking intake forms capture product angle, target publish dates, budget, and creative brief at the moment of inquiry.
- **Briefing, Revision & Hook Intelligence:** Zest generates tailored per-creator briefs instead of copy-pasted PDFs, preserving creator voice (*"not just a post, but a perspective"* — Gamma's Kristin Fracchia). Post-launch analytics inspect **hook patterns** alongside reach (verified `/amplify` UI text: `Hook: Authority + contrarian take on perfectionism`), feeding creative winners back into the next brief.
- **Pricing, Take-Rates & Marketplace Economics (`/creator-pricing`, `/creators`, Web Search):**
  - **Creator SaaS Cost:** **$0/mo** (*"No out-of-pocket costs"*). Zero friction maximizes supply-side storefront adoption (the classic "come for the free CRM/storefront, stay for the ad network" wedge).
  - **Organic / Direct Deals:** Live `/creator-pricing` FAQ states Passionfroot adds a **2% transaction fee covered by the brand** so creators keep their quoted rate (older third-party summaries cite 0–5% + Stripe tiers on organic deals).
  - **Network / Matched Deals:** **15% sourcing fee (including payment processing fees)** deducted when Passionfroot matches the creator with a brand.
  - **Brand Commercial Model:** Self-serve workspace access + wallet funding, upselling into **Managed Plan** (Gamma) and **Amplify** launch retainers—not publicly priced on `/`.
- **FrootWallet (The Underrated B2B Moat):** Enterprise marketing teams routinely stall for 4–8 weeks onboarding 20 individual creators through Legal, Security, and AP (W-9/W-8BEN, MSAs, international wires). **FrootWallet** turns Passionfroot into the **single Merchant of Record / approved vendor**: Finance approves Passionfroot once, prefunds the wallet via one consolidated invoice, and Marketing pays 23+ creators globally in one click.

### Verified Creator Liquidity & Format Taxonomy (`/creators`, `/partner-story/{replit,gamma}`, `/amplify`)
- **Full-Spectrum B2B Supply Curve (`/creators`):** Unlike mega-influencer-only agencies, Passionfroot deliberately showcases creators across three tiers so both seed startups and public enterprises see immediate fit:
  - *Micro / High-Intent Operators (5K–100K):* Ben Williams (`6.8k+`, Product/Growth), Zain Kahn (`67k+`, AI/Productivity), Blake Email (`92k+`, Growth/Copywriting).
  - *Mid-Market Category Authorities (100K–600K):* Elena Verna (`125k+`, Marketing/Product), Katelyn Bourgoin (`135k+`, Ecom/Marketing), Big Technology (`160k+`, Business/Tech), Not Boring (`231k+`, Startups/Tech), Patrick Dang (`250k+`, Sales/YT), Premiere Gal (`500k+`, YT/Tech), Productivity Game (`570k+`, Productivity/NL).
  - *Lighthouse Media Brands (600K–3.5M+):* Jody Padar (`610k+`, Finance), Linda Raynier (`1m+`, Career), Max Tech (`1.2m+`, Consumer Electronics), Zach Pogrob (`1.5m+`, Business), Marketing Mentor (`1.6m+`, Marketing/SEO), Scott Clary (`1.7m+`, Sales), Forgoodcode (`1.8m+`, AI/Tech), Hackernoon (`3.5m+`, AI/Engineering).
- **Verified High-Performing B2B Deliverable Formats:** Homepage analytics, Gamma, Replit, and Amplify verify that B2B creator ROI clusters around concrete narrative formats rather than generic banner mentions:
  - *LinkedIn Carousels & Visual Before/After Comparisons* (e.g., `Gamma vs. Slides` — drove Gamma's best engagement and $112.42 avg CPM).
  - *Tactical Walkthroughs & 60s Video/YouTube Integrations* (e.g., Replit Agent 4 15-minute tutorials, `60s Ad Integration` rows on homepage analytics).
  - *Contrarian Opinion & Founder-Story Tie-Ins* (e.g., Rocky Bhatia's `"programming vs prompting"` LinkedIn post with 474 reactions/41 comments; Founding Journey Newsletter's 38,431-view Replit narrative; `/amplify` hook taxonomy `"Authority + contrarian take on perfectionism"`).
  - *Dedicated Newsletter Slots & X Launch Swarms* (Beehiiv/Substack integrations + synchronized X threads driving #1 trending launch density for Figma Make and Luma AI).

---

## 4. Section-by-Section Landing Page, Visual Tokens & Social Proof Teardown

### Verified Visual Design System (`root-CAKbHuAc.css`, `iur2yej.css`, `/` DOM)
| Token Dimension | Verified Implementation on `passionfroot.me` | Aesthetic & Psychological Effect |
| :--- | :--- | :--- |
| **Display Serif (`.font-heading`)** | **`new-kansas`** (Adobe Typekit `iur2yej.css`, weights 400/500, `kern/liga/calt` enabled) — soft, warm retro-editorial serif. | Instant differentiation from sterile cold-SaaS sans/mono; signals human taste, publishing craft, and warmth. |
| **Body Sans (`.font-body`)** | **`Nunito Sans`** (Google Fonts, weights 300–800) — rounded humanist sans-serif. | High legibility in dense analytics/payout widgets without feeling clinical or robotic. |
| **Playful Script Accent** | **`Caveat`** (Google Fonts, weight 600) + system `--font-mono` + `.font-playbook`. | Handwritten callouts evoke collaborative sticky-notes and creator authenticity. |
| **Type Scale** | `.text-h1`: `2.5rem -> 3rem` (`lh 1.2`); `.text-h2`: `2.25rem`; `.text-h3`: `1.375rem -> 1.5rem`; `.text-h4`: `1.25rem -> 1.375rem`. | Generous editorial contrast; tight `font-medium` (500) headlines avoid shouting. |
| **Warm Citrus Palette (OKLCH)** | Tailwind v4 OKLCH warm orange/citrus ramp: `--color-orange-50: oklch(98% .016 73.684)` -> `--color-orange-500: oklch(70.5% .213 47.604)` -> `--color-orange-700: oklch(55.3% .195 38.402)`; supported by **Emerald/Green** (`oklch(59.6% .145 163.225)`), **Purple** (`oklch(49.6% .265 301.924)`), **Red-900** (`oklch(39.6% .141 25.723)`). | Perceptually uniform warm tangerine/cream warmth ("Zest" / "Passionfroot") balances joyful creator energy with enterprise credibility. |
| **Surfaces & Tactile Borders** | `bg-brand-surface` (high-contrast hero/chapter headers with `text-inverse`), `bg-foundation`, `bg-elevated`; 5-step **`shadow-border-*`** ring utilities (`subtle`, `default`, `strong`, `vstrong`, `strong-destructive`); charcoal CTA gradients (`from-ink-800 to-ink-700 text-ink-100`). *(Note: exact semantic var values beyond index 160 truncated in CSS capture.)* | Physical, crisp "editorial card" edges (`shadow-border-*`) instead of muddy drop shadows; dark-ink buttons ground the warm palette with executive authority. |
| **Card Fan & Motion Tokens** | `.graph-cards-container` uses tilted 3-card fan geometry (`--left-card-rotate: -12deg`, center `0deg`, `--right-card-rotate: 8deg`, mobile scale `0.78 -> 1`); motion tokens `--pop-distance: 80px`, `--slide-distance: 60px`, `--blur: 4px`, `cubic-bezier(0,0,.2,1)`. | Tactile scrapbook/polaroid energy for creator cards; contrasts sharply with rigid SaaS tables. |

### Section-by-Section Landing Page Anatomy (`https://www.passionfroot.me/`)
1. **Detached Floating Pill Header (`w-[1320px] fixed top-5`):** Clean 4-item nav (`For Brands` dropdown, `For Creators` dropdown, `Careers`, `Login`) + `Get access` / `Sign up`. Keeps brand positioning unpolluted while offering an explicit 1-click escape hatch for creators.
2. **Scroll-Hijacked Editorial Quote Opener (`h-[calc(200vh+600..1000px)]`):** Opens with a stark customer problem statement from Graphite's Rani Kubersky (*"Creator marketing worked, but it didn’t scale... That’s how I found Passionfroot"*), building narrative tension before pitching software.
3. **High-Contrast Hero (`#hero-section`, `bg-brand-surface`):** `new-kansas` H1 (*"The Agentic Marketing OS for the AI era"*) -> crisp anti-chaos subhead -> Dual CTA (`Start for free` + `Watch the trailer` + `Talk to our team`) -> **Interactive 3-Tab Product Preview** (`Plan strategy` | `Run campaign` | `Measure results`) that mirrors the exact 3 chapters below.
4. **B2B Trust Marquee (`max-w-[1440px]`):** *"Trusted by B2B marketing and growth teams"* — 10 high-status AI/dev/SaaS logos (Intercom, ElevenLabs, Figma, Framer, Auth0, Replit, Gamma, HubSpot, Graphite, Attio).
5. **Chapter 1 — *"Meet Zest, Creator marketing, finally simple."*:** Three vertical interactive product mockups: (a) 1-prompt strategy builder with clickable intent pills (`Launch a product`, `Announce a fundraise`, `Stay top of mind`); (b) Curated creator shortlist (`Q3 Campaign`, 8 real B2B creators with headshots & 1-line ICP pitches); (c) Human-in-the-loop batch outreach approval (`Edit` | `Don't send` | `Send to all 25 creators`); capped by 7-platform icon strip (`X`, `Beehiiv`, `Substack`, `LinkedIn`, `YouTube`, `Instagram`, `TikTok`).
6. **Chapter 2 — *"Run campaigns at scale, not in spreadsheets."*:** (a) Warm-network proof (`8x Response rates`, `3x Faster turnaround`) + simulated creator chat bubbles (*"Love this, I'm in!"*, *"Count me in"*); (b) Exception-driven **Action Center** mockup (`Q2 Campaign`: 21 contacted, 9 negotiating, 5 confirmed, *"4 creators missed their draft deadline"* + 1-click Zest fixes); (c) **FrootWallet** batch payout widget (`23 Creators to pay · $34,550 · Pay with FrootWallet`) with recognizable avatars (Ali Abdaal, Superhuman, Packy, Elena Verna).
7. **Mid-Page Testimonial Breather:** Standalone pull-quote praising Zest (*"I'm rarely impressed by GTM tech, but Zest just works."*).
8. **Chapter 3 — *"Build a repeatable creator playbook"*:** (a) Cross-platform post analytics table (`Creators`, `Posts`, `Reach`, `Engagement`, `Eng. rate`, `Avg. CPM`, `Add external post`); (b) `Performance Overview` + `Top Performing Content` ranked by Reach/Engagement; (c) `Zest's insights` card turning prior campaign CPM deltas into `Start a new campaign`.
9. **6-Card Executive Social Proof Grid:** *"World's best GTM teams run on Passionfroot"* — named Heads of Marketing, Paid Ads Leads, and DevRel (Replit, Gamma, Comet, etc.) with real avatars and specific operational quotes.
10. **Scroll-Hijacked Fanned Creator Showcase + Anti-Ads Thesis (`h-[calc(200vh+600..800px)]`):** Animated creator cards (11 marquee B2B voices: Aakash Gupta -> Chase Dimond) fanning out above *"The best GTM teams aren't buying ads"*.
11. **Case Study Trio, FAQ Accordion & Split Footer:** 3 clickable cards (Replit, Comet, Gamma) -> 9-question operational FAQ -> 2-column Brand vs. Creator sitemap footer.

### Dual-CTA & Two-Sided Conversion Architecture
- **Primary Route (`/`) = Brand Demand Capture:** Pairs self-serve PLG (`Get access` / `Start for free` -> `workspace.passionfroot.me/select-workspace`) with high-ACV enterprise capture (`Talk to our team` -> Cal.com).
- **Secondary Route (`/creators`) = Supply Capture:** Dedicated free storefront landing page featuring 18 real creator cards with exact audience sizes (`1.5m+`, `125k+`, `6.8k+`) proving both mega and micro creators monetize.
- **High-Ticket Launch Route (`/amplify`) = Event-Driven Enterprise Wedge:** Mirrors `/` design tokens (`/_pfweb`) with a tighter 4-step launch narrative (`01 Campaign strategy` -> `02 Creator network` -> `03 Managed execution` -> `04 Prove launch impact`), dual hero CTAs (`Amplify my launch →` + `Investors? Get preferred access for your portfolio`), and a live-styled grid of real dated creator launch posts (Jan–Jun 2026: `@CodeWithHarry`, `@advicewithjean`, `@SonnySangha`, `@kunal-kushwaha`, etc.) that proves recency and authentic community buzz far better than generic stock screenshots.

---

## 5. Friction Points & How Our Rust Autopilot Eliminates Them

### Verified Friction Points in Passionfroot's Current Model
1. **Approval Gating & Opaque Brand Pricing:** Homepage FAQ admits *"Sign up for a partner account in seconds. **Once approved**, you can either book a 15-minute demo..."* and hides brand SaaS pricing behind sales calls—adding minutes-to-days of friction before a founder sees real creators for their URL.
2. **Heavy Human-Managed Crutch for Scale:** Gamma needed the **Managed Plan** with a dedicated campaign manager, and Luma/Figma/Replit's biggest launches ran on **Amplify** (fully managed human ops). True self-serve autopilot breaks down when dozens of creators miss deadlines or negotiate custom terms.
3. **Click-Heavy Exception Handling & Negotiation Drag:** Even with Zest, missed deadlines (*"4 creators missed their draft deadline"*) and outreach batches wait for human clicks (`Send reminder`, `Extend deadline`, `Send to all 25 creators`).
4. **Attribution & Dark-Social Blind Spots:** Analytics center on top-of-funnel `Reach`, `Engagement`, and `CPM`, requiring a manual `Add external post` button for off-platform posts and offering no native closed-loop pipeline to **Stripe/CRM revenue, SEO backlinks, or AI-answer (AEO/GEO) citation lift**.
5. **Isolated Creator Channel (Manual Repurposing):** Replit's own case study advises *"Don't treat creator posts as one-offs. The best content can be reused in emails, blog posts, ads"*—because Passionfroot stops at creator posting and does not auto-repurpose winning creator UGC into paid whitelisting ads, SEO/AEO pages, or lifecycle emails.
6. **15% Marketplace Tax & Supply Exclusivity Limits:** Sourcing matched creators costs 15%, and brands still need off-platform outreach for emerging micro-creators or rapid synthetic/hybrid UGC testing.
7. **Dual-Era Site & UX Drift:** Mixing a modern `/_pfweb` Tailwind v4 homepage with 1.8 MB legacy CMS `/creators` and `/partner-story/*` pages creates jarring design discontinuity.

### How Our Rust Autopilot Makes Creator/UGC Loops 10x More Spoonfed (Recommendations)
| Passionfroot Friction | Our 10x Spoonfed Rust Autopilot Replacement |
| :--- | :--- |
| Waitlist approval + manual goal prompt | **Zero-Gate 1-URL Cold Start:** Paste `yourdomain.com` -> Rust async crawler (`reqwest` + `scraper`) extracts ICP, competitors, positioning, and renders a live, priced **Creator + AI-UGC Media Plan** in <15 seconds with zero login wall. |
| Human-managed Amplify / Managed Plan ops | **Autonomous Policy-Bounded State Machine:** Founder sets 3 guardrails (monthly cap, max CPM ceiling, brand-safety rules); Rust daemon auto-sources, sends personalized briefs, chases overdue drafts on SLA timers, and escalates *only* out-of-policy exceptions to a 1-tap digest. |
| Manual `Add external post` & CPM-only ROI | **Closed-Loop Multi-Touch + AEO Attribution:** Auto-mints per-creator vanity links, UTM routes, Stripe coupon codes, and runs headless verification of published posts -> measures **Signup -> Paid MRR -> CAC/ROAS + Brand-Mention AEO Citation Lift** across ChatGPT/Perplexity/Claude. |
| Creator posts die after 48h feed decay | **1-Click Omnichannel Atomizer:** Winning creator posts (top decile ROAS/engagement) automatically trigger (a) Spark/Partnership paid-ad draft with creator usage-rights lock, (b) SEO/AEO comparison/social-proof embed block on the brand site, and (c) lifecycle email snippet. |
| 100% human supply wait times (days/weeks) | **Hybrid Human + Synthetic UGC Testing:** Test 10 script hooks cheaply via AI-UGC clips in hours, identify winning hook + CTA, then automatically brief vetted human B2B creators with the **already-validated winning hook** (turning creator spend from guesswork into compounding arbitrage). |
| 15% network tax on repeat creators | **0% Direct / Flat SaaS + Pass-Through Payouts:** Monetize the unified Marketing OS via transparent SaaS tiers + pass-through single-invoice wallet (`Stripe Connect` / `Wise` ledger), slashing creator sourcing cost on repeat relationships. |

---

## 6. Concrete UGC/Creator & Landing Page Requirements

### A. Rust Backend & Autonomous UGC/Creator Engine Requirements (Recommendations)
1. **Core Domain Schema (`sqlx` + PostgreSQL + `serde`):**
   - `CreatorProfile` & `CreatorStorefront`: Verified OAuth social stats (`X`, `LinkedIn`, `YouTube`, `Beehiiv`, `Substack`, `TikTok`, `Podcast`), `niche_embedding: pgvector`, historical `verified_cpm_cents`, `response_rate_bps`, `reliability_score`, and productized `InventorySlot` records (`format`, `deliverable_spec`, `price_cents`, `available_dates`, `usage_rights_tier`).
   - `CampaignBrief` & `DealRecord`: Strongly typed Rust state machine enum `DealState { Proposed, Negotiating, BriefAccepted, DraftPending { due_at }, RevisionRequested { count }, Approved, Published { post_url, verified_at }, Settled, Cancelled }` enforcing valid transitions at compile/runtime.
2. **Autonomous SLA & Outreach Daemon (`tokio` + durable job queue / `apalis` or `pg_boss`-style Postgres queue):**
   - Runs idempotent state sweeps every 15 minutes: auto-sends polite follow-ups at `+48h` (no reply) and `-24h/+12h` (draft deadline), auto-extends or swaps backup shortlisted creators if SLA breaches past founder policy, and batches human decisions into a single daily approval card (Slack/WhatsApp/Email/MCP/Web).
3. **Single-Vendor Compliant Payout Wallet (`WalletLedger`):**
   - Double-entry immutable ledger in PostgreSQL (`brand_wallet_account -> deal_escrow_account -> creator_payout_account`) backed by **Stripe Connect Express / Wise Batch API** + automated W-9/W-8BEN/VAT tax-form collection before first payout. Generates **one consolidated monthly PDF/CSV invoice** for brand Finance teams (replicating FrootWallet's procurement moat).
4. **Automated Post Verification & Closed-Loop Attribution (`AttributionIngestor`):**
   - Polls platform APIs/RSS/webhooks to verify live deliverable URL, disclosure compliance (`#ad`/sponsored tag), and live link presence -> triggers automatic escrow release after a configurable 48h verification window.
   - Joins post impressions/engagements with first-party edge redirects (`axum` short-link router), Stripe webhook revenue (`coupon_code` / `utm_campaign`), and periodic AEO prompt checks to compute **True Creator CAC, Payback Days, and AEO Mention Lift**.
5. **Cross-Pillar Repurposing Bus:**
   - Publishes `CreatorPostOutperformed { deal_id, hook_pattern, roas, media_assets, usage_rights_granted }` onto an internal event bus so our SEO/AEO Writer, Paid Ads, and Email modules auto-draft derivative assets with zero manual copy-paste.
6. **Reference Rust State-Machine & Policy Contract (Target Architecture):**
   ```rust
   pub enum DealState {
       Proposed { expires_at: DateTime<Utc> },
       Negotiating { counter_price_cents: i64, round: u8 },
       Booked { brief_hash: String, escrow_tx_id: Uuid, draft_due_at: DateTime<Utc> },
       DraftSubmitted { asset_uri: String, compliance_ok: bool, auto_approve_at: DateTime<Utc> },
       Published { post_url: String, verified_at: DateTime<Utc>, release_at: DateTime<Utc> },
       Settled { payout_id: Uuid, true_roas_bps: Option<i32> },
       Escalated { reason: PolicyBreach },
   }

   pub struct AutopilotGuardrails {
       pub monthly_budget_cents: i64,
       pub max_cpm_cents: i64,              // e.g. 12_000 ($120 ceiling for B2B LinkedIn)
       pub auto_approve_hours: u16,         // e.g. 48h silent auto-approval if policy checks pass
       pub auto_swap_overdue_hours: u16,    // auto-invite backup shortlist creator on SLA breach
       pub require_usage_rights_paid: bool, // lock Spark/whitelisting rights upfront
   }
   ```
7. **MVP Engineering Acceptance Criteria:**
   - **Time-to-First-Plan:** `< 15s` from unauthenticated URL paste to ranked 15-creator shortlist + projected CPM + 3 AI-tested hook concepts.
   - **Finance Zero-Friction:** Single monthly consolidated brand invoice + automated W-9/W-8BEN gate before first Stripe Connect/Wise payout.
   - **Attribution Completeness:** 100% of booked deals auto-provision a short link (`axum` edge redirector), unique Stripe promo code, post-publish scraper/API verification, and 7-day/30-day AEO brand-mention delta.
   - **Autopilot Ratio:** >= 85% of routine lifecycle actions (outreach follow-ups, draft reminders, post verification, escrow release, top-post ad repurposing) execute with zero manual clicks unless a guardrail trips.

### B. Hybrid Landing Page & Visual Design Requirements (Pillar #2 Crossover)
1. **Marry Passionfroot Warmth with Instant 1-URL Sandbox Utility:**
   - **Typography:** Adopt a warm editorial serif display face (self-hosted open-license equivalent to `new-kansas` such as **Fraunces** or **Instrument Serif** / **Recife**) paired with **Plus Jakarta Sans** or **Nunito Sans** body, **JetBrains Mono** strictly for live telemetry/ROAS numbers, and sparing handwritten annotations (`Caveat`) for human callouts.
   - **Color & Surface Tokens (OKLCH):** Warm cream/alabaster canvas (`oklch(98.5% 0.01 80)`), crisp elevated white cards framed by 1px tactile `shadow-border` rings, warm citrus/terracotta accent (`oklch(68% 0.19 45)`), emerald verified-ROI chips, and rich charcoal/espresso primary CTAs (`oklch(20% 0.015 55)`). Never ship sterile cold blue/purple generic AI gradients.
2. **Above-the-Fold Structure:**
   - Floating minimal navbar (`For Brands`, `For Creators`, `Pricing`, `Login`, `Start Free`)—keep `/` 100% focused on the buyer (Founder/GTM team) and route supply cleanly to `/creators`.
   - Warm editorial hero combining Passionfroot's human voice (*"Grow with trusted voices + autonomous GTM — zero spreadsheets"*) with an **ungated 1-URL input bar** (`yourdomain.com` -> instant interactive preview of matched B2B creators, AEO gaps, SEO wins, and 1-click launch plan).
3. **High-Trust Proof Architecture (No Synthetic Stock Faces):**
   - Interactive **3-Tab Product Walkthrough** (`Plan` | `Run & Pay` | `Measure & Compound`) showing real UI widgets: curated creator cards, 1-click batch outreach gate, SLA action center, consolidated wallet payout card, and ROAS + AEO attribution table.
   - **Fanned Creator Showcase Cards** (tilted `-12deg / 0deg / +8deg` tactile card fan) showing real creator niches, verified CPMs, and audience counts, paired with 3 deep quantitative case-study cards (Replit/Gamma/Comet pattern: `Before -> Solution -> Exact CPM/ROAS/Velocity`).
4. **Unified Rust Rendering & Zero Stack Drift:**
   - Serve ALL routes (`/`, `/creators`, `/pricing`, `/stories/*`, `/playbook/*`) from **one unified Rust/SSR + Tailwind v4 design system** with single-bundle CSS and CDN-optimized `avif/webp` avatars—eliminating Passionfroot's 1.8 MB legacy-page drift and hitting sub-100ms TTFB + 95+ Core Web Vitals out of the box.
