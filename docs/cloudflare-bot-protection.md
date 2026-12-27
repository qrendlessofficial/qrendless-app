# Cloudflare Bot, AI-Crawler & Scraping Protection (qrendless.pro)

Live edge configuration for the free Cloudflare plan, applied and verified via the
Cloudflare API. This document is the audit trail: what is enforced, why each change
is safe, what the free plan cannot do, and how to tune or roll back.

Last reviewed: 2026-02-27 (UTC)

---

## 1. Threat model

| Threat | Vector | Defense layer |
| --- | --- | --- |
| AI crawlers scraping without limits | GPTBot, ClaudeBot, PerplexityBot, ChatGPT-User, ... | Rate limiting rule (hybrid, see §4) + WAF training-bot block |
| AI training bots stealing content | CCBot, Bytespider, Amazonbot, Omgili, Diffbot, ... | WAF custom rule `Block AI Training Bots` (block) |
| Vulnerability scanners | sqlmap, nikto, gobuster, empty user agents, /.env, /.git probes | WAF custom rule `Block bot scan paths + scanner user agents` (block) |
| Brute path scanning | /wp-admin, /xmlrpc.php, /graphql, /.aws, ... | WAF custom rule (block) |
| Unauthorized access to admin dashboard | /admin/* discovery attempts | WAF custom rule: Managed Challenge on /admin/* |
| Contact-form spam / flooding | POST /api/contact floods | Edge rate limit (5 per 10s/IP) + app-level Turnstile fail-closed + 3/h/IP + 2/h/email |
| Crash-monitor abuse | /api/crash/ingest floods | App-level: 30/min/IP + PII scrub + length caps + silent 204 |
| Source-map / build artifact leak | *.map requests | WAF custom rule (block) |

Discovery-channel hardening (already deployed previously): `/admin/*` has zero links,
no `robots.txt` entry (Disallow lines advertise paths), edge `X-Robots-Tag: noindex,
nofollow` + `no-store`, bearer-token-gated data APIs, constant-time token compare.

---

## 2. WAF custom rules (5 of 5 free-plan slots in use)

Evaluated top-down; first matching rule wins. Phase: `http_request_firewall_custom`.

| # | Name | Action | Purpose |
| --- | --- | --- | --- |
| 0 | Block source maps | block | Prevent `*.map` leakage |
| 1 | Skip managed WAF for AI Search/Assistant Bots + sitemap/robots/llms | skip (`http_request_firewall_managed` only) | AI assistants/search bots are never falsely challenged by managed WAF. **The `http_ratelimit` phase is intentionally NOT skipped anymore** — that skip was the root cause of "AI scrapes without any limit" |
| 2 | Block AI Training Bots | block | CCBot, Bytespider, Amazonbot, Applebot-Extended, Google-Extended, Omgili*, Diffbot, ImagesiftBot, archive.org_bot, Webzio-Extended, PanguBot, Timpibot, VelenPublicWebCrawler, iaskspider, CloudflareBrowserRenderingCrawler (except /robots.txt so they can still read robots) |
| 3 | Block bot scan paths + malicious scanner/empty user agents | block | Original scan-path list **plus**: `http.user_agent eq ""` and UA contains sqlmap, nikto, nessus, masscan, zgrab, zmap, nmap, gobuster, wfuzz, dirbuster, wpscan, acunetix, netsparker, whatweb, arachni, w3af, havij, openvas, scrapy |
| 4 | Admin dashboard: Cloudflare Managed Challenge | managed_challenge | `(http.request.uri.path eq "/admin") or (starts_with(http.request.uri.path, "/admin/"))` — every visitor (human or bot) gets a Cloudflare Managed Challenge before the dashboard HTML is served |

Safety notes (change review):

- Rule 1 change is **removal-only** (dropped `http_ratelimit` from the skip phases).
  AI bots were previously exempt from ALL rate limiting — that exemption is the bug
  this change fixes. Managed-WAF skip is preserved, so AI assistants never get
  falsely challenged by managed rules.
- Rule 3 extension is **pure OR-addition**; every previously-blocked request is still
  blocked, plus scanner UAs / empty UAs are now deterministic 403s.
- `curl` / `wget` / `python-requests` UAs are deliberately NOT blocked (ops tooling).
- Rule 4 only touches `/admin/*`. All `/api/*` routes (crash monitor, contact) are
  never challenged, so bearer-token API access and dashboard XHRs are unaffected.
  Expected UX: the first dashboard visit per session shows the Cloudflare
  "Just a moment..." interstitial; after passing, `cf_clearance` covers the session.

---

## 3. Root cause of the original "AI unlimited scrape" issue

The pre-existing skip rule skipped **two phases** for AI search/assistant bots:

```
"phases": ["http_ratelimit", "http_request_firewall_managed"]
```

Skipping `http_ratelimit` meant no rate limiting rule in the zone could ever apply
to ChatGPT-User, OAI-SearchBot, Claude-SearchBot, Claude-User, PerplexityBot,
Perplexity-User, DuckAssistBot, YouBot. The fix removes `http_ratelimit` from the
skip list so the rate limiting rule (§4) applies to them like everyone else.

---

## 4. Rate limiting rule (1 of 1 free-plan slot in use)

The free plan allows **exactly one rate limiting rule per zone**. It is therefore a
single hybrid rule (same rule ID as the original contact rule, thresholds unchanged):

```text
expression:
  (http.request.uri.path eq "/api/contact")
  or ((cf.verified_bot_category in {"AI Crawler" "AI Assistant"})
      and (not starts_with(http.request.uri.path, "/api/")))

ratelimit:
  characteristics: ["cf.colo.id", "ip.src"]
  period: 10
  requests_per_period: 5
  mitigation_timeout: 10
action: block
```

Effect:

- `/api/contact`: identical behavior to the original rule (5 per 10s per IP → 429).
- Verified AI bots (Cloudflare categories `AI Crawler` + `AI Assistant`, e.g. GPTBot,
  ClaudeBot, PerplexityBot, ChatGPT-User, Perplexity-User, Claude-User): capped at
  5 requests per 10 seconds per (colo, IP) ≈ **30 requests/minute sustained** on all
  site pages, blocked with HTTP 429 during mitigation windows.
- Human visitors and search engines: never matched (not verified AI bots).

Free-plan constraint discovered during rollout: rate limiting expressions on this
plan may not reference `http.user_agent` ("Advanced Rate Limiting" feature).
`cf.verified_bot_category` is allowed, so detection uses Cloudflare's verified-bot
database. Spoofed AI user agents from random IPs are not "verified" and therefore
bypass this rate limit — they remain covered by rule 2/3 blocks when their UA or
paths match, and by Cloudflare's own detection for definitively-automated traffic.

---

## 5. What the free plan cannot do (upgrade path)

| Capability | Free plan status | Unlocked by |
| --- | --- | --- |
| Rate limiting rules per zone | 1 | Pro plan: 2+ rules (could add a general 60/min page-scrape challenge) |
| `http.user_agent` in rate limiting expressions | Not entitled | Advanced Rate Limiting / higher plan |
| Zone Settings / Bot Management / IP Access Rules via API | Token scope did not include them (by design, least privilege) | Extend token scopes if API management is desired |
| Bot Fight Mode | Deliberately left OFF (it challenged everything, per operator decision) | — |

---

## 6. Verification evidence (2026-02-27, UTC)

| Check | Result |
| --- | --- |
| Human browsing `/`, `/qr-generator/`, `/qr-customize/`, `/sitemap.xml` | 200 OK |
| 8 rapid POSTs `/api/contact` (any UA) | app-level 400s (Turnstile fail-closed, no email sent), then **429** — rule enforced |
| sqlmap / nikto / scrapy user agents | 403 (deterministic WAF block) |
| Empty user agent | 403 (previously 200 — now closed) |
| `curl` user agent | 200 (ops tooling preserved) |
| `GET /admin/crashes` (browser + curl) | **403 `cf-mitigated: challenge`** — Managed Challenge live |
| `GET /api/crash/issues` with bearer token | 200 (unchanged) |
| `robots.txt` | 0 admin references, `Cache-Control: max-age=300` |
| Browser E2E (desktop 1280×800 + mobile 390×844) | Home + tool render clean, zero console errors, no false challenges, golden path (URL → Generate QR → Download) works |
| Headless visit `/admin/crashes` | Challenge interstitial shown (protection working) |

Note: the AI-bot branch of the rate limit cannot be live-triggered from a test box
because Cloudflare verifies real AI crawlers by their official IP ranges. The
expression was accepted by Cloudflare's validator and the enforcement mechanics are
proven through the same rule's `/api/contact` branch.

---

## 7. Tuning guide

- **Tighten/loosen AI cap**: change `requests_per_period` (5) or `period` (10) in the
  single rate limiting rule. 5/10s ≈ 30/min sustained.
- **Add AI bots to the cap**: extend `cf.verified_bot_category in {...}` (available
  categories include `AI Crawler`, `AI Assistant`, `SEO`, `Archiver`, `Monitoring`).
- **Block more training bots**: append UA contains-terms to WAF rule 2.
- **Block more scanner tools**: append `lower(http.user_agent) contains "..."` terms
  to WAF rule 3.
- **Emergency IP block** (Cloudflare dashboard): Security → WAF → Tools → IP Access
  Rules → Action: Block. Check Security → Events first to confirm the offender.
- **Review hits**: Security → Events (filter by rule name) shows every 403/429/challenge.

## 8. Rollback

Snapshots of the pre-change configuration were saved (custom rules version 112-era
and rate limit entrypoint JSON). To roll back via API:

```bash
# restore previous custom ruleset (4 rules) / contact-only rate limit
curl -X PUT -H "Authorization: Bearer $CF_TOKEN" -H "Content-Type: application/json" \
  --data @custom-rules-before.json \
  "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/rulesets/phases/http_request_firewall_custom/entrypoint"
curl -X PUT -H "Authorization: Bearer $CF_TOKEN" -H "Content-Type: application/json" \
  --data @ratelimit-before.json \
  "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/rulesets/phases/http_ratelimit/entrypoint"
```

Dashboard path: Security → WAF → Custom rules / Rate limiting rules → edit or delete.

## 9. Credential hygiene

The API token used for this rollout was scoped to the single zone with WAF Edit +
Rate Limiting Edit (+ Cache Purge attempted) and was shared through chat. **Revoke
or roll it** once no further API changes are needed (dash.cloudflare.com → My
Profile → API Tokens). Never commit tokens to this repository.
