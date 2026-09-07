# Strix Live Site Security Audit — qrendless.pro

**Date:** 2026-09-07
**Tool:** Strix CLI v1.6.2 (installed at `~/.strix/bin/strix`) + manual live audit
**Target:** https://qrendless.pro
**Method:** Manual live security audit (Strix AI engine requires Docker, which is unavailable in this sandbox — instructions for the full AI pentest are at the bottom)

---

## 1. Executive Summary

| Area | Status |
|------|--------|
| HTTP Security Headers | EXCELLENT |
| SSL/TLS | EXCELLENT |
| Sensitive File Exposure | CLEAN (all 404) |
| robots.txt / AI bot policy | CORRECT |
| Contact Form Security (Turnstile) | WORKING |
| XSS Reflection | NONE detected |
| Page Rendering | CLEAN (0 console errors) |
| Footer Link Navigation | FIXED & WORKING |
| Mobile Responsiveness | PASS (no horizontal scroll) |
| PWA Manifest | VALID |

**Overall:** The live site is in strong security posture. No critical vulnerabilities found in this audit. Recommended next step: run the full Strix AI pentest on a Docker-enabled machine (instructions in §9).

---

## 2. HTTP Security Headers (https://qrendless.pro/)

| Header | Value | Rating |
|--------|-------|--------|
| Strict-Transport-Security | `max-age=31536000; includeSubDomains; preload` | Excellent (HSTS preload) |
| Content-Security-Policy | `default-src 'none'; ... object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; upgrade-insecure-requests` | Excellent |
| X-Content-Type-Options | `nosniff` | Pass |
| X-Frame-Options | `SAMEORIGIN` | Pass |
| Referrer-Policy | `strict-origin-when-cross-origin` | Pass |
| Permissions-Policy | `camera=(self), microphone=(), geolocation=(), interest-cohort=(), clipboard-write=(self), web-share=(self)` | Excellent (FLoC blocked) |
| Cross-Origin-Opener-Policy | `same-origin` | Pass |
| Cross-Origin-Resource-Policy | `same-origin` | Pass |
| Reporting (NEL + report-to) | Configured | Pass |

**CSP note:** `script-src`/`style-src` include `'unsafe-inline'` (common for Next.js). Tightening with nonces is possible but not critical. Google Ads domains are explicitly allow-listed (required for AdSense).

---

## 3. SSL / TLS

- **Issuer:** Google Trust Services (CN=WE1) — Cloudflare-managed universal SSL
- **Validity:** Jul 31 2026 → Oct 29 2026 (auto-rotating)
- **SAN:** DNS:qrendless.pro
- **Protocols:** TLS 1.2 + TLS 1.3 enabled
- **Ciphers:** ECDHE-ECDSA-CHACHA20-POLY1305 (1.2), TLS_AES_256_GCM_SHA384 (1.3) — strong forward-secrecy ciphers
- **HTTP/2 + HTTP/3 (h3):** enabled (`alt-svc: h3=":443"`)

---

## 4. Redirects

- `http://qrendless.pro/` → `https://qrendless.pro/` (HTTPS redirect) Pass
- `https://www.qrendless.pro/` → `https://qrendless.pro/` (www→apex) Pass
- `/blog` → `/blog/` (trailing-slash) Pass — applies to all routes

---

## 5. Sensitive File Exposure (all should be 404)

| Path | Result |
|------|--------|
| `/.env`, `/.env.local`, `/.env.production` | 404 |
| `/.git/config`, `/.git/HEAD`, `/.gitignore` | 404 |
| `/wp-admin`, `/admin`, `/phpmyadmin` | 404 |
| `/.DS_Store` | 404 |
| `/package-lock.json`, `/yarn.lock` | 404 |
| `/credentials.json`, `/secret`, `/config.json`, `/db.json` | 404 |
| `/id_rsa` | 404 |

**Result: CLEAN — no sensitive files exposed.**

---

## 6. robots.txt / AI Bot Policy / SEO Files

- **robots.txt:** Uses Cloudflare Content-Signal format: `search=yes, ai-train=no, use=reference`
- **Blocked training bots:** Amazonbot, Applebot-Extended, Bytespider, CCBot, ClaudeBot, CloudflareBrowserRenderingCrawler
- **Allowed:** All other crawlers (Google, Bing, AI search bots)
- **sitemap.xml:** 200 OK, 262 KB (large sitemap, many URLs)
- **llms.txt:** 200 OK, 4.7 KB
- **manifest.json:** 200 OK, `application/manifest+json`, 2.3 KB (valid JSON)
- **sw.js (service worker):** 200 OK, 168 KB

---

## 7. Key Page Status Codes (trailing-slash routing)

| Path | Status |
|------|--------|
| `/` | 200 |
| `/blog/` | 200 |
| `/qr-scanner/` | 200 |
| `/qr-generator/` | 200 |
| `/qr-enhancer/` | 200 |
| `/contact/` | 200 |
| `/about/` | 200 |
| `/privacy/` | 200 |
| `/terms/` | 200 |
| `/disclaimer/` | 200 |
| `/cookies/` | 200 |

---

## 8. Functional / Security Tests (agent-browser)

### Contact Form API (`POST /api/contact`)
| Test | Result |
|------|--------|
| Empty body (no Turnstile token) | 400 `{"error":"Please complete the security check (Turnstile)."}` |
| XSS payload in fields (no token) | 400 (blocked at Turnstile gate) |
| Turnstile API script loads | Confirmed (`challenges.cloudflare.com/turnstile/v0/api.js`) |
| Turnstile challenge request | Confirmed (sitekey `0x4AAAAAAEotJEPDIMnOPTPK`) |
| Send button disabled until valid | Confirmed |

### XSS Reflection
- Injected `<script>alert(1)</script>` via `?q=` query param → **not reflected** (count: 0)

### Console Errors (all pages tested)
- Homepage: 0 errors (2 harmless warnings: SW update-skip in non-PWA browser, temp-storage notice)
- /qr-scanner/: 0 errors
- /contact/: 0 errors
- /blog/: 0 errors
- /privacy/ (after footer click): 0 errors

### Footer Link Navigation (previously broken — now FIXED)
- Clicked "Privacy Policy" in footer → URL changed to `https://qrendless.pro/privacy/`, H1 "Privacy Policy" rendered, 0 errors
- All 6 footer legal links have correct hrefs: `/about/`, `/contact/`, `/privacy/`, `/terms/`, `/disclaimer/`, `/cookies/`

### Mobile Responsiveness (iPhone 14 — 390×844)
- Viewport: 390px
- `body.scrollWidth` = 390 (no horizontal overflow)
- Hamburger menu ("Open navigation menu") present
- H1 renders correctly

### PWA
- `<link rel="manifest">` present → `/manifest.json`
- `<meta name="theme-color">` = `#2224d4`
- `<link rel="apple-touch-icon">` present
- Service worker file (`/sw.js`) serves 200

---

## 9. How to Run the Full Strix AI Pentest

The Strix CLI is installed at `~/.strix/bin/strix` (v1.6.2). The AI engine runs pentest agents inside a Docker sandbox, so you need a machine with Docker. **This sandbox does not have Docker**, so only the manual audit above could run here.

### Option A — Run Strix locally (your Docker-enabled machine)

```bash
# 1. Install Docker: https://docs.docker.com/get-docker/
# 2. Install Strix (one line):
curl -sSL https://strix.ai/install | bash

# 3. Set an LLM API key (any supported provider):
export STRIX_LLM="openrouter/z-ai/glm-5.3"   # or openai/gpt-5.4, anthropic/claude-...
export LLM_API_KEY="your-api-key-here"

# 4. Run a pentest against the LIVE site (domain target):
strix -t https://qrendless.pro -m deep -n

# 5. OR scan the source code (clone your repo first):
strix -t ./qrendless-app -m deep -n

# 6. OR focus on specific vulnerability types:
strix -t https://qrendless.pro --instruction "Focus on IDOR, XSS, and the contact form API authentication" -m deep -n
```

**Scan modes:** `-m quick` (fast CI/CD) · `-m standard` (routine) · `-m deep` (thorough, default)
**Non-interactive:** `-n` (no TUI, exits on completion — good for CI)
**Results:** saved to `strix_runs/` directory.

### Option B — Strix Cloud (no Docker, no setup)

1. Go to https://app.strix.ai
2. Sign up (free) → connect your domain `qrendless.pro` and/or GitHub repo
3. Click "Run a pentest" → choose scan depth
4. Every finding includes a working proof-of-concept + one-click autofix PR

### Option C — CI/CD integration (block insecure code before deploy)

Add Strix to your GitHub Actions to scan every PR automatically. See:
https://docs.strix.ai (CI/CD section)

---

## 10. Minor Recommendations (optional hardening)

1. **CSP nonces** — Replace `'unsafe-inline'` in `script-src` with per-request nonces (Next.js supports this via `nonce` in middleware). Not critical, but highest-impact CSP upgrade.
2. **`Cross-Origin-Embedder-Policy`** — Adding `COEP: require-corp` would enable cross-origin isolation (stronger, but can break some embeds — test first).
3. **Subresource Integrity (SRI)** — Add `integrity` hashes to third-party script tags (Cloudflare Insights, GA4) where supported.
4. **Run the full Strix AI pentest** — The manual audit covers headers, TLS, file exposure, and basic injection. The Strix AI engine additionally tests: IDOR, auth bypass, SSRF, business-logic flaws, API abuse, and chained exploits with real PoCs.

---

## 11. Verification Checklist

- [x] Strix CLI v1.6.2 installed (`~/.strix/bin/strix --version`)
- [x] Security headers audited (11 headers checked)
- [x] SSL/TLS certificate + protocols verified
- [x] 16 sensitive-file paths checked (all 404)
- [x] robots.txt / sitemap / llms.txt / manifest / SW verified
- [x] 11 key page routes status-checked
- [x] Contact form API tested (Turnstile gate confirmed)
- [x] XSS reflection test (negative)
- [x] 4 pages rendered with agent-browser (0 console errors)
- [x] Footer link navigation verified (URL changes correctly)
- [x] Mobile responsiveness verified (no horizontal scroll)
- [x] PWA manifest + SW registration verified
