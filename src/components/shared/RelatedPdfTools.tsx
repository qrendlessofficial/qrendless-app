'use client';

/**
 * RelatedPdfTools — shared A-Z grid of ALL 40 PDF tools.
 *
 * Renders the canonical "Related PDF Tools" section that appears at the bottom
 * of every PDF tool page. Each tool is shown as a Card with icon + title +
 * one-line subtitle, exactly matching the gold-standard layout first
 * established by the PDF Compressor.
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
} from '@/components/shared/sprite-icons';
import { Card, CardContent } from '@/components/ui/card';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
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
 * Canonical, alphabetised list of ALL 40 PDF tools.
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
  { href: '/pdf-extract-pages/',   label: 'PDF Extract Pages',  icon: FileInput,        subtitle: 'Extract pages from PDF' },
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
  const others = ALL_PDF_TOOLS.filter((t) => t.href !== currentHref);

  return (
    <section className="bg-muted/20 scroll-mt-14">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
        <div className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b-2 border-foreground/80 pb-3 sm:mb-6">
          <h2 className="text-lg font-bold tracking-[-0.03em] text-foreground sm:text-2xl">More Free PDF Tools</h2>
          <span className="rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-bold text-muted-foreground">{ALL_PDF_TOOLS.length - 1}</span>
          <span className="text-[11px] text-muted-foreground sm:ml-auto sm:text-xs">All free, all browser-based. Pick the right tool for the job.</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 max-w-5xl mx-auto">
          {others.map((tool) => {
            const Icon = tool.icon;
            return (
              <a key={tool.href} href={tool.href} className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Icon className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">{tool.label}</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">{tool.subtitle}</p>
                  </CardContent>
                </Card>
              </a>
            );
          })}
        </div>

        <ToolMoreNav tools={ALL_PDF_TOOLS} currentHref={currentHref} family="PDF tools" />
      </div>
    </section>
  );
}
