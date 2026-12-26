'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import { usePdfDesktopShortcuts } from '@/hooks/use-pdf-desktop-shortcuts';
import PdfPageThumbRail from '@/components/shared/PdfPageThumbRail';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import { PdfSettingsPageNav, PdfSettingsZoom } from '@/components/shared/pdf-settings-controls';
import { Brush, PenTool, StickyNote, Square, Circle, Minus, ArrowRight, Undo2, Redo2, Trash2, Download, Loader2, Shield, Layers, MousePointerClick, Settings2, FileDown, FileText, Globe, Move, CheckCircle2, RotateCw, ArrowLeft, Check, X, Spline, Type, LucideIcon } from '@/components/shared/sprite-icons';
import { loadPdfjs } from '@/lib/pdfjs';


const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: Brush, title: 'Nine Markup Tools', desc: 'Highlight areas, draw rectangles and ellipses, add lines and arrows, sketch freehand ink, strike through text or squiggle-under it, and drop sticky notes — all on one page preview.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Layers, title: 'Flattened Marks', desc: 'Marks are drawn into the page content, not added as removable comments. Every PDF reader shows them exactly as you drew them — on screen and on paper.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf.js renders the preview and pdf-lib writes the marks, all inside your browser. No uploads, no tracking, no copies.', color: 'from-primary to-primary' },
  { icon: MousePointerClick, title: 'Undo Until It Is Right', desc: 'Nothing changes until you click Apply. Remove the last mark or clear the whole page, redraw as often as you like, then download one clean file.', color: 'from-teal-600 to-teal-500' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. The first page appears instantly. Your file stays on your device.' },
  { icon: Brush, title: '2. Mark Up the Pages', desc: 'Pick a tool and a color, then drag on the page to highlight, draw, or sketch. Click to drop a sticky note. Flip pages to keep going.' },
  { icon: FileDown, title: '3. Apply and Download', desc: 'Click "Apply Marks & Download". pdf-lib draws every mark into the pages as real vector content. Then download the finished PDF.' },
];

const USE_CASES = [
  { icon: FileText, name: 'Review & Feedback', desc: 'Mark up drafts and contracts: highlight the clauses that matter, arrow the fixes, and note your questions for the author.' },
  { icon: StickyNote, name: 'Study Notes', desc: 'Highlight key passages and add short notes while you study. The marks print with the page, so paper copies keep your notes too.' },
  { icon: PenTool, name: 'Design Sign-Offs', desc: 'Circle the approved option, sketch corrections over mockups, and send one annotated file instead of ten screenshots.' },
  { icon: Move, name: 'Team Handoffs', desc: 'Point at the exact spot with an arrow and a note so teammates know what to change without a meeting.' },
  { icon: Globe, name: 'Client Approvals', desc: 'Send clients a marked-up PDF they can open anywhere. Flattened marks cannot be accidentally deleted from the file.' },
  { icon: CheckCircle2, name: 'Checklist Printing', desc: 'Highlight the items that still need work and note deadlines before you print — the marks come out of the printer with the page.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF annotate tool free and private?', a: 'Yes, it is 100% free with no signup and no watermark. Your PDF never leaves your device — pdf.js and pdf-lib do all the work inside your browser. No upload, no server, no copies.' },
  { q: 'Are the marks flattened into the PDF?', a: 'Yes. Marks are drawn straight into the page content as vector graphics and text, so they show in every PDF reader and print exactly as you drew them. They are not movable comment annotations.' },
  { q: 'Can I undo marks before download?', a: 'Yes. Nothing is written into the file until you click "Apply Marks & Download". "Undo" removes the last mark on the current page and "Clear page" removes all of them, so you can redraw as often as you like.' },
  { q: 'Does it work on scanned PDFs?', a: 'Yes. Scanned pages render as images and your marks are drawn on top of them. Highlights sit over the scan, so they work the same way as on text pages.' },
  { q: 'Does it work on mobile?', a: 'Yes. Draw with your finger or a stylus — the canvas ignores accidental scroll while you draw. Open the Settings pill to pick tools and colors, then apply and download as usual.' },
];

// ─── Types & constants ───────────────────────────────────────────────────────

interface Pt {
  x: number;
  y: number;
}

// PDFCraft comment types parity: underline (Markup::Underline), free text box
// (FreeText), polygon/polyline (Polygon / PolyLine) and rubber stamps (Stamp).
type MarkType = 'highlight' | 'rect' | 'ellipse' | 'line' | 'arrow' | 'pen' | 'note' | 'strike' | 'squiggly' | 'underline' | 'textbox' | 'polygon' | 'polyline' | 'stamp';

interface AnnotMark {
  id: number;
  page: number;
  type: MarkType;
  color: string;
  width: number;
  opacity: number;
  fontSize: number;
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  points: Pt[];
  // PDFCraft Style::fill parity: interior colour for rectangles, ellipses,
  // polygons, text boxes and stamps; null = no fill.
  fill?: string | null;
  // PDFCraft /LE parity: the line-ending style at each end of a line, arrow
  // or polyline.
  endStart?: LineEndingKind;
  endEnd?: LineEndingKind;
}

interface DraftShape {
  type: Exclude<MarkType, 'note' | 'textbox' | 'stamp' | 'polygon' | 'polyline'>;
  start: Pt;
  current: Pt;
  points: Pt[];
}

interface NoteDraft {
  x: number;
  y: number;
  text: string;
  // PDFCraft parity: the click can open a sticky note or a free text box.
  kind?: 'note' | 'textbox';
}

// The Erase tool is a mode, not a mark type — it deletes existing marks.
type ToolKind = MarkType | 'erase';

// ─── Erase hit-testing (PDF point space) ────────────────────────────────────

/** Touch tolerance around marks, in PDF points. */
const ERASE_TOL = 6;

function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 <= 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

/** True when a click/drag point touches the mark's on-page geometry. */
function markHitsPoint(m: AnnotMark, pt: Pt): boolean {
  const tol = ERASE_TOL + (m.width ?? 0);
  switch (m.type) {
    case 'line':
    case 'arrow':
      return distToSegment(pt.x, pt.y, m.x1, m.y1, m.x2, m.y2) <= tol;
    case 'pen':
    case 'polyline':
    case 'polygon': {
      const pts = m.points ?? [];
      if (pts.length === 0) return false;
      if (pts.length === 1) return Math.hypot(pt.x - pts[0].x, pt.y - pts[0].y) <= tol;
      for (let i = 0; i + 1 < pts.length; i += 1) {
        if (distToSegment(pt.x, pt.y, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) <= tol) return true;
      }
      return false;
    }
    case 'note':
    case 'stamp':
      // Free-floating chips — approximate their footprint with a small box.
      return pt.x >= m.x - tol && pt.x <= m.x + 30 + tol && pt.y >= m.y - tol && pt.y <= m.y + 30 + tol;
    case 'textbox':
      return pt.x >= m.x - tol && pt.x <= m.x + (m.w || 180) + tol && pt.y >= m.y - tol && pt.y <= m.y + (m.h || 40) + tol;
    default:
      // highlight, rect, ellipse, strike, squiggly, underline — bounding boxes
      return pt.x >= m.x - tol && pt.x <= m.x + m.w + tol && pt.y >= m.y - tol && pt.y <= m.y + m.h + tol;
  }
}

// PDFCraft LineEnding parity (ISO 32000-2 Table 217): the ten styles a line,
// arrow or polyline can put at each end.
const LINE_ENDINGS = ['none', 'open', 'closed', 'square', 'circle', 'diamond', 'butt', 'slash', 'ropen', 'rclosed'] as const;
type LineEndingKind = (typeof LINE_ENDINGS)[number];
const ENDING_LABELS: Record<LineEndingKind, string> = {
  none: 'None',
  open: 'Open arrow',
  closed: 'Closed arrow',
  square: 'Square',
  circle: 'Circle',
  diamond: 'Diamond',
  butt: 'Butt',
  slash: 'Slash',
  ropen: 'Reverse open',
  rclosed: 'Reverse closed',
};

// PDFCraft's standard business stamps (StampKind::ALL, StandardBusiness group):
// label and the colour StampKind::color() gives each.
const STAMPS: Array<{ label: string; color: string }> = [
  { label: 'APPROVED', color: '#215F21' },
  { label: 'COMPLETED', color: '#215F21' },
  { label: 'CONFIDENTIAL', color: '#CC1919' },
  { label: 'DRAFT', color: '#1A4CB3' },
  { label: 'FINAL', color: '#215F21' },
  { label: 'FOR COMMENT', color: '#1A4CB3' },
  { label: 'FOR PUBLIC RELEASE', color: '#1A4CB3' },
  { label: 'INFORMATION ONLY', color: '#1A4CB3' },
  { label: 'NOT APPROVED', color: '#CC1919' },
  { label: 'NOT FOR PUBLIC RELEASE', color: '#CC1919' },
  { label: 'PRELIMINARY RESULTS', color: '#1A4CB3' },
  { label: 'VOID', color: '#CC1919' },
];

const MAX_MARKS = 500;

const TOOL_META: { value: ToolKind; label: string; icon: LucideIcon; hint: string }[] = [
  { value: 'highlight', label: 'Highlight', icon: Brush, hint: 'Drag on the page to highlight an area.' },
  { value: 'rect', label: 'Rectangle', icon: Square, hint: 'Drag to draw a rectangle outline.' },
  { value: 'ellipse', label: 'Ellipse', icon: Circle, hint: 'Drag to draw an ellipse outline.' },
  { value: 'line', label: 'Line', icon: Minus, hint: 'Drag to draw a straight line.' },
  { value: 'strike', label: 'Strikethrough', icon: Type, hint: 'Drag over text to strike a line through the middle.' },
  { value: 'squiggly', label: 'Squiggly underline', icon: Spline, hint: 'Drag along text for a wavy underline.' },
  { value: 'arrow', label: 'Arrow', icon: ArrowRight, hint: 'Drag to draw a line with an arrowhead at the end.' },
  { value: 'pen', label: 'Pen', icon: PenTool, hint: 'Press and drag to sketch freehand ink.' },
  { value: 'note', label: 'Note', icon: StickyNote, hint: 'Click where the note goes, then type.' },
  // PDFCraft comment tool parity
  { value: 'underline', label: 'Underline', icon: Minus, hint: 'Drag over text to draw a line under it.' },
  { value: 'textbox', label: 'Text box', icon: Type, hint: 'Click where the text box goes, then type.' },
  { value: 'polygon', label: 'Polygon', icon: Square, hint: 'Click each corner, then Finish shape.' },
  { value: 'polyline', label: 'Connected lines', icon: Spline, hint: 'Click each vertex, then Finish shape.' },
  { value: 'stamp', label: 'Stamp', icon: CheckCircle2, hint: 'Click where the stamp goes.' },
  { value: 'erase', label: 'Erase', icon: Trash2, hint: 'Click a mark or drag across marks to delete them.' },
];

const COLORS: { hex: string; name: string; check: string }[] = [
  { hex: '#FDE047', name: 'Yellow', check: '#111827' },
  { hex: '#EF4444', name: 'Red', check: '#FFFFFF' },
  { hex: '#22C55E', name: 'Green', check: '#FFFFFF' },
  { hex: '#3B82F6', name: 'Blue', check: '#FFFFFF' },
  { hex: '#111827', name: 'Black', check: '#FFFFFF' },
  // PDFCraft named-colour palette parity
  { hex: '#FF8A00', name: 'Orange', check: '#FFFFFF' },
  { hex: '#8A3FD1', name: 'Purple', check: '#FFFFFF' },
  { hex: '#FF5FA2', name: 'Pink', check: '#FFFFFF' },
  { hex: '#808080', name: 'Gray', check: '#FFFFFF' },
  { hex: '#FFFFFF', name: 'White', check: '#111827' },
];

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

function wrapPdfText(text: string, measure: (s: string) => number, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\n/)) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      out.push('');
      continue;
    }
    let line = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const test = `${line} ${words[i]}`;
      if (measure(test) <= maxW) {
        line = test;
      } else {
        out.push(line);
        line = words[i];
      }
    }
    out.push(line);
  }
  return out;
}

function draftToMark(d: DraftShape, page: number, color: string, width: number, opacity: number, fontSize: number, id: number, fill: string | null = null): AnnotMark {
  const base: AnnotMark = {
    id,
    page,
    type: d.type,
    color,
    width,
    opacity,
    fontSize,
    text: '',
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 0,
    points: [],
    fill,
  };
  if (d.type === 'highlight' || d.type === 'rect' || d.type === 'ellipse' || d.type === 'strike' || d.type === 'squiggly' || d.type === 'underline') {
    base.x = Math.min(d.start.x, d.current.x);
    base.y = Math.min(d.start.y, d.current.y);
    base.w = Math.abs(d.current.x - d.start.x);
    base.h = Math.abs(d.current.y - d.start.y);
  } else if (d.type === 'line' || d.type === 'arrow') {
    base.x1 = d.start.x;
    base.y1 = d.start.y;
    base.x2 = d.current.x;
    base.y2 = d.current.y;
  } else if (d.type === 'pen') {
    base.points = d.points.length > 0 ? d.points : [d.start];
  }
  return base;
}

function arrowHeadLines(x1: number, y1: number, x2: number, y2: number, width: number): Array<{ a: Pt; b: Pt }> {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const headLen = Math.max(8, width * 3.5);
  const out: Array<{ a: Pt; b: Pt }> = [];
  for (const off of [Math.PI - 0.44, Math.PI + 0.44]) {
    out.push({
      a: { x: x2, y: y2 },
      b: { x: x2 + headLen * Math.cos(ang + off), y: y2 + headLen * Math.sin(ang + off) },
    });
  }
  return out;
}

// PDFCraft line-ending parity: geometry of one /LE style at a line's tip,
// pointing from `from` toward the tip. Shared by the canvas preview and the
// pdf-lib output. `fillPoly`/`circle` are filled shapes; `lines` are strokes.
type EndingGeometry = {
  lines: Array<{ a: Pt; b: Pt }>;
  fillPoly: Pt[] | null;
  circle: { x: number; y: number; r: number } | null;
};
function endingGeometry(kind: LineEndingKind, from: Pt, tip: Pt, width: number): EndingGeometry {
  if (kind === 'none') return { lines: [], fillPoly: null, circle: null };
  const ang = Math.atan2(tip.y - from.y, tip.x - from.x);
  const head = Math.max(8, width * 3.5);
  const dir = { x: Math.cos(ang), y: Math.sin(ang) };
  const perp = { x: -dir.y, y: dir.x };
  const back = (d: number): Pt => ({ x: tip.x - dir.x * d, y: tip.y - dir.y * d });
  const side = (d: number): Pt => ({ x: tip.x + perp.x * d, y: tip.y + perp.y * d });
  switch (kind) {
    case 'open':
      return { lines: arrowHeadLines(from.x, from.y, tip.x, tip.y, width), fillPoly: null, circle: null };
    case 'ropen': {
      const base = back(head);
      const off = 0.44;
      const len = head * 1.25;
      return {
        lines: [
          { a: tip, b: { x: base.x + Math.cos(ang + Math.PI - off) * len, y: base.y + Math.sin(ang + Math.PI - off) * len } },
          { a: tip, b: { x: base.x + Math.cos(ang + Math.PI + off) * len, y: base.y + Math.sin(ang + Math.PI + off) * len } },
        ],
        fillPoly: null,
        circle: null,
      };
    }
    case 'closed':
      return { lines: [], fillPoly: [tip, { x: back(head).x + perp.x * head * 0.5, y: back(head).y + perp.y * head * 0.5 }, { x: back(head).x - perp.x * head * 0.5, y: back(head).y - perp.y * head * 0.5 }], circle: null };
    case 'rclosed': {
      const tipB = back(head * 1.6);
      const baseB = { x: tipB.x - dir.x * head, y: tipB.y - dir.y * head };
      return {
        lines: [],
        fillPoly: [tipB, { x: baseB.x + perp.x * head * 0.5, y: baseB.y + perp.y * head * 0.5 }, { x: baseB.x - perp.x * head * 0.5, y: baseB.y - perp.y * head * 0.5 }],
        circle: null,
      };
    }
    case 'square': {
      const s = head * 0.7;
      const d = { x: Math.cos(ang), y: Math.sin(ang) };
      const p = { x: -d.y, y: d.x };
      const c = back(s / 2);
      return {
        lines: [],
        fillPoly: [
          { x: c.x + d.x * (s / 2) + p.x * (s / 2), y: c.y + d.y * (s / 2) + p.y * (s / 2) },
          { x: c.x + d.x * (s / 2) - p.x * (s / 2), y: c.y + d.y * (s / 2) - p.y * (s / 2) },
          { x: c.x - d.x * (s / 2) - p.x * (s / 2), y: c.y - d.y * (s / 2) - p.y * (s / 2) },
          { x: c.x - d.x * (s / 2) + p.x * (s / 2), y: c.y - d.y * (s / 2) + p.y * (s / 2) },
        ],
        circle: null,
      };
    }
    case 'circle':
      return { lines: [], fillPoly: null, circle: { x: back(head * 0.45).x, y: back(head * 0.45).y, r: Math.max(2, head * 0.45) } };
    case 'diamond': {
      const c = back(head * 0.5);
      return {
        lines: [],
        fillPoly: [
          { x: c.x + dir.x * head * 0.55, y: c.y + dir.y * head * 0.55 },
          { x: c.x + perp.x * head * 0.35, y: c.y + perp.y * head * 0.35 },
          { x: c.x - dir.x * head * 0.55, y: c.y - dir.y * head * 0.55 },
          { x: c.x - perp.x * head * 0.35, y: c.y - perp.y * head * 0.35 },
        ],
        circle: null,
      };
    }
    case 'butt': {
      const w2 = Math.max(2, width * 2);
      return { lines: [{ a: side(w2), b: side(-w2) }], fillPoly: null, circle: null };
    }
    case 'slash': {
      const w2 = Math.max(2, width * 2);
      const a1 = { x: tip.x - perp.x * w2 - dir.x * w2, y: tip.y - perp.y * w2 - dir.y * w2 };
      const a2 = { x: tip.x + perp.x * w2 + dir.x * w2, y: tip.y + perp.y * w2 + dir.y * w2 };
      return { lines: [{ a: a1, b: a2 }], fillPoly: null, circle: null };
    }
    default:
      return { lines: [], fillPoly: null, circle: null };
  }
}

// Draw one ending (preview or output share this through their callers).
function drawEnding(ctx: CanvasRenderingContext2D, g: EndingGeometry, color: string, S: number, pH: number) {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  for (const seg of g.lines) {
    ctx.beginPath();
    ctx.moveTo(seg.a.x * S, (pH - seg.a.y) * S);
    ctx.lineTo(seg.b.x * S, (pH - seg.b.y) * S);
    ctx.stroke();
  }
  if (g.fillPoly) {
    ctx.beginPath();
    g.fillPoly.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x * S, (pH - p.y) * S) : ctx.lineTo(p.x * S, (pH - p.y) * S)));
    ctx.closePath();
    ctx.fill();
  }
  if (g.circle) {
    ctx.beginPath();
    ctx.arc(g.circle.x * S, (pH - g.circle.y) * S, g.circle.r * S, 0, Math.PI * 2);
    ctx.fill();
  }
}

// A stamp's box (PDFCraft StampKind::size(): label width at 16 pt * 1.12 + 24,
// at least 80 pt wide, 30 pt tall).
function stampBox(label: string, x: number, y: number, measure: (s: string) => number, W: number, H: number): { x: number; y: number; w: number; h: number } {
  const w = Math.max(80, measure(label) * 1.12 + 24);
  const h = 30;
  return {
    x: clampv(x - w / 2, 0, Math.max(0, W - w)),
    y: clampv(y - h / 2, 0, Math.max(0, H - h)),
    w: Math.min(w, W),
    h: Math.min(h, H),
  };
}

// pdf-lib page subset the ending painter needs (structural, so the real
// PDFPage from the dynamic import fits without a static import).
type RgbLike = { r: number; g: number; b: number };
type RgbFn = (r: number, g: number, b: number) => RgbLike;
type EndPage = {
  drawLine: (o: { start: Pt; end: Pt; thickness: number; color: RgbLike; opacity?: number; lineCap?: number }) => void;
  drawCircle: (o: { x: number; y: number; size: number; color: RgbLike; opacity?: number }) => void;
  drawSvgPath: (path: string, o: { x: number; y: number; color?: RgbLike; borderColor?: RgbLike; borderWidth?: number; opacity?: number; borderOpacity?: number }) => void;
};

// Draw one /LE ending into the PDF output (mirrors endingGeometry above).
function applyEnding(pg: EndPage, kind: LineEndingKind, from: Pt, tip: Pt, width: number, opacity: number, col: RgbLike, rgb: RgbFn, H: number) {
  const g = endingGeometry(kind, from, tip, width);
  for (const seg of g.lines) {
    pg.drawLine({ start: seg.a, end: seg.b, thickness: Math.max(0.5, width), color: col, opacity, lineCap: 1 });
  }
  if (g.fillPoly) {
    // SVG y runs down from the anchor at the page's top-left, so a PDF point
    // (px, py) is written as (px, H - py) with the anchor at (0, H).
    const path =
      g.fillPoly
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${(H - p.y).toFixed(2)}`)
        .join(' ') + ' Z';
    pg.drawSvgPath(path, { x: 0, y: H, color: rgb(col.r, col.g, col.b), opacity });
  }
  if (g.circle) {
    pg.drawCircle({ x: g.circle.x, y: g.circle.y, size: g.circle.r * 2, color: rgb(col.r, col.g, col.b), opacity });
  }
}

function penSegments(pts: Pt[]): Array<{ a: Pt; b: Pt }> {
  const out: Array<{ a: Pt; b: Pt }> = [];
  for (let i = 1; i < pts.length; i += 1) out.push({ a: pts[i - 1], b: pts[i] });
  return out;
}

// Squiggly underline: small zigzag wave along the bottom edge of the marked
// rect (~3 pt amplitude, ~8 pt half-waves). Shared by the canvas preview and
// the pdf-lib output so both render the same wave.
function squiggleSegments(x: number, y: number, w: number): Array<{ a: Pt; b: Pt }> {
  const out: Array<{ a: Pt; b: Pt }> = [];
  const width = Math.max(1, w);
  const amp = 3;
  const step = 8;
  let cx = x;
  let cy = y;
  let up = true;
  while (cx < x + width) {
    const nx = Math.min(x + width, cx + step);
    const ny = up ? y + amp : y;
    out.push({ a: { x: cx, y: cy }, b: { x: nx, y: ny } });
    cx = nx;
    cy = ny;
    up = !up;
  }
  return out;
}

// Shared sticky-note layout (chip position + wrapped text lines) so the
// canvas preview and the pdf-lib output match.
function noteLayout(
  x: number,
  y: number,
  fontSize: number,
  text: string,
  measure: (s: string) => number,
  W: number,
  H: number
): { chip: number; nx: number; ny: number; tx: number; lines: string[] } {
  const chip = Math.max(10, fontSize);
  const nx = clampv(x, 0, Math.max(0, W - chip));
  const ny = clampv(y, chip, H);
  const tx = clampv(nx + chip + 4, 0, Math.max(0, W - 12));
  const wrapW = Math.max(40, Math.min(220, W - tx - 12));
  const lines = wrapPdfText(text, measure, wrapW).slice(0, 12);
  return { chip, nx, ny, tx, lines };
}

// ─── Canvas preview drawing ──────────────────────────────────────────────────

function drawMarkPreview(ctx: CanvasRenderingContext2D, m: AnnotMark, S: number, pH: number, pW: number) {
  const X = (v: number) => v * S;
  const Y = (v: number) => (pH - v) * S;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (m.type) {
    case 'highlight': {
      ctx.globalAlpha = m.opacity;
      ctx.fillStyle = m.color;
      ctx.fillRect(X(m.x), Y(m.y + m.h), Math.max(1, m.w * S), Math.max(1, m.h * S));
      break;
    }
    case 'rect': {
      if (m.fill) {
        ctx.globalAlpha = m.opacity;
        ctx.fillStyle = m.fill;
        ctx.fillRect(X(m.x), Y(m.y + m.h), Math.max(1, m.w * S), Math.max(1, m.h * S));
        ctx.globalAlpha = 1;
      }
      ctx.globalAlpha = m.opacity;
      ctx.strokeStyle = m.color;
      ctx.lineWidth = Math.max(1, m.width * S);
      ctx.strokeRect(X(m.x), Y(m.y + m.h), Math.max(1, m.w * S), Math.max(1, m.h * S));
      break;
    }
    case 'ellipse': {
      if (m.fill) {
        ctx.globalAlpha = m.opacity;
        ctx.fillStyle = m.fill;
        ctx.beginPath();
        ctx.ellipse(X(m.x + m.w / 2), Y(m.y + m.h / 2), Math.max(1, (m.w / 2) * S), Math.max(1, (m.h / 2) * S), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.globalAlpha = m.opacity;
      ctx.strokeStyle = m.color;
      ctx.lineWidth = Math.max(1, m.width * S);
      ctx.beginPath();
      ctx.ellipse(X(m.x + m.w / 2), Y(m.y + m.h / 2), Math.max(1, (m.w / 2) * S), Math.max(1, (m.h / 2) * S), 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'line': {
      ctx.globalAlpha = m.opacity;
      ctx.strokeStyle = m.color;
      ctx.lineWidth = Math.max(1, m.width * S);
      ctx.beginPath();
      ctx.moveTo(X(m.x1), Y(m.y1));
      ctx.lineTo(X(m.x2), Y(m.y2));
      ctx.stroke();
      drawEnding(ctx, endingGeometry(m.endStart ?? 'none', { x: m.x1, y: m.y1 }, { x: m.x2, y: m.y2 }, m.width), m.color, S, pH);
      drawEnding(ctx, endingGeometry(m.endEnd ?? 'none', { x: m.x2, y: m.y2 }, { x: m.x1, y: m.y1 }, m.width), m.color, S, pH);
      break;
    }
    case 'strike': {
      // Straight line through the vertical middle of the marked rect.
      ctx.strokeStyle = m.color;
      ctx.lineWidth = Math.max(1, m.width * S);
      ctx.beginPath();
      ctx.moveTo(X(m.x), Y(m.y + m.h / 2));
      ctx.lineTo(X(m.x + m.w), Y(m.y + m.h / 2));
      ctx.stroke();
      break;
    }
    case 'squiggly': {
      // Small zigzag wave along the bottom edge of the marked rect.
      ctx.strokeStyle = m.color;
      ctx.lineWidth = Math.max(1, m.width * S);
      for (const seg of squiggleSegments(m.x, m.y, m.w)) {
        ctx.beginPath();
        ctx.moveTo(X(seg.a.x), Y(seg.a.y));
        ctx.lineTo(X(seg.b.x), Y(seg.b.y));
        ctx.stroke();
      }
      break;
    }
    case 'arrow': {
      ctx.globalAlpha = m.opacity;
      ctx.strokeStyle = m.color;
      ctx.lineWidth = Math.max(1, m.width * S);
      ctx.beginPath();
      ctx.moveTo(X(m.x1), Y(m.y1));
      ctx.lineTo(X(m.x2), Y(m.y2));
      ctx.stroke();
      drawEnding(ctx, endingGeometry(m.endStart ?? 'none', { x: m.x1, y: m.y1 }, { x: m.x2, y: m.y2 }, m.width), m.color, S, pH);
      drawEnding(ctx, endingGeometry(m.endEnd ?? 'none', { x: m.x2, y: m.y2 }, { x: m.x1, y: m.y1 }, m.width), m.color, S, pH);
      break;
    }
    case 'pen': {
      ctx.strokeStyle = m.color;
      ctx.fillStyle = m.color;
      ctx.lineWidth = Math.max(1, m.width * S);
      if (m.points.length === 1) {
        ctx.beginPath();
        ctx.arc(X(m.points[0].x), Y(m.points[0].y), Math.max(1.5, (m.width / 2) * S), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(X(m.points[0].x), Y(m.points[0].y));
        for (let i = 1; i < m.points.length; i += 1) ctx.lineTo(X(m.points[i].x), Y(m.points[i].y));
        ctx.stroke();
      }
      break;
    }
    case 'note': {
      const lay = noteLayout(m.x, m.y, m.fontSize, sanitizeWinAnsi(m.text), (t) => {
        ctx.font = `${Math.max(6, m.fontSize * S)}px Helvetica, Arial, sans-serif`;
        return ctx.measureText(t).width / S;
      }, pW, pH);
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = m.color;
      ctx.fillRect(X(lay.nx), Y(lay.ny), lay.chip * S, lay.chip * S);
      ctx.globalAlpha = 1;
      ctx.font = `${Math.max(6, m.fontSize * S)}px Helvetica, Arial, sans-serif`;
      ctx.fillStyle = '#111827';
      ctx.textBaseline = 'alphabetic';
      lay.lines.forEach((line, i) => {
        const baseline = clampv(lay.ny - m.fontSize * 0.85 - i * m.fontSize * 1.3, m.fontSize * 0.6, pH - 2);
        ctx.fillText(line, X(lay.tx), Y(baseline));
      });
      break;
    }
    // PDFCraft comment parity cases
    case 'underline': {
      // Line along the bottom edge of the marked rect.
      ctx.globalAlpha = m.opacity;
      ctx.strokeStyle = m.color;
      ctx.lineWidth = Math.max(1, m.width * S);
      ctx.beginPath();
      ctx.moveTo(X(m.x), Y(m.y));
      ctx.lineTo(X(m.x + m.w), Y(m.y));
      ctx.stroke();
      break;
    }
    case 'textbox': {
      const clean = sanitizeWinAnsi(m.text);
      if (m.fill) {
        ctx.globalAlpha = m.opacity;
        ctx.fillStyle = m.fill;
        ctx.fillRect(X(m.x), Y(m.y + m.h), Math.max(1, m.w * S), Math.max(1, m.h * S));
        ctx.globalAlpha = 1;
      }
      ctx.globalAlpha = m.opacity;
      ctx.strokeStyle = m.color;
      ctx.lineWidth = Math.max(1, m.width * S);
      ctx.strokeRect(X(m.x), Y(m.y + m.h), Math.max(1, m.w * S), Math.max(1, m.h * S));
      ctx.globalAlpha = 1;
      if (clean) {
        ctx.font = `${Math.max(6, m.fontSize * S)}px Helvetica, Arial, sans-serif`;
        ctx.fillStyle = m.color;
        ctx.textBaseline = 'alphabetic';
        const lines = wrapPdfText(clean, (t) => ctx.measureText(t).width / S, Math.max(20, m.w - 8));
        lines.forEach((line, i) => {
          const baseline = clampv(m.y + m.h - m.fontSize * 0.9 - i * m.fontSize * 1.25, m.fontSize * 0.6, m.y + m.h - 2);
          ctx.fillText(line, X(m.x + 4), Y(baseline));
        });
      }
      break;
    }
    case 'polygon': {
      if (m.points.length >= 2) {
        if (m.fill) {
          ctx.globalAlpha = m.opacity;
          ctx.fillStyle = m.fill;
          ctx.beginPath();
          m.points.forEach((p, i) => (i === 0 ? ctx.moveTo(X(p.x), Y(p.y)) : ctx.lineTo(X(p.x), Y(p.y))));
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.globalAlpha = m.opacity;
        ctx.strokeStyle = m.color;
        ctx.lineWidth = Math.max(1, m.width * S);
        ctx.beginPath();
        m.points.forEach((p, i) => (i === 0 ? ctx.moveTo(X(p.x), Y(p.y)) : ctx.lineTo(X(p.x), Y(p.y))));
        ctx.closePath();
        ctx.stroke();
      }
      break;
    }
    case 'polyline': {
      ctx.globalAlpha = m.opacity;
      ctx.strokeStyle = m.color;
      ctx.lineWidth = Math.max(1, m.width * S);
      ctx.beginPath();
      m.points.forEach((p, i) => (i === 0 ? ctx.moveTo(X(p.x), Y(p.y)) : ctx.lineTo(X(p.x), Y(p.y))));
      ctx.stroke();
      if (m.points.length >= 2) {
        const first = m.points[0];
        const last = m.points[m.points.length - 1];
        drawEnding(ctx, endingGeometry(m.endStart ?? 'none', m.points[1] ?? last, first, m.width), m.color, S, pH);
        drawEnding(ctx, endingGeometry(m.endEnd ?? 'none', m.points[m.points.length - 2] ?? first, last, m.width), m.color, S, pH);
      }
      break;
    }
    case 'stamp': {
      const label = sanitizeWinAnsi(m.text).toUpperCase() || 'APPROVED';
      ctx.font = 'bold 16px Helvetica, Arial, sans-serif';
      const measure = (t: string) => ctx.measureText(t).width / S;
      const box = stampBox(label, m.x, m.y, measure, pW, pH);
      if (m.fill) {
        ctx.globalAlpha = m.opacity;
        ctx.fillStyle = m.fill;
        ctx.fillRect(X(box.x), Y(box.y + box.h), box.w * S, box.h * S);
        ctx.globalAlpha = 1;
      }
      ctx.globalAlpha = m.opacity;
      ctx.strokeStyle = m.color;
      ctx.lineWidth = Math.max(1, 1.5 * S);
      ctx.strokeRect(X(box.x), Y(box.y + box.h), box.w * S, box.h * S);
      ctx.globalAlpha = 1;
      ctx.fillStyle = m.color;
      ctx.font = 'bold 16px Helvetica, Arial, sans-serif';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(label).width;
      ctx.fillText(label, X(box.x + Math.max(0, (box.w - tw / S) / 2)), Y(box.y + box.h / 2));
      break;
    }
  }
  ctx.restore();
}

function drawPendingNote(ctx: CanvasRenderingContext2D, nd: NoteDraft, color: string, fontSize: number, S: number, pH: number, pW: number) {
  ctx.save();
  const chip = Math.max(10, fontSize);
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = color;
  ctx.fillRect(nd.x * S, (pH - nd.y) * S, chip * S, chip * S);
  ctx.globalAlpha = 1;
  const clean = sanitizeWinAnsi(nd.text).trim();
  if (!clean) {
    ctx.restore();
    return;
  }
  ctx.font = `${Math.max(6, fontSize * S)}px Helvetica, Arial, sans-serif`;
  ctx.fillStyle = '#111827';
  ctx.textBaseline = 'alphabetic';
  const lay = noteLayout(nd.x, nd.y, fontSize, clean, (t) => ctx.measureText(t).width / S, pW, pH);
  lay.lines.forEach((line, i) => {
    const baseline = clampv(lay.ny - fontSize * 0.85 - i * fontSize * 1.3, fontSize * 0.6, pH - 2);
    ctx.fillText(line, lay.tx * S, (pH - baseline) * S);
  });
  ctx.restore();
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfAnnotateClient() {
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
  // View-only zoom multiplier (1 = fit width). Affects the preview render and
  // the markup overlay together; never touches the exported PDF coordinates.
  const [zoom, setZoom] = useState(1);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Marks + settings
  const [marks, setMarks] = useState<AnnotMark[]>([]);
  const [tool, setTool] = useState<ToolKind>('highlight');
  const [color, setColor] = useState<string>('#FDE047');
  const [strokeW, setStrokeW] = useState<number>(2);
  const [highlightOpacity, setHighlightOpacity] = useState<number>(35);
  const [noteFontSize, setNoteFontSize] = useState<number>(12);
  const [noteDraft, setNoteDraft] = useState<NoteDraft | null>(null);
  // PDFCraft parity: fill colour for shapes (Style::fill), stroke opacity
  // (Style::opacity), line endings (/LE) and the stamp palette (StampKind).
  const [fillColor, setFillColor] = useState<string | 'none'>('none');
  const [lineOpacity, setLineOpacity] = useState<number>(100);
  const [endStart, setEndStart] = useState<LineEndingKind>('none');
  const [endEnd, setEndEnd] = useState<LineEndingKind>('none');
  const [stampIdx, setStampIdx] = useState<number>(0);
  const [polyDraft, setPolyDraft] = useState<Pt[] | null>(null);
  const polyDraftRef = useRef<Pt[] | null>(null);

  // ─── Document-level undo / redo history (marks array snapshots) ────────────
  const undoStackRef = useRef<AnnotMark[][]>([]);
  const redoStackRef = useRef<AnnotMark[][]>([]);
  // Bumped whenever a stack changes so disabled states re-render.
  const [, setHistTick] = useState(0);
  // Live mirror of marks for stack bookkeeping and erase gestures.
  const marksRef = useRef<AnnotMark[]>([]);
  useEffect(() => { marksRef.current = marks; }, [marks]);
  // Active erase drag — one history step per gesture, not per mark.
  const eraseGestureRef = useRef<{ snapshot: AnnotMark[]; changed: boolean } | null>(null);

  /** History-aware marks mutation — every committed change pushes one undo
   *  step and drops the redo tail (standard editor semantics). */
  const commitMarks = useCallback((updater: (prev: AnnotMark[]) => AnnotMark[]) => {
    const prev = marksRef.current;
    const next = updater(prev);
    if (next !== prev) {
      undoStackRef.current.push(prev);
      if (undoStackRef.current.length > 200) undoStackRef.current.shift();
      redoStackRef.current = [];
      marksRef.current = next;
      setMarks(next);
      setHistTick((t) => t + 1);
    }
  }, []);

  /** Undo the last committed marks change (document-wide). */
  const undoMarkChange = useCallback(() => {
    const past = undoStackRef.current;
    if (past.length === 0) return;
    const prevMarks = past.pop() as AnnotMark[];
    redoStackRef.current.push(marksRef.current);
    marksRef.current = prevMarks;
    setMarks(prevMarks);
    setNoteDraft(null);
    polyDraftRef.current = null;
    setPolyDraft(null);
    draftRef.current = null;
    setCanvasError(null);
    setHistTick((t) => t + 1);
  }, []);

  /** Redo the last undone marks change (document-wide). */
  const redoMarkChange = useCallback(() => {
    const future = redoStackRef.current;
    if (future.length === 0) return;
    const nextMarks = future.pop() as AnnotMark[];
    undoStackRef.current.push(marksRef.current);
    marksRef.current = nextMarks;
    setMarks(nextMarks);
    setNoteDraft(null);
    polyDraftRef.current = null;
    setPolyDraft(null);
    draftRef.current = null;
    setCanvasError(null);
    setHistTick((t) => t + 1);
  }, []);

  /** Erase every mark of the current page touched by `pt` (drag-safe). */
  const eraseMarksAt = useCallback((pt: Pt) => {
    const gesture = eraseGestureRef.current;
    setMarks((prev) => {
      const kept = prev.filter((m) => !(m.page === pageNum && markHitsPoint(m, pt)));
      if (kept.length !== prev.length) {
        if (gesture) gesture.changed = true;
        marksRef.current = kept;
      }
      return kept;
    });
  }, [pageNum]);

  // Ctrl+Z / Ctrl+Y (+ Ctrl+Shift+Z) — standard annotate shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undoMarkChange();
      } else if ((e.ctrlKey || e.metaKey) && (key === 'y' || (key === 'z' && e.shiftKey))) {
        e.preventDefault();
        redoMarkChange();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undoMarkChange, redoMarkChange]);

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
  const pageVpRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });
  const renderScaleRef = useRef<number>(0);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);
  const draftRef = useRef<DraftShape | null>(null);
  const idRef = useRef(0);

  const originalFile = files[0] ?? null;
  const pageMarks = useMemo(() => marks.filter((m) => m.page === pageNum), [marks, pageNum]);
  const pagesWithMarks = useMemo(() => new Set(marks.map((m) => m.page)).size, [marks]);
  const activeToolMeta = TOOL_META.find((t) => t.value === tool) ?? TOOL_META[0];

  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    setSettingsOpen(false);
  };

  useEffect(() => {
    if (files.length === 0 || hasResult) closeSettingsNow();
  }, [files.length, hasResult]);

  const nextMarkId = () => {
    idRef.current += 1;
    return idRef.current;
  };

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
    setMarks([]);
    undoStackRef.current = [];
    redoStackRef.current = [];
    setHistTick((t) => t + 1);
    setNoteDraft(null);
    draftRef.current = null;
    setPageNum(1);
    setZoom(1);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buf = await pdfs[0].arrayBuffer();
        const doc = await PDFDocument.load(new Uint8Array(buf), { ignoreEncryption: true });
        if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
        setNumPages(doc.getPageCount());
      } catch {
        setNumPages(0);
      }
    })();
  }, [resetResult]);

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
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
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
    setNoteDraft(null);
    draftRef.current = null;
    polyDraftRef.current = null;
    setPolyDraft(null);
    setPageNum(Math.min(Math.max(1, n), numPages));
  }, [numPages]);

  // ─── Render the current page with pdfjs ────────────────────────────────────
  useEffect(() => {
    if (!originalFile || numPages <= 0) return;
    let cancelled = false;
    (async () => {
      setIsRendering(true);
      try {
        const pdfjsLib = await loadPdfjs();
        const buf = await originalFile.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        if (cancelled) {
          try { await loadingTask.destroy(); } catch { /* ignore */ }
          return;
        }
        const pageToRender = Math.max(1, Math.min(pageNum, pdf.numPages));
        const page = await pdf.getPage(pageToRender);
        const vp1 = page.getViewport({ scale: 1 });
        pageVpRef.current = { width: vp1.width, height: vp1.height };
        const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
        const box = pageBoxRef.current;
        const cssW = Math.max(220, Math.min((box?.clientWidth ?? 640) - 24, 900));
        const fitScale = Math.min(3, Math.max(0.5, (cssW * dpr) / Math.max(1, vp1.width)));
        // View-only zoom: canvas and markup overlay scale together from one
        // px-per-point value. Pointer hit-testing stays accurate at any zoom
        // because it normalizes against the displayed canvas size (clientToPdf).
        // At zoom 1 this is the exact fit scale the tool has always rendered.
        const pxPerPt = fitScale * zoom;
        // Backing-store clamp: never blow past ~5000px on the long edge.
        const scale = Math.min(pxPerPt, Math.max(fitScale, 5000 / Math.max(vp1.width, vp1.height)));
        renderScaleRef.current = scale;
        const vp = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const overlay = overlayRef.current;
        if (!canvas || !overlay || cancelled) {
          try { await loadingTask.destroy(); } catch { /* ignore */ }
          return;
        }
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        overlay.width = canvas.width;
        overlay.height = canvas.height;
        canvas.style.width = `${Math.round((vp1.width * pxPerPt) / dpr)}px`;
        canvas.style.height = `${Math.round((vp1.height * pxPerPt) / dpr)}px`;
        overlay.style.width = canvas.style.width;
        overlay.style.height = canvas.style.height;
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) {
          try { await loadingTask.destroy(); } catch { /* ignore */ }
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const task = page.render({ canvasContext: ctx, viewport: vp, canvas });
        renderTaskRef.current = task;
        await task.promise;
        renderTaskRef.current = null;
        try { await page.cleanup(); await pdf.cleanup(); await loadingTask.destroy(); } catch { /* ignore */ }
        if (!cancelled) setRenderTick((t) => t + 1);
      } catch {
        // Preview errors are non-fatal — the user can still navigate pages.
      } finally {
        if (!cancelled) setIsRendering(false);
      }
    })();
    return () => {
      cancelled = true;
      try { renderTaskRef.current?.cancel(); } catch { /* ignore */ }
    };
  }, [originalFile, numPages, pageNum, fitTick, zoom]);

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

  // ─── Overlay: draw the marks for the current page + live draft ─────────────
  const redrawOverlay = useCallback(() => {
    const overlay = overlayRef.current;
    const vp = pageVpRef.current;
    const S = renderScaleRef.current;
    if (!overlay || vp.width <= 0 || vp.height <= 0 || S <= 0) return;
    const ctx = overlay.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    for (const m of marks) {
      if (m.page === pageNum) drawMarkPreview(ctx, m, S, vp.height, vp.width);
    }
    const d = draftRef.current;
    if (d) {
      const temp = draftToMark(d, pageNum, color, strokeW, lineOpacity / 100, noteFontSize, 0, fillColor === 'none' ? null : fillColor);
      drawMarkPreview(ctx, temp, S, vp.height, vp.width);
    }
    // PDFCraft polygon/polyline parity: live vertex preview while clicking.
    const poly = polyDraftRef.current;
    if (poly && poly.length > 0) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = Math.max(1, strokeW * S);
      ctx.setLineDash([4 * S, 3 * S]);
      ctx.beginPath();
      poly.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x * S, (vp.height - p.y) * S) : ctx.lineTo(p.x * S, (vp.height - p.y) * S)));
      ctx.stroke();
      ctx.setLineDash([]);
      for (const p of poly) {
        ctx.beginPath();
        ctx.arc(p.x * S, (vp.height - p.y) * S, Math.max(2, 2.5 * S), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (noteDraft) {
      drawPendingNote(ctx, noteDraft, color, noteFontSize, S, vp.height, vp.width);
    }
  }, [marks, pageNum, color, strokeW, highlightOpacity, noteFontSize, noteDraft, lineOpacity, fillColor]);

  useEffect(() => {
    redrawOverlay();
  }, [redrawOverlay, renderTick]);

  // PDFCraft per-tool defaults (Style::default_for): the Arrow tool starts with
  // an open arrow at its end; a plain line or a polyline starts bare.
  useEffect(() => {
    if (tool === 'arrow') {
      setEndStart('none');
      setEndEnd('open');
    } else if (tool === 'line' || tool === 'polyline') {
      setEndStart('none');
      setEndEnd('none');
    }
    if (tool !== 'polygon' && tool !== 'polyline') {
      polyDraftRef.current = null;
      setPolyDraft(null);
    }
  }, [tool]);

  // ─── Pointer drawing on the overlay canvas ─────────────────────────────────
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

  const handleOverlayPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isProcessing || isRendering) return;
    const overlay = overlayRef.current;
    const pt = clientToPdf(e.clientX, e.clientY);
    if (!overlay || !pt) return;
    // Erase: click starts a gesture that also covers drag-over deletion.
    if (tool === 'erase') {
      try { overlay.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      eraseGestureRef.current = { snapshot: marksRef.current, changed: false };
      eraseMarksAt(pt);
      return;
    }
    if (tool === 'note') {
      setNoteDraft({ x: pt.x, y: pt.y, text: '' });
      return;
    }
    // PDFCraft comment parity tools
    if (tool === 'textbox') {
      setNoteDraft({ x: pt.x, y: pt.y, text: '', kind: 'textbox' });
      return;
    }
    if (tool === 'stamp') {
      if (marks.length >= MAX_MARKS) {
        setCanvasError('Too many marks on this PDF. Apply or remove some first.');
        return;
      }
      const stamp = STAMPS[stampIdx] ?? STAMPS[0];
      setCanvasError(null);
      commitMarks((prev) => [
        ...prev,
        {
          id: nextMarkId(),
          page: pageNum,
          type: 'stamp',
          color: stamp.color,
          width: 1.5,
          opacity: lineOpacity / 100,
          fontSize: 16,
          text: stamp.label,
          x: pt.x,
          y: pt.y,
          w: 0,
          h: 0,
          x1: 0,
          y1: 0,
          x2: 0,
          y2: 0,
          points: [],
          fill: fillColor === 'none' ? null : fillColor,
        },
      ]);
      return;
    }
    if (tool === 'polygon' || tool === 'polyline') {
      const cur = polyDraftRef.current ?? [];
      const next = [...cur, pt];
      polyDraftRef.current = next;
      setPolyDraft(next);
      redrawOverlay();
      return;
    }
    try { overlay.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    draftRef.current = { type: tool, start: pt, current: pt, points: tool === 'pen' ? [pt] : [] };
    redrawOverlay();
  }, [clientToPdf, isProcessing, isRendering, redrawOverlay, tool, marks.length, stampIdx, lineOpacity, fillColor, pageNum, eraseMarksAt, commitMarks]);

  const handleOverlayPointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    // Active erase gesture — delete every mark the pointer passes over.
    if (eraseGestureRef.current) {
      const ept = clientToPdf(e.clientX, e.clientY);
      if (ept) eraseMarksAt(ept);
      return;
    }
    const d = draftRef.current;
    if (!d) return;
    const pt = clientToPdf(e.clientX, e.clientY);
    if (!pt) return;
    // PDFCraft ortho parity: Shift holds the line level or plumb with its start.
    if (e.shiftKey && (d.type === 'line' || d.type === 'arrow' || d.type === 'pen')) {
      const ref = d.type === 'pen' ? d.points[d.points.length - 1] ?? d.start : d.start;
      const dx = Math.abs(pt.x - ref.x);
      const dy = Math.abs(pt.y - ref.y);
      d.current = dx >= dy ? { x: pt.x, y: ref.y } : { x: ref.x, y: pt.y };
    } else {
      d.current = pt;
    }
    if (d.type === 'pen') {
      const last = d.points[d.points.length - 1];
      if (!last || Math.hypot(d.current.x - last.x, d.current.y - last.y) > 0.8) d.points.push(d.current);
    }
    redrawOverlay();
  }, [clientToPdf, redrawOverlay, eraseMarksAt]);

  const handleOverlayPointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    // Finalize an erase gesture — one undo step for the whole drag.
    const gesture = eraseGestureRef.current;
    if (gesture) {
      eraseGestureRef.current = null;
      if (gesture.changed) {
        undoStackRef.current.push(gesture.snapshot);
        if (undoStackRef.current.length > 200) undoStackRef.current.shift();
        redoStackRef.current = [];
        setHistTick((t) => t + 1);
      }
      return;
    }
    const d = draftRef.current;
    if (!d) return;
    draftRef.current = null;
    const pt = clientToPdf(e.clientX, e.clientY);
    if (pt) d.current = pt;
    if (marks.length >= MAX_MARKS) {
      setCanvasError('Too many marks on this PDF. Apply or remove some first.');
      redrawOverlay();
      return;
    }
    const mark = draftToMark(d, pageNum, color, strokeW, lineOpacity / 100, noteFontSize, nextMarkId(), fillColor === 'none' ? null : fillColor);
    // PDFCraft /LE parity: the chosen endings ride on line, arrow and polyline marks.
    if (mark.type === 'line' || mark.type === 'arrow') {
      mark.endStart = endStart;
      mark.endEnd = endEnd;
    }
    if ((mark.type === 'line' || mark.type === 'arrow') && Math.hypot(mark.x2 - mark.x1, mark.y2 - mark.y1) < 2) {
      redrawOverlay();
      return;
    }
    if ((mark.type === 'highlight' || mark.type === 'rect' || mark.type === 'ellipse' || mark.type === 'strike' || mark.type === 'squiggly' || mark.type === 'underline') && mark.w < 1 && mark.h < 1) {
      redrawOverlay();
      return;
    }
    setCanvasError(null);
    commitMarks((prev) => [...prev, mark]);
  }, [clientToPdf, color, marks.length, noteFontSize, pageNum, redrawOverlay, strokeW, lineOpacity, fillColor, endStart, endEnd, commitMarks]);

  // ─── Polygon / polyline commit (PDFCraft Polygon / PolyLine tools) ─────────
  const finishPoly = useCallback(() => {
    const pts = polyDraftRef.current;
    polyDraftRef.current = null;
    setPolyDraft(null);
    if (!pts) return;
    const need = tool === 'polygon' ? 3 : 2;
    if (pts.length < need) {
      redrawOverlay();
      return;
    }
    if (marks.length >= MAX_MARKS) {
      setCanvasError('Too many marks on this PDF. Apply or remove some first.');
      redrawOverlay();
      return;
    }
    setCanvasError(null);
    commitMarks((prev) => [
      ...prev,
      {
        id: nextMarkId(),
        page: pageNum,
        type: tool === 'polygon' ? 'polygon' : 'polyline',
        color,
        width: strokeW,
        opacity: lineOpacity / 100,
        fontSize: noteFontSize,
        text: '',
        x: 0,
        y: 0,
        w: 0,
        h: 0,
        x1: 0,
        y1: 0,
        x2: 0,
        y2: 0,
        points: pts,
        fill: fillColor === 'none' ? null : fillColor,
        endStart: tool === 'polyline' ? endStart : 'none',
        endEnd: tool === 'polyline' ? endEnd : 'none',
      },
    ]);
  }, [tool, marks.length, pageNum, color, strokeW, lineOpacity, fillColor, endStart, endEnd, noteFontSize, redrawOverlay, commitMarks]);

  const cancelPoly = useCallback(() => {
    polyDraftRef.current = null;
    setPolyDraft(null);
    redrawOverlay();
  }, [redrawOverlay]);

  // ─── Sticky note inline input ──────────────────────────────────────────────
  const commitNote = useCallback(() => {
    if (!noteDraft) return;
    const text = noteDraft.text.trim();
    setNoteDraft(null);
    if (!text) return;
    if (marks.length >= MAX_MARKS) {
      setCanvasError('Too many marks on this PDF. Apply or remove some first.');
      return;
    }
    setCanvasError(null);
    // PDFCraft parity: a text box (FreeText) wraps its text in a bordered box.
    if (noteDraft.kind === 'textbox') {
      commitMarks((prev) => [
        ...prev,
        {
          id: nextMarkId(),
          page: pageNum,
          type: 'textbox',
          color,
          width: strokeW,
          opacity: lineOpacity / 100,
          fontSize: noteFontSize,
          text,
          x: noteDraft.x,
          y: noteDraft.y - 30,
          w: 180,
          h: 40,
          x1: 0,
          y1: 0,
          x2: 0,
          y2: 0,
          points: [],
          fill: fillColor === 'none' ? null : fillColor,
        },
      ]);
      return;
    }
    commitMarks((prev) => [
      ...prev,
      {
        id: nextMarkId(),
        page: pageNum,
        type: 'note',
        color,
        width: strokeW,
        opacity: 1,
        fontSize: noteFontSize,
        text,
        x: noteDraft.x,
        y: noteDraft.y,
        w: 0,
        h: 0,
        x1: 0,
        y1: 0,
        x2: 0,
        y2: 0,
        points: [],
      },
    ]);
  }, [color, marks.length, noteDraft, noteFontSize, pageNum, strokeW, lineOpacity, fillColor, commitMarks]);

  // ─── Clear current page (document-level history aware) ────────────────────
  const clearPage = useCallback(() => {
    const prev = marksRef.current;
    const kept = prev.filter((m) => m.page !== pageNum);
    if (kept.length !== prev.length) {
      undoStackRef.current.push(prev);
      if (undoStackRef.current.length > 200) undoStackRef.current.shift();
      redoStackRef.current = [];
      marksRef.current = kept;
      setMarks(kept);
      setHistTick((t) => t + 1);
    }
    setNoteDraft(null);
    polyDraftRef.current = null;
    setPolyDraft(null);
    draftRef.current = null;
    setCanvasError(null);
  }, [pageNum]);

  // ─── Apply: flatten marks into the PDF with pdf-lib ────────────────────────
  const handleApply = useCallback(async () => {
    if (!originalFile || marks.length === 0 || numPages <= 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setHasResult(false);
    setResultBytes(null);
    try {
      const { PDFDocument, StandardFonts, rgb, LineCapStyle } = await import('pdf-lib');
      setProgress(10);
      const srcBytes = new Uint8Array(await originalFile.arrayBuffer());
      const doc = await PDFDocument.load(srcBytes.slice(), { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
      const pages = doc.getPages();

      const byPage = new Map<number, AnnotMark[]>();
      for (const m of marks) {
        const list = byPage.get(m.page);
        if (list) list.push(m);
        else byPage.set(m.page, [m]);
      }
      const pageNos = Array.from(byPage.keys()).sort((a, b) => a - b).filter((n) => n >= 1 && n <= pages.length);

      for (let idx = 0; idx < pageNos.length; idx += 1) {
        const pageNo = pageNos[idx];
        const pg = pages[pageNo - 1];
        const { width: W, height: H } = pg.getSize();
        for (const m of byPage.get(pageNo) ?? []) {
          const col = hexToRgb(m.color);
          switch (m.type) {
            case 'highlight': {
              pg.drawRectangle({
                x: clampv(m.x, 0, W),
                y: clampv(m.y, 0, H),
                width: Math.max(1, m.w),
                height: Math.max(1, m.h),
                color: rgb(col.r, col.g, col.b),
                opacity: m.opacity,
              });
              break;
            }
            case 'rect': {
              const fillCol = m.fill ? hexToRgb(m.fill) : null;
              pg.drawRectangle({
                x: clampv(m.x, 0, W),
                y: clampv(m.y, 0, H),
                width: Math.max(1, m.w),
                height: Math.max(1, m.h),
                borderColor: rgb(col.r, col.g, col.b),
                borderWidth: Math.max(0.5, m.width),
                borderOpacity: m.opacity,
                ...(fillCol ? { color: rgb(fillCol.r, fillCol.g, fillCol.b), opacity: m.opacity } : {}),
              });
              break;
            }
            case 'ellipse': {
              const fillCol = m.fill ? hexToRgb(m.fill) : null;
              pg.drawEllipse({
                x: clampv(m.x + m.w / 2, 0, W),
                y: clampv(m.y + m.h / 2, 0, H),
                xScale: Math.max(1, m.w / 2),
                yScale: Math.max(1, m.h / 2),
                borderColor: rgb(col.r, col.g, col.b),
                borderWidth: Math.max(0.5, m.width),
                borderOpacity: m.opacity,
                ...(fillCol ? { color: rgb(fillCol.r, fillCol.g, fillCol.b), opacity: m.opacity } : {}),
              });
              break;
            }
            case 'line': {
              // PDFCraft /LE parity: both ends take their chosen ending.
              const from = { x: m.x1, y: m.y1 };
              const to = { x: m.x2, y: m.y2 };
              pg.drawLine({
                start: from,
                end: to,
                thickness: Math.max(0.5, m.width),
                color: rgb(col.r, col.g, col.b),
                opacity: m.opacity,
                lineCap: LineCapStyle.Round,
              });
              applyEnding(pg, m.endStart ?? 'none', from, to, m.width, m.opacity, col, rgb, H);
              applyEnding(pg, m.endEnd ?? 'none', to, from, m.width, m.opacity, col, rgb, H);
              break;
            }
            case 'strike': {
              // Single line at mid-height of the marked rect.
              pg.drawLine({
                start: { x: clampv(m.x, 0, W), y: clampv(m.y + m.h / 2, 0, H) },
                end: { x: clampv(m.x + Math.max(1, m.w), 0, W), y: clampv(m.y + m.h / 2, 0, H) },
                thickness: Math.max(0.5, m.width),
                color: rgb(col.r, col.g, col.b),
                lineCap: LineCapStyle.Round,
              });
              break;
            }
            case 'squiggly': {
              // 4-6+ small line segments forming a wave (~3 pt amplitude) along
              // the bottom edge of the marked rect.
              for (const seg of squiggleSegments(clampv(m.x, 0, Math.max(0, W - 1)), clampv(m.y, 0, H), Math.max(1, m.w))) {
                pg.drawLine({
                  start: { x: seg.a.x, y: seg.a.y },
                  end: { x: seg.b.x, y: seg.b.y },
                  thickness: Math.max(0.5, m.width),
                  color: rgb(col.r, col.g, col.b),
                  lineCap: LineCapStyle.Round,
                });
              }
              break;
            }
            case 'arrow': {
              const from = { x: m.x1, y: m.y1 };
              const to = { x: m.x2, y: m.y2 };
              pg.drawLine({
                start: from,
                end: to,
                thickness: Math.max(0.5, m.width),
                color: rgb(col.r, col.g, col.b),
                opacity: m.opacity,
                lineCap: LineCapStyle.Round,
              });
              applyEnding(pg, m.endStart ?? 'none', from, to, m.width, m.opacity, col, rgb, H);
              applyEnding(pg, m.endEnd ?? 'none', to, from, m.width, m.opacity, col, rgb, H);
              break;
            }
            case 'pen': {
              if (m.points.length === 1) {
                pg.drawCircle(m.points[0].x, m.points[0].y, Math.max(1, m.width / 2), { color: rgb(col.r, col.g, col.b) });
              } else {
                for (const seg of penSegments(m.points)) {
                  pg.drawLine({
                    start: { x: seg.a.x, y: seg.a.y },
                    end: { x: seg.b.x, y: seg.b.y },
                    thickness: Math.max(0.5, m.width),
                    color: rgb(col.r, col.g, col.b),
                    lineCap: LineCapStyle.Round,
                  });
                }
              }
              break;
            }
            case 'note': {
              const clean = sanitizeWinAnsi(m.text).trim();
              const chipColor = hexToRgb(m.color);
              if (clean) {
                const lay = noteLayout(m.x, m.y, m.fontSize, clean, (t) => font.widthOfTextAtSize(t, m.fontSize), W, H);
                pg.drawRectangle({
                  x: lay.nx,
                  y: lay.ny - lay.chip,
                  width: lay.chip,
                  height: lay.chip,
                  color: rgb(chipColor.r, chipColor.g, chipColor.b),
                  opacity: 0.95,
                });
                lay.lines.forEach((line, i) => {
                  if (!line) return;
                  const baseline = clampv(lay.ny - m.fontSize * 0.85 - i * m.fontSize * 1.3, m.fontSize * 0.6, H - 2);
                  pg.drawText(line, { x: lay.tx, y: baseline, size: m.fontSize, font, color: rgb(0.07, 0.09, 0.15) });
                });
              } else {
                pg.drawRectangle({
                  x: clampv(m.x, 0, Math.max(0, W - 10)),
                  y: clampv(m.y - 10, 0, H),
                  width: 10,
                  height: 10,
                  color: rgb(chipColor.r, chipColor.g, chipColor.b),
                  opacity: 0.95,
                });
              }
              break;
            }
            // PDFCraft comment parity cases in the flattened output
            case 'underline': {
              // Single line along the bottom edge of the marked rect.
              pg.drawLine({
                start: { x: clampv(m.x, 0, W), y: clampv(m.y, 0, H) },
                end: { x: clampv(m.x + Math.max(1, m.w), 0, W), y: clampv(m.y, 0, H) },
                thickness: Math.max(0.5, m.width),
                color: rgb(col.r, col.g, col.b),
                opacity: m.opacity,
                lineCap: LineCapStyle.Round,
              });
              break;
            }
            case 'textbox': {
              const clean = sanitizeWinAnsi(m.text).trim();
              const fillCol = m.fill ? hexToRgb(m.fill) : null;
              const bx = clampv(m.x, 0, Math.max(0, W - 12));
              const by = clampv(m.y, 0, Math.max(0, H - 12));
              const bw = Math.min(Math.max(20, m.w), W - bx);
              const bh = Math.min(Math.max(14, m.h), H - by);
              pg.drawRectangle({
                x: bx,
                y: by,
                width: bw,
                height: bh,
                borderColor: rgb(col.r, col.g, col.b),
                borderWidth: Math.max(0.5, m.width),
                borderOpacity: m.opacity,
                ...(fillCol ? { color: rgb(fillCol.r, fillCol.g, fillCol.b), opacity: m.opacity } : {}),
              });
              if (clean) {
                const lines = wrapPdfText(clean, (t) => font.widthOfTextAtSize(t, m.fontSize), Math.max(20, bw - 8));
                lines.forEach((line, i) => {
                  if (!line) return;
                  const baseline = clampv(by + bh - m.fontSize * 0.9 - i * m.fontSize * 1.25, m.fontSize * 0.6, by + bh - 2);
                  pg.drawText(line, { x: bx + 4, y: baseline, size: m.fontSize, font, color: rgb(col.r, col.g, col.b), opacity: m.opacity });
                });
              }
              break;
            }
            case 'polygon': {
              const fillCol = m.fill ? hexToRgb(m.fill) : null;
              if (m.points.length >= 2) {
                // One SVG path fills and strokes the closed polygon in PDF space
                // (drawSvgPath runs y down from the anchor at (0, H)).
                const path =
                  m.points
                    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${clampv(p.x, 0, W).toFixed(2)} ${(H - clampv(p.y, 0, H)).toFixed(2)}`)
                    .join(' ') + ' Z';
                pg.drawSvgPath(path, {
                  x: 0,
                  y: H,
                  ...(fillCol ? { color: rgb(fillCol.r, fillCol.g, fillCol.b), opacity: m.opacity } : {}),
                  borderColor: rgb(col.r, col.g, col.b),
                  borderWidth: Math.max(0.5, m.width),
                  borderOpacity: m.opacity,
                });
              }
              break;
            }
            case 'polyline': {
              for (const seg of penSegments(m.points)) {
                pg.drawLine({
                  start: { x: seg.a.x, y: seg.a.y },
                  end: { x: seg.b.x, y: seg.b.y },
                  thickness: Math.max(0.5, m.width),
                  color: rgb(col.r, col.g, col.b),
                  opacity: m.opacity,
                  lineCap: LineCapStyle.Round,
                });
              }
              if (m.points.length >= 2) {
                applyEnding(pg, m.endStart ?? 'none', m.points[1] ?? m.points[0], m.points[0], m.width, m.opacity, col, rgb, H);
                applyEnding(pg, m.endEnd ?? 'none', m.points[m.points.length - 2] ?? m.points[0], m.points[m.points.length - 1], m.width, m.opacity, col, rgb, H);
              }
              break;
            }
            case 'stamp': {
              // PDFCraft Stamp parity: a bordered box with the stamp's wording,
              // sized like StampKind::size() (label at 16 pt bold).
              const label = sanitizeWinAnsi(m.text).toUpperCase() || 'APPROVED';
              const box = stampBox(label, clampv(m.x, 0, W), clampv(m.y, 0, H), (t) => fontBold.widthOfTextAtSize(t, 16), W, H);
              const fillCol = m.fill ? hexToRgb(m.fill) : null;
              pg.drawRectangle({
                x: box.x,
                y: box.y,
                width: box.w,
                height: box.h,
                borderColor: rgb(col.r, col.g, col.b),
                borderWidth: 1.5,
                borderOpacity: m.opacity,
                ...(fillCol ? { color: rgb(fillCol.r, fillCol.g, fillCol.b), opacity: m.opacity } : {}),
              });
              const tw = fontBold.widthOfTextAtSize(label, 16);
              pg.drawText(label, {
                x: box.x + Math.max(0, (box.w - tw) / 2),
                y: box.y + box.h / 2 - 6,
                size: 16,
                font: fontBold,
                color: rgb(col.r, col.g, col.b),
                opacity: m.opacity,
              });
              break;
            }
          }
        }
        setProgress(10 + Math.round(((idx + 1) / Math.max(1, pageNos.length)) * 85));
      }

      const outBytes = await doc.save({ useObjectStreams: true });
      setProgress(98);
      setResultBytes(new Uint8Array(outBytes));
      setResultName(originalFile.name.replace(/\.pdf$/i, '') + '-annotated.pdf');
      setResultSize(outBytes.length);
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not apply marks — try a different PDF.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [marks, numPages, originalFile]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (!resultBytes) return;
    const blob = new Blob([resultBytes as unknown as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = resultName || 'annotated.pdf';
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
    setZoom(1);
    setMarks([]);
    undoStackRef.current = [];
    redoStackRef.current = [];
    setHistTick((t) => t + 1);
    setNoteDraft(null);
    draftRef.current = null;
    setCanvasError(null);
    setError(null);
    setIsProcessing(false);
  }, [resetResult]);

  // ─── Desktop shortcuts (additive, shared engine) ────────────────────────────
  // Registers ONLY what this tool genuinely supports. Ctrl+Z / Ctrl+Y /
  // Ctrl+Shift+Z (undo/redo) are already handled by the tool's own guarded
  // keydown listener, and Escape closes the sticky-note draft — those are
  // documented in extraShortcuts instead of being re-registered here.
  const shortcuts = usePdfDesktopShortcuts({
    toolName: 'PDF Annotate',
    disabled: !originalFile,
    handlers: {
      onSave: handleApply,
      onZoomIn: () => setZoom((z) => Math.min(4, +(z + 0.25).toFixed(2))),
      onZoomOut: () => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2))),
      onZoomReset: () => setZoom(1),
      onWheelZoom: (deltaY: number) => {
        // Smooth exponential zoom (deltaY > 0 = out), clamped to the tool's 0.5x–4x range.
        setZoom((z) => Math.min(4, Math.max(0.5, +(z * Math.exp(-deltaY * 0.0012)).toFixed(2))));
      },
      onNextPage: () => goToPage(pageNum + 1),
      onPrevPage: () => goToPage(pageNum - 1),
      onFirstPage: () => goToPage(1),
      onLastPage: () => goToPage(numPages),
    },
    extraShortcuts: [
      { keys: 'Ctrl+Z', label: 'Undo last change', group: 'History' },
      { keys: 'Ctrl+Y / Ctrl+Shift+Z', label: 'Redo', group: 'History' },
      { keys: 'Esc', label: 'Close sticky-note draft', group: 'Edit' },
    ],
  });

  const actionDisabled = isProcessing || !originalFile || numPages <= 0 || marks.length === 0;
  const noteDialogPos = useMemo(() => {
    const vp = pageVpRef.current;
    if (!noteDraft || vp.width <= 0 || vp.height <= 0) return { left: '10%', top: '10%' };
    const left = clampv((noteDraft.x / vp.width) * 100, 0, 58);
    const top = clampv(((vp.height - noteDraft.y) / vp.height) * 100, 0, 62);
    return { left: `${left}%`, top: `${top}%` };
  }, [noteDraft]);

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!originalFile && (
          <PdfToolHero
            icon={<PenTool className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Annotate"
            tagline="Highlight areas, draw shapes and ink, and drop sticky notes on any PDF — flattened into the pages so every reader shows your marks. 100% browser-based; nothing is uploaded."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
            {!originalFile ? (
              <div className="w-full">
                <PdfUploadDropzone
                  fileInputRef={fileInputRef}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onFileInput={handleFileInput}
                  dragOver={dragOver}
                  isProcessing={isProcessing}
                  error={error}
                  ariaLabel="Upload a PDF to annotate: click, drag and drop, or paste from clipboard"
                  accept="application/pdf,.pdf"
                  multiple={false}
                  buttonLabel="Select PDF"
                  subtitle="Your PDF never leaves your device. Highlights, drawings, and notes are added in your browser."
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
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your annotated PDF is ready!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                          {marks.length} mark{marks.length === 1 ? '' : 's'} flattened · {formatBytes(originalFile?.size ?? 0)} → {formatBytes(resultSize)}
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
                        <div className="text-[10px] text-muted-foreground mb-0.5">Annotated</div>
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
                <PdfToolNavRail activeHref="/pdf-annotate/" />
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
                    title="Annotate PDF"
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
                    actionLabel="Apply Marks & Download"
                    onAction={handleApply}
                    isProcessing={isProcessing}
                    actionDisabled={actionDisabled}
                    actionHint={
                      marks.length > 0
                        ? `${marks.length} mark${marks.length === 1 ? '' : 's'} on ${pagesWithMarks} page${pagesWithMarks === 1 ? '' : 's'}`
                        : 'No marks yet.'
                    }
                    infoText="Marks are drawn into the PDF — nothing is uploaded."
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0">
                        {/* CLEAN stage — page canvas + markup overlay + thumbnail
                            rail only. Undo / Redo / Clear live in the settings
                            sidebar; a floating pill appears only when contextually
                            needed (poly draft, render state, inline errors). */}
                        {/* Page canvas + markup overlay + page-thumbnail rail */}
                        <div className="flex-1 min-h-0 overflow-hidden flex relative">
                          {/* Contextual floating pill — never a permanent bar */}
                          {(polyDraft && polyDraft.length > 0) || isRendering || canvasError ? (
                            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 rounded-full bg-black/70 px-3 py-1.5 shadow-lg backdrop-blur-sm">
                              {canvasError ? (
                                <span className="inline-flex items-center gap-1 rounded bg-red-500/90 px-2 py-0.5 text-[11px] font-semibold text-white">
                                  {canvasError}
                                </span>
                              ) : null}
                              {polyDraft && polyDraft.length > 0 && (
                                <>
                                  <button
                                    type="button"
                                    onClick={finishPoly}
                                    className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 transition-colors"
                                    aria-label="Finish the shape you are drawing"
                                  >
                                    <Check className="h-3 w-3" /> Finish shape
                                  </button>
                                  <button
                                    type="button"
                                    onClick={cancelPoly}
                                    className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/25 transition-colors"
                                    aria-label="Cancel the shape you are drawing"
                                  >
                                    <X className="h-3 w-3" /> Cancel
                                  </button>
                                </>
                              )}
                              {isRendering && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-white/80">
                                  <Loader2 className="h-3 w-3 animate-spin" /> Rendering…
                                </span>
                              )}
                            </div>
                          ) : null}
                          <div ref={pageBoxRef} className="flex-1 min-h-0 overflow-auto p-3 sm:p-4 flex items-start justify-center">
                          <div className="relative shrink-0 shadow-[0_10px_40px_rgba(0,0,0,0.25)] bg-white">
                            <canvas ref={canvasRef} className="block bg-white" aria-label={`Page ${pageNum} of the PDF`} />
                            <canvas
                              ref={overlayRef}
                              className="absolute inset-0 cursor-crosshair touch-none"
                              style={{ touchAction: 'none' }}
                              onPointerDown={handleOverlayPointerDown}
                              onPointerMove={handleOverlayPointerMove}
                              onPointerUp={handleOverlayPointerUp}
                              onPointerCancel={handleOverlayPointerUp}
                              aria-label={`Markup layer for page ${pageNum}. Drag to draw the selected shape on the page.`}
                            />
                            {noteDraft && (
                              <div
                                className="absolute z-30 w-52 sm:w-60 rounded-lg border border-border bg-background shadow-xl p-2.5 space-y-2"
                                style={{ left: noteDialogPos.left, top: noteDialogPos.top }}
                                role="dialog"
                                aria-label="New sticky note"
                              >
                                <Textarea
                                  autoFocus
                                  value={noteDraft.text}
                                  onChange={(e) => setNoteDraft({ ...noteDraft, text: e.target.value })}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Escape') setNoteDraft(null);
                                  }}
                                  rows={2}
                                  placeholder="Type the note text…"
                                  className="min-h-[56px] text-xs"
                                  aria-label="Sticky note text"
                                />
                                <div className="flex gap-2">
                                  <Button type="button" onClick={commitNote} className="h-10 flex-1 rounded-md text-xs font-bold">
                                    <Check className="h-3.5 w-3.5" /> Add note
                                  </Button>
                                  <Button type="button" variant="outline" onClick={() => setNoteDraft(null)} className="h-10 rounded-md text-xs">
                                    <X className="h-3.5 w-3.5" /> Cancel
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                          </div>
                          {/* Scrollable page-thumbnail rail — multi-page docs only (ADD-ONLY). */}
                          {originalFile && numPages > 1 ? (
                            <PdfPageThumbRail
                              file={originalFile}
                              numPages={numPages}
                              pageNum={pageNum}
                              onSelect={goToPage}
                            />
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

                        {/* Markup tool */}
                        <div className="py-4 border-b border-border/70">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Markup tool</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">Pick a tool, then drag on the page.</p>
                          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Markup tool">
                            {TOOL_META.map((t) => (
                              <button
                                key={t.value}
                                type="button"
                                role="radio"
                                aria-checked={tool === t.value}
                                onClick={() => {
                                  setTool(t.value);
                                  setNoteDraft(null);
                                }}
                                className={
                                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ' +
                                  (tool === t.value
                                    ? 'border-primary bg-primary/5 text-primary shadow-sm'
                                    : 'border-border bg-background text-muted-foreground hover:bg-muted/50')
                                }
                              >
                                <t.icon className="h-3.5 w-3.5" /> {t.label}
                              </button>
                            ))}
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-1.5">{activeToolMeta.hint}</p>
                        </div>

                        {/* Color */}
                        <div className="py-4 border-b border-border/70">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Color</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">Used by shapes, lines, ink, and notes.</p>
                          <div className="flex items-center gap-2" role="radiogroup" aria-label="Mark color">
                            {COLORS.map((c) => (
                              <button
                                key={c.hex}
                                type="button"
                                role="radio"
                                aria-checked={color === c.hex}
                                aria-label={`${c.name} color`}
                                onClick={() => setColor(c.hex)}
                                className={
                                  'inline-flex h-11 w-11 items-center justify-center rounded-full border-2 transition-transform ' +
                                  (color === c.hex ? 'border-primary scale-110 shadow-sm' : 'border-border/60 hover:scale-105')
                                }
                                style={{ backgroundColor: c.hex }}
                              >
                                {color === c.hex && <Check className="h-4 w-4" style={{ color: c.check }} />}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Shape fill — PDFCraft Style::fill parity */}
                        <div className="py-4 border-b border-border/70">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Shape fill</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">Fill color for shapes — None keeps them see-through.</p>
                          <div className="flex items-center gap-2" role="radiogroup" aria-label="Shape fill color">
                            <button
                              type="button"
                              role="radio"
                              aria-checked={fillColor === 'none'}
                              onClick={() => setFillColor('none')}
                              className={
                                'inline-flex h-11 w-11 items-center justify-center rounded-full border-2 bg-background text-[9px] font-bold text-muted-foreground transition-transform ' +
                                (fillColor === 'none' ? 'border-primary scale-110 shadow-sm' : 'border-border/60 hover:scale-105')
                              }
                              aria-label="No fill"
                            >
                              None
                            </button>
                            {COLORS.map((c) => (
                              <button
                                key={`fill-${c.hex}`}
                                type="button"
                                role="radio"
                                aria-checked={fillColor === c.hex}
                                aria-label={`${c.name} fill`}
                                onClick={() => setFillColor(c.hex)}
                                className={
                                  'inline-flex h-11 w-11 items-center justify-center rounded-full border-2 transition-transform ' +
                                  (fillColor === c.hex ? 'border-primary scale-110 shadow-sm' : 'border-border/60 hover:scale-105')
                                }
                                style={{ backgroundColor: c.hex }}
                              >
                                {fillColor === c.hex && <Check className="h-4 w-4" style={{ color: c.check }} />}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Stroke width */}
                        <div className="py-4 border-b border-border/70">
                          <div className="flex items-center justify-between">
                            <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Stroke width</div>
                            <span className="text-[11px] font-bold text-primary tabular-nums">{strokeW} pt</span>
                          </div>
                          <Slider
                            value={[strokeW]}
                            min={1}
                            max={8}
                            step={1}
                            onValueChange={(v) => setStrokeW(v[0] ?? 2)}
                            className="mt-2.5"
                            aria-label="Stroke width in points"
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">Used by outlines, lines, arrows, and ink.</p>
                        </div>

                        {/* Line endings — PDFCraft /LE parity */}
                        {(tool === 'line' || tool === 'arrow' || tool === 'polyline') && (
                          <div className="py-4 border-b border-border/70">
                            <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Line endings</div>
                            <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">Style at each end of the line.</p>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label htmlFor="end-start" className="text-[10px] font-bold text-muted-foreground block mb-1">Start end</label>
                                <select
                                  id="end-start"
                                  value={endStart}
                                  onChange={(e) => setEndStart(e.target.value as LineEndingKind)}
                                  className="h-9 w-full rounded border border-border bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                                  aria-label="Line ending at the start"
                                >
                                  {LINE_ENDINGS.map((k) => (
                                    <option key={k} value={k}>{ENDING_LABELS[k]}</option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label htmlFor="end-end" className="text-[10px] font-bold text-muted-foreground block mb-1">End end</label>
                                <select
                                  id="end-end"
                                  value={endEnd}
                                  onChange={(e) => setEndEnd(e.target.value as LineEndingKind)}
                                  className="h-9 w-full rounded border border-border bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                                  aria-label="Line ending at the end"
                                >
                                  {LINE_ENDINGS.map((k) => (
                                    <option key={k} value={k}>{ENDING_LABELS[k]}</option>
                                  ))}
                                </select>
                              </div>
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-1">Hold Shift to keep the line level.</p>
                          </div>
                        )}

                        {/* Stamp wording — PDFCraft stamp palette parity */}
                        {tool === 'stamp' && (
                          <div className="py-4 border-b border-border/70">
                            <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Stamp wording</div>
                            <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">Business stamps, color-coded by meaning.</p>
                            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Stamp wording">
                              {STAMPS.map((s, i) => (
                                <button
                                  key={s.label}
                                  type="button"
                                  role="radio"
                                  aria-checked={stampIdx === i}
                                  onClick={() => setStampIdx(i)}
                                  className={
                                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] font-bold transition-colors ' +
                                    (stampIdx === i ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-background text-muted-foreground hover:bg-muted/50')
                                  }
                                  style={stampIdx === i ? { borderColor: s.color, color: s.color } : undefined}
                                >
                                  {s.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Line opacity — PDFCraft Style::opacity parity */}
                        <div className="py-4 border-b border-border/70">
                          <div className="flex items-center justify-between">
                            <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Line opacity</div>
                            <span className="text-[11px] font-bold text-primary tabular-nums">{lineOpacity}%</span>
                          </div>
                          <Slider
                            value={[lineOpacity]}
                            min={10}
                            max={100}
                            step={5}
                            onValueChange={(v) => setLineOpacity(v[0] ?? 100)}
                            className="mt-2.5"
                            aria-label="Line opacity in percent"
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">Opacity of strokes and fills — 100% is solid.</p>
                        </div>

                        {/* Highlight opacity */}
                        <div className="py-4 border-b border-border/70">
                          <div className="flex items-center justify-between">
                            <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Highlight opacity</div>
                            <span className="text-[11px] font-bold text-primary tabular-nums">{highlightOpacity}%</span>
                          </div>
                          <Slider
                            value={[highlightOpacity]}
                            min={10}
                            max={60}
                            step={1}
                            onValueChange={(v) => setHighlightOpacity(v[0] ?? 35)}
                            className="mt-2.5"
                            aria-label="Highlight opacity in percent"
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">Highlight fill opacity — around 35% keeps text readable.</p>
                        </div>

                        {/* Note font size */}
                        <div className="py-4 border-b border-border/70">
                          <div className="flex items-center justify-between">
                            <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Note font size</div>
                            <span className="text-[11px] font-bold text-primary tabular-nums">{noteFontSize} pt</span>
                          </div>
                          <Slider
                            value={[noteFontSize]}
                            min={8}
                            max={24}
                            step={1}
                            onValueChange={(v) => setNoteFontSize(v[0] ?? 12)}
                            className="mt-2.5"
                            aria-label="Sticky note font size in points"
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">Text size drawn beside the note chip.</p>
                        </div>

                        {/* UNDO / REDO / CLEAR — document-level history, disabled
                            automatically when the matching stack is empty. Sits
                            directly above Apply Marks & Download. */}
                        <div className="py-4">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Actions</div>
                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              type="button"
                              onClick={undoMarkChange}
                              disabled={undoStackRef.current.length === 0}
                              className="inline-flex h-10 items-center justify-center gap-1 rounded-md border border-border bg-background text-xs font-semibold text-foreground hover:bg-muted/50 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                              aria-label="Undo the last annotation change (Ctrl+Z)"
                              title="Undo (Ctrl+Z)"
                            >
                              <Undo2 className="h-3.5 w-3.5" /> Undo
                            </button>
                            <button
                              type="button"
                              onClick={redoMarkChange}
                              disabled={redoStackRef.current.length === 0}
                              className="inline-flex h-10 items-center justify-center gap-1 rounded-md border border-border bg-background text-xs font-semibold text-foreground hover:bg-muted/50 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                              aria-label="Redo the last undone annotation change (Ctrl+Y)"
                              title="Redo (Ctrl+Y)"
                            >
                              <Redo2 className="h-3.5 w-3.5" /> Redo
                            </button>
                            <button
                              type="button"
                              onClick={clearPage}
                              disabled={pageMarks.length === 0}
                              className="inline-flex h-10 items-center justify-center gap-1 rounded-md border border-red-500/40 bg-background text-xs font-semibold text-red-600 hover:bg-red-500/10 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                              aria-label="Clear all marks on this page"
                              title="Clear all marks on this page"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Clear
                            </button>
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-1.5">
                            Undo/Redo step through the whole document history · Ctrl+Z / Ctrl+Y work too.
                          </p>
                        </div>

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
            <FeatureList title="The Best Free PDF Annotator" features={FEATURE_CARDS} band="light" />

            <HowItWorksSteps title="Three Steps to a Marked-Up PDF" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

            <UseCaseList title="Who Marks Up PDFs?" useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
          </>
        )}

        {/* SECTION: DEEP GUIDE — six-part capability block, sits ABOVE the FAQ (guide/FAQ/More-Tools untouched) */}
        <ToolDeepGuide content={PDF_DEEP_GUIDE['/pdf-annotate/']} />

        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Mark Up Your PDF?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Highlights, shapes, ink, and notes — flattened so they show everywhere.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <PenTool className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-sign/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Sign</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-image-extract/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Image Extract</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>
            </div>
          </div>
        </section>

        {!originalFile && <RelatedPdfTools currentHref="/pdf-annotate/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
