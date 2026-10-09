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
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  Image as ImageIcon,
  Upload,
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
} from 'lucide-react';
import { toast } from 'sonner';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Layers, label: 'PNG · JPG · WebP · PDF · BMP', detail: 'Five+ output formats' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'Instant Resize', detail: 'Live preview, no waiting' },
];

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

const CROP_ASPECTS: { key: string; label: string }[] = [
  { key: 'free', label: 'Free' },
  { key: '1:1', label: '1:1' },
  { key: '4:3', label: '4:3' },
  { key: '16:9', label: '16:9' },
  { key: '3:2', label: '3:2' },
  { key: '9:16', label: '9:16' },
  { key: '2:3', label: '2:3' },
];

function aspectRatioFor(key: string): number | null {
  switch (key) {
    case '1:1': return 1;
    case '4:3': return 4 / 3;
    case '16:9': return 16 / 9;
    case '3:2': return 3 / 2;
    case '9:16': return 9 / 16;
    case '2:3': return 2 / 3;
    default: return null;
  }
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

const PRESET_SIZES: { name: string; w: number; h: number }[] = [
  { name: 'Instagram Post', w: 1080, h: 1080 },
  { name: 'Instagram Story', w: 1080, h: 1920 },
  { name: 'Facebook Post', w: 1200, h: 630 },
  { name: 'Facebook Cover', w: 828, h: 315 },
  { name: 'Twitter Post', w: 1200, h: 675 },
  { name: 'Twitter Header', w: 1500, h: 500 },
  { name: 'LinkedIn Post', w: 1200, h: 627 },
  { name: 'LinkedIn Cover', w: 1584, h: 396 },
  { name: 'Web Hero', w: 1920, h: 1080 },
  { name: 'Web Thumbnail', w: 640, h: 360 },
  { name: 'Email', w: 600, h: 400 },
  { name: 'Avatar', w: 400, h: 400 },
];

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
  const [selectedPreset, setSelectedPreset] = useState<string>('');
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
    setSelectedPreset('');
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
    setSelectedPreset('');
  }, [originalDims, maintainAspect]);

  const handleHeightChange = useCallback((raw: number) => {
    if (!originalDims) return;
    const h = Math.max(1, Math.min(10000, Math.round(raw) || 1));
    setTargetHeight(h);
    if (maintainAspect) {
      setTargetWidth(Math.max(1, Math.round((h * originalDims.width) / originalDims.height)));
    }
    setSelectedPreset('');
  }, [originalDims, maintainAspect]);


  const applyPreset = useCallback((w: number, h: number) => {
    setTargetWidth(w);
    setTargetHeight(h);
  }, []);

  // Preset dropdown select (task 24 — replaces 12-button grid)
  const handlePresetSelect = useCallback((name: string) => {
    const preset = PRESET_SIZES.find((p) => p.name === name);
    if (!preset) {
      setSelectedPreset('');
      return;
    }
    setSelectedPreset(name);
    applyPreset(preset.w, preset.h);
  }, [applyPreset]);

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

  // When entering crop mode, initialize crop rect to default (80% centered)
  useEffect(() => {
    if (editMode !== 'crop') {
      setCropImgLoaded(false);
      setCropImgSize({ w: 0, h: 0 });
      return;
    }
    if (originalDims) {
      setCrop(computeDefaultCrop(originalDims, cropAspect));
    }
  }, [editMode, originalDims, cropAspect, computeDefaultCrop]);

  // Measure the displayed crop image's clientWidth/Height + track with ResizeObserver
  // so the crop overlay stays aligned when the layout changes
  useEffect(() => {
    if (editMode !== 'crop' || !cropImgLoaded) return;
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
  }, [editMode, cropImgLoaded]);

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
    setSelectedPreset('');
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
        {!originalFile && (
        <>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (marketing landing — only when no image loaded)
            ═══════════════════════════════════════════════════════════════════ */}
        <ScrollFadeSection className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              {/* Social proof */}
              <div className="flex justify-center mb-2 sm:mb-3">
                <div className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-white/[0.08]" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400" /> PNG · JPG · WebP · PDF · BMP
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> Free · No Signup
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-300/90 font-semibold">
                    <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> No Watermark
                  </span>
                </div>
              </div>

              {/* Headline */}
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">
                Free Image Resizer
              </h1>

              {/* Subtitle */}
              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Resize any image by exact pixels or presets. Keep aspect ratio. Rotate and flip. Download as PNG, JPG, WebP, PDF, BMP, or keep the original format — or grab all formats in a ZIP. 100% browser-based — your photos never leave your device.
              </p>

              {/* CTA buttons */}
              <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                <a
                  href="#tool"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
                >
                  <ImageIcon className="h-4 w-4" /> Start Resizing
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </a>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white/10 border-2 border-white/30 text-white hover:bg-white/20 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-all no-underline"
                >
                  <Layers className="h-4 w-4" /> How It Works
                </a>
              </div>

              {/* Stats row */}
              <div className="hidden lg:grid mt-6 pt-4 border-t border-white/10 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">6+</span>
                  <span className="text-[10px] text-white/60">Output Formats</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">100%</span>
                  <span className="text-[10px] text-white/60">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">1–100%</span>
                  <span className="text-[10px] text-white/60">Scale Range</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">$0</span>
                  <span className="text-[10px] text-white/60">Cost Forever</span>
                </div>
              </div>
            </div>
          </div>
        </ScrollFadeSection>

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
        </>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            CONDITIONAL: upload + marketing  OR  split-view workspace
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile ? (
          <>
            {/* SECTION 3A: UPLOAD DROPZONE */}
            <section id="tool" className="bg-background scroll-mt-14">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10">
                <div className="text-center max-w-2xl mx-auto mb-4 sm:mb-6">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Image Resizer Tool</div>
                  <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                    Resize Your Image Now
                  </h2>
                  <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                    Drop your image, pick a size, download. 100% in your browser.
                  </p>
                </div>

                <div className="max-w-5xl mx-auto">
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                    className={`cursor-pointer rounded-2xl border-2 border-dashed transition-all p-8 sm:p-12 text-center ${dragOver ? 'border-primary bg-primary/5' : 'border-border/60 hover:border-border bg-muted/20'}`}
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
                    <div className="inline-flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl bg-primary/10 text-primary mb-3">
                      {isProcessing ? <Loader2 className="h-6 w-6 animate-spin" /> : <Upload className="h-6 w-6" />}
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-foreground mb-1">
                      {dragOver ? 'Drop your image here' : 'Click, drop, or paste an image'}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-muted-foreground max-w-md mx-auto">
                      Supports JPG, PNG, WebP, GIF, and BMP. You can also paste a screenshot with Ctrl+V (Cmd+V on Mac). Your image never leaves your device.
                    </p>
                    {error && (
                      <div className="mt-3 inline-block text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-1.5">
                        {error}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 4: FEATURES */}
            <section className="bg-background scroll-mt-14">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
                  <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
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
                  <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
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
                  <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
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

            {/* SECTION 6.5: RELATED IMAGE TOOLS */}
            <section className="bg-muted/20 scroll-mt-14">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Related Image Tools</div>
                  <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                    More Free Image Tools
                  </h2>
                  <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                    All free, all browser-based. Pick the right tool for the job.
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-3xl mx-auto">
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
                </div>
              </div>
            </section>

            {/* SECTION 7: FAQ */}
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

            {/* SECTION 8: FINAL CTA */}
            <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
                <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">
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
                <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
                  More free image tools —{' '}
                  <a href="/image-cropper/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Cropper</a>{' · '}
                  <a href="/image-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Rotator</a>{' · '}
                  <a href="/image-flipper/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Flipper</a>{' · '}
                  <a href="/bulk-image-resizer/" className="text-white/80 underline underline-offset-2 hover:text-white">Bulk Image Resizer</a>{' · '}
                  <a href="/image-to-pixel/" className="text-white/80 underline underline-offset-2 hover:text-white">Pixel Art</a>{' · '}
                  <a href="/image-to-bw/" className="text-white/80 underline underline-offset-2 hover:text-white">B&amp;W Converter</a>{' · '}
                  <a href="/image-to-blur/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Blur</a>{' · '}
                  <a href="/image-upscaler/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Upscaler</a>{' · '}
                  <a href="/image-to-oil-painting/" className="text-white/80 underline underline-offset-2 hover:text-white">Oil Painting</a>{' · '}
                  <a href="/image-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">Image to PDF</a>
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

              {/* Preview area — flexes to fill. In crop mode, shows the ORIGINAL image with crop overlay. */}
              <div className="flex-1 min-h-0 flex items-center justify-center p-1.5 sm:p-5 lg:p-7 relative z-10">
                {editMode === 'crop' && originalUrl && originalDims ? (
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
              {editMode !== 'crop' && resizedUrl && (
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
              {editMode !== 'crop' && resizedUrl && (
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

                    {/* ── Preset size dropdown (desktop only; mobile removed per user request) ── */}
                    <div className="hidden md:block border-t border-border/40 pt-4">
                      <Label htmlFor="ir-preset" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Preset size</Label>
                      <Select value={selectedPreset} onValueChange={handlePresetSelect}>
                        <SelectTrigger id="ir-preset" className="w-full h-10 text-sm">
                          <SelectValue placeholder="Select a preset..." />
                        </SelectTrigger>
                        <SelectContent>
                          {PRESET_SIZES.map((preset) => (
                            <SelectItem key={preset.name} value={preset.name}>
                              {preset.name} ({preset.w}×{preset.h})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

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
                      {originalDims && (
                        <p className="mt-2 text-[11px] text-muted-foreground">
                          Image size: <span className="font-semibold text-foreground tabular-nums">{originalDims.width} × {originalDims.height}</span> px. Drag handles on the preview to crop visually, or type exact values.
                        </p>
                      )}
                    </div>

                    {/* Aspect ratio lock */}
                    <div>
                      <Label htmlFor="ir-caspect" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Aspect Ratio Lock</Label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {CROP_ASPECTS.map((a) => (
                          <button
                            key={a.key}
                            type="button"
                            onClick={() => {
                              setCropAspect(a.key);
                              // Re-fit the current crop rect to the new aspect ratio
                              if (originalDims) {
                                const ratio = aspectRatioFor(a.key);
                                if (ratio) {
                                  let newW = crop.width;
                                  let newH = Math.round(newW / ratio);
                                  if (newH > originalDims.height) {
                                    newH = originalDims.height;
                                    newW = Math.round(newH * ratio);
                                  }
                                  if (newW > originalDims.width) {
                                    newW = originalDims.width;
                                    newH = Math.round(newW / ratio);
                                  }
                                  const newX = Math.min(crop.x, originalDims.width - newW);
                                  const newY = Math.min(crop.y, originalDims.height - newH);
                                  setCrop({ x: newX, y: newY, width: newW, height: newH });
                                }
                              }
                            }}
                            title={a.key === 'free' ? 'Free-form crop — no aspect lock' : `Lock crop to ${a.key} aspect ratio`}
                            className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold transition-all no-underline ${cropAspect === a.key ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}
                          >
                            {a.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Hint about dragging */}
                    <div className="rounded-lg bg-muted/40 border border-border/40 px-3 py-2 text-[11px] text-muted-foreground leading-relaxed">
                      Drag the handles on the preview to define the crop region. The dark overlay shows what will be removed. Click <span className="font-semibold text-foreground">Apply Crop</span> below to crop the image — the result becomes the new original.
                    </div>

                    {/* Reset crop button */}
                    <button
                      type="button"
                      onClick={resetCrop}
                      title="Reset crop to 80% centered"
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-foreground text-xs font-semibold transition-colors active:scale-95"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Reset Crop
                    </button>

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
                      PRESETS MODE — grid of preset size buttons (social media, web, etc.)
                      Tapping a preset applies it and switches back to Resize mode.
                      ═══════════════════════════════════════════════════════════════════ */
                  <div className="space-y-4">
                    {/* ── Size Presets — applies dimensions and switches to Resize mode ── */}
                    <div>
                      <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Preset Sizes</Label>
                      <p className="text-[10px] text-muted-foreground mb-3 leading-tight">
                        Tap a preset to apply it. Dimensions update instantly in Resize mode.
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {PRESET_SIZES.map((preset) => {
                          const isActive = selectedPreset === preset.name;
                          return (
                            <button
                              key={preset.name}
                              type="button"
                              onClick={() => {
                                handlePresetSelect(preset.name);
                                setEditMode('resize');
                              }}
                              title={`${preset.name} — ${preset.w}×${preset.h}px`}
                              className={`flex flex-col items-start gap-0.5 p-2.5 rounded-lg text-left transition-all no-underline ${isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}
                            >
                              <span className="text-[11px] font-bold leading-tight">{preset.name}</span>
                              <span className={`text-[10px] tabular-nums ${isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                                {preset.w}×{preset.h}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* ── Crop Aspect Ratios — sets aspect and switches to Crop mode ── */}
                    <div className="border-t border-border/40 pt-4">
                      <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Crop Aspect Ratios</Label>
                      <p className="text-[10px] text-muted-foreground mb-3 leading-tight">
                        Tap an aspect to start cropping with that ratio.
                      </p>
                      <div className="grid grid-cols-4 gap-1.5">
                        {CROP_ASPECTS.map((a) => {
                          const isActive = cropAspect === a.key && editMode === 'crop';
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
                                setEditMode('crop');
                              }}
                              title={a.key === 'free' ? 'Free-form crop — no aspect lock' : `Crop with ${a.key} aspect ratio`}
                              className={`px-2 py-2 rounded-lg text-[11px] font-semibold transition-all no-underline ${isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}
                            >
                              {a.label}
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
                          setSelectedPreset('');
                          setTargetWidth(originalDims.width);
                          setTargetHeight(originalDims.height);
                          setMaintainAspect(true);
                          setEditMode('resize');
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-foreground text-xs font-semibold transition-colors active:scale-95 no-underline"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Reset to Original ({originalDims.width}×{originalDims.height})
                      </button>
                    )}
                  </div>
                )}

              {/* Format + Quality (scrollable with settings) — desktop only on mobile; mobile format is in sticky bottom split */}
              <div className="space-y-2 pt-4 mt-2 border-t border-border/40">
                {editMode !== 'crop' && (
                  <>
                    {/* Format selector — Desktop: 6-button grid (mobile uses split download bottom with format dropdown) */}
                    <div className="hidden md:grid grid-cols-6 gap-1">
                      {(['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as OutputFormat[]).map((fmt) => {
                        const isActive = outputFormat === fmt;
                        return (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => setOutputFormat(fmt)}
                            title={FORMAT_DESCRIPTIONS[fmt]}
                            className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all no-underline text-center ${isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}
                          >
                            {FORMAT_LABELS[fmt]}
                          </button>
                        );
                      })}
                    </div>

                    {/* Quality slider — only for JPG/WebP (lossless formats like PNG/BMP ignore it) */}
                    {showQuality && (
                      <div className="space-y-2 pt-1">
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
                        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                          <span>10 (smaller file)</span>
                          <span>100 (best quality)</span>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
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
                    {/* Mobile: split layout — left=Download button, right=Format dropdown */}
                    <div className="md:hidden grid grid-cols-2 gap-2">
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

                    {/* Desktop: full-width Download button with format label */}
                    <button
                      onClick={handleDownload}
                      className="hidden md:w-full md:inline-flex md:items-center md:justify-center gap-1.5 px-5 py-3 bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm"
                    >
                      <Download className="h-4 w-4" /> Download {FORMAT_LABELS[outputFormat]}
                    </button>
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
