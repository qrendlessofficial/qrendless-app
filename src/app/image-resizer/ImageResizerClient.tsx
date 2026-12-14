'use client';

import { useState, useCallback, useRef, useEffect, useDeferredValue, useLayoutEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import ImageToolNavRail from '@/components/shared/ImageToolNavRail';
import {
  exitDashboardMode,
  getImageDashboard,
  IMAGE_DASH_EVENT,
  markDashboardEntry,
  peekRailArrival,
  resolveDashboardArrival,
  setImageDashboard,
} from '@/lib/image-dashboard';
import { setImageHandoff, useAdoptImageHandoff, clearImageHandoff, getImageHandoffSync, type HandoffPreview } from '@/lib/image-handoff';
import ImageCarryOverWorkspace from '@/components/shared/ImageCarryOverWorkspace';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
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
  MousePointerClick,
  FileDown,
  RotateCw,
  RotateCcw,
  FlipHorizontal,
  FlipVertical,
  Crop,
  Maximize,
  FileImage,
  Eye,
  Camera,
  Smartphone,
  Lock,
  Sun,
  Contrast,
  Droplets,
  Check,
  SlidersHorizontal,
  RefreshCw,
  // ── Icons for the sibling image tools ──
  Grid3x3,
  ZoomIn,
} from '@/components/shared/sprite-icons';
import { toast } from 'sonner';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList, RelatedToolGrid } from '@/components/shared/ToolLanding';
import { DEFAULT_RELATED_TOOLS } from '@/components/shared/ImageToolShell';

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
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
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

// Short sub-labels shown under each format name in the Output Format boxes
const OUTPUT_FORMAT_SHORT: Record<OutputFormat, string> = {
  original: 'Keep source',
  png: 'Lossless',
  jpg: 'Smallest',
  webp: 'Modern',
  pdf: 'Document',
  bmp: 'Archive',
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

// ─── Load limits (module scope — stable identities, no useCallback dep churn) ──
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB — reasonable for any image
const MAX_DIMENSION = 50000; // 50,000px — browsers cap at ~32k-65k anyway
const MAX_TOTAL_PIXELS = 100000000; // 100MP total area — matches the 10000×10000 canvas clamp; larger canvases render blank/crash in many browsers (e.g. iOS Safari)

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
  // resizedDims/resizedSize removed — info pills deleted (clean preview)
  // tool settings
  // selectedPreset removed — preset selection now tracked via cropAspect state
  const [targetWidth, setTargetWidth] = useState<number>(0);
  const [targetHeight, setTargetHeight] = useState<number>(0);
  const [maintainAspect, setMaintainAspect] = useState<boolean>(true);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('original');
  // Quality slider — only active for JPG/WebP (lossless formats ignore it).
  // Default 100 = no compression — the download matches the preview exactly.
  const [quality, setQuality] = useState<number>(100);
  const showQuality = outputFormat === 'jpg' || outputFormat === 'webp';
  // Display unit for width/height inputs (internal targetWidth/targetHeight stay in PIXELS)
  const [unit, setUnit] = useState<'px' | 'cm' | 'mm' | 'in'>('px');
  const [rotation, setRotation] = useState<number>(0); // 0, 90, 180, 270
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);
  // PDF-rotator-style spin animation: each tap spins its arrow icon a further
  // 90° in the direction it turns, so repeated-tap stacking is visible at a glance.
  const [spinCw, setSpinCw] = useState<number>(0);
  const [spinCcw, setSpinCcw] = useState<number>(0);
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
  // ── Dashboard mode ('imgDash' sessionStorage flag — session-gated, same
  // rules as ImageToolShell): arriving via the nav rail keeps the dashboard
  // open with a SMALL "add image" upload box instead of the full landing.
  // Direct URL access / hub links / crawlers always render the landing
  // (stale flags cleared, SSR untouched). Closing the rail without a carried
  // image exits the session.
  const [dashMode, setDashMode] = useState(false);
  const useDashSync = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
  useDashSync(() => {
    // Mount-time session resolution; event re-syncs read the flag only.
    const arrived = resolveDashboardArrival();
    const sync = () => {
      if (!originalFile) setDashMode(getImageDashboard());
    };
    if (!originalFile) setDashMode(arrived);
    window.addEventListener(IMAGE_DASH_EVENT, sync);
    return () => window.removeEventListener(IMAGE_DASH_EVENT, sync);
  }, [originalFile]);
  // A workspace with a loaded image IS the dashboard: publish that state so
  // EVERY tool-switch affordance (rail, SiteNav dropdown, related links)
  // lands the target tool in its workspace with the carried image — never
  // the landing + fresh upload box (ImageToolShell parity).
  useEffect(() => {
    if (originalFile) {
      setImageDashboard(true);
      markDashboardEntry();
    }
  }, [originalFile]);
  // ── Carry-over frame (dashboard rail hop — ImageCarryOverWorkspace) ──
  // While this tool re-adopts the carried image after a sidebar switch, the
  // frame keeps the workspace visually OPEN (rail + carried image + settings
  // skeleton) instead of flashing the upload box — the page reads as "only
  // the settings section changed" (ImageToolShell parity). Rail hops only:
  // peekRailArrival() is an in-memory stamp the nav rail sets at click time;
  // reloads / direct visits get a fresh module, so they never take this path.
  const [carryOver, setCarryOver] = useState<HandoffPreview | null>(null);
  useDashSync(() => {
    if (!originalFile && peekRailArrival()) {
      const p = getImageHandoffSync();
      if (p) setCarryOver(p);
    }
    // (deps intentionally empty: one-shot mount-time read)
  }, []);
  // Failsafes — never a stuck skeleton: adoption completes (originalFile
  // flips and the real workspace branch takes over), the blob fails to render
  // (img onError), or adoption stalls (timeout → normal dashboard upload box).
  useEffect(() => {
    if (!carryOver) return;
    const t = window.setTimeout(() => setCarryOver(null), 3000);
    return () => window.clearTimeout(t);
  }, [carryOver]);
  // Zoom slider — 1x to 10x image zoom (view control, NOT resize). Pannable when zoomed in.
  const [zoom, setZoom] = useState<number>(1);
  // Deferred width/height for non-blocking canvas rendering (fixes slider lag)
  const deferredWidth = useDeferredValue(targetWidth);
  const deferredHeight = useDeferredValue(targetHeight);
  // refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const originalUrlRef = useRef<string | null>(null);
  const areaCapToastRef = useRef<boolean>(false);

  // keep original URL ref in sync for cleanup on unmount
  useEffect(() => { originalUrlRef.current = originalUrl; }, [originalUrl]);

  // ─── Core drawing routine: resize + rotate + flip + adjust on a fresh canvas ───
  const drawToCanvas = useCallback((): HTMLCanvasElement | null => {
    const img = imgRef.current;
    if (!img || !originalDims) return null;
    const reqW = Math.max(1, Math.min(10000, deferredWidth || originalDims.width));
    const reqH = Math.max(1, Math.min(10000, deferredHeight || originalDims.height));
    let w = reqW;
    let h = reqH;
    // Total-area cap (100 MP) — keeps the canvas renderable on every device.
    // Without it, extreme width/height combos (e.g. 10000×40000 from a narrow
    // original) create an un-renderable canvas that freezes the page.
    if (w * h > MAX_TOTAL_PIXELS) {
      const s = Math.sqrt(MAX_TOTAL_PIXELS / (w * h));
      w = Math.max(1, Math.floor(w * s));
      h = Math.max(1, Math.floor(h * s));
    }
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
    if (w * h !== reqW * reqH) {
      // Area cap reduced the output — inform the user (throttled)
      if (!areaCapToastRef.current) {
        areaCapToastRef.current = true;
        setTimeout(() => { areaCapToastRef.current = false; }, 4000);
        toast.info('Very large output — capped to keep the browser responsive.');
      }
    }
    return canvas;
  }, [originalDims, deferredWidth, deferredHeight, rotation, flipH, flipV, outputFormat, brightness, contrast, saturation]);

// ─── Load file: validate, create object URL, decode image dimensions ───
// Security: MIME type validation + file size limit (50MB DoS protection) +
// dimension limit (prevent browser crash from extremely large images)
  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please pick an image file (JPG, PNG, WebP, GIF, or BMP).');
      return;
    }
    if (file.type === 'image/svg+xml') {
      setError('SVG files are not supported — please pick a raster image (JPG, PNG, WebP, GIF, or BMP).');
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
    setRotation(0);
    setSpinCw(0);
    setSpinCcw(0);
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
    setImageHandoff(file);
    setOriginalFile(file);
    setOriginalSize(file.size);
    originalMimeRef.current = file.type || null;
    const url = URL.createObjectURL(file);
    setOriginalUrl(url);
    originalUrlRef.current = url;
    // Shared failure path: revoke the blob URL and clear the half-loaded file
    // state so the user returns to the upload view where the error is visible
    // (previously a corrupt/oversized file left a stuck empty workspace).
    const fail = (msg: string) => {
      setError(msg);
      setIsProcessing(false);
      URL.revokeObjectURL(url);
      originalUrlRef.current = null;
      setOriginalUrl(null);
      setOriginalFile(null);
      setOriginalSize(0);
    };
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (!w || !h) {
        fail("Could not read that image's dimensions. Try a different file.");
        return;
      }
      // Security: reject extremely large images (DoS protection — prevents browser crash)
      if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
        fail(`Image dimensions too large (${w}×${h}). Maximum is ${MAX_DIMENSION}px per side.`);
        return;
      }
      // Security: reject images beyond the total-pixel area the canvas can render
      // (drawToCanvas caps at 10000×10000 = 100MP; beyond that canvases go blank)
      if (w * h > MAX_TOTAL_PIXELS) {
        fail(`Image is too large to process (${w}×${h} ≈ ${Math.round((w * h) / 1000000)} megapixels). Maximum is 100 MP.`);
        return;
      }
      if (w * h > 50000000) {
        toast.info('Very large image — resizing may take a moment.');
      }
      setOriginalDims({ width: w, height: h });
      setTargetWidth(w);
      setTargetHeight(h);
      imgRef.current = img;
      setIsProcessing(false);
    };
    img.onerror = () => {
      fail('Could not load that image. Try a different file.');
    };
    img.src = url;
  }, []);
  // Dashboard carry-over: adopt the image the user brought from another
  // image tool (arrived via the sidebar rail — imgDash flag set).
  useAdoptImageHandoff(loadFile);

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
      // Cap the derived dimension at 10000px — prevents a small/tall original
      // from producing an enormous canvas that freezes or crashes the page.
      setTargetHeight(Math.min(10000, Math.max(1, Math.round((w * originalDims.height) / originalDims.width))));
    }
  }, [originalDims, maintainAspect]);

  const handleHeightChange = useCallback((raw: number) => {
    if (!originalDims) return;
    const h = Math.max(1, Math.min(10000, Math.round(raw) || 1));
    setTargetHeight(h);
    if (maintainAspect) {
      setTargetWidth(Math.min(10000, Math.max(1, Math.round((h * originalDims.width) / originalDims.height))));
    }
  }, [originalDims, maintainAspect]);


  // applyPreset + handlePresetSelect removed — preset selection now handled inline
  // in the crop aspects onClick (sets cropAspect + target dimensions directly)

  const handleRotateLeft = useCallback(() => {
    setRotation((r) => (r - 90 + 360) % 360);
    setSpinCcw((s) => s - 90);
  }, []);
  const handleRotateRight = useCallback(() => {
    setRotation((r) => (r + 90) % 360);
    setSpinCw((s) => s + 90);
  }, []);
  const handleRotate180 = useCallback(() => {
    setRotation((r) => (r + 180) % 360);
    setSpinCw((s) => s + 180);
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
    w = Math.min(dims.width, Math.max(1, w));
    h = Math.min(dims.height, Math.max(1, h));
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
    // NOTE: crop.width/crop.height intentionally NOT dependencies — including
    // them re-ran this effect on every drag/keyboard crop change and snapped
    // the crop rect back to the default 80% box mid-edit (crop was unusable).
  }, [editMode, originalDims, cropAspect, computeDefaultCrop]);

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
    // Convert to a blob → File → load as the new original.
    // Keeps the ORIGINAL format (a JPG upload stays JPG after cropping —
    // no silent format change). GIF/unsupported → PNG fallback.
    const wantedMime = mimeForFormat('original', originalMimeRef.current);
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not export cropped image. Please try again.');
        return;
      }
      const type = blob.type || 'image/png';
      const extMap: Record<string, string> = {
        'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/bmp': 'bmp', 'image/png': 'png',
      };
      const ext = extMap[type] ?? 'png';
      const baseName = (originalFile?.name?.replace(/\.[^.]+$/, '') || 'image');
      const file = new File([blob], `${baseName}-cropped.${ext}`, { type });
      toast.success('Crop applied — you can now resize or download.');
      loadFile(file);
    }, wantedMime);
  }, [imgRef, originalDims, crop, originalFile, loadFile]);

  // ─── Live preview: redraw resized+transformed image on every settings change ───
  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const timer = setTimeout(() => {
      const canvas = drawToCanvas();
      if (!canvas) return;
      // PREVIEW DOWNSCALE — encoding the full output (up to 100 MP) on every
      // settings change froze the UI for seconds (giant toDataURL string
      // churn). Same guard as the cropper (MAX_PREVIEW_DIM): encode a
      // ≤2000px preview only. Downloads keep full resolution — they go
      // through canvasToBlob on the uncapped canvas.
      const MAX_PREVIEW_DIM = 2000;
      const maxSide = Math.max(canvas.width, canvas.height);
      let previewCanvas = canvas;
      if (maxSide > MAX_PREVIEW_DIM) {
        const scale = MAX_PREVIEW_DIM / maxSide;
        previewCanvas = document.createElement('canvas');
        previewCanvas.width = Math.max(1, Math.round(canvas.width * scale));
        previewCanvas.height = Math.max(1, Math.round(canvas.height * scale));
        const pctx = previewCanvas.getContext('2d');
        if (pctx) {
          pctx.imageSmoothingEnabled = true;
          pctx.imageSmoothingQuality = 'high';
          pctx.drawImage(canvas, 0, 0, previewCanvas.width, previewCanvas.height);
        }
      }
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
        dataUrl = previewCanvas.toDataURL(previewMime, q);
      } catch {
        // Some browsers don't support image/bmp toDataURL — fallback to PNG
        dataUrl = previewCanvas.toDataURL('image/png');
      }
      setResizedUrl(dataUrl);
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
    const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';
    const ext = extForFormat(outputFormat, originalMimeRef.current);

    setIsDownloading(true);
    try {
      // ── Original format + no transformation: download actual original file bytes (no re-encoding) ──
      // This preserves EXIF, original quality, and file size — no canvas compression.
      // Compares the RAW target dims (not the 10000px canvas-clamped ones) so an
      // untouched large image keeps its original bytes instead of being silently
      // re-encoded smaller.
      const isUntransformed = targetWidth === originalDims.width && targetHeight === originalDims.height &&
        rotation === 0 && !flipH && !flipV &&
        brightness === 0 && contrast === 0 && saturation === 0;
      if (outputFormat === 'original' && isUntransformed && originalFile) {
        const filename = originalFile.name;
        triggerDownload(originalFile, filename);
        toast.success(`Downloaded ${filename} (original — no re-encoding)`);
        return;
      }

      if (outputFormat === 'pdf') {
        // Generate PDF using jsPDF — page sized to the CANVAS dimensions.
        // canvas.width/height swap when rotated 90°/270°, so the page must match
        // the rendered image or it gets stretched (target w×h would be wrong).
        const canvasW = canvas.width;
        const canvasH = canvas.height;
        const dataMime = needsWhiteBackground(outputFormat, originalMimeRef.current) ? 'image/jpeg' : 'image/png';
        const dataQuality = dataMime === 'image/jpeg' ? Math.min(1, Math.max(0.5, quality / 100)) : undefined;
        let dataUrl: string;
        try {
          dataUrl = canvas.toDataURL(dataMime, dataQuality);
        } catch {
          dataUrl = canvas.toDataURL('image/png');
        }
        const orientation = canvasW >= canvasH ? 'landscape' : 'portrait';
        const pdf = new jsPDF({
          orientation,
          unit: 'px',
          format: [canvasW, canvasH],
          compress: true,
        });
        // addImage supports PNG and JPEG; pick the right format string
        const pdfImgFormat = dataMime === 'image/jpeg' ? 'JPEG' : 'PNG';
        pdf.addImage(dataUrl, pdfImgFormat, 0, 0, canvasW, canvasH, undefined, 'FAST');
        const filename = `${baseName}-${canvasW}x${canvasH}.${ext}`;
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
      let usedMime = mime;
      try {
        blob = await canvasToBlob(canvas, mime, q);
      } catch {
        // BMP fallback to PNG if browser doesn't support image/bmp toBlob
        if (mime === 'image/bmp') {
          toast.info('Your browser does not export BMP — saved as PNG instead.');
          blob = await canvasToBlob(canvas, 'image/png');
          usedMime = 'image/png';
        } else {
          throw new Error('Conversion failed');
        }
      }
      // Some browsers (older Safari) silently encode PNG when the requested
      // type is unsupported (e.g. WebP/BMP) — detect via blob.type and warn.
      if (blob.type && blob.type !== usedMime) {
        toast.info('Your browser does not support that format — saved as PNG instead.');
        blob = await canvasToBlob(canvas, 'image/png');
        usedMime = 'image/png';
      }
      const finalExt = usedMime === mime ? ext : 'png';
      const filename = `${baseName}-${canvas.width}x${canvas.height}.${finalExt}`;
      triggerDownload(blob, filename);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      console.error('Download failed', err);
      toast.error('Download failed. Please try a different format.');
    } finally {
      setIsDownloading(false);
    }
  }, [drawToCanvas, originalDims, targetWidth, targetHeight, outputFormat, quality, rotation, flipH, flipV, brightness, contrast, saturation, originalFile, canvasToBlob, triggerDownload]);

  // ─── Download All (ZIP): generate PNG, JPG, WebP, PDF, BMP and bundle ───
  const handleDownloadAll = useCallback(async () => {
    const canvas = drawToCanvas();
    if (!canvas || !originalDims) return;
    const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';
    const q = Math.min(1, Math.max(0.5, quality / 100));
    // Filenames + PDF page must use the CANVAS dims (rotated 90°/270° swaps w/h)
    const outW = canvas.width;
    const outH = canvas.height;

    setIsDownloading(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder('resized-images');
      if (!folder) throw new Error('Could not create ZIP folder');

      // JPEG and PDF have no alpha channel — flatten onto WHITE first so a
      // transparent PNG doesn't turn BLACK in those exports (canvas JPEG
      // encoding composites onto black, not white).
      const flat = document.createElement('canvas');
      flat.width = outW;
      flat.height = outH;
      const flatCtx = flat.getContext('2d');
      let flatCanvas = canvas;
      if (flatCtx) {
        flatCtx.fillStyle = '#ffffff';
        flatCtx.fillRect(0, 0, outW, outH);
        flatCtx.drawImage(canvas, 0, 0);
        flatCanvas = flat;
      }

      // 1. PNG
      try {
        const pngBlob = await canvasToBlob(canvas, 'image/png');
        folder.file(`${baseName}-${outW}x${outH}.png`, pngBlob);
      } catch (e) { console.warn('PNG export failed', e); }

      // 2. JPG (flattened — JPEG has no alpha)
      try {
        const jpgBlob = await canvasToBlob(flatCanvas, 'image/jpeg', q);
        folder.file(`${baseName}-${outW}x${outH}.jpg`, jpgBlob);
      } catch (e) { console.warn('JPG export failed', e); }

      // 3. WebP (keeps transparency; skip if browser silently returns PNG)
      try {
        const webpBlob = await canvasToBlob(canvas, 'image/webp', q);
        if (webpBlob.type === 'image/webp') {
          folder.file(`${baseName}-${outW}x${outH}.webp`, webpBlob);
        } else {
          console.warn('WebP export unsupported — browser silently encoded PNG; skipped (PNG entry already included)');
        }
      } catch (e) { console.warn('WebP export failed', e); }

      // 4. BMP (skip if browser silently returned PNG — PNG entry already included)
      try {
        const bmpBlob = await canvasToBlob(canvas, 'image/bmp');
        if (bmpBlob.type === 'image/bmp') {
          folder.file(`${baseName}-${outW}x${outH}.bmp`, bmpBlob);
        } else {
          console.warn('BMP export unsupported — browser silently encoded PNG; skipped (PNG entry already included)');
        }
      } catch (e) { console.warn('BMP export failed (browser may not support)', e); }

      // 5. PDF (flattened JPEG — no alpha in PDF embedding)
      try {
        const pdfDataUrl = flatCanvas.toDataURL('image/jpeg', q);
        const orientation = outW >= outH ? 'landscape' : 'portrait';
        const pdf = new jsPDF({
          orientation,
          unit: 'px',
          format: [outW, outH],
          compress: true,
        });
        pdf.addImage(pdfDataUrl, 'JPEG', 0, 0, outW, outH, undefined, 'FAST');
        const pdfBlob = pdf.output('blob');
        folder.file(`${baseName}-${outW}x${outH}.pdf`, pdfBlob);
      } catch (e) { console.warn('PDF export failed', e); }

      // Generate ZIP
      const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
      const filename = `${baseName}-${outW}x${outH}-all-formats.zip`;
      triggerDownload(zipBlob, filename);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      console.error('ZIP download failed', err);
      toast.error('Could not generate ZIP. Please try downloading formats individually.');
    } finally {
      setIsDownloading(false);
    }
  }, [drawToCanvas, originalDims, quality, originalFile, canvasToBlob, triggerDownload]);

  // ─── Reset: clear all state and pick another image ───
  const handleReset = useCallback(() => {
    // Back/reset = the user is DONE with the carried image: drop the handoff
    // AND the whole dashboard session (flag + history-entry marker) so no
    // other image tool re-adopts it afterwards and the next visit shows the
    // normal full landing (ImageToolShell parity).
    clearImageHandoff();
    exitDashboardMode();
    if (originalUrlRef.current && originalUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(originalUrlRef.current);
    }
    setOriginalFile(null);
    setOriginalUrl(null);
    setOriginalDims(null);
    setOriginalSize(0);
    setResizedUrl(null);
    setError(null);
    setRotation(0);
    setSpinCw(0);
    setSpinCcw(0);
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
        {!originalFile && carryOver && dashMode ? (
          /* ═══════════════════════════════════════════════════════════
              CARRY-OVER (dashboard rail hop): the workspace frame renders
              instantly with the carried image — nothing closes while
              switching tools; only the settings section swaps once this
              tool's validated adoption lands (originalFile flips → real
              workspace below). Rail hops only; every other path untouched.
              ═══════════════════════════════════════════════════════════ */
          <ImageCarryOverWorkspace
            activeHref="/image-resizer/"
            title="Image Resizer"
            handoff={carryOver}
            onImageError={() => setCarryOver(null)}
            onBack={handleReset}
          />
        ) : !originalFile && dashMode ? (
          /* ═══════════════════════════════════════════════════════════
              DASHBOARD MODE ('imgDash' — arrived via the nav rail): rail stays
              open + a SMALL "add image" upload box (PDF add-more-box parity).
              Same handlers/engine as the big dropzone — zero behavior change.
              ═══════════════════════════════════════════════════════════ */
          <div className="flex w-full flex-1 min-h-0" style={{ height: 'calc(100dvh - 57px)' }}>
            <ImageToolNavRail activeHref="/image-resizer/" />
            <section className="min-w-0 flex-1 overflow-y-auto bg-background" id="tool">
              <div className="px-4 py-6 sm:px-6 sm:py-8">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <Maximize className="h-5 w-5" />
                  </div>
                  <h1 className="text-xl font-bold tracking-[-0.025em] text-foreground sm:text-2xl">Resize Your Image Now</h1>
                </div>
                <div className="mx-auto w-full max-w-xl">
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                    className={`group relative cursor-pointer overflow-hidden rounded-xl border-2 border-dashed bg-white dark:bg-card px-6 py-10 text-center transition-colors duration-200 ${dragOver ? 'border-solid border-primary bg-primary/5 scale-[1.01] shadow-md' : 'border-border shadow-sm hover:border-primary/60'}`}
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
                    <div className="inline-flex items-center justify-center rounded-xl border border-border bg-background p-3.5 transition-transform duration-200 group-hover:scale-105">
                      {isProcessing ? (
                        <Loader2 className="h-7 w-7 animate-spin text-primary" />
                      ) : (
                        <ImageIcon className="h-7 w-7 text-signal" />
                      )}
                    </div>
                    <h3 className="mt-3 mb-2 text-base font-bold leading-snug tracking-[-0.01em] text-foreground sm:text-lg">
                      {dragOver ? 'Drop your image here' : 'Click to upload, or drag & drop'}
                    </h3>
                    <p className="font-mono text-[11px] text-muted-foreground sm:text-xs">
                      PNG · JPEG · WebP · GIF · BMP · processed locally, never uploaded
                    </p>
                    {error && (
                      <div className="mt-4 inline-block text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-1.5">
                        {error}
                      </div>
                    )}
                  </div>
                  <p className="mt-3 text-center text-[11px] text-muted-foreground">
                    Pick any tool from the sidebar — the dashboard stays open while you switch.
                  </p>
                </div>
              </div>
            </section>
          </div>
        ) : !originalFile ? (
          <>
            {/* SECTION 3A: UPLOAD DROPZONE — now the first section (hero + stats removed) */}
            <section id="tool" className="bg-background scroll-mt-14">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10">
                <div className="mb-4 flex items-center gap-3.5 sm:mb-6">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground sm:h-11 sm:w-11">
                    <Maximize className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h1 className="text-left text-2xl font-bold tracking-[-0.025em] text-foreground leading-[1.15] sm:text-3xl">
                      Resize Your Image Now
                    </h1>
                    <p className="mt-1 text-[13px] text-muted-foreground leading-relaxed">
                      Drop your image, pick a size, download. 100% in your browser.
                    </p>
                  </div>
                </div>

                <div className="w-full">
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                    className={`group relative cursor-pointer overflow-hidden rounded-xl border-2 border-dashed bg-white dark:bg-card px-6 py-14 text-center transition-colors duration-200 sm:px-10 sm:py-16 ${dragOver ? 'border-solid border-primary bg-primary/5 scale-[1.01] shadow-md' : 'border-border shadow-sm hover:border-primary/60'}`}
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

                    {/* Soft icon tile with signal-orange line glyph */}
                    <div className={`inline-flex items-center justify-center rounded-xl border border-border bg-background p-4 transition-transform duration-200 group-hover:scale-105 ${dragOver ? 'scale-110' : ''}`}>
                      {isProcessing ? (
                        <Loader2 className="h-9 w-9 animate-spin text-primary" />
                      ) : (
                        <ImageIcon className="h-9 w-9 text-signal" />
                      )}
                    </div>
                    <h3 className="mt-4 mb-2.5 text-xl font-bold leading-snug tracking-[-0.01em] text-foreground sm:text-2xl">
                      {dragOver ? 'Drop your image here' : 'Click to upload, or drag & drop'}
                    </h3>
                    <p className="font-mono text-xs text-muted-foreground sm:text-sm">
                      PNG · JPEG · WebP · GIF · BMP · processed locally, never uploaded
                    </p>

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

            {/* SECTION 4: FEATURES — unified "Why Choose Us" rows (ToolLanding kit) */}
            <FeatureList
              title="The Best Free Image Resizer"
              sub="Six+ output formats, exact pixels, live preview, rotate and flip, ZIP download. No signup, no watermark, no limits. 100% browser-based."
              features={FEATURE_CARDS.map((f) => ({ icon: f.icon, title: f.title, desc: f.desc }))}
              band="light"
            />

            {/* SECTION 5: HOW IT WORKS — unified numbered user-guide steps (ToolLanding kit) */}
            <HowItWorksSteps
              title="Resize an Image in 3 Steps"
              steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))}
              band="muted"
            />

            {/* SECTION 6: USE CASES — unified rows (ToolLanding kit) */}
            <UseCaseList
              title="Resize Images for Every Job"
              sub="From web pages to email to social media — get the right size every time."
              useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))}
              band="light"
            />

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

                  </article>
                </div>
              </div>
            </section>

            {/* SECTION 8.5: RELATED IMAGE TOOLS — unified grid + prev/next (ToolLanding kit) */}
            <RelatedToolGrid
              title="More Free Image Tools"
              tools={DEFAULT_RELATED_TOOLS.map((t) => ({
                icon: t.icon,
                label: t.name,
                subtitle: t.desc,
                href: t.href,
              }))}
              currentHref="/image-resizer/"
              family="Image tools"
            />

            {/* SECTION 9: FAQ — unified "Frequently Asked Questions" (ToolLanding kit) */}
            <ToolFaq
              title="Frequently Asked Questions"
              sub="Everything you need to know about image resizing."
              faqs={FAQ_ITEMS}
              band="light"
            />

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
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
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
          <div className="flex w-full flex-1 min-h-0">
          <ImageToolNavRail activeHref="/image-resizer/" />
          <section id="tool" className="relative flex-1 min-w-0 min-h-0 flex flex-col md:flex-row bg-background">
            {/* ── LEFT PANE: preview on gradient bg ── */}
            {/* Mobile: 55vh min; Desktop: 60vh (unchanged) */}
            <div
              className="md:flex-1 md:min-h-0 flex flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to min-h-[55vh] md:min-h-[60vh]"
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
            >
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
              {/* SWAP-IN FILE INPUT — visible add/replace bar removed by owner
                  request; hidden input keeps the upload contract and drag &
                  drop on the preview pane still swaps in a new image. */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileInput}
                className="hidden"
                aria-hidden="true"
                tabIndex={-1}
              />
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
                  </div>
                </div>
              )}
            </div>

            {/* ── RIGHT PANE: settings sidebar on white bg — same-to-same
                width + header pattern as the PDF tools' settings sidebar ── */}
            <div className="md:w-[clamp(340px,34vw,420px)] min-h-0 flex flex-col bg-background border-t md:border-t-0 md:border-l border-border/40">
              {/* Sticky header — big title + Back (PDF sidebar pattern; mobile uses the Back button in the floating quick-transform bar) */}
              <div className="hidden md:flex shrink-0 border-b border-border/40 px-5 py-4 items-center justify-between bg-background/95 backdrop-blur-sm">
                <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.03em] leading-tight text-foreground">Image Resizer</h2>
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

                {/* ── Preview zoom — directly under Tool Mode for instant access ── */}
                {!showCropOverlay && resizedUrl && (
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

                    {/* ── Transform: Rotate + Flip combined in ONE row (desktop;
                        mobile uses the floating quick-transform bar) ── */}
                    <div className="hidden md:block border-t border-border/40 pt-4 space-y-2">
                      <div className="flex items-stretch gap-2">
                        {/* Rotate — left half */}
                        <div className="flex-1 min-w-0 rounded-lg border border-border bg-card px-2.5 py-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">Rotate</Label>
                              <p className="mt-0.5 text-[9px] text-muted-foreground leading-snug">Tap = 90° turn</p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={handleRotateLeft}
                                className="inline-flex h-9 w-9 items-center justify-center border border-border bg-card text-foreground shadow-sm transition-all hover:border-primary/60 hover:bg-primary/10 hover:text-primary active:scale-90"
                                aria-label="Rotate 90 degrees left. Tap again for another 90 degrees."
                                title="Rotate 90° left — tap again to keep turning"
                              >
                                <RotateCcw className="h-4 w-4" style={{ transform: `rotate(${spinCcw}deg)`, transition: 'transform 0.3s ease' }} />
                              </button>
                              <button
                                type="button"
                                onClick={handleRotateRight}
                                className="inline-flex h-9 w-9 items-center justify-center border border-border bg-card text-foreground shadow-sm transition-all hover:border-primary/60 hover:bg-primary/10 hover:text-primary active:scale-90"
                                aria-label="Rotate 90 degrees right. Tap again for another 90 degrees."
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
                      </div>
                      {/* Live status line — same pattern as the PDF Rotator */}
                      <p className="text-xs tabular-nums" role="status" aria-live="polite">
                        {rotation !== 0 ? (
                          <span className="font-bold text-primary">Image now at {rotation}°</span>
                        ) : (
                          <span className="text-muted-foreground">No rotation yet — tap an arrow above</span>
                        )}
                      </p>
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
                            min={1}
                            max={originalDims?.width ?? 10}
                            value={Math.round(crop.width)}
                            onChange={(e) => {
                              const ratio = aspectRatioFor(cropAspect);
                              let newW = Math.max(1, Math.min(originalDims?.width ?? 10, parseInt(e.target.value || '0', 10)));
                              let newH = crop.height;
                              if (ratio) newH = Math.max(1, Math.round(newW / ratio));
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
                            min={1}
                            max={originalDims?.height ?? 10}
                            value={Math.round(crop.height)}
                            onChange={(e) => {
                              const ratio = aspectRatioFor(cropAspect);
                              let newH = Math.max(1, Math.min(originalDims?.height ?? 10, parseInt(e.target.value || '0', 10)));
                              let newW = crop.width;
                              if (ratio) newW = Math.max(1, Math.round(newH * ratio));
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
                      Clean box-type tiles — name + size only, details on hover.
                      ═══════════════════════════════════════════════════════════════════ */
                  <div className="space-y-3">
                    <div>
                      <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Presets</Label>
                      <p className="text-[10px] text-muted-foreground mb-3 leading-tight">
                        Tap a box to pick a size.
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {CROP_ASPECTS.map((a) => {
                          const isActive = cropAspect === a.key;
                          return (
                    <div className="w-full" key={a.key}>
                      <button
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

                {/* ── Output: format + quality (all options live in the settings
                    sidebar — PDF-tools pattern; the sticky bar keeps one clean
                    Download button) ── */}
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

                  {/* Quality — only for JPG/WebP (100 = no compression) */}
                  {showQuality && (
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
              </div>

              {/* Sticky bottom — one clean Download button (PDF sidebar pattern) */}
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
                  <div className="flex gap-2">
                    <button
                      onClick={handleDownload}
                      disabled={isDownloading}
                      className="flex-1 h-12 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-base shadow-lg inline-flex items-center justify-center gap-2 active:scale-95 transition-transform disabled:opacity-60"
                    >
                      {isDownloading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />} Download
                    </button>
                    <button
                      onClick={handleDownloadAll}
                      disabled={isDownloading}
                      title="Download PNG, JPG, WebP, PDF, and BMP in one ZIP file"
                      className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 h-12 rounded-xl border border-border bg-card text-foreground hover:bg-muted font-semibold text-sm active:scale-95 transition-transform disabled:opacity-60"
                    >
                      <FileDown className="h-4 w-4" /> ZIP
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>
          </div>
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
        newW += newX; // shrink width by the overflow amount (was previously applied twice — 2× the overflow)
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
