/**
 * CategoryMockups — clean, deterministic product-UI mockups for category
 * marketing sections and category hub pages.
 *
 * Why this exists: AI-generated illustrations (cartoon PDF icons, red/blue
 * barcodes that cannot scan) read as "AI template" and carry no written
 * content. These mockups are real-looking mini app windows with actual labels,
 * numbers and states, so a user understands the tool at a glance — premium,
 * not AI-generated.
 *
 * Rules:
 *  - Pure JSX/CSS, zero images → crisp on every DPI, no AI art.
 *  - Fully deterministic (no Math.random / Date.now at render) → safe for
 *    static export and server rendering.
 *  - Theme tokens everywhere (dark-mode safe). The barcode paper label is the
 *    one intentional forced-white element — barcodes are ink on paper.
 */

import {
  ArrowDown, Check, Combine, Copy, FileOutput, FileText, Hash, Image as ImageIcon,
  Lock, MousePointerClick, RefreshCw, Scissors, Shield, Type, Zap,
} from '@/components/shared/sprite-icons';

export type MockKind = 'barcode' | 'calculator' | 'image' | 'pdf' | 'generators';

// ═══════════════════════════════════════════════════════════════════════════
// Mini app-window frame: traffic dots + mono route label + LIVE pill.
// Shared chrome for every mockup — reads as a real product window.
// ═══════════════════════════════════════════════════════════════════════════

export function MockFrame({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border/50 bg-card shadow-sm overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-border/40 bg-muted/30">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="h-2 w-2 rounded-full bg-rose-400/80" />
          <span className="h-2 w-2 rounded-full bg-amber-400/80" />
          <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
        </div>
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground truncate">
          qrendless.pro/{label}
        </span>
        <span className="shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 tracking-wide">LIVE</span>
        </span>
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Calculators — a real calculator: display + full keypad.
// ═══════════════════════════════════════════════════════════════════════════

export function CalculatorMock() {
  const keys: { k: string; kind?: 'op' | 'eq' | 'fn'; span?: boolean }[] = [
    { k: 'C', kind: 'fn' }, { k: '±', kind: 'fn' }, { k: '%', kind: 'fn' }, { k: '÷', kind: 'op' },
    { k: '7' }, { k: '8' }, { k: '9' }, { k: '×', kind: 'op' },
    { k: '4' }, { k: '5' }, { k: '6' }, { k: '−', kind: 'op' },
    { k: '1' }, { k: '2' }, { k: '3' }, { k: '+', kind: 'op' },
    { k: '0', span: true }, { k: '.' }, { k: '=', kind: 'eq' },
  ];
  return (
    <MockFrame label="basic-calculator">
      <div className="max-w-[250px] mx-auto">
        <div className="rounded-xl border border-border/50 bg-muted/40 px-4 py-3 text-right mb-3">
          <div className="text-[10px] font-mono text-muted-foreground/70 tabular-nums">1,240 + 560</div>
          <div className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums tracking-tight leading-tight">1,800</div>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {keys.map(({ k, kind, span }) => (
            <div
              key={k}
              className={`h-9 sm:h-10 rounded-lg border flex items-center justify-center text-xs sm:text-sm font-semibold tabular-nums select-none ${
                span ? 'col-span-2' : ''
              } ${
                kind === 'eq'
                  ? 'bg-primary text-primary-foreground border-primary/60 shadow-sm'
                  : kind === 'op'
                    ? 'bg-primary/10 text-primary border-primary/20'
                    : kind === 'fn'
                      ? 'bg-muted/70 text-muted-foreground border-border/40'
                      : 'bg-background text-foreground border-border/40'
              }`}
            >
              {k}
            </div>
          ))}
        </div>
      </div>
    </MockFrame>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Barcode — a print-ready product label with a black (scannable) barcode.
// ═══════════════════════════════════════════════════════════════════════════

// Deterministic EAN-13-style stripe widths (bars) + gaps — purely decorative
// pattern that mimics a real black barcode.
const EAN_BARS = [3, 1, 2, 1, 1, 3, 2, 1, 1, 2, 3, 1, 1, 1, 2, 1, 3, 2, 1, 1, 2, 1, 3, 1, 2, 1, 1, 3, 1, 2];
const EAN_GAPS = [1, 1, 2, 1, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 2, 0];

export function BarcodeMock() {
  return (
    <MockFrame label="barcode-generator">
      {/* Paper label — intentionally forced white so the barcode reads as ink on paper in both themes */}
      <div className="max-w-[300px] mx-auto rounded-xl bg-white text-neutral-900 shadow-sm border border-neutral-200/70 p-4">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">Product Label</span>
          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-neutral-900 text-white">EAN-13</span>
        </div>
        <div className="rounded-lg border border-neutral-200 bg-white px-3 pt-3 pb-2">
          {/* Black barcode stripes */}
          <div className="flex items-stretch h-12 sm:h-14 justify-center" aria-hidden="true">
            {EAN_BARS.map((w, i) => (
              <span key={i}>
                <span className="inline-block h-full bg-neutral-900" style={{ width: `${w * 2.2}px` }} />
                {EAN_GAPS[i] > 0 && (
                  <span className="inline-block h-full bg-white" style={{ width: `${EAN_GAPS[i] * 2.2}px` }} />
                )}
              </span>
            ))}
          </div>
          <div className="mt-1.5 text-center font-mono text-[11px] tracking-[0.35em] text-neutral-900 tabular-nums">
            5901234123457
          </div>
        </div>
        <div className="mt-2.5 flex items-center justify-between">
          <span className="text-[11px] font-semibold text-neutral-700">Premium Coffee · 500 g</span>
          <span className="text-[10px] font-medium text-neutral-400">PNG · 1200 DPI</span>
        </div>
      </div>
      {/* Format chips — communicates "100+ types" in one glance */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-primary/10 border border-primary/20 text-[10px] font-bold text-primary">EAN-13</span>
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-muted/50 border border-border/40 text-[10px] font-semibold text-muted-foreground">UPC-A</span>
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-muted/50 border border-border/40 text-[10px] font-semibold text-muted-foreground">Code 128</span>
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-muted/50 border border-border/40 text-[10px] font-semibold text-muted-foreground">GS1-128</span>
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-muted/50 border border-border/40 text-[10px] font-semibold text-muted-foreground">Data Matrix</span>
        <span className="text-[10px] font-bold text-primary">+ 95 more</span>
      </div>
    </MockFrame>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Image tools — a crop/resize panel with a selection frame and result chips.
// ═══════════════════════════════════════════════════════════════════════════

export function ImageMock() {
  return (
    <MockFrame label="image-resizer">
      <div className="max-w-[320px] mx-auto">
        <div className="relative rounded-xl border border-border/40 bg-muted/30 overflow-hidden" style={{ aspectRatio: '16 / 10' }}>
          {/* Neutral photo placeholder */}
          <div className="absolute inset-0 flex items-center justify-center">
            <ImageIcon className="h-8 w-8 text-muted-foreground/30" />
          </div>
          {/* Dashed crop selection + corner handles */}
          <div className="absolute inset-[14%] border-2 border-dashed border-primary/70 rounded-md">
            <span className="absolute -top-1.5 -left-1.5 h-3 w-3 rounded-[3px] bg-background border-2 border-primary" />
            <span className="absolute -top-1.5 -right-1.5 h-3 w-3 rounded-[3px] bg-background border-2 border-primary" />
            <span className="absolute -bottom-1.5 -left-1.5 h-3 w-3 rounded-[3px] bg-background border-2 border-primary" />
            <span className="absolute -bottom-1.5 -right-1.5 h-3 w-3 rounded-[3px] bg-background border-2 border-primary" />
          </div>
          <span className="absolute bottom-2 right-2 inline-flex items-center rounded-md bg-background/95 border border-border/40 px-2 py-0.5 font-mono text-[10px] font-bold text-foreground tabular-nums shadow-sm">
            1080 × 1080
          </span>
          <span className="absolute top-2 left-2 inline-flex items-center rounded-md bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground shadow-sm">
            Instagram preset
          </span>
        </div>
        {/* Result chips */}
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          <span className="flex items-center justify-center gap-1 rounded-lg border border-border/40 bg-background px-2 py-1.5 text-[10px] font-semibold text-foreground">
            <FileOutput className="h-3 w-3 text-primary" /> PNG → WebP
          </span>
          <span className="flex items-center justify-center gap-1 rounded-lg border border-border/40 bg-background px-2 py-1.5 text-[10px] font-semibold text-foreground">
            <Zap className="h-3 w-3 text-amber-500" /> −78% size
          </span>
          <span className="flex items-center justify-center gap-1 rounded-lg border border-border/40 bg-background px-2 py-1.5 text-[10px] font-semibold text-foreground">
            <Shield className="h-3 w-3 text-emerald-500" /> EXIF removed
          </span>
        </div>
      </div>
    </MockFrame>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// PDF tools — a merge panel: two source files → one merged result.
// ═══════════════════════════════════════════════════════════════════════════

export function PdfMock() {
  const actionChips = [
    { icon: Combine, label: 'Merge' },
    { icon: Scissors, label: 'Split' },
    { icon: Zap, label: 'Compress' },
    { icon: Lock, label: 'Protect' },
  ];
  return (
    <MockFrame label="pdf-merger">
      <div className="max-w-[320px] mx-auto space-y-2">
        {[
          { name: 'Q3-report.pdf', size: '2.4 MB · 8 pages' },
          { name: 'Invoice-118.pdf', size: '480 KB · 4 pages' },
        ].map((f) => (
          <div key={f.name} className="flex items-center gap-2.5 rounded-lg border border-border/40 bg-background px-3 py-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-rose-500/10">
              <FileText className="h-3.5 w-3.5 text-rose-500" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-foreground truncate">{f.name}</span>
              <span className="block text-[10px] text-muted-foreground tabular-nums">{f.size}</span>
            </span>
          </div>
        ))}

        {/* Merge arrow */}
        <div className="flex items-center justify-center gap-2 py-0.5">
          <span className="h-px w-10 bg-border" />
          <ArrowDown className="h-3.5 w-3.5 text-primary" />
          <span className="rounded-full bg-primary/10 border border-primary/20 px-2 py-0.5 text-[10px] font-bold text-primary">MERGE</span>
          <ArrowDown className="h-3.5 w-3.5 text-primary" />
          <span className="h-px w-10 bg-border" />
        </div>

        {/* Result */}
        <div className="flex items-center gap-2.5 rounded-lg border border-primary/40 bg-primary/5 px-3 py-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Check className="h-3.5 w-3.5" />
          </span>
          <span className="min-w-0">
            <span className="block text-xs font-bold text-foreground truncate">Q3-report-merged.pdf</span>
            <span className="block text-[10px] text-muted-foreground tabular-nums">12 pages · 3.1 MB · done in 0.8s</span>
          </span>
        </div>

        {/* Action chips */}
        <div className="grid grid-cols-4 gap-1.5 pt-1">
          {actionChips.map(({ icon: Ic, label }) => (
            <span key={label} className="flex flex-col items-center gap-1 rounded-lg border border-border/40 bg-background py-2">
              <Ic className="h-3.5 w-3.5 text-primary" />
              <span className="text-[9px] font-semibold text-muted-foreground">{label}</span>
            </span>
          ))}
        </div>
      </div>
    </MockFrame>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Generators — a password card with strength meter + format chips.
// ═══════════════════════════════════════════════════════════════════════════

export function GeneratorMock() {
  return (
    <MockFrame label="password-generator">
      <div className="max-w-[320px] mx-auto">
        <div className="rounded-xl border border-border/40 bg-muted/30 p-3.5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-mono font-bold uppercase tracking-[0.14em] text-muted-foreground">Password · 20 chars</span>
            <RefreshCw className="h-3 w-3 text-muted-foreground/60" />
          </div>
          <div className="flex items-center justify-between gap-2 rounded-lg border border-border/40 bg-background px-3 py-2.5">
            <span className="font-mono text-[13px] font-bold text-foreground break-all leading-snug">Xk9!vQ2#pLm7$Zn4@Rw</span>
            <span className="shrink-0 flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 border border-primary/20">
              <Copy className="h-3.5 w-3.5 text-primary" />
            </span>
          </div>
          {/* Strength meter */}
          <div className="mt-2.5 flex items-center gap-2">
            <div className="flex-1 flex gap-1">
              <span className="h-1.5 flex-1 rounded-full bg-emerald-500" />
              <span className="h-1.5 flex-1 rounded-full bg-emerald-500" />
              <span className="h-1.5 flex-1 rounded-full bg-emerald-500" />
              <span className="h-1.5 flex-1 rounded-full bg-emerald-500" />
            </div>
            <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">Very strong</span>
          </div>
        </div>
        {/* Other generators */}
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {[
            { icon: RefreshCw, label: 'UUID v7' },
            { icon: Hash, label: 'SHA-256' },
            { icon: Type, label: 'Base64' },
          ].map(({ icon: Ic, label }) => (
            <span key={label} className="flex items-center justify-center gap-1 rounded-lg border border-border/40 bg-background px-2 py-2 text-[10px] font-semibold text-foreground">
              <Ic className="h-3 w-3 text-primary" /> {label}
            </span>
          ))}
        </div>
      </div>
    </MockFrame>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// MockVisual — kind switcher used by marketing sections and hub heroes.
// ═══════════════════════════════════════════════════════════════════════════

export function MockVisual({ kind }: { kind: MockKind }) {
  switch (kind) {
    case 'calculator': return <CalculatorMock />;
    case 'barcode': return <BarcodeMock />;
    case 'image': return <ImageMock />;
    case 'pdf': return <PdfMock />;
    case 'generators': return <GeneratorMock />;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// StepsVisual — clean "how it works" panel (replaces AI-generated workflow
// illustrations with a real, written 3-step card).
// ═══════════════════════════════════════════════════════════════════════════

export function StepsVisual({ title, steps }: { title: string; steps: { title: string; desc: string }[] }) {
  return (
    <div className="rounded-2xl border border-border/50 bg-card shadow-sm p-5 sm:p-6">
      <div className="flex items-center gap-2 mb-4">
        <MousePointerClick className="h-4 w-4 text-primary" />
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{title}</span>
      </div>
      <div className="relative">
        {/* Connecting line */}
        <div className="absolute left-[19px] top-4 bottom-4 w-px bg-border" aria-hidden="true" />
        <div className="space-y-4">
          {steps.map((step, i) => (
            <div key={step.title} className="relative flex items-start gap-3">
              <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 border border-primary/20">
                <span className="text-xs font-bold text-primary tabular-nums">{String(i + 1).padStart(2, '0')}</span>
              </div>
              <div className="min-w-0 pt-1">
                <div className="text-sm font-bold text-foreground leading-tight">{step.title}</div>
                <div className="mt-0.5 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{step.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
