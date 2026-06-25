'use client';

/**
 * GlobalPersistenceUI — Global My Designs / History / Share Drawers
 * ─────────────────────────────────────────────────────────────────────────────
 * A single, always-mounted component that provides the three persistence
 * features (My Designs, History, Share Link) globally — regardless of which
 * tool is currently active.
 *
 * Why this exists:
 *   Previously, each tool's <ToolPersistenceUI> rendered its own bottom
 *   action bar + drawers. The user requested that these labels/buttons be
 *   removed from ALL tool pages and only appear on the Home (starting) page.
 *   This component is mounted once in page.tsx and listens for window
 *   CustomEvents so any page (Home, tools) can trigger the drawers.
 *
 * Events listened for:
 *   OPEN_MY_DESIGNS  → opens the My Designs drawer
 *   OPEN_HISTORY     → opens the History drawer
 *   OPEN_SHARE       → generates + copies a share link for the current tool
 *
 * "Current tool" resolution:
 *   The component reads the active mode from useModeStore. If the mode is
 *   'home', it falls back to the last non-home mode (tracked via a ref) so
 *   the user can still save/share the tool they were just working in.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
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
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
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

// ─── Tool → Store + Mode mapping (for smart-open + save) ────────────────────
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

// Modes that have a store (i.e. not 'home')
const TOOL_MODES: AppMode[] = ['single', 'bulk', 'customize', 'scanner', 'converter', 'decoder', 'protect'];

// ─── Component ──────────────────────────────────────────────────────────────
export function GlobalPersistenceUI() {
  const mode = useModeStore((s) => s.mode);
  const setMode = useModeStore((s) => s.setMode);

  const [showDesignsDrawer, setShowDesignsDrawer] = useState(false);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [designs, setDesigns] = useState<StoredItem[]>([]);
  const [history, setHistory] = useState<StoredItem[]>([]);
  const [shareCopied, setShareCopied] = useState(false);

  // Track the last non-home mode so we can save/share when on the Home page.
  const lastToolModeRef = useRef<AppMode>('single');
  useEffect(() => {
    if (mode !== 'home' && TOOL_MODES.includes(mode)) {
      lastToolModeRef.current = mode;
    }
  }, [mode]);

  // Resolve the "current tool" — the active mode, or the last tool if on Home.
  const getCurrentToolKey = useCallback((): string => {
    const activeMode = mode === 'home' ? lastToolModeRef.current : mode;
    return activeMode as string;
  }, [mode]);

  // ── Open drawers (read localStorage in the handler) ──
  const openDesignsDrawer = useCallback(() => {
    setDesigns(getDesigns());
    setShowDesignsDrawer(true);
  }, []);
  const openHistoryDrawer = useCallback(() => {
    setHistory(getHistory());
    setShowHistoryDrawer(true);
  }, []);

  // ── Strip functions from a store state (can't be JSON-serialized) ──
  const getCleanState = useCallback((toolKey: string): Record<string, unknown> => {
    const store = TOOL_STORE_MAP[toolKey];
    if (!store) return {};
    const state = store.getState();
    const clean: Record<string, unknown> = {};
    for (const k of Object.keys(state)) {
      if (typeof (state as Record<string, unknown>)[k] === 'function') continue;
      clean[k] = (state as Record<string, unknown>)[k];
    }
    return clean;
  }, []);

  // ── Save current tool's state to My Designs ──
  const handleSaveToDesigns = useCallback(() => {
    try {
      const toolKey = getCurrentToolKey();
      const clean = getCleanState(toolKey);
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
  }, [getCurrentToolKey, getCleanState]);

  // ── Load a design (smart-open: switch tool + apply state) ──
  const handleLoadDesign = useCallback(
    (item: StoredItem) => {
      try {
        const targetToolKey = item.toolKey;
        const targetStore = TOOL_STORE_MAP[targetToolKey];
        const targetMode = TOOL_MODE_MAP[targetToolKey];
        const targetLabel = getToolBadge(targetToolKey).label;
        const currentToolKey = getCurrentToolKey();
        const isCrossTool = targetMode && targetToolKey !== currentToolKey;

        // 1. Apply state to the correct store.
        const storeToApply = targetStore ?? TOOL_STORE_MAP[currentToolKey];
        if (storeToApply) storeToApply.setState(item.state, false);

        // 2. Close drawer BEFORE switching mode.
        setShowDesignsDrawer(false);

        // 3. Switch mode (cross-tool) or show success (same-tool).
        if (isCrossTool && targetMode) {
          toast.info(`Opening in ${targetLabel}…`, {
            description: item.preview,
            duration: 2500,
          });
          setMode(targetMode);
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
    [getCurrentToolKey, setMode]
  );

  // ── Delete a design ──
  const handleDeleteDesign = useCallback((id: string) => {
    deleteDesign(id);
    setDesigns(getDesigns());
    toast.info('Design deleted', { duration: 2000 });
  }, []);

  // ── Restore from history (smart-open) ──
  const handleRestoreHistory = useCallback(
    (item: StoredItem) => {
      try {
        const targetToolKey = item.toolKey;
        const targetStore = TOOL_STORE_MAP[targetToolKey];
        const targetMode = TOOL_MODE_MAP[targetToolKey];
        const targetLabel = getToolBadge(targetToolKey).label;
        const currentToolKey = getCurrentToolKey();
        const isCrossTool = targetMode && targetToolKey !== currentToolKey;

        const storeToApply = targetStore ?? TOOL_STORE_MAP[currentToolKey];
        if (storeToApply) storeToApply.setState(item.state, false);

        setShowHistoryDrawer(false);

        if (isCrossTool && targetMode) {
          toast.info(`Opening in ${targetLabel}…`, {
            description: item.preview,
            duration: 2500,
          });
          setMode(targetMode);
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
    [getCurrentToolKey, setMode]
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
      const toolKey = getCurrentToolKey();
      const clean = getCleanState(toolKey);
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
  }, [getCurrentToolKey, getCleanState]);

  // ── Listen for OPEN_MY_DESIGNS / OPEN_HISTORY / OPEN_SHARE events ──
  // These let any page (Home, tools) open the drawers or trigger share via
  // window CustomEvents. The handlers are stable (defined above with useCallback),
  // so this effect only re-subscribes when they change (which is effectively never).
  useEffect(() => {
    const openDesigns = () => {
      setDesigns(getDesigns());
      setShowDesignsDrawer(true);
    };
    const openHistory = () => {
      setHistory(getHistory());
      setShowHistoryDrawer(true);
    };
    const openShare = () => {
      void handleShareLink();
    };
    window.addEventListener('OPEN_MY_DESIGNS', openDesigns);
    window.addEventListener('OPEN_HISTORY', openHistory);
    window.addEventListener('OPEN_SHARE', openShare);
    return () => {
      window.removeEventListener('OPEN_MY_DESIGNS', openDesigns);
      window.removeEventListener('OPEN_HISTORY', openHistory);
      window.removeEventListener('OPEN_SHARE', openShare);
    };
  }, [handleShareLink]);

  return (
    <>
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

export default GlobalPersistenceUI;
