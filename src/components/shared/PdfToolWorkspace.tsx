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

import { ReactNode, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Info, Loader2, ArrowRight, ArrowLeft, Settings2, X } from 'lucide-react';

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
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);
  return (
    <div
      className={
        // ilovepdf pattern: 65/35 split, light gray bg, fills viewport below nav
        'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_clamp(340px,34vw,420px)] ' +
        'gap-0 overflow-hidden rounded-2xl border border-border/60 bg-muted/30 ' +
        'dark:bg-slate-950/40 ' +
        'min-h-[calc(100dvh-57px)] lg:min-h-[calc(100dvh-57px)] ' +
        (className ?? '')
      }
    >
      {/* Mobile settings drawer CSS (lg:hidden only) */}
      <style>{`
        @keyframes pdfDrawerSlideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
        @keyframes pdfDrawerFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @media (max-width: 1023px) {
          .pdf-mobile-drawer-aside {
            position: fixed !important;
            top: 57px !important;
            right: 0 !important;
            bottom: 0 !important;
            left: auto !important;
            width: 85% !important;
            max-width: 320px !important;
            z-index: 200 !important;
            transform: translateX(100%) !important;
            transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1) !important;
            will-change: transform !important;
            border-top: 0 !important;
            border-left: 1px solid var(--border) !important;
            box-shadow: -8px 0 30px rgba(0,0,0,0.15) !important;
          }
          .pdf-mobile-drawer-open .pdf-mobile-drawer-aside {
            transform: translateX(0) !important;
          }
          .pdf-mobile-drawer-backdrop {
            position: fixed !important;
            top: 57px !important;
            left: 0 !important;
            right: 0 !important;
            bottom: 0 !important;
            background: rgba(0,0,0,0.5) !important;
            backdrop-filter: blur(2px) !important;
            z-index: 199 !important;
            display: none !important;
            animation: pdfDrawerFadeIn 0.2s ease-out !important;
          }
          .pdf-mobile-drawer-open .pdf-mobile-drawer-backdrop {
            display: block !important;
          }
          .pdf-mobile-settings-btn {
            display: flex !important;
          }
        }
        @media (min-width: 1024px) {
          .pdf-mobile-settings-btn { display: none !important; }
          .pdf-mobile-drawer-backdrop { display: none !important; }
        }
      `}</style>

      {/* Mobile settings drawer backdrop */}
      <div
        className="pdf-mobile-drawer-backdrop lg:hidden"
        onClick={() => setMobileSettingsOpen(false)}
        aria-hidden="true"
      />

      {/* ─── LEFT: file cards / thumbnails / preview ─── */}
      <div className="relative p-4 sm:p-6 lg:p-8 min-h-[280px] sm:min-h-[360px] flex flex-col">
        {/* Back button — top-left text link (ilovepdf pattern) */}
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="group inline-flex items-center gap-1.5 self-start mb-4 px-1 py-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            {backLabel}
          </button>
        ) : null}
        <div className="flex-1 flex flex-col justify-center">{leftPane}</div>

        {/* Mobile settings toggle button — floating, bottom-right, lg:hidden */}
        <button
          type="button"
          onClick={() => setMobileSettingsOpen(true)}
          className="pdf-mobile-settings-btn items-center gap-1.5 fixed bottom-4 right-4 z-[190] px-4 py-2.5 rounded-full bg-primary text-primary-foreground shadow-lg shadow-black/20 text-xs font-bold active:scale-95 transition-transform"
          aria-label="Open settings panel"
        >
          <Settings2 className="h-4 w-4" /> Settings
        </button>
      </div>

      {/* ─── RIGHT: options sidebar + sticky action — mobile: slide-in drawer ─── */}
      <aside
        className={`relative flex flex-col bg-background dark:bg-card border-t lg:border-t-0 lg:border-l lg:static lg:translate-x-0 lg:rounded-none rounded-l-2xl border-border pdf-mobile-drawer-aside ${mobileSettingsOpen ? 'pdf-mobile-drawer-open' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile close button — lg:hidden */}
        <button
          type="button"
          onClick={() => setMobileSettingsOpen(false)}
          className="lg:hidden absolute top-3 right-3 z-20 p-2 rounded-lg hover:bg-muted text-muted-foreground transition-colors"
          aria-label="Close settings panel"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="flex-1 p-5 sm:p-6 lg:p-7 flex flex-col overflow-y-auto">
          {/* Header: title only (no icon — ilovepdf pattern) + optional badge */}
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight text-foreground">
              {title}
            </h2>
            {headerBadge ? (
              <div>{headerBadge}</div>
            ) : null}
          </div>

          {/* Info alert box (optional, subtle) */}
          {infoText ? (
            <div className="flex items-start gap-2 rounded-lg bg-muted/60 dark:bg-muted/20 border border-border/60 px-3 py-2.5 mb-5">
              <Info className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
              <p className="text-xs text-muted-foreground leading-snug">
                {infoText}
              </p>
            </div>
          ) : null}

          {/* Options panel */}
          <div className="flex-1">{rightPane}</div>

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
    // ilovepdf pattern: larger white card, A4 portrait aspect, soft shadow, no visible border.
    // Remove X hidden by default — appears on hover (top-right corner).
    <div className="group/card relative rounded-2xl bg-white dark:bg-slate-900 shadow-[0_10px_40px_rgba(0,0,0,0.10)] dark:shadow-[0_10px_40px_rgba(0,0,0,0.4)] transition-shadow hover:shadow-[0_15px_50px_rgba(0,0,0,0.15)] overflow-hidden w-full max-w-[300px]">
      {/* Thumbnail area — A4 portrait aspect (1:1.414) */}
      <div className="aspect-[1/1.414] bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-4 relative">
        {thumbnail ?? (
          // Default thumbnail: a stylized PDF page with text lines (ilovepdf-style placeholder)
          <div className="w-full h-full max-w-[160px] mx-auto bg-white dark:bg-slate-700 rounded shadow-sm border border-slate-200 dark:border-slate-600 p-3 flex flex-col gap-1.5">
            <div className="h-2 w-1/2 bg-slate-300 dark:bg-slate-500 rounded" />
            <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-600 rounded mt-2" />
            <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-600 rounded" />
            <div className="h-1.5 w-4/5 bg-slate-200 dark:bg-slate-600 rounded" />
            <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-600 rounded mt-2" />
            <div className="h-1.5 w-3/4 bg-slate-200 dark:bg-slate-600 rounded" />
          </div>
        )}
        {badge ? (
          <div className="absolute top-2 left-2">{badge}</div>
        ) : null}
        {/* Remove X — top-right, hidden by default, appears on hover (ilovepdf pattern) */}
        {onRemove ? (
          <button
            type="button"
            onClick={onRemove}
            className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
            aria-label={`Remove ${filename}`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        ) : null}
      </div>
      {/* Filename footer — centered, subtle (ilovepdf pattern) */}
      <div className="px-4 py-3 text-center">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate" title={filename}>
          {filename}
        </p>
        <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
          {fileSize}
          {pageCount != null ? ` · ${pageCount} page${pageCount === 1 ? '' : 's'}` : ''}
        </p>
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
 * PdfOptionItem — a single selectable list option (ilovepdf pattern).
 * Renders as a flat row separated by dividers (NOT a card with border).
 * Selected state shows a green check circle on the RIGHT, no bg highlight.
 * No icon by default (ilovepdf options are text-only).
 */
export function PdfOptionItem({
  title,
  subtitle,
  selected,
  onClick,
  titleClassName = '',
}: {
  title: string;
  subtitle?: string;
  selected: boolean;
  onClick: () => void;
  titleClassName?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        'group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-1 text-left transition-colors last:border-b-0 hover:bg-muted/40 -mx-1 px-3 ' +
        (selected ? 'bg-muted/40' : '')
      }
    >
      <div className="min-w-0 flex-1">
        <p className={'text-sm font-bold uppercase tracking-wide text-foreground ' + titleClassName}>
          {title}
        </p>
        {subtitle ? (
          <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{subtitle}</p>
        ) : null}
      </div>
      {/* Green check circle on the right (ilovepdf selected indicator) */}
      <div
        className={
          'flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-all ' +
          (selected
            ? 'bg-emerald-500 text-white opacity-100 scale-100'
            : 'bg-transparent border border-border opacity-0 group-hover:opacity-40 scale-90')
        }
      >
        {selected ? (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        ) : null}
      </div>
    </button>
  );
}

/**
 * PdfOptionList — container for PdfOptionItems with divider separators.
 * Wrap your <PdfOptionItem> children in this for the ilovepdf list style.
 */
export function PdfOptionList({ children }: { children: ReactNode }) {
  return <div className="w-full">{children}</div>;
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
