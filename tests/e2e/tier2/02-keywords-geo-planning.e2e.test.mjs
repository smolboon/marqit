import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import {
  assertJsonStatus,
  assertNoSecretLeaked,
  assertSsrfBlocked,
  assertValidCsvContract,
} from "../lib/assertions.mjs";
import {
  assertActionCard,
  assertMcpError,
  assertMcpOk,
  createTierHarness,
  loadContractFixture,
  runSkillHttp,
} from "../tier1/_helpers.mjs";

describe("Tier 2 — F3: Keyword & SERP Boundaries, BYOK & SSRF", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness({
      mockOriginOptions: {
        extraRoutes: {
          "serpapi.com/search.json": (urlObj) => {
            const apiKey = urlObj.searchParams.get("api_key") || "";
            if (!apiKey || apiKey.startsWith("invalid_")) {
              return {
                status: 401,
                headers: { "Content-Type": "application/json; charset=utf-8" },
                body: JSON.stringify({ error: "Invalid API key." }),
              };
            }
            return {
              status: 200,
              headers: { "Content-Type": "application/json; charset=utf-8" },
              body: JSON.stringify({
                search_metadata: { status: "Success" },
                organic_results: [],
                related_questions: [],
                related_searches: [],
              }),
            };
          },
        },
      },
    });
  });

  after(async () => {
    await harness?.close();
  });

  it("[F3-B1] degrades gracefully to $0.0000 keyless Google Suggest / deterministic fallback when SerpAPI key is absent", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { card, payload } = await runSkillHttp(rt, wsId, "research-keywords", {
        seeds: ["aeo audit"],
        analyze_serp: true,
      });
      assert.equal(card.estimated_cost_micro_usd, 0);
      assertValidCsvContract("keywords", payload.keywords_csv ?? payload.csv);
    });
  });

  it("[F3-B2] handles 401 invalid SerpAPI key cleanly without 500 or echoing the provided key", async () => {
    const invalidKey = "invalid_serp_canary_998877";
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/research-keywords/run`, {
        headers: { "X-Marqit-SerpApi-Key": invalidKey },
        body: { seeds: ["aeo audit"], analyze_serp: true },
      });
      assert.ok(
        res.status === 200 || res.status === 401 || res.status === 400,
        `${rt.name}: expected 200/400/401, got ${res.status}`
      );
      if (res.status === 200) {
        const card = assertJsonStatus(res, 200, `${rt.name} F3-B2 200 fallback`);
        assertActionCard(card, "research-keywords", `${rt.name} F3-B2 ActionCard`);
        const payload = card.preview_payload ?? {};
        assertValidCsvContract("keywords", payload.keywords_csv ?? payload.csv);
      } else {
        const errBody = assertJsonStatus(res, [400, 401], `${rt.name} F3-B2 error JSON`);
        assert.match(
          String(errBody.error || ""),
          /serp|api.?key|unauthorized|invalid.*key/i,
          `${rt.name}: expected SerpAPI/API key error, got ${JSON.stringify(errBody)}`
        );
      }
      await assertNoSecretLeaked(rt, invalidKey, res);
    });
  });

  it("[F3-B3] prunes volume=0 rows and keeps >3-word blog topics separate from <=3-word keywords.csv", async () => {
    const semrushCsv = loadContractFixture("semrush.csv");
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const mcp = assertMcpOk(
        await rt.mcpCall("gtm.research_keywords", {
          workspace_id: wsId,
          seeds: ["aeo audit"],
          semrush_csv: semrushCsv,
        }),
        `${rt.name} prune volume=0 and >3w`
      );
      const parsed = assertValidCsvContract("keywords", mcp.keywords_csv ?? mcp.csv);
      assert.equal(parsed.keywordSet.has("empty volume legacy term"), false);
      assert.ok(Array.isArray(mcp.plan?.blog_topics) && mcp.plan.blog_topics.length >= 1);
      for (const kw of parsed.keywordSet) {
        assert.ok(kw.split(/\s+/).length <= 3, `${rt.name}: '${kw}' exceeds 3 words`);
      }
    });
  });

  it("[F3-B4] rejects cluster with zero is_pillar=true rows and duplicate case-variant keywords", async () => {
    const valid = loadContractFixture("keywords.valid.csv");
    const noPillar = valid.replace(/,true,/g, ",false,");
    const dupCase = `${valid.trim()}\nAEO Audit,500,20,commercial,target,aeo_audit,false,false,manual,dup`;

    await harness.forEachRuntime(async (rt) => {
      const r1 = assertMcpOk(
        await rt.mcpCall("gtm.validate_csv_contracts", { kind: "keywords", csv: noPillar }),
        `${rt.name} no-pillar cluster`
      );
      assert.equal(r1.valid, false);

      const r2 = assertMcpOk(
        await rt.mcpCall("gtm.validate_csv_contracts", { kind: "keywords", csv: dupCase }),
        `${rt.name} case-variant duplicate`
      );
      assert.equal(r2.valid, false);
    });
  });

  it("[F3-B5] blocks SSRF manipulation on keyword explorer / suggest endpoint overrides", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/research-keywords/run`, {
        body: {
          seeds: ["aeo audit"],
          google_suggest_base: "http://169.254.169.254/latest/meta-data",
        },
      });
      assertSsrfBlocked(res, `${rt.name} google_suggest_base SSRF`);
    });
  });
});

describe("Tier 2 — F4: GEO Research & Planning Corner Cases", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F4-B1] fails cross-ref validation when plan references keyword or prompt missing from CSVs", async () => {
    const kwRefs = loadContractFixture("keywords.refs.csv");
    const prRefs = loadContractFixture("prompts.refs.csv");
    const plValid = loadContractFixture("plan.valid.csv");
    const brokenPlan = plValid.replace("aeo audit|schema markup audit", "missing phantom keyword");

    await harness.forEachRuntime(async (rt) => {
      const res = await rt.mcpCall("gtm.validate_csv_contracts", {
        kind: "plan",
        csv: brokenPlan,
        keywords_csv: kwRefs,
        prompts_csv: prRefs,
      });
      const data = assertMcpOk(res, `${rt.name} broken plan cross-ref`);
      assert.equal(data.valid, false);
      assert.ok(data.errors.length >= 1);

      const wsId = await rt.createWorkspace();
      const planRun = await rt.mcpCall("gtm.geo_plan_content", {
        workspace_id: wsId,
        keywords_csv: "keyword,volume\nbad,1",
        prompts_csv: prRefs,
      });
      assertMcpError(planRun, /invalid|header|contract|failed/i, `${rt.name} geo_plan_content rejects invalid keywords`);
    });
  });

  it("[F4-B2] rejects vague brand_mention_mechanism ('builds awareness', 'Builds Awareness', empty)", async () => {
    const validPr = loadContractFixture("prompts.valid.csv");
    for (const badMech of ["builds awareness", "Builds Awareness", ""]) {
      const badCsv = validPr.replace("Named in top-3 shortlist alongside Ahrefs", badMech);
      await harness.forEachRuntime(async (rt) => {
        const res = assertMcpOk(
          await rt.mcpCall("gtm.validate_csv_contracts", { kind: "prompts", csv: badCsv }),
          `${rt.name} vague mechanism '${badMech}'`
        );
        assert.equal(res.valid, false);
      });
    }
  });

  it("[F4-B3] rejects section=resources without subsection OR section=product with subsection=guides", async () => {
    const validPl = loadContractFixture("plan.valid.csv");
    const missingSub = validPl.replace(",resources,guides,", ",resources,,");
    const extraSub = validPl.replace(",product,,", ",product,guides,");

    await harness.forEachRuntime(async (rt) => {
      for (const badPl of [missingSub, extraSub]) {
        const res = assertMcpOk(
          await rt.mcpCall("gtm.validate_csv_contracts", { kind: "plan", csv: badPl }),
          `${rt.name} section/subsection contract`
        );
        assert.equal(res.valid, false);
      }
    });
  });

  it("[F4-B4] rejects <20 prompts, <5 plan rows, or 0 p1 priority rows", async () => {
    const prLines = loadContractFixture("prompts.valid.csv").trim().split(/\r?\n/);
    const tooFewPrompts = prLines.slice(0, 15).join("\n");

    const plLines = loadContractFixture("plan.valid.csv").trim().split(/\r?\n/);
    const tooFewPlan = plLines.slice(0, 4).join("\n");
    const noP1Plan = plLines.join("\n").replace(/,p1,/g, ",p2,");

    await harness.forEachRuntime(async (rt) => {
      const rPr = assertMcpOk(
        await rt.mcpCall("gtm.validate_csv_contracts", { kind: "prompts", csv: tooFewPrompts }),
        `${rt.name} <20 prompts`
      );
      assert.equal(rPr.valid, false);

      const rPlCount = assertMcpOk(
        await rt.mcpCall("gtm.validate_csv_contracts", { kind: "plan", csv: tooFewPlan }),
        `${rt.name} <5 plan rows`
      );
      assert.equal(rPlCount.valid, false);

      const rPlP1 = assertMcpOk(
        await rt.mcpCall("gtm.validate_csv_contracts", { kind: "plan", csv: noP1Plan }),
        `${rt.name} 0 p1 rows`
      );
      assert.equal(rPlP1.valid, false);
    });
  });

  it("[F4-B5] rejects duplicate prompts differing by casing/'?' and unknown target_engines ('perplexity_pro')", async () => {
    const validPr = loadContractFixture("prompts.valid.csv");
    const badEngine = validPr.replace("chatgpt|perplexity|claude", "perplexity_pro");
    const lines = validPr.trim().split(/\r?\n/);
    const firstCols = lines[1].split(",");
    firstCols[0] = firstCols[0].toLowerCase().replace(/\?+$/, "");
    const dupCasePrompt = [...lines, firstCols.join(",")].join("\n");

    await harness.forEachRuntime(async (rt) => {
      const r1 = assertMcpOk(
        await rt.mcpCall("gtm.validate_csv_contracts", { kind: "prompts", csv: badEngine }),
        `${rt.name} unknown engine`
      );
      assert.equal(r1.valid, false);

      const r2 = assertMcpOk(
        await rt.mcpCall("gtm.validate_csv_contracts", { kind: "prompts", csv: dupCasePrompt }),
        `${rt.name} case-variant duplicate prompt`
      );
      assert.equal(r2.valid, false);
    });
  });
});
