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

# ─── Deployment size gate (no-silent-failure diagnostics) ──────────────────
# Cloudflare Pages hard limit: 20,000 files per deployment. The 20k incident
# (segment-cache prefetch trees + index.rsc/meta extras, ~11 files/page ×
# ~1,970 pages) was fixed by scripts/prune-export.js (~5.3k files). These
# counts make ANY future file-count regression visible directly in CI logs —
# the deploy can never fail "mysteriously" again. Echo-only: never fails the
# build; the 18k threshold is an early-warning line, not a gate.
echo "📊 Cloudflare Pages deployment size check (hard limit: 20,000 files):"
TOTAL_FILES=$(find out -type f 2>/dev/null | wc -l | tr -d ' ')
echo "   Total files in out/: ${TOTAL_FILES}"
if [ "${TOTAL_FILES}" -gt 18000 ] 2>/dev/null; then
  echo "   ⚠️  WARNING: >18,000 files — within 2,000 of the Cloudflare Pages limit. Investigate before this deploy starts failing."
fi
echo "   Directories by file count (top 10):"
find out -type f 2>/dev/null | sed 's|/[^/]*$||' | sort | uniq -c | sort -rn | head -10 | sed 's/^/     /'

# SAFE-SW-V3: no precache injection needed.
# Pages are network-first (with offline fallback); hashed assets are
# cache-first; the Offline Pack button warms all sitemap pages at runtime.
# sw.js / version.json / update-guard.js ship from public/ via the build.

echo "✅ Build complete — output in out/"
