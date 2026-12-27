# ISSUES — verified findings ledger (session 2, evidence-based)

Format: ID | Severity | Surface | Evidence | Status
Severity: High / Medium / Low / Info. Every FIX row cites its commit.
NON-ISSUES (reclassified with reasons) are listed at the bottom — never delete history.

## CONFIRMED THIS SESSION → FIXED

| ID | Sev | Surface | Evidence (ledger/screens) | Status |
|---|---|---|---|---|
| MI-1 TinyInputs | High (iOS zoom) | site-wide tool pages: 12px search inputs, 32px native selects, 36px numbers | smoke TINYINPUTS rows on 14+ URLs; probe /barcode-generator/codablock-f (fs=12px, h=32 select) | FIXED cdf5eaa1 FIX-1 — mobile CSS floor 16px font + 44px min-height ≤767.98px; retest: tiny 4→0, 1→0, 0 all retested pages |
| MI-2 Tap targets | High | shared: Button sizes h-8/h-9/size-9, CategoryTypeLinks chips 34px, CategoryMarketingSections chips 26px/CTA 32px, ToolMoreNav pills 31px, PremiumFooter breadcrumbs 28px/social 32px/blog cards 34px, PremiumHomePage CTAs 32px/inline minHeight 36px, format chip grid 7-col 34px-wide, GeneratorToolShell CTA 36px, SEO-nav link clouds 16px | smoke SMALL 122/122 URLs (max 127 on home); small-targets.cjs enumeration | FIXED facbf376 + a28191c3 — 44px mobile floors w/ sm:min-h-0 desktop revert; retest: home 127→80(→sr-only exempt), calculators 21→4-6, bulk 8→1 |
| BS-1 Preview | High | barcode-scanner: ~284x139px viewfinder | session-1 + session-2 camera-idle rows | FIXED da3ea376 — 30rem mobile Tabs height (desktop 24rem); live-scan CAPTURED after fix |
| BS-2 Camera pick | High | barcode-scanner: decodeFromVideoDevice(null) = browser-default (often front camera), no switch | code read + session-1 evidence | FIXED da3ea376 — decodeFromConstraints(facingMode environment, 1280x720) + switch-camera button (enumerateDevices>1) |
| BS-3 Torch | Medium | barcode-scanner: no flashlight | session-1 | FIXED da3ea376 — capability-gated torch toggle (hidden when unsupported, e.g. iOS) |
| BS-4 Dead-end errors | Medium | barcode-scanner: error text only, no next step, no fallback | session-1 | FIXED da3ea376 — platform-specific fix steps (iOS aA menu / Android lock-icon) + "Scan an image instead" fallback switching to Upload tab |
| BS-5 Labels | Low | barcode-scanner: 9-11px labels | session-1 + code | FIXED da3ea376 — badges 9→10px, helpers 10→11px, error 11→12px mobile |

## LIVE-SCAN PROOF (supersedes session-1 "unproven" row)

- camera-test.cjs on /barcode-scanner (fixed harness: aria-selected verification, Stop-button state, "<N> scanned" counter; fake Y4M camera 1280x720 readyState=4 verified):
  - camera-before-start PASS (start 76x44, camera starts) 
  - camera-live-scan CAPTURED — decode callback produced result, "qrendless.pro" FOUND, URL not auto-opened
  - camera-live-layout PASS — video in container, 0 offscreen buttons, 0 horizontal overflow
  - camera-stop PASS — stream actually stopped (srcObject null)
  - camera-permission CAPTURED; camera-notfound CAPTURED
- Root cause of the earlier "unproven": harness clicked tabs before hydration (silent no-op) and asserted on marketing-copy text. Fixed in harness; six states now deterministic.

## RECLASSIFIED — VERIFIED NOT DEFECTS (zero-match, no fix)

| Item | Why not a defect |
|---|---|
| Install QREndless banner "permanent overlap" (426 FIXEDOVERLAP rows) | Harness artifact: original smoke reused ONE context across 40 URLs → session-count hit 2 → iOS banner shows (engagement gate working as designed). Banner already has 44px dismiss (persisted), safe-area padding, standalone detection. No fix. |
| WIDEMEDIA:TABLE on calculators + /bulk-qr (7 URLs) | Assertion false positive: shadcn Table already wraps in overflow-x-auto container. Assertion corrected to exempt scrollable parents (371f4056). Re-verified: 0 WIDEMEDIA. |
| /cdn-cgi/trace 404 on every page | Cloudflare-injected probe URL — exists only behind Cloudflare in production. Environment artifact (ENV_DIFFERENCES). Not a site bug. |
| React duplicate-key on /bulk-qr/* (session-1) | NOT reproducible in current software (probe on /bulk-qr/automotive: no key warnings). Zero-match now — no fix (owner's later hardening rounds likely resolved). |
| Hydration-attribute warnings on / + calculators (17+6+6… rows) | Only fired during edit-during-serve batches (webpack HMR rebuild while pages loaded → stale server HTML vs fresh client chunk). Not reproducible on stable runs (probe: none on /age-calculator, /qr-decoder, /bulk-qr/automotive). Environment artifact; monitored. |
| 40x40 header icons at 768/1366 | SiteNav is h-11 (44px) mobile / h-10 desktop BY DESIGN. Desktop mouse targets — DESIGN PRESERVATION. Suggestion only. |

## OPEN (not fixed this session, evidence recorded)

| ID | Sev | Surface | Evidence | Next |
|---|---|---|---|---|
| MI-3 Residual small targets | Low | 1-6 per retested page (36-40px chips/links outside the shared components fixed) | retest rows SMALL:1-6 | continue floor pass in remaining components |
| MI-4 Sticky "Website URL QR" overlap | Low | /bulk-qr/* + /qr-customize/* at 320px (4 rows): sticky sidebar category header covers link >4px | smoke FIXEDOVERLAP:DIV:Website rows + 320px shots | identify sticky heading in bulk/customize sidebar; likely needs top offset below sticky search bar |
| MI-5 Smoke coverage | Process | 123/1,938 URLs smoke-verified, 1815 no rows; deep ledger 0/286 | COVERAGE.md | continue tplFirst batches (compile-bound ~12-16 URLs/550s batch on this sandbox) |

## SESSION 3 (this session) — ledger deltas

| ID | Sev | Surface | Evidence | Status |
|---|---|---|---|---|
| MI-3a Breadcrumb Home | Medium | ToolSeoContent breadcrumb (all tool pages): icon-only link 12x12 tap target | probe-mi34: rect 12x12, no exemption applies (icon-only) | FIXED — absolute ::before hit-area expansion (before:-inset-4, sm:before:hidden); probe VERIFIED: point 14px above icon resolves to link = 44px effective area, visual glyph unchanged |
| MI-3b FAQ summary strips | Medium | ToolFaq (site-wide, ~15 shells): visible card ~44px but only inner 20px strip toggled | smoke v3: SUMMARY rows 20-40px on age-calculator/barcode-scanner | FIXED — summary -m-3 p-3 covers card padding (whole visible row toggles, zero closed-state layout shift; group-open:pb-0 keeps exact original open gap); retest: SUMMARY flags 27→0 |
| MI-3c CTA band anchors | Medium | 73 tool clients "Ready-to-X" band: px-5 py-2.5 text-xs = 36px tall; scanner secondary px-4 = 40px | smoke v3: SMALL rows A:Open the Calculato:221x36, A:Generate a Barcode:220x36, A:How It Works:126x40 | FIXED — min-h-[44px] sm:min-h-0 (codebase's own GeneratorToolShell precedent) on the uniform signature; retest: 36/40px rows gone |
| MI-7 iPad zoom | Medium | tablet ≥768 coarse-pointer: 14px inputs trigger iOS auto-zoom on focus (iPad IS iOS) | smoke TINYINPUTS:1 at 768 + probe fs=14px evidence | FIXED — font-size-only floor @media (min-width:768px) and (pointer:coarse); heights stay phone-only; desktop fine-pointer untouched; retest TINY 1→0 (iPad Mini emulation) |
| MI-4 sticky overlap | Low | /bulk-qr/* + /qr-customize/* at 320px (legacy rows) | honest detector v3 (viewport+elementFromPoint+scroll 0/35/70%): OVERLAP 0 on all recorded surfaces | RECLASSIFIED zero-match — old rows = offscreen rect-intersection artifacts (same flaw family as Install banner); no site change |
| MI-8 Harness corruption | Process | smoke.cjs selector 'aref]' threw SyntaxError → any post-corruption batch would log HARNESS FAIL for every URL | Chrome rejects selector (verified); no HARNESS rows exist → ledger rows pre-date corruption | FIXED — 'a[href]' restored; v3 detection: overlap-first ordering, scroll-probe w/ instant restore, inline-text-flow exemption, sr-only/1x1 skip |
| MI-9 1366 FIXEDOVERLAP | Info | smoke flags HEADER covering an anchor at 1366 on 3 pages; NOT reproducible standalone (same timing, same checks) | direct probe [] at 800/1250/2500ms; smoke context = iPhone 13 descriptor (mobile UA+touch+isMobile at desktop width — no real device class) | RECLASSIFIED emulation artifact — real desktop (fine pointer) and iPad 768 verified clean; ENV_DIFFERENCES #8 |

Mobile range 320-430 after fixes: /bulk-qr, /bulk-qr/automotive, /qr-customize, /age-calculator, /barcode-scanner = ALL PASS (8-viewport matrix, 320/360/375/390/412/430).
