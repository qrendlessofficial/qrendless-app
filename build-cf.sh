#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════════════
# QREndlessPro — Cloudflare Pages Build Script
# ═══════════════════════════════════════════════════════════════════════════
# This script is called by Cloudflare Pages as the build command.
# It installs dependencies and builds the Next.js static export.
# Output goes to the `out/` directory (set in wrangler.jsonc).
# ═══════════════════════════════════════════════════════════════════════════
set -euo pipefail

echo "📦 Installing dependencies..."
bun install

echo "🏗️  Building Next.js static export..."
bun run build

# SAFE-SW-V3: no precache injection needed.
# Pages are network-first (with offline fallback); hashed assets are
# cache-first; the Offline Pack button warms all sitemap pages at runtime.
# sw.js / version.json / update-guard.js ship from public/ via the build.

echo "✅ Build complete — output in out/"
