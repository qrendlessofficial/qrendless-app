'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
/**
 * PDF Crop Tool — visual drag-to-crop (same-to-same as Image Cropper) + per-page crops
 * ─────────────────────────────────────────────────────────────────────────────
 * After upload, the workspace mirrors the Image Cropper's split view:
 *   LEFT (~65%) on the brand gradient: the current page rendered at full size
 *     with an 8-handle crop overlay (4 corners + 4 edges), dark mask outside
 *     the box, and rule-of-thirds guides inside.
 *   RIGHT (~35%) on white: sticky header + file badge + Crop Size W/H inputs
 *     (in points), the PAGE SLIDER (1-by-1 navigation with prev/next + range
 *     slider) right under them, Aspect Ratio dropdown, Apply-to (all /
 *     specific pages), and
 *     a sticky "Crop PDF" action button.
 *
 * Per-page crops: every page can hold its OWN crop box. "All pages" applies the
 * crop you are viewing to every page (unchanged). "Specific pages" applies each
 * page's OWN crop — slide through the pages and draw on each one; pages without
 * their own crop fall back to the current crop when a range is typed, or are
 * skipped when the range is left empty.
 *
 * PAGE BOX: the drawn rectangle can be written to ANY of the five PDF page
 * boxes — CropBox (default, what every viewer displays), TrimBox / BleedBox /
 * ArtBox (print-production boxes) or MediaBox (the physical page size). The
 * chosen box is set with pdf-lib's setter, and the saved file is then re-opened
 * and every target page's box is READ BACK and compared against the requested
 * rect — no silent failures.
 *
 * The crop is stored as a fraction (0..1) of the displayed page. On "Crop PDF",
 * each page's fraction is converted to box coordinates using that page's
 * MediaBox + /Rotate (rotation-aware mapping). 100% browser-based — the PDF
 * never leaves the device.
 *
 * Zero-harm: only this file changed. Hero, upload dropzone, marketing sections,
 * A-to-Z guide, related tools, and footer are preserved verbatim.
 */

import { useState, useCallback, useRef, useEffect, type PointerEvent as ReactPointerEvent } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  Crop,
  Download,
  Loader2,
  Settings2,
  Zap,
  Shield,
  Globe,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  FileDown,
  Eye,
  Smartphone,
  Boxes,
  RotateCw,
  FileText,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("4-Side Crop", "100% Browser-Based", "No Sign-up Needed",
// "Permanent Crop") were removed across Tasks 31 + 34. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Visual Cropping', desc: 'Drag 8 handles to draw the crop box right on the page. Slide 1-by-1 through pages and give each one its own crop. Click Crop PDF — pdf-lib sets every crop box in seconds.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib does all the cropping inside your browser. No uploads, no tracking, no server copy.', color: 'from-primary to-primary' },
  { icon: Crop, title: 'Drag, Type, or Snap', desc: 'Drag handles to crop visually, type exact width & height in points, or snap to an aspect ratio (1:1, 16:9, A4…). Crop all pages, or slide 1-by-1 and crop each page its own way.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Crop PDFs on the go.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Trim White Space', desc: 'PDFs with extra margins around the text look messy. Drag the crop box to trim the white space so the content fills the page.' },
  { icon: Eye, name: 'Hide Borders', desc: 'Remove page headers, footers, or watermarks by cropping the top or bottom of each page. The hidden area stays in the file but is not shown.' },
  { icon: Smartphone, name: 'Mobile Reading', desc: 'Crop wide PDFs to a narrower column so they fit a phone screen better. Get a cleaner reading experience on mobile.' },
  { icon: Boxes, name: 'Print Booklets', desc: 'Trim PDF pages to a target size before printing booklets or leaflets. Get the exact page size you need for your printer.' },
  { icon: FileDown, name: 'Slide Decks', desc: 'Crop PDF pages to fit slide dimensions. Drop the cropped PDF into a slide as a clean, full-bleed picture.' },
  { icon: Crop, name: 'Focus Content', desc: 'Crop to a specific zone of a large page to highlight a chart, table, or diagram. Get just the part you need.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. Any page count works. Your file stays on your device.' },
  { icon: Settings2, title: '2. Drag to Crop', desc: 'Pages render at full size with a slider to move 1-by-1. Drag the 8 handles to draw each page\'s crop box, type exact width & height in points, or snap to an aspect ratio. Pick "all pages" or "specific pages".' },
  { icon: FileDown, title: '3. Crop and Download', desc: 'Click "Crop PDF". The new file is built on your device using pdf-lib — every page gets its own crop box. Click "Download" to save it.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF crop tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Crop one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF crop tool work?', a: 'The tool loads your PDF inside your browser using pdf-lib and renders the pages with pdf.js. You slide through the pages 1-by-1 and drag 8 handles to draw a crop box right on each page (or type exact width and height in points, or snap to an aspect ratio). You pick which of the five PDF page boxes receives the rectangle — CropBox, TrimBox, BleedBox, ArtBox or MediaBox — then click Crop PDF. The tool sets the chosen box on every target page, re-opens the saved file and verifies every box landed exactly where you drew it, then offers the download. Nothing is sent to a server.' },
  { q: 'Can I give each page a different crop?', a: 'Yes. Use the slider in the sidebar to move from page to page. Whatever crop you draw is stored for THAT page — slide back and forth and each page remembers its own box. Pick "Specific pages" and leave the range empty to crop exactly the pages you drew on, or pick "All pages" to apply the crop you are viewing to every page.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All cropping happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'What is the difference between CropBox, TrimBox, BleedBox, ArtBox and MediaBox?', a: 'CropBox is the visible page area — every PDF viewer displays it, so cropping the CropBox shows immediately. MediaBox is the physical page size; changing it resizes the real page. TrimBox, BleedBox and ArtBox are print-production boxes: print shops and layout apps read them (final trim size, bleed area, artwork boundary), but viewers keep displaying the CropBox, so setting them does not change what you see on screen. This tool writes the box you pick accurately and verifies it inside the saved file before you download.' },
  { q: 'Can I type exact crop dimensions?', a: 'Yes. The Crop Size panel shows Width and Height in points (1 point = 1/72 inch). Type a value and the crop box updates instantly. You can also drag the 8 handles, or pick an aspect ratio preset (1:1, 4:3, 16:9, A4, Letter, and more) to snap the box to that ratio.' },
  { q: 'Can I crop only some pages?', a: 'Yes. Pick "Specific pages" and either slide to each page and draw its own crop, or type a list like "1, 3, 5-7". Page numbers start at 1. Commas list single pages and dashes give a range. Every page you list gets the crop applied. The rest keep their original size.' },
  { q: 'Is the crop permanent?', a: 'Yes. The crop is saved inside the PDF file itself using pdf-lib. When you download the new PDF and open it in any PDF viewer, the pages will be cropped. The change is permanent — you do not need to re-crop every time you open the file.' },
  { q: 'Does cropping delete the cropped-out content?', a: 'No. Cropping only changes the crop box — the visible area of each page. The original content is still inside the PDF, just hidden from view. To remove the hidden content fully (and reduce file size), use the PDF Compressor tool after cropping. Some advanced viewers may show the hidden area if the user disables the crop box.' },
  { q: 'What if I crop too much and cut off important content?', a: 'Just upload the original PDF again and draw a bigger crop box. The tool always works on the original file you upload, so you can start over any time. It never modifies the file you pick — it builds a new cropped copy and lets you download that.' },
];

// ─── Crop math helpers (ported from Image Cropper — fraction-space drag) ──────
interface CropFrac { x: number; y: number; w: number; h: number }
interface Dims { w: number; h: number }

type AspectKey = 'free' | '1:1' | '4:3' | '3:2' | '16:9' | '9:16' | '3:4' | '2:3' | 'a4' | 'letter';

const ASPECT_PRESETS: { key: AspectKey; label: string; ratio: number | null }[] = [
  { key: 'free', label: 'Free — Custom', ratio: null },
  { key: '1:1', label: '1:1 — Square', ratio: 1 },
  { key: '4:3', label: '4:3 — Photos', ratio: 4 / 3 },
  { key: '3:2', label: '3:2 — DSLR', ratio: 3 / 2 },
  { key: '16:9', label: '16:9 — Widescreen', ratio: 16 / 9 },
  { key: '9:16', label: '9:16 — Portrait', ratio: 9 / 16 },
  { key: '3:4', label: '3:4 — Portrait', ratio: 3 / 4 },
  { key: '2:3', label: '2:3 — Portrait', ratio: 2 / 3 },
  { key: 'a4', label: 'A4 — 1:√2 (210×297mm)', ratio: 1 / Math.SQRT2 },
  { key: 'letter', label: 'Letter — 8.5×11in', ratio: 8.5 / 11 },
];

function aspectFor(key: AspectKey): number | null {
  const preset = ASPECT_PRESETS.find((p) => p.key === key);
  return preset ? preset.ratio : null;
}

// Drag modes for the crop overlay. 'draw' creates a new box, 'move' shifts it,
// 'resize-*' drags one of the 8 corner / edge handles.
type DragMode =
  | 'draw'
  | 'move'
  | 'resize-tl' | 'resize-tr' | 'resize-bl' | 'resize-br'
  | 'resize-t' | 'resize-r' | 'resize-b' | 'resize-l';

// Snap a raw drag bounding box to the requested aspect ratio, clamped to [0..1].
// `aspect` is in PIXEL space (w_px / h_px); converted to fraction space using the
// page image's natural dimensions so "1:1" gives a square pixel crop.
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
    const fracAspect = aspect * (imgH / imgW);
    const wFromH = h * fracAspect;
    const hFromW = w / fracAspect;
    if (wFromH <= w) { w = wFromH; } else { h = hFromW; }
    if (x1 + w > 1) { w = 1 - x1; h = w / fracAspect; }
    if (y1 + h > 1) { h = 1 - y1; w = h * fracAspect; }
  }
  return { x: x1, y: y1, w: Math.max(0, w), h: Math.max(0, h) };
}

// Apply a resize drag to an existing crop rectangle (fraction space).
// Corners drive both axes; edges drive one. Aspect-locked resizes anchor the
// opposite edge/corner and clamp to image bounds.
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
  if (compass.includes('w')) { w = start.w - dx; x = start.x + dx; }
  if (compass.includes('e')) { w = start.w + dx; }
  if (compass.includes('n')) { h = start.h - dy; y = start.y + dy; }
  if (compass.includes('s')) { h = start.h + dy; }
  if (fracAspect !== null && fracAspect > 0) {
    const isHoriz = compass === 'e' || compass === 'w' ||
      compass === 'ne' || compass === 'nw' || compass === 'se' || compass === 'sw';
    const isVert = compass === 'n' || compass === 's' ||
      compass === 'ne' || compass === 'nw' || compass === 'se' || compass === 'sw';
    if (isHoriz && (!isVert || Math.abs(dx) >= Math.abs(dy))) {
      h = w / fracAspect;
    } else {
      w = h * fracAspect;
    }
    if (compass === 'e' || compass === 'w') {
      y = start.y + (start.h - h) / 2;
    } else if (compass === 'n' || compass === 's') {
      x = start.x + (start.w - w) / 2;
    } else if (compass === 'nw') {
      x = (start.x + start.w) - w; y = (start.y + start.h) - h;
    } else if (compass === 'ne') {
      y = (start.y + start.h) - h;
    } else if (compass === 'sw') {
      x = (start.x + start.w) - w;
    }
  }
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
  if (x < 0) { w += x; x = 0; if (fracAspect) h = w / fracAspect; }
  if (y < 0) { h += y; y = 0; if (fracAspect) w = h * fracAspect; }
  if (x + w > 1) { w = 1 - x; if (fracAspect) h = w / fracAspect; }
  if (y + h > 1) { h = 1 - y; if (fracAspect) w = h * fracAspect; }
  w = Math.max(MIN, Math.min(1, w));
  h = Math.max(MIN, Math.min(1, h));
  x = Math.max(0, Math.min(1 - w, x));
  y = Math.max(0, Math.min(1 - h, y));
  return { x, y, w, h };
}

// Convert a crop fraction (top-left origin, 0..1 of the DISPLAYED page) into a
// PDF CropBox {x, y, width, height} in MediaBox coordinates, accounting for the
// page's /Rotate (0/90/180/270 CW). pdf.js renders with /Rotate applied, so the
// displayed image orientation matches what viewers show; this maps the drawn
// fraction back into the unrotated MediaBox space pdf-lib expects.
function cropFracToBox(
  f: CropFrac,
  mb: { x: number; y: number; width: number; height: number },
  rot: number,
): { x: number; y: number; width: number; height: number } {
  const W = mb.width, H = mb.height;
  const r = ((rot % 360) + 360) % 360;
  if (r === 90) {
    return { x: mb.x + f.y * W, y: mb.y + f.x * H, width: f.h * W, height: f.w * H };
  }
  if (r === 180) {
    return { x: mb.x + (1 - f.x - f.w) * W, y: mb.y + f.y * H, width: f.w * W, height: f.h * H };
  }
  if (r === 270) {
    return { x: mb.x + (1 - f.y - f.h) * W, y: mb.y + (1 - f.x - f.w) * H, width: f.h * W, height: f.w * H };
  }
  // 0° (default): image top-left origin → PDF bottom-left origin
  return { x: mb.x + f.x * W, y: mb.y + (1 - f.y - f.h) * H, width: f.w * W, height: f.h * H };
}

function isUsableCrop(c: CropFrac | null | undefined): c is CropFrac {
  return !!c && c.w > 0.005 && c.h > 0.005;
}

// Default crop box: 85% centered, shaped to the aspect ratio when locked.
function defaultCropFrac(dims: Dims, key: AspectKey): CropFrac {
  const ar = aspectFor(key);
  const imgAr = dims.w / dims.h;
  let fw: number, fh: number;
  if (ar !== null) {
    fw = Math.min(0.85, 0.85 * ar / imgAr);
    fh = fw * imgAr / ar;
  } else {
    fw = 0.85;
    fh = 0.85;
  }
  return { x: (1 - fw) / 2, y: (1 - fh) / 2, w: fw, h: fh };
}

// Rendered-page cache limit (LRU): sliding through a 1000-page PDF must never
// accumulate 1000 PNG blobs — 40 pages is plenty for 1-by-1 back/forth movement.
const PAGE_CACHE_LIMIT = 40;

// The Page Dimensions grid renders at most this many cards (with an honest
// note) so a 1000-page PDF never mounts 1000 live DOM cards and lags on every
// crop change. Targeting beyond the preview still works via Specific pages.
const DIMS_PREVIEW_MAX = 60;

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function clampNumber(v: number, min: number, max: number): number {
  if (isNaN(v) || v < min) return min;
  if (v > max) return max;
  return v;
}

// ─── Page box kinds ───
// What each of the five PDF page boxes does, in plain words. Shown under the
// selector so the user always knows exactly what the chosen box will do.
const BOX_EXPLAINERS: Record<'crop' | 'trim' | 'bleed' | 'art' | 'media', string> = {
  crop: 'CropBox — the visible page area. Every PDF viewer displays it, so this crop shows immediately in any reader.',
  trim: 'TrimBox — the final trim size print shops use. Saved in the PDF, but viewers keep displaying the CropBox, so the page looks unchanged on screen.',
  bleed: 'BleedBox — the extra print-bleed area beyond the trim. Saved in the PDF; viewers keep displaying the CropBox.',
  art: 'ArtBox — the artwork boundary used by layout and design apps. Saved in the PDF; viewers keep displaying the CropBox.',
  media: 'MediaBox — the physical page size. This resizes the page itself; the CropBox is kept inside it so every viewer shows the new size.',
};

const BOX_KINDS: Array<{ id: 'crop' | 'trim' | 'bleed' | 'art' | 'media'; label: string }> = [
  { id: 'crop', label: 'CropBox' },
  { id: 'trim', label: 'TrimBox' },
  { id: 'bleed', label: 'BleedBox' },
  { id: 'art', label: 'ArtBox' },
  { id: 'media', label: 'MediaBox' },
];

type ApplyMode = 'all' | 'specific';

interface PageDims {
  pageNumber: number;
  width: number;
  height: number;
  rotation: number;
  willCrop: boolean;
  newWidth: number;
  newHeight: number;
}

// Parse a page range string like "1, 3, 5-7" into a Set of 1-based page numbers.
function parsePageRange(input: string, total: number): Set<number> {
  const result = new Set<number>();
  if (!input.trim()) return result;
  const parts = input.split(',');
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const dash = trimmed.indexOf('-');
    if (dash >= 0) {
      const aStr = trimmed.slice(0, dash).trim();
      const bStr = trimmed.slice(dash + 1).trim();
      const a = parseInt(aStr, 10);
      const b = parseInt(bStr, 10);
      if (!isNaN(a) && !isNaN(b)) {
        const lo = Math.max(1, Math.min(a, b));
        const hi = Math.min(total, Math.max(a, b));
        for (let i = lo; i <= hi; i++) result.add(i);
      }
    } else {
      const n = parseInt(trimmed, 10);
      if (!isNaN(n) && n >= 1 && n <= total) result.add(n);
    }
  }
  return result;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfCropClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [pageDims, setPageDims] = useState<PageDims[]>([]);
  // Current page (1-based) — the slider navigates the PDF 1-by-1
  const [pageNum, setPageNum] = useState<number>(1);
  // Per-page crops: each page keeps its OWN crop box (fraction of its display)
  const [pageCrops, setPageCrops] = useState<Record<number, CropFrac>>({});
  // Current page render (the page the user is viewing / cropping)
  const [pageImageUrl, setPageImageUrl] = useState<string | null>(null);
  const [pageImageDims, setPageImageDims] = useState<Dims | null>(null);
  const [docReady, setDocReady] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);

  // Crop of the CURRENT page (derived from the per-page store)
  const cropFrac = pageCrops[pageNum] ?? null;
  const [aspectKey, setAspectKey] = useState<AspectKey>('free');
  const [isDragging, setIsDragging] = useState(false);

  // Page selection + processing
  const [applyMode, setApplyMode] = useState<ApplyMode>('all');
  const [pageRange, setPageRange] = useState<string>('');
  // Which page box to set with the drawn rectangle: CropBox by default (what
  // every viewer displays); also TrimBox, BleedBox, ArtBox and MediaBox.
  const [boxKind, setBoxKind] = useState<'crop' | 'trim' | 'bleed' | 'art' | 'media'>('crop');
  // What the last successful run wrote — shown in the result card so the
  // outcome is explicit ("TrimBox set on 12 pages — verified"), never silent.
  const [resultInfo, setResultInfo] = useState<{ boxLabel: string; applied: number } | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [pdfSize, setPdfSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);

  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'block';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'inline-flex';
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'none';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'none';
    setSettingsOpen(false);
  };

  // Refs
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pdfBlobUrlRef = useRef<string | null>(null);
  const pageImageUrlRef = useRef<string | null>(null);
  const srcBytesRef = useRef<ArrayBuffer | null>(null);
  // pdf.js document kept open for fast 1-by-1 page rendering
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfjsDocRef = useRef<any>(null);
  // Rendered page cache: page number → image URL + pixel dims
  const pageCacheRef = useRef<Map<number, { url: string; dims: Dims }>>(new Map());
  // Whether the initial default crop (for page 1) has been placed
  const initialCropDoneRef = useRef(false);
  const dragModeRef = useRef<DragMode | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const dragStartCropRef = useRef<CropFrac | null>(null);

  useEffect(() => { pdfBlobUrlRef.current = pdfBlobUrl; }, [pdfBlobUrl]);
  useEffect(() => { pageImageUrlRef.current = pageImageUrl; }, [pageImageUrl]);

  // Release every cached page URL + the open pdf.js document
  const clearPageCache = useCallback(() => {
    pageCacheRef.current.forEach((r) => { if (r.url.startsWith('blob:')) URL.revokeObjectURL(r.url); });
    pageCacheRef.current.clear();
    if (pdfjsDocRef.current) {
      try { pdfjsDocRef.current.destroy(); } catch { /* ignore */ }
      pdfjsDocRef.current = null;
    }
  }, []);

  useEffect(() => {
    const cache = pageCacheRef.current;
    const docSlot = pdfjsDocRef;
    return () => {
      if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
      if (pageImageUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pageImageUrlRef.current);
      cache.forEach((r) => { if (r.url.startsWith('blob:')) URL.revokeObjectURL(r.url); });
      cache.clear();
      if (docSlot.current) {
        try { docSlot.current.destroy(); } catch { /* ignore */ }
        docSlot.current = null;
      }
    };
  }, []);

  // Auto-close the mobile settings drawer whenever the workspace leaves
  useEffect(() => {
    if (!pdfFile || pdfBlobUrl) setSettingsOpen(false);
  }, [pdfFile, pdfBlobUrl]);

  // Derived display state
  const hasPage = !!pageImageUrl && !!pageImageDims;
  const hasCrop = isUsableCrop(cropFrac);
  const hasAnyOwnCrop = Object.values(pageCrops).some((c) => isUsableCrop(c));
  const ownCropCount = Object.values(pageCrops).filter((c) => isUsableCrop(c)).length;

  // Displayed page size in POINTS for the CURRENT page (accounts for rotation:
  // a 90° page displays with width=mediaBox.height). Used for the W/H inputs.
  const curDim = pageDims[pageNum - 1];
  const dispPts: Dims | null = (() => {
    if (!curDim) return null;
    const r = ((curDim.rotation % 360) + 360) % 360;
    if (r === 90 || r === 270) return { w: curDim.height, h: curDim.width };
    return { w: curDim.width, h: curDim.height };
  })();

  // Cropped size in points for the current page (what the W/H inputs show)
  const cropPts: Dims | null = cropFrac && dispPts
    ? { w: Math.round(cropFrac.w * dispPts.w), h: Math.round(cropFrac.h * dispPts.h) }
    : null;

  // Store a crop for a specific page (null removes it)
  const storeCrop = useCallback((p: number, crop: CropFrac | null) => {
    setPageCrops((prev) => {
      const copy = { ...prev };
      if (crop === null) delete copy[p];
      else copy[p] = crop;
      return copy;
    });
  }, []);

  // ─── Page navigation (slider + prev/next) ───
  const goToPage = useCallback((p: number) => {
    if (!pageCount) return;
    const c = Math.max(1, Math.min(pageCount, Math.round(p)));
    setPageNum((prev) => (prev === c ? prev : c));
  }, [pageCount]);

  // ─── Add a single PDF file ───
  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const pdfs = Array.from(newFiles).filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name),
    );
    const sizeErr = pdfBatchSizeRejection(pdfs);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    if (pdfs.length === 0) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    const file = pdfs[0]; // single-file crop (same-to-same as Image Cropper)
    setError(null);
    setIsProcessing(false);
    setPdfBlobUrl(null);
    setPdfSize(0);
    setProgress(0);
    setProgressLabel('');
    setPageCount(null);
    setPageDims([]);
    setPageNum(1);
    setPageCrops({});
    setPageImageUrl(null);
    setPageImageDims(null);
    setDocReady(false);
    setAspectKey('free');
    setIsReading(false);
    setApplyMode('all');
    setPageRange('');
    setBoxKind('crop');
    setResultInfo(null);
    initialCropDoneRef.current = false;
    srcBytesRef.current = null;
    clearPageCache();
    if (pdfBlobUrlRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(pdfBlobUrlRef.current);
      pdfBlobUrlRef.current = null;
    }
    if (pageImageUrlRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(pageImageUrlRef.current);
      pageImageUrlRef.current = null;
    }
    setPdfFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  }, [clearPageCache]);

  // ─── Load the PDF: read page count + dims for EVERY page, open pdf.js doc ───
  useEffect(() => {
    if (!pdfFile) return;
    let cancelled = false;
    setIsReading(true);
    (async () => {
      try {
        const buf = await pdfFile.arrayBuffer();
        if (cancelled) return;
        // Cache the source bytes for the crop step (avoid re-reading the file)
        srcBytesRef.current = buf.slice(0);

        // 1) pdf-lib: page count + MediaBox + rotation for EVERY page (cheap — numbers only)
        const { PDFDocument } = await import('pdf-lib');
        const doc = await PDFDocument.load(new Uint8Array(buf.slice(0)), { ignoreEncryption: true });
        if (doc.isEncrypted) throw new Error('PDF is encrypted — password required');
        if (cancelled) return;
        const total = doc.getPageCount();
        setPageCount(total);
        const dims: PageDims[] = [];
        for (let i = 0; i < total; i++) {
          const page = doc.getPage(i);
          const mb = page.getMediaBox();
          const rot = page.getRotation().angle;
          dims.push({
            pageNumber: i + 1,
            width: mb.width,
            height: mb.height,
            rotation: rot,
            willCrop: false,
            newWidth: mb.width,
            newHeight: mb.height,
          });
        }
        setPageDims(dims);

        // 2) pdf.js: open the document ONCE — pages render on demand as the
        //    user slides 1-by-1 (Effect below renders the current page).
        const pdfjs = await import('pdfjs-dist');
        // @ts-expect-error – worker URL is fine at runtime
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buf.slice(0)), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        if (cancelled) {
          try { await pdf.destroy(); } catch { /* ignore */ }
          return;
        }
        pdfjsDocRef.current = pdf;
        setDocReady(true);
      } catch {
        if (!cancelled) {
          setError('Could not read that PDF. It may be damaged or password-protected.');
        }
      } finally {
        if (!cancelled) setIsReading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [pdfFile]);

  // ─── Render the CURRENT page (cache-first; slide 1-by-1 renders on demand) ───
  useEffect(() => {
    if (!pdfFile || !docReady || !pageNum) return;
    const cached = pageCacheRef.current.get(pageNum);
    if (cached) {
      setPageImageUrl(cached.url);
      setPageImageDims(cached.dims);
      return;
    }
    let cancelled = false;
    setPageImageUrl(null);
    setPageImageDims(null);
    (async () => {
      try {
        const pdf = pdfjsDocRef.current;
        if (!pdf) return;
        const page = await pdf.getPage(pageNum);
        const vp0 = page.getViewport({ scale: 1 });
        const targetLong = 1600;
        const scale = Math.min(2.5, targetLong / Math.max(vp0.width, vp0.height));
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context not available.');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
        try { await page.cleanup(); } catch { /* ignore */ }
        if (cancelled) return;
        const blob: Blob | null = await new Promise((res) => canvas.toBlob((b) => res(b), 'image/png'));
        if (cancelled || !blob) return;
        const url = URL.createObjectURL(blob);
        const dims = { w: canvas.width, h: canvas.height };
        pageCacheRef.current.set(pageNum, { url, dims });
        // LRU trim: evict the oldest cached pages beyond the limit (never the
        // one being displayed) so huge PDFs cannot balloon memory.
        const cache = pageCacheRef.current;
        if (cache.size > PAGE_CACHE_LIMIT) {
          for (const key of Array.from(cache.keys())) {
            if (cache.size <= PAGE_CACHE_LIMIT) break;
            if (key === pageNum) continue;
            const evicted = cache.get(key);
            if (evicted?.url.startsWith('blob:')) URL.revokeObjectURL(evicted.url);
            cache.delete(key);
          }
        }
        pageImageUrlRef.current = url;
        setPageImageUrl(url);
        setPageImageDims(dims);
      } catch {
        if (!cancelled) setError('Could not render that page. Try another page or re-upload the PDF.');
      }
    })();
    return () => { cancelled = true; };
  }, [pdfFile, docReady, pageNum]);

  // ─── Place the initial default crop box (85% centered) once, for page 1 ───
  // Navigation never auto-creates crops — pages only get a crop when the user
  // draws one (or changes the aspect ratio), so "specific pages" stays explicit.
  useEffect(() => {
    if (!pageImageDims || initialCropDoneRef.current) return;
    initialCropDoneRef.current = true;
    const def = defaultCropFrac(pageImageDims, aspectKey);
    setPageCrops((prev) => (prev[1] ? prev : { ...prev, 1: def }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageImageDims]);

  // ─── Pointer → fraction (0..1) of the displayed page image ───
  const pointerToFrac = useCallback((clientX: number, clientY: number): { x: number; y: number } | null => {
    const el = containerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const x = (clientX - rect.left) / rect.width;
    const y = (clientY - rect.top) / rect.height;
    return { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) };
  }, []);

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!hasPage) return;
      const frac = pointerToFrac(e.clientX, e.clientY);
      if (!frac) return;
      setError(null);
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
        dragModeRef.current = 'draw';
        dragStartRef.current = frac;
        dragStartCropRef.current = null;
        storeCrop(pageNum, { x: frac.x, y: frac.y, w: 0, h: 0 });
      }
      setIsDragging(true);
      (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    },
    [hasPage, pointerToFrac, cropFrac, pageNum, storeCrop],
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!isDragging || !dragStartRef.current || !dragModeRef.current) return;
      const frac = pointerToFrac(e.clientX, e.clientY);
      if (!frac) return;
      const mode = dragModeRef.current;
      if (mode === 'draw') {
        const aspect = aspectFor(aspectKey);
        storeCrop(pageNum, computeCropFrac(
          dragStartRef.current, frac, aspect,
          pageImageDims?.w ?? 0, pageImageDims?.h ?? 0,
        ));
      } else if (mode === 'move' && dragStartCropRef.current) {
        const start = dragStartCropRef.current;
        const dx = frac.x - dragStartRef.current.x;
        const dy = frac.y - dragStartRef.current.y;
        let newX = start.x + dx;
        let newY = start.y + dy;
        newX = Math.max(0, Math.min(1 - start.w, newX));
        newY = Math.max(0, Math.min(1 - start.h, newY));
        storeCrop(pageNum, { ...start, x: newX, y: newY });
      } else if (mode.startsWith('resize-') && dragStartCropRef.current) {
        const handle = mode.slice('resize-'.length);
        const aspect = aspectFor(aspectKey);
        const imgW = pageImageDims?.w ?? 0;
        const imgH = pageImageDims?.h ?? 0;
        const fracAspect = (aspect !== null && imgW > 0 && imgH > 0)
          ? aspect * (imgH / imgW) : null;
        const dx = frac.x - dragStartRef.current.x;
        const dy = frac.y - dragStartRef.current.y;
        storeCrop(pageNum, applyResize(handle, dragStartCropRef.current, dx, dy, fracAspect));
      }
    },
    [isDragging, pointerToFrac, aspectKey, pageImageDims, pageNum, storeCrop],
  );

  const handleResizeStart = useCallback(
    (handle: string) => (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!hasPage || !cropFrac || !pageImageDims) return;
      e.stopPropagation();
      e.preventDefault();
      setError(null);
      const frac = pointerToFrac(e.clientX, e.clientY);
      if (!frac) return;
      dragModeRef.current = `resize-${handle}` as DragMode;
      dragStartRef.current = frac;
      dragStartCropRef.current = cropFrac;
      setIsDragging(true);
      (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    },
    [hasPage, cropFrac, pageImageDims, pointerToFrac],
  );

  const handlePointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!isDragging) return;
      try { (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      setIsDragging(false);
      dragModeRef.current = null;
      dragStartRef.current = null;
      dragStartCropRef.current = null;
      // Drop zero-size crop boxes (user clicked without dragging) for THIS page
      setPageCrops((prev) => {
        const c = prev[pageNum];
        if (!c) return prev;
        if (c.w < 0.005 || c.h < 0.005) {
          const copy = { ...prev };
          delete copy[pageNum];
          return copy;
        }
        return prev;
      });
    },
    [isDragging, pageNum],
  );

  // ─── Aspect ratio change: give the CURRENT page a fresh aspect-shaped box ───
  const handleAspectChange = useCallback((v: string) => {
    const key = v as AspectKey;
    setAspectKey(key);
    if (!pageImageDims) return;
    storeCrop(pageNum, defaultCropFrac(pageImageDims, key));
  }, [pageImageDims, pageNum, storeCrop]);

  // Update the willCrop / new dims preview — each target page shows ITS OWN crop
  // (falling back to the crop you are viewing), exactly matching handleCrop.
  useEffect(() => {
    if (!pdfFile || !pageCount || pageDims.length === 0) return;
    const target = new Set<number>();
    let cropForPage: (p: number) => CropFrac | null;
    if (applyMode === 'all') {
      for (let i = 1; i <= pageCount; i++) target.add(i);
      cropForPage = () => cropFrac;
    } else {
      const parsed = parsePageRange(pageRange, pageCount);
      if (parsed.size > 0) {
        parsed.forEach((p) => target.add(p));
        cropForPage = (p) => (isUsableCrop(pageCrops[p]) ? pageCrops[p] : cropFrac);
      } else {
        // Empty range → exactly the pages the user drew a crop on (1-by-1 flow)
        Object.keys(pageCrops).forEach((k) => {
          const p = Number(k);
          if (p >= 1 && p <= pageCount && isUsableCrop(pageCrops[p])) target.add(p);
        });
        cropForPage = (p) => (isUsableCrop(pageCrops[p]) ? pageCrops[p] : null);
      }
    }
    setPageDims((prev) =>
      prev.map((d) => {
        const isTarget = target.has(d.pageNumber);
        const cfRaw = cropForPage(d.pageNumber);
        const cf = isUsableCrop(cfRaw) ? cfRaw : null;
        const r = ((d.rotation % 360) + 360) % 360;
        const dispW = (r === 90 || r === 270) ? d.height : d.width;
        const dispH = (r === 90 || r === 270) ? d.width : d.height;
        const willCrop = isTarget && !!cf && (cf.w < 0.999 || cf.h < 0.999);
        return {
          ...d,
          willCrop,
          newWidth: isTarget && cf ? Math.round(cf.w * dispW) : d.width,
          newHeight: isTarget && cf ? Math.round(cf.h * dispH) : d.height,
        };
      }),
    );
  }, [cropFrac, pageCrops, applyMode, pageRange, pdfFile, pageCount, pageDims.length]);

  // ─── File input + drag/drop + paste ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) addFiles(e.target.files);
    e.target.value = '';
  }, [addFiles]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files);
  }, [addFiles]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pasted: File[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (it.kind === 'file') {
          const file = it.getAsFile();
          if (file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
            pasted.push(file);
          }
        }
      }
      if (pasted.length > 0) { addFiles(pasted); e.preventDefault(); }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  // ─── Crop handler: each page gets ITS OWN box via pdf-lib ───────────────────
  // "All pages" → the box you are viewing applies to every page (unchanged).
  // "Specific pages" → typed range uses each page's own crop (falls back to the
  // current one); an EMPTY range crops exactly the pages you drew a crop on.
  // After saving, the file is re-opened and EVERY target page's box is read
  // back and compared against the requested rect — a mismatch is a loud
  // error, never a silent failure.
  const handleCrop = useCallback(async () => {
    if (!pdfFile || !pageCount) return;
    let targets: number[];
    let cropForPage: (p: number) => CropFrac | null;
    if (applyMode === 'all') {
      if (!isUsableCrop(cropFrac)) {
        setError('Draw a crop box on the page first.');
        return;
      }
      targets = Array.from({ length: pageCount }, (_, i) => i + 1);
      cropForPage = () => cropFrac;
    } else {
      const parsed = parsePageRange(pageRange, pageCount);
      if (parsed.size > 0) {
        targets = Array.from(parsed);
        cropForPage = (p) => (isUsableCrop(pageCrops[p]) ? pageCrops[p] : cropFrac);
      } else {
        targets = Object.keys(pageCrops)
          .map(Number)
          .filter((p) => p >= 1 && p <= pageCount && isUsableCrop(pageCrops[p]));
        cropForPage = (p) => (isUsableCrop(pageCrops[p]) ? pageCrops[p] : null);
      }
      if (targets.length === 0) {
        setError('No pages match the range you typed. Try "1, 3, 5-7" — or leave the range empty to crop the pages you drew a crop on.');
        return;
      }
    }
    const targetSet = new Set(targets);
    const boxLabel = BOX_KINDS.find((k) => k.id === boxKind)?.label ?? 'CropBox';
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
    setPdfBlobUrl(null);
    setPdfSize(0);
    let appliedCount = 0;
    try {
      const { PDFDocument } = await import('pdf-lib');
      const buf = srcBytesRef.current ?? await pdfFile.arrayBuffer();
      setProgressLabel('Reading file...');
      setProgress(15);
      const doc = await PDFDocument.load(new Uint8Array(buf.slice(0)), { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      const total = doc.getPageCount();
      setProgressLabel(`Setting ${boxLabel}...`);
      const setBox = (page: ReturnType<typeof doc.getPage>, x: number, y: number, w: number, h: number) => {
        if (boxKind === 'trim') page.setTrimBox(x, y, w, h);
        else if (boxKind === 'bleed') page.setBleedBox(x, y, w, h);
        else if (boxKind === 'art') page.setArtBox(x, y, w, h);
        else if (boxKind === 'media') page.setMediaBox(x, y, w, h);
        else page.setCropBox(x, y, w, h);
      };
      // Page number → the exact rect the box must have in the saved file.
      const expected = new Map<number, { x: number; y: number; w: number; h: number }>();
      for (let i = 0; i < total; i++) {
        const p = i + 1;
        if (targetSet.has(p)) {
          const cf = cropForPage(p);
          if (isUsableCrop(cf)) {
            const page = doc.getPage(i);
            const mb = page.getMediaBox();
            const rot = page.getRotation().angle;
            const box = cropFracToBox(cf, { x: mb.x, y: mb.y, width: mb.width, height: mb.height }, rot);
            // Clamp to keep at least 1pt of width/height and stay inside the MediaBox.
            const minW = Math.max(1, box.width);
            const minH = Math.max(1, box.height);
            const x0 = clampNumber(box.x, mb.x, mb.x + mb.width - 1);
            const y0 = clampNumber(box.y, mb.y, mb.y + mb.height - 1);
            const w0 = clampNumber(minW, 1, mb.x + mb.width - x0);
            const h0 = clampNumber(minH, 1, mb.y + mb.height - y0);
            setBox(page, x0, y0, w0, h0);
            if (boxKind === 'media') {
              // The PDF spec nests boxes inside the MediaBox. Shrinking the
              // MediaBox under a larger CropBox would leave an invalid state
              // that viewers resolve unpredictably — clamp the CropBox into
              // the new MediaBox so the display is exact and spec-clean.
              const cb = page.node.CropBox();
              if (cb) {
                const c = page.getCropBox();
                const cx = clampNumber(c.x, x0, x0 + w0 - 1);
                const cy = clampNumber(c.y, y0, y0 + h0 - 1);
                const cw = Math.min(c.width, x0 + w0 - cx);
                const ch = Math.min(c.height, y0 + h0 - cy);
                if (cx !== c.x || cy !== c.y || cw !== c.width || ch !== c.height) {
                  page.setCropBox(cx, cy, cw, ch);
                }
              }
            }
            expected.set(p, { x: x0, y: y0, w: w0, h: h0 });
            appliedCount++;
          }
        }
        if (i % 25 === 0 || i === total - 1) {
          setProgress(15 + Math.round(((i + 1) / total) * 60));
        }
      }
      if (appliedCount === 0) {
        setError('Draw a crop box on at least one page first — slide to a page and drag the handles.');
        setIsProcessing(false);
        return;
      }
      setProgressLabel('Saving PDF...');
      setProgress(80);
      const bytes = await doc.save({ useObjectStreams: true });
      // ─── VERIFY (no silent failures): re-open the saved bytes and read the
      // chosen box back from every target page. Each value must match the
      // requested rect (±0.5pt float tolerance) and the raw key must exist.
      setProgressLabel('Verifying saved PDF...');
      setProgress(90);
      const check = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const failed: number[] = [];
      for (const [p, r] of expected) {
        const vpage = check.getPage(p - 1);
        const leaf = vpage.node as unknown as Record<string, () => unknown>;
        const rawKey = boxKind === 'trim' ? 'TrimBox' : boxKind === 'bleed' ? 'BleedBox' : boxKind === 'art' ? 'ArtBox' : boxKind === 'media' ? 'MediaBox' : 'CropBox';
        let ok = false;
        try {
          const raw = leaf[rawKey]?.();
          if (raw) {
            const got = boxKind === 'trim' ? vpage.getTrimBox() : boxKind === 'bleed' ? vpage.getBleedBox() : boxKind === 'art' ? vpage.getArtBox() : boxKind === 'media' ? vpage.getMediaBox() : vpage.getCropBox();
            ok = Math.abs(got.x - r.x) <= 0.5 && Math.abs(got.y - r.y) <= 0.5 && Math.abs(got.width - r.w) <= 0.5 && Math.abs(got.height - r.h) <= 0.5;
          }
        } catch {
          ok = false;
        }
        if (!ok) failed.push(p);
      }
      if (failed.length > 0) {
        const list = failed.slice(0, 8).join(', ') + (failed.length > 8 ? ` +${failed.length - 8} more` : '');
        throw new Error(`Verification failed: the ${boxLabel} did not save correctly on page(s) ${list}. Please try again — the file was NOT replaced.`);
      }
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      pdfBlobUrlRef.current = url;
      setPdfBlobUrl(url);
      setPdfSize(blob.size);
      setResultInfo({ boxLabel, applied: appliedCount });
      setProgress(100);
      setProgressLabel('Done — verified!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while cropping. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, pageCount, applyMode, pageRange, cropFrac, pageCrops, boxKind]);

  const handleDownload = useCallback(() => {
    if (!pdfBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-cropped.pdf`;
    link.href = pdfBlobUrl;
    link.click();
  }, [pdfBlobUrl, pdfFile]);

  const handleReset = useCallback(() => {
    if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
    pdfBlobUrlRef.current = null;
    if (pageImageUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pageImageUrlRef.current);
    pageImageUrlRef.current = null;
    clearPageCache();
    setPdfFile(null);
    setPdfBlobUrl(null);
    setPdfSize(0);
    setError(null);
    setProgress(0);
    setProgressLabel('');
    setApplyMode('all');
    setPageRange('');
    setBoxKind('crop');
    setResultInfo(null);
    setPageDims([]);
    setPageCount(null);
    setPageNum(1);
    setPageCrops({});
    setPageImageUrl(null);
    setPageImageDims(null);
    setDocReady(false);
    setAspectKey('free');
    setIsProcessing(false);
    setIsReading(false);
    initialCropDoneRef.current = false;
    srcBytesRef.current = null;
  }, [clearPageCache]);

  // keep imgRef synced for natural-dimension fallback
  const handleImgLoad = useCallback(() => {
    const img = imgRef.current;
    if (!img) return;
    if (!pageImageDims) setPageImageDims({ w: img.naturalWidth, h: img.naturalHeight });
  }, [pageImageDims]);

  return (
    <ContentPageShell>
      <div className={pdfFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO
            ═══════════════════════════════════════════════════════════════════ */}
        {!pdfFile && (
          <PdfToolHero
            icon={<Crop className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Crop Tool"
            tagline="Drag to crop your PDF pages visually — slide 1-by-1 and give each page its own crop, 8 handles, exact width & height in points, aspect presets. 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL (the actual PDF Crop UI)
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={pdfFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
            {!pdfFile ? (
              <div className="max-w-3xl mx-auto">
                {/* ── UPLOAD DROPZONE ── */}
                <PdfUploadDropzone
                  fileInputRef={fileInputRef}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onFileInput={handleFileInput}
                  dragOver={dragOver}
                  isProcessing={isReading}
                  error={error}
                  ariaLabel="Upload a PDF: click, drag and drop, or paste from clipboard"
                  accept="application/pdf,.pdf"
                  buttonLabel="Select PDF file"
                />
              </div>
            ) : pdfBlobUrl ? (
              /* ── RESULT CARD ── */
              <div className="max-w-2xl mx-auto">
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                        <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your cropped PDF is ready!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                          {pageCount ? `${pageCount} page${pageCount === 1 ? '' : 's'}` : ''} · {formatBytes(pdfSize)}
                        </div>
                        {resultInfo && (
                          <div className="text-[10px] sm:text-xs text-primary font-semibold mt-1">
                            {resultInfo.boxLabel} set on {resultInfo.applied} page{resultInfo.applied === 1 ? '' : 's'} — verified in the saved file
                          </div>
                        )}
                        {resultInfo && (boxKind === 'trim' || boxKind === 'bleed' || boxKind === 'art') && (
                          <div className="text-[10px] sm:text-[11px] text-muted-foreground mt-1 leading-snug">
                            {resultInfo.boxLabel} is a print-production box: it is stored in the file, but viewers display the CropBox, so the page can look unchanged on screen. Check it in Adobe Acrobat via Print Production › Set Page Boxes.
                          </div>
                        )}
                      </div>
                      <Button
                        onClick={handleDownload}
                        className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                      >
                        <Download className="h-4 w-4" /> Download
                      </Button>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button
                        variant="outline"
                        onClick={handleReset}
                        className="rounded-full px-5 py-2.5 h-auto"
                      >
                        <RotateCw className="h-3.5 w-3.5" /> Start over
                      </Button>
                      <a
                        href="/"
                        className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
                      >
                        Back to home
                      </a>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              /* ── SPLIT-VIEW WORKSPACE with LEFT NAV RAIL (visual drag crop + page slider) ── */
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/pdf-crop/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .compressor-workspace > div > div:first-child,
                    .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    *::-webkit-scrollbar, html::-webkit-scrollbar, body::-webkit-scrollbar, main::-webkit-scrollbar, .compressor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    .compressor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    @media (max-width: 1023px) {
                      .pdf-mobile-drawer aside {
                        position: fixed !important; top: 57px !important; right: 0 !important; left: auto !important; bottom: auto !important;
                        width: min(85vw, 360px) !important; height: calc(100dvh - 57px) !important; max-height: calc(100dvh - 57px) !important;
                        border-top: 0 !important; border-left: 1px solid rgba(0, 0, 0, 0.12) !important; z-index: 190 !important;
                        transform: translateX(105%) !important; transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important; will-change: transform !important;
                        box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                      }
                      .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                      .pdf-mobile-drawer.drawer-open .pdf-drawer-back { visibility: hidden !important; }
                      .pdf-mobile-drawer aside > div:first-child { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                      .pdf-drawer-backdrop { animation: pdfBackdropIn 0.15s ease both; will-change: opacity; }
                    }
                    @keyframes pdfBackdropIn { from { opacity: 0; } to { opacity: 1; } }
                  `}</style>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Crop PDF"
                    icon={<Crop className="h-5 w-5" />}
                    headerBadge={
                      <button
                        type="button"
                        onClick={handleReset}
                        className="pdf-drawer-back group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0">
                        {/* Source page image + crop overlay (same-to-same as Image Cropper).
                            Page slider lives in the sidebar, right under Crop Size W/H. */}
                        <div className="flex-1 min-h-0 flex items-center justify-center p-2 sm:p-4 lg:p-6 relative">
                          {hasPage && pageImageUrl ? (
                            <div className="relative inline-block max-w-full" style={{ lineHeight: 0 }}>
                              <img
                                ref={imgRef}
                                src={pageImageUrl}
                                alt={pdfFile?.name || 'PDF page — drag to draw crop box'}
                                onLoad={handleImgLoad}
                                className="block max-w-full max-h-[58vh] lg:max-h-[calc(100dvh-57px-6rem)] w-auto h-auto shadow-2xl ring-1 ring-black/10 bg-white"
                                draggable={false}
                              />
                              {/* Pointer overlay — captures draw / move / resize drags */}
                              <div
                                ref={containerRef}
                                onPointerDown={handlePointerDown}
                                onPointerMove={handlePointerMove}
                                onPointerUp={handlePointerUp}
                                onPointerCancel={handlePointerUp}
                                className="absolute inset-0 cursor-crosshair touch-none"
                                style={{ touchAction: 'none' }}
                              >
                                {/* Dark mask OUTSIDE the crop box (4 strips) */}
                                {hasCrop && cropFrac && (
                                  <>
                                    <div className="absolute bg-black/50 pointer-events-none" style={{ left: 0, top: 0, right: 0, height: `${cropFrac.y * 100}%` }} />
                                    <div className="absolute bg-black/50 pointer-events-none" style={{ left: 0, top: `${(cropFrac.y + cropFrac.h) * 100}%`, right: 0, bottom: 0 }} />
                                    <div className="absolute bg-black/50 pointer-events-none" style={{ left: 0, top: `${cropFrac.y * 100}%`, width: `${cropFrac.x * 100}%`, height: `${cropFrac.h * 100}%` }} />
                                    <div className="absolute bg-black/50 pointer-events-none" style={{ left: `${(cropFrac.x + cropFrac.w) * 100}%`, top: `${cropFrac.y * 100}%`, right: 0, height: `${cropFrac.h * 100}%` }} />
                                  </>
                                )}
                                {/* Crop rect border + rule-of-thirds + 8 handles */}
                                {hasCrop && cropFrac && (
                                  <div
                                    className="absolute pointer-events-none"
                                    style={{
                                      left: `${cropFrac.x * 100}%`,
                                      top: `${cropFrac.y * 100}%`,
                                      width: `${cropFrac.w * 100}%`,
                                      height: `${cropFrac.h * 100}%`,
                                      border: '2px solid rgb(255,255,255)',
                                      borderRadius: '2px',
                                    }}
                                  >
                                    <div className="absolute inset-0 pointer-events-none">
                                      <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/40" />
                                      <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/40" />
                                      <div className="absolute top-1/3 left-0 right-0 h-px bg-white/40" />
                                      <div className="absolute top-2/3 left-0 right-0 h-px bg-white/40" />
                                    </div>
                                    {[
                                      { key: 'tl', cls: 'cursor-nwse-resize', l: '0%', t: '0%' },
                                      { key: 't', cls: 'cursor-ns-resize', l: '50%', t: '0%' },
                                      { key: 'tr', cls: 'cursor-nesw-resize', l: '100%', t: '0%' },
                                      { key: 'r', cls: 'cursor-ew-resize', l: '100%', t: '50%' },
                                      { key: 'br', cls: 'cursor-nwse-resize', l: '100%', t: '100%' },
                                      { key: 'b', cls: 'cursor-ns-resize', l: '50%', t: '100%' },
                                      { key: 'bl', cls: 'cursor-nesw-resize', l: '0%', t: '100%' },
                                      { key: 'l', cls: 'cursor-ew-resize', l: '0%', t: '50%' },
                                    ].map(({ key, cls, l, t }) => (
                                      <div
                                        key={key}
                                        onPointerDown={handleResizeStart(key)}
                                        className={`absolute h-5 w-5 sm:h-4 sm:w-4 rounded-full border-2 border-slate-700 bg-white shadow-md pointer-events-auto touch-none ${cls}`}
                                        style={{ left: l, top: t, transform: 'translate(-50%, -50%)', zIndex: 20 }}
                                        role="button"
                                        aria-label={`Resize ${key} handle`}
                                      />
                                    ))}
                                  </div>
                                )}
                                {!hasCrop && (
                                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <span className="px-3 py-1.5 rounded-full text-[10px] sm:text-xs font-semibold text-white bg-black/55 backdrop-blur-sm">
                                      Click &amp; drag to draw a crop box for page {pageNum}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-3 text-white/85">
                              <Loader2 className="h-8 w-8 animate-spin" />
                              <span className="text-xs font-semibold">Rendering page {pageNum}…</span>
                            </div>
                          )}
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* ─── PAGE BOX: which of the five PDF page boxes receives
                            the drawn rectangle — CropBox by default (what every
                            viewer displays), plus TrimBox, BleedBox, ArtBox and
                            MediaBox, each with a plain-words explainer. ─── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Page box</span>
                          <div className="flex flex-wrap gap-1.5">
                            {BOX_KINDS.map((k) => (
                              <button
                                key={k.id}
                                type="button"
                                onClick={() => setBoxKind(k.id)}
                                aria-pressed={boxKind === k.id}
                                className={`inline-flex h-8 items-center border px-2.5 text-[11px] font-bold transition-colors ${boxKind === k.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'}`}
                              >
                                {k.label}
                              </button>
                            ))}
                          </div>
                          <p className="mt-2 text-[10px] text-muted-foreground leading-snug">
                            {BOX_EXPLAINERS[boxKind]}
                          </p>
                        </div>

                        {/* Crop Size W/H in points — drives the CURRENT page's crop box */}
                        {dispPts && (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Crop Size (pt) — page {pageNum}</span>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <Label htmlFor="pc-w" className="text-xs font-semibold">Width</Label>
                                <Input
                                  id="pc-w"
                                  type="number"
                                  min={1}
                                  max={Math.round(dispPts.w)}
                                  value={cropPts ? cropPts.w : Math.round(dispPts.w)}
                                  onChange={(e) => {
                                    const w = clampNumber(parseInt(e.target.value || '0', 10), 1, Math.round(dispPts.w));
                                    const ratio = aspectFor(aspectKey);
                                    const base = cropFrac ?? { x: 0, y: 0, w: 1, h: 1 };
                                    const newW = w;
                                    let newH = base.h * dispPts.h;
                                    if (ratio) newH = Math.max(1, Math.round(w / ratio));
                                    newH = Math.min(newH, Math.round(dispPts.h));
                                    const maxX = Math.max(0, Math.round(dispPts.w) - newW);
                                    const maxY = Math.max(0, Math.round(dispPts.h) - newH);
                                    storeCrop(pageNum, {
                                      x: Math.min(base.x, maxX / dispPts.w),
                                      y: Math.min(base.y, maxY / dispPts.h),
                                      w: newW / dispPts.w,
                                      h: newH / dispPts.h,
                                    });
                                  }}
                                  className="mt-1 text-sm h-10 tabular-nums"
                                />
                              </div>
                              <div>
                                <Label htmlFor="pc-h" className="text-xs font-semibold">Height</Label>
                                <Input
                                  id="pc-h"
                                  type="number"
                                  min={1}
                                  max={Math.round(dispPts.h)}
                                  value={cropPts ? cropPts.h : Math.round(dispPts.h)}
                                  onChange={(e) => {
                                    const h = clampNumber(parseInt(e.target.value || '0', 10), 1, Math.round(dispPts.h));
                                    const ratio = aspectFor(aspectKey);
                                    const base = cropFrac ?? { x: 0, y: 0, w: 1, h: 1 };
                                    const newH = h;
                                    let newW = base.w * dispPts.w;
                                    if (ratio) newW = Math.max(1, Math.round(h * ratio));
                                    newW = Math.min(newW, Math.round(dispPts.w));
                                    const maxX = Math.max(0, Math.round(dispPts.w) - newW);
                                    const maxY = Math.max(0, Math.round(dispPts.h) - newH);
                                    storeCrop(pageNum, {
                                      x: Math.min(base.x, maxX / dispPts.w),
                                      y: Math.min(base.y, maxY / dispPts.h),
                                      w: newW / dispPts.w,
                                      h: newH / dispPts.h,
                                    });
                                  }}
                                  className="mt-1 text-sm h-10 tabular-nums"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {/* ── PAGE SLIDER — compact 1-by-1 navigation, in the
                            sidebar right under Crop Size W/H; each page keeps
                            its own crop box ── */}
                        {pageCount != null && pageCount > 1 && (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Page Navigation</span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => goToPage(pageNum - 1)}
                                disabled={pageNum <= 1}
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted/40 hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                aria-label="Previous page"
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
                              </button>
                              <input
                                type="range"
                                min={1}
                                max={pageCount}
                                step={1}
                                value={pageNum}
                                onChange={(e) => goToPage(parseInt(e.target.value, 10))}
                                className="flex-1 min-w-0 h-1.5 cursor-pointer accent-primary"
                                aria-label="Slide through PDF pages"
                              />
                              <span className="shrink-0 text-xs font-bold text-foreground tabular-nums whitespace-nowrap">
                                Page {pageNum}/{pageCount}
                              </span>
                              <button
                                type="button"
                                onClick={() => goToPage(pageNum + 1)}
                                disabled={pageNum >= pageCount}
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted/40 hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                aria-label="Next page"
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                              </button>
                            </div>
                            <p className="mt-1.5 text-[10px] sm:text-[11px] text-muted-foreground leading-snug">
                              Slide 1-by-1 — the crop you draw belongs to the page you are viewing.
                            </p>
                          </div>
                        )}

                        {/* Aspect Ratio dropdown — reshapes the CURRENT page's box */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <Label htmlFor="pc-aspect" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Aspect Ratio</Label>
                          <Select value={aspectKey} onValueChange={handleAspectChange}>
                            <SelectTrigger id="pc-aspect" className="w-full h-10 text-sm">
                              <SelectValue placeholder="Free" />
                            </SelectTrigger>
                            <SelectContent>
                              {ASPECT_PRESETS.map((p) => (
                                <SelectItem key={p.key} value={p.key}>{p.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Apply to: all / specific */}
                        {([
                          { value: 'all' as const, title: `All ${pageCount ?? ''} pages`, subtitle: 'Apply the crop you are viewing to every page in the PDF.' },
                          { value: 'specific' as const, title: 'Specific pages', subtitle: 'Slide to each page and draw its own crop — or type a list like "1, 3, 5-7". Pages without a crop keep their original size.' },
                        ]).map((opt) => {
                          const active = applyMode === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setApplyMode(opt.value)}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`}>{opt.title}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{opt.subtitle}</p>
                              </div>
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}
                        {applyMode === 'specific' && (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <label htmlFor="crop-page-range" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Page range</label>
                            <input
                              id="crop-page-range"
                              type="text"
                              value={pageRange}
                              onChange={(e) => setPageRange(e.target.value)}
                              placeholder="e.g. 1, 3, 5-7 (or leave empty)"
                              spellCheck={false}
                              className="w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                              aria-label="Page range to crop"
                            />
                            <p className="mt-1 text-[10px] sm:text-[11px] text-muted-foreground leading-snug">
                              Leave it empty to crop exactly the pages you drew a crop on ({ownCropCount} so far). Or type pages — they use their own crop if you drew one, otherwise the crop you are viewing.
                            </p>
                          </div>
                        )}

                        {/* Page dimensions preview — each page shows its own crop.
                            Capped at DIMS_PREVIEW_MAX cards so 1000-page PDFs stay lag-free. */}
                        {pageDims.length > 0 && (
                          <div className="py-4 px-3 -mx-1">
                            <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] sm:text-xs font-bold text-foreground uppercase tracking-wider">Page Dimensions</span>
                                <span className="text-[10px] sm:text-xs text-muted-foreground">
                                  {pageDims.length > DIMS_PREVIEW_MAX
                                    ? `Preview of first ${DIMS_PREVIEW_MAX} of ${pageCount}`
                                    : `${pageDims.length} page${pageDims.length === 1 ? '' : 's'}`}
                                </span>
                              </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                              {pageDims.slice(0, DIMS_PREVIEW_MAX).map((d) => {
                                const cropped = d.willCrop;
                                const hasOwn = isUsableCrop(pageCrops[d.pageNumber]);
                                return (
                                  <button
                                    type="button"
                                    key={d.pageNumber}
                                    onClick={() => goToPage(d.pageNumber)}
                                    className={`text-left rounded-lg border p-3 text-[11px] sm:text-xs transition-colors ${cropped ? 'border-primary/50 bg-primary/5' : 'border-border/40 bg-muted/20'} hover:border-primary/60`}
                                    aria-label={`Go to page ${d.pageNumber}`}
                                  >
                                    <div className="flex items-center justify-between mb-1.5">
                                      <span className="font-semibold text-foreground">
                                        Page {d.pageNumber}
                                        {hasOwn ? <span className="ml-1.5 rounded bg-primary/10 px-1 py-0.5 text-[9px] font-bold text-primary align-middle">own</span> : null}
                                      </span>
                                      {cropped ? (
                                        <span className="inline-flex items-center gap-1 text-[10px] text-primary font-semibold">
                                          <Crop className="h-3 w-3" /> {boxKind === 'crop' ? 'Will crop' : boxKind === 'media' ? 'Will resize' : `Will set ${BOX_KINDS.find((k) => k.id === boxKind)?.label}`}
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground/70 font-semibold">Unchanged</span>
                                      )}
                                    </div>
                                    <div className="grid grid-cols-2 gap-1.5 text-[10px] sm:text-[11px]">
                                      <div>
                                        <div className="text-muted-foreground/70">Before</div>
                                        <div className="tabular-nums text-foreground/80">{Math.round(d.width)} × {Math.round(d.height)} pt</div>
                                      </div>
                                      <div>
                                        <div className="text-muted-foreground/70">After</div>
                                        <div className={`tabular-nums ${cropped ? 'text-primary font-semibold' : 'text-foreground/80'}`}>
                                          {d.newWidth.toFixed(0)} × {d.newHeight.toFixed(0)} pt
                                        </div>
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                            {(pageDims.length > DIMS_PREVIEW_MAX || pageDims.length < (pageCount ?? 0)) && (
                              <p className="mt-3 text-[10px] sm:text-[11px] text-muted-foreground">
                                Showing the first {Math.min(pageDims.length, DIMS_PREVIEW_MAX)} page{Math.min(pageDims.length, DIMS_PREVIEW_MAX) === 1 ? '' : 's'} of {pageCount}. The crop will be applied to all matching pages when you click "Crop PDF" — use Specific pages to target any page beyond the preview.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    }
                    actionLabel="Crop PDF"
                    onAction={handleCrop}
                    isProcessing={isProcessing}
                    actionDisabled={isReading || (applyMode === 'all' ? !hasCrop : (!hasCrop && !hasAnyOwnCrop))}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : 'Drag the 8 handles to crop the page you are viewing. "All pages" applies it to every page; "Specific pages" uses each page\'s own crop — slide 1-by-1 to set them.'}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── Mobile-only settings drawer controls ── */}
            {pdfFile && !pdfBlobUrl && (
              <>
                <div
                  ref={backdropRef}
                  className="pdf-drawer-backdrop lg:hidden fixed inset-0 top-[57px] z-[180] bg-black/45"
                  style={{ display: settingsOpen ? 'block' : 'none' }}
                  onClick={closeSettingsNow}
                  aria-hidden="true"
                />
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={closeSettingsNow}
                  className="lg:hidden fixed top-[68px] right-3 z-[200] inline-flex h-9 w-9 items-center justify-center rounded-full bg-card/95 dark:bg-slate-800/95 text-foreground dark:text-slate-200 shadow-lg border border-border dark:border-slate-700"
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
                  className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-[3px_3px_0_0_rgba(25,28,35,0.5)] active:scale-95 transition-transform"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
                  Settings
                </button>
              </>
            )}
          </div>
        </section>


        {!pdfFile && (<>
          {/* Demo image */}
          <ToolDemoImage
            src="/images/pdf-tools/pdf-crop.webp"
            alt="Free online PDF cropper illustration showing a page trimmed with dashed crop marks"
            ariaLabel="pdf-crop illustration"
            eager={false}
          />
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Features</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Why Pick Our PDF Crop Tool
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Visual drag-to-crop with a 1-by-1 page slider, real privacy, exact points or aspect presets, works anywhere. No signup, no watermark, no limits. 100% browser-based.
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
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Crop a PDF in 3 Steps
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
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Crop PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From trimming white space to printing booklets — crop any PDF fast.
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
            SECTION 7.5: COMPLETE A-TO-Z GUIDE
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to cropping PDF pages">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Cropper: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about cropping PDF pages — visual drag cropping with a 1-by-1 page slider, exact width and height in points, aspect presets, all-pages or specific-pages, and how to keep the result permanent.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Cropper?</h3>
                <p>
                  A <strong>PDF cropper</strong> is a tool that trims the visible area of one or more pages in a PDF. Instead of opening the PDF in an editor, drawing a crop rectangle on each page, and re-exporting, you drop the file onto the tool, slide through the pages 1-by-1, drag a crop box with 8 handles right on each page (or type exact width and height in points, or snap to an aspect ratio), click one button, and get back a new PDF with the chosen pages cropped to the new size.
                </p>
                <p>
                  Think of it as a paper trimmer for digital pages. You drag the handles to mark how much to keep — on every page or just the ones you pick — and the tool sets a crop box on each page you choose. The change is saved permanently inside the PDF, so the cropped result opens the same way in any viewer. Nothing is uploaded. Nothing is sent to a server. Everything happens inside your browser.
                </p>

                <h3>Why Use Our Free PDF Cropper?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Visual drag-to-crop with a page slider.</strong> Drag the 8 handles (4 corners + 4 edges) to draw the crop box right on the page. The dark mask shows exactly what gets cut. A slider in the sidebar moves you from page to page, and each page remembers its own crop.
                  </li>
                  <li>
                    <strong>Exact width &amp; height in points.</strong> Need a precise size? Type the width and height in points (1 point = 1/72 inch) and the crop box snaps to it. Or pick an aspect ratio preset like 1:1, 16:9, A4, or Letter.
                  </li>
                  <li>
                    <strong>Crop all pages or specific pages.</strong> Pick All Pages to apply the crop you are viewing across the whole document, or pick Specific Pages and give each page its own crop by sliding to it — or type a list like 1, 3, 5-7. The rest of the pages keep their original size.
                  </li>
                  <li>
                    <strong>Permanent change.</strong> The crop is saved inside the PDF file itself using pdf-lib. When you download the new PDF and open it in any viewer, the pages will be cropped. The change is permanent — you do not need to re-crop every time you open the file.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Crop as many PDFs as you want. No watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Cropping Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses two JavaScript libraries: <strong>pdf.js</strong> to render the pages so you can see them, and <strong>pdf-lib</strong> to write the crop boxes back into the file. When you click Crop PDF, the tool does four things:
                </p>
                <p>
                  First, it loads your PDF into memory and reads each page&rsquo;s size and rotation. Second, it takes each page&rsquo;s crop box (a fraction of the displayed page) and converts it into absolute PDF coordinates — accounting for page rotation so the crop lands exactly where you drew it. Third, it calls pdf-lib&rsquo;s setter for the box you picked (setCropBox, setTrimBox, setBleedBox, setArtBox or setMediaBox) on each target page. Fourth, it saves the new PDF, re-opens the saved file and verifies every box on every target page matches the requested rectangle — so the result is proven, not assumed — and offers it for download.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your device. That means your contracts, financial statements, medical records, or client work stay completely private — perfect for sensitive documents you cannot send to a random website.
                </p>

                <h3>Step-by-Step: Using the PDF Cropper</h3>
                <p>Follow these five steps to crop a PDF:</p>
                <ol>
                  <li>
                    <strong>Add your PDF.</strong> Click the drop zone and pick a file, drag a PDF onto the zone, or paste from clipboard with Ctrl/Cmd + V. The first page renders at full size so you can crop it visually.
                  </li>
                  <li>
                    <strong>Draw the crop box.</strong> Click and drag on the page to draw a new crop box, or grab one of the 8 handles (corners or edges) to resize the default box. The dark mask shows what will be hidden; the bright center shows what stays.
                  </li>
                  <li>
                    <strong>Slide through the pages.</strong> Use the slider (or the arrow buttons) to move 1-by-1. Each page keeps its own crop: draw a different box on any page, or leave a page without a crop to keep it unchanged. Click a page card in the Page Dimensions list to jump straight to it.
                  </li>
                  <li>
                    <strong>Set an exact size or aspect (optional).</strong> Type width and height in points for a precise cut, or pick an aspect ratio preset (1:1, 16:9, A4, Letter, and more) to snap the current page&rsquo;s box to that ratio.
                  </li>
                  <li>
                    <strong>Click Crop PDF.</strong> Pick All Pages to apply the crop you are viewing everywhere, or Specific Pages to use each page&rsquo;s own crop. The tool sets the crop boxes in your browser, saves the new PDF, and offers it for download.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Cropping</h3>
                <p>Here are three real jobs where a PDF cropper saves the day:</p>
                <ul>
                  <li>
                    <strong>Trim unwanted margins from a scanned book.</strong> A student scanned a 300-page book and every page has a 1-inch black border from the scanner glass. Drop it in, drag the crop box just inside the black border, pick All Pages, click Crop PDF. The black borders are gone.
                  </li>
                  <li>
                    <strong>Crop one page out of a big report.</strong> A consultant needs just the chart on page 7 of a 50-page report. Drop it in, slide to page 7, draw a tight crop box around the chart, pick Specific Pages and leave the range empty, click Crop PDF. Only page 7 is cropped — every other page stays exactly as it was.
                  </li>
                  <li>
                    <strong>Tighten a presentation handout.</strong> A speaker has a slide deck exported as PDF with huge white borders around every slide. Drop it in, drag the handles to the slide edges, pick All Pages, click Crop PDF. The slides fill the page edge to edge.
                  </li>
                </ul>

                <h3>Who Uses a PDF Cropper? Industries and Roles</h3>
                <p>Many people need to trim PDF pages. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Print and design — bleed and trim.</strong> Print shops and designers crop PDFs to the final trim size after bleed is added, removing the bleed area before proofing or printing.
                  </li>
                  <li>
                    <strong>Education — scanned books and notes.</strong> Students and teachers crop scanned textbooks, lecture notes, and handouts to remove black borders from the scanner glass or to focus on a single column.
                  </li>
                  <li>
                    <strong>Office workers — clean reports.</strong> Knowledge workers crop headers, footers, and watermarks from internal reports before sharing with clients or external partners.
                  </li>
                  <li>
                    <strong>Legal — exhibit cleanup.</strong> Paralegals crop scanned exhibits to remove borders, hole-punch marks, or stray marks before filing with the court.
                  </li>
                  <li>
                    <strong>Real estate — listing photos.</strong> Agents crop listing PDFs and floor plans to remove white space and margins, so the photo or plan fills the page when printed or emailed.
                  </li>
                </ul>

                <h3>PDF Cropper Glossary: Key Terms Explained</h3>
                <p>These seven terms show up a lot when people talk about cropping PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Crop Box</strong></dt>
                    <dd>The visible area of a PDF page. The crop box tells the viewer which part of the page to show. Setting a smaller crop box trims the visible content without changing the underlying data.</dd>
                  </div>
                  <div>
                    <dt><strong>TrimBox, BleedBox, ArtBox and MediaBox</strong></dt>
                    <dd>The four other standard PDF page boxes. MediaBox is the physical page size. TrimBox marks the final trim size, BleedBox marks the extra bleed area, and ArtBox marks the artwork boundary — print shops and layout apps read them. Viewers display the CropBox, so setting these three does not change what you see on screen; this tool still writes and verifies them inside the file.</dd>
                  </div>
                  <div>
                    <dt><strong>Points (pt)</strong></dt>
                    <dd>An absolute unit equal to about 1/72 of an inch. Use points when you want a precise cut (e.g. trim 50 points from each side). A standard letter page is 612 by 792 points.</dd>
                  </div>
                  <div>
                    <dt><strong>Aspect Ratio</strong></dt>
                    <dd>The ratio of the crop box&rsquo;s width to its height, like 1:1 (square), 16:9 (widescreen), or A4 (1:√2). Snapping to an aspect ratio locks the box to that shape as you drag.</dd>
                  </div>
                  <div>
                    <dt><strong>Page Slider</strong></dt>
                    <dd>The control under the preview that moves you from page to page, one at a time. Each page keeps its own crop box, so you can give page 1 a tight crop and page 2 a loose one.</dd>
                  </div>
                  <div>
                    <dt><strong>Specific Pages</strong></dt>
                    <dd>A page list like 1, 3, 5-7 — or simply the pages you drew a crop on. Pages with a crop get cropped; pages without one keep their original size.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>A JavaScript library that can read, modify, and write PDF files in the browser. We use it to load your PDF, set the crop boxes on the chosen pages, and save the cropped copy.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your cropped PDFs will look clean and read well:</p>
                <ul>
                  <li>
                    <strong>Test on one page first.</strong> Drop the PDF, pick Specific Pages, leave the range empty, draw a crop on one page only, click Crop PDF, and check the result. If the cut is right, go back and crop the rest.
                  </li>
                  <li>
                    <strong>Use the dark mask as a guide.</strong> The dark area outside your crop box is what gets hidden. If important content is darkened, drag the nearest handle outward until it is inside the bright box.
                  </li>
                  <li>
                    <strong>Snap to an aspect ratio for consistency.</strong> If you need every crop to be the same shape (say, 16:9 for slides), pick the aspect ratio before you drag. The box locks to that ratio as you resize.
                  </li>
                  <li>
                    <strong>Keep the original PDF.</strong> The tool builds a new cropped copy — your source file stays untouched on your device. Keep both so you can fall back if the crop was too aggressive.
                  </li>
                  <li>
                    <strong>Crop then compress for maximum savings.</strong> Cropping alone does not shrink the file size much — the hidden content is still inside. Run the cropped PDF through our PDF Compressor to strip redundant objects and get a leaner file.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most cropping problems:</p>
                <ul>
                  <li>
                    <strong>Cropping too aggressively.</strong> A tiny crop box cuts off content you wanted to keep. Always start with the default 85% box and shrink gradually, checking the dark mask as you go.
                  </li>
                  <li>
                    <strong>Forgetting which page you are on.</strong> The slider shows &ldquo;Page X of N&rdquo; — check it before you drag. The crop you draw always belongs to the page you are viewing.
                  </li>
                  <li>
                    <strong>Ignoring page rotation.</strong> If a page is rotated, the tool still maps your crop box to the correct spot — but always preview the result to be sure the crop landed where you expected.
                  </li>
                  <li>
                    <strong>Cropping all pages when you wanted specific.</strong> If only some pages need a trim, switch to Specific Pages. All Pages applies the crop you are viewing to every page in the document.
                  </li>
                </ul>

                <h3>PDF Cropper vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF cropper</strong> is the right tool when the visible area of a page is wrong — too much white space, an unwanted border, or a stray header. It changes what readers see without changing the underlying content. The trade-off is that the hidden content is still inside the file, so the size barely changes.
                </p>
                <p>
                  A <strong>PDF rotator</strong> changes the orientation of pages — useful when a scanned page comes out sideways. A <strong>PDF compressor</strong> shrinks file size without changing what readers see. Most users keep several tools around: the cropper for trimming edges, the rotator for fixing orientation, and the compressor for shaving bytes. Together they cover almost every layout and size problem a PDF can have.
                </p>

                <h3>Ready to Crop Your PDF?</h3>
                <p>
                  You now know what a PDF cropper is, how it works, who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your PDF onto the upload zone, slide through the pages, drag the 8 handles to draw each page&rsquo;s crop box, pick a page range, and click Crop PDF. In a few seconds you will have a new PDF with the chosen pages trimmed to the new size. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF cropper above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS
            ═══════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-crop/" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">
              Ready to Crop Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Drag to crop visually, slide 1-by-1 and give each page its own crop, type exact points, or snap to an aspect ratio. 100% browser-based using pdf-lib.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Crop className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-to-html/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to HTML</a>{' · '}
              <a href="/html-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">HTML to PDF</a>{' · '}
              <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
