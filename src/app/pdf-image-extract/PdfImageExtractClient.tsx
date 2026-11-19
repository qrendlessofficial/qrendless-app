'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace, PdfPillSelect } from '@/components/shared/PdfToolWorkspace';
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
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  Layers,
  Globe,
  Images,
  CheckCircle2,
  RotateCw,
  FileArchive,
  ImageIcon,
  Search,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: Zap, title: 'One Click, All Images', desc: 'Click "Extract Images" and the tool walks every page, pulls out every embedded picture, and packs them into one ZIP. No screenshotting page by page.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. The pdf.js library does all the work inside your browser. No uploads. No tracking. No copies.', color: 'from-primary to-primary' },
  { icon: Images, title: 'Original Quality', desc: 'Images are decoded exactly as stored in the PDF — not screenshots. Each picture keeps its real pixel size, so logos, photos, and charts come out crisp.', color: 'from-amber-600 to-amber-500' },
  { icon: FileArchive, title: 'Smart ZIP Output', desc: 'Files are named page-1-img-1, page-2-img-2… Duplicate images are detected and kept once. A gallery preview shows every image before you download.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: ImageIcon, name: 'Reuse Company Assets', desc: 'Pull the logo and product shots out of a brand PDF so you can reuse them in slides and social posts.' },
  { icon: Layers, name: 'Report Charts & Figures', desc: 'Extract charts, diagrams, and figures from a research or annual report PDF at full resolution for your own deck.' },
  { icon: Globe, name: 'Product Catalogs', desc: 'Catalog PDFs hide hundreds of product photos. Extract them all in one ZIP instead of clicking through 200 pages.' },
  { icon: Search, name: 'Evidence & Discovery', desc: 'Collect every image from a legal or audit PDF in order, with page numbers in the file names for easy citing.' },
  { icon: Images, name: 'Meme & Design Hunting', desc: 'Found a great illustration inside a shared PDF? Extract it at original quality — no blurry screenshot.' },
  { icon: FileDown, name: 'Old Scans & Archives', desc: 'Scan archives and pull out the embedded photos for a family album or a digital backup.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF works. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Pick Format & Filters', desc: 'Choose PNG or JPEG, skip tiny icons if you want, and (optionally) limit extraction to specific pages like "1-5, 8".' },
  { icon: FileDown, title: '3. Extract and Download', desc: 'Click "Extract Images". A gallery shows every picture found. Click Download to save them all as one ZIP.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF image extractor free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Extract from one PDF or a hundred — same free price forever.' },
  { q: 'How does the image extractor work?', a: 'The tool loads your PDF in your browser using the pdf.js JavaScript library. It walks the drawing commands of every page, finds every image the page paints, decodes it at full resolution, and saves each one as a PNG or JPEG file. Nothing is sent to a server.' },
  { q: 'Are the images re-compressed or screenshots?', a: 'No. The images are decoded exactly as the PDF stores them. A screenshot would capture what the page looks like on screen; extraction gives you the real embedded image file at its true pixel size.' },
  { q: 'Why did I get fewer images than I expected?', a: 'Two common reasons: (1) "Skip tiny images" is on and small icons or bullets were filtered — turn it off to keep everything; (2) the image is repeated on many pages — duplicates are detected and saved once. Also, some PDFs draw photos as vector graphics or text; those are not images and cannot be extracted.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All extraction happens inside your browser using pdf.js and JSZip. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'Can I extract images from only some pages?', a: 'Yes. Type the pages in the "Pages" field, like "1-5, 8". Leave it empty to scan every page.' },
  { q: 'PNG or JPEG — which should I pick?', a: 'PNG is lossless and best for logos, charts, and screenshots. JPEG files are smaller and best for photos. If you are not sure, keep PNG.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Parse "1-5, 8" → sorted unique list of page numbers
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

type ExtractedImage = {
  name: string;
  page: number;
  width: number;
  height: number;
  blobUrl: string;
  bytes: number;
};

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfImageExtractClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [hasResult, setHasResult] = useState(false);
  const [results, setResults] = useState<ExtractedImage[]>([]);
  const [resultZip, setResultZip] = useState<Uint8Array | null>(null);
  const [resultName, setResultName] = useState('extracted-images.zip');
  const [resultSize, setResultSize] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Settings
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [skipTiny, setSkipTiny] = useState(true);
  // Adjustable threshold for the skip-tiny filter (PDFCraft export.all_images
  // min_size: skip images with fewer pixels on their shorter side; 64 keeps the
  // previous behaviour, 0 keeps everything).
  const [minSize, setMinSize] = useState<number>(64);
  const [dedupe, setDedupe] = useState(true);
  const [pages, setPages] = useState('');

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);

  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    setSettingsOpen(false);
  };

  const originalFile = files[0] ?? null;
  const [pageCount, setPageCount] = useState(0);

  useEffect(() => {
    if (files.length === 0 || hasResult) setSettingsOpen(false);
  }, [files.length, hasResult]);

  // ─── Upload ────────────────────────────────────────────────────────────────
  const resetResult = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setHasResult(false);
    setResultZip(null);
    setResultSize(0);
    setProgress(0);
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
    resetResult();
    setIsProcessing(false);
    setResults([]);
    setFiles([pdfs[0]]);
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

  useEffect(() => {
    return () => {
      if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(resultUrlRef.current);
      }
    };
  }, []);

  // Cleanup gallery blob URLs when starting over
  const handleReset = useCallback(() => {
    resetResult();
    for (const r of results) URL.revokeObjectURL(r.blobUrl);
    setResults([]);
    setFiles([]);
    setPageCount(0);
    setError(null);
    setIsProcessing(false);
    setPages('');
  }, [resetResult, results]);

  // ─── Engine: walk pages, decode image XObjects ─────────────────────────────
  const handleExtract = useCallback(async () => {
    if (!originalFile) return;
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setHasResult(false);
    setResultZip(null);
    for (const r of results) URL.revokeObjectURL(r.blobUrl);
    setResults([]);
    try {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      const JSZip = (await import('jszip')).default;
      const buf = new Uint8Array(await originalFile.arrayBuffer());
      setProgress(15);
      const doc = await pdfjs.getDocument({ data: buf }).promise;
      const total = doc.numPages;
      const scope = parsePageList(pages, total);
      const seen = new Set<string>();
      const found: ExtractedImage[] = [];
      const mime = format === 'png' ? 'image/png' : 'image/jpeg';
      const ext = format === 'png' ? 'png' : 'jpg';

      const decodeToBlob = async (obj: { width?: number; height?: number; data?: Uint8ClampedArray | Uint8Array; bitmap?: ImageBitmap }): Promise<{ blob: Blob | null; w: number; h: number } | null> => {
        try {
          const w = obj.width ?? (obj.bitmap ? obj.bitmap.width : 0);
          const h = obj.height ?? (obj.bitmap ? obj.bitmap.height : 0);
          if (!w || !h) return null;
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) return null;
          if (obj.bitmap) {
            ctx.drawImage(obj.bitmap, 0, 0);
          } else if (obj.data) {
            const data = obj.data;
            let imageData: ImageData;
            if (data.length === w * h * 4) {
              imageData = new ImageData(new Uint8ClampedArray(data), w, h);
            } else if (data.length === w * h * 3) {
              imageData = new ImageData(w, h);
              for (let p = 0, q = 0; p < w * h; p += 1) {
                imageData.data[p * 4] = data[q];
                imageData.data[p * 4 + 1] = data[q + 1];
                imageData.data[p * 4 + 2] = data[q + 2];
                imageData.data[p * 4 + 3] = 255;
                q += 3;
              }
            } else if (data.length === w * h) {
              imageData = new ImageData(w, h);
              for (let p = 0; p < w * h; p += 1) {
                imageData.data[p * 4] = data[p];
                imageData.data[p * 4 + 1] = data[p];
                imageData.data[p * 4 + 2] = data[p];
                imageData.data[p * 4 + 3] = 255;
              }
            } else {
              // Packed or unsupported format — let pdf.js handle via a repaint path
              return null;
            }
            ctx.putImageData(imageData, 0, 0);
          } else {
            return null;
          }
          const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, format === 'jpeg' ? 0.92 : undefined));
          return blob ? { blob, w, h } : null;
        } catch {
          return null;
        }
      };

      const pagesToScan = scope ?? Array.from({ length: total }, (_, i) => i + 1);
      for (let pi = 0; pi < pagesToScan.length; pi += 1) {
        const pageNo = pagesToScan[pi];
        const page = await doc.getPage(pageNo);
        const ops = await page.getOperatorList();
        const fn = ops.fnArray;
        const args = ops.argsArray;
        for (let i = 0; i < fn.length; i += 1) {
          const op = fn[i];
          if (op !== (pdfjs.OPS.paintImageXObject as number) && op !== (pdfjs.OPS.paintImageXObjectRepeat as number) && op !== (pdfjs.OPS.paintInlineImageXObject as number)) continue;
          try {
            const arg = args[i]?.[0];
            if (op === (pdfjs.OPS.paintInlineImageXObject as number)) {
              // arg IS the image object
              const w = (arg as { width?: number }).width ?? 0;
              const h = (arg as { height?: number }).height ?? 0;
              if (skipTiny && (w < minSize || h < minSize)) continue;
              const dec = await decodeToBlob(arg as never);
              if (!dec?.blob) continue;
              const name = `page-${pageNo}-img-${found.length + 1}.${ext}`;
              found.push({ name, page: pageNo, width: dec.w, height: dec.h, blobUrl: URL.createObjectURL(dec.blob), bytes: dec.blob.size });
            } else {
              const objId = typeof arg === 'string' ? arg : String(arg);
              if (dedupe) {
                if (seen.has(objId)) continue;
                seen.add(objId);
              }
              const img = await new Promise<{ width?: number; height?: number; data?: Uint8ClampedArray; bitmap?: ImageBitmap }>((resolve, reject) => {
                try {
                  // CommonObjs — resolved images
                  const objs = (page as unknown as { objs: { get: (id: string, cb?: (o: never) => void) => unknown } }).objs;
                  const got = objs.get(objId, (o: never) => resolve(o as never));
                  if (got && typeof got === 'object') resolve(got as never);
                  // If neither sync nor callback fired, pdf.js throws when missing
                } catch (e) {
                  reject(e);
                }
              });
              const w = img?.width ?? 0;
              const h = img?.height ?? 0;
              if (skipTiny && (w < minSize || h < minSize)) continue;
              const dec = await decodeToBlob(img);
              if (!dec?.blob) continue;
              const name = `page-${pageNo}-img-${found.length + 1}.${ext}`;
              found.push({ name, page: pageNo, width: dec.w, height: dec.h, blobUrl: URL.createObjectURL(dec.blob), bytes: dec.blob.size });
            }
          } catch {
            // This particular image could not be decoded — keep going
          }
        }
        page.cleanup();
        setProgress(15 + Math.round(((pi + 1) / pagesToScan.length) * 80));
      }

      if (found.length === 0) {
        setError('No embedded images were found in this PDF. Some PDFs draw pictures as vector graphics or text — those cannot be extracted. Try turning off "Skip tiny images".');
        setIsProcessing(false);
        setProgress(0);
        return;
      }

      // Pack ZIP
      const zip = new JSZip();
      for (const r of found) {
        const blob = await (await fetch(r.blobUrl)).blob();
        zip.file(r.name, blob);
      }
      const zipped = new Uint8Array(await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }));
      setResultZip(zipped);
      setResultName(originalFile.name.replace(/\.pdf$/i, '') + '-images.zip');
      setResultSize(zipped.length);
      setResults(found);
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while extracting images. Try a different PDF.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [originalFile, format, skipTiny, minSize, dedupe, pages, results]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (!resultZip) return;
    const blob = new Blob([resultZip as unknown as BlobPart], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = resultName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      if (resultUrlRef.current === url) {
        URL.revokeObjectURL(url);
        resultUrlRef.current = null;
      }
    }, 1500);
  }, [resultZip, resultName]);

  const totalImageBytes = results.reduce((s, r) => s + r.bytes, 0);
  const gallery = results.slice(0, 60);

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!originalFile && (
          <PdfToolHero
            icon={<Images className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Image Extract"
            tagline="Pull every embedded image out of a PDF at its original quality — photos, logos, charts, figures — and download them all as one ZIP. 100% browser-based — your PDF never leaves your device."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
            {!originalFile ? (
              <div className="max-w-3xl mx-auto">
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
                  multiple={false}
                  buttonLabel="Select PDF"
                />
              </div>
            ) : hasResult ? (
              <div className="max-w-3xl mx-auto py-6">
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                        <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">{results.length} image{results.length === 1 ? '' : 's'} extracted!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">{resultName} · {formatBytes(resultSize)}</div>
                      </div>
                      <Button
                        onClick={handleDownload}
                        className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                      >
                        <Download className="h-4 w-4" /> Download ZIP
                      </Button>
                    </div>
                    {/* Gallery preview */}
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                      {gallery.map((r) => (
                        <div key={r.name} className="group relative rounded border border-border/50 bg-background overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={r.blobUrl} alt={`${r.name} — ${r.width}×${r.height}`} className="w-full h-20 object-contain bg-white" loading="lazy" />
                          <span className="absolute bottom-0 inset-x-0 bg-black/55 text-white text-[9px] px-1 py-0.5 truncate">{r.width}×{r.height}</span>
                        </div>
                      ))}
                    </div>
                    {results.length > gallery.length && (
                      <p className="text-[11px] text-muted-foreground text-center">Showing first {gallery.length} of {results.length} images — the ZIP has them all.</p>
                    )}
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
                <PdfToolNavRail activeHref="/pdf-image-extract/" />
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
                    title="Extract Images from PDF"
                    icon={<Images className="h-5 w-5" />}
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
                    actionLabel="Extract Images"
                    onAction={handleExtract}
                    isProcessing={isProcessing}
                    actionDisabled={isProcessing}
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        <div className="max-w-md mx-auto w-full space-y-3 py-4">
                          <div className="rounded border border-border/60 bg-card p-4 space-y-2">
                            <div className="flex items-center gap-2">
                              <Images className="h-5 w-5 text-primary" />
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-foreground truncate">{originalFile.name}</div>
                                <div className="text-[11px] text-muted-foreground">{formatBytes(originalFile.size)}{pageCount > 0 ? ` · ${pageCount} page${pageCount === 1 ? '' : 's'}` : ''}</div>
                              </div>
                            </div>
                          </div>
                          <p className="text-[11px] sm:text-xs text-muted-foreground text-center">
                            Click "Extract Images" — the tool walks every page, decodes each embedded picture at full resolution, and shows a gallery before you download.
                          </p>
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="flex flex-col h-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-3">
                        <div>
                          <div className="text-xs font-bold text-foreground mb-1">Output format</div>
                          <PdfPillSelect<'png' | 'jpeg'>
                            value={format}
                            onChange={(v) => setFormat(v)}
                            options={[
                              { value: 'png', label: 'PNG (lossless)' },
                              { value: 'jpeg', label: 'JPEG (smaller)' },
                            ]}
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">PNG for logos and charts. JPEG for photos.</p>
                        </div>

                        <label className="flex items-start gap-2 text-xs text-foreground cursor-pointer">
                          <input type="checkbox" checked={skipTiny} onChange={(e) => setSkipTiny(e.target.checked)} className="h-4 w-4 mt-0.5 accent-[hsl(var(--primary))]" />
                          <span>
                            <span className="font-bold">Skip tiny images</span>
                            <span className="block text-[11px] text-muted-foreground mt-0.5">Ignores icons, bullets, and decorations under 64 px.</span>
                          </span>
                        </label>

                        {/* Adjustable minimum size (PDFCraft min_size) */}
                        <div className={skipTiny ? '' : 'opacity-50 pointer-events-none'}>
                          <label className="block text-xs font-bold text-foreground mb-1" htmlFor="ie-minsize">Minimum size (px)</label>
                          <input
                            id="ie-minsize"
                            type="number"
                            min={0}
                            max={10000}
                            value={minSize}
                            onChange={(e) => setMinSize(Math.min(10000, Math.max(0, Number(e.target.value) || 0)))}
                            disabled={!skipTiny}
                            className="h-9 w-28 rounded-md border border-input bg-background px-2 text-sm tabular-nums disabled:cursor-not-allowed"
                            aria-label="Minimum image size in pixels, 0 keeps every image"
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">Images smaller than this on either side are skipped. Set 0 to keep every image.</p>
                        </div>

                        <label className="flex items-start gap-2 text-xs text-foreground cursor-pointer">
                          <input type="checkbox" checked={dedupe} onChange={(e) => setDedupe(e.target.checked)} className="h-4 w-4 mt-0.5 accent-[hsl(var(--primary))]" />
                          <span>
                            <span className="font-bold">Keep duplicates once</span>
                            <span className="block text-[11px] text-muted-foreground mt-0.5">The same image reused on many pages is saved a single time.</span>
                          </span>
                        </label>

                        <div>
                          <label className="block text-xs font-bold text-foreground mb-1" htmlFor="ie-pages">Pages (optional)</label>
                          <input
                            id="ie-pages"
                            value={pages}
                            onChange={(e) => setPages(e.target.value)}
                            placeholder={pageCount > 0 ? `All ${pageCount} pages — or type like 1-5, 8` : 'All pages — or type like 1-5, 8'}
                            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                          />
                          {pages.trim() && pageCount > 0 && (
                            <p className={'text-[11px] mt-1 ' + (parsePageList(pages, pageCount) ? 'text-muted-foreground' : 'text-red-500')}>
                              {parsePageList(pages, pageCount)
                                ? `${parsePageList(pages, pageCount)!.length} page${parsePageList(pages, pageCount)!.length === 1 ? '' : 's'} will be scanned.`
                                : `Enter valid page numbers like 1-3, 5, 8-10 — this PDF has ${pageCount} pages.`}
                            </p>
                          )}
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Three Steps, One Click</h2>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Extracts Images from PDFs?</h2>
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Pull Those Images Out?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Original quality, one ZIP, gallery preview. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <Images className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-grayscale/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Grayscale</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>
            </div>
          </div>
        </section>

        {!originalFile && <RelatedPdfTools currentHref="/pdf-image-extract/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
