'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import {
  Stamp,
  UploadCloud,
  Download,
  Loader2,
  Settings2,
  Zap,
  Shield,
  Star,
  Layers,
  ArrowRight,
  MousePointerClick,
  FileDown,
  FileText,
  Smartphone,
  Boxes,
  FileType,
  FileImage,
  RotateCw,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Stamp, label: 'Text Watermark', detail: 'DRAFT · CONFIDENTIAL · BRAND' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark from us' },
  { icon: Zap, label: 'Customize Everything', detail: 'Size, color, opacity, angle' },
];

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Watermark', desc: 'Type your text, pick a position, click Add Watermark. The new PDF is ready in seconds. No waiting, no page reload, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no copies.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Settings2, title: 'Full Control', desc: 'Set the text, font size, color, opacity, position, and rotation. Get exactly the watermark you want — faint and center, or bold and corner.', color: 'from-amber-600 to-amber-500' },
  { icon: Stamp, title: 'Stamp Every Page', desc: 'The watermark goes on every page of the PDF in one click. Perfect for DRAFT, CONFIDENTIAL, copyright, or brand labels.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Mark Drafts', desc: 'Add a big "DRAFT" watermark across the center of every page so readers know the file is not final. Set opacity low so text stays readable.' },
  { icon: Shield, name: 'Label Confidential', desc: 'Stamp "CONFIDENTIAL" diagonally on every page before you share a contract, a report, or an internal document.' },
  { icon: Stamp, name: 'Brand Your PDFs', desc: 'Add your company or website name to the corner of every page. Free branding for slide decks, white papers, and ebooks.' },
  { icon: Smartphone, name: 'Date and Time', desc: 'Add the date a document was approved or printed. The text watermark can include any text — dates, names, version numbers.' },
  { icon: Boxes, name: 'Version Stamps', desc: 'Mark slide decks with "v1.0", "v2.0", or "REVIEW COPY" so readers always know which version they are reading.' },
  { icon: FileType, name: 'Copyright Notice', desc: 'Add a small "© 2024 Your Name" to the bottom corner of every page so anyone who copies the PDF knows who owns it.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Type Text and Pick Options', desc: 'Type your watermark text. Pick font size, color, opacity, position, and rotation. See all the options on one panel.' },
  { icon: FileDown, title: '3. Add Watermark and Download', desc: 'Click "Add Watermark". The tool stamps every page with your text. Then click "Download" to save the watermarked PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF watermark tool free?', a: 'Yes. 100% free. No signup, no account, no daily limit. We do not add our own watermark to your file. Watermark one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF watermark tool work?', a: 'The tool loads your PDF in your browser using the pdf-lib JavaScript library. It loops through every page and calls page.drawText() with your text, font size, color, opacity, rotation, and position. The result is saved as a new PDF. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All watermarking happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'Can I pick the position of the watermark?', a: 'Yes. Choose Center, Top-left, Top-right, Bottom-left, Bottom-right, Top-center, Bottom-center, Left-center, or Right-center. The tool calculates the right x and y for each page based on the page size.' },
  { q: 'Can I make the watermark transparent?', a: 'Yes. The opacity slider runs from 10% to 100%. Lower opacity makes a faint, see-through watermark behind the text. Higher opacity makes a solid, bold watermark on top.' },
  { q: 'Can I rotate the watermark?', a: 'Yes. Pick any rotation from -180° to +180°. Common choices are 0° (straight), 45° (diagonal), and -45° (the other diagonal). A diagonal watermark across the center is the classic draft stamp look.' },
  { q: 'What font does the watermark use?', a: 'The tool uses the Helvetica Bold standard PDF font, which is built into every PDF viewer. Your watermark will look the same on every device. We do not embed a custom font because that would bloat your file.' },
  { q: 'Can I add an image watermark instead of text?', a: 'No. This tool adds text watermarks only. For an image watermark or logo stamp, use a dedicated PDF editor. This tool is the easy, free way to add a text watermark — DRAFT, CONFIDENTIAL, your name, a date, or a brand.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type WmPosition = 'center' | 'top-left' | 'top-center' | 'top-right' | 'right-center' | 'bottom-right' | 'bottom-center' | 'bottom-left' | 'left-center';

const POSITION_LABELS: Record<WmPosition, string> = {
  'center': 'Center',
  'top-left': 'Top Left',
  'top-center': 'Top Center',
  'top-right': 'Top Right',
  'right-center': 'Right Center',
  'bottom-right': 'Bottom Right',
  'bottom-center': 'Bottom Center',
  'bottom-left': 'Bottom Left',
  'left-center': 'Left Center',
};

const POSITION_OPTIONS: WmPosition[] = [
  'top-left', 'top-center', 'top-right',
  'left-center', 'center', 'right-center',
  'bottom-left', 'bottom-center', 'bottom-right',
];

const PRESET_COLORS = [
  { name: 'Black', hex: '#000000' },
  { name: 'Red', hex: '#FF0000' },
  { name: 'Orange', hex: '#FF8C00' },
  { name: 'Amber', hex: '#F59E0B' },
  { name: 'Green', hex: '#16A34A' },
  { name: 'Blue', hex: '#2563EB' },
  { name: 'Purple', hex: '#7C3AED' },
  { name: 'Gray', hex: '#6B7280' },
];

// Font options as required by iLovePDF spec. Maps to pdf-lib StandardFonts.
type WmFont = 'Helvetica' | 'HelveticaBold' | 'Times' | 'TimesBold' | 'Courier' | 'CourierBold';
const FONT_OPTIONS: { key: WmFont; label: string; css: string }[] = [
  { key: 'Helvetica', label: 'Helvetica', css: 'Helvetica, Arial, sans-serif' },
  { key: 'HelveticaBold', label: 'Helvetica Bold', css: 'Helvetica, Arial, sans-serif' },
  { key: 'Times', label: 'Times', css: 'Times, "Times New Roman", serif' },
  { key: 'TimesBold', label: 'Times Bold', css: 'Times, "Times New Roman", serif' },
  { key: 'Courier', label: 'Courier', css: 'Courier, "Courier New", monospace' },
  { key: 'CourierBold', label: 'Courier Bold', css: 'Courier, "Courier New", monospace' },
];

// Map UI font key to a pdf-lib StandardFonts enum value. The StandardFonts
// enum is passed in at call-time so we don't need to bundle pdf-lib at module
// load — keeps the watermark tool's JS light until the user actually clicks
// "Add Watermark".
type StdFontLike = 'Helvetica' | 'HelveticaBold' | 'TimesRoman' | 'TimesRomanBold' | 'Courier' | 'CourierBold';
function fontKeyToStdFont<T extends StdFontLike>(key: WmFont, stdFonts: Record<StdFontLike, T>): T {
  switch (key) {
    case 'Helvetica': return stdFonts.Helvetica;
    case 'HelveticaBold': return stdFonts.HelveticaBold;
    case 'Times': return stdFonts.TimesRoman;
    case 'TimesBold': return stdFonts.TimesRomanBold;
    case 'Courier': return stdFonts.Courier;
    case 'CourierBold': return stdFonts.CourierBold;
  }
}

type WmLayer = 'over' | 'under';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const m = hex.replace('#', '').match(/.{2}/g);
  if (!m || m.length < 3) return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(m[0], 16) / 255,
    g: parseInt(m[1], 16) / 255,
    b: parseInt(m[2], 16) / 255,
  };
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfWatermarkClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [wmText, setWmText] = useState<string>('DRAFT');
  const [fontSize, setFontSize] = useState<number>(48);
  const [color, setColor] = useState<string>('#FF0000');
  const [opacity, setOpacity] = useState<number>(30);
  const [position, setPosition] = useState<WmPosition>('center');
  const [rotation, setRotation] = useState<number>(45);
  const [font, setFont] = useState<WmFont>('HelveticaBold');
  const [layer, setLayer] = useState<WmLayer>('over');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultBlobUrlRef = useRef<string | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    };
  }, []);

  // ─── Render first page of uploaded PDF to canvas (real preview, under watermark overlay) ───
  useEffect(() => {
    let cancelled = false;
    async function renderPreview() {
      if (!pdfFile) return;
      try {
        const pdfjs = await import('pdfjs-dist');
        // @ts-expect-error – worker URL is fine at runtime
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        const canvas = previewCanvasRef.current;
        if (!canvas) return;
        const buf = await pdfFile.arrayBuffer();
        const doc = await pdfjs.getDocument({ data: buf }).promise;
        if (cancelled) return;
        const page = await doc.getPage(1);
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) return;
        const targetWidth = 260;
        const viewportBase = page.getViewport({ scale: 1 });
        const scale = targetWidth / viewportBase.width;
        const viewport = page.getViewport({ scale });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.maxWidth = '100%';
        canvas.style.maxHeight = '100%';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
      } catch {
        // pdfjs failed to load or render — watermark overlay still shows on blank page
      }
    }
    renderPreview();
    return () => { cancelled = true; };
  }, [pdfFile]);

  // ─── Load PDF to read page count ───
  const loadPdf = useCallback(async (file: File) => {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    setIsReading(true);
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setNumPages(null);
    setPdfFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const buf = await file.arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      setNumPages(doc.getPageCount());
    } catch {
      setError('Could not read that PDF. It may be damaged or password-protected.');
      setPdfFile(null);
      setNumPages(null);
    } finally {
      setIsReading(false);
    }
  }, []);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadPdf(file);
    e.target.value = '';
  }, [loadPdf]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadPdf(file);
  }, [loadPdf]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type === 'application/pdf') {
          const file = items[i].getAsFile();
          if (file) {
            loadPdf(file);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadPdf]);

  // When any option changes, clear previous result so the user re-runs
  const clearResult = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setError(null);
  }, []);

  const onTextChange = useCallback((v: string) => { setWmText(v); clearResult(); }, [clearResult]);
  const onFontSizeChange = useCallback((v: number) => { setFontSize(v); clearResult(); }, [clearResult]);
  const onColorChange = useCallback((v: string) => { setColor(v); clearResult(); }, [clearResult]);
  const onOpacityChange = useCallback((v: number) => { setOpacity(v); clearResult(); }, [clearResult]);
  const onPositionChange = useCallback((v: WmPosition) => { setPosition(v); clearResult(); }, [clearResult]);
  const onRotationChange = useCallback((v: number) => { setRotation(v); clearResult(); }, [clearResult]);
  const onFontChange = useCallback((v: WmFont) => { setFont(v); clearResult(); }, [clearResult]);
  const onLayerChange = useCallback((v: WmLayer) => { setLayer(v); clearResult(); }, [clearResult]);

  // ─── Add watermark using pdf-lib drawText ───
  const handleAddWatermark = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    if (!wmText.trim()) {
      setError('Type the watermark text first.');
      return;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    try {
      const { PDFDocument, StandardFonts, rgb, degrees } = await import('pdf-lib');
      setProgressLabel('Reading file...');
      setProgress(20);
      const bytes = await pdfFile.arrayBuffer();
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const stdFont = fontKeyToStdFont(font, StandardFonts);
      const fontObj = await pdfDoc.embedFont(stdFont);
      setProgressLabel('Drawing watermark...');
      setProgress(50);
      const pages = pdfDoc.getPages();
      const text = wmText.slice(0, 200); // hard cap to keep file small
      // Convert opacity 0-100 to 0-1
      const op = Math.max(0, Math.min(1, opacity / 100));
      const { r, g, b } = hexToRgb(color);
      const textColor = rgb(r, g, b);
      // Measure text width for positioning
      let textWidth = 0;
      try {
        textWidth = fontObj.widthOfTextAtSize(text, fontSize);
      } catch {
        textWidth = text.length * fontSize * 0.55; // rough fallback
      }
      const textHeight = fontSize;
      const margin = Math.max(8, fontSize * 0.3); // breath around the text

      // The rotation in pdf-lib is applied around the (x, y) origin (bottom-left of text baseline).
      // For center positioning with rotation, compute the offset so the rotated text stays centered.
      const rad = (rotation * Math.PI) / 180;
      const cos = Math.abs(Math.cos(rad));
      const sin = Math.abs(Math.sin(rad));
      const rotW = textWidth * cos + textHeight * sin;
      const rotH = textWidth * sin + textHeight * cos;

      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        const { width, height } = page.getSize();
        let x: number;
        let y: number;
        // We want the rotated bounding box centered in the chosen zone.
        switch (position) {
          case 'top-left':
            x = margin;
            y = height - margin - textHeight;
            break;
          case 'top-center':
            x = (width - rotW) / 2;
            y = height - margin - textHeight;
            break;
          case 'top-right':
            x = width - margin - rotW;
            y = height - margin - textHeight;
            break;
          case 'right-center':
            x = width - margin - rotW;
            y = (height - rotH) / 2;
            break;
          case 'bottom-right':
            x = width - margin - rotW;
            y = margin;
            break;
          case 'bottom-center':
            x = (width - rotW) / 2;
            y = margin;
            break;
          case 'bottom-left':
            x = margin;
            y = margin;
            break;
          case 'left-center':
            x = margin;
            y = (height - rotH) / 2;
            break;
          case 'center':
          default:
            x = (width - rotW) / 2;
            y = (height - rotH) / 2;
            break;
        }
        // Layer "over": drawText appends ops to the END of the page's content
        // stream — the watermark sits ON TOP of existing page content.
        // Layer "under": pdf-lib does not expose a clean "prepend" API, so
        // for "under" we use page.node's low-level access: snapshot the
        // existing content stream operators, then redraw them AFTER the
        // watermark text. The watermark content appears first in the stream
        // → PDF viewers render it UNDER the original page content.
        if (layer === 'under') {
          // Snapshot the original content stream operators so we can
          // replay them on top of the watermark.
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const node = (page as any).node;
          let existingOps: unknown[] = [];
          try {
            // pdf-lib internal: get normalized content stream operators
            node.normalizeContentStream?.();
            const contentStream = node.getOrCreateContentStream?.();
            if (contentStream?.operators) {
              existingOps = [...contentStream.operators];
              // Clear the existing operators so watermark draws first
              contentStream.operators.length = 0;
            }
          } catch {
            // ignore — fall back to drawing on top
          }
          // Draw the watermark — appended to the now-empty stream
          page.drawText(text, {
            x,
            y,
            size: fontSize,
            font: fontObj,
            color: textColor,
            opacity: op,
            rotate: degrees(rotation),
          });
          // Re-append the original operators so existing page content
          // renders on top of the watermark (i.e. watermark is "under").
          try {
            if (existingOps.length > 0) {
              // pushOperators accepts PDFOperator[]
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              (page as any).pushOperators(...(existingOps as any[]));
            }
          } catch {
            // ignore — at worst the watermark is the only thing on the page
          }
        } else {
          page.drawText(text, {
            x,
            y,
            size: fontSize,
            font: fontObj,
            color: textColor,
            opacity: op,
            rotate: degrees(rotation),
          });
        }
        if (i % 5 === 0 && i > 0) {
          setProgress(50 + Math.round((i / pages.length) * 30));
        }
      }
      setProgressLabel('Saving PDF...');
      setProgress(85);
      const outBytes = await pdfDoc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong while adding the watermark. Please try again.';
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not add watermark to that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages, wmText, fontSize, color, opacity, position, rotation, font, layer]);

  // ─── Download the result ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-watermarked.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, pdfFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setPdfFile(null);
    setNumPages(null);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setError(null);
  }, []);

  return (
    <ContentPageShell>
      <div className={pdfFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (ilovepdf-style: white bg, icon + title + tagline)
            ═══════════════════════════════════════════════════════════════════ */}
        {!pdfFile && (<>
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              <div className="inline-flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-3 sm:mb-4">
                <Stamp className="h-7 w-7 sm:h-8 sm:w-8" />
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.1] mb-2 sm:mb-3">
                PDF Watermark
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto leading-snug">
                Add a text watermark to every page of a PDF. Pick text, font size, color, opacity, position, and rotation. 100% browser-based — your PDF never leaves your device.
              </p>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 2: STATS BAR
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-4 sm:py-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
              {MARKETING_STATS.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex items-center gap-2 sm:gap-2.5 p-2 sm:p-3 rounded-lg bg-muted/30 border border-border/20">
                    <div className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md bg-muted/60 shrink-0">
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-xs font-semibold text-foreground block leading-tight">{stat.label}</span>
                      <span className="text-[8px] sm:text-[10px] text-muted-foreground/70 block leading-tight hidden sm:block">{stat.detail}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
        </>)}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={pdfFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!pdfFile ? (
                <div className="max-w-2xl mx-auto">
                  {/* ── UPLOAD DROPZONE (ilovepdf pattern: icon + drop text + Select button + hint) ── */}
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                    className={`cursor-pointer rounded-xl border-2 border-dashed transition-all p-8 sm:p-12 text-center ${dragOver ? 'border-primary bg-primary/5' : 'border-border/60 hover:border-primary/60 bg-card'}`}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    aria-label="Upload a PDF: click, drag and drop, or paste from clipboard"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={handleFileInput}
                      className="hidden"
                    />
                    <div className="inline-flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-primary/10 text-primary mb-3">
                      {isReading ? <Loader2 className="h-7 w-7 animate-spin" /> : <UploadCloud className="h-7 w-7" />}
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-foreground mb-3">
                      {dragOver ? 'Drop your PDF here' : 'Drop PDF files here'}
                    </h3>
                    <Button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                      className="rounded-full px-6 py-2.5 h-auto"
                    >
                      <UploadCloud className="h-4 w-4" /> Select PDF files
                    </Button>
                    <p className="mt-3 text-[11px] sm:text-xs text-muted-foreground">
                      100% browser-based · No upload to server
                    </p>
                    {error && (
                      <div className="mt-3 inline-block text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-1.5">
                        {error}
                      </div>
                    )}
                  </div>
                </div>
              ) : resultBlobUrl ? (
                /* ── RESULT CARD (preserved) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your watermarked PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {numPages} page{numPages === 1 ? '' : 's'} stamped · &quot;{wmText.slice(0, 30)}{wmText.length > 30 ? '…' : ''}&quot; · {formatBytes(resultSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-emerald-500/20">
                        <Button
                          variant="outline"
                          onClick={handleReset}
                          className="rounded-full px-5 py-2.5 h-auto"
                        >
                          <RotateCw className="h-3.5 w-3.5" /> Start over
                        </Button>
                        <a
                          href="/"
                          className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
                        >
                          Back to home
                        </a>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL (ilovepdf.com style) ── */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  {/* LEFT NAV RAIL — shared component, all 22 PDF tools */}
                  <PdfToolNavRail activeHref="/pdf-watermark/" />
                  {/* WORKSPACE — existing split-view */}
                  <div className="flex-1 min-w-0 compressor-workspace">
                  {/* Scoped style: flat (no curve) + ALL page scroll locked + hidden scrollbar (full scroll feel) + hide divider line */}
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .compressor-workspace > div > div:first-child,
                    .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    /* COMPLETELY hide ALL scrollbars — full page scroll feel (scroll works via mouse/touch, ZERO visible bar anywhere) */
                    *::-webkit-scrollbar,
                    html::-webkit-scrollbar,
                    body::-webkit-scrollbar,
                    main::-webkit-scrollbar,
                    .compressor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    /* Left pane uses full page scroll (whole area scrolls, no bar) */
                    .compressor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                  `}</style>
                  {/* Persistent file input — always in DOM so post-upload “Add more” works without a separate dropzone ref */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Add Watermark"
                    icon={<Stamp className="h-5 w-5" />}
                    headerBadge={
                      <button
                        type="button"
                        onClick={handleReset}
                        className="group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        {/* Live watermark preview — real PDF first page + watermark overlay */}
                        <div className="flex flex-col items-center justify-center flex-1 py-4">
                          <div className="mx-auto max-w-[260px] w-full aspect-[3/4] rounded-md border border-border/60 bg-white shadow-sm overflow-hidden relative">
                            {/* Real PDF first page rendered to canvas (background) */}
                            <canvas
                              ref={previewCanvasRef}
                              data-file-idx={0}
                              className="absolute inset-0 m-auto bg-white"
                              style={{ maxWidth: '100%', maxHeight: '100%' }}
                            />
                            {/* Watermark text overlay at chosen position + rotation + opacity */}
                            <svg viewBox="0 0 300 400" className="absolute inset-0 w-full h-full pointer-events-none" aria-label="Watermark live preview">
                              <text
                                x={
                                  position === 'top-left' || position === 'left-center' || position === 'bottom-left' ? 30 :
                                  position === 'top-right' || position === 'right-center' || position === 'bottom-right' ? 270 :
                                  150
                                }
                                y={
                                  position === 'top-left' || position === 'top-center' || position === 'top-right' ? 30 + fontSize * 0.6 :
                                  position === 'bottom-left' || position === 'bottom-center' || position === 'bottom-right' ? 370 :
                                  200
                                }
                                textAnchor="middle"
                                fontFamily={(FONT_OPTIONS.find((f) => f.key === font)?.css) || 'Helvetica, Arial, sans-serif'}
                                fontSize={Math.max(12, Math.min(fontSize, 64))}
                                fontWeight={font.endsWith('Bold') ? 700 : 400}
                                fill={color}
                                opacity={opacity / 100}
                                transform={`rotate(${rotation} 150 200)`}
                              >
                                {wmText.slice(0, 50) || 'DRAFT'}
                              </text>
                            </svg>
                          </div>
                          <p className="mt-2 text-center text-[10px] text-muted-foreground/80 leading-snug">
                            Shows the watermark on the first page of your PDF. Final placement may differ slightly.
                          </p>
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* Text — bordered section */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <label htmlFor="wm-text" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Watermark text</label>
                          <Input
                            id="wm-text"
                            type="text"
                            value={wmText}
                            onChange={(e) => onTextChange(e.target.value)}
                            placeholder="DRAFT, CONFIDENTIAL, your name, © 2024 ..."
                            maxLength={200}
                            className="text-sm h-10"
                          />
                          <p className="text-[10px] text-muted-foreground mt-1.5 leading-snug">Up to 200 characters. Common stamps: DRAFT, CONFIDENTIAL, SAMPLE, DO NOT COPY.</p>
                        </div>

                        {/* Font — button rows */}
                        {FONT_OPTIONS.map((f) => {
                          const active = font === f.key;
                          return (
                            <button
                              key={f.key}
                              type="button"
                              onClick={() => onFontChange(f.key)}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`} style={{ fontFamily: f.css }}>{f.label}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug" style={{ fontFamily: f.css }}>The quick brown fox</p>
                              </div>
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}

                        {/* Font size — raw slider bordered section */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Font size</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{fontSize} pt</span>
                          </div>
                          <input
                            id="wm-size"
                            type="range"
                            min={8}
                            max={144}
                            step={1}
                            value={fontSize}
                            onChange={(e) => onFontSizeChange(parseInt(e.target.value, 10))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Font size"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>8 pt</span>
                            <span>72 pt</span>
                            <span>144 pt</span>
                          </div>
                        </div>

                        {/* Color — bordered section */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Color</span>
                          <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                            {PRESET_COLORS.map((c) => {
                              const active = color.toUpperCase() === c.hex.toUpperCase();
                              return (
                                <button
                                  key={c.hex}
                                  type="button"
                                  onClick={() => onColorChange(c.hex)}
                                  aria-label={`${c.name} color`}
                                  aria-pressed={active}
                                  className={`flex flex-col items-center gap-1 p-1.5 border-2 transition-all ${active ? 'border-primary bg-primary/5' : 'border-transparent hover:border-border/60 hover:bg-muted/30'}`}
                                >
                                  <span className="inline-block h-6 w-6 border border-border/40" style={{ backgroundColor: c.hex }} />
                                  <span className="text-[9px] text-muted-foreground leading-tight">{c.name}</span>
                                </button>
                              );
                            })}
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <input
                              id="wm-color"
                              type="color"
                              value={color}
                              onChange={(e) => onColorChange(e.target.value)}
                              className="h-8 w-12 border border-border/40 cursor-pointer p-0 bg-transparent"
                              aria-label="Custom color"
                            />
                            <input
                              type="text"
                              value={color}
                              onChange={(e) => onColorChange(e.target.value)}
                              className="text-[11px] font-mono h-8 w-24 px-2 border border-border/40 bg-background text-foreground"
                              aria-label="Hex color"
                            />
                            <span className="text-[10px] text-muted-foreground">Custom hex</span>
                          </div>
                        </div>

                        {/* Opacity — raw slider bordered section */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Opacity</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{opacity}%</span>
                          </div>
                          <input
                            id="wm-opacity"
                            type="range"
                            min={10}
                            max={100}
                            step={5}
                            value={opacity}
                            onChange={(e) => onOpacityChange(parseInt(e.target.value, 10))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Opacity"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>10% (faint)</span>
                            <span>55%</span>
                            <span>100% (solid)</span>
                          </div>
                        </div>

                        {/* Position — button rows */}
                        {POSITION_OPTIONS.map((pos) => {
                          const active = position === pos;
                          const label = POSITION_LABELS[pos];
                          const subtitle = pos === 'center' ? 'Dead center of the page' : pos.includes('top') ? 'Top of the page' : pos.includes('bottom') ? 'Bottom of the page' : pos.includes('left') ? 'Left edge of the page' : 'Right edge of the page';
                          return (
                            <button
                              key={pos}
                              type="button"
                              onClick={() => onPositionChange(pos)}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`}>{label}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{subtitle}</p>
                              </div>
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}

                        {/* Rotation — button rows */}
                        {[0, 45, 90, 180, -45, -90, -180].map((r) => {
                          const active = rotation === r;
                          const subtitle = r === 0 ? 'Straight text, no rotation' : r === 45 || r === -45 ? 'Diagonal — classic draft stamp' : r === 90 || r === -90 ? 'Quarter turn sideways' : 'Half turn, upside down';
                          return (
                            <button
                              key={r}
                              type="button"
                              onClick={() => onRotationChange(r)}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide tabular-nums ${active ? 'text-primary' : 'text-foreground'}`}>{r}°</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{subtitle}</p>
                              </div>
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}

                        {/* Layer — button rows (last without border-b) */}
                        {([
                          { key: 'over' as const, label: 'Over', subtitle: 'On top of page content — visible above text and images' },
                          { key: 'under' as const, label: 'Under', subtitle: 'Behind page content — text and images appear above the watermark' },
                        ]).map((opt, i, arr) => {
                          const active = layer === opt.key;
                          const isLast = i === arr.length - 1;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => onLayerChange(opt.key)}
                              className={`group flex w-full items-center justify-between gap-3 ${isLast ? '' : 'border-b'} border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`}>{opt.label}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{opt.subtitle}</p>
                              </div>
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    }
                    actionLabel="Add Watermark"
                    onAction={handleAddWatermark}
                    isProcessing={isProcessing}
                    actionDisabled={!numPages || !wmText.trim()}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : 'The live preview on the left reflects your text, color, opacity, position, and rotation. Opacity is approximate — most modern viewers honor it, but a few older viewers may render at full color.'}
                  />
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

        {!pdfFile && (<>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                The Best Free PDF Watermark
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Text, color, opacity, position, rotation — full control. No signup, no watermark from us, no limits. 100% browser-based.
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
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Watermark a PDF in 3 Steps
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
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Stamp PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From draft stamps to brand labels to copyright notices — watermark PDFs the easy way.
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
            SECTION 6.5: RELATED PDF TOOLS (internal links)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Related PDF Tools</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                More Free PDF Tools
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                All free, all browser-based. Pick the right tool for the job.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 max-w-4xl mx-auto">
              <a href="/pdf-page-remover/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileText className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Page Remover</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Delete pages</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-page-reorder/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Page Reorder</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Rearrange pages</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-rotator/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <RotateCw className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Rotator</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Rotate pages</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-merger/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Boxes className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Merger</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Combine PDFs</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-compressor/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileType className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Compressor</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Shrink file size</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-to-jpg/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileImage className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to JPG</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">PDF pages to images</p>
                  </CardContent>
                </Card>
              </a>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-xs sm:text-sm font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{item.a}</p>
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
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">
              Ready to Watermark Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark from us. Pick text, color, opacity, position, rotation. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Stamp className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-page-remover/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Page Remover</a>{' · '}
              <a href="/pdf-page-reorder/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Page Reorder</a>{' · '}
              <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
