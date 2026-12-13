'use client';

import { useState, useCallback, useRef, useEffect, useLayoutEffect } from 'react';
import { usePathname } from 'next/navigation';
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
import ImageToolAddBox from '@/components/shared/ImageToolAddBox';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import {
  RotateCw,
  RotateCcw,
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
  RefreshCw,
  ArrowLeft,
  FileImage,
  Image as ImageIcon,
} from '@/components/shared/sprite-icons';
import { jsPDF } from 'jspdf';
import { FeatureList, HowItWorksSteps, RelatedToolGrid, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { DEFAULT_RELATED_TOOLS } from '@/components/shared/ImageToolShell';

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
  original: 'Same format as your image — no format change',
};

// Short sub-labels for the Output Format boxes
const FORMAT_SHORT: Record<OutputFormat, string> = {
  original: 'Keep source',
  png: 'Lossless',
  jpg: 'Smallest',
  webp: 'Modern',
  pdf: 'Document',
  bmp: 'Archive',
};

const FORMATS = ['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as const;

function mimeForFormat(format: OutputFormat, originalMime: string | null): string {
  switch (format) {
    case 'png': return 'image/png';
    case 'jpg': return 'image/jpeg';
    case 'webp': return 'image/webp';
    case 'bmp': return 'image/bmp';
    case 'pdf': return 'image/png'; // preview only
    case 'original': {
      // "Original" = keep the uploaded file's own format — no format change.
      if (originalMime === 'image/jpeg') return 'image/jpeg';
      if (originalMime === 'image/webp') return 'image/webp';
      if (originalMime === 'image/bmp') return 'image/bmp';
      if (originalMime === 'image/png') return 'image/png';
      return 'image/png'; // GIF & unknown → PNG fallback (canvas cannot encode GIF)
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
      return 'png'; // GIF & unknown → PNG fallback
    }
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
 * empty (so PNG exports preserve them).
 */
function rotateImage(img: HTMLImageElement, angle: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const rad = (angle * Math.PI) / 180;
  // Calculate new canvas dimensions to fit the rotated image.
  const sin = Math.abs(Math.sin(rad));
  const cos = Math.abs(Math.cos(rad));
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  // Ceil (with a tiny fp tolerance so exact 90/180/270° still land on the
  // exact integer size despite sin/cos rounding) — Math.round could round the
  // bounding box DOWN and silently clip up to half a pixel of the image edge
  // on non-90° angles. Ceil guarantees the whole rotated image fits.
  const boundW = w * cos + h * sin;
  const boundH = w * sin + h * cos;
  canvas.width = Math.max(1, Math.ceil(boundW - 1e-9));
  canvas.height = Math.max(1, Math.ceil(boundH - 1e-9));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(rad);
  ctx.drawImage(img, -w / 2, -h / 2);
  return canvas;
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
 * Run the full rotation → background pipeline and return the final canvas.
 * Shared by the preview renderer and the download handler so the user
 * sees exactly what they will download.
 */
function buildResultCanvas(
  img: HTMLImageElement,
  angle: number,
  needsBg: boolean,
): HTMLCanvasElement {
  let canvas = rotateImage(img, angle);
  if (needsBg) {
    canvas = fillBackground(canvas, '#ffffff');
  }
  return canvas;
}

// ─── Component ──────────────────────────────────────────────────────────────
export default function ImageRotatorClient() {
  const pathname = usePathname();
  // ── Image state ──
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('image');

  // ── Rotation + output state ──
  const [angle, setAngle] = useState<number>(0);
  // Default format = "Original": a JPG upload rotates to a JPG download —
  // no silent format change. Converting happens only when the user picks
  // another format on purpose.
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('original');
  // Quality is fixed at 92% — good default for JPG/WebP. Slider removed (this is a rotator, not a compressor).
  const quality = 92;
  // PDF-rotator-style spin animation: each tap spins its arrow icon a further
  // 90° in the direction it turns (repeated-tap stacking visible at a glance).
  const [spinCw, setSpinCw] = useState<number>(0);
  const [spinCcw, setSpinCcw] = useState<number>(0);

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
    setImageHandoff(file);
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
        setSpinCw(0);
        setSpinCcw(0);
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
  // Dashboard carry-over: adopt the image the user brought from another
  // image tool (arrived via the sidebar rail — imgDash flag set).
  useAdoptImageHandoff(loadFile);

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
    setSpinCcw((s) => s - 90);
  }, []);
  const rotate90Right = useCallback(() => {
    setAngle((a) => (a + 90) % 360);
    setSpinCw((s) => s + 90);
  }, []);
  const resetAngle = useCallback(() => {
    setAngle(0);
  }, []);

  // ── Slider change (single-value radix slider) ──
  const handleAngleSlider = useCallback((values: number[]) => {
    if (values.length > 0) setAngle(values[0]);
  }, []);
  // handleQualitySlider removed — quality is now a fixed 92% constant (no slider)

  // ── Re-render preview whenever inputs change ──
  useEffect(() => {
    if (!imageSrc || !imgRef.current) {
      return;
    }
    // Snapshot the image so TS can prove the value is non-null inside the rAF callback.
    const img = imgRef.current;
    setIsProcessing(true);
    // Yield so the spinner can paint before the synchronous canvas work.
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      try {
        // White background only when the chosen output has no alpha channel.
        // 'original' resolves through the uploaded file's MIME type.
        const effFormat: 'jpg' | 'bmp' | 'other' =
          outputFormat === 'jpg' ||
          (outputFormat === 'original' && originalFileRef.current?.type === 'image/jpeg') ||
          (outputFormat === 'original' && originalFileRef.current?.type === 'image/bmp')
            ? 'jpg'
            : outputFormat === 'bmp' ? 'bmp' : 'other';
        const canvas = buildResultCanvas(img, angle, effFormat !== 'other');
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
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to rotate the image.');
      } finally {
        setIsProcessing(false);
      }
    });
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [imageSrc, angle, outputFormat]);

  // ── Download the rotated image ──
  // Wrapped in try/catch so any canvas/jsPDF failure surfaces as a visible
  // message instead of an unhandled console error.
  const handleDownload = useCallback(() => {
    try {
      // ── Download actual original file when no transformation (no re-encoding) ──
      // This preserves EXIF, original quality, and file size — no canvas compression.
      // (Skipped when the working image was downscaled at load — the preview
      // shows the scaled image, so download must match.)
      if (angle === 0 && !scaledRef.current && originalFileRef.current) {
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

      // 'original' resolves through the uploaded file's MIME type — a JPG
      // upload rotates to a JPG download (no format change), at 100% quality.
      const originalMime = originalFileRef.current?.type ?? null;
      const mime = mimeForFormat(outputFormat, originalMime);
      const effFormat: 'jpg' | 'bmp' | 'other' =
        mime === 'image/jpeg' ? 'jpg' : mime === 'image/bmp' ? 'bmp' : 'other';
      const canvas = buildResultCanvas(imgRef.current, angle, effFormat !== 'other');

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

      const qualityArg = (mime === 'image/jpeg' || mime === 'image/webp')
        ? (outputFormat === 'original' ? 1 : quality / 100)
        : undefined;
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
      const isBmpFallback = mime === 'image/bmp' && dataUrl.startsWith('data:image/png');
      const ext = isBmpFallback ? 'png' : extForFormat(outputFormat, originalMime);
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
  }, [angle, outputFormat, quality, fileName]);

  // ── Reset everything ──
  const handleReset = useCallback(() => {
    // Back/reset = the user is DONE with the carried image: drop the handoff
    // AND the whole dashboard session (flag + history-entry marker) so no
    // other image tool re-adopts it afterwards and the next visit shows the
    // normal full landing (ImageToolShell parity).
    clearImageHandoff();
    exitDashboardMode();
    setImageSrc(null);
    setFileName('image');
    setAngle(0);
    setSpinCw(0);
    setSpinCcw(0);
    setOutputFormat('original');
    setError(null);
    setNotice(null);
    setOriginalDimensions(null);
    setOriginalFileSize(0);
    imgRef.current = null;
    scaledRef.current = false;
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  // ── Derived display state ──
  const hasImage = !!imageSrc && !!imgRef.current;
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
      if (!hasImage) setDashMode(getImageDashboard());
    };
    if (!hasImage) setDashMode(arrived);
    window.addEventListener(IMAGE_DASH_EVENT, sync);
    return () => window.removeEventListener(IMAGE_DASH_EVENT, sync);
  }, [hasImage]);
  // A workspace with a loaded image IS the dashboard: publish that state so
  // EVERY tool-switch affordance keeps the dashboard + carried image alive
  // (ImageToolShell parity).
  useEffect(() => {
    if (hasImage) {
      setImageDashboard(true);
      markDashboardEntry();
    }
  }, [hasImage]);
  // ── Carry-over frame (dashboard rail hop — ImageCarryOverWorkspace) ──
  // While this tool re-adopts the carried image after a sidebar switch, the
  // frame keeps the workspace visually OPEN (rail + carried image + settings
  // skeleton) instead of flashing the upload box — the page reads as "only
  // the settings section changed" (ImageToolShell parity). Rail hops only:
  // peekRailArrival() is an in-memory stamp the nav rail sets at click time;
  // reloads / direct visits get a fresh module, so they never take this path.
  const [carryOver, setCarryOver] = useState<HandoffPreview | null>(null);
  useDashSync(() => {
    if (!hasImage && peekRailArrival()) {
      const p = getImageHandoffSync();
      if (p) setCarryOver(p);
    }
    // (deps intentionally empty: one-shot mount-time read)
  }, []);
  // Failsafes — never a stuck skeleton: adoption completes (hasImage flips
  // and the real workspace branch takes over), the blob fails to render
  // (img onError), or adoption stalls (timeout → normal dashboard upload box).
  useEffect(() => {
    if (!carryOver) return;
    const t = window.setTimeout(() => setCarryOver(null), 3000);
    return () => window.clearTimeout(t);
  }, [carryOver]);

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
            Matches the ImageToolShell reference: flat dashed box, soft icon
            tile with signal-orange line glyph, bold label, mono format line,
            mono tip below.
            ═══════════════════════════════════════════════════════════════════ */}
        {!hasImage && carryOver && dashMode ? (
          /* ═══════════════════════════════════════════════════════════
              CARRY-OVER (dashboard rail hop): the workspace frame renders
              instantly with the carried image — nothing closes while
              switching tools; only the settings section swaps once this
              tool's validated adoption lands (hasImage flips → real
              workspace below). Rail hops only; every other path untouched.
              ═══════════════════════════════════════════════════════════ */
          <ImageCarryOverWorkspace
            activeHref="/image-rotator/"
            title="Image Rotator"
            handoff={carryOver}
            onImageError={() => setCarryOver(null)}
            onBack={handleReset}
          />
        ) : !hasImage && dashMode ? (
          /* ═══════════════════════════════════════════════════════════
              DASHBOARD MODE ('imgDash' — arrived via the nav rail): rail stays
              open + a SMALL "add image" upload box (PDF add-more-box parity).
              Same handlers/engine as the big dropzone — zero behavior change.
              ═══════════════════════════════════════════════════════════ */
          <div className="flex w-full flex-1 min-h-0" style={{ height: 'calc(100dvh - 57px)' }}>
            <ImageToolNavRail activeHref="/image-rotator/" />
            <section className="min-w-0 flex-1 overflow-y-auto bg-background" id="rotator-tool">
              <div className="px-4 py-6 sm:px-6 sm:py-8">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <RotateCw className="h-5 w-5" />
                  </div>
                  <h1 className="text-xl font-bold tracking-[-0.025em] text-foreground sm:text-2xl">Image Rotator</h1>
                </div>
                <div className="mx-auto w-full max-w-xl">
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                    className={`group relative cursor-pointer overflow-hidden rounded-xl border-2 px-6 py-10 text-center transition-colors duration-200 ${isDragging ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-dashed border-border bg-white dark:bg-card shadow-sm hover:border-primary/60'}`}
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
                    <div className={`inline-flex items-center justify-center rounded-xl border p-3.5 transition-transform duration-200 ${isDragging ? 'scale-110 border-primary bg-primary/10' : 'border-border bg-background group-hover:scale-105'}`}>
                      <ImageIcon className="h-7 w-7 text-signal" />
                    </div>
                    <h3 className="mt-3 mb-2 text-base font-bold leading-snug tracking-[-0.01em] text-foreground sm:text-lg">
                      {isDragging ? 'Drop your image here' : 'Click to upload, or drag & drop'}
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
        ) : !hasImage && (
          <section id="rotator-tool" className="bg-background scroll-mt-14">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10">
              <div className="mb-4 flex items-center gap-3.5 sm:mb-6">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground sm:h-11 sm:w-11">
                  <RotateCw className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-left text-2xl font-bold tracking-[-0.025em] text-foreground leading-[1.15] sm:text-3xl">
                    Image Rotator
                  </h1>
                  <p className="mt-1 text-[13px] text-muted-foreground leading-relaxed">
                    Drop your image, rotate it, download. 100% in your browser.
                  </p>
                </div>
              </div>

              <div className="w-full">
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={`group relative cursor-pointer overflow-hidden rounded-xl border-2 px-6 py-14 text-center transition-colors duration-200 sm:px-10 sm:py-16 ${isDragging ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-dashed border-border bg-white dark:bg-card shadow-sm hover:border-primary/60'}`}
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

                  {/* Icon tile — soft surface, signal-orange line glyph */}
                  <div className={`inline-flex items-center justify-center rounded-xl border p-4 transition-transform duration-200 ${isDragging ? 'scale-110 border-primary bg-primary/10' : 'border-border bg-background group-hover:scale-105'}`}>
                    <ImageIcon className="h-9 w-9 text-signal" />
                  </div>

                  <h3 className="mt-4 mb-2.5 text-xl font-bold leading-snug tracking-[-0.01em] text-foreground sm:text-2xl">
                    {isDragging ? 'Drop your image here' : 'Click to upload, or drag & drop'}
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
          <div className="flex w-full flex-1 min-h-0">
          <ImageToolNavRail activeHref="/image-rotator/" />
          <section ref={drawerRootRef} className={'img-settings-root relative flex-1 min-w-0 min-h-0 flex flex-col md:flex-row bg-background' + (settingsOpen ? ' drawer-open' : '')} id="rotator-tool">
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

                    {/* ADD / REPLACE IMAGE — PDF-family add-more box in the main
                        preview area (shared ImageToolAddBox): swap in a new
                        image without closing the workspace. Same drop handlers
                        + contract as the pre-upload dropzone; this is the only
                        mounted input while an image is loaded, so the shared
                        fileInputRef is safe. */}
                    <ImageToolAddBox
                      fileInputRef={fileInputRef}
                      onChange={handleFileChange}
                      onDrop={handleDrop}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                    />

                    {/* Info bar removed — clean preview area */}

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

                  {/* ── RIGHT PANE: settings sidebar on white bg — same-to-same
                      width + header pattern as the PDF tools' settings sidebar ── */}
                  <div className="img-settings-pane md:w-[clamp(340px,34vw,420px)] min-h-0 flex flex-col bg-background border-t-0 md:border-t-0 md:border-l border-border/40 rounded-none md:rounded-none shadow-2xl md:shadow-none relative z-10 md:z-auto">
                    {/* Sticky header — big title + Back (PDF sidebar pattern) */}
                    <div className="shrink-0 border-b border-border/40 px-5 py-4 flex items-center justify-between bg-background/95 backdrop-blur-sm">
                      <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.03em] leading-tight text-foreground">Image Rotator</h2>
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
                      {/* ── Rotate image — PDF-Rotator-style arrows. Each tap turns
                          the image 90°, tap again to keep turning, opposite arrow
                          runs the stack backwards. The arrow icon spins 90° per
                          tap in its turn direction (visible stacking). ── */}
                      <div className="border-b border-border/70 pb-4">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-bold uppercase tracking-wide text-foreground">Rotate image</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Each tap turns the image 90° — tap again to keep turning</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={rotate90Left}
                              className="inline-flex h-11 w-11 items-center justify-center border border-border bg-card text-foreground shadow-sm transition-all hover:border-primary/60 hover:bg-primary/10 hover:text-primary active:scale-90"
                              aria-label="Rotate 90 degrees anticlockwise. Tap again for another 90 degrees."
                              title="Rotate 90° anticlockwise — tap again to keep turning"
                            >
                              <RotateCcw className="h-5 w-5" style={{ transform: `rotate(${spinCcw}deg)`, transition: 'transform 0.3s ease' }} />
                            </button>
                            <button
                              type="button"
                              onClick={rotate90Right}
                              className="inline-flex h-11 w-11 items-center justify-center border border-border bg-card text-foreground shadow-sm transition-all hover:border-primary/60 hover:bg-primary/10 hover:text-primary active:scale-90"
                              aria-label="Rotate 90 degrees clockwise. Tap again for another 90 degrees."
                              title="Rotate 90° clockwise — tap again to keep turning"
                            >
                              <RotateCw className="h-5 w-5" style={{ transform: `rotate(${spinCw}deg)`, transition: 'transform 0.3s ease' }} />
                            </button>
                          </div>
                        </div>
                        {/* Live status line — same pattern as the PDF Rotator */}
                        <p className="mt-2 text-xs tabular-nums" role="status" aria-live="polite">
                          {angle !== 0 ? (
                            <span className="font-bold text-primary">Image now at {angle}°</span>
                          ) : (
                            <span className="text-muted-foreground">No rotation yet — tap an arrow above</span>
                          )}
                        </p>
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

                      {/* ── Format selector — 6 boxes, horizontal scroll row ── */}
                      <div className="border-t border-border/40 pt-4 space-y-2">
                        <Label
                          className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block"
                        >
                          Output format
                        </Label>
                        <div
                          className="flex gap-2 overflow-x-auto overscroll-x-contain pb-1.5 -mx-1 px-1 snap-x"
                          style={{ scrollbarWidth: 'thin' }}
                          role="listbox"
                          aria-label="Output format"
                        >
                          {FORMATS.map((fmt) => {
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
                                  {FORMAT_SHORT[fmt]}
                                </div>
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
                          disabled={angle === 0}
                          className="text-[10px] h-7 px-2"
                          aria-label="Reset rotation to 0 degrees"
                        >
                          <RefreshCw className="h-3 w-3 mr-1.5" aria-hidden="true" /> Reset rotation
                        </Button>
                      </div>
                    </div>

                    {/* Sticky bottom — download button (PDF sidebar pattern) */}
                    <div className="shrink-0 border-t border-border/40 p-3 sm:p-4 bg-background/95 backdrop-blur-sm">
                      <Button
                        type="button"
                        onClick={handleDownload}
                        className="w-full gap-2 h-12 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-base shadow-lg"
                        aria-label="Download the rotated image"
                      >
                        <Download className="h-5 w-5" aria-hidden="true" /> Download
                      </Button>
                      <p className="mt-2 text-[10px] text-muted-foreground leading-relaxed text-center">
                        File:{' '}
                        <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">
                          {fileName || 'image'}-rotated-{angle}deg.
                          {extForFormat(outputFormat, originalFileRef.current?.type ?? null)}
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
          </div>
        )}

        {!hasImage && (<>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES — unified "Why Choose Us" rows (ToolLanding kit)
            ═══════════════════════════════════════════════════════════════════ */}
        <FeatureList
          title="The Best Free Image Rotator Online"
          sub="A fast, free, private image rotation tool — no signup, no watermark, no server uploads. Just open the page and rotate."
          features={FEATURE_CARDS.map((f) => ({ icon: f.icon, title: f.title, desc: f.desc }))}
          band="light"
        />

        {/* SECTION 4.5: USER GUIDE — unified numbered steps (ToolLanding kit) */}
        <HowItWorksSteps
          title="How to Rotate an Image in 3 Steps"
          sub="Upload, rotate, download. No software to install — works on any device, any browser."
          steps={[
            { title: 'Upload Your Image', desc: 'Drop, click, or paste a photo to start. Everything runs locally in your browser — no upload, no waiting in any queue.' },
            { title: 'Rotate to the Right Angle', desc: 'Tap 90-degree turns for quick quarter spins or use the fine slider for 1-degree corrections. Straighten horizons or rotate fully.' },
            { title: 'Download the Straightened Image', desc: 'Save the rotated photo at full resolution in PNG, JPG, or WebP. Free, instant, no watermark.' },
          ]}
          band="muted"
        />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: USE CASES — unified rows (ToolLanding kit)
            ═══════════════════════════════════════════════════════════════════ */}
        <UseCaseList
          title="Image Rotation for Every Workflow"
          sub="From fixing a sideways photo to rotating a logo for a print layout — a free, private rotator for every image task."
          useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))}
          band="light"
        />

        {/* SECTION 6: A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to image rotation">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Image Rotation: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about rotating images online — formats, angles, quality, privacy, and use cases.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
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

        {/* SECTION 6.5: MORE TOOLS — unified family grid (ToolLanding kit) */}
        <RelatedToolGrid
          title="More Free Image Tools"
          tools={DEFAULT_RELATED_TOOLS.map((t) => ({ href: t.href, label: t.name, icon: t.icon, subtitle: t.desc }))}
          currentHref={pathname}
          family="Image Tools"
        />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ — unified "Frequently Asked Questions" (ToolLanding kit)
            ═══════════════════════════════════════════════════════════════════ */}
        <ToolFaq
          title="Frequently Asked Questions"
          sub="Everything you need to know about the image rotator."
          faqs={FAQ_ITEMS}
          band="light"
        />

        {/* SECTION 8: FINAL CTA + RELATED TOOLS — LAST SECTION (before footer)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <Sparkles className="h-6 w-6 text-white/80 mx-auto mb-2" aria-hidden="true" />
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Rotate an Image?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Any angle from 0 to 360°. PNG, JPG, WebP export. 100% browser-based.
            </p>
            <a
              href="#rotator-tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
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
