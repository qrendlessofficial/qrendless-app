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
  # PUBLISH-ASSET DIAGNOSTICS (INCIDENT 2026-12-07 08:26 & 08:40 UTC): two
  # consecutive deployments died at Cloudflare's server-side publish stage
  # ("Deploying your site to Cloudflare's global network..." -> "an internal
  # error occurred ... Failed to publish assets"; deployment IDs
  # 4b6e82f5-5241-4c52-900b-aa7dd080a6e3 and
  # ded519f1-1650-4481-9288-f08f8198f362) while status.cloudflare.com showed
  # Workers degraded_performance. Build, Worker compile, _routes.json upload
  # and asset validation were all green, and the same payload shape had
  # published successfully before. These lines run BEFORE the upload, so
  # every future failure log self-documents the payload facts the publish
  # API cares about: total size, per-file-size-limit risks, largest files,
  # manifest size, and the exact routing config that was shipped.
  # Echo-only, non-fatal (whole function runs under the `if !` wrapper
  # below), and every pipeline ends in awk consuming the full stream — no
  # SIGPIPE/exit-141 recurrence.
  local out_mb big_count
  out_mb=$(du -sm out 2>/dev/null | awk '{print $1}')
  out_mb=${out_mb:-0}
  echo "   Total size of out/: ${out_mb} MB (publish limits: 20,000 files total, 25 MiB per file)"
  big_count=$(find out -type f -size +20M 2>/dev/null | wc -l | tr -d ' ')
  echo "   Files larger than 20 MiB (publish hard limit: 25 MiB per file): ${big_count}"
  if [ "${big_count}" -gt 0 ] 2>/dev/null; then
    find out -type f -size +20M -printf '     WARNING over-limit risk: %p (%s bytes)\n' 2>/dev/null
  fi
  echo "   Largest files in out/ (top 5):"
  find out -type f -printf '%s %p\n' 2>/dev/null | sort -rn | awk 'NR<=5 {printf "     %12d bytes  %s\n", $1, $2}'
  if [ -f out/asset-manifest.json ]; then
    echo "   out/asset-manifest.json: $(wc -c < out/asset-manifest.json | tr -d ' ') bytes"
  fi
  if [ -f out/_routes.json ]; then
    echo "   out/_routes.json: $(cat out/_routes.json)"
  fi
}
if ! size_diagnostics; then
  echo "   ⚠️  size diagnostics unavailable (non-fatal) — deploy continues; build logs above are authoritative."
fi

# SAFE-SW-V3: no precache injection needed.
# Pages are network-first (with offline fallback); hashed assets are
# cache-first; the Offline Pack button warms all sitemap pages at runtime.
# sw.js / version.json / update-guard.js ship from public/ via the build.

echo "✅ Build complete — output in out/"
