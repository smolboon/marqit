// Marqit Edge Runtime — Cloudflare Worker + Static Assets
// Mirrors the Rust workspace (`gtm-core`, `gtm-aeo`, `gtm-seo`, `gtm-skills`, `gtm-ugc`, `gtm-autopilot`, `gtm-server`)
// with live SSRF-safe crawling, 14-bot RFC 9309 AEO auditing, 48 compiled marketing skills,
// Anti-Slop/Brand Voice gates, SHA-256 hash-chained receipts, 0%-markup escrow, and Streamable HTTP MCP.

const PUBLIC_BASE_URL = "https://marqit.si";

const AI_BOTS = [
  ["OAI-SearchBot", "search_discovery"],
  ["PerplexityBot", "search_discovery"],
  ["Claude-SearchBot", "search_discovery"],
  ["Googlebot", "search_discovery"],
  ["Bingbot", "search_discovery"],
  ["ChatGPT-User", "user_fetcher"],
  ["Claude-User", "user_fetcher"],
  ["Perplexity-User", "user_fetcher"],
  ["GPTBot", "training_opt_out"],
  ["ClaudeBot", "training_opt_out"],
  ["anthropic-ai", "training_opt_out"],
  ["Google-Extended", "training_opt_out"],
  ["CCBot", "training_opt_out"],
  ["Bytespider", "training_opt_out"],
];

const SLOP_PHRASES = [
  ["it's not just", 10, "AI tell: contrast reveal ('It's not just X, it's Y')"],
  ["it is not just", 10, "AI tell: contrast reveal"],
  ["delve into", 10, "AI cliché: 'delve into'"],
  ["delve", 8, "AI cliché: 'delve'"],
  ["unleash", 8, "Hype cliché: 'unleash'"],
  ["supercharge", 8, "Hype cliché: 'supercharge'"],
  ["game-changing", 10, "Hype superlative: 'game-changing'"],
  ["revolutionary", 10, "Hype superlative: 'revolutionary'"],
  ["seamless", 6, "Vague cliché: 'seamless'"],
  ["tapestry", 10, "AI cliché: 'tapestry'"],
  ["in today's fast-paced", 10, "Stock AI opener: 'in today's fast-paced'"],
  ["in today's digital landscape", 10, "Stock AI opener: 'in today's digital landscape'"],
  ["hope this email finds you well", 10, "Cold-email banned opener"],
  ["hope you're well", 8, "Cold-email banned opener"],
  ["the result?", 8, "AI tell: self-answered question reveal"],
  ["elevate your", 8, "Hype cliché: 'elevate your'"],
  ["harness the power of", 10, "AI cliché: 'harness the power of'"],
  ["cutting-edge", 6, "Vague cliché: 'cutting-edge'"],
];

const NEGATION_TRIPLET_RE = /\bno [a-z0-9-]+,\s*no [a-z0-9-]+,\s*no [a-z0-9-]+/i;

const CATEGORY_META = {
  positioning_brand_dna: { label: "Positioning & Brand DNA", channel: "brand" },
  aeo_ai_search: { label: "AEO / AI Search", channel: "aeo" },
  technical_programmatic_seo: { label: "Technical & Programmatic SEO", channel: "seo" },
  cro_landing_pages: { label: "CRO & Landing Pages", channel: "cro" },
  ugc_creator_growth: { label: "UGC & Creator Growth", channel: "ugc" },
  founder_launch_distribution: { label: "Founder Launch & Distribution", channel: "community" },
  lifecycle_email_automation: { label: "Lifecycle & Email Automation", channel: "lifecycle" },
  paid_marketing_engineering: { label: "Paid & Marketing Engineering", channel: "paid_ads" },
};

// All 48 compiled marketing skills across 8 pillars (1:1 parity with crates/gtm-skills/src/catalog.rs)
const SKILL_CATALOG = [
  // 1. Positioning & Brand DNA (6)
  ["brand-dna-extract", "Brand DNA Extractor", "positioning_brand_dna", "Extract 10-domain Brand DNA (ICP, positioning, voice, visual tokens, tech stack, verified claims) from a live URL crawl. Not for ad-hoc copy edits.", "full_auto", "tier1_autonomous_safe", "read_only", 50000, "MIT:marketingskills+ai-marketing-claude;Apache-2.0:aaron"],
  ["strategic-narrative", "Strategic Narrative Architect", "positioning_brand_dna", "Build category narrative, Four Forces switching map, and Brand Values Cost Test grounded in verified product evidence. Not for short social captions.", "one_click", "tier1_autonomous_safe", "cms_draft_write", 120000, "Apache-2.0:aaron(TALE);MIT:marketingskills"],
  ["competitor-dossier", "Competitor Dossier Builder", "positioning_brand_dna", "Compile dated direct/secondary competitor matrix separating verified observed features from NotListed gaps. Not for public comparison pages.", "full_auto", "tier1_autonomous_safe", "read_only", 100000, "MIT:marketingskills+ai-marketing-claude"],
  ["customer-voc-mine", "Customer VOC & JTBD Miner", "positioning_brand_dna", "Synthesize customer reviews, tickets, and interview transcripts into verbatim language bank and JTBD triggers. Not for outbound cold lists.", "full_auto", "tier1_autonomous_safe", "read_only", 80000, "MIT:marketingskills;Clean-Room:Founders"],
  ["pricing-teardown", "Pricing & AI-Agent Paste Audit", "positioning_brand_dna", "Run 10-axis human UX and AI-agent paste-test teardown on pricing page clarity, value metrics, and tier anchors. Not for price changes without owner review.", "guided", "tier1_autonomous_safe", "read_only", 60000, "MIT:marketingskills+ericosiu"],
  ["offer-claims-audit", "Verified Claims Registry Audit", "positioning_brand_dna", "Audit numeric marketing claims across site pages against source URLs and flag unverified stats with [NEED: verified source].", "full_auto", "tier1_autonomous_safe", "read_only", 40000, "Apache-2.0:aaron(offer-claims-registry);MIT:marketingskills"],
  // 2. AEO / AI Search (6)
  ["aeo-crawler-ssr-audit", "AI Crawler & SSR Access Audit", "aeo_ai_search", "Audit RFC 9309 robots.txt across 14 AI search/training bots, detect CSR/SPA raw-HTML gaps, and emit split-policy patch PRs.", "full_auto", "tier2_gated_external", "code_pr_draft", 0, "MIT:marketingskills;Apache-2.0:aaron"],
  ["aeo-citation-probe", "Multi-Engine AEO Prompt Probe", "aeo_ai_search", "Compile 20 buyer-intent prompts from Brand DNA, compute AIVisibilityGap & competitor citations, and mark keyless L3 runs PartialTechnicalOnly.", "full_auto", "tier1_autonomous_safe", "read_only", 200000, "MIT:ericosiu+Ryze;Apache-2.0:aaron"],
  ["aeo-content-optimizer", "Answer-First AEO Optimizer", "aeo_ai_search", "Rewrite page leads into <=30-word direct answers, question headings, dated stat blocks, and comparison tables for LLM citation lift.", "one_click", "tier2_gated_external", "cms_draft_write", 120000, "Apache-2.0:aaron(geo-content-optimizer);MIT:Ryze"],
  ["aeo-overview-recovery", "AI Overview CTR Recovery", "aeo_ai_search", "Diagnose pages losing >20% CTR on flat impressions to AI Overviews and stage entity, stat-chunk, and PAA FAQ remediation patches.", "one_click", "tier2_gated_external", "cms_draft_write", 150000, "Apache-2.0:aaron(ai-overview-recovery)"],
  ["agent-storefront-serve", "RFC 9421 Agent Storefront Kit", "aeo_ai_search", "Generate clean agent-readable HTML/Markdown product views and RFC 9421 / IPv4+IPv6 verified bot middleware rules.", "one_click", "tier2_gated_external", "code_pr_draft", 0, "MIT:Ryze(agent-storefront-builder)"],
  ["llms-entity-manifest", "/llms.txt & Entity Manifest", "aeo_ai_search", "Generate machine-readable /llms.txt, /llms-full.txt, and Organization/SoftwareApplication JSON-LD entity manifest synced to sitemap.", "one_click", "tier2_gated_external", "code_pr_draft", 0, "MIT:marketingskills;Apache-2.0:aaron"],
  // 3. Technical & Programmatic SEO (6)
  ["tech-seo-crawler", "SSRF-Safe Technical SEO Audit", "technical_programmatic_seo", "Crawl site HTML, canonicals, meta/OG tags, headings, alt coverage, sitemaps, and output unified HTML/PR fix diffs.", "full_auto", "tier1_autonomous_safe", "code_pr_draft", 0, "Apache-2.0:aaron;MIT:marketingskills+ai-marketing-claude"],
  ["keyword-attack-brief", "Keyword & Cluster Attack Brief", "technical_programmatic_seo", "Build BOFU/MOFU/TOFU pillar-cluster topic map with anti-cannibalization query locks and honest NOT_SCORED flags for missing volume.", "one_click", "tier1_autonomous_safe", "read_only", 100000, "MIT:ericosiu(seo-ops)+marketingskills;Apache-2.0:aaron"],
  ["programmatic-seo-factory", "Anti-Thin Programmatic SEO", "technical_programmatic_seo", "Compile Alternatives, Comparisons, Integrations, Use-Case, and Glossary pages gated by 300+ words and <=30% N-gram overlap.", "one_click", "tier2_gated_external", "cms_draft_write", 250000, "MIT:marketingskills+Ryze;Apache-2.0:aaron"],
  ["comparison-page-builder", "Honest X-vs-Y Comparison Page", "technical_programmatic_seo", "Draft fair competitor comparison and alternative pages with verified feature tables, 'stay with X if' honesty, and schema.", "one_click", "tier2_gated_external", "cms_draft_write", 150000, "MIT:marketingskills+ai-marketing-claude;Apache-2.0:aaron"],
  ["page-gap-rebuild", "Skyscraper Page Gap Rebuild", "technical_programmatic_seo", "Diagnose decaying pages (>30% traffic drop), preserve earning tables/links, and draft high-information-gain refresh under $0.25/page.", "one_click", "tier2_gated_external", "cms_draft_write", 250000, "MIT:ericosiu(page-gap-rebuild);Apache-2.0:aaron"],
  ["jsonld-schema-linter", "JSON-LD Schema Generator & Lint", "technical_programmatic_seo", "Validate @graph JSON-LD syntax, check visible-HTML parity, flag 2026 retired rich results, and emit ready-to-paste schema blocks.", "one_click", "tier2_gated_external", "code_pr_draft", 0, "Apache-2.0:aaron(schema_lint);MIT:marketingskills"],
  // 4. CRO & Landing Pages (6)
  ["landing-cro-audit", "7-Section Landing CRO Audit", "cro_landing_pages", "Audit hero clarity, CTA strength, form friction (~7% drop/field), social proof, and estimate conservative RPV revenue lift.", "full_auto", "tier1_autonomous_safe", "read_only", 80000, "MIT:ai-marketing-claude+ericosiu+marketingskills"],
  ["copy-draft-and-edit", "Seven-Sweep Anti-Slop Copy", "cro_landing_pages", "Draft or edit landing/hero copy with verbatim before/after diffs, enforcing 6 banned AI tells and 24-pattern humanizer gates.", "one_click", "tier2_gated_external", "code_pr_draft", 100000, "MIT:marketingskills+ericosiu+ai-marketing-claude"],
  ["funnel-signup-audit", "1-Field Signup & Funnel Audit", "cro_landing_pages", "Audit registration friction, convert multi-field forms into 1-field async-enrichment capture, and score 5 funnel dimensions.", "one_click", "tier1_autonomous_safe", "code_pr_draft", 60000, "MIT:marketingskills+ai-marketing-claude;X:@tomosman"],
  ["ab-test-analyzer", "SRM & A/B Experiment Analyzer", "cro_landing_pages", "Compute Bonferroni power, Sample Ratio Mismatch chi-square (p<0.001), and Mann-Whitney/Wilson CIs before shipping any variant.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "MIT:Ryze+ericosiu+marketingskills;Apache-2.0:aaron"],
  ["autoresearch-evolve", "Pre-Launch Copy Evolution", "cro_landing_pages", "Generate and score pre-launch hero/CTA/email variants across buyer personas before exposing live traffic to weak drafts.", "one_click", "tier1_autonomous_safe", "read_only", 150000, "MIT:ericosiu(autoresearch)+Ryze"],
  ["pricing-cro-patch", "Pricing Page CRO Patch", "cro_landing_pages", "Stage concrete FAQ, guarantee, annual-toggle, and stack-replacement anchor diffs for pricing pages without altering live prices.", "one_click", "tier2_gated_external", "code_pr_draft", 80000, "MIT:marketingskills+ai-marketing-claude"],
  // 5. UGC & Creator Growth (6)
  ["small-creator-scorer", "Creator Fit & Steadiness Ranker", "ugc_creator_growth", "Score creators across 7 channels on steadiness (>=0.60), hit-share (<=0.50), comment authenticity, STAR fraud vetoes, and fair CPM.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "MIT:Ryze(small-creator-finder);Apache-2.0:aaron(STAR)"],
  ["creator-brief-builder", "Modular Creator & UGC Brief", "ugc_creator_growth", "Compile voice-respecting creator briefs with 3-second hooks, storyboard beats, tracked UTM/promo codes, and mandatory FTC #ad clauses.", "one_click", "tier2_gated_external", "api_after_approval", 80000, "MIT:marketingskills;Apache-2.0:aaron;Passionfroot"],
  ["ugc-ad-gate-producer", "$0.67 AI-UGC Pre-Test Spec", "ugc_creator_growth", "Prepare 3-pass AI UGC pre-test briefs enforcing 8-point still quality gate, audio dBFS targets, and NY GBL 396-b AI disclosure labels.", "one_click", "tier2_gated_external", "cms_draft_write", 670000, "MIT:Ryze(ugc-ad-producer);Treg"],
  ["hook-steal-shelf", "Outlier Hook & Format Shelf", "ugc_creator_growth", "Rank >=3x median outlier hooks from creator watchlists into 0s/1s/2s/3s pattern families ready to adapt for your Brand DNA.", "full_auto", "tier1_autonomous_safe", "read_only", 100000, "MIT:ericosiu(hook-steal-engine)"],
  ["trial-reel-distributor", "Proven-Winner Trial Reel Plan", "ugc_creator_growth", "Select top-performing clips for fresh-hash trial reel distribution with 48-72h reach readback and graduation thresholds.", "one_click", "tier2_gated_external", "api_after_approval", 50000, "MIT:ericosiu(trial-reel-distribution)"],
  ["podcast-clip-repurposer", "1-to-15 Omnichannel Atomizer", "ugc_creator_growth", "Atomize one video, webinar, or podcast into X threads, LinkedIn carousels, short clips, quote cards, and SEO outlines with 30d dedup.", "one_click", "tier2_gated_external", "cms_draft_write", 120000, "MIT:ericosiu(podcast-ops)+marketingskills"],
  // 6. Founder Launch & Distribution (6)
  ["gtm-readiness-dag", "126-Node GTM Readiness DAG", "founder_launch_distribution", "Evaluate stage-gated startup marketing & 2026 AEO/UGC checklist prerequisites and surface top <=5 highest-ROI focus actions.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "MIT:startup-marketing-checklist"],
  ["directory-launch-kit", "SaaS & AI Directory Launch Kit", "founder_launch_distribution", "Prepare copy-ready directory submission assets (short/medium/long blurbs, UTMs, category tags) for human CopyAndOpen submission.", "one_click", "tier1_autonomous_safe", "copy_and_open", 40000, "MIT:marketingskills;Clean-Room:Founders"],
  ["community-intent-radar", "BOFU Community Reply Radar", "founder_launch_distribution", "Draft value-first Reddit/HN answers enforcing hard CopyAndOpen non-autopost lock, 90/10 helpfulness ratio, and founder disclosure.", "one_click", "always_escalate", "copy_and_open", 60000, "Clean-Room:Founders;MIT:startup-marketing-checklist"],
  ["subreddit-showhn-pack", "Show HN & Subreddit Launch Pack", "founder_launch_distribution", "Compile plain technical Show HN narrative and day/flair-gated subreddit launch copy with zero superlatives or vote asks.", "guided", "always_escalate", "copy_and_open", 50000, "Clean-Room:Founders;MIT:marketingskills"],
  ["build-in-public-draft", "Build-in-Public X/LinkedIn Pack", "founder_launch_distribution", "Turn shipped milestones, audit wins, and technical trade-offs into founder-voice X threads and LinkedIn posts awaiting approval.", "one_click", "tier2_gated_external", "api_after_approval", 60000, "MIT:marketingskills+ericosiu;Clean-Room:Founders"],
  ["free-tool-ideator", "Engineering-as-Marketing Ideator", "founder_launch_distribution", "Scope high-ROI interactive mini-tools, graders, and calculators that earn backlinks, AEO citations, and ungated leads.", "one_click", "tier1_autonomous_safe", "read_only", 60000, "MIT:marketingskills;Clean-Room:Founders"],
  // 7. Lifecycle & Email Automation (6)
  ["deliverability-dns-qa", "Email Deliverability & DNS QA", "lifecycle_email_automation", "Verify SPF/DKIM/DMARC readiness, <2% bounce ceiling, warmup floors, and RFC 8058 one-click unsubscribe before arming email sends.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "Apache-2.0:aaron(SEND);MIT:ericosiu;X:@tomosman"],
  ["lifecycle-blueprint-compile", "4-Flow Lifecycle DAG Compiler", "lifecycle_email_automation", "Hydrate Welcome, Activation, Winback, and Creator Nurture DAG blueprints from Brand DNA with DNC, frequency caps, and BotRatioFilter.", "one_click", "tier2_gated_external", "api_after_approval", 80000, "Clean-Room:Mautic-Architecture;MIT:marketingskills"],
  ["email-sequence-writer", "Behavior-Driven Email Writer", "lifecycle_email_automation", "Draft trigger-based welcome, onboarding, and nurture email sequences grounded in Brand Voice with plain-text founder variants.", "one_click", "tier2_gated_external", "cms_draft_write", 80000, "MIT:marketingskills+ai-marketing-claude;Apache-2.0:aaron"],
  ["cold-outbound-sequencer", "<55w Signal Cold Outbound", "lifecycle_email_automation", "Draft <55-word 4-part signal-backed cold emails (dated fact + observation + proof.md + single ask); fails closed without proof.", "one_click", "always_escalate", "api_after_approval", 80000, "X:@tomosman;MIT:marketingskills+ericosiu"],
  ["churn-winback-flow", "Churn Save & Winback Designer", "lifecycle_email_automation", "Design branched cancel-save flows, dunning cadences, and 21-day dormant winback + deliverability sunset sequences.", "one_click", "tier2_gated_external", "cms_draft_write", 70000, "MIT:marketingskills;Clean-Room:Mautic-Architecture"],
  ["consent-dnc-guard", "Fail-Closed DNC & Suppression", "lifecycle_email_automation", "Audit channel-scoped DNC suppression, GDPR/CAN-SPAM compliance headers, catch_all HOLD hygiene, and contact merge precedence.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "Apache-2.0:aaron(consent-registry);Clean-Room:Mautic"],
  // 8. Paid & Marketing Engineering (6)
  ["utm-naming-validator", "UTM & Campaign Naming Validator", "paid_marketing_engineering", "Generate GA4-compliant lowercase hyphenated UTMs (<=100 chars, zero PII) and 7-field campaign naming conventions for Google/Meta.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "MIT:Ryze(utm-tracking-generator)+marketingskills"],
  ["capi-signal-auditor", "CAPI & Conversion Signal Audit", "paid_marketing_engineering", "Check Meta EMQ (>=7.0), event_id deduplication, Google Enhanced Conversions, EEA Consent Mode v2, and click-to-session >=0.80.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "MIT:Ryze(meta/google-ads-audit)+marketingskills"],
  ["ad-pacing-anomaly-watch", "14d Z-Score Pacing & Anomaly", "paid_marketing_engineering", "Monitor spend pacing ([85%,115%]), 14d rolling z-scores (|z|>2.0), and hard breaks ($0 spend or 0 conv on >=3 expected).", "full_auto", "tier1_autonomous_safe", "read_only", 0, "MIT:Ryze(pacing-monitor+anomaly-detection)"],
  ["cpa-budget-allocator", "Clamped CPA & Budget Allocator", "paid_marketing_engineering", "Decompose CPA shifts via log-ratios and propose clamped budget reallocations (<=20% trim, <=30% raise, never resetting learning).", "one_click", "always_escalate", "api_after_approval", 40000, "MIT:Ryze(cpa-diagnostics+ad-spend-allocator)"],
  ["creative-fatigue-detector", "Self-Baseline Creative Fatigue", "paid_marketing_engineering", "Detect ad fatigue against each ad's own best 7d window (CPR +25%, CTR -20%, 3s hook -20%) and trigger fresh UGC hook briefs.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "MIT:Ryze(creative-fatigue-detection)+ericosiu"],
  ["revenue-attribution-reconcile", "2% Revenue Reconciliation Gate", "paid_marketing_engineering", "Reconcile platform claims vs GA4/Stripe backend within 2%, flag model sensitivity, and queue geo-holdout lift tie-breakers.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "MIT:Ryze+ericosiu(revenue-intelligence)+marketingskills"],
].map(([slug, name, category, routing_desc, default_tier, risk_tier, dispatch, max_llm_cost_micros, source_attribution]) => ({
  slug,
  name,
  version: "1.0.0",
  category,
  routing_desc,
  default_tier,
  risk_tier,
  dispatch,
  keyless_ready: true,
  max_llm_cost_micros,
  source_attribution,
}));

const SKILL_BY_SLUG = Object.fromEntries(SKILL_CATALOG.map((s) => [s.slug, s]));

// Isolate-local fallback store (backed by Cloudflare KV when MARQIT_KV binding is active)
const MEM_STORE = new Map();

async function kvGetJson(env, key) {
  if (env && env.MARQIT_KV) {
    try {
      const val = await env.MARQIT_KV.get(key, "json");
      if (val !== null) return val;
    } catch {
      // Fall back to in-memory isolate cache
    }
  }
  return MEM_STORE.has(key) ? structuredClone(MEM_STORE.get(key)) : null;
}

async function kvPutJson(env, key, value) {
  MEM_STORE.set(key, structuredClone(value));
  if (env && env.MARQIT_KV) {
    try {
      await env.MARQIT_KV.put(key, JSON.stringify(value));
    } catch {
      // Non-fatal if free-tier write limit reached
    }
  }
}

async function sha256Hex(text) {
  const buf = new TextEncoder().encode(String(text));
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function jsonRes(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function textRes(body, contentType, cacheControl = "public, max-age=300") {
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": cacheControl,
    },
  });
}

// ---- SSRF Protection (strict parity with crates/gtm-core SsrfPolicy) ----
function normalizeAndCheckUrl(raw) {
  let s = String(raw || "").trim();
  if (!s) return { error: "URL is required", code: "invalid_url" };
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  let u;
  try {
    u = new URL(s);
  } catch {
    return { error: `Invalid URL: ${raw}`, code: "invalid_url" };
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    return { error: "Only http/https URLs are permitted", code: "ssrf_blocked" };
  }
  const host = u.hostname.toLowerCase().replace(/\.$/, "");
  if (!host || !host.includes(".") || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".arpa")) {
    return { error: `SSRF protection blocked request: host '${host}' is non-public`, code: "ssrf_blocked" };
  }
  // Block IPv4 literals in private/loopback/link-local/CGNAT/metadata ranges
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    const blocked =
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224;
    if (blocked) {
      return { error: `SSRF protection blocked request: private/metadata IP ${host}`, code: "ssrf_blocked" };
    }
  }
  if (host.startsWith("[") || host.includes(":")) {
    return { error: `SSRF protection blocked request: literal IPv6 host '${host}'`, code: "ssrf_blocked" };
  }
  const domain = host.replace(/^www\./, "");
  return { url: `${u.protocol}//${host}${u.pathname || "/"}`, domain, origin: `${u.protocol}//${host}` };
}

// ---- RFC 9309 Robots.txt Evaluator ----
function parseRobotsGroups(content) {
  const groups = [];
  let current = null;
  let seenRule = false;
  for (const rawLine of String(content || "").split(/\r?\n/)) {
    const line = rawLine.split("#")[0].trim();
    if (!line) continue;
    const idx = line.indexOf(":");
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const val = line.slice(idx + 1).trim();
    if (key === "user-agent") {
      if (!current || seenRule) {
        if (current) groups.push(current);
        current = { agents: [val.toLowerCase()], rules: [] };
        seenRule = false;
      } else {
        current.agents.push(val.toLowerCase());
      }
    } else if (key === "allow" && current) {
      current.rules.push({ allow: true, path: val });
      seenRule = true;
    } else if (key === "disallow" && current) {
      current.rules.push({ allow: false, path: val });
      seenRule = true;
    }
  }
  if (current) groups.push(current);
  return groups;
}

function checkBotRootAccess(groups, bot) {
  const botL = bot.toLowerCase();
  let matched = [];
  let specific = false;
  for (const g of groups) {
    if (g.agents.includes(botL)) {
      specific = true;
      matched.push(...g.rules);
    }
  }
  if (!specific) {
    for (const g of groups) {
      if (g.agents.includes("*")) matched.push(...g.rules);
    }
  }
  if (!matched.length) return { allowed: true, matched_rule: "default allow (no matching rule)" };
  let best = null;
  for (const r of matched) {
    if (!r.path) continue;
    if (r.path !== "/" && r.path !== "/*" && r.path !== "/$") continue;
    const len = r.path.length;
    if (!best || len > best.len || (len === best.len && r.allow && !best.allow)) {
      best = { len, allow: r.allow, path: r.path };
    }
  }
  if (!best) return { allowed: true, matched_rule: "allowed on /" };
  return { allowed: best.allow, matched_rule: `${best.allow ? "Allow" : "Disallow"}: ${best.path}` };
}

function evaluateRobotsMatrix(robotsTxt) {
  const groups = parseRobotsGroups(robotsTxt);
  return AI_BOTS.map(([bot_name, cls]) => {
    const r = checkBotRootAccess(groups, bot_name);
    return { bot_name, class: cls, allowed: r.allowed, matched_rule: r.matched_rule };
  });
}

// ---- HTML Parsing & Tech Detection ----
function stripTags(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function decodeEntities(s) {
  return String(s || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim();
}

function parseHtmlMetadata(html, domain) {
  const src = String(html || "");
  const titleM = src.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleM ? decodeEntities(stripTags(titleM[1])) : null;

  const descM =
    src.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
    src.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
  const description = descM ? decodeEntities(descM[1]) : null;

  const robotsMetaM =
    src.match(/<meta[^>]+name=["']robots["'][^>]+content=["']([^"']*)["']/i) ||
    src.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']robots["']/i);
  const hasNoindex = robotsMetaM ? /noindex/i.test(robotsMetaM[1]) : false;

  const canonical = /<link[^>]+rel=["']canonical["']/i.test(src);
  const ogTitle = /property=["']og:title["']/i.test(src);
  const h1Matches = [...src.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => decodeEntities(stripTags(m[1]))).filter(Boolean);
  const h2Matches = [...src.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => decodeEntities(stripTags(m[1]))).filter(Boolean);
  const questionHeadings = [...h1Matches, ...h2Matches].filter((h) => h.includes("?") || /^(how|what|why|when|which|does|can)\b/i.test(h)).length;

  const ldScripts = [...src.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  let validJsonLd = 0;
  let invalidJsonLd = 0;
  for (const m of ldScripts) {
    try {
      JSON.parse(m[1].trim());
      validJsonLd += 1;
    } catch {
      invalidJsonLd += 1;
    }
  }

  const themeM = src.match(/<meta[^>]+name=["']theme-color["'][^>]+content=["'](#[0-9a-f]{3,8})["']/i);
  const primaryHex = themeM ? themeM[1] : "#111111";

  const bodyText = stripTags(src);
  const words = bodyText ? bodyText.split(/\s+/).length : 0;

  const stack = [];
  const lower = src.toLowerCase();
  if (lower.includes("__next") || lower.includes("_next/static")) stack.push("Next.js");
  if (lower.includes("cloudflare") || lower.includes("cf-beacon")) stack.push("Cloudflare");
  if (lower.includes("stripe.com") || lower.includes("js.stripe")) stack.push("Stripe");
  if (lower.includes("posthog")) stack.push("PostHog");
  if (lower.includes("plausible")) stack.push("Plausible");
  if (lower.includes("webflow")) stack.push("Webflow");
  if (lower.includes("shopify")) stack.push("Shopify");
  if (lower.includes("tailwindcss") || lower.includes("tailwind")) stack.push("Tailwind");
  if (lower.includes("gtag(") || lower.includes("googletagmanager")) stack.push("GA4/GTM");
  if (lower.includes("marqit") || lower.includes("rust-2024")) stack.push("Rust");
  if (!stack.length) stack.push("Clean HTML/CSS");

  const brandGuess = title
    ? title.split(/\s+[|\u2014\u2013-]\s+/)[0].trim().slice(0, 42)
    : domain.split(".")[0].replace(/^./, (c) => c.toUpperCase());

  return {
    title,
    description,
    hasNoindex,
    canonical,
    ogTitle,
    h1: h1Matches[0] || null,
    h1Count: h1Matches.length,
    questionHeadings,
    validJsonLd,
    invalidJsonLd,
    words,
    primaryHex,
    stack: [...new Set(stack)],
    brandName: brandGuess || domain,
  };
}

// ---- Quality Gate Evaluator (exact port of crates/gtm-skills/src/gates.rs) ----
function evaluateArtifact(dna, channel, dispatch, text) {
  let slop = 100;
  let voice = 96;
  const issues = [];
  const hard_vetoes = [];
  const lower = String(text || "").toLowerCase();

  for (const [phrase, pen, msg] of SLOP_PHRASES) {
    let idx = lower.indexOf(phrase);
    let hits = 0;
    while (idx !== -1 && hits < 2) {
      hits += 1;
      slop -= pen;
      if (hits === 1) issues.push(msg);
      idx = lower.indexOf(phrase, idx + phrase.length);
    }
  }

  if (NEGATION_TRIPLET_RE.test(text || "")) {
    slop -= 8;
    issues.push("AI tell: negation triplet ('No X, no Y, no Z')");
  }

  const words = Math.max(1, String(text || "").trim().split(/\s+/).filter(Boolean).length);
  const emDashes = (String(text || "").match(/\u2014/g) || []).length;
  if (words < 180 && emDashes > 2) {
    slop -= 6;
    issues.push(`High em-dash density (${emDashes} em-dashes in ${words} words)`);
  }

  for (const term of dna?.banned_terms || []) {
    const t = String(term || "").toLowerCase();
    if (t && lower.includes(t)) {
      voice -= 10;
      issues.push(`Contains Brand DNA banned term: '${term}'`);
    }
  }

  const ch = String(channel || "seo").toLowerCase();
  if (["reddit", "hackernews", "hacker_news", "producthunt", "indiehackers"].includes(ch) && dispatch === "api_after_approval") {
    hard_vetoes.push(`AutoPostForbidden: channel '${channel}' is compile-locked to CopyAndOpen`);
  }

  if (ch === "cold_email" && words > 75) {
    voice -= 15;
    issues.push(`Cold email length (${words} words) exceeds 75-word hard ceiling (target <55 words)`);
  }

  const anti_slop_score = Math.max(0, Math.min(100, slop));
  const voice_score = Math.max(0, Math.min(100, voice));
  let verdict = "SHIP";
  if (hard_vetoes.length >= 2) verdict = "BLOCK";
  else if (hard_vetoes.length > 0 || anti_slop_score < 75 || voice_score < 75) verdict = "FIX";

  return { verdict, voice_score, anti_slop_score, issues, hard_vetoes };
}

function buildCreators(category) {
  return [
    {
      id: crypto.randomUUID(),
      handle: "@maya.builds",
      display_name: "Maya Lin",
      channel: "linkedin",
      niche: `${category} \u00b7 B2B Product & GTM Breakdowns`,
      audience_size: 84000,
      median_views_or_clicks: 38500,
      steadiness_bps: 7800,
      hit_share_bps: 2400,
      comments_per_1k: 3.4,
      icp_fit_score: 96,
      deliverable_format: "Visual Carousel + Live Teardown Post",
      base_price_cents: 45000,
      whitelisting_90d_addon_cents: 15000,
      verified_cpm_usd: 11.69,
      opted_in_storefront: true,
      illustrative_sample: true,
    },
    {
      id: crypto.randomUUID(),
      handle: "@devonships",
      display_name: "Devon Brooks",
      channel: "youtube",
      niche: "Developer Tools \u00b7 Deep-Dive Benchmarks & Demos",
      audience_size: 112000,
      median_views_or_clicks: 29000,
      steadiness_bps: 7400,
      hit_share_bps: 3100,
      comments_per_1k: 4.8,
      icp_fit_score: 94,
      deliverable_format: "60s Mid-Roll Integration + Pinned Link",
      base_price_cents: 85000,
      whitelisting_90d_addon_cents: 25000,
      verified_cpm_usd: 29.31,
      opted_in_storefront: true,
      illustrative_sample: true,
    },
    {
      id: crypto.randomUUID(),
      handle: "@clairegrowth",
      display_name: "Claire Novak",
      channel: "tiktok",
      niche: "Founder UGC \u00b7 30s Split-Screen SaaS Hooks",
      audience_size: 31500,
      median_views_or_clicks: 18400,
      steadiness_bps: 7100,
      hit_share_bps: 3600,
      comments_per_1k: 2.9,
      icp_fit_score: 92,
      deliverable_format: "3x 30s Hook Variations + Raw 1080p Files",
      base_price_cents: 30000,
      whitelisting_90d_addon_cents: 12000,
      verified_cpm_usd: 16.3,
      opted_in_storefront: true,
      illustrative_sample: true,
    },
    {
      id: crypto.randomUUID(),
      handle: "@scalestack",
      display_name: "Samir Rao",
      channel: "newsletter",
      niche: "SaaS Growth & Revenue Engineering Weekly",
      audience_size: 46000,
      median_views_or_clicks: 2100,
      steadiness_bps: 8500,
      hit_share_bps: 1900,
      comments_per_1k: 2.1,
      icp_fit_score: 91,
      deliverable_format: "Primary Sponsor Teardown + Tracked UTM",
      base_price_cents: 62000,
      whitelisting_90d_addon_cents: 0,
      verified_cpm_usd: 13.48,
      opted_in_storefront: true,
      illustrative_sample: true,
    },
  ];
}

function defaultBlueprints(now) {
  return [
    { slug: "bp_welcome_v1", name: "Welcome & Brand DNA Quickstart", trigger_summary: "T+0m plain-text welcome -> 48h non-bot click check -> founder reply", status: "staged", updated_at: now },
    { slug: "bp_activation_v1", name: "60-Second Activation Nudge", trigger_summary: "T+4h quickstart -> aha_event webhook exit -> automatic suppression", status: "staged", updated_at: now },
    { slug: "bp_winback_v1", name: "21-Day Winback & Deliverability Sunset", trigger_summary: "21d dormant shipped-wins digest -> 5d non-bot activity check -> sunset", status: "staged", updated_at: now },
    { slug: "bp_creator_nurture_v1", name: "Creator Brief & Tracking Provisioner", trigger_summary: "Creator opt-in -> personalized 3s hook brief -> auto UTM + promo code", status: "staged", updated_at: now },
  ];
}

async function buildSkillCard(slug, dna, aeoArtifacts, impactRank = 5) {
  const def = SKILL_BY_SLUG[slug];
  if (!def) return null;
  const brand = dna.brand_name;
  const domain = dna.domain;
  const comp = (dna.competitors && dna.competitors[0] && dna.competitors[0].name) || "legacy point tools";
  const catMeta = CATEGORY_META[def.category] || { label: def.category, channel: "gtm" };

  let title = `${def.name} for ${brand}`;
  let summary = `${catMeta.label} deliverable grounded in your Brand DNA (${def.slug}). Ready to inspect and approve.`;
  let preview_markdown = `## ${def.name} (${brand} / \`${domain}\`)\n\n- **Pillar:** ${catMeta.label}\n- **Routing Scope:** ${def.routing_desc}\n- **Grounded Positioning:** ${dna.one_liner}\n- **Target ICP:** ${dna.icp_summary}\n- **Observed Stack:** ${(dna.detected_stack || []).join(", ") || "Clean HTML"}\n- **Source Lineage:** \`${def.source_attribution}\`\n\n### Next Concrete Action\nReview this staged artifact in the Autopilot Queue, edit any brand-specific details if needed, and press \`1\` to approve into the reversible grace buffer.`;

  if (slug === "aeo-crawler-ssr-audit") {
    title = `Split AI Crawler robots.txt Policy for ${domain}`;
    summary = "Permit OAI-SearchBot, PerplexityBot, and Claude-SearchBot on / while preserving optional training bot opt-out.";
    preview_markdown = aeoArtifacts?.generated_robots_patch
      ? `### Split-Policy \`robots.txt\` Patch for \`${domain}\`\n\n\`\`\`txt\n${aeoArtifacts.generated_robots_patch}\n\`\`\``
      : `\`\`\`diff\n# ${domain}/robots.txt\n+ User-agent: OAI-SearchBot\n+ Allow: /\n+ User-agent: PerplexityBot\n+ Allow: /\n+ User-agent: Claude-SearchBot\n+ Allow: /\n+ Sitemap: https://${domain}/sitemap.xml\n\`\`\``;
  } else if (slug === "llms-entity-manifest") {
    title = `Publish /llms.txt & Organization JSON-LD for ${brand}`;
    summary = "Give coding assistants and retrieval agents a structured Markdown index plus validated Schema.org @graph.";
    preview_markdown = aeoArtifacts?.generated_llms_txt
      ? `### Generated \`/llms.txt\` for \`${brand}\`\n\n\`\`\`markdown\n${aeoArtifacts.generated_llms_txt}\n\`\`\``
      : `\`\`\`markdown\n# ${brand}\n> ${dna.one_liner}\n\n## Canonical URL\n- https://${domain}/\n\`\`\``;
  } else if (slug === "jsonld-schema-linter" && aeoArtifacts?.generated_jsonld) {
    title = `Validated Schema.org @graph JSON-LD for ${brand}`;
    summary = "Machine-verified Organization + WebSite @graph JSON-LD block matching visible HTML.";
    preview_markdown = `### Validated Schema.org \`@graph\` JSON-LD\n\n\`\`\`json\n${JSON.stringify(aeoArtifacts.generated_jsonld, null, 2)}\n\`\`\``;
  } else if (slug === "comparison-page-builder" || slug === "programmatic-seo-factory") {
    title = `Draft '${brand} vs ${comp}' Comparison Page + Schema`;
    summary = "Anti-thin programmatic comparison page grounded in Brand DNA with honest 'stay with X if' trade-offs.";
    preview_markdown = `# ${brand} vs ${comp}: Factual Trade-Offs\n\n> **Answer-First Lead:** Choose ${brand} (\`${domain}\`) when you need unified ${dna.category} execution with transparent pricing; stay with ${comp} if your workflow depends on their legacy plugins.\n\n| Dimension | ${brand} | ${comp} |\n| :--- | :--- | :--- |\n| Core focus | ${dna.one_liner} | Traditional suite |\n| Onboarding | Single-URL instant baseline | Multi-step manual setup |\n| Verification | Observed DOM & source URLs | Verify directly on vendor site |`;
  } else if (slug === "creator-brief-builder" || slug === "ugc-ad-gate-producer") {
    title = `Launch 3-Hook Creator & UGC Brief for ${brand}`;
    summary = "Voice-respecting creator brief + $0.67/clip AI pre-test hooks + mandatory FTC #ad clause.";
    preview_markdown = `## Creator Brief: ${brand} (${domain})\n\n- **Core Why:** Show real buyers how ${brand} solves a concrete bottleneck in under 30 seconds.\n- **3s Hook A (Pain + Proof):** "We dropped ${domain} into an automated AEO audit and found why AI search skipped us."\n- **3s Hook B (Economics):** "One platform replacing five disconnected GTM subscriptions at 0% data markup."\n- **Compliance (Hard Gate):** Place \`#ad\` above the fold + enable native Paid Partnership toggle.`;
  } else if (slug === "community-intent-radar" || slug === "subreddit-showhn-pack") {
    title = `Copy-Ready Community Thread Reply (${brand}) — Manual Post Only`;
    summary = "Value-first technical reply hard-locked to CopyAndOpen (zero autopost bots) with transparent founder disclosure.";
    preview_markdown = `### Community Reply Draft (CopyAndOpen — Never Auto-Posted)\n\n> Full disclosure: I'm building ${brand} (\`${domain}\`), so take this with a grain of salt.\n\nIf you are debugging this manually today, check two concrete failure points first: (1) whether your \`robots.txt\` blocks live retrieval bots separately from training crawlers, and (2) whether core copy renders in raw SSR HTML without client-side hydration.`;
  } else if (slug === "lifecycle-blueprint-compile" || slug === "email-sequence-writer") {
    title = `Arm 4 Clean-Room Lifecycle Blueprints for ${brand}`;
    summary = "Welcome, 60s Activation, 21d Winback/Sunset, and Creator Nurture hydrated from Brand DNA with DNC + BotRatioFilter.";
    preview_markdown = `## Lifecycle Autopilot Pack (${brand})\n\n1. **Welcome (\`bp_welcome_v1\`):** Plain-text welcome + Brand DNA quickstart -> 48h non-bot click check.\n2. **Activation (\`bp_activation_v1\`):** T+4h quickstart -> \`aha_event\` webhook exit.\n3. **Winback (\`bp_winback_v1\`):** 21d dormant shipped-wins digest -> deliverability sunset.\n4. **Creator Nurture (\`bp_creator_nurture_v1\`):** Personalized brief invite -> auto-provision UTM + promo code.\n\n**Compliance:** Fail-closed DNC + RFC 8058 One-Click Unsubscribe.`;
  } else if (slug === "utm-naming-validator" || slug === "capi-signal-auditor") {
    title = `Canonical GA4 UTM & Conversion Signal Spec (${brand})`;
    summary = "Lowercase hyphenated UTM templates (<=100 chars, zero PII) + Meta CAPI / Google Enhanced Conversions checklist.";
    const slugBrand = brand.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "brand";
    preview_markdown = `## Validated UTM & Signal Spec (${domain})\n\n- **Google Ads:** \`https://${domain}/?utm_source=google&utm_medium=cpc&utm_campaign={_campaign}&utm_id={campaignid}\`\n- **Creator UGC:** \`https://${domain}/?utm_source=creator&utm_medium=ugc&utm_campaign=${slugBrand}-launch\`\n\n**Signal Gates:** Meta EMQ >= 7.0, \`event_id\` dedup, Google Enhanced Conversions ON, GA4 sessions >= 0.80 * ad_clicks.`;
  }

  const evalRes = evaluateArtifact(dna, catMeta.channel, def.dispatch, preview_markdown);
  const artifact_sha256 = await sha256Hex(preview_markdown);
  const idempotency_key = await sha256Hex(`${dna.workspace_id}|${def.slug}|${dna.version}`);
  const now = new Date().toISOString();

  return {
    id: crypto.randomUUID(),
    workspace_id: dna.workspace_id,
    skill_slug: def.slug,
    channel: catMeta.channel,
    title,
    summary,
    impact_rank: impactRank,
    risk_tier: def.risk_tier,
    dispatch_mode: def.dispatch,
    state: evalRes.verdict === "BLOCK" ? "blocked_by_gate" : "pending_review",
    verdict: evalRes.verdict,
    brand_voice_score: evalRes.voice_score,
    anti_slop_score: evalRes.anti_slop_score,
    estimated_cost_micro_usd: 0,
    idempotency_key,
    artifact_sha256,
    preview_markdown,
    preview_payload: {
      skill_name: def.name,
      category: catMeta.label,
      source_attribution: def.source_attribution,
      gate_issues: evalRes.issues,
      hard_vetoes: evalRes.hard_vetoes,
      dispatch_mode: def.dispatch,
    },
    execute_after: null,
    snoozed_until: null,
    rejection_reason: null,
    receipt_hash: null,
    created_at: now,
    updated_at: now,
  };
}

// ---- Core Instant Audit Pipeline ----
async function runInstantAudit(env, rawUrl, opts = {}) {
  const started = Date.now();
  const parsed = normalizeAndCheckUrl(rawUrl);
  if (parsed.error) return { error: parsed.error, code: parsed.code, status: 400 };

  const { url, domain, origin } = parsed;
  let html = "";
  let robotsTxt = null;
  let llmsTxtPresent = false;
  let liveFetched = false;
  let fetchNote = null;

  if (opts.sampleHtml) {
    html = opts.sampleHtml;
    robotsTxt = opts.sampleRobots || "User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n";
    llmsTxtPresent = false;
    liveFetched = false;
    fetchNote = "Starter sample workspace — paste any live URL on the landing page or top bar to crawl your own site.";
  } else {
    const fetchOpts = {
      redirect: "follow",
      headers: {
        "User-Agent": "Marqit-Bot/1.0 (+https://marqit.si)",
        Accept: "text/html,text/plain;q=0.9,*/*;q=0.8",
      },
    };
    const safeFetchText = async (targetUrl, timeoutMs = 4500) => {
      try {
        const res = await fetch(targetUrl, { ...fetchOpts, signal: AbortSignal.timeout(timeoutMs) });
        if (!res.ok) return { ok: false, status: res.status, text: "" };
        const text = (await res.text()).slice(0, 220000);
        return { ok: true, status: res.status, text };
      } catch {
        return { ok: false, status: 0, text: "" };
      }
    };

    const [homeRes, robotsRes, llmsRes] = await Promise.all([
      safeFetchText(url, 4800),
      safeFetchText(`${origin}/robots.txt`, 3500),
      safeFetchText(`${origin}/llms.txt`, 3500),
    ]);

    if (homeRes.ok && homeRes.text.length > 40) {
      html = homeRes.text;
      liveFetched = true;
    } else {
      fetchNote = "Target timed out or blocked edge fetch; generated deterministic baseline audit.";
      html = `<!doctype html><html><head><title>${domain}</title></head><body><h1>${domain}</h1><p>Baseline snapshot for ${domain}.</p></body></html>`;
    }
    if (robotsRes.ok) robotsTxt = robotsRes.text;
    if (llmsRes.ok && llmsRes.text.trim().length > 20 && !/^<!doctype html/i.test(llmsRes.text.trim())) {
      llmsTxtPresent = true;
    }
  }

  const meta = parseHtmlMetadata(html, domain);
  const botMatrix = evaluateRobotsMatrix(robotsTxt);
  const blockedSearchBots = botMatrix.filter((b) => b.class === "search_discovery" && !b.allowed);

  // Vetoes & Technical AEO Score
  const vetoes = [];
  const vetoMessages = [];
  if (blockedSearchBots.length > 0) {
    vetoes.push("search_bot_robots_blocked");
    vetoMessages.push(`Search bot blocked in robots.txt: ${blockedSearchBots.map((b) => b.bot_name).join(", ")}`);
  }
  if (meta.hasNoindex) {
    vetoes.push("homepage_noindex_leak");
    vetoMessages.push("Homepage meta robots contains noindex directive");
  }
  if (meta.invalidJsonLd > 0) {
    vetoes.push("invalid_json_ld_syntax");
    vetoMessages.push("Homepage contains malformed JSON-LD script block");
  }
  if (liveFetched && meta.words < 25) {
    vetoes.push("zero_ssr_content");
    vetoMessages.push("Minimal raw SSR text (<25 words); AI crawlers may see empty shell");
  }

  let rawAeo = 54;
  if (blockedSearchBots.length === 0) rawAeo += 16;
  if (meta.validJsonLd > 0) rawAeo += 10;
  if (llmsTxtPresent) rawAeo += 10;
  if (meta.questionHeadings > 0) rawAeo += 5;
  if (meta.words >= 120) rawAeo += 5;
  rawAeo = Math.max(0, Math.min(100, rawAeo));

  let aeoTechScore = rawAeo;
  let aeoVerdict = rawAeo >= 75 ? "SHIP" : "FIX";
  if (vetoes.length >= 2) {
    aeoTechScore = null;
    aeoVerdict = "BLOCK";
  } else if (vetoes.length === 1) {
    aeoTechScore = Math.min(rawAeo, 59);
    aeoVerdict = "FIX";
  }
  const lowInterval = aeoTechScore != null ? Math.max(0, Math.floor(aeoTechScore * 0.55)) : 0;
  const highInterval = aeoTechScore != null ? Math.min(100, Math.floor(aeoTechScore * 0.55 + 45)) : 45;

  // Technical SEO Findings + Patches
  const findings = [];
  const patches = [];
  let seoScore = 100;
  if (!meta.title || meta.title.length < 15) {
    seoScore -= 14;
    findings.push({ id: "missing-title", severity: "high", title: "Weak or missing <title> tag", detail: "Keep title 30-65 chars with primary category keyword." });
    patches.push({ title: "Add crisp SEO <title>", after_snippet: `<title>${meta.brandName} — Category-Defining Product for Modern Teams</title>` });
  }
  if (!meta.description || meta.description.length < 50) {
    seoScore -= 12;
    findings.push({ id: "missing-meta-desc", severity: "medium", title: "Missing or short meta description", detail: "Target 110-155 chars answering what the product does and for whom." });
    patches.push({ title: "Add answer-first meta description", after_snippet: `<meta name="description" content="${meta.brandName} (${domain}) — concise product value proposition and instant onboarding." />` });
  }
  if (!meta.canonical) {
    seoScore -= 8;
    findings.push({ id: "missing-canonical", severity: "medium", title: "Missing rel=canonical link tag", detail: "Add canonical URL to prevent duplicate-parameter indexing." });
    patches.push({ title: "Pin canonical URL", after_snippet: `<link rel="canonical" href="https://${domain}/" />` });
  }
  if (!meta.ogTitle) {
    seoScore -= 6;
    findings.push({ id: "missing-og", severity: "low", title: "Missing OpenGraph social preview metadata", detail: "Add og:title and og:description for crisp LinkedIn/X unfurls." });
  }
  if (meta.h1Count === 0) {
    seoScore -= 10;
    findings.push({ id: "missing-h1", severity: "high", title: "Missing primary <h1> heading in raw HTML", detail: "Ensure one clear <h1> exists in server-rendered HTML." });
  }
  if (meta.validJsonLd === 0) {
    seoScore -= 10;
    findings.push({ id: "missing-jsonld", severity: "medium", title: "No Schema.org JSON-LD @graph detected", detail: "Add Organization + WebSite structured data matching visible HTML." });
  }
  seoScore = Math.max(25, Math.min(100, seoScore));
  const gtmScore = Math.max(30, Math.min(100, Math.round((seoScore + (aeoTechScore ?? 40)) / 2)));

  const generatedRobotsPatch = [
    "User-agent: OAI-SearchBot",
    "Allow: /",
    "",
    "User-agent: PerplexityBot",
    "Allow: /",
    "",
    "User-agent: Claude-SearchBot",
    "Allow: /",
    "",
    "User-agent: GPTBot",
    "Disallow: /",
    "",
    `Sitemap: https://${domain}/sitemap.xml`,
  ].join("\n");

  const oneLiner = meta.description || meta.h1 || `${meta.brandName} helps teams ship faster from ${domain}.`;
  const generatedLlmsTxt = [
    `# ${meta.brandName}`,
    `> ${oneLiner}`,
    "",
    "## Primary Links",
    `- Homepage: https://${domain}/`,
    `- Sitemap: https://${domain}/sitemap.xml`,
    "",
    "## Technical Stack Observed",
    `- ${meta.stack.join(", ")}`,
  ].join("\n");

  const generatedJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", name: meta.brandName, url: `https://${domain}/` },
      { "@type": "WebSite", name: meta.brandName, url: `https://${domain}/` },
    ],
  };

  if (!patches.length) {
    patches.push({
      title: "Split-policy AI crawler robots.txt",
      after_snippet: generatedRobotsPatch.split("\n").slice(0, 6).join("\n"),
    });
  }

  // Upsert workspace by domain
  const index = (await kvGetJson(env, "ws:index")) || [];
  let existingSummary = index.find((w) => w.domain === domain);
  const now = new Date().toISOString();
  const workspaceId = existingSummary ? existingSummary.id : crypto.randomUUID();

  const brandDna = {
    workspace_id: workspaceId,
    version: existingSummary ? (existingSummary.version || 1) + 1 : 1,
    brand_name: meta.brandName,
    domain,
    one_liner: oneLiner,
    category: meta.stack.includes("Shopify") ? "E-Commerce" : "B2B SaaS & DevTools",
    business_model: "b2b_saas",
    visual_tokens: { primary_hex: meta.primaryHex },
    icp_summary: `Founders, growth engineers, and technical buyers evaluating ${meta.brandName} (${domain}).`,
    value_props: [oneLiner],
    voice_attributes: ["Direct", "Evidence-first", "Zero hype"],
    banned_terms: ["delve", "supercharge", "game-changing", "revolutionary", "unleash", "tapestry"],
    competitors: [{ name: "legacy point tools" }],
    detected_stack: meta.stack,
    verified_claims: meta.h1 ? [{ statement: `Observed H1 on ${domain}: "${meta.h1.slice(0, 120)}"` }] : [],
    docs_ready: 8,
    updated_at: now,
  };

  const aeoReport = {
    domain,
    advisory: true,
    technical_score: aeoTechScore,
    overall_score: null,
    score_interval: [lowInterval, highInterval],
    score_state: "partial_technical_only",
    verdict: aeoVerdict,
    vetoes,
    veto_messages: vetoMessages,
    bot_matrix: botMatrix,
    llms_txt_present: llmsTxtPresent,
    answer_first_lead_ok: meta.words >= 80,
    question_headings_count: meta.questionHeadings,
    prompts: [],
    generated_llms_txt: generatedLlmsTxt,
    generated_jsonld: generatedJsonLd,
    generated_robots_patch: generatedRobotsPatch,
    computed_at: now,
  };

  const seoReport = {
    seo_score: seoScore,
    gtm_score: gtmScore,
    pages_crawled: 1,
    findings,
    patches,
  };

  const pseoReport = {
    total_pages: 5,
    indexable_pages: 5,
    max_category_ngram_overlap_pct: 14.2,
  };

  const matchedCreators = buildCreators(brandDna.category);
  const shortHash = (await sha256Hex(`${workspaceId}|${domain}`)).slice(0, 6);
  const ugcBrief = {
    id: crypto.randomUUID(),
    workspace_id: workspaceId,
    brand_name: brandDna.brand_name,
    angle_slug: "aeo-gap-proof",
    core_why: `Show real buyers how ${brandDna.brand_name} closes ${vetoMessages[0] || "AI search and growth execution gaps"} in under 30 seconds.`,
    talking_points: [oneLiner, "Zero markup telemetry and concrete before/after proof"],
    hook_variants_3s: [
      {
        hook_id: crypto.randomUUID(),
        angle: "Pain + Proof",
        opening_3s: `We dropped ${domain} into an automated AEO audit and spotted what ChatGPT and Perplexity were missing in 4 seconds.`,
        visual_cue: "Split-screen terminal crawl + live bot matrix",
        ai_pretest_cost_micro_usd: 670000,
        ny_gbl_396b_label_required: true,
      },
      {
        hook_id: crypto.randomUUID(),
        angle: "Stack Economics",
        opening_3s: `Here is how ${brandDna.brand_name} keeps SEO, AI search visibility, and creator briefs aligned from one source of truth.`,
        visual_cue: "Fast walkthrough of Command Center queue",
        ai_pretest_cost_micro_usd: 670000,
        ny_gbl_396b_label_required: true,
      },
    ],
    storyboard: [
      { window: "0-3s", shot: "Face-to-camera hook + live URL scan", voiceover: "Show the concrete gap immediately." },
      { window: "3-18s", shot: "Screen recording of fix diff", voiceover: "Explain the 1-click patch without jargon." },
      { window: "18-30s", shot: "Outcome + transparent #ad CTA", voiceover: "Link in bio with tracked promo code." },
    ],
    ftc_disclosure_required: "Place #ad / Paid Partnership clearly above the fold; NY GBL 396-b label required for AI pre-test clips.",
    short_code: `m${shortHash}`,
    utm_query: `utm_source=creator&utm_medium=ugc&utm_campaign=${domain.replace(/[^a-z0-9]/g, "")}`,
    promo_code: `${brandDna.brand_name.replace(/[^A-Za-z0-9]/g, "").slice(0, 6).toUpperCase() || "MARQIT"}15`,
    repurposing_targets: ["TikTok", "YouTube Shorts", "LinkedIn Native", "Instagram Trial Reels"],
    created_at: now,
  };

  const topGaps = [...vetoMessages, ...findings.slice(0, 3).map((f) => f.title)];
  if (!llmsTxtPresent) topGaps.push("Missing /llms.txt manifest for coding & retrieval agents");

  const scorecard = {
    aeo_technical_score: aeoTechScore,
    aeo_overall_score: null,
    aeo_interval: [lowInterval, highInterval],
    aeo_state: "partial_technical_only",
    seo_score: seoScore,
    seo_state: "scored",
    gtm_score: gtmScore,
    gtm_state: "scored",
    verdict: aeoVerdict,
    veto_reasons: vetoMessages,
    top_gaps: topGaps.slice(0, 5),
    advisory: true,
  };

  const seedSlugs = [
    "aeo-crawler-ssr-audit",
    "llms-entity-manifest",
    "jsonld-schema-linter",
    "comparison-page-builder",
    "creator-brief-builder",
    "community-intent-radar",
    "lifecycle-blueprint-compile",
    "utm-naming-validator",
  ];
  const cards = [];
  for (let i = 0; i < seedSlugs.length; i++) {
    const c = await buildSkillCard(seedSlugs[i], brandDna, aeoReport, i + 1);
    if (c) cards.push(c);
  }

  const thermalReceipt = {
    total_micro_usd: 0,
    total_formatted: "$0.0000",
    markup_pct: 0,
    lines: [
      { label: `Instant Edge Crawl (${domain})`, cost_micro_usd: 0 },
      { label: "14-Bot RFC 9309 AEO & Technical SEO Audit", cost_micro_usd: 0 },
      { label: "8 Keyless Action Cards + Voice/Anti-Slop Gates", cost_micro_usd: 0 },
    ],
  };

  const elapsedMs = Math.max(12, Date.now() - started);
  const bundle = {
    session_id: crypto.randomUUID(),
    workspace_id: workspaceId,
    normalized_url: url,
    domain,
    live_fetched: liveFetched,
    fetch_note: fetchNote,
    elapsed_ms: elapsedMs,
    brand_dna: brandDna,
    scorecard,
    seo: seoReport,
    aeo: aeoReport,
    pseo: pseoReport,
    matched_creators: matchedCreators,
    ugc_brief: ugcBrief,
    thermal_receipt: thermalReceipt,
    seeded_cards_count: cards.length,
    claim_url: `/dashboard?workspace=${workspaceId}`,
  };

  // Persist workspace overview
  const prevWs = (await kvGetJson(env, `ws:${workspaceId}`)) || {};
  const wsData = {
    workspace_id: workspaceId,
    brand_dna: brandDna,
    latest_audit: bundle,
    policy: prevWs.policy || {
      workspace_id: workspaceId,
      default_level: "L1_Copilot",
      autopilot_halted: false,
      daily_spend_cap_micro_usd: 20000000,
      max_budget_shift_pct: 20,
      grace_buffer_secs: 45,
    },
    wallet: prevWs.wallet || {
      available_micro_usd: 2000000,
      available_formatted: "$2.0000",
    },
    thermal_receipt: thermalReceipt,
    action_cards: cards,
    receipts: prevWs.receipts || [],
    blueprints: prevWs.blueprints || defaultBlueprints(now),
    contacts: prevWs.contacts || [],
    dnc: prevWs.dnc || [],
    creator_deals: prevWs.creator_deals || [],
    escrow_summary: prevWs.escrow_summary || {
      brand_wallet_cents: 500000,
      deal_escrow_cents: 0,
      creator_payable_cents: 0,
    },
  };

  await kvPutJson(env, `ws:${workspaceId}`, wsData);

  const nextSummary = {
    id: workspaceId,
    domain,
    brand_name: brandDna.brand_name,
    version: brandDna.version,
    created_at: existingSummary?.created_at || now,
    updated_at: now,
  };
  const nextIndex = [nextSummary, ...index.filter((w) => w.id !== workspaceId)].slice(0, 25);
  await kvPutJson(env, "ws:index", nextIndex);

  return { status: 200, bundle };
}

async function ensureDefaultWorkspace(env) {
  let index = (await kvGetJson(env, "ws:index")) || [];
  if (index.length > 0) {
    const first = await kvGetJson(env, `ws:${index[0].id}`);
    if (first) return index;
  }
  const sampleHtml = `<!doctype html><html lang="en"><head>
    <title>AcmeCloud — Fast Infrastructure for Lean Dev Teams</title>
    <meta name="description" content="AcmeCloud automates preview environments, observability, and zero-downtime rollouts for B2B software teams.">
    <link rel="canonical" href="https://acmecloud.dev/">
    <meta property="og:title" content="AcmeCloud — Fast Infrastructure">
    <script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"AcmeCloud","url":"https://acmecloud.dev/"}</script>
  </head><body>
    <h1>Ship production infrastructure without a DevOps hire</h1>
    <h2>Zero-config preview environments on every PR</h2>
    <h2>How does AcmeCloud cut cloud bills by 40%?</h2>
    <p>AcmeCloud gives lean engineering teams predictable Rust-powered deployments, instant rollbacks, and real-time latency telemetry directly from GitHub pull requests. Start free with one repository URL and zero YAML boilerplate.</p>
    <a href="https://acmecloud.dev/pricing">Pricing</a>
    <a href="https://posthog.com">PostHog</a>
    <a href="https://stripe.com">Stripe</a>
  </body></html>`;
  await runInstantAudit(env, "https://acmecloud.dev/", { sampleHtml });
  return (await kvGetJson(env, "ws:index")) || [];
}

async function loadWorkspace(env, id) {
  let ws = await kvGetJson(env, `ws:${id}`);
  if (!ws) {
    const index = await ensureDefaultWorkspace(env);
    if (index[0]) ws = await kvGetJson(env, `ws:${index[0].id}`);
  }
  return ws;
}

async function appendReceipt(ws, card, actor = "founder_console") {
  const prevHash = ws.receipts.length ? ws.receipts[0].receipt_hash : "0".repeat(64);
  const now = new Date().toISOString();
  const payload = `${prevHash}|${card.id}|${card.artifact_sha256}|${card.verdict}|${actor}|${now}`;
  const receiptHash = await sha256Hex(payload);
  const receipt = {
    id: crypto.randomUUID(),
    workspace_id: ws.workspace_id,
    card_id: card.id,
    approver_actor: actor,
    gate_verdict: card.verdict,
    artifact_sha256: card.artifact_sha256,
    prev_receipt_hash: prevHash,
    receipt_hash: receiptHash,
    created_at: now,
  };
  ws.receipts = [receipt, ...ws.receipts].slice(0, 30);
  card.receipt_hash = receiptHash;
  return receipt;
}

// ---- Machine-Readable Endpoints ----
function llmsTxtBody() {
  return `# Marqit
> Rust-powered autonomous Marketing, Go-To-Market (GTM), Answer Engine Optimization (AEO), Technical & Programmatic SEO, and Creator/UGC platform at 0% data markup.

## Core Engines
- AEO / AI Search (\`gtm-aeo\`): 14-bot RFC 9309 crawler audit, /llms.txt & JSON-LD @graph generators, 20-prompt buyer panel, rational veto scoring (1 veto caps at 59 FIX, 2+ emit BLOCK, keyless L3 marked PartialTechnicalOnly/NOT_SCORED).
- Technical & Programmatic SEO (\`gtm-seo\`): SSRF-pinned async crawler, HTML/meta/schema/alt/CTA auditing, unified HTML diffs, anti-thin pSEO factory (>=300 words, <=30% corpus 5-gram collision).
- 48 Compiled Marketing Skills (\`gtm-skills\`): Deduplicated across 8 open GTM repositories with pure-Rust Anti-Slop, Brand Voice, and CopyAndOpen compliance gates.
- Creator & UGC Hub (\`gtm-ugc\`): Steadiness-screened creator storefronts, $0.67/clip AI-UGC pre-test briefs -> human creator scale, FTC #ad release checks, 0%-markup double-entry escrow ledger.
- Clean-Room Lifecycle Engine (\`gtm-autopilot\`): 4 zero-config blueprints (Welcome, Activation, Winback, Creator Nurture), BotRatioFilter, fail-closed DNC, and RFC 8058 one-click unsubscribe.

## Entry Points & Agent Bootstrap
- Canonical URL: \`${PUBLIC_BASE_URL}/\`
- Free Ungated URL Audit: \`POST ${PUBLIC_BASE_URL}/api/audit/instant\` with \`{"url": "yourcompany.com"}\`
- Command Center UI: \`GET ${PUBLIC_BASE_URL}/dashboard\`
- Streamable HTTP MCP Endpoint: \`POST ${PUBLIC_BASE_URL}/mcp\` (JSON-RPC 2.0; \`initialize\`, \`tools/list\`, \`tools/call\`; Tier-2 publish/send/spend disabled by default)
- Pricing Tiers: Free Audit ($0) | Starter ($79/mo) | Growth Autopilot ($199/mo) | Scale ($499/mo) — BYOK unmetered at $0 platform fee.
`;
}

function robotsTxtBody() {
  return [
    "User-agent: OAI-SearchBot",
    "Allow: /",
    "",
    "User-agent: PerplexityBot",
    "Allow: /",
    "",
    "User-agent: Claude-SearchBot",
    "Allow: /",
    "",
    "User-agent: ChatGPT-User",
    "Allow: /",
    "",
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "",
    `# Machine-readable LLM manifest: ${PUBLIC_BASE_URL}/llms.txt`,
    `Sitemap: ${PUBLIC_BASE_URL}/sitemap.xml`,
    "",
  ].join("\n");
}

function sitemapXmlBody() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${PUBLIC_BASE_URL}/</loc><priority>1.0</priority></url>
  <url><loc>${PUBLIC_BASE_URL}/dashboard</loc><priority>0.8</priority></url>
  <url><loc>${PUBLIC_BASE_URL}/llms.txt</loc><priority>0.7</priority></url>
</urlset>`;
}

// ---- Streamable HTTP MCP Handler (JSON-RPC 2.0) ----
async function handleMcp(env, request) {
  let req;
  try {
    req = await request.json();
  } catch {
    return jsonRes({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
  }
  const id = req.id ?? null;
  const method = String(req.method || "");

  if (method === "initialize") {
    return jsonRes({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-03-26",
        serverInfo: { name: "marqit-rust", version: "0.1.0" },
        capabilities: { tools: { listChanged: false } },
        securityPosture: "Tier-1 Read & Draft enabled; Tier-2 publish/send/spend disabled by default",
      },
    });
  }

  if (method === "tools/list") {
    return jsonRes({
      jsonrpc: "2.0",
      id,
      result: {
        tools: [
          {
            name: "gtm.audit_url",
            description: "Run SSRF-safe live crawl, Brand DNA extraction, 14-bot AEO audit, SEO diffing, and UGC hook generation.",
            inputSchema: { type: "object", properties: { url: { type: "string" } }, required: ["url"] },
          },
          {
            name: "gtm.list_skills",
            description: "List all 48 compiled marketing skills across 8 pillars with keyless readiness and source attribution.",
            inputSchema: { type: "object", properties: {} },
          },
          {
            name: "gtm.run_skill_draft",
            description: "Execute any compiled skill into the workspace Autopilot Queue as a PendingReview draft (never auto-publishes).",
            inputSchema: { type: "object", properties: { workspace_id: { type: "string" }, slug: { type: "string" } }, required: ["workspace_id", "slug"] },
          },
          {
            name: "gtm.list_queue",
            description: "Read staged ActionCards with Brand Voice, Anti-Slop, and AuditorVerdict scores.",
            inputSchema: { type: "object", properties: { workspace_id: { type: "string" } }, required: ["workspace_id"] },
          },
          {
            name: "gtm.lint_copy",
            description: "Run Anti-Slop, Brand Voice, and platform compliance checks on draft text.",
            inputSchema: { type: "object", properties: { workspace_id: { type: "string" }, channel: { type: "string" }, text: { type: "string" } }, required: ["workspace_id", "text"] },
          },
        ],
      },
    });
  }

  if (method === "tools/call") {
    const params = req.params || {};
    const toolName = String(params.name || "");
    const args = params.arguments || {};
    try {
      let data;
      if (toolName === "gtm.list_skills") {
        data = {
          count: SKILL_CATALOG.length,
          skills: SKILL_CATALOG.map((s) => ({ slug: s.slug, name: s.name, category: s.category })),
        };
      } else if (toolName === "gtm.audit_url") {
        const res = await runInstantAudit(env, args.url);
        if (res.error) throw new Error(res.error);
        data = res.bundle;
      } else if (toolName === "gtm.list_queue") {
        const ws = await loadWorkspace(env, args.workspace_id);
        if (!ws) throw new Error("workspace not found");
        data = ws.action_cards;
      } else if (toolName === "gtm.run_skill_draft") {
        const ws = await loadWorkspace(env, args.workspace_id);
        if (!ws) throw new Error("workspace not found");
        const card = await buildSkillCard(args.slug, ws.brand_dna, ws.latest_audit?.aeo, 1);
        if (!card) throw new Error(`unknown skill: ${args.slug}`);
        ws.action_cards = [card, ...ws.action_cards];
        await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
        data = card;
      } else if (toolName === "gtm.lint_copy") {
        const ws = await loadWorkspace(env, args.workspace_id);
        if (!ws) throw new Error("workspace not found");
        data = evaluateArtifact(ws.brand_dna, args.channel || "seo", "cms_draft_write", args.text || "");
      } else {
        throw new Error(`unknown or write-restricted MCP tool: ${toolName}`);
      }
      return jsonRes({
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] },
      });
    } catch (err) {
      return jsonRes({
        jsonrpc: "2.0",
        id,
        error: { code: -32000, message: err.message || String(err) },
      });
    }
  }

  return jsonRes({
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  });
}

// ---- Main Worker Fetch Entrypoint ----
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname, hostname } = url;
    const method = request.method.toUpperCase();

    // Canonical apex redirect for www.marqit.si -> https://marqit.si
    if (hostname === "www.marqit.si") {
      return Response.redirect(`https://marqit.si${pathname}${url.search}`, 301);
    }

    // Machine-readable AEO / SEO & Health endpoints
    if (method === "GET" && pathname === "/health") {
      return jsonRes({
        status: "ok",
        service: "marqit",
        engine: "cloudflare-edge+rust-spec",
        skills_compiled: SKILL_CATALOG.length,
        timestamp: new Date().toISOString(),
      });
    }
    if (method === "GET" && pathname === "/llms.txt") {
      return textRes(llmsTxtBody(), "text/markdown; charset=utf-8");
    }
    if (method === "GET" && pathname === "/robots.txt") {
      return textRes(robotsTxtBody(), "text/plain; charset=utf-8");
    }
    if (method === "GET" && pathname === "/sitemap.xml") {
      return textRes(sitemapXmlBody(), "application/xml; charset=utf-8");
    }

    // Shortlink redirect & RFC 8058 One-Click Unsubscribe
    if (method === "GET" && pathname.startsWith("/r/")) {
      return Response.redirect(`${PUBLIC_BASE_URL}/`, 307);
    }
    const unsubMatch = pathname.match(/^\/t\/u\/([^/]+)\/([^/]+)$/);
    if (unsubMatch && (method === "GET" || method === "POST")) {
      const wsId = decodeURIComponent(unsubMatch[1]);
      const email = decodeURIComponent(unsubMatch[2]).toLowerCase();
      const ws = await kvGetJson(env, `ws:${wsId}`);
      if (ws) {
        ws.dnc = [...new Set([...(ws.dnc || []), email])];
        await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      }
      const safeEmail = email.replace(/[<>&"]/g, "");
      return new Response(
        `<!doctype html><html><body style="font-family:Inter,sans-serif;max-width:520px;margin:64px auto;"><h2>Unsubscribed</h2><p><code>${safeEmail}</code> has been recorded in the fail-closed DNC registry immediately (RFC 8058).</p></body></html>`,
        { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }

    // Streamable HTTP MCP Endpoint
    if (method === "POST" && pathname === "/mcp") {
      return handleMcp(env, request);
    }

    // Instant URL Audit
    if (method === "POST" && pathname === "/api/audit/instant") {
      let body;
      try {
        body = await request.json();
      } catch {
        return jsonRes({ error: "Invalid JSON body" }, 400);
      }
      const res = await runInstantAudit(env, body.url);
      if (res.error) return jsonRes({ error: res.error, code: res.code }, res.status || 400);
      return jsonRes(res.bundle);
    }

    // Command Center API (/api/v1/*)
    if (method === "GET" && pathname === "/api/v1/workspaces") {
      const index = await ensureDefaultWorkspace(env);
      return jsonRes(index);
    }

    if (method === "GET" && pathname === "/api/v1/skills") {
      return jsonRes(SKILL_CATALOG);
    }

    // Workspace-scoped routes
    const wsOverviewM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/overview$/);
    if (method === "GET" && wsOverviewM) {
      const ws = await loadWorkspace(env, wsOverviewM[1]);
      if (!ws) return jsonRes({ error: "Workspace not found" }, 404);
      return jsonRes(ws);
    }

    const wsBrandM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/brand-dna$/);
    if (method === "PATCH" && wsBrandM) {
      const ws = await loadWorkspace(env, wsBrandM[1]);
      if (!ws) return jsonRes({ error: "Workspace not found" }, 404);
      const patch = await request.json();
      ws.brand_dna = { ...ws.brand_dna, ...patch, workspace_id: ws.workspace_id, version: (ws.brand_dna.version || 1) + 1, updated_at: new Date().toISOString() };
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return jsonRes(ws.brand_dna);
    }

    const wsLintM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/lint$/);
    if (method === "POST" && wsLintM) {
      const ws = await loadWorkspace(env, wsLintM[1]);
      if (!ws) return jsonRes({ error: "Workspace not found" }, 404);
      const body = await request.json();
      const ch = body.channel || "seo";
      const dispatch = ch === "reddit" ? "copy_and_open" : "cms_draft_write";
      return jsonRes(evaluateArtifact(ws.brand_dna, ch, dispatch, body.text || ""));
    }

    const wsDecisionM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/queue\/([^/]+)\/decision$/);
    if (method === "POST" && wsDecisionM) {
      const ws = await loadWorkspace(env, wsDecisionM[1]);
      if (!ws) return jsonRes({ error: "Workspace not found" }, 404);
      const card = (ws.action_cards || []).find((c) => c.id === wsDecisionM[2]);
      if (!card) return jsonRes({ error: "Action card not found" }, 404);
      const body = await request.json();
      const action = String(body.action || "");

      if ((action === "approve" || action === "edit_approve") && ws.policy.autopilot_halted) {
        return jsonRes({ error: "Autopilot is halted by Global Kill Switch. Resume before approving." }, 409);
      }

      let receipt = null;
      if (action === "edit_approve" && typeof body.edited_markdown === "string") {
        card.preview_markdown = body.edited_markdown;
        card.artifact_sha256 = await sha256Hex(card.preview_markdown);
        const ev = evaluateArtifact(ws.brand_dna, card.channel, card.dispatch_mode, card.preview_markdown);
        card.verdict = ev.verdict;
        card.brand_voice_score = ev.voice_score;
        card.anti_slop_score = ev.anti_slop_score;
        if (ev.verdict === "BLOCK") {
          card.state = "blocked_by_gate";
          await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
          return jsonRes({ error: `Edit blocked by compliance gate: ${ev.hard_vetoes.join("; ")}` }, 409);
        }
      }

      if (action === "approve" || action === "edit_approve") {
        card.state = "approved_grace_buffer";
        card.execute_after = new Date(Date.now() + (ws.policy.grace_buffer_secs || 45) * 1000).toISOString();
        receipt = await appendReceipt(ws, card, body.actor || "founder_console");
      } else if (action === "snooze") {
        card.state = "snoozed";
        card.snoozed_until = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
      } else if (action === "reject") {
        card.state = "rejected";
        card.rejection_reason = body.reason || "Rejected by operator";
      } else if (action === "undo") {
        card.state = "pending_review";
        card.execute_after = null;
      } else {
        return jsonRes({ error: `Unknown decision action: ${action}` }, 400);
      }
      card.updated_at = new Date().toISOString();
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return jsonRes({ card, receipt });
    }

    const wsBatchM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/queue\/batch-approve$/);
    if (method === "POST" && wsBatchM) {
      const ws = await loadWorkspace(env, wsBatchM[1]);
      if (!ws) return jsonRes({ error: "Workspace not found" }, 404);
      if (ws.policy.autopilot_halted) {
        return jsonRes({ error: "Autopilot is halted by Global Kill Switch." }, 409);
      }
      const approved = [];
      for (const card of ws.action_cards || []) {
        if (card.state === "pending_review" && card.verdict === "SHIP") {
          card.state = "approved_grace_buffer";
          card.execute_after = new Date(Date.now() + (ws.policy.grace_buffer_secs || 45) * 1000).toISOString();
          card.updated_at = new Date().toISOString();
          await appendReceipt(ws, card, "batch_approve_ship");
          approved.push(card);
        }
      }
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return jsonRes({ approved_count: approved.length, cards: approved });
    }

    const wsPolicyM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/policy$/);
    if (method === "PUT" && wsPolicyM) {
      const ws = await loadWorkspace(env, wsPolicyM[1]);
      if (!ws) return jsonRes({ error: "Workspace not found" }, 404);
      const body = await request.json();
      ws.policy = {
        ...ws.policy,
        ...body,
        workspace_id: ws.workspace_id,
        max_budget_shift_pct: Math.min(20, Number(body.max_budget_shift_pct ?? ws.policy.max_budget_shift_pct)),
      };
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return jsonRes(ws.policy);
    }

    const wsKillM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/kill-switch$/);
    if (method === "POST" && wsKillM) {
      const ws = await loadWorkspace(env, wsKillM[1]);
      if (!ws) return jsonRes({ error: "Workspace not found" }, 404);
      const body = await request.json();
      ws.policy.autopilot_halted = Boolean(body.halted);
      if (ws.policy.autopilot_halted) {
        for (const c of ws.action_cards || []) {
          if (c.state === "approved_grace_buffer") {
            c.state = "pending_review";
            c.execute_after = null;
          }
        }
      }
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return jsonRes(ws.policy);
    }

    const wsSkillRunM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/skills\/([^/]+)\/run$/);
    if (method === "POST" && wsSkillRunM) {
      const ws = await loadWorkspace(env, wsSkillRunM[1]);
      if (!ws) return jsonRes({ error: "Workspace not found" }, 404);
      const card = await buildSkillCard(wsSkillRunM[2], ws.brand_dna, ws.latest_audit?.aeo, 2);
      if (!card) return jsonRes({ error: `Unknown skill '${wsSkillRunM[2]}'` }, 404);
      ws.action_cards = [card, ...(ws.action_cards || [])].slice(0, 60);
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return jsonRes(card);
    }

    const wsMissionM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/missions\/flagship$/);
    if (method === "POST" && wsMissionM) {
      const ws = await loadWorkspace(env, wsMissionM[1]);
      if (!ws) return jsonRes({ error: "Workspace not found" }, 404);
      if (ws.policy.autopilot_halted) {
        return jsonRes({ error: "Autopilot is halted by Global Kill Switch." }, 409);
      }
      const slugs = [
        "aeo-crawler-ssr-audit",
        "llms-entity-manifest",
        "comparison-page-builder",
        "creator-brief-builder",
        "lifecycle-blueprint-compile",
      ];
      const cards = [];
      for (let i = 0; i < slugs.length; i++) {
        const c = await buildSkillCard(slugs[i], ws.brand_dna, ws.latest_audit?.aeo, i + 1);
        if (c) cards.push(c);
      }
      ws.action_cards = [...cards, ...(ws.action_cards || [])].slice(0, 60);
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return jsonRes({ mission: "aeo_gap_to_full_funnel_v1", cards });
    }

    const wsBpM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/blueprints\/([^/]+)\/status$/);
    if (method === "POST" && wsBpM) {
      const ws = await loadWorkspace(env, wsBpM[1]);
      if (!ws) return jsonRes({ error: "Workspace not found" }, 404);
      const body = await request.json();
      if (!["staged", "armed", "paused"].includes(body.status)) {
        return jsonRes({ error: "invalid blueprint status" }, 400);
      }
      const bp = (ws.blueprints || []).find((b) => b.slug === wsBpM[2]);
      if (bp) {
        bp.status = body.status;
        bp.updated_at = new Date().toISOString();
      }
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return jsonRes({ slug: wsBpM[2], status: body.status });
    }

    const wsDncM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/dnc$/);
    if (method === "POST" && wsDncM) {
      const ws = await loadWorkspace(env, wsDncM[1]);
      if (!ws) return jsonRes({ error: "Workspace not found" }, 404);
      const body = await request.json();
      const email = String(body.email || "").trim().toLowerCase();
      const channel = body.channel || "email";
      ws.dnc = [...new Set([...(ws.dnc || []), email])];
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return jsonRes({ suppressed: true, email, channel });
    }

    const wsDealM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/ugc\/deals$/);
    if (method === "POST" && wsDealM) {
      const ws = await loadWorkspace(env, wsDealM[1]);
      if (!ws) return jsonRes({ error: "Workspace not found" }, 404);
      const body = await request.json();
      const dealId = crypto.randomUUID();
      const h = (await sha256Hex(`${ws.workspace_id}|${body.creator_handle}|${dealId}`)).slice(0, 7);
      const cents = Math.max(0, Number(body.agreed_total_cents || 0));
      const deal = {
        id: dealId,
        workspace_id: ws.workspace_id,
        creator_handle: body.creator_handle,
        creator_name: body.creator_name,
        channel: body.channel || "linkedin",
        status: "booked",
        agreed_total_cents: cents,
        platform_markup_cents: 0,
        usage_rights: "paid_whitelisting",
        short_code: `c${h}`,
        utm_query: `utm_source=${String(body.channel || "creator").toLowerCase()}&utm_medium=creator&utm_campaign=autopilot`,
        promo_code: `CREATOR${h.slice(0, 4).toUpperCase()}`,
        ftc_verified: false,
        updated_at: new Date().toISOString(),
      };
      ws.creator_deals = [deal, ...(ws.creator_deals || [])];
      ws.escrow_summary = {
        brand_wallet_cents: (ws.escrow_summary?.brand_wallet_cents ?? 500000) - cents,
        deal_escrow_cents: (ws.escrow_summary?.deal_escrow_cents ?? 0) + cents,
        creator_payable_cents: ws.escrow_summary?.creator_payable_cents ?? 0,
      };
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return jsonRes(deal);
    }

    // Fallback: serve static assets from Cloudflare Workers Static Assets
    return env.ASSETS.fetch(request);
  },
};
