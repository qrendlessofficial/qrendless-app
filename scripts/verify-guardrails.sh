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
REPO_RO=$(grep -v '^[[:space:]]*#' "$H" | grep -o 'Content-Security-Policy-Report-Only: .*' | head -1)
[ -z "$REPO_RO" ] && ok "no Report-Only emitter in _headers (removed 2026-12-10 speed fix)" || bad "stale Report-Only emitter still in _headers — remove it"
n_enf=$(grep -v '^[[:space:]]*#' "$H" | grep -c 'Content-Security-Policy:')
n_ro=$(grep -v '^[[:space:]]*#' "$H" | grep -c 'Content-Security-Policy-Report-Only:')
n_all=$(grep -v '^[[:space:]]*#' "$H" | grep -c 'Content-Security-Policy')
if [ "$n_enf" = "1" ] && [ "$n_ro" = "0" ] && [ "$n_all" = "1" ]; then
  ok "exactly ONE enforcing emitter, ZERO Report-Only emitters inside _headers"
else
  bad "_headers emitter counts: enforcing=$n_enf report-only=$n_ro total=$n_all (must be 1/0/1)"
fi

# Forbidden tokens — Section 0.2 hard stops. The single sha256- PIN (print
# script) is ALLOWED and asserted separately below; nonce-/sha384-/sha512-
# stay forbidden. NOTE: 'unsafe-eval' is matched QUOTED ('unsafe-eval') so the
# allowed, narrow 'wasm-unsafe-eval' token (WASM-compile-only enablement,
# CSP audit 2026-12) does not false-positive — bare 'unsafe-eval' (which
# would also enable JS eval()) remains forbidden.
TOKFAIL=0
for t in "strict-dynamic" "nonce-" "sha384-" "sha512-" "sandbox" "'unsafe-eval'" "report-uri"; do
  if echo "$REPO_CSP" | grep -qF "$t"; then bad "FORBIDDEN token in _headers CSP: $t"; TOKFAIL=1; fi
done
[ "$TOKFAIL" = "0" ] && ok "no forbidden tokens (strict-dynamic / nonce- / sha384- / sha512- / sandbox / unsafe-eval / report-uri)"
if echo "$REPO_CSP" | grep -qF "'wasm-unsafe-eval'"; then ok "'wasm-unsafe-eval' present (WASM engines: zbar/zxing/OCR/pdf.js)"; else bad "'wasm-unsafe-eval' MISSING from script-src — WASM features (barcode engines, OCR, pdf.js JPX/JBIG2) break"; fi
if echo "$REPO_CSP" | grep -qF "tessdata.projectnaptha.com"; then ok "tessdata.projectnaptha.com in connect-src (OCR language data)"; else bad "tessdata.projectnaptha.com MISSING from connect-src — PDF OCR language download fails"; fi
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
if echo "$REPO_SCRIPT_SRC" | grep -qF "*.googlesyndication.com"; then ok "repo script-src: AdSense runtime host wildcard intact"; else bad "repo script-src: *.googlesyndication.com MISSING — ads would die"; fi

# P1.2 Report-Only header was REMOVED (speed fix 2026-12-10). It must stay
# gone: it generated 12+ violation POSTs per page load. The collector
# endpoint itself stays live (204) for legacy SW-cached pages.
grep -v '^[[:space:]]*#' "$H" | grep -qF "require-trusted-types-for" && bad "stale require-trusted-types-for directive found in _headers" || ok "no trusted-types directive in _headers (P1.2 header removed)"
grep -v '^[[:space:]]*#' "$H" | grep -qF "report-uri /api/csp-report" && bad "stale report-uri directive found in _headers" || ok "no report-uri in _headers (enforcing CSP stays collector-free)"

# Required hosts — ads / analytics / Turnstile / insights
for h in *.googlesyndication.com *.doubleclick.net *.googleadservices.com www.googletagmanager.com google-analytics.com static.cloudflareinsights.com challenges.cloudflare.com; do
  echo "$REPO_CSP" | grep -qF "$h" && ok "guardrail host allowed: $h" || bad "REQUIRED HOST MISSING from _headers CSP: $h"
done
# P6: GA4 cookieless ga-audiences pixel is served from the VISITOR's regional
# www.google.<TLD> host — the img-src regional list must stay present.
echo "$REPO_CSP" | grep -o "img-src '[^;]*" | head -1 | grep -qF "*.google.co.in" && ok "guardrail: img-src GA4 regional pixel domains present (P6)" || bad "img-src regional google domains MISSING from _headers CSP — GA4 ga-audiences pixel blocked again"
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
  if [ "$REPO_CSP" = "$POLICY_CSP" ]; then ok "_headers enforcing CSP == docs/csp-policy.txt (byte-identical)"
  elif echo "$REPO_CSP" | grep -qF 'script-src-attr'; then bad "_headers enforcing CSP DIFFERS from docs/csp-policy.txt"
  else echo "INFO: pre-Stage-1 repo policy — byte-comparison vs canonical deferred"; fi
  grep -v '^#' "$P" | grep -qF 'Content-Security-Policy-Report-Only:' && bad "docs/csp-policy.txt still carries a Report-Only line — remove it" || ok "docs/csp-policy.txt: Report-Only removed in sync with _headers"
else
  bad "docs/csp-policy.txt missing (canonical policy not committed)"
fi

# ── Live-level checks ────────────────────────────────────────────────────────
LIVE_HDRS=$(curl -sI --max-time 25 "$BASE_URL/" | tr -d '\r')
LIVE_CSP=$(echo "$LIVE_HDRS" | grep -i '^content-security-policy:' | head -1 | cut -d' ' -f2-)
LIVE_RO_N=$(echo "$LIVE_HDRS" | grep -ci '^content-security-policy-report-only:')
n=$(echo "$LIVE_HDRS" | grep -ci '^content-security-policy:')
[ "$n" = "1" ] && ok "live: exactly 1 enforcing CSP header on /" || bad "live: enforcing CSP header count = $n"
[ "$LIVE_RO_N" = "0" ] && ok "live: 0 Report-Only headers (speed fix live)" || bad "live: Report-Only header still present ($LIVE_RO_N) — deploy propagation pending"
if [ -n "$LIVE_CSP" ] && [ "$LIVE_CSP" = "$REPO_CSP" ]; then ok "live enforcing CSP == _headers CSP (single source of truth)"
elif [ -n "$LIVE_CSP" ]; then bad "live enforcing CSP DIFFERS from _headers — an extra emitter (Transform Rule/Worker) exists? REVERT until resolved"
else bad "live enforcing CSP unreadable at $BASE_URL"; fi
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
