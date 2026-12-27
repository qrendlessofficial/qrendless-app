# QREndless Crash Monitor — Production Setup (ONE TIME)

Self-hosted, zero-third-party crash monitoring for qrendless.pro.
Browser capture agent → Cloudflare Pages Functions → **D1** (structured issues) + **R2**
(oversized raw archives). Admin dashboard at `/admin/crashes.html`.

Everything below is ADDITIVE. No URL, SEO, security-header, robots, sitemap, or
existing-tool changes. The site keeps working even if steps 1–3 are skipped
(the monitor degrades gracefully: R2-missing → inline storage; D1-missing →
silent drop).

---

## What is already in the repo (no action needed)

| Piece | File | Runs |
|---|---|---|
| Shared pipeline (validate / PII-scrub / fingerprint / severity) | `src/lib/crash/pipeline.ts` | everywhere |
| Browser capture agent + React boundary | `src/lib/crash/capture.ts`, `src/components/crash/*` | all pages |
| Ingest gatekeeper (write-only, rate-limited, silent) | `functions/api/crash/ingest.ts` | Pages Function |
| Admin read endpoints (issues / events / resolve / cleanup) | `functions/api/crash/*.ts` | Pages Function |
| D1 schema | `d1-migrations/0002_crash_monitor.sql` | one-time |
| R2 binding | `wrangler.jsonc` (`CRASH_BUCKET`) | optional — not bound (D1-only mode) |
| Admin dashboard (static, noindex, zero-SEO surface) | `public/admin/crashes.html` | static file |

## One-time steps (≈5 minutes)

**Status: D1 steps are DONE on production** (2026-11-23). `crash_issues` +
`crash_events` + indexes are live in `qrendless-db`. The monitor runs
**D1-only** by decision — no R2 bucket, no payment method required.
Oversized payloads degrade gracefully to inline D1 storage (same TTL
cleanup). To add R2 archival later: enable R2, create the bucket, and
re-add the `r2_buckets` binding in `wrangler.jsonc` — zero code changes
needed (every endpoint guards on `env.CRASH_BUCKET`).

**Option A — automated (recommended):** put a Cloudflare API token in
`.env` (gitignored, never committed) as `CLOUDFLARE_API_TOKEN=...`
(optionally plus `CLOUDFLARE_ACCOUNT_ID=...`), then run:

```bash
bash cloudflare/setup-crash-monitor.sh            # D1-only (R2 optional step degrades to a warning)
SKIP_R2=1 bash cloudflare/setup-crash-monitor.sh  # explicitly skip the R2 step
```

The script is idempotent, never echoes the token, and verifies the two
crash tables at the end. Token needs only: `D1: Edit`
(+ `Workers R2 Storage: Edit` if you want the optional bucket,
+ `Account Settings: Read` for account discovery) — scoped to your
account. You can rotate/delete the token once setup succeeds.

**Option B — manual:**

```bash
# 1. Apply the D1 schema (remote = production database)
npx wrangler d1 execute qrendless-db --file=./d1-migrations/0002_crash_monitor.sql --remote

# 2. (Optional) R2 archive bucket — only if you enable R2 archival
npx wrangler r2 bucket create qrendless-crash-archive

# 3. Deploy (existing flow — Pages Functions ship with the repo)
```

Admin key — two options (set in Cloudflare Pages → Settings → Variables and
Secrets → **Production** tab; env changes apply only to NEW deployments, so
push any commit afterwards to trigger one):

- **Dedicated (recommended):** add `SITE_CRASH_MONITOR` = <your key>.
  Fully separated from the contact-form admin — the shared `ADMIN_TOKEN`
  stays untouched. (The literal spaced spelling `SITE CRASH MONITOR` is
  also accepted as an alias in case of a name typo.)
- **Shared (legacy):** do nothing — the endpoints still accept the existing
  `ADMIN_TOKEN` (the same token the contact-form admin uses).

The dedicated variable wins when both are set. Constant-time compare in
`functions/api/crash/_lib/admin.ts`.

## Verify

1. Open `https://qrendless.pro/admin/crashes.html`
2. Paste the admin token → **Connect** → status shows **live**
3. Click **Send test crash** → it appears in the list within one refresh (15s)
4. Click **Mark resolved**, then **Send test crash** again → the issue flips to
   **REGRESSED** automatically (regression detection)

## Daily operation

- **Nothing.** The system runs itself:
  - identical crashes dedup into ONE issue row (`count` increments)
  - raw events are sampled (≤5/day/issue) and auto-delete after **7 days**
  - R2 archives are deleted together with their event; a **90-day orphan
    sweep** (in `POST /api/crash/cleanup`) removes any archive whose
    best-effort delete ever failed, so the bucket cannot grow without bound
  - a bug you fixed reappearing in a new deploy flips to **REGRESSED** and shows
    at the top of the active list
- Optional: wire `POST /api/crash/cleanup` to a Cloudflare cron trigger if you
  prefer scheduled sweeps instead of the built-in lazy sweep.
- Optional: turn on **Alerts** in the dashboard (browser Notification for new
  fatal/error issues while the dashboard tab is open).

## Security model

- Ingest: write-only, same-origin enforced, header-less scripted writes
  (no Origin/Referer) silently dropped, 30/min/IP rate limit, 64 KB body
  cap, PII scrubbed (emails / tokens / IPs / long digit runs), query strings
  stripped from all URLs (QR payloads never stored), always answers 204.
- Admin endpoints: `Authorization: Bearer <key>` — dedicated
  `SITE_CRASH_MONITOR` first, shared `ADMIN_TOKEN` as fallback; constant-time
  compare, cross-origin rejected. No public read path exists.
- Dashboard: static page with `noindex, nofollow`; token lives in
  sessionStorage only; zero sitemap/robots footprint.
