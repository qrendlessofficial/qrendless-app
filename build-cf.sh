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

echo "📦 Injecting HTML pages into SW precache..."
node scripts/inject-html-precache.mjs

echo "✅ Build complete — output in out/"
