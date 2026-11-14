'use client';

import type { MouseEvent } from 'react';
import { QrCode, Home as HomeIcon } from '@/components/shared/sprite-icons';

/**
 * Single shared brand header + Home link for BOTH mobile navigation drawers
 * (AppPageShell home drawer + ContentPageShell tool-page drawer).
 *
 * Extracted into ONE component so the logo/home position is permanently
 * identical on every page — one implementation, zero drift, no separated
 * copies to build or maintain.
 *
 * Padding contract (must stay in sync with the drawer panel in both shells):
 * - Panel provides horizontal 16px (px-4) + top safe-area inset.
 * - Brand header: px-3 py-1.5 h-14  → logo at 28px from viewport edge.
 * - Home link:    px-2 pb-2         → 24px from viewport edge.
 *
 * UI REDESIGN 2026 — presentation only. Contract, sizes and padding are
 * UNCHANGED; the logo tile gets the signature hard shadow + display-face
 * wordmark with a mono "PRO" mark.
 */
export function MobileDrawerHeader({
  homeActive,
  onHomeClick,
}: {
  /** Whether the current page is Home (renders the active pill state). */
  homeActive: boolean;
  /** Optional click handler — AppPageShell intercepts for instant mode switch; ContentPageShell navigates via href. */
  onHomeClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <>
      {/* Brand header — logo + QREndless */}
      <div className="flex items-center gap-2 px-3 py-1.5 shrink-0 h-14">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary shrink-0 shadow-[2px_2px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)]">
          <QrCode className="h-4 w-4 text-primary-foreground" />
        </div>
        <span className="font-display text-[15px] font-bold tracking-[-0.03em] text-foreground leading-none">
          QREndless
          <span className="ml-1 align-middle font-mono text-[8.5px] font-semibold uppercase tracking-[0.18em] text-signal">
            pro
          </span>
        </span>
      </div>

      {/* Home link — instant nav */}
      <div className="px-2 pb-2 shrink-0">
        <a
          href="/"
          onClick={onHomeClick}
          className={`flex items-center gap-2 w-full rounded-lg px-3 py-2.5 text-sm font-semibold no-underline transition-all ${
            homeActive
              ? 'bg-primary text-primary-foreground shadow-[2px_2px_0_0_color-mix(in_oklab,var(--foreground)_70%,transparent)]'
              : 'text-muted-foreground hover:text-foreground hover:bg-accent hover:translate-x-0.5'
          }`}
        >
          <HomeIcon className="h-4 w-4" />
          <span>Home</span>
        </a>
      </div>
    </>
  );
}
