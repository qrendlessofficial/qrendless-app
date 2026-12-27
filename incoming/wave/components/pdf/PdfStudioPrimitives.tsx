import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutGrid,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  PDF_TOOLS_REGISTRY,
  type PdfToolDefinition,
} from '../../config/pdfToolsRegistry';
import { COLOR_LOCK } from '../../config/designTokens';
import { formatBytes } from '../../utils/pdfCore';
import { PdfAllToolsDrawer, PdfToolsSidebarRail } from './PdfAllToolsDrawer';

export interface StudioMetaItem {
  label: string;
  value: string;
}

/**
 * Standardized PDF Studio Toolbar Strip
 * Separates page navigation, undo/redo, zoom, and formatting actions
 * from the document identity header bar.
 */
export function PdfToolbar({
  left,
  center,
  right,
  className = '',
}: {
  left?: React.ReactNode;
  center?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 ${className}`}
    >
      <div className="flex flex-wrap items-center gap-1.5 min-w-0">{left}</div>
      {center && <div className="flex flex-wrap items-center gap-1.5 min-w-0">{center}</div>}
      {right && <div className="flex flex-wrap items-center gap-1.5 min-w-0">{right}</div>}
    </div>
  );
}

/**
 * Standardized PDF Page Navigation & Jump-to-Page Bar
 * Wires directly to each tool's existing page setter (visual wrapper only).
 */
export function PdfPageBar({
  page,
  totalPages,
  step = 1,
  labelOverride,
  onPageChange,
  actions,
}: {
  page: number;
  totalPages: number;
  step?: number;
  labelOverride?: string;
  onPageChange: (nextPage: number) => void;
  actions?: React.ReactNode;
}) {
  const [draft, setDraft] = useState(String(page));

  useEffect(() => {
    setDraft(String(page));
  }, [page]);

  const commit = () => {
    const parsed = parseInt(draft, 10);
    if (Number.isNaN(parsed)) {
      setDraft(String(page));
      return;
    }
    const clamped = Math.max(1, Math.min(Math.max(1, totalPages), parsed));
    setDraft(String(clamped));
    if (clamped !== page) onPageChange(clamped);
  };

  return (
    <PdfToolbar
      left={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, page - step))}
            disabled={page <= 1}
            aria-label="Previous page"
            className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-primary-500 hover:text-primary-600 disabled:opacity-35 transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
            <span className="hidden sm:inline text-slate-500 dark:text-slate-400">Page</span>
            <input
              type="text"
              inputMode="numeric"
              aria-label="Jump to page number"
              value={draft}
              onChange={(e) => setDraft(e.target.value.replace(/[^\d]/g, ''))}
              onBlur={commit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                }
              }}
              className="w-11 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-center text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-primary-500 tabular-nums"
            />
            <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {labelOverride ? `(${labelOverride}) ` : ''}of {totalPages}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, page + step))}
            disabled={page >= totalPages}
            aria-label="Next page"
            className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-primary-500 hover:text-primary-600 disabled:opacity-35 transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      }
      right={actions}
    />
  );
}

/**
 * Standardized Right-Side (or Mobile-Below-Stage) Tool Settings & Export Panel
 * Pure controls panel — opposite the Left All-49-Tools sidebar.
 */
export function PdfSettingsPanel({
  title = 'Tool settings',
  documentTitle,
  onOpenAllTools,
  fullscreen = false,
  children,
}: {
  title?: string;
  documentTitle?: string;
  onOpenAllTools?: () => void;
  fullscreen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <aside
      data-lenis-prevent="true"
      className={`w-full lg:w-[310px] xl:w-[344px] shrink-0 order-2 lg:order-last border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col min-h-0 ${
        fullscreen ? 'lg:h-full overflow-hidden' : 'lg:max-h-[780px]'
      }`}
    >
      <div className="px-4 sm:px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-950/60 shrink-0">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
          <SlidersHorizontal className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
          {title}
        </span>
        {onOpenAllTools && (
          <button
            type="button"
            onClick={onOpenAllTools}
            className="lg:hidden text-[11px] font-bold text-primary-600 dark:text-primary-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            All {PDF_TOOLS_REGISTRY.length} tools
          </button>
        )}
      </div>

      <div
        data-lenis-prevent="true"
        className={`p-4 sm:p-5 space-y-4 flex-1 min-h-0 ${
          fullscreen ? 'lg:overflow-y-auto overscroll-contain' : 'lg:overflow-y-auto overscroll-contain'
        }`}
      >
        {documentTitle && (
          <div className="pb-3.5 border-b border-slate-100 dark:border-slate-800">
            <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 mb-0.5">
              Document title
            </p>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
              {documentTitle}
            </p>
          </div>
        )}

        <div className="space-y-4">{children}</div>
      </div>
    </aside>
  );
}

/**
 * Unified Full-Screen, Zero-Page-Scroll 3-Column PDF Studio Shell
 * ---------------------------------------------------------------------------
 * Anatomy:
 *   Top Identity & Export Bar (File meta · Left Tools toggle · Full Screen · Change · Close · Primary CTA)
 *   Optional Dedicated Toolbar Strip (page jump, undo/redo, zoom)
 *   3 Independent Scrollable Panes:
 *     LEFT   -> Persistent All 49 PDF Tools List (searchable, grouped, collapsible on desktop, drawer on mobile)
 *     CENTER -> Optional Page Thumbnails + Recessed High-Contrast PDF Preview Stage
 *     RIGHT  -> Complete Tool Settings Inspector Panel (stacks below preview on mobile)
 *
 * By default (`autoFullscreen = true`), uploading any PDF/image immediately opens
 * in Full Screen (`fixed inset-0 z-[100] h-dvh w-screen overflow-hidden`) with
 * zero outer page scrolling. Non-upload creators (`blank-pdf`, `text-to-pdf`,
 * `html-to-pdf`, and `compare` before both files are chosen) pass `false` so
 * their landing page stays visible until the user expands or loads both files.
 */
export interface PdfToolShellProps {
  tool: PdfToolDefinition;
  fileName: string;
  pageCount?: number;
  fileSizeBytes?: number;
  documentTitle?: string;
  extraMeta?: StudioMetaItem[];
  onReplaceFile?: () => void;
  onClose?: () => void;
  primaryAction?: React.ReactNode;
  toolbar?: React.ReactNode;
  thumbnailSidebar?: React.ReactNode;
  sidebarControls: React.ReactNode;
  settingsTitle?: string;
  statusBanner?: React.ReactNode;
  stageBgClassName?: string;
  flushStage?: boolean;
  autoFullscreen?: boolean;
  children: React.ReactNode;
}

export function PdfToolShell({
  tool,
  fileName,
  pageCount,
  fileSizeBytes,
  documentTitle,
  extraMeta,
  onReplaceFile,
  onClose,
  primaryAction,
  toolbar,
  thumbnailSidebar,
  sidebarControls,
  settingsTitle,
  statusBanner,
  stageBgClassName,
  flushStage = false,
  autoFullscreen = true,
  children,
}: PdfToolShellProps) {
  const [toolsRailOpen, setToolsRailOpen] = useState(true);
  const [thumbsOpen, setThumbsOpen] = useState(true);
  const [fullscreen, setFullscreen] = useState(autoFullscreen);
  const [allToolsOpen, setAllToolsOpen] = useState(false);

  // Sync automatically when compare/upload transitions false -> true
  useEffect(() => {
    if (autoFullscreen) {
      setFullscreen(true);
    }
  }, [autoFullscreen]);

  // Lock outer document & body scrolling completely while in Full Screen mode
  useEffect(() => {
    if (!fullscreen) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !allToolsOpen) {
        setFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [fullscreen, allToolsOpen]);

  const metaParts: string[] = [];
  if (typeof pageCount === 'number') {
    metaParts.push(`${pageCount} ${pageCount === 1 ? 'page' : 'pages'}`);
  }
  if (typeof fileSizeBytes === 'number') {
    metaParts.push(formatBytes(fileSizeBytes));
  }
  extraMeta?.forEach((m) => metaParts.push(`${m.label}: ${m.value}`));

  return (
    <>
      <div
        data-lenis-prevent={fullscreen ? 'true' : undefined}
        className={
          fullscreen
            ? 'fixed inset-0 z-[100] h-dvh w-screen flex flex-col bg-slate-100 dark:bg-slate-950 overflow-hidden'
            : 'rounded-2xl sm:rounded-3xl border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-sm flex flex-col'
        }
      >
        {/* Top Studio Identity & Primary Export Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 shrink-0">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setToolsRailOpen((v) => !v)}
              aria-label={toolsRailOpen ? 'Hide all tools sidebar' : 'Show all tools sidebar'}
              title={toolsRailOpen ? 'Hide all tools sidebar' : 'Show all tools sidebar'}
              className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-primary-500 hover:text-primary-600 transition-colors shrink-0 cursor-pointer"
            >
              {toolsRailOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>
            <div className={`w-9 h-9 rounded-xl ${COLOR_LOCK.hubAccents.pdf} text-white flex items-center justify-center shrink-0`}>
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {fileName}
              </p>
              {metaParts.length > 0 && (
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums truncate">
                  {tool.label} · {metaParts.join(' · ')}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0 flex-wrap sm:flex-nowrap">
            {/* Mobile/tablet All 49 Tools drawer trigger */}
            <button
              type="button"
              onClick={() => setAllToolsOpen(true)}
              aria-label={`Open all ${PDF_TOOLS_REGISTRY.length} PDF tools`}
              className="lg:hidden inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-primary-500 hover:text-primary-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Tools</span>
            </button>

            {thumbnailSidebar && (
              <button
                type="button"
                onClick={() => setThumbsOpen((v) => !v)}
                aria-label={thumbsOpen ? 'Hide thumbnails' : 'Show thumbnails'}
                className="hidden xl:inline-flex items-center justify-center min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-primary-500 hover:text-primary-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {thumbsOpen ? 'Hide Pages' : 'Show Pages'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setFullscreen((v) => !v)}
              aria-label={fullscreen ? 'Exit full screen' : 'Expand to full screen'}
              title={fullscreen ? 'Exit full screen (Esc)' : 'Full screen workspace'}
              className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-primary-500 hover:text-primary-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden xl:inline">{fullscreen ? 'Exit Full Screen' : 'Full Screen'}</span>
            </button>

            {onReplaceFile && (
              <button
                type="button"
                onClick={onReplaceFile}
                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-primary-500 hover:text-primary-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Change File</span>
              </button>
            )}

            {onClose && (
              <button
                type="button"
                onClick={() => {
                  setFullscreen(false);
                  onClose();
                }}
                aria-label="Close document"
                title="Close document"
                className="inline-flex items-center justify-center min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-rose-600 hover:border-rose-400 transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {primaryAction}
          </div>
        </div>

        {/* Optional Dedicated Action / Formatting Sub-Toolbar */}
        {toolbar && <div className="shrink-0">{toolbar}</div>}

        {/* 3-Column Independent Scroll Workspace Body */}
        <div
          className={`flex flex-col lg:flex-row min-h-0 flex-1 ${
            fullscreen ? 'overflow-y-auto lg:overflow-hidden' : 'min-h-[520px] lg:max-h-[780px]'
          }`}
        >
          {/* LEFT SIDE: Persistent All 49 PDF Tools List (Desktop) */}
          {toolsRailOpen && (
            <PdfToolsSidebarRail
              currentMode={tool.mode}
              fullscreen={fullscreen}
              onNavigate={() => {
                // Ensure scroll lock releases immediately when jumping to another tool
                document.documentElement.style.overflow = '';
                document.body.style.overflow = '';
              }}
            />
          )}

          {/* Optional Collapsible Page Thumbnail Strip (Desktop) */}
          {thumbnailSidebar && thumbsOpen && (
            <aside
              data-lenis-prevent="true"
              className={`hidden xl:block w-32 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2 min-h-0 overflow-y-auto overscroll-contain ${
                fullscreen ? 'h-full' : 'max-h-[780px]'
              }`}
            >
              {thumbnailSidebar}
            </aside>
          )}

          {/* CENTER: Recessed High-Contrast PDF Preview Stage */}
          <section
            data-lenis-prevent="true"
            className={`flex-1 min-w-0 min-h-0 order-1 lg:order-2 flex flex-col lg:overflow-y-auto overscroll-contain ${
              fullscreen ? 'lg:h-full' : 'lg:max-h-[780px]'
            } ${stageBgClassName || 'bg-slate-200/80 dark:bg-slate-950'}`}
          >
            {statusBanner && (
              <div className="px-4 sm:px-6 pt-3 empty:hidden shrink-0">{statusBanner}</div>
            )}
            <div className={flushStage ? 'flex-1 flex flex-col min-h-0' : 'flex-1 p-4 sm:p-6'}>
              {children}
            </div>
          </section>

          {/* RIGHT / OPPOSITE SIDE: Complete Tool Settings Panel */}
          <PdfSettingsPanel
            title={settingsTitle}
            documentTitle={documentTitle}
            onOpenAllTools={() => setAllToolsOpen(true)}
            fullscreen={fullscreen}
          >
            {sidebarControls}
          </PdfSettingsPanel>
        </div>
      </div>

      <PdfAllToolsDrawer
        open={allToolsOpen}
        onClose={() => setAllToolsOpen(false)}
        currentMode={tool.mode}
      />
    </>
  );
}
