#!/usr/bin/env bash
set -euo pipefail

# Builds a complete Cloudflare Build Output v1 artifact (Worker + Static Assets + KV)
# ready for zero-dependency deployment via `cf deploy --prebuilt`.
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CF_DIR="$ROOT/deploy/cloudflare"
OUT_V1="$CF_DIR/.cloudflare/output/v1"
WORKER_DIR="$OUT_V1/workers/default"
ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-5ad28553eb3d998f382f139d2a7a6bc9}"
KV_ID="${MARQIT_KV_ID:-06070fe6fa9a4a9792584878033cd98b}"

# 1. Verify Worker & Suite ESM module syntax before packaging
node --check "$ROOT/cloudflare/seo-suite.js"
node --check "$ROOT/cloudflare/aeo-suite.js"
node --check "$ROOT/cloudflare/gtm-suite.js"
node --check "$ROOT/cloudflare/connectors-suite.js"
node --check "$ROOT/cloudflare/growth-os.js"
node --check "$ROOT/cloudflare/worker.js"

# 2. Export fresh unified static assets from Rust server static sources
bash "$ROOT/scripts/export-static-site.sh"

# 3. Stage Build Output Specification v1 tree
rm -rf "$OUT_V1"
mkdir -p "$WORKER_DIR/bundle" "$WORKER_DIR/assets"

cp "$ROOT/cloudflare/worker.js" "$WORKER_DIR/bundle/index.js"
cp "$ROOT/cloudflare/seo-suite.js" "$WORKER_DIR/bundle/seo-suite.js"
cp "$ROOT/cloudflare/aeo-suite.js" "$WORKER_DIR/bundle/aeo-suite.js"
cp "$ROOT/cloudflare/gtm-suite.js" "$WORKER_DIR/bundle/gtm-suite.js"
cp "$ROOT/cloudflare/connectors-suite.js" "$WORKER_DIR/bundle/connectors-suite.js"
cp "$ROOT/cloudflare/growth-os.js" "$WORKER_DIR/bundle/growth-os.js"
cp -R "$ROOT/deploy/marqit-static/." "$WORKER_DIR/assets/"
rm -f "$WORKER_DIR/assets/.htaccess"
cat > "$WORKER_DIR/assets/.assetsignore" <<'EOF'
.htaccess
.DS_Store
EOF

cat > "$OUT_V1/config.json" <<EOF
{
  "producer": { "name": "cf", "version": "1.4.0" },
  "settings": { "accountId": "${ACCOUNT_ID}" },
  "buildContext": { "isPreview": false }
}
EOF

cat > "$WORKER_DIR/worker.config.json" <<EOF
{
  "name": "marqit-site",
  "compatibilityDate": "2026-12-28",
  "workersDev": true,
  "domains": ["marqit.si", "www.marqit.si"],
  "assets": {
    "htmlHandling": "drop-trailing-slash",
    "notFoundHandling": "none",
    "runWorkerFirst": [
      "/api/*",
      "/audit/*",
      "/brief/*",
      "/review/*",
      "/report/*",
      "/invoice/*",
      "/proxy/*",
      "/leaderboard",
      "/og/*",
      "/badge/*",
      "/beacon.js",
      "/mcp",
      "/health",
      "/llms.txt",
      "/llms-full.txt",
      "/.well-known/*",
      "/robots.txt",
      "/sitemap.xml",
      "/r/*",
      "/t/*"
    ]
  },
  "env": {
    "ASSETS": { "type": "assets" },
    "MARQIT_KV": { "type": "kv", "id": "${KV_ID}" }
  },
  "manifest": {
    "type": "complete",
    "mainModule": "index.js",
    "modules": {
      "index.js": { "type": "esm" },
      "seo-suite.js": { "type": "esm" },
      "aeo-suite.js": { "type": "esm" },
      "gtm-suite.js": { "type": "esm" },
      "connectors-suite.js": { "type": "esm" },
      "growth-os.js": { "type": "esm" }
    }
  }
}
EOF

echo "Cloudflare Build Output v1 ready at: $OUT_V1"
