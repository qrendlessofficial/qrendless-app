'use client';

/**
 * Image Cropper Client — Free Image Cropper Online
 * ─────────────────────────────────────────────────────────────────────────────
 * 100% browser-based image cropper using the HTML5 Canvas API. No uploads, no
 * server processing, no signup. Supports rectangle + circle crop modes, aspect
 * ratio presets (1:1, 4:3, 3:2, 16:9, 9:16, 3:4, 2:3, Free), drag-drop / click
 * / paste upload, live preview, and PNG / JPG / WebP download.
 *
 * Architecture mirrors the barcode tool pages: ContentPageShell + ScrollFadeSection
 * hero + PremiumFooter (dynamic import). 8 marketing sections + functional tool.
 */

import { useState, useCallback, useRef, useEffect, type PointerEvent as ReactPointerEvent } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  Download,
  Loader2,
  Shield,
  Zap,
  Globe,
  Star,
  Layers,
  ArrowRight,
  Users,
  Crop,
  Circle,
  Square,
  Upload,
  ClipboardPaste,
  RefreshCcw,
  Smartphone,
  FileDown,
  MousePointerClick,
  Settings2,
  Lock,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Zap, label: 'Instant Crop', detail: 'No waiting, no upload' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Your image never leaves' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Download, label: 'PNG · JPG · WebP', detail: 'Three output formats' },
];

const FEATURE_CARDS = [
  {
    icon: Crop,
    title: 'Rectangle & Circle Crop',
    desc: 'Pick a clean rectangle or a perfect circle. Drag to draw the crop box on your image. See the result update live.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Square,
    title: 'Aspect Ratio Presets',
    desc: 'Snap to 1:1 (Instagram), 4:3, 3:2, 16:9 (YouTube), 9:16 (Stories), 3:4, 2:3, or crop freely. Perfect for every platform.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Shield,
    title: '100% Private',
    desc: 'No upload, no server, no tracking. The crop happens in your browser with the Canvas API. Great for private photos.',
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: Download,
    title: 'PNG · JPG · WebP',
    desc: 'Download as PNG (lossless, transparency), JPG (small file), or WebP (modern, small, transparent). Pick the right one.',
    color: 'from-teal-600 to-teal-500',
  },
];

const HOW_IT_WORKS = [
  {
    icon: Upload,
    title: '1. Upload Your Image',
    desc: 'Drag and drop a file, click to browse, or paste from your clipboard. PNG, JPG, WebP, GIF, and BMP all work. No size limit beyond your device.',
  },
  {
    icon: Settings2,
    title: '2. Pick Shape & Ratio',
    desc: 'Choose rectangle or circle crop. Pick an aspect ratio preset (1:1, 16:9, 9:16, and more) or use Free for any shape. Drag to draw the crop box.',
  },
  {
    icon: FileDown,
    title: '3. Preview & Download',
    desc: 'See the live preview of your cropped image. Check the new dimensions. Download as PNG, JPG, or WebP. Done — no signup, no watermark.',
  },
];

const USE_CASES = [
  { icon: Smartphone, name: 'Social Media', desc: 'Square 1:1 for Instagram posts, 9:16 for Stories, Reels, and TikTok, 16:9 for YouTube thumbnails.' },
  { icon: Globe, name: 'Website Banners', desc: 'Crop hero images, banners, and thumbnails to exact dimensions for any website or landing page.' },
  { icon: Users, name: 'Profile Pictures', desc: 'Crop a perfect circle or square for avatars on LinkedIn, GitHub, Discord, Slack, and forums.' },
  { icon: Layers, name: 'Product Photos', desc: 'Crop product shots to a clean rectangle with consistent aspect ratios across a whole catalog.' },
  { icon: Star, name: 'Thumbnails & Covers', desc: 'Make a YouTube thumbnail (16:9), a book cover (2:3), or a presentation slide in seconds.' },
  { icon: Shield, name: 'Private Photos', desc: 'Crop personal or sensitive photos without uploading them anywhere. The browser does all the work.' },
];

const FAQ_ITEMS = [
  {
    q: 'Is the image cropper free to use?',
    a: 'Yes. No signup, no account, no API key, no credit card. Crop unlimited images for free, forever. Use it for personal, school, or business work.',
  },
  {
    q: 'Are my images uploaded to a server?',
    a: 'No. The image cropper runs 100% in your browser using the HTML5 Canvas API. Your image never leaves your device. There is no upload, no server processing, and no logging. This is great for private or sensitive photos.',
  },
  {
    q: 'What image formats can I upload?',
    a: 'You can upload PNG, JPG (JPEG), WebP, GIF (first frame), and BMP. Drag and drop a file, click to browse, or paste an image from your clipboard. Large images up to 50 megapixels are supported, depending on your device memory.',
  },
  {
    q: 'What output formats can I download?',
    a: 'You can download the cropped image as PNG (lossless, supports transparency), JPG (small file, no transparency), or WebP (modern, small file, supports transparency). Pick the format that fits your project.',
  },
  {
    q: 'Can I crop to a specific aspect ratio like 1:1 or 16:9?',
    a: 'Yes. Pick from preset ratios: Free, 1:1 (square, Instagram), 4:3, 3:2, 16:9 (YouTube thumbnail, widescreen), 9:16 (Stories, TikTok, Reels), 3:4, and 2:3. The crop box snaps to the chosen ratio as you drag.',
  },
  {
    q: 'Can I make a circular crop?',
    a: 'Yes. Choose the Circle crop mode, drag to select a region, and the result is a circle cut out of your image. Download as PNG or WebP to keep the transparent corners. JPG does not support transparency.',
  },
  {
    q: 'Does the image cropper work on mobile?',
    a: 'Yes. The cropper is fully responsive and uses touch events. Drag with one finger to draw a crop box on any phone or tablet. The layout adapts to small screens so the crop area stays usable.',
  },
  {
    q: 'Can I crop very large images?',
    a: 'Yes, up to what your device can handle. The browser canvas has limits that vary by device (usually around 4096 to 8192 pixels per side, or 100 megapixels total). If your image is larger, the cropper still works on the displayed size and gives you a cropped result at the natural resolution of the selected region.',
  },
];

const ASPECT_PRESETS: { key: AspectKey; label: string; ratio: number | null }[] = [
  { key: 'free', label: 'Free', ratio: null },
  { key: '1:1', label: '1:1', ratio: 1 },
  { key: '4:3', label: '4:3', ratio: 4 / 3 },
  { key: '3:2', label: '3:2', ratio: 3 / 2 },
  { key: '16:9', label: '16:9', ratio: 16 / 9 },
  { key: '9:16', label: '9:16', ratio: 9 / 16 },
  { key: '3:4', label: '3:4', ratio: 3 / 4 },
  { key: '2:3', label: '2:3', ratio: 2 / 3 },
];

type AspectKey = 'free' | '1:1' | '4:3' | '3:2' | '16:9' | '9:16' | '3:4' | '2:3';
type CropShape = 'rect' | 'circle';
type OutputFormat = 'png' | 'jpeg' | 'webp';
interface CropFrac { x: number; y: number; w: number; h: number }
interface Dims { w: number; h: number }

const FORMAT_LABEL: Record<OutputFormat, string> = {
  png: 'PNG',
  jpeg: 'JPG',
  webp: 'WebP',
};

// ─── Canvas crop helpers (run 100% in the browser) ───────────────────────────
function cropRectangle(
  img: HTMLImageElement,
  srcX: number,
  srcY: number,
  srcW: number,
  srcH: number,
  format: OutputFormat,
): string {
  const w = Math.max(1, Math.round(srcW));
  const h = Math.max(1, Math.round(srcH));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context not available in this browser.');
  // White background for JPG (no alpha) — keeps dark PNG/WebP from turning black.
  if (format === 'jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, w, h);
  return canvas.toDataURL(`image/${format}`);
}

function cropCircle(
  img: HTMLImageElement,
  srcX: number,
  srcY: number,
  srcW: number,
  srcH: number,
  format: OutputFormat,
): string {
  const side = Math.max(1, Math.round(Math.min(srcW, srcH)));
  const canvas = document.createElement('canvas');
  canvas.width = side;
  canvas.height = side;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context not available in this browser.');
  // White background for JPG (no alpha) — keeps dark PNG/WebP from turning black.
  if (format === 'jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, side, side);
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(side / 2, side / 2, side / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  // Center the source box inside the square (inscribed circle of the box).
  ctx.drawImage(
    img,
    srcX + (srcW - side) / 2,
    srcY + (srcH - side) / 2,
    side,
    side,
    0,
    0,
    side,
    side,
  );
  ctx.restore();
  return canvas.toDataURL(`image/${format}`);
}

function aspectFor(shape: CropShape, key: AspectKey): number | null {
  if (shape === 'circle') return 1; // circle crop always uses a square box
  const preset = ASPECT_PRESETS.find((p) => p.key === key);
  return preset ? preset.ratio : null;
}

// Snap a raw drag bounding box to the requested aspect ratio, clamped to [0..1].
function computeCropFrac(
  start: { x: number; y: number },
  current: { x: number; y: number },
  aspect: number | null,
): CropFrac {
  const x1 = Math.max(0, Math.min(start.x, current.x));
  const y1 = Math.max(0, Math.min(start.y, current.y));
  const x2 = Math.min(1, Math.max(start.x, current.x));
  const y2 = Math.min(1, Math.max(start.y, current.y));
  let w = x2 - x1;
  let h = y2 - y1;
  if (aspect !== null) {
    // Shrink to fit the aspect ratio (anchor on top-left of bounding box).
    const wFromH = h * aspect;
    const hFromW = w / aspect;
    if (wFromH <= w) {
      w = wFromH;
    } else {
      h = hFromW;
    }
    // Re-clamp to image bounds (shrink further if we run off an edge).
    if (x1 + w > 1) {
      w = 1 - x1;
      h = w / aspect;
    }
    if (y1 + h > 1) {
      h = 1 - y1;
      w = h * aspect;
    }
  }
  return { x: x1, y: y1, w: Math.max(0, w), h: Math.max(0, h) };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function dataUrlBytes(dataUrl: string): number {
  const idx = dataUrl.indexOf(',');
  if (idx < 0) return 0;
  // base64 → bytes length ≈ (chars * 3) / 4 minus padding
  const b64 = dataUrl.slice(idx + 1);
  const pad = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - pad;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function ImageCropperClient() {
  // Upload + image state
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string>('');
  const [imageDims, setImageDims] = useState<Dims | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Tool state
  const [cropShape, setCropShape] = useState<CropShape>('rect');
  const [aspectKey, setAspectKey] = useState<AspectKey>('free');
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('png');

  // Crop selection (fractions of the displayed image, 0..1)
  const [cropFrac, setCropFrac] = useState<CropFrac | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  // Output state
  const [croppedDataUrl, setCroppedDataUrl] = useState<string | null>(null);
  const [croppedDims, setCroppedDims] = useState<Dims | null>(null);
  const [cropError, setCropError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Refs
  const imgRef = useRef<HTMLImageElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // ── Read a File into a Data URL ──
  const readFileAsDataUrl = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else reject(new Error('Could not read the file as an image.'));
      };
      reader.onerror = () => reject(new Error('Could not read the file.'));
      reader.readAsDataURL(file);
    });
  }, []);

  // ── Load an image File into the cropper ──
  const loadImageFile = useCallback(
    async (file: File) => {
      setUploadError(null);
      if (!file.type.startsWith('image/')) {
        setUploadError('Please pick an image file (PNG, JPG, WebP, GIF, or BMP).');
        return;
      }
      try {
        const dataUrl = await readFileAsDataUrl(file);
        setImageSrc(dataUrl);
        setImageName(file.name || 'pasted-image');
        setCropFrac(null);
        setCroppedDataUrl(null);
        setCroppedDims(null);
        setCropError(null);
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'Could not load the image.');
      }
    },
    [readFileAsDataUrl],
  );

  // ── Handle <input type="file"> change ──
  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) void loadImageFile(file);
      // Reset input value so the same file can be picked again later.
      e.target.value = '';
    },
    [loadImageFile],
  );

  // ── Drag & drop on the upload area ──
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) void loadImageFile(file);
    },
    [loadImageFile],
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  // ── Paste an image from the clipboard ──
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            void loadImageFile(file);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [loadImageFile]);

  // ── When the <img> finishes loading, capture natural dimensions ──
  const handleImgLoad = useCallback(() => {
    const img = imgRef.current;
    if (!img) return;
    setImageDims({ w: img.naturalWidth, h: img.naturalHeight });
  }, []);

  // ── Pointer → fraction (0..1) of the displayed image ──
  const pointerToFrac = useCallback((clientX: number, clientY: number): { x: number; y: number } | null => {
    const el = containerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const x = (clientX - rect.left) / rect.width;
    const y = (clientY - rect.top) / rect.height;
    return { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) };
  }, []);

  // ── Pointer handlers on the crop overlay ──
  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!imageSrc) return;
      const frac = pointerToFrac(e.clientX, e.clientY);
      if (!frac) return;
      dragStartRef.current = frac;
      setIsDragging(true);
      setCropError(null);
      // Capture the pointer so we keep getting move events even off the element.
      (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
      // Initialize the crop box at the start point (zero-size) so the overlay shows.
      setCropFrac({ x: frac.x, y: frac.y, w: 0, h: 0 });
    },
    [imageSrc, pointerToFrac],
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!isDragging || !dragStartRef.current) return;
      const frac = pointerToFrac(e.clientX, e.clientY);
      if (!frac) return;
      const aspect = aspectFor(cropShape, aspectKey);
      setCropFrac(computeCropFrac(dragStartRef.current, frac, aspect));
    },
    [isDragging, pointerToFrac, cropShape, aspectKey],
  );

  const handlePointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!isDragging) return;
      try {
        (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
      } catch {
        // releasePointerCapture can throw if the pointer was already released — safe to ignore.
      }
      setIsDragging(false);
      dragStartRef.current = null;
      // Drop zero-size crop boxes (user clicked without dragging).
      setCropFrac((prev) => {
        if (!prev) return prev;
        if (prev.w < 0.005 || prev.h < 0.005) return null;
        return prev;
      });
    },
    [isDragging],
  );

  // ── Apply the crop using the HTML5 Canvas API ──
  const applyCrop = useCallback(async () => {
    const img = imgRef.current;
    if (!img || !imageDims || !cropFrac) {
      setCropError('Draw a crop box on the image first.');
      return;
    }
    if (cropFrac.w < 0.005 || cropFrac.h < 0.005) {
      setCropError('Draw a larger crop box on the image.');
      return;
    }
    setIsProcessing(true);
    setCropError(null);
    // Defer to next frame so the spinner can paint before the (possibly heavy) canvas call.
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    try {
      const srcX = Math.round(cropFrac.x * imageDims.w);
      const srcY = Math.round(cropFrac.y * imageDims.h);
      const srcW = Math.round(cropFrac.w * imageDims.w);
      const srcH = Math.round(cropFrac.h * imageDims.h);
      const dataUrl =
        cropShape === 'circle'
          ? cropCircle(img, srcX, srcY, srcW, srcH, outputFormat)
          : cropRectangle(img, srcX, srcY, srcW, srcH, outputFormat);
      setCroppedDataUrl(dataUrl);
      const outSide =
        cropShape === 'circle' ? Math.min(srcW, srcH) : null;
      setCroppedDims(outSide ? { w: outSide, h: outSide } : { w: srcW, h: srcH });
    } catch (err) {
      setCropError(err instanceof Error ? err.message : 'Could not crop the image.');
    } finally {
      setIsProcessing(false);
    }
  }, [imageDims, cropFrac, cropShape, outputFormat]);

  // ── Download the cropped result ──
  const handleDownload = useCallback(() => {
    if (!croppedDataUrl || !imageName) return;
    const baseName = imageName.replace(/\.[^.]+$/, '');
    const ext = outputFormat === 'jpeg' ? 'jpg' : outputFormat;
    const a = document.createElement('a');
    a.href = croppedDataUrl;
    a.download = `${baseName}-crop-${Date.now()}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [croppedDataUrl, imageName, outputFormat]);

  // ── Reset everything ──
  const handleReset = useCallback(() => {
    setImageSrc(null);
    setImageName('');
    setImageDims(null);
    setCropFrac(null);
    setCroppedDataUrl(null);
    setCroppedDims(null);
    setUploadError(null);
    setCropError(null);
    setIsDragging(false);
    dragStartRef.current = null;
  }, []);

  // ── When shape / aspect / output changes, invalidate the stale preview ──
  useEffect(() => {
    setCroppedDataUrl(null);
    setCroppedDims(null);
  }, [cropShape, aspectKey, outputFormat]);

  // ── Derived display state ──
  const hasImage = !!imageSrc && !!imageDims;
  const hasCrop = !!cropFrac && cropFrac.w > 0.005 && cropFrac.h > 0.005;
  const hasResult = !!croppedDataUrl;
  const croppedBytes = croppedDataUrl ? dataUrlBytes(croppedDataUrl) : 0;

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (primary gradient)
            ═══════════════════════════════════════════════════════════════════ */}
        <ScrollFadeSection
          className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to"
        >
          <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              {/* Social proof */}
              <div className="flex justify-center mb-2 sm:mb-3">
                <div
                  className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-white/[0.08]"
                  style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
                >
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    100% Browser-Based
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Free · No Signup
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-300/90 font-semibold">
                    <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Live Preview
                  </span>
                </div>
              </div>

              {/* Headline */}
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">
                Free Image Cropper
              </h1>

              {/* Subtitle */}
              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Crop images to any size, aspect ratio (1:1, 4:3, 16:9, 9:16, 3:4, 2:3), or perfect circle.
                100% in your browser with the HTML5 Canvas API — no upload, no signup, no watermark.
                Download as PNG, JPG, or WebP.
              </p>

              {/* CTA */}
              <div className="flex justify-center">
                <a
                  href="#tool"
                  className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 sm:py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
                >
                  <Crop className="h-4 w-4" /> Start Cropping
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </a>
              </div>

              {/* Stats row */}
              <div className="hidden lg:grid mt-6 pt-4 border-t border-white/10 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">8</span>
                  <span className="text-[10px] text-white/60">Aspect Ratios</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">2</span>
                  <span className="text-[10px] text-white/60">Crop Shapes</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">3</span>
                  <span className="text-[10px] text-white/60">Output Formats</span>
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
                  <div
                    key={stat.label}
                    className="flex items-center gap-2 sm:gap-2.5 p-2 sm:p-3 rounded-lg bg-muted/30 border border-border/20"
                  >
                    <div className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md bg-muted/60 shrink-0">
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-xs font-semibold text-foreground block leading-tight">
                        {stat.label}
                      </span>
                      <span className="text-[8px] sm:text-[10px] text-muted-foreground/70 block leading-tight hidden sm:block">
                        {stat.detail}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10">
            <div className="max-w-5xl mx-auto">
              {/* Tool header */}
              <div className="text-center mb-4 sm:mb-6">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  The Tool
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Crop Your Image Now
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed max-w-2xl mx-auto">
                  Drag and drop, click to browse, or paste. Pick a shape, pick a ratio, drag to draw the crop box,
                  preview the result, and download. Everything happens in your browser.
                </p>
              </div>

              {/* Tool card */}
              <Card className="border-border/40 shadow-sm">
                <CardContent className="p-3 sm:p-5 lg:p-6">
                  {!hasImage ? (
                    /* ── Upload zone ── */
                    <div
                      onDrop={handleDrop}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onClick={() => fileInputRef.current?.click()}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          fileInputRef.current?.click();
                        }
                      }}
                      className={`relative cursor-pointer rounded-xl border-2 border-dashed transition-colors p-6 sm:p-10 lg:p-14 text-center ${
                        isDragOver
                          ? 'border-primary bg-primary/5'
                          : 'border-border/60 hover:border-primary/60 hover:bg-muted/40'
                      }`}
                      aria-label="Upload an image by clicking, dragging, or pasting"
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={handleFileInputChange}
                      />
                      <div className="flex flex-col items-center gap-3 sm:gap-4">
                        <div className="inline-flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-primary/10">
                          <Upload className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm sm:text-base font-bold text-foreground">
                            Drop your image here
                          </p>
                          <p className="text-[11px] sm:text-xs text-muted-foreground mt-1">
                            or <span className="text-primary font-semibold">click to browse</span> · or paste
                            with <kbd className="px-1.5 py-0.5 text-[10px] rounded border border-border/60 bg-muted/40 font-mono">Ctrl/⌘ + V</kbd>
                          </p>
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground/70 mt-2">
                            PNG · JPG · WebP · GIF · BMP — up to ~50 MP. 100% browser-based.
                          </p>
                        </div>
                        <div className="flex items-center gap-3 sm:gap-4 text-[10px] sm:text-xs text-muted-foreground/80">
                          <span className="inline-flex items-center gap-1">
                            <ClipboardPaste className="h-3 w-3" /> Paste
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MousePointerClick className="h-3 w-3" /> Click
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Upload className="h-3 w-3" /> Drag-drop
                          </span>
                        </div>
                      </div>
                      {uploadError && (
                        <p className="mt-3 text-xs text-destructive font-medium">{uploadError}</p>
                      )}
                    </div>
                  ) : (
                    /* ── Cropper workspace ── */
                    <div className="space-y-4 sm:space-y-5">
                      {/* Controls row 1 — shape + aspect + format */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                        {/* Shape */}
                        <div>
                          <label className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block mb-1.5">
                            Crop Shape
                          </label>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => setCropShape('rect')}
                              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                                cropShape === 'rect'
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-card text-foreground border-border/60 hover:border-border'
                              }`}
                            >
                              <Crop className="h-3.5 w-3.5" /> Rectangle
                            </button>
                            <button
                              type="button"
                              onClick={() => setCropShape('circle')}
                              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                                cropShape === 'circle'
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-card text-foreground border-border/60 hover:border-border'
                              }`}
                            >
                              <Circle className="h-3.5 w-3.5" /> Circle
                            </button>
                          </div>
                        </div>
                        {/* Aspect */}
                        <div>
                          <label className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block mb-1.5">
                            Aspect Ratio
                          </label>
                          <div className="grid grid-cols-4 gap-1">
                            {ASPECT_PRESETS.map((p) => {
                              const disabled = cropShape === 'circle' && p.key !== '1:1' && p.key !== 'free';
                              return (
                                <button
                                  key={p.key}
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => setAspectKey(p.key)}
                                  className={`px-1.5 py-1.5 rounded-md text-[10px] sm:text-[11px] font-semibold border transition-colors ${
                                    aspectKey === p.key
                                      ? 'bg-primary text-primary-foreground border-primary'
                                      : disabled
                                      ? 'bg-muted/30 text-muted-foreground/40 border-border/30 cursor-not-allowed'
                                      : 'bg-card text-foreground border-border/60 hover:border-border'
                                  }`}
                                  title={
                                    disabled
                                      ? 'Circle crop always uses a 1:1 square'
                                      : `Crop to ${p.label} ratio`
                                  }
                                >
                                  {p.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        {/* Format */}
                        <div>
                          <label className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block mb-1.5">
                            Output Format
                          </label>
                          <div className="grid grid-cols-3 gap-1.5">
                            {(['png', 'jpeg', 'webp'] as const).map((fmt) => (
                              <button
                                key={fmt}
                                type="button"
                                onClick={() => setOutputFormat(fmt)}
                                className={`px-2 py-2 rounded-lg text-[10px] sm:text-[11px] font-semibold border transition-colors ${
                                  outputFormat === fmt
                                    ? 'bg-primary text-primary-foreground border-primary'
                                    : 'bg-card text-foreground border-border/60 hover:border-border'
                                }`}
                              >
                                {FORMAT_LABEL[fmt]}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Image + crop overlay */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                            Source
                          </span>
                          {imageDims && (
                            <span className="text-[10px] sm:text-[11px] text-muted-foreground tabular-nums">
                              {imageDims.w} × {imageDims.h}px
                            </span>
                          )}
                        </div>
                        <div className="relative rounded-lg overflow-hidden bg-muted/40 border border-border/40 select-none">
                          {/* The image is rendered behind the overlay. We render it even before
                              load completes (browsers handle the partial state). */}
                          <img
                            ref={imgRef}
                            src={imageSrc ?? ''}
                            alt={imageName || 'Source image to crop'}
                            onLoad={handleImgLoad}
                            className="block w-full h-auto"
                            draggable={false}
                          />
                          {/* Pointer overlay — sits on top of the image and captures drags. */}
                          <div
                            ref={containerRef}
                            onPointerDown={handlePointerDown}
                            onPointerMove={handlePointerMove}
                            onPointerUp={handlePointerUp}
                            onPointerCancel={handlePointerUp}
                            className="absolute inset-0 cursor-crosshair touch-none"
                            style={{ touchAction: 'none' }}
                          >
                            {/* Dark mask outside the crop box (box-shadow trick). */}
                            {hasCrop && cropFrac && (
                              <div
                                className="absolute pointer-events-none"
                                style={{
                                  left: `${cropFrac.x * 100}%`,
                                  top: `${cropFrac.y * 100}%`,
                                  width: `${cropFrac.w * 100}%`,
                                  height: `${cropFrac.h * 100}%`,
                                  boxShadow: '0 0 0 9999px rgba(0,0,0,0.55)',
                                  border: '2px solid rgb(255,255,255)',
                                  borderRadius:
                                    cropShape === 'circle' ? '50%' : '2px',
                                }}
                              >
                                {/* Inner guide lines (rule of thirds). */}
                                <div className="absolute inset-0 pointer-events-none">
                                  <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/40" />
                                  <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/40" />
                                  <div className="absolute top-1/3 left-0 right-0 h-px bg-white/40" />
                                  <div className="absolute top-2/3 left-0 right-0 h-px bg-white/40" />
                                </div>
                              </div>
                            )}
                            {/* Hint shown when no crop is drawn yet. */}
                            {!hasCrop && (
                              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <span className="px-3 py-1.5 rounded-full text-[10px] sm:text-xs font-semibold text-white bg-black/55 backdrop-blur-sm">
                                  Click &amp; drag to draw a crop box
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                        {cropError && (
                          <p className="mt-2 text-xs text-destructive font-medium">{cropError}</p>
                        )}
                      </div>

                      {/* Action row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                        <div className="flex items-center gap-2">
                          <Button
                            onClick={applyCrop}
                            disabled={!hasCrop || isProcessing}
                            size="sm"
                            className="gap-1.5"
                          >
                            {isProcessing ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Crop className="h-3.5 w-3.5" />
                            )}
                            Apply Crop
                          </Button>
                          <Button onClick={handleReset} variant="outline" size="sm" className="gap-1.5">
                            <RefreshCcw className="h-3.5 w-3.5" /> New Image
                          </Button>
                        </div>
                        {hasCrop && cropFrac && imageDims && (
                          <span className="text-[10px] sm:text-[11px] text-muted-foreground tabular-nums">
                            Selection: {Math.round(cropFrac.w * imageDims.w)} × {Math.round(cropFrac.h * imageDims.h)}px
                            {cropShape === 'circle'
                              ? ` → circle ${Math.round(Math.min(cropFrac.w * imageDims.w, cropFrac.h * imageDims.h))}px`
                              : ''}
                          </span>
                        )}
                      </div>

                      {/* Preview + download row */}
                      {hasResult && croppedDataUrl && (
                        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 items-center p-3 sm:p-4 rounded-lg bg-background border border-border/40">
                          <div className="flex items-center justify-center sm:justify-start">
                            <img
                              src={croppedDataUrl}
                              alt="Cropped preview"
                              className="max-h-32 sm:max-h-40 w-auto max-w-full object-contain rounded-md border border-border/40 bg-[repeating-conic-gradient(hsl(var(--muted))_0_25%,transparent_0_50%)] bg-[length:16px_16px]"
                            />
                          </div>
                          <div className="flex flex-col items-start sm:items-end gap-1.5 sm:min-w-[160px]">
                            {croppedDims && (
                              <span className="text-[10px] sm:text-[11px] text-muted-foreground tabular-nums">
                                {croppedDims.w} × {croppedDims.h}px · {formatBytes(croppedBytes)}
                              </span>
                            )}
                            <Button onClick={handleDownload} size="sm" className="gap-1.5 w-full sm:w-auto">
                              <Download className="h-3.5 w-3.5" /> Download {FORMAT_LABEL[outputFormat]}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Tool tips */}
              <p className="mt-3 text-[10px] sm:text-[11px] text-muted-foreground/80 text-center max-w-2xl mx-auto">
                Tip: For a perfect circle, the box snaps to 1:1 automatically. Use PNG or WebP to keep transparent
                corners — JPG fills the corners with white.
              </p>
            </div>
          </div>
        </section>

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
                The Best Free Image Cropper
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Rectangle or circle. Any aspect ratio. Any output format. All in your browser — fast, free,
                and private.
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
            SECTION 5: HOW IT WORKS
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                How It Works
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Crop in 3 Easy Steps
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From upload to download in seconds. No accounts, no installs, no waiting.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {HOW_IT_WORKS.map((step) => {
                const Icon = step.icon;
                return (
                  <Card key={step.title} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-4 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary/10 text-primary mb-2 sm:mb-3">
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

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Use Cases
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Cropping for Every Project
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Social media, websites, profile pictures, product photos, and private pictures — one tool, every use.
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
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  FAQ
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details
                    key={i}
                    className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors"
                  >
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

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">Ready to Crop an Image?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no upload. Rectangle or circle crop. 8 aspect ratio presets. PNG, JPG, WebP
              download. 100% in your browser.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Crop className="h-4 w-4" /> Open the Cropper
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
              <Lock className="h-3 w-3 inline" /> 100% private
              <span className="hidden sm:inline">·</span>
              <a href="/image-resizer/" className="text-white/80 underline underline-offset-2 hover:text-white">
                Image Resizer
              </a>{' '}
              ·{' '}
              <a href="/image-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">
                Image Rotator
              </a>{' '}
              ·{' '}
              <a href="/image-flipper/" className="text-white/80 underline underline-offset-2 hover:text-white">
                Image Flipper
              </a>{' '}
              ·{' '}
              <a href="/bulk-image-resizer/" className="text-white/80 underline underline-offset-2 hover:text-white">
                Bulk Image Resizer
              </a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
