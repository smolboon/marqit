import test from "node:test";
import assert from "node:assert/strict";
import {
  REMEDIATION_FRAMEWORKS,
  aggregateSite16Checks,
  assertSafePublicDomainUrl,
  buildResourceCenterBundle,
  evaluatePage16Checks,
  evaluateRobotsAiMatrix,
  generateAeoRemediationPlan,
  parseResourceManifestMarkdown,
  renderAeo16AuditMarkdown,
  scoreToGrade,
} from "../cloudflare/gtm-aeo-parity.js";

const FIXTURE_DNA = {
  brand_name: "Acme AEO",
  domain: "acme-aeo.example",
  one_liner: "Deterministic AI Search and Generative Engine Optimization platform for lean teams.",
  category: "AEO & GEO Infrastructure",
  icp_summary: "B2B SaaS growth engineering teams",
  value_props: [
    "16-check deterministic AEO audit",
    "Dual-runtime Rust and Cloudflare Workers parity",
  ],
  visual_tokens: {
    primary_hex: "#0f172a",
    accent_hex: "#2563eb",
    surface_hex: "#f8fafc",
  },
};

const FIXTURE_INDEX_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Fixture AEO Audit Site for GTM Engineer Skills</title>
    <meta
      name="description"
      content="A fixture website used to regression test the deterministic AEO audit script with strong metadata, structure, and AI-readable content."
    />
    <link rel="canonical" href="https://fixture.example/" />
    <meta property="og:title" content="Fixture AEO Audit Site for GTM Engineer Skills" />
    <meta
      property="og:description"
      content="A deterministic local website fixture for testing the AEO audit script and its machine-readable checks."
    />
    <link rel="alternate" type="application/rss+xml" title="Fixture Feed" href="/feed.xml" />
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "name": "Fixture AEO Audit Site",
        "url": "https://fixture.example/"
      }
    </script>
  </head>
  <body>
    <header>
      <nav>
        <a href="/">Home</a>
        <a href="/guide">Guide</a>
        <a href="/product">Product</a>
        <a href="/guide">FAQ Guide</a>
        <a href="/product">Platform</a>
        <a href="/">Overview</a>
      </nav>
    </header>
    <main>
      <h1>Answer-first AEO guidance for regression testing</h1>
      <p>
        AEO audit fixtures exist to prove that the crawler can find direct answers, structured content,
        metadata, internal links, and citation-friendly context without depending on a live website.
        This page explains the purpose of the fixture site in plain language so the audit can extract a
        usable answer immediately. The page is intentionally verbose because the script rewards content
        depth, direct explanation, and clear structure that survives HTML-to-text extraction.
      </p>
      <h2>Why this fixture exists</h2>
      <p>
        The GTM Engineer Skills repository needs deterministic test assets. Live websites change too often,
        and a regression suite that depends on production pages will fail for reasons unrelated to prompt or
        code quality. This fixture page acts like a controlled benchmark. It includes enough body text, strong
        metadata, semantic headings, and navigational signals to pass the deterministic portion of the audit.
        That lets contributors refactor the script with confidence while keeping the expected behavior fixed.
      </p>
      <h3>What the audit should observe</h3>
      <p>
        The crawler should detect one H1, a descriptive title, a substantial meta description, canonical
        markup, JSON-LD, and Open Graph tags. It should also see several internal links, a valid RSS feed,
        accessible robots rules for AI crawlers, and a valid llms.txt file. Each of those signals represents
        a requirement that real customer sites often miss. By preserving them in one local benchmark, the repo
        gains a stable regression target for future work on AEO-focused skills.
      </p>
      <p>
        The content also uses exact wording about agents, discoverability, quotability, and structure because
        those are the same concepts referenced throughout the skill set. A deterministic fixture does not need
        to be stylish, but it does need to mimic realistic prose density and heading usage. That is why these
        paragraphs are long enough to cross the word threshold and structured enough to support clean passage
        extraction by both the script and any future rubric-based evaluation.
      </p>
      <img src="/chart.svg" alt="Structured fixture chart showing that deterministic audits need stable content inputs" />
    </main>
  </body>
</html>`;

const FIXTURE_GUIDE_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Fixture Guide to AI-readable Website Structure</title>
    <meta
      name="description"
      content="A detailed fixture guide describing the structural elements that make websites easier for AI systems to crawl, parse, and cite."
    />
    <link rel="canonical" href="https://fixture.example/guide" />
    <meta property="og:title" content="Fixture Guide to AI-readable Website Structure" />
    <meta
      property="og:description"
      content="A local guide page used in deterministic tests for metadata, heading hierarchy, and answer-first copy."
    />
    <meta property="article:published_time" content="2026-05-20" />
    <meta property="article:modified_time" content="2026-05-24" />
    <meta name="author" content="Fixture Editorial Team" />
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": "Fixture Guide to AI-readable Website Structure",
        "author": { "@type": "Person", "name": "Fixture Editorial Team" },
        "datePublished": "2026-05-20",
        "dateModified": "2026-05-24"
      }
    </script>
  </head>
  <body>
    <header>
      <nav>
        <a href="/">Home</a>
        <a href="/guide">Guide</a>
        <a href="/product">Product</a>
        <a href="/">Summary</a>
        <a href="/product">Implementation</a>
        <a href="/guide">Checklist</a>
      </nav>
    </header>
    <main>
      <h1>How to structure a page so AI systems can cite it</h1>
      <p>
        A page becomes easier for AI systems to cite when it opens with a direct answer, uses semantic headings,
        contains verifiable details, and provides enough context for a quote to stand alone. This fixture guide
        states that rule in the first paragraph because answer-first delivery is a core part of the audit rubric.
        The rest of the page expands on the idea using predictable sections and stable wording that should remain
        unchanged across test runs.
      </p>
      <h2>Direct answers come first</h2>
      <p>
        Search systems and AI assistants often extract the earliest passage that cleanly answers a user question.
        When a page delays the answer behind branding or filler, the odds of extraction drop. This fixture therefore
        leads with a clear definition and repeats the concept in supporting paragraphs. The goal is not literary flair.
        The goal is stable retrieval quality that can be measured consistently across script revisions and future eval
        harnesses.
      </p>
      <h3>Evidence and structure support quoting</h3>
      <p>
        Structured passages make quoting easier because the model can isolate a short unit without carrying along
        excess context. Evidence also matters. In a real article that means dates, measurements, named sources, and
        tables. In this benchmark it means explicit mentions of metadata, schema, headings, dates, and internal links.
        Those are the deterministic clues the current script can verify today, and they are the same signals a later
        rubric evaluator can inspect when scoring answer readiness and structural clarity.
      </p>
      <p>
        The guide also includes an author name and publication dates because freshness and attribution are part of the
        broader AEO story. Even though the deterministic script only uses those fields in heuristics, keeping them in the
        fixture gives the repo realistic content to evaluate. That keeps the benchmark useful for both the current script
        and the next layer of evals that will judge report quality or answer synthesis against saved crawl outputs.
      </p>
      <img src="/chart.svg" alt="Guide illustration showing answer first structure and semantic headings" />
    </main>
  </body>
</html>`;

const FIXTURE_PRODUCT_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Fixture Product Page for AI Citation Optimization</title>
    <meta
      name="description"
      content="A fixture product page that demonstrates strong metadata, internal linking, structured data, and enough copy depth to pass the audit."
    />
    <link rel="canonical" href="https://fixture.example/product" />
    <meta property="og:title" content="Fixture Product Page for AI Citation Optimization" />
    <meta
      property="og:description"
      content="A local product page fixture designed to pass deterministic AEO checks in automated tests."
    />
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": "Fixture Citation Optimizer",
        "description": "A local benchmark product used to test AI discoverability checks."
      }
    </script>
  </head>
  <body>
    <header>
      <nav>
        <a href="/">Home</a>
        <a href="/guide">Guide</a>
        <a href="/product">Product</a>
        <a href="/guide">Docs</a>
        <a href="/">Resources</a>
        <a href="/product">Pricing</a>
      </nav>
    </header>
    <main>
      <h1>Fixture product page with machine-readable product signals</h1>
      <p>
        Product pages need to explain what the product does, who it is for, and why it matters in language that an AI
        system can quote without surrounding context. This fixture page exists to satisfy that standard. It contains a
        clear title, long description, canonical URL, Open Graph fields, and Product schema so the audit can verify that
        all of those machine-readable signals are present at once.
      </p>
      <h2>What this benchmark product represents</h2>
      <p>
        The product itself is fictional. Its job is to simulate a real SaaS page with stable semantics and enough body
        text to clear the depth threshold. It also links heavily to related resources because internal linking is part of
        the deterministic score. The wording intentionally references discoverability, answers, and citations so the page
        aligns with the larger repository theme instead of looking like generic lorem ipsum. That makes failures easier to
        interpret when contributors inspect the saved JSON report from the test run.
      </p>
      <h3>Why regression fixtures matter</h3>
      <p>
        Without fixtures, contributors would have to depend on external websites that can change structure, metadata, or
        crawl availability at any time. Regression tests would then fail noisily for reasons unrelated to code quality.
        By keeping the product page local, the suite can assert a stable foundational score and a stable set of passing
        checks. That is the right first milestone for this repo because it creates confidence in the deterministic layer
        before adding more expensive rubric-based or agent-based evaluation lanes.
      </p>
      <p>
        The final paragraph exists mainly to push the content above the minimum word count while preserving readable prose.
        Real product pages should of course include better proof, screenshots, and deeper buyer-facing content. For a test
        asset, the goal is simpler: keep enough structure and text in place that the crawler sees a healthy, well-linked,
        machine-readable page every time the test suite runs locally or in CI.
      </p>
      <img src="/chart.svg" alt="Product fixture diagram emphasizing structured data and internal linking" />
    </main>
  </body>
</html>`;

const FIXTURE_LLMS_TXT = `# Fixture AEO Audit Site

> This llms.txt file exists to help deterministic tests verify that the site publishes a machine-readable index for AI systems and retrieval tools.

## Documentation
- [Guide](http://127.0.0.1/guide)
- [Product](http://127.0.0.1/product)

## Key Pages
- [Home](http://127.0.0.1/)
- [Guide](http://127.0.0.1/guide)
- [Product](http://127.0.0.1/product)
`;

const FIXTURE_ROBOTS_TXT = `User-agent: *
Allow: /
User-agent: GPTBot
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: Google-Extended
Allow: /
User-agent: OAI-SearchBot
Allow: /
User-agent: anthropic-ai
Allow: /
User-agent: ChatGPT-User
Allow: /
User-agent: Bytespider
Allow: /
User-agent: CCBot
Allow: /
Sitemap: /sitemap.xml
`;

const FIXTURE_SITEMAP_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>http://127.0.0.1/</loc></url>
  <url><loc>http://127.0.0.1/guide</loc></url>
  <url><loc>http://127.0.0.1/product</loc></url>
</urlset>`;

const FIXTURE_FEED_XML = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Fixture Feed</title><link>http://127.0.0.1/</link></channel></rss>`;

function makeAuditSiteInput() {
  return {
    domain: "127.0.0.1",
    base_url: "http://127.0.0.1",
    pages: [
      { url: "http://127.0.0.1/", status_code: 200, html: FIXTURE_INDEX_HTML },
      { url: "http://127.0.0.1/guide", status_code: 200, html: FIXTURE_GUIDE_HTML },
      { url: "http://127.0.0.1/product", status_code: 200, html: FIXTURE_PRODUCT_HTML },
    ],
    robots_txt: FIXTURE_ROBOTS_TXT,
    llms_txt: FIXTURE_LLMS_TXT,
    sitemap_xml: FIXTURE_SITEMAP_XML,
    rss_feed: FIXTURE_FEED_XML,
    discovered_from_sitemap: 3,
    failed_pages: 0,
    max_pages: 3,
    llm_rubric: null,
  };
}

test("F6: audit-site fixture matches exact 142/142 baseline and PartialTechnicalOnly parity", () => {
  const report = aggregateSite16Checks(makeAuditSiteInput());

  assert.equal(report.pageAudits.length, 3);
  for (const p of report.pageAudits) {
    assert.equal(p.score, 112);
    assert.equal(p.maxScore, 112);
  }
  assert.equal(report.foundationalEarned, 142);
  assert.equal(report.foundationalMax, 142);
  assert.equal(report.foundationalScore, 100);
  assert.equal(report.llmsValid, true);
  assert.equal(report.prioritizedFixes.length, 0);
  assert.equal(report.heuristicIntelligenceScore, 64);
  assert.equal(report.provisionalScore, 82);
  assert.equal(report.provisionalGrade, "B+");

  const sig = (id) => report.intelligenceSignals.find((s) => s.id === id)?.score;
  assert.equal(sig("answer-readiness"), 50);
  assert.equal(sig("evidence-density"), 50);
  assert.equal(sig("quotability"), 58);
  assert.equal(sig("content-depth"), 63);
  assert.equal(sig("freshness"), 80);
  assert.equal(sig("structural-clarity"), 80);

  // Honesty invariant
  assert.equal(report.score_state, "PARTIAL_TECHNICAL_ONLY");
  assert.equal(report.intelligenceScore, null);
  assert.equal(report.overall_score, null);
  assert.equal(report.letterGrade, null);
  assert.equal(report.verdict, "SHIP");
  assert.equal(report.vetoes.length, 0);

  const md = renderAeo16AuditMarkdown(report);
  assert.match(md, /# AEO\/GEO Audit — 127\.0\.0\.1/);
  assert.match(md, /PARTIAL_TECHNICAL_ONLY/);
  assert.match(md, /82 \/ 100 \(B\+\)/);
});

test("F6: 6-dimension rubric evaluator, divergence warning, and grade boundaries", () => {
  const input = makeAuditSiteInput();
  input.llm_rubric = {
    dimensions: [
      { dimension: "Answer Readiness", rationale: "Opens with direct definitions.", score: 5, key_finding: "Strong lead answers." },
      { dimension: "Quotability", rationale: "Clean standalone paragraphs.", score: 4, key_finding: "Good chunking." },
      { dimension: "Evidence Density", rationale: "Dates and schema present.", score: 3, key_finding: "Needs more metrics." },
      { dimension: "Content Depth", rationale: "300+ words across pages.", score: 4, key_finding: "Substantial prose." },
      { dimension: "Freshness", rationale: "2026 dates and RSS feed.", score: 4, key_finding: "Maintained timestamps." },
      { dimension: "Structural Clarity", rationale: "Single H1 and clean H1->H2->H3.", score: 4, key_finding: "No skipped levels." },
    ],
  };

  const report = aggregateSite16Checks(input);
  assert.equal(report.score_state, "SCORED");
  assert.equal(report.intelligenceScore, 80);
  assert.equal(report.overall_score, 90);
  assert.equal(report.letterGrade, "A");
  assert.equal(report.verdict, "SHIP");
  assert.ok(report.divergence_warnings.some((w) => w.dimension === "Answer Readiness" && w.delta === 50));

  // Reject empty rationale
  const bad = makeAuditSiteInput();
  bad.llm_rubric = {
    dimensions: input.llm_rubric.dimensions.map((d, i) => (i === 0 ? { ...d, rationale: "  " } : d)),
  };
  assert.throws(() => aggregateSite16Checks(bad), /rationale/);

  assert.equal(scoreToGrade(95), "A+");
  assert.equal(scoreToGrade(90), "A");
  assert.equal(scoreToGrade(85), "A-");
  assert.equal(scoreToGrade(80), "B+");
  assert.equal(scoreToGrade(75), "B");
  assert.equal(scoreToGrade(70), "B-");
  assert.equal(scoreToGrade(65), "C+");
  assert.equal(scoreToGrade(60), "C");
  assert.equal(scoreToGrade(55), "C-");
  assert.equal(scoreToGrade(40), "D");
  assert.equal(scoreToGrade(39), "F");
});

test("F6: rational vetoes separate training opt-out bots from search discovery bots & parser edge cases", () => {
  // Training bot blocked -> fails ai-bot-access check, NO SearchBotRobotsBlocked veto
  const trainBlocked = makeAuditSiteInput();
  trainBlocked.robots_txt = "User-agent: GPTBot\nDisallow: /\nUser-agent: *\nAllow: /\n";
  const r1 = aggregateSite16Checks(trainBlocked);
  assert.deepEqual(r1.aiBotBlocked, ["GPTBot"]);
  assert.equal(r1.checks.find((c) => c.id === "ai-bot-access")?.passed, false);
  assert.equal(r1.vetoes.includes("search_bot_robots_blocked"), false);

  // SearchDiscovery bot blocked -> 1 veto, technical_score <= 59, FIX
  const searchBlocked = makeAuditSiteInput();
  searchBlocked.robots_txt = "User-agent: OAI-SearchBot\nDisallow: /\nUser-agent: *\nAllow: /\n";
  const r2 = aggregateSite16Checks(searchBlocked);
  assert.ok(r2.vetoes.includes("search_bot_robots_blocked"));
  assert.equal(r2.technical_score, 59);
  assert.equal(r2.verdict, "FIX");

  // 2 vetoes -> null score & BLOCK
  searchBlocked.pages[0].html = searchBlocked.pages[0].html.replace(
    "</head>",
    '<meta content="noindex, noai" name="robots" /></head>'
  );
  const r3 = aggregateSite16Checks(searchBlocked);
  assert.equal(r3.vetoes.length, 2);
  assert.equal(r3.technical_score, null);
  assert.equal(r3.verdict, "BLOCK");

  // Reversed meta attrs + <script> fake <h1> + invalid JSON-LD + SPA shell
  const edge = evaluatePage16Checks({
    url: "https://example.com/edge",
    html: `<!doctype html><html><head>
      <title>Edge Case Page Title Here</title>
      <meta content="Reversed attribute order meta description well above fifty chars." name="description" />
      <meta content="OG Title" property="og:title" />
      <meta content="OG Desc" property="og:description" />
      <link href="https://example.com/edge" rel="canonical" />
      <script>const s = "<h1>Fake H1</h1>";</script>
      <script type="application/ld+json">{bad</script>
    </head><body><div id="__next"></div><script src="/app.js"></script></body></html>`,
  });
  assert.equal(edge.checks.find((c) => c.id === "meta-description")?.passed, true);
  assert.equal(edge.checks.find((c) => c.id === "og")?.passed, true);
  assert.equal(edge.checks.find((c) => c.id === "canonical")?.passed, true);
  assert.equal(edge.aiView.h1Count, 0);
  assert.equal(edge.aiView.jsonld_errors.length, 1);
  assert.equal(edge.aiView.needs_js_verification, true);
});

test("F7: P1-P4 remediation generates CodePrDraft across all 10 frameworks with passing robots/llms/sitemap/rss", () => {
  const failing = makeAuditSiteInput();
  failing.robots_txt = "User-agent: GPTBot\nDisallow: /\nUser-agent: OAI-SearchBot\nDisallow: /\n";
  failing.llms_txt = null;
  failing.rss_feed = null;
  const audit = aggregateSite16Checks(failing);

  for (const fw of REMEDIATION_FRAMEWORKS) {
    const plan = generateAeoRemediationPlan({
      dna: FIXTURE_DNA,
      framework: fw.id,
      audit,
      routes: ["/", "/pricing", "/resources"],
    });
    assert.equal(plan.pr_draft.dispatch_mode, "code_pr_draft");
    assert.equal(plan.pr_draft.risk_tier, "tier2_gated_external");
    assert.ok(plan.pr_draft.files.some((f) => f.path.endsWith("llms.txt")));
    assert.ok(plan.pr_draft.files.some((f) => f.path.endsWith(".well-known/llms.txt")));
    assert.ok(plan.pr_draft.files.some((f) => f.path.endsWith("llms-full.txt")));
    assert.ok(plan.sitemap_xml.includes("<lastmod>"));
    assert.ok(plan.rss_xml.includes('<rss version="2.0"'));

    const matrix = evaluateRobotsAiMatrix(plan.robots_txt);
    assert.ok(matrix.every((b) => b.allowed), `all bots allowed for ${fw.id}`);
  }
});

test("F8: resource manifest validation, unsafe slug rejection, and 10-framework bundle builder", () => {
  const validMd = `---
title: "How to Audit Website AEO in 2026"
title_tag: "How to Audit Website AEO in 2026 | Acme AEO"
meta_description: "A deterministic step-by-step guide to auditing AI search readiness across 16 technical and content checks."
slug: "how-to-audit-website-aeo"
url: "/resources/guides/how-to-audit-website-aeo"
primary_keyword: "website aeo audit"
secondary_keywords: ["llms.txt", "robots.txt", "json-ld"]
target_geo_prompts: ["How do I audit my site for AI search citations?"]
page_type: "guide"
section: "resources"
subsection: "guides"
supports: ["aeo-checklist"]
date: "2026-05-20"
modified_date: "2026-05-24"
author: "Acme Research"
priority: "p1"
---

AEO auditing evaluates whether AI search engines can crawl, extract, and attribute your site accurately.

## Deterministic Checklist

| Check | Points | Threshold |
|---|---:|---|
| llms.txt | 10 | >100 chars |

## Frequently Asked Questions

### How long does an AEO audit take?

Seconds.

<script type="application/ld+json">
{"@context":"https://schema.org","@type":"FAQPage"}
</script>
`;

  const a1 = parseResourceManifestMarkdown(validMd);
  assert.equal(a1.slug, "how-to-audit-website-aeo");
  assert.equal(a1.embedded_jsonld.length, 1);

  assert.throws(
    () => parseResourceManifestMarkdown('---\ntitle: "Missing"\n---\nBody.'),
    /missing required frontmatter field/
  );
  assert.throws(
    () => parseResourceManifestMarkdown(validMd.replace("how-to-audit-website-aeo", "../etc/passwd")),
    /unsafe or invalid resource slug/
  );

  const a2 = { ...a1, slug: "aeo-checklist", title: "Checklist", subsection: "learn", keywords: ["llms.txt"] };
  const a3 = { ...a1, slug: "robots-txt-for-ai", title: "Robots", subsection: "guides", keywords: ["robots.txt", "json-ld"] };
  const a4 = { ...a1, slug: "aeo-comparison", title: "Comparison", subsection: "comparisons", keywords: ["json-ld"] };
  const a5 = { ...a1, slug: "release-notes", title: "Release", subsection: "blog", keywords: ["changelog"] };

  for (const fw of REMEDIATION_FRAMEWORKS) {
    const bundle = buildResourceCenterBundle({
      dna: FIXTURE_DNA,
      framework: fw.id,
      articles: [a1, a2, a3, a4, a5],
    });
    assert.equal(bundle.pr_draft.dispatch_mode, "code_pr_draft");
    assert.equal(bundle.pr_draft.risk_tier, "tier2_gated_external");
    for (const r of ["/resources", "/resources/learn", "/resources/guides", "/resources/blog", "/resources/comparisons"]) {
      assert.ok(bundle.routes_generated.includes(r));
    }
    const page = bundle.rendered_pages.find((p) => p.route === "/resources/guides/how-to-audit-website-aeo");
    assert.ok(page);
    assert.ok(page.html.includes('class="breadcrumbs"'));
    assert.ok(page.html.includes('class="toc-sidebar"'));
    assert.ok(page.html.includes('class="direct-answer"'));
    assert.ok(page.html.includes('class="table-scroll"'));
    assert.ok(page.html.includes('class="faq-question"'));
    assert.ok(page.html.includes("FAQPage"));
    assert.equal(page.related_slugs.length, 3);
    assert.equal(page.related_slugs[0], "aeo-checklist");
  }
});

test("F8: all 10 frameworks stage non-stub routes, HTML parity, singular subsection, and ordered-list break", () => {
  const validMd = `---
title: "How to Audit Website AEO"
title_tag: "How to Audit Website AEO | Acme AEO"
meta_description: "Step-by-step guide to auditing AI search readiness."
slug: "how-to-audit-aeo"
url: "/resources/guides/how-to-audit-aeo"
primary_keyword: "aeo audit"
secondary_keywords: ["llms.txt", "json-ld"]
target_geo_prompts: ["How do I audit my site?"]
page_type: "guide"
section: "resources"
subsection: "guide"
supports: ["aeo-checklist"]
date: "2026-05-20"
modified_date: "2026-05-24"
author: "Acme Research"
---

Direct answer first paragraph before ordered list.
1. Check robots.txt
2. Publish llms.txt

## Checklist

See [Guide](/resources/guides) and [Anchor](#checklist).
`;

  const a1 = parseResourceManifestMarkdown(validMd);
  assert.equal(a1.subsection, "guides");

  const a2 = { ...a1, slug: "aeo-checklist", title: "AEO Checklist", subsection: "learn" };

  for (const fw of REMEDIATION_FRAMEWORKS) {
    const bundle = buildResourceCenterBundle({
      dna: FIXTURE_DNA,
      framework: fw.id,
      articles: [a1, a2],
    });

    const hub = bundle.rendered_pages.find((p) => p.route === "/resources");
    const listing = bundle.rendered_pages.find((p) => p.route === "/resources/guides");
    const guide = bundle.rendered_pages.find((p) => p.route === "/resources/guides/how-to-audit-aeo");
    assert.ok(hub.html.includes('name="description"'));
    assert.ok(hub.html.includes('property="og:title"'));
    assert.ok(listing.html.includes('name="description"'));
    assert.ok(listing.html.includes("Back to Resources"));
    assert.ok(guide.html.includes("Updated 2026-05-24"));
    assert.ok(guide.html.includes('<div class="direct-answer"><p>Direct answer first paragraph before ordered list.</p></div>'));
    assert.ok(guide.html.includes('<ol class="resource-list"><li>Check robots.txt</li><li>Publish llms.txt</li></ol>'));

    assert.ok(bundle.pr_draft.files.length >= 4);
    for (const f of bundle.pr_draft.files) {
      assert.equal(f.content.includes("return null;"), false, `stub in ${fw.id}:${f.path}`);
      assert.equal(f.content.includes('<main class="resources-shell"></main>'), false, `empty shell in ${fw.id}:${f.path}`);
      assert.equal(f.content.includes("<?php /* Resource Hub */ ?>"), false, `php stub in ${fw.id}:${f.path}`);
      assert.equal(f.content.includes("target_geo_prompts"), false, `raw frontmatter in ${fw.id}:${f.path}`);
    }

    const combined = bundle.pr_draft.files.map((f) => f.content).join("\n");
    assert.ok(combined.includes("breadcrumbs"), `missing breadcrumbs in ${fw.id}`);
    assert.ok(combined.includes("resource-grid"), `missing resource-grid in ${fw.id}`);
    assert.ok(combined.includes("toc-sidebar"), `missing toc-sidebar in ${fw.id}`);
    assert.ok(combined.includes("related-resources"), `missing related-resources in ${fw.id}`);
    assert.ok(combined.includes("application/ld+json"), `missing JSON-LD in ${fw.id}`);
    assert.ok(
      combined.includes("article:published_time") || combined.includes("articlePublishedTime"),
      `missing article:published_time in ${fw.id}`
    );
    assert.ok(combined.includes("Back to Resources"), `missing Back to Resources in ${fw.id}`);
  }
});

test("F7 & F8: security hardening (SSRF 1:1 parity, XSS </script>, vbscript:, CSS hex, escaping, SearchAction, empty list rejection)", () => {
  for (const bad of [
    "http://100.64.0.1",
    "http://0.0.0.0",
    "http://0.1.2.3",
    "http://192.0.0.1",
    "http://198.18.0.1",
    "http://224.0.0.1",
    "https://example.com:8443",
    "http://[::1]/",
    "http://[::ffff:169.254.169.254]/",
    "http://[::ffff:100.64.0.1]/",
    "http://fc00::1/",
    "http://fe80::1/",
    "http://metadata.google.internal/",
    "http://foo.arpa/",
    "https://user:pass@example.com",
    "ftp://example.com",
  ]) {
    assert.throws(() => assertSafePublicDomainUrl(bad), `assertSafePublicDomainUrl must block ${bad}`);
    assert.throws(
      () => generateAeoRemediationPlan({ dna: { ...FIXTURE_DNA, domain: bad }, framework: "next_js_app_router" }),
      `F7 must block ${bad}`
    );
  }
  assert.equal(assertSafePublicDomainUrl("https://example.com:443"), "https://example.com");

  const evilDna = {
    ...FIXTURE_DNA,
    brand_name: 'Evil</script><script>alert(1)</script> & O\'Reilly \\"Co\\" `${x}` \\',
    visual_tokens: {
      primary_hex: "#000; } </style><script>alert(3)</script>",
      accent_hex: "#16a34a",
      surface_hex: "red; background:url(javascript:alert(1))",
    },
  };

  for (const fw of REMEDIATION_FRAMEWORKS) {
    const plan = generateAeoRemediationPlan({ dna: evilDna, framework: fw.id });
    assert.equal(plan.jsonld_graph["@graph"][1].potentialAction["@type"], "SearchAction");
    assert.ok(plan.jsonld_graph["@graph"][2].isPartOf["@id"].endsWith("/#website"));
    if (fw.id === "next_js_app_router") {
      const sitemapFile = plan.pr_draft.files.find((f) => f.path === "app/sitemap.ts");
      assert.ok(sitemapFile.content.includes("/resources"));
    }
    for (const f of plan.pr_draft.files) {
      if (f.path.endsWith(".txt")) continue;
      assert.equal(f.content.includes("</script><script>alert(1)"), false, `F7 raw </script> in ${fw.id}:${f.path}`);
      assert.equal(f.content.includes("<script>alert(1)"), false, `F7 raw <script> in ${fw.id}:${f.path}`);
    }
    if (fw.id === "word_press") {
      const php = plan.pr_draft.files.find((f) => f.path === "functions.php").content;
      assert.ok(php.includes("JSON_HEX_TAG"));
      assert.ok(php.includes("O\\'Reilly"));
    }
  }

  assert.throws(
    () =>
      parseResourceManifestMarkdown(
        '---\ntitle: "T"\ntitle_tag: "T"\nmeta_description: "D"\nslug: "s"\nurl: "/resources/guides/s"\nprimary_keyword: "k"\nsecondary_keywords: []\ntarget_geo_prompts: ["q"]\npage_type: "guide"\nsection: "resources"\nsubsection: "guides"\ndate: "2026-05-20"\nauthor: "A"\n---\nBody.\n'
      ),
    /missing required frontmatter field/
  );
  assert.throws(
    () =>
      parseResourceManifestMarkdown(
        '---\ntitle: "T"\ntitle_tag: "T"\nmeta_description: "D"\nslug: "s"\nurl: "/resources/guides/s"\nprimary_keyword: "k"\nsecondary_keywords: ["a"]\ntarget_geo_prompts:\npage_type: "guide"\nsection: "resources"\nsubsection: "guides"\ndate: "2026-05-20"\nauthor: "A"\n---\nBody.\n'
      ),
    /missing required frontmatter field/
  );

  const xssArt = parseResourceManifestMarkdown(`---
title: "Title </script><script>alert(1)</script>"
title_tag: "Tag </script><script>alert(1)</script>"
meta_description: "Desc </script><script>alert(1)</script>"
slug: "xss-test"
url: "/resources/guides/xss-test"
primary_keyword: "xss"
secondary_keywords: ["security"]
target_geo_prompts: ["Is XSS blocked?"]
page_type: "guide"
section: "resources"
subsection: "guides"
date: "2026-05-20"
author: "Author </script><script>alert(1)</script>"
---

Read [evil](vbscript:msgbox(1)) and [js](javascript:alert(1)) and [data](data:text/html,hi) vs [safe](https://example.com) and [rel](/resources/learn) and [anc](#top).
`);

  for (const fw of REMEDIATION_FRAMEWORKS) {
    const bundle = buildResourceCenterBundle({ dna: evilDna, framework: fw.id, articles: [xssArt] });
    for (const p of bundle.rendered_pages) {
      assert.equal(p.html.includes("</script><script>alert(1)"), false);
      assert.equal(p.html.includes('href="vbscript:'), false);
      assert.equal(p.html.includes('href="javascript:'), false);
      assert.equal(p.html.includes('href="data:'), false);
    }
    const artPage = bundle.rendered_pages.find((p) => p.page_kind === "article");
    assert.ok(artPage.html.includes('href="https://example.com"'));
    assert.ok(artPage.html.includes('href="/resources/learn"'));
    assert.ok(artPage.html.includes('href="#top"'));

    for (const f of bundle.pr_draft.files) {
      assert.equal(f.content.includes("</script><script>alert(1)"), false, `F8 raw </script> in ${fw.id}:${f.path}`);
      assert.equal(f.content.includes("</style>"), false, `F8 CSS breakout in ${fw.id}:${f.path}`);
      if (f.path.endsWith(".css")) {
        assert.ok(f.content.includes("--res-ink: #111827;"));
        assert.ok(f.content.includes("--res-accent: #16a34a;"));
        assert.ok(f.content.includes("--res-surface: #f8fafc;"));
      }
    }
  }
});

test("F6: HTML comment/<script> ordering, :8443 internal-links parity, and >5 pages worstPages/pagesForReview", () => {
  // 1. Commented-out malformed JSON-LD MUST be ignored
  const commentedLd = evaluatePage16Checks({
    url: "https://example.com/commented-ld",
    html: `<!doctype html><html><head><title>Commented LD Test Page</title>
      <!-- <script type="application/ld+json">{broken json</script> -->
    </head><body><h1>Real Title</h1><h2>Sub</h2><p>${Array(260).fill("word").join(" ")}</p></body></html>`,
  });
  assert.equal(commentedLd.aiView.jsonld_errors.length, 0);
  assert.equal(commentedLd.aiView.jsonLdCount, 0);
  assert.equal(commentedLd.checks.find((c) => c.id === "schema")?.passed, false);

  // 2. "<!--" inside <script> MUST NOT wipe subsequent body HTML
  const commentInScript = evaluatePage16Checks({
    url: "https://example.com/script-comment",
    html: `<!doctype html><html><head><title>Script Comment Token Test</title>
      <script>var a = "<!--";</script>
    </head><body><h1>Real H1</h1><h2>Real H2</h2><p>${Array(260).fill("word").join(" ")}</p><!-- end --></body></html>`,
  });
  assert.equal(commentInScript.aiView.h1Count, 1);
  assert.deepEqual(commentInScript.aiView.headingLevels, [1, 2]);
  assert.ok(commentInScript.aiView.bodyWordCount >= 260);

  // 3. :8443 internal-links port mismatch
  const portPage = evaluatePage16Checks({
    url: "https://example.com/links",
    html: `<!doctype html><html><head><title>Links Port Test Page</title></head><body>
      <a href="/one">1</a><a href="/two">2</a>
      <a href="https://example.com/three">3</a><a href="sub/four">4</a>
      <a href="https://example.com:8443/five-diff-port">5</a>
    </body></html>`,
  });
  assert.equal(portPage.aiView.internalLinkCount, 4);
  assert.equal(portPage.checks.find((c) => c.id === "internal-links")?.passed, false);

  // 4. >5 pages worstPages / pagesForReview ordering
  const pages = [{ url: "https://example.com/", status_code: 200, html: FIXTURE_INDEX_HTML }];
  for (let i = 1; i <= 6; i++) {
    pages.push({
      url: `https://example.com/p${i}`,
      status_code: 200,
      html:
        i <= 2
          ? FIXTURE_GUIDE_HTML
          : `<!doctype html><html><head><title>Page ${i}</title></head><body><h1>Page ${i}</h1></body></html>`,
    });
  }
  const rep = aggregateSite16Checks({
    domain: "example.com",
    base_url: "https://example.com",
    pages,
    robots_txt: FIXTURE_ROBOTS_TXT,
    llms_txt: FIXTURE_LLMS_TXT,
  });
  assert.equal(rep.pages_crawled, 7);
  assert.equal(rep.worstPages.length, 5);
  assert.equal(rep.pagesForReview.length, 5);
  assert.equal(rep.pagesForReview[0].url, "https://example.com/");
  assert.ok(rep.worstPages[0].score < rep.worstPages[4].score);
  assert.equal(rep.worstPages[0].url, "https://example.com/p3");
});

test("Iteration 3: F7/F8 template expression & SSTI safety, F6 '>' attrs & </SCRIPT > & emoji title, /\\ open-redirect, SSRF parity", () => {
  const sstiDna = {
    ...FIXTURE_DNA,
    brand_name: 'Evil</script><script>alert(1)</script> & O\'Reilly "Co" `${x}` {alert(2)} {{7*7}} {% if 1 %} \\',
    one_liner: "One-liner with {alert(2)} `${x}` and {{7*7}} payload over fifty characters long.",
  };

  for (const fw of REMEDIATION_FRAMEWORKS) {
    const plan = generateAeoRemediationPlan({ dna: sstiDna, framework: fw.id });
    for (const f of plan.pr_draft.files) {
      if (f.path.endsWith(".txt") || f.path.endsWith(".xml")) continue;
      assert.equal(f.content.includes("{alert(2)}"), false, `F7 raw {alert(2)} in ${fw.id}:${f.path}`);
      assert.equal(f.content.includes("${x}"), false, `F7 raw \${x} in ${fw.id}:${f.path}`);
      assert.equal(f.content.includes("{{7*7}}"), false, `F7 raw {{7*7}} in ${fw.id}:${f.path}`);
    }
  }

  const redirectArt = parseResourceManifestMarkdown(`---
title: "Title {alert(2)} {{7*7}}"
title_tag: "Tag {alert(2)} {{7*7}}"
meta_description: "Desc {alert(2)} {{7*7}} \`\${x}\`"
slug: "redirect-ssti-test"
url: "/resources/guides/redirect-ssti-test"
primary_keyword: "security"
secondary_keywords: ["ssti", "redirect"]
target_geo_prompts: ["Is SSTI blocked?"]
page_type: "guide"
section: "resources"
subsection: "guides"
date: "2026-05-20"
author: "Author {alert(2)} {{7*7}}"
---

Links: [bad1](/\\evil.com) [bad2](./\\evil.com) [bad3](../\\evil.com) [bad4](//evil.com) vs [ok](/resources/learn).
`);

  for (const fw of REMEDIATION_FRAMEWORKS) {
    const bundle = buildResourceCenterBundle({
      dna: sstiDna,
      framework: fw.id,
      articles: [redirectArt],
    });
    for (const p of bundle.rendered_pages) {
      assert.equal(p.html.includes('href="/\\evil.com'), false, `raw /\\ redirect in ${p.route}`);
      assert.equal(p.html.includes('href="./\\evil.com'), false, `raw ./\\ redirect in ${p.route}`);
      assert.equal(p.html.includes('href="../\\evil.com'), false, `raw ../\\ redirect in ${p.route}`);
      assert.equal(p.html.includes('href="//evil.com'), false, `raw // redirect in ${p.route}`);
      assert.equal(p.html.includes("{alert(2)}"), false, `F8 raw {alert(2)} in ${p.route}`);
      assert.equal(p.html.includes("${x}"), false, `F8 raw \${x} in ${p.route}`);
      assert.equal(p.html.includes("{{7*7}}"), false, `F8 raw {{7*7}} in ${p.route}`);
    }
    const artPage = bundle.rendered_pages.find((p) => p.page_kind === "article");
    assert.ok(artPage.html.includes('href="/resources/learn"'));

    for (const f of bundle.pr_draft.files) {
      assert.equal(f.content.includes("{alert(2)}"), false, `F8 raw {alert(2)} in ${fw.id}:${f.path}`);
      assert.equal(f.content.includes("${x}"), false, `F8 raw \${x} in ${fw.id}:${f.path}`);
      assert.equal(f.content.includes("{{7*7}}"), false, `F8 raw {{7*7}} in ${fw.id}:${f.path}`);
    }
    if (fw.id === "astro") {
      const dataFile = bundle.pr_draft.files.find((f) => f.path === "src/data/resources.json");
      const parsed = JSON.parse(dataFile.content);
      assert.equal(parsed[0].title, "Title {alert(2)} {{7*7}}");
    }
  }

  // SSRF parity: 0.1.2.3, ::ffff:0.1.2.3, .arpa blocked; HTTP:// allowed
  for (const bad of ["http://0.1.2.3", "http://[::ffff:0.1.2.3]/", "http://foo.arpa/"]) {
    assert.throws(() => assertSafePublicDomainUrl(bad), `must block ${bad}`);
    assert.throws(
      () => buildResourceCenterBundle({ dna: { ...FIXTURE_DNA, domain: bad }, framework: "next_js_app_router", articles: [redirectArt] }),
      `F8 must block ${bad}`
    );
  }
  assert.equal(assertSafePublicDomainUrl("HTTP://example.com/"), "http://example.com");

  // F6 parser: '>' inside attributes, </SCRIPT >, and 9-emoji <title>
  const attrGt = evaluatePage16Checks({
    url: "https://example.com/gt-attrs",
    html: `<!doctype html><html><head>
      <title>${"🚀".repeat(9)}</title>
      <meta name="description" content="A > B description that is at least fifty characters long for testing." />
      <script type="application/ld+json" data-x="a > b">{"@context":"https://schema.org","@type":"Article"}</SCRIPT >
    </head><body>
      <h1 data-cmp="a > b">Real H1 Text</h1>
      <h2 data-cmp="c > d">Real H2 Text</h2>
    </body></html>`,
  });
  assert.equal(attrGt.checks.find((c) => c.id === "title")?.passed, false);
  assert.equal(attrGt.checks.find((c) => c.id === "meta-description")?.passed, true);
  assert.equal(attrGt.checks.find((c) => c.id === "schema")?.passed, true);
  assert.equal(attrGt.checks.find((c) => c.id === "schema-types")?.passed, true);
  assert.deepEqual(attrGt.aiView.jsonld_errors, []);
  assert.deepEqual(attrGt.aiView.schemaTypes, ["Article"]);
  assert.deepEqual(attrGt.aiView.h1, ["Real H1 Text"]);
  assert.deepEqual(attrGt.aiView.headings, ["Real H2 Text"]);
});
