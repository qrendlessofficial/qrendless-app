'use client';

/**
 * Image Cropper Client — Free Image Cropper Online
 * ─────────────────────────────────────────────────────────────────────────────
 * 100% browser-based image cropper using the HTML5 Canvas API. No uploads, no
 * server processing, no signup. Supports rectangle + circle crop modes, aspect
 * ratio presets (1:1, 4:3, 3:2, 16:9, 9:16, 3:4, 2:3, Free), drag-drop / click
 * / paste upload, 8 drag handles on the crop rectangle (4 corners + 4 edges,
 * matching the image resizer's crop mode), live preview of the cropped result,
 * and PNG / JPG / WebP download.
 *
 * Layout (mirrors ImageResizerClient — task 25):
 *   - No image → hero + stats + upload dropzone + 7 marketing sections + footer
 *   - Image loaded → split-view workspace:
 *       • LEFT (~60%) on indigo gradient: source image + crop overlay (8 handles
 *         + rule-of-thirds guides + dark mask) + info bar
 *       • RIGHT (~40%) on white bg: sticky header + file info badge + scrollable
 *         settings (crop shape / aspect ratio / live preview / format) + sticky
 *         Apply Crop → Undo + Download button at the bottom.
 *   - Marketing sections hidden when image loaded (zero-harm to landing SEO).
 */

import { useState, useCallback, useRef, useEffect, useDeferredValue, type PointerEvent as ReactPointerEvent, type CSSProperties } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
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
  ArrowLeft,
  Users,
  Crop,
  Circle,
  Square,
  Upload,
  ClipboardPaste,
  Smartphone,
  FileDown,
  MousePointerClick,
  Settings2,
  Lock,
  FileImage,
  RefreshCw,
  // ── Icons for the 6 new sibling image tools ──
  Grid3x3,
  Contrast,
  Aperture,
  ZoomIn,
  Brush,
  Check,
  FileText,
} from 'lucide-react';
import { toast } from 'sonner';
import { jsPDF } from 'jspdf';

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
    a: 'Yes. Pick from 12 preset ratios: Free, 1:1 (Instagram, Etsy, Amazon), 4:5 (Instagram Portrait), 5:4 (Print), 4:3, 3:2, 16:9 (YouTube), 21:9 (Cinematic), 9:16 (Stories, TikTok, Reels), 3:4, 2:3 (Pinterest), and 5:7 (Blog). The crop box snaps to the chosen ratio as you drag.',
  },
  {
    q: 'Can I make a circular crop?',
    a: 'Yes. Choose the Circle crop mode, drag to select a region, and the result is a circle cut out of your image. Download as PNG or WebP to keep the transparent corners. JPG does not support transparency.',
  },
  {
    q: 'Does the image cropper work on mobile?',
    a: 'Yes. The cropper is fully responsive and uses touch events. Drag with one finger to draw a crop box on any phone or tablet. The split-view layout stacks vertically on small screens so the crop area stays usable.',
  },
  {
    q: 'Can I crop very large images?',
    a: 'Yes, up to what your device can handle. The browser canvas has limits that vary by device (usually around 4096 to 8192 pixels per side, or 100 megapixels total). If your image is larger, the cropper still works on the displayed size and gives you a cropped result at the natural resolution of the selected region.',
  },
];

const ASPECT_PRESETS: { key: AspectKey; label: string; ratio: number | null }[] = [
  { key: 'free', label: 'Free — Custom', ratio: null },
  { key: '1:1', label: '1:1 — Instagram, Etsy, Amazon', ratio: 1 },
  { key: '4:5', label: '4:5 — Instagram Portrait', ratio: 4 / 5 },
  { key: '5:4', label: '5:4 — Print 8×10', ratio: 5 / 4 },
  { key: '4:3', label: '4:3 — Photos, eBay', ratio: 4 / 3 },
  { key: '3:2', label: '3:2 — DSLR, Print', ratio: 3 / 2 },
  { key: '16:9', label: '16:9 — YouTube, Web', ratio: 16 / 9 },
  { key: '21:9', label: '21:9 — Cinematic', ratio: 21 / 9 },
  { key: '9:16', label: '9:16 — Stories, TikTok, Reels', ratio: 9 / 16 },
  { key: '3:4', label: '3:4 — Portrait Photo', ratio: 3 / 4 },
  { key: '2:3', label: '2:3 — Pinterest Pin', ratio: 2 / 3 },
  { key: '5:7', label: '5:7 — Blog Image', ratio: 5 / 7 },
];

type AspectKey = 'free' | '1:1' | '4:5' | '5:4' | '4:3' | '3:2' | '16:9' | '21:9' | '9:16' | '3:4' | '2:3' | '5:7';
type CropShape = 'rect' | 'circle';
type OutputFormat = 'png' | 'jpg' | 'webp' | 'pdf' | 'bmp' | 'original';
interface CropFrac { x: number; y: number; w: number; h: number }
interface Dims { w: number; h: number }
// All pointer-drag modes for the crop overlay. 'draw' creates a new crop box
// from scratch, 'move' shifts the existing box, and 'resize-*' drags one of the
// 8 corner / edge handles (tl=top-left, tr=top-right, bl=bottom-left,
// br=bottom-right, t=top edge, r=right edge, b=bottom edge, l=left edge).
type DragMode =
  | 'draw'
  | 'move'
  | 'resize-tl' | 'resize-tr' | 'resize-bl' | 'resize-br'
  | 'resize-t' | 'resize-r' | 'resize-b' | 'resize-l';

const FORMAT_LABEL: Record<OutputFormat, string> = {
  png: 'PNG',
  jpg: 'JPG',
  webp: 'WebP',
  pdf: 'PDF',
  bmp: 'BMP',
  original: 'Original',
};

const FORMAT_DESCRIPTIONS: Record<OutputFormat, string> = {
  png: 'Lossless, supports transparency',
  jpg: 'Smallest, no transparency',
  webp: 'Modern, small, transparent',
  pdf: 'Document — single page',
  bmp: 'Uncompressed, opaque',
  original: 'Download the un-cropped source file',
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

// Checkerboard background for the live preview so transparent corners (circle
// crop + PNG/WebP) are visible against a checkered backdrop instead of the page
// background. Inline style to keep it next to the preview JSX.
const CHECKERBOARD_STYLE: CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, rgba(0,0,0,0.06) 25%, transparent 25%, transparent 75%, rgba(0,0,0,0.06) 75%), ' +
    'linear-gradient(45deg, rgba(0,0,0,0.06) 25%, transparent 25%, transparent 75%, rgba(0,0,0,0.06) 75%)',
  backgroundSize: '16px 16px',
  backgroundPosition: '0 0, 8px 8px',
  backgroundColor: '#ffffff',
};

// ─── Canvas size caps (prevent browser crash on very large images) ──────────
// Preview cap — small enough to render fast on every drag tick (no jank), and
// well under every browser's max canvas dimension so the preview never crashes.
const MAX_PREVIEW_DIM = 2000;
// Download cap — high enough to keep crops crisp on retina / print, but below
// the browser's safe canvas limit (most browsers crash somewhere between 8192
// and 16384 px per side, or ~100 MP total). 8000px is the safe sweet spot.
const MAX_DOWNLOAD_DIM = 8000;

// ─── Canvas crop helpers (run 100% in the browser) ───────────────────────────
function cropRectangle(
  img: HTMLImageElement,
  srcX: number,
  srcY: number,
  srcW: number,
  srcH: number,
  format: OutputFormat,
  quality: number,
  maxDim?: number, // NEW — caps output canvas to prevent crash on very large images
): string {
  const rawW = Math.max(1, Math.round(srcW));
  const rawH = Math.max(1, Math.round(srcH));
  // Cap the output canvas to prevent browser crash on very large images.
  // drawImage still samples from srcW/srcH (full source resolution) and
  // scales into the capped destination size — quality stays high, memory stays low.
  const cap = maxDim || MAX_DOWNLOAD_DIM;
  const scale = Math.min(1, cap / Math.max(rawW, rawH));
  const w = Math.max(1, Math.round(rawW * scale));
  const h = Math.max(1, Math.round(rawH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context not available in this browser.');
  // White background for JPG/BMP (no alpha) — keeps dark PNG/WebP from turning black.
  if (format === 'jpg' || format === 'bmp') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, w, h);
  const mime = mimeForFormat(format);
  const q = (format === 'jpg' || format === 'webp') ? 1 : undefined; // 100% quality — no compression
  try {
    return canvas.toDataURL(mime, q);
  } catch (e) {
    // BMP fallback to PNG if browser doesn't support image/bmp
    if (mime === 'image/bmp') {
      try {
        return canvas.toDataURL('image/png');
      } catch {
        // fall through to retry logic below
      }
    }
    // Canvas too large — retry with a smaller cap (half the current max).
    if (maxDim && maxDim > 1000) {
      return cropRectangle(img, srcX, srcY, srcW, srcH, format, quality, Math.floor(maxDim / 2));
    }
    throw e;
  }
}

function cropCircle(
  img: HTMLImageElement,
  srcX: number,
  srcY: number,
  srcW: number,
  srcH: number,
  format: OutputFormat,
  quality: number,
  maxDim?: number, // NEW — caps output canvas to prevent crash on very large images
): string {
  const rawSide = Math.max(1, Math.round(Math.min(srcW, srcH)));
  const cap = maxDim || MAX_DOWNLOAD_DIM;
  const side = Math.min(rawSide, cap);
  const canvas = document.createElement('canvas');
  canvas.width = side;
  canvas.height = side;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context not available in this browser.');
  // White background for JPG/BMP (no alpha) — keeps dark PNG/WebP from turning black.
  if (format === 'jpg' || format === 'bmp') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, side, side);
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(side / 2, side / 2, side / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  // Center the source box inside the square (inscribed circle of the box).
  // For circle crop the inscribed circle always uses side = min(srcW, srcH),
  // but if rawSide > cap we cap side and the drawImage call scales accordingly.
  const srcSide = Math.min(srcW, srcH);
  const srcOffX = srcX + (srcW - srcSide) / 2;
  const srcOffY = srcY + (srcH - srcSide) / 2;
  ctx.drawImage(img, srcOffX, srcOffY, srcSide, srcSide, 0, 0, side, side);
  ctx.restore();
  const mime = mimeForFormat(format);
  const q = (format === 'jpg' || format === 'webp') ? 1 : undefined; // 100% quality — no compression
  try {
    return canvas.toDataURL(mime, q);
  } catch (e) {
    // BMP fallback to PNG if browser doesn't support image/bmp
    if (mime === 'image/bmp') {
      try {
        return canvas.toDataURL('image/png');
      } catch {
        // fall through to retry logic below
      }
    }
    // Canvas too large — retry with a smaller cap (half the current max).
    if (maxDim && maxDim > 1000) {
      return cropCircle(img, srcX, srcY, srcW, srcH, format, quality, Math.floor(maxDim / 2));
    }
    throw e;
  }
}

function aspectFor(shape: CropShape, key: AspectKey): number | null {
  if (shape === 'circle') return 1; // circle crop always uses a square box
  const preset = ASPECT_PRESETS.find((p) => p.key === key);
  return preset ? preset.ratio : null;
}

// Snap a raw drag bounding box to the requested aspect ratio, clamped to [0..1].
// `aspect` is in PIXEL space (w_px / h_px). We convert to FRACTION space using
// the image's natural dimensions so e.g. "1:1" on a 400×300 image gives a 200×200
// pixel crop (not 200×150, which would be 1:1 in fractions but 4:3 in pixels).
function computeCropFrac(
  start: { x: number; y: number },
  current: { x: number; y: number },
  aspect: number | null,
  imgW: number,
  imgH: number,
): CropFrac {
  const x1 = Math.max(0, Math.min(start.x, current.x));
  const y1 = Math.max(0, Math.min(start.y, current.y));
  const x2 = Math.min(1, Math.max(start.x, current.x));
  const y2 = Math.min(1, Math.max(start.y, current.y));
  let w = x2 - x1;
  let h = y2 - y1;
  if (aspect !== null && imgW > 0 && imgH > 0) {
    // Convert pixel aspect → fraction aspect:
    //   w_frac / h_frac = (w_px / imgW) / (h_px / imgH) = pixelAspect * (imgH / imgW)
    const fracAspect = aspect * (imgH / imgW);
    // Shrink to fit the aspect ratio (anchor on top-left of bounding box).
    const wFromH = h * fracAspect;
    const hFromW = w / fracAspect;
    if (wFromH <= w) {
      w = wFromH;
    } else {
      h = hFromW;
    }
    // Re-clamp to image bounds (shrink further if we run off an edge).
    if (x1 + w > 1) {
      w = 1 - x1;
      h = w / fracAspect;
    }
    if (y1 + h > 1) {
      h = 1 - y1;
      w = h * fracAspect;
    }
  }
  return { x: x1, y: y1, w: Math.max(0, w), h: Math.max(0, h) };
}

// ─── Apply a resize drag to an existing crop rectangle (fraction space) ───────
// Mirrors ImageResizerClient's CropOverlay resize math, but in fraction space
// (0..1). `handle` is one of 'tl' | 'tr' | 'bl' | 'br' | 't' | 'r' | 'b' | 'l'.
// `start` is the crop rect at drag-start. `dx`/`dy` are the pointer delta since
// drag-start (in fractions). `fracAspect` is the FRACTION-space aspect ratio
// (= pixelAspect * imgH / imgW) to lock to, or null for free-form resize.
// Corners drive both axes; edges drive one axis. When aspect-locked, the
// perpendicular dimension is derived from the driven one and anchored at the
// opposite edge (corners) or center (edges), then clamped to image bounds.
function applyResize(
  handle: string,
  start: CropFrac,
  dx: number,
  dy: number,
  fracAspect: number | null,
): CropFrac {
  const compassMap: Record<string, string> = {
    tl: 'nw', tr: 'ne', bl: 'sw', br: 'se',
    t: 'n', r: 'e', b: 's', l: 'w',
  };
  const compass = compassMap[handle] ?? 'se';
  let x = start.x, y = start.y, w = start.w, h = start.h;
  // Free-form resize per handle (fraction space)
  if (compass.includes('w')) { w = start.w - dx; x = start.x + dx; }
  if (compass.includes('e')) { w = start.w + dx; }
  if (compass.includes('n')) { h = start.h - dy; y = start.y + dy; }
  if (compass.includes('s')) { h = start.h + dy; }
  // Aspect-ratio lock
  if (fracAspect !== null && fracAspect > 0) {
    const isHoriz = compass === 'e' || compass === 'w' ||
      compass === 'ne' || compass === 'nw' || compass === 'se' || compass === 'sw';
    const isVert = compass === 'n' || compass === 's' ||
      compass === 'ne' || compass === 'nw' || compass === 'se' || compass === 'sw';
    if (isHoriz && (!isVert || Math.abs(dx) >= Math.abs(dy))) {
      // Width-driven
      h = w / fracAspect;
    } else {
      // Height-driven
      w = h * fracAspect;
    }
    // Re-anchor opposite edge / corner so the box keeps the right anchor point
    if (compass === 'e' || compass === 'w') {
      y = start.y + (start.h - h) / 2; // edge handle: keep perpendicular center
    } else if (compass === 'n' || compass === 's') {
      x = start.x + (start.w - w) / 2;
    } else if (compass === 'nw') {
      x = (start.x + start.w) - w; // anchor bottom-right
      y = (start.y + start.h) - h;
    } else if (compass === 'ne') {
      y = (start.y + start.h) - h; // anchor bottom-left (x already = start.x)
    } else if (compass === 'sw') {
      x = (start.x + start.w) - w; // anchor top-right (y already = start.y)
    }
    // 'se' anchors top-left — x = start.x, y = start.y already
  }
  // Min size — keep the box big enough to grab again
  const MIN = 0.01;
  if (w < MIN) {
    if (compass.includes('w')) x = (start.x + start.w) - MIN;
    w = MIN;
    if (fracAspect) h = w / fracAspect;
  }
  if (h < MIN) {
    if (compass.includes('n')) y = (start.y + start.h) - MIN;
    h = MIN;
    if (fracAspect) w = h * fracAspect;
  }
  // Clamp to image bounds (0..1) and re-derive the locked dim if needed
  if (x < 0) { w += x; x = 0; if (fracAspect) h = w / fracAspect; }
  if (y < 0) { h += y; y = 0; if (fracAspect) w = h * fracAspect; }
  if (x + w > 1) { w = 1 - x; if (fracAspect) h = w / fracAspect; }
  if (y + h > 1) { h = 1 - y; if (fracAspect) w = h * fracAspect; }
  // Final safety
  w = Math.max(MIN, Math.min(1, w));
  h = Math.max(MIN, Math.min(1, h));
  x = Math.max(0, Math.min(1 - w, x));
  y = Math.max(0, Math.min(1 - h, y));
  return { x, y, w, h };
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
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
  const [originalSize, setOriginalSize] = useState<number>(0);
  const [imageDims, setImageDims] = useState<Dims | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Tool state
  const [cropShape, setCropShape] = useState<CropShape>('rect');
  const [aspectKey, setAspectKey] = useState<AspectKey>('free');
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('png');
  // Quality at 100% — best quality, no visible compression. PNG/BMP are lossless.
  const QUALITY = 100;

  // Crop selection (fractions of the displayed image, 0..1)
  const [cropFrac, setCropFrac] = useState<CropFrac | null>(null);
  // Deferred copy of cropFrac for the live preview render. The crop overlay
  // uses `cropFrac` directly (instant updates during drag), while the heavy
  // canvas render uses `deferredCropFrac` so React can yield to the browser
  // between renders — no jank, no main-thread block on very large images.
  const deferredCropFrac = useDeferredValue(cropFrac);
  // Whether the user has confirmed the current crop (Apply Crop clicked).
  // When true the crop overlay is non-interactive and the sticky bottom
  // shows Undo + Download instead of the Apply Crop button.
  const [cropApplied, setCropApplied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragModeRef = useRef<DragMode | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const dragStartCropRef = useRef<CropFrac | null>(null);

  // Output state
  const [croppedDataUrl, setCroppedDataUrl] = useState<string | null>(null);
  const [croppedDims, setCroppedDims] = useState<Dims | null>(null);
  const [cropError, setCropError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  // Refs
  const imgRef = useRef<HTMLImageElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageUrlRef = useRef<string | null>(null);
  const originalFileRef = useRef<File | null>(null);

  // keep image URL ref in sync for cleanup on unmount
  useEffect(() => { imageUrlRef.current = imageSrc; }, [imageSrc]);

  // ── Load an image File into the cropper (uses object URL like ImageResizer) ──
  const loadImageFile = useCallback((file: File) => {
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('Please pick an image file (PNG, JPG, WebP, GIF, or BMP).');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setUploadError(`File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum is 50 MB.`);
      return;
    }
    // cleanup any previous object URL
    if (imageUrlRef.current && imageUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(imageUrlRef.current);
    }
    // Reset state for new image
    setCropFrac(null);
    setCroppedDataUrl(null);
    setCroppedDims(null);
    setCropError(null);
    setOriginalSize(file.size);
    setImageName(file.name || 'pasted-image');
    setImageDims(null);
    originalFileRef.current = file;
    const url = URL.createObjectURL(file);
    imageUrlRef.current = url;
    setImageSrc(url);
    // Pre-decode natural dimensions via a probe Image (decouples from <img> render)
    const probe = new Image();
    probe.onload = () => {
      setImageDims({ w: probe.naturalWidth, h: probe.naturalHeight });
    };
    probe.onerror = () => {
      setUploadError('Could not load that image. Try a different file.');
    };
    probe.src = url;
  }, []);

  // ── Handle <input type="file"> change ──
  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) loadImageFile(file);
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
      if (file) loadImageFile(file);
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
            loadImageFile(file);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [loadImageFile]);

  // ── When the visible <img> finishes loading, capture natural dimensions (fallback) ──
  const handleImgLoad = useCallback(() => {
    const img = imgRef.current;
    if (!img) return;
    setImageDims({ w: img.naturalWidth, h: img.naturalHeight });
  }, []);

  // ── Initialize / re-initialize a default crop box (80% centered, respects aspect) ──
  // Same pattern as the Image Resizer's computeDefaultCrop — shows the crop overlay
  // immediately when the image loads so users can drag handles without drawing first.
  useEffect(() => {
    if (!imageDims) return;
    const ar = aspectFor(cropShape, aspectKey);
    if (ar !== null) {
      // Aspect-locked: compute the largest centered box at 80% that respects the aspect ratio
      const imgAr = imageDims.w / imageDims.h;
      const fw = Math.min(0.85, 0.85 * ar / imgAr);
      const fh = fw * imgAr / ar;
      setCropFrac({ x: (1 - fw) / 2, y: (1 - fh) / 2, w: fw, h: fh });
    } else {
      // Free: 85% centered
      setCropFrac({ x: 0.075, y: 0.075, w: 0.85, h: 0.85 });
    }
  }, [imageDims, aspectKey, cropShape]);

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

  // ── Pointer handlers on the crop overlay (draw OR move) ──
  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!imageSrc) return;
      const frac = pointerToFrac(e.clientX, e.clientY);
      if (!frac) return;
      setCropError(null);
      // If click is inside an existing crop box → start a MOVE drag.
      if (
        cropFrac &&
        frac.x >= cropFrac.x &&
        frac.x <= cropFrac.x + cropFrac.w &&
        frac.y >= cropFrac.y &&
        frac.y <= cropFrac.y + cropFrac.h
      ) {
        dragModeRef.current = 'move';
        dragStartRef.current = frac;
        dragStartCropRef.current = cropFrac;
      } else {
        // Otherwise start a DRAW drag (new crop box).
        dragModeRef.current = 'draw';
        dragStartRef.current = frac;
        dragStartCropRef.current = null;
        setCropFrac({ x: frac.x, y: frac.y, w: 0, h: 0 });
      }
      setIsDragging(true);
      (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    },
    [imageSrc, pointerToFrac, cropFrac],
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!isDragging || !dragStartRef.current || !dragModeRef.current) return;
      const frac = pointerToFrac(e.clientX, e.clientY);
      if (!frac) return;
      const mode = dragModeRef.current;
      if (mode === 'draw') {
        const aspect = aspectFor(cropShape, aspectKey);
        setCropFrac(computeCropFrac(
          dragStartRef.current,
          frac,
          aspect,
          imageDims?.w ?? 0,
          imageDims?.h ?? 0,
        ));
      } else if (mode === 'move' && dragStartCropRef.current) {
        const start = dragStartCropRef.current;
        const dx = frac.x - dragStartRef.current.x;
        const dy = frac.y - dragStartRef.current.y;
        let newX = start.x + dx;
        let newY = start.y + dy;
        // Clamp to image bounds (keep size constant during move)
        newX = Math.max(0, Math.min(1 - start.w, newX));
        newY = Math.max(0, Math.min(1 - start.h, newY));
        setCropFrac({ ...start, x: newX, y: newY });
      } else if (mode.startsWith('resize-') && dragStartCropRef.current) {
        // Handle-based resize — applyResize handles aspect lock + clamp.
        const handle = mode.slice('resize-'.length);
        const aspect = aspectFor(cropShape, aspectKey);
        const imgW = imageDims?.w ?? 0;
        const imgH = imageDims?.h ?? 0;
        const fracAspect = (aspect !== null && imgW > 0 && imgH > 0)
          ? aspect * (imgH / imgW)
          : null;
        const dx = frac.x - dragStartRef.current.x;
        const dy = frac.y - dragStartRef.current.y;
        setCropFrac(applyResize(handle, dragStartCropRef.current, dx, dy, fracAspect));
      }
    },
    [isDragging, pointerToFrac, cropShape, aspectKey, imageDims],
  );

  // ── Start a resize drag from one of the 8 corner / edge handles ──
  // Returns a pointerDown handler bound to a specific handle key (e.g. 'tl').
  // Stops propagation so the underlying overlay's pointerDown (draw / move
  // detection) does NOT also fire — only the resize mode is entered.
  const handleResizeStart = useCallback(
    (handle: string) => (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!imageSrc || !cropFrac || !imageDims) return;
      e.stopPropagation();
      e.preventDefault();
      setCropError(null);
      const frac = pointerToFrac(e.clientX, e.clientY);
      if (!frac) return;
      dragModeRef.current = `resize-${handle}` as DragMode;
      dragStartRef.current = frac;
      dragStartCropRef.current = cropFrac;
      setIsDragging(true);
      // Capture the pointer on the handle so subsequent move/up events are
      // dispatched to it (and bubble to the overlay's move/up handlers).
      (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    },
    [imageSrc, cropFrac, imageDims, pointerToFrac],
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
      dragModeRef.current = null;
      dragStartRef.current = null;
      dragStartCropRef.current = null;
      // Drop zero-size crop boxes (user clicked without dragging).
      setCropFrac((prev) => {
        if (!prev) return prev;
        if (prev.w < 0.005 || prev.h < 0.005) return null;
        return prev;
      });
    },
    [isDragging],
  );

  // ── Live preview: render cropped result to data URL on every crop change ──
  // Computes croppedDataUrl + croppedDims + (via dataUrlBytes) the projected size.
  // This data URL is shown in the right-pane live preview AND drives the
  // download button — the Apply Crop button just locks the overlay so the
  // user can review the crop before downloading (no re-render needed).
  //
  // Uses `deferredCropFrac` so the canvas render yields to the browser between
  // drag ticks — the crop box itself updates instantly (it reads `cropFrac`
  // directly in JSX), and only the heavy preview render is deferred. Capped
  // at MAX_PREVIEW_DIM (2000px) so the preview never crashes on huge images.
  useEffect(() => {
    const img = imgRef.current;
    const cf = deferredCropFrac;
    if (!img || !imageDims || !cf || cf.w < 0.005 || cf.h < 0.005) {
      setCroppedDataUrl(null);
      setCroppedDims(null);
      return;
    }
    const timer = setTimeout(() => {
      try {
        const srcX = Math.round(cf.x * imageDims.w);
        const srcY = Math.round(cf.y * imageDims.h);
        const srcW = Math.round(cf.w * imageDims.w);
        const srcH = Math.round(cf.h * imageDims.h);
        const dataUrl =
          cropShape === 'circle'
            ? cropCircle(img, srcX, srcY, srcW, srcH, outputFormat, QUALITY, MAX_PREVIEW_DIM)
            : cropRectangle(img, srcX, srcY, srcW, srcH, outputFormat, QUALITY, MAX_PREVIEW_DIM);
        setCroppedDataUrl(dataUrl);
        const outSide = cropShape === 'circle' ? Math.min(srcW, srcH) : null;
        setCroppedDims(outSide ? { w: outSide, h: outSide } : { w: srcW, h: srcH });
      } catch (err) {
        console.error('Live preview render failed', err);
        setCroppedDataUrl(null);
        setCroppedDims(null);
        // Don't crash — just show nothing, the user can try a smaller crop.
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [imageSrc, imageDims, deferredCropFrac, cropShape, outputFormat]);

  // ── Download the cropped result (re-renders at the download cap for quality) ──
  // The live preview is capped at MAX_PREVIEW_DIM (2000px) for fast dragging.
  // For downloads we re-render at the default cap (MAX_DOWNLOAD_DIM = 8000) so
  // the saved file stays crisp on retina / print while never crashing the
  // browser on very large crops. Falls back to the preview data URL if the
  // high-res render fails (extremely large image + low memory).
  const handleDownload = useCallback(() => {
    const baseName = imageName.replace(/\.[^.]+$/, '') || 'image';

    // Original format — download the actual original file bytes (no re-encode).
    if (outputFormat === 'original') {
      const file = originalFileRef.current;
      if (!file) {
        setCropError('No original file loaded.');
        toast.error('No original file loaded.');
        return;
      }
      setIsDownloading(true);
      try {
        const url = URL.createObjectURL(file);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast.success(`Downloaded ${file.name} (original — no re-encoding)`);
      } catch (err) {
        console.error('Download failed', err);
        toast.error('Download failed. Please try again.');
      } finally {
        setTimeout(() => setIsDownloading(false), 300);
      }
      return;
    }

    if (!croppedDataUrl || !imageName) {
      setCropError('Draw a crop box on the image first.');
      toast.error('Draw a crop box on the image first.');
      return;
    }
    setIsDownloading(true);
    try {
      // Re-render at the download cap (MAX_DOWNLOAD_DIM = 8000, used by default
      // when no maxDim is passed) for a higher-quality file than the 2000px
      // preview. Falls back to the preview data URL on failure.
      let downloadDataUrl = croppedDataUrl;
      const img = imgRef.current;
      if (img && imageDims && cropFrac && cropFrac.w > 0.005 && cropFrac.h > 0.005) {
        try {
          const srcX = Math.round(cropFrac.x * imageDims.w);
          const srcY = Math.round(cropFrac.y * imageDims.h);
          const srcW = Math.round(cropFrac.w * imageDims.w);
          const srcH = Math.round(cropFrac.h * imageDims.h);
          downloadDataUrl = cropShape === 'circle'
            ? cropCircle(img, srcX, srcY, srcW, srcH, outputFormat, QUALITY)
            : cropRectangle(img, srcX, srcY, srcW, srcH, outputFormat, QUALITY);
        } catch (err) {
          console.error('High-res download render failed, using preview data URL', err);
          // downloadDataUrl stays as the preview (2000px-capped) version
        }
      }

      // PDF — embed the cropped image data URL into a jsPDF page sized to the
      // cropped pixel dimensions. The preview renders as PNG, so we use PNG.
      if (outputFormat === 'pdf') {
        const w = croppedDims?.w ?? 1;
        const h = croppedDims?.h ?? 1;
        const orientation = w >= h ? 'landscape' : 'portrait';
        const pdf = new jsPDF({ orientation, unit: 'px', format: [w, h], compress: true });
        pdf.addImage(downloadDataUrl, 'PNG', 0, 0, w, h, undefined, 'FAST');
        const filename = `${baseName}-crop-${Date.now()}.pdf`;
        pdf.save(filename);
        toast.success(`Downloaded ${filename}`);
        return;
      }

      // PNG / JPG / WebP / BMP — download the data URL directly. Detect
      // BMP→PNG fallback (canvas.toDataURL('image/bmp') may emit PNG).
      const isBmpFallback =
        outputFormat === 'bmp' && downloadDataUrl.startsWith('data:image/png');
      const ext = isBmpFallback ? 'png' : extForFormat(outputFormat);
      const a = document.createElement('a');
      a.href = downloadDataUrl;
      a.download = `${baseName}-crop-${Date.now()}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast.success(`Downloaded ${a.download}`);
    } catch (err) {
      console.error('Download failed', err);
      toast.error('Download failed. Please try again.');
    } finally {
      // Brief delay so the spinner is visible even on instant downloads
      setTimeout(() => setIsDownloading(false), 300);
    }
  }, [croppedDataUrl, croppedDims, imageName, outputFormat, imageDims, cropFrac, cropShape]);

  // ── Reset everything (Back button) ──
  const handleReset = useCallback(() => {
    if (imageUrlRef.current && imageUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(imageUrlRef.current);
    }
    setImageSrc(null);
    setImageName('');
    setOriginalSize(0);
    setImageDims(null);
    setCropFrac(null);
    setCropApplied(false);
    setCroppedDataUrl(null);
    setCroppedDims(null);
    setUploadError(null);
    setCropError(null);
    setIsDragging(false);
    setIsDownloading(false);
    setCropShape('rect');
    setAspectKey('free');
    setOutputFormat('png');
    dragModeRef.current = null;
    dragStartRef.current = null;
    dragStartCropRef.current = null;
    imageUrlRef.current = null;
    originalFileRef.current = null;
  }, []);

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (imageUrlRef.current && imageUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(imageUrlRef.current);
      }
    };
  }, []);

  // ── Derived display state ──
  const hasImage = !!imageSrc && !!imageDims;
  const hasCrop = !!cropFrac && cropFrac.w > 0.005 && cropFrac.h > 0.005;
  const hasResult = !!croppedDataUrl;
  const croppedBytes = croppedDataUrl ? dataUrlBytes(croppedDataUrl) : 0;

  return (
    <ContentPageShell>
      <div className={hasImage ? 'flex h-full flex-col overflow-hidden' : 'flex min-h-dvh flex-col'}>
        {!hasImage && (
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
                    <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> 100% Browser-Based
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> Free · No Signup
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-300/90 font-semibold">
                    <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> No Watermark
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

              {/* CTA buttons */}
              <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                <a
                  href="#tool"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
                >
                  <Crop className="h-4 w-4" /> Start Cropping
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
        {!hasImage ? (
          <>
            {/* SECTION 3A: UPLOAD DROPZONE */}
            <section id="tool" className="bg-background scroll-mt-14">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10">
                <div className="text-center max-w-2xl mx-auto mb-4 sm:mb-6">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Image Cropper Tool</div>
                  <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                    Crop Your Image Now
                  </h2>
                  <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                    Drop your image, draw a crop box, download. 100% in your browser.
                  </p>
                </div>

                <div className="max-w-5xl mx-auto">
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                    className={`cursor-pointer rounded-2xl border-2 border-dashed transition-all p-8 sm:p-12 text-center ${isDragOver ? 'border-primary bg-primary/5' : 'border-border/60 hover:border-border bg-muted/20'}`}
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
                      onChange={handleFileInputChange}
                      className="hidden"
                    />
                    <div className="inline-flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl bg-primary/10 text-primary mb-3">
                      <Upload className="h-6 w-6" />
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-foreground mb-1">
                      {isDragOver ? 'Drop your image here' : 'Click, drop, or paste an image'}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-muted-foreground max-w-md mx-auto">
                      Supports JPG, PNG, WebP, GIF, and BMP. You can also paste a screenshot with Ctrl+V (Cmd+V on Mac). Your image never leaves your device.
                    </p>
                    <div className="mt-4 flex items-center justify-center gap-3 sm:gap-4 text-[10px] sm:text-xs text-muted-foreground/80">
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
                    {uploadError && (
                      <div className="mt-3 inline-block text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-1.5">
                        {uploadError}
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

            {/* SECTION 6: USE CASES */}
            <section className="bg-background scroll-mt-14">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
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
                  <a href="/image-resizer/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Resizer</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Resize by pixels or %</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-rotator/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <RefreshCw className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Rotator</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Rotate 90°, 180°, 270°</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/image-flipper/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <Square className="h-6 w-6 mx-auto text-primary mb-2" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Flipper</h3>
                        <p className="text-[10px] text-muted-foreground mt-1">Flip horizontal or vertical</p>
                      </CardContent>
                    </Card>
                  </a>
                  <a href="/bulk-image-resizer/" className="group no-underline">
                    <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                      <CardContent className="p-4 text-center">
                        <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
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
                  {' · '}
                  <a href="/image-to-pixel/" className="text-white/80 underline underline-offset-2 hover:text-white">
                    Pixel Art
                  </a>
                  {' · '}
                  <a href="/image-to-bw/" className="text-white/80 underline underline-offset-2 hover:text-white">
                    B&amp;W Converter
                  </a>
                  {' · '}
                  <a href="/image-to-blur/" className="text-white/80 underline underline-offset-2 hover:text-white">
                    Image Blur
                  </a>
                  {' · '}
                  <a href="/image-upscaler/" className="text-white/80 underline underline-offset-2 hover:text-white">
                    Image Upscaler
                  </a>
                  {' · '}
                  <a href="/image-to-oil-painting/" className="text-white/80 underline underline-offset-2 hover:text-white">
                    Oil Painting
                  </a>
                  {' · '}
                  <a href="/image-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">
                    Image to PDF
                  </a>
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
            {/* ── LEFT PANE: source image + crop overlay on gradient bg ── */}
            <div
              className="md:flex-1 md:min-h-0 flex flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to"
              style={{ minHeight: '38vh' }}
            >
              {/* Decorative blobs */}
              <div className="pointer-events-none absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
              <div className="pointer-events-none absolute bottom-0 right-0 w-48 h-48 rounded-full bg-white/5 blur-3xl" aria-hidden="true" />

              {/* Preview area — flexes to fill */}
              <div className="flex-1 min-h-0 flex items-center justify-center p-3 sm:p-5 lg:p-7 relative z-10">
                {imageSrc && imageDims ? (
                  <div className="relative inline-block max-w-full" style={{ lineHeight: 0 }}>
                    <img
                      ref={imgRef}
                      src={imageSrc}
                      alt={imageName || 'Source image to crop — drag to draw crop box'}
                      onLoad={handleImgLoad}
                      className="block max-w-full max-h-[45vh] md:max-h-[72vh] w-auto h-auto shadow-2xl ring-1 ring-black/10"
                      draggable={false}
                    />
                    {/* Pointer overlay — sits on top of the image and captures drags. */}
                    <div
                      ref={containerRef}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={handlePointerUp}
                      className={`absolute inset-0 cursor-crosshair touch-none ${cropApplied ? 'pointer-events-none' : ''}`}
                      style={{ touchAction: 'none' }}
                    >
                      {/* Dark mask outside the crop box (box-shadow trick) + crop rect border */}
                      {hasCrop && cropFrac && (
                        <div
                          className={`absolute pointer-events-none ${cropApplied ? 'opacity-60' : ''}`}
                          style={{
                            left: `${cropFrac.x * 100}%`,
                            top: `${cropFrac.y * 100}%`,
                            width: `${cropFrac.w * 100}%`,
                            height: `${cropFrac.h * 100}%`,
                            boxShadow: '0 0 0 9999px rgba(0,0,0,0.55)',
                            border: '2px solid rgb(255,255,255)',
                            borderRadius: cropShape === 'circle' ? '50%' : '2px',
                          }}
                        >
                          {/* Inner guide lines (rule of thirds) */}
                          <div className="absolute inset-0 pointer-events-none">
                            <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/40" />
                            <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/40" />
                            <div className="absolute top-1/3 left-0 right-0 h-px bg-white/40" />
                            <div className="absolute top-2/3 left-0 right-0 h-px bg-white/40" />
                          </div>

                          {/* 8 drag handles (4 corners + 4 edges) — match the image
                              resizer's crop mode. Each is a small white dot with a
                              dark border + the right cursor for its position.
                              pointer-events-auto overrides the parent's
                              pointer-events-none so the handle can be grabbed;
                              onPointerDown stops propagation so the overlay's
                              draw/move detection does NOT also fire. */}
                          {[
                            { key: 'tl', cls: 'cursor-nwse-resize', l: '0%',   t: '0%'   },
                            { key: 't',  cls: 'cursor-ns-resize',   l: '50%',  t: '0%'   },
                            { key: 'tr', cls: 'cursor-nesw-resize', l: '100%', t: '0%'   },
                            { key: 'r',  cls: 'cursor-ew-resize',   l: '100%', t: '50%'  },
                            { key: 'br', cls: 'cursor-nwse-resize', l: '100%', t: '100%' },
                            { key: 'b',  cls: 'cursor-ns-resize',   l: '50%',  t: '100%' },
                            { key: 'bl', cls: 'cursor-nesw-resize', l: '0%',   t: '100%' },
                            { key: 'l',  cls: 'cursor-ew-resize',   l: '0%',   t: '50%'  },
                          ].map(({ key, cls, l, t }) => (
                            <div
                              key={key}
                              onPointerDown={handleResizeStart(key)}
                              className={`absolute h-5 w-5 sm:h-4 sm:w-4 rounded-full border-2 border-slate-700 bg-white shadow-md ${cropApplied ? 'pointer-events-none' : 'pointer-events-auto'} touch-none ${cls}`}
                              style={{
                                left: l,
                                top: t,
                                transform: 'translate(-50%, -50%)',
                                zIndex: 20,
                              }}
                              role="button"
                              aria-label={`Resize ${key} handle`}
                            />
                          ))}
                        </div>
                      )}
                      {/* Hint shown when no crop is drawn yet */}
                      {!hasCrop && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <span className="px-3 py-1.5 rounded-full text-[10px] sm:text-xs font-semibold text-white bg-black/55 backdrop-blur-sm">
                            Click &amp; drag to draw a crop box
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <Loader2 className="h-8 w-8 animate-spin text-white/80" />
                )}
              </div>

              {/* Info bar — Original + Cropped info */}
              <div className="shrink-0 relative z-10 px-3 sm:px-5 lg:px-7 pb-3 sm:pb-5">
                <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] sm:text-xs">
                  {imageDims && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-white/85">
                      <span className="opacity-70">Original:</span>
                      <span className="font-bold tabular-nums">{imageDims.w}×{imageDims.h}</span>
                      <span className="opacity-60">·</span>
                      <span className="tabular-nums">{formatBytes(originalSize)}</span>
                    </span>
                  )}
                  {hasResult && croppedDims && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/20 px-2.5 py-1 text-white">
                      <span className="opacity-80">Cropped:</span>
                      <span className="font-bold tabular-nums">{croppedDims.w}×{croppedDims.h}</span>
                      <span className="opacity-60">·</span>
                      <span className="tabular-nums">{formatBytes(croppedBytes)}</span>
                    </span>
                  )}
                  {hasResult && originalSize > 0 && croppedBytes > 0 && croppedBytes < originalSize && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 px-2.5 py-1 text-emerald-50">
                      <Zap className="h-3 w-3" />
                      <span className="opacity-90">Saved:</span>
                      <span className="font-bold tabular-nums">{Math.round((1 - croppedBytes / originalSize) * 100)}%</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* ── RIGHT PANE: settings sidebar on white bg ── */}
            <div className="md:w-[40%] xl:w-[40%] min-h-0 flex flex-col bg-background border-t md:border-t-0 md:border-l border-border/40">
              {/* Sticky header — title + Back */}
              <div className="shrink-0 border-b border-border/40 px-4 sm:px-5 py-3 flex items-center justify-between bg-background/95 backdrop-blur-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <Crop className="h-4 w-4 text-primary shrink-0" />
                  <span className="text-sm font-bold text-foreground truncate">Image Cropper</span>
                </div>
                <button
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors no-underline"
                  aria-label="Pick another image"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
              </div>

              {/* File info badge — filename + dims + size */}
              {imageName && imageDims && (
                <div className="shrink-0 px-4 sm:px-5 py-2 border-b border-border/40 bg-muted/30">
                  <div className="flex items-center gap-2 text-[10px] sm:text-xs text-muted-foreground min-w-0">
                    <FileImage className="h-3.5 w-3.5 shrink-0 text-primary/80" />
                    <span className="font-semibold text-foreground truncate" title={imageName}>
                      {imageName}
                    </span>
                    <span className="opacity-60 shrink-0">·</span>
                    <span className="tabular-nums shrink-0">{imageDims.w}×{imageDims.h}</span>
                    <span className="opacity-60 shrink-0">·</span>
                    <span className="tabular-nums shrink-0">{formatBytes(originalSize)}</span>
                  </div>
                </div>
              )}

              {/* Scrollable settings area */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-5">
                {/* ── Crop Shape toggle (2 buttons row) ── */}
                <div>
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Crop Shape</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => { setCropShape('rect'); setCropApplied(false); }}
                      title="Rectangle crop — clean rectangular cut"
                      className={`inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-[11px] font-semibold transition-all no-underline ${cropShape === 'rect' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted border border-border/40'}`}
                    >
                      <Crop className="h-3.5 w-3.5" /> Rectangle
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCropShape('circle');
                        setAspectKey('1:1'); // circle always uses 1:1; lock dropdown to it
                        setCropApplied(false);
                      }}
                      title="Circle crop — perfect round cut with transparent corners (use PNG/WebP for transparency)"
                      className={`inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-[11px] font-semibold transition-all no-underline ${cropShape === 'circle' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted border border-border/40'}`}
                    >
                      <Circle className="h-3.5 w-3.5" /> Circle
                    </button>
                  </div>
                </div>

                {/* ── Crop dimensions — always visible ── */}
                {/* Shows full image dimensions when no crop is drawn yet, so the
                    user sees the source size up-front. Typing a new value (when no
                    crop exists) initializes a fresh crop box anchored at (0, 0). */}
                {imageDims && (
                  <div className="border-t border-border/40 pt-4">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Crop Size (px)</Label>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="ic-w" className="text-xs font-semibold">Width</Label>
                        <Input
                          id="ic-w"
                          type="number"
                          min={10}
                          max={imageDims.w}
                          value={cropFrac ? Math.round(cropFrac.w * imageDims.w) : imageDims.w}
                          onChange={(e) => {
                            const w = Math.max(10, Math.min(imageDims.w, parseInt(e.target.value || '0', 10)));
                            const ratio = aspectFor(cropShape, aspectKey);
                            // Base crop = current cropFrac, or full-image default if none yet.
                            const base = cropFrac ?? { x: 0, y: 0, w: 1, h: 1 };
                            let newW = w;
                            let newH = base.h;
                            if (ratio) newH = Math.max(10, Math.round(w / ratio));
                            newH = Math.min(newH, imageDims.h);
                            const maxX = Math.max(0, imageDims.w - newW);
                            const maxY = Math.max(0, imageDims.h - newH);
                            setCropFrac({
                              x: Math.min(base.x, maxX / imageDims.w),
                              y: Math.min(base.y, maxY / imageDims.h),
                              w: newW / imageDims.w,
                              h: newH / imageDims.h,
                            });
                          }}
                          className="mt-1 text-sm h-10 tabular-nums"
                        />
                      </div>
                      <div>
                        <Label htmlFor="ic-h" className="text-xs font-semibold">Height</Label>
                        <Input
                          id="ic-h"
                          type="number"
                          min={10}
                          max={imageDims.h}
                          value={cropFrac ? Math.round(cropFrac.h * imageDims.h) : imageDims.h}
                          onChange={(e) => {
                            const h = Math.max(10, Math.min(imageDims.h, parseInt(e.target.value || '0', 10)));
                            const ratio = aspectFor(cropShape, aspectKey);
                            // Base crop = current cropFrac, or full-image default if none yet.
                            const base = cropFrac ?? { x: 0, y: 0, w: 1, h: 1 };
                            let newH = h;
                            let newW = base.w;
                            if (ratio) newW = Math.max(10, Math.round(h * ratio));
                            newW = Math.min(newW, imageDims.w);
                            const maxX = Math.max(0, imageDims.w - newW);
                            const maxY = Math.max(0, imageDims.h - newH);
                            setCropFrac({
                              x: Math.min(base.x, maxX / imageDims.w),
                              y: Math.min(base.y, maxY / imageDims.h),
                              w: newW / imageDims.w,
                              h: newH / imageDims.h,
                            });
                          }}
                          className="mt-1 text-sm h-10 tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                )}



                {/* ── Aspect Ratio dropdown ── */}
                <div>
                  <Label htmlFor="ic-aspect" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Aspect Ratio</Label>
                  <Select value={aspectKey} onValueChange={(v) => { setAspectKey(v as AspectKey); setCropApplied(false); }}>
                    <SelectTrigger id="ic-aspect" className="w-full h-10 text-sm">
                      <SelectValue placeholder="Free" />
                    </SelectTrigger>
                    <SelectContent>
                      {ASPECT_PRESETS.map((p) => {
                        const disabled = cropShape === 'circle' && p.key !== '1:1' && p.key !== 'free';
                        return (
                          <SelectItem key={p.key} value={p.key} disabled={disabled}>
                            {p.label}{disabled ? ' (square only)' : ''}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  {cropShape === 'circle' && (
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Circle crop always uses a 1:1 square box (the inscribed circle is cropped).
                    </p>
                  )}
                </div>

                {/* ── Cropped result info (compact badge, no duplicate preview) ── */}
                {hasResult && croppedDims && (
                  <div className="flex items-center justify-center gap-2 rounded-lg border border-border/40 bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
                    <span className="font-semibold text-foreground tabular-nums">{croppedDims.w}×{croppedDims.h}</span>
                    <span className="opacity-60">·</span>
                    <span className="tabular-nums">{formatBytes(croppedBytes)}</span>
                    <span className="opacity-60">·</span>
                    <span className="font-semibold">{FORMAT_LABEL[outputFormat]}</span>
                  </div>
                )}

                {/* ── Format selector — 6 buttons in a responsive grid ── */}
                <div className="border-t border-border/40 pt-4">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output Format</Label>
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
                          {FORMAT_LABEL[fmt]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Error display */}
                {cropError && (
                  <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                    {cropError}
                  </div>
                )}
                {uploadError && (
                  <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                    {uploadError}
                  </div>
                )}
              </div>

              {/* Sticky bottom — Apply Crop + Download */}
              <div className="shrink-0 border-t border-border/40 p-3 sm:p-4 bg-background/95 backdrop-blur-sm space-y-2">
                {!cropApplied ? (
                  <button
                    onClick={() => setCropApplied(true)}
                    disabled={!hasResult}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-5 py-3 bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Check className="h-4 w-4" /> Apply Crop
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCropApplied(false)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-3 bg-muted text-foreground hover:bg-muted/80 text-sm font-semibold rounded-xl active:scale-95 transition-transform"
                    >
                      <ArrowLeft className="h-4 w-4" /> Undo
                    </button>
                    <button
                      onClick={handleDownload}
                      disabled={isDownloading}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-5 py-3 bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm disabled:opacity-50"
                    >
                      {isDownloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                      Download {FORMAT_LABEL[outputFormat]}
                    </button>
                  </div>
                )}
                {!hasResult && !cropApplied && (
                  <p className="text-center text-xs text-muted-foreground">
                    Draw a crop box on the image, then click Apply Crop.
                  </p>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </ContentPageShell>
  );
}
