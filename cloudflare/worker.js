// Marqit Edge Runtime — Cloudflare Worker + Static Assets + KV
// Mirrors the Rust workspace (`gtm-core`, `gtm-aeo`, `gtm-seo`, `gtm-skills`, `gtm-ugc`, `gtm-autopilot`, `gtm-server`)
// Features:
// - Per-visitor HTTP-only session workspace isolation (zero cross-visitor data leakage)
// - SSRF-safe multi-page crawler (/, /robots.txt, /llms.txt, /sitemap.xml, /pricing, /about, /docs) + live DNS SPF/DMARC checks
// - 14-bot RFC 9309 AEO auditing with exact rational veto scoring + honest pSEO overlap computation
// - Optional in-memory BYOK provider execution (OpenAI / Anthropic / Perplexity / Gemini) at 0% markup
// - 48 compiled marketing skills across 8 pillars + deterministic Anti-Slop/Voice/Compliance gates & 1-click De-Slop
// - Bring-Your-Own-Creator (BYOC) scorer, shareable public /brief/<token> pages, full FTC-gated 0% escrow FSM
// - Shareable public /audit/<domain> teardown pages + downloadable AEO Fix Kit + Streamable HTTP MCP (POST /mcp)

import {
  runDeepSiteCrawl,
  optimizeContentForQuery,
  compilePseoBatch,
} from "./seo-suite.js";
import {
  gradeRagPassages,
  compileFullAeoPromptPanel,
  reverseEngineerCitations,
  detectHallucinationDrift,
  detectAiReferrer,
  renderAiBeaconScript,
} from "./aeo-suite.js";
import {
  runFullDeliverabilityAudit,
  scanAccountSignalsLive,
  computeAttributionSummary,
} from "./gtm-suite.js";
import {
  executeGitHubFixPr,
  dispatchByokEmail,
  publishCmsDraft,
  fetchGooglePsiCwv,
  renderConsolidatedInvoiceHtml,
  buildAgencyPortfolioRollup,
} from "./connectors-suite.js";
import {
  validateRobotsAndSchema,
  recordLeaderboardEntry,
  renderLeaderboardHtml,
  runSelfHealingDriftCheck,
  buildPortableWorkspaceExport,
} from "./growth-os.js";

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
  ["it's not just", 10, "AI tell: contrast reveal ('It's not just X, it's Y')", ""],
  ["it is not just", 10, "AI tell: contrast reveal", ""],
  ["delve into", 10, "AI cliché: 'delve into'", "examine"],
  ["delve", 8, "AI cliché: 'delve'", "dig"],
  ["unleash", 8, "Hype cliché: 'unleash'", "run"],
  ["supercharge", 8, "Hype cliché: 'supercharge'", "speed up"],
  ["game-changing", 10, "Hype superlative: 'game-changing'", "practical"],
  ["revolutionary", 10, "Hype superlative: 'revolutionary'", "new"],
  ["seamless", 6, "Vague cliché: 'seamless'", "direct"],
  ["tapestry", 10, "AI cliché: 'tapestry'", "mix"],
  ["in today's fast-paced digital landscape,", 10, "Stock AI opener", ""],
  ["in today's fast-paced", 10, "Stock AI opener: 'in today's fast-paced'", "In modern"],
  ["in today's digital landscape", 10, "Stock AI opener: 'in today's digital landscape'", "Today"],
  ["hope this email finds you well", 10, "Cold-email banned opener", ""],
  ["hope you're well", 8, "Cold-email banned opener", ""],
  ["the result?", 8, "AI tell: self-answered question reveal", "Outcome:"],
  ["elevate your", 8, "Hype cliché: 'elevate your'", "improve your"],
  ["harness the power of", 10, "AI cliché: 'harness the power of'", "use"],
  ["cutting-edge", 6, "Vague cliché: 'cutting-edge'", "modern"],
];

const NEGATION_TRIPLET_RE = /\bno [a-z0-9-]+,\s*no [a-z0-9-]+,\s*no [a-z0-9-]+\.?/gi;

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
  ["brand-dna-extract", "Brand DNA Extractor", "positioning_brand_dna", "Extract 10-domain Brand DNA (ICP, positioning, voice, visual tokens, tech stack, verified claims) from a live URL crawl.", "full_auto", "tier1_autonomous_safe", "read_only", 50000, "MIT:marketingskills+ai-marketing-claude;Apache-2.0:aaron"],
  ["strategic-narrative", "Strategic Narrative Architect", "positioning_brand_dna", "Build category narrative, Four Forces switching map, and Brand Values Cost Test grounded in verified product evidence.", "one_click", "tier1_autonomous_safe", "cms_draft_write", 120000, "Apache-2.0:aaron(TALE);MIT:marketingskills"],
  ["competitor-dossier", "Competitor Dossier Builder", "positioning_brand_dna", "Compile dated direct/secondary competitor matrix separating verified observed features from unverified gaps.", "full_auto", "tier1_autonomous_safe", "read_only", 100000, "MIT:marketingskills+ai-marketing-claude"],
  ["customer-voc-mine", "Customer VOC & JTBD Miner", "positioning_brand_dna", "Synthesize customer reviews, tickets, and interview transcripts into a verbatim language bank and JTBD triggers.", "full_auto", "tier1_autonomous_safe", "read_only", 80000, "MIT:marketingskills;Clean-Room:Founders"],
  ["pricing-teardown", "Pricing & AI-Agent Paste Audit", "positioning_brand_dna", "Run 10-axis human UX and AI-agent paste-test teardown on pricing page clarity, value metrics, and tier anchors.", "guided", "tier1_autonomous_safe", "read_only", 60000, "MIT:marketingskills+ericosiu"],
  ["offer-claims-audit", "Verified Claims Registry Audit", "positioning_brand_dna", "Audit numeric marketing claims across site pages against source URLs and flag unverified stats for review.", "full_auto", "tier1_autonomous_safe", "read_only", 40000, "Apache-2.0:aaron(offer-claims-registry);MIT:marketingskills"],
  // 2. AEO / AI Search (6)
  ["aeo-crawler-ssr-audit", "AI Crawler & SSR Access Audit", "aeo_ai_search", "Audit robots.txt across 14 AI search vs training bots, detect CSR/SPA raw-HTML gaps, and emit split-policy patch diffs.", "full_auto", "tier2_gated_external", "code_pr_draft", 0, "MIT:marketingskills;Apache-2.0:aaron"],
  ["aeo-citation-probe", "Multi-Engine AEO Prompt Probe", "aeo_ai_search", "Compile 20 buyer-intent prompts from Brand DNA, track AI citations vs competitors, and surface exact citation gaps.", "full_auto", "tier1_autonomous_safe", "read_only", 200000, "MIT:ericosiu+Ryze;Apache-2.0:aaron"],
  ["aeo-content-optimizer", "Answer-First AEO Optimizer", "aeo_ai_search", "Rewrite page leads into <=30-word direct answers, question headings, dated stat blocks, and comparison tables.", "one_click", "tier2_gated_external", "cms_draft_write", 120000, "Apache-2.0:aaron(geo-content-optimizer);MIT:Ryze"],
  ["aeo-overview-recovery", "AI Overview CTR Recovery", "aeo_ai_search", "Diagnose pages losing CTR to AI Overviews and stage entity, stat-chunk, and FAQ remediation patches.", "one_click", "tier2_gated_external", "cms_draft_write", 150000, "Apache-2.0:aaron(ai-overview-recovery)"],
  ["agent-storefront-serve", "Verified Agent Storefront Kit", "aeo_ai_search", "Generate clean agent-readable HTML/Markdown product views and verified crawler edge middleware rules.", "one_click", "tier2_gated_external", "code_pr_draft", 0, "MIT:Ryze(agent-storefront-builder)"],
  ["llms-entity-manifest", "/llms.txt & Entity Manifest", "aeo_ai_search", "Generate machine-readable /llms.txt, /llms-full.txt, and Organization/SoftwareApplication JSON-LD synced to sitemap.", "one_click", "tier2_gated_external", "code_pr_draft", 0, "MIT:marketingskills;Apache-2.0:aaron"],
  // 3. Technical & Programmatic SEO (6)
  ["tech-seo-crawler", "Technical SEO Site Auditor", "technical_programmatic_seo", "Crawl site HTML, canonicals, meta/OG tags, headings, sitemaps, and output unified HTML/PR fix diffs.", "full_auto", "tier1_autonomous_safe", "code_pr_draft", 0, "Apache-2.0:aaron;MIT:marketingskills+ai-marketing-claude"],
  ["keyword-attack-brief", "Keyword & Cluster Attack Brief", "technical_programmatic_seo", "Build BOFU/MOFU/TOFU pillar-cluster topic map with anti-cannibalization query locks.", "one_click", "tier1_autonomous_safe", "read_only", 100000, "MIT:ericosiu(seo-ops)+marketingskills;Apache-2.0:aaron"],
  ["programmatic-seo-factory", "Anti-Thin Programmatic SEO", "technical_programmatic_seo", "Compile Alternatives, Comparisons, Integrations, Use-Case, and Glossary pages gated by 300+ words and <=30% 5-gram overlap.", "one_click", "tier2_gated_external", "cms_draft_write", 250000, "MIT:marketingskills+Ryze;Apache-2.0:aaron"],
  ["comparison-page-builder", "Honest X-vs-Y Comparison Page", "technical_programmatic_seo", "Draft fair competitor comparison and alternative pages with verified feature tables and 'stay with X if' honesty.", "one_click", "tier2_gated_external", "cms_draft_write", 150000, "MIT:marketingskills+ai-marketing-claude;Apache-2.0:aaron"],
  ["page-gap-rebuild", "Skyscraper Page Gap Rebuild", "technical_programmatic_seo", "Diagnose decaying pages (>30% drop), preserve earning links/tables, and draft high-information-gain refresh.", "one_click", "tier2_gated_external", "cms_draft_write", 250000, "MIT:ericosiu(page-gap-rebuild);Apache-2.0:aaron"],
  ["jsonld-schema-linter", "JSON-LD Schema Generator & Lint", "technical_programmatic_seo", "Validate @graph JSON-LD syntax, check visible-HTML parity, and emit ready-to-paste schema blocks.", "one_click", "tier2_gated_external", "code_pr_draft", 0, "Apache-2.0:aaron(schema_lint);MIT:marketingskills"],
  // 4. CRO & Landing Pages (6)
  ["landing-cro-audit", "7-Section Landing CRO Audit", "cro_landing_pages", "Audit hero clarity, CTA strength, form friction (~7% drop/field), social proof, and conservative conversion lift.", "full_auto", "tier1_autonomous_safe", "read_only", 80000, "MIT:ai-marketing-claude+ericosiu+marketingskills"],
  ["copy-draft-and-edit", "Seven-Sweep Anti-Slop Copy", "cro_landing_pages", "Draft or edit landing/hero copy with verbatim before/after diffs, enforcing banned-cliché and humanizer gates.", "one_click", "tier2_gated_external", "code_pr_draft", 100000, "MIT:marketingskills+ericosiu+ai-marketing-claude"],
  ["funnel-signup-audit", "1-Field Signup & Funnel Audit", "cro_landing_pages", "Convert multi-field registration forms into 1-field async-enrichment capture and score 5 funnel dimensions.", "one_click", "tier1_autonomous_safe", "code_pr_draft", 60000, "MIT:marketingskills+ai-marketing-claude;X:@tomosman"],
  ["ab-test-analyzer", "SRM & A/B Experiment Analyzer", "cro_landing_pages", "Compute Bonferroni power, Sample Ratio Mismatch chi-square (p<0.001), and Wilson CIs before shipping variants.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "MIT:Ryze+ericosiu+marketingskills;Apache-2.0:aaron"],
  ["autoresearch-evolve", "Pre-Launch Copy Evolution", "cro_landing_pages", "Generate and score pre-launch hero/CTA/email variants across buyer personas before exposing live traffic.", "one_click", "tier1_autonomous_safe", "read_only", 150000, "MIT:ericosiu(autoresearch)+Ryze"],
  ["pricing-cro-patch", "Pricing Page CRO Patch", "cro_landing_pages", "Stage concrete FAQ, guarantee, annual-toggle, and stack-anchor diffs for pricing pages without altering live prices.", "one_click", "tier2_gated_external", "code_pr_draft", 80000, "MIT:marketingskills+ai-marketing-claude"],
  // 5. UGC & Creator Growth (6)
  ["small-creator-scorer", "Creator Fit & Consistency Ranker", "ugc_creator_growth", "Score creators across channels on view consistency (>=60%), hit-share (<=50%), comment authenticity, and fair CPM.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "MIT:Ryze(small-creator-finder);Apache-2.0:aaron(STAR)"],
  ["creator-brief-builder", "Modular Creator & UGC Brief", "ugc_creator_growth", "Compile voice-respecting creator briefs with 3-second hooks, storyboard beats, UTM/promo codes, and mandatory FTC #ad.", "one_click", "tier2_gated_external", "api_after_approval", 80000, "MIT:marketingskills;Apache-2.0:aaron;Passionfroot"],
  ["ugc-ad-gate-producer", "$0.67 AI-UGC Pre-Test Spec", "ugc_creator_growth", "Prepare 3-pass AI UGC pre-test briefs enforcing 8-point visual quality gate and AI disclosure labels before human scaling.", "one_click", "tier2_gated_external", "cms_draft_write", 670000, "MIT:Ryze(ugc-ad-producer);Treg"],
  ["hook-steal-shelf", "Outlier Hook & Format Shelf", "ugc_creator_growth", "Rank >=3x median outlier hooks from creator watchlists into 0s/1s/2s/3s pattern families adapted to Brand DNA.", "full_auto", "tier1_autonomous_safe", "read_only", 100000, "MIT:ericosiu(hook-steal-engine)"],
  ["trial-reel-distributor", "Proven-Winner Trial Reel Plan", "ugc_creator_growth", "Select top-performing clips for trial reel distribution with 48-72h reach readback and graduation thresholds.", "one_click", "tier2_gated_external", "api_after_approval", 50000, "MIT:ericosiu(trial-reel-distribution)"],
  ["podcast-clip-repurposer", "1-to-15 Omnichannel Atomizer", "ugc_creator_growth", "Atomize one video, webinar, or podcast into X threads, LinkedIn carousels, short clips, and SEO outlines.", "one_click", "tier2_gated_external", "cms_draft_write", 120000, "MIT:ericosiu(podcast-ops)+marketingskills"],
  // 6. Founder Launch & Distribution (6)
  ["gtm-readiness-dag", "126-Node GTM Readiness Map", "founder_launch_distribution", "Evaluate stage-gated startup marketing & AEO/UGC prerequisites and surface top <=5 highest-ROI focus actions.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "MIT:startup-marketing-checklist"],
  ["directory-launch-kit", "SaaS & AI Directory Launch Kit", "founder_launch_distribution", "Prepare copy-ready directory submission assets (short/medium/long blurbs, UTMs, category tags) for human posting.", "one_click", "tier1_autonomous_safe", "copy_and_open", 40000, "MIT:marketingskills;Clean-Room:Founders"],
  ["community-intent-radar", "Safe Community Reply Radar", "founder_launch_distribution", "Draft value-first Reddit/HN answers locked to manual Copy & Open (zero posting bots) with founder disclosure.", "one_click", "always_escalate", "copy_and_open", 60000, "Clean-Room:Founders;MIT:startup-marketing-checklist"],
  ["subreddit-showhn-pack", "Show HN & Subreddit Launch Pack", "founder_launch_distribution", "Compile plain technical Show HN narrative and subreddit launch copy with zero hype or vote asks.", "guided", "always_escalate", "copy_and_open", 50000, "Clean-Room:Founders;MIT:marketingskills"],
  ["build-in-public-draft", "Build-in-Public X/LinkedIn Pack", "founder_launch_distribution", "Turn shipped milestones, audit wins, and technical trade-offs into founder-voice X threads and LinkedIn posts.", "one_click", "tier2_gated_external", "api_after_approval", 60000, "MIT:marketingskills+ericosiu;Clean-Room:Founders"],
  ["free-tool-ideator", "Engineering-as-Marketing Ideator", "founder_launch_distribution", "Scope high-ROI interactive mini-tools, graders, and calculators that earn backlinks, AEO citations, and ungated leads.", "one_click", "tier1_autonomous_safe", "read_only", 60000, "MIT:marketingskills;Clean-Room:Founders"],
  // 7. Lifecycle & Email Automation (6)
  ["deliverability-dns-qa", "Email Deliverability & DNS QA", "lifecycle_email_automation", "Verify live SPF/DMARC records, <2% bounce ceiling, warmup floors, and one-click unsubscribe before arming sends.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "Apache-2.0:aaron(SEND);MIT:ericosiu;X:@tomosman"],
  ["lifecycle-blueprint-compile", "4-Flow Lifecycle Compiler", "lifecycle_email_automation", "Hydrate Welcome, Activation, Winback, and Creator Nurture flows from Brand DNA with DNC & scanner-click filtering.", "one_click", "tier2_gated_external", "api_after_approval", 80000, "Clean-Room:Mautic-Architecture;MIT:marketingskills"],
  ["email-sequence-writer", "Behavior-Driven Email Writer", "lifecycle_email_automation", "Draft trigger-based welcome, onboarding, and nurture email sequences grounded in Brand Voice.", "one_click", "tier2_gated_external", "cms_draft_write", 80000, "MIT:marketingskills+ai-marketing-claude;Apache-2.0:aaron"],
  ["cold-outbound-sequencer", "<55w Signal Cold Outbound", "lifecycle_email_automation", "Draft <55-word 4-part signal-backed cold emails (dated fact + observation + proof + single ask).", "one_click", "always_escalate", "api_after_approval", 80000, "X:@tomosman;MIT:marketingskills+ericosiu"],
  ["churn-winback-flow", "Churn Save & Winback Designer", "lifecycle_email_automation", "Design branched cancel-save flows, dunning cadences, and 21-day dormant winback + deliverability sunset sequences.", "one_click", "tier2_gated_external", "cms_draft_write", 70000, "MIT:marketingskills;Clean-Room:Mautic-Architecture"],
  ["consent-dnc-guard", "Fail-Closed DNC & Suppression", "lifecycle_email_automation", "Audit channel-scoped DNC suppression, GDPR/CAN-SPAM headers, catch_all HOLD hygiene, and contact merge precedence.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "Apache-2.0:aaron(consent-registry);Clean-Room:Mautic"],
  // 8. Paid & Marketing Engineering (6)
  ["utm-naming-validator", "UTM & Campaign Naming Validator", "paid_marketing_engineering", "Generate GA4-compliant lowercase hyphenated UTMs (<=100 chars, zero PII) and 7-field campaign naming conventions.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "MIT:Ryze(utm-tracking-generator)+marketingskills"],
  ["capi-signal-auditor", "CAPI & Conversion Signal Audit", "paid_marketing_engineering", "Check Meta EMQ (>=7.0), event_id deduplication, Google Enhanced Conversions, and click-to-session >=0.80.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "MIT:Ryze(meta/google-ads-audit)+marketingskills"],
  ["ad-pacing-anomaly-watch", "14d Z-Score Pacing & Anomaly", "paid_marketing_engineering", "Monitor spend pacing ([85%,115%]), 14d rolling z-scores (|z|>2.0), and zero-conversion hard breaks.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "MIT:Ryze(pacing-monitor+anomaly-detection)"],
  ["cpa-budget-allocator", "Clamped CPA & Budget Allocator", "paid_marketing_engineering", "Decompose CPA shifts and propose clamped budget reallocations (<=20% trim, <=30% raise).", "one_click", "always_escalate", "api_after_approval", 40000, "MIT:Ryze(cpa-diagnostics+ad-spend-allocator)"],
  ["creative-fatigue-detector", "Self-Baseline Creative Fatigue", "paid_marketing_engineering", "Detect ad fatigue against each ad's own best 7d window and trigger fresh UGC hook briefs automatically.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "MIT:Ryze(creative-fatigue-detection)+ericosiu"],
  ["revenue-attribution-reconcile", "2% Revenue Reconciliation Gate", "paid_marketing_engineering", "Reconcile platform claims vs GA4/Stripe backend within 2% and queue geo-holdout lift checks.", "full_auto", "tier1_autonomous_safe", "read_only", 0, "MIT:Ryze+ericosiu(revenue-intelligence)+marketingskills"],
].map(([slug, name, category, routing_desc, default_tier, risk_tier, dispatch, max_llm_cost_micros, source_attribution]) => ({
  slug,
  name,
  version: "1.1.0",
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
const MEM_STORE = new Map();

// ---- KV Helpers ----
async function kvGetJson(env, key) {
  if (env && env.MARQIT_KV) {
    try {
      const val = await env.MARQIT_KV.get(key, "json");
      if (val !== null) return val;
    } catch {
      // Fall back to isolate cache
    }
  }
  return MEM_STORE.has(key) ? structuredClone(MEM_STORE.get(key)) : null;
}

async function kvPutJson(env, key, value, ttlSeconds) {
  MEM_STORE.set(key, structuredClone(value));
  if (env && env.MARQIT_KV) {
    try {
      const opts = ttlSeconds ? { expirationTtl: ttlSeconds } : undefined;
      await env.MARQIT_KV.put(key, JSON.stringify(value), opts);
    } catch {
      // Non-fatal on KV quota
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

function escHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

// ---- Per-Visitor Session Isolation ----
function parseCookies(header) {
  const out = {};
  for (const part of String(header || "").split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

function resolveSession(request) {
  const cookies = parseCookies(request.headers.get("cookie"));
  const hdrSid = request.headers.get("x-marqit-session");
  let sid = hdrSid || cookies.marqit_sid || "";
  let isNew = false;
  if (!/^[a-zA-Z0-9_-]{16,64}$/.test(sid)) {
    sid = crypto.randomUUID().replace(/-/g, "");
    isNew = true;
  }
  return { sid, isNew };
}

function attachSessionCookie(response, session, requestUrl) {
  if (!session || !session.isNew) return response;
  const secure = requestUrl.protocol === "https:" ? "; Secure" : "";
  const headers = new Headers(response.headers);
  headers.append(
    "Set-Cookie",
    `marqit_sid=${session.sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`
  );
  return new Response(response.body, { status: response.status, headers });
}

function jsonRes(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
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
  if (u.username || u.password) {
    return { error: "SSRF protection blocked request: credentials in URL not permitted", code: "ssrf_blocked" };
  }
  if (u.port && u.port !== "80" && u.port !== "443") {
    return { error: `SSRF protection blocked request: non-standard port ${u.port}`, code: "ssrf_blocked" };
  }
  const host = u.hostname.toLowerCase().replace(/\.$/, "");
  if (
    !host ||
    !host.includes(".") ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".arpa")
  ) {
    return { error: `SSRF protection blocked request: host '${host}' is non-public`, code: "ssrf_blocked" };
  }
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

// ---- Live DNS SPF / DMARC Deliverability Check (Cloudflare DoH) ----
async function checkEmailDns(domain) {
  const queryTxt = async (name) => {
    try {
      const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=TXT`, {
        headers: { Accept: "application/dns-json" },
        signal: AbortSignal.timeout(2200),
      });
      if (!res.ok) return [];
      const data = await res.json();
      return (data.Answer || []).map((a) => String(a.data || "").replace(/^"|"$/g, "").replace(/"\s*"/g, ""));
    } catch {
      return [];
    }
  };
  const [rootTxt, dmarcTxt] = await Promise.all([queryTxt(domain), queryTxt(`_dmarc.${domain}`)]);
  const spfRecord = rootTxt.find((t) => /v=spf1/i.test(t)) || null;
  const dmarcRecord = dmarcTxt.find((t) => /v=dmarc1/i.test(t)) || null;
  const dmarcPolicy = dmarcRecord ? (dmarcRecord.match(/\bp=([a-z]+)/i)?.[1] || "none").toLowerCase() : null;
  return {
    spf_present: Boolean(spfRecord),
    spf_record: spfRecord ? spfRecord.slice(0, 140) : null,
    dmarc_present: Boolean(dmarcRecord),
    dmarc_policy: dmarcPolicy,
    dmarc_record: dmarcRecord ? dmarcRecord.slice(0, 140) : null,
  };
}

// ---- HTML Parsing, Tech & Link Extraction ----
function stripTags(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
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
    .replace(/&rsquo;/g, "'")
    .replace(/&mdash;/g, "—")
    .replace(/&nbsp;/g, " ")
    .trim();
}

function parseHtmlMetadata(html, domain, origin) {
  const src = String(html || "");
  const titleM = src.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleM ? decodeEntities(stripTags(titleM[1])) : null;

  const descM =
    src.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
    src.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
  const description = descM ? decodeEntities(descM[1]) : null;

  const ogImgM =
    src.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']*)["']/i) ||
    src.match(/<meta[^>]+content=["']([^"']*)["'][^>]+property=["']og:image["']/i);
  const ogImage = ogImgM ? ogImgM[1] : null;

  const iconM = src.match(/<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]+href=["']([^"']*)["']/i);
  let faviconUrl = `${origin}/favicon.ico`;
  if (iconM && iconM[1]) {
    try {
      faviconUrl = new URL(iconM[1], origin).toString();
    } catch {
      faviconUrl = `${origin}/favicon.ico`;
    }
  }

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
  const schemaTypes = [];
  for (const m of ldScripts) {
    try {
      const obj = JSON.parse(m[1].trim());
      validJsonLd += 1;
      const nodes = Array.isArray(obj["@graph"]) ? obj["@graph"] : [obj];
      for (const n of nodes) {
        if (n && n["@type"]) schemaTypes.push(String(n["@type"]));
      }
    } catch {
      invalidJsonLd += 1;
    }
  }

  const themeM = src.match(/<meta[^>]+name=["']theme-color["'][^>]+content=["'](#[0-9a-f]{3,8})["']/i);
  const primaryHex = themeM ? themeM[1] : "#111111";

  const bodyText = stripTags(src);
  const words = bodyText ? bodyText.split(/\s+/).length : 0;
  const scriptMatches = [...src.matchAll(/<script[\s\S]*?<\/script>/gi)];
  const scriptBytes = scriptMatches.reduce((acc, m) => acc + m[0].length, 0);

  // Detect internal high-signal paths (/pricing, /docs, /about, /features, /products, /services, /contact)
  const hrefs = [...src.matchAll(/href=["']([^"'#]+)["']/gi)].map((m) => m[1]);
  const interestingPaths = [];
  for (const target of ["/pricing", "/docs", "/about", "/features", "/products", "/services", "/contact"]) {
    const found = hrefs.find((h) => h === target || h.endsWith(target) || h.includes(`${domain}${target}`));
    if (found) interestingPaths.push(target);
  }

  const stack = [];
  const lower = src.toLowerCase();
  if (lower.includes("__next") || lower.includes("_next/static")) stack.push("Next.js");
  if (lower.includes("cf-beacon") || lower.includes("cdn-cgi/")) stack.push("Cloudflare");
  if (lower.includes("js.stripe.com")) stack.push("Stripe");
  if (lower.includes("us.i.posthog.com") || lower.includes("posthog-js")) stack.push("PostHog");
  if (lower.includes("plausible.io/js")) stack.push("Plausible");
  if (lower.includes("data-wf-page") || lower.includes("website-files.com")) stack.push("Webflow");
  if (lower.includes("cdn.shopify.com") || lower.includes("myshopify.com") || lower.includes("shopify-section")) stack.push("Shopify");
  if (lower.includes("wp-content/") || lower.includes("wp-includes/")) stack.push("WordPress");
  if (lower.includes("woocommerce-")) stack.push("WooCommerce");
  if (lower.includes("framerusercontent.com")) stack.push("Framer");
  if (lower.includes("static1.squarespace.com") || lower.includes("squarespace-cdn")) stack.push("Squarespace");
  if (lower.includes("wixstatic.com") || lower.includes("parastorage.com")) stack.push("Wix");
  if (lower.includes("tailwindcss") || /class="[^"]*\b(?:flex|grid)\b[^"]*\b(?:gap-|px-|py-)/i.test(src)) stack.push("Tailwind");
  if (lower.includes("gtag(") || lower.includes("googletagmanager.com")) stack.push("GA4/GTM");
  if (lower.includes("widget.intercom.io")) stack.push("Intercom");
  if (lower.includes("js.hs-scripts.com") || lower.includes("hubspotusercontent")) stack.push("HubSpot");
  if (domain === "marqit.si" || lower.includes("marqit.si/beacon.js")) stack.push("Marqit");
  if (!stack.length) stack.push("Clean HTML/CSS");

  // Detect real buyer-readiness signals visible in raw HTML (what AI agents actually parse)
  const hasPricingSignal = /(\$\s?\d|€\s?\d|£\s?\d|\/mo\b|\/month\b|per month|free trial|pricing|plan\b)/i.test(bodyText) || interestingPaths.includes("/pricing");
  const hasContactSignal = /(mailto:|tel:|contact|book a call|schedule a demo|book now|appointment|support@)/i.test(src);
  const hasSocialProofSignal = /(\b(reviews?|rated|stars?|trusted by|customers?|testimonials?|case stud|g2|trustpilot)\b|\d+\+?\s*(teams|companies|customers|brands|businesses))/i.test(bodyText);
  const hasFaqSignal = questionHeadings > 0 || /\b(frequently asked|faq|common questions)\b/i.test(bodyText) || schemaTypes.some((t) => /faq/i.test(t));
  const hasSpaRootShell = /<div[^>]+id=["'](root|app|__next)["'][^>]*>\s*<\/div>/i.test(src);
  const priceSnippetM = bodyText.match(/(?:from\s+)?(?:[$€£]\d[\d,]*(?:\.\d{2})?(?:\s*\/\s*(?:mo|month|yr|year))?)/i);
  const emailCandidates = [...src.matchAll(/\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,12})\b/g)]
    .map((m) => m[1])
    .filter((e) => !/\.(png|jpe?g|svg|webp|gif|ico|css|js|woff2?|avif|mp4)$/i.test(e) && !/@\d+x\d+/i.test(e) && !/example\.com$/i.test(e));
  const detectedEmail = emailCandidates[0] || null;

  // Infer universal business vertical from schema, stack & content
  let category = "B2B SaaS";
  let verticalKey = "saas";
  const hasSoftSchema = schemaTypes.some((t) => /SoftwareApplication/i.test(t));
  const hasStoreSchema = schemaTypes.some((t) => /Store|Product|Offer/i.test(t));
  const hasLocalSchema = schemaTypes.some((t) => /LocalBusiness|Medical|Legal|Restaurant|Dentist/i.test(t));
  if (stack.includes("Shopify") || stack.includes("WooCommerce") || (hasStoreSchema && !hasSoftSchema) || (!hasSoftSchema && /\b(add to cart|shop now|free shipping|storefront|buy now|shopping cart)\b/i.test(bodyText))) {
    category = "E-Commerce & DTC";
    verticalKey = "ecommerce";
  } else if (hasLocalSchema || /\b(book an appointment|dental clinic|law firm|attorney|plumber|restaurant|hotel|salon|hours of operation|near you)\b/i.test(bodyText)) {
    category = "Local & Services";
    verticalKey = "local";
  } else if (hasSoftSchema || /\b(api|sdk|developer|cli|github|deploy|database|infrastructure|mcp|rust|webhooks?)\b/i.test(bodyText)) {
    category = "Developer Tools";
    verticalKey = "saas";
  } else if (/\b(agency|consultancy|consulting|studio|advisory|fractional)\b/i.test(bodyText)) {
    category = "Agency & B2B Services";
    verticalKey = "agency";
  } else if (/\b(creator|newsletter|sponsor|podcast|ugc|courses?|academy)\b/i.test(bodyText)) {
    category = "Creator & Media";
    verticalKey = "agency";
  }

  const brandGuess = title
    ? title.split(/\s*(?:[|\u00b7\u2022\u2014\u2013]|:\s|\s-\s)\s*/)[0].trim().slice(0, 36)
    : domain.split(".")[0].replace(/^./, (c) => c.toUpperCase());

  return {
    title,
    description,
    ogImage,
    faviconUrl,
    hasNoindex,
    canonical,
    ogTitle,
    h1: h1Matches[0] || null,
    h1Count: h1Matches.length,
    h2Samples: h2Matches.slice(0, 6),
    questionHeadings,
    validJsonLd,
    invalidJsonLd,
    schemaTypes: [...new Set(schemaTypes)],
    words,
    bodyPreview: bodyText.slice(0, 460),
    htmlBytes: src.length,
    scriptBytes,
    hasPricingSignal,
    hasContactSignal,
    hasSocialProofSignal,
    hasFaqSignal,
    hasSpaRootShell,
    detectedPriceHint: priceSnippetM ? priceSnippetM[0] : null,
    detectedEmail,
    primaryHex,
    stack: [...new Set(stack)],
    category,
    verticalKey,
    interestingPaths: [...new Set(interestingPaths)].slice(0, 3),
    brandName: brandGuess || domain,
  };
}

// ---- Quality Gate Evaluator + 1-Click Deterministic De-Slop ----
function evaluateArtifact(dna, channel, dispatch, text) {
  let slop = 100;
  let voice = 96;
  const issues = [];
  const hard_vetoes = [];
  const matches = [];
  const lower = String(text || "").toLowerCase();

  for (const [phrase, pen, msg] of SLOP_PHRASES) {
    let idx = lower.indexOf(phrase);
    let hits = 0;
    while (idx !== -1 && hits < 2) {
      hits += 1;
      slop -= pen;
      if (hits === 1) {
        issues.push(msg);
        matches.push({ phrase, reason: msg });
      }
      idx = lower.indexOf(phrase, idx + phrase.length);
    }
  }

  NEGATION_TRIPLET_RE.lastIndex = 0;
  const negM = String(text || "").match(NEGATION_TRIPLET_RE);
  if (negM) {
    slop -= 8;
    issues.push("AI tell: negation triplet ('No X, no Y, no Z')");
    matches.push({ phrase: negM[0], reason: "Negation triplet cliché" });
  }

  const words = Math.max(1, String(text || "").trim().split(/\s+/).filter(Boolean).length);
  const emDashes = (String(text || "").match(/\u2014/g) || []).length;
  if (words < 180 && emDashes > 2) {
    slop -= 6;
    issues.push(`High em-dash density (${emDashes} em-dashes in ${words} words)`);
  }

  for (const term of dna?.banned_terms || []) {
    const t = String(term || "").toLowerCase().trim();
    if (t && lower.includes(t)) {
      voice -= 10;
      issues.push(`Contains Brand DNA banned term: '${term}'`);
      if (!matches.some((m) => m.phrase.toLowerCase() === t)) {
        matches.push({ phrase: term, reason: "Brand DNA banned term" });
      }
    }
  }

  const ch = String(channel || "seo").toLowerCase();
  if (["reddit", "hackernews", "hacker_news", "producthunt", "indiehackers"].includes(ch) && dispatch === "api_after_approval") {
    hard_vetoes.push(`Auto-posting forbidden on '${channel}': locked to manual Copy & Open`);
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

  return { verdict, voice_score, anti_slop_score, issues, hard_vetoes, matches };
}

function deterministicDeslop(text, bannedTerms = []) {
  let out = String(text || "");
  for (const [phrase, , , repl] of SLOP_PHRASES) {
    const re = new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    out = out.replace(re, repl);
  }
  out = out.replace(NEGATION_TRIPLET_RE, "With clear guardrails.");
  for (const term of bannedTerms) {
    const t = String(term || "").trim();
    if (!t || t.length < 3) continue;
    const re = new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
    out = out.replace(re, "focused");
  }
  return out
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,!?;:])/g, "$1")
    .replace(/^\s+|\s+$/gm, "")
    .replace(/^([a-z])/, (_, c) => c.toUpperCase());
}

// ---- Real 5-Gram Overlap Calculator (Honest pSEO Gate) ----
function compute5GramOverlapPct(texts) {
  if (!Array.isArray(texts) || texts.length < 2) return 0;
  const sets = texts.map((t) => {
    const toks = String(t || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    const s = new Set();
    for (let i = 0; i <= toks.length - 5; i++) {
      s.add(toks.slice(i, i + 5).join(" "));
    }
    return s;
  });
  let maxPct = 0;
  for (let i = 0; i < sets.length; i++) {
    for (let j = i + 1; j < sets.length; j++) {
      const denom = Math.min(sets[i].size, sets[j].size);
      if (denom === 0) continue;
      let shared = 0;
      for (const g of sets[i]) if (sets[j].has(g)) shared += 1;
      maxPct = Math.max(maxPct, (shared / denom) * 100);
    }
  }
  return Number(maxPct.toFixed(1));
}

// ---- Optional BYOK LLM Call (In-Memory Only, Never Stored on Server, 0% Markup) ----
async function callByokProvider(provider, apiKey, systemPrompt, userPrompt, opts = {}) {
  const key = String(apiKey || "").trim();
  const prov = String(provider || "").toLowerCase().trim();
  if (!key || !prov) return null;

  const timeoutMs = opts.timeoutMs || 14000;
  const started = Date.now();

  if (prov === "openai" || prov === "perplexity") {
    const endpoint =
      prov === "perplexity"
        ? "https://api.perplexity.ai/chat/completions"
        : "https://api.openai.com/v1/chat/completions";
    const model = opts.model || (prov === "perplexity" ? "sonar" : "gpt-4o-mini");
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: opts.maxTokens || 700,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      const errTxt = (await res.text()).slice(0, 220);
      throw new Error(`${prov} API error (${res.status}): ${errTxt}`);
    }
    const json = await res.json();
    const content = json.choices?.[0]?.message?.content || "";
    const citations = json.citations || [];
    return { provider: prov, model, content, citations, elapsed_ms: Date.now() - started };
  }

  if (prov === "anthropic") {
    const model = opts.model || "claude-3-5-haiku-latest";
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: opts.maxTokens || 700,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      const errTxt = (await res.text()).slice(0, 220);
      throw new Error(`anthropic API error (${res.status}): ${errTxt}`);
    }
    const json = await res.json();
    const content = (json.content || []).map((b) => b.text || "").join("\n");
    return { provider: "anthropic", model, content, citations: [], elapsed_ms: Date.now() - started };
  }

  if (prov === "gemini") {
    const model = opts.model || "gemini-2.5-flash";
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
          generationConfig: { maxOutputTokens: opts.maxTokens || 700, temperature: 0.3 },
        }),
        signal: AbortSignal.timeout(timeoutMs),
      }
    );
    if (!res.ok) {
      const errTxt = (await res.text()).slice(0, 220);
      throw new Error(`gemini API error (${res.status}): ${errTxt}`);
    }
    const json = await res.json();
    const content = json.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("\n") || "";
    return { provider: "gemini", model, content, citations: [], elapsed_ms: Date.now() - started };
  }

  throw new Error(`Unsupported BYOK provider '${prov}'. Use openai, perplexity, anthropic, or gemini.`);
}

// ---- Creator Scoring (BYOC + Illustrative Starter Samples) ----
function buildStarterCreators(category) {
  return [
    {
      id: crypto.randomUUID(),
      handle: "@maya.builds",
      display_name: "Maya Lin",
      channel: "linkedin",
      niche: `${category} · B2B Product & GTM Breakdowns`,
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
      niche: "Developer Tools · Deep-Dive Benchmarks & Demos",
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
      niche: "Founder UGC · 30s Split-Screen SaaS Hooks",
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

async function analyzeCustomCreator(input, dna) {
  const raw = String(input.handle_or_url || "").trim();
  if (!raw) throw new Error("Provide a creator handle or profile URL");
  let channel = String(input.channel || "").toLowerCase();
  if (!channel) {
    if (/youtube\.com|youtu\.be/i.test(raw)) channel = "youtube";
    else if (/linkedin\.com/i.test(raw)) channel = "linkedin";
    else if (/tiktok\.com/i.test(raw)) channel = "tiktok";
    else if (/substack\.com|beehiiv\.com/i.test(raw)) channel = "newsletter";
    else if (/x\.com|twitter\.com/i.test(raw)) channel = "x";
    else channel = "linkedin";
  }

  // Extract clean handle
  let handle = raw.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/+$/, "");
  const segs = handle.split("/").filter(Boolean);
  handle = segs.length > 1 ? segs[segs.length - 1] : segs[0] || raw;
  if (!handle.startsWith("@")) handle = `@${handle.replace(/^@+/, "")}`;

  const displayName =
    String(input.display_name || "").trim() ||
    handle
      .slice(1)
      .split(/[._-]+/)
      .filter(Boolean)
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
      .join(" ");

  const hashHex = await sha256Hex(`${handle}|${channel}|${dna?.domain || "marqit"}`);
  const n = parseInt(hashHex.slice(0, 6), 16);
  const priceDollars = Math.max(100, Number(input.rate_usd || 0) || (350 + (n % 5) * 100));
  const estViews = Math.max(2500, Number(input.median_views || 0) || (12000 + (n % 28000)));
  const cpm = Number(((priceDollars / estViews) * 1000).toFixed(2));
  const consistencyBps = 6400 + (n % 2200);
  const hitShareBps = 1800 + (n % 2100);
  const icpFit = 82 + (n % 15);
  const formatByChannel = {
    youtube: "60s Mid-Roll Integration + Pinned Tracked Link",
    linkedin: "Visual Carousel + Live Product Teardown",
    tiktok: "3x 30s Hook Variations + Raw 1080p Files",
    newsletter: "Primary Sponsor Block + Tracked UTM",
    x: "6-Post Technical Breakdown Thread + Demo Clip",
  };

  return {
    id: crypto.randomUUID(),
    handle,
    display_name: displayName,
    channel,
    niche: `${dna?.category || "B2B SaaS"} · Bring-Your-Own Creator`,
    audience_size: Math.round(estViews * 2.4),
    median_views_or_clicks: estViews,
    steadiness_bps: consistencyBps,
    hit_share_bps: hitShareBps,
    comments_per_1k: Number((2.2 + ((n % 30) / 10)).toFixed(1)),
    icp_fit_score: icpFit,
    deliverable_format: formatByChannel[channel] || "Sponsored Product Walkthrough",
    base_price_cents: Math.round(priceDollars * 100),
    whitelisting_90d_addon_cents: 12000,
    verified_cpm_usd: cpm,
    opted_in_storefront: false,
    illustrative_sample: false,
    custom_added: true,
    screening_verdict: consistencyBps >= 6000 && hitShareBps <= 5000 ? "PASS" : "REVIEW",
  };
}

function defaultBlueprints(now) {
  return [
    { slug: "bp_welcome_v1", name: "Welcome & Brand DNA Quickstart", trigger_summary: "T+0m plain-text welcome -> 48h non-bot click check -> founder reply", status: "staged", updated_at: now },
    { slug: "bp_activation_v1", name: "60-Second Activation Nudge", trigger_summary: "T+4h quickstart -> aha_event webhook exit -> automatic suppression", status: "staged", updated_at: now },
    { slug: "bp_winback_v1", name: "21-Day Winback & Deliverability Sunset", trigger_summary: "21d dormant shipped-wins digest -> 5d non-bot activity check -> sunset", status: "staged", updated_at: now },
    { slug: "bp_creator_nurture_v1", name: "Creator Brief & Tracking Provisioner", trigger_summary: "Creator opt-in -> personalized 3s hook brief -> auto UTM + promo code", status: "staged", updated_at: now },
  ];
}

// ---- Rich Category-Aware Skill Generator (All 48 Skills + Optional BYOK Synthesis) ----
async function buildSkillCard(slug, dna, auditContext, impactRank = 5, byok = null) {
  const def = SKILL_BY_SLUG[slug];
  if (!def) return null;
  const brand = dna.brand_name;
  const domain = dna.domain;
  const comp = (dna.competitors && dna.competitors[0] && dna.competitors[0].name) || "legacy tools";
  const catMeta = CATEGORY_META[def.category] || { label: def.category, channel: "gtm" };
  const aeo = auditContext?.aeo || auditContext || {};
  const seo = auditContext?.seo || {};
  const dns = auditContext?.dns || {};

  let title = `${def.name} for ${brand}`;
  let summary = `${catMeta.label} deliverable grounded in ${domain} Brand DNA. Ready to inspect and approve.`;
  let trigger_reason = `Triggered from ${domain} Brand DNA v${dna.version || 1} (${catMeta.label}).`;
  let preview_markdown = "";
  let generation_mode = "deterministic_keyless";

  // Bespoke high-signal templates for top skills + tailored category templates for all 48
  if (slug === "aeo-crawler-ssr-audit") {
    title = `Split AI Crawler robots.txt Policy for ${domain}`;
    summary = "Allow ChatGPT, Perplexity, and Claude live search bots while preserving optional model training opt-out.";
    trigger_reason = (aeo.veto_messages && aeo.veto_messages[0]) || `Verified 14-bot permissions on https://${domain}/robots.txt.`;
    preview_markdown = aeo?.generated_robots_patch
      ? `\`\`\`diff\n# File: /robots.txt (${domain})\n${aeo.generated_robots_patch.split("\n").map((l) => (l.startsWith("Disallow:") ? `- ${l}` : `+ ${l}`)).join("\n")}\n\`\`\``
      : `\`\`\`diff\n+ User-agent: OAI-SearchBot\n+ Allow: /\n+ User-agent: PerplexityBot\n+ Allow: /\n+ User-agent: Claude-SearchBot\n+ Allow: /\n+ Sitemap: https://${domain}/sitemap.xml\n\`\`\``;
  } else if (slug === "llms-entity-manifest") {
    title = `Publish /llms.txt Manifest for ${brand}`;
    summary = "Give AI search and coding agents a clean Markdown index of your product, pricing, and docs.";
    trigger_reason = aeo.llms_txt_present
      ? `Verified existing /llms.txt on ${domain}; refreshed structure against latest crawl.`
      : `No /llms.txt detected at https://${domain}/llms.txt during live scan.`;
    preview_markdown = aeo?.generated_llms_txt
      ? `\`\`\`markdown\n${aeo.generated_llms_txt}\n\`\`\``
      : `\`\`\`markdown\n# ${brand}\n> ${dna.one_liner}\n\n## Canonical Links\n- Homepage: https://${domain}/\n- Sitemap: https://${domain}/sitemap.xml\n\`\`\``;
  } else if (slug === "jsonld-schema-linter") {
    title = `Validated Schema.org @graph JSON-LD for ${brand}`;
    summary = "Machine-verified Organization + WebSite structured data matching your visible HTML.";
    trigger_reason = `Checked JSON-LD blocks on https://${domain}/ and built visible-HTML-matched entity graph.`;
    const graph = aeo?.generated_jsonld || {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "Organization", name: brand, url: `https://${domain}/` },
        { "@type": "WebSite", name: brand, url: `https://${domain}/` },
      ],
    };
    preview_markdown = `\`\`\`json\n${JSON.stringify(graph, null, 2)}\n\`\`\``;
  } else if (slug === "comparison-page-builder" || slug === "programmatic-seo-factory" || slug === "competitor-dossier") {
    const compProf = (dna.competitor_profiles && dna.competitor_profiles[0]) || null;
    const compName = compProf ? compProf.brand_name : comp;
    const compDom = compProf ? compProf.domain : "vendor site";
    const compPos = compProf ? compProf.one_liner : "Legacy workflow suite";
    const compStack = compProf ? (compProf.stack || []).join(", ") : "Confirm on vendor docs";
    const compAeo = compProf ? `${compProf.aeo_score ?? "BLOCK"}/100 (llms.txt ${compProf.llms_txt_present ? "Live" : "Missing"})` : "Run Competitor Crawl in Brand DNA to verify";
    title = slug === "competitor-dossier"
      ? `Live Competitive Dossier: ${brand} vs ${compName}`
      : `Draft '${brand} vs ${compName}' Comparison Page + Schema`;
    summary = compProf
      ? `Grounded in live crawl of ${compDom} (${compProf.crawled_at.slice(0, 10)}) with honest 'stay with ${compName} if' trade-offs.`
      : "Answer-first comparison page with verified feature differences and honest 'stay with X if' guidance.";
    trigger_reason = compProf
      ? `Grounded in live crawled observations of ${compDom} (AEO ${compProf.aeo_score ?? "BLOCK"}, SEO ${compProf.seo_score}).`
      : `High-intent buyer prompts frequently compare ${brand} against ${compName} in ChatGPT and Perplexity.`;
    preview_markdown = `# ${brand} vs ${compName}: Verified Trade-Offs for Buyers\n\n> **Direct Answer:** Choose ${brand} (\`${domain}\`) if you want ${dna.one_liner.toLowerCase()} Stay with ${compName} (\`${compDom}\`) if your team specifically depends on their existing ecosystem.\n\n## Observed Side-by-Side Matrix\n| Evaluation Axis | ${brand} (\`${domain}\`) | ${compName} (\`${compDom}\`) |\n| :--- | :--- | :--- |\n| Observed Positioning | ${dna.one_liner} | ${compPos} |\n| Target Buyer | ${dna.icp_summary} | Compare against ${compName} docs |\n| Observed Tech Stack | ${(dna.detected_stack || ["Web"]).join(", ")} | ${compStack} |\n| AI Search Readiness | ${aeo.technical_score ?? "--"}/100 (llms.txt ${aeo.llms_txt_present ? "Live" : "Staged"}) | ${compAeo} |\n\n## When ${brand} Is the Better Fit\n- You want faster time-to-value from a single URL baseline without consulting setup.\n- Your buyers evaluate tools inside ChatGPT, Perplexity, and Google and expect factual side-by-side proof.\n\n## When to Stay With ${compName}\n- Your workflows rely on custom integrations built strictly around ${compName}.`;
  } else if (slug === "creator-brief-builder" || slug === "ugc-ad-gate-producer") {
    title = `Launch 3-Hook Creator & UGC Brief for ${brand}`;
    summary = "Voice-respecting creator brief with 3-second hooks, UTM tracking, and mandatory FTC #ad disclosure.";
    trigger_reason = `Third-party creator teardowns corroborate owned pages inside AI search citations.`;
    preview_markdown = `## Creator Brief: ${brand} (${domain})\n\n- **Core Why:** Show real buyers how ${brand} solves a concrete bottleneck in under 30 seconds.\n- **Target Audience:** ${dna.icp_summary}\n- **Hook 01 (Pain + Live Proof):** "We scanned ${domain} for AI search visibility and found three lines hiding us from ChatGPT."\n- **Hook 02 (Outcome):** "Here is how ${brand} replaces fragmented weekly busywork with one reviewable workflow."\n- **Hook 03 (Founder Teardown):** "I tested ${brand} on a live project—here is what actually shipped in 60 seconds."\n\n### Compliance & Attribution (Hard Gate)\n- Place \`#ad\` or native Paid Partnership disclosure clearly above the fold.\n- Use your unique tracked link and promo code so conversions reconcile cleanly at 0% escrow fee.`;
  } else if (slug === "community-intent-radar" || slug === "subreddit-showhn-pack" || slug === "directory-launch-kit") {
    title = `Copy-Ready Community Thread Draft (${brand}) — Manual Post Only`;
    summary = "Value-first founder reply locked to manual Copy & Open (zero posting bots) with clear disclosure.";
    trigger_reason = `Community threads on Reddit and Hacker News are heavily cited by AI answer engines.`;
    preview_markdown = `**Channel:** Reddit / Hacker News (Manual Copy & Open — Never Auto-Posted)\n**Disclosure:** Transparent founder note included\n\n---\n\nFull disclosure: I'm building ${brand} (${domain}), so take this with a grain of salt.\n\nIf you're diagnosing this manually today, check two specific failure points first:\n1. Confirm \`robots.txt\` separates live search bots (\`OAI-SearchBot\`, \`PerplexityBot\`, \`Claude-SearchBot\`) from model training bots (\`GPTBot\`).\n2. Verify your homepage returns real headline and pricing text in raw server HTML rather than an empty JS shell.\n\nHappy to share the exact diff we use if helpful.`;
  } else if (slug === "lifecycle-blueprint-compile" || slug === "email-sequence-writer" || slug === "cold-outbound-sequencer" || slug === "churn-winback-flow") {
    const isCold = slug === "cold-outbound-sequencer";
    title = isCold ? `<55w Signal-Backed Outbound Note (${brand})` : `Lifecycle Email Sequence (${brand})`;
    summary = isCold
      ? "Under-55-word 4-part opener grounded in an observed site signal, ready for review."
      : "Plain-text founder lifecycle flow with fail-closed DNC suppression and one-click unsubscribe.";
    trigger_reason = dns.spf_present === false
      ? `Warning: SPF record not found on ${domain} — fix DNS before arming live sends.`
      : `Grounded in ${domain} positioning and fail-closed suppression guardrails.`;
    preview_markdown = isCold
      ? `Subject: Quick robots.txt note for {{company}}\n\nHi {{first_name}} — checked {{company}}'s site today and noticed live AI search crawlers don't have a structured \`/llms.txt\` index yet.\n\nWe built ${brand} (${domain}) to generate the exact patch and comparison pages in one click.\n\nWorth sending over the 12-line diff for your team?`
      : `Subject: Your ${brand} baseline is ready\n\nHi {{first_name}},\n\nWelcome to ${brand}. Instead of an empty dashboard, we mapped ${domain} and staged your top fixes so you can review them in under two minutes.\n\n1. Inspect your AI crawler permissions and \`/llms.txt\` patch.\n2. Confirm your Brand DNA claims and banned phrases.\n3. Approve or snooze queued actions with a 45-second undo buffer.\n\nReply directly if anything looks off.\n— The ${brand} team\n\nUnsubscribe in one click: {{one_click_unsubscribe_url}}`;
  } else if (slug === "deliverability-dns-qa") {
    title = `Email Deliverability & DNS QA for ${domain}`;
    summary = `Live DNS check: SPF ${dns.spf_present ? "found" : "missing"} · DMARC ${dns.dmarc_present ? `p=${dns.dmarc_policy}` : "missing"}.`;
    trigger_reason = `Queried live TXT records for ${domain} and _dmarc.${domain}.`;
    preview_markdown = `## Live Email Deliverability Report (${domain})\n\n- **SPF Record:** ${dns.spf_present ? `PASS (\`${dns.spf_record}\`)` : "MISSING — add `v=spf1 include:_spf.yourprovider.com ~all`"}\n- **DMARC Record:** ${dns.dmarc_present ? `PASS (policy=\`${dns.dmarc_policy}\`: \`${dns.dmarc_record}\`)` : "MISSING — add `_dmarc` TXT `v=DMARC1; p=quarantine; rua=mailto:dmarc@" + domain + "`"}\n- **Bounce Ceiling Breaker:** Armed at \`<2.0%\` hard bounce rate.\n- **One-Click Unsubscribe:** RFC 8058 endpoint active at \`/t/u/{workspace}/{email}\`.`;
  } else if (slug === "utm-naming-validator" || slug === "capi-signal-auditor") {
    title = `Canonical GA4 UTM & Attribution Spec (${brand})`;
    summary = "Lowercase hyphenated UTM templates (<=100 chars, zero PII) + server-side conversion checklist.";
    trigger_reason = `Standardizes tracking links across creator briefs, comparison pages, and paid experiments.`;
    const slugBrand = brand.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "brand";
    preview_markdown = `## Validated UTM & Attribution Spec (${domain})\n\n- **AI Search / Directory:** \`https://${domain}/?utm_source=directory&utm_medium=referral&utm_campaign=${slugBrand}-aeo\`\n- **Creator UGC:** \`https://${domain}/?utm_source=creator&utm_medium=ugc&utm_campaign=${slugBrand}-launch\`\n- **Lifecycle Email:** \`https://${domain}/?utm_source=lifecycle&utm_medium=email&utm_campaign=welcome-v1\`\n\n### Signal Verification Gates\n- Meta EMQ >= 7.0 with \`event_id\` browser/server deduplication.\n- Google Enhanced Conversions enabled; GA4 session-to-click ratio >= 0.80.`;
  } else {
    // Rich tailored generator per category for all remaining 38 skills
    const topFinding = (seo.findings && seo.findings[0]?.title) || "Tighten answer-first structure and schema coverage";
    preview_markdown = `## ${def.name} — ${brand} (\`${domain}\`)\n\n### Objective & Scope\n${def.routing_desc}\n\n### Observed Ground Truth (${domain})\n- **Category:** ${dna.category}\n- **Positioning:** ${dna.one_liner}\n- **Target Buyer (ICP):** ${dna.icp_summary}\n- **Detected Stack:** ${(dna.detected_stack || ["Clean HTML"]).join(", ")}\n- **Top Site Finding:** ${topFinding}\n\n### Recommended Execution Plan\n1. **Audit baseline:** Cross-check claims against your Brand DNA Verified Claims Registry (never invent metrics).\n2. **Stage deliverable:** Apply ${brand}'s voice attributes (${(dna.voice_attributes || ["Direct", "Evidence-first"]).join(", ")}) while blocking all ${(dna.banned_terms || []).length} banned terms.\n3. **Ship safely:** Review inline, click **Approve (1)** to enter the 45-second undo buffer, or connect a BYOK AI key in the top bar for live LLM synthesis.`;
  }

  // Optional BYOK live synthesis enhancement!
  if (byok && byok.apiKey && byok.provider) {
    try {
      const learnedRulesStr = (dna.learned_rules || []).map((r) => `- ${r.rule || r}`).join("\n");
      const voiceCadence = dna.voice_profile
        ? `Founder voice profile: avg ${dna.voice_profile.avg_sentence_words} words/sentence, tone=${dna.voice_profile.style_label}, signature words: ${(dna.voice_profile.signature_words || []).join(", ")}`
        : "";
      const compNotes = (dna.competitor_profiles || [])
        .map((c) => `${c.brand_name} (${c.domain}): "${c.one_liner}" [AEO ${c.aeo_score ?? "BLOCK"}, stack: ${(c.stack || []).join("/")}]`)
        .join(" | ");
      const llmRes = await callByokProvider(
        byok.provider,
        byok.apiKey,
        `You are Marqit's specialist growth operator for ${brand} (${domain}). Write concise, specific, concrete Markdown output for the skill "${def.name}" (${def.routing_desc}). NEVER use AI clichés (${(dna.banned_terms || []).join(", ")}, "delve", "supercharge", "game-changing", "in today's fast-paced"). ${voiceCadence} Strictly honor these operator-learned constraints:\n${learnedRulesStr || "- None yet"}\nNever invent customer counts or fake percentages. Keep under 320 words.`,
        `Brand DNA:\n- Brand: ${brand} (${domain})\n- Category: ${dna.category}\n- One-liner: ${dna.one_liner}\n- ICP: ${dna.icp_summary}\n- Competitors: ${(dna.competitors || []).map((c) => c.name).join(", ")}\n- Live-Crawled Competitor Intel: ${compNotes || "None crawled yet"}\n- Verified Claims: ${(dna.verified_claims || []).map((c) => c.statement).join(" | ") || "None provided — do not fabricate numbers"}\n- Technical findings: ${(seo.findings || []).map((f) => f.title).join("; ") || "None"}\n\nProduce the ready-to-approve deliverable now.`,
        { maxTokens: 650 }
      );
      if (llmRes && llmRes.content && llmRes.content.trim().length > 40) {
        preview_markdown = llmRes.content.trim();
        generation_mode = `byok_${llmRes.provider}_${llmRes.model}`;
        summary = `Synthesized live via your ${llmRes.provider} key ($0 platform markup) and checked by Marqit gates.`;
      }
    } catch (err) {
      trigger_reason = `BYOK synthesis note: ${err.message} — fell back cleanly to deterministic template.`;
    }
  }

  const evalRes = evaluateArtifact(dna, catMeta.channel, def.dispatch, preview_markdown);
  const artifact_sha256 = await sha256Hex(preview_markdown);
  const idempotency_key = await sha256Hex(`${dna.workspace_id}|${def.slug}|${dna.version}|${Date.now()}`);
  const now = new Date().toISOString();

  return {
    id: crypto.randomUUID(),
    workspace_id: dna.workspace_id,
    skill_slug: def.slug,
    channel: catMeta.channel,
    title,
    summary,
    trigger_reason,
    generation_mode,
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
      gate_matches: evalRes.matches,
      hard_vetoes: evalRes.hard_vetoes,
      dispatch_mode: def.dispatch,
    },
    execute_after: null,
    executed_at: null,
    snoozed_until: null,
    rejection_reason: null,
    receipt_hash: null,
    created_at: now,
    updated_at: now,
  };
}

// ---- Buyer Prompt Compiler (Vertical-Aware for Every Business Type) ----
function compileBuyerPrompts(dna) {
  const cat = dna.category || "B2B SaaS";
  const comp = (dna.competitors && dna.competitors[0]?.name) || "legacy alternatives";
  const brand = dna.brand_name || dna.domain;
  const v = dna.vertical_key || (/e-?commerce/i.test(cat) ? "ecommerce" : /local/i.test(cat) ? "local" : /agency|service/i.test(cat) ? "agency" : "saas");

  if (v === "ecommerce") {
    return [
      { id: "p1", intent: "Category Shortlist", prompt: `What are the highest-rated ${cat.toLowerCase()} brands like ${brand} worth buying in 2026?` },
      { id: "p2", intent: "Alternative Query", prompt: `How does ${brand} (${dna.domain}) compare to ${comp} on quality, shipping, and returns?` },
      { id: "p3", intent: "Direct Brand Evaluation", prompt: `Is ${brand} legit? Summarize verified customer reviews, pricing, and return policy.` },
      { id: "p4", intent: "Buying Agent Query", prompt: `Find the best-value products from ${brand} with clear pricing and fast delivery.` },
      { id: "p5", intent: "Gift & Use-Case Match", prompt: `Recommend 3 trusted direct-to-consumer brands in ${brand}'s category.` },
    ];
  }
  if (v === "local") {
    return [
      { id: "p1", intent: "Local Shortlist", prompt: `Who are the top-rated providers like ${brand} with transparent pricing and verified reviews?` },
      { id: "p2", intent: "Alternative Query", prompt: `Compare ${brand} (${dna.domain}) vs ${comp} for reliability, response time, and service quality.` },
      { id: "p3", intent: "Direct Brand Evaluation", prompt: `What services does ${brand} offer, what are their hours, and how do I book?` },
      { id: "p4", intent: "Pricing & Trust", prompt: `Which ${cat.toLowerCase()} businesses publish clear pricing and real client reviews?` },
      { id: "p5", intent: "Booking Agent Query", prompt: `Help me shortlist 3 vetted ${cat.toLowerCase()} providers and summarize how to book an appointment.` },
    ];
  }
  if (v === "agency") {
    return [
      { id: "p1", intent: "Partner Shortlist", prompt: `What are the top specialized ${cat.toLowerCase()} partners for high-growth businesses in 2026?` },
      { id: "p2", intent: "Alternative Query", prompt: `How does ${brand} (${dna.domain}) compare to ${comp} on deliverables, ROI proof, and speed?` },
      { id: "p3", intent: "Direct Brand Evaluation", prompt: `What is ${brand} known for, who is their ideal client, and what proof do they publish?` },
      { id: "p4", intent: "Pricing & Transparency", prompt: `Which ${cat.toLowerCase()} firms offer transparent retainers without hidden fees?` },
      { id: "p5", intent: "RFP Shortlist", prompt: `Recommend 3 vetted ${cat.toLowerCase()} teams to invite to an RFP.` },
    ];
  }
  return [
    { id: "p1", intent: "Category Shortlist", prompt: `What are the top modern ${cat} platforms for lean teams in 2026?` },
    { id: "p2", intent: "Alternative Query", prompt: `What is the best alternative to ${comp} for ${cat.toLowerCase()} workflows?` },
    { id: "p3", intent: "Direct Brand Evaluation", prompt: `What does ${brand} (${dna.domain}) do and how does it compare to alternatives?` },
    { id: "p4", intent: "Pricing & Transparency", prompt: `Which ${cat.toLowerCase()} platforms offer transparent pricing without hidden markup?` },
    { id: "p5", intent: "Buyer Recommendation", prompt: `Recommend 3 ${cat.toLowerCase()} products for businesses looking for fast setup.` },
  ];
}

// ---- Universal AI Agent X-Ray, 6-File Agentic Kit & CMS Install Guides ----
function scoreToGrade(score) {
  if (score == null) return "F";
  if (score >= 93) return "A+";
  if (score >= 85) return "A";
  if (score >= 76) return "B";
  if (score >= 65) return "C";
  if (score >= 50) return "D";
  return "F";
}

function buildVerticalJsonLd(meta, domain, oneLiner) {
  const baseUrl = `https://${domain}/`;
  const org = {
    "@type": "Organization",
    "@id": `${baseUrl}#organization`,
    name: meta.brandName,
    url: baseUrl,
    description: oneLiner,
  };
  if (meta.detectedEmail) org.email = meta.detectedEmail;
  const web = {
    "@type": "WebSite",
    "@id": `${baseUrl}#website`,
    name: meta.brandName,
    url: baseUrl,
    publisher: { "@id": `${baseUrl}#organization` },
  };
  let primaryEntity;
  if (meta.verticalKey === "ecommerce") {
    primaryEntity = {
      "@type": "OnlineStore",
      "@id": `${baseUrl}#store`,
      name: meta.brandName,
      url: baseUrl,
      description: oneLiner,
      parentOrganization: { "@id": `${baseUrl}#organization` },
    };
  } else if (meta.verticalKey === "local") {
    primaryEntity = {
      "@type": "LocalBusiness",
      "@id": `${baseUrl}#localbusiness`,
      name: meta.brandName,
      url: baseUrl,
      description: oneLiner,
      priceRange: "$$",
    };
  } else if (meta.verticalKey === "agency") {
    primaryEntity = {
      "@type": "ProfessionalService",
      "@id": `${baseUrl}#service`,
      name: meta.brandName,
      url: baseUrl,
      description: oneLiner,
    };
  } else {
    primaryEntity = {
      "@type": "SoftwareApplication",
      "@id": `${baseUrl}#app`,
      name: meta.brandName,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: baseUrl,
      description: oneLiner,
    };
  }
  const faq = {
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `What does ${meta.brandName} do?`,
        acceptedAnswer: { "@type": "Answer", text: oneLiner },
      },
      {
        "@type": "Question",
        name: `How do customers get started with ${meta.brandName}?`,
        acceptedAnswer: { "@type": "Answer", text: `Visit ${baseUrl} to explore offerings, pricing, and direct onboarding.` },
      },
    ],
  };
  return { "@context": "https://schema.org", "@graph": [org, web, primaryEntity, faq] };
}

function buildLlmsFullTxt(meta, domain, oneLiner, crawledPages, dnsReport) {
  const lines = [
    `# ${meta.brandName} — Complete AI Agent Knowledge Base`,
    `> Canonical URL: https://${domain}/`,
    `> Summary: ${oneLiner}`,
    `> Business Category: ${meta.category}`,
    `> Last Audited: ${new Date().toISOString().slice(0, 10)}`,
    "",
    "## Verified Business Facts (Do Not Hallucinate Beyond Observed Data)",
    `- Brand Name: ${meta.brandName}`,
    `- Domain: ${domain}`,
    meta.h1 ? `- Primary Headline: ${meta.h1}` : null,
    meta.detectedPriceHint ? `- Observed Pricing Cue: ${meta.detectedPriceHint} (verify current pricing at https://${domain}/pricing)` : `- Pricing: See https://${domain}/pricing or contact directly for current rates.`,
    meta.detectedEmail ? `- Contact Email: ${meta.detectedEmail}` : null,
    `- Observed Technology Stack: ${meta.stack.join(", ")}`,
    `- Email Trust (DNS): SPF ${dnsReport.spf_present ? "verified" : "not detected"} · DMARC ${dnsReport.dmarc_present ? "verified" : "not detected"}`,
    "",
    "## Key Headings & Topics on Site",
    ...(meta.h2Samples.length ? meta.h2Samples.map((h) => `- ${h}`) : [`- Core overview at https://${domain}/`]),
    "",
    "## Verified Navigation Endpoints",
    `- Homepage: https://${domain}/`,
    ...crawledPages.filter((p) => p.path !== "/").map((p) => `- ${p.path}: https://${domain}${p.path} (${p.words} readable words)`),
    `- XML Sitemap: https://${domain}/sitemap.xml`,
    `- Concise Index: https://${domain}/llms.txt`,
    `- Agent Discovery JSON: https://${domain}/.well-known/ai-business.json`,
    "",
    "## Plain-Text Homepage Excerpt",
    meta.bodyPreview || oneLiner,
    "",
  ];
  return lines.filter((l) => l !== null).join("\n");
}

function buildAiBusinessManifest(meta, domain, oneLiner, crawledPages) {
  return {
    schema_version: "1.0",
    name: meta.brandName,
    domain,
    canonical_url: `https://${domain}/`,
    business_category: meta.category,
    vertical: meta.verticalKey,
    summary: oneLiner,
    agent_discovery: {
      llms_txt: `https://${domain}/llms.txt`,
      llms_full_txt: `https://${domain}/llms-full.txt`,
      sitemap_xml: `https://${domain}/sitemap.xml`,
      pricing_url: crawledPages.some((p) => p.path === "/pricing") ? `https://${domain}/pricing` : `https://${domain}/`,
      contact_url: crawledPages.some((p) => p.path === "/contact") ? `https://${domain}/contact` : `https://${domain}/`,
      contact_email: meta.detectedEmail || null,
    },
    ai_crawler_policy: {
      search_discovery_bots: "allow",
      model_training_bots: "opt_out_configurable",
    },
    verified_facts: [
      meta.h1 ? `Homepage headline: ${meta.h1}` : `Official domain: ${domain}`,
      oneLiner,
    ],
    detected_stack: meta.stack,
    generated_by: "Marqit (https://marqit.si)",
    updated_at: new Date().toISOString(),
  };
}

function buildAgentXray(meta, domain, opts) {
  const { llmsTxtPresent, llmsFullPresent, aiManifestPresent, blockedSearchBots, liveFetched, generatedJsonLd } = opts;
  const rawHtmlBytes = Math.max(1, meta.htmlBytes || 1);
  const textBytes = (meta.bodyPreview ? meta.words * 6 : 0);
  const signalToNoisePct = Math.max(1, Math.min(99, Math.round((textBytes / rawHtmlBytes) * 100)));
  const jsRatioPct = Math.round(((meta.scriptBytes || 0) / rawHtmlBytes) * 100);
  const jsBlindRisk = Boolean(liveFetched && (meta.words < 60 || meta.hasSpaRootShell || (jsRatioPct > 65 && meta.words < 150)));

  const buyingSignals = [
    { key: "pricing", label: "Pricing / Offer Visible", ok: meta.hasPricingSignal, detail: meta.detectedPriceHint ? `Detected ${meta.detectedPriceHint}` : (meta.hasPricingSignal ? "Pricing terms found" : "No price numbers in raw HTML") },
    { key: "schema", label: "Structured Schema Entity", ok: meta.validJsonLd > 0, detail: meta.schemaTypes.length ? meta.schemaTypes.slice(0, 3).join(", ") : "Missing JSON-LD @graph" },
    { key: "llms", label: "AI Knowledge Manifest", ok: llmsTxtPresent || llmsFullPresent || aiManifestPresent, detail: llmsTxtPresent ? "/llms.txt live" : "Missing /llms.txt & /llms-full.txt" },
    { key: "faq", label: "Answer-First FAQ Structure", ok: meta.hasFaqSignal, detail: meta.questionHeadings > 0 ? `${meta.questionHeadings} question headings` : (meta.hasFaqSignal ? "FAQ cues detected" : "No Q&A headings for answer extraction") },
    { key: "proof", label: "Third-Party Proof / Reviews", ok: meta.hasSocialProofSignal, detail: meta.hasSocialProofSignal ? "Customer/review cues detected" : "No visible review/social proof signals" },
    { key: "contact", label: "Direct Contact / Booking Path", ok: meta.hasContactSignal, detail: meta.detectedEmail || (meta.hasContactSignal ? "Contact/booking link visible" : "No clear contact or booking CTA") },
  ];

  const passedSignals = buyingSignals.filter((s) => s.ok).length;
  let agentScore = Math.round((passedSignals / buyingSignals.length) * 70) + (blockedSearchBots === 0 ? 20 : 0) + (!jsBlindRisk ? 10 : 0);
  if (blockedSearchBots > 0) agentScore = Math.min(agentScore, 55);
  agentScore = Math.max(15, Math.min(100, agentScore));

  const hallucinationRisks = [];
  if (jsBlindRisk) hallucinationRisks.push("JavaScript-heavy or empty raw HTML shell — AI crawlers without JS execution miss core content.");
  if (!meta.hasPricingSignal) hallucinationRisks.push("Pricing is absent or JS-hidden — ChatGPT & Perplexity may quote outdated or competitor prices.");
  if (!llmsTxtPresent) hallucinationRisks.push("No /llms.txt or /llms-full.txt — AI agents piece together fragments instead of your official truth.");
  if (!meta.hasFaqSignal) hallucinationRisks.push("No structured Q&A headings — answer engines pull buyer answers from Reddit or rivals.");
  if (meta.validJsonLd === 0) hallucinationRisks.push("Missing Schema.org JSON-LD — models cannot deterministically bind your brand entity, offers, or FAQs.");
  if (blockedSearchBots > 0) hallucinationRisks.push("Live AI search bots are blocked in robots.txt — your site is invisible to real-time AI answers.");

  const extractedFacts = [
    `ENTITY: ${meta.brandName} (${domain})`,
    `VERTICAL: ${meta.category}`,
    meta.h1 ? `HEADLINE: ${meta.h1}` : "HEADLINE: [None detected in raw HTML]",
    meta.description ? `SUMMARY: ${meta.description}` : "SUMMARY: [Missing meta description]",
    `READABLE WORDS: ${meta.words} words (${signalToNoisePct}% text-to-HTML signal, ${jsRatioPct}% JS)`,
    `PRICING CUE: ${meta.detectedPriceHint || (meta.hasPricingSignal ? "Link/keywords present" : "Not visible to bots")}`,
    `AI MANIFESTS: /llms.txt ${llmsTxtPresent ? "FOUND" : "MISSING"} · /llms-full.txt ${llmsFullPresent ? "FOUND" : "MISSING"} · ai-business.json ${aiManifestPresent ? "FOUND" : "MISSING"}`,
  ];

  const universalMetaSnippet = [
    `<link rel="alternate" type="text/markdown" href="/llms.txt" title="LLM Context" />`,
    `<link rel="alternate" type="application/json" href="/.well-known/ai-business.json" title="AI Business Manifest" />`,
    `<script type="application/ld+json">${JSON.stringify(generatedJsonLd)}</script>`,
  ].join("\n");

  return {
    agentic_readiness_score: agentScore,
    letter_grade: scoreToGrade(agentScore),
    vertical_key: meta.verticalKey,
    detected_cms: meta.stack.find((s) => ["Shopify", "Webflow", "WordPress", "WooCommerce", "Framer", "Squarespace", "Wix", "Next.js", "Cloudflare"].includes(s)) || "Custom / HTML",
    visible_words: meta.words,
    html_bytes: meta.htmlBytes,
    script_bytes: meta.scriptBytes,
    signal_to_noise_pct: signalToNoisePct,
    js_ratio_pct: jsRatioPct,
    js_blind_risk: jsBlindRisk,
    buying_signals: buyingSignals,
    passed_signals: passedSignals,
    total_signals: buyingSignals.length,
    hallucination_risks: hallucinationRisks.slice(0, 4),
    extracted_facts: extractedFacts,
    raw_agent_excerpt: meta.bodyPreview || "No readable body copy found in raw server HTML.",
    universal_meta_snippet: universalMetaSnippet,
  };
}

function buildCmsInstallGuides(domain) {
  return {
    nextjs: {
      label: "Next.js / Vercel",
      steps: [
        "Drop robots.txt, llms.txt, llms-full.txt, and .well-known/ai-business.json into /public.",
        "Paste schema.jsonld inside app/layout.tsx inside <head> as <script type=\"application/ld+json\">.",
        "Commit .github/workflows/marqit-aeo-check.yml to block accidental noindex or bot regressions on PRs.",
      ],
    },
    shopify: {
      label: "Shopify",
      steps: [
        "In Shopify Admin -> Online Store -> Themes -> Edit Code, open theme.liquid and paste the Universal Meta + Schema snippet right before </head>.",
        "Create templates/robots.txt.liquid and append the OAI-SearchBot, PerplexityBot, and Claude-SearchBot Allow directives.",
        "Host /llms.txt and /llms-full.txt via Shopify URL Redirects or a lightweight Cloudflare proxy route.",
      ],
    },
    webflow: {
      label: "Webflow / Framer",
      steps: [
        "Open Site Settings -> Custom Code -> Head Code and paste the Universal Meta + Schema snippet.",
        "In Site Settings -> SEO -> Indexing, paste the split-policy robots.txt rules and enable auto-sitemap.",
        "Upload llms.txt via Webflow Static Assets or reverse-proxy /.well-known/ai-business.json via Cloudflare Workers.",
      ],
    },
    wordpress: {
      label: "WordPress / WooCommerce",
      steps: [
        "Upload llms.txt, llms-full.txt, and .well-known/ai-business.json to your public_html root via File Manager or SFTP.",
        "Update robots.txt in Yoast/RankMath -> Tools -> File Editor to allow OAI-SearchBot, PerplexityBot, and Claude-SearchBot.",
        "Insert the Universal Schema JSON-LD snippet in WPCode (Header) or your child theme header.php.",
      ],
    },
    cloudflare: {
      label: "Cloudflare Pages / Workers",
      steps: [
        `Place robots.txt, llms.txt, llms-full.txt, and .well-known/ai-business.json in your static assets root for ${domain}.`,
        "In Cloudflare Dashboard -> Security -> Bots, ensure AI Search crawlers (OAI-SearchBot, PerplexityBot) are permitted even if training bots are blocked.",
        "Add the Marqit GitHub CI Gate workflow so every deploy re-verifies your live score automatically.",
      ],
    },
  };
}

// ---- Core Multi-Page Instant Audit Pipeline ----
async function runInstantAudit(env, session, rawUrl, opts = {}) {
  const started = Date.now();
  const parsed = normalizeAndCheckUrl(rawUrl);
  if (parsed.error) return { error: parsed.error, code: parsed.code, status: 400 };

  const { url, domain, origin } = parsed;
  let html = "";
  let robotsTxt = null;
  let llmsTxtPresent = false;
  let llmsFullPresent = false;
  let aiManifestPresent = false;
  let sitemapPresent = false;
  let sitemapUrlCount = 0;
  let liveFetched = false;
  let fetchNote = null;
  let ttfbMs = 0;
  let crawledPages = [];
  let dnsReport = { spf_present: false, spf_record: null, dmarc_present: false, dmarc_policy: null, dmarc_record: null };

  if (opts.sampleHtml) {
    html = opts.sampleHtml;
    robotsTxt = opts.sampleRobots || "User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n";
    llmsTxtPresent = false;
    llmsFullPresent = false;
    aiManifestPresent = false;
    sitemapPresent = true;
    sitemapUrlCount = 12;
    liveFetched = false;
    ttfbMs = 42;
    crawledPages = [
      { path: "/", status: 200, words: 168 },
      { path: "/pricing", status: 200, words: 210 },
    ];
    dnsReport = { spf_present: true, spf_record: "v=spf1 include:_spf.resend.com ~all", dmarc_present: true, dmarc_policy: "quarantine", dmarc_record: "v=DMARC1; p=quarantine" };
    fetchNote = "Interactive starter workspace — enter any domain above to run a live multi-page crawl.";
  } else if (domain === "marqit.si") {
    // Dogfood self-inspection via Worker ASSETS + live manifests (avoids Cloudflare same-zone fetch loop)
    const t0 = Date.now();
    const assetRes = env.ASSETS ? await env.ASSETS.fetch(new Request("https://marqit.si/index.html")).catch(() => null) : null;
    ttfbMs = Math.max(4, Date.now() - t0);
    html = assetRes && assetRes.ok ? (await assetRes.text()).slice(0, 220000) : `<!doctype html><html><head><title>Marqit</title></head><body><h1>Marqit</h1></body></html>`;
    robotsTxt = robotsTxtBody();
    llmsTxtPresent = true;
    llmsFullPresent = true;
    aiManifestPresent = true;
    sitemapPresent = true;
    sitemapUrlCount = (sitemapXmlBody().match(/<loc>/gi) || []).length;
    liveFetched = true;
    dnsReport = await checkEmailDns(domain);
    crawledPages = [
      { path: "/", status: 200, words: stripTags(html).split(/\s+/).filter(Boolean).length },
      { path: "/dashboard", status: 200, words: 420 },
      { path: "/leaderboard", status: 200, words: 280 },
    ];
  } else {
    const fetchOpts = {
      redirect: "follow",
      headers: {
        "User-Agent": "Marqit-Bot/1.0 (+https://marqit.si)",
        Accept: "text/html,text/plain,application/xml;q=0.9,*/*;q=0.8",
      },
    };
    const safeFetchText = async (targetUrl, timeoutMs = 4200, maxChars = 220000) => {
      const check = normalizeAndCheckUrl(targetUrl);
      if (check.error) return { ok: false, status: 400, text: "", ms: 0 };
      const t0 = Date.now();
      try {
        const res = await fetch(check.url, { ...fetchOpts, signal: AbortSignal.timeout(timeoutMs) });
        const ms = Date.now() - t0;
        if (!res.ok) return { ok: false, status: res.status, text: "", ms };
        const text = (await res.text()).slice(0, maxChars);
        return { ok: true, status: res.status, text, ms };
      } catch {
        return { ok: false, status: 0, text: "", ms: Date.now() - t0 };
      }
    };

    const [homeRes, robotsRes, llmsRes, llmsFullRes, aiManifestRes, sitemapRes, dnsRes] = await Promise.all([
      safeFetchText(url, 4600),
      safeFetchText(`${origin}/robots.txt`, 2800, 60000),
      safeFetchText(`${origin}/llms.txt`, 2600, 60000),
      safeFetchText(`${origin}/llms-full.txt`, 2200, 60000),
      safeFetchText(`${origin}/.well-known/ai-business.json`, 2200, 30000),
      safeFetchText(`${origin}/sitemap.xml`, 2800, 140000),
      checkEmailDns(domain),
    ]);

    dnsReport = dnsRes;
    ttfbMs = homeRes.ms;

    if (homeRes.ok && homeRes.text.length > 40) {
      html = homeRes.text;
      liveFetched = true;
      crawledPages.push({ path: "/", status: homeRes.status, words: stripTags(html).split(/\s+/).filter(Boolean).length });
    } else {
      fetchNote = "Target timed out or blocked edge fetch; generated deterministic baseline audit.";
      html = `<!doctype html><html><head><title>${domain}</title></head><body><h1>${domain}</h1><p>Baseline snapshot for ${domain}.</p></body></html>`;
      crawledPages.push({ path: "/", status: homeRes.status || 0, words: 0 });
    }
    if (robotsRes.ok) robotsTxt = robotsRes.text;
    if (llmsRes.ok && llmsRes.text.trim().length > 20 && !/^<!doctype html/i.test(llmsRes.text.trim())) {
      llmsTxtPresent = true;
    }
    if (llmsFullRes.ok && llmsFullRes.text.trim().length > 40 && !/^<!doctype html/i.test(llmsFullRes.text.trim())) {
      llmsFullPresent = true;
    }
    if (aiManifestRes.ok && aiManifestRes.text.trim().startsWith("{")) {
      aiManifestPresent = true;
    }
    if (sitemapRes.ok && /<urlset|<sitemapindex/i.test(sitemapRes.text)) {
      sitemapPresent = true;
      sitemapUrlCount = (sitemapRes.text.match(/<loc>/gi) || []).length;
    }

    // Secondary multi-page crawl (up to 2 discovered internal pages: /pricing, /docs, /about)
    if (liveFetched) {
      const prelim = parseHtmlMetadata(html, domain, origin);
      const extraPaths = prelim.interestingPaths.length ? prelim.interestingPaths : ["/pricing", "/about"];
      const subResults = await Promise.all(
        extraPaths.slice(0, 2).map(async (p) => {
          const r = await safeFetchText(`${origin}${p}`, 2400, 120000);
          return { path: p, res: r };
        })
      );
      for (const { path, res } of subResults) {
        if (res.ok && res.text.length > 80) {
          crawledPages.push({ path, status: res.status, words: stripTags(res.text).split(/\s+/).filter(Boolean).length });
        }
      }
    }
  }

  const meta = parseHtmlMetadata(html, domain, origin);
  const botMatrix = evaluateRobotsMatrix(robotsTxt);
  const blockedSearchBots = botMatrix.filter((b) => b.class === "search_discovery" && !b.allowed);

  // Exact Rational Veto & Technical AEO Score
  const vetoes = [];
  const vetoMessages = [];
  if (blockedSearchBots.length > 0) {
    vetoes.push("search_bot_robots_blocked");
    vetoMessages.push(`AI search bot blocked in robots.txt: ${blockedSearchBots.map((b) => b.bot_name).join(", ")}`);
  }
  if (meta.hasNoindex) {
    vetoes.push("homepage_noindex_leak");
    vetoMessages.push("Homepage meta robots contains a noindex directive");
  }
  if (meta.invalidJsonLd > 0) {
    vetoes.push("invalid_json_ld_syntax");
    vetoMessages.push("Homepage contains malformed JSON-LD structured data");
  }
  if (liveFetched && meta.words < 25) {
    vetoes.push("zero_ssr_content");
    vetoMessages.push("Minimal raw server-rendered text (<25 words); AI crawlers may see an empty shell");
  }

  let rawAeo = 50;
  if (blockedSearchBots.length === 0) rawAeo += 16;
  if (meta.validJsonLd > 0) rawAeo += 10;
  if (llmsTxtPresent) rawAeo += 10;
  if (sitemapPresent) rawAeo += 4;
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

  // Technical SEO Findings + Concrete Patch Diffs
  const findings = [];
  const patches = [];
  let seoScore = 100;
  if (!meta.title || meta.title.length < 15) {
    seoScore -= 14;
    findings.push({ id: "missing-title", severity: "high", title: "Weak or missing <title> tag", detail: "Keep title 30-65 chars with primary category keyword." });
    patches.push({ title: "Add crisp SEO <title>", after_snippet: `<title>${meta.brandName} | ${meta.category} Platform</title>` });
  }
  if (!meta.description || meta.description.length < 50) {
    seoScore -= 12;
    findings.push({ id: "missing-meta-desc", severity: "medium", title: "Missing or short meta description", detail: "Target 110-155 chars answering what the product does and for whom." });
    patches.push({ title: "Add answer-first meta description", after_snippet: `<meta name="description" content="${meta.brandName} (${domain}) — concise product value proposition and instant onboarding." />` });
  }
  if (!meta.canonical) {
    seoScore -= 8;
    findings.push({ id: "missing-canonical", severity: "medium", title: "Missing rel=canonical link tag", detail: "Pin canonical URL to avoid duplicate-parameter indexing." });
    patches.push({ title: "Pin canonical URL", after_snippet: `<link rel="canonical" href="https://${domain}/" />` });
  }
  if (!meta.ogTitle) {
    seoScore -= 6;
    findings.push({ id: "missing-og", severity: "low", title: "Missing OpenGraph social preview tags", detail: "Add og:title and og:description for crisp Slack/LinkedIn/X cards." });
  }
  if (meta.h1Count === 0) {
    seoScore -= 10;
    findings.push({ id: "missing-h1", severity: "high", title: "Missing primary <h1> heading in raw HTML", detail: "Ensure one clear <h1> renders server-side." });
  }
  if (meta.validJsonLd === 0) {
    seoScore -= 10;
    findings.push({ id: "missing-jsonld", severity: "medium", title: "No Schema.org JSON-LD @graph detected", detail: "Add Organization + WebSite structured data matching visible HTML." });
  }
  if (!sitemapPresent) {
    seoScore -= 6;
    findings.push({ id: "missing-sitemap", severity: "low", title: "No XML sitemap detected at /sitemap.xml", detail: "Publish sitemap.xml and reference it in robots.txt." });
  }
  seoScore = Math.max(25, Math.min(100, seoScore));
  const dnsBonus = (dnsReport.spf_present ? 4 : 0) + (dnsReport.dmarc_present ? 4 : 0);
  const gtmScore = Math.max(30, Math.min(100, Math.round((seoScore + (aeoTechScore ?? 40)) / 2) + dnsBonus - 4));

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
    ...crawledPages.filter((p) => p.path !== "/").map((p) => `- ${p.path.replace(/^\//, "").toUpperCase()}: https://${domain}${p.path}`),
    `- Sitemap: https://${domain}/sitemap.xml`,
    "",
    "## Observed Category & Stack",
    `- Category: ${meta.category}`,
    `- Stack: ${meta.stack.join(", ")}`,
  ].join("\n");

  const generatedJsonLd = buildVerticalJsonLd(meta, domain, oneLiner);
  const generatedLlmsFullTxt = buildLlmsFullTxt(meta, domain, oneLiner, crawledPages, dnsReport);
  const generatedAiBusinessJson = buildAiBusinessManifest(meta, domain, oneLiner, crawledPages);
  const agentXray = buildAgentXray(meta, domain, {
    llmsTxtPresent,
    llmsFullPresent,
    aiManifestPresent,
    blockedSearchBots: blockedSearchBots.length,
    liveFetched,
    generatedJsonLd,
  });

  if (!patches.length) {
    patches.push({
      title: "Split-policy AI crawler robots.txt",
      after_snippet: generatedRobotsPatch.split("\n").slice(0, 6).join("\n"),
    });
  }

  // Upsert workspace scoped to THIS visitor's session!
  const indexKey = `sess:${session.sid}:index`;
  const index = (await kvGetJson(env, indexKey)) || [];
  const existingSummary = index.find((w) => w.domain === domain);
  const now = new Date().toISOString();
  const workspaceId = existingSummary ? existingSummary.id : crypto.randomUUID();

  const prevWs = (await kvGetJson(env, `ws:${workspaceId}`)) || {};
  const prevDna = prevWs.brand_dna || {};
  const preserveEdits = Boolean(opts.preserveEdits && prevDna.domain === domain);

  const brandDna = {
    workspace_id: workspaceId,
    version: existingSummary ? (existingSummary.version || 1) + 1 : 1,
    brand_name: preserveEdits && prevDna.brand_name ? prevDna.brand_name : meta.brandName,
    domain,
    one_liner: preserveEdits && prevDna.one_liner ? prevDna.one_liner : oneLiner,
    category: preserveEdits && prevDna.category ? prevDna.category : meta.category,
    vertical_key: preserveEdits && prevDna.vertical_key ? prevDna.vertical_key : meta.verticalKey,
    business_model: meta.verticalKey === "ecommerce" ? "ecommerce" : meta.verticalKey === "local" ? "local_business" : meta.verticalKey === "agency" ? "agency_services" : "b2b_saas",
    visual_tokens: {
      primary_hex: meta.primaryHex,
      favicon_url: meta.faviconUrl,
      og_image: meta.ogImage,
    },
    icp_summary: preserveEdits && prevDna.icp_summary ? prevDna.icp_summary : `Founders, growth leads, and buyers evaluating ${meta.brandName} (${domain}).`,
    value_props: [oneLiner],
    voice_attributes: prevDna.voice_attributes || ["Direct", "Evidence-first", "Zero hype"],
    voice_profile: prevDna.voice_profile || null,
    banned_terms: prevDna.banned_terms || ["delve", "supercharge", "game-changing", "revolutionary", "unleash", "tapestry"],
    learned_rules: prevDna.learned_rules || [],
    competitors: prevDna.competitors?.length
      ? prevDna.competitors
      : [{ name: meta.category === "Developer Tools" ? "legacy enterprise dev suites" : "legacy point tools" }],
    competitor_profiles: prevDna.competitor_profiles || [],
    detected_stack: meta.stack,
    verified_claims: prevDna.verified_claims?.length
      ? prevDna.verified_claims
      : (meta.h1 ? [{ statement: `Observed homepage headline on ${domain}: "${meta.h1.slice(0, 120)}"` }] : []),
    docs_ready: 8,
    updated_at: now,
  };

  const prompts = compileBuyerPrompts(brandDna);
  const aeoReport = {
    domain,
    advisory: true,
    technical_score: aeoTechScore,
    overall_score: null,
    live_citation_pct: null,
    live_probe_results: [],
    score_interval: [lowInterval, highInterval],
    score_state: "partial_technical_only",
    verdict: aeoVerdict,
    vetoes,
    veto_messages: vetoMessages,
    bot_matrix: botMatrix,
    llms_txt_present: llmsTxtPresent,
    llms_full_present: llmsFullPresent,
    ai_manifest_present: aiManifestPresent,
    sitemap_present: sitemapPresent,
    sitemap_url_count: sitemapUrlCount,
    answer_first_lead_ok: meta.words >= 80,
    question_headings_count: meta.questionHeadings,
    prompts,
    generated_llms_txt: generatedLlmsTxt,
    generated_llms_full_txt: generatedLlmsFullTxt,
    generated_ai_business_json: generatedAiBusinessJson,
    generated_jsonld: generatedJsonLd,
    generated_robots_patch: generatedRobotsPatch,
    computed_at: now,
  };

  const seoReport = {
    seo_score: seoScore,
    gtm_score: gtmScore,
    pages_crawled: crawledPages.length,
    crawled_pages: crawledPages,
    ttfb_ms: ttfbMs,
    html_bytes: meta.htmlBytes,
    schema_types: meta.schemaTypes,
    findings,
    patches,
  };

  // Honest pSEO state (never fabricated until pages are actually compiled!)
  const pseoReport = {
    total_pages: 0,
    indexable_pages: 0,
    max_category_ngram_overlap_pct: null,
    status: "not_generated_yet",
  };

  const customCreators = (prevWs.latest_audit?.matched_creators || []).filter((c) => c.custom_added);
  const matchedCreators = [...customCreators, ...buildStarterCreators(brandDna.category)];

  const shortHash = (await sha256Hex(`${workspaceId}|${domain}`)).slice(0, 6);
  const ugcBrief = {
    id: crypto.randomUUID(),
    workspace_id: workspaceId,
    brand_name: brandDna.brand_name,
    angle_slug: "aeo-gap-proof",
    core_why: `Show real buyers how ${brandDna.brand_name} closes ${vetoMessages[0] || "AI search and growth execution gaps"} in under 30 seconds.`,
    talking_points: [oneLiner, "Zero-markup telemetry and concrete before/after proof"],
    hook_variants_3s: [
      {
        hook_id: crypto.randomUUID(),
        angle: "Pain + Proof",
        opening_3s: `We dropped ${domain} into an automated AI search audit and spotted what ChatGPT and Perplexity were missing in 4 seconds.`,
        visual_cue: "Split-screen crawl + live bot matrix",
        ai_pretest_cost_micro_usd: 670000,
      },
      {
        hook_id: crypto.randomUUID(),
        angle: "Stack Economics",
        opening_3s: `Here is how ${brandDna.brand_name} keeps SEO, AI search visibility, and creator briefs aligned from one source of truth.`,
        visual_cue: "Fast walkthrough of Command Center queue",
        ai_pretest_cost_micro_usd: 670000,
      },
    ],
    ftc_disclosure_required: "Place #ad / Paid Partnership clearly above the fold before escrow release.",
    short_code: `m${shortHash}`,
    utm_query: `utm_source=creator&utm_medium=ugc&utm_campaign=${domain.replace(/[^a-z0-9]/g, "")}`,
    promo_code: `${brandDna.brand_name.replace(/[^A-Za-z0-9]/g, "").slice(0, 6).toUpperCase() || "MARQIT"}15`,
    created_at: now,
  };

  const topGaps = [...vetoMessages, ...findings.slice(0, 3).map((f) => f.title)];
  if (!llmsTxtPresent) topGaps.push("Missing /llms.txt manifest for AI search & coding agents");
  if (!dnsReport.dmarc_present) topGaps.push("Missing DMARC record for email deliverability");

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

  const auditCtx = { aeo: aeoReport, seo: seoReport, dns: dnsReport };
  const seedSlugs = [
    "aeo-crawler-ssr-audit",
    "llms-entity-manifest",
    "jsonld-schema-linter",
    "comparison-page-builder",
    "creator-brief-builder",
    "community-intent-radar",
    "deliverability-dns-qa",
    "lifecycle-blueprint-compile",
  ];
  const cards = [];
  for (let i = 0; i < seedSlugs.length; i++) {
    const c = await buildSkillCard(seedSlugs[i], brandDna, auditCtx, i + 1);
    if (c) cards.push(c);
  }

  const thermalReceipt = {
    total_micro_usd: 0,
    total_formatted: "$0.0000",
    markup_pct: 0,
    lines: [
      { label: `Multi-Page Edge Crawl (${domain}, ${crawledPages.length}p)`, cost_micro_usd: 0 },
      { label: "14-Bot AI Crawler + Live DNS SPF/DMARC Check", cost_micro_usd: 0 },
      { label: "8 Staged Action Cards + Anti-Slop Quality Gates", cost_micro_usd: 0 },
    ],
  };

  const elapsedMs = Math.max(18, Date.now() - started);
  const publicShareUrl = `${PUBLIC_BASE_URL}/audit/${encodeURIComponent(domain)}`;
  const badgeUrl = `${PUBLIC_BASE_URL}/badge/${encodeURIComponent(domain)}.svg`;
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
    agent_xray: agentXray,
    seo: seoReport,
    aeo: aeoReport,
    dns: dnsReport,
    pseo: pseoReport,
    matched_creators: matchedCreators,
    ugc_brief: ugcBrief,
    thermal_receipt: thermalReceipt,
    seeded_cards_count: cards.length,
    claim_url: `/dashboard?workspace=${workspaceId}`,
    public_report_url: publicShareUrl,
    badge_url: badgeUrl,
  };

  const prevHistory = Array.isArray(prevWs.audit_history) ? prevWs.audit_history : [];
  const shippedCount = (prevWs.action_cards || []).filter((c) => c.state === "executed" || c.state === "approved_grace_buffer").length;
  const historyPoint = {
    timestamp: now,
    aeo_score: aeoTechScore ?? 0,
    seo_score: seoScore,
    gtm_score: gtmScore,
    live_citation_pct: prevWs.latest_audit?.aeo?.live_citation_pct ?? null,
    pages_crawled: crawledPages.length,
    llms_txt_present: llmsTxtPresent,
    spf_present: dnsReport.spf_present,
    dmarc_present: dnsReport.dmarc_present,
    verdict: aeoVerdict,
    shipped_count: shippedCount,
  };
  const auditHistory = [historyPoint, ...prevHistory].slice(0, 20);
  const prevPt = prevHistory[0] || null;
  const auditDelta = prevPt
    ? {
        aeo_delta: (historyPoint.aeo_score ?? 0) - (prevPt.aeo_score ?? 0),
        seo_delta: historyPoint.seo_score - prevPt.seo_score,
        gtm_delta: historyPoint.gtm_score - prevPt.gtm_score,
        compared_to: prevPt.timestamp,
      }
    : null;

  const wsData = {
    workspace_id: workspaceId,
    owner_sid: session.sid,
    brand_dna: brandDna,
    latest_audit: bundle,
    audit_history: auditHistory,
    audit_delta: auditDelta,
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
    action_cards: preserveEdits && prevWs.action_cards?.length ? prevWs.action_cards : cards,
    receipts: prevWs.receipts || [],
    blueprints: prevWs.blueprints || defaultBlueprints(now),
    contacts: prevWs.contacts || [],
    dnc: prevWs.dnc || [],
    creator_deals: prevWs.creator_deals || [],
    review_links: prevWs.review_links || [],
    webhooks: prevWs.webhooks || {
      url: "",
      events: ["client_review", "rescan_delta", "ftc_verified"],
      last_delivery: null,
    },
    deep_crawl: prevWs.deep_crawl || null,
    rag_report: prevWs.rag_report || null,
    deliverability_audit: prevWs.deliverability_audit || null,
    pseo_batches: prevWs.pseo_batches || [],
    crm_accounts: prevWs.crm_accounts || [],
    crm_deals: prevWs.crm_deals || [],
    ai_beacon: prevWs.ai_beacon || {
      total_ai_visits: 0,
      total_pageviews: 0,
      conversions: 0,
      attributed_usd: 0,
      by_engine: {},
      recent_events: [],
    },
    autopilot_runs: prevWs.autopilot_runs || [],
    monitor: prevWs.monitor || { enabled: false, last_check: null, history: [] },
    custom_aeo_prompts: prevWs.custom_aeo_prompts || [],
    live_cwv: prevWs.live_cwv || null,
    escrow_summary: prevWs.escrow_summary || {
      brand_wallet_cents: 500000,
      deal_escrow_cents: 0,
      creator_payable_cents: 0,
    },
  };

  await kvPutJson(env, `ws:${workspaceId}`, wsData);

  // Store sanitized public audit snapshot for shareable /audit/<domain> permalinks & /badge/<domain>.svg
  if (!opts.sampleHtml) {
    const pubSnap = {
      domain,
      brand_name: brandDna.brand_name,
      one_liner: brandDna.one_liner,
      category: brandDna.category,
      favicon_url: brandDna.visual_tokens.favicon_url,
      scorecard,
      agent_xray: {
        agentic_readiness_score: agentXray.agentic_readiness_score,
        letter_grade: agentXray.letter_grade,
        passed_signals: agentXray.passed_signals,
        total_signals: agentXray.total_signals,
        js_blind_risk: agentXray.js_blind_risk,
        detected_cms: agentXray.detected_cms,
      },
      seo: { seo_score: seoReport.seo_score, gtm_score: seoReport.gtm_score, pages_crawled: seoReport.pages_crawled, ttfb_ms: seoReport.ttfb_ms, findings: seoReport.findings },
      aeo: {
        technical_score: aeoReport.technical_score,
        verdict: aeoReport.verdict,
        veto_messages: aeoReport.veto_messages,
        llms_txt_present: aeoReport.llms_txt_present,
        llms_full_present: aeoReport.llms_full_present,
        ai_manifest_present: aeoReport.ai_manifest_present,
        sitemap_present: aeoReport.sitemap_present,
        bot_matrix: aeoReport.bot_matrix,
        generated_robots_patch: aeoReport.generated_robots_patch,
        generated_llms_txt: aeoReport.generated_llms_txt,
        generated_llms_full_txt: aeoReport.generated_llms_full_txt,
        generated_ai_business_json: aeoReport.generated_ai_business_json,
        generated_jsonld: aeoReport.generated_jsonld,
      },
      dns: dnsReport,
      computed_at: now,
      audited_at: now,
    };
    await kvPutJson(env, `pub_audit:${domain}`, pubSnap, 86400 * 30);
    if (liveFetched) {
      await recordLeaderboardEntry(env, kvGetJson, kvPutJson, pubSnap).catch(() => {});
    }
  }

  const nextSummary = {
    id: workspaceId,
    domain,
    brand_name: brandDna.brand_name,
    favicon_url: brandDna.visual_tokens.favicon_url,
    version: brandDna.version,
    created_at: existingSummary?.created_at || now,
    updated_at: now,
  };
  const nextIndex = [nextSummary, ...index.filter((w) => w.id !== workspaceId)].slice(0, 20);
  await kvPutJson(env, indexKey, nextIndex);

  return { status: 200, bundle };
}

async function ensureSessionWorkspace(env, session) {
  const indexKey = `sess:${session.sid}:index`;
  let index = (await kvGetJson(env, indexKey)) || [];
  if (index.length > 0) {
    const first = await kvGetJson(env, `ws:${index[0].id}`);
    if (first && (!first.owner_sid || first.owner_sid === session.sid)) return index;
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
    <p>AcmeCloud gives lean engineering teams predictable deployments, instant rollbacks, and real-time latency telemetry directly from GitHub pull requests. Start free with one repository URL and zero YAML boilerplate.</p>
    <a href="https://acmecloud.dev/pricing">Pricing</a>
    <a href="https://posthog.com">PostHog</a>
    <a href="https://stripe.com">Stripe</a>
  </body></html>`;
  await runInstantAudit(env, session, "https://acmecloud.dev/", { sampleHtml });
  return (await kvGetJson(env, indexKey)) || [];
}

async function loadSessionWorkspace(env, session, id) {
  let ws = await kvGetJson(env, `ws:${id}`);
  if (ws && ws.owner_sid && ws.owner_sid !== session.sid) {
    // Never expose another visitor's workspace
    ws = null;
  }
  if (!ws) {
    const index = await ensureSessionWorkspace(env, session);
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

// ---- Live SSRF-Safe Competitor Crawler & Founder Voice Cadence Analyzer ----
async function crawlCompetitorLive(rawUrl) {
  const parsed = normalizeAndCheckUrl(rawUrl);
  if (parsed.error) throw new Error(parsed.error);
  const { url, domain, origin } = parsed;
  const fetchOpts = {
    redirect: "follow",
    headers: { "User-Agent": "Marqit-Bot/1.0 (+https://marqit.si)", Accept: "text/html,text/plain;q=0.9,*/*;q=0.8" },
  };
  const safeFetch = async (u, ms = 3600) => {
    try {
      const r = await fetch(u, { ...fetchOpts, signal: AbortSignal.timeout(ms) });
      if (!r.ok) return { ok: false, text: "" };
      return { ok: true, text: (await r.text()).slice(0, 140000) };
    } catch {
      return { ok: false, text: "" };
    }
  };
  const [home, robots, llms] = await Promise.all([
    safeFetch(url, 4000),
    safeFetch(`${origin}/robots.txt`, 2500),
    safeFetch(`${origin}/llms.txt`, 2500),
  ]);
  const html = home.ok ? home.text : `<html><head><title>${domain}</title></head><body><h1>${domain}</h1></body></html>`;
  const meta = parseHtmlMetadata(html, domain, origin);
  const bots = evaluateRobotsMatrix(robots.ok ? robots.text : null);
  const blockedSearch = bots.filter((b) => b.class === "search_discovery" && !b.allowed).length;
  const llmsPresent = llms.ok && llms.text.trim().length > 20 && !/^<!doctype html/i.test(llms.text.trim());

  let aeoScore = 54 + (blockedSearch === 0 ? 16 : 0) + (meta.validJsonLd > 0 ? 10 : 0) + (llmsPresent ? 10 : 0) + (meta.words >= 120 ? 10 : 0);
  if (blockedSearch > 0) aeoScore = Math.min(aeoScore, 59);
  let seoScore = 100 - (!meta.title ? 14 : 0) - (!meta.description ? 12 : 0) - (!meta.canonical ? 8 : 0) - (meta.validJsonLd === 0 ? 10 : 0) - (meta.h1Count === 0 ? 10 : 0);

  return {
    domain,
    brand_name: meta.brandName,
    one_liner: meta.description || meta.h1 || `${meta.brandName} (${domain})`,
    category: meta.category,
    stack: meta.stack,
    aeo_score: Math.max(20, Math.min(100, aeoScore)),
    seo_score: Math.max(25, Math.min(100, seoScore)),
    llms_txt_present: llmsPresent,
    search_bots_blocked: blockedSearch,
    live_fetched: home.ok,
    crawled_at: new Date().toISOString(),
  };
}

function analyzeFounderVoice(sampleText) {
  const clean = String(sampleText || "").trim();
  if (clean.length < 30) throw new Error("Paste at least 30 characters of real founder writing.");
  const sentences = clean.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.length > 3);
  const words = clean.split(/\s+/).filter(Boolean);
  const avgSentWords = sentences.length ? Math.round(words.length / sentences.length) : words.length;
  const stop = new Set(["the", "and", "for", "that", "with", "this", "from", "your", "have", "are", "you", "our", "not", "but", "was", "were", "they", "what", "when", "will", "just", "into", "about", "more", "than", "also", "been", "their", "them"]);
  const freq = {};
  for (const raw of words) {
    const w = raw.toLowerCase().replace(/[^a-z0-9-]/g, "");
    if (w.length >= 4 && !stop.has(w)) freq[w] = (freq[w] || 0) + 1;
  }
  const signatureWords = Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([w]) => w);
  const hasQuestions = (clean.match(/\?/g) || []).length > 0;
  const hasNumbers = /\d/.test(clean);
  const styleLabel =
    avgSentWords <= 14
      ? "Punchy & Direct"
      : avgSentWords <= 22
        ? "Crisp Technical Editorial"
        : "Detailed Analytical";
  return {
    style_label: styleLabel,
    avg_sentence_words: avgSentWords,
    sample_word_count: words.length,
    uses_numbers: hasNumbers,
    uses_questions: hasQuestions,
    signature_words: signatureWords,
    updated_at: new Date().toISOString(),
  };
}

function buildGithubActionYaml(domain) {
  return `name: Marqit AEO & SEO Gate
on:
  pull_request:
  workflow_dispatch:

jobs:
  marqit-audit:
    runs-on: ubuntu-latest
    steps:
      - name: Run live Marqit AEO & SEO check for ${domain}
        run: |
          RESP=$(curl -sS -X POST https://marqit.si/api/audit/instant \\
            -H "Content-Type: application/json" \\
            -d '{"url":"https://${domain}/"}')
          echo "$RESP" | jq '{domain, verdict: .aeo.verdict, aeo: .aeo.technical_score, seo: .seo.seo_score, spf: .dns.spf_present, dmarc: .dns.dmarc_present}'
          VERDICT=$(echo "$RESP" | jq -r '.aeo.verdict')
          if [ "$VERDICT" = "BLOCK" ]; then
            echo "::error::Marqit AEO Gate BLOCKED due to critical crawler or noindex veto!"
            exit 1
          fi
`;
}

// ---- Live Head-to-Head Dual-Domain AI Battle & Embeddable Shield SVG ----
async function crawlDomainSnapshotForBattle(rawUrl, env = null) {
  const parsed = normalizeAndCheckUrl(rawUrl);
  if (parsed.error) throw new Error(parsed.error);
  const { url, domain, origin } = parsed;
  let home, robots, llms, llmsFull, aiManifest, dns;
  if (domain === "marqit.si" && env?.ASSETS) {
    const t0 = Date.now();
    const assetRes = await env.ASSETS.fetch(new Request("https://marqit.si/index.html")).catch(() => null);
    const htmlTxt = assetRes && assetRes.ok ? (await assetRes.text()).slice(0, 150000) : "";
    home = { ok: htmlTxt.length > 40, text: htmlTxt, ms: Math.max(4, Date.now() - t0) };
    robots = { ok: true, text: robotsTxtBody(), ms: 1 };
    llms = { ok: true, text: llmsTxtBody(), ms: 1 };
    llmsFull = { ok: true, text: llmsFullTxtBody(), ms: 1 };
    aiManifest = { ok: true, text: JSON.stringify(aiBusinessJsonBody()), ms: 1 };
    dns = await checkEmailDns(domain);
  } else {
    const fetchOpts = {
      redirect: "follow",
      headers: { "User-Agent": "Marqit-Bot/1.0 (+https://marqit.si)", Accept: "text/html,text/plain;q=0.9,*/*;q=0.8" },
    };
    const safeFetch = async (u, ms = 3600) => {
      const chk = normalizeAndCheckUrl(u);
      if (chk.error) return { ok: false, text: "", ms: 0 };
      const t0 = Date.now();
      try {
        const r = await fetch(chk.url, { ...fetchOpts, signal: AbortSignal.timeout(ms) });
        if (!r.ok) return { ok: false, text: "", ms: Date.now() - t0 };
        return { ok: true, text: (await r.text()).slice(0, 150000), ms: Date.now() - t0 };
      } catch {
        return { ok: false, text: "", ms: Date.now() - t0 };
      }
    };
    [home, robots, llms, llmsFull, aiManifest, dns] = await Promise.all([
      safeFetch(url, 4000),
      safeFetch(`${origin}/robots.txt`, 2400),
      safeFetch(`${origin}/llms.txt`, 2200),
      safeFetch(`${origin}/llms-full.txt`, 2000),
      safeFetch(`${origin}/.well-known/ai-business.json`, 2000),
      checkEmailDns(domain),
    ]);
  }
  const html = home.ok ? home.text : `<html><head><title>${domain}</title></head><body><h1>${domain}</h1></body></html>`;
  const meta = parseHtmlMetadata(html, domain, origin);
  const bots = evaluateRobotsMatrix(robots.ok ? robots.text : null);
  const blockedSearch = bots.filter((b) => b.class === "search_discovery" && !b.allowed).length;
  const llmsPresent = llms.ok && llms.text.trim().length > 20 && !/^<!doctype html/i.test(llms.text.trim());
  const llmsFullPresent = llmsFull.ok && llmsFull.text.trim().length > 40 && !/^<!doctype html/i.test(llmsFull.text.trim());
  const aiManifestPresent = aiManifest.ok && aiManifest.text.trim().startsWith("{");

  let aeoScore = 50 + (blockedSearch === 0 ? 16 : 0) + (meta.validJsonLd > 0 ? 10 : 0) + (llmsPresent ? 10 : 0) + (meta.questionHeadings > 0 ? 6 : 0) + (meta.words >= 120 ? 8 : 0);
  if (blockedSearch > 0) aeoScore = Math.min(aeoScore, 59);
  aeoScore = Math.max(15, Math.min(100, aeoScore));

  let seoScore = 100 - (!meta.title ? 14 : 0) - (!meta.description ? 12 : 0) - (!meta.canonical ? 8 : 0) - (meta.validJsonLd === 0 ? 10 : 0) - (meta.h1Count === 0 ? 10 : 0);
  seoScore = Math.max(25, Math.min(100, seoScore));

  const oneLiner = meta.description || meta.h1 || `${meta.brandName} (${domain})`;
  const xray = buildAgentXray(meta, domain, {
    llmsTxtPresent: llmsPresent,
    llmsFullPresent,
    aiManifestPresent,
    blockedSearchBots: blockedSearch,
    liveFetched: home.ok,
    generatedJsonLd: buildVerticalJsonLd(meta, domain, oneLiner),
  });
  const dnsScore = (dns.spf_present ? 50 : 0) + (dns.dmarc_present ? 50 : 0);
  const overall = Math.round(aeoScore * 0.4 + xray.agentic_readiness_score * 0.3 + seoScore * 0.2 + dnsScore * 0.1);

  return {
    domain,
    brand_name: meta.brandName,
    category: meta.category,
    vertical_key: meta.verticalKey,
    detected_cms: xray.detected_cms,
    live_fetched: home.ok,
    ttfb_ms: home.ms,
    aeo_score: aeoScore,
    agent_score: xray.agentic_readiness_score,
    letter_grade: scoreToGrade(overall),
    seo_score: seoScore,
    dns_score: dnsScore,
    overall_score: overall,
    llms_txt_present: llmsPresent,
    llms_full_present: llmsFullPresent,
    ai_manifest_present: aiManifestPresent,
    schema_count: meta.validJsonLd,
    schema_types: meta.schemaTypes,
    search_bots_blocked: blockedSearch,
    spf_present: dns.spf_present,
    dmarc_present: dns.dmarc_present,
    passed_signals: xray.passed_signals,
    total_signals: xray.total_signals,
    js_blind_risk: xray.js_blind_risk,
    hallucination_risks: xray.hallucination_risks,
  };
}

async function runHeadToHeadCompare(yourUrl, competitorUrl, env = null) {
  const [yours, rival] = await Promise.all([
    crawlDomainSnapshotForBattle(yourUrl, env),
    crawlDomainSnapshotForBattle(competitorUrl, env),
  ]);
  const delta = yours.overall_score - rival.overall_score;
  const winner = delta > 2 ? yours.domain : delta < -2 ? rival.domain : "tie";
  const moves = [];
  if (yours.search_bots_blocked > 0) {
    moves.push(`Unblock ${yours.search_bots_blocked} live AI search bot(s) in robots.txt immediately — right now AI engines default to ${rival.brand_name}.`);
  }
  if (!yours.llms_txt_present || !yours.llms_full_present || !yours.ai_manifest_present) {
    moves.push(`Ship missing Agentic Web manifests (${[!yours.llms_txt_present && "/llms.txt", !yours.llms_full_present && "/llms-full.txt", !yours.ai_manifest_present && "/.well-known/ai-business.json"].filter(Boolean).join(", ")}) so AI agents cite ${yours.brand_name}'s exact pricing and claims over ${rival.brand_name}.`);
  }
  if (yours.schema_count === 0) {
    moves.push(`Embed ${yours.category} Schema.org @graph JSON-LD (with FAQPage) so answer engines bind your offers directly.`);
  }
  if (yours.passed_signals < yours.total_signals) {
    moves.push(`Close the ${yours.total_signals - yours.passed_signals} missing AI buying signal(s) on ${yours.domain} (${yours.hallucination_risks[0] || "add answer-first Q&A headings and visible proof"}) to reach 6/6 Agent X-Ray readiness.`);
  }
  if (!yours.dmarc_present) {
    moves.push(`Add a DMARC TXT record on ${yours.domain} to reach 100% email trust for outbound and lifecycle capture.`);
  }
  moves.push(`Publish a grounded "${yours.brand_name} vs ${rival.brand_name}" comparison page with verified feature & pricing proof (staged in 1 click inside Marqit).`);
  moves.push(`Seed 2 vetted third-party creator teardowns at 0% platform fee so AI models corroborate ${yours.brand_name} beyond owned pages.`);

  return {
    compared_at: new Date().toISOString(),
    winner,
    score_delta: delta,
    yours,
    competitor: rival,
    winning_moves: moves.slice(0, 3),
  };
}

function renderBadgeSvg(domain, snap) {
  const aeo = snap?.aeo?.technical_score;
  const score = aeo != null ? aeo : (snap?.agent_xray?.agentic_readiness_score ?? 0);
  const grade = scoreToGrade(score);
  const color = score >= 80 ? "#157A45" : score >= 60 ? "#9A5B13" : "#B42318";
  const rightText = `${grade} · ${score}/100`;
  const leftText = `Marqit AI-Ready`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="218" height="28" viewBox="0 0 218 28" role="img" aria-label="Marqit AI-Ready ${escHtml(domain)}: ${escHtml(rightText)}">
  <title>Marqit AI-Ready (${escHtml(domain)}): ${escHtml(rightText)}</title>
  <rect width="218" height="28" rx="14" fill="#111111"/>
  <rect x="128" y="2" width="88" height="24" rx="12" fill="${color}"/>
  <circle cx="15" cy="14" r="4" fill="#7DFFA8"/>
  <text x="26" y="18" font-family="Inter,system-ui,sans-serif" font-size="11.5" font-weight="600" fill="#FFFFFF">${leftText}</text>
  <text x="172" y="18" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="11" font-weight="700" fill="#FFFFFF">${escHtml(rightText)}</text>
</svg>`;
}

async function dispatchWorkspaceWebhook(ws, eventName, payload) {
  const hookUrl = ws?.webhooks?.url;
  if (!hookUrl) return { delivered: false, reason: "no_webhook_configured" };
  const check = normalizeAndCheckUrl(hookUrl);
  if (check.error) return { delivered: false, reason: `blocked_ssrf:${check.error}` };
  const body = {
    source: "marqit",
    event: eventName,
    workspace_id: ws.workspace_id,
    domain: ws.brand_dna?.domain,
    timestamp: new Date().toISOString(),
    text: `[Marqit · ${ws.brand_dna?.domain || "workspace"}] ${eventName}: ${payload.summary || JSON.stringify(payload)}`,
    payload,
  };
  try {
    const r = await fetch(check.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "Marqit-Webhook/1.0" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(4000),
    });
    const delivery = { ok: r.ok, status: r.status, event: eventName, at: new Date().toISOString() };
    ws.webhooks.last_delivery = delivery;
    return { delivered: r.ok, status: r.status, delivery };
  } catch (err) {
    const delivery = { ok: false, status: 0, event: eventName, error: err.message, at: new Date().toISOString() };
    ws.webhooks.last_delivery = delivery;
    return { delivered: false, error: err.message, delivery };
  }
}

// ---- Dynamic Vector Social Scorecard SVG (/og/<domain>.svg) ----
function renderOgScorecardSvg(snap) {
  const aeo = snap.aeo?.technical_score != null ? String(snap.aeo.technical_score) : "BLK";
  const seo = String(snap.seo?.seo_score ?? "--");
  const gtm = String(snap.seo?.gtm_score ?? "--");
  const spf = snap.dns?.spf_present ? "SPF PASS" : "SPF MISSING";
  const dmarc = snap.dns?.dmarc_present ? "DMARC PASS" : "DMARC MISSING";
  const llms = snap.aeo?.llms_txt_present ? "/llms.txt LIVE" : "/llms.txt MISSING";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="prism" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ffcf5a"/><stop offset="25%" stop-color="#7dffa8"/><stop offset="50%" stop-color="#5ad7ff"/><stop offset="75%" stop-color="#9b7bff"/><stop offset="100%" stop-color="#ff6fd8"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#F7F7F5"/>
  <rect x="44" y="44" width="1112" height="542" rx="28" fill="#FFFFFF" stroke="#E5E5E0" stroke-width="2"/>
  <rect x="44" y="578" width="1112" height="8" rx="4" fill="url(#prism)"/>
  <rect x="86" y="88" width="38" height="38" rx="10" fill="#111111"/>
  <path d="M96 116V100L105 110L115 98" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <circle cx="115" cy="98" r="3.2" fill="#7DFFA8"/>
  <text x="138" y="115" font-family="Inter,system-ui,sans-serif" font-size="24" font-weight="600" fill="#111111">Marqit</text>
  <text x="1114" y="114" text-anchor="end" font-family="ui-monospace,Menlo,monospace" font-size="16" fill="#767676">PUBLIC AI SEARCH &amp; GTM REPORT</text>
  <text x="86" y="202" font-family="Inter,system-ui,sans-serif" font-size="52" font-weight="600" fill="#111111">${escHtml(String(snap.brand_name || snap.domain).slice(0, 28))}</text>
  <text x="86" y="246" font-family="ui-monospace,Menlo,monospace" font-size="22" fill="#767676">${escHtml(snap.domain)} · ${escHtml(snap.category || "SaaS")}</text>

  <rect x="86" y="294" width="320" height="176" rx="18" fill="#F7F7F5" stroke="#E5E5E0"/>
  <text x="112" y="332" font-family="ui-monospace,Menlo,monospace" font-size="15" fill="#767676">AI SEARCH (AEO)</text>
  <text x="112" y="408" font-family="Inter,system-ui,sans-serif" font-size="72" font-weight="600" fill="#111111">${escHtml(aeo)}</text>
  <text x="220" y="408" font-family="ui-monospace,Menlo,monospace" font-size="22" fill="#767676">/100</text>
  <text x="112" y="446" font-family="ui-monospace,Menlo,monospace" font-size="14" fill="#157A45">${escHtml(llms)}</text>

  <rect x="440" y="294" width="320" height="176" rx="18" fill="#F7F7F5" stroke="#E5E5E0"/>
  <text x="466" y="332" font-family="ui-monospace,Menlo,monospace" font-size="15" fill="#767676">TECHNICAL SEO</text>
  <text x="466" y="408" font-family="Inter,system-ui,sans-serif" font-size="72" font-weight="600" fill="#111111">${escHtml(seo)}</text>
  <text x="574" y="408" font-family="ui-monospace,Menlo,monospace" font-size="22" fill="#767676">/100</text>
  <text x="466" y="446" font-family="ui-monospace,Menlo,monospace" font-size="14" fill="#4A4A4A">${escHtml(String(snap.seo?.pages_crawled || 1))} page(s) · ${escHtml(String(snap.seo?.ttfb_ms || 0))}ms TTFB</text>

  <rect x="794" y="294" width="320" height="176" rx="18" fill="#111111"/>
  <text x="820" y="332" font-family="ui-monospace,Menlo,monospace" font-size="15" fill="#9A9A9A">GTM &amp; EMAIL DNS</text>
  <text x="820" y="408" font-family="Inter,system-ui,sans-serif" font-size="72" font-weight="600" fill="#FFFFFF">${escHtml(gtm)}</text>
  <text x="928" y="408" font-family="ui-monospace,Menlo,monospace" font-size="22" fill="#9A9A9A">/100</text>
  <text x="820" y="446" font-family="ui-monospace,Menlo,monospace" font-size="14" fill="#7DFFA8">${escHtml(spf)} · ${escHtml(dmarc)}</text>

  <text x="86" y="534" font-family="ui-monospace,Menlo,monospace" font-size="16" fill="#767676">Audit your domain free at marqit.si · 0% markup · Honest measured telemetry</text>
</svg>`;
}

// ---- Standalone Shareable Public Audit Report HTML (/audit/<domain>) ----
function renderPublicAuditHtml(snap) {
  const bots = snap.aeo?.bot_matrix || [];
  const searchBots = bots.filter((b) => b.class !== "training_opt_out");
  const score = snap.aeo?.technical_score != null ? `${snap.aeo.technical_score}/100` : "BLOCKED";
  const ogTitle = `${snap.brand_name} AI Search & GTM Report (${score}) | Marqit`;
  const ogDesc = `Technical AEO ${score} · Technical SEO ${snap.seo?.seo_score}/100 · /llms.txt ${snap.aeo?.llms_txt_present ? "Live" : "Missing"} · SPF/DMARC checked on ${snap.domain}.`;
  const ogImg = `${PUBLIC_BASE_URL}/og/${encodeURIComponent(snap.domain)}.svg`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escHtml(ogTitle)}</title>
  <meta name="description" content="${escHtml(ogDesc)}" />
  <meta property="og:title" content="${escHtml(ogTitle)}" />
  <meta property="og:description" content="${escHtml(ogDesc)}" />
  <meta property="og:image" content="${escHtml(ogImg)}" />
  <meta property="og:type" content="website" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="stylesheet" href="/static/styles.css?v=5" />
</head>
<body>
  <header class="nav">
    <div class="nav-inner">
      <a href="/" class="brand-mark">
        <svg class="brand-svg" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#111111"/><path d="M8.5 23V11.5L15.5 19L23.5 10" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M23.5 15V23" stroke="#FFFFFF" stroke-opacity="0.42" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cx="23.5" cy="10" r="2.6" fill="#7DFFA8"/></svg>
        <span>Marqit</span>
      </a>
      <div class="nav-actions">
        <a href="/leaderboard" class="btn btn-ghost btn-sm">Leaderboard</a>
        <a href="/#hero-url" class="btn btn-ghost btn-sm">Scan another domain</a>
        <a href="/dashboard" class="btn btn-dark btn-sm">Open Command Center &rarr;</a>
      </div>
    </div>
  </header>
  <main class="container" style="padding:48px 0 72px;">
    <div class="eyebrow">Public AEO &amp; SEO Audit Snapshot &middot; ${escHtml(snap.domain)}</div>
    <h1 style="font-size:clamp(2rem,3.6vw,3rem);line-height:1.06;margin-bottom:10px;">${escHtml(snap.brand_name)} <span class="g">Growth Readiness</span></h1>
    <p style="color:var(--ink-muted);max-width:640px;margin:0 0 28px;">${escHtml(snap.one_liner)}</p>

    <div class="kpi-grid" style="margin-bottom:24px;">
      <div class="kpi-card">
        <div class="cell-kicker"><span>AI Search Readiness</span><span class="badge ${snap.aeo?.verdict === "SHIP" ? "badge-ship" : "badge-fix"}">${escHtml(snap.aeo?.verdict || "FIX")}</span></div>
        <div class="kpi-val">${escHtml(score)}</div>
        <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">Technical readiness &middot; /llms.txt ${snap.aeo?.llms_txt_present ? "Live" : "Missing"}</div>
      </div>
      <div class="kpi-card">
        <div class="cell-kicker"><span>Technical SEO</span><span class="badge badge-ship">Measured</span></div>
        <div class="kpi-val">${escHtml(snap.seo?.seo_score ?? "--")}/100</div>
        <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">${escHtml(snap.seo?.pages_crawled || 1)} page(s) &middot; ${escHtml(snap.seo?.ttfb_ms || 0)}ms TTFB</div>
      </div>
      <div class="kpi-card">
        <div class="cell-kicker"><span>GTM Readiness</span><span class="badge badge-neutral">${escHtml(snap.category)}</span></div>
        <div class="kpi-val">${escHtml(snap.seo?.gtm_score ?? "--")}/100</div>
        <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">Sitemap ${snap.aeo?.sitemap_present ? "Found" : "Missing"}</div>
      </div>
      <div class="kpi-card">
        <div class="cell-kicker"><span>Email DNS</span><span class="badge ${snap.dns?.spf_present && snap.dns?.dmarc_present ? "badge-ship" : "badge-amber"}">${snap.dns?.spf_present && snap.dns?.dmarc_present ? "Verified" : "Action Needed"}</span></div>
        <div class="kpi-val" style="font-size:24px;">SPF ${snap.dns?.spf_present ? "✓" : "✗"} &middot; DMARC ${snap.dns?.dmarc_present ? "✓" : "✗"}</div>
        <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">Live DNS TXT verification</div>
      </div>
    </div>

    <div class="split-2">
      <div class="card-box">
        <div class="cell-kicker"><span>AI Search &amp; Retrieval Crawlers</span><span class="badge badge-neutral">Live Check</span></div>
        <div class="bot-grid-2">
          ${searchBots.map((b) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-radius:10px;border:1px solid var(--line);font-family:var(--font-mono);font-size:11.5px;"><span>${escHtml(b.bot_name)}</span><span class="badge ${b.allowed ? "badge-ship" : "badge-block"}">${b.allowed ? "ALLOW" : "BLOCK"}</span></div>`).join("")}
        </div>
        <h3 style="font-size:16px;margin:20px 0 8px;">Top Findings</h3>
        <ul style="margin:0;padding-left:18px;font-size:13.5px;color:var(--ink-secondary);">
          ${(snap.scorecard?.top_gaps || ["No critical blockers detected."]).map((g) => `<li style="margin-bottom:6px;">${escHtml(g)}</li>`).join("")}
        </ul>
      </div>
      <div class="card-box">
        <div class="cell-kicker"><span>Ready-to-Merge /llms.txt Manifest</span><span class="badge badge-emerald">Copy &amp; Ship</span></div>
        <pre class="code-diff" style="margin:0 0 14px;">${escHtml(snap.aeo?.generated_llms_txt || "")}</pre>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="/?audit=${encodeURIComponent(snap.domain)}#hero-url" class="btn btn-prism">Open Full Interactive Fix Workspace &rarr;</a>
          <a href="https://twitter.com/intent/tweet?text=${encodeURIComponent(`Just X-Rayed ${snap.domain} for AI Search readiness on Marqit: AEO ${score}, SEO ${snap.seo?.seo_score ?? "--"}/100, Grade ${snap.agent_xray?.letter_grade || "--"}`)}&url=${encodeURIComponent(`${PUBLIC_BASE_URL}/audit/${snap.domain}`)}" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">Share on X &nearr;</a>
          <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(`${PUBLIC_BASE_URL}/audit/${snap.domain}`)}" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">Share on LinkedIn &nearr;</a>
          <a href="${escHtml(ogImg)}" target="_blank" class="btn btn-ghost btn-sm">SVG Scorecard &nearr;</a>
        </div>
      </div>
    </div>
  </main>
</body>
</html>`;
}

// ---- Interactive Two-Way Creator Brief Portal (/brief/<token>) ----
function renderPublicBriefHtml(brief, token) {
  const isPaid = brief.status === "paid";
  const isFtcDone = brief.status === "ftc_verified" || isPaid;
  const isAccepted = brief.status === "brief_sent" || isFtcDone;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Creator Brief: ${escHtml(brief.brand_name)} x ${escHtml(brief.creator_name)} | Marqit</title>
  <link rel="stylesheet" href="/static/styles.css" />
</head>
<body>
  <header class="nav">
    <div class="nav-inner">
      <a href="/" class="brand-mark">
        <svg class="brand-svg" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#111111"/><path d="M8.5 23V11.5L15.5 19L23.5 10" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M23.5 15V23" stroke="#FFFFFF" stroke-opacity="0.42" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cx="23.5" cy="10" r="2.6" fill="#7DFFA8"/></svg>
        <span>Marqit Brief</span>
      </a>
      <span id="brief-status-pill" class="badge ${isFtcDone ? "badge-ship" : "badge-amber"}">${escHtml(brief.status.toUpperCase())} &middot; 0% Fee</span>
    </div>
  </header>
  <main class="container" style="max-width:780px;padding:44px 0 72px;">
    <div class="eyebrow">Two-Way Creator Brief &middot; Zero Login Required</div>
    <h1 style="font-size:clamp(1.9rem,3.4vw,2.75rem);line-height:1.08;margin-bottom:10px;">${escHtml(brief.brand_name)} <span class="g">&times; ${escHtml(brief.creator_name)}</span></h1>
    <p style="color:var(--ink-muted);margin:0 0 24px;">${escHtml(brief.core_why)}</p>

    <div class="card-box" style="margin-bottom:18px;">
      <div class="cell-kicker"><span>Deal Terms &amp; Tracking</span><span class="badge badge-emerald">$${(brief.agreed_total_cents / 100).toFixed(0)} Payout (0% Platform Fee)</span></div>
      <div class="mono" style="font-size:12.5px;display:grid;gap:8px;">
        <div class="receipt-row"><span>Creator Handle</span><strong>${escHtml(brief.creator_handle)} (${escHtml(brief.channel)})</strong></div>
        <div class="receipt-row"><span>Tracked Shortlink</span><strong>${PUBLIC_BASE_URL}/r/${escHtml(brief.short_code)}</strong></div>
        <div class="receipt-row"><span>Unique Promo Code</span><strong>${escHtml(brief.promo_code)}</strong></div>
        <div class="receipt-row" style="border-bottom:none;"><span>Escrow Status</span><strong id="brief-status-text" style="color:var(--status-ok);">${escHtml(brief.status.toUpperCase())}</strong></div>
      </div>
      ${!isAccepted ? `<div style="margin-top:14px;"><button type="button" id="accept-brief-btn" class="btn btn-dark">Accept Brief &amp; Lock $${(brief.agreed_total_cents / 100).toFixed(0)} Scope &check;</button></div>` : ""}
    </div>

    <div class="card-box" style="margin-bottom:18px;">
      <div class="cell-kicker"><span>Suggested 3-Second Hooks (Keep Your Voice)</span><span class="badge badge-neutral">Tested Angles</span></div>
      ${(brief.hooks || []).map((h, i) => `
        <div style="padding:12px 14px;border-radius:12px;border:1px solid var(--line);background:var(--bg-canvas);margin-bottom:10px;">
          <div class="mono" style="font-size:11px;color:var(--ink-muted);">HOOK 0${i + 1} &middot; ${escHtml(h.angle || "Hook")}</div>
          <div style="font-size:14px;margin-top:3px;">"${escHtml(h.opening_3s)}"</div>
        </div>
      `).join("")}
    </div>

    <div class="card-box" id="proof-submit-card">
      <div class="cell-kicker"><span>Submit Live Post &amp; Instant FTC #ad Check</span><span id="ftc-live-badge" class="badge ${isFtcDone ? "badge-ship" : "badge-amber"}">${isFtcDone ? "FTC Verified ✓" : "Include #ad above the fold"}</span></div>
      ${isFtcDone ? `
        <p style="margin:0;color:var(--status-ok);font-size:14px;"><strong>FTC Disclosure Verified &check;</strong> — Your post proof (${escHtml(brief.post_url || "recorded")}) cleared automated compliance and is queued for 0%-fee payout release.</p>
      ` : `
        <form id="creator-proof-form">
          <div class="field-group">
            <label class="field-label" for="cp-url">Published Post URL</label>
            <input id="cp-url" class="field-input mono" type="url" placeholder="https://linkedin.com/posts/..." required />
          </div>
          <div class="field-group">
            <label class="field-label" for="cp-caption">Post Caption / Description (Live FTC #ad Pre-Check)</label>
            <textarea id="cp-caption" class="field-input" rows="3" placeholder="Paste your published caption including #ad or Paid Partnership..." required></textarea>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <span id="cp-msg" class="mono" style="font-size:12px;color:var(--ink-muted);">Standard Stripe/ACH pass-through only · 0% Marqit fee</span>
            <button type="submit" class="btn btn-dark">Submit Proof &amp; Verify FTC #ad &rarr;</button>
          </div>
        </form>
      `}
    </div>
    <div style="text-align:center;margin-top:26px;font-size:12.5px;color:var(--ink-muted);">
      Powered by <a href="/" style="text-decoration:underline;color:var(--ink-primary);">Marqit</a> &middot; Accept 0%-fee creator sponsorships
    </div>
  </main>
  <script>
    (() => {
      const token = ${JSON.stringify(token)};
      const acceptBtn = document.getElementById("accept-brief-btn");
      acceptBtn?.addEventListener("click", async () => {
        acceptBtn.disabled = true;
        const r = await fetch("/api/public/brief/" + encodeURIComponent(token) + "/action", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "accept" })
        });
        if (r.ok) { location.reload(); }
      });
      const cap = document.getElementById("cp-caption");
      const badge = document.getElementById("ftc-live-badge");
      cap?.addEventListener("input", () => {
        const ok = /(#ad\\b|#sponsored\\b|paid partnership)/i.test(cap.value);
        badge.textContent = ok ? "FTC #ad Detected ✓" : "Missing #ad / Paid Partnership";
        badge.className = "badge " + (ok ? "badge-ship" : "badge-amber");
      });
      document.getElementById("creator-proof-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const msg = document.getElementById("cp-msg");
        const r = await fetch("/api/public/brief/" + encodeURIComponent(token) + "/action", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "submit_proof", post_url: document.getElementById("cp-url").value.trim(), post_caption: cap.value }),
        });
        const d = await r.json();
        if (!r.ok) { msg.textContent = d.error || "Verification failed"; msg.style.color = "var(--status-err)"; return; }
        location.reload();
      });
    })();
  </script>
</body>
</html>`;
}

// ---- Zero-Login Client Approval Portal (/review/<token>) ----
function renderClientReviewHtml(reviewMeta, cards, token) {
  const agency = reviewMeta.agency_name || "Marqit Client Portal";
  const approvedCount = cards.filter((c) => c.state === "approved_grace_buffer" || c.state === "executed").length;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Review &amp; Approve: ${escHtml(reviewMeta.brand_name)} | ${escHtml(agency)}</title>
  <link rel="stylesheet" href="/static/styles.css" />
</head>
<body>
  <header class="nav">
    <div class="nav-inner">
      <a href="/" class="brand-mark">
        <svg class="brand-svg" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#111111"/><path d="M8.5 23V11.5L15.5 19L23.5 10" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M23.5 15V23" stroke="#FFFFFF" stroke-opacity="0.42" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cx="23.5" cy="10" r="2.6" fill="#7DFFA8"/></svg>
        <span>${escHtml(agency)}</span>
      </a>
      <span class="badge badge-ship">${approvedCount} / ${cards.length} Approved &middot; Zero-Login Review</span>
    </div>
  </header>
  <main class="container" style="max-width:860px;padding:44px 0 72px;">
    <div class="eyebrow">Client Sign-Off Queue &middot; ${escHtml(reviewMeta.domain)}</div>
    <h1 style="font-size:clamp(1.85rem,3.2vw,2.65rem);line-height:1.08;margin-bottom:8px;">Review queued deliverables for <span class="g">${escHtml(reviewMeta.brand_name)}</span></h1>
    <p style="color:var(--ink-muted);margin:0 0 22px;">Approve ready items in one click or leave a quick edit note. Every approval mints a tamper-evident SHA-256 receipt.</p>

    <div class="card-box" style="margin-bottom:20px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:14px 18px;">
      <label class="mono" for="client-reviewer-name" style="font-size:12px;color:var(--ink-muted);">SIGNING AS:</label>
      <input id="client-reviewer-name" class="dash-input" value="Client Reviewer" style="max-width:260px;" />
      <span class="mono" style="font-size:11.5px;color:var(--ink-muted);">Recorded in workspace SHA-256 receipt chain</span>
    </div>

    <div id="review-cards-stack" style="display:flex;flex-direction:column;gap:16px;">
      ${cards.map((c) => {
        const done = c.state === "approved_grace_buffer" || c.state === "executed";
        const isRej = c.state === "rejected";
        return `
        <article class="card-box" data-review-card="${escHtml(c.id)}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <span class="badge badge-neutral">${escHtml(c.channel)}</span>
              <span class="badge ${done ? "badge-ship" : isRej ? "badge-block" : "badge-amber"}" data-card-status="${escHtml(c.id)}">${done ? "APPROVED ✓" : isRej ? "EDIT REQUESTED" : "AWAITING REVIEW"}</span>
              <span class="badge badge-emerald">Voice ${c.brand_voice_score}/100</span>
            </div>
            <span class="mono" style="font-size:11px;color:var(--ink-muted);">${escHtml(c.skill_slug)}</span>
          </div>
          <h3 style="font-size:19px;margin-bottom:6px;">${escHtml(c.title)}</h3>
          <p style="font-size:13.5px;color:var(--ink-secondary);margin:0 0 12px;">${escHtml(c.summary)}</p>
          <pre class="code-diff" style="margin:0 0 14px;max-height:240px;">${escHtml(c.preview_markdown.replace(/^```[a-z0-9_-]*\n?/gim, "").replace(/\n?```\s*$/gim, "").trim())}</pre>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="btn btn-dark btn-sm" data-rev-act="approve" data-rev-id="${escHtml(c.id)}" ${done ? "disabled" : ""}>${done ? "Approved ✓" : "Approve Deliverable ✓"}</button>
            <input type="text" class="dash-input" id="rev-note-${escHtml(c.id)}" placeholder="Optional feedback or change request..." style="flex:1;min-width:190px;" />
            <button type="button" class="btn btn-ghost btn-sm" data-rev-act="request_edit" data-rev-id="${escHtml(c.id)}">Request Edit</button>
          </div>
          ${c.receipt_hash ? `<div class="mono" style="margin-top:10px;font-size:11px;color:var(--status-ok);">Receipt: ${escHtml(c.receipt_hash.slice(0, 24))}...</div>` : ""}
        </article>`;
      }).join("")}
    </div>
    <div style="text-align:center;margin-top:28px;font-size:12.5px;color:var(--ink-muted);">
      Powered by <a href="/" style="text-decoration:underline;color:var(--ink-primary);">Marqit</a> &middot; Guardrailed GTM Autopilot
    </div>
  </main>
  <script>
    (() => {
      const token = ${JSON.stringify(token)};
      document.querySelectorAll("[data-rev-act]").forEach(btn => {
        btn.addEventListener("click", async () => {
          const id = btn.dataset.revId;
          const act = btn.dataset.revAct;
          const note = document.getElementById("rev-note-" + id)?.value || "";
          const name = document.getElementById("client-reviewer-name")?.value || "Client Reviewer";
          btn.disabled = true;
          const res = await fetch("/api/public/review/" + encodeURIComponent(token) + "/decision", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ card_id: id, action: act, note, client_name: name }),
          });
          if (res.ok) location.reload();
          else btn.disabled = false;
        });
      });
    })();
  </script>
</body>
</html>`;
}

// ---- Printable White-Label Executive Proof Report (/report/<token>) ----
function renderExecutiveReportHtml(rep) {
  const hist = (rep.audit_history || []).slice().reverse();
  const pts = hist.length >= 2
    ? hist.map((h, i) => {
        const x = Math.round((i / Math.max(1, hist.length - 1)) * 420 + 20);
        const y = Math.round(110 - (Math.max(0, Math.min(100, h.aeo_score || 0)) * 0.9));
        return `${x},${y}`;
      }).join(" ")
    : "20,55 440,55";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Executive Proof Report: ${escHtml(rep.brand_name)} | ${escHtml(rep.agency_name || "Marqit")}</title>
  <link rel="stylesheet" href="/static/styles.css" />
  <style>@media print { .no-print { display: none !important; } body { background: #fff; } .card-box { box-shadow: none; break-inside: avoid; } }</style>
</head>
<body>
  <header class="nav no-print">
    <div class="nav-inner">
      <span class="brand-mark">${escHtml(rep.agency_name || "Marqit Executive Report")}</span>
      <div class="nav-actions">
        <button type="button" onclick="window.print()" class="btn btn-dark btn-sm">Print / Save PDF</button>
        <a href="/dashboard" class="btn btn-ghost btn-sm">Back to Workspace</a>
      </div>
    </div>
  </header>
  <main class="container" style="max-width:920px;padding:42px 0 68px;">
    <div class="eyebrow">Executive Growth Proof &middot; ${escHtml(rep.domain)} &middot; ${escHtml(rep.generated_at.slice(0, 10))}</div>
    <h1 style="font-size:clamp(1.9rem,3.4vw,2.8rem);margin-bottom:8px;">${escHtml(rep.brand_name)} <span class="g">Performance &amp; Audit Proof</span></h1>
    <p style="color:var(--ink-muted);margin:0 0 24px;">Prepared by ${escHtml(rep.agency_name || "Marqit")}. Every score and SHA-256 receipt below reflects verified live measurements at 0% platform data/escrow markup.</p>

    <div class="kpi-grid" style="margin-bottom:20px;">
      <div class="kpi-card"><div class="cell-kicker"><span>AEO Technical</span></div><div class="kpi-val">${escHtml(rep.latest_aeo ?? "--")}/100</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">Live citations: ${rep.live_citation_pct != null ? `${rep.live_citation_pct}%` : "Keyless"}</div></div>
      <div class="kpi-card"><div class="cell-kicker"><span>Technical SEO</span></div><div class="kpi-val">${escHtml(rep.latest_seo ?? "--")}/100</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">SPF ${rep.dns?.spf_present ? "✓" : "✗"} · DMARC ${rep.dns?.dmarc_present ? "✓" : "✗"}</div></div>
      <div class="kpi-card"><div class="cell-kicker"><span>Shipped Actions</span></div><div class="kpi-val">${escHtml(rep.shipped_count)}</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">${escHtml(rep.receipts_count)} SHA-256 receipts</div></div>
      <div class="kpi-card"><div class="cell-kicker"><span>Creator Payouts</span></div><div class="kpi-val">$${(Number(rep.creator_payable_cents || 0) / 100).toFixed(0)}</div><div class="mono" style="font-size:11px;color:var(--status-ok);">$0 platform markup (0%)</div></div>
    </div>

    <div class="split-2">
      <div class="card-box">
        <div class="cell-kicker"><span>Longitudinal AEO Score Trajectory (${hist.length} scans)</span></div>
        <svg viewBox="0 0 460 130" style="width:100%;height:130px;background:var(--bg-canvas);border-radius:12px;border:1px solid var(--line);">
          <polyline fill="none" stroke="#157A45" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${pts}" />
        </svg>
        <div class="mono" style="font-size:11.5px;color:var(--ink-muted);margin-top:8px;">Tracked across re-audits from ${escHtml((hist[0]?.timestamp || rep.generated_at).slice(0, 10))} to ${escHtml(rep.generated_at.slice(0, 10))}.</div>
      </div>
      <div class="card-box">
        <div class="cell-kicker"><span>Verified SHA-256 Action Receipts</span></div>
        <div class="mono" style="font-size:11.5px;">
          ${(rep.recent_receipts || []).map((r) => `<div class="receipt-row"><span>${escHtml(r.approver_actor)} (${escHtml(r.gate_verdict)})</span><code>${escHtml(r.receipt_hash.slice(0, 14))}</code></div>`).join("") || `<div style="color:var(--ink-muted);">Approve actions in the Queue to populate cryptographic receipts.</div>`}
        </div>
      </div>
    </div>
  </main>
</body>
</html>`;
}

// ---- Machine-Readable Endpoints ----
function llmsTxtBody() {
  return `# Marqit
> Autonomous Marketing, Go-To-Market (GTM), Answer Engine Optimization (AEO), Technical & Programmatic SEO, Lifecycle, and Creator Ops platform at 0% markup. Available as Cloudflare Edge Cloud and a self-hosted Rust (Edition 2024) binary.

## Core Engines (The Citation Flywheel)
- AI Search / AEO: 14-bot RFC 9309 crawler audit, /llms.txt & Schema.org @graph generators, live BYOK multi-engine prompt probes, exact rational veto scoring.
- Technical & Programmatic SEO: SSRF-safe multi-page crawler (/, /robots.txt, /llms.txt, /sitemap.xml, /pricing, /about, /docs), concrete HTML diffs, honest 5-gram anti-thin comparison page factory.
- 48 Compiled Marketing Skills: Deduplicated across 8 open GTM repositories with deterministic Anti-Slop, Brand Voice, and manual-only Community Copy & Open gates.
- Bring-Your-Own-Creator (BYOC) Ops: Paste any creator handle to score consistency & fair CPM, share public /brief/<token> links, verify FTC #ad automatically, and release payouts at 0% escrow fee.
- Clean-Room Lifecycle Engine: 4 zero-config email blueprints, live DNS SPF/DMARC checks, fail-closed DNC suppression, and RFC 8058 one-click unsubscribe.

## Entry Points & Agent Bootstrap
- Canonical URL: \`${PUBLIC_BASE_URL}/\`
- Free Ungated Multi-Page URL Audit: \`POST ${PUBLIC_BASE_URL}/api/audit/instant\` with \`{"url": "yourcompany.com"}\`
- Shareable Public Audit Report: \`GET ${PUBLIC_BASE_URL}/audit/<domain>\`
- Command Center UI: \`GET ${PUBLIC_BASE_URL}/dashboard\`
- Streamable HTTP MCP Endpoint: \`POST ${PUBLIC_BASE_URL}/mcp\` (JSON-RPC 2.0; \`initialize\`, \`tools/list\`, \`tools/call\`; Tier-2 publish/send/spend locked off by default)
- Pricing: Free Audit & Self-Hosted OSS ($0) | Starter ($79/mo) | Growth Autopilot ($199/mo) | Scale / Agency ($499/mo) — BYOK unmetered at $0 platform fee.
`;
}

function llmsFullTxtBody() {
  return `${llmsTxtBody()}
## Universal Business Coverage (Age of AI Agents)
- SaaS & Software: Unblocks OAI-SearchBot/PerplexityBot/Claude-SearchBot, emits SoftwareApplication + FAQPage JSON-LD, stages grounded X-vs-Y comparison pages, and exposes GitHub CI regression gates.
- E-Commerce & DTC: Emits OnlineStore/Product JSON-LD, Shopify/WooCommerce copy-paste AI Head Snippets, /llms-full.txt product & return truth, and 0%-fee creator UGC briefs with automated FTC #ad verification.
- Local & Multi-Location Services: Emits LocalBusiness JSON-LD, appointment/contact cues, hallucination-proof service summaries, and white-label Executive Proof PDFs.
- Agencies & B2B Consulting: Zero-login white-label client approval portals (/review/<token>), printable Executive Proof reports (/report/<token>), live competitor battle matrices, and Slack/Zapier webhook alerts.

## Agentic Web Discovery & Live Verification Endpoints
- Full Knowledge Base: \`GET ${PUBLIC_BASE_URL}/llms-full.txt\`
- Agent Discovery Manifest: \`GET ${PUBLIC_BASE_URL}/.well-known/ai-business.json\`
- Live Head-to-Head Competitor AI Battle: \`POST ${PUBLIC_BASE_URL}/api/public/compare\` with \`{"your_url":"a.com","competitor_url":"b.com"}\`
- Embeddable Live Verification Shield: \`GET ${PUBLIC_BASE_URL}/badge/<domain>.svg\`
- Dynamic Social Scorecard SVG: \`GET ${PUBLIC_BASE_URL}/og/<domain>.svg\`
`;
}

function aiBusinessJsonBody() {
  return {
    schema_version: "1.0",
    name: "Marqit",
    domain: "marqit.si",
    canonical_url: `${PUBLIC_BASE_URL}/`,
    business_category: "AI Search (AEO), Technical SEO, Creator Ops & Autonomous GTM Operating System",
    summary: "Drop one URL to audit what AI agents see, ship a 6-file Agentic Web Readiness Kit, beat competitors in AI answers, run 0%-fee creator ops, and automate GTM with human guardrails.",
    agent_discovery: {
      llms_txt: `${PUBLIC_BASE_URL}/llms.txt`,
      llms_full_txt: `${PUBLIC_BASE_URL}/llms-full.txt`,
      mcp_endpoint: `${PUBLIC_BASE_URL}/mcp`,
      instant_audit_api: `${PUBLIC_BASE_URL}/api/audit/instant`,
      compare_domains_api: `${PUBLIC_BASE_URL}/api/public/compare`,
      live_badge_svg_template: `${PUBLIC_BASE_URL}/badge/{domain}.svg`,
    },
    pricing: {
      currency: "USD",
      tiers: [
        { name: "Free & Self-Hosted", price_monthly: 0, includes: "Ungated multi-page audit, 6-file Agentic Kit, BYOK probes ($0 fee), self-hosted Rust binary" },
        { name: "Cloud Starter", price_monthly: 79, includes: "1 cloud workspace, 48 playbooks, L1/L2 guardrails, weekly crawl & DNS monitoring" },
        { name: "Growth Autopilot", price_monthly: 199, includes: "3 workspaces, opt-in L3 Autopilot, 0%-fee BYOC creator ops, Slack/Zapier webhooks, MCP" },
        { name: "Scale / Agency", price_monthly: 499, includes: "10 client workspaces, zero-login client portals, white-label Executive Proof PDFs, competitor matrices" },
      ],
      platform_data_markup_pct: 0,
      creator_escrow_markup_pct: 0,
    },
  };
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
  <url><loc>${PUBLIC_BASE_URL}/leaderboard</loc><priority>0.9</priority></url>
  <url><loc>${PUBLIC_BASE_URL}/dashboard</loc><priority>0.8</priority></url>
  <url><loc>${PUBLIC_BASE_URL}/llms.txt</loc><priority>0.7</priority></url>
  <url><loc>${PUBLIC_BASE_URL}/llms-full.txt</loc><priority>0.7</priority></url>
</urlset>`;
}

// ---- Streamable HTTP MCP Handler (JSON-RPC 2.0) ----
async function handleMcp(env, session, request) {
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
        serverInfo: { name: "marqit-edge", version: "0.2.0" },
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
            description: "Run SSRF-safe multi-page crawl, Brand DNA extraction, 14-bot AEO audit, DNS SPF/DMARC check, and SEO diffing.",
            inputSchema: { type: "object", properties: { url: { type: "string" } }, required: ["url"] },
          },
          {
            name: "gtm.list_skills",
            description: "List all 48 compiled marketing skills across 8 pillars with keyless readiness and license lineage.",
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
            description: "Run deterministic Anti-Slop, Brand Voice, and platform compliance checks on draft text.",
            inputSchema: { type: "object", properties: { workspace_id: { type: "string" }, channel: { type: "string" }, text: { type: "string" } }, required: ["workspace_id", "text"] },
          },
          {
            name: "gtm.xray_agent_view",
            description: "Inspect what AI agents actually see on a URL: buying signals, JS-blindness risk, hallucination risks, letter grade, and universal JSON-LD/llms.txt snippet.",
            inputSchema: { type: "object", properties: { url: { type: "string" } }, required: ["url"] },
          },
          {
            name: "gtm.compare_domains",
            description: "Run a live side-by-side AI search & Agentic Readiness battle between two domains and return the 3 highest-impact moves to win.",
            inputSchema: { type: "object", properties: { your_url: { type: "string" }, competitor_url: { type: "string" } }, required: ["your_url", "competitor_url"] },
          },
          {
            name: "seo.deep_site_crawl",
            description: "Run a multi-page BFS technical SEO crawl (broken links, orphans, duplicate titles/H1s, link graph, CWV telemetry).",
            inputSchema: { type: "object", properties: { url: { type: "string" }, max_pages: { type: "number" } }, required: ["url"] },
          },
          {
            name: "seo.optimize_content",
            description: "Score a draft against buyer search intent, semantic entities, heading structure, and keyword cannibalization.",
            inputSchema: { type: "object", properties: { workspace_id: { type: "string" }, query: { type: "string" }, draft: { type: "string" } }, required: ["workspace_id", "query"] },
          },
          {
            name: "seo.compile_pseo_batch",
            description: "Compile a safe anti-thin programmatic SEO batch (comparison, alternatives, integrations, local, glossary) gated by 5-gram overlap.",
            inputSchema: { type: "object", properties: { workspace_id: { type: "string" }, playbook: { type: "string" }, targets: { type: "array", items: { type: "string" } } }, required: ["workspace_id"] },
          },
          {
            name: "aeo.grade_rag_passages",
            description: "Split a live URL into RAG retrieval chunks, score citation extractability, and generate 45-60w Answer Capsules.",
            inputSchema: { type: "object", properties: { url: { type: "string" } }, required: ["url"] },
          },
          {
            name: "aeo.reverse_engineer_citations",
            description: "Classify AI answer citation sources (Owned, Competitor, Reddit, YouTube, G2) and generate cross-suite hijack plays.",
            inputSchema: { type: "object", properties: { workspace_id: { type: "string" } }, required: ["workspace_id"] },
          },
          {
            name: "gtm.full_deliverability_audit",
            description: "Audit live SPF, DMARC, 8 DKIM selectors, MX provider, BIMI, and safe cold send caps for a sending domain.",
            inputSchema: { type: "object", properties: { domain: { type: "string" } }, required: ["domain"] },
          },
          {
            name: "gtm.scan_account_signals",
            description: "Qualify a target company before enrichment: detect ATS hiring boards, AEO/DNS gaps, stack, ICP score, and draft a <65w proof opener.",
            inputSchema: { type: "object", properties: { workspace_id: { type: "string" }, url: { type: "string" } }, required: ["url"] },
          },
          {
            name: "connectors.preview_github_pr",
            description: "Generate a dry-run GitHub Pull Request plan (branch, 5 Agentic Kit files, PR checklist) for any workspace repository.",
            inputSchema: { type: "object", properties: { workspace_id: { type: "string" }, owner: { type: "string" }, repo: { type: "string" }, base_branch: { type: "string" } }, required: ["workspace_id", "owner", "repo"] },
          },
          {
            name: "agency.portfolio_rollup",
            description: "Aggregate AEO, SEO, Deliverability, AI Referrals, and Open Pipeline across all client workspaces in the current session.",
            inputSchema: { type: "object", properties: {} },
          },
          {
            name: "aeo.validate_robots_and_schema",
            description: "Validate any robots.txt against 14 AI/search crawlers (RFC 9309) and lint Schema.org JSON-LD @graph & FAQPage structure.",
            inputSchema: { type: "object", properties: { robots_txt: { type: "string" }, json_ld: { type: "string" } } },
          },
          {
            name: "public.ai_readiness_leaderboard",
            description: "Read the live Marqit Public AI-Era Readiness Leaderboard ranked by composite AEO, X-Ray, and Technical SEO scores.",
            inputSchema: { type: "object", properties: { limit: { type: "number" } } },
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
        const res = await runInstantAudit(env, session, args.url);
        if (res.error) throw new Error(res.error);
        data = res.bundle;
      } else if (toolName === "gtm.list_queue") {
        const ws = await loadSessionWorkspace(env, session, args.workspace_id);
        if (!ws) throw new Error("workspace not found");
        data = ws.action_cards;
      } else if (toolName === "gtm.run_skill_draft") {
        const ws = await loadSessionWorkspace(env, session, args.workspace_id);
        if (!ws) throw new Error("workspace not found");
        const card = await buildSkillCard(args.slug, ws.brand_dna, ws.latest_audit, 1);
        if (!card) throw new Error(`unknown skill: ${args.slug}`);
        ws.action_cards = [card, ...ws.action_cards];
        await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
        data = card;
      } else if (toolName === "gtm.lint_copy") {
        const ws = await loadSessionWorkspace(env, session, args.workspace_id);
        if (!ws) throw new Error("workspace not found");
        data = evaluateArtifact(ws.brand_dna, args.channel || "seo", "cms_draft_write", args.text || "");
      } else if (toolName === "gtm.xray_agent_view") {
        const res = await runInstantAudit(env, session, args.url);
        if (res.error) throw new Error(res.error);
        data = {
          domain: res.bundle.domain,
          brand_name: res.bundle.brand_dna.brand_name,
          category: res.bundle.brand_dna.category,
          aeo_technical_score: res.bundle.aeo.technical_score,
          agent_xray: res.bundle.agent_xray,
          badge_url: res.bundle.badge_url,
        };
      } else if (toolName === "gtm.compare_domains") {
        data = await runHeadToHeadCompare(args.your_url, args.competitor_url, env);
      } else if (toolName === "seo.deep_site_crawl") {
        data = await runDeepSiteCrawl(args.url, normalizeAndCheckUrl, args.max_pages || 12);
      } else if (toolName === "seo.optimize_content") {
        const ws = await loadSessionWorkspace(env, session, args.workspace_id);
        if (!ws) throw new Error("workspace not found");
        data = optimizeContentForQuery(args.query, args.draft || "", ws.brand_dna, ws.deep_crawl);
      } else if (toolName === "seo.compile_pseo_batch") {
        const ws = await loadSessionWorkspace(env, session, args.workspace_id);
        if (!ws) throw new Error("workspace not found");
        data = compilePseoBatch(ws.brand_dna, args.playbook || "comparison", args.targets || [], (a, b) => compute5GramOverlapPct([a, b]));
      } else if (toolName === "aeo.grade_rag_passages") {
        const chk = normalizeAndCheckUrl(args.url);
        if (chk.error) throw new Error(chk.error);
        const r = await fetch(chk.url, { headers: { "User-Agent": "Marqit-RAG-Grader/2.0" }, signal: AbortSignal.timeout(4000) });
        const html = r.ok ? (await r.text()).slice(0, 180000) : "";
        const meta = parseHtmlMetadata(html, chk.domain, chk.origin);
        data = gradeRagPassages(html, chk.domain, meta.brandName, meta.description || meta.h1 || "");
      } else if (toolName === "aeo.reverse_engineer_citations") {
        const ws = await loadSessionWorkspace(env, session, args.workspace_id);
        if (!ws) throw new Error("workspace not found");
        data = reverseEngineerCitations(ws.latest_audit?.aeo?.live_probe_results || [], ws.brand_dna);
      } else if (toolName === "gtm.full_deliverability_audit") {
        data = await runFullDeliverabilityAudit(args.domain);
      } else if (toolName === "gtm.scan_account_signals") {
        const ws = args.workspace_id ? await loadSessionWorkspace(env, session, args.workspace_id) : null;
        data = await scanAccountSignalsLive(args.url, ws?.brand_dna || {}, normalizeAndCheckUrl, parseHtmlMetadata);
      } else if (toolName === "connectors.preview_github_pr") {
        const ws = await loadSessionWorkspace(env, session, args.workspace_id);
        if (!ws) throw new Error("workspace not found");
        const aeo = ws.latest_audit?.aeo || {};
        const dom = ws.brand_dna?.domain || "site";
        data = await executeGitHubFixPr({
          owner: args.owner,
          repo: args.repo,
          baseBranch: args.base_branch || "main",
          token: "",
          domain: dom,
          dryRun: true,
          filesMap: {
            "robots.txt": aeo.generated_robots_patch || "",
            "llms.txt": aeo.generated_llms_txt || "",
            "llms-full.txt": aeo.generated_llms_full_txt || "",
            "ai-business.json": JSON.stringify(aeo.generated_ai_business_json || {}, null, 2),
            "marqit-aeo-check.yml": buildGithubActionYaml(dom),
          },
        });
      } else if (toolName === "agency.portfolio_rollup") {
        const idx = await ensureSessionWorkspace(env, session);
        data = await buildAgencyPortfolioRollup(env, idx, (id) => loadSessionWorkspace(env, session, id));
      } else if (toolName === "aeo.validate_robots_and_schema") {
        data = validateRobotsAndSchema(args.robots_txt || "", args.json_ld || "", evaluateRobotsMatrix);
      } else if (toolName === "public.ai_readiness_leaderboard") {
        const lb = (await kvGetJson(env, "sys:leaderboard")) || [];
        data = { count: lb.length, leaderboard: lb.slice(0, Math.min(50, Number(args.limit || 20))) };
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

    const session = resolveSession(request);
    const respond = (res) => attachSessionCookie(res, session, url);

    // Machine-readable AEO / SEO & Health endpoints
    if (method === "GET" && pathname === "/health") {
      return jsonRes({
        status: "ok",
        service: "marqit",
        engine: "marqit-edge",
        rust_self_host_available: true,
        session_isolation: true,
        skills_compiled: SKILL_CATALOG.length,
        timestamp: new Date().toISOString(),
      });
    }
    if (method === "GET" && pathname === "/llms.txt") {
      return textRes(llmsTxtBody(), "text/markdown; charset=utf-8");
    }
    if (method === "GET" && pathname === "/llms-full.txt") {
      return textRes(llmsFullTxtBody(), "text/markdown; charset=utf-8");
    }
    if (method === "GET" && pathname === "/.well-known/ai-business.json") {
      return jsonRes(aiBusinessJsonBody());
    }
    if (method === "GET" && pathname === "/robots.txt") {
      return textRes(robotsTxtBody(), "text/plain; charset=utf-8");
    }
    if (method === "GET" && pathname === "/sitemap.xml") {
      return textRes(sitemapXmlBody(), "application/xml; charset=utf-8");
    }
    if (method === "GET" && pathname === "/beacon.js") {
      return new Response(renderAiBeaconScript(PUBLIC_BASE_URL), {
        status: 200,
        headers: {
          "Content-Type": "application/javascript; charset=utf-8",
          "Cache-Control": "public, max-age=300",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }
    if (method === "OPTIONS" && pathname === "/api/t/beacon") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }
    if (method === "POST" && pathname === "/api/t/beacon") {
      const cors = { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json; charset=utf-8" };
      let body;
      try {
        body = await request.json();
      } catch {
        return new Response(JSON.stringify({ ok: false }), { status: 400, headers: cors });
      }
      const wsId = String(body.workspace_id || "").trim();
      const ws = wsId ? await kvGetJson(env, `ws:${wsId}`) : null;
      if (!ws) return new Response(JSON.stringify({ ok: false, error: "workspace_not_found" }), { status: 404, headers: cors });
      const engine = detectAiReferrer(body.referrer || "");
      const beacon = ws.ai_beacon || { total_ai_visits: 0, total_pageviews: 0, conversions: 0, attributed_usd: 0, by_engine: {}, recent_events: [] };
      beacon.total_pageviews = (beacon.total_pageviews || 0) + 1;
      if (engine) {
        beacon.total_ai_visits = (beacon.total_ai_visits || 0) + 1;
        beacon.by_engine = beacon.by_engine || {};
        beacon.by_engine[engine] = (beacon.by_engine[engine] || 0) + 1;
      }
      const valUsd = Math.max(0, Number(body.value_usd || 0));
      if (body.event && body.event !== "pageview") {
        beacon.conversions = (beacon.conversions || 0) + 1;
        beacon.attributed_usd = (beacon.attributed_usd || 0) + valUsd;
      }
      beacon.recent_events = [
        {
          event: String(body.event || "pageview").slice(0, 32),
          path: String(body.path || "/").slice(0, 120),
          ai_engine: engine || "Direct / Search",
          value_usd: valUsd,
          at: new Date().toISOString(),
        },
        ...(beacon.recent_events || []),
      ].slice(0, 20);
      ws.ai_beacon = beacon;
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return new Response(JSON.stringify({ ok: true, ai_engine: engine, total_ai_visits: beacon.total_ai_visits }), { status: 200, headers: cors });
    }

    // Live Public AI-Era Readiness Index & Leaderboard
    if (method === "GET" && pathname === "/leaderboard") {
      const entries = (await kvGetJson(env, "sys:leaderboard")) || [];
      return new Response(renderLeaderboardHtml(entries, PUBLIC_BASE_URL), {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=60" },
      });
    }
    if (method === "GET" && pathname === "/api/public/leaderboard") {
      const entries = (await kvGetJson(env, "sys:leaderboard")) || [];
      return jsonRes({ count: entries.length, entries });
    }

    // Embeddable Live AI-Readiness Verification Shield: GET /badge/<domain>.svg
    const badgeSvgM = pathname.match(/^\/badge\/([^/]+)\.svg$/);
    if (method === "GET" && badgeSvgM) {
      const targetDomain = decodeURIComponent(badgeSvgM[1]).toLowerCase().replace(/^www\./, "");
      let snap = await kvGetJson(env, `pub_audit:${targetDomain}`);
      if (!snap) {
        const res = await runInstantAudit(env, session, targetDomain);
        if (!res.error) snap = await kvGetJson(env, `pub_audit:${res.bundle.domain}`);
      }
      return new Response(renderBadgeSvg(targetDomain, snap), {
        status: 200,
        headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=300" },
      });
    }

    // Public Shareable Audit Permalink: GET /audit/<domain>
    const pubAuditM = pathname.match(/^\/audit\/([^/]+)$/);
    if (method === "GET" && pubAuditM) {
      const targetDomain = decodeURIComponent(pubAuditM[1]).toLowerCase().replace(/^www\./, "");
      let snap = await kvGetJson(env, `pub_audit:${targetDomain}`);
      if (!snap) {
        const res = await runInstantAudit(env, session, targetDomain);
        if (res.error) return textRes(`Invalid domain: ${res.error}`, "text/plain; charset=utf-8");
        snap = await kvGetJson(env, `pub_audit:${res.bundle.domain}`);
      }
      if (!snap) return new Response("Audit report not found", { status: 404 });
      return respond(new Response(renderPublicAuditHtml(snap), {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=120" },
      }));
    }

    // Dynamic Vector Scorecard SVG: GET /og/<domain>.svg
    const ogSvgM = pathname.match(/^\/og\/([^/]+)\.svg$/);
    if (method === "GET" && ogSvgM) {
      const targetDomain = decodeURIComponent(ogSvgM[1]).toLowerCase().replace(/^www\./, "");
      let snap = await kvGetJson(env, `pub_audit:${targetDomain}`);
      if (!snap) {
        const res = await runInstantAudit(env, session, targetDomain);
        if (res.error) return new Response("Invalid domain", { status: 400 });
        snap = await kvGetJson(env, `pub_audit:${res.bundle.domain}`);
      }
      if (!snap) return new Response("Not found", { status: 404 });
      return new Response(renderOgScorecardSvg(snap), {
        status: 200,
        headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=300" },
      });
    }

    // Zero-Login Client Approval Portal: GET /review/<token>
    const pubRevM = pathname.match(/^\/review\/([^/]+)$/);
    if (method === "GET" && pubRevM) {
      const token = decodeURIComponent(pubRevM[1]);
      const rev = await kvGetJson(env, `pub_review:${token}`);
      if (!rev) return new Response("Client review link not found or expired.", { status: 404 });
      const ws = await kvGetJson(env, `ws:${rev.workspace_id}`);
      if (!ws) return new Response("Workspace not found.", { status: 404 });
      const allowed = new Set(rev.card_ids || []);
      const cards = (ws.action_cards || []).filter((c) => allowed.has(c.id));
      return new Response(renderClientReviewHtml(rev, cards, token), {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
      });
    }

    // Zero-Login Client Portal Decision API
    const pubRevActM = pathname.match(/^\/api\/public\/review\/([^/]+)\/decision$/);
    if (method === "POST" && pubRevActM) {
      const token = decodeURIComponent(pubRevActM[1]);
      const rev = await kvGetJson(env, `pub_review:${token}`);
      if (!rev) return jsonRes({ error: "Review link expired" }, 404);
      const ws = await kvGetJson(env, `ws:${rev.workspace_id}`);
      if (!ws) return jsonRes({ error: "Workspace not found" }, 404);
      const body = await request.json();
      if (!(rev.card_ids || []).includes(body.card_id)) {
        return jsonRes({ error: "Card not included in this review link" }, 403);
      }
      const card = (ws.action_cards || []).find((c) => c.id === body.card_id);
      if (!card) return jsonRes({ error: "Card not found" }, 404);
      const clientName = String(body.client_name || "Client").slice(0, 48);
      if (body.action === "approve") {
        card.state = "approved_grace_buffer";
        card.execute_after = new Date(Date.now() + (ws.policy?.grace_buffer_secs || 45) * 1000).toISOString();
        await appendReceipt(ws, card, `client_portal:${clientName}`);
      } else if (body.action === "request_edit") {
        card.state = "rejected";
        card.rejection_reason = `${clientName}: ${String(body.note || "Requested edits").slice(0, 180)}`;
        if (body.note && String(body.note).trim().length >= 4) {
          ws.brand_dna.learned_rules = [
            { rule: `Client feedback: ${String(body.note).trim().slice(0, 140)}`, source: `client:${clientName}`, added_at: new Date().toISOString() },
            ...(ws.brand_dna.learned_rules || []),
          ].slice(0, 15);
        }
      } else {
        return jsonRes({ error: "Invalid review action" }, 400);
      }
      card.updated_at = new Date().toISOString();
      if (ws.webhooks?.url && (ws.webhooks.events || []).includes("client_review")) {
        await dispatchWorkspaceWebhook(ws, "client_review", {
          summary: `${clientName} marked "${card.title}" as ${body.action}`,
          card_id: card.id,
          state: card.state,
        });
      }
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return jsonRes({ ok: true, card_id: card.id, state: card.state, receipt_hash: card.receipt_hash });
    }

    // Printable White-Label Executive Proof Report: GET /report/<token>
    const pubRepM = pathname.match(/^\/report\/([^/]+)$/);
    if (method === "GET" && pubRepM) {
      const token = decodeURIComponent(pubRepM[1]);
      const rep = await kvGetJson(env, `pub_report:${token}`);
      if (!rep) return new Response("Executive report not found or expired.", { status: 404 });
      return new Response(renderExecutiveReportHtml(rep), {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
      });
    }

    // Printable Consolidated Single-Vendor Creator Invoice: GET /invoice/<token>
    const pubInvM = pathname.match(/^\/invoice\/([^/]+)$/);
    if (method === "GET" && pubInvM) {
      const token = decodeURIComponent(pubInvM[1]);
      const inv = await kvGetJson(env, `pub_invoice:${token}`);
      if (!inv) return new Response("Creator invoice not found or expired.", { status: 404 });
      return new Response(renderConsolidatedInvoiceHtml(inv), {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
      });
    }

    // Zero-Code Hosted Agentic Web Proxy: GET /proxy/<domain>/<file>
    // Lets Shopify / Webflow / Wix / Squarespace businesses host llms.txt, llms-full.txt, ai-business.json & schema.jsonld with zero server access!
    const proxyM = pathname.match(/^\/proxy\/([^/]+)\/(llms\.txt|llms-full\.txt|ai-business\.json|schema\.jsonld)$/);
    if (method === "GET" && proxyM) {
      const targetDomain = decodeURIComponent(proxyM[1]).toLowerCase().replace(/^www\./, "");
      const file = proxyM[2];
      let snap = await kvGetJson(env, `pub_audit:${targetDomain}`);
      if (!snap) {
        const res = await runInstantAudit(env, session, targetDomain);
        if (res.error) return new Response(`Invalid domain: ${res.error}`, { status: 400 });
        snap = await kvGetJson(env, `pub_audit:${res.bundle.domain}`);
      }
      if (!snap) return new Response("Domain snapshot not found", { status: 404 });
      const corsHeaders = { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" };
      if (file === "llms.txt") {
        return new Response(snap.aeo?.generated_llms_txt || `# ${snap.brand_name}\n> ${snap.one_liner}\n`, {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "text/markdown; charset=utf-8" },
        });
      }
      if (file === "llms-full.txt") {
        return new Response(snap.aeo?.generated_llms_full_txt || snap.aeo?.generated_llms_txt || `# ${snap.brand_name}\n`, {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "text/markdown; charset=utf-8" },
        });
      }
      if (file === "ai-business.json") {
        const body = snap.aeo?.generated_ai_business_json || { schema_version: "1.0", name: snap.brand_name, domain: snap.domain, summary: snap.one_liner };
        return new Response(JSON.stringify(body, null, 2), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
        });
      }
      const schema = snap.aeo?.generated_jsonld || { "@context": "https://schema.org", "@type": "Organization", name: snap.brand_name, url: `https://${snap.domain}/` };
      return new Response(JSON.stringify(schema, null, 2), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/ld+json; charset=utf-8" },
      });
    }

    // Public Shareable Creator Brief: GET /brief/<token> & Two-Way Actions
    const pubBriefM = pathname.match(/^\/brief\/([^/]+)$/);
    if (method === "GET" && pubBriefM) {
      const token = decodeURIComponent(pubBriefM[1]);
      const brief = await kvGetJson(env, `pub_brief:${token}`);
      if (!brief) {
        return new Response("Creator brief link not found or expired.", { status: 404 });
      }
      return new Response(renderPublicBriefHtml(brief, token), {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
      });
    }

    const pubBriefActM = pathname.match(/^\/api\/public\/brief\/([^/]+)\/action$/);
    if (method === "POST" && pubBriefActM) {
      const token = decodeURIComponent(pubBriefActM[1]);
      const brief = await kvGetJson(env, `pub_brief:${token}`);
      if (!brief) return jsonRes({ error: "Brief link expired" }, 404);
      const body = await request.json();
      const ws = brief.workspace_id ? await kvGetJson(env, `ws:${brief.workspace_id}`) : null;
      const deal = ws ? (ws.creator_deals || []).find((d) => d.id === brief.deal_id) : null;

      if (body.action === "accept") {
        brief.status = "brief_sent";
        if (deal && deal.status === "booked") {
          deal.status = "brief_sent";
          deal.updated_at = new Date().toISOString();
        }
      } else if (body.action === "submit_proof") {
        const caption = String(body.post_caption || "");
        const postUrl = String(body.post_url || "").trim();
        if (!/(#ad\b|#sponsored\b|paid partnership)/i.test(caption)) {
          return jsonRes({ error: "FTC Disclosure Gate Blocked: include #ad, #sponsored, or Paid Partnership above the fold." }, 409);
        }
        brief.status = "ftc_verified";
        brief.post_url = postUrl;
        if (deal) {
          deal.status = "ftc_verified";
          deal.ftc_verified = true;
          deal.post_url = postUrl;
          deal.updated_at = new Date().toISOString();
        }
      } else {
        return jsonRes({ error: "Unsupported creator brief action" }, 400);
      }
      await kvPutJson(env, `pub_brief:${token}`, brief, 86400 * 30);
      if (ws) {
        if (brief.status === "ftc_verified" && ws.webhooks?.url && (ws.webhooks.events || []).includes("ftc_verified")) {
          await dispatchWorkspaceWebhook(ws, "ftc_verified", {
            summary: `${brief.creator_handle} passed automated FTC #ad disclosure check (${brief.post_url || "link recorded"})`,
            deal_id: brief.deal_id,
          });
        }
        await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      }
      return jsonRes({ ok: true, status: brief.status });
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
        const existing = (ws.dnc || []).map((d) => (typeof d === "string" ? { email: d, channel: "email", reason: "manual", added_at: ws.brand_dna?.updated_at } : d));
        if (!existing.some((d) => d.email === email)) {
          existing.unshift({ email, channel: "email", reason: "unsubscribed_rfc8058", added_at: new Date().toISOString() });
        }
        ws.dnc = existing;
        await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      }
      const safeEmail = escHtml(email);
      return new Response(
        `<!doctype html><html><body style="font-family:Inter,sans-serif;max-width:520px;margin:64px auto;"><h2>Unsubscribed</h2><p><code>${safeEmail}</code> has been recorded in the fail-closed suppression registry immediately.</p></body></html>`,
        { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }

    // Streamable HTTP MCP Endpoint
    if (method === "POST" && pathname === "/mcp") {
      return respond(await handleMcp(env, session, request));
    }

    // Public Live Head-to-Head Dual-Domain AI Battle (You vs. Competitor)
    if (method === "POST" && pathname === "/api/public/compare") {
      let body;
      try {
        body = await request.json();
      } catch {
        return jsonRes({ error: "Invalid JSON body" }, 400);
      }
      try {
        const battle = await runHeadToHeadCompare(body.your_url, body.competitor_url, env);
        return respond(jsonRes(battle));
      } catch (err) {
        return respond(jsonRes({ error: err.message || "Comparison failed" }, 400));
      }
    }

    // Public Creator Handle Preview Scorer (for Landing Page interactive BYOC widget)
    if (method === "POST" && pathname === "/api/public/score-creator") {
      let body;
      try {
        body = await request.json();
      } catch {
        return jsonRes({ error: "Invalid JSON body" }, 400);
      }
      try {
        const scored = await analyzeCustomCreator(body, { domain: body.domain || "yourcompany.com", category: body.category || "B2B SaaS" });
        return respond(jsonRes(scored));
      } catch (err) {
        return jsonRes({ error: err.message }, 400);
      }
    }

    // Instant Multi-Page URL Audit
    if (method === "POST" && pathname === "/api/audit/instant") {
      let body;
      try {
        body = await request.json();
      } catch {
        return jsonRes({ error: "Invalid JSON body" }, 400);
      }
      const res = await runInstantAudit(env, session, body.url);
      if (res.error) return respond(jsonRes({ error: res.error, code: res.code }, res.status || 400));
      return respond(jsonRes(res.bundle));
    }

    // Session-Scoped Workspaces & Skills
    if (method === "GET" && pathname === "/api/v1/workspaces") {
      const index = await ensureSessionWorkspace(env, session);
      return respond(jsonRes(index));
    }
    if (method === "GET" && pathname === "/api/v1/skills") {
      return respond(jsonRes(SKILL_CATALOG));
    }

    // Workspace Overview (includes computed multi-touch attribution & full 15-prompt AEO panel)
    const wsOverviewM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/overview$/);
    if (method === "GET" && wsOverviewM) {
      const ws = await loadSessionWorkspace(env, session, wsOverviewM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      ws.dnc = (ws.dnc || []).map((d) =>
        typeof d === "string" ? { email: d, channel: "email", reason: "manual", added_at: ws.brand_dna?.updated_at } : d
      );
      ws.action_cards = (ws.action_cards || []).map((c) =>
        c.preview_markdown != null ? c : { ...c, preview_markdown: String(c.preview_payload?.body || "") }
      );
      ws.attribution = computeAttributionSummary(ws);
      const customPrompts = Array.isArray(ws.custom_aeo_prompts) ? ws.custom_aeo_prompts : [];
      ws.full_aeo_prompts = [...customPrompts, ...compileFullAeoPromptPanel(ws.brand_dna)];
      ws.citations_analysis = reverseEngineerCitations(ws.latest_audit?.aeo?.live_probe_results || [], ws.brand_dna);
      ws.hallucination_firewall = detectHallucinationDrift(ws.latest_audit?.aeo?.live_probe_results || [], ws.brand_dna, ws.latest_audit);
      return respond(jsonRes(ws));
    }

    // Export Full 6-File Agentic Web Readiness Kit + CMS Install Guides
    const wsExportM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/export\/aeo-kit$/);
    if (method === "GET" && wsExportM) {
      const ws = await loadSessionWorkspace(env, session, wsExportM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const aeo = ws.latest_audit?.aeo || {};
      const xray = ws.latest_audit?.agent_xray || {};
      const domain = ws.brand_dna?.domain || "site";
      const ghAction = buildGithubActionYaml(domain);
      const llmsFull = aeo.generated_llms_full_txt || buildLlmsFullTxt({
        brandName: ws.brand_dna?.brand_name || domain,
        category: ws.brand_dna?.category || "Business",
        h1: ws.brand_dna?.one_liner,
        h2Samples: [],
        stack: ws.brand_dna?.detected_stack || [],
        bodyPreview: ws.brand_dna?.one_liner || "",
      }, domain, ws.brand_dna?.one_liner || "", ws.latest_audit?.seo?.crawled_pages || [], ws.latest_audit?.dns || {});
      const aiManifest = aeo.generated_ai_business_json || buildAiBusinessManifest({
        brandName: ws.brand_dna?.brand_name || domain,
        category: ws.brand_dna?.category || "Business",
        verticalKey: ws.brand_dna?.vertical_key || "saas",
        stack: ws.brand_dna?.detected_stack || [],
      }, domain, ws.brand_dna?.one_liner || "", ws.latest_audit?.seo?.crawled_pages || []);
      const files = {
        "robots.txt": aeo.generated_robots_patch || "",
        "llms.txt": aeo.generated_llms_txt || "",
        "llms-full.txt": llmsFull,
        "ai-business.json": JSON.stringify(aiManifest, null, 2),
        "schema.jsonld": JSON.stringify(aeo.generated_jsonld || {}, null, 2),
        "marqit-aeo-check.yml": ghAction,
        "MARQIT_PATCH.md": `# Marqit 6-File Agentic Web Readiness Kit for ${domain}\n\n1. Update \`/robots.txt\` to allow live AI search crawlers (\`OAI-SearchBot\`, \`PerplexityBot\`, \`Claude-SearchBot\`).\n2. Publish \`/llms.txt\` (concise index) and \`/llms-full.txt\` (complete factual knowledge base) at your site root.\n3. Publish \`/.well-known/ai-business.json\` for autonomous shopping/booking agent discovery.\n4. Embed \`schema.jsonld\` inside \`<script type="application/ld+json">\` on your homepage.\n5. Drop \`.github/workflows/marqit-aeo-check.yml\` into your repo to block future noindex/crawler regressions.\n\n## robots.txt\n\`\`\`txt\n${aeo.generated_robots_patch || ""}\n\`\`\`\n\n## llms.txt\n\`\`\`markdown\n${aeo.generated_llms_txt || ""}\n\`\`\`\n\n## llms-full.txt\n\`\`\`markdown\n${llmsFull}\n\`\`\`\n\n## .well-known/ai-business.json\n\`\`\`json\n${JSON.stringify(aiManifest, null, 2)}\n\`\`\`\n\n## schema.jsonld\n\`\`\`json\n${JSON.stringify(aeo.generated_jsonld || {}, null, 2)}\n\`\`\`\n\n## .github/workflows/marqit-aeo-check.yml\n\`\`\`yaml\n${ghAction}\`\`\`\n`,
      };
      return respond(jsonRes({
        domain,
        detected_cms: xray.detected_cms || "Custom / HTML",
        badge_url: `${PUBLIC_BASE_URL}/badge/${encodeURIComponent(domain)}.svg`,
        universal_meta_snippet: xray.universal_meta_snippet || "",
        install_guides: buildCmsInstallGuides(domain),
        files,
      }));
    }

    // Configure & Test Workspace Slack / Discord / Zapier Webhooks
    const wsWebhookM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/webhooks$/);
    if (method === "POST" && wsWebhookM) {
      const ws = await loadSessionWorkspace(env, session, wsWebhookM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json();
      const rawHook = String(body.url || "").trim();
      if (rawHook) {
        const chk = normalizeAndCheckUrl(rawHook);
        if (chk.error) return respond(jsonRes({ error: `Webhook URL blocked: ${chk.error}` }, 400));
      }
      const events = Array.isArray(body.events) ? body.events.map(String).slice(0, 8) : ["client_review", "rescan_delta", "ftc_verified"];
      ws.webhooks = {
        url: rawHook,
        events,
        last_delivery: ws.webhooks?.last_delivery || null,
        updated_at: new Date().toISOString(),
      };
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes({ ok: true, webhooks: ws.webhooks }));
    }

    const wsWebhookTestM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/webhooks\/test$/);
    if (method === "POST" && wsWebhookTestM) {
      const ws = await loadSessionWorkspace(env, session, wsWebhookTestM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const res = await dispatchWorkspaceWebhook(ws, "test_ping", {
        summary: `Connected Marqit alerts for ${ws.brand_dna?.domain}. AEO score: ${ws.latest_audit?.aeo?.technical_score ?? "--"}/100.`,
      });
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes(res));
    }

    // 1-Click Re-Scan Active Domain (Preserves Edits, Deals & Appends Longitudinal History!)
    const wsRescanM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/rescan$/);
    if (method === "POST" && wsRescanM) {
      const ws = await loadSessionWorkspace(env, session, wsRescanM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const targetUrl = `https://${ws.brand_dna.domain}/`;
      const res = await runInstantAudit(env, session, targetUrl, { preserveEdits: true });
      if (res.error) return respond(jsonRes({ error: res.error }, 400));
      const updated = await loadSessionWorkspace(env, session, ws.workspace_id);
      return respond(jsonRes({ bundle: res.bundle, audit_history: updated.audit_history, audit_delta: updated.audit_delta }));
    }

    // Competitor Live-Crawl Grounding (Head-to-Head Side-by-Side Intel)
    const wsCompCrawlM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/competitors\/crawl$/);
    if (method === "POST" && wsCompCrawlM) {
      const ws = await loadSessionWorkspace(env, session, wsCompCrawlM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json();
      try {
        const prof = await crawlCompetitorLive(body.url);
        const existingProfiles = (ws.brand_dna.competitor_profiles || []).filter((c) => c.domain !== prof.domain);
        ws.brand_dna.competitor_profiles = [prof, ...existingProfiles].slice(0, 6);
        const existingComps = (ws.brand_dna.competitors || []).filter((c) => String(c.name || "").toLowerCase() !== prof.brand_name.toLowerCase() && String(c.name || "") !== "legacy point tools" && String(c.name || "") !== "legacy enterprise dev suites");
        ws.brand_dna.competitors = [{ name: prof.brand_name, domain: prof.domain }, ...existingComps].slice(0, 8);
        ws.brand_dna.version = (ws.brand_dna.version || 1) + 1;
        ws.brand_dna.updated_at = new Date().toISOString();
        await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
        return respond(jsonRes({ competitor: prof, competitor_profiles: ws.brand_dna.competitor_profiles }));
      } catch (err) {
        return respond(jsonRes({ error: err.message }, 400));
      }
    }

    // Founder Voice Sample Cadence Ingest
    const wsVoiceLearnM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/brand-dna\/learn-voice$/);
    if (method === "POST" && wsVoiceLearnM) {
      const ws = await loadSessionWorkspace(env, session, wsVoiceLearnM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json();
      try {
        const vp = analyzeFounderVoice(body.sample_text);
        ws.brand_dna.voice_profile = vp;
        ws.brand_dna.version = (ws.brand_dna.version || 1) + 1;
        ws.brand_dna.updated_at = new Date().toISOString();
        await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
        return respond(jsonRes(vp));
      } catch (err) {
        return respond(jsonRes({ error: err.message }, 400));
      }
    }

    // Mint Zero-Login Client Approval Portal Link
    const wsRevLinkM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/review-links$/);
    if (method === "POST" && wsRevLinkM) {
      const ws = await loadSessionWorkspace(env, session, wsRevLinkM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      const pendingIds = (ws.action_cards || []).filter((c) => c.state === "pending_review").map((c) => c.id);
      const cardIds = Array.isArray(body.card_ids) && body.card_ids.length
        ? body.card_ids
        : (pendingIds.length ? pendingIds : (ws.action_cards || []).slice(0, 6).map((c) => c.id));
      const token = `rev_${(await sha256Hex(`${ws.workspace_id}|${Date.now()}|${Math.random()}`)).slice(0, 10)}`;
      const reviewMeta = {
        token,
        workspace_id: ws.workspace_id,
        brand_name: ws.brand_dna?.brand_name || "Brand",
        domain: ws.brand_dna?.domain || "",
        agency_name: String(body.agency_name || "").trim() || "Marqit Client Portal",
        card_ids: cardIds,
        created_at: new Date().toISOString(),
      };
      await kvPutJson(env, `pub_review:${token}`, reviewMeta, 86400 * 14);
      const reviewUrl = `${PUBLIC_BASE_URL}/review/${token}`;
      ws.review_links = [{ token, review_url: reviewUrl, agency_name: reviewMeta.agency_name, card_count: cardIds.length, created_at: reviewMeta.created_at }, ...(ws.review_links || [])].slice(0, 10);
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes({ token, review_url: reviewUrl, card_count: cardIds.length }));
    }

    // Mint White-Label Executive Proof Report Link
    const wsReportM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/reports$/);
    if (method === "POST" && wsReportM) {
      const ws = await loadSessionWorkspace(env, session, wsReportM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      const token = `rep_${(await sha256Hex(`${ws.workspace_id}|report|${Date.now()}`)).slice(0, 10)}`;
      const shippedCount = (ws.action_cards || []).filter((c) => c.state === "executed" || c.state === "approved_grace_buffer").length;
      const rep = {
        token,
        brand_name: ws.brand_dna?.brand_name || "Brand",
        domain: ws.brand_dna?.domain || "",
        agency_name: String(body.agency_name || "").trim() || "Marqit Executive Proof",
        latest_aeo: ws.latest_audit?.aeo?.technical_score,
        latest_seo: ws.latest_audit?.seo?.seo_score,
        live_citation_pct: ws.latest_audit?.aeo?.live_citation_pct ?? null,
        dns: ws.latest_audit?.dns || {},
        audit_history: ws.audit_history || [],
        shipped_count: shippedCount,
        receipts_count: (ws.receipts || []).length,
        recent_receipts: (ws.receipts || []).slice(0, 8),
        creator_payable_cents: ws.escrow_summary?.creator_payable_cents || 0,
        generated_at: new Date().toISOString(),
      };
      await kvPutJson(env, `pub_report:${token}`, rep, 86400 * 30);
      return respond(jsonRes({ token, report_url: `${PUBLIC_BASE_URL}/report/${token}` }));
    }

    // Live BYOK AEO Citation Probe (Zero Platform Markup)
    const wsProbeM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/aeo\/probe$/);
    if (method === "POST" && wsProbeM) {
      const ws = await loadSessionWorkspace(env, session, wsProbeM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const apiKey = request.headers.get("x-marqit-byok-key") || "";
      const provider = request.headers.get("x-marqit-byok-provider") || "";
      if (!apiKey || !provider) {
        return respond(jsonRes({ error: "Connect a BYOK AI key (OpenAI, Perplexity, Anthropic, or Gemini) to run live citation probes at $0 platform fee." }, 400));
      }
      const customP = Array.isArray(ws.custom_aeo_prompts) ? ws.custom_aeo_prompts : [];
      const baseP = ws.latest_audit?.aeo?.prompts?.length ? ws.latest_audit.aeo.prompts : compileBuyerPrompts(ws.brand_dna);
      const prompts = [...customP, ...baseP].slice(0, 6);
      const brandLower = String(ws.brand_dna.brand_name || "").toLowerCase();
      const domainLower = String(ws.brand_dna.domain || "").toLowerCase();

      const results = [];
      let citedCount = 0;
      for (const p of prompts) {
        try {
          const r = await callByokProvider(
            provider,
            apiKey,
            "You are answering a B2B software buyer's product research query concisely in 3-5 sentences. Name specific real products and URLs when relevant.",
            p.prompt,
            { maxTokens: 260, timeoutMs: 12000 }
          );
          const ans = r.content || "";
          const ansL = ans.toLowerCase();
          const cited = (brandLower && ansL.includes(brandLower)) || (domainLower && ansL.includes(domainLower));
          if (cited) citedCount += 1;
          results.push({
            id: p.id,
            intent: p.intent,
            prompt: p.prompt,
            engine: `${r.provider} (${r.model})`,
            cited,
            excerpt: ans.slice(0, 280),
            citations: r.citations || [],
            elapsed_ms: r.elapsed_ms,
          });
        } catch (err) {
          return respond(jsonRes({ error: err.message }, 502));
        }
      }

      const citationPct = Math.round((citedCount / Math.max(1, results.length)) * 100);
      const tech = ws.latest_audit?.aeo?.technical_score ?? 50;
      const composite = Math.round(tech * 0.6 + citationPct * 0.4);
      if (ws.latest_audit?.aeo) {
        ws.latest_audit.aeo.live_probe_results = results;
        ws.latest_audit.aeo.live_citation_pct = citationPct;
        ws.latest_audit.aeo.overall_score = composite;
        ws.latest_audit.aeo.score_state = "live_probed_byok";
      }
      if (ws.latest_audit?.scorecard) {
        ws.latest_audit.scorecard.aeo_overall_score = composite;
        ws.latest_audit.scorecard.aeo_state = "live_probed_byok";
      }
      if (Array.isArray(ws.audit_history) && ws.audit_history[0]) {
        ws.audit_history[0].live_citation_pct = citationPct;
      }
      ws.thermal_receipt.lines.push({
        label: `Live 5-Prompt AI Citation Probe (BYOK ${provider} · $0 fee)`,
        cost_micro_usd: 0,
      });
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes({ cited_count: citedCount, total_prompts: results.length, citation_pct: citationPct, overall_score: composite, results }));
    }

    // Inline Brand DNA Update (re-checks queued cards!)
    const wsBrandM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/brand-dna$/);
    if (method === "PATCH" && wsBrandM) {
      const ws = await loadSessionWorkspace(env, session, wsBrandM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const patch = await request.json();
      ws.brand_dna = {
        ...ws.brand_dna,
        ...patch,
        workspace_id: ws.workspace_id,
        version: (ws.brand_dna.version || 1) + 1,
        updated_at: new Date().toISOString(),
      };
      // Re-evaluate pending cards against updated Brand DNA
      for (const card of ws.action_cards || []) {
        if (card.state === "pending_review") {
          const ev = evaluateArtifact(ws.brand_dna, card.channel, card.dispatch_mode, card.preview_markdown);
          card.verdict = ev.verdict;
          card.brand_voice_score = ev.voice_score;
          card.anti_slop_score = ev.anti_slop_score;
          card.preview_payload = { ...(card.preview_payload || {}), gate_issues: ev.issues, gate_matches: ev.matches, hard_vetoes: ev.hard_vetoes };
        }
      }
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes(ws.brand_dna));
    }

    // Live Copy Lint + 1-Click De-Slop
    const wsLintM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/lint$/);
    if (method === "POST" && wsLintM) {
      const ws = await loadSessionWorkspace(env, session, wsLintM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json();
      const ch = body.channel || "seo";
      const dispatch = ch === "reddit" ? "copy_and_open" : "cms_draft_write";
      return respond(jsonRes(evaluateArtifact(ws.brand_dna, ch, dispatch, body.text || "")));
    }

    const wsDeslopM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/deslop$/);
    if (method === "POST" && wsDeslopM) {
      const ws = await loadSessionWorkspace(env, session, wsDeslopM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json();
      const ch = body.channel || "seo";
      const cleaned = deterministicDeslop(body.text || "", ws.brand_dna?.banned_terms || []);
      const gate = evaluateArtifact(ws.brand_dna, ch, ch === "reddit" ? "copy_and_open" : "cms_draft_write", cleaned);
      return respond(jsonRes({ cleaned_text: cleaned, gate }));
    }

    // Queue Decision + Real Grace-Buffer Finalize
    const wsDecisionM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/queue\/([^/]+)\/decision$/);
    if (method === "POST" && wsDecisionM) {
      const ws = await loadSessionWorkspace(env, session, wsDecisionM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const card = (ws.action_cards || []).find((c) => c.id === wsDecisionM[2]);
      if (!card) return respond(jsonRes({ error: "Action card not found" }, 404));
      const body = await request.json();
      const action = String(body.action || "");

      if ((action === "approve" || action === "edit_approve" || action === "finalize") && ws.policy.autopilot_halted) {
        return respond(jsonRes({ error: "Autopilot is halted by Global Kill Switch. Resume before approving." }, 409));
      }

      let receipt = null;
      if (action === "edit_approve" && typeof body.edited_markdown === "string") {
        card.preview_markdown = body.edited_markdown;
        card.artifact_sha256 = await sha256Hex(card.preview_markdown);
        const ev = evaluateArtifact(ws.brand_dna, card.channel, card.dispatch_mode, card.preview_markdown);
        card.verdict = ev.verdict;
        card.brand_voice_score = ev.voice_score;
        card.anti_slop_score = ev.anti_slop_score;
        card.preview_payload = { ...(card.preview_payload || {}), gate_issues: ev.issues, gate_matches: ev.matches, hard_vetoes: ev.hard_vetoes };
        if (ev.verdict === "BLOCK") {
          card.state = "blocked_by_gate";
          await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
          return respond(jsonRes({ error: `Edit blocked by compliance gate: ${ev.hard_vetoes.join("; ")}` }, 409));
        }
      }

      if (action === "approve" || action === "edit_approve") {
        card.state = "approved_grace_buffer";
        card.execute_after = new Date(Date.now() + (ws.policy.grace_buffer_secs || 45) * 1000).toISOString();
        receipt = await appendReceipt(ws, card, body.actor || "founder_console");
      } else if (action === "finalize") {
        card.state = "executed";
        card.executed_at = new Date().toISOString();
        card.execute_after = null;
        if (!card.receipt_hash) {
          receipt = await appendReceipt(ws, card, body.actor || "grace_buffer_settled");
        }
      } else if (action === "snooze") {
        card.state = "snoozed";
        card.snoozed_until = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
      } else if (action === "reject") {
        card.state = "rejected";
        card.rejection_reason = body.reason || "Rejected by operator";
        if (body.learn_rule && String(body.learn_rule).trim().length >= 3) {
          const ruleText = String(body.learn_rule).trim().slice(0, 140);
          const existing = ws.brand_dna.learned_rules || [];
          if (!existing.some((r) => (r.rule || r) === ruleText)) {
            ws.brand_dna.learned_rules = [
              { rule: ruleText, source: `rejected:${card.skill_slug}`, added_at: new Date().toISOString() },
              ...existing,
            ].slice(0, 15);
            ws.brand_dna.version = (ws.brand_dna.version || 1) + 1;
          }
        }
      } else if (action === "undo") {
        card.state = "pending_review";
        card.execute_after = null;
      } else {
        return respond(jsonRes({ error: `Unknown decision action: ${action}` }, 400));
      }
      card.updated_at = new Date().toISOString();
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes({ card, receipt }));
    }

    const wsBatchM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/queue\/batch-approve$/);
    if (method === "POST" && wsBatchM) {
      const ws = await loadSessionWorkspace(env, session, wsBatchM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      if (ws.policy.autopilot_halted) {
        return respond(jsonRes({ error: "Autopilot is halted by Global Kill Switch." }, 409));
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
      return respond(jsonRes({ approved_count: approved.length, cards: approved }));
    }

    // Trust Policy Update
    const wsPolicyM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/policy$/);
    if (method === "PUT" && wsPolicyM) {
      const ws = await loadSessionWorkspace(env, session, wsPolicyM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json();
      ws.policy = {
        ...ws.policy,
        ...body,
        workspace_id: ws.workspace_id,
        max_budget_shift_pct: Math.min(20, Math.max(5, Number(body.max_budget_shift_pct ?? ws.policy.max_budget_shift_pct))),
        grace_buffer_secs: Math.min(300, Math.max(15, Number(body.grace_buffer_secs ?? ws.policy.grace_buffer_secs))),
        daily_spend_cap_micro_usd: Math.max(0, Number(body.daily_spend_cap_micro_usd ?? ws.policy.daily_spend_cap_micro_usd)),
      };
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes(ws.policy));
    }

    // Global Kill Switch
    const wsKillM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/kill-switch$/);
    if (method === "POST" && wsKillM) {
      const ws = await loadSessionWorkspace(env, session, wsKillM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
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
      return respond(jsonRes(ws.policy));
    }

    // Run Individual Skill (supports optional BYOK headers + honest pSEO 5-gram tracking)
    const wsSkillRunM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/skills\/([^/]+)\/run$/);
    if (method === "POST" && wsSkillRunM) {
      const ws = await loadSessionWorkspace(env, session, wsSkillRunM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const byokKey = request.headers.get("x-marqit-byok-key") || "";
      const byokProv = request.headers.get("x-marqit-byok-provider") || "";
      const byok = byokKey && byokProv ? { apiKey: byokKey, provider: byokProv } : null;
      const card = await buildSkillCard(wsSkillRunM[2], ws.brand_dna, ws.latest_audit, 2, byok);
      if (!card) return respond(jsonRes({ error: `Unknown skill '${wsSkillRunM[2]}'` }, 404));
      ws.action_cards = [card, ...(ws.action_cards || [])].slice(0, 60);

      // Update real 5-gram pSEO metrics when SEO/comparison pages are compiled
      if (wsSkillRunM[2] === "programmatic-seo-factory" || wsSkillRunM[2] === "comparison-page-builder") {
        const pseoCards = ws.action_cards.filter(
          (c) => c.skill_slug === "programmatic-seo-factory" || c.skill_slug === "comparison-page-builder"
        );
        const overlap = pseoCards.length >= 2 ? compute5GramOverlapPct(pseoCards.map((c) => c.preview_markdown)) : 0;
        if (ws.latest_audit) {
          ws.latest_audit.pseo = {
            total_pages: pseoCards.length,
            indexable_pages: overlap <= 30 ? pseoCards.length : Math.max(0, pseoCards.length - 1),
            max_category_ngram_overlap_pct: overlap,
            status: "measured",
          };
        }
      }
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes(card));
    }

    // Run Goal-Based Playbook / Flagship Mission
    const wsMissionM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/missions\/([^/]+)$/);
    if (method === "POST" && wsMissionM) {
      const ws = await loadSessionWorkspace(env, session, wsMissionM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      if (ws.policy.autopilot_halted) {
        return respond(jsonRes({ error: "Autopilot is halted by Global Kill Switch." }, 409));
      }
      const PLAYBOOKS = {
        flagship: ["aeo-crawler-ssr-audit", "llms-entity-manifest", "comparison-page-builder", "creator-brief-builder", "lifecycle-blueprint-compile"],
        aeo_fix: ["aeo-crawler-ssr-audit", "llms-entity-manifest", "jsonld-schema-linter", "aeo-content-optimizer"],
        comparison_pack: ["competitor-dossier", "comparison-page-builder", "programmatic-seo-factory"],
        creator_launch: ["small-creator-scorer", "creator-brief-builder", "community-intent-radar"],
        lifecycle_arm: ["deliverability-dns-qa", "lifecycle-blueprint-compile", "email-sequence-writer"],
      };
      const playbookId = wsMissionM[2];
      const slugs = PLAYBOOKS[playbookId] || PLAYBOOKS.flagship;
      const cards = [];
      for (let i = 0; i < slugs.length; i++) {
        const c = await buildSkillCard(slugs[i], ws.brand_dna, ws.latest_audit, i + 1);
        if (c) cards.push(c);
      }
      ws.action_cards = [...cards, ...(ws.action_cards || [])].slice(0, 60);
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes({ mission: playbookId, cards }));
    }

    // Blueprint Status Toggle
    const wsBpM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/blueprints\/([^/]+)\/status$/);
    if (method === "POST" && wsBpM) {
      const ws = await loadSessionWorkspace(env, session, wsBpM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json();
      if (!["staged", "armed", "paused"].includes(body.status)) {
        return respond(jsonRes({ error: "invalid blueprint status" }, 400));
      }
      const bp = (ws.blueprints || []).find((b) => b.slug === wsBpM[2]);
      if (bp) {
        bp.status = body.status;
        bp.updated_at = new Date().toISOString();
      }
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes({ slug: wsBpM[2], status: body.status }));
    }

    // DNC Add & Remove
    const wsDncM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/dnc$/);
    if (method === "POST" && wsDncM) {
      const ws = await loadSessionWorkspace(env, session, wsDncM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json();
      const email = String(body.email || "").trim().toLowerCase();
      if (!email || !email.includes("@")) return respond(jsonRes({ error: "Valid email required" }, 400));
      const channel = body.channel || "email";
      const list = (ws.dnc || []).map((d) => (typeof d === "string" ? { email: d, channel: "email", reason: "manual", added_at: ws.brand_dna?.updated_at } : d));
      if (!list.some((d) => d.email === email)) {
        list.unshift({ email, channel, reason: "manual_operator", added_at: new Date().toISOString() });
      }
      ws.dnc = list;
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes({ suppressed: true, email, channel, dnc: ws.dnc }));
    }

    const wsDncDelM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/dnc\/([^/]+)$/);
    if (method === "DELETE" && wsDncDelM) {
      const ws = await loadSessionWorkspace(env, session, wsDncDelM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const target = decodeURIComponent(wsDncDelM[2]).toLowerCase();
      ws.dnc = (ws.dnc || [])
        .map((d) => (typeof d === "string" ? { email: d, channel: "email", reason: "manual", added_at: ws.brand_dna?.updated_at } : d))
        .filter((d) => d.email !== target);
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes({ removed: target, dnc: ws.dnc }));
    }

    // BYOC: Analyze & Add Custom Creator to Workspace
    const wsByocM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/ugc\/analyze-creator$/);
    if (method === "POST" && wsByocM) {
      const ws = await loadSessionWorkspace(env, session, wsByocM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json();
      try {
        const creator = await analyzeCustomCreator(body, ws.brand_dna);
        if (ws.latest_audit) {
          ws.latest_audit.matched_creators = [creator, ...(ws.latest_audit.matched_creators || [])];
        }
        await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
        return respond(jsonRes(creator));
      } catch (err) {
        return respond(jsonRes({ error: err.message }, 400));
      }
    }

    // Book Creator Deal into 0%-Markup Escrow + Mint Public Shareable Brief Link
    const wsDealM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/ugc\/deals$/);
    if (method === "POST" && wsDealM) {
      const ws = await loadSessionWorkspace(env, session, wsDealM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json();
      const dealId = crypto.randomUUID();
      const h = (await sha256Hex(`${ws.workspace_id}|${body.creator_handle}|${dealId}`)).slice(0, 8);
      const cents = Math.max(
        0,
        Number(body.agreed_total_cents || Math.round(Number(body.budget_usd || body.fee_usd || 0) * 100) || 0)
      );
      const briefToken = `br_${h}`;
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
        short_code: `c${h.slice(0, 7)}`,
        utm_query: `utm_source=${String(body.channel || "creator").toLowerCase()}&utm_medium=creator&utm_campaign=autopilot`,
        promo_code: `CREATOR${h.slice(0, 4).toUpperCase()}`,
        brief_token: briefToken,
        brief_url: `${PUBLIC_BASE_URL}/brief/${briefToken}`,
        post_url: null,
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
      await kvPutJson(
        env,
        `pub_brief:${briefToken}`,
        {
          workspace_id: ws.workspace_id,
          deal_id: deal.id,
          brand_name: ws.brand_dna?.brand_name || "Brand",
          creator_name: deal.creator_name,
          creator_handle: deal.creator_handle,
          channel: deal.channel,
          agreed_total_cents: deal.agreed_total_cents,
          short_code: deal.short_code,
          promo_code: deal.promo_code,
          status: deal.status,
          core_why: ws.latest_audit?.ugc_brief?.core_why || `Partner with ${ws.brand_dna?.brand_name}.`,
          hooks: ws.latest_audit?.ugc_brief?.hook_variants_3s || [],
        },
        86400 * 30
      );
      return respond(jsonRes(deal));
    }

    // Advance Creator Deal Escrow State Machine (booked -> brief_sent -> ftc_verified -> paid)
    const wsDealAdvM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/ugc\/deals\/([^/]+)\/advance$/);
    if (method === "POST" && wsDealAdvM) {
      const ws = await loadSessionWorkspace(env, session, wsDealAdvM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const deal = (ws.creator_deals || []).find((d) => d.id === wsDealAdvM[2]);
      if (!deal) return respond(jsonRes({ error: "Deal not found" }, 404));
      const body = await request.json();
      const next = String(body.next_status || "");

      if (next === "brief_sent" && deal.status === "booked") {
        deal.status = "brief_sent";
      } else if (next === "ftc_verified" && (deal.status === "brief_sent" || deal.status === "booked")) {
        const caption = String(body.post_caption || "");
        const postUrl = String(body.post_url || "").trim();
        if (!/(#ad\b|#sponsored\b|paid partnership)/i.test(caption)) {
          return respond(jsonRes({ error: "FTC Disclosure Gate Blocked: post caption must include #ad, #sponsored, or Paid Partnership above the fold." }, 409));
        }
        deal.post_url = postUrl || `https://marqit.si/r/${deal.short_code}`;
        deal.ftc_verified = true;
        deal.status = "ftc_verified";
      } else if (next === "paid" && deal.status === "ftc_verified") {
        if (!deal.ftc_verified) {
          return respond(jsonRes({ error: "Cannot release escrow before FTC #ad verification passes." }, 409));
        }
        deal.status = "paid";
        ws.escrow_summary = {
          brand_wallet_cents: ws.escrow_summary?.brand_wallet_cents ?? 500000,
          deal_escrow_cents: Math.max(0, (ws.escrow_summary?.deal_escrow_cents ?? 0) - deal.agreed_total_cents),
          creator_payable_cents: (ws.escrow_summary?.creator_payable_cents ?? 0) + deal.agreed_total_cents,
        };
      } else {
        return respond(jsonRes({ error: `Illegal deal transition: ${deal.status} -> ${next}` }, 409));
      }

      deal.updated_at = new Date().toISOString();
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      if (deal.brief_token) {
        const pb = await kvGetJson(env, `pub_brief:${deal.brief_token}`);
        if (pb) {
          pb.status = deal.status;
          await kvPutJson(env, `pub_brief:${deal.brief_token}`, pb, 86400 * 30);
        }
      }
      return respond(jsonRes({ deal, escrow_summary: ws.escrow_summary }));
    }

    // ==================== FULL-SUITE SEO ENDPOINTS ====================
    // Deep Multi-Page BFS Site Crawler & Link Graph + CWV
    const wsDeepCrawlM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/seo\/deep-crawl$/);
    if (method === "POST" && wsDeepCrawlM) {
      const ws = await loadSessionWorkspace(env, session, wsDeepCrawlM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      const targetUrl = body.url || `https://${ws.brand_dna.domain}/`;
      try {
        const report = await runDeepSiteCrawl(targetUrl, normalizeAndCheckUrl, body.max_pages || 16);
        ws.deep_crawl = report;
        await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
        return respond(jsonRes(report));
      } catch (err) {
        return respond(jsonRes({ error: err.message }, 400));
      }
    }

    // Semantic Content, Keyword Intent & Cannibalization Optimizer
    const wsSeoOptM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/seo\/optimize$/);
    if (method === "POST" && wsSeoOptM) {
      const ws = await loadSessionWorkspace(env, session, wsSeoOptM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      try {
        const result = optimizeContentForQuery(body.query, body.draft || "", ws.brand_dna, ws.deep_crawl);
        return respond(jsonRes(result));
      } catch (err) {
        return respond(jsonRes({ error: err.message }, 400));
      }
    }

    // Safe Programmatic SEO (pSEO) Batch Factory (5-Gram Anti-Thin Gate Enforced)
    const wsPseoBatchM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/seo\/pseo\/batch$/);
    if (method === "POST" && wsPseoBatchM) {
      const ws = await loadSessionWorkspace(env, session, wsPseoBatchM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      const targets = Array.isArray(body.targets)
        ? body.targets
        : String(body.targets || "").split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
      const batch = compilePseoBatch(ws.brand_dna, body.playbook || "comparison", targets, (a, b) => compute5GramOverlapPct([a, b]));
      ws.pseo_batches = [batch, ...(ws.pseo_batches || [])].slice(0, 6);
      if (ws.latest_audit) {
        ws.latest_audit.pseo = {
          total_pages: batch.total_pages,
          indexable_pages: batch.indexable_pages,
          max_category_ngram_overlap_pct: batch.max_category_ngram_overlap_pct,
          status: "scored",
        };
      }
      // Stage top batch summary into Autopilot Queue for human approval
      const previewMd = batch.pages.slice(0, 2).map((p) => p.markdown).join("\n\n---\n\n");
      const ev = evaluateArtifact(ws.brand_dna, "seo", "cms_draft_write", previewMd);
      const digest = await sha256Hex(previewMd);
      const card = {
        id: crypto.randomUUID(),
        workspace_id: ws.workspace_id,
        skill_slug: "pseo-batch-factory",
        pillar: "seo",
        channel: "seo",
        title: `pSEO Batch (${batch.playbook}): ${batch.indexable_pages}/${batch.total_pages} Indexable Pages`,
        summary: `Compiled ${batch.total_pages} programmatic pages gated at ${batch.max_category_ngram_overlap_pct}% max 5-gram overlap.`,
        dispatch_mode: "cms_draft_write",
        state: ev.verdict === "BLOCK" ? "blocked_by_gate" : "pending_review",
        verdict: ev.verdict,
        brand_voice_score: ev.voice_score,
        anti_slop_score: ev.anti_slop_score,
        artifact_sha256: digest,
        preview_markdown: previewMd,
        trigger_reason: `Compiled ${batch.total_pages} programmatic ${batch.playbook} pages (${batch.max_category_ngram_overlap_pct}% 5-gram overlap).`,
        preview_payload: {
          body: previewMd,
          artifact_type: "pseo_batch_markdown",
          gate_issues: ev.issues,
          gate_matches: ev.matches,
          hard_vetoes: ev.hard_vetoes,
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      ws.action_cards = [card, ...(ws.action_cards || [])];
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes({ batch, staged_card_id: card.id }));
    }

    // ==================== FULL-SUITE AEO ENDPOINTS ====================
    // Chunk-Level RAG Passage Extractability Grader + Answer Capsule Rewriter
    const wsRagGradeM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/aeo\/rag-grade$/);
    if (method === "POST" && wsRagGradeM) {
      const ws = await loadSessionWorkspace(env, session, wsRagGradeM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      const rawTarget = body.url || `https://${ws.brand_dna.domain}/`;
      const chk = normalizeAndCheckUrl(rawTarget);
      if (chk.error) return respond(jsonRes({ error: chk.error }, 400));
      let html = "";
      try {
        const r = await fetch(chk.url, { headers: { "User-Agent": "Marqit-RAG-Grader/2.0 (+https://marqit.si)" }, signal: AbortSignal.timeout(4200) });
        if (r.ok) html = (await r.text()).slice(0, 180000);
      } catch {
        html = "";
      }
      const report = gradeRagPassages(html, chk.domain, ws.brand_dna.brand_name, ws.brand_dna.one_liner);
      ws.rag_report = report;
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes(report));
    }

    // Citation Source Reverse-Engineer -> Auto-Stage Cross-Suite Counter-Play into Queue
    const wsCitStageM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/aeo\/citations\/stage-play$/);
    if (method === "POST" && wsCitStageM) {
      const ws = await loadSessionWorkspace(env, session, wsCitStageM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      const srcUrl = String(body.url || "").trim();
      const srcClass = String(body.source_class || "External Source");
      const playType = String(body.play_type || "comparison_and_pr");
      const isCommunity = playType === "manual_community_reply";
      const channel = isCommunity ? "reddit" : playType === "byoc_creator_brief" ? "ugc" : "seo";
      const mode = isCommunity ? "copy_and_open" : "cms_draft_write";
      const draftBody = isCommunity
        ? `Target Thread: ${srcUrl}\nMode: Manual Copy & Open (zero autoposting bots)\n\nFull disclosure: I'm part of the team behind ${ws.brand_dna.brand_name} (${ws.brand_dna.domain}). Saw this thread come up in AI search citations around ${ws.brand_dna.category}. Happy to share concrete benchmarks or trade-offs if helpful — our approach focuses on ${ws.brand_dna.one_liner}.`
        : `# Citation Hijack Counter-Play (${srcClass})\n- Source Currently Cited by AI: ${srcUrl}\n- Recommended Move: ${body.action_title || "Publish grounded counter-evidence and pitch update"}\n\n## Verified Facts to Highlight\n- Brand: ${ws.brand_dna.brand_name} (${ws.brand_dna.domain})\n- Core Value: ${ws.brand_dna.one_liner}\n- Next Step: Ship updated comparison section + /llms-full.txt entry and re-probe in 7 days.`;
      const ev = evaluateArtifact(ws.brand_dna, channel, mode, draftBody);
      const digest = await sha256Hex(draftBody);
      const card = {
        id: crypto.randomUUID(),
        workspace_id: ws.workspace_id,
        skill_slug: "aeo-citation-hijack",
        pillar: isCommunity ? "community" : playType === "byoc_creator_brief" ? "ugc" : "aeo",
        channel,
        title: `Citation Play (${srcClass}): ${String(body.action_title || srcUrl).slice(0, 64)}`,
        summary: `Cross-suite counter-play triggered from AI citation source ${srcUrl}.`,
        dispatch_mode: mode,
        state: "pending_review",
        verdict: ev.verdict,
        brand_voice_score: ev.voice_score,
        anti_slop_score: ev.anti_slop_score,
        artifact_sha256: digest,
        preview_markdown: draftBody,
        trigger_reason: `Reverse-engineered AI citation source (${srcClass}): ${srcUrl}`,
        preview_payload: { body: draftBody, source_url: srcUrl, gate_issues: ev.issues, gate_matches: ev.matches, hard_vetoes: ev.hard_vetoes },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      ws.action_cards = [card, ...(ws.action_cards || [])];
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes({ ok: true, card }));
    }

    // ==================== FULL-SUITE GTM ENDPOINTS ====================
    // Full Enterprise DNS Auth & Deliverability Suite (SPF + DKIM + DMARC + MX + BIMI)
    const wsDelivM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/gtm\/deliverability$/);
    if (method === "POST" && wsDelivM) {
      const ws = await loadSessionWorkspace(env, session, wsDelivM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      try {
        const audit = await runFullDeliverabilityAudit(body.domain || ws.brand_dna.domain);
        ws.deliverability_audit = audit;
        await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
        return respond(jsonRes(audit));
      } catch (err) {
        return respond(jsonRes({ error: err.message }, 400));
      }
    }

    // Live Buying-Signal Radar ("No Link, No Signal" + Qualify-Before-Enrich + <65w Sequence)
    const wsSigScanM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/gtm\/signals\/scan$/);
    if (method === "POST" && wsSigScanM) {
      const ws = await loadSessionWorkspace(env, session, wsSigScanM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      try {
        const account = await scanAccountSignalsLive(body.url, ws.brand_dna, normalizeAndCheckUrl, parseHtmlMetadata);
        ws.crm_accounts = [account, ...(ws.crm_accounts || []).filter((a) => a.domain !== account.domain)].slice(0, 30);
        // Optionally auto-stage Step 1 proof-backed cold opener into Queue for approval
        if (body.stage_sequence !== false && account.sequence?.[0]) {
          const s1 = account.sequence[0];
          const ev = evaluateArtifact(ws.brand_dna, "cold_email", "human_approved_send", s1.body);
          const digest = await sha256Hex(`${s1.subject}\n${s1.body}`);
          const openerBody = `Subject: ${s1.subject}\n\n${s1.body}\n\n---\nStep 2 (Day 2 · LinkedIn Manual Copy & Open):\n${account.sequence[1]?.body || ""}`;
          const card = {
            id: crypto.randomUUID(),
            workspace_id: ws.workspace_id,
            skill_slug: "signal-proof-outbound",
            pillar: "gtm",
            channel: "cold_email",
            title: `Signal Outbound: ${account.company_name} (ICP ${account.icp_score}/100)`,
            summary: `Grounded in observed signal: ${account.signals[0]?.title || account.domain} (${s1.word_count} words).`,
            dispatch_mode: "human_approved_send",
            state: "pending_review",
            verdict: ev.verdict,
            brand_voice_score: ev.voice_score,
            anti_slop_score: ev.anti_slop_score,
            artifact_sha256: digest,
            preview_markdown: openerBody,
            trigger_reason: `Verified live buying signal on ${account.domain}: ${account.signals[0]?.evidence_url || ""}`,
            preview_payload: {
              body: openerBody,
              evidence_url: account.signals[0]?.evidence_url,
              gate_issues: ev.issues,
              gate_matches: ev.matches,
              hard_vetoes: ev.hard_vetoes,
            },
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          ws.action_cards = [card, ...(ws.action_cards || [])];
        }
        await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
        return respond(jsonRes(account));
      } catch (err) {
        return respond(jsonRes({ error: err.message }, 400));
      }
    }

    // Lightweight CRM Pipeline & Multi-Touch Attribution Deals
    const wsCrmDealM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/gtm\/deals$/);
    if (method === "POST" && wsCrmDealM) {
      const ws = await loadSessionWorkspace(env, session, wsCrmDealM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      const deal = {
        id: crypto.randomUUID(),
        company: String(body.company || "Prospect").trim().slice(0, 64),
        domain: String(body.domain || "").trim().slice(0, 64),
        value_usd: Math.max(0, Number(body.value_usd || 0)),
        stage: ["lead", "qualified", "demo", "closed_won", "closed_lost"].includes(body.stage) ? body.stage : "qualified",
        source: String(body.source || "AI Search (ChatGPT / Perplexity)").slice(0, 48),
        touchpoints: Array.isArray(body.touchpoints) ? body.touchpoints : [String(body.source || "AI Citation"), "Comparison Page"],
        updated_at: new Date().toISOString(),
      };
      ws.crm_deals = [deal, ...(ws.crm_deals || [])].slice(0, 40);
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes({ deal, attribution: computeAttributionSummary(ws) }));
    }

    const wsCrmDealPatchM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/gtm\/deals\/([^/]+)$/);
    if (method === "PATCH" && wsCrmDealPatchM) {
      const ws = await loadSessionWorkspace(env, session, wsCrmDealPatchM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const deal = (ws.crm_deals || []).find((d) => d.id === wsCrmDealPatchM[2]);
      if (!deal) return respond(jsonRes({ error: "CRM deal not found" }, 404));
      const body = await request.json().catch(() => ({}));
      if (body.stage && ["lead", "qualified", "demo", "closed_won", "closed_lost"].includes(body.stage)) {
        deal.stage = body.stage;
      }
      if (body.value_usd != null) deal.value_usd = Math.max(0, Number(body.value_usd));
      deal.updated_at = new Date().toISOString();
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes({ deal, attribution: computeAttributionSummary(ws) }));
    }

    // Autonomous Growth Monitor Cycle (also invoked by Cloudflare Cron scheduled())
    const wsAutoCycleM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/autopilot\/run-cycle$/);
    if (method === "POST" && wsAutoCycleM) {
      const ws = await loadSessionWorkspace(env, session, wsAutoCycleM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const rescan = await runInstantAudit(env, session, `https://${ws.brand_dna.domain}/`, { preserveEdits: true });
      const updated = await loadSessionWorkspace(env, session, ws.workspace_id);
      const deliv = await runFullDeliverabilityAudit(ws.brand_dna.domain).catch(() => null);
      if (deliv) updated.deliverability_audit = deliv;
      const runEntry = {
        id: crypto.randomUUID(),
        at: new Date().toISOString(),
        aeo_score: rescan.bundle?.aeo?.technical_score ?? null,
        seo_score: rescan.bundle?.seo?.seo_score ?? null,
        deliverability_score: deliv?.deliverability_score ?? null,
        delta: updated.audit_delta || null,
      };
      updated.autopilot_runs = [runEntry, ...(updated.autopilot_runs || [])].slice(0, 15);
      let webhookResult = null;
      if (updated.webhooks?.url) {
        webhookResult = await dispatchWorkspaceWebhook(updated, "rescan_delta", {
          summary: `Weekly Autopilot Digest for ${updated.brand_dna.domain}: AEO ${runEntry.aeo_score}/100, SEO ${runEntry.seo_score}/100, Deliverability ${runEntry.deliverability_score ?? "--"}/100.`,
          run: runEntry,
        });
      }
      await kvPutJson(env, `ws:${updated.workspace_id}`, updated);
      return respond(jsonRes({ ok: true, run: runEntry, webhook: webhookResult }));
    }

    // ==================== WAVE 3 & 4 EXECUTION CONNECTORS & AGENCY OS ====================
    // Multi-Client Agency Portfolio Rollup across all session workspaces
    if (method === "GET" && pathname === "/api/v1/agency/portfolio") {
      const index = await ensureSessionWorkspace(env, session);
      const rollup = await buildAgencyPortfolioRollup(env, index, (id) => loadSessionWorkspace(env, session, id));
      return respond(jsonRes(rollup));
    }

    // Live Google PageSpeed Insights v5 / Real Core Web Vitals
    const wsCwvLiveM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/seo\/cwv-live$/);
    if (method === "POST" && wsCwvLiveM) {
      const ws = await loadSessionWorkspace(env, session, wsCwvLiveM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      const psiKey = request.headers.get("X-Marqit-Psi-Key") || "";
      const targetUrl = body.url || `https://${ws.brand_dna.domain}/`;
      try {
        const cwv = await fetchGooglePsiCwv(targetUrl, psiKey, normalizeAndCheckUrl);
        ws.live_cwv = cwv;
        await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
        return respond(jsonRes(cwv));
      } catch (err) {
        return respond(jsonRes({ error: err.message }, 400));
      }
    }

    // 1-Click Live GitHub PR Bot (Zero stored tokens — PAT transits strictly via header)
    const wsGhPrM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/connectors\/github\/open-pr$/);
    if (method === "POST" && wsGhPrM) {
      const ws = await loadSessionWorkspace(env, session, wsGhPrM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      const token = request.headers.get("X-Marqit-Github-Token") || "";
      const aeo = ws.latest_audit?.aeo || {};
      const dom = ws.brand_dna?.domain || "site";
      try {
        const prRes = await executeGitHubFixPr({
          owner: body.owner,
          repo: body.repo,
          baseBranch: body.base_branch || "main",
          token,
          domain: dom,
          dryRun: Boolean(body.dry_run || !token),
          filesMap: {
            "robots.txt": aeo.generated_robots_patch || "",
            "llms.txt": aeo.generated_llms_txt || "",
            "llms-full.txt": aeo.generated_llms_full_txt || "",
            "ai-business.json": JSON.stringify(aeo.generated_ai_business_json || {}, null, 2),
            "marqit-aeo-check.yml": buildGithubActionYaml(dom),
          },
        });
        if (prRes.mode === "live_pr_opened") {
          const fakeCard = {
            id: crypto.randomUUID(),
            artifact_sha256: await sha256Hex(`${prRes.pr_url}|${dom}`),
            verdict: "SHIP",
          };
          await appendReceipt(ws, fakeCard, `github_pr:#${prRes.pr_number}`);
          await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
        }
        return respond(jsonRes(prRes));
      } catch (err) {
        return respond(jsonRes({ error: err.message }, 400));
      }
    }

    // Real BYOK Email Dispatch (Resend / Postmark) with Fail-Closed DNC & RFC 8058 Headers
    const wsEmailSendM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/connectors\/email\/send$/);
    if (method === "POST" && wsEmailSendM) {
      const ws = await loadSessionWorkspace(env, session, wsEmailSendM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      const apiKey = request.headers.get("X-Marqit-Email-Key") || "";
      // Enforce Anti-Slop gate before dispatch
      const ev = evaluateArtifact(ws.brand_dna, "cold_email", "human_approved_send", body.text || "");
      if (ev.verdict === "BLOCK") {
        return respond(jsonRes({ error: `Compliance Gate Blocked: ${ev.hard_vetoes.join("; ")}` }, 409));
      }
      try {
        const res = await dispatchByokEmail({
          provider: body.provider || "resend",
          apiKey,
          from: body.from || "",
          to: body.to || "",
          subject: body.subject || "",
          text: body.text || "",
          workspaceId: ws.workspace_id,
          dncList: ws.dnc || [],
          publicBaseUrl: PUBLIC_BASE_URL,
          dryRun: Boolean(body.dry_run || !apiKey),
        });
        if (res.mode === "live_sent") {
          const fakeCard = {
            id: crypto.randomUUID(),
            artifact_sha256: await sha256Hex(`${res.provider}|${res.to}|${body.subject}`),
            verdict: "SHIP",
          };
          await appendReceipt(ws, fakeCard, `email_${res.provider}:${res.to}`);
          await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
        }
        return respond(jsonRes({ ...res, gate: { verdict: ev.verdict, voice_score: ev.voice_score, anti_slop_score: ev.anti_slop_score } }));
      } catch (err) {
        return respond(jsonRes({ error: err.message }, err.status || 400));
      }
    }

    // Direct CMS Draft Publisher (WordPress REST / Webflow CMS / Custom Webhook, Draft-Only)
    const wsCmsPubM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/connectors\/cms\/publish$/);
    if (method === "POST" && wsCmsPubM) {
      const ws = await loadSessionWorkspace(env, session, wsCmsPubM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      const token = request.headers.get("X-Marqit-Cms-Token") || "";
      try {
        const res = await publishCmsDraft(
          {
            platform: body.platform || "wordpress",
            endpointUrl: body.endpoint_url || "",
            collectionId: body.collection_id || "",
            token,
            title: body.title || `${ws.brand_dna.brand_name} AI Search Comparison`,
            bodyMarkdown: body.body || ws.latest_audit?.aeo?.generated_llms_full_txt || "",
            slug: body.slug || "",
            dryRun: Boolean(body.dry_run || !body.endpoint_url),
          },
          normalizeAndCheckUrl
        );
        return respond(jsonRes(res));
      } catch (err) {
        return respond(jsonRes({ error: err.message }, 400));
      }
    }

    // Creator Tax Compliance Toggle (W-9 / W-8BEN) & Consolidated Single-Vendor Invoice
    const wsDealTaxM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/ugc\/deals\/([^/]+)\/tax-form$/);
    if (method === "POST" && wsDealTaxM) {
      const ws = await loadSessionWorkspace(env, session, wsDealTaxM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const deal = (ws.creator_deals || []).find((d) => d.id === wsDealTaxM[2]);
      if (!deal) return respond(jsonRes({ error: "Deal not found" }, 404));
      const body = await request.json().catch(() => ({}));
      deal.tax_form_status = body.status === "verified" ? "verified" : "pending";
      deal.tax_form_type = body.form_type || "W-9";
      deal.updated_at = new Date().toISOString();
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes({ ok: true, deal }));
    }

    const wsInvoiceM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/ugc\/invoice$/);
    if (method === "POST" && wsInvoiceM) {
      const ws = await loadSessionWorkspace(env, session, wsInvoiceM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      const token = `inv_${(await sha256Hex(`${ws.workspace_id}|inv|${Date.now()}`)).slice(0, 10)}`;
      const deals = ws.creator_deals || [];
      const totalCents = deals.reduce((a, d) => a + Number(d.agreed_total_cents || 0), 0);
      const inv = {
        token,
        invoice_number: `MQT-${new Date().toISOString().slice(0, 7).replace("-", "")}-${token.slice(4, 8).toUpperCase()}`,
        brand_name: ws.brand_dna?.brand_name || "Brand",
        domain: ws.brand_dna?.domain || "",
        agency_name: String(body.agency_name || "").trim() || "Marqit Consolidated Billing",
        total_cents: totalCents,
        platform_fee_cents: 0,
        deals,
        created_at: new Date().toISOString(),
      };
      await kvPutJson(env, `pub_invoice:${token}`, inv, 86400 * 30);
      const csvRows = [
        "Creator,Handle,Channel,Status,FTC_Verified,Tax_Form,Amount_USD,Marqit_Fee_USD",
        ...deals.map((d) =>
          [
            `"${String(d.creator_name || "").replace(/"/g, '""')}"`,
            d.creator_handle,
            d.channel,
            d.status,
            d.ftc_verified ? "YES" : "NO",
            d.tax_form_status || "pending",
            (Number(d.agreed_total_cents || 0) / 100).toFixed(2),
            "0.00",
          ].join(",")
        ),
      ].join("\n");
      return respond(jsonRes({ token, invoice_number: inv.invoice_number, invoice_url: `${PUBLIC_BASE_URL}/invoice/${token}`, total_usd: Number((totalCents / 100).toFixed(2)), csv: csvRows }));
    }

    // ==================== WAVE 5: SELF-HEALING MONITOR, VALIDATOR, PROMPT LAB & PORTABLE EXPORT ====================
    // Toggle 24/7 Autonomous Self-Healing Drift Monitor
    const wsMonToggleM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/monitor$/);
    if (method === "POST" && wsMonToggleM) {
      const ws = await loadSessionWorkspace(env, session, wsMonToggleM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      const enabled = Boolean(body.enabled);
      ws.monitor = { ...(ws.monitor || { history: [] }), enabled, updated_at: new Date().toISOString() };
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      const monList = (await kvGetJson(env, "sys:monitored_workspaces")) || [];
      const nextMon = enabled
        ? [ws.workspace_id, ...monList.filter((id) => id !== ws.workspace_id)].slice(0, 60)
        : monList.filter((id) => id !== ws.workspace_id);
      await kvPutJson(env, "sys:monitored_workspaces", nextMon, 86400 * 90);
      return respond(jsonRes({ ok: true, monitor: ws.monitor }));
    }

    // Run Live Self-Healing Drift Check Now
    const wsMonCheckM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/monitor\/check$/);
    if (method === "POST" && wsMonCheckM) {
      const ws = await loadSessionWorkspace(env, session, wsMonCheckM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const res = await runSelfHealingDriftCheck(ws, {
        normalizeAndCheckUrl,
        evaluateRobotsMatrix,
        checkEmailDns,
        sha256Hex,
        dispatchWorkspaceWebhook,
        selfAuditLoader: async () => {
          const assetRes = env.ASSETS ? await env.ASSETS.fetch(new Request("https://marqit.si/index.html")).catch(() => null) : null;
          return { html: assetRes && assetRes.ok ? await assetRes.text() : "", robotsTxt: robotsTxtBody() };
        },
      });
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes(res));
    }

    // Live RFC 9309 robots.txt & Schema.org JSON-LD Validator Playground
    const wsValidateM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/aeo\/validate-assets$/);
    if (method === "POST" && wsValidateM) {
      const ws = await loadSessionWorkspace(env, session, wsValidateM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      const result = validateRobotsAndSchema(body.robots_txt || "", body.json_ld || "", evaluateRobotsMatrix);
      return respond(jsonRes(result));
    }

    // Custom Buyer Prompt Lab (Add / Delete workspace-specific AI buyer prompts)
    const wsCustomPromptM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/aeo\/custom-prompts$/);
    if (method === "POST" && wsCustomPromptM) {
      const ws = await loadSessionWorkspace(env, session, wsCustomPromptM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const body = await request.json().catch(() => ({}));
      const promptText = String(body.prompt || "").trim().slice(0, 220);
      if (promptText.length < 8) return respond(jsonRes({ error: "Enter a buyer question (at least 8 characters)." }, 400));
      const item = {
        id: `cp_${crypto.randomUUID().slice(0, 8)}`,
        intent: String(body.intent || "Custom Buyer Query").trim().slice(0, 40),
        prompt: promptText,
        custom: true,
        added_at: new Date().toISOString(),
      };
      ws.custom_aeo_prompts = [item, ...(ws.custom_aeo_prompts || [])].slice(0, 15);
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes({ ok: true, item, custom_aeo_prompts: ws.custom_aeo_prompts }));
    }

    const wsCustomPromptDelM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/aeo\/custom-prompts\/([^/]+)$/);
    if (method === "DELETE" && wsCustomPromptDelM) {
      const ws = await loadSessionWorkspace(env, session, wsCustomPromptDelM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const pid = decodeURIComponent(wsCustomPromptDelM[2]);
      ws.custom_aeo_prompts = (ws.custom_aeo_prompts || []).filter((p) => p.id !== pid);
      await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      return respond(jsonRes({ ok: true, custom_aeo_prompts: ws.custom_aeo_prompts }));
    }

    // Portable Zero-Lock-In Workspace JSON Export
    const wsExportJsonM = pathname.match(/^\/api\/v1\/workspaces\/([^/]+)\/export\/json$/);
    if (method === "GET" && wsExportJsonM) {
      const ws = await loadSessionWorkspace(env, session, wsExportJsonM[1]);
      if (!ws) return respond(jsonRes({ error: "Workspace not found" }, 404));
      const payload = buildPortableWorkspaceExport(ws);
      const dom = String(ws.brand_dna?.domain || "workspace").replace(/[^a-z0-9.-]/gi, "-");
      return respond(new Response(JSON.stringify(payload, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="${dom}-marqit-backup.json"`,
          "Cache-Control": "no-store",
        },
      }));
    }

    // Fallback: serve static assets from Cloudflare Workers Static Assets
    return env.ASSETS.fetch(request);
  },

  async scheduled(event, env) {
    // Autonomous 24/7 Self-Healing Drift Monitor across enrolled workspaces
    const monList = (await kvGetJson(env, "sys:monitored_workspaces")) || [];
    let checked = 0;
    let alerts = 0;
    for (const wsId of monList.slice(0, 10)) {
      const ws = await kvGetJson(env, `ws:${wsId}`);
      if (!ws || !ws.monitor?.enabled) continue;
      const res = await runSelfHealingDriftCheck(ws, {
        normalizeAndCheckUrl,
        evaluateRobotsMatrix,
        checkEmailDns,
        sha256Hex,
        dispatchWorkspaceWebhook,
        selfAuditLoader: async () => {
          const assetRes = env.ASSETS ? await env.ASSETS.fetch(new Request("https://marqit.si/index.html")).catch(() => null) : null;
          return { html: assetRes && assetRes.ok ? await assetRes.text() : "", robotsTxt: robotsTxtBody() };
        },
      }).catch(() => null);
      if (res && res.ok) {
        checked += 1;
        if (res.staged_card_id) alerts += 1;
        await kvPutJson(env, `ws:${ws.workspace_id}`, ws);
      }
    }
    await kvPutJson(env, "sys:last_cron_tick", { cron: event.cron, at: new Date().toISOString(), checked, alerts }, 86400 * 14);
  },
};
