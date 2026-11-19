'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
/**
 * PDF Background — add a color or image background to PDF pages.
 * PDFCraft parity: edit.background-add (Add Background).
 *
 * 100% browser-based: pdf-lib draws a full-page color rectangle or a
 * normalized full-page image with an opacity slider. The PDF is never
 * uploaded anywhere. The overlay is honest in the UI: pdf-lib draws on top
 * of existing content, so it works as a tint — keep opacity low.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  Shield,
  Settings2,
  FileDown,
  ArrowRight,
  MousePointerClick,
  FileText,
  CheckCircle2,
  RotateCw,
  AlertCircle,
  Loader2,
  Droplets,
  Images,
  Minus,
  Plus,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Data ────────────────────────────────────────────────────────────────────

type BackgroundResult = {
  pages: number;
  stamped: number;
  mode: 'color' | 'image';
  fileName: string;
  inSize: number;
  outSize: number;
};

const FEATURE_CARDS = [
  { icon: Droplets, title: 'Color Tint', desc: 'Pick any color and set its strength with the opacity slider. A light tint keeps text readable while giving every page a clean tone.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Images, title: 'Image Background', desc: 'Use a photo, logo sheet, or texture as the page background. Cover, contain, or stretch fitting with full control over opacity.', color: 'from-primary to-primary' },
  { icon: FileText, title: 'All Pages or One', desc: 'Apply the background to every page, or just one page with the page picker. Great for cover pages and dividers.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Everything runs inside your browser with pdf-lib. Your PDF and images are never uploaded, stored, or tracked.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Droplets, name: 'Branded Documents', desc: 'Give proposals and reports a subtle brand-color tint on every page.' },
  { icon: Images, name: 'Cover Pages', desc: 'Put a photo or artwork behind page one as a cover, keep inner pages clean.' },
  { icon: FileText, name: 'Certificates', desc: 'Add a decorative border image or pale parchment tone behind certificate text.' },
  { icon: Images, name: 'Watermark-Light', desc: 'A very low-opacity image across all pages works like a soft watermark.' },
  { icon: AlertCircle, name: 'Readability First', desc: 'Keep opacity low so black text stays readable on any background.' },
  { icon: Shield, name: 'Confidential Files', desc: 'Internal reports never leave your device while you style them.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Select Your PDF', desc: 'Click the upload area or drag a PDF in. The page count appears right away.' },
  { icon: Settings2, title: '2. Pick Color or Image', desc: 'Choose a color and opacity, or upload a background image with a fit mode and opacity.' },
  { icon: FileDown, title: '3. Apply and Save', desc: 'Click "Apply Background". The styled PDF downloads instantly with a size report.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF background tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Style one PDF or a hundred — same free price forever.' },
  { q: 'Does the background go behind the text?', a: 'It is drawn as a full-page layer over your pages, so with a low opacity it reads like a tint behind the text. Keep the opacity slider low (20-40%) so black text stays perfectly readable.' },
  { q: 'Which image formats work as a background?', a: 'PNG, JPG, WebP, GIF, BMP, and SVG. The image is normalized in your browser and placed full-page in cover, contain, or stretch mode.' },
  { q: 'Can I style only the first page?', a: 'Yes. Switch "Apply to" to "This page only" and pick the page number. Perfect for cover pages.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Everything runs in your browser with pdf-lib. The PDF is never uploaded, stored, or tracked.' },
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

function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  const m = hex.replace('#', '');
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const num = parseInt(full || 'ffffff', 16);
  return { r: ((num >> 16) & 255) / 255, g: ((num >> 8) & 255) / 255, b: (num & 255) / 255 };
}

/** Normalize any browser-supported image to raw PNG bytes (canvas, cap 2400px). */
async function normalizeImagePng(f: File): Promise<{ bytes: Uint8Array; w: number; h: number }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Image could not be read.'));
    reader.readAsDataURL(f);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('Image could not be decoded. Try a PNG or JPG.'));
    im.src = dataUrl;
  });
  const cap = 2400;
  const scale = Math.min(1, cap / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 600) * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available in this browser.');
  ctx.drawImage(img, 0, 0, w, h);
  const png = canvas.toDataURL('image/png');
  const bin = atob(png.split(',')[1] || '');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return { bytes, w, h };
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function PdfBackgroundClient() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);

  const [mode, setMode] = useState<'color' | 'image'>('color');
  const [color, setColor] = useState('#FDF6EC');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePng, setImagePng] = useState<{ bytes: Uint8Array; w: number; h: number } | null>(null);
  const [fit, setFit] = useState<'cover' | 'contain' | 'stretch'>('cover');
  const [opacity, setOpacity] = useState(30);
  const [applyMode, setApplyMode] = useState<'all' | 'specific'>('all');
  const [targetPage, setTargetPage] = useState(1);
  // ─── PDFCraft parity additions ───
  // Behind page content (PDFCraft backgrounds always draw behind): the
  // background's content stream is moved in front of the page's own streams
  // after drawing, so text and images render on top of it. Default ON for
  // PDFCraft parity; switch it off to keep the old overlay behavior.
  const [behindContent, setBehindContent] = useState(true);
  // Page filter within the chosen pages (PDFCraft page ranges): all, odd,
  // even, or a typed range like 1-3, 5.
  const [bgPageFilter, setBgPageFilter] = useState<'all' | 'odd' | 'even' | 'range'>('all');
  const [bgPageRange, setBgPageRange] = useState('');
  // Background from a PDF page (PDFCraft file + file_page): one page of an
  // uploaded PDF becomes the background picture, fitted like an image. When
  // set it overrides the color/image source.
  const [pdfBgFile, setPdfBgFile] = useState<File | null>(null);
  const [pdfBgPages, setPdfBgPages] = useState(0);
  const [pdfBgPage, setPdfBgPage] = useState(1);
  const [pdfBgBusy, setPdfBgBusy] = useState(false);
  const pdfBgInputRef = useRef<HTMLInputElement>(null);

  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<BackgroundResult | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const openSettingsNow = useCallback(() => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    setSettingsOpen(true);
  }, []);
  const closeSettingsNow = useCallback(() => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    setSettingsOpen(false);
  }, []);

  useEffect(() => {
    if (result) setSettingsOpen(false);
  }, [result]);

  // ─── PDF upload ────────────────────────────────────────────────────────────
  const loadFile = useCallback(async (f: File) => {
    if (isProcessing) return;
    setError(null);
    const sizeErr = pdfSizeRejection(f.size, f.name);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    if (!f.name.toLowerCase().endsWith('.pdf')) {
      setError('That file is not a PDF. Choose a file that ends with .pdf.');
      return;
    }
    try {
      const { PDFDocument } = await import('pdf-lib');
      const bytes = new Uint8Array(await f.arrayBuffer());
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      setFile(f);
      setPageCount(doc.getPageCount());
      setTargetPage((tp) => Math.min(Math.max(1, tp), doc.getPageCount()));
      setResult(null);
    } catch {
      setError('This PDF could not be opened. It may be damaged or password-protected. Try a different copy.');
      setFile(null);
      setPageCount(0);
    }
  }, [isProcessing]);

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

  // ─── Image upload ──────────────────────────────────────────────────────────
  const loadImage = useCallback(async (f: File) => {
    setError(null);
    if (!/^image\//.test(f.type || '') && !/\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(f.name)) {
      setError('That file is not an image. Choose PNG, JPG, WebP, GIF, BMP, or SVG.');
      return;
    }
    try {
      const norm = await normalizeImagePng(f);
      setImageFile(f);
      setImagePng(norm);
    } catch (err) {
      setImageFile(null);
      setImagePng(null);
      setError(err instanceof Error ? err.message : 'Image could not be processed.');
    }
  }, []);

  const onImageInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) void loadImage(f);
    e.target.value = '';
  }, [loadImage]);

  const readyToApply = !!file && (mode === 'color' || !!imagePng || !!pdfBgFile);

  // ─── PDF page background handlers (100% client-side) ───
  const processPdfBgFile = useCallback(async (f: File) => {
    setError(null);
    if (!(f.type === 'application/pdf' || /\.pdf$/i.test(f.name))) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setPdfBgBusy(true);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const bytes = new Uint8Array(await f.arrayBuffer());
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const count = doc.getPageCount();
      if (count < 1) throw new Error('no pages');
      setPdfBgFile(f);
      setPdfBgPages(count);
      setPdfBgPage(1);
      setResult(null);
    } catch {
      setPdfBgFile(null);
      setPdfBgPages(0);
      setError('Could not read that PDF. It may be damaged or password-protected.');
    } finally {
      setPdfBgBusy(false);
    }
  }, []);
  const removePdfBg = useCallback(() => {
    setPdfBgFile(null);
    setPdfBgPages(0);
    setPdfBgPage(1);
    setResult(null);
  }, []);

  // ─── Engine: apply background ──────────────────────────────────────────────
  const handleApply = useCallback(async () => {
    if (isProcessing || !readyToApply || !file) return;
    setError(null);
    setIsProcessing(true);
    setProgress(6);
    setResult(null);
    try {
      const { PDFDocument, rgb, PDFName, PDFArray } = await import('pdf-lib');
      const bytes = new Uint8Array(await file.arrayBuffer());
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const pages = pdfDoc.getPages();
      const targets: number[] = applyMode === 'all'
        ? pages.map((_, i) => i)
        : [Math.min(Math.max(1, targetPage), pages.length) - 1];
      // Page filter (PDFCraft ranges): odd / even / a typed range narrows the
      // chosen pages further. 'all' keeps exactly the chosen set.
      const rangeSet = bgPageFilter === 'range'
        ? (() => {
            const out = new Set<number>();
            if (bgPageRange.trim()) {
              for (const part of bgPageRange.split(',')) {
                const trimmed = part.trim();
                if (!trimmed) continue;
                const dash = trimmed.indexOf('-');
                if (dash >= 0) {
                  const a = parseInt(trimmed.slice(0, dash).trim(), 10);
                  const b = parseInt(trimmed.slice(dash + 1).trim(), 10);
                  if (!isNaN(a) && !isNaN(b)) {
                    const lo = Math.max(1, Math.min(a, b));
                    const hi = Math.min(pages.length, Math.max(a, b));
                    for (let p = lo; p <= hi; p++) out.add(p);
                  }
                } else {
                  const p = parseInt(trimmed, 10);
                  if (!isNaN(p) && p >= 1 && p <= pages.length) out.add(p);
                }
              }
            }
            return out;
          })()
        : null;
      const filtered = targets.filter((idx0) => {
        const pageNo = idx0 + 1;
        if (bgPageFilter === 'odd' && pageNo % 2 === 0) return false;
        if (bgPageFilter === 'even' && pageNo % 2 === 1) return false;
        if (bgPageFilter === 'range' && rangeSet && !rangeSet.has(pageNo)) return false;
        return true;
      });

      // PDF page background (PDFCraft file + file_page): embed the chosen page
      // of the uploaded PDF as the background picture.
      let pdfPageBg: Awaited<ReturnType<typeof pdfDoc.embedPdf>>[number] | null = null;
      if (pdfBgFile) {
        const srcBytes = new Uint8Array(await pdfBgFile.arrayBuffer());
        const srcIdx = Math.max(0, Math.min(Math.max(1, pdfBgPages) - 1, pdfBgPage - 1));
        const [emb] = await pdfDoc.embedPdf(srcBytes, [srcIdx]);
        pdfPageBg = emb;
      }

      let embedded: Awaited<ReturnType<typeof pdfDoc.embedPng>> | null = null;
      if (!pdfPageBg && mode === 'image' && imagePng) {
        embedded = await pdfDoc.embedPng(imagePng.bytes);
      }

      for (let idx = 0; idx < filtered.length; idx += 1) {
        const page = pages[filtered[idx]];
        const { width: W, height: H } = page.getSize();
        const op = Math.max(0, Math.min(1, opacity / 100));
        if (pdfPageBg) {
          let dw: number;
          let dh: number;
          if (fit === 'stretch') {
            dw = W;
            dh = H;
          } else {
            const scale = fit === 'cover'
              ? Math.max(W / Math.max(0.01, pdfPageBg.width), H / Math.max(0.01, pdfPageBg.height))
              : Math.min(W / Math.max(0.01, pdfPageBg.width), H / Math.max(0.01, pdfPageBg.height));
            dw = pdfPageBg.width * scale;
            dh = pdfPageBg.height * scale;
          }
          page.drawPage(pdfPageBg, {
            x: (W - dw) / 2,
            y: (H - dh) / 2,
            width: dw,
            height: dh,
            opacity: op,
          });
        } else if (mode === 'color' && !pdfBgFile) {
          const { r, g, b } = hexToRgb01(color);
          page.drawRectangle({
            x: 0,
            y: 0,
            width: W,
            height: H,
            color: rgb(r, g, b),
            opacity: op,
          });
        } else if (embedded) {
          let dw: number;
          let dh: number;
          if (fit === 'stretch') {
            dw = W;
            dh = H;
          } else {
            const scale = fit === 'cover' ? Math.max(W / embedded.width, H / embedded.height) : Math.min(W / embedded.width, H / embedded.height);
            dw = embedded.width * scale;
            dh = embedded.height * scale;
          }
          const dx = (W - dw) / 2;
          const dy = (H - dh) / 2;
          page.drawImage(embedded, {
            x: dx,
            y: dy,
            width: dw,
            height: dh,
            opacity: op,
          });
        }
        // ─── Behind page content (PDFCraft backgrounds draw behind) ───
        // Move the background's content stream (the last one pdf-lib appended)
        // in front of the page's original content streams so text and images
        // render on top of it. Pages that paint their own white backdrop (for
        // example scans) can still hide it, like PDFCraft warns.
        if (behindContent) {
          const contents = page.node.get(PDFName.of('Contents'));
          if (contents instanceof PDFArray && contents.size() > 1) {
            const bgRef = contents.get(contents.size() - 1);
            const rest: ReturnType<typeof contents.get>[] = [];
            for (let ci = 0; ci < contents.size() - 1; ci++) rest.push(contents.get(ci));
            page.node.set(PDFName.of('Contents'), pdfDoc.context.obj([bgRef, ...rest]));
          }
        }
        if (idx % 4 === 0) {
          setProgress(6 + Math.round(((idx + 1) / Math.max(1, filtered.length)) * 88));
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      setProgress(96);

      const outBytes = await pdfDoc.save({ useObjectStreams: true, addDefaultPage: false, objectsPerTick: 50 });
      const blob = new Blob([outBytes.slice().buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${file.name.replace(/\.pdf$/i, '')}-background.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);

      setResult({
        pages: pages.length,
        stamped: filtered.length,
        mode,
        fileName: file.name,
        inSize: file.size,
        outSize: blob.size,
      });
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while applying the background. Try again.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [isProcessing, readyToApply, file, applyMode, targetPage, mode, imagePng, color, opacity, fit, closeSettingsNow, behindContent, bgPageFilter, bgPageRange, pdfBgFile, pdfBgPages, pdfBgPage]);

  const handleReset = useCallback(() => {
    setResult(null);
    setError(null);
    setFile(null);
    setPageCount(0);
    setImageFile(null);
    setImagePng(null);
    setPdfBgFile(null);
    setPdfBgPages(0);
    setPdfBgPage(1);
  }, []);

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {!result && (
          <PdfToolHero
            icon={<Droplets className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Background — Color & Image Backgrounds for PDFs"
            tagline="Add a color tint or a full-page image background to any PDF — all pages or just one. Opacity, fit mode, and instant download. 100% browser-based — the PDF is never uploaded."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className="px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0">
            {result ? (
              <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                        <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Background applied</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">
                          {result.fileName} · {formatBytes(result.inSize)} → {formatBytes(result.outSize)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
                      <div className="text-center p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-1">Pages styled</div>
                        <div className="text-sm sm:text-base font-bold text-primary tabular-nums">{formatNum(result.stamped)} / {formatNum(result.pages)}</div>
                      </div>
                      <div className="text-center p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-1">Mode</div>
                        <div className="text-sm font-bold text-foreground capitalize">{result.mode === 'color' ? 'Color tint' : 'Image'}</div>
                      </div>
                      <div className="text-center p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-1">Opacity used</div>
                        <div className="text-sm font-bold text-foreground tabular-nums">{opacity}%</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button onClick={handleReset} variant="outline" className="rounded-full px-5 py-2.5 h-auto">
                        <RotateCw className="h-3.5 w-3.5" /> Style another PDF
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/pdf-background/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 pdfbg-ws pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .pdfbg-ws button, .pdfbg-ws div, .pdfbg-ws canvas, .pdfbg-ws aside { border-radius: 0 !important; }
                    .pdfbg-ws { overflow: hidden !important; }
                    .pdfbg-ws aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .pdfbg-ws aside { overflow-y: auto !important; }
                    .pdfbg-ws [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    .pdfbg-ws *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    .pdfbg-ws * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    @media (max-width: 1023px) {
                      .pdf-mobile-drawer aside {
                        position: fixed !important; top: 57px !important; right: 0 !important; left: auto !important; bottom: auto !important;
                        width: min(85vw, 360px) !important; height: calc(100dvh - 57px) !important; max-height: calc(100dvh - 57px) !important;
                        border-top: 0 !important; border-left: 1px solid rgba(0, 0, 0, 0.12) !important; z-index: 190 !important;
                        transform: translateX(105%) !important; transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                        will-change: transform !important; box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                      }
                      .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                    }
                  `}</style>
                  <PdfToolWorkspace
                    title="Add PDF Background"
                    icon={<Droplets className="h-5 w-5" />}
                    infoText="Everything runs in your browser with pdf-lib. The PDF is never uploaded, stored, or tracked."
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    progress={isProcessing ? progress : null}
                    actionLabel="Apply Background"
                    onAction={handleApply}
                    isProcessing={isProcessing}
                    actionDisabled={isProcessing || !readyToApply}
                    actionHint={
                      !file
                        ? 'Select a PDF to start.'
                        : mode === 'image' && !imagePng
                          ? 'Upload a background image to continue.'
                          : applyMode === 'all'
                            ? `Ready: ${pageCount} page${pageCount === 1 ? '' : 's'} will get the background`
                            : `Ready: page ${targetPage} will get the background`
                    }
                    leftPane={
                      file ? (
                        <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                          <div className="max-w-md mx-auto w-full space-y-3 py-4">
                            <div className="rounded border border-border/60 bg-card p-4">
                              <div className="flex items-center gap-3">
                                <div className="inline-flex h-10 w-10 items-center justify-center rounded bg-primary/15 text-primary shrink-0">
                                  <FileText className="h-5 w-5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold text-foreground truncate" title={file.name}>{file.name}</p>
                                  <p className="text-[11px] text-muted-foreground">{formatBytes(file.size)}</p>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-2 mt-3">
                                <div className="text-center p-2 rounded bg-muted/60 border border-border/40">
                                  <div className="text-[10px] text-muted-foreground">Pages</div>
                                  <div className="text-sm font-bold text-foreground tabular-nums">{pageCount}</div>
                                </div>
                                <div className="text-center p-2 rounded bg-muted/60 border border-border/40">
                                  <div className="text-[10px] text-muted-foreground">Mode</div>
                                  <div className="text-sm font-bold text-foreground">{mode === 'color' ? 'Color' : 'Image'}</div>
                                </div>
                              </div>
                            </div>
                            {mode === 'color' && (
                              <div className="rounded border border-border/60 bg-card p-3 flex items-center gap-3">
                                <span className="h-9 w-9 rounded border border-border/60 shrink-0" style={{ backgroundColor: color }} aria-hidden="true" />
                                <div>
                                  <div className="text-xs font-bold text-foreground">{color.toUpperCase()}</div>
                                  <div className="text-[11px] text-muted-foreground">{opacity}% opacity tint</div>
                                </div>
                              </div>
                            )}
                            {mode === 'image' && imageFile && (
                              <div className="rounded border border-border/60 bg-card p-3 flex items-center gap-3">
                                <Images className="h-4 w-4 text-primary shrink-0" />
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-foreground truncate">{imageFile.name}</div>
                                  <div className="text-[11px] text-muted-foreground">{imagePng ? `${imagePng.w} × ${imagePng.h} px · ${fit} fit` : 'Processing…'}</div>
                                </div>
                              </div>
                            )}
                            <div className="flex items-start gap-2 rounded border border-border/60 bg-card p-3">
                              <Shield className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                              <p className="text-[11px] text-muted-foreground leading-relaxed">
                                Your PDF stays on your device. Styling happens inside this browser tab with pdf-lib.
                              </p>
                            </div>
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
                      <div className="flex flex-col h-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-4">
                        {/* MODE */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Background type</div>
                          <p className="text-[11px] text-muted-foreground mb-2">A flat color tint, or your own image.</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setMode('color')}
                              aria-pressed={mode === 'color'}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                mode === 'color'
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Color
                            </button>
                            <button
                              type="button"
                              onClick={() => setMode('image')}
                              aria-pressed={mode === 'image'}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                mode === 'image'
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Image
                            </button>
                          </div>
                        </div>

                        {/* ─── PDF PAGE BACKGROUND (PDFCraft file + file_page):
                            one page of an uploaded PDF becomes the background
                            picture. When set it overrides the color/image. */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Background from a PDF page</div>
                          <p className="text-[11px] text-muted-foreground mb-2">Use a page of another PDF as the background picture.</p>
                          <input
                            ref={pdfBgInputRef}
                            type="file"
                            accept="application/pdf,.pdf"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void processPdfBgFile(f);
                              e.target.value = '';
                            }}
                            aria-hidden="true"
                            tabIndex={-1}
                          />
                          {!pdfBgFile ? (
                            <Button type="button" variant="outline" onClick={() => pdfBgInputRef.current?.click()} disabled={pdfBgBusy} className="w-full min-h-[44px]">
                              {pdfBgBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />} Choose PDF page
                            </Button>
                          ) : (
                            <div className="rounded border border-border/60 p-2 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold text-foreground truncate">{pdfBgFile.name}</span>
                                <button type="button" onClick={removePdfBg} className="text-muted-foreground hover:text-red-500 text-[11px] font-semibold" aria-label="Remove PDF page background">Remove</button>
                              </div>
                              <div className="flex items-center gap-2">
                                <button type="button" onClick={() => setPdfBgPage((p) => Math.max(1, p - 1))} className="inline-flex h-8 w-8 items-center justify-center rounded border border-border hover:border-primary/50" aria-label="Previous source page">−</button>
                                <span className="text-[11px] font-semibold tabular-nums flex-1 text-center">Page {Math.min(pdfBgPage, Math.max(1, pdfBgPages))} of {Math.max(1, pdfBgPages)}</span>
                                <button type="button" onClick={() => setPdfBgPage((p) => Math.min(Math.max(1, pdfBgPages), p + 1))} className="inline-flex h-8 w-8 items-center justify-center rounded border border-border hover:border-primary/50" aria-label="Next source page">+</button>
                              </div>
                            </div>
                          )}
                          {pdfBgFile && <p className="text-[11px] text-muted-foreground mt-1.5">This replaces the color/image background on Apply. Fit and opacity still apply.</p>}
                        </div>

                        {mode === 'color' ? (
                          <div>
                            <label htmlFor="pdfbg-color" className="block text-xs font-bold uppercase tracking-wide text-foreground mb-1">Color</label>
                            <p className="text-[11px] text-muted-foreground mb-2">Any color — light tones work best.</p>
                            <div className="flex items-center gap-2">
                              <input
                                id="pdfbg-color"
                                type="color"
                                value={color}
                                onChange={(e) => setColor(e.target.value)}
                                className="h-10 w-14 rounded border border-border/60 cursor-pointer bg-transparent"
                                aria-label="Background color"
                              />
                              <Input value={color} onChange={(e) => { const v = e.target.value; if (/^#[0-9a-fA-F]{0,6}$/.test(v)) setColor(v); }} className="h-10 text-sm font-mono w-28" aria-label="Hex color" />
                            </div>
                          </div>
                        ) : (
                          <>
                            <div>
                              <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Background image</div>
                              <p className="text-[11px] text-muted-foreground mb-2">PNG, JPG, WebP, GIF, BMP, or SVG.</p>
                              <input ref={imageInputRef} type="file" accept="image/*,.svg" onChange={onImageInput} className="hidden" aria-hidden="true" />
                              <Button type="button" variant="outline" onClick={() => imageInputRef.current?.click()} className="w-full min-h-[44px]">
                                <Images className="h-4 w-4" /> {imageFile ? 'Change image' : 'Choose image'}
                              </Button>
                              {imageFile && <p className="text-[11px] text-muted-foreground mt-1.5 truncate">{imageFile.name}{imagePng ? ` · ${imagePng.w} × ${imagePng.h} px` : ''}</p>}
                            </div>
                            <div>
                              <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Fit</div>
                              <div className="flex flex-wrap gap-2">
                                {([
                                  { id: 'cover', label: 'Cover' },
                                  { id: 'contain', label: 'Contain' },
                                  { id: 'stretch', label: 'Stretch' },
                                ] as const).map((o) => (
                                  <button
                                    key={o.id}
                                    type="button"
                                    onClick={() => setFit(o.id)}
                                    aria-pressed={fit === o.id}
                                    className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                      fit === o.id
                                        ? 'bg-primary text-primary-foreground border-primary'
                                        : 'bg-background text-foreground border-border hover:border-primary/50'
                                    }`}
                                  >
                                    {o.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </>
                        )}

                        {/* ─── BEHIND PAGE CONTENT (PDFCraft backgrounds draw
                            behind): on by default — the background sits under
                            the page's own text and images. */}
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wide text-foreground">Behind page content</span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={behindContent}
                              onClick={() => setBehindContent((v) => !v)}
                              className={`keep-rounded relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${behindContent ? 'bg-primary' : 'bg-muted-foreground/30'}`}
                              aria-label={behindContent ? 'Draw the background over the content' : 'Draw the background behind the content'}
                            >
                              <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${behindContent ? 'translate-x-5' : 'translate-x-1'}`} />
                            </button>
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-1">{behindContent ? 'The background is drawn UNDER the page text and images (PDFCraft style).' : 'The background is drawn over the page content (old overlay behavior).'}</p>
                        </div>

                        {/* APPLY TO */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Apply to</div>
                          <p className="text-[11px] text-muted-foreground mb-2">All pages, or just one page.</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setApplyMode('all')}
                              aria-pressed={applyMode === 'all'}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                applyMode === 'all'
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Every page
                            </button>
                            <button
                              type="button"
                              onClick={() => setApplyMode('specific')}
                              aria-pressed={applyMode === 'specific'}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                applyMode === 'specific'
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              This page only
                            </button>
                          </div>
                          {applyMode === 'specific' && (
                            <div className="flex items-center gap-2 mt-2">
                              <button type="button" onClick={() => setTargetPage((p) => Math.max(1, p - 1))} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border hover:border-primary/50" aria-label="Previous page">
                                <Minus className="h-4 w-4" />
                              </button>
                              <span className="text-sm font-semibold tabular-nums min-w-[90px] text-center">Page {Math.min(targetPage, Math.max(pageCount, 1))} / {Math.max(pageCount, 1)}</span>
                              <button type="button" onClick={() => setTargetPage((p) => Math.min(Math.max(pageCount, 1), p + 1))} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border hover:border-primary/50" aria-label="Next page">
                                <Plus className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                          {/* ─── Page filter (PDFCraft ranges): narrows the chosen
                              pages to odd, even, or a typed range. ─── */}
                          <div className="mt-3">
                            <label htmlFor="pdfbg-filter" className="block text-[11px] font-bold uppercase tracking-wide text-foreground mb-1">Page filter</label>
                            <select id="pdfbg-filter" value={bgPageFilter} onChange={(e) => setBgPageFilter(e.target.value as 'all' | 'odd' | 'even' | 'range')} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                              <option value="all">All chosen pages</option>
                              <option value="odd">Odd pages only</option>
                              <option value="even">Even pages only</option>
                              <option value="range">Custom range</option>
                            </select>
                            {bgPageFilter === 'range' && (
                              <Input
                                value={bgPageRange}
                                onChange={(e) => setBgPageRange(e.target.value)}
                                placeholder="e.g. 1-3, 5, 8-10"
                                className="mt-1.5 h-9 text-sm"
                                aria-label="Pages to fill"
                              />
                            )}
                          </div>
                        </div>

                        {/* OPACITY */}
                        <div>
                          <div className="flex justify-between text-xs font-bold uppercase tracking-wide text-foreground mb-1">
                            <span>Opacity</span><span className="tabular-nums">{opacity}%</span>
                          </div>
                          <input type="range" min={5} max={100} value={opacity} onChange={(e) => setOpacity(parseInt(e.target.value, 10))} className="w-full accent-[var(--primary)]" aria-label="Opacity" />
                          <p className="text-[11px] text-muted-foreground mt-1.5 flex items-start gap-1.5">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-500" />
                            Works as a tint over your pages — keep opacity low so text stays readable.
                          </p>
                        </div>

                        {isProcessing && (
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            Applying the background…
                          </div>
                        )}
                      </div>
                    }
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

        {/* Mobile-only settings drawer controls */}
        {!result && file && (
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
              className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-[3px_3px_0_0_rgba(25,28,35,0.5)] active:scale-95 transition-transform"
            >
              <Settings2 className="h-4 w-4" />
              Settings
            </button>
          </>
        )}

        {!result && (
          <>
            <section className="bg-background">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Features</div>
                  <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Why Use This PDF Background Tool</h2>
                </div>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Backgrounds in Three Steps</h2>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Needs a PDF Background?</h2>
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

        <section className="relative bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Style Your Pages?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Color tints and image backgrounds. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <Droplets className="h-4 w-4" /> Apply Background
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Watermark</a>{' · '}
              <a href="/pdf-add-image/" className="text-white/80 underline underline-offset-2 hover:text-white">Add Image to PDF</a>{' · '}
              <a href="/pdf-header-footer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Header &amp; Footer</a>{' · '}
              <a href="/pdf-grayscale/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Grayscale</a>{' · '}
              <a href="/pdf-crop/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Crop</a>
            </div>
          </div>
        </section>

        {!result && <RelatedPdfTools currentHref="/pdf-background/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
