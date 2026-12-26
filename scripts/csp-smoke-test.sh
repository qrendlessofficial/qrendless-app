#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════════════
# QREndless — CSP smoke test (master prompt Section 2.3 Gate 2 / Section 1 Gate 1)
# ═══════════════════════════════════════════════════════════════════════════
# Usage:  bash scripts/csp-smoke-test.sh
#         (old csp.qrendless.pro canary subdomain removed — all *.qrendless.pro subdomains 301 to the apex)
#
# Exit 0 = "RESULT: CSP change is safe"   |   Exit 1 = FAIL → REVERT.
# The script is state-aware: on a pre-Stage-1 policy it enforces baseline
# invariants only (Gate 1); once Stage-1 tokens appear it enforces them (Gate 2).
set -u
BASE_URL="${BASE_URL:-https://qrendless.pro}"
PASS=0; FAIL=0
ok()  { PASS=$((PASS+1)); echo "PASS: $1"; }
bad() { FAIL=$((FAIL+1)); echo "FAIL: $1"; }
info() { echo "INFO: $1"; }
hdr()  { curl -sI --max-time 25 "$1"; }
code() { curl -s -o /dev/null -w '%{http_code}' --max-time 25 "$1"; }

echo "════════════════════════════════════════════"
echo " CSP SMOKE TEST — $BASE_URL"
echo "════════════════════════════════════════════"

# ── 1. Exactly one ENFORCING CSP header + ZERO Report-Only (P1.2 removed) ────
n=$(hdr "$BASE_URL/" | grep -ci '^content-security-policy:')
[ "$n" = "1" ] && ok "exactly 1 enforcing CSP header on /" || bad "enforcing CSP header count on / = $n (must be 1)"
n=$(hdr "$BASE_URL/" | grep -ci '^content-security-policy-report-only:')
[ "$n" = "0" ] && ok "0 CSP Report-Only headers on / (P1.2 removed — speed fix)" || bad "Report-Only header count on / = $n (must be 0)"

# ── 2. Fetch full policy ─────────────────────────────────────────────────────
CSP=$(hdr "$BASE_URL/" | tr -d '\r' | grep -i '^content-security-policy:' | head -1 | cut -d' ' -f2-)
if [ -n "$CSP" ]; then ok "CSP header readable ($(echo "$CSP" | wc -c) bytes)"; else bad "CSP unreadable"; fi
has() { echo "$CSP" | grep -qF "$1"; }

# ── 2b. Report-Only (P1.2) header must be GONE (removed 2026-12-10 speed fix)
RO=$(hdr "$BASE_URL/" | tr -d '\r' | grep -i '^content-security-policy-report-only:' | head -1 | cut -d' ' -f2-)
[ -z "$RO" ] && ok "Report-Only header absent at / (no violation-POST churn)" || bad "stale Report-Only header still live at / — remove or wait for deploy propagation"
# Collector liveness: POST must answer 204 (append-only, silent)
c=$(curl -s -o /dev/null -w '%{http_code}' -X POST --max-time 25 "$BASE_URL/api/csp-report" -H 'Content-Type: application/csp-report' --data '{}')
[ "$c" = "204" ] && ok "csp-report collector live (204)" || bad "POST /api/csp-report => $c (expected 204)"

# ── 3. Invariants that must hold in EVERY state ──────────────────────────────
# Stage 2 (A+): unsafe-inline is FORBIDDEN in script-src (all pages ship
# externalized via scripts/externalize-inline-scripts.js) and REQUIRED in
# style-src-elem / style-src-attr.
S2S_FULL=$(echo "$CSP" | grep -o "script-src '[^;]*" | head -1)
if echo "$S2S_FULL" | grep -qF "'unsafe-inline'"; then bad "'unsafe-inline' in script-src — grade capped at A (Stage 2 regression)"; else ok "script-src: no 'unsafe-inline' (Stage 2 / A+)"; fi
if echo "$CSP" | grep -qF "style-src-attr 'unsafe-inline'"; then ok "style-src-attr 'unsafe-inline' (React attrs safe)"; else info "style-src-attr missing 'unsafe-inline'"; fi
if echo "$CSP" | grep -qF "style-src-elem 'self' 'unsafe-inline'"; then ok "style-src-elem 'unsafe-inline' (runtime <style> safe)"; else info "style-src-elem missing 'unsafe-inline'"; fi
has "default-src 'none'" && ok "default-src 'none'" || bad "default-src 'none' missing"
if has "style-src-attr 'none'"; then bad "style-src-attr 'none' — 184 React style attrs would break"; fi
if echo "$CSP" | grep -qF 'strict-dynamic'; then bad "'strict-dynamic' present — FORBIDDEN"; else ok "no strict-dynamic"; fi
if echo "$CSP" | grep -qE 'nonce-|sha384-|sha512-'; then bad "nonce-/sha384-/sha512- source present — FORBIDDEN (static export)"; else ok "no nonce-/sha384-/sha512- sources"; fi
PIN='sha256-8G3CRgBcBzRJHkwuMk7MNapBQTTjVh0eWNhCMhe2F7I='
PIN_N=$(echo "$S2S_FULL" | grep -oc 'sha256-' || true)
if [ "$PIN_N" = "1" ] && echo "$S2S_FULL" | grep -qF "$PIN"; then ok "exactly ONE sha256 pin == QR print-script constant"; else bad "sha256 pin check: count=$PIN_N (want 1, byte-equal print constant)"; fi
if echo "$S2S_FULL" | grep -qE 'data:|blob:'; then bad "script-src carries data:/blob: — A+ cap regression"; else ok "script-src: no data:/blob:"; fi
if has "'unsafe-eval'"; then bad "'unsafe-eval' present — should stay absent"; else ok "no unsafe-eval"; fi
# WASM enablement (CSP audit 2026-12): 'wasm-unsafe-eval' gates ONLY WebAssembly
# compilation — barcode engines (zbar/zxing), PDF OCR core, pdf.js JPX/JBIG2.
if has "'wasm-unsafe-eval'"; then ok "'wasm-unsafe-eval' present (WASM engines enabled)"; else bad "'wasm-unsafe-eval' MISSING — barcode/OCR/pdf.js WASM features blocked"; fi
if has "tessdata.projectnaptha.com"; then ok "tessdata.projectnaptha.com in connect-src (OCR language data)"; else bad "tessdata.projectnaptha.com MISSING from connect-src — OCR language download fails"; fi
if curl -s -o /dev/null -w '%{http_code}' --max-time 25 "$BASE_URL/vendor/tesseract/worker.min.js" | grep -q "200"; then ok "self-hosted tesseract worker reachable"; else bad "GET /vendor/tesseract/worker.min.js not 200 — OCR engine self-host missing"; fi
if curl -s -o /dev/null -w '%{http_code}' --max-time 25 "$BASE_URL/wasm/openjpeg.wasm" | grep -q "200"; then ok "pdf.js openjpeg.wasm reachable"; else bad "GET /wasm/openjpeg.wasm not 200 — pdf.js JPX decoder self-host missing"; fi
if has "sandbox"; then bad "sandbox present — FORBIDDEN (breaks canvas/blob/storage)"; else ok "no sandbox directive"; fi

# ── 3b. P1.1 JSONP bypass closure (script-src-scoped) ───────────────────────
# www.google.com/complete/search?...&callback=X reflects attacker callbacks.
# Removed from script-src ONLY — frame-src/img-src/connect-src keep it (ad fill
# iframe + pixels + beacons). Gate: script-src must NOT list www.google.com,
# AdSense runtime host must stay present. (S2S_FULL extracted in section 3.)
S2S="$S2S_FULL"
if [ -n "$S2S" ]; then
  if echo "$S2S" | grep -qF "www.google.com"; then
    bad "www.google.com in script-src — JSONP bypass OPEN (P1.1 not deployed/regressed)"
  else
    ok "script-src: no www.google.com (JSONP bypass closed, P1.1)"
  fi
  echo "$S2S" | grep -qF "*.googlesyndication.com" && ok "script-src: AdSense runtime host wildcard intact" || bad "script-src: *.googlesyndication.com MISSING — ads would die"
  echo "$S2S" | grep -qF "www.googletagmanager.com" && ok "script-src: GTM host intact" || bad "script-src: www.googletagmanager.com MISSING — GA4 would die"
  echo "$S2S" | grep -qF "challenges.cloudflare.com" && ok "script-src: Turnstile host intact" || bad "script-src: challenges.cloudflare.com MISSING — Turnstile would die"
else
  info "no script-src directive found (pre-Stage-1 baseline state)"
fi

# ── 4. Stage-1 tokens (enforced once present) ────────────────────────────────
if has "script-src-attr"; then
  has "script-src-attr 'none'" && ok "script-src-attr 'none' (Stage 1 live)" || bad "script-src-attr present but not 'none'"
else
  info "pre-Stage-1 policy (no script-src-attr) — Gate 1 baseline mode"
fi
if has "base-uri 'none'"; then ok "base-uri 'none' (Stage 1 live)"
elif has "base-uri 'self'"; then info "base-uri 'self' (pre-Stage-1)"
else bad "base-uri directive missing"; fi
if has "frame-ancestors 'self'"; then
  if echo "$CSP" | grep -qF "frame-ancestors 'self' https://"; then info "frame-ancestors still allows external framer (pre-Stage-1)"; else ok "frame-ancestors 'self' only (Stage 1 live)"; fi
else bad "frame-ancestors directive missing"; fi
if has "report-uri"; then bad "report-uri present (must be absent until a collector exists)"; else ok "no report-uri"; fi

# ── 5. Required hosts — ads / analytics / Turnstile / insights / fonts ──────
for h in *.googlesyndication.com *.doubleclick.net *.googleadservices.com www.googletagmanager.com google-analytics.com static.cloudflareinsights.com challenges.cloudflare.com fonts.googleapis.com fonts.gstatic.com; do
  has "$h" && ok "required host allowed: $h" || bad "REQUIRED HOST MISSING: $h"
done
# P6: GA4 cookieless ga-audiences pixel is served from the VISITOR's regional
# www.google.<TLD> host — the img-src regional list must stay present.
if echo "$CSP" | grep -o "img-src '[^;]*" | head -1 | grep -qF "*.google.co.in"; then ok "img-src: GA4 regional pixel domains present (P6)"; else bad "img-src: regional google domains MISSING — GA4 ga-audiences pixel blocked again"; fi
if has "script-src-attr"; then
  has "analytics.google.com" && ok "required host allowed: analytics.google.com (Stage 1)" || bad "REQUIRED HOST MISSING: analytics.google.com"
fi

# ── 6. No-harm invariants — 10 URLs must stay 200 ────────────────────────────
for p in / /qr-generator/ /pdf/ /blog/is-your-qr-code-secure/ /robots.txt /sitemap.xml /ads.txt /manifest.json /sw.js; do
  c=$(code "$BASE_URL$p")
  [ "$c" = "200" ] && ok "200 $p" || bad "$p => $c (must be 200)"
done

# ── 7. Monetization intact ───────────────────────────────────────────────────
# Stage 2: the AdSense loader is EXTERNALIZED (inline script moved to
# /_next/static/inline/<sha256>.js) — verify the HTML still wires it via
# id="adsense-loader" + external src, and the external file carries the pub id.
curl -s --max-time 25 "$BASE_URL/ads.txt" | grep -qF "pub-2238618379690676" && ok "ads.txt publisher id intact" || bad "ads.txt publisher id missing"
LOADER_SRC=$(curl -s --max-time 25 "$BASE_URL/qr-generator/" | grep -o 'id="adsense-loader" src="\(/_next/static/inline/[0-9a-f]\{64\}\.js\)"' | grep -o '/_next/static/inline/[0-9a-f]\{64\}\.js' | head -1)
if [ -n "$LOADER_SRC" ]; then
  ok "AdSense loader wired on /qr-generator/ -> $LOADER_SRC"
  c=$(curl -s --max-time 25 "$BASE_URL$LOADER_SRC" | grep -cF "ca-pub-2238618379690676")
  [ "${c:-0}" -ge 1 ] && ok "AdSense external loader carries pub id" || bad "AdSense external loader lost pub id — ads would die"
else
  bad "AdSense loader missing on /qr-generator/ (no id=\"adsense-loader\" external ref)"
fi

# ── 8. WAF source-map rule must stay enabled ────────────────────────────────
c=$(code "$BASE_URL/nonexistent-abc123.map")
[ "$c" = "403" ] && ok ".map still blocked (403)" || bad ".map => $c (must stay 403 — WAF rule disabled?)"

# ── 9. SW carries exactly 1 enforcing + 0 Report-Only (/* block covers all) ──
n=$(hdr "$BASE_URL/sw.js" | grep -ci '^content-security-policy:')
[ "$n" = "1" ] && ok "sw.js carries exactly 1 enforcing CSP header" || bad "sw.js enforcing CSP count = $n"
n=$(hdr "$BASE_URL/sw.js" | grep -ci '^content-security-policy-report-only:')
[ "$n" = "0" ] && ok "sw.js carries 0 Report-Only headers (P1.2 removed)" || bad "sw.js Report-Only count = $n (must be 0)"

echo "────────────────────────────────────────────"
if [ "$FAIL" = "0" ]; then
  echo "RESULT: CSP change is safe — $PASS checks passed, 0 failed"
  exit 0
else
  echo "RESULT: GATE FAILED — $FAIL failing check(s) of $((PASS+FAIL)). REVERT NOW."
  exit 1
fi
