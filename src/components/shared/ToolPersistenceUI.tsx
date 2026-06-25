'use client';

/**
 * ToolPersistenceUI — Universal Persistence UI Wrapper
 * ─────────────────────────────────────────────────────────────────────────────
 * One component that gives ANY tool all 5 advanced persistence features:
 *
 *   1. Draft Age Banner  — amber, top: "Draft from X ago — Restore / Dismiss / Start Fresh"
 *   2. Shared Design Banner — blue, top: "Shared design loaded successfully"
 *   3. Reset Modal       — confirm dialog triggered by `TOOL_RESET_TRIGGER` window event
 *   4. Bottom Action Bar — [My Designs] [History] [Share Link]
 *   5. Slide-in Drawers  — right-side "My Designs" + "History" with Load/Delete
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
 *
 * 100% browser-based. Zero server calls. Works offline.
 */

import { useState, useEffect, useCallback, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  X,
  RotateCcw,
  Bookmark,
  History as HistoryIcon,
  Share2,
  Trash2,
  Upload,
  CheckCircle2,
  Save,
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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { PersistenceApi } from '@/hooks/use-auto-save-restore';
import type { AutoSaveStoreApi } from '@/lib/auto-save';
import { useModeStore, type AppMode } from '@/lib/mode-store';
import { useQRStore } from '@/lib/qr-store';
import { useBulkStore } from '@/lib/bulk-store';
import { useCustomizeStore } from '@/lib/customize-store';
import { useConverterStore } from '@/lib/converter-store';
import { useScannerStore } from '@/lib/scanner-store';
import { useDecoderStore } from '@/lib/decoder-store';
import { useProtectStore } from '@/lib/qr-protect-store';
import {
  getDesigns,
  deleteDesign,
  addDesign,
  getHistory,
  clearHistory as clearHistoryStore,
  generateShareLink,
  generateToolPreview,
  getToolBadge,
  type StoredItem,
} from '@/lib/tool-collections';

// ─── Tool → Store + Mode mapping (for smart-open) ───────────────────────────
// When the user clicks "Load" on a design saved from a DIFFERENT tool, we
// apply the state to the correct store here, then switch the active mode so
// the target tool mounts with the loaded state already in place.
type StoreApi = AutoSaveStoreApi<Record<string, unknown>>;

const TOOL_STORE_MAP: Record<string, StoreApi> = {
  single: useQRStore as unknown as StoreApi,
  bulk: useBulkStore as unknown as StoreApi,
  customize: useCustomizeStore as unknown as StoreApi,
  scanner: useScannerStore as unknown as StoreApi,
  decoder: useDecoderStore as unknown as StoreApi,
  converter: useConverterStore as unknown as StoreApi,
  enhance: useConverterStore as unknown as StoreApi,
  protect: useProtectStore as unknown as StoreApi,
};

const TOOL_MODE_MAP: Record<string, AppMode> = {
  single: 'single',
  bulk: 'bulk',
  customize: 'customize',
  scanner: 'scanner',
  decoder: 'decoder',
  converter: 'converter',
  enhance: 'converter',
  protect: 'protect',
};

// ─── Props ──────────────────────────────────────────────────────────────────
export interface ToolPersistenceUIProps {
  /** The Zustand store API (getState/setState/subscribe). */
  store: AutoSaveStoreApi<Record<string, unknown>>;
  /** Persistence API from useAutoSaveRestore(). */
  persistence: PersistenceApi;
  /** Tool identifier (e.g. 'single', 'bulk') — used for tagging designs/history. */
  toolKey: string;
  /** Optional default state for reset fallback. If absent, uses store.resetAll(). */
  defaultState?: Record<string, unknown>;
  /** If true, the content area scrolls (for landing pages). Default false. */
  scrollable?: boolean;
  /** The tool component(s) to render between the banners and action bar. */
  children: ReactNode;
}

// ─── Component ──────────────────────────────────────────────────────────────
export function ToolPersistenceUI({
  store,
  persistence,
  toolKey,
  defaultState,
  scrollable = false,
  children,
}: ToolPersistenceUIProps) {
  const [showResetModal, setShowResetModal] = useState(false);
  const [showDesignsDrawer, setShowDesignsDrawer] = useState(false);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [designs, setDesigns] = useState<StoredItem[]>([]);
  const [history, setHistory] = useState<StoredItem[]>([]);
  const [shareCopied, setShareCopied] = useState(false);

  // ── Listen for TOOL_RESET_TRIGGER window events ──
  useEffect(() => {
    const handler = () => setShowResetModal(true);
    window.addEventListener('TOOL_RESET_TRIGGER', handler);
    return () => window.removeEventListener('TOOL_RESET_TRIGGER', handler);
  }, []);

  // ── Listen for OPEN_MY_DESIGNS / OPEN_HISTORY window events ──
  // These let tool-internal buttons (e.g. the QR Generator download page's
  // Quick Actions row) surface the same drawers that the bottom action bar
  // provides — without duplicating drawer state or passing callbacks down.
  useEffect(() => {
    const openDesigns = () => {
      setDesigns(getDesigns());
      setShowDesignsDrawer(true);
    };
    const openHistory = () => {
      setHistory(getHistory());
      setShowHistoryDrawer(true);
    };
    window.addEventListener('OPEN_MY_DESIGNS', openDesigns);
    window.addEventListener('OPEN_HISTORY', openHistory);
    return () => {
      window.removeEventListener('OPEN_MY_DESIGNS', openDesigns);
      window.removeEventListener('OPEN_HISTORY', openHistory);
    };
  }, []);

  // ── Open drawers (read localStorage in the handler, not in an effect) ──
  const openDesignsDrawer = useCallback(() => {
    setDesigns(getDesigns());
    setShowDesignsDrawer(true);
  }, []);
  const openHistoryDrawer = useCallback(() => {
    setHistory(getHistory());
    setShowHistoryDrawer(true);
  }, []);

  // ── Strip functions from a store state (can't be JSON-serialized) ──
  const getCleanState = useCallback((): Record<string, unknown> => {
    const state = store.getState();
    const clean: Record<string, unknown> = {};
    for (const k of Object.keys(state)) {
      if (typeof (state as Record<string, unknown>)[k] === 'function') continue;
      clean[k] = (state as Record<string, unknown>)[k];
    }
    return clean;
  }, [store]);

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

  // ── Save current to My Designs ──
  const handleSaveToDesigns = useCallback(() => {
    try {
      const clean = getCleanState();
      const preview = generateToolPreview(toolKey, clean);
      addDesign(toolKey, clean, preview);
      setDesigns(getDesigns());
      toast.success('Saved to My Designs', {
        description: preview,
        duration: 3000,
      });
    } catch {
      toast.error('Could not save', { description: 'Please try again.' });
    }
  }, [getCleanState, toolKey]);

  // ── Load a design from My Designs (smart-open) ──
  // Reads the item's toolKey: if it belongs to a different tool, applies the
  // state to THAT tool's store, then switches the active mode so the target
  // tool mounts with the loaded state. Shows a toast "Opening in <Tool>..."
  // before switching. Same-tool loads just apply to the current store.
  const handleLoadDesign = useCallback(
    (item: StoredItem) => {
      try {
        const targetToolKey = item.toolKey;
        const targetStore = TOOL_STORE_MAP[targetToolKey];
        const targetMode = TOOL_MODE_MAP[targetToolKey];
        const targetLabel = getToolBadge(targetToolKey).label;
        const isCrossTool = targetMode && targetToolKey !== toolKey;

        // 1. Apply state to the correct store (target store for cross-tool,
        //    current store for same-tool). Merge (false) to preserve setters.
        const storeToApply = targetStore ?? store;
        storeToApply.setState(item.state, false);

        // 2. Close the drawer BEFORE switching mode (avoids unmount warnings).
        setShowDesignsDrawer(false);

        // 3. Switch mode + toast (cross-tool), or success toast (same-tool).
        if (isCrossTool) {
          toast.info(`Opening in ${targetLabel}…`, {
            description: item.preview,
            duration: 2500,
          });
          useModeStore.getState().setMode(targetMode);
        } else {
          toast.success('Design loaded', {
            description: item.preview,
            duration: 3000,
          });
        }
      } catch {
        toast.error('Could not load design');
      }
    },
    [store, toolKey]
  );

  // ── Delete a design ──
  const handleDeleteDesign = useCallback((id: string) => {
    deleteDesign(id);
    setDesigns(getDesigns());
    toast.info('Design deleted', { duration: 2000 });
  }, []);

  // ── Restore from history (smart-open) ──
  // Same cross-tool logic as handleLoadDesign: applies state to the correct
  // store and switches mode if the history item belongs to a different tool.
  const handleRestoreHistory = useCallback(
    (item: StoredItem) => {
      try {
        const targetToolKey = item.toolKey;
        const targetStore = TOOL_STORE_MAP[targetToolKey];
        const targetMode = TOOL_MODE_MAP[targetToolKey];
        const targetLabel = getToolBadge(targetToolKey).label;
        const isCrossTool = targetMode && targetToolKey !== toolKey;

        const storeToApply = targetStore ?? store;
        storeToApply.setState(item.state, false);

        setShowHistoryDrawer(false);

        if (isCrossTool) {
          toast.info(`Opening in ${targetLabel}…`, {
            description: item.preview,
            duration: 2500,
          });
          useModeStore.getState().setMode(targetMode);
        } else {
          toast.success('Restored from history', {
            description: item.preview,
            duration: 3000,
          });
        }
      } catch {
        toast.error('Could not restore');
      }
    },
    [store, toolKey]
  );

  // ── Clear all history ──
  const handleClearHistory = useCallback(() => {
    clearHistoryStore();
    setHistory([]);
    toast.info('History cleared', { duration: 2000 });
  }, []);

  // ── Share link (compress + copy to clipboard) ──
  const handleShareLink = useCallback(async () => {
    try {
      const clean = getCleanState();
      const url = generateShareLink(clean);
      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        navigator.clipboard.writeText
      ) {
        await navigator.clipboard.writeText(url);
        setShareCopied(true);
        setTimeout(() => setShareCopied(false), 2500);
        toast.success('Share link copied!', {
          description: 'Paste it anywhere to share your design.',
          duration: 4000,
        });
      } else {
        // Fallback: open in a new window
        window.open(url, '_blank');
        toast.success('Share link opened', { duration: 3000 });
      }
    } catch (e) {
      toast.error('Could not create share link', {
        description:
          e instanceof Error
            ? e.message
            : 'The design may be too complex to share via URL.',
        duration: 5000,
      });
    }
  }, [getCleanState]);

  // ── Draft banner: Restore ──
  const handleRestoreDraft = useCallback(() => {
    const ok = persistence.restoreDraft();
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

  return (
    <>
      <div className="flex-1 min-h-0 flex flex-col">
        {/* ── Top Banners ── */}
        {/* Draft age banner (amber) */}
        <AnimatePresence>
          {persistence.draftAge && (
            <motion.div
              key="draft-banner"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="shrink-0 overflow-hidden"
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
                    className="h-7 text-xs px-2.5 bg-amber-900 hover:bg-amber-800 text-white"
                    onClick={handleRestoreDraft}
                  >
                    Restore
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs px-2.5 text-amber-950 hover:bg-amber-500/40"
                    onClick={persistence.dismissDraft}
                  >
                    <span className="hidden sm:inline">Dismiss</span>
                    <X className="h-3.5 w-3.5 sm:hidden" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs px-2.5 text-amber-950 hover:bg-amber-500/40"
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
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="shrink-0 overflow-hidden"
            >
              <div className="bg-emerald-500 text-white px-3 sm:px-4 py-2 flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="flex-1 min-w-0">
                  Shared design loaded successfully
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 w-7 p-0 text-white hover:bg-white/20"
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
        <div
          className={
            scrollable
              ? 'flex-1 min-h-0 overflow-y-auto scroll-smooth'
              : 'flex-1 min-h-0 flex flex-col overflow-hidden'
          }
        >
          {children}
        </div>

        {/* ── Bottom Action Bar ── */}
        <div className="shrink-0 border-t border-border/40 bg-background/95 backdrop-blur-sm px-2 sm:px-3 py-1.5 flex items-center justify-center gap-1 sm:gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="text-xs gap-1.5 h-8"
            onClick={openDesignsDrawer}
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">My Designs</span>
            <span className="sm:hidden">Designs</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs gap-1.5 h-8"
            onClick={openHistoryDrawer}
          >
            <HistoryIcon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">History</span>
            <span className="sm:hidden">History</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs gap-1.5 h-8"
            onClick={handleShareLink}
          >
            {shareCopied ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Share2 className="h-3.5 w-3.5" />
            )}
            {shareCopied ? 'Copied!' : 'Share'}
          </Button>
        </div>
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

      {/* ── My Designs Drawer (right side) ── */}
      <Sheet open={showDesignsDrawer} onOpenChange={setShowDesignsDrawer}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-[400px] p-0 flex flex-col"
        >
          <SheetHeader className="px-4 py-3 border-b border-border/40">
            <SheetTitle className="flex items-center gap-2 text-base">
              <Bookmark className="h-4 w-4" /> My Designs
            </SheetTitle>
            <SheetDescription className="sr-only">
              Your bookmarked designs
            </SheetDescription>
          </SheetHeader>
          <div className="px-3 py-2 border-b border-border/40">
            <Button
              size="sm"
              className="w-full h-8"
              onClick={handleSaveToDesigns}
            >
              <Save className="h-3.5 w-3.5 mr-1.5" /> Save Current Design
            </Button>
          </div>
          <ScrollArea className="flex-1">
            <div className="p-3 space-y-2">
              {designs.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-12 px-4">
                  No saved designs yet. Click &ldquo;Save Current Design&rdquo; to
                  bookmark your work for quick access later.
                </p>
              ) : (
                designs.map((item) => (
                  <CollectionItem
                    key={item.id}
                    item={item}
                    onLoad={() => handleLoadDesign(item)}
                    onDelete={() => handleDeleteDesign(item.id)}
                  />
                ))
              )}
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* ── History Drawer (right side) ── */}
      <Sheet open={showHistoryDrawer} onOpenChange={setShowHistoryDrawer}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-[400px] p-0 flex flex-col"
        >
          <SheetHeader className="px-4 py-3 border-b border-border/40 flex-row items-center justify-between space-y-0">
            <SheetTitle className="flex items-center gap-2 text-base">
              <HistoryIcon className="h-4 w-4" /> History
            </SheetTitle>
            {history.length > 0 && (
              <Button
                size="sm"
                variant="ghost"
                className="text-xs h-7 text-muted-foreground hover:text-destructive"
                onClick={handleClearHistory}
              >
                Clear All
              </Button>
            )}
          </SheetHeader>
          <SheetDescription className="sr-only">
            Recent design snapshots
          </SheetDescription>
          <ScrollArea className="flex-1">
            <div className="p-3 space-y-2">
              {history.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-12 px-4">
                  No history yet. Shared designs you load will appear here
                  automatically for quick re-access.
                </p>
              ) : (
                history.map((item) => (
                  <CollectionItem
                    key={item.id}
                    item={item}
                    onLoad={() => handleRestoreHistory(item)}
                  />
                ))
              )}
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>
    </>
  );
}

// ─── Reusable collection item card ──────────────────────────────────────────
function CollectionItem({
  item,
  onLoad,
  onDelete,
}: {
  item: StoredItem;
  onLoad: () => void;
  onDelete?: () => void;
}) {
  const badge = getToolBadge(item.toolKey);
  return (
    <div className="rounded-lg border border-border/60 bg-card p-3 flex flex-col gap-1.5 hover:border-border transition-colors">
      {/* Tool tag badge — colored per tool so users can tell designs apart */}
      <div className="flex items-center gap-1.5">
        <span
          className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border ${badge.badgeClass}`}
        >
          {badge.label}
        </span>
      </div>
      <p className="text-sm font-medium text-foreground truncate">
        {item.preview || 'Design'}
      </p>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-muted-foreground">
          {getRelativeTime(item.timestamp)}
        </span>
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs px-2.5"
            onClick={onLoad}
          >
            <Upload className="h-3 w-3 mr-1" /> Load
          </Button>
          {onDelete && (
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
              onClick={onDelete}
              aria-label="Delete"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Compact relative time (for drawer items) ───────────────────────────────
function getRelativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  const wk = Math.floor(day / 7);
  return `${wk}w ago`;
}

export default ToolPersistenceUI;
