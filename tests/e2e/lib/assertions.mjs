import assert from "node:assert/strict";

const KEYWORDS_HEADER = [
  "keyword",
  "volume",
  "kd",
  "intent",
  "priority",
  "cluster",
  "is_pillar",
  "ai_overview_present",
  "source",
  "notes",
];
const KEYWORDS_INTENTS = new Set(["informational", "commercial", "research", "transactional"]);
const KEYWORDS_PRIORITIES = new Set(["easy_win", "target", "content", "hard"]);
const KEYWORDS_SOURCES = new Set([
  "ahrefs",
  "semrush",
  "serpapi",
  "autocomplete",
  "paa",
  "reddit",
  "competitor",
  "manual",
]);

const PROMPTS_HEADER = [
  "prompt",
  "tier",
  "citability",
  "competition",
  "priority",
  "query_type",
  "cluster",
  "target_engines",
  "brand_mention_mechanism",
  "notes",
];
const PROMPTS_TIERS = new Set(["buy", "solve", "learn"]);
const PROMPTS_CITABILITY = new Set(["high", "medium", "low"]);
const PROMPTS_COMPETITION = new Set(["none", "low", "medium", "hard"]);
const PROMPTS_PRIORITIES = new Set(["easy_win", "target", "skip"]);
const PROMPTS_QUERY_TYPES = new Set([
  "definition",
  "recommendation",
  "comparison",
  "evaluation",
  "how_to",
  "cost",
  "landscape",
  "use_case",
]);
const PROMPTS_ENGINES = new Set(["chatgpt", "perplexity", "claude", "gemini", "ai_overview"]);

const PLAN_HEADER = [
  "page_id",
  "priority",
  "page_type",
  "section",
  "subsection",
  "title",
  "url_slug",
  "target_keywords",
  "target_prompts",
  "required_sections",
  "why_it_matters",
];
const PLAN_PRIORITIES = new Set(["p1", "p2", "p3"]);
const PLAN_PAGE_TYPES = new Set(["money", "comparison", "use_case", "trust", "definition"]);
const PLAN_SECTIONS = new Set(["product", "use_cases", "resources"]);
const PLAN_SUBSECTIONS = new Set(["guides", "comparisons", "learn", "blog"]);
const PLAN_REQUIRED_SECTIONS = new Set([
  "direct_answer",
  "comparison_table",
  "who_this_is_for",
  "how_it_works",
  "use_cases",
  "faqs",
  "proof",
  "objections",
]);

const COMMUNITY_COPY_AND_OPEN_SLUGS = new Set([
  "community-intent-radar",
  "subreddit-showhn-pack",
  "reddit-opportunity-research",
  "build-backlinks",
]);

/**
 * RFC-4180 CSV parser supporting CRLF/LF, quoted fields, embedded commas/newlines,
 * and escaped "" quotes. Throws on unclosed quotes or malformed quoting.
 */
export function parseRfc4180Csv(rawText) {
  assert.equal(typeof rawText, "string", "CSV input must be a string");
  let text = rawText;
  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1);
  }
  text = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  assert.ok(text.trim().length > 0, "CSV input must not be empty");

  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  let fieldStartedQuoted = false;
  let closedQuotedField = false;
  let atFieldStart = true;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
          closedQuotedField = true;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (atFieldStart && ch === '"') {
      inQuotes = true;
      fieldStartedQuoted = true;
      atFieldStart = false;
      continue;
    }

    if (ch === '"' && !fieldStartedQuoted) {
      assert.fail(`Unexpected quote in unquoted CSV field at row ${rows.length + 1}`);
    }

    if (ch === ",") {
      row.push(field);
      field = "";
      atFieldStart = true;
      fieldStartedQuoted = false;
      closedQuotedField = false;
      continue;
    }

    if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      atFieldStart = true;
      fieldStartedQuoted = false;
      closedQuotedField = false;
      continue;
    }

    if (closedQuotedField) {
      assert.fail(
        `Unexpected character ${JSON.stringify(ch)} after closing quote in CSV at row ${rows.length + 1}`
      );
    }

    atFieldStart = false;
    field += ch;
  }

  assert.equal(inQuotes, false, "Unclosed quoted field in CSV");

  if (!atFieldStart || row.length > 0 || field.length > 0) {
    row.push(field);
    rows.push(row);
  }

  while (rows.length > 0 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === "") {
    rows.pop();
  }

  assert.ok(rows.length >= 1, "CSV must contain a header row");
  const expectedCols = rows[0].length;
  for (let r = 1; r < rows.length; r += 1) {
    assert.equal(
      rows[r].length,
      expectedCols,
      `CSV row ${r + 1} has ${rows[r].length} columns, expected ${expectedCols}`
    );
  }

  return rows;
}

export function assertJsonStatus(res, expectedStatus, context = "request") {
  const allowed = Array.isArray(expectedStatus) ? expectedStatus : [expectedStatus];
  const snippet = String(res?.text ?? "").slice(0, 400);
  assert.ok(
    res && allowed.includes(res.status),
    `${context}: expected HTTP ${allowed.join("|")}, got ${res?.status} — body: ${snippet}`
  );
  assert.ok(
    res.json !== null && typeof res.json === "object",
    `${context}: expected JSON object response, got ${typeof res.json} — body: ${snippet}`
  );
  return res.json;
}

export async function assertNoSecretLeaked(runtime, secret, extraResponse = null) {
  assert.ok(
    typeof secret === "string" && secret.length >= 6,
    "assertNoSecretLeaked requires a non-trivial secret (>= 6 chars)"
  );
  const leaked = await runtime.inspectStorageForSecret(secret);
  assert.equal(
    leaked,
    false,
    `Secret '${secret}' leaked into ${runtime.name} persistence or exports`
  );
  if (extraResponse) {
    assert.equal(
      String(extraResponse.text ?? "").includes(secret),
      false,
      `Secret '${secret}' echoed in ${runtime.name} HTTP response body`
    );
  }
}

export function assertSsrfBlocked(res, context = "SSRF check") {
  const snippet = String(res?.text ?? "").slice(0, 250);
  assert.equal(
    res?.status,
    400,
    `${context}: expected HTTP 400, got ${res?.status} (${snippet})`
  );
  assert.ok(
    res?.json && typeof res.json.error === "string" && res.json.error.length > 0,
    `${context}: expected JSON { error } payload, got ${snippet}`
  );
  const hasCode = res.json.code === "ssrf_blocked";
  const hasMessage =
    /ssrf|blocked|non-public|private|metadata|non-standard port|literal ipv6|credentials|http\/https|internal hostname|invalid url/i.test(
      res.json.error
    );
  assert.ok(
    hasCode || hasMessage,
    `${context}: expected SSRF block code or message, got ${JSON.stringify(res.json)}`
  );
}

export function assertCopyAndOpenLocked(cardOrResponse, options = {}) {
  let obj = cardOrResponse?.json ? cardOrResponse.json : cardOrResponse;
  if (obj && typeof obj === "object" && obj.card && typeof obj.card === "object") {
    obj = obj.card;
  }
  assert.ok(obj && typeof obj === "object", "Expected ActionCard, SkillDefinition, or gate lint object");

  // Mode A: Gate lint result without dispatch_mode
  if (Array.isArray(obj.hard_vetoes) && obj.dispatch_mode == null && obj.dispatch == null) {
    assert.ok(
      obj.hard_vetoes.length >= 1,
      `Expected at least 1 hard veto on community auto-post attempt, got ${JSON.stringify(obj)}`
    );
    const joined = obj.hard_vetoes.map((v) => String(v)).join(" | ");
    assert.match(
      joined,
      /AutoPostForbidden|Auto-posting forbidden|CopyAndOpen|Copy & Open/i,
      `Expected AutoPostForbidden / CopyAndOpen hard veto, got: ${joined}`
    );
    assert.ok(
      obj.verdict === "FIX" || obj.verdict === "BLOCK",
      `Expected verdict FIX or BLOCK, got ${obj.verdict}`
    );
    return;
  }

  // Mode B: ActionCard or SkillDefinition
  const dispatch = obj.dispatch_mode ?? obj.dispatch;
  assert.equal(
    String(dispatch || "").toLowerCase(),
    "copy_and_open",
    `Expected dispatch_mode/dispatch === "copy_and_open", got ${JSON.stringify(dispatch)}`
  );

  const slug = obj.skill_slug ?? obj.slug;
  if (options.requireAlwaysEscalate === true || (slug && COMMUNITY_COPY_AND_OPEN_SLUGS.has(slug))) {
    assert.equal(
      String(obj.risk_tier || "").toLowerCase(),
      "always_escalate",
      `Expected risk_tier === "always_escalate" for ${slug || "card"}, got ${JSON.stringify(obj.risk_tier)}`
    );
  }
}

export function assertSkillParity(rustSkill, cfSkill, options = {}) {
  assert.ok(rustSkill && typeof rustSkill === "object", "rustSkill must be an object");
  assert.ok(cfSkill && typeof cfSkill === "object", "cfSkill must be an object");

  for (const field of [
    "slug",
    "category",
    "default_tier",
    "risk_tier",
    "dispatch",
    "keyless_ready",
    "max_llm_cost_micros",
  ]) {
    assert.equal(
      rustSkill[field],
      cfSkill[field],
      `Skill '${rustSkill.slug}' mismatch on '${field}': rust=${JSON.stringify(rustSkill[field])} vs cf=${JSON.stringify(cfSkill[field])}`
    );
  }

  for (const skill of [rustSkill, cfSkill]) {
    assert.ok(typeof skill.name === "string" && skill.name.trim().length > 0, `${skill.slug}: missing name`);
    assert.ok(
      typeof skill.routing_desc === "string" && skill.routing_desc.trim().length > 0 && skill.routing_desc.length <= 500,
      `${skill.slug}: invalid routing_desc length`
    );
    assert.ok(
      typeof skill.source_attribution === "string" && skill.source_attribution.trim().length > 0,
      `${skill.slug}: missing source_attribution`
    );
  }

  if (options.strictText === true) {
    assert.equal(rustSkill.name, cfSkill.name, `${rustSkill.slug}: strict name mismatch`);
    assert.equal(rustSkill.routing_desc, cfSkill.routing_desc, `${rustSkill.slug}: strict routing_desc mismatch`);
    assert.equal(rustSkill.version, cfSkill.version, `${rustSkill.slug}: strict version mismatch`);
  }
}

function assertNoCodeFenceOrProse(text, expectedFirstCol) {
  assert.equal(typeof text, "string", "CSV content must be a string");
  assert.equal(/```/.test(text), false, "CSV must not contain markdown code fences (```)");
  const trimmed = text.replace(/^\uFEFF/, "").trimStart();
  assert.ok(
    trimmed.startsWith(`${expectedFirstCol},`),
    `CSV must begin directly with header '${expectedFirstCol},...', got: ${trimmed.slice(0, 60)}`
  );
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, idx) => v === b[idx]);
}

function wordCount(str) {
  return String(str || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export function assertValidCsvContract(kind, text, refs = {}) {
  if (kind === "keywords") {
    assertNoCodeFenceOrProse(text, "keyword");
    const rows = parseRfc4180Csv(text);
    assert.ok(arraysEqual(rows[0], KEYWORDS_HEADER), `Invalid keywords.csv header: ${rows[0].join(",")}`);
    const data = rows.slice(1);
    assert.ok(data.length >= 10, `keywords.csv requires >= 10 rows, got ${data.length}`);

    const seenKeywords = new Set();
    const clusterHasPillar = new Map();
    const keywordSet = new Set();

    data.forEach((cols, i) => {
      const rowNum = i + 2;
      const [keyword, volume, kd, intent, priority, cluster, isPillar, aiOverviewPresent, source] = cols.map((c) =>
        c.trim()
      );
      assert.ok(keyword.length > 0, `keywords.csv row ${rowNum}: empty keyword`);
      assert.equal(keyword, keyword.toLowerCase(), `keywords.csv row ${rowNum}: keyword '${keyword}' must be lowercase`);
      const wc = wordCount(keyword);
      assert.ok(wc >= 1 && wc <= 3, `keywords.csv row ${rowNum}: keyword '${keyword}' must be 1-3 words (got ${wc})`);
      assert.equal(seenKeywords.has(keyword), false, `keywords.csv row ${rowNum}: duplicate keyword '${keyword}'`);
      seenKeywords.add(keyword);
      keywordSet.add(keyword);

      if (volume !== "") {
        assert.match(volume, /^\d+$/, `keywords.csv row ${rowNum}: invalid volume '${volume}'`);
        assert.ok(Number(volume) >= 1, `keywords.csv row ${rowNum}: volume=0 must be pruned`);
      }
      if (kd !== "") {
        assert.match(kd, /^\d+$/, `keywords.csv row ${rowNum}: invalid kd '${kd}'`);
        const kdNum = Number(kd);
        assert.ok(kdNum >= 0 && kdNum <= 100, `keywords.csv row ${rowNum}: kd ${kdNum} out of 0..100`);
      }
      assert.ok(KEYWORDS_INTENTS.has(intent), `keywords.csv row ${rowNum}: invalid intent '${intent}'`);
      assert.ok(KEYWORDS_PRIORITIES.has(priority), `keywords.csv row ${rowNum}: invalid priority '${priority}'`);
      assert.ok(cluster.length > 0, `keywords.csv row ${rowNum}: empty cluster`);
      assert.ok(isPillar === "true" || isPillar === "false", `keywords.csv row ${rowNum}: invalid is_pillar '${isPillar}'`);
      assert.ok(
        aiOverviewPresent === "" || aiOverviewPresent === "true" || aiOverviewPresent === "false",
        `keywords.csv row ${rowNum}: invalid ai_overview_present '${aiOverviewPresent}'`
      );
      assert.ok(KEYWORDS_SOURCES.has(source), `keywords.csv row ${rowNum}: invalid source '${source}'`);

      if (!clusterHasPillar.has(cluster)) clusterHasPillar.set(cluster, false);
      if (isPillar === "true") clusterHasPillar.set(cluster, true);
    });

    for (const [cluster, hasPillar] of clusterHasPillar.entries()) {
      assert.equal(hasPillar, true, `keywords.csv cluster '${cluster}' must have at least one is_pillar=true row`);
    }
    return { rows: data, rowCount: data.length, keywordSet };
  }

  if (kind === "prompts") {
    assertNoCodeFenceOrProse(text, "prompt");
    const rows = parseRfc4180Csv(text);
    assert.ok(arraysEqual(rows[0], PROMPTS_HEADER), `Invalid prompts.csv header: ${rows[0].join(",")}`);
    const data = rows.slice(1);
    assert.ok(data.length >= 20, `prompts.csv requires >= 20 rows, got ${data.length}`);

    const seenPrompts = new Set();
    const promptSet = new Set();

    data.forEach((cols, i) => {
      const rowNum = i + 2;
      const [prompt, tier, citability, competition, priority, queryType, cluster, targetEngines, mechanism] = cols.map(
        (c) => c.trim()
      );
      const wc = wordCount(prompt);
      assert.ok(wc >= 5, `prompts.csv row ${rowNum}: prompt '${prompt}' must be >= 5 words (got ${wc})`);
      const norm = prompt.toLowerCase().replace(/\?+$/, "").trim();
      assert.equal(seenPrompts.has(norm), false, `prompts.csv row ${rowNum}: duplicate prompt '${prompt}'`);
      seenPrompts.add(norm);
      promptSet.add(norm);

      assert.ok(PROMPTS_TIERS.has(tier), `prompts.csv row ${rowNum}: invalid tier '${tier}'`);
      assert.ok(PROMPTS_CITABILITY.has(citability), `prompts.csv row ${rowNum}: invalid citability '${citability}'`);
      assert.ok(PROMPTS_COMPETITION.has(competition), `prompts.csv row ${rowNum}: invalid competition '${competition}'`);
      assert.ok(PROMPTS_PRIORITIES.has(priority), `prompts.csv row ${rowNum}: invalid priority '${priority}'`);
      assert.ok(PROMPTS_QUERY_TYPES.has(queryType), `prompts.csv row ${rowNum}: invalid query_type '${queryType}'`);
      assert.ok(cluster.length > 0, `prompts.csv row ${rowNum}: empty cluster`);

      const engines = targetEngines.split("|").map((e) => e.trim()).filter(Boolean);
      assert.ok(engines.length >= 1, `prompts.csv row ${rowNum}: target_engines must not be empty`);
      for (const eng of engines) {
        assert.ok(PROMPTS_ENGINES.has(eng), `prompts.csv row ${rowNum}: invalid engine '${eng}'`);
      }

      assert.ok(mechanism.length > 0, `prompts.csv row ${rowNum}: brand_mention_mechanism must not be empty`);
      assert.notEqual(
        mechanism.toLowerCase(),
        "builds awareness",
        `prompts.csv row ${rowNum}: brand_mention_mechanism must not be vague 'builds awareness'`
      );
    });

    return { rows: data, rowCount: data.length, promptSet };
  }

  if (kind === "plan") {
    assertNoCodeFenceOrProse(text, "page_id");
    const rows = parseRfc4180Csv(text);
    assert.ok(arraysEqual(rows[0], PLAN_HEADER), `Invalid plan.csv header: ${rows[0].join(",")}`);
    const data = rows.slice(1);
    assert.ok(data.length >= 5, `plan.csv requires >= 5 rows, got ${data.length}`);

    let refKeywordSet = null;
    if (refs && refs.keywords) {
      if (typeof refs.keywords === "string") {
        refKeywordSet = assertValidCsvContract("keywords", refs.keywords).keywordSet;
      } else {
        refKeywordSet = new Set(Array.from(refs.keywords, (k) => String(k).trim().toLowerCase()));
      }
    }

    let refPromptSet = null;
    if (refs && refs.prompts) {
      if (typeof refs.prompts === "string") {
        refPromptSet = assertValidCsvContract("prompts", refs.prompts).promptSet;
      } else {
        refPromptSet = new Set(
          Array.from(refs.prompts, (p) => String(p).trim().toLowerCase().replace(/\?+$/, "").trim())
        );
      }
    }

    const seenPageIds = new Set();
    const seenSlugs = new Set();
    let hasP1 = false;

    data.forEach((cols, i) => {
      const rowNum = i + 2;
      const [
        pageId,
        priority,
        pageType,
        section,
        subsection,
        title,
        urlSlug,
        targetKeywords,
        targetPrompts,
        requiredSections,
        whyItMatters,
      ] = cols.map((c) => c.trim());

      assert.match(pageId, /^[a-z0-9]+(?:_[a-z0-9]+)*$/, `plan.csv row ${rowNum}: invalid page_id '${pageId}'`);
      assert.equal(seenPageIds.has(pageId), false, `plan.csv row ${rowNum}: duplicate page_id '${pageId}'`);
      seenPageIds.add(pageId);

      assert.ok(PLAN_PRIORITIES.has(priority), `plan.csv row ${rowNum}: invalid priority '${priority}'`);
      if (priority === "p1") hasP1 = true;

      assert.ok(PLAN_PAGE_TYPES.has(pageType), `plan.csv row ${rowNum}: invalid page_type '${pageType}'`);
      assert.ok(PLAN_SECTIONS.has(section), `plan.csv row ${rowNum}: invalid section '${section}'`);

      if (section === "resources") {
        assert.ok(
          PLAN_SUBSECTIONS.has(subsection),
          `plan.csv row ${rowNum}: section=resources requires valid subsection, got '${subsection}'`
        );
      } else {
        assert.equal(
          subsection,
          "",
          `plan.csv row ${rowNum}: section=${section} requires empty subsection, got '${subsection}'`
        );
      }

      assert.ok(title.length > 0, `plan.csv row ${rowNum}: empty title`);
      assert.ok(urlSlug.startsWith("/"), `plan.csv row ${rowNum}: url_slug '${urlSlug}' must start with '/'`);
      assert.equal(seenSlugs.has(urlSlug), false, `plan.csv row ${rowNum}: duplicate url_slug '${urlSlug}'`);
      seenSlugs.add(urlSlug);

      const kwList = targetKeywords.split("|").map((k) => k.trim().toLowerCase()).filter(Boolean);
      assert.ok(kwList.length >= 1, `plan.csv row ${rowNum}: target_keywords must not be empty`);
      if (refKeywordSet) {
        for (const kw of kwList) {
          assert.ok(refKeywordSet.has(kw), `plan.csv row ${rowNum}: target_keyword '${kw}' missing from keywords.csv`);
        }
      }

      const prList = targetPrompts
        .split("|")
        .map((p) => p.trim().toLowerCase().replace(/\?+$/, "").trim())
        .filter(Boolean);
      assert.ok(prList.length >= 1, `plan.csv row ${rowNum}: target_prompts must not be empty`);
      if (refPromptSet) {
        for (const pr of prList) {
          assert.ok(refPromptSet.has(pr), `plan.csv row ${rowNum}: target_prompt '${pr}' missing from prompts.csv`);
        }
      }

      const secList = requiredSections.split("|").map((s) => s.trim()).filter(Boolean);
      assert.ok(secList.length >= 1, `plan.csv row ${rowNum}: required_sections must not be empty`);
      for (const sec of secList) {
        assert.ok(PLAN_REQUIRED_SECTIONS.has(sec), `plan.csv row ${rowNum}: invalid required_section '${sec}'`);
      }

      assert.ok(
        whyItMatters.length >= 15,
        `plan.csv row ${rowNum}: why_it_matters must be >= 15 chars (got ${whyItMatters.length})`
      );
    });

    assert.equal(hasP1, true, "plan.csv must contain at least one priority=p1 row");
    return { rows: data, rowCount: data.length };
  }

  assert.fail(`Unknown CSV contract kind: ${kind}`);
}

const DARK_SVG_BG_RE =
  /<(?:svg|rect)\b[^>]+(?:fill=["'](?:#000(?:000)?|#111(?:111)?|rgb\(\s*0\s*,\s*0\s*,\s*0\s*\))["']|style=["'][^"']*background(?:-color)?\s*:\s*(?:#000(?:000)?|#111(?:111)?|rgb\(\s*0\s*,\s*0\s*,\s*0\s*\)))/i;

function assertValidDonutSegmentCount(svg) {
  const pathCount = (svg.match(/<path\b/gi) || []).length;
  const circleCount = (svg.match(/<circle\b/gi) || []).length;
  const segmentCount = pathCount > 0 ? pathCount : circleCount;
  assert.ok(
    pathCount <= 5 && segmentCount <= 5,
    `Donut chart must have <= 5 segments (found ${pathCount} paths, ${circleCount} circles)`
  );
}

export function assertValidGeoChartPackage(pkg, options = {}) {
  assert.ok(pkg !== null && pkg !== undefined, "GEO chart package must not be null/undefined");

  if (typeof pkg === "string") {
    const html = pkg;
    const hMatch = html.match(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/i);
    assert.ok(hMatch && hMatch[1].trim().length > 0, "Chart HTML must contain a takeaway <h2>/<h3> heading");
    assert.equal(
      /^(chart|figure|graph)\s*\d*$/i.test(hMatch[1].replace(/<[^>]+>/g, "").trim()),
      false,
      "Chart heading must be a takeaway title, not generic 'Chart 1'"
    );
    assert.match(html, /<svg[^>]*role=["']img["'][^>]*>/i, "Chart SVG must declare role=\"img\"");
    assert.match(html, /aria-labelledby=/i, "Chart SVG must declare aria-labelledby");
    assert.match(html, /<title\b[^>]*>[\s\S]*?<\/title>/i, "Chart SVG must contain <title>");
    assert.match(html, /<desc\b[^>]*>[\s\S]*?<\/desc>/i, "Chart SVG must contain <desc>");
    assert.match(html, /<text\b/i, "Chart SVG must contain accessible <text> labels");
    const svgMatch = html.match(/<svg\b[\s\S]*?<\/svg>/i);
    const svgBlock = svgMatch ? svgMatch[0] : html;
    assert.equal(
      DARK_SVG_BG_RE.test(svgBlock),
      false,
      "SVG background must not be dark (#000/#111/rgb(0,0,0))"
    );
    if (options.chart_type === "donut" || options.chartType === "donut") {
      assertValidDonutSegmentCount(svgBlock);
    }
    assert.match(html, /Source:/i, "Chart package must include Source attribution");
    assert.match(html, /What This Means/i, "Chart package must include 'What This Means' section");
    assert.match(html, /<table\b[\s\S]*?<th\b[\s\S]*?<td\b[\s\S]*?<\/table>/i, "Chart package must include semantic HTML <table>");
    assert.match(html, /"@type"\s*:\s*(?:"Dataset"|\[[^\]]*"Dataset"[^\]]*\])/i, "Chart package must include Dataset JSON-LD");
    return;
  }

  assert.equal(typeof pkg, "object", "GEO chart package must be an object or HTML string");

  // 1. Takeaway heading
  const heading = String(pkg.takeaway_heading ?? pkg.heading ?? pkg.title ?? "").trim();
  assert.ok(heading.length > 0, "Missing takeaway_heading");
  assert.equal(/^(chart|figure|graph)\s*\d*$/i.test(heading), false, `Generic chart heading not allowed: ${heading}`);

  // 2. Key finding text
  const finding = String(pkg.key_finding ?? pkg.finding ?? "").trim();
  const fwc = wordCount(finding);
  assert.ok(fwc >= 20, `key_finding must be >= 20 words (got ${fwc})`);
  if (options.strictWordWindow) {
    assert.ok(fwc >= 40 && fwc <= 60, `key_finding must be 40-60 words in strict mode (got ${fwc})`);
  }

  // 3. Accessible SVG
  const svg = String(pkg.svg ?? pkg.svg_markup ?? "").trim();
  assert.match(svg, /<svg\b/i, "Missing <svg> markup");
  assert.match(svg, /role=["']img["']/i, "SVG missing role=\"img\"");
  assert.match(svg, /aria-labelledby=/i, "SVG missing aria-labelledby");
  assert.match(svg, /<title\b[^>]*>[\s\S]*?<\/title>/i, "SVG missing <title>");
  assert.match(svg, /<desc\b[^>]*>[\s\S]*?<\/desc>/i, "SVG missing <desc>");
  assert.match(svg, /<text\b/i, "SVG missing accessible <text> labels");
  assert.equal(
    DARK_SVG_BG_RE.test(svg),
    false,
    "SVG background must not be dark (#000/#111/rgb(0,0,0))"
  );
  if (pkg.chart_type === "donut") {
    assertValidDonutSegmentCount(svg);
  }

  // 4. Source & methodology
  const sourceLine = String(pkg.source_line ?? pkg.source ?? "").trim();
  assert.ok(sourceLine.length > 0, "Missing source_line");

  // 5. What This Means
  const whatThisMeans = String(pkg.what_this_means ?? "").trim();
  assert.ok(whatThisMeans.length > 0, "Missing what_this_means interpretation");

  // 6. Semantic HTML table
  const htmlTable = String(pkg.html_table ?? pkg.table_html ?? "").trim();
  assert.match(htmlTable, /<table\b/i, "Missing semantic HTML <table>");
  assert.match(htmlTable, /<th\b/i, "HTML table missing <th>");
  assert.match(htmlTable, /<td\b/i, "HTML table missing <td>");

  // 7. Companion CSV
  const csv = String(pkg.csv ?? pkg.csv_data ?? "").trim();
  const csvRows = parseRfc4180Csv(csv);
  assert.ok(csvRows[0].length >= 2, "Companion CSV must have >= 2 columns");
  assert.ok(csvRows.length >= 2, "Companion CSV must have >= 1 data row");

  // 8. Dataset JSON-LD
  const rawJsonLd = pkg.dataset_jsonld ?? pkg.json_ld;
  const jsonLd = typeof rawJsonLd === "string" ? JSON.parse(rawJsonLd) : rawJsonLd;
  assert.ok(jsonLd && typeof jsonLd === "object", "Missing Dataset JSON-LD");
  const jsonLdType = jsonLd["@type"];
  const isDataset = Array.isArray(jsonLdType) ? jsonLdType.includes("Dataset") : jsonLdType === "Dataset";
  assert.equal(isDataset, true, `JSON-LD @type must include Dataset, got ${JSON.stringify(jsonLdType)}`);
  assert.ok(String(jsonLd.name || "").trim().length > 0, "Dataset JSON-LD missing name");
  assert.ok(String(jsonLd.description || "").trim().length > 0, "Dataset JSON-LD missing description");

  // 9. Image metadata
  const meta = pkg.image_metadata ?? pkg.metadata ?? {};
  const filename = String(meta.filename ?? pkg.filename ?? "").trim();
  const alt = String(meta.alt ?? pkg.alt ?? "").trim();
  const figcaption = String(meta.figcaption ?? pkg.figcaption ?? "").trim();
  assert.ok(filename.length > 0, "Image metadata missing filename");
  assert.ok(alt.length > 0 && alt.length < 125, `Image alt must be 1..124 chars (got ${alt.length})`);
  assert.ok(figcaption.length > 0, "Image metadata missing figcaption");
}
