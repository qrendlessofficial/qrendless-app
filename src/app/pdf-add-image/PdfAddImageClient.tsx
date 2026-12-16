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
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { PdfSettingsPageNav, PdfSettingsZoom } from '@/components/shared/pdf-settings-controls';
import {
  ImagePlus,
  Upload,
  Images,
  Trash2,
  Undo2,
  Download,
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
  ArrowUp,
  ArrowDown,
  Check,
  X,
  Copy,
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
  heightFrac: number; // image height as fraction of page height (free resize support)
  opacity: number;    // 0..1
  rotation: number;   // degrees, clockwise (rotates about the box CENTER, same as the live preview)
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

// PowerPoint-style resize handles: 4 corners + 4 edge midpoints.
type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

const RESIZE_HANDLES: Array<{ id: ResizeHandle; style: React.CSSProperties }> = [
  { id: 'nw', style: { left: -5, top: -5, cursor: 'nwse-resize' } },
  { id: 'n', style: { left: '50%', top: -5, marginLeft: -5, cursor: 'ns-resize' } },
  { id: 'ne', style: { right: -5, top: -5, cursor: 'nesw-resize' } },
  { id: 'e', style: { right: -5, top: '50%', marginTop: -5, cursor: 'ew-resize' } },
  { id: 'se', style: { right: -5, bottom: -5, cursor: 'nwse-resize' } },
  { id: 's', style: { left: '50%', bottom: -5, marginLeft: -5, cursor: 'ns-resize' } },
  { id: 'sw', style: { left: -5, bottom: -5, cursor: 'nesw-resize' } },
  { id: 'w', style: { left: -5, top: '50%', marginTop: -5, cursor: 'ew-resize' } },
];

// Active pointer interaction (points space for geometry, client px for deltas).
interface DragState {
  kind: 'move' | 'resize' | 'rotate';
  id: number;
  startClientX: number;
  startClientY: number;
  orig: Placement;
  handle?: ResizeHandle;
  keepAspect?: boolean;
  centerClient?: { x: number; y: number };
  startPointerAngle?: number;
}

// Snap an image edge/center to a set of guide targets. Returns the adjusted
// position plus the guide lines that lit up (fractions of the page box).
function snapAxis(
  pos: number,
  size: number,
  targets: number[],
  threshold: number,
): { value: number; guides: number[] } {
  let best = { value: pos, guides: [] as number[], dist: threshold };
  for (const t of targets) {
    for (const v of [pos, pos + size / 2, pos + size]) {
      const d = Math.abs(v - t);
      if (d <= best.dist) best = { value: pos + (t - v), guides: [t], dist: d };
    }
  }
  return { value: best.value, guides: best.guides };
}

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
  // View-only zoom multiplier (1 = fit width). Scales the preview render and
  // the placement layer together; exported PDF coordinates are untouched.
  const [zoom, setZoom] = useState(1);
  const [hasResult, setHasResult] = useState(false);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultName, setResultName] = useState('');
  const [resultSize, setResultSize] = useState(0);

  const [images, setImages] = useState<PdfImage[]>([]);
  const [activeImageId, setActiveImageId] = useState<number | null>(null);
  const [placements, setPlacements] = useState<Placement[]>([]);
  // PowerPoint-style selection: one placement at a time. The selection drives
  // the blue border + handles + floating pill, and binds the sidebar sliders
  // (size / opacity / rotation / flip / crop) to THAT placement live.
  const [selectedPlId, setSelectedPlId] = useState<number | null>(null);
  const [guides, setGuides] = useState<{ xs: number[]; ys: number[] }>({ xs: [], ys: [] });
  const [isRotating, setIsRotating] = useState(false);
  const [dropHint, setDropHint] = useState(false);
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
  const dragRef = useRef<DragState | null>(null);
  const lastTapRef = useRef<{ t: number; x: number; y: number } | null>(null);
  const dragDepthRef = useRef(0);
  const blobUrlsRef = useRef<Map<number, string>>(new Map());
  const placementsRef = useRef<Placement[]>([]);
  useEffect(() => { placementsRef.current = placements; }, [placements]);
  // Latest-value refs so pointer handlers and factories always read fresh
  // settings without re-binding callbacks every render.
  const imagesRef = useRef<PdfImage[]>([]);
  useEffect(() => { imagesRef.current = images; }, [images]);
  const sizePctRef = useRef(30);
  useEffect(() => { sizePctRef.current = sizePct; }, [sizePct]);
  const opacityPctRef = useRef(100);
  useEffect(() => { opacityPctRef.current = opacityPct; }, [opacityPct]);
  const rotationDegRef = useRef(0);
  useEffect(() => { rotationDegRef.current = rotationDeg; }, [rotationDeg]);
  const flipHRef = useRef(false);
  useEffect(() => { flipHRef.current = flipHorizontal; }, [flipHorizontal]);
  const flipVRef = useRef(false);
  useEffect(() => { flipVRef.current = flipVertical; }, [flipVertical]);
  const cropLeftRef = useRef(0);
  useEffect(() => { cropLeftRef.current = cropLeftPct; }, [cropLeftPct]);
  const cropBottomRef = useRef(0);
  useEffect(() => { cropBottomRef.current = cropBottomPct; }, [cropBottomPct]);
  const cropRightRef = useRef(0);
  useEffect(() => { cropRightRef.current = cropRightPct; }, [cropRightPct]);
  const cropTopRef = useRef(0);
  useEffect(() => { cropTopRef.current = cropTopPct; }, [cropTopPct]);
  const applyModeRef = useRef<ApplyMode>('specific');
  useEffect(() => { applyModeRef.current = applyMode; }, [applyMode]);
  const numPagesRef = useRef(0);
  useEffect(() => { numPagesRef.current = numPages; }, [numPages]);
  const pageNumRef = useRef(1);
  useEffect(() => { pageNumRef.current = pageNum; }, [pageNum]);

  // Full-resolution object URL per image (the 96px chip thumb would look
  // blurry once a placement is dragged to a big size on the page).
  const getImgUrl = useCallback((im: PdfImage): string => {
    const cached = blobUrlsRef.current.get(im.id);
    if (cached) return cached;
    const url = URL.createObjectURL(new Blob([im.pngBytes as unknown as BlobPart], { type: 'image/png' }));
    blobUrlsRef.current.set(im.id, url);
    return url;
  }, []);
  useEffect(() => {
    return () => {
      blobUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      blobUrlsRef.current = new Map();
    };
  }, []);

  const originalFile = files[0] ?? null;
  const activeImage = images.find((im) => im.id === activeImageId) ?? images[0] ?? null;
  const pagePlacements = useMemo(() => placements.filter((p) => p.page === pageNum), [placements, pageNum]);
  const pagesWithPlacements = useMemo(() => new Set(placements.map((p) => p.page)).size, [placements]);
  const selectedPl = useMemo(
    () => (selectedPlId != null ? placements.find((p) => p.id === selectedPlId) ?? null : null),
    [placements, selectedPlId],
  );
  // Sidebar sliders read the SELECTED placement when one exists (live edit),
  // otherwise they show the defaults for the next placement.
  const selSizePct = Math.round((selectedPl ? selectedPl.widthFrac : sizePct / 100) * 100);
  const selOpacityPct = Math.round((selectedPl ? selectedPl.opacity : opacityPct / 100) * 100);
  const selRotationDeg = selectedPl ? selectedPl.rotation : rotationDeg;
  const selFlipH = selectedPl ? selectedPl.flipH : flipHorizontal;
  const selFlipV = selectedPl ? selectedPl.flipV : flipVertical;
  const selCrop = selectedPl
    ? selectedPl.crop
    : { left: cropLeftPct / 100, bottom: cropBottomPct / 100, right: cropRightPct / 100, top: cropTopPct / 100 };

  const activeImageRef = useRef<PdfImage | null>(null);
  useEffect(() => { activeImageRef.current = activeImage; }, [activeImage]);
  const selectedPlIdRef = useRef<number | null>(null);
  useEffect(() => { selectedPlIdRef.current = selectedPlId; }, [selectedPlId]);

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

  // ─── Placement factory (aspect-correct default box, centered) ──────────────
  const makePlacement = useCallback((imageId: number, dims: { w: number; h: number }, atFrac: { x: number; y: number } | null, page: number): Placement => {
    const vp = pageVpRef.current;
    const vpW = vp.width > 0 ? vp.width : 612;
    const vpH = vp.height > 0 ? vp.height : 792;
    const widthFrac = clampv(sizePctRef.current / 100, 0.03, 1);
    // Height fraction of the PAGE HEIGHT that preserves the pixel aspect:
    // drawH_pt = widthFrac * vpW * (h/w) → heightFrac = drawH_pt / vpH.
    const ratio = dims.h / Math.max(1, dims.w);
    const heightFrac = clampv((widthFrac * vpW * ratio) / vpH, 0.02, 1);
    const x = atFrac ? clampv(atFrac.x, -0.25, 0.99) : clampv((1 - widthFrac) / 2, 0, 0.99);
    const y = atFrac ? clampv(atFrac.y, -0.25, 0.99) : clampv((1 - heightFrac) / 2, 0, 0.99);
    return {
      id: nextId(),
      imageId,
      page,
      xFrac: x,
      yFrac: y,
      widthFrac,
      heightFrac,
      opacity: opacityPctRef.current / 100,
      rotation: rotationDegRef.current,
      flipH: flipHRef.current,
      flipV: flipVRef.current,
      crop: {
        left: cropLeftRef.current / 100,
        bottom: cropBottomRef.current / 100,
        right: cropRightRef.current / 100,
        top: cropTopRef.current / 100,
      },
    };
  }, []);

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
    setZoom(1);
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
  const addImages = useCallback(async (incoming: File[] | FileList, placeAtFrac?: { x: number; y: number }) => {
    const list = Array.from(incoming).filter(
      (f) => /^image\//.test(f.type) || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(f.name)
    );
    if (list.length === 0) {
      setCanvasError('Please pick an image — PNG, JPG, WebP, GIF, BMP, or SVG.');
      return;
    }
    let firstNewId: number | null = null;
    // Collect normalized images first, then place them in one pass so the
    // live preview shows each uploaded image IMMEDIATELY (drop point or
    // centered) without requiring an extra click on the page.
    const normalized: Array<{ id: number; name: string; thumb: string; pngBytes: Uint8Array; w: number; h: number }> = [];
    for (const f of list) {
      if (imagesRef.current.length + normalized.length >= MAX_IMAGES) {
        setCanvasError(`Up to ${MAX_IMAGES} images per job. Remove one to add another.`);
        break;
      }
      try {
        const norm = await fileToNormalizedPng(f);
        const id = nextId();
        if (firstNewId === null) firstNewId = id;
        normalized.push({ id, name: f.name, thumb: norm.thumb, pngBytes: norm.pngBytes, w: norm.w, h: norm.h });
      } catch {
        setCanvasError(`"${f.name}" could not be read — try a PNG or JPG instead.`);
      }
    }
    if (normalized.length === 0) return;
    setImages((prev) => [...prev, ...normalized]);
    if (firstNewId !== null) setActiveImageId(firstNewId);

    const newPlacements: Placement[] = [];
    for (const im of normalized) {
      const base = makePlacement(im.id, { w: im.w, h: im.h }, placeAtFrac ?? null, pageNumRef.current);
      if (applyModeRef.current === 'all') {
        for (let p = 1; p <= Math.max(1, numPagesRef.current); p += 1) {
          newPlacements.push({ ...base, id: nextId(), page: p });
        }
      } else {
        newPlacements.push(base);
      }
    }
    setPlacements((prev) => {
      const room = Math.max(0, MAX_PLACEMENTS - prev.length);
      const add = newPlacements.slice(0, room);
      return [...prev, ...add];
    });
    // Select the box on the open page (so handles + pill show instantly).
    const onOpen = newPlacements.find((p) => p.page === pageNumRef.current) ?? newPlacements[0];
    if (onOpen) setSelectedPlId(onOpen.id);
  }, [makePlacement]);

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
    setSelectedPlId(null);
    setGuides({ xs: [], ys: [] });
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
        const fitScale = Math.min(3, Math.max(0.5, (cssW * dpr) / Math.max(1, vp1.width)));
        // View-only zoom: canvas and placement layer scale together from one
        // px-per-point value. Click hit-testing stays accurate at any zoom
        // because placements are fractions of the displayed canvas rect.
        // At zoom 1 this is the exact fit scale the tool has always rendered.
        const pxPerPt = fitScale * zoom;
        // Backing-store clamp: never blow past ~5000px on the long edge.
        const scale = Math.min(pxPerPt, Math.max(fitScale, 5000 / Math.max(vp1.width, vp1.height)));
        renderScaleRef.current = scale;
        const vp = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) {
          try { await loadingTask.destroy(); } catch { /* ignore */ }
          return;
        }
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        canvas.style.width = `${Math.round((vp1.width * pxPerPt) / dpr)}px`;
        canvas.style.height = `${Math.round((vp1.height * pxPerPt) / dpr)}px`;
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
  }, [originalFile, numPages, pageNum, fitTick, zoom]);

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

  // ─── PowerPoint-style interaction layer ────────────────────────────────────
  // One placement at a time is SELECTABLE. Clicking empty page space only
  // deselects (clean print preview); a NEW image is placed by double-tap /
  // double-click on empty space, dragging a chip from the sidebar, or
  // uploading (which places instantly). This kills the old behavior where
  // every single click stacked yet another copy of the image.

  const computeSnapTargets = useCallback((selfId: number) => {
    const xs: number[] = [0, 0.5, 1];
    const ys: number[] = [0, 0.5, 1];
    for (const p of placementsRef.current) {
      if (p.id === selfId || p.page !== pageNumRef.current) continue;
      xs.push(p.xFrac, p.xFrac + p.widthFrac / 2, p.xFrac + p.widthFrac);
      ys.push(p.yFrac, p.yFrac + p.heightFrac / 2, p.yFrac + p.heightFrac);
    }
    return { xs, ys };
  }, []);

  const updatePlacement = useCallback((id: number, patch: Partial<Placement>) => {
    setPlacements((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);

  // Place the active image at a client point (double-tap / drop target).
  const placeActiveAt = useCallback((clientX: number, clientY: number) => {
    const layer = clickLayerRef.current;
    if (!layer || isProcessing || isRendering) return;
    const img = activeImageRef.current;
    if (!img) {
      setCanvasError('Upload an image first.');
      return;
    }
    const rect = layer.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    if (placementsRef.current.length >= MAX_PLACEMENTS) {
      setCanvasError('Too many placements on this PDF. Apply or remove some first.');
      return;
    }
    setCanvasError(null);
    const at = { x: (clientX - rect.left) / rect.width, y: (clientY - rect.top) / rect.height };
    const base = makePlacement(img.id, { w: img.w, h: img.h }, at, pageNumRef.current);
    if (applyModeRef.current === 'all') {
      const all: Placement[] = [];
      for (let p = 1; p <= Math.max(1, numPagesRef.current); p += 1) all.push({ ...base, id: nextId(), page: p });
      setPlacements((prev) => {
        const room = Math.max(0, MAX_PLACEMENTS - prev.length);
        return [...prev, ...all.slice(0, room)];
      });
    } else {
      setPlacements((prev) => [...prev, base]);
    }
    setSelectedPlId(base.id);
    setGuides({ xs: [], ys: [] });
  }, [isProcessing, isRendering, makePlacement]);

  // Pointerdown on EMPTY page space: deselect, and detect double-tap /
  // double-click to place. Two taps within 350ms and 24px count as one.
  const onLayerPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (isProcessing || isRendering) return;
    // Only the layer itself (not a placement box / handle — those stopPropagation).
    const now = Date.now();
    const last = lastTapRef.current;
    if (last && now - last.t < 350 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 24) {
      lastTapRef.current = null;
      placeActiveAt(e.clientX, e.clientY);
      return;
    }
    lastTapRef.current = { t: now, x: e.clientX, y: e.clientY };
    if (selectedPlId != null) setSelectedPlId(null);
    if (guides.xs.length || guides.ys.length) setGuides({ xs: [], ys: [] });
  }, [guides, isProcessing, isRendering, placeActiveAt, selectedPlId]);

  // Start MOVING a placement (grab the image box itself).
  const onBoxPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>, pl: Placement) => {
    if (isProcessing || isRendering) return;
    e.stopPropagation();
    try { clickLayerRef.current?.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
    setSelectedPlId(pl.id);
    dragRef.current = {
      kind: 'move',
      id: pl.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      orig: pl,
    };
  }, [isProcessing, isRendering]);

  // Start RESIZING from one of the 8 handles. Corners keep the box aspect
  // (Shift = free), edges resize one dimension.
  const onHandlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>, pl: Placement, handle: ResizeHandle) => {
    if (isProcessing || isRendering) return;
    e.stopPropagation();
    try { clickLayerRef.current?.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
    setSelectedPlId(pl.id);
    dragRef.current = {
      kind: 'resize',
      id: pl.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      orig: pl,
      handle,
      keepAspect: handle.length === 2 ? !e.shiftKey : false,
    };
  }, [isProcessing, isRendering]);

  // Start ROTATING about the box center (live angle badge).
  const onRotatePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>, pl: Placement) => {
    if (isProcessing || isRendering) return;
    e.stopPropagation();
    const layer = clickLayerRef.current;
    if (!layer) return;
    const rect = layer.getBoundingClientRect();
    const cx = rect.left + rect.width * (pl.xFrac + pl.widthFrac / 2);
    const cy = rect.top + rect.height * (pl.yFrac + pl.heightFrac / 2);
    try { layer.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
    setSelectedPlId(pl.id);
    setIsRotating(true);
    dragRef.current = {
      kind: 'rotate',
      id: pl.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      orig: pl,
      centerClient: { x: cx, y: cy },
      startPointerAngle: Math.atan2(e.clientY - cy, e.clientX - cx),
    };
  }, [isProcessing, isRendering]);

  // Resize geometry (FRACTION space — deltas are fractions of the page box).
  // Anchor is the opposite corner/edge. Corners keep the box's own aspect.
  const resizeBox = (orig: Placement, handle: ResizeHandle, dxFrac: number, dyFrac: number, keepAspect: boolean, minWFrac: number, minHFrac: number) => {
    let l = orig.xFrac;
    let t = orig.yFrac;
    let r = orig.xFrac + orig.widthFrac;
    let b = orig.yFrac + orig.heightFrac;
    if (handle.includes('w')) l = Math.min(orig.xFrac + dxFrac, r - minWFrac);
    if (handle.includes('e')) r = Math.max(orig.xFrac + orig.widthFrac + dxFrac, l + minWFrac);
    if (handle.includes('n')) t = Math.min(orig.yFrac + dyFrac, b - minHFrac);
    if (handle.includes('s')) b = Math.max(orig.yFrac + orig.heightFrac + dyFrac, t + minHFrac);
    const w = r - l;
    let h = b - t;
    if (keepAspect && handle.length === 2) {
      const ratio = orig.heightFrac / Math.max(0.0001, orig.widthFrac);
      h = w * ratio;
      if (handle.includes('n')) t = b - h;
      else b = t + h;
    }
    return { x: l, y: t, w, h };
  };

  const onLayerPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    const layer = clickLayerRef.current;
    if (!st || !layer) return;
    const rect = layer.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const vp = pageVpRef.current;
    const vpW = vp.width > 0 ? vp.width : 612;
    const vpH = vp.height > 0 ? vp.height : 792;
    const dxFrac = (e.clientX - st.startClientX) / rect.width;
    const dyFrac = (e.clientY - st.startClientY) / rect.height;

    if (st.kind === 'move') {
      let nx = clampv(st.orig.xFrac + dxFrac, -0.49, 0.99);
      let ny = clampv(st.orig.yFrac + dyFrac, -0.49, 0.99);
      // Snap within 6 CSS px of page edges/center and sibling boxes.
      const thrX = 6 / rect.width;
      const thrY = 6 / rect.height;
      const targets = computeSnapTargets(st.id);
      const sx = snapAxis(nx, st.orig.widthFrac, targets.xs, thrX);
      const sy = snapAxis(ny, st.orig.heightFrac, targets.ys, thrY);
      nx = sx.value;
      ny = sy.value;
      setGuides({ xs: sx.guides, ys: sy.guides });
      updatePlacement(st.id, { xFrac: nx, yFrac: ny });
    } else if (st.kind === 'resize' && st.handle) {
      const keep = st.handle.length === 2 ? (st.keepAspect !== e.shiftKey) : false;
      const r = resizeBox(st.orig, st.handle, dxFrac, dyFrac, keep, 12 / vpW, 12 / vpH);
      updatePlacement(st.id, {
        xFrac: clampv(r.x, -0.49, 0.99),
        yFrac: clampv(r.y, -0.49, 0.99),
        widthFrac: clampv(r.w, 0.01, 1.6),
        heightFrac: clampv(r.h, 0.01, 1.6),
      });
    } else if (st.kind === 'rotate' && st.centerClient) {
      const cur = Math.atan2(e.clientY - st.centerClient.y, e.clientX - st.centerClient.x);
      let deg = (st.orig.rotation ?? 0) + ((cur - (st.startPointerAngle ?? 0)) * 180) / Math.PI;
      // Gentle magnets at 0/45/90/… so users can straighten an image fast.
      const nearest = Math.round(deg / 45) * 45;
      if (Math.abs(deg - nearest) < 3) deg = nearest;
      deg = ((deg % 360) + 360) % 360;
      updatePlacement(st.id, { rotation: Math.round(deg) });
    }
  }, [computeSnapTargets, updatePlacement]);

  const onLayerPointerUp = useCallback(() => {
    dragRef.current = null;
    setIsRotating(false);
    setGuides({ xs: [], ys: [] });
  }, []);

  // ─── Remove helpers ────────────────────────────────────────────────────────
  const undoLast = useCallback(() => {
    setPlacements((prev) => {
      for (let i = prev.length - 1; i >= 0; i -= 1) {
        if (prev[i].page === pageNum) {
          const copy = prev.slice();
          const [removed] = copy.splice(i, 1);
          if (removed && removed.id === selectedPlIdRef.current) setSelectedPlId(null);
          return copy;
        }
      }
      return prev;
    });
    setCanvasError(null);
  }, [pageNum]);

  const removePlacement = useCallback((id: number) => {
    setPlacements((prev) => prev.filter((p) => p.id !== id));
    setSelectedPlId((cur) => (cur === id ? null : cur));
    setCanvasError(null);
  }, []);

  // Duplicate: copy the selected placement slightly offset, same page,
  // on top (array order = z-order), then select the copy.
  const duplicatePlacement = useCallback((id: number) => {
    const src = placementsRef.current.find((p) => p.id === id);
    if (!src) return;
    if (placementsRef.current.length >= MAX_PLACEMENTS) {
      setCanvasError('Too many placements on this PDF. Apply or remove some first.');
      return;
    }
    const copy: Placement = {
      ...src,
      id: nextId(),
      xFrac: clampv(src.xFrac + 0.03, -0.25, 0.99),
      yFrac: clampv(src.yFrac + 0.03, -0.25, 0.99),
    };
    setPlacements((prev) => [...prev, copy]);
    setSelectedPlId(copy.id);
    setCanvasError(null);
  }, []);

  // Bring forward / send backward — reorder within this page (later in the
  // array = drawn on top in both the live preview and the exported PDF).
  const reorderPlacement = useCallback((id: number, dir: 1 | -1) => {
    setPlacements((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      if (idx < 0) return prev;
      const page = prev[idx].page;
      // Neighbors on the SAME page only — z-order is per page.
      let j = idx + dir;
      while (j >= 0 && j < prev.length && prev[j].page !== page) j += dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = prev.slice();
      const [item] = next.splice(idx, 1);
      next.splice(j, 0, item);
      return next;
    });
  }, []);

  // Keyboard: Delete/Backspace removes the selected image, arrow keys nudge
  // it (Shift = bigger step) — the Word/PowerPoint feel. Skips when the user
  // is typing in an input.
  useEffect(() => {
    if (selectedPlId == null) return;
    const onKey = (e: KeyboardEvent) => {
      const tgt = e.target as HTMLElement | null;
      if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.isContentEditable)) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        removePlacement(selectedPlId);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const step = e.shiftKey ? 0.01 : 0.0025;
        const p = placementsRef.current.find((q) => q.id === selectedPlId);
        if (!p) return;
        const patch: Partial<Placement> = {};
        if (e.key === 'ArrowLeft') patch.xFrac = clampv(p.xFrac - step, -0.49, 0.99);
        if (e.key === 'ArrowRight') patch.xFrac = clampv(p.xFrac + step, -0.49, 0.99);
        if (e.key === 'ArrowUp') patch.yFrac = clampv(p.yFrac - step, -0.49, 0.99);
        if (e.key === 'ArrowDown') patch.yFrac = clampv(p.yFrac + step, -0.49, 0.99);
        updatePlacement(selectedPlId, patch);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedPlId, removePlacement, updatePlacement]);

  const clearPage = useCallback(() => {
    setPlacements((prev) => prev.filter((p) => p.page !== pageNum));
    setSelectedPlId(null);
    setCanvasError(null);
  }, [pageNum]);

  const removeImage = useCallback((id: number) => {
    setImages((prev) => prev.filter((im) => im.id !== id));
    setPlacements((prev) => prev.filter((p) => p.imageId !== id));
    setActiveImageId((cur) => (cur === id ? null : cur));
    // Deselect if the selected box belongs to the removed image.
    const sel = selectedPlIdRef.current;
    if (sel != null) {
      const sp = placementsRef.current.find((p) => p.id === sel);
      if (sp && sp.imageId === id) setSelectedPlId(null);
    }
    const url = blobUrlsRef.current.get(id);
    if (url) {
      URL.revokeObjectURL(url);
      blobUrlsRef.current.delete(id);
    }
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
      const { PDFDocument, pushGraphicsState, popGraphicsState, moveTo, lineTo, closePath, clip, endPath, translate, rotateDegrees } = await import('pdf-lib');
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
          const drawH = Math.max(1, (pl.heightFrac ?? 0) > 0 ? pl.heightFrac * H : drawW);
          // Preview is drawn in top-left Y-down space; the PDF is Y-up.
          // No clamping here — a box partly off the page exports exactly as
          // the preview shows (viewers clip it at the page edge).
          const x = pl.xFrac * W;
          const y = H - pl.yFrac * H - drawH;
          const op = clampv(pl.opacity, 0, 1);
          // Rotation mirrors the live preview EXACTLY: the box pivots about
          // its own CENTER (same as CSS transform-origin center). The CTM is
          // translated to the center, rotated, and translated back, then the
          // image is drawn at its unrotated spot — no anchor-corner math.
          // DOM rotate(+θ) is clockwise on screen; PDF +angle is counter-
          // clockwise, so the CTM gets -θ.
          const rot = ((pl.rotation ?? 0) % 360 + 360) % 360;
          const cx = x + drawW / 2;
          const cy = y + drawH / 2;
          // PDFCraft crop: clip the visible sub-rect INSIDE the (possibly
          // rotated) box — the crop insets stay glued to the picture edges,
          // exactly like the preview's clip-path on the <img>.
          const ec = effectiveCrop(pl.crop, pl.flipH, pl.flipV);
          const hasCrop = ec.left > 0.0001 || ec.right > 0.0001 || ec.bottom > 0.0001 || ec.top > 0.0001;
          pg.pushOperators(pushGraphicsState());
          if (rot !== 0) {
            pg.pushOperators(
              translate(cx, cy),
              rotateDegrees(-rot),
              translate(-cx, -cy),
            );
          }
          if (hasCrop) {
            const subW = drawW * Math.max(0, 1 - ec.left - ec.right);
            const subH = drawH * Math.max(0, 1 - ec.bottom - ec.top);
            const vx0 = x + drawW * ec.left;
            const vy0 = y + drawH * ec.bottom;
            pg.pushOperators(
              moveTo(vx0, vy0),
              lineTo(vx0 + subW, vy0),
              lineTo(vx0 + subW, vy0 + subH),
              lineTo(vx0, vy0 + subH),
              closePath(),
              clip(),
              endPath(),
            );
          }
          pg.drawImage(emb, {
            x,
            y,
            width: drawW,
            height: drawH,
            opacity: op,
          });
          pg.pushOperators(popGraphicsState());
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
      setError(err instanceof Error ? err.message : 'Could not add images — try a different PDF.');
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
    setZoom(1);
    setImages([]);
    setActiveImageId(null);
    setPlacements([]);
    setSelectedPlId(null);
    setGuides({ xs: [], ys: [] });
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
            tagline="Place logos, photos, stamps, and signatures on any PDF page — images appear instantly, then drag, resize, and rotate them like in PowerPoint. 100% browser-based; nothing is uploaded."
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
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to rounded-none! border-0"
                    progress={isProcessing ? progress : null}
                    actionLabel="Add Images & Download"
                    onAction={handleApply}
                    isProcessing={isProcessing}
                    actionDisabled={actionDisabled}
                    actionHint={
                      placements.length > 0
                        ? `${placements.length} placement${placements.length === 1 ? '' : 's'} on ${pagesWithPlacements} page${pagesWithPlacements === 1 ? '' : 's'} will be embedded into the PDF.`
                        : 'Upload an image — it appears on the page instantly, then drag it anywhere.'
                    }
                    infoText="Images are embedded into the pages, so they show in every PDF reader. Nothing is uploaded."
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0">
                        {/* Per-page placement actions (page changer + zoom live in the sidebar) */}
                        <div className="flex items-center justify-center gap-2 py-2 px-3 border-b border-white/15 bg-black/10 shrink-0 flex-wrap">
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
                              className={'absolute inset-0 touch-none select-none' + (dropHint ? ' ring-2 ring-inset ring-[#ec4899]' : '')}
                              style={{ touchAction: 'none' }}
                              onPointerDown={onLayerPointerDown}
                              onPointerMove={onLayerPointerMove}
                              onPointerUp={onLayerPointerUp}
                              onPointerCancel={onLayerPointerUp}
                              onDragOver={(e) => { e.preventDefault(); }}
                              onDragEnter={(e) => { e.preventDefault(); dragDepthRef.current += 1; setDropHint(true); }}
                              onDragLeave={() => { dragDepthRef.current = Math.max(0, dragDepthRef.current - 1); if (dragDepthRef.current === 0) setDropHint(false); }}
                              onDrop={(e) => {
                                e.preventDefault();
                                dragDepthRef.current = 0;
                                setDropHint(false);
                                const imgId = Number(e.dataTransfer.getData('text/plain') || NaN);
                                if (!isNaN(imgId) && images.some((im) => im.id === imgId)) {
                                  // Chip dropped from the sidebar — place THIS image here.
                                  const rect = clickLayerRef.current?.getBoundingClientRect();
                                  if (!rect || rect.width <= 0) return;
                                  const im = images.find((q) => q.id === imgId);
                                  if (!im) return;
                                  const base = makePlacement(im.id, { w: im.w, h: im.h }, { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height }, pageNum);
                                  setPlacements((prev) => [...prev, base]);
                                  setSelectedPlId(base.id);
                                  setCanvasError(null);
                                } else {
                                  const dropped = Array.from(e.dataTransfer?.files ?? []);
                                  const imgs = dropped.filter((f) => /^image\//.test(f.type) || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(f.name));
                                  if (imgs.length > 0) {
                                    const rect = clickLayerRef.current?.getBoundingClientRect();
                                    const at = rect && rect.width > 0
                                      ? { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height }
                                      : undefined;
                                    void addImages(imgs, at);
                                  }
                                }
                              }}
                              role="button"
                              tabIndex={0}
                              aria-label={`Image placement layer for page ${pageNum}. Double-tap to place the selected image; drag images to move them.`}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  // Keyboard users place at the center of the page.
                                  const layer = clickLayerRef.current;
                                  if (!layer) return;
                                  const rect = layer.getBoundingClientRect();
                                  placeActiveAt(rect.left + rect.width / 2, rect.top + rect.height / 2);
                                }
                              }}
                            >
                              {/* Snap guides — 1px magenta lines across the page,
                                  lit while dragging/resizing near edges & centers */}
                              {guides.xs.map((x, i) => (
                                <div key={`gx-${i}`} className="absolute top-0 bottom-0 pointer-events-none" style={{ left: `${x * 100}%`, width: 1, marginLeft: -0.5, background: '#ec4899', zIndex: 30 }} />
                              ))}
                              {guides.ys.map((y, i) => (
                                <div key={`gy-${i}`} className="absolute left-0 right-0 pointer-events-none" style={{ top: `${y * 100}%`, height: 1, marginTop: -0.5, background: '#ec4899', zIndex: 30 }} />
                              ))}
                              {/* Live placement previews — interactive Word/PowerPoint
                                  style boxes: drag to move, handles to resize, stem to
                                  rotate. Only the SELECTED box shows controls, so an
                                  unselected page looks like the exact print preview. */}
                              {pagePlacements.map((pl) => {
                                const img = images.find((im) => im.id === pl.imageId);
                                if (!img) return null;
                                const isSel = selectedPlId === pl.id;
                                const hasCrop = pl.crop.left > 0.0001 || pl.crop.right > 0.0001 || pl.crop.bottom > 0.0001 || pl.crop.top > 0.0001;
                                return (
                                  <div
                                    key={pl.id}
                                    className="absolute"
                                    style={{
                                      left: `${pl.xFrac * 100}%`,
                                      top: `${pl.yFrac * 100}%`,
                                      width: `${pl.widthFrac * 100}%`,
                                      height: `${pl.heightFrac * 100}%`,
                                      transform: pl.rotation ? `rotate(${pl.rotation}deg)` : undefined,
                                      transformOrigin: 'center center',
                                      zIndex: 10,
                                      touchAction: 'none',
                                    }}
                                    onPointerDown={(e) => onBoxPointerDown(e, pl)}
                                    aria-hidden={!isSel}
                                  >
                                    <img
                                      src={getImgUrl(img)}
                                      alt=""
                                      draggable={false}
                                      className="absolute inset-0 w-full h-full select-none"
                                      style={{
                                        opacity: pl.opacity,
                                        transform: `scaleX(${pl.flipH ? -1 : 1}) scaleY(${pl.flipV ? -1 : 1})`,
                                        transformOrigin: 'center center',
                                        pointerEvents: 'none',
                                        // PDFCraft crop preview: clip the visible region inside
                                        // the unchanged box (top right bottom left insets).
                                        clipPath: hasCrop
                                          ? `inset(${pl.crop.top * 100}% ${pl.crop.right * 100}% ${pl.crop.bottom * 100}% ${pl.crop.left * 100}%)`
                                          : undefined,
                                      }}
                                    />
                                    {isSel && (
                                      <>
                                        {/* Thin blue selection border */}
                                        <div className="absolute inset-0 pointer-events-none" style={{ border: '1.5px solid #2563eb' }} />
                                        {/* 8-point resize handles (corners proportional, Shift = free) */}
                                        {RESIZE_HANDLES.map((h) => (
                                          <div
                                            key={h.id}
                                            role="button"
                                            tabIndex={-1}
                                            aria-label={`Resize handle ${h.id}`}
                                            className="absolute rounded-full bg-white shadow-sm"
                                            style={{
                                              ...h.style,
                                              width: 10,
                                              height: 10,
                                              border: '1.5px solid #2563eb',
                                              zIndex: 12,
                                              touchAction: 'none',
                                            }}
                                            onPointerDown={(e) => onHandlePointerDown(e, pl, h.id)}
                                          />
                                        ))}
                                        {/* Rotation stem + handle above the box */}
                                        <div className="absolute pointer-events-none" style={{ left: '50%', top: -18, width: 1, height: 18, background: '#2563eb' }} />
                                        <div
                                          role="button"
                                          tabIndex={-1}
                                          aria-label="Rotate image"
                                          className="absolute rounded-full bg-white shadow-sm"
                                          style={{
                                            left: '50%',
                                            top: -26,
                                            marginLeft: -6,
                                            width: 12,
                                            height: 12,
                                            border: '1.5px solid #2563eb',
                                            cursor: 'grab',
                                            zIndex: 12,
                                            touchAction: 'none',
                                          }}
                                          onPointerDown={(e) => onRotatePointerDown(e, pl)}
                                        />
                                        {/* Live angle badge while rotating */}
                                        {isRotating && (
                                          <div
                                            className="absolute pointer-events-none rounded-md bg-[#2563eb] text-white text-[10px] font-bold px-1.5 py-0.5 shadow-md tabular-nums"
                                            style={{ left: '50%', top: -44, marginLeft: -16, width: 32, textAlign: 'center', zIndex: 14 }}
                                          >
                                            {pl.rotation}°
                                          </div>
                                        )}
                                        {/* Floating action pill (Word/PowerPoint style) */}
                                        <div
                                          role="toolbar"
                                          aria-label="Selected image actions"
                                          className="absolute left-1/2 flex items-center gap-0.5 rounded-full border border-border bg-card/95 dark:bg-slate-900/95 shadow-lg backdrop-blur px-1 py-0.5"
                                          style={{
                                            top: -40,
                                            transform: 'translateX(-50%)',
                                            zIndex: 20,
                                            maxWidth: 'calc(100% + 60px)',
                                          }}
                                          onPointerDown={(e) => e.stopPropagation()}
                                        >
                                          <button
                                            type="button"
                                            onClick={() => duplicatePlacement(pl.id)}
                                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-foreground hover:bg-muted/70 active:scale-90 transition-all"
                                            title="Duplicate image"
                                            aria-label="Duplicate image"
                                          >
                                            <Copy className="h-3.5 w-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => reorderPlacement(pl.id, 1)}
                                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-foreground hover:bg-muted/70 active:scale-90 transition-all"
                                            title="Bring forward"
                                            aria-label="Bring image forward"
                                          >
                                            <ArrowUp className="h-3.5 w-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => reorderPlacement(pl.id, -1)}
                                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-foreground hover:bg-muted/70 active:scale-90 transition-all"
                                            title="Send backward"
                                            aria-label="Send image backward"
                                          >
                                            <ArrowDown className="h-3.5 w-3.5" />
                                          </button>
                                          <span className="mx-0.5 h-4 w-px bg-border" aria-hidden="true" />
                                          <button
                                            type="button"
                                            onClick={() => removePlacement(pl.id)}
                                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-red-600 hover:bg-red-500/10 active:scale-90 transition-all"
                                            title="Delete image"
                                            aria-label="Delete image"
                                          >
                                            <Trash2 className="h-3.5 w-3.5" />
                                          </button>
                                        </div>
                                      </>
                                    )}
                                  </div>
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
                                ? `Uploaded images appear instantly — drag to move, handles to resize, stem to rotate. Double-tap empty space or drag a chip here to place "${activeImage.name.length > 22 ? activeImage.name.slice(0, 22) + '…' : activeImage.name}" again · ${pagePlacements.length} on this page`
                                : 'Upload an image — it appears on the page instantly, ready to drag anywhere.'}
                            </span>
                          )}
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* ─── PAGE — standard section, same position in every PDF tool ─── */}
                        <div className="py-4 border-b border-border/70">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Page</div>
                          <PdfSettingsPageNav page={pageNum} numPages={numPages} onPageChange={goToPage} />
                        </div>

                        {/* ─── ZOOM — standard section, same position in every PDF tool ─── */}
                        <div className="py-4 border-b border-border/70">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Zoom</div>
                          <PdfSettingsZoom zoom={zoom} onZoomChange={(z) => setZoom(z)} min={0.5} max={4} onFit={() => setZoom(1)} />
                        </div>

                        {/* Images */}
                        <div className="py-4 border-b border-border/70">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Images</div>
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
                                  draggable
                                  onDragStart={(e) => {
                                    // Drag a chip straight onto the page to place
                                    // THAT image at the drop point.
                                    e.dataTransfer.setData('text/plain', String(im.id));
                                    e.dataTransfer.effectAllowed = 'copy';
                                  }}
                                  title="Drag onto the page to place this image, or click to make it the active image"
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

                        {/* Size — edits the SELECTED image live when one is selected,
                            otherwise sets the default size for the next placement */}
                        <div className="py-4 border-b border-border/70">
                          <div className="flex items-center justify-between">
                            <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Image size</div>
                            <span className="text-[11px] font-bold text-primary tabular-nums">{selSizePct}% of page width</span>
                          </div>
                          <Slider
                            value={[selSizePct]}
                            min={3}
                            max={100}
                            step={1}
                            onValueChange={(v) => {
                              const pct = v[0] ?? 30;
                              if (selectedPl) {
                                const oldW = Math.max(0.0001, selectedPl.widthFrac);
                                const k = pct / 100 / oldW;
                                updatePlacement(selectedPl.id, {
                                  widthFrac: clampv(pct / 100, 0.01, 1.5),
                                  heightFrac: clampv(selectedPl.heightFrac * k, 0.01, 1.5),
                                });
                              } else {
                                setSizePct(pct);
                              }
                            }}
                            className="mt-2.5"
                            aria-label="Image width as percent of page width"
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">
                            {selectedPl ? 'Editing the selected image — keeps its shape.' : 'Height follows automatically so the picture keeps its shape.'}
                          </p>
                        </div>

                        {/* Opacity — selection-bound live slider */}
                        <div className="py-4 border-b border-border/70">
                          <div className="flex items-center justify-between">
                            <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Opacity</div>
                            <span className="text-[11px] font-bold text-primary tabular-nums">{selOpacityPct}%</span>
                          </div>
                          <Slider
                            value={[selOpacityPct]}
                            min={5}
                            max={100}
                            step={1}
                            onValueChange={(v) => {
                              const pct = v[0] ?? 100;
                              if (selectedPl) updatePlacement(selectedPl.id, { opacity: pct / 100 });
                              else setOpacityPct(pct);
                            }}
                            className="mt-2.5"
                            aria-label="Image opacity in percent"
                          />
                        </div>

                        {/* Rotation — selection-bound live slider */}
                        <div className="py-4 border-b border-border/70">
                          <div className="flex items-center justify-between">
                            <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Rotation</div>
                            <span className="text-[11px] font-bold text-primary tabular-nums">{selRotationDeg}°</span>
                          </div>
                          <Slider
                            value={[selRotationDeg]}
                            min={0}
                            max={359}
                            step={1}
                            onValueChange={(v) => {
                              const deg = v[0] ?? 0;
                              if (selectedPl) updatePlacement(selectedPl.id, { rotation: deg });
                              else setRotationDeg(deg);
                            }}
                            className="mt-2.5"
                            aria-label="Image rotation in degrees"
                          />
                        </div>

                        {/* ─── Flip (PDFCraft content_update flip_h / flip_v) — selection-bound ─── */}
                        <div className="py-4 border-b border-border/70">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Flip</div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              aria-pressed={selFlipH}
                              onClick={() => {
                                if (selectedPl) updatePlacement(selectedPl.id, { flipH: !selectedPl.flipH });
                                else setFlipHorizontal((v) => !v);
                              }}
                              className={
                                'inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ' +
                                (selFlipH
                                  ? 'border-primary bg-primary/5 text-primary shadow-sm'
                                  : 'border-border bg-background text-muted-foreground hover:bg-muted/50')
                              }
                            >
                              ↔ Flip horizontal
                            </button>
                            <button
                              type="button"
                              aria-pressed={selFlipV}
                              onClick={() => {
                                if (selectedPl) updatePlacement(selectedPl.id, { flipV: !selectedPl.flipV });
                                else setFlipVertical((v) => !v);
                              }}
                              className={
                                'inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ' +
                                (selFlipV
                                  ? 'border-primary bg-primary/5 text-primary shadow-sm'
                                  : 'border-border bg-background text-muted-foreground hover:bg-muted/50')
                              }
                            >
                              ↕ Flip vertical
                            </button>
                          </div>
                        </div>

                        {/* ─── Crop (PDFCraft content_update crop fractions) — selection-bound ─── */}
                        <div className="py-4 border-b border-border/70">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Crop picture</div>
                          <div className="grid grid-cols-2 gap-2">
                            {([
                              { label: 'Left', value: selCrop.left, setKey: 'left' as const, other: selCrop.right },
                              { label: 'Bottom', value: selCrop.bottom, setKey: 'bottom' as const, other: selCrop.top },
                              { label: 'Right', value: selCrop.right, setKey: 'right' as const, other: selCrop.left },
                              { label: 'Top', value: selCrop.top, setKey: 'top' as const, other: selCrop.bottom },
                            ]).map((side) => (
                              <div key={side.label} className="flex items-center justify-between gap-2">
                                <span className="text-[10px] text-muted-foreground">{side.label}</span>
                                <Input
                                  type="number"
                                  min={0}
                                  max={Math.max(0, 95 - side.other)}
                                  value={Math.round(side.value * 100)}
                                  onChange={(e) => {
                                    const n = parseInt(e.target.value, 10);
                                    if (isNaN(n)) return;
                                    const clampedPct = Math.max(0, Math.min(95, Math.min(n, 95 - side.other)));
                                    if (selectedPl) {
                                      updatePlacement(selectedPl.id, { crop: { ...selectedPl.crop, [side.setKey]: clampedPct / 100 } });
                                    } else if (side.setKey === 'left') setCropLeftPct(clampedPct);
                                    else if (side.setKey === 'bottom') setCropBottomPct(clampedPct);
                                    else if (side.setKey === 'right') setCropRightPct(clampedPct);
                                    else setCropTopPct(clampedPct);
                                  }}
                                  className="w-20 text-sm h-8"
                                  aria-label={`Crop ${side.label.toLowerCase()} side in percent`}
                                />
                              </div>
                            ))}
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-1">Opposite sides trim at most 95%.</p>
                        </div>

                        {/* Place on */}
                        <div className="py-4 border-b border-border/70">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Place on</div>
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
                              ? 'Placing on page ' + pageNum
                              : 'Placing on all ' + (numPages || 0) + ' pages'}
                          </p>
                        </div>

                        {/* Placements list */}
                        {placements.length > 0 && (
                          <div className="py-4 border-b border-border/70">
                            <div className="flex items-center justify-between">
                              <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Placements</div>
                              <span className="text-[11px] font-bold text-primary tabular-nums">{placements.length} total</span>
                            </div>
                            <div className="mt-2 space-y-1.5 max-h-44 overflow-y-auto pr-1">
                              {pagePlacements.length === 0 && (
                                <p className="text-[11px] text-muted-foreground">No placements on this page.</p>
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

                      </div>
                    }
                  />
                  {/* Mobile-only drawer controls — siblings of the workspace so the
                      fixed-position buttons are never caught by the drawer transform. */}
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
                </div>
              </div>
            )}
          </div>
        </section>

        {!originalFile && (
          <>
            {/* SECTION: FEATURES — unified ToolLanding kit (grid had no h2; titled per the unified "The Best Free ..." convention) */}
            <FeatureList title="The Best Free Add Image to PDF Tool" features={FEATURE_CARDS} band="light" />

            {/* SECTION: HOW IT WORKS — unified ToolLanding kit */}
            <HowItWorksSteps title="Three Steps to a PDF with Images" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

            {/* SECTION: USE CASES — unified ToolLanding kit */}
            <UseCaseList title="Who Adds Images to PDFs?" useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
          </>
        )}

        {/* SECTION: FAQ — unified ToolLanding kit */}
        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Add Images to Your PDF?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Logos, photos, stamps, and signatures — placed exactly where you click.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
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
