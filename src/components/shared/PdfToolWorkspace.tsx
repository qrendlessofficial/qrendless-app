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

import { CSSProperties, ReactNode, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import {
  Loader2, ArrowRight, ArrowLeft, Minimize2, Square, Maximize2,
} from '@/components/shared/sprite-icons';

export interface PdfToolWorkspaceProps {
  /** Tool title shown in the sidebar header (e.g. "Compress PDF") */
  title: string;
  /** Tool icon node (rendered inside a rounded primary/10 chip) */
  icon: ReactNode;
  /** @deprecated kept for call-site compatibility — no longer rendered (iLovePDF parity: clean sidebar, no helper text blocks). */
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
  /**
   * Mobile-only floating action pill (lg:hidden) — mirrors the sidebar's primary
   * action so phones can run the tool without opening the Settings drawer.
   * Sits directly below the floating "Settings" pill (bottom-24 right-4).
   * Desktop (lg+) is completely untouched. Defaults to true; set false for
   * tools that keep their own mobile action flow (e.g. Add Text to PDF).
   */
  mobileFab?: boolean;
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
  /**
   * Full-bleed left pane — removes the padding frame so the left pane content
   * fills the ENTIRE workspace edge-to-edge (reader/viewer-style tools whose
   * page canvas IS the pane). Other tools are untouched (default false).
   */
  fullBleed?: boolean;
}

/* ─── Settings rail size control (Small / Medium / Large) ─────────────────── */

type SidebarSize = 'small' | 'medium' | 'large';

/** Desktop rail widths — Small / Medium / Large (desktop only). */
const SIDEBAR_WIDTH_PX: Record<SidebarSize, string> = {
  small: '304px',
  medium: '344px',
  large: '416px',
};

const SIDEBAR_SIZE_KEY = 'pdf-sidebar-size';
const SIDEBAR_SIZE_EVENT = 'pdf-sidebar-size-change';

/** localStorage-backed rail size — shared across every tool page (one pref). */
function readSidebarSize(): SidebarSize {
  try {
    const raw = window.localStorage.getItem(SIDEBAR_SIZE_KEY);
    return raw === 'small' || raw === 'medium' || raw === 'large' ? raw : 'medium';
  } catch {
    return 'medium'; // storage unavailable (private mode) — default
  }
}

function subscribeSidebarSize(onChange: () => void) {
  // Own-tab writes dispatch the custom event; other tabs fire 'storage'.
  window.addEventListener(SIDEBAR_SIZE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(SIDEBAR_SIZE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function getSidebarSizeSnapshot(): SidebarSize {
  // Deterministic between events (localStorage never changes silently in-tab).
  return readSidebarSize();
}

function getSidebarSizeServerSnapshot(): SidebarSize {
  return 'medium'; // SSR / first hydration paint — no layout flash, no mismatch
}

const SIDEBAR_SIZE_META: { id: SidebarSize; label: string; icon: typeof Minimize2 }[] = [
  { id: 'small', label: 'Compact settings panel', icon: Minimize2 },
  { id: 'medium', label: 'Default settings panel', icon: Square },
  { id: 'large', label: 'Wide settings panel', icon: Maximize2 },
];

function SidebarSizeControl({ size, onChange }: { size: SidebarSize; onChange: (s: SidebarSize) => void }) {
  return (
    // Width is meaningless on stacked mobile layouts — desktop-only control.
    <div
      className="hidden lg:inline-flex shrink-0 items-center rounded-lg border border-border bg-muted/50 p-0.5"
      role="group"
      aria-label="Settings panel size"
    >
      {SIDEBAR_SIZE_META.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          aria-pressed={size === id}
          aria-label={label}
          title={label}
          className={
            'inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors ' +
            (size === id
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground')
          }
        >
          <Icon className="h-3.5 w-3.5" />
        </button>
      ))}
    </div>
  );
}

/* ─── Settings rail size control (Small / Medium / Large) ─────────────────── */

type SidebarSize = 'small' | 'medium' | 'large';

/** Desktop rail widths — Small / Medium / Large (desktop only). */
const SIDEBAR_WIDTH_PX: Record<SidebarSize, string> = {
  small: '304px',
  medium: '344px',
  large: '416px',
};

const SIDEBAR_SIZE_KEY = 'pdf-sidebar-size';
const SIDEBAR_SIZE_EVENT = 'pdf-sidebar-size-change';

/** localStorage-backed rail size — shared across every tool page (one pref). */
function readSidebarSize(): SidebarSize {
  try {
    const raw = window.localStorage.getItem(SIDEBAR_SIZE_KEY);
    return raw === 'small' || raw === 'medium' || raw === 'large' ? raw : 'medium';
  } catch {
    return 'medium'; // storage unavailable (private mode) — default
  }
}

function subscribeSidebarSize(onChange: () => void) {
  // Own-tab writes dispatch the custom event; other tabs fire 'storage'.
  window.addEventListener(SIDEBAR_SIZE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(SIDEBAR_SIZE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function getSidebarSizeSnapshot(): SidebarSize {
  // Deterministic between events (localStorage never changes silently in-tab).
  return readSidebarSize();
}

function getSidebarSizeServerSnapshot(): SidebarSize {
  return 'medium'; // SSR / first hydration paint — no layout flash, no mismatch
}

const SIDEBAR_SIZE_META: { id: SidebarSize; label: string; icon: typeof Minimize2 }[] = [
  { id: 'small', label: 'Compact settings panel', icon: Minimize2 },
  { id: 'medium', label: 'Default settings panel', icon: Square },
  { id: 'large', label: 'Wide settings panel', icon: Maximize2 },
];

function SidebarSizeControl({ size, onChange }: { size: SidebarSize; onChange: (s: SidebarSize) => void }) {
  return (
    // Width is meaningless on stacked mobile layouts — desktop-only control.
    <div
      className="hidden lg:inline-flex shrink-0 items-center rounded-lg border border-border bg-muted/50 p-0.5"
      role="group"
      aria-label="Settings panel size"
    >
      {SIDEBAR_SIZE_META.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          aria-pressed={size === id}
          aria-label={label}
          title={label}
          className={
            'inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors ' +
            (size === id
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground')
          }
        >
          <Icon className="h-3.5 w-3.5" />
        </button>
      ))}
    </div>
  );
}

export function PdfToolWorkspace({
  title,
  icon: _icon,
  infoText: _infoText,
  leftPane,
  rightPane,
  actionLabel,
  onAction,
  isProcessing = false,
  actionDisabled = false,
  mobileFab = true,
  actionHint,
  headerBadge,
  progress,
  className,
  onBack,
  backLabel = 'Back to upload',
  fullBleed = false,
}: PdfToolWorkspaceProps) {
  // Settings rail size (S/M/L) — external localStorage store (useSyncExternalStore).
  // SSR and the first paint render "medium"; the stored preference applies right
  // after — no hydration mismatch, no layout flash.
  const sidebarSize = useSyncExternalStore(subscribeSidebarSize, getSidebarSizeSnapshot, getSidebarSizeServerSnapshot);

  const applySize = (s: SidebarSize) => {
    try { window.localStorage.setItem(SIDEBAR_SIZE_KEY, s); } catch { /* ignore */ }
    window.dispatchEvent(new Event(SIDEBAR_SIZE_EVENT));
  };

  const outerStyle = { '--pdf-sw': SIDEBAR_WIDTH_PX[sidebarSize] } as CSSProperties;

  return (
    <div
      style={outerStyle}
      className={
        // ilovepdf pattern: 65/35 split, light gray bg, fills viewport below nav.
        // Desktop rail width is owned by this component (--pdf-sw) and animates
        // between the S/M/L sizes.
        'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_var(--pdf-sw)] [transition:grid-template-columns_260ms_ease] ' +
        'gap-0 overflow-hidden rounded-2xl border border-border/60 bg-muted/30 ' +
        'dark:bg-slate-950/40 ' +
        'min-h-[calc(100dvh-57px)] lg:min-h-[calc(100dvh-57px)] ' +
        (className ?? '')
      }
    >
      {/* ─── LEFT: file cards / thumbnails / preview ─── */}
      <div
        className={
          'relative flex flex-col ' +
          (fullBleed
            ? 'p-0 min-h-[240px]'
            : 'p-4 sm:p-6 lg:p-8 min-h-[280px] sm:min-h-[360px]')
        }
      >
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
        <div className={'flex-1 flex flex-col ' + (fullBleed ? 'min-h-0' : 'justify-center')}>{leftPane}</div>
      </div>

      {/* ─── RIGHT: options sidebar + sticky action ─── */}
      <aside className="relative flex flex-col bg-background dark:bg-card border-t lg:border-t-0 lg:border-l border-border">
        <div className="flex-1 p-5 sm:p-6 lg:p-7 flex flex-col overflow-y-auto">
          {/* Header: title only (no icon — ilovepdf pattern) + optional badge
              + S/M/L settings-rail size control (desktop-only, feature-add). */}
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.03em] leading-tight text-foreground">
              {title}
            </h2>
            <div className="flex items-center gap-3 shrink-0">
              {headerBadge ? (
                <div>{headerBadge}</div>
              ) : null}
              <SidebarSizeControl size={sidebarSize} onChange={applySize} />
            </div>
          </div>

          {/* Options panel (iLovePDF parity: no helper/info text blocks — clean sidebar only) */}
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

      {/* ─── MOBILE-ONLY floating action button (lg:hidden) — same square
          rounded-xl shape as the sidebar's sticky bottom button ("Settings"
          drawer last-end action), but WHITE so it stays fully visible against
          any background (indigo preview pane, white page, muted sections).
          Pinned at the bottom of the screen directly below the floating
          "Settings" pill (bottom-24 right-4). position:fixed escapes to the
          viewport (no transformed ancestor on this wrapper). Desktop lg+
          untouched — the sidebar button is always visible there. ─── */}
      {mobileFab && (
        <div className="lg:hidden fixed bottom-10 right-4 z-[80]">
          <Button
            type="button"
            onClick={onAction}
            disabled={isProcessing || actionDisabled}
            className="h-12 rounded-xl bg-card pl-5 pr-4 text-sm font-bold text-foreground border border-border/80 shadow-sm hover:bg-card/95 hover:shadow-md disabled:opacity-60 active:scale-95 transition-all gap-2"
            aria-label={actionLabel}
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Processing…
              </>
            ) : (
              <>
                {actionLabel}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      )}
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
    <div className="group/card relative rounded-2xl bg-card dark:bg-slate-900 shadow-sm dark:shadow-[0_10px_40px_rgba(0,0,0,0.4)] transition-shadow hover:shadow-md overflow-hidden w-full max-w-[300px]">
      {/* Thumbnail area — A4 portrait aspect (1:1.414) */}
      <div className="aspect-[1/1.414] bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-4 relative">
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
            className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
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
