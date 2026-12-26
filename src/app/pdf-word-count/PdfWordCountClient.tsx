'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
/**
 * PDF Word Count — count words and characters per page, totals, reports.
 * PDFCraft parity: core.word-count (Word and character count).
 *
 * 100% browser-based: pdf.js extracts each page's text, the counts run in
 * plain JS, the report downloads are generated as Blob files. The PDF is
 * never uploaded anywhere.
 */

import { useState, useCallback, useRef, useEffect, useMemo, type RefObject } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import { usePdfDesktopShortcuts } from '@/hooks/use-pdf-desktop-shortcuts';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfPagePreview from '@/components/shared/PdfPagePreview';
import {
  PdfSettingsSection,
  PdfSettingsPageNav,
} from '@/components/shared/pdf-settings-controls';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
import {
  Shield,
  Settings2,
  FileDown,
  ArrowRight,
  MousePointerClick,
  FileText,
  Hash,
  CheckCircle2,
  Copy,
  Table2,
  ScanLine,
  Loader2,
  ChevronDown,
  ChevronRight,
} from '@/components/shared/sprite-icons';
import { loadPdfjs } from '@/lib/pdfjs';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Data ────────────────────────────────────────────────────────────────────

type PageRow = {
  page: number;
  words: number;
  charsNoSpaces: number;
  charsWithSpaces: number;
  empty: boolean;
};

type CountResult = {
  rows: PageRow[];
  totalWords: number;
  totalCharsNoSpaces: number;
  totalCharsWithSpaces: number;
  sentences: number;
  paragraphs: number;
  readingSec: number;
  speakingSec: number;
  keywords: { word: string; count: number; pct: number }[];
  fullText: string;
  pagesCounted: number;
  emptyPages: number;
  fileName: string;
};

const FEATURE_CARDS = [
  { icon: Hash, title: 'Words and Characters', desc: 'Every page is counted separately: words, characters without spaces, and characters with spaces. A totals row rolls the whole document up.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Table2, title: 'Per-Page Table', desc: 'A clean table shows every page with its counts. Scroll through long documents and spot thin or empty pages at a glance.', color: 'from-primary to-primary' },
  { icon: ScanLine, title: 'Count Only Some Pages', desc: 'Type a range like 1-3, 5 to count only those pages. Great for chapters, contracts, or a single section of a big report.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Counting runs inside your browser with pdf.js. Your PDF is never uploaded, stored, or tracked. Free forever.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Writers and Students', desc: 'Check that an essay, thesis, or article hits its word target before you submit it.' },
  { icon: Hash, name: 'Translation Quotes', desc: 'Translators price work per word. Get an exact count per page and for the whole document in seconds.' },
  { icon: Table2, name: 'Editors and Reviewers', desc: 'See which chapters or sections are long or short, and flag image-only pages that need an OCR pass.' },
  { icon: ScanLine, name: 'Scanned Documents', desc: 'Pages that say "Image-only or empty" are scans without a text layer — a hint that you need OCR first.' },
  { icon: Copy, name: 'Content Reports', desc: 'Download a TXT or CSV report for your records, a client, or a content audit spreadsheet.' },
  { icon: Shield, name: 'Confidential Files', desc: 'NDAs, contracts, medical records — files that must never leave your device are safe here.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Select Your PDF', desc: 'Click the upload area or drag a PDF in. The page count appears right away.' },
  { icon: Settings2, title: '2. Pick Pages (Optional)', desc: 'Leave "All pages" or type a range like 1-3, 5. Pages with no text are flagged.' },
  { icon: FileDown, title: '3. Count and Report', desc: 'Click "Count Words". See totals and the per-page table, then copy them or download a TXT or CSV report.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF word counter free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Count one PDF or a hundred — same free price forever.' },
  { q: 'How does the word counter count words?', a: 'It reads each page\'s text with pdf.js inside your browser, splits the text on spaces and line breaks, and counts the pieces. It also counts characters with and without spaces. Nothing is sent to a server.' },
  { q: 'Why does a page say "Image-only or empty"?', a: 'That page has no extractable text. Scanned pages are pictures of text rather than real text, so there is nothing to count unless the PDF has an OCR text layer.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Counting runs in your browser. The PDF is never uploaded, stored, or tracked.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatNum(n: number): string {
  return n.toLocaleString('en-US');
}

/** Parse a page-range string like "1-3, 5, 8-10" into a sorted page list. */
function parsePageRange(input: string, pageCount: number): number[] | null {
  const trimmed = input.trim();
  if (!trimmed) return null; // all pages
  const pages = new Set<number>();
  for (const part of trimmed.split(/[,\s]+/)) {
    if (!part) continue;
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) return null;
    const a = parseInt(m[1], 10);
    const b = m[2] ? parseInt(m[2], 10) : a;
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < a) return null;
    for (let p = a; p <= b; p += 1) {
      if (p >= 1 && p <= pageCount) pages.add(p);
    }
  }
  if (pages.size === 0) return null;
  return Array.from(pages).sort((x, y) => x - y);
}

/** Normalize extracted page text before counting (spaces, zero-widths, hyphen breaks). */
function normalizePageText(raw: string): string {
  let t = raw.replace(/\r\n?/g, '\n');
  t = t.replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, ' '); // unicode spaces → space
  t = t.replace(/[\u200B-\u200D\uFEFF]/g, '');                     // zero-widths out
  t = t.replace(/(\p{L})[-\u2010-\u2015]\n(?=\p{L})/gu, '$1');      // rejoin docu-\nment
  return t;
}

function isStandaloneNumber(w: string): boolean {
  return /^[+-]?\d+(?:[.,]\d+)?%?$/.test(w);
}

function pageWords(text: string, ignoreNumbers: boolean): string[] {
  const collapsed = text.replace(/\s+/g, ' ').trim();
  if (collapsed.length === 0) return [];
  const words = collapsed.split(' ').filter((w) => w.length > 0);
  return ignoreNumbers ? words.filter((w) => !isStandaloneNumber(w)) : words;
}

function countParagraphs(fullText: string): number {
  const blocks = fullText.split(/\n\s*\n+/).map((s) => s.trim()).filter(Boolean);
  if (blocks.length > 1) return blocks.length;
  // PDFs rarely keep blank lines: a paragraph break = sentence end + newline.
  // Safari/WebKit-safe linear regex — NO lookbehind (unsupported on older
  // iOS Safari and JSC builds).
  const parts = fullText.split(/[.!?]+\s*\n\s*/).map((s) => s.trim()).filter(Boolean);
  return Math.max(parts.length, fullText.trim().length > 0 ? 1 : 0);
}

function formatDuration(sec: number): string {
  if (sec <= 0) return '0 sec';
  if (sec < 60) return `${sec} sec`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s === 0 ? `${m} min` : `${m} min ${s} sec`;
}

const STOP_WORDS = new Set(['a','an','and','are','as','at','be','been','being','but','by','can','could','did','do','does','for','from','had','has','have','he','her','his','how','i','if','in','into','is','it','its','may','might','must','my','no','not','of','on','or','our','she','should','so','some','such','than','that','the','their','them','then','there','these','they','this','those','to','up','was','we','were','what','when','where','which','while','who','why','will','with','would','you','your']);

function buildKeywords(fullText: string, includeStop: boolean, totalWords: number, ignoreNumbers: boolean): { word: string; count: number; pct: number }[] {
  if (!fullText.trim()) return [];
  const freq = new Map<string, number>();
  for (const raw of fullText.toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
    const w = raw;
    if (w.length < 2) continue;
    if (ignoreNumbers && /^\d+([.,]\d+)?$/.test(w)) continue;
    if (!includeStop && STOP_WORDS.has(w)) continue;
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([word, count]) => ({ word, count, pct: totalWords > 0 ? (count / totalWords) * 100 : 0 }));
}

// FIX 3: RFC-4180 CSV escaping + spreadsheet formula-injection guard. Every
// cell is double-quoted (internal " doubled) and any cell that could parse as
// a formula (=, +, -, @, tab, CR) is neutralized with a leading apostrophe.
function csvCell(v: string | number): string {
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

function downloadTextFile(text: string, name: string, mime: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function PdfWordCountClient() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [rangeScope, setRangeScope] = useState<'all' | 'custom'>('all');
  const [rangeInput, setRangeInput] = useState('');
  const [includeStopWords, setIncludeStopWords] = useState<boolean>(false);
  const [showPerPage, setShowPerPage] = useState(true);
  const [showKeywords, setShowKeywords] = useState(false);
  // FEATURE 3: custom reading speed + exclude-standalone-numbers toggle.
  const [readingWpm, setReadingWpm] = useState(225);
  const [ignoreNumbers, setIgnoreNumbers] = useState(false);
  // FEATURE 1: per-page filter pill (only shown when empty pages exist).
  const [emptyFilter, setEmptyFilter] = useState<'all' | 'text' | 'empty'>('all');
  const [copiedText, setCopiedText] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<CountResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [previewPage, setPreviewPage] = useState(1);
  const [pageSizePt, setPageSizePt] = useState<{ w: number; h: number } | null>(null);

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null) as RefObject<HTMLInputElement>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const docRef = useRef<any>(null);
  const countSeqRef = useRef(0);
  // FIX 2: upload race guard — a second PDF chosen while the first parses
  // invalidates the stale async load, which then discards itself.
  const loadSeqRef = useRef(0);

  const openSettingsNow = useCallback(() => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    setSettingsOpen(true);
  }, []);
  const closeSettingsNow = useCallback(() => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    setSettingsOpen(false);
  }, []);

  // Range validation state
  const rangeValid =
    rangeScope === 'all' ||
    (rangeInput.trim().length > 0 && parsePageRange(rangeInput, Math.max(pageCount, 1)) !== null);
  const rangeError =
    rangeScope === 'custom' && !rangeValid && rangeInput.trim().length > 0
      ? pageCount > 0
        ? `Invalid page range — this PDF has ${pageCount} page${pageCount === 1 ? '' : 's'}.`
        : 'Enter valid page numbers like 1-3, 5.'
      : null;

  // ─── Upload handling ───────────────────────────────────────────────────────
  const loadFile = useCallback(async (f: File) => {
    setError(null);
    const sizeErr = pdfSizeRejection(f.size, f.name);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    // FIX 2: MIME OR extension — mobile pickers and blob URLs frequently
    // hand over PDFs with an empty f.type or a missing .pdf suffix.
    if (!(f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'))) {
      setError('Not a PDF — choose a .pdf file.');
      return;
    }
    const seq = ++loadSeqRef.current;
    try {
      countSeqRef.current += 1; // invalidate any in-flight count before tearing down the old doc
      if (docRef.current) { try { await docRef.current.destroy(); } catch { /* ignore */ } docRef.current = null; }
      const buf = await f.arrayBuffer();
      if (seq !== loadSeqRef.current) return; // a newer upload superseded this one
      const pdfjsLib = await loadPdfjs();
      const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true }).promise;
      if (seq !== loadSeqRef.current) {
        try { await (doc as unknown as { destroy: () => Promise<void> }).destroy(); } catch { /* ignore */ }
        return;
      }
      docRef.current = doc;
      setFile(f);
      setPageCount(doc.numPages);
      setResult(null);
      setRangeInput('');
      setRangeScope('all');
      setEmptyFilter('all');
    } catch {
      if (seq !== loadSeqRef.current) return;
      setError('Could not open PDF — damaged or password-protected.');
      setFile(null);
      setPageCount(0);
      docRef.current = null;
    }
  }, []);

  const [dragOver, setDragOver] = useState(false);
  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer?.files?.[0];
    if (f) void loadFile(f);
  }, [loadFile]);

  const onDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const onFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) void loadFile(f);
    e.target.value = '';
  }, [loadFile]);

  // ─── Engine: extract text and count ────────────────────────────────────────
  const runCount = useCallback(async () => {
    const doc = docRef.current;
    if (!file || !doc) return;
    const total = doc.numPages;
    let targets: number[] | null = null;
    if (rangeScope === 'custom') {
      targets = parsePageRange(rangeInput, total);
      if (!targets) return; // rangeError already shown by validation
    }
    const seq = ++countSeqRef.current;
    setError(null);
    setIsProcessing(true);
    setResult(null);
    setProgress(5);
    try {
      const rows: PageRow[] = [];
      const parts: string[] = [];
      let totalWords = 0, totalCharsNoSpaces = 0, totalCharsWithSpaces = 0, emptyPages = 0;
      const list = targets ?? Array.from({ length: total }, (_, i) => i + 1);
      for (let idx = 0; idx < list.length; idx += 1) {
        if (seq !== countSeqRef.current) return; // stale run — a newer count started
        const p = list[idx];
        const page = await doc.getPage(p);
        const content = await page.getTextContent();
        // FIX 1: pdf.js splits adjacent words / table columns into separate
        // text items with no trailing whitespace. Track each item's transform
        // position and advance width, and synthesize the missing space or
        // line break between neighbours so "Hello"+"World" never fuses into
        // "HelloWorld" and word counts never undercount.
        let text = '';
        let prevTy: number | null = null;
        let prevRight: number | null = null;
        let prevH = 0;
        for (const item of content.items) {
          const it = item as { str?: string; hasEOL?: boolean; width?: number; height?: number; transform?: number[] };
          const s = typeof it.str === 'string' ? it.str : '';
          const tr = Array.isArray(it.transform) && it.transform.length >= 6 ? it.transform : [1, 0, 0, 1, 0, 0];
          const tx = tr[4] ?? 0;
          const ty = tr[5] ?? 0;
          const h = Math.hypot(tr[2] ?? 0, tr[3] ?? 0) || it.height || 10;
          const w = typeof it.width === 'number' && Number.isFinite(it.width) ? it.width : 0;
          if (s.length > 0) {
            if (prevTy !== null) {
              if (Math.abs(ty - prevTy) > Math.max(prevH, h) * 0.45) {
                if (!text.endsWith('\n')) text += '\n';
              } else if (
                prevRight !== null &&
                tx - prevRight > Math.max(prevH, h) * 0.16 &&
                !/\s$/.test(text) &&
                !/^\s/.test(s)
              ) {
                text += ' ';
              }
            }
            text += s;
            if (it.hasEOL) text += '\n';
          }
          prevTy = ty;
          prevH = h;
          prevRight = tx + w;
        }
        const norm = normalizePageText(text);
        parts.push(norm);
        const words = pageWords(norm, ignoreNumbers);
        const charsWithSpaces = norm.replace(/\n/g, '').length;
        const charsNoSpaces = norm.replace(/\s/g, '').length;
        const empty = words.length === 0;
        if (empty) emptyPages += 1;
        totalWords += words.length;
        totalCharsNoSpaces += charsNoSpaces;
        totalCharsWithSpaces += charsWithSpaces;
        rows.push({ page: p, words: words.length, charsNoSpaces, charsWithSpaces, empty });
        try { page.cleanup(); } catch { /* ignore */ }
        setProgress(5 + Math.round(((idx + 1) / list.length) * 90));
        if (idx % 3 === 0) await new Promise((r) => setTimeout(r, 0));
      }
      if (seq !== countSeqRef.current) return;
      const fullText = parts.join('\n\n');
      // FIX 4: Safari/WebKit-safe sentence counting — linear regex instead of
      // the lookbehind form older iOS Safari cannot compile.
      const sentences = fullText.split(/[.!?]+(?:\s+|$)/).map((s) => s.trim()).filter((s) => /\p{L}|\p{N}/u.test(s)).length;
      setResult({
        rows, totalWords, totalCharsNoSpaces, totalCharsWithSpaces,
        sentences, paragraphs: countParagraphs(fullText),
        readingSec: Math.round((totalWords / Math.max(50, Math.min(1000, readingWpm))) * 60),
        speakingSec: Math.round((totalWords / 130) * 60),
        keywords: buildKeywords(fullText, includeStopWords, totalWords, ignoreNumbers),
        fullText, pagesCounted: list.length, emptyPages, fileName: file.name,
      });
      setProgress(100);
    } catch (err) {
      if (seq === countSeqRef.current) setError(err instanceof Error ? err.message : 'Something went wrong while counting. Try again.');
    } finally {
      if (seq === countSeqRef.current) { setIsProcessing(false); setProgress(0); }
    }
  }, [file, rangeScope, rangeInput, includeStopWords, ignoreNumbers, readingWpm]);

  // Auto-count on load; live recount when the scope/range/option changes.
  useEffect(() => {
    if (!file || !docRef.current || !rangeValid) return;
    if (rangeScope === 'custom' && rangeInput.trim().length === 0) return;
    if (rangeScope === 'custom') {
      const t = window.setTimeout(() => { void runCount(); }, 700);
      return () => window.clearTimeout(t);
    }
    void runCount();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, rangeScope, rangeInput, rangeValid, ignoreNumbers]);

  // FEATURE 3: changing the custom WPM re-derives the reading time instantly
  // from the stored total — the PDF itself is never re-parsed.
  useEffect(() => {
    setResult((r) => (r ? { ...r, readingSec: Math.round((r.totalWords / Math.max(50, Math.min(1000, readingWpm))) * 60) } : r));
  }, [readingWpm]);

  // Top keywords — recomputed live so the stop-word / numbers toggles are instant.
  const keywords = useMemo(
    () => (result ? buildKeywords(result.fullText, includeStopWords, result.totalWords, ignoreNumbers) : []),
    [result, includeStopWords, ignoreNumbers],
  );

  // ─── Reports ─────────────────────────────────────────────────────────────
  const totalsLine = useCallback((r: CountResult, wpm: number) => {
    return [
      `PDF word count — ${r.fileName}`,
      `Pages counted: ${r.pagesCounted}${r.emptyPages > 0 ? ` (${r.emptyPages} image-only or empty)` : ''}`,
      `Total words: ${r.totalWords}`,
      `Characters (with spaces): ${r.totalCharsWithSpaces}`,
      `Characters (no spaces): ${r.totalCharsNoSpaces}`,
      `Sentences: ${r.sentences}`,
      `Paragraphs: ${r.paragraphs}`,
      `Estimated reading time (@ ${Math.max(50, Math.min(1000, wpm))} wpm): ${formatDuration(r.readingSec)}`,
      `Estimated speaking time (@ 130 wpm): ${formatDuration(r.speakingSec)}`,
    ].join('\n');
  }, []);

  const handleCopy = useCallback(async () => {
    if (!result) return;
    const text = totalsLine(result, readingWpm);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      downloadTextFile(text, 'pdf-word-count.txt', 'text/plain');
    }
  }, [result, totalsLine, readingWpm]);

  // FEATURE 2: copy the full normalized extracted text of the counted range.
  const handleCopyText = useCallback(async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.fullText);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      downloadTextFile(result.fullText, 'pdf-extracted-text.txt', 'text/plain');
    }
  }, [result]);

  const handleTxt = useCallback(() => {
    if (!result) return;
    const lines = [totalsLine(result, readingWpm), '', 'Per page:'];
    for (const row of result.rows) {
      lines.push(
        row.empty
          ? `Page ${row.page}: image-only or empty`
          : `Page ${row.page}: ${row.words} words · ${row.charsNoSpaces} characters`,
      );
    }
    lines.push('', 'Top keywords:');
    if (keywords.length === 0) {
      lines.push('No keywords — page text is too short.');
    } else {
      keywords.forEach((kw, i) => {
        lines.push(`${i + 1}. ${kw.word} — ${kw.count} (${kw.pct.toFixed(1)}%)`);
      });
    }
    downloadTextFile(lines.join('\n'), 'pdf-word-count.txt', 'text/plain');
  }, [result, totalsLine, keywords, readingWpm]);

  const handleCsv = useCallback(() => {
    if (!result) return;
    // FIX 3: every cell goes through csvCell — RFC-4180 quoting plus formula
    // injection guard (=, +, -, @, tab, CR get a leading apostrophe).
    const lines = [
      ['page', 'words', 'characters_no_spaces', 'characters_with_spaces', 'note'].map(csvCell).join(','),
    ];
    for (const row of result.rows) {
      lines.push([
        row.page,
        row.words,
        row.charsNoSpaces,
        row.charsWithSpaces,
        row.empty ? 'image-only or empty' : '',
      ].map(csvCell).join(','));
    }
    const note = result.emptyPages > 0 ? `image-only pages: ${result.emptyPages}` : '';
    lines.push([
      'TOTAL', result.totalWords, result.totalCharsNoSpaces, result.totalCharsWithSpaces, note,
    ].map(csvCell).join(','));
    downloadTextFile(lines.join('\n'), 'pdf-word-count.csv', 'text/csv');
  }, [result]);

  // FEATURE 2: machine-readable JSON report (schema mirrors the UI totals).
  const handleJson = useCallback(() => {
    if (!result) return;
    const payload = {
      fileName: result.fileName,
      generatedAt: new Date().toISOString(),
      pagesCounted: result.pagesCounted,
      emptyPages: result.emptyPages,
      totals: {
        words: result.totalWords,
        charactersWithSpaces: result.totalCharsWithSpaces,
        charactersNoSpaces: result.totalCharsNoSpaces,
        sentences: result.sentences,
        paragraphs: result.paragraphs,
      },
      times: {
        readingWpm: Math.max(50, Math.min(1000, readingWpm)),
        readingSeconds: result.readingSec,
        readingTime: formatDuration(result.readingSec),
        speakingWpm: 130,
        speakingSeconds: result.speakingSec,
        speakingTime: formatDuration(result.speakingSec),
      },
      keywords: keywords.map((k) => ({ word: k.word, count: k.count, pct: Math.round(k.pct * 100) / 100 })),
      perPage: result.rows.map((row) => ({
        page: row.page,
        words: row.words,
        charactersNoSpaces: row.charsNoSpaces,
        charactersWithSpaces: row.charsWithSpaces,
        empty: row.empty,
      })),
    };
    downloadTextFile(JSON.stringify(payload, null, 2), 'pdf-word-count.json', 'application/json');
  }, [result, readingWpm, keywords]);

  // ─── Desktop keyboard shortcuts (additive shared engine) ───
  // The count CTA exists (sidebar "Count Words" + Recount), so Ctrl/Cmd+S and
  // Ctrl/Cmd+Enter re-run it (runCount is idempotent and self-guarded). The
  // auto-count on upload stays untouched; no other handlers apply to this tool.
  const shortcuts = usePdfDesktopShortcuts({
    toolName: 'Count Words in PDF',
    handlers: {
      onSave: () => { void runCount(); },
    },
  });

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {!file && (
          <PdfToolHero
            icon={<Hash className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Word Count — Words & Characters per Page"
            tagline="Count words and characters in any PDF, page by page and in total. Count only some pages, flag image-only pages, then copy the totals or download a TXT or CSV report. 100% browser-based — the PDF is never uploaded."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className="px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0">
            {!file ? (
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4">
                <div className="w-full">
                  {/* ── UPLOAD DROPZONE (standard full-width pattern — same as all PDF tools) ── */}
                  <PdfUploadDropzone
                    fileInputRef={fileInputRef}
                    onDrop={onDrop}
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    onFileInput={onFileInput}
                    onPasteFile={(f) => void loadFile(f)}
                    dragOver={dragOver}
                    isProcessing={isProcessing}
                    error={error}
                  />
                </div>
              </div>
            ) : (
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/pdf-word-count/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 pdfwc-ws pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .pdfwc-ws button, .pdfwc-ws div, .pdfwc-ws canvas, .pdfwc-ws aside { border-radius: 0 !important; }
                    .pdfwc-ws { overflow: hidden !important; }
                    .pdfwc-ws aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .pdfwc-ws aside { overflow-y: auto !important; }
                    .pdfwc-ws [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    .pdfwc-ws *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    .pdfwc-ws * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    .pdfwc-ws .pdfwc-scroll::-webkit-scrollbar { display: block !important; width: 6px !important; height: 6px !important; }
                    .pdfwc-ws .pdfwc-scroll::-webkit-scrollbar-thumb { background: rgba(120,120,140,0.35); border-radius: 9999px; }
                    .pdfwc-ws .pdfwc-scroll { scrollbar-width: thin !important; scrollbar-color: rgba(120,120,140,0.45) transparent !important; -ms-overflow-style: auto !important; }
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
                      .pdf-drawer-backdrop { animation: pdfWcBackdropIn 0.15s ease both; will-change: opacity; }
                    }
                    @keyframes pdfWcBackdropIn { from { opacity: 0; } to { opacity: 1; } }
                    /* ── Scroll fix: pin the workspace to the viewport so BOTH
                       panes scroll internally instead of getting clipped.
                       Scoped to .pdfwc-ws only — every other tool untouched. ── */
                    .pdfwc-ws > .grid { height: calc(100dvh - 57px); grid-template-rows: minmax(0, 1fr); }
                    .pdfwc-ws aside > div:first-child { min-height: 0; }
                    @media (min-width: 1024px) {
                      /* Desktop: clean preview stage (canvas + thumbnail rail only);
                         the rendered page canvas scrolls inside the preview box. */
                      .pdfwc-ws > .grid > div:first-child > div:first-child { min-height: 0; }
                    }
                    @media (max-width: 1023px) {
                      /* Stacked layout: the whole left pane scrolls as one unit. */
                      .pdfwc-ws > .grid > div:first-child { min-height: 0 !important; overflow-y: auto; }
                      .pdf-mobile-drawer aside { overflow: hidden; }
                    }
                  `}</style>
                  <PdfToolWorkspace
                    title="Count Words in PDF"
                    icon={<Hash className="h-5 w-5" />}
                    leftPaneExtras={shortcuts.button}
                    infoText="Runs in your browser — the PDF is never uploaded."
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to rounded-none! border-0"
                    progress={isProcessing ? progress : null}
                    actionLabel="Count Words"
                    onAction={() => { void runCount(); }}
                    isProcessing={isProcessing}
                    actionDisabled={isProcessing || !file || !rangeValid}
                    actionHint={
                      !file
                        ? 'Select a PDF to start.'
                        : !rangeValid
                          ? 'Fix the page range to start.'
                          : `${pageCount} page${pageCount === 1 ? '' : 's'} · ${rangeScope === 'all' ? 'all pages' : rangeInput.trim()}`
                    }
                    leftPane={
                      file ? (
                        <div className="flex flex-col h-full w-full min-h-0">
                          {/* Live page preview — CLEAN stage, PDF canvas + vertical
                              thumbnail rail ONLY: no nav bar, no caption and no
                              file-info/range bar under it. Document info and the
                              all-pages/range scope live in the settings pane. */}
                          <div className="flex-1 min-h-[280px]">
                            <PdfPagePreview
                              file={file}
                              pageNum={previewPage}
                              onPageChange={setPreviewPage}
                              nav={false}
                              caption={false}
                              ariaLabel="Page preview of the PDF"
                              onRendered={(info) => setPageSizePt({ w: info.widthPt, h: info.heightPt })}
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full p-4">
                          <div className="w-full max-w-3xl">
                            <PdfUploadDropzone
                              fileInputRef={fileInputRef}
                              onDrop={onDrop}
                              onDragOver={onDragOver}
                              onDragLeave={onDragLeave}
                              onFileInput={onFileInput}
                              onPasteFile={(f) => void loadFile(f)}
                              dragOver={dragOver}
                              isProcessing={false}
                              error={error}
                              buttonLabel="Select PDF"
                              trustLineClassName="text-white/80"
                              subtitle="Your PDF never leaves your device. You can also paste from clipboard with Ctrl+V (Cmd+V on Mac)."
                            />
                          </div>
                        </div>
                      )
                    }
                    rightPane={
                      <div className="flex flex-col p-3 sm:p-4 gap-4">
                        {/* DOCUMENT — compact info line (moved off the preview
                            stage, same-to-same with the other PDF tools) */}
                        {file && (
                          <PdfSettingsSection>
                            <div className="flex items-center gap-2.5 min-w-0">
                              <FileText className="h-4 w-4 text-primary shrink-0" />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-foreground truncate" title={file.name}>
                                  {file.name}
                                </div>
                                <div className="text-[11px] text-muted-foreground tabular-nums truncate">
                                  {formatBytes(file.size)} • {pageCount} page{pageCount === 1 ? '' : 's'}
                                  {pageSizePt ? ` • ${Math.round(pageSizePt.w)} × ${Math.round(pageSizePt.h)} pt` : ''}
                                </div>
                              </div>
                            </div>
                          </PdfSettingsSection>
                        )}

                        {/* PAGE NAVIGATION — 100% synced with the thumbnail rail
                            on the stage; drives the exact same previewPage state. */}
                        <PdfSettingsSection label="Page Navigation">
                          <PdfSettingsPageNav
                            page={previewPage}
                            numPages={pageCount > 0 ? pageCount : null}
                            onPageChange={setPreviewPage}
                            disabled={pageCount <= 0}
                          />
                        </PdfSettingsSection>

                        {/* PAGES TO COUNT */}
                        <div>
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Pages to count</div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => { setRangeScope('all'); setRangeInput(''); }}
                              aria-pressed={rangeScope === 'all'}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                rangeScope === 'all'
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              All pages
                            </button>
                            <button
                              type="button"
                              onClick={() => setRangeScope('custom')}
                              aria-pressed={rangeScope === 'custom'}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                rangeScope === 'custom'
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Some pages
                            </button>
                          </div>
                        </div>

                        {rangeScope === 'custom' && (
                          <div>
                            <label htmlFor="pdfwc-range" className="block text-xs font-bold uppercase tracking-wide text-foreground mb-1">Page range</label>
                            <p className="text-[11px] text-muted-foreground mb-2">Pages to count, like 1-3, 5, 8-10.</p>
                            <Input
                              id="pdfwc-range"
                              type="text"
                              inputMode="numeric"
                              value={rangeInput}
                              onChange={(e) => setRangeInput(e.target.value)}
                              placeholder={pageCount > 0 ? `All ${pageCount} page${pageCount === 1 ? '' : 's'} — or type like 1-3, 5` : 'Type like 1-3, 5'}
                              className="h-10 text-sm"
                              aria-label="Pages to count"
                            />
                            {rangeError ? (
                              <p className="text-[11px] text-red-500 mt-1">{rangeError}</p>
                            ) : (
                              <p className="text-[11px] text-muted-foreground mt-1">
                                {pageCount > 0
                                  ? `Valid pages: 1 to ${pageCount}. Ranges and single pages can be mixed.`
                                  : 'Ranges and single pages can be mixed.'}
                              </p>
                            )}
                            <div className="mt-2">
                              <button
                                type="button"
                                onClick={() => setRangeInput(String(previewPage))}
                                className="inline-flex min-h-[32px] items-center rounded-full border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary/50"
                              >
                                Current Page Only
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => { void runCount(); }}
                              disabled={isProcessing}
                              className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
                            >
                              Recalculate Count
                              <ArrowRight className="h-4 w-4" />
                            </button>
                          </div>
                        )}

                        {/* FEATURE 3: count options — exclusions + custom WPM */}
                        <div>
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Count options</div>
                          <label className="flex items-center gap-2 mb-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={ignoreNumbers}
                              onChange={(e) => setIgnoreNumbers(e.target.checked)}
                              className="h-4 w-4 accent-[var(--primary)]"
                              aria-label="Exclude standalone numbers from the count"
                            />
                            <span className="text-xs font-medium text-foreground">Exclude standalone numbers</span>
                          </label>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-foreground shrink-0">Reading speed</span>
                            <Input
                              type="number"
                              min={50}
                              max={1000}
                              value={readingWpm}
                              onChange={(e) => {
                                const n = parseInt(e.target.value, 10);
                                setReadingWpm(Number.isFinite(n) ? Math.max(50, Math.min(1000, n)) : 225);
                              }}
                              className="h-9 w-24 text-xs tabular-nums"
                              aria-label="Custom reading speed in words per minute"
                            />
                            <span className="text-[11px] text-muted-foreground">WPM</span>
                          </div>
                        </div>

                        {isProcessing && (
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            Reading pages and counting words…
                          </div>
                        )}

                        {result && !isProcessing && (
                          <div className="space-y-3">
                            {/* Results header */}
                            <div>
                              <div className="flex items-baseline justify-between gap-2">
                                <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Results</div>
                                <div className="truncate text-[11px] text-muted-foreground" title={result.fileName}>{result.fileName}</div>
                              </div>
                              {result.totalWords === 0 && (
                                <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700">
                                  No selectable text found — this PDF appears to be a scanned image. Run OCR first, then count again.
                                </p>
                              )}
                            </div>

                            {/* Hero metric: total words */}
                            <div className="rounded-lg border border-primary/40 bg-primary/5 p-3">
                              <div className="text-[10px] uppercase text-muted-foreground">Total Words</div>
                              <div className="text-3xl font-bold tabular-nums text-primary">{formatNum(result.totalWords)}</div>
                            </div>

                            {/* Metrics grid */}
                            <div className="grid grid-cols-2 gap-2">
                              <div className="rounded-lg border border-border/60 bg-background/60 p-2.5">
                                <div className="text-[10px] uppercase text-muted-foreground">Chars (with spaces)</div>
                                <div className="text-sm font-bold tabular-nums">{formatNum(result.totalCharsWithSpaces)}</div>
                              </div>
                              <div className="rounded-lg border border-border/60 bg-background/60 p-2.5">
                                <div className="text-[10px] uppercase text-muted-foreground">Chars (no spaces)</div>
                                <div className="text-sm font-bold tabular-nums">{formatNum(result.totalCharsNoSpaces)}</div>
                              </div>
                              <div className="rounded-lg border border-border/60 bg-background/60 p-2.5">
                                <div className="text-[10px] uppercase text-muted-foreground">Sentences</div>
                                <div className="text-sm font-bold tabular-nums">{formatNum(result.sentences)}</div>
                              </div>
                              <div className="rounded-lg border border-border/60 bg-background/60 p-2.5">
                                <div className="text-[10px] uppercase text-muted-foreground">Paragraphs</div>
                                <div className="text-sm font-bold tabular-nums">{formatNum(result.paragraphs)}</div>
                              </div>
                              <div className="rounded-lg border border-border/60 bg-background/60 p-2.5">
                                <div className="text-[10px] uppercase text-muted-foreground">Reading time · @ {Math.max(50, Math.min(1000, readingWpm))} wpm</div>
                                <div className="text-sm font-bold tabular-nums">{formatDuration(result.readingSec)}</div>
                              </div>
                              <div className="rounded-lg border border-border/60 bg-background/60 p-2.5">
                                <div className="text-[10px] uppercase text-muted-foreground">Speaking time · @ 130 wpm</div>
                                <div className="text-sm font-bold tabular-nums">{formatDuration(result.speakingSec)}</div>
                              </div>
                            </div>

                            {/* Per-page breakdown (collapsible, open by default) */}
                            <div className="rounded-lg border border-border/60 bg-background/60">
                              <button
                                type="button"
                                onClick={() => setShowPerPage((v) => !v)}
                                aria-expanded={showPerPage}
                                className="flex w-full items-center justify-between px-2.5 py-2"
                              >
                                <span className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                                  {showPerPage ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                                  Per-page breakdown
                                </span>
                                <span className="text-[11px] text-muted-foreground">{result.rows.length} page{result.rows.length === 1 ? '' : 's'}</span>
                              </button>
                              {showPerPage && (
                                <div className="max-h-72 overflow-y-auto pdfwc-scroll pb-1.5">
                                  {/* FEATURE 1: jump-to-empty filter pills */}
                                  {result.emptyPages > 0 && (
                                    <div className="flex flex-wrap gap-1.5 px-1.5 pt-1 pb-2">
                                      {([
                                        { v: 'all' as const, label: 'All' },
                                        { v: 'text' as const, label: 'Text pages' },
                                        { v: 'empty' as const, label: 'Empty/OCR needed' },
                                      ]).map((f) => (
                                        <button
                                          key={f.v}
                                          type="button"
                                          onClick={() => setEmptyFilter(f.v)}
                                          aria-pressed={emptyFilter === f.v}
                                          className={`rounded-full px-3 py-1 text-[10px] font-bold transition-colors border ${
                                            emptyFilter === f.v
                                              ? 'bg-primary text-primary-foreground border-primary'
                                              : 'bg-background text-muted-foreground border-border hover:border-primary/50'
                                          }`}
                                        >
                                          {f.label}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                  <div className="space-y-0.5 px-1.5">
                                    {result.rows
                                      .filter((row) => emptyFilter === 'all' || (emptyFilter === 'empty' ? row.empty : !row.empty))
                                      .map((row) => (
                                      <button
                                        key={row.page}
                                        type="button"
                                        onClick={() => setPreviewPage(row.page)}
                                        className={`flex w-full items-center justify-between px-2.5 py-1.5 text-[11px] rounded-md transition-colors ${
                                          previewPage === row.page
                                            ? 'bg-primary/10 text-primary'
                                            : 'text-foreground hover:bg-muted/60'
                                        }`}
                                      >
                                        <span className="font-semibold">Page {row.page}</span>
                                        {row.empty ? (
                                          <span className="italic text-muted-foreground">Image-only or empty</span>
                                        ) : (
                                          <span className="tabular-nums">{formatNum(row.words)} words · {formatNum(row.charsNoSpaces)} chars</span>
                                        )}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Top keywords (collapsible, closed by default) */}
                            <div className="rounded-lg border border-border/60 bg-background/60">
                              <button
                                type="button"
                                onClick={() => setShowKeywords((v) => !v)}
                                aria-expanded={showKeywords}
                                className="flex w-full items-center justify-between px-2.5 py-2"
                              >
                                <span className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                                  {showKeywords ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                                  Top keywords
                                </span>
                              </button>
                              {showKeywords && (
                                <div className="space-y-2 px-2.5 pb-2.5">
                                  <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
                                    <input
                                      type="checkbox"
                                      checked={includeStopWords}
                                      onChange={(e) => setIncludeStopWords(e.target.checked)}
                                      className="h-3.5 w-3.5 accent-primary"
                                    />
                                    Include common words (the, and, of…)
                                  </label>
                                  {keywords.length === 0 ? (
                                    <p className="text-[11px] text-muted-foreground">No keywords — page text is too short.</p>
                                  ) : (
                                    <div className="space-y-1">
                                      {keywords.map((kw, i) => (
                                        <div key={kw.word} className="flex items-center gap-2 text-[11px]">
                                          <span className="w-4 shrink-0 tabular-nums text-muted-foreground">{i + 1}.</span>
                                          <span className="flex-1 truncate font-semibold text-foreground">{kw.word}</span>
                                          <span className="shrink-0 tabular-nums text-muted-foreground">{formatNum(kw.count)} ({kw.pct.toFixed(1)}%)</span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Export row */}
                            <div className="flex flex-wrap gap-2">
                              <Button onClick={handleCopy} variant="outline" className="rounded-full px-4 h-9 text-xs">
                                {copied ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                {copied ? 'Copied!' : 'Copy Summary'}
                              </Button>
                              <Button onClick={handleTxt} variant="outline" className="rounded-full px-4 h-9 text-xs">
                                <FileDown className="h-3.5 w-3.5" /> Export TXT
                              </Button>
                              <Button onClick={handleCsv} variant="outline" className="rounded-full px-4 h-9 text-xs">
                                <FileDown className="h-3.5 w-3.5" /> Export CSV
                              </Button>
                              {/* FEATURE 2: JSON report + full extracted text */}
                              <Button onClick={handleJson} variant="outline" className="rounded-full px-4 h-9 text-xs">
                                <FileDown className="h-3.5 w-3.5" /> Export JSON
                              </Button>
                              <Button onClick={() => { void handleCopyText(); }} variant="outline" className="rounded-full px-4 h-9 text-xs">
                                {copiedText ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                {copiedText ? 'Copied!' : 'Copy Extracted Text'}
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    }
                  />
                  {shortcuts.modal}
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Mobile-only settings drawer controls */}
        {file && (
          <>
            <div
              className="pdf-drawer-backdrop lg:hidden fixed inset-0 top-[57px] z-[180] bg-black/45"
              style={{ display: settingsOpen ? 'block' : 'none' }}
              onClick={closeSettingsNow}
              aria-hidden="true"
            />
            <button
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
              <Settings2 className="h-4 w-4" />
              Settings
            </button>
          </>
        )}

        {!file && (
          <>
            {/* SECTION: FEATURES — unified ToolLanding kit */}
            <FeatureList title="Why Use This PDF Word Counter" features={FEATURE_CARDS} band="light" />

            {/* SECTION: HOW IT WORKS — unified ToolLanding kit */}
            <HowItWorksSteps title="Word Counts in Three Steps" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

            {/* SECTION: USE CASES — unified ToolLanding kit */}
            <UseCaseList title="Who Needs a PDF Word Count?" useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
          </>
        )}

        {/* SECTION: FAQ — unified ToolLanding kit */}
        {/* SECTION: DEEP GUIDE — six-part capability block, sits ABOVE the FAQ (guide/FAQ/More-Tools untouched) */}
        <ToolDeepGuide content={PDF_DEEP_GUIDE['/pdf-word-count/']} />

        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        <section className="relative bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Count Your Words?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Per-page table, totals, TXT and CSV reports. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <Hash className="h-4 w-4" /> Start Counting
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-metadata/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Metadata</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/text-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">Text to PDF</a>{' · '}
              <a href="/pdf-to-markdown/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to Markdown</a>
            </div>
          </div>
        </section>

        {!file && <RelatedPdfTools currentHref="/pdf-word-count/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
