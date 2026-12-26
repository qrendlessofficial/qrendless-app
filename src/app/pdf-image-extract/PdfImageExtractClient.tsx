'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { PdfToolWorkspace, PdfPillSelect } from '@/components/shared/PdfToolWorkspace';
import { PdfSettingsPageNav, PdfSettingsSection } from '@/components/shared/pdf-settings-controls';
import { usePdfDesktopShortcuts } from '@/hooks/use-pdf-desktop-shortcuts';
import PdfPagePreview from '@/components/shared/PdfPagePreview';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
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
  Images,
  FileArchive,
  ImageIcon,
  Search,
  FileText,
  Loader2,
} from '@/components/shared/sprite-icons';
import { loadPdfjs } from '@/lib/pdfjs';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';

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

// ─── pdf.js image-object resolution (both object stores) ──────────────────

/** Shape of an image payload pdf.js delivers to the main thread. */
type PdfImageObj = {
  width?: number;
  height?: number;
  data?: Uint8ClampedArray | Uint8Array;
  bitmap?: ImageBitmap;
  kind?: number;
  smask?: { data?: Uint8ClampedArray | Uint8Array; width?: number; height?: number } | null;
};

/** Minimal structural view of pdf.js's PDFObjects store. */
type PdfObjectsStore = {
  has?: (objId: string) => boolean;
  get?: (objId: string, callback?: (o: PdfImageObj) => void) => PdfImageObj | null;
};

/** Minimal structural view of pdf.js's PDFPageProxy for object lookup. */
type PdfPageProxyLike = {
  objs?: PdfObjectsStore | null;
  commonObjs?: PdfObjectsStore | null;
};

/**
 * Resolve a paintImageXObject payload from pdf.js's TWO object stores.
 *
 * pdf.js keeps page-local images in `page.objs`, but REUSED images (the
 * global image cache — pdf.js `_sendImgData(..., cacheGlobally)` →
 * `handler.send("commonobj", …)`) land in `transport.commonObjs` with a
 * `g_`-prefixed id. Reading only one store left the await promise pending
 * FOREVER on globally cached images — the exact "extraction stuck on
 * page 1" hang. Both stores are now probed, synchronously first, then via
 * registered callbacks, always under a hard timeout so a single
 * undecodable/undelivered image can never freeze the scan.
 */
async function resolvePdfImageObj(
  page: PdfPageProxyLike,
  objId: string,
  timeoutMs = 10000
): Promise<PdfImageObj | null> {
  const stores = [page.objs, page.commonObjs].filter(Boolean) as PdfObjectsStore[];
  // Fast path — the object already reached the main thread.
  for (const store of stores) {
    try {
      if (store.has?.(objId)) {
        const o = store.get?.(objId);
        if (o && typeof o === 'object') return o;
      }
    } catch { /* raced or unreadable — fall through to the callback path */ }
  }
  // Slow path — wait for the worker to deliver it (whichever store wins).
  return new Promise<PdfImageObj | null>((resolve) => {
    let settled = false;
    const finish = (o: PdfImageObj | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(o && typeof o === 'object' ? o : null);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    for (const store of stores) {
      try {
        store.get?.(objId, (o) => finish(o ?? null));
      } catch { /* store refuses callbacks — ignore */ }
    }
  });
}

/**
 * Content-level dedupe fingerprint: size + sampled FNV-1a over the encoded
 * blob. pdf.js can deliver the SAME picture twice under different object ids
 * (page-local on first paint, `g_`-prefixed once the global image cache kicks
 * in) — id-based dedupe alone then exports the logo N times. Canvas encoding
 * is deterministic, so identical images always produce identical blobs.
 */
async function blobFingerprint(blob: Blob): Promise<string> {
  try {
    const buf = new Uint8Array(await blob.arrayBuffer());
    let h = 0x811c9dc5;
    const step = Math.max(1, Math.floor(buf.length / 8192));
    for (let i = 0; i < buf.length; i += step) {
      h ^= buf[i];
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return `${buf.length}-${h.toString(16)}`;
  } catch {
    return ''; // unreadable blob — never block extraction on dedupe
  }
}

type ExtractedImage = {
  name: string;
  page: number;
  width: number;
  height: number;
  blobUrl: string;
  blob: Blob;
  bytes: number;
};

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfImageExtractClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [results, setResults] = useState<ExtractedImage[]>([]);
  const [resultName, setResultName] = useState('extracted-images.zip');
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Controlled preview page — sidebar page nav, preview canvas and thumbnail
  // rail stay perfectly in sync (same-to-same with PDF Attachments).
  const [previewPage, setPreviewPage] = useState(1);
  // Live extraction status line, e.g. "Scanning page 3 of 12 — Found 8 images..."
  const [scanLabel, setScanLabel] = useState<string | null>(null);
  // Per-image selection for "download selected only" ZIPs.
  const [selected, setSelected] = useState<Record<string, boolean>>({});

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
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);
  // Cancellation token — bumped whenever a new run starts OR the user swaps
  // the file / resets, so a slow in-flight scan can never write stale results
  // into a fresh session (no ghost results, no leaked pdf.js workers).
  const runIdRef = useRef(0);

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
  const [pageCount, setPageCount] = useState(0);

  const goToPage = useCallback((n: number) => {
    setPreviewPage(Math.max(1, Math.min(n, pageCount || 1)));
  }, [pageCount]);

  useEffect(() => {
    if (files.length === 0) setSettingsOpen(false);
  }, [files.length]);

  // ─── Upload ────────────────────────────────────────────────────────────────
  const resetResult = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setProgress(0);
    setScanLabel(null);
  }, []);

  /** Revoke every gallery preview URL — called on new upload, reset and
   *  re-extract so blob URLs never leak between sessions. */
  const revokeGallery = useCallback((list: ExtractedImage[]) => {
    for (const r of list) {
      try { URL.revokeObjectURL(r.blobUrl); } catch { /* ignore */ }
    }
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
    runIdRef.current += 1; // abort any in-flight scan before swapping files
    revokeGallery(results);
    setResults([]);
    setSelected({});
    setPreviewPage(1);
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
  }, [resetResult, results, revokeGallery]);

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
    runIdRef.current += 1; // abort any in-flight scan
    resetResult();
    revokeGallery(results);
    setResults([]);
    setSelected({});
    setFiles([]);
    setPageCount(0);
    setError(null);
    setIsProcessing(false);
    setPages('');
    setPreviewPage(1);
  }, [resetResult, revokeGallery, results]);

  // ─── Engine: walk pages, decode image XObjects ─────────────────────────────
  const handleExtract = useCallback(async () => {
    if (!originalFile) return;
    const runId = ++runIdRef.current;
    const alive = () => runIdRef.current === runId;
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setScanLabel('Preparing…');
    revokeGallery(results);
    setResults([]);
    setSelected({});
    let doc: PDFDocumentProxy | null = null;
    try {
      // Centralized pdf.js loader — compat polyfills for older mobile browsers,
      // workerSrc assigned once, module cached across tools (see src/lib/pdfjs.ts).
      const pdfjs = await loadPdfjs();
      const buf = new Uint8Array(await originalFile.arrayBuffer());
      if (!alive()) return;
      setProgress(15);
      doc = await pdfjs.getDocument({ data: buf }).promise;
      if (!alive()) return;
      const total = doc.numPages;
      const scope = parsePageList(pages, total);
      const seen = new Set<string>();
      const seenFp = new Set<string>();
      const found: ExtractedImage[] = [];
      const mime = format === 'png' ? 'image/png' : 'image/jpeg';
      const ext = format === 'png' ? 'png' : 'jpg';

      // pdf.js image-stream kinds (stable internal enum): 1 = GRAYSCALE_1BPP
      // (packed bits, MSB-first), 2 = RGB_24BPP, 3 = RGBA_32BPP. Everything
      // else is length-detected below. CMYK / Indexed / Grayscale streams are
      // always normalized to RGB(A) by pdf.js before delivery, so colors never
      // invert or turn black.
      const PDF_KIND_GRAY_1BPP = 1;
      const PDF_KIND_RGB_24BPP = 2;
      const PDF_KIND_RGBA_32BPP = 3;

      const decodeToBlob = async (obj: { width?: number; height?: number; data?: Uint8ClampedArray | Uint8Array; bitmap?: ImageBitmap; kind?: number; smask?: { data?: Uint8ClampedArray | Uint8Array; width?: number; height?: number } | null }): Promise<{ blob: Blob | null; w: number; h: number } | null> => {
        try {
          const w = obj.width ?? (obj.bitmap ? obj.bitmap.width : 0);
          const h = obj.height ?? (obj.bitmap ? obj.bitmap.height : 0);
          if (!w || !h) return null;
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) return null;
          // JPEG has no alpha channel — transparent pixels would turn BLACK,
          // so every decode path paints an opaque white base first when the
          // output format is JPEG. PNG keeps true transparency (SMask/alpha).
          if (format === 'jpeg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
          }
          if (obj.bitmap) {
            ctx.drawImage(obj.bitmap, 0, 0);
          } else if (obj.data) {
            const data = obj.data;
            const px = w * h;
            let rgba: Uint8ClampedArray | null = null;
            const kind = typeof obj.kind === 'number' ? obj.kind : -1;
            if (kind === PDF_KIND_RGBA_32BPP || (kind === -1 && data.length === px * 4)) {
              // Already RGBA — keep every channel (alpha preserved for PNG).
              rgba = new Uint8ClampedArray(data);
            } else if (kind === PDF_KIND_RGB_24BPP || (kind === -1 && data.length === px * 3)) {
              rgba = new Uint8ClampedArray(px * 4);
              for (let p = 0, q = 0; p < px; p += 1) {
                rgba[p * 4] = data[q];
                rgba[p * 4 + 1] = data[q + 1];
                rgba[p * 4 + 2] = data[q + 2];
                rgba[p * 4 + 3] = 255;
                q += 3;
              }
            } else if (kind === -1 && data.length === px) {
              // 8-bit grayscale (pdf.js already normalized the color space)
              rgba = new Uint8ClampedArray(px * 4);
              for (let p = 0; p < px; p += 1) {
                const v = data[p];
                rgba[p * 4] = v;
                rgba[p * 4 + 1] = v;
                rgba[p * 4 + 2] = v;
                rgba[p * 4 + 3] = 255;
              }
            } else if (kind === -1 && data.length === px * 2) {
              // Gray + alpha pair — keep the real alpha
              rgba = new Uint8ClampedArray(px * 4);
              for (let p = 0, q = 0; p < px; p += 1, q += 2) {
                const v = data[q];
                rgba[p * 4] = v;
                rgba[p * 4 + 1] = v;
                rgba[p * 4 + 2] = v;
                rgba[p * 4 + 3] = data[q + 1];
              }
            } else {
              // Packed 1-bit grayscale (GRAYSCALE_1BPP): rowBytes = ceil(w/8),
              // MSB-first, bit 1 → white, bit 0 → black (PDF default Decode).
              const rowBytes = Math.floor((w + 7) / 8);
              if (kind === PDF_KIND_GRAY_1BPP || (data.length >= rowBytes * h && rowBytes > 0 && rowBytes * h <= px && data.length % rowBytes === 0)) {
                rgba = new Uint8ClampedArray(px * 4);
                for (let y = 0; y < h; y += 1) {
                  for (let x = 0; x < w; x += 1) {
                    const bit = (data[y * rowBytes + (x >> 3)] >> (7 - (x & 7))) & 1;
                    const v = bit ? 255 : 0;
                    const p = (y * w + x) * 4;
                    rgba[p] = v;
                    rgba[p + 1] = v;
                    rgba[p + 2] = v;
                    rgba[p + 3] = 255;
                  }
                }
              } else {
                // Truly unsupported layout — skip this image rather than
                // risk a black or inverted export.
                return null;
              }
            }
            // SMask compositing: PDF alpha masks ride on obj.smask as a
            // separate grayscale stream. Merge it as the real alpha channel
            // so transparent logos export as true transparent PNGs (JPEG
            // keeps its opaque white base painted above).
            const sm = obj.smask;
            if (rgba && sm && sm.data && sm.width && sm.height && sm.data.length >= sm.width * sm.height) {
              if (sm.width === w && sm.height === h) {
                for (let p = 0; p < px; p += 1) rgba[p * 4 + 3] = sm.data[p];
              } else {
                // Dimension mismatch — stretch the mask via a temp canvas
                // so its per-pixel gray values become the alpha channel.
                const mc = document.createElement('canvas');
                mc.width = sm.width;
                mc.height = sm.height;
                const mctx = mc.getContext('2d');
                if (mctx) {
                  const mImg = mctx.createImageData(sm.width, sm.height);
                  for (let p = 0; p < sm.width * sm.height; p += 1) {
                    const v = sm.data[p];
                    mImg.data[p * 4] = v;
                    mImg.data[p * 4 + 1] = v;
                    mImg.data[p * 4 + 2] = v;
                    mImg.data[p * 4 + 3] = 255;
                  }
                  mctx.putImageData(mImg, 0, 0);
                  ctx.drawImage(mc, 0, 0, w, h);
                  const stretched = ctx.getImageData(0, 0, w, h);
                  for (let p = 0; p < px; p += 1) rgba[p * 4 + 3] = stretched.data[p * 4];
                  mc.width = 0;
                  mc.height = 0;
                }
              }
            }
            if (rgba) {
              ctx.putImageData(new ImageData(rgba, w, h), 0, 0);
            }
          } else {
            return null;
          }
          const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, format === 'jpeg' ? 0.92 : undefined));
          // Detach the canvas backing store immediately — this helper runs once
          // per embedded image, so image-heavy PDFs (e.g. scans) would otherwise
          // stack full-resolution canvases between GC cycles on mobile.
          canvas.width = 0;
          canvas.height = 0;
          return blob ? { blob, w, h } : null;
        } catch {
          return null;
        }
      };

      const pagesToScan = scope ?? Array.from({ length: total }, (_, i) => i + 1);
      for (let pi = 0; pi < pagesToScan.length; pi += 1) {
        const pageNo = pagesToScan[pi];
        if (!alive()) return;
        setScanLabel(`Scanning page ${pageNo} of ${total} — Found ${found.length} image${found.length === 1 ? '' : 's'}...`);
        // Per-page error isolation: one damaged or unsupported page must
        // never kill the whole extraction — skip it, keep scanning.
        let page: PDFPageProxy | null = null;
        try {
          page = await doc.getPage(pageNo);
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
                // Content-level dedupe — see blobFingerprint().
                if (dedupe) {
                  const fp = await blobFingerprint(dec.blob);
                  if (fp) {
                    if (seenFp.has(fp)) continue;
                    seenFp.add(fp);
                  }
                }
                const name = `page-${pageNo}-img-${found.length + 1}.${ext}`;
                found.push({ name, page: pageNo, width: dec.w, height: dec.h, blobUrl: URL.createObjectURL(dec.blob), blob: dec.blob, bytes: dec.blob.size });
              } else {
                const objId = typeof arg === 'string' ? arg : String(arg);
                if (dedupe) {
                  if (seen.has(objId)) continue;
                  seen.add(objId);
                }
                // Resolve from BOTH page.objs and commonObjs under a hard
                // timeout — resolvePdfImageObj() is the fix for the "stuck
                // scanning page 1" hang on globally cached (reused) images.
                const img = await resolvePdfImageObj(page as unknown as PdfPageProxyLike, objId);
                const w = img?.width ?? 0;
                const h = img?.height ?? 0;
                if (skipTiny && (w < minSize || h < minSize)) continue;
                const dec = await decodeToBlob(img);
                if (!dec?.blob) continue;
                // Content-level dedupe — see blobFingerprint(). Catches the
                // same picture delivered under different ids (page-local +
                // g_-prefixed global cache entry).
                if (dedupe) {
                  const fp = await blobFingerprint(dec.blob);
                  if (fp) {
                    if (seenFp.has(fp)) continue;
                    seenFp.add(fp);
                  }
                }
                const name = `page-${pageNo}-img-${found.length + 1}.${ext}`;
                found.push({ name, page: pageNo, width: dec.w, height: dec.h, blobUrl: URL.createObjectURL(dec.blob), blob: dec.blob, bytes: dec.blob.size });
              }
            } catch {
              // This particular image could not be decoded — keep going
            }
          }
        } catch {
          // Damaged page isolated — continue with the remaining pages.
        } finally {
          // Release the page's decoded resources IMMEDIATELY after scanning —
          // on 500+ page PDFs this is what keeps memory flat on phones. Also
          // runs when the page itself threw mid-scan.
          if (page) { try { page.cleanup(); } catch { /* ignore */ } }
        }
        setProgress(15 + Math.round(((pi + 1) / pagesToScan.length) * 80));
      }

      setScanLabel(null);
      if (found.length === 0) {
        setError('No embedded images matched your current filters.');
        setResults([]);
        setIsProcessing(false);
        setProgress(0);
        openSettingsNow();
        return;
      }

      setResultName(originalFile.name.replace(/\.pdf$/i, '') + '-images.zip');
      setResults(found);
      openSettingsNow();
    } catch (err) {
      if (alive()) {
        setScanLabel(null);
        setError(err instanceof Error ? err.message : 'Something went wrong while extracting images. Try a different PDF.');
      }
    } finally {
      // ALWAYS release the pdf.js document + worker — success, failure or an
      // aborted run — so no worker or file buffer ever leaks between runs
      // (the old code only destroyed the document on the success path).
      if (doc) {
        try { await doc.destroy(); } catch { /* ignore */ }
        doc = null;
      }
      if (alive()) {
        setIsProcessing(false);
        setProgress(0);
        setScanLabel(null);
      }
    }
  }, [originalFile, format, skipTiny, minSize, dedupe, pages, results, revokeGallery]);

  // ─── ZIP building + downloads (built on demand — no giant buffer parked
  //     in memory while the user browses the gallery) ────────────────────────
  const buildZip = useCallback(async (list: ExtractedImage[]): Promise<Blob | null> => {
    if (list.length === 0) return null;
    const JSZip = (await import('jszip')).default;
    const zip = new JSZip();
    const used = new Set<string>();
    for (const r of list) {
      // Guard against duplicate filenames (dedupe off + same image twice).
      let n = r.name;
      let i = 1;
      while (used.has(n)) {
        const dot = n.lastIndexOf('.');
        n = `${n.slice(0, dot)} (${i})${n.slice(dot)}`;
        i += 1;
      }
      used.add(n);
      // Images are already-compressed formats — STORE avoids a slow,
      // memory-hungry DEFLATE pass (instant on mobile for 100+ images).
      zip.file(n, r.blob, { compression: 'STORE' });
    }
    return zip.generateAsync({ type: 'blob', compression: 'STORE' });
  }, []);

  const saveBlob = useCallback((blob: Blob, filename: string) => {
    // Revoke any previous download URL before replacing the ref — rapid
    // single-image downloads never leak object URLs.
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      if (resultUrlRef.current === url) {
        URL.revokeObjectURL(url);
        resultUrlRef.current = null;
      }
    }, 1500);
  }, []);

  const handleDownloadAll = useCallback(async () => {
    const zip = await buildZip(results);
    if (zip) saveBlob(zip, resultName);
  }, [buildZip, results, resultName, saveBlob]);

  const handleDownloadSelected = useCallback(async () => {
    const chosen = results.filter((r) => selected[r.name]);
    const zip = await buildZip(chosen);
    if (zip) saveBlob(zip, resultName.replace(/\.zip$/i, '') + '-selected.zip');
  }, [buildZip, results, selected, resultName, saveBlob]);

  const handleDownloadOne = useCallback((r: ExtractedImage) => {
    saveBlob(r.blob, r.name);
  }, [saveBlob]);

  const toggleSelected = useCallback((name: string) => {
    setSelected((prev) => ({ ...prev, [name]: !prev[name] }));
  }, []);

  const totalImageBytes = results.reduce((s, r) => s + r.bytes, 0);
  const selectedCount = results.filter((r) => selected[r.name]).length;
  // Sidebar gallery is capped for smooth mobile rendering; ZIP/downloads
  // always include every extracted image, not just the visible ones.
  const gallery = results.slice(0, 60);

  // ─── Desktop keyboard shortcuts (additive shared engine) ───
  // Ctrl/Cmd+S + Ctrl/Cmd+Enter run the Extract Images CTA; PageUp/PageDown/
  // Home/End drive the preview page through the existing clamped goToPage.
  // The three download buttons (All ZIP / Selected ZIP / single) intentionally
  // get NO extra bindings — downloads stay click-only. onFocusPageInput
  // omitted: PdfSettingsPageNav does not forward a ref.
  const shortcuts = usePdfDesktopShortcuts({
    toolName: 'Extract Images from PDF',
    handlers: {
      onSave: () => { void handleExtract(); },
      onNextPage: () => goToPage(previewPage + 1),
      onPrevPage: () => goToPage(previewPage - 1),
      onFirstPage: () => goToPage(1),
      onLastPage: () => goToPage(pageCount),
    },
  });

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
              <div className="w-full">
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
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to rounded-none! border-0"
                    progress={isProcessing ? progress : null}
                    actionLabel="Extract Images"
                    onAction={handleExtract}
                    isProcessing={isProcessing}
                    actionDisabled={isProcessing}
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0">
                        {/* CLEAN stage — only the PDF page canvas and the
                            vertical thumbnail rail. No caption, no file info
                            card, no nav bar under the preview: page switching,
                            document info and the extracted-images gallery all
                            live in the settings sidebar (same-to-same with PDF
                            Attachments). */}
                        <div className="flex-1 min-h-[280px]">
                          <PdfPagePreview
                            file={originalFile}
                            pageNum={previewPage}
                            onPageChange={goToPage}
                            nav={false}
                            caption={false}
                            ariaLabel="Page preview of the PDF"
                          />
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="flex flex-col h-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-3">
                        {/* DOCUMENT — compact info line (moved off the preview stage) */}
                        <PdfSettingsSection>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FileText className="h-4 w-4 text-primary shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-foreground truncate" title={originalFile.name}>
                                {originalFile.name}
                              </div>
                              <div className="text-[11px] text-muted-foreground tabular-nums truncate">
                                {formatBytes(originalFile.size)} • {pageCount} page{pageCount === 1 ? '' : 's'}
                              </div>
                            </div>
                          </div>
                        </PdfSettingsSection>

                        {/* PAGE NAVIGATION — 100% synced with the thumbnail rail */}
                        <PdfSettingsSection label="Page Navigation">
                          <PdfSettingsPageNav
                            page={previewPage}
                            numPages={pageCount > 0 ? pageCount : null}
                            onPageChange={goToPage}
                            disabled={pageCount <= 0}
                          />
                        </PdfSettingsSection>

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
                          <p className="text-[11px] text-muted-foreground mt-1">PNG keeps transparency. JPEG for photos.</p>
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
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <label className="block text-xs font-bold text-foreground" htmlFor="ie-pages">Pages (optional)</label>
                            {/* 1-click shortcut: extract from just the page
                                currently shown in the preview. */}
                            <button
                              type="button"
                              onClick={() => setPages(String(previewPage))}
                              className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-semibold text-foreground hover:border-primary/60 hover:text-primary transition-colors"
                              title={`Set pages to just page ${previewPage}`}
                            >
                              Current page: {previewPage}
                            </button>
                          </div>
                          <input
                            id="ie-pages"
                            value={pages}
                            onChange={(e) => setPages(e.target.value)}
                            placeholder={pageCount > 0 ? `All ${pageCount} pages — or type like 1-5, 8` : 'All pages — or type like 1-5, 8'}
                            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                          />
                          {pages.trim() && pageCount > 0 && (() => {
                            const parsed = parsePageList(pages, pageCount);
                            return (
                              <p className={'text-[11px] mt-1 ' + (parsed ? 'text-muted-foreground' : 'text-red-500')}>
                                {parsed
                                  ? `${parsed.length} page${parsed.length === 1 ? '' : 's'} will be scanned.`
                                  : `Invalid page range — this PDF has ${pageCount} pages.`}
                              </p>
                            );
                          })()}
                        </div>

                        {/* EXTRACTED IMAGES GALLERY — lives in the sidebar so
                            the preview stage stays clean; downloads are 1-click. */}
                        <PdfSettingsSection label={scanLabel ? 'Extracting' : 'Extracted Images'}>
                          {scanLabel ? (
                            <div className="flex items-center gap-2 rounded-md bg-primary/10 px-2.5 py-2">
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary shrink-0" />
                              <span className="text-[11px] font-medium text-foreground leading-snug">{scanLabel}</span>
                            </div>
                          ) : results.length === 0 ? (
                            <p className="text-[11px] text-muted-foreground leading-snug">
                              {error
                                ? error
                                : 'No embedded images matched your current filters — press Extract Images to scan the PDF.'}
                            </p>
                          ) : (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-foreground tabular-nums">
                                  Found {results.length} image{results.length === 1 ? '' : 's'} · {formatBytes(totalImageBytes)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setSelected({})}
                                  className="text-[10px] text-muted-foreground hover:text-foreground underline underline-offset-2"
                                  disabled={selectedCount === 0}
                                >
                                  Clear selection
                                </button>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={() => { void handleDownloadAll(); }}
                                  className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-2 py-2 text-[11px] font-bold text-primary-foreground hover:bg-primary/90 transition-colors"
                                >
                                  <FileArchive className="h-3.5 w-3.5" /> Download All (ZIP)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => { void handleDownloadSelected(); }}
                                  disabled={selectedCount === 0}
                                  className="inline-flex items-center justify-center gap-1.5 rounded-md border border-primary/50 bg-primary/10 px-2 py-2 text-[11px] font-bold text-primary hover:bg-primary/20 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                                >
                                  <Download className="h-3.5 w-3.5" /> Selected ({selectedCount})
                                </button>
                              </div>
                              <div className="grid grid-cols-2 gap-2 pt-1">
                                {gallery.map((r) => (
                                  <div key={r.name} className="group relative rounded-md border border-border/60 bg-background overflow-hidden">
                                    <img
                                      src={r.blobUrl}
                                      alt={`${r.name} — ${r.width} × ${r.height} pixels from page ${r.page}`}
                                      className="w-full h-20 object-contain bg-white"
                                      loading="lazy"
                                    />
                                    {/* Page source badge */}
                                    <span className="absolute top-1 left-1 rounded bg-black/60 px-1 py-px text-[9px] font-bold text-white leading-none">
                                      Page {r.page}
                                    </span>
                                    {/* Dimensions badge */}
                                    <span className="absolute bottom-1 left-1 rounded bg-black/55 px-1 py-px text-[9px] font-semibold text-white tabular-nums leading-none">
                                      {r.width} × {r.height}
                                    </span>
                                    {/* 1-click single download */}
                                    <button
                                      type="button"
                                      onClick={() => handleDownloadOne(r)}
                                      aria-label={`Download ${r.name}`}
                                      className="absolute top-1 right-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow hover:bg-primary/90 transition-colors"
                                    >
                                      <Download className="h-3 w-3" />
                                    </button>
                                    {/* Selection checkbox */}
                                    <label className="absolute bottom-1 right-1 inline-flex items-center gap-1 rounded bg-black/55 px-1 py-0.5 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={!!selected[r.name]}
                                        onChange={() => toggleSelected(r.name)}
                                        className="h-3 w-3 accent-[hsl(var(--primary))]"
                                        aria-label={`Select ${r.name} for batch download`}
                                      />
                                      <span className="text-[9px] font-semibold text-white tabular-nums">{formatBytes(r.bytes)}</span>
                                    </label>
                                  </div>
                                ))}
                              </div>
                              {results.length > gallery.length && (
                                <p className="text-[10px] text-muted-foreground text-center">
                                  Showing first {gallery.length} of {results.length} images — the ZIP always contains every image.
                                </p>
                              )}
                            </div>
                          )}
                        </PdfSettingsSection>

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
            <FeatureList title="The Best Free PDF Image Extractor" features={FEATURE_CARDS} band="light" />

            {/* SECTION: HOW IT WORKS — unified ToolLanding kit */}
            <HowItWorksSteps title="Three Steps, One Click" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

            {/* SECTION: USE CASES — unified ToolLanding kit */}
            <UseCaseList title="Who Extracts Images from PDFs?" useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
          </>
        )}

        {/* SECTION: FAQ — unified ToolLanding kit */}
        {/* SECTION: DEEP GUIDE — six-part capability block, sits ABOVE the FAQ (guide/FAQ/More-Tools untouched) */}
        <ToolDeepGuide content={PDF_DEEP_GUIDE['/pdf-image-extract/']} />

        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Pull Those Images Out?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Original quality, one ZIP, gallery preview. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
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
