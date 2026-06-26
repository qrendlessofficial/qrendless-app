'use client';

/**
 * UploadJsonButton — Prominent "Upload JSON" button for tool landing pages
 * ─────────────────────────────────────────────────────────────────────────────
 * A single, eye-catching button that lets users load a saved `.json` design
 * file directly from a tool's FIRST page — without having to navigate to the
 * download page first.
 *
 * Why this exists
 * ───────────────
 * `DesignJsonButtons` (used on download pages) renders both Save + Load as
 * small icon buttons. But on a tool's landing page, a user who already saved
 * a design needs an obvious way to restore it. This component is that way:
 * one prominent "Upload JSON" button with an upload icon.
 *
 * It shares the EXACT same load logic as `DesignJsonButtons` (confirm →
 * readDesignFile → applyDesignState → onBeforeApply/onAfterApply hooks →
 * version/logo/clamp warnings), so behavior is identical — only the visual
 * presentation differs.
 *
 * Usage
 * ─────
 *   <UploadJsonButton store={useQRStore} onBeforeApply={...} onAfterApply={...} />
 *
 * Props mirror DesignJsonButtons (minus save-related ones):
 *   store          — the Zustand store API
 *   onBeforeApply  — pre-apply hook (e.g. QR Generator's resetFormData)
 *   onAfterApply   — post-apply hook (e.g. QR Generator's selectedCategoryId sync)
 *   label          — tool name for tooltips/toasts
 *   variant/size   — visual style (defaults: 'outline' / 'default')
 *   className      — extra classes
 */

import { useCallback, useRef } from 'react';
import { Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  applyDesignState,
  readDesignFile,
  type DesignStoreLike,
} from '@/lib/design-file';

export interface UploadJsonButtonProps {
  /** The Zustand store API (e.g. `useQRStore`). Used for getState/setState. */
  store: {
    getState: () => DesignStoreLike;
    setState?: (partial: Record<string, unknown>) => void;
  };
  /** Called after the user confirms, BEFORE applyDesignState. Use to clear merge-based fields. */
  onBeforeApply?: (storeState: DesignStoreLike) => void;
  /** Called after a successful apply. Use to sync derived fields (e.g. selectedCategoryId). */
  onAfterApply?: (
    storeState: DesignStoreLike,
    parsed: unknown,
    result: ReturnType<typeof applyDesignState>
  ) => void;
  /** Optional label prefix for tooltips/aria (e.g. the tool name). */
  label?: string;
  /** Button variant. Defaults to 'outline'. */
  variant?: 'outline' | 'default' | 'secondary' | 'ghost';
  /** Button size. Defaults to 'default'. */
  size?: 'sm' | 'default' | 'lg';
  /** Extra classes. */
  className?: string;
  /** Override the button label text. Defaults to "Upload JSON". */
  buttonText?: string;
}

export function UploadJsonButton({
  store,
  onBeforeApply,
  onAfterApply,
  label,
  variant = 'outline',
  size = 'default',
  className,
  buttonText = 'Upload JSON',
}: UploadJsonButtonProps) {
  const loadDesignInputRef = useRef<HTMLInputElement>(null);

  const handleLoadDesignClick = useCallback(() => {
    loadDesignInputRef.current?.click();
  }, []);

  const handleLoadDesignFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;

      const ok = window.confirm(
        'Loading this design will replace your current work. Continue?'
      );
      if (!ok) return;

      try {
        const parsed = await readDesignFile(file);
        const storeState = store.getState();

        // Tool-specific pre-apply hook (e.g. QR Generator clears formData
        // because its setFormData merges instead of replacing).
        if (onBeforeApply) {
          try {
            onBeforeApply(storeState);
          } catch (hookErr) {
            console.warn('[UploadJsonButton] onBeforeApply threw (ignored):', hookErr);
          }
        }

        const result = applyDesignState(storeState, parsed, file.name);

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
            console.warn('[UploadJsonButton] onAfterApply threw (ignored):', hookErr);
          }
        }

        // Version mismatch warning (non-blocking).
        if (result.versionMismatch) {
          const vInfo =
            result.fileVersion === null
              ? 'an unknown version'
              : `version ${result.fileVersion}`;
          toast.warning('Design version mismatch', {
            description: `This design was saved with ${vInfo} of QRForge. Some settings may not restore correctly.`,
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
        console.error('[UploadJsonButton] Load design failed:', err);
        toast.error('Could not load design', {
          description:
            err instanceof Error ? err.message : 'Invalid design file.',
        });
      }
    },
    [store, onBeforeApply, onAfterApply]
  );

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
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant={variant}
            size={size}
            onClick={handleLoadDesignClick}
            className={`gap-2 border-violet-300 dark:border-violet-800 text-violet-700 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/30 ${className ?? ''}`}
          >
            <Upload className="h-4 w-4" />
            {buttonText}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-xs">
            Load a saved .json {labelText} file to restore your design
          </p>
        </TooltipContent>
      </Tooltip>
    </>
  );
}

export default UploadJsonButton;
