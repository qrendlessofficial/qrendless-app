# Mobile UI/UX Audit — PROGRESS (v2, rebuilt after sandbox reset)

**Charter**: owner's refined prompt (see PROMPT_MATCH.md) — audit every tool like a real user, DESIGN PRESERVATION + ENGINE FIX PROTOCOL + honest evidence. Audit-copy = branch `mobile-ui-fix` (inside persistent repo), baseline tagged `baseline`.
**Started**: session 1 (2026-02-04) → **RESET** → session 2 rebuild (2026-02-04 later).

## ENVIRONMENT EVENTS (must-know for every future session)
1. **Session-1 work was wiped**: the sandbox reset restored /home/z/my-project to a stale fa4c741f snapshot and DESTROYED everything outside it: worktree, branch mobile-ui-fix (commits 00490d83+010934c1), tag, /home/z/audit entirely (PROGRESS, ISSUES, INVENTORY, STATES, ELEMENTS, VISUAL, scripts, fixtures, 100+ screenshots, crawl data).
2. **Between sessions, a prior session pushed the deployed state to origin/main** (tip 72ebddd3): calculators parity (8d8fa6fd, 13a92c4c all-tools verification 288 routes SSR / 212 browser / 11/11 known-answer math PASS) + owner tasks 6/7 (font restore + home QR hero colors, 72ebddd3). Live site == origin/main verified this session (calculators 308→200, bra/love/marriage 404, 275 registry paths).
3. **Baseline now = origin/main tip, tagged `baseline`** (72ebddd3). This also RESOLVES the owner's earlier "local folder differs from git" — git now matches live.
4. Rule for this environment: ONLY /home/z/my-project persists. All audit artifacts live in audit/ inside the repo (binaries excluded via .git/info/exclude — repo .gitignore untouched). Screenshots are regenerable; scripts re-runnable.

## OWNER FACTS EXECUTED
- Ghost calculators (bra-size/love/marriage-tax): absent from tree (owner-deleted; 404 live). One-line note ✓. Never restored/tested/listed.
- KNOWN BROKEN barcode scanner: session-1 evidence confirmed 6 findings (BS-1..BS-6 below). Fixes pending Phase B (scanner playbook, mobile-only).
- Confirmed-shared issues from smoke: sub-16px input site-wide, small tap targets (34px format buttons, 28px nav buttons, 40x40 header icons), Install QREndless fixed banner covering tap targets on /bulk-qr/*, wide table w/o scroll container, React duplicate-key on /bulk-qr/* category pages. To verify at scale, then fix mobile-only.
- PDF file-card Rotate/Remove 24px-wide buttons: NOT yet verified (session-1 didn't reach PDF deep tests) — verify in Phase A PDF family.

## INFRASTRUCTURE (all rebuilt, paths = /home/z/my-project/audit)
- scripts/: gen-s1.ts, build_inventory.py (INVENTORY+TEMPLATES+tier), coverage.py (pending rewrite), smoke.cjs, deep.cjs, camera-test.cjs (pending rewrite), gen_fixtures.py/.cjs (pending)
- discovery/: S1-routes.txt(286) S1-expanded.txt(1938) S2-urls.txt(1826) S3-route-config.txt(275) reconciliation.txt
- INVENTORY.csv: 1,938 rows, 286 templates, categories: QR 1402 / Barcode 226 / Calculators 163 / Blog 55 / PDF 44 / Image 22 / Generators 15 / Legal 4 / Utility 4 / Company 2 / Home 1 — 0 Uncategorized. found_in = S1/S2/S3 (S4 crawl deferred to Phase D; session-1 S4 added 0 new URLs, 0 dead links).
- TEMPLATES.csv: 286 templates, structure=KEEP (per DESIGN PRESERVATION).
- Dev server: webpack mode + NODE_OPTIONS=1400 heap cap (Turbopack uncappable). Restart: `setsid bash -c 'cd /home/z/my-project && NODE_OPTIONS=--max-old-space-size=1400 node node_modules/.bin/next dev -p 3000 --webpack >> dev.log 2>&1'`

## COVERAGE (script-reported only)
- Smoke: 0 of 1,938 URLs (session-1 rows destroyed; pipeline validated then, revalidating now)
- Deep templates: 0 of 286 (barcode scanner was deep+camera tested in session 1 with evidence; re-run needed for honest current-state rows)

## SESSION-1 EVIDENCE (destroyed files, facts preserved here)
- barcode scanner: camera scan WORKS end-to-end (fake Y4M QR → decoded, URL not auto-opened, stream stops, permission/no-camera handled). Issues BS-1 preview ~284x139px; BS-2 no facingMode:'environment'/no switch-camera; BS-3 no torch; BS-4 error w/o next step + no upload-fallback CTA; BS-5 9-11px labels; BS-6 hydration mismatch (dev "1 Issue" badge = Next dev-only indicator, excluded); BS-7 keyboard-open flag (harness artifact, NeedsRetest).
- Dev-only artifacts excluded from issues: GA/AdSense REQFAIL (stubbed), api/crash/ingest :3030 (mini-service not running locally).

## RESUME
1. cat this file + PROMPT_MATCH.md + ISSUES.md. Verify server: curl localhost:3000 (restart cmd above).
2. Finish script rewrites if pending (coverage.py, smoke.cjs, deep.cjs, camera-test.cjs, gen_fixtures.*). Regenerate fixtures.
3. Phase A0: design-baseline screenshots (Android 360x740 Chromium + iPhone 390x844 WebKit + desktop 1366x768) for every template golden page → audit/design-baseline/.
4. Golden suites for HEAVY engines (PDF/image/QR/barcode): deterministic fixture → recorded output (hash/text/decode round-trip) into audit/golden/.
5. Phase A: per-template deep (Step 3) + tier stress (Step 4) in BOTH engines; log ISSUES.md; coverage.py after each batch.
6. Phase B decide (DECISIONS.md) → Phase C fix (one cause per commit; ENGINE-FIX: prefix for engines; git diff guard after every fix; protected files → PROTECTED_FILES_TOUCHED) → Phase D re-test.

## SESSION LOG
- [x] Session 2: environment triage + branch rebuilt from origin/main (72ebddd3) + baseline tag + discovery/INVENTORY parity restored + PROMPT_MATCH.md (owner's ask: match→fix / zero-match→skip with reasons)
- [ ] WebKit launch test (installed webkit-2336; host-requirement validation error — test launch)
- [ ] Fixtures + scripts rewrite completion
- [ ] Phase A0 design baseline
- [ ] Phase A test loop (both engines)
- [ ] Phase B/C/D + deliverables (fixes.patch, REPORT.md, SIGNOFF.csv, ENGINE_FIXES.md, REAL_DEVICE_CHECKLIST.md, ENV_DIFFERENCES.md, DECISIONS.md)

## SESSION 2 CONT. — validation run (current tree = origin/main 72ebddd3 + audit infra e18ced3e)
- Chromium 1234 installed (cache is EPHEMERAL — reinstall after resets: `bunx playwright install chromium`).
- WebKit: downloaded but CANNOT LAUNCH — missing system libs; `install-deps` needs sudo (password unavailable). CANNOT_VERIFY. Engine coverage = Chromium only until further notice.
- camera-test.cjs validated on /barcode-scanner: video 284x139 (BS-1 re-confirmed), Start 76x44 / Stop 74x44, stop works, no overflow, permission+no-camera handled. LIVE SCAN = UNPROVEN: results-zone check found no decode (session-1 "FOUND" was a false positive from the static demo-QR hero text in body.textContent). Next: disambiguate via results-area screenshot + in-page zxing probe before claiming BS-2 fix or scan regression.
- NEXT ACTIONS: (1) disambiguate live-scan; (2) smoke all URLs by category; (3) deep per template; (4) golden suites + stress S1-S10; (5) DECISIONS.md → fixes (scanner playbook first: BS-1..BS-5) with before/after + desktop-pixel gate; (6) Phase D + deliverables (fixes.patch = git diff baseline..HEAD).

## SESSION 2 CONT.2 — execution (fixes shipped + camera proven) — THIS SESSION
- Harness engineering (committed): smoke.cjs parallel+serial modes, /dev/shm guard, nav-mutex, RSS-triggered bounded-lifetime server recycle (800MB/12navs/180s), browser-death guard, NAV_FAIL purge-on-start, --force/--url/--lite/--workers, small-targets.cjs, probe.cjs. dmesg root-caused: next-server OOM 11+ kills (2.2-3.5GB RSS, out-of-heap module graphs) — the sandbox's 4GB ceiling, NOT the site (see ENV_DIFFERENCES #7).
- Smoke: 123/1,938 URLs verified, 0 FAIL (coverage.py fixed: mixed comma/pipe delimiters). Evidence: STATES.csv 1,156+ rows.
- FIXES (one cause per commit, git-guarded, desktop-revert pattern sm:min-h-0 / media-scoped):
  - cdf5eaa1 FIX-1 touch floor (16px/44px ≤767.98px) — TINYINPUTS eradicated (4→0 etc.)
  - facbf376 + a28191c3 FIX-2/3/4 tap-target floors on Button size map + 9 shared components + SEO link clouds; assertion now skips sr-only/1x1 — home SMALL 127→80(→a11y-exempt), calculators 21→4-6, /bulk-qr 8→1
  - da3ea376 barcode scanner BS-1..BS-5 (rear camera via decodeFromConstraints, switch, capability-gated torch, guided errors + upload fallback, 30rem viewfinder, labels) — camera suite 6/6 PASS/CAPTURED incl. LIVE SCAN PROVEN (was unproven/false-positive)
  - 371f4056 WIDEMEDIA assertion corrected (scrollable containers are correct design) — 7→0 without touching correct site code
- RECLASSIFIED (zero-match, ISSUES.md): Install banner (harness artifact; already dismissible/44px/persisted), duplicate-key (not reproducible now), hydration warnings (edit-during-serve artifact), cdn-cgi/trace (CF probe), 40x40 desktop icons (by design).
- DELIVERABLES: audit/REPORT.md, DECISIONS.md, ENV_DIFFERENCES.md, REAL_DEVICE_CHECKLIST.md, fixes.patch (= git diff baseline..HEAD -- ':!audit', 11 files), COVERAGE.md (script-generated), ISSUES.md rewritten evidence-first.
- OPEN: MI-3 residual chips (1-6/page), MI-4 sticky sidebar overlap 320px, coverage continuation 1,815 URLs (compile-bound ~12-16/batch) — owner decision recorded in DECISIONS.md §3.
- RESUME: (1) continue smoke: `NODE_PATH=$PWD/node_modules timeout 550 node audit/scripts/smoke.cjs --tplFirst` (auto-resumes, server self-heals); (2) deep per template via deep.cjs; (3) MI-4 fix after owner visual ack; (4) phase D re-test of anything newly fixed; (5) coverage.py --gate before any completion claim.

## SESSION 3 — execution log (fixes shipped + verified + COMMITTED 2cbf1c76)
- Env recovered: sandbox wiped /home/z/audit + worktree again; audit/ inside repo survived; chromium cache reinstalled (bunx playwright install chromium). Dev server: webpack + 1400 heap cap (restarted; sandbox reaps detached processes between commands — every script self-heals via ensureServer).
- HARNESS: smoke.cjs had corrupted selector ('aref]' → SyntaxError; verified in Chrome). No HARNESS rows existed → ledger rows pre-date corruption. Fixed to a[href] + v3 honesty (overlap-first at pristine scroll, scroll-probe + instant restore, inline-text-flow exemption, sr-only/1x1 skip). New probe: audit/scripts/probe-mi34.cjs.
- FIXES (all in commit 2cbf1c76): MI-3a breadcrumb ::before hit-area; MI-3b ToolFaq summary full-row toggle; MI-3c CTA floor across 73 clients + scanner secondary; MI-7 iPad coarse-pointer font floor ≥768.
- VERIFIED: 5 affected URLs × 8 viewports → ALL PASS at 320-430 (phones); 768 clean of overlaps; TINYINPUTS 0 everywhere incl. 768; MI-4 surfaces 0 real overlaps; desktop 1366 gate (pseudo hidden, coarse-media can't match fine pointer); iPad Mini emulation fs=16.
- RECLASSIFIED: MI-4 (zero-match), 1366 FIXEDOVERLAP (emulation artifact, ENV_DIFFERENCES #8), inline SEO strip links (HIG exemption implemented), Obsidian tablet chips (by-design v40e; suggestion logged).
- OPEN: coverage 128/1,938 smoke (1,810 left; compile-bound ~12-16/batch); deep ledger thin; lint binary broken in env (react-hooks plugin missing — environmental; dev-compile is the effective validator).
- RESUME: (1) `NODE_PATH=$PWD/node_modules timeout 550 node audit/scripts/smoke.cjs --tplFirst` (auto-resume, self-heal); (2) deep.cjs per template; (3) coverage.py after batches; (4) REPORT.md refresh at end.
