'use client';

/**
 * UploadDropzone — ONE universal Blueprint Bench dropzone for every tool.
 * ─────────────────────────────────────────────────────────────────────────────
 * Upload box unification — reference design (same-to-same with image & PDF
 * tool families): flat dashed surface, soft icon tile with signal-orange line
 * glyph, bold title, ONE mono format line, mono tip below the box. No browse
 * button — the whole box is clickable (with full keyboard support).
 *
 * Self-contained: own hidden input + local ref (never steals the parent's ref —
 * the unmount-null bug that broke "Add more" buttons), click/drag/keyboard
 * handling, processing + error states, mono format line, paste tip.
 * Paste stays page-level (pages that already listen for paste keep theirs).
 *
 * Usage:
 *   <UploadDropzone
 *     accept="image/*"
 *     multiple
 *     onFiles={(files) => handleFiles(files)}
 *     title="Drop an image, click to browse, or paste"
 *     badges={['PNG', 'JPEG', 'WebP']}
 *   />
 */

import { useRef, useState, type DragEvent, type ReactNode } from 'react';
import { Loader2, FileImage, FileText } from '@/components/shared/sprite-icons';

type UploadDropzoneProps = {
  /** Called with the picked/dropped files — the only required wiring. */
  onFiles: (files: File[]) => void;
  /** input[accept], e.g. "image/*" or "application/pdf,.pdf" */
  accept?: string;
  multiple?: boolean;
  /** Main line (bold). */
  title?: string;
  /** Muted mono line under the title (used when no badges are given). */
  subtitle?: string;
  /** Mono uppercase chips rendered as one dotted line, e.g. ['JPG','PNG']. */
  badges?: string[];
  /** Custom icon node; defaults to a signal-orange line mark by accept string. */
  icon?: ReactNode;
  /** Show spinner instead of the icon. */
  processing?: boolean;
  /** Inline error line (destructive tokens). */
  error?: string | null;
  /** Hide the paste tip under the box (pages with their own paste handling). */
  hidePasteHint?: boolean;
  ariaLabel?: string;
  className?: string;
};

export default function UploadDropzone({
  onFiles,
  accept = '*/*',
  multiple = false,
  title = 'Drop a file, click to browse, or paste',
  subtitle,
  badges,
  icon,
  processing = false,
  error,
  hidePasteHint = false,
  ariaLabel = 'Upload: click, drag and drop',
  className = '',
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const isImage = accept.includes('image');
  const defaultIcon = isImage ? (
    <FileImage className="h-9 w-9 text-signal" />
  ) : (
    <FileText className="h-9 w-9 text-primary" />
  );

  const emit = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    onFiles(Array.from(list));
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    emit(e.dataTransfer.files);
  };

  const monoLine = badges?.length
    ? `${badges.join(' · ')} · processed locally, never uploaded`
    : subtitle;

  return (
    <div className={`mx-auto max-w-3xl ${className}`}>
      <div
        role="button"
        tabIndex={0}
        aria-label={ariaLabel}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDrop={onDrop}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        className={`group relative cursor-pointer overflow-hidden rounded-xl border-2 px-6 py-14 text-center transition-colors duration-200 sm:px-10 sm:py-16 ${
          dragOver
            ? 'border-solid border-primary bg-primary/5'
            : 'border-dashed border-border bg-card hover:border-primary/60'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) => {
            emit(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />

        {/* Icon tile — soft surface, gentle hover scale */}
        <div
          className={`inline-flex items-center justify-center rounded-xl border p-4 transition-transform duration-200 ${
            dragOver
              ? 'scale-110 border-primary bg-primary/10'
              : 'border-border bg-background group-hover:scale-105'
          }`}
        >
          {processing ? (
            <Loader2 className="h-9 w-9 animate-spin text-primary" />
          ) : (
            (icon ?? defaultIcon)
          )}
        </div>

        <h3 className="mt-4 mb-2.5 text-xl font-bold leading-snug tracking-[-0.01em] text-foreground sm:text-2xl">
          {dragOver ? 'Release to drop' : title}
        </h3>

        {monoLine && (
          <p className="font-mono text-xs text-muted-foreground sm:text-sm">
            {monoLine}
          </p>
        )}

        {error && (
          <div className="mt-4 inline-block rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive">
            {error}
          </div>
        )}
      </div>

      {!hidePasteHint && (
        <p className="mt-4 font-mono text-xs leading-relaxed text-muted-foreground sm:text-sm">
          Tip: paste straight from your clipboard (Ctrl/⌘+V). Files are processed locally — they never leave this tab.
        </p>
      )}
    </div>
  );
}
