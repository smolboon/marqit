import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { createAssetsShim, createMemoryKv } from "./kv-shim.mjs";
import { startMockOrigin } from "./mock-origin.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "../../..");

const originalFetch = globalThis.fetch;

function allocateLoopbackPort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

async function waitForHealth(baseUrl, child, getLogs, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(
        `gtm-server exited prematurely with code ${child.exitCode}:\n${getLogs()}`
      );
    }
    try {
      const res = await originalFetch(`${baseUrl}/health`);
      if (res.status === 200) {
        const json = await res.json();
        if (json && json.status === "ok") return;
      }
    } catch {
      // retry until ready
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`Timed out waiting for gtm-server /health at ${baseUrl}:\n${getLogs()}`);
}

function parseSetCookieHeaders(headers) {
  if (typeof headers.getSetCookie === "function") {
    return headers.getSetCookie();
  }
  const single = headers.get("set-cookie");
  return single ? [single] : [];
}

function buildCookieHeader(jar) {
  if (jar.size === 0) return "";
  return Array.from(jar.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

function hasHeaderCaseInsensitive(headersObj, targetKey) {
  const lower = targetKey.toLowerCase();
  return Object.keys(headersObj).some((k) => k.toLowerCase() === lower);
}

/**
 * Creates a unified dual-runtime E2E harness driving both:
 *  - Rust `gtm-server` (ephemeral loopback port + isolated temp SQLite WAL DB)
 *  - Cloudflare Worker (`cloudflare/worker.js` + in-memory KV/ASSETS + cookie jar)
 */
export async function createDualRuntimeHarness(options = {}) {
  const binaryPath = options.binaryPath || path.join(ROOT_DIR, "target/debug/gtm-server");
  const staticDir = options.staticDir || path.join(ROOT_DIR, "crates/gtm-server/static");
  const fixturesDir = options.fixturesDir || path.join(ROOT_DIR, "tests/e2e/fixtures/audit-site");
  const workerPath = options.workerPath || path.join(ROOT_DIR, "cloudflare/worker.js");

  if (!fs.existsSync(binaryPath) || options.buildRust === true) {
    if (options.skipRustBuild === true && !fs.existsSync(binaryPath)) {
      throw new Error(`Rust binary not found at ${binaryPath} and skipRustBuild=true`);
    }
    execFileSync("cargo", ["build", "--bin", "gtm-server"], {
      cwd: ROOT_DIR,
      stdio: "inherit",
    });
  }

  const mockOrigin = options.mockOrigin || (await startMockOrigin(fixturesDir, options.mockOriginOptions));

  // Spawn isolated Rust gtm-server
  const rustPort = await allocateLoopbackPort();
  const rustOrigin = `http://127.0.0.1:${rustPort}`;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "marqit-e2e-"));
  const dbPath = path.join(tmpDir, "gtm.sqlite3");

  const logLines = [];
  const rustChild = spawn(binaryPath, [], {
    cwd: ROOT_DIR,
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      ...process.env,
      GTM_BIND: `127.0.0.1:${rustPort}`,
      GTM_DB_PATH: dbPath,
      GTM_BASE_URL: rustOrigin,
      RUST_LOG: options.rustLog || "warn",
    },
  });
  rustChild.stdout.on("data", (d) => logLines.push(d.toString("utf8")));
  rustChild.stderr.on("data", (d) => logLines.push(d.toString("utf8")));
  const getLogs = () => logLines.join("").slice(-2000);

  mockOrigin.installGlobalFetchMock({ allowPassThroughOrigins: [rustOrigin] });

  let worker;
  let kv;
  let assets;
  let cfEnv;
  let cfCtx;

  try {
    await waitForHealth(rustOrigin, rustChild, getLogs);

    // Load Cloudflare Worker ESM module
    const workerMod = await import(pathToFileURL(workerPath).href);
    worker = workerMod.default;
    if (!worker || typeof worker.fetch !== "function") {
      throw new Error(`Cloudflare Worker at ${workerPath} does not export default.fetch()`);
    }
    kv = createMemoryKv();
    assets = createAssetsShim(staticDir);
    cfEnv = { MARQIT_KV: kv, ASSETS: assets };
    cfCtx = {
      waitUntil(promise) {
        return Promise.resolve(promise);
      },
      passThroughOnException() {},
    };
  } catch (err) {
    try {
      rustChild.kill("SIGKILL");
    } catch {
      // ignore
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
    await mockOrigin.close();
    throw err;
  }
  const cookieJar = new Map();

  let rpcSeq = 0;
  const rustTrackedWorkspaces = new Set();
  const cfTrackedWorkspaces = new Set();

  function trackWorkspaceFromJson(set, json) {
    if (!json || typeof json !== "object") return;
    if (typeof json.workspace_id === "string" && json.workspace_id) {
      set.add(json.workspace_id);
    }
    if (Array.isArray(json)) {
      for (const item of json) {
        if (item && typeof item.id === "string" && item.id) set.add(item.id);
      }
    }
  }

  const rust = {
    name: "rust",
    baseUrl: rustOrigin,
    dbPath,

    async request(method, reqPath, { headers = {}, body, rawBody } = {}) {
      const reqHeaders = { ...headers };
      let payloadBody = rawBody;
      if (payloadBody === undefined && body !== undefined) {
        payloadBody = JSON.stringify(body);
        if (!hasHeaderCaseInsensitive(reqHeaders, "content-type")) {
          reqHeaders["Content-Type"] = "application/json";
        }
      }
      const res = await originalFetch(`${rustOrigin}${reqPath}`, {
        method,
        headers: reqHeaders,
        body: payloadBody,
      });
      const text = await res.text();
      let json = null;
      try {
        json = JSON.parse(text);
      } catch {
        json = null;
      }
      trackWorkspaceFromJson(rustTrackedWorkspaces, json);
      return { status: res.status, headers: res.headers, text, json };
    },

    async mcpCall(toolName, args = {}, headers = {}) {
      const res = await rust.request("POST", "/mcp", {
        headers,
        body: {
          jsonrpc: "2.0",
          id: ++rpcSeq,
          method: "tools/call",
          params: { name: toolName, arguments: args },
        },
      });
      const result = res.json?.result ?? null;
      const error = res.json?.error ?? null;
      let parsed = null;
      const txt = result?.content?.[0]?.text;
      if (typeof txt === "string") {
        try {
          parsed = JSON.parse(txt);
        } catch {
          parsed = null;
        }
      }
      return { status: res.status, json: res.json, result, error, parsed };
    },

    async createWorkspace(domain) {
      if (domain) {
        const url = /^https?:\/\//i.test(domain) ? domain : `https://${domain}`;
        const res = await rust.request("POST", "/api/audit/instant", {
          body: { url },
        });
        if (res.status !== 200 || !res.json?.workspace_id) {
          throw new Error(`rust.createWorkspace(${domain}) failed (${res.status}): ${res.text}`);
        }
        return res.json.workspace_id;
      }
      const res = await rust.request("GET", "/api/v1/workspaces");
      if (res.status !== 200 || !Array.isArray(res.json) || res.json.length === 0) {
        throw new Error(`rust.createWorkspace() failed (${res.status}): ${res.text}`);
      }
      return res.json[0].id;
    },

    async inspectStorageForSecret(secret) {
      if (typeof secret !== "string" || secret.length === 0) return false;
      const needle = Buffer.from(secret, "utf8");
      for (const file of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`]) {
        if (fs.existsSync(file)) {
          const buf = fs.readFileSync(file);
          if (buf.includes(needle)) return true;
        }
      }
      const wsRes = await rust.request("GET", "/api/v1/workspaces");
      if (wsRes.status === 200 && Array.isArray(wsRes.json)) {
        for (const ws of wsRes.json) {
          if (ws?.id) rustTrackedWorkspaces.add(ws.id);
        }
      }
      for (const wsId of rustTrackedWorkspaces) {
        const aeoKit = await rust.request("GET", `/api/v1/workspaces/${wsId}/export/aeo-kit`);
        if (aeoKit.text.includes(secret)) return true;
        const jsonExp = await rust.request("GET", `/api/v1/workspaces/${wsId}/export/json`);
        if (jsonExp.status === 200 && jsonExp.text.includes(secret)) return true;
      }
      return false;
    },
  };

  const cf = {
    name: "cf",
    kv,
    assets,
    cookieJar,

    async request(method, reqPath, { headers = {}, body, rawBody } = {}) {
      const reqHeaders = new Headers();
      for (const [k, v] of Object.entries(headers)) {
        if (v !== undefined) reqHeaders.set(k, String(v));
      }
      const hasExplicitCookie = reqHeaders.has("cookie");
      if (!hasExplicitCookie && cookieJar.size > 0) {
        reqHeaders.set("cookie", buildCookieHeader(cookieJar));
      }
      let payloadBody = rawBody;
      if (payloadBody === undefined && body !== undefined) {
        payloadBody = JSON.stringify(body);
        if (!reqHeaders.has("content-type")) {
          reqHeaders.set("content-type", "application/json");
        }
      }

      const req = new Request(`https://marqit.si${reqPath}`, {
        method,
        headers: reqHeaders,
        body: payloadBody,
      });
      const res = await worker.fetch(req, cfEnv, cfCtx);
      if (!hasExplicitCookie) {
        for (const rawCookie of parseSetCookieHeaders(res.headers)) {
          const pair = rawCookie.split(";")[0];
          const eqIdx = pair.indexOf("=");
          if (eqIdx > 0) {
            cookieJar.set(pair.slice(0, eqIdx).trim(), pair.slice(eqIdx + 1).trim());
          }
        }
      }

      const text = await res.text();
      let json = null;
      try {
        json = JSON.parse(text);
      } catch {
        json = null;
      }
      trackWorkspaceFromJson(cfTrackedWorkspaces, json);
      return { status: res.status, headers: res.headers, text, json };
    },

    async mcpCall(toolName, args = {}, headers = {}) {
      const res = await cf.request("POST", "/mcp", {
        headers,
        body: {
          jsonrpc: "2.0",
          id: ++rpcSeq,
          method: "tools/call",
          params: { name: toolName, arguments: args },
        },
      });
      const result = res.json?.result ?? null;
      const error = res.json?.error ?? null;
      let parsed = null;
      const txt = result?.content?.[0]?.text;
      if (typeof txt === "string") {
        try {
          parsed = JSON.parse(txt);
        } catch {
          parsed = null;
        }
      }
      return { status: res.status, json: res.json, result, error, parsed };
    },

    async createWorkspace(domain) {
      if (domain) {
        const url = /^https?:\/\//i.test(domain) ? domain : `https://${domain}`;
        const res = await cf.request("POST", "/api/audit/instant", {
          body: { url },
        });
        if (res.status !== 200 || !res.json?.workspace_id) {
          throw new Error(`cf.createWorkspace(${domain}) failed (${res.status}): ${res.text}`);
        }
        return res.json.workspace_id;
      }
      const res = await cf.request("GET", "/api/v1/workspaces");
      if (res.status !== 200 || !Array.isArray(res.json) || res.json.length === 0) {
        throw new Error(`cf.createWorkspace() failed (${res.status}): ${res.text}`);
      }
      return res.json[0].id;
    },

    async inspectStorageForSecret(secret) {
      if (typeof secret !== "string" || secret.length === 0) return false;
      if (kv.containsSecret(secret)) return true;

      const wsRes = await cf.request("GET", "/api/v1/workspaces");
      if (wsRes.status === 200 && Array.isArray(wsRes.json)) {
        for (const ws of wsRes.json) {
          if (ws?.id) cfTrackedWorkspaces.add(ws.id);
        }
      }
      for (const wsId of cfTrackedWorkspaces) {
        const jsonExp = await cf.request("GET", `/api/v1/workspaces/${wsId}/export/json`);
        if (jsonExp.status === 200 && jsonExp.text.includes(secret)) return true;
        const aeoKit = await cf.request("GET", `/api/v1/workspaces/${wsId}/export/aeo-kit`);
        if (aeoKit.status === 200 && aeoKit.text.includes(secret)) return true;
      }
      return false;
    },
  };

  async function forEachRuntime(fn) {
    await fn(rust);
    await fn(cf);
  }

  async function close() {
    try {
      if (rustChild.exitCode === null) {
        await new Promise((resolve) => {
          const timer = setTimeout(() => {
            try {
              rustChild.kill("SIGKILL");
            } catch {
              // ignore
            }
            resolve();
          }, 3000);
          rustChild.once("exit", () => {
            clearTimeout(timer);
            resolve();
          });
          rustChild.kill("SIGTERM");
        });
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      await mockOrigin.close();
    }
  }

  return {
    rust,
    cf,
    mockOrigin,
    forEachRuntime,
    close,
  };
}
