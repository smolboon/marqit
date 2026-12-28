#!/usr/bin/env bash
set -euo pipefail

# Exports a static-hosting-compatible bundle for Hostinger Shared/Cloud Hosting
# (Note: live Rust API endpoints /api/* and /mcp require VPS Docker Compose deploy).
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/deploy/marqit-static"
rm -rf "$OUT" "$ROOT/deploy/marqit-static.zip"
mkdir -p "$OUT/static"

cp "$ROOT/crates/gtm-server/static/landing.html" "$OUT/index.html"
cp "$ROOT/crates/gtm-server/static/dashboard.html" "$OUT/dashboard.html"
cp "$ROOT/crates/gtm-server/static/styles.css" "$OUT/static/styles.css"
cp "$ROOT/crates/gtm-server/static/app.js" "$OUT/static/app.js"
cp "$ROOT/crates/gtm-server/static/hands-sheet.webp" "$OUT/static/hands-sheet.webp"

cat > "$OUT/robots.txt" <<'EOF'
User-agent: OAI-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: *
Allow: /
Disallow: /api/

# Machine-readable LLM manifest: https://marqit.si/llms.txt
Sitemap: https://marqit.si/sitemap.xml
EOF

cat > "$OUT/sitemap.xml" <<'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://marqit.si/</loc><priority>1.0</priority></url>
  <url><loc>https://marqit.si/dashboard</loc><priority>0.8</priority></url>
  <url><loc>https://marqit.si/llms.txt</loc><priority>0.7</priority></url>
</urlset>
EOF

cat > "$OUT/llms.txt" <<'EOF'
# Marqit
> Rust-powered autonomous Marketing, Go-To-Market (GTM), Answer Engine Optimization (AEO), Technical & Programmatic SEO, and Creator/UGC platform at 0% data markup.

## Core Engines
- AEO / AI Search: 14-bot RFC 9309 crawler audit, /llms.txt & JSON-LD @graph generators, 20-prompt buyer panel, rational veto scoring.
- Technical & Programmatic SEO: SSRF-pinned async crawler, HTML/meta/schema/alt/CTA auditing, unified HTML diffs, anti-thin pSEO factory.
- 48 Compiled Marketing Skills: Deduplicated across 8 open GTM repositories with pure-Rust Anti-Slop, Brand Voice, and CopyAndOpen compliance gates.
- Creator & UGC Hub: Consistency-screened creator storefronts, $0.67/clip AI-UGC pre-test briefs, FTC #ad release checks, 0%-markup double-entry escrow.

## Entry Points
- Canonical URL: https://marqit.si/
- Command Center: https://marqit.si/dashboard
- Streamable HTTP MCP Endpoint (VPS deployment): POST https://marqit.si/mcp
EOF

cat > "$OUT/.htaccess" <<'EOF'
RewriteEngine On
RewriteCond %{HTTPS} !=on
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
RewriteRule ^dashboard/?$ dashboard.html [L]
EOF

(cd "$OUT" && zip -qr "$ROOT/deploy/marqit-static.zip" .)
echo "Static bundle ready: $OUT and $ROOT/deploy/marqit-static.zip"
