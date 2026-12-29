// Marqit Research, Contracts, GEO Planning & Content Audit Suite (Pure ESM)
// Dual-runtime parity with crates/gtm-seo (Features F1-F5)
// Zero npm dependencies; Web Standard APIs only; strictly in-memory BYOK.

export const KEYWORDS_HEADER = [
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

export const PROMPTS_HEADER = [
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

export const PLAN_HEADER = [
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

export const BRAND_PAGE_GROUPS = [
  { group: "homepage", paths: ["/"] },
  { group: "about", paths: ["/about", "/about-us"] },
  { group: "pricing", paths: ["/pricing"] },
  { group: "product", paths: ["/product", "/features"] },
  { group: "blog", paths: ["/blog"] },
  { group: "customers", paths: ["/customers", "/case-studies"] },
];

export const BRAND_DNA_SECTIONS = [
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

export const AUTOCOMPLETE_SUFFIXES = [
  "",
  " for",
  " vs",
  " best",
  " how to",
  " without",
  " free",
  " alternative",
  " comparison",
  " review",
  " is",
  " can",
  " why",
];

export const BIG_DOMAINS = [
  "nvidia.com",
  "ibm.com",
  "microsoft.com",
  "google.com",
  "deloitte.com",
  "wikipedia.org",
  "amazon.com",
  "forbes.com",
  "techcrunch.com",
  "coinmarketcap.com",
  "coingecko.com",
  "coindesk.com",
];

const KEYWORD_INTENTS = new Set(["informational", "commercial", "research", "transactional"]);
const KEYWORD_PRIORITIES = new Set(["easy_win", "target", "content", "hard"]);
const KEYWORD_SOURCES = new Set([
  "ahrefs",
  "semrush",
  "serpapi",
  "autocomplete",
  "paa",
  "reddit",
  "competitor",
  "manual",
]);
const PROMPT_TIERS = new Set(["buy", "solve", "learn"]);
const PROMPT_CITABILITY = new Set(["high", "medium", "low"]);
const PROMPT_COMPETITION = new Set(["none", "low", "medium", "hard"]);
const PROMPT_PRIORITIES = new Set(["easy_win", "target", "skip"]);
const PROMPT_QUERY_TYPES = new Set([
  "definition",
  "recommendation",
  "comparison",
  "evaluation",
  "how_to",
  "cost",
  "landscape",
  "use_case",
]);
const TARGET_ENGINES = new Set(["chatgpt", "perplexity", "claude", "gemini", "ai_overview"]);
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

const PAYWALL_DOMAINS = ["wsj.com", "ft.com", "bloomberg.com", "economist.com", "hbr.org", "nytimes.com"];
const STOPWORDS = new Set([
  "the", "and", "for", "that", "with", "this", "from", "your", "have", "are", "you", "our",
  "not", "but", "was", "were", "they", "what", "when", "will", "into", "about", "more", "than",
  "also", "been", "their", "them", "can", "all", "study", "report",
]);

// ============================================================================
// SSRF Protection & Redirect-Validating Fetcher
// ============================================================================

export function redactUrlSecrets(input, secret = "") {
  let out = String(input ?? "");
  const trimmed = String(secret || "").trim();
  if (trimmed) {
    out = out.split(trimmed).join("[REDACTED]");
    try {
      const formEncoded = new URLSearchParams([["k", trimmed]]).toString().slice(2);
      if (formEncoded && formEncoded !== trimmed) {
        out = out.split(formEncoded).join("[REDACTED]");
      }
      const uriEncoded = encodeURIComponent(trimmed);
      if (uriEncoded && uriEncoded !== trimmed && uriEncoded !== formEncoded) {
        out = out.split(uriEncoded).join("[REDACTED]");
      }
    } catch {
      // ignore encoding errors
    }
  }
  return out.replace(/(api_key=)[^&\s"'\)]+/gi, "$1[REDACTED]");
}

export function normalizeAndCheckUrl(raw, opts = {}) {
  const allowLoopback = opts.allowLoopbackForTests === true;
  let s = String(raw || "").trim();
  if (!s) return { error: "URL is required", code: "invalid_url" };
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(s)) {
    s = `https://${s}`;
  }
  let u;
  try {
    u = new URL(s);
  } catch {
    return { error: `Invalid URL: ${raw}`, code: "invalid_url" };
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    return { error: "Only http/https URLs are permitted", code: "ssrf_blocked" };
  }
  if (u.username || u.password) {
    return {
      error: "SSRF protection blocked request: credentials in URL not permitted",
      code: "ssrf_blocked",
    };
  }
  const rawHost = u.hostname.toLowerCase();
  const host = rawHost.replace(/\.+$/, "");
  if (!host) {
    return { error: "URL must include a hostname", code: "invalid_url" };
  }

  const isLoopbackHost =
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "[::1]" ||
    host === "::1";

  if (!allowLoopback || !isLoopbackHost) {
    if (u.port && u.port !== "80" && u.port !== "443") {
      return {
        error: `SSRF protection blocked request: non-standard port ${u.port}`,
        code: "ssrf_blocked",
      };
    }
    if (
      !host.includes(".") ||
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host.endsWith(".arpa") ||
      host === "metadata.google.internal"
    ) {
      return {
        error: `SSRF protection blocked request: host '${host}' is non-public`,
        code: "ssrf_blocked",
      };
    }
    const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4) {
      const [a, b, c] = [Number(ipv4[1]), Number(ipv4[2]), Number(ipv4[3])];
      const blocked =
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 100 && b >= 64 && b <= 127) ||
        (a === 192 && b === 0 && c === 0) ||
        (a === 198 && (b === 18 || b === 19)) ||
        a >= 224;
      if (blocked) {
        return {
          error: `SSRF protection blocked request: private/metadata IP ${host}`,
          code: "ssrf_blocked",
        };
      }
    }
    if (host.startsWith("[") || host.includes(":")) {
      return {
        error: `SSRF protection blocked request: literal IPv6 host '${host}'`,
        code: "ssrf_blocked",
      };
    }
  }
  if (rawHost.includes("..")) {
    return {
      error: `Invalid hostname '${rawHost}' with empty DNS label`,
      code: "invalid_url",
    };
  }

  const portPart = u.port ? `:${u.port}` : "";
  const origin = `${u.protocol}//${host}${portPart}`;
  const pathPart = u.pathname || "/";
  const searchPart = u.search || "";
  const domain = host.replace(/^www\./, "");
  return {
    url: `${origin}${pathPart}`,
    search: searchPart,
    fullUrl: `${origin}${pathPart}${searchPart}`,
    domain,
    origin,
  };
}

export async function fetchWithSsrfGuard(rawUrl, opts = {}) {
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== "function") {
    throw new Error("No fetch implementation available");
  }
  const maxRedirects = Number.isFinite(opts.maxRedirects) ? opts.maxRedirects : 5;
  const timeoutMs = Number.isFinite(opts.timeoutMs) ? opts.timeoutMs : 8000;
  const maxBytes = Number.isFinite(opts.maxBytes) ? opts.maxBytes : 1_048_576;
  const headers = {
    "User-Agent": opts.userAgent || "Mozilla/5.0 (compatible; Marqit-Bot/1.0; +https://marqit.si/bot)",
    Accept:
      opts.accept ||
      "text/html,application/xhtml+xml,text/plain,application/json,application/xml;q=0.9,*/*;q=0.8",
    ...(opts.headers || {}),
  };

  let check = normalizeAndCheckUrl(rawUrl, opts);
  if (check.error) {
    const err = new Error(redactUrlSecrets(check.error, opts.redactSecret));
    err.code = check.code;
    throw err;
  }

  const requestedUrl = check.fullUrl;
  let currentUrl = check.fullUrl;

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    let resp;
    try {
      resp = await fetchImpl(currentUrl, {
        method: "GET",
        redirect: "manual",
        headers,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      const sanitized = new Error(redactUrlSecrets(err?.message || String(err), opts.redactSecret));
      if (err?.code) sanitized.code = err.code;
      throw sanitized;
    }

    const status = resp.status;
    const location = resp.headers ? resp.headers.get("location") : null;

    if (status >= 300 && status < 400) {
      if (hop === maxRedirects) {
        const err = new Error("Too many redirects");
        err.code = "crawl_error";
        throw err;
      }
      if (location) {
        let nextRaw;
        try {
          nextRaw = new URL(location, currentUrl).toString();
        } catch {
          const err = new Error(redactUrlSecrets(`Invalid redirect location '${location}'`, opts.redactSecret));
          err.code = "invalid_url";
          throw err;
        }
        const hopCheck = normalizeAndCheckUrl(nextRaw, opts);
        if (hopCheck.error) {
          const err = new Error(redactUrlSecrets(hopCheck.error, opts.redactSecret));
          err.code = hopCheck.code;
          throw err;
        }
        currentUrl = hopCheck.fullUrl;
        continue;
      }
    }

    const contentType = resp.headers ? resp.headers.get("content-type") : null;
    let text = "";
    let truncated = false;
    try {
      if (typeof resp.arrayBuffer === "function") {
        const buf = new Uint8Array(await resp.arrayBuffer());
        if (buf.byteLength > maxBytes) {
          truncated = true;
          text = new TextDecoder("utf-8", { fatal: false }).decode(buf.subarray(0, maxBytes));
        } else {
          text = new TextDecoder("utf-8", { fatal: false }).decode(buf);
        }
      } else if (typeof resp.text === "function") {
        const rawText = await resp.text();
        if (rawText.length > maxBytes) {
          truncated = true;
          text = rawText.slice(0, maxBytes);
        } else {
          text = rawText;
        }
      }
    } catch (err) {
      const sanitized = new Error(redactUrlSecrets(err?.message || String(err), opts.redactSecret));
      if (err?.code) sanitized.code = err.code;
      throw sanitized;
    }

    return {
      ok: status >= 200 && status < 300,
      requestedUrl,
      finalUrl: currentUrl,
      status,
      contentType,
      location,
      text,
      truncated,
    };
  }

  const err = new Error("Redirect loop exhausted");
  err.code = "crawl_error";
  throw err;
}

// ============================================================================
// F1: Strict RFC-4180 CSV Contracts & Ahrefs/Semrush Importer
// ============================================================================

function parseDelimitedRecords(text, delimiter = ",", allowMidfieldQuotes = false) {
  const rows = [];
  let row = [];
  let value = "";
  let inQuotes = false;
  let atFieldStart = true;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        value += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        value += ch;
      }
    } else if (ch === '"') {
      if (atFieldStart) {
        inQuotes = true;
        atFieldStart = false;
      } else if (allowMidfieldQuotes) {
        value += '"';
        atFieldStart = false;
      } else {
        throw new Error("Unexpected quote in unquoted field");
      }
    } else if (ch === delimiter) {
      row.push(value);
      value = "";
      atFieldStart = true;
    } else if (ch === "\n") {
      row.push(value);
      rows.push(row);
      row = [];
      value = "";
      atFieldStart = true;
    } else if (ch === "\r") {
      continue;
    } else {
      value += ch;
      atFieldStart = false;
    }
  }

  if (inQuotes) {
    throw new Error("Unterminated quoted field");
  }
  if (value.length > 0 || row.length > 0) {
    row.push(value);
    rows.push(row);
  }
  return rows;
}

export function parseRfc4180Csv(raw) {
  const trimmed = String(raw ?? "").trimEnd();
  if (trimmed.trimStart().startsWith("```")) {
    throw new Error("output must not be wrapped in a code fence");
  }
  const records = parseDelimitedRecords(trimmed, ",", false);
  if (records.length === 0) {
    throw new Error("CSV is empty");
  }
  const header = records[0];
  if (!header.length || header.every((h) => !h.trim())) {
    throw new Error("CSV header is empty");
  }
  const dataRows = records.slice(1);
  for (let i = 0; i < dataRows.length; i += 1) {
    if (dataRows[i].length !== header.length) {
      throw new Error(`line ${i + 2}: expected ${header.length} fields, found ${dataRows[i].length}`);
    }
  }
  return { header, rows: dataRows };
}

function parseWithHeader(raw, expectedHeader, errors) {
  const trimmed = String(raw ?? "").trimEnd();
  if (trimmed.startsWith("```") || trimmed.trimStart().startsWith("```")) {
    errors.push("output must not be wrapped in a code fence");
    return null;
  }
  let rows;
  try {
    rows = parseDelimitedRecords(trimmed, ",", false);
  } catch (err) {
    errors.push(`CSV parse error: ${err.message}`);
    return null;
  }
  if (rows.length === 0) {
    errors.push("CSV is empty");
    return null;
  }
  const header = rows[0];
  const headerMismatch =
    header.length !== expectedHeader.length ||
    header.some((v, idx) => v !== expectedHeader[idx]);
  if (headerMismatch) {
    errors.push(`header mismatch: expected "${expectedHeader.join(",")}"`);
    return null;
  }
  return rows.slice(1);
}

function wordCount(text) {
  return String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function splitPipe(text) {
  return String(text || "")
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function normalizePromptRef(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/\?/g, "");
}

function escapeCsvField(v) {
  const s = String(v ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function validateKeywordsCsv(raw) {
  const errors = [];
  const dataRows = parseWithHeader(raw, KEYWORDS_HEADER, errors);
  if (dataRows === null) {
    return { valid: false, ok: false, rows: [], errors, warnings: [] };
  }

  const parsedRows = [];
  const seen = new Set();
  const pillarByCluster = new Map();

  for (let i = 0; i < dataRows.length; i += 1) {
    const line = i + 2;
    const row = dataRows[i];
    if (row.length !== 10) {
      errors.push(`line ${line}: expected 10 fields, found ${row.length}`);
      continue;
    }

    const [keyword, volumeStr, kdStr, intent, priority, cluster, isPillarStr, aioStr, source, notes] = row;
    const errBefore = errors.length;

    if (keyword !== keyword.trim() || keyword !== keyword.toLowerCase()) {
      errors.push(`line ${line}: keyword must be lowercase with no surrounding whitespace`);
    }
    const wc = wordCount(keyword);
    if (wc < 1 || wc > 3) {
      errors.push(`line ${line}: keyword must be 1-3 words`);
    }
    const kwKey = keyword.toLowerCase();
    if (seen.has(kwKey)) {
      errors.push(`line ${line}: duplicate keyword "${keyword}"`);
    } else {
      seen.add(kwKey);
    }

    let volume = null;
    if (volumeStr !== "") {
      if (!/^\d+$/.test(volumeStr)) {
        errors.push(`line ${line}: volume must be an integer`);
      } else {
        volume = Number(volumeStr);
        if (volume === 0) {
          errors.push(`line ${line}: keywords with volume=0 must be removed`);
        }
      }
    }

    let kd = null;
    if (kdStr !== "") {
      if (!/^\d+$/.test(kdStr)) {
        errors.push(`line ${line}: kd must be an integer`);
      } else {
        kd = Number(kdStr);
        if (kd < 0 || kd > 100) {
          errors.push(`line ${line}: kd must be between 0 and 100`);
        }
      }
    }

    if (!KEYWORD_INTENTS.has(intent)) {
      errors.push(`line ${line}: intent must be one of ${[...KEYWORD_INTENTS].join(", ")}`);
    }
    if (!KEYWORD_PRIORITIES.has(priority)) {
      errors.push(`line ${line}: priority must be one of ${[...KEYWORD_PRIORITIES].join(", ")}`);
    }
    if (!cluster.trim()) {
      errors.push(`line ${line}: cluster must be non-empty`);
    }
    if (isPillarStr !== "true" && isPillarStr !== "false") {
      errors.push(`line ${line}: is_pillar must be one of true, false`);
    }
    if (aioStr !== "" && aioStr !== "true" && aioStr !== "false") {
      errors.push(`line ${line}: ai_overview_present must be one of , true, false`);
    }
    if (!KEYWORD_SOURCES.has(source)) {
      errors.push(`line ${line}: source must be one of ${[...KEYWORD_SOURCES].join(", ")}`);
    }

    if (cluster.trim()) {
      pillarByCluster.set(cluster, (pillarByCluster.get(cluster) ?? false) || isPillarStr === "true");
    }

    if (errors.length === errBefore) {
      parsedRows.push({
        keyword,
        volume,
        kd,
        intent,
        priority,
        cluster,
        is_pillar: isPillarStr === "true",
        ai_overview_present: aioStr === "" ? null : aioStr === "true",
        source,
        notes,
      });
    }
  }

  if (dataRows.length < 10) {
    errors.push("expected at least 10 data rows");
  }
  for (const [cluster, hasPillar] of pillarByCluster.entries()) {
    if (!hasPillar) {
      errors.push(`cluster "${cluster}" is missing an is_pillar=true row`);
    }
  }

  const valid = errors.length === 0;
  return { valid, ok: valid, rows: valid ? parsedRows : [], errors, warnings: [] };
}

export function validatePromptsCsv(raw) {
  const errors = [];
  const dataRows = parseWithHeader(raw, PROMPTS_HEADER, errors);
  if (dataRows === null) {
    return { valid: false, ok: false, rows: [], errors, warnings: [] };
  }

  const parsedRows = [];
  const seen = new Set();

  for (let i = 0; i < dataRows.length; i += 1) {
    const line = i + 2;
    const row = dataRows[i];
    if (row.length !== 10) {
      errors.push(`line ${line}: expected 10 fields, found ${row.length}`);
      continue;
    }

    const [
      prompt,
      tier,
      citability,
      competition,
      priority,
      queryType,
      cluster,
      targetEnginesStr,
      mechanism,
      notes,
    ] = row;
    const errBefore = errors.length;

    if (wordCount(prompt) < 5) {
      errors.push(`line ${line}: prompt must contain at least 5 words`);
    }
    const pKey = prompt.trim().toLowerCase();
    if (seen.has(pKey)) {
      errors.push(`line ${line}: duplicate prompt "${prompt}"`);
    } else {
      seen.add(pKey);
    }

    if (!PROMPT_TIERS.has(tier)) {
      errors.push(`line ${line}: tier must be one of ${[...PROMPT_TIERS].join(", ")}`);
    }
    if (!PROMPT_CITABILITY.has(citability)) {
      errors.push(`line ${line}: citability must be one of ${[...PROMPT_CITABILITY].join(", ")}`);
    }
    if (!PROMPT_COMPETITION.has(competition)) {
      errors.push(`line ${line}: competition must be one of ${[...PROMPT_COMPETITION].join(", ")}`);
    }
    if (!PROMPT_PRIORITIES.has(priority)) {
      errors.push(`line ${line}: priority must be one of ${[...PROMPT_PRIORITIES].join(", ")}`);
    }
    if (!PROMPT_QUERY_TYPES.has(queryType)) {
      errors.push(`line ${line}: query_type must be one of ${[...PROMPT_QUERY_TYPES].join(", ")}`);
    }
    if (!cluster.trim()) {
      errors.push(`line ${line}: cluster must be non-empty`);
    }

    const engines = splitPipe(targetEnginesStr);
    if (engines.length === 0) {
      errors.push(`line ${line}: target_engines must contain at least one value`);
    } else {
      for (const eng of engines) {
        if (!TARGET_ENGINES.has(eng)) {
          errors.push(`line ${line}: target_engines contains invalid value "${eng}"`);
        }
      }
    }

    const mechNorm = mechanism.trim().toLowerCase();
    if (!mechNorm) {
      errors.push(`line ${line}: brand_mention_mechanism must be non-empty`);
    } else if (["builds awareness", "awareness", "n/a", "none"].includes(mechNorm)) {
      errors.push(`line ${line}: brand_mention_mechanism is too vague`);
    }

    if (errors.length === errBefore) {
      parsedRows.push({
        prompt,
        tier,
        citability,
        competition,
        priority,
        query_type: queryType,
        cluster,
        target_engines: [...new Set(engines)],
        brand_mention_mechanism: mechanism,
        notes,
      });
    }
  }

  if (dataRows.length < 20) {
    errors.push("expected at least 20 data rows");
  }

  const valid = errors.length === 0;
  return { valid, ok: valid, rows: valid ? parsedRows : [], errors, warnings: [] };
}

function resolveKeywordSet(keywordsRef, errors) {
  if (!keywordsRef) return null;
  if (typeof keywordsRef === "string") {
    if (!keywordsRef.trim()) return null;
    try {
      const { rows } = parseRfc4180Csv(keywordsRef);
      return new Set(rows.map((r) => String(r[0] || "").toLowerCase()).filter(Boolean));
    } catch (err) {
      errors.push(`keywords.csv reference could not be parsed: ${err.message}`);
      return new Set();
    }
  }
  if (Array.isArray(keywordsRef)) {
    return new Set(keywordsRef.map((r) => String(r.keyword || r[0] || "").toLowerCase()).filter(Boolean));
  }
  return null;
}

function resolvePromptSet(promptsRef, errors) {
  if (!promptsRef) return null;
  if (typeof promptsRef === "string") {
    if (!promptsRef.trim()) return null;
    try {
      const { rows } = parseRfc4180Csv(promptsRef);
      return new Set(rows.map((r) => normalizePromptRef(r[0] || "")).filter(Boolean));
    } catch (err) {
      errors.push(`prompts.csv reference could not be parsed: ${err.message}`);
      return new Set();
    }
  }
  if (Array.isArray(promptsRef)) {
    return new Set(promptsRef.map((r) => normalizePromptRef(r.prompt || r[0] || "")).filter(Boolean));
  }
  return null;
}

export function validatePlanCsv(raw, keywordsRef = null, promptsRef = null) {
  const errors = [];
  const warnings = [];
  const dataRows = parseWithHeader(raw, PLAN_HEADER, errors);
  if (dataRows === null) {
    return { valid: false, ok: false, rows: [], errors, warnings };
  }

  const keywordSet = resolveKeywordSet(keywordsRef, errors);
  if (!keywordSet) {
    warnings.push("keywords.csv not provided; skipped keyword cross-reference validation");
  }
  const promptSet = resolvePromptSet(promptsRef, errors);
  if (!promptSet) {
    warnings.push("prompts.csv not provided; skipped prompt cross-reference validation");
  }

  const parsedRows = [];
  const seenIds = new Set();
  const seenSlugs = new Set();
  let p1Count = 0;

  for (let i = 0; i < dataRows.length; i += 1) {
    const line = i + 2;
    const row = dataRows[i];
    if (row.length !== 11) {
      errors.push(`line ${line}: expected 11 fields, found ${row.length}`);
      continue;
    }

    const [
      pageId,
      priority,
      pageType,
      section,
      subsection,
      title,
      urlSlug,
      targetKeywordsStr,
      targetPromptsStr,
      requiredSectionsStr,
      whyItMatters,
    ] = row;
    const errBefore = errors.length;

    if (!/^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(pageId)) {
      errors.push(`line ${line}: page_id must be snake_case`);
    } else if (seenIds.has(pageId)) {
      errors.push(`line ${line}: duplicate page_id "${pageId}"`);
    } else {
      seenIds.add(pageId);
    }

    if (!PLAN_PRIORITIES.has(priority)) {
      errors.push(`line ${line}: priority must be one of ${[...PLAN_PRIORITIES].join(", ")}`);
    } else if (priority === "p1") {
      p1Count += 1;
    }

    if (!PLAN_PAGE_TYPES.has(pageType)) {
      errors.push(`line ${line}: page_type must be one of ${[...PLAN_PAGE_TYPES].join(", ")}`);
    }
    if (!PLAN_SECTIONS.has(section)) {
      errors.push(`line ${line}: section must be one of ${[...PLAN_SECTIONS].join(", ")}`);
    }

    if (section === "resources") {
      if (!PLAN_SUBSECTIONS.has(subsection)) {
        errors.push(`line ${line}: subsection must be one of ${[...PLAN_SUBSECTIONS].join(", ")}`);
      }
    } else if (subsection !== "") {
      errors.push(`line ${line}: subsection must be empty unless section=resources`);
    }

    if (!title.trim()) {
      errors.push(`line ${line}: title must be non-empty`);
    }
    if (!urlSlug.startsWith("/")) {
      errors.push(`line ${line}: url_slug must start with /`);
    } else if (seenSlugs.has(urlSlug)) {
      errors.push(`line ${line}: duplicate url_slug "${urlSlug}"`);
    } else {
      seenSlugs.add(urlSlug);
    }

    const reqSections = splitPipe(requiredSectionsStr);
    if (reqSections.length === 0) {
      errors.push(`line ${line}: required_sections must contain at least one value`);
    } else {
      for (const sec of reqSections) {
        if (!PLAN_REQUIRED_SECTIONS.has(sec)) {
          errors.push(`line ${line}: required_sections contains invalid value "${sec}"`);
        }
      }
    }

    if (whyItMatters.trim().length < 15) {
      errors.push(`line ${line}: why_it_matters must be at least 15 characters`);
    }

    const targetKeywords = splitPipe(targetKeywordsStr);
    if (targetKeywords.length === 0) {
      errors.push(`line ${line}: target_keywords must contain at least one keyword`);
    } else if (keywordSet) {
      for (const kw of targetKeywords) {
        if (!keywordSet.has(kw.toLowerCase())) {
          errors.push(`line ${line}: target keyword "${kw}" not found in keywords.csv`);
        }
      }
    }

    const targetPrompts = splitPipe(targetPromptsStr);
    if (targetPrompts.length === 0) {
      errors.push(`line ${line}: target_prompts must contain at least one prompt`);
    } else if (promptSet) {
      for (const pr of targetPrompts) {
        if (!promptSet.has(normalizePromptRef(pr))) {
          errors.push(`line ${line}: target prompt "${pr}" not found in prompts.csv`);
        }
      }
    }

    if (errors.length === errBefore) {
      parsedRows.push({
        page_id: pageId,
        priority,
        page_type: pageType,
        section,
        subsection: section === "resources" ? subsection : "",
        title,
        url_slug: urlSlug,
        target_keywords: targetKeywords,
        target_prompts: targetPrompts,
        required_sections: [...new Set(reqSections)],
        why_it_matters: whyItMatters,
      });
    }
  }

  if (dataRows.length < 5) {
    errors.push("expected at least 5 data rows");
  }
  if (p1Count === 0) {
    errors.push("expected at least one row with priority=p1");
  }

  const valid = errors.length === 0;
  return { valid, ok: valid, rows: valid ? parsedRows : [], errors, warnings };
}

export function renderKeywordsCsv(rows) {
  const lines = [KEYWORDS_HEADER.join(",")];
  for (const r of rows) {
    lines.push(
      [
        escapeCsvField(r.keyword),
        r.volume === null || r.volume === undefined ? "" : String(r.volume),
        r.kd === null || r.kd === undefined ? "" : String(r.kd),
        r.intent,
        r.priority,
        escapeCsvField(r.cluster),
        r.is_pillar ? "true" : "false",
        r.ai_overview_present === null || r.ai_overview_present === undefined
          ? ""
          : r.ai_overview_present
            ? "true"
            : "false",
        r.source,
        escapeCsvField(r.notes || ""),
      ].join(","),
    );
  }
  return lines.join("\n");
}

export function renderPromptsCsv(rows) {
  const lines = [PROMPTS_HEADER.join(",")];
  for (const r of rows) {
    lines.push(
      [
        escapeCsvField(r.prompt),
        r.tier,
        r.citability,
        r.competition,
        r.priority,
        r.query_type,
        escapeCsvField(r.cluster),
        escapeCsvField((r.target_engines || []).join("|")),
        escapeCsvField(r.brand_mention_mechanism),
        escapeCsvField(r.notes || ""),
      ].join(","),
    );
  }
  return lines.join("\n");
}

export function renderPlanCsv(rows) {
  const lines = [PLAN_HEADER.join(",")];
  for (const r of rows) {
    lines.push(
      [
        escapeCsvField(r.page_id),
        r.priority,
        r.page_type,
        r.section,
        escapeCsvField(r.subsection || ""),
        escapeCsvField(r.title),
        escapeCsvField(r.url_slug),
        escapeCsvField((r.target_keywords || []).join("|")),
        escapeCsvField((r.target_prompts || []).join("|")),
        escapeCsvField((r.required_sections || []).join("|")),
        escapeCsvField(r.why_it_matters),
      ].join(","),
    );
  }
  return lines.join("\n");
}

function decodeKeywordBytes(input) {
  if (typeof input === "string") return input;
  const bytes =
    input instanceof Uint8Array
      ? input
      : input instanceof ArrayBuffer
        ? new Uint8Array(input)
        : null;
  if (!bytes || bytes.length === 0) {
    throw new Error("Input CSV bytes are empty");
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder("utf-16le").decode(bytes.subarray(2));
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder("utf-16be").decode(bytes.subarray(2));
  }
  if (bytes.length >= 4 && bytes.length % 2 === 0 && bytes[1] === 0 && bytes[3] === 0) {
    return new TextDecoder("utf-16le").decode(bytes);
  }
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return new TextDecoder("utf-8").decode(bytes.subarray(3));
  }
  return new TextDecoder("utf-8").decode(bytes);
}

export function parseAhrefsOrSemrushCsv(input) {
  const text = decodeKeywordBytes(input).trim();
  if (!text) throw new Error("Imported keyword file is empty");
  const firstLine = text.split(/\r?\n/)[0] || "";
  const tabs = (firstLine.match(/\t/g) || []).length;
  const commas = (firstLine.match(/,/g) || []).length;
  const delimiter = tabs > 0 && tabs >= commas ? "\t" : ",";

  const records = parseDelimitedRecords(text, delimiter, true);
  if (!records.length) throw new Error("Imported keyword file has no header");
  const headers = records[0].map((h) => h.replace(/^\uFEFF/, "").trim().toLowerCase());

  const findCol = (aliases) => headers.findIndex((h) => aliases.includes(h));
  const kwCol = findCol(["keyword", "keywords", "query"]);
  if (kwCol < 0) throw new Error("Missing Keyword column in Ahrefs/Semrush export");
  const volCol = findCol(["volume", "search volume"]);
  const kdCol = findCol(["difficulty", "kd", "keyword difficulty", "keyword difficulty (kd %)"]);
  const cpcCol = findCol(["cpc", "cpc (usd)"]);
  const intentCol = findCol(["intent"]);
  const serpCol = findCol(["serp features"]);

  const source =
    intentCol >= 0 || serpCol >= 0 || headers.includes("search volume") ? "semrush" : "ahrefs";

  const out = [];
  const seen = new Set();
  for (const row of records.slice(1)) {
    if (row.length <= kwCol) continue;
    const keyword = String(row[kwCol] || "")
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase();
    if (!keyword) continue;

    let volume = null;
    if (volCol >= 0 && row[volCol] !== undefined) {
      const cleaned = String(row[volCol]).trim().replace(/,/g, "");
      if (cleaned && cleaned !== "-") {
        const parsed = Number(cleaned);
        if (Number.isFinite(parsed)) volume = Math.round(parsed);
      }
    }
    if (volume === 0) continue;
    if (seen.has(keyword)) continue;
    seen.add(keyword);

    let kd = null;
    if (kdCol >= 0 && row[kdCol] !== undefined) {
      const cleaned = String(row[kdCol]).trim().replace(/%$/, "");
      if (cleaned && cleaned !== "-") {
        const parsed = Number(cleaned);
        if (Number.isFinite(parsed)) kd = Math.max(0, Math.min(100, Math.round(parsed)));
      }
    }

    let cpc = null;
    if (cpcCol >= 0 && row[cpcCol] !== undefined) {
      const cleaned = String(row[cpcCol]).trim().replace(/^\$/, "");
      if (cleaned && cleaned !== "-") {
        const parsed = Number(cleaned);
        if (Number.isFinite(parsed)) cpc = parsed;
      }
    }

    const intent =
      intentCol >= 0 && row[intentCol] ? String(row[intentCol]).trim().toLowerCase() : null;
    const ai_overview_present =
      serpCol >= 0 && row[serpCol] !== undefined
        ? String(row[serpCol]).toLowerCase().includes("ai overview")
        : null;

    out.push({ keyword, volume, kd, cpc, intent, ai_overview_present, source });
  }
  return out;
}

// ============================================================================
// F2: research-brand (6-Page SSRF Crawl, 7 Search Queries, 12-Sec brand_dna.md)
// ============================================================================

function capitalizeBrand(domain) {
  const stem = String(domain || "brand").split(".")[0] || "brand";
  return stem.charAt(0).toUpperCase() + stem.slice(1);
}

function inferCategory(hint) {
  const lower = String(hint || "").toLowerCase();
  if (/(api|sdk|developer|cli|github)/.test(lower)) return "Developer Tools";
  if (/(ecommerce|shopify|store|checkout)/.test(lower)) return "E-Commerce Software";
  if (/(agency|consulting)/.test(lower)) return "B2B Marketing Agency";
  if (/(geo|aeo|ai visibility)/.test(lower)) return "AI Visibility & GEO";
  return "B2B SaaS";
}

export function buildBrandResearchPlan(rawUrl, oneLinerHint = "", opts = {}) {
  const chk = normalizeAndCheckUrl(rawUrl, opts);
  if (chk.error) {
    const err = new Error(chk.error);
    err.code = chk.code;
    throw err;
  }
  const brandName = capitalizeBrand(chk.domain);
  const category = inferCategory(oneLinerHint || chk.domain);
  return {
    brandName,
    domain: chk.domain,
    targetUrl: chk.fullUrl,
    crawlPageGroups: BRAND_PAGE_GROUPS.map((g) => [...g.paths]),
    searchQueries: [
      { purpose: "Product descriptions from third parties", query: `"${brandName}" what is` },
      {
        purpose: "Funding, stage, and team",
        query: `"${brandName}" site:crunchbase.com OR site:ycombinator.com OR site:pitchbook.com`,
      },
      { purpose: "Company page and headcount", query: `"${brandName}" site:linkedin.com/company` },
      {
        purpose: "App store and review listings",
        query: `"${brandName}" site:apps.apple.com OR site:play.google.com OR g2.com`,
      },
      {
        purpose: "How users and reviewers describe it",
        query: `"${brandName}" review OR alternative`,
      },
      { purpose: "Head-to-head competitor comparisons", query: `"${brandName}" vs` },
      { purpose: "Landscape context", query: `${category} tools 2026` },
    ],
    fallbackQueries: [
      { purpose: "Competitor discovery fallback (alternatives)", query: `${category} alternatives` },
      { purpose: "Competitor discovery fallback (comparison)", query: `${category} comparison` },
    ],
    requiredSections: [...BRAND_DNA_SECTIONS],
  };
}

function stripHtmlVisible(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractPageSignals(html, pageUrl) {
  const src = String(html || "");
  const titleM = src.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleM ? stripHtmlVisible(titleM[1]) : null;
  const descM =
    src.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
    src.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
  const metaDescription = descM ? descM[1].trim() : null;
  const headings = [];
  for (const lvl of [1, 2, 3]) {
    for (const m of src.matchAll(new RegExp(`<h${lvl}[^>]*>([\\s\\S]*?)<\\/h${lvl}>`, "gi"))) {
      const txt = stripHtmlVisible(m[1]);
      if (txt) headings.push([lvl, txt]);
    }
  }
  const socialLinks = [];
  for (const m of src.matchAll(/href=["']([^"'#]+)["']/gi)) {
    const href = m[1].trim();
    if (/(linkedin\.com|x\.com\/|twitter\.com\/|github\.com\/|youtube\.com\/|discord\.|tiktok\.com|apps\.apple\.com|play\.google\.com)/i.test(href)) {
      try {
        socialLinks.push(new URL(href, pageUrl).toString());
      } catch {
        // ignore invalid href
      }
    }
  }
  const jsonldTypes = [];
  for (const m of src.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(m[1].trim());
      const nodes = Array.isArray(parsed["@graph"]) ? parsed["@graph"] : [parsed];
      for (const n of nodes) {
        if (n && n["@type"]) jsonldTypes.push(String(n["@type"]));
      }
    } catch {
      // ignore invalid JSON-LD
    }
  }
  const visibleText = stripHtmlVisible(src);
  return { title, metaDescription, headings, socialLinks, jsonldTypes, visibleText };
}

export async function researchBrandFromSite(rawUrl, opts = {}) {
  const chk = normalizeAndCheckUrl(rawUrl, opts);
  if (chk.error) {
    const err = new Error(chk.error);
    err.code = chk.code;
    throw err;
  }

  const attemptedUrls = [];
  const pages = [];
  let liveFetched = false;
  let fetchNote = null;
  let finalOrigin = chk.origin;
  let finalUrl = chk.fullUrl;

  try {
    const homeRes = await fetchWithSsrfGuard(chk.fullUrl, opts);
    attemptedUrls.push([homeRes.finalUrl, homeRes.status]);
    liveFetched = true;
    finalUrl = homeRes.finalUrl;
    finalOrigin = new URL(homeRes.finalUrl).origin;
    pages.push({ group: "homepage", path: "/", ...extractPageSignals(homeRes.text, homeRes.finalUrl) });
  } catch (err) {
    if (err.code === "ssrf_blocked" || err.code === "invalid_url") throw err;
    attemptedUrls.push([chk.fullUrl, 0]);
    fetchNote = `Live fetch degraded (${err.message}); synthesized structural baseline for ${chk.domain}.`;
    pages.push({
      group: "homepage",
      path: "/",
      title: chk.domain,
      metaDescription: null,
      headings: [[1, chk.domain]],
      socialLinks: [],
      jsonldTypes: [],
      visibleText: chk.domain,
    });
  }

  let llmsTxtPresent = false;
  if (liveFetched) {
    for (const grp of BRAND_PAGE_GROUPS.slice(1)) {
      for (const p of grp.paths) {
        const target = `${finalOrigin}${p}`;
        try {
          const res = await fetchWithSsrfGuard(target, opts);
          attemptedUrls.push([target, res.status]);
          if (res.ok) {
            pages.push({ group: grp.group, path: p, ...extractPageSignals(res.text, res.finalUrl) });
            break;
          }
        } catch (err) {
          if (err.code === "ssrf_blocked" || err.code === "invalid_url") throw err;
          attemptedUrls.push([target, 0]);
        }
      }
    }
    try {
      const llms = await fetchWithSsrfGuard(`${finalOrigin}/llms.txt`, opts);
      if (llms.ok && llms.text.trim() && !/^\s*<!doctype|^\s*<html/i.test(llms.text)) {
        llmsTxtPresent = true;
      }
    } catch {
      // ignore optional llms.txt failure
    }
  }

  const hp = pages[0];
  const brandName =
    (hp.title ? hp.title.split(/[—|\-:]/)[0].trim().slice(0, 40) : "") || capitalizeBrand(chk.domain);
  const allText = pages.map((p) => p.visibleText).join("\n");
  const category = inferCategory(
    `${chk.domain} ${hp.title || ""} ${hp.metaDescription || ""} ${opts.oneLinerHint || ""} ${allText.slice(0, 500)}`,
  );
  const oneLiner =
    hp.metaDescription ||
    (opts.oneLinerHint ? String(opts.oneLinerHint).trim() : "") ||
    (hp.headings.find(([lvl]) => lvl === 1)?.[1] || `${brandName} (${chk.domain}) platform.`);

  const foundedM = allText.match(/\bfounded\s+(?:in\s+)?(19\d{2}|20[0-2]\d)\b/i);
  const founded = foundedM ? foundedM[1] : "Not disclosed";
  const funding = /(?:series\s+[a-d]|seed\s+round)/i.test(allText)
    ? "Mentioned on site (exact amount not disclosed)"
    : "Not disclosed";

  const pricingPage = pages.find((p) => p.group === "pricing");
  const pricingCorpus = pricingPage ? pricingPage.visibleText : allText;
  const priceMatches = [
    ...pricingCorpus.matchAll(/(?:[$€£]\s?\d[\d,]*(?:\.\d{2})?(?:\s*\/\s*(?:mo|month|yr|year|seat))?|free\s+tier|free\s+trial|freemium|enterprise\s+plan)/gi),
  ]
    .map((m) => m[0].trim())
    .slice(0, 4);
  const pricing = priceMatches.length
    ? `Observed pricing signals (${pricingPage ? pricingPage.path : "homepage"}): ${priceMatches.join(", ")}`
    : "Not disclosed";

  const competitorPresetsByCategory =
    category === "Developer Tools"
      ? [
          {
            name: "Vercel",
            url: "https://vercel.com",
            oneLiner: "Frontend cloud and developer deployment platform",
            overlap: "Developer workflow & deployment speed",
            differentiator: "Broad hosting ecosystem vs specialized product depth",
          },
          {
            name: "PostHog",
            url: "https://posthog.com",
            oneLiner: "Open-source product analytics and feature flags suite",
            overlap: "Engineering-led self-serve growth telemetry",
            differentiator: "Wide telemetry bundle vs focused core capability",
          },
          {
            name: "Linear",
            url: "https://linear.app",
            oneLiner: "High-velocity product planning and issue tracking tool",
            overlap: "Modern B2B engineering team buyer",
            differentiator: "Project execution vs GTM/product workflow",
          },
          {
            name: "Supabase",
            url: "https://supabase.com",
            oneLiner: "Postgres developer platform with auth and edge functions",
            overlap: "Technical builders seeking fast setup",
            differentiator: "Database infrastructure breadth",
          },
        ]
      : category === "E-Commerce Software"
        ? [
            {
              name: "Shopify",
              url: "https://shopify.com",
              oneLiner: "Global commerce platform and storefront builder",
              overlap: "Merchant storefront conversion & checkout",
              differentiator: "Massive app marketplace vs niche focus",
            },
            {
              name: "Klaviyo",
              url: "https://klaviyo.com",
              oneLiner: "E-commerce email and SMS retention automation",
              overlap: "DTC customer lifecycle revenue",
              differentiator: "Deep CRM retention vs acquisition/merchandising",
            },
            {
              name: "Gorgias",
              url: "https://gorgias.com",
              oneLiner: "Helpdesk and conversational support for online stores",
              overlap: "Conversion-minded DTC operators",
              differentiator: "Post-purchase support specialization",
            },
            {
              name: "BigCommerce",
              url: "https://bigcommerce.com",
              oneLiner: "Open SaaS e-commerce platform for growing and enterprise brands",
              overlap: "Scalable multi-channel storefront and checkout",
              differentiator: "Headless API flexibility vs app-store ecosystem",
            },
            {
              name: "Yotpo",
              url: "https://yotpo.com",
              oneLiner: "E-commerce retention marketing platform for reviews, loyalty, and SMS",
              overlap: "DTC customer reviews, loyalty, and retention conversion",
              differentiator: "UGC reviews and loyalty depth vs full commerce core",
            },
          ]
        : [
            {
              name: "Semrush",
              url: "https://semrush.com",
              oneLiner: "All-in-one SEO, competitive research, and content suite",
              overlap: "Search visibility, keyword intelligence, and site audits",
              differentiator: "Legacy SEO depth and large historical database",
            },
            {
              name: "Ahrefs",
              url: "https://ahrefs.com",
              oneLiner: "Backlink index, keyword explorer, and rank tracking tool",
              overlap: "Organic search research and content gap discovery",
              differentiator: "Deepest backlink crawl index",
            },
            {
              name: "Profound",
              url: "https://tryprofound.com",
              oneLiner: "Enterprise AI answer engine visibility and citation tracker",
              overlap: "Tracking brand mentions across ChatGPT and Perplexity",
              differentiator: "Enterprise reporting focus at premium price tiers",
            },
            {
              name: "Otterly AI",
              url: "https://otterly.ai",
              oneLiner: "Automated AI search monitoring across LLMs and Overviews",
              overlap: "Prompt tracking and brand citation visibility",
              differentiator: "Lightweight monitoring without full execution stack",
            },
          ];
  const competitors = competitorPresetsByCategory
    .filter((c) => !c.url.toLowerCase().includes(chk.domain))
    .slice(0, 4);

  const keyFeatures = [];
  for (const p of pages) {
    for (const [lvl, txt] of p.headings) {
      if ((lvl === 2 || lvl === 3) && txt.length >= 8 && txt.length <= 80) {
        if (!keyFeatures.some(([k]) => k === txt)) {
          keyFeatures.push([txt, `Observed on ${p.path} (${p.group})`]);
        }
      }
      if (keyFeatures.length >= 8) break;
    }
    if (keyFeatures.length >= 8) break;
  }
  if (!keyFeatures.length) {
    keyFeatures.push([oneLiner, "Primary value proposition"]);
  }

  const allSocial = pages.flatMap((p) => p.socialLinks);
  const findSocial = (needles) =>
    allSocial.find((u) => needles.some((n) => u.toLowerCase().includes(n))) || "Not found";

  const proofMatches = [
    ...allText.matchAll(/(\d[\d,]*(?:\+|x|%)\s+(?:teams|companies|customers|brands|users|enterprises|reviews|rating)|trusted\s+by\s+[^.!?\n]{4,60}|rated\s+\d(?:\.\d)?\s*(?:\/\s*5|stars))/gi),
  ]
    .map((m) => m[0].trim())
    .slice(0, 4);
  const socialProof = proofMatches.length ? proofMatches : ["Not found on crawled pages"];

  const hasGroup = (g) => pages.some((p) => p.group === g);
  const contentGaps = [];
  if (!hasGroup("pricing") || pricing === "Not disclosed") {
    contentGaps.push(
      "Missing transparent pricing page/tiers — AI assistants skip brands without clear pricing when answering cost and comparison queries.",
    );
  }
  if (!hasGroup("customers")) {
    contentGaps.push(
      "Missing /customers or /case-studies proof hub — third-party proof and named outcomes drive LLM recommendation confidence.",
    );
  }
  if (!hasGroup("blog")) {
    contentGaps.push(
      "No active /blog or educational resource hub detected — limits topical authority for informational and how-to citations.",
    );
  }
  if (!llmsTxtPresent) {
    contentGaps.push(
      "Missing /llms.txt machine-readable site index — AI agents lack a curated map of canonical product and documentation pages.",
    );
  }
  if (!hp.jsonldTypes.length) {
    contentGaps.push(
      "No structured JSON-LD schema on homepage — adding Organization, SoftwareApplication, and FAQPage schema improves entity grounding.",
    );
  }
  if (!contentGaps.length) {
    contentGaps.push(
      "Add dedicated comparison pages (/resources/comparisons/*) targeting high-intent '[Brand] vs [Competitor]' buyer prompts.",
    );
  }

  const rawNotes = [
    `Live fetched: ${liveFetched} | llms.txt: ${llmsTxtPresent}`,
    ...(fetchNote ? [`Fetch note: ${fetchNote}`] : []),
    ...attemptedUrls.map(([u, st]) => `Crawled ${u} -> HTTP ${st}`),
  ];

  const brandDna = {
    brandName,
    domain: chk.domain,
    oneLiner,
    category,
    icpSummary: "Lean B2B founders and growth operators",
    valueProps: keyFeatures.map(([k]) => k).slice(0, 4),
    bannedTerms: ["delve", "unleash", "supercharge", "game-changing", "revolutionary", "seamless"],
    competitors: competitors.map((c, idx) => ({
      name: c.name,
      domain: c.url.replace(/^https?:\/\//, ""),
      tier: idx < 2 ? "direct" : "secondary",
    })),
    verifiedClaims: [],
  };

  const document = {
    brandName,
    website: finalUrl,
    oneLiner,
    category,
    stage: "Unknown",
    funding,
    founded,
    team: "Not disclosed",
    whatItDoes: `${brandName} (${category}) serves ${brandDna.icpSummary} by providing ${oneLiner}.`,
    keyFeatures,
    targetCustomers: [
      `Primary ICP: ${brandDna.icpSummary}`,
      `Secondary buyers: Growth and technical evaluators comparing ${category} solutions`,
    ],
    pricing,
    competitors,
    differentiators: [...brandDna.valueProps.slice(0, 3)],
    tone: "Direct, evidence-led, builder-peer clarity",
    languagePatterns: "Not found",
    positioning: `Specialist in ${category}`,
    socialProof,
    linkedinUrl: findSocial(["linkedin.com"]),
    twitterUrl: findSocial(["x.com/", "twitter.com/"]),
    appStoreUrl: findSocial(["apps.apple.com", "play.google.com"]),
    blogUrl: pages.find((p) => p.group === "blog") ? `${finalOrigin}/blog` : "Not found",
    otherPresence: (() => {
      const otherLinks = allSocial
        .filter((u) => {
          const l = u.toLowerCase();
          return (
            l.includes("github.com") ||
            l.includes("youtube.com") ||
            l.includes("discord.") ||
            l.includes("tiktok.com")
          );
        })
        .slice(0, 3);
      return otherLinks.length ? otherLinks.join(", ") : "Not found";
    })(),
    contentGaps,
    rawNotes,
  };

  return {
    brandDna,
    document,
    brandDnaMarkdown: renderBrandDnaMarkdown(document),
  };
}

export function renderBrandDnaMarkdown(doc) {
  const lines = [
    `# Brand DNA — ${doc.brandName}`,
    "",
    "## Overview",
    `- **Website:** ${doc.website}`,
    `- **One-liner:** ${doc.oneLiner}`,
    `- **Category:** ${doc.category}`,
    `- **Stage:** ${doc.stage}`,
    `- **Funding:** ${doc.funding}`,
    `- **Founded:** ${doc.founded}`,
    `- **Team:** ${doc.team}`,
    "",
    "## What It Does",
    doc.whatItDoes,
    "",
    "## Key Features",
    ...doc.keyFeatures.slice(0, 8).map(([f, d], i) => `${i + 1}. **${f}** — ${d}`),
    "",
    "## Target Customer",
    ...doc.targetCustomers.slice(0, 3).map((t) => `- ${t}`),
    "",
    "## Pricing",
    doc.pricing,
    "",
    "## Competitors",
    "| Competitor | What They Do | Overlap | Their Edge |",
    "|-----------|-------------|---------|-----------|",
    ...doc.competitors.map((c) => `| ${c.name} | ${c.oneLiner} | ${c.overlap} | ${c.differentiator} |`),
    "",
    "## Differentiators",
    ...doc.differentiators.map((d) => `- ${d}`),
    "",
    "## Brand Voice",
    `- **Tone:** ${doc.tone}`,
    `- **Language patterns:** ${doc.languagePatterns || "Not found"}`,
    `- **Positioning:** ${doc.positioning}`,
    "",
    "## Social Proof",
    ...doc.socialProof.map((s) => `- ${s}`),
    "",
    "## Online Presence",
    `- **LinkedIn:** ${doc.linkedinUrl}`,
    `- **Twitter/X:** ${doc.twitterUrl}`,
    `- **App Store:** ${doc.appStoreUrl}`,
    `- **Blog:** ${doc.blogUrl}`,
    `- **Other:** ${doc.otherPresence}`,
    "",
    "## Content Gaps",
    ...doc.contentGaps.map((g) => `- ${g}`),
    "",
    "## Raw Notes",
    ...doc.rawNotes.map((n) => `- ${n}`),
  ];
  return lines.join("\n");
}

// ============================================================================
// F3: research-keywords, keyword-explorer & serp-analyzer
// ============================================================================

export function discoverKeywordsPlan(brandDna, seeds = [], competitors = []) {
  const effectiveSeeds = seeds
    .map((s) => String(s || "").trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 5);
  if (!effectiveSeeds.length) {
    effectiveSeeds.push(String(brandDna?.category || "software").toLowerCase());
    if (brandDna?.brandName) effectiveSeeds.push(String(brandDna.brandName).toLowerCase());
  }
  const primary = effectiveSeeds[0];
  const autocompletePatterns = [
    primary,
    `${primary} for`,
    `${primary} vs`,
    `${primary} best`,
    `${primary} how to`,
    `${primary} without`,
    `best ${primary} for teams`,
  ];
  const aiCitationQueries = [
    `what is the best ${primary}`,
    `${primary} comparison 2026`,
    `how does ${primary} work`,
    `${String(brandDna?.category || primary).toLowerCase()} pros and cons`,
  ];
  const seoTargetKeywords = [];
  const blogTopics = [];
  for (const cand of [...autocompletePatterns, ...aiCitationQueries]) {
    const words = cand.split(/\s+/).filter(Boolean);
    if (words.length <= 3) {
      seoTargetKeywords.push(cand);
    } else {
      blogTopics.push(cand);
      const core = words.slice(0, 3).join(" ");
      if (!seoTargetKeywords.includes(core)) seoTargetKeywords.push(core);
    }
  }
  const compList = competitors.length
    ? competitors
    : (brandDna?.competitors || []).map((c) => c.domain || c.name);
  return {
    brandName: brandDna?.brandName || "Brand",
    phases: [
      "brand_intelligence",
      "discovery_6_methods",
      "validation_pruning",
      "intent_priority_clustering",
      "csv_emission",
    ],
    discoveryMethods: ["autocomplete", "people_also_ask", "reddit", "competitor_site", "problem_question", "ai_citation"],
    seeds: effectiveSeeds,
    autocompletePatterns,
    redditQueries: [
      `site:reddit.com ${primary} recommendation`,
      `site:reddit.com best ${primary} 2026`,
      `site:reddit.com ${primary} vs`,
      `${primary} reddit review`,
    ],
    competitorQueries: compList.slice(0, 3).flatMap((c) => [`site:${c} blog`, `${c} alternative`]),
    aiCitationQueries,
    seoTargetKeywords,
    blogTopics,
    kdPriorityRules: [
      { kdRange: "0-15", priority: "easy_win" },
      { kdRange: "16-50", priority: "target" },
      { kdRange: "broad/tangential", priority: "content" },
      { kdRange: "51-100", priority: "hard" },
    ],
  };
}

export function buildGoogleSuggestUrl(query, opts = {}) {
  const base = opts.baseUrl || "https://www.google.com/complete/search";
  const u = new URL(base);
  u.searchParams.set("q", String(query || ""));
  u.searchParams.set("client", "firefox");
  u.searchParams.set("gl", opts.gl || "us");
  u.searchParams.set("hl", opts.hl || "en");
  const chk = normalizeAndCheckUrl(u.toString(), opts);
  if (chk.error) {
    const err = new Error(chk.error);
    err.code = chk.code;
    throw err;
  }
  return chk.fullUrl;
}

export function buildSerpapiUrl(params, apiKey, opts = {}) {
  const key = String(apiKey || "").trim();
  if (!key) {
    const err = new Error("BYOK serpapiKey is required for SerpAPI queries");
    err.code = "validation_error";
    throw err;
  }
  const base = opts.baseUrl || "https://serpapi.com/search.json";
  let u;
  try {
    u = new URL(base);
  } catch (e) {
    const err = new Error(redactUrlSecrets(`Invalid SerpAPI base URL: ${e?.message || e}`, key));
    err.code = "invalid_url";
    throw err;
  }
  for (const [k, v] of Object.entries(params || {})) {
    u.searchParams.set(k, String(v));
  }
  u.searchParams.set("api_key", key);
  const chk = normalizeAndCheckUrl(u.toString(), opts);
  if (chk.error) {
    const err = new Error(redactUrlSecrets(chk.error, key));
    err.code = chk.code;
    throw err;
  }
  return chk.fullUrl;
}

export async function runKeywordExplorer(opts = {}) {
  const seeds = (opts.seeds || []).map((s) => String(s || "").trim()).filter(Boolean);
  if (!seeds.length) {
    const err = new Error("At least one seed keyword is required");
    err.code = "validation_error";
    throw err;
  }
  const gl = opts.gl || "us";
  const hl = opts.hl || "en";
  const depth = opts.depth || "normal";
  const sliceCount = depth === "quick" ? 5 : depth === "deep" ? 13 : 9;
  const suffixes = AUTOCOMPLETE_SUFFIXES.slice(0, sliceCount);
  const activeKey = String(opts.serpapiKey || "").trim();

  const keywordMap = new Map();
  const peopleAlsoAsk = [];
  const relatedSearches = [];
  const serpFeatures = {};
  const queriesWithAIOverview = [];

  if (activeKey) {
    const serpFetchOpts = { ...opts, redactSecret: activeKey };
    for (const seed of seeds) {
      for (const suffix of suffixes) {
        const query = `${seed}${suffix}`.trim();
        const url = buildSerpapiUrl(
          { engine: "google_autocomplete", q: query, gl, hl },
          activeKey,
          { ...opts, baseUrl: opts.serpapiBase },
        );
        try {
          const resp = await fetchWithSsrfGuard(url, serpFetchOpts);
          if (resp.ok) {
            const data = JSON.parse(resp.text);
            for (const item of data.suggestions || []) {
              const kw = String(item.value || "").trim();
              if (kw && !keywordMap.has(kw.toLowerCase())) {
                keywordMap.set(kw.toLowerCase(), {
                  keyword: kw,
                  source: "autocomplete",
                  query,
                  seed,
                });
              }
            }
          }
        } catch (err) {
          if (err.code === "ssrf_blocked" || err.code === "invalid_url") {
            const sanitized = new Error(redactUrlSecrets(err?.message || String(err), activeKey));
            sanitized.code = err.code;
            throw sanitized;
          }
        }
      }

      const serpQueries = [seed, `best ${seed}`, `what is ${seed}`];
      if (depth === "normal" || depth === "deep") {
        serpQueries.push(`${seed} vs`, `how does ${seed} work`);
      }
      if (depth === "deep") {
        serpQueries.push(`${seed} comparison 2026`, `is ${seed} worth it`);
      }

      for (const sq of serpQueries) {
        const url = buildSerpapiUrl(
          { engine: "google", q: sq, gl, hl, num: "10" },
          activeKey,
          { ...opts, baseUrl: opts.serpapiBase },
        );
        try {
          const resp = await fetchWithSsrfGuard(url, serpFetchOpts);
          if (resp.ok) {
            const data = JSON.parse(resp.text);
            const feats = [];
            if (data.ai_overview) {
              feats.push("ai_overview");
              queriesWithAIOverview.push(sq);
            }
            if (data.answer_box) feats.push("featured_snippet");
            if (data.knowledge_graph) feats.push("knowledge_graph");
            if (Array.isArray(data.related_questions) && data.related_questions.length) {
              feats.push("people_also_ask");
              for (const pq of data.related_questions) {
                const question = String(pq.question || "").trim();
                if (!question) continue;
                peopleAlsoAsk.push({
                  question,
                  snippet: String(pq.snippet || ""),
                  source: String(pq.source?.name || ""),
                  link: String(pq.link || ""),
                  fromQuery: sq,
                });
                if (!keywordMap.has(question.toLowerCase())) {
                  keywordMap.set(question.toLowerCase(), {
                    keyword: question,
                    source: "people_also_ask",
                    query: sq,
                    seed,
                  });
                }
              }
            }
            if (data.top_stories) feats.push("top_stories");
            if (Array.isArray(data.video_results) && data.video_results.length) feats.push("video_results");
            if (Array.isArray(data.shopping_results) && data.shopping_results.length) feats.push("shopping");
            if (data.local_results) feats.push("local_pack");
            for (const rs of data.related_searches || []) {
              const rq = String(rs.query || "").trim();
              if (!rq) continue;
              relatedSearches.push({ query: rq, fromQuery: sq });
              if (!keywordMap.has(rq.toLowerCase())) {
                keywordMap.set(rq.toLowerCase(), {
                  keyword: rq,
                  source: "related_search",
                  query: sq,
                  seed,
                });
              }
            }
            serpFeatures[sq] = feats;
          }
        } catch (err) {
          if (err.code === "ssrf_blocked" || err.code === "invalid_url") {
            const sanitized = new Error(redactUrlSecrets(err?.message || String(err), activeKey));
            sanitized.code = err.code;
            throw sanitized;
          }
        }
      }
    }

    const keywords = [...keywordMap.values()];
    return {
      meta: {
        generated: new Date().toISOString(),
        mode: "serpapi",
        totalKeywords: keywords.length,
        paaCount: peopleAlsoAsk.length,
        relatedSearchCount: relatedSearches.length,
        queriesWithAIOverview,
      },
      keywords,
      peopleAlsoAsk,
      relatedSearches,
      serpFeatures,
    };
  }

  // Keyless Free Mode (Google Suggest)
  for (const seed of seeds) {
    for (const suffix of suffixes) {
      const query = `${seed}${suffix}`.trim();
      const url = buildGoogleSuggestUrl(query, {
        ...opts,
        gl,
        hl,
        baseUrl: opts.googleSuggestBase,
      });
      try {
        const resp = await fetchWithSsrfGuard(url, opts);
        if (resp.ok) {
          const parsed = JSON.parse(resp.text);
          const suggestions = Array.isArray(parsed?.[1]) ? parsed[1] : [];
          for (const s of suggestions) {
            const clean = String(s || "").trim();
            if (clean && !keywordMap.has(clean.toLowerCase())) {
              keywordMap.set(clean.toLowerCase(), {
                keyword: clean,
                source: "autocomplete",
                query,
                seed,
              });
            }
          }
        }
      } catch (err) {
        if (err.code === "ssrf_blocked" || err.code === "invalid_url") throw err;
      }
    }
    if (depth === "deep") {
      for (const ch of "abcdefghijklmnopqrstuvwxyz") {
        const query = `${seed} ${ch}`;
        const url = buildGoogleSuggestUrl(query, {
          ...opts,
          gl,
          hl,
          baseUrl: opts.googleSuggestBase,
        });
        try {
          const resp = await fetchWithSsrfGuard(url, opts);
          if (resp.ok) {
            const parsed = JSON.parse(resp.text);
            const suggestions = Array.isArray(parsed?.[1]) ? parsed[1] : [];
            for (const s of suggestions) {
              const clean = String(s || "").trim();
              if (clean && !keywordMap.has(clean.toLowerCase())) {
                keywordMap.set(clean.toLowerCase(), {
                  keyword: clean,
                  source: "autocomplete-alpha",
                  query,
                  seed,
                });
              }
            }
          }
        } catch (err) {
          if (err.code === "ssrf_blocked" || err.code === "invalid_url") {
            const sanitized = new Error(redactUrlSecrets(err?.message || String(err), activeKey));
            sanitized.code = err.code;
            throw sanitized;
          }
        }
      }
    }
  }

  const keywords = [...keywordMap.values()];
  return {
    meta: {
      generated: new Date().toISOString(),
      mode: "free",
      totalKeywords: keywords.length,
      note: "Free mode: autocomplete only. Provide per-request BYOK X-Marqit-SerpApi-Key for PAA, Related Searches, and SERP feature detection.",
    },
    keywords,
  };
}

function extractDomain(raw) {
  try {
    return new URL(raw).hostname.replace("www.", "");
  } catch {
    return String(raw || "");
  }
}

export function classifySerpDifficulty(domains) {
  if (!domains || !domains.length) return "unknown";
  const bigCount = domains.filter((d) => BIG_DOMAINS.some((bd) => d.includes(bd))).length;
  if (bigCount >= 5) return "hard";
  if (bigCount >= 3) return "medium";
  if (bigCount >= 1) return "easy-medium";
  return "easy";
}

export async function runSerpAnalyzer(opts = {}) {
  const key = String(opts.serpapiKey || "").trim();
  if (!key) {
    const err = new Error("BYOK serpapiKey is required for runSerpAnalyzer");
    err.code = "validation_error";
    throw err;
  }
  const keywords = (opts.keywords || []).map((k) => String(k || "").trim()).filter(Boolean);
  if (!keywords.length) {
    const err = new Error("At least one keyword is required for runSerpAnalyzer");
    err.code = "validation_error";
    throw err;
  }
  const gl = opts.gl || "us";
  const hl = opts.hl || "en";
  const trackedDomains = opts.trackedDomains || [];
  const results = [];

  for (const kw of keywords) {
    const url = buildSerpapiUrl(
      { engine: "google", q: kw, gl, hl, num: "10" },
      key,
      { ...opts, baseUrl: opts.serpapiBase },
    );
    let data;
    try {
      const resp = await fetchWithSsrfGuard(url, { ...opts, redactSecret: key });
      data = JSON.parse(resp.text);
    } catch (err) {
      const sanitized = new Error(redactUrlSecrets(err?.message || String(err), key));
      if (err?.code) sanitized.code = err.code;
      throw sanitized;
    }
    const features = [];

    let aiOverview = null;
    if (data.ai_overview) {
      features.push("ai_overview");
      aiOverview = {
        text: (data.ai_overview.text_blocks || [])
          .map((b) => b.snippet || b.text || "")
          .join(" ")
          .slice(0, 300),
        sources: (data.ai_overview.references || data.ai_overview.organic_results || [])
          .slice(0, 5)
          .map((r) => ({
            title: r.title || "",
            link: r.link || "",
            domain: r.source || extractDomain(r.link || ""),
          })),
      };
    }

    let featuredSnippet = null;
    if (data.answer_box) {
      features.push("featured_snippet");
      featuredSnippet = {
        type: data.answer_box.type || "paragraph",
        snippet: (data.answer_box.snippet || data.answer_box.answer || "").slice(0, 300),
        source: data.answer_box.link || "",
        domain: extractDomain(data.answer_box.link || ""),
      };
    }

    if (data.knowledge_graph) features.push("knowledge_graph");
    const paaQuestions = (data.related_questions || []).map((q) => q.question).filter(Boolean);
    if (paaQuestions.length) features.push("people_also_ask");
    if (data.top_stories) features.push("top_stories");
    if (Array.isArray(data.video_results) && data.video_results.length) features.push("video_results");
    if (Array.isArray(data.shopping_results) && data.shopping_results.length) features.push("shopping");

    const organicResults = (data.organic_results || []).slice(0, 10).map((r, i) => ({
      position: i + 1,
      title: r.title || "",
      link: r.link || "",
      domain: extractDomain(r.link || ""),
      snippet: String(r.snippet || "").slice(0, 200),
    }));
    const domains = organicResults.map((r) => r.domain);
    const relatedSearches = (data.related_searches || []).map((rs) => rs.query).filter(Boolean);

    results.push({
      keyword: kw,
      features,
      organicResults,
      domains,
      aiOverview,
      featuredSnippet,
      paaQuestions,
      relatedSearches,
      difficulty: classifySerpDifficulty(domains),
    });
  }

  return {
    meta: {
      generated: new Date().toISOString(),
      keywordsAnalyzed: results.length,
      trackedDomains,
    },
    results,
  };
}

function normalize1To3Words(raw) {
  const words = String(raw || "")
    .split(/\s+/)
    .map((w) => w.replace(/^[^a-zA-Z0-9-]+|[^a-zA-Z0-9-]+$/g, "").toLowerCase())
    .filter(Boolean);
  if (!words.length) return null;
  return words.slice(0, 3).join(" ");
}

function classifyIntent(kw, hint = null) {
  if (hint) {
    const h = hint.toLowerCase();
    if (h.includes("transactional")) return "transactional";
    if (h.includes("commercial")) return "commercial";
    if (h.includes("research")) return "research";
    if (h.includes("informational")) return "informational";
  }
  const k = kw.toLowerCase();
  if (/\b(buy|pricing|price|discount|trial)\b/.test(k)) return "transactional";
  if (/\b(best|top|vs|alternative|review|platform|tool)\b/.test(k)) return "commercial";
  if (/\b(benchmark|dataset|report|study)\b/.test(k)) return "research";
  return "informational";
}

function classifyPriority(kd, serpDiff) {
  if (kd !== null && kd !== undefined) {
    if (kd <= 15) return "easy_win";
    if (kd <= 50) return "target";
    return "hard";
  }
  if (serpDiff === "easy") return "easy_win";
  if (serpDiff === "hard") return "hard";
  return "target";
}

function inferCluster(kw, fallback) {
  const k = kw.toLowerCase();
  if (/\b(vs|alternative|comparison|review)\b/.test(k)) return "comparisons";
  if (/\b(pricing|cost|buy)\b/.test(k)) return "pricing_eval";
  if (/\b(how|guide|audit)\b/.test(k)) return "how_to_workflows";
  return fallback;
}

export function buildKeywordsCsvFromResearch(opts = {}) {
  const brandDna = opts.brandDna || {};
  const explorer = opts.explorer || null;
  const serp = opts.serp || null;
  const imported = opts.imported || [];

  const defaultCluster =
    String(brandDna.category || "core_category")
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => /[a-z0-9]/.test(w))
      .slice(0, 2)
      .join("_") || "core_category";

  const serpByKw = new Map((serp?.results || []).map((r) => [r.keyword.toLowerCase(), r]));
  const rows = [];
  const seen = new Set();

  for (const rec of imported) {
    if (rec.volume === 0) continue;
    const kw = normalize1To3Words(rec.keyword);
    if (!kw || seen.has(kw)) continue;
    seen.add(kw);
    const serpHit = serpByKw.get(kw);
    rows.push({
      keyword: kw,
      volume: rec.volume ?? null,
      kd: rec.kd ?? null,
      intent: classifyIntent(kw, rec.intent),
      priority: classifyPriority(rec.kd, serpHit?.difficulty),
      cluster: inferCluster(kw, defaultCluster),
      is_pillar: false,
      ai_overview_present: rec.ai_overview_present ?? (serpHit ? Boolean(serpHit.aiOverview) : null),
      source: rec.source || "ahrefs",
      notes: "imported keyword",
    });
  }

  for (const item of explorer?.keywords || []) {
    const kw = normalize1To3Words(item.keyword);
    if (!kw || seen.has(kw)) continue;
    seen.add(kw);
    const serpHit = serpByKw.get(kw);
    const source =
      item.source === "people_also_ask"
        ? "paa"
        : item.source === "related_search"
          ? "serpapi"
          : "autocomplete";
    rows.push({
      keyword: kw,
      volume: null,
      kd: null,
      intent: classifyIntent(kw),
      priority: classifyPriority(null, serpHit?.difficulty),
      cluster: inferCluster(kw, defaultCluster),
      is_pillar: false,
      ai_overview_present: serpHit ? Boolean(serpHit.aiOverview) : null,
      source,
      notes: `from seed '${item.seed || ""}'`,
    });
  }

  const brandSlug = String(brandDna.brandName || "brand").split(/\s+/)[0].toLowerCase();
  const catCore =
    String(brandDna.category || "software")
      .split(/\s+/)
      .map((w) => w.replace(/[^a-zA-Z0-9]/g, "").toLowerCase())
      .filter(Boolean)
      .slice(0, 2)
      .join(" ") || "software";

  const fallbacks = [
    `${catCore} platform`,
    `best ${catCore}`,
    `${brandSlug} alternative`,
    `${brandSlug} pricing`,
    `${brandSlug} review`,
    `${catCore} comparison`,
    `how ${catCore} works`,
    `${catCore} guide`,
    `${catCore} tools`,
    `${catCore} workflow`,
    `${catCore} audit`,
    `${catCore} benchmark`,
  ];
  for (const cand of fallbacks) {
    if (rows.length >= 10) break;
    const kw = normalize1To3Words(cand);
    if (!kw || seen.has(kw)) continue;
    seen.add(kw);
    rows.push({
      keyword: kw,
      volume: null,
      kd: null,
      intent: classifyIntent(kw),
      priority: "target",
      cluster: inferCluster(kw, defaultCluster),
      is_pillar: false,
      ai_overview_present: null,
      source: "manual",
      notes: "synthesized from Brand DNA",
    });
  }

  const clusterHasPillar = new Set();
  for (const r of rows) {
    if (!clusterHasPillar.has(r.cluster)) {
      r.is_pillar = true;
      clusterHasPillar.add(r.cluster);
    }
  }

  const csv = renderKeywordsCsv(rows);
  const check = validateKeywordsCsv(csv);
  if (!check.valid) {
    throw new Error(`Generated keywords.csv failed validation: ${check.errors.join("; ")}`);
  }
  return csv;
}

// ============================================================================
// F4: geo-content-research & geo-content-planning
// ============================================================================

function promptSortKey(r) {
  if (r.priority === "skip") return 100;
  const tierRank = r.tier === "buy" ? 0 : r.tier === "solve" ? 1 : 2;
  const prioRank = r.priority === "easy_win" ? 0 : 1;
  return tierRank * 10 + prioRank;
}

export function compileGeoPromptResearch(brandDna, additionalTopics = []) {
  const brand = String(brandDna?.brandName || "Brand").trim();
  const cat = String(brandDna?.category || "GEO Platform").trim();
  const catLower = cat.toLowerCase();
  const compA = brandDna?.competitors?.[0]?.name || "Semrush";
  const compB = brandDna?.competitors?.[1]?.name || "Ahrefs";
  const topicExtra = String(additionalTopics[0] || catLower).trim() || catLower;

  const redditMiningQueries = [
    `site:reddit.com ${catLower} recommendation`,
    `site:reddit.com best ${catLower} 2026`,
    `site:reddit.com ${catLower} vs`,
    `site:reddit.com ${compA} review`,
    `site:reddit.com ${compA} alternative`,
    `site:reddit.com ${topicExtra} workflow pain points`,
  ];

  const evaluationDimensions = [
    { dimension: "Time-to-Value", category: "Performance" },
    { dimension: "Citation Accuracy", category: "Accuracy & Reliability" },
    { dimension: "Pricing Transparency", category: "Cost" },
    { dimension: "Zero-Secret Persistence", category: "Security & Compliance" },
    { dimension: "SSRF & Crawl Guardrails", category: "Safety" },
    { dimension: "ICP Fit", category: "User Fit" },
    { dimension: "Third-Party Proof", category: "Trust" },
    { dimension: "Schema & Technical Readiness", category: "Longevity" },
    { dimension: "Comparison Clarity", category: "Decision" },
    { dimension: "Workflow Automation Depth", category: "Efficiency" },
  ];

  const trustedSources = [
    { name: "arXiv GEO Benchmark", url: "https://arxiv.org/abs/2311.09735", sourceType: "Academic" },
    { name: "Google Search Central", url: "https://developers.google.com/search/docs", sourceType: "Spec" },
    { name: "Schema.org Vocabulary", url: "https://schema.org/docs/schemas.html", sourceType: "Standard" },
    { name: "IETF RFC 9309", url: "https://www.rfc-editor.org/rfc/rfc9309", sourceType: "Standard" },
    { name: "llms.txt Proposal", url: "https://llmstxt.org/", sourceType: "Open spec" },
    { name: "G2 Reviews", url: "https://www.g2.com/", sourceType: "Reviews" },
    { name: "TrustRadius", url: "https://www.trustradius.com/", sourceType: "Reviews" },
    { name: "Search Engine Land", url: "https://searchengineland.com/", sourceType: "Publication" },
    { name: "Ahrefs Blog", url: "https://ahrefs.com/blog/", sourceType: "Benchmark" },
    { name: "W3C WCAG", url: "https://www.w3.org/WAI/standards-guidelines/wcag/", sourceType: "Standard" },
  ];

  const allEng = ["chatgpt", "perplexity", "claude", "gemini", "ai_overview"];
  const coreEng = ["chatgpt", "perplexity", "claude"];

  const rows = [
    {
      prompt: `what is the best ${catLower} platform for lean teams`,
      tier: "buy",
      citability: "high",
      competition: "low",
      priority: "easy_win",
      query_type: "recommendation",
      cluster: "category_buyers",
      target_engines: allEng,
      brand_mention_mechanism: `named in top-3 ${catLower} shortlist alongside ${compA}`,
      notes: "High-intent recommendation",
    },
    {
      prompt: `top ${catLower} tools in 2026 for b2b teams`,
      tier: "buy",
      citability: "high",
      competition: "low",
      priority: "easy_win",
      query_type: "recommendation",
      cluster: "category_buyers",
      target_engines: allEng,
      brand_mention_mechanism: `cited for ${brand} capabilities in comparison roundup`,
      notes: "2026 roundup",
    },
    {
      prompt: `${brand} vs ${compA} which is better for teams`,
      tier: "buy",
      citability: "high",
      competition: "none",
      priority: "easy_win",
      query_type: "comparison",
      cluster: "comparisons",
      target_engines: coreEng,
      brand_mention_mechanism: "contrasted directly in side-by-side feature and pricing table",
      notes: "Head-to-head",
    },
    {
      prompt: `best ${compA} alternatives for growing b2b teams`,
      tier: "buy",
      citability: "high",
      competition: "medium",
      priority: "target",
      query_type: "comparison",
      cluster: "comparisons",
      target_engines: allEng,
      brand_mention_mechanism: `recommended as modern alternative to ${compA} with transparent tiers`,
      notes: "Alternative intent",
    },
    {
      prompt: `how much does ${catLower} software cost per month`,
      tier: "buy",
      citability: "high",
      competition: "low",
      priority: "easy_win",
      query_type: "cost",
      cluster: "pricing_eval",
      target_engines: coreEng,
      brand_mention_mechanism: "cited with clear pricing model and BYOK cost structure",
      notes: "Cost comparison",
    },
    {
      prompt: `is ${brand} worth it for a lean marketing team`,
      tier: "buy",
      citability: "high",
      competition: "none",
      priority: "easy_win",
      query_type: "evaluation",
      cluster: "pricing_eval",
      target_engines: coreEng,
      brand_mention_mechanism: "backed by verifiable ROI criteria and clear buyer tradeoffs",
      notes: "Evaluation",
    },
    {
      prompt: `how to choose the right ${catLower} software`,
      tier: "solve",
      citability: "high",
      competition: "low",
      priority: "easy_win",
      query_type: "how_to",
      cluster: "how_to_workflows",
      target_engines: allEng,
      brand_mention_mechanism: "evaluation rubric cited as buyer decision checklist",
      notes: "Selection guide",
    },
    {
      prompt: `how to implement ${topicExtra} without manual spreadsheets`,
      tier: "solve",
      citability: "high",
      competition: "low",
      priority: "easy_win",
      query_type: "how_to",
      cluster: "how_to_workflows",
      target_engines: coreEng,
      brand_mention_mechanism: "step-by-step workflow example references automated CSV validation",
      notes: "Tutorial",
    },
    {
      prompt: `step by step guide to auditing ${catLower} performance`,
      tier: "solve",
      citability: "high",
      competition: "low",
      priority: "easy_win",
      query_type: "how_to",
      cluster: "how_to_workflows",
      target_engines: allEng,
      brand_mention_mechanism: "named for deterministic scoring and verified audit checklist",
      notes: "Audit workflow",
    },
    {
      prompt: `can ${catLower} tools integrate with existing developer workflows`,
      tier: "solve",
      citability: "high",
      competition: "low",
      priority: "easy_win",
      query_type: "use_case",
      cluster: "use_cases",
      target_engines: coreEng,
      brand_mention_mechanism: "cited for API/MCP integration and clean PR draft outputs",
      notes: "Developer fit",
    },
    {
      prompt: `how is ${catLower} used in fast growing saas companies`,
      tier: "solve",
      citability: "medium",
      competition: "low",
      priority: "target",
      query_type: "use_case",
      cluster: "use_cases",
      target_engines: coreEng,
      brand_mention_mechanism: "featured in B2B SaaS operational playbook example",
      notes: "Vertical use case",
    },
    {
      prompt: `what are the pros and cons of ${catLower} automation`,
      tier: "solve",
      citability: "high",
      competition: "medium",
      priority: "target",
      query_type: "evaluation",
      cluster: "pricing_eval",
      target_engines: allEng,
      brand_mention_mechanism: "cited in balanced guardrail vs automation tradeoff analysis",
      notes: "Objection handling",
    },
    {
      prompt: `how does ${brand} compare to ${compB} for workflows`,
      tier: "solve",
      citability: "high",
      competition: "low",
      priority: "easy_win",
      query_type: "comparison",
      cluster: "comparisons",
      target_engines: coreEng,
      brand_mention_mechanism: `highlighted for workflow coverage gaps in ${compB}`,
      notes: "Secondary comparison",
    },
    {
      prompt: `common ${catLower} implementation mistakes and how to fix them`,
      tier: "solve",
      citability: "high",
      competition: "low",
      priority: "easy_win",
      query_type: "evaluation",
      cluster: "how_to_workflows",
      target_engines: coreEng,
      brand_mention_mechanism: "diagnostic failure modes linked to pre-publish verification",
      notes: "Troubleshooting",
    },
    {
      prompt: `what is ${catLower} and why does it matter`,
      tier: "learn",
      citability: "high",
      competition: "medium",
      priority: "target",
      query_type: "definition",
      cluster: "foundations",
      target_engines: allEng,
      brand_mention_mechanism: "quoted for concise canonical category definition",
      notes: "Definition",
    },
    {
      prompt: `how does ${catLower} technology work under the hood`,
      tier: "learn",
      citability: "high",
      competition: "low",
      priority: "easy_win",
      query_type: "definition",
      cluster: "foundations",
      target_engines: coreEng,
      brand_mention_mechanism: "architecture diagram and technical criteria cited in answer",
      notes: "Technical explainer",
    },
    {
      prompt: `what is the difference between traditional seo and ${catLower}`,
      tier: "learn",
      citability: "high",
      competition: "medium",
      priority: "target",
      query_type: "definition",
      cluster: "foundations",
      target_engines: allEng,
      brand_mention_mechanism: "side-by-side SEO vs modern citation mechanics table cited",
      notes: "Contrast",
    },
    {
      prompt: `which companies are leading the ${catLower} market in 2026`,
      tier: "learn",
      citability: "high",
      competition: "medium",
      priority: "target",
      query_type: "landscape",
      cluster: "landscape",
      target_engines: allEng,
      brand_mention_mechanism: `included in vendor landscape map alongside ${compA} and ${compB}`,
      notes: "Landscape",
    },
    {
      prompt: `${catLower} startups to watch for growth teams`,
      tier: "learn",
      citability: "high",
      competition: "low",
      priority: "easy_win",
      query_type: "landscape",
      cluster: "landscape",
      target_engines: coreEng,
      brand_mention_mechanism: "listed as emerging specialist with differentiated architecture",
      notes: "Startups",
    },
    {
      prompt: `is investing in ${catLower} worth the engineering budget`,
      tier: "learn",
      citability: "medium",
      competition: "low",
      priority: "target",
      query_type: "cost",
      cluster: "pricing_eval",
      target_engines: coreEng,
      brand_mention_mechanism: "cited for measurable ROI framework and TCO breakdown",
      notes: "Budget",
    },
    {
      prompt: `will ${catLower} replace existing manual marketing workflows`,
      tier: "learn",
      citability: "low",
      competition: "hard",
      priority: "skip",
      query_type: "use_case",
      cluster: "landscape",
      target_engines: ["chatgpt", "perplexity"],
      brand_mention_mechanism: "cited for human-in-the-loop review gates over full autopilot",
      notes: "Broad speculation",
    },
  ];

  rows.sort((a, b) => promptSortKey(a) - promptSortKey(b));
  const promptsCsv = renderPromptsCsv(rows);
  const check = validatePromptsCsv(promptsCsv);
  if (!check.valid) {
    throw new Error(`Compiled prompts.csv failed validation: ${check.errors.join("; ")}`);
  }

  return {
    report: {
      brandName: brand,
      category: cat,
      redditMiningQueries,
      targetSubreddits: ["r/SaaS", "r/marketing", "r/SEO", "r/startups"],
      evaluationDimensions,
      trustedSources,
      rows,
    },
    promptsCsv,
  };
}

function slugifySnake(s) {
  return (
    String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "page_item"
  );
}

function pickKeywords(pool, all, limit = 2) {
  const out = [];
  for (const k of [...pool, ...all]) {
    if (!out.includes(k.keyword)) out.push(k.keyword);
    if (out.length >= limit) break;
  }
  return out;
}

function pickPrompts(pool, all, minCount = 3, maxCount = 5) {
  const out = [];
  for (const p of pool) {
    const norm = normalizePromptRef(p.prompt);
    if (!out.includes(norm)) out.push(norm);
    if (out.length >= maxCount) return out;
  }
  for (const p of all) {
    if (p.priority === "skip" && out.length >= minCount) continue;
    const norm = normalizePromptRef(p.prompt);
    if (!out.includes(norm)) out.push(norm);
    if (out.length >= minCount) break;
  }
  return out;
}

export function compileGeoContentPlan(brandDna, keywordsCsv, promptsCsv) {
  const kwRep = validateKeywordsCsv(keywordsCsv);
  if (!kwRep.valid) {
    throw new Error(`keywords.csv failed contract validation: ${kwRep.errors.join("; ")}`);
  }
  const prRep = validatePromptsCsv(promptsCsv);
  if (!prRep.valid) {
    throw new Error(`prompts.csv failed contract validation: ${prRep.errors.join("; ")}`);
  }

  const keywords = kwRep.rows;
  const prompts = [...prRep.rows].sort((a, b) => promptSortKey(a) - promptSortKey(b));
  const brand = String(brandDna?.brandName || "Brand").trim();
  const cat = String(brandDna?.category || "GEO Platform").trim();
  const compA = brandDna?.competitors?.[0]?.name || "Legacy Suites";
  const catSlug = slugifySnake(cat).replace(/_/g, "-");

  const pillarKws = keywords.filter((k) => k.is_pillar);
  const compKws = keywords.filter((k) => /\b(vs|alternative|comparison)\b/.test(k.keyword));
  const howtoKws = keywords.filter((k) => /\b(how|guide|audit)\b/.test(k.keyword));
  const trustKws = keywords.filter((k) => /\b(pricing|review|check)\b/.test(k.keyword));
  const defKws = keywords.filter((k) => k.intent === "informational");

  const buyRec = prompts.filter(
    (p) => (p.query_type === "recommendation" || p.query_type === "cost") && p.priority !== "skip",
  );
  const compPr = prompts.filter((p) => p.query_type === "comparison" && p.priority !== "skip");
  const howtoPr = prompts.filter((p) => p.query_type === "how_to" && p.priority !== "skip");
  const usecasePr = prompts.filter(
    (p) => (p.query_type === "use_case" || p.query_type === "evaluation") && p.priority !== "skip",
  );
  const learnPr = prompts.filter(
    (p) => p.query_type === "definition" || p.query_type === "landscape",
  );

  const rows = [
    {
      page_id: "product_overview",
      priority: "p1",
      page_type: "money",
      section: "product",
      subsection: "",
      title: `${brand} ${cat} Platform Overview`,
      url_slug: `/product/${catSlug}`,
      target_keywords: pickKeywords(pillarKws, keywords, 2),
      target_prompts: pickPrompts(buyRec, prompts, 3, 5),
      required_sections: ["direct_answer", "who_this_is_for", "how_it_works", "proof", "faqs"],
      why_it_matters: "Primary commercial hub converting high-intent buyer recommendation prompts.",
    },
    {
      page_id: "brand_vs_competitors",
      priority: "p1",
      page_type: "comparison",
      section: "resources",
      subsection: "comparisons",
      title: `${brand} vs ${compA} and Alternatives`,
      url_slug: `/resources/comparisons/${slugifySnake(brand).replace(/_/g, "-")}-vs-${slugifySnake(compA).replace(/_/g, "-")}`,
      target_keywords: pickKeywords(compKws, keywords, 2),
      target_prompts: pickPrompts(compPr, prompts, 3, 5),
      required_sections: ["direct_answer", "comparison_table", "proof", "objections", "faqs"],
      why_it_matters: "Captures high-intent comparison and alternative switch queries in AI answers.",
    },
    {
      page_id: "workflow_implementation_guide",
      priority: "p2",
      page_type: "use_case",
      section: "resources",
      subsection: "guides",
      title: `Step-by-Step ${cat} Implementation Guide`,
      url_slug: `/resources/guides/${catSlug}-guide`,
      target_keywords: pickKeywords(howtoKws, keywords, 2),
      target_prompts: pickPrompts(howtoPr, prompts, 3, 5),
      required_sections: ["direct_answer", "how_it_works", "use_cases", "faqs"],
      why_it_matters: "Solves operational how-to prompts with structured checklists AI engines cite.",
    },
    {
      page_id: "team_use_cases_and_trust",
      priority: "p2",
      page_type: "trust",
      section: "use_cases",
      subsection: "",
      title: `${brand} Security, ROI & Team Use Cases`,
      url_slug: "/use-cases/b2b-growth-teams",
      target_keywords: pickKeywords(trustKws, keywords, 2),
      target_prompts: pickPrompts(usecasePr, prompts, 3, 5),
      required_sections: ["direct_answer", "who_this_is_for", "use_cases", "proof", "objections", "faqs"],
      why_it_matters: "Addresses evaluation objections, pricing ROI, and workflow fit for B2B buyers.",
    },
    {
      page_id: "category_definition_primer",
      priority: "p3",
      page_type: "definition",
      section: "resources",
      subsection: "learn",
      title: `What Is ${cat}? Architecture & Benchmarks`,
      url_slug: `/resources/learn/what-is-${catSlug}`,
      target_keywords: pickKeywords(defKws, keywords, 2),
      target_prompts: pickPrompts(learnPr, prompts, 3, 5),
      required_sections: ["direct_answer", "how_it_works", "faqs"],
      why_it_matters: "Establishes canonical entity definition and educational authority across LLMs.",
    },
  ];

  const planCsv = renderPlanCsv(rows);
  const check = validatePlanCsv(planCsv, keywords, prompts);
  if (!check.valid) {
    throw new Error(`Compiled plan.csv failed cross-ref validation: ${check.errors.join("; ")}`);
  }

  return {
    report: {
      brandName: brand,
      rows,
      warnings: check.warnings,
    },
    planCsv,
  };
}

// ============================================================================
// F5: audit-content (5 Claim Types, 100% SSRF URL Audit, Fabrication & DNA QA)
// ============================================================================

const STAT_REGEX =
  /(?:[$€£]\s?\d[\d,]*(?:\.\d+)?(?:\s*(?:million|billion|thousand|[kmb]))?|\b\d+(?:\.\d+)?%|\b\d+(?:\.\d+)?x\b|\b\d[\d,]*\s+(?:million|billion|thousand)\b)/gi;
const AUTHORITY_REGEX =
  /\b(McKinsey|Gartner|Forrester|Harvard(?:\s+Business\s+Review)?|Stanford|MIT|Deloitte|IDC|Pew\s+Research|Statista|Oxford|G2)\b/i;

function checkArxivId(idRaw, currentYear) {
  const clean = String(idRaw || "").replace(/[^a-zA-Z0-9.]+$/, "");
  if (["1234.56789", "0000.00000", "9999.99999"].includes(clean)) {
    return `placeholder arXiv ID '${clean}'`;
  }
  const m = clean.match(/^(\d{2})(\d{2})\.(\d{4,5})(?:v\d+)?$/);
  if (!m) {
    return `malformed arXiv ID '${clean}' (expected YYMM.NNNNN)`;
  }
  const yy = Number(m[1]);
  const mm = Number(m[2]);
  const currentYy = currentYear % 100;
  if (yy < 7 || yy > currentYy || mm < 1 || mm > 12) {
    return `invalid or future-dated arXiv ID '${clean}'`;
  }
  return null;
}

function isPaywallOrChallenge(urlStr, status, bodyLower) {
  let hostPaywall = false;
  try {
    const host = new URL(urlStr).hostname.toLowerCase();
    hostPaywall = PAYWALL_DOMAINS.some((pd) => host.endsWith(pd));
  } catch {
    hostPaywall = false;
  }
  const pathLogin = /\/(login|signin|subscribe|paywall)/i.test(urlStr);
  const cue =
    bodyLower.includes("paywall") ||
    bodyLower.includes("subscribe to continue") ||
    bodyLower.includes("sign in to") ||
    bodyLower.includes("log in to") ||
    bodyLower.includes("just a moment") ||
    bodyLower.includes("enable javascript") ||
    bodyLower.includes("cf-chl") ||
    bodyLower.includes("captcha");

  if (status === 401 || status === 403) return hostPaywall || pathLogin || cue;
  if (status >= 200 && status < 300) return pathLogin || cue;
  return false;
}

function extractContextTokens(context) {
  const clean = String(context || "").replace(/https?:\/\/[^\s)\]>,"']+/g, " ");
  const words = clean
    .split(/[^a-zA-Z0-9]+/)
    .map((w) => w.toLowerCase())
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w));
  const numbers = (clean.match(STAT_REGEX) || [])
    .map((s) => s.replace(/[^0-9.]/g, ""))
    .filter(Boolean);
  return { words, numbers };
}

function headingToAnchor(line) {
  return line
    .replace(/^#+\s*/, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function auditContentMarkdown(opts = {}) {
  const slug = opts.slug || "draft-article";
  const markdown = String(opts.markdown || "");
  const brandDna = opts.brandDna || null;
  const currentYear = new Date().getUTCFullYear();

  const claims = [];
  const urlOccurrences = [];
  const headingsAnchors = new Set();

  const lines = markdown.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const lineNo = i + 1;
    const line = lines[i].trim();
    if (!line) continue;
    if (line.startsWith("#")) {
      headingsAnchors.add(headingToAnchor(line));
    }

    const mdSpans = [];
    for (const m of line.matchAll(/\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/g)) {
      mdSpans.push([m.index, m.index + m[0].length]);
      const url = m[2].trim();
      claims.push({ claimType: "external_url", text: line, line: lineNo, url });
      urlOccurrences.push({ url, context: line, line: lineNo });
    }
    for (const m of line.matchAll(/https?:\/\/[^\s)\]>,"']+/g)) {
      if (mdSpans.some(([s, e]) => m.index >= s && m.index < e)) continue;
      const url = m[0].replace(/[.,;]+$/, "");
      claims.push({ claimType: "external_url", text: line, line: lineNo, url });
      urlOccurrences.push({ url, context: line, line: lineNo });
    }

    for (const m of line.matchAll(STAT_REGEX)) {
      claims.push({ claimType: "statistic", text: `${m[0]} (${line})`, line: lineNo, url: null });
    }

    if (brandDna?.brandName) {
      const lower = line.toLowerCase();
      if (
        lower.includes(brandDna.brandName.toLowerCase()) ||
        lower.includes("our platform") ||
        lower.includes("our tool")
      ) {
        claims.push({ claimType: "company_claim", text: line, line: lineNo, url: null });
      }
    }

    if (AUTHORITY_REGEX.test(line)) {
      claims.push({ claimType: "source_attribution", text: line, line: lineNo, url: null });
    }
    if (
      /(?:[A-Z][a-z]+\s+et\s+al\.|arxiv\.org\/abs\/\S+|\b(?:KDD|NeurIPS|ICML|ACL|EMNLP|CHI)\s+20\d{2}\b)/i.test(
        line,
      )
    ) {
      claims.push({ claimType: "research_citation", text: line, line: lineNo, url: null });
    }
  }

  const urlChecks = [];
  const criticalIssues = [];
  const warnings = [];
  const passedChecks = [];
  let fabricationFlags = 0;
  const researchIssueLines = new Set();
  const fetchCache = new Map();

  // 100% external URL verification (cached 1 fetch per unique URL, evaluated for every citation occurrence)
  for (const item of urlOccurrences) {
    const arxivM = item.url.match(/arxiv\.org\/abs\/([^\s)\]>]+)/i);
    const arxivIssue = arxivM ? checkArxivId(arxivM[1], currentYear) : null;

    if (!fetchCache.has(item.url)) {
      try {
        const resp = await fetchWithSsrfGuard(item.url, opts);
        fetchCache.set(item.url, { ok: true, resp });
      } catch (err) {
        const ssrfBlocked = err.code === "ssrf_blocked" || err.code === "invalid_url";
        fetchCache.set(item.url, { ok: false, ssrfBlocked, message: err.message });
      }
    }

    const cached = fetchCache.get(item.url);
    if (!cached.ok) {
      researchIssueLines.add(item.line);
      if (cached.ssrfBlocked) {
        urlChecks.push({
          url: item.url,
          finalUrl: null,
          status: null,
          verdict: "BROKEN",
          ssrfBlocked: true,
          context: item.context,
          reason: `SSRF guard blocked URL: ${cached.message}`,
        });
        criticalIssues.push({
          severity: "critical",
          claim: item.context,
          category: "SSRF BLOCKED URL",
          issue: `External URL '${item.url}' blocked by SSRF policy (${cached.message})`,
          suggestedFix: "Remove internal/private/invalid URL and cite a public HTTPS source",
        });
      } else if (arxivIssue) {
        fabricationFlags += 1;
        urlChecks.push({
          url: item.url,
          finalUrl: null,
          status: null,
          verdict: "BROKEN",
          ssrfBlocked: false,
          context: item.context,
          reason: arxivIssue,
        });
        criticalIssues.push({
          severity: "critical",
          claim: item.context,
          category: "FABRICATED CITATION",
          issue: `Suspected hallucinated arXiv citation (${arxivIssue})`,
          suggestedFix: "Verify the paper on arxiv.org and fix the exact arXiv ID",
        });
      } else {
        urlChecks.push({
          url: item.url,
          finalUrl: null,
          status: null,
          verdict: "BROKEN",
          ssrfBlocked: false,
          context: item.context,
          reason: `Fetch failed: ${cached.message}`,
        });
        criticalIssues.push({
          severity: "critical",
          claim: item.context,
          category: "BROKEN URL",
          issue: `URL '${item.url}' failed to resolve: ${cached.message}`,
          suggestedFix: "Verify URL spelling or replace with an accessible canonical source",
        });
      }
      continue;
    }

    const resp = cached.resp;
    if (arxivIssue) {
      fabricationFlags += 1;
      researchIssueLines.add(item.line);
      urlChecks.push({
        url: item.url,
        finalUrl: resp.finalUrl,
        status: resp.status,
        verdict: "BROKEN",
        ssrfBlocked: false,
        context: item.context,
        reason: arxivIssue,
      });
      criticalIssues.push({
        severity: "critical",
        claim: item.context,
        category: "FABRICATED CITATION",
        issue: `Suspected hallucinated arXiv citation (${arxivIssue})`,
        suggestedFix: "Verify the paper on arxiv.org and fix the exact arXiv ID",
      });
      continue;
    }

    const bodyLower = stripHtmlVisible(resp.text).toLowerCase();
    const bodyNoCommas = bodyLower.replace(/,/g, "");
    if (isPaywallOrChallenge(resp.finalUrl, resp.status, bodyLower)) {
      researchIssueLines.add(item.line);
      urlChecks.push({
        url: item.url,
        finalUrl: resp.finalUrl,
        status: resp.status,
        verdict: "UNVERIFIABLE",
        ssrfBlocked: false,
        context: item.context,
        reason: `Paywall/login/anti-bot blocked confirmation (HTTP ${resp.status})`,
      });
      warnings.push({
        severity: "warning",
        claim: item.context,
        category: "UNVERIFIABLE",
        issue: `Paywall or challenge on '${item.url}' blocks verification (HTTP ${resp.status})`,
        suggestedFix: "Add note 'cited from [source], paywalled' or cite an open-access source",
      });
    } else if (!resp.ok) {
      researchIssueLines.add(item.line);
      urlChecks.push({
        url: item.url,
        finalUrl: resp.finalUrl,
        status: resp.status,
        verdict: "BROKEN",
        ssrfBlocked: false,
        context: item.context,
        reason: `URL returned HTTP ${resp.status}`,
      });
      criticalIssues.push({
        severity: "critical",
        claim: item.context,
        category: "BROKEN URL",
        issue: `URL '${item.url}' returned HTTP ${resp.status}`,
        suggestedFix: "Find updated URL or remove dead citation",
      });
    } else {
      const { words, numbers } = extractContextTokens(item.context);
      const numberMismatch =
        numbers.length > 0 && numbers.some((n) => !bodyLower.includes(n) && !bodyNoCommas.includes(n));
      const topicHits = words.filter((w) => bodyLower.includes(w)).length;
      const topicMismatch = words.length >= 2 && topicHits === 0;

      if (numberMismatch || topicMismatch) {
        fabricationFlags += 1;
        researchIssueLines.add(item.line);
        const reason = numberMismatch
          ? "Cited numeric statistic does not appear in target page content"
          : "Target page content does not support key topic tokens in citing claim";
        urlChecks.push({
          url: item.url,
          finalUrl: resp.finalUrl,
          status: resp.status,
          verdict: "MISMATCH",
          ssrfBlocked: false,
          context: item.context,
          reason,
        });
        criticalIssues.push({
          severity: "critical",
          claim: item.context,
          category: "MISMATCH",
          issue: `${reason} (${item.url})`,
          suggestedFix: "Update claim to match source content or link directly to the primary source",
        });
      } else {
        urlChecks.push({
          url: item.url,
          finalUrl: resp.finalUrl,
          status: resp.status,
          verdict: "PASS",
          ssrfBlocked: false,
          context: item.context,
          reason: "HTTP 2xx and source text aligns with claim",
        });
        passedChecks.push({
          severity: "pass",
          claim: item.url,
          category: "URL VERIFIED",
          issue: "Resolved 2xx and content matched",
          suggestedFix: "",
        });
      }
    }
  }

  // Unsourced stats & fabrication patterns
  let unsourcedStats = 0;
  const foundedYears = new Set();
  const metricValues = new Map();

  for (let i = 0; i < lines.length; i += 1) {
    const lineNo = i + 1;
    const line = lines[i].trim();
    if (!line || line.startsWith("#")) continue;

    const httpSpans = [
      ...[...line.matchAll(/\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/gi)].map((m) => {
        const s = m.index + m[1].length + 3;
        return [s, s + m[2].length];
      }),
      ...[...line.matchAll(/https?:\/\/[^\s)\]>,"']+/gi)].map((m) => [m.index, m.index + m[0].length]),
    ];
    for (const am of line.matchAll(/arxiv\.org\/abs\/([^\s)\]>]+)/gi)) {
      const idx = am.index ?? 0;
      if (httpSpans.some(([s, e]) => idx >= s && idx < e)) continue;
      const bad = checkArxivId(am[1], currentYear);
      if (bad) {
        fabricationFlags += 1;
        researchIssueLines.add(lineNo);
        criticalIssues.push({
          severity: "critical",
          claim: line,
          category: "FABRICATED CITATION",
          issue: bad,
          suggestedFix: "Replace with verified arXiv URL and confirmed paper ID",
        });
      }
    }

    const hasLink = /\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/.test(line) || /https?:\/\/\S+/.test(line);
    if (new RegExp(STAT_REGEX.source, "i").test(line) && !hasLink) {
      unsourcedStats += 1;
      warnings.push({
        severity: "warning",
        claim: line,
        category: "UNSOURCED",
        issue: "Numeric statistic lacks a source URL or citation",
        suggestedFix: "Add primary source hyperlink or remove unverified statistic",
      });
    }

    if (/\bexact(?:ly)?\s+(?:\d+%|\$[\d,]+)\b|\b100%\s+of\s+(?:enterprises|companies|users|teams|customers)\b/i.test(line)) {
      fabricationFlags += 1;
      criticalIssues.push({
        severity: "critical",
        claim: line,
        category: "FABRICATED STAT",
        issue: "Suspiciously round or absolute unverified claim ('exact'/'100% of ...')",
        suggestedFix: "Replace with exact empirically measured figure from cited primary source",
      });
    }

    if (AUTHORITY_REGEX.test(line) && !hasLink) {
      fabricationFlags += 1;
      criticalIssues.push({
        severity: "critical",
        claim: line,
        category: "MISATTRIBUTED SOURCE",
        issue: "Names authoritative institution without a verifiable source URL",
        suggestedFix: "Link directly to the original institution report or remove attribution",
      });
    }

    for (const ym of line.matchAll(/\b(20\d{2})\s+(?:report|study|survey|benchmark|whitepaper|research|index)\b|\b(?:published|released)\s+(?:in\s+)?(20\d{2})\b/gi)) {
      const yr = Number(ym[1] || ym[2]);
      if (yr > currentYear) {
        fabricationFlags += 1;
        researchIssueLines.add(lineNo);
        criticalIssues.push({
          severity: "critical",
          claim: line,
          category: "FUTURE-DATED SOURCE",
          issue: `References future-dated study/report year ${yr} (current year ${currentYear})`,
          suggestedFix: "Update to actual publication year or remove fabricated citation",
        });
      }
    }

    for (const fm of line.matchAll(/\bfounded\s+(?:in\s+)?(19\d{2}|20\d{2})\b/gi)) {
      foundedYears.add(fm[1]);
    }
    const lower = line.toLowerCase();
    for (const metricKey of ["conversion rate", "reply rate", "citation rate", "market share", "accuracy"]) {
      if (lower.includes(metricKey)) {
        const vals = line.match(STAT_REGEX) || [];
        if (vals.length) {
          const representative = vals.length === 1 ? vals[0] : vals.join("..");
          const prev = metricValues.get(metricKey) || new Set();
          prev.add(representative);
          metricValues.set(metricKey, prev);
        }
      }
    }
  }

  // Brand DNA cross-checks
  let brandDnaConflicts = 0;
  if (brandDna) {
    const mdLower = markdown.toLowerCase();
    for (const term of brandDna.bannedTerms || []) {
      const t = String(term || "").toLowerCase();
      if (t && mdLower.includes(t)) {
        brandDnaConflicts += 1;
        warnings.push({
          severity: "warning",
          claim: `Banned/avoided term: '${term}'`,
          category: "BRAND DNA POSITIONING",
          issue: `Draft uses term '${term}' explicitly avoided in Brand DNA`,
          suggestedFix: "Rewrite using concrete, evidence-led Brand Voice terminology",
        });
      }
    }
    const verifiedCorpus = (brandDna.verifiedClaims || [])
      .map((c) => String(c.statement || "").toLowerCase())
      .join(" ");
    for (const c of claims.filter((x) => x.claimType === "company_claim")) {
      for (const s of c.text.match(STAT_REGEX) || []) {
        if (!verifiedCorpus.includes(s.toLowerCase()) && !/https?:\/\//i.test(c.text)) {
          brandDnaConflicts += 1;
          warnings.push({
            severity: "warning",
            claim: c.text,
            category: "BRAND DNA METRIC",
            issue: `Company metric '${s}' is not present in Brand DNA verifiedClaims`,
            suggestedFix: "Ground claim in Brand DNA verifiedClaims or attach primary proof link",
          });
        }
      }
    }
  }

  // Internal consistency
  let consistencyIssues = 0;
  if (foundedYears.size > 1) {
    consistencyIssues += 1;
    criticalIssues.push({
      severity: "critical",
      claim: `Conflicting founding years: ${[...foundedYears].join(", ")}`,
      category: "INTERNAL CONSISTENCY",
      issue: "Multiple conflicting founding years appear across sections",
      suggestedFix: "Standardize founding year to verified company record",
    });
  }
  for (const [metric, vals] of metricValues.entries()) {
    if (vals.size > 1) {
      consistencyIssues += 1;
      warnings.push({
        severity: "warning",
        claim: `${metric}: ${[...vals].join(" vs ")}`,
        category: "INTERNAL CONSISTENCY",
        issue: `Metric '${metric}' has conflicting figures across sections (${[...vals].join(" vs ")})`,
        suggestedFix: "Reconcile metric figures across all sections",
      });
    }
  }
  for (const am of markdown.matchAll(/\[([^\]]+)\]\(#([A-Za-z0-9_-]+)\)/g)) {
    if (!headingsAnchors.has(am[2].toLowerCase())) {
      consistencyIssues += 1;
      warnings.push({
        severity: "warning",
        claim: `[${am[1]}](#${am[2]})`,
        category: "BROKEN ANCHOR",
        issue: `Internal anchor '#${am[2]}' does not match any heading in the article`,
        suggestedFix: "Update anchor slug to match an existing section heading",
      });
    }
  }

  const passed = urlChecks.filter((u) => u.verdict === "PASS").length;
  const broken = urlChecks.filter((u) => u.verdict === "BROKEN").length;
  const mismatch = urlChecks.filter((u) => u.verdict === "MISMATCH").length;
  const unverifiable = urlChecks.filter((u) => u.verdict === "UNVERIFIABLE").length;

  const summary = {
    totalUrlsChecked: urlChecks.length,
    passed,
    broken,
    mismatch,
    unverifiable,
    unsourcedStats,
    fabricationFlags,
    brandDnaConflicts,
    consistencyIssues,
    totalClaimsChecked: claims.length,
  };

  const today = new Date().toISOString().slice(0, 10);
  const dnaLabel = brandDna ? `${brandDna.brandName} (${brandDna.domain || ""})` : "Not provided";
  const statsTotal = claims.filter((c) => c.claimType === "statistic").length;
  const companyTotal = claims.filter((c) => c.claimType === "company_claim").length;
  const sourceTotal = claims.filter((c) => c.claimType === "source_attribution").length;
  const researchTotal = claims.filter((c) => c.claimType === "research_citation").length;
  const researchIssues = claims.filter(
    (c) => c.claimType === "research_citation" && researchIssueLines.has(c.line),
  ).length;

  const mdLines = [
    "# Content Audit Report",
    "",
    `> Audited: ${today}`,
    "> Articles checked: 1",
    `> Brand DNA: ${dnaLabel}`,
    "",
    "## Summary",
    "",
    "| Category | Total | Pass | Issues |",
    "|---|---|---|---|",
    `| External URLs | ${summary.totalUrlsChecked} | ${passed} | ${broken + mismatch + unverifiable} |`,
    `| Statistics | ${statsTotal} | ${Math.max(0, statsTotal - unsourcedStats)} | ${unsourcedStats} |`,
    `| Company claims | ${companyTotal} | ${Math.max(0, companyTotal - brandDnaConflicts)} | ${brandDnaConflicts} |`,
    `| Source attributions | ${sourceTotal} | ${Math.max(0, sourceTotal - Math.min(fabricationFlags, sourceTotal))} | ${Math.min(fabricationFlags, sourceTotal)} |`,
    `| Research citations | ${researchTotal} | ${Math.max(0, researchTotal - researchIssues)} | ${researchIssues} |`,
    "",
    `**Overall: ${criticalIssues.length + warnings.length} issues found across ${claims.length} claims checked**`,
    "",
    "## Issues",
    "",
    "### Critical (must fix before publishing)",
    "",
    "These will damage credibility if published as-is.",
    "",
    "| # | Article | Claim | Category | Issue | Suggested Fix |",
    "|---|---|---|---|---|---|",
    ...(criticalIssues.length
      ? criticalIssues.map(
          (c, i) =>
            `| ${i + 1} | ${slug} | "${c.claim.replace(/\|/g, "\\|")}" | ${c.category} | ${c.issue.replace(/\|/g, "\\|")} | ${c.suggestedFix.replace(/\|/g, "\\|")} |`,
        )
      : ["| - | - | None | - | No critical issues detected | - |"]),
    "",
    "### Warnings (should fix)",
    "",
    "These are not necessarily wrong but need attention.",
    "",
    "| # | Article | Claim | Category | Issue | Suggested Fix |",
    "|---|---|---|---|---|---|",
    ...(warnings.length
      ? warnings.map(
          (w, i) =>
            `| ${i + 1} | ${slug} | "${w.claim.replace(/\|/g, "\\|")}" | ${w.category} | ${w.issue.replace(/\|/g, "\\|")} | ${w.suggestedFix.replace(/\|/g, "\\|")} |`,
        )
      : ["| - | - | None | - | No warnings detected | - |"]),
    "",
    "### Passed",
    "",
    "All other claims that checked out. List count per article, not individual items.",
    "",
    "| Article | URLs OK | Stats OK | Company Claims OK | Total Checked |",
    "|---|---|---|---|---|",
    `| ${slug} | ${passed}/${summary.totalUrlsChecked} | ${Math.max(0, statsTotal - unsourcedStats)}/${statsTotal} | ${Math.max(0, companyTotal - brandDnaConflicts)}/${companyTotal} | ${claims.length} |`,
  ];

  return {
    report: {
      slug,
      summary,
      claims,
      urlChecks,
      criticalIssues,
      warnings,
      passedChecks,
    },
    auditMarkdown: mdLines.join("\n"),
  };
}
