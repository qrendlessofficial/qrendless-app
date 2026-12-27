#!/usr/bin/env bash
# REGRESSION GATE (production) — run after EVERY deploy.
# 11 URLs all 200 · CSP 1 enforcing + 0 report-only (P1.2 removed) with
# required tokens · AdSense loader x1 · ads.txt pub id · sitemap 1853 locs ·
# /.env /.git/config /x.map all 403. (Browser smoke: scripts/smoke-code128.js)
set -u
B="https://qrendless.pro"
UA="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"
fail=0

echo "── 1. Eleven URLs must be 200 ──"
for p in "/" "/qr-generator/" "/barcode-generator/" "/barcode-generator/code-128/" "/pdf/" "/contact/" "/privacy/" "/ads.txt" "/sitemap.xml" "/robots.txt" "/.well-known/security.txt"; do
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 -A "$UA" "$B$p")
  ok=$([ "$code" = "200" ] && echo 1 || echo 0)
  [ "$ok" = "0" ] && fail=$((fail+1))
  echo "  $code  $p"
done

echo "── 2. CSP headers on / ──"
hdrs=$(curl -s -I --max-time 20 -A "$UA" "$B/")
enforce=$(printf '%s' "$hdrs" | grep -ci 'content-security-policy:')
report=$(printf '%s' "$hdrs" | grep -ci 'content-security-policy-report-only:')
echo "  enforcing: $enforce (want 1)   report-only: $report (want 0 — P1.2 removed)"
csp=$(printf '%s' "$hdrs" | grep -i 'content-security-policy:' | head -1)
fc=$(printf '%s' "$csp" | grep -oc 'fundingchoicesmessages' || true)
# Stage 2 (A+): script-src carries NO 'unsafe-inline' (pages ship externalized)
# plus EXACTLY ONE sha256 pin (QR print script); style-src keeps its two.
s2s=$(printf '%s' "$csp" | grep -o "script-src '[^;]*" | head -1)
ui=$(printf '%s' "$s2s" | grep -oc "'unsafe-inline'" || true)
pin=$(printf '%s' "$s2s" | grep -oc 'sha256-' || true)
styleui=$(printf '%s' "$csp" | grep -o "'unsafe-inline'" | wc -l | tr -d ' ')
sd=$(printf '%s' "$csp" | grep -oc 'strict-dynamic' || true)
echo "  script-src tokens: fundingchoices=$fc (want ≥1)  unsafe-inline=$ui (want 0)  sha256pin=$pin (want 1)  style-unsafe-inline=$styleui (want 2)  strict-dynamic=$sd (want 0)"
[ "$enforce" = "1" ] || fail=$((fail+1))
[ "$report" = "0" ] || fail=$((fail+1))
[ "$fc" -ge 1 ] || fail=$((fail+1))
[ "$ui" -eq 0 ] || fail=$((fail+1))
[ "$pin" -eq 1 ] || fail=$((fail+1))
[ "$styleui" -eq 2 ] || fail=$((fail+1))
[ "$sd" -eq 0 ] || fail=$((fail+1))

echo "── 3. AdSense loader on / (Stage 2: externalized) ──"
home=$(curl -s --max-time 20 -A "$UA" "$B/")
ads=$(printf '%s' "$home" | grep -oc 'id="adsense-loader" src="/_next/static/inline/' || true)
echo "  external adsense-loader refs: $ads (want exactly 1)"
[ "$ads" = "1" ] || fail=$((fail+1))

echo "── 4. ads.txt publisher id ──"
adstxt=$(curl -s --max-time 20 -A "$UA" "$B/ads.txt")
pub=$(printf '%s' "$adstxt" | grep -oc 'pub-2238618379690676' || true)
echo "  pub-2238618379690676 present: $pub"
[ "$pub" -ge 1 ] || fail=$((fail+1))

echo "── 5. sitemap <loc> count (want 1853) ──"
locs=$(curl -s --max-time 30 -A "$UA" "$B/sitemap.xml" | grep -o '<loc>' | wc -l | tr -d ' ')
echo "  locs: $locs"
[ "$locs" = "1853" ] || fail=$((fail+1))

echo "── 6. Sensitive paths must be 403 ──"
for p in "/.env" "/.git/config" "/x.map"; do
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 -A "$UA" "$B$p")
  ok=$([ "$code" = "403" ] && echo 1 || echo 0)
  [ "$ok" = "0" ] && fail=$((fail+1))
  echo "  $code  $p  (want 403)"
done

echo "──"
if [ "$fail" -eq 0 ]; then echo "REGRESSION GATE (curl half) PASS"; exit 0; else echo "REGRESSION GATE FAIL ($fail checks)"; exit 1; fi
