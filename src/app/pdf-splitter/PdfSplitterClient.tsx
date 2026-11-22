'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect, type RefObject } from 'react';
import dynamic from 'next/dynamic';
import JSZip from 'jszip';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import {
  PdfToolWorkspace,
  PdfModeTab,
  PdfPillSelect,
} from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import {
  FileText,
  UploadCloud,
  Download,
  Zap,
  Shield,
  Globe,
  Layers,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  Settings2,
  FileDown,
  Check,
  Scissors,
  Archive,
  Mail,
  Briefcase,
  BookOpen,
  FileStack,
  SplitSquareHorizontal,
  HardDrive,
  GitBranch,
  Columns2,
  RotateCw,
  Loader2,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("4 Split Modes", "100% Browser-Based", "No Sign-up Needed",
// "ZIP Download") were removed across Tasks 31 + 33. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Splitting', desc: 'Break a PDF into many smaller PDFs in seconds. No waiting, no queue. The splits are ready as soon as you click.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib and JSZip do all the work inside your browser. No uploads. No tracking.', color: 'from-primary to-primary' },
  { icon: Settings2, title: 'Every Split Mode You Need', desc: 'Add page ranges one by one (1-3, Apply, then 5-7). Split into one PDF per page. Split every N pages into chunks. Let Smart auto-detect split points for you. Or split by target size in KB or MB. Whatever you need.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Split PDFs on the go.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Mail, name: 'Send One Page', desc: 'Need to send only page 3 of a 50-page PDF? Split it out and email just that one page. Faster for you and the reader.' },
  { icon: BookOpen, name: 'Split a Book', desc: 'Break a long PDF book into chapters. Each chapter becomes its own PDF you can read or share separately.' },
  { icon: Briefcase, name: 'Work Documents', desc: 'Pull out the signature page, the cover page, or the appendix from a contract. Share the right pages only.' },
  { icon: FileStack, name: 'Form Pages', desc: 'Split a 10-page form into 10 one-page files. Each form is filled out and saved on its own.' },
  { icon: SplitSquareHorizontal, name: 'Magazine Articles', desc: 'An article in a magazine PDF starts on page 5 and ends on page 8. Use 5-8 to pull the whole article.' },
  { icon: Archive, name: 'Batch Archive', desc: 'Split a big report into smaller chunks so each one opens fast and is easy to store and search.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Pick a Split Mode', desc: 'Choose page ranges (type 1-3, tap Apply, then 5-7, Apply), one PDF per page, every N pages, Smart auto-detect, or a KB / MB size limit.' },
  { icon: FileDown, title: '3. Download the ZIP', desc: 'Click Split PDF. The splits are built in your browser, zipped with JSZip, and offered as one download.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF splitter free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Split one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF splitter work?', a: 'The tool loads your PDF using the pdf-lib JavaScript library. It reads the page count, then splits the PDF into smaller PDFs based on your settings — page ranges, one page per file, or chunks of N pages. Each split is zipped with JSZip so you download one ZIP archive.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All splitting happens inside your browser using pdf-lib and JSZip. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'What are page ranges?', a: 'A page range tells the tool which pages go into one split file. Type a From and To page (say 1 and 3) and tap Apply — pages 1, 2, 3 become one PDF. Keep adding ranges one by one (4-6, then 7-9…) and each range becomes its own PDF in the ZIP. Applied pages light up in the preview so you can see exactly what each range covers.' },
  { q: 'Can I split every page into its own PDF?', a: 'Yes. Pick the "Split into individual pages" option. The tool will create one small PDF for each page of your PDF. For a 10-page PDF you get 10 small PDFs, all in one ZIP.' },
  { q: 'Can I split every N pages?', a: 'Yes. Pick the "Split every N pages" option and type a number N (or tap − / +). The tool will create a new split every N pages, and the preview updates instantly as you change N. For a 10-page PDF with N=3 you get 4 splits: pages 1-3, 4-6, 7-9, and 10.' },
  { q: 'Can I split a PDF by file size (KB or MB)?', a: 'Yes. Open the Size tab and type the maximum size per file — switch between KB and MB with the toggle, or tap − / + to step the value up and down. The tool measures the real size of every page in your browser, groups pages so each file stays under your limit, and shows a live preview of the exact files before you split. If the PDF is already smaller than your limit, the tool tells you instead of splitting.' },
  { q: 'What does the Smart split option do?', a: 'Smart finds natural split points for you — no numbers to type. It reads the text of every page in your browser and starts a new file wherever a new document or section begins: repeating first-line headers (invoice or receipt batches), chapter or section headings like “Chapter 2” or “1. Introduction”, and blank separator pages. It shows you a preview of what it found before you download; if no structure is found, it tells you and suggests Custom ranges or Fixed chunks instead.' },
  { q: 'Does splitting reduce PDF quality?', a: 'No. Splitting copies pages as-is into new PDFs. The text, fonts, and images stay exactly the same as the original. There is no recompression or quality loss.' },
  { q: 'Can I split a password-protected PDF?', a: 'No. The tool cannot open password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then split that copy here.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type SplitMode = 'ranges' | 'individual' | 'every' | 'size' | 'select' | 'smart';

/** One applied range in the Custom section — 1-based, inclusive. */
interface CustomRange {
  from: number;
  to: number;
}

interface SplitResult {
  name: string;
  size: number;
  pageCount: number;
}

/**
 * Turn a From–To pair into 0-based page indices. Values are clamped to the
 * PDF and reversed when typed backwards, so "5 to 2" still works.
 */
function rangeIndices(from: number, to: number, totalPages: number): number[] {
  if (totalPages <= 0) return [];
  const a = Math.min(Math.max(1, Math.round(from)), totalPages);
  const b = Math.min(Math.max(1, Math.round(to)), totalPages);
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const arr: number[] = [];
  for (let p = lo; p <= hi; p += 1) arr.push(p - 1);
  return arr;
}

function chunkPages(totalPages: number, n: number): number[][] {
  const out: number[][] = [];
  if (n < 1) return out;
  for (let i = 0; i < totalPages; i += n) {
    const chunk: number[] = [];
    for (let j = i; j < Math.min(i + n, totalPages); j += 1) {
      chunk.push(j);
    }
    out.push(chunk);
  }
  return out;
}

/**
 * Greedily group pages into chunks where each chunk's total page-byte-size
 * is <= sizeLimitBytes. Pages that on their own exceed the limit become
 * singletons. pageSizes must be a 0-based array of single-page PDF byte
 * sizes (in the same order as the source PDF).
 *
 * Why this is ACCURATE for real output files: each measured single-page PDF
 * carries its own copy of every shared resource (fonts, images) plus its own
 * catalog/xref/trailer overhead. When the actual split later rebuilds a whole
 * chunk in ONE output document, shared resources are de-duplicated and the
 * overhead exists once — so a real chunk file is never BIGGER than the sum of
 * its single-page sizes. Sum-of-singles <= limit therefore guarantees every
 * real output file is <= limit too (except unavoidable oversized singletons).
 * The same function drives the live preview AND the actual split, so the
 * preview always matches the ZIP exactly.
 */
function chunkBySize(pageSizes: number[], sizeLimitBytes: number): number[][] {
  const out: number[][] = [];
  let cur: number[] = [];
  let curBytes = 0;
  for (let i = 0; i < pageSizes.length; i += 1) {
    const sz = pageSizes[i];
    if (sz > sizeLimitBytes) {
      // Page alone exceeds limit — give it its own chunk
      if (cur.length > 0) { out.push(cur); cur = []; curBytes = 0; }
      out.push([i]);
      continue;
    }
    if (curBytes + sz > sizeLimitBytes) {
      if (cur.length > 0) out.push(cur);
      cur = [i];
      curBytes = sz;
    } else {
      cur.push(i);
      curBytes += sz;
    }
  }
  if (cur.length > 0) out.push(cur);
  return out;
}

/** Stable identity for the loaded PDF — the size measurement cache is keyed on it. */
function sizeMeasureKeyFor(file: File | null, pageCount: number): string {
  if (!file || pageCount <= 0) return '';
  return `${file.name}|${file.size}|${file.lastModified}|${pageCount}`;
}

/** Canonical KB state → the string shown in the input for the active unit. */
function kbToUnitString(kb: number, unit: 'KB' | 'MB'): string {
  const safe = Math.max(1, Math.round(kb));
  if (unit === 'KB') return String(safe);
  // 3 decimals so tiny KB limits stay meaningful in MB (2 KB → "0.002",
  // 1536 KB → "1.5"); parseFloat trims trailing zeros.
  return String(parseFloat((safe / 1024).toFixed(3)));
}

/** What the user typed (any unit) → canonical KB, or null while invalid/empty. */
function unitStringToKB(raw: string, unit: 'KB' | 'MB'): number | null {
  const v = parseFloat(raw);
  if (!Number.isFinite(v) || v <= 0) return null;
  const kb = unit === 'MB' ? Math.round(v * 1024) : Math.round(v);
  return kb >= 1 ? kb : null;
}

/** MB display for the canonical KB value (trimmed, e.g. 1536 → "1.5", 2 → "0.002"). */
function kbAsMbString(kb: number): string {
  return String(parseFloat((Math.max(1, kb) / 1024).toFixed(3)));
}

type PdfLibModule = typeof import('pdf-lib');
type PdfDoc = Awaited<ReturnType<PdfLibModule['PDFDocument']['load']>>;

/**
 * Measure REAL rebuilt byte sizes for Size-mode splitting — once per file,
 * cached while the file stays loaded:
 *   - wholeBytes: the exact byte size of the whole PDF rebuilt through the
 *     same pdf-lib path the Split uses (new doc → copyPages(all) → save).
 *     If this already fits the limit, no split is needed — exact fast path.
 *   - sizes[i]: the byte size of a single-page PDF holding only page i
 *     (rebuilt the same way). Drives chunkBySize for both the live preview
 *     and the actual split.
 */
async function measurePdfPageSizes(
  srcDoc: PdfDoc,
  totalPages: number,
  onProgress?: (pagesDone: number) => void,
): Promise<{ sizes: number[]; wholeBytes: number }> {
  const { PDFDocument } = await import('pdf-lib');
  const saveOpts = { useObjectStreams: true, addDefaultPage: false } as const;
  // Whole-document rebuild — mirrors the Split output path exactly.
  const whole = await PDFDocument.create();
  const allIdx = Array.from({ length: totalPages }, (_, i) => i);
  const copiedWhole = await whole.copyPages(srcDoc, allIdx);
  for (const p of copiedWhole) whole.addPage(p);
  const wholeBytes = (await whole.save(saveOpts)).length;
  onProgress?.(0);
  // Single-page rebuilds.
  const sizes: number[] = [];
  for (let i = 0; i < totalPages; i += 1) {
    const tmp = await PDFDocument.create();
    const [p] = await tmp.copyPages(srcDoc, [i]);
    tmp.addPage(p);
    sizes.push((await tmp.save(saveOpts)).length);
    onProgress?.(i + 1);
    if (i % 4 === 0) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }
  return { sizes, wholeBytes };
}

/**
 * Extract the "first line" text of every page for Smart detection.
 * The header band (top 12% of the page) is where repeating document headers
 * and chapter titles live — extracting ONLY that band makes repeated-header
 * detection robust (the old full-page text mixed the header with the body, so
 * two pages of the same invoice never matched). Falls back to the full page
 * text when a page has no text in the top band (unusual layouts).
 */
async function extractSmartFirstLines(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  jsDoc: any,
  totalPages: number,
  onProgress?: (done: number) => void,
): Promise<string[]> {
  const firstLines: string[] = [];
  for (let i = 0; i < totalPages; i += 1) {
    try {
      const pg = await jsDoc.getPage(i + 1);
      const vp = pg.getViewport({ scale: 1 });
      const tc = await pg.getTextContent();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const items: any[] = tc.items ?? [];
      const top = items
        .filter((it) => typeof it.str === 'string' && it.str.trim().length > 0 && Array.isArray(it.transform))
        .filter((it) => (vp.height - it.transform[5]) < vp.height * 0.12)
        .map((it) => it.str);
      const joined = top.length > 0
        ? top.join(' ')
        : items.map((it) => (typeof it.str === 'string' ? it.str : '')).join(' ');
      firstLines.push(joined.replace(/\s+/g, ' ').trim().slice(0, 120));
      try { await pg.cleanup(); } catch { /* ignore */ }
    } catch {
      firstLines.push('');
    }
    onProgress?.(i + 1);
  }
  return firstLines;
}

/**
 * Smart split (local auto-detect) — finds natural split boundaries from each
 * page's opening text. A new group starts at:
 *   - chapter/section-style headings ("Chapter 2", "1. Introduction", "Appendix A")
 *   - repeated first-line headers — batch documents (invoices, receipts,
 *     statements). Two shapes are handled:
 *       A) the same header repeats on EVERY page of each document (scanned
 *          batches): consecutive same-header runs become one group each;
 *       B) the header appears only on the first page of each document (a
 *          minority of pages): those pages start a new group;
 *   - the page right after a blank separator page.
 * Page 1 always starts the first group. Returns null when no structure is
 * found (caller shows a friendly fallback message). The matched signal is
 * reported back so the UI can explain WHY Smart cut where it cut.
 * 100% local — no upload, no AI API.
 */
interface SmartDetectResult {
  groups: number[][];
  signal: 'headings' | 'repeat' | 'blank';
}

function detectSmartGroups(firstLines: string[], totalPages: number): SmartDetectResult | null {
  if (firstLines.length !== totalPages) return null;
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const cap = Math.max(2, Math.floor(totalPages * 0.6));

  // Signal 1 (strongest): chapter/section/appendix headings — deliberate structure
  const headingRe = /^(chapter|section|part|appendix|article)\b/i;
  const headingPages: number[] = [];
  firstLines.forEach((line, idx) => {
    if (idx > 0 && headingRe.test(line)) headingPages.push(idx);
  });

  // Signal 2: repeated first-line headers → batch documents (invoices, receipts…)
  const byLine = new Map<string, number[]>();
  firstLines.forEach((line, idx) => {
    const key = norm(line).slice(0, 48);
    if (!key) return;
    const arr = byLine.get(key);
    if (arr) arr.push(idx); else byLine.set(key, [idx]);
  });
  const repeatPages: number[] = [];
  byLine.forEach((pages) => {
    // Repeats on 2+ pages, but not on nearly every page (a letterhead that is on
    // every page is stationery, not a document boundary).
    if (pages.length >= 2 && pages.length <= cap) {
      pages.forEach((p) => repeatPages.push(p));
    }
  });

  // Signal 3: blank separator page → the NEXT page starts a new group.
  // Only trusted when the document HAS text overall and blanks are a small
  // minority — an image-only PDF (every page looks "blank" to the text
  // extractor) is not a stack of blank separators, and must fall through to
  // the honest "no structure found" message instead of exploding into
  // one-page files.
  const blankNext: number[] = [];
  firstLines.forEach((line, idx) => {
    if (idx > 0 && idx < totalPages - 1 && line.length < 3) blankNext.push(idx + 1);
  });
  const textyPages = firstLines.filter((l) => l.length > 10).length;
  const blankUsable = blankNext.length > 0
    && blankNext.length <= Math.max(1, Math.floor(totalPages * 0.3))
    && textyPages >= Math.ceil(totalPages * 0.3);

  // Priority chain — signals are never mixed (mixing over-splits: filler pages
  // that happen to repeat text would poison real chapter boundaries).
  let boundaryList: number[];
  let signal: SmartDetectResult['signal'];
  if (headingPages.length > 0) {
    boundaryList = headingPages; signal = 'headings';
  } else {
    // Case A: consecutive same-header runs (header printed on every page of
    // each document). Fires only when EVERY run holds 2+ pages and there are
    // 2+ runs — a 100-unique-page book (all runs length 1) or a letterhead on
    // every page (one single run) can never explode into one-page files.
    const keys = firstLines.map((line) => norm(line).slice(0, 48));
    const runs: number[][] = [];
    for (let i = 0; i < totalPages; i += 1) {
      if (i > 0 && keys[i] && keys[i] === keys[i - 1]) runs[runs.length - 1].push(i);
      else runs.push([i]);
    }
    if (runs.length >= 2 && runs.every((r) => r.length >= 2)) {
      boundaryList = runs.map((r) => r[0]);
      signal = 'repeat';
    } else if (repeatPages.length > 0) {
      // Case B: header repeated on a minority of pages — each occurrence
      // starts a new document.
      boundaryList = repeatPages; signal = 'repeat';
    } else if (blankUsable) {
      boundaryList = blankNext; signal = 'blank';
    } else {
      return null;
    }
  }

  const boundaries = new Set<number>([0, ...boundaryList]);
  const sorted = Array.from(boundaries).sort((a, b) => a - b);
  const groups: number[][] = [];
  for (let g = 0; g < sorted.length; g += 1) {
    const start = sorted[g];
    const end = (g + 1 < sorted.length ? sorted[g + 1] : totalPages) - 1;
    if (end >= start) {
      const grp: number[] = [];
      for (let p = start; p <= end; p += 1) grp.push(p);
      groups.push(grp);
    }
  }
  return { groups, signal };
}

function buildPreviewLabel(arr: number[][]): string {
  return arr
    .map((group) => {
      if (group.length === 0) return '';
      if (group.length === 1) return `${group[0] + 1}`;
      const first = group[0] + 1;
      const last = group[group.length - 1] + 1;
      const isConsecutive = group.every((v, i) => i === 0 || v === group[i - 1] + 1);
      return isConsecutive ? `${first}-${last}` : group.map((v) => v + 1).join(',');
    })
    .filter(Boolean)
    .join(', ');
}

// ─── Visual page picker (same pattern as PDF Rotator / Extract Pages) ────────
// Thumbnails render ONCE per upload with pdf.js (scale 0.4, JPEG blob URLs).
// Selection and rotation are pure UI state afterwards — instant taps, and the
// preview can never drift out of sync with what "Split PDF" saves.
// Cap how many thumbnails we render (more is slow on very big PDFs).
const MAX_THUMBS = 30;

interface Thumb {
  url: string;
  pageNum: number;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfSplitterClient() {
  const [files, setFiles] = useState<File[]>([]);
  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);
  const [pageCount, setPageCount] = useState<number>(0);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const [mode, setMode] = useState<SplitMode>('ranges');
  // Custom ranges: the user types From–To and taps Apply for EACH range
  // (1-2 apply, then 3-4 apply, then 5-6 apply…). Every applied range
  // becomes its own PDF file in the download. No comma syntax to learn.
  const [customRanges, setCustomRanges] = useState<CustomRange[]>([]);
  const [customFrom, setCustomFrom] = useState<number>(1);
  const [customTo, setCustomTo] = useState<number>(3);
  // Index of the chip currently being edited (tap chip → inputs load it →
  // Apply turns into Update and rewrites that range in place).
  const [editingRangeIdx, setEditingRangeIdx] = useState<number | null>(null);
  const [everyN, setEveryN] = useState<number>(5);
  const [sizeKB, setSizeKB] = useState<number>(500);
  // ── Selection state ──
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());
  // Visual page picker state (same pattern as PDF Rotator / Extract Pages)
  const [thumbs, setThumbs] = useState<Thumb[]>([]);
  const [isGeneratingThumbs, setIsGeneratingThumbs] = useState<boolean>(false);
  const [mergeExtracted, setMergeExtracted] = useState<boolean>(false);
  const [sizeUnit, setSizeUnit] = useState<'KB' | 'MB'>('KB');
  // Free-typing size input — the RAW string the user sees. The canonical limit
  // lives in sizeKB (whole KB); the string may hold "", "0.", "1.5" mid-typing
  // without the field snapping back (the old controlled-number input was
  // impossible to clear and swallowed the "." when typing decimals).
  const [sizeInputStr, setSizeInputStr] = useState<string>('500');
  // Measured REAL byte sizes for Size mode (rebuilt whole doc + each single
  // page), measured once per file in the background when Size mode opens.
  // BOTH the live preview and the actual split consume this, so the preview
  // always matches the ZIP exactly.
  const [sizeMeasure, setSizeMeasure] = useState<{ key: string; sizes: number[]; wholeBytes: number } | null>(null);
  const [measuringSizes, setMeasuringSizes] = useState<boolean>(false);
  const [measurePct, setMeasurePct] = useState<number>(0);
  const sizeMeasureSeqRef = useRef(0);
  // ── Smart mode: auto-detected split points (cached per file) ──
  // The SAME detection the Split runs (pdf.js page text → detectSmartGroups),
  // executed up-front with a live progress so the user SEES what Smart found
  // before downloading. Cached in smartAnalysis so Split is instant afterwards
  // — the preview and the ZIP can never disagree.
  const [smartAnalysis, setSmartAnalysis] = useState<{ key: string; groups: number[][]; signal: string; scanned: boolean } | null>(null);
  const [smartScanning, setSmartScanning] = useState<boolean>(false);
  const [smartPct, setSmartPct] = useState<number>(0);
  const smartSeqRef = useRef(0);
  // Quick range select (smart selection — hundreds of pages in one tap)
  const [rangeFrom, setRangeFrom] = useState<number>(1);
  const [rangeTo, setRangeTo] = useState<number>(1);
  const [splitResults, setSplitResults] = useState<SplitResult[]>([]);
  const [zipBytes, setZipBytes] = useState<Blob | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [hasResult, setHasResult] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false); // mobile-only settings drawer (same pattern as Merge PDF)
  // Instant drawer response: flip the drawer DOM synchronously in the tap frame.
  // React's async commit (measured ~40ms desktop dev; 100-300ms on phones) must
  // never delay the first animation frame. State stays the source of truth — the
  // re-render that follows writes the exact same values, so DOM and state agree.
  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'block';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'inline-flex';
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'none';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'none';
    setSettingsOpen(false);
  };
  const fileInputRef = useRef<HTMLInputElement>(null) as RefObject<HTMLInputElement>;
  const zipUrlRef = useRef<string | null>(null);
  const thumbUrlsRef = useRef<string[]>([]);
  // Incremental thumbnails: keep one pdf.js document alive so "Load more" can
  // render the next batch without re-parsing the file (500/1000-page PDFs).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const thumbDocRef = useRef<any>(null);
  const thumbNextRef = useRef<number>(1);
  const lastClickedPageRef = useRef<number | null>(null);

  const destroyThumbDoc = useCallback(() => {
    const doc = thumbDocRef.current;
    thumbDocRef.current = null;
    thumbNextRef.current = 1;
    if (doc) { try { doc.destroy(); } catch { /* ignore */ } }
  }, []);

  // Render one page of a pdf.js document to a JPEG blob URL (Rotator pattern).
  const renderThumbFromDoc = useCallback(async (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    doc: any,
    pageNum: number,
  ): Promise<Thumb | null> => {
    const page = await doc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 0.4 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.7));
    try { await page.cleanup(); } catch { /* ignore */ }
    if (!blob) return null;
    return { url: URL.createObjectURL(blob), pageNum };
  }, []);

  // Auto-close the mobile settings drawer whenever the workspace leaves the files state
  useEffect(() => {
    if (files.length === 0 || hasResult) setSettingsOpen(false);
  }, [files.length, hasResult]);

  useEffect(() => { thumbUrlsRef.current = thumbs.map((t) => t.url); }, [thumbs]);

  // ─── Size mode: measure REAL page byte sizes in the background ───
  // Runs once per file (cached via sizeMeasure). While it runs the panel shows
  // a "Measuring page sizes…" hint with the rough estimate; when it lands, the
  // live preview (page badges + exact file count) appears and the Split itself
  // reuses the same data — preview and ZIP can never disagree.
  useEffect(() => {
    if (mode !== 'size' || !originalFile || pageCount <= 0) return;
    const key = sizeMeasureKeyFor(originalFile, pageCount);
    if (!key || (sizeMeasure && sizeMeasure.key === key)) return;
    const seq = ++sizeMeasureSeqRef.current;
    let cancelled = false;
    setMeasuringSizes(true);
    setMeasurePct(0);
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buf = await originalFile.arrayBuffer();
        const doc = await PDFDocument.load(new Uint8Array(buf), { ignoreEncryption: true });
        if (doc.isEncrypted) throw new Error('encrypted');
        const { sizes, wholeBytes } = await measurePdfPageSizes(doc, pageCount, (done) => {
          if (seq === sizeMeasureSeqRef.current && !cancelled) {
            setMeasurePct(Math.round((done / Math.max(1, pageCount)) * 100));
          }
        });
        if (cancelled || seq !== sizeMeasureSeqRef.current) return;
        setSizeMeasure({ key, sizes, wholeBytes });
      } catch {
        // Measurement is an enhancement — the rough estimate keeps working.
      } finally {
        if (!cancelled && seq === sizeMeasureSeqRef.current) setMeasuringSizes(false);
      }
    })();
    return () => { cancelled = true; };
  }, [mode, originalFile, pageCount, sizeMeasure]);

  // ─── Add files (bulk) ───
  const addFiles = useCallback(async (newFiles: FileList | File[]) => {
    const pdfs = Array.from(newFiles).filter(f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    const sizeErr = pdfBatchSizeRejection(pdfs);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    if (pdfs.length === 0) {
      setError('Please pick PDF files (.pdf).');
      return;
    }
    // Split works on ONE PDF at a time. Accepting a second file here would
    // silently wipe the user's typed ranges, recompute defaults from the WRONG
    // file, and never split the extra file (it only shows as a card). Guard it.
    if (files.length > 0) {
      setError('Split works on one PDF at a time. Click “Start over” to load a different file.');
      return;
    }
    setError(null);
    setIsProcessing(false);
    setHasResult(false);
    setSplitResults([]);
    setZipBytes(null);
    setProgress(0);
    setRotations({});
    setSelectedPages(new Set());
    setMergeExtracted(false);
    setRangeFrom(1);
    setRangeTo(1);
    setCustomRanges([]);
    setCustomFrom(1);
    setCustomTo(3);
    setEditingRangeIdx(null);
    // A new file invalidates the Size-mode measurement cache (different bytes).
    setSizeMeasure(null);
    setMeasuringSizes(false);
    setMeasurePct(0);
    sizeMeasureSeqRef.current += 1;
    // A new file invalidates the Smart-mode scan cache too.
    setSmartAnalysis(null);
    setSmartScanning(false);
    setSmartPct(0);
    smartSeqRef.current += 1;
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    thumbUrlsRef.current = [];
    setThumbs([]);
    setIsGeneratingThumbs(false);
    destroyThumbDoc();
    lastClickedPageRef.current = null;
    if (zipUrlRef.current && zipUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(zipUrlRef.current);
      zipUrlRef.current = null;
    }
    setFiles(prev => [...prev, ...pdfs]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    // Read page count from the first file
    try {
      const { PDFDocument } = await import('pdf-lib');
      const arrayBuffer = await pdfs[0].arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('PDF is encrypted — password required');
      setPageCount(doc.getPageCount());
      setCustomRanges([]);
      setCustomFrom(1);
      setCustomTo(Math.min(3, doc.getPageCount()));
      setEditingRangeIdx(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not read that PDF: ${message}`);
      }
      setPageCount(0);
    }
  }, [files.length, destroyThumbDoc]);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) void addFiles(e.target.files);
    e.target.value = '';
  }, [addFiles]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) void addFiles(e.dataTransfer.files);
  }, [addFiles]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  // Paste from clipboard
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pasted: File[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (it.kind === 'file') {
          const file = it.getAsFile();
          if (file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
            pasted.push(file);
          }
        }
      }
      if (pasted.length > 0) {
        void addFiles(pasted);
        e.preventDefault();
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (zipUrlRef.current && zipUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(zipUrlRef.current);
      }
      thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
      destroyThumbDoc();
    };
  }, [destroyThumbDoc]);

  // ─── Render first page of EACH uploaded PDF to canvas (bulk file cards) ───
  // Single-file mode now uses the visual page-picker grid (img thumbnails, same
  // pattern as PDF Rotator / Extract Pages), so this canvas path only runs for 2+ files.
  useEffect(() => {
    let cancelled = false;
    async function renderAllPreviews() {
      if (files.length <= 1) return;
      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        for (let i = 0; i < files.length; i += 1) {
          if (cancelled) return;
          const canvas = document.querySelector<HTMLCanvasElement>(`canvas[data-file-idx="${i}"]`);
          if (!canvas) continue;
          try {
            const buf = await files[i].arrayBuffer();
            const doc = await pdfjs.getDocument({ data: buf }).promise;
            if (cancelled) return;
            if (i === 0) setPageCount(doc.numPages);
            const page = await doc.getPage(1);
            const ctx = canvas.getContext('2d');
            if (!ctx || cancelled) continue;
            const targetWidth = 120;
            const viewportBase = page.getViewport({ scale: 1 });
            const scale = targetWidth / viewportBase.width;
            const viewport = page.getViewport({ scale });
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            canvas.style.maxWidth = '100%';
            canvas.style.maxHeight = '100%';
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport, canvas }).promise;
          } catch { /* skip */ }
        }
      } catch { /* pdfjs failed */ }
    }
    renderAllPreviews();
    return () => { cancelled = true; };
  }, [files]);

  // ─── Generate page thumbnails for the visual picker (same pattern as PDF Rotator) ───
  // pdf.js renders each page to a canvas, canvas → JPEG blob → object URL.
  // Pages appear one-by-one as they render, so even big PDFs show progress.
  // The pdf.js document STAYS OPEN so "Load more pages" can render the next
  // batch on demand — a 1000-page PDF never renders all thumbnails up front.
  useEffect(() => {
    if (!originalFile || pageCount <= 0) return;
    let cancelled = false;
    // Clean any previous thumbnails before regenerating
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    thumbUrlsRef.current = [];
    setThumbs([]);
    setIsGeneratingThumbs(true);
    (async () => {
      try {
        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        }
        const buf = await originalFile.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        if (cancelled) {
          try { await loadingTask.destroy(); } catch { /* ignore */ }
          return;
        }
        thumbDocRef.current = pdf;
        thumbNextRef.current = 1;
        const total = Math.min(pdf.numPages, MAX_THUMBS);
        const newThumbs: Thumb[] = [];
        for (let i = 1; i <= total; i++) {
          if (cancelled) return;
          const thumb = await renderThumbFromDoc(pdf, i);
          if (thumb && !cancelled) {
            newThumbs.push(thumb);
            setThumbs([...newThumbs]);
          }
        }
        thumbNextRef.current = total + 1;
      } catch {
        // Thumbnail generation is best-effort — the Select-pages number grid still works fully.
        if (!cancelled) setThumbs([]);
      } finally {
        if (!cancelled) setIsGeneratingThumbs(false);
      }
    })();
    return () => { cancelled = true; };
  }, [originalFile, pageCount, renderThumbFromDoc]);

  // ─── Toggle one page for splitting (click a thumbnail box) ───
  // selectedPages stores 0-based page indices (shared with the number grid in
  // the settings panel, so both stay in sync automatically).
  // "Extract all pages" and "Select pages" are DIFFERENT modes — a tap while
  // any other mode is active starts a FRESH "Select pages" selection holding
  // just that page, never a stale leftover selection from the other mode.
  const togglePage = useCallback((pageNum: number) => {
    const idx = pageNum - 1;
    // Range (Custom), Fixed (every-N) and Size modes: page boxes light up from
    // the APPLIED RANGES / CHUNKS, not taps — tapping must never hijack the
    // user out of those workflows.
    if (mode === 'ranges' || mode === 'every' || mode === 'size') return;
    if (mode !== 'select') {
      setMode('select');
      setSelectedPages(new Set([idx]));
      return;
    }
    setSelectedPages((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx); else next.add(idx);
      return next;
    });
  }, [mode]);

  // ─── Load more thumbnails on demand (big PDFs: 500/1000 pages) ───
  // Renders the next MAX_THUMBS pages from the still-open pdf.js document.
  const loadMoreThumbs = useCallback(() => {
    const doc = thumbDocRef.current;
    if (!doc || isGeneratingThumbs) return;
    const from = thumbNextRef.current;
    const to = Math.min(from + MAX_THUMBS - 1, pageCount);
    if (from > pageCount || to < from) return;
    thumbNextRef.current = to + 1;
    void (async () => {
      setIsGeneratingThumbs(true);
      const batch: Thumb[] = [];
      for (let i = from; i <= to; i += 1) {
        try {
          const thumb = await renderThumbFromDoc(doc, i);
          if (thumb) batch.push(thumb);
        } catch {
          break;
        }
      }
      if (batch.length > 0) setThumbs((prev) => [...prev, ...batch]);
      setIsGeneratingThumbs(false);
    })();
  }, [isGeneratingThumbs, pageCount, renderThumbFromDoc]);

  // ─── Smart selection — split a 1000-page PDF without tapping page by page ──
  const selectAllPages = useCallback(() => {
    setMode('select');
    setSelectedPages(new Set(Array.from({ length: pageCount }, (_, i) => i)));
  }, [pageCount]);

  const clearSelection = useCallback(() => {
    setMode('select');
    setSelectedPages(new Set());
  }, []);

  const invertSelection = useCallback(() => {
    setMode('select');
    setSelectedPages((prev) => {
      const next = new Set<number>();
      for (let i = 0; i < pageCount; i += 1) if (!prev.has(i)) next.add(i);
      return next;
    });
  }, [pageCount]);

  // Quick range select: "from – to" selects hundreds of pages in one tap.
  // APPLYING REPLACES the selection with exactly this range — picking 1-15,
  // then changing your mind to 1-14 and applying again must leave exactly
  // 14 pages selected, never the old 15. (To add MORE ranges on top, tap
  // page boxes or shift-click a span — taps always add.)
  const selectRange = useCallback(() => {
    if (pageCount <= 0) return;
    const a = Math.min(Math.max(1, Math.round(rangeFrom)), pageCount);
    const b = Math.min(Math.max(1, Math.round(rangeTo)), pageCount);
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    setMode('select');
    const next = new Set<number>();
    for (let p = lo; p <= hi; p += 1) next.add(p - 1);
    setSelectedPages(next);
  }, [rangeFrom, rangeTo, pageCount]);

  // ─── Custom ranges: apply / edit / remove / clear ──────────────────────
  // APPLY adds a standalone range (each one becomes its own PDF file). After
  // every apply the inputs auto-advance to the next page pair so a 100-page
  // PDF can be sliced 1-2, 3-4, 5-6… with a tap per range.
  // EDIT: tapping an applied chip loads its numbers into the inputs — Apply
  // then becomes UPDATE and changes THAT range in place (1-2 → 1-3, 3-4 →
  // 4-6…), so fixing a mistake never means remove-and-retype.
  const applyCustomRange = useCallback(() => {
    if (pageCount <= 0) return;
    const a = Math.min(Math.max(1, Math.round(customFrom)), pageCount);
    const b = Math.min(Math.max(1, Math.round(customTo)), pageCount);
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    if (editingRangeIdx !== null) {
      setCustomRanges((prev) => prev.map((r, i) => (i === editingRangeIdx ? { from: lo, to: hi } : r)));
      setEditingRangeIdx(null);
    } else {
      setCustomRanges((prev) => [...prev, { from: lo, to: hi }]);
    }
    const nextFrom = hi + 1;
    if (nextFrom <= pageCount) {
      setCustomFrom(nextFrom);
      setCustomTo(Math.min(nextFrom + 1, pageCount));
    }
  }, [customFrom, customTo, pageCount, editingRangeIdx]);

  // Tap a chip to edit it; tap it again to cancel the edit.
  const startEditRange = useCallback((index: number) => {
    const r = customRanges[index];
    if (!r) return;
    setCustomFrom(r.from);
    setCustomTo(r.to);
    setEditingRangeIdx((cur) => (cur === index ? null : index));
  }, [customRanges]);

  const removeCustomRange = useCallback((index: number) => {
    setCustomRanges((prev) => prev.filter((_, i) => i !== index));
    // Keep the editing pointer consistent with the shifted list.
    setEditingRangeIdx((cur) => (cur === null ? null : cur === index ? null : cur > index ? cur - 1 : cur));
  }, []);

  const clearCustomRanges = useCallback(() => {
    setCustomRanges([]);
    setEditingRangeIdx(null);
  }, []);

  // ─── Smart mode: scan page text and find split points (cached per file) ───
  // Same detection the Split uses, run up-front with a visible progress so the
  // user sees the found groups BEFORE downloading. Split reuses this cache —
  // instant split, and the preview always matches the ZIP.
  const runSmartDetect = useCallback(async (force = false) => {
    if (!originalFile || pageCount <= 0 || smartScanning) return;
    const key = sizeMeasureKeyFor(originalFile, pageCount);
    if (!force && smartAnalysis && smartAnalysis.key === key && smartAnalysis.scanned) return;
    const seq = ++smartSeqRef.current;
    setSmartScanning(true);
    setSmartPct(0);
    try {
      const pdfjs = await import('pdfjs-dist');
      if (pdfjs.GlobalWorkerOptions) {
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = await originalFile.arrayBuffer();
      // Private copy — pdf.js detaches the buffer it is handed.
      const task = pdfjs.getDocument({ data: new Uint8Array(buf.slice(0)), disableRange: true, disableStream: true });
      const jsDoc = await task.promise;
      const firstLines = await extractSmartFirstLines(jsDoc, pageCount, (done) => {
        if (seq === smartSeqRef.current) {
          setSmartPct(Math.round((done / pageCount) * 100));
        }
      });
      // Yield to the main thread between pages keeps the UI smooth on big
      // files; extractSmartFirstLines awaits internally per page.
      if (firstLines.length === pageCount) {
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
      }
      try { await task.destroy(); } catch { /* ignore */ }
      const res = firstLines.length === pageCount ? detectSmartGroups(firstLines, pageCount) : null;
      if (seq !== smartSeqRef.current) return;
      setSmartAnalysis({
        key,
        groups: res ? res.groups : [],
        signal: res ? res.signal : '',
        scanned: true,
      });
    } catch {
      // Scanning is best-effort — show the friendly fallback in the panel.
      if (seq === smartSeqRef.current) {
        setSmartAnalysis({ key, groups: [], signal: '', scanned: true });
      }
    } finally {
      if (seq === smartSeqRef.current) setSmartScanning(false);
    }
  }, [originalFile, pageCount, smartScanning, smartAnalysis]);

  // Auto-detect the moment Smart is picked (one tap = answer). The cache key
  // makes this run once per file; re-entering Smart shows the result instantly.
  useEffect(() => {
    if (mode !== 'smart' || !originalFile || pageCount <= 0) return;
    const key = sizeMeasureKeyFor(originalFile, pageCount);
    if (smartAnalysis && smartAnalysis.key === key && smartAnalysis.scanned) return;
    void runSmartDetect();
  }, [mode, originalFile, pageCount, smartAnalysis, runSmartDetect]);

  // ─── Size-mode limit input (free typing) ───
  // The field holds the RAW string so clearing it or typing decimals ("0.",
  // "1.5") never snaps back mid-keystroke. The canonical limit (sizeKB, whole
  // KB) commits on every valid keystroke; blur normalizes the display back to
  // the canonical value. Typing updates the live preview instantly.
  const handleSizeInputChange = useCallback((raw: string) => {
    setSizeInputStr(raw);
    const kb = unitStringToKB(raw, sizeUnit);
    if (kb !== null) setSizeKB(kb);
  }, [sizeUnit]);

  const handleSizeUnitChange = useCallback((u: 'KB' | 'MB') => {
    if (u === sizeUnit) return;
    // Keep the limit identical across units — convert the DISPLAY, not the value.
    setSizeUnit(u);
    setSizeInputStr(kbToUnitString(sizeKB, u));
  }, [sizeUnit, sizeKB]);

  const handleSizeInputBlur = useCallback(() => {
    // Normalize: empty/garbage/intermediate ("500.") snaps to the canonical limit.
    setSizeInputStr(kbToUnitString(sizeKB, sizeUnit));
  }, [sizeKB, sizeUnit]);

  // − / + steppers for the size limit (KB and MB both). Adaptive step so small
  // values adjust finely and big values move fast:
  //   KB:  <100 → ±10 · 100–999 → ±50 · ≥1000 → ±100
  //   MB:  <1 → ±0.1 · 1–9.9 → ±0.5 · ≥10 → ±1
  const stepSizeLimit = useCallback((dir: 1 | -1) => {
    const cur = Math.max(1, sizeKB);
    let step: number;
    if (sizeUnit === 'KB') {
      step = cur < 100 ? 10 : cur < 1000 ? 50 : 100;
    } else {
      step = cur < 1024 ? 102 : cur < 10240 ? 512 : 1024;
    }
    const next = Math.max(1, cur + dir * step);
    setSizeKB(next);
    setSizeInputStr(kbToUnitString(next, sizeUnit));
  }, [sizeKB, sizeUnit]);

  // Shift-click: click page A, shift-click page B → the whole A–B span selects.
  // Same fresh rule as a plain tap: if the span is made while another mode is
  // active, the span itself becomes the fresh "Select pages" selection.
  const handleThumbClick = useCallback((e: React.MouseEvent, pageNum: number) => {
    // Range (Custom), Fixed (every-N) and Size modes: boxes are informational
    // (they show which pages each range/chunk covers) — only the rotate button
    // stays interactive there.
    if (mode === 'ranges' || mode === 'every' || mode === 'size') return;
    const last = lastClickedPageRef.current;
    if (e.shiftKey && last !== null && last !== pageNum) {
      const lo = Math.min(last, pageNum);
      const hi = Math.max(last, pageNum);
      if (mode !== 'select') {
        setMode('select');
        const fresh = new Set<number>();
        for (let p = lo; p <= hi; p += 1) fresh.add(p - 1);
        setSelectedPages(fresh);
      } else {
        setSelectedPages((prev) => {
          const next = new Set(prev);
          for (let p = lo; p <= hi; p += 1) next.add(p - 1);
          return next;
        });
      }
    } else {
      togglePage(pageNum);
    }
    lastClickedPageRef.current = pageNum;
  }, [togglePage, mode]);

  // ─── Computed splits preview (depends on mode, ranges, everyN, pageCount) ───
  const sortedSelectedPages = Array.from(selectedPages)
    .sort((a, b) => a - b)
    .filter((p) => p >= 0 && p < pageCount);

  const selectFilesCount = mergeExtracted
    ? (sortedSelectedPages.length > 0 ? 1 : 0)
    : sortedSelectedPages.length;

  // ─── Size mode: live groups from the measured page sizes ───
  // chunkBySize on the measured single-page byte sizes is EXACTLY the same
  // computation the Split runs, so the preview (badges + file list) matches
  // the ZIP one-to-one. Before the measurement lands we show a rough
  // file-count estimate only.
  const sizeLimitBytes = Math.max(1, sizeKB) * 1024;
  const activeSizeMeasure = (sizeMeasure
    && sizeMeasure.key === sizeMeasureKeyFor(originalFile, pageCount)
    && sizeMeasure.sizes.length === pageCount) ? sizeMeasure : null;
  const sizePreviewGroups: number[][] = (mode === 'size' && activeSizeMeasure && pageCount > 0)
    ? (activeSizeMeasure.wholeBytes <= sizeLimitBytes
        ? [Array.from({ length: pageCount }, (_, i) => i)] // already fits the limit — one file
        : chunkBySize(activeSizeMeasure.sizes, sizeLimitBytes))
    : [];
  const sizeUnderLimit = (mode === 'size' && pageCount > 0 && originalSize > 0
    && (activeSizeMeasure ? activeSizeMeasure.wholeBytes <= sizeLimitBytes : originalSize <= sizeLimitBytes));

  const previewSplits: number[][] = pageCount > 0
    ? mode === 'ranges'
      ? customRanges.map((r) => rangeIndices(r.from, r.to, pageCount)).filter((g) => g.length > 0)
      : mode === 'individual'
        ? Array.from({ length: pageCount }, (_, i) => [i])
        : mode === 'every'
          ? chunkPages(pageCount, everyN)
          : mode === 'select'
            ? (mergeExtracted
                ? (sortedSelectedPages.length > 0 ? [sortedSelectedPages] : [])
                : sortedSelectedPages.map((p) => [p]))
            : mode === 'size'
              ? sizePreviewGroups
              : [] // 'smart' — needs text analysis, no free preview
    : [];

  // Rough chunk count for 'size' mode (estimate only — shown while measuring).
  const sizeChunksEstimate = (pageCount > 0 && originalSize > 0 && sizeKB > 0)
    ? Math.max(1, Math.ceil(originalSize / (sizeKB * 1024)))
    : 0;

  // Smart mode: is the cached scan result for THIS file, and did it find nothing?
  // (Used to disable Split with a clear message instead of an error on click.)
  const smartScannedEmpty = mode === 'smart' && !!smartAnalysis
    && smartAnalysis.key === sizeMeasureKeyFor(originalFile, pageCount)
    && smartAnalysis.scanned && smartAnalysis.groups.length <= 1;

  // Range (Custom) + Fixed (every-N) + Size modes: map every page to the
  // applied range / chunk numbers that cover it (1-based). The preview lights
  // each page up and shows a badge like "1" or "2·3" so the user can SEE what
  // every range (or chunk) grabs — and it updates instantly as numbers change.
  const rangeBadgeMap = new Map<number, number[]>();
  if (mode === 'ranges') {
    customRanges.forEach((r, i) => {
      for (const p of rangeIndices(r.from, r.to, pageCount)) {
        const arr = rangeBadgeMap.get(p);
        if (arr) arr.push(i + 1); else rangeBadgeMap.set(p, [i + 1]);
      }
    });
  } else if (mode === 'every') {
    chunkPages(pageCount, everyN).forEach((g, i) => {
      for (const p of g) {
        const arr = rangeBadgeMap.get(p);
        if (arr) arr.push(i + 1); else rangeBadgeMap.set(p, [i + 1]);
      }
    });
  } else if (mode === 'size') {
    sizePreviewGroups.forEach((g, i) => {
      for (const p of g) {
        const arr = rangeBadgeMap.get(p);
        if (arr) arr.push(i + 1); else rangeBadgeMap.set(p, [i + 1]);
      }
    });
  }

  // Custom range LIVE typing preview: the From/To numbers the user is typing
  // right now light their pages in the grid (dashed border) and show a live
  // line under the inputs — every keystroke updates instantly, increasing or
  // decreasing, before Apply is ever tapped.
  const pendingRangeIdx = mode === 'ranges' && pageCount > 0
    ? rangeIndices(customFrom, customTo, pageCount)
    : [];
  const pendingRangeSet = new Set<number>(pendingRangeIdx);
  const pendingRangeLabel = pendingRangeIdx.length > 0
    ? (pendingRangeIdx.length === 1
        ? `page ${pendingRangeIdx[0] + 1}`
        : `pages ${pendingRangeIdx[0] + 1}–${pendingRangeIdx[pendingRangeIdx.length - 1] + 1}`)
    : 'no pages';

  // ─── Split PDF ───
  const handleSplit = useCallback(async () => {
    if (!originalFile || pageCount === 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setHasResult(false);
    setSplitResults([]);
    setZipBytes(null);
    try {
      const { PDFDocument, degrees } = await import('pdf-lib');
      const arrayBuffer = await originalFile.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (srcDoc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      setProgress(15);

      let groups: number[][] = [];
      if (mode === 'ranges') {
        groups = customRanges.map((r) => rangeIndices(r.from, r.to, pageCount)).filter((g) => g.length > 0);
        if (groups.length === 0) {
          setError('No page ranges yet. Type From and To, then tap Apply to add at least one range.');
          setIsProcessing(false);
          return;
        }
      } else if (mode === 'individual') {
        groups = Array.from({ length: pageCount }, (_, i) => [i]);
      } else if (mode === 'every') {
        groups = chunkPages(pageCount, everyN);
        if (groups.length === 0) {
          setError('Please type a number N of 1 or more for "Split every N pages".');
          setIsProcessing(false);
          return;
        }
      } else if (mode === 'select') {
        const sel = Array.from(selectedPages)
          .sort((a, b) => a - b)
          .filter((p) => p >= 0 && p < pageCount);
        if (sel.length === 0) {
          setError('Select at least one page first (Pages → Select pages).');
          setIsProcessing(false);
          return;
        }
        groups = mergeExtracted ? [sel] : sel.map((p) => [p]);
      } else if (mode === 'smart') {
        // Smart (local auto-detect): reuse the panel's cached detection when it
        // already ran for THIS file (instant split, preview === ZIP). Otherwise
        // extract each page's opening text with pdf.js and find natural
        // boundaries — repeated headers, section headings, blank separators.
        // 100% in-browser; the source bytes are passed as a private copy because
        // pdf.js detaches the buffer it is handed.
        const smartKey = sizeMeasureKeyFor(originalFile, pageCount);
        const cachedSmart = smartAnalysis && smartAnalysis.key === smartKey && smartAnalysis.scanned
          ? smartAnalysis
          : null;
        if (cachedSmart && cachedSmart.groups.length > 1) {
          groups = cachedSmart.groups;
        } else {
          setProgress(12);
          const pdfjs = await import('pdfjs-dist');
          pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
          let firstLines: string[] = [];
          try {
            const smartTask = pdfjs.getDocument({ data: bytes.slice(0) });
            const jsDoc = await smartTask.promise;
            firstLines = await extractSmartFirstLines(jsDoc, pageCount, (done) => {
              setProgress(12 + Math.round((done / Math.max(1, pageCount)) * 28));
            });
            try { await smartTask.destroy(); } catch { /* ignore */ }
          } catch {
            firstLines = [];
          }
          const res = firstLines.length === pageCount ? detectSmartGroups(firstLines, pageCount) : null;
          groups = res ? res.groups : [];
          // Cache for the panel so it shows the same result.
          if (sizeMeasureKeyFor(originalFile, pageCount) === smartKey) {
            setSmartAnalysis({ key: smartKey, groups, signal: res ? res.signal : '', scanned: true });
          }
        }
        if (groups.length <= 1) {
          setError('Smart could not find repeating headers, section titles, or blank separators in this PDF. Try Custom ranges or Fixed (every N pages) instead.');
          setIsProcessing(false);
          return;
        }
      } else {
        // mode === 'size' — chunk by REAL measured page byte sizes. The exact
        // same computation (chunkBySize on measured sizes) drives the live
        // preview, so the ZIP always contains exactly the files the preview
        // promised — and every file stays ≤ the limit, because a chunk's real
        // rebuilt size is never bigger than the sum of its single-page sizes
        // (shared fonts/images de-duplicate, overhead exists once per file).
        const limitBytes = Math.max(1, sizeKB) * 1024;
        const key = sizeMeasureKeyFor(originalFile, pageCount);
        const cached = sizeMeasure && sizeMeasure.key === key && sizeMeasure.sizes.length === pageCount
          ? sizeMeasure
          : null;
        if (cached) {
          // Fast path: the background measurement already landed — instant.
          if (cached.wholeBytes <= limitBytes) {
            // The whole PDF rebuilt already fits the limit — one file, no split.
            groups = [Array.from({ length: pageCount }, (_, i) => i)];
          } else {
            groups = chunkBySize(cached.sizes, limitBytes);
          }
        } else {
          // Measurement hadn't finished — measure right now with progress,
          // then chunk identically (and cache for next time).
          const measured = await measurePdfPageSizes(srcDoc, pageCount, (done) => {
            setProgress(15 + Math.round((done / Math.max(1, pageCount)) * 35));
          });
          if (sizeMeasureKeyFor(originalFile, pageCount) === key) {
            setSizeMeasure({ key, sizes: measured.sizes, wholeBytes: measured.wholeBytes });
          }
          if (measured.wholeBytes <= limitBytes) {
            groups = [Array.from({ length: pageCount }, (_, i) => i)];
          } else {
            groups = chunkBySize(measured.sizes, limitBytes);
          }
        }
        if (groups.length === 0) {
          setError('Could not split by size — please try a larger size limit.');
          setIsProcessing(false);
          return;
        }
      }

      // All modes save with default compression (object streams) — one less
      // setting to think about. Splitting copies pages as-is; no quality loss.
      const zip = new JSZip();
      const outResults: SplitResult[] = [];
      const baseName = (originalFile.name.replace(/\.[^.]+$/, '') || 'document').slice(0, 60).replace(/[^\w-]+/g, '_') || 'document';
      const total = groups.length;
      const usedNames = new Set<string>();

      // Per-page rotate buttons on the thumbnail grid bake into the output —
      // same-to-same with Extract Pages: the preview Rotate spins that page
      // AND its split part keeps the rotation. rotations is keyed by the
      // 0-based source page index; copyPages returns pages in group order.
      for (let g = 0; g < total; g += 1) {
        const group = groups[g];
        if (group.length === 0) continue;
        const out = await PDFDocument.create();
        const copied = await out.copyPages(srcDoc, group);
        for (let ci = 0; ci < copied.length; ci += 1) {
          const pageRot = (((rotations[group[ci]] ?? 0) % 360) + 360) % 360;
          if (pageRot !== 0) {
            copied[ci].setRotation(degrees((copied[ci].getRotation().angle + pageRot) % 360));
          }
          out.addPage(copied[ci]);
        }
        const outBytes = await out.save({ useObjectStreams: true, addDefaultPage: false });
        const outBuf = outBytes.slice().buffer;
        const blob = new Blob([outBuf], { type: 'application/pdf' });

        // Build a clean file name based on the actual page numbers (1-based)
        const humanPages = group.map((p) => p + 1);
        let nameSuffix: string;
        if (group.length === 1) {
          nameSuffix = `page-${humanPages[0]}`;
        } else {
          const first = humanPages[0];
          const last = humanPages[humanPages.length - 1];
          const isConsecutive = humanPages.every((v, i) => i === 0 || v === humanPages[i - 1] + 1);
          nameSuffix = isConsecutive ? `pages-${first}-${last}` : `pages-${humanPages.join('-')}`;
        }
        let name = `${baseName}-${nameSuffix}.pdf`;
        let counter = 1;
        while (usedNames.has(name)) {
          counter += 1;
          name = `${baseName}-${nameSuffix}-${counter}.pdf`;
        }
        usedNames.add(name);
        zip.file(name, blob);
        outResults.push({ name, size: blob.size, pageCount: group.length });

        setProgress(Math.round(((g + 1) / total) * 75) + 15);
        if (g % 3 === 0) {
          await new Promise<void>((resolve) => setTimeout(resolve, 0));
        }
      }

      setSplitResults(outResults);
      setProgress(95);

      const zipBlob = await zip.generateAsync({
        type: 'blob',
        mimeType: 'application/zip',
      });
      if (zipUrlRef.current && zipUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(zipUrlRef.current);
      }
      setZipBytes(zipBlob);
      setProgress(100);
      setHasResult(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not split that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [originalFile, pageCount, mode, customRanges, everyN, sizeKB, sizeMeasure, smartAnalysis, selectedPages, mergeExtracted, rotations]);

  // ─── Download ZIP ───
  const handleDownload = useCallback(() => {
    if (!zipBytes) return;
    if (zipUrlRef.current && zipUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(zipUrlRef.current);
    }
    const url = URL.createObjectURL(zipBytes);
    zipUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'document';
    a.download = `${baseName}-split.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => {
      if (zipUrlRef.current === url) {
        URL.revokeObjectURL(url);
        zipUrlRef.current = null;
      }
    }, 1500);
  }, [zipBytes, originalFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (zipUrlRef.current && zipUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(zipUrlRef.current);
      zipUrlRef.current = null;
    }
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    thumbUrlsRef.current = [];
    setThumbs([]);
    setIsGeneratingThumbs(false);
    setMode('ranges'); // fresh start always lands back on the default Range mode
    setFiles([]);
    setPageCount(0);
    setSplitResults([]);
    setZipBytes(null);
    setError(null);
    setProgress(0);
    setHasResult(false);
    setRotations({});
    setIsProcessing(false);
    setSelectedPages(new Set());
    setMergeExtracted(false);
    setRangeFrom(1);
    setRangeTo(1);
    setCustomRanges([]);
    setCustomFrom(1);
    setCustomTo(3);
    setEditingRangeIdx(null);
    // Size mode back to its defaults — fresh file, fresh measurement.
    setSizeKB(500);
    setSizeUnit('KB');
    setSizeInputStr('500');
    setSizeMeasure(null);
    setMeasuringSizes(false);
    setMeasurePct(0);
    sizeMeasureSeqRef.current += 1;
    // Smart mode scan cache back to its defaults too.
    setSmartAnalysis(null);
    setSmartScanning(false);
    setSmartPct(0);
    smartSeqRef.current += 1;
    lastClickedPageRef.current = null;
    destroyThumbDoc();
  }, [destroyThumbDoc]);

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile && (
          <PdfToolHero
            icon={<Scissors className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="Split PDF"
            tagline="Split a PDF by page ranges, by size, or extract every page into separate files. Download all as a ZIP. 100% browser-based."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 33, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile && !hasResult ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
            <div className={originalFile && !hasResult ? 'w-full' : 'max-w-3xl mx-auto'}>
              {!originalFile ? (
                /* ── UPLOAD AREA ── */
                <PdfUploadDropzone
                  fileInputRef={fileInputRef}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onFileInput={handleFileInput}
                  dragOver={dragOver}
                  isProcessing={isProcessing}
                  error={error}
                  ariaLabel="Upload PDF: click, drag and drop, or paste from clipboard"
                  accept="application/pdf,.pdf"
                  multiple
                  buttonLabel="Select PDF files"
                />
              ) : hasResult ? (
                /* ── RESULT CARD (post-process — unchanged from prior audit) ── */
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary/50 text-white">
                        <Check className="h-4 w-4" />
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-foreground">
                        Your splits are ready! {splitResults.length} file{splitResults.length === 1 ? '' : 's'} created.
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-4">
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Files in ZIP</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{splitResults.length}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">ZIP Size</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{zipBytes ? formatBytes(zipBytes.size) : '—'}</div>
                      </div>
                    </div>
                    {/* File list preview */}
                    <div className="mb-4 max-h-40 overflow-y-auto rounded-lg border border-border/40 bg-background/40">
                      <table className="w-full text-[10px] sm:text-[11px]">
                        <thead className="bg-muted/30">
                          <tr>
                            <th className="text-left px-2 sm:px-3 py-1.5 font-semibold text-muted-foreground">File</th>
                            <th className="text-right px-2 sm:px-3 py-1.5 font-semibold text-muted-foreground">Pages</th>
                            <th className="text-right px-2 sm:px-3 py-1.5 font-semibold text-muted-foreground">Size</th>
                          </tr>
                        </thead>
                        <tbody>
                          {splitResults.map((r) => (
                            <tr key={r.name} className="border-t border-border/30">
                              <td className="px-2 sm:px-3 py-1.5 text-foreground truncate max-w-[60%]" title={r.name}>{r.name}</td>
                              <td className="px-2 sm:px-3 py-1.5 text-right tabular-nums text-muted-foreground">{r.pageCount}</td>
                              <td className="px-2 sm:px-3 py-1.5 text-right tabular-nums text-muted-foreground">{formatBytes(r.size)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 sm:items-center">
                      <Button
                        type="button"
                        onClick={handleDownload}
                        className="rounded-full px-6 py-2.5 h-auto bg-primary text-white shadow-[3px_3px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)] hover:bg-primary/90 hover:shadow-[4px_4px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)]"
                      >
                        <Download className="h-4 w-4" /> Download ZIP ({splitResults.length} file{splitResults.length === 1 ? '' : 's'})
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleReset}
                        className="rounded-full px-6 py-2.5 h-auto"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" /> Start over
                      </Button>
                      <a
                        href="/"
                        className="text-[11px] sm:text-xs font-semibold text-muted-foreground hover:text-foreground ml-0 sm:ml-auto"
                      >
                        Back to home
                      </a>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL (ilovepdf.com style) ── */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  <PdfToolNavRail activeHref="/pdf-splitter/" />
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                    {/* Persistent file input — always in DOM so "Add more" works post-upload */}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/pdf,.pdf"
                      multiple
                      onChange={handleFileInput}
                      className="hidden"
                      aria-hidden="true"
                      tabIndex={-1}
                    />
                    <style>{`
                      .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                      .compressor-workspace { overflow: hidden !important; }
                      .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                      .compressor-workspace aside { overflow-y: auto !important; }
                      html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                      .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                      .compressor-workspace > div > div:first-child, .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                      .compressor-workspace ::-webkit-scrollbar { display: none !important; }
                      .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                      /* ── Mobile settings drawer chrome (<lg turns the aside into a drawer;
                          at lg+ the same column is a static sidebar) ── */
                      @media (max-width: 1023px) {
                        .pdf-mobile-drawer aside {
                          position: fixed !important;
                          top: 57px !important;
                          right: 0 !important;
                          left: auto !important;
                          bottom: auto !important;
                          width: min(85vw, 360px) !important;
                          height: calc(100dvh - 57px) !important;
                          max-height: calc(100dvh - 57px) !important;
                          border-top: 0 !important;
                          border-left: 1px solid rgba(0, 0, 0, 0.12) !important;
                          z-index: 190 !important;
                          transform: translateX(105%) !important;
                          transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                          will-change: transform !important;
                          box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                        }
                        .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                        .pdf-mobile-drawer.drawer-open .pdf-drawer-back { visibility: hidden !important; }
                        .pdf-mobile-drawer aside > div:first-child { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                        .pdf-drawer-backdrop { animation: pdfBackdropIn 0.15s ease both; will-change: opacity; }
                      }
                      @keyframes pdfBackdropIn { from { opacity: 0; } to { opacity: 1; } }
                    `}</style>
                    <PdfToolWorkspace
                      title="Split PDF"
                      icon={<Scissors className="h-5 w-5" />}
                      className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                      actionLabel="Split PDF"
                      onAction={handleSplit}
                      isProcessing={isProcessing}
                      progress={isProcessing ? progress : null}
                      actionDisabled={pageCount === 0
                        || (mode === 'ranges' && customRanges.length === 0)
                        || smartScannedEmpty}
                      actionHint={pageCount > 0
                        ? mode === 'ranges'
                          ? `${pageCount} page${pageCount === 1 ? '' : 's'} · ${formatBytes(originalSize)} · Add page ranges below — every range becomes one PDF file · Split outputs a ZIP.`
                          : mode === 'select'
                            ? `${pageCount} page${pageCount === 1 ? '' : 's'} · ${formatBytes(originalSize)} · Tap a page box to select it for splitting · Split outputs a ZIP.`
                            : mode === 'smart'
                              ? smartScanning
                                ? `${pageCount} page${pageCount === 1 ? '' : 's'} · Scanning for split points… ${smartPct}%`
                                : smartScannedEmpty
                                  ? `${pageCount} page${pageCount === 1 ? '' : 's'} · Smart found no split points — pick Custom or Fixed below.`
                                  : `${pageCount} page${pageCount === 1 ? '' : 's'} · ${formatBytes(originalSize)} · Smart found your split points — tap Split PDF.`
                              : `${pageCount} page${pageCount === 1 ? '' : 's'} · ${formatBytes(originalSize)} · Split outputs a ZIP.`
                        : 'Reading PDF…'}
                      headerBadge={
                        <button
                          type="button"
                          onClick={handleReset}
                          className="pdf-drawer-back group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                        >
                          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                          Back
                        </button>
                      }
                  leftPane={
                    <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                      {files.length === 1 ? (
                        /* ── SINGLE FILE: page-picker grid — SAME-TO-SAME code with PDF Rotator ──
                           Rotator's exact left-pane markup: the same small clean flat boxes
                           (square thumb area, hard offset shadow, flat corners, rotate button
                           top-right, badge top-left). One addition only: tapping a box selects
                           that page for splitting (primary border + check badge), and the
                           selection stays in sync with "Select pages" in settings. */
                        <>
                          {/* Preview stays CLEAN — page boxes only. All selection tools
                              (Select all / Clear / Invert / Select range) live in one
                              place: the "Select pages" section in Settings. */}
                          {pageCount > MAX_THUMBS && (
                            <span className="block mb-2 text-[10px] sm:text-xs text-muted-foreground text-center shrink-0">
                              Showing first {MAX_THUMBS} of {pageCount} pages — tap "Load more pages" below for the next batch, or use Select all / Select range in Settings to grab pages instantly
                            </span>
                          )}
                          {thumbs.length === 0 ? (
                            <div className="flex items-center justify-center py-6 text-muted-foreground">
                              {isGeneratingThumbs ? (
                                <div className="flex items-center gap-2 text-xs">
                                  <Loader2 className="h-4 w-4 animate-spin" /> Generating thumbnails...
                                </div>
                              ) : (
                                <span className="text-xs">No thumbnails.</span>
                              )}
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 flex-1 content-start">
                              {thumbs.map((t) => {
                                const selected = selectedPages.has(t.pageNum - 1);
                                const applied = (((rotations[t.pageNum - 1] ?? 0) % 360) + 360) % 360;
                                // Range (Custom) + Fixed (every-N) + Size modes: applied ranges/chunks
                                // light their pages up here with a badge naming the group(s) that
                                // cover the page ("1", "2·3") — the user sees exactly what every
                                // range or chunk grabbed, live as the numbers change.
                                const rangeHits = mode === 'ranges' || mode === 'every' || mode === 'size' ? rangeBadgeMap.get(t.pageNum - 1) : undefined;
                                // Live typing preview: pages in the currently typed (not yet
                                // applied) From–To range light up with a dashed border.
                                const pendingLit = mode === 'ranges' && pendingRangeSet.has(t.pageNum - 1);
                                const lit = selected || (rangeHits !== undefined && rangeHits.length > 0) || pendingLit;
                                const interactive = mode !== 'ranges' && mode !== 'every' && mode !== 'size';
                                return (
                                  <div
                                    key={t.pageNum}
                                    role={interactive ? 'button' : undefined}
                                    tabIndex={interactive ? 0 : undefined}
                                    onClick={interactive ? (e) => handleThumbClick(e, t.pageNum) : undefined}
                                    onKeyDown={interactive ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); togglePage(t.pageNum); } } : undefined}
                                    aria-pressed={interactive ? selected : undefined}
                                    aria-label={interactive
                                      ? `Page ${t.pageNum}${selected ? ' (selected to split out)' : ''}. Click to ${selected ? 'remove this page from' : 'add this page to'} the split selection.`
                                      : `Page ${t.pageNum}${rangeHits && rangeHits.length > 0 ? ` — part of applied range ${rangeHits.join(', ')}` : ''}`}
                                    className={`rounded-none bg-card dark:bg-slate-900 shadow-[3px_3px_0_0_rgba(25,28,35,0.25)] dark:shadow-md overflow-hidden border flex flex-col outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors ${interactive ? 'cursor-pointer' : 'cursor-default'} ${lit ? 'border-primary bg-primary/5 dark:bg-primary/10' : interactive ? 'border-border dark:border-slate-700 hover:border-primary/50' : 'border-border dark:border-slate-700'} ${pendingLit && !(rangeHits && rangeHits.length > 0) ? 'border-dashed' : ''}`}
                                  >
                                    <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                      {/* Thumbnail is a JPEG rendered once at upload (same as Rotate PDF):
                                          selection/rotation are pure CSS + state, so taps are instant. */}
                                      <img
                                        src={t.url}
                                        alt={`Page ${t.pageNum}`}
                                        className="max-w-full max-h-full object-contain pointer-events-none bg-white border border-slate-200 dark:border-slate-600 shadow-sm"
                                        draggable={false}
                                        style={{ transform: `rotate(${applied}deg)`, transition: 'transform 0.3s ease' }}
                                      />
                                      {/* Top-right: per-page rotate button — same-to-same with Rotate PDF
                                          (same position, same size, always visible). Rotation bakes into
                                          that page's split part when "Split PDF" saves. */}
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); setRotations((prev) => ({ ...prev, [t.pageNum - 1]: ((prev[t.pageNum - 1] ?? 0) + 90) % 360 })); }}
                                        className="absolute top-1 right-1 z-10 inline-flex items-center justify-center h-6 w-6 rounded-full bg-card/90 dark:bg-slate-800/90 text-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 transition-colors hover:bg-white hover:text-primary active:scale-90"
                                        aria-label={`Rotate page ${t.pageNum} 90 degrees clockwise`}
                                        title="Rotate 90° clockwise"
                                      >
                                        <RotateCw className="h-3 w-3" />
                                      </button>
                                      {/* Top-left badge — same badge style/position as Rotate PDF.
                                          Selected: a check on primary. Otherwise rotated: the queued
                                          degrees, exactly like the Rotator's badge. Clean otherwise. */}
                                      {selected ? (
                                        <span className="absolute top-1 left-1 z-10 inline-flex items-center justify-center h-5 w-5 rounded-full bg-primary text-primary-foreground shadow-sm">
                                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                        </span>
                                      ) : rangeHits && rangeHits.length > 0 ? (
                                        <span
                                          className="absolute top-1 left-1 z-10 inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums shadow-sm"
                                          title={`Part of applied range ${rangeHits.join(', ')}`}
                                        >
                                          {rangeHits.join('·')}
                                        </span>
                                      ) : applied !== 0 ? (
                                        <span className="absolute top-1 left-1 z-10 inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums shadow-sm">
                                          {applied}°
                                        </span>
                                      ) : null}
                                    </div>
                                    <div className="px-2 pt-1 pb-1.5 text-center">
                                      <p className={`text-[11px] font-medium ${lit ? 'text-primary font-bold' : 'text-slate-700 dark:text-slate-200'}`}>Page {t.pageNum}</p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                          {/* ── Load more pages on demand (huge PDFs render in batches of 30) ── */}
                          {thumbs.length > 0 && thumbs.length < pageCount && (
                            <div className="mt-3 flex justify-center shrink-0">
                              <button
                                type="button"
                                onClick={loadMoreThumbs}
                                disabled={isGeneratingThumbs}
                                className="inline-flex h-9 items-center gap-2 px-4 text-[11px] font-bold uppercase tracking-wide border border-border bg-card text-foreground shadow-[3px_3px_0_0_rgba(25,28,35,0.25)] hover:border-primary/60 hover:bg-primary/10 hover:text-primary active:scale-95 transition-colors disabled:opacity-50 disabled:pointer-events-none"
                              >
                                {isGeneratingThumbs ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Rendering pages…
                                  </>
                                ) : (
                                  <>Load more pages ({thumbs.length} of {pageCount} shown)</>
                                )}
                              </button>
                            </div>
                          )}
                        </>
                      ) : (
                      <div className="flex flex-col min-h-0">
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                          {files.map((f, idx) => (
                            <div key={idx} className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-md overflow-hidden border border-indigo-100 dark:border-slate-700 flex flex-col">
                              <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                <canvas
                                  data-file-idx={idx}
                                  className="bg-white rounded-none shadow-sm border border-slate-200 dark:border-slate-600"
                                  style={{ maxWidth: '100%', maxHeight: '100%', transform: `rotate(${(rotations[idx] ?? 0)}deg)`, transition: 'transform 0.3s ease' }}
                                />
                                <span className="absolute top-1 left-1 inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
                                  {idx + 1}
                                </span>
                                <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover/card:opacity-100 transition-opacity">
                                  <button
                                    type="button"
                                    onClick={() => setRotations((prev) => ({ ...prev, [idx]: ((prev[idx] ?? 0) + 90) % 360 }))}
                                    className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 hover:bg-white hover:text-primary"
                                    aria-label={`Rotate ${f.name}`}
                                  >
                                    <RotateCw className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setFiles(prev => prev.filter((_, i) => i !== idx))}
                                    className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 hover:bg-white hover:text-red-500"
                                    aria-label={`Remove ${f.name}`}
                                  >
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                  </button>
                                </div>
                              </div>
                              <div className="px-2 py-1">
                                <p className="text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate" title={f.name}>{f.name}</p>
                                <p className="text-[10px] text-slate-400 dark:text-slate-500">{formatBytes(f.size)}</p>
                              </div>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="group/card relative rounded-none border-2 border-dashed border-white/30 bg-white/5 hover:bg-white/10 hover:border-white/50 transition-colors text-white/70 hover:text-white flex flex-col"
                          >
                            <div className="relative flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                              <div className="flex flex-col items-center gap-1">
                                <UploadCloud className="h-5 w-5" />
                                <span className="text-[10px] font-semibold">Add more</span>
                              </div>
                            </div>
                            <div className="px-2 py-1">
                              <p className="text-[11px] font-medium text-transparent select-none">.</p>
                              <p className="text-[10px] text-transparent select-none">.</p>
                            </div>
                          </button>
                        </div>
                      </div>
                      )}
                    </div>
                  }
                  rightPane={
                    <div className="space-y-4">
                      {/* ── Universal settings content (iLovePDF-style Range / Pages / Size).
                          Single source of truth for BOTH the mobile drawer (<lg) and the desktop
                          sidebar (lg+) — the same verified UI on every breakpoint.
                          All ids carry a -m suffix (historical, still unique). ── */}
                      <div className="space-y-4">
                        {/* Mode tabs — clean iLovePDF semantics: Every-N lives under Range → Fixed,
                            so the Pages tab always opens the extract options. */}
                        <div className="grid grid-cols-3 gap-2">
                          <PdfModeTab
                            active={mode === 'ranges' || mode === 'every' || mode === 'smart'}
                            onClick={() => {
                              // Switching the split source always starts that mode in its
                              // natural state — no stale selection lights up boxes that
                              // Range mode doesn't even use.
                              setMode('ranges');
                              setSelectedPages(new Set<number>());
                              lastClickedPageRef.current = null;
                            }}
                            icon={<Columns2 className="h-full w-full" />}
                            label="Range"
                          />
                          <PdfModeTab
                            active={mode === 'individual' || mode === 'select'}
                            onClick={() => {
                              // Entering the Pages tab lands on "Extract all pages" in its
                              // natural state — every page box lit, never a stale selection.
                              setMode('individual');
                              setSelectedPages(new Set(Array.from({ length: pageCount }, (_, i) => i)));
                              lastClickedPageRef.current = null;
                            }}
                            icon={<GitBranch className="h-full w-full" />}
                            label="Pages"
                          />
                          <PdfModeTab
                            active={mode === 'size'}
                            onClick={() => {
                              setMode('size');
                              setSelectedPages(new Set<number>());
                              lastClickedPageRef.current = null;
                            }}
                            icon={<HardDrive className="h-full w-full" />}
                            label="Size"
                          />
                        </div>

                        {mode === 'ranges' || mode === 'every' || mode === 'smart' ? (
                          <>
                            <PdfPillSelect<'custom' | 'fixed' | 'smart'>
                              value={mode === 'every' ? 'fixed' : mode === 'smart' ? 'smart' : 'custom'}
                              onChange={(v) => setMode(v === 'fixed' ? 'every' : v === 'smart' ? 'smart' : 'ranges')}
                              options={[
                                { value: 'custom', label: 'Custom', icon: <Columns2 className="h-3 w-3" /> },
                                { value: 'fixed', label: 'Fixed', icon: <Layers className="h-3 w-3" /> },
                                { value: 'smart', label: 'Smart', icon: <Zap className="h-3 w-3" /> },
                              ]}
                            />

                            {mode === 'ranges' && (
                              <div className="space-y-3">
                                <div>
                                  <Label htmlFor="split-range-from-m" className="text-[10px] font-semibold">Add a page range</Label>
                                  <div className="mt-1 flex items-center gap-1.5">
                                    <Input
                                      id="split-range-from-m"
                                      type="number"
                                      min={1}
                                      max={pageCount || 1}
                                      value={customFrom}
                                      onChange={(e) => setCustomFrom(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyCustomRange(); } }}
                                      className="h-9 w-16 px-1 text-center text-xs tabular-nums"
                                      aria-label="Range from page"
                                    />
                                    <span className="text-[11px] text-muted-foreground shrink-0">–</span>
                                    <Input
                                      type="number"
                                      min={1}
                                      max={pageCount || 1}
                                      value={customTo}
                                      onChange={(e) => setCustomTo(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyCustomRange(); } }}
                                      className="h-9 w-16 px-1 text-center text-xs tabular-nums"
                                      aria-label="Range to page"
                                    />
                                    <Button
                                      type="button"
                                      size="sm"
                                      className="h-9 flex-1 min-w-16 shrink-0 text-[11px] font-bold"
                                      onClick={applyCustomRange}
                                    >
                                      {editingRangeIdx !== null ? 'Update' : 'Apply'}
                                    </Button>
                                  </div>
                                  <p className="mt-1 text-[10px] text-muted-foreground leading-relaxed">
                                    Type the pages, tap Apply. Every range becomes its own PDF file — add as many as you need. Applied pages light up in the preview.
                                  </p>
                                  <p className="mt-0.5 text-[10px] font-semibold text-primary tabular-nums" aria-live="polite">
                                    Live: {pendingRangeLabel} — tap Apply to add this range.
                                  </p>
                                </div>
                                {customRanges.length === 0 ? (
                                  <p className="text-[11px] text-muted-foreground">No ranges yet — add your first range above.</p>
                                ) : (
                                  <div>
                                    <div className="flex items-center justify-between mb-1">
                                      <span className="text-[10px] font-semibold text-muted-foreground">
                                        {editingRangeIdx !== null
                                          ? `Editing range ${editingRangeIdx + 1} — change the numbers, tap Update`
                                          : `${customRanges.length} range${customRanges.length === 1 ? '' : 's'} · ${customRanges.length} PDF file${customRanges.length === 1 ? '' : 's'} · tap a range to edit it`}
                                      </span>
                                      {editingRangeIdx !== null ? (
                                        <button
                                          type="button"
                                          onClick={() => setEditingRangeIdx(null)}
                                          className="text-[10px] font-semibold text-primary hover:underline underline-offset-2"
                                        >
                                          Cancel
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={clearCustomRanges}
                                          className="text-[10px] font-semibold text-muted-foreground hover:text-red-600 transition-colors"
                                        >
                                          Clear all
                                        </button>
                                      )}
                                    </div>
                                    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1.5 rounded-lg border border-border/40 bg-muted/20">
                                      {customRanges.map((r, i) => {
                                        const editing = i === editingRangeIdx;
                                        return (
                                          <span
                                            key={`${r.from}-${r.to}-${i}`}
                                            className={`inline-flex items-center gap-0.5 h-7 pl-2 pr-0.5 border text-[11px] font-bold tabular-nums transition-colors ${editing ? 'bg-primary border-primary text-primary-foreground' : 'bg-primary/10 border-primary/40 text-primary'}`}
                                          >
                                            <button
                                              type="button"
                                              onClick={() => startEditRange(i)}
                                              aria-label={`Edit range ${r.from} to ${r.to}`}
                                              title={editing ? 'Editing — change the numbers above, then tap Update' : 'Tap to edit this range'}
                                              className="inline-flex items-center h-5 px-0.5 hover:underline underline-offset-2"
                                            >
                                              {r.from === r.to ? `${r.from}` : `${r.from}–${r.to}`}
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => removeCustomRange(i)}
                                              aria-label={`Remove range ${r.from} to ${r.to}`}
                                              className={`inline-flex items-center justify-center h-5 w-5 transition-colors ${editing ? 'hover:bg-primary-foreground/25' : 'hover:bg-primary/20'}`}
                                            >
                                              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                            </button>
                                          </span>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                                {previewSplits.length > 0 && (
                                  <div className="p-2.5 rounded-lg bg-muted/30 border border-border/40">
                                    <div className="text-[10px] font-semibold text-muted-foreground mb-1">
                                      Preview — {previewSplits.length} split{previewSplits.length === 1 ? '' : 's'} will be created:
                                    </div>
                                    <p className="text-[11px] text-foreground font-mono break-words tabular-nums leading-snug max-h-24 overflow-y-auto">
                                      {buildPreviewLabel(previewSplits)}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}

                            {mode === 'every' && (
                              <div className="space-y-3">
                                <div>
                                  <Label htmlFor="split-every-n-m" className="text-[10px] font-semibold">Pages per split (N)</Label>
                                  <div className="mt-1 flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setEveryN((n) => Math.max(1, n - 1))}
                                      aria-label="Decrease pages per split"
                                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-border bg-background text-foreground text-sm font-bold hover:border-primary/60 hover:text-primary active:scale-95 transition-colors"
                                    >
                                      −
                                    </button>
                                    <Input
                                      id="split-every-n-m"
                                      type="number"
                                      min={1}
                                      max={pageCount > 0 ? pageCount : 1000}
                                      value={everyN}
                                      onChange={(e) => setEveryN(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                                      className="h-9 w-16 px-1 text-center text-xs tabular-nums"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => setEveryN((n) => Math.min(pageCount > 0 ? pageCount : 9999, n + 1))}
                                      aria-label="Increase pages per split"
                                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-border bg-background text-foreground text-sm font-bold hover:border-primary/60 hover:text-primary active:scale-95 transition-colors"
                                    >
                                      +
                                    </button>
                                  </div>
                                  <p className="mt-1 text-[10px] text-muted-foreground leading-relaxed">
                                    A new split starts every N pages. Type a number or tap − / + — the preview below and the page boxes update instantly. For a {pageCount}-page PDF with N={everyN} you get {Math.max(1, Math.ceil(pageCount / everyN))} splits.
                                  </p>
                                </div>
                                {previewSplits.length > 0 && (
                                  <div className="p-2.5 rounded-lg bg-muted/30 border border-border/40">
                                    <div className="text-[10px] font-semibold text-muted-foreground mb-1">
                                      Live preview — {previewSplits.length} split{previewSplits.length === 1 ? '' : 's'} will be created:
                                    </div>
                                    <p className="text-[11px] text-foreground font-mono break-words tabular-nums leading-snug max-h-24 overflow-y-auto">
                                      {buildPreviewLabel(previewSplits)}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}

                            {mode === 'smart' && (
                              <div className="space-y-3">
                                {/* WHY smart — one glance explains when to use it */}
                                <div className="p-2.5 rounded-lg bg-muted/30 border border-border/40">
                                  <p className="text-[11px] font-semibold text-foreground">Smart — auto-detect split points</p>
                                  <p className="text-[10px] text-muted-foreground leading-relaxed mt-1">
                                    <span className="font-semibold text-foreground">Why Smart:</span> one tap instead of typing ranges. It reads the text of every page and starts a new file wherever a new document or section begins — no numbers to figure out yourself.
                                  </p>
                                  <p className="text-[10px] text-muted-foreground leading-relaxed mt-1">
                                    <span className="font-semibold text-foreground">How to use:</span> Smart scans as soon as you open this tab → check the preview it finds below → tap Split PDF. Nothing is uploaded; the scan runs in your browser.
                                  </p>
                                </div>
                                {smartScanning ? (
                                  <p className="text-[10px] text-muted-foreground leading-relaxed animate-pulse">
                                    Scanning page text for split points… {smartPct}%
                                  </p>
                                ) : smartAnalysis && smartAnalysis.key === sizeMeasureKeyFor(originalFile, pageCount) && smartAnalysis.groups.length > 1 ? (
                                  <div className="p-2.5 rounded-lg bg-muted/30 border border-border/40">
                                    <div className="text-[10px] font-semibold text-muted-foreground mb-1">
                                      Found {smartAnalysis.groups.length} document{smartAnalysis.groups.length === 1 ? '' : 's'} — {smartAnalysis.signal === 'headings' ? 'section / chapter headings' : smartAnalysis.signal === 'repeat' ? 'repeating first-line headers (batch documents)' : smartAnalysis.signal === 'blank' ? 'blank separator pages' : 'your document structure'}:
                                    </div>
                                    <p className="text-[11px] text-foreground font-mono break-words tabular-nums leading-snug max-h-24 overflow-y-auto">
                                      {buildPreviewLabel(smartAnalysis.groups)}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => void runSmartDetect(true)}
                                      className="mt-1.5 text-[10px] font-semibold text-primary hover:underline underline-offset-2"
                                    >
                                      Scan again
                                    </button>
                                  </div>
                                ) : smartAnalysis && smartAnalysis.key === sizeMeasureKeyFor(originalFile, pageCount) && smartAnalysis.scanned ? (
                                  <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                                    <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                                      Smart could not find repeating headers, section titles, or blank separator pages in this PDF. Split didn&apos;t run — use <span className="font-semibold">Custom</span> ranges or <span className="font-semibold">Fixed</span> (every N pages) instead.
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => void runSmartDetect(true)}
                                      className="mt-1.5 text-[10px] font-semibold text-primary hover:underline underline-offset-2"
                                    >
                                      Scan again
                                    </button>
                                  </div>
                                ) : (
                                  <Button
                                    type="button"
                                    size="sm"
                                    className="h-9 w-full text-[11px] font-bold"
                                    onClick={() => void runSmartDetect()}
                                  >
                                    <Zap className="h-3.5 w-3.5" /> Detect split points
                                  </Button>
                                )}
                              </div>
                            )}
                          </>
                        ) : null}

                        {mode === 'individual' || mode === 'select' ? (
                          <>
                            <PdfPillSelect<'all' | 'select'>
                              value={mode === 'select' ? 'select' : 'all'}
                              onChange={(v) => {
                                // The two Pages options are DIFFERENT modes — switching
                                // between them always starts fresh, never carries the
                                // previous mode's state over:
                                //   Extract all pages → every page box lit (what you see is what you get)
                                //   Select pages      → nothing selected yet, build from zero
                                if (v === 'select') {
                                  setMode('select');
                                  setSelectedPages(new Set<number>());
                                } else {
                                  setMode('individual');
                                  setSelectedPages(new Set(Array.from({ length: pageCount }, (_, i) => i)));
                                }
                                lastClickedPageRef.current = null;
                              }}
                              options={[
                                { value: 'all', label: 'Extract all pages', icon: <FileText className="h-3 w-3" /> },
                                { value: 'select', label: 'Select pages', icon: <MousePointerClick className="h-3 w-3" /> },
                              ]}
                            />

                            {mode === 'individual' ? (
                              <p className="text-[11px] text-muted-foreground leading-relaxed">
                                All {pageCount} page{pageCount === 1 ? '' : 's'} will be converted into {pageCount} separate PDF file{pageCount === 1 ? '' : 's'}.
                              </p>
                            ) : (
                              <div className="space-y-2.5">
                                <p className="text-[11px] text-foreground leading-relaxed">
                                  {sortedSelectedPages.length === 0
                                    ? 'No pages selected yet — tap page boxes on the left, or use the quick tools below.'
                                    : `${sortedSelectedPages.length} page${sortedSelectedPages.length === 1 ? '' : 's'} selected · ${selectFilesCount} PDF file${selectFilesCount === 1 ? '' : 's'} will be created.`}
                                </p>
                                {/* Quick range select — hundreds of pages in one tap.
                                    Same-to-same with the Custom range row: type pages, Apply. */}
                                <div>
                                  <Label htmlFor="select-range-from-m" className="text-[10px] font-semibold">Select a page range</Label>
                                  <div className="mt-1 flex items-center gap-1.5">
                                    <Input
                                      id="select-range-from-m"
                                      type="number"
                                      min={1}
                                      max={pageCount || 1}
                                      value={rangeFrom}
                                      onChange={(e) => setRangeFrom(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); selectRange(); } }}
                                      className="h-9 w-16 px-1 text-center text-xs tabular-nums"
                                      aria-label="Select range from page"
                                    />
                                    <span className="text-[11px] text-muted-foreground shrink-0">–</span>
                                    <Input
                                      type="number"
                                      min={1}
                                      max={pageCount || 1}
                                      value={rangeTo}
                                      onChange={(e) => setRangeTo(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); selectRange(); } }}
                                      className="h-9 w-16 px-1 text-center text-xs tabular-nums"
                                      aria-label="Select range to page"
                                    />
                                    <Button
                                      type="button"
                                      size="sm"
                                      className="h-9 flex-1 min-w-16 shrink-0 text-[11px] font-bold"
                                      onClick={selectRange}
                                    >
                                      Apply
                                    </Button>
                                  </div>
                                  <p className="mt-1 text-[10px] text-muted-foreground leading-relaxed">
                                    Type the pages, tap Apply — it replaces the current selection with exactly this range.
                                  </p>
                                </div>
                                {/* Full number grid — every page of the PDF, however big it is.
                                    content-visibility keeps 1000+ buttons cheap to paint. */}
                                <div
                                  className="grid grid-cols-6 gap-1.5 max-h-56 overflow-y-auto p-1.5 rounded-lg border border-border/40 bg-muted/20"
                                  style={{ contentVisibility: 'auto' }}
                                >
                                  {Array.from({ length: pageCount }, (_, i) => {
                                    const selected = selectedPages.has(i);
                                    return (
                                      <button
                                        key={i}
                                        type="button"
                                        aria-pressed={selected}
                                        aria-label={`Page ${i + 1}`}
                                        onClick={() => setSelectedPages((prev) => {
                                          const next = new Set(prev);
                                          if (next.has(i)) next.delete(i); else next.add(i);
                                          return next;
                                        })}
                                        className={`h-9 rounded-md text-[11px] font-bold tabular-nums border transition-colors ${selected ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border/60 hover:border-primary/50'}`}
                                      >
                                        {i + 1}
                                      </button>
                                    );
                                  })}
                                </div>
                                <div className="flex items-center gap-2">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-8 text-[11px]"
                                    onClick={selectAllPages}
                                  >
                                    Select all
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-8 text-[11px]"
                                    onClick={clearSelection}
                                  >
                                    Clear
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-8 text-[11px]"
                                    onClick={invertSelection}
                                  >
                                    Invert
                                  </Button>
                                </div>
                                <div className="flex items-start gap-2">
                                  <Checkbox
                                    id="split-merge-extracted-m"
                                    checked={mergeExtracted}
                                    onCheckedChange={(v) => setMergeExtracted(v === true)}
                                    className="mt-0.5"
                                  />
                                  <Label htmlFor="split-merge-extracted-m" className="text-[11px] font-normal leading-snug">
                                    Merge extracted pages into one PDF file
                                  </Label>
                                </div>
                              </div>
                            )}
                          </>
                        ) : null}

                        {mode === 'size' && (
                          <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-2">
                              <div className="p-2.5 rounded-lg bg-muted/30 border border-border/40">
                                <div className="text-[10px] text-muted-foreground">Original file size</div>
                                <div className="text-xs font-bold text-foreground tabular-nums">{formatBytes(originalSize)}</div>
                              </div>
                              <div className="p-2.5 rounded-lg bg-muted/30 border border-border/40">
                                <div className="text-[10px] text-muted-foreground">Total pages</div>
                                <div className="text-xs font-bold text-foreground tabular-nums">{pageCount}</div>
                              </div>
                            </div>
                            <div className="flex items-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => stepSizeLimit(-1)}
                                aria-label="Decrease size limit"
                                className="inline-flex h-10 w-9 shrink-0 items-center justify-center border border-border bg-background text-foreground text-base font-bold hover:border-primary/60 hover:text-primary active:scale-95 transition-colors"
                              >
                                −
                              </button>
                              <div className="flex-1 min-w-0">
                                <Label htmlFor="split-size-m" className="text-[10px] font-semibold">Maximum size per file</Label>
                                <Input
                                  id="split-size-m"
                                  type="text"
                                  inputMode="decimal"
                                  autoComplete="off"
                                  value={sizeInputStr}
                                  onChange={(e) => handleSizeInputChange(e.target.value)}
                                  onBlur={handleSizeInputBlur}
                                  onFocus={(e) => e.currentTarget.select()}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLInputElement).blur(); }
                                    else if (e.key === 'ArrowUp') { e.preventDefault(); stepSizeLimit(1); }
                                    else if (e.key === 'ArrowDown') { e.preventDefault(); stepSizeLimit(-1); }
                                  }}
                                  className="mt-1 text-sm h-10 tabular-nums"
                                  aria-label={`Maximum size per file in ${sizeUnit === 'KB' ? 'kilobytes' : 'megabytes'}`}
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => stepSizeLimit(1)}
                                aria-label="Increase size limit"
                                className="inline-flex h-10 w-9 shrink-0 items-center justify-center border border-border bg-background text-foreground text-base font-bold hover:border-primary/60 hover:text-primary active:scale-95 transition-colors"
                              >
                                +
                              </button>
                              <div className="flex h-10 rounded-md border border-border/60 overflow-hidden shrink-0" role="group" aria-label="Size unit">
                                {(['KB', 'MB'] as const).map((u) => (
                                  <button
                                    key={u}
                                    type="button"
                                    aria-pressed={sizeUnit === u}
                                    onClick={() => handleSizeUnitChange(u)}
                                    className={`px-3 text-[11px] font-bold transition-colors ${sizeUnit === u ? 'bg-primary text-primary-foreground' : 'bg-background text-muted-foreground hover:text-foreground'}`}
                                  >
                                    {u}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <p className="text-[10px] text-muted-foreground leading-relaxed">
                              Type a number (tap inside to replace it), use − / + to step it up or down, or tap KB / MB to switch units. The preview below updates live.
                            </p>
                            <p className="text-[11px] text-foreground leading-relaxed">
                              This PDF will be split into files no larger than{' '}
                              <span className="font-bold tabular-nums">
                                {sizeUnit === 'KB' ? sizeKB : kbAsMbString(sizeKB)} {sizeUnit}
                              </span>{' '}
                              each.
                            </p>
                            {sizeUnderLimit && (
                              <p className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                                This PDF is already smaller than your {sizeUnit === 'KB' ? `${sizeKB} KB` : `${kbAsMbString(sizeKB)} MB`} limit — it stays as one file. Type a smaller number to split it.
                              </p>
                            )}
                            {measuringSizes ? (
                              <p className="text-[10px] text-muted-foreground leading-relaxed animate-pulse">
                                Measuring exact page sizes… {measurePct}%
                              </p>
                            ) : sizePreviewGroups.length > 0 ? (
                              <div className="p-2.5 rounded-lg bg-muted/30 border border-border/40">
                                <div className="text-[10px] font-semibold text-muted-foreground mb-1">
                                  Live preview — {sizePreviewGroups.length} file{sizePreviewGroups.length === 1 ? '' : 's'} will be created:
                                </div>
                                <p className="text-[11px] text-foreground font-mono break-words tabular-nums leading-snug max-h-24 overflow-y-auto">
                                  {buildPreviewLabel(sizePreviewGroups)}
                                </p>
                              </div>
                            ) : (
                              <p className="text-[10px] text-muted-foreground leading-relaxed">
                                Rough estimate: ~{sizeChunksEstimate} file{sizeChunksEstimate === 1 ? '' : 's'} — the exact live preview appears after page sizes are measured.
                              </p>
                            )}
                            <p className="text-[10px] text-muted-foreground leading-relaxed">
                              Single pages larger than the limit become their own file — a file can never be smaller than its own page.
                            </p>
                          </div>
                        )}
                      </div>

                    </div>
                  }
                />
                  </div>
                </div>
              )}

              {/* ── Mobile drawer chrome (backdrop / close button / Settings pill) — lg:hidden;
                  desktop sidebar is always visible and needs none of these. ──
                  GATED: only rendered while the split-view workspace exists (file uploaded, no result yet). */}
              {originalFile && !hasResult && (
                <>
                  <div
                    ref={backdropRef}
                    className="pdf-drawer-backdrop lg:hidden fixed inset-0 top-[57px] z-[180] bg-black/45"
                    style={{ display: settingsOpen ? 'block' : 'none' }}
                    onClick={closeSettingsNow}
                    aria-hidden="true"
                  />
                  <button
                    ref={closeBtnRef}
                    type="button"
                    onClick={closeSettingsNow}
                    className="lg:hidden fixed top-[68px] right-3 z-[200] inline-flex h-9 w-9 items-center justify-center rounded-full bg-card/95 dark:bg-slate-800/95 text-foreground dark:text-slate-200 shadow-lg border border-border dark:border-slate-700"
                    style={{ display: settingsOpen ? 'inline-flex' : 'none' }}
                    aria-label="Close settings panel"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                  </button>
                  <button
                    type="button"
                    onClick={openSettingsNow}
                    aria-expanded={settingsOpen}
                    aria-label="Open settings panel"
                    className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-[3px_3px_0_0_rgba(25,28,35,0.5)] active:scale-95 transition-transform"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
                    Settings
                  </button>
                </>
              )}

              {error && !hasResult && (
                <div className="mt-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}
            </div>
          </div>
        </section>


        {!originalFile && (<>
          {/* Demo image — clean text-free illustration with SEO microdata */}
          <ToolDemoImage
          src="/images/pdf-tools/pdf-splitter.webp"
          alt="Free online PDF splitter illustration showing one document splitting into separate pages"
          ariaLabel="pdf-splitter illustration"
          eager={false}
          />
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Free PDF Splitter
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Four split modes, live preview, ZIP download. No signup, no watermark, no limits. 100% browser-based.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-3 sm:p-5">
                      <div className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br ${card.color} text-white shadow-sm mb-2 sm:mb-3`}>
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{card.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{card.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: HOW IT WORKS
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="how-it-works" className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Split a PDF in 3 Steps
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {HOW_IT_WORKS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <Card key={i} className="border-border/40">
                    <CardContent className="p-4 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{step.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{step.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Split PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From email attachments to form pages — split PDFs the easy way.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {USE_CASES.map((uc) => {
                const Icon = uc.icon;
                return (
                  <Card key={uc.name} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 shrink-0">
                          <Icon className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xs sm:text-sm font-bold text-foreground">{uc.name}</h3>
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">{uc.desc}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7.5: COMPLETE A-TO-Z GUIDE
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to splitting PDF files">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Splitter: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about splitting a PDF into smaller files — page ranges, one-page splits, every-N chunks, and ZIP download.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Splitter?</h3>
                <p>
                  A <strong>PDF splitter</strong> is a tool that takes one PDF file and produces many smaller PDFs. Instead of opening the PDF in an editor, selecting a page range, exporting, repeating for every section, you drop the file onto the tool, add the page ranges, click one button, and get back a single ZIP archive that contains one PDF per split.
                </p>
                <p>
                  Think of it as a paper cutter for digital documents. You give the tool one big PDF, tell it where to cut (page 12, page 50, every 10 pages), and it gives you back the same content as many small PDFs. Nothing is uploaded. Nothing is sent to a server. Everything happens inside your browser.
                </p>

                <h3>Why Use Our Free PDF Splitter?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Four split modes.</strong> Pick Page Ranges (add ranges like 1-3, then 5-7, then 10 — each Apply makes one split PDF), One Page per File (10-page PDF becomes 10 small PDFs), Every N Pages (split every 5 pages for a 20-page PDF gives 4 splits), or Split by Size (type a limit in KB or MB and each output file stays under it). Choose whichever fits your task.
                  </li>
                  <li>
                    <strong>ZIP download.</strong> Every split PDF is bundled into one ZIP archive using JSZip. You click Download once and get a single file containing all the splits — no need to save them one by one.
                  </li>
                  <li>
                    <strong>No quality loss.</strong> Splitting copies pages as-is into new PDFs. The text, fonts, and images stay exactly the same as the original. There is no recompression or quality drop.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No PDF is ever uploaded to a server. The whole job runs inside your browser using pdf-lib and JSZip.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Split as many PDFs as you want. No watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Splitting Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses two built-in browser libraries: <strong>pdf-lib</strong> to read and write PDFs, and <strong>JSZip</strong> to bundle the results. When you click Split &amp; ZIP, the tool does four things:
                </p>
                <p>
                  First, it loads your PDF into memory and reads the total page count. Second, it parses your settings — the page ranges, the one-page flag, or the N-pages value. Third, for every split, it creates a new empty PDF, copies the chosen pages into it, and saves it as a separate file. Fourth, it bundles every split into a single ZIP archive using JSZip and offers it for download.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your device. That means your contracts, course materials, or client work stay completely private — perfect for sensitive documents you cannot send to a random website.
                </p>

                <h3>Step-by-Step: Using the PDF Splitter</h3>
                <p>Follow these four steps to split a PDF:</p>
                <ol>
                  <li>
                    <strong>Add your PDF.</strong> Click the drop zone and pick a file, drag a PDF onto the zone, or paste from clipboard with Ctrl/Cmd + V. The file name, page count, and size appear in the panel below.
                  </li>
                  <li>
                    <strong>Pick a split mode.</strong> Choose Page Ranges (type From and To, tap Apply, repeat for every range), One Page per File (every page becomes its own PDF), Every N Pages (type a number N for chunked splits), or Split by Size (type a KB or MB limit per file). Each mode is best for a different job.
                  </li>
                  <li>
                    <strong>Set the details.</strong> For Page Ranges, type From and To and tap Apply for each range. For Every N Pages, type N. For Split by Size, type a number and pick KB or MB. Verify the preview shows the right number of splits before you click.
                  </li>
                  <li>
                    <strong>Click Split &amp; ZIP.</strong> The tool reads your PDF in the browser, builds one PDF per split, bundles them all into a single ZIP archive, and offers it for download. Save the ZIP and unzip to see your splits.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Splitting</h3>
                <p>Here are three real jobs where a PDF splitter saves hours:</p>
                <ul>
                  <li>
                    <strong>Course pack into chapters.</strong> A teacher has a 200-page PDF of all the semester readings. They drop it in, switch to Page Ranges, add the ranges 1-25, 26-50, 51-80 one by one, click Split &amp; ZIP. Students get one chapter at a time instead of a giant file.
                  </li>
                  <li>
                    <strong>Yearly report into quarters.</strong> A finance manager has a 120-page annual report. They drop it in, switch to Every N Pages, type 30, click Split &amp; ZIP. They get four quarter-size PDFs in one ZIP, ready to send to four separate teams.
                  </li>
                  <li>
                    <strong>100-page contract into exhibits.</strong> A paralegal has a fat contract PDF with 10 exhibits, each starting on a known page. They drop it in, switch to Page Ranges, add the ranges 1-12, 13-28, 29-45 one by one, click Split &amp; ZIP. Each exhibit becomes its own file.
                  </li>
                  <li>
                    <strong>Scan too big for email.</strong> A job seeker scanned 40 signed pages into one 30 MB PDF, but the application portal rejects files over 5 MB. They drop it in, switch to Size, type 5 and pick MB, click Split &amp; ZIP. Every part is under the limit and the live preview shows how many files they will get before splitting.
                  </li>
                </ul>

                <h3>Who Uses a PDF Splitter? Industries and Roles</h3>
                <p>Many people need to break a big PDF into smaller files. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Education — course materials.</strong> Teachers split big course packs into per-chapter or per-week PDFs so students can download just the section they need before class.
                  </li>
                  <li>
                    <strong>Legal — exhibits and motions.</strong> Paralegals and lawyers split bundled case files into one PDF per exhibit, motion, or pleading, then file each one separately with the court portal.
                  </li>
                  <li>
                    <strong>Finance — quarterly reporting.</strong> Accounting teams split an annual report into Q1, Q2, Q3, Q4 sections so each team can grab only their piece for review.
                  </li>
                  <li>
                    <strong>Real estate — closing documents.</strong> Title companies and agents split a fat closing packet into one PDF per document (deed, mortgage, disclosure) so each party signs only what they need.
                  </li>
                  <li>
                    <strong>Research and writing — chapters and notes.</strong> Researchers and authors split long literature PDFs into per-section files for citation management, annotation, or sharing with collaborators.
                  </li>
                </ul>

                <h3>PDF Splitter Glossary: Key Terms Explained</h3>
                <p>These seven words show up a lot when people talk about splitting PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Page Range</strong></dt>
                    <dd>A way to pick which pages go in a split. 1-3 means pages 1 through 3. 5-7 means pages 5 through 7. A single number like 10 means just page 10. Add each range with the Apply button: 1-3, then 5-7, then 10.</dd>
                  </div>
                  <div>
                    <dt><strong>One-Page Split</strong></dt>
                    <dd>A split mode that creates one small PDF per page of your source. A 10-page PDF becomes 10 single-page PDFs. Useful for extracting individual pages.</dd>
                  </div>
                  <div>
                    <dt><strong>Every N Pages</strong></dt>
                    <dd>A split mode that starts a new PDF every N pages. With N=3 and 10 pages, you get 4 splits: 1-3, 4-6, 7-9, and page 10.</dd>
                  </div>
                  <div>
                    <dt><strong>Split by Size (KB / MB)</strong></dt>
                    <dd>A split mode that packs pages into files under a size limit you type, in kilobytes or megabytes. Handy when an upload form or email provider rejects big files.</dd>
                  </div>
                  <div>
                    <dt><strong>ZIP Archive</strong></dt>
                    <dd>A single file that holds many files inside. Our tool bundles one split PDF per file into a single ZIP so you only download one file.</dd>
                  </div>
                  <div>
                    <dt><strong>JSZip</strong></dt>
                    <dd>A JavaScript library that builds ZIP archives in the browser. We use it to bundle every split PDF into one downloadable ZIP file.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>A JavaScript library that can read, modify, and write PDF files in the browser. We use it to load your PDF, copy chosen pages into new PDFs, and save each split.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your splits will be clean and well-organized:</p>
                <ul>
                  <li>
                    <strong>Plan the splits before you type them.</strong> Jot the page ranges on paper first (1-12 cover, 13-28 body, 29-45 appendix). It is much faster than redoing a split because you mistyped a number.
                  </li>
                  <li>
                    <strong>Use One Page per File for individual page pulls.</strong> If you only need pages 5, 17, and 42 out of 100, use Page Ranges with single-page ranges: 5, then 17, then 42. You get three small PDFs in one ZIP.
                  </li>
                  <li>
                    <strong>Pick Every N Pages for even chunks.</strong> When the file divides evenly (a 30-page report into 3 chunks of 10), Every N Pages is the fastest option. The tool handles the messy last chunk for you.
                  </li>
                  <li>
                    <strong>Keep the original PDF.</strong> The tool builds new split PDFs — your source file stays untouched on your device. Keep both so you can re-split with different settings if the first cut was wrong.
                  </li>
                  <li>
                    <strong>Test with a small PDF first.</strong> Drop a 10-page PDF, add ranges 1-3, 4-7, 8-10, click Split &amp; ZIP, and check the result. Confirm the splits have the right pages before you split a 500-page document.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most split problems:</p>
                <ul>
                  <li>
                    <strong>Off-by-one in page ranges.</strong> If you add 1-10 and 11-20, but the file has 19 pages, the second split will only have 9 pages and the third will be empty. Always confirm the total page count first.
                  </li>
                  <li>
                    <strong>Splitting too granular.</strong> Turning a 50-page PDF into 50 single-page PDFs makes a confusing ZIP. Use One Page per File only when each page truly needs to be its own document.
                  </li>
                  <li>
                    <strong>Forgetting the last chunk.</strong> With Every N Pages set to 7 on a 25-page PDF, the last split has only 4 pages (22-25). That is normal — but remember it when you rename files.
                  </li>
                  <li>
                    <strong>Including cover pages in every split.</strong> If the cover page should be in every output, you will need to add it manually after splitting. The tool does not duplicate pages across splits.
                  </li>
                </ul>

                <h3>PDF Splitter vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF splitter</strong> is the right tool when one big PDF needs to become many small ones. It is perfect for course packs, contract exhibits, or quarterly reports. The trade-off is that you end up with multiple files instead of one.
                </p>
                <p>
                  A <strong>PDF merger</strong> does the opposite — it bundles many small PDFs into one combined file. A <strong>PDF compressor</strong> is different again — it shrinks the file size of one PDF without changing the page count. Most users keep all three around: the splitter to break apart, the merger to combine, and the compressor to slim the result. Together they cover almost every size and shape problem a PDF can have.
                </p>

                <h3>Ready to Split Your PDF?</h3>
                <p>
                  You now know what a PDF splitter is, how it works, who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your PDF onto the upload zone, pick a split mode, add your ranges or set the N value, and click Split &amp; ZIP. In a few seconds you will have a single ZIP archive containing every split PDF. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF splitter above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ════════════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-splitter/" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">
              Ready to Split Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Four split modes. ZIP download. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Scissors className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/jpg-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">JPG to PDF</a>{' · '}
              <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
