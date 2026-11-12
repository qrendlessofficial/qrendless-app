'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace, PdfModeTab } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  UploadCloud,
  Download,
  Zap,
  Shield,
  Settings2,
  FileDown,
  Hash,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  Layers,
  Globe,
  Smartphone,
  Briefcase,
  CheckCircle2,
  RotateCw,
  Type,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Stamp,
  FileArchive,
} from '@/components/shared/sprite-icons';
import {
  getFontById,
  getStandardFontEnum,
  getPreviewFontCss,
  type FontDef,
} from '@/lib/pdf-fonts';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: Zap, title: 'Instant Stamping', desc: 'Click "Add Header & Footer" and the tool writes the text on every page in seconds. No waiting, no reload, no queue. The text is saved inside the PDF.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking. No copies.', color: 'from-primary to-primary' },
  { icon: Type, title: '6 Text Slots + Tokens', desc: 'Type your own text in any of the six slots (header and footer, left / center / right) and drop in tokens like {n}, {total}, and {date}. PDFCraft-style header and footer, in your browser.', color: 'from-amber-600 to-amber-500' },
  { icon: Stamp, title: 'Bates Numbering Too', desc: 'Load many PDFs and stamp a continuous Bates number across all of them — prefix, suffix, start number, and zero-padded width, exactly like legal stamping tools.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Briefcase, name: 'Legal & Court Filings', desc: 'Bates stamp every page of a case bundle with a prefix like "CASE-000123" so lawyers and clerks can cite any page exactly.' },
  { icon: Layers, name: 'Business Reports', desc: 'Put the company name in the header and "Page {n} of {total}" in the footer so every printed page stays branded and easy to reference.' },
  { icon: Smartphone, name: 'Scanned Documents', desc: 'Phone scans have no headers or footers. Add the date and a page number so a printed copy stays organized after it leaves the scanner.' },
  { icon: Globe, name: 'Handouts & Slides', desc: 'Stamp the event name in the header and the date in the footer so a lost handout always finds its way back to the right talk.' },
  { icon: Hash, name: 'Invoices & Receipts', desc: 'Add the invoice number and total page count to every page so customers cannot miss the details that matter.' },
  { icon: FileDown, name: 'Confidential Drafts', desc: 'Stamp "CONFIDENTIAL — {date}" across the footer of every page before the draft goes out for review.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF works. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Type the Header & Footer Text', desc: 'Fill any of the six slots — header left / center / right, footer left / center / right. Use tokens {n}, {total}, {date} for live page numbers and dates. Pick the font, size, color, and margin.' },
  { icon: FileDown, title: '3. Stamp and Download', desc: 'Click "Add Header & Footer". Every page gets the text in your chosen slots. Then click Download to save the PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF header & footer tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Stamp one PDF or a hundred — same free price forever.' },
  { q: 'How does the header & footer tool work?', a: 'The tool loads your PDF in your browser using the pdf-lib JavaScript library. It loops through every page and draws your text at the slots you filled — header left, center, right and footer left, center, right. Nothing is sent to a server.' },
  { q: 'What tokens can I use in the text?', a: 'Three tokens: {n} becomes the current page number, {total} becomes the total page count, and {date} becomes today\'s date (like 12 Nov 2026). For example "Page {n} of {total}" prints "Page 3 of 24" on page 3.' },
  { q: 'What is Bates numbering?', a: 'Bates numbering stamps a unique, zero-padded number on every page — like ABC-000001, ABC-000002 — used by law firms, hospitals, and government offices to cite pages exactly. Open the "Bates Numbering" tab, set the prefix, suffix, start number, and width, and load as many PDFs as you want: the number runs continuously across all files in order.' },
  { q: 'Can I stamp several PDFs at once?', a: 'Yes. The Bates Numbering tab accepts many PDFs. The sequence continues across files in the order shown, and you get one stamped PDF per input, downloaded together as a single ZIP archive.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All stamping happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'Which fonts can I use?', a: '17 fonts in five groups — Sans, Serif, Signature, Display, and Mono — the same font picker as Page Numbers and Add Text. Premium fonts are embedded into the PDF right in your browser.' },
  { q: 'Will the header and footer cover my content?', a: 'The margin setting keeps the text clear of the page edge (Small = 8 pt, Medium = 28 pt, Large = 56 pt). If your PDF already has a footer, pick a different slot or a bigger margin so the two do not overlap. Check the live preview before you stamp.' },
  { q: 'Does stamping reduce PDF quality?', a: 'No. Adding a header or footer is a small text-overlay operation. The original text, images, and fonts in your PDF stay exactly as they were. No re-render, no recompression, no quality loss.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type Margin = 'none' | 'small' | 'medium' | 'large';
type SlotKey = 'hLeft' | 'hCenter' | 'hRight' | 'fLeft' | 'fCenter' | 'fRight';
type Zone = 'top-left' | 'top-center' | 'top-right' | 'middle-left' | 'middle-center' | 'middle-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

// Margin presets: distance from page edge (same values as Page Numbers).
const MARGIN_PT: Record<Margin, number> = { none: 2, small: 8, medium: 28, large: 56 };
const PAD = 4; // small padding between margin edge and text anchor

const SLOT_META: Array<{ key: SlotKey; band: 'header' | 'footer'; align: 'left' | 'center' | 'right'; icon: typeof AlignLeft; label: string }> = [
  { key: 'hLeft', band: 'header', align: 'left', icon: AlignLeft, label: 'Header Left' },
  { key: 'hCenter', band: 'header', align: 'center', icon: AlignCenter, label: 'Header Center' },
  { key: 'hRight', band: 'header', align: 'right', icon: AlignRight, label: 'Header Right' },
  { key: 'fLeft', band: 'footer', align: 'left', icon: AlignLeft, label: 'Footer Left' },
  { key: 'fCenter', band: 'footer', align: 'center', icon: AlignCenter, label: 'Footer Center' },
  { key: 'fRight', band: 'footer', align: 'right', icon: AlignRight, label: 'Footer Right' },
];

const ZONES: Zone[] = [
  'top-left', 'top-center', 'top-right',
  'middle-left', 'middle-center', 'middle-right',
  'bottom-left', 'bottom-center', 'bottom-right',
];

const FONT_OPTIONS = ['helvetica', 'times', 'courier', 'roboto', 'inter', 'poppins', 'montserrat', 'playfair-display', 'merriweather', 'bebas-neue', 'oswald', 'lobster', 'anton', 'dancing-script', 'great-vibes', 'pacifico', 'satisfy'];

// WinAnsi sanitizer — same spirit as Add Text: swaps characters the PDF
// standard fonts cannot encode so the action never hard-fails.
function sanitizeWinAnsi(s: string): string {
  return s
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\u0020-\u007E\u00A1-\u00FF]/g, '');
}

// Expand tokens: {n} {total} {date}
function expandTokens(text: string, n: number, total: number): string {
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return text
    .replace(/\{n\}/g, String(n))
    .replace(/\{total\}/g, String(total))
    .replace(/\{date\}/g, date);
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfHeaderFooterClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [mode, setMode] = useState<'header-footer' | 'bates'>('header-footer');
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [hasResult, setHasResult] = useState(false);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultName, setResultName] = useState('');
  const [resultSize, setResultSize] = useState(0);
  const [resultIsZip, setResultIsZip] = useState(false);
  const [pageCount, setPageCount] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Shared typography
  const [fontId, setFontId] = useState('helvetica');
  const [fontSize, setFontSize] = useState(10);
  const [color, setColor] = useState('#333333');
  const [margin, setMargin] = useState<Margin>('small');

  // Header & footer slots
  const [slots, setSlots] = useState<Record<SlotKey, string>>({
    hLeft: '', hCenter: '', hRight: '',
    fLeft: '', fCenter: '', fRight: '',
  });

  // Bates settings
  const [batesPrefix, setBatesPrefix] = useState('');
  const [batesSuffix, setBatesSuffix] = useState('');
  const [batesStart, setBatesStart] = useState(1);
  const [batesDigits, setBatesDigits] = useState(6);
  const [batesZone, setBatesZone] = useState<Zone>('bottom-right');

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const resultUrlRef = useRef<string | null>(null);
  const fontBytesCacheRef = useRef<Map<string, ArrayBuffer>>(new Map());
  const measureCanvasRef = useRef<HTMLCanvasElement | null>(null);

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

  const originalFile = files[0] ?? null;
  const fontDef: FontDef = getFontById(fontId);
  const previewCss = getPreviewFontCss(fontDef, false, false);
  const isBates = mode === 'bates';
  const activeSlotCount = Object.values(slots).filter((v) => v.trim().length > 0).length;
  const colorRgb = (() => {
    const hex = /^#([0-9a-f]{6})$/i.test(color) ? color : '#333333';
    return {
      r: parseInt(hex.slice(1, 3), 16) / 255,
      g: parseInt(hex.slice(3, 5), 16) / 255,
      b: parseInt(hex.slice(5, 7), 16) / 255,
    };
  })();

  // Auto-close the mobile settings drawer when leaving the workspace
  useEffect(() => {
    if (files.length === 0 || hasResult) setSettingsOpen(false);
  }, [files.length, hasResult]);

  // ─── Upload handlers ───────────────────────────────────────────────────────
  const resetResult = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    setResultIsZip(false);
    setProgress(0);
  }, []);

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const pdfs = Array.from(newFiles).filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
    );
    if (pdfs.length === 0) {
      setError('Please pick PDF files (.pdf).');
      return;
    }
    setError(null);
    resetResult();
    setIsProcessing(false);
    setPageCount(0);
    setFiles((prev) => (isBates ? [...prev, ...pdfs] : [pdfs[0]]));
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buf = await pdfs[0].arrayBuffer();
        const doc = await PDFDocument.load(new Uint8Array(buf), { ignoreEncryption: true });
        if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
        setPageCount(doc.getPageCount());
      } catch {
        setPageCount(0);
      }
    })();
  }, [isBates, resetResult]);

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
          if (file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) pasted.push(file);
        }
      }
      if (pasted.length > 0) {
        addFiles(pasted);
        e.preventDefault();
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  useEffect(() => {
    return () => {
      if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(resultUrlRef.current);
      }
    };
  }, []);

  const removeFile = useCallback((idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  // ─── Preview render (page 1 of the first file) ─────────────────────────────
  useEffect(() => {
    let cancelled = false;
    async function renderPreview() {
      if (!originalFile || hasResult) return;
      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        const buf = await originalFile.arrayBuffer();
        const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
        if (cancelled) return;
        const page = await doc.getPage(1);
        const viewport = page.getViewport({ scale: 1 });
        const targetW = 620;
        const scale = Math.min(2, Math.max(0.4, targetW / viewport.width));
        const vp = page.getViewport({ scale });
        const canvas = previewCanvasRef.current;
        if (!canvas) return;
        canvas.width = Math.floor(vp.width);
        canvas.height = Math.floor(vp.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        await page.render({ canvasContext: ctx, viewport: vp, canvas } as never).promise;
      } catch {
        /* preview is best-effort */
      }
    }
    renderPreview();
    return () => { cancelled = true; };
  }, [originalFile, hasResult]);

  // ─── Font embed helper (shared by both modes) ──────────────────────────────
  const embedFont = useCallback(async (pdfDoc: import('pdf-lib').PDFDocument) => {
    const { StandardFonts } = await import('pdf-lib');
    const standardEnum = getStandardFontEnum(fontDef, false, false);
    try {
      if (standardEnum) return await pdfDoc.embedFont(StandardFonts[standardEnum]);
      if (fontDef.source === 'custom' && fontDef.ttfFile) {
        let ttfBytes = fontBytesCacheRef.current.get(fontDef.id);
        if (!ttfBytes) {
          const resp = await fetch(`/fonts/${fontDef.ttfFile}`);
          if (!resp.ok) throw new Error(`Font file ${fontDef.ttfFile} not available`);
          ttfBytes = await resp.arrayBuffer();
          fontBytesCacheRef.current.set(fontDef.id, ttfBytes);
        }
        return await pdfDoc.embedFont(ttfBytes, { subset: true });
      }
      return await pdfDoc.embedFont(StandardFonts.Helvetica);
    } catch {
      return pdfDoc.embedFont(StandardFonts.Helvetica);
    }
  }, [fontDef]);

  // ─── View-space anchor for a slot / zone ───────────────────────────────────
  const anchorFor = useCallback((align: 'left' | 'center' | 'right', vertical: 'top' | 'bottom' | 'middle', W: number, H: number) => {
    const m = MARGIN_PT[margin];
    const x = align === 'left' ? m + PAD : align === 'right' ? W - m - PAD : W / 2;
    const y = vertical === 'top' ? H - m - PAD - fontSize * 0.8 : vertical === 'bottom' ? m + PAD + fontSize * 0.3 : H / 2 + fontSize / 2;
    return { x, y };
  }, [margin, fontSize]);

  // ─── Engine: header & footer ───────────────────────────────────────────────
  const handleApplyHeaderFooter = useCallback(async () => {
    if (!originalFile) return;
    if (activeSlotCount === 0) {
      setError('Type text in at least one slot — header or footer, left / center / right.');
      return;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(10);
    setHasResult(false);
    setResultBytes(null);
    try {
      const { PDFDocument, rgb, degrees, StandardFonts } = await import('pdf-lib');
      const fontkit = (await import('@pdf-lib/fontkit')).default;
      setProgress(20);
      const bytes = new Uint8Array(await originalFile.arrayBuffer());
      setProgress(35);
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (pdfDoc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      pdfDoc.registerFontkit(fontkit);
      const fontObj = await embedFont(pdfDoc);
      setProgress(55);
      const total = pdfDoc.getPageCount();
      const pages = pdfDoc.getPages();
      const norm360 = (a: number) => ((Math.round(a || 0) % 360) + 360) % 360;
      const viewToPage = (vx: number, vy: number, rt: number, W: number, H: number) => {
        switch (rt) {
          case 90: return { x: W - vy, y: vx };
          case 180: return { x: W - vx, y: H - vy };
          case 270: return { x: vy, y: H - vx };
          default: return { x: vx, y: vy };
        }
      };
      const textColor = rgb(colorRgb.r, colorRgb.g, colorRgb.b);
      const helvFallback = await pdfDoc.embedFont(StandardFonts.Helvetica).catch(() => null);

      for (let i = 0; i < pages.length; i += 1) {
        const page = pages[i];
        const { width: W, height: H } = page.getSize();
        const rot = norm360(page.getRotation()?.angle ?? 0);
        for (const slot of SLOT_META) {
          const raw = slots[slot.key].trim();
          if (!raw) continue;
          const text = sanitizeWinAnsi(expandTokens(raw, i + 1, total));
          if (!text) continue;
          const vertical = slot.band === 'header' ? 'top' : 'bottom';
          const a = anchorFor(slot.align, vertical, W, H);
          const p = viewToPage(a.x, a.y, rot, W, H);
          let textWidth = 0;
          try { textWidth = fontObj.widthOfTextAtSize(text, fontSize); } catch { textWidth = text.length * fontSize * 0.5; }
          const drawX = slot.align === 'left' ? p.x : p.x - textWidth;
          try {
            page.drawText(text, { x: drawX, y: p.y, size: fontSize, font: fontObj, color: textColor, rotate: degrees(rot) });
          } catch {
            if (helvFallback) {
              try {
                const hw = helvFallback.widthOfTextAtSize(text, fontSize);
                page.drawText(text, { x: slot.align === 'left' ? p.x : p.x - hw, y: p.y, size: fontSize, font: helvFallback, color: textColor, rotate: degrees(rot) });
              } catch { /* give up on this slot silently */ }
            }
          }
        }
        setProgress(55 + Math.round(((i + 1) / pages.length) * 40));
      }
      const out = await pdfDoc.save({ useObjectStreams: false });
      setProgress(98);
      setResultBytes(new Uint8Array(out));
      setResultName(originalFile.name.replace(/\.pdf$/i, '') + '-header-footer.pdf');
      setResultSize(out.length);
      setResultIsZip(false);
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while adding the header and footer. Try a different PDF.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [originalFile, slots, activeSlotCount, fontSize, embedFont, anchorFor, colorRgb]);

  // ─── Engine: Bates numbering (continuous across files) ─────────────────────
  const handleApplyBates = useCallback(async () => {
    if (files.length === 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setHasResult(false);
    setResultBytes(null);
    try {
      const { PDFDocument, rgb, degrees } = await import('pdf-lib');
      const fontkit = (await import('@pdf-lib/fontkit')).default;
      const JSZip = (await import('jszip')).default;
      setProgress(10);
      const prefix = sanitizeWinAnsi(batesPrefix);
      const suffix = sanitizeWinAnsi(batesSuffix);
      const digits = Math.max(1, Math.min(12, Math.floor(batesDigits)));
      let counter = Math.max(1, Math.floor(batesStart));
      const outputs: Array<{ name: string; bytes: Uint8Array }> = [];
      const textColor = rgb(colorRgb.r, colorRgb.g, colorRgb.b);
      const norm360 = (a: number) => ((Math.round(a || 0) % 360) + 360) % 360;
      const viewToPage = (vx: number, vy: number, rt: number, W: number, H: number) => {
        switch (rt) {
          case 90: return { x: W - vy, y: vx };
          case 180: return { x: W - vx, y: H - vy };
          case 270: return { x: vy, y: H - vx };
          default: return { x: vx, y: vy };
        }
      };
      const zoneAlign = (batesZone.endsWith('left') ? 'left' : batesZone.endsWith('right') ? 'right' : 'center') as 'left' | 'center' | 'right';
      const zoneVert = (batesZone.startsWith('top') ? 'top' : batesZone.startsWith('bottom') ? 'bottom' : 'middle') as 'top' | 'bottom' | 'middle';

      for (let f = 0; f < files.length; f += 1) {
        const file = files[f];
        const bytes = new Uint8Array(await file.arrayBuffer());
        const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        if (pdfDoc.isEncrypted) throw new Error(`"${file.name}" looks password-protected. Remove the password first, then try again.`);
        pdfDoc.registerFontkit(fontkit);
        const fontObj = await embedFont(pdfDoc);
        const pages = pdfDoc.getPages();
        for (let i = 0; i < pages.length; i += 1) {
          const page = pages[i];
          const { width: W, height: H } = page.getSize();
          const rot = norm360(page.getRotation()?.angle ?? 0);
          const text = `${prefix}${String(counter).padStart(digits, '0')}${suffix}`;
          const a = anchorFor(zoneAlign, zoneVert, W, H);
          const p = viewToPage(a.x, a.y, rot, W, H);
          let textWidth = 0;
          try { textWidth = fontObj.widthOfTextAtSize(text, fontSize); } catch { textWidth = text.length * fontSize * 0.5; }
          try {
            page.drawText(text, {
              x: zoneAlign === 'left' ? p.x : p.x - textWidth,
              y: p.y,
              size: fontSize,
              font: fontObj,
              color: textColor,
              rotate: degrees(rot),
            });
          } catch { /* skip glyph errors silently */ }
          counter += 1;
        }
        const out = await pdfDoc.save({ useObjectStreams: false });
        outputs.push({ name: file.name.replace(/\.pdf$/i, '') + '-bates.pdf', bytes: new Uint8Array(out) });
        setProgress(10 + Math.round(((f + 1) / files.length) * 85));
      }

      if (outputs.length === 1) {
        setResultBytes(outputs[0].bytes);
        setResultName(outputs[0].name);
        setResultSize(outputs[0].bytes.length);
        setResultIsZip(false);
      } else {
        const zip = new JSZip();
        for (const o of outputs) zip.file(o.name, o.bytes);
        const zipped = new Uint8Array(await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }));
        setResultBytes(zipped);
        setResultName('bates-numbered-pdfs.zip');
        setResultSize(zipped.length);
        setResultIsZip(true);
      }
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while stamping Bates numbers. Try different PDFs.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [files, batesPrefix, batesSuffix, batesStart, batesDigits, batesZone, fontSize, embedFont, anchorFor, colorRgb]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (!resultBytes) return;
    const blob = new Blob([resultBytes as unknown as BlobPart], { type: resultIsZip ? 'application/zip' : 'application/pdf' });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = resultName || (resultIsZip ? 'bates-numbered-pdfs.zip' : 'header-footer.pdf');
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      if (resultUrlRef.current === url) {
        URL.revokeObjectURL(url);
        resultUrlRef.current = null;
      }
    }, 1500);
  }, [resultBytes, resultName, resultIsZip]);

  const handleReset = useCallback(() => {
    resetResult();
    setFiles([]);
    setPageCount(0);
    setError(null);
    setIsProcessing(false);
    setSlots({ hLeft: '', hCenter: '', hRight: '', fLeft: '', fCenter: '', fRight: '' });
    setBatesPrefix('');
    setBatesSuffix('');
    setBatesStart(1);
    setBatesDigits(6);
    setBatesZone('bottom-right');
    setFontId('helvetica');
  }, [resetResult]);

  // ─── Preview overlay math (page-1 slots) ───────────────────────────────────
  const previewOverlay = (() => {
    if (!originalFile || hasResult || isBates) return null;
    const canvas = previewCanvasRef.current;
    const cw = canvas?.width ?? 0;
    const ch = canvas?.height ?? 0;
    if (!cw || !ch) return null;
    const Wpt = 595; const Hpt = Math.round((ch / cw) * Wpt);
    const scale = cw / Wpt;
    const measure = (text: string, px: number) => {
      const c = measureCanvasRef.current ?? (measureCanvasRef.current = document.createElement('canvas'));
      const ctx = c.getContext('2d');
      if (!ctx) return 0;
      ctx.font = `${previewCss.fontStyle === 'italic' ? 'italic ' : ''}${previewCss.fontWeight === 'bold' ? '700 ' : '400 '}${px}px ${previewCss.fontFamily}`;
      return ctx.measureText(text).width;
    };
    return SLOT_META.filter((s) => slots[s.key].trim()).map((s) => {
      const text = expandTokens(slots[s.key].trim(), 1, Math.max(1, pageCount || 1));
      const px = fontSize * scale;
      const w = measure(text, px);
      const vertical = s.band === 'header' ? 'top' : 'bottom';
      const a = anchorFor(s.align, vertical, Wpt, Hpt);
      const left = s.align === 'left' ? a.x * scale : s.align === 'center' ? a.x * scale - w / 2 : a.x * scale - w;
      const top = (Hpt - a.y) * scale - px;
      return (
        <span
          key={s.key}
          style={{
            position: 'absolute',
            left: `${Math.max(0, left)}px`,
            top: `${Math.max(0, top)}px`,
            fontFamily: previewCss.fontFamily,
            fontWeight: previewCss.fontWeight,
            fontStyle: previewCss.fontStyle,
            fontSize: `${px}px`,
            lineHeight: 1.2,
            color,
            whiteSpace: 'pre',
            textShadow: '0 0 3px rgba(255,255,255,0.9)',
          }}
        >
          {text}
        </span>
      );
    });
  })();

  // Bates preview overlay for page 1
  const batesPreviewText = `${sanitizeWinAnsi(batesPrefix)}${String(Math.max(1, Math.floor(batesStart))).padStart(Math.max(1, Math.min(12, Math.floor(batesDigits))), '0')}${sanitizeWinAnsi(batesSuffix)}`;
  const batesOverlay = (() => {
    if (!originalFile || hasResult || !isBates) return null;
    const canvas = previewCanvasRef.current;
    const cw = canvas?.width ?? 0;
    const ch = canvas?.height ?? 0;
    if (!cw || !ch) return null;
    const Wpt = 595; const Hpt = Math.round((ch / cw) * Wpt);
    const scale = cw / Wpt;
    const zoneAlign = (batesZone.endsWith('left') ? 'left' : batesZone.endsWith('right') ? 'right' : 'center') as 'left' | 'center' | 'right';
    const zoneVert = (batesZone.startsWith('top') ? 'top' : batesZone.startsWith('bottom') ? 'bottom' : 'middle') as 'top' | 'bottom' | 'middle';
    const a = anchorFor(zoneAlign, zoneVert, Wpt, Hpt);
    const px = fontSize * scale;
    const measure = (text: string) => {
      const c = measureCanvasRef.current ?? (measureCanvasRef.current = document.createElement('canvas'));
      const ctx = c.getContext('2d');
      if (!ctx) return 0;
      ctx.font = `400 ${px}px ${previewCss.fontFamily}`;
      return ctx.measureText(text).width;
    };
    const w = measure(batesPreviewText);
    const left = zoneAlign === 'left' ? a.x * scale : zoneAlign === 'center' ? a.x * scale - w / 2 : a.x * scale - w;
    const top = (Hpt - a.y) * scale - px;
    return (
      <span
        style={{
          position: 'absolute',
          left: `${Math.max(0, left)}px`,
          top: `${Math.max(0, top)}px`,
          fontFamily: previewCss.fontFamily,
          fontWeight: previewCss.fontWeight,
          fontSize: `${px}px`,
          lineHeight: 1.2,
          color,
          whiteSpace: 'pre',
          textShadow: '0 0 3px rgba(255,255,255,0.9)',
        }}
      >
        {batesPreviewText}
      </span>
    );
  })();

  const actionDisabled = isProcessing || (isBates ? files.length === 0 : !originalFile);

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!originalFile && (
          <PdfToolHero
            icon={<Stamp className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Header & Footer"
            tagline="Add header and footer text to every page of a PDF — left, center, right, with live tokens for page numbers, totals, and dates. Plus legal-style Bates numbering across many files. 100% browser-based — your PDF never leaves your device."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
            {!originalFile ? (
              <div className="max-w-2xl mx-auto">
                <PdfUploadDropzone
                  fileInputRef={fileInputRef}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onFileInput={handleFileInput}
                  dragOver={dragOver}
                  isProcessing={isProcessing}
                  error={error}
                  ariaLabel="Upload a PDF: click, drag and drop, or paste from clipboard"
                  accept="application/pdf,.pdf"
                  multiple
                  buttonLabel="Select PDF files"
                />
              </div>
            ) : hasResult ? (
              <div className="max-w-2xl mx-auto">
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                        {resultIsZip ? <FileArchive className="h-5 w-5 sm:h-6 sm:w-6" /> : <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">
                          {resultIsZip ? 'Your Bates-numbered PDFs are ready!' : 'Your stamped PDF is ready!'}
                        </div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">{resultName} · {formatBytes(resultSize)}</div>
                      </div>
                      <Button
                        onClick={handleDownload}
                        className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                      >
                        <Download className="h-4 w-4" /> Download
                      </Button>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button variant="outline" onClick={handleReset} className="rounded-full px-5 py-2.5 h-auto">
                        <RotateCw className="h-3.5 w-3.5" /> Start over
                      </Button>
                      <a href="/" className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4">Back to home</a>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/pdf-header-footer/" />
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
                    multiple
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title={isBates ? 'Bates Numbering' : 'Add Header & Footer'}
                    icon={<Stamp className="h-5 w-5" />}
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
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    progress={isProcessing ? progress : null}
                    actionLabel={isBates ? 'Stamp Bates Numbers' : 'Add Header & Footer'}
                    onAction={isBates ? handleApplyBates : handleApplyHeaderFooter}
                    isProcessing={isProcessing}
                    actionDisabled={actionDisabled}
                    actionHint={isBates
                      ? (files.length > 1 ? `${files.length} PDFs — the number runs continuously across all files.` : undefined)
                      : (activeSlotCount > 0 ? `${activeSlotCount} slot${activeSlotCount === 1 ? '' : 's'} will be stamped on every page.` : 'Type text in at least one slot.')}
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        <div className="flex flex-col items-center justify-center flex-1 py-4">
                          <div className="group/card relative mx-auto rounded-none bg-white dark:bg-slate-900 shadow-[0_8px_30px_rgba(34,36,212,0.12)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)] overflow-hidden w-[min(100%,calc(58vh_*_0.75))] lg:w-[min(100%,calc((100dvh_-_57px_-_6rem)_*_0.75))] border border-indigo-100 dark:border-slate-700" style={{ aspectRatio: '3 / 4' }}>
                            <canvas ref={previewCanvasRef} className="absolute inset-0 m-auto bg-white" style={{ maxWidth: '100%', maxHeight: '100%' }} />
                            {previewOverlay}
                            {batesOverlay}
                            {pageCount > 0 ? (
                              <span className="absolute top-2 left-2 inline-flex items-center justify-center h-6 min-w-6 px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold tabular-nums">{pageCount}</span>
                            ) : null}
                            <span className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 inline-flex items-center max-w-[45%] h-6 px-2.5 rounded-full bg-white/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 shadow-sm">
                              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                                {originalFile.name} · {formatBytes(originalFile.size)}{pageCount > 0 ? ` · ${pageCount} page${pageCount === 1 ? '' : 's'}` : ''}
                              </span>
                            </span>
                            <div className="absolute top-2 right-2 flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => removeFile(0)}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-none bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
                                aria-label={`Remove ${originalFile.name}`}
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                              </button>
                            </div>
                          </div>
                          <p className="mt-3 text-[11px] sm:text-xs text-muted-foreground text-center max-w-md">
                            Live preview of page 1 — the exact text, font, size, position, and margin you picked. Slots with text are stamped on every page.
                          </p>
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="flex flex-col h-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-3">
                        <div className="grid grid-cols-2 gap-2">
                          <PdfModeTab active={mode === 'header-footer'} onClick={() => setMode('header-footer')} icon={<Type className="h-4 w-4" />} label="Header & Footer" />
                          <PdfModeTab active={mode === 'bates'} onClick={() => setMode('bates')} icon={<Hash className="h-4 w-4" />} label="Bates Numbering" />
                        </div>

                        {!isBates ? (
                          <>
                            <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Header</div>
                            {SLOT_META.filter((s) => s.band === 'header').map((s) => (
                              <div key={s.key}>
                                <label className="block text-xs font-bold text-foreground mb-1" htmlFor={`slot-${s.key}`}>{s.label}</label>
                                <Input
                                  id={`slot-${s.key}`}
                                  value={slots[s.key]}
                                  onChange={(e) => setSlots((p) => ({ ...p, [s.key]: e.target.value }))}
                                  placeholder={s.key === 'hCenter' ? 'Company name' : s.key === 'hRight' ? '{date}' : 'Leave empty'}
                                  className="h-9 text-sm"
                                />
                              </div>
                            ))}
                            <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide pt-1">Footer</div>
                            {SLOT_META.filter((s) => s.band === 'footer').map((s) => (
                              <div key={s.key}>
                                <label className="block text-xs font-bold text-foreground mb-1" htmlFor={`slot-${s.key}`}>{s.label}</label>
                                <Input
                                  id={`slot-${s.key}`}
                                  value={slots[s.key]}
                                  onChange={(e) => setSlots((p) => ({ ...p, [s.key]: e.target.value }))}
                                  placeholder={s.key === 'fCenter' ? 'Page {n} of {total}' : 'Leave empty'}
                                  className="h-9 text-sm"
                                />
                              </div>
                            ))}
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <span className="text-[11px] text-muted-foreground">Tokens:</span>
                              {[
                                { t: '{n}', d: 'page number' },
                                { t: '{total}', d: 'total pages' },
                                { t: '{date}', d: "today's date" },
                              ].map((tk) => (
                                <button
                                  key={tk.t}
                                  type="button"
                                  title={tk.d}
                                  onClick={() => {
                                    const firstEmpty = (['fCenter', 'fLeft', 'fRight', 'hCenter', 'hLeft', 'hRight'] as SlotKey[]).find((k) => slots[k].trim() === '');
                                    if (firstEmpty) setSlots((p) => ({ ...p, [firstEmpty]: (p[firstEmpty] ? p[firstEmpty] + ' ' : '') + tk.t }));
                                  }}
                                  className="inline-flex items-center h-6 px-2 rounded-full bg-muted text-[11px] font-mono text-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
                                >
                                  {tk.t}
                                </button>
                              ))}
                            </div>
                          </>
                        ) : (
                          <>
                            <div>
                              <label className="block text-xs font-bold text-foreground mb-1" htmlFor="bates-prefix">Prefix (optional)</label>
                              <Input id="bates-prefix" value={batesPrefix} onChange={(e) => setBatesPrefix(e.target.value)} placeholder="ABC-" className="h-9 text-sm" />
                              <p className="text-[11px] text-muted-foreground mt-1">Text before every number, like &quot;ABC-&quot;.</p>
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-foreground mb-1" htmlFor="bates-suffix">Suffix (optional)</label>
                              <Input id="bates-suffix" value={batesSuffix} onChange={(e) => setBatesSuffix(e.target.value)} placeholder="-REV" className="h-9 text-sm" />
                              <p className="text-[11px] text-muted-foreground mt-1">Text after every number.</p>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-xs font-bold text-foreground mb-1" htmlFor="bates-start">Start at</label>
                                <Input id="bates-start" type="number" min={1} value={batesStart} onChange={(e) => setBatesStart(Math.max(1, parseInt(e.target.value || '1', 10) || 1))} className="h-9 text-sm" />
                              </div>
                              <div>
                                <label className="block text-xs font-bold text-foreground mb-1" htmlFor="bates-digits">Zero padding</label>
                                <Input id="bates-digits" type="number" min={1} max={12} value={batesDigits} onChange={(e) => setBatesDigits(Math.max(1, Math.min(12, parseInt(e.target.value || '6', 10) || 6)))} className="h-9 text-sm" />
                              </div>
                            </div>
                            <p className="text-[11px] text-muted-foreground">Example: <span className="font-mono">{batesPrefix || ''}{String(batesStart).padStart(Math.max(1, Math.min(12, batesDigits)), '0')}{batesSuffix || ''}</span></p>
                            <div>
                              <div className="text-xs font-bold text-foreground mb-1">Position on page</div>
                              <div className="grid grid-cols-3 gap-1">
                                {ZONES.map((z) => (
                                  <button
                                    key={z}
                                    type="button"
                                    onClick={() => setBatesZone(z)}
                                    aria-pressed={batesZone === z}
                                    className={'h-8 rounded border text-[10px] font-medium transition-colors ' + (batesZone === z ? 'bg-primary text-primary-foreground border-primary' : 'bg-background border-border hover:border-primary/50')}
                                  >
                                    {z.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')}
                                  </button>
                                ))}
                              </div>
                            </div>
                            {files.length > 1 && (
                              <div className="rounded border border-border/60 bg-muted/30 p-2 space-y-1.5 max-h-40 overflow-y-auto">
                                <div className="text-[11px] font-bold text-foreground">{files.length} PDFs — one continuous sequence</div>
                                {files.map((f, i) => (
                                  <div key={i} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                    <span className="inline-flex items-center justify-center h-4 min-w-4 px-1 rounded bg-primary/15 text-primary font-bold tabular-nums">{i + 1}</span>
                                    <span className="truncate flex-1">{f.name}</span>
                                    <button type="button" onClick={() => removeFile(i)} className="text-muted-foreground hover:text-red-500" aria-label={`Remove ${f.name}`}>×</button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </>
                        )}

                        <div className="border-t border-border/50 pt-2 space-y-2">
                          <div>
                            <label className="block text-xs font-bold text-foreground mb-1" htmlFor="hf-font">Font</label>
                            <select
                              id="hf-font"
                              value={fontId}
                              onChange={(e) => setFontId(e.target.value)}
                              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                            >
                              {FONT_OPTIONS.map((id) => {
                                const d = getFontById(id);
                                return <option key={id} value={id}>{d ? d.name : id}</option>;
                              })}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-foreground mb-1" htmlFor="hf-size">Font size — {fontSize} pt</label>
                            <input id="hf-size" type="range" min={6} max={48} step={1} value={fontSize} onChange={(e) => setFontSize(parseInt(e.target.value, 10))} className="w-full accent-[hsl(var(--primary))]" />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-xs font-bold text-foreground mb-1" htmlFor="hf-color">Text color</label>
                              <input id="hf-color" type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-full rounded-md border border-input bg-background cursor-pointer" />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-foreground mb-1" htmlFor="hf-margin">Margin</label>
                              <select id="hf-margin" value={margin} onChange={(e) => setMargin(e.target.value as Margin)} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                                <option value="none">None (2 pt)</option>
                                <option value="small">Small (8 pt)</option>
                                <option value="medium">Medium (28 pt)</option>
                                <option value="large">Large (56 pt)</option>
                              </select>
                            </div>
                          </div>
                          <p className="text-[11px] text-muted-foreground">Margin keeps the text clear of the page edge so it never gets cut off in print.</p>
                        </div>

                        <button
                          type="button"
                          onClick={openSettingsNow}
                          className="lg:hidden fixed bottom-20 right-4 z-[180] inline-flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold shadow-lg"
                        >
                          <Settings2 className="h-4 w-4" /> Settings
                        </button>
                      </div>
                    }
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {!originalFile && (
          <>
            <section className="bg-background">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-6xl mx-auto">
                  {FEATURE_CARDS.map((f, i) => (
                    <Card key={i} className="border-border/40">
                      <CardContent className="p-4 sm:p-5">
                        <div className={`inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br ${f.color} text-white mb-3`}>
                          <f.icon className="h-5 w-5" />
                        </div>
                        <h3 className="text-sm font-bold text-foreground mb-1">{f.title}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </section>

            <section className="bg-muted/20">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="max-w-6xl mx-auto">
                  <div className="text-center mb-6 sm:mb-10">
                    <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Three Steps, Ten Seconds</h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {HOW_IT_WORKS.map((s, i) => (
                      <div key={i} className="rounded-lg border border-border/40 bg-card p-4 sm:p-5">
                        <s.icon className="h-6 w-6 text-primary mb-3" />
                        <h3 className="text-sm font-bold text-foreground mb-1.5">{s.title}</h3>
                        <p className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed">{s.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section className="bg-background">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="max-w-6xl mx-auto">
                  <div className="text-center mb-6 sm:mb-10">
                    <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Stamps Headers, Footers & Bates Numbers?</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {USE_CASES.map((u, i) => (
                      <div key={i} className="rounded-lg border border-border/40 bg-card p-4">
                        <u.icon className="h-5 w-5 text-primary mb-2" />
                        <h3 className="text-sm font-bold text-foreground mb-1">{u.name}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">{u.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Common Questions</h2>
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

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Stamp Your PDF?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Six slots, live tokens, Bates numbering. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <Stamp className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-page-numbers/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Page Numbers</a>{' · '}
              <a href="/pdf-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Watermark</a>{' · '}
              <a href="/pdf-add-text/" className="text-white/80 underline underline-offset-2 hover:text-white">Add Text to PDF</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-protect/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Protect</a>
            </div>
          </div>
        </section>

        {!originalFile && <RelatedPdfTools currentHref="/pdf-header-footer/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
