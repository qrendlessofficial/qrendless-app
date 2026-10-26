'use client';

/**
 * ImageFlipperClient — Free Image Flipper tool UI + marketing sections.
 *
 * Architecture (mirrors image-resizer):
 *   - ContentPageShell — full-bleed header + scrollable main
 *   - PremiumFooter (dynamic import) — site-wide footer
 *   - 7 marketing sections: TOOL → FEATURES → USE CASES → A-TO-Z GUIDE → FAQ → CTA
 *     (Hero + Stats Bar sections removed — premium upload box is the first thing
 *      users see, matching ImageResizerClient.tsx.)
 *
 * Tool engine: HTML5 Canvas API. 100% browser-based. No server uploads.
 *   - Drag-drop, click-to-upload, or paste (Ctrl/Cmd+V) an image
 *   - Flip Horizontal, Flip Vertical, or Flip Both (toggle buttons)
 *   - Live preview updates instantly when flip state changes
 *   - Download as PNG, JPG, WebP, PDF, BMP, or Original (JPG composited on white for alpha support)
 */

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { type OutputFormat, FORMAT_LABELS, ALL_FORMATS, downloadCanvasAsFormat, formatNeedsBg } from '@/lib/image-formats';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  FlipHorizontal,
  FlipVertical,
  ArrowRight,
  Download,
  Shield,
  Zap,
  Globe,
  Trash2,
  ArrowLeft,
  FileImage,
  Check,
  AlertTriangle,
  Camera,
  Smartphone,
  Share2,
  Users,
  Palette,
  BookOpen,
  Sparkles,
  RotateCw,
  ChevronDown,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed — hero + stats bar sections removed per user request
// (matches ImageResizerClient.tsx premium upload layout).

const FEATURE_CARDS = [
  {
    icon: Zap,
    title: 'Instant Live Preview',
    desc: 'Click a flip button and see the result immediately. The Canvas API renders the mirrored image in your browser — no waiting, no page reload. Toggle flips on and off until it looks right.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Shield,
    title: '100% Private',
    desc: 'Your image never leaves your device. The flip happens locally via the Canvas API. No server uploads, no tracking, no logs. Safe for sensitive or private photos.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: FlipHorizontal,
    title: 'Three Flip Modes',
    desc: 'Flip horizontal (mirror left-right), flip vertical (mirror top-bottom), or flip both at once (equivalent to a 180° rotation). Toggle any combination.',
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: Download,
    title: 'Download in 6 Formats',
    desc: 'Export as PNG (lossless, supports transparency), JPG (smallest file, white background), or WebP (modern, small, alpha-supported). Pick the right one for your use case.',
    color: 'from-teal-600 to-teal-500',
  },
];

const USE_CASES = [
  { icon: Camera, name: 'Selfie Mirroring', desc: 'Phone cameras save selfies un-mirrored. Flip them horizontally so they look like what you see in the mirror — natural for sharing.' },
  { icon: Share2, name: 'Social Media', desc: 'Mirror a photo for a more dramatic composition, fix a backwards logo, or create a perfect left-right symmetric pair for Instagram.' },
  { icon: Palette, name: 'Design & Art', desc: 'Create symmetric patterns, mirror a graphic for a duotone effect, or flip an asset to face the other direction in your layout.' },
  { icon: Smartphone, name: 'E-commerce Photos', desc: 'Flip product photos so they all face the same direction in a grid. Align shadows and reflections consistently across a catalog.' },
  { icon: Users, name: 'Profile Pictures', desc: 'Mirror a profile photo so your face looks toward the content. Subtle but powerful — eye direction changes how a page reads.' },
  { icon: BookOpen, name: 'School & Research', desc: 'Flip a diagram for a left-to-right reading order, mirror a microscope image to compare two halves, or reverse a scan for analysis.' },
  { icon: Sparkles, name: 'Meme & Sticker Making', desc: 'Flip a meme template so the characters face each other. Mirror a sticker for a WhatsApp or Telegram pack. Fast and free.' },
  { icon: Globe, name: 'Print & Document Prep', desc: 'Flip an image for iron-on transfers, fabric prints, or back-side printing where the final output must read in reverse.' },
];

const FAQ_ITEMS = [
  {
    q: 'Is the image flipper free?',
    a: 'Yes. The image flipper is 100% free. No signup, no API key, no credit card. Flip unlimited images — photos, PNGs, JPGs, WebPs — for personal or commercial use. Free forever.',
  },
  {
    q: 'How does the image flipper work?',
    a: 'The image flipper uses the HTML5 Canvas API. When you click Flip Horizontal or Flip Vertical, your browser creates a canvas the same size as your image, translates the drawing context to a flipped origin, scales it by -1 on the chosen axis, then draws the image. The result is a brand-new image data URL that you can preview and download. No data leaves your device.',
  },
  {
    q: 'Is my image uploaded to a server?',
    a: 'No. Your image never leaves your browser. The flip happens 100% locally using the Canvas API. We do not upload, store, log, or transmit your image anywhere. You can use this tool on sensitive or private photos safely — even offline after the page loads.',
  },
  {
    q: 'What is the difference between flip horizontal and flip vertical?',
    a: 'Flip horizontal mirrors the image left-to-right (every pixel swaps with the one across the vertical center line — text appears backwards). Flip vertical mirrors the image top-to-bottom (every pixel swaps with the one across the horizontal center line — the image appears upside-down). Flip Both applies both at once — equivalent to a 180-degree rotation.',
  },
  {
    q: 'What image formats can I flip?',
    a: 'You can upload PNG, JPG, JPEG, WebP, GIF (first frame), BMP, and other browser-supported image formats. You can download the flipped result as PNG (best for transparency), JPG (smallest file, no alpha), or WebP (modern, small), PDF, BMP, or Original format.',
  },
  {
    q: 'Can I flip multiple images at once?',
    a: 'This tool flips one image at a time so the live preview stays fast and simple. For batch flipping, you can open multiple browser tabs, or use our Bulk Image Resizer tool which supports folders of images. Each image is processed locally — never uploaded.',
  },
  {
    q: 'Does flipping reduce image quality?',
    a: 'No. Flipping via the Canvas API is a lossless geometric transform — every pixel is moved to a new position but no pixel data is changed, recompressed, or resampled. The download is a fresh encode of the same pixels. Choose PNG for a guaranteed lossless result; JPG and WebP apply their normal compression on save.',
  },
  {
    q: 'Does the image flipper work offline?',
    a: 'Yes, if you install QREndless as a PWA. After the first load, the page is cached by your service worker and the Canvas API runs locally — so you can flip images even with no internet connection. Without the PWA install, you need a connection to load the page first.',
  },
];

// ─── Types ──────────────────────────────────────────────────────────────────
type DownloadFormat = OutputFormat;
type FlipStatus = 'idle' | 'loading' | 'ready' | 'error';

/** Long-edge cap for the working image — bigger inputs are downscaled once at
 * load time (uncapped full-res canvases can freeze weak devices; 4096 is the
 * standard shell-tool cap). The user is told via a brief notice badge. */
const MAX_INPUT_EDGE = 4096;

interface ImageState {
  /** The HTMLImageElement used as the source for canvas drawing */
  img: HTMLImageElement;
  /** The original data URL of the uploaded image (for download fallbacks) */
  dataUrl: string;
  /** Original file name (without extension) — used to name the download */
  baseName: string;
  /** Original file type (e.g. 'image/png') */
  mimeType: string;
  /** Natural pixel dimensions of the (possibly downscaled) source image */
  naturalWidth: number;
  naturalHeight: number;
  /** Human-readable size label (e.g. '240 KB') of the source file */
  sizeLabel: string;
  /** Set when the source was larger than MAX_INPUT_EDGE and was downscaled
   *  to fit — the "no flip → download original bytes" shortcut must then be
   *  skipped so the download matches what the preview shows. */
  scaledTo: number | null;
}

// ─── Canvas API: flip an image horizontally, vertically, or both ────────────
//
// Implementation note: we translate the drawing context to a flipped origin,
// then scale by -1 on the chosen axis. This is the standard pattern from the
// MDN Canvas tutorial — drawImage then renders the image into the mirrored
// coordinate space, producing a brand-new bitmap.
//
// For JPG export (no alpha channel), we first fill the canvas with white so
// transparent pixels composite correctly instead of becoming black.

// Flip image to a canvas (reusable for all formats including PDF/BMP)
function flipToCanvas(
  img: HTMLImageElement,
  flipH: boolean,
  flipV: boolean,
  needsBg: boolean = false,
  bg: string = '#ffffff',
): HTMLCanvasElement | null {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w === 0 || h === 0) return null;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // For JPG/BMP: fill white background so transparent pixels become white (not black)
  if (needsBg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }

  // Translate to flip origin, then scale
  ctx.translate(flipH ? w : 0, flipV ? h : 0);
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
  ctx.drawImage(img, 0, 0);
  return canvas;
}

function flipAndExport(
  img: HTMLImageElement,
  flipH: boolean,
  flipV: boolean,
  format: DownloadFormat,
  bg: string = '#ffffff',
): string {
  const needsBg = formatNeedsBg(format);
  const canvas = flipToCanvas(img, flipH, flipV, needsBg, bg);
  if (!canvas) return '';

  const mime = format === 'png' ? 'image/png'
    : format === 'jpg' ? 'image/jpeg'
    : format === 'webp' ? 'image/webp'
    : format === 'bmp' ? 'image/bmp'
    : 'image/png'; // fallback for preview
  const quality = (format === 'png' || format === 'bmp') ? undefined : 0.92;
  try {
    return canvas.toDataURL(mime, quality);
  } catch {
    // Some browsers cannot encode WebP/BMP — fall back to PNG silently.
    try {
      return canvas.toDataURL('image/png');
    } catch {
      return '';
    }
  }
}

/** Format a byte count as a human-readable string. */
function formatBytes(bytes: number): string {
  if (!bytes || bytes < 1) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Read an uploaded File into an HTMLImageElement + data URL. */
function readImageFile(file: File): Promise<ImageState> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please pick an image file (PNG, JPG, WebP, GIF, or BMP).'));
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      reject(new Error(`File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum is 50 MB.`));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) {
        reject(new Error('Could not read the image file.'));
        return;
      }
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
      const img = new Image();
      img.onload = () => {
        const w0 = img.naturalWidth || img.width;
        const h0 = img.naturalHeight || img.height;
        const longest = Math.max(w0, h0);
        if (longest > MAX_INPUT_EDGE) {
          // Downscale once to fit 4096px on the long edge — uncapped full-res
          // canvases can freeze weak devices. The user is told via a notice badge.
          const scale = MAX_INPUT_EDGE / longest;
          const nw = Math.max(1, Math.round(w0 * scale));
          const nh = Math.max(1, Math.round(h0 * scale));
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
              resolve({
                img: scaled,
                dataUrl: scaled.src,
                baseName,
                mimeType: file.type || 'image/png',
                naturalWidth: nw,
                naturalHeight: nh,
                sizeLabel: formatBytes(file.size),
                scaledTo: MAX_INPUT_EDGE,
              });
            };
            scaled.onerror = () => reject(new Error('The image is too large for this device to prepare. Try a smaller file.'));
            scaled.src = c.toDataURL('image/png');
            return;
          }
        }
        resolve({
          img,
          dataUrl,
          baseName,
          mimeType: file.type || 'image/png',
          naturalWidth: w0,
          naturalHeight: h0,
          sizeLabel: formatBytes(file.size),
          scaledTo: null,
        });
      };
      img.onerror = () => reject(new Error('The image file could not be decoded.'));
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error('Could not read the image file.'));
    reader.readAsDataURL(file);
  });
}

/** Read an image from a ClipboardEvent (paste). Errors propagate to the caller. */
async function readPastedImage(e: ClipboardEvent): Promise<ImageState | null> {
  const items = e.clipboardData?.items;
  if (!items) return null;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) {
        return await readImageFile(file);
      }
    }
  }
  return null;
}

// ─── Component ──────────────────────────────────────────────────────────────
export default function ImageFlipperClient() {
  // ── Image state ──
  const [imageState, setImageState] = useState<ImageState | null>(null);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [downloadFormat, setDownloadFormat] = useState<DownloadFormat>('original');

  // ── UI / status state ──
  const [status, setStatus] = useState<FlipStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedHint, setCopiedHint] = useState(false);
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

  const fileInputRef = useRef<HTMLInputElement>(null);
  const originalFileRef = useRef<File | null>(null);

  // ── Apply a flip toggle and clear the matching flip if both are off ──
  const handleToggleFlipH = useCallback(() => {
    setFlipH((prev) => !prev);
  }, []);
  const handleToggleFlipV = useCallback(() => {
    setFlipV((prev) => !prev);
  }, []);
  const handleFlipBoth = useCallback(() => {
    // Toggle BOTH at once — if either is off, turn both on; otherwise turn both off
    setFlipH((prevH) => {
      const nextBoth = !(prevH && flipV);
      setFlipV(nextBoth);
      return nextBoth;
    });
  }, [flipV]);

  // ── Set an image from a File object ──
  const setImageFromFile = useCallback(async (file: File) => {
    setStatus('loading');
    setErrorMessage(null);
    originalFileRef.current = file;
    try {
      const state = await readImageFile(file);
      setImageState(state);
      setStatus('ready');
      if (state.scaledTo) {
        showNotice(`Large image scaled to ${MAX_INPUT_EDGE}px for smooth performance`);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Could not load the image.';
      setErrorMessage(msg);
      setStatus('error');
      setImageState(null);
    }
  }, [showNotice]);

  // ── Hidden <input type="file"> change handler ──
  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        void setImageFromFile(file);
      }
      // Reset so the same file can be picked again after a clear
      e.target.value = '';
    },
    [setImageFromFile],
  );

  // ── Drag and drop handlers ──
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file) {
        void setImageFromFile(file);
      }
    },
    [setImageFromFile],
  );

  // ── Paste handler (attached to window) ──
  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      // If the user is typing in an input, let the default paste happen.
      const target = e.target as Element | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      try {
        const pastedImage = await readPastedImage(e);
        if (pastedImage) {
          e.preventDefault();
          setStatus('loading');
          setErrorMessage(null);
          setImageState(pastedImage);
          setStatus('ready');
          if (pastedImage.scaledTo) {
            showNotice(`Large image scaled to ${MAX_INPUT_EDGE}px for smooth performance`);
          }
        }
      } catch {
        // A paste that looked like an image but failed to read/decode — tell
        // the user instead of failing silently.
        setErrorMessage('Could not read the pasted image. Try uploading the file instead.');
        setStatus('error');
        toast.error('Could not read the pasted image. Try uploading the file instead.');
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [showNotice]);

  // ── Live preview data URL — derived from imageState + flip state ──
  // Using useMemo instead of useEffect+setState to avoid cascading renders.
  // flipAndExport is a synchronous Canvas API call that runs locally.
  const previewUrl = useMemo(() => {
    if (!imageState) return '';
    // When both flips are off, just show the original — no canvas work needed
    if (!flipH && !flipV) return imageState.dataUrl;
    // Otherwise, render the flipped version to a PNG data URL for preview
    return flipAndExport(imageState.img, flipH, flipV, 'png');
  }, [imageState, flipH, flipV]);

  // ── Download the flipped image in the chosen format ──
  const handleDownload = useCallback(
    (format: DownloadFormat) => {
      if (!imageState) return;
      // ── Download actual original file (no re-encoding) ──
      // Skipped when the source was downscaled at load — the preview shows the
      // scaled working image, so the download must match it.
      if (format === 'original' || (!flipH && !flipV && !imageState.scaledTo && originalFileRef.current)) {
        if (originalFileRef.current) {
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
      }
      // ── For PDF/BMP/Original: use shared download utility ──
      if (format === 'pdf' || format === 'bmp') {
        const canvas = flipToCanvas(imageState.img, flipH, flipV, formatNeedsBg(format));
        if (!canvas) {
          setErrorMessage('Your browser could not export the image. Try a different format.');
          setStatus('error');
          return;
        }
        downloadCanvasAsFormat(canvas, format, imageState.baseName, originalFileRef.current, imageState.mimeType);
        return;
      }
      // ── For PNG/JPG/WebP: use data URL download ──
      const url = flipAndExport(imageState.img, flipH, flipV, format);
      if (!url) {
        setErrorMessage('Your browser could not export the image. Try a different format.');
        setStatus('error');
        return;
      }
      const ext = format === 'jpg' ? 'jpg' : format === 'webp' ? 'webp' : format === 'bmp' ? 'bmp' : format === 'pdf' ? 'pdf' : 'png';
      const flipTag = [flipH ? 'h' : '', flipV ? 'v' : ''].filter(Boolean).join('') || 'orig';
      const filename = `${imageState.baseName}-flipped-${flipTag}.${ext}`;
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    },
    [imageState, flipH, flipV],
  );

  // ── Copy the flipped image to the clipboard (PNG only — clipboard supports PNG) ──
  const handleCopyToClipboard = useCallback(async () => {
    if (!imageState) return;
    const url = flipAndExport(imageState.img, flipH, flipV, 'image/png');
    if (!url) return;
    try {
      const resp = await fetch(url);
      const blob = await resp.blob();
      // Clipboard API supports PNG writes on modern Chromium / Firefox / Safari
      type ClipboardItemLike = { new (items: Record<string, Blob>): { write: () => Promise<void> } };
      const ClipboardItemCtor = (window as unknown as { ClipboardItem?: ClipboardItemLike }).ClipboardItem;
      if (ClipboardItemCtor && navigator.clipboard?.write) {
        const item = new ClipboardItemCtor({ [blob.type]: blob });
        await navigator.clipboard.write([item]);
        setCopiedHint(true);
        setTimeout(() => setCopiedHint(false), 1500);
      } else {
        setErrorMessage('Your browser does not support copying images to the clipboard. Use Download instead.');
        setStatus('error');
      }
    } catch {
      setErrorMessage('Could not copy the image to the clipboard. Use Download instead.');
      setStatus('error');
    }
  }, [imageState, flipH, flipV]);

  // ── Mobile-only settings drawer — same-to-same pattern as ImageToolShell
  // (Settings pill → right drawer slides in; ✕ button or backdrop tap closes).
  // Desktop (md+) is untouched: all drawer CSS is scoped to max-width: 767px.
  // Declared BEFORE handleReset so the compiler lint sees no use-before-decl.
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
  // Auto-close on reset is handled inside handleReset below — the drawer DOM
  // unmounts together with the workspace when hasImage flips false, so only
  // the stale `settingsOpen` flag needs clearing for the next workspace.

  // ── Reset everything ──
  const handleReset = useCallback(() => {
    setImageState(null);
    setFlipH(false);
    setFlipV(false);
    setStatus('idle');
    setErrorMessage(null);
    setIsDragging(false);
    setCopiedHint(false);
    setNotice(null);
    // Close the mobile settings drawer so the next upload starts fresh
    // (the drawer DOM unmounts with the workspace, but the flag persists).
    setSettingsOpen(false);
  }, []);

  // ── Derived state for rendering ──
  const hasImage = !!imageState;

  const downloadExtLabel = (fmt: DownloadFormat) => FORMAT_LABELS[fmt];

  return (
    <ContentPageShell>
      <div className={hasImage ? 'flex h-full flex-col overflow-hidden' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: FLIP TOOL (premium upload box)
            Hero + Stats Bar sections removed — this is now the first section
            users see, matching ImageResizerClient.tsx.
            ═══════════════════════════════════════════════════════════════════ */}
        {!hasImage && (
        <section className="bg-background scroll-mt-14" id="flip-tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10">
            <div className="text-center max-w-2xl mx-auto mb-4 sm:mb-6">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.2] mb-1 sm:mb-1.5">
                Flip Your Image Now
              </h1>
              <p className="text-[13px] sm:text-sm text-muted-foreground leading-relaxed">
                Drop your image, flip it, download. 100% in your browser.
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
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileInputChange} className="hidden" />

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

                {status === 'error' && errorMessage && (
                  <div className="mt-4 inline-block text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-1.5" role="alert">
                    {errorMessage}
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
            src="/images/image-tools/image-flipper.webp"
            alt="Free online image flipper illustration showing two mirrored photos with horizontal flip arrows between them"
            ariaLabel="image-flipper illustration"
            eager={false}
          />
        )}
        {hasImage && (
        <section ref={drawerRootRef} className={'img-settings-root flex-1 min-h-0 flex flex-col md:flex-row bg-background' + (settingsOpen ? ' drawer-open' : '')} id="flip-tool">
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
                <FlipHorizontal className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <span className="text-xs font-bold text-foreground truncate">Image Flipper</span>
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
                      {notice && (
                        <div
                          className="absolute top-3 left-3 z-20 inline-flex max-w-[85%] items-center gap-1 rounded-full bg-amber-400/25 border border-amber-200/40 px-2.5 py-1 text-[10px] text-amber-50"
                          role="status"
                        >
                          <AlertTriangle className="h-2.5 w-2.5 shrink-0" aria-hidden="true" /> {notice}
                        </div>
                      )}
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt="Flipped preview"
                          className="block max-w-full max-h-[60vh] md:max-h-[72vh] object-contain"
                          role="img"
                        />
                      ) : (
                        <div className="text-center p-3" role="alert">
                          <AlertTriangle className="h-6 w-6 text-amber-300 mx-auto mb-1" aria-hidden="true" />
                          <p className="text-[11px] text-amber-100 leading-relaxed">
                            Could not render the preview. Try a different image or format.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Info bar — original → flipped status */}
                    <div className="shrink-0 relative z-10 px-3 sm:px-5 lg:px-7 pb-3 sm:pb-5">
                      <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] sm:text-xs">
                        {imageState && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-white/85">
                            <span className="opacity-70">Original:</span>
                            <span className="font-bold tabular-nums">
                              {imageState.naturalWidth}×{imageState.naturalHeight}
                            </span>
                            <span className="opacity-60">·</span>
                            <span className="tabular-nums">{imageState.sizeLabel}</span>
                          </span>
                        )}
                        {(flipH || flipV) && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/20 px-2.5 py-1 text-white">
                            <span className="opacity-80">Flipped:</span>
                            <span className="font-bold">
                              {[flipH ? 'Horizontal' : '', flipV ? 'Vertical' : ''].filter(Boolean).join(' + ')}
                            </span>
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
                        onClick={() => handleDownload(downloadFormat)}
                        className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-white text-slate-900 text-sm font-bold shadow-lg active:scale-[0.98] transition-transform"
                        aria-label="Download the flipped image"
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        Download {downloadExtLabel(downloadFormat)}
                      </button>
                    </div>
                  </div>

                  {/* ── RIGHT PANE: settings sidebar on white bg ── */}
                  <div className="img-settings-pane md:w-[40%] xl:w-[40%] min-h-0 flex flex-col bg-background border-t-0 md:border-t-0 md:border-l border-border/40 rounded-none md:rounded-none shadow-2xl md:shadow-none relative z-10 md:z-auto">
                    {/* Sticky header — title + Back */}
                    <div className="shrink-0 border-b border-border/40 px-4 sm:px-5 py-3 flex items-center justify-between bg-background/95 backdrop-blur-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <FlipHorizontal className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                        <span className="text-sm font-bold text-foreground truncate">Image Flipper</span>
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
                        <span className="font-semibold text-foreground truncate" title={imageState?.baseName || 'image'}>
                          {imageState?.baseName || 'image'}
                        </span>
                        <span className="opacity-60 shrink-0">·</span>
                        {imageState && (
                          <span className="tabular-nums shrink-0">
                            {imageState.naturalWidth}×{imageState.naturalHeight}
                          </span>
                        )}
                        <span className="opacity-60 shrink-0">·</span>
                        <span className="tabular-nums shrink-0">{imageState?.sizeLabel || ''}</span>
                      </div>
                    </div>

                    {/* Scrollable settings area */}
                    <div className="img-settings-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5 space-y-3 sm:space-y-5">
                      {/* ── Flip direction ── */}
                      <div>
                        <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
                          Flip direction
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={handleToggleFlipH}
                            aria-pressed={flipH}
                            className={`flex flex-col items-center justify-center gap-1 px-2 py-2.5 rounded-md text-[10px] sm:text-xs font-semibold transition-colors ${
                              flipH
                                ? 'bg-primary text-primary-foreground shadow-sm'
                                : 'bg-muted/40 hover:bg-primary/10 hover:text-primary text-foreground'
                            }`}
                          >
                            <FlipHorizontal className="h-4 w-4" aria-hidden="true" />
                            {flipH ? 'Horiz. ✓' : 'Horiz.'}
                          </button>
                          <button
                            type="button"
                            onClick={handleToggleFlipV}
                            aria-pressed={flipV}
                            className={`flex flex-col items-center justify-center gap-1 px-2 py-2.5 rounded-md text-[10px] sm:text-xs font-semibold transition-colors ${
                              flipV
                                ? 'bg-primary text-primary-foreground shadow-sm'
                                : 'bg-muted/40 hover:bg-primary/10 hover:text-primary text-foreground'
                            }`}
                          >
                            <FlipVertical className="h-4 w-4" aria-hidden="true" />
                            {flipV ? 'Vert. ✓' : 'Vert.'}
                          </button>
                          <button
                            type="button"
                            onClick={handleFlipBoth}
                            aria-pressed={flipH && flipV}
                            className={`flex flex-col items-center justify-center gap-1 px-2 py-2.5 rounded-md text-[10px] sm:text-xs font-semibold transition-colors ${
                              flipH && flipV
                                ? 'bg-primary text-primary-foreground shadow-sm'
                                : 'bg-muted/40 hover:bg-primary/10 hover:text-primary text-foreground'
                            }`}
                          >
                            <RotateCw className="h-4 w-4" aria-hidden="true" />
                            {flipH && flipV ? 'Both ✓' : 'Both'}
                          </button>
                        </div>
                      </div>

                      {/* ── Output format — 6 formats, clean (no descriptions) */}
                      <div className="border-t border-border/40 pt-4 space-y-2">
                        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                          Output format
                        </div>
                        <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-1.5">
                          {ALL_FORMATS.map((fmt) => (
                            <button
                              key={fmt}
                              type="button"
                              onClick={() => setDownloadFormat(fmt)}
                              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                downloadFormat === fmt
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-muted/40 hover:bg-primary/10 hover:text-primary text-foreground'
                              }`}
                            >
                              {FORMAT_LABELS[fmt]}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* ── Reset flip (keep image) ── */}
                      <div className="border-t border-border/40 pt-4">
                        <button
                          type="button"
                          onClick={() => {
                            setFlipH(false);
                            setFlipV(false);
                          }}
                          disabled={!flipH && !flipV}
                          className="inline-flex items-center gap-1.5 h-7 px-2 rounded-md text-[10px] font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          aria-label="Reset flip direction to original (keep image)"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" /> Reset flip
                        </button>
                      </div>
                    </div>

                    {/* Sticky bottom — download + copy */}
                    <div className="shrink-0 border-t border-border/40 p-3 sm:p-4 bg-background/95 backdrop-blur-sm">
                      <Button
                        type="button"
                        onClick={() => handleDownload(downloadFormat)}
                        className="w-full gap-1.5 h-10"
                        aria-label="Download the flipped image"
                      >
                        <Download className="h-4 w-4" aria-hidden="true" /> Download {downloadExtLabel(downloadFormat)}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleCopyToClipboard}
                        className="mt-2 w-full gap-1.5 h-9"
                        aria-label="Copy flipped image to clipboard"
                      >
                        {copiedHint ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
                        {copiedHint ? 'Copied!' : 'Copy to Clipboard'}
                      </Button>
                      <p className="mt-2 text-[10px] text-muted-foreground leading-relaxed text-center">
                        File:{' '}
                        <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">
                          {(imageState?.baseName || 'image')}-flipped-
                          {[flipH ? 'h' : '', flipV ? 'v' : ''].filter(Boolean).join('') || 'orig'}.
                          {downloadExtLabel(downloadFormat).toLowerCase()}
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
                The Best Free Image Flipper Online
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                A fast, private, no-watermark image flipper that runs entirely in your browser. No installs, no logins.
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
                Flip Images for Any Purpose
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From fixing selfies to prepping prints, mirroring an image is one of the most common photo edits — done
                locally in one click.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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
            SECTION 6: A-TO-Z GUIDE (long-form SEO content for AdSense)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to image flipping">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Free Image Flipper: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about flipping images online — in plain, simple words.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
                <h3>What Is an Image Flipper?</h3>
                <p>
                  An image flipper is a tool that mirrors a picture. When you flip an image, every pixel moves to a new
                  spot on the other side of a center line. The picture stays the same size and shape, but it looks like
                  its mirror reflection. You can flip left to right, top to bottom, or both at the same time.
                </p>
                <p>
                  People flip images for many reasons. Selfies often need a horizontal flip because phone cameras save
                  them un-mirrored. Product photos may need a flip so all items in a grid face the same way. Designers
                  flip assets to fit a layout. Teachers flip diagrams for a left-to-right reading order. Whatever your
                  reason, this tool does the job in one click — in your browser, for free.
                </p>

                <h3>Why Would You Flip an Image?</h3>
                <p>Here are the most common reasons people use an image flipper:</p>
                <ul>
                  <li>
                    <strong>Fixing selfies.</strong> Phone front cameras save selfies the way others see you, not the
                    way you see yourself in the mirror. A horizontal flip makes the photo look natural to you.
                  </li>
                  <li>
                    <strong>Aligning product photos.</strong> If items in a shop grid face mixed directions, the grid
                    looks messy. Flip a few so they all face right, and the catalog looks clean and pro.
                  </li>
                  <li>
                    <strong>Reading backwards text.</strong> Sometimes a sign or document in a photo is mirrored (a
                    reflection in glass, for example). Flip the photo so the text reads correctly.
                  </li>
                  <li>
                    <strong>Composing symmetric art.</strong> Flip one half of an image and place it next to the
                    original for a perfect mirror effect. This is great for posters, album covers, and stickers.
                  </li>
                  <li>
                    <strong>Prepping prints.</strong> Iron-on transfers and back-side prints need a mirrored image so
                    the final result reads correctly. Flip before you print.
                  </li>
                  <li>
                    <strong>Fixing scanned slides or negatives.</strong> Some scanners flip the image. A quick flip
                    restores the correct orientation.
                  </li>
                </ul>

                <h3>Horizontal Flip vs Vertical Flip vs Both</h3>
                <p>There are three ways to flip any image. Here is what each one does:</p>
                <dl>
                  <dt>
                    <strong>Horizontal flip (mirror left-right)</strong>
                  </dt>
                  <dd>
                    Every pixel swaps with the one across the vertical center line. The left side becomes the right
                    side and vice versa. Text appears backwards. This is the most common flip — what most people mean
                    by &quot;mirror.&quot;
                  </dd>
                  <dt>
                    <strong>Vertical flip (mirror top-bottom)</strong>
                  </dt>
                  <dd>
                    Every pixel swaps with the one across the horizontal center line. The top becomes the bottom and
                    vice versa. The image looks upside down. This is less common but useful for reflections, shadows,
                    and prepping some print layouts.
                  </dd>
                  <dt>
                    <strong>Flip both (180° rotation)</strong>
                  </dt>
                  <dd>
                    Applying both flips at once is the same as rotating the image 180 degrees. Each pixel moves to the
                    opposite corner. Text appears upside down and backwards. This is handy for fixing photos that were
                    shot or scanned upside down.
                  </dd>
                </dl>

                <h3>What Happens Inside the Browser (Canvas API)</h3>
                <p>
                  When you click a flip button, your browser does a few small things very fast. First, it creates an
                  empty canvas the exact same size as your image. A canvas is a blank picture area built into every web
                  browser. Next, the browser sets up a flipped drawing space — it moves the starting point (the origin)
                  to the corner on the side you want to flip, and it flips the drawing direction by using a negative
                  scale. Finally, it draws your original image into this flipped space. The result is a brand-new
                  picture that is the mirror of the original.
                </p>
                <p>
                  The whole process happens on your device. Your image is never sent to a server. The browser does the
                  math, builds the new picture, and shows it to you — all locally. When you click Download, the browser
                  turns the new picture into a file you can save. Nothing about your image ever leaves your computer or
                  phone.
                </p>

                <h3>Supported Image Formats</h3>
                <p>You can upload almost any common image format:</p>
                <ul>
                  <li>
                    <strong>PNG</strong> — best for graphics with sharp edges and transparency. Lossless, but the file
                    can be larger.
                  </li>
                  <li>
                    <strong>JPG / JPEG</strong> — best for photos. Small file, no transparency. Most cameras save in
                    this format.
                  </li>
                  <li>
                    <strong>WebP</strong> — modern format. Small file, supports transparency. Works in all modern
                    browsers.
                  </li>
                  <li>
                    <strong>GIF</strong> — the first frame is flipped. The tool does not preserve animation.
                  </li>
                  <li>
                    <strong>BMP</strong> — older Windows format. The tool will read it and export as PNG, JPG, or
                    WebP.
                  </li>
                </ul>

                <h3>PNG vs JPG vs WebP — Which to Download</h3>
                <p>After you flip the image, you pick a download format. Here is a simple guide:</p>
                <ul>
                  <li>
                    <strong>Pick PNG</strong> if your image has transparency (like a logo or sticker), or if you want
                    the exact original pixels with no quality loss. PNG is the safest choice.
                  </li>
                  <li>
                    <strong>Pick JPG</strong> if your image is a photo, has no transparency, and you want a small file.
                    The tool fills any transparent areas with white before saving as JPG.
                  </li>
                  <li>
                    <strong>Pick WebP</strong> if you want a small file with transparency support. WebP is the modern
                    choice for websites — most browsers support it now.
                  </li>
                </ul>
                <p>
                  If you are not sure, pick PNG. You will not lose quality, and you can always convert later with
                  another tool.
                </p>

                <h3>Tips for the Best Flip Results</h3>
                <p>Follow these five tips for the best results:</p>
                <ul>
                  <li>
                    <strong>Flip once, not many times.</strong> Flipping is lossless, but every download re-encodes
                    the image. Flip, check the preview, then download once.
                  </li>
                  <li>
                    <strong>Watch out for text.</strong> A horizontal flip makes text read backwards. If your image
                    has text, decide if backwards text is what you want.
                  </li>
                  <li>
                    <strong>Check the preview before downloading.</strong> The live preview shows exactly what you
                    will get. Take a second to look before you download.
                  </li>
                  <li>
                    <strong>Use the right format for the job.</strong> Photos look best as JPG or WebP. Graphics and
                    logos look best as PNG. Pick the format that fits.
                  </li>
                  <li>
                    <strong>For batch work, open multiple tabs.</strong> This tool flips one image at a time. If you
                    have many images, open a few browser tabs and flip them in parallel — all locally, no uploads.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>Watch out for these four mistakes:</p>
                <ul>
                  <li>
                    <strong>Forgetting the original flip.</strong> If you upload an already-flipped image, you may end
                    up back where you started. Always check the preview.
                  </li>
                  <li>
                    <strong>Choosing JPG for a transparent logo.</strong> JPG does not support transparency. Transparent
                    areas become white. Use PNG or WebP instead.
                  </li>
                  <li>
                    <strong>Flipping an animated GIF.</strong> This tool only flips the first frame. If you need to
                    flip an animated GIF, use a dedicated GIF tool.
                  </li>
                  <li>
                    <strong>Assuming a flip is the same as a rotate.</strong> A 90° rotate turns the image on its side.
                    A horizontal flip mirrors it left-right. They look similar but they are different transforms. Pick
                    the right one for your need.
                  </li>
                </ul>

                <h3>Image Flipper vs Image Rotator</h3>
                <p>
                  A flip and a rotate are not the same thing. A flip is a mirror — pixels swap across a center line. A
                  rotate turns the whole image like a steering wheel. A 180° rotate looks the same as a flip-both, but a
                  90° or 270° rotate changes the orientation of the image (portrait to landscape, for example).
                </p>
                <p>
                  Use the Image Flipper when you want a mirror image. Use the Image Rotator when you want to turn an
                  image on its side. They are different tools for different jobs. We have both — and a few more image
                  tools in the related links below.
                </p>

                <h3>Ready to Flip an Image?</h3>
                <p>
                  You are now ready to flip an image. Scroll up to the flip tool, drop in your photo, pick a flip
                  direction, and click Download. The whole process takes a few seconds and runs in your browser.
                </p>
                <p>
                  It is free, fast, and private. You do not need to sign up. You do not need to pay. You do not need
                  to install anything. The tool does all the work in your browser.
                </p>
                <p>
                  Want to go back to the tool now? Click the link below.
                </p>
                <p>
                  <a href="#flip-tool">Jump back to the image flipper above ↑</a>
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
                  Everything you need to know about the image flipper.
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
            SECTION 8: FINAL CTA (with internal links to related image tools) — LAST SECTION (before footer)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">Ready to Flip an Image?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Three flip modes. Live preview. PNG, JPG, or WebP download. 100%
              browser-based — your image never leaves your device.
            </p>
            <a
              href="#flip-tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <FlipHorizontal className="h-4 w-4" /> Open the Flip Tool
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>

            {/* Internal links to related image tools */}
            <div className="mt-6">
              <div className="text-[10px] sm:text-[11px] font-semibold text-white/60 uppercase tracking-wider mb-2">
                More Free Image Tools
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[10px] sm:text-[11px]">
                <a href="/image-resizer/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Resizer</a>{' · '}
                <a href="/image-cropper/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Cropper</a>{' · '}
                <a href="/image-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Rotator</a>{' · '}
                <a href="/bulk-image-resizer/" className="text-white/80 underline underline-offset-2 hover:text-white">Bulk Image Resizer</a>{' · '}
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
