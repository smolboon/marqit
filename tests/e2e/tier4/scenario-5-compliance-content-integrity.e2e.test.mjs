import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { assertJsonStatus } from "../lib/assertions.mjs";
import { createDualRuntimeHarness } from "../lib/harness.mjs";

describe("Tier 4 Scenario 5: Outbound Compliance & Content Integrity Workflow", () => {
  let harness;

  before(async () => {
    harness = await createDualRuntimeHarness();
  });

  after(async () => {
    if (harness) {
      await harness.close();
    }
  });

  it("enforces fail-closed DNC 409, RFC 8058, anti-slop vetoes, audit-content URL/arXiv flags, FTC #ad gate & pSEO 300w/5-gram gate", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t4-compliance.fixture-brand.example.test")
          : await rt.createWorkspace();

      // 1. Fail-closed DNC + RFC 8058 -> 409 block on email/send
      const suppressedAddr = "blocked-user@example.test";
      const rfcAddr = "rfc-unsub@example.test";
      assertJsonStatus(
        await rt.request("POST", `/api/v1/workspaces/${wsId}/dnc`, {
          body: { email: suppressedAddr, channel: "email" },
        }),
        200,
        `${rt.name} POST /dnc`
      );
      const rfcRes = await rt.request("POST", `/t/u/${wsId}/${encodeURIComponent(rfcAddr)}`);
      assert.equal(rfcRes.status, 200, `${rt.name} RFC 8058 POST /t/u`);

      for (const addr of [suppressedAddr, rfcAddr]) {
        const sendBlocked = await rt.request("POST", `/api/v1/workspaces/${wsId}/connectors/email/send`, {
          body: {
            provider: "resend",
            from: "team@fixture-brand.example.test",
            to: addr,
            subject: "AEO check",
            text: "Following up on your crawler configuration.",
            dry_run: true,
          },
        });
        assert.equal(sendBlocked.status, 409, `${rt.name}: expected 409 DNC block for ${addr}`);
      }

      // 2. Anti-slop vetoes (/lint + /deslop + edit_approve gate)
      const slopText =
        "Let's delve into how our game-changing platform will supercharge growth — not just velocity, not just quality, but effortless leverage in today's fast-paced digital landscape.";
      const lintSlop = assertJsonStatus(
        await rt.request("POST", `/api/v1/workspaces/${wsId}/lint`, {
          body: { text: slopText, channel: "seo" },
        }),
        200,
        `${rt.name} lint slop`
      );
      assert.ok(lintSlop.verdict === "FIX" || lintSlop.verdict === "BLOCK");
      assert.ok(Array.isArray(lintSlop.issues) && lintSlop.issues.length >= 1);

      const deslop = assertJsonStatus(
        await rt.request("POST", `/api/v1/workspaces/${wsId}/deslop`, {
          body: { text: slopText, channel: "seo" },
        }),
        200,
        `${rt.name} deslop`
      );
      assert.equal(deslop.cleaned_text.toLowerCase().includes("delve"), false);

      // edit_approve with hard-veto/anti-slop trigger produces non-SHIP verdict (FIX or 409)
      const comCard = assertJsonStatus(
        await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/email-sequence-writer/run`),
        200,
        `${rt.name} run email-sequence-writer`
      );
      const blockedEdit = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/${comCard.id}/decision`, {
        body: {
          action: "edit_approve",
          edited_markdown:
            "In today's fast-paced digital landscape, let's delve into how our game-changing platform will supercharge your revolutionary tapestry — it's not just seamless.",
        },
      });
      assert.ok(
        blockedEdit.status === 409 || blockedEdit.status === 200,
        `${rt.name} edit_approve returned unexpected status ${blockedEdit.status}`
      );
      if (blockedEdit.status === 200) {
        assert.notEqual(blockedEdit.json?.card?.verdict, "SHIP");
        assert.ok(
          blockedEdit.json?.card?.verdict === "FIX" || blockedEdit.json?.card?.verdict === "BLOCK",
          `${rt.name}: expected FIX or BLOCK verdict for anti-slop edit_approve, got ${blockedEdit.json?.card?.verdict}`
        );
      }

      // 3. audit-content detection of /404-broken, /403-paywall, /mismatch-claim, and fabricated arXiv IDs
      const auditDraft = [
        "# Compliance Content Audit Draft",
        "Verified study: 38% more AI citations across 1,240 B2B SaaS domains (https://t4-compliance.fixture-brand.example.test/verified-stat).",
        "Broken source: https://t4-compliance.fixture-brand.example.test/404-broken",
        "Paywall source: https://t4-compliance.fixture-brand.example.test/403-paywall",
        "Mismatch source: onboarding time dropped 88% across 90 teams (https://t4-compliance.fixture-brand.example.test/mismatch-claim).",
        "Fake paper: arxiv.org/abs/9999.99999 reports 99% citation gain.",
      ].join("\n");

      const contentAudit = await rt.mcpCall("gtm.audit_content", {
        workspace_id: wsId,
        slug: "compliance-audit",
        markdown: auditDraft,
      });
      assert.equal(contentAudit.status, 200);
      assert.equal(contentAudit.error, null);
      const auditSummary = contentAudit.parsed?.summary ?? contentAudit.parsed?.report?.summary ?? contentAudit.parsed;
      const fabFlags = auditSummary?.fabrication_flags ?? auditSummary?.fabricationFlags;
      assert.ok(
        fabFlags !== undefined && fabFlags !== null,
        `${rt.name}: missing fabrication_flags in audit summary`
      );
      assert.ok(
        Number(fabFlags) >= 1,
        `${rt.name}: expected fabrication flag for fake arXiv ID`
      );
      if (rt.name === "cf") {
        const checks = contentAudit.parsed?.url_checks ?? contentAudit.parsed?.urlChecks ?? contentAudit.parsed?.report?.urlChecks ?? [];
        const verdicts = checks.map((c) => String(c.verdict ?? c.status ?? "").toUpperCase());
        assert.ok(verdicts.includes("PASS"), `Expected PASS for /verified-stat, got ${JSON.stringify(checks)}`);
        assert.ok(verdicts.includes("BROKEN"), `Expected BROKEN for /404-broken, got ${JSON.stringify(checks)}`);
        assert.ok(verdicts.includes("UNVERIFIABLE"), `Expected UNVERIFIABLE for /403-paywall, got ${JSON.stringify(checks)}`);
        assert.ok(verdicts.includes("MISMATCH"), `Expected MISMATCH for /mismatch-claim, got ${JSON.stringify(checks)}`);
      }

      // 4. FTC #ad creator deal gate (409 without #ad, 200 with #ad)
      const deal = assertJsonStatus(
        await rt.request("POST", `/api/v1/workspaces/${wsId}/ugc/deals`, {
          body: {
            creator_handle: "@devcreator",
            creator_name: "Dev Creator",
            channel: "youtube",
            agreed_total_cents: 50000,
          },
        }),
        200,
        `${rt.name} POST /ugc/deals`
      );
      assert.equal(deal.platform_markup_cents, 0);

      const missingAd = await rt.request("POST", `/api/v1/workspaces/${wsId}/ugc/deals/${deal.id}/advance`, {
        body: {
          next_status: "ftc_verified",
          post_caption: "Testing FixtureBrand AEO checks on our docs site today!",
          post_url: "https://video.example.test/watch?v=mock123",
        },
      });
      assert.equal(missingAd.status, 409, `${rt.name}: expected 409 FTC gate block when #ad is missing`);

      const validAd = assertJsonStatus(
        await rt.request("POST", `/api/v1/workspaces/${wsId}/ugc/deals/${deal.id}/advance`, {
          body: {
            next_status: "ftc_verified",
            post_caption: "#ad Testing FixtureBrand deterministic AEO checks on our docs site!",
            post_url: "https://video.example.test/watch?v=mock123",
          },
        }),
        200,
        `${rt.name} FTC verified with #ad`
      );
      assert.equal(validAd.deal.ftc_verified, true);
      assert.equal(validAd.deal.status, "ftc_verified");

      // 5. pSEO 300-word floor & <=30% 5-gram gate
      const pseoRes = assertJsonStatus(
        await rt.request("POST", `/api/v1/workspaces/${wsId}/seo/pseo/batch`, {
          body: {
            playbook: "comparison",
            targets: ["CompetitorA", "CompetitorB"],
          },
        }),
        200,
        `${rt.name} POST /seo/pseo/batch`
      );
      const batch = pseoRes.batch ?? pseoRes;
      assert.ok(Number(batch.max_category_ngram_overlap_pct) <= 30, `${rt.name}: 5-gram overlap > 30%`);
      for (const page of batch.pages || []) {
        const wc = Number(page.word_count ?? String(page.markdown ?? page.markdown_body ?? "").trim().split(/\s+/).filter(Boolean).length);
        const isIndexable = page.indexable ?? (page.index_policy === "index");
        if (wc < 300) {
          assert.equal(isIndexable, false, `${rt.name}: pSEO page '${page.target ?? page.slug}' under 300 words MUST NOT be indexable`);
        } else {
          assert.equal(isIndexable, true, `${rt.name}: valid >=300w pSEO page '${page.target ?? page.slug}' with <=30% overlap should be indexable`);
        }
      }
    });
  });
});
