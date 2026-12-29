import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { assertJsonStatus, assertNoSecretLeaked } from "../lib/assertions.mjs";
import { createDualRuntimeHarness } from "../lib/harness.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONTRACTS_DIR = path.resolve(__dirname, "../fixtures/contracts");

function buildBrokenExtraRoutes() {
  const origin = "https://broken-t3.example.test";
  const thinHtml = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Broken Site</title></head>
<body><h3>Out of order</h3><p>Minimal SPA shell content.</p><div id="root"></div></body>
</html>`;
  return {
    [`${origin}/`]: { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" }, body: thinHtml },
    [`${origin}/robots.txt`]: {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      body: "User-agent: OAI-SearchBot\nDisallow: /\n\nUser-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n",
    },
    [`${origin}/llms.txt`]: { status: 404, headers: { "Content-Type": "text/plain" }, body: "Not Found" },
    [`${origin}/.well-known/llms.txt`]: { status: 404, headers: { "Content-Type": "text/plain" }, body: "Not Found" },
    [`${origin}/llms-full.txt`]: { status: 404, headers: { "Content-Type": "text/plain" }, body: "Not Found" },
    [`${origin}/feed.xml`]: { status: 404, headers: { "Content-Type": "text/plain" }, body: "Not Found" },
    [`${origin}/sitemap.xml`]: { status: 404, headers: { "Content-Type": "text/plain" }, body: "Not Found" },
  };
}

describe("Tier 3 Pairwise: AEO Audit, Remediation, Resource Pages, GitHub PR & pSEO", () => {
  let harness;

  before(async () => {
    harness = await createDualRuntimeHarness({
      mockOriginOptions: { extraRoutes: buildBrokenExtraRoutes() },
    });
  });

  after(async () => {
    if (harness) {
      await harness.close();
    }
  });

  it("pairs write-seo-geo-content -> build-resource-pages (/resources/* CodePrDraft across frameworks)", async () => {
    const planCsv = fs.readFileSync(path.join(CONTRACTS_DIR, "plan.valid.csv"), "utf8");
    const sampleArticles = [
      {
        slug: "robots-llms-txt",
        subsection: "guides",
        priority: "p1",
        title: "How to Configure robots.txt and llms.txt for AI Crawlers",
        description: "Step-by-step split-policy robots.txt and llms.txt setup guide.",
        published_at: "2026-12-15",
        author: "Marqit Engineering",
        body_markdown: "## Direct Answer\n\nConfigure split-policy crawler rules and /llms.txt.\n\n## Implementation\n\nServe static files at root and /.well-known/.",
      },
      {
        slug: "fixturebrand-vs-seo-crawlers",
        subsection: "comparisons",
        priority: "p2",
        title: "FixtureBrand vs Legacy SEO Crawlers for GEO",
        description: "16-check deterministic AEO audit comparison.",
        published_at: "2026-12-16",
        author: "Marqit Engineering",
        body_markdown: "## Direct Answer\n\nFixtureBrand audits 14 AI bots and Schema.org graphs deterministically.",
      },
      {
        slug: "what-is-geo",
        subsection: "learn",
        priority: "p2",
        title: "What Is Generative Engine Optimization (GEO)?",
        description: "Foundational definition of GEO and citation readiness.",
        published_at: "2026-12-17",
        author: "Marqit Engineering",
        body_markdown: "## Direct Answer\n\nGEO optimizes structured answers for AI retrieval engines.",
      },
      {
        slug: "ai-citation-benchmark",
        subsection: "blog",
        priority: "p3",
        title: "2026 AI Citation Benchmark Across 1,240 SaaS Domains",
        description: "Empirical benchmark of FAQPage schema and answer blocks.",
        published_at: "2026-12-18",
        author: "Marqit Engineering",
        body_markdown: "## Direct Answer\n\nStructured pages earned 38% more citations across 1,240 domains.",
      },
    ];

    await harness.forEachRuntime(async (rt) => {
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t3-resources.fixture-brand.example.test")
          : await rt.createWorkspace();

      // Stage write-seo-geo-content card first
      const writeCardRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/write-seo-geo-content/run`);
      assertJsonStatus(writeCardRes, 200, `${rt.name} skill write-seo-geo-content`);

      // Stage build-resource-pages CodePrDraft card
      const resCardRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/build-resource-pages/run`);
      const resCard = assertJsonStatus(resCardRes, 200, `${rt.name} skill build-resource-pages`);
      assert.equal(resCard.skill_slug, "build-resource-pages");
      assert.equal(resCard.dispatch_mode, "code_pr_draft");

      // Exercise multi-framework /resources/* bundle generation via MCP
      for (const framework of ["next_js_app_router", "astro"]) {
        const resMcp = await rt.mcpCall("gtm.build_resource_pages", {
          workspace_id: wsId,
          domain: "t3-resources.fixture-brand.example.test",
          brand_name: "FixtureBrand",
          framework,
          plan_csv: planCsv,
          articles: sampleArticles,
        });
        assert.equal(resMcp.status, 200);
        assert.equal(resMcp.error, null, `${rt.name} gtm.build_resource_pages (${framework}) error: ${JSON.stringify(resMcp.error)}`);

        const routes = resMcp.parsed?.routes_generated ?? [];
        assert.ok(routes.includes("/resources"), `${rt.name}: missing /resources hub route`);
        for (const sub of ["learn", "guides", "blog", "comparisons"]) {
          assert.ok(routes.includes(`/resources/${sub}`), `${rt.name}: missing /resources/${sub} listing route`);
        }

        const rendered = resMcp.parsed?.rendered_pages ?? [];
        const hubPage = rendered.find((p) => p.route === "/resources");
        assert.ok(hubPage, `${rt.name}: missing rendered /resources page`);
        const articlePage = rendered.find((p) => p.route === "/resources/guides/robots-llms-txt");
        assert.ok(articlePage, `${rt.name}: missing /resources/guides/robots-llms-txt page`);
        assert.match(articlePage.html, /breadcrumbs|BreadcrumbList/i, `${rt.name}: missing breadcrumbs`);
        assert.match(articlePage.html, /application\/ld\+json/i, `${rt.name}: missing JSON-LD`);
        assert.match(articlePage.html, /toc|table-of-contents|Direct Answer/i, `${rt.name}: missing TOC/content`);
        assert.match(articlePage.html, /related/i, `${rt.name}: missing related cards section`);

        const files = resMcp.parsed?.pr_draft?.files ?? resMcp.parsed?.code_pr_draft?.files ?? resMcp.parsed?.files ?? [];
        assert.ok(
          Array.isArray(files) ? files.length >= 2 : Object.keys(files).length >= 2,
          `${rt.name}: expected CodePrDraft file diffs for ${framework}`
        );
      }
    });
  });

  it("pairs audit-website-aeo (broken) -> improve-aeo-geo (P1-P4) -> re-audit score delta & PartialTechnicalOnly", async () => {
    // 1. CF runs live HTTP crawl on broken-t3.example.test, then remediates, then re-audits t3-fixed.fixture-brand.example.test
    const cfWsId = await harness.cf.createWorkspace("https://t3-aeo-rescue.fixture-brand.example.test");
    const brokenAuditCf = await harness.cf.mcpCall("gtm.audit_website_aeo_16", {
      workspace_id: cfWsId,
      url: "https://broken-t3.example.test/",
    });
    assert.equal(brokenAuditCf.status, 200);
    assert.equal(brokenAuditCf.error, null, `cf broken audit error: ${JSON.stringify(brokenAuditCf.error)}`);

    const bScoreCf = Number(brokenAuditCf.parsed?.technical_score ?? brokenAuditCf.parsed?.foundationalScore ?? 0);
    const bVetoesCf = brokenAuditCf.parsed?.vetoes ?? [];
    assert.equal(
      String(brokenAuditCf.parsed?.score_state ?? "").toUpperCase(),
      "PARTIAL_TECHNICAL_ONLY",
      "Expected PARTIAL_TECHNICAL_ONLY when keyless"
    );
    assert.ok(bVetoesCf.length >= 1, `Expected rational vetoes on broken site, got ${JSON.stringify(bVetoesCf)}`);

    const fixedAuditCf = await harness.cf.mcpCall("gtm.audit_website_aeo_16", {
      workspace_id: cfWsId,
      url: "https://t3-fixed.fixture-brand.example.test/",
    });
    assert.equal(fixedAuditCf.status, 200);
    assert.equal(fixedAuditCf.error, null);
    const fScoreCf = Number(fixedAuditCf.parsed?.technical_score ?? fixedAuditCf.parsed?.foundationalScore ?? 0);
    const fVetoesCf = fixedAuditCf.parsed?.vetoes ?? [];
    assert.ok(
      fScoreCf > bScoreCf,
      `Expected remediated site score (${fScoreCf}) > broken site score (${bScoreCf})`
    );
    assert.equal(fVetoesCf.length, 0, `Expected 0 vetoes on remediated fixture site, got ${JSON.stringify(fVetoesCf)}`);

    // 2. Both Rust & CF run improve-aeo-geo across multiple frameworks and inline 16-check before/after delta
    const brokenPages = [
      {
        url: "https://broken-t3.example.test/",
        status_code: 200,
        html: "<!doctype html><html><head><title>Broken</title></head><body><h3>Out of order</h3><p>Thin SPA shell.</p></body></html>",
      },
    ];
    const fixedHtml = fs.readFileSync(path.resolve(__dirname, "../fixtures/audit-site/index.html"), "utf8");
    const fixedRobots = fs.readFileSync(path.resolve(__dirname, "../fixtures/audit-site/robots.txt"), "utf8");
    const fixedLlms = fs.readFileSync(path.resolve(__dirname, "../fixtures/audit-site/llms.txt"), "utf8");
    const fixedLlmsFull = fs.readFileSync(path.resolve(__dirname, "../fixtures/audit-site/llms-full.txt"), "utf8");
    const fixedFeed = fs.readFileSync(path.resolve(__dirname, "../fixtures/audit-site/feed.xml"), "utf8");

    await harness.forEachRuntime(async (rt) => {
      const wsId = rt.name === "cf" ? cfWsId : await rt.createWorkspace();

      const auditCardRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/audit-website-aeo/run`);
      assertJsonStatus(auditCardRes, 200, `${rt.name} skill audit-website-aeo`);

      const improveCardRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/improve-aeo-geo/run`);
      const improveCard = assertJsonStatus(improveCardRes, 200, `${rt.name} skill improve-aeo-geo`);
      assert.equal(improveCard.dispatch_mode, "code_pr_draft");

      for (const framework of ["next_js_app_router", "word_press", "astro", "plain_html"]) {
        const impMcp = await rt.mcpCall("gtm.improve_aeo_geo", {
          workspace_id: wsId,
          domain: "t3-aeo-rescue.fixture-brand.example.test",
          brand_name: "FixtureBrand",
          framework,
        });
        assert.equal(impMcp.status, 200);
        assert.equal(impMcp.error, null, `${rt.name} gtm.improve_aeo_geo (${framework}) error`);
        const serialized = JSON.stringify(impMcp.parsed);
        assert.match(serialized, /llms\.txt/i, `${rt.name} (${framework}): missing /llms.txt remediation`);
        assert.match(serialized, /\.well-known\/llms\.txt/i, `${rt.name} (${framework}): missing /.well-known/llms.txt`);
        assert.match(serialized, /robots\.txt/i, `${rt.name} (${framework}): missing robots.txt patch`);
        assert.match(serialized, /lastmod/i, `${rt.name} (${framework}): missing sitemap <lastmod>`);
        assert.match(serialized, /feed\.xml|rss/i, `${rt.name} (${framework}): missing RSS/Atom feed`);
      }

      // Deterministic inline 16-check/142-pt delta check on both runtimes
      const beforeInline = await rt.mcpCall("gtm.audit_website_aeo_16", {
        workspace_id: wsId,
        domain: "broken-t3.example.test",
        base_url: "https://broken-t3.example.test",
        robots_txt: "User-agent: OAI-SearchBot\nDisallow: /\n",
        pages: brokenPages,
      });
      assert.equal(beforeInline.status, 200);
      assert.equal(beforeInline.error, null);
      assert.equal(
        String(beforeInline.parsed?.score_state ?? "").toUpperCase(),
        "PARTIAL_TECHNICAL_ONLY",
        `${rt.name}: keyless 16-check audit must stay PARTIAL_TECHNICAL_ONLY`
      );
      assert.equal(Number(beforeInline.parsed?.foundationalMax ?? beforeInline.parsed?.foundational_max), 142);

      const afterInline = await rt.mcpCall("gtm.audit_website_aeo_16", {
        workspace_id: wsId,
        domain: "t3-fixed.fixture-brand.example.test",
        base_url: "https://t3-fixed.fixture-brand.example.test",
        robots_txt: fixedRobots,
        llms_txt: fixedLlms,
        well_known_llms_txt: fixedLlms,
        llms_full_txt: fixedLlmsFull,
        rss_feed: fixedFeed,
        pages: [{ url: "https://t3-fixed.fixture-brand.example.test/", status_code: 200, html: fixedHtml }],
      });
      assert.equal(afterInline.status, 200);
      assert.equal(afterInline.error, null);

      const bPts = Number(beforeInline.parsed?.foundationalEarned ?? beforeInline.parsed?.foundational_earned ?? 0);
      const aPts = Number(afterInline.parsed?.foundationalEarned ?? afterInline.parsed?.foundational_earned ?? 0);
      assert.ok(aPts > bPts, `${rt.name}: expected post-remediation points (${aPts}) > broken (${bPts})`);
    });
  });

  it("pairs audit-website-aeo + connectors/github/open-pr (keyless dry-run & mocked PR #42 w/ zero secret leak)", async () => {
    const githubCanary = "ghp_t3_canary_github_334455";

    await harness.forEachRuntime(async (rt) => {
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t3-github-pr.fixture-brand.example.test")
          : await rt.createWorkspace();

      // 1. Keyless MCP preview_github_pr
      const previewMcp = await rt.mcpCall("connectors.preview_github_pr", {
        workspace_id: wsId,
        owner: "fixture-brand",
        repo: "site",
        base_branch: "main",
      });
      assert.equal(previewMcp.status, 200);
      assert.equal(previewMcp.error, null, `${rt.name} connectors.preview_github_pr error: ${JSON.stringify(previewMcp.error)}`);
      assert.equal(previewMcp.parsed?.mode, "dry_run_preview");

      // 2. HTTP keyless dry-run
      const dryRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/connectors/github/open-pr`, {
        body: { owner: "fixture-brand", repo: "site", base_branch: "main", dry_run: true },
      });
      const dryJson = assertJsonStatus(dryRes, 200, `${rt.name} github/open-pr dry_run`);
      assert.equal(dryJson.mode, "dry_run_preview");

      // 3. HTTP mocked live PR #42 with BYOK GitHub PAT header (note: CF hits mocked api.github.com; Rust may return mocked/dry-run or live mocked if routed—verify zero secret persistence in all cases!)
      if (rt.name === "cf") {
        const liveRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/connectors/github/open-pr`, {
          headers: { "X-Marqit-Github-Token": githubCanary },
          body: { owner: "fixture-brand", repo: "site", base_branch: "main", dry_run: false },
        });
        const liveJson = assertJsonStatus(liveRes, 200, "cf github/open-pr live mocked");
        assert.equal(liveJson.mode, "live_pr_opened");
        assert.equal(liveJson.pr_number, 42);
        await assertNoSecretLeaked(rt, githubCanary, liveRes);
      } else {
        // On Rust, pass the BYOK header via open-pr dry_run: true (since Rust binary cannot hit Node's mocked globalThis.fetch for api.github.com) and assert zero persistence
        const rustHdrRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/connectors/github/open-pr`, {
          headers: { "X-Marqit-Github-Token": githubCanary },
          body: { owner: "fixture-brand", repo: "site", base_branch: "main", dry_run: true },
        });
        assertJsonStatus(rustHdrRes, 200, "rust github/open-pr with BYOK header");
        await assertNoSecretLeaked(rt, githubCanary, rustHdrRes);
      }
    });
  });

  it("pairs programmatic-seo-factory / seo.compile_pseo_batch 300-word floor & <=30% 5-gram parity", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t3-pseo.fixture-brand.example.test")
          : await rt.createWorkspace();

      const skillRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/programmatic-seo-factory/run`);
      const skillCard = assertJsonStatus(skillRes, 200, `${rt.name} skill programmatic-seo-factory`);
      assert.equal(skillCard.skill_slug, "programmatic-seo-factory");

      const batchHttp = await rt.request("POST", `/api/v1/workspaces/${wsId}/seo/pseo/batch`, {
        body: {
          playbook: "comparison",
          targets: ["Ahrefs", "Semrush", "Screaming Frog"],
        },
      });
      const batchWrap = assertJsonStatus(batchHttp, 200, `${rt.name} POST /seo/pseo/batch`);
      const batch = batchWrap.batch ?? batchWrap;
      assert.ok(Array.isArray(batch.pages) && batch.pages.length === 3, `${rt.name}: expected 3 pSEO pages`);
      for (const page of batch.pages) {
        const wc = Number(page.word_count ?? String(page.markdown ?? page.markdown_body ?? "").trim().split(/\s+/).filter(Boolean).length);
        assert.ok(wc >= 300, `${rt.name}: compiled pSEO page '${page.target ?? page.slug}' must meet 300-word floor, got ${wc}`);
      }
      assert.ok(
        Number(batch.max_category_ngram_overlap_pct) <= 30,
        `${rt.name}: expected max 5-gram overlap <= 30%, got ${batch.max_category_ngram_overlap_pct}`
      );

      // MCP seo.compile_pseo_batch parity check
      const mcpBatch = await rt.mcpCall("seo.compile_pseo_batch", {
        workspace_id: wsId,
        playbook: "alternatives",
        targets: ["Moz", "Majestic"],
      });
      assert.equal(mcpBatch.status, 200);
      assert.equal(mcpBatch.error, null, `${rt.name} MCP seo.compile_pseo_batch error: ${JSON.stringify(mcpBatch.error)}`);
      assert.ok(Number(mcpBatch.parsed?.total_pages) === 2);
      assert.ok(Number(mcpBatch.parsed?.max_category_ngram_overlap_pct) <= 30);
    });
  });
});
