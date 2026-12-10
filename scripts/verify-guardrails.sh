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
REPO_RO=$(grep -o 'Content-Security-Policy-Report-Only: .*' "$H" | head -1 | sed 's/^Content-Security-Policy-Report-Only: //')
[ -n "$REPO_RO" ] && ok "Report-Only line present in _headers ($(echo "$REPO_RO" | wc -c) bytes)" || bad "Report-Only line missing in _headers"
n_enf=$(grep -v '^[[:space:]]*#' "$H" | grep -c 'Content-Security-Policy:')
n_ro=$(grep -v '^[[:space:]]*#' "$H" | grep -c 'Content-Security-Policy-Report-Only:')
n_all=$(grep -v '^[[:space:]]*#' "$H" | grep -c 'Content-Security-Policy')
if [ "$n_enf" = "1" ] && [ "$n_ro" = "1" ] && [ "$n_all" = "2" ]; then
  ok "exactly ONE enforcing + ONE Report-Only emitter inside _headers"
else
  bad "_headers emitter counts: enforcing=$n_enf report-only=$n_ro total=$n_all (must be 1/1/2)"
fi

# Forbidden tokens — Section 0.2 hard stops. The single sha256- PIN (print
# script) is ALLOWED and asserted separately below; nonce-/sha384-/sha512-
# stay forbidden.
TOKFAIL=0
for t in "strict-dynamic" "nonce-" "sha384-" "sha512-" "sandbox" "unsafe-eval" "report-uri"; do
  if echo "$REPO_CSP" | grep -qF "$t"; then bad "FORBIDDEN token in _headers CSP: $t"; TOKFAIL=1; fi
done
[ "$TOKFAIL" = "0" ] && ok "no forbidden tokens (strict-dynamic / nonce- / sha384- / sha512- / sandbox / unsafe-eval / report-uri)"
if echo "$REPO_CSP" | grep -qF "style-src-attr 'none'"; then bad "style-src-attr 'none' present (184 React attrs would break)"; else ok "style-src-attr is not 'none'"; fi
# Stage 2 (A+): unsafe-inline is FORBIDDEN in script-src (pages ship
# externalized), REQUIRED in style-src-elem/style-src-attr.
REPO_SCRIPT_SRC=$(echo "$REPO_CSP" | grep -o "script-src '[^;]*" | head -1)
if echo "$REPO_SCRIPT_SRC" | grep -qF "'unsafe-inline'"; then bad "'unsafe-inline' still in script-src — grade capped at A (Stage 2 regression)"; else ok "script-src has no 'unsafe-inline' (Stage 2 / A+ path)"; fi
if echo "$REPO_CSP" | grep -qF "style-src-attr 'unsafe-inline'"; then ok "style-src-attr 'unsafe-inline' kept (React attrs)"; else bad "style-src-attr lost 'unsafe-inline'"; fi
if echo "$REPO_CSP" | grep -qF "style-src-elem 'self' 'unsafe-inline'"; then ok "style-src-elem 'unsafe-inline' kept (runtime <style>)"; else bad "style-src-elem lost 'unsafe-inline'"; fi
# Stage 2 pin — EXACTLY ONE, byte-equal to the print-script constant.
PIN='sha256-8G3CRgBcBzRJHkwuMk7MNapBQTTjVh0eWNhCMhe2F7I='
PIN_COUNT=$(echo "$REPO_SCRIPT_SRC" | grep -oc 'sha256-' || true)
if [ "$PIN_COUNT" = "1" ] && echo "$REPO_SCRIPT_SRC" | grep -qF "$PIN"; then ok "exactly ONE sha256 pin and it is the QR print-script constant"; else bad "script-src pin check: count=$PIN_COUNT (want 1, byte-equal $PIN)"; fi
if echo "$REPO_SCRIPT_SRC" | grep -qE 'data:|blob:'; then bad "script-src carries data:/blob: — A+ cap regression"; else ok "script-src: no data:/blob: sources"; fi

# P1.1 JSONP bypass closure — check is scoped to the script-src directive ONLY
# (frame-src / img-src / connect-src legitimately keep www.google.com).
# REPO_SCRIPT_SRC extracted above (Stage 2 section).
if echo "$REPO_SCRIPT_SRC" | grep -qF "www.google.com"; then
  bad "www.google.com in script-src — JSONP callback bypass OPEN (P1.1 regression)"
else
  ok "repo script-src: no www.google.com (JSONP bypass closed, P1.1)"
fi
if echo "$REPO_SCRIPT_SRC" | grep -qF "pagead2.googlesyndication.com"; then ok "repo script-src: AdSense runtime host intact"; else bad "repo script-src: pagead2.googlesyndication.com MISSING — ads would die"; fi

# Report-Only (P1.2) shape — TT-only, logs via collector, can never enforce
if [ -n "$REPO_RO" ]; then
  echo "$REPO_RO" | grep -qF "require-trusted-types-for 'script'" && ok "RO: require-trusted-types-for 'script'" || bad "RO missing require-trusted-types-for 'script'"
  echo "$REPO_RO" | grep -qF "trusted-types 'none'" && ok "RO: trusted-types 'none'" || bad "RO missing trusted-types 'none'"
  echo "$REPO_RO" | grep -qF "report-uri /api/csp-report" && ok "RO: report-uri wired to /api/csp-report" || bad "RO missing report-uri /api/csp-report"
  echo "$REPO_RO" | grep -qE 'default-src|script-src |style-src ' && bad "RO must stay TT-only (found src directive)" || ok "RO: TT-only shape (no src directives)"
else
  bad "Report-Only line missing from _headers (P1.2 not applied?)"
fi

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
  # Enforcing policy is stored BARE (no header name) in csp-policy.txt —
  # take the last non-comment line that is NOT the Report-Only line.
  POLICY_CSP=$(grep -v '^#' "$P" | grep -v '^[[:space:]]*$' | grep -v '^Content-Security-Policy-Report-Only:' | tail -1)
  POLICY_RO=$(grep -v '^#' "$P" | grep -v '^[[:space:]]*$' | grep '^Content-Security-Policy-Report-Only: ' | tail -1 | sed 's/^Content-Security-Policy-Report-Only: //')
  if [ "$REPO_CSP" = "$POLICY_CSP" ]; then ok "_headers enforcing CSP == docs/csp-policy.txt (byte-identical)"
  elif echo "$REPO_CSP" | grep -qF 'script-src-attr'; then bad "_headers enforcing CSP DIFFERS from docs/csp-policy.txt"
  else echo "INFO: pre-Stage-1 repo policy — byte-comparison vs canonical deferred"; fi
  if [ "$REPO_RO" = "$POLICY_RO" ]; then ok "_headers Report-Only == docs/csp-policy.txt (byte-identical)"
  else bad "_headers Report-Only DIFFERS from docs/csp-policy.txt"; fi
else
  bad "docs/csp-policy.txt missing (canonical policy not committed)"
fi

# ── Live-level checks ────────────────────────────────────────────────────────
LIVE_HDRS=$(curl -sI --max-time 25 "$BASE_URL/" | tr -d '\r')
LIVE_CSP=$(echo "$LIVE_HDRS" | grep -i '^content-security-policy:' | head -1 | cut -d' ' -f2-)
LIVE_RO=$(echo "$LIVE_HDRS" | grep -i '^content-security-policy-report-only:' | head -1 | cut -d' ' -f2-)
n=$(echo "$LIVE_HDRS" | grep -ci '^content-security-policy:')
[ "$n" = "1" ] && ok "live: exactly 1 enforcing CSP header on /" || bad "live: enforcing CSP header count = $n"
n=$(echo "$LIVE_HDRS" | grep -ci '^content-security-policy-report-only:')
[ "$n" = "1" ] && ok "live: exactly 1 Report-Only header on /" || bad "live: Report-Only header count = $n"
if [ -n "$LIVE_CSP" ] && [ "$LIVE_CSP" = "$REPO_CSP" ]; then ok "live enforcing CSP == _headers CSP (single source of truth)"
elif [ -n "$LIVE_CSP" ]; then bad "live enforcing CSP DIFFERS from _headers — an extra emitter (Transform Rule/Worker) exists? REVERT until resolved"
else bad "live enforcing CSP unreadable at $BASE_URL"; fi
if [ -n "$LIVE_RO" ] && [ "$LIVE_RO" = "$REPO_RO" ]; then ok "live Report-Only == _headers Report-Only"
else bad "live Report-Only DIFFERS from/missing vs _headers"; fi
c=$(curl -s -o /dev/null -w '%{http_code}' --max-time 25 "$BASE_URL/nonexistent-abc123.map")
[ "$c" = "403" ] && ok "live: .map still 403 (WAF rule intact)" || bad "live: .map => $c (must stay 403)"

# P1.1 live regression check — scoped to live script-src only
LIVE_SCRIPT_SRC=$(echo "$LIVE_CSP" | grep -o "script-src '[^;]*" | head -1)
if [ -n "$LIVE_SCRIPT_SRC" ]; then
  if echo "$LIVE_SCRIPT_SRC" | grep -qF "www.google.com"; then
    bad "live script-src: www.google.com present — P1.1 not deployed or regressed"
  else
    ok "live script-src: no www.google.com (JSONP bypass closed at edge, P1.1)"
  fi
else
  bad "live script-src directive unreadable"
fi

echo "────────────────────────────────────────────"
if [ "$FAIL" = "0" ]; then
  echo "RESULT: GUARDRAILS PASS — $PASS checks passed, 0 failed"
  exit 0
else
  echo "RESULT: GUARDRAIL FAIL — $FAIL failing check(s) of $((PASS+FAIL)). REVERT NOW."
  exit 1
fi
