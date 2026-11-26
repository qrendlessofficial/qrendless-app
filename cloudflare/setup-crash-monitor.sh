#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════════════
# QREndless Crash Monitor — ONE-TIME production setup (safe, repeatable)
# ═══════════════════════════════════════════════════════════════════════════
# Runs the only two manual steps that remain after `git push`:
#   1. Create the R2 archive bucket        (qrendless-crash-archive)
#   2. Apply the D1 crash-monitor schema   (crash_issues / crash_events)
#
# Credentials: reads CLOUDFLARE_API_TOKEN (and optionally
# CLOUDFLARE_ACCOUNT_ID) from the environment or from .env — which is
# gitignored (`.env*` in .gitignore), so the token can NEVER enter git
# history. This script never echoes the token.
#
# Idempotent: safe to re-run (bucket "already exists" → skipped; migration
# uses CREATE TABLE / CREATE INDEX IF NOT EXISTS).
#
# Required token permissions (create at dash.cloudflare.com → My Profile →
# API Tokens → Create Token → Custom token, scoped to your account only):
#   Account | Workers R2 Storage | Edit    (bucket create)
#   Account | D1                  | Edit   (schema apply)
#   Account | Account Settings    | Read   (account discovery)
#
# Usage:
#   bash cloudflare/setup-crash-monitor.sh
# ═══════════════════════════════════════════════════════════════════════════
set -euo pipefail
cd "$(dirname "$0")/.."

# ── Load credentials from .env if present (values are never printed) ──────
if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

fail() { echo "✗ $1" >&2; exit 1; }
step() { echo "→ $1"; }
ok()   { echo "✓ $1"; }

[ -n "${CLOUDFLARE_API_TOKEN:-}" ] || fail "CLOUDFLARE_API_TOKEN is not set. Add it to .env (gitignored) or export it, then re-run."

WRANGLER=(npx --yes wrangler)

# ── Preflight: confirm the token authenticates ────────────────────────────
step "Checking Cloudflare authentication..."
AUTH_OUT="$("${WRANGLER[@]}" whoami 2>&1)" || fail "wrangler authentication failed — token invalid or lacking Account Settings: Read."
echo "$AUTH_OUT" | sed '/@/d'

# ── Auto-detect Account ID from whoami when not provided ──────────────────
if [ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]; then
  DETECTED="$(echo "$AUTH_OUT" | grep -oE '[a-f0-9]{32}' | head -n 1 || true)"
  if [ -n "$DETECTED" ]; then
    CLOUDFLARE_ACCOUNT_ID="$DETECTED"
    export CLOUDFLARE_ACCOUNT_ID
    ok "Account ID auto-detected from token."
  fi
fi

# ── Step 1: R2 archive bucket (OPTIONAL — D1-only mode works without it) ───
# Skip with SKIP_R2=1, or let a failure degrade to a warning: the monitor
# runs fully on D1 alone (ingest stores oversized payloads inline).
step "Creating R2 bucket 'qrendless-crash-archive' (optional, skippable)..."
if [ "${SKIP_R2:-0}" = "1" ]; then
  ok "SKIP_R2=1 — skipping R2 bucket (monitor runs D1-only)."
elif R2_OUT="$("${WRANGLER[@]}" r2 bucket create qrendless-crash-archive 2>&1)"; then
  ok "R2 bucket created."
elif echo "$R2_OUT" | grep -qiE "already exists|10004|occupied|in use"; then
  ok "R2 bucket already exists — skipped."
else
  echo "$R2_OUT" >&2
  echo "⚠ R2 unavailable (e.g. not enabled on the account) — continuing in D1-ONLY mode." >&2
  echo "  The monitor stores oversized payloads inline in D1; everything else is identical." >&2
fi

# ── Step 2: D1 schema ──────────────────────────────────────────────────────
step "Applying D1 crash-monitor schema to 'qrendless-db' (remote)..."
D1_ARGS=(d1 execute qrendless-db --file=./d1-migrations/0002_crash_monitor.sql --remote -y)
if D1_OUT="$("${WRANGLER[@]}" "${D1_ARGS[@]}" 2>&1)"; then
  ok "D1 schema applied."
else
  echo "$D1_OUT" >&2
  fail "D1 migration failed (check token has D1: Edit, or set CLOUDFLARE_ACCOUNT_ID in .env)."
fi

# ── Step 3: verify ─────────────────────────────────────────────────────────
step "Verifying crash tables exist in production D1..."
VERIFY_SQL="SELECT name FROM sqlite_master WHERE type='table' AND name IN ('crash_issues','crash_events') ORDER BY name;"
VERIFY_ARGS=(d1 execute qrendless-db --command "$VERIFY_SQL" --remote -y)
VERIFY_OUT="$("${WRANGLER[@]}" "${VERIFY_ARGS[@]}" 2>&1)" || fail "Verification query failed."
echo "$VERIFY_OUT" | grep -q "crash_issues" || fail "crash_issues table not found after migration."
echo "$VERIFY_OUT" | grep -q "crash_events" || fail "crash_events table not found after migration."
ok "crash_issues + crash_events present in production D1."

echo ""
echo "══════════════════════════════════════════════════════════════"
echo " Crash monitor production storage is READY."
echo ""
echo " Next: push to main → Pages auto-deploys → open"
echo " https://qrendless.pro/admin/crashes.html and connect with your"
echo " EXISTING ADMIN_TOKEN (same one the contact-form admin uses)."
echo ""
echo " Security tip: after this setup succeeds you can rotate/delete"
echo " this API token in the Cloudflare dashboard — it is no longer"
echo " needed for daily operation (the monitor runs itself)."
echo "══════════════════════════════════════════════════════════════"
