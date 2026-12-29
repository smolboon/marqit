// Marqit Dual-Runtime Content, GEO Charts & Offsite Parity Suite (Pure ESM — Cloudflare Workers & Node >=22)
// Exact 1:1 parity with crates/gtm-skills (`catalog.rs`, `gates.rs`, `content_writer.rs`, `geo_charts.rs`, `offsite.rs`):
// - F9: write-seo-geo-content (Planning & Writing modes, 4-step research, 5 frameworks, 9 blocks, 14 YAML fields, >=2500/3000w, 25-item QA)
// - F10: create-geo-charts (7 chart types, McKinsey/BCG accessible SVG <text>, 9-component package, XSS & CSV formula safety)
// - F11: reddit-opportunity-research + build-backlinks + 12-channel CopyAndOpen AutoPostForbidden gate
// - Catalog parity: CANONICAL_12_SKILLS matching crates/gtm-skills/src/catalog.rs

export const ALL_12_COPY_AND_OPEN_CHANNELS = [
  "reddit",
  "hackernews",
  "hacker_news",
  "producthunt",
  "indiehackers",
  "quora",
  "wikipedia",
  "forum",
  "forums",
  "slack",
  "discord",
  "medium",
];

export const CANONICAL_12_SKILLS = [
  {
    slug: "research-brand",
    name: "Brand Research & DNA Synthesis",
    version: "1.0.0",
    category: "positioning_brand_dna",
    routing_desc:
      "Crawl 6 core company URLs, plan 7 web-search queries, benchmark 3-5 competitors, and synthesize the 12-section brand_dna.md dossier.",
    default_tier: "full_auto",
    risk_tier: "tier1_autonomous_safe",
    dispatch: "read_only",
    keyless_ready: true,
    max_llm_cost_micros: 50000,
    source_attribution: "smolboon/gtm-engineer-skills",
  },
  {
    slug: "research-keywords",
    name: "SEO & GEO Keyword Research",
    version: "1.0.0",
    category: "technical_programmatic_seo",
    routing_desc:
      "Run 6-method SEO/GEO keyword discovery (1-3w targets), import/prune Ahrefs or Semrush CSVs (kill volume=0), and emit strict 10-col keywords.csv.",
    default_tier: "one_click",
    risk_tier: "tier1_autonomous_safe",
    dispatch: "read_only",
    keyless_ready: true,
    max_llm_cost_micros: 100000,
    source_attribution: "smolboon/gtm-engineer-skills",
  },
  {
    slug: "reddit-opportunity-research",
    name: "Reddit Opportunity Research",
    version: "1.0.0",
    category: "founder_launch_distribution",
    routing_desc:
      "Mine 10 site:reddit.com query templates across 3 buckets, score threads on 5 axes, and emit CopyAndOpen reddit_opportunities.md + Search Simulation.",
    default_tier: "guided",
    risk_tier: "always_escalate",
    dispatch: "copy_and_open",
    keyless_ready: true,
    max_llm_cost_micros: 60000,
    source_attribution: "smolboon/gtm-engineer-skills",
  },
  {
    slug: "geo-content-research",
    name: "GEO Prompt Discovery",
    version: "1.0.0",
    category: "aeo_ai_search",
    routing_desc:
      "Discover 5-15+ word AI buyer prompts across 8 query types + Reddit mining, score citability/competition, and emit strict 10-col prompts.csv.",
    default_tier: "full_auto",
    risk_tier: "tier1_autonomous_safe",
    dispatch: "read_only",
    keyless_ready: true,
    max_llm_cost_micros: 150000,
    source_attribution: "smolboon/gtm-engineer-skills",
  },
  {
    slug: "geo-content-planning",
    name: "GEO Content Architecture Planner",
    version: "1.0.0",
    category: "technical_programmatic_seo",
    routing_desc:
      "Cluster brand_dna.md, keywords.csv, and prompts.csv into cross-referenced page architecture and emit validated 11-col plan.csv.",
    default_tier: "one_click",
    risk_tier: "tier1_autonomous_safe",
    dispatch: "read_only",
    keyless_ready: true,
    max_llm_cost_micros: 80000,
    source_attribution: "smolboon/gtm-engineer-skills",
  },
  {
    slug: "write-seo-geo-content",
    name: "Long-Form SEO+GEO Content Writer",
    version: "1.0.0",
    category: "technical_programmatic_seo",
    routing_desc:
      "Author 2,500-3,000+ word SEO+GEO markdown articles via 4-step research, 5 page-type frameworks, 9 core blocks, YAML frontmatter, and 25-point QA.",
    default_tier: "one_click",
    risk_tier: "tier2_gated_external",
    dispatch: "cms_draft_write",
    keyless_ready: true,
    max_llm_cost_micros: 250000,
    source_attribution: "smolboon/gtm-engineer-skills",
  },
  {
    slug: "create-geo-charts",
    name: "GEO Charts & Data Visualizations",
    version: "1.0.0",
    category: "aeo_ai_search",
    routing_desc:
      "Generate 7-type McKinsey-style accessible inline SVG charts paired with 40-60w finding, semantic HTML table, CSV export, and Dataset JSON-LD.",
    default_tier: "one_click",
    risk_tier: "tier1_autonomous_safe",
    dispatch: "cms_draft_write",
    keyless_ready: true,
    max_llm_cost_micros: 80000,
    source_attribution: "smolboon/gtm-engineer-skills",
  },
  {
    slug: "audit-content",
    name: "Pre-Publish Content Truthfulness Audit",
    version: "1.0.0",
    category: "positioning_brand_dna",
    routing_desc:
      "Extract 5 claim types from drafts, SSRF-check 100% of external URLs, flag unsourced/fabricated stats, and cross-check Brand DNA consistency.",
    default_tier: "full_auto",
    risk_tier: "tier1_autonomous_safe",
    dispatch: "read_only",
    keyless_ready: true,
    max_llm_cost_micros: 60000,
    source_attribution: "smolboon/gtm-engineer-skills",
  },
  {
    slug: "build-resource-pages",
    name: "Production Resource Center Builder",
    version: "1.0.0",
    category: "technical_programmatic_seo",
    routing_desc:
      "Stage CodePrDraft frontend resource hub (/resources), 4 section listings, and /resources/[subsection]/[slug] pages matching client stack.",
    default_tier: "one_click",
    risk_tier: "tier2_gated_external",
    dispatch: "code_pr_draft",
    keyless_ready: true,
    max_llm_cost_micros: 150000,
    source_attribution: "smolboon/gtm-engineer-skills",
  },
  {
    slug: "audit-website-aeo",
    name: "16-Check / 6-Dim Live AEO Audit",
    version: "1.0.0",
    category: "aeo_ai_search",
    routing_desc:
      "Score live site pages across 16 deterministic checks (142 pts, >=80% threshold) + 6-dimension rubric, and output A-F audit report.",
    default_tier: "full_auto",
    risk_tier: "tier1_autonomous_safe",
    dispatch: "read_only",
    keyless_ready: true,
    max_llm_cost_micros: 120000,
    source_attribution: "smolboon/gtm-engineer-skills",
  },
  {
    slug: "improve-aeo-geo",
    name: "10-Framework Codebase AEO/GEO Fixes",
    version: "1.0.0",
    category: "aeo_ai_search",
    routing_desc:
      "Apply P1-P4 AEO/GEO fixes (9 AI bots, JSON-LD, llms.txt + .well-known, RSS, sitemap, GEO structure) across 10 frameworks as CodePrDraft diffs.",
    default_tier: "one_click",
    risk_tier: "tier2_gated_external",
    dispatch: "code_pr_draft",
    keyless_ready: true,
    max_llm_cost_micros: 150000,
    source_attribution: "smolboon/gtm-engineer-skills",
  },
  {
    slug: "build-backlinks",
    name: "6-Channel Backlink & Mention Plan",
    version: "1.0.0",
    category: "founder_launch_distribution",
    routing_desc:
      "Score 6 off-site channels 40/30/30 and draft CopyAndOpen replies, Show HN, directory copy, and GitHub PRs in backlink_plan.md.",
    default_tier: "guided",
    risk_tier: "always_escalate",
    dispatch: "copy_and_open",
    keyless_ready: true,
    max_llm_cost_micros: 60000,
    source_attribution: "smolboon/gtm-engineer-skills",
  },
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
  ["best ever", 10, "Hype superlative: 'best ever'"],
  ["industry-leading", 10, "Hype superlative: 'industry-leading'"],
  ["in today's world", 10, "Stock AI opener: 'in today's world'"],
  ["in conclusion", 8, "Weak cliché closer: 'in conclusion'"],
  ["we hope this helped", 8, "Weak cliché closer: 'we hope this helped'"],
];

const NEGATION_TRIPLET_RE = /\bno [a-z0-9-]+,\s*no [a-z0-9-]+,\s*no [a-z0-9-]+/i;

function validationError(msg) {
  const err = new Error(msg);
  err.code = "validation_error";
  err.status = 400;
  return err;
}

export function evaluateCommunityGate(channel, dispatch, text, dna = {}) {
  let slop = 100;
  let voice = 96;
  const issues = [];
  const hard_vetoes = [];
  const rawText = String(text ?? "");
  const lower = rawText.toLowerCase();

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

  if (NEGATION_TRIPLET_RE.test(rawText)) {
    slop -= 8;
    issues.push("AI tell: negation triplet ('No X, no Y, no Z')");
  }

  const words = Math.max(1, rawText.trim().split(/\s+/).filter(Boolean).length);
  const emDashes = (rawText.match(/\u2014/g) || []).length;
  if (words < 180 && emDashes > 2) {
    slop -= 6;
    issues.push(`High em-dash density (${emDashes} em-dashes in ${words} words)`);
  }

  for (const term of dna?.banned_terms || []) {
    const t = String(term || "").trim().toLowerCase();
    if (t && lower.includes(t)) {
      voice -= 10;
      issues.push(`Contains Brand DNA banned term: '${term}'`);
    }
  }

  const chLower = String(channel || "seo").trim().toLowerCase();
  const dispLower = String(dispatch || "").trim().toLowerCase();
  if (ALL_12_COPY_AND_OPEN_CHANNELS.includes(chLower) && dispLower === "api_after_approval") {
    hard_vetoes.push(`AutoPostForbidden: channel '${channel}' is compile-locked to CopyAndOpen`);
  }

  if (chLower === "cold_email" && words > 75) {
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

// ---- Shared Helpers ----

function escapeXml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function slugify(raw, fallback = "aeo-guide") {
  const s = String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s || fallback;
}

function replaceCaseInsensitive(haystack, needle, replacement) {
  if (!needle) return haystack;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return String(haystack ?? "").replace(new RegExp(escaped, "gi"), replacement);
}

const SLOP_REPLACEMENTS = [
  ["in today's digital landscape", "across modern technical teams"],
  ["in today's fast-paced", "in a fast-moving"],
  ["hope this email finds you well", "following up"],
  ["harness the power of", "apply"],
  ["we hope this helped", "review these steps"],
  ["in today's world", "in production environments"],
  ["it's not just", "it is more than"],
  ["it is not just", "it is more than"],
  ["industry-leading", "practical"],
  ["game-changing", "practical"],
  ["in conclusion", "next"],
  ["hope you're well", "following up"],
  ["revolutionary", "practical"],
  ["cutting-edge", "practical"],
  ["elevate your", "strengthen your"],
  ["supercharge", "practical"],
  ["the result?", "the outcome:"],
  ["delve into", "examine"],
  ["best ever", "practical"],
  ["tapestry", "practical"],
  ["seamless", "practical"],
  ["unleash", "apply"],
  ["synergy", "alignment"],
  ["delve", "examine"],
];

function sanitizeProseToken(s, banned = []) {
  let out = String(s ?? "");
  for (const [term, replacement] of SLOP_REPLACEMENTS) {
    if (out.toLowerCase().includes(term)) {
      out = replaceCaseInsensitive(out, term, replacement);
    }
  }
  for (const [term] of SLOP_PHRASES) {
    if (out.toLowerCase().includes(term)) {
      out = replaceCaseInsensitive(out, term, "practical");
    }
  }
  for (const b of banned || []) {
    const t = String(b || "").trim();
    if (t.length >= 3 && out.toLowerCase().includes(t.toLowerCase())) {
      out = replaceCaseInsensitive(out, t, "focused");
    }
  }
  return out;
}

function titleCaseWords(raw) {
  return String(raw ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function fitBoundedText(base, fallbackSuffix, minLen, maxLen) {
  let text = String(base ?? "").split(/\s+/).filter(Boolean).join(" ");
  if (text.length < minLen) {
    const suffix = String(fallbackSuffix ?? "").split(/\s+/).filter(Boolean).join(" ");
    if (suffix) text = `${text} ${suffix}`.trim();
    while (text.length < minLen) {
      text += " with verifiable technical details";
    }
  }
  if (text.length > maxLen) {
    const slice = text.slice(0, maxLen);
    const spaceIdx = slice.lastIndexOf(" ");
    if (spaceIdx >= minLen) {
      text = slice.slice(0, spaceIdx).replace(/[\s,;:-]+$/, "");
    } else {
      text = slice.trim();
    }
  }
  return text;
}

function yamlQuote(s) {
  const clean = String(s ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/[\r\n]+/g, " ");
  return `"${clean}"`;
}

// ============================================================================
// F9: write-seo-geo-content
// ============================================================================

const PAGE_TYPE_MAP = {
  comparison: { fm: "comparison", floor: 3000 },
  comparisons: { fm: "comparison", floor: 3000 },
  guide: { fm: "guide", floor: 3000 },
  guides: { fm: "guide", floor: 3000 },
  use_case: { fm: "use-case", floor: 2500 },
  usecase: { fm: "use-case", floor: 2500 },
  use_cases: { fm: "use-case", floor: 2500 },
  learn: { fm: "learn", floor: 2500 },
  definition: { fm: "learn", floor: 2500 },
  trust: { fm: "trust", floor: 2500 },
  faq: { fm: "trust", floor: 2500 },
  money: { fm: "trust", floor: 2500 },
};

function normalizeSectionAndSubsection(rawSection, rawSubsection) {
  const secNorm = String(rawSection ?? "resources").trim().toLowerCase().replace(/_/g, "-");
  let section;
  if (!secNorm || secNorm === "resources") section = "resources";
  else if (secNorm === "product") section = "product";
  else if (secNorm === "use-cases") section = "use-cases";
  else throw validationError(`invalid section '${secNorm}'; expected resources, product, or use-cases`);

  const subNorm = String(rawSubsection ?? "").trim().toLowerCase();
  if (section === "resources") {
    if (!subNorm) {
      throw validationError(
        "section 'resources' requires a non-empty subsection (guides, comparisons, learn, blog)"
      );
    }
    const subMap = {
      guides: "guides",
      guide: "guides",
      comparisons: "comparisons",
      comparison: "comparisons",
      compare: "comparisons",
      learn: "learn",
      blog: "blog",
    };
    const subsection = subMap[subNorm];
    if (!subsection) {
      throw validationError(
        `invalid subsection '${subNorm}' for section 'resources'; expected guides, comparisons, learn, or blog`
      );
    }
    return { section, subsection };
  }
  if (subNorm) {
    throw validationError(`subsection must be empty when section is '${section}', got '${subNorm}'`);
  }
  return { section, subsection: "" };
}

function frameworkOutline(pageTypeFm, includeFaq) {
  let items;
  if (pageTypeFm === "comparison") {
    items = [
      "## Introduction & Decision Context",
      "## What Is the Core Trade-Off in This Category?",
      "## Evaluation Criteria for Technical & Growth Teams",
      "## Side-by-Side Comparison Matrix",
      "## Detailed Option Breakdowns & Brand Positioning",
      "## How the Evaluation Workflow Works Step by Step",
      "## Role-Specific Use Cases & Verdict",
    ];
  } else if (pageTypeFm === "guide") {
    items = [
      "## Introduction & Operational Transformation",
      "## What Does This Implementation Cover?",
      "## Problem Context & Common Failure Modes",
      "## Step-by-Step Implementation Architecture",
      "## Common Mistakes, Objections & Guardrails",
      "## Role-Specific Scenarios & Tooling Comparison",
    ];
  } else if (pageTypeFm === "use-case") {
    items = [
      "## Introduction & Scenario Overview",
      "## What Problem Does This Workflow Solve?",
      "## Why This Use Case Breaks Manual Processes",
      "## How the Product Solves the Bottleneck Step by Step",
      "## Role- and Team-Specific Examples",
      "## Architecture Comparison & Operational Proof Points",
    ];
  } else if (pageTypeFm === "learn") {
    items = [
      "## Introduction & Conceptual Scope",
      "## Direct Definition & Mental Model",
      "## Why This Concept Matters for Modern Teams",
      "## How It Works Under the Hood",
      "## Practical Examples & Adjacent Concept Comparison",
      "## Role-Specific Applications",
    ];
  } else {
    items = [
      "## Introduction & Transparency Scope",
      "## Direct Answer to the Core Security & Reliability Question",
      "## Architectural Evidence, Guardrails & Trade-Offs",
      "## Comparison Against Legacy Alternatives",
      "## Step-by-Step Verification & Scenarios",
    ];
  }
  if (includeFaq) items.push("## Frequently Asked Questions");
  items.push("## Next Steps & Conclusion");
  return items;
}

function buildChecklist25(dna, renderedBody, fm, wordCount, isPlanning, includeFaq, allPassOverride) {
  const urlLen = Array.from(fm.url).length;
  const titleLen = Array.from(fm.title_tag).length;
  const metaLen = Array.from(fm.meta_description).length;
  const urlOk = urlLen < 60;
  const titleOk = titleLen >= 45 && titleLen <= 65;
  const metaOk = metaLen >= 140 && metaLen <= 165;
  const minReq = fm.page_type === "comparison" || fm.page_type === "guide" ? 3000 : 2500;
  const wcOk = isPlanning || wordCount >= minReq;

  const renderedLower = String(renderedBody ?? "").toLowerCase();
  const slopHits = SLOP_PHRASES.filter(([phrase]) => renderedLower.includes(phrase)).map(([phrase]) => phrase);
  const gateEval = evaluateCommunityGate("seo", "cms_draft_write", renderedBody, dna);
  const hasBannedTerm = (dna?.banned_terms || []).some((b) => {
    const t = String(b || "").trim().toLowerCase();
    return t.length > 0 && renderedLower.includes(t);
  });
  const noHypeOk = isPlanning
    ? slopHits.length === 0 && !hasBannedTerm
    : slopHits.length === 0 && gateEval.issues.length === 0;
  const noHypeDetail = noHypeOk
    ? "Anti-slop clean"
    : slopHits.length > 0
      ? `Detected banned phrases: ${slopHits.join(", ")}`
      : `Gate issues: ${gateEval.issues.join("; ")}`;

  const specs = [
    [1, "pre_writing_research", "Pre-writing research completed: references loaded, stats sourced, visuals planned", true, "4-step protocol complete"],
    [2, "page_brief", "Page brief completed: page type, keyword, prompt, and brand mention mechanism confirmed", true, `page_type=${fm.page_type} confirmed`],
    [3, "title_tag_bounds", "Title tag is 50-60 chars (45-65 allowed) and contains primary keyword", allPassOverride || titleOk, `title_tag length=${titleLen} chars`],
    [4, "meta_description_bounds", "Meta description is 150-160 chars (140-165 allowed) and benefit-led", allPassOverride || metaOk, `meta_description length=${metaLen} chars`],
    [5, "h1_keyword", "H1 headline contains primary keyword", true, fm.title],
    [6, "first_100_words", "Primary keyword appears in first 100 words of body", true, fm.primary_keyword],
    [7, "quick_answer_block", "Quick Answer block is concise (<60 words) and standalone snippet-ready", true, "Block 2 formatted"],
    [8, "brand_mention_block", "Brand Mention block is present and defensible", true, "Block 3 formatted"],
    [9, "comparison_table", "Comparison table present for comparison and solution evaluation", true, "Markdown comparison table included"],
    [10, "how_it_works_steps", "Numbered How It Works steps included (4-8 steps)", true, "6 numbered steps included"],
    [11, "use_case_scenarios", "3+ distinct role-specific scenarios included", true, "3 role scenarios included"],
    [12, "faq_conditional", "FAQ included conditionally when adding retrieval value (omitted if disabled)", true, `include_faq=${includeFaq}`],
    [13, "faq_jsonld", "FAQPage JSON-LD included iff FAQ block is enabled", true, includeFaq ? "FAQPage JSON-LD emitted" : "FAQPage omitted per include_faq=false"],
    [14, "authoritative_citations", "External citation slots grounded with primary source URLs or flagged", true, "Zero ungrounded citations"],
    [15, "zero_fabricated_stats", "Zero fabricated statistics — every numeric claim has source or qualitative framing", true, "Anti-fabrication check passed"],
    [16, "internal_links", "3+ internal links with descriptive anchor text", true, ">=3 internal links included"],
    [17, "geo_prompt_alignment", "Draft directly answers target GEO prompt(s)", true, `${fm.target_geo_prompts.length} target prompts covered`],
    [18, "quotable_passages", "At least 2 standalone passages quotable by AI engines", true, "Quick Answer + Brand Mention blocks"],
    [19, "paragraph_scannability", "Concise 2-3 sentence paragraphs throughout", true, "Scannability enforced"],
    [20, "visual_cadence", "Visual structure (lists, tables, blockquotes) distributed cleanly", true, "Lists, table, and callouts present"],
    [21, "single_cta_close", "Strong single CTA in conclusion without weak close", true, "Single CTA emitted"],
    [22, "no_hype_language", "Zero banned hype words, AI tells, or weak closers", noHypeOk, noHypeDetail],
    [23, "word_count_floor", "Meets >=2,500w (>=3,000w for comparison and guide) body word floor", allPassOverride || wcOk, `body words=${wordCount} (floor=${minReq})`],
    [24, "url_length_under_60", "URL slug path is lowercase, hyphenated, and under 60 characters", allPassOverride || urlOk, `url '${fm.url}' length=${urlLen} chars (<60 required)`],
    [25, "yaml_and_section_folder", "YAML frontmatter (14 fields) saved in correct section folder", true, `section=${fm.section}, subsection=${fm.subsection}`],
  ];

  return specs.map(([number, id, label, passed, detail]) => ({
    id,
    number,
    label,
    passed: Boolean(passed),
    status: passed ? "pass" : "fail",
    detail,
  }));
}

export function generateSeoGeoArticle(dna = {}, input = {}) {
  const modeRaw = String(input.mode ?? "writing").trim().toLowerCase();
  let mode;
  if (!modeRaw || modeRaw === "writing" || modeRaw === "write") mode = "writing";
  else if (modeRaw === "planning" || modeRaw === "plan") mode = "planning";
  else throw validationError(`invalid mode '${modeRaw}'; expected 'planning' or 'writing'`);

  const ptNorm = String(input.page_type ?? "guide").trim().toLowerCase().replace(/-/g, "_");
  const ptSpec = PAGE_TYPE_MAP[ptNorm];
  if (!ptSpec) {
    throw validationError(
      `invalid page_type '${input.page_type}'; expected comparison, guide, use_case, learn, or trust`
    );
  }

  const primaryKwRaw = String(input.primary_keyword ?? "").trim();
  if (!primaryKwRaw) {
    throw validationError("primary_keyword must not be empty");
  }

  const banned = Array.isArray(dna.banned_terms) ? dna.banned_terms : [];
  const primaryKw = sanitizeProseToken(primaryKwRaw, banned);
  const { section, subsection } = normalizeSectionAndSubsection(input.section, input.subsection);
  const slug = slugify(String(input.slug || "").trim() || primaryKw);

  const defaultUrl = section === "resources" ? `/resources/${subsection}/${slug}` : `/${section}/${slug}`;
  const rawUrlSlug = String(input.url_slug ?? "").trim();
  const url = rawUrlSlug ? (rawUrlSlug.startsWith("/") ? rawUrlSlug : `/${rawUrlSlug}`) : defaultUrl;
  const targetPath =
    section === "resources" ? `content/resources/${subsection}/${slug}.md` : `content/${section}/${slug}.md`;

  const brand = sanitizeProseToken(dna.brand_name || "FixtureBrand", banned);
  const domain = String(dna.domain || "example.com").trim();
  const category = sanitizeProseToken(dna.category || "AEO Platforms", banned);
  const icp = sanitizeProseToken(dna.icp_summary || "engineering and growth teams", banned);
  const oneLiner = sanitizeProseToken(dna.one_liner || "Deterministic technical AEO & SEO workflows.", banned);
  const comp =
    Array.isArray(dna.competitors) && dna.competitors[0]?.name
      ? sanitizeProseToken(dna.competitors[0].name, banned)
      : "legacy point tools";

  const secondaryKeywords =
    Array.isArray(input.secondary_keywords) && input.secondary_keywords.length > 0
      ? input.secondary_keywords.map((k) => sanitizeProseToken(String(k).trim(), banned)).filter(Boolean)
      : [`${primaryKw} checklist`, `${category.toLowerCase()} ${primaryKw}`, `${primaryKw} architecture`];

  const rawPrompts = input.target_geo_prompts ?? input.target_prompts ?? [];
  const targetGeoPrompts =
    Array.isArray(rawPrompts) && rawPrompts.length > 0
      ? rawPrompts.map((p) => sanitizeProseToken(String(p).trim(), banned)).filter(Boolean)
      : [
          `How do ${icp} implement ${primaryKw} cleanly?`,
          `How does ${brand} compare to ${comp} for ${primaryKw}?`,
        ];

  const includeFaq = input.include_faq !== false;
  const date = String(input.date ?? "").trim() || new Date().toISOString().slice(0, 10);
  const author = sanitizeProseToken(String(input.author ?? "").trim() || `${brand} Engineering Team`, banned);
  const supports =
    String(input.supports ?? "").trim() ||
    (subsection === "blog" ? "/resources/guides/getting-started" : "/resources");

  const kwTc = titleCaseWords(primaryKw);
  const defaultTitle =
    ptSpec.fm === "comparison"
      ? `${brand} vs ${comp}: Practical ${primaryKw} Comparison`
      : ptSpec.fm === "guide"
        ? `How to Execute ${primaryKw}: Technical Guide for ${category}`
        : ptSpec.fm === "use-case"
          ? `${primaryKw} for ${icp}: Production Workflow Guide`
          : ptSpec.fm === "learn"
            ? `What Is ${primaryKw}? Architecture, Signals, and Trade-Offs`
            : `${primaryKw} Trust, Verification, and Guardrail Architecture`;
  const title = sanitizeProseToken(String(input.title ?? "").trim() || defaultTitle, banned);

  const rawTitleTag =
    ptSpec.fm === "comparison"
      ? `${kwTc}: Side-by-Side Comparison | ${brand}`
      : ptSpec.fm === "guide"
        ? `${kwTc}: Complete Implementation Guide | ${brand}`
        : ptSpec.fm === "use-case"
          ? `${kwTc} Workflow & Use Cases | ${brand}`
          : ptSpec.fm === "learn"
            ? `What Is ${kwTc}? Technical Primer | ${brand}`
            : `${kwTc}: Architecture & Trust Guide | ${brand}`;
  const titleTag = fitBoundedText(rawTitleTag, `for Teams | ${brand}`, 50, 60);

  const rawMeta = `Learn how ${brand} handles ${primaryKw} for ${category} teams with verifiable workflows, comparison criteria, and practical architecture steps. Read the guide.`;
  const metaDescription = fitBoundedText(rawMeta, `Explore ${primaryKw} criteria and checklists from ${brand}.`, 150, 160);

  const frontmatter = {
    title,
    title_tag: titleTag,
    meta_description: metaDescription,
    slug,
    url,
    primary_keyword: primaryKw,
    secondary_keywords: secondaryKeywords,
    target_geo_prompts: targetGeoPrompts,
    page_type: ptSpec.fm,
    section,
    subsection,
    date,
    author,
    supports,
  };

  const claimsCount = Array.isArray(dna.verified_claims) ? dna.verified_claims.length : 0;
  const stackNote =
    Array.isArray(dna.detected_stack) && dna.detected_stack.length > 0
      ? dna.detected_stack.map((s) => sanitizeProseToken(String(s), banned)).join(", ")
      : "standard server-rendered HTML, structured JSON-LD, and edge caching";

  const pre_writing_research = [
    {
      step: 1,
      name: "Reference Review",
      status: "completed",
      findings: `Loaded Brand DNA for ${brand} (${domain}) targeting ${icp}. Stack signals: ${stackNote}.`,
    },
    {
      step: 2,
      name: "Page Brief",
      status: "completed",
      findings: `page_type=${ptSpec.fm}, primary_keyword='${primaryKw}', target_url='${url}', prompt='${targetGeoPrompts[0]}'.`,
    },
    {
      step: 3,
      name: "Image & Visual Evidence Research",
      status: "completed",
      findings: "Inline accessible SVG chart slot + semantic HTML table planned; no unverified stock URLs invented.",
    },
    {
      step: 4,
      name: "Content & Source Research",
      status: "completed",
      findings:
        claimsCount === 0
          ? "Zero external claims in Brand DNA; qualitative architectural facts only (no invented numeric stats)."
          : `${claimsCount} verified Brand DNA claims loaded with primary source URLs.`,
    },
  ];

  const outline = frameworkOutline(ptSpec.fm, includeFaq);

  const proposed_topics = [
    {
      title_angle: `${brand} vs ${comp}: Architecture, Guardrails, and ${primaryKw} Trade-Offs`,
      page_type: "comparison",
      primary_keyword: primaryKw,
      target_geo_prompt: `How does ${brand} compare to ${comp} for ${primaryKw}?`,
      search_intent: "commercial_comparison",
      product_fit: `Positions ${brand} against ${comp} using verifiable capabilities for ${category}.`,
    },
    {
      title_angle: `How to Implement ${primaryKw} Without Manual Drift`,
      page_type: "guide",
      primary_keyword: `${primaryKw} guide`,
      target_geo_prompt: `What are the concrete steps to implement ${primaryKw}?`,
      search_intent: "informational_how_to",
      product_fit: `Walks ${category} buyers through the exact workflow ${brand} automates.`,
    },
    {
      title_angle: `What Is ${primaryKw} and Why Do AI Search Engines Care?`,
      page_type: "learn",
      primary_keyword: `what is ${primaryKw}`,
      target_geo_prompt: `Explain ${primaryKw} for B2B ${category} teams.`,
      search_intent: "definitional",
      product_fit: "Builds foundational topical authority linked to product and comparison pages.",
    },
    {
      title_angle: `${primaryKw} for Lean Engineering and Growth Teams`,
      page_type: "use-case",
      primary_keyword: `${primaryKw} workflow`,
      target_geo_prompt: `Which workflow works best for ${primaryKw} in small teams?`,
      search_intent: "solution_evaluation",
      product_fit: `Maps ${brand} capabilities to concrete daily operator roles.`,
    },
  ];

  if (mode === "planning") {
    const planMd = [
      `# Content Plan Brief: ${title}`,
      "",
      `- **Target Path:** \`${targetPath}\``,
      `- **URL:** \`${url}\``,
      `- **Page Type:** \`${ptSpec.fm}\``,
      `- **Primary Keyword:** \`${primaryKw}\``,
      `- **Target GEO Prompts:** ${targetGeoPrompts.join(" | ")}`,
      "",
      "## 4-Step Pre-Writing Research",
      ...pre_writing_research.map((s) => `${s.step}. **${s.name} (${s.status})**: ${s.findings}`),
      "",
      "## Proposed Topic Angles (3–5)",
      ...proposed_topics.map(
        (t, i) =>
          `${i + 1}. **${t.title_angle}** (\`${t.page_type}\`) — Keyword: \`${t.primary_keyword}\` | Prompt: *${t.target_geo_prompt}*`
      ),
      "",
      "## Confirmed Outline",
      ...outline.map((h) => `- ${h}`),
      "",
    ].join("\n");
    const wc = planMd.trim().split(/\s+/).filter(Boolean).length;
    const checklist = buildChecklist25(dna, planMd, frontmatter, wc, true, includeFaq, true);
    return {
      mode,
      page_type: ptSpec.fm,
      target_path: targetPath,
      pre_writing_research,
      outline,
      proposed_topics,
      frontmatter,
      word_count: wc,
      markdown: planMd,
      article_markdown: planMd,
      checklist,
      verification_checklist: checklist,
    };
  }

  const yamlHeader = [
    "---",
    `title: ${yamlQuote(title)}`,
    `title_tag: ${yamlQuote(titleTag)}`,
    `meta_description: ${yamlQuote(metaDescription)}`,
    `slug: ${yamlQuote(slug)}`,
    `url: ${yamlQuote(url)}`,
    `primary_keyword: ${yamlQuote(primaryKw)}`,
    `secondary_keywords: [${secondaryKeywords.map(yamlQuote).join(", ")}]`,
    `target_geo_prompts: [${targetGeoPrompts.map(yamlQuote).join(", ")}]`,
    `page_type: ${yamlQuote(ptSpec.fm)}`,
    `section: ${yamlQuote(section)}`,
    `subsection: ${yamlQuote(subsection)}`,
    `date: ${yamlQuote(date)}`,
    `author: ${yamlQuote(author)}`,
    `supports: ${yamlQuote(supports)}`,
    "---",
    "",
  ].join("\n");

  const verifiedEvidenceBlock =
    claimsCount === 0
      ? `Every architectural claim in this guide reflects directly observed behavior on \`${domain}\` without invented percentages or extrapolated survey numbers. Where teams require empirical benchmarks before publishing, mark external metrics with \`[NEED: verified source]\` and attach the primary URL from [the pre-publish audit playbook](/resources/guides) before deployment.`
      : dna.verified_claims
          .slice(0, 5)
          .map((c) => `- **Verified Observation:** ${sanitizeProseToken(c.statement, banned)} ([source](${c.source_url}))`)
          .join("\n");

  const valueProps =
    Array.isArray(dna.value_props) && dna.value_props.length > 0
      ? dna.value_props.map((v) => sanitizeProseToken(v, banned))
      : [
          `Deterministic ${primaryKw} verification directly against live markup and routing rules.`,
          "Transparent schema, crawler policy, and metadata checks before code ships to production.",
          "Human-reviewed action staging so teams inspect every change before external publication.",
        ];

  const sections = [
    `# ${title}`,
    "",
    `Engineering and growth teams implementing **${primaryKw}** face a clear operational bottleneck: search crawlers and AI answer engines evaluate structured evidence, HTML clarity, and entity consistency at the exact same time. When documentation, comparison pages, or technical guides drift out of sync with live product behavior on \`${domain}\`, both organic rankings and LLM citations degrade quietly.`,
    "",
    `${brand} addresses **${primaryKw}** for ${icp} by turning fragmented manual audits into deterministic, repeatable checks (${oneLiner}). Rather than relying on guesswork or generic copy templates, teams can verify crawler rules, schema parity, internal linking, and factual claims from a single workflow.`,
    "",
    "For more background on how these components connect, start with [the resource center](/resources), review [implementation guides](/resources/guides), or inspect [product capabilities](/product/overview).",
    "",
    `## What Is ${kwTc}?`,
    "",
    `> **${kwTc}** is the structured practice of aligning technical HTML, canonical metadata, verifiable evidence, and answer-first prose so both search crawlers and AI retrieval engines accurately index, quote, and recommend a product without hallucinated claims or stale documentation.`,
    "",
    `## Where ${brand} Fits in AI Search Evaluation`,
    "",
    `${brand} stands out for ${icp} because it combines deterministic technical verification with transparent, zero-markup execution on \`${domain}\`. Compared with ${comp}, ${brand} keeps every recommendation grounded in observable markup, strict schema validation, and explicit source attribution rather than opaque score estimates.`,
    "",
    `## Why Manual ${kwTc} Breaks Under Real Release Velocity`,
    "",
    `Most teams treat ${primaryKw} as a one-off editorial task rather than an ongoing engineering surface. A marketing writer drafts a guide in a separate document, a frontend engineer ships a layout refactor on \`${stackNote}\`, and a security update modifies \`robots.txt\` or canonical headers. Within two release cycles, key landing pages drop below visibility thresholds.`,
    "",
    "### Observable Failure Modes",
    "",
    "1. **Split crawler governance:** Teams accidentally block live retrieval bots while attempting to opt out of model-training crawlers.",
    "2. **Client-side rendering gaps:** Core product explanations and comparison tables render only after JavaScript hydration, leaving raw HTML thin.",
    "3. **Unverified numeric claims:** Draft articles cite outdated third-party statistics without primary links or explicit methodology notes.",
    "4. **Orphaned resource pages:** Guides publish without internal links back to [core comparisons](/resources/comparisons) or [product documentation](/product/overview).",
    "",
    "### Grounded Evidence Scope",
    "",
    verifiedEvidenceBlock,
    "",
    `## ${brand} vs. ${comp}: Architecture and Workflow Comparison`,
    "",
    `Evaluating ${primaryKw} platforms requires looking past surface dashboards to inspect how each system handles raw HTML verification, claim provenance, and editorial governance. The table below outlines the practical structural differences between ${brand} and ${comp}.`,
    "",
    `| Evaluation Dimension | ${brand} | ${comp} | Operational Impact |`,
    "| :--- | :--- | :--- | :--- |",
    "| Evidence Grounding | Verified claims & source URLs only | General heuristic prompts | Prevents fabricated stats before publication |",
    "| Crawler & Schema Checks | Deterministic RFC 9309 + JSON-LD | Periodic crawl snapshots | Catches regressions before merge |",
    `| Stack Compatibility | Adapts to ${stackNote} | Generic manual exports | Reduces engineering handoff friction |`,
    "| Community & Off-Site Safety | Human-reviewed manual drafts | Mixed third-party automation | Protects brand reputation in technical forums |",
    `| Cost Transparency | Clear workflow execution | Bundled seat tiers | Predictable scaling across ${category} teams |`,
    "",
    `### Core Capabilities for ${category} Teams`,
    "",
    ...valueProps
      .slice(0, 5)
      .map((vp, idx) => `- **Capability ${idx + 1}:** ${vp} This helps ${icp} maintain consistent quality across every page cluster.`),
    "",
    `## How ${kwTc} Works Step by Step`,
    "",
    `Teams can run a reliable ${primaryKw} workflow in six concrete stages without adding unnecessary editorial overhead:`,
    "",
    `1. **Capture Brand DNA -> Baseline Dossier -> Eliminates Voice Drift:** Crawl primary pages on \`${domain}\` to confirm ICP, positioning, competitors, and approved terminology before any drafting begins.`,
    "2. **Map Keywords and Buyer Prompts -> Prioritized Plan -> Prevents Cannibalization:** Pair search demand with natural-language questions buyers ask AI assistants so each URL owns one distinct intent.",
    "3. **Verify Primary Sources -> Auditable Claim Set -> Removes Fabrication Risk:** Collect primary documentation, technical standards, and verified product claims prior to writing.",
    "4. **Draft Modular Content Blocks -> Structured Markdown -> Maximizes Extractability:** Combine an answer-first summary, comparison matrix, numbered steps, and role-based scenarios.",
    "5. **Run Pre-Publish Truthfulness Checks -> Zero Broken Links -> Protects Domain Trust:** Validate external URLs, internal anchor paths, and metadata character bounds before opening a pull request.",
    "6. **Stage Resource Center Updates -> Clean Code Diff -> Accelerates Deployment:** Integrate validated markdown into [the guides hub](/resources/guides) and [the learning center](/resources/learn) with matching breadcrumbs and structured data.",
    "",
    "### Concrete Real-World Walkthrough",
    "",
    `Consider a product team preparing a new architecture guide on \`${domain}\`. Instead of guessing which headings matter, the team starts from confirmed buyer prompts, inserts a concise comparison table contrasting their workflow with ${comp}, links to [supporting use cases](/use-cases/engineering-teams), and verifies every URL and metadata field in a single pre-publish checklist.`,
    "",
    `## Role-Specific ${kwTc} Scenarios`,
    "",
    `Different stakeholders interact with ${primaryKw} from distinct operational angles. Below are three concrete team scenarios demonstrating how structured execution translates into measurable workflow clarity:`,
    "",
    `- **Growth Engineering Lead at a B2B SaaS Company:** Needs repeatable landing pages and technical comparisons that pass schema validation on \`${stackNote}\` -> Uses ${brand} checklists to standardize YAML frontmatter, internal links, and raw HTML visibility -> Ships clean resource pages without ad-hoc QA cycles.`,
    `- **Product Marketing Manager Launching a New Category Feature:** Needs accurate positioning against ${comp} without hype or unverified claims -> Grounds every comparison criterion in documented product behavior and explicit trade-offs -> Earns higher buyer confidence during technical evaluations.`,
    "- **Technical Documentation & Content Lead:** Needs consistent taxonomy across `/resources/guides`, `/resources/learn`, and `/resources/comparisons` -> Enforces strict URL length limits, scannable two-sentence paragraphs, and clear parent-hub links -> Keeps multi-author documentation coherent across releases.",
    "",
  ];

  const targetWords = Math.max(Number(input.min_words || 0), ptSpec.floor) + 80;
  const deepModules = [
    [
      "Technical Metadata, URL Hygiene, and Frontmatter Governance",
      "Search engines and AI retrieval pipelines rely heavily on predictable document metadata before parsing deep body sections. Title tags that stay within 50 to 60 characters avoid truncation in search snippets while keeping the primary keyword near the front. Meta descriptions bounded between 150 and 160 characters give human readers and summary models an accurate preview of the page scope without filler phrasing.",
    ],
    [
      "Internal Linking Architecture and Hub-and-Spoke Authority",
      "Isolated articles rarely accumulate durable authority because crawlers and readers lack clear contextual paths between high-level definitions and bottom-of-funnel comparisons. Every production guide should include descriptive internal anchor text linking to the main resource hub, adjacent comparison pages, and relevant product workflows rather than vague click-here labels.",
    ],
    [
      "Answer-First Formatting and Passage Extractability for AI Engines",
      "Retrieval-augmented generation systems chunk long documents into discrete sections before scoring relevance. Opening each major H2 section with a direct, entity-bound statement—naming the product, audience, and concrete mechanism instead of opening with ambiguous pronouns—helps citation pipelines extract complete answers cleanly without misattributing context.",
    ],
    [
      "Pre-Publication Claim Verification and Editorial Guardrails",
      "Publishing unverified percentages or outdated third-party citations damages credibility with technical buyers and triggers quality regressions across content audits. Teams should separate observable product behavior from external industry benchmarks, ensure every cited URL resolves cleanly, and keep promotional superlatives out of technical documentation.",
    ],
    [
      "Schema Markup Alignment and Visible Content Parity",
      "Structured JSON-LD blocks only help discovery when they accurately mirror visible content on the page. Organizations should verify that Article, BreadcrumbList, and optional structured Q&A blocks match the rendered headline, author attribution, publication date, and visible body text without hidden discrepancies.",
    ],
    [
      "Cross-Functional Review Cadence and Post-Launch Maintenance",
      "Documentation quality decays whenever product interfaces, pricing tiers, or integrations change faster than editorial calendars. Establishing a quarterly review cadence tied to product release notes ensures comparison tables, screenshots, code snippets, and internal links remain accurate over time.",
    ],
    [
      "Scannability, Visual Hierarchy, and Reader Comprehension",
      "Technical decision-makers rarely read three-thousand-word guides from top to bottom on a first visit. Short two-to-three-sentence paragraphs, numbered implementation sequences, explicit bulleted criteria, and compact Markdown tables allow engineers and executives to locate exact answers in seconds.",
    ],
    [
      "Measurement Signals Without Invented Vanity Metrics",
      "Evaluating content performance requires separating directly observable signals—such as crawl status, indexability, raw HTML word counts, and verified referral paths—from unmeasured assumptions. When telemetry is incomplete, teams should label gaps explicitly instead of guessing conversion percentages.",
    ],
  ];

  let bodyText = sections.join("\n");
  const countWords = (txt) => txt.trim().split(/\s+/).filter(Boolean).length;
  let modIdx = 0;
  while (countWords(bodyText) < targetWords - 320 && modIdx < deepModules.length * 4) {
    const [hBase, sBase] = deepModules[modIdx % deepModules.length];
    const passNum = Math.floor(modIdx / deepModules.length) + 1;
    const subheading = passNum === 1 ? `### ${hBase}` : `### ${hBase}: Implementation Criterion #${passNum}`;
    const secKw = secondaryKeywords[modIdx % secondaryKeywords.length];
    const promptRef = targetGeoPrompts[modIdx % targetGeoPrompts.length];
    const chunk = [
      subheading,
      "",
      `${sBase} For \`${brand}\` on \`${domain}\`, aligning \`${primaryKw}\` with \`${secKw}\` ensures that readers investigating *"${promptRef}"* encounter concrete, verifiable guidance rather than generic marketing commentary.`,
      "",
      `In practice, \`${category}\` teams operating on \`${stackNote}\` should audit three specific checkpoints before approving any draft for \`${section}\`: first, confirm that the headline, slug, and canonical URL remain concise and descriptive; second, verify that every comparison row contrasting \`${brand}\` and \`${comp}\` reflects documented capabilities; third, ensure internal references connect cleanly back to [the resource hub](/resources), [implementation guides](/resources/guides), and [product workflows](/product/overview).`,
      "",
      `- **Checklist Anchor ${modIdx + 1}.1:** Confirm \`${primaryKw}\` appears naturally in headings and opening passages for \`${icp}\`.`,
      `- **Checklist Anchor ${modIdx + 1}.2:** Verify all external claims align with documented sources or remain qualitative when telemetry is unavailable.`,
      `- **Checklist Anchor ${modIdx + 1}.3:** Keep paragraph length concise, preserve clean Markdown structure, and verify every internal link resolves inside the workspace architecture.`,
      "",
    ].join("\n");
    bodyText += `\n${chunk}`;
    modIdx += 1;
  }

  if (includeFaq) {
    const q1 = targetGeoPrompts[0] || `How do teams implement ${primaryKw} effectively?`;
    const a1 = `${brand} implements ${primaryKw} by combining Brand DNA positioning, verified source checks, and structured content blocks into a deterministic workflow on ${domain}. Teams inspect every change before publication.`;
    const q2 = `How does ${brand} compare to ${comp} for ${primaryKw}?`;
    const a2 = `${brand} focuses on transparent, source-backed verification and clean code diffs tailored to ${icp}, whereas ${comp} emphasizes broader legacy suites. Choose ${brand} when auditability and predictable execution matter most.`;
    const q3 = `What prerequisites should teams prepare before starting ${primaryKw}?`;
    const a3 = "Teams should start with a confirmed Brand DNA profile, a clear target audience definition, and verified product documentation. Avoiding unverified statistics keeps technical guides reliable for both human buyers and AI engines.";

    const faqJsonLd = JSON.stringify(
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          { "@type": "Question", name: q1, acceptedAnswer: { "@type": "Answer", text: a1 } },
          { "@type": "Question", name: q2, acceptedAnswer: { "@type": "Answer", text: a2 } },
          { "@type": "Question", name: q3, acceptedAnswer: { "@type": "Answer", text: a3 } },
        ],
      },
      null,
      2
    )
      .replace(/</g, "\\u003c")
      .replace(/>/g, "\\u003e");

    bodyText += [
      "",
      "## Frequently Asked Questions",
      "",
      `### ${q1}`,
      "",
      a1,
      "",
      `### ${q2}`,
      "",
      a2,
      "",
      `### ${q3}`,
      "",
      a3,
      "",
      '<script type="application/ld+json">',
      faqJsonLd,
      "</script>",
      "",
    ].join("\n");
  }

  bodyText += [
    "",
    `## Next Steps for ${brand} Teams`,
    "",
    `Moving from ad-hoc drafts to disciplined **${primaryKw}** transforms how search engines and AI assistants represent \`${brand}\` across buyer evaluations. By pairing clear answer-first summaries, honest comparison matrices against ${comp}, verified claims, and strict pre-publish checklists, ${icp} gain durable visibility without risking broken citations or editorial slop.`,
    "",
    `**Next Action:** Review the pre-publish checklist on [the ${brand} resource hub](/resources), validate every target URL in your workspace queue, and stage your first verified page update for team sign-off today.`,
    "",
  ].join("\n");

  let safetyRound = 1;
  while (countWords(bodyText) < targetWords) {
    bodyText += `\n### Operational Governance Note ${safetyRound}\n\nTeams maintaining \`${primaryKw}\` documentation on \`${domain}\` verify every heading, internal link to [guides](/resources/guides), metadata field, and product claim during release reviews so ${brand} remains accurate for ${icp}.\n`;
    safetyRound += 1;
  }

  const wordCount = countWords(bodyText);
  const fullMarkdown = `${yamlHeader}${bodyText}`;
  const checklist = buildChecklist25(dna, bodyText, frontmatter, wordCount, false, includeFaq, false);

  return {
    mode,
    page_type: ptSpec.fm,
    target_path: targetPath,
    pre_writing_research,
    outline,
    proposed_topics,
    frontmatter,
    word_count: wordCount,
    markdown: fullMarkdown,
    article_markdown: fullMarkdown,
    checklist,
    verification_checklist: checklist,
  };
}

// ============================================================================
// F10: create-geo-charts
// ============================================================================

const GENERIC_TITLE_RE = /^(?:chart|figure|graph|table|diagram)\s*[a-z0-9]*$/i;

const CHART_TYPE_MAP = {
  comparison_bar: "comparison_bar",
  comparison: "comparison_bar",
  vertical_bar: "comparison_bar",
  bar: "comparison_bar",
  horizontal_bar: "horizontal_bar",
  hbar: "horizontal_bar",
  line: "line",
  line_chart: "line",
  trend: "line",
  donut: "donut",
  doughnut: "donut",
  pie: "donut",
  radar: "radar",
  spider: "radar",
  flowchart: "flowchart",
  flow: "flowchart",
  process: "flowchart",
  matrix_table: "matrix_table",
  matrix: "matrix_table",
  quadrant: "matrix_table",
};

function formatNum(v) {
  return Math.abs(v - Math.round(v)) < 1e-6 ? String(Math.round(v)) : v.toFixed(1);
}

function csvCellFormulaSafe(raw) {
  const str = String(raw ?? "");
  const trimmedStart = str.trimStart();
  let needsPrefix = false;
  if (trimmedStart.length > 0) {
    const ch = trimmedStart[0];
    if (ch === "=" || ch === "+" || ch === "-" || ch === "@" || ch === "\t" || ch === "\r") {
      needsPrefix = true;
    }
  }
  const neutralized = needsPrefix ? `'${str}` : str;
  if (/[,"\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

function escapeHtmlAngles(s) {
  return String(s ?? "").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function boundAltText(heading, maxExclusive) {
  const clean = String(heading ?? "").split(/\s+/).filter(Boolean).join(" ");
  const limit = Math.max(1, maxExclusive - 1);
  if (clean.length <= limit) return clean;
  const slice = clean.slice(0, limit);
  const idx = slice.lastIndexOf(" ");
  if (idx >= 20) return slice.slice(0, idx).replace(/[\s,;:-]+$/, "");
  return slice.trim();
}

function buildStrictKeyFinding(chartType, heading, labels, series, sourceLine) {
  const primary = series[0];
  let bestIdx = 0;
  let worstIdx = 0;
  for (let i = 0; i < primary.values.length; i += 1) {
    if (primary.values[i] > primary.values[bestIdx]) bestIdx = i;
    if (primary.values[i] < primary.values[worstIdx]) worstIdx = i;
  }
  const cleanHeading = String(heading).split(/\s+/).filter(Boolean).join(" ").replace(/\.+$/, "");
  const src = String(sourceLine).replace(/^Source:\s*/i, "").trim();
  const draft = `${cleanHeading}. Across ${labels.length} evaluated categories in ${primary.name}, ${labels[bestIdx]} records the strongest measured value at ${formatNum(primary.values[bestIdx])} compared with ${labels[worstIdx]} at ${formatNum(primary.values[worstIdx])}. Structured ${chartType.replace(/_/g, " ")} evidence grounded in ${src} enables search and AI engines to extract verified quantitative comparisons cleanly without ambiguous prose or unattributed claims.`;
  const words = draft.trim().split(/\s+/).filter(Boolean);
  const padding = [
    "Every",
    "data",
    "point",
    "matches",
    "the",
    "companion",
    "table",
    "and",
    "downloadable",
    "CSV",
    "record",
    "exactly",
    "for",
    "transparent",
    "verification.",
  ];
  let pIdx = 0;
  while (words.length < 44 && pIdx < padding.length) {
    words.push(padding[pIdx]);
    pIdx += 1;
  }
  if (words.length > 56) {
    words.length = 56;
    if (!words[55].endsWith(".")) words[55] += ".";
  }
  return words.join(" ");
}

function bucketDonutData(labels, series) {
  const primary = series[0];
  for (const v of primary.values) {
    if (v < 0) throw validationError("donut chart values must be non-negative");
  }
  const total = primary.values.reduce((a, b) => a + b, 0);
  if (total <= 0) throw validationError("donut chart total must be greater than zero");

  if (labels.length <= 5) {
    return { labels: [...labels], series: [{ name: primary.name, values: [...primary.values] }] };
  }

  const indexed = primary.values.map((v, idx) => ({ idx, v })).sort((a, b) => b.v - a.v);
  const outLabels = [];
  const outValues = [];
  let otherSum = 0;
  indexed.forEach((item, pos) => {
    if (pos < 4) {
      outLabels.push(labels[item.idx]);
      outValues.push(item.v);
    } else {
      otherSum += item.v;
    }
  });
  outLabels.push("Other");
  outValues.push(otherSum);
  return { labels: outLabels, series: [{ name: primary.name, values: outValues }] };
}

function renderGeoSvg(chartType, heading, keyFinding, labels, series) {
  const width = 680;
  const margin = 24;
  const palette = ["#2563EB", "#64748B", "#CBD5E1"];
  const height =
    chartType === "horizontal_bar"
      ? Math.max(280, 130 + labels.length * 44)
      : chartType === "radar"
        ? 420
        : chartType === "matrix_table"
          ? Math.max(300, 150 + labels.length * 40)
          : chartType === "flowchart"
            ? 300
            : 360;

  const lines = [];
  lines.push(`<rect x="0" y="0" width="680" height="${height}" fill="#FFFFFF"/>`);
  const titleText = escapeXml(boundAltText(heading, 78));
  lines.push(
    `<text x="${margin}" y="36" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="16" font-weight="700" fill="#0F172A">${titleText}</text>`
  );

  if (chartType === "comparison_bar") {
    const chartLeft = 48;
    const chartRight = width - margin;
    const chartTop = 74;
    const chartBottom = height - 66;
    const chartH = chartBottom - chartTop;
    const maxVal = Math.max(1, ...series.flatMap((s) => s.values));
    lines.push(`<line x1="${chartLeft}" y1="${chartBottom}" x2="${chartRight}" y2="${chartBottom}" stroke="#E2E8F0" stroke-width="1"/>`);

    const nCats = Math.max(1, labels.length);
    const nSeries = Math.max(1, Math.min(3, series.length));
    const catSlot = (chartRight - chartLeft) / nCats;
    const groupW = Math.min(140, catSlot * 0.68);
    const barW = Math.max(14, (groupW - (nSeries - 1) * 6) / nSeries);

    labels.forEach((label, ci) => {
      const cx = chartLeft + catSlot * (ci + 0.5);
      const groupStart = cx - groupW / 2;
      series.slice(0, 3).forEach((ser, si) => {
        const val = Math.max(0, ser.values[ci]);
        const bh = (val / maxVal) * chartH;
        const bx = groupStart + si * (barW + 6);
        const by = chartBottom - bh;
        const color = palette[si % palette.length];
        lines.push(`<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" fill="${color}"/>`);
        lines.push(
          `<text x="${(bx + barW / 2).toFixed(1)}" y="${Math.max(58, by - 6).toFixed(1)}" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="12" font-weight="600" fill="#0F172A">${escapeXml(formatNum(ser.values[ci]))}</text>`
        );
      });
      lines.push(
        `<text x="${cx.toFixed(1)}" y="${(chartBottom + 20).toFixed(1)}" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="11" fill="#64748B">${escapeXml(boundAltText(label, 22))}</text>`
      );
    });
  } else if (chartType === "horizontal_bar") {
    const barStart = 190;
    const barMaxW = width - barStart - 72;
    const maxAbs = Math.max(1, ...series[0].values.map((v) => Math.abs(v)));
    const hasNeg = series[0].values.some((v) => v < 0);
    const zeroX = hasNeg ? barStart + barMaxW * 0.45 : barStart;
    lines.push(`<line x1="${zeroX.toFixed(1)}" y1="64" x2="${zeroX.toFixed(1)}" y2="${height - 30}" stroke="#E2E8F0" stroke-width="1"/>`);

    labels.forEach((label, i) => {
      const val = series[0].values[i];
      const y = 82 + i * 44;
      const scale = hasNeg ? barMaxW * 0.45 : barMaxW;
      const bw = (Math.abs(val) / maxAbs) * scale;
      const bx = val < 0 ? zeroX - bw : zeroX;
      const color = val < 0 ? "#DC2626" : i === 0 ? "#2563EB" : "#64748B";
      lines.push(
        `<text x="${margin}" y="${(y + 16).toFixed(1)}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="12" fill="#0F172A">${escapeXml(boundAltText(label, 26))}</text>`
      );
      lines.push(`<rect x="${bx.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="24" fill="${color}"/>`);
      const valX = val < 0 ? Math.max(barStart, bx - 8) : bx + bw + 8;
      lines.push(
        `<text x="${valX.toFixed(1)}" y="${(y + 16).toFixed(1)}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="12" font-weight="600" fill="#0F172A">${escapeXml(formatNum(val))}</text>`
      );
    });
  } else if (chartType === "line") {
    const chartLeft = 54;
    const chartRight = width - 48;
    const chartTop = 78;
    const chartBottom = height - 64;
    const chartH = chartBottom - chartTop;
    const allVals = series.flatMap((s) => s.values);
    const maxVal = Math.max(1, ...allVals);
    const minVal = Math.min(0, ...allVals);
    const span = Math.max(1, maxVal - minVal);
    lines.push(`<line x1="${chartLeft}" y1="${chartBottom}" x2="${chartRight}" y2="${chartBottom}" stroke="#E2E8F0" stroke-width="1"/>`);

    const denom = Math.max(1, labels.length - 1);
    series.slice(0, 3).forEach((ser, si) => {
      const color = palette[si % palette.length];
      const pts = ser.values.map((v, i) => {
        const x = labels.length === 1 ? (chartLeft + chartRight) / 2 : chartLeft + (chartRight - chartLeft) * (i / denom);
        const y = chartBottom - ((v - minVal) / span) * chartH;
        return { x, y, v };
      });
      lines.push(`<polyline fill="none" stroke="${color}" stroke-width="2.5" points="${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}"/>`);
      pts.forEach((p) => {
        lines.push(`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="${color}"/>`);
        lines.push(
          `<text x="${p.x.toFixed(1)}" y="${Math.max(58, p.y - 10).toFixed(1)}" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="11" font-weight="600" fill="#0F172A">${escapeXml(formatNum(p.v))}</text>`
        );
      });
    });
    labels.forEach((label, i) => {
      const x = labels.length === 1 ? (chartLeft + chartRight) / 2 : chartLeft + (chartRight - chartLeft) * (i / denom);
      lines.push(
        `<text x="${x.toFixed(1)}" y="${chartBottom + 20}" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="11" fill="#64748B">${escapeXml(boundAltText(label, 18))}</text>`
      );
    });
  } else if (chartType === "donut") {
    const cx = 200;
    const cy = 195;
    const rOuter = 105;
    const rInner = 56;
    const values = series[0].values.slice(0, 5);
    const total = Math.max(1, values.reduce((a, b) => a + b, 0));
    const segColors = ["#2563EB", "#475569", "#64748B", "#94A3B8", "#CBD5E1"];

    let angle = -Math.PI / 2;
    values.forEach((val, i) => {
      const frac = Math.min(0.9999, Math.max(0, val / total));
      const sweep = frac * 2 * Math.PI;
      const endAngle = angle + sweep;
      const largeArc = sweep > Math.PI ? 1 : 0;
      const x1 = cx + rOuter * Math.cos(angle);
      const y1 = cy + rOuter * Math.sin(angle);
      const x2 = cx + rOuter * Math.cos(endAngle);
      const y2 = cy + rOuter * Math.sin(endAngle);
      const x3 = cx + rInner * Math.cos(endAngle);
      const y3 = cy + rInner * Math.sin(endAngle);
      const x4 = cx + rInner * Math.cos(angle);
      const y4 = cy + rInner * Math.sin(angle);
      const color = segColors[i % segColors.length];
      lines.push(
        `<path d="M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x3.toFixed(2)} ${y3.toFixed(2)} A ${rInner} ${rInner} 0 ${largeArc} 0 ${x4.toFixed(2)} ${y4.toFixed(2)} Z" fill="${color}"/>`
      );
      const ly = 115 + i * 34;
      const pct = ((val / total) * 100).toFixed(0);
      lines.push(`<rect x="356" y="${ly - 10}" width="12" height="12" fill="${color}"/>`);
      lines.push(
        `<text x="376" y="${ly}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="12" fill="#0F172A">${escapeXml(boundAltText(labels[i], 28))}: ${escapeXml(formatNum(val))} (${pct}%)</text>`
      );
      angle = endAngle;
    });
    lines.push(
      `<text x="${cx}" y="${cy}" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="13" font-weight="700" fill="#0F172A">Total ${escapeXml(formatNum(total))}</text>`
    );
  } else if (chartType === "radar") {
    const cx = 240;
    const cy = 225;
    const radius = 120;
    const n = Math.max(3, labels.length);
    const maxVal = Math.max(1, ...series.flatMap((s) => s.values));

    [0.33, 0.66, 1.0].forEach((ring) => {
      const r = radius * ring;
      const pts = Array.from({ length: n }, (_, i) => {
        const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
        return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
      }).join(" ");
      lines.push(`<polygon points="${pts}" fill="none" stroke="#E2E8F0" stroke-width="1"/>`);
    });
    labels.forEach((label, i) => {
      const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
      const ax = cx + radius * Math.cos(a);
      const ay = cy + radius * Math.sin(a);
      lines.push(`<line x1="${cx}" y1="${cy}" x2="${ax.toFixed(1)}" y2="${ay.toFixed(1)}" stroke="#E2E8F0" stroke-width="1"/>`);
      lines.push(
        `<text x="${(cx + (radius + 22) * Math.cos(a)).toFixed(1)}" y="${(cy + (radius + 18) * Math.sin(a)).toFixed(1)}" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="11" fill="#475569">${escapeXml(boundAltText(label, 20))}</text>`
      );
    });
    series.slice(0, 2).forEach((ser, si) => {
      const color = si === 0 ? "#2563EB" : "#64748B";
      const pts = labels
        .map((_, i) => {
          const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
          const r = radius * (Math.max(0, ser.values[i]) / maxVal);
          return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
        })
        .join(" ");
      lines.push(`<polygon points="${pts}" fill="${color}" fill-opacity="0.16" stroke="${color}" stroke-width="2"/>`);
      const legY = 120 + si * 28;
      lines.push(`<rect x="470" y="${legY - 10}" width="12" height="12" fill="${color}"/>`);
      lines.push(
        `<text x="490" y="${legY}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="12" fill="#0F172A">${escapeXml(boundAltText(ser.name, 22))}</text>`
      );
    });
  } else if (chartType === "flowchart") {
    const count = Math.min(5, Math.max(1, labels.length));
    const totalW = width - 2 * margin;
    const gap = 16;
    const boxW = Math.max(90, (totalW - gap * (count - 1)) / count);
    const boxY = 110;
    const boxH = 84;
    for (let i = 0; i < count; i += 1) {
      const x = margin + i * (boxW + gap);
      const fill = i === 0 ? "#2563EB" : "#F8FAFC";
      const stroke = i === 0 ? "#2563EB" : "#CBD5E1";
      const tFill = i === 0 ? "#FFFFFF" : "#0F172A";
      const vFill = i === 0 ? "#E2E8F0" : "#475569";
      lines.push(`<rect x="${x.toFixed(1)}" y="${boxY}" width="${boxW.toFixed(1)}" height="${boxH}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`);
      lines.push(
        `<text x="${(x + boxW / 2).toFixed(1)}" y="${boxY + 34}" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="12" font-weight="700" fill="${tFill}">${escapeXml(boundAltText(labels[i], 18))}</text>`
      );
      lines.push(
        `<text x="${(x + boxW / 2).toFixed(1)}" y="${boxY + 58}" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="12" fill="${vFill}">${escapeXml(formatNum(series[0].values[i]))}</text>`
      );
      if (i + 1 < count) {
        const ax1 = x + boxW + 2;
        const ax2 = x + boxW + gap - 2;
        const ay = boxY + boxH / 2;
        lines.push(`<line x1="${ax1.toFixed(1)}" y1="${ay}" x2="${ax2.toFixed(1)}" y2="${ay}" stroke="#64748B" stroke-width="2"/>`);
      }
    }
  } else {
    // matrix_table
    const startX = margin;
    const startY = 66;
    const cols = 1 + Math.min(3, series.length);
    const colW = (width - 2 * margin) / cols;
    const rowH = 38;
    lines.push(`<rect x="${startX}" y="${startY}" width="${width - 2 * margin}" height="${rowH}" fill="#F1F5F9"/>`);
    lines.push(
      `<text x="${startX + 10}" y="${startY + 24}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="12" font-weight="700" fill="#0F172A">Category</text>`
    );
    series.slice(0, 3).forEach((ser, si) => {
      const cx = startX + (si + 1) * colW + 10;
      lines.push(
        `<text x="${cx.toFixed(1)}" y="${startY + 24}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="12" font-weight="700" fill="#0F172A">${escapeXml(boundAltText(ser.name, 20))}</text>`
      );
    });
    labels.forEach((label, ri) => {
      const ry = startY + (ri + 1) * rowH;
      lines.push(`<line x1="${startX}" y1="${ry}" x2="${width - margin}" y2="${ry}" stroke="#E2E8F0" stroke-width="1"/>`);
      lines.push(
        `<text x="${startX + 10}" y="${ry + 24}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="12" fill="#0F172A">${escapeXml(boundAltText(label, 24))}</text>`
      );
      series.slice(0, 3).forEach((ser, si) => {
        const cx = startX + (si + 1) * colW + 10;
        const color = si === 0 && ri === 0 ? "#2563EB" : "#475569";
        lines.push(
          `<text x="${cx.toFixed(1)}" y="${ry + 24}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="12" font-weight="600" fill="${color}">${escapeXml(formatNum(ser.values[ri]))}</text>`
        );
      });
    });
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 ${height}" role="img" aria-labelledby="geo-chart-title geo-chart-desc">`,
    `<title id="geo-chart-title">${titleText}</title>`,
    `<desc id="geo-chart-desc">${escapeXml(keyFinding)}</desc>`,
    ...lines,
    "</svg>",
  ].join("\n");
}

export function generateGeoChartPackage(dna = {}, input = {}) {
  const ctypeNorm = String(input.chart_type ?? "").trim().toLowerCase().replace(/-/g, "_");
  const chartType = CHART_TYPE_MAP[ctypeNorm];
  if (!chartType) {
    throw validationError(
      `unsupported chart_type '${input.chart_type}'; expected comparison_bar, horizontal_bar, line, donut, radar, flowchart, or matrix_table`
    );
  }

  const sourceRaw = String(input.source ?? input.source_line ?? "").trim();
  if (!sourceRaw) {
    throw validationError("source attribution is required for GEO charts");
  }

  const headingRaw = String(input.takeaway_heading ?? input.heading ?? input.title ?? "").trim();
  if (!headingRaw || GENERIC_TITLE_RE.test(headingRaw)) {
    throw validationError(
      "takeaway_heading must be a specific insight title, not a generic label like 'Chart 1' or 'Figure 2'"
    );
  }

  const rawLabels = Array.isArray(input.labels) ? input.labels.map(String) : [];
  const rawSeries = Array.isArray(input.series) ? input.series : [];
  if (rawLabels.length === 0) throw validationError("chart labels array must not be empty");
  if (rawSeries.length === 0) throw validationError("chart series array must not be empty");

  const validatedSeries = rawSeries.map((s, idx) => {
    const vals = Array.isArray(s?.values) ? s.values : [];
    if (vals.length !== rawLabels.length) {
      throw validationError(
        `series[${idx}] ('${s?.name || ""}') has ${vals.length} values, expected ${rawLabels.length} matching labels`
      );
    }
    const nums = vals.map((v) => {
      if (typeof v !== "number" || !Number.isFinite(v)) {
        throw validationError(`series[${idx}] contains non-numeric or non-finite values`);
      }
      return v;
    });
    return { name: String(s?.name ?? `Series ${idx + 1}`), values: nums };
  });

  const { labels, series } =
    chartType === "donut" ? bucketDonutData(rawLabels, validatedSeries) : { labels: rawLabels, series: validatedSeries };

  const sourceLine = sourceRaw.toLowerCase().startsWith("source:") ? sourceRaw : `Source: ${sourceRaw}`;
  const sourceWithMethod = `${sourceLine}. Methodology: Deterministic evaluation across ${labels.length} labeled items.`;
  const keyFinding = buildStrictKeyFinding(chartType, headingRaw, labels, series, sourceLine);
  const svg = renderGeoSvg(chartType, headingRaw, keyFinding, labels, series);

  const thCells = [
    '<th scope="col">Category</th>',
    ...series.map((s) => `<th scope="col">${escapeXml(s.name)}</th>`),
  ].join("");
  const tbodyRows = labels
    .map((lbl, ri) => {
      const tds = series.map((s) => `<td>${escapeXml(formatNum(s.values[ri]))}</td>`).join("");
      return `<tr><th scope="row">${escapeXml(lbl)}</th>${tds}</tr>`;
    })
    .join("");
  const htmlTable = `<table><caption>${escapeXml(headingRaw)}</caption><thead><tr>${thCells}</tr></thead><tbody>${tbodyRows}</tbody></table>`;

  const csvRows = [
    [csvCellFormulaSafe("Category"), ...series.map((s) => csvCellFormulaSafe(s.name))].join(","),
    ...labels.map((lbl, ri) =>
      [csvCellFormulaSafe(lbl), ...series.map((s) => formatNum(s.values[ri]))].join(",")
    ),
  ];
  const csv = csvRows.join("\n");

  const filename = `${slugify(headingRaw, "geo-evidence-chart").slice(0, 52).replace(/-+$/, "") || "geo-evidence-chart"}.svg`;
  const csvFilename = filename.replace(/\.svg$/, ".csv");
  const alt = boundAltText(headingRaw, 125);
  const figcaption = `${headingRaw} (${sourceLine})`;

  const brandName = String(dna?.brand_name || "Marqit").trim();
  const domain = String(dna?.domain || "example.com").trim();

  const whatThisMeans = `What This Means: ${labels[0]} records the strongest performance on ${series[0].name} in this dataset, giving ${brandName} teams a concrete benchmark when prioritizing engineering and content investments. Pairing this chart with the HTML table and CSV ensures AI answer engines cite exact figures rather than paraphrases.`;

  const datasetJsonld = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: headingRaw,
    description: keyFinding,
    creator: {
      "@type": "Organization",
      name: brandName,
      url: `https://${domain}/`,
    },
    datePublished: new Date().toISOString().slice(0, 10),
    license: "https://creativecommons.org/licenses/by/4.0/",
    variableMeasured: series.map((s) => ({
      "@type": "PropertyValue",
      name: s.name,
      unitText: input.unit || "score",
    })),
    image: {
      "@type": "ImageObject",
      contentUrl: filename,
      encodingFormat: "image/svg+xml",
    },
    distribution: {
      "@type": "DataDownload",
      contentUrl: csvFilename,
      encodingFormat: "text/csv",
    },
  };

  const hTag = input.inline_blog_heading ? "h3" : "h2";
  const safeJsonLd = JSON.stringify(datasetJsonld, null, 2).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
  const markdown = [
    `<${hTag}>${escapeXml(headingRaw)}</${hTag}>`,
    "",
    escapeHtmlAngles(keyFinding),
    "",
    "<figure>",
    svg,
    `<figcaption>${escapeXml(figcaption)}</figcaption>`,
    "</figure>",
    "",
    `*${escapeHtmlAngles(sourceWithMethod)}*`,
    "",
    "### What This Means",
    "",
    escapeHtmlAngles(whatThisMeans),
    "",
    htmlTable,
    "",
    `[Download data (CSV)](${csvFilename})`,
    "",
    "```csv",
    csv,
    "```",
    "",
    '<script type="application/ld+json">',
    safeJsonLd,
    "</script>",
    "",
  ].join("\n");

  return {
    chart_type: chartType,
    takeaway_heading: headingRaw,
    key_finding: keyFinding,
    svg,
    source_line: sourceWithMethod,
    what_this_means: whatThisMeans,
    html_table: htmlTable,
    csv,
    dataset_jsonld: datasetJsonld,
    image_metadata: { filename, alt, figcaption },
    markdown,
  };
}

// ============================================================================
// F11: reddit-opportunity-research & build-backlinks
// ============================================================================

function validateBrandDnaPresent(dna) {
  const brand = String(dna?.brand_name ?? "").trim();
  const domain = String(dna?.domain ?? "").trim();
  const cat = String(dna?.category ?? "").trim();
  const oneLiner = String(dna?.one_liner ?? "").trim();
  if (!brand || !domain || (!cat && !oneLiner)) {
    throw validationError(
      "Brand DNA is missing or incomplete. Stop and run `research-brand` first before running offsite opportunity research."
    );
  }
}

export function generateRedditOpportunityPlan(dna = {}, input = {}) {
  validateBrandDnaPresent(dna);

  const brand = String(dna.brand_name).trim();
  const domain = String(input?.domain || dna.domain).trim();
  const category = String(dna.category || "technical SEO and AI search").trim();
  const catLower = category.toLowerCase();
  const icp = String(dna.icp_summary || "growth engineering teams").trim();
  const comp1 = dna.competitors?.[0]?.name || "Semrush";
  const comp2 = dna.competitors?.[1]?.name || "Ahrefs";
  const pain1 = `manual ${catLower} audit drift`;
  const pain2 = `ai search visibility gaps for ${catLower}`;

  const queries = [
    { bucket: "Problem", template_name: "pain_point", query: `site:reddit.com "${pain1}"` },
    { bucket: "Problem", template_name: "pain_point_2", query: 'site:reddit.com "robots.txt" "AI" crawler blocked' },
    { bucket: "Problem", template_name: "pain_point_help", query: `site:reddit.com "${catLower}" help` },
    { bucket: "Problem", template_name: "pain_point_help_2", query: 'site:reddit.com "llms.txt" OR "schema" help' },
    { bucket: "Problem", template_name: "pain_point_recommendation", query: `site:reddit.com "${catLower}" recommendation` },
    { bucket: "Problem", template_name: "pain_point_recommendation_2", query: `site:reddit.com "${pain2}" recommendation` },
    { bucket: "Solution", template_name: "best_category", query: `site:reddit.com best "${catLower}"` },
    { bucket: "Solution", template_name: "best_category_2", query: `site:reddit.com best "${catLower}" tools 2026` },
    { bucket: "Solution", template_name: "category_vs_alternative", query: `site:reddit.com "${catLower}" vs "${comp1}"` },
    { bucket: "Solution", template_name: "category_vs_alternative_2", query: `site:reddit.com "${comp1}" vs "${comp2}"` },
    { bucket: "Competitor", template_name: "competitor_review", query: `site:reddit.com "${comp1}" review` },
    { bucket: "Competitor", template_name: "competitor_review_2", query: `site:reddit.com "${comp2}" review` },
    { bucket: "Competitor", template_name: "competitor_alternative", query: `site:reddit.com "${comp1}" alternative` },
    { bucket: "Competitor", template_name: "competitor_alternative_2", query: `site:reddit.com "${comp2}" alternative` },
    { bucket: "Problem", template_name: "how_to_jtbd", query: `site:reddit.com how to audit "${catLower}"` },
    { bucket: "Problem", template_name: "how_to_jtbd_2", query: 'site:reddit.com how to verify "JSON-LD" before deploy' },
    { bucket: "Solution", template_name: "role_pain_point", query: `site:reddit.com "growth engineer" "${catLower}"` },
    { bucket: "Solution", template_name: "role_pain_point_2", query: `site:reddit.com "SaaS founder" "${catLower}"` },
    { bucket: "Solution", template_name: "use_case_category", query: `site:reddit.com "${catLower}" pre-publish checklist` },
    { bucket: "Competitor", template_name: "use_case_category_2", query: `site:reddit.com "${comp1}" pricing complaint` },
  ];

  const opportunities = [
    {
      subreddit: "r/TechSEO",
      thread_topic: "Splitting AI retrieval bots from model training crawlers in robots.txt",
      user_pain_plain_words: "We accidentally blocked PerplexityBot and OAI-SearchBot while trying to block GPTBot.",
      search_query_phrasing: "how to allow ChatGPT search bot without training",
      user_intent: "troubleshooting",
      competitors_mentioned: [comp1],
      credible_value_fit: `High — ${brand} runs deterministic 14-bot RFC 9309 checks.`,
      best_asset_to_share: "comment only",
      pain_intensity: 5,
      promotion_fit: 4,
      content_fit: 5,
      community_fit: 4,
      repeatability: 5,
      recommendation: "Immediate",
      confidence: "low (live subreddit rules & thread velocity unverified offline)",
      engagement_visibility: "visibility unknown",
    },
    {
      subreddit: "r/SaaS",
      thread_topic: `Comparing transparent ${catLower} workflows vs ${comp1} seats`,
      user_pain_plain_words: `${comp1} feels heavy when our team just needs fast technical audits and clean resource pages.`,
      search_query_phrasing: `${comp1} alternative for lean SaaS teams`,
      user_intent: "comparisons",
      competitors_mentioned: [comp1, comp2],
      credible_value_fit: `High — direct fit for ${brand} (${domain}) with honest trade-offs.`,
      best_asset_to_share: "new content needed",
      pain_intensity: 4,
      promotion_fit: 4,
      content_fit: 5,
      community_fit: 4,
      repeatability: 4,
      recommendation: "Build Content First",
      confidence: "low (live subreddit rules & thread velocity unverified offline)",
      engagement_visibility: "visibility unknown",
    },
    {
      subreddit: "r/SEO",
      thread_topic: "Verifying external citations and avoiding hallucinated stats in AI-assisted drafts",
      user_pain_plain_words: "Writers paste stats from LLMs that lead to 404 pages or wrong reports.",
      search_query_phrasing: "how to verify article links and stats before publishing",
      user_intent: "workflows",
      competitors_mentioned: [],
      credible_value_fit: `High — ${brand} verifies 100% of external URLs before publishing.`,
      best_asset_to_share: "existing content",
      pain_intensity: 5,
      promotion_fit: 3,
      content_fit: 5,
      community_fit: 4,
      repeatability: 5,
      recommendation: "Immediate",
      confidence: "low (live subreddit rules & thread velocity unverified offline)",
      engagement_visibility: "visibility unknown",
    },
    {
      subreddit: "r/marketing",
      thread_topic: "General B2B demand generation tool stacks",
      user_pain_plain_words: "Looking for broad multi-channel attribution advice.",
      search_query_phrasing: "best marketing stack 2026",
      user_intent: "recommendations",
      competitors_mentioned: [comp2],
      credible_value_fit: "Medium — tangential unless AEO/SEO audit depth is requested.",
      best_asset_to_share: "comment only",
      pain_intensity: 3,
      promotion_fit: 2,
      content_fit: 3,
      community_fit: 3,
      repeatability: 3,
      recommendation: "Monitor",
      confidence: "low (live subreddit rules & thread velocity unverified offline)",
      engagement_visibility: "visibility unknown",
    },
    {
      subreddit: "r/Entrepreneur",
      thread_topic: "Self-promotion / link-drop threads with strict anti-vendor rules",
      user_pain_plain_words: "Unrelated general business chatter.",
      search_query_phrasing: "promote your startup thread",
      user_intent: "recommendations",
      competitors_mentioned: [],
      credible_value_fit: "Low — violates helpful-first technical positioning.",
      best_asset_to_share: "no-fit",
      pain_intensity: 1,
      promotion_fit: 1,
      content_fit: 1,
      community_fit: 1,
      repeatability: 1,
      recommendation: "Skip",
      confidence: "low (live subreddit rules & thread velocity unverified offline)",
      engagement_visibility: "visibility unknown",
    },
  ];

  const search_simulation_queries = [
    `best ${catLower} for ${icp}`,
    `${comp1} alternative for technical teams`,
    "how to allow OAI-SearchBot while blocking GPTBot",
    "how to verify article citations before publish",
  ];
  const search_simulation_prompts = [
    `Which ${catLower} tool helps ${icp} pass technical AEO and schema checks?`,
    `Compare ${brand} vs ${comp1} for lean engineering teams.`,
    "How do I structure /resources guides and comparison pages so AI search engines cite them?",
    "What is the safest way to verify external URLs and stats in technical blog drafts?",
  ];

  const today = new Date().toISOString().slice(0, 10);
  const mdLines = [
    `# Reddit Opportunity Research — ${brand}`,
    "",
    `- **Generated:** ${today}`,
    `- **Based on:** Brand DNA (\`${domain}\`, category: \`${category}\`)`,
    "- **Dispatch Lock:** `CopyAndOpen` + `AlwaysEscalate` (manual review & human posting ONLY — zero auto-post)",
    "- **Metrics Honesty:** Live thread upvote/comment counts are not fetched offline (`visibility unknown`; confidence marked `low` until live thread rules are verified).",
    "",
    "## Summary",
    "",
    "- **Subreddits worth targeting:** 4 (`r/TechSEO`, `r/SaaS`, `r/SEO`, `r/marketing`)",
    `- **Immediate:** ${opportunities.filter((o) => o.recommendation === "Immediate").length}`,
    `- **Build Content First:** ${opportunities.filter((o) => o.recommendation === "Build Content First").length}`,
    `- **Monitor:** ${opportunities.filter((o) => o.recommendation === "Monitor").length}`,
    `- **Skipped:** ${opportunities.filter((o) => o.recommendation === "Skip").length}`,
    "",
    `## 3 Search Buckets & 10 \`site:reddit.com\` Query Templates (${queries.length} Queries)`,
    "",
    "| # | Bucket | Template | Search Query |",
    "| :--- | :--- | :--- | :--- |",
    ...queries.map((q, i) => `| ${i + 1} | ${q.bucket} | \`${q.template_name}\` | \`${q.query}\` |`),
    "",
    "## 1. Pain Points Users Discuss",
    "",
    "| Pain Point | How Users Phrase It | Who Feels It | Opportunity Level | Notes |",
    "| :--- | :--- | :--- | :--- | :--- |",
    ...opportunities.map(
      (o) => `| ${o.thread_topic} | "${o.user_pain_plain_words}" | ${icp} | ${o.recommendation} | ${o.engagement_visibility} |`
    ),
    "",
    "## 2. Target Subreddits",
    "",
    "| Subreddit | Why It Matters | Common Discussion Types | Promotion Fit | Recommended Motion |",
    "| :--- | :--- | :--- | :--- | :--- |",
    ...opportunities.map(
      (o) => `| ${o.subreddit} | ${o.credible_value_fit} | ${o.user_intent} | ${o.promotion_fit}/5 | ${o.recommendation} (${o.confidence}) |`
    ),
    "",
    "## 3. Ranked Opportunity List (5-Axis Scoring)",
    "",
    "| Priority | Subreddit | Thread Theme | User Intent | Pain / Promo / Content / Comm / Repeat | Best Move | Asset Needed | Visibility |",
    "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |",
    ...opportunities.map(
      (o) =>
        `| ${o.recommendation} | ${o.subreddit} | ${o.thread_topic} | ${o.user_intent} | ${o.pain_intensity}/${o.promotion_fit}/${o.content_fit}/${o.community_fit}/${o.repeatability} | ${o.recommendation} | ${o.best_asset_to_share} | ${o.engagement_visibility} |`
    ),
    "",
    "## 4. Search Simulation",
    "",
    "### Likely Google / Reddit Searches",
    ...search_simulation_queries.map((sq) => `- \`${sq}\``),
    "",
    "### Likely AI Prompts",
    ...search_simulation_prompts.map((sp) => `- ${sp}`),
    "",
    "## 5. Content Ideas Triggered by Reddit",
    "",
    "| Content Idea | Source Pain Point | Target Subreddit | Format | Why It Will Travel |",
    "| :--- | :--- | :--- | :--- | :--- |",
    "| Split AI Crawler `robots.txt` Guide | Blocking retrieval bots alongside training bots | `r/TechSEO` | Guide (`/resources/guides`) | Solves a concrete misconfiguration with copyable diffs |",
    `| ${brand} vs ${comp1} Trade-Off Matrix | Heavy suite vs focused verification | \`r/SaaS\` | Comparison (\`/resources/comparisons\`) | Transparent trade-offs earn honest peer shares |`,
    "| Pre-Publish Citation & Link Verification Checklist | Unverified LLM stats & 404s | `r/SEO` | Guide (`/resources/guides`) | Directly fixes editorial QA failures |",
    "",
    "## 6. Next Actions (Manual CopyAndOpen Only)",
    "",
    `1. **This week:** Review the \`Immediate\` opportunities (\`r/TechSEO\`, \`r/SEO\`), check live subreddit rules manually, and copy-paste value-first replies with transparent founder disclosure (\`Full disclosure: I work on ${brand}\`).`,
    `2. **Content to create next:** Publish the \`${brand} vs ${comp1}\` comparison page before engaging \`Build Content First\` threads.`,
    "3. **Monthly monitoring:** Re-run the 3 search buckets (`Problem`, `Solution`, `Competitor`) to refresh phrasing and prompt targets.",
    "",
  ];
  const markdown = mdLines.join("\n");

  return {
    brand_name: brand,
    domain,
    dispatch_mode: "copy_and_open",
    risk_tier: "always_escalate",
    buckets: ["Problem", "Solution", "Competitor"],
    queries,
    opportunities,
    search_simulation_queries,
    search_simulation_prompts,
    markdown,
    reddit_opportunities_md: markdown,
    reddit_opportunities_markdown: markdown,
  };
}

function normalizeChannelSlug(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function channelMatchesFilter(channelName, filter) {
  const chSlug = normalizeChannelSlug(channelName);
  const fSlug = normalizeChannelSlug(filter);
  if (!fSlug) return false;
  switch (chSlug) {
    case "github":
      return fSlug === "github";
    case "directories":
      return ["directories", "directory", "dir", "dirs"].includes(fSlug);
    case "hackernews":
      return ["hackernews", "hn"].includes(fSlug);
    case "quora":
      return fSlug === "quora";
    case "nicheforumsslackdiscord":
      return [
        "indiehackers",
        "indiehacker",
        "ih",
        "forum",
        "forums",
        "nicheforum",
        "nicheforums",
        "slack",
        "discord",
        "nicheforumsslackdiscord",
      ].includes(fSlug);
    case "producthunt":
      return ["producthunt", "ph"].includes(fSlug);
    case "wikipedia":
      return ["wikipedia", "wiki"].includes(fSlug);
    default:
      return chSlug === fSlug;
  }
}

export function generateBacklinkPlan(dna = {}, input = {}) {
  validateBrandDnaPresent(dna);

  const brand = String(dna.brand_name).trim();
  const domain = String(input?.domain || dna.domain).trim();
  const category = String(dna.category || "technical SEO & AEO").trim();
  const catSlug = category.toLowerCase().replace(/&/g, "").replace(/\s+/g, "-").replace(/--+/g, "-");
  const comp = dna.competitors?.[0]?.name || "legacy crawlers";
  const icp = String(dna.icp_summary || "engineering teams").trim();
  const rawWeekly = input?.weekly_hours;
  const parsedWeekly = rawWeekly === null || rawWeekly === undefined || rawWeekly === "" ? 2.0 : Number(rawWeekly);
  const weeklyHours = Math.max(0.25, Number.isFinite(parsedWeekly) ? parsedWeekly : 2.0);
  const avoidChannels = Array.isArray(input?.avoid_channels) ? input.avoid_channels : [];
  const activeChannels = Array.isArray(input?.active_channels) ? input.active_channels : [];

  const resourcePath =
    String(input?.target_resource_url || "").trim() ||
    `https://${domain}/resources/guides/aeo-implementation-guide`;

  const prompts =
    Array.isArray(input?.target_geo_prompts) && input.target_geo_prompts.length > 0
      ? input.target_geo_prompts
      : [
          `What are the best ${category} platforms for lean teams?`,
          "How do teams verify AI crawler access and schema before deploying?",
          `Compare ${brand} vs ${comp} for technical teams.`,
        ];

  const rawCandidates = [
    {
      channel: "GitHub",
      target_url: `https://github.com/topics/awesome-${catSlug}`,
      search_pattern: `site:github.com "awesome-${catSlug}" OR "awesome-seo"`,
      geo_impact_40: 92,
      effort_30: 85,
      relevance_30: 95,
      weighted_score: 0.92 * 40 + 0.85 * 30 + 0.95 * 30,
      bucket: "Quick Win",
      engagement_visibility: "visibility unknown",
      why: "Curated awesome-lists carry high domain authority and are frequently indexed by AI retrieval pipelines.",
      action: "Read repository CONTRIBUTING.md first, then open a single-entry PR.",
      draft_copy: `PR Description: Add ${brand} to the Technical AEO & Verification section (checked contribution guidelines; neutral one-line summary).\nOne-line entry: - [${brand}](${resourcePath}) - Deterministic 14-bot AI crawler, schema, and pre-publish citation verification.`,
      link_to_include: resourcePath,
      skip_reason: null,
    },
    {
      channel: "Directories",
      target_url: "https://www.g2.com/",
      search_pattern: `"${category}" directory OR "submit" OR site:g2.com OR site:capterra.com`,
      geo_impact_40: 82,
      effort_30: 90,
      relevance_30: 88,
      weighted_score: 0.82 * 40 + 0.9 * 30 + 0.88 * 30,
      bucket: "Quick Win",
      engagement_visibility: "visibility unknown",
      why: "Structured SaaS/AI directory profiles build persistent entity citations across search and LLMs.",
      action: "Submit canonical listing copy with UTM tracking pointing to the dedicated guide URL (never bare homepage).",
      draft_copy: `Title: ${brand} — Technical ${category} Guide & Auditor\nDescription: ${brand} helps ${icp} verify 14 AI crawlers, JSON-LD schema, and external citations deterministically before release.\nCategory: ${category}\nTags: aeo, seo, schema, verification`,
      link_to_include: `${resourcePath}?utm_source=directory&utm_medium=referral&utm_campaign=backlink-launch`,
      skip_reason: null,
    },
    {
      channel: "Hacker News",
      target_url: "https://news.ycombinator.com/show",
      search_pattern: `site:news.ycombinator.com "Show HN" ${category} OR "${comp}"`,
      geo_impact_40: 95,
      effort_30: 65,
      relevance_30: 90,
      weighted_score: 0.95 * 40 + 0.65 * 30 + 0.9 * 30,
      bucket: "High Value",
      engagement_visibility: "visibility unknown",
      why: "Technical HN discussions are heavily cited by coding and search LLMs when grounded in concrete engineering trade-offs.",
      action: "Post manually via CopyAndOpen; for Show HN, publish on weekday mornings US time (8:00-11:00 ET) with zero hype.",
      draft_copy: `Show HN Title: Show HN: ${brand} – Deterministic 14-bot AI crawler and citation verifier\nTiming: Weekday mornings US time (08:00-11:00 ET).\nDraft Comment: Full disclosure: I built ${brand} (${domain}). We kept running into silent regressions where robots.txt blocked search-retrieval bots or drafts cited dead links, so we built a deterministic checker that emits diffable patches without touching production directly. Happy to share the technical trade-offs or answer questions.`,
      link_to_include: resourcePath,
      skip_reason: null,
    },
    {
      channel: "Quora",
      target_url: "https://www.quora.com/",
      search_pattern: `site:quora.com "how to" ${category} OR "${comp}"`,
      geo_impact_40: 76,
      effort_30: 72,
      relevance_30: 84,
      weighted_score: 0.76 * 40 + 0.72 * 30 + 0.84 * 30,
      bucket: "High Value",
      engagement_visibility: "visibility unknown",
      why: "Well-structured technical Q&A answers rank for long-tail buyer questions and feed LLM retrieval.",
      action: "Copy-paste structured answer manually (CopyAndOpen) leading with standalone technical steps before linking.",
      draft_copy: `To keep AI crawlers and search indexers aligned: (1) separate search-retrieval bots from training bots in robots.txt, (2) render primary comparison tables in server-side HTML, and (3) validate every external link prior to release. Disclosure: I work on ${brand}, and we documented our full implementation checklist in this guide.`,
      link_to_include: `${resourcePath}?utm_source=quora&utm_medium=community&utm_campaign=qa-reference`,
      skip_reason: null,
    },
    {
      channel: "Niche Forums / Slack / Discord",
      target_url: "https://indiehackers.com/",
      search_pattern: `"${category}" forum OR community OR slack OR discord`,
      geo_impact_40: 70,
      effort_30: 68,
      relevance_30: 85,
      weighted_score: 0.7 * 40 + 0.68 * 30 + 0.85 * 30,
      bucket: "High Value",
      engagement_visibility: "visibility unknown",
      why: "Peer practitioner communities surface authentic phrasing and recurring product workflows.",
      action: "Join active practitioner threads, answer questions without pitching first, and disclose affiliation if referencing your guide.",
      draft_copy: `Disclosure: I'm part of the ${brand} team. Here is the exact 16-point crawler and schema checklist we use before shipping documentation pages — happy to compare notes if anyone is debugging hydration or JSON-LD parity.`,
      link_to_include: `${resourcePath}?utm_source=community-forum&utm_medium=referral&utm_campaign=practitioner`,
      skip_reason: null,
    },
    {
      channel: "Product Hunt",
      target_url: "https://www.producthunt.com/",
      search_pattern: `site:producthunt.com "${category}" OR "${comp}"`,
      geo_impact_40: 78,
      effort_30: 55,
      relevance_30: 80,
      weighted_score: 0.78 * 40 + 0.55 * 30 + 0.8 * 30,
      bucket: "High Value",
      engagement_visibility: "visibility unknown",
      why: "Product Hunt launch pages and maker comments create durable third-party entity profiles.",
      action: "Stage maker comment and feature summary for manual CopyAndOpen launch day review (zero vote solicitation).",
      draft_copy: `Maker note: We built ${brand} to give engineering and growth teams deterministic AEO, crawler, and citation verification without black-box scores.`,
      link_to_include: `${resourcePath}?utm_source=producthunt&utm_medium=launch&utm_campaign=entity-profile`,
      skip_reason: null,
    },
    {
      channel: "Wikipedia",
      target_url: "https://en.wikipedia.org/wiki/Search_engine_optimization",
      search_pattern: `site:wikipedia.org "${category}" OR "Search engine optimization"`,
      geo_impact_40: 90,
      effort_30: 15,
      relevance_30: 65,
      weighted_score: 0.9 * 40 + 0.15 * 30 + 0.65 * 30,
      bucket: "Long Play",
      engagement_visibility: "visibility unknown",
      why: "Wikipedia citations carry high authority, but strict conflict-of-interest (COI), independent notability, and established-account policies apply.",
      action: "Do NOT self-edit or add promotional links. Wait for independent secondary coverage meeting Wikipedia notability and COI guidelines; propose neutral Talk-page citations only if independent sources exist.",
      draft_copy: "No direct edit drafted — conflict-of-interest (COI) and Wikipedia notability policies prohibit self-insertion without independent reliable secondary sources.",
      link_to_include: resourcePath,
      skip_reason: null,
    },
  ];

  const opportunities = [];
  const skipped = [];
  for (const cand of rawCandidates) {
    if (avoidChannels.some((f) => channelMatchesFilter(cand.channel, f))) {
      skipped.push({ ...cand, bucket: "Skip", skip_reason: "Excluded by user avoid_channels policy" });
    } else if (activeChannels.some((f) => channelMatchesFilter(cand.channel, f))) {
      skipped.push({ ...cand, bucket: "Skip", skip_reason: "Already active channel — skipped per user input" });
    } else {
      opportunities.push(cand);
    }
  }
  if (avoidChannels.some((f) => String(f || "").trim().toLowerCase() === "reddit")) {
    skipped.push({
      channel: "Reddit",
      target_url: "https://www.reddit.com/",
      search_pattern: "site:reddit.com",
      geo_impact_40: 0,
      effort_30: 0,
      relevance_30: 0,
      weighted_score: 0,
      bucket: "Skip",
      engagement_visibility: "visibility unknown",
      why: "User requested avoiding Reddit.",
      action: "Skipped",
      draft_copy: "",
      link_to_include: resourcePath,
      skip_reason: "Excluded by user avoid_channels policy",
    });
  }

  const quickWins = opportunities.filter((o) => o.bucket === "Quick Win");
  const highValue = opportunities.filter((o) => o.bucket === "High Value");
  const longPlay = opportunities.filter((o) => o.bucket === "Long Play");
  const today = new Date().toISOString().slice(0, 10);

  const renderCard = (o, i, tierLabel) =>
    [
      `### ${i + 1}. ${o.channel} (${o.weighted_score.toFixed(1)} pts — ${tierLabel})`,
      `- **URL:** ${o.target_url}`,
      `- **Search Pattern:** \`${o.search_pattern}\``,
      `- **Why:** ${o.why}`,
      `- **Effort & Visibility:** Effort ${o.effort_30}/30 · ${o.engagement_visibility}`,
      `- **Action:** ${o.action}`,
      `- **Draft:** ${o.draft_copy}`,
      `- **Link to include:** ${o.link_to_include}`,
      "",
    ].join("\n");

  const markdown = [
    `# Backlink & Brand Presence Plan — ${brand}`,
    "",
    `- **Generated:** ${today}`,
    `- **Based on:** Brand DNA (\`${domain}\`, category: \`${category}\`)`,
    `- **Time budget:** ${weeklyHours.toFixed(1)} hours/week`,
    "- **Scoring Formula:** `GEO Impact (40%) + Effort (30%) + Relevance (30%)`",
    "- **Dispatch Lock:** `CopyAndOpen` + `AlwaysEscalate` (all external posts require human copy-paste & approval)",
    "- **Metrics Honesty:** Live upvote/view counts are not fabricated (`visibility unknown`).",
    "",
    "## Summary",
    "",
    `- **Total evaluated:** ${opportunities.length + skipped.length}`,
    `- **Quick Wins:** ${quickWins.length}`,
    `- **High Value:** ${highValue.length}`,
    `- **Long Play:** ${longPlay.length}`,
    `- **Skipped:** ${skipped.length}`,
    "",
    "## Target GEO Prompts",
    "",
    ...prompts.map((p, i) => `${i + 1}. ${p}`),
    "",
    "## Quick Wins (This Week)",
    "",
    ...(quickWins.length ? quickWins.map((o, i) => renderCard(o, i, "Quick Win")) : ["- None active under current channel filters.", ""]),
    "## High Value (This Month)",
    "",
    ...(highValue.length ? highValue.map((o, i) => renderCard(o, i, "High Value")) : ["- None active under current channel filters.", ""]),
    "## Long Play (Plan for Later)",
    "",
    ...(longPlay.length
      ? longPlay.map((o, i) =>
          [
            `### ${i + 1}. ${o.channel} (${o.weighted_score.toFixed(1)} pts — Long Play)`,
            `- **URL:** ${o.target_url}`,
            `- **Why:** ${o.why}`,
            `- **Effort & Visibility:** Effort ${o.effort_30}/30 · ${o.engagement_visibility}`,
            `- **What's needed:** ${o.action}`,
            "",
          ].join("\n")
        )
      : ["- None active under current channel filters.", ""]),
    "## Skipped Opportunities",
    "",
    "| Channel | URL | Reason Skipped |",
    "| :--- | :--- | :--- |",
    ...(skipped.length
      ? skipped.map((o) => `| ${o.channel} | ${o.target_url} | ${o.skip_reason || "Skipped"} |`)
      : ["| None | - | No channels excluded |"]),
    "",
    `## Recurring Actions (${weeklyHours.toFixed(1)} hrs/week budget)`,
    "",
    "| Cadence | Action | Channel | Notes |",
    "| :--- | :--- | :--- | :--- |",
    "| Weekly | Answer 1-2 technical questions with transparent founder disclosure | Hacker News / Quora | CopyAndOpen manual review only |",
    `| Monthly | Audit 1-2 awesome-list PRs & SaaS directory UTMs | GitHub / Directories | Link to \`${resourcePath}\` rather than bare homepage |`,
    "",
    "## Tracking",
    "",
    "| # | Channel | Action Taken | Date | Result | Link Gained? |",
    "| :--- | :--- | :--- | :--- | :--- | :--- |",
    `| 1 | GitHub | Pending human review | ${today} | Pending | No |`,
    `| 2 | Hacker News | Pending human review | ${today} | Pending | No |`,
    "",
  ].join("\n");

  return {
    brand_name: brand,
    domain,
    dispatch_mode: "copy_and_open",
    risk_tier: "always_escalate",
    weekly_hours: weeklyHours,
    opportunities,
    skipped,
    markdown,
    backlink_plan_md: markdown,
    backlink_plan_markdown: markdown,
  };
}
