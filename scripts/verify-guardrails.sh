#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════════════
# QREndless — guardrail verifier (master prompt Section 0.2 hard stops)
# ═══════════════════════════════════════════════════════════════════════════
# Checks BOTH the repo file (public/_headers) and the live header, and proves
# they are byte-identical (single emitter). Exit 0 = pass, 1 = FAIL → REVERT.
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BASE_URL="${BASE_URL:-https://qrendless.pro}"
H="$ROOT/public/_headers"
P="$ROOT/docs/csp-policy.txt"
PASS=0; FAIL=0
ok()  { PASS=$((PASS+1)); echo "PASS: $1"; }
bad() { FAIL=$((FAIL+1)); echo "FAIL: $1"; }

echo "════════════════════════════════════════════"
echo " GUARDRAILS — repo: public/_headers | live: $BASE_URL"
echo "════════════════════════════════════════════"

# ── File-level checks ────────────────────────────────────────────────────────
if [ -f "$H" ]; then ok "_headers exists"; else bad "_headers missing"; exit 1; fi
REPO_CSP=$(grep -o 'Content-Security-Policy: .*' "$H" | head -1 | sed 's/^Content-Security-Policy: //')
[ -n "$REPO_CSP" ] && ok "CSP line present in _headers ($(echo "$REPO_CSP" | wc -c) bytes)" || bad "CSP line missing in _headers"
n=$(grep -v '^[[:space:]]*#' "$H" | grep -c 'Content-Security-Policy:')
[ "$n" = "1" ] && ok "exactly ONE CSP emitter inside _headers" || bad "_headers contains $n non-comment CSP lines (must be 1)"

# Forbidden tokens — Section 0.2 hard stops
TOKFAIL=0
for t in "strict-dynamic" "nonce-" "sha256-" "sha384-" "sha512-" "sandbox" "unsafe-eval" "report-uri"; do
  if echo "$REPO_CSP" | grep -qF "$t"; then bad "FORBIDDEN token in _headers CSP: $t"; TOKFAIL=1; fi
done
[ "$TOKFAIL" = "0" ] && ok "no forbidden tokens (strict-dynamic / nonce- / sha256- / sandbox / unsafe-eval / report-uri)"
if echo "$REPO_CSP" | grep -qF "style-src-attr 'none'"; then bad "style-src-attr 'none' present (184 React attrs would break)"; else ok "style-src-attr is not 'none'"; fi
if echo "$REPO_CSP" | grep -qF "'unsafe-inline'"; then ok "'unsafe-inline' still present in script-src (required)"; else bad "'unsafe-inline' MISSING from _headers CSP"; fi

# Required hosts — ads / analytics / Turnstile / insights
for h in pagead2.googlesyndication.com tpc.googlesyndication.com googleads.g.doubleclick.net www.googletagmanager.com google-analytics.com static.cloudflareinsights.com challenges.cloudflare.com; do
  echo "$REPO_CSP" | grep -qF "$h" && ok "guardrail host allowed: $h" || bad "REQUIRED HOST MISSING from _headers CSP: $h"
done
if echo "$REPO_CSP" | grep -qF 'script-src-attr'; then
  echo "$REPO_CSP" | grep -qF 'analytics.google.com' && ok "guardrail host allowed: analytics.google.com (Stage 1)" || bad "REQUIRED HOST MISSING: analytics.google.com"
else
  echo "INFO: pre-Stage-1 repo policy — *.analytics.google.com not yet required"
fi

# _headers parser sanity: path patterns must only use trailing '*' glob
# (a '*' inside a filename pattern breaks the ENTIRE CF _headers parser)
BADPAT=$(grep -E '^/' "$H" | grep '\*' | grep -vE '\*[[:space:]]*$' || true)
if [ -z "$BADPAT" ]; then ok "no mid-filename wildcards in _headers (parser safe)"; else bad "mid-filename wildcard pattern(s) detected — parser will break: $BADPAT"; fi

# Canonical policy file must exist and match _headers byte-for-byte
# (strict once Stage 1 is applied; deferred in pre-Stage-1 baseline state)
if [ -f "$P" ]; then
  POLICY_CSP=$(grep -v '^#' "$P" | grep -v '^[[:space:]]*$' | tail -1)
  if [ "$REPO_CSP" = "$POLICY_CSP" ]; then ok "_headers CSP == docs/csp-policy.txt (byte-identical)"
  elif echo "$REPO_CSP" | grep -qF 'script-src-attr'; then bad "_headers CSP DIFFERS from docs/csp-policy.txt"
  else echo "INFO: pre-Stage-1 repo policy — byte-comparison vs canonical deferred"; fi
else
  bad "docs/csp-policy.txt missing (canonical policy not committed)"
fi

# ── Live-level checks ────────────────────────────────────────────────────────
LIVE_HDRS=$(curl -sI --max-time 25 "$BASE_URL/" | tr -d '\r')
LIVE_CSP=$(echo "$LIVE_HDRS" | grep -i '^content-security-policy:' | head -1 | cut -d' ' -f2-)
n=$(echo "$LIVE_HDRS" | grep -ci '^content-security-policy')
[ "$n" = "1" ] && ok "live: exactly 1 CSP header on /" || bad "live: CSP header count = $n"
if [ -n "$LIVE_CSP" ] && [ "$LIVE_CSP" = "$REPO_CSP" ]; then ok "live CSP == _headers CSP (single source of truth)"
elif [ -n "$LIVE_CSP" ]; then bad "live CSP DIFFERS from _headers — an extra emitter (Transform Rule/Worker) exists? REVERT until resolved"
else bad "live CSP unreadable at $BASE_URL"; fi
c=$(curl -s -o /dev/null -w '%{http_code}' --max-time 25 "$BASE_URL/nonexistent-abc123.map")
[ "$c" = "403" ] && ok "live: .map still 403 (WAF rule intact)" || bad "live: .map => $c (must stay 403)"

echo "────────────────────────────────────────────"
if [ "$FAIL" = "0" ]; then
  echo "RESULT: GUARDRAILS PASS — $PASS checks passed, 0 failed"
  exit 0
else
  echo "RESULT: GUARDRAIL FAIL — $FAIL failing check(s) of $((PASS+FAIL)). REVERT NOW."
  exit 1
fi
