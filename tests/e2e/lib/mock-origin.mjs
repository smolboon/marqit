import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_FIXTURES_DIR = path.resolve(__dirname, "../fixtures/audit-site");

const originalFetch = globalThis.fetch;

const AUDIT_SITE_ROUTES = new Map([
  ["/", { file: "index.html", status: 200, contentType: "text/html; charset=utf-8" }],
  ["/index.html", { file: "index.html", status: 200, contentType: "text/html; charset=utf-8" }],
  ["/product", { file: "product.html", status: 200, contentType: "text/html; charset=utf-8" }],
  ["/product.html", { file: "product.html", status: 200, contentType: "text/html; charset=utf-8" }],
  ["/guide", { file: "guide.html", status: 200, contentType: "text/html; charset=utf-8" }],
  ["/guide.html", { file: "guide.html", status: 200, contentType: "text/html; charset=utf-8" }],
  ["/about", { file: "about.html", status: 200, contentType: "text/html; charset=utf-8" }],
  ["/about.html", { file: "about.html", status: 200, contentType: "text/html; charset=utf-8" }],
  ["/about-us", { file: "about.html", status: 200, contentType: "text/html; charset=utf-8" }],
  ["/pricing", { file: "pricing.html", status: 200, contentType: "text/html; charset=utf-8" }],
  ["/pricing.html", { file: "pricing.html", status: 200, contentType: "text/html; charset=utf-8" }],
  ["/blog", { file: "blog.html", status: 200, contentType: "text/html; charset=utf-8" }],
  ["/blog.html", { file: "blog.html", status: 200, contentType: "text/html; charset=utf-8" }],
  ["/customers", { file: "customers.html", status: 200, contentType: "text/html; charset=utf-8" }],
  ["/customers.html", { file: "customers.html", status: 200, contentType: "text/html; charset=utf-8" }],
  ["/case-studies", { file: "customers.html", status: 200, contentType: "text/html; charset=utf-8" }],
  ["/robots.txt", { file: "robots.txt", status: 200, contentType: "text/plain; charset=utf-8" }],
  ["/sitemap.xml", { file: "sitemap.xml", status: 200, contentType: "application/xml; charset=utf-8" }],
  ["/llms.txt", { file: "llms.txt", status: 200, contentType: "text/markdown; charset=utf-8" }],
  ["/.well-known/llms.txt", { file: "well-known-llms.txt", status: 200, contentType: "text/markdown; charset=utf-8" }],
  ["/llms-full.txt", { file: "llms-full.txt", status: 200, contentType: "text/markdown; charset=utf-8" }],
  ["/feed.xml", { file: "feed.xml", status: 200, contentType: "application/rss+xml; charset=utf-8" }],
  ["/rss.xml", { file: "feed.xml", status: 200, contentType: "application/rss+xml; charset=utf-8" }],
  ["/feed", { file: "feed.xml", status: 200, contentType: "application/rss+xml; charset=utf-8" }],
  ["/chart.svg", { file: "chart.svg", status: 200, contentType: "image/svg+xml; charset=utf-8" }],
  ["/verified-stat", { file: "verified-stat.html", status: 200, contentType: "text/html; charset=utf-8" }],
  ["/404-broken", { file: "404-broken.html", status: 404, contentType: "text/html; charset=utf-8" }],
  ["/403-paywall", { file: "403-paywall.html", status: 403, contentType: "text/html; charset=utf-8" }],
  ["/mismatch-claim", { file: "mismatch-claim.html", status: 200, contentType: "text/html; charset=utf-8" }],
]);

const AI_BUSINESS_JSON = JSON.stringify(
  {
    schema_version: "1.0",
    name: "FixtureBrand",
    domain: "fixture-brand.example.test",
    description: "Deterministic AEO auditing, strict CSV contracts, and accessible GEO chart platform.",
    contact_email: "hello@fixture-brand.example.test",
    llms_txt: "https://fixture-brand.example.test/llms.txt",
    llms_full_txt: "https://fixture-brand.example.test/llms-full.txt",
  },
  null,
  2
);

function normalizeHeaders(rawHeaders) {
  const out = {};
  if (!rawHeaders) return out;
  if (rawHeaders instanceof Headers) {
    for (const [k, v] of rawHeaders.entries()) {
      out[k.toLowerCase()] = v;
    }
    return out;
  }
  if (Array.isArray(rawHeaders)) {
    for (const [k, v] of rawHeaders) {
      out[String(k).toLowerCase()] = String(v);
    }
    return out;
  }
  for (const [k, v] of Object.entries(rawHeaders)) {
    if (v !== undefined) out[k.toLowerCase()] = String(v);
  }
  return out;
}

function isAllowlistedMockTarget(u) {
  if (u.protocol !== "http:" && u.protocol !== "https:") return false;
  const host = u.hostname.toLowerCase();
  if (host.endsWith(".example.test")) return true;
  if (host === "www.google.com" && u.pathname === "/complete/search") return true;
  if (host === "serpapi.com" && u.pathname === "/search.json") return true;
  if (host === "cloudflare-dns.com" && u.pathname === "/dns-query") return true;
  if (host === "api.github.com") return true;
  if (host === "api.resend.com" && u.pathname === "/emails") return true;
  if (host === "api.postmarkapp.com" && u.pathname === "/email") return true;
  if (host === "www.googleapis.com" && u.pathname.startsWith("/pagespeedonline/v5/runPagespeed")) return true;
  return false;
}

function buildCompetitorHtml(pathname) {
  const title = pathname.includes("pricing")
    ? "FixtureCompetitor Pricing"
    : "FixtureCompetitor | Legacy SEO Monitoring Suite";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <meta name="description" content="FixtureCompetitor provides legacy keyword rank tracking and enterprise crawl dashboards.">
  <link rel="canonical" href="https://fixture-competitor.example.test${pathname}">
</head>
<body>
  <h1>${title}</h1>
  <p>FixtureCompetitor offers enterprise keyword rank tracking starting at $299/mo without keyless diagnostics or RFC-4180 CSV pipeline contracts.</p>
  <a href="/">Home</a>
  <a href="/pricing">Pricing</a>
</body>
</html>`;
}

/**
 * Starts a local loopback mock origin server (127.0.0.1:0) + deterministic
 * SSRF-preserving fetch interceptor for *.example.test and Group B mock APIs.
 */
export async function startMockOrigin(fixturesDir = DEFAULT_FIXTURES_DIR, options = {}) {
  const resolvedFixturesDir = path.resolve(fixturesDir);
  const extraRoutes = options.extraRoutes instanceof Map
    ? options.extraRoutes
    : new Map(Object.entries(options.extraRoutes || {}));
  const requestLog = [];
  let fetchInstalled = false;

  function readFixture(fileName) {
    return fs.readFileSync(path.join(resolvedFixturesDir, fileName));
  }

  function routeMockRequest(urlObj, init = {}) {
    const method = String(init.method || "GET").toUpperCase();
    const headers = normalizeHeaders(init.headers);
    const host = urlObj.hostname.toLowerCase();
    const pathname = urlObj.pathname || "/";

    // Custom test-injected routes first
    const customHandler =
      extraRoutes.get(urlObj.href) ||
      extraRoutes.get(`${urlObj.origin}${pathname}`) ||
      extraRoutes.get(`${host}${pathname}`) ||
      extraRoutes.get(pathname);
    if (customHandler) {
      const result = typeof customHandler === "function" ? customHandler(urlObj, init, { method, headers }) : customHandler;
      return {
        status: result.status ?? 200,
        headers: result.headers ?? { "Content-Type": "application/json; charset=utf-8" },
        body: result.body ?? "",
      };
    }

    // Group B: Deterministic third-party API mocks
    if (host === "www.google.com" && pathname === "/complete/search") {
      const q = urlObj.searchParams.get("q") || "aeo audit";
      const payload = [
        q,
        [`${q} pricing`, `${q} alternatives`, `${q} benchmark`, `best ${q} tools`, `how to use ${q}`],
      ];
      return {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify(payload),
      };
    }

    if (host === "serpapi.com" && pathname === "/search.json") {
      const apiKey = urlObj.searchParams.get("api_key");
      if (!apiKey) {
        return {
          status: 401,
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({ error: "Invalid API key. Your API key should be here." }),
        };
      }
      const engine = urlObj.searchParams.get("engine") || "google";
      const q = urlObj.searchParams.get("q") || "aeo audit";
      if (engine === "google_autocomplete") {
        return {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({
            search_metadata: { status: "Success" },
            suggestions: [
              { value: `${q} tool` },
              { value: `${q} checklist` },
              { value: `${q} platform` },
            ],
          }),
        };
      }
      return {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          search_metadata: { status: "Success" },
          organic_results: [
            {
              position: 1,
              title: `${q} — FixtureBrand Benchmark`,
              link: "https://fixture-brand.example.test/guide",
              snippet: "Deterministic 16-check AEO auditing and llms.txt configuration guide.",
            },
            {
              position: 2,
              title: `FixtureCompetitor ${q}`,
              link: "https://fixture-competitor.example.test/",
              snippet: "Legacy enterprise rank monitoring.",
            },
          ],
          related_questions: [
            {
              question: `How does ${q} work?`,
              snippet: "Runs 16 deterministic checks across robots.txt, llms.txt, and JSON-LD.",
            },
          ],
          related_searches: [{ query: `${q} best practices` }, { query: `${q} template` }],
          ai_overview: {
            text_blocks: [
              {
                type: "paragraph",
                snippet: `${q} evaluates crawlability, structured Schema.org graphs, and answer readiness.`,
              },
            ],
            references: [
              { title: "FixtureBrand Technical Guide", link: "https://fixture-brand.example.test/guide" },
            ],
          },
        }),
      };
    }

    if (host === "cloudflare-dns.com" && pathname === "/dns-query") {
      const name = (urlObj.searchParams.get("name") || "").toLowerCase();
      const type = (urlObj.searchParams.get("type") || "TXT").toUpperCase();
      let Answer = [];
      if (type === "TXT" || type === "16") {
        if (name.startsWith("_dmarc.")) {
          Answer = [
            {
              name,
              type: 16,
              TTL: 300,
              data: '"v=DMARC1; p=quarantine; rua=mailto:dmarc@fixture-brand.example.test"',
            },
          ];
        } else if (name.includes("fixture-brand.example.test")) {
          Answer = [
            {
              name,
              type: 16,
              TTL: 300,
              data: '"v=spf1 include:_spf.resend.com ~all"',
            },
          ];
        }
      } else if (type === "MX" || type === "15") {
        if (name.includes("fixture-brand.example.test")) {
          Answer = [{ name, type: 15, TTL: 300, data: "10 mx.fixture-brand.example.test." }];
        }
      }
      return {
        status: 200,
        headers: { "Content-Type": "application/dns-json; charset=utf-8" },
        body: JSON.stringify({ Status: 0, Answer }),
      };
    }

    if (host === "api.github.com") {
      if (!headers.authorization) {
        return {
          status: 401,
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({ message: "Requires authentication" }),
        };
      }
      if (method === "GET" && pathname.includes("/git/ref/heads/")) {
        return {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({ ref: pathname, object: { sha: "mocksha1234567890abcdef" } }),
        };
      }
      if (method === "POST" && pathname.endsWith("/git/refs")) {
        return {
          status: 201,
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({ ref: "refs/heads/marqit/aeo-fix", object: { sha: "mocksha1234567890abcdef" } }),
        };
      }
      if (method === "GET" && pathname.includes("/contents/")) {
        return {
          status: 404,
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({ message: "Not Found" }),
        };
      }
      if (method === "PUT" && pathname.includes("/contents/")) {
        return {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({ content: { path: pathname.split("/contents/")[1] } }),
        };
      }
      if (method === "POST" && pathname.endsWith("/pulls")) {
        return {
          status: 201,
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({ number: 42, html_url: "https://github.com/fixture-brand/site/pull/42" }),
        };
      }
      return {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ ok: true, path: pathname }),
      };
    }

    if (host === "api.resend.com" && pathname === "/emails") {
      if (!headers.authorization) {
        return {
          status: 401,
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({ message: "Missing Authorization header" }),
        };
      }
      return {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ id: "re_mock_123456" }),
      };
    }

    if (host === "api.postmarkapp.com" && pathname === "/email") {
      if (!headers["x-postmark-server-token"]) {
        return {
          status: 401,
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({ ErrorCode: 10, Message: "Missing X-Postmark-Server-Token" }),
        };
      }
      return {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ ErrorCode: 0, Message: "OK", MessageID: "pm_mock_123456" }),
      };
    }

    if (host === "www.googleapis.com" && pathname.startsWith("/pagespeedonline/v5/runPagespeed")) {
      return {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          lighthouseResult: {
            categories: {
              performance: { score: 0.94 },
              seo: { score: 0.98 },
              accessibility: { score: 0.96 },
            },
            audits: {
              "largest-contentful-paint": { numericValue: 1450 },
              "cumulative-layout-shift": { numericValue: 0.02 },
              "interaction-to-next-paint": { numericValue: 95 },
            },
          },
        }),
      };
    }

    // Competitor mock host
    if (host === "fixture-competitor.example.test") {
      if (pathname === "/robots.txt") {
        return {
          status: 200,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
          body: "User-agent: *\nAllow: /\n",
        };
      }
      if (pathname === "/llms.txt") {
        return {
          status: 404,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
          body: "Not Found",
        };
      }
      return {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
        body: buildCompetitorHtml(pathname),
      };
    }

    // Synthetic webhook / CMS example.test hosts (route fixture-brand.example.test & subdomains to Group A)
    const isFixtureBrandHost =
      host === "fixture-brand.example.test" || host.endsWith(".fixture-brand.example.test");
    if (host.endsWith(".example.test") && !isFixtureBrandHost && host !== "127.0.0.1") {
      return {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ ok: true, host, path: pathname, method }),
      };
    }

    // Group A: audit-site fixture routes (fixture-brand.example.test or direct loopback HTTP requests)
    if (pathname === "/.well-known/ai-business.json") {
      return {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: AI_BUSINESS_JSON,
      };
    }

    const mapped = AUDIT_SITE_ROUTES.get(pathname);
    if (mapped) {
      return {
        status: mapped.status,
        headers: { "Content-Type": mapped.contentType },
        body: readFixture(mapped.file),
      };
    }

    return {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      body: "Not Found",
    };
  }

  async function handleFetch(input, init = {}) {
    const rawUrl = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const urlObj = new URL(rawUrl);
    const reqHeaders = normalizeHeaders(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    const method = String(init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();

    requestLog.push({
      method,
      url: urlObj.toString(),
      headers: reqHeaders,
      timestamp: new Date().toISOString(),
    });

    const spec = routeMockRequest(urlObj, { ...init, method, headers: reqHeaders });
    if (
      spec.status >= 300 &&
      spec.status < 400 &&
      spec.headers &&
      (spec.headers.Location || spec.headers.location) &&
      init?.redirect !== "manual"
    ) {
      const location = spec.headers.Location || spec.headers.location;
      const nextUrl = new URL(location, urlObj).toString();
      return globalThis.fetch(nextUrl, { ...init, method: "GET" });
    }
    return new Response(spec.body, {
      status: spec.status,
      headers: spec.headers,
    });
  }

  const server = http.createServer((req, res) => {
    const urlObj = new URL(req.url || "/", `http://${req.headers.host || "127.0.0.1"}`);
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const bodyStr = chunks.length > 0 ? Buffer.concat(chunks).toString("utf8") : undefined;
      const spec = routeMockRequest(urlObj, {
        method: req.method,
        headers: req.headers,
        body: bodyStr,
      });
      res.writeHead(spec.status, spec.headers);
      res.end(spec.body);
    });
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 0;
  const baseUrl = `http://127.0.0.1:${port}`;

  function installGlobalFetchMock({ allowPassThroughOrigins = [] } = {}) {
    const passThroughSet = new Set(
      allowPassThroughOrigins.map((origin) => new URL(origin).origin)
    );
    globalThis.fetch = async (input, init = {}) => {
      const urlStr = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      let u;
      try {
        u = new URL(urlStr);
      } catch {
        throw new Error(`E2E_NETWORK_ISOLATION_ERROR: invalid fetch URL '${urlStr}'`);
      }

      if (passThroughSet.has(u.origin)) {
        return originalFetch(input, init);
      }

      if (isAllowlistedMockTarget(u)) {
        return handleFetch(input, init);
      }

      throw new Error(`E2E_NETWORK_ISOLATION_ERROR: unmocked fetch blocked for ${urlStr}`);
    };
    fetchInstalled = true;
  }

  function restoreGlobalFetchMock() {
    if (fetchInstalled) {
      globalThis.fetch = originalFetch;
      fetchInstalled = false;
    }
  }

  async function close() {
    restoreGlobalFetchMock();
    await new Promise((resolve) => {
      server.close(() => resolve());
    });
  }

  return {
    baseUrl,
    port,
    requestLog,
    clearRequestLog() {
      requestLog.length = 0;
    },
    handleFetch,
    installGlobalFetchMock,
    restoreGlobalFetchMock,
    close,
  };
}
