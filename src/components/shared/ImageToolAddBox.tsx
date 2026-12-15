'use client';

import type { ReactNode, RefObject, ChangeEvent, DragEvent } from 'react';
import { ImageIcon } from '@/components/shared/sprite-icons';

/**
 * ImageToolAddBox — the PDF-family "add more" box for image tools.
 *
 * A compact dashed upload tile that lives INSIDE the main preview pane of an
 * image tool's split-view workspace. The user swaps in a new image right from
 * the dashboard without ever closing the workspace — same-to-same role as the
 * PDF tools' persistent "Add more PDFs" box (Owner requirement: "1 extra image
 * upload box added — pdf tool under have add more box same box used here —
 * without close anything access all image tools").
 *
 * Contract (identical to the pre-upload dropzone of the hosting tool):
 *   • Renders its own hidden <input type=file> with the caller's ref — the
 *     host mounts it only while an image is loaded, where it is the ONLY
 *     mounted input, so sharing the host's fileInputRef is safe.
 *   • Click / Enter / Space open the picker; drag & drop feeds the host's
 *     drop handler. The file then flows through the host's normal load path
 *     (identical validation, identical state shape, zero engine changes).
 *
 * Visual language: the ImageToolShell reference tile — white/10 surface on the
 * indigo gradient preview pane, dashed white border, inline glyph + label.
 */

type ImageToolAddBoxProps = {
  /** Dedicated hidden file input — host's fileInputRef (only mounted input post-upload). */
  fileInputRef: RefObject<HTMLInputElement>;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onDrop: (e: DragEvent<HTMLDivElement>) => void;
  onDragOver: (e: DragEvent<HTMLDivElement>) => void;
  onDragLeave: (e: DragEvent<HTMLDivElement>) => void;
  accept?: string;
  multiple?: boolean;
  /** Tile label. Defaults to the swap-in wording. */
  label?: ReactNode;
  /** Aria label for the tile (defaults from the label wording). */
  ariaLabel?: string;
};

export default function ImageToolAddBox({
  fileInputRef,
  onChange,
  onDrop,
  onDragOver,
  onDragLeave,
  accept = 'image/*',
  multiple = false,
  label = 'Add / replace image — click or drop a new file',
  ariaLabel = 'Add or replace image: click or drop a new file',
}: ImageToolAddBoxProps) {
  return (
    <div className="shrink-0 relative z-10 px-3 sm:px-5 lg:px-7 pb-2 sm:pb-4">
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={onChange}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        role="button"
        tabIndex={0}
        aria-label={ariaLabel}
        className="group flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-white/30 bg-white/10 px-4 py-2.5 text-center text-xs font-semibold text-white transition-colors duration-200 hover:border-white/60 hover:bg-white/15 sm:text-sm"
      >
        <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </div>
    </div>
  );
}
