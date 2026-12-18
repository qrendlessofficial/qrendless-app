'use client';

/**
 * PDF settings sidebar — canonical building blocks.
 *
 * Every PDF tool that uses PdfToolWorkspace renders its options in the right
 * sidebar. To keep ALL tools aligned and easy to use, these shared controls
 * are the single source of truth for the workspace-level rows:
 *
 *   ┌─ Settings sidebar ────────────────────┐
 *   │ PAGE                                  │
 *   │ [<] [ 1 ] of 3 [>]                    │  ← PdfSettingsPageNav
 *   │ ────────────────────────────────────  │
 *   │ ZOOM                                  │
 *   │ [−] ────────●──────── [+]  100%  Fit  │  ← PdfSettingsZoom
 *   │ ────────────────────────────────────  │
 *   │ [Undo]  [Redo]                        │  ← PdfSettingsUndoRedo
 *   │ ────────────────────────────────────  │
 *   │ …tool-specific sections…              │  ← PdfSettingsSection
 *   └───────────────────────────────────────┘
 *
 * Alignment rules (do not override per tool):
 *   - Sections are full-width with NO horizontal padding of their own; the
 *     sidebar container provides the padding. This keeps every section's
 *     content on the exact same left/right edges.
 *   - Sections separate with `border-b border-border/70` and use `py-4`.
 *   - Section labels are 11px uppercase muted with mb-2.
 *   - Control heights: 8 (2rem) for nav/zoom buttons, 11 (2.75rem) for
 *     large option tiles. Touch target >= 44px on mobile is preserved.
 */

import { ReactNode } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Undo2,
  Redo2,
} from '@/components/shared/sprite-icons';

/* ─── Section wrapper ──────────────────────────────────────────────────────── */

export function PdfSettingsSectionLabel({ children }: { children: ReactNode }) {
  return (
    <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
      {children}
    </div>
  );
}

export function PdfSettingsSection({
  label,
  children,
  /** Last section — no bottom divider */
  last = false,
  className = '',
}: {
  label?: ReactNode;
  children: ReactNode;
  last?: boolean;
  className?: string;
}) {
  return (
    <div
      className={
        'py-4 ' + (last ? '' : 'border-b border-border/70 ') + className
      }
    >
      {label ? <PdfSettingsSectionLabel>{label}</PdfSettingsSectionLabel> : null}
      {children}
    </div>
  );
}

/* ─── Page navigation ──────────────────────────────────────────────────────── */

export function PdfSettingsPageNav({
  page,
  numPages,
  onPageChange,
  disabled = false,
  hint,
}: {
  /** Current 1-based page number */
  page: number;
  /** Total pages (null while loading — shows "of —") */
  numPages: number | null;
  /** Called with a clamped 1-based page number */
  onPageChange: (n: number) => void;
  /** Disables all controls (e.g. while rendering) */
  disabled?: boolean;
  /** Optional helper text under the row (e.g. "The crop belongs to this page.") */
  hint?: ReactNode;
}) {
  const total = numPages ?? 0;
  const clamp = (n: number) => Math.min(Math.max(1, n), total || 1);

  return (
    <div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(clamp(page - 1))}
          disabled={disabled || page <= 1}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-border bg-card text-foreground hover:bg-muted/50 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <input
          type="number"
          min={1}
          max={total || 1}
          value={page}
          disabled={disabled || total === 0}
          onChange={(e) => {
            const n = parseInt(e.target.value, 10);
            if (Number.isFinite(n)) onPageChange(clamp(n));
          }}
          className="h-8 w-14 shrink-0 border border-border bg-card text-center text-xs font-bold tabular-nums text-foreground disabled:opacity-40 focus:outline-none focus:ring-1 focus:ring-primary/50"
          aria-label="Current page number"
        />
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
          of {total > 0 ? total : '—'}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(clamp(page + 1))}
          disabled={disabled || total === 0 || page >= total}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-border bg-card text-foreground hover:bg-muted/50 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      {hint ? (
        <p className="mt-1.5 text-[11px] text-muted-foreground leading-snug">{hint}</p>
      ) : null}
    </div>
  );
}

/* ─── Zoom ─────────────────────────────────────────────────────────────────── */

export function PdfSettingsZoom({
  zoom,
  onZoomChange,
  min = 0.5,
  max = 4,
  step = 0.05,
  onFit,
  disabled = false,
  fitLabel = 'Fit',
}: {
  /** Zoom multiplier; 1 = fit width */
  zoom: number;
  onZoomChange: (z: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Reset to fit (usually () => onZoomChange(1)) */
  onFit?: () => void;
  disabled?: boolean;
  fitLabel?: string;
}) {
  const clamp = (z: number) =>
    Math.min(max, Math.max(min, Math.round(z * 100) / 100));

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => onZoomChange(clamp(zoom - 0.25))}
        disabled={disabled || zoom <= min}
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-border bg-card text-foreground hover:bg-muted/50 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
        aria-label="Zoom out"
      >
        <ZoomOut className="h-4 w-4" />
      </button>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={zoom}
        disabled={disabled}
        onChange={(e) => onZoomChange(clamp(Number(e.target.value)))}
        className="flex-1 min-w-0 accent-[var(--color-primary,#7c3aed)] disabled:opacity-40"
        aria-label="Zoom level"
      />
      <button
        type="button"
        onClick={() => onZoomChange(clamp(zoom + 0.25))}
        disabled={disabled || zoom >= max}
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-border bg-card text-foreground hover:bg-muted/50 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
        aria-label="Zoom in"
      >
        <ZoomIn className="h-4 w-4" />
      </button>
      <span
        className="w-11 shrink-0 text-right text-xs font-bold tabular-nums text-foreground"
        aria-label={`Zoom level ${Math.round(zoom * 100)} percent`}
      >
        {Math.round(zoom * 100)}%
      </span>
      {onFit ? (
        <button
          type="button"
          onClick={onFit}
          disabled={disabled}
          className="inline-flex h-8 shrink-0 items-center gap-1 border border-border bg-card px-2 text-[11px] font-semibold text-foreground hover:bg-muted/50 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          aria-label="Fit page to width"
          title="Fit page to width"
        >
          <Maximize2 className="h-3.5 w-3.5" /> {fitLabel}
        </button>
      ) : null}
    </div>
  );
}

/* ─── Undo / Redo ──────────────────────────────────────────────────────────── */

export function PdfSettingsUndoRedo({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  disabled = false,
}: {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  disabled?: boolean;
}) {
  const cls =
    'inline-flex h-9 flex-1 items-center justify-center gap-1.5 border border-border bg-card text-foreground hover:bg-muted/50 disabled:opacity-40 disabled:pointer-events-none transition-colors text-xs font-semibold cursor-pointer';
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={onUndo}
        disabled={disabled || !canUndo}
        className={cls}
        aria-label="Undo the last change"
        title="Undo"
      >
        <Undo2 className="h-4 w-4" /> Undo
      </button>
      <button
        type="button"
        onClick={onRedo}
        disabled={disabled || !canRedo}
        className={cls}
        aria-label="Redo the last undone change"
        title="Redo"
      >
        <Redo2 className="h-4 w-4" /> Redo
      </button>
    </div>
  );
}

export default PdfSettingsSection;
