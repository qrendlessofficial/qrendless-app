'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfPagePreview from '@/components/shared/PdfPagePreview';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import { PdfSettingsPageNav } from '@/components/shared/pdf-settings-controls';
import { usePdfDesktopShortcuts } from '@/hooks/use-pdf-desktop-shortcuts';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
import {
  Download,
  Zap,
  Shield,
  Settings2,
  FileDown,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  Layers,
  Globe,
  CheckCircle2,
  RotateCw,
  AlertTriangle,
  ScanLine,
  FileSearch,
  FileText,
  Package,
  BookOpen,
} from '@/components/shared/sprite-icons';
import { loadPdfjs } from '@/lib/pdfjs';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: Zap, title: 'Search Inside Scans', desc: 'Scanned pages become searchable: select, copy, and find any word with Ctrl+F. An invisible text layer is added — the page image itself stays untouched.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'The OCR engine runs entirely in your browser. Your PDF is never uploaded. The only download is a small language file on first use — after that it is cached.', color: 'from-primary to-primary' },
  { icon: Layers, title: 'Whole File or a Range', desc: 'Run OCR on every page, or type pages like "1-5, 8". Pages that already have a text layer are detected automatically and copied unchanged.', color: 'from-teal-600 to-teal-500' },
  { icon: FileDown, title: 'PDF, Text, or Both', desc: 'Save a searchable PDF with hidden text, a plain .txt file with all recognized text, or both packed into one ZIP — your choice.', color: 'from-amber-600 to-amber-500' },
];

const USE_CASES = [
  { icon: FileSearch, name: 'Make Archives Searchable', desc: 'Old contracts, deeds, and manuals stored as scans finally get a text layer — search decades of documents in seconds.' },
  { icon: Globe, name: 'Reports and Invoices', desc: 'Paper invoices and printed reports become copy-paste friendly, so numbers and names no longer need retyping.' },
  { icon: BookOpen, name: 'Study Notes', desc: 'Turn lecture handouts and book chapters into searchable, quotable text you can highlight and cite.' },
  { icon: MousePointerClick, name: 'Copy Text from Scans', desc: 'Grab a quote, an address, or a serial number straight from a scanned page without an expensive desktop OCR suite.' },
  { icon: FileText, name: 'Feed Search and Indexing', desc: 'Searchable PDFs work with desktop search, document management systems, and cloud drive indexing.' },
  { icon: Shield, name: 'Stay Private', desc: 'Confidential documents never leave your device. OCR runs locally — no upload, no server, no copy of your file anywhere.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop it in, or paste from your clipboard. The page count appears instantly. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Pick Language and Pages', desc: 'Choose the printed language, all pages or a range, and whether to skip pages that already have text. Then pick your output format.' },
  { icon: FileDown, title: '3. Recognize and Download', desc: 'Click "Recognize Text". Each scanned page is read at high resolution and gets an invisible text layer. Download the searchable PDF, the text file, or both.' },
];

const FAQ_ITEMS = [
  { q: 'What is OCR?', a: 'OCR stands for Optical Character Recognition. It reads the letters in a picture of a page and turns them into real, selectable text. Scanned PDFs are pictures — OCR adds the text layer they are missing.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. The OCR engine and its language data are downloaded to your browser on first use, and your page images are read locally. There is no upload, no server, and no copy of your file saved anywhere.' },
  { q: 'Which languages are supported?', a: 'English, Spanish, French, German, Portuguese, and Italian. Pick the language that matches the printed text in your PDF for the best accuracy.' },
  { q: 'What happens to pages that already have text?', a: 'They are skipped and copied into the result unchanged. Digital PDFs already carry a text layer, so OCR would only waste time. With "Skip pages that already have text" on, only real scanned pages are processed.' },
  { q: 'How can I improve the accuracy?', a: 'Start with clean, straight scans at around 300 DPI. Straighten tilted pages, avoid shadows and blur, and pick the correct language. The results panel shows an average confidence score so you can spot weak pages.' },
  { q: 'Why is internet needed the first time?', a: 'The OCR engine itself is served from this website, but the recognition language file (about 10-15 MB per language) is fetched from the official tesseract.js data CDN on first use. After that your browser caches it, so later runs are faster and no re-download is needed.' },
];

// ─── Settings data ───────────────────────────────────────────────────────────

const LANGUAGES = [
  { code: 'eng', label: 'English' },
  { code: 'spa', label: 'Spanish' },
  { code: 'fra', label: 'French' },
  { code: 'deu', label: 'German' },
  { code: 'por', label: 'Portuguese' },
  { code: 'ita', label: 'Italian' },
];

type OutputMode = 'pdf' | 'txt' | 'zip' | 'editable';

// OCR render DPI — 200/72 clamped to a max scale of 3.
const RENDER_SCALE = Math.min(3, Math.max(1, 200 / 72));
// DPI choices for the scan-detail option (PDFCraft reads at 72-600 DPI, default 300;
// 200 stays this tool's default). Scale = dpi / 72, clamped like RENDER_SCALE.
const DPI_OPTIONS = ['150', '200', '300', '400'] as const;
function scaleForDpi(dpi: number): number {
  if (dpi === 200) return RENDER_SCALE; // the default stays exactly as before
  return Math.min(4.17, Math.max(1, dpi / 72));
}
// Default invisible-text font size in points; cap = 1.5x this.
const DEFAULT_TEXT_SIZE = 12;
// A page with more non-whitespace characters than this is treated as searchable.
const HAS_TEXT_THRESHOLD = 20;
// Words below this confidence are reported as low-confidence.
const LOW_CONFIDENCE = 60;

// ─── Types (minimal local shapes for tesseract.js v6 results) ────────────────

interface OcrBbox { x0: number; y0: number; x1: number; y1: number }
interface OcrWord { text: string; confidence: number; bbox: OcrBbox }

interface TesseractPageData {
  text?: string;
  blocks?: Array<{
    paragraphs?: Array<{
      lines?: Array<{
        words?: Array<{ text?: string; confidence?: number; bbox?: OcrBbox }>;
      }>;
    }>;
  } | null>;
}

interface TesseractWorker {
  recognize: (
    image: HTMLCanvasElement,
    options?: Record<string, never>,
    output?: { text?: boolean; blocks?: boolean }
  ) => Promise<{ data: TesseractPageData }>;
  terminate: () => Promise<unknown>;
}

type CreateWorkerFn = (
  langs: string,
  oem: number,
  options: {
    workerPath: string;
    corePath: string;
    langPath: string;
    logger: (m: { status?: string; progress?: number }) => void;
  }
) => Promise<TesseractWorker>;

class ToolError extends Error {}

/** Thrown internally when the user cancels a running OCR pass. */
class OcrCancelled extends Error {}

interface PageStat { page: number; words: number; ocr: boolean }

interface ResultFile { bytes: Uint8Array; size: number; name: string }

interface OcrResults {
  pdf: ResultFile | null;
  txt: ResultFile | null;
  editable: ResultFile | null;
  zip: ResultFile | null;
  avgConfidence: number;
  lowCount: number;
  wordsTotal: number;
  pagesOcr: number;
  pagesKept: number;
  pagesScanned: number;
  perPage: PageStat[];
  /** All recognized text (page-separated) — powers the post-OCR Copy Text button. */
  allText: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Parse "1-3, 5" into a sorted page list. Null when empty or nothing valid. */
function parsePageList(input: string, max: number): number[] | null {
  const s = input.trim();
  if (!s) return null;
  const out = new Set<number>();
  for (const part of s.split(',')) {
    const p = part.trim();
    if (!p) continue;
    const m = p.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) continue;
    const a = parseInt(m[1], 10);
    const b = m[2] ? parseInt(m[2], 10) : a;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    for (let n = lo; n <= hi; n += 1) {
      if (n >= 1 && n <= max) out.add(n);
    }
  }
  return out.size > 0 ? Array.from(out).sort((x, y) => x - y) : null;
}

/** Flatten tesseract blocks → paragraphs → lines → words. */
function flattenWords(data: TesseractPageData): OcrWord[] {
  const out: OcrWord[] = [];
  const blocks = data?.blocks;
  if (!blocks) return out;
  for (const block of blocks) {
    const paragraphs = block?.paragraphs;
    if (!paragraphs) continue;
    for (const paragraph of paragraphs) {
      const lines = paragraph?.lines;
      if (!lines) continue;
      for (const line of lines) {
        const words = line?.words;
        if (!words) continue;
        for (const w of words) {
          const text = (w?.text ?? '').trim();
          if (!text || !w?.bbox) continue;
          out.push({ text, confidence: w.confidence ?? 0, bbox: w.bbox });
        }
      }
    }
  }
  return out;
}

/** JPEG dataURL → raw bytes for pdf-lib embedJpg. */
function dataUrlToBytes(dataUrl: string): Uint8Array {
  const idx = dataUrl.indexOf(',');
  const b64 = idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

// Characters beyond Latin-1 that WinAnsi (CP1252) can still encode.
const WINANSI_EXTRA = new Set([
  '\u20AC', '\u201A', '\u0192', '\u201E', '\u2026', '\u2020', '\u2021', '\u02C6',
  '\u2030', '\u0160', '\u2039', '\u0152', '\u017D', '\u2018', '\u2019', '\u201C',
  '\u201D', '\u2022', '\u2013', '\u2014', '\u02DC', '\u2122', '\u0161', '\u203A',
  '\u0153', '\u017E', '\u0178',
]);

/** Make text safe for pdf-lib StandardFonts (WinAnsi). Unknown chars → '?'. */
function sanitizeWinAnsi(input: string): string {
  let out = '';
  for (const ch of input) {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 0x20 && code <= 0x7e) { out += ch; continue; }   // basic ASCII
    if (code >= 0xa0 && code <= 0xff) { out += ch; continue; }   // Latin-1 supplement
    if (WINANSI_EXTRA.has(ch)) { out += ch; continue; }          // CP1252 punctuation
    if (code === 0x09 || code === 0x0a || code === 0x0d) { out += ' '; continue; }
    out += '?';                                                   // everything else
  }
  return out;
}

/** Fallback copy for browsers without the async clipboard API. */
function copyViaTextarea(text: string, onDone: () => void): void {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    if (ok) onDone();
  } catch { /* ignore */ }
}

// ─── Small UI atoms ──────────────────────────────────────────────────────────

/** Wrapping pill radio group (fits narrow sidebars on mobile). */
function OcrPillGroup<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  ariaLabel: string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={ariaLabel}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={
              'inline-flex min-h-[36px] items-center rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ' +
              (active
                ? 'border-primary bg-primary/10 text-primary shadow-sm'
                : 'border-border bg-background text-muted-foreground hover:text-foreground hover:border-border/80')
            }
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfOcrClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);        // upload errors
  const [runError, setRunError] = useState<string | null>(null);  // OCR run errors
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [results, setResults] = useState<OcrResults | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Settings
  const [lang, setLang] = useState('eng');
  const [pagesMode, setPagesMode] = useState<'all' | 'custom'>('all');
  const [pages, setPages] = useState('');
  const [skipTextPages, setSkipTextPages] = useState(true);
  const [outputMode, setOutputMode] = useState<OutputMode>('pdf');
  // Scan detail (render DPI) and the force-OCR flag (read pages even when they
  // already contain text — PDFCraft's force_ocr).
  const [ocrDpi, setOcrDpi] = useState<'150' | '200' | '300' | '400'>('200');
  const [forceOcr, setForceOcr] = useState<boolean>(false);
  // Controlled preview page — the sidebar PAGE stepper and the stage thumbnail
  // rail always show and drive the same page.
  const [previewPage, setPreviewPage] = useState(1);
  // Text-layer probe badge ("N text pages detected" / "N scanned pages ready").
  const [textProbe, setTextProbe] = useState<{ found: number; probed: number; total: number } | null>(null);
  // Post-OCR "Copied" feedback for the Copy Text button.
  const [copied, setCopied] = useState(false);

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const workerRef = useRef<TesseractWorker | null>(null);
  const workerLangRef = useRef('');
  const urlRefs = useRef<string[]>([]);
  const ocrCtxRef = useRef({ done: 0, total: 1, pageFrac: 0 });
  // Cancel guard for the active OCR pass (checked between pages and raced
  // against the recognition promise so Cancel never hangs on a long pass).
  const ocrAbortRef = useRef(false);
  const abortRejectRef = useRef<((err: Error) => void) | null>(null);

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

  // Sidebar PAGE stepper — clamped like the preview, so rail clicks and the
  // stepper stay 100% in sync.
  const handlePreviewPageChange = useCallback((n: number) => {
    setPreviewPage(Math.min(Math.max(1, n), pageCount || 1));
  }, [pageCount]);

  const originalFile = files[0] ?? null;
  const hasResult = results !== null;
  const hasRunError = runError !== null;

  const pagesTrim = pagesMode === 'custom' ? pages.trim() : '';
  const scope = pagesTrim && pageCount > 0 ? parsePageList(pages, pageCount) : null;
  const pagesValid = !pagesTrim || scope !== null;
  const scanCount = scope ? scope.length : pageCount;

  useEffect(() => {
    if (files.length === 0 || hasResult || hasRunError) setSettingsOpen(false);
  }, [files.length, hasResult, hasRunError]);

  // ─── OCR progress plumbing (shared with the worker logger) ────────────────
  const pushOcrProgress = useCallback(() => {
    const c = ocrCtxRef.current;
    if (c.total <= 0) return;
    setProgress(4 + Math.round(((c.done + c.pageFrac) / c.total) * 88));
  }, []);

  // ─── Worker lifecycle (created lazily; terminated on reset/unmount) ───────
  const getWorker = useCallback(async (langCode: string) => {
    if (workerRef.current && workerLangRef.current === langCode) return workerRef.current;
    if (workerRef.current) {
      try { await workerRef.current.terminate(); } catch { /* ignore */ }
      workerRef.current = null;
      workerLangRef.current = '';
    }
    const mod = (await import('tesseract.js')) as unknown as { createWorker: CreateWorkerFn };
    // tesseract.js wraps workerPath/corePath in a blob worker whose base URL
    // is blob:… — path-absolute strings ('/vendor/…') are INVALID there, so
    // both must be ABSOLUTE same-origin URLs. Absolute keeps script-src
    // locked to 'self' in production (no CDN scripts) and works in dev.
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://qrendless.pro';
    const worker = await mod.createWorker(langCode, 1, {
      // CSP audit 2026-12: the OCR engine (worker + LSTM core) is SELF-HOSTED
      // at /vendor/tesseract/ — copied verbatim from node_modules. The old
      // cdn.jsdelivr.net workerPath/corePath were blocked by script-src
      // (reproduced: blob-worker importScripts → NetworkError), so OCR died
      // with a misleading "check your internet connection" message.
      workerPath: `${origin}/vendor/tesseract/worker.min.js`,
      corePath: `${origin}/vendor/tesseract/core/`,
      // Language data (traineddata) is fetch-only from the official tesseract
      // tessdata CDN — connect-src explicitly allows it (no scripts served).
      langPath: 'https://tessdata.projectnaptha.com/4.0.0',
      logger: (m) => {
        const s = m?.status ?? '';
        if (s === 'recognizing text') {
          ocrCtxRef.current.pageFrac = typeof m?.progress === 'number' ? m.progress : 0;
          pushOcrProgress();
          return;
        }
        if (s.includes('loading language')) setStatusText('Downloading language data… first run only.');
        else if (s.includes('loading tesseract core')) setStatusText('Loading OCR engine…');
        else if (s.startsWith('initializing')) setStatusText('Starting OCR engine…');
      },
    });
    workerRef.current = worker;
    workerLangRef.current = langCode;
    return worker;
  }, [pushOcrProgress]);

  // ─── Upload ────────────────────────────────────────────────────────────────
  const resetResult = useCallback(() => {
    urlRefs.current.forEach((u) => URL.revokeObjectURL(u));
    urlRefs.current = [];
    setResults(null);
    setProgress(0);
    setStatusText('');
    setCopied(false);
    setRunError(null);
  }, []);

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const pdfs = Array.from(newFiles).filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
    );
    const sizeErr = pdfBatchSizeRejection(pdfs);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    if (pdfs.length === 0) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    setRunError(null);
    resetResult();
    setIsProcessing(false);
    setCopied(false);
    setTextProbe(null);
    setPreviewPage(1);
    setFiles([pdfs[0]]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    // Page count via pdf.js (viewer pattern) — also rejects password-protected files.
    (async () => {
      try {
        const pdfjsLib = await loadPdfjs();
        const buf = await pdfs[0].arrayBuffer();
        const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true }).promise;
        setPageCount(doc.numPages);
        // Probe the text layer of each page (pdf.js text extraction only —
        // nothing is rendered) so the sidebar can show how many pages already
        // carry text. Big documents: cap the probe at the first 20 pages.
        try {
          const total = doc.numPages;
          const probed = total >= 100 ? 20 : total;
          let found = 0;
          for (let n = 1; n <= probed; n += 1) {
            const p = await doc.getPage(n);
            try {
              const tc = await p.getTextContent();
              let chars = 0;
              for (const item of tc.items) {
                chars += ((item as { str?: string }).str ?? '').replace(/\s+/g, '').length;
                if (chars > HAS_TEXT_THRESHOLD) { found += 1; break; }
              }
            } finally {
              try { p.cleanup(); } catch { /* ignore */ }
            }
          }
          setTextProbe({ found, probed, total });
        } catch { /* best-effort probe only */ }
        try { await doc.cleanup(); } catch { /* ignore */ }
      } catch {
        setPageCount(0);
        setError('Could not read PDF — damaged or password-protected.');
      }
    })();
  }, [resetResult]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  }, [addFiles]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) addFiles(e.target.files);
    e.target.value = '';
  }, [addFiles]);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (it.kind === 'file') {
          const file = it.getAsFile();
          if (file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
            addFiles([file]);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  // Cleanup on unmount: terminate worker, revoke object URLs.
  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate().catch(() => { /* ignore */ });
        workerRef.current = null;
      }
      urlRefs.current.forEach((u) => URL.revokeObjectURL(u));
      urlRefs.current = [];
    };
  }, []);

  // ─── Engine: detect → render → OCR → rebuild ───────────────────────────────
  const runOcr = useCallback(async () => {
    if (!originalFile || pageCount <= 0) return;
    setError(null);
    setRunError(null);
    setIsProcessing(true);
    setProgress(2);
    setStatusText('Loading OCR engine…');
    setResults(null);
    // Reset the cancel guard and arm the cancel signal for this run.
    ocrAbortRef.current = false;
    const abortPromise = new Promise<never>((_, rej) => { abortRejectRef.current = rej; });
    abortPromise.catch(() => { /* handled through the cancelled path below */ });
    const baseName = originalFile.name.replace(/\.pdf$/i, '');
    // Render scale for this run, from the selected scan-detail DPI.
    const renderScale = scaleForDpi(parseInt(ocrDpi, 10) || 200);
    // pdf.js loading task for this run — destroyed in finally to free memory.
    let loadingTask: { destroy: () => Promise<void> } | null = null;

    try {
      const origBytes = new Uint8Array(await originalFile.arrayBuffer());

      // Open with pdf.js (fresh copy — getDocument may detach the buffer).
      const pdfjsLib = await loadPdfjs();
      loadingTask = pdfjsLib.getDocument({
        data: origBytes.slice(),
        disableRange: true,
        disableStream: true,
      });
      const doc = await loadingTask.promise;
      if (ocrAbortRef.current) throw new OcrCancelled();
      const total = doc.numPages;
      if (total <= 0) throw new ToolError('That PDF has no pages to read.');

      // Page scope.
      const effectivePages = pagesMode === 'custom' ? pages.trim() : '';
      const scopeList = effectivePages ? parsePageList(effectivePages, total) : null;
      const scopePages: number[] = scopeList ?? Array.from({ length: total }, (_, i) => i + 1);
      const totalScope = scopePages.length;
      ocrCtxRef.current = { done: 0, total: totalScope, pageFrac: 0 };

      const needPdf = outputMode === 'pdf' || outputMode === 'zip';
      const needTxt = outputMode === 'txt' || outputMode === 'zip';
      const needEditable = outputMode === 'editable';

      // Tesseract worker (downloads engine + language data on first use).
      setProgress(4);
      const worker = await getWorker(lang);
      // Cancelled while the engine/language data was downloading — terminate
      // the freshly created worker instead of leaving a hung one behind.
      if (ocrAbortRef.current) {
        if (workerRef.current === worker) {
          workerRef.current = null;
          workerLangRef.current = '';
        }
        try { await worker.terminate(); } catch { /* ignore */ }
        throw new OcrCancelled();
      }

      // Per-page stores.
      const skippedSet = new Set<number>();                  // pages that already had text
      const jpegBytesByPage = new Map<number, Uint8Array>(); // OCR'd page images
      const dimsByPage = new Map<number, { w: number; h: number }>();
      const wordsByPage = new Map<number, OcrWord[]>();
      const ocrTextByPage = new Map<number, string>();
      const pdfjsTextByPage = new Map<number, string>();
      const perPage: PageStat[] = [];
      let confSum = 0;
      let confCount = 0;
      let lowCount = 0;

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new ToolError('Canvas blocked — try Chrome, Edge, or Firefox.');

      for (const pageNo of scopePages) {
        if (ocrAbortRef.current) throw new OcrCancelled();
        ocrCtxRef.current.done = scopePages.indexOf(pageNo);
        ocrCtxRef.current.pageFrac = 0;
        setStatusText(`Recognizing page ${ocrCtxRef.current.done + 1} of ${totalScope}…`);

        const page = await doc.getPage(pageNo);
        if (ocrAbortRef.current) {
          try { page.cleanup(); } catch { /* ignore */ }
          throw new OcrCancelled();
        }

        // Does this page already have a text layer? (Force OCR reads it anyway.)
        let alreadyHasText = false;
        if (skipTextPages && !forceOcr) {
          const tc = await page.getTextContent();
          let chars = 0;
          for (const item of tc.items) {
            chars += ((item as { str?: string }).str ?? '').replace(/\s+/g, '').length;
            if (chars > HAS_TEXT_THRESHOLD) { alreadyHasText = true; break; }
          }
        }

        if (alreadyHasText) {
          skippedSet.add(pageNo);
          if (needTxt) {
            const tc = await page.getTextContent();
            const text = tc.items
              .map((it) => (it as { str?: string }).str ?? '')
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim();
            pdfjsTextByPage.set(pageNo, text);
          }
          perPage.push({ page: pageNo, words: 0, ocr: false });
          ocrCtxRef.current.done += 1;
          pushOcrProgress();
          try { page.cleanup(); } catch { /* ignore */ }
          continue;
        }

        // Render the page at the selected DPI onto the canvas.
        const base = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: renderScale });
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp, canvas } as never).promise;
        if (ocrAbortRef.current) {
          try { page.cleanup(); } catch { /* ignore */ }
          throw new OcrCancelled();
        }

        // Recognize (words need the blocks output). Raced against the cancel
        // signal so Cancel never has to wait for a long recognition pass.
        const recPromise = worker.recognize(canvas, {}, { text: true, blocks: true });
        recPromise.catch(() => { /* rejected on cancel — the race below decides */ });
        const res = await Promise.race([recPromise, abortPromise]);
        const words = flattenWords(res.data);
        wordsByPage.set(pageNo, words);
        ocrTextByPage.set(pageNo, (res.data.text ?? '').replace(/\n{3,}/g, '\n\n').trim());
        for (const w of words) {
          confSum += w.confidence;
          confCount += 1;
          if (w.confidence < LOW_CONFIDENCE) lowCount += 1;
        }
        perPage.push({ page: pageNo, words: words.length, ocr: true });

        if (needPdf || needEditable) {
          dimsByPage.set(pageNo, { w: base.width, h: base.height });
          if (needPdf) {
            const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
            jpegBytesByPage.set(pageNo, dataUrlToBytes(dataUrl));
          }
        }

        ocrCtxRef.current.done += 1;
        ocrCtxRef.current.pageFrac = 0;
        pushOcrProgress();
        try { page.cleanup(); } catch { /* ignore */ }
      }

      // OCR pages are rendered one at a time on this shared canvas — detach its
      // backing store now that the render loop is done (at 300 DPI an A4 page
      // canvas is ~35MB of native memory; zeroing frees it without waiting for GC).
      canvas.width = 0;
      canvas.height = 0;

      if (ocrAbortRef.current) throw new OcrCancelled();
      setProgress(94);
      setStatusText('Building your files…');

      // ── Plain text output (page-separated with blank lines). The same text
      // is kept as allText for the post-OCR Copy Text button. ──
      const chunks: string[] = [];
      for (const pageNo of scopePages) {
        const text = ocrTextByPage.get(pageNo) ?? pdfjsTextByPage.get(pageNo) ?? '';
        chunks.push(text);
      }
      const allText = chunks.join('\n\n');
      let txtFile: ResultFile | null = null;
      if (needTxt) {
        const bytes = new TextEncoder().encode(allText);
        txtFile = { bytes, size: bytes.length, name: `${baseName}-ocr.txt` };
      }

      // ── Searchable PDF output ──
      let pdfFile: ResultFile | null = null;
      if (needPdf) {
        const { PDFDocument, StandardFonts } = await import('pdf-lib');
        const src = await PDFDocument.load(origBytes.slice(), { ignoreEncryption: true });
        if (src.isEncrypted) {
          throw new ToolError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
        }
        const out = await PDFDocument.create();
        const helv = await out.embedFont(StandardFonts.Helvetica);

        for (let i = 0; i < total; i += 1) {
          const pageNo = i + 1;
          if (jpegBytesByPage.has(pageNo)) {
            // OCR'd page: fresh page at rendered size, full-page image, invisible words.
            const dims = dimsByPage.get(pageNo)!;
            const newPage = out.addPage([dims.w, dims.h]);
            newPage.drawImage(await out.embedJpg(jpegBytesByPage.get(pageNo)!), {
              x: 0,
              y: 0,
              width: dims.w,
              height: dims.h,
            });
            for (const w of wordsByPage.get(pageNo) ?? []) {
              const text = sanitizeWinAnsi(w.text).trim();
              if (!text) continue;
              const x = w.bbox.x0 / renderScale;
              const yTop = w.bbox.y1 / renderScale;
              const hPt = (w.bbox.y1 - w.bbox.y0) / renderScale;
              const size = Math.min(Math.max(hPt * 0.85, 2), DEFAULT_TEXT_SIZE * 1.5);
              if (x < 0 || x > dims.w) continue;
              newPage.drawText(text, {
                x,
                y: Math.max(0, dims.h - yTop),
                size,
                font: helv,
                opacity: 0,
              });
            }
          } else {
            // Skipped or out-of-scope page: copy the original untouched.
            const [copied] = await out.copyPages(src, [i]);
            out.addPage(copied);
          }
        }
        const outBytes = await out.save({ useObjectStreams: true });
        pdfFile = { bytes: new Uint8Array(outBytes), size: outBytes.length, name: `${baseName}-ocr.pdf` };
      }

      // ── Editable PDF output: a NEW document of visible text at the recognised
      // boxes (PDFCraft output_mode "editable") — no page images, empty pages
      // stay blank, out-of-scope pages are copied unchanged. ──
      let editableFile: ResultFile | null = null;
      if (needEditable) {
        const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
        const src = await PDFDocument.load(origBytes.slice(), { ignoreEncryption: true });
        if (src.isEncrypted) {
          throw new ToolError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
        }
        const out = await PDFDocument.create();
        const helv = await out.embedFont(StandardFonts.Helvetica);
        for (let i = 0; i < total; i += 1) {
          const pageNo = i + 1;
          const dims = dimsByPage.get(pageNo);
          const pageWords = wordsByPage.get(pageNo);
          if (dims && pageWords) {
            const newPage = out.addPage([dims.w, dims.h]);
            for (const w of pageWords) {
              const text = sanitizeWinAnsi(w.text).trim();
              if (!text) continue;
              const x = w.bbox.x0 / renderScale;
              const yTop = w.bbox.y1 / renderScale;
              const hPt = (w.bbox.y1 - w.bbox.y0) / renderScale;
              const size = Math.min(Math.max(hPt * 0.85, 2), DEFAULT_TEXT_SIZE * 1.5);
              if (x < 0 || x > dims.w) continue;
              newPage.drawText(text, {
                x,
                y: Math.max(0, dims.h - yTop),
                size,
                font: helv,
                color: rgb(0, 0, 0),
              });
            }
          } else {
            // OCR'd out-of-scope page (or a page that already had text): copy the original untouched.
            const [copied] = await out.copyPages(src, [i]);
            out.addPage(copied);
          }
        }
        const outBytes = await out.save({ useObjectStreams: true });
        editableFile = { bytes: new Uint8Array(outBytes), size: outBytes.length, name: `${baseName}-ocr-editable.pdf` };
      }

      // ── ZIP of both ──
      let zipFile: ResultFile | null = null;
      if (outputMode === 'zip') {
        if (!pdfFile || !txtFile) throw new ToolError('Could not build both output files.');
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        zip.file(pdfFile.name, pdfFile.bytes);
        zip.file(txtFile.name, txtFile.bytes);
        const zipped = new Uint8Array(await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }));
        zipFile = { bytes: zipped, size: zipped.length, name: `${baseName}-ocr.zip` };
      }

      try { await doc.cleanup(); } catch { /* ignore */ }

      setProgress(100);
      setResults({
        pdf: pdfFile,
        txt: txtFile,
        editable: editableFile,
        zip: zipFile,
        avgConfidence: confCount > 0 ? confSum / confCount : 0,
        lowCount,
        wordsTotal: confCount,
        pagesOcr: perPage.filter((p) => p.ocr).length,
        pagesKept: skippedSet.size,
        pagesScanned: totalScope,
        perPage,
        allText,
      });
    } catch (err) {
      if (ocrAbortRef.current || err instanceof OcrCancelled) {
        // Cancelled by the user — the finally block below returns the UI to
        // the idle state: no error, no stuck progress.
      } else if (err instanceof ToolError) {
        setRunError(err.message);
      } else {
        // Engine, worker, or CDN failure — language data must download once.
        setRunError('OCR needs a one-time download of the language data. Check your internet connection and try again.');
      }
    } finally {
      abortRejectRef.current = null;
      ocrAbortRef.current = false;
      // Free the pdf.js worker/parse memory held by this run's document copy.
      if (loadingTask) {
        try { loadingTask.destroy().catch(() => { /* ignore */ }); } catch { /* ignore */ }
      }
      setIsProcessing(false);
      setProgress(0);
      setStatusText('');
      closeSettingsNow();
    }
  }, [originalFile, pageCount, pagesMode, pages, skipTextPages, outputMode, ocrDpi, forceOcr, lang, getWorker, pushOcrProgress]);

  // ─── Cancel the active OCR pass (progress bar button) ──────────────────────
  const cancelOcr = useCallback(() => {
    if (!isProcessing) return;
    ocrAbortRef.current = true;
    try { abortRejectRef.current?.(new OcrCancelled()); } catch { /* ignore */ }
    // Terminate the Tesseract worker so nothing keeps burning RAM in the
    // background; it is rebuilt on the next run (language data stays cached).
    const w = workerRef.current;
    workerRef.current = null;
    workerLangRef.current = '';
    if (w) {
      try { w.terminate().catch(() => { /* ignore */ }); } catch { /* ignore */ }
    }
  }, [isProcessing]);

  // ─── Downloads ─────────────────────────────────────────────────────────────
  const triggerDownload = useCallback((bytes: Uint8Array, name: string, mime: string) => {
    const blob = new Blob([bytes as unknown as BlobPart], { type: mime });
    const url = URL.createObjectURL(blob);
    urlRefs.current.push(url);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      urlRefs.current = urlRefs.current.filter((u) => u !== url);
    }, 1500);
  }, []);

  const handleReset = useCallback(() => {
    resetResult();
    setFiles([]);
    setPageCount(0);
    setError(null);
    setIsProcessing(false);
    setPages('');
    setPagesMode('all');
    // Terminate the OCR worker — it is rebuilt on the next run.
    const w = workerRef.current;
    workerRef.current = null;
    workerLangRef.current = '';
    if (w) w.terminate().catch(() => { /* ignore */ });
  }, [resetResult]);

  // ─── Post-OCR quick copy (clipboard API with textarea fallback) ────────────
  const copyOcrText = useCallback(() => {
    const text = results?.allText ?? '';
    if (!text) return;
    const done = () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    };
    const clip = navigator.clipboard as Clipboard | undefined;
    if (clip && typeof clip.writeText === 'function') {
      clip.writeText(text).then(done).catch(() => copyViaTextarea(text, done));
    } else {
      copyViaTextarea(text, done);
    }
  }, [results]);

  // ─── Desktop keyboard shortcuts (additive shared engine) ───
  // Ctrl/Cmd+S + Ctrl/Cmd+Enter run the Recognize Text CTA; PageUp/PageDown/
  // Home/End drive the preview page through the existing clamped handler.
  // onFocusPageInput omitted: PdfSettingsPageNav does not forward a ref.
  const shortcuts = usePdfDesktopShortcuts({
    toolName: 'Recognize Text (OCR)',
    handlers: {
      onSave: () => { void runOcr(); },
      onNextPage: () => handlePreviewPageChange(previewPage + 1),
      onPrevPage: () => handlePreviewPageChange(previewPage - 1),
      onFirstPage: () => handlePreviewPageChange(1),
      onLastPage: () => handlePreviewPageChange(pageCount),
    },
  });

  const actionDisabled = isProcessing || !originalFile || pageCount <= 0 || !pagesValid;

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!originalFile && (
          <PdfToolHero
            icon={<ScanLine className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF OCR — Make Scanned PDFs Searchable"
            tagline="Run text recognition on scanned pages right in your browser, then download a searchable PDF, a plain text file, or both. Pages that already have text are left untouched. 100% private — no upload."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
            {!originalFile ? (
              <div className="w-full">
                <PdfUploadDropzone
                  fileInputRef={fileInputRef as React.RefObject<HTMLInputElement>}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onFileInput={handleFileInput}
                  dragOver={dragOver}
                  isProcessing={isProcessing}
                  error={error}
                  ariaLabel="Upload a PDF: click, drag and drop, or paste from clipboard"
                  accept="application/pdf,.pdf"
                  multiple={false}
                  buttonLabel="Select PDF"
                  subtitle="Scanned PDFs work best. Your file never leaves your device. You can also paste from clipboard with Ctrl+V (Cmd+V on Mac)."
                />
              </div>
            ) : hasRunError ? (
              <div className="max-w-2xl mx-auto">
                <Card className="border-red-200 dark:border-red-900 bg-red-50/60 dark:bg-red-950/20">
                  <CardContent className="p-5 sm:p-6 space-y-4 text-center">
                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400">
                      <AlertTriangle className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-foreground">OCR could not finish</div>
                      <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-md mx-auto">{runError}</p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <Button onClick={runOcr} className="rounded-full px-6 h-11 bg-primary hover:bg-primary/90 text-primary-foreground">
                        <RotateCw className="h-4 w-4" /> Retry
                      </Button>
                      <Button variant="outline" onClick={handleReset} className="rounded-full px-5 h-11">
                        Start over
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : hasResult && results ? (
              <div className="max-w-2xl mx-auto">
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                        <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your OCR results are ready!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                          {results.pagesOcr} page{results.pagesOcr === 1 ? '' : 's'} recognized · {results.pagesKept} kept unchanged · {formatBytes(originalFile?.size ?? 0)} original
                        </div>
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Average confidence</div>
                        <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{Math.round(results.avgConfidence)}%</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Low-confidence words</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{results.lowCount}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Words recognized</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{results.wordsTotal}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Pages scanned</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{results.pagesScanned}</div>
                      </div>
                    </div>
                    {results.lowCount > 0 && (
                      <p className="text-[11px] text-muted-foreground leading-snug flex items-start gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                        Words below 60% confidence may need a proofread. A cleaner scan or the correct language usually improves them.
                      </p>
                    )}

                    {/* Per-page breakdown */}
                    <div className="ocr-page-list max-h-48 overflow-y-auto rounded-lg border border-border/50 divide-y divide-border/40">
                      {results.perPage.map((p) => (
                        <div key={p.page} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                          <span className="font-semibold text-foreground">Page {p.page}</span>
                          <span className={p.ocr ? 'text-muted-foreground' : 'text-emerald-600 dark:text-emerald-400 text-right'}>
                            {p.ocr
                              ? `${p.words} word${p.words === 1 ? '' : 's'} recognized`
                              : 'already had text — copied unchanged'}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Post-OCR quick preview + one-click copy */}
                    <div className="rounded-lg border border-border/50 bg-background/60 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="text-xs font-bold text-foreground">
                          {results.pagesOcr > 0
                            ? `Recognized ${results.wordsTotal} word${results.wordsTotal === 1 ? '' : 's'} across ${results.pagesOcr} page${results.pagesOcr === 1 ? '' : 's'}`
                            : 'No pages needed OCR — every scanned page already had text.'}
                        </div>
                        <Button
                          variant="outline"
                          onClick={copyOcrText}
                          disabled={!results.allText}
                          className="rounded-full px-4 h-9 shrink-0"
                          aria-label="Copy recognized text to the clipboard"
                        >
                          {copied ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : null}
                          {copied ? 'Copied' : 'Copy Text'}
                        </Button>
                      </div>
                      {results.allText ? (
                        <details>
                          <summary className="cursor-pointer select-none text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground">
                            Quick preview of the recognized text
                          </summary>
                          <div className="mt-1.5 max-h-40 overflow-y-auto overscroll-contain rounded border border-border/40 bg-card p-2 text-[11px] leading-relaxed text-foreground/80 whitespace-pre-wrap break-words">
                            {results.allText.length > 4000 ? `${results.allText.slice(0, 4000)}…` : results.allText}
                          </div>
                        </details>
                      ) : null}
                    </div>

                    {/* Downloads */}
                    <div className="space-y-2 pt-2 border-t border-primary/20">
                      {results.pdf && (
                        <div className="flex items-center gap-3 rounded-lg border border-border/60 bg-background/60 p-3">
                          <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                            <FileText className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-foreground truncate">Searchable PDF</div>
                            <div className="text-[11px] text-muted-foreground truncate">{results.pdf.name} · {formatBytes(results.pdf.size)}</div>
                          </div>
                          <Button
                            onClick={() => triggerDownload(results.pdf!.bytes, results.pdf!.name, 'application/pdf')}
                            className="rounded-full px-5 h-10 shrink-0 bg-primary hover:bg-primary/90 text-primary-foreground"
                            aria-label={`Download ${results.pdf.name}`}
                          >
                            <Download className="h-4 w-4" /> Download
                          </Button>
                        </div>
                      )}
                      {results.txt && (
                        <div className="flex items-center gap-3 rounded-lg border border-border/60 bg-background/60 p-3">
                          <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400 shrink-0">
                            <FileDown className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-foreground truncate">Plain text</div>
                            <div className="text-[11px] text-muted-foreground truncate">{results.txt.name} · {formatBytes(results.txt.size)}</div>
                          </div>
                          <Button
                            onClick={() => triggerDownload(results.txt!.bytes, results.txt!.name, 'text/plain;charset=utf-8')}
                            className="rounded-full px-5 h-10 shrink-0 bg-primary hover:bg-primary/90 text-primary-foreground"
                            aria-label={`Download ${results.txt.name}`}
                          >
                            <Download className="h-4 w-4" /> Download
                          </Button>
                        </div>
                      )}
                      {results.editable && results.pdf && (
                        <div className="flex items-center gap-3 rounded-lg border border-border/60 bg-background/60 p-3">
                          <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                            <FileText className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-foreground truncate">Editable PDF (text only)</div>
                            <div className="text-[11px] text-muted-foreground truncate">{results.editable.name} · {formatBytes(results.editable.size)}</div>
                          </div>
                          <Button
                            onClick={() => { const ed = results.editable; if (ed) triggerDownload(ed.bytes, ed.name, 'application/pdf'); }}
                            className="rounded-full px-5 h-10 shrink-0 bg-primary hover:bg-primary/90 text-primary-foreground"
                            aria-label={`Download ${results.editable.name}`}
                          >
                            <Download className="h-4 w-4" /> Download
                          </Button>
                        </div>
                      )}
                      {results.zip && (
                        <div className="flex items-center gap-3 rounded-lg border border-border/60 bg-background/60 p-3">
                          <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-500 shrink-0">
                            <Package className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-foreground truncate">Both files (ZIP)</div>
                            <div className="text-[11px] text-muted-foreground truncate">{results.zip.name} · {formatBytes(results.zip.size)}</div>
                          </div>
                          <Button
                            onClick={() => triggerDownload(results.zip!.bytes, results.zip!.name, 'application/zip')}
                            className="rounded-full px-5 h-10 shrink-0 bg-primary hover:bg-primary/90 text-primary-foreground"
                            aria-label={`Download ${results.zip.name}`}
                          >
                            <Download className="h-4 w-4" /> Download
                          </Button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button variant="outline" onClick={handleReset} className="rounded-full px-5 py-2.5 h-auto">
                        <RotateCw className="h-3.5 w-3.5" /> Clear / start over
                      </Button>
                      <a href="/" className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4">Back to home</a>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/pdf-ocr/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .compressor-workspace > div > div:first-child,
                    .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    *::-webkit-scrollbar, html::-webkit-scrollbar, body::-webkit-scrollbar, main::-webkit-scrollbar, .compressor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    .compressor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    @media (max-width: 1023px) {
                      .pdf-mobile-drawer aside {
                        position: fixed !important; top: 57px !important; right: 0 !important; left: auto !important; bottom: auto !important;
                        width: min(85vw, 360px) !important; height: calc(100dvh - 57px) !important; max-height: calc(100dvh - 57px) !important;
                        border-top: 0 !important; border-left: 1px solid rgba(0, 0, 0, 0.12) !important; z-index: 190 !important;
                        transform: translateX(105%) !important; transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                        will-change: transform !important; box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                      }
                      .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                      .pdf-mobile-drawer.drawer-open .pdf-drawer-back { visibility: hidden !important; }
                      .pdf-mobile-drawer aside > div:first-child { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                      .pdf-drawer-backdrop { animation: pdfBackdropIn 0.15s ease both; will-change: opacity; }
                    }
                    @keyframes pdfBackdropIn { from { opacity: 0; } to { opacity: 1; } }
                  `}</style>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    multiple={false}
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Recognize Text (OCR)"
                    icon={<ScanLine className="h-5 w-5" />}
                    leftPaneExtras={shortcuts.button}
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
                    infoText="Runs in your browser — page images stay untouched."
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to rounded-none! border-0"
                    actionLabel="Recognize Text"
                    onAction={runOcr}
                    isProcessing={isProcessing}
                    actionDisabled={actionDisabled}
                    actionHint={
                      pageCount > 0
                        ? `${scanCount} of ${pageCount} pages will be scanned.`
                        : undefined
                    }
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto">
                        {/* Live page preview — the blue stage shows ONLY the page
                            canvas + vertical thumbnail rail. File info, page
                            navigation and progress live in the right sidebar. */}
                        <div className="flex-1 min-h-[280px]">
                          <PdfPagePreview
                            file={originalFile}
                            pageNum={previewPage}
                            onPageChange={handlePreviewPageChange}
                            nav={false}
                            caption={false}
                            hint={null}
                            ariaLabel="Page preview of the PDF"
                          />
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="flex flex-col h-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-4">
                        {/* LIVE OCR PROGRESS + CANCEL — only while recognizing */}
                        {isProcessing && (
                          <div className="rounded-lg border border-primary/40 bg-primary/5 p-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-foreground truncate">
                                {(statusText || 'Working…').replace(/…$/, '')}
                              </span>
                              <span className="text-xs font-bold text-primary tabular-nums shrink-0">{Math.round(progress)}%</span>
                            </div>
                            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-primary/15">
                              <div
                                className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
                                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={cancelOcr}
                              className="mt-2.5 inline-flex h-9 w-full items-center justify-center rounded-lg border border-border bg-card text-xs font-bold text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
                            >
                              Cancel
                            </button>
                            <p className="mt-1.5 text-[11px] text-muted-foreground text-center leading-snug">
                              Keep this tab open — OCR runs locally.
                            </p>
                          </div>
                        )}

                        {/* PAGE — stepper 100% synced with the stage thumbnail rail */}
                        <div>
                          <div className="text-xs font-bold text-foreground uppercase tracking-wide mb-2">Page</div>
                          <PdfSettingsPageNav
                            page={previewPage}
                            numPages={pageCount > 0 ? pageCount : null}
                            onPageChange={handlePreviewPageChange}
                            disabled={isProcessing}
                          />
                          <div className="mt-2 text-[11px] text-muted-foreground tabular-nums leading-snug">
                            {formatBytes(originalFile.size)} • {pageCount} page{pageCount === 1 ? '' : 's'}
                          </div>
                          {textProbe && pageCount > 0 ? (
                            <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-muted-foreground leading-snug">
                              {textProbe.found > 0 ? (
                                <FileText className="h-3.5 w-3.5 shrink-0 mt-px" />
                              ) : (
                                <ScanLine className="h-3.5 w-3.5 shrink-0 mt-px" />
                              )}
                              <span>
                                {textProbe.found > 0
                                  ? `${textProbe.found} text page${textProbe.found === 1 ? '' : 's'} detected`
                                  : `${textProbe.total} scanned page${textProbe.total === 1 ? '' : 's'} ready for OCR`}
                                {textProbe.probed > 0 && textProbe.probed < textProbe.total
                                  ? ` — first ${textProbe.probed} pages checked`
                                  : ''}
                              </span>
                            </p>
                          ) : null}
                          {pageCount <= 0 && error ? (
                            <p className="text-[11px] text-red-500 leading-snug mt-2" role="alert">{error}</p>
                          ) : null}
                        </div>

                        {/* LANGUAGE */}
                        <div>
                          <div className="text-xs font-bold text-foreground uppercase tracking-wide mb-0.5">Language</div>
                          <p className="text-[11px] text-muted-foreground mb-2">The language printed in your PDF.</p>
                          <Select value={lang} onValueChange={(v) => setLang(v)}>
                            <SelectTrigger id="ocr-lang" aria-label="OCR language" className="w-full h-10 text-sm">
                              <SelectValue placeholder="English" />
                            </SelectTrigger>
                            <SelectContent>
                              {LANGUAGES.map((l) => (
                                <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <p className="text-[11px] text-muted-foreground mt-1.5 leading-snug">
                            First run downloads a language file (then cached).
                          </p>
                        </div>

                        {/* SCAN DETAIL (DPI) */}
                        <div>
                          <div className="text-xs font-bold text-foreground uppercase tracking-wide mb-2">Scan detail</div>
                          <OcrPillGroup<'150' | '200' | '300' | '400'>
                            value={ocrDpi}
                            onChange={(v) => setOcrDpi(v)}
                            options={DPI_OPTIONS.map((d) => ({ value: d, label: `${d} DPI` }))}
                            ariaLabel="Scan detail in DPI"
                          />
                          <p className="text-[11px] text-muted-foreground mt-1.5 leading-snug">
                            200 DPI for most scans; 300 for small print.
                          </p>
                        </div>

                        {/* PAGES */}
                        <div>
                          <div className="text-xs font-bold text-foreground uppercase tracking-wide mb-2">Pages</div>
                          <OcrPillGroup<'all' | 'custom'>
                            value={pagesMode}
                            onChange={(v) => setPagesMode(v)}
                            options={[
                              { value: 'all', label: 'All pages' },
                              { value: 'custom', label: 'Custom range' },
                            ]}
                            ariaLabel="Page range"
                          />
                          {pagesMode === 'custom' && (
                            <div className="mt-2">
                              <Input
                                id="ocr-pages"
                                value={pages}
                                onChange={(e) => setPages(e.target.value)}
                                placeholder={pageCount > 0 ? `Like 1-5, 8 (this PDF has ${pageCount} pages)` : 'Like 1-5, 8'}
                                className="h-10 text-sm"
                                inputMode="numeric"
                                aria-label="Pages to scan, like 1-5, 8"
                              />
                              {pages.trim() && pageCount > 0 && (
                                <p className={'text-[11px] mt-1 ' + (pagesValid ? 'text-muted-foreground' : 'text-red-500')} role={pagesValid ? undefined : 'alert'}>
                                  {pagesValid
                                    ? `${scanCount} page${scanCount === 1 ? '' : 's'} will be scanned; ${pageCount - scanCount} stay untouched.`
                                    : `Invalid page range — this PDF has ${pageCount} pages.`}
                                </p>
                              )}
                            </div>
                          )}
                        </div>

                        {/* SKIP PAGES WITH TEXT */}
                        <div>
                          <label
                            htmlFor="ocr-skip"
                            className="flex items-start gap-2.5 cursor-pointer rounded-lg border border-border/40 px-3 py-2.5 hover:bg-muted/40 transition-colors"
                          >
                            <Checkbox
                              id="ocr-skip"
                              checked={skipTextPages && !forceOcr}
                              disabled={forceOcr}
                              onCheckedChange={(v) => setSkipTextPages(v === true)}
                              className="mt-0.5"
                              aria-label="Skip pages that already have text"
                            />
                            <span>
                              <span className="block text-xs font-bold text-foreground uppercase tracking-wide">Skip pages that already have text</span>
                              <span className="block text-[11px] text-muted-foreground leading-snug mt-0.5">
                                {forceOcr ? 'Off — Force OCR is reading every page.' : 'Only scanned photo pages get OCR.'}
                              </span>
                            </span>
                          </label>
                        </div>

                        {/* FORCE OCR */}
                        <div>
                          <label
                            htmlFor="ocr-force"
                            className="flex items-start gap-2.5 cursor-pointer rounded-lg border border-border/40 px-3 py-2.5 hover:bg-muted/40 transition-colors"
                          >
                            <Checkbox
                              id="ocr-force"
                              checked={forceOcr}
                              onCheckedChange={(v) => setForceOcr(v === true)}
                              className="mt-0.5"
                              aria-label="Force OCR on pages that already have text"
                            />
                            <span>
                              <span className="block text-xs font-bold text-foreground uppercase tracking-wide">Force OCR</span>
                              <span className="block text-[11px] text-muted-foreground leading-snug mt-0.5">
                                Read every page, even ones with a text layer.
                              </span>
                            </span>
                          </label>
                        </div>

                        {/* OUTPUT */}
                        <div>
                          <div className="text-xs font-bold text-foreground uppercase tracking-wide mb-0.5">Output</div>
                          <p className="text-[11px] text-muted-foreground mb-2">What to save when OCR finishes.</p>
                          <OcrPillGroup<OutputMode>
                            value={outputMode}
                            onChange={(v) => setOutputMode(v)}
                            options={[
                              { value: 'pdf', label: 'Searchable PDF' },
                              { value: 'txt', label: 'Plain text (.txt)' },
                              { value: 'zip', label: 'Both files (ZIP)' },
                              { value: 'editable', label: 'Editable PDF (text only)' },
                            ]}
                            ariaLabel="Output format"
                          />
                          <p className="text-[11px] text-muted-foreground mt-1.5 leading-snug">
                            Searchable PDF keeps the page image and adds invisible text.
                          </p>
                          {outputMode === 'editable' && (
                            <p className="text-[11px] text-muted-foreground mt-1.5 leading-snug">
                              Visible text, no page images.
                            </p>
                          )}
                        </div>

                      </div>
                    }
                  />
                  {/* ── Mobile-only settings drawer controls (desktop lg+ uses inline sidebar) ── */}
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
                    className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-lg active:scale-95 transition-transform"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
                    Settings
                  </button>
                  {shortcuts.modal}
                </div>
              </div>
            )}
          </div>
        </section>

        {!originalFile && (
          <>
            {/* SECTION: FEATURES — unified ToolLanding kit */}
            <FeatureList title="The Best Free PDF OCR" features={FEATURE_CARDS} band="light" />

            {/* SECTION: HOW IT WORKS — unified ToolLanding kit */}
            <HowItWorksSteps title="Three Steps to Searchable" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

            {/* SECTION: USE CASES — unified ToolLanding kit */}
            <UseCaseList title="Who Runs OCR on PDFs?" useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
          </>
        )}

        {/* SECTION: FAQ — unified ToolLanding kit */}
        {/* SECTION: DEEP GUIDE — six-part capability block, sits ABOVE the FAQ (guide/FAQ/More-Tools untouched) */}
        <ToolDeepGuide content={PDF_DEEP_GUIDE['/pdf-ocr/']} />

        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Make Your PDF Searchable?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Six languages, page ranges, text or PDF output. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <ScanLine className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/pdf-grayscale/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Grayscale</a>{' · '}
              <a href="/pdf-image-extract/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Image Extract</a>
            </div>
          </div>
        </section>

        {!originalFile && <RelatedPdfTools currentHref="/pdf-ocr/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
