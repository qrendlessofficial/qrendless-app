'use client';

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { PdfToolWorkspace, PdfPillSelect } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfPagePreview from '@/components/shared/PdfPagePreview';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import {
  Type,
  ClipboardPaste,
  FileUp,
  Download,
  FileDown,
  Settings2,
  CheckCircle2,
  RotateCw,
  ArrowLeft,
  ArrowRight,
  MousePointerClick,
  Shield,
  Zap,
  SlidersHorizontal,
  ScrollText,
  Globe,
  FileText,
  X,
  Undo2,
  Redo2,
  Search,
  Eraser,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: Zap, title: 'Text to PDF in Seconds', desc: 'Paste your text, click "Create PDF", and download. Lines wrap to fit the page automatically — no formatting work needed.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Type, title: 'Real Selectable Text', desc: 'The PDF holds real text drawn with built-in fonts — select it, search it, copy it. Not a screenshot of your notes.', color: 'from-primary to-primary' },
  { icon: SlidersHorizontal, title: 'Every Page Option', desc: 'Page size, orientation, font, font size, margins, and line spacing. Add page numbers and a first-page title if you want them.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Your text never leaves your device. The PDF is built inside your browser with pdf-lib. No uploads. No tracking. No copies.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Save Notes as PDF', desc: 'Paste meeting notes or class notes and get a tidy, printable PDF in one click — ready to share or archive.' },
  { icon: FileUp, name: 'Turn .txt Into PDF', desc: 'Load a plain .txt file — exports, logs, manuscripts — and hand it over as a proper document instead of a raw text file.' },
  { icon: ScrollText, name: 'Share Your Writing', desc: 'Send stories, scripts, or drafts as PDFs that look the same on every device, with no font surprises.' },
  { icon: Globe, name: 'Print From Anywhere', desc: 'No Word, no printer drivers. Open this page on any phone or laptop, paste, and print the PDF.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Paste Your Text', desc: 'Type, paste from your clipboard, or load a .txt file. A blank line stays a blank line in the PDF.' },
  { icon: Settings2, title: '2. Set Up the Page', desc: 'Pick page size, orientation, font, size, margins, and line spacing. Add page numbers or a title if you like.' },
  { icon: FileDown, title: '3. Create and Download', desc: 'Click "Create PDF". Check the page count and file size, then download — with any file name you want.' },
];

const FAQ_ITEMS = [
  { q: 'Is the text to PDF converter free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one note or a hundred — same free price forever.' },
  { q: 'Which characters and languages work?', a: 'The built-in PDF fonts (Helvetica, Times Roman, Courier) cover English and most European languages (the WinAnsi set). Characters they cannot draw — emoji, Chinese, Arabic, and similar — are replaced with "?" so the PDF always builds cleanly.' },
  { q: 'Why does the layout look different from my text editor?', a: 'The PDF uses real fonts and real word wrap. Lines break where they fit on the page for your chosen font, size, margins, and line spacing — not where your editor broke them. That is what makes the text selectable and searchable in the PDF.' },
  { q: 'Is my text uploaded to a server?', a: 'No. Your text never leaves your device. The PDF is built inside your browser with pdf-lib. There is no upload, no server, and no copy saved anywhere. 100% private.' },
];

// ─── Constants ───────────────────────────────────────────────────────────────

type PageSize = 'a4' | 'letter' | 'legal' | 'a5';
type Orientation = 'portrait' | 'landscape';
type FontKey = 'helvetica' | 'times' | 'courier';
type MarginKey = 'narrow' | 'normal' | 'wide';
type SpacingKey = 'one' | 'one15' | 'onehalf';

const PAGE_SIZES: Record<PageSize, { w: number; h: number; label: string }> = {
  a4: { w: 595.28, h: 841.89, label: 'A4' },
  letter: { w: 612, h: 792, label: 'Letter' },
  legal: { w: 612, h: 1008, label: 'Legal' },
  a5: { w: 419.53, h: 595.28, label: 'A5' },
};

const MARGIN_PT: Record<MarginKey, number> = { narrow: 36, normal: 54, wide: 72 };
const SPACING: Record<SpacingKey, number> = { one: 1, one15: 1.15, onehalf: 1.5 };

const FONT_META: Record<FontKey, { regular: 'Helvetica' | 'TimesRoman' | 'Courier'; bold: 'HelveticaBold' | 'TimesRomanBold' | 'CourierBold'; label: string }> = {
  helvetica: { regular: 'Helvetica', bold: 'HelveticaBold', label: 'Helvetica' },
  times: { regular: 'TimesRoman', bold: 'TimesRomanBold', label: 'Times' },
  courier: { regular: 'Courier', bold: 'CourierBold', label: 'Courier' },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Characters the standard PDF fonts can draw (WinAnsi / cp1252 specials).
const WINANSI_SPECIAL = new Set([
  '\u20AC', '\u201A', '\u0192', '\u201E', '\u2026', '\u2020', '\u2021', '\u02C6', '\u2030',
  '\u0160', '\u2039', '\u0152', '\u017D', '\u2018', '\u2019', '\u201C', '\u201D', '\u2022',
  '\u2013', '\u2014', '\u02DC', '\u2122', '\u0161', '\u203A', '\u0153', '\u017E', '\u0178',
]);

/** Replace characters the built-in PDF fonts cannot draw so pdf-lib never throws. */
function sanitizeWinAnsi(input: string): string {
  const s = input
    .replace(/\r\n?/g, '\n')
    .replace(/[\u000B\u000C]/g, '\n')
    .replace(/\t/g, '    ')
    .replace(/[\u200B-\u200F\u2028\u2029\uFEFF]/g, '');
  let out = '';
  for (const ch of s) {
    if (ch === '\n') { out += '\n'; continue; }
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 0x20 && code <= 0x7e) { out += ch; continue; }   // basic ASCII
    if (code >= 0xa0 && code <= 0xff) { out += ch; continue; }   // Latin-1 supplement
    if (WINANSI_SPECIAL.has(ch)) { out += ch; continue; }        // curly quotes, dashes, ellipsis...
    if (code === 0x2010 || code === 0x2011 || code === 0x2212) { out += '-'; continue; }
    out += '?';
  }
  return out;
}

interface TextMeasurer {
  widthOfTextAtSize: (text: string, size: number) => number;
}

/** Word-wrap one paragraph to fit maxWidth. Long words that cannot fit are hard-split. */
function wrapParagraph(para: string, measure: TextMeasurer, size: number, maxWidth: number): string[] {
  const words = para.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? line + ' ' + word : word;
    if (measure.widthOfTextAtSize(candidate, size) <= maxWidth) {
      line = candidate;
      continue;
    }
    if (line) { out.push(line); line = ''; }
    if (measure.widthOfTextAtSize(word, size) <= maxWidth) {
      line = word;
    } else {
      // Hard-split words wider than the page (URLs, long tokens).
      let chunk = '';
      for (const ch of word) {
        const next = chunk + ch;
        if (chunk && measure.widthOfTextAtSize(next, size) > maxWidth) {
          out.push(chunk);
          chunk = ch;
        } else {
          chunk = next;
        }
      }
      line = chunk;
    }
  }
  if (line) out.push(line);
  return out;
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function TextToPdfClient() {
  const [text, setText] = useState('');
  const [txtName, setTxtName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [hasResult, setHasResult] = useState(false);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultSize, setResultSize] = useState(0);
  const [resultPages, setResultPages] = useState(0);
  const [fileName, setFileName] = useState('text-to-pdf');
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Settings
  const [pageSize, setPageSize] = useState<PageSize>('a4');
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [font, setFont] = useState<FontKey>('helvetica');
  const [fontSize, setFontSize] = useState(11);
  const [marginKey, setMarginKey] = useState<MarginKey>('normal');
  const [spacingKey, setSpacingKey] = useState<SpacingKey>('one');
  const [addPageNumbers, setAddPageNumbers] = useState(false);
  const [addTitle, setAddTitle] = useState(false);
  const [title, setTitle] = useState('');

  const hasInput = text.trim().length > 0;

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const txtInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);

  // Instant drawer response: flip the drawer DOM synchronously in the tap frame.
  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'block';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'inline-flex';
    setSettingsOpen(true);
  };
  const closeSettingsNow = useCallback(() => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'none';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'none';
    setSettingsOpen(false);
  }, []);

  // Auto-close the mobile settings drawer whenever the workspace leaves the input state
  useEffect(() => {
    if (!hasInput || hasResult) {
      if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
      if (backdropRef.current) backdropRef.current.style.display = 'none';
      if (closeBtnRef.current) closeBtnRef.current.style.display = 'none';
      setSettingsOpen(false);
    }
  }, [hasInput, hasResult]);

  useEffect(() => {
    return () => {
      if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(resultUrlRef.current);
      }
    };
  }, []);

  // ─── Live stats (characters, words, estimated pages) ───────────────────────
  const stats = useMemo(() => {
    const characters = text.length;
    const words = text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0;
    let estPages = 0;
    if (text.trim()) {
      const size = PAGE_SIZES[pageSize];
      let pw = size.w;
      let ph = size.h;
      if (orientation === 'landscape') { const t = pw; pw = ph; ph = t; }
      const margin = MARGIN_PT[marginKey];
      const lineHeight = fontSize * 1.2 * SPACING[spacingKey];
      const titleBlock = addTitle && title.trim() ? (fontSize + 6) * 1.25 * 2 : 0;
      const usableW = pw - margin * 2;
      const usableH = ph - margin * 2 - titleBlock;
      const charW = font === 'courier' ? fontSize * 0.6 : fontSize * 0.5;
      const charsPerLine = Math.max(8, Math.floor(usableW / charW));
      const linesPerPage = Math.max(1, Math.floor(usableH / lineHeight));
      let totalLines = 0;
      for (const para of text.split('\n')) {
        const p = para.trim();
        if (!p) totalLines += 1;
        else totalLines += Math.max(1, Math.ceil(p.length / charsPerLine));
      }
      estPages = Math.max(1, Math.ceil(totalLines / linesPerPage));
    }
    return { characters, words, estPages };
  }, [text, pageSize, orientation, font, fontSize, marginKey, spacingKey, addTitle, title]);

  // ─── Result reset on every content/settings change ─────────────────────────
  const resetResult = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    setResultPages(0);
    setProgress(0);
  }, []);

  // ─── Word-style text editing: undo/redo history + find & replace ───────────
  const textRef = useRef('');
  useEffect(() => { textRef.current = text; }, [text]);
  const textUndoRef = useRef<string[]>([]);
  const textRedoRef = useRef<string[]>([]);
  const lastTypingPushRef = useRef(0);
  const findInputRef = useRef<HTMLInputElement | null>(null);
  const [findOpen, setFindOpen] = useState(false);
  const [findStr, setFindStr] = useState('');
  const [replStr, setReplStr] = useState('');

  const pushUndoable = useCallback((prev: string, next: string, coalesce: boolean) => {
    if (prev === next) return;
    const now = Date.now();
    // Typing bursts coalesce into ONE undo step (Word behavior); discrete
    // operations (paste, replace all, upload, clear) always get their own.
    if (!coalesce || now - lastTypingPushRef.current > 700) {
      textUndoRef.current.push(prev);
      if (textUndoRef.current.length > 300) textUndoRef.current.shift();
      textRedoRef.current = [];
    }
    lastTypingPushRef.current = now;
  }, []);

  const onTextChange = useCallback((v: string, coalesce = false) => {
    pushUndoable(textRef.current, v, coalesce);
    setText(v);
    resetResult();
  }, [pushUndoable, resetResult]);

  const undoText = useCallback(() => {
    const prev = textUndoRef.current.pop();
    if (prev === undefined) return;
    textRedoRef.current.push(textRef.current);
    lastTypingPushRef.current = 0;
    setText(prev);
    resetResult();
  }, [resetResult]);

  const redoText = useCallback(() => {
    const next = textRedoRef.current.pop();
    if (next === undefined) return;
    textUndoRef.current.push(textRef.current);
    setText(next);
    resetResult();
  }, [resetResult]);

  const escapeRegExp = useCallback((s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), []);
  const findCount = useMemo(() => {
    if (!findStr) return 0;
    try { return (text.match(new RegExp(escapeRegExp(findStr), 'gi')) || []).length; } catch { return 0; }
  }, [text, findStr, escapeRegExp]);

  const replaceFirstMatch = useCallback(() => {
    if (!findStr) return;
    try {
      const re = new RegExp(escapeRegExp(findStr), 'i');
      onTextChange(text.replace(re, replStr.replace(/\$/g, '$$$$')));
    } catch { /* invalid pattern — ignore */ }
  }, [findStr, replStr, text, onTextChange, escapeRegExp]);

  const replaceAllMatches = useCallback(() => {
    if (!findStr) return;
    try {
      const re = new RegExp(escapeRegExp(findStr), 'gi');
      onTextChange(text.replace(re, replStr.replace(/\$/g, '$$$$')));
    } catch { /* invalid pattern — ignore */ }
  }, [findStr, replStr, text, onTextChange, escapeRegExp]);

  // ─── Paste from clipboard ──────────────────────────────────────────────────
  const handlePasteFromClipboard = useCallback(async () => {
    setError(null);
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip) {
        setError('Clipboard empty — copy text first.');
        return;
      }
      onTextChange(text && !text.endsWith('\n') ? text + '\n' + clip : text + clip);
    } catch {
      setError('Clipboard blocked — paste with Ctrl/Cmd+V.');
    }
  }, [onTextChange, text]);

  // ─── .txt file upload ──────────────────────────────────────────────────────
  const handleTxtFile = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const isTxt = file.type === 'text/plain' || /\.txt$/i.test(file.name) || file.type === '';
    if (!isTxt) {
      setError('Please pick a plain text file (.txt).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('File over 5 MB — split it first.');
      return;
    }
    try {
      const content = await file.text();
      onTextChange(content);
      setTxtName(file.name);
      setError(null);
    } catch {
      setError('Could not read file — use plain .txt.');
    }
  }, [onTextChange]);

  // ─── Engine: wrap lines → build pages → draw bottom-up ─────────────────────
  // Shared builder: used by "Create PDF" AND the debounced live preview.
  const buildPdfBytes = useCallback(async (): Promise<{ bytes: Uint8Array; pages: number }> => {
    const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');

    const size = PAGE_SIZES[pageSize];
    let pw = size.w;
    let ph = size.h;
    if (orientation === 'landscape') { const t = pw; pw = ph; ph = t; }
    const margin = MARGIN_PT[marginKey];
    const lineHeight = fontSize * 1.2 * SPACING[spacingKey];
    const textWidth = pw - margin * 2;

    const doc = await PDFDocument.create();
    const meta = FONT_META[font];
    const bodyFont = await doc.embedFont(StandardFonts[meta.regular]);
    const boldFont = await doc.embedFont(StandardFonts[meta.bold]);

    // Sanitize + wrap every paragraph; an empty paragraph = one blank line.
    // Form feeds (\f) start a new page — the PDFCraft create-from-text
    // convention. Each form-feed section is sanitized on its own and a page
    // break is inserted between sections.
    const sections = text.split('\f');
    const lines: string[] = [];
    const blanks: boolean[] = [];
    const pageBreaks: boolean[] = [];
    sections.forEach((section, sectionIdx) => {
      if (sectionIdx > 0) {
        lines.push('');
        blanks.push(true);
        pageBreaks.push(true);
      }
      const clean = sanitizeWinAnsi(section);
      for (const para of clean.split('\n')) {
        if (!para.trim()) {
          lines.push('');
          blanks.push(true);
          pageBreaks.push(false);
          continue;
        }
        for (const ln of wrapParagraph(para, bodyFont, fontSize, textWidth)) {
          lines.push(ln);
          blanks.push(false);
          pageBreaks.push(false);
        }
      }
    });
    if (lines.length === 0) { lines.push(''); blanks.push(true); pageBreaks.push(false); }

    // Optional title block on the first page (bold, centered, up to 3 lines).
    let titleLines: string[] = [];
    let titleSize = 0;
    if (addTitle && title.trim()) {
      titleSize = Math.min(32, fontSize + 6);
      titleLines = wrapParagraph(sanitizeWinAnsi(title.trim()), boldFont, titleSize, textWidth).slice(0, 3);
    }

    let page = doc.addPage([pw, ph]);
    let y = ph - margin - fontSize * 0.8; // first baseline
    const minY = margin;

    if (titleLines.length > 0) {
      for (const tl of titleLines) {
        const w = boldFont.widthOfTextAtSize(tl, titleSize);
        page.drawText(tl, { x: (pw - w) / 2, y, size: titleSize, font: boldFont, color: rgb(0.09, 0.09, 0.11) });
        y -= titleSize * 1.25;
      }
      y -= titleSize * 0.6; // gap under the title
    }

    // Draw lines bottom-up; start a new page when the margin is reached or
    // when the text contains a form feed (PDFCraft create-from-text rule).
    for (let i = 0; i < lines.length; i += 1) {
      if (pageBreaks[i]) {
        page = doc.addPage([pw, ph]);
        y = ph - margin - fontSize * 0.8;
        continue;
      }
      if (y < minY) {
        page = doc.addPage([pw, ph]);
        y = ph - margin - fontSize * 0.8;
      }
      if (!blanks[i]) {
        page.drawText(lines[i], { x: margin, y, size: fontSize, font: bodyFont, color: rgb(0.09, 0.09, 0.11) });
      }
      y -= lineHeight;
    }

    // Optional page numbers, bottom center of every page.
    if (addPageNumbers) {
      const pages = doc.getPages();
      const numSize = Math.max(8, Math.min(10, fontSize - 2));
      pages.forEach((p, idx) => {
        const label = String(idx + 1);
        const w = bodyFont.widthOfTextAtSize(label, numSize);
        p.drawText(label, {
          x: (pw - w) / 2,
          y: Math.max(12, margin / 2 - numSize / 2),
          size: numSize,
          font: bodyFont,
          color: rgb(0.45, 0.45, 0.5),
        });
      });
    }

    const outBytes = await doc.save();
    return { bytes: new Uint8Array(outBytes), pages: doc.getPageCount() };
  }, [text, pageSize, orientation, font, fontSize, marginKey, spacingKey, addPageNumbers, addTitle, title]);

  const handleCreate = useCallback(async () => {
    if (!text.trim()) return;
    if (text.length > 400000) {
      setError('Over 400,000 characters — split into smaller parts.');
      return;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setHasResult(false);
    try {
      setProgress(15);
      const { bytes, pages } = await buildPdfBytes();
      setProgress(98);
      setResultBytes(bytes);
      setResultSize(bytes.length);
      setResultPages(pages);
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong — try less text.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [text, buildPdfBytes, closeSettingsNow]);

  // ─── Debounced live preview: rebuild the PDF as text/settings change ───────
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [isPreviewBuilding, setIsPreviewBuilding] = useState(false);
  const previewUrlRef = useRef<string | null>(null);
  const previewSeqRef = useRef(0);
  useEffect(() => {
    if (!hasInput || !text.trim() || text.length > 200000) {
      setPreviewFile(null);
      return;
    }
    const seq = ++previewSeqRef.current;
    setIsPreviewBuilding(true);
    const timer = setTimeout(async () => {
      try {
        const { bytes } = await buildPdfBytes();
        if (seq !== previewSeqRef.current) return; // stale build — drop it
        if (previewUrlRef.current) { URL.revokeObjectURL(previewUrlRef.current); previewUrlRef.current = null; }
        const url = URL.createObjectURL(new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }));
        previewUrlRef.current = url;
        const f = new File([bytes as unknown as BlobPart], 'text-to-pdf-preview.pdf', { type: 'application/pdf' });
        if (seq !== previewSeqRef.current) { URL.revokeObjectURL(url); return; }
        setPreviewFile(f);
      } catch {
        if (seq === previewSeqRef.current) setPreviewFile(null);
      } finally {
        if (seq === previewSeqRef.current) setIsPreviewBuilding(false);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [hasInput, text, buildPdfBytes]);
  // Revoke the preview blob on unmount
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) { URL.revokeObjectURL(previewUrlRef.current); previewUrlRef.current = null; }
    };
  }, []);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (!resultBytes) return;
    const safe = (fileName.trim().replace(/[\\/:*?"<>|]/g, '') || 'text-to-pdf').replace(/\.pdf$/i, '');
    const blob = new Blob([resultBytes as unknown as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = safe + '.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      if (resultUrlRef.current === url) {
        URL.revokeObjectURL(url);
        resultUrlRef.current = null;
      }
    }, 1500);
  }, [resultBytes, fileName]);

  const handleReset = useCallback(() => {
    resetResult();
    setText('');
    setTxtName(null);
    setTitle('');
    setError(null);
  }, [resetResult]);

  const handleBackToWorkspace = useCallback(() => {
    resetResult();
    setError(null);
  }, [resetResult]);

  const textAreaNode = (minH: string, ariaLabel: string) => (
    <textarea
      value={text}
      onChange={(e) => onTextChange(e.target.value, true)}
      onKeyDown={(e) => {
        // Word-parity shortcuts inside the editor (deterministic history —
        // the browser's native undo stack is unreliable on controlled
        // React textareas, so undo/redo run through our own stack).
        const k = e.key.toLowerCase();
        if ((e.ctrlKey || e.metaKey) && !e.shiftKey && k === 'z') { e.preventDefault(); undoText(); }
        else if ((e.ctrlKey || e.metaKey) && (k === 'y' || (e.shiftKey && k === 'z'))) { e.preventDefault(); redoText(); }
        else if ((e.ctrlKey || e.metaKey) && k === 'f') {
          e.preventDefault();
          setFindOpen(true);
          setTimeout(() => findInputRef.current?.focus(), 30);
        }
      }}
      placeholder={'Paste or type your text here...\n\nEach blank line stays a blank line in the PDF.'}
      spellCheck={false}
      className={'w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-xs sm:text-[13px] font-mono leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary resize-y ' + minH}
      aria-label={ariaLabel}
    />
  );

  const statsGrid = (
    <div className="grid grid-cols-3 gap-2">
      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
        <div className="text-[10px] text-muted-foreground mb-0.5">Characters</div>
        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{stats.characters.toLocaleString()}</div>
      </div>
      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
        <div className="text-[10px] text-muted-foreground mb-0.5">Words</div>
        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{stats.words.toLocaleString()}</div>
      </div>
      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
        <div className="text-[10px] text-muted-foreground mb-0.5">Est. pages</div>
        <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{stats.estPages || '—'}</div>
      </div>
    </div>
  );

  const clipboardButtons = (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={handlePasteFromClipboard}
        className="h-11 rounded-lg px-4 text-xs font-semibold gap-1.5"
        aria-label="Paste text from your clipboard"
      >
        <ClipboardPaste className="h-4 w-4" /> Paste from clipboard
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={() => txtInputRef.current?.click()}
        className="h-11 rounded-lg px-4 text-xs font-semibold gap-1.5"
        aria-label="Upload a .txt file"
      >
        <FileUp className="h-4 w-4" /> Upload .txt file
      </Button>
      {text && (
        <Button
          type="button"
          variant="ghost"
          onClick={() => { onTextChange(''); setTxtName(null); setError(null); }}
          className="h-11 rounded-lg px-4 text-xs font-semibold text-muted-foreground hover:text-red-600 gap-1.5"
          aria-label="Clear all text"
        >
          <X className="h-4 w-4" /> Clear
        </Button>
      )}
    </div>
  );

  const errorBox = error ? (
    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2" role="alert">
      {error}
    </div>
  ) : null;

  return (
    <ContentPageShell>
      <div className={hasInput ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!hasInput && (
          <PdfToolHero
            icon={<Type className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="Text to PDF"
            tagline="Turn plain text into a clean, printable PDF. Paste text or load a .txt file, pick the page setup, and download real selectable text — 100% browser-based, your text never leaves your device."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className={hasInput ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
            {!hasInput ? (
              /* ── LANDING: input panel ── */
              <div className="max-w-2xl mx-auto">
                <div className="rounded-xl border border-border/60 bg-card p-3 sm:p-5 space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Your text</span>
                      {txtName && (
                        <span className="text-[10px] text-muted-foreground truncate max-w-[50%]" title={txtName}>From {txtName}</span>
                      )}
                    </div>
                    {textAreaNode('min-h-[240px]', 'Text to convert into a PDF')}
                  </div>
                  {clipboardButtons}
                  <input
                    ref={txtInputRef}
                    type="file"
                    accept=".txt,text/plain"
                    onChange={handleTxtFile}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  {errorBox}
                  {statsGrid}
                  <div className="flex items-start gap-2 rounded-lg bg-muted/60 border border-border/60 px-3 py-2.5">
                    <Shield className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                    <p className="text-xs text-muted-foreground leading-snug">
                      100% browser-based — unsupported characters become &quot;?&quot;.
                    </p>
                  </div>
                  <p className="text-[11px] sm:text-xs text-muted-foreground text-center">
                    Type or paste text to open the full page setup.
                  </p>
                </div>
              </div>
            ) : hasResult ? (
              /* ── RESULT CARD ── */
              <div className="max-w-2xl mx-auto">
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                        <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your PDF is ready!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                          {PAGE_SIZES[pageSize].label} · {orientation} · {formatBytes(resultSize)}
                        </div>
                      </div>
                      <Button
                        onClick={handleDownload}
                        className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        aria-label="Download the created PDF"
                      >
                        <Download className="h-4 w-4" /> Download
                      </Button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:gap-3">
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Pages</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{resultPages}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Words</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{stats.words.toLocaleString()}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-primary/10 border border-primary/40">
                        <div className="text-[10px] text-primary mb-0.5">PDF size</div>
                        <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(resultSize)}</div>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ttp-filename" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                        File name
                      </Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id="ttp-filename"
                          value={fileName}
                          onChange={(e) => setFileName(e.target.value)}
                          className="h-10 text-sm"
                          aria-label="Output file name"
                          spellCheck={false}
                        />
                        <span className="text-[11px] text-muted-foreground shrink-0">.pdf</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button variant="outline" onClick={handleBackToWorkspace} className="rounded-full px-5 py-2.5 h-auto">
                        <RotateCw className="h-3.5 w-3.5" /> Convert again
                      </Button>
                      <Button variant="outline" onClick={handleReset} className="rounded-full px-5 py-2.5 h-auto">
                        <ArrowLeft className="h-3.5 w-3.5" /> Start over
                      </Button>
                      <a href="/" className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4">Back to home</a>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL (ilovepdf.com style) ── */
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/text-to-pdf/" />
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
                    ref={txtInputRef}
                    type="file"
                    accept=".txt,text/plain"
                    onChange={handleTxtFile}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Text to PDF"
                    icon={<Type className="h-5 w-5" />}
                    headerBadge={
                      <button
                        type="button"
                        onClick={handleReset}
                        className="pdf-drawer-back group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Clear
                      </button>
                    }
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to rounded-none! border-0"
                    infoText="Real selectable text, wrapped to fit."
                    progress={isProcessing ? progress : null}
                    actionLabel="Create PDF"
                    onAction={handleCreate}
                    isProcessing={isProcessing}
                    actionDisabled={isProcessing || !text.trim()}
                    actionHint={text.trim()
                      ? `About ${stats.estPages} page${stats.estPages === 1 ? '' : 's'} · Unsupported characters become "?".`
                      : 'Type or paste some text first.'}
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto">
                        {/* Live PDF preview — rebuilds as text or settings change */}
                        <div className="flex-1 min-h-[280px]">
                          <PdfPagePreview
                            file={previewFile}
                            hint={isPreviewBuilding
                              ? 'Building preview…'
                              : text.length > 200000
                                ? 'Preview paused for very long text — Create PDF still works.'
                                : 'Live preview — updates as you type.'}
                            ariaLabel="Live preview of the generated PDF"
                          />
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full space-y-4">
                        {/* Your text — Word-style editor: toolbar + find &
                            replace + undo/redo, direct typing and backspace */}
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="text-[11px] font-bold text-foreground uppercase tracking-wider">Your text</div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={undoText}
                                disabled={textUndoRef.current.length === 0}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border/60 bg-card text-foreground hover:bg-muted/60 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                                aria-label="Undo text edit"
                                title="Undo (Ctrl+Z)"
                              >
                                <Undo2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={redoText}
                                disabled={textRedoRef.current.length === 0}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border/60 bg-card text-foreground hover:bg-muted/60 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                                aria-label="Redo text edit"
                                title="Redo (Ctrl+Y)"
                              >
                                <Redo2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => { setFindOpen((o) => !o); setTimeout(() => findInputRef.current?.focus(), 30); }}
                                className={'inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors ' + (findOpen ? 'border-primary bg-primary/10 text-primary' : 'border-border/60 bg-card text-foreground hover:bg-muted/60')}
                                aria-label="Find and replace text"
                                title="Find & Replace (Ctrl+F)"
                              >
                                <Search className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => { if (text) onTextChange(''); }}
                                disabled={!text}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border/60 bg-card text-foreground hover:bg-muted/60 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                                aria-label="Clear all text"
                                title="Clear all text"
                              >
                                <Eraser className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                          {findOpen && (
                            <div className="rounded-lg border border-border/60 bg-card/60 p-2 mb-2 space-y-1.5">
                              <div className="flex items-center gap-1.5">
                                <Input
                                  ref={findInputRef}
                                  value={findStr}
                                  onChange={(e) => setFindStr(e.target.value)}
                                  placeholder="Find"
                                  className="h-8 text-xs"
                                  aria-label="Find text"
                                />
                                <span className="text-[10px] text-muted-foreground tabular-nums whitespace-nowrap min-w-[52px] text-right">
                                  {findStr ? (findCount === 0 ? 'No matches' : `${findCount} match${findCount === 1 ? '' : 'es'}`) : ''}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Input
                                  value={replStr}
                                  onChange={(e) => setReplStr(e.target.value)}
                                  placeholder="Replace with"
                                  className="h-8 text-xs"
                                  aria-label="Replace text"
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={replaceFirstMatch}
                                  disabled={!findStr || findCount === 0}
                                  className="h-8 rounded-md px-2.5 text-[11px] font-semibold"
                                  aria-label="Replace first match"
                                >
                                  Replace
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={replaceAllMatches}
                                  disabled={!findStr || findCount === 0}
                                  className="h-8 rounded-md px-2.5 text-[11px] font-semibold"
                                  aria-label="Replace all matches"
                                >
                                  All
                                </Button>
                              </div>
                            </div>
                          )}
                          {textAreaNode('min-h-[300px]', 'Text to convert into a PDF')}
                          <div className="flex flex-wrap items-center gap-2 mt-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={handlePasteFromClipboard}
                              className="h-11 rounded-lg px-4 text-xs font-semibold gap-1.5"
                              aria-label="Paste text from your clipboard"
                            >
                              <ClipboardPaste className="h-4 w-4" /> Paste from clipboard
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => txtInputRef.current?.click()}
                              className="h-11 rounded-lg px-4 text-xs font-semibold gap-1.5"
                              aria-label="Upload a .txt file"
                            >
                              <FileUp className="h-4 w-4" /> Upload .txt
                            </Button>
                          </div>
                          {errorBox}
                        </div>

                        {/* Page size */}
                        <div>
                          <div className="text-[11px] font-bold text-foreground uppercase tracking-wider">Page size</div>
                          <PdfPillSelect<PageSize>
                            value={pageSize}
                            onChange={(v) => { setPageSize(v); resetResult(); }}
                            options={[
                              { value: 'a4', label: 'A4' },
                              { value: 'letter', label: 'Letter' },
                              { value: 'legal', label: 'Legal' },
                              { value: 'a5', label: 'A5' },
                            ]}
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">A4 is 210 × 297 mm. Letter is standard in the US.</p>
                        </div>

                        {/* Orientation */}
                        <div>
                          <div className="text-[11px] font-bold text-foreground uppercase tracking-wider">Orientation</div>
                          <PdfPillSelect<Orientation>
                            value={orientation}
                            onChange={(v) => { setOrientation(v); resetResult(); }}
                            options={[
                              { value: 'portrait', label: 'Portrait' },
                              { value: 'landscape', label: 'Landscape' },
                            ]}
                          />
                        </div>

                        {/* Font */}
                        <div>
                          <div className="text-[11px] font-bold text-foreground uppercase tracking-wider">Font</div>
                          <PdfPillSelect<FontKey>
                            value={font}
                            onChange={(v) => { setFont(v); resetResult(); }}
                            options={[
                              { value: 'helvetica', label: 'Helvetica' },
                              { value: 'times', label: 'Times' },
                              { value: 'courier', label: 'Courier' },
                            ]}
                          />
                        </div>

                        {/* Font size */}
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[11px] font-bold text-foreground uppercase tracking-wider">Font size</span>
                            <span className="text-[11px] font-bold text-primary tabular-nums">{fontSize} pt</span>
                          </div>
                          <p className="text-[11px] text-muted-foreground mb-2">Body text size. 11 pt is standard for documents.</p>
                          <Slider
                            value={[fontSize]}
                            min={8}
                            max={24}
                            step={1}
                            onValueChange={(v) => { setFontSize(v[0] ?? 11); resetResult(); }}
                            aria-label="Font size in points"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground/70 mt-1"><span>8 pt</span><span>24 pt</span></div>
                        </div>

                        {/* Margins */}
                        <div>
                          <div className="text-[11px] font-bold text-foreground uppercase tracking-wider">Margins</div>
                          <p className="text-[11px] text-muted-foreground mb-1.5">White space around the text on every edge.</p>
                          <PdfPillSelect<MarginKey>
                            value={marginKey}
                            onChange={(v) => { setMarginKey(v); resetResult(); }}
                            options={[
                              { value: 'narrow', label: 'Narrow' },
                              { value: 'normal', label: 'Normal' },
                              { value: 'wide', label: 'Wide' },
                            ]}
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">Narrow 36 pt · Normal 54 pt · Wide 72 pt.</p>
                        </div>

                        {/* Line spacing */}
                        <div>
                          <div className="text-[11px] font-bold text-foreground uppercase tracking-wider">Line spacing</div>
                          <p className="text-[11px] text-muted-foreground mb-1.5">Space between lines of text.</p>
                          <PdfPillSelect<SpacingKey>
                            value={spacingKey}
                            onChange={(v) => { setSpacingKey(v); resetResult(); }}
                            options={[
                              { value: 'one', label: '1.0' },
                              { value: 'one15', label: '1.15' },
                              { value: 'onehalf', label: '1.5' },
                            ]}
                          />
                        </div>

                        {/* Page numbers */}
                        <div className="flex items-start gap-2 rounded-lg border border-border/60 p-3">
                          <Checkbox
                            id="ttp-page-numbers"
                            checked={addPageNumbers}
                            onCheckedChange={(v) => { setAddPageNumbers(v === true); resetResult(); }}
                            className="mt-0.5"
                          />
                          <Label htmlFor="ttp-page-numbers" className="text-xs font-semibold leading-snug cursor-pointer">
                            Add page numbers (bottom center)
                            <span className="block text-[10px] font-normal text-muted-foreground mt-0.5">Draws 1, 2, 3 … at the bottom center of every page.</span>
                          </Label>
                        </div>

                        {/* Title */}
                        <div className="rounded-lg border border-border/60 p-3 space-y-2">
                          <div className="flex items-start gap-2">
                            <Checkbox
                              id="ttp-add-title"
                              checked={addTitle}
                              onCheckedChange={(v) => { setAddTitle(v === true); resetResult(); }}
                              className="mt-0.5"
                            />
                            <Label htmlFor="ttp-add-title" className="text-xs font-semibold leading-snug cursor-pointer">
                              Add a title on the first page
                              <span className="block text-[10px] font-normal text-muted-foreground mt-0.5">A big, bold, centered line above your text.</span>
                            </Label>
                          </div>
                          {addTitle && (
                            <Input
                              id="ttp-title"
                              value={title}
                              onChange={(e) => { setTitle(e.target.value); resetResult(); }}
                              placeholder="My document title"
                              className="h-10 text-sm"
                              aria-label="Title text for the first page"
                            />
                          )}
                        </div>
                      </div>
                    }
                  />
                </div>
              </div>
            )}

            {/* ── Mobile-only settings drawer controls (gated to the workspace state) ── */}
            {hasInput && !hasResult && (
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
                  className="lg:hidden fixed top-[68px] right-3 z-[200] inline-flex h-11 w-11 items-center justify-center rounded-full bg-card/95 dark:bg-slate-800/95 text-foreground dark:text-slate-200 shadow-lg border border-border dark:border-slate-700"
                  style={{ display: settingsOpen ? 'inline-flex' : 'none' }}
                  aria-label="Close settings panel"
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={openSettingsNow}
                  aria-expanded={settingsOpen}
                  aria-label="Open settings panel"
                  className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-lg active:scale-95 transition-transform"
                >
                  <Settings2 className="h-4 w-4" /> Settings
                </button>
              </>
            )}
          </div>
        </section>

        {!hasInput && (
          <>
            {/* SECTION: FEATURES — unified ToolLanding kit (grid had no h2; titled per the unified "The Best Free ..." convention) */}
            <FeatureList title="The Best Free Text to PDF Converter" features={FEATURE_CARDS} band="light" />

            {/* SECTION: HOW IT WORKS — unified ToolLanding kit */}
            <HowItWorksSteps title="Three Steps From Text to PDF" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

            {/* SECTION: USE CASES — unified ToolLanding kit */}
            <UseCaseList title="Who Turns Text Into PDFs?" useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
          </>
        )}

        {/* SECTION: FAQ — unified ToolLanding kit */}
        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        <section className="relative bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Turn Text Into a PDF?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Real selectable text with full page control. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <Type className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-add-text/" className="text-white/80 underline underline-offset-2 hover:text-white">Add Text to PDF</a>{' · '}
              <a href="/pdf-page-numbers/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Page Numbers</a>{' · '}
              <a href="/pdf-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Watermark</a>{' · '}
              <a href="/html-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">HTML to PDF</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>
            </div>
          </div>
        </section>

        {!hasInput && <RelatedPdfTools currentHref="/text-to-pdf/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
