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
#
# INCIDENT 2026-12-07 (CI exit 141): `… | sort -rn | head -10` under
# `set -o pipefail` let head close the pipe after 10 lines; upstream sort
# (2,300+ directory lines, > 64 KiB pipe buffer) received SIGPIPE and the
# pipeline returned 141, which `set -e` escalated into a build failure even
# though the build itself was healthy (5,224 files < 20,000). Fix:
#   1. `awk 'NR<=10'` instead of `head -10` — awk consumes the ENTIRE stream
#      (never closes early), so no writer can ever receive SIGPIPE; output
#      byte-identical (proven on a 6,473-file synthetic tree: old=141,
#      new=0, diff empty).
#   2. The whole block runs in a function invoked in a tested context
#      (`if !`), which disables `set -e` inside it — honoring the
#      "echo-only, never fails the build" contract literally: a diagnostics
#      hiccup (even a missing out/) prints a warning and the deploy
#      proceeds; it can never abort a healthy build again.
size_diagnostics() {
  echo "📊 Cloudflare Pages deployment size check (hard limit: 20,000 files):"
  local total
  total=$(find out -type f 2>/dev/null | wc -l | tr -d ' ')
  echo "   Total files in out/: ${total}"
  if [ "${total}" -gt 18000 ] 2>/dev/null; then
    echo "   ⚠️  WARNING: >18,000 files — within 2,000 of the Cloudflare Pages limit. Investigate before this deploy starts failing."
  fi
  echo "   Directories by file count (top 10):"
  find out -type f 2>/dev/null | sed 's|/[^/]*$||' | sort | uniq -c | sort -rn | awk 'NR<=10' | sed 's/^/     /'
}
if ! size_diagnostics; then
  echo "   ⚠️  size diagnostics unavailable (non-fatal) — deploy continues; build logs above are authoritative."
fi

# SAFE-SW-V3: no precache injection needed.
# Pages are network-first (with offline fallback); hashed assets are
# cache-first; the Offline Pack button warms all sitemap pages at runtime.
# sw.js / version.json / update-guard.js ship from public/ via the build.

echo "✅ Build complete — output in out/"
