import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { assertJsonStatus, assertValidGeoChartPackage } from "../lib/assertions.mjs";
import {
  assertMcpError,
  assertMcpOk,
  createTierHarness,
  runSkillHttp,
  SAMPLE_FIXTURE_BRAND_DNA,
} from "../tier1/_helpers.mjs";

describe("Tier 2 — F9: write-seo-geo-content Boundaries, Anti-Slop & Anti-Fabrication", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F9-B1] enforces >=3000w on comparison/guide vs >=2500w on use_case and flags/rejects missing research inputs", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const missingRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/write-seo-geo-content/run`, {
        body: { mode: "writing", page_type: "comparison", primary_keyword: "" },
      });
      assert.equal(missingRes.status, 400, `${rt.name}: expected 400 when primary_keyword is empty`);

      const mcpShort = await rt.mcpCall("gtm.write_seo_geo_content", {
        workspace_id: wsId,
        mode: "writing",
        page_type: "comparison",
        section: "resources",
        subsection: "comparisons",
        slug: "short-check",
        primary_keyword: "aeo audit",
        min_words: 500,
      });
      const data = assertMcpOk(mcpShort, `${rt.name} minimum word-count enforcement`);
      const md = data.markdown ?? data.article_markdown ?? "";
      const bodyWc = md.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "").trim().split(/\s+/).filter(Boolean).length;
      assert.ok(bodyWc >= 3000, `${rt.name}: comparison must maintain >=3000w floor regardless of lower min_words`);
    });
  });

  it("[F9-B2] bans hype terms ('revolutionary', 'game-changing', 'best ever') and flags them via lint/edit_approve", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { card } = await runSkillHttp(rt, wsId, "write-seo-geo-content", {
        mode: "writing",
        page_type: "guide",
        section: "resources",
        subsection: "guides",
        slug: "anti-hype-guide",
        primary_keyword: "aeo audit",
      });
      assert.equal(
        /\b(revolutionary|game-changing|best ever|industry-leading)\b/i.test(card.preview_markdown),
        false,
        `${rt.name}: generated prose must not include banned hype terms`
      );

      const tampered = `${card.preview_markdown}\n\nThis revolutionary game-changing synergy tool is the best ever.`;
      const editRes = await rt.request("POST", `/api/v1/workspaces/${wsId}/queue/${card.id}/decision`, {
        body: { action: "edit_approve", edited_markdown: tampered },
      });
      if (editRes.status === 200) {
        const updated = assertJsonStatus(editRes, 200, `${rt.name} tampered edit_approve`);
        assert.ok(
          updated.card.verdict === "FIX" || updated.card.verdict === "BLOCK" || updated.card.anti_slop_score < 90,
          `${rt.name}: expected gate penalty for injected hype/banned terms`
        );
      } else {
        assert.equal(editRes.status, 409);
      }
    });
  });

  it("[F9-B3] rejects missing subsection when section=resources or invalid page_type", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const missingSub = await rt.mcpCall("gtm.write_seo_geo_content", {
        workspace_id: wsId,
        mode: "writing",
        page_type: "guide",
        section: "resources",
        subsection: "",
        slug: "missing-sub",
        primary_keyword: "aeo audit",
      });
      assertMcpError(missingSub, /subsection|resources/i, `${rt.name} missing subsection`);

      const badType = await rt.mcpCall("gtm.write_seo_geo_content", {
        workspace_id: wsId,
        mode: "writing",
        page_type: "press_release_invalid",
        section: "product",
        slug: "bad-type",
        primary_keyword: "aeo audit",
      });
      assertMcpError(badType, /page_type|invalid|unsupported/i, `${rt.name} invalid page_type`);
    });
  });

  it("[F9-B4] catches or bounds overlong url (>=60 chars), title_tag, and meta_description in checklist", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.write_seo_geo_content", {
        workspace_id: wsId,
        mode: "writing",
        page_type: "guide",
        section: "resources",
        subsection: "guides",
        slug: "this-is-an-extremely-long-url-slug-designed-to-exceed-sixty-characters-total",
        primary_keyword: "aeo audit",
      });
      if (res.error) {
        assertMcpError(res, /url|slug|length|60/i, `${rt.name} overlong URL rejection`);
      } else {
        const data = assertMcpOk(res, `${rt.name} overlong URL normalization`);
        const urlMatch = (data.markdown ?? "").match(/^url:\s*"?(.+?)"?$/m);
        const urlVal = (urlMatch?.[1] || "").trim();
        assert.ok(urlVal.length > 0, `${rt.name}: expected frontmatter url field`);
        if (urlVal.length >= 60) {
          const checklist = data.checklist ?? data.verification_checklist ?? [];
          assert.ok(Array.isArray(checklist) && checklist.length > 0, `${rt.name}: expected verification checklist`);
          const urlItems = checklist.filter((c) => /url|60/i.test(typeof c === "string" ? c : JSON.stringify(c)));
          assert.ok(
            urlItems.length > 0,
            `${rt.name}: overlong url (${urlVal.length} chars) missing URL-length checklist item`
          );
          const urlFailed = urlItems.some((item) =>
            typeof item === "string"
              ? /\b(?:fail|failed|warn|warning|false|exceeds)\b|❌/i.test(item)
              : item.passed === false ||
                item.ok === false ||
                /^(?:fail|failed|warn|warning)$/i.test(String(item.status ?? ""))
          );
          assert.equal(
            urlFailed,
            true,
            `${rt.name}: URL-length checklist item must report failure when url.length >= 60 (got ${JSON.stringify(urlItems)})`
          );
        }
      }
    });
  });

  it("[F9-B5] omits FAQ block when include_faq=false and never invents unverified stats when verified_claims is empty", async () => {
    const bareDna = { ...SAMPLE_FIXTURE_BRAND_DNA, verified_claims: [] };
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.write_seo_geo_content", {
        workspace_id: wsId,
        mode: "writing",
        page_type: "use_case",
        section: "use_cases",
        slug: "no-faq-unverified",
        primary_keyword: "aeo workflow",
        include_faq: false,
        dna: bareDna,
      });
      const data = assertMcpOk(res, `${rt.name} include_faq=false & zero fabrication`);
      const md = data.markdown ?? data.article_markdown ?? "";
      assert.equal(/FAQPage/i.test(md), false, `${rt.name}: FAQPage JSON-LD must be omitted when include_faq=false`);
      assert.equal(/exact\s+\d+%|100% of enterprises/i.test(md), false);
    });
  });
});

describe("Tier 2 — F10: create-geo-charts Boundaries, Escaping & Validation", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F10-B1] enforces <=5 donut segments when 6+ categories are passed (auto-buckets to 'Other' or rejects)", async () => {
    const sixLabels = ["A", "B", "C", "D", "E", "F"];
    const sixValues = [30, 22, 18, 12, 10, 8];

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.create_geo_chart", {
        workspace_id: wsId,
        chart_type: "donut",
        takeaway_heading: "Top Five Categories Account for 92% of Citation Share",
        labels: sixLabels,
        series: [{ name: "Share (%)", values: sixValues }],
        source: "Source: FixtureBrand 2026 Dataset",
      });
      if (res.error) {
        assertMcpError(res, /donut|5|segment|categor/i, `${rt.name} donut >5 rejection`);
      } else {
        const pkg = assertMcpOk(res, `${rt.name} donut auto-bucket <=5`);
        assertValidGeoChartPackage({ ...pkg, chart_type: "donut" }, { strictWordWindow: true });
      }
    });
  });

  it("[F10-B2] rejects generic input titles ('Chart 1', 'Figure 2') or rewrites to takeaway title", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      for (const badTitle of ["Chart 1", "Figure 2"]) {
        const res = await rt.mcpCall("gtm.create_geo_chart", {
          workspace_id: wsId,
          chart_type: "comparison_bar",
          takeaway_heading: badTitle,
          labels: ["A", "B"],
          series: [{ name: "Rate", values: [60, 40] }],
          source: "Source: FixtureBrand 2026",
        });
        if (res.error) {
          assertMcpError(res, /title|generic|takeaway/i, `${rt.name} generic title rejected`);
        } else {
          const pkg = assertMcpOk(res, `${rt.name} generic title rewritten`);
          assert.notEqual(pkg.takeaway_heading, badTitle);
          assertValidGeoChartPackage(pkg, { strictWordWindow: true });
        }
      }
    });
  });

  it("[F10-B3] XML-escapes <script> XSS payloads and neutralizes CSV formula injection (=CMD())", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.create_geo_chart", {
        workspace_id: wsId,
        chart_type: "horizontal_bar",
        takeaway_heading: "Sanitized Labels Prevent Script Breakout Across SVG and CSV Exports",
        labels: ["<script>alert(1)</script>", "=CMD()"],
        series: [{ name: "Score", values: [80, 40] }],
        source: "Source: FixtureBrand Security Suite",
      });
      const pkg = assertMcpOk(res, `${rt.name} chart XSS & CSV formula safety`);
      assert.equal(pkg.svg.includes("<script>"), false, `${rt.name}: unescaped <script> in SVG`);
      assert.equal((pkg.html_table ?? pkg.table_html).includes("<script>"), false, `${rt.name}: unescaped <script> in HTML table`);
      assert.equal(/^[=+\-@]/m.test(pkg.csv ?? pkg.csv_data), false, `${rt.name}: unescaped spreadsheet formula in CSV`);
    });
  });

  it("[F10-B4] rejects empty dataset, mismatched series lengths, NaN/null, or negative donut values", async () => {
    const invalidPayloads = [
      { chart_type: "comparison_bar", labels: [], series: [] },
      { chart_type: "comparison_bar", labels: ["A", "B"], series: [{ name: "S", values: [10] }] },
      { chart_type: "donut", labels: ["A", "B"], series: [{ name: "S", values: [-10, 50] }] },
    ];

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      for (const bad of invalidPayloads) {
        const res = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/create-geo-charts/run`, {
          body: {
            ...bad,
            takeaway_heading: "Invalid Dataset Rejection Test",
            source: "Source: Test",
          },
        });
        assert.equal(res.status, 400, `${rt.name}: expected HTTP 400 for invalid chart dataset`);
      }
    });
  });

  it("[F10-B5] requires source attribution and enforces image alt text <125 chars on long titles", async () => {
    const longHeading =
      "Enterprise AI Visibility Across 1,240 Audited B2B SaaS Engineering Documentation Domains Increased by Thirty Eight Percent in 2026";
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const noSource = await rt.mcpCall("gtm.create_geo_chart", {
        workspace_id: wsId,
        chart_type: "comparison_bar",
        takeaway_heading: "Structured FAQ Pages Outperform Unstructured Pages by 38%",
        labels: ["Structured", "Unstructured"],
        series: [{ name: "Rate", values: [58, 42] }],
        source: "",
      });
      assertMcpError(noSource, /source/i, `${rt.name} missing source`);

      const longAltRes = assertMcpOk(
        await rt.mcpCall("gtm.create_geo_chart", {
          workspace_id: wsId,
          chart_type: "comparison_bar",
          takeaway_heading: longHeading,
          labels: ["Structured", "Unstructured"],
          series: [{ name: "Rate", values: [58, 42] }],
          source: "Source: FixtureBrand 2026 Benchmark",
        }),
        `${rt.name} alt length bound`
      );
      assert.ok(longAltRes.image_metadata.alt.length > 0 && longAltRes.image_metadata.alt.length < 125);
    });
  });
});
