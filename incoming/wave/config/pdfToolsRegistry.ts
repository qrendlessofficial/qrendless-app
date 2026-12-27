/**
 * QRENDLESS PDF TOOLS REGISTRY — SINGLE SOURCE OF TRUTH (LOCKED)
 * ---------------------------------------------------------------------------
 * Exact inventory of all 49 real QREndless PDF tools + the /pdf/ hub (50 routes),
 * sourced directly from data/qrendlessSitemap.ts (mirroring QREndlessPro route-config.ts).
 * Zero invented tools. Zero missing tools.
 */

export type PdfToolCategory =
  | 'organize'
  | 'convert'
  | 'edit'
  | 'security'
  | 'view'
  | 'create';

export type PdfToolEngineKind =
  | 'merge'
  | 'split'
  | 'extract-pages'
  | 'remove-pages'
  | 'reorder-pages'
  | 'organizer'
  | 'rotate'
  | 'flip'
  | 'crop'
  | 'booklet'
  | 'images-to-pdf'
  | 'pdf-to-jpg'
  | 'pdf-to-word'
  | 'pdf-to-text'
  | 'pdf-to-html'
  | 'html-to-pdf'
  | 'pdf-to-markdown'
  | 'text-to-pdf'
  | 'ocr'
  | 'grayscale'
  | 'edit-studio'
  | 'add-text'
  | 'add-image'
  | 'annotate'
  | 'sign'
  | 'watermark'
  | 'page-numbers'
  | 'header-footer'
  | 'bates-numbering'
  | 'background'
  | 'form-maker'
  | 'form-filler'
  | 'links'
  | 'bookmarks'
  | 'attachments'
  | 'protect'
  | 'unlock'
  | 'redact'
  | 'sanitize'
  | 'metadata'
  | 'viewer'
  | 'reader'
  | 'compare'
  | 'word-count'
  | 'image-extract'
  | 'document-scanner'
  | 'blank-pdf'
  | 'compress';

export interface PdfToolDefinition {
  mode: string;
  path: string;
  label: string;
  shortLabel: string;
  icon: string;
  category: PdfToolCategory;
  description: string;
  engine: PdfToolEngineKind;
  featured?: boolean;
  /** Default image filter for jpg-to-pdf vs image-to-pdf */
  acceptHint?: string;
}

export const PDF_HUB_META = Object.freeze({
  path: '/pdf/',
  title: 'PDF Tools Home',
  headline: 'Free PDF Tools',
  description:
    'All 49 browser-based PDF tools to merge, split, compress, convert, edit, annotate, sign, OCR, protect, and organize documents with zero uploads.',
});

export const PDF_CATEGORY_META: ReadonlyArray<{
  key: 'all' | PdfToolCategory;
  label: string;
  description: string;
}> = Object.freeze([
  { key: 'all', label: 'All 49 Tools', description: 'Every real QREndless PDF utility' },
  { key: 'organize', label: 'Organize', description: 'Merge, split, reorder, rotate, crop & booklet' },
  { key: 'convert', label: 'Convert', description: 'PDF to JPG, Word, HTML, Markdown, Text, OCR & back' },
  { key: 'edit', label: 'Edit & Sign', description: 'Edit, annotate, sign, watermark, forms & links' },
  { key: 'security', label: 'Security', description: 'Protect, unlock, redact, sanitize & metadata' },
  { key: 'view', label: 'View & Inspect', description: 'Viewer, reader, compare, word count & image extract' },
  { key: 'create', label: 'Create & Optimize', description: 'Document scanner, blank PDF & compressor' },
]);

export const PDF_TOOLS_REGISTRY: readonly PdfToolDefinition[] = Object.freeze([
  // ── Create & Optimize (3) ──────────────────────────────────────────────────
  {
    mode: 'document-scanner',
    path: '/document-scanner/',
    label: 'Document Scanner',
    shortLabel: 'Scanner',
    icon: 'ScanLine',
    category: 'create',
    description: 'Capture documents with your camera or upload photos, enhance contrast & B/W, and save as a crisp PDF.',
    engine: 'document-scanner',
    featured: true,
  },
  {
    mode: 'pdf-compressor',
    path: '/pdf-compressor/',
    label: 'PDF Compressor',
    shortLabel: 'Compressor',
    icon: 'Minimize2',
    category: 'create',
    description: 'Reduce PDF file size directly in your browser with configurable image quality and resolution.',
    engine: 'compress',
    featured: true,
  },
  {
    mode: 'blank-pdf',
    path: '/blank-pdf/',
    label: 'Blank PDF',
    shortLabel: 'Blank PDF',
    icon: 'FileStack',
    category: 'create',
    description: 'Generate custom blank, lined, grid, or dotted PDF pages in A4, Letter, Legal, or A5 sizes.',
    engine: 'blank-pdf',
  },

  // ── Organize (10) ──────────────────────────────────────────────────────────
  {
    mode: 'pdf-merger',
    path: '/pdf-merger/',
    label: 'PDF Merger',
    shortLabel: 'Merger',
    icon: 'Merge',
    category: 'organize',
    description: 'Combine multiple PDF documents into one ordered file locally with instant preview and reorder.',
    engine: 'merge',
    featured: true,
  },
  {
    mode: 'pdf-splitter',
    path: '/pdf-splitter/',
    label: 'PDF Splitter',
    shortLabel: 'Splitter',
    icon: 'Scissors',
    category: 'organize',
    description: 'Split a PDF by custom page ranges, every N pages, or into individual single-page PDFs.',
    engine: 'split',
    featured: true,
  },
  {
    mode: 'pdf-extract-pages',
    path: '/pdf-extract-pages/',
    label: 'PDF Extract Pages',
    shortLabel: 'Extract Pages',
    icon: 'FileInput',
    category: 'organize',
    description: 'Visually select specific pages or type a range to extract into a brand-new PDF document.',
    engine: 'extract-pages',
  },
  {
    mode: 'pdf-page-remover',
    path: '/pdf-page-remover/',
    label: 'PDF Page Remover',
    shortLabel: 'Page Remover',
    icon: 'Trash2',
    category: 'organize',
    description: 'Click any page thumbnail to delete unwanted pages and download the cleaned PDF.',
    engine: 'remove-pages',
  },
  {
    mode: 'pdf-page-reorder',
    path: '/pdf-page-reorder/',
    label: 'PDF Page Reorder',
    shortLabel: 'Page Reorder',
    icon: 'ArrowUpDown',
    category: 'organize',
    description: 'Rearrange PDF page sequence with move controls, reverse order, or numeric sequence.',
    engine: 'reorder-pages',
  },
  {
    mode: 'pdf-organizer',
    path: '/pdf-organizer/',
    label: 'PDF Organizer',
    shortLabel: 'Organizer',
    icon: 'LayoutGrid',
    category: 'organize',
    description: 'Full visual page grid to reorder, rotate, duplicate, and delete pages across your PDF.',
    engine: 'organizer',
    featured: true,
  },
  {
    mode: 'pdf-rotator',
    path: '/pdf-rotator/',
    label: 'PDF Rotator',
    shortLabel: 'Rotator',
    icon: 'RotateCw',
    category: 'organize',
    description: 'Rotate individual pages or all pages by 90°, 180°, or 270° and save cleanly.',
    engine: 'rotate',
  },
  {
    mode: 'pdf-flipper',
    path: '/pdf-flipper/',
    label: 'PDF Flipper',
    shortLabel: 'Flipper',
    icon: 'FlipHorizontal',
    category: 'organize',
    description: 'Mirror PDF pages horizontally or vertically for transfer printing and layout prep.',
    engine: 'flip',
  },
  {
    mode: 'pdf-crop',
    path: '/pdf-crop/',
    label: 'PDF Crop',
    shortLabel: 'Crop',
    icon: 'Crop',
    category: 'organize',
    description: 'Trim top, bottom, left, and right PDF margins accurately with live millimeter/point sliders.',
    engine: 'crop',
  },
  {
    mode: 'pdf-booklet',
    path: '/pdf-booklet/',
    label: 'PDF Booklet',
    shortLabel: 'Booklet',
    icon: 'Columns2',
    category: 'organize',
    description: 'Impose PDF pages into printable 2-up saddle-stitch booklet spreads or N-up sheets.',
    engine: 'booklet',
  },

  // ── Convert (11) ───────────────────────────────────────────────────────────
  {
    mode: 'image-to-pdf',
    path: '/image-to-pdf/',
    label: 'Image To PDF',
    shortLabel: 'Image→PDF',
    icon: 'Images',
    category: 'convert',
    description: 'Convert PNG, JPG, WebP, and BMP images into a single clean PDF with page size and margin controls.',
    engine: 'images-to-pdf',
    acceptHint: 'image/*',
    featured: true,
  },
  {
    mode: 'jpg-to-pdf',
    path: '/jpg-to-pdf/',
    label: 'JPG To PDF',
    shortLabel: 'JPG→PDF',
    icon: 'FileText',
    category: 'convert',
    description: 'Turn one or more JPG/JPEG photos into a formatted multi-page PDF document instantaneously.',
    engine: 'images-to-pdf',
    acceptHint: 'image/jpeg,image/jpg,image/png',
  },
  {
    mode: 'pdf-to-jpg',
    path: '/pdf-to-jpg/',
    label: 'PDF To JPG',
    shortLabel: 'PDF→JPG',
    icon: 'FileImage',
    category: 'convert',
    description: 'Render every PDF page into high-resolution JPG images with quality and DPI scale controls.',
    engine: 'pdf-to-jpg',
    featured: true,
  },
  {
    mode: 'pdf-to-word',
    path: '/pdf-to-word/',
    label: 'PDF To Word',
    shortLabel: 'PDF→Word',
    icon: 'FileType',
    category: 'convert',
    description: 'Extract PDF text and structure directly into an editable Microsoft Word (.docx) file.',
    engine: 'pdf-to-word',
    featured: true,
  },
  {
    mode: 'pdf-to-text',
    path: '/pdf-to-text/',
    label: 'PDF To Text',
    shortLabel: 'PDF→Text',
    icon: 'AlignLeft',
    category: 'convert',
    description: 'Extract clean plain text from every page of your PDF with copy and .txt download.',
    engine: 'pdf-to-text',
  },
  {
    mode: 'pdf-to-html',
    path: '/pdf-to-html/',
    label: 'PDF To HTML',
    shortLabel: 'PDF→HTML',
    icon: 'Code2',
    category: 'convert',
    description: 'Convert PDF page content into structured, semantic HTML markup ready for preview or download.',
    engine: 'pdf-to-html',
  },
  {
    mode: 'html-to-pdf',
    path: '/html-to-pdf/',
    label: 'HTML To PDF',
    shortLabel: 'HTML→PDF',
    icon: 'FileCode',
    category: 'convert',
    description: 'Render HTML snippets or uploaded .html files into a paginated downloadable PDF document.',
    engine: 'html-to-pdf',
  },
  {
    mode: 'pdf-to-markdown',
    path: '/pdf-to-markdown/',
    label: 'PDF To Markdown',
    shortLabel: 'PDF→Markdown',
    icon: 'Braces',
    category: 'convert',
    description: 'Extract structured Markdown headings and paragraphs from any text-based PDF file.',
    engine: 'pdf-to-markdown',
  },
  {
    mode: 'text-to-pdf',
    path: '/text-to-pdf/',
    label: 'Text To PDF',
    shortLabel: 'Text→PDF',
    icon: 'FileType',
    category: 'convert',
    description: 'Type, paste, or import plain text files and export a styled, paginated PDF document.',
    engine: 'text-to-pdf',
  },
  {
    mode: 'pdf-ocr',
    path: '/pdf-ocr/',
    label: 'PDF OCR',
    shortLabel: 'OCR',
    icon: 'ScanLine',
    category: 'convert',
    description: 'Run in-browser Tesseract OCR on scanned PDFs or images to extract searchable text locally.',
    engine: 'ocr',
    featured: true,
  },
  {
    mode: 'pdf-grayscale',
    path: '/pdf-grayscale/',
    label: 'PDF Grayscale',
    shortLabel: 'Grayscale',
    icon: 'Contrast',
    category: 'convert',
    description: 'Convert color PDF documents to crisp black-and-white grayscale for ink-saving printing.',
    engine: 'grayscale',
  },

  // ── Edit & Sign (15) ───────────────────────────────────────────────────────
  {
    mode: 'pdf-edit',
    path: '/pdf-edit/',
    label: 'PDF Edit',
    shortLabel: 'Editor',
    icon: 'Pencil',
    category: 'edit',
    description: 'Place custom text, highlight boxes, rectangles, circles, and cover-ups directly on PDF pages.',
    engine: 'edit-studio',
    featured: true,
  },
  {
    mode: 'pdf-add-text',
    path: '/pdf-add-text/',
    label: 'PDF Add Text',
    shortLabel: 'Add Text',
    icon: 'Type',
    category: 'edit',
    description: 'Click anywhere on a PDF page to add styled text annotations with font size and color controls.',
    engine: 'add-text',
  },
  {
    mode: 'pdf-add-image',
    path: '/pdf-add-image/',
    label: 'PDF Add Image',
    shortLabel: 'Add Image',
    icon: 'ImagePlus',
    category: 'edit',
    description: 'Stamp a logo, photo, or seal onto any PDF page with drag positioning, scale, and opacity.',
    engine: 'add-image',
  },
  {
    mode: 'pdf-annotate',
    path: '/pdf-annotate/',
    label: 'PDF Annotate',
    shortLabel: 'Annotate',
    icon: 'Brush',
    category: 'edit',
    description: 'Freehand draw, highlight passages, add callout rectangles, and sticky text notes on PDFs.',
    engine: 'annotate',
  },
  {
    mode: 'pdf-sign',
    path: '/pdf-sign/',
    label: 'PDF Sign',
    shortLabel: 'Sign',
    icon: 'PenTool',
    category: 'edit',
    description: 'Draw, type, or upload your signature and place it accurately onto any page of a PDF.',
    engine: 'sign',
    featured: true,
  },
  {
    mode: 'pdf-watermark',
    path: '/pdf-watermark/',
    label: 'PDF Watermark',
    shortLabel: 'Watermark',
    icon: 'Droplets',
    category: 'edit',
    description: 'Add diagonal or centered text watermarks with custom opacity, rotation, color, and size.',
    engine: 'watermark',
  },
  {
    mode: 'pdf-page-numbers',
    path: '/pdf-page-numbers/',
    label: 'PDF Page Numbers',
    shortLabel: 'Page Numbers',
    icon: 'Hash',
    category: 'edit',
    description: 'Stamp customizable page numbers (e.g. Page 1 of N) in any corner or center margin.',
    engine: 'page-numbers',
  },
  {
    mode: 'pdf-header-footer',
    path: '/pdf-header-footer/',
    label: 'PDF Header Footer',
    shortLabel: 'Header-Footer',
    icon: 'AlignCenter',
    category: 'edit',
    description: 'Insert left, center, and right running headers and footers across selected or all pages.',
    engine: 'header-footer',
  },
  {
    mode: 'pdf-bates-numbering',
    path: '/pdf-bates-numbering/',
    label: 'PDF Bates Numbering',
    shortLabel: 'Bates Numbering',
    icon: 'Hash',
    category: 'edit',
    description: 'Apply sequential legal Bates stamps with custom prefix, suffix, digit padding, and start number.',
    engine: 'bates-numbering',
  },
  {
    mode: 'pdf-background',
    path: '/pdf-background/',
    label: 'PDF Background',
    shortLabel: 'Background',
    icon: 'Palette',
    category: 'edit',
    description: 'Apply a solid tint color or opacity-adjusted backdrop behind every page in your PDF.',
    engine: 'background',
  },
  {
    mode: 'pdf-form-maker',
    path: '/pdf-form-maker/',
    label: 'PDF Form Maker',
    shortLabel: 'Form Maker',
    icon: 'Square',
    category: 'edit',
    description: 'Create real fillable AcroForm text inputs, checkboxes, and dropdown fields inside any PDF.',
    engine: 'form-maker',
  },
  {
    mode: 'pdf-form-filler',
    path: '/pdf-form-filler/',
    label: 'PDF Form Filler',
    shortLabel: 'Form Filler',
    icon: 'ClipboardList',
    category: 'edit',
    description: 'Auto-detect fillable PDF form fields, complete text/checkbox entries, and optionally flatten.',
    engine: 'form-filler',
  },
  {
    mode: 'pdf-links',
    path: '/pdf-links/',
    label: 'PDF Links',
    shortLabel: 'Links',
    icon: 'Link2',
    category: 'edit',
    description: 'Inspect existing hyperlinks in a PDF or add clickable external URL annotations to any page.',
    engine: 'links',
  },
  {
    mode: 'pdf-bookmarks',
    path: '/pdf-bookmarks/',
    label: 'PDF Bookmarks',
    shortLabel: 'Bookmarks',
    icon: 'Bookmark',
    category: 'edit',
    description: 'View existing document outline entries and build a clean clickable PDF table of contents.',
    engine: 'bookmarks',
  },
  {
    mode: 'pdf-attachments',
    path: '/pdf-attachments/',
    label: 'PDF Attachments',
    shortLabel: 'Attachments',
    icon: 'FileArchive',
    category: 'edit',
    description: 'Embed additional files inside a PDF package or inspect and download embedded attachments.',
    engine: 'attachments',
  },

  // ── Security (5) ───────────────────────────────────────────────────────────
  {
    mode: 'pdf-protect',
    path: '/pdf-protect/',
    label: 'PDF Protect',
    shortLabel: 'Protect',
    icon: 'Lock',
    category: 'security',
    description: 'Encrypt your PDF with a real open password and permission flags using browser-side PDF encryption.',
    engine: 'protect',
    featured: true,
  },
  {
    mode: 'pdf-unlock',
    path: '/pdf-unlock/',
    label: 'PDF Unlock',
    shortLabel: 'Unlock',
    icon: 'Unlock',
    category: 'security',
    description: 'Remove password protection from an authorized PDF you own by entering its current password.',
    engine: 'unlock',
  },
  {
    mode: 'pdf-redact',
    path: '/pdf-redact/',
    label: 'PDF Redact',
    shortLabel: 'Redact',
    icon: 'EyeOff',
    category: 'security',
    description: 'Draw permanent opaque black redaction boxes and flatten pages so hidden text cannot be copied.',
    engine: 'redact',
  },
  {
    mode: 'pdf-sanitize',
    path: '/pdf-sanitize/',
    label: 'PDF Sanitize',
    shortLabel: 'Sanitize',
    icon: 'Eraser',
    category: 'security',
    description: 'Strip author metadata, keywords, annotations, and optional flattened clean-copy rebuild.',
    engine: 'sanitize',
  },
  {
    mode: 'pdf-metadata',
    path: '/pdf-metadata/',
    label: 'PDF Metadata',
    shortLabel: 'Metadata',
    icon: 'Info',
    category: 'security',
    description: 'Inspect and edit Title, Author, Subject, Keywords, Creator, Producer, and dates.',
    engine: 'metadata',
  },

  // ── View & Inspect (5) ─────────────────────────────────────────────────────
  {
    mode: 'pdf-viewer',
    path: '/pdf-viewer/',
    label: 'PDF Viewer',
    shortLabel: 'Viewer',
    icon: 'ZoomIn',
    category: 'view',
    description: 'Open, zoom, jump across pages, and search full text inside any PDF securely in your browser.',
    engine: 'viewer',
  },
  {
    mode: 'pdf-reader',
    path: '/pdf-reader/',
    label: 'PDF Reader',
    shortLabel: 'Reader',
    icon: 'BookOpen',
    category: 'view',
    description: 'Distraction-free book-mode reading with single/two-page spread, dark invert, and font zoom.',
    engine: 'reader',
  },
  {
    mode: 'pdf-compare',
    path: '/pdf-compare/',
    label: 'PDF Compare',
    shortLabel: 'Compare',
    icon: 'GitCompareArrows',
    category: 'view',
    description: 'Compare two PDF files side-by-side visually and inspect exact line-by-line text differences.',
    engine: 'compare',
  },
  {
    mode: 'pdf-word-count',
    path: '/pdf-word-count/',
    label: 'PDF Word Count',
    shortLabel: 'Word Count',
    icon: 'ListOrdered',
    category: 'view',
    description: 'Count total words, characters, sentences, paragraphs, reading time, and per-page breakdown.',
    engine: 'word-count',
  },
  {
    mode: 'pdf-image-extract',
    path: '/pdf-image-extract/',
    label: 'PDF Image Extract',
    shortLabel: 'Image Extract',
    icon: 'Images',
    category: 'view',
    description: 'Extract embedded raster images directly from PDF pages and save them individually as PNGs.',
    engine: 'image-extract',
  },
]);

export function normalizeToolPath(pathname: string): string {
  const clean = pathname.trim().toLowerCase();
  if (!clean || clean === '/') return '/';
  const withLead = clean.startsWith('/') ? clean : `/${clean}`;
  return withLead.endsWith('/') ? withLead : `${withLead}/`;
}

export const PDF_TOOLS_BY_PATH: ReadonlyMap<string, PdfToolDefinition> = new Map(
  PDF_TOOLS_REGISTRY.map((tool) => [tool.path, tool])
);

export const PDF_TOOLS_BY_MODE: ReadonlyMap<string, PdfToolDefinition> = new Map(
  PDF_TOOLS_REGISTRY.map((tool) => [tool.mode, tool])
);

export function getPdfToolByPath(pathname: string): PdfToolDefinition | undefined {
  return PDF_TOOLS_BY_PATH.get(normalizeToolPath(pathname));
}

export function getRelatedPdfTools(current: PdfToolDefinition, limit = 6): PdfToolDefinition[] {
  const sameCategory = PDF_TOOLS_REGISTRY.filter(
    (t) => t.category === current.category && t.mode !== current.mode
  );
  if (sameCategory.length >= limit) return sameCategory.slice(0, limit);
  const others = PDF_TOOLS_REGISTRY.filter(
    (t) => t.category !== current.category && t.mode !== current.mode
  );
  return [...sameCategory, ...others].slice(0, limit);
}
