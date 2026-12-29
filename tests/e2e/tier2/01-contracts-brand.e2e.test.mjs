import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import {
  assertJsonStatus,
  assertNoSecretLeaked,
  assertSsrfBlocked,
  assertValidCsvContract,
} from "../lib/assertions.mjs";
import {
  assertBrandDna12Sections,
  assertMcpError,
  assertMcpOk,
  createTierHarness,
  loadContractFixture,
  runSkillHttp,
} from "../tier1/_helpers.mjs";

describe("Tier 2 — F1: CSV Contract Boundaries & Rejections", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F1-B1] rejects keywords.invalid.csv with structured errors for 4w, uppercase, volume=0, kd>100, intent, and missing pillar", async () => {
    const kwInvalid = loadContractFixture("keywords.invalid.csv");
    assert.throws(() => assertValidCsvContract("keywords", kwInvalid));

    await harness.forEachRuntime(async (rt) => {
      const res = await rt.mcpCall("gtm.validate_csv_contracts", {
        kind: "keywords",
        csv: kwInvalid,
      });
      const data = assertMcpOk(res, `${rt.name} invalid keywords`);
      assert.equal(data.valid, false, `${rt.name}: expected valid=false`);
      assert.ok(Array.isArray(data.errors) && data.errors.length >= 5, `${rt.name}: expected >=5 structured errors`);
    });
  });

  it("[F1-B2] rejects prompts.invalid.csv and duplicate prompts differing only by trailing '?'", async () => {
    const prInvalid = loadContractFixture("prompts.invalid.csv");
    assert.throws(() => assertValidCsvContract("prompts", prInvalid));

    const prValid = loadContractFixture("prompts.valid.csv");
    const lines = prValid.trim().split(/\r?\n/);
    const dupRow = lines[1].replace(/\?/, "");
    const prDup = [...lines, dupRow].join("\n");
    assert.throws(() => assertValidCsvContract("prompts", prDup), /duplicate prompt/i);

    await harness.forEachRuntime(async (rt) => {
      const r1 = assertMcpOk(
        await rt.mcpCall("gtm.validate_csv_contracts", { kind: "prompts", csv: prInvalid }),
        `${rt.name} invalid prompts`
      );
      assert.equal(r1.valid, false);
      assert.ok(r1.errors.length >= 3);

      const r2 = assertMcpOk(
        await rt.mcpCall("gtm.validate_csv_contracts", { kind: "prompts", csv: prDup }),
        `${rt.name} duplicate ? prompt`
      );
      assert.equal(r2.valid, false);
    });
  });

  it("[F1-B3] rejects plan.invalid.csv (Bad-Page-ID, subsection mismatch, no p1, short why_it_matters, broken cross-refs)", async () => {
    const plInvalid = loadContractFixture("plan.invalid.csv");
    const kwRefs = loadContractFixture("keywords.refs.csv");
    const prRefs = loadContractFixture("prompts.refs.csv");
    assert.throws(() => assertValidCsvContract("plan", plInvalid, { keywords: kwRefs, prompts: prRefs }));

    await harness.forEachRuntime(async (rt) => {
      const res = await rt.mcpCall("gtm.validate_csv_contracts", {
        kind: "plan",
        csv: plInvalid,
        keywords_csv: kwRefs,
        prompts_csv: prRefs,
      });
      const data = assertMcpOk(res, `${rt.name} invalid plan`);
      assert.equal(data.valid, false);
      assert.ok(data.errors.length >= 4);
    });
  });

  it("[F1-B4] rejects markdown code fences (```csv) and leading prose on all 3 contract kinds", async () => {
    const kwValid = loadContractFixture("keywords.valid.csv");
    const prValid = loadContractFixture("prompts.valid.csv");
    const plValid = loadContractFixture("plan.valid.csv");

    for (const [kind, csv] of [
      ["keywords", `\`\`\`csv\n${kwValid}\n\`\`\``],
      ["prompts", `Here is your CSV:\n${prValid}`],
      ["plan", `\`\`\`\n${plValid}\n\`\`\``],
    ]) {
      assert.throws(() => assertValidCsvContract(kind, csv));
      await harness.forEachRuntime(async (rt) => {
        const res = await rt.mcpCall("gtm.validate_csv_contracts", { kind, csv });
        const data = assertMcpOk(res, `${rt.name} fenced/prose ${kind}`);
        assert.equal(data.valid, false, `${rt.name} ${kind}: expected valid=false for fence/prose`);
      });
    }
  });

  it("[F1-B5] rejects malformed RFC-4180 CSV (unclosed quotes, ragged columns, header mismatch)", async () => {
    const unclosed = 'keyword,volume,kd,intent,priority,cluster,is_pillar,ai_overview_present,source,notes\n"aeo audit,100,10,commercial,easy_win,c,true,false,ahrefs,ok';
    const ragged = 'keyword,volume,kd,intent,priority,cluster,is_pillar,ai_overview_present,source,notes\naeo audit,100,10';
    const wrongHeader = loadContractFixture("keywords.valid.csv").replace("keyword,volume,", "term,vol,");

    await harness.forEachRuntime(async (rt) => {
      for (const badCsv of [unclosed, ragged, wrongHeader]) {
        const res = await rt.mcpCall("gtm.validate_csv_contracts", { kind: "keywords", csv: badCsv });
        const data = assertMcpOk(res, `${rt.name} malformed RFC-4180`);
        assert.equal(data.valid, false);
        assert.ok(data.errors.length >= 1);
      }
    });
  });
});

describe("Tier 2 — F2: research-brand Boundaries, SSRF & Secret Isolation", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness({
      mockOriginOptions: {
        extraRoutes: {
          "missing-pages.fixture-brand.example.test/pricing": {
            status: 404,
            headers: { "Content-Type": "text/html" },
            body: "<h1>Not Found</h1>",
          },
          "missing-pages.fixture-brand.example.test/customers": {
            status: 404,
            headers: { "Content-Type": "text/html" },
            body: "<h1>Not Found</h1>",
          },
          "missing-pages.fixture-brand.example.test/case-studies": {
            status: 404,
            headers: { "Content-Type": "text/html" },
            body: "<h1>Not Found</h1>",
          },
          "missing-pages.fixture-brand.example.test/blog": {
            status: 404,
            headers: { "Content-Type": "text/html" },
            body: "<h1>Not Found</h1>",
          },
          "redirect-ssrf.fixture-brand.example.test/": {
            status: 302,
            headers: { Location: "http://169.254.169.254/latest/meta-data" },
            body: "",
          },
          "thin-site.fixture-brand.example.test/": {
            status: 200,
            headers: { "Content-Type": "text/html" },
            body: "<!doctype html><html><head><title>ThinBrand</title></head><body><h1>ThinBrand</h1><p>Minimal early landing page with no pricing or case studies yet.</p></body></html>",
          },
          "thin-site.fixture-brand.example.test/about": { status: 404, body: "Not Found" },
          "thin-site.fixture-brand.example.test/about-us": { status: 404, body: "Not Found" },
          "thin-site.fixture-brand.example.test/pricing": { status: 404, body: "Not Found" },
          "thin-site.fixture-brand.example.test/product": { status: 404, body: "Not Found" },
          "thin-site.fixture-brand.example.test/features": { status: 404, body: "Not Found" },
          "thin-site.fixture-brand.example.test/blog": { status: 404, body: "Not Found" },
          "thin-site.fixture-brand.example.test/customers": { status: 404, body: "Not Found" },
          "thin-site.fixture-brand.example.test/case-studies": { status: 404, body: "Not Found" },
        },
      },
    });
  });

  after(async () => {
    await harness?.close();
  });

  it("[F2-B1] skips 404 subpages gracefully and emits 'Not disclosed' without fabricating pricing/funding", async () => {
    const wsId = await harness.cf.createWorkspace("missing-pages.fixture-brand.example.test");
    const { card, payload } = await runSkillHttp(harness.cf, wsId, "research-brand", {
      url: "https://missing-pages.fixture-brand.example.test/",
    });
    const md = payload.brand_dna_markdown ?? card.preview_markdown;
    assertBrandDna12Sections(md, "cf missing pages");
    assert.match(md, /Not disclosed/i);
  });

  it("[F2-B2] blocks SSRF targets (loopback, IMDS, RFC1918, IPv4-mapped IPv6, :8080, file://) on research-brand", async () => {
    const ssrfTargets = [
      "http://127.0.0.1/",
      "http://169.254.169.254/latest/meta-data",
      "http://10.0.0.1/",
      "http://[::ffff:127.0.0.1]/",
      "https://fixture-brand.example.test:8080/",
      "file:///etc/passwd",
    ];

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      for (const url of ssrfTargets) {
        const res = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/research-brand/run`, {
          body: { url },
        });
        assertSsrfBlocked(res, `${rt.name} research-brand SSRF (${url})`);

        const mcp = await rt.mcpCall("gtm.research_brand", { workspace_id: wsId, url });
        assertMcpError(mcp, /ssrf|blocked|non-public|private|port|http\/https|invalid url/i, `${rt.name} MCP SSRF`);
      }
    });
  });

  it("[F2-B3] blocks 302 redirect-to-IMDS SSRF trap across redirect hops on cf", async () => {
    const wsId = await harness.cf.createWorkspace();
    const res = await harness.cf.request("POST", `/api/v1/workspaces/${wsId}/skills/research-brand/run`, {
      body: { url: "https://redirect-ssrf.fixture-brand.example.test/" },
    });
    assertSsrfBlocked(res, "cf redirect-to-SSRF");
  });

  it("[F2-B4] populates Content Gaps honestly on thin single-page site without inventing social proof", async () => {
    const wsId = await harness.cf.createWorkspace("thin-site.fixture-brand.example.test");
    const mcpRes = await harness.cf.mcpCall("gtm.research_brand", {
      workspace_id: wsId,
      url: "https://thin-site.fixture-brand.example.test/",
    });
    const data = assertMcpOk(mcpRes, "cf thin-site research-brand");
    const md = data.brand_dna_markdown ?? data.markdown;
    assertBrandDna12Sections(md, "cf thin-site");
    assert.match(md, /## Content Gaps[\s\S]*(not|missing|no|gap|disclosed)/i);
    assert.match(md, /Not disclosed/i);
  });

  it("[F2-B5] never persists BYOK search/LLM canary secrets passed to research-brand on either runtime", async () => {
    const byokCanary = "sk_byok_f2_canary_771122";
    const serpCanary = "serp_f2_canary_334455";

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { res } = await runSkillHttp(
        rt,
        wsId,
        "research-brand",
        { url: "https://f2-b5.fixture-brand.example.test/" },
        {
          "X-Marqit-Byok-Provider": "openai",
          "X-Marqit-Byok-Key": byokCanary,
          "X-Marqit-SerpApi-Key": serpCanary,
        }
      );
      await assertNoSecretLeaked(rt, byokCanary, res);
      await assertNoSecretLeaked(rt, serpCanary, res);
    });
  });
});
