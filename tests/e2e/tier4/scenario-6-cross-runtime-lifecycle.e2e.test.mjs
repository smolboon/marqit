import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { assertJsonStatus } from "../lib/assertions.mjs";
import { createDualRuntimeHarness } from "../lib/harness.mjs";

function normalizeLifecycleSnapshot(ov, exportJson, aeoKit, mcpRobots) {
  return {
    brandName: ov.brand_dna?.brand_name || "",
    category: ov.brand_dna?.category || "",
    bannedTerms: [...(ov.brand_dna?.banned_terms || [])].sort(),
    receiptCount: (ov.receipts || []).length,
    dncCount: (ov.dnc || []).length,
    exportFormat: exportJson.export_format,
    aeoKitKeys: Object.keys(aeoKit.files || {}).sort(),
    mcpRobotsValid: Boolean(mcpRobots),
  };
}

describe("Tier 4 Scenario 6: Cross-Runtime Dual-Parity End-to-End Workspace Lifecycle", () => {
  let harness;

  before(async () => {
    harness = await createDualRuntimeHarness();
  });

  after(async () => {
    if (harness) {
      await harness.close();
    }
  });

  it("executes identical workspace lifecycle on rust and cf and asserts normalized structural & semantic parity", async () => {
    const snapshots = {};

    await harness.forEachRuntime(async (rt) => {
      // 1. Workspace creation
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t4-lifecycle.fixture-brand.example.test")
          : await rt.createWorkspace();

      // 2. Patch Brand DNA
      const patchedBrand = assertJsonStatus(
        await rt.request("PATCH", `/api/v1/workspaces/${wsId}/brand-dna`, {
          body: {
            brand_name: "FixtureBrand Parity",
            category: "B2B SaaS AEO",
            one_liner: "Deterministic AEO auditing across dual runtimes.",
            banned_terms: ["leverage", "synergy"],
          },
        }),
        200,
        `${rt.name} PATCH /brand-dna`
      );
      assert.equal(patchedBrand.brand_name, "FixtureBrand Parity");

      // 3. Policy update (clamped grace_buffer_secs & max_budget_shift_pct)
      const policy = assertJsonStatus(
        await rt.request("PUT", `/api/v1/workspaces/${wsId}/policy`, {
          body: { grace_buffer_secs: 60, max_budget_shift_pct: 15 },
        }),
        200,
        `${rt.name} PUT /policy`
      );
      assert.equal(policy.grace_buffer_secs, 60);
      assert.equal(policy.max_budget_shift_pct, 15);

      // 4. Run skills across existing + canonical catalog
      const cardA = assertJsonStatus(
        await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/aeo-crawler-ssr-audit/run`),
        200,
        `${rt.name} run aeo-crawler-ssr-audit`
      );
      const cardB = assertJsonStatus(
        await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/improve-aeo-geo/run`),
        200,
        `${rt.name} run improve-aeo-geo`
      );
      assert.equal(cardA.dispatch_mode, "code_pr_draft");
      assert.equal(cardB.dispatch_mode, "code_pr_draft");

      // 5. Blueprint status toggle
      const ovBefore = assertJsonStatus(
        await rt.request("GET", `/api/v1/workspaces/${wsId}/overview`),
        200,
        `${rt.name} overview before blueprint`
      );
      const firstBpSlug = ovBefore.blueprints?.[0]?.slug || "welcome_activation";
      const bpRes = assertJsonStatus(
        await rt.request("POST", `/api/v1/workspaces/${wsId}/blueprints/${firstBpSlug}/status`, {
          body: { status: "armed" },
        }),
        200,
        `${rt.name} arm blueprint`
      );
      assert.equal(bpRes.status, "armed");

      // 6. ActionCard triage -> approve -> finalize + receipt chain
      const appRes = assertJsonStatus(
        await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/${cardB.id}/decision`, {
          body: { action: "approve", actor: "lifecycle_e2e" },
        }),
        200,
        `${rt.name} approve cardB`
      );
      assert.equal(appRes.card.state, "approved_grace_buffer");
      assert.ok(appRes.receipt?.receipt_hash);

      const finRes = assertJsonStatus(
        await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/${cardB.id}/decision`, {
          body: { action: "finalize", actor: "lifecycle_e2e" },
        }),
        200,
        `${rt.name} finalize cardB`
      );
      assert.ok(
        ["published", "executed"].includes(finRes.card.state),
        `${rt.name}: expected published/executed after finalize, got ${finRes.card.state}`
      );

      // 7. DNC add
      assertJsonStatus(
        await rt.request("POST", `/api/v1/workspaces/${wsId}/dnc`, {
          body: { email: "lifecycle-dnc@example.test", channel: "email" },
        }),
        200,
        `${rt.name} add DNC`
      );

      // 8. Export JSON + AEO Kit + Overview + MCP check
      const ovAfter = assertJsonStatus(
        await rt.request("GET", `/api/v1/workspaces/${wsId}/overview`),
        200,
        `${rt.name} overview after lifecycle`
      );
      const exportJson = assertJsonStatus(
        await rt.request("GET", `/api/v1/workspaces/${wsId}/export/json`),
        200,
        `${rt.name} export/json`
      );
      const aeoKit = assertJsonStatus(
        await rt.request("GET", `/api/v1/workspaces/${wsId}/export/aeo-kit`),
        200,
        `${rt.name} export/aeo-kit`
      );
      const mcpRobots = await rt.mcpCall("aeo.validate_robots_and_schema", {
        robots_txt: aeoKit.files?.["robots.txt"] || "User-agent: *\nAllow: /\n",
        json_ld: aeoKit.files?.["schema.jsonld"] || '{"@context":"https://schema.org","@type":"Organization","name":"FixtureBrand Parity"}',
      });
      assert.equal(mcpRobots.status, 200);
      assert.equal(mcpRobots.error, null);

      snapshots[rt.name] = normalizeLifecycleSnapshot(ovAfter, exportJson, aeoKit, mcpRobots.parsed);
    });

    assert.deepEqual(
      snapshots.rust,
      snapshots.cf,
      `Expected normalized lifecycle parity between rust and cf:\nrust=${JSON.stringify(snapshots.rust)}\ncf=${JSON.stringify(snapshots.cf)}`
    );
  });
});
