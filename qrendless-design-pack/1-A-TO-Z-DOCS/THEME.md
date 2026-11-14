# 🎨 Theme: "Blueprint Bench" v1.0
### Design system for QREndless (qrendless.pro) — handoff spec for AI agents

> **How to use this doc (agent instructions):** fix ONE area at a time.
> For each fix: (1) find the shared file (Layer 1–3 rule below), (2) keep every
> prop/handler/route/SEO line identical, (3) swap only presentation classes using
> the recipes here, (4) run `bun run build` — must pass, (5) commit separately
> (`fix(ui): <area> — blueprint bench`). Never touch `src/app/*/page.tsx` routes,
> metadata, scripts, auth, Prisma, workers.

---

## 0 · Identity

**Name:** Blueprint Bench
**Idea:** a precision workshop drawn on blueprint paper. Every tool is an
instrument on a bench — labeled in mono type, mounted with hard shadows,
responding to touch with physical feedback.
**Mood:** technical, trustworthy, tactile, fast. Brand indigo stays primary
(continuity); signal orange marks *energy* (actions, highlights, live states).

**Layer rule (always fix the highest layer possible):**
```
L1  src/app/globals.css            → whole site
L2  src/components/shared/*        → tool families (18 image / 45 PDF / QR…)
L3  src/components/ui/*  (shadcn)  → buttons/cards/inputs everywhere
L4  individual tool pages          → last resort only
```

---

## 1 · Typography

Self-hosted via `next/font` (variables set in `src/app/layout.tsx`):

| Token | Face | Weights | Use for |
|---|---|---|---|
| `--ff-display` → `font-display` | **Bricolage Grotesque** | variable | h1–h4, big numbers, wordmark |
| `--ff-body` → `font-sans` (default) | **IBM Plex Sans** | 400/500/600/700 | body, UI labels, paragraphs |
| `--ff-mono` → `font-mono` | **JetBrains Mono** | 400/500/600/700 | badges, values, file names, kbd, stats |

**Rules**
- All `h1–h4` get display face automatically (base rule) + `tracking-[-0.02em]`.
- Big moments: `font-display font-bold tracking-[-0.025em]`, size jumps ≥ 1.6×
  between levels (e.g. 13px tagline → 26–38px H1).
- Micro labels: `font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em]`.
- Never use mono for long paragraphs; never display face below 15px.

---

## 2 · Color tokens (oklch — source of truth)

| Token | Light | Dark | Role |
|---|---|---|---|
| `--background` | `oklch(0.984 0.004 269)` ≈ #F6F6FA | `oklch(0.15 0.025 269)` ≈ #191D2E | page surface (blueprint paper) |
| `--card` | `oklch(0.997 0.002 269)` | `oklch(0.19 0.03 269)` | raised surfaces |
| `--foreground` | `oklch(0.16 0.03 269)` | `oklch(0.965 0.008 269)` | ink / text |
| `--muted-foreground` | `oklch(0.47 0.03 269)` | `oklch(0.72 0.02 269)` | secondary text |
| `--border` | `oklch(0.90 0.015 269)` | `oklch(1 0 0 / 12%)` | lines |
| `--primary` | `oklch(0.42 0.251 269)` = **#2224D4 brand** | `oklch(0.68 0.19 269)` | brand actions, links, focus |
| `--signal` ⭐new | `oklch(0.63 0.21 40)` ≈ #E05211 | `oklch(0.70 0.17 45)` | energy: main CTA, live dots, highlights |
| `--destructive` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` | errors, remove |
| success (inline) | `oklch(0.55 0.15 155)` | `oklch(0.72 0.15 155)` | "done" states |

**Usage law**
- `primary` = brand & navigation. `signal` = the ONE thing to do right now
  (Download, Generate) + live/energy marks. Never both on the same element.
- Max 1 signal element per viewport.
- No gradients on text. No pure `#fff`/`#000` — use `card`/`foreground` tokens.
- No hard-coded `bg-white` anywhere (breaks dark mode). Grep & replace with `bg-card`.

---

## 3 · Shape, depth, texture

- Radius: `--radius: 0.5rem` → `rounded-md/lg` (avoid blanket `rounded-2xl`;
  dropzones & modals may use `rounded-xl`).
- Border: `border-2` for hero surfaces (dropzones, kit panels), `border` (1px) for cards.
- **Signature hard shadow** (the theme's fingerprint):
  ```
  shadow-[3px_3px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)]
  hover → translate -y-0.5/-1 + shadow grows to 4–5px
  ```
  Utility classes exist: `qre-hard`, `qre-hard-sm`, `qre-lift`.
- Soft shadow (results/panels): `shadow-[0_10px_30px_-12px_color-mix(in_oklab,var(--primary)_35%,transparent)]`.
- **Ambient background** (already on `body`): 28px indigo drafting grid at 4.5%
  + two corner glows (primary 7% top-right, signal 5% left). Opaque sections
  paint over it — it only breathes in gaps. Never add competing patterns.
- **Dot-grid texture** for input/drop surfaces:
  ```css
  background-image: radial-gradient(color-mix(in oklab, var(--primary) 7%, transparent) 1px, transparent 1px);
  background-size: 18px 18px;
  ```

---

## 4 · Motion

| Name | Value | Use |
|---|---|---|
| micro | `0.12s ease` | button press (`translateY(1px) scale(.995)`) |
| standard | `0.2s–0.25s cubic-bezier(0.22,0.61,0.36,1)` | hover lift, color swaps |
| reveal | `0.55s–0.6s` same easing, `translateY(12–14px)→0` + fade | page blocks (stagger 60ms) |
| live pulse | `qre-ping 2s infinite` | status dots (`qre-live-dot`) |

Rules: pointer-fine devices only for hover transforms (`@media (hover:hover)`),
always honor `prefers-reduced-motion`, never animate layout (transform/opacity only).

---

## 5 · Component recipes

### 5.1 Buttons
```tsx
// PRIMARY ACTION (Download / Generate) — signal, hard shadow
className="inline-flex items-center gap-1.5 rounded-lg bg-signal text-signal-foreground
  px-5 py-2.5 text-sm font-bold
  shadow-[3px_3px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)]
  transition-all hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)]
  active:translate-y-px"

// BRAND / SECONDARY — primary color
className="… bg-primary text-primary-foreground …"          // same shadow pattern

// OUTLINE / QUIET
className="rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-semibold
  text-foreground transition-colors hover:border-primary/60 hover:text-primary"
```

### 5.2 Cards (tool grids, related tools)
```tsx
className="group rounded-lg border border-border bg-card p-4 transition-all duration-200
  hover:-translate-y-1 hover:border-primary/45
  hover:shadow-[0_8px_24px_-8px_color-mix(in_oklab,var(--primary)_18%,transparent)]"
// icon tile inside:
className="tile → flex h-9 w-9 items-center justify-center rounded-md border border-border
  bg-background transition-colors group-hover:border-signal group-hover:bg-signal group-hover:text-signal-foreground"
```
(shadcn Cards get hover-lift globally via `[data-slot="card"]` — no per-card work.)

### 5.3 Inputs & fields
```tsx
// label
className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground"
// input
className="w-full rounded-md border border-border bg-card px-3 py-2 text-[15px]
  placeholder:text-muted-foreground/70 transition focus:border-primary focus:ring-2
  focus:ring-primary/20 focus:outline-none"
// mono value input (sizes, hex, numbers)
add: "font-mono"
```

### 5.4 Chips / badges / kbd
```tsx
// format chip (mono + signal dot)
className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background
  px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
→ <span className="h-1 w-1 rounded-full bg-signal" /> inside

// status badge
pass: "border-success/40 bg-success/10 text-success" · fail: same with destructive
// kbd
className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-foreground"
```

### 5.5 Upload dropzone (⭐ the signature component — reference impl:
`shared/PdfUploadDropzone.tsx` & `shared/ImageToolShell.tsx` in the kit)
```
box      : rounded-xl border-2 border-dashed border-border bg-card p-8 sm:p-12
           + dot-grid texture (recipe 3)
hover    : -translate-y-0.5 · border-primary/60 · soft indigo shadow
dragOver : border-solid border-signal bg-signal/5 scale-[1.01] · signal hard shadow
icon     : brand SVG mounted in tile → border-2 border-foreground/80 bg-background p-3
           shadow hard · group-hover:scale-105 (dragOver: scale-110 rotate-3)
title    : h3 font-bold (display face automatic)
copy     : 13px muted + "or paste [Ctrl V]" kbd hint
badges   : mono chips row (5.4)
button   : primary button recipe 5.1 with icon
error    : border-destructive/30 bg-destructive/10 text-destructive rounded-lg px-3 py-1.5
```

### 5.6 Tool page hero (reference: `shared/ToolHero.tsx` in kit)
```
section : relative border-b border-border bg-background + top radial glow 10% primary
badge   : pill (border-border bg-card) → signal dot + optional icon + mono uppercase label
h1      : 26px→38px display bold tracking-[-0.025em]
tagline : 13.5–15px muted-foreground, max-w-xl
closer  : 64px rule, gradient primary→signal (the ONLY gradient allowed)
```

### 5.7 Section headers (home/category)
```tsx
<div className="flex items-baseline gap-3 border-b-2 border-foreground pb-3">
  <span className="font-mono text-[12px] font-bold text-signal">01</span>
  <h2 className="font-display text-2xl font-bold tracking-tight">Image tools</h2>
  <span className="rounded-full border border-border bg-card px-2 py-0.5 font-mono text-[10.5px]">18</span>
</div>
```

### 5.8 Stats / result numbers
```tsx
<div className="rounded-md border border-border bg-background px-3 py-2.5">
  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Output size</div>
  <div className="font-mono text-lg font-semibold text-foreground">2.4 MB</div> // key stat → text-signal
</div>
```

### 5.9 Feedback moments
- Success: result element flashes `outline-2 outline-success/60` for 800ms + sonner toast (exists).
- Processing: mono status line under spinner ("Rendering 512×512…") — no dead silence.
- Live indicators: `qre-live-dot` on a 6px round span (pulsing ring).

### 5.10 Mobile action bar (fix #4)
```tsx
<div className="sticky bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur px-4 py-3
  flex items-center justify-between gap-3">
  {/* result summary left, signal primary button right */}
</div>
```

---

## 6 · Copy voice (microcopy)

- Short, workshop-direct: "Drop it. Fix it. Download." — never marketing fluff inside tools.
- Mono uppercase for system labels; sentence case for human text.
- Privacy line where data enters: "Never leaves your device." (one line, muted, once per surface).

---

## 7 · Do / Don't

| ✅ Do | ❌ Don't |
|---|---|
| hard shadows + 1px borders | blanket rounded-2xl + soft-only design |
| 1 signal CTA per view | multiple orange elements fighting |
| mono labels, display headings | all-one-font pages |
| tokens (`bg-card`, `text-foreground`) | `bg-white`, `text-black`, raw hex in JSX |
| transform/opacity animations | animating width/height/margin |
| keep props/routes/SEO byte-identical | "improving" logic while restyling |

---

## 8 · Agent fix-by-fix checklist (copy per task)

```
TASK: <area, e.g. "Download buttons in QR DownloadPanel">
[ ] Located shared file (L1–L3 rule): ______
[ ] Props/handlers/routes/SEO unchanged (git diff shows classes only)
[ ] Applied recipes: §____
[ ] Light + dark mode checked
[ ] Mobile 375px checked
[ ] prefers-reduced-motion respected
[ ] bun run build passes
[ ] Committed: fix(ui): <area> — blueprint bench
```
