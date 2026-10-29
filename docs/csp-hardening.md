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
