import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { assertJsonStatus } from "../lib/assertions.mjs";
import {
  assertMcpOk,
  createTierHarness,
  runSkillHttp,
  SAMPLE_FIXTURE_BRAND_DNA,
} from "./_helpers.mjs";

const ALL_10_FRAMEWORKS = [
  { id: "next_js_app_router", expectedFile: "app/layout.tsx" },
  { id: "nuxt3", expectedFile: "app.vue" },
  { id: "svelte_kit", expectedFile: "src/routes/+layout.svelte" },
  { id: "astro", expectedFile: "src/layouts/Base.astro" },
  { id: "word_press", expectedFile: "functions.php" },
  { id: "hugo", expectedFile: "layouts/partials/head.html" },
  { id: "jekyll", expectedFile: "_includes/head.html" },
  { id: "eleventy", expectedFile: "_includes/base.njk" },
  { id: "remix", expectedFile: "app/root.tsx" },
  { id: "plain_html", expectedFile: "index.html" },
];

const SAMPLE_RESOURCE_ARTICLES = [
  {
    slug: "aeo-audit-playbook",
    title: "How to Audit Website AEO in 2026",
    title_tag: "How to Audit Website AEO in 2026 | FixtureBrand",
    description:
      "Step-by-step deterministic guide to auditing AI search visibility across 16 technical and content checks.",
    meta_description:
      "Step-by-step deterministic guide to auditing AI search visibility across 16 technical and content checks.",
    url: "/resources/guides/aeo-audit-playbook",
    subsection: "guides",
    section: "resources",
    page_type: "guide",
    primary_keyword: "website aeo audit",
    published_at: "2026-05-20",
    updated_at: "2026-05-24",
    author: "FixtureBrand Research",
    keywords: ["llms.txt", "robots.txt", "json-ld"],
    target_geo_prompts: ["How do I audit my site for AI search citations?"],
    supports: ["aeo-checklist"],
    priority: "p1",
    body_markdown:
      "AEO auditing measures crawlability, structured data, and answer readiness.\n\n## Core Checklist\n\n| Check | Points |\n|---|---:|\n| llms.txt | 10 |\n\n## Frequently Asked Questions\n\n### How fast is an audit?\n\nDeterministic checks run in seconds.",
    embedded_jsonld: [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [] }],
  },
  {
    slug: "aeo-checklist",
    title: "What Is an AEO Checklist?",
    title_tag: "What Is an AEO Checklist? | FixtureBrand",
    description: "Core glossary and checklist for Answer Engine Optimization readiness.",
    meta_description: "Core glossary and checklist for Answer Engine Optimization readiness.",
    url: "/resources/learn/aeo-checklist",
    subsection: "learn",
    section: "resources",
    page_type: "definition",
    primary_keyword: "aeo checklist",
    published_at: "2026-05-18",
    author: "FixtureBrand Research",
    keywords: ["llms.txt"],
    supports: [],
    body_markdown: "An AEO checklist verifies crawler access, manifests, and schema.",
    embedded_jsonld: [],
  },
  {
    slug: "robots-txt-for-ai",
    title: "Robots.txt Configuration for AI Search",
    title_tag: "Robots.txt for AI Search | FixtureBrand",
    description: "Configure split-policy robots.txt for search vs training bots.",
    meta_description: "Configure split-policy robots.txt for search vs training bots.",
    url: "/resources/guides/robots-txt-for-ai",
    subsection: "guides",
    section: "resources",
    page_type: "guide",
    primary_keyword: "robots txt ai",
    published_at: "2026-05-15",
    author: "FixtureBrand Research",
    keywords: ["robots.txt", "json-ld"],
    supports: [],
    body_markdown: "Configure OAI-SearchBot and PerplexityBot access cleanly.",
    embedded_jsonld: [],
  },
  {
    slug: "fixturebrand-vs-legacy",
    title: "FixtureBrand vs Legacy Crawlers",
    title_tag: "FixtureBrand vs Legacy Crawlers | FixtureBrand",
    description: "Side-by-side comparison of deterministic AEO vs legacy crawlers.",
    meta_description: "Side-by-side comparison of deterministic AEO vs legacy crawlers.",
    url: "/resources/comparisons/fixturebrand-vs-legacy",
    subsection: "comparisons",
    section: "resources",
    page_type: "comparison",
    primary_keyword: "aeo comparison",
    published_at: "2026-05-10",
    author: "FixtureBrand Research",
    keywords: ["json-ld"],
    supports: [],
    body_markdown: "Compare 16-check deterministic scoring against generic crawlers.",
    embedded_jsonld: [],
  },
  {
    slug: "2026-benchmark-notes",
    title: "2026 Benchmark Notes",
    title_tag: "2026 Benchmark Notes | FixtureBrand",
    description: "Empirical notes from auditing 1,240 B2B SaaS domains.",
    meta_description: "Empirical notes from auditing 1,240 B2B SaaS domains.",
    url: "/resources/blog/2026-benchmark-notes",
    subsection: "blog",
    section: "resources",
    page_type: "trust",
    primary_keyword: "ai citation benchmark",
    published_at: "2026-05-05",
    author: "FixtureBrand Research",
    keywords: ["benchmark"],
    supports: [],
    body_markdown: "Structured answers lifted citations by 38% across 1,240 domains.",
    embedded_jsonld: [],
  },
];

describe("Tier 1 — F7: improve-aeo-geo (P1-P4 + 10 Frameworks + CodePrDraft)", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F7-T1] generates P1-P4 remediation plan (target_score=80) staged as CodePrDraft via HTTP & MCP", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { card, payload } = await runSkillHttp(rt, wsId, "improve-aeo-geo", {
        framework: "next_js_app_router",
        routes: ["/", "/pricing", "/resources"],
      });
      assert.equal(card.dispatch_mode, "code_pr_draft");
      assert.equal(card.risk_tier, "tier2_gated_external");

      const mcpRes = await rt.mcpCall("gtm.improve_aeo_geo", {
        workspace_id: wsId,
        framework: "next_js_app_router",
        routes: ["/", "/pricing", "/resources"],
      });
      const plan = assertMcpOk(mcpRes, `${rt.name} gtm.improve_aeo_geo`);
      assert.equal(plan.target_score, 80);
      assert.equal(plan.phases?.length, 4);
      const priorities = plan.phases.map((p) => p.priority);
      assert.deepEqual(priorities, ["P1", "P2", "P3", "P4"]);
      assert.equal(plan.pr_draft.dispatch_mode, "code_pr_draft");
      assert.equal(plan.pr_draft.risk_tier, "tier2_gated_external");
      assert.ok(payload || card.preview_markdown);
    });
  });

  it("[F7-T2] emits dual /llms.txt + /.well-known/llms.txt (>100 chars), /llms-full.txt, RSS feed, and sitemap with <lastmod>", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.improve_aeo_geo", {
        workspace_id: wsId,
        framework: "astro",
        routes: ["/", "/pricing", "/guide"],
      });
      const plan = assertMcpOk(res, `${rt.name} dual llms.txt + RSS + sitemap`);
      const filePaths = plan.pr_draft.files.map((f) => f.path);
      assert.ok(filePaths.some((p) => p.endsWith("llms.txt") && !p.includes(".well-known") && !p.includes("full")));
      assert.ok(filePaths.some((p) => p.endsWith(".well-known/llms.txt")));
      assert.ok(filePaths.some((p) => p.endsWith("llms-full.txt")));
      assert.ok(plan.llms_txt.length > 100 && plan.llms_txt.includes("# "));
      assert.ok(plan.well_known_llms_txt.length > 100);
      assert.match(plan.rss_xml, /<(rss|feed)\b/i);
      assert.match(plan.sitemap_xml, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
    });
  });

  it("[F7-T3] generates non-empty framework-idiomatic templates for all 10 frameworks on both runtimes", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      for (const fw of ALL_10_FRAMEWORKS) {
        const res = await rt.mcpCall("gtm.improve_aeo_geo", {
          workspace_id: wsId,
          framework: fw.id,
          routes: ["/", "/pricing"],
        });
        const plan = assertMcpOk(res, `${rt.name} framework=${fw.id}`);
        const files = plan.pr_draft.files || [];
        const match = files.find((f) => f.path === fw.expectedFile);
        assert.ok(match, `${rt.name} ${fw.id}: missing expected file '${fw.expectedFile}', got=${files.map((f) => f.path)}`);
        assert.ok(match.content.trim().length > 40, `${rt.name} ${fw.id}: empty template content`);
      }
    });
  });

function extractRobotsStanza(robotsTxt, botName) {
  const lines = String(robotsTxt || "").replace(/\r\n/g, "\n").split("\n");
  const target = botName.toLowerCase();
  const groups = [];
  let current = null;
  let seenRule = false;
  for (const raw of lines) {
    const line = raw.split("#")[0].trim();
    if (!line) {
      if (current) {
        groups.push(current);
        current = null;
        seenRule = false;
      }
      continue;
    }
    const uaMatch = line.match(/^user-agent:\s*(.+)$/i);
    if (uaMatch) {
      if (current && seenRule) {
        groups.push(current);
        current = null;
        seenRule = false;
      }
      if (!current) current = { agents: [], rules: [] };
      current.agents.push(uaMatch[1].trim().toLowerCase());
      continue;
    }
    if (current) {
      seenRule = true;
      current.rules.push(line);
    }
  }
  if (current) groups.push(current);
  const match = groups.find((g) => g.agents.includes(target));
  return match ? match.rules.join("\n") : "";
}

  it("[F7-T4] separates search discovery bots (Allow) from training bots (Disallow) when include_training_opt_out=true", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.improve_aeo_geo", {
        workspace_id: wsId,
        framework: "plain_html",
        include_training_opt_out: true,
      });
      const plan = assertMcpOk(res, `${rt.name} training opt-out`);
      const robots = plan.robots_txt;
      for (const searchBot of ["OAI-SearchBot", "PerplexityBot"]) {
        const rules = extractRobotsStanza(robots, searchBot);
        assert.match(rules, /^Allow:\s*\//im, `${rt.name}: ${searchBot} stanza must Allow: /`);
        assert.equal(/^Disallow:\s*\//im.test(rules), false, `${rt.name}: ${searchBot} stanza must not Disallow: /`);
      }
      for (const trainBot of ["GPTBot", "ClaudeBot"]) {
        const rules = extractRobotsStanza(robots, trainBot);
        assert.match(rules, /^Disallow:\s*\//im, `${rt.name}: ${trainBot} stanza must Disallow: /`);
      }
    });
  });

  it("[F7-T5] pairs CodePrDraft output cleanly with connectors.preview_github_pr dry-run at $0.0000 cost", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { card } = await runSkillHttp(rt, wsId, "improve-aeo-geo", {
        framework: "next_js_app_router",
      });
      assert.equal(card.estimated_cost_micro_usd, 0);

      const prPreview = await rt.mcpCall("connectors.preview_github_pr", {
        workspace_id: wsId,
        owner: "fixture-brand",
        repo: "site",
        base_branch: "main",
      });
      const prData = assertMcpOk(prPreview, `${rt.name} connectors.preview_github_pr`);
      assert.equal(prData.mode, "dry_run_preview");
      assert.ok(Array.isArray(prData.files) && prData.files.length >= 4);
    });
  });
});

describe("Tier 1 — F8: build-resource-pages (/resources/* Hub, Listings, Article Layout, CodePrDraft)", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F8-T1] generates /resources hub, all 4 listings, and article routes inside CodePrDraft via HTTP & MCP", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { card } = await runSkillHttp(rt, wsId, "build-resource-pages", {
        framework: "astro",
        articles: SAMPLE_RESOURCE_ARTICLES,
      });
      assert.equal(card.dispatch_mode, "code_pr_draft");
      assert.equal(card.risk_tier, "tier2_gated_external");

      const mcpRes = await rt.mcpCall("gtm.build_resource_pages", {
        workspace_id: wsId,
        framework: "astro",
        articles: SAMPLE_RESOURCE_ARTICLES,
      });
      const bundle = assertMcpOk(mcpRes, `${rt.name} gtm.build_resource_pages`);
      for (const route of [
        "/resources",
        "/resources/learn",
        "/resources/guides",
        "/resources/blog",
        "/resources/comparisons",
        "/resources/guides/aeo-audit-playbook",
      ]) {
        assert.ok(bundle.routes_generated.includes(route), `${rt.name}: missing route '${route}'`);
      }
      assert.equal(bundle.pr_draft.dispatch_mode, "code_pr_draft");
    });
  });

  it("[F8-T2] renders breadcrumbs, TOC sidebar for guides/learn, .direct-answer, .table-scroll, FAQ, and <=3 related cards", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const mcpRes = await rt.mcpCall("gtm.build_resource_pages", {
        workspace_id: wsId,
        framework: "plain_html",
        articles: SAMPLE_RESOURCE_ARTICLES,
      });
      const bundle = assertMcpOk(mcpRes, `${rt.name} resource HTML layout`);
      const guidePage = bundle.rendered_pages.find((p) => p.route === "/resources/guides/aeo-audit-playbook");
      assert.ok(guidePage, `${rt.name}: missing rendered guide page`);
      assert.ok(guidePage.html.includes('class="breadcrumbs"'));
      assert.ok(guidePage.html.includes('class="toc-sidebar"'));
      assert.ok(guidePage.html.includes('class="direct-answer"'));
      assert.ok(guidePage.html.includes('class="table-scroll"'));
      assert.ok(guidePage.html.includes('class="faq-question"'));
      assert.equal(guidePage.related_slugs.length, 3);
      assert.equal(guidePage.related_slugs[0], "aeo-checklist");
    });
  });

  it("[F8-T3] injects <title>, meta description, canonical, Open Graph, Article, BreadcrumbList, and embedded FAQPage JSON-LD", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const mcpRes = await rt.mcpCall("gtm.build_resource_pages", {
        workspace_id: wsId,
        framework: "plain_html",
        articles: SAMPLE_RESOURCE_ARTICLES,
      });
      const bundle = assertMcpOk(mcpRes, `${rt.name} head metadata & JSON-LD`);
      const page = bundle.rendered_pages.find((p) => p.route === "/resources/guides/aeo-audit-playbook");
      assert.match(page.html, /<title>.*How to Audit Website AEO in 2026.*<\/title>/);
      assert.match(page.html, /<meta\s+name="description"/i);
      assert.match(page.html, /<link\s+rel="canonical"/i);
      assert.match(page.html, /property="og:title"/i);
      assert.match(page.html, /"Article"/);
      assert.match(page.html, /"BreadcrumbList"/);
      assert.match(page.html, /"FAQPage"/);
    });
  });

  it("[F8-T4] parses 14-field YAML frontmatter manifest markdown cleanly into resource bundle", async () => {
    const manifestMd = `---
title: "How to Audit Website AEO in 2026"
title_tag: "How to Audit Website AEO in 2026 | FixtureBrand"
meta_description: "Step-by-step deterministic guide to auditing AI search visibility across 16 technical and content checks."
slug: "manifest-aeo-guide"
url: "/resources/guides/manifest-aeo-guide"
primary_keyword: "website aeo audit"
secondary_keywords: ["llms.txt", "robots.txt"]
target_geo_prompts: ["How do I audit my site for AI search citations?"]
page_type: "guide"
section: "resources"
subsection: "guides"
supports: ["aeo-checklist"]
date: "2026-05-20"
author: "FixtureBrand Research"
---

AEO auditing evaluates crawler access, manifests, and structured schema.

<script type="application/ld+json">
{"@context":"https://schema.org","@type":"FAQPage"}
</script>
`;
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const mcpRes = await rt.mcpCall("gtm.build_resource_pages", {
        workspace_id: wsId,
        framework: "plain_html",
        manifests: [manifestMd],
      });
      const bundle = assertMcpOk(mcpRes, `${rt.name} manifest parsing`);
      assert.ok(bundle.routes_generated.includes("/resources/guides/manifest-aeo-guide"));
    });
  });

  it("[F8-T5] adapts CodePrDraft output across frameworks with brand-token CSS (--res-ink, --res-accent)", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      for (const fw of ["next_js_app_router", "astro", "nuxt3", "svelte_kit", "remix", "plain_html"]) {
        const res = await rt.mcpCall("gtm.build_resource_pages", {
          workspace_id: wsId,
          framework: fw,
          dna: SAMPLE_FIXTURE_BRAND_DNA,
          articles: SAMPLE_RESOURCE_ARTICLES,
        });
        const bundle = assertMcpOk(res, `${rt.name} resource fw=${fw}`);
        const cssFile = bundle.pr_draft.files.find((f) => f.path.endsWith(".css"));
        assert.ok(cssFile, `${rt.name} ${fw}: expected brand-token CSS file`);
        assert.match(cssFile.content, /--res-ink/);
        assert.match(cssFile.content, /--res-accent/);
      }
    });
  });
});
