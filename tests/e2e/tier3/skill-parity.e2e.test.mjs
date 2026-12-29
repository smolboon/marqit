import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import {
  assertCopyAndOpenLocked,
  assertJsonStatus,
  assertSkillParity,
} from "../lib/assertions.mjs";
import { createDualRuntimeHarness } from "../lib/harness.mjs";

const EXISTING_48_SLUGS = [
  "brand-dna-extract",
  "strategic-narrative",
  "competitor-dossier",
  "customer-voc-mine",
  "pricing-teardown",
  "offer-claims-audit",
  "aeo-crawler-ssr-audit",
  "aeo-citation-probe",
  "aeo-content-optimizer",
  "aeo-overview-recovery",
  "agent-storefront-serve",
  "llms-entity-manifest",
  "tech-seo-crawler",
  "keyword-attack-brief",
  "programmatic-seo-factory",
  "comparison-page-builder",
  "page-gap-rebuild",
  "jsonld-schema-linter",
  "landing-cro-audit",
  "copy-draft-and-edit",
  "funnel-signup-audit",
  "ab-test-analyzer",
  "autoresearch-evolve",
  "pricing-cro-patch",
  "small-creator-scorer",
  "creator-brief-builder",
  "ugc-ad-gate-producer",
  "hook-steal-shelf",
  "trial-reel-distributor",
  "podcast-clip-repurposer",
  "gtm-readiness-dag",
  "directory-launch-kit",
  "community-intent-radar",
  "subreddit-showhn-pack",
  "build-in-public-draft",
  "free-tool-ideator",
  "deliverability-dns-qa",
  "lifecycle-blueprint-compile",
  "email-sequence-writer",
  "cold-outbound-sequencer",
  "churn-winback-flow",
  "consent-dnc-guard",
  "utm-naming-validator",
  "capi-signal-auditor",
  "ad-pacing-anomaly-watch",
  "cpa-budget-allocator",
  "creative-fatigue-detector",
  "revenue-attribution-reconcile",
];

const CANONICAL_12_SLUGS = [
  "research-brand",
  "research-keywords",
  "reddit-opportunity-research",
  "geo-content-research",
  "geo-content-planning",
  "write-seo-geo-content",
  "create-geo-charts",
  "audit-content",
  "build-resource-pages",
  "audit-website-aeo",
  "improve-aeo-geo",
  "build-backlinks",
];

const ALL_60_SLUGS = [...EXISTING_48_SLUGS, ...CANONICAL_12_SLUGS];

const COMMUNITY_ESCALATE_SLUGS = [
  "community-intent-radar",
  "subreddit-showhn-pack",
  "reddit-opportunity-research",
  "build-backlinks",
];

const PARITY_31_MCP_TOOLS = [
  // 18 Existing Parity Tools
  "gtm.audit_url",
  "gtm.list_skills",
  "gtm.run_skill_draft",
  "gtm.list_queue",
  "gtm.lint_copy",
  "gtm.xray_agent_view",
  "gtm.compare_domains",
  "seo.deep_site_crawl",
  "seo.optimize_content",
  "seo.compile_pseo_batch",
  "aeo.grade_rag_passages",
  "aeo.reverse_engineer_citations",
  "gtm.full_deliverability_audit",
  "gtm.scan_account_signals",
  "connectors.preview_github_pr",
  "agency.portfolio_rollup",
  "aeo.validate_robots_and_schema",
  "public.ai_readiness_leaderboard",
  // 13 New M4 gtm-engineer-skills & CSV Contract Parity Tools
  "gtm.research_brand",
  "gtm.research_keywords",
  "gtm.reddit_opportunities",
  "gtm.geo_research_prompts",
  "gtm.geo_plan_content",
  "gtm.write_seo_geo_content",
  "gtm.create_geo_chart",
  "gtm.audit_content",
  "gtm.build_resource_pages",
  "gtm.audit_website_aeo_16",
  "gtm.improve_aeo_geo",
  "gtm.build_backlinks",
  "gtm.validate_csv_contracts",
];

describe("Tier 3 Parity Matrix: 60 Skills (12 + 48), CopyAndOpen Locks & 31 MCP Tools", () => {
  let harness;

  before(async () => {
    harness = await createDualRuntimeHarness();
  });

  after(async () => {
    if (harness) {
      await harness.close();
    }
  });

  it("exposes exact 60-skill catalog parity (48 existing + 12 canonical) in /health and /api/v1/skills", async () => {
    assert.equal(ALL_60_SLUGS.length, 60);
    assert.equal(new Set(ALL_60_SLUGS).size, 60);

    const byRuntime = {};
    await harness.forEachRuntime(async (rt) => {
      const healthRes = await rt.request("GET", "/health");
      const health = assertJsonStatus(healthRes, 200, `${rt.name} GET /health`);
      assert.equal(health.status, "ok");
      assert.equal(
        Number(health.skills_compiled),
        60,
        `${rt.name}: expected /health skills_compiled === 60, got ${health.skills_compiled}`
      );

      const skillsRes = await rt.request("GET", "/api/v1/skills");
      const skills = assertJsonStatus(skillsRes, 200, `${rt.name} GET /api/v1/skills`);
      assert.ok(Array.isArray(skills), `${rt.name}: /api/v1/skills must return array`);
      assert.equal(skills.length, 60, `${rt.name}: expected 60 skills, got ${skills.length}`);

      const map = new Map(skills.map((s) => [s.slug, s]));
      for (const slug of ALL_60_SLUGS) {
        assert.ok(map.has(slug), `${rt.name}: missing skill '${slug}' in GET /api/v1/skills`);
      }
      byRuntime[rt.name] = map;
    });

    for (const slug of ALL_60_SLUGS) {
      assertSkillParity(byRuntime.rust.get(slug), byRuntime.cf.get(slug));
    }
  });

  it("enforces CopyAndOpen + always_escalate hard locks on community/offsite skills across both runtimes", async () => {
    await harness.forEachRuntime(async (rt) => {
      const skillsRes = await rt.request("GET", "/api/v1/skills");
      const skills = assertJsonStatus(skillsRes, 200, `${rt.name} GET /api/v1/skills`);
      const bySlug = new Map(skills.map((s) => [s.slug, s]));

      for (const slug of COMMUNITY_ESCALATE_SLUGS) {
        const def = bySlug.get(slug);
        assert.ok(def, `${rt.name}: missing locked skill '${slug}'`);
        assertCopyAndOpenLocked(def, { requireAlwaysEscalate: true });
      }

      const dirSkill = bySlug.get("directory-launch-kit");
      assert.ok(dirSkill, `${rt.name}: missing directory-launch-kit`);
      assertCopyAndOpenLocked(dirSkill);
    });
  });

  it("executes all 60 skills deterministically keyless ($0.0000) with matching ActionCard metadata on both runtimes", async () => {
    const cardsByRuntime = { rust: new Map(), cf: new Map() };

    await harness.forEachRuntime(async (rt) => {
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t3-60skills.fixture-brand.example.test")
          : await rt.createWorkspace();

      for (const slug of ALL_60_SLUGS) {
        const res = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/${slug}/run`);
        const card = assertJsonStatus(res, 200, `${rt.name} run skill '${slug}'`);
        assert.equal(card.skill_slug, slug, `${rt.name}: card.skill_slug mismatch for '${slug}'`);
        assert.equal(card.state, "pending_review", `${rt.name}: skill '${slug}' must stage as pending_review`);
        assert.equal(
          Number(card.estimated_cost_micro_usd ?? 0),
          0,
          `${rt.name}: keyless execution of '${slug}' must cost $0.0000 (0 micro-USD)`
        );
        assert.ok(
          typeof card.preview_markdown === "string" && card.preview_markdown.trim().length > 0,
          `${rt.name}: skill '${slug}' produced empty preview_markdown`
        );
        assert.match(
          String(card.artifact_sha256 || ""),
          /^[0-9a-f]{64}$/i,
          `${rt.name}: skill '${slug}' missing 64-hex SHA-256 artifact digest`
        );
        if (COMMUNITY_ESCALATE_SLUGS.includes(slug)) {
          assertCopyAndOpenLocked(card, { requireAlwaysEscalate: true });
        }
        cardsByRuntime[rt.name].set(slug, card);
      }
    });

    for (const slug of ALL_60_SLUGS) {
      const rCard = cardsByRuntime.rust.get(slug);
      const cCard = cardsByRuntime.cf.get(slug);
      assert.equal(
        rCard.dispatch_mode,
        cCard.dispatch_mode,
        `Skill '${slug}' dispatch_mode drift: rust=${rCard.dispatch_mode} vs cf=${cCard.dispatch_mode}`
      );
      assert.equal(
        rCard.risk_tier,
        cCard.risk_tier,
        `Skill '${slug}' risk_tier drift: rust=${rCard.risk_tier} vs cf=${cCard.risk_tier}`
      );
    }
  });

  it("exposes all 31 parity MCP tools (18 existing + 13 M4 gtm.*) in tools/list and runs probes on both runtimes", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId =
        rt.name === "cf"
          ? await rt.createWorkspace("https://t3-mcp31.fixture-brand.example.test")
          : await rt.createWorkspace();

      const listRes = await rt.request("POST", "/mcp", {
        body: { jsonrpc: "2.0", id: 1001, method: "tools/list", params: {} },
      });
      const listJson = assertJsonStatus(listRes, 200, `${rt.name} POST /mcp tools/list`);
      const tools = listJson.result?.tools;
      assert.ok(Array.isArray(tools), `${rt.name}: tools/list must return result.tools array`);
      assert.ok(
        tools.length >= 31,
        `${rt.name}: expected >= 31 MCP parity tools, got ${tools.length}`
      );

      const toolNames = new Set(tools.map((t) => t.name));
      for (const expectedName of PARITY_31_MCP_TOOLS) {
        assert.ok(toolNames.has(expectedName), `${rt.name}: missing MCP tool '${expectedName}'`);
      }

      // Verify gtm.list_skills returns 60 skills
      const listSkillsCall = await rt.mcpCall("gtm.list_skills", {});
      assert.equal(listSkillsCall.status, 200);
      assert.equal(listSkillsCall.error, null);
      assert.equal(Number(listSkillsCall.parsed?.count), 60, `${rt.name}: gtm.list_skills count must equal 60`);
      assert.equal(listSkillsCall.parsed?.skills?.length, 60);

      // Probe representative existing + M4 MCP tools across both runtimes
      const probes = [
        ["gtm.list_queue", { workspace_id: wsId }],
        ["gtm.lint_copy", { workspace_id: wsId, channel: "seo", text: "FixtureBrand checks 14 AI crawler rules deterministically." }],
        ["aeo.validate_robots_and_schema", { robots_txt: "User-agent: *\nAllow: /\n", json_ld: '{"@context":"https://schema.org","@type":"Organization","name":"FixtureBrand"}' }],
        ["gtm.create_geo_chart", { workspace_id: wsId, chart_type: "comparison_bar", takeaway_heading: "Structured AEO Pages Earn 38% More Citations", source: "FixtureBrand 2026", labels: ["Structured", "Unstructured"], series: [{ name: "Citation Share (%)", values: [58, 42] }] }],
        ["gtm.improve_aeo_geo", { workspace_id: wsId, domain: "t3-mcp31.fixture-brand.example.test", brand_name: "FixtureBrand", framework: "next_js_app_router" }],
        ["gtm.reddit_opportunities", { workspace_id: wsId, domain: "t3-mcp31.fixture-brand.example.test" }],
        ["gtm.build_backlinks", { workspace_id: wsId, domain: "t3-mcp31.fixture-brand.example.test" }],
        ["connectors.preview_github_pr", { workspace_id: wsId, owner: "fixture-brand", repo: "site", base_branch: "main" }],
      ];

      for (const [tool, args] of probes) {
        const res = await rt.mcpCall(tool, args);
        assert.equal(res.status, 200, `${rt.name} MCP ${tool} HTTP status`);
        assert.equal(res.error, null, `${rt.name} MCP ${tool} error: ${JSON.stringify(res.error)}`);
        assert.ok(res.parsed && typeof res.parsed === "object", `${rt.name} MCP ${tool} must return JSON object`);
      }
    });
  });
});
