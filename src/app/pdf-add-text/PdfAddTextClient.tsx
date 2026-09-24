'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { PdfToolWorkspace, PdfFileCard, PdfAddButton } from '@/components/shared/PdfToolWorkspace';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import {
  Type,
  Upload,
  UploadCloud,
  Download,
  Loader2,
  Settings2,
  Zap,
  Shield,
  Globe,
  Star,
  Layers,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  FileDown,
  FileText,
  Eye,
  Smartphone,
  Boxes,
  RotateCw,
  FileImage,
  Scissors,
  Minimize2,
  Merge,
  Crop,
  Code2,
  Move,
  Palette,
  Sparkles,
  X,
  Home as HomeIcon,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Type, label: 'Add Any Text', detail: 'Notes · labels · dates · names' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'Click to Place', detail: 'Or type exact X and Y' },
];

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Text Add', desc: 'Type your text, pick size and color, click on the preview where you want the text. Get the new PDF in seconds. No waiting, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no copies.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Settings2, title: 'Full Control', desc: 'Set the text, font size (8-72pt), color, opacity, rotation, and exact X and Y position. Place text precisely on any page.', color: 'from-amber-600 to-amber-500' },
  { icon: MousePointerClick, title: 'Click to Place', desc: 'See a live preview of the page. Click anywhere on it to place the text right there. Or type exact X and Y coordinates in points.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Add Notes', desc: 'Add a small note to a PDF page — a comment, a reminder, or a quick fix — without changing the original text.' },
  { icon: Eye, name: 'Label Pages', desc: 'Add a "Page 1 of 10" label, a "DRAFT" stamp, or a section name on any page. Place it in any corner or center.' },
  { icon: Smartphone, name: 'Add a Date', desc: 'Stamp the date a document was signed or approved. The text stays on the page forever, in any color and size.' },
  { icon: Boxes, name: 'Add a Signature', desc: 'Type your name in a script-like color and size to fake a signature. Or add a tagline like "Approved by Jane Doe".' },
  { icon: Move, name: 'Position Precisely', desc: 'Need the text at exactly X=72, Y=36? Type those numbers in. Perfect for forms, watermarks, or precise placement.' },
  { icon: Globe, name: 'Add a Brand', desc: 'Add your website name or company name to the bottom corner of every page. Free branding for slide decks and ebooks.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. The tool shows a live preview of the first page. Your file stays on your device.' },
  { icon: Settings2, title: '2. Type Text and Pick Options', desc: 'Type your text, pick a font size (8-72pt), color, opacity, rotation, and the page to add it on. Type X and Y or click on the preview to place it.' },
  { icon: FileDown, title: '3. Add Text and Download', desc: 'Click "Add Text". pdf-lib draws your text on the page with your exact settings. Click Download and the new PDF saves to your device.' },
];

const FAQ_ITEMS = [
  { q: 'Is the add text to PDF tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Add text to one PDF or a hundred — same free price forever.' },
  { q: 'How does the add text to PDF tool work?', a: 'The tool loads your PDF inside your browser using the pdf-lib JavaScript library. You type your text, pick a font size, color, opacity, and rotation, then choose a page. The tool calls page.drawText() with your settings on the page you pick, then saves the result. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All text drawing happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'How do I position the text on the page?', a: 'Two ways. Type X and Y in the inputs (in points from the bottom-left corner — 1 point is 1/72 inch), or click on the live preview image to place the text exactly where you want it. The X and Y inputs update when you click.' },
  { q: 'How is this different from the watermark tool?', a: 'The watermark tool stamps one piece of text on every page in a preset position with a big centered look. This tool lets you place text precisely on one page (or every page) at exact X and Y coordinates, with full control over font size, color, opacity, and rotation. Use the watermark tool for "DRAFT" or "CONFIDENTIAL" stamps. Use this tool for notes, labels, dates, signatures, or precise text placement.' },
  { q: 'What font does the tool use?', a: 'The tool uses the standard Helvetica font that pdf-lib embeds by default. This is a clean sans-serif font that works for almost any use. Custom fonts are not supported yet because they would require uploading the font file to your browser first.' },
  { q: 'Can I add text on more than one page?', a: 'Yes. Pick "All Pages" to add the same text on every page at the same X and Y position, or "Specific Page" to add it on only one page. You can run the tool multiple times on the result if you want different text on different pages.' },
  { q: 'Can I add text to a password-protected PDF?', a: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then add text to that copy here.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const m = hex.replace('#', '').match(/.{2}/g);
  if (!m || m.length < 3) return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(m[0], 16) / 255,
    g: parseInt(m[1], 16) / 255,
    b: parseInt(m[2], 16) / 255,
  };
}

type ApplyMode = 'specific' | 'all';
type FontName = 'Helvetica' | 'Times' | 'Courier';

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfAddTextClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [selectedPage, setSelectedPage] = useState<number>(1);
  const [applyMode, setApplyMode] = useState<ApplyMode>('specific');
  const [text, setText] = useState<string>('Hello PDF');
  const [font, setFont] = useState<FontName>('Helvetica');
  const [fontSize, setFontSize] = useState<number>(24);
  const [color, setColor] = useState<string>('#FF0000');
  const [opacity, setOpacity] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);
  const [posX, setPosX] = useState<number>(72);
  const [posY, setPosY] = useState<number>(72);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [isRenderingPreview, setIsRenderingPreview] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const resultBlobUrlRef = useRef<string | null>(null);
  const renderScaleRef = useRef<number>(1);
  const pageVpRef = useRef<{ width: number; height: number }>({ width: 595, height: 842 });

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    };
  }, []);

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
    setSelectedPage(1);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const buf = await file.arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      const count = doc.getPageCount();
      setNumPages(count);
      // Default position near top-left of first page
      const firstPage = doc.getPage(0);
      const { width, height } = firstPage.getSize();
      pageVpRef.current = { width, height };
      setPosX(Math.max(36, Math.round(width * 0.05)));
      setPosY(Math.max(36, Math.round(height * 0.9)));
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

  // Clear previous result when any option changes.
  const clearResult = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setError(null);
  }, []);

  const onTextChange = useCallback((v: string) => { setText(v); clearResult(); }, [clearResult]);
  const onFontChange = useCallback((v: FontName) => { setFont(v); clearResult(); }, [clearResult]);
  const onFontSizeChange = useCallback((v: number) => { setFontSize(v); clearResult(); }, [clearResult]);
  const onColorChange = useCallback((v: string) => { setColor(v); clearResult(); }, [clearResult]);
  const onOpacityChange = useCallback((v: number) => { setOpacity(v); clearResult(); }, [clearResult]);
  const onRotationChange = useCallback((v: number) => { setRotation(v); clearResult(); }, [clearResult]);
  const onPosXChange = useCallback((v: number) => { setPosX(v); clearResult(); }, [clearResult]);
  const onPosYChange = useCallback((v: number) => { setPosY(v); clearResult(); }, [clearResult]);
  const onApplyModeChange = useCallback((v: ApplyMode) => { setApplyMode(v); clearResult(); }, [clearResult]);
  const onPageChange = useCallback((v: number) => { setSelectedPage(v); clearResult(); }, [clearResult]);

  // Page navigator: Prev / Next
  const onPrevPage = useCallback(() => {
    setSelectedPage((p) => {
      if (p > 1) { clearResult(); return p - 1; }
      return p;
    });
  }, [clearResult]);
  const onNextPage = useCallback(() => {
    setSelectedPage((p) => {
      if (numPages && p < numPages) { clearResult(); return p + 1; }
      return p;
    });
  }, [clearResult, numPages]);

  // ─── Render page preview using pdfjs-dist (always preview selectedPage) ───
  useEffect(() => {
    if (!pdfFile) return;
    let cancelled = false;
    (async () => {
      setIsRenderingPreview(true);
      try {
        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        }
        const buf = await pdfFile.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true }).promise;
        const pageToRender = selectedPage;
        if (pageToRender < 1 || pageToRender > pdf.numPages) return;
        const page = await pdf.getPage(pageToRender);
        const vp1 = page.getViewport({ scale: 1 });
        pageVpRef.current = { width: vp1.width, height: vp1.height };
        const targetW = 480; // CSS display width
        const scale = Math.min(2, Math.max(0.5, targetW / Math.max(1, vp1.width)));
        renderScaleRef.current = scale;
        const vp = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
        try { await page.cleanup(); await pdf.cleanup(); } catch { /* ignore */ }
      } catch {
        // Preview errors are non-fatal — the user can still type X/Y manually.
      } finally {
        if (!cancelled) setIsRenderingPreview(false);
      }
    })();
    return () => { cancelled = true; };
  }, [pdfFile, selectedPage]);

  // ─── Click on preview to place text ───
  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const scale = renderScaleRef.current || 1;
    const { width: vpW, height: vpH } = pageVpRef.current;
    // Convert from canvas-display pixels back to PDF points.
    // PDF coords: origin bottom-left, Y up. Screen coords: origin top-left, Y down.
    const pdfX = Math.max(0, Math.min(vpW, px / scale));
    const pdfY = Math.max(0, Math.min(vpH, vpH - py / scale));
    setPosX(Math.round(pdfX));
    setPosY(Math.round(pdfY));
    clearResult();
  }, [clearResult]);

  // ─── Add text using pdf-lib drawText ───
  const handleAddText = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    if (!text.trim()) {
      setError('Type the text you want to add first.');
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
      const fontObj =
        font === 'Times'
          ? await pdfDoc.embedFont(StandardFonts.TimesRoman)
          : font === 'Courier'
            ? await pdfDoc.embedFont(StandardFonts.Courier)
            : await pdfDoc.embedFont(StandardFonts.Helvetica);
      setProgressLabel('Drawing text...');
      setProgress(50);
      const pages = pdfDoc.getPages();
      const op = Math.max(0, Math.min(1, opacity / 100));
      const { r, g, b } = hexToRgb(color);
      const textColor = rgb(r, g, b);
      const safeText = text.slice(0, 200);
      let targetPages: typeof pages;
      if (applyMode === 'all') {
        targetPages = pages;
      } else {
        const idx = Math.max(0, Math.min(pages.length - 1, selectedPage - 1));
        targetPages = [pages[idx]];
      }
      for (let i = 0; i < targetPages.length; i++) {
        const page = targetPages[i];
        page.drawText(safeText, {
          x: posX,
          y: posY,
          size: fontSize,
          font: fontObj,
          color: textColor,
          opacity: op,
          rotate: degrees(rotation),
        });
        if (i % 5 === 0 && i > 0) {
          setProgress(50 + Math.round((i / targetPages.length) * 30));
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
      const message = err instanceof Error ? err.message : 'Something went wrong while adding text. Please try again.';
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not add text to that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages, text, font, fontSize, color, opacity, rotation, posX, posY, applyMode, selectedPage]);

  // ─── Download the new PDF ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-with-text.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, pdfFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setPdfFile(null);
    setNumPages(null);
    setSelectedPage(1);
    setApplyMode('specific');
    setText('Hello PDF');
    setFont('Helvetica');
    setFontSize(24);
    setColor('#FF0000');
    setOpacity(100);
    setRotation(0);
    setPosX(72);
    setPosY(72);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setError(null);
  }, []);

  // ─── Back to home ───
  const handleBackHome = useCallback(() => {
    if (typeof window !== 'undefined') window.location.href = '/';
  }, []);

  return (
    <ContentPageShell>
      <div className={pdfFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO
            ═══════════════════════════════════════════════════════════════════ */}
        {!pdfFile && (<>
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              <div className="flex justify-center mb-2 sm:mb-3">
                <div className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-border/40 bg-muted/50">
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-muted-foreground font-semibold">
                    <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-500" /> Click to Place
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-border" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-muted-foreground font-semibold">
                    <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> Free · No Signup
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-border" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-600 font-semibold">
                    <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> No Watermark
                  </span>
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.1] mb-2 sm:mb-3">
                Free Add Text to PDF
              </h1>

              <p className="text-xs sm:text-sm text-muted-foreground max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Add text on any page at any position. Pick font size, color, opacity, and rotation. Click on the preview to place it, or type exact X and Y. 100% browser-based — your PDF never leaves your device.
              </p>

              <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                <a
                  href="#tool"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
                >
                  <Type className="h-4 w-4" /> Add Text Now
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </a>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-muted/50 border-2 border-border text-foreground hover:bg-muted text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-all no-underline"
                >
                  <Layers className="h-4 w-4" /> How It Works
                </a>
              </div>

              <div className="hidden lg:grid mt-6 pt-4 border-t border-border/40 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-foreground tabular-nums">8-72</span>
                  <span className="text-[10px] text-muted-foreground/70">Font Size (pt)</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-foreground tabular-nums">100%</span>
                  <span className="text-[10px] text-muted-foreground/70">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-foreground tabular-nums">Any</span>
                  <span className="text-[10px] text-muted-foreground/70">Page or All</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-foreground tabular-nums">$0</span>
                  <span className="text-[10px] text-muted-foreground/70">Cost Forever</span>
                </div>
              </div>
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
            SECTION 3: TOOL (the actual Add Text to PDF UI)
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={pdfFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10'}>
            {!pdfFile && (
            <div className="text-center max-w-2xl mx-auto mb-4 sm:mb-6">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Add Text to PDF Tool</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Write Text on Any PDF Page
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Drop your PDF, type your text, set size and color, click on the preview or type X and Y, then download. 100% in your browser.
              </p>
              <p className="mt-2 text-[10px] sm:text-[11px] text-amber-700 dark:text-amber-400/90 leading-relaxed">
                Note: The tool uses the standard Helvetica font. Position is measured in points from the bottom-left corner (1 point = 1/72 inch). For big centered stamps on every page, use the PDF Watermark tool.
              </p>
            </div>
            )}

            <div className={pdfFile ? 'w-full' : 'max-w-5xl mx-auto'}>
              {!pdfFile ? (
                /* ── UPLOAD AREA ── */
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
              ) : resultBlobUrl ? (
                /* ── RESULT CARD ── (post-process success per ilovepdf spec) */
                <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                  <CardContent className="p-3 sm:p-5">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                        <FileText className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your PDF with the added text is ready</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                          {applyMode === 'all' ? `All ${numPages} page${numPages === 1 ? '' : 's'}` : `Page ${selectedPage}`} · {formatBytes(resultSize)}
                        </div>
                      </div>
                      <button
                        onClick={handleDownload}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-full active:scale-95 transition-transform shadow-sm"
                      >
                        <Download className="h-4 w-4" /> Download PDF
                      </button>
                      <button
                        onClick={handleReset}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-muted/60 hover:bg-muted border border-border text-foreground text-xs sm:text-sm font-semibold transition-colors active:scale-95"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" /> Start over
                      </button>
                      <button
                        onClick={handleBackHome}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-muted/60 hover:bg-muted border border-border text-foreground text-xs sm:text-sm font-semibold transition-colors active:scale-95"
                      >
                        <HomeIcon className="h-3.5 w-3.5" /> Back to home
                      </button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL (ilovepdf.com style) ── */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  {/* LEFT NAV RAIL — shared component, all 22 PDF tools */}
                  <PdfToolNavRail activeHref="/pdf-add-text/" />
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
                    .compressor-workspace > div > div:first-child, .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    .compressor-workspace ::-webkit-scrollbar { display: none !important; }
                    .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                  `}</style>
                  <PdfToolWorkspace
                    title="Add Text to PDF"
                    icon={<Type className="h-5 w-5" />}
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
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
                    leftPane={
                    <div className="flex-1 flex flex-col gap-3">
                      {/* Canvas + marker overlay */}
                      <div className="relative flex justify-center rounded-lg border border-border/40 bg-muted/20 p-3 flex-1 flex items-center min-h-[280px]">
                        {/* Position marker — 12px red dot + white ring */}
                        {(() => {
                          const vp = pageVpRef.current;
                          const scale = renderScaleRef.current || 1;
                          if (!vp || vp.width <= 0 || vp.height <= 0 || isRenderingPreview) return null;
                          // Convert PDF coords (bottom-left origin) to screen coords (top-left) at render scale.
                          const sx = posX * scale;
                          const sy = (vp.height - posY) * scale;
                          return (
                            <div
                              aria-hidden
                              style={{
                                position: 'absolute',
                                left: '50%',
                                top: '50%',
                                marginLeft: `${sx - (vp.width * scale) / 2}px`,
                                marginTop: `${sy - (vp.height * scale) / 2 - 12}px`,
                                transform: 'translate(-50%, -50%)',
                                width: '12px',
                                height: '12px',
                                borderRadius: '9999px',
                                background: '#dc2626',
                                boxShadow: '0 0 0 2px rgba(255,255,255,0.95), 0 0 0 5px rgba(220,38,38,0.55)',
                                pointerEvents: 'none',
                                zIndex: 5,
                              }}
                            />
                          );
                        })()}
                        {isRenderingPreview ? (
                          <div className="flex items-center justify-center h-64 w-full">
                            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                          </div>
                        ) : (
                          <canvas
                            ref={canvasRef}
                            onClick={handleCanvasClick}
                            className="max-w-full h-auto rounded-md border border-border/40 shadow-sm cursor-crosshair"
                            style={{ maxHeight: '460px', objectFit: 'contain' }}
                            aria-label="PDF page preview — click to place the text"
                          />
                        )}
                      </div>

                      {/* Page navigator */}
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-border/40 bg-card px-3 py-2">
                        <button
                          type="button"
                          onClick={onPrevPage}
                          disabled={!numPages || selectedPage <= 1}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
                          aria-label="Previous page"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" /> Prev
                        </button>
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          Page {selectedPage} of {numPages ?? '?'} · {Math.round(pageVpRef.current.width)}×{Math.round(pageVpRef.current.height)} pt
                        </span>
                        <button
                          type="button"
                          onClick={onNextPage}
                          disabled={!numPages || selectedPage >= (numPages ?? 1)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
                          aria-label="Next page"
                        >
                          Next <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="text-[11px] text-muted-foreground text-center leading-snug">
                        Click on the page to place the text marker. 1 point = 1/72 inch.
                      </p>
                    </div>
                  }
                  rightPane={
                    <>
                      {/* Text box row 1 — single text box per session */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-bold">1</span>
                            Text box
                          </span>
                          <button
                            type="button"
                            onClick={() => onTextChange('')}
                            className="shrink-0 inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                            aria-label="Clear text"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div>
                          <Label htmlFor="text-input" className="text-xs font-semibold">Text content</Label>
                          <Input
                            id="text-input"
                            type="text"
                            value={text}
                            onChange={(e) => onTextChange(e.target.value)}
                            placeholder="Type the text to add..."
                            className="mt-1 text-sm h-10"
                            maxLength={200}
                            autoComplete="off"
                          />
                        </div>
                        <div>
                          <Label className="text-xs font-semibold">Font</Label>
                          <Select value={font} onValueChange={(v) => onFontChange(v as FontName)}>
                            <SelectTrigger className="w-full mt-1 h-9 text-xs">
                              <SelectValue placeholder="Pick a font" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Helvetica">Helvetica (sans-serif)</SelectItem>
                              <SelectItem value="Times">Times (serif)</SelectItem>
                              <SelectItem value="Courier">Courier (monospace)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="text-xs font-semibold flex items-center justify-between">
                            <span>Size</span>
                            <span className="text-muted-foreground font-mono">{fontSize}pt</span>
                          </Label>
                          <Slider
                            value={[fontSize]}
                            min={8}
                            max={48}
                            step={1}
                            onValueChange={(v) => onFontSizeChange(v[0] ?? 24)}
                            className="mt-2"
                          />
                          <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground">
                            <span>8pt</span><span>48pt</span>
                          </div>
                        </div>
                        <div>
                          <Label htmlFor="color-input" className="text-xs font-semibold flex items-center gap-1">
                            <Palette className="h-3 w-3" /> Color <span className="text-muted-foreground font-mono">{color.toUpperCase()}</span>
                          </Label>
                          <div className="mt-1.5 flex items-center gap-2">
                            <input
                              id="color-input"
                              type="color"
                              value={color}
                              onChange={(e) => onColorChange(e.target.value)}
                              className="h-9 w-12 rounded-md border border-border/60 cursor-pointer bg-background p-0.5"
                              aria-label="Pick text color"
                            />
                            <input
                              type="text"
                              value={color}
                              onChange={(e) => onColorChange(e.target.value)}
                              className="h-9 flex-1 px-2 rounded-md border border-border/60 bg-background text-xs font-mono text-foreground"
                              maxLength={7}
                              spellCheck={false}
                              aria-label="Type hex color"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Advanced options */}
                      <details className="rounded-lg border border-border/40 p-3">
                        <summary className="cursor-pointer text-xs font-semibold text-foreground select-none">Advanced options (opacity, rotation, page)</summary>
                        <div className="mt-3 space-y-3">
                          <div>
                            <Label className="text-xs font-semibold">Apply to</Label>
                            <div className="mt-1.5 flex gap-2">
                              <button
                                type="button"
                                onClick={() => onApplyModeChange('specific')}
                                className={`flex-1 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${applyMode === 'specific' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                              >
                                Specific page
                              </button>
                              <button
                                type="button"
                                onClick={() => onApplyModeChange('all')}
                                className={`flex-1 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${applyMode === 'all' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                              >
                                All pages
                              </button>
                            </div>
                          </div>
                          {applyMode === 'specific' && numPages && (
                            <div>
                              <Label htmlFor="page-input" className="text-xs font-semibold">Page number (1-{numPages})</Label>
                              <Input
                                id="page-input"
                                type="number"
                                min={1}
                                max={numPages}
                                value={selectedPage}
                                onChange={(e) => {
                                  const n = parseInt(e.target.value, 10);
                                  if (!isNaN(n) && n >= 1 && n <= numPages) onPageChange(n);
                                }}
                                className="mt-1 text-sm h-9 w-28"
                              />
                            </div>
                          )}
                          <div>
                            <Label className="text-xs font-semibold">Position (X, Y in points)</Label>
                            <div className="mt-1.5 flex items-center gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-mono text-muted-foreground">X</span>
                                <Input
                                  type="number"
                                  min={0}
                                  max={Math.max(1, Math.round(pageVpRef.current.width))}
                                  value={posX}
                                  onChange={(e) => {
                                    const n = parseInt(e.target.value, 10);
                                    if (!isNaN(n) && n >= 0) onPosXChange(n);
                                  }}
                                  className="w-20 text-sm h-9"
                                  aria-label="X position in points"
                                />
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-mono text-muted-foreground">Y</span>
                                <Input
                                  type="number"
                                  min={0}
                                  max={Math.max(1, Math.round(pageVpRef.current.height))}
                                  value={posY}
                                  onChange={(e) => {
                                    const n = parseInt(e.target.value, 10);
                                    if (!isNaN(n) && n >= 0) onPosYChange(n);
                                  }}
                                  className="w-20 text-sm h-9"
                                  aria-label="Y position in points"
                                />
                              </div>
                            </div>
                          </div>
                          <div>
                            <Label className="text-xs font-semibold flex items-center justify-between">
                              <span>Opacity</span>
                              <span className="text-muted-foreground font-mono">{opacity}%</span>
                            </Label>
                            <Slider
                              value={[opacity]}
                              min={0}
                              max={100}
                              step={5}
                              onValueChange={(v) => onOpacityChange(v[0] ?? 100)}
                              className="mt-2"
                            />
                          </div>
                          <div>
                            <Label className="text-xs font-semibold flex items-center justify-between">
                              <span>Rotation</span>
                              <span className="text-muted-foreground font-mono">{rotation}°</span>
                            </Label>
                            <Slider
                              value={[rotation]}
                              min={0}
                              max={360}
                              step={15}
                              onValueChange={(v) => onRotationChange(v[0] ?? 0)}
                              className="mt-2"
                            />
                          </div>
                        </div>
                      </details>

                      {/* Error */}
                      {error && !isProcessing && (
                        <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                          {error}
                        </div>
                      )}
                    </>
                  }
                  actionLabel="Add Text to PDF"
                  onAction={handleAddText}
                  isProcessing={isProcessing}
                  actionDisabled={!numPages || !text.trim()}
                  progress={isProcessing ? progress : null}
                  onBack={handleReset}
                  />
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {!pdfFile && (<>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Features</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Why Pick Our Add Text to PDF Tool
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Full control, real privacy, click-to-place preview. No signup, no watermark, no limits. 100% browser-based.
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
                Add Text to a PDF in 3 Steps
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
                Add Text to Any PDF Page
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From small notes to brand labels — place text precisely on any page.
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
              <a href="/pdf-watermark/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Sparkles className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Watermark</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Stamp text on every page</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-to-markdown/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileText className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to Markdown</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">PDF text to .md file</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-extract-pages/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Scissors className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">Extract Pages</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Pick pages, one PDF</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-crop/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Crop className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Crop</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Trim PDF margins</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-to-jpg/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileImage className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to JPG</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">PDF pages as images</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-compressor/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Minimize2 className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Compressor</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Shrink PDF file size</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-merger/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Merge className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Merger</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Join many PDFs into one</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-splitter/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Scissors className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Splitter</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Split one PDF into many</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-rotator/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <RotateCw className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Rotator</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Rotate PDF pages</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-to-html/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Code2 className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to HTML</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">PDF text to web page</p>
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
              Ready to Add Text to Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Type your text, set size and color, click on the preview to place it, and download. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Type className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Watermark</a>{' · '}
              <a href="/pdf-to-markdown/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to Markdown</a>{' · '}
              <a href="/pdf-extract-pages/" className="text-white/80 underline underline-offset-2 hover:text-white">Extract Pages</a>{' · '}
              <a href="/pdf-crop/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Crop</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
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
