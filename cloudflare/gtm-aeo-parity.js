// Marqit Dual-Runtime AEO/GEO Parity Suite (Pure ESM — Cloudflare Workers & Node >=22)
// Exact 1:1 parity with crates/gtm-aeo (`aeo_16_audit.rs`, `improve_aeo.rs`, `resource_pages.rs`):
// - F6: 16 deterministic checks totaling 142 points + 6 heuristic signals + 6-dim 0-5 rubric + PartialTechnicalOnly & rational vetoes
// - F7: P1-P4 remediation planner + 10 frameworks + /llms.txt + /.well-known/llms.txt + /llms-full.txt + RSS + sitemap <lastmod> -> CodePrDraft
// - F8: /resources hub, 4 section listings, /resources/[subsection]/[slug] builder + manifest validator -> CodePrDraft

export const FOUNDATIONAL_MAX_POINTS = 142;
export const PER_PAGE_MAX_POINTS = 112;
export const MULTI_PAGE_THRESHOLD = 0.8;

export const RECOGNIZED_SCHEMA_TYPES = [
  "Organization",
  "WebSite",
  "WebPage",
  "Article",
  "Product",
  "FAQPage",
  "BreadcrumbList",
  "LocalBusiness",
  "Person",
  "Event",
  "HowTo",
  "Recipe",
  "VideoObject",
  "SoftwareApplication",
];

export const AUDIT_9_AI_BOTS = [
  "gptbot",
  "claudebot",
  "perplexitybot",
  "google-extended",
  "oai-searchbot",
  "anthropic-ai",
  "chatgpt-user",
  "bytespider",
  "ccbot",
];

export const AI_BOTS_14 = [
  ["OAI-SearchBot", "search_discovery"],
  ["PerplexityBot", "search_discovery"],
  ["Claude-SearchBot", "search_discovery"],
  ["Googlebot", "search_discovery"],
  ["Bingbot", "search_discovery"],
  ["ChatGPT-User", "user_fetcher"],
  ["Claude-User", "user_fetcher"],
  ["Perplexity-User", "user_fetcher"],
  ["GPTBot", "training_opt_out"],
  ["ClaudeBot", "training_opt_out"],
  ["anthropic-ai", "training_opt_out"],
  ["Google-Extended", "training_opt_out"],
  ["CCBot", "training_opt_out"],
  ["Bytespider", "training_opt_out"],
];

export const RUBRIC_DIMENSIONS = [
  "Answer Readiness",
  "Quotability",
  "Evidence Density",
  "Content Depth",
  "Freshness",
  "Structural Clarity",
];

export const REMEDIATION_FRAMEWORKS = [
  { id: "next_js_app_router", label: "Next.js App Router", staticPrefix: "public/" },
  { id: "nuxt3", label: "Nuxt 3", staticPrefix: "public/" },
  { id: "svelte_kit", label: "SvelteKit", staticPrefix: "static/" },
  { id: "astro", label: "Astro", staticPrefix: "public/" },
  { id: "word_press", label: "WordPress", staticPrefix: "" },
  { id: "hugo", label: "Hugo", staticPrefix: "static/" },
  { id: "jekyll", label: "Jekyll", staticPrefix: "" },
  { id: "eleventy", label: "11ty (Eleventy)", staticPrefix: "" },
  { id: "remix", label: "Remix", staticPrefix: "public/" },
  { id: "plain_html", label: "Plain HTML", staticPrefix: "" },
];

export const RESOURCE_SUBSECTIONS = [
  { slug: "learn", title: "Learn", description: "Foundational concepts, definitions, and glossaries." },
  { slug: "guides", title: "Guides", description: "Step-by-step implementation playbooks and technical walkthroughs." },
  { slug: "blog", title: "Blog", description: "Research notes, product updates, and industry analysis." },
  { slug: "comparisons", title: "Comparisons", description: "Side-by-side evaluations and architecture benchmarks." },
];

const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  mdash: "\u2014",
  ndash: "\u2013",
  hellip: "\u2026",
  rsquo: "\u2019",
  lsquo: "\u2018",
  ldquo: "\u201c",
  rdquo: "\u201d",
  copy: "\u00a9",
  reg: "\u00ae",
  trade: "\u2122",
};

export function decodeEntities(str) {
  return String(str ?? "")
    .replace(/&#(\d+);/g, (_, dec) => {
      const cp = Number(dec);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : _;
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : _;
    })
    .replace(/&([a-z]+);/gi, (full, name) => NAMED_ENTITIES[name.toLowerCase()] ?? full);
}

function escapeXml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function escapeTemplateHtml(s) {
  return escapeXml(s).replace(/\{/g, "&#123;").replace(/\}/g, "&#125;");
}

function safeJsonForScript(json) {
  const s = String(json ?? "");
  let out = "";
  let inString = false;
  let escaped = false;
  for (const ch of s) {
    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
        continue;
      }
      if (ch === "\\") {
        out += "\\";
        escaped = true;
      } else if (ch === '"') {
        out += '"';
        inString = false;
      } else if (ch === "<") {
        out += "\\u003c";
      } else if (ch === ">") {
        out += "\\u003e";
      } else if (ch === "&") {
        out += "\\u0026";
      } else if (ch === "{") {
        out += "\\u007b";
      } else if (ch === "}") {
        out += "\\u007d";
      } else if (ch === "\u2028") {
        out += "\\u2028";
      } else if (ch === "\u2029") {
        out += "\\u2029";
      } else {
        out += ch;
      }
    } else {
      if (ch === '"') {
        inString = true;
        out += '"';
      } else if (ch === "<") {
        out += "\\u003c";
      } else if (ch === ">") {
        out += "\\u003e";
      } else if (ch === "&") {
        out += "\\u0026";
      } else if (ch === "\u2028") {
        out += "\\u2028";
      } else if (ch === "\u2029") {
        out += "\\u2029";
      } else {
        out += ch;
      }
    }
  }
  return out;
}

function charLen(s) {
  return [...String(s ?? "")].length;
}

function safeJsonValue(val, pretty = false) {
  const raw = pretty ? JSON.stringify(val, null, 2) : JSON.stringify(val);
  return safeJsonForScript(raw || "{}");
}

function safeJsonStr(s) {
  return safeJsonForScript(JSON.stringify(String(s ?? "")));
}

function escapePhpSingleQuoted(s) {
  return String(s ?? "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function sanitizePhpComment(s) {
  return escapeTemplateHtml(String(s ?? "").replace(/\*\//g, "* /").replace(/[\r\n]/g, " "));
}

function cmpAsc(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function collapseWs(s) {
  return String(s ?? "").replace(/\s+/g, " ").trim();
}

function roundPct(val) {
  return Math.round(Math.min(100, Math.max(0, val)));
}

export function scoreToGrade(score) {
  if (score >= 95) return "A+";
  if (score >= 90) return "A";
  if (score >= 85) return "A-";
  if (score >= 80) return "B+";
  if (score >= 75) return "B";
  if (score >= 70) return "B-";
  if (score >= 65) return "C+";
  if (score >= 60) return "C";
  if (score >= 55) return "C-";
  if (score >= 40) return "D";
  return "F";
}

export function classifyPageType(urlStr) {
  let pathname = "";
  try {
    pathname = new URL(urlStr).pathname.toLowerCase();
  } catch {
    pathname = String(urlStr || "").toLowerCase();
  }
  const trimmed = pathname.replace(/^\/+|\/+$/g, "");
  if (!trimmed) return "home";
  const segments = trimmed.split("/");
  if (segments.includes("pricing")) return "pricing";
  if (segments.some((s) => ["product", "products", "features"].includes(s))) return "product";
  if (segments.some((s) => ["docs", "documentation", "guide", "api"].includes(s))) return "docs";
  if (segments.some((s) => ["blog", "news", "article", "articles"].includes(s))) return "blog";
  if (segments.some((s) => ["about", "company", "team"].includes(s))) return "about";
  if (segments.some((s) => ["contact", "support"].includes(s))) return "contact";
  return "other";
}

// RFC 9309 robots.txt parser matching crates/gtm-aeo/src/lib.rs
function parseRobotsGroups(content) {
  const groups = [];
  let current = null;
  let seenRule = false;
  for (const rawLine of String(content || "").split(/\r?\n/)) {
    const line = rawLine.split("#")[0].trim();
    if (!line) continue;
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();
    if (key === "user-agent") {
      if (!current || seenRule) {
        if (current) groups.push(current);
        current = { agents: [val.toLowerCase()], rules: [] };
        seenRule = false;
      } else {
        current.agents.push(val.toLowerCase());
      }
    } else if (key === "allow" && current) {
      current.rules.push({ allow: true, path: val });
      seenRule = true;
    } else if (key === "disallow" && current) {
      current.rules.push({ allow: false, path: val });
      seenRule = true;
    }
  }
  if (current) groups.push(current);
  return groups;
}

function checkBotRootAccess(groups, bot) {
  const botL = bot.toLowerCase();
  const matchedRules = [];
  let specificFound = false;
  for (const g of groups) {
    if (g.agents.includes(botL)) {
      specificFound = true;
      for (const r of g.rules) matchedRules.push(r);
    }
  }
  if (!specificFound) {
    for (const g of groups) {
      if (g.agents.includes("*")) {
        for (const r of g.rules) matchedRules.push(r);
      }
    }
  }
  if (matchedRules.length === 0) {
    return { allowed: true, matched_rule: "default allow (no matching rule)" };
  }
  let best = null;
  for (const { allow, path } of matchedRules) {
    if (!path) continue;
    if (path !== "/" && path !== "/*" && path !== "/$") continue;
    const len = path.length;
    if (!best || len > best.len || (len === best.len && allow && !best.allow)) {
      best = { len, allow, path };
    }
  }
  if (!best) return { allowed: true, matched_rule: "allowed on /" };
  return {
    allowed: best.allow,
    matched_rule: `${best.allow ? "Allow" : "Disallow"}: ${best.path}`,
  };
}

export function evaluateRobotsAiMatrix(robotsTxt) {
  const groups = parseRobotsGroups(robotsTxt || "");
  return AI_BOTS_14.map(([botName, botClass]) => {
    const { allowed, matched_rule } = checkBotRootAccess(groups, botName);
    return { bot_name: botName, class: botClass, allowed, matched_rule };
  });
}

export function applyVetoPolicy(rawExact, vetoes) {
  if (vetoes.length >= 2) {
    return { score: null, verdict: "BLOCK" };
  }
  const floored =
    rawExact === null || rawExact === undefined
      ? null
      : Math.min(100, Math.max(0, Math.floor(rawExact)));
  if (floored !== null && vetoes.length === 1) {
    return { score: Math.min(floored, 59), verdict: "FIX" };
  }
  if (floored !== null && vetoes.length === 0) {
    return { score: floored, verdict: floored >= 75 ? "SHIP" : "FIX" };
  }
  return { score: null, verdict: "UNDECIDED" };
}

function parseAttrs(tag) {
  const attrs = {};
  const attrRe = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  // skip tag name
  const spaceIdx = tag.search(/\s/);
  if (spaceIdx === -1) return attrs;
  const body = tag.slice(spaceIdx);
  let m;
  while ((m = attrRe.exec(body)) !== null) {
    const name = m[1].toLowerCase();
    const rawVal = m[2] ?? m[3] ?? m[4] ?? "";
    attrs[name] = decodeEntities(rawVal);
  }
  return attrs;
}

const NON_VISIBLE_OR_SCRIPT_RE =
  /<!--[\s\S]*?-->|<script\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/script\b(?:[^>"']|"[^"]*"|'[^']*')*>|<style\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/style\b(?:[^>"']|"[^"]*"|'[^']*')*>|<noscript\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/noscript\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;

function stripNonVisibleHtml(html, extraTags = []) {
  let out = String(html || "").replace(NON_VISIBLE_OR_SCRIPT_RE, " ");
  if (extraTags.length > 0) {
    const joined = extraTags.join("|");
    const extraRe = new RegExp(
      `<(${joined})\\b(?:[^>"']|"[^"]*"|'[^']*')*>[\\s\\S]*?<\\/\\1\\s*>`,
      "gi"
    );
    out = out.replace(extraRe, " ");
  }
  return out;
}

function stripTagsText(htmlFragment) {
  return collapseWs(
    decodeEntities(String(htmlFragment || "").replace(/<(?:[^>"']|"[^"]*"|'[^']*')+>/g, " "))
  );
}

function firstInner(html, tagName) {
  const re = new RegExp(
    `<${tagName}\\b(?:[^>"']|"[^"]*"|'[^']*')*>([\\s\\S]*?)<\\/${tagName}\\s*>`,
    "i"
  );
  const m = re.exec(html);
  return m ? m[1] : "";
}

function collectJsonLd(val, schemaTypes, summaries) {
  if (Array.isArray(val)) {
    for (const item of val) collectJsonLd(item, schemaTypes, summaries);
    return;
  }
  if (!val || typeof val !== "object") return;
  if (Array.isArray(val["@graph"])) {
    collectJsonLd(val["@graph"], schemaTypes, summaries);
  }
  const rawType = val["@type"];
  const itemTypes = Array.isArray(rawType)
    ? rawType.filter((t) => typeof t === "string")
    : typeof rawType === "string"
      ? [rawType]
      : [];
  for (const t of itemTypes) {
    if (!schemaTypes.includes(t)) schemaTypes.push(t);
  }
  if (itemTypes.length > 0 && summaries.length < 5) {
    const parts = [`@type=${itemTypes.join(",")}`];
    const name = typeof val.name === "string" ? val.name : typeof val.headline === "string" ? val.headline : "";
    if (name) parts.push(`name=${name.slice(0, 80)}`);
    const author =
      typeof val.author === "string"
        ? val.author
        : val.author && typeof val.author.name === "string"
          ? val.author.name
          : "";
    if (author) parts.push(`author=${author.slice(0, 60)}`);
    if (typeof val.datePublished === "string") parts.push(`datePublished=${val.datePublished.slice(0, 20)}`);
    if (typeof val.dateModified === "string") parts.push(`dateModified=${val.dateModified.slice(0, 20)}`);
    const publisher =
      typeof val.publisher === "string"
        ? val.publisher
        : val.publisher && typeof val.publisher.name === "string"
          ? val.publisher.name
          : "";
    if (publisher) parts.push(`publisher=${publisher.slice(0, 60)}`);
    if (typeof val.description === "string") parts.push(`description=${val.description.slice(0, 100)}`);
    summaries.push(parts.join(" | "));
  }
}

export function extractPageAiView(pageInput) {
  const url = String(pageInput?.url || "");
  const rawHtml = String(pageInput?.html || "");
  const headers = pageInput?.headers || {};
  const pageType = classifyPageType(url);
  let baseUrl = null;
  try {
    baseUrl = new URL(url);
  } catch {
    baseUrl = null;
  }

  // Single left-to-right pass: skip comments completely and extract non-comment JSON-LD scripts
  let jsonLdCount = 0;
  const schemaTypes = [];
  const jsonLdSummaries = [];
  const jsonldErrors = [];
  const cleanHtml = rawHtml.replace(NON_VISIBLE_OR_SCRIPT_RE, (_full, scriptAttrs, scriptBody) => {
    if (scriptAttrs !== undefined) {
      const attrs = parseAttrs("<script " + scriptAttrs + ">");
      if ((attrs.type || "").trim().toLowerCase() === "application/ld+json") {
        jsonLdCount += 1;
        const body = String(scriptBody || "").trim();
        if (!body) {
          jsonldErrors.push("Empty JSON-LD script block");
        } else {
          try {
            const parsed = JSON.parse(body);
            collectJsonLd(parsed, schemaTypes, jsonLdSummaries);
          } catch (err) {
            jsonldErrors.push(`Invalid JSON-LD syntax: ${err.message}`);
          }
        }
      }
    }
    return " ";
  });

  const titleMatch = /<title\b(?:[^>"']|"[^"]*"|'[^']*')*>([\s\S]*?)<\/title\s*>/i.exec(cleanHtml);
  const title = titleMatch ? stripTagsText(titleMatch[1]) : "";

  const metaByName = {};
  const metaByProp = {};
  const robotsContents = [];
  const googlebotContents = [];
  const metaRe = /<meta\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  let mm;
  while ((mm = metaRe.exec(cleanHtml)) !== null) {
    const attrs = parseAttrs(mm[0]);
    const content = (attrs.content || "").trim();
    if (attrs.name) {
      const nl = attrs.name.trim().toLowerCase();
      if (nl === "robots") robotsContents.push(content);
      if (nl === "googlebot") googlebotContents.push(content);
      if (!(nl in metaByName)) metaByName[nl] = content;
    }
    if (attrs.property) {
      const pl = attrs.property.trim().toLowerCase();
      if (!(pl in metaByProp)) metaByProp[pl] = content;
    }
  }

  const xRobotsContents = [];
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === "x-robots-tag") xRobotsContents.push(String(v || ""));
  }

  const metaDescription = (metaByName.description || "").trim();

  let canonical = "";
  let hasRssLink = false;
  const linkRe = /<link\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  let lm;
  while ((lm = linkRe.exec(cleanHtml)) !== null) {
    const attrs = parseAttrs(lm[0]);
    const relTokens = (attrs.rel || "").toLowerCase().split(/\s+/).filter(Boolean);
    if (!canonical && relTokens.includes("canonical") && (attrs.href || "").trim()) {
      canonical = attrs.href.trim();
    }
    if (relTokens.includes("alternate") && attrs.type) {
      const tpl = attrs.type.toLowerCase();
      if (tpl.includes("rss+xml") || tpl.includes("atom+xml")) {
        hasRssLink = true;
      }
    }
  }

  const h1 = [];
  let h1Count = 0;
  const headings = [];
  const headingLevels = [];
  const headingRe = /<h([1-6])\b(?:[^>"']|"[^"]*"|'[^']*')*>([\s\S]*?)<\/h\1\s*>/gi;
  let hm;
  while ((hm = headingRe.exec(cleanHtml)) !== null) {
    const level = Number(hm[1]);
    headingLevels.push(level);
    const text = stripTagsText(hm[2]);
    if (level === 1) {
      h1Count += 1;
      if (text && h1.length < 8) h1.push(text);
    } else if ((level === 2 || level === 3) && text && headings.length < 16) {
      headings.push(text);
    }
  }

  let internalLinkCount = 0;
  const aRe = /<a\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  let am;
  while ((am = aRe.exec(cleanHtml)) !== null) {
    const attrs = parseAttrs(am[0]);
    const href = (attrs.href || "").trim();
    if (!href) continue;
    const lower = href.toLowerCase();
    if (lower.startsWith("#") || lower.startsWith("mailto:") || lower.startsWith("tel:")) continue;
    if (baseUrl) {
      try {
        const resolved = new URL(href, baseUrl);
        if (resolved.host === baseUrl.host) internalLinkCount += 1;
      } catch {
        // ignore invalid href
      }
    } else if (href.startsWith("/")) {
      internalLinkCount += 1;
    }
  }

  const bodyInner = firstInner(cleanHtml, "body") || cleanHtml;
  const visibleBody = stripTagsText(bodyInner);
  const bodyWordCount = visibleBody ? visibleBody.split(/\s+/).filter(Boolean).length : 0;

  const excerptTarget =
    firstInner(bodyInner, "main") || firstInner(bodyInner, "article") || bodyInner;
  const excerptCleaned = stripNonVisibleHtml(excerptTarget, [
    "nav",
    "header",
    "footer",
    "iframe",
    "svg",
    "form",
  ]);
  const textExcerpt = [...stripTagsText(excerptCleaned)].slice(0, 2000).join("");

  let timeDatetime = "";
  const timeMatch = /<time\b(?:[^>"']|"[^"]*"|'[^']*')*>/i.exec(cleanHtml);
  if (timeMatch) {
    timeDatetime = (parseAttrs(timeMatch[0]).datetime || "").trim();
  }
  const publishedDate =
    metaByProp["article:published_time"] ||
    metaByName.date ||
    metaByName["dc.date"] ||
    timeDatetime ||
    "";
  const modifiedDate =
    metaByProp["article:modified_time"] || metaByName["last-modified"] || "";
  const author = metaByName.author || metaByProp["article:author"] || "";

  const aiMetaTags = [];
  const combinedAi = [...robotsContents, ...googlebotContents, ...xRobotsContents];
  for (const directive of ["nosnippet", "noai", "noimageai"]) {
    if (combinedAi.some((c) => c.toLowerCase().includes(directive))) {
      aiMetaTags.push(directive);
    }
  }

  const hasNoindex = [...robotsContents, ...xRobotsContents].some((c) =>
    c.toLowerCase().includes("noindex")
  );

  const hasOg = Boolean(metaByProp["og:title"]?.trim()) && Boolean(metaByProp["og:description"]?.trim());

  let imgCount = 0;
  let imgsWithAlt = 0;
  const imgRe = /<img\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  let im;
  while ((im = imgRe.exec(cleanHtml)) !== null) {
    imgCount += 1;
    const attrs = parseAttrs(im[0]);
    if ((attrs.alt || "").trim().length > 0) imgsWithAlt += 1;
  }

  const htmlLower = rawHtml.toLowerCase();
  const hasSpaMarker =
    htmlLower.includes('id="root"') ||
    htmlLower.includes('id="app"') ||
    htmlLower.includes('id="__next"') ||
    htmlLower.includes('id="__nuxt"') ||
    htmlLower.includes("<script");
  const needs_js_verification = bodyWordCount < 50 && hasSpaMarker;

  return {
    url,
    pageType,
    title,
    metaDescription,
    canonical,
    h1,
    h1Count,
    headings,
    headingLevels,
    jsonLdCount,
    schemaTypes,
    jsonLdSummaries,
    jsonld_errors: jsonldErrors,
    internalLinkCount,
    bodyWordCount,
    textExcerpt,
    publishedDate,
    modifiedDate,
    author,
    aiMetaTags,
    hasNoindex,
    hasOg,
    hasRssLink,
    imgCount,
    imgsWithAlt,
    needs_js_verification,
  };
}

export function evaluatePage16Checks(pageInput) {
  const v = extractPageAiView(pageInput);
  const checks = [];

  const titleChars = charLen(v.title);
  const titleOk = titleChars >= 10;
  checks.push({
    id: "title",
    label: "Clear page title",
    passed: titleOk,
    score: titleOk ? 10 : 0,
    maxScore: 10,
    details: v.title ? `Found title (${titleChars} chars).` : "No <title> found.",
  });

  const descChars = charLen(v.metaDescription);
  const descOk = descChars >= 50;
  checks.push({
    id: "meta-description",
    label: "Meta description",
    passed: descOk,
    score: descOk ? 10 : 0,
    maxScore: 10,
    details: v.metaDescription
      ? `Found description (${descChars} chars).`
      : "No meta description found.",
  });

  const canonicalOk = v.canonical.length > 0;
  checks.push({
    id: "canonical",
    label: "Canonical URL",
    passed: canonicalOk,
    score: canonicalOk ? 8 : 0,
    maxScore: 8,
    details: canonicalOk ? `Canonical: ${v.canonical}` : "No canonical tag found.",
  });

  const h1Ok = v.h1Count === 1;
  checks.push({
    id: "h1",
    label: "Single H1 heading",
    passed: h1Ok,
    score: h1Ok ? 8 : 0,
    maxScore: 8,
    details: `Found ${v.h1Count} h1 tag(s).`,
  });

  const schemaOk = v.jsonLdCount > 0;
  checks.push({
    id: "schema",
    label: "Structured data present",
    passed: schemaOk,
    score: schemaOk ? 8 : 0,
    maxScore: 8,
    details: schemaOk
      ? `Found ${v.jsonLdCount} JSON-LD block(s).`
      : "No JSON-LD structured data found.",
  });

  const foundTypes = v.schemaTypes.filter((t) => RECOGNIZED_SCHEMA_TYPES.includes(t));
  const schemaTypesOk = foundTypes.length > 0;
  checks.push({
    id: "schema-types",
    label: "Schema types identified",
    passed: schemaTypesOk,
    score: schemaTypesOk ? 8 : 0,
    maxScore: 8,
    details: schemaTypesOk
      ? `Types: ${foundTypes.join(", ")}`
      : "No recognized @type found in JSON-LD.",
  });

  checks.push({
    id: "og",
    label: "Open Graph basics",
    passed: v.hasOg,
    score: v.hasOg ? 8 : 0,
    maxScore: 8,
    details: v.hasOg
      ? "og:title and og:description found."
      : "Missing og:title and/or og:description.",
  });

  const linksOk = v.internalLinkCount >= 5;
  checks.push({
    id: "internal-links",
    label: "Internal linking",
    passed: linksOk,
    score: linksOk ? 10 : 0,
    maxScore: 10,
    details: `Found ${v.internalLinkCount} internal links.`,
  });

  const altRatio = v.imgCount === 0 ? 1 : v.imgsWithAlt / v.imgCount;
  const altOk = altRatio >= 0.8;
  checks.push({
    id: "image-alt",
    label: "Image alt coverage",
    passed: altOk,
    score: altOk ? 8 : 0,
    maxScore: 8,
    details:
      v.imgCount === 0
        ? "No images on page."
        : `${v.imgsWithAlt}/${v.imgCount} images include alt text.`,
  });

  const depthOk = v.bodyWordCount >= 250;
  checks.push({
    id: "text-depth",
    label: "Readable content depth",
    passed: depthOk,
    score: depthOk ? 12 : 0,
    maxScore: 12,
    details: `Estimated ${v.bodyWordCount} words in body text.`,
  });

  const indexableOk = !v.hasNoindex;
  checks.push({
    id: "indexability",
    label: "Indexable for discovery",
    passed: indexableOk,
    score: indexableOk ? 10 : 0,
    maxScore: 10,
    details: v.hasNoindex ? "Page has noindex directive." : "No noindex directive found.",
  });

  const aiMetaOk = v.aiMetaTags.length === 0;
  checks.push({
    id: "ai-meta-tags",
    label: "AI-accessible meta tags",
    passed: aiMetaOk,
    score: aiMetaOk ? 6 : 0,
    maxScore: 6,
    details: aiMetaOk
      ? "No restrictive AI meta tags."
      : `Restrictive tags: ${v.aiMetaTags.join(", ")}`,
  });

  const uniqueLevels = new Set(v.headingLevels).size;
  let skipped = false;
  for (let i = 1; i < v.headingLevels.length; i++) {
    if (v.headingLevels[i] - v.headingLevels[i - 1] > 1) {
      skipped = true;
      break;
    }
  }
  const headingOk = !skipped && v.headingLevels.length > 0 && uniqueLevels >= 2;
  let headingDetails;
  if (v.headingLevels.length === 0) headingDetails = "No headings found on page.";
  else if (uniqueLevels < 2)
    headingDetails = `Only ${uniqueLevels} heading level used — add H2/H3 structure for AI chunking.`;
  else if (skipped) headingDetails = "Skipped heading level detected (e.g. H1 -> H3).";
  else
    headingDetails = `Clean heading structure (${uniqueLevels} levels) — easy for AI agents to chunk and cite.`;

  checks.push({
    id: "heading-hierarchy",
    label: "Content structure",
    passed: headingOk,
    score: headingOk ? 6 : 0,
    maxScore: 6,
    details: headingDetails,
  });

  const score = checks.reduce((s, c) => s + c.score, 0);
  const scorePct = roundPct((score / PER_PAGE_MAX_POINTS) * 100);
  return {
    url: v.url,
    status_code: pageInput?.status_code ?? pageInput?.statusCode ?? 200,
    pageType: v.pageType,
    score,
    maxScore: PER_PAGE_MAX_POINTS,
    scorePct,
    checks,
    aiView: v,
  };
}

function validateLlmsTxtContent(content) {
  const trimmed = String(content || "").trim();
  const hasH1 = /^#\s+.+/m.test(trimmed);
  const hasLink = /\[.+?\]\(.+?\)/.test(trimmed);
  const len = charLen(trimmed);
  return { valid: hasH1 && hasLink && len > 100, hasH1, hasLink, len };
}

function tokenizeAlignment(text) {
  return new Set(
    String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4)
  );
}

function tokenOverlap(a, b) {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter += 1;
  return inter / Math.max(1, Math.min(a.size, b.size));
}

function intentAlignment(v) {
  const titleT = tokenizeAlignment(v.title);
  const descT = tokenizeAlignment(v.metaDescription);
  const h1T = tokenizeAlignment(v.h1[0] || "");
  return (tokenOverlap(titleT, descT) + tokenOverlap(titleT, h1T)) / 2;
}

function pageRichness(p) {
  const v = p.aiView;
  let r = charLen(v.textExcerpt) / 200;
  if (v.schemaTypes.length) r += 3;
  if (v.jsonLdSummaries.length) r += 2;
  if (v.author) r += 2;
  if (v.publishedDate || v.modifiedDate) r += 2;
  r += Math.min(v.headings.length, 6);
  if (["blog", "docs", "product"].includes(v.pageType)) r += 4;
  else if (["pricing", "other"].includes(v.pageType)) r += 2;
  return r;
}

function buildIntelligenceSignals(
  pageAudits,
  coverage,
  rssFeedFound,
  discoveredFromSitemap,
  failedPages,
  maxPages
) {
  const total = Math.max(1, pageAudits.length);
  const frac = (fn) => pageAudits.filter(fn).length / total;
  const passesCheck = (id) =>
    frac((p) => Boolean(p.checks.find((c) => c.id === id)?.passed));

  const titleRatio = frac((p) => charLen(p.aiView.title) >= 20);
  const metaRatio = frac((p) => charLen(p.aiView.metaDescription) >= 80);
  const singleH1Ratio = frac((p) => p.aiView.h1Count === 1);
  const textDepthRatio = passesCheck("text-depth");
  const headingHierarchyRatio = passesCheck("heading-hierarchy");
  const indexableRatio = passesCheck("indexability");

  const alignmentRatio =
    pageAudits.reduce((s, p) => s + intentAlignment(p.aiView), 0) / total;
  const avgInternalLinks =
    pageAudits.reduce((s, p) => s + p.aiView.internalLinkCount, 0) / total;
  const internalLinksNorm = Math.min(1, Math.max(0, avgInternalLinks / 12));
  const templateDiversity = Math.min(1, Math.max(0, coverage.length / 5));
  const sitemapDiscovery = Math.min(
    1,
    Math.max(0, discoveredFromSitemap / Math.max(1, maxPages))
  );
  const crawlSuccess = Math.min(
    1,
    Math.max(0, 1 - failedPages / Math.max(1, failedPages + pageAudits.length))
  );

  const numericEvidenceRatio = frac((p) => /\d/.test(p.aiView.textExcerpt));
  const headingRichRatio = frac((p) => p.aiView.headings.length >= 4);
  const faqHeadingRatio = frac((p) =>
    p.aiView.headings.some((h) => /\?|FAQ|how to|what is|guide/i.test(h))
  );
  const answerFirstRatio = frac((p) =>
    /\b(?:is|are|was|means|refers to|defined as)\b/i.test(
      p.aiView.textExcerpt.slice(0, 200)
    )
  );
  const hasDateSignals = frac((p) =>
    Boolean(p.aiView.publishedDate || p.aiView.modifiedDate)
  );
  const hasAuthorRatio = frac((p) => Boolean(p.aiView.author));

  const mkSig = (id, label, raw) => {
    const score = roundPct(raw);
    const status = score >= 80 ? "Strong" : score >= 60 ? "Moderate" : "Weak";
    const fixPriority =
      score < 45
        ? "Critical"
        : score < 65
          ? "High ROI"
          : score < 82
            ? "Quick Win"
            : "Monitor";
    return { id, label, score, status, fixPriority };
  };

  const signals = [
    mkSig(
      "answer-readiness",
      "Answer Readiness",
      30 * faqHeadingRatio + 30 * answerFirstRatio + 20 * metaRatio + 20 * textDepthRatio
    ),
    mkSig(
      "quotability",
      "Quotability",
      30 * headingRichRatio +
        25 * textDepthRatio +
        25 * headingHierarchyRatio +
        20 * alignmentRatio
    ),
    mkSig(
      "evidence-density",
      "Evidence Density",
      35 * numericEvidenceRatio +
        25 * hasAuthorRatio +
        20 * textDepthRatio +
        20 * internalLinksNorm
    ),
    mkSig(
      "content-depth",
      "Content Depth",
      35 * textDepthRatio +
        25 * templateDiversity +
        25 * internalLinksNorm +
        15 * headingRichRatio
    ),
    mkSig(
      "freshness",
      "Freshness",
      30 * hasDateSignals +
        25 * (rssFeedFound ? 1 : 0) +
        20 * sitemapDiscovery +
        15 * crawlSuccess +
        10 * indexableRatio
    ),
    mkSig(
      "structural-clarity",
      "Structural Clarity",
      30 * headingHierarchyRatio +
        25 * titleRatio +
        25 * singleH1Ratio +
        20 * headingRichRatio
    ),
  ];

  signals.sort((a, b) => a.score - b.score || cmpAsc(a.id, b.id));
  return signals;
}

function validateAndScoreRubric(rubric, signals) {
  const dims = rubric?.dimensions;
  if (!Array.isArray(dims) || dims.length !== RUBRIC_DIMENSIONS.length) {
    throw new Error(
      `6-dimension intelligence rubric requires exactly ${RUBRIC_DIMENSIONS.length} dimensions`
    );
  }
  const seen = new Set();
  let sum = 0;
  const warnings = [];
  const ordered = [];

  for (const dim of dims) {
    const rationale = String(dim?.rationale || "").trim();
    if (!rationale) {
      throw new Error(
        `rubric dimension '${dim?.dimension}' requires non-empty rationale before score`
      );
    }
    const score = Number(dim?.score);
    if (!Number.isInteger(score) || score < 0 || score > 5) {
      throw new Error(`rubric dimension '${dim?.dimension}' score must be integer 0..5`);
    }
    const normName = RUBRIC_DIMENSIONS.find(
      (d) => d.toLowerCase() === String(dim?.dimension || "").trim().toLowerCase()
    );
    if (!normName) {
      throw new Error(`unknown rubric dimension '${dim?.dimension}'`);
    }
    if (seen.has(normName)) {
      throw new Error(`duplicate rubric dimension '${normName}'`);
    }
    seen.add(normName);
    sum += score;

    const dim100 = score * 20;
    const sig = signals.find((s) => s.label === normName);
    if (sig) {
      const delta = Math.abs(dim100 - sig.score);
      if (delta > 25) {
        warnings.push({
          dimension: normName,
          rubric_score: dim100,
          heuristic_score: sig.score,
          delta,
        });
      }
    }
    ordered.push({
      dimension: normName,
      rationale,
      score,
      key_finding: String(dim?.key_finding || "").trim(),
    });
  }

  return {
    intelligenceScore: roundPct((sum / 6) * 20),
    dimensions: ordered,
    divergenceWarnings: warnings,
  };
}

export function aggregateSite16Checks(siteInput) {
  const pages = siteInput?.pages || [];
  if (!Array.isArray(pages) || pages.length === 0) {
    throw new Error("cannot aggregate 16-check AEO audit with 0 crawled pages");
  }

  const pageAudits = pages.map((p) => evaluatePage16Checks(p));
  const totalPages = pageAudits.length;

  const checks = [];
  for (let idx = 0; idx < 13; idx++) {
    const template = pageAudits[0].checks[idx];
    const passCount = pageAudits.filter((p) => p.checks[idx].passed).length;
    const passed = passCount / totalPages >= MULTI_PAGE_THRESHOLD;
    checks.push({
      id: template.id,
      label: template.label,
      passed,
      score: passed ? template.maxScore : 0,
      maxScore: template.maxScore,
      details: `${passCount}/${totalPages} pages passed this check.`,
    });
  }

  const llmsPathsFound = [];
  let chosenLlms = null;
  const rootLlms = siteInput?.llms_txt ?? siteInput?.llmsTxt ?? null;
  const wkLlms = siteInput?.well_known_llms_txt ?? siteInput?.wellKnownLlmsTxt ?? null;
  const fullLlms = siteInput?.llms_full_txt ?? siteInput?.llmsFullTxt ?? null;

  if (rootLlms && String(rootLlms).trim()) {
    llmsPathsFound.push("/llms.txt");
    chosenLlms = String(rootLlms);
  }
  if (wkLlms && String(wkLlms).trim()) {
    llmsPathsFound.push("/.well-known/llms.txt");
    if (!chosenLlms || !validateLlmsTxtContent(chosenLlms).valid) {
      chosenLlms = String(wkLlms);
    }
  }
  const llmsFullTxtFound = Boolean(fullLlms && String(fullLlms).trim());

  let llmsValid = false;
  let llmsDetails = "No /llms.txt or /.well-known/llms.txt found.";
  if (chosenLlms !== null) {
    const v = validateLlmsTxtContent(chosenLlms);
    llmsValid = v.valid;
    llmsDetails = v.valid
      ? `Valid llms.txt at ${llmsPathsFound.join(", ")} (${v.len} chars, H1 + links).`
      : `llms.txt incomplete (len=${v.len}, hasH1=${v.hasH1}, hasLink=${v.hasLink}).`;
  }
  checks.push({
    id: "llms-txt",
    label: "llms.txt valid",
    passed: llmsValid,
    score: llmsValid ? 10 : 0,
    maxScore: 10,
    details: llmsDetails,
  });

  const botMatrix = evaluateRobotsAiMatrix(siteInput?.robots_txt ?? siteInput?.robotsTxt ?? null);
  const aiBotBlocked = [];
  for (const target of AUDIT_9_AI_BOTS) {
    const hit = botMatrix.find((b) => b.bot_name.toLowerCase() === target);
    if (hit && !hit.allowed) aiBotBlocked.push(hit.bot_name);
  }
  const aiBotOk = aiBotBlocked.length === 0;
  checks.push({
    id: "ai-bot-access",
    label: "AI bot access",
    passed: aiBotOk,
    score: aiBotOk ? 12 : 0,
    maxScore: 12,
    details: aiBotOk
      ? "All 9 monitored AI bots are allowed in robots.txt."
      : `Blocked AI bots: ${aiBotBlocked.join(", ")}`,
  });

  const rssXml = siteInput?.rss_feed ?? siteInput?.rssFeed ?? null;
  const rssFeedFound =
    pageAudits.some((p) => p.aiView.hasRssLink) ||
    Boolean(rssXml && /<rss[\s>]|<feed[\s>]|<channel[\s>]/i.test(String(rssXml)));
  checks.push({
    id: "rss-feed",
    label: "RSS/Atom feed",
    passed: rssFeedFound,
    score: rssFeedFound ? 8 : 0,
    maxScore: 8,
    details: rssFeedFound
      ? "Discoverable RSS/Atom feed detected."
      : "No RSS or Atom feed discovered.",
  });

  const foundationalEarned = checks.reduce((s, c) => s + c.score, 0);
  const foundationalScore = roundPct((foundationalEarned / FOUNDATIONAL_MAX_POINTS) * 100);

  const byType = new Map();
  for (const p of pageAudits) {
    if (!byType.has(p.pageType)) byType.set(p.pageType, []);
    byType.get(p.pageType).push(p.scorePct);
  }
  const coverage = Array.from(byType.entries())
    .map(([pageType, scores]) => ({
      pageType,
      pages: scores.length,
      avgScore: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
    }))
    .sort((a, b) => b.pages - a.pages || cmpAsc(a.pageType, b.pageType));

  const failed = (id) => Boolean(checks.find((c) => c.id === id && !c.passed));
  const prioritizedFixes = [];
  const pushFix = (id, title, impact, effort, why) => {
    if (prioritizedFixes.length < 8) {
      prioritizedFixes.push({ id, title, impact, effort, why });
    }
  };

  if (aiBotBlocked.length > 0) {
    pushFix(
      "ai-bot-access",
      "Unblock major AI crawlers in robots.txt",
      "High",
      "Low",
      `AI bots currently blocked: ${aiBotBlocked.join(", ")}`
    );
  }
  if (failed("ai-meta-tags")) {
    pushFix(
      "ai-meta-tags",
      "Remove restrictive AI meta tags",
      "High",
      "Low",
      "nosnippet/noai/noimageai directives suppress AI search snippet extraction."
    );
  }
  if (failed("schema")) {
    pushFix(
      "schema",
      "Add structured data (JSON-LD) on key templates",
      "High",
      "Medium",
      "Pages lack machine-readable JSON-LD blocks for entity and graph grounding."
    );
  }
  if (failed("meta-description") || failed("title")) {
    pushFix(
      "metadata-quality",
      "Standardize title and meta description quality",
      "High",
      "Low",
      "Titles >=10 chars and meta descriptions >=50 chars anchor snippet selection."
    );
  }
  if (failed("text-depth")) {
    pushFix(
      "text-depth",
      "Expand answer-first content on thin pages",
      "High",
      "Medium",
      "Pages under 250 body words lack sufficient retrievable prose for AI citations."
    );
  }
  if (failed("internal-links")) {
    pushFix(
      "internal-links",
      "Improve internal linking between key pages",
      "Medium",
      "Low",
      "At least 5 internal links per page strengthen crawl discovery and entity context."
    );
  }
  if (!llmsValid) {
    pushFix(
      "llms-txt",
      "Publish a valid llms.txt with heading, links, and policy info",
      "Medium",
      "Low",
      "Publish /llms.txt and /.well-known/llms.txt with an H1, markdown links, and >100 chars."
    );
  }
  if (failed("rss-feed")) {
    pushFix(
      "rss-feed",
      "Add an RSS or Atom feed",
      "Medium",
      "Low",
      "Syndication feeds accelerate fresh-content discovery across AI search engines."
    );
  }
  if (failed("heading-hierarchy")) {
    pushFix(
      "heading-hierarchy",
      "Improve content structure with clear heading levels",
      "Medium",
      "Low",
      "Use >=2 heading levels without skipping levels (H1 -> H2 -> H3) for clean chunking."
    );
  }
  if (failed("schema-types")) {
    pushFix(
      "schema-types",
      "Add recognized schema types to JSON-LD",
      "Medium",
      "Medium",
      "Include recognized Schema.org @type entities (Organization, WebSite, Article, Product, FAQPage)."
    );
  }
  if (!coverage.some((c) => c.pageType === "docs")) {
    pushFix(
      "docs-coverage",
      "Create a docs/knowledge section for product facts",
      "Medium",
      "Medium",
      "Documentation and guide templates consistently attract high AI citation share."
    );
  }

  const worstPages = [...pageAudits]
    .sort((a, b) => a.score / a.maxScore - b.score / b.maxScore || cmpAsc(a.url, b.url))
    .slice(0, 5)
    .map((p) => ({
      url: p.url,
      score: p.score,
      maxScore: p.maxScore,
      scorePct: p.scorePct,
      pageType: p.pageType,
    }));

  const pagesForReview = [];
  const seenReview = new Set();
  const homePage = pageAudits.find((p) => p.pageType === "home");
  if (homePage) {
    seenReview.add(homePage.url);
    pagesForReview.push(homePage);
  }
  const byRich = [...pageAudits].sort(
    (a, b) => pageRichness(b) - pageRichness(a) || cmpAsc(a.url, b.url)
  );
  for (const p of byRich) {
    if (pagesForReview.length >= 5) break;
    if (!seenReview.has(p.url)) {
      seenReview.add(p.url);
      pagesForReview.push(p);
    }
  }

  const sitemapXml = siteInput?.sitemap_xml ?? siteInput?.sitemapXml ?? "";
  const sitemapLocCount = sitemapXml
    ? (String(sitemapXml).match(/<loc>\s*[^<\s][^<]*\s*<\/loc>/gi) || []).length
    : 0;
  const discoveredFromSitemap =
    siteInput?.discovered_from_sitemap ?? siteInput?.discoveredFromSitemap ?? sitemapLocCount;
  const failedPages = siteInput?.failed_pages ?? siteInput?.failedPages ?? 0;
  const maxPages = siteInput?.max_pages ?? siteInput?.maxPages ?? totalPages;

  const intelligenceSignals = buildIntelligenceSignals(
    pageAudits,
    coverage,
    rssFeedFound,
    discoveredFromSitemap,
    failedPages,
    maxPages
  );

  const heuristicIntelligenceScore = roundPct(
    intelligenceSignals.reduce((s, x) => s + x.score, 0) /
      Math.max(1, intelligenceSignals.length)
  );
  const provisionalScore = roundPct(
    0.5 * foundationalScore + 0.5 * heuristicIntelligenceScore
  );
  const provisionalGrade = scoreToGrade(provisionalScore);

  // Marqit Rational Vetoes (SearchBotRobotsBlocked ONLY on search_discovery)
  const vetoes = [];
  const vetoMessages = [];

  const blockedSearchBots = botMatrix
    .filter((b) => b.class === "search_discovery" && !b.allowed)
    .map((b) => b.bot_name);
  if (blockedSearchBots.length > 0) {
    vetoes.push("search_bot_robots_blocked");
    vetoMessages.push(
      `robots.txt blocks AI search-index crawlers: ${blockedSearchBots.join(", ")}`
    );
  }

  const homepage = homePage || pageAudits[0];
  if (homepage.aiView.hasNoindex) {
    vetoes.push("homepage_noindex_leak");
    vetoMessages.push("Homepage meta robots or X-Robots-Tag contains 'noindex'");
  }

  const allJsonLdErrors = pageAudits.flatMap((p) => p.aiView.jsonld_errors);
  if (allJsonLdErrors.length > 0) {
    vetoes.push("invalid_json_ld_syntax");
    vetoMessages.push(allJsonLdErrors.join("; "));
  }

  if (homepage.aiView.bodyWordCount < 50 && homepage.aiView.needs_js_verification) {
    vetoes.push("zero_ssr_content");
    vetoMessages.push(
      `Homepage raw HTML has only ${homepage.aiView.bodyWordCount} visible words behind SPA shell`
    );
  }

  const techPolicy = applyVetoPolicy(
    (foundationalEarned * 100) / FOUNDATIONAL_MAX_POINTS,
    vetoes
  );

  const rubricInput = siteInput?.llm_rubric ?? siteInput?.llmRubric ?? null;
  let intelligenceScore = null;
  let overallScore = null;
  let letterGrade = null;
  let scoreState = "PARTIAL_TECHNICAL_ONLY";
  let verdict = techPolicy.verdict;
  let scoreInterval;
  let rubricDimensions = [];
  let divergenceWarnings = [];

  if (rubricInput) {
    const scored = validateAndScoreRubric(rubricInput, intelligenceSignals);
    intelligenceScore = scored.intelligenceScore;
    rubricDimensions = scored.dimensions;
    divergenceWarnings = scored.divergenceWarnings;

    const rawComposite = roundPct(0.5 * foundationalScore + 0.5 * intelligenceScore);
    const compPolicy = applyVetoPolicy(rawComposite, vetoes);
    overallScore = compPolicy.score;
    verdict = compPolicy.verdict;
    scoreState = "SCORED";
    letterGrade = overallScore !== null ? scoreToGrade(overallScore) : null;
    scoreInterval = [overallScore ?? 0, overallScore ?? 0];
  } else {
    const lo = Math.round(foundationalScore * 0.5);
    const hi = Math.min(100, lo + 50);
    scoreInterval = [lo, hi];
  }

  return {
    domain: String(siteInput?.domain || ""),
    base_url: String(siteInput?.base_url || siteInput?.baseUrl || ""),
    advisory: !rubricInput,
    pages_crawled: totalPages,
    foundationalEarned,
    foundationalMax: FOUNDATIONAL_MAX_POINTS,
    foundationalScore,
    technical_score: techPolicy.score,
    heuristicIntelligenceScore,
    provisionalScore,
    provisionalGrade,
    intelligenceScore,
    overall_score: overallScore,
    letterGrade,
    score_interval: scoreInterval,
    score_state: scoreState,
    verdict,
    vetoes,
    veto_messages: vetoMessages,
    llmsValid,
    llms_txt_paths_found: llmsPathsFound,
    llms_full_txt_found: llmsFullTxtFound,
    aiBotBlocked,
    bot_matrix: botMatrix,
    rssFeedFound,
    checks,
    coverage,
    prioritizedFixes,
    worstPages,
    pagesForReview,
    intelligenceSignals,
    rubric_dimensions: rubricDimensions,
    divergence_warnings: divergenceWarnings,
    pageAudits,
    computed_at: new Date().toISOString(),
  };
}

export function renderAeo16AuditMarkdown(report) {
  const dateStr = String(report.computed_at || new Date().toISOString()).slice(0, 10);
  const lines = [
    `# AEO/GEO Audit — ${report.domain}`,
    "",
    `**Audited:** ${dateStr} · **Pages crawled:** ${report.pages_crawled}`,
    "",
    "## Score",
    "",
    "| Pillar | Score | Status / Notes |",
    "|---|---:|---|",
    `| Foundational (16 checks) | ${report.foundationalScore}/100 (${report.foundationalEarned}/${report.foundationalMax} pts) | Deterministic technical & crawl foundation |`,
  ];

  if (report.intelligenceScore !== null && report.overall_score !== null) {
    lines.push(
      `| Intelligence (6 dimensions) | ${report.intelligenceScore}/100 | Grounded 6-dimension rubric evaluation |`,
      `| **Final Composite** | **${report.overall_score}/100 (${report.letterGrade})** | Verdict: ${report.verdict} (State: ${report.score_state}) |`,
      ""
    );
  } else if (report.intelligenceScore !== null) {
    lines.push(
      `| Intelligence (6 dimensions) | ${report.intelligenceScore}/100 | Grounded 6-dimension rubric evaluation |`,
      `| **Final Composite** | **BLOCKED (vetoes: ${report.vetoes.length})** | Verdict: ${report.verdict} (State: ${report.score_state}) |`,
      ""
    );
  } else {
    lines.push(
      `| Intelligence (Heuristic Prior) | ${report.heuristicIntelligenceScore}/100 (unbound) | \`PARTIAL_TECHNICAL_ONLY\` — provisional estimate only |`,
      `| **Provisional Estimate** | **${report.provisionalScore} / 100 (${report.provisionalGrade})** | Unbound overall score (\`null\`); interval [${report.score_interval[0]}, ${report.score_interval[1]}], Verdict: ${report.verdict} |`,
      ""
    );
  }

  if (report.veto_messages?.length) {
    lines.push("### Critical Technical Vetoes", "");
    for (const msg of report.veto_messages) lines.push(`- **VETO:** ${msg}`);
    lines.push("");
  }

  lines.push(
    "## Foundational Checks",
    "",
    "| Status | Check | Points | Details |",
    "|---|---|---:|---|"
  );
  const ordered = [...report.checks].sort((a, b) => Number(a.passed) - Number(b.passed));
  for (const c of ordered) {
    lines.push(`| ${c.passed ? "✓" : "✗"} | ${c.label} | ${c.score}/${c.maxScore} | ${c.details} |`);
  }
  lines.push("", "## Intelligence Evaluation", "");

  if (report.rubric_dimensions?.length) {
    for (const d of report.rubric_dimensions) {
      const finding = d.key_finding ? ` *${d.key_finding}*` : "";
      lines.push(`**${d.dimension} — ${d.score}/5 (${d.score * 20}/100).** ${d.rationale}${finding}`, "");
    }
    if (report.divergence_warnings?.length) {
      lines.push("### Rubric vs. Heuristic Divergence Warnings (>25 pts)", "");
      for (const w of report.divergence_warnings) {
        lines.push(`- **${w.dimension}**: rubric ${w.rubric_score} vs heuristic ${w.heuristic_score} (delta ${w.delta} pts)`);
      }
      lines.push("");
    }
  } else {
    lines.push("_6-dimension LLM rubric unbound (`PARTIAL_TECHNICAL_ONLY`). Showing deterministic heuristic intelligence priors below:_", "");
  }

  lines.push("| Signal | Score | Status | Priority |", "|---|---:|---|---|");
  for (const s of report.intelligenceSignals) {
    lines.push(`| ${s.label} | ${s.score}/100 | ${s.status} | ${s.fixPriority} |`);
  }

  lines.push("", "## Prioritized Fixes", "");
  if (!report.prioritizedFixes.length) {
    lines.push("No prioritized foundational fixes triggered — all deterministic thresholds passed.", "");
  } else {
    report.prioritizedFixes.forEach((f, i) => {
      lines.push(`${i + 1}. **${f.title}** (Impact: ${f.impact}, Effort: ${f.effort}) — ${f.why}`);
    });
    lines.push("");
  }

  lines.push("## Weakest Pages", "", "| Score | Points | Page Type | URL |", "|---:|---:|---|---|");
  for (const w of report.worstPages) {
    lines.push(`| ${w.scorePct}% | ${w.score}/${w.maxScore} | ${w.pageType} | ${w.url} |`);
  }

  lines.push("", "## Recommendation", "");
  lines.push(
    report.prioritizedFixes.length === 0 && report.vetoes.length === 0
      ? `${report.domain} passes all 16 foundational AEO checks (${report.foundationalEarned}/142). Next, hand off to \`improve-aeo-geo\` for GEO quotability, citation density, and fresh \`sitemap.xml\` \`<lastmod>\` optimization.`
      : `${report.domain} scored ${report.foundationalScore}/100 foundational (${report.foundationalEarned}/142 points) with ${report.prioritizedFixes.length} prioritized fix(es). Hand off to \`improve-aeo-geo\` to stage framework-specific P1–P4 remediation patches as a \`CodePrDraft\`.`
  );
  lines.push("");
  return lines.join("\n");
}

// =========================================================================
// F7: improve-aeo-geo (P1-P4 Planner + 10 Frameworks + CodePrDraft)
// =========================================================================

export function resolveFramework(raw) {
  const norm = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[-\s.]/g, "_");
  const alias = {
    nextjs: "next_js_app_router",
    next: "next_js_app_router",
    next_js: "next_js_app_router",
    nextjs_app_router: "next_js_app_router",
    next_js_app_router: "next_js_app_router",
    nuxt: "nuxt3",
    nuxt3: "nuxt3",
    nuxt_3: "nuxt3",
    svelte: "svelte_kit",
    sveltekit: "svelte_kit",
    svelte_kit: "svelte_kit",
    astro: "astro",
    wordpress: "word_press",
    word_press: "word_press",
    wp: "word_press",
    hugo: "hugo",
    jekyll: "jekyll",
    "11ty": "eleventy",
    eleventy: "eleventy",
    remix: "remix",
    html: "plain_html",
    plain_html: "plain_html",
    static: "plain_html",
  }[norm];
  const hit = REMEDIATION_FRAMEWORKS.find((f) => f.id === alias);
  if (!hit) throw new Error(`Unsupported remediation framework '${raw}'`);
  return hit;
}

function makePrFile(path, content, action = "create") {
  const str = String(content);
  return { path, content: str, action, bytes: new TextEncoder().encode(str).length };
}

function generateFrameworkRemediationCode(fwId, dna, baseUrl, jsonld, todayIso, includeOptOut) {
  const jsonldSafe = safeJsonValue(jsonld, true);
  const title = `${dna.brand_name} | ${dna.category}`;
  const desc =
    charLen(dna.one_liner || "") >= 50
      ? dna.one_liner
      : `${dna.brand_name} — ${dna.one_liner} built for ${dna.icp_summary}.`;
  const titleQ = safeJsonStr(title);
  const descQ = safeJsonStr(desc);
  const templateQ = safeJsonStr(`%s | ${dna.brand_name}`);
  const brandFeedQ = safeJsonStr(`${dna.brand_name} Feed`);
  const descE = escapeXml(desc);
  const brandE = escapeXml(dna.brand_name);
  const titleT = escapeTemplateHtml(title);
  const descT = escapeTemplateHtml(desc);
  const brandT = escapeTemplateHtml(dna.brand_name);
  const catT = escapeTemplateHtml(dna.category);
  const icpT = escapeTemplateHtml(dna.icp_summary);
  const safeStringifyExpr =
    'JSON.stringify(jsonLd).replace(/</g, "\\\\u003c").replace(/>/g, "\\\\u003e").replace(/&/g, "\\\\u0026").replace(/\\u2028/g, "\\\\u2028").replace(/\\u2029/g, "\\\\u2029")';

  switch (fwId) {
    case "next_js_app_router": {
      const feedXmlLiteral = safeJsonStr(
        `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${brandE} Feed</title><link>${baseUrl}/</link><description>${descE}</description></channel></rss>`
      );
      return [
        makePrFile(
          "app/layout.tsx",
          `import type { Metadata } from "next";\nexport const metadata: Metadata = {\n  metadataBase: new URL("${baseUrl}"),\n  title: { default: ${titleQ}, template: ${templateQ} },\n  description: ${descQ},\n  alternates: { canonical: "${baseUrl}/", types: { "application/rss+xml": "${baseUrl}/feed.xml" } },\n  robots: { index: true, follow: true },\n  openGraph: { title: ${titleQ}, description: ${descQ}, url: "${baseUrl}/", type: "website" },\n};\nconst jsonLd = ${jsonldSafe};\nexport default function RootLayout({ children }: { children: React.ReactNode }) {\n  return (<html lang="en"><head><link rel="alternate" type="application/rss+xml" title={${brandFeedQ}} href="/feed.xml" /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ${safeStringifyExpr} }} /></head><body>{children}</body></html>);\n}\n`,
          "update"
        ),
        makePrFile(
          "app/robots.ts",
          `import type { MetadataRoute } from "next";\nexport default function robots(): MetadataRoute.Robots {\n  return {\n    rules: [\n      { userAgent: "*", allow: "/" },\n      { userAgent: ["OAI-SearchBot", "PerplexityBot", "Claude-SearchBot", "ChatGPT-User", "Googlebot", "Bingbot"], allow: "/" },\n      { userAgent: ["GPTBot", "ClaudeBot", "anthropic-ai", "Google-Extended", "CCBot", "Bytespider"], ${includeOptOut ? 'disallow: "/"' : 'allow: "/"'} },\n    ],\n    sitemap: "${baseUrl}/sitemap.xml",\n  };\n}\n`
        ),
        makePrFile(
          "app/sitemap.ts",
          `import type { MetadataRoute } from "next";\nexport default function sitemap(): MetadataRoute.Sitemap {\n  return [\n    { url: "${baseUrl}/", lastModified: new Date("${todayIso}"), changeFrequency: "weekly", priority: 1.0 },\n    { url: "${baseUrl}/resources", lastModified: new Date("${todayIso}"), changeFrequency: "weekly", priority: 0.9 },\n  ];\n}\n`
        ),
        makePrFile(
          "app/feed.xml/route.ts",
          `import { NextResponse } from "next/server";\nexport async function GET() {\n  const xml = ${feedXmlLiteral};\n  return new NextResponse(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });\n}\n`
        ),
      ];
    }
    case "nuxt3":
      return [
        makePrFile(
          "app.vue",
          `<script setup lang="ts">\nconst jsonLd = ${jsonldSafe};\nuseSeoMeta({ title: ${titleQ}, description: ${descQ}, ogTitle: ${titleQ}, ogDescription: ${descQ}, robots: "index, follow" });\nuseHead({ link: [{ rel: "canonical", href: "${baseUrl}/" }, { rel: "alternate", type: "application/rss+xml", title: ${brandFeedQ}, href: "/feed.xml" }], script: [{ type: "application/ld+json", innerHTML: ${safeStringifyExpr} }] });\n// useSchemaOrg([defineArticle({ headline: ${titleQ}, dateModified: "${todayIso}" })]);\n</script>\n<template><main><NuxtPage /></main></template>\n`,
          "update"
        ),
      ];
    case "svelte_kit":
      return [
        makePrFile(
          "src/routes/+layout.svelte",
          `<script lang="ts">\n  const pageTitle = ${titleQ};\n  const pageDescription = ${descQ};\n  const feedTitle = ${brandFeedQ};\n  const jsonLd = ${jsonldSafe};\n  const safeJsonLd = ${safeStringifyExpr};\n  const jsonLdScript = \`<script type="application/ld+json">\${safeJsonLd}<\\/script>\`;\n</script>\n<svelte:head>\n  <title>{pageTitle}</title>\n  <meta name="description" content={pageDescription} />\n  <meta name="robots" content="index, follow" />\n  <link rel="canonical" href="${baseUrl}/" />\n  <meta property="og:title" content={pageTitle} />\n  <meta property="og:description" content={pageDescription} />\n  <link rel="alternate" type="application/rss+xml" title={feedTitle} href="/feed.xml" />\n  {@html jsonLdScript}\n</svelte:head>\n<main><slot /></main>\n`,
          "update"
        ),
      ];
    case "astro":
      return [
        makePrFile(
          "src/layouts/Base.astro",
          `---\nconst { title = ${titleQ}, description = ${descQ}, canonical = "${baseUrl}/", publishedDate = "${todayIso}" } = Astro.props;\nconst feedTitle = ${brandFeedQ};\nconst jsonLd = ${jsonldSafe};\nconst safeJsonLd = ${safeStringifyExpr};\n---\n<!doctype html><html lang="en"><head><title>{title}</title><meta name="description" content={description} /><link rel="canonical" href={canonical} /><meta property="og:title" content={title} /><meta property="og:description" content={description} /><meta property="article:published_time" content={publishedDate} /><link rel="alternate" type="application/rss+xml" title={feedTitle} href="/feed.xml" /><script type="application/ld+json" set:html={safeJsonLd} /></head><body><main><slot /></main></body></html>\n`,
          "update"
        ),
      ];
    case "word_press": {
      const brandComment = sanitizePhpComment(dna.brand_name);
      const brandJsonPhp = escapePhpSingleQuoted(safeJsonStr(dna.brand_name));
      const brandAttrPhp = escapePhpSingleQuoted(brandT);
      return [
        makePrFile(
          "functions.php",
          `<?php\n/**\n * Marqit AEO/GEO Head Metadata, RSS Link & JSON-LD Injection for ${brandComment}\n */\nfunction marqit_add_json_ld_schema() {\n  $schema = array('@context' => 'https://schema.org', '@type' => is_singular() ? 'Article' : 'Organization', 'headline' => get_the_title(), 'name' => json_decode('${brandJsonPhp}', true), 'url' => esc_url(get_permalink() ?: '${baseUrl}/'), 'datePublished' => get_the_date('c'), 'dateModified' => get_the_modified_date('c'), 'author' => array('@type' => 'Person', 'name' => get_the_author()));\n  echo '<link rel="alternate" type="application/rss+xml" title="${brandAttrPhp} Feed" href="/feed.xml" />' . "\\n";\n  echo '<script type="application/ld+json">' . wp_json_encode($schema, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) . '</script>' . "\\n";\n}\nadd_action('wp_head', 'marqit_add_json_ld_schema');\n`,
          "update"
        ),
      ];
    }
    case "hugo":
      return [
        makePrFile(
          "layouts/partials/head.html",
          `<title>{{ if .IsHome }}${titleT}{{ else }}{{ .Title }} | {{ .Site.Title }}{{ end }}</title>\n<meta name="description" content="{{ with .Description }}{{ . }}{{ else }}${descT}{{ end }}" />\n<meta name="robots" content="index, follow" />\n<link rel="canonical" href="{{ .Permalink }}" />\n<meta property="og:title" content="{{ .Title }}" />\n<meta property="og:description" content="{{ with .Description }}{{ . }}{{ else }}${descT}{{ end }}" />\n{{ if .IsPage }}<meta property="article:published_time" content="{{ .Date.Format "2006-01-02T15:04:05Z07:00" }}" />\n<meta property="article:modified_time" content="{{ .Lastmod.Format "2006-01-02T15:04:05Z07:00" }}" />{{ end }}\n<link rel="alternate" type="application/rss+xml" title="${brandT} Feed" href="/index.xml" />\n`,
          "update"
        ),
        makePrFile(
          "layouts/partials/schema.html",
          `{{ if .IsPage }}<script type="application/ld+json">{"@context":"https://schema.org","@type":"Article","headline":{{ .Title | jsonify }},"datePublished":"{{ .Date.Format "2006-01-02T15:04:05Z07:00" }}","dateModified":"{{ .Lastmod.Format "2006-01-02T15:04:05Z07:00" }}"}</script>{{ else }}<script type="application/ld+json">\n${jsonldSafe}\n</script>{{ end }}\n`
        ),
      ];
    case "jekyll":
      return [
        makePrFile(
          "_includes/head.html",
          `<!-- jekyll-seo-tag, jekyll-sitemap, jekyll-feed -->\n<title>{{ page.title | default: "${titleT}" }}</title>\n<meta name="description" content="{{ page.description | default: "${descT}" }}" />\n<meta name="robots" content="index, follow" />\n<link rel="canonical" href="{{ page.url | absolute_url }}" />\n<meta property="og:title" content="{{ page.title | default: "${titleT}" }}" />\n<meta property="og:description" content="{{ page.description | default: "${descT}" }}" />\n<link rel="alternate" type="application/rss+xml" title="${brandT} Feed" href="/feed.xml" />\n<script type="application/ld+json">\n${jsonldSafe}\n</script>\n`,
          "update"
        ),
      ];
    case "eleventy":
      return [
        makePrFile(
          "_includes/base.njk",
          `<!-- @11ty/eleventy-plugin-rss & eleventy-plugin-sitemap -->\n<!doctype html><html lang="en"><head><title>{{ title or "${titleT}" }}</title><meta name="description" content="{{ description or "${descT}" }}" /><meta name="robots" content="index, follow" /><link rel="canonical" href="${baseUrl}{{ page.url }}" /><meta property="og:title" content="{{ title or "${titleT}" }}" /><meta property="og:description" content="{{ description or "${descT}" }}" /><link rel="alternate" type="application/rss+xml" title="${brandT} Feed" href="/feed.xml" /><script type="application/ld+json">\n${jsonldSafe}\n</script></head><body><main>{{ content | safe }}</main></body></html>\n`,
          "update"
        ),
      ];
    case "remix":
      return [
        makePrFile(
          "app/root.tsx",
          `import type { MetaFunction } from "@remix-run/node";\nimport { Links, Meta, Outlet, Scripts, ScrollRestoration } from "@remix-run/react";\nexport const meta: MetaFunction = () => [{ title: ${titleQ} }, { name: "description", content: ${descQ} }, { name: "robots", content: "index, follow" }, { property: "og:title", content: ${titleQ} }, { property: "og:description", content: ${descQ} }, { tagName: "link", rel: "canonical", href: "${baseUrl}/" }];\nconst jsonLd = ${jsonldSafe};\nexport default function App() { return (<html lang="en"><head><Meta /><Links /><link rel="alternate" type="application/rss+xml" title={${brandFeedQ}} href="/feed.xml" /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ${safeStringifyExpr} }} /></head><body><main><Outlet /></main><ScrollRestoration /><Scripts /></body></html>); }\n`,
          "update"
        ),
      ];
    case "plain_html":
    default:
      return [
        makePrFile(
          "index.html",
          `<!doctype html>\n<html lang="en"><head><meta charset="utf-8" /><title>${titleT}</title><meta name="description" content="${descT}" /><meta name="robots" content="index, follow" /><link rel="canonical" href="${baseUrl}/" /><meta property="og:title" content="${titleT}" /><meta property="og:description" content="${descT}" /><meta property="article:published_time" content="${todayIso}" /><meta property="article:modified_time" content="${todayIso}" /><link rel="alternate" type="application/rss+xml" title="${brandT} Feed" href="/feed.xml" /><script type="application/ld+json">\n${jsonldSafe}\n</script></head><body><main><article><h1>${brandT}: ${catT}</h1><p>${descT}</p><section><h2>What does ${brandT} do?</h2><p>${brandT} serves ${icpT}.</p></section></article></main></body></html>\n`,
          "update"
        ),
      ];
  }
}

export function generateAeoRemediationPlan(planInput) {
  const dna = planInput?.dna;
  if (!dna?.domain) throw new Error("generateAeoRemediationPlan requires dna.domain");
  const baseUrl = assertSafePublicDomainUrl(dna.domain);
  const fw = resolveFramework(planInput?.framework || "next_js_app_router");
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const todayRfc2822 = now.toUTCString();
  const prefix = fw.staticPrefix;
  const includeOptOut = Boolean(planInput?.include_training_opt_out);
  const routes =
    Array.isArray(planInput?.routes) && planInput.routes.length > 0
      ? planInput.routes
      : ["/", "/resources", "/resources/learn", "/resources/guides", "/resources/blog", "/resources/comparisons"];

  const trainingRule = includeOptOut ? "Disallow: /" : "Allow: /";
  const robotsTxt = [
    `# AEO/GEO AI Crawler Policy for ${baseUrl}`,
    "User-agent: *",
    "Allow: /",
    "",
    ...[
      "OAI-SearchBot",
      "PerplexityBot",
      "Claude-SearchBot",
      "ChatGPT-User",
      "Claude-User",
      "Perplexity-User",
      "Googlebot",
      "Bingbot",
    ].flatMap((b) => [`User-agent: ${b}`, "Allow: /", ""]),
    ...[
      "GPTBot",
      "ClaudeBot",
      "anthropic-ai",
      "Google-Extended",
      "CCBot",
      "Bytespider",
    ].flatMap((b) => [`User-agent: ${b}`, trainingRule, ""]),
    `Sitemap: ${baseUrl}/sitemap.xml`,
    "",
  ].join("\n");

  const routeLinks = routes
    .slice(0, 8)
    .map((r) => {
      const clean = r.startsWith("/") ? r : `/${r}`;
      const label = clean.replace(/^\/+|\/+$/g, "") || "Home";
      return `- [${label}](${baseUrl}${clean})`;
    })
    .join("\n");
  const valueProps = (dna.value_props || []).length
    ? dna.value_props.slice(0, 5).map((v) => `- ${v}`).join("\n")
    : `- ${dna.one_liner}`;

  const llmsTxt = [
    `# ${dna.brand_name}`,
    "",
    `> ${dna.one_liner}`,
    "",
    "## Documentation",
    `- [Resources Hub](${baseUrl}/resources)`,
    `- [Guides](${baseUrl}/resources/guides)`,
    `- [Learn](${baseUrl}/resources/learn)`,
    "",
    "## Key Pages",
    `- [Home](${baseUrl}/)`,
    routeLinks,
    "",
    "## Capabilities & Policy",
    `- Category: ${dna.category}`,
    `- Ideal Customer: ${dna.icp_summary}`,
    valueProps,
    "",
    "## Policies",
    `- [RSS Feed](${baseUrl}/feed.xml)`,
    `- [Sitemap](${baseUrl}/sitemap.xml)`,
    "",
  ].join("\n");

  const wellKnownLlmsTxt = llmsTxt;
  const llmsFullTxt = [
    `# ${dna.brand_name} — Full AI Knowledge Context`,
    "",
    `> ${dna.one_liner}`,
    "",
    "## Brand Summary",
    `- Domain: ${dna.domain}`,
    `- Category: ${dna.category}`,
    `- Target Audience: ${dna.icp_summary}`,
    "",
    "## Indexed Pages",
    ...routes.map((r) => `### ${baseUrl}${r.startsWith("/") ? r : `/${r}`}\n- Canonical page for ${dna.brand_name}.`),
    "",
  ].join("\n");

  const rssItems =
    Array.isArray(planInput?.rss_items) && planInput.rss_items.length > 0
      ? planInput.rss_items
      : [
          {
            title: `${dna.brand_name} Overview & Documentation`,
            url: `${baseUrl}/`,
            description: dna.one_liner,
            published_at: todayRfc2822,
          },
        ];

  const rssXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(dna.brand_name)} Feed</title>`,
    `    <link>${escapeXml(baseUrl)}/</link>`,
    `    <description>${escapeXml(dna.one_liner)}</description>`,
    `    <lastBuildDate>${escapeXml(todayRfc2822)}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(baseUrl)}/feed.xml" rel="self" type="application/rss+xml" />`,
    ...rssItems.map((it) => {
      const link = String(it.url || "/").startsWith("http")
        ? it.url
        : `${baseUrl}${String(it.url || "/").startsWith("/") ? it.url : `/${it.url}`}`;
      return [
        "    <item>",
        `      <title>${escapeXml(it.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid>${escapeXml(link)}</guid>`,
        `      <description>${escapeXml(it.description)}</description>`,
        `      <pubDate>${escapeXml(it.published_at || todayRfc2822)}</pubDate>`,
        "    </item>",
      ].join("\n");
    }),
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");

  const uniqRoutes = ["/"];
  for (const r of routes) {
    const clean = r.startsWith("/") ? r : `/${r}`;
    if (!uniqRoutes.includes(clean)) uniqRoutes.push(clean);
  }
  const sitemapXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...uniqRoutes.map(
      (r) =>
        `  <url>\n    <loc>${escapeXml(baseUrl)}${escapeXml(r)}</loc>\n    <lastmod>${escapeXml(todayIso)}</lastmod>\n  </url>`
    ),
    "</urlset>",
    "",
  ].join("\n");

  const jsonldGraph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${baseUrl}/#organization`,
        name: dna.brand_name,
        url: `${baseUrl}/`,
        description: dna.one_liner,
      },
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        url: `${baseUrl}/`,
        name: dna.brand_name,
        publisher: { "@id": `${baseUrl}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: `${baseUrl}/resources?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "WebPage",
        "@id": `${baseUrl}/#webpage`,
        url: `${baseUrl}/`,
        name: `${dna.brand_name} | ${dna.category}`,
        dateModified: todayIso,
        isPartOf: { "@id": `${baseUrl}/#website` },
      },
    ],
  };

  const audit = planInput?.audit || null;
  const failed = (id) => (!audit ? true : Boolean(audit.checks?.find((c) => c.id === id && !c.passed)));

  const p1 = [];
  const p2 = [];
  const p3 = [];
  if (failed("ai-bot-access")) {
    p1.push({ id: "fix-ai-bot-access", priority: "P1", check_id: "ai-bot-access", points: 12, title: "Allow AI crawlers in robots.txt", summary: "Emit Allow: / rules.", target_files: [`${prefix}robots.txt`] });
  }
  if (failed("ai-meta-tags")) {
    p1.push({ id: "fix-ai-meta-tags", priority: "P1", check_id: "ai-meta-tags", points: 6, title: "Remove nosnippet/noai/noimageai directives", summary: "Remove restrictive AI meta directives.", target_files: [`${fw.label} head`] });
  }
  if (failed("indexability")) {
    p1.push({ id: "fix-indexability", priority: "P1", check_id: "indexability", points: 10, title: "Remove noindex directives", summary: "Set robots index=true, follow=true.", target_files: [`${fw.label} head`] });
  }
  if (failed("schema") || failed("schema-types")) {
    p2.push({ id: "fix-schema", priority: "P2", check_id: "schema", points: 16, title: "Inject JSON-LD Organization & WebSite schema", summary: "Add structured data.", target_files: [`${fw.label} head`] });
  }
  if (failed("title")) {
    p2.push({ id: "fix-title", priority: "P2", check_id: "title", points: 10, title: "Standardize <title> tags (>=10 chars)", summary: "Set descriptive titles.", target_files: [`${fw.label} head`] });
  }
  if (failed("meta-description")) {
    p2.push({ id: "fix-meta-description", priority: "P2", check_id: "meta-description", points: 10, title: "Add meta descriptions (>=50 chars)", summary: "Provide answer-first summary.", target_files: [`${fw.label} head`] });
  }
  if (failed("text-depth")) {
    p2.push({ id: "fix-text-depth", priority: "P2", check_id: "text-depth", points: 12, title: "Ensure >=250 body words via SSR/SSG", summary: "Expand prose.", target_files: [`${fw.label} pages`] });
  }
  if (failed("llms-txt")) {
    p2.push({ id: "fix-llms-txt", priority: "P2", check_id: "llms-txt", points: 10, title: "Publish /llms.txt, /.well-known/llms.txt, /llms-full.txt", summary: "Dual-path machine index.", target_files: [`${prefix}llms.txt`, `${prefix}.well-known/llms.txt`, `${prefix}llms-full.txt`] });
  }
  if (failed("heading-hierarchy") || failed("h1")) {
    p3.push({ id: "fix-headings", priority: "P3", check_id: "heading-hierarchy", points: 14, title: "Single H1 and clean H1->H2->H3 hierarchy", summary: "Fix heading skips.", target_files: [`${fw.label} layout`] });
  }
  if (failed("internal-links")) {
    p3.push({ id: "fix-internal-links", priority: "P3", check_id: "internal-links", points: 10, title: "Add >=5 internal links per page", summary: "Strengthen internal navigation.", target_files: [`${fw.label} layout`] });
  }
  if (failed("canonical")) {
    p3.push({ id: "fix-canonical", priority: "P3", check_id: "canonical", points: 8, title: "Add absolute canonical URLs", summary: "Set <link rel='canonical'>.", target_files: [`${fw.label} head`] });
  }
  if (failed("og")) {
    p3.push({ id: "fix-og", priority: "P3", check_id: "og", points: 8, title: "Add Open Graph metadata", summary: "Populate og:title & og:description.", target_files: [`${fw.label} head`] });
  }
  if (failed("image-alt")) {
    p3.push({ id: "fix-image-alt", priority: "P3", check_id: "image-alt", points: 8, title: "Ensure >=80% image alt text coverage", summary: "Add descriptive alt attributes.", target_files: [`${fw.label} templates`] });
  }
  if (failed("rss-feed")) {
    p3.push({ id: "fix-rss-feed", priority: "P3", check_id: "rss-feed", points: 8, title: "Publish RSS 2.0 feed", summary: "Serve /feed.xml.", target_files: [`${prefix}feed.xml`] });
  }
  p3.push({ id: "fix-sitemap-lastmod", priority: "P3", check_id: "sitemap", points: 0, title: "Emit sitemap.xml with ISO-8601 <lastmod>", summary: "Freshness timestamps.", target_files: [`${prefix}sitemap.xml`] });

  const p4 = [
    { id: "geo-answer-first", priority: "P4", check_id: "geo-answer-first", points: 0, title: "Lead sections with 40-60w Answer-First blocks", summary: "Avoid leading pronouns.", target_files: ["content/resources/*"] },
    { id: "geo-evidence-stats", priority: "P4", check_id: "geo-evidence", points: 0, title: "Add statistics, citations, and FAQPage schema", summary: "Boost quotability.", target_files: ["content/resources/*"] },
  ];

  const phases = [
    { priority: "P1", label: "P1 — Crawl & Indexability Blockers", tasks: p1 },
    { priority: "P2", label: "P2 — High-Impact Structure & Machine Manifests", tasks: p2 },
    { priority: "P3", label: "P3 — Content Quality, Metadata & Freshness Signals", tasks: p3 },
    { priority: "P4", label: "P4 — GEO Quotability & Evidence Optimization", tasks: p4 },
  ];

  const files = [
    makePrFile(`${prefix}robots.txt`, robotsTxt),
    makePrFile(`${prefix}llms.txt`, llmsTxt),
    makePrFile(`${prefix}.well-known/llms.txt`, wellKnownLlmsTxt),
    makePrFile(`${prefix}llms-full.txt`, llmsFullTxt),
    makePrFile(`${prefix}sitemap.xml`, sitemapXml),
  ];
  if (fw.id !== "next_js_app_router") {
    files.push(makePrFile(`${prefix}feed.xml`, rssXml));
  }
  files.push(...generateFrameworkRemediationCode(fw.id, dna, baseUrl, jsonldGraph, todayIso, includeOptOut));

  const checklist_items = [
    "robots.txt allows SearchDiscovery & 9 AI bots (unless opted out)",
    "No noindex, nosnippet, noai, or noimageai directives",
    "/llms.txt and /.well-known/llms.txt published (>100 chars, H1, links)",
    "/llms-full.txt published",
    "RSS/Atom feed published and linked",
    "sitemap.xml published with <lastmod>",
    `${fw.label} head metadata & JSON-LD staged`,
  ];

  const slugDomain = dna.domain.toLowerCase().replace(/[^a-z0-9]/g, "-");
  const fileSummary = files.map((f) => `- \`${f.path}\` (${f.bytes} bytes)`).join("\n");

  const pr_draft = {
    domain: dna.domain,
    framework: fw.id,
    dispatch_mode: "code_pr_draft",
    risk_tier: "tier2_gated_external",
    base_branch: planInput?.base_branch || "main",
    head_branch: `marqit/aeo-${slugDomain}-${todayIso}`,
    pr_title: `feat(aeo): ${fw.label} P1-P4 remediation kit for ${dna.domain}`,
    pr_body: `## Marqit AEO/GEO Remediation Pull Request (${fw.label})\n\n${fileSummary}\n`,
    files,
    preview_markdown: `### CodePrDraft Preview — ${dna.domain} (${fw.label})\n\n${fileSummary}`,
    notes: [
      "Staged strictly as CodePrDraft; zero shell execution or direct local disk writes.",
      "Compatible with executeGitHubFixPr.",
    ],
  };

  return {
    domain: dna.domain,
    framework: fw.id,
    target_score: 80,
    phases,
    pr_draft,
    llms_txt: llmsTxt,
    well_known_llms_txt: wellKnownLlmsTxt,
    llms_full_txt: llmsFullTxt,
    robots_txt: robotsTxt,
    rss_xml: rssXml,
    sitemap_xml: sitemapXml,
    jsonld_graph: jsonldGraph,
    checklist_items,
  };
}

// =========================================================================
// F8: build-resource-pages (/resources/* manifest parser & CodePrDraft bundle)
// =========================================================================

export function isSafeResourceSlug(slug) {
  const s = String(slug || "");
  return !s.includes("..") && !s.includes("/") && !s.includes("\\") && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
}

function unquoteYaml(raw) {
  const t = String(raw || "").trim();
  if (t.length >= 2 && ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'")))) {
    return t.slice(1, -1).trim();
  }
  return t;
}

function parseYamlList(raw) {
  const t = String(raw || "").trim();
  if (t.startsWith("[") && t.endsWith("]")) {
    return t
      .slice(1, -1)
      .split(",")
      .map(unquoteYaml)
      .filter(Boolean);
  }
  return t ? [unquoteYaml(t)] : [];
}

export function parseResourceManifestMarkdown(rawMarkdown) {
  const normalized = String(rawMarkdown || "").replace(/\r\n/g, "\n").trimStart();
  if (!normalized.startsWith("---\n")) {
    throw new Error("resource manifest missing opening '---' YAML frontmatter delimiter");
  }
  const closeIdx = normalized.indexOf("\n---", 4);
  if (closeIdx === -1) {
    throw new Error("resource manifest missing closing '---' YAML frontmatter delimiter");
  }
  const fmBlock = normalized.slice(4, closeIdx);
  let body = normalized.slice(closeIdx + 4).replace(/^\n+/, "");

  const scalars = {};
  const lists = {};
  let currentListKey = null;

  for (const rawLine of fmBlock.split("\n")) {
    const line = rawLine.trimEnd();
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    if (line.trimStart().startsWith("- ")) {
      if (currentListKey) {
        const v = unquoteYaml(line.trimStart().slice(2));
        if (v) lists[currentListKey].push(v);
      }
      continue;
    }
    const colon = line.indexOf(":");
    if (colon !== -1) {
      const key = line.slice(0, colon).trim().toLowerCase();
      const val = line.slice(colon + 1).trim();
      if (!val) {
        currentListKey = key;
        if (!lists[key]) lists[key] = [];
      } else if (val.startsWith("[") && val.endsWith("]")) {
        currentListKey = null;
        lists[key] = parseYamlList(val);
      } else {
        currentListKey = null;
        scalars[key] = unquoteYaml(val);
      }
    }
  }

  const missing = [];
  const getScalar = (keys, reqName) => {
    for (const k of keys) {
      if (scalars[k]?.trim()) return scalars[k].trim();
    }
    if (reqName) missing.push(reqName);
    return "";
  };
  const getList = (keys, reqName) => {
    for (const k of keys) {
      if (lists[k] && lists[k].length > 0) return lists[k];
      if (scalars[k]?.trim()) {
        const parsed = parseYamlList(scalars[k]);
        if (parsed.length > 0) return parsed;
      }
    }
    if (reqName) missing.push(reqName);
    return [];
  };

  const resolveSubsection = (raw) => {
    const norm = String(raw || "").trim().toLowerCase();
    if (norm === "learn") return "learn";
    if (norm === "guide" || norm === "guides") return "guides";
    if (norm === "blog" || norm === "news" || norm === "articles") return "blog";
    if (norm === "comparison" || norm === "comparisons") return "comparisons";
    return null;
  };

  const title = getScalar(["title"], "title");
  const title_tag = getScalar(["title_tag"], "title_tag");
  const description = getScalar(["meta_description", "description"], "meta_description");
  const slug = getScalar(["slug"], "slug");
  const url = getScalar(["url"], "url");
  const primary_keyword = getScalar(["primary_keyword"], "primary_keyword");
  const keywords = getList(["secondary_keywords", "keywords"], "secondary_keywords");
  const target_geo_prompts = getList(["target_geo_prompts"], "target_geo_prompts");
  const page_type = getScalar(["page_type"], "page_type");
  const section = getScalar(["section"], "section");
  const date = getScalar(["date", "published_at"], "date");
  const author = getScalar(["author"], "author");
  const subRaw = getScalar(["subsection"], section.toLowerCase() === "resources" ? "subsection" : null);

  if (missing.length > 0) {
    throw new Error(`missing required frontmatter field(s): ${missing.join(", ")}`);
  }
  if (!isSafeResourceSlug(slug)) {
    throw new Error(`unsafe or invalid resource slug '${slug}'`);
  }
  if (!["comparison", "guide", "use-case", "learn", "trust"].includes(page_type.toLowerCase())) {
    throw new Error(`invalid page_type '${page_type}'`);
  }
  if (!["resources", "product", "use-cases"].includes(section.toLowerCase())) {
    throw new Error(`invalid section '${section}'`);
  }
  const subSlug = subRaw ? resolveSubsection(subRaw) : "guides";
  if (!subSlug) {
    throw new Error(`invalid subsection '${subRaw}'`);
  }

  const embedded_jsonld = [];
  const jsonLdRe = /<script\b(?:[^>"']|"[^"]*"|'[^']*')*type\s*=\s*["']application\/ld\+json["'](?:[^>"']|"[^"]*"|'[^']*')*>([\s\S]*?)<\/script\s*>/gi;
  body = body.replace(jsonLdRe, (_, rawJson) => {
    try {
      embedded_jsonld.push(JSON.parse(rawJson.trim()));
    } catch (err) {
      throw new Error(`invalid embedded JSON-LD block in markdown: ${err.message}`);
    }
    return "";
  }).trim();

  return {
    slug,
    title,
    title_tag,
    description,
    url,
    subsection: subSlug,
    section: section.toLowerCase(),
    page_type: page_type.toLowerCase(),
    primary_keyword,
    published_at: date,
    updated_at: getScalar(["modified_date", "updated_at"], null) || null,
    author,
    keywords,
    target_geo_prompts,
    supports: getList(["supports"], null),
    priority: getScalar(["priority"], null) || null,
    body_markdown: body,
    embedded_jsonld,
  };
}

function isBlockedIpv4(a, b, c, d) {
  if (
    a === 0 || // 0.0.0.0/8 ("this network" / unspecified)
    a === 10 || // 10.0.0.0/8 RFC1918
    (a === 100 && b >= 64 && b <= 127) || // 100.64.0.0/10 CGNAT
    a === 127 || // 127.0.0.0/8 loopback
    (a === 169 && b === 254) || // 169.254.0.0/16 link-local / IMDS
    (a === 172 && b >= 16 && b <= 31) || // 172.16.0.0/12 RFC1918
    (a === 192 && b === 0 && c === 0) || // 192.0.0.0/24 IETF protocol assignments
    (a === 192 && b === 0 && c === 2) || // 192.0.2.0/24 TEST-NET-1
    (a === 192 && b === 168) || // 192.168.0.0/16 RFC1918
    (a === 198 && (b === 18 || b === 19)) || // 198.18.0.0/15 benchmarking
    (a === 198 && b === 51 && c === 100) || // 198.51.100.0/24 TEST-NET-2
    (a === 203 && b === 0 && c === 113) || // 203.0.113.0/24 TEST-NET-3
    a >= 224 // 224.0.0.0/4 multicast + 240.0.0.0/4 reserved + 255.255.255.255 broadcast
  ) {
    return true;
  }
  return d < 0 || d > 255;
}

function parseIpv4Quad(host) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return null;
  const octs = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
  if (octs.some((o) => !Number.isInteger(o) || o < 0 || o > 255)) return null;
  return octs;
}

function parseIpv6Segments(raw) {
  const inner = raw.replace(/^\[|\]$/g, "");
  const dblIdx = inner.indexOf("::");
  if (dblIdx !== -1 && inner.indexOf("::", dblIdx + 2) !== -1) return null;
  const splitSides = dblIdx === -1 ? [inner] : [inner.slice(0, dblIdx), inner.slice(dblIdx + 2)];
  const expandSide = (side) => {
    if (!side) return [];
    const parts = side.split(":");
    const out = [];
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p.includes(".")) {
        if (i !== parts.length - 1) return null;
        const v4 = parseIpv4Quad(p);
        if (!v4) return null;
        out.push((v4[0] << 8) | v4[1], (v4[2] << 8) | v4[3]);
      } else {
        if (!/^[0-9a-f]{1,4}$/i.test(p)) return null;
        out.push(parseInt(p, 16));
      }
    }
    return out;
  };
  if (dblIdx === -1) {
    const segs = expandSide(splitSides[0]);
    return segs && segs.length === 8 ? segs : null;
  }
  const head = expandSide(splitSides[0]);
  const tail = expandSide(splitSides[1]);
  if (!head || !tail || head.length + tail.length > 8) return null;
  const zeros = new Array(8 - head.length - tail.length).fill(0);
  return [...head, ...zeros, ...tail];
}

function isBlockedIpv6(segs) {
  const isAllZeroPrefix5 = segs[0] === 0 && segs[1] === 0 && segs[2] === 0 && segs[3] === 0 && segs[4] === 0;
  // IPv4-mapped ::ffff:0:0/96
  if (isAllZeroPrefix5 && segs[5] === 0xffff) {
    return isBlockedIpv4(segs[6] >> 8, segs[6] & 0xff, segs[7] >> 8, segs[7] & 0xff);
  }
  // Unspecified (::) and loopback (::1)
  if (isAllZeroPrefix5 && segs[5] === 0 && segs[6] === 0 && (segs[7] === 0 || segs[7] === 1)) {
    return true;
  }
  const seg0 = segs[0];
  return (
    (seg0 & 0xff00) === 0xff00 || // ff00::/8 multicast
    (seg0 & 0xfe00) === 0xfc00 || // fc00::/7 ULA
    (seg0 & 0xffc0) === 0xfe80 || // fe80::/10 link-local
    (seg0 === 0x2001 && segs[1] === 0x0db8) // 2001:db8::/32 docs
  );
}

export function assertSafePublicDomainUrl(domain) {
  const trimmed = String(domain || "").trim();
  if (!trimmed) throw new Error("Domain cannot be empty");
  let withScheme;
  if (/^https?:\/\//i.test(trimmed)) {
    withScheme = trimmed;
  } else if (trimmed.includes("://")) {
    throw new Error(`Unsupported scheme in '${trimmed}'; only http/https allowed`);
  } else {
    withScheme = `https://${trimmed}`;
  }
  let u;
  try {
    u = new URL(withScheme);
  } catch (err) {
    throw new Error(`Invalid domain URL '${trimmed}': ${err.message}`);
  }
  if (!["http:", "https:"].includes(u.protocol)) throw new Error("Unsupported URL scheme");
  if (u.username || u.password) throw new Error("URL userinfo forbidden");
  if (u.port && u.port !== "80" && u.port !== "443") {
    throw new Error(`SSRF blocked non-standard port ${u.port}`);
  }
  const host = u.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "arpa" ||
    host.endsWith(".arpa") ||
    host === "metadata.google.internal"
  ) {
    throw new Error(`SSRF blocked host '${host}'`);
  }
  if (host.startsWith("[") && host.endsWith("]")) {
    const segs = parseIpv6Segments(host);
    if (!segs || isBlockedIpv6(segs)) {
      throw new Error(`SSRF blocked IPv6 host '${host}'`);
    }
    return u.origin;
  }
  const v4 = parseIpv4Quad(host);
  if (v4) {
    if (isBlockedIpv4(v4[0], v4[1], v4[2], v4[3])) {
      throw new Error(`SSRF blocked IPv4 host '${host}'`);
    }
    return u.origin;
  }
  if (!host.includes(".")) {
    throw new Error(`SSRF blocked non-public hostname '${host}'`);
  }
  return u.origin;
}

function slugifyAnchor(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function isAllowedInlineHref(href) {
  const trimmed = String(href || "").trim();
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) return false;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("http://") ||
    lower.startsWith("https://") ||
    lower.startsWith("mailto:") ||
    lower.startsWith("tel:")
  ) {
    return true;
  }
  if (trimmed.includes("\\")) return false;
  return (
    (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) ||
    trimmed.startsWith("./") ||
    trimmed.startsWith("../") ||
    trimmed.startsWith("#")
  );
}

function renderInlineMd(raw) {
  return escapeTemplateHtml(raw)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
      if (!isAllowedInlineHref(href)) return label;
      return `<a href="${href}" class="resource-link">${label}</a>`;
    })
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
}

function isTableSep(line) {
  const t = line.trim();
  if (!t.includes("|") || !t.includes("-")) return false;
  return t
    .replace(/^\||\|$/g, "")
    .split("|")
    .every((c) => {
      const ct = c.trim();
      return ct.length > 0 && /^[-:\s]+$/.test(ct);
    });
}

function splitTableCells(line) {
  return line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((s) => s.trim());
}

function renderMarkdownArticleBody(rawMd) {
  const cleaned = String(rawMd || "").replace(
    /<script\b(?:[^>"']|"[^"]*"|'[^']*')*type\s*=\s*["']application\/ld\+json["'](?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/script\s*>/gi,
    ""
  );
  const lines = cleaned.split(/\r?\n/);
  const out = [];
  const toc = [];
  let i = 0;
  let placedDirect = false;
  let inFaq = false;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const lang = trimmed.replace(/^`+/, "").trim();
      i += 1;
      const codeLines = [];
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(escapeTemplateHtml(lines[i]));
        i += 1;
      }
      if (i < lines.length) i += 1;
      out.push(`<pre class="code-block" data-lang="${escapeTemplateHtml(lang)}"><code>${codeLines.join("\n")}</code></pre>`);
      continue;
    }

    const hm = /^(#{1,6})\s+(.+)$/.exec(trimmed);
    if (hm) {
      const hashes = hm[1].length;
      const text = hm[2].trim();
      const level = hashes === 1 ? 2 : hashes;
      const id = slugifyAnchor(text);
      if (level === 2) inFaq = /faq|frequently asked/i.test(text);
      if (level === 2 || level === 3) toc.push({ level, id, text });
      if (inFaq && level === 3) {
        out.push(`<h3 id="${id}" class="faq-question">${renderInlineMd(text)}</h3>`);
      } else {
        out.push(`<h${level} id="${id}">${renderInlineMd(text)}</h${level}>`);
      }
      i += 1;
      continue;
    }

    if (trimmed.includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      const headers = splitTableCells(trimmed);
      const sep = splitTableCells(lines[i + 1]);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().includes("|") && lines[i].trim()) {
        rows.push(splitTableCells(lines[i]));
        i += 1;
      }
      const ths = headers
        .map((h, ci) => {
          const align = sep[ci]?.endsWith(":") && !sep[ci]?.startsWith(":") ? "right" : "left";
          return `<th style="text-align:${align};">${renderInlineMd(h)}</th>`;
        })
        .join("");
      const trs = rows
        .map((row, ri) => {
          const cls = ri % 2 === 0 ? "row-even" : "row-odd";
          const tds = row
            .map((cell, ci) => {
              const isNum = /^\$?[\d.,]+%?$/.test(cell.trim());
              const align =
                (sep[ci]?.endsWith(":") && !sep[ci]?.startsWith(":")) || isNum ? "right" : "left";
              return `<td style="text-align:${align};">${renderInlineMd(cell)}</td>`;
            })
            .join("");
          return `<tr class="${cls}">${tds}</tr>`;
        })
        .join("");
      out.push(`<div class="table-scroll"><table class="data-table"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`);
      continue;
    }

    if (trimmed.startsWith(">")) {
      const qLines = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        qLines.push(lines[i].trim().replace(/^>\s*/, ""));
        i += 1;
      }
      const joined = qLines.join(" ");
      if (!placedDirect) {
        placedDirect = true;
        out.push(`<div class="direct-answer"><p>${renderInlineMd(joined)}</p></div>`);
      } else {
        out.push(`<blockquote class="accent-quote"><p>${renderInlineMd(joined)}</p></blockquote>`);
      }
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const lis = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        lis.push(`<li>${renderInlineMd(lines[i].trim().replace(/^[-*]\s+/, ""))}</li>`);
        i += 1;
      }
      out.push(`<ul class="resource-list">${lis.join("")}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const lis = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        lis.push(`<li>${renderInlineMd(lines[i].trim().replace(/^\d+\.\s+/, ""))}</li>`);
        i += 1;
      }
      out.push(`<ol class="resource-list">${lis.join("")}</ol>`);
      continue;
    }

    const pLines = [];
    while (i < lines.length) {
      const pt = lines[i].trim();
      if (
        !pt ||
        pt.startsWith("#") ||
        pt.startsWith("```") ||
        pt.startsWith(">") ||
        /^[-*]\s+/.test(pt) ||
        /^\d+\.\s+/.test(pt) ||
        (pt.includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1]))
      ) {
        break;
      }
      pLines.push(pt);
      i += 1;
    }
    const para = pLines.join(" ");
    if (!placedDirect) {
      placedDirect = true;
      out.push(`<div class="direct-answer"><p>${renderInlineMd(para)}</p></div>`);
    } else if (inFaq) {
      out.push(`<p class="faq-answer">${renderInlineMd(para)}</p>`);
    } else {
      out.push(`<p>${renderInlineMd(para)}</p>`);
    }
  }

  return { html: out.join("\n"), toc };
}

function rankRelatedArticles(target, all) {
  const targetKw = new Set(
    [...(target.keywords || []), target.primary_keyword || ""]
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean)
  );

  return all
    .filter(
      (cand) =>
        !(cand.slug === target.slug && cand.subsection === target.subsection) &&
        String(cand.section || "resources").toLowerCase() ===
          String(target.section || "resources").toLowerCase()
    )
    .map((cand) => {
      let score = 0;
      const candUrl = `/resources/${cand.subsection}/${cand.slug}`;
      const targetUrl = `/resources/${target.subsection}/${target.slug}`;
      const supportsMatch =
        (target.supports || []).some((s) => s === cand.slug || s === cand.url || s === candUrl) ||
        (cand.supports || []).some((s) => s === target.slug || s === target.url || s === targetUrl);
      if (supportsMatch) score += 100;

      const candKw = new Set(
        [...(cand.keywords || []), cand.primary_keyword || ""]
          .map((k) => k.trim().toLowerCase())
          .filter(Boolean)
      );
      for (const kw of targetKw) if (candKw.has(kw)) score += 20;
      if (cand.subsection === target.subsection) score += 10;
      return { score, cand };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        cmpAsc(String(b.cand.published_at), String(a.cand.published_at)) ||
        cmpAsc(a.cand.slug, b.cand.slug)
    )
    .slice(0, 3)
    .map((x) => x.cand);
}

function renderCardHtml(a) {
  const sub = RESOURCE_SUBSECTIONS.find((s) => s.slug === a.subsection);
  const href = `/resources/${a.subsection}/${a.slug}`;
  return `<article class="resource-card"><span class="resource-badge">${escapeTemplateHtml(sub?.title || a.subsection)}</span><h3 class="resource-card-title"><a href="${href}">${escapeTemplateHtml(a.title)}</a></h3><p class="resource-card-excerpt">${escapeTemplateHtml(a.description)}</p><time datetime="${escapeTemplateHtml(a.published_at)}">${escapeTemplateHtml(a.published_at)}</time></article>`;
}

const SAFE_HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

function validatedHexToken(raw, fallback) {
  const t = typeof raw === "string" ? raw.trim() : "";
  return SAFE_HEX_RE.test(t) ? t : fallback;
}

function normalizeSubsectionLenient(raw) {
  const norm = String(raw || "").trim().toLowerCase();
  if (norm === "learn") return "learn";
  if (norm === "guide" || norm === "guides") return "guides";
  if (norm === "blog" || norm === "news" || norm === "articles") return "blog";
  if (norm === "comparison" || norm === "comparisons") return "comparisons";
  return "";
}

function generateFrameworkResourceFiles(fwId, dna, baseUrl, rendered_pages, manifestItems, css) {
  const manifestJson = safeJsonForScript(JSON.stringify(manifestItems, null, 2));
  const siteConfigJson = safeJsonForScript(
    JSON.stringify({
      brand_name: dna.brand_name,
      one_liner: dna.one_liner,
      base_url: baseUrl,
    })
  );
  const subsectionsJson = safeJsonForScript(JSON.stringify(RESOURCE_SUBSECTIONS));

  const brandT = escapeTemplateHtml(dna.brand_name);
  const oneLinerT = escapeTemplateHtml(dna.one_liner);
  const brandQ = safeJsonStr(dna.brand_name);
  const hubTitle = `Resources | ${dna.brand_name}`;
  const hubTitleQ = safeJsonStr(hubTitle);
  const hubDesc = `Guides, learning resources, comparisons, and product insights from ${dna.brand_name}.`;
  const hubDescQ = safeJsonStr(hubDesc);
  const hubDescT = escapeTemplateHtml(hubDesc);
  const hubJsonLdSafe = safeJsonValue({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: hubTitle,
    description: hubDesc,
    url: `${baseUrl}/resources`,
    publisher: { "@type": "Organization", name: dna.brand_name },
  });

  switch (fwId) {
    case "next_js_app_router":
      return [
        makePrFile("app/resources/resources.css", css),
        makePrFile(
          "app/resources/_lib/content.ts",
          `export interface TocEntry { level: number; id: string; text: string; }\nexport interface ResourceItem {\n  slug: string; title: string; title_tag: string; description: string; canonical: string;\n  subsection: "learn" | "guides" | "blog" | "comparisons"; subsection_title: string;\n  published_at: string; updated_at: string; author: string; keywords: string[]; supports: string[];\n  body_html: string; toc: TocEntry[]; related_slugs: string[]; jsonld_blocks: Record<string, unknown>[];\n}\nexport const RESOURCES_SITE = ${siteConfigJson};\nexport const RESOURCE_SUBSECTIONS = ${subsectionsJson} as const;\nexport const RESOURCES_MANIFEST: ResourceItem[] = ${manifestJson};\nexport function safeJsonLd(data: unknown): string {\n  return JSON.stringify(data).replace(/</g, "\\\\u003c").replace(/>/g, "\\\\u003e").replace(/&/g, "\\\\u0026").replace(/\\u2028/g, "\\\\u2028").replace(/\\u2029/g, "\\\\u2029");\n}\nexport function getRelatedResources(item: ResourceItem): ResourceItem[] {\n  const bySlug = new Map(RESOURCES_MANIFEST.map((r) => [r.slug, r]));\n  return item.related_slugs.map((s) => bySlug.get(s)).filter((r): r is ResourceItem => Boolean(r)).slice(0, 3);\n}\n`
        ),
        makePrFile(
          "app/resources/page.tsx",
          `import type { Metadata } from "next";\nimport Link from "next/link";\nimport "./resources.css";\nimport { RESOURCES_MANIFEST, RESOURCES_SITE, RESOURCE_SUBSECTIONS, safeJsonLd } from "./_lib/content";\n\nexport const metadata: Metadata = {\n  title: ${hubTitleQ},\n  description: ${hubDescQ},\n  alternates: { canonical: \`\${RESOURCES_SITE.base_url}/resources\` },\n  openGraph: { title: ${hubTitleQ}, description: ${hubDescQ}, url: \`\${RESOURCES_SITE.base_url}/resources\`, type: "website" },\n};\n\nexport default function ResourcesHubPage() {\n  const hubDescription = \`Guides, learning resources, comparisons, and product insights from \${RESOURCES_SITE.brand_name}.\`;\n  const collectionJsonLd = { "@context": "https://schema.org", "@type": "CollectionPage", name: ${hubTitleQ}, description: hubDescription, url: \`\${RESOURCES_SITE.base_url}/resources\`, publisher: { "@type": "Organization", name: RESOURCES_SITE.brand_name } };\n  return (\n    <main className="resources-shell">\n      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(collectionJsonLd) }} />\n      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> <span>/</span> <span>Resources</span></nav>\n      <h1>{RESOURCES_SITE.brand_name} Resource Center</h1>\n      <p>{hubDescription}</p>\n      <nav className="section-tabs" aria-label="Resource Sections">\n        {RESOURCE_SUBSECTIONS.map((s) => <Link key={s.slug} className="section-tab" href={\`/resources/\${s.slug}\`}>{s.title}</Link>)\n      }</nav>\n      <section className="resource-grid">\n        {RESOURCES_MANIFEST.map((item) => (\n          <article key={\`\${item.subsection}-\${item.slug}\`} className="resource-card">\n            <span className="resource-badge">{item.subsection_title}</span>\n            <h3 className="resource-card-title"><Link href={\`/resources/\${item.subsection}/\${item.slug}\`}>{item.title}</Link></h3>\n            <p className="resource-card-excerpt">{item.description}</p>\n            <time dateTime={item.published_at}>{item.published_at}</time>\n          </article>\n        ))}\n      </section>\n    </main>\n  );\n}\n`
        ),
        makePrFile(
          "app/resources/[subsection]/page.tsx",
          `import type { Metadata } from "next";\nimport Link from "next/link";\nimport { notFound } from "next/navigation";\nimport "../resources.css";\nimport { RESOURCES_MANIFEST, RESOURCES_SITE, RESOURCE_SUBSECTIONS, safeJsonLd } from "../_lib/content";\n\nexport async function generateStaticParams() { return RESOURCE_SUBSECTIONS.map((s) => ({ subsection: s.slug })); }\nexport async function generateMetadata({ params }: { params: Promise<{ subsection: string }> }): Promise<Metadata> {\n  const { subsection } = await params;\n  const sub = RESOURCE_SUBSECTIONS.find((s) => s.slug === subsection);\n  if (!sub) return {};\n  const canonical = \`\${RESOURCES_SITE.base_url}/resources/\${sub.slug}\`;\n  const title = \`\${sub.title} | \${RESOURCES_SITE.brand_name} Resources\`;\n  return { title, description: sub.description, alternates: { canonical }, openGraph: { title, description: sub.description, url: canonical, type: "website" } };\n}\nexport default async function SubsectionListingPage({ params }: { params: Promise<{ subsection: string }> }) {\n  const { subsection } = await params;\n  const sub = RESOURCE_SUBSECTIONS.find((s) => s.slug === subsection);\n  if (!sub) notFound();\n  const items = RESOURCES_MANIFEST.filter((i) => i.subsection === sub.slug);\n  const collectionJsonLd = { "@context": "https://schema.org", "@type": "CollectionPage", name: \`\${sub.title} | \${RESOURCES_SITE.brand_name} Resources\`, description: sub.description, url: \`\${RESOURCES_SITE.base_url}/resources/\${sub.slug}\` };\n  return (\n    <main className="resources-shell">\n      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(collectionJsonLd) }} />\n      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> <span>/</span> <Link href="/resources">Resources</Link> <span>/</span> <span>{sub.title}</span></nav>\n      <h1>{sub.title}</h1>\n      <p>{sub.description}</p>\n      <p><Link href="/resources">Back to Resources</Link></p>\n      <section className="resource-grid">\n        {items.map((item) => (\n          <article key={item.slug} className="resource-card">\n            <span className="resource-badge">{sub.title}</span>\n            <h3 className="resource-card-title"><Link href={\`/resources/\${item.subsection}/\${item.slug}\`}>{item.title}</Link></h3>\n            <p className="resource-card-excerpt">{item.description}</p>\n            <time dateTime={item.published_at}>{item.published_at}</time>\n          </article>\n        ))}\n      </section>\n    </main>\n  );\n}\n`
        ),
        makePrFile(
          "app/resources/[subsection]/[slug]/page.tsx",
          `import type { Metadata } from "next";\nimport Link from "next/link";\nimport { notFound } from "next/navigation";\nimport "../../resources.css";\nimport { RESOURCES_MANIFEST, RESOURCES_SITE, getRelatedResources, safeJsonLd } from "../../_lib/content";\n\nexport async function generateStaticParams() { return RESOURCES_MANIFEST.map((i) => ({ subsection: i.subsection, slug: i.slug })); }\nexport async function generateMetadata({ params }: { params: Promise<{ subsection: string; slug: string }> }): Promise<Metadata> {\n  const { subsection, slug } = await params;\n  const item = RESOURCES_MANIFEST.find((i) => i.subsection === subsection && i.slug === slug);\n  if (!item) return {};\n  const title = item.title_tag || \`\${item.title} | \${RESOURCES_SITE.brand_name}\`;\n  return {\n    title, description: item.description,\n    alternates: { canonical: item.canonical },\n    openGraph: { title, description: item.description, url: item.canonical, type: "article", publishedTime: item.published_at, modifiedTime: item.updated_at },\n    other: { "article:published_time": item.published_at, "article:modified_time": item.updated_at, "article:author": item.author },\n  };\n}\nexport default async function ResourceArticlePage({ params }: { params: Promise<{ subsection: string; slug: string }> }) {\n  const { subsection, slug } = await params;\n  const item = RESOURCES_MANIFEST.find((i) => i.subsection === subsection && i.slug === slug);\n  if (!item) notFound();\n  const related = getRelatedResources(item);\n  const showToc = (item.subsection === "guides" || item.subsection === "learn") && item.toc.length > 0;\n  return (\n    <main className="resources-shell">\n      {item.jsonld_blocks.map((block, idx) => (\n        <script key={idx} type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(block) }} />\n      ))}\n      <nav className="breadcrumbs" aria-label="Breadcrumb">\n        <Link href="/">Home</Link> <span>/</span> <Link href="/resources">Resources</Link> <span>/</span> <Link href={\`/resources/\${item.subsection}\`}>{item.subsection_title}</Link> <span>/</span> <span>{item.title}</span>\n      </nav>\n      <div className="article-layout">\n        <article className="article-prose">\n          <header>\n            <span className="resource-badge">{item.subsection_title}</span>\n            <h1>{item.title}</h1>\n            <div className="article-meta">By {item.author} · Published {item.published_at} · Updated {item.updated_at}</div>\n          </header>\n          <div className="article-body" dangerouslySetInnerHTML={{ __html: item.body_html }} />\n          <section className="resource-cta">\n            <h2>Explore {RESOURCES_SITE.brand_name}</h2>\n            <p>{RESOURCES_SITE.one_liner}</p>\n            <Link href="/">Get started with {RESOURCES_SITE.brand_name}</Link>\n          </section>\n        </article>\n        {showToc && (\n          <aside className="toc-sidebar" aria-label="Table of Contents">\n            <h2>On this page</h2>\n            <ul>{item.toc.map((t) => <li key={t.id} className={\`toc-l\${t.level}\`}><a href={\`#\${t.id}\`}>{t.text}</a></li>)}</ul>\n          </aside>\n        )}\n      </div>\n      {related.length > 0 && (\n        <section className="related-resources">\n          <h2>Related Resources</h2>\n          <div className="resource-grid">\n            {related.map((r) => (\n              <article key={r.slug} className="resource-card">\n                <span className="resource-badge">{r.subsection_title}</span>\n                <h3 className="resource-card-title"><Link href={\`/resources/\${r.subsection}/\${r.slug}\`}>{r.title}</Link></h3>\n                <p className="resource-card-excerpt">{r.description}</p>\n                <time dateTime={r.published_at}>{r.published_at}</time>\n              </article>\n            ))}\n          </div>\n        </section>\n      )}\n    </main>\n  );\n}\n`
        ),
      ];
    case "nuxt3":
      return [
        makePrFile("assets/css/resources.css", css),
        makePrFile(
          "composables/useResources.ts",
          `export const RESOURCES_SITE = ${siteConfigJson};\nexport const RESOURCE_SUBSECTIONS = ${subsectionsJson};\nexport const resourcesManifest = ${manifestJson};\nexport function safeJsonLd(data: unknown): string {\n  return JSON.stringify(data).replace(/</g, "\\\\u003c").replace(/>/g, "\\\\u003e").replace(/&/g, "\\\\u0026").replace(/\\u2028/g, "\\\\u2028").replace(/\\u2029/g, "\\\\u2029");\n}\nexport function getRelatedResources(item: any) {\n  const bySlug = new Map(resourcesManifest.map((r: any) => [r.slug, r]));\n  return (item.related_slugs || []).map((s: string) => bySlug.get(s)).filter(Boolean).slice(0, 3);\n}\n`
        ),
        makePrFile(
          "pages/resources/index.vue",
          `<script setup lang="ts">\nimport "~/assets/css/resources.css";\nimport { resourcesManifest, RESOURCES_SITE, RESOURCE_SUBSECTIONS, safeJsonLd } from "~/composables/useResources";\nconst hubDescription = \`Guides, learning resources, comparisons, and product insights from \${RESOURCES_SITE.brand_name}.\`;\nconst collectionJsonLd = { "@context": "https://schema.org", "@type": "CollectionPage", name: ${hubTitleQ}, description: hubDescription, url: \`\${RESOURCES_SITE.base_url}/resources\` };\nuseSeoMeta({ title: ${hubTitleQ}, description: ${hubDescQ}, ogTitle: ${hubTitleQ}, ogDescription: ${hubDescQ}, ogType: "website", ogUrl: \`\${RESOURCES_SITE.base_url}/resources\` });\nuseHead({ link: [{ rel: "canonical", href: \`\${RESOURCES_SITE.base_url}/resources\` }], script: [{ type: "application/ld+json", innerHTML: safeJsonLd(collectionJsonLd) }] });\n</script>\n<template>\n  <main class="resources-shell">\n    <nav class="breadcrumbs" aria-label="Breadcrumb"><NuxtLink to="/">Home</NuxtLink> <span>/</span> <span>Resources</span></nav>\n    <h1>{{ RESOURCES_SITE.brand_name }} Resource Center</h1>\n    <p>{{ hubDescription }}</p>\n    <nav class="section-tabs" aria-label="Resource Sections">\n      <NuxtLink v-for="s in RESOURCE_SUBSECTIONS" :key="s.slug" class="section-tab" :to="\`/resources/\${s.slug}\`">{{ s.title }}</NuxtLink>\n    </nav>\n    <section class="resource-grid">\n      <article v-for="item in resourcesManifest" :key="\`\${item.subsection}-\${item.slug}\`" class="resource-card">\n        <span class="resource-badge">{{ item.subsection_title }}</span>\n        <h3 class="resource-card-title"><NuxtLink :to="\`/resources/\${item.subsection}/\${item.slug}\`">{{ item.title }}</NuxtLink></h3>\n        <p class="resource-card-excerpt">{{ item.description }}</p>\n        <time :datetime="item.published_at">{{ item.published_at }}</time>\n      </article>\n    </section>\n  </main>\n</template>\n`
        ),
        makePrFile(
          "pages/resources/[subsection]/index.vue",
          `<script setup lang="ts">\nimport "~/assets/css/resources.css";\nimport { resourcesManifest, RESOURCES_SITE, RESOURCE_SUBSECTIONS, safeJsonLd } from "~/composables/useResources";\nconst route = useRoute();\nconst subsection = computed(() => String(route.params.subsection || ""));\nconst sub = computed(() => RESOURCE_SUBSECTIONS.find((s: any) => s.slug === subsection.value) || { slug: subsection.value, title: subsection.value, description: "" });\nconst items = computed(() => resourcesManifest.filter((i: any) => i.subsection === sub.value.slug));\nconst canonical = computed(() => \`\${RESOURCES_SITE.base_url}/resources/\${sub.value.slug}\`);\nconst pageTitle = computed(() => \`\${sub.value.title} | \${RESOURCES_SITE.brand_name} Resources\`);\nuseSeoMeta({ title: () => pageTitle.value, description: () => sub.value.description, ogTitle: () => pageTitle.value, ogDescription: () => sub.value.description, ogType: "website", ogUrl: () => canonical.value });\nuseHead(() => ({ link: [{ rel: "canonical", href: canonical.value }], script: [{ type: "application/ld+json", innerHTML: safeJsonLd({ "@context": "https://schema.org", "@type": "CollectionPage", name: pageTitle.value, description: sub.value.description, url: canonical.value }) }] }));\n</script>\n<template>\n  <main class="resources-shell">\n    <nav class="breadcrumbs" aria-label="Breadcrumb"><NuxtLink to="/">Home</NuxtLink> <span>/</span> <NuxtLink to="/resources">Resources</NuxtLink> <span>/</span> <span>{{ sub.title }}</span></nav>\n    <h1>{{ sub.title }}</h1>\n    <p>{{ sub.description }}</p>\n    <p><NuxtLink to="/resources">Back to Resources</NuxtLink></p>\n    <section class="resource-grid">\n      <article v-for="item in items" :key="item.slug" class="resource-card">\n        <span class="resource-badge">{{ item.subsection_title }}</span>\n        <h3 class="resource-card-title"><NuxtLink :to="\`/resources/\${item.subsection}/\${item.slug}\`">{{ item.title }}</NuxtLink></h3>\n        <p class="resource-card-excerpt">{{ item.description }}</p>\n        <time :datetime="item.published_at">{{ item.published_at }}</time>\n      </article>\n    </section>\n  </main>\n</template>\n`
        ),
        makePrFile(
          "pages/resources/[subsection]/[slug].vue",
          `<script setup lang="ts">\nimport "~/assets/css/resources.css";\nimport { resourcesManifest, RESOURCES_SITE, getRelatedResources, safeJsonLd } from "~/composables/useResources";\nconst route = useRoute();\nconst item = computed(() => resourcesManifest.find((i: any) => i.subsection === route.params.subsection && i.slug === route.params.slug));\nconst related = computed(() => (item.value ? getRelatedResources(item.value) : []));\nconst showToc = computed(() => Boolean(item.value && (item.value.subsection === "guides" || item.value.subsection === "learn") && item.value.toc.length > 0));\nuseSeoMeta({\n  title: () => item.value?.title_tag || item.value?.title || "Resource",\n  description: () => item.value?.description || "",\n  ogTitle: () => item.value?.title_tag || item.value?.title || "",\n  ogDescription: () => item.value?.description || "",\n  ogType: "article",\n  ogUrl: () => item.value?.canonical || "",\n  articlePublishedTime: () => item.value?.published_at || "",\n  articleModifiedTime: () => item.value?.updated_at || "",\n});\nuseHead(() => ({\n  link: item.value ? [{ rel: "canonical", href: item.value.canonical }] : [],\n  script: (item.value?.jsonld_blocks || []).map((b: any) => ({ type: "application/ld+json", innerHTML: safeJsonLd(b) })),\n}));\n</script>\n<template>\n  <main v-if="item" class="resources-shell">\n    <nav class="breadcrumbs" aria-label="Breadcrumb">\n      <NuxtLink to="/">Home</NuxtLink> <span>/</span> <NuxtLink to="/resources">Resources</NuxtLink> <span>/</span> <NuxtLink :to="\`/resources/\${item.subsection}\`">{{ item.subsection_title }}</NuxtLink> <span>/</span> <span>{{ item.title }}</span>\n    </nav>\n    <div class="article-layout">\n      <article class="article-prose">\n        <header>\n          <span class="resource-badge">{{ item.subsection_title }}</span>\n          <h1>{{ item.title }}</h1>\n          <div class="article-meta">By {{ item.author }} · Published {{ item.published_at }} · Updated {{ item.updated_at }}</div>\n        </header>\n        <div class="article-body" v-html="item.body_html" />\n        <section class="resource-cta">\n          <h2>Explore {{ RESOURCES_SITE.brand_name }}</h2>\n          <p>{{ RESOURCES_SITE.one_liner }}</p>\n          <NuxtLink to="/">Get started with {{ RESOURCES_SITE.brand_name }}</NuxtLink>\n        </section>\n      </article>\n      <aside v-if="showToc" class="toc-sidebar" aria-label="Table of Contents">\n        <h2>On this page</h2>\n        <ul><li v-for="t in item.toc" :key="t.id" :class="\`toc-l\${t.level}\`"><a :href="\`#\${t.id}\`">{{ t.text }}</a></li></ul>\n      </aside>\n    </div>\n    <section v-if="related.length" class="related-resources">\n      <h2>Related Resources</h2>\n      <div class="resource-grid">\n        <article v-for="r in related" :key="r.slug" class="resource-card">\n          <span class="resource-badge">{{ r.subsection_title }}</span>\n          <h3 class="resource-card-title"><NuxtLink :to="\`/resources/\${r.subsection}/\${r.slug}\`">{{ r.title }}</NuxtLink></h3>\n          <p class="resource-card-excerpt">{{ r.description }}</p>\n          <time :datetime="r.published_at">{{ r.published_at }}</time>\n        </article>\n      </div>\n    </section>\n  </main>\n</template>\n`
        ),
      ];
    case "svelte_kit":
      return [
        makePrFile("src/lib/resources/resources.css", css),
        makePrFile(
          "src/lib/resources/content.ts",
          `export const RESOURCES_SITE = ${siteConfigJson};\nexport const RESOURCE_SUBSECTIONS = ${subsectionsJson};\nexport const resourcesManifest = ${manifestJson};\nexport function safeJsonLd(data: unknown): string {\n  return JSON.stringify(data).replace(/</g, "\\\\u003c").replace(/>/g, "\\\\u003e").replace(/&/g, "\\\\u0026").replace(/\\u2028/g, "\\\\u2028").replace(/\\u2029/g, "\\\\u2029");\n}\nexport function safeJsonLdScript(data: unknown): string {\n  return \`<script type="application/ld+json">\${safeJsonLd(data)}<\\/script>\`;\n}\nexport function getRelatedResources(item: any) {\n  const bySlug = new Map(resourcesManifest.map((r: any) => [r.slug, r]));\n  return (item.related_slugs || []).map((s: string) => bySlug.get(s)).filter(Boolean).slice(0, 3);\n}\n`
        ),
        makePrFile(
          "src/routes/resources/+page.svelte",
          `<script lang="ts">\n  import "$lib/resources/resources.css";\n  import { resourcesManifest, RESOURCES_SITE, RESOURCE_SUBSECTIONS, safeJsonLdScript } from "$lib/resources/content";\n  const hubTitle = \`Resources | \${RESOURCES_SITE.brand_name}\`;\n  const hubDescription = \`Guides, learning resources, comparisons, and product insights from \${RESOURCES_SITE.brand_name}.\`;\n  const hubJsonLd = { "@context": "https://schema.org", "@type": "CollectionPage", name: hubTitle, description: hubDescription, url: \`\${RESOURCES_SITE.base_url}/resources\` };\n</script>\n<svelte:head>\n  <title>{hubTitle}</title>\n  <meta name="description" content={hubDescription} />\n  <link rel="canonical" href={\`\${RESOURCES_SITE.base_url}/resources\`} />\n  <meta property="og:title" content={hubTitle} />\n  <meta property="og:description" content={hubDescription} />\n  <meta property="og:type" content="website" />\n  <meta property="og:url" content={\`\${RESOURCES_SITE.base_url}/resources\`} />\n  {@html safeJsonLdScript(hubJsonLd)}\n</svelte:head>\n<main class="resources-shell">\n  <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span>/</span> <span>Resources</span></nav>\n  <h1>{RESOURCES_SITE.brand_name} Resource Center</h1>\n  <p>{hubDescription}</p>\n  <nav class="section-tabs" aria-label="Resource Sections">{#each RESOURCE_SUBSECTIONS as s}<a class="section-tab" href={\`/resources/\${s.slug}\`}>{s.title}</a>{/each}</nav>\n  <section class="resource-grid">\n    {#each resourcesManifest as item}\n      <article class="resource-card">\n        <span class="resource-badge">{item.subsection_title}</span>\n        <h3 class="resource-card-title"><a href={\`/resources/\${item.subsection}/\${item.slug}\`}>{item.title}</a></h3>\n        <p class="resource-card-excerpt">{item.description}</p>\n        <time datetime={item.published_at}>{item.published_at}</time>\n      </article>\n    {/each}\n  </section>\n</main>\n`
        ),
        makePrFile(
          "src/routes/resources/[subsection]/+page.svelte",
          `<script lang="ts">\n  import { page } from "$app/stores";\n  import "$lib/resources/resources.css";\n  import { resourcesManifest, RESOURCES_SITE, RESOURCE_SUBSECTIONS, safeJsonLdScript } from "$lib/resources/content";\n  $: sub = RESOURCE_SUBSECTIONS.find((s) => s.slug === $page.params.subsection) || { slug: $page.params.subsection, title: $page.params.subsection, description: "" };\n  $: items = resourcesManifest.filter((i) => i.subsection === sub.slug);\n  $: canonical = \`\${RESOURCES_SITE.base_url}/resources/\${sub.slug}\`;\n  $: pageTitle = \`\${sub.title} | \${RESOURCES_SITE.brand_name} Resources\`;\n  $: listJsonLd = { "@context": "https://schema.org", "@type": "CollectionPage", name: pageTitle, description: sub.description, url: canonical };\n</script>\n<svelte:head>\n  <title>{pageTitle}</title>\n  <meta name="description" content={sub.description} />\n  <link rel="canonical" href={canonical} />\n  <meta property="og:title" content={pageTitle} />\n  <meta property="og:description" content={sub.description} />\n  <meta property="og:type" content="website" />\n  <meta property="og:url" content={canonical} />\n  {@html safeJsonLdScript(listJsonLd)}\n</svelte:head>\n<main class="resources-shell">\n  <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span>/</span> <a href="/resources">Resources</a> <span>/</span> <span>{sub.title}</span></nav>\n  <h1>{sub.title}</h1>\n  <p>{sub.description}</p>\n  <p><a href="/resources">Back to Resources</a></p>\n  <section class="resource-grid">\n    {#each items as item}\n      <article class="resource-card">\n        <span class="resource-badge">{item.subsection_title}</span>\n        <h3 class="resource-card-title"><a href={\`/resources/\${item.subsection}/\${item.slug}\`}>{item.title}</a></h3>\n        <p class="resource-card-excerpt">{item.description}</p>\n        <time datetime={item.published_at}>{item.published_at}</time>\n      </article>\n    {/each}\n  </section>\n</main>\n`
        ),
        makePrFile(
          "src/routes/resources/[subsection]/[slug]/+page.svelte",
          `<script lang="ts">\n  import { page } from "$app/stores";\n  import "$lib/resources/resources.css";\n  import { resourcesManifest, RESOURCES_SITE, getRelatedResources, safeJsonLdScript } from "$lib/resources/content";\n  $: item = resourcesManifest.find((i) => i.subsection === $page.params.subsection && i.slug === $page.params.slug);\n  $: related = item ? getRelatedResources(item) : [];\n  $: showToc = Boolean(item && (item.subsection === "guides" || item.subsection === "learn") && item.toc.length > 0);\n</script>\n{#if item}\n<svelte:head>\n  <title>{item.title_tag || item.title}</title>\n  <meta name="description" content={item.description} />\n  <link rel="canonical" href={item.canonical} />\n  <meta property="og:title" content={item.title_tag || item.title} />\n  <meta property="og:description" content={item.description} />\n  <meta property="og:type" content="article" />\n  <meta property="og:url" content={item.canonical} />\n  <meta property="article:published_time" content={item.published_at} />\n  <meta property="article:modified_time" content={item.updated_at} />\n  <meta property="article:author" content={item.author} />\n  {#each item.jsonld_blocks as block}{@html safeJsonLdScript(block)}{/each}\n</svelte:head>\n<main class="resources-shell">\n  <nav class="breadcrumbs" aria-label="Breadcrumb">\n    <a href="/">Home</a> <span>/</span> <a href="/resources">Resources</a> <span>/</span> <a href={\`/resources/\${item.subsection}\`}>{item.subsection_title}</a> <span>/</span> <span>{item.title}</span>\n  </nav>\n  <div class="article-layout">\n    <article class="article-prose">\n      <header>\n        <span class="resource-badge">{item.subsection_title}</span>\n        <h1>{item.title}</h1>\n        <div class="article-meta">By {item.author} · Published {item.published_at} · Updated {item.updated_at}</div>\n      </header>\n      {@html item.body_html}\n      <section class="resource-cta">\n        <h2>Explore {RESOURCES_SITE.brand_name}</h2>\n        <p>{RESOURCES_SITE.one_liner}</p>\n        <a href="/">Get started with {RESOURCES_SITE.brand_name}</a>\n      </section>\n    </article>\n    {#if showToc}\n      <aside class="toc-sidebar" aria-label="Table of Contents">\n        <h2>On this page</h2>\n        <ul>{#each item.toc as t}<li class={\`toc-l\${t.level}\`}><a href={\`#\${t.id}\`}>{t.text}</a></li>{/each}</ul>\n      </aside>\n    {/if}\n  </div>\n  {#if related.length > 0}\n    <section class="related-resources">\n      <h2>Related Resources</h2>\n      <div class="resource-grid">\n        {#each related as r}\n          <article class="resource-card">\n            <span class="resource-badge">{r.subsection_title}</span>\n            <h3 class="resource-card-title"><a href={\`/resources/\${r.subsection}/\${r.slug}\`}>{r.title}</a></h3>\n            <p class="resource-card-excerpt">{r.description}</p>\n            <time datetime={r.published_at}>{r.published_at}</time>\n          </article>\n        {/each}\n      </div>\n    </section>\n  {/if}\n</main>\n{/if}\n`
        ),
      ];
    case "astro":
      return [
        makePrFile("src/styles/resources.css", css),
        makePrFile("src/data/resources.json", manifestJson),
        makePrFile(
          "src/pages/resources/index.astro",
          `---\nimport resources from "../../data/resources.json";\nimport "../../styles/resources.css";\nconst site = ${siteConfigJson};\nconst subsections = ${subsectionsJson};\nconst hubTitle = \`Resources | \${site.brand_name}\`;\nconst hubDescription = \`Guides, learning resources, comparisons, and product insights from \${site.brand_name}.\`;\nconst safeJsonLd = (d: unknown) => JSON.stringify(d).replace(/</g, "\\\\u003c").replace(/>/g, "\\\\u003e").replace(/&/g, "\\\\u0026").replace(/\\u2028/g, "\\\\u2028").replace(/\\u2029/g, "\\\\u2029");\nconst hubJsonLd = { "@context": "https://schema.org", "@type": "CollectionPage", name: hubTitle, description: hubDescription, url: \`\${site.base_url}/resources\` };\n---\n<!doctype html><html lang="en"><head>\n  <meta charset="utf-8" />\n  <title>{hubTitle}</title>\n  <meta name="description" content={hubDescription} />\n  <link rel="canonical" href={\`\${site.base_url}/resources\`} />\n  <meta property="og:title" content={hubTitle} />\n  <meta property="og:description" content={hubDescription} />\n  <meta property="og:type" content="website" />\n  <meta property="og:url" content={\`\${site.base_url}/resources\`} />\n  <script type="application/ld+json" set:html={safeJsonLd(hubJsonLd)} />\n</head><body><main class="resources-shell">\n  <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span>/</span> <span>Resources</span></nav>\n  <h1>{site.brand_name} Resource Center</h1>\n  <p>{hubDescription}</p>\n  <nav class="section-tabs" aria-label="Resource Sections">{subsections.map((s) => (<a class="section-tab" href={\`/resources/\${s.slug}\`}>{s.title}</a>))}</nav>\n  <section class="resource-grid">{resources.map((r) => (<article class="resource-card"><span class="resource-badge">{r.subsection_title}</span><h3 class="resource-card-title"><a href={\`/resources/\${r.subsection}/\${r.slug}\`}>{r.title}</a></h3><p class="resource-card-excerpt">{r.description}</p><time datetime={r.published_at}>{r.published_at}</time></article>))}</section>\n</main></body></html>\n`
        ),
        makePrFile(
          "src/pages/resources/[subsection]/index.astro",
          `---\nimport resources from "../../../data/resources.json";\nimport "../../../styles/resources.css";\nconst site = ${siteConfigJson};\nexport function getStaticPaths() { return ${subsectionsJson}.map((s) => ({ params: { subsection: s.slug }, props: { sub: s } })); }\nconst { sub } = Astro.props;\nconst items = resources.filter((r) => r.subsection === sub.slug);\nconst canonical = \`\${site.base_url}/resources/\${sub.slug}\`;\nconst pageTitle = \`\${sub.title} | \${site.brand_name} Resources\`;\nconst safeJsonLd = (d: unknown) => JSON.stringify(d).replace(/</g, "\\\\u003c").replace(/>/g, "\\\\u003e").replace(/&/g, "\\\\u0026").replace(/\\u2028/g, "\\\\u2028").replace(/\\u2029/g, "\\\\u2029");\nconst listJsonLd = { "@context": "https://schema.org", "@type": "CollectionPage", name: pageTitle, description: sub.description, url: canonical };\n---\n<!doctype html><html lang="en"><head>\n  <meta charset="utf-8" />\n  <title>{pageTitle}</title>\n  <meta name="description" content={sub.description} />\n  <link rel="canonical" href={canonical} />\n  <meta property="og:title" content={pageTitle} />\n  <meta property="og:description" content={sub.description} />\n  <meta property="og:type" content="website" />\n  <meta property="og:url" content={canonical} />\n  <script type="application/ld+json" set:html={safeJsonLd(listJsonLd)} />\n</head><body><main class="resources-shell">\n  <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span>/</span> <a href="/resources">Resources</a> <span>/</span> <span>{sub.title}</span></nav>\n  <h1>{sub.title}</h1>\n  <p>{sub.description}</p>\n  <p><a href="/resources">Back to Resources</a></p>\n  <section class="resource-grid">{items.map((r) => (<article class="resource-card"><span class="resource-badge">{r.subsection_title}</span><h3 class="resource-card-title"><a href={\`/resources/\${r.subsection}/\${r.slug}\`}>{r.title}</a></h3><p class="resource-card-excerpt">{r.description}</p><time datetime={r.published_at}>{r.published_at}</time></article>))}</section>\n</main></body></html>\n`
        ),
        makePrFile(
          "src/pages/resources/[subsection]/[slug].astro",
          `---\nimport resources from "../../../data/resources.json";\nimport "../../../styles/resources.css";\nconst site = ${siteConfigJson};\nexport function getStaticPaths() { return resources.map((r) => ({ params: { subsection: r.subsection, slug: r.slug }, props: { article: r } })); }\nconst { article } = Astro.props;\nconst bySlug = new Map(resources.map((r) => [r.slug, r]));\nconst related = (article.related_slugs || []).map((s) => bySlug.get(s)).filter(Boolean).slice(0, 3);\nconst showToc = (article.subsection === "guides" || article.subsection === "learn") && article.toc.length > 0;\nconst safeJsonLd = (d: unknown) => JSON.stringify(d).replace(/</g, "\\\\u003c").replace(/>/g, "\\\\u003e").replace(/&/g, "\\\\u0026").replace(/\\u2028/g, "\\\\u2028").replace(/\\u2029/g, "\\\\u2029");\n---\n<!doctype html><html lang="en"><head>\n  <meta charset="utf-8" />\n  <title>{article.title_tag || article.title}</title>\n  <meta name="description" content={article.description} />\n  <link rel="canonical" href={article.canonical} />\n  <meta property="og:title" content={article.title_tag || article.title} />\n  <meta property="og:description" content={article.description} />\n  <meta property="og:type" content="article" />\n  <meta property="og:url" content={article.canonical} />\n  <meta property="article:published_time" content={article.published_at} />\n  <meta property="article:modified_time" content={article.updated_at} />\n  <meta property="article:author" content={article.author} />\n  {article.jsonld_blocks.map((block) => (<script type="application/ld+json" set:html={safeJsonLd(block)} />))}\n</head><body><main class="resources-shell">\n  <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span>/</span> <a href="/resources">Resources</a> <span>/</span> <a href={\`/resources/\${article.subsection}\`}>{article.subsection_title}</a> <span>/</span> <span>{article.title}</span></nav>\n  <div class="article-layout">\n    <article class="article-prose">\n      <header><span class="resource-badge">{article.subsection_title}</span><h1>{article.title}</h1><div class="article-meta">By {article.author} · Published {article.published_at} · Updated {article.updated_at}</div></header>\n      <Fragment set:html={article.body_html} />\n      <section class="resource-cta"><h2>Explore {site.brand_name}</h2><p>{site.one_liner}</p><a href="/">Get started with {site.brand_name}</a></section>\n    </article>\n    {showToc && (<aside class="toc-sidebar" aria-label="Table of Contents"><h2>On this page</h2><ul>{article.toc.map((t) => (<li class={\`toc-l\${t.level}\`}><a href={\`#\${t.id}\`}>{t.text}</a></li>))}</ul></aside>)}\n  </div>\n  {related.length > 0 && (<section class="related-resources"><h2>Related Resources</h2><div class="resource-grid">{related.map((r) => (<article class="resource-card"><span class="resource-badge">{r.subsection_title}</span><h3 class="resource-card-title"><a href={\`/resources/\${r.subsection}/\${r.slug}\`}>{r.title}</a></h3><p class="resource-card-excerpt">{r.description}</p><time datetime={r.published_at}>{r.published_at}</time></article>))}</div></section>)}\n</main></body></html>\n`
        ),
      ];
    case "word_press": {
      const escapedManifest = escapePhpSingleQuoted(manifestJson);
      const escapedSite = escapePhpSingleQuoted(siteConfigJson);
      const escapedSubs = escapePhpSingleQuoted(subsectionsJson);
      return [
        makePrFile("assets/css/resources.css", css),
        makePrFile(
          "inc/resources-loader.php",
          `<?php\nfunction marqit_get_resources_manifest() { return json_decode('${escapedManifest}', true) ?: array(); }\nfunction marqit_get_resources_site() { return json_decode('${escapedSite}', true) ?: array(); }\nfunction marqit_get_resource_subsections() { return json_decode('${escapedSubs}', true) ?: array(); }\nfunction marqit_find_resource_article($subsection, $slug) {\n  foreach (marqit_get_resources_manifest() as $item) {\n    if ($item['subsection'] === $subsection && $item['slug'] === $slug) return $item;\n  }\n  return false;\n}\nfunction marqit_get_related_resources($article) {\n  $by_slug = array();\n  foreach (marqit_get_resources_manifest() as $r) { $by_slug[$r['slug']] = $r; }\n  $out = array();\n  foreach (($article['related_slugs'] ?? array()) as $s) {\n    if (isset($by_slug[$s])) $out[] = $by_slug[$s];\n    if (count($out) >= 3) break;\n  }\n  return $out;\n}\nfunction marqit_render_resource_head($title, $desc, $canonical, $og_type, $jsonld_blocks, $article = null) {\n  echo '<title>' . esc_html($title) . '</title>' . "\\n";\n  echo '<meta name="description" content="' . esc_attr($desc) . '" />' . "\\n";\n  echo '<link rel="canonical" href="' . esc_url($canonical) . '" />' . "\\n";\n  echo '<meta property="og:title" content="' . esc_attr($title) . '" />' . "\\n";\n  echo '<meta property="og:description" content="' . esc_attr($desc) . '" />' . "\\n";\n  echo '<meta property="og:type" content="' . esc_attr($og_type) . '" />' . "\\n";\n  echo '<meta property="og:url" content="' . esc_url($canonical) . '" />' . "\\n";\n  if ($article !== null) {\n    echo '<meta property="article:published_time" content="' . esc_attr($article['published_at']) . '" />' . "\\n";\n    echo '<meta property="article:modified_time" content="' . esc_attr($article['updated_at']) . '" />' . "\\n";\n    echo '<meta property="article:author" content="' . esc_attr($article['author']) . '" />' . "\\n";\n  }\n  foreach ($jsonld_blocks as $block) {\n    echo '<script type="application/ld+json">' . wp_json_encode($block, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES) . '</script>' . "\\n";\n  }\n}\n`
        ),
        makePrFile(
          "templates/resources-hub.php",
          `<?php /* Template Name: Resource Center Hub */\nrequire_once __DIR__ . '/../inc/resources-loader.php';\n$site = marqit_get_resources_site();\n$subs = marqit_get_resource_subsections();\n$articles = marqit_get_resources_manifest();\n$canonical = $site['base_url'] . '/resources';\n$hub_desc = 'Guides, learning resources, comparisons, and product insights from ' . $site['brand_name'] . '.';\n$jsonld = array(array('@context' => 'https://schema.org', '@type' => 'CollectionPage', 'name' => 'Resources | ' . $site['brand_name'], 'description' => $hub_desc, 'url' => $canonical, 'publisher' => array('@type' => 'Organization', 'name' => $site['brand_name'])));\nadd_action('wp_head', function() use ($site, $hub_desc, $canonical, $jsonld) { marqit_render_resource_head('Resources | ' . $site['brand_name'], $hub_desc, $canonical, 'website', $jsonld); });\nget_header(); ?>\n<main class="resources-shell">\n  <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span>/</span> <span>Resources</span></nav>\n  <h1><?php echo esc_html($site['brand_name']); ?> Resource Center</h1>\n  <p><?php echo esc_html($hub_desc); ?></p>\n  <nav class="section-tabs" aria-label="Resource Sections">\n    <?php foreach ($subs as $s): ?><a class="section-tab" href="/resources/<?php echo esc_attr($s['slug']); ?>"><?php echo esc_html($s['title']); ?></a><?php endforeach; ?>\n  </nav>\n  <section class="resource-grid">\n    <?php foreach ($articles as $item): ?>\n      <article class="resource-card">\n        <span class="resource-badge"><?php echo esc_html($item['subsection_title']); ?></span>\n        <h3 class="resource-card-title"><a href="/resources/<?php echo esc_attr($item['subsection'] . '/' . $item['slug']); ?>"><?php echo esc_html($item['title']); ?></a></h3>\n        <p class="resource-card-excerpt"><?php echo esc_html($item['description']); ?></p>\n        <time datetime="<?php echo esc_attr($item['published_at']); ?>"><?php echo esc_html($item['published_at']); ?></time>\n      </article>\n    <?php endforeach; ?>\n  </section>\n</main>\n<?php get_footer(); ?>\n`
        ),
        makePrFile(
          "templates/resources-section.php",
          `<?php /* Template Name: Resource Section Listing */\nrequire_once __DIR__ . '/../inc/resources-loader.php';\n$site = marqit_get_resources_site();\n$subs = marqit_get_resource_subsections();\n$sub_slug = sanitize_title(get_query_var('subsection') ?: 'guides');\n$sub = array('slug' => $sub_slug, 'title' => ucfirst($sub_slug), 'description' => '');\nforeach ($subs as $s) { if ($s['slug'] === $sub_slug) { $sub = $s; break; } }\n$items = array_values(array_filter(marqit_get_resources_manifest(), function($i) use ($sub_slug) { return $i['subsection'] === $sub_slug; }));\n$canonical = $site['base_url'] . '/resources/' . $sub['slug'];\n$title = $sub['title'] . ' | ' . $site['brand_name'] . ' Resources';\n$jsonld = array(array('@context' => 'https://schema.org', '@type' => 'CollectionPage', 'name' => $title, 'description' => $sub['description'], 'url' => $canonical));\nadd_action('wp_head', function() use ($title, $sub, $canonical, $jsonld) { marqit_render_resource_head($title, $sub['description'], $canonical, 'website', $jsonld); });\nget_header(); ?>\n<main class="resources-shell">\n  <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span>/</span> <a href="/resources">Resources</a> <span>/</span> <span><?php echo esc_html($sub['title']); ?></span></nav>\n  <h1><?php echo esc_html($sub['title']); ?></h1>\n  <p><?php echo esc_html($sub['description']); ?></p>\n  <p><a href="/resources">Back to Resources</a></p>\n  <section class="resource-grid">\n    <?php foreach ($items as $item): ?>\n      <article class="resource-card">\n        <span class="resource-badge"><?php echo esc_html($item['subsection_title']); ?></span>\n        <h3 class="resource-card-title"><a href="/resources/<?php echo esc_attr($item['subsection'] . '/' . $item['slug']); ?>"><?php echo esc_html($item['title']); ?></a></h3>\n        <p class="resource-card-excerpt"><?php echo esc_html($item['description']); ?></p>\n        <time datetime="<?php echo esc_attr($item['published_at']); ?>"><?php echo esc_html($item['published_at']); ?></time>\n      </article>\n    <?php endforeach; ?>\n  </section>\n</main>\n<?php get_footer(); ?>\n`
        ),
        makePrFile(
          "templates/resources-article.php",
          `<?php /* Template Name: Resource Article */\nrequire_once __DIR__ . '/../inc/resources-loader.php';\n$site = marqit_get_resources_site();\n$sub_slug = sanitize_title(get_query_var('subsection') ?: '');\n$slug = sanitize_title(get_query_var('slug') ?: '');\n$article = marqit_find_resource_article($sub_slug, $slug);\nif ($article) {\n  $head_title = !empty($article['title_tag']) ? $article['title_tag'] : ($article['title'] . ' | ' . $site['brand_name']);\n  add_action('wp_head', function() use ($head_title, $article) { marqit_render_resource_head($head_title, $article['description'], $article['canonical'], 'article', $article['jsonld_blocks'], $article); });\n}\nget_header(); ?>\n<?php if ($article): $related = marqit_get_related_resources($article); $show_toc = in_array($article['subsection'], array('guides', 'learn'), true) && !empty($article['toc']); ?>\n<main class="resources-shell">\n  <nav class="breadcrumbs" aria-label="Breadcrumb">\n    <a href="/">Home</a> <span>/</span> <a href="/resources">Resources</a> <span>/</span> <a href="/resources/<?php echo esc_attr($article['subsection']); ?>"><?php echo esc_html($article['subsection_title']); ?></a> <span>/</span> <span><?php echo esc_html($article['title']); ?></span>\n  </nav>\n  <div class="article-layout">\n    <article class="article-prose">\n      <header>\n        <span class="resource-badge"><?php echo esc_html($article['subsection_title']); ?></span>\n        <h1><?php echo esc_html($article['title']); ?></h1>\n        <div class="article-meta">By <?php echo esc_html($article['author']); ?> · Published <?php echo esc_html($article['published_at']); ?> · Updated <?php echo esc_html($article['updated_at']); ?></div>\n      </header>\n      <?php echo $article['body_html']; ?>\n      <section class="resource-cta"><h2>Explore <?php echo esc_html($site['brand_name']); ?></h2><p><?php echo esc_html($site['one_liner']); ?></p><a href="/">Get started with <?php echo esc_html($site['brand_name']); ?></a></section>\n    </article>\n    <?php if ($show_toc): ?>\n      <aside class="toc-sidebar" aria-label="Table of Contents"><h2>On this page</h2><ul>\n        <?php foreach ($article['toc'] as $t): ?><li class="toc-l<?php echo intval($t['level']); ?>"><a href="#<?php echo esc_attr($t['id']); ?>"><?php echo esc_html($t['text']); ?></a></li><?php endforeach; ?>\n      </ul></aside>\n    <?php endif; ?>\n  </div>\n  <?php if (!empty($related)): ?>\n    <section class="related-resources"><h2>Related Resources</h2><div class="resource-grid">\n      <?php foreach ($related as $r): ?>\n        <article class="resource-card"><span class="resource-badge"><?php echo esc_html($r['subsection_title']); ?></span><h3 class="resource-card-title"><a href="/resources/<?php echo esc_attr($r['subsection'] . '/' . $r['slug']); ?>"><?php echo esc_html($r['title']); ?></a></h3><p class="resource-card-excerpt"><?php echo esc_html($r['description']); ?></p><time datetime="<?php echo esc_attr($r['published_at']); ?>"><?php echo esc_html($r['published_at']); ?></time></article>\n      <?php endforeach; ?>\n    </div></section>\n  <?php endif; ?>\n</main>\n<?php endif; get_footer(); ?>\n`
        ),
      ];
    }
    case "hugo":
      return [
        makePrFile("static/css/resources.css", css),
        makePrFile("data/resources_manifest.json", manifestJson),
        makePrFile(
          "layouts/resources/list.html",
          `{{ define "head" }}\n  <title>{{ if .Params.subsection }}{{ .Title }} | ${brandT} Resources{{ else }}Resources | ${brandT}{{ end }}</title>\n  <meta name="description" content="{{ with .Description }}{{ . }}{{ else }}${hubDescT}{{ end }}" />\n  <link rel="canonical" href="{{ .Permalink }}" />\n  <link rel="stylesheet" href="/css/resources.css" />\n  <meta property="og:title" content="{{ .Title }}" />\n  <meta property="og:description" content="{{ with .Description }}{{ . }}{{ else }}${hubDescT}{{ end }}" />\n  <meta property="og:type" content="website" />\n  <meta property="og:url" content="{{ .Permalink }}" />\n  <script type="application/ld+json">{{ (dict "@context" "https://schema.org" "@type" "CollectionPage" "name" .Title "description" (or .Description ${hubDescQ}) "url" .Permalink) | jsonify | safeJS }}</script>\n{{ end }}\n{{ define "main" }}\n<main class="resources-shell">\n  {{ $sub := .Params.subsection }}\n  <nav class="breadcrumbs" aria-label="Breadcrumb">\n    <a href="/">Home</a> <span>/</span>\n    {{ if $sub }}<a href="/resources">Resources</a> <span>/</span> <span>{{ .Title }}</span>{{ else }}<span>Resources</span>{{ end }}\n  </nav>\n  <h1>{{ if $sub }}{{ .Title }}{{ else }}${brandT} Resource Center{{ end }}</h1>\n  {{ if $sub }}<p><a href="/resources">Back to Resources</a></p>{{ else }}\n  <p>${hubDescT}</p>\n  <nav class="section-tabs" aria-label="Resource Sections">\n    <a class="section-tab" href="/resources/learn">Learn</a>\n    <a class="section-tab" href="/resources/guides">Guides</a>\n    <a class="section-tab" href="/resources/blog">Blog</a>\n    <a class="section-tab" href="/resources/comparisons">Comparisons</a>\n  </nav>{{ end }}\n  <section class="resource-grid">\n    {{ range site.Data.resources_manifest }}\n      {{ if or (not $sub) (eq .subsection $sub) }}\n      <article class="resource-card">\n        <span class="resource-badge">{{ .subsection_title }}</span>\n        <h3 class="resource-card-title"><a href="/resources/{{ .subsection }}/{{ .slug }}">{{ .title }}</a></h3>\n        <p class="resource-card-excerpt">{{ .description }}</p>\n        <time datetime="{{ .published_at }}">{{ .published_at }}</time>\n      </article>\n      {{ end }}\n    {{ end }}\n  </section>\n</main>\n{{ end }}\n`
        ),
        makePrFile(
          "layouts/resources/single.html",
          `{{ define "head" }}\n  {{ $slug := .Slug }}\n  {{ $item := index (where site.Data.resources_manifest "slug" $slug) 0 }}\n  <title>{{ with $item }}{{ .title_tag }}{{ else }}{{ .Title }}{{ end }}</title>\n  <meta name="description" content="{{ with $item }}{{ .description }}{{ else }}{{ .Description }}{{ end }}" />\n  <link rel="canonical" href="{{ with $item }}{{ .canonical }}{{ else }}{{ .Permalink }}{{ end }}" />\n  <link rel="stylesheet" href="/css/resources.css" />\n  <meta property="og:type" content="article" />\n  <meta property="og:title" content="{{ with $item }}{{ .title_tag }}{{ else }}{{ .Title }}{{ end }}" />\n  <meta property="og:description" content="{{ with $item }}{{ .description }}{{ else }}{{ .Description }}{{ end }}" />\n  <meta property="og:url" content="{{ with $item }}{{ .canonical }}{{ else }}{{ .Permalink }}{{ end }}" />\n  {{ with $item }}\n  <meta property="article:published_time" content="{{ .published_at }}" />\n  <meta property="article:modified_time" content="{{ .updated_at }}" />\n  <meta property="article:author" content="{{ .author }}" />\n  {{ range .jsonld_blocks }}<script type="application/ld+json">{{ . | jsonify | safeJS }}</script>{{ end }}\n  {{ end }}\n{{ end }}\n{{ define "main" }}\n{{ $slug := .Slug }}\n{{ $item := index (where site.Data.resources_manifest "slug" $slug) 0 }}\n<main class="resources-shell">\n  {{ with $item }}\n  <nav class="breadcrumbs" aria-label="Breadcrumb">\n    <a href="/">Home</a> <span>/</span> <a href="/resources">Resources</a> <span>/</span> <a href="/resources/{{ .subsection }}">{{ .subsection_title }}</a> <span>/</span> <span>{{ .title }}</span>\n  </nav>\n  <div class="article-layout">\n    <article class="article-prose">\n      <header><span class="resource-badge">{{ .subsection_title }}</span><h1>{{ .title }}</h1><div class="article-meta">By {{ .author }} · Published {{ .published_at }} · Updated {{ .updated_at }}</div></header>\n      {{ .body_html | safeHTML }}\n      <section class="resource-cta"><h2>Explore ${brandT}</h2><p>${oneLinerT}</p><a href="/">Get started with ${brandT}</a></section>\n    </article>\n    {{ if and (or (eq .subsection "guides") (eq .subsection "learn")) (gt (len .toc) 0) }}\n      <aside class="toc-sidebar" aria-label="Table of Contents"><h2>On this page</h2><ul>{{ range .toc }}<li class="toc-l{{ .level }}"><a href="#{{ .id }}">{{ .text }}</a></li>{{ end }}</ul></aside>\n    {{ end }}\n  </div>\n  {{ if gt (len .related_slugs) 0 }}\n    <section class="related-resources"><h2>Related Resources</h2><div class="resource-grid">\n      {{ range .related_slugs }}\n        {{ range where site.Data.resources_manifest "slug" . }}\n          <article class="resource-card"><span class="resource-badge">{{ .subsection_title }}</span><h3 class="resource-card-title"><a href="/resources/{{ .subsection }}/{{ .slug }}">{{ .title }}</a></h3><p class="resource-card-excerpt">{{ .description }}</p><time datetime="{{ .published_at }}">{{ .published_at }}</time></article>\n        {{ end }}\n      {{ end }}\n    </div></section>\n  {{ end }}\n  {{ else }}\n  <article class="article-prose"><h1>{{ .Title }}</h1>{{ .Content }}</article>\n  {{ end }}\n</main>\n{{ end }}\n`
        ),
      ];
    case "jekyll":
      return [
        makePrFile("assets/css/resources.css", css),
        makePrFile("_data/resources.json", manifestJson),
        makePrFile(
          "_layouts/resource-hub.html",
          `<!doctype html><html lang="en"><head>\n  <meta charset="utf-8" />\n  <title>Resources | ${brandT}</title>\n  <meta name="description" content="${hubDescT}" />\n  <link rel="canonical" href="${baseUrl}/resources" />\n  <link rel="stylesheet" href="/assets/css/resources.css" />\n  <meta property="og:title" content="Resources | ${brandT}" />\n  <meta property="og:description" content="${hubDescT}" />\n  <meta property="og:type" content="website" />\n  <meta property="og:url" content="${baseUrl}/resources" />\n  <script type="application/ld+json">${hubJsonLdSafe}</script>\n</head><body><main class="resources-shell">\n  <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span>/</span> <span>Resources</span></nav>\n  <h1>${brandT} Resource Center</h1>\n  <p>${hubDescT}</p>\n  <nav class="section-tabs" aria-label="Resource Sections"><a class="section-tab" href="/resources/learn">Learn</a><a class="section-tab" href="/resources/guides">Guides</a><a class="section-tab" href="/resources/blog">Blog</a><a class="section-tab" href="/resources/comparisons">Comparisons</a></nav>\n  <section class="resource-grid">\n    {% for item in site.data.resources %}\n    <article class="resource-card"><span class="resource-badge">{{ item.subsection_title | escape }}</span><h3 class="resource-card-title"><a href="/resources/{{ item.subsection }}/{{ item.slug }}">{{ item.title | escape }}</a></h3><p class="resource-card-excerpt">{{ item.description | escape }}</p><time datetime="{{ item.published_at | escape }}">{{ item.published_at | escape }}</time></article>\n    {% endfor %}\n  </section>\n</main></body></html>\n`
        ),
        makePrFile(
          "_layouts/resource-section.html",
          `<!doctype html><html lang="en"><head>\n  <meta charset="utf-8" />\n  <title>{{ page.title | escape }} | ${brandT} Resources</title>\n  <meta name="description" content="{{ page.description | escape }}" />\n  <link rel="canonical" href="${baseUrl}/resources/{{ page.subsection }}" />\n  <link rel="stylesheet" href="/assets/css/resources.css" />\n  <meta property="og:title" content="{{ page.title | escape }} | ${brandT} Resources" />\n  <meta property="og:description" content="{{ page.description | escape }}" />\n  <meta property="og:type" content="website" />\n  <meta property="og:url" content="${baseUrl}/resources/{{ page.subsection }}" />\n  <script type="application/ld+json">{"@context":"https://schema.org","@type":"CollectionPage","name":{{ page.title | jsonify | replace: '<', '\\u003c' | replace: '>', '\\u003e' | replace: '&', '\\u0026' }},"description":{{ page.description | jsonify | replace: '<', '\\u003c' | replace: '>', '\\u003e' | replace: '&', '\\u0026' }},"url":"${baseUrl}/resources/{{ page.subsection }}"}</script>\n</head><body><main class="resources-shell">\n  <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span>/</span> <a href="/resources">Resources</a> <span>/</span> <span>{{ page.title | escape }}</span></nav>\n  <h1>{{ page.title | escape }}</h1>\n  <p>{{ page.description | escape }}</p>\n  <p><a href="/resources">Back to Resources</a></p>\n  <section class="resource-grid">\n    {% assign sub_items = site.data.resources | where: "subsection", page.subsection %}\n    {% for item in sub_items %}\n    <article class="resource-card"><span class="resource-badge">{{ item.subsection_title | escape }}</span><h3 class="resource-card-title"><a href="/resources/{{ item.subsection }}/{{ item.slug }}">{{ item.title | escape }}</a></h3><p class="resource-card-excerpt">{{ item.description | escape }}</p><time datetime="{{ item.published_at | escape }}">{{ item.published_at | escape }}</time></article>\n    {% endfor %}\n  </section>\n</main></body></html>\n`
        ),
        makePrFile(
          "_layouts/resource-article.html",
          `{% assign item = site.data.resources | where: "slug", page.slug | first %}\n<!doctype html><html lang="en"><head>\n  <meta charset="utf-8" />\n  <title>{{ item.title_tag | default: item.title | escape }}</title>\n  <meta name="description" content="{{ item.description | escape }}" />\n  <link rel="canonical" href="{{ item.canonical }}" />\n  <link rel="stylesheet" href="/assets/css/resources.css" />\n  <meta property="og:title" content="{{ item.title_tag | default: item.title | escape }}" />\n  <meta property="og:description" content="{{ item.description | escape }}" />\n  <meta property="og:type" content="article" />\n  <meta property="og:url" content="{{ item.canonical }}" />\n  <meta property="article:published_time" content="{{ item.published_at | escape }}" />\n  <meta property="article:modified_time" content="{{ item.updated_at | escape }}" />\n  <meta property="article:author" content="{{ item.author | escape }}" />\n  {% for block in item.jsonld_blocks %}<script type="application/ld+json">{{ block | jsonify | replace: '<', '\\u003c' | replace: '>', '\\u003e' | replace: '&', '\\u0026' }}</script>{% endfor %}\n</head><body><main class="resources-shell">\n  <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span>/</span> <a href="/resources">Resources</a> <span>/</span> <a href="/resources/{{ item.subsection }}">{{ item.subsection_title | escape }}</a> <span>/</span> <span>{{ item.title | escape }}</span></nav>\n  <div class="article-layout">\n    <article class="article-prose">\n      <header><span class="resource-badge">{{ item.subsection_title | escape }}</span><h1>{{ item.title | escape }}</h1><div class="article-meta">By {{ item.author | escape }} · Published {{ item.published_at | escape }} · Updated {{ item.updated_at | escape }}</div></header>\n      {{ item.body_html | default: content }}\n      <section class="resource-cta"><h2>Explore ${brandT}</h2><p>${oneLinerT}</p><a href="/">Get started with ${brandT}</a></section>\n    </article>\n    {% if item.subsection == "guides" or item.subsection == "learn" %}{% if item.toc.size > 0 %}\n      <aside class="toc-sidebar" aria-label="Table of Contents"><h2>On this page</h2><ul>{% for t in item.toc %}<li class="toc-l{{ t.level }}"><a href="#{{ t.id }}">{{ t.text | escape }}</a></li>{% endfor %}</ul></aside>\n    {% endif %}{% endif %}\n  </div>\n  {% if item.related_slugs.size > 0 %}\n  <section class="related-resources"><h2>Related Resources</h2><div class="resource-grid">\n    {% for rslug in item.related_slugs %}{% assign rel = site.data.resources | where: "slug", rslug | first %}{% if rel %}\n    <article class="resource-card"><span class="resource-badge">{{ rel.subsection_title | escape }}</span><h3 class="resource-card-title"><a href="/resources/{{ rel.subsection }}/{{ rel.slug }}">{{ rel.title | escape }}</a></h3><p class="resource-card-excerpt">{{ rel.description | escape }}</p><time datetime="{{ rel.published_at | escape }}">{{ rel.published_at | escape }}</time></article>\n    {% endif %}{% endfor %}\n  </div></section>\n  {% endif %}\n</main></body></html>\n`
        ),
      ];
    case "eleventy":
      return [
        makePrFile("css/resources.css", css),
        makePrFile("_data/resources.json", manifestJson),
        makePrFile(
          "resources/index.njk",
          `---\npermalink: /resources/index.html\n---\n<!doctype html><html lang="en"><head>\n  <meta charset="utf-8" />\n  <title>Resources | ${brandT}</title>\n  <meta name="description" content="${hubDescT}" />\n  <link rel="canonical" href="${baseUrl}/resources" />\n  <link rel="stylesheet" href="/css/resources.css" />\n  <meta property="og:title" content="Resources | ${brandT}" />\n  <meta property="og:description" content="${hubDescT}" />\n  <meta property="og:type" content="website" />\n  <meta property="og:url" content="${baseUrl}/resources" />\n  <script type="application/ld+json">${hubJsonLdSafe}</script>\n</head><body><main class="resources-shell">\n  <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span>/</span> <span>Resources</span></nav>\n  <h1>${brandT} Resource Center</h1>\n  <p>${hubDescT}</p>\n  <nav class="section-tabs" aria-label="Resource Sections"><a class="section-tab" href="/resources/learn">Learn</a><a class="section-tab" href="/resources/guides">Guides</a><a class="section-tab" href="/resources/blog">Blog</a><a class="section-tab" href="/resources/comparisons">Comparisons</a></nav>\n  <section class="resource-grid">{% for item in resources %}<article class="resource-card"><span class="resource-badge">{{ item.subsection_title }}</span><h3 class="resource-card-title"><a href="/resources/{{ item.subsection }}/{{ item.slug }}">{{ item.title }}</a></h3><p class="resource-card-excerpt">{{ item.description }}</p><time datetime="{{ item.published_at }}">{{ item.published_at }}</time></article>{% endfor %}</section>\n</main></body></html>\n`
        ),
        makePrFile(
          "resources/section.njk",
          `---\npagination:\n  data: subsections\n  size: 1\n  alias: sub\nsubsections: ${subsectionsJson}\npermalink: "/resources/{{ sub.slug }}/index.html"\n---\n<!doctype html><html lang="en"><head>\n  <meta charset="utf-8" />\n  <title>{{ sub.title }} | ${brandT} Resources</title>\n  <meta name="description" content="{{ sub.description }}" />\n  <link rel="canonical" href="${baseUrl}/resources/{{ sub.slug }}" />\n  <link rel="stylesheet" href="/css/resources.css" />\n  <meta property="og:title" content="{{ sub.title }} | ${brandT} Resources" />\n  <meta property="og:description" content="{{ sub.description }}" />\n  <meta property="og:type" content="website" />\n  <meta property="og:url" content="${baseUrl}/resources/{{ sub.slug }}" />\n  <script type="application/ld+json">{"@context":"https://schema.org","@type":"CollectionPage","name":{{ (sub.title + " | " + ${brandQ} + " Resources") | dump | replace("<", "\\u003c") | replace(">", "\\u003e") | replace("&", "\\u0026") | safe }},"description":{{ sub.description | dump | replace("<", "\\u003c") | replace(">", "\\u003e") | replace("&", "\\u0026") | safe }},"url":"${baseUrl}/resources/{{ sub.slug }}"}</script>\n</head><body><main class="resources-shell">\n  <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span>/</span> <a href="/resources">Resources</a> <span>/</span> <span>{{ sub.title }}</span></nav>\n  <h1>{{ sub.title }}</h1>\n  <p>{{ sub.description }}</p>\n  <p><a href="/resources">Back to Resources</a></p>\n  <section class="resource-grid">{% for item in resources %}{% if item.subsection == sub.slug %}<article class="resource-card"><span class="resource-badge">{{ item.subsection_title }}</span><h3 class="resource-card-title"><a href="/resources/{{ item.subsection }}/{{ item.slug }}">{{ item.title }}</a></h3><p class="resource-card-excerpt">{{ item.description }}</p><time datetime="{{ item.published_at }}">{{ item.published_at }}</time></article>{% endif %}{% endfor %}</section>\n</main></body></html>\n`
        ),
        makePrFile(
          "resources/article.njk",
          `---\npagination:\n  data: resources\n  size: 1\n  alias: item\npermalink: "/resources/{{ item.subsection }}/{{ item.slug }}/index.html"\n---\n<!doctype html><html lang="en"><head>\n  <meta charset="utf-8" />\n  <title>{{ item.title_tag or item.title }}</title>\n  <meta name="description" content="{{ item.description }}" />\n  <link rel="canonical" href="{{ item.canonical }}" />\n  <link rel="stylesheet" href="/css/resources.css" />\n  <meta property="og:title" content="{{ item.title_tag or item.title }}" />\n  <meta property="og:description" content="{{ item.description }}" />\n  <meta property="og:type" content="article" />\n  <meta property="og:url" content="{{ item.canonical }}" />\n  <meta property="article:published_time" content="{{ item.published_at }}" />\n  <meta property="article:modified_time" content="{{ item.updated_at }}" />\n  <meta property="article:author" content="{{ item.author }}" />\n  {% for block in item.jsonld_blocks %}<script type="application/ld+json">{{ block | dump | replace("<", "\\u003c") | replace(">", "\\u003e") | replace("&", "\\u0026") | safe }}</script>{% endfor %}\n</head><body><main class="resources-shell">\n  <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span>/</span> <a href="/resources">Resources</a> <span>/</span> <a href="/resources/{{ item.subsection }}">{{ item.subsection_title }}</a> <span>/</span> <span>{{ item.title }}</span></nav>\n  <div class="article-layout">\n    <article class="article-prose">\n      <header><span class="resource-badge">{{ item.subsection_title }}</span><h1>{{ item.title }}</h1><div class="article-meta">By {{ item.author }} · Published {{ item.published_at }} · Updated {{ item.updated_at }}</div></header>\n      {{ item.body_html | safe }}\n      <section class="resource-cta"><h2>Explore ${brandT}</h2><p>${oneLinerT}</p><a href="/">Get started with ${brandT}</a></section>\n    </article>\n    {% if (item.subsection == "guides" or item.subsection == "learn") and item.toc.length > 0 %}\n    <aside class="toc-sidebar" aria-label="Table of Contents"><h2>On this page</h2><ul>{% for t in item.toc %}<li class="toc-l{{ t.level }}"><a href="#{{ t.id }}">{{ t.text }}</a></li>{% endfor %}</ul></aside>\n    {% endif %}\n  </div>\n  {% if item.related_slugs.length > 0 %}\n  <section class="related-resources"><h2>Related Resources</h2><div class="resource-grid">\n    {% for rslug in item.related_slugs %}{% for rel in resources %}{% if rel.slug == rslug %}\n    <article class="resource-card"><span class="resource-badge">{{ rel.subsection_title }}</span><h3 class="resource-card-title"><a href="/resources/{{ rel.subsection }}/{{ rel.slug }}">{{ rel.title }}</a></h3><p class="resource-card-excerpt">{{ rel.description }}</p><time datetime="{{ rel.published_at }}">{{ rel.published_at }}</time></article>\n    {% endif %}{% endfor %}{% endfor %}\n  </div></section>\n  {% endif %}\n</main></body></html>\n`
        ),
      ];
    case "remix":
      return [
        makePrFile("app/styles/resources.css", css),
        makePrFile(
          "app/lib/resources.ts",
          `export const RESOURCES_SITE = ${siteConfigJson};\nexport const RESOURCE_SUBSECTIONS = ${subsectionsJson};\nexport const RESOURCES_MANIFEST = ${manifestJson};\nexport function safeJsonLd(data: unknown): string {\n  return JSON.stringify(data).replace(/</g, "\\\\u003c").replace(/>/g, "\\\\u003e").replace(/&/g, "\\\\u0026").replace(/\\u2028/g, "\\\\u2028").replace(/\\u2029/g, "\\\\u2029");\n}\nexport function getRelatedResources(item: any) {\n  const bySlug = new Map(RESOURCES_MANIFEST.map((r: any) => [r.slug, r]));\n  return (item.related_slugs || []).map((s: string) => bySlug.get(s)).filter(Boolean).slice(0, 3);\n}\n`
        ),
        makePrFile(
          "app/routes/resources._index.tsx",
          `import type { LinksFunction, MetaFunction } from "@remix-run/node";\nimport { Link } from "@remix-run/react";\nimport stylesHref from "~/styles/resources.css?url";\nimport { RESOURCES_MANIFEST, RESOURCES_SITE, RESOURCE_SUBSECTIONS, safeJsonLd } from "~/lib/resources";\n\nexport const links: LinksFunction = () => [{ rel: "stylesheet", href: stylesHref }];\nexport const meta: MetaFunction = () => [\n  { title: ${hubTitleQ} },\n  { name: "description", content: ${hubDescQ} },\n  { property: "og:title", content: ${hubTitleQ} },\n  { property: "og:description", content: ${hubDescQ} },\n  { property: "og:type", content: "website" },\n  { tagName: "link", rel: "canonical", href: \`\${RESOURCES_SITE.base_url}/resources\` },\n];\n\nexport default function ResourcesHub() {\n  const hubDescription = \`Guides, learning resources, comparisons, and product insights from \${RESOURCES_SITE.brand_name}.\`;\n  const hubJsonLd = { "@context": "https://schema.org", "@type": "CollectionPage", name: ${hubTitleQ}, description: hubDescription, url: \`\${RESOURCES_SITE.base_url}/resources\` };\n  return (\n    <main className="resources-shell">\n      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(hubJsonLd) }} />\n      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Home</Link> <span>/</span> <span>Resources</span></nav>\n      <h1>{RESOURCES_SITE.brand_name} Resource Center</h1>\n      <p>{hubDescription}</p>\n      <nav className="section-tabs" aria-label="Resource Sections">{RESOURCE_SUBSECTIONS.map((s) => <Link key={s.slug} className="section-tab" to={\`/resources/\${s.slug}\`}>{s.title}</Link>)}</nav>\n      <section className="resource-grid">\n        {RESOURCES_MANIFEST.map((r) => (\n          <article key={\`\${r.subsection}-\${r.slug}\`} className="resource-card">\n            <span className="resource-badge">{r.subsection_title}</span>\n            <h3 className="resource-card-title"><Link to={\`/resources/\${r.subsection}/\${r.slug}\`}>{r.title}</Link></h3>\n            <p className="resource-card-excerpt">{r.description}</p>\n            <time dateTime={r.published_at}>{r.published_at}</time>\n          </article>\n        ))}\n      </section>\n    </main>\n  );\n}\n`
        ),
        makePrFile(
          "app/routes/resources.$subsection._index.tsx",
          `import { json, type LinksFunction, type LoaderFunctionArgs, type MetaFunction } from "@remix-run/node";\nimport { Link, useLoaderData } from "@remix-run/react";\nimport stylesHref from "~/styles/resources.css?url";\nimport { RESOURCES_MANIFEST, RESOURCES_SITE, RESOURCE_SUBSECTIONS, safeJsonLd } from "~/lib/resources";\n\nexport const links: LinksFunction = () => [{ rel: "stylesheet", href: stylesHref }];\nexport async function loader({ params }: LoaderFunctionArgs) {\n  const sub = RESOURCE_SUBSECTIONS.find((s: any) => s.slug === params.subsection);\n  if (!sub) throw new Response("Not Found", { status: 404 });\n  const items = RESOURCES_MANIFEST.filter((i: any) => i.subsection === sub.slug);\n  return json({ sub, items });\n}\nexport const meta: MetaFunction<typeof loader> = ({ data }) => {\n  if (!data) return [];\n  const title = \`\${data.sub.title} | \${RESOURCES_SITE.brand_name} Resources\`;\n  const canonical = \`\${RESOURCES_SITE.base_url}/resources/\${data.sub.slug}\`;\n  return [{ title }, { name: "description", content: data.sub.description }, { property: "og:title", content: title }, { property: "og:description", content: data.sub.description }, { property: "og:type", content: "website" }, { tagName: "link", rel: "canonical", href: canonical }];\n};\nexport default function SubsectionListing() {\n  const { sub, items } = useLoaderData<typeof loader>();\n  const listJsonLd = { "@context": "https://schema.org", "@type": "CollectionPage", name: \`\${sub.title} | \${RESOURCES_SITE.brand_name} Resources\`, description: sub.description, url: \`\${RESOURCES_SITE.base_url}/resources/\${sub.slug}\` };\n  return (\n    <main className="resources-shell">\n      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(listJsonLd) }} />\n      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Home</Link> <span>/</span> <Link to="/resources">Resources</Link> <span>/</span> <span>{sub.title}</span></nav>\n      <h1>{sub.title}</h1>\n      <p>{sub.description}</p>\n      <p><Link to="/resources">Back to Resources</Link></p>\n      <section className="resource-grid">\n        {items.map((r: any) => (<article key={r.slug} className="resource-card"><span className="resource-badge">{r.subsection_title}</span><h3 className="resource-card-title"><Link to={\`/resources/\${r.subsection}/\${r.slug}\`}>{r.title}</Link></h3><p className="resource-card-excerpt">{r.description}</p><time dateTime={r.published_at}>{r.published_at}</time></article>))}\n      </section>\n    </main>\n  );\n}\n`
        ),
        makePrFile(
          "app/routes/resources.$subsection.$slug.tsx",
          `import { json, type LinksFunction, type LoaderFunctionArgs, type MetaFunction } from "@remix-run/node";\nimport { Link, useLoaderData } from "@remix-run/react";\nimport stylesHref from "~/styles/resources.css?url";\nimport { RESOURCES_MANIFEST, RESOURCES_SITE, getRelatedResources, safeJsonLd } from "~/lib/resources";\n\nexport const links: LinksFunction = () => [{ rel: "stylesheet", href: stylesHref }];\nexport async function loader({ params }: LoaderFunctionArgs) {\n  const item = RESOURCES_MANIFEST.find((i: any) => i.subsection === params.subsection && i.slug === params.slug);\n  if (!item) throw new Response("Not Found", { status: 404 });\n  return json({ item, related: getRelatedResources(item) });\n}\nexport const meta: MetaFunction<typeof loader> = ({ data }) => {\n  if (!data) return [];\n  const { item } = data;\n  const title = item.title_tag || item.title;\n  return [\n    { title }, { name: "description", content: item.description },\n    { property: "og:title", content: title }, { property: "og:description", content: item.description }, { property: "og:type", content: "article" }, { property: "og:url", content: item.canonical },\n    { property: "article:published_time", content: item.published_at }, { property: "article:modified_time", content: item.updated_at }, { property: "article:author", content: item.author },\n    { tagName: "link", rel: "canonical", href: item.canonical },\n  ];\n};\nexport default function ResourceArticle() {\n  const { item, related } = useLoaderData<typeof loader>();\n  const showToc = (item.subsection === "guides" || item.subsection === "learn") && item.toc.length > 0;\n  return (\n    <main className="resources-shell">\n      {item.jsonld_blocks.map((block: any, idx: number) => (<script key={idx} type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(block) }} />))}\n      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/">Home</Link> <span>/</span> <Link to="/resources">Resources</Link> <span>/</span> <Link to={\`/resources/\${item.subsection}\`}>{item.subsection_title}</Link> <span>/</span> <span>{item.title}</span></nav>\n      <div className="article-layout">\n        <article className="article-prose">\n          <header><span className="resource-badge">{item.subsection_title}</span><h1>{item.title}</h1><div className="article-meta">By {item.author} · Published {item.published_at} · Updated {item.updated_at}</div></header>\n          <div className="article-body" dangerouslySetInnerHTML={{ __html: item.body_html }} />\n          <section className="resource-cta"><h2>Explore {RESOURCES_SITE.brand_name}</h2><p>{RESOURCES_SITE.one_liner}</p><Link to="/">Get started with {RESOURCES_SITE.brand_name}</Link></section>\n        </article>\n        {showToc && (<aside className="toc-sidebar" aria-label="Table of Contents"><h2>On this page</h2><ul>{item.toc.map((t: any) => <li key={t.id} className={\`toc-l\${t.level}\`}><a href={\`#\${t.id}\`}>{t.text}</a></li>)}</ul></aside>)}\n      </div>\n      {related.length > 0 && (<section className="related-resources"><h2>Related Resources</h2><div className="resource-grid">{related.map((r: any) => (<article key={r.slug} className="resource-card"><span className="resource-badge">{r.subsection_title}</span><h3 className="resource-card-title"><Link to={\`/resources/\${r.subsection}/\${r.slug}\`}>{r.title}</Link></h3><p className="resource-card-excerpt">{r.description}</p><time dateTime={r.published_at}>{r.published_at}</time></article>))}</div></section>)}\n    </main>\n  );\n}\n`
        ),
      ];
    case "plain_html":
    default:
      return [
        makePrFile("resources/resources.css", css),
        ...rendered_pages.map((p) => makePrFile(`${p.route.replace(/^\/+/, "")}/index.html`, p.html)),
      ];
  }
}

export function buildResourceCenterBundle(resourceInput) {
  const dna = resourceInput?.dna;
  if (!dna?.domain) throw new Error("buildResourceCenterBundle requires dna.domain");
  const baseUrl = assertSafePublicDomainUrl(dna.domain);
  const fw = resolveFramework(resourceInput?.framework || "next_js_app_router");
  const articles = resourceInput?.articles || [];
  if (!Array.isArray(articles) || articles.length === 0) {
    throw new Error("buildResourceCenterBundle requires at least one validated article");
  }

  const seen = new Set();
  const normalizedArticles = articles.map((raw) => {
    const subNorm = normalizeSubsectionLenient(raw.subsection);
    const a = {
      ...raw,
      subsection: subNorm,
      section: String(raw.section || "resources").toLowerCase(),
      keywords: raw.keywords || [],
      supports: raw.supports || [],
      embedded_jsonld: raw.embedded_jsonld || [],
    };
    if (!isSafeResourceSlug(a.slug)) {
      throw new Error(`unsafe or invalid resource slug '${a.slug}'`);
    }
    if (!RESOURCE_SUBSECTIONS.some((s) => s.slug === a.subsection)) {
      throw new Error(`invalid subsection '${raw.subsection}'`);
    }
    if (!String(a.title || "").trim() || !String(a.description || "").trim() || !String(a.published_at || "").trim() || !String(a.author || "").trim()) {
      throw new Error(`article '${a.slug}' missing required metadata`);
    }
    const key = `${a.subsection}/${a.slug}`;
    if (seen.has(key)) throw new Error(`duplicate article route '/resources/${key}'`);
    seen.add(key);
    return a;
  });

  const prioRank = (p) => ({ p1: 1, p2: 2, p3: 3 }[String(p || "").toLowerCase()] ?? 9);
  const sorted = [...normalizedArticles].sort(
    (a, b) =>
      prioRank(a.priority) - prioRank(b.priority) ||
      cmpAsc(String(b.published_at), String(a.published_at)) ||
      cmpAsc(a.slug, b.slug)
  );

  const routes_generated = [];
  const rendered_pages = [];

  // 1. Hub /resources
  const hubTitle = `Resources | ${dna.brand_name}`;
  const hubDesc = `Guides, learning resources, comparisons, and product insights from ${dna.brand_name}.`;
  const hubJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: hubTitle,
    description: hubDesc,
    url: `${baseUrl}/resources`,
    publisher: { "@type": "Organization", name: dna.brand_name },
  };
  const hubHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>${escapeTemplateHtml(hubTitle)}</title><meta name="description" content="${escapeTemplateHtml(hubDesc)}" /><link rel="canonical" href="${baseUrl}/resources" /><link rel="stylesheet" href="/resources/resources.css" /><meta property="og:title" content="${escapeTemplateHtml(hubTitle)}" /><meta property="og:description" content="${escapeTemplateHtml(hubDesc)}" /><meta property="og:type" content="website" /><meta property="og:url" content="${baseUrl}/resources" /><script type="application/ld+json">${safeJsonValue(hubJsonLd)}</script></head><body><main class="resources-shell"><nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span>/</span> <span>Resources</span></nav><h1>${escapeTemplateHtml(dna.brand_name)} Resource Center</h1><p>${escapeTemplateHtml(hubDesc)}</p><nav class="section-tabs" aria-label="Resource Sections">${RESOURCE_SUBSECTIONS.map((s) => `<a class="section-tab" href="/resources/${s.slug}">${s.title}</a>`).join("")}</nav><section class="resource-grid">${sorted.map(renderCardHtml).join("")}</section></main></body></html>`;
  routes_generated.push("/resources");
  rendered_pages.push({
    route: "/resources",
    page_kind: "hub",
    subsection: null,
    title: `${dna.brand_name} Resource Center`,
    html: hubHtml,
    jsonld_blocks: [hubJsonLd],
    related_slugs: [],
    toc: [],
  });

  // 2. 4 Section listings
  for (const sub of RESOURCE_SUBSECTIONS) {
    const subItems = sorted.filter((a) => a.subsection === sub.slug);
    const listTitle = `${sub.title} | ${dna.brand_name} Resources`;
    const listJsonLd = {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: listTitle,
      description: sub.description,
      url: `${baseUrl}/resources/${sub.slug}`,
    };
    const listHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>${escapeTemplateHtml(listTitle)}</title><meta name="description" content="${escapeTemplateHtml(sub.description)}" /><link rel="canonical" href="${baseUrl}/resources/${sub.slug}" /><link rel="stylesheet" href="/resources/resources.css" /><meta property="og:title" content="${escapeTemplateHtml(listTitle)}" /><meta property="og:description" content="${escapeTemplateHtml(sub.description)}" /><meta property="og:type" content="website" /><meta property="og:url" content="${baseUrl}/resources/${sub.slug}" /><script type="application/ld+json">${safeJsonValue(listJsonLd)}</script></head><body><main class="resources-shell"><nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span>/</span> <a href="/resources">Resources</a> <span>/</span> <span>${sub.title}</span></nav><h1>${sub.title}</h1><p>${escapeTemplateHtml(sub.description)}</p><p><a href="/resources">Back to Resources</a></p><section class="resource-grid">${subItems.map(renderCardHtml).join("")}</section></main></body></html>`;
    const route = `/resources/${sub.slug}`;
    routes_generated.push(route);
    rendered_pages.push({
      route,
      page_kind: "listing",
      subsection: sub.slug,
      title: sub.title,
      html: listHtml,
      jsonld_blocks: [listJsonLd],
      related_slugs: [],
      toc: [],
    });
  }

  // 3. Articles + clean FrameworkManifestItem list (no target_geo_prompts / raw frontmatter)
  const manifestItems = [];
  for (const a of normalizedArticles) {
    const sub = RESOURCE_SUBSECTIONS.find((s) => s.slug === a.subsection);
    const related = rankRelatedArticles(a, normalizedArticles);
    const route = `/resources/${a.subsection}/${a.slug}`;
    const canonical = `${baseUrl}${route}`;
    const headTitle = a.title_tag || `${a.title} | ${dna.brand_name}`;
    const { html: bodyHtml, toc } = renderMarkdownArticleBody(a.body_markdown);
    const showToc = (a.subsection === "guides" || a.subsection === "learn") && toc.length > 0;
    const tocHtml = showToc
      ? `<aside class="toc-sidebar" aria-label="Table of Contents"><h2>On this page</h2><ul>${toc.map((t) => `<li class="toc-l${t.level}"><a href="#${escapeTemplateHtml(t.id)}">${escapeTemplateHtml(t.text)}</a></li>`).join("")}</ul></aside>`
      : "";
    const modified = a.updated_at || a.published_at;
    const articleJsonLd = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: a.title,
      description: a.description,
      datePublished: a.published_at,
      dateModified: modified,
      author: { "@type": "Person", name: a.author },
      publisher: { "@type": "Organization", name: dna.brand_name },
      mainEntityOfPage: canonical,
    };
    const breadcrumbJsonLd = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${baseUrl}/` },
        { "@type": "ListItem", position: 2, name: "Resources", item: `${baseUrl}/resources` },
        { "@type": "ListItem", position: 3, name: sub.title, item: `${baseUrl}/resources/${sub.slug}` },
        { "@type": "ListItem", position: 4, name: a.title, item: canonical },
      ],
    };
    const jsonld_blocks = [articleJsonLd, breadcrumbJsonLd, ...(a.embedded_jsonld || [])];
    const scripts = jsonld_blocks
      .map((j) => `<script type="application/ld+json">${safeJsonValue(j)}</script>`)
      .join("\n");
    const relatedHtml = related.length
      ? `<section class="related-resources"><h2>Related Resources</h2><div class="resource-grid">${related.map(renderCardHtml).join("")}</div></section>`
      : "";

    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>${escapeTemplateHtml(headTitle)}</title><meta name="description" content="${escapeTemplateHtml(a.description)}" /><link rel="canonical" href="${canonical}" /><link rel="stylesheet" href="/resources/resources.css" /><meta property="og:title" content="${escapeTemplateHtml(headTitle)}" /><meta property="og:description" content="${escapeTemplateHtml(a.description)}" /><meta property="og:type" content="article" /><meta property="og:url" content="${canonical}" /><meta property="article:published_time" content="${escapeTemplateHtml(a.published_at)}" /><meta property="article:modified_time" content="${escapeTemplateHtml(modified)}" /><meta property="article:author" content="${escapeTemplateHtml(a.author)}" />${scripts}</head><body><main class="resources-shell"><nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span>/</span> <a href="/resources">Resources</a> <span>/</span> <a href="/resources/${sub.slug}">${sub.title}</a> <span>/</span> <span>${escapeTemplateHtml(a.title)}</span></nav><div class="article-layout"><article class="article-prose"><header><span class="resource-badge">${sub.title}</span><h1>${escapeTemplateHtml(a.title)}</h1><div class="article-meta">By ${escapeTemplateHtml(a.author)} · Published ${escapeTemplateHtml(a.published_at)} · Updated ${escapeTemplateHtml(modified)}</div></header>${bodyHtml}<section class="resource-cta"><h2>Explore ${escapeTemplateHtml(dna.brand_name)}</h2><p>${escapeTemplateHtml(dna.one_liner)}</p><a href="/">Get started with ${escapeTemplateHtml(dna.brand_name)}</a></section></article>${tocHtml}</div>${relatedHtml}</main></body></html>`;

    const related_slugs = related.map((r) => r.slug);
    routes_generated.push(route);
    rendered_pages.push({
      route,
      page_kind: "article",
      subsection: a.subsection,
      title: a.title,
      html,
      jsonld_blocks,
      related_slugs,
      toc,
    });
    manifestItems.push({
      slug: a.slug,
      title: a.title,
      title_tag: a.title_tag || a.title,
      description: a.description,
      canonical,
      subsection: a.subsection,
      subsection_title: sub.title,
      published_at: a.published_at,
      updated_at: modified,
      author: a.author,
      keywords: a.keywords || [],
      supports: a.supports || [],
      priority: a.priority ?? null,
      body_html: bodyHtml,
      toc,
      related_slugs,
      jsonld_blocks,
    });
  }

  const primaryHex = validatedHexToken(dna.visual_tokens?.primary_hex, "#111827");
  const accentHex = validatedHexToken(dna.visual_tokens?.accent_hex, "#2563eb");
  const surfaceHex = validatedHexToken(dna.visual_tokens?.surface_hex, "#f8fafc");
  const css = [
    `:root {\n  --res-ink: ${primaryHex};\n  --res-accent: ${accentHex};\n  --res-surface: ${surfaceHex};\n}`,
    ".resources-shell { max-width: 1120px; margin: 0 auto; padding: 32px 20px 64px; }",
    ".breadcrumbs { display: flex; flex-wrap: wrap; gap: 8px; font-size: 14px; margin-bottom: 20px; }",
    ".section-tabs { display: flex; flex-wrap: wrap; gap: 10px; margin: 20px 0 28px; }",
    ".resource-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }",
    "@media (max-width: 960px) { .resource-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }",
    "@media (max-width: 640px) { .resource-grid { grid-template-columns: 1fr; } }",
    ".resource-card { border: 1px solid rgba(15,23,42,0.12); border-radius: 10px; padding: 18px; background: var(--res-surface); }",
    ".resource-card-title { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; font-weight: 600; }",
    ".article-layout { display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 36px; align-items: start; }",
    "@media (max-width: 900px) { .article-layout { grid-template-columns: 1fr; } }",
    ".article-prose { max-width: 72ch; font-size: 17px; line-height: 1.7; }",
    ".direct-answer { border-left: 4px solid var(--res-accent); background: var(--res-surface); padding: 16px 20px; font-size: 18px; font-weight: 500; margin: 20px 0; }",
    ".toc-sidebar { position: sticky; top: 24px; padding: 16px; border: 1px solid rgba(15,23,42,0.12); border-radius: 8px; }",
    ".table-scroll { overflow-x: auto; margin: 24px 0; }",
    ".data-table { width: 100%; border-collapse: collapse; }",
    ".data-table th, .data-table td { padding: 10px 14px; border-bottom: 1px solid rgba(15,23,42,0.12); }",
    ".data-table thead th { font-weight: 700; background: var(--res-surface); }",
    ".data-table tbody tr.row-odd { background: var(--res-surface); }",
    ".code-block { overflow-x: auto; padding: 14px 16px; border-radius: 8px; font-family: monospace; }",
    ".faq-question { margin-top: 22px; font-weight: 600; }",
    ".faq-answer { margin: 8px 0 18px; padding-left: 14px; border-left: 2px solid var(--res-accent); }",
    ".resource-cta { margin-top: 40px; padding: 24px; border-radius: 10px; background: var(--res-surface); }",
  ].join("\n");

  const files = generateFrameworkResourceFiles(fw.id, dna, baseUrl, rendered_pages, manifestItems, css);

  const todayIso = new Date().toISOString().slice(0, 10);
  const slugDomain = dna.domain.toLowerCase().replace(/[^a-z0-9]/g, "-");
  const pr_draft = {
    domain: dna.domain,
    framework: fw.id,
    dispatch_mode: "code_pr_draft",
    risk_tier: "tier2_gated_external",
    base_branch: resourceInput?.base_branch || "main",
    head_branch: `marqit/resources-${slugDomain}-${todayIso}`,
    pr_title: `feat(resources): ${fw.label} resource center for ${dna.domain}`,
    pr_body: `## Marqit Resource Center Pull Request (${fw.label})\n\nGenerates ${routes_generated.length} routes.\n`,
    files,
    preview_markdown: `### Resource Center CodePrDraft — ${dna.domain} (${fw.label})`,
    notes: [
      "No competing CSS framework injected.",
      "Zero debug panels or raw YAML frontmatter exposed.",
    ],
  };

  return {
    domain: dna.domain,
    framework: fw.id,
    routes_generated,
    rendered_pages,
    pr_draft,
    checklist_passed: [
      "All content manifests validated with zero missing required fields",
      "/resources hub and 4 section listings generated",
      "Breadcrumbs, TOC on guides/learn, direct-answer, tables, and FAQ styling applied",
      "Up to 3 related cards ranked by supports + shared keywords in same section",
      "Head metadata and JSON-LD injected",
      "Zero competing style systems or debug panels",
    ],
  };
}
