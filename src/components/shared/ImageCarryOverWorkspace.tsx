'use client';

/**
 * ImageCarryOverWorkspace — the instant carry-over frame shown while a
 * dashboard rail hop's target tool re-adopts the carried image.
 *
 * Owner rule: switching tools via the image dashboard sidebar must NOT close
 * the workspace — only the settings section changes to the newly selected
 * tool. Route changes remount the target page, and its async adoption
 * (fetch blob → reconstruct File → validate → loadFile) takes a few hundred
 * milliseconds — long enough for the old upload-box flash that read as the
 * dashboard closing. This frame closes that gap:
 *
 *   • Same split-view layout as the real workspace (nav rail + gradient
 *     preview stage + white settings pane) — nothing visibly closes.
 *   • The LEFT pane shows the carried image immediately, straight from the
 *     handoff blob: URL (guaranteed alive on a same-document rail hop).
 *     Visually the preview never disappears — only the settings section
 *     swaps once the tool's own validated workspace takes over with the very
 *     same image.
 *   • The RIGHT pane shows a compact "preparing settings" skeleton with the
 *     target tool's title — an honest loading-state substitute for the
 *     settings panel that is about to appear.
 *
 * Purely presentational: it owns NO state and NO engine logic. The parent
 * clears it when adoption completes (the workspace branch takes over), when
 * the carried blob fails to decode (onImageError), or via its own timeout
 * failsafe — the normal dashboard upload box then takes over, never a stuck
 * skeleton.
 *
 * Only reached on genuine dashboard rail hops (peekRailArrival + 'imgDash'
 * session flag both verified by every parent): direct URL access, reloads,
 * back/forward starts, hub / SiteNav / related-tool links and crawlers never
 * render this frame — SSR markup and SEO stay untouched.
 */

import ImageToolNavRail from '@/components/shared/ImageToolNavRail';
import { ArrowLeft, FileImage } from '@/components/shared/sprite-icons';
import type { HandoffPreview } from '@/lib/image-handoff';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ImageCarryOverWorkspace({
  activeHref,
  title,
  handoff,
  onImageError,
  onBack,
}: {
  activeHref: string;
  title: string;
  handoff: HandoffPreview;
  /** The carried blob failed to render — parent drops back to the dashboard upload box. */
  onImageError?: () => void;
  /** Same Back/reset contract as the real workspace (drops the handoff + session). */
  onBack?: () => void;
}) {
  return (
    <div className="flex w-full flex-1 min-h-0">
      <ImageToolNavRail activeHref={activeHref} />
      <section className="relative flex-1 min-w-0 min-h-0 flex flex-col md:flex-row bg-background" id="tool">
        {/* ── LEFT PANE: the carried image on the same gradient stage the
            workspace uses, centered the same way — so the seamless swap to the
            real tool preview changes nothing the eye can catch ── */}
        <div className="flex-1 min-h-0 flex flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="pointer-events-none absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/10 blur-3xl hidden md:block" aria-hidden="true" />
          <div className="pointer-events-none absolute bottom-0 right-0 w-48 h-48 rounded-full bg-white/5 blur-3xl hidden md:block" aria-hidden="true" />
          <div className="flex-1 min-h-0 flex items-center justify-center p-1.5 sm:p-5 lg:p-7 relative z-10">
            <img
              src={handoff.u}
              alt={handoff.n}
              className="block max-w-full max-h-full w-auto h-auto object-contain rounded-lg shadow-2xl ring-1 ring-black/10"
              onError={onImageError}
            />
          </div>
          {/* Info bar — same pill language as the workspace (desktop only) */}
          <div className="shrink-0 relative z-10 px-3 sm:px-5 lg:px-7 pb-3 sm:pb-5 hidden md:block">
            <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] sm:text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-white/85 max-w-[220px]">
                <FileImage className="h-3 w-3 shrink-0" />
                <span className="truncate">{handoff.n}</span>
              </span>
              <span className="inline-flex items-center rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-white/85 tabular-nums">
                {formatBytes(handoff.s)}
              </span>
            </div>
          </div>
        </div>
        {/* ── RIGHT PANE: settings skeleton — the only section that visibly
            swaps during a tool switch ── */}
        <div className="md:w-[40%] xl:w-[40%] min-h-0 flex flex-col bg-background border-t md:border-t-0 md:border-l border-border/40">
          <div className="shrink-0 border-b border-border/40 px-3 py-2 sm:px-5 sm:py-3 flex items-center justify-between bg-background/95 backdrop-blur-sm">
            <div className="flex items-center gap-1.5 min-w-0">
              <FileImage className="h-4 w-4 text-primary shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-foreground truncate">{title}</span>
            </div>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors no-underline shrink-0"
                aria-label="Pick another image"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </button>
            )}
          </div>
          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3 p-6" role="status" aria-live="polite">
            <div className="h-7 w-7 rounded-full border-[3px] border-muted-foreground/25 border-t-primary animate-spin" aria-hidden="true" />
            <p className="text-xs text-muted-foreground">Preparing {title} settings…</p>
          </div>
        </div>
      </section>
    </div>
  );
}
