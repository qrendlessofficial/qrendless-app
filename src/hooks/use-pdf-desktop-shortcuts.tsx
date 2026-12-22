'use client';

/**
 * usePdfDesktopShortcuts — shared enterprise desktop shortcut & mouse engine
 * for every PDF tool (Phase 2 of the desktop-experience upgrade).
 *
 * Design rules (see desktop UX audit 2026-12):
 * 1. OPT-IN PER TOOL — a tool passes ONLY the handlers it genuinely supports.
 *    Missing handlers are cleanly omitted: no dead listeners, no broken
 *    buttons, no errors. The `?` shortcut modal is generated from the active
 *    handlers, so it can never list a shortcut the tool does not have.
 * 2. NEVER HIJACK TYPING — every single-key shortcut (Space, R, Delete,
 *    Backspace, arrows, ?, Home, End, PageUp/Down) yields whenever
 *    document.activeElement is an <input>, <textarea>, <select> or
 *    contenteditable="true" element. Ctrl/Cmd combos stay live while typing
 *    (standard desktop-app behaviour) EXCEPT Ctrl/Cmd+A, which must keep the
 *    native text-selection behaviour inside text surfaces.
 * 3. ZERO-HARM — the wheel listener only calls preventDefault for the exact
 *    gestures the tool registered (Ctrl/Cmd+Wheel zoom, Shift+Wheel pan), so
 *    normal scrolling and pinch behaviour are untouched. Nothing here touches
 *    SEO metadata, routes or CSP.
 *
 * Usage in a tool client:
 *   const shortcuts = usePdfDesktopShortcuts({
 *     toolName: 'PDF Editor',
 *     handlers: { onSave: handleSave, onUndo: undo, ... },
 *   });
 *   // then render: {shortcuts.modal} and pass {shortcuts.button} into the
 *   // workspace header (hidden on mobile — md:inline-flex only).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/* ─── Public types ──────────────────────────────────────────────────────────── */

export interface PdfShortcutHandlers {
  /** Ctrl/Cmd+O — open the file picker / add-file dialog. */
  onOpen?: () => void;
  /** Ctrl/Cmd+S and Ctrl/Cmd+Enter — primary Save / Export / Merge / Compress CTA. */
  onSave?: () => void;
  /** Ctrl/Cmd+P — clean print. */
  onPrint?: () => void;
  /** Ctrl/Cmd+Z — undo the last action. */
  onUndo?: () => void;
  /** Ctrl/Cmd+Y and Ctrl/Cmd+Shift+Z — redo. */
  onRedo?: () => void;
  /** Ctrl/Cmd+= and Ctrl/Cmd++ — zoom in on the PDF stage. */
  onZoomIn?: () => void;
  /** Ctrl/Cmd+- — zoom out. */
  onZoomOut?: () => void;
  /** Ctrl/Cmd+0 — reset zoom (fit page / 100%). */
  onZoomReset?: () => void;
  /** Ctrl/Cmd+1 — fit width. */
  onZoomFitWidth?: () => void;
  /** Ctrl/Cmd+Mouse Wheel — zoom the PDF stage (deltaY > 0 = out). */
  onWheelZoom?: (deltaY: number) => void;
  /** Shift+Mouse Wheel — horizontal pan while zoomed (deltaY > 0 = left). */
  onWheelHorizontalPan?: (deltaY: number) => void;
  /** PageDown / Alt+ArrowDown — next page. */
  onNextPage?: () => void;
  /** PageUp / Alt+ArrowUp — previous page. */
  onPrevPage?: () => void;
  /** Home — jump to first page. */
  onFirstPage?: () => void;
  /** End — jump to last page. */
  onLastPage?: () => void;
  /** Ctrl/Cmd+G — focus the "page #" jump input. */
  onFocusPageInput?: () => void;
  /** R — rotate 90° clockwise (current/selected page or all pages). */
  onRotateCW?: () => void;
  /** Shift+R — rotate 90° counter-clockwise. */
  onRotateCCW?: () => void;
  /** Arrow keys — micro-nudge the selected object. Return true when consumed. */
  onNudge?: (dx: number, dy: number, coarse: boolean) => boolean;
  /** Ctrl/Cmd+D — duplicate the selected object/page. */
  onDuplicate?: () => void;
  /**
   * Delete / Backspace — delete the selected object or page card.
   * Return true when something was actually deleted (the listener only then
   * prevents the default, so Backspace never eats input or navigates).
   */
  onDelete?: () => boolean;
  /** Ctrl/Cmd+A — select all (pages/objects). Return true when consumed. */
  onSelectAll?: () => boolean;
  /** Escape — deselect / cancel drag / close menus. */
  onEscape?: () => void;
  /** Space hold — activate hand/pan cursor while held, restore on release. */
  onSpaceHoldChange?: (active: boolean) => void;
}

export type PdfShortcutGroup = 'File' | 'History' | 'View' | 'Pages' | 'Edit' | 'Rotate' | 'Selection';

export interface PdfShortcutDoc {
  /** Display form, e.g. "Ctrl+S". Rendered inside <kbd>. */
  keys: string;
  /** Human label, e.g. "Save / export PDF". */
  label: string;
  group: PdfShortcutGroup;
}

export interface UsePdfDesktopShortcutsOptions {
  /** Tool display name shown in the modal title, e.g. "PDF Editor". */
  toolName: string;
  /** Handlers the tool genuinely supports — anything omitted is skipped. */
  handlers: PdfShortcutHandlers;
  /**
   * Tool-specific shortcuts that already exist in the tool's own code
   * (e.g. the pdf-edit ribbon combos). Shown in the modal but never
   * registered by this hook — prevents double handling.
   */
  extraShortcuts?: PdfShortcutDoc[];
  /**
   * Disable the whole engine (e.g. while a destructive modal is open).
   * The modal stays toggleable.
   */
  disabled?: boolean;
}

export interface UsePdfDesktopShortcutsResult {
  /** Render this node near the tool root — the ? shortcut modal. */
  modal: React.ReactNode;
  /**
   * Compact header button (hidden below md) that opens the modal — pass it
   * into PdfToolWorkspace `headerExtras` or render it in the tool header.
   */
  button: React.ReactNode;
  /** Imperative open, for tools with their own help affordances. */
  openModal: () => void;
}

/* ─── Typing-surface guard ─────────────────────────────────────────────────── */

function isTypingTarget(el: Element | null): boolean {
  if (!el) return false;
  if (el instanceof HTMLElement && el.isContentEditable) return true;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function hasModifier(e: KeyboardEvent): boolean {
  return e.ctrlKey || e.metaKey || e.altKey;
}

/* ─── Hook ──────────────────────────────────────────────────────────────────── */

export function usePdfDesktopShortcuts(options: UsePdfDesktopShortcutsOptions): UsePdfDesktopShortcutsResult {
  const { toolName, extraShortcuts } = options;
  // Keep handlers in a ref so re-renders never re-bind listeners (cheap +
  // avoids the classic stale-closure/stale-listener bug pair). Synced in an
  // effect — refs must never be written during render.
  const handlersRef = useRef(options.handlers);
  const disabledRef = useRef(options.disabled);
  useEffect(() => {
    handlersRef.current = options.handlers;
    disabledRef.current = options.disabled;
  });

  const [modalOpen, setModalOpen] = useState(false);
  const modalOpenRef = useRef(false);
  useEffect(() => {
    modalOpenRef.current = modalOpen;
  }, [modalOpen]);
  const spaceHoldRef = useRef(false);

  const openModal = useCallback(() => setModalOpen(true), []);
  const closeModal = useCallback(() => setModalOpen(false), []);
  const toggleModal = useCallback(() => setModalOpen((v) => !v), []);

  /* ── Keydown engine ────────────────────────────────────────────────────── */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // The shortcuts modal itself is always toggleable, even when the tool
      // disables the engine (destructive dialog open, etc.).
      if (!modalOpenRef.current) {
        if (hasModifier(e) && (e.ctrlKey || e.metaKey) && e.key === '/') {
          e.preventDefault();
          toggleModal();
          return;
        }
        if (e.key === '?' && !hasModifier(e) && !isTypingTarget(document.activeElement)) {
          e.preventDefault();
          toggleModal();
          return;
        }
      } else {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeModal();
          return;
        }
        return; // while the modal is open, swallow nothing else
      }

      if (disabledRef.current) return;
      if (e.isComposing || e.defaultPrevented) return;
      const h = handlersRef.current;
      const typing = isTypingTarget(document.activeElement);
      const mod = e.ctrlKey || e.metaKey;
      const shift = e.shiftKey;

      /* Ctrl/Cmd combos — live even while typing (desktop standard). */
      if (mod) {
        const lower = e.key.toLowerCase();
        // Ctrl/Cmd+A must keep native text selection inside text surfaces.
        if (lower === 'a' && !typing && h.onSelectAll) {
          if (h.onSelectAll()) {
            e.preventDefault();
            return;
          }
          return; // handler exists but declined — do not hijack
        }
        if (lower === 's') {
          e.preventDefault();
          h.onSave?.();
          return;
        }
        if (lower === 'o' && h.onOpen) {
          e.preventDefault();
          h.onOpen();
          return;
        }
        if (lower === 'p' && h.onPrint) {
          e.preventDefault();
          h.onPrint();
          return;
        }
        if (lower === 'z' && h.onUndo && !e.altKey) {
          e.preventDefault();
          if (shift && h.onRedo) h.onRedo();
          else h.onUndo();
          return;
        }
        if (lower === 'y' && h.onRedo) {
          e.preventDefault();
          h.onRedo();
          return;
        }
        if (lower === 'd' && h.onDuplicate) {
          e.preventDefault();
          h.onDuplicate();
          return;
        }
        if (lower === 'g' && h.onFocusPageInput) {
          e.preventDefault();
          h.onFocusPageInput();
          return;
        }
        if ((e.key === '=' || e.key === '+') && h.onZoomIn) {
          e.preventDefault();
          h.onZoomIn();
          return;
        }
        if (e.key === '-' && h.onZoomOut) {
          e.preventDefault();
          h.onZoomOut();
          return;
        }
        if (e.key === '0' && h.onZoomReset) {
          e.preventDefault();
          h.onZoomReset();
          return;
        }
        if (e.key === '1' && h.onZoomFitWidth) {
          e.preventDefault();
          h.onZoomFitWidth();
          return;
        }
        if (e.key === 'Enter' && h.onSave) {
          // Ctrl/Cmd+Enter = Save (second binding of the primary CTA).
          e.preventDefault();
          h.onSave();
          return;
        }
        return; // other combos are not ours — leave untouched
      }

      /* Single-key shortcuts — must yield to text surfaces. */
      if (typing) return;

      switch (e.key) {
        case 'PageDown':
          if (h.onNextPage) {
            e.preventDefault();
            h.onNextPage();
          }
          return;
        case 'PageUp':
          if (h.onPrevPage) {
            e.preventDefault();
            h.onPrevPage();
          }
          return;
        case 'ArrowDown':
          if (e.altKey && h.onNextPage) {
            e.preventDefault();
            h.onNextPage();
            return;
          }
          if (h.onNudge?.(0, 1, shift)) e.preventDefault();
          return;
        case 'ArrowUp':
          if (e.altKey && h.onPrevPage) {
            e.preventDefault();
            h.onPrevPage();
            return;
          }
          if (h.onNudge?.(0, -1, shift)) e.preventDefault();
          return;
        case 'ArrowLeft':
          if (h.onNudge?.(-1, 0, shift)) e.preventDefault();
          return;
        case 'ArrowRight':
          if (h.onNudge?.(1, 0, shift)) e.preventDefault();
          return;
        case 'Home':
          if (h.onFirstPage) {
            e.preventDefault();
            h.onFirstPage();
          }
          return;
        case 'End':
          if (h.onLastPage) {
            e.preventDefault();
            h.onLastPage();
          }
          return;
        case 'Delete':
        case 'Backspace': {
          // Strictly guarded: fires only when the tool reports that a
          // selection actually existed and was deleted.
          if (h.onDelete?.()) e.preventDefault();
          return;
        }
        case 'Escape':
          h.onEscape?.();
          return;
        case ' ': {
          // Space-hold pan — only on the initial press, never on repeat.
          if (h.onSpaceHoldChange && !e.repeat && !spaceHoldRef.current) {
            spaceHoldRef.current = true;
            e.preventDefault(); // keep the page from scrolling while panning
            h.onSpaceHoldChange(true);
          }
          return;
        }
        default:
          break;
      }

      if (e.key === 'r' && h.onRotateCW) {
        e.preventDefault();
        h.onRotateCW();
        return;
      }
      if (e.key === 'R' && h.onRotateCCW) {
        e.preventDefault();
        h.onRotateCCW();
        return;
      }
      // Shift+R with CapsLock edge cases — treat capital R with shift as CCW.
      if (shift && e.code === 'KeyR' && h.onRotateCCW) {
        e.preventDefault();
        h.onRotateCCW();
        return;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ' && spaceHoldRef.current) {
        spaceHoldRef.current = false;
        handlersRef.current.onSpaceHoldChange?.(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [closeModal, toggleModal]);

  /* ── Wheel engine (Ctrl/Cmd+Wheel zoom, Shift+Wheel h-pan) ─────────────── */
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (disabledRef.current || e.defaultPrevented) return;
      if (isTypingTarget(document.activeElement)) return;
      const h = handlersRef.current;
      if ((e.ctrlKey || e.metaKey) && h.onWheelZoom) {
        e.preventDefault(); // zoom the PDF stage — never the browser chrome
        h.onWheelZoom(e.deltaY);
        return;
      }
      if (e.shiftKey && !e.ctrlKey && !e.metaKey && h.onWheelHorizontalPan) {
        // Horizontal pan when zoomed — keep vertical page scrolling intact
        // when the surface cannot pan further is the tool's concern.
        e.preventDefault();
        h.onWheelHorizontalPan(e.deltaY);
      }
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, []);

  /* ── Modal doc, generated ONLY from the active handlers ────────────────── */
  // Computed from options.handlers directly (never from the ref — refs must
  // not be read during render). ~20 array pushes, no memoization needed.
  const shortcutDoc = useMemo<PdfShortcutDoc[]>(() => {
    const h = options.handlers;
    const doc: PdfShortcutDoc[] = [];
    const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);
    const mod = isMac ? '⌘' : 'Ctrl+';
    if (h.onOpen) doc.push({ keys: mod + 'O', label: 'Open / add a file', group: 'File' });
    if (h.onSave) doc.push({ keys: mod + 'S / ⏎', label: 'Save / export PDF', group: 'File' });
    if (h.onPrint) doc.push({ keys: mod + 'P', label: 'Print', group: 'File' });
    if (h.onUndo) doc.push({ keys: mod + 'Z', label: 'Undo', group: 'History' });
    if (h.onRedo) doc.push({ keys: mod + 'Y', label: 'Redo', group: 'History' });
    if (h.onZoomIn) doc.push({ keys: mod + '=', label: 'Zoom in', group: 'View' });
    if (h.onZoomOut) doc.push({ keys: mod + '-', label: 'Zoom out', group: 'View' });
    if (h.onZoomReset) doc.push({ keys: mod + '0', label: 'Reset zoom (fit page)', group: 'View' });
    if (h.onZoomFitWidth) doc.push({ keys: mod + '1', label: 'Fit width', group: 'View' });
    if (h.onWheelZoom) doc.push({ keys: mod + 'Wheel', label: 'Zoom the PDF stage', group: 'View' });
    if (h.onWheelHorizontalPan) doc.push({ keys: 'Shift+Wheel', label: 'Pan sideways when zoomed', group: 'View' });
    if (h.onSpaceHoldChange) doc.push({ keys: 'Space (hold)', label: 'Hand / pan tool', group: 'View' });
    if (h.onPrevPage) doc.push({ keys: 'PageUp', label: 'Previous page', group: 'Pages' });
    if (h.onNextPage) doc.push({ keys: 'PageDown', label: 'Next page', group: 'Pages' });
    if (h.onFirstPage) doc.push({ keys: 'Home', label: 'First page', group: 'Pages' });
    if (h.onLastPage) doc.push({ keys: 'End', label: 'Last page', group: 'Pages' });
    if (h.onFocusPageInput) doc.push({ keys: mod + 'G', label: 'Jump to page', group: 'Pages' });
    if (h.onRotateCW) doc.push({ keys: 'R', label: 'Rotate 90° clockwise', group: 'Rotate' });
    if (h.onRotateCCW) doc.push({ keys: 'Shift+R', label: 'Rotate 90° counter-clockwise', group: 'Rotate' });
    if (h.onNudge) doc.push({ keys: 'Arrows', label: 'Nudge selection 1 px', group: 'Edit' });
    if (h.onNudge) doc.push({ keys: 'Shift+Arrows', label: 'Nudge selection 10 px', group: 'Edit' });
    if (h.onDuplicate) doc.push({ keys: mod + 'D', label: 'Duplicate selection', group: 'Edit' });
    if (h.onDelete) doc.push({ keys: 'Del', label: 'Delete selection', group: 'Edit' });
    if (h.onSelectAll) doc.push({ keys: mod + 'A', label: 'Select all', group: 'Selection' });
    if (h.onEscape) doc.push({ keys: 'Esc', label: 'Deselect / close', group: 'Edit' });
    if (extraShortcuts) doc.push(...extraShortcuts);
    return doc;
  }, [options.handlers, extraShortcuts]);

  /* ── Modal + button nodes ──────────────────────────────────────────────── */
  const modal = useMemo(
    () => (
      <PdfShortcutsModalSurface
        open={modalOpen}
        onClose={closeModal}
        toolName={toolName}
        shortcuts={shortcutDoc}
      />
    ),
    [modalOpen, closeModal, toolName, shortcutDoc]
  );

  const button = useMemo(
    () => (
      <button
        type="button"
        onClick={openModal}
        title="Keyboard shortcuts (?)"
        aria-label="Keyboard shortcuts"
        className="hidden md:inline-flex h-7 items-center gap-1 rounded-md border border-border bg-background px-2 text-[11px] font-semibold text-muted-foreground hover:border-primary/60 hover:text-primary transition-colors"
      >
        <span aria-hidden="true">?</span>
        <span className="hidden lg:inline">Shortcuts</span>
        <kbd className="hidden xl:inline rounded border border-border bg-muted px-1 text-[9px] font-sans">?</kbd>
      </button>
    ),
    [openModal]
  );

  return { modal, button, openModal };
}

/* ─── Inline modal surface (kept here so tools render exactly one node) ────── */

function PdfShortcutsModalSurface({
  open,
  onClose,
  toolName,
  shortcuts,
}: {
  open: boolean;
  onClose: () => void;
  toolName: string;
  shortcuts: PdfShortcutDoc[];
}) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    const t = setTimeout(() => closeBtnRef.current?.focus(), 30);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      clearTimeout(t);
    };
  }, [open, onClose]);

  if (!open || shortcuts.length === 0) return null;

  const groups: { name: PdfShortcutGroup; items: PdfShortcutDoc[] }[] = [];
  const order: PdfShortcutGroup[] = ['File', 'History', 'View', 'Pages', 'Edit', 'Rotate', 'Selection'];
  for (const g of order) {
    const items = shortcuts.filter((s) => s.group === g);
    if (items.length > 0) groups.push({ name: g, items });
  }
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);
  const pretty = (keys: string) => (isMac ? keys.replace(/Ctrl\+/g, '⌘') : keys);

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${toolName} keyboard shortcuts`}
        className="w-full max-w-md overflow-hidden rounded-xl border border-border bg-background shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-foreground">{toolName} — Keyboard shortcuts</p>
            <p className="text-[11px] text-muted-foreground">Only shortcuts this tool supports are listed.</p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-4 py-3">
          {groups.map((g) => (
            <div key={g.name} className="mb-3 last:mb-1">
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{g.name}</p>
              <ul className="space-y-1">
                {g.items.map((s) => (
                  <li key={s.keys + s.label} className="flex items-center justify-between gap-3 text-[12px]">
                    <span className="min-w-0 text-foreground/90">{s.label}</span>
                    <kbd className="shrink-0 whitespace-nowrap rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-foreground">
                      {pretty(s.keys)}
                    </kbd>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-border bg-muted/40 px-4 py-2 text-center text-[10px] text-muted-foreground">
          Shortcuts never fire while typing in inputs or text boxes. Press <kbd className="rounded border border-border bg-background px-1">Esc</kbd> to close.
        </div>
      </div>
    </div>
  );
}
