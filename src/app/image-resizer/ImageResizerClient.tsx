'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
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
  FlipHorizontal,
  Crop,
  Boxes,
  FileImage,
  Percent,
  Eye,
  Camera,
  Smartphone,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Layers, label: 'PNG + JPG + WebP', detail: 'Three output formats' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'Instant Resize', detail: 'Live preview, no waiting' },
];

const FEATURE_CARDS = [
  { icon: Zap, title: 'Instant Resize', desc: 'Drag the slider or type the new size. See the resized preview update instantly. No waiting, no page reload.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. The HTML5 Canvas API does all the work inside your browser. No uploads. No tracking.', color: 'from-emerald-600 to-emerald-500' },
  { icon: FileDown, title: 'Three Formats', desc: 'Download as PNG for sharp graphics, JPG for small photos, or WebP for the smallest modern files. Pick the best one.', color: 'from-amber-600 to-amber-500' },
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
  { icon: MousePointerClick, title: '1. Upload Your Image', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. JPG, PNG, WebP, and BMP all work.' },
  { icon: Settings2, title: '2. Pick the New Size', desc: 'Type exact pixels for width and height, or drag the percentage slider from 10% to 200%. Tick "Maintain aspect ratio" to avoid stretching.' },
  { icon: FileDown, title: '3. Download the Result', desc: 'Choose PNG, JPG, or WebP, then click Download. The resized file saves to your device instantly. No watermark, no waiting.' },
];

const FAQ_ITEMS = [
  { q: 'Is the image resizer free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Resize one image or a thousand — same free price forever.' },
  { q: 'How does the image resizer work?', a: 'The tool loads your image into your browser using the HTML5 Canvas API. You set the new width or height (in pixels) or pick a percentage. The canvas redraws the image at the new size. You then download the resized file as PNG, JPG, or WebP. Nothing is sent to a server.' },
  { q: 'Is my image uploaded to a server?', a: 'No. Your image never leaves your device. All resizing happens inside your browser using the Canvas API. There is no upload, no server, no copy of your photo saved anywhere. 100% private.' },
  { q: 'What image formats can I resize?', a: 'You can upload JPG, PNG, WebP, GIF (first frame), and BMP files. You can download the resized image as PNG (best for graphics with transparency), JPG (smallest for photos), or WebP (modern, smallest file size).' },
  { q: 'Can I resize by exact pixels?', a: 'Yes. Type the exact width or height in pixels. Tick the "Maintain aspect ratio" box and the other dimension fills in automatically so your image is not stretched or squished.' },
  { q: 'Can I resize by percentage?', a: 'Yes. Drag the slider from 10% to 200%. At 50% the image is half the original size. At 200% it is doubled. The aspect ratio is always kept when you use the percentage slider.' },
  { q: 'Will resizing reduce image quality?', a: 'Resizing down (smaller) keeps quality high. Resizing up (larger) can look softer because the tool adds new pixels. PNG keeps full quality. JPG and WebP let you pick a quality level to balance size and sharpness.' },
  { q: 'Can I download the resized image?', a: 'Yes. Pick PNG, JPG, or WebP and click Download. The file saves to your device instantly. No watermark, no waiting, no email required.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const FORMAT_MIME: Record<'png' | 'jpg' | 'webp', string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
};

const FORMAT_EXT: Record<'png' | 'jpg' | 'webp', string> = {
  png: 'png',
  jpg: 'jpg',
  webp: 'webp',
};

// ─── Component ───────────────────────────────────────────────────────────────
export default function ImageResizerClient() {
  // original image state
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [originalSize, setOriginalSize] = useState<number>(0);
  const imgRef = useRef<HTMLImageElement | null>(null);
  // resized state
  const [resizedUrl, setResizedUrl] = useState<string | null>(null);
  const [resizedDims, setResizedDims] = useState<{ width: number; height: number } | null>(null);
  const [resizedSize, setResizedSize] = useState<number>(0);
  // tool settings
  const [mode, setMode] = useState<'pixels' | 'percentage'>('pixels');
  const [targetWidth, setTargetWidth] = useState<number>(0);
  const [targetHeight, setTargetHeight] = useState<number>(0);
  const [maintainAspect, setMaintainAspect] = useState<boolean>(true);
  const [percentage, setPercentage] = useState<number>(100);
  const [outputFormat, setOutputFormat] = useState<'png' | 'jpg' | 'webp'>('png');
  const [quality, setQuality] = useState<number>(90);
  // UI state
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  // refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const originalUrlRef = useRef<string | null>(null);
  const resizedUrlRef = useRef<string | null>(null);

  // keep refs in sync with state for cleanup on unmount
  useEffect(() => { originalUrlRef.current = originalUrl; }, [originalUrl]);
  useEffect(() => { resizedUrlRef.current = resizedUrl; }, [resizedUrl]);

  // ─── Load file: validate, create object URL, decode image dimensions ───
  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please pick an image file (JPG, PNG, WebP, GIF, or BMP).');
      return;
    }
    setError(null);
    setIsProcessing(true);
    // cleanup any previous object URLs
    if (originalUrlRef.current && originalUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(originalUrlRef.current);
    }
    if (resizedUrlRef.current && resizedUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resizedUrlRef.current);
    }
    setResizedUrl(null);
    setResizedDims(null);
    setResizedSize(0);
    setOriginalFile(file);
    setOriginalSize(file.size);
    const url = URL.createObjectURL(file);
    setOriginalUrl(url);
    originalUrlRef.current = url;
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      setOriginalDims({ width: w, height: h });
      setTargetWidth(w);
      setTargetHeight(h);
      setPercentage(100);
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
    // reset so the same file can be picked again later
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

  const handlePercentageChange = useCallback((p: number) => {
    if (!originalDims) return;
    const clamped = Math.max(10, Math.min(200, p));
    setPercentage(clamped);
    setTargetWidth(Math.max(1, Math.round((originalDims.width * clamped) / 100)));
    setTargetHeight(Math.max(1, Math.round((originalDims.height * clamped) / 100)));
  }, [originalDims]);

  // ─── Live preview: redraw resized image on every settings change ───
  // Note: the setTimeout callback (debounced 150ms) is the right place for
  // setResizedUrl/setResizedDims/setResizedSize. They are batched together
  // by React 18 — one render per settings change. The previous resized
  // preview stays visible until the new one is ready (no spinner needed for
  // ~150 ms of canvas work).
  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const timer = setTimeout(() => {
      const img = imgRef.current;
      if (!img) return;
      const w = Math.max(1, Math.min(10000, targetWidth || originalDims.width));
      const h = Math.max(1, Math.min(10000, targetHeight || originalDims.height));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      // JPG doesn't support transparency — fill white background first
      if (outputFormat === 'jpg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
      }
      // High-quality smoothing (best for downscaling)
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
      setResizedDims({ width: w, height: h });
      // Live preview as data URL (data: URLs don't need revoking)
      const mime = FORMAT_MIME[outputFormat];
      const dataUrl = canvas.toDataURL(mime, outputFormat === 'png' ? undefined : quality / 100);
      setResizedUrl(dataUrl);
      // Rough size estimate from data URL length (base64 → bytes)
      const base64 = dataUrl.split(',')[1] || '';
      const bytes = Math.round((base64.length * 3) / 4);
      setResizedSize(bytes);
    }, 150);
    return () => clearTimeout(timer);
  }, [originalDims, targetWidth, targetHeight, outputFormat, quality]);

  // ─── Download: render at full quality and trigger download ───
  const handleDownload = useCallback(() => {
    const img = imgRef.current;
    if (!img || !originalDims) return;
    const w = Math.max(1, Math.min(10000, targetWidth || originalDims.width));
    const h = Math.max(1, Math.min(10000, targetHeight || originalDims.height));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (outputFormat === 'jpg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
    const mime = FORMAT_MIME[outputFormat];
    canvas.toBlob((blob) => {
      if (!blob) return;
      setResizedSize(blob.size);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';
      link.download = `${baseName}-${w}x${h}.${FORMAT_EXT[outputFormat]}`;
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, mime, outputFormat === 'png' ? undefined : quality / 100);
  }, [originalDims, targetWidth, targetHeight, outputFormat, quality, originalFile]);

  // ─── Reset: clear all state and pick another image ───
  const handleReset = useCallback(() => {
    if (originalUrlRef.current && originalUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(originalUrlRef.current);
    }
    if (resizedUrlRef.current && resizedUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resizedUrlRef.current);
    }
    setOriginalFile(null);
    setOriginalUrl(null);
    setOriginalDims(null);
    setOriginalSize(0);
    setResizedUrl(null);
    setResizedDims(null);
    setResizedSize(0);
    setError(null);
    imgRef.current = null;
    originalUrlRef.current = null;
    resizedUrlRef.current = null;
  }, []);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      if (originalUrlRef.current && originalUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(originalUrlRef.current);
      }
      if (resizedUrlRef.current && resizedUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(resizedUrlRef.current);
      }
    };
  }, []);

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (marketing landing)
            ═══════════════════════════════════════════════════════════════════ */}
        <ScrollFadeSection className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              {/* Social proof */}
              <div className="flex justify-center mb-2 sm:mb-3">
                <div className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-white/[0.08]" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400" /> PNG · JPG · WebP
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
                Resize any image by exact pixels or by percentage (10%–200%). Keep aspect ratio. Download as PNG, JPG, or WebP. 100% browser-based — your photos never leave your device.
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
                  <span className="text-lg font-bold text-white tabular-nums">3</span>
                  <span className="text-[10px] text-white/60">Output Formats</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">100%</span>
                  <span className="text-[10px] text-white/60">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">10–200%</span>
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

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL (the actual image resizer UI with Canvas API)
            ═══════════════════════════════════════════════════════════════════ */}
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
              {!originalFile ? (
                /* ── UPLOAD AREA (drag-drop + click + paste) ── */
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
              ) : (
                /* ── FULL TOOL UI ── */
                <div className="space-y-4 sm:space-y-6">
                  {/* 1. Previews side-by-side (original | resized) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    {/* ORIGINAL */}
                    <Card className="border-border/40">
                      <CardContent className="p-3 sm:p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] sm:text-xs font-bold text-foreground uppercase tracking-wider">Original</span>
                          {originalDims && (
                            <span className="text-[10px] sm:text-xs text-muted-foreground tabular-nums">
                              {originalDims.width} × {originalDims.height}
                            </span>
                          )}
                        </div>
                        <div className="aspect-square bg-muted/30 rounded-lg overflow-hidden flex items-center justify-center p-2">
                          {originalUrl && (
                            <img src={originalUrl} alt="Original image" className="max-w-full max-h-full object-contain" />
                          )}
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[10px] sm:text-xs">
                          <span className="text-muted-foreground">File size</span>
                          <span className="font-semibold text-foreground tabular-nums">{formatBytes(originalSize)}</span>
                        </div>
                      </CardContent>
                    </Card>
                    {/* RESIZED */}
                    <Card className="border-border/40">
                      <CardContent className="p-3 sm:p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] sm:text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                            {isProcessing && <Loader2 className="h-3 w-3 animate-spin" />} Resized
                          </span>
                          {resizedDims && (
                            <span className="text-[10px] sm:text-xs text-muted-foreground tabular-nums">
                              {resizedDims.width} × {resizedDims.height}
                            </span>
                          )}
                        </div>
                        <div className="aspect-square bg-muted/30 rounded-lg overflow-hidden flex items-center justify-center p-2">
                          {resizedUrl ? (
                            <img src={resizedUrl} alt="Resized image preview" className="max-w-full max-h-full object-contain" />
                          ) : (
                            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                          )}
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[10px] sm:text-xs">
                          <span className="text-muted-foreground">File size</span>
                          <span className="font-semibold text-foreground tabular-nums">{formatBytes(resizedSize)}</span>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* 2. Settings: mode toggle + size controls */}
                  <Card className="border-border/40">
                    <CardContent className="p-3 sm:p-5">
                      {/* Mode toggle */}
                      <div className="flex items-center gap-2 mb-4">
                        <button
                          type="button"
                          onClick={() => setMode('pixels')}
                          className={`flex-1 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all no-underline ${mode === 'pixels' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                        >
                          By Pixels
                        </button>
                        <button
                          type="button"
                          onClick={() => setMode('percentage')}
                          className={`flex-1 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all no-underline ${mode === 'percentage' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                        >
                          <Percent className="inline h-3.5 w-3.5 mr-1" /> By Percentage
                        </button>
                      </div>

                      {mode === 'pixels' ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <Label htmlFor="ir-width" className="text-[10px] sm:text-xs font-semibold">Width (px)</Label>
                              <Input
                                id="ir-width"
                                type="number"
                                min={1}
                                max={10000}
                                value={targetWidth}
                                onChange={(e) => handleWidthChange(parseInt(e.target.value || '0', 10))}
                                className="mt-1 text-sm h-10 tabular-nums"
                              />
                            </div>
                            <div>
                              <Label htmlFor="ir-height" className="text-[10px] sm:text-xs font-semibold">Height (px)</Label>
                              <Input
                                id="ir-height"
                                type="number"
                                min={1}
                                max={10000}
                                value={targetHeight}
                                onChange={(e) => handleHeightChange(parseInt(e.target.value || '0', 10))}
                                className="mt-1 text-sm h-10 tabular-nums"
                              />
                            </div>
                          </div>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <Checkbox checked={maintainAspect} onCheckedChange={(v) => setMaintainAspect(Boolean(v))} />
                            <span className="text-xs sm:text-sm font-medium text-foreground">Maintain aspect ratio</span>
                          </label>
                          {originalDims && (
                            <p className="text-[11px] text-muted-foreground">
                              Original: <span className="font-semibold text-foreground tabular-nums">{originalDims.width} × {originalDims.height}</span> px.
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <Label htmlFor="ir-pct" className="text-[10px] sm:text-xs font-semibold">Scale percentage</Label>
                            <span className="text-sm font-bold text-foreground tabular-nums">{percentage}%</span>
                          </div>
                          <Slider
                            id="ir-pct"
                            value={[percentage]}
                            min={10}
                            max={200}
                            step={5}
                            onValueChange={(v) => handlePercentageChange(v[0] ?? 100)}
                            className="mt-2"
                          />
                          <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                            <span>10% (smaller)</span>
                            <span>100% (original)</span>
                            <span>200% (larger)</span>
                          </div>
                          {resizedDims && originalDims && (
                            <p className="text-[11px] text-muted-foreground">
                              New size: <span className="font-semibold text-foreground tabular-nums">{resizedDims.width} × {resizedDims.height}</span> px (from <span className="tabular-nums">{originalDims.width} × {originalDims.height}</span>).
                            </p>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* 3. Output format + quality + download */}
                  <Card className="border-border/40">
                    <CardContent className="p-3 sm:p-5">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                        <div className="sm:col-span-1">
                          <Label className="text-[10px] sm:text-xs font-semibold">Output format</Label>
                          <select
                            value={outputFormat}
                            onChange={(e) => setOutputFormat(e.target.value as 'png' | 'jpg' | 'webp')}
                            className="mt-1 w-full h-10 rounded-md border border-input bg-background text-sm px-2"
                          >
                            <option value="png">PNG (lossless)</option>
                            <option value="jpg">JPG (smallest)</option>
                            <option value="webp">WebP (modern)</option>
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <Label className="text-[10px] sm:text-xs font-semibold">
                            Quality {outputFormat === 'png' ? '(not used for PNG)' : `(${quality}%)`}
                          </Label>
                          <Slider
                            value={[quality]}
                            min={50}
                            max={100}
                            step={5}
                            onValueChange={(v) => setQuality(v[0] ?? 90)}
                            disabled={outputFormat === 'png'}
                            className="mt-3"
                          />
                        </div>
                      </div>
                      <div className="mt-4 flex flex-col sm:flex-row gap-2 sm:gap-3 sm:items-center">
                        <button
                          onClick={handleDownload}
                          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm"
                        >
                          <Download className="h-4 w-4" /> Download {outputFormat.toUpperCase()}
                        </button>
                        <button
                          onClick={handleReset}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground text-xs sm:text-sm font-semibold transition-colors active:scale-95"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" /> Pick Another Image
                        </button>
                      </div>
                      {error && (
                        <div className="mt-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                          {error}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                The Best Free Image Resizer
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Three output formats, exact pixels or percentage, live preview. No signup, no watermark, no limits. 100% browser-based.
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

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: HOW IT WORKS
            ═══════════════════════════════════════════════════════════════════ */}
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

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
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

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED IMAGE TOOLS (internal links)
            ═══════════════════════════════════════════════════════════════════ */}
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

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">
              Ready to Resize Your Image?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Resize by pixels or percentage. Download PNG, JPG, or WebP. 100% browser-based.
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
              <a href="/bulk-image-resizer/" className="text-white/80 underline underline-offset-2 hover:text-white">Bulk Image Resizer</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
