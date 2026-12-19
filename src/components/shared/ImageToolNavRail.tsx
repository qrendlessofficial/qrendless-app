'use client';

/**
 * ImageToolNavRail — collapsible sidebar for ALL image tools.
 *
 * Visual + behavioral clone of PdfToolNavRail (PDF dashboard family look),
 * listing the image tool family. Mounted by ImageToolShell so every image
 * tool shows the same "all tools access sidebar + main preview + main
 * settings section" workspace layout as the PDF tools.
 *
 *   • Floating toggle tab on the left edge (always visible)
 *   • Click tab to open / close the sidebar
 *   • Desktop: inline collapsible rail (pushes workspace when open)
 *   • Mobile (<md): overlay drawer with backdrop — drawer starts BELOW the
 *     57px sticky top header (never covers/dims it)
 *   • Escape to close, click backdrop to close, body scroll lock on mobile,
 *     ARIA attributes, localStorage persistence
 *   • Next.js <Link> for instant client-side navigation
 *   • Dashboard hand-off: clicking a tool link sets the one-shot image
 *     dashboard nav marker ('imgDashNav') + the 'imgDash' flag (mirroring the
 *     PDF family's 'pdfDash') so the target tool keeps the dashboard open —
 *     the workspace re-adopts the carried image or shows the small upload
 *     box, and the dashboard never closes while switching tools. Closing the
 *     rail without a carried image exits the session (flag + history-entry
 *     marker cleared → the next direct visit renders the landing).
 *
 * Deliberately does NOT touch the PDF dashboard sessionStorage flag
 * ('pdfDash') — that flag belongs to the PDF family only.
 */

import { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { PanelLeftClose, PanelLeftOpen, X } from '@/components/shared/sprite-icons';
import { useScrollLockOn } from '@/lib/scroll';
import { exitDashboardMode, markDashboardNav, markRailArrival, setImageDashboard } from '@/lib/image-dashboard';
import { hasImageHandoff } from '@/lib/image-handoff';
import {
  FileImage, Crop, RotateCw, FlipHorizontal, Boxes, Aperture, Grid3x3,
  Contrast, ZoomIn, Brush, Layers, Eye, Shield, Camera,
  Scissors, Stamp, FileDown, Gauge, ArrowRightLeft,
} from '@/components/shared/sprite-icons';

const ALL_IMAGE_TOOLS = [
  { href: '/image-resizer/', label: 'Resize', icon: FileImage },
  { href: '/bulk-image-resizer/', label: 'Bulk', icon: Boxes },
  { href: '/image-cropper/', label: 'Crop', icon: Crop },
  { href: '/image-rotator/', label: 'Rotate', icon: RotateCw },
  { href: '/image-flipper/', label: 'Flip', icon: FlipHorizontal },
  { href: '/image-border/', label: 'Border', icon: Grid3x3 },
  { href: '/image-splitter/', label: 'Split', icon: Scissors },
  { href: '/image-combiner/', label: 'Combine', icon: Layers },
  { href: '/image-collage/', label: 'Collage', icon: Grid3x3 },
  { href: '/image-watermark/', label: 'Mark', icon: Stamp },
  { href: '/image-upscaler/', label: 'Upscale', icon: ZoomIn },
  { href: '/image-to-blur/', label: 'Blur', icon: Aperture },
  { href: '/image-to-pixel/', label: 'Pixel', icon: Grid3x3 },
  { href: '/image-to-bw/', label: 'B&W', icon: Contrast },
  { href: '/image-to-oil-painting/', label: 'Oil', icon: Brush },
  { href: '/image-to-pdf/', label: 'IMG→PDF', icon: FileDown },
  { href: '/image-color-picker/', label: 'Picker', icon: Eye },
  { href: '/image-exif-viewer/', label: 'EXIF', icon: Camera },
  { href: '/image-exif-remover/', label: 'Strip', icon: Shield },
  { href: '/image-compressor/', label: 'Squeeze', icon: Gauge },
  { href: '/image-converter/', label: 'Convert', icon: ArrowRightLeft },
];

const STORAGE_KEY = 'image-nav-rail-open';

export default function ImageToolNavRail({ activeHref }: { activeHref: string }) {
  const [isOpen, setIsOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Detect mobile vs desktop. useLayoutEffect (not useEffect): this runs
  // BEFORE the browser paints, so the rail's open/closed state is already
  // correct on first paint — fixes the visible glitch where the toggle tab
  // jumped (left-16 -> left-0) and the rail flashed open->closed on every
  // mount/remount (back navigation, dashboard<->workspace branch flips).
  useLayoutEffect(() => {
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
      // Rail closed = user left dashboard mode ONLY when no image is carried.
      // With a loaded image the workspace itself IS the dashboard — closing the
      // sidebar must not strand the image: this keeps the session alive, so the
      // very next tool hop (rail, back/forward) still re-adopts it instead of
      // re-showing the full landing + fresh upload box.
      if (!next && !hasImageHandoff()) exitDashboardMode();
      return next;
    });
  }, []);
  const close = useCallback(() => {
    setIsOpen(false);
    if (!hasImageHandoff()) exitDashboardMode();
  }, []);

  return (
    <>
      {/* Floating toggle tab */}
      <button
        ref={toggleRef}
        type="button"
        onClick={toggle}
        aria-label={isOpen ? 'Close image tools sidebar' : 'Open image tools sidebar'}
        aria-expanded={isOpen}
        aria-controls="image-tool-nav-rail"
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
        id="image-tool-nav-rail"
        aria-label="Image tools navigation"
        className={[
          'bg-indigo-950 dark:bg-indigo-950 flex flex-col items-center py-2 overflow-y-auto overflow-x-hidden shrink-0',
          'transition-all duration-300 ease-in-out',
          isMobile
            ? [
                // Start below the 57px sticky header (not top-0/h-full) so the
                // top header stays visible + tappable while the drawer is open
                // — same header-always-on-top behavior as desktop.
                'fixed top-[57px] left-0 z-50 h-[calc(100dvh-57px)]',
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

        {ALL_IMAGE_TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = tool.href === activeHref;
          return (
            <Link
              key={tool.href}
              href={tool.href}
              onClick={() => {
                // Dashboard hand-off — the one-shot 'imgDashNav' marker is the
                // ONLY bridge between tools: the target tool keeps the
                // dashboard open (re-adopts the carried image or shows the
                // small upload box). Direct visits, hub links, SiteNav and
                // related-tool links never carry the session.
                // Mobile: the drawer slides away, but the session stays —
                // closing the drawer mid-switch is NOT leaving dashboard mode
                // (only the toggle/backdrop/✕ close does that, like the PDF rail).
                if (tool.href === activeHref) return; // self-click — nothing to hand off
                if (isMobile) setIsOpen(false);
                // Instant carry-over stamp: the target page shows the carried
                // image the moment it mounts (workspace never visibly closes —
                // only the settings section swaps). In-memory + same-document
                // only; reloads/direct visits get a fresh module and can never
                // take the instant path.
                markRailArrival();
                markDashboardNav();
                setImageDashboard(true);
              }}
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
