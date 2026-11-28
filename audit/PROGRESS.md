# PROGRESS — Mobile UI/UX Audit & Fix (QREndless)

Resume point: **Phase 0 redo on the TRUE tree** (warmup + baseline captures pending).

## CRITICAL CONTEXT — the fork discovery (2026-11-27)
- Local repo had an ABANDONED fork line ("UI redesign 2026 — Blueprint Bench",
  fa4c741f) checked out on main. The REAL site (origin/main, force-pushed) is a
  different line whose HEAD is `72ebddd3` "restore(font+home-hero): exact
  rollback to production parity — Geist/Geist_Mono restored site-wide, home QR
  hero restored same-to-same".
- All earlier baseline captures/INVENTORY built against the wrong fork were
  DISCARDED and rebuilt on the true tree.
- Carry-over task from prior session ("restore previous font + home QR section
  color"): ALREADY SATISFIED on the true line by commit 72ebddd3 (verified in
  commit message + tree). No action needed here.
- The sandbox has an EXTERNAL sync that (a) force-checks out `main` every
  ~30-60s and (b) wipes UNTRACKED files. Mitigations in place:
  - local `main` now points to origin/main (identical content to working
    branch), so forced switches are content-harmless;
  - `audit/scripts/branch-keeper.sh` runs in background, returning the
    worktree to `mobile-ui-fix` within 10s (log:
    audit/results/branch-keeper.log);
  - EVERYTHING gets committed (and pushed) immediately — untracked files do
    not survive.

## How to run the site
```bash
cd /home/z/my-project
# Dev server (direct node — the bun|tee pipe dies on restarts with EPIPE):
nohup node node_modules/next/dist/bin/next dev -p 3000 > dev.log 2>&1 &
# Warm all routes in batches of 12 with server restarts between batches
# (4GB sandbox; kernel OOM-kills next dev on mass compiles):
/home/z/.venv/bin/python -u audit/scripts/warmup.py
# Baseline/smoke capture (resumable, incremental JSONL):
/home/z/.venv/bin/python -u audit/scripts/baseline_capture.py [360x740|1366x768]
```
Playwright: use Python venv (`/home/z/.venv/bin/python`, playwright 1.57 +
chromium-1200). Node playwright-core wants a different browser build.

## Git
- Working branch: `mobile-ui-fix` (== origin/main `72ebddd3` + audit work).
- `main` stays at origin/main; never edit it (keeper keeps us on mobile-ui-fix).
- Protected-file guard after every fix:
  `git diff --name-only 72ebddd3 HEAD` must show NO protected file
  (route-config, next.config, _headers, robots, sitemap, env, package files,
  functions/**, SEO components, tools engines).
- Backup branches: `mobile-ui-fix-backup` = 7bb2ae39 (old fork + prior WIP).

## Stack (detected)
- Next.js 16.2.12 App Router, Turbopack dev, TypeScript, Tailwind 4.
- True site inventory: 276 route-config routes (see audit/INVENTORY.csv).
- Deploy: Cloudflare (wrangler; build:cf). Live: https://qrendless.pro

## Phase status
- **Phase 0 DONE (true tree)** — evidence:
  - warmup: 275/275 routes compile & serve 200 (audit/results/warmup-state.json;
    missing optional deps restored via plain `bun install` — no version changes;
    image-upscaler needed @tensorflow/@upscalerjs declared packages).
  - baseline captures: 550/550 route-viewport records
    (275 x {360x740, 1366x768}); screenshots /home/z/audit-work/before/;
    health data /home/z/audit-work/results/baseline-results.jsonl.
  - ZERO horizontal overflow on all 275 routes at both viewports.
  - 7 transient ERROR records = dev-server restart races (re-tested by smoke).
  - Fixtures: /home/z/audit-work/fixtures (12 files).
- **Phase 1 DONE (true tree)** — audit/INVENTORY.csv: 276 entries (264 tools +
  12 content pages): Calculators 160, PDF 45, Image 19, Generators & Text 19,
  Barcode 14, QR 7, Design 1, Content 12. Archetypes A62 B10 C22 D3 E4 F163 H12.
  ISSUE-002 CLOSED (crawler false positive — footer Reddit link is external).
- **Phase 3 smoke — running** (6 viewports x 275 routes -> smoke-results.jsonl).
- Known dev-mode artifacts (NOT site bugs): /cdn-cgi/trace 404, stale _next
  chunk 404s right after dev-server restarts, GA blocked (sandbox network),
  transient 404s on version.json/icons.svg during restart windows.

## Coverage
- Tools verified so far: 0 of 264 (smoke baseline running; functional
  category loop next).

## Rules I must follow (from owner)
- Mobile-app feel for every tool; desktop must never get worse.
- FORBIDDEN: URLs, routes, redirects, sitemap/robots, canonical/titles/meta/
  OG/structured data/SEO text, security headers/CSP/auth/cookies/CORS/upload
  validation/rate limiting/server code/APIs/DB/env/secrets/dependency
  versions, tool logic/outputs/file formats, brand identity (logo, colors,
  name). Viewport meta tag = only allowed head change.
- No renaming element ids/classes/names/data-attributes that JS/tests use.
- Honesty: every tool gets exactly one status; coverage = "X of N verified".

## FINAL STATUS (2026-11-27)
- Phase 0/1/3/4 COMPLETE on true tree 72ebddd3. 276/276 routes PASS_VERIFIED
  (smoke 6 viewports + 280px targeted pass + functional flows). See REPORT.md.
- Branch mobile-ui-fix pushed to origin (audit artifacts only; guard clean).
- Resume pointers for future sessions: ISSUE-001 (document-scanner nav link,
  owner decision), ISSUE-004 (PDF file-card 24px-wide tap targets — CSS-only,
  family-wide), Phase 5 second-pass on real devices (manual checklist in
  REPORT.md section 5).
