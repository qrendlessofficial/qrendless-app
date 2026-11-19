'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  ImagePlus,
  Upload,
  Images,
  Trash2,
  Undo2,
  Download,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Shield,
  Layers,
  MousePointerClick,
  Settings2,
  FileDown,
  FileText,
  Globe,
  Move,
  CheckCircle2,
  RotateCw,
  ArrowLeft,
  ArrowRight,
  Check,
  X,
  Type,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: ImagePlus, title: 'Click to Place', desc: 'Upload your logo, photo, or stamp, then click anywhere on the page preview. What you see in the preview is exactly what lands in the PDF.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Layers, title: 'Any Image Format', desc: 'PNG, JPG, WebP, GIF, BMP, and SVG all work. Transparent PNG logos keep their transparency in the final PDF.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF and images never leave your device. pdf.js renders the preview and pdf-lib writes the images, all inside your browser. No uploads, no tracking.', color: 'from-primary to-primary' },
  { icon: MousePointerClick, title: 'One Page or Every Page', desc: 'Place an image on the page you are viewing, or stamp it on every page at the same spot — perfect for letterheads, seals, and repeated logos.', color: 'from-teal-600 to-teal-500' },
];

const HOW_IT_WORKS = [
  { icon: Upload, title: '1. Upload PDF + Images', desc: 'Pick your PDF, then add one or more images — logos, photos, signatures, stamps. Everything stays on your device.' },
  { icon: MousePointerClick, title: '2. Click to Place Them', desc: 'Choose an image, set the size, opacity, and rotation, then click on the page. Flip pages to place images anywhere else.' },
  { icon: FileDown, title: '3. Apply and Download', desc: 'Click "Add Images & Download". pdf-lib embeds every picture into the pages for good. Then download the finished PDF.' },
];

const USE_CASES = [
  { icon: FileText, name: 'Letterheads & Logos', desc: 'Stamp your company logo in the corner of one page or every page — contracts, quotes, and reports stay on brand.' },
  { icon: CheckCircle2, name: 'Stamps & Seals', desc: 'Place an APPROVED stamp, a round seal, or a received-date mark exactly where it belongs on the page.' },
  { icon: Type, name: 'Signatures & Initials', desc: 'Add a scanned signature image or initials to the signing spot — no printer, no scanner round-trip.' },
  { icon: Move, name: 'Photos & Evidence', desc: 'Attach site photos, product shots, or evidence images to reports at the exact spot that references them.' },
  { icon: Globe, name: 'Forms & Certificates', desc: 'Drop badges, portraits, and award graphics onto certificates and forms, sized and rotated just right.' },
  { icon: Layers, name: 'Watermark Images', desc: 'Place a faint logo or artwork over a page at low opacity when a text watermark is not enough.' },
];

const FAQ_ITEMS = [
  { q: 'Is the add image to PDF tool free and private?', a: 'Yes, it is 100% free with no signup and no watermark. Your PDF and images never leave your device — pdf.js and pdf-lib do all the work inside your browser. No upload, no server, no copies.' },
  { q: 'Which image formats can I add?', a: 'PNG, JPG, WebP, GIF, BMP, and SVG. Every image is converted to PNG inside your browser first, so transparent PNG logos keep their transparency. SVG files are drawn at their natural size so they stay crisp.' },
  { q: 'How do I place an image on the page?', a: 'Pick the image in the side panel, set the size, opacity, and rotation, then click on the page preview. The click point becomes the top-left corner of the image. Add as many placements as you like, on as many pages as you like.' },
  { q: 'Can I put the same image on every page?', a: 'Yes. Switch "Place on" to "Every page" before you click. The image is stamped on all pages at the same relative position — ideal for letterheads, seals, and repeated logos. Switch back to "This page only" for one-off placements.' },
  { q: 'How is this different from the watermark tool?', a: 'The watermark tool stamps one text or logo across every page in preset positions. This tool places images anywhere you click, on any page, with per-placement size, opacity, and rotation. Use the watermark tool for uniform DRAFT stamps; use this tool for logos, photos, signatures, and mixed placements.' },
  { q: 'Can I undo a placement before saving?', a: 'Yes. Nothing is written into the PDF until you click "Add Images & Download". "Undo" removes the last placement on the current page, "Clear page" removes all of them, and the X next to each entry in the list removes that one.' },
  { q: 'Can I add images to a password-protected PDF?', a: 'No. The tool cannot open password-protected PDFs. Remove the password in your PDF reader first, save an unprotected copy, and then add your images here.' },
];

// ─── Types & constants ───────────────────────────────────────────────────────

const MAX_IMAGES = 20;
const MAX_PLACEMENTS = 300;
const MAX_IMG_DIM = 2400;

interface PdfImage {
  id: number;
  name: string;
  thumb: string;      // small dataURL for the chip + preview overlay
  pngBytes: Uint8Array;
  w: number;          // natural pixel width (after normalization)
  h: number;          // natural pixel height
}

interface Placement {
  id: number;
  imageId: number;
  page: number;       // 1-based
  xFrac: number;      // top-left corner, fraction of page width from left
  yFrac: number;      // top-left corner, fraction of page height from top
  widthFrac: number;  // image width as fraction of page width
  opacity: number;    // 0..1
  rotation: number;   // degrees, clockwise
  // PDFCraft parity (content_update on an AddedImage): flips mirror the
  // picture inside its box; crop trims each side by a fraction (0..0.95,
  // left+right ≤ 0.95, bottom+top ≤ 0.95) as a clipping rect around the
  // unchanged pixels.
  flipH: boolean;
  flipV: boolean;
  crop: { left: number; bottom: number; right: number; top: number };
}

// Crop helper type (PDFCraft crop order: left, bottom, right, top fractions).
type CropFrac = Placement['crop'];

// Build the flipped variant of a normalized PNG (PDFCraft flip_h / flip_v):
// the pixels are mirrored inside the same box, so rotation and opacity are
// unaffected. 100% client-side via canvas; returns the original bytes when
// no flip is requested or decoding fails.
async function buildFlippedPng(img: PdfImage, flipH: boolean, flipV: boolean): Promise<Uint8Array> {
  if (!flipH && !flipV) return img.pngBytes;
  const blob = new Blob([img.pngBytes as unknown as BlobPart], { type: 'image/png' });
  let source: ImageBitmap | HTMLImageElement;
  try {
    source = await createImageBitmap(blob);
  } catch {
    const url = URL.createObjectURL(blob);
    try {
      source = await new Promise<HTMLImageElement>((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => reject(new Error('decode'));
        im.src = url;
      });
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
  }
  const w = img.w;
  const h = img.h;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return img.pngBytes;
  ctx.save();
  ctx.translate(flipH ? w : 0, flipV ? h : 0);
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
  ctx.drawImage(source as CanvasImageSource, 0, 0, w, h);
  ctx.restore();
  if ('close' in source && typeof source.close === 'function') source.close();
  const dataUrl = canvas.toDataURL('image/png');
  const bin = atob(dataUrl.split(',')[1] ?? '');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

// The clipping rectangle a crop produces inside the drawn box, with the crop
// sides mirrored for flips (the pixels are already mirrored, so the visible
// region keeps the user's side).
function effectiveCrop(crop: CropFrac, flipH: boolean, flipV: boolean): CropFrac {
  return {
    left: flipH ? crop.right : crop.left,
    right: flipH ? crop.left : crop.right,
    bottom: flipV ? crop.top : crop.bottom,
    top: flipV ? crop.bottom : crop.top,
  };
}

type ApplyMode = 'specific' | 'all';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function clampv(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

// ─── Image normalization (browser canvas → PNG bytes) ───────────────────────

async function fileToNormalizedPng(file: File): Promise<{ thumb: string; pngBytes: Uint8Array; w: number; h: number }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error('read'));
    fr.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const im = new window.Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('decode'));
    im.src = dataUrl;
  });
  let w = img.naturalWidth || img.width || 600;
  let h = img.naturalHeight || img.height || 400;
  // SVG can decode with 0 size in some browsers — give it a sane canvas.
  if (!w || !h) {
    w = 800;
    h = 600;
  }
  const scale = Math.min(1, MAX_IMG_DIM / Math.max(w, h));
  const cw = Math.max(1, Math.round(w * scale));
  const ch = Math.max(1, Math.round(h * scale));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.drawImage(img, 0, 0, cw, ch);
  const pngDataUrl = canvas.toDataURL('image/png');
  const base64 = pngDataUrl.split(',')[1] ?? '';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  // Small thumb for the chip / overlay preview (keeps DOM light).
  const tScale = Math.min(1, 96 / Math.max(cw, ch));
  const tw = Math.max(1, Math.round(cw * tScale));
  const th = Math.max(1, Math.round(ch * tScale));
  const tCanvas = document.createElement('canvas');
  tCanvas.width = tw;
  tCanvas.height = th;
  const tCtx = tCanvas.getContext('2d');
  let thumb = pngDataUrl;
  if (tCtx) {
    tCtx.drawImage(canvas, 0, 0, tw, th);
    thumb = tCanvas.toDataURL('image/png');
  }
  return { thumb, pngBytes: bytes, w: cw, h: ch };
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function PdfAddImageClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [numPages, setNumPages] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [canvasError, setCanvasError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fitTick, setFitTick] = useState(0);
  const [renderTick, setRenderTick] = useState(0);
  const [hasResult, setHasResult] = useState(false);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultName, setResultName] = useState('');
  const [resultSize, setResultSize] = useState(0);

  const [images, setImages] = useState<PdfImage[]>([]);
  const [activeImageId, setActiveImageId] = useState<number | null>(null);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [sizePct, setSizePct] = useState(30);
  const [opacityPct, setOpacityPct] = useState(100);
  const [rotationDeg, setRotationDeg] = useState(0);
  // ─── PDFCraft parity additions (content_update flips + crop) ───
  const [flipHorizontal, setFlipHorizontal] = useState(false);
  const [flipVertical, setFlipVertical] = useState(false);
  // Crop side trims in percent (0..95; left+right and bottom+top ≤ 95).
  const [cropLeftPct, setCropLeftPct] = useState(0);
  const [cropBottomPct, setCropBottomPct] = useState(0);
  const [cropRightPct, setCropRightPct] = useState(0);
  const [cropTopPct, setCropTopPct] = useState(0);
  const [applyMode, setApplyMode] = useState<ApplyMode>('specific');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
  const pageVpRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });
  const renderScaleRef = useRef<number>(0);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);
  const idRef = useRef(0);
  const clickLayerRef = useRef<HTMLDivElement | null>(null);

  const originalFile = files[0] ?? null;
  const activeImage = images.find((im) => im.id === activeImageId) ?? images[0] ?? null;
  const pagePlacements = useMemo(() => placements.filter((p) => p.page === pageNum), [placements, pageNum]);
  const pagesWithPlacements = useMemo(() => new Set(placements.map((p) => p.page)).size, [placements]);

  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    setSettingsOpen(false);
  };

  useEffect(() => {
    if (files.length === 0 || hasResult) closeSettingsNow();
  }, [files.length, hasResult]);

  const nextId = () => {
    idRef.current += 1;
    return idRef.current;
  };

  // ─── PDF upload ─────────────────────────────────────────────────────────────
  const resetResult = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setHasResult(false);
    setResultBytes(null);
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
    setCanvasError(null);
    resetResult();
    setIsProcessing(false);
    setFiles([pdfs[0]]);
    setPlacements([]);
    setPageNum(1);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buf = await pdfs[0].arrayBuffer();
        const doc = await PDFDocument.load(new Uint8Array(buf), { ignoreEncryption: true });
        if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
        setNumPages(doc.getPageCount());
      } catch {
        setNumPages(0);
      }
    })();
  }, [resetResult]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    // Drop can carry images, too — route them to the image list.
    const dropped = Array.from(e.dataTransfer?.files ?? []);
    const pdfs = dropped.filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    const imgs = dropped.filter((f) => /^image\//.test(f.type) || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(f.name));
    if (imgs.length > 0) addImages(imgs);
    if (pdfs.length > 0) addFiles(pdfs);
    else if (imgs.length === 0) setError('Please pick a PDF file (.pdf).');
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  // ─── Image upload ───────────────────────────────────────────────────────────
  const addImages = useCallback(async (incoming: File[] | FileList) => {
    const list = Array.from(incoming).filter(
      (f) => /^image\//.test(f.type) || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(f.name)
    );
    if (list.length === 0) {
      setCanvasError('Please pick an image — PNG, JPG, WebP, GIF, BMP, or SVG.');
      return;
    }
    let firstNewId: number | null = null;
    for (const f of list) {
      if (images.length >= MAX_IMAGES) {
        setCanvasError(`Up to ${MAX_IMAGES} images per job. Remove one to add another.`);
        break;
      }
      try {
        const norm = await fileToNormalizedPng(f);
        const id = nextId();
        if (firstNewId === null) firstNewId = id;
        setImages((prev) => [
          ...prev,
          { id, name: f.name, thumb: norm.thumb, pngBytes: norm.pngBytes, w: norm.w, h: norm.h },
        ]);
      } catch {
        setCanvasError(`"${f.name}" could not be read — try a PNG or JPG instead.`);
      }
    }
    if (firstNewId !== null) setActiveImageId(firstNewId);
  }, [images.length]);

  const handleImageInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) void addImages(e.target.files);
    e.target.value = '';
  }, [addImages]);

  useEffect(() => {
    return () => {
      if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(resultUrlRef.current);
      }
    };
  }, []);

  // ─── Page navigation ───────────────────────────────────────────────────────
  const goToPage = useCallback((n: number) => {
    if (!numPages) return;
    setPageNum(Math.min(Math.max(1, n), numPages));
  }, [numPages]);

  // ─── Render the current page with pdfjs ────────────────────────────────────
  useEffect(() => {
    if (!originalFile || numPages <= 0) return;
    let cancelled = false;
    (async () => {
      setIsRendering(true);
      try {
        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        }
        const buf = await originalFile.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        if (cancelled) {
          try { await loadingTask.destroy(); } catch { /* ignore */ }
          return;
        }
        const pageToRender = Math.max(1, Math.min(pageNum, pdf.numPages));
        const page = await pdf.getPage(pageToRender);
        const vp1 = page.getViewport({ scale: 1 });
        pageVpRef.current = { width: vp1.width, height: vp1.height };
        const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
        const box = pageBoxRef.current;
        const cssW = Math.max(220, Math.min((box?.clientWidth ?? 640) - 24, 900));
        const scale = Math.min(3, Math.max(0.5, (cssW * dpr) / Math.max(1, vp1.width)));
        renderScaleRef.current = scale;
        const vp = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) {
          try { await loadingTask.destroy(); } catch { /* ignore */ }
          return;
        }
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        canvas.style.width = `${Math.round(vp.width / dpr)}px`;
        canvas.style.height = `${Math.round(vp.height / dpr)}px`;
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) {
          try { await loadingTask.destroy(); } catch { /* ignore */ }
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const task = page.render({ canvasContext: ctx, viewport: vp, canvas });
        renderTaskRef.current = task;
        await task.promise;
        renderTaskRef.current = null;
        try { await page.cleanup(); await pdf.cleanup(); await loadingTask.destroy(); } catch { /* ignore */ }
        if (!cancelled) setRenderTick((t) => t + 1);
      } catch {
        // Preview errors are non-fatal — the user can still navigate pages.
      } finally {
        if (!cancelled) setIsRendering(false);
      }
    })();
    return () => {
      cancelled = true;
      try { renderTaskRef.current?.cancel(); } catch { /* ignore */ }
    };
  }, [originalFile, numPages, pageNum, fitTick]);

  // Re-render on container resize (keeps fit-width correct)
  useEffect(() => {
    if (!originalFile) return;
    const box = pageBoxRef.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    let last = box.clientWidth;
    const ro = new ResizeObserver(() => {
      const w = box.clientWidth;
      if (Math.abs(w - last) > 8) {
        last = w;
        setFitTick((t) => t + 1);
      }
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, [originalFile]);

  // ─── Click-to-place on the preview ─────────────────────────────────────────
  const handleLayerClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (isProcessing || isRendering) return;
    const layer = clickLayerRef.current;
    const vp = pageVpRef.current;
    if (!layer || vp.width <= 0 || vp.height <= 0) return;
    if (!activeImage) {
      setCanvasError('Upload an image first — click "Upload Images" in the side panel.');
      return;
    }
    const rect = layer.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const xFrac = clampv((e.clientX - rect.left) / rect.width, 0, 0.99);
    const yFrac = clampv((e.clientY - rect.top) / rect.height, 0, 0.99);
    if (placements.length >= MAX_PLACEMENTS) {
      setCanvasError('Too many placements on this PDF. Apply or remove some first.');
      return;
    }
    setCanvasError(null);
    const base: Placement = {
      id: nextId(),
      imageId: activeImage.id,
      page: pageNum,
      xFrac,
      yFrac,
      widthFrac: sizePct / 100,
      opacity: opacityPct / 100,
      rotation: rotationDeg,
      flipH: flipHorizontal,
      flipV: flipVertical,
      crop: { left: cropLeftPct / 100, bottom: cropBottomPct / 100, right: cropRightPct / 100, top: cropTopPct / 100 },
    };
    if (applyMode === 'all') {
      const all: Placement[] = [];
      for (let p = 1; p <= numPages; p += 1) {
        all.push({ ...base, id: nextId(), page: p });
      }
      setPlacements((prev) => [...prev, ...all]);
    } else {
      setPlacements((prev) => [...prev, base]);
    }
  }, [activeImage, applyMode, isProcessing, isRendering, numPages, opacityPct, placements.length, pageNum, rotationDeg, sizePct, flipHorizontal, flipVertical, cropLeftPct, cropBottomPct, cropRightPct, cropTopPct]);

  // ─── Remove helpers ────────────────────────────────────────────────────────
  const undoLast = useCallback(() => {
    setPlacements((prev) => {
      for (let i = prev.length - 1; i >= 0; i -= 1) {
        if (prev[i].page === pageNum) {
          const copy = prev.slice();
          copy.splice(i, 1);
          return copy;
        }
      }
      return prev;
    });
    setCanvasError(null);
  }, [pageNum]);

  const removePlacement = useCallback((id: number) => {
    setPlacements((prev) => prev.filter((p) => p.id !== id));
    setCanvasError(null);
  }, []);

  const clearPage = useCallback(() => {
    setPlacements((prev) => prev.filter((p) => p.page !== pageNum));
    setCanvasError(null);
  }, [pageNum]);

  const removeImage = useCallback((id: number) => {
    setImages((prev) => prev.filter((im) => im.id !== id));
    setPlacements((prev) => prev.filter((p) => p.imageId !== id));
    setActiveImageId((cur) => (cur === id ? null : cur));
  }, []);

  // ─── Apply: embed images into the PDF with pdf-lib ─────────────────────────
  const handleApply = useCallback(async () => {
    if (!originalFile || placements.length === 0 || numPages <= 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setHasResult(false);
    setResultBytes(null);
    try {
      const { PDFDocument, degrees, pushGraphicsState, popGraphicsState, moveTo, lineTo, closePath, clip, endPath } = await import('pdf-lib');
      setProgress(10);
      const srcBytes = new Uint8Array(await originalFile.arrayBuffer());
      const doc = await PDFDocument.load(srcBytes.slice(), { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      const pages = doc.getPages();

      // Embed every used image variant once (PDFCraft parity: flips are baked
      // into the picture variant — the box, rotation, opacity, and crop stay
      // geometric). Keyed by image + flip combination so placements share.
      const variantCache = new Map<string, Awaited<ReturnType<typeof doc.embedPng>>>();
      const getVariant = async (pl: Placement) => {
        const img = images.find((im) => im.id === pl.imageId);
        if (!img) return null;
        const key = `${pl.imageId}|${pl.flipH ? 1 : 0}|${pl.flipV ? 1 : 0}`;
        const cached = variantCache.get(key);
        if (cached) return cached;
        const bytes = await buildFlippedPng(img, pl.flipH, pl.flipV);
        const emb = await doc.embedPng(bytes);
        variantCache.set(key, emb);
        return emb;
      };

      const byPage = new Map<number, Placement[]>();
      for (const p of placements) {
        const list = byPage.get(p.page);
        if (list) list.push(p);
        else byPage.set(p.page, [p]);
      }
      const pageNos = Array.from(byPage.keys()).sort((a, b) => a - b).filter((n) => n >= 1 && n <= pages.length);

      for (let idx = 0; idx < pageNos.length; idx += 1) {
        const pageNo = pageNos[idx];
        const pg = pages[pageNo - 1];
        const { width: W, height: H } = pg.getSize();
        for (const pl of byPage.get(pageNo) ?? []) {
          const emb = await getVariant(pl);
          if (!emb) continue;
          const drawW = Math.max(1, pl.widthFrac * W);
          const img = images.find((im) => im.id === pl.imageId);
          const ratio = img && img.w > 0 ? img.h / img.w : 1;
          const drawH = Math.max(1, drawW * ratio);
          const x = clampv(pl.xFrac * W, 0, W);
          const y = clampv(H - pl.yFrac * H - drawH, 0, Math.max(0, H - drawH));
          const op = clampv(pl.opacity, 0, 1);
          // PDFCraft crop: clip around the unchanged pixels — the visible
          // sub-rect of the box, rotated with the picture around the same
          // anchor pdf-lib rotates the image about.
          const ec = effectiveCrop(pl.crop, pl.flipH, pl.flipV);
          const hasCrop = ec.left > 0.0001 || ec.right > 0.0001 || ec.bottom > 0.0001 || ec.top > 0.0001;
          if (hasCrop) {
            const subW = drawW * Math.max(0, 1 - ec.left - ec.right);
            const subH = drawH * Math.max(0, 1 - ec.bottom - ec.top);
            const vx0 = x + drawW * ec.left;
            const vy0 = y + drawH * ec.bottom;
            const rotRad = (pl.rotation * Math.PI) / 180;
            const cosR = Math.cos(rotRad);
            const sinR = Math.sin(rotRad);
            const corners: Array<[number, number]> = (
              [
                [vx0, vy0],
                [vx0 + subW, vy0],
                [vx0 + subW, vy0 + subH],
                [vx0, vy0 + subH],
              ] as Array<[number, number]>
            ).map(([cx, cy]) => {
              const dx = cx - x;
              const dy = cy - y;
              return [x + dx * cosR - dy * sinR, y + dx * sinR + dy * cosR] as [number, number];
            });
            pg.pushOperators(
              pushGraphicsState(),
              moveTo(corners[0][0], corners[0][1]),
              lineTo(corners[1][0], corners[1][1]),
              lineTo(corners[2][0], corners[2][1]),
              lineTo(corners[3][0], corners[3][1]),
              closePath(),
              clip(),
              endPath(),
            );
            pg.drawImage(emb, {
              x,
              y,
              width: drawW,
              height: drawH,
              opacity: op,
              rotate: degrees(pl.rotation),
            });
            pg.pushOperators(popGraphicsState());
          } else {
            pg.drawImage(emb, {
              x,
              y,
              width: drawW,
              height: drawH,
              opacity: op,
              rotate: degrees(pl.rotation),
            });
          }
        }
        setProgress(10 + Math.round(((idx + 1) / Math.max(1, pageNos.length)) * 85));
      }

      const outBytes = await doc.save({ useObjectStreams: true });
      setProgress(98);
      setResultBytes(new Uint8Array(outBytes));
      setResultName(originalFile.name.replace(/\.pdf$/i, '') + '-with-images.pdf');
      setResultSize(outBytes.length);
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while adding your images. Try a different PDF.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [images, numPages, originalFile, placements]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (!resultBytes) return;
    const blob = new Blob([resultBytes as unknown as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = resultName || 'with-images.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      if (resultUrlRef.current === url) {
        URL.revokeObjectURL(url);
        resultUrlRef.current = null;
      }
    }, 1500);
  }, [resultBytes, resultName]);

  const handleReset = useCallback(() => {
    resetResult();
    setFiles([]);
    setNumPages(0);
    setPageNum(1);
    setImages([]);
    setActiveImageId(null);
    setPlacements([]);
    setFlipHorizontal(false);
    setFlipVertical(false);
    setCropLeftPct(0);
    setCropBottomPct(0);
    setCropRightPct(0);
    setCropTopPct(0);
    setCanvasError(null);
    setError(null);
    setIsProcessing(false);
  }, [resetResult]);

  const actionDisabled = isProcessing || !originalFile || numPages <= 0 || placements.length === 0;

  // ─── Toolbar button classes (match the site workspace style) ───────────────
  const navBtnCls =
    'inline-flex items-center gap-1 rounded-md border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-40 disabled:pointer-events-none transition-colors';

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!originalFile && (
          <PdfToolHero
            icon={<ImagePlus className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="Add Image to PDF"
            tagline="Place logos, photos, stamps, and signatures anywhere on any PDF page — click where it goes, set the size, and download. 100% browser-based; nothing is uploaded."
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
                  ariaLabel="Upload a PDF to add images to: click, drag and drop, or paste from clipboard"
                  accept="application/pdf,.pdf"
                  multiple={false}
                  buttonLabel="Select PDF"
                  subtitle="Your PDF never leaves your device. Images are embedded in your browser."
                />
              </div>
            ) : hasResult ? (
              <div className="max-w-2xl mx-auto">
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                        <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your PDF with images is ready!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                          {placements.length} placement{placements.length === 1 ? '' : 's'} · {images.length} image{images.length === 1 ? '' : 's'} · {formatBytes(originalFile?.size ?? 0)} → {formatBytes(resultSize)}
                        </div>
                      </div>
                      <Button
                        onClick={handleDownload}
                        className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                      >
                        <Download className="h-4 w-4" /> Download
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:gap-3">
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Original</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(originalFile?.size ?? 0)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">With images</div>
                        <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(resultSize)}</div>
                      </div>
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
                <PdfToolNavRail activeHref="/pdf-add-image/" />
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
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/svg+xml,.png,.jpg,.jpeg,.webp,.gif,.bmp,.svg"
                    multiple
                    onChange={handleImageInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Add Image to PDF"
                    icon={<ImagePlus className="h-5 w-5" />}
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
                    actionLabel="Add Images & Download"
                    onAction={handleApply}
                    isProcessing={isProcessing}
                    actionDisabled={actionDisabled}
                    actionHint={
                      placements.length > 0
                        ? `${placements.length} placement${placements.length === 1 ? '' : 's'} on ${pagesWithPlacements} page${pagesWithPlacements === 1 ? '' : 's'} will be embedded into the PDF.`
                        : 'Click on the page to place your first image.'
                    }
                    infoText="Images are embedded into the pages, so they show in every PDF reader. Nothing is uploaded."
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0">
                        {/* Page nav + per-page placement actions */}
                        <div className="flex items-center justify-center gap-2 py-2 px-3 border-b border-white/15 bg-black/10 shrink-0 flex-wrap">
                          <button
                            type="button"
                            onClick={() => goToPage(pageNum - 1)}
                            disabled={pageNum <= 1}
                            className={navBtnCls}
                            aria-label="Previous page"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" /> Prev
                          </button>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-white tabular-nums">
                            Page
                            <input
                              type="number"
                              min={1}
                              max={numPages || 1}
                              value={pageNum}
                              onChange={(e) => goToPage(parseInt(e.target.value, 10) || 1)}
                              className="w-14 h-7 rounded-md border border-white/30 bg-white/10 px-1.5 text-center text-xs text-white tabular-nums focus:outline-none focus:ring-1 focus:ring-white/50"
                              aria-label="Go to page number"
                            />
                            of {numPages || '—'}
                          </span>
                          <button
                            type="button"
                            onClick={() => goToPage(pageNum + 1)}
                            disabled={numPages <= 0 || pageNum >= numPages}
                            className={navBtnCls}
                            aria-label="Next page"
                          >
                            Next <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-px h-5 bg-white/25 mx-1" aria-hidden="true" />
                          <button
                            type="button"
                            onClick={undoLast}
                            disabled={pagePlacements.length === 0}
                            className={navBtnCls}
                            aria-label="Undo the last placement on this page"
                          >
                            <Undo2 className="h-3.5 w-3.5" /> Undo
                          </button>
                          <button
                            type="button"
                            onClick={clearPage}
                            disabled={pagePlacements.length === 0}
                            className={navBtnCls}
                            aria-label="Clear all placements on this page"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Clear
                          </button>
                          {isRendering && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-white/80">
                              <Loader2 className="h-3 w-3 animate-spin" /> Rendering…
                            </span>
                          )}
                        </div>
                        {/* Page canvas + placement overlay */}
                        <div ref={pageBoxRef} className="flex-1 min-h-0 overflow-auto p-3 sm:p-4 flex items-start justify-center">
                          <div className="relative shrink-0 shadow-[0_10px_40px_rgba(0,0,0,0.25)] bg-white">
                            <canvas ref={canvasRef} className="block bg-white" aria-label={`Page ${pageNum} of the PDF`} />
                            <div
                              ref={clickLayerRef}
                              className="absolute inset-0 cursor-crosshair touch-none"
                              style={{ touchAction: 'none' }}
                              onClick={handleLayerClick}
                              role="button"
                              tabIndex={0}
                              aria-label={`Image placement layer for page ${pageNum}. Click to place the selected image here.`}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  // Keyboard users place at the center.
                                  const layer = clickLayerRef.current;
                                  if (!layer || !activeImage) return;
                                  const rect = layer.getBoundingClientRect();
                                  const vp = pageVpRef.current;
                                  if (rect.width <= 0 || vp.width <= 0) return;
                                  if (placements.length >= MAX_PLACEMENTS) {
                                    setCanvasError('Too many placements on this PDF. Apply or remove some first.');
                                    return;
                                  }
                                  const base: Placement = {
                                    id: nextId(),
                                    imageId: activeImage.id,
                                    page: pageNum,
                                    xFrac: 0.5 - sizePct / 200,
                                    yFrac: 0.5,
                                    widthFrac: sizePct / 100,
                                    opacity: opacityPct / 100,
                                    rotation: rotationDeg,
                                    flipH: flipHorizontal,
                                    flipV: flipVertical,
                                    crop: { left: cropLeftPct / 100, bottom: cropBottomPct / 100, right: cropRightPct / 100, top: cropTopPct / 100 },
                                  };
                                  setCanvasError(null);
                                  if (applyMode === 'all') {
                                    const all: Placement[] = [];
                                    for (let p = 1; p <= numPages; p += 1) all.push({ ...base, id: nextId(), page: p });
                                    setPlacements((prev) => [...prev, ...all]);
                                  } else {
                                    setPlacements((prev) => [...prev, base]);
                                  }
                                }
                              }}
                            >
                              {/* Live placement previews */}
                              {pagePlacements.map((pl) => {
                                const img = images.find((im) => im.id === pl.imageId);
                                if (!img) return null;
                                return (
                                   
                                  <img
                                    key={pl.id}
                                    src={img.thumb}
                                    alt=""
                                    aria-hidden="true"
                                    className="absolute pointer-events-none select-none"
                                    style={{
                                      left: `${pl.xFrac * 100}%`,
                                      top: `${pl.yFrac * 100}%`,
                                      width: `${pl.widthFrac * 100}%`,
                                      opacity: pl.opacity,
                                      transform: `rotate(${pl.rotation}deg)${pl.flipH ? ' translateX(-100%) scaleX(-1)' : ''}${pl.flipV ? ' translateY(-100%) scaleY(-1)' : ''}`,
                                      transformOrigin: 'top left',
                                      // PDFCraft crop preview: clip the visible region inside
                                      // the unchanged box (top right bottom left insets).
                                      clipPath: (pl.crop.left > 0.0001 || pl.crop.right > 0.0001 || pl.crop.bottom > 0.0001 || pl.crop.top > 0.0001)
                                        ? `inset(${pl.crop.top * 100}% ${pl.crop.right * 100}% ${pl.crop.bottom * 100}% ${pl.crop.left * 100}%)`
                                        : undefined,
                                    }}
                                  />
                                );
                              })}
                            </div>
                          </div>
                        </div>
                        {/* Hint / inline error */}
                        <div className="shrink-0 px-3 py-1.5 border-t border-white/10 bg-black/10 min-h-[30px] flex items-center justify-center">
                          {canvasError ? (
                            <span className="inline-flex items-center gap-1 rounded bg-red-500/80 px-2 py-0.5 text-[11px] font-semibold text-white">
                              {canvasError}
                            </span>
                          ) : (
                            <span className="text-[11px] text-white/80 text-center">
                              {activeImage
                                ? `Click the page to place "${activeImage.name.length > 22 ? activeImage.name.slice(0, 22) + '…' : activeImage.name}" · ${pagePlacements.length} on this page`
                                : 'Upload an image in the side panel, then click the page to place it.'}
                            </span>
                          )}
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full space-y-5">
                        {/* Images */}
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Images</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">PNG, JPG, WebP, GIF, BMP, or SVG. Transparent PNG keeps its transparency.</p>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => imageInputRef.current?.click()}
                            className="w-full h-10 rounded-md text-xs font-bold"
                            aria-label="Upload images to place on the PDF"
                          >
                            <Upload className="h-3.5 w-3.5" /> Upload Images
                          </Button>
                          {images.length > 0 && (
                            <div className="mt-2.5 space-y-1.5 max-h-52 overflow-y-auto pr-1">
                              {images.map((im) => (
                                <button
                                  key={im.id}
                                  type="button"
                                  onClick={() => setActiveImageId(im.id)}
                                  className={
                                    'w-full flex items-center gap-2 rounded-md border p-1.5 text-left transition-colors ' +
                                    (activeImageId === im.id
                                      ? 'border-primary bg-primary/5 shadow-sm'
                                      : 'border-border bg-background hover:bg-muted/50')
                                  }
                                  aria-pressed={activeImageId === im.id}
                                  aria-label={`Use image ${im.name}`}
                                >
                                  { }
                                  <img src={im.thumb} alt="" aria-hidden="true" className="h-9 w-9 rounded border border-border/60 object-contain bg-white shrink-0" />
                                  <span className="flex-1 min-w-0">
                                    <span className="block text-[11px] font-semibold text-foreground truncate">{im.name}</span>
                                    <span className="block text-[10px] text-muted-foreground">{im.w}×{im.h} px</span>
                                  </span>
                                  {activeImageId === im.id && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                                  <span
                                    role="button"
                                    tabIndex={0}
                                    aria-label={`Remove image ${im.name}`}
                                    className="shrink-0 rounded p-1 text-muted-foreground hover:text-red-600 hover:bg-red-500/10 transition-colors"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      removeImage(im.id);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        removeImage(im.id);
                                      }
                                    }}
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Size */}
                        <div>
                          <div className="flex items-center justify-between">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Image size</div>
                            <span className="text-[11px] font-bold text-primary tabular-nums">{sizePct}% of page width</span>
                          </div>
                          <Slider
                            value={[sizePct]}
                            min={3}
                            max={100}
                            step={1}
                            onValueChange={(v) => setSizePct(v[0] ?? 30)}
                            className="mt-2.5"
                            aria-label="Image width as percent of page width"
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">Height follows automatically so the picture keeps its shape.</p>
                        </div>

                        {/* Opacity */}
                        <div>
                          <div className="flex items-center justify-between">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Opacity</div>
                            <span className="text-[11px] font-bold text-primary tabular-nums">{opacityPct}%</span>
                          </div>
                          <Slider
                            value={[opacityPct]}
                            min={5}
                            max={100}
                            step={1}
                            onValueChange={(v) => setOpacityPct(v[0] ?? 100)}
                            className="mt-2.5"
                            aria-label="Image opacity in percent"
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">Around 20% works for faint watermark logos.</p>
                        </div>

                        {/* Rotation */}
                        <div>
                          <div className="flex items-center justify-between">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Rotation</div>
                            <span className="text-[11px] font-bold text-primary tabular-nums">{rotationDeg}°</span>
                          </div>
                          <Slider
                            value={[rotationDeg]}
                            min={0}
                            max={359}
                            step={1}
                            onValueChange={(v) => setRotationDeg(v[0] ?? 0)}
                            className="mt-2.5"
                            aria-label="Image rotation in degrees"
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">Tilt stamps and seals to match the page.</p>
                        </div>

                        {/* ─── Flip (PDFCraft content_update flip_h / flip_v) ─── */}
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Flip</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">Mirror the picture inside its box — the next click uses the flipped image.</p>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              aria-pressed={flipHorizontal}
                              onClick={() => setFlipHorizontal((v) => !v)}
                              className={
                                'inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ' +
                                (flipHorizontal
                                  ? 'border-primary bg-primary/5 text-primary shadow-sm'
                                  : 'border-border bg-background text-muted-foreground hover:bg-muted/50')
                              }
                            >
                              ↔ Flip horizontal
                            </button>
                            <button
                              type="button"
                              aria-pressed={flipVertical}
                              onClick={() => setFlipVertical((v) => !v)}
                              className={
                                'inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ' +
                                (flipVertical
                                  ? 'border-primary bg-primary/5 text-primary shadow-sm'
                                  : 'border-border bg-background text-muted-foreground hover:bg-muted/50')
                              }
                            >
                              ↕ Flip vertical
                            </button>
                          </div>
                        </div>

                        {/* ─── Crop (PDFCraft content_update crop fractions) ─── */}
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Crop picture</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">Trim each side by a percent of the picture. The pixels stay in place — the rest is clipped away.</p>
                          <div className="grid grid-cols-2 gap-2">
                            {([
                              { label: 'Left', value: cropLeftPct, set: setCropLeftPct, other: cropRightPct },
                              { label: 'Bottom', value: cropBottomPct, set: setCropBottomPct, other: cropTopPct },
                              { label: 'Right', value: cropRightPct, set: setCropRightPct, other: cropLeftPct },
                              { label: 'Top', value: cropTopPct, set: setCropTopPct, other: cropBottomPct },
                            ]).map((side) => (
                              <div key={side.label} className="flex items-center justify-between gap-2">
                                <span className="text-[10px] text-muted-foreground">{side.label}</span>
                                <Input
                                  type="number"
                                  min={0}
                                  max={Math.max(0, 95 - side.other)}
                                  value={side.value}
                                  onChange={(e) => {
                                    const n = parseInt(e.target.value, 10);
                                    if (!isNaN(n)) side.set(Math.max(0, Math.min(95, Math.min(n, 95 - side.other))));
                                  }}
                                  className="w-20 text-sm h-8"
                                  aria-label={`Crop ${side.label.toLowerCase()} side in percent`}
                                />
                              </div>
                            ))}
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-1">Left + right, and bottom + top, together trim at most 95%.</p>
                        </div>

                        {/* Place on */}
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Place on</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">Every page stamps the image at the same spot on all pages.</p>
                          <div className="flex gap-1.5" role="radiogroup" aria-label="Where to place the image">
                            <button
                              type="button"
                              role="radio"
                              aria-checked={applyMode === 'specific'}
                              onClick={() => setApplyMode('specific')}
                              className={
                                'inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ' +
                                (applyMode === 'specific'
                                  ? 'border-primary bg-primary/5 text-primary shadow-sm'
                                  : 'border-border bg-background text-muted-foreground hover:bg-muted/50')
                              }
                            >
                              <MousePointerClick className="h-3.5 w-3.5" /> This page only
                            </button>
                            <button
                              type="button"
                              role="radio"
                              aria-checked={applyMode === 'all'}
                              onClick={() => setApplyMode('all')}
                              className={
                                'inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ' +
                                (applyMode === 'all'
                                  ? 'border-primary bg-primary/5 text-primary shadow-sm'
                                  : 'border-border bg-background text-muted-foreground hover:bg-muted/50')
                              }
                            >
                              <Layers className="h-3.5 w-3.5" /> Every page
                            </button>
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-1.5">
                            {applyMode === 'specific'
                              ? 'The image lands on the page you are viewing — page ' + pageNum + '.'
                              : 'One click places the image on all ' + (numPages || 0) + ' pages at the same spot.'}
                          </p>
                        </div>

                        {/* Placements list */}
                        {placements.length > 0 && (
                          <div>
                            <div className="flex items-center justify-between">
                              <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Placements</div>
                              <span className="text-[11px] font-bold text-primary tabular-nums">{placements.length} total</span>
                            </div>
                            <div className="mt-2 space-y-1.5 max-h-44 overflow-y-auto pr-1">
                              {pagePlacements.length === 0 && (
                                <p className="text-[11px] text-muted-foreground">No placements on this page — flip pages to see the rest.</p>
                              )}
                              {pagePlacements.map((pl) => {
                                const img = images.find((im) => im.id === pl.imageId);
                                return (
                                  <div key={pl.id} className="flex items-center gap-2 rounded-md border border-border bg-background px-2 py-1.5">
                                    { }
                                    <img src={img?.thumb ?? ''} alt="" aria-hidden="true" className="h-6 w-6 rounded border border-border/60 object-contain bg-white shrink-0" />
                                    <span className="flex-1 min-w-0 text-[11px] text-foreground truncate">
                                      {img?.name ?? 'Image'} — {Math.round(pl.xFrac * 100)}% left, {Math.round(pl.yFrac * 100)}% top{pl.rotation ? `, ${pl.rotation}°` : ''}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => removePlacement(pl.id)}
                                      className="shrink-0 rounded p-1 text-muted-foreground hover:text-red-600 hover:bg-red-500/10 transition-colors"
                                      aria-label="Remove this placement"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Mobile settings pill */}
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Three Steps to a PDF with Images</h2>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Adds Images to PDFs?</h2>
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Add Images to Your PDF?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Logos, photos, stamps, and signatures — placed exactly where you click.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <ImagePlus className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-add-text/" className="text-white/80 underline underline-offset-2 hover:text-white">Add Text to PDF</a>{' · '}
              <a href="/pdf-sign/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Sign</a>{' · '}
              <a href="/pdf-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Watermark</a>{' · '}
              <a href="/pdf-annotate/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Annotate</a>{' · '}
              <a href="/pdf-image-extract/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Image Extract</a>
            </div>
          </div>
        </section>

        {!originalFile && <RelatedPdfTools currentHref="/pdf-add-image/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
