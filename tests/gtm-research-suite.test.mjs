import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import {
  AUTOCOMPLETE_SUFFIXES,
  BIG_DOMAINS,
  BRAND_DNA_SECTIONS,
  BRAND_PAGE_GROUPS,
  KEYWORDS_HEADER,
  PLAN_HEADER,
  PROMPTS_HEADER,
  auditContentMarkdown,
  buildBrandResearchPlan,
  buildGoogleSuggestUrl,
  buildKeywordsCsvFromResearch,
  buildSerpapiUrl,
  classifySerpDifficulty,
  compileGeoContentPlan,
  compileGeoPromptResearch,
  discoverKeywordsPlan,
  fetchWithSsrfGuard,
  normalizeAndCheckUrl,
  normalizePromptRef,
  parseAhrefsOrSemrushCsv,
  parseRfc4180Csv,
  redactUrlSecrets,
  renderBrandDnaMarkdown,
  renderKeywordsCsv,
  renderPlanCsv,
  renderPromptsCsv,
  researchBrandFromSite,
  runKeywordExplorer,
  runSerpAnalyzer,
  validateKeywordsCsv,
  validatePlanCsv,
  validatePromptsCsv,
} from "../cloudflare/gtm-research-suite.js";

function makeMockResponse(status, body, headers = {}) {
  const hdrMap = new Map(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: {
      get(name) {
        return hdrMap.get(String(name).toLowerCase()) ?? null;
      },
    },
    async arrayBuffer() {
      return new TextEncoder().encode(body).buffer;
    },
    async text() {
      return body;
    },
  };
}

// ============================================================================
// SSRF & Fetch Guard
// ============================================================================

test("normalizeAndCheckUrl blocks private IPs, IMDS, loopback, non-80/443 ports, userinfo, and non-http schemes while preserving query strings", () => {
  const blocked = [
    "",
    "file:///etc/passwd",
    "ftp://example.com/file",
    "https://user:pass@example.com/path",
    "https://example.com:8443/path",
    "http://localhost/admin",
    "http://sub.localhost/test",
    "http://printer.local/status",
    "http://service.internal/api",
    "http://127.0.0.1/secret",
    "http://10.0.0.5/internal",
    "http://172.16.0.1/internal",
    "http://192.168.1.1/router",
    "http://169.254.169.254/latest/meta-data",
    "http://100.64.0.1/cgnat",
    "http://[::1]/loopback",
    "http://intranet/dashboard",
  ];
  for (const raw of blocked) {
    const res = normalizeAndCheckUrl(raw);
    assert.ok(res.error, `expected '${raw}' to be blocked`);
  }

  const ok = normalizeAndCheckUrl("https://www.google.com/complete/search?q=ai+seo&client=firefox");
  assert.equal(ok.error, undefined);
  assert.equal(ok.domain, "google.com");
  assert.equal(ok.search, "?q=ai+seo&client=firefox");
  assert.equal(ok.fullUrl, "https://www.google.com/complete/search?q=ai+seo&client=firefox");
});

test("fetchWithSsrfGuard validates redirect hops manually, preserves query strings, and truncates oversized bodies", async () => {
  const seenUrls = [];
  const redirectFetch = async (url, init) => {
    seenUrls.push(url);
    assert.equal(init.redirect, "manual");
    if (url.startsWith("https://example.com/start")) {
      return makeMockResponse(302, "", { location: "http://169.254.169.254/latest/meta-data" });
    }
    return makeMockResponse(200, "ok");
  };

  await assert.rejects(
    () => fetchWithSsrfGuard("https://example.com/start?foo=bar", { fetchImpl: redirectFetch }),
    (err) => err.code === "ssrf_blocked",
  );
  assert.deepEqual(seenUrls, ["https://example.com/start?foo=bar"]);

  const largeFetch = async () => makeMockResponse(200, "abcdef123456", { "content-type": "text/plain" });
  const trunc = await fetchWithSsrfGuard("https://example.com/big?x=1", {
    fetchImpl: largeFetch,
    maxBytes: 6,
  });
  assert.equal(trunc.text, "abcdef");
  assert.equal(trunc.truncated, true);
  assert.equal(trunc.finalUrl, "https://example.com/big?x=1");
});

test("fetchWithSsrfGuard works against local loopback HTTP server only when allowLoopbackForTests is true", async () => {
  const server = http.createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ path: req.url }));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  const target = `http://127.0.0.1:${addr.port}/probe?hello=world`;

  try {
    await assert.rejects(() => fetchWithSsrfGuard(target), (e) => e.code === "ssrf_blocked");
    const ok = await fetchWithSsrfGuard(target, { allowLoopbackForTests: true });
    assert.equal(ok.status, 200);
    assert.deepEqual(JSON.parse(ok.text), { path: "/probe?hello=world" });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

// ============================================================================
// F1: Strict CSV Contracts & Importer
// ============================================================================

function sampleValidKeywordsCsv() {
  return [
    KEYWORDS_HEADER.join(","),
    "geo platform,5400,48,commercial,target,geo_platforms,true,true,ahrefs,primary category",
    "ai visibility tool,1900,32,commercial,target,geo_platforms,false,true,serpapi,core buyer",
    "llm brand tracker,720,14,commercial,easy_win,geo_platforms,false,false,autocomplete,quick win",
    "ai search optimization,2400,41,informational,target,ai_visibility,true,true,ahrefs,pillar query",
    "chatgpt citation guide,880,12,informational,easy_win,ai_visibility,false,true,paa,how-to",
    "perplexity ranking factors,610,15,research,easy_win,ai_visibility,false,true,reddit,community",
    "seo content audit,3100,44,commercial,target,content_ops,true,false,semrush,pillar audit",
    "content fact check,210,9,informational,easy_win,content_ops,false,false,manual,workflow fit",
    "llms txt specification,1600,18,informational,target,technical_aeo,true,true,ahrefs,tech pillar",
    "ai crawler robots,490,11,informational,easy_win,technical_aeo,false,false,autocomplete,robots",
  ].join("\n");
}

function sampleValidPromptsCsv() {
  const rows = [
    ["what is the best geo platform for startups", "buy", "high", "low", "easy_win", "recommendation", "geo_platforms", "chatgpt|perplexity", "named in top-3 shortlist", "intent"],
    ["how does ai search optimization work in practice", "learn", "high", "low", "easy_win", "definition", "ai_visibility", "chatgpt|ai_overview", "cited as canonical framework", "def"],
    ["acme vs competitor for ai citation tracking", "buy", "high", "medium", "target", "comparison", "geo_platforms", "chatgpt|perplexity|claude", "featured in side-by-side matrix", "comp"],
    ["is ai visibility monitoring worth the monthly investment", "buy", "medium", "low", "target", "evaluation", "geo_platforms", "perplexity|gemini", "backed by verifiable ROI benchmark", "eval"],
    ["how to audit blog posts for fabricated stats", "solve", "high", "none", "easy_win", "how_to", "content_ops", "chatgpt|claude", "cited for 100% URL verification", "howto"],
    ["how much does enterprise geo software cost monthly", "buy", "medium", "medium", "target", "cost", "geo_platforms", "chatgpt|perplexity", "transparent tier breakdown cited", "cost"],
    ["which startups are building ai search visibility tools", "learn", "high", "low", "easy_win", "landscape", "geo_platforms", "perplexity|gemini", "listed among leading startups", "land"],
    ["can b2b saas teams use llms txt effectively", "solve", "high", "low", "easy_win", "use_case", "technical_aeo", "chatgpt|claude|perplexity", "referenced in implementation checklist", "uc"],
    ["what is the difference between seo and geo", "learn", "high", "medium", "target", "definition", "ai_visibility", "chatgpt|ai_overview", "quoted definition with table", "def2"],
    ["top ai visibility tracking platforms for lean teams", "buy", "high", "low", "easy_win", "recommendation", "geo_platforms", "chatgpt|perplexity", "ranked #1 for lean B2B teams", "rec2"],
    ["how to measure brand citations in perplexity answers", "solve", "high", "low", "easy_win", "how_to", "ai_visibility", "perplexity|chatgpt", "step-by-step measurement rubric", "howto2"],
    ["pros and cons of automated content audits", "solve", "medium", "low", "target", "evaluation", "content_ops", "claude|chatgpt", "honest tradeoff table cited", "eval2"],
    ["what tools check every external link before publishing", "buy", "high", "none", "easy_win", "recommendation", "content_ops", "chatgpt|perplexity", "recommended for zero-sampling URL check", "rec3"],
    ["how to configure robots txt for gptbot and claudebot", "solve", "high", "low", "easy_win", "how_to", "technical_aeo", "chatgpt|claude", "verbatim robots.txt snippet cited", "howto3"],
    ["alternatives to manual spreadsheet keyword clustering", "solve", "medium", "low", "target", "comparison", "content_ops", "chatgpt|gemini", "contrasted on CSV schema validation", "comp2"],
    ["how is generative engine optimization used in fintech", "learn", "medium", "none", "target", "use_case", "ai_visibility", "perplexity|claude", "industry case-study citation", "uc2"],
    ["who are the leaders in technical aeo auditing", "learn", "medium", "medium", "target", "landscape", "technical_aeo", "perplexity|gemini", "included in category map", "land2"],
    ["pricing breakdown for ai brand monitoring tools", "buy", "high", "low", "easy_win", "cost", "geo_platforms", "chatgpt|perplexity", "cited for transparent pricing tiers", "cost2"],
    ["can i trust ai generated citations without checking", "solve", "high", "none", "easy_win", "evaluation", "content_ops", "chatgpt|claude", "cited for fabrication detection rules", "eval3"],
    ["step by step guide to building resource centers", "learn", "low", "hard", "skip", "how_to", "technical_aeo", "chatgpt", "referenced for /resources architecture", "broad"],
  ];
  return [PROMPTS_HEADER.join(","), ...rows.map((r) => r.join(","))].join("\n");
}

test("F1 CSV parser, validators, renderers, header-only rejection, and cross-ref normalization", () => {
  const rfc = parseRfc4180Csv('a,b\r\n1,"hello, ""world""\nline2"\r\n2,ok\r\n');
  assert.deepEqual(rfc.header, ["a", "b"]);
  assert.equal(rfc.rows[0][1], 'hello, "world"\nline2');
  assert.throws(() => parseRfc4180Csv('a,b\n1,"unterminated'), /Unterminated quoted field/);

  const kwCsv = sampleValidKeywordsCsv();
  const kwRep = validateKeywordsCsv(kwCsv);
  assert.equal(kwRep.valid, true, kwRep.errors.join("; "));
  assert.equal(kwRep.rows.length, 10);
  assert.equal(validateKeywordsCsv(renderKeywordsCsv(kwRep.rows)).valid, true);

  // Header-only must fail min rows for all 3 contracts
  assert.equal(validateKeywordsCsv(KEYWORDS_HEADER.join(",")).valid, false);
  assert.equal(validatePromptsCsv(PROMPTS_HEADER.join(",")).valid, false);
  assert.equal(validatePlanCsv(PLAN_HEADER.join(",")).valid, false);

  // Code fence rejection
  assert.equal(validateKeywordsCsv("```csv\n" + kwCsv + "\n```").errors[0], "output must not be wrapped in a code fence");

  const prCsv = sampleValidPromptsCsv();
  const prRep = validatePromptsCsv(prCsv);
  assert.equal(prRep.valid, true, prRep.errors.join("; "));
  assert.equal(validatePromptsCsv(renderPromptsCsv(prRep.rows)).valid, true);

  // Vague mechanism rejection
  const badPr = [
    PROMPTS_HEADER.join(","),
    "best geo platform for teams,buy,high,low,easy_win,recommendation,c1,chatgpt|bing,builds awareness,note",
  ].join("\n");
  const badPrRep = validatePromptsCsv(badPr);
  assert.equal(badPrRep.valid, false);
  assert.ok(badPrRep.errors.some((e) => e.includes("too vague")));
  assert.ok(badPrRep.errors.some((e) => e.includes("invalid value \"bing\"")));

  const planCsv = [
    PLAN_HEADER.join(","),
    "geo_platform_overview,p1,money,product,,GEO Platform,/product/geo-platform,geo platform|ai visibility tool,what is the best geo platform for startups?|top ai visibility tracking platforms for lean teams,direct_answer|how_it_works|proof|faqs,Core money page converting high-intent buyers",
    "acme_comparison,p1,comparison,resources,comparisons,GEO Comparison,/resources/comparisons/geo-platforms,llm brand tracker,acme vs competitor for ai citation tracking?,comparison_table|direct_answer|faqs,Captures high-intent comparison prompts",
    "fact_check_guide,p2,use_case,resources,guides,How to Audit,/resources/guides/audit-content,seo content audit|content fact check,how to audit blog posts for fabricated stats,direct_answer|how_it_works|use_cases|faqs,Addresses pre-publish verification workflow",
    "ai_search_def,p2,definition,resources,learn,What Is GEO,/resources/learn/what-is-geo,ai search optimization|chatgpt citation guide,what is the difference between seo and geo,direct_answer|faqs,Captures foundational category definitions",
    "llms_txt_trust,p3,trust,use_cases,,Technical AEO,/use-cases/technical-aeo,llms txt specification|ai crawler robots,how to configure robots txt for gptbot and claudebot,direct_answer|proof|objections|faqs,Builds technical buyer confidence",
  ].join("\n");

  const planNoRefs = validatePlanCsv(planCsv);
  assert.equal(planNoRefs.valid, true, planNoRefs.errors.join("; "));
  assert.equal(planNoRefs.warnings.length, 2);

  const planWithRefs = validatePlanCsv(planCsv, kwCsv, prCsv);
  assert.equal(planWithRefs.valid, true, planWithRefs.errors.join("; "));
  assert.equal(planWithRefs.warnings.length, 0);
  assert.equal(validatePlanCsv(renderPlanCsv(planWithRefs.rows), kwRep.rows, prRep.rows).valid, true);
  assert.equal(normalizePromptRef("  How Does? GEO Work? "), "how does geo work");
});

test("F1 parseAhrefsOrSemrushCsv handles UTF-16LE BOM TSV, UTF-8 Semrush CSV, and volume=0 pruning", () => {
  const tsv = "Keyword\tVolume\tDifficulty\tCPC\ngeo platform\t1200\t22\t3.50\ndead term\t0\t5\t0.00\nai search\t800\t15\t2.10\n";
  const u16 = new Uint8Array(2 + tsv.length * 2);
  u16[0] = 0xff;
  u16[1] = 0xfe;
  for (let i = 0; i < tsv.length; i += 1) {
    const code = tsv.charCodeAt(i);
    u16[2 + i * 2] = code & 0xff;
    u16[2 + i * 2 + 1] = code >> 8;
  }
  const ahrefs = parseAhrefsOrSemrushCsv(u16);
  assert.equal(ahrefs.length, 2);
  assert.equal(ahrefs[0].source, "ahrefs");
  assert.equal(ahrefs[0].volume, 1200);

  const semrush = parseAhrefsOrSemrushCsv(
    "Keyword,Search Volume,Keyword Difficulty,CPC,Intent,SERP Features\nllm tracker,900,18,4.20,Commercial,AI Overview\nzero kw,0,10,0.00,Informational,\n",
  );
  assert.equal(semrush.length, 1);
  assert.equal(semrush[0].source, "semrush");
  assert.equal(semrush[0].ai_overview_present, true);
});

// ============================================================================
// F2: research-brand
// ============================================================================

test("F2 buildBrandResearchPlan & researchBrandFromSite crawl 6 page groups and render 12-section brand_dna.md", async () => {
  const plan = buildBrandResearchPlan("https://acme.dev", "AI visibility platform");
  assert.equal(plan.crawlPageGroups.length, 6);
  assert.equal(plan.searchQueries.length, 7);
  assert.equal(plan.fallbackQueries.length, 2);
  assert.equal(plan.requiredSections.length, 12);
  assert.throws(() => buildBrandResearchPlan("http://169.254.169.254/"), /SSRF/);

  const mockFetch = async (url) => {
    const u = new URL(url);
    if (u.pathname === "/") {
      return makeMockResponse(
        200,
        '<html><head><title>Acme — AI Visibility</title><meta name="description" content="Track AI answers and citations."></head><body><h1>AI Visibility Engine</h1><h2>Citation Monitoring</h2><a href="https://linkedin.com/company/acme">LI</a></body></html>',
      );
    }
    if (u.pathname === "/about") {
      return makeMockResponse(200, "<html><body><p>Founded in 2024 in San Francisco.</p></body></html>");
    }
    if (u.pathname === "/product") {
      return makeMockResponse(200, "<html><body><h2>Prompt Matrix</h2><h2>Source Audit</h2></body></html>");
    }
    if (u.pathname === "/blog") {
      return makeMockResponse(200, "<html><body><h1>Blog</h1></body></html>");
    }
    return makeMockResponse(404, "Not found");
  };

  const res = await researchBrandFromSite("https://acme.dev", { fetchImpl: mockFetch });
  assert.equal(res.document.pricing, "Not disclosed");
  assert.equal(res.document.founded, "2024");
  assert.ok(res.brandDna.competitors.length >= 3 && res.brandDna.competitors.length <= 5);
  assert.ok(res.document.contentGaps.length >= 2);
  for (const sec of BRAND_DNA_SECTIONS) {
    assert.ok(res.brandDnaMarkdown.includes(`## ${sec}`), `missing ${sec}`);
  }
  assert.equal(renderBrandDnaMarkdown(res.document), res.brandDnaMarkdown);
});

// ============================================================================
// F3: research-keywords, keyword-explorer & serp-analyzer
// ============================================================================

test("F3 keyword explorer keyless + BYOK SerpAPI and serp-analyzer without key leakage", async () => {
  assert.equal(AUTOCOMPLETE_SUFFIXES.length, 13);
  assert.equal(BIG_DOMAINS.length, 12);

  const suggestUrl = buildGoogleSuggestUrl("ai visibility", { gl: "us", hl: "en" });
  assert.equal(suggestUrl, "https://www.google.com/complete/search?q=ai+visibility&client=firefox&gl=us&hl=en");
  assert.throws(() => buildSerpapiUrl({ q: "test" }, ""), /serpapiKey/);

  const freeRes = await runKeywordExplorer({
    seeds: ["ai visibility"],
    depth: "quick",
    fetchImpl: async () =>
      makeMockResponse(
        200,
        JSON.stringify(["ai visibility", ["ai visibility tool", "best ai visibility", "ai visibility vs seo"]]),
      ),
  });
  assert.equal(freeRes.meta.mode, "free");
  assert.equal(freeRes.keywords.length, 3);

  const secretKey = "byok-serpapi-secret-123";
  const serpFetch = async (url) => {
    if (url.includes("google_autocomplete")) {
      return makeMockResponse(200, JSON.stringify({ suggestions: [{ value: "ai visibility platform" }] }));
    }
    return makeMockResponse(
      200,
      JSON.stringify({
        ai_overview: {
          text_blocks: [{ snippet: "AI visibility tracks brand citations." }],
          references: [{ title: "Ref", link: "https://forbes.com/ai", source: "forbes.com" }],
        },
        answer_box: { type: "paragraph", snippet: "Citation tracking.", link: "https://acme.dev/learn" },
        related_questions: [{ question: "What is AI visibility?" }],
        related_searches: [{ query: "ai visibility tools" }],
        organic_results: [
          { title: "1", link: "https://forbes.com/1", snippet: "s1" },
          { title: "2", link: "https://techcrunch.com/2", snippet: "s2" },
          { title: "3", link: "https://google.com/3", snippet: "s3" },
          { title: "4", link: "https://ibm.com/4", snippet: "s4" },
          { title: "5", link: "https://nvidia.com/5", snippet: "s5" },
        ],
      }),
    );
  };

  const serpExp = await runKeywordExplorer({
    seeds: ["ai visibility"],
    depth: "quick",
    serpapiKey: secretKey,
    fetchImpl: serpFetch,
  });
  assert.equal(serpExp.meta.mode, "serpapi");
  assert.ok(serpExp.meta.queriesWithAIOverview.length >= 1);
  assert.equal(JSON.stringify(serpExp).includes(secretKey), false);

  await assert.rejects(() => runSerpAnalyzer({ keywords: ["ai visibility"], fetchImpl: serpFetch }), /serpapiKey/);
  const serpRep = await runSerpAnalyzer({
    keywords: ["ai visibility"],
    trackedDomains: ["acme.dev"],
    serpapiKey: secretKey,
    fetchImpl: serpFetch,
  });
  assert.equal(serpRep.results[0].difficulty, "hard");
  assert.equal(classifySerpDifficulty(["forbes.com"]), "easy-medium");
  assert.equal(JSON.stringify(serpRep).includes(secretKey), false);

  const kwPlan = discoverKeywordsPlan({ brandName: "Acme", category: "AI Visibility" }, ["ai visibility"]);
  assert.equal(kwPlan.phases.length, 5);
  assert.equal(kwPlan.discoveryMethods.length, 6);

  const generatedCsv = buildKeywordsCsvFromResearch({
    brandDna: { brandName: "Acme", category: "AI Visibility" },
    explorer: serpExp,
    serp: serpRep,
  });
  assert.equal(validateKeywordsCsv(generatedCsv).valid, true);
});

// ============================================================================
// F4: geo-content-research & geo-content-planning
// ============================================================================

test("F4 compileGeoPromptResearch & compileGeoContentPlan produce cross-reference valid CSVs", () => {
  const dna = {
    brandName: "Marqit",
    category: "GEO Platform",
    icpSummary: "B2B SaaS teams",
    competitors: [{ name: "Profound" }, { name: "Otterly" }],
  };
  const { report: prReport, promptsCsv } = compileGeoPromptResearch(dna, ["citation auditing"]);
  assert.ok(prReport.rows.length >= 20);
  assert.equal(prReport.redditMiningQueries.length, 6);
  assert.ok(prReport.evaluationDimensions.length >= 8 && prReport.evaluationDimensions.length <= 12);
  assert.ok(prReport.trustedSources.length >= 10 && prReport.trustedSources.length <= 15);
  assert.equal(new Set(prReport.rows.map((r) => r.query_type)).size, 8);
  assert.equal(validatePromptsCsv(promptsCsv).valid, true);

  const kwCsv = buildKeywordsCsvFromResearch({ brandDna: dna });
  const { report: planReport, planCsv } = compileGeoContentPlan(dna, kwCsv, promptsCsv);
  assert.ok(planReport.rows.length >= 5);
  assert.ok(planReport.rows.some((r) => r.priority === "p1"));
  const validated = validatePlanCsv(planCsv, kwCsv, promptsCsv);
  assert.equal(validated.valid, true, validated.errors.join("; "));
  assert.equal(validated.warnings.length, 0);
});

// ============================================================================
// F5: audit-content
// ============================================================================

test("F5 auditContentMarkdown verifies 100% of external URLs, blocks SSRF safely, and flags fabrication/DNA conflicts", async () => {
  const fetchedUrls = [];
  const mockFetch = async (url) => {
    fetchedUrls.push(url);
    if (url.includes("arxiv.org/abs/2311.09735")) {
      return makeMockResponse(200, "<html><title>GEO</title><body>Aggarwal et al. show 40% visibility boost.</body></html>");
    }
    if (url.includes("dead-link")) {
      return makeMockResponse(404, "Not found");
    }
    if (url.includes("mismatch-stat")) {
      return makeMockResponse(200, "<html><body>Survey found 48% adoption.</body></html>");
    }
    if (url.includes("wsj.com")) {
      return makeMockResponse(403, "<html><body>Subscribe to continue reading on WSJ.</body></html>");
    }
    return makeMockResponse(200, "ok");
  };

  const draft = `# GEO Guide
According to [Aggarwal et al.](https://arxiv.org/abs/2311.09735), visibility improved 40%.
See [broken](https://example.org/dead-link) and [mismatch](https://example.org/mismatch-stat) showing 52% adoption.
Also read [WSJ](https://wsj.com/paywalled-report) and [IMDS](http://169.254.169.254/latest/meta-data).
Unlinked stat: conversion rate jumped 35% last quarter.
Conversion rate reached 42% in another section.
Gartner says 78% of teams struggle without citations.
A 2029 report claims exactly 50% growth.
Founded in 2023 and later founded in 2024.
Acme is a revolutionary tool with 99% accuracy.
Fake paper: https://arxiv.org/abs/9999.99999
`;

  const { report, auditMarkdown } = await auditContentMarkdown({
    slug: "geo-guide",
    markdown: draft,
    brandDna: {
      brandName: "Acme",
      domain: "acme.dev",
      bannedTerms: ["revolutionary"],
      verifiedClaims: [{ statement: "Acme tracks 5 AI engines" }],
    },
    fetchImpl: mockFetch,
  });

  // SSRF URL must NEVER be passed to fetchImpl
  assert.equal(fetchedUrls.some((u) => u.includes("169.254.169.254")), false);
  assert.equal(report.summary.totalUrlsChecked, 6);
  assert.equal(report.summary.passed, 1);
  assert.equal(report.summary.mismatch, 1);
  assert.equal(report.summary.unverifiable, 1);
  assert.ok(report.summary.broken >= 3);
  assert.ok(report.urlChecks.some((u) => u.ssrfBlocked));
  assert.ok(report.summary.unsourcedStats >= 1);
  assert.ok(report.summary.brandDnaConflicts >= 1);
  assert.ok(report.summary.consistencyIssues >= 2);
  assert.ok(auditMarkdown.includes("# Content Audit Report"));
  assert.ok(auditMarkdown.includes("SSRF BLOCKED URL"));
  assert.equal(report.summary.fabricationFlags, 4);
  assert.ok(auditMarkdown.includes("| Research citations | 2 | 1 | 1 |"));
});

test("Remediation: BYOK serpapiKey never leaks in errors on fetch or URL failure", async () => {
  const secret = "BYOK-TOP-SECRET-987654321";
  const failingFetch = async (url) => {
    throw new Error(`network failure calling ${url}`);
  };

  await assert.rejects(
    () => runSerpAnalyzer({ keywords: ["geo"], serpapiKey: secret, fetchImpl: failingFetch }),
    (err) => {
      assert.equal(err.message.includes(secret), false, `secret leaked in runSerpAnalyzer: ${err.message}`);
      assert.ok(err.message.includes("api_key=[REDACTED]"));
      return true;
    },
  );

  await assert.rejects(
    () =>
      runKeywordExplorer({
        seeds: ["geo"],
        depth: "quick",
        serpapiKey: secret,
        fetchImpl: async (url) => {
          const err = new Error(`blocked ${url}`);
          err.code = "ssrf_blocked";
          throw err;
        },
      }),
    (err) => {
      assert.equal(err.code, "ssrf_blocked");
      assert.equal(err.message.includes(secret), false, `secret leaked in runKeywordExplorer: ${err.message}`);
      return true;
    },
  );

  assert.throws(
    () => buildSerpapiUrl({ q: "geo" }, secret, { baseUrl: "http://169.254.169.254/search.json" }),
    (err) => !err.message.includes(secret),
  );
});

test("Remediation: Ahrefs TSV mid-field quote, malformed plan refs, Ecommerce competitors, Content Gaps fallback, and otherPresence", async () => {
  const midQuoteTsv = 'Keyword\tVolume\tDifficulty\tCPC\n24" monitor\t1200\t22\t1.50\n';
  const u16 = new Uint8Array(2 + midQuoteTsv.length * 2);
  u16[0] = 0xff;
  u16[1] = 0xfe;
  for (let i = 0; i < midQuoteTsv.length; i += 1) {
    const code = midQuoteTsv.charCodeAt(i);
    u16[2 + i * 2] = code & 0xff;
    u16[2 + i * 2 + 1] = code >> 8;
  }
  const imported = parseAhrefsOrSemrushCsv(u16);
  assert.equal(imported.length, 1);
  assert.equal(imported[0].keyword, '24" monitor');
  assert.throws(() => parseRfc4180Csv('a,b\n1,foo"bar'), /Unexpected quote/);

  const planCsv = [
    PLAN_HEADER.join(","),
    "geo_platform_overview,p1,money,product,,GEO,/product/geo,geo platform,what is the best geo platform for startups,direct_answer|faqs,Core money page converting high-intent buyers",
    "p2_row,p2,comparison,resources,comparisons,Comp,/resources/comparisons/a,geo platform,what is the best geo platform for startups,comparison_table|faqs,Captures comparison buyer prompts",
    "p3_row,p2,use_case,resources,guides,Guide,/resources/guides/b,geo platform,what is the best geo platform for startups,how_it_works|faqs,Captures implementation guide prompts",
    "p4_row,p2,definition,resources,learn,Learn,/resources/learn/c,geo platform,what is the best geo platform for startups,direct_answer|faqs,Captures foundational definition prompts",
    "p5_row,p3,trust,use_cases,,Trust,/use-cases/d,geo platform,what is the best geo platform for startups,proof|faqs,Captures enterprise trust prompts",
  ].join("\n");
  const badRefPlan = validatePlanCsv(planCsv, "```csv\nkeyword,volume\ngeo platform,100\n```", "```csv\nprompt\n```");
  assert.equal(badRefPlan.valid, false);
  assert.ok(badRefPlan.errors.some((e) => e.includes("could not be parsed")));

  // All 5 site signals present + shopify.com domain + multi-platform otherPresence
  const shopifyMockFetch = async (url) => {
    const u = new URL(url);
    if (u.pathname === "/") {
      return makeMockResponse(
        200,
        `<html><head><title>Shopify — E-Commerce Storefront</title><script type="application/ld+json">{"@type":"Organization"}</script></head><body><h1>Commerce</h1><a href="https://github.com/shopify">GH</a><a href="https://youtube.com/shopify">YT</a><a href="https://discord.gg/shopify">DC</a><a href="https://tiktok.com/@shopify">TT</a></body></html>`,
      );
    }
    if (u.pathname === "/pricing") return makeMockResponse(200, "<html><body><p>Plans from $29/mo</p></body></html>");
    if (u.pathname === "/customers") return makeMockResponse(200, "<html><body><p>1000+ brands</p></body></html>");
    if (u.pathname === "/blog") return makeMockResponse(200, "<html><body><h1>Blog</h1></body></html>");
    if (u.pathname === "/llms.txt") return makeMockResponse(200, "# Shopify\n> Commerce platform");
    return makeMockResponse(404, "Not found");
  };
  const brandRes = await researchBrandFromSite("https://shopify.com", { fetchImpl: shopifyMockFetch });
  assert.ok(brandRes.brandDna.competitors.length >= 3);
  assert.ok(brandRes.brandDna.competitors.every((c) => !c.domain.includes("shopify.com")));
  assert.ok(brandRes.document.contentGaps.length >= 1);
  assert.ok(brandRes.document.otherPresence.includes("github.com/shopify"));
  assert.ok(brandRes.document.otherPresence.includes("discord.gg/shopify"));
});

test("Remediation: auditContentMarkdown handles comma numbers, single-line ranges, arXiv flags, and repeated URL claims", async () => {
  let fetchCount = 0;
  const mockFetch = async (url) => {
    fetchCount += 1;
    if (url.includes("/pricing")) {
      return makeMockResponse(200, "<html><body>Pricing starts at $1,200 per year for teams.</body></html>");
    }
    if (url.includes("/report")) {
      return makeMockResponse(200, "<html><body>Study shows 40% visibility improvement across teams.</body></html>");
    }
    return makeMockResponse(404, "Not found");
  };

  const draft = `# Audit Accuracy
Plans start at [$1,200 per year](https://example.com/pricing).
Our conversion rate jumped from 10% to 20%.
First claim: [study](https://example.com/report) shows 40% visibility improvement.
Second claim: [study again](https://example.com/report) claims 99% visibility improvement.
Bad paper: https://arxiv.org/abs/9999.99999
`;

  const { report, auditMarkdown } = await auditContentMarkdown({
    slug: "accuracy-js",
    markdown: draft,
    fetchImpl: mockFetch,
  });

  assert.equal(fetchCount, 3);
  assert.equal(report.urlChecks[0].verdict, "PASS");
  assert.equal(report.urlChecks[1].verdict, "PASS");
  assert.equal(report.urlChecks[2].verdict, "MISMATCH");
  assert.equal(report.summary.consistencyIssues, 0);
  assert.equal(report.summary.fabricationFlags, 2);
  assert.ok(auditMarkdown.includes("| Research citations | 1 | 0 | 1 |"));
});

test("M1-R2 Remediation: double-trailing-dot SSRF, unencoded '&' secret redaction, mixed arXiv line, and domain category inference", async () => {
  // M1-R2-C1: double-trailing-dot and empty DNS label hostnames must all be blocked
  const doubleDotBlocked = [
    "http://localhost../",
    "http://metadata.google.internal../",
    "http://printer.local../",
    "http://foo.arpa../",
    "http://127.0.0.1../",
    "http://sub.localhost../",
    "http://example.com../",
    "http://foo..bar.com/",
  ];
  for (const raw of doubleDotBlocked) {
    const chk = normalizeAndCheckUrl(raw);
    assert.ok(chk.error, `expected '${raw}' to be blocked`);
    assert.ok(
      chk.code === "ssrf_blocked" || chk.code === "invalid_url",
      `unexpected error code '${chk.code}' for '${raw}'`,
    );
  }
  assert.ok(
    normalizeAndCheckUrl("http://localhost../", { allowLoopbackForTests: true }).error,
    "double-dot localhost must remain invalid even when allowLoopbackForTests is true",
  );

  // M1-R2-C2: unencoded '&' in secret after api_key= must not leak tail
  const trickySecret = "sk+a/b=c&d";
  const unencodedRedacted = redactUrlSecrets(
    "https://serpapi.com/search.json?q=geo&api_key=sk+a/b=c&d&num=10",
    trickySecret,
  );
  assert.equal(unencodedRedacted.includes("sk+a/b=c"), false);
  assert.equal(unencodedRedacted.includes("&d&"), false);
  assert.equal(
    unencodedRedacted,
    "https://serpapi.com/search.json?q=geo&api_key=[REDACTED]&num=10",
  );

  const encodedRedacted = redactUrlSecrets(
    "https://serpapi.com/search.json?q=geo&api_key=sk%2Ba%2Fb%3Dc%26d&num=10",
    trickySecret,
  );
  assert.equal(encodedRedacted.includes("sk%2Ba"), false);
  assert.equal(
    encodedRedacted,
    "https://serpapi.com/search.json?q=geo&api_key=[REDACTED]&num=10",
  );

  // M1-R2-C3 (part 1): mixed bare and https:// arXiv citations on one line flag BOTH
  const mixedRes = await auditContentMarkdown({
    slug: "mixed-arxiv-js",
    markdown: "See arxiv.org/abs/9999.99999 and https://arxiv.org/abs/1234.56789.",
    fetchImpl: async () => makeMockResponse(404, "Not found"),
  });
  assert.equal(mixedRes.report.summary.fabricationFlags, 2);
  assert.equal(
    mixedRes.report.criticalIssues.filter((c) => c.category === "FABRICATED CITATION").length,
    2,
  );

  // M1-R2-C3 (part 2): researchBrandFromSite includes chk.domain in inferCategory even when HTML lacks 'shopify'
  const shopifyMinimalRes = await researchBrandFromSite("https://shopify.com", {
    fetchImpl: async (url) => {
      const u = new URL(url);
      if (u.pathname === "/") {
        return makeMockResponse(200, "<html><head><title>Commerce Hub</title></head><body><h1>Sell online</h1></body></html>");
      }
      return makeMockResponse(404, "Not found");
    },
  });
  assert.equal(shopifyMinimalRes.document.category, "E-Commerce Software");
});
