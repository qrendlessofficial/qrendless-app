'use client';

/**
 * PdfToolNavRail — modern collapsible AI-style sidebar for ALL PDF tools.
 *
 * Features:
 *   • Floating toggle tab on the left edge (always visible)
 *   • Click tab to open / close the sidebar
 *   • Desktop: inline collapsible rail (pushes workspace when open)
 *   • Mobile (<md): overlay drawer with backdrop — drawer starts BELOW the
 *     57px sticky top header (never covers/dims it), matching desktop where
 *     the header always stays on top
 *   • Full safety: Escape to close, click backdrop to close, body scroll lock
 *     on mobile, ARIA attributes, focus management, localStorage persistence
 *   • Next.js <Link> for instant client-side navigation (no full page reload)
 *   • Sets dashboard mode flag on link click (new tool shows sidebar + upload area)
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { PanelLeftClose, PanelLeftOpen, X } from '@/components/shared/sprite-icons';
import { useScrollLockOn } from '@/lib/scroll';
import { setPdfDashboard } from '@/lib/pdf-dashboard';
import {
  Minimize2, Combine, Scissors, Image as ImageIcon, FileText, RotateCw,
  Code2, Crop, Trash2, ArrowUpDown, Stamp, Hash, Lock, Unlock, Info,
  Grid3x3, EyeOff, GitCompare, Type, BookOpen,
  Columns2, ClipboardList, Contrast, AlignCenter, Images, FileType,
  FileStack, ListOrdered, Link2, FileArchive, Bookmark, Brush, PenTool,
  ScanLine, ImagePlus, Square, Droplets, Eraser, FlipHorizontal,
  Pencil,
} from '@/components/shared/sprite-icons';

const ALL_TOOLS = [
  { href: '/pdf-viewer/', label: 'Viewer', icon: BookOpen },
  { href: '/pdf-reader/', label: 'Reader', icon: BookOpen },
  { href: '/pdf-edit/', label: 'Edit', icon: Pencil },
  { href: '/pdf-flipper/', label: 'Flip', icon: FlipHorizontal },
  { href: '/pdf-compressor/', label: 'Compress', icon: Minimize2 },
  { href: '/pdf-merger/', label: 'Merger', icon: Combine },
  { href: '/pdf-splitter/', label: 'Splitter', icon: Scissors },
  { href: '/pdf-to-jpg/', label: 'PDF→JPG', icon: ImageIcon },
  { href: '/jpg-to-pdf/', label: 'JPG→PDF', icon: FileText },
  { href: '/image-to-pdf/', label: 'IMG→PDF', icon: ImageIcon },
  { href: '/pdf-rotator/', label: 'Rotate', icon: RotateCw },
  { href: '/pdf-to-html/', label: 'PDF→HTML', icon: Code2 },
  { href: '/html-to-pdf/', label: 'HTML→PDF', icon: Code2 },
  { href: '/pdf-crop/', label: 'Crop', icon: Crop },
  { href: '/pdf-page-remover/', label: 'Remove', icon: Trash2 },
  { href: '/pdf-page-reorder/', label: 'Reorder', icon: ArrowUpDown },
  { href: '/pdf-watermark/', label: 'Watermark', icon: Stamp },
  { href: '/pdf-page-numbers/', label: 'Numbers', icon: Hash },
  { href: '/pdf-protect/', label: 'Protect', icon: Lock },
  { href: '/pdf-unlock/', label: 'Unlock', icon: Unlock },
  { href: '/pdf-metadata/', label: 'Metadata', icon: Info },
  { href: '/pdf-organizer/', label: 'Organize', icon: Grid3x3 },
  { href: '/pdf-redact/', label: 'Redact', icon: EyeOff },
  { href: '/pdf-compare/', label: 'Compare', icon: GitCompare },
  { href: '/pdf-to-markdown/', label: 'Markdown', icon: FileText },
  { href: '/pdf-extract-pages/', label: 'Extract', icon: Scissors },
  { href: '/pdf-add-text/', label: 'Add Text', icon: Type },
  { href: '/pdf-add-image/', label: 'Add Image', icon: ImagePlus },
  { href: '/pdf-booklet/', label: 'Booklet', icon: Columns2 },
  { href: '/pdf-form-filler/', label: 'Form Fill', icon: ClipboardList },
  { href: '/pdf-form-maker/', label: 'Form Maker', icon: Square },
  { href: '/pdf-grayscale/', label: 'Grayscale', icon: Contrast },
  { href: '/pdf-header-footer/', label: 'Head-Foot', icon: AlignCenter },
  { href: '/pdf-image-extract/', label: 'Get Images', icon: Images },
  { href: '/pdf-annotate/', label: 'Annotate', icon: Brush },
  { href: '/pdf-sign/', label: 'Sign', icon: PenTool },
  { href: '/pdf-ocr/', label: 'OCR', icon: ScanLine },
  { href: '/text-to-pdf/', label: 'Text→PDF', icon: FileType },
  { href: '/blank-pdf/', label: 'Blank PDF', icon: FileStack },
  { href: '/pdf-word-count/', label: 'Words', icon: ListOrdered },
  { href: '/pdf-links/', label: 'Links', icon: Link2 },
  { href: '/pdf-attachments/', label: 'Attach', icon: FileArchive },
  { href: '/pdf-bookmarks/', label: 'Bookmarks', icon: Bookmark },
  { href: '/pdf-to-word/', label: 'Word', icon: FileType },
  { href: '/pdf-to-text/', label: 'Text', icon: FileText },
  { href: '/pdf-bates-numbering/', label: 'Bates', icon: Hash },
  { href: '/pdf-background/', label: 'Background', icon: Droplets },
  { href: '/pdf-sanitize/', label: 'Sanitize', icon: Eraser },
];

const STORAGE_KEY = 'pdf-nav-rail-open';

export default function PdfToolNavRail({ activeHref }: { activeHref: string }) {
  const [isOpen, setIsOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Detect mobile vs desktop
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => {
      const mobile = mq.matches;
      setIsMobile(mobile);
      if (mobile) setIsOpen(false);
      else {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved !== null) setIsOpen(saved === 'true');
      }
    };
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Persist open state (desktop only)
  useEffect(() => {
    if (!isMobile) localStorage.setItem(STORAGE_KEY, String(isOpen));
  }, [isOpen, isMobile]);

  // Escape key to close
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen]);

  // Body scroll lock on mobile
  useScrollLockOn(isOpen && isMobile);

  const toggle = useCallback(() => {
    setIsOpen((o) => {
      const next = !o;
      if (!next) setPdfDashboard(false);
      return next;
    });
  }, []);
  const close = useCallback(() => {
    setIsOpen(false);
    setPdfDashboard(false);
  }, []);

  return (
    <>
      {/* Floating toggle tab */}
      <button
        ref={toggleRef}
        type="button"
        onClick={toggle}
        aria-label={isOpen ? 'Close PDF tools sidebar' : 'Open PDF tools sidebar'}
        aria-expanded={isOpen}
        aria-controls="pdf-tool-nav-rail"
        className={[
          'fixed top-1/2 -translate-y-1/2 z-[60] flex flex-col items-center justify-center gap-0.5',
          'w-7 h-16 bg-indigo-950 dark:bg-indigo-950 text-white rounded-r-xl shadow-lg',
          'hover:bg-indigo-900 active:scale-95 transition-all duration-300 no-underline',
          isOpen ? 'left-16 sm:left-20' : 'left-0',
        ].join(' ')}
        style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }}
      >
        {isOpen ? (
          <PanelLeftClose className="h-4 w-4" strokeWidth={2.5} />
        ) : (
          <PanelLeftOpen className="h-4 w-4" strokeWidth={2.5} />
        )}
        <span className="text-[7px] font-bold uppercase tracking-wider leading-none">
          {isOpen ? 'Close' : 'Tools'}
        </span>
      </button>

      {/* Backdrop (mobile only) */}
      {isOpen && isMobile && (
        <div
          className="fixed left-0 right-0 bottom-0 top-[57px] bg-black/50 z-40 backdrop-blur-sm animate-in fade-in-0 duration-200"
          onClick={close}
          aria-hidden="true"
        />
      )}

      {/* Nav rail / drawer */}
      <nav
        ref={navRef}
        id="pdf-tool-nav-rail"
        aria-label="PDF tools navigation"
        className={[
          'bg-indigo-950 dark:bg-indigo-950 flex flex-col items-center py-2 overflow-y-auto overflow-x-hidden shrink-0',
          'transition-all duration-300 ease-in-out',
          isMobile
            ? [
                // Start below the 57px sticky header (not top-0/h-full) so the
                // top header stays visible + tappable while the drawer is open
                // — same header-always-on-top behavior as desktop.
                'fixed top-[57px] left-0 z-50 h-[calc(100dvh-57px)]',
                // Widths match the toggle tab positions (left-16 / sm:left-20)
                // and the desktop rail (w-16 sm:w-20) — removes the 16px dead
                // strip at 640–767px where a tap hit the backdrop and closed.
                'w-16 sm:w-20',
                isOpen ? 'translate-x-0' : '-translate-x-full',
              ].join(' ')
            : [
                'relative z-auto',
                isOpen ? 'w-16 sm:w-20 opacity-100' : 'w-0 opacity-0',
              ].join(' '),
        ].join(' ')}
        style={{ scrollbarWidth: 'none' }}
      >
        {/* Mobile close button */}
        {isMobile && (
          <button
            type="button"
            onClick={close}
            aria-label="Close sidebar"
            className="absolute top-1 right-1 z-10 flex items-center justify-center w-6 h-6 bg-white/10 text-white/70 hover:text-white hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}

        {ALL_TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = tool.href === activeHref;
          return (
            <Link
              key={tool.href}
              href={tool.href}
              onClick={() => { if (isMobile) close(); setPdfDashboard(true); }}
              className={`flex flex-col items-center gap-1 w-full py-2 px-1 border-l-2 transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-primary/30 border-primary text-white'
                  : 'border-transparent text-white/60 hover:text-white hover:bg-white/10'
              }`}
              title={tool.label}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="text-[8px] sm:text-[9px] font-semibold text-center leading-tight">
                {tool.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
