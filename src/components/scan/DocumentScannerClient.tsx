'use client';

import { imageSizeRejection } from '@/lib/image-size-guard';
import { pdfSizeRejection } from '@/lib/pdf-size-guard';

/**
 * Document Scanner — main client component.
 *
 * UI is a FULL COPY of the site's gold-standard PDF-tool pattern used by
 * Merge PDF (PdfMergerClient):
 *
 *   Landing state:   PdfToolHero → PdfUploadDropzone (Upload FIRST, camera
 *                    second) → progress
 *   Editor state:    split-view PdfToolWorkspace + PdfToolNavRail
 *                    (left = corner editor on gradient, right = enhancement
 *                    options, sticky "Add to Document" action, mobile
 *                    Settings drawer <lg)
 *   Document state:  same split-view (left = numbered page-card grid exactly
 *                    like Merge PDF's file cards, right = page size / file
 *                    name / per-page JPEG, sticky "Download PDF" action)
 *   Result state:    "Your scanned PDF is ready!" card (Download / Start over)
 *
 * 100% client-side. Zero upload. Zero API calls. Zero third-party scanner
 * engine. All processing uses /src/lib/scan/* pure-TS engines.
 *
 * Safety: this is an isolated route component. It does not import or modify
 * any existing component, route, or lib outside /src/lib/scan and
 * /src/components/scan (shared components are imported read-only, exactly
 * like every other PDF tool on the site).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  Contrast,
  Crop,
  Download,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Loader2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ScanLine,
  Sun,
  Trash2,
  Upload,
  UploadCloud,
  Wand2,
  X,
  ZoomIn,
} from '@/components/shared/sprite-icons';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  PdfToolWorkspace,
  PdfOptionList,
  PdfOptionItem,
} from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';

import {
  captureBurst,
  captureFrame,
  fileToImageData,
  probeCapabilities,
  startCamera,
  type CameraHandle,
} from '@/lib/scan/camera';
import { processDocument, reprocessPage } from '@/lib/scan/pipeline';
import { buildMultiPagePdf, imageDataToJpegBytes, type PdfPageSize } from '@/lib/scan/pdf-writer';
import { isPdfFile, renderPdfAllPages } from '@/lib/scan/pdf-input';
import { rotateImageData } from '@/lib/scan/image-processing';
import { useScanStore } from '@/lib/scan/scan-store';
import {
  DEFAULT_ENHANCE,
  type Corners,
  type DocType,
  type EnhanceMode,
  type EnhanceOptions,
  type Point,
  type ScanPage,
  type ScannerCapabilities,
} from '@/lib/scan/types';

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */

function makeId(): string {
  return `page_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [meta, b64] = dataUrl.split(',');
  const mime = /:(.*?);/.exec(meta)?.[1] ?? 'image/jpeg';
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return new Blob([bytes], { type: mime });
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const DOC_TYPE_LABEL: Record<DocType, string> = {
  receipt: 'Receipt',
  document: 'Document',
  id: 'ID Card',
  whiteboard: 'Whiteboard',
  photo: 'Photo',
  unknown: 'Document',
};

const MODE_LABEL: Record<EnhanceMode, string> = {
  auto: 'Auto',
  magic: 'Magic Color',
  bw: 'Black & White',
  grayscale: 'Grayscale',
  original: 'Original',
};

const MODE_OPTIONS: { value: EnhanceMode; label: string; sub: string }[] = [
  { value: 'auto', label: 'Auto', sub: 'Smart pick — best mode per page' },
  { value: 'magic', label: 'Magic Color', sub: 'Bright, clean white-paper look' },
  { value: 'bw', label: 'Black & White', sub: 'Crisp text — great for receipts' },
  { value: 'grayscale', label: 'Grayscale', sub: 'Grey tones, keeps shading' },
  { value: 'original', label: 'Original', sub: 'Straighten only, no enhance' },
];

const PAGE_SIZE_OPTIONS: { value: PdfPageSize; label: string; sub: string }[] = [
  { value: 'fit', label: 'Fit to image', sub: 'Native scan size — 1px = 1pt' },
  { value: 'a4', label: 'A4', sub: '210 × 297 mm with 18pt margins' },
  { value: 'letter', label: 'US Letter', sub: '8.5 × 11 in with 18pt margins' },
];

/** Rotate stored corners for a 90° CW rotation of the underlying image. */
function rotateCorners90(c: Corners): Corners {
  return { tl: c.bl, tr: c.tl, br: c.tr, bl: c.br };
}

/**
 * Workspace <style> block — an exact copy of the Merge PDF tool's
 * split-view chrome CSS (class names prefixed scanner- so the two tools
 * never collide). It locks page scroll, squares corners inside the
 * workspace, hides scrollbars, and turns the right options panel into a
 * slide-in drawer on mobile (<lg).
 */
const WORKSPACE_CSS = `
  .scanner-workspace button, .scanner-workspace div, .scanner-workspace canvas, .scanner-workspace img, .scanner-workspace aside { border-radius: 0 !important; }
  .scanner-workspace { overflow: hidden !important; }
  .scanner-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
  .scanner-workspace aside { overflow-y: auto !important; }
  html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
  .scanner-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
  .scanner-workspace > div > div:first-child,
  .scanner-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
  *::-webkit-scrollbar,
  html::-webkit-scrollbar,
  body::-webkit-scrollbar,
  main::-webkit-scrollbar,
  .scanner-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
  *, html, body, main, .scanner-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
  .scanner-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
  /* ── Mobile-only settings drawer (Document Scanner ONLY — desktop lg+ completely untouched) ── */
  @media (max-width: 1023px) {
    .scanner-mobile-drawer aside {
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
    .scanner-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
    .scanner-mobile-drawer.drawer-open .scanner-drawer-back { visibility: hidden !important; }
    .scanner-mobile-drawer aside > div:first-child { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
    .scanner-drawer-backdrop { animation: scannerBackdropIn 0.15s ease both; will-change: opacity; }
  }
  @keyframes scannerBackdropIn { from { opacity: 0; } to { opacity: 1; } }
`;

type Phase = 'landing' | 'editor' | 'document' | 'result';

/* ------------------------------------------------------------------ *
 * Main component
 * ------------------------------------------------------------------ */

export default function DocumentScannerClient() {
  // Initialize to neutral defaults (matches SSR HTML) to avoid hydration mismatch,
  // then probe real capabilities after mount on the client.
  const [caps, setCaps] = useState<ScannerCapabilities>({
    hasCamera: false,
    hasGetUserMedia: false,
    hasOffscreenCanvas: false,
    hasWebGPU: false,
    hasWebWorker: false,
  });
  useEffect(() => {
    setCaps(probeCapabilities());
  }, []);

  // phase drives the whole UI (Merge PDF's items/hasResult split, generalized).
  const [phase, setPhase] = useState<Phase>('landing');
  const [inputMode, setInputMode] = useState<'upload' | 'camera'>('upload'); // Upload FIRST

  // Camera state
  const videoRef = useRef<HTMLVideoElement>(null);
  const camHandleRef = useRef<CameraHandle | null>(null);
  const [camState, setCamState] = useState<'idle' | 'starting' | 'live' | 'error'>('idle');
  const [burstMode, setBurstMode] = useState<boolean>(false);

  // Current capture (being edited before adding to document) → editor phase
  const [currentOriginal, setCurrentOriginal] = useState<ImageData | null>(null);
  const [currentCorners, setCurrentCorners] = useState<Corners | null>(null);
  const [currentPreview, setCurrentPreview] = useState<string>(''); // jpeg data url
  const [enhanceOpts, setEnhanceOpts] = useState<EnhanceOptions>(DEFAULT_ENHANCE);
  const [docType, setDocType] = useState<DocType>('unknown');
  const [processing, setProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);

  // Multi-page document
  const [pages, setPages] = useState<ScanPage[]>([]);
  const [fileName, setFileName] = useState<string>('scanned-document');
  const [pageSize, setPageSize] = useState<PdfPageSize>('fit');
  const [buildingPdf, setBuildingPdf] = useState<boolean>(false);

  // Result (Merge PDF pattern: build → result card with Download / Start over)
  const [pdfSize, setPdfSize] = useState<number>(0);
  const pdfBlobRef = useRef<Blob | null>(null);
  const pdfUrlRef = useRef<string | null>(null);

  // Shared UI state
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);

  // Mobile-only settings drawer (Merge PDF pattern)
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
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

  const working = phase !== 'landing';

  // File inputs: one always-mounted input (like Merge PDF) so the workspace's
  // "Add more" buttons can trigger it even when the dropzone isn't shown.
  const fileInputRef = useRef<HTMLInputElement>(null);

  /* ----- Camera control ----- */

  const startCam = useCallback(async () => {
    if (!videoRef.current) return;
    setCamState('starting');
    setError(null);
    try {
      const handle = await startCamera(videoRef.current);
      camHandleRef.current = handle;
      setCamState('live');
    } catch (e) {
      setCamState('error');
      setError(e instanceof Error ? e.message : 'Camera failed to start. Try Upload instead.');
    }
  }, []);

  const stopCam = useCallback(() => {
    camHandleRef.current?.stop();
    camHandleRef.current = null;
    setCamState('idle');
  }, []);

  useEffect(() => {
    return () => { camHandleRef.current?.stop(); };
  }, []);

  // Stop the camera whenever we leave the landing state.
  useEffect(() => {
    if (phase !== 'landing') stopCam();
  }, [phase, stopCam]);

  // Sync working state to the scan store (drives the landing page collapse).
  const setWorking = useScanStore((s) => s.setWorking);
  useEffect(() => {
    setWorking(working);
  }, [working, setWorking]);

  /* ----- Capture + pipeline ----- */

  const runPipeline = useCallback(async (frameInput: ImageData | ImageData[]) => {
    setProcessing(true);
    setProgress(10);
    // Yield to let UI paint the progress bar before the heavy sync work.
    await new Promise((r) => setTimeout(r, 16));
    try {
      const result = await processDocument(frameInput, {
        enhance: enhanceOpts,
        maxOutputDim: 2000,
        refineCorners: true,
        pickBestEnhance: true,
      });
      setProgress(80);
      // The "original" we keep for re-processing is the input frame.
      const inputFrame = Array.isArray(frameInput) ? frameInput[0] : frameInput;
      setCurrentOriginal(inputFrame);
      setCurrentCorners(result.corners);
      setCurrentPreview(result.processedJpeg);
      setDocType(result.docType);
      setPhase('editor');
      setProgress(100);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Processing failed.');
    } finally {
      setProcessing(false);
      setTimeout(() => setProgress(0), 400);
    }
  }, [enhanceOpts]);

  const onCapture = useCallback(async () => {
    if (!videoRef.current || camState !== 'live') return;
    try {
      if (burstMode) {
        const frames = await captureBurst(videoRef.current, 3, 120, 2000);
        await runPipeline(frames);
      } else {
        const frame = captureFrame(videoRef.current, 2000);
        await runPipeline(frame);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Capture failed.');
    }
  }, [camState, burstMode, runPipeline]);

  /* ----- Files: single + batch (Merge PDF pattern) ----- */

  const handleFiles = useCallback(async (fileList: FileList | File[]) => {
    const arr = Array.from(fileList);
    const pdfs = arr.filter((f) => isPdfFile(f));
    const images = arr.filter((f) => !isPdfFile(f) && f.type.startsWith('image/'));
    if (pdfs.length === 0 && images.length === 0) {
      setError('Please pick image files (JPG, PNG, HEIC) or PDF documents.');
      return;
    }
    for (const f of pdfs) {
      const msg = pdfSizeRejection(f.size, f.name);
      if (msg) {
        setError(msg);
        return;
      }
    }
    for (const f of images) {
      const msg = imageSizeRejection(f.size, f.name);
      if (msg) {
        setError(msg);
        return;
      }
    }
    setError(null);

    // Single image → editor (adjust corners before adding to the document).
    if (pdfs.length === 0 && images.length === 1) {
      try {
        setProcessing(true);
        setProgress(15);
        const img = await fileToImageData(images[0], 2400);
        setProgress(30);
        await runPipeline(img);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load file.');
      } finally {
        setProcessing(false);
        setTimeout(() => setProgress(0), 400);
      }
      return;
    }

    // PDFs and/or multiple images → auto-process every page and add them all.
    setProcessing(true);
    setProgress(5);
    try {
      const newPages: ScanPage[] = [];

      // 1) PDFs: render ALL pages → enhance each → add ALL.
      for (let pi = 0; pi < pdfs.length; pi++) {
        const rendered = await renderPdfAllPages(pdfs[pi], 2000, (cur, total) => {
          setProgress(5 + Math.round(((pi + cur / total) / pdfs.length) * 60));
        });
        for (let i = 0; i < rendered.length; i++) {
          setProgress(5 + Math.round(((pi + (i + 1) / rendered.length) / pdfs.length) * 60));
          const { imageData } = rendered[i];
          const w = imageData.width;
          const h = imageData.height;
          // PDF pages are already rectangular — full-frame corners, no detection.
          const corners: Corners = {
            tl: { x: 0, y: 0 },
            tr: { x: w - 1, y: 0 },
            br: { x: w - 1, y: h - 1 },
            bl: { x: 0, y: h - 1 },
          };
          // Yield to UI between pages so the progress bar paints.
          await new Promise((r) => setTimeout(r, 16));
          const result = reprocessPage(imageData, corners, enhanceOpts, 2000);
          newPages.push({
            id: makeId(),
            original: imageData,
            corners,
            processedJpeg: result.processedJpeg,
            processedImageData: null as unknown as ImageData,
            width: result.width,
            height: result.height,
            enhance: enhanceOpts,
            qualityScore: result.qualityScore,
            docType: result.docType,
            createdAt: Date.now(),
          });
        }
      }

      // 2) Remaining images: full pipeline per image (auto edge detect).
      const imgBase = 65;
      const imgSpan = 30;
      for (let i = 0; i < images.length; i++) {
        setProgress(imgBase + Math.round((i / images.length) * imgSpan));
        const img = await fileToImageData(images[i], 2400);
        const result = await processDocument(img, {
          enhance: enhanceOpts,
          maxOutputDim: 2000,
          refineCorners: true,
          pickBestEnhance: true,
        });
        newPages.push({
          id: makeId(),
          original: img,
          corners: result.corners,
          processedJpeg: result.processedJpeg,
          processedImageData: null as unknown as ImageData,
          width: result.width,
          height: result.height,
          enhance: enhanceOpts,
          qualityScore: result.qualityScore,
          docType: result.docType,
          createdAt: Date.now(),
        });
        // Yield to UI so the progress bar paints.
        await new Promise((r) => setTimeout(r, 16));
      }

      if (newPages.length > 0) {
        setPages((p) => [...p, ...newPages]);
        setPhase('document');
      }
      setProgress(100);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load files.');
    } finally {
      setProcessing(false);
      setTimeout(() => setProgress(0), 400);
    }
  }, [enhanceOpts, runPipeline]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void handleFiles(e.target.files).catch(() => {
        setError('Failed to add files — please try again.');
      });
    }
    e.target.value = '';
  }, [handleFiles]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void handleFiles(e.dataTransfer.files).catch(() => {
        setError('Failed to add files — please try again.');
      });
    }
  }, [handleFiles]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  // Paste from clipboard (images + PDFs) — same as Merge PDF.
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (it.kind === 'file') {
          const f = it.getAsFile();
          if (f && (f.type.startsWith('image/') || isPdfFile(f))) {
            files.push(f);
          }
        }
      }
      if (files.length > 0) {
        void handleFiles(files).catch(() => {
          setError('Failed to add files — please try again.');
        });
        e.preventDefault();
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleFiles]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pdfUrlRef.current && pdfUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(pdfUrlRef.current);
      }
    };
  }, []);

  /* ----- Re-process on enhance-option change ----- */

  const reprocess = useCallback(async () => {
    if (!currentOriginal || !currentCorners) return;
    setProcessing(true);
    setProgress(20);
    await new Promise((r) => setTimeout(r, 16));
    try {
      const result = reprocessPage(currentOriginal, currentCorners, enhanceOpts, 2000);
      setCurrentPreview(result.processedJpeg);
      setProgress(100);
    } finally {
      setProcessing(false);
      setTimeout(() => setProgress(0), 400);
    }
  }, [currentOriginal, currentCorners, enhanceOpts]);

  // Debounced re-process on slider/mode change.
  const firstRun = useRef(true);
  useEffect(() => {
    if (!currentOriginal || !currentCorners) return;
    if (firstRun.current) { firstRun.current = false; return; }
    const t = setTimeout(() => { void reprocess(); }, 250);
    return () => clearTimeout(t);
  }, [enhanceOpts, currentOriginal, currentCorners, reprocess]);

  /* ----- Corner manual adjustment ----- */

  const onCornersChange = useCallback((corners: Corners) => {
    setCurrentCorners(corners);
  }, []);

  /* ----- Multi-page document ----- */

  const addCurrentToDocument = useCallback(() => {
    if (!currentOriginal || !currentCorners || !currentPreview) return;
    const page: ScanPage = {
      id: makeId(),
      original: currentOriginal,
      corners: currentCorners,
      processedJpeg: currentPreview,
      processedImageData: /* populated lazily at PDF-build time */ null as unknown as ImageData,
      width: 0,
      height: 0,
      enhance: enhanceOpts,
      qualityScore: 0,
      docType,
      createdAt: Date.now(),
    };
    setPages((p) => [...p, page]);
    // Reset current capture and move to the document view.
    setCurrentOriginal(null);
    setCurrentCorners(null);
    setCurrentPreview('');
    setPhase('document');
  }, [currentOriginal, currentCorners, currentPreview, enhanceOpts, docType]);

  const discardCurrent = useCallback(() => {
    setCurrentOriginal(null);
    setCurrentCorners(null);
    setCurrentPreview('');
    setPhase(pages.length > 0 ? 'document' : 'landing');
  }, [pages.length]);

  const removePage = useCallback((id: string) => {
    setPages((p) => {
      const next = p.filter((pg) => pg.id !== id);
      if (next.length === 0) setPhase('landing');
      return next;
    });
  }, []);

  const movePage = useCallback((id: string, dir: -1 | 1) => {
    setPages((p) => {
      const idx = p.findIndex((pg) => pg.id === id);
      if (idx < 0) return p;
      const ni = idx + dir;
      if (ni < 0 || ni >= p.length) return p;
      const next = p.slice();
      const [item] = next.splice(idx, 1);
      if (!item) return p;
      next.splice(ni, 0, item);
      return next;
    });
  }, []);

  /** Rotate one page in the document 90° CW (corners rotate with the image). */
  const rotatePage = useCallback(async (id: string) => {
    const pg = pages.find((p) => p.id === id);
    if (!pg) return;
    setProcessing(true);
    setProgress(30);
    await new Promise((r) => setTimeout(r, 16));
    try {
      const rotated = rotateImageData(pg.original, 90);
      const corners = rotateCorners90(pg.corners);
      const r = reprocessPage(rotated, corners, pg.enhance, 2000);
      setPages((prev) => prev.map((p) =>
        p.id === id
          ? { ...p, original: rotated, corners, processedJpeg: r.processedJpeg, width: r.width, height: r.height }
          : p,
      ));
      setProgress(100);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Rotate failed.');
    } finally {
      setProcessing(false);
      setTimeout(() => setProgress(0), 400);
    }
  }, [pages]);

  /* ----- Download (Merge PDF result-card pattern) ----- */

  const buildPdf = useCallback(async () => {
    if (pages.length === 0) return;
    setBuildingPdf(true);
    setError(null);
    try {
      const inputs = await Promise.all(pages.map(async (pg) => {
        const r = reprocessPage(pg.original, pg.corners, pg.enhance, 2000);
        return {
          jpegBytes: imageDataToJpegBytes(r.processedImageData, 0.85),
          width: r.width,
          height: r.height,
        };
      }));
      const blob = buildMultiPagePdf(inputs, pageSize);
      pdfBlobRef.current = blob;
      if (pdfUrlRef.current) URL.revokeObjectURL(pdfUrlRef.current);
      pdfUrlRef.current = URL.createObjectURL(blob);
      setPdfSize(blob.size);
      setPhase('result');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not build the PDF.');
    } finally {
      setBuildingPdf(false);
    }
  }, [pages, pageSize]);

  const handleDownloadPdf = useCallback(() => {
    if (!pdfBlobRef.current) return;
    const url = pdfUrlRef.current ?? URL.createObjectURL(pdfBlobRef.current);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName || 'scanned-document'}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [fileName]);

  const downloadPageJpeg = useCallback((pg: ScanPage, index: number) => {
    const blob = dataUrlToBlob(pg.processedJpeg);
    downloadBlob(blob, `${fileName || 'scan'}-page-${index + 1}.jpg`);
  }, [fileName]);

  /* ----- Manual fix handlers (rotate current + apply-to-all) ----- */

  /** Rotate the current capture 90° CW or CCW, then re-run the pipeline. */
  const rotateCurrent = useCallback(async (dir: 'cw' | 'ccw') => {
    if (!currentOriginal) return;
    const rotated = rotateImageData(currentOriginal, dir === 'cw' ? 90 : 270);
    // Re-run the full pipeline on the rotated image (re-detects corners).
    await runPipeline(rotated);
  }, [currentOriginal, runPipeline]);

  /** Apply current enhancement settings to ALL pages in the document. */
  const applyEnhanceToAll = useCallback(async () => {
    if (pages.length === 0) return;
    setProcessing(true);
    setProgress(10);
    await new Promise((r) => setTimeout(r, 16));
    try {
      const updated = await Promise.all(pages.map(async (pg) => {
        const r = reprocessPage(pg.original, pg.corners, enhanceOpts, 2000);
        return { ...pg, processedJpeg: r.processedJpeg, enhance: { ...enhanceOpts } };
      }));
      setPages(updated);
      setProgress(100);
    } finally {
      setProcessing(false);
      setTimeout(() => setProgress(0), 400);
    }
  }, [pages, enhanceOpts]);

  /* ----- Reset (Start over / Back) ----- */

  const handleReset = useCallback(() => {
    stopCam();
    closeSettingsNow();
    if (pdfUrlRef.current && pdfUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(pdfUrlRef.current);
    }
    pdfUrlRef.current = null;
    pdfBlobRef.current = null;
    setPages([]);
    setCurrentOriginal(null);
    setCurrentCorners(null);
    setCurrentPreview('');
    setPdfSize(0);
    setError(null);
    setProgress(0);
    setBuildingPdf(false);
    setInputMode('upload');
    setPhase('landing');
  }, [stopCam, closeSettingsNow]);

  const openPicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  /* ------------------------------------------------------------------ *
   * Render — Merge PDF structure
   * ------------------------------------------------------------------ */

  const inWorkspace = phase === 'editor' || phase === 'document';

  return (
    <div className={inWorkspace ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 1: HERO (same PdfToolHero as Merge PDF)
          ═══════════════════════════════════════════════════════════════════ */}
      {phase === 'landing' && (
        <PdfToolHero
          icon={<ScanLine className="h-5 w-5 sm:h-6 sm:w-6" />}
          title="Document Scanner"
          tagline="Scan documents into clean, straight, enhanced PDFs. Auto edge detection, Magic Color enhancement, multi-page PDF. 100% browser-based — your files never leave your device."
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 3: TOOL
          ═══════════════════════════════════════════════════════════════════ */}
      <section id="tool" className="bg-background scroll-mt-14 flex-1 flex flex-col">
        <div className={inWorkspace ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
          <div className={inWorkspace ? 'w-full flex-1 flex flex-col' : 'max-w-2xl mx-auto w-full'}>

            {/* Hidden file input — always mounted so the workspace's "Add more"
                buttons can trigger it even when the dropzone isn't shown. */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf,.pdf"
              multiple
              onChange={handleFileInput}
              className="hidden"
            />

            {/* ── UPLOAD AREA (pre-upload only — workspace handles "add more") ── */}
            {phase === 'landing' && (
              <>
                {inputMode === 'upload' ? (
                  <PdfUploadDropzone
                    fileInputRef={fileInputRef}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onFileInput={handleFileInput}
                    dragOver={dragOver}
                    isProcessing={processing}
                    error={error}
                    ariaLabel="Upload a document photo or PDF: click, drag and drop, or paste from clipboard"
                    accept="image/*,application/pdf,.pdf"
                    multiple
                    buttonLabel="Select files"
                    subtitle="Your files never leave your device. Photos (JPG, PNG, HEIC) and PDFs are supported — every page of a PDF is enhanced automatically."
                    formatBadges={['JPG', 'PNG', 'HEIC', 'PDF']}
                  />
                ) : (
                  <CameraPanel
                    videoRef={videoRef}
                    camState={camState}
                    error={error}
                    burstMode={burstMode}
                    onBurstChange={setBurstMode}
                    onStart={startCam}
                    onStop={stopCam}
                    onCapture={onCapture}
                    processing={processing}
                    canStart={caps.hasGetUserMedia}
                  />
                )}

                {/* Upload / Camera toggle — Upload is the default (first). */}
                <div className="mt-4 flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      if (inputMode === 'camera') stopCam();
                      setInputMode((m) => (m === 'upload' ? 'camera' : 'upload'));
                    }}
                    className="group inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                  >
                    {inputMode === 'upload' ? (
                      <>
                        <Camera className="h-4 w-4 transition-transform group-hover:scale-110" />
                        Use your camera instead
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 transition-transform group-hover:-translate-y-0.5" />
                        Switch to file upload
                      </>
                    )}
                  </button>
                </div>

                {processing && (
                  <div className="mt-4 space-y-1">
                    <Progress value={progress} />
                    <p className="text-xs text-muted-foreground text-center">Processing in your browser…</p>
                  </div>
                )}
              </>
            )}

            {/* ═══════════════════════════════════════════════════════════════
                WORKSPACE (editor phase): corner adjust + enhancement
                ═══════════════════════════════════════════════════════════════ */}
            {phase === 'editor' && currentOriginal && currentCorners && (
              /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL (Merge PDF style) ── */
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/document-scanner/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 scanner-workspace scanner-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{WORKSPACE_CSS}</style>
                  <PdfToolWorkspace
                    title="Adjust & Enhance"
                    icon={<ScanLine className="h-5 w-5" />}
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    infoText="Drag the four corner handles to fit the page edges — the preview re-processes as you adjust."
                    actionLabel="Add to Document"
                    onAction={addCurrentToDocument}
                    isProcessing={processing}
                    progress={processing ? progress : null}
                    headerBadge={
                      <button
                        type="button"
                        onClick={discardCurrent}
                        className="scanner-drawer-back group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        {error && (
                          <div className="mb-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                            {error}
                          </div>
                        )}
                        <div className="flex-1 flex flex-col items-center justify-center">
                          <div className="w-full max-w-3xl">
                            <CornerEditor
                              original={currentOriginal}
                              corners={currentCorners}
                              preview={currentPreview}
                              onCornersChange={onCornersChange}
                              onReprocess={reprocess}
                              onRotate={rotateCurrent}
                              onDiscard={discardCurrent}
                              disabled={processing}
                            />
                          </div>
                        </div>
                      </div>
                    }
                    rightPane={
                      <EnhanceOptions
                        value={enhanceOpts}
                        onChange={setEnhanceOpts}
                        docType={docType}
                        pageCount={pages.length}
                        onApplyAll={applyEnhanceToAll}
                        processing={processing}
                      />
                    }
                  />
                </div>
              </div>
            )}

            {/* ═══════════════════════════════════════════════════════════════
                WORKSPACE (document phase): numbered page cards + download
                ═══════════════════════════════════════════════════════════════ */}
            {phase === 'document' && pages.length > 0 && (
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/document-scanner/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 scanner-workspace scanner-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{WORKSPACE_CSS}</style>
                  <PdfToolWorkspace
                    title="Document Scanner"
                    icon={<ScanLine className="h-5 w-5" />}
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    infoText="Pages download in the order shown — each card is numbered. Rotate, move, or remove pages from the cards."
                    actionLabel={`Download ${pages.length} page${pages.length === 1 ? '' : 's'} PDF`}
                    onAction={buildPdf}
                    isProcessing={buildingPdf}
                    progress={buildingPdf ? 60 : null}
                    headerBadge={
                      <button
                        type="button"
                        onClick={handleReset}
                        className="scanner-drawer-back group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Start over
                      </button>
                    }
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        {error && (
                          <div className="mb-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                            {error}
                          </div>
                        )}
                        {processing && (
                          <div className="mb-3">
                            <Progress value={progress} />
                          </div>
                        )}
                        {pages.length === 1 ? (
                          /* ── SINGLE PAGE: centered card + rotate + add more (Merge PDF pattern) ── */
                          <div className="flex-1 flex flex-col items-center justify-center gap-3 py-2 min-h-full">
                            <div className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-[0_8px_30px_rgba(34,36,212,0.12)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)] overflow-hidden w-full max-w-[220px] border border-indigo-100 dark:border-slate-700">
                              <div className="relative bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-3" style={{ minHeight: '160px', maxHeight: '240px', overflow: 'hidden' }}>
                                <img
                                  src={pages[0].processedJpeg}
                                  alt={`Scanned page 1 — ${DOC_TYPE_LABEL[pages[0].docType]}`}
                                  className="bg-white shadow-sm"
                                  style={{ maxWidth: '100%', maxHeight: '200px', objectFit: 'contain' }}
                                />
                                <span className="absolute top-2 left-2 inline-flex items-center justify-center h-6 min-w-6 px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold tabular-nums">
                                  1
                                </span>
                                <button
                                  type="button"
                                  onClick={() => removePage(pages[0].id)}
                                  className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-none bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
                                  aria-label="Remove page 1"
                                >
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                </button>
                              </div>
                              <div className="px-4 py-2.5 text-center">
                                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{DOC_TYPE_LABEL[pages[0].docType]}</p>
                                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{MODE_LABEL[pages[0].enhance.mode]}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => void rotatePage(pages[0].id)}
                                className="inline-flex items-center gap-1.5 rounded-none border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 hover:border-white/50 transition-colors backdrop-blur-sm"
                                aria-label="Rotate page 90 degrees clockwise"
                              >
                                <RotateCw className="h-3.5 w-3.5" /> Rotate
                              </button>
                              <button
                                type="button"
                                onClick={openPicker}
                                className="inline-flex items-center gap-1.5 rounded-none border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 hover:border-white/50 transition-colors backdrop-blur-sm"
                              >
                                <UploadCloud className="h-3.5 w-3.5" /> Add more pages
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col min-h-0">
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                              {pages.map((pg, idx) => (
                                <div key={pg.id} className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-md overflow-hidden border border-indigo-100 dark:border-slate-700 flex flex-col">
                                  <div className="relative bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                    <img
                                      src={pg.processedJpeg}
                                      alt={`Scanned page ${idx + 1}`}
                                      className="bg-white shadow-sm"
                                      style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                                    />
                                    <span className="absolute top-1 left-1 inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
                                      {idx + 1}
                                    </span>
                                    <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover/card:opacity-100 transition-opacity">
                                      <button
                                        type="button"
                                        onClick={() => movePage(pg.id, -1)}
                                        disabled={idx === 0}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 hover:bg-white hover:text-primary disabled:opacity-30"
                                        aria-label={`Move page ${idx + 1} earlier`}
                                      >
                                        <RotateCw className="h-3 w-3 -rotate-90" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => movePage(pg.id, 1)}
                                        disabled={idx === pages.length - 1}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 hover:bg-white hover:text-primary disabled:opacity-30"
                                        aria-label={`Move page ${idx + 1} later`}
                                      >
                                        <RotateCw className="h-3 w-3 rotate-90" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => void rotatePage(pg.id)}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 hover:bg-white hover:text-primary"
                                        aria-label={`Rotate page ${idx + 1} 90 degrees clockwise`}
                                      >
                                        <RotateCw className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => removePage(pg.id)}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 hover:bg-white hover:text-red-500"
                                        aria-label={`Remove page ${idx + 1}`}
                                      >
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                      </button>
                                    </div>
                                  </div>
                                  <div className="px-2 py-1">
                                    <p className="text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate">{DOC_TYPE_LABEL[pg.docType]}</p>
                                    <p className="text-[10px] text-slate-400 dark:text-slate-500">{MODE_LABEL[pg.enhance.mode]}</p>
                                  </div>
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={openPicker}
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
                      <DocumentOptions
                        pages={pages}
                        fileName={fileName}
                        onFileNameChange={setFileName}
                        pageSize={pageSize}
                        onPageSizeChange={setPageSize}
                        onDownloadJpeg={downloadPageJpeg}
                      />
                    }
                  />
                </div>
              </div>
            )}

            {/* ── RESULT CARD (Merge PDF pattern) ── */}
            {phase === 'result' && (
              <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                <CardContent className="p-3 sm:p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary/50 text-white">
                      <Check className="h-4 w-4" />
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-foreground">Your scanned PDF is ready!</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-4">
                    <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                      <div className="text-[10px] text-muted-foreground mb-0.5">Pages Scanned</div>
                      <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{pages.length}</div>
                    </div>
                    <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                      <div className="text-[10px] text-muted-foreground mb-0.5">PDF Size</div>
                      <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(pdfSize)}</div>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 sm:items-center">
                    <Button
                      type="button"
                      onClick={handleDownloadPdf}
                      className="rounded-full px-6 py-2.5 h-auto bg-primary text-white hover:bg-primary/90"
                    >
                      <Download className="h-4 w-4" /> Download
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
            )}

            {phase === 'result' && error && (
              <div className="mt-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                {error}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── Mobile-only settings drawer controls (workspace phases ONLY — desktop lg+ uses inline sidebar, untouched) ── */}
      {inWorkspace && (
        <>
          <div
            ref={backdropRef}
            className="scanner-drawer-backdrop lg:hidden fixed inset-0 top-[57px] z-[180] bg-black/45"
            style={{ display: settingsOpen ? 'block' : 'none' }}
            onClick={closeSettingsNow}
            aria-hidden="true"
          />
          <button
            ref={closeBtnRef}
            type="button"
            onClick={closeSettingsNow}
            className="lg:hidden fixed top-[68px] right-3 z-[200] inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 dark:bg-slate-800/95 text-slate-700 dark:text-slate-200 shadow-lg border border-slate-200 dark:border-slate-700"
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
            className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-xl active:scale-95 transition-transform"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
            Settings
          </button>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Sub-components
 * ------------------------------------------------------------------ */

/** Landing camera panel — styled to match the shared dropzone box. */
function CameraPanel({
  videoRef,
  camState,
  error,
  burstMode,
  onBurstChange,
  onStart,
  onStop,
  onCapture,
  processing,
  canStart,
}: {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  camState: 'idle' | 'starting' | 'live' | 'error';
  error: string | null;
  burstMode: boolean;
  onBurstChange: (v: boolean) => void;
  onStart: () => void;
  onStop: () => void;
  onCapture: () => void;
  processing: boolean;
  canStart: boolean;
}) {
  return (
    <div className="rounded-2xl border-2 border-border bg-white dark:bg-background shadow-sm hover:shadow-lg transition-all p-4 sm:p-6">
      <div className="relative aspect-video bg-black rounded-xl overflow-hidden flex items-center justify-center">
        <video
          ref={videoRef}
          className="max-w-full max-h-full object-contain"
          playsInline
          muted
        />
        {camState === 'idle' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white/80 gap-3">
            <Camera className="h-10 w-10" />
            <p className="text-sm">Camera is off</p>
          </div>
        )}
        {camState === 'starting' && (
          <div className="absolute inset-0 flex items-center justify-center text-white">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        )}
        {camState === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white/80 gap-2 p-4 text-center">
            <X className="h-8 w-8 text-red-400" />
            <p className="text-sm">{error ?? 'Camera failed to start.'}</p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
        {camState !== 'live' && (
          <Button onClick={onStart} disabled={camState === 'starting' || !canStart}>
            <Camera className="h-4 w-4 mr-2" /> Start Camera
          </Button>
        )}
        {camState === 'live' && (
          <>
            <Button onClick={onCapture} disabled={processing}>
              {processing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Camera className="h-4 w-4 mr-2" />}
              {processing ? 'Processing…' : 'Capture'}
            </Button>
            <Button variant="outline" onClick={onStop}>
              <X className="h-4 w-4 mr-2" /> Stop
            </Button>
          </>
        )}
        <div className="flex items-center gap-2">
          <Label htmlFor="burst" className="text-sm text-muted-foreground">Burst (low-light)</Label>
          <Switch id="burst" checked={burstMode} onCheckedChange={onBurstChange} />
        </div>
      </div>
      {!canStart && camState === 'idle' && (
        <p className="text-xs text-muted-foreground text-center mt-3">
          Camera not available in this browser — use file upload instead.
        </p>
      )}
    </div>
  );
}

/** Editor left pane: draggable corner editor + result preview (workspace style). */
function CornerEditor({
  original,
  corners,
  preview,
  onCornersChange,
  onReprocess,
  onRotate,
  onDiscard,
  disabled,
}: {
  original: ImageData;
  corners: Corners;
  preview: string;
  onCornersChange: (c: Corners) => void;
  onReprocess: () => void;
  onRotate: (dir: 'cw' | 'ccw') => void;
  onDiscard: () => void;
  disabled?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [displayScale, setDisplayScale] = useState(1);
  const [canvasDims, setCanvasDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const dragging = useRef<keyof Corners | null>(null);

  // Draw the original image to a canvas for display, fit to container width.
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const maxW = container.clientWidth;
    const scale = Math.min(1, maxW / original.width);
    const w = Math.round(original.width * scale);
    const h = Math.round(original.height * scale);
    canvas.width = w;
    canvas.height = h;
    setDisplayScale(scale);
    setCanvasDims({ w, h });
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // Put original ImageData to an offscreen canvas, then drawImage scaled.
    const off = document.createElement('canvas');
    off.width = original.width;
    off.height = original.height;
    const offCtx = off.getContext('2d');
    if (!offCtx) return;
    offCtx.putImageData(original, 0, 0);
    ctx.drawImage(off, 0, 0, w, h);
  }, [original]);

  const cornerScreenPos = (p: Point) => ({
    left: p.x * displayScale,
    top: p.y * displayScale,
  });

  const onPointerDown = (key: keyof Corners) => (e: React.PointerEvent) => {
    e.preventDefault();
    dragging.current = key;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / displayScale;
    const y = (e.clientY - rect.top) / displayScale;
    const key = dragging.current;
    onCornersChange({
      ...corners,
      [key]: {
        x: Math.max(0, Math.min(original.width - 1, x)),
        y: Math.max(0, Math.min(original.height - 1, y)),
      },
    });
  };

  const onPointerUp = () => {
    if (dragging.current) {
      dragging.current = null;
      onReprocess();
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
          <GripVertical className="h-3 w-3" /> Drag corners to adjust edges
        </p>
        <div ref={containerRef} className="relative inline-block w-full">
          <canvas
            ref={canvasRef}
            className="w-full rounded-lg border bg-muted touch-none"
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
          />
          {/* Polygon overlay */}
          {canvasDims.w > 0 && (
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox={`0 0 ${canvasDims.w} ${canvasDims.h}`} preserveAspectRatio="none">
              <polygon
                points={[
                  corners.tl,
                  corners.tr,
                  corners.br,
                  corners.bl,
                ].map((p) => `${p.x * displayScale},${p.y * displayScale}`).join(' ')}
                fill="hsl(var(--primary) / 0.15)"
                stroke="hsl(var(--primary))"
                strokeWidth="2"
              />
            </svg>
          )}
          {/* Draggable handles */}
          {(['tl', 'tr', 'br', 'bl'] as const).map((key) => {
            const p = corners[key];
            const pos = cornerScreenPos(p);
            return (
              <div
                key={key}
                className="absolute w-5 h-5 rounded-full bg-primary border-2 border-white dark:border-background shadow-md cursor-grab active:cursor-grabbing -ml-2.5 -mt-2.5 touch-none"
                style={{ left: pos.left, top: pos.top }}
                onPointerDown={onPointerDown(key)}
              />
            );
          })}
        </div>
        {/* Rotate / discard — glassy buttons on the gradient pane (Merge PDF style) */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onRotate('ccw')}
            className="inline-flex items-center gap-1.5 rounded-none border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 hover:border-white/50 transition-colors backdrop-blur-sm disabled:opacity-40"
            title="Rotate 90° counter-clockwise"
            aria-label="Rotate 90 degrees counter-clockwise"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Rotate CCW
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onRotate('cw')}
            className="inline-flex items-center gap-1.5 rounded-none border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 hover:border-white/50 transition-colors backdrop-blur-sm disabled:opacity-40"
            title="Rotate 90° clockwise"
            aria-label="Rotate 90 degrees clockwise"
          >
            <RotateCw className="h-3.5 w-3.5" /> Rotate CW
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={onDiscard}
            className="inline-flex items-center gap-1.5 rounded-none border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 hover:border-white/50 transition-colors backdrop-blur-sm disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" /> Discard
          </button>
        </div>
      </div>
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
          <ZoomIn className="h-3 w-3" /> Result
        </p>
        <img
          src={preview}
          alt="Processed page preview"
          className="w-full rounded-lg border bg-white object-contain"
          style={{ maxHeight: '400px' }}
        />
        <Button variant="outline" size="sm" className="mt-2 w-full" onClick={onReprocess} disabled={disabled}>
          <RefreshCw className="h-3.5 w-3.5 mr-2" /> Re-process
        </Button>
      </div>
    </div>
  );
}

/** Editor right pane: enhancement mode + fine-tuning (ilovepdf option rows). */
function EnhanceOptions({
  value,
  onChange,
  docType,
  pageCount,
  onApplyAll,
  processing,
}: {
  value: EnhanceOptions;
  onChange: (v: EnhanceOptions) => void;
  docType: DocType;
  pageCount: number;
  onApplyAll: () => void;
  processing: boolean;
}) {
  const set = <K extends keyof EnhanceOptions>(k: K, v: EnhanceOptions[K]) =>
    onChange({ ...value, [k]: v });

  return (
    <div className="w-full">
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
        Enhancement mode
      </p>
      <PdfOptionList>
        {MODE_OPTIONS.map((m) => (
          <PdfOptionItem
            key={m.value}
            title={m.label}
            subtitle={m.sub}
            selected={value.mode === m.value}
            onClick={() => set('mode', m.value)}
          />
        ))}
      </PdfOptionList>

      {/* Fine-tuning sliders */}
      <p className="mt-4 text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1">
        <Wand2 className="h-3 w-3" /> Fine-tuning
      </p>
      <div className="border-t border-border/70">
        <div className="py-3 border-b border-border/70">
          <div className="flex items-center justify-between mb-2">
            <Label className="text-xs font-semibold text-foreground flex items-center gap-1">
              <Sun className="h-3 w-3" /> Brightness
            </Label>
            <span className="text-xs text-muted-foreground tabular-nums">{value.brightness}</span>
          </div>
          <Slider value={[value.brightness]} min={-100} max={100} step={1} onValueChange={(v) => set('brightness', v[0])} />
        </div>
        <div className="py-3 border-b border-border/70">
          <div className="flex items-center justify-between mb-2">
            <Label className="text-xs font-semibold text-foreground flex items-center gap-1">
              <Contrast className="h-3 w-3" /> Contrast
            </Label>
            <span className="text-xs text-muted-foreground tabular-nums">{value.contrast}</span>
          </div>
          <Slider value={[value.contrast]} min={-100} max={100} step={1} onValueChange={(v) => set('contrast', v[0])} />
        </div>
        <div className="py-3 border-b border-border/70">
          <div className="flex items-center justify-between mb-2">
            <Label className="text-xs font-semibold text-foreground">Sharpen</Label>
            <span className="text-xs text-muted-foreground tabular-nums">{value.sharpen}</span>
          </div>
          <Slider value={[value.sharpen]} min={0} max={100} step={1} onValueChange={(v) => set('sharpen', v[0])} />
        </div>
        <div className="py-3 flex items-center justify-between border-b border-border/70">
          <Label htmlFor="shadow" className="text-xs font-semibold text-foreground">Remove shadows</Label>
          <Switch id="shadow" checked={value.removeShadow} onCheckedChange={(v) => set('removeShadow', v)} />
        </div>
        <div className="py-3 flex items-center justify-between">
          <Label htmlFor="autocrop" className="text-xs font-semibold text-foreground flex items-center gap-1">
            <Crop className="h-3 w-3" /> Auto-crop to content
          </Label>
          <Switch id="autocrop" checked={value.autoCrop ?? false} onCheckedChange={(v) => set('autoCrop', v)} />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">Detected type</span>
        <span className="font-semibold text-foreground">{DOC_TYPE_LABEL[docType]}</span>
      </div>

      {pageCount > 0 && (
        <Button
          type="button"
          variant="outline"
          className="w-full mt-4"
          onClick={onApplyAll}
          disabled={processing}
        >
          {processing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Layers className="h-4 w-4 mr-2" />}
          Apply to all {pageCount} page{pageCount === 1 ? '' : 's'}
        </Button>
      )}
    </div>
  );
}

/** Document right pane: page size + file name + per-page JPEG (option rows). */
function DocumentOptions({
  pages,
  fileName,
  onFileNameChange,
  pageSize,
  onPageSizeChange,
  onDownloadJpeg,
}: {
  pages: ScanPage[];
  fileName: string;
  onFileNameChange: (v: string) => void;
  pageSize: PdfPageSize;
  onPageSizeChange: (v: PdfPageSize) => void;
  onDownloadJpeg: (pg: ScanPage, index: number) => void;
}) {
  return (
    <div className="w-full">
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
        PDF page size
      </p>
      <PdfOptionList>
        {PAGE_SIZE_OPTIONS.map((s) => (
          <PdfOptionItem
            key={s.value}
            title={s.label}
            subtitle={s.sub}
            selected={pageSize === s.value}
            onClick={() => onPageSizeChange(s.value)}
          />
        ))}
      </PdfOptionList>

      <div className="mt-4 border-t border-border/70 pt-4">
        <Label htmlFor="fname" className="text-xs font-semibold text-foreground">File name</Label>
        <Input
          id="fname"
          value={fileName}
          onChange={(e) => onFileNameChange(e.target.value.replace(/[^a-zA-Z0-9-_]/g, '-'))}
          className="mt-1.5"
        />
        <p className="text-[10px] text-muted-foreground mt-1">Saved as {fileName || 'scanned-document'}.pdf</p>
      </div>

      {pages.length > 0 && (
        <div className="mt-4 border-t border-border/70 pt-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1">
            <ImageIcon className="h-3 w-3" /> Single pages
          </p>
          <div className="space-y-1">
            {pages.map((pg, i) => (
              <Button
                key={pg.id}
                variant="outline"
                size="sm"
                className="w-full justify-between"
                onClick={() => onDownloadJpeg(pg, i)}
              >
                <span className="flex items-center gap-2">
                  <ImageIcon className="h-3.5 w-3.5" /> Page {i + 1} JPEG
                </span>
                <Download className="h-3.5 w-3.5" />
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
