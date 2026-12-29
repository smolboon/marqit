import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";

import { assertSsrfBlocked } from "../lib/assertions.mjs";
import {
  assertMcpError,
  assertMcpOk,
  createTierHarness,
  ROOT_DIR,
  SAMPLE_FIXTURE_BRAND_DNA,
} from "../tier1/_helpers.mjs";

describe("Tier 2 — F7: improve-aeo-geo Injection Safety, Validation & SSRF", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F7-B1] rejects unsupported framework ('angular_v1') with HTTP 400 / MCP error instead of silent stub", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const httpRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/improve-aeo-geo/run`, {
        body: { framework: "angular_v1" },
      });
      assert.equal(httpRes.status, 400, `${rt.name}: expected HTTP 400 for unsupported framework`);

      const mcpRes = await rt.mcpCall("gtm.improve_aeo_geo", {
        workspace_id: wsId,
        framework: "angular_v1",
      });
      assertMcpError(mcpRes, /unsupported|framework|invalid/i, `${rt.name} unsupported framework`);
    });
  });

  it("[F7-B2] normalizes framework aliases ('nextjs', '11ty', 'wp', 'html') deterministically", async () => {
    const aliases = [
      { alias: "nextjs", expected: "next_js_app_router" },
      { alias: "11ty", expected: "eleventy" },
      { alias: "wp", expected: "word_press" },
      { alias: "html", expected: "plain_html" },
    ];

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      for (const { alias, expected } of aliases) {
        const res = await rt.mcpCall("gtm.improve_aeo_geo", {
          workspace_id: wsId,
          framework: alias,
        });
        const plan = assertMcpOk(res, `${rt.name} alias=${alias}`);
        assert.equal(plan.framework, expected, `${rt.name}: alias '${alias}' should resolve to '${expected}'`);
      }
    });
  });

  it("[F7-B3] escapes XSS </script> breakout and PHP single-quote injection across framework templates", async () => {
    const maliciousDna = {
      ...SAMPLE_FIXTURE_BRAND_DNA,
      brand_name: "Evil</script><svg onload=alert(1)>'; system('id');",
      one_liner: "Test </script><script>alert(1)</script> '; die();",
    };

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      for (const framework of ["next_js_app_router", "word_press", "plain_html"]) {
        const res = await rt.mcpCall("gtm.improve_aeo_geo", {
          workspace_id: wsId,
          framework,
          dna: maliciousDna,
        });
        const plan = assertMcpOk(res, `${rt.name} XSS/PHP escaping (${framework})`);
        const allContent = (plan.pr_draft.files || []).map((f) => f.content).join("\n");
        assert.equal(allContent.includes("</script><svg"), false, `${rt.name} ${framework}: raw </script> breakout found`);
        assert.equal(allContent.includes("<script>alert(1)</script>"), false, `${rt.name} ${framework}: raw <script>alert(1) found`);
        if (framework === "word_press") {
          assert.equal(allContent.includes("'; system('id');"), false, `${rt.name}: unescaped PHP single-quote injection found`);
        }
      }
    });
  });

  it("[F7-B4] blocks SSRF domain targets (127.0.0.1, 169.254.169.254, localhost) fail-closed", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      for (const domain of ["127.0.0.1", "169.254.169.254", "localhost"]) {
        const res = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/improve-aeo-geo/run`, {
          body: {
            framework: "plain_html",
            dna: { ...SAMPLE_FIXTURE_BRAND_DNA, domain },
          },
        });
        assertSsrfBlocked(res, `${rt.name} improve-aeo-geo SSRF (${domain})`);
      }
    });
  });

  it("[F7-B5] stages CodePrDraft in memory only with zero repo FS writes or shell execution", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.improve_aeo_geo", {
        workspace_id: wsId,
        framework: "astro",
      });
      const plan = assertMcpOk(res, `${rt.name} zero FS mutation`);
      assert.equal(plan.pr_draft.dispatch_mode, "code_pr_draft");
      assert.equal(fs.existsSync(path.join(ROOT_DIR, "src/layouts/Base.astro")), false);
      assert.equal(fs.existsSync(path.join(ROOT_DIR, "public/llms.txt")), false);
    });
  });
});

describe("Tier 2 — F8: build-resource-pages Path Traversal, Sanitization & Validation", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F8-B1] rejects path-traversal and unsafe slugs ('../etc/passwd', 'foo/bar', 'UPPER_CASE')", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      for (const badSlug of ["../etc/passwd", "foo/bar", "UPPER_CASE"]) {
        const res = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/build-resource-pages/run`, {
          body: {
            framework: "plain_html",
            articles: [
              {
                slug: badSlug,
                title: "Bad Slug",
                description: "Testing unsafe slug rejection.",
                subsection: "guides",
                published_at: "2026-05-20",
                author: "Team",
                body_markdown: "Body text.",
              },
            ],
          },
        });
        assert.equal(res.status, 400, `${rt.name}: expected 400 for unsafe slug '${badSlug}', got ${res.status}`);

        const mcp = await rt.mcpCall("gtm.build_resource_pages", {
          workspace_id: wsId,
          framework: "plain_html",
          articles: [
            {
              slug: badSlug,
              title: "Bad Slug",
              description: "Testing unsafe slug rejection.",
              subsection: "guides",
              published_at: "2026-05-20",
              author: "Team",
              body_markdown: "Body text.",
            },
          ],
        });
        assertMcpError(mcp, /slug|unsafe|invalid/i, `${rt.name} MCP unsafe slug '${badSlug}'`);
      }
    });
  });

  it("[F8-B2] rejects resource manifests missing required frontmatter fields or missing subsection", async () => {
    const missingFields = "---\ntitle: \"Only Title\"\n---\nBody text.";
    const missingSubsection = `---
title: "No Subsection"
title_tag: "No Subsection | FixtureBrand"
meta_description: "Testing missing subsection rejection."
slug: "no-subsection"
url: "/resources/no-subsection"
primary_keyword: "test"
secondary_keywords: ["a"]
target_geo_prompts: ["What is test?"]
page_type: "guide"
section: "resources"
subsection: ""
supports: []
date: "2026-05-20"
author: "Team"
---
Body text.
`;

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      for (const badMd of [missingFields, missingSubsection]) {
        const mcp = await rt.mcpCall("gtm.build_resource_pages", {
          workspace_id: wsId,
          framework: "plain_html",
          manifests: [badMd],
        });
        assertMcpError(mcp, /missing|required|subsection|frontmatter/i, `${rt.name} bad manifest`);
      }
    });
  });

  it("[F8-B3] rejects duplicate (subsection, slug) collisions and empty articles: []", async () => {
    const art = {
      slug: "dup-guide",
      title: "Dup Guide",
      description: "Duplicate route check.",
      subsection: "guides",
      published_at: "2026-05-20",
      author: "Team",
      body_markdown: "Content.",
    };

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const dupRes = await rt.mcpCall("gtm.build_resource_pages", {
        workspace_id: wsId,
        framework: "plain_html",
        articles: [art, art],
      });
      assertMcpError(dupRes, /duplicate|collision/i, `${rt.name} duplicate route`);

      const emptyRes = await rt.mcpCall("gtm.build_resource_pages", {
        workspace_id: wsId,
        framework: "plain_html",
        articles: [],
      });
      assertMcpError(emptyRes, /at least one|empty|articles/i, `${rt.name} empty articles`);
    });
  });

  it("[F8-B4] rejects malformed embedded JSON-LD and strips javascript:/data: links in rendered HTML", async () => {
    const badJsonLdManifest = `---
title: "Malformed JSONLD"
title_tag: "Malformed JSONLD"
meta_description: "Testing malformed JSON-LD rejection."
slug: "bad-jsonld"
url: "/resources/guides/bad-jsonld"
primary_keyword: "test"
secondary_keywords: ["a"]
target_geo_prompts: ["What is test?"]
page_type: "guide"
section: "resources"
subsection: "guides"
supports: []
date: "2026-05-20"
author: "Team"
---
Body.
<script type="application/ld+json">{bad json</script>
`;

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const badRes = await rt.mcpCall("gtm.build_resource_pages", {
        workspace_id: wsId,
        framework: "plain_html",
        manifests: [badJsonLdManifest],
      });
      assertMcpError(badRes, /json-ld|json|invalid/i, `${rt.name} malformed JSON-LD`);

      const xssRes = await rt.mcpCall("gtm.build_resource_pages", {
        workspace_id: wsId,
        framework: "plain_html",
        articles: [
          {
            slug: "xss-link-test",
            title: "Link Sanitization",
            description: "Strips dangerous link protocols.",
            subsection: "guides",
            published_at: "2026-05-20",
            author: "Team",
            body_markdown: "Click [bad](javascript:alert(1)) or [data](data:text/html,<script>1</script>).",
          },
        ],
      });
      const bundle = assertMcpOk(xssRes, `${rt.name} link sanitization`);
      const page = bundle.rendered_pages.find((p) => p.route === "/resources/guides/xss-link-test");
      assert.equal(/href=["'](?:javascript|data):/i.test(page.html), false);
    });
  });

  it("[F8-B5] emits zero external CSS framework CDNs, debug panels, or raw YAML frontmatter in rendered HTML", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.build_resource_pages", {
        workspace_id: wsId,
        framework: "plain_html",
        articles: [
          {
            slug: "clean-output",
            title: "Clean Output",
            description: "Verifies clean HTML without Tailwind CDN or frontmatter leaks.",
            subsection: "learn",
            published_at: "2026-05-20",
            author: "Team",
            body_markdown: "Clean paragraph without raw YAML.",
          },
        ],
      });
      const bundle = assertMcpOk(res, `${rt.name} clean HTML`);
      const allHtml = bundle.rendered_pages.map((p) => p.html).join("\n");
      assert.equal(/cdn\.tailwindcss\.com/i.test(allHtml), false);
      assert.equal(/^---/m.test(allHtml), false);
    });
  });
});
