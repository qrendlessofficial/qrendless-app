'use client';

import { useState, useCallback, useRef, useEffect, useDeferredValue } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import {
  Image as ImageIcon,
  Download,
  Loader2,
  Settings2,
  Zap,
  Shield,
  Globe,
  Layers,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  MousePointerClick,
  FileDown,
  RotateCw,
  RotateCcw,
  FlipHorizontal,
  FlipVertical,
  Crop,
  Boxes,
  FileImage,
  Eye,
  Camera,
  Smartphone,
  FileArchive,
  Lock,
  Sun,
  Contrast,
  Droplets,
  Check,
  SlidersHorizontal,
  RefreshCw,
  // ── Icons for the 6 new sibling image tools ──
  Grid3x3,
  Aperture,
  ZoomIn,
  Brush,
  FileText,
} from '@/components/shared/sprite-icons';
import { toast } from 'sonner';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed — hero + stats bar sections removed per user request.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Instant Resize', desc: 'Type exact pixels or pick a preset. Live preview updates in real time. No waiting, no page reload.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. The HTML5 Canvas API does all the work inside your browser. No uploads. No tracking.', color: 'from-emerald-600 to-emerald-500' },
  { icon: FileDown, title: 'Five+ Formats', desc: 'Download as PNG, JPG, WebP, PDF, BMP, or keep the original format. One click or download all in a ZIP.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Resize images on the go.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Globe, name: 'Web Images', desc: 'Resize big photos before uploading to a website or blog. Smaller files load faster and save bandwidth.' },
  { icon: Smartphone, name: 'Social Media', desc: 'Get the right size for Instagram, Facebook, Twitter, or LinkedIn. Resize profile pictures and cover photos.' },
  { icon: Camera, name: 'Email Photos', desc: 'Shrink photos to a friendly size before sending by email. No more 20 MB attachments that get blocked.' },
  { icon: FileImage, name: 'Thumbnails', desc: 'Make small thumbnail versions of larger images. Perfect for galleries, product lists, and previews.' },
  { icon: Layers, name: 'Batch Prep', desc: 'Prepare many photos to the same width and height for a clean grid layout on your site or shop.' },
  { icon: Eye, name: 'Compress & Resize', desc: 'Cut the file size while resizing. Smaller files save storage and load faster on slow connections.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your Image', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. JPG, PNG, WebP, GIF, and BMP all work.' },
  { icon: Settings2, title: '2. Pick the New Size', desc: 'Type exact pixels for width and height, pick a preset, or use the zoom slider. Tick "Maintain aspect ratio" to avoid stretching.' },
  { icon: FileDown, title: '3. Download the Result', desc: 'Choose PNG, JPG, WebP, PDF, BMP, or keep the original format. Click Download — or grab all formats as a ZIP. No watermark, no waiting.' },
];

const FAQ_ITEMS = [
  { q: 'Is the image resizer free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Resize one image or a thousand — same free price forever.' },
  { q: 'How does the image resizer work?', a: 'The tool loads your image into your browser using the HTML5 Canvas API. You set the new width or height (in pixels) or pick a preset. The canvas redraws the image at the new size, applies any rotate or flip, then you download as PNG, JPG, WebP, PDF, BMP, or the original format. Nothing is sent to a server.' },
  { q: 'Is my image uploaded to a server?', a: 'No. Your image never leaves your device. All resizing, rotation, flipping, and format conversion happen inside your browser using the Canvas API. There is no upload, no server, no copy of your photo saved anywhere. 100% private.' },
  { q: 'What image formats can I resize and download?', a: 'You can upload JPG, PNG, WebP, GIF (first frame), and BMP files. You can download the resized image as PNG (lossless), JPG (smallest for photos), WebP (modern, smallest file size), PDF (single-page document with the image centered), BMP (uncompressed), or keep the original file format. You can also download all five formats bundled in a ZIP file.' },
  { q: 'How do I resize my image?', a: 'Yes. Type the exact width or height in pixels. Tick the "Maintain aspect ratio" box and the other dimension fills in automatically so your image is not stretched or squished.' },
  { q: 'How do I resize my image?', a: 'Type the exact width or height in pixels. Pick a preset for social media sizes. Use the zoom slider (1x to 10x) to zoom into the preview and check details. Tick "Maintain aspect ratio" to avoid stretching.' },
  { q: 'Can I rotate or flip the image while resizing?', a: 'Yes. Use the rotate controls to turn the image 90° left, 90° right, or 180°. Use the flip controls to mirror the image horizontally or vertically. All transforms are applied live in the preview and combined with your chosen resize.' },
  { q: 'Are there preset sizes for social media?', a: 'Yes. Click any preset to instantly set the size: Instagram Post (1080×1080), Instagram Story (1080×1920), Facebook Post (1200×630), Facebook Cover (828×315), Twitter Post (1200×675), Twitter Header (1500×500), LinkedIn Post, LinkedIn Cover, Web Hero (1920×1080), Web Thumbnail (640×360), Email (600×400), or Avatar (400×400).' },
  { q: 'Can I download all formats at once?', a: 'Yes. Click "Download All (ZIP)" and the tool generates PNG, JPG, WebP, PDF, and BMP versions of your resized image, bundles them into a single ZIP file, and saves it to your device in one click.' },
  { q: 'Will resizing reduce image quality?', a: 'Resizing down (smaller) keeps quality high. Resizing up (larger) can look softer because the tool adds new pixels. PNG and BMP keep full quality. JPG and WebP let you pick a quality level to balance size and sharpness.' },
  { q: 'Can I download the resized image?', a: 'Yes. Pick PNG, JPG, WebP, PDF, BMP, or Original and click Download. The file saves to your device instantly. No watermark, no waiting, no email required.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type OutputFormat = 'png' | 'jpg' | 'webp' | 'pdf' | 'bmp' | 'original';

type EditMode = 'resize' | 'crop' | 'adjust' | 'presets';

type CropRect = { x: number; y: number; width: number; height: number };

type CropHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'move';

// Unified crop aspects — preset sizes only (no duplicate basic ratios).
// Basic ratios like 1:1, 16:9, 9:16, 3:2 are covered by the preset sizes below.
// Only Free, 4:3, and 2:3 are kept (not covered by any preset size).
const CROP_ASPECTS: { key: string; label: string; name: string; desc: string; ratio: number | null; presetW?: number; presetH?: number }[] = [
  // ── Basic ratios (not covered by presets) ──
  { key: 'free', label: 'Free', name: 'Free', desc: 'No aspect lock', ratio: null },
  { key: '4:3', label: '4:3', name: 'Standard', desc: 'Old TV, slides', ratio: 4 / 3 },
  { key: '2:3', label: '2:3', name: 'Tall', desc: 'Portrait photo', ratio: 2 / 3 },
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

// ─── Unit conversion (px ↔ cm / mm / inch) — for dimension display ──────────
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

// PRESET_SIZES removed — now merged into CROP_ASPECTS (unified list).
// Each preset size is an entry in CROP_ASPECTS with presetW/presetH fields.

function mimeForFormat(format: OutputFormat, originalMime: string | null): string {
  switch (format) {
    case 'png': return 'image/png';
    case 'jpg': return 'image/jpeg';
    case 'webp': return 'image/webp';
    case 'bmp': return 'image/bmp';
    case 'pdf': return 'application/pdf';
    case 'original': {
      if (originalMime === 'image/jpeg') return 'image/jpeg';
      if (originalMime === 'image/webp') return 'image/webp';
      if (originalMime === 'image/bmp') return 'image/bmp';
      if (originalMime === 'image/png') return 'image/png';
      return 'image/png'; // GIF & unknown → fallback PNG
    }
  }
}

function extForFormat(format: OutputFormat, originalMime: string | null): string {
  switch (format) {
    case 'png': return 'png';
    case 'jpg': return 'jpg';
    case 'webp': return 'webp';
    case 'bmp': return 'bmp';
    case 'pdf': return 'pdf';
    case 'original': {
      if (originalMime === 'image/jpeg') return 'jpg';
      if (originalMime === 'image/webp') return 'webp';
      if (originalMime === 'image/bmp') return 'bmp';
      if (originalMime === 'image/png') return 'png';
      if (originalMime === 'image/gif') return 'png';
      return 'png';
    }
  }
}

// Checkerboard background for transparency preview
const CHECKERBOARD_STYLE: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, rgba(0,0,0,0.06) 25%, transparent 25%), linear-gradient(-45deg, rgba(0,0,0,0.06) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(0,0,0,0.06) 75%), linear-gradient(-45deg, transparent 75%, rgba(0,0,0,0.06) 75%)',
  backgroundSize: '16px 16px',
  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
};

// ─── Component ───────────────────────────────────────────────────────────────
export default function ImageResizerClient() {
  // original image state
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [originalSize, setOriginalSize] = useState<number>(0);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const originalMimeRef = useRef<string | null>(null);
  // resized state
  const [resizedUrl, setResizedUrl] = useState<string | null>(null);
  const [resizedDims, setResizedDims] = useState<{ width: number; height: number } | null>(null);
  const [resizedSize, setResizedSize] = useState<number>(0);
  // tool settings
  // selectedPreset removed — preset selection now tracked via cropAspect state
  const [targetWidth, setTargetWidth] = useState<number>(0);
  const [targetHeight, setTargetHeight] = useState<number>(0);
  const [maintainAspect, setMaintainAspect] = useState<boolean>(true);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('original');
  // Quality slider — only active for JPG/WebP (lossless formats ignore it)
  const [quality, setQuality] = useState<number>(92);
  const showQuality = outputFormat === 'jpg' || outputFormat === 'webp';
  // Display unit for width/height inputs (internal targetWidth/targetHeight stay in PIXELS)
  const [unit, setUnit] = useState<'px' | 'cm' | 'mm' | 'in'>('px');
  const [rotation, setRotation] = useState<number>(0); // 0, 90, 180, 270
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);
  // edit mode + crop + adjust (NEW — task 23)
  const [editMode, setEditMode] = useState<EditMode>('resize');
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, width: 0, height: 0 });
  const [cropAspect, setCropAspect] = useState<string>('free');
  const [brightness, setBrightness] = useState<number>(0);    // -100 to +100
  const [contrast, setContrast] = useState<number>(0);        // -100 to +100
  const [saturation, setSaturation] = useState<number>(0);    // -100 to +100
  const [cropImgLoaded, setCropImgLoaded] = useState<boolean>(false);
  const [cropImgSize, setCropImgSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const cropImgRef = useRef<HTMLImageElement | null>(null);
  // UI state
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  // Zoom slider — 1x to 10x image zoom (view control, NOT resize). Pannable when zoomed in.
  const [zoom, setZoom] = useState<number>(1);
  // Deferred width/height for non-blocking canvas rendering (fixes slider lag)
  const deferredWidth = useDeferredValue(targetWidth);
  const deferredHeight = useDeferredValue(targetHeight);
  // refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const originalUrlRef = useRef<string | null>(null);

  // keep original URL ref in sync for cleanup on unmount
  useEffect(() => { originalUrlRef.current = originalUrl; }, [originalUrl]);

  // ─── Core drawing routine: resize + rotate + flip + adjust on a fresh canvas ───
  const drawToCanvas = useCallback((): HTMLCanvasElement | null => {
    const img = imgRef.current;
    if (!img || !originalDims) return null;
    const w = Math.max(1, Math.min(10000, deferredWidth || originalDims.width));
    const h = Math.max(1, Math.min(10000, deferredHeight || originalDims.height));
    const swap = rotation === 90 || rotation === 270;
    const canvasW = swap ? h : w;
    const canvasH = swap ? w : h;
    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    // JPG / BMP / PDF-preview needs solid bg (no transparency)
    const needsBg = outputFormat === 'jpg' || outputFormat === 'bmp' ||
      (outputFormat === 'original' &&
        (originalMimeRef.current === 'image/jpeg' ||
          originalMimeRef.current === 'image/bmp'));
    if (needsBg) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvasW, canvasH);
    }
    // High-quality smoothing (best for downscaling)
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    // Apply adjustments as CSS filter (brightness/contrast/saturation) — NEW (task 23)
    const filterStr = (brightness !== 0 || contrast !== 0 || saturation !== 0)
      ? `brightness(${1 + brightness / 100}) contrast(${1 + contrast / 100}) saturate(${1 + saturation / 100})`
      : 'none';
    // Apply transform: translate to canvas center, rotate, scale for flips
    ctx.save();
    ctx.translate(canvasW / 2, canvasH / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    if (flipH) ctx.scale(-1, 1);
    if (flipV) ctx.scale(1, -1);
    if (filterStr !== 'none') {
      ctx.filter = filterStr;
    }
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
    // Reset filter so other ops on this ctx aren't affected
    ctx.filter = 'none';
    return canvas;
  }, [originalDims, deferredWidth, deferredHeight, rotation, flipH, flipV, outputFormat, brightness, contrast, saturation]);

  // ─── Load file: validate, create object URL, decode image dimensions ───
  // Security: MIME type validation + file size limit (50MB DoS protection) +
  // dimension limit (prevent browser crash from extremely large images)
  const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB — reasonable for any image
  const MAX_DIMENSION = 50000; // 50,000px — browsers cap at ~32k-65k anyway
  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please pick an image file (JPG, PNG, WebP, GIF, or BMP).');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError(`File is too large (${formatBytes(file.size)}). Maximum is 50 MB. Try a smaller image.`);
      return;
    }
    setError(null);
    setIsProcessing(true);
    // cleanup any previous object URL
    if (originalUrlRef.current && originalUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(originalUrlRef.current);
    }
    setResizedUrl(null);
    setResizedDims(null);
    setResizedSize(0);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setOutputFormat('original');
    setMaintainAspect(true);
    setZoom(1);
    // Reset edit mode + adjust + crop state (NEW — task 23)
    setEditMode('resize');
    setBrightness(0);
    setContrast(0);
    setSaturation(0);
    setCropAspect('free');
    setCrop({ x: 0, y: 0, width: 0, height: 0 });
    setCropImgLoaded(false);
    setOriginalFile(file);
    setOriginalSize(file.size);
    originalMimeRef.current = file.type || null;
    const url = URL.createObjectURL(file);
    setOriginalUrl(url);
    originalUrlRef.current = url;
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      // Security: reject extremely large images (DoS protection — prevents browser crash)
      if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
        setError(`Image dimensions too large (${w}×${h}). Maximum is ${MAX_DIMENSION}px per side.`);
        setIsProcessing(false);
        URL.revokeObjectURL(url);
        return;
      }
      setOriginalDims({ width: w, height: h });
      setTargetWidth(w);
      setTargetHeight(h);
      imgRef.current = img;
      setIsProcessing(false);
    };
    img.onerror = () => {
      setError('Could not load that image. Try a different file.');
      setIsProcessing(false);
    };
    img.src = url;
  }, []);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadFile(file);
    e.target.value = '';
  }, [loadFile]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadFile(file);
  }, [loadFile]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  // Paste from clipboard (window-level listener)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            loadFile(file);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadFile]);

  // ─── Width / Height change handlers (with aspect ratio) ───
  const handleWidthChange = useCallback((raw: number) => {
    if (!originalDims) return;
    const w = Math.max(1, Math.min(10000, Math.round(raw) || 1));
    setTargetWidth(w);
    if (maintainAspect) {
      setTargetHeight(Math.max(1, Math.round((w * originalDims.height) / originalDims.width)));
    }
  }, [originalDims, maintainAspect]);

  const handleHeightChange = useCallback((raw: number) => {
    if (!originalDims) return;
    const h = Math.max(1, Math.min(10000, Math.round(raw) || 1));
    setTargetHeight(h);
    if (maintainAspect) {
      setTargetWidth(Math.max(1, Math.round((h * originalDims.width) / originalDims.height)));
    }
  }, [originalDims, maintainAspect]);


  // applyPreset + handlePresetSelect removed — preset selection now handled inline
  // in the crop aspects onClick (sets cropAspect + target dimensions directly)

  const handleRotateLeft = useCallback(() => {
    setRotation((r) => (r - 90 + 360) % 360);
  }, []);
  const handleRotateRight = useCallback(() => {
    setRotation((r) => (r + 90) % 360);
  }, []);
  const handleRotate180 = useCallback(() => {
    setRotation((r) => (r + 180) % 360);
  }, []);
  const toggleFlipH = useCallback(() => setFlipH((v) => !v), []);
  const toggleFlipV = useCallback(() => setFlipV((v) => !v), []);

  // ─── CROP + ADJUST + QUICK ACTIONS (NEW — task 23) ─────────────────────────
  // Compute a centered crop rectangle at 80% of original size; respects aspect lock
  const computeDefaultCrop = useCallback((dims: { width: number; height: number }, aspectKey: string): CropRect => {
    let w = Math.round(dims.width * 0.8);
    let h = Math.round(dims.height * 0.8);
    const ratio = aspectRatioFor(aspectKey);
    if (ratio) {
      // Fit a centered rect that respects aspect within 80% bounds
      if (w / h > ratio) {
        w = Math.round(h * ratio);
      } else {
        h = Math.round(w / ratio);
      }
    }
    w = Math.max(10, Math.min(dims.width, w));
    h = Math.max(10, Math.min(dims.height, h));
    const x = Math.max(0, Math.round((dims.width - w) / 2));
    const y = Math.max(0, Math.round((dims.height - h) / 2));
    return { x, y, width: w, height: h };
  }, []);

  const resetCrop = useCallback(() => {
    if (!originalDims) return;
    setCrop(computeDefaultCrop(originalDims, cropAspect));
  }, [originalDims, cropAspect, computeDefaultCrop]);

  // Show crop overlay when in Crop mode OR Presets mode with a non-free aspect selected
  const showCropOverlay = editMode === 'crop' || (editMode === 'presets' && cropAspect !== 'free' && crop.width > 0);

  // When entering crop mode or selecting a crop aspect in Presets mode, initialize crop rect
  useEffect(() => {
    if (editMode !== 'crop' && editMode !== 'presets') {
      setCropImgLoaded(false);
      setCropImgSize({ w: 0, h: 0 });
      return;
    }
    if (editMode === 'presets' && cropAspect === 'free') {
      setCropImgLoaded(false);
      setCropImgSize({ w: 0, h: 0 });
      return;
    }
    if (originalDims && (editMode === 'crop' || cropAspect !== 'free')) {
      setCrop(computeDefaultCrop(originalDims, cropAspect));
    }
  }, [editMode, originalDims, cropAspect, computeDefaultCrop, crop.width]);

  // Measure the displayed crop image's clientWidth/Height + track with ResizeObserver
  // so the crop overlay stays aligned when the layout changes
  useEffect(() => {
    if (!showCropOverlay || !cropImgLoaded) return;
    const img = cropImgRef.current;
    if (!img) return;
    const measure = () => setCropImgSize({ w: img.clientWidth, h: img.clientHeight });
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(img);
      return () => ro.disconnect();
    }
    const onResize = () => measure();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [showCropOverlay, cropImgLoaded]);

  // Apply crop: render the cropped region to a fresh canvas, then load it as the new original
  const applyCrop = useCallback(() => {
    const img = imgRef.current;
    if (!img || !originalDims) return;
    const cw = Math.max(1, Math.round(crop.width));
    const ch = Math.max(1, Math.round(crop.height));
    const cx = Math.max(0, Math.min(originalDims.width - cw, Math.round(crop.x)));
    const cy = Math.max(0, Math.min(originalDims.height - ch, Math.round(crop.y)));
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      toast.error('Could not apply crop — canvas unavailable.');
      return;
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    // Draw only the cropped region from the original image
    try {
      ctx.drawImage(img, cx, cy, cw, ch, 0, 0, cw, ch);
    } catch (err) {
      console.error('Crop drawImage failed', err);
      toast.error('Could not apply crop. Please try again.');
      return;
    }
    // Convert to PNG blob → File → load as new original
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not export cropped image. Please try again.');
        return;
      }
      const baseName = (originalFile?.name?.replace(/\.[^.]+$/, '') || 'image');
      const file = new File([blob], `${baseName}-cropped.png`, { type: 'image/png' });
      toast.success('Crop applied — you can now resize or download.');
      loadFile(file);
    }, 'image/png');
  }, [imgRef, originalDims, crop, originalFile, loadFile]);

  // ─── Live preview: redraw resized+transformed image on every settings change ───
  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const timer = setTimeout(() => {
      const canvas = drawToCanvas();
      if (!canvas) return;
      const w = Math.max(1, Math.min(10000, deferredWidth || originalDims.width));
      const h = Math.max(1, Math.min(10000, deferredHeight || originalDims.height));
      setResizedDims({ width: w, height: h });
      // Pick a preview MIME — always a visual one (PDF can't be previewed as image)
      let previewMime: string;
      if (outputFormat === 'pdf') {
        previewMime = 'image/png';
      } else {
        previewMime = mimeForFormat(outputFormat, originalMimeRef.current);
      }
      const needsQuality = outputFormat === 'jpg' || outputFormat === 'webp' ||
        (outputFormat === 'original' &&
          (originalMimeRef.current === 'image/jpeg' ||
            originalMimeRef.current === 'image/webp'));
      const q = needsQuality ? (outputFormat === 'original' ? 1.0 : quality / 100) : undefined;
      let dataUrl: string;
      try {
        dataUrl = canvas.toDataURL(previewMime, q);
      } catch {
        // Some browsers don't support image/bmp toDataURL — fallback to PNG
        dataUrl = canvas.toDataURL('image/png');
      }
      setResizedUrl(dataUrl);
      // Rough size estimate from data URL length (base64 → bytes)
      const base64 = dataUrl.split(',')[1] || '';
      const bytes = Math.round((base64.length * 3) / 4);
      setResizedSize(bytes);
    }, 150);
    return () => clearTimeout(timer);
  }, [originalDims, deferredWidth, deferredHeight, outputFormat, quality, rotation, flipH, flipV, brightness, contrast, saturation, drawToCanvas]);

  // ─── Helper: trigger browser download for a blob ───
  const triggerDownload = useCallback((blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }, []);

  // ─── Canvas → blob (Promise wrapper, with BMP fallback) ───
  const canvasToBlob = useCallback((canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      try {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('toBlob returned null'));
        }, mime, quality);
      } catch (err) {
        reject(err);
      }
    });
  }, []);

  // ─── Download: render at full quality and trigger download ───
  const handleDownload = useCallback(async () => {
    const canvas = drawToCanvas();
    if (!canvas || !originalDims) return;
    const w = Math.max(1, Math.min(10000, targetWidth || originalDims.width));
    const h = Math.max(1, Math.min(10000, targetHeight || originalDims.height));
    const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';
    const ext = extForFormat(outputFormat, originalMimeRef.current);

    try {
      // ── Original format + no transformation: download actual original file bytes (no re-encoding) ──
      // This preserves EXIF, original quality, and file size — no canvas compression.
      const isUntransformed = w === originalDims.width && h === originalDims.height &&
        rotation === 0 && !flipH && !flipV &&
        brightness === 0 && contrast === 0 && saturation === 0;
      if (outputFormat === 'original' && isUntransformed && originalFile) {
        const filename = originalFile.name;
        triggerDownload(originalFile, filename);
        toast.success(`Downloaded ${filename} (original — no re-encoding)`);
        return;
      }

      if (outputFormat === 'pdf') {
        // Generate PDF using jsPDF — page sized to image dimensions
        const dataMime = needsWhiteBackground(outputFormat, originalMimeRef.current) ? 'image/jpeg' : 'image/png';
        const dataQuality = dataMime === 'image/jpeg' ? Math.min(1, Math.max(0.5, quality / 100)) : undefined;
        let dataUrl: string;
        try {
          dataUrl = canvas.toDataURL(dataMime, dataQuality);
        } catch {
          dataUrl = canvas.toDataURL('image/png');
        }
        const orientation = w >= h ? 'landscape' : 'portrait';
        const pdf = new jsPDF({
          orientation,
          unit: 'px',
          format: [w, h],
          compress: true,
        });
        // addImage supports PNG and JPEG; pick the right format string
        const pdfImgFormat = dataMime === 'image/jpeg' ? 'JPEG' : 'PNG';
        pdf.addImage(dataUrl, pdfImgFormat, 0, 0, w, h, undefined, 'FAST');
        const filename = `${baseName}-${w}x${h}.${ext}`;
        pdf.save(filename);
        toast.success(`Downloaded ${filename}`);
        return;
      }
      // Image formats (png, jpg, webp, bmp, original)
      // When 'original' format is selected with transformation, use 100% quality (not 92%) to minimize quality loss
      const mime = mimeForFormat(outputFormat, originalMimeRef.current);
      const needsQ = outputFormat === 'jpg' || outputFormat === 'webp' ||
        (outputFormat === 'original' &&
          (originalMimeRef.current === 'image/jpeg' ||
            originalMimeRef.current === 'image/webp'));
      // Original format uses 100% quality (no compression) when transformed; other formats use 92%
      const q = needsQ ? (outputFormat === 'original' ? 1.0 : quality / 100) : undefined;
      let blob: Blob;
      try {
        blob = await canvasToBlob(canvas, mime, q);
      } catch {
        // BMP fallback to PNG if browser doesn't support image/bmp toBlob
        if (mime === 'image/bmp') {
          toast.info('Your browser does not export BMP — saved as PNG instead.');
          blob = await canvasToBlob(canvas, 'image/png');
        } else {
          throw new Error('Conversion failed');
        }
      }
      const filename = `${baseName}-${w}x${h}.${ext}`;
      triggerDownload(blob, filename);
      setResizedSize(blob.size);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      console.error('Download failed', err);
      toast.error('Download failed. Please try a different format.');
    }
  }, [drawToCanvas, originalDims, targetWidth, targetHeight, outputFormat, quality, originalFile, canvasToBlob, triggerDownload]);

  // ─── Download All (ZIP): generate PNG, JPG, WebP, PDF, BMP and bundle ───
  const handleDownloadAll = useCallback(async () => {
    const canvas = drawToCanvas();
    if (!canvas || !originalDims) return;
    const w = Math.max(1, Math.min(10000, targetWidth || originalDims.width));
    const h = Math.max(1, Math.min(10000, targetHeight || originalDims.height));
    const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';
    const q = Math.min(1, Math.max(0.5, quality / 100));

    setIsDownloading(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder('resized-images');
      if (!folder) throw new Error('Could not create ZIP folder');

      // 1. PNG
      try {
        const pngBlob = await canvasToBlob(canvas, 'image/png');
        folder.file(`${baseName}-${w}x${h}.png`, pngBlob);
      } catch (e) { console.warn('PNG export failed', e); }

      // 2. JPG
      try {
        const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', q);
        folder.file(`${baseName}-${w}x${h}.jpg`, jpgBlob);
      } catch (e) { console.warn('JPG export failed', e); }

      // 3. WebP
      try {
        const webpBlob = await canvasToBlob(canvas, 'image/webp', q);
        folder.file(`${baseName}-${w}x${h}.webp`, webpBlob);
      } catch (e) { console.warn('WebP export failed', e); }

      // 4. BMP
      try {
        const bmpBlob = await canvasToBlob(canvas, 'image/bmp');
        folder.file(`${baseName}-${w}x${h}.bmp`, bmpBlob);
      } catch (e) { console.warn('BMP export failed (browser may not support)', e); }

      // 5. PDF
      try {
        const pdfDataUrl = canvas.toDataURL('image/jpeg', q);
        const orientation = w >= h ? 'landscape' : 'portrait';
        const pdf = new jsPDF({
          orientation,
          unit: 'px',
          format: [w, h],
          compress: true,
        });
        pdf.addImage(pdfDataUrl, 'JPEG', 0, 0, w, h, undefined, 'FAST');
        const pdfBlob = pdf.output('blob');
        folder.file(`${baseName}-${w}x${h}.pdf`, pdfBlob);
      } catch (e) { console.warn('PDF export failed', e); }

      // Generate ZIP
      const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
      const filename = `${baseName}-${w}x${h}-all-formats.zip`;
      triggerDownload(zipBlob, filename);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      console.error('ZIP download failed', err);
      toast.error('Could not generate ZIP. Please try downloading formats individually.');
    } finally {
      setIsDownloading(false);
    }
  }, [drawToCanvas, originalDims, targetWidth, targetHeight, quality, originalFile, canvasToBlob, triggerDownload]);

  // ─── Reset: clear all state and pick another image ───
  const handleReset = useCallback(() => {
    if (originalUrlRef.current && originalUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(originalUrlRef.current);
    }
    setOriginalFile(null);
    setOriginalUrl(null);
    setOriginalDims(null);
    setOriginalSize(0);
    setResizedUrl(null);
    setResizedDims(null);
    setResizedSize(0);
    setError(null);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    // Reset edit mode + adjust + crop state (NEW — task 23)
    setEditMode('resize');
    setBrightness(0);
    setContrast(0);
    setSaturation(0);
    setCropAspect('free');
    setCrop({ x: 0, y: 0, width: 0, height: 0 });
    setCropImgLoaded(false);
    imgRef.current = null;
    originalUrlRef.current = null;
    originalMimeRef.current = null;
  }, []);

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (originalUrlRef.current && originalUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(originalUrlRef.current);
      }
    };
  }, []);

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex h-full flex-col overflow-hidden' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            CONDITIONAL: upload + marketing  OR  split-view workspace
            (Hero + Stats Bar sections removed per user request — upload section
             with 'Resize Your Image Now' title is now the first thing users see)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile ? (
          <>
            {/* SECTION 3A: UPLOAD DROPZONE — now the first section (hero + stats removed) */}
            <section id="tool" className="bg-background scroll-mt-14">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10">
                <div className="text-center max-w-2xl mx-auto mb-4 sm:mb-6">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.2] mb-1 sm:mb-1.5">
                    Resize Your Image Now
                  </h1>
                  <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                    Drop your image, pick a size, download. 100% in your browser.
                  </p>
                </div>

                <div className="max-w-3xl mx-auto">
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                    className={`group relative cursor-pointer qre-dotgrid overflow-hidden rounded-xl border-2 border-dashed transition-all duration-200 px-6 py-12 sm:px-10 sm:py-14 text-center bg-card ${dragOver ? 'border-solid border-primary bg-primary/5 scale-[1.01] shadow-[6px_6px_0_0_color-mix(in_oklab,var(--primary)_35%,transparent)]' : 'border-border hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-[0_10px_30px_-12px_color-mix(in_oklab,var(--primary)_35%,transparent)]'}`}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    aria-label="Upload image: click, drag and drop, or paste from clipboard"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileInput}
                      className="hidden"
                    />

                    {/* Premium custom image icon (self-contained SVG with blue circle bg) */}
                    <div className={`inline-flex items-center justify-center rounded-xl border border-border bg-background p-2.5 shadow-[3px_3px_0_0_color-mix(in_oklab,var(--foreground)_15%,transparent)] mb-4 transition-transform group-hover:scale-105 ${dragOver ? 'scale-110' : ''}`}>
                      {isProcessing ? (
                        <Loader2 className="h-12 w-12 sm:h-14 sm:w-14 animate-spin text-primary" />
                      ) : (
                        <svg viewBox="0 0 64 64" className="h-14 w-14 sm:h-16 sm:w-16 drop-shadow-md" xmlns="http://www.w3.org/2000/svg">
                          <style>{`.s0{fill:#2c37c9}.s1{opacity:0.2}.s2{fill:#bb3053}.s3{fill:#1faaf4}.s4{fill:#FFFFFF}.s5{fill:#4F5D73}.s6{fill:#F5CF87}`}</style>
                          <g>
                            <circle className="s0" cx="32" cy="32" r="32"/>
                          </g>
                          <g className="s1">
                            <g>
                              <polygon className="s2" points="48,26 48,18 16,18 16,26 16,50 48,50"/>
                            </g>
                            <g>
                              <path className="s2" d="M48,14H16c-2.2,0-4,1.8-4,4v8v24c0,2.2,1.8,4,4,4h32c2.2,0,4-1.8,4-4V26v-8C52,15.8,50.2,14,48,14z"/>
                            </g>
                          </g>
                          <g>
                            <g>
                              <path className="s3" d="M16,50c-1.1,0-2-0.9-2-2V16c0-1.1,0.9-2,2-2h32c1.1,0,2,0.9,2,2v32c0,1.1-0.9,2-2,2H16z"/>
                            </g>
                            <g>
                              <path className="s4" d="M48,16v8v24H16V24v-8H48 M48,12H16c-2.2,0-4,1.8-4,4v8v24c0,2.2,1.8,4,4,4h32c2.2,0,4-1.8,4-4V24v-8C52,13.8,50.2,12,48,12L48,12z"/>
                            </g>
                          </g>
                          <g>
                            <rect x="16" y="44" className="s4" width="32" height="4"/>
                          </g>
                          <g>
                            <g>
                              <path className="s5" d="M14,44h34.9v-2.9c0,0-1.7-3-3.3-4.8c-1.2-1.4-2.9-1.8-4.5-0.1l-2.8,2.6l-6-7.6c-2.2-2.8-5.9-2.8-8.1,0L14,44z"/>
                            </g>
                          </g>
                          <g>
                            <circle className="s6" cx="40" cy="24" r="3"/>
                          </g>
                          <g>
                            <path className="s4" d="M48,16v8v24H16V24v-8H48 M48,12H16c-2.2,0-4,1.8-4,4v8v24c0,2.2,1.8,4,4,4h32c2.2,0,4-1.8,4-4V24v-8C52,13.8,50.2,12,48,12L48,12z"/>
                          </g>
                        </svg>
                      )}
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-foreground mb-1.5">
                      {dragOver ? 'Drop your image here' : 'Click to upload, or drag & drop'}
                    </h3>
                    <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto mb-4 leading-relaxed">
                      Your image never leaves your device. You can also paste from clipboard with Ctrl+V (Cmd+V on Mac).
                    </p>

                    {/* Format badges */}
                    <div className="flex flex-wrap justify-center gap-1.5 mb-4">
                      {['JPG', 'PNG', 'WebP', 'GIF', 'BMP'].map((fmt) => (
                        <span key={fmt} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-muted/60 text-muted-foreground border border-border/40">
                          {fmt}
                        </span>
                      ))}
                    </div>

                    {/* Browse button (visual only — entire box is clickable) */}
                    <span className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-xs sm:text-sm font-bold shadow-[3px_3px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-[4px_4px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)]">
                      <ImageIcon className="h-4 w-4" />
                      Browse Image
                    </span>

                    {error && (
                      <div className="mt-4 inline-block text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-1.5">
                        {error}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Demo image — clean text-free illustration with SEO microdata */}
            <ToolDemoImage
              src="/images/image-tools/image-resizer.webp"
              alt="Free online image resizer illustration showing a photo with diagonal resize arrows stretching outward from its corners"
              ariaLabel="image resizer illustration"
              eager={false}
            />

            {/* SECTION 4: FEATURES */}
            <section className="bg-background scroll-mt-14">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
                  <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                    The Best Free Image Resizer
                  </h2>
                  <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                    Six+ output formats, exact pixels, live preview, rotate and flip, ZIP download. No signup, no watermark, no limits. 100% browser-based.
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

            {/* SECTION 5: HOW IT WORKS */}
            <section id="how-it-works" className="bg-muted/20 scroll-mt-14">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
                  <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                    Resize an Image in 3 Steps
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

            {/* SECTION 6: USE CASES */}
            <section className="bg-background scroll-mt-14">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
                  <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                    Resize Images for Every Job
                  </h2>
                  <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                    From web pages to email to social media — get the right size every time.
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

            {/* FAQ section lives at the very end — see SECTION 9 */}

            {/* ═══════════════════════════════════════════════════════════════════
                SECTION 7.5: A-TO-Z GUIDE (long-form SEO content)
                ═══════════════════════════════════════════════════════════════════ */}
            <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to image resizing">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="max-w-4xl mx-auto">
                  <div className="text-center mb-5 sm:mb-8">
                    <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                      Complete Guide
                    </div>
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                      Image Resizer: The Complete A-to-Z Guide
                    </h2>
                    <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                      Everything you need to know about resizing one image — pixels and units, aspect ratio, output formats, and how to keep quality high without signing up.
                    </p>
                  </div>

                  <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                    <h3>What Is an Image Resizer?</h3>
                    <p>
                      An <strong>image resizer</strong> is a tool that takes a single image and changes its
                      width and height so the picture fits a specific target — a square Instagram post,
                      a wide website hero, an email attachment, or just a smaller file. You give it
                      your photo, type the new dimensions, and it gives you back a copy at the new size
                      in the format you picked.
                    </p>
                    <p>
                      Think of it as a digital photocopy machine for one image. You upload the original,
                      decide the new size in <code>pixels</code>, centimetres, millimetres, or inches,
                      and the tool redraws the picture at that size. Unlike heavy desktop editors, our
                      free image resizer online runs fully inside your browser — nothing is installed,
                      nothing is uploaded, and the resized file saves straight to your device in one click.
                    </p>

                    <h3>Why Use Our Free Image Resizer?</h3>
                    <p>Here are six reasons people pick our tool over the alternatives:</p>
                    <ul>
                      <li>
                        <strong>Resize by pixels, cm, mm, or inch.</strong> Type the exact width and
                        height in pixels for web work, or switch the unit to centimetres, millimetres,
                        or inches for print. The tool converts the unit behind the scenes so you never
                        have to open a calculator.
                      </li>
                      <li>
                        <strong>Maintain aspect ratio with one click.</strong> Tick the box and the
                        second dimension fills in automatically. Your image is never stretched or
                        squished — faces stay in proportion, text stays readable.
                      </li>
                      <li>
                        <strong>Rotate and flip while you resize.</strong> Turn the image 90° left, 90°
                        right, or 180°. Mirror it horizontally or vertically. Every transform is
                        combined with the resize in a single live preview, then saved in one click.
                      </li>
                      <li>
                        <strong>Six output formats.</strong> Download as PNG (lossless, transparent),
                        JPG (smallest for photos), WebP (modern, even smaller), PDF (single-page
                        document), BMP (uncompressed), or keep the original format. Or grab all five
                        formats bundled in a single ZIP file.
                      </li>
                      <li>
                        <strong>Social media presets.</strong> One click sets the exact pixels for
                        Instagram Post, Instagram Story, Facebook Post, Facebook Cover, Twitter Post,
                        Twitter Header, LinkedIn Post, LinkedIn Cover, Web Hero, Web Thumbnail, Email,
                        or Avatar. No need to look up the right size.
                      </li>
                      <li>
                        <strong>100% browser-based, no signup, no watermark.</strong> No account, no
                        email, no install. The image never leaves your device. Every resize happens on
                        the HTML5 Canvas inside your browser, and the result saves instantly with no
                        branding stamped on it.
                      </li>
                    </ul>

                    <h3>How Image Resizing Works: A Simple Explanation</h3>
                    <p>
                      Behind the screen, the tool relies on one built-in browser feature: the
                      <strong> HTML5 Canvas API</strong>. When you click Resize, the tool does four
                      things in order:
                    </p>
                    <p>
                      First, it loads your image into memory and reads the original width and height.
                      Second, it computes the new dimensions — either the exact pixels (or cm / mm / in
                      converted to pixels) you typed, or the size from the preset you picked. Third, it
                      draws the image onto a canvas at the new dimensions, applying any rotation or flip
                      at the same time. Fourth, it converts the canvas back into an image file in your
                      chosen format (PNG, JPG, WebP, PDF, BMP, or original) at the quality you selected.
                    </p>
                    <p>
                      All of this happens inside your browser. The original photo never leaves your
                      device. That means your personal pictures, client work, and sensitive material
                      stay completely private — perfect for anything you do not want uploaded to a
                      stranger&apos;s server.
                    </p>

                    <h3>Step-by-Step: Using the Image Resizer</h3>
                    <p>Follow these four steps to resize any image:</p>
                    <ol>
                      <li>
                        <strong>Add your image.</strong> Click the drop zone and pick a file, drag a
                        photo onto the zone, or paste a screenshot with Ctrl/Cmd + V. The original
                        dimensions and file size show up next to the preview.
                      </li>
                      <li>
                        <strong>Set the new size.</strong> Type the exact width or height in pixels (or
                        switch the unit to cm, mm, or inch). Tick <code>Maintain aspect ratio</code> so
                        the other dimension fills in automatically. Or pick a preset to set both
                        dimensions for Instagram, Facebook, Twitter, LinkedIn, or the web in one click.
                      </li>
                      <li>
                        <strong>Rotate, flip, and pick a format.</strong> Use the rotate buttons for
                        90° / 180° turns and the flip buttons for horizontal / vertical mirrors. Then
                        choose PNG, JPG, WebP, PDF, BMP, or Original. Drag the quality slider for JPG
                        and WebP — 80% is a strong default.
                      </li>
                      <li>
                        <strong>Click Download.</strong> The resized file saves straight to your device
                        with no watermark. Or click <code>Download All (ZIP)</code> to get PNG, JPG,
                        WebP, PDF, and BMP versions of the same image in one ZIP archive.
                      </li>
                    </ol>

                    <h3>Real-World Examples of Image Resizing</h3>
                    <p>Here are three real jobs where a single-image resizer saves the day:</p>
                    <ul>
                      <li>
                        <strong>An Instagram post from a 4000px photo.</strong> A creator has a 4000×3000
                        shot from a DSLR. They drop it in, click the Instagram Post preset (1080×1080),
                        tick Maintain Aspect Ratio, and save as quality-85 JPG. The result is a sharp
                        square post under 200 KB — ready to upload with no further editing.
                      </li>
                      <li>
                        <strong>A website hero from a wide landscape.</strong> A developer has a 6000×4000
                        photo for a homepage hero. They set width 1920 with Maintain Aspect Ratio on,
                        rotate 90° to reorient the shot, and save as quality-80 WebP. The file lands at
                        roughly 250 KB — fast to load, sharp on retina screens.
                      </li>
                      <li>
                        <strong>An email attachment that fits the inbox.</strong> A teacher has a 5 MB
                        photo to email to parents. They set width to 600px, pick JPG at 70% quality, and
                        the file drops to about 80 KB. The email sends in seconds and the picture still
                        looks sharp on a phone.
                      </li>
                    </ul>

                    <h3>Who Uses an Image Resizer? Industries and Roles</h3>
                    <p>Lots of people need one image at a specific size. Here are five common groups:</p>
                    <ul>
                      <li>
                        <strong>Social media &amp; content creators.</strong> Influencers and marketers
                        resize one photo at a time for Instagram, Facebook, Twitter, and LinkedIn. The
                        preset buttons make every post land at the correct aspect ratio with no manual
                        math.
                      </li>
                      <li>
                        <strong>Web developers &amp; designers.</strong> Devs resize hero images,
                        thumbnails, og:images, and favicons to exact pixel widths. Designers save logos
                        as transparent PNG at the right dimensions for every slot in the layout.
                      </li>
                      <li>
                        <strong>E-commerce &amp; product sellers.</strong> Sellers resize one product
                        photo to 800×800 or 1000×1000 for a marketplace listing, or change dimensions
                        to match a specific platform requirement before publishing.
                      </li>
                      <li>
                        <strong>Print &amp; office workers.</strong> Office staff resize a scan to A4
                        width in inches, rotate a sideways photo 90°, and export as PDF for an email
                        attachment. No desktop editor needed.
                      </li>
                      <li>
                        <strong>Everyday users.</strong> Anyone with a phone full of huge photos who
                        needs to shrink one for a profile picture, an avatar, a forum signature, or a
                        quick message attachment. Our tool makes that a 10-second job.
                      </li>
                    </ul>

                    <h3>Image Resizer Glossary: Key Terms Explained</h3>
                    <p>These six words show up a lot when people talk about image resizing. Here is what each one means:</p>
                    <dl>
                      <div>
                        <dt><strong>Pixels</strong></dt>
                        <dd>The tiny dots that make up a digital image. An 800×600 image has 800 dots
                        across and 600 dots down. More pixels means sharper, but a bigger file.</dd>
                      </div>
                      <div>
                        <dt><strong>Aspect Ratio</strong></dt>
                        <dd>The ratio of width to height. A 4:3 image is 4 units wide for every 3 units
                        tall. Maintaining aspect ratio means keeping this ratio after resizing so the
                        image does not stretch or squish.</dd>
                      </div>
                      <div>
                        <dt><strong>Maintain Aspect Ratio</strong></dt>
                        <dd>A toggle that locks the width-to-height ratio. When you change one
                        dimension, the other fills in automatically. Turn it off only when you need an
                        exact stretch to a non-matching size.</dd>
                      </div>
                      <div>
                        <dt><strong>Quality</strong></dt>
                        <dd>How much compression is applied to JPG and WebP files. Lower quality = smaller
                        file but more visible artifacts. 70%–90% is a good range for web photos.</dd>
                      </div>
                      <div>
                        <dt><strong>Canvas API</strong></dt>
                        <dd>A built-in browser feature that lets JavaScript draw on a rectangle. We use
                        it to redraw your image at the new dimensions, apply rotate and flip, then save
                        the canvas back as an image file.</dd>
                      </div>
                      <div>
                        <dt><strong>Browser-based</strong></dt>
                        <dd>Runs entirely in your browser. No software is installed, no image is
                        uploaded to a server, and nothing is stored remotely. Everything stays on your
                        device.</dd>
                      </div>
                    </dl>

                    <h3>Tips for Getting the Best Results</h3>
                    <p>Follow these five tips and your resized image will look sharp and load fast:</p>
                    <ul>
                      <li>
                        <strong>Pick the right format for the content.</strong> Photos of people and
                        places look best as JPG or WebP. Logos, screenshots, and graphics with sharp
                        edges look best as PNG (especially when transparency is needed). Use PDF for
                        documents and BMP only when an uncompressed file is required.
                      </li>
                      <li>
                        <strong>Use Maintain Aspect Ratio when you can.</strong> Stretching an image to
                        exact dimensions distorts it. Lock the aspect ratio, set just the width (or
                        pick a preset), and the height fills in for you.
                      </li>
                      <li>
                        <strong>Quality 70%–85% is the sweet spot for JPG.</strong> Below 70% you will
                        see blocky artifacts; above 90% the file size grows with no visible gain. Start
                        at 80% and adjust from there. For WebP, 80% gives an even smaller file at the same
                        sharpness.
                      </li>
                      <li>
                        <strong>Use the zoom slider to check details.</strong> Zoom from 1x to 10x in
                        the preview to confirm the resized image stays sharp where it matters — faces,
                        text, and edges. Better to catch a problem before download than after.
                      </li>
                      <li>
                        <strong>Download all formats in a ZIP when unsure.</strong> If you do not know
                        which format fits the destination, click <code>Download All (ZIP)</code>. You
                        get PNG, JPG, WebP, PDF, and BMP versions of the same resized image in one
                        archive — pick the right one later.
                      </li>
                    </ul>

                    <h3>Common Mistakes to Avoid</h3>
                    <p>These four mistakes cause most resize problems:</p>
                    <ul>
                      <li>
                        <strong>Forgetting to maintain aspect ratio.</strong> If you set width and height
                        both to exact numbers with the toggle off, the image gets stretched. People look
                        too thin or too wide. Always tick Maintain Aspect Ratio for photos.
                      </li>
                      <li>
                        <strong>Picking the wrong output format.</strong> Saving a photo as PNG gives a
                        huge file with no visible benefit. Saving a logo with sharp edges as JPG adds
                        blur around the edges. Match the format to the content.
                      </li>
                      <li>
                        <strong>Setting quality too low.</strong> A 50% JPG is much smaller but has
                        visible blocky artifacts. For anything people will look at, stay above 70%.
                      </li>
                      <li>
                        <strong>Trying to upscale a small image.</strong> If a photo is 400×300 and you
                        ask for 2000×1500, the result will look blurry. The tool can do it, but you
                        cannot add detail that was not in the original — for real upscaling, use a
                        dedicated upscaler tool.
                      </li>
                    </ul>

                    <h3>Image Resizer vs Other Tools</h3>
                    <p>
                      An <strong>image resizer</strong> is the right tool when you need to change image
                      dimensions for one photo — set new width and height in pixels, cm, mm, or inches,
                      apply rotate and flip, and download in a chosen format. It is visual, precise, and
                      perfect for fitting a single picture to a specific slot.
                    </p>
                    <p>
                      A <strong>bulk image resizer</strong> is the better choice when you have many images
                      and they all need the same settings. You drop a folder of files in, set the
                      dimensions once, click once, and get back a single ZIP with every resized image
                      inside. The trade-off is that you do not see a live preview for each one. An
                      <strong>image cropper</strong> is the right tool when you want to cut a region out
                      of a larger picture rather than resize the whole thing. Most users keep all three
                      nearby and pick whichever fits the job at hand.
                    </p>

                    <h3>Ready to Resize Your Image?</h3>
                    <p>
                      You now know what an image resizer is, how it works, who uses it, and what
                      mistakes to avoid. The next step is to try it yourself. Open the tool above, drop
                      your image onto the upload zone, type the new dimensions or pick a preset, then
                      click Download. In a couple of seconds you will have a resized image in the
                      format you picked — free, private, no signup, no watermark, 100% browser-based.
                    </p>
                    <p>
                      <a href="#tool">Jump back to the image resizer above ↑</a>
                    </p>

                  </article>
                </div>
              </div>
            </section>

            {/* SECTION 8.5: RELATED IMAGE TOOLS (before FAQ) */}
            <section className="bg-muted/20 scroll-mt-14">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Related Image Tools</div>
                  <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                    More Free Image Tools
                  </h2>
                  <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                    All free, all browser-based. Pick the right tool for the job.
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-5xl mx-auto">
                  <a href="/image-cropper/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <Crop className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Cropper</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Cut and trim photos</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-rotator/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <RotateCw className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Rotator</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Rotate 90°, 180°, 270°</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-flipper/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <FlipHorizontal className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Flipper</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Flip horizontal or vertical</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/bulk-image-resizer/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <Boxes className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Bulk Image Resizer</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Resize many at once</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-to-pixel/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <Grid3x3 className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Pixel Art</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Retro pixelate effect</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-to-bw/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <Contrast className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">B&amp;W Converter</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Grayscale or threshold</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-to-blur/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <Aperture className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Blur</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Soft or heavy blur</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-upscaler/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <ZoomIn className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Upscaler</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Enlarge 2x / 3x / 4x</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-to-oil-painting/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <Brush className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Oil Painting</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Artistic paint effect</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-to-pdf/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <FileText className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Image to PDF</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Combine images into PDF</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-combiner/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Combiner</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Side by side or stacked</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-color-picker/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <Eye className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Color Picker</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Pick HEX, RGB, HSL</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-collage/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <Grid3x3 className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Collage</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Grid layout maker</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-watermark/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <Lock className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Watermark</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Add text watermark</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-border/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <Boxes className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Border</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Add frame or border</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-splitter/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <Grid3x3 className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Splitter</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Split into grid pieces</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-exif-viewer/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <Camera className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">EXIF Viewer</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">View photo metadata</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-exif-remover/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <Shield className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">EXIF Remover</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Strip GPS and metadata</p>
                      </CardContent>
                    </Card>
                  </a>
                </div>
              </div>
            </section>


            {/* SECTION 9: FAQ */}
            <section className="bg-background scroll-mt-14">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="max-w-3xl mx-auto">
                  <div className="text-center mb-5 sm:mb-8">
                    <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                      Frequently Asked Questions
                    </h2>
                    <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                      Everything you need to know about image resizing.
                    </p>
                  </div>
                  <div className="space-y-2">
                    {FAQ_ITEMS.map((item, i) => (
                      <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                        <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                          <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-180 transition-transform" />
                        </summary>
                        <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                      </details>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 8: FINAL CTA — LAST SECTION (before footer) */}
            <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
                <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">
                  Ready to Resize Your Image?
                </h2>
                <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
                  Free, no signup, no watermark. Resize by pixels, rotate, flip, and download as PNG, JPG, WebP, PDF, BMP, or the original format — or all formats as a ZIP. 100% browser-based.
                </p>
                <a
                  href="#tool"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
                >
                  <ImageIcon className="h-4 w-4" /> Start Now
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </a>
                <div className="mt-4">
                  <div className="text-[10px] sm:text-[11px] text-white/50 mb-2">More free image tools</div>
                  <div className="flex flex-wrap gap-1.5 justify-center max-w-2xl mx-auto">
                    <a href="/image-cropper/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">Image Cropper</a>
                    <a href="/image-rotator/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">Image Rotator</a>
                    <a href="/image-flipper/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">Image Flipper</a>
                    <a href="/bulk-image-resizer/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">Bulk Image Resizer</a>
                    <a href="/image-to-pixel/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">Pixel Art</a>
                    <a href="/image-to-bw/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">B&amp;W Converter</a>
                    <a href="/image-to-blur/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">Image Blur</a>
                    <a href="/image-upscaler/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">Image Upscaler</a>
                    <a href="/image-to-oil-painting/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">Oil Painting</a>
                    <a href="/image-to-pdf/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">Image to PDF</a>
                    <a href="/image-combiner/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">Image Combiner</a>
                    <a href="/image-color-picker/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">Color Picker</a>
                    <a href="/image-collage/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">Image Collage</a>
                    <a href="/image-watermark/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">Image Watermark</a>
                    <a href="/image-border/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">Image Border</a>
                    <a href="/image-splitter/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">Image Splitter</a>
                    <a href="/image-exif-viewer/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">EXIF Viewer</a>
                    <a href="/image-exif-remover/" className="inline-block px-2.5 py-1 text-[10px] sm:text-[11px] text-white/80 bg-white/10 rounded-full hover:bg-white/20 hover:text-white transition-colors">EXIF Remover</a>
                  </div>
                </div>
              </div>
            </section>

            <PremiumFooter />
          </>
        ) : (
          /* ═══════════════════════════════════════════════════════════════════
              SECTION 3B: SPLIT-VIEW WORKSPACE (after image is loaded)
              Left pane (~60%) — full-screen preview on indigo gradient
              Right pane (~40%) — settings sidebar on white bg
              ═══════════════════════════════════════════════════════════════════ */
          <section id="tool" className="flex-1 min-h-0 flex flex-col md:flex-row bg-background">
            {/* ── LEFT PANE: preview on gradient bg ── */}
            {/* Mobile: 55vh min; Desktop: 60vh (unchanged) */}
            <div className="md:flex-1 md:min-h-0 flex flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to min-h-[55vh] md:min-h-[60vh]">
              {/* Decorative blobs */}
              <div className="pointer-events-none absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
              <div className="pointer-events-none absolute bottom-0 right-0 w-48 h-48 rounded-full bg-white/5 blur-3xl" aria-hidden="true" />

              {/* Preview area — flexes to fill. Shows crop overlay in Crop mode OR Presets mode with aspect selected. */}
              <div className="flex-1 min-h-0 flex items-center justify-center p-1.5 sm:p-5 lg:p-7 relative z-10">
                {showCropOverlay && originalUrl && originalDims ? (
                  // CROP MODE — show original image + 8-handle crop rectangle overlay (NEW — task 23)
                  <div className="relative inline-block max-w-full max-h-full" style={{ lineHeight: 0 }}>
                    <img
                      ref={cropImgRef}
                      src={originalUrl}
                      alt="Image to crop — drag handles to select crop area"
                      className="block max-w-full max-h-[calc(55vh-200px)] md:max-h-[72vh] w-auto h-auto object-contain shadow-2xl ring-1 ring-black/10"
                      onLoad={() => setCropImgLoaded(true)}
                    />
                    {/* Crop overlay — 4 dimmed divs around crop rect + crop rect border + 8 handles */}
                    {cropImgLoaded && cropImgSize.w > 0 && cropImgSize.h > 0 && crop.width > 0 && crop.height > 0 && (
                      <CropOverlay
                        dispW={cropImgSize.w}
                        dispH={cropImgSize.h}
                        naturalW={originalDims.width}
                        naturalH={originalDims.height}
                        crop={crop}
                        onCropChange={setCrop}
                        aspectKey={cropAspect}
                      />
                    )}
                  </div>
                ) : resizedUrl ? (
                  <div
                    className="relative max-w-full max-h-full rounded-lg overflow-auto shadow-2xl ring-1 ring-black/10"
                    style={CHECKERBOARD_STYLE}
                  >
                    <img
                      src={resizedUrl}
                      alt="Resized image preview"
                      style={{
                        transform: `scale(${zoom})`,
                        transformOrigin: 'center center',
                      }}
                      className="block max-w-full max-h-[calc(55vh-200px)] md:max-h-[72vh] object-contain transition-transform duration-150"
                    />
                  </div>
                ) : (
                  <Loader2 className="h-8 w-8 animate-spin text-white/80" />
                )}
              </div>
              {/* Floating Quick-Transform Bar — Picsart/Stitch-style (mobile only)
                  Back button integrated as leftmost icon (per user reference image),
                  followed by rotate/flip/zoom controls. Bar sits UNDER the preview. */}
              {editMode !== 'crop' && !showCropOverlay && resizedUrl && (
                <div className="md:hidden shrink-0 relative z-10 px-3 pb-1">
                  <div className="mx-auto max-w-sm flex items-center justify-center gap-1 rounded-full bg-slate-900/90 backdrop-blur-md px-2 py-1 shadow-lg border border-white/10">
                    {/* Back button — leftmost icon (integrated into toolbar per reference image) */}
                    <button type="button" onClick={handleReset} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 active:scale-90 transition-all" aria-label="Pick another image" title="Back">
                      <ArrowLeft className="h-[17px] w-[17px] text-white" />
                    </button>
                    <div className="w-px h-5 bg-white/20" />
                    <button type="button" onClick={handleRotateLeft} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 active:scale-90 transition-all" aria-label="Rotate 90 left">
                      <RotateCcw className="h-[17px] w-[17px] text-white" />
                    </button>
                    <button type="button" onClick={handleRotateRight} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 active:scale-90 transition-all" aria-label="Rotate 90 right">
                      <RotateCw className="h-[17px] w-[17px] text-white" />
                    </button>
                    <button type="button" onClick={handleRotate180} className="px-2 h-7 rounded-full bg-white/10 hover:bg-white/20 active:scale-90 flex items-center justify-center font-bold text-[11px] text-white transition-all" aria-label="Rotate 180">
                      180&deg;
                    </button>
                    <button type="button" onClick={() => setFlipH(!flipH)} className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${flipH ? 'bg-primary/30' : 'hover:bg-white/15'} active:scale-90`} aria-label="Flip horizontal">
                      <FlipHorizontal className="h-[17px] w-[17px] text-white" />
                    </button>
                    <button type="button" onClick={() => setFlipV(!flipV)} className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${flipV ? 'bg-primary/30' : 'hover:bg-white/15'} active:scale-90`} aria-label="Flip vertical">
                      <FlipVertical className="h-[17px] w-[17px] text-white" />
                    </button>
                    <div className="w-px h-5 bg-white/20" />
                    <button type="button" onClick={() => setZoom(zoom >= 10 ? 1 : Math.floor(zoom) + 1)} className="px-2 h-7 rounded-full bg-white/10 hover:bg-white/20 active:scale-90 flex items-center justify-center gap-0.5 text-[11px] font-bold text-white transition-all" aria-label="Cycle zoom 1x to 10x">
                      <ZoomIn className="h-3 w-3" />
                      {zoom.toFixed(0)}x
                    </button>
                  </div>
                </div>
              )}
              {/* Zoom slider — desktop only (mobile uses floating bar's tap-to-cycle) */}
              {editMode !== 'crop' && !showCropOverlay && resizedUrl && (
                <div className="hidden md:block shrink-0 relative z-10 px-3 sm:px-5 lg:px-7 pt-2 pb-1">
                  <div className="mx-auto max-w-md flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1.5">
                    <ZoomIn className="h-4 w-4 text-white/80 shrink-0" />
                    <Slider
                      value={[zoom]}
                      min={1}
                      max={10}
                      step={0.5}
                      onValueChange={(v) => setZoom(v[0] ?? 1)}
                      className="flex-1"
                    />
                    <span className="text-xs font-semibold tabular-nums w-10 text-right text-white/90">{zoom.toFixed(1)}x</span>
                    <button type="button" onClick={() => setZoom(1)} className="shrink-0 rounded-full bg-white/10 hover:bg-white/20 px-2 py-0.5 text-[10px] font-bold text-white/90 transition-colors">Fit</button>
                  </div>
                </div>
              )}
              {/* Info bar — original → resized → saved (desktop only; mobile removed per user request to save vertical space) */}
              <div className="hidden md:block shrink-0 relative z-10 px-3 sm:px-5 lg:px-7 pb-3 sm:pb-5">
                <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] sm:text-xs">
                  {originalDims && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-white/85">
                      <span className="opacity-70">Original:</span>
                      <span className="font-bold tabular-nums">{originalDims.width}×{originalDims.height}</span>
                      <span className="opacity-60">·</span>
                      <span className="tabular-nums">{formatBytes(originalSize)}</span>
                    </span>
                  )}
                  {resizedDims && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/20 px-2.5 py-1 text-white">
                      <span className="opacity-80">Resized:</span>
                      <span className="font-bold tabular-nums">{resizedDims.width}×{resizedDims.height}</span>
                      <span className="opacity-60">·</span>
                      <span className="tabular-nums">{formatBytes(resizedSize)}</span>
                    </span>
                  )}
                  {originalSize > 0 && resizedSize > 0 && resizedSize < originalSize && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 px-2.5 py-1 text-emerald-50">
                      <Zap className="h-3 w-3" />
                      <span className="opacity-90">Saved:</span>
                      <span className="font-bold tabular-nums">{Math.round((1 - resizedSize / originalSize) * 100)}%</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* ── RIGHT PANE: settings sidebar on white bg ── */}
            <div className="md:w-[40%] xl:w-[40%] min-h-0 flex flex-col bg-background border-t md:border-t-0 md:border-l border-border/40">
              {/* Sticky header — title + Back (desktop only; mobile uses Back button integrated into floating quick-transform bar under preview) */}
              <div className="hidden md:flex shrink-0 border-b border-border/40 px-4 sm:px-5 py-3 items-center justify-between bg-background/95 backdrop-blur-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <ImageIcon className="h-4 w-4 text-primary shrink-0" />
                  <span className="text-sm font-bold text-foreground truncate">Image Resizer</span>
                </div>
                <button
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors no-underline"
                  aria-label="Pick another image"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
              </div>

              {/* File info badge — shows filename, original dims, original size (desktop only; mobile hides to free vertical space) */}
              {originalFile && originalDims && (
                <div className="hidden md:block shrink-0 px-4 sm:px-5 py-2 border-b border-border/40 bg-muted/30">
                  <div className="flex items-center gap-2 text-[10px] sm:text-xs text-muted-foreground min-w-0">
                    <FileImage className="h-3.5 w-3.5 shrink-0 text-primary/80" />
                    <span className="font-semibold text-foreground truncate" title={originalFile.name}>
                      {originalFile.name}
                    </span>
                    <span className="opacity-60 shrink-0">·</span>
                    <span className="tabular-nums shrink-0">{originalDims.width}×{originalDims.height}</span>
                    <span className="opacity-60 shrink-0">·</span>
                    <span className="tabular-nums shrink-0">{formatBytes(originalSize)}</span>
                  </div>
                </div>
              )}

              {/* Scrollable settings area — compact on mobile for thumb-zone reachability */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5 space-y-3 sm:space-y-5">
                {/* ── 4-way edit mode toggle: Resize / Crop / Adjust / Presets ── */}
                <div>
                  <Label className="hidden md:block text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Tool Mode</Label>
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
                      title="Crop — cut out a rectangular region of the image"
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

                {/* ═══════════════════════════════════════════════════════════════════
                    MODE-SPECIFIC CONTROLS (NEW — task 23)
                    ═══════════════════════════════════════════════════════════════════ */}
                {editMode === 'resize' ? (
                  <>
                    {/* ── PRIMARY: Dimensions (width + height + aspect lock) ─── task 24 ── */}
                    <div className="space-y-3">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">Dimensions</Label>
                          {/* Unit selector (px / cm / mm / in) — display unit only; internal state stays in pixels */}
                          <div className="flex gap-1">
                            {(['px', 'cm', 'mm', 'in'] as const).map(u => (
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
                                handleWidthChange(toPixels(v, unit));
                              }}
                              className="mt-1 text-sm h-10 tabular-nums"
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
                                handleHeightChange(toPixels(v, unit));
                              }}
                              className="mt-1 text-sm h-10 tabular-nums"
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
                      {originalDims && (
                        <p className="text-[11px] text-muted-foreground">
                          Original: <span className="font-semibold text-foreground tabular-nums">{originalDims.width} × {originalDims.height}</span> px
                        </p>
                      )}
                    </div>

                    {/* Preset size dropdown removed completely — now in Presets mode (4th button).
                        User taps Presets button to access all size presets + crop aspect ratios. */}

                    {/* ── Transform: compact rotate + flip (icon-only) — desktop only, mobile uses floating bar ── */}
                    <div className="hidden md:block border-t border-border/40 pt-4 space-y-2.5">
                      <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">Transform</Label>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-medium text-muted-foreground w-10 shrink-0">Rotate</span>
                        <button
                          type="button"
                          onClick={handleRotateLeft}
                          title="Rotate 90° left (counterclockwise)"
                          aria-label="Rotate 90° left"
                          className={`inline-flex items-center justify-center h-9 w-9 rounded-lg transition-all no-underline ${rotation === 270 ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}
                        >
                          <RotateCcw className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleRotateRight}
                          title="Rotate 90° right (clockwise)"
                          aria-label="Rotate 90° right"
                          className={`inline-flex items-center justify-center h-9 w-9 rounded-lg transition-all no-underline ${rotation === 90 ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}
                        >
                          <RotateCw className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleRotate180}
                          title="Rotate 180°"
                          aria-label="Rotate 180°"
                          className={`inline-flex items-center justify-center h-9 w-9 rounded-lg transition-all no-underline ${rotation === 180 ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}
                        >
                          <RotateCw className="h-4 w-4 scale-x-[-1]" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-medium text-muted-foreground w-10 shrink-0">Flip</span>
                        <button
                          type="button"
                          onClick={toggleFlipH}
                          title="Flip horizontal (mirror left-right)"
                          aria-label="Flip horizontal"
                          className={`inline-flex items-center justify-center h-9 w-9 rounded-lg transition-all no-underline ${flipH ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}
                        >
                          <FlipHorizontal className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={toggleFlipV}
                          title="Flip vertical (mirror top-bottom)"
                          aria-label="Flip vertical"
                          className={`inline-flex items-center justify-center h-9 w-9 rounded-lg transition-all no-underline ${flipV ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}
                        >
                          <FlipVertical className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </>
                ) : editMode === 'crop' ? (
                  /* ═══════════════════════════════════════════════════════════════════
                      CROP MODE CONTROLS (NEW — task 23)
                      ═══════════════════════════════════════════════════════════════════ */
                  <div className="space-y-4">
                    {/* Crop area — X, Y, Width, Height */}
                    <div>
                      <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Crop Area (px)</Label>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor="ir-cx" className="text-[10px] font-semibold">X position</Label>
                          <Input
                            id="ir-cx"
                            type="number"
                            min={0}
                            max={Math.max(0, (originalDims?.width ?? 0) - 1)}
                            value={Math.round(crop.x)}
                            onChange={(e) => {
                              const newX = Math.max(0, Math.min((originalDims?.width ?? 0) - crop.width, parseInt(e.target.value || '0', 10)));
                              setCrop((c) => ({ ...c, x: newX }));
                            }}
                            className="mt-1 text-sm h-10 tabular-nums"
                          />
                        </div>
                        <div>
                          <Label htmlFor="ir-cy" className="text-[10px] font-semibold">Y position</Label>
                          <Input
                            id="ir-cy"
                            type="number"
                            min={0}
                            max={Math.max(0, (originalDims?.height ?? 0) - 1)}
                            value={Math.round(crop.y)}
                            onChange={(e) => {
                              const newY = Math.max(0, Math.min((originalDims?.height ?? 0) - crop.height, parseInt(e.target.value || '0', 10)));
                              setCrop((c) => ({ ...c, y: newY }));
                            }}
                            className="mt-1 text-sm h-10 tabular-nums"
                          />
                        </div>
                        <div>
                          <Label htmlFor="ir-cw" className="text-[10px] font-semibold">Width</Label>
                          <Input
                            id="ir-cw"
                            type="number"
                            min={10}
                            max={originalDims?.width ?? 10}
                            value={Math.round(crop.width)}
                            onChange={(e) => {
                              const ratio = aspectRatioFor(cropAspect);
                              let newW = Math.max(10, Math.min(originalDims?.width ?? 10, parseInt(e.target.value || '0', 10)));
                              let newH = crop.height;
                              if (ratio) newH = Math.max(10, Math.round(newW / ratio));
                              newW = Math.min(newW, originalDims?.width ?? newW);
                              newH = Math.min(newH, originalDims?.height ?? newH);
                              // Shift x left if crop overflows the right edge
                              const maxX = Math.max(0, (originalDims?.width ?? newW) - newW);
                              const maxY = Math.max(0, (originalDims?.height ?? newH) - newH);
                              setCrop((c) => ({ x: Math.min(c.x, maxX), y: Math.min(c.y, maxY), width: newW, height: newH }));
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
                            max={originalDims?.height ?? 10}
                            value={Math.round(crop.height)}
                            onChange={(e) => {
                              const ratio = aspectRatioFor(cropAspect);
                              let newH = Math.max(10, Math.min(originalDims?.height ?? 10, parseInt(e.target.value || '0', 10)));
                              let newW = crop.width;
                              if (ratio) newW = Math.max(10, Math.round(newH * ratio));
                              newW = Math.min(newW, originalDims?.width ?? newW);
                              newH = Math.min(newH, originalDims?.height ?? newH);
                              const maxX = Math.max(0, (originalDims?.width ?? newW) - newW);
                              const maxY = Math.max(0, (originalDims?.height ?? newH) - newH);
                              setCrop((c) => ({ x: Math.min(c.x, maxX), y: Math.min(c.y, maxY), width: newW, height: newH }));
                            }}
                            className="mt-1 text-sm h-10 tabular-nums"
                          />
                        </div>
                      </div>
                      {originalDims && null}
                    </div>

                    {/* Extra hint texts + Reset Crop button removed per user request.
                        Aspect ratio is now in Presets mode. */}

                    {/* Error display (if any) */}
                    {error && (
                      <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                        {error}
                      </div>
                    )}
                  </div>
                ) : editMode === 'adjust' ? (
                  /* ═══════════════════════════════════════════════════════════════════
                      ADJUST MODE CONTROLS (NEW — task 23)
                      ═══════════════════════════════════════════════════════════════════ */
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

                    {/* Reset All + note */}
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => { setBrightness(0); setContrast(0); setSaturation(0); }}
                        disabled={brightness === 0 && contrast === 0 && saturation === 0}
                        title="Reset brightness, contrast, and saturation to 0"
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-foreground text-xs font-semibold transition-colors active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Reset All Adjustments
                      </button>
                      <p className="text-[10px] text-muted-foreground leading-tight">
                        Adjustments apply to the resized image when you download. Combine with resize, rotate, and flip — all transforms stack.
                      </p>
                    </div>

                    {/* Error display (if any) */}
                    {error && (
                      <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                        {error}
                      </div>
                    )}
                  </div>
                ) : (
                  /* ═══════════════════════════════════════════════════════════════════
                      PRESETS MODE — single unified list of crop aspects.
                      Includes basic ratios + social media / web preset sizes.
                      Each sets crop aspect (+ target dimensions for presets).
                      No auto-switching — stays in Presets mode.
                      ═══════════════════════════════════════════════════════════════════ */
                  <div className="space-y-3">
                    <div>
                      <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Crop Aspects & Presets</Label>
                      <p className="text-[10px] text-muted-foreground mb-3 leading-tight">
                        Tap to select. Crop overlay shows on preview. Switch to Crop mode to adjust.
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {CROP_ASPECTS.map((a) => {
                          const isActive = cropAspect === a.key;
                          return (
                            <button
                              key={a.key}
                              type="button"
                              onClick={() => {
                                setCropAspect(a.key);
                                // Initialize crop rect to default (80% centered) with new aspect
                                if (originalDims) {
                                  setCrop(computeDefaultCrop(originalDims, a.key));
                                }
                                // For preset sizes (with presetW/presetH), also set target dimensions
                                if (a.presetW && a.presetH) {
                                  setTargetWidth(a.presetW);
                                  setTargetHeight(a.presetH);
                                }
                                // Stay in Presets mode — no auto-switch
                              }}
                              title={`${a.name} (${a.label}) — ${a.desc}`}
                              className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-all no-underline ${isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}
                            >
                              <div className="flex flex-col min-w-0">
                                <span className="text-[11px] font-bold leading-tight">{a.name}</span>
                                <span className={`text-[9px] leading-tight truncate ${isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                                  {a.desc}
                                </span>
                              </div>
                              <span className={`text-[10px] font-bold tabular-nums shrink-0 ${isActive ? 'text-primary-foreground' : 'text-muted-foreground'}`}>
                                {a.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* ── Reset to Original ── */}
                    {originalDims && (
                      <button
                        type="button"
                        onClick={() => {
                          setTargetWidth(originalDims.width);
                          setTargetHeight(originalDims.height);
                          setMaintainAspect(true);
                          // Stay in Presets mode — totally separated, no auto-switch
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-foreground text-xs font-semibold transition-colors active:scale-95 no-underline"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Reset to Original ({originalDims.width}×{originalDims.height})
                      </button>
                    )}
                  </div>
                )}

              {/* Format + Quality section removed from settings — format is now in the sticky bottom
                  split (Download | Format) on both mobile and desktop. Quality slider shown inline
                  in sticky bottom when JPG/WebP is selected. */}
              </div>

              {/* Sticky bottom — mobile: split into Download (left) + Format (right); desktop: full-width Download */}
              <div className="shrink-0 border-t border-border/40 p-3 sm:p-4 bg-background/95 backdrop-blur-sm">
                {editMode === 'crop' ? (
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={applyCrop}
                      className="col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm"
                    >
                      <Check className="h-4 w-4" /> Apply
                    </button>
                    <button
                      onClick={resetCrop}
                      title="Reset crop to 80% centered"
                      className="inline-flex items-center justify-center gap-1 px-2 py-2.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground text-xs font-semibold transition-colors active:scale-95"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Reset
                    </button>
                    <button
                      onClick={() => setEditMode('resize')}
                      className="inline-flex items-center justify-center gap-1 px-2 py-2.5 rounded-xl bg-transparent hover:bg-muted text-muted-foreground hover:text-foreground text-xs font-semibold transition-colors active:scale-95 border border-border/40"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Split layout — left=Download button, right=Format dropdown (both mobile and desktop) */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={handleDownload}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-3 bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm"
                      >
                        <Download className="h-4 w-4" /> Download
                      </button>
                      <Select value={outputFormat} onValueChange={(v) => setOutputFormat(v as OutputFormat)}>
                        <SelectTrigger className="w-full h-auto py-3 text-sm font-semibold rounded-xl border border-border/40 bg-muted/40">
                          <SelectValue placeholder="Format" />
                        </SelectTrigger>
                        <SelectContent>
                          {(['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as OutputFormat[]).map((fmt) => (
                            <SelectItem key={fmt} value={fmt}>
                              {FORMAT_LABELS[fmt]} — {FORMAT_DESCRIPTIONS[fmt]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Quality slider — only for JPG/WebP (shown inline below the split, both mobile and desktop) */}
                    {showQuality && (
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Quality</label>
                          <span className="text-xs font-bold tabular-nums">{quality}%</span>
                        </div>
                        <Slider
                          value={[quality]}
                          min={10}
                          max={100}
                          step={1}
                          onValueChange={(v) => setQuality(v[0] ?? 92)}
                        />
                        <div className="flex items-center justify-between text-[9px] text-muted-foreground">
                          <span>10 (smaller file)</span>
                          <span>100 (best quality)</span>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </ContentPageShell>
  );
}

// ─── Helper: should this format render with a solid white background? ───────
function needsWhiteBackground(format: OutputFormat, originalMime: string | null): boolean {
  if (format === 'jpg' || format === 'bmp') return true;
  if (format === 'original') {
    return originalMime === 'image/jpeg' || originalMime === 'image/bmp';
  }
  return false;
}

// ─── CropOverlay (NEW — task 23) ─────────────────────────────────────────────
// Renders 4 dimmed divs around the crop rect + a dashed border + 8 drag handles.
// The crop rect is stored in IMAGE coordinates (px relative to natural dims);
// the overlay converts to DISPLAY coordinates using the displayed img's measured
// clientWidth/Height (passed in as dispW/dispH from the parent).
function CropOverlay({
  dispW,
  dispH,
  naturalW,
  naturalH,
  crop,
  onCropChange,
  aspectKey,
}: {
  dispW: number;
  dispH: number;
  naturalW: number;
  naturalH: number;
  crop: CropRect;
  onCropChange: (c: CropRect) => void;
  aspectKey: string;
}) {
  const [drag, setDrag] = useState<{
    handle: CropHandle;
    startClientX: number;
    startClientY: number;
    startCrop: CropRect;
  } | null>(null);

  // Scale = how many image pixels per display pixel
  const scaleX = dispW > 0 && naturalW > 0 ? naturalW / dispW : 1;
  const scaleY = dispH > 0 && naturalH > 0 ? naturalH / dispH : 1;

  // Display-coords of crop rect
  const dispCrop = {
    left: crop.x / scaleX,
    top: crop.y / scaleY,
    width: crop.width / scaleX,
    height: crop.height / scaleY,
  };

  const handleStart = (handle: CropHandle) => (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    setDrag({
      handle,
      startClientX: clientX,
      startClientY: clientY,
      startCrop: { ...crop },
    });
  };

  useEffect(() => {
    if (!drag) return;
    const onMove = (e: MouseEvent | TouchEvent) => {
      e.preventDefault();
      const clientX = 'touches' in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : (e as MouseEvent).clientY;
      const dx = (clientX - drag.startClientX) * scaleX;
      const dy = (clientY - drag.startClientY) * scaleY;
      const aspectRatio = aspectRatioFor(aspectKey);
      const start = drag.startCrop;
      const { x, y, width, height } = start;

      if (drag.handle === 'move') {
        // Move the crop rect without resizing
        const newX = Math.max(0, Math.min(naturalW - width, x + dx));
        const newY = Math.max(0, Math.min(naturalH - height, y + dy));
        onCropChange({ x: Math.round(newX), y: Math.round(newY), width, height });
        return;
      }

      const handle = drag.handle;
      let newX = x, newY = y, newW = width, newH = height;

      // Free-form resize per handle
      if (handle.includes('w')) { newW = width - dx; newX = x + dx; }
      if (handle.includes('e')) { newW = width + dx; }
      if (handle.includes('n')) { newH = height - dy; newY = y + dy; }
      if (handle.includes('s')) { newH = height + dy; }

      // Aspect-ratio lock
      if (aspectRatio !== null) {
        const isHorizHandle = handle === 'e' || handle === 'w' ||
          handle === 'ne' || handle === 'nw' || handle === 'se' || handle === 'sw';
        const isVertHandle = handle === 'n' || handle === 's' ||
          handle === 'ne' || handle === 'nw' || handle === 'se' || handle === 'sw';
        if (isHorizHandle && (!isVertHandle || Math.abs(dx) >= Math.abs(dy))) {
          // Width-driven
          newH = newW / aspectRatio;
        } else {
          // Height-driven
          newW = newH * aspectRatio;
        }
        // Re-anchor opposite edge/corner
        if (handle === 'e' || handle === 'w') {
          // Edge handle: keep center on the perpendicular axis
          newY = y + (height - newH) / 2;
        } else if (handle === 'n' || handle === 's') {
          newX = x + (width - newW) / 2;
        } else if (handle === 'nw') {
          // Top-left: anchor bottom-right
          newX = (x + width) - newW;
          newY = (y + height) - newH;
        } else if (handle === 'ne') {
          // Top-right: anchor bottom-left
          newY = (y + height) - newH;
        } else if (handle === 'sw') {
          // Bottom-left: anchor top-right
          newX = (x + width) - newW;
        }
        // 'se' anchors top-left — newX = x, newY = y already
      }

      // Min size
      const MIN = 10;
      if (newW < MIN) {
        if (handle.includes('w')) newX = (x + width) - MIN;
        newW = MIN;
        if (aspectRatio) newH = newW / aspectRatio;
      }
      if (newH < MIN) {
        if (handle.includes('n')) newY = (y + height) - MIN;
        newH = MIN;
        if (aspectRatio) newW = newH * aspectRatio;
      }
      // Clamp to image bounds
      if (newX < 0) {
        if (aspectRatio) newW += newX; // shrink width by overflow
        newW += newX;
        newX = 0;
        if (aspectRatio) newH = newW / aspectRatio;
      }
      if (newY < 0) {
        newH += newY;
        newY = 0;
        if (aspectRatio) newW = newH * aspectRatio;
      }
      if (newX + newW > naturalW) {
        newW = naturalW - newX;
        if (aspectRatio) newH = newW / aspectRatio;
      }
      if (newY + newH > naturalH) {
        newH = naturalH - newY;
        if (aspectRatio) newW = newH * aspectRatio;
      }
      // Final safety
      newW = Math.max(MIN, Math.min(naturalW, newW));
      newH = Math.max(MIN, Math.min(naturalH, newH));
      newX = Math.max(0, Math.min(naturalW - newW, newX));
      newY = Math.max(0, Math.min(naturalH - newH, newY));

      onCropChange({
        x: Math.round(newX),
        y: Math.round(newY),
        width: Math.round(newW),
        height: Math.round(newH),
      });
    };
    const onUp = () => setDrag(null);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onUp);
    document.addEventListener('touchcancel', onUp);
    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onUp);
      document.removeEventListener('touchcancel', onUp);
    };
  }, [drag, scaleX, scaleY, naturalW, naturalH, aspectKey, onCropChange]);

  // 8 handles + their position styles (larger offset on mobile for touch targets)
  const handles: { key: CropHandle; style: React.CSSProperties }[] = [
    { key: 'nw', style: { left: -10, top: -10, cursor: 'nwse-resize' } },
    { key: 'n',  style: { left: '50%', top: -10, transform: 'translateX(-50%)', cursor: 'ns-resize' } },
    { key: 'ne', style: { right: -10, top: -10, cursor: 'nesw-resize' } },
    { key: 'e',  style: { right: -10, top: '50%', transform: 'translateY(-50%)', cursor: 'ew-resize' } },
    { key: 'se', style: { right: -10, bottom: -10, cursor: 'nwse-resize' } },
    { key: 's',  style: { left: '50%', bottom: -10, transform: 'translateX(-50%)', cursor: 'ns-resize' } },
    { key: 'sw', style: { left: -10, bottom: -10, cursor: 'nesw-resize' } },
    { key: 'w',  style: { left: -10, top: '50%', transform: 'translateY(-50%)', cursor: 'ew-resize' } },
  ];

  return (
    <div className="absolute inset-0 pointer-events-none" style={{ overflow: 'visible' }}>
      {/* 4 dimmed overlays around the crop rect */}
      <div className="absolute bg-black/50 pointer-events-none" style={{ left: 0, top: 0, right: 0, height: dispCrop.top }} />
      <div className="absolute bg-black/50 pointer-events-none" style={{ left: 0, top: dispCrop.top + dispCrop.height, right: 0, bottom: 0 }} />
      <div className="absolute bg-black/50 pointer-events-none" style={{ left: 0, top: dispCrop.top, width: dispCrop.left, height: dispCrop.height }} />
      <div className="absolute bg-black/50 pointer-events-none" style={{ left: dispCrop.left + dispCrop.width, top: dispCrop.top, right: 0, height: dispCrop.height }} />

      {/* Crop rectangle border + draggable body */}
      <div
        className="absolute pointer-events-auto"
        style={{
          left: dispCrop.left,
          top: dispCrop.top,
          width: dispCrop.width,
          height: dispCrop.height,
          border: '2px dashed #ffffff',
          boxShadow: '0 0 0 1px rgba(0,0,0,0.4), 0 0 0 100vmax rgba(0,0,0,0)',
          cursor: 'move',
          touchAction: 'none',
        }}
        onMouseDown={handleStart('move')}
        onTouchStart={handleStart('move')}
      >
        {/* Rule-of-thirds guides */}
        <div className="absolute pointer-events-none" style={{ left: '33.33%', top: 0, bottom: 0, width: 1, background: 'rgba(255,255,255,0.35)' }} />
        <div className="absolute pointer-events-none" style={{ left: '66.66%', top: 0, bottom: 0, width: 1, background: 'rgba(255,255,255,0.35)' }} />
        <div className="absolute pointer-events-none" style={{ top: '33.33%', left: 0, right: 0, height: 1, background: 'rgba(255,255,255,0.35)' }} />
        <div className="absolute pointer-events-none" style={{ top: '66.66%', left: 0, right: 0, height: 1, background: 'rgba(255,255,255,0.35)' }} />

        {/* 8 drag handles — larger on mobile for touch (w-5 h-5 = 20px), smaller on desktop (sm:w-3 sm:h-3 = 12px) */}
        {handles.map(({ key, style }) => (
          <div
            key={key}
            onMouseDown={handleStart(key)}
            onTouchStart={handleStart(key)}
            className="absolute w-5 h-5 sm:w-3 sm:h-3 bg-white border border-black/40 rounded-sm hover:scale-125 transition-transform"
            style={{ ...style, zIndex: 10, touchAction: 'none' }}
          />
        ))}
      </div>
    </div>
  );
}
