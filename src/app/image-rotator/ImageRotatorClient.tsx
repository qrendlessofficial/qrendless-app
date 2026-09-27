'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  Upload,
  RotateCw,
  RotateCcw,
  RotateCw as Rotate180,
  Download,
  Loader2,
  Check,
  AlertTriangle,
  Image as ImageIcon,
  Shield,
  Zap,
  Star,
  Crop,
  MousePointerClick,
  Settings2,
  FileDown,
  ArrowRight,
  Smartphone,
  Camera,
  Briefcase,
  PenTool,
  Building2,
  Newspaper,
  ClipboardPaste,
  Rotate3d,
  Sparkles,
  Scissors,
  RefreshCw,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Shield, label: '100% Browser-Based', detail: 'No server uploads' },
  { icon: Zap, label: 'Live Preview', detail: 'Instant rotation' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free, no watermark' },
  { icon: Download, label: 'PNG · JPG · WebP', detail: 'Three export formats' },
];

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
];

const HOW_IT_WORKS = [
  {
    icon: MousePointerClick,
    title: '1. Upload Your Image',
    desc: 'Drag-drop a file onto the upload zone, click to browse, or paste a screenshot directly from your clipboard (Ctrl/Cmd+V). PNG, JPG, WebP, GIF, and BMP all work.',
  },
  {
    icon: Settings2,
    title: '2. Rotate to Any Angle',
    desc: 'Click 90° Left, 90° Right, or 180° for quick turns. For finer control, drag the Custom Angle slider anywhere from 0 to 360 degrees. Toggle Auto-Trim to crop transparent edges.',
  },
  {
    icon: FileDown,
    title: '3. Pick Format & Download',
    desc: 'Choose PNG (lossless + transparency), JPG (smaller, opaque), or WebP (modern, smallest). Adjust the quality slider for JPG/WebP. Click Download — your file is saved instantly.',
  },
];

const USE_CASES = [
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

// ─── Types ──────────────────────────────────────────────────────────────────
type OutputFormat = 'image/png' | 'image/jpeg' | 'image/webp';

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
  if (outputFormat === 'image/jpeg') {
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
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('image/png');
  const [quality, setQuality] = useState<number>(92); // 50-100, used for JPG/WebP

  // ── UI state ──
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultDimensions, setResultDimensions] = useState<ImageDimensions | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // ── Refs ──
  const imgRef = useRef<HTMLImageElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dropZoneRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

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
    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result as string;
      const img = new Image();
      img.onload = () => {
        imgRef.current = img;
        setImageSrc(src);
        setAngle(0);
        setAutoTrim(false);
        setFileName((file.name || 'image').replace(/\.[^.]+$/, '') || 'image');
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
  }, []);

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

  // ── Trigger the hidden file picker ──
  const triggerFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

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
  const handleQualitySlider = useCallback((values: number[]) => {
    if (values.length > 0) setQuality(values[0]);
  }, []);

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
  const handleDownload = useCallback(() => {
    if (!imgRef.current) return;
    const canvas = buildResultCanvas(
      imgRef.current,
      angle,
      autoTrim,
      outputFormat,
    );
    const ext =
      outputFormat === 'image/png'
        ? 'png'
        : outputFormat === 'image/jpeg'
          ? 'jpg'
          : 'webp';
    const qualityArg = outputFormat === 'image/png' ? undefined : quality / 100;
    const dataUrl = canvas.toDataURL(outputFormat, qualityArg);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${fileName || 'image'}-rotated-${angle}deg.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [angle, autoTrim, outputFormat, quality, fileName]);

  // ── Reset everything ──
  const handleReset = useCallback(() => {
    setImageSrc(null);
    setFileName('image');
    setAngle(0);
    setAutoTrim(false);
    setOutputFormat('image/png');
    setQuality(92);
    setError(null);
    setResultDimensions(null);
    imgRef.current = null;
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  // ── Derived display state ──
  const hasImage = !!imageSrc && !!imgRef.current;
  const qualityLabel = `${quality}%`;
  const angleLabel = `${angle}°`;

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
                Free Image Rotator
              </h1>

              {/* Subtitle */}
              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Rotate images by 90°, 180°, 270°, or any custom angle from 0 to 360°. Drag-drop, click, or paste.
                Live preview, no signup, no watermark. Download as PNG, JPG, or WebP. 100% browser-based — your
                image never leaves your device.
              </p>

              {/* CTA */}
              <div className="flex justify-center">
                <a
                  href="#rotator-tool"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
                >
                  <Rotate3d className="h-4 w-4" /> Rotate an Image Now
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </a>
              </div>

              {/* Stats row */}
              <div className="hidden lg:grid mt-6 pt-4 border-t border-white/10 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">360°</span>
                  <span className="text-[10px] text-white/60">Any Angle</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">100%</span>
                  <span className="text-[10px] text-white/60">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">3</span>
                  <span className="text-[10px] text-white/60">Export Formats</span>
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
            SECTION 3: ROTATOR TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" id="rotator-tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Image Rotator Tool
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Rotate Any Image to Any Angle
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Upload a PNG, JPG, WebP, GIF, or BMP. Use the quick buttons or the slider. Download the rotated image in any format. All processing happens in your browser.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* ── LEFT: Upload + Controls ── */}
                <div className="space-y-4">
                  {/* Upload zone */}
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                        <Upload className="h-4 w-4" aria-hidden="true" /> 1. Upload Image
                      </h3>
                      <div
                        ref={dropZoneRef}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        onClick={triggerFilePicker}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            triggerFilePicker();
                          }
                        }}
                        className={`relative flex flex-col items-center justify-center min-h-[160px] rounded-lg border-2 border-dashed cursor-pointer transition-colors p-4 text-center ${
                          isDragging
                            ? 'border-primary bg-primary/5'
                            : 'border-border/60 hover:border-primary/60 hover:bg-accent/30'
                        }`}
                        aria-label="Upload image — drag-drop, click, or paste"
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="sr-only"
                          aria-hidden="true"
                        />
                        <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-muted/60 mb-2">
                          <Upload className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                        </div>
                        <p className="text-xs font-semibold text-foreground">
                          {hasImage ? 'Replace image' : 'Drop image here, click to browse, or paste (Ctrl/Cmd+V)'}
                        </p>
                        <p className="mt-1 text-[10px] text-muted-foreground/70 leading-snug">
                          PNG · JPG · WebP · GIF · BMP · up to ~20 MB
                        </p>
                        {hasImage && (
                          <p className="mt-2 text-[10px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                            <Check className="h-3 w-3" aria-hidden="true" /> {fileName || 'image'} loaded
                          </p>
                        )}
                      </div>

                      {/* Paste hint + clear button */}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <p className="text-[10px] text-muted-foreground flex items-center gap-1 leading-snug flex-1 min-w-0">
                          <ClipboardPaste className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">Tip: press Ctrl/Cmd+V to paste from clipboard.</span>
                        </p>
                        {hasImage && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleReset}
                            className="text-[10px] h-7 px-2 shrink-0"
                            aria-label="Clear image and start over"
                          >
                            <RefreshCw className="h-3 w-3 mr-1" aria-hidden="true" /> Clear
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Rotation controls */}
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                        <Rotate3d className="h-4 w-4" aria-hidden="true" /> 2. Rotate
                      </h3>

                      {/* Quick rotate buttons */}
                      <div className="text-[10px] font-semibold text-muted-foreground mb-1.5">Quick rotate</div>
                      <div className="grid grid-cols-3 gap-2 mb-4">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={rotate90Left}
                          disabled={!hasImage}
                          className="gap-1.5 h-9"
                          aria-label="Rotate 90 degrees left (counter-clockwise)"
                        >
                          <RotateCcw className="h-4 w-4" /> 90° Left
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={rotate180}
                          disabled={!hasImage}
                          className="gap-1.5 h-9"
                          aria-label="Rotate 180 degrees"
                        >
                          <Rotate180 className="h-4 w-4" /> 180°
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={rotate90Right}
                          disabled={!hasImage}
                          className="gap-1.5 h-9"
                          aria-label="Rotate 90 degrees right (clockwise)"
                        >
                          <RotateCw className="h-4 w-4" /> 90° Right
                        </Button>
                      </div>

                      {/* Custom angle slider */}
                      <div className="mb-1.5 flex items-center justify-between">
                        <Label htmlFor="rot-angle" className="text-[10px] font-semibold">
                          Custom angle
                        </Label>
                        <span className="text-xs font-mono font-bold text-primary tabular-nums">{angleLabel}</span>
                      </div>
                      <Slider
                        id="rot-angle"
                        min={0}
                        max={360}
                        step={1}
                        value={[angle]}
                        onValueChange={handleAngleSlider}
                        disabled={!hasImage}
                        aria-label="Custom rotation angle (0 to 360 degrees)"
                      />
                      <div className="mt-1 flex justify-between text-[9px] text-muted-foreground/60 tabular-nums">
                        <span>0°</span>
                        <span>90°</span>
                        <span>180°</span>
                        <span>270°</span>
                        <span>360°</span>
                      </div>

                      {/* Auto-trim toggle */}
                      <label
                        htmlFor="rot-trim"
                        className={`mt-4 flex items-start gap-2 p-2 rounded-md border border-border/40 cursor-pointer transition-colors ${
                          !hasImage ? 'opacity-50 pointer-events-none' : 'hover:bg-accent/40'
                        }`}
                      >
                        <input
                          id="rot-trim"
                          type="checkbox"
                          checked={autoTrim}
                          onChange={(e) => setAutoTrim(e.target.checked)}
                          disabled={!hasImage}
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

                      {/* Reset rotation */}
                      <div className="pt-3 mt-3 border-t border-border/30">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={resetAngle}
                          disabled={!hasImage || (angle === 0 && !autoTrim)}
                          className="text-[10px] h-7 px-2"
                        >
                          <RefreshCw className="h-3 w-3 mr-1.5" aria-hidden="true" /> Reset rotation
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Output format + download */}
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                        <FileDown className="h-4 w-4" aria-hidden="true" /> 3. Download
                      </h3>

                      {/* Format selector */}
                      <Label htmlFor="rot-format" className="text-[10px] font-semibold">
                        Output format
                      </Label>
                      <select
                        id="rot-format"
                        value={outputFormat}
                        onChange={(e) => setOutputFormat(e.target.value as OutputFormat)}
                        disabled={!hasImage}
                        className="mt-1 w-full h-9 rounded-md border border-input bg-background px-2 text-xs sm:text-sm"
                      >
                        <option value="image/png">PNG — lossless, supports transparency</option>
                        <option value="image/jpeg">JPG — smaller, opaque (white bg)</option>
                        <option value="image/webp">WebP — modern, smallest file size</option>
                      </select>

                      {/* Quality slider (only for JPG/WebP) */}
                      {outputFormat !== 'image/png' && (
                        <div className="mt-3">
                          <div className="mb-1.5 flex items-center justify-between">
                            <Label htmlFor="rot-quality" className="text-[10px] font-semibold">
                              Quality
                            </Label>
                            <span className="text-xs font-mono font-bold text-primary tabular-nums">{qualityLabel}</span>
                          </div>
                          <Slider
                            id="rot-quality"
                            min={50}
                            max={100}
                            step={1}
                            value={[quality]}
                            onValueChange={handleQualitySlider}
                            disabled={!hasImage}
                            aria-label="Output quality (50 to 100 percent)"
                          />
                          <div className="mt-1 flex justify-between text-[9px] text-muted-foreground/60 tabular-nums">
                            <span>50%</span>
                            <span>75%</span>
                            <span>100%</span>
                          </div>
                        </div>
                      )}

                      {/* Download button */}
                      <Button
                        type="button"
                        size="lg"
                        onClick={handleDownload}
                        disabled={!hasImage}
                        className="mt-4 w-full gap-1.5 h-10"
                        aria-label="Download the rotated image"
                      >
                        <Download className="h-4 w-4" aria-hidden="true" /> Download Rotated Image
                      </Button>
                      <p className="mt-2 text-[10px] text-muted-foreground leading-relaxed text-center">
                        File name: <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">{fileName || 'image'}-rotated-{angle}deg.{outputFormat === 'image/png' ? 'png' : outputFormat === 'image/jpeg' ? 'jpg' : 'webp'}</code>
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* ── RIGHT: Live Preview ── */}
                <div className="space-y-4">
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                          <ImageIcon className="h-4 w-4" aria-hidden="true" /> Live Preview
                        </h3>
                        <div className="flex items-center gap-1.5">
                          {isProcessing && (
                            <Badge variant="outline" className="text-[10px] gap-1">
                              <Loader2 className="h-2.5 w-2.5 animate-spin" aria-hidden="true" /> Rotating…
                            </Badge>
                          )}
                          {hasImage && !isProcessing && resultDimensions && (
                            <Badge variant="outline" className="text-[10px] gap-1 text-emerald-600 dark:text-emerald-400">
                              <Check className="h-2.5 w-2.5" aria-hidden="true" /> {resultDimensions.w}×{resultDimensions.h}px · {angleLabel}
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div
                        className="flex flex-col items-center justify-center min-h-[300px] sm:min-h-[400px] bg-white rounded-lg border border-border/40 p-4 relative overflow-hidden"
                        style={{
                          backgroundImage:
                            'linear-gradient(45deg, #f3f4f6 25%, transparent 25%), linear-gradient(-45deg, #f3f4f6 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f3f4f6 75%), linear-gradient(-45deg, transparent 75%, #f3f4f6 75%)',
                          backgroundSize: '16px 16px',
                          backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                        }}
                      >
                        {/* Empty state */}
                        {!hasImage && !error && (
                          <div className="text-center p-3" role="status">
                            <ImageIcon className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" aria-hidden="true" />
                            <p className="text-[11px] text-muted-foreground/70 leading-relaxed">
                              Upload an image to see the rotated preview here.
                              <br />
                              Drag-drop, click the upload zone, or paste from clipboard.
                            </p>
                          </div>
                        )}

                        {/* Error state */}
                        {error && (
                          <div className="text-center p-3" role="alert">
                            <AlertTriangle className="h-6 w-6 text-amber-500 mx-auto mb-1" aria-hidden="true" />
                            <p className="text-[11px] text-amber-700 dark:text-amber-300 leading-relaxed">{error}</p>
                          </div>
                        )}

                        {/* Canvas (always in DOM when image is loaded, scaled by CSS) */}
                        <canvas
                          ref={previewCanvasRef}
                          className={`max-w-full max-h-[400px] object-contain ${hasImage ? '' : 'hidden'}`}
                          style={{ imageRendering: 'auto' }}
                          aria-label={`Preview of ${fileName || 'image'} rotated by ${angle} degrees`}
                          role="img"
                        />
                      </div>

                      <p className="mt-2 text-[10px] text-muted-foreground text-center leading-relaxed">
                        Rendered in your browser via the <a href="https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API" target="_blank" rel="noopener noreferrer" className="text-primary/80 hover:text-primary underline underline-offset-2">HTML5 Canvas API</a>. Your image never leaves your device.
                      </p>
                    </CardContent>
                  </Card>

                  {/* How it works (compact, in-tool) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {HOW_IT_WORKS.map((step, i) => {
                      const Icon = step.icon;
                      return (
                        <Card key={i} className="border-border/40">
                          <CardContent className="p-4 text-center">
                            <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2">
                              <Icon className="h-4 w-4" />
                            </div>
                            <h4 className="text-xs font-bold text-foreground">{step.title}</h4>
                            <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">{step.desc}</p>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              </div>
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
            SECTION 8: FINAL CTA + RELATED TOOLS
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
              </div>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
