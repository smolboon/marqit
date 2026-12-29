import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { assertJsonStatus } from "../lib/assertions.mjs";
import { createDualRuntimeHarness } from "../lib/harness.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ROOT_DIR = path.resolve(__dirname, "../../..");
export const TARGET_BIN = path.join(ROOT_DIR, "target/debug/gtm-server");
export const CONTRACTS_DIR = path.resolve(__dirname, "../fixtures/contracts");
export const AUDIT_SITE_DIR = path.resolve(__dirname, "../fixtures/audit-site");

export async function createTierHarness(options = {}) {
  return createDualRuntimeHarness({
    skipRustBuild: fs.existsSync(TARGET_BIN),
    ...options,
  });
}

export function loadContractFixture(fileName) {
  return fs.readFileSync(path.join(CONTRACTS_DIR, fileName), "utf8");
}

export function loadContractFixtureBuffer(fileName) {
  return fs.readFileSync(path.join(CONTRACTS_DIR, fileName));
}

export function loadAuditSiteFixture(fileName) {
  return fs.readFileSync(path.join(AUDIT_SITE_DIR, fileName), "utf8");
}

export function assertMcpOk(callRes, context = "MCP tools/call") {
  assert.equal(callRes.status, 200, `${context}: expected HTTP 200, got ${callRes.status}`);
  assert.equal(
    callRes.error,
    null,
    `${context}: unexpected MCP error: ${JSON.stringify(callRes.error)}`
  );
  assert.ok(callRes.result && typeof callRes.result === "object", `${context}: missing result`);
  const txt = callRes.result?.content?.[0]?.text;
  assert.equal(typeof txt, "string", `${context}: missing result.content[0].text`);
  assert.ok(
    callRes.parsed !== null && typeof callRes.parsed === "object",
    `${context}: expected JSON payload in result.content[0].text, got: ${txt.slice(0, 250)}`
  );
  return callRes.parsed;
}

export function assertMcpError(callRes, expectedPattern, context = "MCP error") {
  assert.equal(callRes.status, 200, `${context}: expected HTTP 200 JSON-RPC wrapper, got ${callRes.status}`);
  assert.ok(callRes.error && typeof callRes.error === "object", `${context}: expected MCP error, got ok result`);
  const msg = String(callRes.error.message || "");
  assert.ok(msg.trim().length > 0, `${context}: expected non-empty MCP error message`);
  assert.notEqual(
    callRes.error.code,
    -32601,
    `${context}: tool/method returned -32601 Method not found (${msg})`
  );
  assert.equal(
    /unknown or write-restricted MCP tool/i.test(msg),
    false,
    `${context}: tool is unimplemented (${msg})`
  );
  if (expectedPattern) {
    assert.match(msg, expectedPattern, `${context}: error message mismatch`);
  }
  return callRes.error;
}

const VALID_ACTION_RISK_TIERS = new Set([
  "tier1_autonomous_safe",
  "tier2_gated_external",
  "always_escalate",
]);

const VALID_DISPATCH_MODES = new Set([
  "read_only",
  "copy_and_open",
  "code_pr_draft",
  "cms_draft_write",
  "api_after_approval",
]);

const VALID_CARD_STATES = new Set([
  "drafting",
  "draft",
  "pending_review",
  "auto_approve_scheduled",
  "approved_grace_buffer",
  "executing",
  "executed",
  "draft_written",
  "published",
  "snoozed",
  "rejected",
  "blocked_by_gate",
  "rolled_back",
  "undone",
  "failed",
  "halted",
]);

export function assertActionCard(card, expectedSlug, context = "ActionCard") {
  assert.ok(card && typeof card === "object", `${context}: expected ActionCard object`);
  assert.ok(typeof card.id === "string" && card.id.length > 0, `${context}: missing id`);
  assert.ok(typeof card.workspace_id === "string" && card.workspace_id.length > 0, `${context}: missing workspace_id`);
  if (expectedSlug) {
    assert.equal(card.skill_slug, expectedSlug, `${context}: expected skill_slug=${expectedSlug}, got ${card.skill_slug}`);
  }
  assert.ok(typeof card.title === "string" && card.title.trim().length > 0, `${context}: missing title`);
  assert.ok(typeof card.summary === "string" && card.summary.trim().length > 0, `${context}: missing summary`);
  assert.ok(
    VALID_ACTION_RISK_TIERS.has(card.risk_tier),
    `${context}: invalid risk_tier '${card.risk_tier}'`
  );
  assert.ok(
    VALID_DISPATCH_MODES.has(card.dispatch_mode),
    `${context}: invalid dispatch_mode '${card.dispatch_mode}'`
  );
  assert.ok(
    VALID_CARD_STATES.has(card.state),
    `${context}: invalid state '${card.state}'`
  );
  assert.ok(["SHIP", "FIX", "BLOCK"].includes(card.verdict), `${context}: invalid verdict ${card.verdict}`);
  assert.ok(
    card.estimated_cost_micro_usd !== undefined &&
      card.estimated_cost_micro_usd !== null &&
      typeof card.estimated_cost_micro_usd !== "boolean" &&
      String(card.estimated_cost_micro_usd).trim() !== "" &&
      Number.isFinite(Number(card.estimated_cost_micro_usd)),
    `${context}: missing or non-numeric estimated_cost_micro_usd (${JSON.stringify(card.estimated_cost_micro_usd)})`
  );
  assert.equal(
    Number(card.estimated_cost_micro_usd),
    0,
    `${context}: expected keyless estimated_cost_micro_usd === 0`
  );
  assert.ok(
    typeof card.preview_markdown === "string" && card.preview_markdown.trim().length > 0,
    `${context}: missing preview_markdown`
  );
  return card;
}

export async function runSkillHttp(rt, wsId, slug, body = {}, headers = {}) {
  const res = await rt.request("POST", `/api/v1/workspaces/${wsId}/skills/${slug}/run`, {
    headers,
    body,
  });
  const card = assertJsonStatus(res, 200, `${rt.name} run ${slug}`);
  assertActionCard(card, slug, `${rt.name} run ${slug}`);
  return { res, card, payload: card.preview_payload ?? {} };
}

export const BRAND_DNA_12_SECTIONS = [
  "Overview",
  "What It Does",
  "Key Features",
  "Target Customer",
  "Pricing",
  "Competitors",
  "Differentiators",
  "Brand Voice",
  "Social Proof",
  "Online Presence",
  "Content Gaps",
  "Raw Notes",
];

export function extractMarkdownSectionBody(md, sectionName) {
  const escaped = sectionName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const headerRe = new RegExp(`^##\\s+${escaped}\\b[^\\r\\n]*$`, "mi");
  const match = headerRe.exec(String(md || ""));
  if (!match) return null;
  const after = String(md).slice(match.index + match[0].length);
  const nextHeader = /^##\s+/m.exec(after);
  return (nextHeader ? after.slice(0, nextHeader.index) : after).trim();
}

export function assertBrandDna12Sections(md, context = "brand_dna.md") {
  assert.equal(typeof md, "string", `${context}: expected markdown string`);
  for (const section of BRAND_DNA_12_SECTIONS) {
    const body = extractMarkdownSectionBody(md, section);
    assert.ok(body !== null, `${context}: missing ## ${section} section`);
    assert.ok(body.length > 0, `${context}: ## ${section} section must have non-empty body`);
  }
}

export const EXPECTED_16_CHECK_IDS = [
  "title",
  "meta-description",
  "canonical",
  "h1",
  "schema",
  "schema-types",
  "og",
  "internal-links",
  "image-alt",
  "text-depth",
  "indexability",
  "ai-meta-tags",
  "heading-hierarchy",
  "llms-txt",
  "ai-bot-access",
  "rss-feed",
];

export const EXPECTED_6_SIGNAL_IDS = [
  "answer-readiness",
  "quotability",
  "evidence-density",
  "content-depth",
  "freshness",
  "structural-clarity",
];

export function assertAeo16ReportShape(report, context = "AEO 16-check report") {
  assert.ok(report && typeof report === "object", `${context}: expected report object`);
  const checks = report.checks || [];
  assert.equal(checks.length, 16, `${context}: expected 16 checks, got ${checks.length}`);
  const maxSum = checks.reduce((acc, c) => acc + Number(c.maxScore ?? c.max_score ?? 0), 0);
  assert.equal(maxSum, 142, `${context}: expected 16 checks maxScore sum === 142, got ${maxSum}`);
  const fMax = Number(report.foundationalMax ?? report.foundational_max ?? 0);
  assert.equal(fMax, 142, `${context}: expected foundationalMax === 142, got ${fMax}`);
  const earnedSum = checks.reduce((acc, c) => acc + Number(c.score ?? 0), 0);
  const rawEarned = report.foundationalEarned ?? report.foundational_earned;
  assert.ok(
    rawEarned !== undefined &&
      rawEarned !== null &&
      typeof rawEarned !== "boolean" &&
      String(rawEarned).trim() !== "" &&
      Number.isFinite(Number(rawEarned)),
    `${context}: missing foundationalEarned`
  );
  assert.equal(
    Number(rawEarned),
    earnedSum,
    `${context}: foundationalEarned (${rawEarned}) !== sum(checks.score) (${earnedSum})`
  );

  const checkIds = new Set(checks.map((c) => c.id));
  for (const id of EXPECTED_16_CHECK_IDS) {
    assert.ok(checkIds.has(id), `${context}: missing check '${id}'`);
  }

  const signals = report.intelligenceSignals ?? report.intelligence_signals ?? [];
  assert.equal(signals.length, 6, `${context}: expected 6 heuristic intelligence signals`);
  const sigIds = new Set(signals.map((s) => s.id));
  for (const id of EXPECTED_6_SIGNAL_IDS) {
    assert.ok(sigIds.has(id), `${context}: missing intelligence signal '${id}'`);
  }

  const prioritized = report.prioritizedFixes ?? report.prioritized_fixes ?? [];
  assert.ok(Array.isArray(prioritized) && prioritized.length <= 8, `${context}: prioritizedFixes <= 8`);
  const worst = report.worstPages ?? report.worst_pages ?? [];
  assert.ok(Array.isArray(worst) && worst.length <= 5, `${context}: worstPages <= 5`);
  const review = report.pagesForReview ?? report.pages_for_review ?? [];
  assert.ok(Array.isArray(review) && review.length <= 5, `${context}: pagesForReview <= 5`);

  const bots = report.bot_matrix ?? [];
  assert.ok(Array.isArray(bots) && bots.length === 14, `${context}: expected exact 14-bot matrix, got ${bots.length}`);
}

export const SAMPLE_FIXTURE_BRAND_DNA = {
  workspace_id: "00000000-0000-4000-8000-000000000001",
  version: 1,
  brand_name: "FixtureBrand",
  domain: "fixture-brand.example.test",
  one_liner:
    "Deterministic Answer Engine Optimization auditing, strict CSV contracts, and accessible GEO chart platform for B2B SaaS engineering teams.",
  category: "AEO & GEO Infrastructure",
  business_model: "saas",
  visual_tokens: {
    logo_url: "https://fixture-brand.example.test/logo.svg",
    favicon_url: "https://fixture-brand.example.test/favicon.ico",
    primary_hex: "#0f172a",
    accent_hex: "#2563eb",
    surface_hex: "#f8fafc",
    fonts: ["Inter"],
  },
  icp_summary: "B2B SaaS growth engineering and developer marketing teams",
  value_props: [
    "16-check deterministic AEO audit totaling 142 points",
    "100% external URL verification with zero-sampling claims audit",
    "Local-first BYOK architecture with zero server-side secret persistence",
  ],
  voice_attributes: [
    {
      attribute: "Direct",
      means: "Lead with verifiable counts, rules, and concrete mechanisms.",
      does_not_mean: "Never use vague hype or unverified superlatives.",
      verbatim_example: "16 deterministic checks totaling 142 points across 14 AI crawlers.",
      enabled: true,
    },
  ],
  banned_terms: ["synergy", "thought-leader"],
  competitors: [
    { name: "LegacyCrawl", domain: "legacycrawl.example.test", tier: "direct" },
    { name: "GenericAEO", domain: "genericaeo.example.test", tier: "secondary" },
    { name: "ManualCheck", domain: "manualcheck.example.test", tier: "indirect" },
  ],
  detected_stack: ["Next.js", "Cloudflare"],
  verified_claims: [
    {
      claim_id: "00000000-0000-4000-8000-000000000101",
      statement: "Starter plan is $49/mo and Growth plan is $149/mo.",
      source_url: "https://fixture-brand.example.test/pricing",
    },
    {
      claim_id: "00000000-0000-4000-8000-000000000102",
      statement: "38% more AI citations across 1,240 audited B2B SaaS domains.",
      source_url: "https://fixture-brand.example.test/verified-stat",
    },
  ],
  docs_ready: 3,
  updated_at: "2026-05-20T00:00:00Z",
};

export function buildSampleSiteAuditInput(overrides = {}) {
  const indexHtml = loadAuditSiteFixture("index.html");
  const productHtml = loadAuditSiteFixture("product.html");
  const guideHtml = loadAuditSiteFixture("guide.html");
  const aboutHtml = loadAuditSiteFixture("about.html");
  const pricingHtml = loadAuditSiteFixture("pricing.html");
  const blogHtml = loadAuditSiteFixture("blog.html");
  const customersHtml = loadAuditSiteFixture("customers.html");

  return {
    domain: "fixture-brand.example.test",
    base_url: "https://fixture-brand.example.test",
    pages: [
      { url: "https://fixture-brand.example.test/", status_code: 200, html: indexHtml },
      { url: "https://fixture-brand.example.test/product", status_code: 200, html: productHtml },
      { url: "https://fixture-brand.example.test/guide", status_code: 200, html: guideHtml },
      { url: "https://fixture-brand.example.test/about", status_code: 200, html: aboutHtml },
      { url: "https://fixture-brand.example.test/pricing", status_code: 200, html: pricingHtml },
      { url: "https://fixture-brand.example.test/blog", status_code: 200, html: blogHtml },
      { url: "https://fixture-brand.example.test/customers", status_code: 200, html: customersHtml },
    ],
    robots_txt: loadAuditSiteFixture("robots.txt"),
    llms_txt: loadAuditSiteFixture("llms.txt"),
    well_known_llms_txt: loadAuditSiteFixture("well-known-llms.txt"),
    llms_full_txt: loadAuditSiteFixture("llms-full.txt"),
    sitemap_xml: loadAuditSiteFixture("sitemap.xml"),
    rss_feed: loadAuditSiteFixture("feed.xml"),
    discovered_from_sitemap: 7,
    failed_pages: 0,
    max_pages: 10,
    llm_rubric: null,
    ...overrides,
  };
}
