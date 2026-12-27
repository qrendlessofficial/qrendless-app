'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfPageThumbRail from '@/components/shared/PdfPageThumbRail';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import { PdfSettingsPageNav, PdfSettingsZoom, PdfSettingsUndoRedo } from '@/components/shared/pdf-settings-controls';
import { usePdfDesktopShortcuts } from '@/hooks/use-pdf-desktop-shortcuts';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
import { PenTool, Calendar, Check, X, Loader2, Trash2, Upload, Image as ImageIcon, Type, Shield, MousePointerClick, Settings2, FileDown, FileText, Globe, CheckCircle2, Download, RotateCw, ArrowLeft, ArrowRight, Sparkles, Square, Bold, Italic, Underline, Copy, ChevronDown, LucideIcon } from '@/components/shared/sprite-icons';
import {
  getFontsByCategory,
  getFontById,
  getStandardFontEnum,
  FONT_FACE_CSS,
} from '@/lib/pdf-fonts';
import { measureTextTracked, drawTextTracked } from '@/lib/pdf-text-tracking';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { PDFName as PdfLibPDFName } from 'pdf-lib';
import { loadPdfjs } from '@/lib/pdfjs';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: PenTool, title: 'Three Ways to Sign', desc: 'Type your name in italic script, draw it with a finger or mouse, or upload a photo of your signature. Place it once — it appears on every page of the document automatically.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF and your signature never leave your device. All signing happens inside your browser. No upload, no server, no copies.', color: 'from-primary to-primary' },
  { icon: Settings2, title: 'Full Control', desc: '17 fonts with bold, italic, and underline, a background box, border, letter spacing, size, color, opacity, a 3×3 position grid, Mosaic tiling, and rotation — plus dates, initials, and check or cross marks.', color: 'from-amber-600 to-amber-500' },
  { icon: FileDown, title: 'Works Everywhere', desc: 'The signature is flattened into the PDF, so the signed file opens the same in every reader. Download instantly — no signup, no watermark.', color: 'from-teal-600 to-teal-500' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. The first page appears instantly. Your file stays on your device.' },
  { icon: PenTool, title: '2. Make Your Signature', desc: 'Type your name, draw on the pad, or upload an image. The live preview shows your exact style as you type. Click the page to place it, click again to move it, or use zone buttons for more copies.' },
  { icon: FileDown, title: '3. Apply and Download', desc: 'Click "Apply Signature & Download". The signature, date, and marks are drawn into the pages. Download the signed PDF.' },
];

const USE_CASES = [
  { icon: FileText, name: 'Contracts & Agreements', desc: 'Sign contracts, NDAs, and offer letters without printing. Place your signature on the signature line and stamp the date next to it.' },
  { icon: FileDown, name: 'Forms & Permissions', desc: 'Fill the signature box on school forms, waivers, and permission slips, then email the signed copy back the same minute.' },
  { icon: Check, name: 'Approvals & Checklists', desc: 'Check the approved items, cross out the rest, and stamp the date so the record stays clear for everyone.' },
  { icon: Globe, name: 'Remote Signing', desc: 'Sign from a phone or laptop anywhere. The signed PDF opens the same in every reader your counterparty uses.' },
  { icon: ImageIcon, name: 'Reuse Your Signature', desc: 'Upload a photo of your handwritten signature once, then place it as many times as you need while the tab is open.' },
  { icon: Shield, name: 'Private Documents', desc: 'Sensitive papers never touch a server. Everything happens in your browser, so medical or legal files stay yours.' },
];

const FAQ_ITEMS = [
  { q: 'Is a typed or drawn signature legally binding?', a: 'This tool creates a visible signature — text, an image, or marks — drawn into the PDF. Whether that counts as a legal signature depends on your country and the agreement. For digital certificates and audit trails, use specialised e-signature software.' },
  { q: 'Is my document private?', a: 'Yes. Your PDF and your signature never leave your device. All signing happens inside your browser with pdf-lib. No upload, no server, no copies.' },
  { q: 'Can I sign several pages?', a: 'Yes — automatically. Whatever you place (signature, initials, date, check, or cross) appears on every page of the document at the same relative spot. Move or resize it on any page and every page updates together — no extra clicks.', },
  { q: 'Does it work on scanned documents?', a: 'Yes. Scanned pages render on the preview like any other page, and your signature is drawn on top. Sign in the blank areas of the scan.' },
  { q: 'Does it work on phones and tablets?', a: 'Yes. The draw pad accepts finger and stylus input, and everything else works by tapping. Open the Settings pill on small screens to pick your signature options.' },
];

// ─── Types & constants ───────────────────────────────────────────────────────

interface Pt {
  x: number;
  y: number;
}

type PlaceKind = 'signature' | 'initials' | 'date' | 'check' | 'cross';
type SigMode = 'type' | 'draw' | 'upload';
type InitMode = 'type' | 'draw';
type SignZone = 'top-left' | 'top-center' | 'top-right' | 'left-center' | 'center' | 'right-center' | 'bottom-left' | 'bottom-center' | 'bottom-right';

interface SignItem {
  id: number;
  page: number;
  kind: 'typed' | 'initials-typed' | 'image' | 'initials-image' | 'date' | 'check' | 'cross';
  x: number; // left edge in VIEW-space PDF points (of the page it was placed on)
  y: number; // typed/date/marks: top edge · images: bottom edge (PDF points)
  text: string;
  size: number;
  color: string;
  dataUrl: string;
  wPt: number;
  aspect: number; // natural height / width
  s: number; // check/cross box size
  // Style snapshot taken at place time so already-placed items keep their look
  // when settings change. Same-to-same with the watermark stamp model.
  opacity: number; // 0.05..1
  rotation: number; // degrees, CCW in PDF space
  fontId: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  letterSpacing: number; // pt, -3..15 (typed text only)
  bgEnabled: boolean; // background box behind typed text
  bgColor: string;
  bgPadding: number; // pt 0..40
  borderEnabled: boolean; // outline around typed text box
  borderColor: string;
  borderWidth: number; // pt 0.5..10
  // REAL glyph box ratios measured at place time (ascent / descent in em).
  // Script fonts (Dancing Script, Great Vibes…) tower far above the old
  // 0.85/0.20 defaults — these make the background/border box hug the ink in
  // BOTH the live preview and the saved PDF. Absent = legacy 0.85/0.20.
  ascR?: number;
  descR?: number;
  // ─── Multi-page model: EVERY element automatically covers ALL pages ───
  // (zero-click signing: place once on the first page, it appears everywhere).
  // `page` is the ANCHOR page whose view-space (x, y) the item was placed in;
  // `vw`/`vh` are that page's scale-1 viewport size, so every other page
  // renders the element at the same RELATIVE position.
  vw: number; // anchor-page view width (scale-1 PDF points)
  vh: number; // anchor-page view height (scale-1 PDF points)
  allPages: boolean; // true = drawn on every page, not just the anchor page
}

interface SigImage {
  dataUrl: string;
  w: number;
  h: number;
}

const MAX_ITEMS = 200;
const CHECK_SIZE = 26;

// ─── Selection handle session (upgrade) ──────────────────────────────────
// Grabbing a corner resize handle or the rotation knob starts a pointer
// session described by this union; the overlay pointer handlers drive it.
type HandleSession =
  | { type: 'resize'; itemId: number; kind: SignItem['kind']; anchor: Pt; startDist: number; size0: number }
  | { type: 'rotate'; itemId: number; kind: SignItem['kind']; cx: number; cy: number; a0: number; rot0: number };

// Single-dimension size of an item — the value every resize path scales.
function itemSizeValue(it: SignItem): number {
  if (it.kind === 'image' || it.kind === 'initials-image') return it.wPt;
  if (it.kind === 'check' || it.kind === 'cross') return it.s;
  return it.size;
}

// Per-kind clamps for the corner resize handle (mirrors resizeItemTo).
function clampSizeForKind(kind: SignItem['kind'], value: number): number {
  if (kind === 'image' || kind === 'initials-image') return Math.round(clampv(value, 30, 400));
  if (kind === 'check' || kind === 'cross') return Math.round(clampv(value, 12, 96));
  return Math.round(clampv(value, 8, 144));
}

// Grab radius for selection handles: ~12 CSS px expressed in PDF points.
function handleGrabRadiusPt(S: number): number {
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  return (12 * dpr) / Math.max(0.1, S);
}

const PLACE_META: { value: PlaceKind; label: string; icon: LucideIcon }[] = [
  { value: 'signature', label: 'Signature', icon: PenTool },
  { value: 'initials', label: 'Initials', icon: Type },
  { value: 'date', label: 'Date', icon: Calendar },
  { value: 'check', label: 'Check mark', icon: Check },
  { value: 'cross', label: 'Cross mark', icon: X },
];

const SIG_MODES: { value: SigMode; label: string }[] = [
  { value: 'type', label: 'Type' },
  { value: 'draw', label: 'Draw' },
  { value: 'upload', label: 'Upload' },
];

const INIT_MODES: { value: InitMode; label: string }[] = [
  { value: 'type', label: 'Type' },
  { value: 'draw', label: 'Draw' },
];

const ITEM_ICON: Record<SignItem['kind'], LucideIcon> = {
  typed: PenTool,
  'initials-typed': Type,
  image: ImageIcon,
  'initials-image': ImageIcon,
  date: Calendar,
  check: Check,
  cross: X,
};

// ─── Ink palette — same-to-same 8-color grid with the watermark tool ────────
const PRESET_COLORS: { hex: string; name: string }[] = [
  { name: 'Black', hex: '#000000' },
  { name: 'Red', hex: '#FF0000' },
  { name: 'Orange', hex: '#FF8C00' },
  { name: 'Amber', hex: '#F59E0B' },
  { name: 'Green', hex: '#16A34A' },
  { name: 'Blue', hex: '#2563EB' },
  { name: 'Purple', hex: '#7C3AED' },
  { name: 'Gray', hex: '#6B7280' },
];

// ─── Signature style presets: one-tap curated looks (same pattern as the ────
// watermark's style presets). Each preset sets the full typed-signature look
// — font, style, size, ink color, opacity, rotation — using only the controls
// below, so everything stays editable afterwards.
type SigPresetConfig = {
  fontId: string;
  bold: boolean;
  italic: boolean;
  size: number;
  color: string;
  opacity: number; // 10..100
  rotation: number; // -180..180
};

const SIG_PRESETS: { id: string; name: string; blurb: string; config: SigPresetConfig }[] = [
  { id: 'classic-ink', name: 'Classic Ink', blurb: 'Times italic script, solid black', config: { fontId: 'times', bold: false, italic: true, size: 20, color: '#000000', opacity: 100, rotation: 0 } },
  { id: 'pen-blue', name: 'Pen Blue', blurb: 'Script pen look in blue', config: { fontId: 'dancing', bold: false, italic: false, size: 24, color: '#2563EB', opacity: 100, rotation: 0 } },
  { id: 'formal-slate', name: 'Formal Slate', blurb: 'Bold italic serif in slate', config: { fontId: 'times', bold: true, italic: true, size: 24, color: '#334155', opacity: 90, rotation: 0 } },
  { id: 'bold-marker', name: 'Bold Marker', blurb: 'Clean bold Helvetica', config: { fontId: 'helvetica', bold: true, italic: false, size: 20, color: '#000000', opacity: 100, rotation: 0 } },
  { id: 'angled-stamp', name: 'Angled Stamp', blurb: 'Courier stamp, tilted red', config: { fontId: 'courier', bold: true, italic: false, size: 18, color: '#FF0000', opacity: 85, rotation: -12 } },
  { id: 'ghost-sign', name: 'Ghost Sign', blurb: 'Faint large script', config: { fontId: 'greatvibes', bold: false, italic: false, size: 30, color: '#6B7280', opacity: 45, rotation: -4 } },
];

// ─── Position zones (3×3 grid — same-to-same with the watermark) ─────────────

const ZONE_ORDER: SignZone[] = [
  'top-left', 'top-center', 'top-right',
  'left-center', 'center', 'right-center',
  'bottom-left', 'bottom-center', 'bottom-right',
];

const ZONE_LABELS: Record<SignZone, string> = {
  'top-left': 'Top Left',
  'top-center': 'Top Center',
  'top-right': 'Top Right',
  'left-center': 'Left Center',
  center: 'Center',
  'right-center': 'Right Center',
  'bottom-left': 'Bottom Left',
  'bottom-center': 'Bottom Center',
  'bottom-right': 'Bottom Right',
};

// Center point of a zone cell in view space (y up).
function zoneCenterFor(zone: SignZone, vw: number, vh: number): Pt {
  const i = ZONE_ORDER.indexOf(zone);
  const col = i % 3;
  const row = Math.floor(i / 3); // 0 = top row
  return { x: (vw * (col * 2 + 1)) / 6, y: (vh * (5 - row * 2)) / 6 };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const m = hex.replace('#', '').match(/.{2}/g);
  if (!m || m.length < 3) return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(m[0], 16) / 255,
    g: parseInt(m[1], 16) / 255,
    b: parseInt(m[2], 16) / 255,
  };
}

function clampv(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

// Full WinAnsi (CP1252) printable charset. Standard PDF fonts cannot encode
// anything outside it — strip the rest before drawText.
const WINANSI_SAFE_RE = /[\u0020-\u007E\u00A0-\u00FF\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178]/;
function sanitizeWinAnsi(input: string): string {
  return Array.from(input).filter((ch) => WINANSI_SAFE_RE.test(ch)).join('');
}

function todayIso(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

// ─── Page-rotation compensation (same-to-same with the watermark engine) ─────
// pdf-lib draws in the page's UNROTATED coordinate space, while the preview
// (pdf.js viewport) shows the ROTATED view the user sees and clicks on. All
// placement coordinates are VIEW-space; the engine maps them into page space
// and adds the page rotation to the item rotation so everything renders
// upright exactly where the user placed it.
function norm360(a: number): number {
  return ((Math.round(a || 0) % 360) + 360) % 360;
}

function viewToPage(vx: number, vy: number, rt: number, W: number, H: number): Pt {
  switch (rt) {
    case 90: return { x: W - vy, y: vx };
    case 180: return { x: W - vx, y: H - vy };
    case 270: return { x: vy, y: H - vx };
    default: return { x: vx, y: vy };
  }
}

// ─── Fit to page (same-to-same with the watermark / PDFCraft formula) ────────
// The text size is computed so the line spans about half the page diagonal,
// per page. `glyphsPerPt` is the text width at 1 pt (no tracking); tracking
// is absolute pt, so it is divided by the intended size like the watermark
// measurer does.
function fitSizeForPt(glyphsPerPt: number, charCount: number, spacing: number, size: number, vw: number, vh: number): number {
  const widest1 = Math.max(0.01, glyphsPerPt + (spacing * Math.max(0, charCount - 1)) / Math.max(1, size));
  return Math.max(6, Math.min(300, (Math.hypot(vw, vh) * 0.5) / widest1));
}

// ─── Mosaic tiling (same-to-same with the watermark tile grid) ───────────────
// Returns TOP-LEFT anchors (view space, y up) for a centered, overlap-free
// tile grid of the given unrotated footprint, capped at 200 tiles.
function mosaicAnchorsFor(w: number, h: number, rotation: number, vw: number, vh: number, cap: number): Pt[] {
  if (w <= 0 || h <= 0 || vw <= 0 || vh <= 0 || cap <= 0) return [];
  const rad = (rotation * Math.PI) / 180;
  const c = Math.abs(Math.cos(rad));
  const s = Math.abs(Math.sin(rad));
  const rotW = w * c + h * s;
  const rotH = w * s + h * c;
  const gapX = Math.max(h * 0.6, rotW * 0.55);
  const gapY = Math.max(h * 0.8, rotH * 0.55);
  let stepX = Math.max(rotW + gapX, 12);
  let stepY = Math.max(rotH + gapY, 12);
  const tileCount = (span: number, step: number, tile: number) => Math.max(1, Math.floor((span - tile) / step) + 1);
  let nX = tileCount(vw, stepX, rotW);
  let nY = tileCount(vh, stepY, rotH);
  const MAX_TILES = 200;
  if (nX * nY > MAX_TILES) {
    const k = Math.sqrt((nX * nY) / MAX_TILES);
    stepX *= k;
    stepY *= k;
    nX = tileCount(vw, stepX, rotW);
    nY = tileCount(vh, stepY, rotH);
  }
  const gridW = (nX - 1) * stepX + rotW;
  const gridH = (nY - 1) * stepY + rotH;
  const startX = Math.max(0, (vw - gridW) / 2);
  const startY = Math.max(0, (vh - gridH) / 2);
  const out: Pt[] = [];
  for (let ix = 0; ix < nX; ix += 1) {
    for (let iy = 0; iy < nY; iy += 1) {
      out.push({
        x: clampv(startX + ix * stepX, 0, vw),
        y: clampv(startY + iy * stepY + rotH, 0, vh),
      });
      if (out.length >= cap) return out;
    }
  }
  return out;
}

// Rotate a PDF-space point around a center (CCW positive — same convention as
// pdf-lib's degrees(), so preview and engine always agree).
function rotAround(px: number, py: number, cx: number, cy: number, rad: number): Pt {
  const dx = px - cx;
  const dy = py - cy;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return { x: cx + dx * cos - dy * sin, y: cy + dx * sin + dy * cos };
}

// The pad shows a white background; the exported PNG keeps the ink and drops
// the near-white pixels so the placed signature does not cover the page.
function whiteToTransparent(src: HTMLCanvasElement): string {
  const off = document.createElement('canvas');
  off.width = src.width;
  off.height = src.height;
  const ctx = off.getContext('2d');
  if (!ctx) return src.toDataURL('image/png');
  ctx.drawImage(src, 0, 0);
  try {
    const img = ctx.getImageData(0, 0, off.width, off.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 242 && d[i + 1] > 242 && d[i + 2] > 242) d[i + 3] = 0;
    }
    ctx.putImageData(img, 0, 0);
  } catch {
    // keep the opaque version if the browser blocks pixel access
  }
  return off.toDataURL('image/png');
}

// Shared geometry so the canvas preview and the pdf-lib output match.
// baseline = ink top (item.y) − measured ascent, so the ink hangs from the
// stored top edge for every font — script fonts included (ascR-aware).
function typedGeom(item: SignItem, W: number, H: number, textW: number): { x: number; baseline: number } {
  const ascR = item.ascR ?? 0.85;
  const descR = item.descR ?? 0.2;
  return {
    x: clampv(item.x, 2, Math.max(2, W - textW - 2)),
    baseline: clampv(item.y - item.size * ascR, 2 + item.size * descR, H - 2),
  };
}

function imageGeom(item: SignItem, W: number, H: number): { x: number; y: number; w: number; h: number } {
  const w = Math.min(item.wPt, W);
  const h = w * item.aspect;
  return {
    x: clampv(item.x, 0, Math.max(0, W - w)),
    y: clampv(item.y, Math.min(h, H), H),
    w,
    h,
  };
}

function boxGeom(item: SignItem, W: number, H: number): { x: number; y: number } {
  return {
    x: clampv(item.x, 0, Math.max(0, W - item.s)),
    y: clampv(item.y, item.s, H),
  };
}

// Anchor footprint clamp — EVERY kind stores its ink box as [x, x+w] × [y-h, y]
// (typed/date/marks: y is the ink TOP edge; images: y is the BOTTOM edge — both
// make the box [y-h, y]). Clamping the whole ink box — not the raw anchor — is
// what lets a dragged or clicked element reach EVERY corner and area of the
// page without its ink being cut off at the edges.
function clampAnchorToPage(x: number, y: number, w: number, h: number, W: number, H: number): Pt {
  const ww = Math.max(1, w);
  const hh = Math.max(1, h);
  const nx = ww >= W ? (W - ww) / 2 : clampv(x, 0, W - ww);
  const ny = hh >= H ? (H + hh) / 2 : clampv(y, hh, H);
  return { x: nx, y: ny };
}

// Axis-aligned bounds of a rotated ink box — the selection/hit box must hug
// the drawn ink even when the element is rotated. (An AABB is symmetric, so
// the rotation sign does not change the result.)
function rotatedAabb(box: { x0: number; y0: number; x1: number; y1: number }, pivot: Pt, rotDeg: number): { x0: number; y0: number; x1: number; y1: number } {
  const rot = ((Math.round(rotDeg || 0)) % 360 + 360) % 360;
  if (rot === 0) return box;
  const rad = (rot * Math.PI) / 180;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const c of [{ x: box.x0, y: box.y0 }, { x: box.x1, y: box.y0 }, { x: box.x0, y: box.y1 }, { x: box.x1, y: box.y1 }]) {
    const r = rotAround(c.x, c.y, pivot.x, pivot.y, rad);
    if (r.x < x0) x0 = r.x;
    if (r.y < y0) y0 = r.y;
    if (r.x > x1) x1 = r.x;
    if (r.y > y1) y1 = r.y;
  }
  return { x0, y0, x1, y1 };
}

function checkLines(x: number, yTop: number, s: number): Array<{ a: Pt; b: Pt }> {
  return [
    { a: { x: x + 0.18 * s, y: yTop - 0.48 * s }, b: { x: x + 0.42 * s, y: yTop - 0.82 * s } },
    { a: { x: x + 0.42 * s, y: yTop - 0.82 * s }, b: { x: x + 0.88 * s, y: yTop - 0.16 * s } },
  ];
}

function crossLines(x: number, yTop: number, s: number): Array<{ a: Pt; b: Pt }> {
  return [
    { a: { x: x + 0.15 * s, y: yTop - 0.15 * s }, b: { x: x + 0.85 * s, y: yTop - 0.85 * s } },
    { a: { x: x + 0.85 * s, y: yTop - 0.15 * s }, b: { x: x + 0.15 * s, y: yTop - 0.85 * s } },
  ];
}

function itemLabel(it: SignItem): string {
  if (it.kind === 'typed') return `Signature — ${it.text}`;
  if (it.kind === 'initials-typed') return `Initials — ${it.text}`;
  if (it.kind === 'image') return 'Signature image';
  if (it.kind === 'initials-image') return 'Initials image';
  if (it.kind === 'date') return `Date — ${it.text}`;
  if (it.kind === 'check') return 'Check mark';
  return 'Cross mark';
}

// Canvas text measurement in points (preview-side twin of the pdf-lib
// measureTextTracked call the engine uses). Shared offscreen 2D context.
let measCtx: CanvasRenderingContext2D | null = null;
function measureTypedPt(text: string, cssFamily: string, bold: boolean, italic: boolean, size: number, spacing: number): number {
  if (!text) return 0;
  const chars = Array.from(text);
  if (!measCtx) {
    const c = document.createElement('canvas');
    measCtx = c.getContext('2d');
  }
  if (!measCtx) return chars.length * size * 0.55 + spacing * Math.max(0, chars.length - 1);
  measCtx.font = `${bold ? 'bold ' : ''}${italic ? 'italic ' : ''}${size}px ${cssFamily}`;
  let w = 0;
  for (const ch of chars) w += measCtx.measureText(ch).width;
  return w + spacing * Math.max(0, chars.length - 1);
}

// REAL glyph box ratios (ascent / descent in em) for the exact text — script
// fonts tower far above the 0.85/0.20 em defaults, which is why the old
// background/border box could not cover the ink. Both the live overlay and
// the pdf-lib engine read these ratios from the item snapshot, so the box
// hugs the ink in the preview AND in the saved PDF (big, small, any font).
function measureTypedBoxRatios(text: string, cssFamily: string, bold: boolean, italic: boolean, size: number): { ascR: number; descR: number } {
  const fallback = { ascR: 0.85, descR: 0.2 };
  if (!text || size <= 0) return fallback;
  if (!measCtx) {
    const c = document.createElement('canvas');
    measCtx = c.getContext('2d');
  }
  if (!measCtx) return fallback;
  const probe = 100; // measure at a fixed size, ratios are resolution-independent
  measCtx.font = `${bold ? 'bold ' : ''}${italic ? 'italic ' : ''}${probe}px ${cssFamily}`;
  const m = measCtx.measureText(text);
  const asc = m.actualBoundingBoxAscent;
  const desc = m.actualBoundingBoxDescent;
  if (!Number.isFinite(asc) || !Number.isFinite(desc) || asc <= 0 || desc <= 0) return fallback;
  return {
    ascR: Math.min(1.6, Math.max(0.5, asc / probe)),
    descR: Math.min(0.8, Math.max(0.08, desc / probe)),
  };
}

// ─── Dev-only self tests (zero cost in production builds) ────────────────────
// Engineering guarantee: the pure geometry/encoding helpers the tool relies
// on are checked on every dev boot. A failure is loud, never silent.
function runDevSelfTests(): void {
  if (process.env.NODE_ENV === 'production') return;
  const failures: string[] = [];
  const expect = (cond: boolean, name: string) => { if (!cond) failures.push(name); };
  // viewToPage mapping (identity + all three quarter turns)
  expect(viewToPage(10, 20, 0, 100, 200).x === 10 && viewToPage(10, 20, 0, 100, 200).y === 20, 'viewToPage identity');
  expect(viewToPage(0, 0, 90, 100, 200).x === 100 && viewToPage(0, 0, 90, 100, 200).y === 0, 'viewToPage rot90 origin');
  expect(viewToPage(100, 200, 180, 100, 200).x === 0 && viewToPage(100, 200, 180, 100, 200).y === 0, 'viewToPage rot180');
  expect(viewToPage(0, 0, 270, 100, 200).x === 0 && viewToPage(0, 0, 270, 100, 200).y === 200, 'viewToPage rot270');
  expect(Math.abs(viewToPage(50, 100, 90, 100, 200).x - (100 - 100)) < 1e-9, 'viewToPage rot90 center x');
  // Fit-to-page clamp (PDFCraft formula, 6..300 pt)
  const fit = fitSizeForPt(0.5, 5, 0, 20, 595, 842);
  expect(fit >= 6 && fit <= 300, 'fitSize within clamp');
  expect(fitSizeForPt(0.001, 1, 0, 20, 595, 842) === 300, 'fitSize upper clamp');
  expect(fitSizeForPt(100, 5, 0, 20, 595, 842) === 6, 'fitSize lower clamp');
  // Mosaic tiling: hard 200-tile valve + caller cap + inside-page anchors
  const tiles = mosaicAnchorsFor(20, 20, 0, 595, 842, 200);
  expect(tiles.length <= 200, 'mosaic valve cap');
  expect(tiles.every((t) => t.x >= 0 && t.x <= 595 && t.y >= 0 && t.y <= 842), 'mosaic anchors in bounds');
  expect(mosaicAnchorsFor(20, 20, 0, 595, 842, 5).length <= 5, 'mosaic caller cap');
  expect(mosaicAnchorsFor(20, 20, 45, 595, 842, 200).length <= 200, 'mosaic rotated cap');
  // Zone centers land inside the page
  expect(ZONE_ORDER.every((z) => { const c = zoneCenterFor(z, 595, 842); return c.x > 0 && c.x < 595 && c.y > 0 && c.y < 842; }), 'zone centers in page');
  // Ink-box clamp: anchor + footprint stays inside the page at every corner
  const cl = clampAnchorToPage(500, 800, 120, 40, 595, 842);
  expect(cl.x <= 595 - 120 && cl.y <= 842 && cl.y - 40 >= 0, 'clamp bottom-right corner');
  const cl2 = clampAnchorToPage(0, 0, 120, 40, 595, 842);
  expect(cl2.x === 0 && cl2.y === 40, 'clamp top-left corner');
  const cl3 = clampAnchorToPage(-50, 900, 700, 900, 595, 842);
  expect(Math.abs(cl3.x - (595 - 700) / 2) < 1e-9 && Math.abs(cl3.y - (842 + 900) / 2) < 1e-9, 'clamp oversized centers');
  // Rotated AABB: 90° swap of extents around the box center
  const rb = rotatedAabb({ x0: 10, y0: 10, x1: 30, y1: 50 }, { x: 20, y: 30 }, 90);
  expect(Math.abs((rb.x1 - rb.x0) - 40) < 1e-6 && Math.abs((rb.y1 - rb.y0) - 20) < 1e-6, 'rotated aabb extents');
  expect(rotatedAabb({ x0: 1, y0: 2, x1: 3, y1: 4 }, { x: 2, y: 3 }, 0).x0 === 1, 'rotated aabb identity');
  // Colors + encoding
  const red = hexToRgb('#FF0000');
  expect(red.r === 1 && red.g === 0 && red.b === 0, 'hexToRgb red');
  expect(sanitizeWinAnsi('ABé€9') === 'ABé€9', 'winansi keep safe chars');
  expect(sanitizeWinAnsi('a★b中') === 'ab', 'winansi strip unsafe chars');
  if (failures.length > 0) console.error('[pdf-sign] self-test FAILURES:', failures); // eslint-disable-line no-console
  else console.info('[pdf-sign] self-tests passed'); // eslint-disable-line no-console
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfSignClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canvasError, setCanvasError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [hasResult, setHasResult] = useState(false);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultName, setResultName] = useState('');
  const [resultSize, setResultSize] = useState(0);
  const [numPages, setNumPages] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [isRendering, setIsRendering] = useState(false);
  const [renderTick, setRenderTick] = useState(0);
  const [fitTick, setFitTick] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [zoom, setZoom] = useState(1); // 1 = fit width; 0.5..4

  // What to place + options
  const [placeKind, setPlaceKind] = useState<PlaceKind>('signature');
  const [sigMode, setSigMode] = useState<SigMode>('type');
  const [typedName, setTypedName] = useState('');
  const [inkHex, setInkHex] = useState<string>('#000000');
  const [sigTextSize, setSigTextSize] = useState<number>(20); // signature + date (8..144)
  const [sigWidthPt, setSigWidthPt] = useState<number>(140);
  const [dateValue, setDateValue] = useState<string>(() => todayIso());
  // Signature appearance details (Acrobat-style lines drawn under the signature):
  // reason, location, contact, plus a toggle for the "Reason: " style labels.
  const [sigReason, setSigReason] = useState('');
  const [sigLocation, setSigLocation] = useState('');
  const [sigContact, setSigContact] = useState('');
  const [showSigLabels, setShowSigLabels] = useState(true);
  const [drawnSig, setDrawnSig] = useState<SigImage | null>(null);
  const [uploadedSig, setUploadedSig] = useState<SigImage | null>(null);
  const [items, setItems] = useState<SignItem[]>([]);

  // Initials maker (separate from the signature — Type or Draw, smaller defaults)
  const [initMode, setInitMode] = useState<InitMode>('type');
  const [initText, setInitText] = useState('');
  const [initTextSize, setInitTextSize] = useState<number>(12);
  const [initWidthPt, setInitWidthPt] = useState<number>(70);
  const [initDrawn, setInitDrawn] = useState<SigImage | null>(null);

  // Style settings applied to NEWLY placed items (each item snapshots them,
  // same-to-same with the watermark stamp's look controls).
  const [inkOpacity, setInkOpacity] = useState<number>(100); // 10..100
  const [inkRotation, setInkRotation] = useState<number>(0); // -180..180
  const [fontId, setFontId] = useState<string>('dancing');
  const [sigBold, setSigBold] = useState<boolean>(false);
  const [sigItalic, setSigItalic] = useState<boolean>(false);
  const [sigUnderline, setSigUnderline] = useState<boolean>(false);
  const [sigLetterSpacing, setSigLetterSpacing] = useState<number>(0); // -3..15 pt
  const [sigBgEnabled, setSigBgEnabled] = useState<boolean>(false);
  const [sigBgColor, setSigBgColor] = useState<string>('#FFFFFF');
  const [sigBgPadding, setSigBgPadding] = useState<number>(4);
  const [sigBorderEnabled, setSigBorderEnabled] = useState<boolean>(false);
  const [sigBorderColor, setSigBorderColor] = useState<string>('#000000');
  const [sigBorderWidth, setSigBorderWidth] = useState<number>(1);
  const [sigFitToPage, setSigFitToPage] = useState<boolean>(false);
  const [posZone, setPosZone] = useState<SignZone>('center');
  const [mosaicOn, setMosaicOn] = useState<boolean>(false);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  // Undo / redo history: every mutation (place, remove, drag, resize) is
  // undoable, with a redo stack. Sidebar buttons read histLen.
  const pastRef = useRef<SignItem[][]>([]);
  const futureRef = useRef<SignItem[][]>([]);
  const [histLen, setHistLen] = useState<{ past: number; future: number }>({ past: 0, future: 0 });

  // Drag / pinch session for placed items — same-to-same with the watermark's
  // drag model: grab the stamp to move it, pinch or scroll on it to resize.
  const [isDraggingItem, setIsDraggingItem] = useState(false);
  const dragIdRef = useRef<number | null>(null);
  // Tap-to-place session: remember where the press started; the item is
  // placed on pointerUP only if the pointer never moved (a scroll gesture
  // cancels it instead of teleporting the signature).
  const pendingPlaceRef = useRef<{ x: number; y: number; clientX: number; clientY: number } | null>(null);
  const lastWheelHistoryAtRef = useRef(0);
  const dragMovedRef = useRef(false);
  const dragPinchRef = useRef<{ d0: number; s0: number } | null>(null);
  // Grab geometry for a drag session: pointer→anchor offset plus the ink-box
  // offset/size, so the element follows the finger EXACTLY (no jump on grab)
  // and its full ink box can reach every corner and area of the page.
  const dragGrabRef = useRef<{ offX: number; offY: number; dx: number; dy: number; w: number; h: number } | null>(null);
  const activePointersRef = useRef<Map<number, Pt>>(new Map());
  const sessionItemsRef = useRef<SignItem[] | null>(null);

  // ─── Selection model (upgrade): the selected item shows corner resize
  // handles, a rotation knob and a floating quick-action pill; Delete/
  // Backspace removes it. Cleared on page change, item removal, and undo.
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selectedIdRef = useRef<number | null>(null);
  const [selPill, setSelPill] = useState<{ left: number; top: number } | null>(null);
  const handleSessionRef = useRef<HandleSession | null>(null);
  useEffect(() => { selectedIdRef.current = selectedId; }, [selectedId]);

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sigFileRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
  const pageVpRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });
  const renderScaleRef = useRef<number>(0);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);
  // Loaded pdf.js document as STATE (not a ref) — the page-render effect must
  // re-run exactly when the document becomes available (fast multipage
  // flipping: one parse, many cheap getPage calls).
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const idRef = useRef(0);
  const padRef = useRef<HTMLCanvasElement | null>(null);
  const padActiveRef = useRef(false);
  const padLastRef = useRef<Pt | null>(null);
  const padStrokesRef = useRef(0);
  const initPadRef = useRef<HTMLCanvasElement | null>(null);
  const initPadActiveRef = useRef(false);
  const initPadLastRef = useRef<Pt | null>(null);
  const initPadStrokesRef = useRef(0);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const ttfCacheRef = useRef<Map<string, ArrayBuffer>>(new Map());

  const originalFile = files[0] ?? null;
  // Every element covers ALL pages automatically — the placed-items count for
  // the action hint is simply the document's page count.
  const pagesWithItems = items.length > 0 ? numPages : 0;
  // Ink applies to the typed signature, typed initials, date stamp, and marks —
  // not to the fixed-ink draw pads.
  const showInk =
    placeKind === 'signature' ? sigMode === 'type'
    : placeKind === 'initials' ? initMode === 'type'
    : true;
  // Font + text style sections apply to every kind of typed text (signature,
  // initials, and the date stamp) — same-to-same with the watermark's text
  // mode sections (logo mode hides them, drawn/uploaded signatures hide them).
  const textStyleRelevant =
    (placeKind === 'signature' && sigMode === 'type') ||
    (placeKind === 'initials' && initMode === 'type') ||
    placeKind === 'date';
  const fontDef = getFontById(fontId);

  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    setSettingsOpen(false);
  };

  // Dev-only self tests — run once per mount, silent in production.
  useEffect(() => {
    runDevSelfTests();
  }, []);

  // Make sure the picked premium font is really loaded before the canvas
  // measures/draws with it (canvas does not re-render on late font loads).
  useEffect(() => {
    const def = getFontById(fontId);
    if (def.source !== 'custom' || !def.ttfFile) return;
    let alive = true;
    const family = def.cssFamily.split(',')[0] || def.cssFamily;
    document.fonts.load(`16px ${family}`)
      .then(() => { if (alive) setRenderTick((t) => t + 1); })
      .catch(() => { /* font stays cached — next interaction re-measures */ });
    return () => { alive = false; };
  }, [fontId]);

  // ─── Undo / redo history ───────────────────────────────────────────────────
  const syncHist = useCallback(() => {
    setHistLen({ past: pastRef.current.length, future: futureRef.current.length });
  }, []);

  // Snapshot BEFORE a mutation; every mutation (place, remove, drag, resize)
  // goes through this so undo/redo always sees a consistent state.
  const pushHistory = useCallback((snapshot: SignItem[]) => {
    pastRef.current.push(snapshot);
    if (pastRef.current.length > 100) pastRef.current.shift();
    futureRef.current = [];
    syncHist();
  }, [syncHist]);

  // Mirror of items for handlers that must read the latest array even
  // inside one React batch (wheel history, back-to-back commits).
  const itemsRef = useRef<SignItem[]>(items);
  useEffect(() => { itemsRef.current = items; }, [items]);

  // Functional update: two commits in one React batch (fast double-tap,
  // click + wheel in the same frame) used to OVERWRITE each other because
  // the updater read the captured `items` state — silently losing an item.
  const commitItems = useCallback((updater: (prev: SignItem[]) => SignItem[]) => {
    pushHistory(itemsRef.current);
    setItems((prev) => {
      const next = updater(prev);
      itemsRef.current = next; // mirror stays exact even inside one batch
      return next;
    });
  }, [pushHistory]);

  const undoHistory = useCallback(() => {
    if (pastRef.current.length === 0) return;
    const prev = pastRef.current.pop() as SignItem[];
    futureRef.current.push(items);
    setItems(prev);
    syncHist();
    setCanvasError(null);
  }, [items, syncHist]);

  const redoHistory = useCallback(() => {
    if (futureRef.current.length === 0) return;
    const next = futureRef.current.pop() as SignItem[];
    pastRef.current.push(items);
    setItems(next);
    syncHist();
    setCanvasError(null);
  }, [items, syncHist]);

  const clearHistory = useCallback(() => {
    pastRef.current = [];
    futureRef.current = [];
    syncHist();
  }, [syncHist]);

  // ─── Style presets (truthful highlight, same-to-same with the watermark) ───
  const applyPreset = useCallback((preset: { id: string; config: SigPresetConfig }) => {
    const c = preset.config;
    setFontId(c.fontId);
    setSigBold(c.bold);
    setSigItalic(c.italic);
    setSigTextSize(c.size);
    setInkHex(c.color);
    setInkOpacity(c.opacity);
    setInkRotation(c.rotation);
    setSigLetterSpacing(0);
    setSigBgEnabled(false);
    setSigBorderEnabled(false);
    setSigFitToPage(false);
    setActivePresetId(preset.id);
    setCanvasError(null);
  }, []);

  // The active preset chip stays lit only while every preset-controlled
  // setting still matches exactly; any manual tweak drops the highlight.
  useEffect(() => {
    if (!activePresetId) return;
    const preset = SIG_PRESETS.find((p) => p.id === activePresetId);
    if (!preset) {
      setActivePresetId(null);
      return;
    }
    const c = preset.config;
    const match = fontId === c.fontId && sigBold === c.bold && sigItalic === c.italic && sigTextSize === c.size && inkHex === c.color && inkOpacity === c.opacity && inkRotation === c.rotation && sigLetterSpacing === 0 && !sigBgEnabled && !sigBorderEnabled && !sigFitToPage;
    if (!match) setActivePresetId(null);
  }, [activePresetId, fontId, sigBold, sigItalic, sigTextSize, inkHex, inkOpacity, inkRotation, sigLetterSpacing, sigBgEnabled, sigBorderEnabled, sigFitToPage]);

  // ─── Upload ────────────────────────────────────────────────────────────────
  const resetResult = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    setProgress(0);
  }, []);

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const pdfs = Array.from(newFiles).filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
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
    setError(null);
    setCanvasError(null);
    resetResult();
    setIsProcessing(false);
    setFiles([pdfs[0]]);
    setItems([]);
    setPageNum(1);
    setZoom(1);
    clearHistory();
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buf = await pdfs[0].arrayBuffer();
        const doc = await PDFDocument.load(new Uint8Array(buf), { ignoreEncryption: true });
        if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
        setNumPages(doc.getPageCount());
      } catch (err) {
        setNumPages(0);
        setError(err instanceof Error ? err.message : 'Could not read that PDF. Try a different file.');
      }
    })();
  }, [resetResult, clearHistory]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  }, [addFiles]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) addFiles(e.target.files);
    e.target.value = '';
  }, [addFiles]);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const clipItems = e.clipboardData?.items;
      if (!clipItems) return;
      for (let i = 0; i < clipItems.length; i += 1) {
        const it = clipItems[i];
        if (it.kind === 'file') {
          const file = it.getAsFile();
          if (file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
            addFiles([file]);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  useEffect(() => {
    return () => {
      if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(resultUrlRef.current);
      }
    };
  }, []);

  // ─── Page navigation ───────────────────────────────────────────────────────
  const goToPage = useCallback((n: number) => {
    if (!numPages) return;
    setPageNum(Math.min(Math.max(1, n), numPages));
  }, [numPages]);

  // ─── Load the PDF once per file (fast multipage flipping — no re-parse) ─────
  useEffect(() => {
    if (!originalFile || numPages <= 0) return;
    let cancelled = false;
    let task: { destroy: () => Promise<void> } | null = null;
    (async () => {
      try {
        const pdfjsLib = await loadPdfjs();
        const buf = await originalFile.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        task = loadingTask;
        const pdf = await loadingTask.promise;
        if (cancelled) {
          try { await loadingTask.destroy(); } catch { /* ignore */ }
          return;
        }
        setPdfDoc(pdf);
        setRenderTick((t) => t + 1);
      } catch (err) {
        console.warn('[pdf-sign] preview open failed:', err); // eslint-disable-line no-console
        if (!cancelled) setCanvasError('Preview unavailable — Apply still works.');
      }
    })();
    return () => {
      cancelled = true;
      setPdfDoc(null);
      if (task) { try { void task.destroy(); } catch { /* ignore */ } }
    };
  }, [originalFile, numPages]);

  // ─── Render the current page with pdfjs (reuses the loaded document) ────────
  useEffect(() => {
    if (numPages <= 0) return;
    let cancelled = false;
    (async () => {
      if (!pdfDoc) return; // loader effect triggers this effect when ready
      setIsRendering(true);
      try {
        const pageToRender = Math.max(1, Math.min(pageNum, pdfDoc.numPages));
        const page = await pdfDoc.getPage(pageToRender);
        const vp1 = page.getViewport({ scale: 1 });
        pageVpRef.current = { width: vp1.width, height: vp1.height };
        const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
        const box = pageBoxRef.current;
        const cssW = Math.max(220, Math.min((box?.clientWidth ?? 640) - 24, 900));
        const baseScale = Math.min(3, Math.max(0.5, (cssW * dpr) / Math.max(1, vp1.width)));
        const scale = Math.min(4, Math.max(0.3, baseScale * zoom));
        renderScaleRef.current = scale;
        const vp = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const overlay = overlayRef.current;
        if (!canvas || !overlay || cancelled) return;
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        overlay.width = canvas.width;
        overlay.height = canvas.height;
        canvas.style.width = `${Math.round(vp.width / dpr)}px`;
        canvas.style.height = `${Math.round(vp.height / dpr)}px`;
        overlay.style.width = canvas.style.width;
        overlay.style.height = canvas.style.height;
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) return;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const task = page.render({ canvasContext: ctx, viewport: vp, canvas });
        renderTaskRef.current = task;
        await task.promise;
        renderTaskRef.current = null;
        try { await page.cleanup(); } catch { /* ignore */ }
        if (!cancelled) setRenderTick((t) => t + 1);
      } catch (err) {
        // Preview errors are non-fatal — placement and Apply still work — but
        // they are never silent: surface the reason in the console.
        console.warn('[pdf-sign] page render failed:', err); // eslint-disable-line no-console
      } finally {
        if (!cancelled) setIsRendering(false);
      }
    })();
    return () => {
      cancelled = true;
      try { renderTaskRef.current?.cancel(); } catch { /* ignore */ }
    };
  }, [pdfDoc, numPages, pageNum, fitTick, zoom]);

  // Re-render on container resize (keeps fit-width correct)
  useEffect(() => {
    if (!originalFile) return;
    const box = pageBoxRef.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    let last = box.clientWidth;
    const ro = new ResizeObserver(() => {
      const w = box.clientWidth;
      if (Math.abs(w - last) > 8) {
        last = w;
        setFitTick((t) => t + 1);
      }
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, [originalFile]);

  // Ctrl/⌘ + wheel zooms the page (buttons in the preview corner do the same)
  useEffect(() => {
    const box = pageBoxRef.current;
    if (!box || !originalFile) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setZoom((z) => clampv(Math.round((z + (e.deltaY < 0 ? 0.1 : -0.1)) * 10) / 10, 0.5, 4));
    };
    box.addEventListener('wheel', onWheel, { passive: false });
    return () => box.removeEventListener('wheel', onWheel);
  }, [originalFile]);


  // ─── Image cache for overlay previews (capped — no unbounded memory) ────────
  const getImage = useCallback((dataUrl: string): HTMLImageElement | null => {
    const cached = imageCacheRef.current.get(dataUrl);
    if (cached) return cached.complete && cached.naturalWidth > 0 ? cached : null;
    if (imageCacheRef.current.size >= 40) {
      const oldest = imageCacheRef.current.keys().next().value;
      if (oldest !== undefined) imageCacheRef.current.delete(oldest);
    }
    const img = new Image();
    img.onload = () => setRenderTick((t) => t + 1);
    img.src = dataUrl;
    imageCacheRef.current.set(dataUrl, img);
    return null;
  }, []);

  // ─── Signature appearance detail lines (drawn under signature placements) ───
  const signatureDetailLines = useCallback((): string[] => {
    const lines: string[] = [];
    const r = sigReason.trim();
    const l = sigLocation.trim();
    const c = sigContact.trim();
    if (showSigLabels) {
      if (r) lines.push(`Reason: ${r}`);
      if (l) lines.push(`Location: ${l}`);
      if (c) lines.push(`Contact: ${c}`);
    } else {
      if (r) lines.push(r);
      if (l) lines.push(l);
      if (c) lines.push(c);
    }
    return lines;
  }, [sigReason, sigLocation, sigContact, showSigLabels]);

  // ─── Per-page view of an item (multi-page model) ───
  // Items anchored on page A render on page B at the same RELATIVE position:
  // x/y are mapped from the anchor viewport (item.vw/vh) into page B's own
  // viewport. On the anchor page (or for non-all-pages items) it is identity.
  const itemViewForPage = useCallback((item: SignItem, page: number): SignItem => {
    const vp = pageVpRef.current;
    if (item.page === page || item.allPages === false) return item;
    if (!(item.vw > 0 && item.vh > 0) || !(vp.width > 0 && vp.height > 0)) return item;
    return { ...item, x: (item.x / item.vw) * vp.width, y: (item.y / item.vh) * vp.height };
  }, []);

  // ─── Overlay: draw the placed items for the current page ───────────────────
  const redrawOverlay = useCallback(() => {
    const overlay = overlayRef.current;
    const vp = pageVpRef.current;
    const S = renderScaleRef.current;
    if (!overlay || vp.width <= 0 || vp.height <= 0 || S <= 0) return;
    const ctx = overlay.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    const pH = vp.height;
    const pW = vp.width;
    for (const rawItem of items) {
      if (!rawItem.allPages && rawItem.page !== pageNum) continue;
      const item = itemViewForPage(rawItem, pageNum);
      const alpha = clampv(item.opacity, 0.05, 1);
      const rot = (item.rotation ?? 0) * Math.PI / 180;
      switch (item.kind) {
        case 'typed':
        case 'initials-typed':
        case 'date': {
          if (!item.text) break;
          const def = getFontById(item.fontId);
          ctx.save();
          ctx.font = `${item.bold ? 'bold ' : ''}${item.italic ? 'italic ' : ''}${Math.max(6, item.size * S)}px ${def.cssFamily}`;
          ctx.textBaseline = 'alphabetic';
          // Measured width in points (tracking included — same twin math the
          // pdf-lib engine runs through measureTextTracked).
          const chars = Array.from(item.text);
          let glyphWpx = 0;
          if ((item.letterSpacing ?? 0) !== 0) {
            for (const ch of chars) glyphWpx += ctx.measureText(ch).width;
          } else {
            glyphWpx = ctx.measureText(item.text).width;
          }
          const textW = glyphWpx / S + (item.letterSpacing ?? 0) * Math.max(0, chars.length - 1);
          const g = typedGeom(item, pW, pH, textW);
          // Rotated text: pivot = the baseline-left anchor, same as the engine.
          ctx.translate(g.x * S, (pH - g.baseline) * S);
          ctx.rotate(-rot);
          // Background box + border — drawn BEFORE the text, hugging the
          // unrotated text box (same-to-same with the watermark engine).
          if (item.bgEnabled || item.borderEnabled) {
            const pad = Math.max(0, item.bgPadding) * S;
            // Real measured ink ratios + the engine's synthetic bold/italic
            // width extras — the box covers the full ink at any size/font,
            // same-to-same with the pdf-lib export below.
            const asc = item.size * (item.ascR ?? 0.85) * S;
            const desc = item.size * (item.descR ?? 0.2) * S;
            const synthBold = item.bold && def.source !== 'standard';
            const synthItalic = item.italic && def.source !== 'standard';
            const boldStrokeW = Math.max(0.35, item.size * 0.03);
            const boldExtraW = synthBold ? boldStrokeW * 0.66 : 0;
            const italicExtraW = synthItalic ? item.size * 0.85 * Math.tan((12 * Math.PI) / 180) : 0;
            const rectW = (textW + boldExtraW + italicExtraW) * S + pad * 2;
            const rectH = asc + desc + pad * 2;
            if (item.bgEnabled) {
              ctx.fillStyle = item.bgColor;
              ctx.fillRect(-pad, -(asc + pad), rectW, rectH);
            }
            if (item.borderEnabled) {
              ctx.strokeStyle = item.borderColor;
              ctx.lineWidth = Math.max(0.5, item.borderWidth) * S;
              ctx.strokeRect(-pad, -(asc + pad), rectW, rectH);
            }
          }
          ctx.fillStyle = item.color;
          ctx.globalAlpha = alpha;
          if ((item.letterSpacing ?? 0) !== 0) {
            // Per-character draw — mirrors drawTextTracked in the engine.
            let cursor = 0;
            for (const ch of chars) {
              ctx.fillText(ch, cursor, 0);
              cursor += ctx.measureText(ch).width + item.letterSpacing * S;
            }
          } else {
            ctx.fillText(item.text, 0, 0);
          }
          if (item.underline) {
            ctx.strokeStyle = item.color;
            ctx.lineWidth = Math.max(0.5, item.size / 18) * S;
            ctx.beginPath();
            ctx.moveTo(0, item.size * 0.18 * S);
            ctx.lineTo(textW * S, item.size * 0.18 * S);
            ctx.stroke();
          }
          ctx.restore();
          if (item.kind === 'typed') {
            // Signature appearance detail lines stay horizontal (Acrobat-style).
            const details = signatureDetailLines();
            ctx.globalAlpha = alpha;
            ctx.font = `${Math.max(4, 7 * S)}px Helvetica, Arial, sans-serif`;
            ctx.textBaseline = 'alphabetic';
            ctx.fillStyle = item.color;
            let dy = g.baseline - item.size * 0.35 - 10;
            for (const line of details) {
              const clean = sanitizeWinAnsi(line);
              if (clean) ctx.fillText(clean, g.x * S, (pH - Math.max(6, dy)) * S);
              dy -= 10;
            }
            ctx.globalAlpha = 1;
          }
          break;
        }
        case 'image':
        case 'initials-image': {
          const img = getImage(item.dataUrl);
          if (!img) break;
          const g = imageGeom(item, pW, pH);
          // Rotation pivot = the PDF anchor (bottom-left of the image rect),
          // the same convention the engine's drawImage rotate uses.
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(g.x * S, (pH - (g.y - g.h)) * S);
          ctx.rotate(-rot);
          ctx.drawImage(img, 0, -g.h * S, g.w * S, g.h * S);
          ctx.restore();
          if (item.kind === 'image') {
            // Signature appearance detail lines under the signature image.
            const details = signatureDetailLines();
            ctx.globalAlpha = alpha;
            ctx.font = `${Math.max(4, 7 * S)}px Helvetica, Arial, sans-serif`;
            ctx.textBaseline = 'alphabetic';
            ctx.fillStyle = item.color;
            let dy = g.y - g.h - 10;
            for (const line of details) {
              const clean = sanitizeWinAnsi(line);
              if (clean) ctx.fillText(clean, g.x * S, (pH - Math.max(6, dy)) * S);
              dy -= 10;
            }
            ctx.globalAlpha = 1;
          }
          break;
        }
        case 'check':
        case 'cross': {
          const g = boxGeom(item, pW, pH);
          const lines = item.kind === 'check' ? checkLines(g.x, g.y, item.s) : crossLines(g.x, g.y, item.s);
          // Rotate around the mark's center — same math as the PDF engine.
          const cx = g.x + item.s / 2;
          const cy = g.y - item.s / 2;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = item.color;
          ctx.lineWidth = Math.max(1.5, 3 * S);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (const seg of lines) {
            const a = rotAround(seg.a.x, seg.a.y, cx, cy, rot);
            const b = rotAround(seg.b.x, seg.b.y, cx, cy, rot);
            ctx.beginPath();
            ctx.moveTo(a.x * S, (pH - a.y) * S);
            ctx.lineTo(b.x * S, (pH - b.y) * S);
            ctx.stroke();
          }
          ctx.restore();
          break;
        }
      }
    }

    // ─── Selection UI (upgrade): dashed border, corner resize handles and a
    // rotation knob around the selected item — drawn in device px like the
    // items above, using the shared hit-box geometry. ───
    const selRaw = selectedId !== null ? items.find((it) => it.id === selectedId) : null;
    const selItem = selRaw && (selRaw.allPages !== false || selRaw.page === pageNum) ? itemViewForPage(selRaw, pageNum) : null;
    if (selItem) {
      const box = itemHitBoxRef.current(selItem, S);
      if (box) {
        const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
        const hsSz = Math.max(6, 9 * dpr);
        const knobR = Math.max(4, 5.5 * dpr);
        ctx.save();
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = Math.max(1, 1.5 * dpr);
        ctx.setLineDash([5 * dpr, 4 * dpr]);
        ctx.strokeRect(box.x0 * S, (pH - box.y1) * S, (box.x1 - box.x0) * S, (box.y1 - box.y0) * S);
        ctx.setLineDash([]);
        const stemX = ((box.x0 + box.x1) / 2) * S;
        const topY = (pH - box.y1) * S;
        ctx.beginPath();
        ctx.moveTo(stemX, topY);
        ctx.lineTo(stemX, topY - 22 * dpr);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(stemX, topY - 22 * dpr, knobR, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.stroke();
        const selCorners: Array<[number, number]> = [
          [box.x0, box.y1], [box.x1, box.y1], [box.x0, box.y0], [box.x1, box.y0],
        ];
        for (const cpt of selCorners) {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.rect(cpt[0] * S - hsSz / 2, (pH - cpt[1]) * S - hsSz / 2, hsSz, hsSz);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }, [items, pageNum, getImage, signatureDetailLines, selectedId, itemViewForPage]);

  useEffect(() => {
    redrawOverlay();
  }, [redrawOverlay, renderTick]);

  // ─── Live style preview: WYSIWYG of exactly what the next click places ───
  // Instantly reflects every panel setting (text, font, ink color, size,
  // bold/italic/underline, spacing, background, border, opacity, rotation)
  // with zero clicks — the old flow only showed the result after the user
  // clicked the page, which also stacked duplicate copies.
  const livePrevRef = useRef<HTMLCanvasElement | null>(null);
  const drawLivePreview = useCallback(() => {
    const c = livePrevRef.current;
    if (!c) return;
    const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    const W = 360;
    const H = 88;
    if (c.width !== Math.round(W * dpr)) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    const cx = W / 2;
    const cy = H / 2;
    const alpha = clampv(inkOpacity, 10, 100) / 100;
    const rot = (inkRotation || 0) * Math.PI / 180;

    const drawPlaceholder = (msg: string) => {
      ctx.save();
      ctx.fillStyle = '#9ca3af';
      ctx.font = '12px Helvetica, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(msg, cx, cy + 4);
      ctx.restore();
    };

    if (placeKind === 'check' || placeKind === 'cross') {
      const s = 36;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);
      ctx.rotate(-rot);
      ctx.strokeStyle = inkHex;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const lines = placeKind === 'check' ? checkLines(-s / 2, s / 2, s) : crossLines(-s / 2, s / 2, s);
      for (const seg of lines) {
        ctx.beginPath();
        ctx.moveTo(seg.a.x, -seg.a.y);
        ctx.lineTo(seg.b.x, -seg.b.y);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Image-kind previews (drawn / uploaded signature or initials).
    const previewImgSrc = placeKind === 'signature' && sigMode === 'draw' ? drawnSig
      : placeKind === 'signature' && sigMode === 'upload' ? uploadedSig
        : placeKind === 'initials' && initMode === 'draw' ? initDrawn
          : null;
    if (previewImgSrc) {
      const img = getImage(previewImgSrc.dataUrl);
      if (img) {
        const maxW = W * 0.62;
        const maxH = H * 0.62;
        const fit = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
        const w = img.naturalWidth * fit;
        const h = img.naturalHeight * fit;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(cx, cy);
        ctx.rotate(-rot);
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
        ctx.restore();
      } else {
        drawPlaceholder('Loading preview…');
      }
      return;
    }

    // Typed text previews (signature / initials / date).
    const text = placeKind === 'signature' && sigMode === 'type' ? sanitizeWinAnsi(typedName).trim()
      : placeKind === 'initials' && initMode === 'type' ? sanitizeWinAnsi(initText).trim()
        : placeKind === 'date' ? sanitizeWinAnsi(dateValue.trim() || todayIso())
          : '';
    if (!text) {
      drawPlaceholder(placeKind === 'signature' && sigMode === 'type' ? 'Type your name — preview updates instantly'
        : placeKind === 'initials' && initMode === 'type' ? 'Type your initials to see the preview'
          : 'Pick Type or draw a signature to see the preview');
      return;
    }
    const size = Math.max(6, placeKind === 'initials' ? initTextSize : sigTextSize);
    const chars = Array.from(text);
    const spacing = sigLetterSpacing || 0;
    ctx.save();
    ctx.font = `${sigBold ? 'bold ' : ''}${sigItalic ? 'italic ' : ''}${size}px ${fontDef.cssFamily}`;
    ctx.textBaseline = 'alphabetic';
    let glyphWpx = 0;
    if (spacing !== 0) {
      for (const ch of chars) glyphWpx += ctx.measureText(ch).width;
    } else {
      glyphWpx = ctx.measureText(text).width;
    }
    const totalW = glyphWpx + spacing * Math.max(0, chars.length - 1);
    const asc = size * 0.85;
    const desc = size * 0.20;
    const pad = (sigBgEnabled || sigBorderEnabled)
      ? Math.max(0, sigBgPadding) + (sigBorderEnabled ? Math.max(0.5, sigBorderWidth) : 0)
      : 0;
    const boxW = totalW + pad * 2;
    const boxH = asc + desc + pad * 2;
    const fit = Math.min((W * 0.86) / boxW, (H * 0.72) / boxH, 1);
    ctx.translate(cx, cy);
    ctx.rotate(-rot);
    ctx.scale(fit, fit);
    ctx.globalAlpha = alpha;
    if (sigBgEnabled) {
      ctx.fillStyle = sigBgColor;
      ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
    }
    if (sigBorderEnabled) {
      ctx.strokeStyle = sigBorderColor;
      ctx.lineWidth = Math.max(0.5, sigBorderWidth);
      ctx.strokeRect(-boxW / 2, -boxH / 2, boxW, boxH);
    }
    const baseline = -boxH / 2 + pad + asc;
    const startX = -totalW / 2;
    ctx.fillStyle = inkHex;
    if (spacing !== 0) {
      let cursor = startX;
      for (const ch of chars) {
        ctx.fillText(ch, cursor, baseline);
        cursor += ctx.measureText(ch).width + spacing;
      }
    } else {
      ctx.fillText(text, startX, baseline);
    }
    if (sigUnderline) {
      ctx.strokeStyle = inkHex;
      ctx.lineWidth = Math.max(0.5, size / 18);
      ctx.beginPath();
      ctx.moveTo(startX, baseline + size * 0.18);
      ctx.lineTo(startX + totalW, baseline + size * 0.18);
      ctx.stroke();
    }
    ctx.restore();
  }, [placeKind, sigMode, initMode, typedName, initText, dateValue, inkHex, sigTextSize, initTextSize, sigBold, sigItalic, sigUnderline, sigLetterSpacing, sigBgEnabled, sigBgColor, sigBgPadding, sigBorderEnabled, sigBorderColor, sigBorderWidth, inkOpacity, inkRotation, fontDef.cssFamily, drawnSig, uploadedSig, initDrawn, getImage]);

  useEffect(() => {
    drawLivePreview();
  }, [drawLivePreview, renderTick]);

  // ─── Click the page to place the selected item ─────────────────────────────
  const clientToPdf = useCallback((clientX: number, clientY: number): Pt | null => {
    const overlay = overlayRef.current;
    const vp = pageVpRef.current;
    if (!overlay || vp.width <= 0 || vp.height <= 0) return null;
    const rect = overlay.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const px = clampv((clientX - rect.left) / rect.width, 0, 1);
    const py = clampv((clientY - rect.top) / rect.height, 0, 1);
    return { x: px * vp.width, y: vp.height - py * vp.height };
  }, []);

  // ─── Hit-testing placed items (drag / pinch / wheel resize) ────────────────
  const itemHitBox = useCallback((item: SignItem, S: number): { x0: number; y0: number; x1: number; y1: number } | null => {
    const overlay = overlayRef.current;
    const vp = pageVpRef.current;
    if (!overlay || vp.width <= 0 || vp.height <= 0 || S <= 0) return null;
    const ctx = overlay.getContext('2d');
    if (!ctx) return null;
    const pH = vp.height;
    const pW = vp.width;
    if (item.kind === 'typed' || item.kind === 'initials-typed' || item.kind === 'date') {
      if (!item.text) return null;
      const def = getFontById(item.fontId);
      // EXACT same font string + measurement as redrawOverlay — the selection
      // box must hug the drawn ink. The old fixed 0.85/0.35/0.2 em guesses let
      // script-font ascenders/descenders (Dancing Script, Great Vibes…)
      // overflow the dashed box and "break" the text structure while dragging.
      ctx.save();
      ctx.font = `${item.bold ? 'bold ' : ''}${item.italic ? 'italic ' : ''}${Math.max(6, item.size * S)}px ${def.cssFamily}`;
      const chars = Array.from(item.text);
      let glyphWpx = 0;
      if ((item.letterSpacing ?? 0) !== 0) {
        for (const ch of chars) glyphWpx += ctx.measureText(ch).width;
      } else {
        glyphWpx = ctx.measureText(item.text).width;
      }
      ctx.restore();
      const textW = glyphWpx / S + (item.letterSpacing ?? 0) * Math.max(0, chars.length - 1);
      const g = typedGeom(item, pW, pH, textW);
      // REAL measured ink ratios (ascR/descR) — same snapshot the draw and the
      // pdf-lib export use — plus the synthetic bold/italic width extras so
      // the box covers the full ink at any size, font, or style.
      const asc = item.size * (item.ascR ?? 0.85);
      const desc = item.size * (item.descR ?? 0.2);
      const synthBold = item.bold && def.source !== 'standard';
      const synthItalic = item.italic && def.source !== 'standard';
      const boldStrokeW = Math.max(0.35, item.size * 0.03);
      const boldExtraW = synthBold ? boldStrokeW * 0.66 : 0;
      const italicExtraW = synthItalic ? item.size * 0.85 * Math.tan((12 * Math.PI) / 180) : 0;
      const inkTop = g.baseline + asc;
      const inkBottom = g.baseline - desc;
      let x0 = g.x;
      let x1 = g.x + textW + boldExtraW + italicExtraW;
      let y0 = inkBottom;
      let y1 = inkTop;
      // Background box / border padding extends the grab area to match the ink.
      const pad = (item.bgEnabled || item.borderEnabled)
        ? Math.max(0, item.bgPadding) + (item.borderEnabled ? Math.max(0.5, item.borderWidth) : 0)
        : 0;
      if (pad > 0) {
        x0 -= pad;
        x1 += pad;
        y0 -= pad;
        y1 += pad;
      }
      if (item.underline) y0 = Math.min(y0, g.baseline - item.size * 0.18 - 2);
      if (item.kind === 'typed') {
        // Signature appearance detail lines hang below the ink — include them.
        const n = signatureDetailLines().length;
        if (n > 0) y0 = Math.min(y0, g.baseline - item.size * 0.35 - 10 - 7 * n - 2);
      }
      // Rotation-aware bounds: pivot matches the draw path (baseline-left).
      return rotatedAabb({ x0, y0, x1, y1 }, { x: g.x, y: g.baseline }, item.rotation ?? 0);
    }
    if (item.kind === 'image' || item.kind === 'initials-image') {
      const g = imageGeom(item, pW, pH);
      return rotatedAabb({ x0: g.x, y0: g.y - g.h, x1: g.x + g.w, y1: g.y }, { x: g.x, y: g.y - g.h }, item.rotation ?? 0);
    }
    const g = boxGeom(item, pW, pH);
    return rotatedAabb({ x0: g.x, y0: g.y - item.s, x1: g.x + item.s, y1: g.y }, { x: g.x + item.s / 2, y: g.y - item.s / 2 }, item.rotation ?? 0);
  }, [signatureDetailLines]);

  // Mirror for redrawOverlay, which is declared earlier in the file — the
  // same always-fresh-ref pattern as findItemAtRef below (keeps redraw's
  // deps array free of a value defined after it).
  const itemHitBoxRef = useRef(itemHitBox);
  itemHitBoxRef.current = itemHitBox;

  // Hit-test the selection UI (corner resize handles + rotation knob) of the
  // selected item. Returns the session to start, or null when the pointer is
  // not on a handle.
  const hitTestSelectionHandles = useCallback((item: SignItem, pt: Pt): HandleSession | null => {
    const S = renderScaleRef.current;
    const box = itemHitBox(item, S);
    if (!box) return null;
    const r = handleGrabRadiusPt(S);
    const corners: Array<{ p: Pt; o: Pt }> = [
      { p: { x: box.x0, y: box.y1 }, o: { x: box.x1, y: box.y0 } },
      { p: { x: box.x1, y: box.y1 }, o: { x: box.x0, y: box.y0 } },
      { p: { x: box.x0, y: box.y0 }, o: { x: box.x1, y: box.y1 } },
      { p: { x: box.x1, y: box.y0 }, o: { x: box.x0, y: box.y1 } },
    ];
    for (const c of corners) {
      if (Math.hypot(pt.x - c.p.x, pt.y - c.p.y) <= r) {
        return { type: 'resize', itemId: item.id, kind: item.kind, anchor: c.o, startDist: Math.max(4, Math.hypot(pt.x - c.o.x, pt.y - c.o.y)), size0: itemSizeValue(item) };
      }
    }
    // Rotation knob floats ~22 CSS px above the top-center of the (unrotated)
    // box — the exact offset the overlay draws it at.
    const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    const cx = (box.x0 + box.x1) / 2;
    const cy = box.y1 + (22 * dpr) / Math.max(0.1, S);
    if (Math.hypot(pt.x - cx, pt.y - cy) <= r * 1.25) {
      return { type: 'rotate', itemId: item.id, kind: item.kind, cx, cy, a0: Math.atan2(pt.y - cy, pt.x - cx), rot0: item.rotation ?? 0 };
    }
    return null;
  }, [itemHitBox]);

  // Topmost item under a PDF-space point (reverse order = last drawn wins).
  const findItemAt = useCallback((x: number, y: number): SignItem | null => {
    const S = renderScaleRef.current;
    for (let i = items.length - 1; i >= 0; i -= 1) {
      const raw = items[i];
      if (!raw.allPages && raw.page !== pageNum) continue;
      const item = itemViewForPage(raw, pageNum);
      const box = itemHitBox(item, S);
      if (!box) continue;
      if (x >= box.x0 - 3 && x <= box.x1 + 3 && y >= box.y0 - 3 && y <= box.y1 + 3) return raw;
    }
    return null;
  }, [items, pageNum, itemHitBox, itemViewForPage]);

  // Resize an item to an absolute value with per-kind clamps (wheel / pinch).
  const resizeItemTo = useCallback((id: number, value: number) => {
    setItems((prev) => prev.map((it) => {
      if (it.id !== id) return it;
      if (it.kind === 'typed' || it.kind === 'initials-typed' || it.kind === 'date') return { ...it, size: clampv(Math.round(value), 8, 144) };
      if (it.kind === 'image' || it.kind === 'initials-image') return { ...it, wPt: clampv(Math.round(value), 30, 400) };
      return { ...it, s: clampv(Math.round(value), 12, 96) };
    }));
  }, []);

  // Corner resize keeps the matching sidebar control in sync so the live
  // restyle effect (which rebuilds items from the panel settings) agrees
  // with the size the user just set instead of reverting it.
  const syncSizeSetting = useCallback((kind: SignItem['kind'], value: number) => {
    if (kind === 'typed' || kind === 'date') {
      if (sigFitToPage) setSigFitToPage(false); // manual size wins over auto-fit
      setSigTextSize(value);
    } else if (kind === 'initials-typed') {
      if (sigFitToPage) setSigFitToPage(false);
      setInitTextSize(value);
    } else if (kind === 'image') {
      setSigWidthPt(value);
    } else if (kind === 'initials-image') {
      setInitWidthPt(value);
    }
    // check/cross marks have no sidebar size control — the snapshot model
    // keeps their size until the next restyle (same as wheel resize today).
  }, [sigFitToPage]);

  // ─── Current item builder: what the panel settings would place right now ───
  // Pure builder shared by every placement path (page click, zone tap, Mosaic)
  // and by the live preview. No anchors, no commit; returns null (with a real
  // error message set) when the current settings can't produce an item.
  const buildCurrentItem = useCallback((quiet = false, kindOverride?: PlaceKind): { created: Omit<SignItem, 'x' | 'y'>; footprint: { w: number; h: number } } | null => {
    // kindOverride lets the element-type buttons place the NEW kind inside
    // the same handler that calls setPlaceKind (state has not committed yet).
    const pk = kindOverride ?? placeKind;
    const vp = pageVpRef.current;
    if (!vp.width || !vp.height) return null;
    const style = {
      opacity: clampv(inkOpacity, 10, 100) / 100,
      rotation: inkRotation,
      fontId,
      bold: sigBold,
      italic: sigItalic,
      underline: sigUnderline,
      letterSpacing: sigLetterSpacing,
      bgEnabled: sigBgEnabled,
      bgColor: sigBgColor,
      bgPadding: sigBgPadding,
      borderEnabled: sigBorderEnabled,
      borderColor: sigBorderColor,
      borderWidth: sigBorderWidth,
      // Multi-page model: every new element automatically covers ALL pages.
      // The current page becomes the anchor whose viewport (vw/vh) defines the
      // relative position every other page maps into.
      vw: vp.width,
      vh: vp.height,
      allPages: true,
    };
    let newItem: Omit<SignItem, 'x' | 'y'> | null = null;
    let footprint: { w: number; h: number } = { w: 0, h: 0 };

    if (pk === 'signature') {
      if (sigMode === 'type') {
        const name = sanitizeWinAnsi(typedName).trim();
        if (!name) {
          if (!quiet) setCanvasError('Type your name first, then place it.');
          return null;
        }
        const chars = Array.from(name).length;
        const size = sigFitToPage
          ? Math.round(fitSizeForPt(measureTypedPt(name, fontDef.cssFamily, sigBold, sigItalic, 100, 0) / 100, chars, sigLetterSpacing, sigTextSize, vp.width, vp.height))
          : sigTextSize;
        const textW = measureTypedPt(name, fontDef.cssFamily, sigBold, sigItalic, size, sigLetterSpacing);
        const boxR = measureTypedBoxRatios(name, fontDef.cssFamily, sigBold, sigItalic, size);
        footprint = { w: textW, h: (boxR.ascR + boxR.descR) * size };
        newItem = { id: 0, page: pageNum, kind: 'typed', text: name, size, color: inkHex, dataUrl: '', wPt: 0, aspect: 0, s: 0, ascR: boxR.ascR, descR: boxR.descR, ...style };
      } else {
        const sig = sigMode === 'draw' ? drawnSig : uploadedSig;
        if (!sig) {
          if (!quiet) setCanvasError(sigMode === 'draw' ? 'Draw your signature on the pad first.' : 'Upload a signature image first.');
          return null;
        }
        const h = sigWidthPt * (sig.h / Math.max(1, sig.w));
        footprint = { w: sigWidthPt, h };
        newItem = { id: 0, page: pageNum, kind: 'image', text: '', size: 0, color: inkHex, dataUrl: sig.dataUrl, wPt: sigWidthPt, aspect: sig.h / Math.max(1, sig.w), s: 0, ...style, letterSpacing: 0, bgEnabled: false, borderEnabled: false };
      }
    } else if (pk === 'initials') {
      if (initMode === 'type') {
        const text = sanitizeWinAnsi(initText).trim();
        if (!text) {
          if (!quiet) setCanvasError('Type your initials first, then place them.');
          return null;
        }
        const chars = Array.from(text).length;
        const size = sigFitToPage
          ? Math.round(fitSizeForPt(measureTypedPt(text, fontDef.cssFamily, sigBold, sigItalic, 100, 0) / 100, chars, sigLetterSpacing, initTextSize, vp.width, vp.height))
          : initTextSize;
        const textW = measureTypedPt(text, fontDef.cssFamily, sigBold, sigItalic, size, sigLetterSpacing);
        const boxR = measureTypedBoxRatios(text, fontDef.cssFamily, sigBold, sigItalic, size);
        footprint = { w: textW, h: (boxR.ascR + boxR.descR) * size };
        newItem = { id: 0, page: pageNum, kind: 'initials-typed', text, size, color: inkHex, dataUrl: '', wPt: 0, aspect: 0, s: 0, ascR: boxR.ascR, descR: boxR.descR, ...style };
      } else {
        const ini = initDrawn;
        if (!ini) {
          if (!quiet) setCanvasError('Draw your initials on the pad first.');
          return null;
        }
        const h = initWidthPt * (ini.h / Math.max(1, ini.w));
        footprint = { w: initWidthPt, h };
        newItem = { id: 0, page: pageNum, kind: 'initials-image', text: '', size: 0, color: inkHex, dataUrl: ini.dataUrl, wPt: initWidthPt, aspect: ini.h / Math.max(1, ini.w), s: 0, ...style, letterSpacing: 0, bgEnabled: false, borderEnabled: false };
      }
    } else if (pk === 'date') {
      const text = sanitizeWinAnsi(dateValue.trim() || todayIso());
      const chars = Array.from(text).length;
      const size = sigFitToPage
        ? Math.round(fitSizeForPt(measureTypedPt(text, fontDef.cssFamily, sigBold, sigItalic, 100, 0) / 100, chars, sigLetterSpacing, sigTextSize, vp.width, vp.height))
        : sigTextSize;
      const textW = measureTypedPt(text, fontDef.cssFamily, sigBold, sigItalic, size, sigLetterSpacing);
      const boxR = measureTypedBoxRatios(text, fontDef.cssFamily, sigBold, sigItalic, size);
      footprint = { w: textW, h: (boxR.ascR + boxR.descR) * size };
      newItem = { id: 0, page: pageNum, kind: 'date', text, size, color: inkHex, dataUrl: '', wPt: 0, aspect: 0, s: 0, ascR: boxR.ascR, descR: boxR.descR, ...style };
    } else {
      footprint = { w: CHECK_SIZE, h: CHECK_SIZE };
      newItem = { id: 0, page: pageNum, kind: pk === 'check' ? 'check' : 'cross', text: '', size: 0, color: inkHex, dataUrl: '', wPt: 0, aspect: 0, s: CHECK_SIZE, ...style, letterSpacing: 0, bgEnabled: false, borderEnabled: false };
    }
    if (!newItem) return null;
    const created = newItem;
    return { created, footprint };
  }, [pageNum, dateValue, drawnSig, uploadedSig, fontDef.cssFamily, fontId, inkHex, inkOpacity, inkRotation, initDrawn, initMode, initText, initTextSize, initWidthPt, placeKind, sigBgColor, sigBgEnabled, sigBgPadding, sigBold, sigBorderColor, sigBorderEnabled, sigBorderWidth, sigFitToPage, sigItalic, sigLetterSpacing, sigMode, sigTextSize, sigUnderline, sigWidthPt, typedName]);

  // ─── Placement: shared path for page clicks, zone taps, and Mosaic ──────
  // Every path produces the same snapshot-rich items, goes through
  // commitItems (one undo step), and reports real errors — never silently.
  const buildAndPlace = useCallback((clickPt: Pt | null, zone: SignZone | null): boolean => {
    const vp = pageVpRef.current;
    if (!vp.width || !vp.height) {
      setCanvasError('Preview still loading — try again.');
      return false;
    }
    if (items.length >= MAX_ITEMS) {
      setCanvasError(`Item limit reached (${MAX_ITEMS}). Remove some first.`);
      return false;
    }
    const built = buildCurrentItem();
    if (!built) return false;
    const { created, footprint } = built;
    const anchors: Pt[] = [];
    if (mosaicOn) {
      const room = MAX_ITEMS - items.length;
      const tiles = mosaicAnchorsFor(footprint.w, footprint.h, inkRotation, vp.width, vp.height, Math.min(200, room));
      if (tiles.length === 0) {
        setCanvasError('No room for more tiles — remove some first.');
        return false;
      }
      anchors.push(...tiles);
    } else if (zone) {
      const c = zoneCenterFor(zone, vp.width, vp.height);
      anchors.push({ x: c.x - footprint.w / 2, y: c.y + footprint.h / 2 });
    } else if (clickPt) {
      anchors.push(clickPt);
    } else {
      return false;
    }

    const toAdd: SignItem[] = anchors.map((a) => {
      // Top-left mode (zone / mosaic): the anchor is the footprint's top-left
      // corner, so image kinds get their bottom edge (the pdf-lib drawImage
      // pivot) at anchor.y - h. Click mode passes the raw point for every kind
      // (existing behavior: bottom edge of an image sits at the pointer).
      const topLeftMode = mosaicOn || zone !== null;
      const isImageKind = created.kind === 'image' || created.kind === 'initials-image';
      const rawY = isImageKind && topLeftMode ? a.y - footprint.h : a.y;
      // Clamp the whole ink footprint into the page — not just the anchor —
      // so the element can sit flush against every corner and edge.
      const c = clampAnchorToPage(a.x, rawY, footprint.w, footprint.h, vp.width, vp.height);
      return { ...created, id: (idRef.current += 1), x: Math.round(c.x), y: Math.round(c.y) };
    });
    setCanvasError(null);
    commitItems((prev) => [...prev, ...toAdd]);
    return true;
  }, [items, commitItems, buildCurrentItem, mosaicOn, inkRotation]);

  // ─── Page click: place once, then move — never stack duplicates ────────
  // The item kinds the CURRENT panel mode places (shared by page clicks,
  // zone taps, and the live-restyle effect).
  const currentKindList = useCallback((): SignItem['kind'][] => {
    return placeKind === 'signature'
      ? (sigMode === 'type' ? ['typed'] : ['image'])
      : placeKind === 'initials'
        ? (initMode === 'type' ? ['initials-typed'] : ['initials-image'])
        : placeKind === 'date' ? ['date'] : placeKind === 'check' ? ['check'] : ['cross'];
  }, [placeKind, sigMode, initMode]);

  // Word/Smallpdf model: an empty-page click places the styled item; when the
  // same kind is already placed, the click MOVES + restyles that item instead,
  // so trying colors or fonts never piles up copies. Zone buttons follow the
  // same move-first model; only Mosaic adds copies on purpose.
  const placeOrMove = useCallback((pt: Pt): boolean => {
    const kinds = currentKindList();
    let targetId: number | null = null;
    for (let i = items.length - 1; i >= 0; i -= 1) {
      if (kinds.includes(items[i].kind)) { targetId = items[i].id; break; }
    }
    if (targetId === null) return buildAndPlace(pt, null);
    const built = buildCurrentItem();
    if (!built) return false; // builder already surfaced the real error
    const tid = targetId;
    const vp = pageVpRef.current;
    const created = built.created;
    // Clamp the whole ink footprint so the element lands flush against any
    // corner, and re-anchor to THIS page: the move propagates to every page
    // at the same relative position.
    const c = clampAnchorToPage(pt.x, pt.y, built.footprint.w, built.footprint.h, vp.width, vp.height);
    commitItems((prev) => prev.map((it) => (it.id === tid
      ? { ...created, id: it.id, page: pageNum, vw: vp.width, vh: vp.height, x: Math.round(c.x), y: Math.round(c.y) }
      : it)));
    setCanvasError(null);
    return true;
  }, [items, buildAndPlace, buildCurrentItem, commitItems, pageNum, currentKindList]);

  // Zone taps: MOVE the same-kind item to the zone when one is already on
  // the page (same never-stack model as page clicks) — a fresh copy is only
  // placed when none of this kind exists yet.
  const placeOrMoveZone = useCallback((zone: SignZone): boolean => {
    const kinds = currentKindList();
    let targetId: number | null = null;
    for (let i = items.length - 1; i >= 0; i -= 1) {
      if (kinds.includes(items[i].kind)) { targetId = items[i].id; break; }
    }
    if (targetId === null) return buildAndPlace(null, zone);
    const built = buildCurrentItem();
    if (!built) return false; // builder already surfaced the real error
    const vp = pageVpRef.current;
    const c0 = zoneCenterFor(zone, vp.width, vp.height);
    const anchorX = c0.x - built.footprint.w / 2;
    const anchorY = c0.y + built.footprint.h / 2;
    const isImageKind = built.created.kind === 'image' || built.created.kind === 'initials-image';
    const rawY = isImageKind ? anchorY - built.footprint.h : anchorY;
    const cc = clampAnchorToPage(anchorX, rawY, built.footprint.w, built.footprint.h, vp.width, vp.height);
    const tid = targetId;
    commitItems((prev) => prev.map((it) => (it.id === tid
      ? { ...built.created, id: it.id, page: pageNum, vw: vp.width, vh: vp.height, x: Math.round(cc.x), y: Math.round(cc.y) }
      : it)));
    setCanvasError(null);
    return true;
  }, [items, currentKindList, buildAndPlace, buildCurrentItem, commitItems, pageNum]);

  // ─── Instant live placement (upgrade) ───────────────────────────────
  // Default anchor: UPPER area of the page — ink top ~8% below the top edge,
  // centered — so a freshly placed signature is visible immediately, no
  // scrolling and no hunting (fix: it used to land near the bottom edge).
  // Each placement on the page cascades a few points so stacked elements
  // never sit pixel-identical on top of each other. Every kind stores its
  // ink-top edge as y (the ink hangs below it), so anchoring y near the top
  // of the y-up space puts the ink near the top of the view for text, marks,
  // and images alike.
  const defaultAnchorFor = useCallback((footprint: { w: number; h: number }): Pt => {
    const vp = pageVpRef.current;
    const n = itemsRef.current.filter((it) => it.page === pageNum).length;
    const step = n % 5;
    const topOffset = vp.height * 0.08;
    return {
      x: clampv(Math.round((vp.width - footprint.w) / 2 + step * 16), 0, Math.round(vp.width)),
      y: clampv(Math.round(vp.height - topOffset - step * 9), Math.round(footprint.h), Math.round(vp.height)),
    };
  }, [pageNum]);

  // Places what the panel currently describes onto the ACTIVE page without a
  // click. 'reuse-or-create' updates/reuses a same-kind item already on this
  // page (typing / draw / upload never pile duplicates); 'always-new' is for
  // the explicit element-type clicks (Initials / Date / Check / Cross).
  // The created item is auto-selected.
  const instantPlace = useCallback((mode: 'reuse-or-create' | 'always-new', kindOverride?: PlaceKind): boolean => {
    const vp = pageVpRef.current;
    if (!vp.width || !vp.height) return false;
    const built = buildCurrentItem(true, kindOverride); // quiet — never nags
    if (!built) return false;
    const kind = built.created.kind;
    if (mode === 'reuse-or-create') {
      for (let i = itemsRef.current.length - 1; i >= 0; i -= 1) {
        const it = itemsRef.current[i];
        // Items cover ALL pages — reuse the same kind regardless of which page
        // it was anchored on, so typing on page 2 never spawns a duplicate.
        if (it.kind === kind) {
          // Content + style are kept live-synced by the restyle effect; just
          // make sure it is selected (only when nothing else is).
          if (selectedIdRef.current === null) setSelectedId(it.id);
          setCanvasError(null);
          return true;
        }
      }
    }
    if (itemsRef.current.length >= MAX_ITEMS) {
      setCanvasError(`Item limit reached (${MAX_ITEMS}). Remove some first.`);
      return false;
    }
    const a = defaultAnchorFor(built.footprint);
    const item: SignItem = { ...built.created, id: (idRef.current += 1), x: a.x, y: a.y };
    commitItems((prev) => [...prev, item]);
    setSelectedId(item.id);
    setCanvasError(null);
    // The fresh item sits near the page top — scroll the preview pane there
    // so it is visible the instant it lands (no searching for it).
    requestAnimationFrame(() => {
      try { pageBoxRef.current?.scrollTo({ top: 0, behavior: 'smooth' }); } catch { /* ignore */ }
    });
    return true;
  }, [buildCurrentItem, commitItems, defaultAnchorFor]);

  // Type mode: ~120ms after the last keystroke the signature lands on the
  // active page — reused when one of the same kind is already there. The
  // name guard keeps page flips and unrelated setting tweaks from re-placing.
  const lastNamePlacedRef = useRef('');
  useEffect(() => {
    if (placeKind !== 'signature' || sigMode !== 'type') return;
    const name = sanitizeWinAnsi(typedName).trim();
    if (!name || lastNamePlacedRef.current === name) return;
    const t = setTimeout(() => {
      lastNamePlacedRef.current = name;
      instantPlace('reuse-or-create');
    }, 120);
    return () => clearTimeout(t);
  }, [typedName, placeKind, sigMode, instantPlace]);

  // Draw pads (signature + initials) and the Upload tab: the finished stroke
  // or the picked file places the element immediately. A last-placed key
  // guards against re-placing the same image when tabs are switched.
  const lastAutoPlaceKeyRef = useRef('');
  useEffect(() => {
    const src = placeKind === 'signature' && sigMode === 'draw' ? drawnSig
      : placeKind === 'signature' && sigMode === 'upload' ? uploadedSig
        : placeKind === 'initials' && initMode === 'draw' ? initDrawn : null;
    if (!src) return;
    const key = `${placeKind}|${sigMode}|${initMode}|${src.dataUrl.length}|${src.dataUrl.slice(-48)}`;
    if (lastAutoPlaceKeyRef.current === key) return;
    lastAutoPlaceKeyRef.current = key;
    // Prime the preview image cache BEFORE placing — the decode completes
    // async and bumps renderTick, so the overlay never shows a blank frame.
    getImage(src.dataUrl);
    instantPlace('reuse-or-create');
  }, [drawnSig, uploadedSig, initDrawn, placeKind, sigMode, initMode, instantPlace, getImage]);

  // ─── Live restyle: changing ANY setting instantly updates every placed
  // item of the current kind (position and page untouched). This is what
  // makes "pick a color / font / size" apply to the signature already on
  // the page — the old snapshot model kept the stale look until re-click.
  useEffect(() => {
    if (isDraggingItem) return;
    const kinds = currentKindList();
    if (!items.some((it) => kinds.includes(it.kind))) return;
    const built = buildCurrentItem(true); // quiet: no error spam while typing
    if (!built) return;
    const { created } = built;
    setItems((prev) => prev.map((it) => (kinds.includes(it.kind)
      // Position and anchor viewport stay untouched — only the look rebuilds.
      ? { ...created, id: it.id, page: it.page, x: it.x, y: it.y, vw: it.vw, vh: it.vh }
      : it)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: fires on EVERY settings change
  }, [typedName, initText, dateValue, drawnSig, uploadedSig, inkHex, inkOpacity, inkRotation, fontId, sigBold, sigItalic, sigUnderline, sigLetterSpacing, sigBgEnabled, sigBgColor, sigBgPadding, sigBorderEnabled, sigBorderColor, sigBorderWidth, sigFitToPage, sigTextSize, initTextSize, sigWidthPt, initWidthPt, placeKind, sigMode, initMode, isDraggingItem, currentKindList, buildCurrentItem]);

  // ─── Pointer on the page: place, drag, or pinch-resize ─────────────────────
  // Same-to-same with the watermark stamp model:
  //   · click / tap an empty spot → place the selected item there
  //   · pointer down on a placed item → drag it anywhere in real time
  //   · second finger on a grabbed item → pinch scales its size
  //   · wheel over a placed item → fine resize (own listener below)
  const handleOverlayPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isProcessing || isRendering || isDraggingItem) return;
    const pt = clientToPdf(e.clientX, e.clientY);
    if (!pt) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Second finger while an item is already grabbed → convert to a pinch.
    if (dragIdRef.current !== null && activePointersRef.current.size >= 2) {
      const grabbed = items.find((it) => it.id === dragIdRef.current);
      if (grabbed) {
        pendingPlaceRef.current = null;
        const pts = Array.from(activePointersRef.current.values());
        const d0 = Math.max(1, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
        const s0 = (grabbed.kind === 'image' || grabbed.kind === 'initials-image') ? grabbed.wPt : (grabbed.kind === 'check' || grabbed.kind === 'cross') ? grabbed.s : grabbed.size;
        dragPinchRef.current = { d0, s0 };
        dragMovedRef.current = false;
        sessionItemsRef.current = items;
        return;
      }
    }
    if (activePointersRef.current.size >= 2) return;

    // ─── Selection handles (upgrade): corner resize + rotation knob win over
    // item hits when a selection is active on this page. ───
    let startedHandleSession = false;
    const selIdNow = selectedIdRef.current;
    if (selIdNow !== null && activePointersRef.current.size === 1) {
      const selRaw = items.find((it) => it.id === selIdNow);
      const sel = selRaw && (selRaw.allPages !== false || selRaw.page === pageNum) ? itemViewForPage(selRaw, pageNum) : null;
      if (sel) {
        const session = hitTestSelectionHandles(sel, pt);
        if (session) {
          e.preventDefault();
          pendingPlaceRef.current = null;
          dragIdRef.current = null;
          dragPinchRef.current = null;
          dragMovedRef.current = false;
          sessionItemsRef.current = items;
          handleSessionRef.current = session;
          setIsDraggingItem(true);
          try { overlayRef.current?.setPointerCapture(e.pointerId); } catch { /* ignore */ }
          try { overlayRef.current?.style.setProperty('touch-action', 'none'); } catch { /* ignore */ }
          startedHandleSession = true;
        }
      }
    }

    const hit = startedHandleSession ? null : findItemAt(pt.x, pt.y);
    if (hit) {
      // DRAG session: document-level pointermove updates the item in real time.
      e.preventDefault();
      pendingPlaceRef.current = null;
      dragIdRef.current = hit.id;
      dragMovedRef.current = false;
      dragPinchRef.current = null;
      sessionItemsRef.current = items;
      // Grab-offset geometry: the element keeps its exact grab point under the
      // pointer (no jump), and the ink box can later be clamped flush against
      // every corner and edge of the page.
      const hitView = itemViewForPage(hit, pageNum);
      const hb = itemHitBox(hitView, renderScaleRef.current);
      dragGrabRef.current = hb ? {
        offX: pt.x - hitView.x,
        offY: pt.y - hitView.y,
        dx: hb.x0 - hitView.x,
        dy: hb.y1 - hitView.y,
        w: hb.x1 - hb.x0,
        h: hb.y1 - hb.y0,
      } : null;
      setSelectedId(hit.id); // tap = select: handles + quick-action pill follow
      setIsDraggingItem(true);
      // Pointer capture keeps the grab on the overlay even when the finger
      // drifts outside the canvas (desktop + touch), and touch-action none
      // stops scrolling from fighting the drag. Released on pointerup.
      try { overlayRef.current?.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      try { overlayRef.current?.style.setProperty('touch-action', 'none'); } catch { /* ignore */ }
    } else if (!startedHandleSession && (e.isPrimary || e.pointerType === 'mouse')) {
      // Tap-to-place: REMEMBER the spot, then place on pointerup only if the
      // pointer never moved. A scroll gesture (finger moves) is handed back
      // to the browser — scrolling no longer teleports the signature.
      pendingPlaceRef.current = { x: pt.x, y: pt.y, clientX: e.clientX, clientY: e.clientY };
    }

    const onMove = (ev: PointerEvent) => {
      if (!activePointersRef.current.has(ev.pointerId)) return;
      activePointersRef.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      const pend = pendingPlaceRef.current;
      if (pend && Math.hypot(ev.clientX - pend.clientX, ev.clientY - pend.clientY) > 7) {
        pendingPlaceRef.current = null; // it became a scroll gesture
      }
      // ─── Corner resize / rotation-handle session (selection upgrade) ───
      const hs = handleSessionRef.current;
      if (hs) {
        // History snapshot on the FIRST real change of the session.
        if (!dragMovedRef.current && sessionItemsRef.current) {
          pushHistory(sessionItemsRef.current);
        }
        dragMovedRef.current = true;
        const p2 = clientToPdf(ev.clientX, ev.clientY);
        if (!p2) return;
        if (hs.type === 'resize') {
          // Aspect-locked scale: every kind stores a single size dimension,
          // so the corner drag scales it uniformly from the opposite corner.
          const d = Math.hypot(p2.x - hs.anchor.x, p2.y - hs.anchor.y);
          const v = clampSizeForKind(hs.kind, hs.size0 * Math.max(0.05, d / hs.startDist));
          resizeItemTo(hs.itemId, v);
          syncSizeSetting(hs.kind, v);
        } else {
          // Rotation knob: angle delta around the item center, CCW positive —
          // the same convention as pdf-lib degrees() in the export engine.
          const a = Math.atan2(p2.y - hs.cy, p2.x - hs.cx);
          let nr = Math.round(hs.rot0 + ((a - hs.a0) * 180) / Math.PI);
          nr = ((nr % 360) + 540) % 360 - 180;
          setItems((prev) => prev.map((it) => (it.id === hs.itemId ? { ...it, rotation: nr } : it)));
          setInkRotation(nr); // keep the sidebar slider + live restyle in sync
        }
        return;
      }
      const target = dragIdRef.current;
      if (target === null) return;
      // History snapshot on the FIRST real change of the session (lazy, so a
      // plain tap without movement never pollutes the undo stack).
      if (!dragMovedRef.current && sessionItemsRef.current) {
        pushHistory(sessionItemsRef.current);
      }
      if (dragPinchRef.current && activePointersRef.current.size >= 2) {
        const pts = Array.from(activePointersRef.current.values());
        const d = Math.max(1, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
        dragMovedRef.current = true;
        resizeItemTo(target, dragPinchRef.current.s0 * (d / dragPinchRef.current.d0));
        return;
      }
      const p2 = clientToPdf(ev.clientX, ev.clientY);
      if (!p2) return;
      dragMovedRef.current = true;
      const vp = pageVpRef.current;
      // Move by the GRAB OFFSET (pointer never jumps the ink) and clamp the
      // whole ink box — so the element reaches every corner and area of the
      // page. Re-anchor to THIS page: the move propagates to all pages.
      const grab = dragGrabRef.current;
      let nx = p2.x;
      let ny = p2.y;
      if (grab) {
        const cc = clampAnchorToPage(p2.x - grab.offX + grab.dx, p2.y - grab.offY + grab.dy, grab.w, grab.h, vp.width, vp.height);
        nx = cc.x - grab.dx;
        ny = cc.y - grab.dy;
      }
      setItems((prev) => prev.map((it) => (it.id === target
        ? { ...it, page: pageNum, vw: vp.width, vh: vp.height, x: Math.round(nx), y: Math.round(ny) }
        : it)));
    };
    const onUp = (ev: PointerEvent) => {
      activePointersRef.current.delete(ev.pointerId);
      if (activePointersRef.current.size === 0) {
        const pending = pendingPlaceRef.current;
        pendingPlaceRef.current = null;
        const hadHandle = handleSessionRef.current !== null;
        handleSessionRef.current = null;
        // A clean tap (no movement, no drag): with a selection active it
        // REPOSITIONS the selected element to the exact spot (size kept) and
        // hides the selection borders; without one it keeps the existing
        // place-or-move add-flow.
        if (pending && dragIdRef.current === null) {
          const selId = selectedIdRef.current;
          if (selId !== null) {
            const selRaw = itemsRef.current.find((it) => it.id === selId);
            if (selRaw && (selRaw.allPages !== false || selRaw.page === pageNum)) {
              const vp = pageVpRef.current;
              const v = itemViewForPage(selRaw, pageNum);
              const hb = itemHitBoxRef.current(v, renderScaleRef.current);
              const bw = hb ? hb.x1 - hb.x0 : 1;
              const bh = hb ? hb.y1 - hb.y0 : 1;
              // Tap = drop the selected element with its anchor at the tap
              // point, ink box clamped flush inside the page, re-anchored to
              // this page so every page follows.
              const cc = clampAnchorToPage(pending.x, pending.y, bw, bh, vp.width, vp.height);
              commitItems((prev) => prev.map((it) => (it.id === selId
                ? { ...it, page: pageNum, vw: vp.width, vh: vp.height, x: Math.round(cc.x), y: Math.round(cc.y) }
                : it)));
            }
            setSelectedId(null);
          } else {
            placeOrMove({ x: pending.x, y: pending.y });
          }
        }
        dragIdRef.current = null;
        dragPinchRef.current = null;
        dragGrabRef.current = null;
        sessionItemsRef.current = null;
        setIsDraggingItem(false);
        try { overlayRef.current?.style.setProperty('touch-action', 'pan-y'); } catch { /* ignore */ }
        if (dragMovedRef.current || hadHandle) setRenderTick((t) => t + 1);
        dragMovedRef.current = false;
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onUp);
      }
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
  }, [clientToPdf, placeOrMove, findItemAt, hitTestSelectionHandles, syncSizeSetting, commitItems, pageNum, isDraggingItem, isProcessing, isRendering, items, pushHistory, resizeItemTo, itemViewForPage, itemHitBox]);

  // ─── Wheel resize on placed items (non-passive, watermark same-to-same) ────
  // Over an item → preventDefault + resize; elsewhere the page scrolls on.
  // Ctrl/⌘ + wheel is reserved for page zoom and never resizes.
  const findItemAtRef = useRef(findItemAt);
  findItemAtRef.current = findItemAt;
  const isBusyRef = useRef(false);
  isBusyRef.current = isProcessing || isRendering;
  useEffect(() => {
    const el = overlayRef.current;
    if (!el || !originalFile) return;
    const onWheel = (e: WheelEvent) => {
      if (isBusyRef.current) return;
      if (e.ctrlKey || e.metaKey) return; // page zoom wins
      const vp = pageVpRef.current;
      if (vp.width <= 0) return;
      const pt = clientToPdf(e.clientX, e.clientY);
      if (!pt) return;
      const hit = findItemAtRef.current(pt.x, pt.y);
      if (!hit) return;
      e.preventDefault();
      const nowMs = performance.now();
      if (nowMs - lastWheelHistoryAtRef.current > 800) {
        // One undo step per ~0.8s of wheel resizing (per-tick snapshots
        // would flood the history).
        lastWheelHistoryAtRef.current = nowMs;
        pushHistory(itemsRef.current);
      }
      const cur = (hit.kind === 'image' || hit.kind === 'initials-image') ? hit.wPt : (hit.kind === 'check' || hit.kind === 'cross') ? hit.s : hit.size;
      const step = (hit.kind === 'image' || hit.kind === 'initials-image') ? 5 : (hit.kind === 'check' || hit.kind === 'cross') ? 2 : 1;
      resizeItemTo(hit.id, cur + (e.deltaY < 0 ? step : -step));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [originalFile, clientToPdf, resizeItemTo, pushHistory]);

  // ─── Signature pad (Draw tab) ──────────────────────────────────────────────
  const initPad = useCallback(() => {
    const c = padRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#111827';
  }, []);

  useEffect(() => {
    if (sigMode === 'draw') initPad();
  }, [sigMode, initPad]);

  const padPos = (e: React.PointerEvent<HTMLCanvasElement>): Pt | null => {
    const c = padRef.current;
    if (!c) return null;
    const rect = c.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: clampv(((e.clientX - rect.left) / rect.width) * c.width, 0, c.width),
      y: clampv(((e.clientY - rect.top) / rect.height) * c.height, 0, c.height),
    };
  };

  const handlePadDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = padRef.current;
    const p = padPos(e);
    if (!c || !p) return;
    try { c.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    padActiveRef.current = true;
    padLastRef.current = p;
    padStrokesRef.current += 1;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#111827';
    ctx.fill();
  };

  const handlePadMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!padActiveRef.current) return;
    const c = padRef.current;
    const p = padPos(e);
    const last = padLastRef.current;
    if (!c || !p || !last) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    padLastRef.current = p;
  };

  const handlePadUp = () => {
    if (!padActiveRef.current) return;
    padActiveRef.current = false;
    padLastRef.current = null;
    const c = padRef.current;
    if (!c) return;
    if (padStrokesRef.current === 0) {
      setDrawnSig(null);
      return;
    }
    const sigDataUrl = whiteToTransparent(c);
    setDrawnSig({ dataUrl: sigDataUrl, w: c.width, h: c.height });
  };

  const clearPad = useCallback(() => {
    padStrokesRef.current = 0;
    initPad();
    setDrawnSig(null);
  }, [initPad]);

  // ─── Initials pad (Draw mode of the Initials maker) ────────────────────────
  const initInitPad = useCallback(() => {
    const c = initPadRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#111827';
  }, []);

  useEffect(() => {
    if (placeKind === 'initials' && initMode === 'draw') initInitPad();
  }, [placeKind, initMode, initInitPad]);

  const initPadPos = (e: React.PointerEvent<HTMLCanvasElement>): Pt | null => {
    const c = initPadRef.current;
    if (!c) return null;
    const rect = c.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: clampv(((e.clientX - rect.left) / rect.width) * c.width, 0, c.width),
      y: clampv(((e.clientY - rect.top) / rect.height) * c.height, 0, c.height),
    };
  };

  const handleInitPadDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = initPadRef.current;
    const p = initPadPos(e);
    if (!c || !p) return;
    try { c.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    initPadActiveRef.current = true;
    initPadLastRef.current = p;
    initPadStrokesRef.current += 1;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#111827';
    ctx.fill();
  };

  const handleInitPadMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!initPadActiveRef.current) return;
    const c = initPadRef.current;
    const p = initPadPos(e);
    const last = initPadLastRef.current;
    if (!c || !p || !last) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    initPadLastRef.current = p;
  };

  const handleInitPadUp = () => {
    if (!initPadActiveRef.current) return;
    initPadActiveRef.current = false;
    initPadLastRef.current = null;
    const c = initPadRef.current;
    if (!c) return;
    if (initPadStrokesRef.current === 0) {
      setInitDrawn(null);
      return;
    }
    const iniDataUrl = whiteToTransparent(c);
    setInitDrawn({ dataUrl: iniDataUrl, w: c.width, h: c.height });
  };

  const clearInitPad = useCallback(() => {
    initPadStrokesRef.current = 0;
    initInitPad();
    setInitDrawn(null);
  }, [initInitPad]);

  // ─── Uploaded signature (Upload tab) ───────────────────────────────────────
  // Accepts ANY browser-decodable image format — PNG, JPG, WebP, GIF, BMP,
  // AVIF, SVG — and re-encodes exotic formats to PNG via canvas so pdf-lib
  // can embed them (it only supports PNG/JPG natively).
  const handleSigFile = useCallback(async (file: File) => {
    const ok = /^image\//.test(file.type) || /\.(png|jpe?g|webp|gif|bmp|avif|svg)$/i.test(file.name);
    if (!ok) {
      setCanvasError('Please pick an image file for the signature (PNG, JPG, WebP, GIF, BMP, AVIF or SVG).');
      return;
    }
    setCanvasError(null);
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(new Error('read failed'));
      r.readAsDataURL(file);
    }).catch(() => '');
    if (!dataUrl) {
      setCanvasError('Could not read that image. Try a different file.');
      return;
    }
    const decoded = await new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img.complete && img.naturalWidth > 0 ? img : null);
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });
    if (!decoded) {
      setCanvasError('This browser could not decode that image. Try a PNG or JPG.');
      return;
    }
    let finalUrl = dataUrl;
    if (!/^data:image\/(png|jpeg);base64/i.test(dataUrl)) {
      try {
        const c = document.createElement('canvas');
        c.width = decoded.naturalWidth;
        c.height = decoded.naturalHeight;
        const cx = c.getContext('2d');
        if (cx) {
          cx.drawImage(decoded, 0, 0);
          finalUrl = c.toDataURL('image/png');
        }
      } catch {
        // keep the original data URL — embedPng/embedJpg will surface a real
        // error at Apply time if the format is truly unsupported
      }
    }
    setUploadedSig({ dataUrl: finalUrl, w: decoded.naturalWidth || 1, h: decoded.naturalHeight || 1 });
  }, []);

  // ─── Item management ───────────────────────────────────────────────────────
  const removeItem = useCallback((id: number) => {
    commitItems((prev) => prev.filter((it) => it.id !== id));
    setCanvasError(null);
  }, [commitItems]);

  // ─── Selection housekeeping (upgrade) ─────────────────────────────────
  // Selection is per-page: flipping pages drops it; removing/undoing the
  // selected item drops it too.
  useEffect(() => { setSelectedId(null); }, [pageNum]);
  useEffect(() => {
    if (selectedId !== null && !items.some((it) => it.id === selectedId)) setSelectedId(null);
  }, [items, selectedId]);

  // ─── Floating quick-action pill position ───────────────────────────────
  // CSS px inside the page container, above the selected element. The canvas
  // CSS size is (scale-1 viewport × renderScale / dpr), so 1 pt = S/dpr CSS px
  // — zoom-aware (the old 1/dpr mis-placed the pill at any zoom ≠ fit).
  useEffect(() => {
    if (selectedId === null) { setSelPill(null); return; }
    const raw = items.find((i) => i.id === selectedId);
    const vp = pageVpRef.current;
    const S = renderScaleRef.current;
    if (!raw || (!raw.allPages && raw.page !== pageNum) || vp.width <= 0 || vp.height <= 0 || S <= 0) { setSelPill(null); return; }
    const it = itemViewForPage(raw, pageNum);
    const box = itemHitBox(it, S);
    if (!box) { setSelPill(null); return; }
    const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    const cssPerPt = S / dpr;
    const pageWCss = vp.width * cssPerPt;
    const boxLeft = box.x0 * cssPerPt;
    const boxTop = (vp.height - box.y1) * cssPerPt;
    const boxBottom = (vp.height - box.y0) * cssPerPt;
    const PILL_W = 96;
    setSelPill({
      left: clampv(boxLeft - PILL_W / 2, 2, Math.max(2, pageWCss - PILL_W - 2)),
      top: boxTop >= 40 ? Math.max(2, boxTop - 42) : boxBottom + 8,
    });
  }, [selectedId, items, pageNum, renderTick, itemHitBox, itemViewForPage]);

  // One-click duplicate: copies the selected element onto the CURRENT page
  // (slightly offset) — the copy covers all pages automatically, exactly like
  // the original.
  const duplicateSelectedItem = useCallback(() => {
    const sid = selectedIdRef.current;
    if (sid === null) return;
    const src = itemsRef.current.find((it) => it.id === sid);
    const vp = pageVpRef.current;
    if (!src || vp.width <= 0) return;
    if (itemsRef.current.length >= MAX_ITEMS) {
      setCanvasError(`Item limit reached (${MAX_ITEMS}). Remove some first.`);
      return;
    }
    const v = itemViewForPage(src, pageNum);
    const hb = itemHitBox(v, renderScaleRef.current);
    const bw = hb ? hb.x1 - hb.x0 : 10;
    const bh = hb ? hb.y1 - hb.y0 : 10;
    const c = clampAnchorToPage(v.x + 14, v.y + 10, bw, bh, vp.width, vp.height);
    const copy: SignItem = { ...src, id: (idRef.current += 1), page: pageNum, vw: vp.width, vh: vp.height, x: Math.round(c.x), y: Math.round(c.y) };
    commitItems((prev) => [...prev, copy]);
    setSelectedId(copy.id);
    setCanvasError(null);
  }, [commitItems, itemViewForPage, itemHitBox, pageNum]);

  const deleteSelectedItem = useCallback(() => {
    const sid = selectedIdRef.current;
    if (sid === null) return;
    removeItem(sid);
    setSelectedId(null);
  }, [removeItem]);

  // Delete / Backspace removes the selected element — guarded so typing in
  // an input, textarea, select, or contenteditable field is never hijacked.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return;
      const t = e.target as HTMLElement | null;
      const tag = t ? t.tagName : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
      const sid = selectedIdRef.current;
      if (sid === null) return;
      e.preventDefault();
      removeItem(sid);
      setSelectedId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [removeItem]);

  // Production-grade keyboard shortcuts: Ctrl/⌘+Z undo, Ctrl/⌘+Shift+Z or
  // Ctrl/⌘+Y redo, Escape deselects. Guarded against text fields so typing
  // a signature is never hijacked.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const tag = t ? t.tagName : '';
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t !== null && t.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && !typing) {
        const k = e.key.toLowerCase();
        if (k === 'z') {
          e.preventDefault();
          if (e.shiftKey) redoHistory();
          else undoHistory();
        } else if (k === 'y') {
          e.preventDefault();
          redoHistory();
        }
        return;
      }
      if (e.key === 'Escape' && !typing && selectedIdRef.current !== null) {
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undoHistory, redoHistory]);

  // ─── Apply: flatten everything into the PDF with pdf-lib ───────────────────
  const handleApply = useCallback(async () => {
    if (!originalFile || items.length === 0 || numPages <= 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setHasResult(false);
    setResultBytes(null);
    try {
      const {
        PDFDocument, StandardFonts, rgb, LineCapStyle, degrees,
        pushGraphicsState, popGraphicsState, beginText, endText,
        setFillingColor, setStrokingColor, setLineWidth, setTextRenderingMode,
        setFontAndSize, rotateAndSkewTextRadiansAndTranslate, showText,
        setGraphicsState, TextRenderingMode,
      } = await import('pdf-lib');
      setProgress(12);
      const fontkit = (await import('@pdf-lib/fontkit')).default;
      const srcBytes = new Uint8Array(await originalFile.arrayBuffer());
      const doc = await PDFDocument.load(srcBytes.slice(), { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      doc.registerFontkit(fontkit);
      const detailFont = await doc.embedFont(StandardFonts.Helvetica);
      // Font embedding: standard fonts resolve to real Bold/Italic pdf-lib
      // variants; premium TTFs are fetched (cached per font) and embedded via
      // fontkit — bold/italic are then synthesized (Tr 2 stroke fill / 12°
      // slant), the exact machinery the watermark engine uses.
      type EmbeddedFont = Awaited<ReturnType<typeof doc.embedFont>>;
      const fontCache = new Map<string, EmbeddedFont>();
      const fontTable = StandardFonts as unknown as Record<string, Parameters<typeof doc.embedFont>[0]>;
      const getFontFor = async (item: SignItem): Promise<{ f: EmbeddedFont; synthBold: boolean; synthItalic: boolean }> => {
        const def = getFontById(item.fontId);
        if (def.source === 'standard' && def.standardFont) {
          const key = String(getStandardFontEnum(def, item.bold, item.italic) ?? 'Helvetica');
          let f = fontCache.get(key);
          if (!f) {
            f = await doc.embedFont(fontTable[key]);
            fontCache.set(key, f);
          }
          return { f, synthBold: false, synthItalic: false };
        }
        let f = fontCache.get(def.id);
        if (!f) {
          let ttfBytes = ttfCacheRef.current.get(def.id);
          if (!ttfBytes) {
            const res = await fetch(`/fonts/${def.ttfFile}`);
            if (!res.ok) throw new Error(`Could not load the ${def.name} font file. Check your connection and try again.`);
            ttfBytes = await res.arrayBuffer();
            ttfCacheRef.current.set(def.id, ttfBytes);
          }
          f = await doc.embedFont(ttfBytes, { subset: true });
          fontCache.set(def.id, f);
        }
        return { f, synthBold: item.bold, synthItalic: item.italic };
      };
      const pages = doc.getPages();
      const embeddedCache = new Map<string, Awaited<ReturnType<typeof doc.embedPng>>>();
      let done = 0;
      // ─── Multi-page engine: EVERY element is drawn on EVERY page at the
      // same RELATIVE position (zero-click signing). The element's anchor
      // page (item.page + item.vw/vh) defines the relative coordinates each
      // target page maps into — mixed page sizes are handled per page. ───
      const totalUnits = Math.max(1, items.length * pages.length);
      for (const item of items) {
        // Anchor-page view dims (item.vw/vh with a pdf-lib fallback).
        const anchorPg = pages[item.page - 1];
        let refW = item.vw > 0 ? item.vw : 0;
        let refH = item.vh > 0 ? item.vh : 0;
        if ((!refW || !refH) && anchorPg) {
          const sz = anchorPg.getSize();
          const art = norm360(anchorPg.getRotation()?.angle ?? 0);
          refW = refW || (art === 90 || art === 270 ? sz.height : sz.width);
          refH = refH || (art === 90 || art === 270 ? sz.width : sz.height);
        }
        for (let p = 1; p <= pages.length; p += 1) {
        const pg = pages[p - 1];
        if (!pg) {
          done += 1;
          continue;
        }
        const { width: W, height: H } = pg.getSize();
        const rt = norm360(pg.getRotation()?.angle ?? 0);
        // Visible (view) page dimensions — the space this page is drawn in.
        const viewW = rt === 90 || rt === 270 ? H : W;
        const viewH = rt === 90 || rt === 270 ? W : H;
        // Map the element into THIS page's view space (identity on the anchor
        // page; relative mapping elsewhere).
        const itemAt = refW > 0 && refH > 0 && p !== item.page
          ? { ...item, x: (item.x / refW) * viewW, y: (item.y / refH) * viewH }
          : item;
        const ink = hexToRgb(itemAt.color);
        const textColor = rgb(ink.r, ink.g, ink.b);
        const alpha = clampv(itemAt.opacity, 0.05, 1);
        switch (itemAt.kind) {
          case 'typed':
          case 'initials-typed':
          case 'date': {
            const text = sanitizeWinAnsi(itemAt.text).trim();
            if (!text) break;
            const { f, synthBold, synthItalic } = await getFontFor(itemAt);
            const textW = measureTextTracked(text, f, itemAt.size, itemAt.letterSpacing ?? 0);
            const g = typedGeom(itemAt, viewW, viewH, textW);
            const rotDeg = (itemAt.rotation ?? 0) + rt;
            // ─── 1. Background box + border (BEFORE text, same-to-same with
            //     the watermark engine — the rect hugs the unrotated text box
            //     around the same anchor and inherits the draw rotation). ───
            if (itemAt.bgEnabled || itemAt.borderEnabled) {
              const pad = Math.max(0, itemAt.bgPadding);
              const ascenderH = itemAt.size * (itemAt.ascR ?? 0.85);
              const descenderH = itemAt.size * (itemAt.descR ?? 0.2);
              const boldStrokeW = Math.max(0.35, itemAt.size * 0.03);
              const boldExtraW = synthBold ? boldStrokeW * 0.66 : 0;
              const italicExtraW = synthItalic ? itemAt.size * 0.85 * Math.tan((12 * Math.PI) / 180) : 0;
              const rectVX = g.x - pad;
              const rectVY = g.baseline - descenderH - pad;
              const rectW = textW + boldExtraW + italicExtraW + pad * 2;
              const rectH = ascenderH + descenderH + pad * 2;
              const rc = viewToPage(rectVX, rectVY, rt, W, H);
              const bgRgb = hexToRgb(itemAt.bgColor);
              const borderRgb = hexToRgb(itemAt.borderColor);
              pg.drawRectangle({
                x: rc.x,
                y: rc.y,
                width: rectW,
                height: rectH,
                color: itemAt.bgEnabled ? rgb(bgRgb.r, bgRgb.g, bgRgb.b) : undefined,
                opacity: itemAt.bgEnabled ? alpha : 0,
                borderColor: itemAt.borderEnabled ? rgb(borderRgb.r, borderRgb.g, borderRgb.b) : undefined,
                borderWidth: itemAt.borderEnabled ? Math.max(0.5, itemAt.borderWidth) : 0,
                borderOpacity: itemAt.borderEnabled ? alpha : 0,
                rotate: degrees(rotDeg),
              });
            }
            // ─── 2. The text itself — real letter spacing is drawn per
            //     character (pdf-lib has no Tc/charSpacing support). ───
            const anchorP = viewToPage(g.x, g.baseline, rt, W, H);
            const skewDeg = synthItalic ? 12 : 0;
            if (synthBold) {
              // Premium font + Bold → fill+stroke text (Tr 2) via raw
              // operators, uniform color/opacity at any setting.
              const pageExt = pg as unknown as {
                fontKey?: PdfLibPDFName;
                maybeEmbedGraphicsState?: (o: { opacity?: number; borderOpacity?: number }) => PdfLibPDFName | undefined;
              };
              pg.setFont(f);
              const fontKey = pageExt.fontKey;
              if (!fontKey) throw new Error('Could not register the embedded font for simulated bold.');
              const gsKey = pageExt.maybeEmbedGraphicsState?.({ opacity: alpha, borderOpacity: alpha });
              const rotRad = (rotDeg * Math.PI) / 180;
              const skewRad = (skewDeg * Math.PI) / 180;
              const boldStrokeW = Math.max(0.35, itemAt.size * 0.03);
              const pushChunk = (chunk: string, cx: number, cy: number) => {
                pg.pushOperators(
                  pushGraphicsState(),
                  ...(gsKey ? [setGraphicsState(gsKey)] : []),
                  beginText(),
                  setFillingColor(textColor),
                  setStrokingColor(textColor),
                  setLineWidth(boldStrokeW),
                  setTextRenderingMode(TextRenderingMode.FillAndOutline),
                  setFontAndSize(fontKey, itemAt.size),
                  rotateAndSkewTextRadiansAndTranslate(rotRad, skewRad, 0, anchorP.x + cx, anchorP.y + cy),
                  showText(f.encodeText(chunk)),
                  endText(),
                  popGraphicsState(),
                );
              };
              if ((itemAt.letterSpacing ?? 0) === 0) {
                pushChunk(text, 0, 0);
              } else {
                const dx = Math.cos(rotRad);
                const dy = Math.sin(rotRad);
                let cursor = 0;
                for (const ch of Array.from(text)) {
                  pushChunk(ch, dx * cursor, dy * cursor);
                  let w = 0;
                  try { w = f.widthOfTextAtSize(ch, itemAt.size); } catch { w = ch.length * itemAt.size * 0.55; }
                  cursor += w + (itemAt.letterSpacing ?? 0);
                }
              }
            } else {
              drawTextTracked(
                (t, o) => pg.drawText(t, {
                  ...(o as unknown as Parameters<typeof pg.drawText>[1]),
                  ...(skewDeg ? { xSkew: degrees(skewDeg) } : {}),
                }),
                f,
                text,
                {
                  x: anchorP.x,
                  y: anchorP.y,
                  size: itemAt.size,
                  rotateDeg: rotDeg,
                  degreesFn: degrees,
                  color: textColor,
                  opacity: alpha,
                  spacing: itemAt.letterSpacing ?? 0,
                },
              );
            }
            // ─── 3. Underline (AFTER text; rotates with it) ───
            if (itemAt.underline) {
              const sp = viewToPage(g.x, g.baseline - itemAt.size * 0.18, rt, W, H);
              const ep = viewToPage(g.x + textW, g.baseline - itemAt.size * 0.18, rt, W, H);
              pg.drawLine({
                start: { x: sp.x, y: sp.y },
                end: { x: ep.x, y: ep.y },
                thickness: Math.max(0.5, itemAt.size / 18),
                color: textColor,
                opacity: alpha,
              });
            }
            // ─── 4. Signature appearance detail lines (typed signature only) ───
            if (itemAt.kind === 'typed') {
              let dy = g.baseline - itemAt.size * 0.35 - 10;
              for (const line of signatureDetailLines()) {
                const clean = sanitizeWinAnsi(line);
                if (clean) {
                  const pt2 = viewToPage(g.x, Math.max(6, dy), rt, W, H);
                  pg.drawText(clean, { x: pt2.x, y: pt2.y, size: 7, font: detailFont, color: textColor, opacity: alpha, rotate: degrees(rt) });
                }
                dy -= 10;
              }
            }
            break;
          }
          case 'image':
          case 'initials-image': {
            let embedded = embeddedCache.get(itemAt.dataUrl);
            if (!embedded) {
              const bytes = dataUrlToBytes(itemAt.dataUrl);
              embedded = itemAt.dataUrl.startsWith('data:image/png')
                ? await doc.embedPng(bytes)
                : await doc.embedJpg(bytes);
              embeddedCache.set(itemAt.dataUrl, embedded);
            }
            const g = imageGeom(itemAt, viewW, viewH);
            const anchorP = viewToPage(g.x, g.y - g.h, rt, W, H);
            pg.drawImage(embedded, { x: anchorP.x, y: anchorP.y, width: g.w, height: g.h, opacity: alpha, rotate: degrees((itemAt.rotation ?? 0) + rt) });
            if (itemAt.kind === 'image') {
              // Signature appearance detail lines under the signature image.
              let dy = g.y - g.h - 10;
              for (const line of signatureDetailLines()) {
                const clean = sanitizeWinAnsi(line);
                if (clean) {
                  const pt2 = viewToPage(g.x, Math.max(6, dy), rt, W, H);
                  pg.drawText(clean, { x: pt2.x, y: pt2.y, size: 7, font: detailFont, color: textColor, opacity: alpha, rotate: degrees(rt) });
                }
                dy -= 10;
              }
            }
            break;
          }
          case 'check':
          case 'cross': {
            const g = boxGeom(itemAt, viewW, viewH);
            const lines = itemAt.kind === 'check' ? checkLines(g.x, g.y, itemAt.s) : crossLines(g.x, g.y, itemAt.s);
            // Rotate the mark around its box center — same math as the preview.
            const cx = g.x + itemAt.s / 2;
            const cy = g.y - itemAt.s / 2;
            const rad = (itemAt.rotation ?? 0) * Math.PI / 180;
            for (const seg of lines) {
              const a = rotAround(seg.a.x, seg.a.y, cx, cy, rad);
              const b = rotAround(seg.b.x, seg.b.y, cx, cy, rad);
              const pa = viewToPage(a.x, a.y, rt, W, H);
              const pb = viewToPage(b.x, b.y, rt, W, H);
              pg.drawLine({
                start: { x: pa.x, y: pa.y },
                end: { x: pb.x, y: pb.y },
                thickness: 3,
                color: textColor,
                opacity: alpha,
                lineCap: LineCapStyle.Round,
              });
            }
            break;
          }
        }
        done += 1;
        setProgress(12 + Math.round((done / totalUnits) * 83));
        }
      }
      const outBytes = await doc.save({ useObjectStreams: true });
      setProgress(96);
      // Self-check (no silent failures): re-open the signed output and confirm
      // it parses with the same page count before offering the download.
      const check = await PDFDocument.load(outBytes, { ignoreEncryption: true });
      if (check.getPageCount() !== pages.length) {
        throw new Error('Self-check failed: the signed file does not match the original page count. Please try again.');
      }
      setProgress(98);
      setResultBytes(new Uint8Array(outBytes));
      setResultName(originalFile.name.replace(/\.pdf$/i, '') + '-signed.pdf');
      setResultSize(outBytes.length);
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while signing. Try a different PDF.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [items, numPages, originalFile, signatureDetailLines]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (!resultBytes) return;
    const blob = new Blob([resultBytes as unknown as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = resultName || 'signed.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      if (resultUrlRef.current === url) {
        URL.revokeObjectURL(url);
        resultUrlRef.current = null;
      }
    }, 1500);
  }, [resultBytes, resultName]);

  const handleReset = useCallback(() => {
    resetResult();
    setFiles([]);
    setNumPages(0);
    setPageNum(1);
    setItems([]);
    clearHistory();
    setSigReason('');
    setSigLocation('');
    setSigContact('');
    setShowSigLabels(true);
    setCanvasError(null);
    setError(null);
    setIsProcessing(false);
  }, [resetResult, clearHistory]);

  // ─── Desktop shortcuts (additive, shared engine) ────────────────────────────
  // Registers ONLY what this tool genuinely supports. The tool's own guarded
  // keydown listeners already own Delete/Backspace (remove placed element),
  // Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z (history) and Esc (deselect), and
  // Ctrl/⌘+Wheel over the preview already zooms the page — all documented in
  // extraShortcuts below, never re-registered here.
  const shortcuts = usePdfDesktopShortcuts({
    toolName: 'PDF Sign',
    disabled: !originalFile,
    handlers: {
      onSave: handleApply,
      onZoomIn: () => setZoom((z) => clampv(+(z + 0.25).toFixed(2), 0.5, 4)),
      onZoomOut: () => setZoom((z) => clampv(+(z - 0.25).toFixed(2), 0.5, 4)),
      onZoomReset: () => setZoom(1),
      onNextPage: () => goToPage(pageNum + 1),
      onPrevPage: () => goToPage(pageNum - 1),
      onFirstPage: () => goToPage(1),
      onLastPage: () => goToPage(numPages),
      onDuplicate: duplicateSelectedItem,
    },
    extraShortcuts: [
      { keys: 'Ctrl+Z', label: 'Undo', group: 'History' },
      { keys: 'Ctrl+Y / Ctrl+Shift+Z', label: 'Redo', group: 'History' },
      { keys: 'Del', label: 'Remove selected element', group: 'Edit' },
      { keys: 'Esc', label: 'Deselect element', group: 'Edit' },
      { keys: 'Ctrl+Wheel', label: 'Zoom the page', group: 'View' },
      { keys: 'Wheel on element', label: 'Fine-resize selected element', group: 'Edit' },
    ],
  });

  const actionDisabled = isProcessing || !originalFile || numPages <= 0 || items.length === 0;

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!originalFile && (
          <PdfToolHero
            icon={<PenTool className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Sign"
            tagline="Type, draw, or upload a signature and place it on any page, with a date stamp and check or cross marks. Flattened into the PDF so it works in every reader. Nothing leaves your device."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
            {!originalFile ? (
              <div className="w-full">
                <PdfUploadDropzone
                  fileInputRef={fileInputRef as React.RefObject<HTMLInputElement>}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onFileInput={handleFileInput}
                  dragOver={dragOver}
                  isProcessing={isProcessing}
                  error={error}
                  ariaLabel="Upload a PDF to sign: click, drag and drop, or paste from clipboard"
                  accept="application/pdf,.pdf"
                  multiple={false}
                  buttonLabel="Select PDF"
                  subtitle="Your PDF never leaves your device. Your signature is added in your browser."
                />
              </div>
            ) : hasResult ? (
              <div className="max-w-2xl mx-auto">
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                        <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your signed PDF is ready!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                          {items.length} item{items.length === 1 ? '' : 's'} flattened · {formatBytes(originalFile?.size ?? 0)} → {formatBytes(resultSize)}
                        </div>
                      </div>
                      <Button
                        onClick={handleDownload}
                        className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                      >
                        <Download className="h-4 w-4" /> Download
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:gap-3">
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Original</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(originalFile?.size ?? 0)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Signed</div>
                        <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(resultSize)}</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button variant="outline" onClick={handleReset} className="rounded-full px-5 py-2.5 h-auto">
                        <RotateCw className="h-3.5 w-3.5" /> Start over
                      </Button>
                      <a href="/" className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4">Back to home</a>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/pdf-sign/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { box-shadow: none !important; }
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
                        transform: translateX(105%) !important; transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                        will-change: transform !important; box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                      }
                      .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                      .pdf-mobile-drawer.drawer-open .pdf-drawer-back { visibility: hidden !important; }
                      .pdf-mobile-drawer aside > div:first-child { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                      .pdf-drawer-backdrop { animation: pdfBackdropIn 0.15s ease both; will-change: opacity; }
                    }
                    @keyframes pdfBackdropIn { from { opacity: 0; } to { opacity: 1; } }
                  `}</style>
                  {/* Premium font faces for the live canvas preview */}
                  <style>{FONT_FACE_CSS}</style>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    multiple={false}
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Sign PDF"
                    icon={<PenTool className="h-5 w-5" />}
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
                    leftPaneExtras={shortcuts.button}
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to rounded-none! border-0"
                    progress={isProcessing ? progress : null}
                    actionLabel="Apply Signature & Download"
                    onAction={handleApply}
                    isProcessing={isProcessing}
                    actionDisabled={actionDisabled}
                    actionHint={
                      items.length > 0
                        ? `${items.length} item${items.length === 1 ? '' : 's'} on ${pagesWithItems} page${pagesWithItems === 1 ? '' : 's'}`
                        : 'Nothing placed yet.'
                    }
                    leftPane={
                      <div className="relative flex flex-col h-full w-full min-h-0">
                        {/* Clean preview — page canvas + placement overlay only.
                            Page changer, undo/redo live in the sidebar; zoom
                            floats in the corner; errors float as a pill. */}
                        <div className="flex-1 min-h-0 overflow-hidden flex">
                          <div ref={pageBoxRef} className="flex-1 min-h-0 overflow-auto p-3 sm:p-4 flex items-start justify-center">
                            <div className="relative shrink-0 shadow-[0_10px_40px_rgba(0,0,0,0.25)] bg-white">
                              <canvas ref={canvasRef} className="block bg-white" aria-label={`Page ${pageNum} of the PDF`} />
                              <canvas
                                ref={overlayRef}
                                className="absolute inset-0"
                                style={{ touchAction: 'pan-y', cursor: isDraggingItem ? 'grabbing' : 'copy' }}
                                onPointerDown={handleOverlayPointerDown}
                                aria-label={`Signature placement layer for page ${pageNum}. Click to place the selected item, drag a placed item to fine-tune, pinch or scroll on it to resize.`}
                              />
                              {/* Floating quick-action pill for the selected element (upgrade) */}
                              {selectedId !== null && selPill !== null && (
                                <div
                                  className="absolute z-30 flex items-center gap-0.5 rounded-full border border-border/70 bg-white/95 dark:bg-slate-800/95 px-1 py-1 shadow-lg backdrop-blur"
                                  style={{ left: selPill.left, top: selPill.top }}
                                  role="toolbar"
                                  aria-label="Selected element quick actions"
                                >
                                  <button
                                    type="button"
                                    onClick={duplicateSelectedItem}
                                    title="Duplicate"
                                    aria-label="Duplicate the selected element"
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
                                  >
                                    <Copy className="h-3.5 w-3.5" />
                                  </button>
                                  <span className="h-4 w-px bg-border/70" aria-hidden="true" />
                                  <button
                                    type="button"
                                    onClick={deleteSelectedItem}
                                    title="Delete"
                                    aria-label="Delete the selected element"
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-full text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                          {/* Scrollable page-thumbnail rail — multi-page docs only (ADD-ONLY). */}
                          {pdfDoc && numPages > 1 ? (
                            <PdfPageThumbRail
                              pdfDoc={pdfDoc}
                              numPages={numPages}
                              pageNum={pageNum}
                              onSelect={goToPage}
                            />
                          ) : null}
                        </div>

                        {/* Floating status pill — placement errors / rendering.
                            Always visible, never a permanent bar. */}
                        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none max-w-[90%]" aria-live="polite">
                          {canvasError ? (
                            <span className="inline-block max-w-full truncate rounded-full bg-red-600/90 px-3 py-1 text-[11px] font-bold text-white shadow-lg">
                              {canvasError}
                            </span>
                          ) : isRendering ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur">
                              <Loader2 className="h-3 w-3 animate-spin" /> Rendering…
                            </span>
                          ) : null}
                        </div>

                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* ─── PAGE — standard section, same position in every PDF tool ─── */}
                        <div className="py-4 border-b border-border/70">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Page</div>
                          <PdfSettingsPageNav page={pageNum} numPages={numPages} onPageChange={goToPage} />
                        </div>

                        {/* ─── ZOOM — standard section, same position in every PDF tool ─── */}
                        <div className="py-4 border-b border-border/70">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Zoom</div>
                          <PdfSettingsZoom zoom={zoom} onZoomChange={(z) => setZoom(z)} min={0.5} max={4} onFit={() => setZoom(1)} />
                        </div>

                        {/* ─── UNDO / REDO — standard section ─── */}
                        <div className="py-4 border-b border-border/70">
                          <PdfSettingsUndoRedo
                            canUndo={histLen.past > 0}
                            canRedo={histLen.future > 0}
                            onUndo={undoHistory}
                            onRedo={redoHistory}
                            disabled={isProcessing}
                          />
                          {error && (
                            <p className="mt-2 text-[11px] font-semibold text-red-600 dark:text-red-400">{error}</p>
                          )}
                        </div>

                        {/* ─── WHAT TO PLACE ─── */}
                        <div className="border-b border-border/70 py-4">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">What to place</span>
                          <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="What to place">
                            {PLACE_META.map((p) => (
                              <button
                                key={p.value}
                                type="button"
                                role="radio"
                                aria-checked={placeKind === p.value}
                                onClick={() => { setPlaceKind(p.value); if (p.value !== 'signature') instantPlace('always-new', p.value); }}
                                className={`inline-flex h-11 items-center justify-center gap-2 border text-sm font-bold transition-all cursor-pointer ${placeKind === p.value ? 'border-primary bg-primary/5 ring-1 ring-primary/40 text-foreground' : 'border-border/60 text-muted-foreground hover:bg-muted/40'} ${p.value === 'cross' ? 'col-span-2' : ''}`}
                              >
                                <p.icon className="h-4 w-4" /> {p.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* ─── LIVE STYLE PREVIEW — instant WYSIWYG of the current
                            settings, so users see exactly what a click will place
                            with zero trial-and-error on the page ─── */}
                        <div className="border-b border-border/70 py-4">
                          <div className="flex items-center gap-1.5 mb-2">
                            <MousePointerClick className="h-3 w-3 text-primary" />
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Live preview</span>
                            <span className="ml-auto text-[10px] text-muted-foreground">Updates as you type</span>
                          </div>
                          <div className="rounded-lg border border-border/70 bg-white overflow-hidden">
                            <canvas
                              ref={livePrevRef}
                              className="block w-full"
                              style={{ aspectRatio: '360 / 88', maxHeight: 132 }}
                              aria-label="Live preview of what the current settings will place"
                            />
                          </div>
                          <p className="mt-1.5 text-[10px] leading-snug text-muted-foreground">
                            Placed on the page as you type, draw, or upload — and repeated on every page automatically. Tap it to select, drag to move it anywhere (every corner), or click empty space to reposition.
                          </p>
                        </div>

                        {/* ─── SIGNATURE MAKER (Type / Draw / Upload) ─── */}
                        {placeKind === 'signature' && (
                          <div className="border-b border-border/70 py-4">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Signature maker</span>
                            <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Signature style">
                              {SIG_MODES.map((m) => (
                                <button
                                  key={m.value}
                                  type="button"
                                  role="radio"
                                  aria-checked={sigMode === m.value}
                                  onClick={() => setSigMode(m.value)}
                                  className={`inline-flex h-11 items-center justify-center border text-sm font-bold transition-all cursor-pointer ${sigMode === m.value ? 'border-primary bg-primary/5 ring-1 ring-primary/40 text-foreground' : 'border-border/60 text-muted-foreground hover:bg-muted/40'}`}
                                >
                                  {m.label}
                                </button>
                              ))}
                            </div>

                            {sigMode === 'type' && (
                              <div className="mt-3">
                                <label htmlFor="sign-name" className="block text-[11px] font-bold text-foreground mb-1">
                                  Your name
                                </label>
                                <Input
                                  id="sign-name"
                                  value={typedName}
                                  onChange={(e) => setTypedName(e.target.value)}
                                  placeholder="e.g. Alex Morgan"
                                  className="h-10 text-sm"
                                  autoComplete="name"
                                />
                                {typedName.trim() && sanitizeWinAnsi(typedName).trim() !== typedName.trim() && (
                                  <p className="mt-1 text-[10px] text-amber-600 dark:text-amber-400">
                                    Emoji and non-Latin scripts can&apos;t be drawn with standard PDF fonts and will be skipped.
                                  </p>
                                )}
                              </div>
                            )}

                            {sigMode === 'draw' && (
                              <div className="mt-3 space-y-2">
                                <div className="rounded-lg border border-border bg-white p-2">
                                  <canvas
                                    ref={padRef}
                                    width={640}
                                    height={280}
                                    className="block w-full max-w-[340px] mx-auto h-[140px] rounded-lg bg-white cursor-crosshair border border-border/60 touch-none"
                                    style={{ touchAction: 'none' }}
                                    onPointerDown={handlePadDown}
                                    onPointerMove={handlePadMove}
                                    onPointerUp={handlePadUp}
                                    onPointerCancel={handlePadUp}
                                    aria-label="Signature drawing pad. Draw your signature with the mouse, a finger, or a stylus."
                                  />
                                </div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <Button type="button" variant="outline" onClick={clearPad} className="h-9 rounded-full px-4 text-xs">
                                    <Trash2 className="h-3.5 w-3.5" /> Clear pad
                                  </Button>
                                  {drawnSig && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                                      <Check className="h-3.5 w-3.5" /> Ready
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}

                            {sigMode === 'upload' && (
                              <div className="mt-3 space-y-2">
                                <input
                                  ref={sigFileRef}
                                  type="file"
                                  accept="image/*,.png,.jpg,.jpeg,.webp,.gif,.bmp,.avif,.svg"
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) void handleSigFile(f);
                                    e.target.value = '';
                                  }}
                                  aria-hidden="true"
                                  tabIndex={-1}
                                />
                                {!uploadedSig ? (
                                  <button
                                    type="button"
                                    onClick={() => sigFileRef.current?.click()}
                                    className="flex w-full flex-col items-center justify-center gap-1 border border-dashed border-border/70 px-3 py-6 text-center transition-colors hover:border-primary/40 hover:bg-muted/40"
                                    aria-label="Upload a signature image: click and pick any image format"
                                  >
                                    <Upload className="h-5 w-5 text-muted-foreground" />
                                    <span className="text-xs font-bold text-foreground">Upload signature</span>
                                    <span className="text-[10px] text-muted-foreground">Any image format</span>
                                  </button>
                                ) : (
                                  <div className="flex items-center gap-3 border border-border/60 p-2">
                                    <img src={uploadedSig.dataUrl} alt="Uploaded signature preview" className="h-12 rounded border border-border bg-white object-contain px-1" />
                                    <span className="min-w-0 flex-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                                      <Check className="h-3.5 w-3.5 shrink-0" /> Ready
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setUploadedSig(null)}
                                      aria-label="Remove signature image"
                                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-border/60 text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}

                            {(sigMode === 'draw' || sigMode === 'upload') && (
                              <div className="mt-3">
                                <div className="flex items-center justify-between mb-1.5">
                                  <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Signature width</span>
                                  <span className="text-xs font-bold text-primary tabular-nums">{sigWidthPt} pt</span>
                                </div>
                                <input
                                  id="sign-width"
                                  type="range"
                                  min={80}
                                  max={240}
                                  step={5}
                                  value={sigWidthPt}
                                  onChange={(e) => setSigWidthPt(parseInt(e.target.value, 10))}
                                  className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                                  aria-label="Placed signature width in points"
                                />
                                <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                                  <span>80 pt</span>
                                  <span>160 pt</span>
                                  <span>240 pt</span>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* ─── INITIALS MAKER (Type / Draw) ─── */}
                        {placeKind === 'initials' && (
                          <div className="border-b border-border/70 py-4">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Initials maker</span>
                            <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Initials style">
                              {INIT_MODES.map((m) => (
                                <button
                                  key={m.value}
                                  type="button"
                                  role="radio"
                                  aria-checked={initMode === m.value}
                                  onClick={() => setInitMode(m.value)}
                                  className={`inline-flex h-11 items-center justify-center border text-sm font-bold transition-all cursor-pointer ${initMode === m.value ? 'border-primary bg-primary/5 ring-1 ring-primary/40 text-foreground' : 'border-border/60 text-muted-foreground hover:bg-muted/40'}`}
                                >
                                  {m.label}
                                </button>
                              ))}
                            </div>

                            {initMode === 'type' && (
                              <div className="mt-3">
                                <label htmlFor="init-text" className="block text-[11px] font-bold text-foreground mb-1">
                                  Your initials
                                </label>
                                <Input
                                  id="init-text"
                                  value={initText}
                                  onChange={(e) => setInitText(e.target.value)}
                                  placeholder="e.g. A.M."
                                  className="h-10 text-sm"
                                  autoComplete="off"
                                />
                              </div>
                            )}

                            {initMode === 'draw' && (
                              <div className="mt-3 space-y-2">
                                <div className="rounded-lg border border-border bg-white p-2">
                                  <canvas
                                    ref={initPadRef}
                                    width={480}
                                    height={200}
                                    className="block w-full max-w-[260px] mx-auto h-[100px] rounded-lg bg-white cursor-crosshair border border-border/60 touch-none"
                                    style={{ touchAction: 'none' }}
                                    onPointerDown={handleInitPadDown}
                                    onPointerMove={handleInitPadMove}
                                    onPointerUp={handleInitPadUp}
                                    onPointerCancel={handleInitPadUp}
                                    aria-label="Initials drawing pad. Draw your initials with the mouse, a finger, or a stylus."
                                  />
                                </div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <Button type="button" variant="outline" onClick={clearInitPad} className="h-9 rounded-full px-4 text-xs">
                                    <Trash2 className="h-3.5 w-3.5" /> Clear pad
                                  </Button>
                                  {initDrawn && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                                      <Check className="h-3.5 w-3.5" /> Ready
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}

                            <div className="mt-3">
                              <div className="flex items-center justify-between mb-1.5">
                                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">{initMode === 'type' ? 'Initials size' : 'Initials width'}</span>
                                <span className="text-xs font-bold text-primary tabular-nums">{initMode === 'type' ? `${initTextSize} pt` : `${initWidthPt} pt`}</span>
                              </div>
                              <input
                                id="init-size"
                                type="range"
                                min={initMode === 'type' ? 8 : 40}
                                max={initMode === 'type' ? 36 : 140}
                                step={initMode === 'type' ? 1 : 5}
                                value={initMode === 'type' ? initTextSize : initWidthPt}
                                onChange={(e) => (initMode === 'type' ? setInitTextSize(parseInt(e.target.value, 10)) : setInitWidthPt(parseInt(e.target.value, 10)))}
                                className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                                aria-label="Placed initials size in points"
                              />
                              <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                                {initMode === 'type' ? (
                                  <>
                                    <span>8 pt</span>
                                    <span>22 pt</span>
                                    <span>36 pt</span>
                                  </>
                                ) : (
                                  <>
                                    <span>40 pt</span>
                                    <span>90 pt</span>
                                    <span>140 pt</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* ─── DATE ─── */}
                        {placeKind === 'date' && (
                          <div className="border-b border-border/70 py-4">
                            <label htmlFor="sign-date" className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                              Date stamp
                            </label>
                            <Input
                              id="sign-date"
                              type="date"
                              value={dateValue}
                              onChange={(e) => setDateValue(e.target.value)}
                              className="h-10 text-sm"
                              aria-label="Date to place on the PDF"
                            />
                          </div>
                        )}

                        {/* ─── STYLE PRESETS (typed text) — same-to-same chip
                            pattern with the watermark's style presets ─── */}
                        {textStyleRelevant && (
                          <div className="border-b border-border/70 py-4">
                            <div className="flex items-center gap-1.5 mb-2">
                              <Sparkles className="h-3 w-3 text-primary" />
                              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Style presets · 6 looks</span>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              {SIG_PRESETS.map((p) => {
                                const active = activePresetId === p.id;
                                const pf = getFontById(p.config.fontId);
                                return (
                                  <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => applyPreset(p)}
                                    aria-pressed={active}
                                    title={p.blurb}
                                    className={`group relative flex items-center gap-2 px-2 py-2 text-left border transition-all ${active
                                      ? 'border-primary bg-primary/5 ring-1 ring-primary/40'
                                      : 'border-border/60 hover:border-primary/40 hover:bg-muted/40'}`}
                                  >
                                    <span
                                      aria-hidden="true"
                                      className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden border border-border/40 bg-muted/40"
                                    >
                                      <span
                                        className="block leading-none"
                                        style={{
                                          fontFamily: pf.cssFamily,
                                          fontWeight: pf.supportsBold && p.config.bold ? 700 : 400,
                                          fontStyle: pf.supportsItalic && p.config.italic ? 'italic' : 'normal',
                                          color: p.config.color,
                                          opacity: Math.max(0.3, p.config.opacity / 100),
                                          fontSize: '15px',
                                          transform: `rotate(${-p.config.rotation}deg)`,
                                        }}
                                      >
                                        Aa
                                      </span>
                                    </span>
                                    <span className="min-w-0 flex-1">
                                      <span className="block text-xs font-bold text-foreground truncate">{p.name}</span>
                                      <span className="block text-[9px] text-muted-foreground truncate tabular-nums">
                                        {p.config.size} pt · {p.config.opacity}% · {p.config.rotation}°
                                      </span>
                                    </span>
                                    {active && (
                                      <svg className="absolute top-1 right-1 h-3 w-3 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* ─── PREMIUM FONT PICKER — 17 fonts, categorized grid,
                            same-to-same with the watermark / Add Text tools.
                            Standard fonts use real pdf-lib Bold/Italic variants;
                            premium TTFs are embedded into the PDF on apply. ─── */}
                        {textStyleRelevant && (
                          <div className="border-b border-border/70 py-4">
                            <div className="flex items-center gap-1.5 mb-2">
                              <Type className="h-3 w-3 text-primary" />
                              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Font · 17 choices</span>
                            </div>
                            <div className="max-h-64 overflow-y-auto -mr-1 pr-1 space-y-3">
                              {getFontsByCategory().map((group) => (
                                <div key={group.label}>
                                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70 mb-1.5 px-0.5">{group.label}</div>
                                  <div className="grid grid-cols-2 gap-1.5">
                                    {group.fonts.map((f) => {
                                      const active = fontId === f.id;
                                      return (
                                        <button
                                          key={f.id}
                                          type="button"
                                          onClick={() => setFontId(f.id)}
                                          className={`group relative flex flex-col items-start justify-center px-2.5 py-2 text-left border transition-all ${active
                                            ? 'border-primary bg-primary/5 ring-1 ring-primary/40'
                                            : 'border-border/60 hover:border-primary/40 hover:bg-muted/40'}`}
                                          aria-pressed={active}
                                          title={f.name}
                                        >
                                          <span
                                            className="block text-foreground truncate w-full"
                                            style={{ fontFamily: f.cssFamily, fontSize: '18px', lineHeight: 1.1, fontWeight: 400 }}
                                          >
                                            {f.preview}
                                          </span>
                                          <span className="block text-[9px] text-muted-foreground uppercase tracking-wider mt-0.5 truncate w-full">{f.name}</span>
                                          {active && (
                                            <svg className="absolute top-1 right-1 h-3 w-3 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                          )}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* ─── STYLE: Bold / Italic / Underline (typed text) ─── */}
                        {textStyleRelevant && (
                          <div className="border-b border-border/70 py-4">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Style</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSigBold(!sigBold)}
                                className={`inline-flex items-center justify-center h-9 w-9 border transition-all cursor-pointer ${sigBold ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'}`}
                                aria-pressed={sigBold}
                                title={fontDef.supportsBold ? 'Bold' : `Bold (simulated for ${fontDef.name})`}
                              >
                                <Bold className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setSigItalic(!sigItalic)}
                                className={`inline-flex items-center justify-center h-9 w-9 border transition-all cursor-pointer ${sigItalic ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'}`}
                                aria-pressed={sigItalic}
                                title={fontDef.supportsItalic ? 'Italic' : `Italic (simulated for ${fontDef.name})`}
                              >
                                <Italic className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setSigUnderline(!sigUnderline)}
                                className={`inline-flex items-center justify-center h-9 w-9 border transition-all cursor-pointer ${sigUnderline ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'}`}
                                aria-pressed={sigUnderline}
                                title="Underline"
                              >
                                <Underline className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        )}

                        {/* ─── COLOR — same-to-same 8-color grid with the
                            watermark + custom hex ─── */}
                        {showInk && (
                          <div className="border-b border-border/70 py-4">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Color</span>
                            <div className="grid grid-cols-4 gap-1.5">
                              {PRESET_COLORS.map((c) => {
                                const active = inkHex.toUpperCase() === c.hex.toUpperCase();
                                return (
                                  <button
                                    key={c.hex}
                                    type="button"
                                    onClick={() => setInkHex(c.hex)}
                                    aria-label={`${c.name} color`}
                                    aria-pressed={active}
                                    className={`flex flex-col items-center gap-1 p-1.5 border-2 transition-all ${active ? 'border-primary bg-primary/5' : 'border-transparent hover:border-border/60 hover:bg-muted/30'}`}
                                  >
                                    <span className="inline-block h-6 w-6 border border-border/40" style={{ backgroundColor: c.hex }} />
                                    <span className="text-[9px] text-muted-foreground leading-tight">{c.name}</span>
                                  </button>
                                );
                              })}
                            </div>
                            <div className="mt-2 flex items-center gap-2">
                              <input
                                type="color"
                                value={inkHex}
                                onChange={(e) => setInkHex(e.target.value)}
                                className="h-8 w-12 border border-border/40 cursor-pointer p-0 bg-transparent"
                                aria-label="Custom ink color"
                              />
                              <input
                                type="text"
                                value={inkHex}
                                onChange={(e) => setInkHex(e.target.value)}
                                className="text-[11px] font-mono h-8 w-24 px-2 border border-border/40 bg-background text-foreground"
                                aria-label="Hex ink color"
                                maxLength={7}
                                spellCheck={false}
                              />
                              <span className="text-[10px] text-muted-foreground">Custom hex</span>
                            </div>
                          </div>
                        )}

                        {/* ─── BACKGROUND (box behind typed text) — same-to-same
                            section with the watermark ─── */}
                        {textStyleRelevant && (
                          <div className="border-b border-border/70 py-4">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                                <Square className="h-3 w-3" /> Background
                              </span>
                              <button
                                type="button"
                                onClick={() => setSigBgEnabled(!sigBgEnabled)}
                                className="keep-rounded relative inline-flex h-5 w-9 items-center rounded-full transition-colors bg-primary"
                                aria-pressed={sigBgEnabled}
                                aria-label={sigBgEnabled ? 'Disable signature background' : 'Enable signature background'}
                              >
                                <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${sigBgEnabled ? 'translate-x-5' : 'translate-x-1'}`} />
                              </button>
                            </div>
                            {sigBgEnabled && (
                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <input
                                    type="color"
                                    value={sigBgColor}
                                    onChange={(e) => setSigBgColor(e.target.value)}
                                    className="h-9 w-12 cursor-pointer bg-background p-0.5 border border-border/60"
                                    aria-label="Pick background color"
                                  />
                                  <input
                                    type="text"
                                    value={sigBgColor}
                                    onChange={(e) => setSigBgColor(e.target.value)}
                                    className="h-9 flex-1 px-2 bg-background text-xs font-mono text-foreground border border-border/60"
                                    maxLength={7}
                                    spellCheck={false}
                                    aria-label="Type hex background color"
                                  />
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] text-muted-foreground">Padding</span>
                                  <Input
                                    type="number"
                                    min={0}
                                    max={40}
                                    value={sigBgPadding}
                                    onChange={(e) => {
                                      const n = parseInt(e.target.value, 10);
                                      if (!isNaN(n) && n >= 0 && n <= 40) setSigBgPadding(n);
                                    }}
                                    className="w-20 text-sm h-8"
                                    aria-label="Background padding in points"
                                  />
                                </div>
                                <div className="flex items-center gap-1 flex-wrap">
                                  {['#FFFFFF', '#000000', '#FFD600', '#FFEB3B', '#4CAF50', '#2196F3', '#FF9800', '#F44336'].map((c) => (
                                    <button
                                      key={c}
                                      type="button"
                                      onClick={() => setSigBgColor(c)}
                                      className="keep-rounded h-6 w-6 border border-border/60 hover:scale-110 transition-transform"
                                      style={{ background: c }}
                                      aria-label={`Background color ${c}`}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* ─── BORDER (outline around typed text box) — same-to-same
                            section with the watermark ─── */}
                        {textStyleRelevant && (
                          <div className="border-b border-border/70 py-4">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                                <Square className="h-3 w-3" /> Border
                              </span>
                              <button
                                type="button"
                                onClick={() => setSigBorderEnabled(!sigBorderEnabled)}
                                className="keep-rounded relative inline-flex h-5 w-9 items-center rounded-full transition-colors bg-primary"
                                aria-pressed={sigBorderEnabled}
                                aria-label={sigBorderEnabled ? 'Disable signature border' : 'Enable signature border'}
                              >
                                <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${sigBorderEnabled ? 'translate-x-5' : 'translate-x-1'}`} />
                              </button>
                            </div>
                            {sigBorderEnabled && (
                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <input
                                    type="color"
                                    value={sigBorderColor}
                                    onChange={(e) => setSigBorderColor(e.target.value)}
                                    className="h-9 w-12 cursor-pointer bg-background p-0.5 border border-border/60"
                                    aria-label="Pick border color"
                                  />
                                  <input
                                    type="text"
                                    value={sigBorderColor}
                                    onChange={(e) => setSigBorderColor(e.target.value)}
                                    className="h-9 flex-1 px-2 bg-background text-xs font-mono text-foreground border border-border/60"
                                    maxLength={7}
                                    spellCheck={false}
                                    aria-label="Type hex border color"
                                  />
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] text-muted-foreground">Width</span>
                                  <Input
                                    type="number"
                                    min={0.5}
                                    max={10}
                                    step={0.5}
                                    value={sigBorderWidth}
                                    onChange={(e) => {
                                      const n = parseFloat(e.target.value);
                                      if (!isNaN(n) && n >= 0.5 && n <= 10) setSigBorderWidth(n);
                                    }}
                                    className="w-20 text-sm h-8"
                                    aria-label="Border width in points"
                                  />
                                </div>
                                <div className="flex items-center gap-1 flex-wrap">
                                  {['#000000', '#525252', '#DC2626', '#16A34A', '#2563EB', '#CA8A04', '#7C3AED', '#FFFFFF'].map((c) => (
                                    <button
                                      key={c}
                                      type="button"
                                      onClick={() => setSigBorderColor(c)}
                                      className={`keep-rounded h-6 w-6 border ${c === '#FFFFFF' ? 'border-border' : 'border-border/60'} hover:scale-110 transition-transform`}
                                      style={{ background: c }}
                                      aria-label={`Border color ${c}`}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* ─── LETTER SPACING slider — same-to-same with the
                            watermark (-3pt tight … 15pt loose) ─── */}
                        {textStyleRelevant && (
                          <div className="border-b border-border/70 py-4">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Letter spacing</span>
                              <span className="text-xs font-bold text-primary tabular-nums">{sigLetterSpacing > 0 ? '+' : ''}{sigLetterSpacing} pt</span>
                            </div>
                            <input
                              type="range"
                              min={-3}
                              max={15}
                              step={0.5}
                              value={sigLetterSpacing}
                              onChange={(e) => setSigLetterSpacing(Number(e.target.value))}
                              className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                              aria-label="Letter spacing"
                            />
                            <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                              <span>-3pt (tight)</span>
                              <span>15pt (loose)</span>
                            </div>
                          </div>
                        )}

                        {/* ─── FONT SIZE (8–144 pt) + FIT TO PAGE — same-to-same
                            section with the watermark ─── */}
                        {textStyleRelevant && (
                          <div className="border-b border-border/70 py-4">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Font size</span>
                              <span className="text-xs font-bold text-primary tabular-nums">{placeKind === 'initials' && initMode === 'type' ? initTextSize : sigTextSize} pt</span>
                            </div>
                            <input
                              id="sign-size"
                              type="range"
                              min={8}
                              max={144}
                              step={1}
                              value={placeKind === 'initials' && initMode === 'type' ? initTextSize : sigTextSize}
                              onChange={(e) => (placeKind === 'initials' && initMode === 'type' ? setInitTextSize(parseInt(e.target.value, 10)) : setSigTextSize(parseInt(e.target.value, 10)))}
                              className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                              aria-label="Font size in points"
                            />
                            <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                              <span>8 pt</span>
                              <span>72 pt</span>
                              <span>144 pt</span>
                            </div>
                            <div className="mt-2.5 flex items-center gap-2">
                              <button
                                type="button"
                                role="switch"
                                aria-checked={sigFitToPage}
                                onClick={() => setSigFitToPage(!sigFitToPage)}
                                className="keep-rounded relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors bg-primary"
                                aria-label={sigFitToPage ? 'Disable fit to page size' : 'Enable fit to page size'}
                              >
                                <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${sigFitToPage ? 'translate-x-5' : 'translate-x-1'}`} />
                              </button>
                              <span className="text-sm font-bold text-foreground">Fit to page</span>
                              <span className="text-[10px] text-muted-foreground">Size the text to about half the page diagonal, per page</span>
                            </div>
                          </div>
                        )}

                        {/* ─── POSITION — 3×3 grid + Mosaic + free drag placement
                            (always visible — same-to-same section with the
                            watermark). Tap a zone to place the item there on
                            the current page; click the page to place it
                            anywhere; Mosaic repeats it across the whole page. ─── */}
                        <div className="border-b border-border/70 py-4">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2.5">Position</span>
                          <div className="flex items-center gap-4 sm:gap-5">
                            <div
                              role="radiogroup"
                              aria-label="Position zone on the page"
                              className={`grid shrink-0 grid-cols-3 border border-border/70 transition-opacity ${mosaicOn ? 'pointer-events-none opacity-35' : ''}`}
                            >
                              {ZONE_ORDER.map((zone) => {
                                const active = !mosaicOn && posZone === zone;
                                return (
                                  <button
                                    key={zone}
                                    type="button"
                                    role="radio"
                                    aria-checked={active}
                                    aria-label={ZONE_LABELS[zone]}
                                    onClick={() => { setPosZone(zone); placeOrMoveZone(zone); }}
                                    className={`flex h-11 w-11 items-center justify-center border-[0.5px] border-border/40 transition-colors ${active ? 'bg-primary/10' : 'hover:bg-muted/60'}`}
                                  >
                                    {active && <span className="block h-4 w-4 rounded-full bg-primary" aria-hidden="true" />}
                                  </button>
                                );
                              })}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={mosaicOn}
                                  onClick={() => setMosaicOn(!mosaicOn)}
                                  className="keep-rounded relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors bg-primary"
                                  aria-label={mosaicOn ? 'Disable mosaic tiling' : 'Enable mosaic tiling'}
                                >
                                  <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${mosaicOn ? 'translate-x-5' : 'translate-x-1'}`} />
                                </button>
                                <span className="text-sm font-bold text-foreground">Mosaic</span>
                              </div>
                              <p className="mt-1 text-[10px] text-muted-foreground leading-snug">
                                {mosaicOn
                                  ? 'Tiled across the page — position ignored.'
                                  : 'Single item — position applies.'}
                              </p>
                            </div>
                          </div>
                          <p className="mt-3 text-[10px] leading-snug text-muted-foreground">
                            Everything you place is applied to all {numPages || ''} page{numPages === 1 ? '' : 's'} automatically — move it on any page and every page follows.
                          </p>
                        </div>

                        {/* ─── FINE-TUNE (collapsible) — opacity and
                            rotation grouped into one accordion row so the
                            sidebar stays compact and scannable ─── */}
                        <details className="group/fine border-b border-border/70 py-2">
                          <summary className="flex cursor-pointer select-none list-none items-center justify-between gap-2 py-2 [&::-webkit-details-marker]:hidden">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Fine-tune placement</span>
                            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-open/fine:rotate-180" />
                          </summary>
                          <div className="pt-1">
                        <div className="border-b border-border/40 py-3">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Opacity</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{inkOpacity}%</span>
                          </div>
                          <input
                            id="sign-opacity"
                            type="range"
                            min={10}
                            max={100}
                            step={5}
                            value={inkOpacity}
                            onChange={(e) => setInkOpacity(parseInt(e.target.value, 10))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Ink opacity"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>10% (faint)</span>
                            <span>55%</span>
                            <span>100% (solid)</span>
                          </div>
                        </div>

                        {/* ─── ROTATION — same-to-same slider + degree chips ─── */}
                        <div className="py-3">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Rotation</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{inkRotation}°</span>
                          </div>
                          <input
                            id="sign-rotation"
                            type="range"
                            min={-180}
                            max={180}
                            step={5}
                            value={inkRotation}
                            onChange={(e) => setInkRotation(Number(e.target.value))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Rotation angle"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>-180°</span>
                            <span>0°</span>
                            <span>+180°</span>
                          </div>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {[-45, -12, 0, 12, 45].map((r) => {
                              const active = inkRotation === r;
                              return (
                                <button
                                  key={r}
                                  type="button"
                                  onClick={() => setInkRotation(r)}
                                  aria-pressed={active}
                                  aria-label={`Set rotation to ${r} degrees`}
                                  className={`inline-flex h-8 items-center border px-3 text-[11px] font-bold tabular-nums transition-colors ${active ? 'border-primary bg-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'}`}
                                >
                                  {r}°
                                </button>
                              );
                            })}
                          </div>
                        </div>
                          </div>
                        </details>

                        {/* ─── SIGNER INFO (collapsible) — appearance detail lines
                            under the signature, grouped to keep the sidebar
                            compact ─── */}
                        {placeKind === 'signature' && (
                          <details className="group/info border-b border-border/70 py-2">
                            <summary className="flex cursor-pointer select-none list-none items-center justify-between gap-2 py-2 [&::-webkit-details-marker]:hidden">
                              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Signer info</span>
                              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-open/info:rotate-180" />
                            </summary>
                            <div className="pt-1">
                          <div className="py-3">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Signature details</span>
                            <div>
                              <label htmlFor="sig-reason" className="block text-[10px] text-muted-foreground mb-0.5">Reason</label>
                              <Input
                                id="sig-reason"
                                type="text"
                                value={sigReason}
                                onChange={(e) => setSigReason(e.target.value)}
                                placeholder="e.g. I approve this contract"
                                className="h-9 text-sm"
                                autoComplete="off"
                              />
                            </div>
                            <div>
                              <label htmlFor="sig-location" className="block text-[10px] text-muted-foreground mb-0.5">Location</label>
                              <Input
                                id="sig-location"
                                type="text"
                                value={sigLocation}
                                onChange={(e) => setSigLocation(e.target.value)}
                                placeholder="e.g. New York, NY"
                                className="h-9 text-sm"
                                autoComplete="off"
                              />
                            </div>
                            <div>
                              <label htmlFor="sig-contact" className="block text-[10px] text-muted-foreground mb-0.5">Contact</label>
                              <Input
                                id="sig-contact"
                                type="text"
                                value={sigContact}
                                onChange={(e) => setSigContact(e.target.value)}
                                placeholder="e.g. name@example.com"
                                className="h-9 text-sm"
                                autoComplete="off"
                              />
                            </div>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <Checkbox checked={showSigLabels} onCheckedChange={(v) => setShowSigLabels(v === true)} aria-label="Show labels before the reason, location, and contact lines" />
                              <span className="text-xs font-medium text-foreground">Show labels</span>
                            </label>
                          </div>
                            </div>
                          </details>
                        )}

                        {/* ─── PLACED ITEMS ─── */}
                        <div className="py-4">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Placed items</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{items.length}</span>
                          </div>
                          {items.length === 0 ? (
                            <p className="text-[11px] text-muted-foreground mt-1">Nothing placed yet.</p>
                          ) : (
                            <ul className="mt-2 space-y-1.5 max-h-48 overflow-y-auto pr-1">
                              {items.map((it) => {
                                const Icon = ITEM_ICON[it.kind];
                                return (
                                  <li key={it.id} className="flex items-center gap-2 rounded-md border border-border/60 bg-background px-2.5 py-2">
                                    <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
                                    <span className="flex-1 min-w-0 text-xs font-semibold text-foreground truncate">{itemLabel(it)}</span>
                                    <span className="text-[10px] text-muted-foreground shrink-0 tabular-nums">{it.allPages === false ? `Page ${it.page}` : 'All pages'}</span>
                                    <button
                                      type="button"
                                      onClick={() => removeItem(it.id)}
                                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-red-50 hover:text-red-500 transition-colors"
                                      aria-label={`Remove ${itemLabel(it)}${it.allPages === false ? ` on page ${it.page}` : ' from all pages'}`}
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>

                        {/* Mobile settings pill moved OUT of the drawer: it is now a
                            sibling of the workspace (see after <PdfToolWorkspace />)
                            so the drawer transform can never push it off-screen. */}
                      </div>
                    }
                  />
                  {shortcuts.modal}
                  {/* Mobile-only drawer controls — siblings of the workspace so the
                      fixed-position buttons are never caught by the drawer transform. */}
                  <div
                    className="pdf-drawer-backdrop lg:hidden fixed inset-0 top-[57px] z-[180] bg-black/45"
                    style={{ display: settingsOpen ? 'block' : 'none' }}
                    onClick={closeSettingsNow}
                    aria-hidden="true"
                  />
                  <button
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
                    className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-lg active:scale-95 transition-transform"
                  >
                    <Settings2 className="h-4 w-4" />
                    Settings
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {!originalFile && (
          <>
            {/* SECTION: FEATURES — unified ToolLanding kit */}
            <FeatureList title="The Best Free PDF Sign Tool" features={FEATURE_CARDS} band="light" />

            {/* SECTION: HOW IT WORKS — unified ToolLanding kit */}
            <HowItWorksSteps title="Three Steps to a Signed PDF" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

            {/* SECTION: USE CASES — unified ToolLanding kit */}
            <UseCaseList title="Who Signs PDFs Here?" useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
          </>
        )}

        {/* SECTION: FAQ — unified ToolLanding kit */}
        {/* SECTION: DEEP GUIDE — six-part capability block, sits ABOVE the FAQ (guide/FAQ/More-Tools untouched) */}
        <ToolDeepGuide content={PDF_DEEP_GUIDE['/pdf-sign/']} />

        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Sign Your PDF?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Type, draw, or upload — flattened so it works in every reader.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <PenTool className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-annotate/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Annotate</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-image-extract/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Image Extract</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>
            </div>
          </div>
        </section>

        {!originalFile && <RelatedPdfTools currentHref="/pdf-sign/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
