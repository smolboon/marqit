import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import {
  assertJsonStatus,
  assertSsrfBlocked,
  assertValidCsvContract,
  assertValidGeoChartPackage,
} from "../lib/assertions.mjs";
import { createDualRuntimeHarness } from "../lib/harness.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONTRACTS_DIR = path.resolve(__dirname, "../fixtures/contracts");

const BRAND_DNA_REQUIRED_HEADINGS = [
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

function extractCsv(obj, keys) {
  for (const k of keys) {
    if (typeof obj?.[k] === "string" && obj[k].trim().length > 0) return obj[k];
  }
  return null;
}

function extractMarkdown(obj) {
  return (
    obj?.brand_dna_markdown ??
    obj?.article_markdown ??
    obj?.audit_markdown ??
    obj?.markdown ??
    obj?.preview_markdown ??
    ""
  );
}

describe("Tier 3 Pairwise: Research -> Planning -> Content -> Charts -> Audit Pipeline", () => {
  let harness;

  before(async () => {
    harness = await createDualRuntimeHarness();
  });

  after(async () => {
    if (harness) {
      await harness.close();
    }
  });

  it("pairs research-brand -> research-keywords + geo-content-research into valid CSV contracts", async () => {
    const brandDnaInput = {
      domain: "t3-brand-kw.fixture-brand.example.test",
      brand_name: "FixtureBrand",
      category: "B2B SaaS AEO Platform",
      one_liner: "Deterministic 16-check AEO auditing and strict CSV pipeline tooling for developer teams.",
      icp_summary: "B2B SaaS growth engineers and developer documentation teams.",
      competitors: ["FixtureCompetitor", "Ahrefs", "Semrush"],
    };

    // CF exercises live HTTP 6-page crawl + Google Suggest mock; Rust exercises deterministic structured payload
    const cfWsId = await harness.cf.createWorkspace("https://t3-brand-kw.fixture-brand.example.test");
    const rustWsId = await harness.rust.createWorkspace();

    for (const [rt, wsId, targetUrl] of [
      [harness.cf, cfWsId, "https://t3-brand-kw.fixture-brand.example.test"],
      [harness.rust, rustWsId, "https://t3-brand-kw.fixture-brand.example.test"],
    ]) {
      const brandCardRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/research-brand/run`);
      const brandCard = assertJsonStatus(brandCardRes, 200, `${rt.name} skill research-brand`);
      assert.equal(brandCard.skill_slug, "research-brand");
      assert.equal(brandCard.dispatch_mode, "read_only");
      assert.equal(brandCard.estimated_cost_micro_usd, 0);

      const brandMcp = await rt.mcpCall("gtm.research_brand", {
        workspace_id: wsId,
        url: targetUrl,
        brand_dna: brandDnaInput,
      });
      assert.equal(brandMcp.status, 200, `${rt.name} MCP gtm.research_brand status`);
      assert.equal(brandMcp.error, null, `${rt.name} MCP gtm.research_brand error: ${JSON.stringify(brandMcp.error)}`);
      const brandMd = extractMarkdown(brandMcp.parsed);
      assert.ok(brandMd.length > 100, `${rt.name}: expected non-empty brand_dna.md`);
      for (const sec of BRAND_DNA_REQUIRED_HEADINGS) {
        assert.match(brandMd, new RegExp(`##\\s+${sec}`, "i"), `${rt.name}: missing section '${sec}' in brand_dna.md`);
      }

      const kwCardRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/research-keywords/run`);
      const kwCard = assertJsonStatus(kwCardRes, 200, `${rt.name} skill research-keywords`);
      assert.equal(kwCard.skill_slug, "research-keywords");

      const kwMcp = await rt.mcpCall("gtm.research_keywords", {
        workspace_id: wsId,
        url: targetUrl,
        brand_dna: brandMcp.parsed?.brand_dna ?? brandDnaInput,
        seeds: ["aeo audit", "llms txt", "ai search visibility"],
      });
      assert.equal(kwMcp.status, 200);
      assert.equal(kwMcp.error, null, `${rt.name} MCP gtm.research_keywords error: ${JSON.stringify(kwMcp.error)}`);
      const kwCsv = extractCsv(kwMcp.parsed, ["keywords_csv", "csv"]);
      assert.ok(kwCsv, `${rt.name}: missing keywords_csv in gtm.research_keywords output`);
      const kwParsed = assertValidCsvContract("keywords", kwCsv);
      assert.ok(kwParsed.rowCount >= 10);

      const prCardRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/geo-content-research/run`);
      const prCard = assertJsonStatus(prCardRes, 200, `${rt.name} skill geo-content-research`);
      assert.equal(prCard.skill_slug, "geo-content-research");

      const prMcp = await rt.mcpCall("gtm.geo_research_prompts", {
        workspace_id: wsId,
        brand_dna: brandMcp.parsed?.brand_dna ?? brandDnaInput,
        topics: ["aeo audit", "llms.txt", "json-ld schema"],
      });
      assert.equal(prMcp.status, 200);
      assert.equal(prMcp.error, null, `${rt.name} MCP gtm.geo_research_prompts error: ${JSON.stringify(prMcp.error)}`);
      const prCsv = extractCsv(prMcp.parsed, ["prompts_csv", "csv"]);
      assert.ok(prCsv, `${rt.name}: missing prompts_csv in gtm.geo_research_prompts output`);
      const prParsed = assertValidCsvContract("prompts", prCsv);
      assert.ok(prParsed.rowCount >= 20);
    }

    // Confirm CF actually queried mocked Google Suggest endpoint during keyless research
    const googleHits = harness.mockOrigin.requestLog.filter((r) => r.url.includes("www.google.com/complete/search"));
    assert.ok(googleHits.length >= 1, "Expected CF keyword discovery to hit mocked Google Suggest");
  });

  it("pairs keywords.csv + prompts.csv -> geo-content-planning -> validated plan.csv and rejects invalid CSVs", async () => {
    const kwRefs = fs.readFileSync(path.join(CONTRACTS_DIR, "keywords.refs.csv"), "utf8");
    const prRefs = fs.readFileSync(path.join(CONTRACTS_DIR, "prompts.refs.csv"), "utf8");
    const kwInvalid = fs.readFileSync(path.join(CONTRACTS_DIR, "keywords.invalid.csv"), "utf8");
    const prInvalid = fs.readFileSync(path.join(CONTRACTS_DIR, "prompts.invalid.csv"), "utf8");
    const plInvalid = fs.readFileSync(path.join(CONTRACTS_DIR, "plan.invalid.csv"), "utf8");

    await harness.forEachRuntime(async (rt) => {
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t3-plan.fixture-brand.example.test")
          : await rt.createWorkspace();

      const planCardRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/geo-content-planning/run`);
      const planCard = assertJsonStatus(planCardRes, 200, `${rt.name} skill geo-content-planning`);
      assert.equal(planCard.skill_slug, "geo-content-planning");

      const planMcp = await rt.mcpCall("gtm.geo_plan_content", {
        workspace_id: wsId,
        keywords_csv: kwRefs,
        prompts_csv: prRefs,
      });
      assert.equal(planMcp.status, 200);
      assert.equal(planMcp.error, null, `${rt.name} gtm.geo_plan_content error: ${JSON.stringify(planMcp.error)}`);
      const planCsv = extractCsv(planMcp.parsed, ["plan_csv", "csv"]);
      assert.ok(planCsv, `${rt.name}: missing plan_csv`);
      const validated = assertValidCsvContract("plan", planCsv, { keywords: kwRefs, prompts: prRefs });
      assert.ok(validated.rowCount >= 5);

      // Valid contract check
      const okCheck = await rt.mcpCall("gtm.validate_csv_contracts", {
        kind: "plan",
        csv: planCsv,
        keywords_csv: kwRefs,
        prompts_csv: prRefs,
      });
      assert.equal(okCheck.status, 200);
      assert.equal(okCheck.error, null);
      assert.equal(okCheck.parsed?.valid, true, `${rt.name}: expected valid === true for compiled plan.csv`);

      // Negative pairwise: reject invalid keywords, prompts, and broken cross-ref plan CSVs
      for (const [kind, badCsv] of [
        ["keywords", kwInvalid],
        ["prompts", prInvalid],
        ["plan", plInvalid],
      ]) {
        const badRes = await rt.mcpCall("gtm.validate_csv_contracts", {
          kind,
          csv: badCsv,
          keywords_csv: kwRefs,
          prompts_csv: prRefs,
        });
        assert.equal(badRes.status, 200);
        const rejected = Boolean(badRes.error) || badRes.parsed?.valid === false;
        assert.equal(
          rejected,
          true,
          `${rt.name}: expected invalid '${kind}' CSV to be rejected, got ${JSON.stringify(badRes)}`
        );
      }
    });
  });

  it("pairs plan.csv + brand_dna -> write-seo-geo-content + create-geo-charts (comparison & donut <= 5)", async () => {
    const planCsv = fs.readFileSync(path.join(CONTRACTS_DIR, "plan.valid.csv"), "utf8");

    await harness.forEachRuntime(async (rt) => {
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t3-write-chart.fixture-brand.example.test")
          : await rt.createWorkspace();

      const writeCardRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/write-seo-geo-content/run`);
      const writeCard = assertJsonStatus(writeCardRes, 200, `${rt.name} skill write-seo-geo-content`);
      assert.equal(writeCard.skill_slug, "write-seo-geo-content");

      const writeMcp = await rt.mcpCall("gtm.write_seo_geo_content", {
        workspace_id: wsId,
        mode: "writing",
        page_type: "comparison",
        section: "resources",
        subsection: "comparisons",
        slug: "fixturebrand-vs-seo-crawlers",
        primary_keyword: "aeo audit",
        title: "FixtureBrand vs Legacy SEO Crawlers for GEO",
        url_slug: "/resources/comparisons/fixturebrand-vs-seo-crawlers",
        plan_csv: planCsv,
        target_keywords: ["aeo audit", "ai search visibility"],
        target_prompts: ["How does FixtureBrand compare to legacy SEO crawlers for GEO?"],
      });
      assert.equal(writeMcp.status, 200);
      assert.equal(writeMcp.error, null, `${rt.name} gtm.write_seo_geo_content error: ${JSON.stringify(writeMcp.error)}`);
      const articleMd = extractMarkdown(writeMcp.parsed);
      assert.match(articleMd, /^---\r?\n[\s\S]+?\r?\n---/, `${rt.name}: article must include YAML frontmatter`);
      const wordTotal = articleMd.trim().split(/\s+/).filter(Boolean).length;
      assert.ok(wordTotal >= 1200, `${rt.name}: expected long-form GEO article (>= 1200w), got ${wordTotal}`);

      // Lint generated prose to confirm zero banned hype terms
      const lintRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/lint`, {
        body: { text: articleMd.slice(0, 6000), channel: "seo" },
      });
      const lint = assertJsonStatus(lintRes, 200, `${rt.name} lint generated article`);
      assert.equal(lint.verdict, "SHIP", `${rt.name}: expected SHIP verdict on generated GEO article`);

      // Generate Comparison Bar + Donut (<=5 segments) GEO chart packages
      const chartCardRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/create-geo-charts/run`);
      assertJsonStatus(chartCardRes, 200, `${rt.name} skill create-geo-charts`);

      for (const chartType of ["comparison_bar", "donut"]) {
        const chartMcp = await rt.mcpCall("gtm.create_geo_chart", {
          workspace_id: wsId,
          chart_type: chartType,
          takeaway_heading: "Structured AEO Pages Earn 38% More AI Citations",
          source: "FixtureBrand 2025 Benchmark (n = 1,240 B2B SaaS domains)",
          labels: ["Structured FAQ + Direct Answer", "Standard Docs", "Thin SPA Pages"],
          series: [{ name: "Citation Rate (%)", values: [58, 42, 14] }],
        });
        assert.equal(chartMcp.status, 200);
        assert.equal(chartMcp.error, null, `${rt.name} gtm.create_geo_chart (${chartType}) error`);
        const pkg = chartMcp.parsed?.package ?? chartMcp.parsed;
        assertValidGeoChartPackage(pkg, { chart_type: chartType, strictWordWindow: true });
      }
    });
  });

  it("pairs write-seo-geo-content + create-geo-charts -> audit-content URL, fabrication, Brand DNA & SSRF checks", async () => {
    const draftWithMixedClaims = [
      "---",
      'title: "AEO Citation Benchmark 2026"',
      'slug: "/resources/blog/aeo-citation-benchmark"',
      "---",
      "",
      "# AEO Citation Benchmark 2026",
      "",
      "In our 2025 benchmark of 1,240 B2B SaaS domains, structured FAQ pages earned 38% more AI citations (https://t3-audit-content.fixture-brand.example.test/verified-stat).",
      "See our broken reference [broken link](https://t3-audit-content.fixture-brand.example.test/404-broken).",
      "Paywalled benchmark report: https://t3-audit-content.fixture-brand.example.test/403-paywall.",
      "Observed reduction in onboarding time was 65% across 90 teams in Q3 2025 (https://t3-audit-content.fixture-brand.example.test/mismatch-claim).",
      "A fabricated study claims 92% uplift in arxiv.org/abs/9999.99999 without reproducible data.",
      "Unsourced claim: 73% of B2B SaaS teams lose AI search visibility every quarter.",
    ].join("\n");

    // 1. CF executes full live-mocked HTTP URL verification across PASS / BROKEN / UNVERIFIABLE / MISMATCH
    const cfWsId = await harness.cf.createWorkspace("https://t3-audit-content.fixture-brand.example.test");
    const cfAuditCardRes = await harness.cf.request("POST", `/api/v1/workspaces/${cfWsId}/skills/audit-content/run`);
    const cfAuditCard = assertJsonStatus(cfAuditCardRes, 200, "cf skill audit-content");
    assert.equal(cfAuditCard.skill_slug, "audit-content");

    const cfAudit = await harness.cf.mcpCall("gtm.audit_content", {
      workspace_id: cfWsId,
      slug: "aeo-citation-benchmark",
      markdown: draftWithMixedClaims,
    });
    assert.equal(cfAudit.status, 200);
    assert.equal(cfAudit.error, null, `cf gtm.audit_content error: ${JSON.stringify(cfAudit.error)}`);
    const cfChecks = cfAudit.parsed?.url_checks ?? cfAudit.parsed?.urlChecks ?? cfAudit.parsed?.report?.urlChecks ?? [];
    const verdicts = cfChecks.map((c) => String(c.verdict ?? c.status ?? "").toUpperCase());
    assert.ok(verdicts.includes("PASS"), `Expected PASS for /verified-stat, got ${JSON.stringify(cfChecks)}`);
    assert.ok(verdicts.includes("BROKEN"), `Expected BROKEN for /404-broken, got ${JSON.stringify(cfChecks)}`);
    assert.ok(verdicts.includes("UNVERIFIABLE"), `Expected UNVERIFIABLE for /403-paywall, got ${JSON.stringify(cfChecks)}`);
    assert.ok(verdicts.includes("MISMATCH"), `Expected MISMATCH for /mismatch-claim, got ${JSON.stringify(cfChecks)}`);
    const cfSummary = cfAudit.parsed?.summary ?? cfAudit.parsed?.report?.summary ?? cfAudit.parsed;
    const cfFlags = cfSummary?.fabrication_flags ?? cfSummary?.fabricationFlags;
    assert.ok(cfFlags !== undefined && cfFlags !== null, `Missing fabrication_flags in CF audit summary: ${JSON.stringify(cfAudit.parsed)}`);
    assert.ok(Number(cfFlags) >= 1, "Expected fabrication flag for arXiv:9999.99999");

    // 2. Both Rust & CF block SSRF URLs embedded inside audit-content and detect unsourced/fabricated claims
    await harness.forEachRuntime(async (rt) => {
      const wsId = rt.name === "cf" ? cfWsId : await rt.createWorkspace();
      const rustCardRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/audit-content/run`);
      assertJsonStatus(rustCardRes, 200, `${rt.name} skill audit-content`);

      const ssrfDraft = "Internal metadata claim: http://169.254.169.254/latest/meta-data and arxiv.org/abs/9999.99999 and 73% of teams fail.";
      const auditRes = await rt.mcpCall("gtm.audit_content", {
        workspace_id: wsId,
        slug: "ssrf-and-fabrication",
        markdown: ssrfDraft,
      });
      assert.equal(auditRes.status, 200);
      assert.equal(auditRes.error, null, `${rt.name} gtm.audit_content should flag SSRF/fabrication without crashing`);
      const checks = auditRes.parsed?.url_checks ?? auditRes.parsed?.urlChecks ?? auditRes.parsed?.report?.urlChecks ?? [];
      const blockedCheck = checks.find((c) => String(c.url || "").includes("169.254.169.254"));
      assert.ok(blockedCheck, `${rt.name}: expected SSRF URL entry in url_checks`);
      assert.equal(
        Boolean(blockedCheck.ssrf_blocked ?? blockedCheck.ssrfBlocked),
        true,
        `${rt.name}: SSRF URL must have ssrf_blocked === true`
      );
      assert.equal(
        String(blockedCheck.verdict || "").toUpperCase(),
        "BROKEN",
        `${rt.name}: SSRF URL verdict must be BROKEN`
      );
      const summary = auditRes.parsed?.summary ?? auditRes.parsed?.report?.summary ?? auditRes.parsed;
      const fabFlags = summary?.fabrication_flags ?? summary?.fabricationFlags;
      assert.ok(
        fabFlags !== undefined && fabFlags !== null,
        `${rt.name}: missing fabrication_flags in audit summary`
      );
      assert.ok(
        Number(fabFlags) >= 1,
        `${rt.name}: expected fabrication flag for arXiv:9999.99999`
      );

      // Explicit SSRF URL target check on instant audit remains hard-blocked with 400
      const ssrfHttp = await rt.request("POST", "/api/audit/instant", {
        body: { url: "http://169.254.169.254/latest/meta-data" },
      });
      assertSsrfBlocked(ssrfHttp, `${rt.name} audit-content SSRF guard`);
    });
  });
});
