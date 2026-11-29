'use client';

/**
 * PdfUploadDropzone — shared upload dropzone for ALL PDF tool pages.
 * ─────────────────────────────────────────────────────────────────────────────
 * iLovePDF parity restyle (owner request: "clean, no over text, no confusion"):
 *   · flat dashed border + card surface, full-width tall box (fills the pane)
 *   · PDF logo in a soft icon tile
 *   · ONE primary "Select PDF files" pill (whole box is still clickable)
 *   · ONE short line: "or drop PDFs here" — no mono badge line inside the box
 *   · tiny trust line below the box: "PDF · processed locally, never uploaded"
 *   · dragOver keeps the primary cue (solid border + tint + scale)
 *   · error state uses destructive tokens (works in dark mode automatically)
 * ADD-ONLY behaviour: new optional `onPasteFile` prop wires a real window
 * paste listener (with cleanup) so tools that promise "paste" in their copy
 * actually support it. The listener is mounted ONLY when the prop is provided.
 * Local input ref behaviour, keyboard support and aria are UNCHANGED.
 * Accepted-but-decorative props (subtitle/buttonLabel) stay in the contract so
 * existing callers keep compiling; they are no longer rendered.
 */

import { useEffect, useRef, type ChangeEvent, type ClipboardEvent, type DragEvent, type RefObject } from 'react';
import { Loader2 } from '@/components/shared/sprite-icons';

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
  /**
   * ADD-ONLY: when provided, the dropzone listens for window `paste` events
   * and forwards the first pasted file to this callback (cleanup on unmount).
   * Tools without their own paste listener should pass `(f) => void loadFile(f)`
   * so the upload flow fully matches the copy.
   */
  onPasteFile?: (file: File) => void;
  /** Kept for call-site compatibility — no longer rendered (box is fully clickable). */
  buttonLabel?: string;
  /** Kept for call-site compatibility — replaced by the short "or drop" line. */
  subtitle?: string;
  /** Trust line rendered under the box, e.g. ['PDF'] → "PDF · processed locally, never uploaded". */
  formatBadges?: string[];
  /**
   * ADD-ONLY: colour class for the trust line under the box. Defaults to
   * `text-muted-foreground` (correct on light pages). Tools whose upload state
   * sits on the full-indigo workspace background pass a light tone
   * (e.g. `text-white/80`) so the line stays readable — same-to-same with the
   * previous indigo design.
   */
  trustLineClassName?: string;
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
  onPasteFile,
  formatBadges = ['PDF'],
  trustLineClassName,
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

  // ADD-ONLY paste support: mounted only when the parent wires `onPasteFile`.
  useEffect(() => {
    if (!onPasteFile) return;
    const handler = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item.kind === 'file') {
          const f = item.getAsFile();
          if (f) {
            e.preventDefault();
            onPasteFile(f);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', handler);
    return () => window.removeEventListener('paste', handler);
  }, [onPasteFile]);

  return (
    <div className="w-full">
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
        className={`group relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 px-6 py-14 text-center transition-colors duration-200 sm:px-10 sm:py-16 ${
          dragOver
            ? 'border-solid border-primary bg-primary/5 shadow-[6px_6px_0_0_color-mix(in_oklab,var(--primary)_35%,transparent)]'
            : 'border-dashed border-border bg-white dark:bg-card shadow-[5px_5px_0_0_rgba(25,28,35,0.16)] hover:border-primary/60'
        }`}
      >
        <input
          ref={localInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={onFileInput}
          className="hidden"
        />

        {/* Icon tile — soft surface; PDF brand mark preserved */}
        <div
          className={`inline-flex items-center justify-center rounded-xl border p-4 transition-transform duration-200 ${
            dragOver
              ? 'scale-110 border-primary bg-primary/10'
              : 'border-border bg-background group-hover:scale-105'
          }`}
        >
          {isProcessing ? (
            <Loader2 className="h-9 w-9 animate-spin text-primary" />
          ) : (
            <svg
              viewBox="0 0 512 512"
              className="h-11 w-11"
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

        {/* iLovePDF pattern: one primary pill + one short drop line — minimal text */}
        <span className="mt-5 inline-flex items-center rounded-xl bg-primary px-7 py-3 text-sm font-bold text-primary-foreground shadow-md transition-colors group-hover:bg-primary/90 sm:text-base">
          Select PDF files
        </span>
        <span className="mt-2.5 text-sm text-muted-foreground">
          {dragOver ? 'Release to drop your PDF' : 'or drop PDFs here'}
        </span>

        {error && (
          <div className="mt-4 inline-block rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive">
            {error}
          </div>
        )}
      </div>

      {/* Tiny trust line below the box (outside the dashed area, non-intrusive) */}
      <p className={`mt-2 text-center text-[11px] ${trustLineClassName ?? 'text-muted-foreground'}`}>
        {formatBadges.join(' · ')} · processed locally, never uploaded
      </p>
    </div>
  );
}
