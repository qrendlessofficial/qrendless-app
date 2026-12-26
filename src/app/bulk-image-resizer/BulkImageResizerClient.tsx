'use client';

import { IMAGE_MAX_FILE_BYTES } from '@/lib/image-size-guard';
import { useState, useCallback, useRef, useEffect, useMemo, useLayoutEffect } from 'react';
import dynamic from 'next/dynamic';
import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import ContentPageShell from '@/components/shared/ContentPageShell';
import ImageToolNavRail from '@/components/shared/ImageToolNavRail';
import {
  getImageDashboard,
  IMAGE_DASH_EVENT,
  markDashboardEntry,
  resolveDashboardArrival,
  setImageDashboard,
} from '@/lib/image-dashboard';
import { useAdoptImageHandoff } from '@/lib/image-handoff';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import {
  Loader2,
  Upload,
  Settings2,
  Zap,
  Shield,
  Package,
  ShoppingCart,
  Building2,
  Smartphone,
  Users,
  Boxes,
  ArrowRight,
  ArrowLeft,
  Archive,
  Image as ImageIcon,
  AlertCircle,
  X,
  Trash2,
  Globe,
  FileImage,
  Maximize,
  ClipboardPaste,
  Crop,
  SlidersHorizontal,
  Grid3x3,
  Sun,
  Contrast,
  Droplets,
  RefreshCw,
  Lock,
  FlipHorizontal,
  FlipVertical,
  RotateCcw,
  RotateCw,
  ZoomIn,
} from '@/components/shared/sprite-icons';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList, RelatedToolGrid } from '@/components/shared/ToolLanding';
import { DEFAULT_RELATED_TOOLS } from '@/components/shared/ImageToolShell';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

// ─── Types ──────────────────────────────────────────────────────────────────
interface UploadedImage {
  id: string;
  file: File;
  url: string; // object URL for thumbnail
  origWidth: number;
  origHeight: number;
  origSize: number; // bytes
}

interface ProcessedImage {
  id: string;
  sourceId: string;
  name: string;
  url: string; // object URL for preview
  width: number;
  height: number;
  size: number;
  origWidth: number;
  origHeight: number;
  origSize: number;
}

interface FailedImage {
  id: string;
  name: string;
  message: string;
}

type EditMode = 'resize' | 'crop' | 'adjust' | 'presets';
type OutputFormat = 'original' | 'png' | 'jpg' | 'webp' | 'pdf' | 'bmp';

interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

// ─── Output format maps — same-to-same as the Image Resizer sidebar ─────────
const FORMAT_LABELS: Record<OutputFormat, string> = {
  png: 'PNG',
  jpg: 'JPG',
  webp: 'WebP',
  pdf: 'PDF',
  bmp: 'BMP',
  original: 'Original',
};

const FORMAT_DESCRIPTIONS: Record<OutputFormat, string> = {
  png: 'Lossless + transparency',
  jpg: 'Best for photos · smallest size',
  webp: 'Modern · smallest file',
  pdf: 'Document',
  bmp: 'Uncompressed',
  original: 'Keep original format',
};

// Short sub-labels for the Output Format boxes
const OUTPUT_FORMAT_SHORT: Record<OutputFormat, string> = {
  original: 'Keep source',
  png: 'Lossless',
  jpg: 'Smallest',
  webp: 'Modern',
  pdf: 'Document',
  bmp: 'Archive',
};

// Resolve the export mime + extension for an output format.
// 'original' keeps each file's OWN format (JPG stays JPG, PNG stays PNG,
// WebP stays WebP) — no format change unless the user picks one on purpose.
// GIF/BMP/unknown → PNG fallback (the canvas cannot encode GIF).
function mimeFor(file: File, format: OutputFormat): { mime: string; ext: string } {
  switch (format) {
    case 'png': return { mime: 'image/png', ext: 'png' };
    case 'jpg': return { mime: 'image/jpeg', ext: 'jpg' };
    case 'webp': return { mime: 'image/webp', ext: 'webp' };
    case 'bmp': return { mime: 'image/bmp', ext: 'bmp' };
    case 'pdf': return { mime: 'application/pdf', ext: 'pdf' };
    case 'original': {
      const t = file.type;
      if (t === 'image/jpeg') return { mime: 'image/jpeg', ext: 'jpg' };
      if (t === 'image/webp') return { mime: 'image/webp', ext: 'webp' };
      if (t === 'image/png') return { mime: 'image/png', ext: 'png' };
      return { mime: 'image/png', ext: 'png' };
    }
  }
}

// ─── Unit conversion (px ↔ cm / mm / inch) — same-to-same as Image Resizer ──
// Internal targetWidth/targetHeight always stay in PIXELS; only the displayed
// values in the width/height inputs change based on the selected unit.
const PX_PER_INCH = 96; // CSS standard at 96 DPI
const PX_PER_CM = PX_PER_INCH / 2.54; // ≈37.8
const PX_PER_MM = PX_PER_INCH / 25.4; // ≈3.78

function toPixels(value: number, unit: string): number {
  switch (unit) {
    case 'cm': return Math.round(value * PX_PER_CM);
    case 'mm': return Math.round(value * PX_PER_MM);
    case 'in': return Math.round(value * PX_PER_INCH);
    default: return Math.round(value); // px
  }
}

function fromPixels(px: number, unit: string): number {
  switch (unit) {
    case 'cm': return Math.round((px / PX_PER_CM) * 100) / 100;
    case 'mm': return Math.round((px / PX_PER_MM) * 100) / 100;
    case 'in': return Math.round((px / PX_PER_INCH) * 100) / 100;
    default: return Math.round(px); // px
  }
}

// ─── Preset sizes — same-to-same list as the Image Resizer Presets mode ──────
// Basic ratios + social media / web preset sizes. Each preset size carries
// presetW/presetH so one tap sets both target dimensions for every image.
const CROP_ASPECTS: { key: string; label: string; name: string; desc: string; ratio: number | null; presetW?: number; presetH?: number }[] = [
  // ── Basic ratios (not covered by presets) ──
  { key: 'free', label: 'Free', name: 'Free', desc: 'Any size', ratio: null },
  { key: '4-3', label: '4:3', name: '4:3 Classic', desc: '4:3 ratio', ratio: 4 / 3 },
  { key: '2-3', label: '2:3', name: '2:3 Portrait', desc: '2:3 ratio', ratio: 2 / 3 },
  // ── Social media / web preset sizes (each sets aspect + target dimensions) ──
  { key: 'ig-post', label: '1:1', name: 'Instagram Post', desc: '1080×1080', ratio: 1, presetW: 1080, presetH: 1080 },
  { key: 'ig-story', label: '9:16', name: 'Instagram Story', desc: '1080×1920', ratio: 9 / 16, presetW: 1080, presetH: 1920 },
  { key: 'avatar', label: '1:1', name: 'Avatar', desc: '400×400', ratio: 1, presetW: 400, presetH: 400 },
  { key: 'fb-post', label: '1.9:1', name: 'Facebook Post', desc: '1200×630', ratio: 1200 / 630, presetW: 1200, presetH: 630 },
  { key: 'fb-cover', label: '2.6:1', name: 'Facebook Cover', desc: '828×315', ratio: 828 / 315, presetW: 828, presetH: 315 },
  { key: 'tw-post', label: '16:9', name: 'Twitter Post', desc: '1200×675', ratio: 16 / 9, presetW: 1200, presetH: 675 },
  { key: 'tw-header', label: '3:1', name: 'Twitter Header', desc: '1500×500', ratio: 1500 / 500, presetW: 1500, presetH: 500 },
  { key: 'li-post', label: '1.9:1', name: 'LinkedIn Post', desc: '1200×627', ratio: 1200 / 627, presetW: 1200, presetH: 627 },
  { key: 'li-cover', label: '4:1', name: 'LinkedIn Cover', desc: '1584×396', ratio: 1584 / 396, presetW: 1584, presetH: 396 },
  { key: 'web-hero', label: '16:9', name: 'Web Hero', desc: '1920×1080', ratio: 16 / 9, presetW: 1920, presetH: 1080 },
  { key: 'web-thumb', label: '16:9', name: 'Web Thumbnail', desc: '640×360', ratio: 16 / 9, presetW: 640, presetH: 360 },
  { key: 'email', label: '3:2', name: 'Email', desc: '600×400', ratio: 3 / 2, presetW: 600, presetH: 400 },
];

function aspectRatioFor(key: string): number | null {
  const entry = CROP_ASPECTS.find((a) => a.key === key);
  return entry ? entry.ratio : null;
}

// ─── Marketing data ──────────────────────────────────────────────────────────
const FEATURE_CARDS = [
  {
    icon: Zap,
    title: 'Instant Bulk Resize',
    desc: 'Drop 10, 50, or 200 images and resize them all at once in seconds. Every image is processed on an HTML5 canvas — no server round-trip, no waiting in a queue.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Archive,
    title: 'Download as ZIP',
    desc: 'All resized images are bundled into a single ZIP archive by JSZip and saved in one click. No manual download of 50 files — one click, one ZIP, done.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Settings2,
    title: 'Exact Sizes & Presets',
    desc: 'Resize by exact width and height in pixels (or cm / mm / inch), or tap a preset box — Instagram, Facebook, web hero and more. Maintain aspect ratio to scale proportionally.',
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: FileImage,
    title: 'PNG · JPG · WebP',
    desc: 'Output to any of three formats. Tune JPG and WebP quality from 50% to 100% to balance file size against sharpness. PNG keeps full transparency.',
    color: 'from-teal-600 to-teal-500',
  },
];

const HOW_IT_WORKS = [
  {
    icon: Upload,
    title: '1. Add Your Images',
    desc: 'Click the drop zone, drag and drop many files in, or paste from your clipboard. Thumbnails, filenames, and original dimensions appear instantly in the list below.',
  },
  {
    icon: Settings2,
    title: '2. Set Resize Options',
    desc: 'Pick the Tool Mode, enter a target width (or keep aspect ratio), and tap a preset box for instant sizes. Choose Original, PNG, JPG, WebP, PDF, or BMP output. Drag the quality slider for JPG / WebP.',
  },
  {
    icon: Archive,
    title: '3. Process & Download ZIP',
    desc: 'Click Process. Watch the progress bar move image by image. See before / after dimensions and file sizes. Download all resized images as a single ZIP archive.',
  },
];

const USE_CASES = [
  { icon: ShoppingCart, name: 'E-commerce Catalogs', desc: 'Resize 100 product photos to 800×800 for your shop. Drop the whole folder, set 800px width, Process & ZIP — every photo ready for upload.' },
  { icon: Package, name: 'Blog & CMS Images', desc: 'Bulk-resize article images to 1200px wide before publishing. Keeps page weight low, layout consistent, and Core Web Vitals fast.' },
  { icon: Building2, name: 'Real Estate Listings', desc: 'Resize 50 listing photos to a uniform 1600×1200 for the MLS. Maintain aspect ratio, output as quality-85 JPG, download one ZIP.' },
  { icon: Smartphone, name: 'App & Web Thumbnails', desc: 'Generate thumbnails at 200×200 from full-size photos. The Avatar preset box gives a quick 400×400 set without doing the math.' },
  { icon: Users, name: 'School & Event Photos', desc: 'Batch resize class photos or event galleries to 1024px before uploading to a shared drive — saves bandwidth and storage space.' },
  { icon: Boxes, name: 'Email & Messaging', desc: 'Shrink oversized camera photos to a friendly size before emailing or sharing. Quality-70 WebP keeps them sharp but small enough to send.' },
];

const FAQ_ITEMS = [
  {
    q: 'Is the bulk image resizer free?',
    a: 'Yes. No signup, no API key, no watermark. Resize as many images as you want in one batch — 10, 50, 200 — all for free, all in your browser.',
  },
  {
    q: 'How many images can I resize at once?',
    a: 'The tool processes as many images as your browser can hold in memory. For best performance, keep batches under ~200 images. Each image is resized on an HTML5 canvas, then bundled into a single ZIP you download in one click.',
  },
  {
    q: 'What image formats can I resize in bulk?',
    a: 'You can upload JPG, PNG, WebP, GIF, and BMP files. For output, pick Original (keeps each image\'s own format), PNG, JPG, WebP, PDF, or BMP. The tool resizes every image to the same settings and bundles them into one ZIP archive.',
  },
  {
    q: 'Are there preset sizes for social media?',
    a: 'Yes. Open the Presets mode and tap any box to instantly set the size for every image: Instagram Post (1080×1080), Instagram Story (1080×1920), Facebook Post (1200×630), Facebook Cover (828×315), Twitter Post (1200×675), Twitter Header (1500×500), LinkedIn Post, LinkedIn Cover, Web Hero (1920×1080), Web Thumbnail (640×360), Email (600×400), or Avatar (400×400).',
  },
  {
    q: 'Does the tool maintain aspect ratio?',
    a: 'Yes. Toggle Maintain Aspect Ratio on, and the tool locks the width-to-height ratio per image. Enter a target width and each image gets that width with the height auto-computed from its own aspect ratio. Turn it off to stretch all images to exact width × height.',
  },
  {
    q: 'Is my data safe?',
    a: 'Yes. Every image is resized 100% in your browser via the HTML5 Canvas API. No image is uploaded to any server. The ZIP is generated client-side with JSZip. Your photos stay private on your device.',
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function loadImageFromFile(file: File): Promise<{ img: HTMLImageElement; url: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to decode image'));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Canvas toBlob returned null'));
      },
      type,
      quality,
    );
  });
}

// ─── Output safety caps ──────────────────────────────────────────────────
// A 20000px input at 200% scale would create a 40000px canvas and freeze or
// OOM-kill the tab. Any scaled output larger than these caps is refused
// BEFORE any decode/canvas work and reported as a per-file failure instead.
const MAX_OUTPUT_DIM = 8192; // no output side may exceed 8192px
const MAX_OUTPUT_PIXELS = 40_000_000; // ~40 MP total budget per output image

let idCounter = 0;
function nextId(): string {
  idCounter += 1;
  return `ir-${Date.now().toString(36)}-${idCounter}`;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function BulkImageResizerClient() {
  // ── Upload state ──
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Resize settings (sidebar copied A-to-Z from the Image Resizer) ──
  // 4-way tool mode: Resize (dimensions) / Crop / Adjust / Presets.
  const [editMode, setEditMode] = useState<EditMode>('resize');
  const [targetWidth, setTargetWidth] = useState<number>(800);
  const [targetHeight, setTargetHeight] = useState<number>(600);
  // Display unit for width/height inputs (internal targets stay in PIXELS)
  const [unit, setUnit] = useState<'px' | 'cm' | 'mm' | 'in'>('px');
  const [maintainAspect, setMaintainAspect] = useState<boolean>(true);
  const [lockDimension, setLockDimension] = useState<'width' | 'height'>('width');
  // Transform (all images): rotate in 90° steps + mirror toggles
  const [rotation, setRotation] = useState<number>(0);
  const [spinCw, setSpinCw] = useState<number>(0);
  const [spinCcw, setSpinCcw] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);
  // Adjust (all images): CSS-filter equivalents applied on export
  const [brightness, setBrightness] = useState<number>(0);
  const [contrast, setContrast] = useState<number>(0);
  const [saturation, setSaturation] = useState<number>(0);
  // Crop: one rect (px, first-image coordinates) applied to every image,
  // clamped per image; 'free' = no ratio lock.
  const [cropAspect, setCropAspect] = useState<string>('free');
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, width: 0, height: 0 });
  // Default "Original" — every image downloads in its own format, no silent
  // format change. PNG/JPG/WebP/PDF/BMP convert only when the user picks them.
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('original');
  // Quality slider — JPG/WebP only (default 92 = visually lossless resizing).
  const [quality, setQuality] = useState<number>(92);
  // Preview zoom (1x–10x) — zooms the enlarged single-image view.
  const [zoom, setZoom] = useState<number>(1);

  // ── Preview selection (grid ↔ single enlarged view) ──
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // ── Processing state ──
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number }>({ current: 0, total: 0 });
  const [results, setResults] = useState<ProcessedImage[]>([]);
  const [zipUrl, setZipUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failures, setFailures] = useState<FailedImage[]>([]);

  // ── Cancel flag for a running batch (cooperative abort between images) ──
  const cancelProcessingRef = useRef(false);

  // ── Track object URLs we create so we can revoke them on cleanup ──
  const objectUrlsRef = useRef<Set<string>>(new Set());

  // ── Add files (shared by click + drag + paste) ──
  const addFiles = useCallback((fileList: FileList | File[] | null) => {
    if (!fileList) return;
    const all = Array.from(fileList);
    const incoming = all.filter(
      (f) => f.type.startsWith('image/') && f.size <= IMAGE_MAX_FILE_BYTES
    );
    const sizeSkipped = all.filter(
      (f) => f.type.startsWith('image/') && f.size > IMAGE_MAX_FILE_BYTES
    );
    const typeSkipped = all.filter(
      (f) => !f.type.startsWith('image/')
    );
    // NO SILENT DROPS — every skipped file is reported (wrong type and/or
    // over the per-image size limit).
    const msgs: string[] = [];
    if (sizeSkipped.length > 0) {
      msgs.push(`${sizeSkipped.length} image${sizeSkipped.length === 1 ? ' was' : 's were'} skipped — over the 50 MB per-image limit (largest: ${sizeSkipped[0].name}).`);
    }
    if (typeSkipped.length > 0) {
      msgs.push(`${typeSkipped.length} file${typeSkipped.length === 1 ? ' was' : 's were'} skipped — not an image (${typeSkipped[0].name}).`);
    }
    if (incoming.length === 0) {
      if (msgs.length > 0) setError(msgs.join(' '));
      return;
    }
    setError(msgs.length > 0 ? msgs.join(' ') : null);

    void Promise.all(
      incoming.map(
        (file): Promise<UploadedImage | null> =>
          new Promise((resolve) => {
            const url = URL.createObjectURL(file);
            objectUrlsRef.current.add(url);
            const img = new Image();
            img.onload = () => {
              resolve({
                id: nextId(),
                file,
                url,
                origWidth: img.naturalWidth || img.width,
                origHeight: img.naturalHeight || img.height,
                origSize: file.size,
              });
            };
            img.onerror = () => {
              URL.revokeObjectURL(url);
              objectUrlsRef.current.delete(url);
              resolve(null);
            };
            img.src = url;
          }),
      ),
    ).then((resolved) => {
      const ok = resolved.filter((x): x is UploadedImage => x !== null);
      if (ok.length === 0) {
        setError('No valid images were found in the selection.');
        return;
      }
      setImages((prev) => [...prev, ...ok]);
    });
  }, []);
  // Dashboard carry-over: adopt an image the user brought from another image
  // tool (arrived via the sidebar rail — imgDash flag set) into the bulk list.
  useAdoptImageHandoff((file) => addFiles([file]));

  // ── File input change ──
  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      addFiles(e.target.files);
      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    [addFiles],
  );

  // ── Drag-drop ──
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }, []);
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setDragOver(false);
      addFiles(e.dataTransfer.files);
    },
    [addFiles],
  );

  // ── Paste (window-level, only when there are images in clipboard) ──
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const data = e.clipboardData;
      if (!data) return;
      const files: File[] = [];
      for (let i = 0; i < data.items.length; i += 1) {
        const it = data.items[i];
        if (it.kind === 'file') {
          const f = it.getAsFile();
          if (f && f.type.startsWith('image/')) files.push(f);
        }
      }
      if (files.length > 0) {
        e.preventDefault();
        addFiles(files);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [addFiles]);

  // ── Cleanup all object URLs on unmount ──
  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  // ── Remove one image from the list ──
  const removeImage = useCallback((id: string) => {
    setSelectedId((sel) => (sel === id ? null : sel));
    setImages((prev) => {
      const target = prev.find((x) => x.id === id);
      if (target) {
        URL.revokeObjectURL(target.url);
        objectUrlsRef.current.delete(target.url);
      }
      return prev.filter((x) => x.id !== id);
    });
  }, []);

  // ── Clear all images ──
  const clearAll = useCallback(() => {
    setSelectedId(null);
    setImages((prev) => {
      prev.forEach((x) => {
        URL.revokeObjectURL(x.url);
        objectUrlsRef.current.delete(x.url);
      });
      return [];
    });
    setResults((prev) => {
      prev.forEach((r) => {
        URL.revokeObjectURL(r.url);
        objectUrlsRef.current.delete(r.url);
      });
      return [];
    });
    if (zipUrl) {
      URL.revokeObjectURL(zipUrl);
      objectUrlsRef.current.delete(zipUrl);
      setZipUrl(null);
    }
    setError(null);
    setFailures([]);
    setProgress({ current: 0, total: 0 });
  }, [zipUrl]);

  // ── Edit width / height (with maintain-aspect lock) ──
  const onWidthChange = useCallback(
    (val: number) => {
      setTargetWidth(val);
      if (maintainAspect) setLockDimension('width');
    },
    [maintainAspect],
  );
  const onHeightChange = useCallback(
    (val: number) => {
      setTargetHeight(val);
      if (maintainAspect) setLockDimension('height');
    },
    [maintainAspect],
  );

  // ── Transform handlers — PDF-rotator-style stacked 90° turns + mirrors ──
  const handleRotateLeft = useCallback(() => {
    setRotation((r) => (r - 90 + 360) % 360);
    setSpinCcw((s) => s - 90);
  }, []);
  const handleRotateRight = useCallback(() => {
    setRotation((r) => (r + 90) % 360);
    setSpinCw((s) => s + 90);
  }, []);
  const toggleFlipH = useCallback(() => setFlipH((v) => !v), []);
  const toggleFlipV = useCallback(() => setFlipV((v) => !v), []);

  // ── Crop helpers — centered default rect at 80% of the FIRST image,
  //    same-to-same math as the Image Resizer's computeDefaultCrop ──
  const computeDefaultCrop = useCallback((dims: { width: number; height: number }, aspectKey: string): CropRect => {
    let w = Math.round(dims.width * 0.8);
    let h = Math.round(dims.height * 0.8);
    const ratio = aspectRatioFor(aspectKey);
    if (ratio) {
      if (w / h > ratio) w = Math.round(h * ratio);
      else h = Math.round(w / ratio);
    }
    w = Math.max(10, Math.min(dims.width, w));
    h = Math.max(10, Math.min(dims.height, h));
    const x = Math.max(0, Math.round((dims.width - w) / 2));
    const y = Math.max(0, Math.round((dims.height - h) / 2));
    return { x, y, width: w, height: h };
  }, []);

  const resetCrop = useCallback(() => {
    if (images.length === 0) return;
    setCrop(computeDefaultCrop({ width: images[0].origWidth, height: images[0].origHeight }, cropAspect));
  }, [images, cropAspect, computeDefaultCrop]);

  // Initialize the crop rect when entering Crop mode or changing its ratio
  useEffect(() => {
    if (editMode !== 'crop') return;
    if (images.length === 0) return;
    if (crop.width > 0) return; // keep the user's existing rect
    setCrop(computeDefaultCrop({ width: images[0].origWidth, height: images[0].origHeight }, cropAspect));
  }, [editMode, images, cropAspect, computeDefaultCrop, crop.width]);

  // ── Total uploaded bytes & dimensions ──
  const totals = useMemo(() => {
    const bytes = images.reduce((s, i) => s + i.origSize, 0);
    const minW = images.length ? Math.min(...images.map((i) => i.origWidth)) : 0;
    const maxW = images.length ? Math.max(...images.map((i) => i.origWidth)) : 0;
    const minH = images.length ? Math.min(...images.map((i) => i.origHeight)) : 0;
    const maxH = images.length ? Math.max(...images.map((i) => i.origHeight)) : 0;
    return { bytes, minW, maxW, minH, maxH };
  }, [images]);

  const totalSaved = useMemo(() => {
    if (results.length === 0) return 0;
    const before = results.reduce((s, r) => s + r.origSize, 0);
    const after = results.reduce((s, r) => s + r.size, 0);
    return before - after;
  }, [results]);

  // ── Compute target dims for a given image (for display + processing) ──
  // Crop-aware: when a crop rect is active the aspect comes from the CLAMPED
  // crop region; rotation then swaps the output sides for 90°/270° turns.
  const computeDims = useCallback(
    (img: { origWidth: number; origHeight: number }): { w: number; h: number } => {
      const { origWidth: ow, origHeight: oh } = img;
      // Source region = clamped crop (or the full image when no crop).
      let sw = ow;
      let sh = oh;
      if (crop.width >= 10 && crop.height >= 10) {
        const cx = Math.max(0, Math.min(crop.x, ow - 10));
        const cy = Math.max(0, Math.min(crop.y, oh - 10));
        const cw = Math.max(10, Math.min(crop.width, ow - cx));
        const ch = Math.max(10, Math.min(crop.height, oh - cy));
        sw = cw;
        sh = ch;
      }
      let w: number;
      let h: number;
      if (maintainAspect) {
        if (lockDimension === 'width' && targetWidth > 0) {
          w = targetWidth;
          h = Math.max(1, Math.round((targetWidth * sh) / sw));
        } else if (lockDimension === 'height' && targetHeight > 0) {
          h = targetHeight;
          w = Math.max(1, Math.round((targetHeight * sw) / sh));
        } else {
          w = targetWidth > 0 ? targetWidth : sw;
          h = targetHeight > 0 ? targetHeight : sh;
        }
      } else {
        w = targetWidth > 0 ? targetWidth : sw;
        h = targetHeight > 0 ? targetHeight : sh;
      }
      // 90°/270° rotation swaps the output sides.
      if (rotation === 90 || rotation === 270) {
        return { w: h, h: w };
      }
      return { w, h };
    },
    [maintainAspect, lockDimension, targetWidth, targetHeight, rotation, crop],
  );

  // ── The big one: process + zip ──
  const handleProcessAndZip = useCallback(async () => {
    if (images.length === 0) {
      setError('Add at least one image first.');
      return;
    }
    setError(null);
    setFailures([]);
    cancelProcessingRef.current = false;
    setProcessing(true);
    setProgress({ current: 0, total: images.length });
    // Clean up previous results
    setResults((prev) => {
      prev.forEach((r) => {
        URL.revokeObjectURL(r.url);
        objectUrlsRef.current.delete(r.url);
      });
      return [];
    });
    if (zipUrl) {
      URL.revokeObjectURL(zipUrl);
      objectUrlsRef.current.delete(zipUrl);
      setZipUrl(null);
    }

    const zip = new JSZip();
    const usedNames = new Set<string>();
    const outResults: ProcessedImage[] = [];
    const outFailures: FailedImage[] = [];

    for (let i = 0; i < images.length; i += 1) {
      const up = images[i];
      // Output pixel-budget guard — checked BEFORE any decode/canvas work so a
      // gigantic output can never freeze or OOM the tab. Reported per-file.
      const { w: outW, h: outH } = computeDims(up);
      if (outW > MAX_OUTPUT_DIM || outH > MAX_OUTPUT_DIM || outW * outH > MAX_OUTPUT_PIXELS) {
        outFailures.push({
          id: `${up.id}-f`,
          name: up.file.name,
          message: `Output too large: ${outW}×${outH} — reduce scale or dimensions`,
        });
      } else {
        try {
          // Resolve the export mime per file — 'original' keeps each file's
          // own format (no silent format change).
          const { mime, ext } = mimeFor(up.file, outputFormat);
          const { img, url } = await loadImageFromFile(up.file);
          try {
            // Source region = clamped crop (or the full image when no crop).
            // The crop rect is defined in FIRST-image pixels and clamped to
            // each image's own bounds — real crop, no silent stretching.
            let sx = 0;
            let sy = 0;
            let sw = img.naturalWidth;
            let sh = img.naturalHeight;
            if (crop.width >= 10 && crop.height >= 10) {
              sx = Math.max(0, Math.min(crop.x, sw - 10));
              sy = Math.max(0, Math.min(crop.y, sh - 10));
              sw = Math.max(10, Math.min(crop.width, img.naturalWidth - sx));
              sh = Math.max(10, Math.min(crop.height, img.naturalHeight - sy));
            }
            const canvas = document.createElement('canvas');
            canvas.width = outW;
            canvas.height = outH;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Canvas 2D context unavailable in this browser.');
            // JPG/BMP/PDF data needs a solid background (no transparency).
            const needsBg = mime === 'image/jpeg' || mime === 'image/bmp' || mime === 'application/pdf' ||
              (outputFormat === 'original' && (up.file.type === 'image/jpeg' || up.file.type === 'image/bmp'));
            if (needsBg) {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, outW, outH);
            }
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            // Adjustments — same CSS-filter math as the Image Resizer.
            const filterStr = (brightness !== 0 || contrast !== 0 || saturation !== 0)
              ? `brightness(${1 + brightness / 100}) contrast(${1 + contrast / 100}) saturate(${1 + saturation / 100})`
              : 'none';
            // Transform: translate to canvas center, rotate, mirror, draw the
            // (cropped) source scaled to the target box.
            ctx.save();
            ctx.translate(outW / 2, outH / 2);
            ctx.rotate((rotation * Math.PI) / 180);
            if (flipH) ctx.scale(-1, 1);
            if (flipV) ctx.scale(1, -1);
            if (filterStr !== 'none') ctx.filter = filterStr;
            // Pre-rotation draw box: swap target sides for 90°/270° turns.
            const drawW = rotation === 90 || rotation === 270 ? outH : outW;
            const drawH = rotation === 90 || rotation === 270 ? outW : outH;
            ctx.drawImage(img, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.restore();
            ctx.filter = 'none';

            let blob: Blob;
            if (mime === 'application/pdf') {
              // PDF output — one page per image, page sized to the image
              // (same-to-same as the Image Resizer's PDF export).
              const dataMime = 'image/jpeg';
              const dataUrl = canvas.toDataURL(dataMime, Math.min(1, Math.max(0.5, quality / 100)));
              const orientation = outW >= outH ? 'landscape' : 'portrait';
              const pdf = new jsPDF({ orientation, unit: 'px', format: [outW, outH], compress: true });
              pdf.addImage(dataUrl, 'JPEG', 0, 0, outW, outH, undefined, 'FAST');
              blob = pdf.output('blob');
            } else {
              try {
                blob = await canvasToBlob(canvas, mime, quality / 100);
              } catch {
                // BMP fallback — some browsers cannot encode image/bmp.
                if (mime === 'image/bmp') {
                  blob = await canvasToBlob(canvas, 'image/png', quality / 100);
                  // Dedupe the PNG fallback name against usedNames — JSZip
                  // silently REPLACES same-named entries, so a raw name could
                  // overwrite another result and lose a file from the ZIP.
                  const pngBase = up.file.name.replace(/\.[^/.]+$/, '') || `image-${i + 1}`;
                  let pngName = `${pngBase}_${outW}x${outH}.png`;
                  let pn = 1;
                  while (usedNames.has(pngName)) {
                    pn += 1;
                    pngName = `${pngBase}_${outW}x${outH}_${pn}.png`;
                  }
                  usedNames.add(pngName);
                  const pngUrl = URL.createObjectURL(blob);
                  objectUrlsRef.current.add(pngUrl);
                  zip.file(pngName, blob);
                  // Count it as a processed result so the results list, the
                  // ZIP file count, and the saved-bytes math all match.
                  outResults.push({
                    id: `${up.id}-bmp`,
                    sourceId: up.id,
                    name: pngName,
                    url: pngUrl,
                    width: outW,
                    height: outH,
                    size: blob.size,
                    origWidth: up.origWidth,
                    origHeight: up.origHeight,
                    origSize: up.origSize,
                  });
                  outFailures.push({
                    id: `${up.id}-bmpf`,
                    name: up.file.name,
                    message: 'Browser cannot encode BMP — this image was saved as PNG instead.',
                  });
                  setProgress({ current: i + 1, total: images.length });
                  await new Promise<void>((resolve) => setTimeout(resolve, 0));
                  continue;
                }
                throw new Error('Conversion failed');
              }
            }
            const resultUrl = URL.createObjectURL(blob);
            objectUrlsRef.current.add(resultUrl);

            const baseName = up.file.name.replace(/\.[^/.]+$/, '') || `image-${i + 1}`;
            let name = `${baseName}_${outW}x${outH}.${ext}`;
            let n = 1;
            while (usedNames.has(name)) {
              n += 1;
              name = `${baseName}_${outW}x${outH}_${n}.${ext}`;
            }
            usedNames.add(name);
            zip.file(name, blob);

            outResults.push({
              id: `${up.id}-r`,
              sourceId: up.id,
              name,
              url: resultUrl,
              width: outW,
              height: outH,
              size: blob.size,
              origWidth: up.origWidth,
              origHeight: up.origHeight,
              origSize: up.origSize,
            });
          } finally {
            // Always release the decode URL, even if canvas/encoding threw.
            URL.revokeObjectURL(url);
          }
        } catch (err) {
          // Skip this image but keep going — surface the reason per file
          // (badge in the results list) instead of failing silently.
          outFailures.push({
            id: `${up.id}-f`,
            name: up.file.name,
            message: err instanceof Error ? err.message : 'Failed to process this image.',
          });
        }
      }
      setProgress({ current: i + 1, total: images.length });
      // Yield to the event loop after EVERY image so the UI thread never
      // freezes for long during bulk processing (progress stays animated).
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      // Cooperative cancel — stop between images when the user taps Cancel.
      if (cancelProcessingRef.current) break;
    }

    setResults(outResults);
    setFailures(outFailures);

    if (outResults.length === 0) {
      const firstFail = outFailures[0];
      setError(
        cancelProcessingRef.current
          ? 'Batch canceled — no images were processed.'
          : firstFail
            ? `No images were resized — ${outFailures.length} of ${images.length} failed. Example: ${firstFail.name}: ${firstFail.message}`
            : 'No images could be resized. Check that your files are valid image formats (JPG, PNG, WebP, GIF, BMP).'
      );
      setProcessing(false);
      return;
    }

    if (cancelProcessingRef.current) {
      setError(
        `Batch canceled — ${outResults.length} of ${images.length} images processed. Download the partial ZIP below.`
      );
    } else if (outFailures.length > 0) {
      setError(
        `${outResults.length} processed · ${outFailures.length} failed — failed files were excluded from the ZIP.`
      );
    }

    try {
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const zUrl = URL.createObjectURL(zipBlob);
      objectUrlsRef.current.add(zUrl);
      setZipUrl(zUrl);
    } catch (e) {
      setError(e instanceof Error ? `ZIP creation failed: ${e.message}` : 'ZIP creation failed');
    }

    setProcessing(false);
  }, [images, outputFormat, quality, computeDims, zipUrl, crop, rotation, flipH, flipV, brightness, contrast, saturation]);

  // ── Download the ZIP (trigger a click on an <a>) ──
  const handleDownloadZip = useCallback(() => {
    if (!zipUrl) return;
    const a = document.createElement('a');
    a.href = zipUrl;
    a.download = `bulk-resized-${Date.now()}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [zipUrl]);

  // ── Cancel the running batch (checked between images in the loop) ──
  const handleCancelProcessing = useCallback(() => {
    cancelProcessingRef.current = true;
  }, []);

  // Enlarged preview target (grid ↔ single view)
  const selectedImage = useMemo(
    () => images.find((i) => i.id === selectedId) ?? null,
    [images, selectedId],
  );


  // ── Whether images have been uploaded — drives the split-view workspace layout ──
  const hasImages = images.length > 0;
  // ── Dashboard mode ('imgDash' sessionStorage flag — session-gated, same
  // rules as ImageToolShell): arriving via the nav rail keeps the dashboard
  // open with a SMALL "add images" upload box instead of the full landing.
  // Direct URL access / hub links / crawlers always render the landing
  // (stale flags cleared, SSR untouched).
  const [dashMode, setDashMode] = useState(false);
  const useDashSync = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
  useDashSync(() => {
    // Mount-time session resolution; event re-syncs read the flag only.
    const arrived = resolveDashboardArrival();
    const sync = () => {
      if (!hasImages) setDashMode(getImageDashboard());
    };
    if (!hasImages) setDashMode(arrived);
    window.addEventListener(IMAGE_DASH_EVENT, sync);
    return () => window.removeEventListener(IMAGE_DASH_EVENT, sync);
  }, [hasImages]);
  // A workspace with loaded images IS the dashboard: publish that state so
  // EVERY tool-switch affordance keeps the dashboard + carried files alive
  // (ImageToolShell parity — bulk adopts the carried file via addFiles).
  useEffect(() => {
    if (hasImages) {
      setImageDashboard(true);
      markDashboardEntry();
    }
  }, [hasImages]);

  // ── Mobile-only settings drawer — same-to-same pattern as ImageToolShell
  // (Settings pill → right drawer slides in; ✕ button or backdrop tap closes).
  // Desktop (md+) is untouched: all drawer CSS is scoped to max-width: 767px.
  const [settingsOpen, setSettingsOpen] = useState(false);
  const drawerRootRef = useRef<HTMLElement | null>(null);
  const drawerBackdropRef = useRef<HTMLDivElement | null>(null);
  const drawerCloseRef = useRef<HTMLButtonElement | null>(null);
  // Instant drawer response: flip the drawer DOM synchronously in the tap
  // frame (React's async commit must never delay the first paint).
  const openSettingsNow = () => {
    if (drawerRootRef.current) drawerRootRef.current.classList.add('drawer-open');
    if (drawerBackdropRef.current) drawerBackdropRef.current.style.display = 'block';
    if (drawerCloseRef.current) drawerCloseRef.current.style.display = 'inline-flex';
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerRootRef.current) drawerRootRef.current.classList.remove('drawer-open');
    if (drawerBackdropRef.current) drawerBackdropRef.current.style.display = 'none';
    if (drawerCloseRef.current) drawerCloseRef.current.style.display = 'none';
    setSettingsOpen(false);
  };
  // Auto-close whenever the workspace goes away (Back / clear / new upload)
  useEffect(() => {
    if (hasImages) return;
    if (drawerRootRef.current) drawerRootRef.current.classList.remove('drawer-open');
    if (drawerBackdropRef.current) drawerBackdropRef.current.style.display = 'none';
    if (drawerCloseRef.current) drawerCloseRef.current.style.display = 'none';
    setSettingsOpen(false);
  }, [hasImages]);

  return (
    <ContentPageShell>
      <div className={hasImages ? 'flex h-full flex-col overflow-hidden' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: UPLOAD + BULK TOOL
            (Hero + Stats Bar sections removed per premium-upload redesign —
             upload section with 'Resize Your Images Now' is now first.)
            ═══════════════════════════════════════════════════════════════════ */}
        {!hasImages && dashMode ? (
          /* ═══════════════════════════════════════════════════════════
              DASHBOARD MODE ('imgDash' — arrived via the nav rail): rail stays
              open + a SMALL "add images" upload box (PDF add-more-box parity).
              Same handlers/engine as the big dropzone — zero behavior change.
              ═══════════════════════════════════════════════════════════ */
          <div className="flex w-full flex-1 min-h-0" style={{ height: 'calc(100dvh - 57px)' }}>
            <ImageToolNavRail activeHref="/bulk-image-resizer/" />
            <section className="min-w-0 flex-1 overflow-y-auto bg-background" id="bulk-tool">
              <div className="px-4 py-6 sm:px-6 sm:py-8">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <Maximize className="h-5 w-5" />
                  </div>
                  <h1 className="text-xl font-bold tracking-[-0.025em] text-foreground sm:text-2xl">Resize Your Images Now</h1>
                </div>
                <div className="mx-auto w-full max-w-xl">
                  {error && (
                    <div className="mb-3 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/40 dark:bg-red-950/30 p-3">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">{error}</p>
                      </div>
                    </div>
                  )}
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                    className={`group relative cursor-pointer overflow-hidden rounded-xl border-2 px-6 py-10 text-center transition-colors duration-200 ${
                      dragOver
                        ? 'border-primary bg-primary/5 scale-[1.01]'
                        : 'border-dashed border-border bg-white dark:bg-card shadow-sm hover:border-primary/60'
                    }`}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    aria-label="Upload images: click, drag and drop, or paste from clipboard"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <div className={`inline-flex items-center justify-center rounded-xl border p-3.5 transition-transform duration-200 ${dragOver ? 'scale-110 border-primary bg-primary/10' : 'border-border bg-background group-hover:scale-105'}`}>
                      <ImageIcon className="h-7 w-7 text-signal" />
                    </div>
                    <h3 className="mt-3 mb-2 text-base font-bold leading-snug tracking-[-0.01em] text-foreground sm:text-lg">
                      {dragOver ? 'Drop your images here' : 'Click to upload, or drag & drop'}
                    </h3>
                    <p className="font-mono text-[11px] text-muted-foreground sm:text-xs">
                      PNG · JPEG · WebP · GIF · BMP · processed locally, never uploaded
                    </p>
                  </div>
                  <p className="mt-3 text-center text-[11px] text-muted-foreground">
                    Pick any tool from the sidebar — the dashboard stays open while you switch.
                  </p>
                </div>
              </div>
            </section>
          </div>
        ) : !hasImages && (
        <section className="bg-background scroll-mt-14" id="bulk-tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="mb-4 flex items-center gap-3.5 sm:mb-6">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground sm:h-11 sm:w-11">
                <Maximize className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-left text-2xl font-bold tracking-[-0.025em] text-foreground leading-[1.15] sm:text-3xl">
                  Resize Your Images Now
                </h1>
                <p className="mt-1 text-[13px] text-muted-foreground leading-relaxed">
                  Drop your images, pick a size, download. 100% in your browser.
                </p>
              </div>
            </div>

            <div className="w-full">
              {error && (
                <div className="mb-4 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/40 dark:bg-red-950/30 p-3">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">{error}</p>
                  </div>
                </div>
              )}

              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
                className={`group relative cursor-pointer overflow-hidden rounded-xl border-2 px-6 py-14 text-center transition-colors duration-200 sm:px-10 sm:py-16 ${
                  dragOver
                    ? 'border-primary bg-primary/5 scale-[1.01]'
                    : 'border-dashed border-border bg-white dark:bg-card shadow-sm hover:border-primary/60'
                }`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                aria-label="Upload images: click, drag and drop, or paste from clipboard"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />

                {/* Icon tile — soft surface, signal-orange line glyph */}
                <div className={`inline-flex items-center justify-center rounded-xl border p-4 transition-transform duration-200 ${dragOver ? 'scale-110 border-primary bg-primary/10' : 'border-border bg-background group-hover:scale-105'}`}>
                  <ImageIcon className="h-9 w-9 text-signal" />
                </div>

                <h3 className="mt-4 mb-2.5 text-xl font-bold leading-snug tracking-[-0.01em] text-foreground sm:text-2xl">
                  {dragOver ? 'Drop your images here' : 'Click to upload, or drag & drop'}
                </h3>
                <p className="font-mono text-xs text-muted-foreground sm:text-sm">
                  PNG · JPEG · WebP · GIF · BMP · processed locally, never uploaded
                </p>
              </div>
            </div>
          </div>
        </section>
        )}
        {hasImages && (
        <div className="flex w-full flex-1 min-h-0">
        <ImageToolNavRail activeHref="/bulk-image-resizer/" />
        <section ref={drawerRootRef} className={'img-settings-root relative flex-1 min-w-0 min-h-0 flex flex-col md:flex-row bg-background' + (settingsOpen ? ' drawer-open' : '')} id="bulk-tool">
            {/* Scoped style: mobile-only right-side settings drawer — identical
                pattern to ImageToolShell tools. Desktop (md+) ignores every
                rule below (all scoped inside the max-width media query). */}
            <style>{`
              @media (max-width: 767px) {
                .img-settings-root .img-settings-pane {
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
                .img-settings-root.drawer-open .img-settings-pane { transform: translateX(0) !important; }
                .img-settings-root .img-settings-scroll { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                .img-drawer-backdrop { animation: imgBackdropIn 0.15s ease both; will-change: opacity; }
              }
              @keyframes imgBackdropIn { from { opacity: 0; } to { opacity: 1; } }
            `}</style>
            {/* NOTE: no title/Back header above the preview (removed by design) —
                title + Back live only in the settings sidebar/drawer. */}
                  {/* ── LEFT PANE: thumbnail grid on gradient bg ── */}
                  <div
                    className="flex-1 md:min-h-0 flex flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to"
                    style={{ minHeight: '45vh' }}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                  >
                    {/* Decorative blobs */}
                    <div className="pointer-events-none absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
                    <div className="pointer-events-none absolute bottom-0 right-0 w-48 h-48 rounded-full bg-white/5 blur-3xl" aria-hidden="true" />

                    {/* Header — count + add more + clear all + hidden file input */}
                    <div className="shrink-0 relative z-10 px-3 sm:px-5 pt-3 pb-2 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/85">
                        <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" /> Uploaded
                        <span className="inline-flex items-center justify-center rounded-full bg-white/15 border border-white/20 px-2 py-0.5 text-[10px] text-white font-mono ml-1">
                          {images.length}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold text-white/90 bg-white/10 border border-white/20 hover:bg-white/20 transition-colors no-underline"
                          aria-label="Add more images"
                        >
                          <Upload className="h-3 w-3" aria-hidden="true" /> Add more
                        </button>
                        <button
                          type="button"
                          onClick={clearAll}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold text-white/80 hover:text-white hover:bg-white/10 transition-colors no-underline"
                          aria-label="Clear all images"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" /> Clear
                        </button>
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,.png,.jpg,.jpeg,.webp,.gif,.bmp"
                        multiple
                        onChange={handleFileChange}
                        className="hidden"
                        id="bulk-image-upload"
                      />
                    </div>

                    {/* Preview area — SAME-TO-SAME thumbnail grid as the PDF
                        Rotator: square white-card boxes (grid-cols-2/3/4),
                        per-image index badge + remove button, "Image N" label
                        under each box. Tap a box to enlarge it; the enlarged
                        view supports the sidebar's Preview Zoom slider. */}
                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 pt-0 relative z-10">
                      {selectedImage ? (
                        <div className="h-full flex flex-col items-center justify-center gap-3">
                          <div className="max-h-[42vh] md:max-h-[52vh] w-full flex items-center justify-center overflow-auto overscroll-contain rounded-md">
                            <img
                              src={selectedImage.url}
                              alt={selectedImage.file.name}
                              className="max-w-full max-h-[42vh] md:max-h-[52vh] object-contain shadow-2xl bg-white border border-slate-200 dark:border-slate-600"
                              style={{
                                transform: `scale(${zoom})`,
                                transition: 'transform 0.15s ease',
                                transformOrigin: 'center center',
                              }}
                              draggable={false}
                            />
                          </div>
                          <div className="text-center">
                            <p className="text-xs font-semibold text-white truncate max-w-[280px] mx-auto" title={selectedImage.file.name}>
                              {selectedImage.file.name}
                            </p>
                            <p className="text-[10px] text-white/60 font-mono mt-0.5">
                              {selectedImage.origWidth}×{selectedImage.origHeight} · {formatBytes(selectedImage.origSize)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => { setSelectedId(null); setZoom(1); }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-[11px] font-semibold text-white/90 bg-white/10 border border-white/20 hover:bg-white/20 transition-colors no-underline"
                            >
                              <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Back to grid
                            </button>
                            <button
                              type="button"
                              onClick={() => removeImage(selectedImage.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-[11px] font-semibold text-white/80 hover:text-white hover:bg-white/10 transition-colors no-underline"
                              aria-label="Remove this image"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" /> Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 flex-1 content-start">
                          {images.map((img, idx) => (
                            <button
                              key={img.id}
                              type="button"
                              onClick={() => { setSelectedId(img.id); setZoom(1); }}
                              title={`Preview ${img.file.name}`}
                              className="rounded-none bg-card dark:bg-slate-900 shadow-sm dark:shadow-md overflow-hidden border border-border dark:border-slate-700 flex flex-col text-left hover:border-primary/60 transition-colors"
                            >
                              <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                <img
                                  src={img.url}
                                  alt={img.file.name}
                                  className="max-w-full max-h-full object-contain pointer-events-none bg-white border border-slate-200 dark:border-slate-600 shadow-sm"
                                  draggable={false}
                                />
                                {/* Top-left: image number badge — same spot and
                                    style as the PDF Rotator's rotation badge. */}
                                <span className="absolute top-1 left-1 z-10 inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums shadow-sm">
                                  {idx + 1}
                                </span>
                                {/* Top-right: remove button */}
                                <span
                                  role="button"
                                  tabIndex={0}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeImage(img.id);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      removeImage(img.id);
                                    }
                                  }}
                                  aria-label={`Remove ${img.file.name}`}
                                  className="absolute top-1 right-1 z-10 inline-flex h-6 w-6 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 border border-border dark:border-slate-700 text-muted-foreground hover:text-red-600 hover:border-red-400 transition-colors"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </span>
                              </div>
                              <div className="px-2 pt-1 pb-1.5 text-center">
                                <p className="text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate" title={img.file.name}>
                                  {img.file.name}
                                </p>
                                <p className="text-[9px] text-slate-500 dark:text-slate-400 font-mono leading-tight">
                                  {img.origWidth}×{img.origHeight} · {formatBytes(img.origSize)}
                                </p>
                              </div>
                            </button>
                          ))}
                          {/* Add more — dashed tile, same box pattern as the PDF
                              tools' add-more tile; triggers the shared hidden
                              multi-file input */}
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="rounded-none border-2 border-dashed border-white/30 bg-white/5 hover:bg-white/10 hover:border-white/50 transition-colors text-white/70 hover:text-white flex flex-col text-left"
                            aria-label="Add more images"
                          >
                            <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                              <div className="flex flex-col items-center gap-1">
                                <Upload className="h-5 w-5" aria-hidden="true" />
                                <span className="text-[10px] font-semibold">Add more</span>
                              </div>
                            </div>
                            <div className="px-2 pt-1 pb-1.5 text-center">
                              <p className="text-[11px] font-medium text-transparent select-none">.</p>
                              <p className="text-[9px] text-transparent select-none">.</p>
                            </div>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Info bar — count + total + dim range */}
                    <div className="shrink-0 relative z-10 px-3 sm:px-5 pb-3">
                      <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] sm:text-xs">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-white/85">
                          {images.length} image{images.length === 1 ? '' : 's'} · {formatBytes(totals.bytes)}
                        </span>
                        {images.length > 1 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-white/85">
                            {totals.minW}–{totals.maxW} × {totals.minH}–{totals.maxH}px
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Processing overlay (replaces info bar while processing) */}
                    {processing && (
                      <div className="shrink-0 relative z-10 px-3 sm:px-5 pb-3">
                        <div className="rounded-full bg-white/15 border border-white/20 px-3 py-1.5 text-[10px] text-white flex items-center gap-2">
                          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                          <span>Processing {progress.current} of {progress.total}…</span>
                          <span className="ml-auto font-mono">{progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0}%</span>
                        </div>
                        <div className="mt-1.5 h-1.5 rounded-full bg-white/15 overflow-hidden">
                          <div
                            className="h-full bg-white/80 transition-all duration-150"
                            style={{ width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Error display (in gradient pane) */}
                    {error && (
                      <div className="shrink-0 relative z-10 px-3 sm:px-5 pb-3">
                        <div className="rounded-lg border border-amber-300/30 bg-amber-500/10 px-3 py-2 text-[10px] text-amber-100 flex items-start gap-2">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          <span className="leading-relaxed">{error}</span>
                        </div>
                      </div>
                    )}

                    {/* Mobile-only quick action — bottom of the main image area.
                        Mirrors the sidebar's primary button: Process & ZIP until
                        results exist, then Download ZIP. Desktop (md+) untouched. */}
                    <div
                      className="shrink-0 relative z-10 px-4 pt-1 md:hidden"
                      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
                    >
                      {results.length > 0 && !processing && zipUrl ? (
                        <button
                          type="button"
                          onClick={handleDownloadZip}
                          className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-white text-slate-900 text-sm font-bold shadow-lg active:scale-[0.98] transition-transform"
                          aria-label="Download the ZIP archive of resized images"
                        >
                          <Archive className="h-4 w-4" aria-hidden="true" />
                          Download ZIP ({results.length} file{results.length === 1 ? '' : 's'})
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleProcessAndZip}
                          disabled={processing || images.length === 0}
                          className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-white text-slate-900 text-sm font-bold shadow-lg active:scale-[0.98] transition-transform disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
                          aria-label="Process images and bundle them into a ZIP"
                        >
                          {processing ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Zap className="h-4 w-4" aria-hidden="true" />
                          )}
                          {processing
                            ? 'Processing…'
                            : `Process ${images.length} Image${images.length === 1 ? '' : 's'} & ZIP`}
                        </button>
                      )}
                      {processing && (
                        <button
                          type="button"
                          onClick={handleCancelProcessing}
                          className="mt-2 w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 text-white text-sm font-bold active:scale-[0.98] transition-transform"
                          aria-label="Cancel the running batch"
                        >
                          <X className="h-4 w-4" aria-hidden="true" /> Cancel
                        </button>
                      )}
                    </div>
                  </div>

                  {/* ── RIGHT PANE: settings on white bg — same-to-same panel as
                      the Image Resizer (PDF-tools sidebar pattern) ── */}
                  <div className="img-settings-pane md:w-[clamp(340px,34vw,420px)] min-h-0 flex flex-col bg-background border-t md:border-t-0 md:border-l border-border/40">
                    {/* Sticky header — big title + Back (PDF sidebar pattern) */}
                    <div className="shrink-0 border-b border-border/40 px-5 py-4 flex items-center justify-between bg-background/95 backdrop-blur-sm">
                      <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.03em] leading-tight text-foreground">Bulk Image Resizer</h2>
                      <button
                        type="button"
                        onClick={clearAll}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors no-underline"
                        aria-label="Clear all images and pick another"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back
                      </button>
                    </div>

                    {/* File info badge — count + total bytes */}
                    <div className="shrink-0 px-4 sm:px-5 py-2 border-b border-border/40 bg-muted/30">
                      <div className="flex items-center gap-2 text-[10px] sm:text-xs text-muted-foreground min-w-0">
                        <ImageIcon className="h-3.5 w-3.5 shrink-0 text-primary/80" aria-hidden="true" />
                        <span className="font-semibold text-foreground truncate">
                          {images.length} image{images.length === 1 ? '' : 's'}
                        </span>
                        <span className="opacity-60 shrink-0">·</span>
                        <span className="tabular-nums shrink-0">{formatBytes(totals.bytes)} total</span>
                      </div>
                    </div>

                    {/* Scrollable settings area — sidebar copied A-TO-Z from the
                        Image Resizer: 4-way Tool Mode (Resize / Crop / Adjust /
                        Presets), unit selector, aspect lock, rotate + flip,
                        adjust sliders, preset boxes, 6-format output, quality
                        and preview zoom. */}
                    <div className="img-settings-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3 sm:space-y-5">
                      {/* ── 4-way edit mode toggle: Resize / Crop / Adjust / Presets ── */}
                      <div>
                        <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Tool Mode</Label>
                        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                          <button
                            type="button"
                            onClick={() => setEditMode('resize')}
                            title="Resize — change image dimensions by pixels"
                            className={`inline-flex items-center justify-center gap-1 px-1 sm:px-2 py-2 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-all no-underline ${editMode === 'resize' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                          >
                            <ImageIcon className="h-3.5 w-3.5" /> Resize
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditMode('crop')}
                            title="Crop — cut a region out of every image"
                            className={`inline-flex items-center justify-center gap-1 px-1 sm:px-2 py-2 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-all no-underline ${editMode === 'crop' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                          >
                            <Crop className="h-3.5 w-3.5" /> Crop
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditMode('adjust')}
                            title="Adjust — brightness, contrast, saturation"
                            className={`inline-flex items-center justify-center gap-1 px-1 sm:px-2 py-2 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-all no-underline ${editMode === 'adjust' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" /> Adjust
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditMode('presets')}
                            title="Presets — pick a social media or standard size"
                            className={`inline-flex items-center justify-center gap-1 px-1 sm:px-2 py-2 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-all no-underline ${editMode === 'presets' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                          >
                            <Grid3x3 className="h-3.5 w-3.5" /> Presets
                          </button>
                        </div>
                      </div>

                      {/* ── Preview zoom — directly under Tool Mode for instant access ── */}
                      {selectedImage && (
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider inline-flex items-center gap-1.5 mb-0">
                              <ZoomIn className="h-3.5 w-3.5" /> Preview Zoom
                            </Label>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold tabular-nums text-primary">{zoom.toFixed(1)}x</span>
                              <button
                                type="button"
                                onClick={() => setZoom(1)}
                                className="text-[10px] font-bold text-primary hover:underline"
                              >
                                Fit
                              </button>
                            </div>
                          </div>
                          <Slider
                            value={[zoom]}
                            min={1}
                            max={10}
                            step={0.5}
                            onValueChange={(v) => setZoom(v[0] ?? 1)}
                            aria-label="Preview zoom (1x to 10x)"
                          />
                          <div className="mt-1 flex items-center justify-between text-[9px] text-muted-foreground">
                            <span>1x (fit)</span>
                            <span>10x</span>
                          </div>
                        </div>
                      )}

                      {/* ═══════════ MODE-SPECIFIC CONTROLS (A-to-Z copy) ═══════════ */}
                      {editMode === 'resize' ? (
                        <>
                          {/* ── Dimensions (width + height + aspect lock) ── */}
                          <div className="space-y-3">
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">Dimensions</Label>
                                {/* Unit selector (px / cm / mm / in) — display unit only;
                                    internal state stays in pixels */}
                                <div className="flex gap-1">
                                  {(['px', 'cm', 'mm', 'in'] as const).map((u) => (
                                    <button
                                      key={u}
                                      type="button"
                                      onClick={() => setUnit(u)}
                                      title={u === 'px' ? 'Pixels' : u === 'cm' ? 'Centimeters' : u === 'mm' ? 'Millimeters' : 'Inches'}
                                      aria-pressed={unit === u}
                                      className={`px-2 py-1 rounded text-xs font-semibold transition-all no-underline ${unit === u ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/40 text-foreground hover:bg-muted border border-border/40'}`}
                                    >
                                      {u === 'in' ? 'in' : u}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <Label htmlFor="ir-width" className="text-[10px] font-semibold">Width ({unit})</Label>
                                  <Input
                                    id="ir-width"
                                    type="number"
                                    min={unit === 'px' || unit === 'mm' ? 1 : 0.1}
                                    step={unit === 'px' || unit === 'mm' ? 1 : 0.1}
                                    value={unit === 'px' ? targetWidth : fromPixels(targetWidth, unit)}
                                    onChange={(e) => {
                                      const v = parseFloat(e.target.value || '0') || 0;
                                      onWidthChange(toPixels(v, unit));
                                    }}
                                    disabled={maintainAspect && lockDimension === 'height'}
                                    className="mt-1 text-sm h-10 tabular-nums"
                                    placeholder="800"
                                  />
                                </div>
                                <div>
                                  <Label htmlFor="ir-height" className="text-[10px] font-semibold">Height ({unit})</Label>
                                  <Input
                                    id="ir-height"
                                    type="number"
                                    min={unit === 'px' || unit === 'mm' ? 1 : 0.1}
                                    step={unit === 'px' || unit === 'mm' ? 1 : 0.1}
                                    value={unit === 'px' ? targetHeight : fromPixels(targetHeight, unit)}
                                    onChange={(e) => {
                                      const v = parseFloat(e.target.value || '0') || 0;
                                      onHeightChange(toPixels(v, unit));
                                    }}
                                    disabled={maintainAspect && lockDimension === 'width'}
                                    className="mt-1 text-sm h-10 tabular-nums"
                                    placeholder="600"
                                  />
                                </div>
                              </div>
                            </div>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <Checkbox checked={maintainAspect} onCheckedChange={(v) => setMaintainAspect(Boolean(v))} />
                              <span className="text-xs sm:text-sm font-medium text-foreground inline-flex items-center gap-1.5">
                                <Lock className="h-3 w-3 text-muted-foreground" /> Maintain aspect ratio
                              </span>
                            </label>
                            {images.length > 0 && (
                              <p className="text-[11px] text-muted-foreground">
                                Original: <span className="font-semibold text-foreground tabular-nums">{images[0].origWidth} × {images[0].origHeight}</span> px{images.length > 1 ? ' (first image — each image keeps its own ratio)' : ''}
                              </p>
                            )}
                          </div>

                          {/* ── Transform: Rotate + Flip combined in ONE row ── */}
                          <div className="border-t border-border/40 pt-4 space-y-2">
                            <div className="flex items-stretch gap-2">
                              {/* Rotate — left half */}
                              <div className="flex-1 min-w-0 rounded-lg border border-border bg-card px-2.5 py-2">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">Rotate</Label>
                                    <p className="mt-0.5 text-[9px] text-muted-foreground leading-snug">Each tap turns 90° — tap again to keep turning</p>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={handleRotateLeft}
                                      className="inline-flex h-9 w-9 items-center justify-center border border-border bg-card text-foreground shadow-sm transition-all hover:border-primary/60 hover:bg-primary/10 hover:text-primary active:scale-90"
                                      aria-label="Rotate all images 90 degrees left. Tap again for another 90 degrees."
                                      title="Rotate 90° left — tap again to keep turning"
                                    >
                                      <RotateCcw className="h-4 w-4" style={{ transform: `rotate(${spinCcw}deg)`, transition: 'transform 0.3s ease' }} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={handleRotateRight}
                                      className="inline-flex h-9 w-9 items-center justify-center border border-border bg-card text-foreground shadow-sm transition-all hover:border-primary/60 hover:bg-primary/10 hover:text-primary active:scale-90"
                                      aria-label="Rotate all images 90 degrees right. Tap again for another 90 degrees."
                                      title="Rotate 90° right — tap again to keep turning"
                                    >
                                      <RotateCw className="h-4 w-4" style={{ transform: `rotate(${spinCw}deg)`, transition: 'transform 0.3s ease' }} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                              {/* Flip — right half */}
                              <div className="shrink-0 rounded-lg border border-border bg-card px-2.5 py-2">
                                <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">Flip</Label>
                                <div className="flex items-center gap-1.5 mt-1">
                                  <button
                                    type="button"
                                    onClick={toggleFlipH}
                                    title="Flip horizontal (mirror left-right)"
                                    aria-label="Flip all images horizontal"
                                    aria-pressed={flipH}
                                    className={`inline-flex items-center justify-center h-9 w-9 rounded-lg transition-all no-underline ${flipH ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}
                                  >
                                    <FlipHorizontal className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={toggleFlipV}
                                    title="Flip vertical (mirror top-bottom)"
                                    aria-label="Flip all images vertical"
                                    aria-pressed={flipV}
                                    className={`inline-flex items-center justify-center h-9 w-9 rounded-lg transition-all no-underline ${flipV ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}
                                  >
                                    <FlipVertical className="h-4 w-4" />
                                  </button>
                                </div>
                              </div>
                            </div>
                            {/* Live status line — same pattern as the PDF Rotator */}
                            <p className="text-xs tabular-nums" role="status" aria-live="polite">
                              {rotation !== 0 ? (
                                <span className="font-bold text-primary">Every image now at {rotation}°</span>
                              ) : (
                                <span className="text-muted-foreground">No rotation yet — tap an arrow above</span>
                              )}
                            </p>
                          </div>
                        </>
                      ) : editMode === 'crop' ? (
                        /* ═══════════ CROP MODE — X / Y / Width / Height, applied
                            to every image (clamped to each image's own bounds) ═══════════ */
                        <div className="space-y-4">
                          <div>
                            <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Crop Area (px)</Label>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <Label htmlFor="ir-cx" className="text-[10px] font-semibold">X position</Label>
                                <Input
                                  id="ir-cx"
                                  type="number"
                                  min={0}
                                  value={Math.round(crop.x)}
                                  onChange={(e) => setCrop((c) => ({ ...c, x: Math.max(0, parseInt(e.target.value || '0', 10) || 0) }))}
                                  className="mt-1 text-sm h-10 tabular-nums"
                                />
                              </div>
                              <div>
                                <Label htmlFor="ir-cy" className="text-[10px] font-semibold">Y position</Label>
                                <Input
                                  id="ir-cy"
                                  type="number"
                                  min={0}
                                  value={Math.round(crop.y)}
                                  onChange={(e) => setCrop((c) => ({ ...c, y: Math.max(0, parseInt(e.target.value || '0', 10) || 0) }))}
                                  className="mt-1 text-sm h-10 tabular-nums"
                                />
                              </div>
                              <div>
                                <Label htmlFor="ir-cw" className="text-[10px] font-semibold">Width</Label>
                                <Input
                                  id="ir-cw"
                                  type="number"
                                  min={10}
                                  value={Math.round(crop.width)}
                                  onChange={(e) => {
                                    const ratio = aspectRatioFor(cropAspect);
                                    const newW = Math.max(10, parseInt(e.target.value || '0', 10) || 10);
                                    let newH = crop.height;
                                    if (ratio) newH = Math.max(10, Math.round(newW / ratio));
                                    setCrop((c) => ({ ...c, width: newW, height: newH }));
                                  }}
                                  className="mt-1 text-sm h-10 tabular-nums"
                                />
                              </div>
                              <div>
                                <Label htmlFor="ir-ch" className="text-[10px] font-semibold">Height</Label>
                                <Input
                                  id="ir-ch"
                                  type="number"
                                  min={10}
                                  value={Math.round(crop.height)}
                                  onChange={(e) => {
                                    const ratio = aspectRatioFor(cropAspect);
                                    const newH = Math.max(10, parseInt(e.target.value || '0', 10) || 10);
                                    let newW = crop.width;
                                    if (ratio) newW = Math.max(10, Math.round(newH * ratio));
                                    setCrop((c) => ({ ...c, width: newW, height: newH }));
                                  }}
                                  className="mt-1 text-sm h-10 tabular-nums"
                                />
                              </div>
                            </div>
                            {images.length > 1 && (
                              <p className="mt-2 text-[10px] text-muted-foreground leading-tight">
                                The crop is clamped to each image's own bounds — smaller images crop less.
                              </p>
                            )}
                          </div>
                          {/* Aspect ratio — clean box grid (Free / 4:3 / 2:3) */}
                          <div>
                            <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Aspect Ratio</Label>
                            <div className="grid grid-cols-3 gap-2">
                              {CROP_ASPECTS.slice(0, 3).map((a) => (
                                <button
                                  key={a.key}
                                  type="button"
                                  onClick={() => {
                                    setCropAspect(a.key);
                                    if (images.length > 0) {
                                      setCrop(computeDefaultCrop({ width: images[0].origWidth, height: images[0].origHeight }, a.key));
                                    }
                                  }}
                                  aria-pressed={cropAspect === a.key}
                                  title={a.name}
                                  className={`px-2 py-2 rounded-lg text-xs font-bold text-center transition-all no-underline border ${cropAspect === a.key ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/50 hover:bg-muted/50'}`}
                                >
                                  {a.label}
                                </button>
                              ))}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={resetCrop}
                            disabled={images.length === 0}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-foreground text-xs font-semibold transition-colors active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <RefreshCw className="h-3.5 w-3.5" /> Reset crop
                          </button>
                          <p className="text-[10px] text-muted-foreground leading-tight">
                            Clear the crop: set Mode back to Resize, or press Reset crop then pick Free.
                          </p>
                        </div>
                      ) : editMode === 'adjust' ? (
                        /* ═══════════ ADJUST MODE — brightness / contrast /
                            saturation, same-to-same sliders as Image Resizer ═══════════ */
                        <div className="space-y-5">
                          {/* Brightness */}
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <Label htmlFor="ir-bright" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider inline-flex items-center gap-1.5 mb-0">
                                <Sun className="h-3.5 w-3.5" /> Brightness
                              </Label>
                              <div className="flex items-center gap-2">
                                <span className={`text-xs font-bold tabular-nums ${brightness !== 0 ? 'text-foreground' : 'text-muted-foreground/60'}`}>
                                  {brightness > 0 ? `+${brightness}` : brightness}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setBrightness(0)}
                                  disabled={brightness === 0}
                                  title="Reset brightness to 0"
                                  className="text-[10px] font-semibold text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1"
                                >
                                  <RotateCcw className="h-3 w-3" /> Reset
                                </button>
                              </div>
                            </div>
                            <Slider
                              id="ir-bright"
                              value={[brightness]}
                              min={-100}
                              max={100}
                              step={1}
                              onValueChange={(v) => setBrightness(v[0] ?? 0)}
                              className="mt-2"
                            />
                            <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground">
                              <span>−100 (darker)</span>
                              <span>0 (no change)</span>
                              <span>+100 (brighter)</span>
                            </div>
                          </div>

                          {/* Contrast */}
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <Label htmlFor="ir-contrast" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider inline-flex items-center gap-1.5 mb-0">
                                <Contrast className="h-3.5 w-3.5" /> Contrast
                              </Label>
                              <div className="flex items-center gap-2">
                                <span className={`text-xs font-bold tabular-nums ${contrast !== 0 ? 'text-foreground' : 'text-muted-foreground/60'}`}>
                                  {contrast > 0 ? `+${contrast}` : contrast}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setContrast(0)}
                                  disabled={contrast === 0}
                                  title="Reset contrast to 0"
                                  className="text-[10px] font-semibold text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1"
                                >
                                  <RotateCcw className="h-3 w-3" /> Reset
                                </button>
                              </div>
                            </div>
                            <Slider
                              id="ir-contrast"
                              value={[contrast]}
                              min={-100}
                              max={100}
                              step={1}
                              onValueChange={(v) => setContrast(v[0] ?? 0)}
                              className="mt-2"
                            />
                            <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground">
                              <span>−100 (less)</span>
                              <span>0 (no change)</span>
                              <span>+100 (more)</span>
                            </div>
                          </div>

                          {/* Saturation */}
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <Label htmlFor="ir-sat" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider inline-flex items-center gap-1.5 mb-0">
                                <Droplets className="h-3.5 w-3.5" /> Saturation
                              </Label>
                              <div className="flex items-center gap-2">
                                <span className={`text-xs font-bold tabular-nums ${saturation !== 0 ? 'text-foreground' : 'text-muted-foreground/60'}`}>
                                  {saturation > 0 ? `+${saturation}` : saturation}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setSaturation(0)}
                                  disabled={saturation === 0}
                                  title="Reset saturation to 0"
                                  className="text-[10px] font-semibold text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1"
                                >
                                  <RotateCcw className="h-3 w-3" /> Reset
                                </button>
                              </div>
                            </div>
                            <Slider
                              id="ir-sat"
                              value={[saturation]}
                              min={-100}
                              max={100}
                              step={1}
                              onValueChange={(v) => setSaturation(v[0] ?? 0)}
                              className="mt-2"
                            />
                            <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground">
                              <span>−100 (gray)</span>
                              <span>0 (no change)</span>
                              <span>+100 (vivid)</span>
                            </div>
                          </div>

                          {/* Reset All */}
                          <button
                            type="button"
                            onClick={() => { setBrightness(0); setContrast(0); setSaturation(0); }}
                            disabled={brightness === 0 && contrast === 0 && saturation === 0}
                            title="Reset brightness, contrast, and saturation to 0"
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-foreground text-xs font-semibold transition-colors active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <RefreshCw className="h-3.5 w-3.5" /> Reset All Adjustments
                          </button>
                        </div>
                      ) : (
                        /* ═══════════ PRESETS MODE — same-to-same box tiles as the
                            Image Resizer: name + size, one tap sets both target
                            dimensions for EVERY image ═══════════ */
                        <div className="space-y-3">
                          <div>
                            <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Presets</Label>
                            <p className="text-[10px] text-muted-foreground mb-3 leading-tight">
                              Tap a box to pick a size.
                            </p>
                            <div className="grid grid-cols-2 gap-2">
                              {CROP_ASPECTS.map((a) => {
                                const isActive = a.presetW === targetWidth && a.presetH === targetHeight;
                                return (
                                  <div className="w-full" key={a.key}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (a.presetW && a.presetH) {
                                          // Preset size: set both dims; lock the LONGER
                                          // side so every image scales closest to the
                                          // preset with its own aspect kept (no stretch).
                                          setTargetWidth(a.presetW);
                                          setTargetHeight(a.presetH);
                                          setMaintainAspect(true);
                                          setLockDimension(a.presetW >= a.presetH ? 'height' : 'width');
                                        } else if (a.key !== 'free' && images.length > 0) {
                                          // Basic ratio: apply to the first image's dims
                                          const ow = images[0].origWidth;
                                          const oh = images[0].origHeight;
                                          const ratio = a.ratio ?? 1;
                                          let w = ow;
                                          let h = Math.round(ow / ratio);
                                          if (h > oh) { h = oh; w = Math.round(oh * ratio); }
                                          setTargetWidth(w);
                                          setTargetHeight(h);
                                          setMaintainAspect(false);
                                        }
                                      }}
                                      aria-pressed={isActive}
                                      title={`${a.name} (${a.label}) — ${a.desc}`}
                                      className={`w-full px-2.5 py-2.5 rounded-lg text-center transition-all no-underline border ${isActive ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/50 hover:bg-muted/50'}`}
                                    >
                                      <div className="text-[11px] sm:text-xs font-bold leading-tight truncate">{a.name}</div>
                                      <div className={`text-[10px] font-semibold tabular-nums mt-0.5 leading-tight ${isActive ? 'text-primary-foreground/85' : 'text-muted-foreground'}`}>
                                        {a.key === 'free' ? 'Any size' : a.desc}
                                      </div>
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* ── Reset to Original ── */}
                          {images.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setTargetWidth(images[0].origWidth);
                                setTargetHeight(images[0].origHeight);
                                setMaintainAspect(true);
                                setLockDimension('width');
                              }}
                              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-foreground text-xs font-semibold transition-colors active:scale-95 no-underline"
                            >
                              <RefreshCw className="h-3.5 w-3.5" /> Reset to Original ({images[0].origWidth}×{images[0].origHeight})
                            </button>
                          )}
                        </div>
                      )}

                      {/* ── Output: format + quality (A-to-Z from Image Resizer) ── */}
                      <div className="border-t border-border/40 pt-4 space-y-3">
                        <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">Output Format</Label>
                        <div
                          className="flex gap-2 overflow-x-auto overscroll-x-contain pb-1.5 -mx-1 px-1 snap-x"
                          style={{ scrollbarWidth: 'thin' }}
                          role="listbox"
                          aria-label="Output format"
                        >
                          {(['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as OutputFormat[]).map((fmt) => {
                            const isActive = outputFormat === fmt;
                            return (
                              <button
                                key={fmt}
                                type="button"
                                role="option"
                                aria-selected={isActive}
                                onClick={() => setOutputFormat(fmt)}
                                title={FORMAT_DESCRIPTIONS[fmt]}
                                className={`shrink-0 snap-start min-w-[68px] px-3 py-2 rounded-lg text-center transition-all no-underline border ${isActive ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/50 hover:bg-muted/50'}`}
                              >
                                <div className="text-xs font-bold leading-tight">{FORMAT_LABELS[fmt]}</div>
                                <div className={`text-[9px] leading-tight mt-0.5 truncate max-w-[92px] ${isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                                  {OUTPUT_FORMAT_SHORT[fmt]}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                        <p className="text-[10px] text-muted-foreground">{FORMAT_DESCRIPTIONS[outputFormat]}</p>

                        {/* Quality — only for JPG/WebP */}
                        {(outputFormat === 'jpg' || outputFormat === 'webp') && (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Quality</label>
                              <span className="text-xs font-bold tabular-nums">{quality}%</span>
                            </div>
                            <Slider
                              value={[quality]}
                              min={10}
                              max={100}
                              step={1}
                              onValueChange={(v) => setQuality(v[0] ?? 100)}
                            />
                            <div className="flex items-center justify-between text-[9px] text-muted-foreground">
                              <span>10 (smaller file)</span>
                              <span>100 (best quality)</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* ── Results table (before/after) ── */}
                      {results.length > 0 && !processing && (
                        <div className="border-t border-border/40 pt-4 space-y-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Resized</span>
                            <span className="font-mono font-bold text-foreground">{results.length} file{results.length === 1 ? '' : 's'}</span>
                          </div>
                          {totalSaved > 0 && (
                            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 leading-relaxed">
                              Saved <span className="font-mono font-bold">{formatBytes(totalSaved)}</span> of total file size.
                            </p>
                          )}
                          {totalSaved < 0 && (
                            <p className="text-[10px] text-amber-600 dark:text-amber-400 leading-relaxed">
                              Output is <span className="font-mono font-bold">{formatBytes(-totalSaved)}</span> larger (PNG or larger size requested).
                            </p>
                          )}
                          <div className="overflow-y-auto max-h-60 -mx-1 px-1">
                            <div className="grid grid-cols-1 gap-2 min-w-0">
                              {results.map((r) => (
                                <div
                                  key={r.id}
                                  className="flex items-center gap-2 p-2 rounded-lg border border-border/40 bg-card"
                                >
                                  <img
                                    src={r.url}
                                    alt={r.name}
                                    className="h-12 w-12 rounded object-cover shrink-0 border border-border/40"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-[10px] font-medium text-foreground truncate" title={r.name}>
                                      {r.name}
                                    </p>
                                    <p className="text-[9px] text-muted-foreground font-mono leading-tight">
                                      {r.origWidth}×{r.origHeight} → <span className="text-foreground font-semibold">{r.width}×{r.height}</span>
                                    </p>
                                    <p className="text-[9px] font-mono leading-tight">
                                      <span className="text-muted-foreground">{formatBytes(r.origSize)}</span> →{' '}
                                      <span className={`font-semibold ${r.size <= r.origSize ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                                        {formatBytes(r.size)}
                                      </span>
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* ── Failed files — per-file error badges ── */}
                      {failures.length > 0 && !processing && (
                        <div className="border-t border-border/40 pt-4 space-y-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">
                              {results.length} processed · {failures.length} failed
                            </span>
                            <span className="font-mono font-bold text-red-600 dark:text-red-400">
                              {failures.length} file{failures.length === 1 ? '' : 's'}
                            </span>
                          </div>
                          <div className="overflow-y-auto max-h-60 -mx-1 px-1">
                            <div className="grid grid-cols-1 gap-2 min-w-0">
                              {failures.map((f) => (
                                <div
                                  key={f.id}
                                  className="flex items-start gap-2 p-2 rounded-lg border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/30"
                                >
                                  <AlertCircle className="h-3.5 w-3.5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-[10px] font-medium text-foreground truncate" title={f.name}>
                                      {f.name}
                                    </p>
                                    <p className="text-[9px] text-red-700 dark:text-red-300 leading-tight">
                                      {f.message}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Sticky bottom — Process & ZIP / Download ZIP (PDF sidebar pattern) */}
                    <div className="shrink-0 border-t border-border/40 p-3 sm:p-4 bg-background/95 backdrop-blur-sm space-y-2">
                      {results.length > 0 && !processing && zipUrl && (
                        <Button
                          type="button"
                          onClick={handleDownloadZip}
                          className="w-full h-12 rounded-xl gap-2 font-bold text-base shadow-lg"
                          aria-label="Download the ZIP archive of resized images"
                        >
                          <Archive className="h-5 w-5" aria-hidden="true" /> Download ZIP ({results.length} file{results.length === 1 ? '' : 's'})
                        </Button>
                      )}
                      <Button
                        type="button"
                        onClick={handleProcessAndZip}
                        disabled={processing || images.length === 0}
                        className="w-full h-12 rounded-xl font-bold text-base gap-2 shadow-lg"
                        aria-label="Process images and bundle them into a ZIP"
                      >
                        {processing ? (
                          <>
                            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Processing…
                          </>
                        ) : (
                          <>
                            <Zap className="h-5 w-5" aria-hidden="true" /> Process {images.length} Image{images.length === 1 ? '' : 's'} &amp; ZIP
                          </>
                        )}
                      </Button>
                      {processing && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleCancelProcessing}
                          className="w-full h-12 rounded-xl font-bold text-base gap-2"
                          aria-label="Cancel the running batch"
                        >
                          <X className="h-5 w-5" aria-hidden="true" /> Cancel
                        </Button>
                      )}
                      <p className="text-[10px] text-muted-foreground leading-relaxed text-center">
                        Output: <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">{outputFormat === 'original' ? 'ORIGINAL' : outputFormat.toUpperCase()}</code>
                        {` · ${targetWidth}×${targetHeight}px target`}
                      </p>
                    </div>
                  </div>

            {/* ── Mobile-only settings drawer controls (same-to-same as
                ImageToolShell — desktop md+ untouched; all fixed, md:hidden) ── */}
            <div
              ref={drawerBackdropRef}
              className="img-drawer-backdrop md:hidden fixed inset-0 top-[57px] z-[180] bg-black/45"
              style={{ display: settingsOpen ? 'block' : 'none' }}
              onClick={closeSettingsNow}
              aria-hidden="true"
            />
            <button
              ref={drawerCloseRef}
              type="button"
              onClick={closeSettingsNow}
              className="md:hidden fixed top-[68px] right-3 z-[200] inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 dark:bg-slate-800/95 text-slate-700 dark:text-slate-200 shadow-lg border border-slate-200 dark:border-slate-700"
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
              className="md:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-xl active:scale-95 transition-transform"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
              Settings
            </button>
        </section>
        </div>
        )}

        {!hasImages && (<>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3.5: HERO IMAGE (Google Discover friendly)
            ═══════════════════════════════════════════════════════════════════ */}
        <ToolDemoImage
          src="/images/image-tools/bulk-image-resizer.webp"
          alt="Free bulk image resizer — resize multiple images at once to a fixed width, height, or percentage and download all as a single ZIP. 100% browser-based."
          ariaLabel="Bulk image resizer illustration"
        />

        {/* ═════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES — unified "Why Choose Us" rows (ToolLanding kit)
            ═══════════════════════════════════════════════════════════════════ */}
        <FeatureList
          title="The Best Free Bulk Image Resizer"
          sub="Exact pixels, presets, crop, adjust, rotate and flip — six output formats, ZIP download, all in your browser. Free forever."
          features={FEATURE_CARDS.map((f) => ({ icon: f.icon, title: f.title, desc: f.desc }))}
          band="light"
        />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: HOW IT WORKS — unified numbered user-guide steps (ToolLanding kit)
            ═══════════════════════════════════════════════════════════════════ */}
        <HowItWorksSteps
          title="Resize 100 Images in 3 Steps"
          steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))}
          band="muted"
        />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: USE CASES — unified rows (ToolLanding kit)
            ═══════════════════════════════════════════════════════════════════ */}
        <UseCaseList
          title="Bulk Resize for Every Workflow"
          sub="From e-commerce catalogs to email attachments — same-size images make every site load faster and look cleaner."
          useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))}
          band="light"
        />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to bulk image resizing">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Bulk Image Resizer: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about resizing many images at once — pixels vs. percentage, format choices, and how to keep file sizes small.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a Bulk Image Resizer?</h3>
                <p>
                  A <strong>bulk image resizer</strong> is a tool that takes many image files at once
                  and shrinks (or grows) every one of them to the same target size. Instead of opening
                  each photo in an editor, resizing it, saving, and repeating 50 times, you drop the
                  whole folder onto the tool, type one number, click one button, and get back a single
                  ZIP file containing every resized image.
                </p>
                <p>
                  Think of it as a copy machine for image dimensions. You give the tool a pile of photos,
                  tell it the new width (or height, or a percentage), and it gives you back the same
                  pile — every photo now resized to that target. Nothing is uploaded. Nothing is sent
                  to a server. Everything happens inside your browser.
                </p>

                <h3>Why Use Our Free Bulk Image Resizer?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Many images at once.</strong> Drop 10, 50, or 200 photos in one go. The tool
                    resizes every one of them with the same settings and bundles the results into a
                    single ZIP archive.
                  </li>
                  <li>
                    <strong>Pixels or percentage.</strong> Type an exact pixel size, or drag a percentage
                    slider from 10% to 200%. Pick whichever is easier for your task — a fixed pixel width
                    for product photos, or 50% for a quick preview set.
                  </li>
                  <li>
                    <strong>Three output formats.</strong> Save as PNG (lossless, transparent), JPG
                    (smallest, best for photos), or WebP (modern, even smaller). Tune JPG and WebP quality
                    from 50% to 100% to balance file size against sharpness.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No image is
                    ever uploaded to a server. Every resize happens inside your browser on the HTML5
                    canvas, and JSZip builds the ZIP file on your device.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Resize as many batches as you want. No watermarks.
                    No daily limits. No hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How Bulk Image Resizing Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses two built-in browser features: the <strong>HTML5
                  Canvas API</strong> and the <strong>JSZip</strong> JavaScript library. When you click
                  Process, the tool does four things for every image:
                </p>
                <p>
                  First, it loads the image into memory and reads its original width and height. Second,
                  it computes the new dimensions — either the target pixels you typed, or the original
                  size multiplied by your chosen percentage. Third, it draws the image onto a canvas at
                  the new dimensions using the canvas 2D drawing API. Fourth, it converts the canvas
                  back into an image file (PNG, JPG, or WebP) at the quality you picked. After every
                  image is processed, the tool bundles them all into a single ZIP archive.
                </p>
                <p>
                  All of this happens inside your browser. The original photos never leave your device.
                  That means your personal photos, product images, or client work stay completely
                  private — perfect for sensitive material.
                </p>

                <h3>Step-by-Step: Using the Bulk Image Resizer</h3>
                <p>Follow these four steps to resize a big batch of images:</p>
                <ol>
                  <li>
                    <strong>Add your images.</strong> Click the drop zone and pick many files, drag a
                    folder of images onto the zone, or paste a screenshot from your clipboard with
                    Ctrl/Cmd + V. Thumbnails, filenames, and original dimensions appear in the list
                    below.
                  </li>
                  <li>
                    <strong>Pick your resize mode.</strong> Choose Pixels for an exact target width or
                    height. Choose Percentage to scale every image by a percent of its own original size
                    (so 50% makes a 4000px image 2000px, and a 2000px image 1000px — each keeps its
                    aspect ratio).
                  </li>
                  <li>
                    <strong>Set format and quality.</strong> Pick PNG (lossless, keeps transparency),
                    JPG (best for photos, smallest size), or WebP (modern, even smaller). Drag the
                    quality slider for JPG and WebP — 70% is a great default for web use.
                  </li>
                  <li>
                    <strong>Click Process &amp; ZIP.</strong> Watch the progress bar move image by image
                    (Processing 5 of 50…). See the before / after dimensions and file sizes in the
                    results list. Click Download ZIP to save all resized images in one click.
                  </li>
                </ol>

                <h3>Real-World Examples of Bulk Resizing</h3>
                <p>Here are three real jobs where a bulk resizer saves hours of work:</p>
                <ul>
                  <li>
                    <strong>100 product photos for an online shop.</strong> A small seller has 100 new
                    items, each shot at a different size. They drop all 100 into the tool, set width to
                    800px with Maintain Aspect Ratio on, output as quality-85 JPG. They get back one ZIP
                    with every photo at 800px wide — ready to upload to Shopify or Etsy.
                  </li>
                  <li>
                    <strong>50 real estate listing photos.</strong> An agent needs every listing photo at
                    1600×1200 for the MLS. They drop 50 photos in, set width 1600 and height 1200 with
                    Maintain Aspect Ratio off (so every photo is stretched to exact 1600×1200), output
                    as quality-80 JPG. One ZIP, one click, done.
                  </li>
                  <li>
                    <strong>200 email attachments.</strong> A teacher has 200 photos from a field trip,
                    each 5 MB. They drop all 200 in, switch to Percentage mode at 25%, output as
                    quality-70 WebP. The result is a 5 MB ZIP of 200 small photos — easy to email to
                    parents in one message.
                  </li>
                </ul>

                <h3>Who Uses a Bulk Image Resizer? Industries and Roles</h3>
                <p>Lots of people need many images at the same size. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>E-commerce — product catalogs.</strong> Online shops resize hundreds of
                    product photos to a uniform 800×800 or 1000×1000 before uploading. A bulk tool
                    makes the whole catalog match in one click.
                  </li>
                  <li>
                    <strong>Blogging &amp; CMS — article images.</strong> Bloggers resize every photo
                    to 1200px wide before publishing. Keeps page weight low, layout consistent, and
                    Core Web Vitals fast.
                  </li>
                  <li>
                    <strong>Real estate — MLS listings.</strong> Agents resize listing photos to 1600×1200
                    or whatever the local MLS requires. One ZIP, every photo ready.
                  </li>
                  <li>
                    <strong>Social media &amp; marketing.</strong> Marketers resize campaign images to
                    1080×1080 for Instagram or 1200×630 for Facebook link previews. Bulk tool makes
                    every post look identical.
                  </li>
                  <li>
                    <strong>Education &amp; events.</strong> Teachers and event coordinators shrink
                    field-trip or wedding photos before uploading to a shared drive. Saves bandwidth
                    and storage space.
                  </li>
                </ul>

                <h3>Bulk Image Resizer Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about image resizing. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Bulk</strong></dt>
                    <dd>Doing many things at once. In image resizing, bulk means resizing 10, 50, or 200
                    images in one batch instead of one at a time.</dd>
                  </div>
                  <div>
                    <dt><strong>Aspect Ratio</strong></dt>
                    <dd>The ratio of width to height. A 4:3 image is 4 units wide for every 3 units tall.
                    Maintaining aspect ratio means keeping this ratio after resizing so the image does
                    not stretch or squish.</dd>
                  </div>
                  <div>
                    <dt><strong>Pixels</strong></dt>
                    <dd>The tiny dots that make up a digital image. A 800×600 image has 800 dots across
                    and 600 dots down. More pixels means sharper, but a bigger file.</dd>
                  </div>
                  <div>
                    <dt><strong>Quality</strong></dt>
                    <dd>How much compression is applied to JPG and WebP files. Lower quality = smaller
                    file but more visible artifacts. 70%–85% is a good range for web photos.</dd>
                  </div>
                  <div>
                    <dt><strong>ZIP Archive</strong></dt>
                    <dd>A single file that holds many files inside. Our tool bundles one resized image
                    per file into a single ZIP so you only download one file.</dd>
                  </div>
                  <div>
                    <dt><strong>Canvas API</strong></dt>
                    <dd>A built-in browser feature that lets JavaScript draw on a rectangle. We use it
                    to redraw each image at the new dimensions, then save the canvas back as an image
                    file.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your resized images will look sharp and load fast:</p>
                <ul>
                  <li>
                    <strong>Pick the right format for the content.</strong> Photos of people and
                    places look best as JPG or WebP. Screenshots, logos, and graphics with sharp edges
                    look best as PNG. WebP is the smallest at high quality — use it when the browser
                    supports it (all modern browsers do).
                  </li>
                  <li>
                    <strong>Use Maintain Aspect Ratio when you can.</strong> Stretching images to
                    exact dimensions distorts them. Lock the aspect ratio, set just the width, and
                    every image keeps its proportions.
                  </li>
                  <li>
                    <strong>Quality 70%–85% is the sweet spot for JPG.</strong> Below 70% you will see
                    artifacts; above 90% the file size grows with no visible improvement. Start at 80%
                    and adjust from there.
                  </li>
                  <li>
                    <strong>Test a small batch first.</strong> Drop 3 images, run the tool, and check
                    the output. Confirm the dimensions, format, and quality look right before you run
                    200 images through.
                  </li>
                  <li>
                    <strong>Keep batches under ~200 images.</strong> Browsers have memory limits. If you
                    try to resize 1,000 images at once, the page may freeze. Run multiple batches of
                    100–200 instead.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most bulk-resize problems:</p>
                <ul>
                  <li>
                    <strong>Forgetting to maintain aspect ratio.</strong> If you set width and height
                    both to exact numbers with the toggle off, every image gets stretched. People look
                    too thin or too wide. Always toggle Maintain Aspect Ratio on for photos.
                  </li>
                  <li>
                    <strong>Picking the wrong output format.</strong> Saving a photo as PNG gives a huge
                    file with no benefit. Saving a logo with sharp edges as JPG introduces blur around
                    the edges. Match the format to the content.
                  </li>
                  <li>
                    <strong>Setting quality too low.</strong> A 50% JPG is much smaller but has visible
                    blocky artifacts. For anything people will look at, stay above 70%.
                  </li>
                  <li>
                    <strong>Trying to upscale small images.</strong> If a photo is 400×300 and you ask
                    for 2000×1500, the result will look blurry. The tool can do it, but you cannot add
                    detail that was not in the original.
                  </li>
                </ul>

                <h3>Bulk Image Resizer vs Single Image Resizer</h3>
                <p>
                  A <strong>single image resizer</strong> is great when you have one photo to resize.
                  You can preview the result, tweak the dimensions, see the file size change in real
                  time, and download. It is visual and precise. The downside is that you have to repeat
                  every step for each new image, which is slow if you have 50 of them.
                </p>
                <p>
                  A <strong>bulk image resizer</strong> is the better choice when you have many images
                  and they all need the same settings. You add the files once, set the dimensions once,
                  click once. You get a ZIP back with every resized image inside. The trade-off is that
                  you do not see a live preview for each one — so always run a small test batch first
                  to confirm the format and dimensions are right. Most people use both tools: the
                  single resizer to design and test, then the bulk tool to run the final batch.
                </p>

                <h3>Ready to Resize Your Images in Bulk?</h3>
                <p>
                  You now know what a bulk image resizer is, how it works, who uses it, and what mistakes
                  to avoid. The next step is to try it yourself. Open the tool above, drop your images
                  onto the upload zone, pick your settings, and click Process &amp; ZIP. In a few
                  seconds you will have a single ZIP file with every resized image inside. It is free,
                  private, and runs fully inside your browser.
                </p>

              </article>
            </div>
          </div>
        </section>


        {/* RELATED IMAGE TOOLS — unified grid + prev/next (ToolLanding kit) */}
        <RelatedToolGrid
          title="More Free Image Tools"
          sub="Need to resize just one image, or crop, rotate, or flip? Try our other 100% browser-based tools."
          tools={DEFAULT_RELATED_TOOLS.map((t) => ({
            icon: t.icon,
            label: t.name,
            subtitle: t.desc,
            href: t.href,
          }))}
          currentHref="/bulk-image-resizer/"
          family="Image tools"
        />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ — unified "Frequently Asked Questions" (ToolLanding kit)
            ═══════════════════════════════════════════════════════════════════ */}
        <ToolFaq
          title="Frequently Asked Questions"
          sub="Everything you need to know about the bulk image resizer."
          faqs={FAQ_ITEMS}
          band="light"
        />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA + RELATED TOOLS — LAST SECTION (before footer)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Resize in Bulk?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no upload. JPG, PNG, WebP output. ZIP download in one click.
              100% browser-based — your photos never leave your device.
            </p>
            <a
              href="#bulk-tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Zap className="h-4 w-4" /> Start Bulk Resize
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50 flex flex-wrap justify-center gap-x-2 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <ClipboardPaste className="h-3 w-3" /> Paste from clipboard supported
              </span>
              <span className="text-white/30">·</span>
              <span className="inline-flex items-center gap-1">
                <Shield className="h-3 w-3" /> 100% private
              </span>
              <span className="text-white/30">·</span>
              <span className="inline-flex items-center gap-1">
                <Globe className="h-3 w-3" /> Works on any device
              </span>
            </div>

            {/* More free image tools — text-link list */}
            <div className="mt-6">
              <div className="text-[10px] sm:text-[11px] font-semibold text-white/60 uppercase tracking-wider mb-2">
                More Free Image Tools
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[10px] sm:text-[11px]">
                <a href="/image-resizer/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Resizer</a>{' · '}
                <a href="/image-cropper/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Cropper</a>{' · '}
                <a href="/image-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Rotator</a>{' · '}
                <a href="/image-flipper/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Flipper</a>{' · '}
                <a href="/image-to-pixel/" className="text-white/80 underline underline-offset-2 hover:text-white">Pixel Art</a>{' · '}
                <a href="/image-to-bw/" className="text-white/80 underline underline-offset-2 hover:text-white">B&amp;W Converter</a>{' · '}
                <a href="/image-to-blur/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Blur</a>{' · '}
                <a href="/image-upscaler/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Upscaler</a>{' · '}
                <a href="/image-to-oil-painting/" className="text-white/80 underline underline-offset-2 hover:text-white">Oil Painting</a>{' · '}
                <a href="/image-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">Image to PDF</a>{' · '}
                <a href="/image-combiner/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Combiner</a>{' · '}
                <a href="/image-color-picker/" className="text-white/80 underline underline-offset-2 hover:text-white">Color Picker</a>{' · '}
                <a href="/image-collage/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Collage</a>{' · '}
                <a href="/image-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Watermark</a>{' · '}
                <a href="/image-border/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Border</a>{' · '}
                <a href="/image-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Splitter</a>{' · '}
                <a href="/image-exif-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">EXIF Viewer</a>{' · '}
                <a href="/image-exif-remover/" className="text-white/80 underline underline-offset-2 hover:text-white">EXIF Remover</a>
              </div>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
