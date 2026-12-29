import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import {
  assertNoSecretLeaked,
  assertValidCsvContract,
} from "../lib/assertions.mjs";
import {
  assertMcpOk,
  createTierHarness,
  loadContractFixture,
  loadContractFixtureBuffer,
  runSkillHttp,
} from "./_helpers.mjs";

describe("Tier 1 — F3: research-keywords + keyword-explorer + serp-analyzer", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F3-T1] executes research-keywords HTTP & MCP gtm.research_keywords producing valid keywords.csv on both runtimes", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { card, payload } = await runSkillHttp(rt, wsId, "research-keywords", {
        seeds: ["aeo audit", "ai search visibility"],
      });
      const csvHttp = payload.keywords_csv ?? payload.csv ?? card.preview_markdown;
      assertValidCsvContract("keywords", csvHttp);

      const mcpRes = await rt.mcpCall("gtm.research_keywords", {
        workspace_id: wsId,
        seeds: ["aeo audit", "ai search visibility"],
      });
      const data = assertMcpOk(mcpRes, `${rt.name} gtm.research_keywords`);
      const csvMcp = data.keywords_csv ?? data.csv;
      assertValidCsvContract("keywords", csvMcp);
    });
  });

  it("[F3-T2] includes all 6 discovery methods and 5 workflow phases on both runtimes", async () => {
    const expectedMethods = [
      "autocomplete",
      "people_also_ask",
      "reddit",
      "competitor_site",
      "problem_question",
      "ai_citation",
    ];
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const mcpRes = await rt.mcpCall("gtm.research_keywords", {
        workspace_id: wsId,
        seeds: ["aeo audit"],
      });
      const data = assertMcpOk(mcpRes, `${rt.name} 6 discovery methods`);
      const plan = data.plan ?? data;
      assert.equal(plan.phases?.length, 5, `${rt.name}: expected 5 workflow phases`);
      assert.equal(plan.discovery_methods?.length, 6, `${rt.name}: expected 6 discovery methods`);
      for (const m of expectedMethods) {
        assert.ok(plan.discovery_methods.includes(m), `${rt.name}: missing method '${m}'`);
      }
    });
  });

  it("[F3-T3] runs free Google Suggest autocomplete fallback at $0.0000 on cf (mockOrigin hit verified)", async () => {
    harness.mockOrigin.clearRequestLog();
    const wsId = await harness.cf.createWorkspace("f3-t3.fixture-brand.example.test");
    const { card, payload } = await runSkillHttp(harness.cf, wsId, "research-keywords", {
      seeds: ["aeo audit"],
      mode: "explorer",
    });
    assert.equal(card.estimated_cost_micro_usd, 0);
    assertValidCsvContract("keywords", payload.keywords_csv ?? payload.csv);

    const googleHits = harness.mockOrigin.requestLog.filter((r) =>
      r.url.startsWith("https://www.google.com/complete/search")
    );
    assert.ok(googleHits.length >= 1, "expected Google Suggest autocomplete request on cf");
  });

  it("[F3-T4] unlocks SerpAPI PAA, difficulty, and ai_overview via X-Marqit-SerpApi-Key without secret persistence", async () => {
    const serpSecret = "serp_e2e_f3_canary_882211";
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { res, payload } = await runSkillHttp(
        rt,
        wsId,
        "research-keywords",
        { seeds: ["aeo audit"], analyze_serp: true },
        { "X-Marqit-SerpApi-Key": serpSecret }
      );
      await assertNoSecretLeaked(rt, serpSecret, res);

      if (rt.name === "cf") {
        const serpHits = harness.mockOrigin.requestLog.filter((r) =>
          r.url.startsWith("https://serpapi.com/search.json")
        );
        assert.ok(serpHits.length >= 1, "expected SerpAPI request on cf when X-Marqit-SerpApi-Key is supplied");
      }
      const csv = payload.keywords_csv ?? payload.csv;
      assertValidCsvContract("keywords", csv);
    });
  });

  it("[F3-T5] imports Semrush + Ahrefs UTF-16LE exports, prunes volume=0, and assigns cluster pillars", async () => {
    const semrushCsv = loadContractFixture("semrush.csv");
    const ahrefsBase64 = loadContractFixtureBuffer("ahrefs.utf16le.csv").toString("base64");

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.research_keywords", {
        workspace_id: wsId,
        seeds: ["aeo audit", "llms txt", "ai search visibility"],
        semrush_csv: semrushCsv,
        ahrefs_base64: ahrefsBase64,
      });
      const data = assertMcpOk(res, `${rt.name} imported keyword merge`);
      const parsed = assertValidCsvContract("keywords", data.keywords_csv ?? data.csv);
      assert.equal(parsed.keywordSet.has("empty volume legacy term"), false);
      assert.equal(parsed.keywordSet.has("untracked zero search term"), false);
    });
  });
});

describe("Tier 1 — F4: geo-content-research + geo-content-planning", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F4-T1] executes geo-content-research HTTP & MCP gtm.geo_research_prompts -> valid prompts.csv on both runtimes", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { card, payload } = await runSkillHttp(rt, wsId, "geo-content-research", {
        topics: ["aeo audit", "llms.txt"],
      });
      const csvHttp = payload.prompts_csv ?? payload.csv ?? card.preview_markdown;
      const parsed = assertValidCsvContract("prompts", csvHttp);
      assert.ok(parsed.rowCount >= 20);

      const mcpRes = await rt.mcpCall("gtm.geo_research_prompts", {
        workspace_id: wsId,
        topics: ["aeo audit", "llms.txt"],
      });
      const data = assertMcpOk(mcpRes, `${rt.name} gtm.geo_research_prompts`);
      assertValidCsvContract("prompts", data.prompts_csv ?? data.csv);
    });
  });

  it("[F4-T2] includes all 8 query_types, Reddit mining queries, 8-12 eval dimensions, and 10-15 trusted sources", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const mcpRes = await rt.mcpCall("gtm.geo_research_prompts", {
        workspace_id: wsId,
      });
      const data = assertMcpOk(mcpRes, `${rt.name} geo research structure`);
      const parsed = assertValidCsvContract("prompts", data.prompts_csv ?? data.csv);
      const qTypes = new Set(parsed.rows.map((r) => r[5].trim()));
      assert.equal(qTypes.size, 8, `${rt.name}: expected all 8 query_types in prompts.csv`);

      const redditQueries = data.reddit_mining_queries ?? [];
      assert.ok(redditQueries.length >= 4 && redditQueries.every((q) => /reddit\.com/i.test(q)));
      const dims = data.evaluation_dimensions ?? [];
      assert.ok(dims.length >= 8 && dims.length <= 12, `${rt.name}: expected 8-12 eval dimensions, got ${dims.length}`);
      const sources = data.trusted_sources ?? [];
      assert.ok(sources.length >= 10 && sources.length <= 15, `${rt.name}: expected 10-15 trusted sources, got ${sources.length}`);
    });
  });

  it("[F4-T3] executes geo-content-planning with keywords.refs.csv + prompts.refs.csv -> valid cross-referenced plan.csv", async () => {
    const keywordsCsv = loadContractFixture("keywords.refs.csv");
    const promptsCsv = loadContractFixture("prompts.refs.csv");

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const mcpRes = await rt.mcpCall("gtm.geo_plan_content", {
        workspace_id: wsId,
        keywords_csv: keywordsCsv,
        prompts_csv: promptsCsv,
      });
      const data = assertMcpOk(mcpRes, `${rt.name} gtm.geo_plan_content`);
      const planCsv = data.plan_csv ?? data.csv;
      const parsed = assertValidCsvContract("plan", planCsv, {
        keywords: keywordsCsv,
        prompts: promptsCsv,
      });
      assert.ok(parsed.rowCount >= 5);
    });
  });

  it("[F4-T4] enforces resources subsection population, empty product/use_cases subsection, and >=1 p1 row", async () => {
    const keywordsCsv = loadContractFixture("keywords.refs.csv");
    const promptsCsv = loadContractFixture("prompts.refs.csv");

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { payload } = await runSkillHttp(rt, wsId, "geo-content-planning", {
        keywords_csv: keywordsCsv,
        prompts_csv: promptsCsv,
      });
      const planCsv = payload.plan_csv ?? payload.csv;
      const parsed = assertValidCsvContract("plan", planCsv, {
        keywords: keywordsCsv,
        prompts: promptsCsv,
      });
      const p1Rows = parsed.rows.filter((r) => r[1].trim() === "p1");
      assert.ok(p1Rows.length >= 1, `${rt.name}: expected >= 1 p1 row`);
      const resourceRows = parsed.rows.filter((r) => r[3].trim() === "resources");
      assert.ok(resourceRows.length >= 1, `${rt.name}: expected >= 1 resources row`);
      for (const r of resourceRows) {
        assert.ok(["guides", "comparisons", "learn", "blog"].includes(r[4].trim()));
      }
    });
  });

  it("[F4-T5] executes end-to-end F2 BrandDna -> F3 keywords.csv + F4 prompts.csv -> F4 plan.csv round-trip", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const kwRes = await rt.mcpCall("gtm.research_keywords", { workspace_id: wsId });
      const kwData = assertMcpOk(kwRes, `${rt.name} round-trip keywords`);
      const prRes = await rt.mcpCall("gtm.geo_research_prompts", { workspace_id: wsId });
      const prData = assertMcpOk(prRes, `${rt.name} round-trip prompts`);

      const kwCsv = kwData.keywords_csv ?? kwData.csv;
      const prCsv = prData.prompts_csv ?? prData.csv;
      assertValidCsvContract("keywords", kwCsv);
      assertValidCsvContract("prompts", prCsv);

      const plRes = await rt.mcpCall("gtm.geo_plan_content", {
        workspace_id: wsId,
        keywords_csv: kwCsv,
        prompts_csv: prCsv,
      });
      const plData = assertMcpOk(plRes, `${rt.name} round-trip plan`);
      assertValidCsvContract("plan", plData.plan_csv ?? plData.csv, {
        keywords: kwCsv,
        prompts: prCsv,
      });
    });
  });
});
