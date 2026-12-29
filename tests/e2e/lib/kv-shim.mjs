import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_STATIC_DIR = path.resolve(__dirname, "../../../crates/gtm-server/static");

const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: false });

/**
 * In-memory Cloudflare KV Namespace shim implementing:
 * get, put, delete, list, getWithMetadata + test inspection helpers.
 */
export function createMemoryKv() {
  /** @type {Map<string, { bytes: Uint8Array, text: string, metadata: unknown, expiresAt: number | null, expiration?: number }>} */
  const store = new Map();

  function pruneIfExpired(key, entry) {
    if (!entry) return null;
    if (entry.expiresAt !== null && Date.now() >= entry.expiresAt) {
      store.delete(key);
      return null;
    }
    return entry;
  }

  function pruneAllExpired() {
    const now = Date.now();
    for (const [k, entry] of store.entries()) {
      if (entry.expiresAt !== null && now >= entry.expiresAt) {
        store.delete(k);
      }
    }
  }

  function resolveType(optsOrType) {
    if (typeof optsOrType === "string") return optsOrType;
    if (optsOrType && typeof optsOrType === "object" && optsOrType.type) {
      return String(optsOrType.type);
    }
    return "text";
  }

  function formatValue(entry, type) {
    switch (type) {
      case "text":
        return entry.text;
      case "json":
        return JSON.parse(entry.text);
      case "arrayBuffer":
        return entry.bytes.slice().buffer;
      case "stream": {
        const copy = entry.bytes.slice();
        return new ReadableStream({
          start(controller) {
            controller.enqueue(copy);
            controller.close();
          },
        });
      }
      default:
        throw new TypeError(`Unsupported KV get type: ${type}`);
    }
  }

  async function toUint8Array(value) {
    if (typeof value === "string") {
      return encoder.encode(value);
    }
    if (value instanceof ArrayBuffer) {
      return new Uint8Array(value.slice(0));
    }
    if (ArrayBuffer.isView(value)) {
      return new Uint8Array(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength));
    }
    if (value && typeof value.getReader === "function") {
      const reader = value.getReader();
      const chunks = [];
      let total = 0;
      while (true) {
        const { done, value: chunk } = await reader.read();
        if (done) break;
        const u8 = chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk);
        chunks.push(u8);
        total += u8.byteLength;
      }
      const out = new Uint8Array(total);
      let offset = 0;
      for (const c of chunks) {
        out.set(c, offset);
        offset += c.byteLength;
      }
      return out;
    }
    throw new TypeError("KV put value must be string, ArrayBuffer, ArrayBufferView, or ReadableStream");
  }

  return {
    async get(key, optsOrType) {
      const k = String(key);
      const entry = pruneIfExpired(k, store.get(k));
      if (!entry) return null;
      return formatValue(entry, resolveType(optsOrType));
    },

    async getWithMetadata(key, optsOrType) {
      const k = String(key);
      const entry = pruneIfExpired(k, store.get(k));
      if (!entry) {
        return { value: null, metadata: null, cacheStatus: null };
      }
      return {
        value: formatValue(entry, resolveType(optsOrType)),
        metadata: entry.metadata != null ? structuredClone(entry.metadata) : null,
        cacheStatus: null,
      };
    },

    async put(key, value, opts = {}) {
      const k = String(key);
      const bytes = await toUint8Array(value);
      const text = decoder.decode(bytes);
      let expiresAt = null;
      let expiration;
      if (opts && opts.expiration != null) {
        const expSec = Number(opts.expiration);
        if (Number.isFinite(expSec)) {
          expiration = Math.floor(expSec);
          expiresAt = expSec * 1000;
        }
      } else if (opts && opts.expirationTtl != null) {
        const ttlSec = Number(opts.expirationTtl);
        if (Number.isFinite(ttlSec)) {
          expiresAt = Date.now() + ttlSec * 1000;
          expiration = Math.floor(expiresAt / 1000);
        }
      }
      const metadata = opts && opts.metadata !== undefined ? structuredClone(opts.metadata) : null;
      store.set(k, { bytes, text, metadata, expiresAt, expiration });
    },

    async delete(key) {
      store.delete(String(key));
    },

    async list(opts = {}) {
      pruneAllExpired();
      const prefix = opts && opts.prefix != null ? String(opts.prefix) : "";
      const limit = opts && opts.limit != null ? Math.max(1, Math.min(1000, Number(opts.limit))) : 1000;
      const offset = opts && opts.cursor != null ? Math.max(0, Number.parseInt(String(opts.cursor), 10) || 0) : 0;

      const matching = [];
      for (const [name, entry] of store.entries()) {
        if (!prefix || name.startsWith(prefix)) {
          matching.push([name, entry]);
        }
      }
      matching.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));

      const slice = matching.slice(offset, offset + limit);
      const listComplete = offset + limit >= matching.length;
      const keys = slice.map(([name, entry]) => {
        const item = { name };
        if (entry.expiration !== undefined) item.expiration = entry.expiration;
        if (entry.metadata !== null) item.metadata = structuredClone(entry.metadata);
        return item;
      });
      return listComplete
        ? { keys, list_complete: true }
        : { keys, list_complete: false, cursor: String(offset + limit) };
    },

    dumpAllEntries() {
      pruneAllExpired();
      const out = [];
      for (const [key, entry] of store.entries()) {
        out.push({
          key,
          text: entry.text,
          metadata: entry.metadata != null ? structuredClone(entry.metadata) : null,
          expiration: entry.expiration ?? null,
        });
      }
      return out;
    },

    containsSecret(secret) {
      if (typeof secret !== "string" || secret.length === 0) return false;
      pruneAllExpired();
      for (const [key, entry] of store.entries()) {
        if (key.includes(secret) || entry.text.includes(secret)) {
          return true;
        }
        if (entry.metadata !== null) {
          try {
            if (JSON.stringify(entry.metadata).includes(secret)) return true;
          } catch {
            // ignore non-serializable metadata
          }
        }
      }
      return false;
    },
  };
}

const ASSET_ROUTE_MAP = new Map([
  ["/", { file: "landing.html", contentType: "text/html; charset=utf-8" }],
  ["/index.html", { file: "landing.html", contentType: "text/html; charset=utf-8" }],
  ["/landing.html", { file: "landing.html", contentType: "text/html; charset=utf-8" }],
  ["/dashboard", { file: "dashboard.html", contentType: "text/html; charset=utf-8" }],
  ["/dashboard.html", { file: "dashboard.html", contentType: "text/html; charset=utf-8" }],
  ["/static/styles.css", { file: "styles.css", contentType: "text/css; charset=utf-8" }],
  ["/styles.css", { file: "styles.css", contentType: "text/css; charset=utf-8" }],
  ["/static/app.js", { file: "app.js", contentType: "application/javascript; charset=utf-8" }],
  ["/app.js", { file: "app.js", contentType: "application/javascript; charset=utf-8" }],
  ["/static/hands-sheet.webp", { file: "hands-sheet.webp", contentType: "image/webp" }],
  ["/hands-sheet.webp", { file: "hands-sheet.webp", contentType: "image/webp" }],
]);

/**
 * Cloudflare ASSETS binding shim backed by crates/gtm-server/static/.
 */
export function createAssetsShim(staticDir = DEFAULT_STATIC_DIR) {
  const resolvedDir = path.resolve(staticDir);

  return {
    async fetch(reqOrUrl) {
      const rawUrl = typeof reqOrUrl === "string" ? reqOrUrl : reqOrUrl?.url;
      if (!rawUrl) {
        return new Response("Bad Request", { status: 400 });
      }
      let pathname;
      try {
        pathname = new URL(rawUrl, "https://marqit.si").pathname;
      } catch {
        return new Response("Bad Request", { status: 400 });
      }
      const mapping = ASSET_ROUTE_MAP.get(pathname);
      if (!mapping) {
        return new Response("Not Found", {
          status: 404,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
      const filePath = path.join(resolvedDir, mapping.file);
      if (!fs.existsSync(filePath)) {
        return new Response("Not Found", {
          status: 404,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
      const bytes = await fsp.readFile(filePath);
      return new Response(bytes, {
        status: 200,
        headers: {
          "Content-Type": mapping.contentType,
          "Cache-Control": "public, max-age=300",
        },
      });
    },
  };
}
