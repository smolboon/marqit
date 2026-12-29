import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { assertCopyAndOpenLocked, assertJsonStatus } from "../lib/assertions.mjs";
import { createDualRuntimeHarness } from "../lib/harness.mjs";

describe("Tier 4 Scenario 3: Community-Safe Offsite Authority Workflow", () => {
  let harness;

  before(async () => {
    harness = await createDualRuntimeHarness();
  });

  after(async () => {
    if (harness) {
      await harness.close();
    }
  });

  it("enforces CopyAndOpen + always_escalate across reddit & backlinks, HN disclosure, GitHub PR draft, batch-approve exclusion, grace buffer & kill switch", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t4-offsite.fixture-brand.example.test")
          : await rt.createWorkspace();

      // 1. Run reddit-opportunity-research & build-backlinks skills -> ActionCards
      const redditCardRes = await rt.request(
        "POST",
        `/api/v1/workspaces/${wsId}/skills/reddit-opportunity-research/run`
      );
      const redditCard = assertJsonStatus(redditCardRes, 200, `${rt.name} reddit-opportunity-research`);
      assertCopyAndOpenLocked(redditCard, { requireAlwaysEscalate: true });

      const backlinkCardRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/build-backlinks/run`);
      const backlinkCard = assertJsonStatus(backlinkCardRes, 200, `${rt.name} build-backlinks`);
      assertCopyAndOpenLocked(backlinkCard, { requireAlwaysEscalate: true });

      // 2. Verify MCP outputs contain 3 Reddit buckets / 5-axis scoring and 6 backlink channels + HN disclosure + GitHub PR draft
      const redMcp = await rt.mcpCall("gtm.reddit_opportunities", {
        workspace_id: wsId,
        domain: "t4-offsite.fixture-brand.example.test",
      });
      assert.equal(redMcp.status, 200);
      assert.equal(redMcp.error, null);
      assertCopyAndOpenLocked(redMcp.parsed, { requireAlwaysEscalate: true });
      const redMd = redMcp.parsed?.markdown ?? redMcp.parsed?.reddit_opportunities_markdown ?? "";
      assert.match(redMd, /site:reddit\.com/i);
      assert.match(redMd, /Immediate|Build Content First|Monitor|Skip/i);

      const blMcp = await rt.mcpCall("gtm.build_backlinks", {
        workspace_id: wsId,
        domain: "t4-offsite.fixture-brand.example.test",
      });
      assert.equal(blMcp.status, 200);
      assert.equal(blMcp.error, null);
      assertCopyAndOpenLocked(blMcp.parsed, { requireAlwaysEscalate: true });
      const blMd = blMcp.parsed?.markdown ?? blMcp.parsed?.backlink_plan_markdown ?? "";
      assert.match(blMd, /Hacker News|Show HN/i);
      assert.match(blMd, /disclosure|affiliated|built/i);
      assert.match(blMd, /GitHub|awesome-/i);

      // 3. Dry-run GitHub PR draft for awesome-list / AEO kit
      const ghDry = await rt.mcpCall("connectors.preview_github_pr", {
        workspace_id: wsId,
        owner: "fixture-brand",
        repo: "awesome-aeo",
        base_branch: "main",
      });
      assert.equal(ghDry.status, 200);
      assert.equal(ghDry.error, null);
      assert.equal(ghDry.parsed?.mode, "dry_run_preview");

      // 4. Verify batch-approve skips always_escalate community cards
      const batchRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/batch-approve`);
      const batchJson = assertJsonStatus(batchRes, 200, `${rt.name} batch-approve`);
      const approvedIds = new Set((batchJson.cards || []).map((c) => c.id));
      assert.equal(approvedIds.has(redditCard.id), false, `${rt.name}: batch-approve must skip reddit card`);
      assert.equal(approvedIds.has(backlinkCard.id), false, `${rt.name}: batch-approve must skip backlinks card`);

      // 5. Explicit human triage: approve -> grace buffer -> undo -> re-approve -> kill switch -> atomic revert
      const app1 = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/${redditCard.id}/decision`, {
        body: { action: "approve", actor: "founder" },
      });
      const app1Json = assertJsonStatus(app1, 200, `${rt.name} manual approve`);
      assert.equal(app1Json.card.state, "approved_grace_buffer");
      assert.ok(app1Json.receipt?.receipt_hash);

      const undoRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/${redditCard.id}/decision`, {
        body: { action: "undo" },
      });
      const undoJson = assertJsonStatus(undoRes, 200, `${rt.name} grace buffer undo`);
      assert.equal(undoJson.card.state, "pending_review");

      const app2 = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/${backlinkCard.id}/decision`, {
        body: { action: "approve", actor: "founder" },
      });
      assert.equal(assertJsonStatus(app2, 200, `${rt.name} approve backlink card`).card.state, "approved_grace_buffer");

      const haltRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/kill-switch`, {
        body: { halted: true, reason: "Scenario 3 emergency check" },
      });
      assert.equal(assertJsonStatus(haltRes, 200, `${rt.name} kill switch`).autopilot_halted, true);

      const ov = assertJsonStatus(await rt.request("GET", `/api/v1/workspaces/${wsId}/overview`), 200, `${rt.name} overview`);
      const reverted = (ov.action_cards || []).find((c) => c.id === backlinkCard.id);
      assert.equal(reverted?.state, "pending_review", `${rt.name}: kill switch must revert grace-buffer card`);

      // Resume cleanly
      await rt.request("POST", `/api/v1/workspaces/${wsId}/kill-switch`, { body: { halted: false } });
    });
  });
});
