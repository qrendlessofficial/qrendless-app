'use client';

import { memo, useEffect } from 'react';
import { QRErrorBoundary } from '@/components/shared/QRErrorBoundary';
import { TooltipProvider } from '@/components/ui/tooltip';
// ONE global header + mobile drawer (single source of truth for the whole site)
import { SiteHeader } from '@/components/shared/SiteNav';

// ─── ContentPageHeader — the ONE global header (SiteNav) ────────────────────
// Previously this file contained its own header implementation + drawer +
// duplicated nav arrays that had drifted from AppPageShell (different border,
// different logo shadow, 40-vs-23 PDF links, no exit animation). Now every
// page on the site renders the exact same <SiteHeader/>:
//   - same border-b-2 signature, same logo shadow, same dropdowns
//   - same GPU mobile drawer with exit animation
//   - same nav data (the union superset — nothing dropped anywhere)
// Blog / legal / content pages render this alias directly while body-scrolling.
const ContentPageHeader = memo(function ContentPageHeader() {
  return <SiteHeader />;
});

// ─── ContentPageShell — identical layout to AppPageShell ──────────────────────
export default function ContentPageShell({ children }: { children: React.ReactNode }) {
  // Lock html/body scroll to prevent blank space below the viewport.
  // The h-dvh overflow-hidden wrapper clips its own content, but the html
  // element's scrollHeight can still exceed the viewport when nested scroll
  // containers (main overflow-y-auto) exist — this creates a scrollable area
  // in the html that shows blank space below the shell. Locking html/body
  // overflow: hidden on mount eliminates this. Safe because utility pages
  // (about, privacy, blog) don't use ContentPageShell and scroll via body.
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const savedHtmlOverflowY = html.style.overflowY;
    const savedBodyOverflowY = body.style.overflowY;
    html.style.overflowY = 'hidden';
    body.style.overflowY = 'hidden';
    return () => {
      html.style.overflowY = savedHtmlOverflowY;
      body.style.overflowY = savedBodyOverflowY;
    };
  }, []);

  return (
    <TooltipProvider delayDuration={300}>
      <div className="h-dvh overflow-hidden flex flex-col bg-background text-foreground" data-scroll-root>
        <ContentPageHeader />
        {/* `relative` makes main the containing block for any position:absolute
            descendant (sr-only captions, decorative accents) that has no positioned
            ancestor of its own. Without it those elements resolve to the document
            and can park the html scrollHeight far below the viewport — on iOS
            Safari (which partially ignores the html/body scroll lock) the user can
            then scroll/rubber-band into blank dead space below the app shell.
            Same pattern AppPageShell already uses. */}
        <main className="relative flex-1 min-h-0 overflow-y-auto">
          {/* COVERAGE (audit: boundary coverage 3/103): every ContentPageShell tool
              now renders inside an error boundary — a crash shows a recovery UI
              (Reload / Go Home) instead of the whole-page error screen. */}
          <QRErrorBoundary toolLabel="This page" logPrefix="[ContentPageShell Boundary]">
            {children}
          </QRErrorBoundary>
        </main>
      </div>
    </TooltipProvider>
  );
}

export { ContentPageHeader };
