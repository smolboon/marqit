import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import {
  assertJsonStatus,
  assertValidCsvContract,
  assertValidGeoChartPackage,
} from "../lib/assertions.mjs";
import { createDualRuntimeHarness } from "../lib/harness.mjs";

const BRAND_SECTIONS = [
  "Overview",
  "What It Does",
  "Key Features",
  "Target Customer",
  "Pricing",
  "Competitors",
  "Differentiators",
  "Brand Voice",
  "Social Proof",
  "Online Presence",
  "Content Gaps",
  "Raw Notes",
];

describe("Tier 4 Scenario 1: Full B2B SaaS Launch GTM & GEO Content Pipeline", () => {
  let harness;

  before(async () => {
    harness = await createDualRuntimeHarness();
  });

  after(async () => {
    if (harness) {
      await harness.close();
    }
  });

  it("executes full B2B SaaS launch chain: research-brand -> keywords -> prompts -> plan -> write -> charts -> audit-content -> resource pages", async () => {
    const brandInput = {
      domain: "t4-saas.fixture-brand.example.test",
      brand_name: "FixtureBrand",
      category: "B2B SaaS AEO Engineering Platform",
      one_liner: "Deterministic 16-check AEO auditing, strict CSV contracts, and accessible GEO chart packaging.",
      icp_summary: "B2B SaaS growth engineering and developer documentation teams.",
      pricing: "$49/mo Pro",
      competitors: ["FixtureCompetitor", "Ahrefs", "Semrush"],
    };

    await harness.forEachRuntime(async (rt) => {
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t4-saas.fixture-brand.example.test")
          : await rt.createWorkspace();

      // Step 1: research-brand -> 12-section brand_dna.md
      const brandRes = await rt.mcpCall("gtm.research_brand", {
        workspace_id: wsId,
        url: "https://t4-saas.fixture-brand.example.test",
        brand_dna: brandInput,
      });
      assert.equal(brandRes.status, 200);
      assert.equal(brandRes.error, null, `${rt.name} gtm.research_brand error: ${JSON.stringify(brandRes.error)}`);
      const brandMd = brandRes.parsed?.brand_dna_markdown ?? brandRes.parsed?.markdown ?? "";
      for (const sec of BRAND_SECTIONS) {
        assert.match(brandMd, new RegExp(`##\\s+${sec}`, "i"), `${rt.name}: brand_dna.md missing '${sec}'`);
      }

      // Step 2: research-keywords -> validated 10-col keywords.csv
      const kwRes = await rt.mcpCall("gtm.research_keywords", {
        workspace_id: wsId,
        url: "https://t4-saas.fixture-brand.example.test",
        brand_dna: brandRes.parsed?.brand_dna ?? brandInput,
        seeds: ["aeo audit", "llms txt", "ai visibility", "geo content"],
      });
      assert.equal(kwRes.status, 200);
      assert.equal(kwRes.error, null, `${rt.name} gtm.research_keywords error: ${JSON.stringify(kwRes.error)}`);
      const keywordsCsv = kwRes.parsed?.keywords_csv ?? kwRes.parsed?.csv ?? "";
      const kwParsed = assertValidCsvContract("keywords", keywordsCsv);
      assert.ok(kwParsed.rowCount >= 10);

      // Step 3: geo-content-research -> validated 10-col prompts.csv
      const prRes = await rt.mcpCall("gtm.geo_research_prompts", {
        workspace_id: wsId,
        brand_dna: brandRes.parsed?.brand_dna ?? brandInput,
        topics: ["aeo audit", "llms.txt", "json-ld schema", "geo charts"],
      });
      assert.equal(prRes.status, 200);
      assert.equal(prRes.error, null, `${rt.name} gtm.geo_research_prompts error: ${JSON.stringify(prRes.error)}`);
      const promptsCsv = prRes.parsed?.prompts_csv ?? prRes.parsed?.csv ?? "";
      const prParsed = assertValidCsvContract("prompts", promptsCsv);
      assert.ok(prParsed.rowCount >= 20);

      // Step 4: geo-content-planning -> cross-referenced 11-col plan.csv
      const planRes = await rt.mcpCall("gtm.geo_plan_content", {
        workspace_id: wsId,
        brand_dna: brandRes.parsed?.brand_dna ?? brandInput,
        keywords_csv: keywordsCsv,
        prompts_csv: promptsCsv,
      });
      assert.equal(planRes.status, 200);
      assert.equal(planRes.error, null, `${rt.name} gtm.geo_plan_content error: ${JSON.stringify(planRes.error)}`);
      const planCsv = planRes.parsed?.plan_csv ?? planRes.parsed?.csv ?? "";
      const planParsed = assertValidCsvContract("plan", planCsv, {
        keywords: keywordsCsv,
        prompts: promptsCsv,
      });
      assert.ok(planParsed.rowCount >= 5);

      // Step 5: write-seo-geo-content -> long-form article with YAML frontmatter + clean /lint
      const writeRes = await rt.mcpCall("gtm.write_seo_geo_content", {
        workspace_id: wsId,
        mode: "writing",
        page_type: "guide",
        section: "resources",
        subsection: "guides",
        slug: "16-aeo-checks",
        primary_keyword: "aeo audit",
        title: "How to Pass 16 Deterministic AEO Checks in 2026",
        url_slug: "/resources/guides/16-aeo-checks",
        plan_csv: planCsv,
        target_keywords: ["aeo audit", "llms txt"],
        brand_dna: brandRes.parsed?.brand_dna ?? brandInput,
      });
      assert.equal(writeRes.status, 200);
      assert.equal(writeRes.error, null, `${rt.name} gtm.write_seo_geo_content error`);
      const articleMd = writeRes.parsed?.article_markdown ?? writeRes.parsed?.markdown ?? "";
      assert.match(articleMd, /^---\r?\n[\s\S]+?\r?\n---/, `${rt.name}: missing YAML frontmatter`);
      assert.ok(articleMd.trim().split(/\s+/).filter(Boolean).length >= 1200);

      const lintRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/lint`, {
        body: { text: articleMd.slice(0, 6000), channel: "seo" },
      });
      const lint = assertJsonStatus(lintRes, 200, `${rt.name} lint launch article`);
      assert.equal(lint.verdict, "SHIP");

      // Step 6: create-geo-charts (comparison bar + donut <= 5) -> 9-component accessible packages
      for (const chartType of ["comparison_bar", "donut"]) {
        const chRes = await rt.mcpCall("gtm.create_geo_chart", {
          workspace_id: wsId,
          chart_type: chartType,
          takeaway_heading: "Structured FAQ Pages Earn 38% More AI Citations",
          source: "FixtureBrand 2025 Benchmark (n = 1,240 B2B SaaS domains)",
          labels: ["Structured FAQ + Direct Answer", "Unstructured Marketing", "Client-Only SPA"],
          series: [{ name: "AI Citation Share (%)", values: [58, 42, 12] }],
        });
        assert.equal(chRes.status, 200);
        assert.equal(chRes.error, null);
        assertValidGeoChartPackage(chRes.parsed?.package ?? chRes.parsed, {
          chart_type: chartType,
          strictWordWindow: true,
        });
      }

      // Step 7: audit-content pre-publish check against clean /verified-stat draft (live HTTP on cf, claim extraction on rust)
      const cleanDraft = [
        articleMd,
        "",
        "## Verified Benchmark Citation",
        "In our 2025 benchmark of 1,240 B2B SaaS domains, pages with structured FAQ blocks earned 38% more AI citations (https://t4-saas.fixture-brand.example.test/verified-stat).",
      ].join("\n");
      const auditRes = await rt.mcpCall("gtm.audit_content", {
        workspace_id: wsId,
        slug: "16-aeo-checks",
        markdown: cleanDraft,
        brand_dna: brandRes.parsed?.brand_dna ?? brandInput,
      });
      assert.equal(auditRes.status, 200);
      assert.equal(auditRes.error, null);
      const auditSummary = auditRes.parsed?.summary ?? auditRes.parsed?.report?.summary ?? auditRes.parsed;
      const fabFlags = auditSummary?.fabrication_flags ?? auditSummary?.fabricationFlags;
      assert.ok(fabFlags !== undefined && fabFlags !== null, `${rt.name}: missing fabrication_flags in audit summary`);
      assert.equal(Number(fabFlags), 0);
      if (rt.name === "cf") {
        const checks = auditRes.parsed?.url_checks ?? auditRes.parsed?.urlChecks ?? auditRes.parsed?.report?.urlChecks ?? [];
        const verified = checks.find((c) => String(c.url || "").includes("/verified-stat"));
        assert.ok(
          verified && String(verified.verdict ?? verified.status ?? "").toUpperCase() === "PASS",
          `Expected /verified-stat verdict PASS, got ${JSON.stringify(verified)}`
        );
      }

      // Step 8: build-resource-pages -> CodePrDraft ActionCard + Next.js App Router /resources/* bundle (zero shell exec)
      const cardRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/build-resource-pages/run`);
      const card = assertJsonStatus(cardRes, 200, `${rt.name} skill build-resource-pages`);
      assert.equal(card.dispatch_mode, "code_pr_draft");

      const bundleRes = await rt.mcpCall("gtm.build_resource_pages", {
        workspace_id: wsId,
        domain: "t4-saas.fixture-brand.example.test",
        brand_name: "FixtureBrand",
        framework: "next_js_app_router",
        articles: [
          {
            slug: "16-aeo-checks",
            subsection: "guides",
            priority: "p1",
            title: "How to Pass 16 Deterministic AEO Checks in 2026",
            description: "Step-by-step AEO launch checklist for SaaS engineering teams.",
            published_at: "2026-12-20",
            author: "FixtureBrand Engineering",
            body_markdown: articleMd,
          },
        ],
      });
      assert.equal(bundleRes.status, 200);
      assert.equal(bundleRes.error, null);
      const routes = bundleRes.parsed?.routes_generated ?? [];
      assert.ok(routes.includes("/resources"));
      assert.ok(routes.includes("/resources/guides/16-aeo-checks"));
      const prFiles = bundleRes.parsed?.pr_draft?.files ?? bundleRes.parsed?.code_pr_draft?.files ?? bundleRes.parsed?.files ?? [];
      assert.ok(
        Array.isArray(prFiles) ? prFiles.length >= 2 : Object.keys(prFiles).length >= 2,
        `${rt.name}: expected pr_draft.files in gtm.build_resource_pages output`
      );
    });
  });
});
