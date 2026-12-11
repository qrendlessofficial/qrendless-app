# Bot Fight Mode — Deep Engineering Audit

**Site:** qrendless.pro (Cloudflare Pages, Free plan)
**Date:** 2026-11-24 (UTC; audit window started 11:59 UTC)
**Scope:** Engineering audit only. **No configuration was changed during this audit** — zero harm constraint, site live.
**Related:** `docs/cloudflare-bot-protection.md` (edge protection stack baseline), commit `e29dbb64`
**Method:** (1) Read-only live probes against production, (2) desktop + mobile browser E2E, (3) verbatim citation of current official Cloudflare documentation (fetched today; pages last modified 2026-08-03 / 2026-10-13 per page stamps).

---

## 1. Executive summary

The owner enabled **Bot Fight Mode (BFM)** and observed **real human users being blocked across the main site**. This audit answers three questions with evidence:

1. **Can BFM be fixed while keeping it on?** No. On the Free plan BFM is all-or-nothing: it protects "entire domains without endpoint restrictions" and "cannot be customized, adjusted, or reconfigured via WAF custom rules". It is not possible to scope it to `/admin/*` or to exempt real users, APIs, or specific paths.
2. **Can such protection be applied to the admin panel only?** The admin panel **already has** exactly that: deterministic, path-scoped Managed Challenge via WAF custom rule `[4]`, re-verified live in this audit (`/admin` → `403` + `cf-mitigated: challenge`). BFM would add nothing for `/admin` while risking the entire zone.
3. **What is the safe alternative?** Keep BFM **OFF**. The current edge stack (5 WAF custom rules + 1 hybrid rate-limiting rule) plus the application layer already covers BFM's useful value — deterministically, with path scoping, and without false positives on real users or API consumers. All options, risks, and a rollback runbook are documented below.

Cloudflare's own documentation confirms the failure mode the owner experienced: *"Due to their aggressive nature, false positives can occur where legitimate human or automated traffic is incorrectly challenged or blocked."* Their documented Free-plan remedies are limited to disabling the feature or — for fixed IPs only — IP Access Rules (§3).

---

## 2. Reported incident

Owner report: *when Bot Fight Mode is enabled, users of the main site are blocked ("its all block").*

Mechanism (per official docs): when enabled, BFM

- applies to **all traffic across a domain** — *"Applied to all traffic across a domain"* ([Bots plans — Free](https://developers.cloudflare.com/bots/plans/free/));
- issues *"computationally expensive challenges that force the requesting client to perform CPU-intensive calculations"* ([BFM overview](https://developers.cloudflare.com/bots/get-started/bot-fight-mode/));
- *"may challenge API or mobile app traffic"* (same page, Considerations).

Why this hits this site's real users specifically:

| Real-user vector on qrendless.pro | Why BFM challenges it |
| --- | --- |
| Chat-app in-app webviews (WhatsApp / Telegram / Facebook browsers opening shared QR links) | In-app webviews look "automated" to aggressive heuristics; no exemption exists |
| Privacy-focused browsers, VPN / proxy users | Elevated bot-score suspicion, challenged with a CPU-heavy interstitial |
| Non-browser API clients on `/api/*` | Docs explicitly warn BFM "may challenge API or mobile app traffic" |
| curl / wget ops tooling (verified working today, home `200` with default curl UA) | BFM challenges plain CLI clients; no skip rule can exempt them |
| Static assets | "Static resource protection" (excluding static assets from mitigation) is a Pro+ feature — not available on Free |

---

## 3. Why "BFM only for /admin" is impossible (Free plan)

Three independent doc statements, all current:

1. *"Currently, you cannot skip Bot Fight Mode, only Super Bot Fight Mode."* — [WAF custom rules → Skip](https://developers.cloudflare.com/waf/custom-rules/skip/)
2. *"Bot Fight Mode does not run on the Ruleset Engine — it operates in a separate evaluation pipeline where Skip, Bypass, and Allow actions have no effect."* — [BFM overview](https://developers.cloudflare.com/bots/get-started/bot-fight-mode/)
3. *"Cannot be customized, adjusted, or reconfigured via WAF custom rules"* and *"Protect entire domains without endpoint restrictions"* — [BFM overview, Considerations](https://developers.cloudflare.com/bots/get-started/bot-fight-mode/)

The Skip action's phase list confirms it: skippable phases are `http_ratelimit`, `http_request_sbfm` (Super BFM, Pro+), `http_request_firewall_managed`, plus legacy `products` skips (Zone Lockdown, UA Blocking, Browser Integrity Check, Hotlink Protection, Security Level, legacy rate limiting, legacy WAF). **Bot Fight Mode appears nowhere in either list.**

Consequence: on Free, the only two levers that affect BFM are **the on/off toggle** and, per the [false-positives doc](https://developers.cloudflare.com/bots/troubleshooting/false-positives/), IP Access Rules — *"Bot Fight Mode can still trigger if you have IP Access rules, but it cannot trigger if an IP Access rule matches the request."* IP Access Rules match IPs/countries/ASNs — not URL paths — so they cannot express "BFM only for /admin" either.

**The admin panel does not need BFM.** WAF custom rule `[4]` already challenges every request to `/admin*` regardless of bot score, re-verified in this audit:

```
GET /admin           → HTTP/2 403, cf-mitigated: challenge, server: cloudflare
GET /admin/settings  → HTTP/2 403
```

A Managed Challenge is deterministic (every visitor, every time), human-solvable, edge-enforced, and visible in Security Events — strictly more predictable than BFM scoring.

---

## 4. Overlap analysis — current stack vs BFM

Current protection (all live and re-verified 2026-11-24):

- **Edge WAF custom rules (5):** `[0]` block source maps; `[1]` skip managed WAF for AI Search/Assistant bots on sitemap/robots/llms; `[2]` block AI training bots (CCBot, Bytespider, Amazonbot, Applebot-Extended, Google-Extended, Omgili*, Diffbot, ImagesiftBot, archive.org_bot, Webzio-Extended, PanguBot, Timpibot, VelenPublicWebCrawler, iaskspider, CloudflareBrowserRenderingCrawler) except robots.txt; `[3]` block bot scan paths + malicious scanner/empty user agents (19 scanner UAs + empty UA); `[4]` Managed Challenge on `/admin*`.
- **Edge rate limiting (1 hybrid rule):** `/api/contact` 5 requests / 10 s per IP+colo → block 10 s; **plus** verified AI crawlers/assistants (`cf.verified_bot_category in {"AI Crawler" "AI Assistant"}`) limited to 5 requests / 10 s on all non-`/api/` pages.
- **Application layer:** contact form honeypot → Turnstile (fail-closed) → per-IP and per-email hourly limits; ingest endpoint per-IP 30/min + PII scrub; crash API behind bearer auth.

| Threat | Current control | What BFM would add |
| --- | --- | --- |
| AI training crawlers | WAF `[2]` deterministic block + robots.txt | Nothing (duplicate, less predictable) |
| AI search / assistant bots | RL AI branch: 30/min sustained, burst 429 — keeps them usable | Nothing (BFM would outright challenge them — worse for AI search visibility) |
| Scanner / empty-UA tooling | WAF `[3]` deterministic block | Nothing |
| `/admin` discovery | WAF `[4]` Managed Challenge | Nothing |
| Contact-form abuse | Edge RL + honeypot + Turnstile + hourly caps | Nothing |
| Generic low-tier bots / headless browsers | Partial coverage today | **Marginal add — at the cost of the false positives in §2** |

Conclusion: BFM's only incremental value on this zone is catching a residual population of low-tier bots that current rules miss — and its documented cost is challenging real users, in-app webviews, API clients, and ops tooling across the entire domain.

---

## 5. Options matrix

| # | Option | Real-user risk | `/api/*` risk | Value added over current stack | Verdict |
| --- | --- | --- | --- | --- | --- |
| A | **Keep BFM OFF** (recommended state) | None | None | Not needed — stack covers all targeted threats | **Recommended** |
| B | Enable BFM (Free) | High — whole-domain CPU challenges; docs-confirmed false positives | High — docs warn "may challenge API or mobile app traffic" | Marginal (§4) | Not recommended |
| C | Enable "AI Crawler and Agent access policies" (Free; formerly "AI Scrapers and Crawlers") — per-behavior actions for Search/Agent/Training AI traffic | None (targets AI bots) | None | **Redundant** — WAF `[2]` + RL AI branch already implement this with better scoping | Optional, low value; note it is also zone-wide and not path-scopable |
| D | Upgrade to Pro → **Super Bot Fight Mode** | Tunable — per-category Allow/Challenge/Block for "Definitely automated" and "Verified bots", verified-bot allowlist, static-resource protection, exceptions via WAF custom rules | Tunable | Real upgrade path; Cloudflare's own remedy for BFM pain: *"If you need to skip Bot Fight Mode, consider using Super Bot Fight Mode."* | Only if budget allows (~$20–25/mo) |
| E | IP Access Rules (Free, no upgrade) | None for allow-listed IPs | None for allow-listed IPs | Only BFM-compatible exemption mechanism — but IP/ASN/country based, **not path-based** | Keep for fixed office/partner IPs if BFM is ever on |
| F | Harden current stack further (Free) | None | None | Add granular WAF/RL rules per new threat, exactly as done for AI bots | Ongoing default |

---

## 6. Verification evidence (this audit, 2026-11-24)

All probes read-only. Baseline comparison: results are **same-to-same** with the verified state from the previous rollout (`e29dbb64`).

| # | Probe | Expected | Observed | Meaning |
| --- | --- | --- | --- | --- |
| 1 | `GET /` (browser UA) | 200 | **200** (0.33 s) | Site healthy |
| 2 | `GET /` (default curl UA) | 200 | **200** | Ops tooling unblocked; BFM not actively blocking (weak heuristic, see §8) |
| 3 | Home security headers | present | CSP (full policy incl. trusted-types report-only), HSTS, XCTO, XFO: SAMEORIGIN, referrer-policy — all present | Headers intact |
| 4 | `GET /robots.txt` | expected body | Exact expected content: all allow sections + `Disallow: /api/`, 15 training bots `Disallow: /`, **zero `/admin` lines**, `Sitemap:` line; `cache-control: public, max-age=300`, `cf-cache-status: HIT` | SEO file intact, TTL fix holding |
| 5 | `/sitemap.xml` grep `/admin` | 0 | **0** (1690 `<loc>` entries) | No admin-path leakage |
| 6 | `GET /admin` | 403 challenge | **403 + `cf-mitigated: challenge`** | WAF `[4]` live |
| 7 | `GET /admin/settings` | 403 | **403** | Deep path also covered |
| 8 | `GET /` UA `sqlmap/1.5` | 403 | **403** | WAF `[3]` live |
| 9 | `GET /` empty UA | 403 | **403** | Empty-UA rule live |
| 10 | `GET /` UA `CCBot/2.0` | 403 | **403** | WAF `[2]` training-bot block live |
| 11 | `POST /api/ingest` (empty JSON) | non-403 app response | **405** (method guard) | `/api/*` reachable, not edge-challenged |
| 12 | `GET /api/contact` | app-level response | **403 JSON** `{"error":"Forbidden"}`, `content-type: application/json`, no `cf-mitigated` | App-level method guard; **not** a WAF block |
| 13 | 6× burst `POST /api/contact` | 429 by 6th | **400×5, then 429 on #6** | Edge RL exact: 5 per 10 s, app rejects probes (Turnstile fail-closed) |
| 14 | after 11 s cooldown, `POST /api/contact` | non-429 | **400** (self-healed) | 10 s mitigation timeout behaves as configured |
| 15 | `GET /` during contact block | 200 | **200** | RL block is path-scoped, not site-wide |
| 16 | `GET /qr-generator` | 200 | **301 → `/qr-generator/` → 200** | Normal trailing-slash redirect |
| 17 | Browser E2E desktop 1280×800 | golden path | Home + embedded generator: QR rendered live for probe URL, template picker + 7 download formats visible; **0 console errors** (1 benign storage warning) | Desktop UX intact |
| 18 | Browser E2E mobile 390×844 | golden path | QR rendered live, hamburger nav, **no horizontal overflow** (`scrollWidth 390 == clientWidth 390`), **0 console errors** | Mobile UX intact |

Known limitation: the AI-branch of the rate-limiting rule cannot be triggered from this sandbox — `cf.verified_bot_category` requires traffic from Cloudflare-verified AI-bot IP ranges. The rule was validator-accepted at rollout, and the same rule's contact branch produced the live 429 in probe #13, proving the rule mechanism end-to-end.

---

## 7. If BFM is ever enabled anyway — runbook

**Pre-flight**

1. Notify API consumers and operators (their clients/curl will be CPU-challenged).
2. Pick a low-traffic window; announce a 24 h observation period.
3. Confirm Security → Events dashboard access for monitoring.

**Monitor (24 h)**

- Security → Events → filter **Service = "Bot Fight Mode"** (docs: *"Any requests challenged by this product will be labeled Bot Fight Mode in the Service field."*).
- Watch for: in-app-webview user complaints, `/api/*` client 403/challenge failures, curl/wget failures.
- Compare event volume against known-good traffic days.

**Instant rollback**

- Dashboard → Security → Bots → **Bot Fight Mode toggle OFF**. Applies per-request at the edge within seconds-to-minutes; no cache purge required.
- If a specific fixed IP must pass (office, partner): IP Access Rules → Allow for that IP/ASN — per docs, an IP Access rule match prevents BFM from triggering on that request. This is the **only** granular exemption available on Free.

---

## 8. How to check or change BFM state safely

- **Dashboard (no credentials shared):** Security → Bots → *Bot Fight Mode* card shows the current toggle state. This is the authoritative, zero-risk check.
- **API (optional, minimal scope):** a zone-scoped token with **Zone → Bot Management: Edit** only:
  - Read: `GET https://api.cloudflare.com/client/v4/zones/{zone_id}/bot_management` → response carries the `fight_mode` enabled flag (plus `ai_bots_protection`).
  - Change: `PUT` same endpoint with `{"fight_mode": {"enabled": false}}` (or `true`).
- **Credential hygiene:** the API token used in the previous rollout was destroyed (`shred -u`) immediately after use and, by design, did not include `bot_management` or zone-settings scopes. Do not reuse broad tokens; create the minimal-scope token only if API access is actually needed.
- **External heuristic used in this audit (weak, non-authoritative):** default-UA `curl` to `/` returning `200` while the site is healthy is consistent with BFM not actively blocking — but only the dashboard/API check above is authoritative.

---

## 9. Conclusion

1. BFM on Free is all-or-nothing and cannot be scoped, exempted, or skipped — Cloudflare's docs are explicit on every point.
2. The "block everything" experience the owner observed is the product working as designed, not a misconfiguration.
3. The admin panel already has stronger, deterministic, path-scoped protection (Managed Challenge, verified live today) — the thing BFM cannot do.
4. The current edge + app stack delivers everything BFM would contribute on this zone, without its false-positive risk.
5. **Recommendation: keep Bot Fight Mode OFF.** The decision rests with the owner; no configuration was changed by this audit. If BFM is enabled in the future, follow §7 (pre-flight, monitoring, instant rollback) and consider Option D (Pro SBFM) as the only supported way to get tunable, exemptable bot security.
