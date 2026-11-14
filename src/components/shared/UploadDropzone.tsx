'use client';

/**
 * UploadDropzone — ONE universal Blueprint Bench dropzone for every tool.
 * ─────────────────────────────────────────────────────────────────────────────
 * UI REDESIGN 2026 — use this for ALL remaining ad-hoc upload surfaces so the
 * whole site shares one upload box (see DROPZONE-UNIFY.md for the file map).
 *
 * Self-contained: own hidden input + local ref (never steals the parent's ref —
 * the unmount-null bug that broke "Add more" buttons), click/drag/keyboard
 * handling, processing + error states, format chips, kbd paste hint.
 * Paste stays page-level (pages that already listen for paste keep theirs).
 *
 * Usage:
 *   <UploadDropzone
 *     accept="image/*"
 *     multiple
 *     onFiles={(files) => handleFiles(files)}
 *     title="Click to upload, or drag & drop"
 *     subtitle="Your files never leave your device."
 *     badges={['JPG', 'PNG', 'WebP']}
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
  /** Main line (bold, display face via global h3 rule). */
  title?: string;
  /** Muted explanation under the title. */
  subtitle?: string;
  /** Mono uppercase chips, e.g. ['JPG','PNG'] */
  badges?: string[];
  /** Custom icon node; defaults to image/file mark by accept string. */
  icon?: ReactNode;
  /** Show spinner instead of the icon. */
  processing?: boolean;
  /** Inline error line (destructive tokens). */
  error?: string | null;
  /** Hide the paste hint (pages with their own paste handling). */
  hidePasteHint?: boolean;
  ariaLabel?: string;
  className?: string;
};

export default function UploadDropzone({
  onFiles,
  accept = '*/*',
  multiple = false,
  title = 'Click to upload, or drag & drop',
  subtitle = 'Your files never leave your device — everything runs in your browser.',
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
    <FileImage className="h-12 w-12 text-primary sm:h-14 sm:w-14" />
  ) : (
    <FileText className="h-12 w-12 text-primary sm:h-14 sm:w-14" />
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
        className={`group relative cursor-pointer overflow-hidden rounded-xl border-2 p-8 text-center transition-all duration-200 sm:p-12 ${
          dragOver
            ? 'scale-[1.01] border-solid border-signal bg-signal/5 shadow-[6px_6px_0_0_color-mix(in_oklab,var(--signal)_35%,transparent)]'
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

        {/* Icon tile — hard shadow; flips to signal while dragging */}
        <div
          className={`inline-flex items-center justify-center rounded-xl border-2 p-3 transition-all duration-200 group-hover:scale-105 ${
            dragOver
              ? 'scale-110 rotate-3 border-signal bg-signal/10 shadow-[3px_3px_0_0_color-mix(in_oklab,var(--signal)_45%,transparent)]'
              : 'border-foreground/80 bg-background shadow-[3px_3px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)]'
          }`}
        >
          {processing ? (
            <Loader2 className="h-12 w-12 animate-spin text-primary sm:h-14 sm:w-14" />
          ) : (
            (icon ?? defaultIcon)
          )}
        </div>

        <h3 className="mt-3.5 mb-2 text-lg font-bold leading-snug text-foreground sm:text-xl">
          {dragOver ? 'Release to drop' : title}
        </h3>

        <p className="mx-auto mb-4 max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
          {subtitle}
        </p>

        {(badges?.length || !hidePasteHint) && (
          <div className="mb-4 flex flex-wrap items-center justify-center gap-1.5">
            {badges?.map((b) => (
              <span
                key={b}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground transition-colors group-hover:border-primary/40 group-hover:text-foreground"
              >
                <span className="h-1 w-1 rounded-full bg-signal" />
                {b}
              </span>
            ))}
            {!hidePasteHint && (
              <span className="ml-1 hidden items-center gap-1 font-mono text-[10px] text-muted-foreground sm:inline-flex">
                or paste
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-foreground">
                  Ctrl V
                </kbd>
              </span>
            )}
          </div>
        )}

        {/* Browse button — signature hard shadow + lift */}
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-[3px_3px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-[4px_4px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)] sm:text-sm">
          {isImage ? <FileImage className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
          Browse {multiple ? 'Files' : 'File'}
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
