'use client';

/**
 * BarcodeToolNavRail — collapsible sidebar for ALL barcode tools.
 *
 * Visual + behavioral clone of PdfToolNavRail (PDF dashboard family look),
 * but listing the barcode tool family from ALL_BARCODE_TOOLS. Used by the
 * barcode generator full-screen dashboard view (user request: "barcode
 * dashboard like the PDF dashboard, full screen").
 *
 *   • Floating toggle tab on the left edge (always visible)
 *   • Click tab to open / close the sidebar
 *   • Desktop: inline collapsible rail (pushes workspace when open)
 *   • Mobile (<md): overlay drawer with backdrop — drawer starts BELOW the
 *     57px sticky top header (never covers/dims it)
 *   • Escape to close, click backdrop to close, body scroll lock on mobile,
 *     ARIA attributes, localStorage persistence
 *   • Next.js <Link> for instant client-side navigation
 *
 * Deliberately does NOT touch the PDF dashboard sessionStorage flag
 * ('pdfDash') — that flag belongs to the PDF family only.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { PanelLeftClose, PanelLeftOpen, X } from '@/components/shared/sprite-icons';
import { useScrollLockOn } from '@/lib/scroll';
import { ALL_BARCODE_TOOLS } from '@/components/shared/RelatedBarcodeTools';

const STORAGE_KEY = 'barcode-nav-rail-open';

export default function BarcodeToolNavRail({ activeHref }: { activeHref: string }) {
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
    setIsOpen((o) => !o);
  }, []);
  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  return (
    <>
      {/* Floating toggle tab */}
      <button
        ref={toggleRef}
        type="button"
        onClick={toggle}
        aria-label={isOpen ? 'Close barcode tools sidebar' : 'Open barcode tools sidebar'}
        aria-expanded={isOpen}
        aria-controls="barcode-tool-nav-rail"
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
        id="barcode-tool-nav-rail"
        aria-label="Barcode tools navigation"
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

        {ALL_BARCODE_TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = tool.href === activeHref;
          return (
            <Link
              key={tool.href}
              href={tool.href}
              onClick={() => { if (isMobile) close(); }}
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
