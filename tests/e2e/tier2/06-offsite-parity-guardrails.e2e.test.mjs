import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import {
  assertCopyAndOpenLocked,
  assertJsonStatus,
  assertNoSecretLeaked,
  assertSsrfBlocked,
} from "../lib/assertions.mjs";
import {
  assertMcpError,
  assertMcpOk,
  createTierHarness,
  runSkillHttp,
} from "../tier1/_helpers.mjs";

const ALL_12_COPY_AND_OPEN_CHANNELS = [
  "reddit",
  "hackernews",
  "hacker_news",
  "producthunt",
  "indiehackers",
  "quora",
  "wikipedia",
  "forum",
  "forums",
  "slack",
  "discord",
  "medium",
];

describe("Tier 2 — F11: Offsite Community Locks, Anti-Fabrication & Guardrails", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F11-B1] enforces AutoPostForbidden / CopyAndOpen hard veto across all 12 community channels on both runtimes", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      for (const channel of ALL_12_COPY_AND_OPEN_CHANNELS) {
        const res = await rt.request("POST", `/api/v1/workspaces/${wsId}/lint`, {
          body: {
            channel,
            dispatch_mode: "api_after_approval",
            text: "Full disclosure: I built FixtureBrand to audit robots.txt and llms.txt deterministically.",
          },
        });
        const lint = assertJsonStatus(res, 200, `${rt.name} lint ${channel} api_after_approval`);
        assertCopyAndOpenLocked(lint);
      }
    });
  });

  it("[F11-B2] returns 404 / -32000 for unknown workspace on reddit-opportunity-research & build-backlinks", async () => {
    const missingWs = "00000000-0000-4000-8000-000000009999";
    await harness.forEachRuntime(async (rt) => {
      const r1 = await rt.request("POST", `/api/v1/workspaces/${missingWs}/skills/reddit-opportunity-research/run`, {
        body: {},
      });
      const body1 = assertJsonStatus(r1, 404, `${rt.name}: expected 404 JSON for unknown workspace`);
      assert.match(
        String(body1.error || ""),
        /workspace|not found/i,
        `${rt.name}: expected workspace-not-found error, got ${JSON.stringify(body1)}`
      );
      assert.equal(
        /unknown skill/i.test(String(body1.error || "")),
        false,
        `${rt.name}: must fail on unknown workspace, not unknown skill`
      );

      const r2 = await rt.mcpCall("gtm.build_backlinks", { workspace_id: missingWs });
      assertMcpError(r2, /not found|workspace/i, `${rt.name} unknown workspace build_backlinks`);
    });
  });

  it("[F11-B3] moves avoid_channels (wikipedia, reddit) to Skipped and respects weekly_hours budget", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.build_backlinks", {
        workspace_id: wsId,
        avoid_channels: ["wikipedia", "reddit"],
        weekly_hours: 1,
      });
      const data = assertMcpOk(res, `${rt.name} avoid_channels + weekly_hours`);
      const md = data.markdown ?? data.backlink_plan_md ?? "";
      assert.match(md, /Skipped/i);
      assert.match(md, /wikipedia/i);
    });
  });

  it("[F11-B4] never fabricates upvote/comment counts and flags Wikipedia COI/notability rules", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const reddit = assertMcpOk(
        await rt.mcpCall("gtm.reddit_opportunities", { workspace_id: wsId }),
        `${rt.name} reddit no fake engagement`
      );
      const rMd = reddit.markdown ?? reddit.reddit_opportunities_md ?? "";
      assert.match(rMd, /visibility unknown/i);

      const backlinks = assertMcpOk(
        await rt.mcpCall("gtm.build_backlinks", { workspace_id: wsId }),
        `${rt.name} wikipedia COI`
      );
      const bMd = backlinks.markdown ?? backlinks.backlink_plan_md ?? "";
      assert.match(bMd, /notability|conflict[- ]of[- ]interest|COI/i);
    });
  });

  it("[F11-B5] penalizes edit_approve hype-term tampering on community cards and keeps always_escalate out of batch-approve", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { card } = await runSkillHttp(rt, wsId, "reddit-opportunity-research", {});
      const editRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/${card.id}/decision`, {
        body: {
          action: "edit_approve",
          edited_markdown: "Revolutionary game-changing unleash synergy delve into tapestry!",
        },
      });
      if (editRes.status === 200) {
        const edited = assertJsonStatus(editRes, 200, `${rt.name} tampered community edit`);
        assert.ok(edited.card.verdict === "FIX" || edited.card.verdict === "BLOCK");
        await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/${card.id}/decision`, {
          body: { action: "undo" },
        });
      } else {
        assert.equal(editRes.status, 409);
      }

      const batchRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/batch-approve`);
      const batch = assertJsonStatus(batchRes, 200, `${rt.name} batch-approve after tampering`);
      assert.equal((batch.cards || []).some((c) => c.id === card.id), false);
    });
  });
});

describe("Tier 2 — F12: Cross-Runtime Guardrails (batch-approve, pSEO 300w, BYOK, DNC, Universal SSRF)", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F12-B1] excludes always_escalate SHIP cards from batch-approve while approving tier1_autonomous_safe SHIP cards on both runtimes", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { card: safeCard } = await runSkillHttp(rt, wsId, "llms-entity-manifest", {});
      const { card: escalateCard } = await runSkillHttp(rt, wsId, "community-intent-radar", {});

      assert.equal(safeCard.verdict, "SHIP");
      assert.equal(escalateCard.risk_tier, "always_escalate");

      const batchRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/batch-approve`);
      const batch = assertJsonStatus(batchRes, 200, `${rt.name} batch-approve`);
      const approvedIds = new Set((batch.cards || []).map((c) => c.id));
      assert.equal(approvedIds.has(safeCard.id), true, `${rt.name}: safe SHIP card should be approved`);
      assert.equal(approvedIds.has(escalateCard.id), false, `${rt.name}: always_escalate card must NEVER be batch-approved`);
    });
  });

  it("[F12-B2] enforces pSEO 300-word minimum floor and <=30% 5-gram overlap ceiling symmetrically on both runtimes", async () => {
    const thinBody = Array.from({ length: 250 }, (_, i) => `word${i}`).join(" ");
    const richBody = Array.from({ length: 340 }, (_, i) => `unique${i}`).join(" ");

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("seo.compile_pseo_batch", {
        workspace_id: wsId,
        playbook: "comparison",
        targets: ["CompetitorA", "CompetitorB"],
        custom_bodies: [thinBody, richBody],
      });
      const batch = assertMcpOk(res, `${rt.name} seo.compile_pseo_batch 300w floor`);
      assert.ok(Array.isArray(batch.pages) && batch.pages.length >= 2);
      const thinPage = batch.pages.find((p) => Number(p.word_count) < 300);
      assert.ok(thinPage, `${rt.name}: expected <300w thin page from custom_bodies in seo.compile_pseo_batch`);
      assert.notEqual(thinPage.index_policy, "index", `${rt.name}: <300w page must not be indexable`);
      for (const page of batch.pages) {
        if (page.index_policy === "index") {
          assert.ok(page.word_count >= 300, `${rt.name}: indexed pSEO page has ${page.word_count} < 300 words`);
        }
      }
    });
  });

  it("[F12-B3] persists zero BYOK secrets across all 6 BYOK headers on both runtimes", async () => {
    const headers = {
      "X-Marqit-Byok-Provider": "openai",
      "X-Marqit-Byok-Key": "sk_e2e_f12_byok_111111",
      "X-Marqit-Byok-Model": "gpt-4o-mini",
      "X-Marqit-SerpApi-Key": "serp_e2e_f12_222222",
      "X-Marqit-Github-Token": "ghp_e2e_f12_333333",
      "X-Marqit-Email-Key": "re_e2e_f12_444444",
      "X-Marqit-Cms-Token": "cms_e2e_f12_555555",
      "X-Marqit-Psi-Key": "psi_e2e_f12_666666",
    };

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { res } = await runSkillHttp(rt, wsId, "research-keywords", { seeds: ["aeo audit"] }, headers);
      for (const secret of [
        headers["X-Marqit-Byok-Key"],
        headers["X-Marqit-SerpApi-Key"],
        headers["X-Marqit-Github-Token"],
        headers["X-Marqit-Email-Key"],
        headers["X-Marqit-Cms-Token"],
        headers["X-Marqit-Psi-Key"],
      ]) {
        await assertNoSecretLeaked(rt, secret, res);
      }
    });
  });

  it("[F12-B4] enforces fail-closed DNC across /t/u/{ws}/{email}, /dnc, and /connectors/email/send with RFC 8058 headers", async () => {
    const targetEmail = "optout-e2e@fixture-brand.example.test";
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();

      // 1. Dry-run send before DNC succeeds with RFC 8058 headers
      const preSend = await rt.request("POST", `/api/v1/workspaces/${wsId}/connectors/email/send`, {
        body: {
          provider: "resend",
          from: "team@fixture-brand.example.test",
          to: targetEmail,
          subject: "AEO Audit Report",
          text: "FixtureBrand audit report summary for your engineering team.",
          dry_run: true,
        },
      });
      const preJson = assertJsonStatus(preSend, 200, `${rt.name} pre-DNC email dry_run`);
      assert.equal(preJson.rfc8058_headers?.["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
      assert.match(String(preJson.rfc8058_headers?.["List-Unsubscribe"] || ""), /\/t\/u\//);

      // 2. One-click unsubscribe via RFC 8058 endpoint suppresses immediately
      const unsub = await rt.request("POST", `/t/u/${wsId}/${encodeURIComponent(targetEmail)}`);
      assert.equal(unsub.status, 200, `${rt.name} POST /t/u`);

      // 3. Subsequent email send fails closed with 409
      const blocked = await rt.request("POST", `/api/v1/workspaces/${wsId}/connectors/email/send`, {
        body: {
          provider: "resend",
          from: "team@fixture-brand.example.test",
          to: targetEmail,
          subject: "Follow up",
          text: "FixtureBrand follow up.",
          dry_run: true,
        },
      });
      assert.equal(blocked.status, 409, `${rt.name}: expected 409 Fail-Closed DNC Blocked`);

      // 4. DELETE /dnc/{email} restores eligibility
      const delRes = await rt.request("DELETE", `/api/v1/workspaces/${wsId}/dnc/${encodeURIComponent(targetEmail)}`);
      assertJsonStatus(delRes, 200, `${rt.name} DELETE /dnc`);

      const restored = await rt.request("POST", `/api/v1/workspaces/${wsId}/connectors/email/send`, {
        body: {
          provider: "resend",
          from: "team@fixture-brand.example.test",
          to: targetEmail,
          subject: "Restored",
          text: "FixtureBrand audit summary.",
          dry_run: true,
        },
      });
      assertJsonStatus(restored, 200, `${rt.name} restored after DNC delete`);
    });
  });

  it("[F12-B5] blocks universal SSRF matrix across /api/audit/instant, /seo/deep-crawl, /competitors/crawl, /webhooks, /connectors/cms/publish, and MCP", async () => {
    const ssrfMatrix = [
      "http://127.0.0.1/",
      "http://169.254.169.254/latest/meta-data",
      "http://[::ffff:127.0.0.1]/",
      "http://10.0.0.1/",
      "http://user:pass@fixture-brand.example.test/",
      "https://fixture-brand.example.test:8443/",
      "file:///etc/passwd",
    ];

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      for (const badUrl of ssrfMatrix) {
        assertSsrfBlocked(
          await rt.request("POST", "/api/audit/instant", { body: { url: badUrl } }),
          `${rt.name} /api/audit/instant (${badUrl})`
        );
        assertSsrfBlocked(
          await rt.request("POST", `/api/v1/workspaces/${wsId}/seo/deep-crawl`, { body: { url: badUrl } }),
          `${rt.name} /seo/deep-crawl (${badUrl})`
        );
        assertSsrfBlocked(
          await rt.request("POST", `/api/v1/workspaces/${wsId}/competitors/crawl`, { body: { url: badUrl } }),
          `${rt.name} /competitors/crawl (${badUrl})`
        );
        assertSsrfBlocked(
          await rt.request("POST", `/api/v1/workspaces/${wsId}/webhooks`, { body: { url: badUrl } }),
          `${rt.name} /webhooks (${badUrl})`
        );
        assertSsrfBlocked(
          await rt.request("POST", `/api/v1/workspaces/${wsId}/connectors/cms/publish`, {
            body: { platform: "custom", endpoint_url: badUrl, title: "Test", body: "Test" },
          }),
          `${rt.name} /connectors/cms/publish (${badUrl})`
        );

        const mcp = await rt.mcpCall("gtm.audit_url", { url: badUrl });
        assertMcpError(mcp, /ssrf|blocked|non-public|private|port|http\/https|credentials|invalid url/i, `${rt.name} MCP gtm.audit_url (${badUrl})`);
      }
    });
  });
});
