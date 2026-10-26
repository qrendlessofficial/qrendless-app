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
 * Layout (mirrors ImageResizerClient — task 25; premium upload design
 * applied per commits efbfdc01 + b62dd54e):
 *   - No image → premium upload dropzone + marketing sections + footer
 *     (hero + stats bar removed; upload section is the first thing users see)
 *   - Image loaded → split-view workspace:
 *       • LEFT (~60%) on indigo gradient: source image + crop overlay (8 handles
 *         + rule-of-thirds guides + dark mask) + info bar
 *       • RIGHT (~40%) on white bg: sticky header + file info badge + scrollable
 *         settings (crop shape / aspect ratio / live preview / format) + sticky
 *         Apply Crop → Undo + Download button at the bottom.
 *   - Marketing sections hidden when image loaded (zero-harm to landing SEO).
 */

import { useState, useCallback, useRef, useEffect, useDeferredValue, type PointerEvent as ReactPointerEvent } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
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
  Smartphone,
  FileDown,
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
  ChevronDown,
  FileText,
} from 'lucide-react';
import { toast } from 'sonner';
import { jsPDF } from 'jspdf';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// (MARKETING_STATS removed — hero + stats bar deleted per premium upload design)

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
        setCropError(null);
      } catch (err) {
        console.error('Live preview render failed', err);
        setCroppedDataUrl(null);
        setCroppedDims(null);
        // Don't crash — surface it so the user knows why the preview is empty
        // and can pick a smaller crop area / format instead.
        setCropError('Live preview failed to render — try a smaller crop area or another format.');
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
          // downloadDataUrl stays as the preview (2000px-capped) version —
          // tell the user the file was saved at preview quality instead.
          toast.info('Full-resolution render failed — saved the preview-quality version instead.');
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

  // ── Mobile-only settings drawer — same-to-same pattern as ImageToolShell
  // (Settings pill → right drawer slides in; ✕ button or backdrop tap closes).
  // Desktop (md+) is untouched: all drawer CSS is scoped to max-width: 767px.
  const [settingsOpen, setSettingsOpen] = useState(false);
  const drawerRootRef = useRef<HTMLElement | null>(null);
  const drawerBackdropRef = useRef<HTMLDivElement | null>(null);
  const drawerCloseRef = useRef<HTMLButtonElement | null>(null);
  // Instant drawer response: flip the drawer DOM synchronously in the tap
  // frame. React's async commit must never delay the first animation frame.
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
    // Close the mobile settings drawer so the next upload starts fresh
    // (the drawer DOM unmounts with the workspace, but the flag persists).
    setSettingsOpen(false);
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
        {/* ═══════════════════════════════════════════════════════════════════
            CONDITIONAL: upload + marketing  OR  split-view workspace
            (Hero + Stats Bar sections removed per premium upload design —
             upload section with 'Crop Your Image Now' title is now the first
             thing users see, matching ImageResizerClient.tsx commits efbfdc01
             + b62dd54e)
            ═══════════════════════════════════════════════════════════════════ */}
        {!hasImage ? (
          <>
            {/* SECTION 3A: PREMIUM UPLOAD DROPZONE (custom SVG icon + clean border) */}
            <section id="tool" className="bg-background scroll-mt-14">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10">
                <div className="text-center max-w-2xl mx-auto mb-4 sm:mb-6">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.2] mb-1 sm:mb-1.5">
                    Crop Your Image Now
                  </h1>
                  <p className="text-[13px] sm:text-sm text-muted-foreground leading-relaxed">
                    Drop your image, draw a crop box, download. 100% in your browser.
                  </p>
                </div>

                <div className="max-w-3xl mx-auto">
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                    className={`group relative cursor-pointer rounded-2xl border-2 transition-all p-8 sm:p-14 text-center bg-white dark:bg-background shadow-sm hover:shadow-lg ${isDragOver ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-border hover:border-primary/50'}`}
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

                    {/* Premium custom image icon (self-contained SVG with blue circle bg) */}
                    <div className={`inline-flex items-center justify-center mb-4 transition-transform group-hover:scale-105 ${isDragOver ? 'scale-110' : ''}`}>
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
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-foreground mb-1.5">
                      {isDragOver ? 'Drop your image here' : 'Click to upload, or drag & drop'}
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

                    {uploadError && (
                      <div className="mt-4 inline-block text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-1.5">
                        {uploadError}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Demo image section — same canonical position as ImageToolShell
                tools (right after the upload/tool section, before Features) */}
            <ToolDemoImage
              src="/images/image-tools/image-cropper.webp"
              alt="Free online image cropper illustration showing a photo with dashed crop selection rectangle and corner crop marks"
              ariaLabel="image-cropper illustration"
              eager={false}
            />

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

            {/* ═══════════════════════════════════════════════════════════════════
                SECTION 7.5: A-TO-Z GUIDE (long-form SEO content)
                ═══════════════════════════════════════════════════════════════════ */}
            <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to image cropping">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="max-w-4xl mx-auto">
                  <div className="text-center mb-5 sm:mb-8">
                    <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                      Complete Guide
                    </div>
                    <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                      Image Cropper: The Complete A-to-Z Guide
                    </h2>
                    <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                      Everything you need to know about cropping images — aspect ratios, crop shapes, the 8-handle crop box, and how to fit any photo to any platform.
                    </p>
                  </div>

                  <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                    <h3>What Is an Image Cropper?</h3>
                    <p>
                      An <strong>image cropper</strong> is a tool that lets you cut out a rectangular (or
                      sometimes circular) region of a photo and discard the rest. Instead of shrinking the
                      whole image like a resizer does, a cropper keeps every pixel at full resolution but
                      trims away the borders, the empty space, or the parts you do not want. The result is
                      a smaller image in <em>dimensions</em>, but the pixels that remain are just as sharp
                      as the original.
                    </p>
                    <p>
                      Think of it as a pair of scissors for digital photos. You draw a box over the part you
                      want to keep, click a button, and the tool hands you back a new image containing only
                      what was inside that box. Nothing is uploaded. Nothing is sent to a server. Everything
                      happens inside your browser on the HTML5 canvas.
                    </p>

                    <h3>Why Use Our Free Image Cropper?</h3>
                    <p>Here are five reasons people pick our tool:</p>
                    <ul>
                      <li>
                        <strong>8-handle crop box.</strong> The crop rectangle has 8 drag handles — 4 corners
                        plus 4 edges. Grab any handle to resize the crop from any side or any corner. Grab the
                        middle of the box to drag the whole crop to a new spot. The crop box snaps to the
                        image edges so you never crop outside the photo.
                      </li>
                      <li>
                        <strong>12 aspect ratio presets.</strong> Pick from Free, 1:1 (Instagram, Etsy,
                        Amazon), 4:5 (Instagram Portrait), 5:4 (Print), 4:3, 3:2, 16:9 (YouTube), 21:9
                        (Cinematic), 9:16 (Stories, TikTok, Reels), 3:4, 2:3 (Pinterest), or 5:7 (Blog). The
                        crop box snaps to the chosen ratio as you drag.
                      </li>
                      <li>
                        <strong>Rectangle or circle crop.</strong> Pick a rectangular crop for normal photos,
                        or switch to a circle crop for avatars, profile pictures, and round stickers. The
                        circle crop always uses a 1:1 square box and trims out the inscribed circle, leaving
                        transparent corners when you save as PNG.
                      </li>
                      <li>
                        <strong>Exact pixel size.</strong> Type the Width and Height in pixels into the crop
                        size inputs. The crop box resizes to that exact size, anchored at its current
                        position. Perfect when you need to <strong>crop image to specific size</strong> like
                        1080×1080 for an Instagram post or 1080×1920 for a Story.
                      </li>
                      <li>
                        <strong>100% browser-based, free, no signup, no watermark.</strong> No software to
                        install. No account to create. No watermark added to your images. Every crop happens
                        inside your browser on the HTML5 canvas. The tool is free forever.
                      </li>
                    </ul>

                    <h3>How Image Cropping Works: A Simple Explanation</h3>
                    <p>
                      Behind the screen, the tool uses the <strong>HTML5 Canvas API</strong>. When you click
                      Apply Crop, the tool does four things:
                    </p>
                    <p>
                      First, it loads the image into memory and reads its original width and height. Second,
                      it computes the crop box in pixel space — multiplying your crop fractions (which are
                      stored as 0-to-1 values) by the natural image dimensions. Third, it draws just the
                      cropped region onto a fresh canvas at full resolution. Fourth, it converts the canvas
                      back into an image file (PNG, JPG, or WebP) at the quality you picked. The result is a
                      new image file containing only the pixels inside your crop box.
                    </p>
                    <p>
                      All of this happens inside your browser. The original photo never leaves your device.
                      That means your personal photos, client work, or sensitive screenshots stay completely
                      private — perfect for material you cannot or do not want to upload to a cloud service.
                    </p>

                    <h3>Step-by-Step: Using the Image Cropper</h3>
                    <p>Follow these five steps to crop any image:</p>
                    <ol>
                      <li>
                        <strong>Upload your image.</strong> Click the drop zone and pick a file, drag a photo
                        onto the zone, or paste a screenshot from your clipboard with Ctrl/Cmd + V. The image
                        appears in the crop area on the left.
                      </li>
                      <li>
                        <strong>Pick rectangle or circle.</strong> Choose Rectangle for normal crops, or
                        Circle for round profile pictures and avatars. Circle crop always uses a 1:1 square
                        box and trims out the inscribed circle.
                      </li>
                      <li>
                        <strong>Choose an aspect ratio.</strong> Pick Free to crop to any shape, or pick a
                        preset like 1:1 for Instagram, 16:9 for YouTube thumbnails, or 9:16 for Stories and
                        Reels. The crop box snaps to the chosen ratio as you drag any of the 8 handles.
                      </li>
                      <li>
                        <strong>Draw or drag the crop box.</strong> Click and drag on the image to draw a new
                        crop box. Or grab one of the 8 handles (4 corners plus 4 edges) to resize the
                        existing box. Grab the middle of the box to move it. Type exact Width and Height in
                        pixels in the crop size inputs if you need a specific size.
                      </li>
                      <li>
                        <strong>Click Apply Crop, then Download.</strong> The Apply Crop button locks the
                        overlay so you can confirm the result in the live preview. Then pick PNG (lossless,
                        transparent), JPG (smallest, best for photos), or WebP (modern, even smaller) and
                        click Download to save the cropped image to your device.
                      </li>
                    </ol>

                    <h3>Real-World Examples of Image Cropping</h3>
                    <p>Here are three real jobs where an image cropper saves the day:</p>
                    <ul>
                      <li>
                        <strong>Instagram post from a wide landscape photo.</strong> A traveler has a
                        4000×3000 landscape shot and wants a square 1:1 Instagram post. They upload the
                        photo, pick the 1:1 aspect ratio preset, drag the 8-handle crop box to frame the
                        subject, type 1080 in the Width input (the Height auto-fills to 1080 because the
                        ratio is locked), and click Apply Crop + Download. Result: a perfect 1080×1080
                        square ready to upload.
                      </li>
                      <li>
                        <strong>YouTube thumbnail from a 16:9 video still.</strong> A creator needs a
                        1280×720 thumbnail. They upload the still, pick the 16:9 aspect ratio preset, drag
                        the crop box to capture the most interesting part of the frame, and download as JPG.
                        The thumbnail fits YouTube exactly with no black bars.
                      </li>
                      <li>
                        <strong>Round profile picture from a portrait photo.</strong> A user wants a circular
                        avatar for a forum. They upload the portrait, switch to Circle crop (which auto-locks
                        to 1:1), drag the crop box over their face, and download as PNG. The result is a
                        square PNG with a round cutout — perfect for any platform that masks avatars into
                        circles.
                      </li>
                    </ul>

                    <h3>Who Uses an Image Cropper? Industries and Roles</h3>
                    <p>Lots of people need to crop images to a specific shape or size. Here are five common groups:</p>
                    <ul>
                      <li>
                        <strong>Social media — creators and marketers.</strong> Instagram posts need 1:1,
                        Stories and Reels need 9:16, YouTube thumbnails need 16:9. A cropper with aspect
                        ratio presets lets a creator <strong>crop photo for Instagram</strong> (or any other
                        platform) exactly, in one tool, in seconds.
                      </li>
                      <li>
                        <strong>E-commerce — product photos.</strong> Online shops crop product shots to a
                        clean 1:1 or 4:3 rectangle, removing distracting background and making every product
                        in the catalog look consistent. Square crops work especially well on Etsy, Amazon,
                        and Shopify.
                      </li>
                      <li>
                        <strong>Bloggers &amp; webmasters.</strong> Bloggers crop header images to a hero
                        banner size, side images to a square, and thumbnails to a 16:9. Cropping (not just
                        resizing) lets them keep the most important part of the photo front and center.
                      </li>
                      <li>
                        <strong>Designers &amp; agencies.</strong> Designers crop source photos down to the
                        subject before placing them in a layout. Tighter crops mean smaller files, faster
                        page loads, and a tighter visual hierarchy.
                      </li>
                      <li>
                        <strong>Everyone else.</strong> Cropping a screenshot to the relevant part, trimming
                        a family photo to the faces, or cutting a pet photo down to a square for a profile
                        picture — anyone with an image to share can use a cropper.
                      </li>
                    </ul>

                    <h3>Image Cropper Glossary: Key Terms Explained</h3>
                    <p>These seven words show up a lot when people talk about image cropping. Here is what each one means:</p>
                    <dl>
                      <div>
                        <dt><strong>Crop</strong></dt>
                        <dd>To cut out a region of an image and discard the rest. Cropping keeps the
                        resolution of the remaining pixels but trims away the borders you do not want.</dd>
                      </div>
                      <div>
                        <dt><strong>Aspect Ratio</strong></dt>
                        <dd>The ratio of width to height. A 1:1 image is square (equal width and height). A
                        16:9 image is wide. Locking the aspect ratio while you drag means the crop box keeps
                        the same shape — never stretches, never squishes.</dd>
                      </div>
                      <div>
                        <dt><strong>Crop Box</strong></dt>
                        <dd>The rectangle drawn over the image showing what will be kept. Everything inside
                        the box stays in the final image. Everything outside the box (the dimmed area) gets
                        cut away.</dd>
                      </div>
                      <div>
                        <dt><strong>Handle</strong></dt>
                        <dd>One of the 8 small squares on the corners and edges of the crop box. Drag a
                        corner handle to resize two sides at once. Drag an edge handle to resize one side.
                        Drag the middle of the box to move the whole crop.</dd>
                      </div>
                      <div>
                        <dt><strong>Crop Shape</strong></dt>
                        <dd>Rectangle (the default) or Circle. A circle crop uses a 1:1 square box and trims
                        out the inscribed circle, so the saved image is a square PNG with the corners
                        transparent.</dd>
                      </div>
                      <div>
                        <dt><strong>Crop Overlay</strong></dt>
                        <dd>The shaded layer over the image showing the parts that will be cut away. The
                        dimmed area is discarded; the bright area inside the crop box is kept.</dd>
                      </div>
                      <div>
                        <dt><strong>Canvas API</strong></dt>
                        <dd>A built-in browser feature that lets JavaScript draw on a rectangle. We use it to
                        copy just the cropped region of the source image at full resolution, then save the
                        canvas back as a new image file.</dd>
                      </div>
                    </dl>

                    <h3>Tips for Getting the Best Results</h3>
                    <p>Follow these five tips and your cropped images will look sharp and load fast:</p>
                    <ul>
                      <li>
                        <strong>Lock the aspect ratio for the platform.</strong> If you are cropping for
                        Instagram, pick 1:1 before you drag. If you are cropping for YouTube, pick 16:9.
                        Locked ratio means the crop box never stretches your subject out of shape.
                      </li>
                      <li>
                        <strong>Use the rule of thirds.</strong> Place the most important part of the photo
                        on one of the lines that divide the crop box into thirds (or at one of the four
                        intersections). The eye finds these compositions more pleasing than centered
                        subjects.
                      </li>
                      <li>
                        <strong>Type exact pixels when you need a specific size.</strong> The Width and
                        Height inputs let you hit exact numbers like 1080×1080. When an aspect ratio is
                        locked, typing one value fills in the other automatically — so 1080 width becomes
                        1080 height at 1:1.
                      </li>
                      <li>
                        <strong>Pick PNG for circle crops.</strong> Circle crops need a transparent
                        background in the corners, which only PNG supports. JPG does not support
                        transparency — saving a circle crop as JPG will fill the corners with white. PNG is
                        the only correct choice for circles.
                      </li>
                      <li>
                        <strong>Always check the live preview before downloading.</strong> The Apply Crop
                        button locks the overlay so you can see the exact result in the preview pane. If the
                        crop looks off, click Undo and adjust the box — much faster than downloading and
                        re-doing it later.
                      </li>
                    </ul>

                    <h3>Common Mistakes to Avoid</h3>
                    <p>These four mistakes cause most crop problems:</p>
                    <ul>
                      <li>
                        <strong>Cropping without locking the aspect ratio.</strong> If you draw a free crop
                        for an Instagram post, the box will not be square. The result will get stretched or
                        letterboxed when uploaded. Always pick the 1:1 (or other platform) preset before
                        you crop.
                      </li>
                      <li>
                        <strong>Saving a circle crop as JPG.</strong> JPG does not support transparency.
                        The transparent corners of a circle crop will fill with solid white. Pick PNG
                        instead — it is the only format that supports the transparent corners a circle crop
                        needs.
                      </li>
                      <li>
                        <strong>Cropping too tight on the subject.</strong> If the crop box touches the
                        subject on every side, the result feels cramped. Leave a little breathing room
                        around faces, products, and text so the eye has space to rest.
                      </li>
                      <li>
                        <strong>Forgetting that cropping cannot add detail.</strong> If you crop a 400×300
                        region out of a photo, that region is 400×300 — typing 2000 in the Width input
                        cannot add detail that was not in the original. Crop first, then if you need a
                        bigger file use a separate upscaler.
                      </li>
                    </ul>

                    <h3>Image Cropper vs Other Tools</h3>
                    <p>
                      A <strong>resizer</strong> shrinks or grows the whole image to new dimensions. Every
                      pixel stays in the photo — it just gets smaller or larger. Use a resizer when the whole
                      photo is good and you only need a smaller file or different dimensions.
                    </p>
                    <p>
                      An <strong>image cropper</strong> cuts out a region and discards the rest. The kept
                      pixels stay at full resolution — they are not stretched or shrunk. Use a cropper when
                      the photo has distracting borders, an off-center subject, or you need to fit a specific
                      aspect ratio for a platform. Most people use both: crop first to frame the subject,
                      then resize to hit a target file size. The cropper handles framing; the resizer handles
                      weight.
                    </p>

                    <h3>Ready to Crop Your Image?</h3>
                    <p>
                      You now know what an image cropper is, how it works, who uses it, and what mistakes to
                      avoid. The next step is to try it yourself. Open the tool above, drop your image onto
                      the upload zone, pick rectangle or circle, choose an aspect ratio preset (or type exact
                      pixel dimensions), drag the 8-handle crop box to frame your subject, and click Apply
                      Crop. Then pick PNG, JPG, or WebP and click Download. In a few seconds you will have a
                      perfectly cropped image, ready to share. It is free, private, and runs fully inside
                      your browser.
                    </p>
                    <p>
                      <a href="#tool">Jump back to the image cropper above ↑</a>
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
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="max-w-3xl mx-auto">
                  <div className="text-center mb-5 sm:mb-8">
                    <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                    <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                      Frequently Asked Questions
                    </h2>
                    <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                      Everything you need to know about the image cropper.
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
                  {' · '}
                  <a href="/image-combiner/" className="text-white/80 underline underline-offset-2 hover:text-white">
                    Image Combiner
                  </a>
                  {' · '}
                  <a href="/image-color-picker/" className="text-white/80 underline underline-offset-2 hover:text-white">
                    Color Picker
                  </a>
                  {' · '}
                  <a href="/image-collage/" className="text-white/80 underline underline-offset-2 hover:text-white">
                    Image Collage
                  </a>
                  {' · '}
                  <a href="/image-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">
                    Image Watermark
                  </a>
                  {' · '}
                  <a href="/image-border/" className="text-white/80 underline underline-offset-2 hover:text-white">
                    Image Border
                  </a>
                  {' · '}
                  <a href="/image-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">
                    Image Splitter
                  </a>
                  {' · '}
                  <a href="/image-exif-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">
                    EXIF Viewer
                  </a>
                  {' · '}
                  <a href="/image-exif-remover/" className="text-white/80 underline underline-offset-2 hover:text-white">
                    EXIF Remover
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
          <section ref={drawerRootRef} id="tool" className={'img-settings-root flex-1 min-h-0 flex flex-col md:flex-row bg-background' + (settingsOpen ? ' drawer-open' : '')}>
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
            {/* ── Mobile-only workspace header — tool name + Back, same-to-same
                position as every other image tool. Desktop (md+) is untouched:
                name/Back already live in the settings sidebar. ── */}
            <div className="shrink-0 md:hidden border-b border-border/40 px-3 py-2 flex items-center justify-between bg-background">
              <div className="flex items-center gap-1.5 min-w-0">
                <Crop className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <span className="text-xs font-bold text-foreground truncate">Image Cropper</span>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors no-underline shrink-0"
                aria-label="Pick another image"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back
              </button>
            </div>
            {/* ── LEFT PANE: source image + crop overlay on gradient bg ── */}
            <div
              className="flex-1 md:min-h-0 flex flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to"
              style={{ minHeight: '60vh' }}
            >
              {/* Decorative blobs */}
              <div className="pointer-events-none absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
              <div className="pointer-events-none absolute bottom-0 right-0 w-48 h-48 rounded-full bg-white/5 blur-3xl" aria-hidden="true" />

              {/* Preview area — flexes to fill */}
              <div className="flex-1 min-h-0 flex items-center justify-center p-1.5 sm:p-5 lg:p-7 relative z-10">
                {imageSrc && imageDims ? (
                  <div className="relative inline-block max-w-full" style={{ lineHeight: 0 }}>
                    <img
                      ref={imgRef}
                      src={imageSrc}
                      alt={imageName || 'Source image to crop — drag to draw crop box'}
                      onLoad={handleImgLoad}
                      className="block max-w-full max-h-[60vh] md:max-h-[72vh] w-auto h-auto shadow-2xl ring-1 ring-black/10"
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
                      {/* Dim overlays OUTSIDE the crop box but INSIDE the image —
                          same-to-same as the Image Resizer's CropOverlay: four
                          positioned divs instead of a 9999px box-shadow, so the
                          workspace pane keeps the standard bright gradient used
                          by every other image tool (no dark-navy spill). */}
                      {hasCrop && cropFrac && (
                        <>
                          <div
                            className={`absolute bg-black/50 pointer-events-none ${cropApplied ? 'opacity-60' : ''}`}
                            style={{ left: 0, top: 0, right: 0, height: `${cropFrac.y * 100}%` }}
                          />
                          <div
                            className={`absolute bg-black/50 pointer-events-none ${cropApplied ? 'opacity-60' : ''}`}
                            style={{ left: 0, top: `${(cropFrac.y + cropFrac.h) * 100}%`, right: 0, bottom: 0 }}
                          />
                          <div
                            className={`absolute bg-black/50 pointer-events-none ${cropApplied ? 'opacity-60' : ''}`}
                            style={{ left: 0, top: `${cropFrac.y * 100}%`, width: `${cropFrac.x * 100}%`, height: `${cropFrac.h * 100}%` }}
                          />
                          <div
                            className={`absolute bg-black/50 pointer-events-none ${cropApplied ? 'opacity-60' : ''}`}
                            style={{ left: `${(cropFrac.x + cropFrac.w) * 100}%`, top: `${cropFrac.y * 100}%`, right: 0, height: `${cropFrac.h * 100}%` }}
                          />
                        </>
                      )}
                      {/* Crop rect border + guides + handles */}
                      {hasCrop && cropFrac && (
                        <div
                          className={`absolute pointer-events-none ${cropApplied ? 'opacity-60' : ''}`}
                          style={{
                            left: `${cropFrac.x * 100}%`,
                            top: `${cropFrac.y * 100}%`,
                            width: `${cropFrac.w * 100}%`,
                            height: `${cropFrac.h * 100}%`,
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

              {/* Mobile-only quick actions — bottom of the main image. Mirrors
                  the sidebar's primary flow: Apply Crop until applied, then
                  Undo + Download. Desktop (md+) untouched. */}
              <div
                className="shrink-0 relative z-10 px-4 pt-1 md:hidden"
                style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
              >
                {!cropApplied ? (
                  <button
                    type="button"
                    onClick={() => setCropApplied(true)}
                    disabled={!hasResult}
                    className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-white text-slate-900 text-sm font-bold shadow-lg active:scale-[0.98] transition-transform disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
                    aria-label="Apply the crop"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" /> Apply Crop
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setCropApplied(false)}
                      className="inline-flex h-11 items-center justify-center gap-1.5 px-3 rounded-xl bg-white/90 text-slate-900 text-sm font-bold shadow-lg active:scale-[0.98] transition-transform"
                      aria-label="Undo the crop"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Undo
                    </button>
                    <button
                      type="button"
                      onClick={handleDownload}
                      disabled={isDownloading}
                      className="flex-1 h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-white text-slate-900 text-sm font-bold shadow-lg active:scale-[0.98] transition-transform disabled:opacity-50"
                      aria-label="Download the cropped image"
                    >
                      {isDownloading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
                      Download {FORMAT_LABEL[outputFormat]}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* ── RIGHT PANE: settings sidebar on white bg — becomes a
                tap-to-open / tap-to-close right drawer on mobile (same-to-same
                as ImageToolShell tools, see scoped style above) ── */}
            <div className="img-settings-pane md:w-[40%] xl:w-[40%] min-h-0 flex flex-col bg-background border-t-0 md:border-t-0 md:border-l border-border/40 rounded-none md:rounded-none shadow-2xl md:shadow-none relative z-10 md:z-auto">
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
              <div className="img-settings-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5 space-y-3 sm:space-y-5">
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
      </div>
    </ContentPageShell>
  );
}
