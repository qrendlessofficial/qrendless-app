import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, Loader2, ShieldCheck } from 'lucide-react';
import { COLOR_LOCK, RESPONSIVE_LOCK } from '../../config/designTokens';

interface PdfDropzoneProps {
  accept?: string;
  multiple?: boolean;
  label?: string;
  hint?: string;
  onFiles: (files: File[]) => void;
  disabled?: boolean;
}

function matchesAccept(file: File, accept: string): boolean {
  if (!accept || accept === '*/*') return true;
  const tokens = accept.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();
  return tokens.some((tok) => {
    if (tok.startsWith('.')) return name.endsWith(tok);
    if (tok.endsWith('/*')) return type.startsWith(tok.slice(0, -1));
    return type === tok;
  });
}

export function PdfDropzone({
  accept = 'application/pdf,.pdf',
  multiple = false,
  label = 'Drop PDF file here or click to browse',
  hint = 'Click, drag, or paste — processed 100% locally in your browser',
  onFiles,
  disabled = false,
}: PdfDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleSelect = (list: FileList | null) => {
    if (!list || list.length === 0 || disabled) return;
    onFiles(Array.from(list));
    if (inputRef.current) inputRef.current.value = '';
  };

  useEffect(() => {
    if (disabled) return;
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const items = e.clipboardData?.files;
      if (!items || items.length === 0) return;
      const valid = Array.from(items).filter((f) => matchesAccept(f, accept));
      if (!valid.length) return;
      e.preventDefault();
      onFiles(multiple ? valid : [valid[0]]);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [accept, multiple, disabled, onFiles]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={() => !disabled && inputRef.current?.click()}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleSelect(e.dataTransfer.files);
      }}
      className={`w-full rounded-2xl sm:rounded-3xl border-2 border-dashed p-6 sm:p-10 text-center transition-colors duration-150 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
        dragging
          ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/40'
          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-primary-500 hover:bg-slate-50/80 dark:hover:bg-slate-800/70'
      } ${disabled ? 'opacity-60 pointer-events-none' : ''}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => handleSelect(e.target.files)}
        className="hidden"
      />
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-600 text-white shadow-sm">
        <FileUp className="h-7 w-7" />
      </div>
      <p className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white mb-1.5">
        {label}
      </p>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 inline-flex items-center justify-center gap-1.5">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <span>{hint}</span>
      </p>
    </div>
  );
}

export function PdfStatusBanner({
  error,
  success,
  busyLabel,
}: {
  error?: string | null;
  success?: string | null;
  busyLabel?: string | null;
}) {
  if (!error && !success && !busyLabel) return null;
  return (
    <div className="space-y-2 mb-1">
      {busyLabel && (
        <div className="flex items-center gap-2.5 rounded-xl border border-primary-300 dark:border-primary-700 bg-primary-50 dark:bg-primary-950/70 px-3.5 py-2.5 text-xs font-semibold text-primary-800 dark:text-primary-200">
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
          <span>{busyLabel}</span>
        </div>
      )}
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/70 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span className="break-words">{error}</span>
        </div>
      )}
      {success && !busyLabel && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/70 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span className="break-words">{success}</span>
        </div>
      )}
    </div>
  );
}

export const PDF_INPUT_CLASS = `${COLOR_LOCK.surface.inputShell} ${RESPONSIVE_LOCK.inputText} w-full bg-white dark:bg-slate-950 px-3.5 py-2.5 font-medium rounded-xl`;
export const PDF_LABEL_CLASS = 'block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5';
