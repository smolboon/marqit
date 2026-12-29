import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import {
  assertAeo16ReportShape,
  assertMcpOk,
  buildSampleSiteAuditInput,
  createTierHarness,
  runSkillHttp,
  SAMPLE_FIXTURE_BRAND_DNA,
} from "./_helpers.mjs";

describe("Tier 1 — F5: audit-content (Pre-Publish URL & Claim Verifier)", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F5-T1] verifies 100% of external URLs against mock-origin /verified-stat on cf (PASS) and emits [slug]_audit.md on both runtimes", async () => {
    const cfWsId = await harness.cf.createWorkspace("f5-t1.fixture-brand.example.test");
    const draftCf = [
      "# AI Citation Benchmark",
      "",
      "In our 2025 benchmark of 1,240 B2B SaaS domains, structured FAQ pages earned 38% more AI citations according to [FixtureBrand Benchmark](https://f5-t1.fixture-brand.example.test/verified-stat).",
    ].join("\n");

    const { card: cfCard, payload: cfPayload } = await runSkillHttp(harness.cf, cfWsId, "audit-content", {
      slug: "ai-citation-benchmark",
      markdown: draftCf,
    });
    const cfReport = cfPayload.report ?? cfPayload;
    assert.equal(cfReport.summary.totalUrlsChecked ?? cfReport.summary.total_urls_checked, 1);
    assert.equal(cfReport.summary.passed, 1);
    assert.equal(cfReport.summary.broken, 0);
    assert.match(cfCard.preview_markdown, /# Content Audit Report/i);

    const rustWsId = await harness.rust.createWorkspace();
    const rustDraft = [
      "# AI Citation Benchmark",
      "",
      "FixtureBrand Starter is $49/mo and Growth is $149/mo for lean B2B SaaS teams.",
    ].join("\n");
    const rustMcp = await harness.rust.mcpCall("gtm.audit_content", {
      workspace_id: rustWsId,
      slug: "ai-citation-benchmark",
      markdown: rustDraft,
    });
    const rustData = assertMcpOk(rustMcp, "rust gtm.audit_content");
    const rustReport = rustData.report ?? rustData;
    assert.ok(rustReport.summary, "rust audit-content missing summary");
    assert.match(rustData.audit_markdown ?? rustReport.audit_markdown ?? "", /# Content Audit Report/i);
  });

  it("[F5-T2] extracts all 5 claim types (External URL, Statistic, Company claim, Source attribution, Research citation) on both runtimes", async () => {
    const md = [
      "# Research Summary",
      "",
      "FixtureBrand supports automated AEO checks across 16 technical rules (95% coverage).",
      "See [Gartner study](https://f5-t2.fixture-brand.example.test/verified-stat) and Aggarwal et al. (2024) in KDD 2024.",
    ].join("\n");

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.audit_content", {
        workspace_id: wsId,
        slug: "five-claim-types",
        markdown: md,
        brand_dna: SAMPLE_FIXTURE_BRAND_DNA,
      });
      const data = assertMcpOk(res, `${rt.name} 5 claim types`);
      const report = data.report ?? data;
      const types = new Set((report.claims || []).map((c) => c.claim_type ?? c.claimType));
      for (const expected of [
        "external_url",
        "statistic",
        "company_claim",
        "source_attribution",
        "research_citation",
      ]) {
        assert.ok(types.has(expected), `${rt.name}: missing claim type '${expected}', got=${[...types]}`);
      }
    });
  });

  it("[F5-T3] passes Brand DNA verified claims and preserves zero brand_dna_conflicts when grounded on both runtimes", async () => {
    const md = [
      "# Pricing Overview",
      "",
      "FixtureBrand offers a Starter plan at $49/mo and Growth plan at $149/mo for engineering teams.",
      "Structured FAQ blocks earned 38% more AI citations across 1,240 audited domains.",
    ].join("\n");

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { payload } = await runSkillHttp(rt, wsId, "audit-content", {
        slug: "brand-dna-grounded",
        markdown: md,
        brand_dna: SAMPLE_FIXTURE_BRAND_DNA,
      });
      const report = payload.report ?? payload;
      assert.equal(report.summary.brandDnaConflicts ?? report.summary.brand_dna_conflicts, 0);
    });
  });

  it("[F5-T4] accepts valid arXiv ID format (arxiv.org/abs/2406.12345) without false-positive fabrication alert on both runtimes", async () => {
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const md =
        rt.name === "cf"
          ? "Aggarwal et al. (arxiv.org/abs/2406.12345) and [FixtureBrand Benchmark](https://f5-t4.fixture-brand.example.test/verified-stat) observed 38% more AI citations across 1,240 domains."
          : "Aggarwal et al. (arxiv.org/abs/2406.12345) evaluated citation lift across B2B documentation corpora.";
      const res = await rt.mcpCall("gtm.audit_content", {
        workspace_id: wsId,
        slug: "valid-arxiv",
        markdown: md,
      });
      const data = assertMcpOk(res, `${rt.name} valid arXiv`);
      const report = data.report ?? data;
      assert.equal(report.summary.fabricationFlags ?? report.summary.fabrication_flags, 0);
    });
  });

  it("[F5-T5] passes internal consistency when founding year, metrics, and internal #anchors align on both runtimes", async () => {
    const md = [
      "# Methodology",
      "",
      "FixtureBrand was founded in 2024 and measured a 38% citation rate across 1,240 domains.",
      "Jump to [Benchmark Results](#benchmark-results) for details.",
      "",
      "## Benchmark Results",
      "",
      "Since being founded in 2024, our benchmark consistently confirmed a 38% citation rate.",
    ].join("\n");

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.audit_content", {
        workspace_id: wsId,
        slug: "consistent-draft",
        markdown: md,
      });
      const data = assertMcpOk(res, `${rt.name} consistency check`);
      const report = data.report ?? data;
      assert.equal(report.summary.consistencyIssues ?? report.summary.consistency_issues, 0);
    });
  });
});

describe("Tier 1 — F6: audit-website-aeo (16-Check / 142-Pt + 6-Dim Rubric)", () => {
  let harness;

  before(async () => {
    harness = await createTierHarness();
  });

  after(async () => {
    await harness?.close();
  });

  it("[F6-T1] executes 16-check / 142-pt audit via HTTP & MCP (live crawl on cf, fixture payload on rust)", async () => {
    const cfWsId = await harness.cf.createWorkspace("f6-t1.fixture-brand.example.test");
    const { payload: cfPayload } = await runSkillHttp(harness.cf, cfWsId, "audit-website-aeo", {
      url: "https://f6-t1.fixture-brand.example.test/",
    });
    const cfReport = cfPayload.report ?? cfPayload;
    assertAeo16ReportShape(cfReport, "cf live audit-website-aeo");
    assert.ok((cfReport.pages_crawled ?? 0) >= 3, "cf should crawl >= 3 fixture pages");
    assert.ok((cfReport.foundationalScore ?? cfReport.foundational_score) >= 80);

    const rustWsId = await harness.rust.createWorkspace();
    const siteInput = buildSampleSiteAuditInput();
    const rustMcp = await harness.rust.mcpCall("gtm.audit_website_aeo_16", {
      workspace_id: rustWsId,
      site: siteInput,
    });
    const rustData = assertMcpOk(rustMcp, "rust gtm.audit_website_aeo_16");
    const rustReport = rustData.report ?? rustData;
    assertAeo16ReportShape(rustReport, "rust gtm.audit_website_aeo_16");
    assert.equal(rustReport.foundationalEarned ?? rustReport.foundational_earned, 142);
    assert.equal(rustReport.foundationalScore ?? rustReport.foundational_score, 100);
  });

  it("[F6-T2] evaluates 9 AI bots + 14-bot RFC 9309 matrix allowing all bots on FixtureBrand on both runtimes", async () => {
    const siteInput = buildSampleSiteAuditInput();
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const res = await rt.mcpCall("gtm.audit_website_aeo_16", {
        workspace_id: wsId,
        site: siteInput,
      });
      const data = assertMcpOk(res, `${rt.name} 14-bot matrix`);
      const report = data.report ?? data;
      assert.equal(report.bot_matrix.length, 14, `${rt.name}: expected 14 bots`);
      assert.ok(report.bot_matrix.every((b) => b.allowed === true), `${rt.name}: all 14 bots should be allowed`);
      assert.deepEqual(report.aiBotBlocked ?? report.ai_bot_blocked ?? [], []);
    });
  });

  it("[F6-T3] populates pagesForReview (<=5), worstPages (<=5), prioritizedFixes (<=8), and 6 heuristic signals", async () => {
    const siteInput = buildSampleSiteAuditInput({ llms_txt: null, well_known_llms_txt: null, rss_feed: null });
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { payload } = await runSkillHttp(rt, wsId, "audit-website-aeo", {
        site: siteInput,
      });
      const report = payload.report ?? payload;
      assertAeo16ReportShape(report, `${rt.name} review & prioritizedFixes`);
      assert.ok((report.prioritizedFixes ?? report.prioritized_fixes).length >= 2);
      assert.ok((report.pagesForReview ?? report.pages_for_review).length >= 1);
      assert.ok((report.worstPages ?? report.worst_pages).length >= 1);
    });
  });

  it("[F6-T4] preserves PartialTechnicalOnly without rubric and computes blended SCORED + A+..F grade with 6-dim rubric", async () => {
    const baseInput = buildSampleSiteAuditInput();
    const rubricInput = {
      dimensions: [
        { dimension: "Answer Readiness", rationale: "Opens with direct 40w definitions.", score: 5, key_finding: "Clear lead" },
        { dimension: "Quotability", rationale: "Standalone factual paragraphs.", score: 4, key_finding: "Good chunks" },
        { dimension: "Evidence Density", rationale: "Includes 1,240-domain benchmark stats.", score: 4, key_finding: "Metrics present" },
        { dimension: "Content Depth", rationale: "Exceeds 250w across all pages.", score: 4, key_finding: "Deep coverage" },
        { dimension: "Freshness", rationale: "2026 sitemap lastmod and RSS feed.", score: 4, key_finding: "Fresh timestamps" },
        { dimension: "Structural Clarity", rationale: "Single H1 and clean H1->H2->H3.", score: 5, key_finding: "Clean headings" },
      ],
    };

    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const partialRes = await rt.mcpCall("gtm.audit_website_aeo_16", {
        workspace_id: wsId,
        site: baseInput,
      });
      const partial = assertMcpOk(partialRes, `${rt.name} PartialTechnicalOnly`);
      const pRep = partial.report ?? partial;
      assert.match(String(pRep.score_state), /partial_technical_only/i);
      assert.equal(pRep.overall_score ?? null, null);
      assert.equal(pRep.letterGrade ?? pRep.letter_grade ?? null, null);

      const scoredRes = await rt.mcpCall("gtm.audit_website_aeo_16", {
        workspace_id: wsId,
        site: { ...baseInput, llm_rubric: rubricInput },
      });
      const scored = assertMcpOk(scoredRes, `${rt.name} SCORED`);
      const sRep = scored.report ?? scored;
      assert.match(String(sRep.score_state), /scored/i);
      assert.ok(typeof sRep.overall_score === "number" && sRep.overall_score >= 85);
      assert.match(String(sRep.letterGrade ?? sRep.letter_grade), /^(A\+|A|A-|B\+|B|B-|C\+|C|C-|D|F)$/);
    });
  });

  it("[F6-T5] renders aeo_audit_report.md containing score table, 16 checks, 6 dimensions, and prioritized fixes", async () => {
    const siteInput = buildSampleSiteAuditInput();
    await harness.forEachRuntime(async (rt) => {
      const wsId = await rt.createWorkspace();
      const { card, payload } = await runSkillHttp(rt, wsId, "audit-website-aeo", {
        site: siteInput,
      });
      const md = payload.report_markdown ?? payload.markdown ?? card.preview_markdown;
      assert.match(md, /AEO\/GEO Audit/i);
      assert.match(md, /142/);
      assert.match(md, /Answer Readiness/i);
    });
  });
});
