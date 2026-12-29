import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import {
  assertCopyAndOpenLocked,
  assertJsonStatus,
  assertNoSecretLeaked,
  assertValidCsvContract,
} from "../lib/assertions.mjs";
import { createDualRuntimeHarness } from "../lib/harness.mjs";

describe("Tier 3 Pairwise: Offsite CopyAndOpen, BYOK Zero-Persistence, DNC/RFC8058, Gates & Kill Switch", () => {
  let harness;

  before(async () => {
    harness = await createDualRuntimeHarness();
  });

  after(async () => {
    if (harness) {
      await harness.close();
    }
  });

  it("pairs reddit-opportunity-research -> build-backlinks -> CopyAndOpen hard lock & batch-approve exclusion", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t3-offsite.fixture-brand.example.test")
          : await rt.createWorkspace();

      // 1. Run reddit-opportunity-research & build-backlinks as skills -> ActionCards
      const redditCardRes = await rt.request(
        "POST",
        `/api/v1/workspaces/${wsId}/skills/reddit-opportunity-research/run`
      );
      const redditCard = assertJsonStatus(redditCardRes, 200, `${rt.name} skill reddit-opportunity-research`);
      assertCopyAndOpenLocked(redditCard, { requireAlwaysEscalate: true });

      const backlinkCardRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/build-backlinks/run`);
      const backlinkCard = assertJsonStatus(backlinkCardRes, 200, `${rt.name} skill build-backlinks`);
      assertCopyAndOpenLocked(backlinkCard, { requireAlwaysEscalate: true });

      // 2. Also run a safe tier1/tier2 non-escalating skill so batch-approve has something eligible to approve
      const safeCardRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/gtm-readiness-dag/run`);
      const safeCard = assertJsonStatus(safeCardRes, 200, `${rt.name} skill gtm-readiness-dag`);
      assert.notEqual(safeCard.risk_tier, "always_escalate");

      // 3. Batch-approve MUST exclude always_escalate cards on BOTH rust and cf!
      const batchRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/batch-approve`);
      const batchJson = assertJsonStatus(batchRes, 200, `${rt.name} POST /queue/batch-approve`);
      const approvedIds = new Set((batchJson.cards || []).map((c) => c.id));
      assert.equal(
        approvedIds.has(redditCard.id),
        false,
        `${rt.name}: batch-approve MUST exclude always_escalate reddit-opportunity-research card`
      );
      assert.equal(
        approvedIds.has(backlinkCard.id),
        false,
        `${rt.name}: batch-approve MUST exclude always_escalate build-backlinks card`
      );

      // 4. Verify community auto-post gate vetoes across expanded CopyAndOpen channels
      for (const ch of ["reddit", "hackernews", "quora", "wikipedia", "producthunt", "indiehackers", "slack", "discord", "medium"]) {
        const lintRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/lint`, {
          body: {
            channel: ch,
            dispatch_mode: "api_after_approval",
            text: "Full disclosure: I built FixtureBrand for deterministic AEO checks.",
          },
        });
        const lint = assertJsonStatus(lintRes, 200, `${rt.name} lint channel=${ch} api_after_approval`);
        assertCopyAndOpenLocked(lint);
      }

      // 5. MCP gtm.reddit_opportunities & gtm.build_backlinks structural checks
      const redMcp = await rt.mcpCall("gtm.reddit_opportunities", {
        workspace_id: wsId,
        domain: "t3-offsite.fixture-brand.example.test",
      });
      assert.equal(redMcp.status, 200);
      assert.equal(redMcp.error, null, `${rt.name} gtm.reddit_opportunities error: ${JSON.stringify(redMcp.error)}`);
      assertCopyAndOpenLocked(redMcp.parsed, { requireAlwaysEscalate: true });
      const redMd = redMcp.parsed?.markdown ?? redMcp.parsed?.reddit_opportunities_markdown ?? "";
      assert.match(redMd, /Problem|Solution|Competitor/i, `${rt.name}: expected 3 Reddit search buckets`);
      assert.match(redMd, /Immediate|Build Content First|Monitor|Skip/i, `${rt.name}: expected 5-axis action tier`);

      const blMcp = await rt.mcpCall("gtm.build_backlinks", {
        workspace_id: wsId,
        domain: "t3-offsite.fixture-brand.example.test",
      });
      assert.equal(blMcp.status, 200);
      assert.equal(blMcp.error, null, `${rt.name} gtm.build_backlinks error: ${JSON.stringify(blMcp.error)}`);
      assertCopyAndOpenLocked(blMcp.parsed, { requireAlwaysEscalate: true });
      const blMd = blMcp.parsed?.markdown ?? blMcp.parsed?.backlink_plan_markdown ?? "";
      assert.match(blMd, /Hacker News|Show HN/i, `${rt.name}: expected HN Show HN channel & disclosure`);
      assert.match(blMd, /GitHub/i, `${rt.name}: expected GitHub awesome-list PR draft`);
      assert.match(blMd, /Quora|Wikipedia|Directory|Product Hunt/i, `${rt.name}: expected multi-channel backlinks`);
    });
  });

  it("enforces BYOK header-only transit across skills with zero persistence in SQLite, KV, or exports", async () => {
    const canarySerp = "sk_t3_canary_serp_445566";
    const canaryLlm = "sk_t3_canary_llm_778899";

    await harness.forEachRuntime(async (rt) => {
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t3-byok.fixture-brand.example.test")
          : await rt.createWorkspace();

      const kwRes = await rt.mcpCall(
        "gtm.research_keywords",
        {
          workspace_id: wsId,
          url: "https://t3-byok.fixture-brand.example.test",
          seeds: ["aeo audit", "llms txt"],
        },
        { "X-Marqit-SerpApi-Key": canarySerp }
      );
      assert.equal(kwRes.status, 200);
      assert.equal(kwRes.error, null);
      const kwCsv = kwRes.parsed?.keywords_csv ?? kwRes.parsed?.csv ?? "";
      assertValidCsvContract("keywords", kwCsv);

      const brandRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/research-brand/run`, {
        headers: {
          "X-Marqit-Byok-Provider": "openai",
          "X-Marqit-Byok-Key": canaryLlm,
          "X-Marqit-Byok-Model": "gpt-4o-mini",
        },
      });
      assertJsonStatus(brandRes, 200, `${rt.name} skill run with BYOK LLM headers`);

      await assertNoSecretLeaked(rt, canarySerp, kwRes.json ? { text: JSON.stringify(kwRes.json) } : null);
      await assertNoSecretLeaked(rt, canaryLlm, brandRes);
    });

    // Verify CF actually sent api_key to mocked serpapi.com during BYOK keyword discovery
    const serpHits = harness.mockOrigin.requestLog.filter((r) => r.url.includes("serpapi.com/search.json"));
    assert.ok(serpHits.length >= 1, "Expected CF keyword discovery with X-Marqit-SerpApi-Key to call mocked SerpAPI");
  });

  it("enforces fail-closed DNC + RFC 8058 one-click unsubscribe + email send guard on both runtimes", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t3-dnc.fixture-brand.example.test")
          : await rt.createWorkspace();

      const clearEmail = "clean-recipient@example.test";
      const dncEmail = "opted-out-manual@example.test";
      const rfcEmail = "one-click-unsub@example.test";

      // 1. Clean recipient dry-run email includes RFC 8058 List-Unsubscribe headers
      const cleanSend = await rt.request("POST", `/api/v1/workspaces/${wsId}/connectors/email/send`, {
        body: {
          provider: "resend",
          from: "team@fixture-brand.example.test",
          to: clearEmail,
          subject: "AEO technical audit summary",
          text: "Your robots.txt and /llms.txt files passed 14/14 crawler checks. Reply if you want the diff.",
          dry_run: true,
        },
      });
      const cleanJson = assertJsonStatus(cleanSend, 200, `${rt.name} clean email dry-run`);
      assert.equal(cleanJson.dnc_checked, "CLEAR");
      const rfcHdrs = cleanJson.rfc8058_headers ?? cleanJson.headers ?? {};
      assert.equal(rfcHdrs["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
      assert.match(String(rfcHdrs["List-Unsubscribe"] || ""), /\/t\/u\//);

      // 2. Manual DNC suppression blocks subsequent email send with 409 fail-closed
      const addDnc = await rt.request("POST", `/api/v1/workspaces/${wsId}/dnc`, {
        body: { email: dncEmail, channel: "email" },
      });
      const dncJson = assertJsonStatus(addDnc, 200, `${rt.name} POST /dnc`);
      assert.equal(dncJson.suppressed, true);

      const blockedRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/connectors/email/send`, {
        headers: { "X-Marqit-Email-Key": "re_t3_canary_resend_112233" },
        body: {
          provider: "resend",
          from: "team@fixture-brand.example.test",
          to: dncEmail,
          subject: "Follow up",
          text: "Checking in on your robots.txt fix.",
        },
      });
      assert.equal(blockedRes.status, 409, `${rt.name}: expected 409 fail-closed DNC block`);
      await assertNoSecretLeaked(rt, "re_t3_canary_resend_112233", blockedRes);

      // 3. RFC 8058 POST /t/u/{ws}/{email} immediately suppresses future sends with 409
      const unsubPost = await rt.request("POST", `/t/u/${wsId}/${encodeURIComponent(rfcEmail)}`);
      assert.equal(unsubPost.status, 200, `${rt.name} POST /t/u RFC 8058 unsubscribe`);

      const blockedRfc = await rt.request("POST", `/api/v1/workspaces/${wsId}/connectors/email/send`, {
        body: {
          provider: "resend",
          from: "team@fixture-brand.example.test",
          to: rfcEmail,
          subject: "Follow up",
          text: "Checking in on your llms.txt patch.",
          dry_run: true,
        },
      });
      assert.equal(blockedRfc.status, 409, `${rt.name}: expected 409 after RFC 8058 unsubscribe`);
    });

    // Ensure suppressed addresses NEVER triggered a request to api.resend.com
    const resendHits = harness.mockOrigin.requestLog.filter((r) => r.url.includes("api.resend.com"));
    assert.equal(resendHits.length, 0, "Fail-closed DNC must prevent any outbound request to Resend");
  });

  it("enforces anti-slop, Brand DNA banned_terms, edit_approve/reject learn_rule, and SHA-256 receipts", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t3-gates.fixture-brand.example.test")
          : await rt.createWorkspace();

      // Patch Brand DNA with custom banned term
      const patchRes = await rt.request("PATCH", `/api/v1/workspaces/${wsId}/brand-dna`, {
        body: { banned_terms: ["synergistic", "magic bullet"] },
      });
      assertJsonStatus(patchRes, 200, `${rt.name} PATCH /brand-dna`);

      const slopDraft =
        "In today's fast-paced digital landscape, let's delve into how our synergistic magic bullet will supercharge your pipeline — not just faster, not just smarter, but game-changing.";
      const lintBad = await rt.request("POST", `/api/v1/workspaces/${wsId}/lint`, {
        body: { text: slopDraft, channel: "seo" },
      });
      const badJson = assertJsonStatus(lintBad, 200, `${rt.name} lint slop + banned_terms`);
      assert.ok(badJson.verdict === "FIX" || badJson.verdict === "BLOCK", `${rt.name}: expected FIX or BLOCK`);

      const deslopRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/deslop`, {
        body: { text: slopDraft, channel: "seo" },
      });
      const deslopJson = assertJsonStatus(deslopRes, 200, `${rt.name} deslop`);
      assert.ok(typeof deslopJson.cleaned_text === "string" && deslopJson.cleaned_text.length > 0);

      // Run a card and test edit_approve -> SHA-256 receipt, and reject -> learn_rule
      const card1Res = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/aeo-content-optimizer/run`);
      const card1 = assertJsonStatus(card1Res, 200, `${rt.name} run card1`);

      const editRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/${card1.id}/decision`, {
        body: {
          action: "edit_approve",
          edited_markdown: "FixtureBrand checks 14 AI crawler directives and Schema.org JSON-LD graphs.",
          actor: "e2e_operator",
        },
      });
      const editJson = assertJsonStatus(editRes, 200, `${rt.name} edit_approve`);
      assert.equal(editJson.card.state, "approved_grace_buffer");
      assert.match(String(editJson.card.artifact_sha256 || ""), /^[0-9a-f]{64}$/i);
      assert.ok(editJson.receipt && editJson.receipt.receipt_hash, `${rt.name}: expected receipt_hash on approval`);

      const card2Res = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/email-sequence-writer/run`);
      const card2 = assertJsonStatus(card2Res, 200, `${rt.name} run card2`);
      const rejRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/${card2.id}/decision`, {
        body: {
          action: "reject",
          reason: "Too generic",
          learn_rule: "Always cite exact check count (16 checks / 142 points)",
        },
      });
      const rejJson = assertJsonStatus(rejRes, 200, `${rt.name} reject with learn_rule`);
      assert.equal(rejJson.card.state, "rejected");
    });
  });

  it("enforces Global Kill Switch atomic revert from approved_grace_buffer and 409 halt blocking", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t3-killswitch.fixture-brand.example.test")
          : await rt.createWorkspace();

      const cardRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/tech-seo-crawler/run`);
      const card = assertJsonStatus(cardRes, 200, `${rt.name} skill tech-seo-crawler`);

      const appRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/${card.id}/decision`, {
        body: { action: "approve" },
      });
      const appJson = assertJsonStatus(appRes, 200, `${rt.name} approve into grace buffer`);
      assert.equal(appJson.card.state, "approved_grace_buffer");

      // Engage Global Kill Switch -> reverts approved_grace_buffer to pending_review
      const haltRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/kill-switch`, {
        body: { halted: true, reason: "E2E emergency stop" },
      });
      const haltPolicy = assertJsonStatus(haltRes, 200, `${rt.name} engage kill switch`);
      assert.equal(haltPolicy.autopilot_halted, true);

      const ovRes = await rt.request("GET", `/api/v1/workspaces/${wsId}/overview`);
      const ov = assertJsonStatus(ovRes, 200, `${rt.name} overview after kill switch`);
      const reverted = (ov.action_cards || []).find((c) => c.id === card.id);
      assert.ok(reverted, `${rt.name}: card missing from overview after kill switch`);
      assert.equal(reverted.state, "pending_review", `${rt.name}: approved_grace_buffer must revert to pending_review`);

      // Subsequent approve and batch-approve fail closed with 409 while halted
      const blockedApprove = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/${card.id}/decision`, {
        body: { action: "approve" },
      });
      assert.equal(blockedApprove.status, 409, `${rt.name}: expected 409 on approve while halted`);

      const blockedBatch = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/batch-approve`);
      assert.equal(blockedBatch.status, 409, `${rt.name}: expected 409 on batch-approve while halted`);

      // Resume autopilot cleanly
      const resumeRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/kill-switch`, {
        body: { halted: false },
      });
      const resumePolicy = assertJsonStatus(resumeRes, 200, `${rt.name} resume kill switch`);
      assert.equal(resumePolicy.autopilot_halted, false);
    });
  });

  it("verifies dual-runtime HTTP & MCP cross-feature structural parity across rust and cf", async () => {
    const robotsTxt = "User-agent: OAI-SearchBot\nAllow: /\nUser-agent: GPTBot\nDisallow: /\n";
    const jsonLd = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "FixtureBrand",
      url: "https://t3-parity-sweep.fixture-brand.example.test",
    });

    const results = {};
    await harness.forEachRuntime(async (rt) => {
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t3-parity-sweep.fixture-brand.example.test")
          : await rt.createWorkspace();

      const robotsCheck = await rt.mcpCall("aeo.validate_robots_and_schema", {
        robots_txt: robotsTxt,
        json_ld: jsonLd,
      });
      assert.equal(robotsCheck.status, 200);
      assert.equal(robotsCheck.error, null, `${rt.name} aeo.validate_robots_and_schema error`);

      const chartCall = await rt.mcpCall("gtm.create_geo_chart", {
        workspace_id: wsId,
        chart_type: "horizontal_bar",
        takeaway_heading: "Split Robots Policy Preserves Search Visibility",
        source: "FixtureBrand Parity Benchmark 2026",
        labels: ["OAI-SearchBot Allowed", "All Bots Blocked"],
        series: [{ name: "Visibility (%)", values: [94, 12] }],
      });
      assert.equal(chartCall.status, 200);
      assert.equal(chartCall.error, null, `${rt.name} gtm.create_geo_chart error`);

      const exportJson = await rt.request("GET", `/api/v1/workspaces/${wsId}/export/json`);
      const exportBody = assertJsonStatus(exportJson, 200, `${rt.name} GET /export/json`);
      assert.equal(exportBody.export_format, "marqit-workspace-v1");

      results[rt.name] = {
        robotsValid: Boolean(robotsCheck.parsed),
        chartHasSvg: JSON.stringify(chartCall.parsed).includes("<svg"),
        exportFormat: exportBody.export_format,
      };
    });

    assert.deepEqual(results.rust, results.cf, "Expected structural parity across Rust and CF sweep probes");
  });
});
