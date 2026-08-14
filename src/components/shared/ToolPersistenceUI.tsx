'use client';

/**
 * ToolPersistenceUI — Universal Tool Persistence Wrapper
 * ─────────────────────────────────────────────────────────────────────────────
 * Wraps each tool to provide:
 *
 *   1. Draft Age Banner     — amber, top: "Draft from X ago — Restore / Dismiss / Start Fresh"
 *   2. Shared Design Banner — emerald, top: "Shared design loaded successfully"
 *   3. Reset Modal          — confirm dialog triggered by `TOOL_RESET_TRIGGER` window event
 *
 * The My Designs / History / Share drawers have been moved to the global
 * <GlobalPersistenceUI> component (mounted once in page.tsx). Tool-internal
 * buttons that need to open those drawers dispatch `OPEN_MY_DESIGNS` /
 * `OPEN_HISTORY` / `OPEN_SHARE` window events, which the global component
 * listens for.
 *
 * Usage (inside the router's `PersistentTool` wrapper):
 *
 *   <ToolPersistenceUI
 *     store={useXStore}
 *     persistence={persistence}  ← from useAutoSaveRestore()
 *     toolKey="single"
 *     scrollable                  ← content area scrolls (landing pages)
 *   >
 *     <ActualToolComponent />
 *   </ToolPersistenceUI>
 *
 * Reset mechanism: prefers `store.getState().resetAll()` (all 7 stores have it;
 * preserves Zustand setters). Falls back to `setState(defaultState, false)` if
 * `defaultState` is provided and no `resetAll` exists.
 */

import { useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { ScrollRootProvider } from '@/lib/scroll-root-context';
import { ScrollContainerProvider } from '@/lib/scroll';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  X,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import type { PersistenceApi } from '@/hooks/use-auto-save-restore';
import type { AutoSaveStoreApi } from '@/lib/auto-save';

// ─── Props ──────────────────────────────────────────────────────────────────
export interface ToolPersistenceUIProps {
  /** The Zustand store API (getState/setState/subscribe). */
  store: AutoSaveStoreApi<unknown>;
  /** Persistence API from useAutoSaveRestore(). */
  persistence: PersistenceApi;
  /** Tool identifier (e.g. 'single', 'bulk') — used for tagging designs/history. */
  toolKey: string;
  /** Optional default state for reset fallback. If absent, uses store.resetAll(). */
  defaultState?: Record<string, unknown>;
  /** If true, the content area scrolls (for landing pages). Default false. */
  scrollable?: boolean;
  /** The tool component(s) to render between the banners. */
  children: ReactNode;
}

// ─── Component ──────────────────────────────────────────────────────────────
export function ToolPersistenceUI({
  store,
  persistence,
  defaultState,
  scrollable = false,
  children,
}: ToolPersistenceUIProps) {
  const [showResetModal, setShowResetModal] = useState(false);

  // Ref for the scrollable container — used as Intersection Observer root
  // so that Framer Motion `whileInView` works inside the custom scroll container.
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // ── Scroll event forwarding (wheel + touch) ──
  // When the root container has overflow:hidden, native wheel/touch events
  // that hit the root are swallowed before reaching this inner overflow-y-auto
  // container. This effect forwards those events so scrolling works on both
  // desktop (wheel) and mobile (touch) — identical to HomeScrollContainer.
  useEffect(() => {
    if (!scrollable) return;
    const scrollEl = scrollContainerRef.current;
    if (!scrollEl) return;

    const root = scrollEl.closest('[data-scroll-root]') as HTMLElement | null;
    if (!root) return;

    // Check if an element is a nested scroll container that could steal vertical scroll
    const isNestedScrollBlocker = (el: HTMLElement): boolean => {
      let current: HTMLElement | null = el;
      while (current && current !== scrollEl) {
        // Skip elements explicitly marked as scroll-pass-through
        if (current.dataset.scrollPass !== undefined) {
          current = current.parentElement;
          continue;
        }
        const style = window.getComputedStyle(current);
        const overflowX = style.overflowX;
        const overflowY = style.overflowY;
        const touchAction = style.touchAction;
        // touch-action: none blocks all touch — treat as blocker if element is large
        if (touchAction === 'none' && current.offsetWidth > 80 && current.offsetHeight > 80) {
          return true;
        }
        // overflow-x: auto/scroll steals vertical touch when content doesn't overflow
        if ((overflowX === 'auto' || overflowX === 'scroll') && current.scrollWidth <= current.clientWidth) {
          return true;
        }
        // overflow-y: auto on nested max-h containers creates scroll islands that steal touch
        if (overflowY === 'auto' && overflowX !== 'auto' && overflowX !== 'scroll') {
          const maxHeight = style.maxHeight;
          // Small max-height scroll islands (max-h-20 to max-h-80) steal touch
          if (maxHeight && maxHeight !== 'none' && current.offsetHeight < 400) {
            return true;
          }
        }
        // overflow: hidden (not clip) on non-interactive elements blocks touch pass-through
        if (overflowY === 'hidden' && overflowX === 'hidden' && current !== root) {
          if (current.offsetWidth > 100 && current.offsetHeight > 100) {
            return true;
          }
        }
        current = current.parentElement;
      }
      return false;
    };

    // --- Wheel event forwarding (desktop mouse scroll) ---
    const onWheel = (e: WheelEvent) => {
      const maxScroll = scrollEl.scrollHeight - scrollEl.clientHeight;
      if (maxScroll <= 0) return;

      const target = e.target as HTMLElement;
      const isOutside = !scrollEl.contains(target) && target !== scrollEl;
      const isBlocker = !isOutside && isNestedScrollBlocker(target);
      if (!isOutside && !isBlocker) return;

      const atTop = scrollEl.scrollTop <= 0;
      const atBottom = scrollEl.scrollTop >= maxScroll - 1;

      if (e.deltaY < 0 && atTop) return;
      if (e.deltaY > 0 && atBottom) return;

      scrollEl.scrollTop += e.deltaY;
      e.preventDefault();
    };

    // --- Touch event forwarding (mobile touch scroll) ---
    let touchStartY = 0;
    let isTouchDragging = false;

    const onTouchStart = (e: TouchEvent) => {
      const target = e.target as HTMLElement;
      const isOutside = !scrollEl.contains(target) && target !== scrollEl;
      const isBlocker = !isOutside && isNestedScrollBlocker(target);
      if (isOutside || isBlocker) {
        touchStartY = e.touches[0].clientY;
        isTouchDragging = true;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isTouchDragging) return;
      const touchY = e.touches[0].clientY;
      const deltaY = touchStartY - touchY;
      touchStartY = touchY;

      const maxScroll = scrollEl.scrollHeight - scrollEl.clientHeight;
      if (maxScroll <= 0) return;

      const atTop = scrollEl.scrollTop <= 0;
      const atBottom = scrollEl.scrollTop >= maxScroll - 1;

      if (deltaY < 0 && atTop) return;
      if (deltaY > 0 && atBottom) return;

      scrollEl.scrollTop += deltaY;
    };

    const onTouchEnd = () => {
      isTouchDragging = false;
    };

    root.addEventListener('wheel', onWheel, { passive: false });
    root.addEventListener('touchstart', onTouchStart, { passive: true });
    root.addEventListener('touchmove', onTouchMove, { passive: true });
    root.addEventListener('touchend', onTouchEnd, { passive: true });

    return () => {
      root.removeEventListener('wheel', onWheel);
      root.removeEventListener('touchstart', onTouchStart);
      root.removeEventListener('touchmove', onTouchMove);
      root.removeEventListener('touchend', onTouchEnd);
    };
  }, [scrollable]);

  // ── Listen for TOOL_RESET_TRIGGER window events ──
  useEffect(() => {
    const handler = () => setShowResetModal(true);
    window.addEventListener('TOOL_RESET_TRIGGER', handler);
    return () => window.removeEventListener('TOOL_RESET_TRIGGER', handler);
  }, []);

  // ── Reset confirm ──
  const handleConfirmReset = useCallback(() => {
    try {
      const state = store.getState() as Record<string, unknown> & {
        resetAll?: () => void;
      };
      if (typeof state.resetAll === 'function') {
        // Preferred — preserves Zustand setters (all 7 stores have this).
        state.resetAll();
      } else if (defaultState) {
        // Fallback — merge (false = don't replace, preserves setters).
        store.setState(defaultState, false);
      }
      toast.success('Design reset', {
        description: 'Your workspace has been cleared.',
        duration: 3000,
      });
    } catch {
      toast.error('Could not reset', { description: 'Please try again.' });
    }
    setShowResetModal(false);
  }, [store, defaultState]);

  // ── Draft banner: Restore ──
  // restoreDraft() is async (reads from IndexedDB), so we await the result.
  const handleRestoreDraft = useCallback(async () => {
    const ok = await persistence.restoreDraft();
    if (ok) {
      toast.success('Draft restored', {
        description: 'Your previous session was recovered.',
        duration: 3500,
      });
    } else {
      toast.info('No draft found', { duration: 2500 });
    }
  }, [persistence]);

  // ── Draft banner: Start Fresh (clear draft + trigger reset confirm) ──
  const handleStartFresh = useCallback(() => {
    persistence.clearDraft();
    persistence.triggerReset(); // opens reset modal to confirm clearing workspace
  }, [persistence]);

  // Choose content wrapper based on scrollable flag.
  // When scrollable, wrap with ScrollRootProvider so that landing page
  // sections can use `viewport={{ root: useScrollRoot() }}` for proper
  // whileInView animations inside the custom scroll container.
  const contentElement = scrollable ? (
    <ScrollContainerProvider scrollRef={scrollContainerRef}>
      <ScrollRootProvider scrollRef={scrollContainerRef}>
        <div
          ref={scrollContainerRef}
          className="relative flex-1 min-h-0 overflow-y-auto scroll-smooth overscroll-y-contain"
        >
          {children}
        </div>
      </ScrollRootProvider>
    </ScrollContainerProvider>
  ) : (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      {children}
    </div>
  );

  return (
    <>
      <div className="flex-1 min-h-0 flex flex-col">
        {/* ── Top Banners ── */}
        {/* Draft age banner (amber) */}
        <AnimatePresence>
          {persistence.draftAge && (
            <motion.div
              key="draft-banner"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="shrink-0"
            >
              <div className="bg-amber-400 text-amber-950 px-3 sm:px-4 py-2 flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                <Clock className="h-4 w-4 shrink-0" />
                <span className="flex-1 min-w-0">
                  Draft from <strong>{persistence.draftAge}</strong> — restore your
                  previous work?
                </span>
                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    className="h-8 text-xs px-3 bg-amber-900 hover:bg-amber-800 text-white"
                    onClick={handleRestoreDraft}
                  >
                    Restore
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 text-xs px-2.5 text-amber-950 hover:bg-amber-500/40"
                    onClick={persistence.dismissDraft}
                  >
                    <span className="hidden sm:inline">Dismiss</span>
                    <X className="h-3.5 w-3.5 sm:hidden" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 text-xs px-2.5 text-amber-950 hover:bg-amber-500/40"
                    onClick={handleStartFresh}
                  >
                    <span className="hidden sm:inline">Start Fresh</span>
                    <RotateCcw className="h-3.5 w-3.5 sm:hidden" />
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Shared design banner (emerald) */}
        <AnimatePresence>
          {persistence.sharedDesignLoaded && (
            <motion.div
              key="shared-banner"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="shrink-0"
            >
              <div className="bg-emerald-500 text-white px-3 sm:px-4 py-2 flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="flex-1 min-w-0">
                  Shared design loaded successfully
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 h-10 w-10 sm:h-7 sm:w-7 p-0 text-white hover:bg-white/20"
                  onClick={persistence.dismissSharedDesign}
                  aria-label="Dismiss"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Tool content ── */}
        {contentElement}
      </div>

      {/* ── Reset Modal ── */}
      <Dialog open={showResetModal} onOpenChange={setShowResetModal}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RotateCcw className="h-4 w-4" />
              Discard current design?
            </DialogTitle>
            <DialogDescription>
              This will reset the workspace to its default state. Your saved
              designs and history will not be affected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={() => setShowResetModal(false)}>
              Keep Design
            </Button>
            <Button variant="destructive" onClick={handleConfirmReset}>
              <RotateCcw className="h-4 w-4 mr-1.5" />
              Discard
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default ToolPersistenceUI;
