import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import {
  assertJsonStatus,
  assertNoSecretLeaked,
  assertValidCsvContract,
} from "../lib/assertions.mjs";
import { createDualRuntimeHarness } from "../lib/harness.mjs";

describe("Tier 4 Scenario 4: BYOK-Enriched Research vs Keyless $0.0000 Fallback & Zero Secret Persistence", () => {
  let harness;

  before(async () => {
    harness = await createDualRuntimeHarness();
  });

  after(async () => {
    if (harness) {
      await harness.close();
    }
  });

  it("runs keyless $0.0000 fallback first, enriches via per-request BYOK headers, and leaks zero secrets across SQLite, KV, /export/json & /export/aeo-kit", async () => {
    const serpSecret = "sk_t4_serpapi_canary_881122";
    const llmSecret = "sk_t4_byok_llm_canary_334455";
    const ghSecret = "ghp_t4_github_canary_667788";
    const emailSecret = "re_t4_resend_canary_990011";

    await harness.forEachRuntime(async (rt) => {
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t4-byok.fixture-brand.example.test")
          : await rt.createWorkspace();

      // 1. Keyless execution: $0.0000 cost receipt, PartialTechnicalOnly, Google Suggest fallback
      const ovKeyless = assertJsonStatus(
        await rt.request("GET", `/api/v1/workspaces/${wsId}/overview`),
        200,
        `${rt.name} keyless overview`
      );
      if (ovKeyless.thermal_receipt) {
        assert.equal(Number(ovKeyless.thermal_receipt.total_micro_usd ?? 0), 0);
        assert.equal(Number(ovKeyless.thermal_receipt.markup_micro_usd ?? 0), 0);
      }

      const keylessSkill = assertJsonStatus(
        await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/research-keywords/run`),
        200,
        `${rt.name} keyless skill research-keywords`
      );
      assert.equal(Number(keylessSkill.estimated_cost_micro_usd ?? 0), 0);

      const keylessKw = await rt.mcpCall("gtm.research_keywords", {
        workspace_id: wsId,
        url: "https://t4-byok.fixture-brand.example.test",
        seeds: ["aeo audit", "llms txt"],
      });
      assert.equal(keylessKw.status, 200);
      assert.equal(keylessKw.error, null);
      assertValidCsvContract("keywords", keylessKw.parsed?.keywords_csv ?? keylessKw.parsed?.csv ?? "");

      const keylessAeo = await rt.mcpCall("gtm.audit_website_aeo_16", {
        workspace_id: wsId,
        url: "https://t4-byok.fixture-brand.example.test/",
        domain: "t4-byok.fixture-brand.example.test",
        base_url: "https://t4-byok.fixture-brand.example.test",
        pages: [{ url: "https://t4-byok.fixture-brand.example.test/", status_code: 200, html: "<html><head><title>FixtureBrand</title></head><body><h1>FixtureBrand</h1><p>Deterministic AEO audit engine.</p></body></html>" }],
      });
      assert.equal(keylessAeo.status, 200);
      assert.equal(keylessAeo.error, null);
      assert.equal(String(keylessAeo.parsed?.score_state || "").toUpperCase(), "PARTIAL_TECHNICAL_ONLY");

      // 2. Re-run with per-request BYOK headers (SerpAPI, LLM, GitHub, Email dry/mocked)
      const byokKw = await rt.mcpCall(
        "gtm.research_keywords",
        {
          workspace_id: wsId,
          url: "https://t4-byok.fixture-brand.example.test",
          seeds: ["aeo audit", "llms txt"],
        },
        { "X-Marqit-SerpApi-Key": serpSecret }
      );
      assert.equal(byokKw.status, 200);
      assert.equal(byokKw.error, null);
      assertValidCsvContract("keywords", byokKw.parsed?.keywords_csv ?? byokKw.parsed?.csv ?? "");

      const byokSkill = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/research-brand/run`, {
        headers: {
          "X-Marqit-Byok-Provider": "anthropic",
          "X-Marqit-Byok-Key": llmSecret,
          "X-Marqit-Byok-Model": "claude-3-5-sonnet",
        },
      });
      assertJsonStatus(byokSkill, 200, `${rt.name} BYOK LLM skill run`);

      const ghRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/connectors/github/open-pr`, {
        headers: { "X-Marqit-Github-Token": ghSecret },
        body: { owner: "fixture-brand", repo: "site", base_branch: "main", dry_run: rt.name === "rust" },
      });
      assertJsonStatus(ghRes, 200, `${rt.name} github/open-pr with BYOK token`);

      const emailRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/connectors/email/send`, {
        headers: { "X-Marqit-Email-Key": emailSecret },
        body: {
          provider: "resend",
          from: "team@fixture-brand.example.test",
          to: "prospect@example.test",
          subject: "AEO technical summary",
          text: "Your site passed 14/14 AI crawler checks. Reply if you want the full PDF.",
          dry_run: rt.name === "rust",
        },
      });
      assertJsonStatus(emailRes, 200, `${rt.name} connectors/email/send with BYOK token`);

      // 3. Verify zero persistence of ALL 4 canary secrets across SQLite/WAL/SHM, KV, /export/json & /export/aeo-kit
      for (const secret of [serpSecret, llmSecret, ghSecret, emailSecret]) {
        await assertNoSecretLeaked(rt, secret);
      }
      assert.equal(JSON.stringify(byokKw.json).includes(serpSecret), false, `${rt.name}: serpSecret leaked in MCP response`);
      assert.equal(byokSkill.text.includes(llmSecret), false, `${rt.name}: llmSecret leaked in skill response`);
      assert.equal(ghRes.text.includes(ghSecret), false, `${rt.name}: ghSecret leaked in github response`);
      assert.equal(emailRes.text.includes(emailSecret), false, `${rt.name}: emailSecret leaked in email response`);
    });

    // Confirm CF hit mocked Google Suggest keyless AND mocked SerpAPI when header present
    assert.ok(
      harness.mockOrigin.requestLog.some((r) => r.url.includes("www.google.com/complete/search")),
      "Expected keyless Google Suggest call"
    );
    assert.ok(
      harness.mockOrigin.requestLog.some((r) => r.url.includes("serpapi.com/search.json")),
      "Expected BYOK SerpAPI call"
    );
    assert.ok(
      harness.mockOrigin.requestLog.some((r) => r.url.includes("api.github.com")),
      "Expected mocked GitHub PR call on CF"
    );
  });
});
