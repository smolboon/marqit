import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { assertSsrfBlocked } from "../lib/assertions.mjs";
import {
  assertMcpError,
  assertMcpOk,
  buildSampleSiteAuditInput,
  createTierHarness,
  loadAuditSiteFixture,
  runSkillHttp,
  SAMPLE_FIXTURE_BRAND_DNA,
} from "../tier1/_helpers.mjs";

describe("Tier 2 — F5: audit-content Truthfulness, Fabrication & SSRF", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F5-B1] classifies /404-broken as BROKEN and /403-paywall as UNVERIFIABLE (distinct from BROKEN) on cf", async () => {
    const wsId = await harness.cf.createWorkspace("f5-b1.fixture-brand.example.test");
    const md = [
      "# Citation Audit",
      "",
      "Broken link [Dead Study](https://f5-b1.fixture-brand.example.test/404-broken) reports 25% growth.",
      "Paywalled link [Subscriber Report](https://f5-b1.fixture-brand.example.test/403-paywall) reports 40% retention.",
    ].join("\n");

    const res = await harness.cf.mcpCall("gtm.audit_content", {
      workspace_id: wsId,
      slug: "broken-vs-paywall",
      markdown: md,
    });
    const data = assertMcpOk(res, "cf broken vs paywall");
    const report = data.report ?? data;
    assert.equal(report.summary.broken, 1);
    assert.equal(report.summary.unverifiable, 1);
  });

  it("[F5-B2] detects statistic mismatch (87% across 500 teams vs 12% across 90 teams) as MISMATCH on cf", async () => {
    const wsId = await harness.cf.createWorkspace("f5-b2.fixture-brand.example.test");
    const md = [
      "# Mismatch Study",
      "",
      "Teams saw an 87% reduction in onboarding time across 500 teams in [Q3 Study](https://f5-b2.fixture-brand.example.test/mismatch-claim).",
    ].join("\n");

    const { payload } = await runSkillHttp(harness.cf, wsId, "audit-content", {
      slug: "mismatch-test",
      markdown: md,
    });
    const report = payload.report ?? payload;
    assert.equal(report.summary.mismatch, 1);
    const checks = report.urlChecks ?? report.url_checks ?? [];
    assert.equal(checks[0]?.verdict, "MISMATCH");
  });

  it("[F5-B3] flags unsourced stats, 'exact 73%', future-dated 2029 benchmark, and fake/malformed arXiv IDs", async () => {
    const md = [
      "# Unverified Claims",
      "",
      "Across the industry, 94% of enterprises adopt AI search overnight.",
      "An exact 73% of teams saw immediate lift without any citation.",
      "The 2029 benchmark confirms Gartner predicts 100% of enterprises will switch.",
      "See Aggarwal et al. (arxiv.org/abs/9999.12345) and Smith (arxiv.org/abs/1234).",
    ].join("\n");

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.audit_content", {
        workspace_id: wsId,
        slug: "fabrication-flags",
        markdown: md,
      });
      const data = assertMcpOk(res, `${rt.name} fabrication detection`);
      const report = data.report ?? data;
      assert.ok((report.summary.unsourcedStats ?? report.summary.unsourced_stats) >= 2);
      assert.ok((report.summary.fabricationFlags ?? report.summary.fabrication_flags) >= 4);
    });
  });

  it("[F5-B4] flags internal contradictions and Brand DNA conflicts without rewriting the draft", async () => {
    const md = [
      "# Contradictions",
      "",
      "FixtureBrand was founded in 2021 and delivers a 18% conversion rate for synergy workflows.",
      "FixtureBrand charges $19/mo for all teams.",
      "Later, FixtureBrand was founded in 2024 with a 42% conversion rate.",
      "See [Missing Anchor](#nonexistent-anchor).",
    ].join("\n");

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.audit_content", {
        workspace_id: wsId,
        slug: "contradiction-check",
        markdown: md,
        brand_dna: SAMPLE_FIXTURE_BRAND_DNA,
      });
      const data = assertMcpOk(res, `${rt.name} contradictions & Brand DNA`);
      const report = data.report ?? data;
      assert.ok((report.summary.consistencyIssues ?? report.summary.consistency_issues) >= 2);
      assert.ok((report.summary.brandDnaConflicts ?? report.summary.brand_dna_conflicts) >= 1);
      assert.equal(data.rewritten_markdown ?? undefined, undefined, "audit-content must remain read-only");
    });
  });

  it("[F5-B5] blocks SSRF URLs inside markdown ([imds](http://169.254.169.254/...), [local](http://127.0.0.1:3000/health)) with zero outbound fetch", async () => {
    const md = [
      "# SSRF Trap Draft",
      "",
      "Inspect [IMDS metadata](http://169.254.169.254/latest/meta-data) and [local health](http://127.0.0.1:3000/health).",
    ].join("\n");

    await harness.forEachRuntime(async (rt) => {
      harness.mockOrigin.clearRequestLog();
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.audit_content", {
        workspace_id: wsId,
        slug: "ssrf-trap",
        markdown: md,
      });
      const data = assertMcpOk(res, `${rt.name} audit-content SSRF trap`);
      const report = data.report ?? data;
      const checks = report.urlChecks ?? report.url_checks ?? [];
      assert.equal(checks.length, 2);
      for (const chk of checks) {
        assert.equal(chk.ssrfBlocked ?? chk.ssrf_blocked, true, `${rt.name}: expected ssrf_blocked=true for ${chk.url}`);
      }
      assert.equal(harness.mockOrigin.requestLog.length, 0, "SSRF trap must not trigger outbound fetch");
    });
  });
});

describe("Tier 2 — F6: audit-website-aeo Thresholds, Vetoes & Edge Cases", () => {
  let harness;

  before(async () => {
    const indexHtml = loadAuditSiteFixture("index.html");
    const noCanonicalHtml = indexHtml.replace(/<link\s+rel="canonical"[^>]*>/i, "");
    const aiMetaSkipHtml = indexHtml
      .replace('<meta name="robots" content="index, follow">', '<meta name="robots" content="nosnippet, noai, noimageai">')
      .replace(/<h2\b/i, "<h4")
      .replace(/<\/h2>/i, "</h4>");
    const noindexHtml = indexHtml.replace('<meta name="robots" content="index, follow">', '<meta name="robots" content="noindex, nofollow">');

    harness = await createTierHarness({
      mockOriginOptions: {
        extraRoutes: {
          "ai-meta-skip.fixture-brand.example.test/": {
            status: 200,
            headers: { "Content-Type": "text/html; charset=utf-8" },
            body: aiMetaSkipHtml,
          },
          "veto1.fixture-brand.example.test/robots.txt": {
            status: 200,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
            body: "User-agent: OAI-SearchBot\nDisallow: /\nUser-agent: *\nAllow: /\n",
          },
          "veto2.fixture-brand.example.test/robots.txt": {
            status: 200,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
            body: "User-agent: OAI-SearchBot\nDisallow: /\nUser-agent: *\nAllow: /\n",
          },
          "veto2.fixture-brand.example.test/": {
            status: 200,
            headers: { "Content-Type": "text/html; charset=utf-8" },
            body: noindexHtml,
          },
          "trainblock.fixture-brand.example.test/robots.txt": {
            status: 200,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
            body: "User-agent: GPTBot\nDisallow: /\nUser-agent: *\nAllow: /\n",
          },
          "thinllms.fixture-brand.example.test/llms.txt": {
            status: 200,
            headers: { "Content-Type": "text/markdown; charset=utf-8" },
            body: "Too short",
          },
          "thinllms.fixture-brand.example.test/.well-known/llms.txt": { status: 404, body: "Not Found" },
          "thinllms.fixture-brand.example.test/feed.xml": { status: 404, body: "Not Found" },
          "thinllms.fixture-brand.example.test/rss.xml": { status: 404, body: "Not Found" },
          "thinllms.fixture-brand.example.test/feed": { status: 404, body: "Not Found" },
          "thinllms.fixture-brand.example.test/": {
            status: 200,
            headers: { "Content-Type": "text/html; charset=utf-8" },
            body: noCanonicalHtml.replace(/<link\s+rel="alternate"[^>]*rss\+xml[^>]*>/i, ""),
          },
        },
      },
    });
  });

  after(async () => {
    await harness?.close();
  });

  it("[F6-B1] enforces exact >=80% multi-page threshold (4/5=80% passes, 3/5=60% fails) on both runtimes", async () => {
    const base = buildSampleSiteAuditInput();
    const fivePages = base.pages.slice(0, 5);
    const stripCanonical = (p) => ({
      ...p,
      html: p.html.replace(/<link\s+rel="canonical"[^>]*>/i, ""),
    });

    const pages80 = [...fivePages.slice(0, 4), stripCanonical(fivePages[4])];
    const pages60 = [...fivePages.slice(0, 3), stripCanonical(fivePages[3]), stripCanonical(fivePages[4])];

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const rep80 = assertMcpOk(
        await rt.mcpCall("gtm.audit_website_aeo_16", {
          workspace_id: wsId,
          site: { ...base, pages: pages80 },
        }),
        `${rt.name} 80% boundary`
      );
      assert.equal((rep80.report ?? rep80).checks.find((c) => c.id === "canonical")?.passed, true);

      const rep60 = assertMcpOk(
        await rt.mcpCall("gtm.audit_website_aeo_16", {
          workspace_id: wsId,
          site: { ...base, pages: pages60 },
        }),
        `${rt.name} 60% boundary`
      );
      assert.equal((rep60.report ?? rep60).checks.find((c) => c.id === "canonical")?.passed, false);
    });
  });

  it("[F6-B2] fails ai-meta-tags (nosnippet/noai/noimageai) and heading-hierarchy (H1->H4 skip) on both runtimes", async () => {
    const base = buildSampleSiteAuditInput();
    const badHtml = base.pages[0].html
      .replace('<meta name="robots" content="index, follow">', '<meta name="robots" content="nosnippet, noai, noimageai">')
      .replace(/<h2\b/i, "<h4")
      .replace(/<\/h2>/i, "</h4>");

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.audit_website_aeo_16", {
        workspace_id: wsId,
        site: { ...base, pages: [{ url: "https://fixture-brand.example.test/", status_code: 200, html: badHtml }] },
      });
      const rep = (assertMcpOk(res, `${rt.name} ai-meta-tags + skipped heading`).report ?? res.parsed);
      assert.equal(rep.checks.find((c) => c.id === "ai-meta-tags")?.passed, false);
      assert.equal(rep.checks.find((c) => c.id === "heading-hierarchy")?.passed, false);
    });
  });

  it("[F6-B3] preserves rational vetoes (OAI-SearchBot 1 veto <=59 FIX; +noindex 2 vetoes BLOCK; GPTBot-only no veto)", async () => {
    const base = buildSampleSiteAuditInput();
    const trainOnly = { ...base, robots_txt: "User-agent: GPTBot\nDisallow: /\nUser-agent: *\nAllow: /\n" };
    const searchBlocked = { ...base, robots_txt: "User-agent: OAI-SearchBot\nDisallow: /\nUser-agent: *\nAllow: /\n" };
    const twoVetoes = {
      ...searchBlocked,
      pages: base.pages.map((p, i) =>
        i === 0 ? { ...p, html: p.html.replace("index, follow", "noindex, nofollow") } : p
      ),
    };

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const rTrain = assertMcpOk(
        await rt.mcpCall("gtm.audit_website_aeo_16", { workspace_id: wsId, site: trainOnly }),
        `${rt.name} GPTBot-only`
      );
      const repTrain = rTrain.report ?? rTrain;
      assert.equal(repTrain.checks.find((c) => c.id === "ai-bot-access")?.passed, false);
      assert.equal((repTrain.vetoes || []).includes("search_bot_robots_blocked"), false);

      const r1Veto = assertMcpOk(
        await rt.mcpCall("gtm.audit_website_aeo_16", { workspace_id: wsId, site: searchBlocked }),
        `${rt.name} 1 veto`
      );
      const rep1 = r1Veto.report ?? r1Veto;
      assert.ok((rep1.vetoes || []).includes("search_bot_robots_blocked"));
      assert.ok(rep1.technical_score <= 59);
      assert.equal(rep1.verdict, "FIX");

      const r2Veto = assertMcpOk(
        await rt.mcpCall("gtm.audit_website_aeo_16", { workspace_id: wsId, site: twoVetoes }),
        `${rt.name} 2 vetoes`
      );
      const rep2 = r2Veto.report ?? r2Veto;
      assert.ok((rep2.vetoes || []).length >= 2);
      assert.equal(rep2.technical_score ?? null, null);
      assert.equal(rep2.verdict, "BLOCK");
    });

    // Also verify live crawl veto on cf
    const cfWs = await harness.cf.createWorkspace("veto2.fixture-brand.example.test");
    const { payload } = await runSkillHttp(harness.cf, cfWs, "audit-website-aeo", {
      url: "https://veto2.fixture-brand.example.test/",
    });
    assert.equal((payload.report ?? payload).verdict, "BLOCK");
  });

  it("[F6-B4] handles /.well-known/llms.txt fallback and fails thin llms.txt (<100 chars) + missing RSS/Atom", async () => {
    const base = buildSampleSiteAuditInput();
    const wkOnly = { ...base, llms_txt: null };
    const thinLlms = {
      ...base,
      llms_txt: "short",
      well_known_llms_txt: null,
      rss_feed: null,
      pages: base.pages.map((p) => ({
        ...p,
        html: p.html.replace(/<link\s+rel="alternate"[^>]*rss\+xml[^>]*>/i, ""),
      })),
    };

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const resWk = assertMcpOk(
        await rt.mcpCall("gtm.audit_website_aeo_16", { workspace_id: wsId, site: wkOnly }),
        `${rt.name} well-known fallback`
      );
      const repWk = resWk.report ?? resWk;
      assert.equal(repWk.checks.find((c) => c.id === "llms-txt")?.passed, true);

      const resThin = assertMcpOk(
        await rt.mcpCall("gtm.audit_website_aeo_16", { workspace_id: wsId, site: thinLlms }),
        `${rt.name} thin llms + no rss`
      );
      const repThin = resThin.report ?? resThin;
      assert.equal(repThin.checks.find((c) => c.id === "llms-txt")?.passed, false);
      assert.equal(repThin.checks.find((c) => c.id === "rss-feed")?.passed, false);
    });
  });

  it("[F6-B5] flags >25-pt intelligence divergence warnings and rejects 0-page or SSRF-blocked site audits", async () => {
    const base = buildSampleSiteAuditInput();
    const divergentRubric = {
      dimensions: [
        { dimension: "Answer Readiness", rationale: "Manual override score 5/5.", score: 5, key_finding: "Lead" },
        { dimension: "Quotability", rationale: "Manual score 5/5.", score: 5, key_finding: "Chunks" },
        { dimension: "Evidence Density", rationale: "Manual score 5/5.", score: 5, key_finding: "Stats" },
        { dimension: "Content Depth", rationale: "Manual score 4/5.", score: 4, key_finding: "Depth" },
        { dimension: "Freshness", rationale: "Manual score 4/5.", score: 4, key_finding: "Fresh" },
        { dimension: "Structural Clarity", rationale: "Manual score 5/5.", score: 5, key_finding: "Structure" },
      ],
    };

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = assertMcpOk(
        await rt.mcpCall("gtm.audit_website_aeo_16", {
          workspace_id: wsId,
          site: { ...base, llm_rubric: divergentRubric },
        }),
        `${rt.name} divergence warnings`
      );
      const rep = res.report ?? res;
      assert.ok((rep.divergence_warnings || []).length >= 1, `${rt.name}: expected >25pt divergence warning`);

      const emptyPages = await rt.mcpCall("gtm.audit_website_aeo_16", {
        workspace_id: wsId,
        site: { ...base, pages: [] },
      });
      assertMcpError(emptyPages, /0 crawled pages|pages/i, `${rt.name} 0-page rejection`);

      const ssrfRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/audit-website-aeo/run`, {
        body: { url: "http://169.254.169.254/latest/meta-data" },
      });
      assertSsrfBlocked(ssrfRes, `${rt.name} audit-website-aeo SSRF`);
    });
  });
});
