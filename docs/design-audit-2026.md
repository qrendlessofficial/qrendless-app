# QREndless — Deep Design Audit 2026 (pre-redesign)

**Scope:** whole site (qrendless.pro) — 150 routes, 9 tool families.
**Method:** code-level architecture map + live visual audit (desktop 1280×800 and mobile 390×844) via browser automation, on both dev build and deployed site. Read-only: no code, config, URL, SEO, or security changes.
**Purpose:** evidence for the premium redesign decision. No redesign work has started.

---

## 1. What exists today (architecture)

| Family | Routes | Shell used |
|---|---|---|
| QR (generator/customize/bulk/scanner/enhancer/decoder/expiry) | 10 | `AppPageShell` (bespoke, 1,639 L) |
| Barcode | 20 | mixed (ContentPageShell + GeneratorToolShell) |
| PDF hub + 40 tools + 5 converters | 46 | `ContentPageShell` + PDF kit (NavRail, Workspace, Dropzone) |
| Image tools | 18 | `ImageToolShell` |
| Calculators | 28 | `GeneratorToolShell` |
| Generators | 15 | `GeneratorToolShell` |
| Static/legal | 10 | `ContentPageShell` |
| Blog | 2 | bespoke (BlogPage/BlogArticlePage) |
| Home | 1 | `AppPageShell` + `PremiumHomePage` (3,895 L bespoke) |

**Key structural fact:** there is NO global header/footer in `layout.tsx`. Every page assembles its own chrome from 4 different shells. `ThemeToggle`, `AnimatedHamburger`, `CategoryDropdown` exist as 2 drifting copies (AppPageShell vs ContentPageShell). Header border differs between families (`border-b-2 border-foreground/70` vs `border-b border-border/40`).

**Theme tokens:** a "Blueprint Bench" design system is defined in `globals.css` (indigo primary + signal-orange accent, oklch tokens, full dark mode, ambient drafting-grid, hard-shadow utilities `.qre-hard` etc.) — but adoption is partial: the `.qre-*` signature utilities have ~0 TSX usages (only `.qre-grid` in 26 files); shadows are hand-rolled per file with drifting values (2px/3px/4px, opacities .18–.5).

---

## 2. Confirmed issues (evidence-based, with severity)

### CRITICAL

**C1. Three different design languages ship simultaneously.**
- Home + QR family: saturated blue-gradient marketing style (hero, category cards).
- Calculators + generators: "Blueprint Bench" workshop style (grid texture, mono uppercase labels, orange signal accents) — the most premium surface on the site.
- PDF + image tools: plain iLovePDF-style (clean but generic, no texture, different dropzone language: PDF = button-led dropzone; image = heading-led dropzone with orange icon).
A visitor moving between families feels like they're using 3 different products. This is the single biggest blocker to "fully premium".

**C2. Footer is a premium-killer on 100+ pages.**
`PremiumFooter` renders ~2,165 px tall (≈2.7 viewport heights) with 10 link columns whose heights are wildly unequal (brand column 344 px vs PDF column 1,640 px), producing giant dead whitespace (left two-thirds of the footer visibly empty on desktop) and a scroll swamp on mobile. Verified by DOM measurement on `/pdf-merger` and home.

### HIGH

**H1. Tool-count copy contradicts itself.**
- PDF hub badge: "22 FREE BROWSER-BASED PDF TOOLS"; same page body + CTA: "23 tools"; page title: "45 Browser-Based PDF Tools"; nav rail: 44 tools; actual routes: 45 tool pages (40 `pdf-*` + 5 converters).
- Home hero: "Free 70+ Tools" vs sub-line "80+ free tools" (same viewport); stats row adds "1,421+ QR types · 38 categories · 7 power tools".
- Actual site total: 150 routes.
Every number disagrees with its neighbors — instantly erodes trust.

**H2. Mobile drawer shows duplicated links (real bug).**
`AppPageShell.tsx` drawer "QR Tools" grid renders `TOOL_NAV_ITEMS` (which already contains Scanner, Enhancer, Decoder, Expiry Checker as app modes) and then hard-codes the same 4 links again as "Additional QR tools (external pages)" (L556–572). Verified visually: Scanner / Enhancer / Decoder / Expiry appear twice. Additionally, most labels truncate ("QR Gen…", "Barcod…", "Percent…", "GS1 Di…", "Income …").

**H3. Category cards truncate at desktop widths.**
Home category grid ("Creator & Content Ec…", "Finance Tools & Calcu…", "Cloud Kitchen & Deli…") and /qr-generator category cards ("Business & Mar…", "Policy & Compli…", "Personal & Lifes…") cut labels at 1280 px — a 6-column squeeze.

### MEDIUM

**M1. "Upload section shows main dashboard" — not reproducible on the current live build; dead code confirmed.**
Tested on live site: (a) workspace → NavRail click to another tool, (b) direct URL open while `sessionStorage.pdfDash=1` present. Both render the normal upload state. However, the orphaned write side exists: every NavRail click writes `pdfDash=1` to sessionStorage and NOTHING reads it (`usePdfDashboard` has 0 callers); `PdfDashboardShell.tsx` is dead code (0 imports). Most probable cause of the owner's report: a stale service-worker/PWA cache serving an older bundle where the reader existed. Fix path: delete the dead flag + shell, bump version to force SW refresh. (Honest note: root cause on the owner's device not reproduced in this audit.)

**M2. PDF workspace visuals.**
Post-upload full-screen workspace uses a harsh saturated blue canvas; the mobile "TOOLS" rail tab is clipped at the left edge (shows "B TOOLS"); the floating "CLOSE" tab overlaps rail items on desktop. Functional, but heavy and unrefined on mobile.

**M3. Per-tool global style injection (44 PDF clients).**
Each PDF client embeds an unscoped inline `<style>` block with document-wide overrides (`html, body … { overflow: hidden !important }`, `* { scrollbar-width: none !important }`) copy-pasted with per-tool prefixes. Works today, but is a leak/maintenance hazard and blocks a clean unified shell.

**M4. Home page polish gaps.**
A floating preview card ("(May Expire), Upload any QR image…") clips at the viewport edge between hero and category sections (root cause not yet traced — flagged, not fixed); generic marketing sections; stats row numbers conflict with hero copy (see H1).

### LOW

**L1. Dev console noise:** `TOTAL_TYPES` constant says 1421, array has 1420 (warning on every page); scroll-offset warning ("container has a non-static position"); `/cdn-cgi/trace` 404s on dev.
**L2. Theme utility drift:** signature `.qre-hard/.qre-lift/.qre-dotgrid/.qre-flash-ok` classes unused; shadows hand-rolled with drifting values.
**L3. Upload-state cross-family inconsistency:** PDF dropzone vs image dropzone vs generator empty-states all speak different visual languages (this is C1 expressed at component level).

---

## 3. Mobile app-like audit (390×844)

**Already good (keep):**
- No horizontal overflow: `scrollWidth == 390` on home, calculator, PDF pages.
- Safe-area classes correct in source (`pt-[max(0px,env(safe-area-inset-top))]` etc.) — an earlier suspicion of corrupted `pt-ax(...)` classes was verified FALSE (truncation artifact in reporting; source is correct).
- Right-side mobile drawer + PDF NavRail overlay drawer with backdrop and scroll lock.
- PDF workspace: sticky bottom action bar + Settings FAB — genuinely app-like.
- Calculators on mobile look premium (Blueprint Bench).
- Dark mode works across audited pages.

**Gaps:**
- No sticky action bar for calculators/generators/image tools (Download/Calculate scrolls out of thumb reach).
- Footer scroll swamp (C2) is worst on mobile.
- Drawer duplicates + truncation (H2).
- Harsh blue full-screen canvas (M2) dominates small screens.
- Upload → workspace transitions differ per family (no shared motion language).

---

## 4. What is already premium (protect during redesign)

1. Tip-calculator-style Blueprint Bench surfaces (calculator family).
2. PDF hub category grid — clean, scannable, consistent.
3. PDF tool page upload state (iLovePDF-quality) and 3-state machine (upload → workspace → result).
4. Blog index + article layouts.
5. QR generator category listing + smart-detect hero panel.
6. Dark mode token set.
7. Scroll architecture (`h-dvh` root + inner scroll, iOS-hardened, reduced-motion kill-switch, 44px touch targets, 16px inputs).

---

## 5. Premium redesign proposal (awaiting decision — NOT started)

**Phase 0 — Hygiene & bugs (zero visual identity change, safe to ship first)**
- Delete orphaned `pdf-dashboard.ts` flag + `PdfDashboardShell.tsx`; bump site version to force SW refresh.
- Fix drawer duplicates (H2); fix label truncation.
- Unify all tool-count copy to one source of truth (single constant, e.g. "45 PDF tools", "150 tools" home).
- Fix home floating-card clipping (M4).
- Silence console warnings (TOTAL_TYPES).
- Collapse PDF footer columns / fix footer grid (interim low-risk CSS fix).

**Phase 1 — One design language (the core decision, 3 options)**
- **Option A — Blueprint Bench everywhere (recommended):** extend the calculator workshop language (grid texture, mono labels, hard shadows, indigo+orange) to all families. Most distinctive; the tokens/utilities already exist in globals.css; highest "premium" ceiling.
- **Option B — Refined SaaS:** polish the current iLovePDF-style neutral look everywhere; softer, safer, less distinctive.
- **Option C — Unified chrome only:** keep per-family bodies, unify header/footer/drawer/dropzones/motion. Cheapest, least transformation.

**Phase 2 — One global shell:** single header + drawer + footer (kill the 4-shell drift), one scroll model, footer rebuilt as compact multi-column + "all tools" reveal.

**Phase 3 — Mobile app-like pass:** sticky action bar in every family, bottom-sheet settings, shared upload→workspace transition, thumb-reach primary CTA, PWA app-shell polish.

**Phase 4 — 1-by-1 tool premium pass (includes the previously agreed work):** 17 PDF tools preview unification (Splitter as reference), upload/dashboard-glitch elimination at component level, per-tool inline `<style>` consolidation into shared classes, missing-feature additions / removal of clutter, then 100-page and 1000-page stress tests.

**Phase 5 — Hard verification gate:** agent-browser E2E desktop+mobile on every family, dark mode, 0 console errors, no horizontal overflow, reduced-motion, memory/leak spot checks, `bun run lint`, then staged deploy.

**Zero-harm contract for every phase:** no URL/SEO/metadata changes, no security/backend changes, no tool logic changes while restyling, `git diff --stat` reviewed per commit, site stays live.

---

## 6. Decision points (owner)

1. **Design direction:** Option A / B / C (§ Phase 1)?
2. **Brand colors:** keep indigo + signal orange, or change? (Note: a prior owner rule said "fonts & colors never change" — the redesign request overrides this only if you confirm.)
3. **Fonts:** keep Geist Sans/Mono, or adopt the Blueprint Bench type spec (Bricolage Grotesque + IBM Plex Sans + JetBrains Mono)?
4. **Footer:** keep every link (compact/organized) vs trimmed mega-footer?
5. **Order:** start with Phase 0 fixes immediately, or wait for full direction sign-off?
6. **Figma (connected as "Seo image Optimization"):** want Figma mockups of the chosen direction before implementation, or go straight to code?

---

*Audit evidence: screenshots (desktop + mobile, light + dark, live + dev) were reviewed during this audit; the `/audit-shots/` evidence folder was later removed from the repository in the dead-resource cleanup (screenshots are reproducible via the documented audit procedure). No code or configuration was modified during this audit.*
