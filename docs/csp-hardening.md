# QREndless — CSP Hardening Record (Tier 0, Stage 1)

**Applied:** one-line replacement of the `Content-Security-Policy` value in
`public/_headers` (block `/*`). No other header, comment, pattern, or file touched.
Canonical policy: `docs/csp-policy.txt` (byte-for-byte target).
Gate scripts: `scripts/csp-smoke-test.sh`, `scripts/verify-guardrails.sh`.

## Deltas (verified by directive-level diff — exactly these 5, nothing else)

| Delta | Safety basis (verified against repo + live prod) |
| --- | --- |
| `+ script-src-attr 'none'` | 0 inline event handlers in codebase (React never emits `on*` attrs; all 283 `dangerouslySetInnerHTML` payloads are JSON-LD or the consent script). No-op. |
| `+ style-src-elem 'self' 'unsafe-inline' https://fonts.googleapis.com` | Full parity with existing `style-src`. 0 inline `<style>` elements today. No-op. |
| `+ style-src-attr 'unsafe-inline'` | 184 SSR React style attributes (440 `style={{` in source = superset). Required; NOT `'none'`. |
| `connect-src`: `www.google-analytics.com` → `*.google-analytics.com` + `*.analytics.google.com` | Pure addition — wildcard covers `www`. **Fixes live GA4 regional-beacon drops** (`region1.google-analytics.com/g/collect` was blocked by the exact-match source). |
| `base-uri 'self' → 'none'` | No `<base>` tag anywhere in `src/` or `public/` (grep-verified, incl. hand-written `public/offline/index.html`). No-op. |
| `frame-ancestors 'self' https://www.google.com → 'self'` | Only delta with observable behavior. `X-Frame-Options: SAMEORIGIN` already on `/*`; nothing legit frames the site; Googlebot is never framed; Translate iframes deprecated. Aligns CSP with declared XFO intent. |
| No `report-uri` | No collector exists; a dead endpoint is worse than none (master prompt §2.1). |

## What was deliberately NOT changed

- `script-src` untouched: `'unsafe-inline'` retained (25 inline scripts: RSC flight data,
  JSON-LD, inline consent default — layout.tsx:352), `www.google.com` retained pending
  Tier 0c canary (known JSONP bypass at `/complete/search?…&callback=`).
- `img-src`, `font-src`, `media-src`, `worker-src`, `frame-src`, `object-src`,
  `form-action`, `manifest-src`, `default-src`, `upgrade-insecure-requests`: byte-identical.
- robots.txt, sitemap.xml, canonicals, redirects, caching: untouched (§0.2).
- Ad/analytics/Turnstile/insights hosts: all still allowed (verified by gate scripts).

## Gates

- **Gate 1 (baseline, pre-change):** smoke 33/33 PASS, guardrails 17/17 PASS on live site.
- **Gate 2 (post-deploy):** run both scripts against `https://qrendless.pro` ×3 +
  all Section 8 curls + browser interaction test (calculator keyboard, QR generate).

## Rollback

```bash
git revert <this-commit> && git push   # Cloudflare Pages redeploys old policy automatically
```
Rollback point before this change: commit `cb704e8d`.

---

# P1.1 — JSONP Callback Bypass Closure (script-src host removal)

**Applied:** one precise token deletion in `public/_headers` (block `/*`):
`script-src` no longer lists `https://www.google.com`. No other directive,
host, line, comment, or file touched. Canonical mirror updated byte-for-byte
in `docs/csp-policy.txt` (verified by guardrails byte-identity check).

## Threat

`GET https://www.google.com/complete/search?client=chrome&q=test&callback=alert`
reflects the attacker-controlled `callback` parameter as executable JS — a
JSONP endpoint whitelisted in `script-src` = script-injection primitive that
defeats the entire allowlist.

## Empirical pre-deploy proof (2026-10-29, live production, read-only)

Script hosts ACTUALLY loaded by the live AdSense/GA runtime (via
`performance.getEntriesByType('resource')` on real pages):

| Page | Script hosts observed |
| --- | --- |
| `/qr-generator/` | self, pagead2.googlesyndication.com, static.cloudflareinsights.com, ep2.adtrafficquality.google |
| `/` | self, pagead2.googlesyndication.com, static.cloudflareinsights.com, ep2.adtrafficquality.google |

- **Zero script loads from www.google.com** on either page with the ad runtime active.
- The ad fill **iframe** IS served from `www.google.com` — a frame-src document,
  NOT a script → `frame-src` keeps `www.google.com` (untouched, by design).
- GA4 `g/collect` fires; console shows **zero CSP violations** (clean baseline).
- Codebase grep: 4 occurrences of `www.google.com` in `src/` are all plain
  `<a href>` links — no script loads. reCAPTCHA/Maps: not used.
- `img-src` / `connect-src` keep `www.google.com` (ad pixels / beacons) — untouched.

## Gate behavior

- `verify-guardrails.sh` now asserts, at repo AND live level, scoped to the
  `script-src` directive only: no `www.google.com`, `pagead2.googlesyndication.com`
  present.
- `csp-smoke-test.sh` section 3b: same closure check live + AdSense/GTM/Turnstile
  host presence.
- Pre-deploy run (this commit): file-level 24/24 PASS; live shows exactly the
  expected deploy-lag signature (live==repo flips to PASS when Pages builds).
- Post-deploy: run both scripts ×3, then 4-page browser verification
  (/, /qr-generator/, +2 tool pages): ads code present, consent flip →
  analytics_storage granted, GA4 g/collect → 204, Turnstile completes,
  zero console CSP violations.

## Decision tree (pre-agreed)

- Ads render post-deploy → keep (promote to apex = this deploy).
- Ads break → `git revert` + push; record
  "www.google.com retained because the ad runtime requires it; compensating
  control = Trusted Types (P1.2)".

## Rollback

```bash
git revert <this-commit> && git push
```
