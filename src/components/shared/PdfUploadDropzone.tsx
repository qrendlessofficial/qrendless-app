'use client';

/**
 * PdfUploadDropzone — shared gold-standard upload dropzone for ALL PDF tool pages.
 *
 * Renders the exact same dropzone UI first established by the PDF Compressor:
 *   - rounded-xl border-2 border-dashed p-8 sm:p-12 text-center
 *   - hover/dragOver styling with primary color + gradient
 *   - iLovePDF-style red SVG logo (or spinner when isProcessing)
 *   - "Drop PDF files here" h3 (changes to "Drop your PDF here" on dragOver)
 *   - "Drag & drop, click, or paste from clipboard" subtitle
 *   - "Select PDF files" button (rounded-full, FileText icon)
 *   - "🔒 100% browser-based · No upload to server · No signup" hint
 *   - optional error display
 *   - hidden file input INSIDE the dropzone (with the supplied ref + handlers)
 *
 * Accessibility: role="button", tabIndex=0, aria-label, Enter/Space keyboard
 * activation — all preserved verbatim from the compressor.
 *
 * Usage:
 *   <PdfUploadDropzone
 *     fileInputRef={fileInputRef}
 *     onDrop={handleDrop}
 *     onDragOver={handleDragOver}
 *     onDragLeave={handleDragLeave}
 *     onFileInput={handleFileInput}
 *     dragOver={dragOver}
 *     isProcessing={isProcessing}
 *     error={error}
 *     ariaLabel="Upload a PDF: click, drag and drop, or paste from clipboard"
 *     accept="application/pdf,.pdf"
 *     multiple
 *     buttonLabel="Select PDF files"
 *   />
 */

import type { ChangeEvent, DragEvent, RefObject } from 'react';
import { Loader2, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';

type PdfUploadDropzoneProps = {
  /** React ref to the hidden file input. Required. */
  fileInputRef: RefObject<HTMLInputElement>;
  /** Drag-event handlers from the parent. */
  onDrop: (e: DragEvent<HTMLDivElement>) => void;
  onDragOver: (e: DragEvent<HTMLDivElement>) => void;
  onDragLeave: (e: DragEvent<HTMLDivElement>) => void;
  /** onChange handler for the hidden file input. */
  onFileInput: (e: ChangeEvent<HTMLInputElement>) => void;
  /** Whether a drag operation is currently over the dropzone. */
  dragOver: boolean;
  /** Whether the parent is processing a file (shows spinner instead of logo). */
  isProcessing: boolean;
  /** Optional error string — shown as a red pill below the hint when truthy. */
  error?: string | null;
  /** Accessible label. Default: "Upload a PDF: click, drag and drop, or paste from clipboard". */
  ariaLabel?: string;
  /** File input `accept` attribute. Default: "application/pdf,.pdf". */
  accept?: string;
  /** Whether multiple files can be selected. Default: true. */
  multiple?: boolean;
  /** Button label. Default: "Select PDF files". */
  buttonLabel?: string;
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
  buttonLabel = 'Select PDF files',
}: PdfUploadDropzoneProps) {
  return (
    <div
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onClick={() => fileInputRef.current?.click()}
      className={`cursor-pointer rounded-xl border-2 border-dashed transition-all p-8 sm:p-12 text-center relative overflow-hidden ${dragOver ? 'border-primary bg-primary/5 scale-[1.02]' : 'border-primary/30 hover:border-primary hover:bg-primary/5 bg-gradient-to-br from-card to-muted/20'}`}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          fileInputRef.current?.click();
        }
      }}
      aria-label={ariaLabel}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={onFileInput}
        className="hidden"
      />
      <div className="inline-flex items-center justify-center mb-3">
        {isProcessing ? (
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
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
      <h3 className="text-sm sm:text-base font-bold text-foreground mb-3">
        {dragOver ? 'Drop your PDF here' : 'Drop PDF files here'}
      </h3>
      <p className="text-xs sm:text-sm text-muted-foreground mb-3">
        Drag &amp; drop, click, or paste from clipboard
      </p>
      <Button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          fileInputRef.current?.click();
        }}
        className="rounded-full px-6 py-2.5 h-auto"
      >
        <FileText className="h-4 w-4" /> {buttonLabel}
      </Button>
      <p className="mt-3 text-[11px] sm:text-xs text-muted-foreground">
        🔒 100% browser-based · No upload to server · No signup
      </p>
      {error && (
        <div className="mt-3 inline-block text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-1.5">
          {error}
        </div>
      )}
    </div>
  );
}
