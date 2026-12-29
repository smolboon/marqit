import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { assertJsonStatus } from "../lib/assertions.mjs";
import { createDualRuntimeHarness } from "../lib/harness.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const AUDIT_SITE_DIR = path.resolve(__dirname, "../fixtures/audit-site");

function buildBrokenRescueRoutes() {
  const origin = "https://broken-rescue.example.test";
  const brokenHome = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Broken Rescue App</title><meta name="robots" content="noindex, nofollow"></head>
<body><div id="app"></div><h4>Skipped Headings</h4><p>JavaScript app shell only.</p></body>
</html>`;
  return {
    [`${origin}/`]: { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" }, body: brokenHome },
    [`${origin}/robots.txt`]: {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      body: "User-agent: OAI-SearchBot\nDisallow: /\n\nUser-agent: PerplexityBot\nDisallow: /\n\nUser-agent: GPTBot\nDisallow: /\n",
    },
    [`${origin}/llms.txt`]: { status: 404, headers: { "Content-Type": "text/plain" }, body: "Not Found" },
    [`${origin}/.well-known/llms.txt`]: { status: 404, headers: { "Content-Type": "text/plain" }, body: "Not Found" },
    [`${origin}/llms-full.txt`]: { status: 404, headers: { "Content-Type": "text/plain" }, body: "Not Found" },
    [`${origin}/feed.xml`]: { status: 404, headers: { "Content-Type": "text/plain" }, body: "Not Found" },
    [`${origin}/sitemap.xml`]: { status: 404, headers: { "Content-Type": "text/plain" }, body: "Not Found" },
  };
}

describe("Tier 4 Scenario 2: Broken AEO Site Rescue (16-check/142-pt -> Improve -> Re-Audit Uplift)", () => {
  let harness;

  before(async () => {
    harness = await createDualRuntimeHarness({
      mockOriginOptions: { extraRoutes: buildBrokenRescueRoutes() },
    });
  });

  after(async () => {
    if (harness) {
      await harness.close();
    }
  });

  it("diagnoses broken site w/ rational veto & PartialTechnicalOnly, generates multi-framework P1-P4 PR diffs, and verifies re-audit uplift", async () => {
    const fixedHtml = fs.readFileSync(path.join(AUDIT_SITE_DIR, "index.html"), "utf8");
    const fixedRobots = fs.readFileSync(path.join(AUDIT_SITE_DIR, "robots.txt"), "utf8");
    const fixedLlms = fs.readFileSync(path.join(AUDIT_SITE_DIR, "llms.txt"), "utf8");
    const fixedLlmsFull = fs.readFileSync(path.join(AUDIT_SITE_DIR, "llms-full.txt"), "utf8");
    const fixedFeed = fs.readFileSync(path.join(AUDIT_SITE_DIR, "feed.xml"), "utf8");

    // 1. CF live crawl of broken-rescue.example.test vs rescued t4-rescued.fixture-brand.example.test
    const cfWsId = await harness.cf.createWorkspace("https://t4-rescued.fixture-brand.example.test");
    const cfBroken = await harness.cf.mcpCall("gtm.audit_website_aeo_16", {
      workspace_id: cfWsId,
      url: "https://broken-rescue.example.test/",
    });
    assert.equal(cfBroken.status, 200);
    assert.equal(cfBroken.error, null);
    assert.equal(String(cfBroken.parsed?.score_state || "").toUpperCase(), "PARTIAL_TECHNICAL_ONLY");
    assert.equal(cfBroken.parsed?.advisory, true);
    assert.ok((cfBroken.parsed?.vetoes || []).length >= 1, "Expected rational vetoes on broken site");

    const cfRescued = await harness.cf.mcpCall("gtm.audit_website_aeo_16", {
      workspace_id: cfWsId,
      url: "https://t4-rescued.fixture-brand.example.test/",
    });
    assert.equal(cfRescued.status, 200);
    assert.equal(cfRescued.error, null);
    assert.equal(String(cfRescued.parsed?.score_state || "").toUpperCase(), "PARTIAL_TECHNICAL_ONLY");
    assert.equal((cfRescued.parsed?.vetoes || []).length, 0, "Expected rational vetoes cleared on rescued site");
    assert.ok(
      Number(cfRescued.parsed?.technical_score) > Number(cfBroken.parsed?.technical_score),
      `Expected rescued technical_score (${cfRescued.parsed?.technical_score}) > broken (${cfBroken.parsed?.technical_score})`
    );

    // 2. Both Rust & CF run P1-P4 remediation across frameworks and verify 16-check/142-pt deterministic uplift + rubric grading
    await harness.forEachRuntime(async (rt) => {
      const wsId = rt.name === "cf" ? cfWsId : await rt.createWorkspace();

      const brokenAudit = await rt.mcpCall("gtm.audit_website_aeo_16", {
        workspace_id: wsId,
        domain: "broken-rescue.example.test",
        base_url: "https://broken-rescue.example.test",
        robots_txt: "User-agent: OAI-SearchBot\nDisallow: /\nUser-agent: GPTBot\nDisallow: /\n",
        pages: [
          {
            url: "https://broken-rescue.example.test/",
            status_code: 200,
            html: "<!doctype html><html><head><title>Broken</title></head><body><div id='app'></div><h4>Thin</h4></body></html>",
          },
        ],
      });
      assert.equal(brokenAudit.status, 200);
      assert.equal(brokenAudit.error, null);
      assert.equal(Number(brokenAudit.parsed?.foundationalMax ?? brokenAudit.parsed?.foundational_max), 142);
      assert.equal(String(brokenAudit.parsed?.score_state || "").toUpperCase(), "PARTIAL_TECHNICAL_ONLY");
      assert.ok((brokenAudit.parsed?.vetoes || []).length >= 1, `${rt.name}: expected rational veto`);

      // Stage improve-aeo-geo CodePrDraft card and test 3 frameworks (Next.js App Router, Astro, WordPress)
      const cardRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/improve-aeo-geo/run`);
      const card = assertJsonStatus(cardRes, 200, `${rt.name} skill improve-aeo-geo`);
      assert.equal(card.dispatch_mode, "code_pr_draft");

      for (const framework of ["next_js_app_router", "astro", "word_press"]) {
        const rem = await rt.mcpCall("gtm.improve_aeo_geo", {
          workspace_id: wsId,
          domain: "t4-rescued.fixture-brand.example.test",
          brand_name: "FixtureBrand",
          framework,
          include_training_opt_out: true,
        });
        assert.equal(rem.status, 200);
        assert.equal(rem.error, null);
        const dump = JSON.stringify(rem.parsed);
        assert.match(dump, /llms\.txt/i);
        assert.match(dump, /\.well-known\/llms\.txt/i);
        assert.match(dump, /llms-full\.txt/i);
        assert.match(dump, /OAI-SearchBot/i);
        assert.match(dump, /GPTBot/i);
        assert.match(dump, /lastmod/i);
      }

      // Re-audit remediated site (both keyless PartialTechnicalOnly and w/ rubric -> A/A+ grade)
      const rescuedKeyless = await rt.mcpCall("gtm.audit_website_aeo_16", {
        workspace_id: wsId,
        domain: "t4-rescued.fixture-brand.example.test",
        base_url: "https://t4-rescued.fixture-brand.example.test",
        robots_txt: fixedRobots,
        llms_txt: fixedLlms,
        well_known_llms_txt: fixedLlms,
        llms_full_txt: fixedLlmsFull,
        rss_feed: fixedFeed,
        pages: [{ url: "https://t4-rescued.fixture-brand.example.test/", status_code: 200, html: fixedHtml }],
      });
      assert.equal(rescuedKeyless.status, 200);
      assert.equal(rescuedKeyless.error, null);
      assert.equal(String(rescuedKeyless.parsed?.score_state || "").toUpperCase(), "PARTIAL_TECHNICAL_ONLY");
      assert.equal((rescuedKeyless.parsed?.vetoes || []).length, 0);

      const bPts = Number(brokenAudit.parsed?.foundationalEarned ?? brokenAudit.parsed?.foundational_earned ?? 0);
      const rPts = Number(rescuedKeyless.parsed?.foundationalEarned ?? rescuedKeyless.parsed?.foundational_earned ?? 0);
      assert.ok(rPts > bPts, `${rt.name}: expected rescued points (${rPts}) > broken (${bPts})`);

      // Optional 6-dim rubric evaluation upgrades score_state to SCORED with A-tier grade
      const rescuedScored = await rt.mcpCall("gtm.audit_website_aeo_16", {
        workspace_id: wsId,
        domain: "t4-rescued.fixture-brand.example.test",
        base_url: "https://t4-rescued.fixture-brand.example.test",
        robots_txt: fixedRobots,
        llms_txt: fixedLlms,
        well_known_llms_txt: fixedLlms,
        llms_full_txt: fixedLlmsFull,
        rss_feed: fixedFeed,
        pages: [{ url: "https://t4-rescued.fixture-brand.example.test/", status_code: 200, html: fixedHtml }],
        llm_rubric: {
          dimensions: [
            {
              dimension: "Answer Readiness",
              score: 5,
              rationale: "Direct answer block appears in the opening section with clear summary framing.",
            },
            {
              dimension: "Quotability",
              score: 4,
              rationale: "Contains self-contained factual claims and concise definition sentences.",
            },
            {
              dimension: "Evidence Density",
              score: 5,
              rationale: "Cites benchmark sample sizes, specific metrics, and verifiable source links.",
            },
            {
              dimension: "Content Depth",
              score: 4,
              rationale: "Covers implementation steps, crawler configuration, and schema requirements.",
            },
            {
              dimension: "Freshness",
              score: 5,
              rationale: "Includes 2026 publication metadata and up-to-date AI bot directives.",
            },
            {
              dimension: "Structural Clarity",
              score: 5,
              rationale: "Uses clean single H1, logical H2/H3 hierarchy, and valid Schema.org JSON-LD.",
            },
          ],
        },
      });
      assert.equal(rescuedScored.status, 200);
      assert.equal(rescuedScored.error, null);
      assert.equal(String(rescuedScored.parsed?.score_state || "").toUpperCase(), "SCORED");
      const grade = rescuedScored.parsed?.letterGrade ?? rescuedScored.parsed?.letter_grade ?? "";
      assert.match(grade, /^A/, `${rt.name}: expected A/A+ grade after full rescue, got '${grade}'`);
    });
  });
});
