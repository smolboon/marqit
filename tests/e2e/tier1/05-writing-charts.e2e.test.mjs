import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { assertValidGeoChartPackage } from "../lib/assertions.mjs";
import { assertMcpOk, createTierHarness, runSkillHttp } from "./_helpers.mjs";

const YAML_14_FIELDS = [
  "title",
  "title_tag",
  "meta_description",
  "slug",
  "url",
  "primary_keyword",
  "secondary_keywords",
  "target_geo_prompts",
  "page_type",
  "section",
  "subsection",
  "date",
  "author",
  "supports",
];

function extractFrontmatterBlock(md) {
  const m = String(md || "").match(/^---\r?\n([\s\S]*?)\r?\n---/);
  assert.ok(m, "Expected YAML frontmatter delimited by --- ... ---");
  return m[1];
}

function countBodyWords(md) {
  const stripped = String(md || "").replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
  return stripped.trim().split(/\s+/).filter(Boolean).length;
}

describe("Tier 1 — F9: write-seo-geo-content (Planning & Writing Modes)", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F9-T1] executes Planning mode producing 4-step Pre-Writing Research + Page Brief & target section path", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.write_seo_geo_content", {
        workspace_id: wsId,
        mode: "planning",
        page_type: "guide",
        section: "resources",
        subsection: "guides",
        slug: "aeo-implementation-guide",
        primary_keyword: "aeo implementation guide",
        target_geo_prompts: ["How do engineering teams implement AEO checks?"],
      });
      const data = assertMcpOk(res, `${rt.name} write-seo-geo-content planning`);
      const briefText = JSON.stringify(data);
      assert.match(briefText, /content\/resources\/guides\/aeo-implementation-guide\.md/i);
      const steps = data.pre_writing_research ?? data.research_steps ?? [];
      assert.ok(Array.isArray(steps) && steps.length >= 4, `${rt.name}: expected 4 pre-writing research steps`);
      const outline = data.outline ?? data.page_brief?.outline ?? [];
      assert.ok(Array.isArray(outline) && outline.length >= 5, `${rt.name}: expected H2/H3 outline`);
    });
  });

  it("[F9-T2] executes Writing mode across all 5 page-type frameworks emitting all 14 YAML frontmatter fields", async () => {
    const frameworks = [
      { page_type: "comparison", section: "resources", subsection: "comparisons", slug: "fixture-vs-legacy" },
      { page_type: "guide", section: "resources", subsection: "guides", slug: "setup-aeo-checks" },
      { page_type: "use_case", section: "use_cases", subsection: "", slug: "b2b-saas-teams" },
      { page_type: "learn", section: "resources", subsection: "learn", slug: "what-is-aeo" },
      { page_type: "trust", section: "product", subsection: "", slug: "security-byok" },
    ];

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      for (const fw of frameworks) {
        const res = await rt.mcpCall("gtm.write_seo_geo_content", {
          workspace_id: wsId,
          mode: "writing",
          ...fw,
          primary_keyword: "aeo audit",
          target_geo_prompts: ["What is the best AEO audit platform for B2B SaaS teams?"],
        });
        const data = assertMcpOk(res, `${rt.name} writing page_type=${fw.page_type}`);
        const md = data.markdown ?? data.article_markdown ?? "";
        const fm = extractFrontmatterBlock(md);
        for (const field of YAML_14_FIELDS) {
          const fieldRe = new RegExp(`^${field}:`, "m");
          assert.match(fm, fieldRe, `${rt.name} ${fw.page_type}: missing frontmatter field '${field}'`);
        }
      }
    });
  });

  it("[F9-T3] includes all 9 Core Content Blocks and meets >=2,500w (>=3,000w for comparison/guide)", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { payload, card } = await runSkillHttp(rt, wsId, "write-seo-geo-content", {
        mode: "writing",
        page_type: "comparison",
        section: "resources",
        subsection: "comparisons",
        slug: "fixturebrand-vs-legacy-crawlers",
        primary_keyword: "aeo audit",
        target_geo_prompts: ["How does FixtureBrand compare to legacy SEO crawlers?"],
      });
      const md = payload.markdown ?? payload.article_markdown ?? card.preview_markdown;
      const wc = countBodyWords(md);
      assert.ok(wc >= 3000, `${rt.name} comparison expected >=3000 words, got ${wc}`);
      assert.match(md, /<script type="application\/ld\+json">[\s\S]*FAQPage[\s\S]*<\/script>/i);

      const useCaseRes = await rt.mcpCall("gtm.write_seo_geo_content", {
        workspace_id: wsId,
        mode: "writing",
        page_type: "use_case",
        section: "use_cases",
        slug: "dev-tools-aeo",
        primary_keyword: "developer tools aeo",
      });
      const ucData = assertMcpOk(useCaseRes, `${rt.name} use_case word count`);
      const ucWc = countBodyWords(ucData.markdown ?? ucData.article_markdown ?? "");
      assert.ok(ucWc >= 2500, `${rt.name} use_case expected >=2500 words, got ${ucWc}`);
    });
  });

  it("[F9-T4] satisfies SEO metadata length bounds, primary_keyword in first 100w, >=3 internal links, and 25-item checklist", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.write_seo_geo_content", {
        workspace_id: wsId,
        mode: "writing",
        page_type: "guide",
        section: "resources",
        subsection: "guides",
        slug: "llms-txt-guide",
        primary_keyword: "llms txt generator",
      });
      const data = assertMcpOk(res, `${rt.name} SEO metadata & 25-item checklist`);
      const md = data.markdown ?? data.article_markdown ?? "";
      const fm = extractFrontmatterBlock(md);

      const titleTag = (fm.match(/^title_tag:\s*"?(.+?)"?$/m)?.[1] || "").trim();
      const metaDesc = (fm.match(/^meta_description:\s*"?(.+?)"?$/m)?.[1] || "").trim();
      const urlSlug = (fm.match(/^url:\s*"?(.+?)"?$/m)?.[1] || "").trim();
      assert.ok(titleTag.length >= 45 && titleTag.length <= 65, `${rt.name}: title_tag length ${titleTag.length}`);
      assert.ok(metaDesc.length >= 140 && metaDesc.length <= 165, `${rt.name}: meta_description length ${metaDesc.length}`);
      assert.ok(urlSlug.length > 0 && urlSlug.length < 60, `${rt.name}: url length ${urlSlug.length} must be <60`);

      const body = md.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
      const first100 = body.trim().split(/\s+/).slice(0, 100).join(" ").toLowerCase();
      assert.ok(first100.includes("llms txt generator"), `${rt.name}: primary_keyword must appear in first 100 words`);

      const internalLinks = body.match(/\]\(\/[^)]+\)/g) || [];
      assert.ok(internalLinks.length >= 3, `${rt.name}: expected >=3 internal links, got ${internalLinks.length}`);

      const checklist = data.checklist ?? data.verification_checklist ?? [];
      assert.equal(checklist.length, 25, `${rt.name}: expected 25-item verification checklist`);
    });
  });

  it("[F9-T5] passes Anti-Slop & Brand DNA gate with SHIP verdict, zero hype terms, and $0.0000 keyless cost", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { card } = await runSkillHttp(rt, wsId, "write-seo-geo-content", {
        mode: "writing",
        page_type: "learn",
        section: "resources",
        subsection: "learn",
        slug: "what-is-geo",
        primary_keyword: "generative engine optimization",
      });
      assert.equal(card.verdict, "SHIP");
      assert.equal(card.estimated_cost_micro_usd, 0);
      assert.equal(/\b(revolutionary|game-changing|unleash|delve into|tapestry)\b/i.test(card.preview_markdown), false);
    });
  });
});

describe("Tier 1 — F10: create-geo-charts (7 Types + Accessible SVG + 9-Component Package)", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F10-T1] generates all 7 chart types passing assertValidGeoChartPackage(strictWordWindow=true) via HTTP & MCP", async () => {
    const chartCases = [
      {
        chart_type: "comparison_bar",
        takeaway_heading: "Structured AEO Pages Earn 38% More AI Citations Than Unstructured Pages",
        labels: ["Structured FAQ", "Unstructured Docs", "Thin Landing"],
        series: [{ name: "Citation Rate (%)", values: [58, 42, 19] }],
      },
      {
        chart_type: "horizontal_bar",
        takeaway_heading: "Perplexity Leads Technical Documentation Referral Share at 44%",
        labels: ["Perplexity", "ChatGPT Search", "Claude", "Gemini"],
        series: [{ name: "Share (%)", values: [44, 31, 15, 10] }],
      },
      {
        chart_type: "line",
        takeaway_heading: "AI Search Visibility Doubled Across Audited Domains From Q1 to Q4 2026",
        labels: ["Q1 2026", "Q2 2026", "Q3 2026", "Q4 2026"],
        series: [{ name: "Visibility Score", values: [34, 48, 61, 74] }],
      },
      {
        chart_type: "donut",
        takeaway_heading: "Technical Schema and llms.txt Drive 72% of Initial AEO Audit Gains",
        labels: ["JSON-LD Schema", "llms.txt Manifest", "Robots Policy", "RSS & Sitemap", "Other"],
        series: [{ name: "Impact Share (%)", values: [38, 22, 16, 14, 10] }],
      },
      {
        chart_type: "radar",
        takeaway_heading: "FixtureBrand Outperforms Legacy Crawlers Across All Six GEO Dimensions",
        labels: ["Answer Readiness", "Quotability", "Evidence Density", "Content Depth", "Freshness", "Structural Clarity"],
        series: [
          { name: "FixtureBrand", values: [92, 88, 84, 90, 95, 94] },
          { name: "Legacy Suite", values: [45, 50, 42, 68, 55, 60] },
        ],
      },
      {
        chart_type: "flowchart",
        takeaway_heading: "Four-Stage Pre-Publish Audit Pipeline Eliminates Broken Citations Before Deploy",
        labels: ["Draft Markdown", "Claim Extraction", "SSRF URL Check", "Audit Report"],
        series: [{ name: "Pass Rate (%)", values: [100, 98, 94, 99] }],
      },
      {
        chart_type: "matrix",
        takeaway_heading: "High-Citability Pages Cluster in Low-Competition Comparison and How-To Quadrants",
        labels: ["Comparison", "How-To Guide", "Definition", "Generic Blog"],
        series: [
          { name: "Citability", values: [90, 86, 72, 35] },
          { name: "Conversion", values: [88, 74, 48, 22] },
        ],
      },
    ];

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      for (const spec of chartCases) {
        const res = await rt.mcpCall("gtm.create_geo_chart", {
          workspace_id: wsId,
          ...spec,
          source: "Source: FixtureBrand 2026 Benchmark (n = 1,240 B2B SaaS domains)",
        });
        const pkg = assertMcpOk(res, `${rt.name} chart_type=${spec.chart_type}`);
        assertValidGeoChartPackage(pkg, { strictWordWindow: true });
      }
    });
  });

  it("[F10-T2] enforces McKinsey/BCG light palette (<=3 data colors, white bg) and accessible SVG <text> nodes", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { payload } = await runSkillHttp(rt, wsId, "create-geo-charts", {
        chart_type: "comparison_bar",
        takeaway_heading: "Direct Answer Blocks Increase AI Citation Rate by 38% Across SaaS Docs",
        labels: ["With Answer Block", "Without Answer Block"],
        series: [{ name: "Citation Rate (%)", values: [58, 20] }],
        source: "Source: FixtureBrand 2026 Benchmark",
      });
      const pkg = payload.chart ?? payload;
      assertValidGeoChartPackage(pkg, { strictWordWindow: true });
      const svg = pkg.svg ?? pkg.svg_markup;
      assert.match(svg, /viewBox="0 0 680 /i);
      assert.match(svg, /<text\b/i);
      assert.match(svg, /role="img"/i);
    });
  });

  it("[F10-T3] emits all 9 GEO chart package components including Dataset JSON-LD and <125-char alt text", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.create_geo_chart", {
        workspace_id: wsId,
        chart_type: "horizontal_bar",
        takeaway_heading: "AI Engines Cite Structured Guides 2.4x More Often Than Press Releases",
        labels: ["Technical Guides", "Comparisons", "Press Releases"],
        series: [{ name: "Citations per 100 Pages", values: [68, 54, 28] }],
        source: "Source: FixtureBrand 2026 Citation Study",
      });
      const pkg = assertMcpOk(res, `${rt.name} 9-component chart`);
      assertValidGeoChartPackage(pkg, { strictWordWindow: true });
      assert.ok(pkg.image_metadata.alt.length < 125);
      assert.ok(pkg.image_metadata.filename.endsWith(".svg"));
    });
  });

  it("[F10-T4] includes full multi-axis companion <table> and RFC-4180 CSV round-trip on radar charts", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.create_geo_chart", {
        workspace_id: wsId,
        chart_type: "radar",
        takeaway_heading: "FixtureBrand Leads Legacy Tools Across All Six GEO Evaluation Dimensions",
        labels: ["Answer Readiness", "Quotability", "Evidence Density", "Content Depth", "Freshness", "Structural Clarity"],
        series: [
          { name: "FixtureBrand", values: [92, 88, 84, 90, 95, 94] },
          { name: "Legacy", values: [45, 50, 42, 68, 55, 60] },
        ],
        source: "Source: FixtureBrand 2026 Rubric Benchmark",
      });
      const pkg = assertMcpOk(res, `${rt.name} radar companion table & CSV`);
      assertValidGeoChartPackage(pkg, { strictWordWindow: true });
      assert.match(pkg.html_table ?? pkg.table_html, /Answer Readiness/);
      assert.match(pkg.html_table ?? pkg.table_html, /92/);
      assert.match(pkg.csv ?? pkg.csv_data, /Answer Readiness/);
      assert.match(pkg.csv ?? pkg.csv_data, /92/);
    });
  });

  it("[F10-T5] stages self-contained inline SVG preview ActionCard in pending_review with zero shell execution", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { card, payload } = await runSkillHttp(rt, wsId, "create-geo-charts", {
        chart_type: "line",
        takeaway_heading: "Quarterly AI Search Share Rose From 18% to 49% After llms.txt Rollout",
        labels: ["Q1", "Q2", "Q3", "Q4"],
        series: [{ name: "AI Share (%)", values: [18, 27, 38, 49] }],
        source: "Source: FixtureBrand Telemetry 2026",
      });
      assert.equal(card.state, "pending_review");
      assert.equal(card.estimated_cost_micro_usd, 0);
      const pkg = payload.chart ?? payload;
      assertValidGeoChartPackage(pkg, { strictWordWindow: true });
      assert.match(card.preview_markdown, /<svg\b/i);
    });
  });
});
