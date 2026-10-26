'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import {
  RotateCw,
  RotateCcw,
  RotateCw as Rotate180,
  Download,
  Loader2,
  AlertTriangle,
  Shield,
  Zap,
  Crop,
  ArrowRight,
  Smartphone,
  Camera,
  Briefcase,
  PenTool,
  Building2,
  Newspaper,
  Rotate3d,
  Sparkles,
  Scissors,
  RefreshCw,
  ArrowLeft,
  FileImage,
  ChevronDown,
} from 'lucide-react';
import { jsPDF } from 'jspdf';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Helpers ──────────────────────────────────────────────────────────────
/** Format a byte count into a human-readable string (B / KB / MB). */
function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed — hero + stats bar sections removed per user request.

const FEATURE_CARDS = [
  {
    icon: Zap,
    title: 'Instant Live Preview',
    desc: 'Rotate by 90°, 180°, 270° with one click or drag the slider to any custom angle. The preview re-renders in real time as you move the slider — no waiting, no page reload.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Shield,
    title: '100% Private',
    desc: 'All rotation happens in your browser via the HTML5 Canvas API. Your image never leaves your device. No server uploads, no tracking, no third-party processing.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Download,
    title: 'PNG, JPG & WebP Export',
    desc: 'Download the rotated image in any of the three web-standard formats. Pick JPG for smaller files, PNG for lossless quality with transparency, or WebP for the best of both.',
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: Crop,
    title: 'Auto-Trim Whitespace',
    desc: 'When you rotate by an odd angle (like 45°), the canvas grows to fit the rotated image, leaving transparent corners. Auto-trim crops them away for a clean, content-fitted result.',
    color: 'from-teal-600 to-teal-500',
  },
];const USE_CASES = [
  { icon: Camera, name: 'Photographers', desc: 'Fix landscape photos that loaded sideways, rotate portrait shots to landscape, or batch-correct photos from a camera that stored EXIF orientation wrong.' },
  { icon: Briefcase, name: 'E-commerce Listings', desc: 'Rotate product photos so they face the right way in your Shopify, WooCommerce, or Amazon listing. A correctly-oriented photo converts better.' },
  { icon: Smartphone, name: 'Social Media Posts', desc: 'Quickly rotate a photo for Instagram, Facebook, X (Twitter), or TikTok before posting. No need to open a heavy desktop editor.' },
  { icon: Building2, name: 'Real Estate Listings', desc: 'Real estate agents rotate listing photos so rooms, exteriors, and floor plans appear correctly oriented in MLS feeds and on Zillow/Realtor.' },
  { icon: PenTool, name: 'Designers & Marketers', desc: 'Rotate logos, banners, icons, and creative assets to any angle for compositing in Figma, Canva, Photoshop, or print layouts.' },
  { icon: Newspaper, name: 'Bloggers & Publishers', desc: 'Rotate stock photos and screenshots to fit your blog post layout. No upload, no signup — paste from clipboard, rotate, download.' },
];

const FAQ_ITEMS = [
  { q: 'Is the image rotator free?', a: 'Yes. No signup, no API key, no credit card, no watermark. Rotate unlimited images at any angle from 0 to 360 degrees. Free forever for personal, commercial, or enterprise use.' },
  { q: 'How do I rotate an image by 90 degrees?', a: 'Upload your image (drag-drop, click to browse, or paste from clipboard), then click the 90° Left or 90° Right button. The preview updates instantly. Click Download to save the rotated image as PNG, JPG, or WebP.' },
  { q: 'Can I rotate an image by a custom angle like 45 degrees?', a: 'Yes. Drag the Custom Angle slider anywhere from 0 to 360 degrees. The preview re-renders instantly. The canvas is resized to fit the entire rotated image so nothing gets cut off.' },
  { q: 'What image formats can I rotate?', a: 'You can upload PNG, JPG, JPEG, WebP, GIF (first frame), and BMP images. You can download the rotated result as PNG, JPG, or WebP — pick the format that fits your use case in the download row.' },
  { q: 'Is my image uploaded to a server?', a: 'No. All rotation happens 100% in your browser using the HTML5 Canvas API. Your image never leaves your device. Nothing is uploaded to any server. This is the most private way to rotate an image.' },
  { q: 'Does the rotated image lose quality?', a: 'Rotating by 90, 180, or 270 degrees is lossless — pixels are just rearranged. Rotating by other angles (like 45 degrees) resamples the image, but the default PNG export preserves full quality. For JPG and WebP, you control the quality slider (50-100%).' },
  { q: 'What does the auto-trim option do?', a: 'When you rotate by an angle that is not a multiple of 90°, the canvas grows to fit the rotated image, which leaves empty (transparent) corners. Auto-trim crops away those transparent edges so the output matches the visible content.' },
  { q: 'Does it work on mobile?', a: 'Yes. The image rotator is fully mobile-first and responsive. You can pick a photo from your camera roll, rotate it, and download it directly on your phone. No app install required — works in any modern mobile browser.' },
];

// ─── Canvas size caps ──────────────────────────────────────────────────────
// Input cap — images larger than 4096px on the long edge are downscaled once
// at load. Uncapped full-res canvases (a 48MP phone photo → 3 × 8000px canvases
// per preview tick) can freeze weak devices. 4096 is the standard shell-tool cap.
const MAX_INPUT_EDGE = 4096;

// ─── Types ──────────────────────────────────────────────────────────────────
type OutputFormat = 'png' | 'jpg' | 'webp' | 'pdf' | 'bmp' | 'original';

const FORMAT_LABELS: Record<OutputFormat, string> = {
  png: 'PNG',
  jpg: 'JPG',
  webp: 'WebP',
  pdf: 'PDF',
  bmp: 'BMP',
  original: 'Original',
};

const FORMAT_DESCRIPTIONS: Record<OutputFormat, string> = {
  png: 'Lossless, supports transparency',
  jpg: 'Smallest, opaque (white bg)',
  webp: 'Modern, smallest, transparent',
  pdf: 'Document — single page',
  bmp: 'Uncompressed, opaque (white bg)',
  original: 'Download the original (un-modified) source file',
};

function mimeForFormat(format: OutputFormat): string {
  switch (format) {
    case 'png': return 'image/png';
    case 'jpg': return 'image/jpeg';
    case 'webp': return 'image/webp';
    case 'bmp': return 'image/bmp';
    case 'pdf': return 'image/png'; // preview only
    case 'original': return 'image/png'; // preview only
  }
}

function extForFormat(format: OutputFormat): string {
  switch (format) {
    case 'png': return 'png';
    case 'jpg': return 'jpg';
    case 'webp': return 'webp';
    case 'bmp': return 'bmp';
    case 'pdf': return 'pdf';
    case 'original': return 'original';
  }
}

interface ImageDimensions {
  w: number;
  h: number;
}

// ─── Canvas rotation utilities (100% browser-based) ──────────────────────────

/**
 * Rotate an image by any angle (degrees). The canvas is resized so the entire
 * rotated image fits — nothing gets cut off. Transparent corners are left
 * empty (so PNG preserves them, and auto-trim can crop them away).
 */
function rotateImage(img: HTMLImageElement, angle: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const rad = (angle * Math.PI) / 180;
  // Calculate new canvas dimensions to fit the rotated image.
  const sin = Math.abs(Math.sin(rad));
  const cos = Math.abs(Math.cos(rad));
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  canvas.width = Math.max(1, Math.round(w * cos + h * sin));
  canvas.height = Math.max(1, Math.round(w * sin + h * cos));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(rad);
  ctx.drawImage(img, -w / 2, -h / 2);
  return canvas;
}

/**
 * Crop away transparent (alpha = 0) pixels around the visible content.
 * Useful after a non-90° rotation, where transparent corners appear.
 */
function trimCanvas(source: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = source.getContext('2d');
  if (!ctx) return source;
  const { width, height } = source;
  if (width === 0 || height === 0) return source;
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  // Nothing visible — return the original.
  if (maxX < 0 || maxY < 0) return source;
  const trimmed = document.createElement('canvas');
  trimmed.width = maxX - minX + 1;
  trimmed.height = maxY - minY + 1;
  const tctx = trimmed.getContext('2d');
  if (!tctx) return source;
  tctx.drawImage(
    source,
    minX,
    minY,
    trimmed.width,
    trimmed.height,
    0,
    0,
    trimmed.width,
    trimmed.height,
  );
  return trimmed;
}

/**
 * Fill the canvas background with an opaque color. Required for JPG output
 * because JPEG does not support transparency (transparent pixels render as
 * black otherwise).
 */
function fillBackground(source: HTMLCanvasElement, bgColor: string): HTMLCanvasElement {
  const result = document.createElement('canvas');
  result.width = source.width;
  result.height = source.height;
  const ctx = result.getContext('2d');
  if (!ctx) return source;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, result.width, result.height);
  ctx.drawImage(source, 0, 0);
  return result;
}

/**
 * Run the full rotation → trim → background pipeline and return the final
 * canvas. Shared by the preview renderer and the download handler so the user
 * sees exactly what they will download.
 */
function buildResultCanvas(
  img: HTMLImageElement,
  angle: number,
  autoTrim: boolean,
  outputFormat: OutputFormat,
): HTMLCanvasElement {
  let canvas = rotateImage(img, angle);
  if (autoTrim) canvas = trimCanvas(canvas);
  if (outputFormat === 'jpg' || outputFormat === 'bmp') {
    canvas = fillBackground(canvas, '#ffffff');
  }
  return canvas;
}

// ─── Component ──────────────────────────────────────────────────────────────
export default function ImageRotatorClient() {
  // ── Image state ──
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('image');

  // ── Rotation + output state ──
  const [angle, setAngle] = useState<number>(0);
  const [autoTrim, setAutoTrim] = useState<boolean>(false);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('png');
  // Quality is fixed at 92% — good default for JPG/WebP. Slider removed (this is a rotator, not a compressor).
  const quality = 92;

  // ── UI state ──
  const [error, setError] = useState<string | null>(null);
  // Brief auto-dismissing notice (e.g. "Large image scaled to 4096px…").
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 6000);
  }, []);
  useEffect(() => () => {
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
  }, []);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultDimensions, setResultDimensions] = useState<ImageDimensions | null>(null);
  const [originalDimensions, setOriginalDimensions] = useState<ImageDimensions | null>(null);
  const [originalFileSize, setOriginalFileSize] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // ── Refs ──
  const imgRef = useRef<HTMLImageElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const originalFileRef = useRef<File | null>(null);
  const rafRef = useRef<number | null>(null);
  // Whether the loaded image was downscaled to MAX_INPUT_EDGE at load time.
  // When true, the "no transformation → download original bytes" shortcut is
  // skipped (the working image differs from the source file).
  const scaledRef = useRef<boolean>(false);

  // ── Load a file into the in-browser Image element ──
  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('That file is not an image. Please pick a PNG, JPG, WebP, GIF, or BMP file.');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError(`File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum is 50 MB.`);
      return;
    }
    setError(null);
    setNotice(null);
    originalFileRef.current = file;
    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result as string;
      // Shared "image is ready" apply step (used by both the direct and the
      // downscaled load paths).
      const finishLoad = (imgEl: HTMLImageElement, scaled: boolean) => {
        imgRef.current = imgEl;
        setImageSrc(imgEl.src);
        setAngle(0);
        setAutoTrim(false);
        setFileName((file.name || 'image').replace(/\.[^.]+$/, '') || 'image');
        setOriginalDimensions({ w: imgEl.naturalWidth || imgEl.width, h: imgEl.naturalHeight || imgEl.height });
        setOriginalFileSize(file.size);
        if (scaled) {
          showNotice(`Large image scaled to ${MAX_INPUT_EDGE}px for smooth performance`);
        }
      };
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const longest = Math.max(w, h);
        if (longest > MAX_INPUT_EDGE) {
          // Downscale once to fit 4096px on the long edge — uncapped full-res
          // canvases can freeze weak devices. The user is told via a notice badge.
          const scale = MAX_INPUT_EDGE / longest;
          const nw = Math.max(1, Math.round(w * scale));
          const nh = Math.max(1, Math.round(h * scale));
          const c = document.createElement('canvas');
          c.width = nw;
          c.height = nh;
          const ctx = c.getContext('2d');
          if (ctx) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, nw, nh);
            const scaled = new Image();
            scaled.onload = () => {
              scaledRef.current = true;
              finishLoad(scaled, true);
            };
            scaled.onerror = () => {
              setError('The image is too large for this device to prepare. Try a smaller file.');
            };
            scaled.src = c.toDataURL('image/png');
            return;
          }
        }
        scaledRef.current = false;
        finishLoad(img, false);
      };
      img.onerror = () => {
        setError('Failed to decode the image. The file may be corrupted or in an unsupported format.');
        imgRef.current = null;
        setImageSrc(null);
      };
      img.src = src;
    };
    reader.onerror = () => {
      setError('Failed to read the file. Please try again.');
    };
    reader.readAsDataURL(file);
  }, [showNotice]);

  // ── File input change handler ──
  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) loadFile(file);
      // Reset input value so picking the same file twice fires onChange again.
      e.target.value = '';
    },
    [loadFile],
  );

  // ── Drag-and-drop handlers ──
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file) loadFile(file);
    },
    [loadFile],
  );

  // ── Paste-from-clipboard handler (document-level) ──
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (!e.clipboardData) return;
      const items = e.clipboardData.items;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            loadFile(file);
            break;
          }
        }
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [loadFile]);

  // ── Quick rotate handlers (modular arithmetic, always 0-359) ──
  const rotate90Left = useCallback(() => {
    setAngle((a) => (a - 90 + 360) % 360);
  }, []);
  const rotate90Right = useCallback(() => {
    setAngle((a) => (a + 90) % 360);
  }, []);
  const rotate180 = useCallback(() => {
    setAngle((a) => (a + 180) % 360);
  }, []);
  const resetAngle = useCallback(() => {
    setAngle(0);
    setAutoTrim(false);
  }, []);

  // ── Slider change (single-value radix slider) ──
  const handleAngleSlider = useCallback((values: number[]) => {
    if (values.length > 0) setAngle(values[0]);
  }, []);
  // handleQualitySlider removed — quality is now a fixed 92% constant (no slider)

  // ── Re-render preview whenever inputs change ──
  useEffect(() => {
    if (!imageSrc || !imgRef.current) {
      setResultDimensions(null);
      return;
    }
    // Snapshot the image so TS can prove the value is non-null inside the rAF callback.
    const img = imgRef.current;
    setIsProcessing(true);
    // Yield so the spinner can paint before the synchronous canvas work.
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      try {
        const canvas = buildResultCanvas(
          img,
          angle,
          autoTrim,
          outputFormat,
        );
        const preview = previewCanvasRef.current;
        if (preview) {
          preview.width = canvas.width;
          preview.height = canvas.height;
          const ctx = preview.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(canvas, 0, 0);
          }
        }
        setResultDimensions({ w: canvas.width, h: canvas.height });
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to rotate the image.');
      } finally {
        setIsProcessing(false);
      }
    });
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [imageSrc, angle, autoTrim, outputFormat]);

  // ── Download the rotated image ──
  // Wrapped in try/catch so any canvas/jsPDF failure surfaces as a visible
  // message instead of an unhandled console error.
  const handleDownload = useCallback(() => {
    try {
      // ── 'original' format → download the unmodified source file bytes ──
      // (Overrides any angle/trim — the user explicitly chose "Original".)
      if (outputFormat === 'original') {
        const file = originalFileRef.current;
        if (!file) {
          setError('No original file loaded.');
          return;
        }
        const url = URL.createObjectURL(file);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      }

      // ── Download actual original file when no transformation (no re-encoding) ──
      // This preserves EXIF, original quality, and file size — no canvas compression.
      // (Only applies when outputFormat is not 'original' — handled above —
      // AND the working image wasn't downscaled at load; if it was, the
      // preview shows the scaled image, so download must match.)
      if (angle === 0 && !autoTrim && !scaledRef.current && originalFileRef.current) {
        const file = originalFileRef.current;
        const url = URL.createObjectURL(file);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      }
      if (!imgRef.current) return;

      const canvas = buildResultCanvas(
        imgRef.current,
        angle,
        autoTrim,
        outputFormat,
      );

      // PDF — embed the rotated canvas as a PNG data URL into a jsPDF page
      // sized to the result pixel dimensions.
      if (outputFormat === 'pdf') {
        const w = canvas.width;
        const h = canvas.height;
        const orientation = w >= h ? 'landscape' : 'portrait';
        const pdf = new jsPDF({ orientation, unit: 'px', format: [w, h], compress: true });
        const dataUrl = canvas.toDataURL('image/png');
        pdf.addImage(dataUrl, 'PNG', 0, 0, w, h, undefined, 'FAST');
        const filename = `${fileName || 'image'}-rotated-${angle}deg.pdf`;
        pdf.save(filename);
        return;
      }

      const mime = mimeForFormat(outputFormat);
      const qualityArg = (outputFormat === 'jpg' || outputFormat === 'webp') ? quality / 100 : undefined;
      let dataUrl: string;
      try {
        dataUrl = canvas.toDataURL(mime, qualityArg);
      } catch {
        if (mime === 'image/bmp') {
          dataUrl = canvas.toDataURL('image/png');
        } else {
          throw new Error('Conversion failed');
        }
      }
      const isBmpFallback = outputFormat === 'bmp' && dataUrl.startsWith('data:image/png');
      const ext = isBmpFallback ? 'png' : extForFormat(outputFormat);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${fileName || 'image'}-rotated-${angle}deg.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (e) {
      setError(e instanceof Error && e.message !== 'Conversion failed'
        ? e.message
        : 'Could not export the image. Try a different format or a smaller image.');
    }
  }, [angle, autoTrim, outputFormat, quality, fileName]);

  // ── Reset everything ──
  const handleReset = useCallback(() => {
    setImageSrc(null);
    setFileName('image');
    setAngle(0);
    setAutoTrim(false);
    setOutputFormat('png');
    setError(null);
    setNotice(null);
    setResultDimensions(null);
    setOriginalDimensions(null);
    setOriginalFileSize(0);
    imgRef.current = null;
    scaledRef.current = false;
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  // ── Derived display state ──
  const hasImage = !!imageSrc && !!imgRef.current;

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
  // Auto-close whenever the workspace goes away (Back / reset / new upload)
  useEffect(() => {
    if (hasImage) return;
    if (drawerRootRef.current) drawerRootRef.current.classList.remove('drawer-open');
    if (drawerBackdropRef.current) drawerBackdropRef.current.style.display = 'none';
    if (drawerCloseRef.current) drawerCloseRef.current.style.display = 'none';
    setSettingsOpen(false);
  }, [hasImage]);
  const angleLabel = `${angle}°`;

  return (
    <ContentPageShell>
      <div className={hasImage ? 'flex h-full flex-col overflow-hidden' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: ROTATOR TOOL (PRE-UPLOAD) — header + premium dropzone
            Matches Image Resizer: hero + stats bar removed; the upload box is
            the first thing the user sees. Custom inline SVG icon + format
            badges + Browse button. White bg, subtle shadow, clean border.
            ═══════════════════════════════════════════════════════════════════ */}
        {!hasImage && (
          <section id="rotator-tool" className="bg-background scroll-mt-14">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10">
              <div className="text-center max-w-2xl mx-auto mb-4 sm:mb-6">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.2] mb-1 sm:mb-1.5">
                  Rotate Your Image Now
                </h1>
                <p className="text-[13px] sm:text-sm text-muted-foreground leading-relaxed">
                  Drop your image, rotate it, download. 100% in your browser.
                </p>
              </div>

              <div className="max-w-3xl mx-auto">
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={`group relative cursor-pointer rounded-2xl border-2 transition-all p-8 sm:p-14 text-center bg-white dark:bg-background shadow-sm hover:shadow-lg ${isDragging ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-border hover:border-primary/50'}`}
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
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />

                  {/* Premium custom image icon (self-contained SVG with blue circle bg) */}
                  <div className={`inline-flex items-center justify-center mb-4 transition-transform group-hover:scale-105 ${isDragging ? 'scale-110' : ''}`}>
                    <svg viewBox="0 0 64 64" className="h-14 w-14 sm:h-16 sm:w-16 drop-shadow-md" xmlns="http://www.w3.org/2000/svg">
                      <style>{`.s0{fill:#2c37c9}.s1{opacity:0.2}.s2{fill:#bb3053}.s3{fill:#1faaf4}.s4{fill:#FFFFFF}.s5{fill:#4F5D73}.s6{fill:#F5CF87}`}</style>
                      <g><circle className="s0" cx="32" cy="32" r="32"/></g>
                      <g className="s1">
                        <g><polygon className="s2" points="48,26 48,18 16,18 16,26 16,50 48,50"/></g>
                        <g><path className="s2" d="M48,14H16c-2.2,0-4,1.8-4,4v8v24c0,2.2,1.8,4,4,4h32c2.2,0,4-1.8,4-4V26v-8C52,15.8,50.2,14,48,14z"/></g>
                      </g>
                      <g>
                        <g><path className="s3" d="M16,50c-1.1,0-2-0.9-2-2V16c0-1.1,0.9-2,2-2h32c1.1,0,2,0.9,2,2v32c0,1.1-0.9,2-2,2H16z"/></g>
                        <g><path className="s4" d="M48,16v8v24H16V24v-8H48 M48,12H16c-2.2,0-4,1.8-4,4v8v24c0,2.2,1.8,4,4,4h32c2.2,0,4-1.8,4-4V24v-8C52,13.8,50.2,12,48,12L48,12z"/></g>
                      </g>
                      <g><rect x="16" y="44" className="s4" width="32" height="4"/></g>
                      <g><g><path className="s5" d="M14,44h34.9v-2.9c0,0-1.7-3-3.3-4.8c-1.2-1.4-2.9-1.8-4.5-0.1l-2.8,2.6l-6-7.6c-2.2-2.8-5.9-2.8-8.1,0L14,44z"/></g></g>
                      <g><circle className="s6" cx="40" cy="24" r="3"/></g>
                      <g><path className="s4" d="M48,16v8v24H16V24v-8H48 M48,12H16c-2.2,0-4,1.8-4,4v8v24c0,2.2,1.8,4,4,4h32c2.2,0,4-1.8,4-4V24v-8C52,13.8,50.2,12,48,12L48,12z"/></g>
                    </svg>
                  </div>

                  <h3 className="text-base sm:text-lg font-bold text-foreground mb-1.5">
                    {isDragging ? 'Drop your image here' : 'Click to upload, or drag & drop'}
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
                  <span className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs sm:text-sm font-bold shadow-sm transition-transform group-hover:scale-105">
                    <FileImage className="h-4 w-4" />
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
        )}

        {/* Demo image section — same canonical position as ImageToolShell
            tools (right after the upload/tool section, before the workspace
            and landing sections). Pre-upload only. */}
        {!hasImage && (
          <ToolDemoImage
            src="/images/image-tools/image-rotator.webp"
            alt="Free online image rotator illustration showing a photo with a circular rotation arrow around it"
            ariaLabel="image-rotator illustration"
            eager={false}
          />
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3B: SPLIT-VIEW WORKSPACE (after image is loaded)
            Matches Image Resizer: the section IS the split-view container
            DIRECTLY (NO extra wrapper divs between section and the left/right
            panes). Left pane (~60%) — preview on indigo gradient.
            Right pane (~40%) — settings sidebar on white bg.
            ═══════════════════════════════════════════════════════════════════ */}
        {hasImage && (
          <section ref={drawerRootRef} className={'img-settings-root flex-1 min-h-0 flex flex-col md:flex-row bg-background' + (settingsOpen ? ' drawer-open' : '')} id="rotator-tool">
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
            {/* ── Mobile-only workspace header — tool name + Back. Desktop (md+)
                is untouched: name/Back already live in the settings sidebar. ── */}
            <div className="shrink-0 md:hidden border-b border-border/40 px-3 py-2 flex items-center justify-between bg-background">
              <div className="flex items-center gap-1.5 min-w-0">
                <Rotate3d className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <span className="text-xs font-bold text-foreground truncate">Image Rotator</span>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors no-underline shrink-0"
                aria-label="Clear image and pick another"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back
              </button>
            </div>
                  {/* ── LEFT PANE: preview on gradient bg ── */}
                  <div
                    className="flex-1 md:min-h-0 flex flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to"
                    style={{ minHeight: '60vh' }}
                  >
                    {/* Decorative blobs */}
                    <div
                      className="pointer-events-none absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/10 blur-3xl"
                      aria-hidden="true"
                    />
                    <div
                      className="pointer-events-none absolute bottom-0 right-0 w-48 h-48 rounded-full bg-white/5 blur-3xl"
                      aria-hidden="true"
                    />

                    {/* Preview area */}
                    <div className="flex-1 min-h-0 flex items-center justify-center p-1.5 sm:p-5 lg:p-7 relative z-10">
                      {isProcessing && (
                        <div className="absolute top-3 right-3 z-20 inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/20 px-2.5 py-1 text-[10px] text-white/85">
                          <Loader2 className="h-2.5 w-2.5 animate-spin" aria-hidden="true" /> Rotating…
                        </div>
                      )}
                      {notice && (
                        <div
                          className="absolute top-3 left-3 z-20 inline-flex max-w-[85%] items-center gap-1 rounded-full bg-amber-400/25 border border-amber-200/40 px-2.5 py-1 text-[10px] text-amber-50"
                          role="status"
                        >
                          <AlertTriangle className="h-2.5 w-2.5 shrink-0" aria-hidden="true" /> {notice}
                        </div>
                      )}
                      {error ? (
                        <div className="text-center p-3" role="alert">
                          <AlertTriangle className="h-6 w-6 text-amber-300 mx-auto mb-1" aria-hidden="true" />
                          <p className="text-[11px] text-amber-100 leading-relaxed">{error}</p>
                        </div>
                      ) : (
                        <canvas
                          ref={previewCanvasRef}
                          className="block max-w-full max-h-[60vh] md:max-h-[72vh] object-contain"
                          style={{ imageRendering: 'auto' }}
                          aria-label={`Preview of ${fileName || 'image'} rotated by ${angle} degrees`}
                          role="img"
                        />
                      )}
                    </div>

                    {/* Info bar — original → rotated → angle */}
                    <div className="shrink-0 relative z-10 px-3 sm:px-5 lg:px-7 pb-3 sm:pb-5">
                      <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] sm:text-xs">
                        {originalDimensions && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-white/85">
                            <span className="opacity-70">Original:</span>
                            <span className="font-bold tabular-nums">
                              {originalDimensions.w}×{originalDimensions.h}
                            </span>
                            <span className="opacity-60">·</span>
                            <span className="tabular-nums">{formatBytes(originalFileSize)}</span>
                          </span>
                        )}
                        {resultDimensions && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/20 px-2.5 py-1 text-white">
                            <span className="opacity-80">Rotated:</span>
                            <span className="font-bold tabular-nums">
                              {resultDimensions.w}×{resultDimensions.h}
                            </span>
                            <span className="opacity-60">·</span>
                            <span className="tabular-nums">{angleLabel}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Mobile-only quick download — bottom of the main image.
                        Desktop (md+) is untouched: Download lives in the
                        settings sidebar sticky bar. */}
                    <div
                      className="shrink-0 relative z-10 px-4 pt-1 md:hidden"
                      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
                    >
                      <button
                        type="button"
                        onClick={handleDownload}
                        className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-white text-slate-900 text-sm font-bold shadow-lg active:scale-[0.98] transition-transform"
                        aria-label="Download the rotated image"
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        Download {FORMAT_LABELS[outputFormat]}
                      </button>
                    </div>
                  </div>

                  {/* ── RIGHT PANE: settings sidebar on white bg ── */}
                  <div className="img-settings-pane md:w-[40%] xl:w-[40%] min-h-0 flex flex-col bg-background border-t-0 md:border-t-0 md:border-l border-border/40 rounded-none md:rounded-none shadow-2xl md:shadow-none relative z-10 md:z-auto">
                    {/* Sticky header — title + Back */}
                    <div className="shrink-0 border-b border-border/40 px-4 sm:px-5 py-3 flex items-center justify-between bg-background/95 backdrop-blur-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <Rotate3d className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                        <span className="text-sm font-bold text-foreground truncate">Image Rotator</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleReset}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors no-underline"
                        aria-label="Clear image and pick another"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back
                      </button>
                    </div>

                    {/* File info badge — filename + original dims + size */}
                    <div className="shrink-0 px-4 sm:px-5 py-2 border-b border-border/40 bg-muted/30">
                      <div className="flex items-center gap-2 text-[10px] sm:text-xs text-muted-foreground min-w-0">
                        <FileImage className="h-3.5 w-3.5 shrink-0 text-primary/80" aria-hidden="true" />
                        <span className="font-semibold text-foreground truncate" title={fileName || 'image'}>
                          {fileName || 'image'}
                        </span>
                        <span className="opacity-60 shrink-0">·</span>
                        {originalDimensions && (
                          <span className="tabular-nums shrink-0">
                            {originalDimensions.w}×{originalDimensions.h}
                          </span>
                        )}
                        <span className="opacity-60 shrink-0">·</span>
                        <span className="tabular-nums shrink-0">{formatBytes(originalFileSize)}</span>
                      </div>
                    </div>

                    {/* Scrollable settings area */}
                    <div className="img-settings-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5 space-y-3 sm:space-y-5">
                      {/* ── Quick rotate buttons ── */}
                      <div>
                        <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
                          Quick rotate
                        </Label>
                        <div className="grid grid-cols-3 gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={rotate90Left}
                            className="gap-1.5 h-9"
                            aria-label="Rotate 90 degrees left (counter-clockwise)"
                          >
                            <RotateCcw className="h-4 w-4" aria-hidden="true" /> 90° Left
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={rotate180}
                            className="gap-1.5 h-9"
                            aria-label="Rotate 180 degrees"
                          >
                            <Rotate180 className="h-4 w-4" aria-hidden="true" /> 180°
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={rotate90Right}
                            className="gap-1.5 h-9"
                            aria-label="Rotate 90 degrees right (clockwise)"
                          >
                            <RotateCw className="h-4 w-4" aria-hidden="true" /> 90° Right
                          </Button>
                        </div>
                      </div>

                      {/* ── Custom angle slider ── */}
                      <div className="border-t border-border/40 pt-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <Label
                            htmlFor="rot-angle"
                            className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider"
                          >
                            Custom angle
                          </Label>
                          <span className="text-sm font-bold text-primary tabular-nums">{angleLabel}</span>
                        </div>
                        <Slider
                          id="rot-angle"
                          min={0}
                          max={360}
                          step={1}
                          value={[angle]}
                          onValueChange={handleAngleSlider}
                          aria-label="Custom rotation angle (0 to 360 degrees)"
                        />
                        <div className="flex justify-between text-[9px] text-muted-foreground/60 tabular-nums">
                          <span>0°</span>
                          <span>90°</span>
                          <span>180°</span>
                          <span>270°</span>
                          <span>360°</span>
                        </div>
                      </div>

                      {/* ── Auto-trim toggle ── */}
                      <div className="border-t border-border/40 pt-4">
                        <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
                          Trim
                        </Label>
                        <label
                          htmlFor="rot-trim"
                          className="flex items-start gap-2 p-2 rounded-md border border-border/40 cursor-pointer hover:bg-accent/40 transition-colors"
                        >
                          <input
                            id="rot-trim"
                            type="checkbox"
                            checked={autoTrim}
                            onChange={(e) => setAutoTrim(e.target.checked)}
                            className="h-4 w-4 mt-0.5 shrink-0"
                          />
                          <span>
                            <span className="text-[11px] font-semibold text-foreground flex items-center gap-1">
                              <Scissors className="h-3 w-3" aria-hidden="true" /> Auto-trim transparent edges
                            </span>
                            <span className="text-[10px] text-muted-foreground block leading-snug mt-0.5">
                              After a non-90° rotation (like 45°), the canvas has transparent corners. This crops them away so the output matches the visible content.
                            </span>
                          </span>
                        </label>
                      </div>

                      {/* ── Format selector — 6 buttons in a responsive grid ── */}
                      <div className="border-t border-border/40 pt-4 space-y-2">
                        <Label
                          className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block"
                        >
                          Output format
                        </Label>
                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                          {(['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as const).map((fmt) => {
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
                      </div>

                      {/* ── Reset rotation ── */}
                      <div className="border-t border-border/40 pt-4">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={resetAngle}
                          disabled={angle === 0 && !autoTrim}
                          className="text-[10px] h-7 px-2"
                          aria-label="Reset rotation to 0 degrees and clear auto-trim"
                        >
                          <RefreshCw className="h-3 w-3 mr-1.5" aria-hidden="true" /> Reset rotation
                        </Button>
                      </div>
                    </div>

                    {/* Sticky bottom — download button */}
                    <div className="shrink-0 border-t border-border/40 p-3 sm:p-4 bg-background/95 backdrop-blur-sm">
                      <Button
                        type="button"
                        size="lg"
                        onClick={handleDownload}
                        className="w-full gap-1.5 h-10"
                        aria-label="Download the rotated image"
                      >
                        <Download className="h-4 w-4" aria-hidden="true" /> Download {FORMAT_LABELS[outputFormat]}
                      </Button>
                      <p className="mt-2 text-[10px] text-muted-foreground leading-relaxed text-center">
                        File:{' '}
                        <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">
                          {fileName || 'image'}-rotated-{angle}deg.
                          {outputFormat === 'original' ? originalFileRef.current?.name?.split('.').pop() ?? 'img' : extForFormat(outputFormat)}
                        </code>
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
        )}

        {!hasImage && (<>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Why Choose Us
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                The Best Free Image Rotator Online
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                A fast, free, private image rotation tool — no signup, no watermark, no server uploads. Just open the page and rotate.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-3 sm:p-5">
                      <div
                        className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br ${card.color} text-white shadow-sm mb-2 sm:mb-3`}
                      >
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

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Use Cases
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Image Rotation for Every Workflow
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From fixing a sideways photo to rotating a logo for a print layout — a free, private rotator for every image task.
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
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">
                            {uc.desc}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to image rotation">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Image Rotation: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about rotating images online — formats, angles, quality, privacy, and use cases.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
                <h3>What Is an Image Rotator?</h3>
                <p>
                  An image rotator is a tool that turns an image by a chosen angle. The most common turns are 90
                  degrees (a quarter turn), 180 degrees (a half turn), and 270 degrees (three-quarters turn). Many
                  rotators also let you pick any custom angle, like 45 degrees for a diamond shape. The result is a
                  new image file that you can save, share, or print.
                </p>
                <p>
                  People rotate images for many reasons. A photo from a phone may load sideways. A scanned document
                  may be upside down. A logo may need to tilt for a design. A landscape shot may look better as a
                  portrait. Whatever your reason, a free online image rotator saves you from opening a heavy desktop
                  editor like Photoshop just to turn a picture.
                </p>

                <h3>Why Use a Browser-Based Image Rotator?</h3>
                <p>There are three big reasons to rotate images in your browser instead of on a server:</p>
                <ul>
                  <li>
                    <strong>Privacy.</strong> When you upload a photo to a server-based rotator, that photo is
                    stored on someone else&apos;s computer. You have no way to know if they keep it, share it, or
                    use it for training AI. A browser-based tool never sends your image anywhere — it stays on your
                    device, processed by your own CPU and memory.
                  </li>
                  <li>
                    <strong>Speed.</strong> There is no upload time. The image is already in your browser. The
                    rotation happens in milliseconds. You see the result instantly and can download it right away.
                  </li>
                  <li>
                    <strong>Cost.</strong> Server-based tools have hosting bills. Sooner or later, they ask for
                    money, run ads, or limit free use. A browser-based tool has no per-use cost — it runs on your
                    device, free forever.
                  </li>
                </ul>

                <h3>How Image Rotation Works (The Simple Version)</h3>
                <p>
                  When you rotate an image by 90, 180, or 270 degrees, the rotation is lossless. The pixels are
                  just moved to new positions. A 1000×500 image rotated 90 degrees becomes 500×1000, with every
                  pixel preserved exactly. No quality is lost, no matter how many times you rotate.
                </p>
                <p>
                  When you rotate by any other angle (like 45 degrees), the pixels have to be resampled. The new
                  pixel positions do not line up with the old ones, so the browser interpolates (blends) the colors.
                  This is why a 45-degree rotation looks slightly softer than the original. To keep full quality,
                  export as PNG (lossless). For photos, JPG at 90% quality is usually indistinguishable from the
                  original.
                </p>
                <p>
                  The canvas also grows when you rotate by a non-90° angle. A 1000×500 image rotated 45 degrees
                  needs a bigger canvas to fit the rotated shape — and the corners become transparent. You can
                  either keep the transparent corners (PNG only) or use the Auto-Trim option to crop them away.
                </p>

                <h3>Step-by-Step: Rotating an Image in Your Browser</h3>
                <p>Follow these three easy steps:</p>
                <ol>
                  <li>
                    <strong>Upload your image.</strong> Drag-drop a file onto the upload zone, click to open the
                    file picker, or paste a screenshot with Ctrl/Cmd+V. PNG, JPG, WebP, GIF, and BMP files all work.
                    The image loads instantly into your browser — no upload progress bar.
                  </li>
                  <li>
                    <strong>Pick a rotation angle.</strong> Click 90° Left, 90° Right, or 180° for quick turns.
                    Drag the Custom Angle slider for any angle from 0 to 360 degrees. The live preview updates
                    instantly. Toggle Auto-Trim if you want transparent corners cropped away.
                  </li>
                  <li>
                    <strong>Choose a format and download.</strong> Pick PNG (lossless, transparent), JPG (smaller,
                    opaque white background), or WebP (modern, smallest file). For JPG and WebP, adjust the quality
                    slider (50-100%). Click Download — your rotated image is saved to your device instantly.
                  </li>
                </ol>

                <h3>Which Format Should You Download?</h3>
                <p>Each format has a different strength. Pick the one that fits your use case:</p>
                <ul>
                  <li>
                    <strong>PNG</strong> — Lossless quality, supports transparency. Best for logos, icons, screen
                    captures, and any image where sharp edges and exact colors matter. File sizes are larger than
                    JPG.
                  </li>
                  <li>
                    <strong>JPG</strong> — Smaller file size, no transparency (the background is filled with white).
                    Best for photographs and other complex images where a small quality loss is invisible. Ideal
                    for email, web, and social media.
                  </li>
                  <li>
                    <strong>WebP</strong> — Modern format that beats JPG on file size at the same quality. Best
                    when you want the smallest possible file with good quality. Supported by all modern browsers
                    (Chrome, Edge, Firefox, Safari 14+).
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid When Rotating Images</h3>
                <p>Watch out for these four mistakes:</p>
                <ul>
                  <li>
                    <strong>Forgetting to auto-trim after a non-90° rotation.</strong> If you rotate 45 degrees and
                    skip auto-trim, you get transparent corners (or white corners in JPG). The image looks fine but
                    has wasted space. Turn on Auto-Trim to crop it tight.
                  </li>
                  <li>
                    <strong>Picking JPG when you need transparency.</strong> JPG does not support transparency.
                    Transparent pixels become white (or black, depending on the tool). If you need a transparent
                    background — for a logo, icon, or sticker — always use PNG.
                  </li>
                  <li>
                    <strong>Setting quality too low.</strong> A JPG at 50% quality looks blocky. For most photos,
                    85-92% is the sweet spot — invisible quality loss, big file size reduction. Use 100% only when
                    file size does not matter.
                  </li>
                  <li>
                    <strong>Re-rotating instead of resetting.</strong> If you click 90° Right four times, you end
                    up where you started — but each click resamples the image if you are not at a 90° multiple. Use
                    the Reset Rotation button to start fresh from zero.
                  </li>
                </ul>

                <h3>Image Rotation Glossary: Key Terms Explained</h3>
                <p>Here are simple meanings for words you will see in this guide:</p>
                <dl>
                  <dt><strong>Canvas API</strong></dt>
                  <dd>A built-in browser feature that lets JavaScript draw and edit images pixel by pixel. It is what powers our image rotator — no server needed.</dd>
                  <dt><strong>Lossless rotation</strong></dt>
                  <dd>Rotating by 90, 180, or 270 degrees. The pixels are moved to new positions without being changed. No quality is lost, no matter how many times you rotate.</dd>
                  <dt><strong>Resampling</strong></dt>
                  <dd>Rotating by any angle that is not a multiple of 90. The browser blends neighboring pixels to compute the new image. Slight softness is normal.</dd>
                  <dt><strong>Auto-Trim</strong></dt>
                  <dd>A feature that crops away transparent (empty) edges after a non-90° rotation. The output canvas shrinks to match the visible content.</dd>
                  <dt><strong>Transparency</strong></dt>
                  <dd>An image can have transparent areas (alpha = 0). PNG and WebP support transparency. JPG does not — transparent pixels render as a solid color.</dd>
                  <dt><strong>Quality slider</strong></dt>
                  <dd>For JPG and WebP, this controls how much the image is compressed. Higher = better quality but larger file. Lower = smaller file but more visible compression.</dd>
                </dl>

                <h3>Browser-Based vs Desktop Image Editors</h3>
                <p>You have two choices. You can use a free browser-based tool like this one, or you can buy a desktop editor like Photoshop.</p>
                <p>
                  A desktop editor has more features — layers, masks, filters, brushes. But for a simple rotation,
                  all that power is overkill. You spend time opening the app, loading the file, navigating menus,
                  and exporting. A browser-based rotator does the job in seconds, on any device, with no install.
                </p>
                <p>
                  For most people, most of the time, the browser-based tool is the right choice. You can always
                  switch to a desktop editor for complex work. Use this free rotator for everyday image rotation
                  and save the heavy tools for when you really need them.
                </p>

                <h3>Ready to Rotate an Image?</h3>
                <p>
                  You are now ready to rotate images like a pro. Scroll up to the rotator tool, upload your image,
                  pick a rotation angle, choose your output format, and click Download. Your rotated image will be
                  saved to your device in seconds.
                </p>
                <p>
                  It is free, fast, and works on any device. You do not need to sign up. You do not need to pay.
                  You do not need to install anything. The tool does all the work in your browser, and your image
                  never leaves your device.
                </p>
                <p>
                  <a href="#rotator-tool">Jump back to the image rotator above ↑</a>
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  FAQ
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Frequently Asked Questions
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about the image rotator.
                </p>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details
                    key={i}
                    className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors"
                  >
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

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA + RELATED TOOLS — LAST SECTION (before footer)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <Sparkles className="h-6 w-6 text-white/80 mx-auto mb-2" aria-hidden="true" />
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">Ready to Rotate an Image?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Any angle from 0 to 360°. PNG, JPG, WebP export. 100% browser-based.
            </p>
            <a
              href="#rotator-tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Rotate3d className="h-4 w-4" /> Rotate an Image Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-5 text-[10px] sm:text-[11px] text-white/50">
              <p className="mb-1.5 font-semibold text-white/70 uppercase tracking-wider">More Free Image Tools</p>
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
                <a href="/image-resizer/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Resizer</a>
                <span aria-hidden="true">·</span>
                <a href="/image-cropper/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Cropper</a>
                <span aria-hidden="true">·</span>
                <a href="/image-flipper/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Flipper</a>
                <span aria-hidden="true">·</span>
                <a href="/bulk-image-resizer/" className="text-white/80 underline underline-offset-2 hover:text-white">Bulk Image Resizer</a>
                <span aria-hidden="true">·</span>
                <a href="/image-to-pixel/" className="text-white/80 underline underline-offset-2 hover:text-white">Pixel Art</a>
                <span aria-hidden="true">·</span>
                <a href="/image-to-bw/" className="text-white/80 underline underline-offset-2 hover:text-white">B&amp;W Converter</a>
                <span aria-hidden="true">·</span>
                <a href="/image-to-blur/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Blur</a>
                <span aria-hidden="true">·</span>
                <a href="/image-upscaler/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Upscaler</a>
                <span aria-hidden="true">·</span>
                <a href="/image-to-oil-painting/" className="text-white/80 underline underline-offset-2 hover:text-white">Oil Painting</a>
                <span aria-hidden="true">·</span>
                <a href="/image-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">Image to PDF</a>
                <span aria-hidden="true">·</span>
                <a href="/image-combiner/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Combiner</a>
                <span aria-hidden="true">·</span>
                <a href="/image-color-picker/" className="text-white/80 underline underline-offset-2 hover:text-white">Color Picker</a>
                <span aria-hidden="true">·</span>
                <a href="/image-collage/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Collage</a>
                <span aria-hidden="true">·</span>
                <a href="/image-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Watermark</a>
                <span aria-hidden="true">·</span>
                <a href="/image-border/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Border</a>
                <span aria-hidden="true">·</span>
                <a href="/image-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Splitter</a>
                <span aria-hidden="true">·</span>
                <a href="/image-exif-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">EXIF Viewer</a>
                <span aria-hidden="true">·</span>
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
