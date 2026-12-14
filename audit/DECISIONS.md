# DECISIONS — judgment log (owner directive: match→fix / zero-match→skip with why)

Directive honored from PROMPT_MATCH.md analysis + this session's live evidence.
Each decision cites its evidence and, when fixed, its commit.

## MATCHED → FIXED (with reasoning)

1. **Sub-16px inputs / sub-44px form controls** — MATCH. iOS Safari auto-zooms on focus when font <16px (layout jump, context loss — the single most-complained mobile-web defect); 44pt is the HIG/Material touch floor. Evidence: TINYINPUTS rows + probe (12px search inputs, 32px selects). WHY THIS SHAPE: callers override the (already-correct) shadcn base `text-base md:text-sm`, so a per-caller edit across ~250 tools is unmaintainable; one mobile-scoped CSS floor in globals.css fixes every tool at once, desktop byte-identical (media-scoped). Commit cdf5eaa1.
2. **Sub-44px tap targets on shared components** — MATCH. Same HIG basis. Evidence: SMALL on 122/122 URLs; component-level enumeration (small-targets.cjs). WHY floors per component instead of a blanket `* {min-height:44px}`: blanket would wreck inline text links (HIG exempts them) and dense toolbar layouts. Fixed at the 9 shared components + Button size map; every fix uses the codebase's own existing pattern (`min-h-[44px] sm:min-h-0`, first seen in ToolPersistenceUI) so desktop pixels are unchanged. Commits facbf376, a28191c3.
3. **Barcode scanner BS-1..BS-5** — MATCH (owner's own "KNOWN BROKEN" list). Fixed in one commit da3ea376: rear-camera preference (decodeFromVideoDevice(null) is the browser default device — often the FRONT camera on phones, wrong for scanning), switch/torch controls gated by real capabilities (enumerateDevices / track.getCapabilities().torch — hidden where unsupported so no dead buttons), error→next-step (per-platform instructions) + upload fallback (a scanning user with a denied permission must never dead-end), bigger viewfinder (30rem mobile), readable labels, 44px controls. Desktop (sm+) keeps the previous layout.
4. **Camera harness truthfulness** — the session-1 "live scan works" claim was a false positive (matched hero text) and the session-2 rebuild was UNPROVEN. Fixed the harness (hydration-aware retries, aria-selected verification, "<N> scanned" counter, exact error strings) and then PROVED live scan end-to-end on the fixed code (CAPTURED). Why: the charter forbids fake claims; an unproven fix would violate it.

## VERIFIED ZERO-MATCH → SKIPPED (with why)

1. **Duplicate-key React error on /bulk-qr/*** — zero-match NOW (not reproducible; probe clean). Recorded, no speculative key changes.
2. **Wide tables without scroll container** — zero-match: shadcn Table already ships overflow-x-auto. The smoke assertion itself was wrong; fixed the assertion (371f4056) instead of touching correct site code.
3. **Install banner** — zero-match as a defect: already dismissible (44px X, persisted), engagement-gated, safe-area padded, standalone-aware. The 426 overlap rows were a shared-context harness artifact. No site change.
4. **Header icons 40x40 at ≥768px** — by-design desktop sizes; DESIGN PRESERVATION forbids unifying. Suggestion only.
5. **/cdn-cgi/trace 404, GA/ads failures, dev "1 Issue" badge** — environment/dev-only artifacts (ENV_DIFFERENCES, PROMPT_MATCH B-12/B-13). No site change.
6. **Performance/crash-class items (hang/lag/leak/stuck)** — per owner disclaimer the software is already hardened there; this session produced no contradicting evidence (no crash/hang observed in ~1,150 ledger rows; the only OOM-killer was the DEV SERVER in the sandbox, an environment process, not the site). Light verification only, per directive.
7. **SEO sitemap gaps, layout unification, tab bar, file-limit changes** — FORBIDDEN/out-of-scope per charter (PROMPT_MATCH B-6/B-7/B-11). Unchanged.

## OPEN DECISIONS (recorded, awaiting owner)

1. **MI-3 residual 1-6 small targets/page** — worth one more component pass (low risk, same pattern).
2. **MI-4 sticky sidebar header overlap at 320px** — needs a top-offset decision (below sticky search bar) in bulk/customize sidebars; visual review recommended before coding.
3. **Coverage continuation** — 123/1,938 URLs smoke-verified. The remaining ~1,815 are mostly QR/barcode SEO variants of ALREADY-VERIFIED templates (11 QR + 18 Barcode templates). Options: (a) keep grinding full smoke across sessions (compile-bound), or (b) declare template-level coverage the acceptance (charter's own coverage rule) + 5% variant sample. Owner's call; the ledger supports either.

## SESSION 3 decisions (match→fix / zero-match→skip, per owner directive)

1. **Breadcrumb 12x12 icon link** — MATCH (icon-only target, no HIG inline-text exemption). WHY pseudo-expansion instead of min-h: min-h on the inline-flex link grows the breadcrumb line box (+32px layout shift); the absolute ::before extends the tappable region with zero layout delta, hidden at sm+ so desktop pixels are byte-identical. Probe-proven 44px effective area.
2. **FAQ summaries** — MATCH. The visible card reads as one tappable row but only a 20px strip toggled (users tap the card padding → nothing). Expanded the summary over the card padding: closed-state pixels unchanged (negative margin cancels padding), open-state gap preserved exactly via group-open:pb-0. Chosen over min-h (would add ~600px page length across 25 FAQs × 24px on mobile).
3. **73-file CTA band** — MATCH, mechanical patch of ONE uniform class signature (`px-5 py-2.5 bg-white text-primary`) using the codebase's own floor pattern (GeneratorToolShell already had min-h-[44px] sm:min-h-0 on this exact CTA). Why not a CSS rule: class-signature CSS (a[class*=...]) over-matches; why not per-file hand edits: 73 uniform instances = mechanical join, verified by rg before/after.
4. **iPad 14px inputs** — MATCH (owner scope: "ios"). iOS zooms viewport on focus for <16px fields on iPad too. Font-size-only floor, coarse-pointer scoped: functional fix, tablet layout untouched, real desktop provably unaffected (media cannot match fine pointers).
5. **MI-4 sticky overlap → SKIP (zero-match)** — honest detector (real tap resolution at 3 scroll depths) shows zero real overlaps on the recorded surfaces; legacy rows came from offscreen rect intersection. Harness corrected instead of site code — same policy as the session-2 Install-banner reclassification.
6. **Inline SEO strip links (10-14px text)** — SKIP as defects (HIG inline-text-link exemption, now implemented as text-flow detection: anchor with real text inside a text node-bearing container). Icon-only links stay under the 44px rule.
7. **1366 emulation flag** — SKIP: harness uses iPhone 13 descriptor at desktop width; no real device class matches; direct probes clean at real-desktop conditions. Recorded in ENV_DIFFERENCES #8.
8. **Tablet compact template picker (Obsidian chips 20-26px at 768)** — SKIP (DESIGN PRESERVATION): deliberate v40e engineering (desktop-ref list with tap-scroll buttons; phones get a separate list). Suggestion logged for owner: 32-36px rows at md-xl if iPad-first polish is wanted.
