'use client';

/**
 * DesignJsonButtons — Universal Save/Load Design JSON Component
 * ─────────────────────────────────────────────────────────────────────────────
 * A single self-contained component that gives ANY tool "Save JSON" and
 * "Load JSON" buttons in one line:
 *
 *   <DesignJsonButtons store={useMyToolStore} />
 *
 * How it works
 * ────────────
 * Save  → serializes the tool's Zustand store via `serializeDesignState()`
 *         (from `@/lib/design-file`) and triggers a `.json` download.
 * Load  → picks a `.json` file, confirms, parses via `readDesignFile()`,
 *         applies via `applyDesignState()` (clamps numerics, uses setters),
 *         surfaces version/logo/clamp warnings as toasts.
 *
 * 100% browser-based — zero server calls. The JSON format is identical across
 * every tool that uses this component, so a design saved in one tool can be
 * loaded in another (overlapping fields restore; tool-specific fields are
 * ignored by `applyDesignState`).
 *
 * Future tools
 * ────────────
 * Any new tool added under `ToolContentRouter` gets Save/Load JSON automatically by
 * dropping in `<DesignJsonButtons store={useNewToolStore} />`. No other config.
 *
 * Tool-specific hooks (optional)
 * ──────────────────────────────
 *   saveDisabled    — gate the Save button (e.g. `!qrGenerated`)
 *   filename        — override the saved filename (default: store.filename or
 *                     'qrendless-design')
 *   onBeforeApply   — called after confirm, before applyDesignState (e.g. QR
 *                     Generator needs `store.resetFormData()` because its
 *                     `setFormData` merges instead of replacing)
 *   onAfterApply    — called after a successful apply (e.g. QR Generator syncs
 *                     `selectedCategoryId` from the restored `selectedTypeId`)
 *   className        — wrapper styling
 *   size             — 'sm' (default) or 'default'
 *   label            — optional aria label / tooltip prefix
 */

import { useCallback, useRef, useState } from 'react';
import { Save, FolderOpen } from '@/components/shared/sprite-icons';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  serializeDesignState,
  applyDesignState,
  downloadDesignJson,
  readDesignFile,
  type DesignStoreLike,
} from '@/lib/design-file';
import { logger } from '@/lib/logger';

// ─── Store API type ─────────────────────────────────────────────────────────
// Import from design-file.ts — single source of truth. Both `useQRStore.getState()`
// and `useQRStore.setState({...})` are covered. Kept loose so any Zustand store
// (or any object with these methods) works.
import type { DesignStoreApi as ImportedDesignStoreApi } from '@/lib/design-file';
export type DesignStoreApi = ImportedDesignStoreApi;

export interface DesignJsonButtonsProps {
  /** The Zustand store API (e.g. `useQRStore`). Used for getState/setState. */
  store: DesignStoreApi;
  /** Override the saved filename (without extension). Default: store.filename or 'qrendless-design'. */
  filename?: string;
  /** Disable the Save button (e.g. when nothing has been generated yet). */
  saveDisabled?: boolean;
  /** Hide the Save JSON button entirely (e.g. when a tool uses My Designs +
   *  History drawers instead). Load JSON remains visible. */
  hideSave?: boolean;
  /** Called after the user confirms, BEFORE applyDesignState. Use to clear merge-based fields. */
  onBeforeApply?: (storeState: DesignStoreLike) => void;
  /** Called after a successful apply. Use to sync derived fields (e.g. selectedCategoryId). */
  onAfterApply?: (storeState: DesignStoreLike, parsed: unknown, result: ReturnType<typeof applyDesignState>) => void;
  /** Wrapper className. */
  className?: string;
  /** Button size. Defaults to 'sm'. */
  size?: 'sm' | 'default';
  /** Optional label prefix for tooltips/aria (e.g. the tool name). */
  label?: string;
}

export function DesignJsonButtons({
  store,
  filename,
  saveDisabled = false,
  hideSave = false,
  onBeforeApply,
  onAfterApply,
  className,
  size = 'sm',
  label,
}: DesignJsonButtonsProps) {
  const loadDesignInputRef = useRef<HTMLInputElement>(null);
  const [showLoadConfirm, setShowLoadConfirm] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);

  // ── Save JSON ────────────────────────────────────────────────────────────
  const handleSaveDesign = useCallback(() => {
    try {
      const storeState = store.getState();
      const design = serializeDesignState(storeState);
      const storeFilename = (storeState as Record<string, unknown>).filename;
      const name =
        (filename || (typeof storeFilename === 'string' ? storeFilename : '') || 'qrendlesspro-design')
          .trim() || 'qrendlesspro-design';
      downloadDesignJson(design, name);
      toast.success('Design saved', {
        description: `${name}.json — includes your design settings${
          (storeState as Record<string, unknown>).logoDataUrl ? ' + logo' : ''
        }.`,
        duration: 4000,
      });
    } catch (e) {
      logger.error('[DesignJsonButtons] Save design failed:', e);
      toast.error('Could not save design', { description: 'Please try again.' });
    }
  }, [store, filename]);

  // ── Load JSON ────────────────────────────────────────────────────────────
  const handleLoadDesignClick = useCallback(() => {
    loadDesignInputRef.current?.click();
  }, []);

  const handleLoadDesignFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      setPendingFile(file);
      setShowLoadConfirm(true);
    },
    []
  );

  const confirmLoadDesign = useCallback(async () => {
    setShowLoadConfirm(false);
    if (!pendingFile) return;
    const file = pendingFile;
    setPendingFile(null);

    try {
      const parsed = await readDesignFile(file);
      const storeState = store.getState();

      // Tool-specific pre-apply hook (e.g. QR Generator clears formData
      // because its setFormData merges instead of replacing).
      if (onBeforeApply) {
        try {
          onBeforeApply(storeState);
        } catch (hookErr) {
          logger.warn('[DesignJsonButtons] onBeforeApply threw (ignored):', hookErr);
        }
      }

      const result = applyDesignState(store, parsed, file.name);

      if (!result.applied) {
        toast.error('Could not load design', {
          description:
            result.warnings[0] ||
            'The file does not contain any recognizable settings.',
        });
        return;
      }

      // Tool-specific post-apply hook (e.g. QR Generator syncs
      // selectedCategoryId from the restored selectedTypeId).
      if (onAfterApply) {
        try {
          onAfterApply(storeState, parsed, result);
        } catch (hookErr) {
          logger.warn('[DesignJsonButtons] onAfterApply threw (ignored):', hookErr);
        }
      }

      // Version mismatch warning (non-blocking).
      if (result.versionMismatch) {
        const vInfo =
          result.fileVersion === null
            ? 'an unknown version'
            : `version ${result.fileVersion}`;
        toast.warning('Design version mismatch', {
          description: `This design was saved with ${vInfo} of QREndless. Some settings may not restore correctly.`,
          duration: 6000,
        });
      }

      // Logo-missing warning (non-blocking).
      if (result.logoMissing) {
        toast.warning('Logo not included', {
          description:
            'Your logo was not included in the saved design file and needs to be re-uploaded.',
          duration: 7000,
        });
      }

      // Any clamping warnings.
      for (const w of result.warnings) {
        toast.info('Design adjusted', { description: w, duration: 5000 });
      }

      toast.success('Design loaded successfully', {
        description: file.name,
        duration: 4000,
      });
    } catch (err) {
      logger.error('[DesignJsonButtons] Load design failed:', err);
      toast.error('Could not load design', {
        description:
          err instanceof Error ? err.message : 'Invalid design file.',
      });
    }
  }, [pendingFile, store, onBeforeApply, onAfterApply]);

  const labelText = label ? `${label} design` : 'design';

  return (
    <>
      <input
        ref={loadDesignInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleLoadDesignFile}
        className="hidden"
        aria-hidden="true"
      />
      <div className={className ?? 'flex items-center gap-1.5'}>
        <TooltipProvider>
          {!hideSave && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size={size}
                  onClick={handleSaveDesign}
                  disabled={saveDisabled}
                  className="gap-1.5 text-[11px] font-medium border-primary/30 dark:border-primary text-primary dark:text-foreground hover:bg-primary/5 dark:hover:bg-primary/30"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Save JSON</span>
                  <span className="sm:hidden">Save</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Download {labelText} as .json (re-loadable backup)</p>
              </TooltipContent>
            </Tooltip>
          )}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size={size}
                onClick={handleLoadDesignClick}
                className="gap-1.5 text-[11px] font-medium border-primary/30 dark:border-primary text-primary dark:text-foreground hover:bg-primary/5 dark:hover:bg-primary/30"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Load JSON</span>
                <span className="sm:hidden">Load</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p className="text-xs">Load a .json {labelText} file (replaces current work)</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
      <AlertDialog open={showLoadConfirm} onOpenChange={setShowLoadConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace current design?</AlertDialogTitle>
            <AlertDialogDescription>
              Loading this design will replace your current work. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmLoadDesign}>Load Design</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default DesignJsonButtons;
