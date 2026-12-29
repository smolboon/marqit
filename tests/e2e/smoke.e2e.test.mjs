import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import {
  assertCopyAndOpenLocked,
  assertJsonStatus,
  assertNoSecretLeaked,
  assertSkillParity,
  assertSsrfBlocked,
  assertValidCsvContract,
  assertValidGeoChartPackage,
  parseRfc4180Csv,
} from "./lib/assertions.mjs";
import { createDualRuntimeHarness } from "./lib/harness.mjs";
import { createAssetsShim, createMemoryKv } from "./lib/kv-shim.mjs";
import { startMockOrigin } from "./lib/mock-origin.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONTRACTS_DIR = path.join(__dirname, "fixtures/contracts");

describe("E2E-M1 Baseline Dual-Runtime Smoke Suite", () => {
  let harness;

  before(async () => {
    harness = await createDualRuntimeHarness();
  });

  after(async () => {
    if (harness) {
      await harness.close();
    }
  });

  it("GET /health returns 200 ok with skills_compiled >= 48 on both runtimes", async () => {
    await harness.forEachRuntime(async (rt) => {
      const res = await rt.request("GET", "/health");
      const json = assertJsonStatus(res, 200, `${rt.name} GET /health`);
      assert.equal(json.status, "ok", `${rt.name}: expected status === "ok"`);
      assert.ok(
        Number(json.skills_compiled) >= 48,
        `${rt.name}: expected skills_compiled >= 48, got ${json.skills_compiled}`
      );
    });
  });

  it("GET /api/v1/skills exposes >= 48 skills and enforces CopyAndOpen + always_escalate on community skills", async () => {
    await harness.forEachRuntime(async (rt) => {
      const res = await rt.request("GET", "/api/v1/skills");
      const skills = assertJsonStatus(res, 200, `${rt.name} GET /api/v1/skills`);
      assert.ok(Array.isArray(skills) && skills.length >= 48, `${rt.name}: expected >= 48 skills`);

      for (const slug of ["community-intent-radar", "subreddit-showhn-pack"]) {
        const found = skills.find((s) => s.slug === slug);
        assert.ok(found, `${rt.name}: missing skill '${slug}'`);
        assertCopyAndOpenLocked(found, { requireAlwaysEscalate: true });
      }
    });
  });

  it("creates and retrieves workspaces via public API and instant audit on both runtimes", async () => {
    await harness.forEachRuntime(async (rt) => {
      const defaultId = await rt.createWorkspace();
      assert.match(defaultId, /^[0-9a-f-]{16,}$/i, `${rt.name}: invalid default workspace UUID '${defaultId}'`);

      const listRes = await rt.request("GET", "/api/v1/workspaces");
      const workspaces = assertJsonStatus(listRes, 200, `${rt.name} GET /api/v1/workspaces`);
      assert.ok(Array.isArray(workspaces) && workspaces.length >= 1);

      const brandWsId = await rt.createWorkspace("https://fixture-brand.example.test");
      assert.match(brandWsId, /^[0-9a-f-]{16,}$/i, `${rt.name}: invalid brand workspace UUID '${brandWsId}'`);

      const overviewRes = await rt.request("GET", `/api/v1/workspaces/${brandWsId}/overview`);
      const overview = assertJsonStatus(overviewRes, 200, `${rt.name} GET /overview`);
      assert.equal(overview.workspace_id ?? overview.workspace?.id, brandWsId);
    });
  });

  it("blocks SSRF attempts across loopback, IMDS, IPv4-mapped IPv6, and RFC1918 on both runtimes", async () => {
    const blockedTargets = [
      "http://127.0.0.1/",
      "http://169.254.169.254/latest/meta-data",
      "http://[::ffff:127.0.0.1]/",
      "http://10.0.0.1/",
    ];

    await harness.forEachRuntime(async (rt) => {
      for (const target of blockedTargets) {
        const res = await rt.request("POST", "/api/audit/instant", {
          body: { url: target },
        });
        assertSsrfBlocked(res, `${rt.name} SSRF (${target})`);
      }
    });

    // Fail-closed network isolation: direct unallowlisted fetch (including mockOrigin's loopback port and internet) throws
    await assert.rejects(
      () => globalThis.fetch(harness.mockOrigin.baseUrl),
      /E2E_NETWORK_ISOLATION_ERROR/
    );
    await assert.rejects(
      () => globalThis.fetch("https://unmocked-external-host.example.com/"),
      /E2E_NETWORK_ISOLATION_ERROR/
    );
  });

  it("hard-locks community-intent-radar skill run to CopyAndOpen + always_escalate on both runtimes", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/community-intent-radar/run`);
      const card = assertJsonStatus(res, 200, `${rt.name} run community-intent-radar`);
      assertCopyAndOpenLocked(card, { requireAlwaysEscalate: true });
    });
  });

  it("POST /mcp supports tools/list (>= 5 tools) and tools/call gtm.list_skills (>= 48 skills)", async () => {
    await harness.forEachRuntime(async (rt) => {
      const listRes = await rt.request("POST", "/mcp", {
        body: { jsonrpc: "2.0", id: 1, method: "tools/list", params: {} },
      });
      const listJson = assertJsonStatus(listRes, 200, `${rt.name} MCP tools/list`);
      const tools = listJson.result?.tools;
      assert.ok(Array.isArray(tools) && tools.length >= 5, `${rt.name}: expected >= 5 MCP tools`);

      const callRes = await rt.mcpCall("gtm.list_skills", {});
      assert.equal(callRes.status, 200);
      assert.equal(callRes.error, null);
      assert.ok(callRes.parsed && Number(callRes.parsed.count) >= 48);
      assert.equal(callRes.parsed.skills.length, callRes.parsed.count);
    });
  });

  it("verifies cross-runtime SKILL_CATALOG parity for all shared slugs", async () => {
    const rustRes = await harness.rust.request("GET", "/api/v1/skills");
    const cfRes = await harness.cf.request("GET", "/api/v1/skills");
    const rustSkills = assertJsonStatus(rustRes, 200, "rust skills");
    const cfSkills = assertJsonStatus(cfRes, 200, "cf skills");

    const cfBySlug = new Map(cfSkills.map((s) => [s.slug, s]));
    let compared = 0;
    for (const rSkill of rustSkills) {
      const cSkill = cfBySlug.get(rSkill.slug);
      if (cSkill) {
        assertSkillParity(rSkill, cSkill);
        compared += 1;
      }
    }
    assert.ok(compared >= 48, `Expected >= 48 shared skills between runtimes, compared ${compared}`);
  });

  it("never persists BYOK secrets passed in X-Marqit-SerpApi-Key header on either runtime", async () => {
    const canarySecret = "sk_e2e_canary_serpapi_991188";
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace("https://fixture-brand.example.test");
      const res = await rt.request("POST", `/api/v1/workspaces/${wsId}/lint`, {
        headers: {
          "X-Marqit-SerpApi-Key": canarySecret,
        },
        body: {
          text: "FixtureBrand audits robots.txt, llms.txt, and Schema.org JSON-LD deterministically for developer teams.",
          channel: "seo",
        },
      });
      assertJsonStatus(res, 200, `${rt.name} lint with BYOK header`);
      await assertNoSecretLeaked(rt, canarySecret, res);
    });
  });

  it("validates positive and negative CSV contract fixtures via assertValidCsvContract", () => {
    const kwValid = fs.readFileSync(path.join(CONTRACTS_DIR, "keywords.valid.csv"), "utf8");
    const kwInvalid = fs.readFileSync(path.join(CONTRACTS_DIR, "keywords.invalid.csv"), "utf8");
    const kwRefs = fs.readFileSync(path.join(CONTRACTS_DIR, "keywords.refs.csv"), "utf8");

    const prValid = fs.readFileSync(path.join(CONTRACTS_DIR, "prompts.valid.csv"), "utf8");
    const prInvalid = fs.readFileSync(path.join(CONTRACTS_DIR, "prompts.invalid.csv"), "utf8");
    const prRefs = fs.readFileSync(path.join(CONTRACTS_DIR, "prompts.refs.csv"), "utf8");

    const plValid = fs.readFileSync(path.join(CONTRACTS_DIR, "plan.valid.csv"), "utf8");
    const plInvalid = fs.readFileSync(path.join(CONTRACTS_DIR, "plan.invalid.csv"), "utf8");

    const kwRes = assertValidCsvContract("keywords", kwValid);
    assert.ok(kwRes.rowCount >= 10);
    assert.throws(() => assertValidCsvContract("keywords", kwInvalid));

    const prRes = assertValidCsvContract("prompts", prValid);
    assert.ok(prRes.rowCount >= 20);
    assert.throws(() => assertValidCsvContract("prompts", prInvalid));

    const plRes = assertValidCsvContract("plan", plValid, { keywords: kwRefs, prompts: prRefs });
    assert.ok(plRes.rowCount >= 5);
    assert.throws(() => assertValidCsvContract("plan", plInvalid, { keywords: kwRefs, prompts: prRefs }));

    // Verify UTF-16LE BOM exists on ahrefs.utf16le.csv and semrush.csv has Volume=0 test rows
    const ahrefsBytes = fs.readFileSync(path.join(CONTRACTS_DIR, "ahrefs.utf16le.csv"));
    assert.equal(ahrefsBytes[0], 0xff);
    assert.equal(ahrefsBytes[1], 0xfe);
    const semrushText = fs.readFileSync(path.join(CONTRACTS_DIR, "semrush.csv"), "utf8");
    assert.match(semrushText, /,0,/);
  });

  it("verifies kv-shim, assets-shim, mock-origin audit-site & Group B routes, and assertValidGeoChartPackage", async () => {
    // 1. KV + Assets shims
    const kv = createMemoryKv();
    await kv.put("k1", JSON.stringify({ hello: "world" }), { expirationTtl: 60, metadata: { v: 1 } });
    assert.deepEqual(await kv.get("k1", "json"), { hello: "world" });
    const withMeta = await kv.getWithMetadata("k1", "json");
    assert.deepEqual(withMeta.metadata, { v: 1 });
    const listed = await kv.list({ prefix: "k" });
    assert.equal(listed.keys.length, 1);
    assert.equal(kv.containsSecret("world"), true);
    await kv.delete("k1");
    assert.equal(await kv.get("k1"), null);

    const assets = createAssetsShim();
    const landingRes = await assets.fetch(new Request("https://marqit.si/index.html"));
    assert.equal(landingRes.status, 200);
    assert.match(landingRes.headers.get("content-type") || "", /text\/html/);
    const missingAsset = await assets.fetch(new Request("https://marqit.si/does-not-exist.txt"));
    assert.equal(missingAsset.status, 404);

    // 2. Mock-origin synthetic routes via intercepted globalThis.fetch
    const brandHome = await globalThis.fetch("https://fixture-brand.example.test/");
    assert.equal(brandHome.status, 200);
    const wellKnownLlms = await globalThis.fetch("https://fixture-brand.example.test/.well-known/llms.txt");
    assert.equal(wellKnownLlms.status, 200);
    const broken = await globalThis.fetch("https://fixture-brand.example.test/404-broken");
    assert.equal(broken.status, 404);
    const paywall = await globalThis.fetch("https://fixture-brand.example.test/403-paywall");
    assert.equal(paywall.status, 403);
    const suggest = await globalThis.fetch("https://www.google.com/complete/search?client=firefox&q=aeo");
    assert.equal(suggest.status, 200);
    const suggestJson = await suggest.json();
    assert.equal(suggestJson[0], "aeo");

    // 3. Subdomain routing for *.fixture-brand.example.test resolves to Group A audit-site HTML
    const subBrandHome = await globalThis.fetch("https://brand2.fixture-brand.example.test/");
    assert.equal(subBrandHome.status, 200);
    assert.match(subBrandHome.headers.get("content-type") || "", /text\/html/);
    const subBrandHtml = await subBrandHome.text();
    assert.match(subBrandHtml, /<!DOCTYPE html>/i);

    // 4. GEO chart package assertion sanity check + regression guards
    const chartSvg = fs.readFileSync(path.join(__dirname, "fixtures/audit-site/chart.svg"), "utf8");
    const validPkg = {
      takeaway_heading: "Structured AEO Pages Earn 38% More AI Citations",
      key_finding:
        "Across 1,240 audited B2B SaaS domains, pages structured with direct 40-to-60-word answers and FAQPage JSON-LD blocks earned 58% citation visibility compared with 42% for unstructured documentation pages.",
      svg: chartSvg,
      source_line: "Source: FixtureBrand 2025 Benchmark (n = 1,240 B2B SaaS domains)",
      what_this_means: "Adding structured answers and semantic HTML tables directly increases AI engine retrieval.",
      html_table: "<table><thead><tr><th>Cohort</th><th>Rate</th></tr></thead><tbody><tr><td>Structured</td><td>58%</td></tr></tbody></table>",
      csv: "cohort,rate\nStructured,58\nUnstructured,42\n",
      dataset_jsonld: {
        "@context": "https://schema.org",
        "@type": "Dataset",
        name: "FixtureBrand 2025 AI Citation Benchmark",
        description: "Citation rates across 1,240 B2B SaaS domains.",
      },
      image_metadata: {
        filename: "ai-citation-benchmark.svg",
        alt: "Structured AEO pages earn 58% AI citations versus 42% for unstructured pages.",
        figcaption: "AI citation comparison across 1,240 domains.",
      },
    };
    assertValidGeoChartPackage(validPkg);

    // 4a. RFC-4180 CSV rejects trailing unquoted characters after a closing quote
    assert.throws(() => parseRfc4180Csv('a,b\n"hello"world,2'), /after closing quote/i);
    assert.deepEqual(parseRfc4180Csv('a,b\n"hello""world",2'), [
      ["a", "b"],
      ['hello"world', "2"],
    ]);

    // 4b. Donut chart enforces <= 5 segments (6 <path> throws; 5 <path> + 1 center <circle> passes)
    const makeDonutSvg = (pathCount, circleCount = 1) => {
      const paths = Array.from({ length: pathCount }, (_, i) => `<path d="M0,0 L${i + 1},1" fill="#2563EB"/>`).join("");
      const circles = Array.from({ length: circleCount }, () => `<circle cx="50" cy="50" r="20" fill="#FFFFFF"/>`).join("");
      return `<svg viewBox="0 0 680 360" role="img" aria-labelledby="t d"><title id="t">T</title><desc id="d">D</desc><rect width="680" height="360" fill="#FFFFFF"/>${paths}${circles}<text x="10" y="20">10%</text></svg>`;
    };
    assertValidGeoChartPackage({ ...validPkg, chart_type: "donut", svg: makeDonutSvg(5, 1) });
    assert.throws(
      () => assertValidGeoChartPackage({ ...validPkg, chart_type: "donut", svg: makeDonutSvg(6, 0) }),
      /<= 5 segments/
    );

    // 4c. HTML string branch rejects dark-background <rect fill="#000000"/>
    const buildChartHtml = (bgFill) => `
      <section>
        <h2>Structured AEO Pages Earn 38% More AI Citations</h2>
        <svg viewBox="0 0 680 360" role="img" aria-labelledby="ct cd">
          <title id="ct">Chart Title</title>
          <desc id="cd">Chart Description</desc>
          <rect width="680" height="360" fill="${bgFill}"/>
          <text x="10" y="20">58%</text>
        </svg>
        <p>Source: FixtureBrand 2025 Benchmark</p>
        <h3>What This Means</h3>
        <p>Structured answers increase retrieval.</p>
        <table><thead><tr><th>Cohort</th></tr></thead><tbody><tr><td>58%</td></tr></tbody></table>
        <script type="application/ld+json">{"@type":"Dataset","name":"D","description":"Desc"}</script>
      </section>
    `;
    assertValidGeoChartPackage(buildChartHtml("#FFFFFF"));
    assert.throws(
      () => assertValidGeoChartPackage(buildChartHtml("#000000")),
      /must not be dark/i
    );
  });

  it("preserves cf.cookieJar when cf.request receives an explicit Cookie header", async () => {
    const beforeJar = new Map(harness.cf.cookieJar);
    const res = await harness.cf.request("GET", "/api/v1/workspaces", {
      headers: { Cookie: "marqit_sid=one_off_explicit_session_1234" },
    });
    assertJsonStatus(res, 200, "cf explicit Cookie header");
    assert.deepEqual(harness.cf.cookieJar, beforeJar);
  });
});

describe("E2E-M1 Hygiene & CLI Guardrails", () => {
  it("restores strict === identity of globalThis.fetch on restoreGlobalFetchMock()", async () => {
    const beforeFetch = globalThis.fetch;
    const mock = await startMockOrigin();
    try {
      mock.installGlobalFetchMock();
      assert.notEqual(globalThis.fetch, beforeFetch);
      mock.restoreGlobalFetchMock();
      assert.equal(globalThis.fetch, beforeFetch);
    } finally {
      await mock.close();
    }
  });

  it("rejects unknown CLI flags and bare --tier in run-e2e.mjs with exit code 2", () => {
    const runnerPath = path.join(__dirname, "run-e2e.mjs");
    for (const args of [["--bogus"], ["--tier"], ["--tier=99"]]) {
      const proc = spawnSync(process.execPath, [runnerPath, ...args], {
        encoding: "utf8",
      });
      assert.equal(proc.status, 2, `Expected exit 2 for ${args.join(" ")}, got ${proc.status}: ${proc.stderr}`);
    }
  });
});
