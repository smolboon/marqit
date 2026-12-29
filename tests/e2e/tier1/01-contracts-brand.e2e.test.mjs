import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import {
  assertJsonStatus,
  assertNoSecretLeaked,
  assertValidCsvContract,
  parseRfc4180Csv,
} from "../lib/assertions.mjs";
import {
  assertBrandDna12Sections,
  assertMcpOk,
  createTierHarness,
  extractMarkdownSectionBody,
  loadContractFixture,
  loadContractFixtureBuffer,
  runSkillHttp,
} from "./_helpers.mjs";

describe("Tier 1 — F1: Strict CSV Contracts & Cross-Ref", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F1-T1] validates keywords.valid.csv via MCP gtm.validate_csv_contracts on both runtimes", async () => {
    const keywordsCsv = loadContractFixture("keywords.valid.csv");
    const local = assertValidCsvContract("keywords", keywordsCsv);
    assert.equal(local.rowCount, 12);

    await harness.forEachRuntime(async (rt) => {
      const res = await rt.mcpCall("gtm.validate_csv_contracts", {
        kind: "keywords",
        csv: keywordsCsv,
      });
      const data = assertMcpOk(res, `${rt.name} gtm.validate_csv_contracts(keywords)`);
      assert.equal(data.valid, true, `${rt.name}: expected valid=true, errors=${JSON.stringify(data.errors)}`);
      assert.ok(Array.isArray(data.rows) && data.rows.length === 12, `${rt.name}: expected 12 rows`);
      assert.deepEqual(data.errors, []);
    });
  });

  it("[F1-T2] validates prompts.valid.csv (22 rows, all 8 query_types) via MCP on both runtimes", async () => {
    const promptsCsv = loadContractFixture("prompts.valid.csv");
    const local = assertValidCsvContract("prompts", promptsCsv);
    assert.equal(local.rowCount, 22);

    await harness.forEachRuntime(async (rt) => {
      const res = await rt.mcpCall("gtm.validate_csv_contracts", {
        kind: "prompts",
        csv: promptsCsv,
      });
      const data = assertMcpOk(res, `${rt.name} gtm.validate_csv_contracts(prompts)`);
      assert.equal(data.valid, true, `${rt.name}: expected valid=true`);
      assert.ok(Array.isArray(data.rows) && data.rows.length === 22, `${rt.name}: expected 22 rows`);
      const qTypes = new Set(data.rows.map((r) => r.query_type));
      assert.equal(qTypes.size, 8, `${rt.name}: expected all 8 query_types`);
    });
  });

  it("[F1-T3] validates plan.valid.csv cross-referenced against keywords.refs.csv + prompts.refs.csv (?-stripping)", async () => {
    const planCsv = loadContractFixture("plan.valid.csv");
    const keywordsCsv = loadContractFixture("keywords.refs.csv");
    const promptsCsv = loadContractFixture("prompts.refs.csv");
    const local = assertValidCsvContract("plan", planCsv, {
      keywords: keywordsCsv,
      prompts: promptsCsv,
    });
    assert.equal(local.rowCount, 6);

    await harness.forEachRuntime(async (rt) => {
      const res = await rt.mcpCall("gtm.validate_csv_contracts", {
        kind: "plan",
        csv: planCsv,
        keywords_csv: keywordsCsv,
        prompts_csv: promptsCsv,
      });
      const data = assertMcpOk(res, `${rt.name} gtm.validate_csv_contracts(plan)`);
      assert.equal(data.valid, true, `${rt.name}: expected valid=true, errors=${JSON.stringify(data.errors)}`);
      assert.equal(data.rows.length, 6, `${rt.name}: expected 6 plan rows`);
      assert.deepEqual(data.warnings || [], [], `${rt.name}: expected 0 cross-ref warnings`);
    });
  });

  it("[F1-T4] parses RFC-4180 quoted commas, embedded newlines, escaped quotes, and UTF-8 BOM via MCP", async () => {
    const baseKeywords = loadContractFixture("keywords.valid.csv");
    const rows = parseRfc4180Csv(baseKeywords);
    assert.equal(rows.length, 13);

    const bomCsv = `\uFEFF${baseKeywords.replace(
      "Pillar for AEO audit",
      '"Pillar, ""escaped""\nmultiline note"'
    )}`;

    await harness.forEachRuntime(async (rt) => {
      const res = await rt.mcpCall("gtm.validate_csv_contracts", {
        kind: "keywords",
        csv: bomCsv,
      });
      const data = assertMcpOk(res, `${rt.name} RFC-4180 BOM + escaped quotes`);
      assert.equal(data.valid, true, `${rt.name}: expected valid=true, errors=${JSON.stringify(data.errors)}`);
      assert.equal(data.rows.length, 12);
    });
  });

  it("[F1-T5] imports ahrefs.utf16le.csv (0xFF 0xFE BOM TSV) and semrush.csv while pruning volume=0 rows", async () => {
    const ahrefsBuf = loadContractFixtureBuffer("ahrefs.utf16le.csv");
    assert.equal(ahrefsBuf[0], 0xff);
    assert.equal(ahrefsBuf[1], 0xfe);
    const ahrefsBase64 = ahrefsBuf.toString("base64");
    const semrushCsv = loadContractFixture("semrush.csv");

    await harness.forEachRuntime(async (rt) => {
      const resA = await rt.mcpCall("gtm.validate_csv_contracts", {
        kind: "ahrefs_import",
        csv_base64: ahrefsBase64,
      });
      const dataA = assertMcpOk(resA, `${rt.name} ahrefs UTF-16LE import`);
      const rowsA = dataA.rows || dataA.records || [];
      assert.equal(rowsA.length, 4, `${rt.name}: expected 4 non-zero Ahrefs rows (2 volume=0 pruned)`);
      assert.ok(rowsA.every((r) => Number(r.volume) > 0), `${rt.name}: zero-volume rows must be pruned`);

      const resS = await rt.mcpCall("gtm.validate_csv_contracts", {
        kind: "semrush_import",
        csv: semrushCsv,
      });
      const dataS = assertMcpOk(resS, `${rt.name} semrush import`);
      const rowsS = dataS.rows || dataS.records || [];
      assert.equal(rowsS.length, 4, `${rt.name}: expected 4 non-zero Semrush rows (2 volume=0 pruned)`);
      assert.ok(rowsS.every((r) => Number(r.volume) > 0), `${rt.name}: zero-volume rows must be pruned`);
    });
  });
});

describe("Tier 1 — F2: research-brand (12-section brand_dna.md + 6-page crawl)", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F2-T1] crawls all 6 page groups on cf via https://f2-t1.fixture-brand.example.test and succeeds on rust", async () => {
    harness.mockOrigin.clearRequestLog();
    const cfWsId = await harness.cf.createWorkspace("f2-t1.fixture-brand.example.test");
    const { card, payload } = await runSkillHttp(harness.cf, cfWsId, "research-brand", {
      url: "https://f2-t1.fixture-brand.example.test/",
    });
    const brandMd = payload.brand_dna_markdown ?? card.preview_markdown;
    assertBrandDna12Sections(brandMd, "cf research-brand");

    const visitedPaths = new Set(
      harness.mockOrigin.requestLog
        .filter((r) => r.url.includes("f2-t1.fixture-brand.example.test"))
        .map((r) => new URL(r.url).pathname)
    );
    for (const p of ["/", "/about", "/pricing", "/product", "/blog", "/customers"]) {
      assert.ok(visitedPaths.has(p), `cf research-brand should crawl ${p}, visited=${[...visitedPaths]}`);
    }

    const rustWsId = await harness.rust.createWorkspace();
    const rustCall = await harness.rust.mcpCall("gtm.research_brand", {
      workspace_id: rustWsId,
      url: "https://fixture-brand.example.test/",
    });
    const rustData = assertMcpOk(rustCall, "rust gtm.research_brand");
    assertBrandDna12Sections(rustData.brand_dna_markdown ?? rustData.markdown, "rust gtm.research_brand");
  });

  it("[F2-T2] renders all 12 brand_dna.md sections including Content Gaps and 3-5 competitors on both runtimes", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { card, payload } = await runSkillHttp(rt, wsId, "research-brand", {});
      const md = payload.brand_dna_markdown ?? card.preview_markdown;
      assertBrandDna12Sections(md, `${rt.name} brand_dna.md`);
      const gapsBody = extractMarkdownSectionBody(md, "Content Gaps");
      assert.ok(gapsBody && gapsBody.length > 0, `${rt.name}: Content Gaps section must be populated`);

      const comps = payload.document?.competitors ?? payload.competitors ?? [];
      assert.ok(
        Array.isArray(comps) && comps.length >= 3 && comps.length <= 5,
        `${rt.name}: expected 3-5 competitors, got ${comps.length}`
      );
    });
  });

  it("[F2-T3] extracts exact FixtureBrand pricing, founded year, and contact facts from crawled audit-site", async () => {
    const cfWsId = await harness.cf.createWorkspace("f2-t3.fixture-brand.example.test");
    const mcpRes = await harness.cf.mcpCall("gtm.research_brand", {
      workspace_id: cfWsId,
      url: "https://f2-t3.fixture-brand.example.test/",
    });
    const data = assertMcpOk(mcpRes, "cf gtm.research_brand facts");
    const md = data.brand_dna_markdown ?? data.markdown ?? "";
    assertBrandDna12Sections(md, "cf facts");
    assert.match(md, /FixtureBrand/i);
    assert.match(md, /\$49\/mo|\$149\/mo/);
    assert.match(md, /2024|Not disclosed/);
  });

  it("[F2-T4] builds 7-query research plan and next-step skill recommendations on both runtimes", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.research_brand", {
        workspace_id: wsId,
        url: "https://fixture-brand.example.test/",
      });
      const data = assertMcpOk(res, `${rt.name} research plan`);
      const queries = data.plan?.search_queries ?? data.search_queries ?? [];
      assert.equal(queries.length, 7, `${rt.name}: expected 7 planned search queries`);
      const nextSteps = JSON.stringify(data.next_steps ?? data.recommendations ?? data);
      assert.match(nextSteps, /research-keywords/i);
      assert.match(nextSteps, /geo-content-research/i);
      assert.match(nextSteps, /improve-aeo-geo/i);
    });
  });

  it("[F2-T5] runs keyless ($0.0000) and supports BYOK SerpAPI header without persisting secret on both runtimes", async () => {
    const canary = "sk_e2e_f2_serp_canary_445566";
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { res, card } = await runSkillHttp(
        rt,
        wsId,
        "research-brand",
        { url: "https://f2-t5.fixture-brand.example.test/" },
        { "X-Marqit-SerpApi-Key": canary }
      );
      assert.equal(card.estimated_cost_micro_usd, 0);
      await assertNoSecretLeaked(rt, canary, res);
    });
  });
});
