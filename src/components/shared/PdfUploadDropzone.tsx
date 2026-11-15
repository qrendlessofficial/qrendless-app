'use client';

/**
 * PdfUploadDropzone — shared upload dropzone for ALL PDF tool pages.
 * ─────────────────────────────────────────────────────────────────────────────
 * UI REDESIGN 2026 — SAME prop contract as before (drop-in replacement).
 * Only presentation changed:
 *   · dashed border + card surface (was solid border on flat white)
 *   · PDF logo sits in a hard-shadow icon tile; tile flips to brand-primary on dragOver
 *   · dragOver: brand-primary fill + solid border + slight scale (clear "release" cue)
 *   · mono uppercase format chips + kbd-styled paste hint
 *   · browse button gets the signature hard shadow + hover lift
 *   · error state uses destructive tokens (works in dark mode automatically)
 * Local input ref behaviour, keyboard support and aria are UNCHANGED.
 */

import { useRef, type ChangeEvent, type DragEvent, type RefObject } from 'react';
import { Loader2, FileText } from '@/components/shared/sprite-icons';

type PdfUploadDropzoneProps = {
  fileInputRef: RefObject<HTMLInputElement>;
  onDrop: (e: DragEvent<HTMLDivElement>) => void;
  onDragOver: (e: DragEvent<HTMLDivElement>) => void;
  onDragLeave: (e: DragEvent<HTMLDivElement>) => void;
  onFileInput: (e: ChangeEvent<HTMLInputElement>) => void;
  dragOver: boolean;
  isProcessing: boolean;
  error?: string | null;
  ariaLabel?: string;
  accept?: string;
  multiple?: boolean;
  buttonLabel?: string;
  subtitle?: string;
  formatBadges?: string[];
};

export default function PdfUploadDropzone({
  fileInputRef,
  onDrop,
  onDragOver,
  onDragLeave,
  onFileInput,
  dragOver,
  isProcessing,
  error,
  ariaLabel = 'Upload a PDF: click, drag and drop, or paste from clipboard',
  accept = 'application/pdf,.pdf',
  multiple = true,
  buttonLabel = 'Select PDF',
  subtitle = 'Your PDF never leaves your device. You can also paste from clipboard with Ctrl+V (Cmd+V on Mac).',
  formatBadges = ['PDF'],
}: PdfUploadDropzoneProps) {
  // IMPORTANT: This component renders its OWN file input with a LOCAL ref.
  // It must NOT attach the parent's `fileInputRef` to the internal input —
  // when this component unmounts (after files are loaded), React nulls the
  // shared ref, which permanently breaks every "Add more" button in the
  // parent's workspace view (ref.current = null → click() never fires).
  const localInputRef = useRef<HTMLInputElement>(null);
  const openPicker = () => {
    const el = localInputRef.current ?? fileInputRef.current;
    el?.click();
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={openPicker}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openPicker();
          }
        }}
        aria-label={ariaLabel}
        className={`group relative cursor-pointer overflow-hidden rounded-xl border-2 px-6 py-12 text-center transition-all duration-200 sm:px-10 sm:py-14 ${
          dragOver
            ? 'scale-[1.01] border-solid border-primary bg-primary/5 shadow-[6px_6px_0_0_color-mix(in_oklab,var(--primary)_35%,transparent)]'
            : 'border-dashed border-border bg-card hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-[0_10px_30px_-12px_color-mix(in_oklab,var(--primary)_35%,transparent)]'
        }`}
        style={{
          backgroundImage: dragOver
            ? undefined
            : 'radial-gradient(color-mix(in oklab, var(--primary) 7%, transparent) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <input
          ref={localInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={onFileInput}
          className="hidden"
        />

        {/* Icon tile — hard shadow, flips to brand-primary while dragging */}
        <div
          className={`inline-flex items-center justify-center rounded-xl border-2 p-3 transition-all duration-200 group-hover:scale-105 ${
            dragOver
              ? 'scale-110 rotate-3 border-primary bg-primary/10 shadow-[3px_3px_0_0_color-mix(in_oklab,var(--primary)_45%,transparent)]'
              : 'border-foreground/80 bg-background shadow-[3px_3px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)]'
          }`}
        >
          {isProcessing ? (
            <Loader2 className="h-12 w-12 animate-spin text-primary sm:h-14 sm:w-14" />
          ) : (
            <svg
              viewBox="0 0 512 512"
              className="h-12 w-12 sm:h-14 sm:w-14"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path fill="#C30B15" d="M511.344,274.266C511.77,268.231,512,262.143,512,256C512,114.615,397.385,0,256,0S0,114.615,0,256c0,117.769,79.53,216.949,187.809,246.801L511.344,274.266z" />
              <path fill="#85080E" d="M511.344,274.266L314.991,77.913L119.096,434.087l68.714,68.714C209.522,508.787,232.385,512,256,512C391.243,512,501.976,407.125,511.344,274.266z" />
              <polygon fill="#FFFFFF" points="278.328,333.913 255.711,77.913 119.096,77.913 119.096,311.652" />
              <polygon fill="#E8E6E6" points="392.904,311.652 392.904,155.826 337.252,133.565 314.991,77.913 255.711,77.913 256.067,333.913" />
              <polygon fill="#FFFFFF" points="314.991,155.826 314.991,77.913 392.904,155.826" />
              <rect x="119.096" y="311.652" fill="#FC0F1A" width="273.809" height="122.435" />
              <path fill="#FFFFFF" d="M204.871,346.387c13.547,0,21.341,6.659,21.341,18.465c0,12.412-7.795,19.601-21.341,19.601h-9.611v14.909h-13.471v-52.975L204.871,346.387L204.871,346.387z M195.26,373.858h8.93c5.904,0,9.308-2.952,9.308-8.552c0-5.525-3.406-8.324-9.308-8.324h-8.93V373.858z" />
              <path fill="#FFFFFF" d="M257.928,346.387c16.649,0,28.152,10.746,28.152,26.487c0,15.666-11.655,26.488-28.683,26.488h-22.25v-52.975H257.928z M248.619,388.615h9.611c8.249,0,14.151-6.357,14.151-15.665c0-9.384-6.205-15.817-14.757-15.817h-9.006V388.615z" />
              <path fill="#FFFFFF" d="M308.563,356.982v12.26h23.763v10.596h-23.763v19.525h-13.471v-52.975h39.277v10.595h-25.806V356.982z" />
            </svg>
          )}
        </div>

        <h3 className="mb-2 mt-4 text-lg font-bold leading-snug text-foreground sm:text-xl">
          {dragOver ? 'Release to drop your PDF' : 'Click to upload, or drag & drop'}
        </h3>

        <p className="mx-auto mb-4 max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
          {subtitle}
        </p>

        {/* Format chips — mono, uppercase, workshop-label style */}
        <div className="mb-4 flex flex-wrap items-center justify-center gap-1.5">
          {formatBadges.map((badge) => (
            <span
              key={badge}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground transition-colors group-hover:border-primary/40 group-hover:text-foreground"
            >
              <span className="h-1 w-1 rounded-full bg-primary" />
              {badge}
            </span>
          ))}
          <span className="ml-1 hidden items-center gap-1 text-[10px] font-semibold text-muted-foreground sm:inline-flex">
            or paste
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[9.5px] font-semibold text-foreground">
              Ctrl V
            </kbd>
          </span>
        </div>

        {/* Browse button — signature hard shadow + lift */}
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-[3px_3px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-[4px_4px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)]">
          <FileText className="h-4 w-4" />
          {buttonLabel}
        </span>

        {error && (
          <div className="mt-4 inline-block rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
