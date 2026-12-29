import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import {
  ALL_12_COPY_AND_OPEN_CHANNELS,
  CANONICAL_12_SKILLS,
  evaluateCommunityGate,
  generateBacklinkPlan,
  generateGeoChartPackage,
  generateRedditOpportunityPlan,
  generateSeoGeoArticle,
} from "../cloudflare/gtm-content-suite.js";
import { assertValidGeoChartPackage } from "./e2e/lib/assertions.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const SAMPLE_DNA = {
  brand_name: "FixtureBrand",
  domain: "fixture-brand.example.test",
  one_liner: "Deterministic AEO, technical SEO & GTM automation.",
  category: "AEO Platforms",
  icp_summary: "B2B SaaS growth engineering teams",
  value_props: [
    "Audits 14 AI crawlers deterministically",
    "Stages merge-ready schema and llms.txt patches",
  ],
  banned_terms: ["synergy"],
  competitors: [{ name: "LegacySuite", domain: "legacy.example.com", tier: "direct" }],
  detected_stack: ["Next.js", "Cloudflare"],
  verified_claims: [],
};

const YAML_14_FIELDS = [
  "title",
  "title_tag",
  "meta_description",
  "slug",
  "url",
  "primary_keyword",
  "secondary_keywords",
  "target_geo_prompts",
  "page_type",
  "section",
  "subsection",
  "date",
  "author",
  "supports",
];

function extractFrontmatter(md) {
  const m = String(md).match(/^---\r?\n([\s\S]*?)\r?\n---/);
  assert.ok(m, "missing YAML frontmatter");
  return m[1];
}

function countBodyWords(md) {
  return String(md)
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

describe("F9 — write-seo-geo-content (Planning, Writing, Validations & 25-Item Checklist)", () => {
  it("supports planning mode with 4-step Pre-Writing Research, outline, and target section path", () => {
    const out = generateSeoGeoArticle(SAMPLE_DNA, {
      mode: "planning",
      page_type: "guide",
      section: "resources",
      subsection: "guides",
      slug: "aeo-implementation-guide",
      primary_keyword: "aeo implementation guide",
      target_geo_prompts: ["How do engineering teams implement AEO checks?"],
    });
    assert.equal(out.target_path, "content/resources/guides/aeo-implementation-guide.md");
    assert.equal(out.pre_writing_research.length, 4);
    assert.ok(out.outline.length >= 5);
    assert.ok(out.proposed_topics.length >= 3);
    assert.equal(out.checklist.length, 25);
  });

  it("writes all 5 page types with 14 YAML fields, word floors, metadata bounds, links, and FAQPage", () => {
    const cases = [
      ["comparison", "resources", "comparisons", 3000],
      ["guide", "resources", "guides", 3000],
      ["use_case", "use_cases", "", 2500],
      ["learn", "resources", "learn", 2500],
      ["trust", "product", "", 2500],
    ];
    for (const [page_type, section, subsection, floor] of cases) {
      const out = generateSeoGeoArticle(SAMPLE_DNA, {
        mode: "writing",
        page_type,
        section,
        subsection,
        slug: `test-${page_type}`,
        primary_keyword: "aeo audit",
        min_words: 400, // cannot lower floor
      });
      const fm = extractFrontmatter(out.markdown);
      for (const field of YAML_14_FIELDS) {
        assert.match(fm, new RegExp(`^${field}:`, "m"), `${page_type} missing ${field}`);
      }
      const wc = countBodyWords(out.markdown);
      assert.ok(wc >= floor, `${page_type}: expected >=${floor}w, got ${wc}`);
      assert.ok(out.frontmatter.title_tag.length >= 45 && out.frontmatter.title_tag.length <= 65);
      assert.ok(out.frontmatter.meta_description.length >= 140 && out.frontmatter.meta_description.length <= 165);
      assert.ok(out.frontmatter.url.length < 60);
      assert.equal(out.checklist.length, 25);

      const body = out.markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
      const first100 = body.trim().split(/\s+/).slice(0, 100).join(" ").toLowerCase();
      assert.ok(first100.includes("aeo audit"), `${page_type}: keyword missing from first 100 words`);
      const internalLinks = body.match(/\]\(\/[^)]+\)/g) || [];
      assert.ok(internalLinks.length >= 3, `${page_type}: expected >=3 internal links`);
      assert.match(body, /<script type="application\/ld\+json">[\s\S]*FAQPage[\s\S]*<\/script>/i);

      const gate = evaluateCommunityGate("seo", "cms_draft_write", out.markdown.slice(0, 6000), SAMPLE_DNA);
      assert.equal(gate.verdict, "SHIP", `${page_type}: gate issues ${JSON.stringify(gate.issues)}`);
    }
  });

  it("enforces strict validations, overlong URL checklist failure, include_faq=false, and anti-fabrication", () => {
    assert.throws(
      () => generateSeoGeoArticle(SAMPLE_DNA, { primary_keyword: "   " }),
      /primary_keyword/i
    );
    assert.throws(
      () => generateSeoGeoArticle(SAMPLE_DNA, { section: "resources", subsection: "", primary_keyword: "aeo" }),
      /subsection|resources/i
    );
    assert.throws(
      () => generateSeoGeoArticle(SAMPLE_DNA, { section: "product", subsection: "guides", primary_keyword: "aeo" }),
      /subsection/i
    );
    assert.throws(
      () => generateSeoGeoArticle(SAMPLE_DNA, { page_type: "press_release_invalid", section: "product", primary_keyword: "aeo" }),
      /page_type|invalid/i
    );

    const longOut = generateSeoGeoArticle(SAMPLE_DNA, {
      mode: "writing",
      page_type: "guide",
      section: "resources",
      subsection: "guides",
      slug: "this-is-an-extremely-long-url-slug-designed-to-exceed-sixty-characters-total",
      primary_keyword: "aeo audit",
    });
    const urlItem = longOut.checklist.find((c) => c.id === "url_length_under_60");
    assert.ok(urlItem);
    assert.equal(urlItem.passed, false);
    assert.equal(urlItem.status, "fail");

    const noFaq = generateSeoGeoArticle(SAMPLE_DNA, {
      mode: "writing",
      page_type: "use_case",
      section: "use_cases",
      slug: "no-faq",
      primary_keyword: "aeo workflow",
      include_faq: false,
    });
    assert.equal(/FAQPage/i.test(noFaq.markdown), false);
    assert.equal(/exact\s+\d+%|100% of enterprises/i.test(noFaq.markdown), false);
    assert.equal(/\b(revolutionary|game-changing|best ever|industry-leading|in today's world|in conclusion)\b/i.test(noFaq.markdown), false);
  });

  it("scrubs all 23 SLOP_PHRASES and emits page_type-specific planning outlines", () => {
    const slopDna = {
      ...SAMPLE_DNA,
      one_liner:
        "It's not just software, it is not just hype — in today's fast-paced and in today's digital landscape, hope this email finds you well and hope you're well. The result? Elevate your stack and harness the power of AI.",
    };
    const out = generateSeoGeoArticle(slopDna, {
      mode: "writing",
      page_type: "trust",
      section: "product",
      slug: "trust-clean",
      primary_keyword: "harness the power of aeo",
    });
    const gate = evaluateCommunityGate("seo", "cms_draft_write", out.markdown, slopDna);
    assert.equal(gate.verdict, "SHIP", `unexpected gate issues: ${JSON.stringify(gate.issues)}`);
    const noHype = out.checklist.find((c) => c.id === "no_hype_language");
    assert.equal(noHype?.passed, true);

    const cmpPlan = generateSeoGeoArticle(SAMPLE_DNA, {
      mode: "planning",
      page_type: "comparison",
      section: "resources",
      subsection: "comparisons",
      primary_keyword: "aeo platforms",
    });
    const learnPlan = generateSeoGeoArticle(SAMPLE_DNA, {
      mode: "planning",
      page_type: "learn",
      section: "resources",
      subsection: "learn",
      primary_keyword: "aeo platforms",
    });
    assert.ok(cmpPlan.outline.some((h) => h.includes("Side-by-Side Comparison Matrix")));
    assert.ok(learnPlan.outline.some((h) => h.includes("Direct Definition & Mental Model")));
    assert.notDeepEqual(cmpPlan.outline, learnPlan.outline);
  });
});

describe("F10 — create-geo-charts (7 Types, Accessible SVG, Donut <=5, XSS & CSV Safety)", () => {
  it("renders all 7 chart types passing assertValidGeoChartPackage(strictWordWindow=true)", () => {
    const specs = [
      ["comparison_bar", ["A", "B", "C"], [{ name: "Rate (%)", values: [58, 42, 19] }]],
      ["horizontal_bar", ["Perplexity", "ChatGPT", "Claude", "Gemini"], [{ name: "Share (%)", values: [44, 31, 15, 10] }]],
      ["line", ["Q1", "Q2", "Q3", "Q4"], [{ name: "Visibility", values: [34, 48, 61, 74] }]],
      ["donut", ["JSON-LD", "llms.txt", "Robots", "Sitemap", "Other"], [{ name: "Impact (%)", values: [38, 22, 16, 14, 10] }]],
      ["radar", ["Answer", "Quote", "Evidence", "Depth", "Fresh", "Clarity"], [{ name: "Brand", values: [92, 88, 84, 90, 95, 94] }, { name: "Legacy", values: [45, 50, 42, 68, 55, 60] }]],
      ["flowchart", ["Draft", "Extract", "Verify", "Report"], [{ name: "Pass (%)", values: [100, 98, 94, 99] }]],
      ["matrix", ["Comparison", "Guide", "Definition", "Blog"], [{ name: "Citability", values: [90, 86, 72, 35] }, { name: "Conversion", values: [88, 74, 48, 22] }]],
    ];
    for (const [chart_type, labels, series] of specs) {
      const pkg = generateGeoChartPackage(SAMPLE_DNA, {
        chart_type,
        takeaway_heading: "Structured AEO Evidence Outperforms Legacy Pages Across Audited Benchmarks",
        labels,
        series,
        source: "FixtureBrand 2026 Benchmark",
      });
      assertValidGeoChartPackage(pkg, { strictWordWindow: true });
      assert.match(pkg.svg, /viewBox="0 0 680 /);
      assert.match(pkg.svg, /fill="#FFFFFF"/);
    }
  });

  it("auto-buckets donut >5 categories, enforces <125 alt, blocks XSS/CSV formulas, and rejects invalid inputs", () => {
    const donut = generateGeoChartPackage(SAMPLE_DNA, {
      chart_type: "donut",
      takeaway_heading: "Top Five Categories Account for 92% of Citation Share",
      labels: ["A", "B", "C", "D", "E", "F"],
      series: [{ name: "Share (%)", values: [30, 22, 18, 12, 10, 8] }],
      source: "FixtureBrand 2026",
    });
    assertValidGeoChartPackage({ ...donut, chart_type: "donut" }, { strictWordWindow: true });

    const sec = generateGeoChartPackage(SAMPLE_DNA, {
      chart_type: "horizontal_bar",
      takeaway_heading:
        "Enterprise AI Visibility Across 1,240 Audited B2B SaaS Engineering Documentation Domains Increased by Thirty Eight Percent in 2026",
      labels: ["<script>alert(1)</script>", "=CMD()", "+SUM(1,2)", "-CMD()", "@IMPORT"],
      series: [{ name: "Score", values: [80, 60, 40, 20, 10] }],
      source: "Security Suite",
    });
    assert.equal(sec.svg.includes("<script>"), false);
    assert.equal(sec.html_table.includes("<script>"), false);
    assert.equal(/^[=+\-@]/m.test(sec.csv), false);
    assert.ok(sec.image_metadata.alt.length > 0 && sec.image_metadata.alt.length < 125);

    assert.throws(
      () => generateGeoChartPackage(SAMPLE_DNA, { chart_type: "comparison_bar", takeaway_heading: "Chart 1", labels: ["A"], series: [{ name: "S", values: [1] }], source: "Test" }),
      /takeaway|generic|title/i
    );
    assert.throws(
      () => generateGeoChartPackage(SAMPLE_DNA, { chart_type: "comparison_bar", takeaway_heading: "Real Title", labels: ["A"], series: [{ name: "S", values: [1] }], source: "" }),
      /source/i
    );
    assert.throws(
      () => generateGeoChartPackage(SAMPLE_DNA, { chart_type: "donut", takeaway_heading: "Neg", labels: ["A", "B"], series: [{ name: "S", values: [-5, 10] }], source: "Test" }),
      /non-negative/i
    );
    assert.throws(
      () => generateGeoChartPackage(SAMPLE_DNA, { chart_type: "comparison_bar", takeaway_heading: "Mismatch", labels: ["A", "B"], series: [{ name: "S", values: [1] }], source: "Test" }),
      /values/i
    );
    assert.throws(
      () => generateGeoChartPackage(SAMPLE_DNA, { chart_type: "comparison_bar", takeaway_heading: "Empty String Value", labels: ["A", "B"], series: [{ name: "S", values: ["", 10] }], source: "Test" }),
      /non-numeric|non-finite/i
    );
    assert.throws(
      () => generateGeoChartPackage(SAMPLE_DNA, { chart_type: "comparison_bar", takeaway_heading: "Blank String Value", labels: ["A", "B"], series: [{ name: "S", values: ["   ", 10] }], source: "Test" }),
      /non-numeric|non-finite/i
    );

    const negLabelPkg = generateGeoChartPackage(SAMPLE_DNA, {
      chart_type: "comparison_bar",
      takeaway_heading: "Formula Safe Negative Labels and Escaped Markdown Prose",
      labels: ["-1", "-Infinity", "=CMD()", "<script>alert(1)</script>"],
      series: [{ name: "-Header", values: [-10, 20, 30, 40] }],
      source: "Security <script>xss</script> Suite",
    });
    const csvLines = negLabelPkg.csv.split("\n");
    assert.equal(csvLines[0], "Category,'-Header");
    assert.equal(csvLines[1], "'-1,-10");
    assert.equal(csvLines[2], "'-Infinity,20");
    assert.equal(csvLines[3], "'=CMD(),30");
    assert.equal(/^[=+\-@]/m.test(negLabelPkg.csv), false);
    const proseBeforeCsv = negLabelPkg.markdown.split("```csv")[0];
    assert.equal(proseBeforeCsv.includes("<script>"), false);
  });
});

describe("F11 — reddit-opportunity-research, build-backlinks & 12-Channel CopyAndOpen Gate", () => {
  it("stops honestly if Brand DNA is missing", () => {
    assert.throws(() => generateRedditOpportunityPlan({ brand_name: "", domain: "" }), /research-brand/i);
    assert.throws(() => generateBacklinkPlan({ brand_name: "", domain: "" }), /research-brand/i);
  });

  it("generates Reddit opportunity plan with 3 buckets, >=10 queries, Search Simulation, visibility unknown, and CopyAndOpen lock", () => {
    const plan = generateRedditOpportunityPlan(SAMPLE_DNA);
    assert.equal(plan.dispatch_mode, "copy_and_open");
    assert.equal(plan.risk_tier, "always_escalate");
    assert.deepEqual(plan.buckets, ["Problem", "Solution", "Competitor"]);
    assert.ok(plan.queries.length >= 10);
    assert.match(plan.markdown, /Search Simulation/);
    assert.match(plan.markdown, /visibility unknown/i);
    assert.match(plan.markdown, /(Immediate|Build Content First|Monitor|Skip)/);
  });

  it("generates 6-channel backlink plan with HN disclosure, GitHub PR, directory UTMs, Wikipedia COI, and avoid_channels", () => {
    const full = generateBacklinkPlan(SAMPLE_DNA, { weekly_hours: 2 });
    assert.equal(full.dispatch_mode, "copy_and_open");
    assert.equal(full.risk_tier, "always_escalate");
    assert.match(full.markdown, /Full disclosure/i);
    assert.match(full.markdown, /weekday mornings US time/i);
    assert.match(full.markdown, /awesome-/i);
    assert.match(full.markdown, /utm_source=/i);
    assert.match(full.markdown, /notability/i);
    assert.match(full.markdown, /conflict-of-interest/i);
    assert.match(full.markdown, /visibility unknown/i);

    const filtered = generateBacklinkPlan(SAMPLE_DNA, {
      avoid_channels: ["wikipedia", "reddit"],
      weekly_hours: 1,
    });
    assert.match(filtered.markdown, /Skipped Opportunities/);
    assert.ok(filtered.skipped.some((s) => s.channel === "Wikipedia"));
    assert.ok(filtered.skipped.some((s) => s.channel === "Reddit"));

    const ph = generateBacklinkPlan(SAMPLE_DNA, { avoid_channels: ["producthunt"] });
    assert.ok(ph.skipped.some((s) => s.channel === "Product Hunt"));
    assert.equal(ph.opportunities.some((o) => o.channel === "Product Hunt"), false);

    const ih = generateBacklinkPlan(SAMPLE_DNA, { avoid_channels: ["indiehackers"], weekly_hours: 0 });
    assert.equal(ih.weekly_hours, 0.25);
    assert.ok(ih.skipped.some((s) => s.channel === "Niche Forums / Slack / Discord"));
    assert.ok(ih.opportunities.some((o) => o.channel === "Hacker News"));
    assert.equal(ih.skipped.some((s) => s.channel === "Hacker News"), false);
    const dir = ih.opportunities.find((o) => o.channel === "Directories");
    assert.equal(dir?.target_url, "https://www.g2.com/");
  });

  it("enforces AutoPostForbidden across all 12 community channels and catches F9 hype terms", () => {
    assert.equal(ALL_12_COPY_AND_OPEN_CHANNELS.length, 12);
    for (const ch of ALL_12_COPY_AND_OPEN_CHANNELS) {
      const blocked = evaluateCommunityGate(ch, "api_after_approval", "Helpful disclosure answer.", SAMPLE_DNA);
      assert.ok(blocked.hard_vetoes.some((v) => /AutoPostForbidden/.test(v)), `missing veto for ${ch}`);
      assert.equal(blocked.verdict, "FIX");

      const allowed = evaluateCommunityGate(ch, "copy_and_open", "Helpful disclosure answer.", SAMPLE_DNA);
      assert.equal(allowed.hard_vetoes.length, 0);
      assert.equal(allowed.verdict, "SHIP");
    }

    const hype = evaluateCommunityGate(
      "seo",
      "cms_draft_write",
      "In today's world, this industry-leading best ever tool is great. In conclusion, we hope this helped.",
      SAMPLE_DNA
    );
    assert.equal(hype.verdict, "FIX");
    assert.ok(hype.anti_slop_score < 75);
  });
});

describe("Catalog Parity — CANONICAL_12_SKILLS vs crates/gtm-skills/src/catalog.rs", () => {
  it("matches all 12 canonical skills and keeps 60-skill routing budget <= 24,000 chars", () => {
    assert.equal(CANONICAL_12_SKILLS.length, 12);
    const catalogRs = fs.readFileSync(path.join(ROOT, "crates/gtm-skills/src/catalog.rs"), "utf8");

    // Extract all routing_desc strings from Rust catalog to verify total routing budget
    const routingMatches = [...catalogRs.matchAll(/routing_desc:\s*"([^"]+)"/g)].map((m) => m[1]);
    assert.equal(routingMatches.length, 60, `expected 60 skills in catalog.rs, found ${routingMatches.length}`);
    const totalChars = routingMatches.reduce((acc, s) => acc + s.length, 0);
    assert.ok(totalChars <= 24_000, `total routing chars ${totalChars} exceeds 24,000`);

    const enumToSnake = {
      PositioningBrandDna: "positioning_brand_dna",
      AeoAiSearch: "aeo_ai_search",
      TechnicalProgrammaticSeo: "technical_programmatic_seo",
      CroLandingPages: "cro_landing_pages",
      UgcCreatorGrowth: "ugc_creator_growth",
      FounderLaunchDistribution: "founder_launch_distribution",
      LifecycleEmailAutomation: "lifecycle_email_automation",
      PaidMarketingEngineering: "paid_marketing_engineering",
      FullAuto: "full_auto",
      OneClick: "one_click",
      Guided: "guided",
      Tier1AutonomousSafe: "tier1_autonomous_safe",
      Tier2GatedExternal: "tier2_gated_external",
      AlwaysEscalate: "always_escalate",
      ReadOnly: "read_only",
      CopyAndOpen: "copy_and_open",
      CodePrDraft: "code_pr_draft",
      CmsDraftWrite: "cms_draft_write",
      ApiAfterApproval: "api_after_approval",
    };

    for (const skill of CANONICAL_12_SKILLS) {
      assert.ok(skill.routing_desc.length <= 500);
      const blockRe = new RegExp(
        `slug:\\s*"${skill.slug}"[\\s\\S]*?name:\\s*"([^"]+)"[\\s\\S]*?version:\\s*"([^"]+)"[\\s\\S]*?category:\\s*SkillCategory::(\\w+)[\\s\\S]*?routing_desc:\\s*"([^"]+)"[\\s\\S]*?default_tier:\\s*AutopilotTier::(\\w+)[\\s\\S]*?risk_tier:\\s*ActionRiskTier::(\\w+)[\\s\\S]*?dispatch:\\s*DispatchMode::(\\w+)[\\s\\S]*?keyless_ready:\\s*(true|false)[\\s\\S]*?max_llm_cost_micros:\\s*([0-9_]+)[\\s\\S]*?source_attribution:\\s*"([^"]+)"`
      );
      const m = catalogRs.match(blockRe);
      assert.ok(m, `missing Rust catalog block for ${skill.slug}`);
      assert.equal(skill.name, m[1]);
      assert.equal(skill.version, m[2]);
      assert.equal(skill.category, enumToSnake[m[3]]);
      assert.equal(skill.routing_desc, m[4]);
      assert.equal(skill.default_tier, enumToSnake[m[5]]);
      assert.equal(skill.risk_tier, enumToSnake[m[6]]);
      assert.equal(skill.dispatch, enumToSnake[m[7]]);
      assert.equal(skill.keyless_ready, m[8] === "true");
      assert.equal(skill.max_llm_cost_micros, Number(m[9].replace(/_/g, "")));
      assert.equal(skill.source_attribution, m[10]);
    }
  });
});
