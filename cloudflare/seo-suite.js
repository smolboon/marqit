// Marqit Full-Suite SEO Engine (ESM Module)
// 1. Deep Multi-Page BFS Site Crawler & Internal Link Graph
// 2. Core Web Vitals & Performance Telemetry (PageSpeed / Edge fallback)
// 3. Semantic Content & Keyword Intent Optimizer (Surfer/Clearscope-grade)
// 4. Safe Programmatic SEO (pSEO) Batch Factory with 5-Gram Anti-Thin Gate

const STOPWORDS = new Set([
  "the", "and", "for", "that", "with", "this", "from", "your", "have", "are", "you", "our",
  "not", "but", "was", "were", "they", "what", "when", "will", "just", "into", "about",
  "more", "than", "also", "been", "their", "them", "can", "all", "one", "how", "why",
  "who", "where", "which", "over", "under", "most", "very", "such", "only", "make", "get",
  "use", "using", "used", "into", "out", "new", "now", "best", "top", "free", "online",
]);

function stripHtml(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function decodeHtml(s) {
  return String(s || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim();
}

function extractInternalLinks(html, origin, domain) {
  const out = [];
  const seen = new Set();
  for (const m of String(html || "").matchAll(/<a[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const raw = m[1].trim();
    if (!raw || /^(mailto:|tel:|javascript:|data:)/i.test(raw)) continue;
    try {
      const u = new URL(raw, origin);
      const host = u.hostname.toLowerCase().replace(/^www\./, "");
      if (host !== domain) continue;
      if (/\.(png|jpe?g|gif|webp|svg|pdf|zip|css|js|ico|woff2?|mp4|xml)$/i.test(u.pathname)) continue;
      const cleanPath = u.pathname === "/" ? "/" : u.pathname.replace(/\/+$/, "");
      if (!seen.has(cleanPath)) {
        seen.add(cleanPath);
        out.push({ path: cleanPath, anchor: decodeHtml(stripHtml(m[2])).slice(0, 80) });
      }
    } catch {
      // ignore invalid URLs
    }
  }
  return out;
}

function extractPageSeoSignals(html, path, status, ttfbMs, redirected, depth, origin, domain) {
  const src = String(html || "");
  const titleM = src.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleM ? decodeHtml(stripHtml(titleM[1])) : "";
  const descM =
    src.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
    src.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
  const description = descM ? decodeHtml(descM[1]) : "";
  const canonicalM = src.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i);
  const canonical = canonicalM ? canonicalM[1].trim() : null;
  const robotsM = src.match(/<meta[^>]+name=["']robots["'][^>]+content=["']([^"']*)["']/i);
  const noindex = robotsM ? /noindex/i.test(robotsM[1]) : false;
  const hreflangCount = (src.match(/rel=["']alternate["'][^>]+hreflang=/gi) || []).length;
  const h1s = [...src.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => decodeHtml(stripHtml(m[1]))).filter(Boolean);
  const h2s = [...src.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => decodeHtml(stripHtml(m[1]))).filter(Boolean);
  const imgs = [...src.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const missingAlt = imgs.filter((tag) => !/\balt=["'][^"']+["']/i.test(tag)).length;
  const ldScripts = (src.match(/<script[^>]+type=["']application\/ld\+json["']/gi) || []).length;
  const blockingScripts = (src.match(/<script(?![^>]*(?:async|defer|type=["'](?:application\/ld\+json|module)["']))[^>]+src=/gi) || []).length;
  const text = stripHtml(src);
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
  const links = extractInternalLinks(src, origin, domain);

  return {
    path,
    url: `${origin}${path}`,
    status,
    redirected,
    ttfb_ms: ttfbMs,
    depth,
    words,
    html_bytes: src.length,
    title,
    title_len: title.length,
    description,
    desc_len: description.length,
    h1: h1s[0] || "",
    h1_count: h1s.length,
    h2_count: h2s.length,
    canonical,
    noindex,
    hreflang_count: hreflangCount,
    schema_count: ldScripts,
    images_total: imgs.length,
    images_missing_alt: missingAlt,
    blocking_scripts: blockingScripts,
    outlinks: links.length,
    inlinks: 0,
    _links: links,
  };
}

// 1. Deep Multi-Page BFS Site Crawler & Internal Link Graph (up to maxPages, bounded for Edge)
export async function runDeepSiteCrawl(rawUrl, normalizeAndCheckUrl, maxPages = 16) {
  const parsed = normalizeAndCheckUrl(rawUrl);
  if (parsed.error) throw new Error(parsed.error);
  const { domain, origin } = parsed;
  const cap = Math.max(4, Math.min(24, Number(maxPages || 16)));
  const started = Date.now();

  const fetchOpts = {
    redirect: "follow",
    headers: {
      "User-Agent": "Marqit-SEO-Crawler/2.0 (+https://marqit.si)",
      Accept: "text/html,application/xml,text/plain;q=0.9,*/*;q=0.8",
    },
  };

  async function fetchOne(targetUrl, timeoutMs = 3400, maxBytes = 160000) {
    const chk = normalizeAndCheckUrl(targetUrl);
    if (chk.error) return { ok: false, status: 400, redirected: false, text: "", ms: 0 };
    const t0 = Date.now();
    try {
      const res = await fetch(chk.url, { ...fetchOpts, signal: AbortSignal.timeout(timeoutMs) });
      const ms = Date.now() - t0;
      const text = res.ok ? (await res.text()).slice(0, maxBytes) : "";
      return { ok: res.ok, status: res.status, redirected: Boolean(res.redirected), text, ms };
    } catch {
      return { ok: false, status: 0, redirected: false, text: "", ms: Date.now() - t0 };
    }
  }

  // Seed frontier from Homepage + /sitemap.xml
  const [homeRes, sitemapRes] = await Promise.all([
    fetchOne(`${origin}/`, 4200, 200000),
    fetchOne(`${origin}/sitemap.xml`, 2600, 140000),
  ]);

  const sitemapPaths = [];
  if (sitemapRes.ok && /<loc>/i.test(sitemapRes.text)) {
    for (const m of sitemapRes.text.matchAll(/<loc>([^<]+)<\/loc>/gi)) {
      try {
        const u = new URL(m[1].trim());
        const h = u.hostname.toLowerCase().replace(/^www\./, "");
        if (h === domain && !/\.xml$/i.test(u.pathname)) {
          const p = u.pathname === "/" ? "/" : u.pathname.replace(/\/+$/, "");
          if (!sitemapPaths.includes(p)) sitemapPaths.push(p);
        }
      } catch {
        // skip
      }
      if (sitemapPaths.length >= 25) break;
    }
  }

  const visited = new Map();
  const homePage = extractPageSeoSignals(
    homeRes.text,
    "/",
    homeRes.status,
    homeRes.ms,
    homeRes.redirected,
    0,
    origin,
    domain
  );
  visited.set("/", homePage);

  // Build BFS frontier: depth-1 home links + sitemap URLs
  const queue = [];
  const queued = new Set(["/"]);
  for (const lk of homePage._links) {
    if (!queued.has(lk.path)) {
      queued.add(lk.path);
      queue.push({ path: lk.path, depth: 1 });
    }
  }
  for (const sp of sitemapPaths) {
    if (!queued.has(sp)) {
      queued.add(sp);
      queue.push({ path: sp, depth: 2 });
    }
  }

  // Crawl in parallel batches of 5 until cap reached
  while (queue.length > 0 && visited.size < cap) {
    const batch = queue.splice(0, Math.min(5, cap - visited.size));
    const results = await Promise.all(
      batch.map(async (item) => {
        const r = await fetchOne(`${origin}${item.path}`, 2800, 140000);
        return { item, r };
      })
    );
    for (const { item, r } of results) {
      const p = extractPageSeoSignals(r.text, item.path, r.status, r.ms, r.redirected, item.depth, origin, domain);
      visited.set(item.path, p);
      if (r.ok && item.depth < 3 && visited.size + queue.length < cap * 2) {
        for (const lk of p._links.slice(0, 8)) {
          if (!queued.has(lk.path)) {
            queued.add(lk.path);
            queue.push({ path: lk.path, depth: item.depth + 1 });
          }
        }
      }
    }
  }

  // Compute Internal Link Graph (inlinks & orphan detection)
  const inlinkCounts = new Map();
  const edgeSamples = [];
  for (const page of visited.values()) {
    for (const lk of page._links) {
      if (visited.has(lk.path) && lk.path !== page.path) {
        inlinkCounts.set(lk.path, (inlinkCounts.get(lk.path) || 0) + 1);
        if (edgeSamples.length < 40) {
          edgeSamples.push({ from: page.path, to: lk.path, anchor: lk.anchor || lk.path });
        }
      }
    }
  }

  const pages = [...visited.values()].map((p) => {
    const { _links, ...clean } = p;
    clean.inlinks = inlinkCounts.get(p.path) || 0;
    return clean;
  });

  // Aggregate Site-Wide Issues
  const brokenPages = pages.filter((p) => p.status >= 400 || p.status === 0);
  const redirectPages = pages.filter((p) => p.redirected);
  const orphanPages = pages.filter((p) => p.path !== "/" && p.inlinks === 0 && p.status >= 200 && p.status < 400);
  const thinPages = pages.filter((p) => p.status >= 200 && p.status < 400 && p.words < 200);
  const missingCanonical = pages.filter((p) => p.status >= 200 && p.status < 400 && !p.canonical);
  const noindexPages = pages.filter((p) => p.noindex);
  const missingAltTotal = pages.reduce((a, p) => a + p.images_missing_alt, 0);

  const titleMap = new Map();
  const descMap = new Map();
  const h1Map = new Map();
  for (const p of pages.filter((x) => x.status >= 200 && x.status < 400)) {
    if (p.title) titleMap.set(p.title, [...(titleMap.get(p.title) || []), p.path]);
    if (p.description) descMap.set(p.description, [...(descMap.get(p.description) || []), p.path]);
    if (p.h1) h1Map.set(p.h1, [...(h1Map.get(p.h1) || []), p.path]);
  }
  const duplicateTitles = [...titleMap.entries()].filter(([, arr]) => arr.length > 1).map(([value, paths]) => ({ value, paths }));
  const duplicateDescs = [...descMap.entries()].filter(([, arr]) => arr.length > 1).map(([value, paths]) => ({ value, paths }));
  const duplicateH1s = [...h1Map.entries()].filter(([, arr]) => arr.length > 1).map(([value, paths]) => ({ value, paths }));

  // Site Health Score (0-100)
  let health = 100;
  health -= Math.min(25, brokenPages.length * 10);
  health -= Math.min(15, duplicateTitles.length * 6);
  health -= Math.min(12, orphanPages.length * 4);
  health -= Math.min(12, thinPages.length * 3);
  health -= Math.min(10, missingCanonical.length * 2);
  health -= Math.min(8, missingAltTotal > 0 ? 4 + Math.min(4, Math.floor(missingAltTotal / 5)) : 0);
  health = Math.max(20, Math.min(100, health));

  const avgTtfb = pages.length ? Math.round(pages.reduce((a, p) => a + p.ttfb_ms, 0) / pages.length) : 0;
  const totalBlocking = pages.reduce((a, p) => a + p.blocking_scripts, 0);

  const issues = [];
  if (brokenPages.length) issues.push({ severity: "critical", code: "broken_urls", title: `${brokenPages.length} broken/unreachable URL(s)`, detail: brokenPages.map((p) => `${p.path} (${p.status || "timeout"})`).slice(0, 4).join(", ") });
  if (duplicateTitles.length) issues.push({ severity: "high", code: "dup_titles", title: `${duplicateTitles.length} duplicate <title> group(s)`, detail: `${duplicateTitles[0].paths.join(", ")} share "${duplicateTitles[0].value.slice(0, 48)}"` });
  if (orphanPages.length) issues.push({ severity: "medium", code: "orphan_pages", title: `${orphanPages.length} orphan page(s) with 0 internal inlinks`, detail: orphanPages.map((p) => p.path).slice(0, 4).join(", ") });
  if (thinPages.length) issues.push({ severity: "medium", code: "thin_pages", title: `${thinPages.length} thin content page(s) (<200 words)`, detail: thinPages.map((p) => `${p.path} (${p.words}w)`).slice(0, 4).join(", ") });
  if (missingCanonical.length) issues.push({ severity: "medium", code: "missing_canonical", title: `${missingCanonical.length} page(s) missing rel=canonical`, detail: missingCanonical.map((p) => p.path).slice(0, 4).join(", ") });
  if (missingAltTotal > 0) issues.push({ severity: "low", code: "missing_alt", title: `${missingAltTotal} image(s) missing descriptive alt text`, detail: "Add semantic alt attributes for Google Image Search and multimodal AI vision models." });
  if (redirectPages.length) issues.push({ severity: "low", code: "redirect_hops", title: `${redirectPages.length} internal link(s) hit HTTP redirects`, detail: redirectPages.map((p) => p.path).slice(0, 4).join(", ") });

  // Performance / CWV Proxy + Real Measurements
  const cwv = estimateCwvAndSpeed(homePage, avgTtfb, totalBlocking);

  return {
    domain,
    crawled_at: new Date().toISOString(),
    elapsed_ms: Date.now() - started,
    site_health_score: health,
    pages_crawled: pages.length,
    sitemap_urls_found: sitemapPaths.length,
    avg_ttfb_ms: avgTtfb,
    summary: {
      broken_count: brokenPages.length,
      redirect_count: redirectPages.length,
      orphan_count: orphanPages.length,
      thin_count: thinPages.length,
      duplicate_titles_count: duplicateTitles.length,
      duplicate_descs_count: duplicateDescs.length,
      duplicate_h1s_count: duplicateH1s.length,
      missing_canonical_count: missingCanonical.length,
      noindex_count: noindexPages.length,
      missing_alt_images: missingAltTotal,
    },
    cwv,
    issues,
    duplicate_titles: duplicateTitles.slice(0, 8),
    orphan_pages: orphanPages.map((p) => p.path).slice(0, 10),
    top_linked_pages: [...pages].sort((a, b) => b.inlinks - a.inlinks).slice(0, 6).map((p) => ({ path: p.path, inlinks: p.inlinks, outlinks: p.outlinks, words: p.words })),
    internal_link_edges: edgeSamples.slice(0, 20),
    pages,
  };
}

function estimateCwvAndSpeed(homePage, avgTtfb, totalBlocking) {
  const htmlKb = Math.round((homePage?.html_bytes || 0) / 1024);
  const ttfb = homePage?.ttfb_ms || avgTtfb || 0;
  const estLcpMs = Math.min(6000, Math.round(ttfb * 1.9 + htmlKb * 4.5 + (homePage?.blocking_scripts || 0) * 180 + 420));
  const estCls = homePage?.images_missing_alt > 4 ? 0.14 : 0.04;
  const estInpMs = Math.min(500, 70 + (homePage?.blocking_scripts || 0) * 35);
  const perfScore = Math.max(
    30,
    Math.min(100, 100 - (ttfb > 600 ? 18 : ttfb > 300 ? 8 : 0) - (htmlKb > 200 ? 14 : htmlKb > 100 ? 6 : 0) - Math.min(25, (homePage?.blocking_scripts || 0) * 7))
  );
  return {
    source: "edge_telemetry_estimate",
    performance_score: perfScore,
    ttfb_ms: ttfb,
    est_lcp_ms: estLcpMs,
    est_inp_ms: estInpMs,
    est_cls: estCls,
    html_kb: htmlKb,
    render_blocking_scripts: homePage?.blocking_scripts || 0,
    total_blocking_across_crawl: totalBlocking,
    recommendations: [
      ttfb > 300 ? `Reduce edge TTFB (${ttfb}ms -> <200ms) with CDN HTML caching or stale-while-revalidate.` : null,
      (homePage?.blocking_scripts || 0) > 0 ? `Defer ${homePage.blocking_scripts} render-blocking <script> tag(s) to improve LCP and INP.` : null,
      htmlKb > 140 ? `Trim homepage HTML payload (${htmlKb} KB) to cut DOM parse time and AI crawler token noise.` : null,
    ].filter(Boolean),
  };
}

// 2. Semantic Content, Keyword Intent & Cannibalization Optimizer (Surfer/Clearscope Engine)
export function classifySearchIntent(query) {
  const q = String(query || "").toLowerCase();
  if (/\b(vs|versus|alternative|alternatives|compare|comparison|review|best|top)\b/.test(q)) {
    return { intent: "Commercial Investigation", funnel: "MOFU / BOFU", ideal_format: "Comparison table + Answer Capsule + FAQ Schema" };
  }
  if (/\b(price|pricing|cost|buy|order|book|demo|trial|discount|coupon|quote|near me)\b/.test(q)) {
    return { intent: "Transactional", funnel: "BOFU", ideal_format: "Transparent Pricing / Offer Schema + Direct CTA + Proof" };
  }
  if (/\b(how|what|why|guide|tutorial|template|checklist|example|definition)\b/.test(q)) {
    return { intent: "Informational", funnel: "TOFU", ideal_format: "45-word Answer Lead + Step-by-Step H2s + FAQPage" };
  }
  return { intent: "Navigational / Category", funnel: "MOFU", ideal_format: "Category Pillar + Spoke Internal Link Hub" };
}

function extractTopTerms(text, limit = 18) {
  const freq = new Map();
  for (const raw of String(text || "").toLowerCase().split(/[^a-z0-9-]+/)) {
    if (raw.length >= 4 && !STOPWORDS.has(raw) && !/^\d+$/.test(raw)) {
      freq.set(raw, (freq.get(raw) || 0) + 1);
    }
  }
  return [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([term, count]) => ({ term, count }));
}

export function optimizeContentForQuery(targetQuery, draftText, brandDna, crawlReport = null) {
  const query = String(targetQuery || "").trim();
  if (query.length < 3) throw new Error("Enter a target keyword or buyer query (at least 3 characters).");
  const draft = String(draftText || "").trim();
  const intent = classifySearchIntent(query);

  // Build semantic entity target list from query + Brand DNA + crawled competitors
  const compText = (brandDna?.competitor_profiles || [])
    .map((c) => `${c.brand_name} ${c.one_liner || ""} ${(c.stack || []).join(" ")}`)
    .join(" ");
  const seedCorpus = `${query} ${brandDna?.brand_name || ""} ${brandDna?.category || ""} ${brandDna?.one_liner || ""} ${compText}`;
  const baseTerms = extractTopTerms(seedCorpus, 14).map((t) => t.term);
  const intentBoosters =
    intent.intent === "Commercial Investigation"
      ? ["pricing", "comparison", "features", "migration", "setup", "benchmark"]
      : intent.intent === "Transactional"
        ? ["pricing", "guarantee", "onboarding", "support", "security", "demo"]
        : ["steps", "checklist", "examples", "mistakes", "metrics", "faq"];

  const targetEntities = [...new Set([...baseTerms, ...intentBoosters])].slice(0, 14);
  const draftLower = draft.toLowerCase();
  const words = draft ? draft.split(/\s+/).filter(Boolean).length : 0;
  const sentences = draft ? draft.split(/[.!?]+/).filter((s) => s.trim().length > 3).length : 0;
  const avgWordsPerSentence = sentences ? Math.round(words / sentences) : 0;
  const headingsCount = (draft.match(/^#{1,3}\s+.+$/gm) || []).length;
  const hasQuestionH2 = /^#{2,3}\s+.*\?/m.test(draft);
  const hasNumbers = /\d/.test(draft);
  const hasTable = /\|.+\|/.test(draft);

  const entityCoverage = targetEntities.map((term) => ({
    term,
    covered: draftLower.includes(term),
  }));
  const coveredCount = entityCoverage.filter((e) => e.covered).length;
  const coveragePct = targetEntities.length ? Math.round((coveredCount / targetEntities.length) * 100) : 0;

  // Check keyword cannibalization across crawled pages
  const qTokens = query.toLowerCase().split(/\s+/).filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  const cannibalPages = (crawlReport?.pages || [])
    .filter((p) => {
      const hay = `${p.title} ${p.h1} ${p.path}`.toLowerCase();
      return qTokens.length > 0 && qTokens.filter((t) => hay.includes(t)).length >= Math.max(1, Math.ceil(qTokens.length * 0.6));
    })
    .map((p) => ({ path: p.path, title: p.title || p.path, inlinks: p.inlinks }));

  // Internal link anchor suggestions from crawled site
  const internalLinkIdeas = (crawlReport?.pages || [])
    .filter((p) => p.status >= 200 && p.status < 400 && p.path !== "/")
    .slice(0, 4)
    .map((p) => ({ target_path: p.path, suggested_anchor: p.h1 || p.title || p.path.replace(/^\//, "") }));

  let score = Math.round(coveragePct * 0.55);
  if (words >= 300) score += 15;
  else if (words >= 120) score += 8;
  if (headingsCount >= 2) score += 10;
  if (hasQuestionH2) score += 8;
  if (hasNumbers) score += 6;
  if (hasTable || intent.intent !== "Commercial Investigation") score += 6;
  score = Math.max(10, Math.min(100, score));

  const missingEntities = entityCoverage.filter((e) => !e.covered).map((e) => e.term);
  const recommendedOutline = [
    `# ${query} — Verified 2026 Guide (${brandDna?.brand_name || "Your Brand"})`,
    `> **Direct Answer (45–60 words):** State who wins for "${query}", cite exact pricing or speed proof, and link to verification evidence.`,
    `## Side-by-Side Comparison Table (${brandDna?.brand_name || "Us"} vs Alternatives)`,
    `## Key Criteria Buyers Evaluate (${missingEntities.slice(0, 4).join(", ") || "Speed, Pricing, Proof"})`,
    `## Frequently Asked Questions About ${query}?`,
  ];

  return {
    query,
    intent,
    optimization_score: score,
    word_count: words,
    recommended_word_range: intent.intent === "Transactional" ? "450–900 words" : "900–1,600 words",
    avg_words_per_sentence: avgWordsPerSentence,
    headings_count: headingsCount,
    has_question_headings: hasQuestionH2,
    has_concrete_metrics: hasNumbers,
    has_comparison_table: hasTable,
    entity_coverage_pct: coveragePct,
    entities: entityCoverage,
    missing_entities: missingEntities,
    cannibalization_warning: cannibalPages.length > 1 ? `Potential cannibalization across ${cannibalPages.length} URLs: ${cannibalPages.map((p) => p.path).join(", ")}` : null,
    matching_site_pages: cannibalPages.slice(0, 5),
    internal_link_suggestions: internalLinkIdeas,
    recommended_outline: recommendedOutline,
  };
}

// 3. Safe Programmatic SEO (pSEO) Batch Factory (5-Gram Anti-Thin Gate Enforced!)
export function compilePseoBatch(brandDna, playbook, customTargets, calcFiveGramOverlap) {
  const pb = String(playbook || "comparison").toLowerCase();
  const brand = brandDna?.brand_name || "Marqit";
  const domain = brandDna?.domain || "example.com";
  const cat = brandDna?.category || "B2B Software";
  const oneLiner = brandDna?.one_liner || `${brand} helps businesses grow faster.`;

  let targets = Array.isArray(customTargets)
    ? customTargets.map((t) => String(t).trim()).filter(Boolean).slice(0, 12)
    : [];

  if (!targets.length) {
    if (pb === "comparison" || pb === "alternatives") {
      const comps = (brandDna?.competitor_profiles || []).map((c) => c.brand_name);
      const dnaComps = (brandDna?.competitors || []).map((c) => c.name || c);
      targets = [...new Set([...comps, ...dnaComps, "Legacy Enterprise Suite", "Manual Agency Stack"])].slice(0, 4);
    } else if (pb === "local") {
      targets = ["New York, NY", "Austin, TX", "London, UK", "San Francisco, CA"];
    } else if (pb === "integrations") {
      targets = [...new Set([...(brandDna?.detected_stack || []), "Slack", "HubSpot", "Shopify", "Stripe"])].slice(0, 4);
    } else {
      targets = ["Answer Engine Optimization", "Structured JSON-LD Graph", "Zero-Markup GTM", "Programmatic SEO Anti-Thin Gate"];
    }
  }

  const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const compiled = [];

  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    const compProf = (brandDna?.competitor_profiles || []).find((c) => c.brand_name.toLowerCase() === t.toLowerCase());
    let slug = "";
    let title = "";
    let body = "";

    if (pb === "comparison") {
      slug = `/compare/${slugify(brand)}-vs-${slugify(t)}`;
      title = `${brand} vs ${t}: 2026 Honest Feature, Speed & Pricing Comparison`;
      const angleBank = [
        {
          focus: "Onboarding velocity & first measurable lift",
          diffA: `Delivers an actionable diagnostic for ${domain} in seconds rather than a multi-week discovery sprint`,
          diffB: `Legacy ${t} implementations typically involve bespoke configuration before teams observe real lift`,
          switch1: `Teams evaluating ${t} frequently cite lengthy workspace setup; ${brand} runs directly from one URL with immediate verification.`,
          switch2: `All outputs for ${domain} remain pinned to verified claims and deterministic voice gates rather than loose prompts.`,
          stay: `When ${t} fits better: organizations locked into multi-year procurement agreements around ${t}'s proprietary ecosystem should budget transition lead time first.`,
          faqQ: `How fast can teams test ${brand} alongside ${t}?`,
          faqA: `Run ${brand} parallel to ${t} in under ten minutes, verify live output accuracy on ${domain}, then cut over cleanly.`,
        },
        {
          focus: "Total cost of ownership & zero hidden fees",
          diffA: `Flat predictable pricing with zero usage markups and pass-through BYOK flexibility`,
          diffB: `Seat expansions and metered add-ons inside ${t} compound quickly as teams scale`,
          switch1: `CFOs auditing ${t} renewals often spot steep credit overages; ${brand} caps spend before requests execute.`,
          switch2: `Combining technical checks, content optimization, and distribution eliminates overlapping subscriptions next to ${t}.`,
          stay: `When ${t} remains sensible: dedicated specialists relying exclusively on niche ${t} legacy add-ons may prefer a gradual migration path.`,
          faqQ: `Does switching from ${t} eliminate hidden usage markups?`,
          faqA: `Yes — ${brand} charges zero markup on BYOK credentials and publishes transparent flat tiers at https://${domain}/.`,
        },
        {
          focus: "AI search visibility & machine-readable evidence",
          diffA: `Ships full Agentic Web manifests (/llms-full.txt, ai-business.json, vertical JSON-LD) automatically`,
          diffB: `${t} prioritizes traditional dashboards without native AI retrieval optimization`,
          switch1: `Buyers searching ChatGPT and Perplexity miss vendors whose ${t} stack leaves AI crawlers guessing.`,
          switch2: `${brand} couples structured schema verification with human-approved workflows so every claim stays auditable.`,
          stay: `Trade-off worth weighing: if your compliance workflow already mandates ${t}'s on-prem connectors, validate API parity before retiring ${t}.`,
          faqQ: `Can ${brand} complement ${t} during a phased rollout?`,
          faqA: `Absolutely — operators often run ${brand} on https://${domain}/ to capture AI search gains while phasing out ${t} quarterly.`,
        },
        {
          focus: "Guardrailed automation & multi-stakeholder sign-off",
          diffA: `Zero-login client review portals, reversible undo buffers, and SHA-256 action receipts`,
          diffB: `Approvals around ${t} often scatter across spreadsheets, email threads, and chat channels`,
          switch1: `Agencies migrating from ${t} save hours weekly by sharing single-click sign-off portals with zero client login friction.`,
          switch2: `Every approval records a cryptographic receipt tied to the exact artifact deployed on ${domain}.`,
          stay: `Honest caveat: teams deeply trained on ${t}'s custom scripting macros should port core templates one workflow at a time.`,
          faqQ: `What safety controls prevent unintended publishes vs ${t}?`,
          faqA: `${brand} defaults to human-in-the-loop Co-Pilot with a live kill switch and reversible grace window.`,
        },
      ];
      const ang = angleBank[i % angleBank.length];
      body = [
        `# ${title}`,
        "",
        `> **Executive Takeaway (${ang.focus}):** Pick **${brand}** (${domain}) when ${ang.diffA.toLowerCase()}. Keep **${t}** if ${t} is already mandated by existing enterprise IT contracts.`,
        "",
        `## Side-by-Side Comparison: ${brand} vs ${t} (${ang.focus})`,
        `| Criteria | ${brand} (${domain}) | ${t}${compProf ? ` (${compProf.domain})` : ""} |`,
        `| :--- | :--- | :--- |`,
        `| Segment | ${cat} | ${compProf?.category || cat} |`,
        `| Core Advantage | ${ang.diffA} | ${ang.diffB} |`,
        `| Detected Stack | ${(brandDna?.detected_stack || ["Modern Web"]).join(", ")} | ${(compProf?.stack || ["Proprietary Stack"]).join(", ")} |`,
        `| AI Readiness | Live audited & /llms-full.txt live | ${compProf ? `${compProf.aeo_score}/100` : "Run live crawl to benchmark"} |`,
        "",
        `## Why Buyers Evaluate ${brand} Over ${t}`,
        `- **${ang.focus}:** ${ang.switch1}`,
        `- **Operational rigor for ${cat}:** ${ang.switch2}`,
        `- **Verified positioning:** ${oneLiner}`,
        "",
        `## Honest Trade-Offs Before Moving Off ${t}`,
        ang.stay,
        "",
        `## FAQ: Comparing ${brand} and ${t}`,
        `### ${ang.faqQ}`,
        ang.faqA,
      ].join("\n");
    } else if (pb === "local") {
      slug = `/locations/${slugify(t)}`;
      title = `Top ${cat} Services in ${t} — Transparent 2026 Buyer Guide (${brand})`;
      body = [
        `# ${title}`,
        "",
        `> **Direct Summary for ${t} Buyers:** ${brand} serves clients across **${t}** looking for ${oneLiner.toLowerCase()} with clear turnaround expectations and verified client outcomes.`,
        "",
        `## What ${t} Customers Check Before Booking`,
        `- **Transparent Pricing & Scope:** Buyers in ${t} expect clear upfront quotes without surprise administrative fees.`,
        `- **Verified Local Proof:** Independent reviews, structured LocalBusiness schema, and direct appointment paths build immediate confidence.`,
        `- **Fast Response Times:** Modern buyers compare 3 providers in AI answers before reaching out; clear booking availability wins the shortlist.`,
        "",
        `## How ${brand} Delivers Across ${t} (Step-by-Step)`,
        `1. **Initial Diagnostic:** Review your current setup, goals, and local ${t} market requirements in one brief call or intake form.`,
        `2. **Tailored Proposal:** Receive a clear scope, timeline, and transparent rate breakdown customized for ${t}.`,
        `3. **Verified Execution & Reporting:** Track deliverables with clear before/after proof and direct communication.`,
        "",
        `## Frequently Asked Questions in ${t}`,
        `### How quickly can ${brand} start a project in ${t}?`,
        `Visit https://${domain}/ to check current availability for ${t} and book a direct onboarding slot.`,
        `### Do you publish verified client case studies for ${t}?`,
        `Yes — every engagement tracks measurable milestones so ${t} buyers can evaluate concrete proof rather than vague promises.`,
      ].join("\n");
    } else if (pb === "integrations") {
      slug = `/integrations/${slugify(brand)}-with-${slugify(t)}`;
      title = `How to Connect ${brand} + ${t}: 2026 Automated Workflow Guide`;
      body = [
        `# ${title}`,
        "",
        `> **Integration Summary:** Pairing **${brand}** with **${t}** lets ${cat.toLowerCase()} teams synchronize live telemetry, automate repetitive handoffs, and keep one source of truth across ${domain}.`,
        "",
        `## 3 High-Impact ${brand} + ${t} Automations`,
        `1. **Real-Time Event Sync (#${i + 1}):** Trigger instant workflow updates in ${t} whenever ${brand} records a new audit finding, approval receipt, or customer milestone.`,
        `2. **Zero-Copy-Paste Execution:** Push structured outputs directly between ${brand} and ${t} without manual CSV exports or stale spreadsheets.`,
        `3. **Guardrailed Human Approval:** Keep critical writes inside a reversible approval buffer before syncing downstream changes into ${t}.`,
        "",
        `## 5-Minute Setup Checklist for ${t}`,
        `- Confirm your ${brand} workspace on https://${domain}/ is configured with verified Brand DNA.`,
        `- Connect your ${t} webhook or API credential inside workspace settings (0% platform markup).`,
        `- Run one test ping to confirm end-to-end delivery and inspect the SHA-256 audit receipt.`,
        "",
        `## Frequently Asked Questions: ${brand} + ${t}`,
        `### Does connecting ${t} require custom backend engineering?`,
        `No. Standard HTTPS webhooks and copy-paste snippets let operators connect ${brand} and ${t} in minutes.`,
      ].join("\n");
    } else {
      slug = pb === "alternatives" ? `/alternatives/${slugify(t)}-alternatives` : `/glossary/${slugify(t)}`;
      title = pb === "alternatives"
        ? `Best ${t} Alternatives in 2026 (Compared for Speed & Total Cost)`
        : `What Is ${t}? Complete 2026 Guide for ${cat} Teams`;
      body = [
        `# ${title}`,
        "",
        `> **45-Word Answer Capsule:** **${t}** is a pivotal lever for modern ${cat.toLowerCase()} teams competing in AI-mediated discovery. ${brand} (${domain}) operationalizes ${t} with measurable telemetry, zero hidden markup, and deterministic quality gates.`,
        "",
        `## Why ${t} Matters Right Now (2026 Reality)`,
        `Buyers increasingly rely on ChatGPT, Perplexity, Claude, and autonomous research agents before shortlisting vendors. Teams that treat ${t} as an afterthought lose high-intent demand to better-structured competitors.`,
        "",
        `## Practical Checklist to Implement ${t} This Week`,
        `1. **Audit Your Current Baseline:** Measure exactly where ${domain} stands on ${t} before rewriting copy or spending ad budget.`,
        `2. **Ship Structured Machine-Readable Truth:** Pair human-readable explanations with Schema.org JSON-LD and factual markdown manifests.`,
        `3. **Measure Longitudinal Deltas:** Re-scan after every deploy so regressions never silently undo hard-won gains.`,
        "",
        `## Frequently Asked Questions About ${t}`,
        `### How does ${brand} automate ${t} without sacrificing quality?`,
        `Every draft passes deterministic Anti-Slop, Brand Voice, and claim-grounding gates before human approval on https://${domain}/.`,
      ].join("\n");
    }

    const wordCount = body.split(/\s+/).filter(Boolean).length;
    const prevBodies = compiled.map((p) => p.markdown);
    const maxOverlap = prevBodies.length
      ? Math.max(...prevBodies.map((pbText) => calcFiveGramOverlap(body, pbText)))
      : 0;
    const indexable = wordCount >= 240 && maxOverlap <= 30.0;

    compiled.push({
      slug,
      target: t,
      playbook: pb,
      title,
      word_count: wordCount,
      max_five_gram_overlap_pct: Number(maxOverlap.toFixed(1)),
      indexable,
      gate_reason: indexable ? "Passed anti-thin & uniqueness gate" : wordCount < 240 ? `Below 240-word floor (${wordCount}w)` : `5-gram overlap ${maxOverlap.toFixed(1)}% > 30%`,
      markdown: body,
    });
  }

  const maxCorpusOverlap = compiled.length ? Math.max(...compiled.map((p) => p.max_five_gram_overlap_pct)) : 0;
  return {
    playbook: pb,
    compiled_at: new Date().toISOString(),
    total_pages: compiled.length,
    indexable_pages: compiled.filter((p) => p.indexable).length,
    max_category_ngram_overlap_pct: maxCorpusOverlap,
    pages: compiled,
  };
}
