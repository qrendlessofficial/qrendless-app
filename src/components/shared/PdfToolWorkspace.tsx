'use client';

/**
 * PdfToolWorkspace — ilovepdf.com-style split-view dashboard layout.
 *
 * Pattern (from ilovepdf.com audit, 2026-09-22):
 *   ┌──────────────────────────────────┬──────────────────────────┐
 *   │ LEFT (~70%) — bg-muted/30        │ RIGHT (~30%) — bg-card    │
 *   │                                  │ border-l                  │
 *   │  file cards / thumbnails /       │  [icon] Title             │
 *   │  page preview / range preview    │  ℹ️ info alert box        │
 *   │                                  │  options panel            │
 *   │  (floating action buttons if     │  (tabs, pills, inputs,    │
 *   │   multi-file: + add, A-Z sort)   │   sliders, checkboxes)    │
 *   │                                  │                           │
 *   │                                  │  ─────────────────────    │
 *   │                                  │  [STICKY] Action →       │ ← bg-primary pill, bottom
 *   └──────────────────────────────────┴──────────────────────────┘
 *
 * Responsive:
 *   - lg+ (desktop): true split-view grid [1fr_360px]
 *   - <lg (mobile/tablet): stacked — left first, then right sidebar with
 *     sticky action button pinned to viewport bottom
 *
 * Usage:
 *   <PdfToolWorkspace
 *     title="Compress PDF"
 *     icon={<Minimize2 className="h-5 w-5" />}
 *     infoText="Pick a compression level. Extreme shrinks most."
 *     leftPane={<FileCard file={file} onRemove={...} />}
 *     rightPane={<CompressLevelPicker level={level} onChange={setLevel} />}
 *     actionLabel="Compress PDF"
 *     onAction={handleCompress}
 *     isProcessing={isProcessing}
 *   />
 */

import { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Info, Loader2, ArrowRight, ArrowLeft } from 'lucide-react';

export interface PdfToolWorkspaceProps {
  /** Tool title shown in the sidebar header (e.g. "Compress PDF") */
  title: string;
  /** Tool icon node (rendered inside a rounded primary/10 chip) */
  icon: ReactNode;
  /** Info alert box text — shown in a sky-blue callout below the title. Omit to hide. */
  infoText?: string;
  /**
   * Left pane content — file card(s), page thumbnails, range preview, etc.
   * On desktop this is the wide left column; on mobile it stacks above the sidebar.
   */
  leftPane: ReactNode;
  /**
   * Right pane content — the options panel: mode tabs, pill selectors,
   * inputs, sliders, checkboxes, etc.
   */
  rightPane: ReactNode;
  /** Main action button label (e.g. "Compress PDF", "Merge PDF") */
  actionLabel: string;
  /** Click handler for the sticky primary action button */
  onAction: () => void;
  /** When true, button shows a spinner and is disabled */
  isProcessing?: boolean;
  /** When true, button is disabled (e.g. no file loaded yet) */
  actionDisabled?: boolean;
  /** Small grey hint text shown under the action button */
  actionHint?: string;
  /** Optional badge node rendered in the sidebar header (e.g. "N files") */
  headerBadge?: ReactNode;
  /** Optional progress value (0-100). When set, a Progress bar renders above the button */
  progress?: number | null;
  /** ClassName override for the outer grid */
  className?: string;
  /** Back button handler — when set, a "Back to upload" button renders at the bottom-left of the left pane */
  onBack?: () => void;
  /** Back button label (defaults to "Back to upload") */
  backLabel?: string;
}

export function PdfToolWorkspace({
  title,
  icon,
  infoText,
  leftPane,
  rightPane,
  actionLabel,
  onAction,
  isProcessing = false,
  actionDisabled = false,
  actionHint,
  headerBadge,
  progress,
  className,
  onBack,
  backLabel = 'Back to upload',
}: PdfToolWorkspaceProps) {
  return (
    <div
      className={
        'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_clamp(320px,32vw,400px)] ' +
        'gap-0 overflow-hidden rounded-2xl border border-border bg-muted/30 ' +
        'dark:bg-slate-950/40 ' +
        // Fill the viewport below the top nav (~64px) so no page scroll happens (ilovepdf pattern)
        'min-h-[calc(100dvh-64px)] lg:min-h-[calc(100dvh-64px)] ' +
        (className ?? '')
      }
    >
      {/* ─── LEFT: file cards / thumbnails / preview ─── */}
      <div className="relative p-4 sm:p-6 lg:p-8 min-h-[280px] sm:min-h-[360px] flex flex-col">
        <div className="flex-1">{leftPane}</div>
        {/* Back button at the bottom-left (ilovepdf-style return to upload state) */}
        {onBack ? (
          <div className="mt-4 pt-3 shrink-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:border-primary/50 hover:bg-muted transition-colors shadow-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {backLabel}
            </button>
          </div>
        ) : null}
      </div>

      {/* ─── RIGHT: options sidebar + sticky action ─── */}
      <aside className="relative flex flex-col bg-background dark:bg-card border-t lg:border-t-0 lg:border-l border-border">
        <div className="flex-1 p-4 sm:p-5 lg:p-6 flex flex-col">
          {/* Header: icon + title + optional badge */}
          <div className="flex items-center gap-2.5 mb-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              {icon}
            </div>
            <h2 className="text-base sm:text-lg font-bold tracking-tight leading-tight">
              {title}
            </h2>
            {headerBadge ? (
              <div className="ml-auto">{headerBadge}</div>
            ) : null}
          </div>

          {/* Info alert box (sky-blue callout) */}
          {infoText ? (
            <div className="flex items-start gap-2 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-900 px-3 py-2.5 mb-4">
              <Info className="h-4 w-4 mt-0.5 text-sky-600 dark:text-sky-400 shrink-0" />
              <p className="text-xs text-sky-800 dark:text-sky-200 leading-snug">
                {infoText}
              </p>
            </div>
          ) : null}

          {/* Options panel */}
          <div className="flex-1 space-y-4">{rightPane}</div>

          {/* Progress bar (when processing) */}
          {typeof progress === 'number' && progress >= 0 ? (
            <div className="mt-4">
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-muted-foreground text-center">
                {progress < 100 ? `Processing… ${Math.round(progress)}%` : 'Finalizing…'}
              </p>
            </div>
          ) : null}

          {/* Action hint above the button */}
          {actionHint ? (
            <p className="mt-4 text-[11px] text-muted-foreground text-center leading-snug">
              {actionHint}
            </p>
          ) : null}
        </div>

        {/* STICKY primary action button — pinned to bottom of sidebar */}
        <div className="sticky bottom-0 z-10 mt-auto border-t border-border bg-background/95 dark:bg-card/95 backdrop-blur p-4 sm:p-5 lg:p-6">
          <Button
            type="button"
            onClick={onAction}
            disabled={isProcessing || actionDisabled}
            className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-base shadow-lg gap-2"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Processing…
              </>
            ) : (
              <>
                {actionLabel}
                <ArrowRight className="h-5 w-5" />
              </>
            )}
          </Button>
        </div>
      </aside>
    </div>
  );
}

/**
 * PdfFileCard — the white card with shadow + thumbnail + filename used in
 * the left pane for single-file tools. Mirrors ilovepdf's file card style.
 */
export function PdfFileCard({
  filename,
  fileSize,
  pageCount,
  thumbnail,
  onRemove,
  badge,
}: {
  filename: string;
  fileSize: string;
  pageCount?: number;
  thumbnail?: ReactNode;
  onRemove?: () => void;
  badge?: ReactNode;
}) {
  return (
    <div className="relative rounded-xl border border-border bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition-shadow overflow-hidden max-w-[280px]">
      {/* Thumbnail area (16:9-ish) */}
      <div className="aspect-[3/4] bg-slate-100 dark:bg-slate-800 flex items-center justify-center p-3 relative">
        {thumbnail ?? (
          <div className="text-slate-400 dark:text-slate-600 text-xs font-medium">
            PDF preview
          </div>
        )}
        {badge ? (
          <div className="absolute top-2 left-2">{badge}</div>
        ) : null}
      </div>
      {/* Filename + size footer */}
      <div className="px-3 py-2.5 flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-foreground truncate" title={filename}>
            {filename}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {fileSize}
            {pageCount != null ? ` · ${pageCount} page${pageCount === 1 ? '' : 's'}` : ''}
          </p>
        </div>
        {onRemove ? (
          <button
            type="button"
            onClick={onRemove}
            className="shrink-0 inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            aria-label={`Remove ${filename}`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        ) : null}
      </div>
    </div>
  );
}

/**
 * PdfModeTab — single mode tab for the right sidebar mode selector.
 * Used by tools with multiple modes (Split: Range/Pages/Size, etc.)
 */
export function PdfModeTab({
  active,
  onClick,
  icon,
  label,
  proBadge,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
  proBadge?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        'relative flex flex-col items-center gap-1 px-2 py-2.5 rounded-lg border text-[11px] font-medium transition-colors ' +
        (active
          ? 'border-primary bg-primary/5 text-primary'
          : 'border-border bg-background text-muted-foreground hover:bg-muted/50')
      }
    >
      <div className={'h-5 w-5 ' + (active ? 'text-primary' : 'text-muted-foreground')}>
        {icon}
      </div>
      <span>{label}</span>
      {active ? (
        <span className="absolute -top-1.5 -left-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </span>
      ) : null}
      {proBadge ? (
        <span className="absolute -top-1.5 -right-1.5 text-amber-500" title="Pro feature">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
            <path d="M5 16L3 7l5.5 4L12 4l3.5 7L21 7l-2 9H5zm0 2h14v2H5v-2z" />
          </svg>
        </span>
      ) : null}
    </button>
  );
}

/**
 * PdfPillSelect — pill-shaped radio toggle (e.g. "Custom / Fixed / Smart")
 * Used by Split's range mode selector.
 */
export function PdfPillSelect<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon?: ReactNode }[];
}) {
  return (
    <div className="inline-flex rounded-full border border-border bg-muted/50 p-0.5 gap-0.5">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ' +
              (active
                ? 'bg-background text-primary border border-primary shadow-sm'
                : 'text-muted-foreground hover:text-foreground')
            }
          >
            {opt.icon}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * PdfAddButton — outlined primary "Add [Range / File / Page]" button
 * with a plus icon. Mirrors ilovepdf's "Add Range" button.
 */
export function PdfAddButton({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-1.5 rounded-lg border border-primary bg-primary/5 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/10 disabled:opacity-50 disabled:pointer-events-none transition-colors"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 5v14M5 12h14" />
      </svg>
      {label}
    </button>
  );
}

export default PdfToolWorkspace;
