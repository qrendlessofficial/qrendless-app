'use client';

/**
 * RelatedPdfTools — shared A-Z grid of ALL 44 PDF tools.
 *
 * UI UNIFICATION: the visual implementation now lives in the site-wide
 * RelatedToolGrid (src/components/shared/ToolLanding.tsx) so every tool
 * family renders the identical "More tools" section. This wrapper keeps the
 * public contract (ALL_PDF_TOOLS export + currentHref prop) untouched for
 * the 44 PDF clients — same links, same order, same layout.
 *
 * Usage:
 *   <RelatedPdfTools currentHref="/pdf-compressor/" />
 *
 * The current page is excluded so the grid never links back to itself.
 * The list is alphabetised by tool label for a stable, predictable order.
 */

import {
  Minimize2,
  Merge,
  Scissors,
  FileImage,
  FileText,
  RotateCw,
  Code2,
  FileCode,
  Crop,
  Trash2,
  ArrowUpDown,
  Droplets,
  Hash,
  Lock,
  Unlock,
  Info,
  LayoutGrid,
  EyeOff,
  GitCompareArrows,
  Braces,
  FileInput,
  Type,
  BookOpen,
  Columns2,
  ClipboardList,
  Contrast,
  AlignCenter,
  Images,
  Brush,
  PenTool,
  ScanLine,
  FileType,
  FileStack,
  ListOrdered,
  Link2,
  FileArchive,
  Bookmark,
  ImagePlus,
  Square,
  Eraser,
  Pencil,
  FlipHorizontal,
} from '@/components/shared/sprite-icons';
import { RelatedToolGrid } from '@/components/shared/ToolLanding';
import type { LucideIcon } from 'lucide-react';

export type PdfTool = {
  href: string;
  /** Short label shown on the card title (e.g. "PDF Compressor"). */
  label: string;
  /** Lucide icon component. */
  icon: LucideIcon;
  /** One-line subtitle shown under the title (e.g. "Shrink PDF file size"). */
  subtitle: string;
};

/**
 * Canonical, alphabetised list of ALL 44 PDF tools.
 * Source of truth: matches ContentPageShell ALL_TOOLS_NAV PDF entries.
 * Order: alphabetised by `label` (Add Text to PDF first, Watermark last).
 */
export const ALL_PDF_TOOLS: PdfTool[] = [
  { href: '/pdf-add-image/',       label: 'Add Image to PDF',  icon: ImagePlus,        subtitle: 'Place logos, photos, stamps' },
  { href: '/pdf-add-text/',        label: 'Add Text to PDF',   icon: Type,             subtitle: 'Add text to PDF' },
  { href: '/blank-pdf/',           label: 'Blank PDF Maker',   icon: FileStack,        subtitle: 'Create empty PDF pages' },
  { href: '/html-to-pdf/',         label: 'HTML to PDF',       icon: FileCode,         subtitle: 'Convert HTML to PDF' },
  { href: '/image-to-pdf/',        label: 'Image to PDF',      icon: FileImage,        subtitle: 'Convert images into a PDF' },
  { href: '/jpg-to-pdf/',          label: 'JPG to PDF',        icon: FileText,         subtitle: 'Convert JPG to PDF' },
  { href: '/pdf-annotate/',        label: 'PDF Annotate',      icon: Brush,            subtitle: 'Highlight, draw and note up PDF' },
  { href: '/pdf-attachments/',     label: 'PDF Attachments',   icon: FileArchive,      subtitle: 'Add or remove embedded files' },
  { href: '/pdf-booklet/',         label: 'PDF Booklet',       icon: Columns2,         subtitle: 'Fold-ready booklets and N-up' },
  { href: '/pdf-bookmarks/',       label: 'PDF Bookmarks',     icon: Bookmark,         subtitle: 'Edit the PDF table of contents' },
  { href: '/pdf-compare/',         label: 'PDF Compare',       icon: GitCompareArrows, subtitle: 'Compare two PDFs' },
  { href: '/pdf-compressor/',      label: 'PDF Compressor',    icon: Minimize2,        subtitle: 'Shrink PDF file size' },
  { href: '/pdf-crop/',            label: 'PDF Crop',          icon: Crop,             subtitle: 'Crop PDF pages' },
  { href: '/pdf-edit/',            label: 'PDF Edit',          icon: Pencil,           subtitle: 'Edit PDFs: text, shapes, images' },
  { href: '/pdf-extract-pages/',   label: 'PDF Extract Pages',  icon: FileInput,        subtitle: 'Extract pages from PDF' },
  { href: '/pdf-flipper/',         label: 'PDF Flipper',       icon: FlipHorizontal,   subtitle: 'Mirror pages H or V' },
  { href: '/pdf-form-filler/',     label: 'PDF Form Filler',   icon: ClipboardList,    subtitle: 'Fill PDF form fields' },
  { href: '/pdf-form-maker/',      label: 'PDF Form Maker',    icon: Square,           subtitle: 'Create fillable PDF forms' },
  { href: '/pdf-grayscale/',       label: 'PDF Grayscale',     icon: Contrast,         subtitle: 'Color to black and white' },
  { href: '/pdf-header-footer/',   label: 'PDF Header & Footer', icon: AlignCenter,    subtitle: 'Stamp headers, footers, Bates' },
  { href: '/pdf-image-extract/',   label: 'PDF Image Extract', icon: Images,           subtitle: 'Pull embedded images out' },
  { href: '/pdf-links/',           label: 'PDF Link Editor',   icon: Link2,            subtitle: 'Add or remove links' },
  { href: '/pdf-metadata/',        label: 'PDF Metadata',      icon: Info,             subtitle: 'Edit PDF metadata' },
  { href: '/pdf-merger/',          label: 'PDF Merger',        icon: Merge,            subtitle: 'Combine PDFs into one' },
  { href: '/pdf-ocr/',             label: 'PDF OCR',           icon: ScanLine,         subtitle: 'Make scans searchable' },
  { href: '/pdf-organizer/',       label: 'PDF Organizer',     icon: LayoutGrid,       subtitle: 'Organize PDF pages' },
  { href: '/pdf-page-numbers/',    label: 'PDF Page Numbers',  icon: Hash,             subtitle: 'Add page numbers to PDF' },
  { href: '/pdf-page-remover/',    label: 'PDF Page Remover',  icon: Trash2,           subtitle: 'Delete pages from PDF' },
  { href: '/pdf-page-reorder/',    label: 'PDF Page Reorder',  icon: ArrowUpDown,      subtitle: 'Reorder pages in PDF' },
  { href: '/pdf-protect/',         label: 'PDF Protect',       icon: Lock,             subtitle: 'Add password to PDF' },
  { href: '/pdf-reader/',          label: 'PDF Reader',        icon: BookOpen,         subtitle: 'Read PDFs in book mode' },
  { href: '/pdf-redact/',          label: 'PDF Redact',       icon: EyeOff,           subtitle: 'Black out text in PDF' },
  { href: '/pdf-rotator/',         label: 'PDF Rotator',      icon: RotateCw,         subtitle: 'Rotate pages in PDF' },
  { href: '/pdf-sign/',            label: 'PDF Sign',          icon: PenTool,          subtitle: 'Type, draw or upload a signature' },
  { href: '/pdf-splitter/',        label: 'PDF Splitter',     icon: Scissors,         subtitle: 'Split PDF into pieces' },
  { href: '/pdf-to-html/',         label: 'PDF to HTML',      icon: Code2,            subtitle: 'Convert PDF to HTML' },
  { href: '/pdf-to-jpg/',          label: 'PDF to JPG',       icon: FileImage,        subtitle: 'Convert PDF pages to images' },
  { href: '/pdf-to-markdown/',     label: 'PDF to Markdown',  icon: Braces,           subtitle: 'Convert PDF to Markdown' },
  { href: '/pdf-unlock/',          label: 'PDF Unlock',       icon: Unlock,           subtitle: 'Remove password from PDF' },
  { href: '/pdf-viewer/',          label: 'PDF Viewer',       icon: BookOpen,         subtitle: 'Read PDFs with search' },
  { href: '/pdf-watermark/',       label: 'PDF Watermark',   icon: Droplets,         subtitle: 'Add watermark to PDF' },
  { href: '/pdf-word-count/',      label: 'PDF Word Count',    icon: ListOrdered,      subtitle: 'Words and characters per page' },
  { href: '/text-to-pdf/',         label: 'Text to PDF',       icon: FileType,         subtitle: 'Turn plain text into a PDF' },
  { href: '/pdf-to-word/',         label: 'PDF to Word',       icon: FileType,         subtitle: 'Convert PDF to editable DOCX' },
  { href: '/pdf-to-text/',         label: 'PDF to Text',       icon: FileText,         subtitle: 'Extract plain text from PDF' },
  { href: '/pdf-bates-numbering/', label: 'Bates Numbering',   icon: Hash,             subtitle: 'Sequential legal page stamps' },
  { href: '/pdf-background/',      label: 'PDF Background',    icon: Droplets,         subtitle: 'Color or image page background' },
  { href: '/pdf-sanitize/',        label: 'PDF Sanitizer',     icon: Eraser,           subtitle: 'Remove hidden information' },
];

type RelatedPdfToolsProps = {
  /** The href of the current PDF tool page (excluded from the grid). */
  currentHref: string;
};

export default function RelatedPdfTools({ currentHref }: RelatedPdfToolsProps) {
  return (
    <RelatedToolGrid
      title="More Free PDF Tools"
      tools={ALL_PDF_TOOLS}
      currentHref={currentHref}
      family="PDF tools"
    />
  );
}
