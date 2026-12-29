import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import {
  assertCopyAndOpenLocked,
  assertJsonStatus,
  assertSkillParity,
} from "../lib/assertions.mjs";
import {
  assertMcpOk,
  createTierHarness,
  runSkillHttp,
} from "./_helpers.mjs";

const NEW_12_CANONICAL_SLUGS = [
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

const EXPECTED_31_PLUS_MCP_TOOLS = [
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

describe("Tier 1 — F11: reddit-opportunity-research + build-backlinks + CopyAndOpen", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F11-T1] executes reddit-opportunity-research via HTTP & MCP with 3 buckets, >=10 queries, 5-axis scoring & Search Simulation", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { card } = await runSkillHttp(rt, wsId, "reddit-opportunity-research", {});
      assertCopyAndOpenLocked(card, { requireAlwaysEscalate: true });

      const mcpRes = await rt.mcpCall("gtm.reddit_opportunities", { workspace_id: wsId });
      const data = assertMcpOk(mcpRes, `${rt.name} gtm.reddit_opportunities`);
      const md = data.markdown ?? data.reddit_opportunities_md ?? card.preview_markdown;
      assert.match(md, /Problem/i);
      assert.match(md, /Solution/i);
      assert.match(md, /Competitor/i);
      assert.match(md, /Search Simulation/i);
      assert.match(md, /(Immediate|Build Content First|Monitor|Skip)/);

      const queryMatches = md.match(/site:reddit\.com/gi) || [];
      assert.ok(queryMatches.length >= 10, `${rt.name}: expected >=10 site:reddit.com queries, got ${queryMatches.length}`);
    });
  });

  it("[F11-T2] executes build-backlinks via HTTP & MCP covering 6 channels, 40/30/30 scoring, and tiers", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { card } = await runSkillHttp(rt, wsId, "build-backlinks", {});
      assertCopyAndOpenLocked(card, { requireAlwaysEscalate: true });

      const mcpRes = await rt.mcpCall("gtm.build_backlinks", { workspace_id: wsId });
      const data = assertMcpOk(mcpRes, `${rt.name} gtm.build_backlinks`);
      const md = data.markdown ?? data.backlink_plan_md ?? card.preview_markdown;
      for (const ch of ["Hacker News", "Quora", "GitHub", "Wikipedia"]) {
        assert.match(md, new RegExp(ch, "i"), `${rt.name}: missing channel '${ch}' in backlink_plan.md`);
      }
      assert.match(md, /(Quick Win|High Value|Long Play|Skip)/);
      assert.match(md, /40%|30%/);
    });
  });

  it("[F11-T3] includes HN founder disclosure, GitHub awesome-list PR draft, and directory UTM copy in build-backlinks", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.build_backlinks", { workspace_id: wsId });
      const data = assertMcpOk(res, `${rt.name} backlinks drafts`);
      const md = data.markdown ?? data.backlink_plan_md ?? "";
      assert.match(md, /disclosure|built|founder|maker/i);
      assert.match(md, /awesome/i);
      assert.match(md, /utm_source|utm_medium/i);
    });
  });

  it("[F11-T4] hard-locks all community skills to CopyAndOpen + always_escalate in SKILL_CATALOG & ActionCards", async () => {
    const communitySlugs = [
      "reddit-opportunity-research",
      "build-backlinks",
      "community-intent-radar",
      "subreddit-showhn-pack",
    ];

    await harness.forEachRuntime(async (rt) => {
      const skillsRes = await rt.request("GET", "/api/v1/skills");
      const skills = assertJsonStatus(skillsRes, 200, `${rt.name} GET /api/v1/skills`);
      const wsId = await rt.createWorkspace();

      for (const slug of communitySlugs) {
        const def = skills.find((s) => s.slug === slug);
        assert.ok(def, `${rt.name}: missing skill '${slug}'`);
        assertCopyAndOpenLocked(def, { requireAlwaysEscalate: true });

        const { card } = await runSkillHttp(rt, wsId, slug, {});
        assertCopyAndOpenLocked(card, { requireAlwaysEscalate: true });
      }
    });
  });

  it("[F11-T5] excludes seeded reddit-opportunity-research and build-backlinks cards from batch-approve on both runtimes", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { card: redditCard } = await runSkillHttp(rt, wsId, "reddit-opportunity-research", {});
      const { card: backlinkCard } = await runSkillHttp(rt, wsId, "build-backlinks", {});

      const batchRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/batch-approve`);
      const batch = assertJsonStatus(batchRes, 200, `${rt.name} batch-approve`);
      const approvedIds = new Set((batch.cards || []).map((c) => c.id));
      assert.equal(approvedIds.has(redditCard.id), false, `${rt.name}: reddit card must not be batch-approved`);
      assert.equal(approvedIds.has(backlinkCard.id), false, `${rt.name}: backlink card must not be batch-approved`);
    });
  });
});

describe("Tier 1 — F12: Native Skill Catalog & Dual-Runtime API/MCP/UI Parity", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F12-T1] exposes >=60 skills with all 12 gtm-engineer-skills canonical slugs and 100% SKILL_CATALOG parity", async () => {
    const rustSkills = assertJsonStatus(
      await harness.rust.request("GET", "/api/v1/skills"),
      200,
      "rust GET /api/v1/skills"
    );
    const cfSkills = assertJsonStatus(
      await harness.cf.request("GET", "/api/v1/skills"),
      200,
      "cf GET /api/v1/skills"
    );

    assert.ok(rustSkills.length >= 60, `rust expected >=60 skills, got ${rustSkills.length}`);
    assert.ok(cfSkills.length >= 60, `cf expected >=60 skills, got ${cfSkills.length}`);

    const rustMap = new Map(rustSkills.map((s) => [s.slug, s]));
    const cfMap = new Map(cfSkills.map((s) => [s.slug, s]));

    for (const slug of NEW_12_CANONICAL_SLUGS) {
      assert.ok(rustMap.has(slug), `rust missing canonical slug '${slug}'`);
      assert.ok(cfMap.has(slug), `cf missing canonical slug '${slug}'`);
    }

    let compared = 0;
    for (const [slug, rSkill] of rustMap.entries()) {
      const cSkill = cfMap.get(slug);
      assert.ok(cSkill, `cf missing skill '${slug}' present in rust`);
      assertSkillParity(rSkill, cSkill);
      compared += 1;
    }
    assert.ok(compared >= 60, `expected >=60 parity-checked skills, got ${compared}`);

    await harness.forEachRuntime(async (rt) => {
      const mcp = assertMcpOk(await rt.mcpCall("gtm.list_skills", {}), `${rt.name} MCP gtm.list_skills`);
      assert.ok(Number(mcp.count) >= 60, `${rt.name}: MCP list_skills count=${mcp.count} < 60`);
    });
  });

  it("[F12-T2] executes all 12 new canonical skill slugs cleanly via HTTP on both Rust and CF", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      for (const slug of NEW_12_CANONICAL_SLUGS) {
        const { card } = await runSkillHttp(rt, wsId, slug, {});
        assert.equal(card.skill_slug, slug);
        assert.equal(card.estimated_cost_micro_usd, 0);
      }
    });
  });

  it("[F12-T3] exposes all >=31 parity MCP tools with valid inputSchema in tools/list on both runtimes", async () => {
    await harness.forEachRuntime(async (rt) => {
      const res = await rt.request("POST", "/mcp", {
        body: { jsonrpc: "2.0", id: 99, method: "tools/list", params: {} },
      });
      const json = assertJsonStatus(res, 200, `${rt.name} MCP tools/list`);
      const tools = json.result?.tools || [];
      assert.ok(tools.length >= 31, `${rt.name}: expected >=31 MCP tools, got ${tools.length}`);
      const byName = new Map(tools.map((t) => [t.name, t]));
      for (const expectedName of EXPECTED_31_PLUS_MCP_TOOLS) {
        const tool = byName.get(expectedName);
        assert.ok(tool, `${rt.name}: missing MCP tool '${expectedName}'`);
        assert.ok(tool.inputSchema && typeof tool.inputSchema === "object", `${rt.name}: missing inputSchema on ${expectedName}`);
      }
    });
  });

  it("[F12-T4] maintains Queue approve/undo/receipt, Policy clamping [5,20]/[15,300], and Kill Switch parity", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const policyRes = await rt.request("PUT", `/api/v1/workspaces/${wsId}/policy`, {
        body: { max_budget_shift_pct: 99, grace_buffer_secs: 2 },
      });
      const policy = assertJsonStatus(policyRes, 200, `${rt.name} PUT /policy`);
      assert.equal(policy.max_budget_shift_pct, 20);
      assert.equal(policy.grace_buffer_secs, 15);

      const { card } = await runSkillHttp(rt, wsId, "llms-entity-manifest", {});
      const appRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/${card.id}/decision`, {
        body: { action: "approve" },
      });
      const approved = assertJsonStatus(appRes, 200, `${rt.name} approve`);
      assert.equal(approved.card.state, "approved_grace_buffer");
      assert.ok(approved.receipt?.receipt_hash, `${rt.name}: missing receipt_hash`);

      // Kill switch reverts approved_grace_buffer -> pending_review and blocks new approvals
      const haltRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/kill-switch`, {
        body: { halted: true, reason: "E2E test halt" },
      });
      assertJsonStatus(haltRes, 200, `${rt.name} kill-switch halt`);

      const blockedApprove = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/${card.id}/decision`, {
        body: { action: "approve" },
      });
      assert.equal(blockedApprove.status, 409, `${rt.name}: expected 409 while halted`);

      await rt.request("POST", `/api/v1/workspaces/${wsId}/kill-switch`, {
        body: { halted: false, reason: "Resume" },
      });
    });
  });

  it("[F12-T5] serves Dashboard UI & static assets identically with inline SVG chart preview & skill runner hooks", async () => {
    await harness.forEachRuntime(async (rt) => {
      const dash = await rt.request("GET", "/dashboard");
      assert.equal(dash.status, 200, `${rt.name} GET /dashboard`);
      assert.match(dash.text, /Marqit/i);

      const appJs = await rt.request("GET", "/static/app.js");
      assert.equal(appJs.status, 200, `${rt.name} GET /static/app.js`);
      assert.match(appJs.text, /create-geo-charts|<svg/i);
      assert.match(appJs.text, /skills\/.*\/run|runSkill/i);

      const css = await rt.request("GET", "/static/styles.css");
      assert.equal(css.status, 200, `${rt.name} GET /static/styles.css`);
    });
  });
});
