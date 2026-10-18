'use client';

import { ReactNode } from 'react';
import PdfToolNavRail from './PdfToolNavRail';

/**
 * PdfDashboardShell — split-view dashboard layout (sidebar + content area)
 * used by all PDF tools when in "dashboard mode" (user arrived via the
 * sidebar). Renders the PdfToolNavRail on the left and the children
 * (typically the upload dropzone) centered in the remaining space.
 */

export default function PdfDashboardShell({
  activeHref,
  children,
}: {
  activeHref: string;
  children: ReactNode;
}) {
  return (
    <section id="tool" className="bg-background" style={{ height: 'calc(100dvh - 57px)' }}>
      <div className="flex w-full h-full">
        <PdfToolNavRail activeHref={activeHref} />
        <div className="flex-1 min-w-0 flex items-center justify-center p-4 overflow-y-auto">
          <div className="max-w-2xl mx-auto w-full">{children}</div>
        </div>
      </div>
    </section>
  );
}
