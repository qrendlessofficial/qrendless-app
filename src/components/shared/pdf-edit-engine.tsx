'use client';

/**
 * PdfEditEngine — shared interactive PDF editing engine.
 * ─────────────────────────────────────────────────────────────────────────────
 * The "same to same" editing experience behind Edit PDF (/pdf-edit),
 * Add Image to PDF (/pdf-add-image) and Add Text to PDF (/pdf-add-text).
 * Extracted from the original Edit PDF client: one component owns the ribbon
 * toolbar, canvas stage, notepad text blocks, image placement, undo history,
 * thumbnail rail, settings sidebar and the pdf-lib save pipeline. Each tool
 * keeps its own branding, landing page and route via props.
 */

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect, useMemo, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import PdfPageThumbRail from '@/components/shared/PdfPageThumbRail';
import { usePdfDesktopShortcuts } from '@/hooks/use-pdf-desktop-shortcuts';
import {
  Download, Loader2, MousePointerClick,
  CheckCircle2, ArrowLeft, Eraser, PenTool,
  Type as TypeIcon, Image as ImageIcon, Pencil,
  Undo2, Redo2, Trash2, Minus, Plus, Copy,
  Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, AlignJustify,
  Combine, Layers, Link as LinkIcon, List as ListIcon,
  ChevronDown, CalendarDays, Sigma, SplitSquareHorizontal, StickyNote, Table2, X,
} from '@/components/shared/sprite-icons';
import {
  PdfSettingsPageNav,
  PdfSettingsZoom,
} from '@/components/shared/pdf-settings-controls';
import {
  PDF_FONTS, getFontById, getStandardFontEnum, getPreviewFontCss, FONT_FACE_CSS,
} from '@/lib/pdf-fonts';
import { extractPdfTextItems, groupItemsIntoLines } from '@/lib/pdf-text-items';
import { loadPdfjs } from '@/lib/pdfjs';
import {
  collectBlockSegments, segmentsToPlainText, plainTextToHtml,
  mergeLinesIntoParagraphs, wrapSegmentsToVisualLines,
  sanitizeWinAnsi, cssColorToHex, hexToRgb,
  toggleBulletListLines, LIST_MARKER_RE, BULLET_STYLES,
  looksLikeUrl, normalizeUrl,
  type NotepadBlock, type BlockSeg, type BulletStyleId, type SegStyleKey,
} from '@/lib/notepad-blocks';
import {
  defaultImageRect, readJpegExifOrientation, solveDerivedLayout,
  shiftPageRecords, shiftPageSet, shiftPageStringRecord,
  type SolverBlock, type SolverObstacle, type SolverOffset,
  type StageImageObj, type BlockGeom,
} from '@/lib/doc-stage';
import { splitBlockSegmentsAtLines } from '@/lib/notepad-split';
import { drawStageImageOnPage, type EmbedCacheEntry } from '@/lib/stage-image-export';
import StageImageLayer from '@/components/shared/StageImageLayer';
import TableNoteLayer from '@/components/shared/TableNoteLayer';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// Kill switch (verified bug 9) — highlights/whiteouts anchored to the text
// block they cover follow that block's reflow offsets. FALSE restores the
// exact old behavior (objects never carry an anchor, displayDy stays unset).
const ENABLE_TEXT_ANCHORING = true;

// Kill switch (verified bugs 6 + 10) — the edit-time overflow banner and the
// "Reflow automatically" splitter. FALSE restores the exact old behavior:
// no banner, no edit-time overflow tracking (the export-time warning stays).
const ENABLE_OVERFLOW_REFLOW = true;

// (Tool-specific marketing data lives in each tool client — pdf-edit-engine
//  renders only the interactive editing experience plus the `belowContent` slot.)
// ─── Editor types ────────────────────────────────────────────────────────────
type EditTool = 'select' | 'text' | 'ink' | 'highlight' | 'whiteout';

// Object types placed on the page. 'line' is kept for the Horizontal Rule
// (Insert + menu) — the standalone Line/Rect/Ellipse drawing tools were
// removed to declutter the toolbar (Fix 4).
type EditObjType = 'image' | 'line' | 'ink' | 'highlight' | 'whiteout' | 'table' | 'note';

interface EditObj {
  id: string;
  type: EditObjType;
  page: number;
  // all geometry stored as fractions of page width/height (top-left origin)
  x: number;
  y: number;
  w?: number;
  h?: number;
  x2?: number;
  y2?: number;
  points?: { x: number; y: number }[];
  color: string;
  strokeW?: number; // PDF points
  size?: number;    // font size in PDF points (legacy field, kept for objects)
  text?: string;
  opacity?: number; // highlight 0..1
  imageSrc?: string; // data URL (png or jpeg only)
  // Word-style text properties (unused for objects; kept out of new code paths)
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: 'left' | 'center' | 'right';
  // PowerPoint-style group: objects sharing a groupId select/move/delete together
  groupId?: string;
  // Stage-image fields (images only) — PowerPoint placement / reflow modes
  rotation?: number; // degrees clockwise about the box center
  layout?: 'smart' | 'push' | 'float'; // text reflow mode for images
  // Table fields (type 'table' — Insert + menu): uniform grid of editable cells
  rows?: number;
  cols?: number;
  cells?: string[]; // row-major plain text
  cellFontSize?: number;
  // Sticky-note fields (type 'note' — Insert + menu)
  collapsed?: boolean;
  // Text anchor (verified bug 9, highlights/whiteouts only): when the box
  // was drawn over a text block, it follows that block's reflow offsets.
  // displayDy is DERIVED state (recomputed by resolveNow, pt units).
  anchorBlockId?: string;
  displayDy?: number;
}

interface TextStyleState {
  fontId: string;
  size: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  color: string;
  align: 'left' | 'center' | 'right' | 'justify';
}

const TOOL_META: { id: EditTool; label: string; icon: React.ComponentType<{ className?: string }>; hint: string }[] = [
  { id: 'select', label: 'Select', icon: MousePointerClick, hint: 'Click a paragraph to place the cursor · click an object to move it · drag empty space to multi-select' },
  { id: 'text', label: 'Text', icon: TypeIcon, hint: 'Click the page to start typing new text' },
  { id: 'highlight', label: 'Highlight', icon: PenTool, hint: 'Drag a box to highlight graphics — for text, select words and tap a marker color' },
  { id: 'whiteout', label: 'Remove', icon: Eraser, hint: 'Drag a box to cover images or graphics' },
  { id: 'ink', label: 'Pen', icon: Pencil, hint: 'Draw freehand with the mouse or finger' },
];

const HIGHLIGHT_PRESETS = ['#fde047', '#facc15', '#86efac', '#7dd3fc', '#fda4af', '#d8b4fe', '#fdba74', '#e9d5ff'];

// ─── Google-Docs-style paragraph presets — one tap sets size + weight ──────
const TEXT_STYLE_PRESETS = [
  { id: 'title', label: 'Title', size: 28, bold: true },
  { id: 'subtitle', label: 'Subtitle', size: 20, bold: false },
  { id: 'heading', label: 'Heading', size: 18, bold: true },
  { id: 'subheading', label: 'Subheading', size: 15, bold: true },
  { id: 'body', label: 'Body', size: 14, bold: false },
  { id: 'small', label: 'Small', size: 11, bold: false },
] as const;

function matchStylePreset(size?: number, bold?: boolean): string {
  const s = Math.round(size ?? 14);
  const hit = TEXT_STYLE_PRESETS.find((p) => p.size === s && p.bold === !!bold);
  return hit ? hit.id : 'custom';
}

// Fix 7 — crisp indentation icons (Lucide path data, rendered inline so the
// sprite sheet does not need regeneration).
const OutdentIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m9 8-4 4 4 4" />
    <path d="M15 4h6M15 9h6M9 14h12M9 19h12" />
  </svg>
);
const IndentIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m15 8 4 4-4 4" />
    <path d="M3 4h6M3 9h6M3 14h12M3 19h12" />
  </svg>
);

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

let objSeq = 0;
function makeObjId(): string {
  objSeq += 1;
  return `o${Date.now().toString(36)}${objSeq}`;
}

// ─── More-Text menu helpers (module level — pure DOM, caret-safe) ─────────

/** Map every text node that intersects `range` through `fn` (per node).
 *  Unlike execCommand, this PRESERVES inline styling (bold/mark/del/sub). */
function mapRangeTextNodes(range: Range, fn: (s: string) => string): number {
  const startN = range.startContainer;
  const endN = range.endContainer;
  const root = range.commonAncestorContainer;
  let touched = 0;
  const apply = (tn: Text, s: number, e: number) => {
    if (e <= s) return;
    const original = tn.data.slice(s, e);
    const out = fn(original);
    if (out !== original) {
      tn.replaceData(s, e - s, out);
      touched += 1;
    }
  };
  if (root.nodeType === Node.TEXT_NODE) {
    apply(root as Text, range.startOffset, range.endOffset);
    return touched;
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const tn = node as Text;
    const s = tn === startN ? range.startOffset : 0;
    const e = tn === endN ? Math.min(range.endOffset, tn.data.length) : tn.data.length;
    apply(tn, s, e);
    if (tn === endN) break;
    node = walker.nextNode();
  }
  return touched;
}

/** Lowercase / Uppercase / Capitalize over the selection (or the word under
 *  the caret when the selection is collapsed — Word behavior). */
function transformSelectionCase(mode: 'lower' | 'upper' | 'cap'): boolean {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return false;
  const r0 = sel.getRangeAt(0);
  let range = r0;
  if (r0.collapsed) {
    const node = r0.startContainer;
    if (node.nodeType !== Node.TEXT_NODE) return false;
    const text = node.textContent ?? '';
    const off = r0.startOffset;
    const isW = (c: string) => /[\w'\u2019-]/.test(c);
    let s = off;
    let e = off;
    while (s > 0 && isW(text[s - 1])) s -= 1;
    while (e < text.length && isW(text[e])) e += 1;
    if (s === e) return false;
    range = document.createRange();
    range.setStart(node, s);
    range.setEnd(node, e);
    sel.removeAllRanges();
    sel.addRange(range);
  }
  const text = range.toString();
  if (!text.trim()) return false;
  const out = mode === 'lower'
    ? text.toLowerCase()
    : mode === 'upper'
      ? text.toUpperCase()
      : text.replace(/\b\w/g, (m) => m.toUpperCase());
  // Single text node → keep the caret right after the transformed word.
  if (range.startContainer === range.endContainer && range.startContainer.nodeType === Node.TEXT_NODE) {
    mapRangeTextNodes(range, () => out);
    try {
      const after = document.createRange();
      after.setStart(range.startContainer, range.startOffset + out.length);
      after.collapse(true);
      sel.removeAllRanges();
      sel.addRange(after);
    } catch { /* ignore */ }
    return true;
  }
  let lastNode: Text | null = null;
  let lastEnd = 0;
  const walkerCapture = (s: string) => {
    lastEnd = s.length; // per-node end offset after transform
    return s;
  };
  // Transform node-by-node so per-run styling survives.
  const startN = range.startContainer;
  const endN = range.endContainer;
  const root = range.commonAncestorContainer;
  const conv = (s: string) => (mode === 'lower' ? s.toLowerCase() : mode === 'upper' ? s.toUpperCase() : s.replace(/\b\w/g, (m) => m.toUpperCase()));
  if (root.nodeType === Node.TEXT_NODE) {
    const tn = root as Text;
    const s = range.startOffset;
    const e = range.endOffset;
    const out2 = conv(tn.data.slice(s, e));
    tn.replaceData(s, e - s, out2);
    try {
      const after = document.createRange();
      after.setStart(tn, s + out2.length);
      after.collapse(true);
      sel.removeAllRanges();
      sel.addRange(after);
    } catch { /* ignore */ }
    return true;
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const tn = node as Text;
    const s = tn === startN ? range.startOffset : 0;
    const e = tn === endN ? Math.min(range.endOffset, tn.data.length) : tn.data.length;
    if (e > s) {
      const piece = tn.data.slice(s, e);
      const out2 = conv(piece);
      tn.replaceData(s, e - s, out2);
      lastNode = tn;
      lastEnd = s + out2.length;
    }
    if (tn === endN) break;
    node = walker.nextNode();
  }
  void walkerCapture;
  if (lastNode) {
    try {
      const after = document.createRange();
      after.setStart(lastNode, Math.min(lastEnd, lastNode.data.length));
      after.collapse(true);
      sel.removeAllRanges();
      sel.addRange(after);
    } catch { /* ignore */ }
  }
  return true;
}

/** Toggle an inline wrapper tag (<del>/<sub>/<sup>) around the selection. */
function toggleInlineWrap(tag: 'del' | 'sub' | 'sup'): boolean {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return false;
  const range = sel.getRangeAt(0);
  const elOf = (n: Node): HTMLElement | null => {
    const base = n.nodeType === Node.TEXT_NODE ? n.parentElement : (n as HTMLElement);
    return base ?? null;
  };
  const wStart = elOf(range.startContainer)?.closest(tag) ?? null;
  const wEnd = elOf(range.endContainer)?.closest(tag) ?? null;
  if (wStart && wStart === wEnd) {
    const parent = wStart.parentNode;
    if (parent) {
      while (wStart.firstChild) parent.insertBefore(wStart.firstChild, wStart);
      parent.removeChild(wStart);
    }
    return true;
  }
  const frag = range.extractContents();
  const wrapper = document.createElement(tag);
  wrapper.appendChild(frag);
  range.insertNode(wrapper);
  try {
    const after = document.createRange();
    after.selectNodeContents(wrapper);
    sel.removeAllRanges();
    sel.addRange(after);
  } catch { /* ignore */ }
  return true;
}

// ─── Equation formatting (Insert + menu) ─────────────────────────────────────
const EQ_SUP = '\u2070\u00B9\u00B2\u00B3\u2074\u2075\u2076\u2077\u2078\u2079';
const EQ_SUB = '\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089';

/** Turn plain math notation into formatted symbols: sqrt( → √(, +/- → ±,
 *  <= ≥ ≠, ^n / _n → superscript/subscript digits. */
export function formatEquation(s: string): string {
  return s
    .replace(/sqrt\s*\(/g, '\u221A(')
    .replace(/\bsqrt\b/g, '\u221A')
    .replace(/\+\/-/g, '\u00B1')
    .replace(/<=/g, '\u2264')
    .replace(/>=/g, '\u2265')
    .replace(/!=/g, '\u2260')
    .replace(/\^([0-9])/g, (_m, d) => EQ_SUP[Number(d)])
    .replace(/_([0-9])/g, (_m, d) => EQ_SUB[Number(d)]);
}

// Read an image file into a png/jpeg data URL, downscaling huge images so a
// 20 MP photo never balloons memory or the saved file size.
async function normalizeImageFile(file: File): Promise<{ dataUrl: string; w: number; h: number } | null> {
  if (!file.type.startsWith('image/')) return null;
  const rawUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement | null>((resolve) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = rawUrl;
    });
    if (!img) return null;
    // Fix 3 (images) — detect the JPEG EXIF orientation. A phone photo with
    // a rotation flag LOOKS right on screen (the browser applies the flag)
    // but its original bytes embed rotated in the saved PDF — anything
    // EXIF-rotated must go through the canvas re-encode below.
    let exifOrientation = 0;
    try {
      const head = new Uint8Array(await file.slice(0, 256 * 1024).arrayBuffer());
      exifOrientation = readJpegExifOrientation(head);
    } catch { /* unreadable header → treat as unrotated */ }
    const MAX_EDGE = 1600;
    const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth || 800, img.naturalHeight || 600));
    const w = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || 600) * scale));
    const keepOriginal = scale === 1 && exifOrientation <= 1 && (file.type === 'image/png' || file.type === 'image/jpeg');
    if (keepOriginal) {
      const dataUrl = await new Promise<string>((resolve) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result ?? ''));
        fr.onerror = () => resolve('');
        fr.readAsDataURL(file);
      });
      // Some browsers/Android pickers mislabel the MIME type — a file can be
      // declared image/png but actually contain JPEG bytes (or vice versa).
      // pdf-lib then fails to embed and the image silently disappears from
      // the saved PDF. Sniff the real bytes: PNG starts "iVBOR", JPEG "/9j/".
      // If the sniffed format disagrees with the declared one, fall through
      // to the canvas re-encode below, which always yields a valid data URL.
      const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
      const sniffedPng = b64.startsWith('iVBOR');
      const sniffedJpg = b64.startsWith('/9j/');
      const declaredPng = file.type === 'image/png';
      if (dataUrl && ((sniffedPng && declaredPng) || (sniffedJpg && !declaredPng))) {
        return { dataUrl, w, h };
      }
    }
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);
    const mime = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
    const dataUrl = c.toDataURL(mime, 0.9);
    return dataUrl ? { dataUrl, w, h } : null;
  } finally {
    URL.revokeObjectURL(rawUrl);
  }
}

// ─── Image-reflow export helpers (image section only) ──────────────────────

// Only these URL schemes may become clickable link annotations (Fix 10):
// everything else (javascript:, data:, file:, ...) is skipped on save.
const SAFE_LINK_SCHEME_RE = /^(https?:\/\/|mailto:|tel:)/i;

/**
 * Delete the first `count` characters of text inside `root` (document
 * order). Used by the cross-paragraph delete: the selected tail's length
 * is captured BEFORE the DOM changes, then cut afterwards — a live Range
 * moves out of removed nodes, so the selected tail of the last paragraph
 * used to survive the delete (Fix 3).
 */
function removeLeadingChars(root: HTMLElement, count: number): void {
  if (count <= 0) return;
  let remaining = count;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const touched: Text[] = [];
  let node = walker.nextNode();
  while (node && remaining > 0) {
    const tn = node as Text;
    touched.push(tn);
    const len = tn.data.length;
    if (len <= remaining) { remaining -= len; tn.data = ''; }
    else { tn.deleteData(0, remaining); remaining = 0; }
    node = walker.nextNode();
  }
  for (const tn of touched) {
    if (!tn.data && tn.parentNode) tn.parentNode.removeChild(tn);
  }
  root.normalize();
}

/**
 * Apply a block's full display style to its element: natural geometry +
 * the layout solve's additive offset (dx/dy/dw) + paragraph indent. The
 * stored (natural) record is never touched — offsets COMPOSE on top.
 * Module-level: shared by the mount effect and the frame-throttled solve.
 */
function styleBlockElement(el: HTMLDivElement, b: NotepadBlock, off: SolverOffset | undefined, ppt: number): void {
  const fd = getFontById(b.fontId);
  const css = getPreviewFontCss(fd, b.bold, b.italic);
  const ox = off?.dx ?? 0;
  const oy = off?.dy ?? 0;
  const ow = off?.dw ?? 0;
  // The clean baseline geometry is always exposed on the element
  // (baseTop / baseLeft / baseWidth); layout offsets compose ON TOP of it.
  el.dataset.baseLeft = String(b.x);
  el.dataset.baseTop = String(b.y);
  el.dataset.baseWidth = String(b.width);
  const indent = b.indentPt ?? 0;
  el.style.left = `${(b.x + ox + indent) * ppt}px`;
  el.style.top = `${(b.y + oy) * ppt}px`;
  el.style.width = `${Math.max(24, b.width + ow - indent) * ppt}px`;
  el.style.fontSize = `${b.fontSize * ppt}px`;
  el.style.lineHeight = String(b.lineFactor);
  el.style.fontFamily = css.fontFamily;
  el.style.fontWeight = String(css.fontWeight);
  el.style.fontStyle = css.fontStyle;
  el.style.textAlign = b.align;
  el.style.color = b.color;
  el.style.textDecoration = (b.underline || b.link) ? 'underline' : 'none';
}

// ─── Notepad caret helpers (module level — pure DOM) ─────────────────────────

/** Place the caret at the end of a contenteditable element. */
function placeCaretEnd(el: HTMLElement): void {
  try {
    const sel = window.getSelection();
    const r = document.createRange();
    r.selectNodeContents(el);
    r.collapse(false);
    sel?.removeAllRanges();
    sel?.addRange(r);
  } catch { /* ignore */ }
}

// Fix 3 (architecture) — single editing host helpers.
function blockElOf(node: Node | null | undefined): HTMLElement | null {
  if (!node) return null;
  const base = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
  return base ? (base.closest('[data-notepad-block]') as HTMLElement | null) : null;
}

/** Ids of the notepad blocks a live selection touches (start → end inclusive). */
function selectionBlockIds(sel: Selection | null, layer: HTMLElement | null): string[] {
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed || !layer) return [];
  const range = sel.getRangeAt(0);
  const s = blockElOf(range.startContainer);
  const e = blockElOf(range.endContainer);
  if (!s || !e) return [];
  const idOf = (el: HTMLElement) => el.dataset.blockId ?? '';
  if (s === e) return [idOf(s)].filter(Boolean);
  const all = Array.from(layer.querySelectorAll('[data-notepad-block]')) as HTMLElement[];
  const si = all.indexOf(s);
  const ei = all.indexOf(e);
  if (si < 0 || ei < 0) return [];
  const [lo, hi] = si < ei ? [si, ei] : [ei, si];
  return all.slice(lo, hi + 1).map(idOf).filter(Boolean);
}

/**
 * Drop text items that sit exactly on top of an earlier twin. Re-uploading a
 * file that was edited before (whiteout covers + redrawn text) yields BOTH
 * text layers at the same position; grouping them would duplicate every
 * paragraph. Items arrive in draw order, so the LATER twin (the one visible
 * on top) wins.
 *
 * Fix (verified bug 11): twins must also agree on HEIGHT — a superscript
 * sitting on the same baseline as body text, or a small-caps fragment, has
 * a very different glyph box. Without the height check those legitimately
 * stacked items were merged into one (content loss on re-upload).
 */
function dedupeOverlappingItems(items: { baselineTopF: number; leftF: number; wF: number; hF?: number }[]): typeof items {
  const kept: typeof items = [];
  for (const it of items) {
    let dupIdx = -1;
    for (let i = 0; i < kept.length; i++) {
      const k = kept[i];
      if (Math.abs(k.baselineTopF - it.baselineTopF) > 0.004) continue;
      // Heights differ by >40% → different text runs, not twins.
      if (k.hF != null && it.hF != null) {
        const maxH = Math.max(k.hF, it.hF);
        if (maxH > 0 && Math.abs(k.hF - it.hF) > 0.4 * maxH) continue;
      }
      const overlap = Math.min(k.leftF + k.wF, it.leftF + it.wF) - Math.max(k.leftF, it.leftF);
      const minW = Math.min(k.wF, it.wF);
      if (minW > 0 && overlap > 0.55 * minW) { dupIdx = i; break; }
    }
    if (dupIdx >= 0) kept[dupIdx] = it; // later = drawn on top = the visible one
    else kept.push(it);
  }
  return kept;
}

/** The block-level line element that hosts the caret, plus its text. */
function caretLineInfo(el: HTMLElement): { el: HTMLElement; text: string } | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const r = sel.getRangeAt(0);
  if (!el.contains(r.startContainer)) return null;
  let node: Node = r.startContainer;
  // Caret stored directly on the block element (end-of-block positions):
  // the current line is the last child div, not the whole block.
  if (node === el) {
    const last = el.lastElementChild;
    if (last && (last.tagName === 'DIV' || last.tagName === 'P')) {
      return { el: last, text: last.textContent ?? '' };
    }
    return { el, text: el.textContent ?? '' };
  }
  // Caret at element level inside the block: descend to the child at the offset.
  if (node.nodeType === Node.ELEMENT_NODE && node.childNodes.length > 0) {
    const target = node.childNodes[Math.min(r.startOffset, node.childNodes.length - 1)];
    if (target.nodeType === Node.TEXT_NODE) node = target;
  }
  let lineEl = node.nodeType === Node.TEXT_NODE
    ? node.parentElement
    : (node as HTMLElement);
  if (!lineEl || !el.contains(lineEl) || lineEl === el) {
    const last = el.lastElementChild;
    if (last && (last.tagName === 'DIV' || last.tagName === 'P')) {
      return { el: last, text: last.textContent ?? '' };
    }
    return { el, text: el.textContent ?? '' };
  }
  while (lineEl.parentElement && lineEl.parentElement !== el) lineEl = lineEl.parentElement;
  if (lineEl === el) return { el, text: el.textContent ?? '' };
  return { el: lineEl, text: lineEl.textContent ?? '' };
}

// ─── Component ───────────────────────────────────────────────────────────────
/** Branding + content slots each tool passes to the shared engine. */
export interface PdfEditEngineBranding {
  /** Hero H1 and workspace header title (e.g. "PDF Edit", "Add Image to PDF"). */
  toolTitle: string;
  /** Tool glyph for the hero tile and the workspace header (same node, both spots). */
  heroIcon: ReactNode;
  /** Hero tagline (accepted for call-site compatibility; hero renders title only). */
  heroTagline: string;
  dropzoneAriaLabel: string;
  dropzoneButtonLabel: string;
  /** Primary workspace action button (e.g. "Save PDF", "Add Images & Download"). */
  actionLabel: string;
  /** Highlighted entry in the PDF tool nav rail. */
  navRailHref: string;
  /** Downloaded file name suffix (e.g. "edited" → my-file-edited.pdf). */
  resultFileSuffix: string;
  /** Result card headline. */
  resultReadyTitle: string;
  /** Optional result summary override (edits count + original/result sizes). */
  resultSummary?: (s: { edits: number; originalSize: number; resultSize: number }) => string;
  /** Result card "start fresh" button label. */
  resetLabel: string;
  /** accept list for the hidden image input (per-tool image formats). */
  imageAccept: string;
}

/**
 * The ONLY allowed API addition: an optional branding option that sets the
 * default text-wrap mode for newly inserted pictures. "smart" (default)
 * wraps the text beside the picture when enough width stays free, or moves
 * it below; "push" always moves text below; "float" never moves text.
 * Stamp/signature-style tools can pass "float".
 */
export type PdfEditDefaultImageLayout = 'smart' | 'push' | 'float';

/**
 * An image handed to the engine as a STARTING PowerPoint-style object
 * (Image-to-PDF seeds each uploaded image onto its page). Geometry is
 * stored as fractions of the page width/height — the exact same unit the
 * editor uses for every placed object, so seeded images are immediately
 * selectable, draggable, resizable and rotatable like Edit PDF images.
 */
export interface PdfEditSeedImage {
  /** 1-based page number the image sits on. */
  page: number;
  /** Image data URL (png or jpeg — the same formats placeImage accepts). */
  src: string;
  /** Fraction of page width for the left edge. */
  x: number;
  /** Fraction of page height for the top edge. */
  y: number;
  /** Fraction of page width for the box width. */
  w: number;
  /** Fraction of page height for the box height. */
  h: number;
}

export interface PdfEditEngineProps {
  branding: PdfEditEngineBranding;
  /** Optional branding option: default image text-wrap mode (default "smart"). */
  defaultImageLayout?: PdfEditDefaultImageLayout;
  /**
   * Landing content rendered under the tool section. Called with `true` while
   * a PDF is loaded (tools may then return null or keep their always-on
   * sections, exactly like their previous layouts).
   */
  belowContent?: (fileLoaded: boolean) => ReactNode;
  /**
   * Optional pre-built PDF handed to the engine INSTEAD of the upload
   * dropzone (Text-to-PDF generates its document from the typed text, then
   * opens the full same-to-same editor on it). Consumed once per non-null
   * value — the file is loaded exactly like an uploaded one.
   */
  initialFile?: File | null;
  /**
   * Optional images seeded as editable PowerPoint-style objects after the
   * initial file finishes loading (Image-to-PDF: one image per page, placed
   * exactly where the tool computed it). Seeded once per unique payload —
   * after seeding they behave like every other image object in the editor.
   */
  initialImages?: PdfEditSeedImage[] | null;
  /**
   * Called when the user resets the engine (result card "start fresh") —
   * tools that handed off a pre-built file can return to their own landing
   * instead of the engine's dropzone.
   */
  onExited?: () => void;
}

/**
 * PdfEditEngine — the shared interactive PDF editing engine.
 *
 * One component owns the whole "same to same" editing experience used by
 * Edit PDF (/pdf-edit), Add Image to PDF (/pdf-add-image) and Add Text to
 * PDF (/pdf-add-text): Word-style ribbon toolbar, canvas stage with pointer
 * interactions, notepad text blocks, image placement (picker, paste,
 * drag-onto-page), PowerPoint-style move/resize/rotate, undo history,
 * page thumbnails, settings sidebar and the pdf-lib save pipeline.
 * Only branding and landing marketing differ per tool.
 */
export default function PdfEditEngine({ branding, belowContent, initialFile, initialImages, onExited, defaultImageLayout = 'smart' }: PdfEditEngineProps) {
  const {
    toolTitle,
    heroIcon,
    heroTagline,
    dropzoneAriaLabel,
    dropzoneButtonLabel,
    actionLabel,
    navRailHref,
    resultFileSuffix,
    resultReadyTitle,
    resultSummary,
    resetLabel,
    imageAccept,
  } = branding;
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [saveWarnings, setSaveWarnings] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [imageDragOver, setImageDragOver] = useState<boolean>(false);

  // Editor state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(1); // multiplier over fit scale
  const [fitScale, setFitScale] = useState<number>(1); // px per pt
  // Bumped once the pdf.js document is parsed and attached. The canvas render
  // effect depends on it — setPdfFile alone fires the effect BEFORE pdfDocRef
  // is populated (async import), which would otherwise never re-trigger.
  const [pdfReadyTick, setPdfReadyTick] = useState<number>(0);
  const [objectsByPage, setObjectsByPage] = useState<Record<number, EditObj[]>>({});
  // Fix 5 — per-page custom background color (#rrggbb; absent = original).
  // Changing it repaints the canvas immediately and exports as a full-page
  // bottom-layer rectangle, so covers/whiteouts always match (no white boxes).
  const [pageBgByPage, setPageBgByPage] = useState<Record<number, string>>({});
  const pageBgRef = useRef<Record<number, string>>({});
  // Notepad blocks (one per paragraph of original text + user-added text)
  const [blocksByPage, setBlocksByPage] = useState<Record<number, NotepadBlock[]>>({});
  // PowerPoint-style multi-selection: last id = primary (style panel target).
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeTool, setActiveTool] = useState<EditTool>('select');
  const activeToolRef = useRef<EditTool>('select');
  activeToolRef.current = activeTool;
  // Ref mirrors for listeners whose closures must not re-bind per render.
  const currentPageRef = useRef<number>(1);
  currentPageRef.current = currentPage;
  const pdfFileRef = useRef<File | null>(null);
  pdfFileRef.current = pdfFile;
  const [textStyle, setTextStyle] = useState<TextStyleState>({ fontId: 'helvetica', size: 14, bold: false, italic: false, underline: false, color: '#111111', align: 'left' });
  const [style, setStyle] = useState<{ color: string; strokeW: number; opacity: number }>({ color: '#dc2626', strokeW: 2, opacity: 0.35 });
  // Which notepad block the user last focused (ribbon formatting target).
  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);
  // draft object while dragging (preview only, not committed)
  const [draft, setDraft] = useState<EditObj | null>(null);
  const draftRef = useRef<EditObj | null>(null);
  const setDraftSynced = useCallback((d: EditObj | null) => {
    draftRef.current = d;
    setDraft(d);
  }, []);
  // marquee selection rect (pt space) while dragging on empty canvas
  const [marquee, setMarquee] = useState<null | { x: number; y: number; w: number; h: number }>(null);
  const marqueeRef = useRef<null | { x: number; y: number; w: number; h: number }>(null);
  const setMarqueeSynced = useCallback((m: null | { x: number; y: number; w: number; h: number }) => {
    marqueeRef.current = m;
    setMarquee(m);
  }, []);

  // History
  const historyRef = useRef<{ stack: string[]; index: number }>({ stack: [], index: -1 });
  const [historyMeta, setHistoryMeta] = useState<{ canUndo: boolean; canRedo: boolean }>({ canUndo: false, canRedo: false });
  // Prompt B — image pool: history snapshots reference image data URLs by a
  // pool key instead of embedding the base64 strings, so 50 undo steps on a
  // 500-page file stay lightweight (structural diffs, not cloned blobs).
  const imgPoolRef = useRef<Map<string, string>>(new Map());
  const imgPoolKeysRef = useRef<Map<string, string>>(new Map());

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  // Image-reflow offsets (image section only): blockId → additive display
  // offset computed from the image rects. Natural block positions stay
  // untouched — offsets compose at render/export time and reset to zero the
  // moment an image moves away or is deleted.
  const reflowOffsetsRef = useRef<Map<string, SolverOffset>>(new Map());
  // Edit-time overflow tracking (verified bugs 6 + 10): blocks whose pushed
  // position extends past the page bottom — the SAME rule the export uses
  // (`top + dy + h > pageH - 4`), so the banner never lies about the save.
  const overflowedRef = useRef<Set<string>>(new Set());
  const [overflowBlocks, setOverflowBlocks] = useState<Set<string>>(new Set());
  const [reflowTick, setReflowTick] = useState(0);
  const pendingImageClickRef = useRef<{ x: number; y: number } | null>(null);
  // Insert + menu state: user-inserted blank pages (Page Break), ribbon
  // dropdowns, equation bar and the sticky-note export toggle.
  const insertedPagesRef = useRef<Set<number>>(new Set());
  const [insertedPageCount, setInsertedPageCount] = useState<number>(0);
  const [openMenu, setOpenMenu] = useState<null | 'text' | 'align' | 'insert' | 'bullets'>(null);
  const [menuAnchor, setMenuAnchor] = useState<{ left: number; top: number } | null>(null);
  const menuPanelRef = useRef<HTMLDivElement | null>(null);
  const [gridHover, setGridHover] = useState<{ r: number; c: number } | null>(null);
  const [eqOpen, setEqOpen] = useState<boolean>(false);
  const [eqText, setEqText] = useState<string>('');
  const [includeNotes, setIncludeNotes] = useState<boolean>(true);
  const includeNotesRef = useRef<boolean>(true);
  useEffect(() => { includeNotesRef.current = includeNotes; }, [includeNotes]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfDocRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const loadingTaskRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderTaskRef = useRef<any>(null);
  // Load generation counter — a second PDF open while one is loading makes
  // the stale load discard itself (Fix 8: no two loads racing).
  const loadSeqRef = useRef<number>(0);
  const baseWHRef = useRef<{ w: number; h: number }>({ w: 612, h: 792 });
  const pageWHCacheRef = useRef<Map<number, { w: number; h: number }>>(new Map());
  const textItemsCacheRef = useRef<Map<number, NonNullable<Awaited<ReturnType<typeof extractPdfTextItems>>> | null>>(new Map());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const blocksLayerRef = useRef<HTMLDivElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const resultBlobUrlRef = useRef<string | null>(null);
  const dragStateRef = useRef<null | {
    kind: 'create' | 'move' | 'resize' | 'ink' | 'marquee';
    startX: number; startY: number; // pt space
    obj?: EditObj;
    orig?: EditObj;
    origAll?: EditObj[];
    moved?: boolean;
  }>(null);
  const fontBytesCacheRef = useRef<Map<string, ArrayBuffer>>(new Map());
  // Notepad block runtime (DOM is the source of truth while typing)
  const blocksRef = useRef<Record<number, NotepadBlock[]>>({});
  const blockElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const liveHtmlRef = useRef<Map<string, string>>(new Map());
  // Derived layout runtime: heights come from an OFF-SCREEN measuring
  // element with the same fonts and CSS as the real blocks, at the
  // requested width — NEVER from the live elements (their width may
  // already be changed by image wrapping, which would feed the solver back
  // into itself and drift). Results are cached; the cache is invalidated
  // when web fonts finish loading (Fix: late font metrics no longer make
  // blocks "grow" and push neighbours for no reason).
  const measureLayerRef = useRef<HTMLDivElement | null>(null);
  const measureCacheRef = useRef<Map<string, number>>(new Map());
  const pageHeightCacheRef = useRef<Map<string, number>>(new Map());
  const resolveRafRef = useRef<number | null>(null);
  const everTextRef = useRef<Set<string>>(new Set());
  const pendingFocusRef = useRef<string | null>(null);
  const pendingInsertRef = useRef<string | null>(null);
  const focusedBlockRef = useRef<string | null>(null);
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const builtPagesRef = useRef<Set<number>>(new Set());
  const pxPerPtRef = useRef<number>(1);

  // Mobile settings drawer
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

  useEffect(() => {
    if (!pdfFile || resultBlobUrl) setSettingsOpen(false);
  }, [pdfFile, resultBlobUrl]);

  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
      if (loadingTaskRef.current) { try { loadingTaskRef.current.destroy(); } catch { /* ignore */ } }
      // Derived-layout cleanup (Fix 13): release the pending re-solve frame,
      // the flush timer and the off-screen measuring element on unmount.
      if (resolveRafRef.current != null) { cancelAnimationFrame(resolveRafRef.current); resolveRafRef.current = null; }
      if (flushTimerRef.current) { clearTimeout(flushTimerRef.current); flushTimerRef.current = null; }
      measureLayerRef.current?.remove();
      measureLayerRef.current = null;
    };
  }, []);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => { pxPerPtRef.current = fitScale * zoom; }, [fitScale, zoom]);

  // ─── Notepad block runtime helpers ────────────────────────────────────────

  const findBlockById = useCallback((id: string): NotepadBlock | null => {
    for (const arr of Object.values(blocksRef.current)) {
      const b = arr.find((x) => x.id === id);
      if (b) return b;
    }
    return null;
  }, []);

  // ─── Derived layout: off-screen measurement + one pure solve ──────────────
  // Store only natural block positions (x, y, width); every on-screen offset
  // is computed by ONE pure deterministic function (solveDerivedLayout) from
  // natural geometry + measured heights + obstacle rects. Same inputs always
  // give the same outputs; nothing ever mutates a stored position.

  const ensureMeasureLayer = useCallback((): HTMLDivElement => {
    let host = measureLayerRef.current;
    if (host && host.isConnected) return host;
    host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none;z-index:-1;';
    document.body.appendChild(host);
    measureLayerRef.current = host;
    return host;
  }, []);

  const measureBlockHeightPt = useCallback((b: NotepadBlock, widthPt: number): number => {
    const ppt = pxPerPtRef.current || 1;
    const html = liveHtmlRef.current.get(b.id) ?? b.html;
    let hash = 5381;
    for (let i = 0; i < html.length; i++) hash = ((hash << 5) + hash + html.charCodeAt(i)) | 0;
    // Fix (verified bug 3) — the key must carry EVERY style input that can
    // change the measured height: align (justify may re-break runs),
    // underline (decoration can add a line box in some engines) and
    // indentPt (shrinks the effective wrap width when the caller measures
    // at the full width). Two same-looking blocks with different styles
    // used to collide on one cached height.
    const key = `${hash}|${html.length}|${Math.round(widthPt * 10)}|${b.fontId}|${b.fontSize}|${b.lineFactor}|${b.bold ? 1 : 0}|${b.italic ? 1 : 0}|${b.align}|${b.underline ? 1 : 0}|${b.indentPt ?? 0}`;
    const cached = measureCacheRef.current.get(key);
    if (cached != null) return cached;
    const host = ensureMeasureLayer();
    const el = document.createElement('div');
    const fd = getFontById(b.fontId);
    const css = getPreviewFontCss(fd, b.bold, b.italic);
    el.style.cssText = [
      'position:absolute', 'left:0', 'top:0',
      `width:${Math.max(24, widthPt) * ppt}px`,
      `font-size:${b.fontSize * ppt}px`,
      `line-height:${b.lineFactor}`,
      `font-family:${css.fontFamily}`,
      `font-weight:${css.fontWeight}`,
      `font-style:${css.fontStyle}`,
      'margin:0', 'padding:0', 'border:none',
      'white-space:pre-wrap', 'word-break:break-word', 'overflow-wrap:break-word',
    ].join(';');
    el.innerHTML = html;
    host.appendChild(el);
    const hPt = Math.max(1, el.offsetHeight / ppt);
    el.remove();
    if (measureCacheRef.current.size > 800) measureCacheRef.current.clear();
    measureCacheRef.current.set(key, hPt);
    return hPt;
  }, [ensureMeasureLayer]);

  // Height at the block's NATURAL width (indent shrinks the wrap width) —
  // measuring at an image-narrowed width would feed the solver's own output
  // back into its inputs (the old drift bug class).
  const measuredBlockHpt = useCallback((b: NotepadBlock): number => (
    measureBlockHeightPt(b, Math.max(24, b.width - (b.indentPt ?? 0)))
  ), [measureBlockHeightPt]);

  // The one place display offsets are computed. Runs on every change and at
  // export — on the current page and on ANY page when saving — always with
  // the same measurement, so preview and saved PDF agree 1:1.
  const resolveNow = useCallback(() => {
    const page = currentPageRef.current;
    const pageBlocks = blocksRef.current[page] ?? [];
    const { w: Wpt, h: Hpt } = baseWHRef.current;
    const obstacles: SolverObstacle[] = [];
    for (const o of objectsRef.current[page] ?? []) {
      if (o.type === 'image' && o.imageSrc) {
        obstacles.push({ x: o.x * Wpt, y: o.y * Hpt, w: (o.w ?? 0) * Wpt, h: (o.h ?? 0) * Hpt, rotation: o.rotation ?? 0, mode: o.layout ?? 'smart' });
      } else if (o.type === 'table' || o.type === 'note') {
        obstacles.push({ x: o.x * Wpt, y: o.y * Hpt, w: (o.w ?? 0) * Wpt, h: (o.h ?? 0) * Hpt, mode: 'push' });
      } else if (o.type === 'line' && o.x2 != null && o.y2 != null) {
        obstacles.push({
          x: Math.min(o.x, o.x2) * Wpt,
          y: Math.min(o.y, o.y2) * Hpt,
          w: Math.abs(o.x2 - o.x) * Wpt,
          h: Math.max(1, Math.abs(o.y2 - o.y) * Hpt),
          mode: 'push',
        });
      }
    }
    const solverBlocks: SolverBlock[] = [];
    for (const b of pageBlocks) {
      if (b.coverHolder) continue; // invisible, non-clickable, never in the solve
      const h = measuredBlockHpt(b);
      pageHeightCacheRef.current.set(b.id, h);
      solverBlocks.push({
        id: b.id,
        x: b.x,
        y: b.y,
        w: b.width,
        h,
        h0: Math.max(1, b.baselineHpt ?? h),
        canPush: b.origin === 'original',
      });
    }
    reflowOffsetsRef.current = solveDerivedLayout(solverBlocks, obstacles);
    // Edit-time overflow detection (verified bugs 6 + 10) — the SAME rule the
    // export applies (`top + dy + h > pageH - 4`), so the banner shows exactly
    // what would clip on save. Membership-compared before setState so a rAF
    // resolve can never cause a render per frame.
    if (ENABLE_OVERFLOW_REFLOW) {
      const overflowed = new Set<string>();
      for (const sb of solverBlocks) {
        const off = reflowOffsetsRef.current.get(sb.id);
        if (sb.y + (off?.dy ?? 0) + sb.h > Hpt - 4) overflowed.add(sb.id);
      }
      const prev = overflowedRef.current;
      const changed = prev.size !== overflowed.size
        || [...overflowed].some((id) => !prev.has(id));
      overflowedRef.current = overflowed;
      if (changed) setOverflowBlocks(overflowed);
    }
    const ppt = pxPerPtRef.current || 1;
    for (const b of pageBlocks) {
      const el = blockElsRef.current.get(b.id);
      if (el) styleBlockElement(el, b, reflowOffsetsRef.current.get(b.id), ppt);
    }
    // Verified bug 9 — propagate the anchored blocks' reflow dy to their
    // highlights/whiteouts (preview AND export read displayDy). Immutable
    // update, only when a value actually changed.
    if (ENABLE_TEXT_ANCHORING) {
      const objs = objectsRef.current[page] ?? [];
      let dirty = false;
      const next = objs.map((o) => {
        if (!o.anchorBlockId) return o;
        const dy = reflowOffsetsRef.current.get(o.anchorBlockId)?.dy ?? 0;
        if ((o.displayDy ?? 0) === dy) return o;
        dirty = true;
        return { ...o, displayDy: dy };
      });
      if (dirty) {
        objectsRef.current = { ...objectsRef.current, [page]: next };
        setObjectsByPage({ ...objectsRef.current });
      }
    }
  }, [measuredBlockHpt]);

  // Frame-throttled: typing, paste and structural edits trigger exactly ONE
  // re-solve per frame, and it only restyles positions — it never touches
  // content, caret or selection.
  const scheduleResolve = useCallback(() => {
    if (resolveRafRef.current != null) return;
    resolveRafRef.current = requestAnimationFrame(() => {
      resolveRafRef.current = null;
      resolveNow();
    });
  }, [resolveNow]);

  // ─── History helpers (objects + blocks + inserted pages snapshot together) ───
  // Prompt B — snapshots stay structural: image data URLs are replaced by a
  // pool reference ("\u0000POOL:<key>") during stringify and resolved back on
  // apply. The same image reused across pages/steps is stored exactly once.
  const poolStringify = useCallback((value: unknown): string => JSON.stringify(value, (_k, v) => {
    if (typeof v === 'string' && v.startsWith('data:image/') && v.length > 256) {
      let key = imgPoolKeysRef.current.get(v);
      if (!key) {
        key = `img:${imgPoolKeysRef.current.size}`;
        imgPoolKeysRef.current.set(v, key);
        imgPoolRef.current.set(key, v);
      }
      return `\u0000POOL:${key}`;
    }
    return v;
  }), []);

  const poolParse = useCallback((snap: string): { o: Record<number, EditObj[]>; b: Record<number, NotepadBlock[]>; ip?: number[]; bg?: Record<number, string> } => {
    return JSON.parse(snap, (_k, v) => {
      if (typeof v === 'string' && v.startsWith('\u0000POOL:')) {
        return imgPoolRef.current.get(v.slice(7)) ?? '';
      }
      return v;
    });
  }, []);

  const pushHistory = useCallback(() => {
    // Fix 4 — a snapshot must include text that was typed but not yet
    // flushed: sync the live DOM content into the records BEFORE stringify,
    // so clicking Bold or moving an image mid-typing can never lose the
    // new text on undo.
    for (const arr of Object.values(blocksRef.current)) {
      for (const b of arr) {
        const live = liveHtmlRef.current.get(b.id);
        if (live != null && live !== b.html) b.html = live;
      }
    }
    const snap = poolStringify({
      o: objectsRef.current,
      b: blocksRef.current,
      ip: [...insertedPagesRef.current].sort((a, b) => a - b),
      bg: pageBgRef.current,
    });
    const h = historyRef.current;
    if (h.stack[h.index] === snap) return;
    h.stack = h.stack.slice(0, h.index + 1);
    h.stack.push(snap);
    if (h.stack.length > 50) h.stack.shift();
    h.index = h.stack.length - 1;
    setHistoryMeta({ canUndo: h.index > 0, canRedo: false });
  }, [poolStringify]);

  const applySnapshot = useCallback((snap: string) => {
    const parsed = poolParse(snap);
    objectsRef.current = parsed.o ?? {};
    blocksRef.current = parsed.b ?? {};
    const ip = new Set<number>(parsed.ip ?? []);
    insertedPagesRef.current = ip;
    setInsertedPageCount(ip.size);
    pageBgRef.current = parsed.bg ?? {};
    setPageBgByPage({ ...pageBgRef.current });
    setObjectsByPage(objectsRef.current);
    setBlocksByPage(blocksRef.current);
    setSelectedIds([]);
    setFocusedBlockId(null);
    focusedBlockRef.current = null;
    for (const arr of Object.values(blocksRef.current)) {
      for (const b of arr) liveHtmlRef.current.set(b.id, b.html);
    }
    // The canvas white-out depends on which pages have blocks — after an
    // undo/redo the page may need its original text back on the canvas, so
    // force a re-render of the current page.
    setPdfReadyTick((t) => t + 1);
    // Built-page marks are NOT part of snapshots: after undo/redo a page may
    // hold a mark from a timeline that no longer exists (e.g. a Page Break
    // that was undone), which would block the lazy text import forever.
    // Clear them — every page re-evaluates on its next visit, and the import
    // merge guard prevents duplicate text on pages whose restored blocks
    // already manage the original content.
    builtPagesRef.current.clear();
    // Fix (verified bug 2) — the restored records can have completely
    // different geometry than what was on screen: re-run the derived-layout
    // solve, or every block keeps the STALE offsets computed for the
    // pre-undo state (misplaced paragraphs until the next interaction).
    scheduleResolve();
  }, [poolParse, scheduleResolve]);

  const undo = useCallback(() => {
    const h = historyRef.current;
    if (h.index <= 0) return;
    h.index -= 1;
    applySnapshot(h.stack[h.index]);
    setHistoryMeta({ canUndo: h.index > 0, canRedo: h.index < h.stack.length - 1 });
  }, [applySnapshot]);

  const redo = useCallback(() => {
    const h = historyRef.current;
    if (h.index >= h.stack.length - 1) return;
    h.index += 1;
    applySnapshot(h.stack[h.index]);
    setHistoryMeta({ canUndo: h.index > 0, canRedo: h.index < h.stack.length - 1 });
  }, [applySnapshot]);

  // Fix 5 — set / clear the custom background color of one page (null clears).
  const applyPageBg = useCallback((pageNo: number, color: string | null) => {
    const next = { ...pageBgRef.current };
    if (color) next[pageNo] = color;
    else delete next[pageNo];
    pageBgRef.current = next;
    setPageBgByPage(next);
    pushHistory();
  }, [pushHistory]);

  // Copy the current page's background to every displayed page.
  const applyPageBgToAll = useCallback((color: string) => {
    const total = Math.max(1, (numPages ?? 0) + insertedPageCount);
    const next: Record<number, string> = {};
    for (let i = 1; i <= total; i++) next[i] = color;
    pageBgRef.current = next;
    setPageBgByPage(next);
    pushHistory();
  }, [numPages, insertedPageCount, pushHistory]);

  // Flush: promote the live DOM state (html + settled positions) into the
  // history snapshot. The DOM stays the source of truth while typing.
  const flushBlocks = useCallback(() => {
    if (flushTimerRef.current) { clearTimeout(flushTimerRef.current); flushTimerRef.current = null; }
    // Sync the live DOM content into the block records (source of truth for
    // undo snapshots and PDF export on pages that are not mounted).
    let htmlChanged = false;
    for (const arr of Object.values(blocksRef.current)) {
      for (const b of arr) {
        const live = liveHtmlRef.current.get(b.id);
        if (live != null && live !== b.html) { b.html = live; htmlChanged = true; }
      }
    }
    // GC brand-new blocks that never received any text (mis-taps).
    const next: Record<number, NotepadBlock[]> = {};
    let changed = false;
    for (const [k, arr] of Object.entries(blocksRef.current)) {
      const filtered = arr.filter((b) => {
        if (b.origin !== 'new') return true;
        if (b.coverHolder) return true; // invisible cover holders are never GC'd
        if (everTextRef.current.has(b.id)) return true;
        // A block the user is currently typing into (or was just handed the
        // caret) is never GC'd — the flush timer often fires mid-typing.
        if (focusedBlockRef.current === b.id || pendingFocusRef.current === b.id) return true;
        const el = blockElsRef.current.get(b.id);
        const hasText = el ? !!el.textContent?.trim() : !!b.html;
        return hasText;
      });
      if (filtered.length !== arr.length) changed = true;
      for (const gone of arr) {
        if (!filtered.includes(gone)) {
          blockElsRef.current.get(gone.id)?.remove();
          blockElsRef.current.delete(gone.id);
          pageHeightCacheRef.current.delete(gone.id);
          liveHtmlRef.current.delete(gone.id);
          if (focusedBlockRef.current === gone.id) { focusedBlockRef.current = null; setFocusedBlockId(null); }
        }
      }
      next[Number(k)] = filtered;
    }
    if (changed) blocksRef.current = next;
    pushHistory();
    if (changed || htmlChanged) setBlocksByPage({ ...blocksRef.current });
  }, [pushHistory]);

  const scheduleFlush = useCallback((ms: number) => {
    if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
    flushTimerRef.current = setTimeout(() => flushBlocks(), ms);
  }, [flushBlocks]);

  // Fix 2 — Backspace at the very start of a block merges it into the
  // previous block on the page: content moves to the previous block's end
  // (inline styles preserved), the caret lands exactly at the junction and
  // the emptied block is removed. Derived layout: NO manual shifting — the
  // survivor takes over the removed block's whiteout covers AND its
  // footprint (baseline), and one frame-throttled re-solve restyles
  // positions deterministically (Fix: the emptied original block used to
  // throw its covers away, resurrecting the deleted text in the saved PDF).
  const mergeBlockBackspace = useCallback((el: HTMLDivElement, id: string): boolean => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return false;
    const r = sel.getRangeAt(0);
    if (!r.collapsed) return false; // a real selection → native delete
    let atStart = false;
    try {
      const pre = document.createRange();
      pre.selectNodeContents(el);
      pre.setEnd(r.startContainer, r.startOffset);
      atStart = pre.toString().length === 0;
    } catch { return false; }
    if (!atStart) return false;

    const b = findBlockById(id);
    if (!b) return false;
    const arr = blocksRef.current[b.page] ?? [];
    const order = [...arr].sort((p, q) => (p.y - q.y) || (p.x - q.x));
    const idx = order.findIndex((x) => x.id === id);
    if (idx <= 0) return false; // first block on the page → nothing to merge into
    const prevId = order[idx - 1].id;
    const prevEl = blockElsRef.current.get(prevId);
    if (!prevEl || prevEl === el) return false;

    // Insertion host: the previous block's last line (or the block itself
    // when it holds bare text nodes).
    let host: HTMLElement = prevEl;
    const lastDiv = prevEl.lastElementChild;
    if (lastDiv && (lastDiv.tagName === 'DIV' || lastDiv.tagName === 'P')) host = lastDiv;

    const inserted: Node[] = [];
    const firstLineEl = el.firstElementChild;
    const firstLine = firstLineEl && (firstLineEl.tagName === 'DIV' || firstLineEl.tagName === 'P') ? firstLineEl : null;
    if (firstLine) {
      while (firstLine.firstChild) {
        const n = firstLine.firstChild;
        host.appendChild(n);
        inserted.push(n);
      }
      firstLine.remove();
    } else {
      while (el.firstChild) {
        const n = el.firstChild;
        host.appendChild(n);
        inserted.push(n);
      }
    }

    // Caret exactly at the merge junction (before the moved content).
    try {
      const rg = document.createRange();
      if (inserted.length > 0) rg.setStartBefore(inserted[0]);
      else rg.selectNodeContents(host);
      rg.collapse(true);
      sel.removeAllRanges();
      sel.addRange(rg);
    } catch { placeCaretEnd(host); }
    // Single editing host: focus the LAYER, keep the caret at the junction.
    blocksLayerRef.current?.focus({ preventScroll: true });

    focusedBlockRef.current = prevId;
    setFocusedBlockId(prevId);
    liveHtmlRef.current.set(prevId, prevEl.innerHTML);
    if ((prevEl.textContent ?? '').trim()) everTextRef.current.add(prevId);

    // Does the current block still hold typed content (rest of its lines)?
    const curHasContent = (() => {
      if ((el.textContent ?? '').trim()) return true;
      const lines = Array.from(el.children).filter((c) => c.tagName === 'DIV' || c.tagName === 'P');
      return lines.some((c) => (c.textContent ?? '').trim().length > 0);
    })();

    if (!curHasContent) {
      // The emptied block disappears: covers + footprint transfer to the
      // survivor, so blocks below keep their exact positions and the erased
      // original glyphs stay covered on save. No stored-y pushes anywhere.
      const survivor = findBlockById(prevId);
      if (survivor) {
        survivor.covers = [...survivor.covers, ...b.covers];
        survivor.baselineHpt = Math.max(1, (survivor.baselineHpt ?? 0) + (b.baselineHpt ?? 0));
      }
      el.remove();
      blockElsRef.current.delete(id);
      liveHtmlRef.current.delete(id);
      pageHeightCacheRef.current.delete(id);
      const remaining = (blocksRef.current[b.page] ?? []).filter((x) => x.id !== id);
      blocksRef.current = { ...blocksRef.current, [b.page]: remaining };
    } else {
      // Partial merge: both blocks remain — baselines are unchanged and the
      // survivor's measured growth pushes lower blocks through the solve.
      liveHtmlRef.current.set(id, el.innerHTML);
      if ((el.textContent ?? '').trim()) everTextRef.current.add(id);
    }
    setBlocksByPage({ ...blocksRef.current });
    scheduleResolve();
    scheduleFlush(60);
    return true;
  }, [findBlockById, scheduleFlush, scheduleResolve]);


  // Fix 2 (mirror) — Forward Delete at the very END of a block merges the
  // NEXT block into this one (Word behavior). Without this interception the
  // native structural delete in the single editing host can consume whole
  // paragraph elements and lose their text. Derived layout: covers AND the
  // footprint (baseline) transfer, one re-solve restyles — no stored-y pushes.
  const mergeNextIntoBlock = useCallback((el: HTMLDivElement, id: string): boolean => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return false;
    const r = sel.getRangeAt(0);
    if (!r.collapsed) return false;
    let atEnd = false;
    try {
      const post = document.createRange();
      post.selectNodeContents(el);
      post.setStart(r.startContainer, r.startOffset);
      atEnd = post.toString().length === 0;
    } catch { return false; }
    if (!atEnd) return false;

    const b = findBlockById(id);
    if (!b) return false;
    const arr = blocksRef.current[b.page] ?? [];
    const order = [...arr].sort((p, q) => (p.y - q.y) || (p.x - q.x));
    const idx = order.findIndex((x) => x.id === id);
    if (idx < 0 || idx >= order.length - 1) return false; // last block → nothing after
    const nextId = order[idx + 1].id;
    const nextEl = blockElsRef.current.get(nextId);
    if (!nextEl || nextEl === el) return false;

    const nextBlock = findBlockById(nextId);
    const nextBlockPage = nextBlock?.page ?? b.page;

    // Host: this block's last line (or the block itself for bare text nodes).
    let host: HTMLElement = el;
    const lastDiv = el.lastElementChild;
    if (lastDiv && (lastDiv.tagName === 'DIV' || lastDiv.tagName === 'P')) host = lastDiv;
    // If the host holds a trailing hard break, drop it so the merged text
    // continues on the same line (Word semantics).
    if (host.lastElementChild && host.lastElementChild.tagName === 'BR') host.lastElementChild.remove();
    else {
      const lastText = host.lastChild;
      if (lastText && lastText.nodeType === Node.TEXT_NODE && /\n$/.test(lastText.textContent ?? '')) {
        lastText.textContent = (lastText.textContent ?? '').replace(/\n$/, '');
      }
    }

    const inserted: Node[] = [];
    while (nextEl.firstChild) {
      const n = nextEl.firstChild;
      host.appendChild(n);
      inserted.push(n);
    }

    // Caret exactly at the merge junction (after the moved content's start).
    try {
      const rg = document.createRange();
      if (inserted.length > 0) rg.setStartBefore(inserted[0]);
      else rg.selectNodeContents(host);
      rg.collapse(true);
      sel.removeAllRanges();
      sel.addRange(rg);
    } catch { placeCaretEnd(host); }
    blocksLayerRef.current?.focus({ preventScroll: true });

    focusedBlockRef.current = id;
    setFocusedBlockId(id);
    liveHtmlRef.current.set(id, el.innerHTML);
    if ((el.textContent ?? '').trim()) everTextRef.current.add(id);

    // The next block is fully absorbed → drop its record; its whiteout
    // covers AND its footprint (baseline) transfer to this block (the
    // erased original glyphs must stay covered on save).
    const target = findBlockById(id);
    if (target && nextBlock) {
      target.covers = [...target.covers, ...nextBlock.covers];
      target.baselineHpt = Math.max(1, (target.baselineHpt ?? 0) + (nextBlock.baselineHpt ?? 0));
    }
    nextEl.remove();
    blockElsRef.current.delete(nextId);
    liveHtmlRef.current.delete(nextId);
    pageHeightCacheRef.current.delete(nextId);
    const remaining = (blocksRef.current[nextBlockPage] ?? []).filter((x) => x.id !== nextId);
    blocksRef.current = { ...blocksRef.current, [nextBlockPage]: remaining };
    setBlocksByPage({ ...blocksRef.current });
    scheduleResolve();
    scheduleFlush(60);
    return true;
  }, [findBlockById, scheduleFlush, scheduleResolve]);

    // Fix 3 companion — Delete/Backspace with a NON-COLLAPSED selection that
  // spans multiple paragraphs. Word behavior: the selected text is removed
  // and the remaining fragments merge into the FIRST touched paragraph.
  // Fix 3 (data loss) — ALL selection boundaries are captured BEFORE the
  // DOM changes: a live Range moves out of removed nodes, which used to
  // leave the selected tail of the last paragraph undeleted.
  const deleteCrossBlockSelection = useCallback((): boolean => {
    const sel = window.getSelection();
    const layer = blocksLayerRef.current;
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed || !layer) return false;
    const range = sel.getRangeAt(0);
    const startBlock = blockElOf(range.startContainer);
    const endBlock = blockElOf(range.endContainer);
    if (!startBlock || !endBlock) return false;
    const allBlocks = Array.from(layer.querySelectorAll('[data-notepad-block]')) as HTMLElement[];
    const si = allBlocks.indexOf(startBlock);
    const ei = allBlocks.indexOf(endBlock);
    if (si < 0 || ei < 0 || si === ei) return false;
    const lo = Math.min(si, ei);
    const hi = Math.max(si, ei);

    // 1 · Capture everything while the DOM is still intact.
    const startNode = range.startContainer;
    const startOff = range.startOffset;
    const endNode = range.endContainer;
    const endOff = range.endOffset;
    const ltr = si === lo; // selection runs with the block order
    const tailNode = ltr ? endNode : startNode;
    const tailOff = ltr ? endOff : startOff;

    const survivor = allBlocks[lo];
    const survivorId = survivor.dataset.blockId ?? '';
    const survivorRecord = findBlockById(survivorId);
    if (!survivorRecord) return false;
    const lastBlk = allBlocks[hi];
    const lastId = lastBlk?.dataset.blockId ?? '';
    const lastRec = lastId ? findBlockById(lastId) : null;

    // How much of the last block's leading text must go (the selected
    // tail) — a plain character count captured before any DOM change.
    let tailCutChars = 0;
    if (lastBlk && lastId && lastId !== survivorId) {
      try {
        const pre = document.createRange();
        pre.setStart(lastBlk, 0);
        pre.setEnd(tailNode, tailOff);
        tailCutChars = pre.toString().length;
      } catch { tailCutChars = 0; }
    }

    // 2 · Trim the selected portion from the first touched block.
    try {
      const headDel = document.createRange();
      if (ltr) headDel.setStart(startNode, startOff);
      else headDel.setStart(endNode, endOff);
      headDel.setEnd(survivor, survivor.childNodes.length);
      headDel.deleteContents();
    } catch { /* ignore */ }

    // 3 · Remove middle blocks entirely (covers + footprint → survivor).
    for (let i = lo + 1; i <= hi; i++) {
      const blk = allBlocks[i];
      const blkId = blk?.dataset.blockId ?? '';
      const rec = blkId ? findBlockById(blkId) : null;
      if (rec && blkId !== survivorId) {
        survivorRecord.covers = [...survivorRecord.covers, ...rec.covers];
        survivorRecord.baselineHpt = Math.max(1, (survivorRecord.baselineHpt ?? 0) + (rec.baselineHpt ?? 0));
      }
      if (blkId) {
        blockElsRef.current.delete(blkId);
        liveHtmlRef.current.delete(blkId);
        pageHeightCacheRef.current.delete(blkId);
        if (focusedBlockRef.current === blkId) focusedBlockRef.current = survivorId;
      }
      blk?.remove();
    }

    // 4 · Cut the captured tail OUT OF THE LAST BLOCK ITSELF (a plain char
    // count applied before any move — immune to detached live ranges), then
    // pull its remaining text into the survivor. Cutting inside the host
    // afterwards would eat the survivor's own retained head instead.
    if (lastBlk && lastId && lastId !== survivorId) {
      if (lastRec) {
        survivorRecord.covers = [...survivorRecord.covers, ...lastRec.covers];
        survivorRecord.baselineHpt = Math.max(1, (survivorRecord.baselineHpt ?? 0) + (lastRec.baselineHpt ?? 0));
      }
      if (tailCutChars > 0) removeLeadingChars(lastBlk, tailCutChars);
      let host: HTMLElement = survivor;
      const lastDiv = survivor.lastElementChild;
      if (lastDiv && (lastDiv.tagName === 'DIV' || lastDiv.tagName === 'P')) host = lastDiv;
      while (lastBlk.firstChild) host.appendChild(lastBlk.firstChild);
      blockElsRef.current.delete(lastId);
      liveHtmlRef.current.delete(lastId);
      pageHeightCacheRef.current.delete(lastId);
      lastBlk.remove();
    }
    survivor.normalize();
    // Records: drop every touched block except the survivor from the page.
    const page = survivorRecord.page;
    const dropped = new Set<string>();
    for (let i = lo + 1; i <= hi; i++) {
      const blkId = allBlocks[i]?.dataset.blockId ?? '';
      if (blkId && blkId !== survivorId) dropped.add(blkId);
    }
    const remaining = (blocksRef.current[page] ?? []).filter((x) => !dropped.has(x.id));
    blocksRef.current = { ...blocksRef.current, [page]: remaining };
    // Caret lands at the junction (end of the survivor's retained text).
    try {
      const after = document.createRange();
      after.selectNodeContents(survivor);
      after.collapse(false);
      sel.removeAllRanges();
      sel.addRange(after);
    } catch { /* ignore */ }
    focusedBlockRef.current = survivorId;
    setFocusedBlockId(survivorId);
    liveHtmlRef.current.set(survivorId, survivor.innerHTML);
    if ((survivor.textContent ?? '').trim()) everTextRef.current.add(survivorId);
    setBlocksByPage({ ...blocksRef.current });
    scheduleResolve();
    scheduleFlush(60);
    return true;
  }, [findBlockById, scheduleFlush, scheduleResolve]);

    // Fix 3 (single editing host) — when a native cross-paragraph delete fuses
  // two block elements, the browser removes the second element from the DOM.
  // Its record must be reconciled: whiteout covers move to the surviving
  // neighbor (the erased original glyphs must stay covered on save) and the
  // record is dropped so no ghost block is resurrected on the next render.
  // Fix 1 (data loss) — restricted to the MOUNTED page: blocks of every
  // other page are intentionally not in the DOM, and treating them as
  // "merged" used to DELETE every record there (typing on page 2 erased
  // the edits on page 1).
  const reconcileMergedBlocks = useCallback(() => {
    const layer = blocksLayerRef.current;
    if (!layer) return;
    const page = currentPageRef.current;
    const arr = blocksRef.current[page];
    if (!arr || arr.length === 0) return;
    const domIds = new Set(
      Array.from(layer.querySelectorAll('[data-notepad-block]'))
        .map((el) => (el as HTMLElement).dataset.blockId ?? ''),
    );
    const missing = arr.filter((b) => !domIds.has(b.id) && !b.coverHolder);
    if (missing.length === 0) return;
    const survivors = arr.filter((b) => !missing.includes(b));
    for (const gone of missing) {
      const idx = arr.indexOf(gone);
      let target: NotepadBlock | null = null;
      for (let i = idx - 1; i >= 0 && !target; i--) if (survivors.includes(arr[i])) target = arr[i];
      for (let i = idx + 1; i < arr.length && !target; i++) if (survivors.includes(arr[i])) target = arr[i];
      if (target) {
        target.covers = [...target.covers, ...gone.covers];
        target.baselineHpt = Math.max(1, (target.baselineHpt ?? 0) + (gone.baselineHpt ?? 0));
      }
      blockElsRef.current.delete(gone.id);
      liveHtmlRef.current.delete(gone.id);
      pageHeightCacheRef.current.delete(gone.id);
      if (focusedBlockRef.current === gone.id) focusedBlockRef.current = null;
    }
    blocksRef.current = { ...blocksRef.current, [page]: survivors };
    setBlocksByPage({ ...blocksRef.current });
  }, []);

    const setBlockProps = useCallback((id: string, patch: Partial<NotepadBlock>, record = true) => {
    for (const k of Object.keys(blocksRef.current)) {
      const p = Number(k);
      if ((blocksRef.current[p] ?? []).some((b) => b.id === id)) {
        blocksRef.current = {
          ...blocksRef.current,
          [p]: (blocksRef.current[p] ?? []).map((b) => (b.id === id ? { ...b, ...patch } : b)),
        };
        break;
      }
    }
    setBlocksByPage({ ...blocksRef.current });
    if (record) pushHistory();
  }, [pushHistory]);

  // ─── Load PDF ───
  const loadPdf = useCallback(async (file: File) => {
    const sizeErr = pdfSizeRejection(file.size, file.name);
    if (sizeErr) { setError(sizeErr); return; }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) { setError('Please pick a PDF file (.pdf).'); return; }
    setError(null);
    setSaveWarnings(null);
    setIsReading(true);
    // Fix 8 — generation guard: opening a second PDF while one is loading
    // makes the stale load discard itself instead of wiring the wrong doc.
    loadSeqRef.current += 1;
    const seq = loadSeqRef.current;
    // Fix 8 — destroy the PREVIOUS loading task before starting a new one.
    if (loadingTaskRef.current) { try { loadingTaskRef.current.destroy(); } catch { /* ignore */ } loadingTaskRef.current = null; }
    pdfDocRef.current = null;
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setObjectsByPage({});
    objectsRef.current = {};
    seedImagesKeyRef.current = '';
    pageBgRef.current = {};
    setPageBgByPage({});
    imgPoolRef.current.clear();
    imgPoolKeysRef.current.clear();
    blocksRef.current = {};
    setBlocksByPage({});
    // Fix 8 — remove the old paragraph DOM: clearing the id map alone left
    // the previous document's text floating over the new document.
    for (const [, el] of blockElsRef.current) el.remove();
    blockElsRef.current.clear();
    liveHtmlRef.current.clear();
    pageHeightCacheRef.current.clear();
    measureCacheRef.current.clear();
    everTextRef.current.clear();
    builtPagesRef.current.clear();
    insertedPagesRef.current.clear();
    setInsertedPageCount(0);
    setSelectedIds([]);
    setFocusedBlockId(null);
    focusedBlockRef.current = null;
    setCurrentPage(1);
    setZoom(1);
    setActiveTool('select');
    setDraftSynced(null);
    setOpenMenu(null);
    setEqOpen(false);
    setEqText('');
    pendingInsertRef.current = null;
    pageWHCacheRef.current = new Map();
    textItemsCacheRef.current = new Map();
    historyRef.current = { stack: [], index: -1 };
    setHistoryMeta({ canUndo: false, canRedo: false });
    setPdfFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const pdfjsLib = await loadPdfjs();
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const loadingTask = pdfjsLib.getDocument({ data: bytes.slice(), disableRange: true, disableStream: true });
      loadingTaskRef.current = loadingTask;
      const pdf = await loadingTask.promise;
      if (seq !== loadSeqRef.current) {
        // A newer load superseded this one — discard silently.
        try { await loadingTask.destroy(); } catch { /* ignore */ }
        return;
      }
      pdfDocRef.current = pdf;
      const p1 = await pdf.getPage(1);
      const vp = p1.getViewport({ scale: 1 });
      baseWHRef.current = { w: vp.width, h: vp.height };
      pageWHCacheRef.current.set(1, { w: vp.width, h: vp.height });
      setNumPages(pdf.numPages);
      setPdfReadyTick((t) => t + 1);
      setIsReading(false);
      pushHistory();
    } catch (err) {
      if (seq !== loadSeqRef.current) return;
      // eslint-disable-next-line no-console -- intentional developer log: surfaces the real cause for unreadable files
      console.error('loadPdf failed:', err);
      // Fix 8 — a password-protected file gets a specific, actionable error.
      if ((err as { name?: string } | null)?.name === 'PasswordException') {
        setError('This PDF is password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not read that PDF. ${err instanceof Error ? err.message : ''}`);
      }
      setPdfFile(null);
      setNumPages(null);
      setIsReading(false);
    }
  }, [pushHistory, setDraftSynced]);

    const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadPdf(file);
    e.target.value = '';
  }, [loadPdf]);

  // ─── Pre-built file hand-off (Text-to-PDF) ─────────────────────────────
  // One-shot: when the parent hands us a generated PDF we load it exactly
  // like an uploaded one — the dropzone is skipped and the full same-to-same
  // editor opens on it. Consumed once per non-null File value.
  const initialFileKeyRef = useRef<File | null>(null);
  useEffect(() => {
    if (!initialFile || initialFileKeyRef.current === initialFile) return;
    initialFileKeyRef.current = initialFile;
    void loadPdf(initialFile);
  }, [initialFile, loadPdf]);

  // ─── Seeded image objects (Image-to-PDF) ────────────────────────────────
  // One-shot: after the initial file finishes loading (numPages known), the
  // parent's images become REAL editor image objects — selectable, draggable,
  // resizable and rotatable exactly like images placed inside Edit PDF. The
  // seed runs once per unique payload and never re-applies while the user
  // edits, so moving/resizing/deleting a seeded image is always respected.
  const seedImagesKeyRef = useRef<string>('');
  useEffect(() => {
    if (!initialImages || initialImages.length === 0 || !numPages) return;
    const key = `${numPages}|${initialImages
      .map((im) => `${im.page}:${im.x.toFixed(4)},${im.y.toFixed(4)},${im.w.toFixed(4)},${im.h.toFixed(4)}:${im.src.length}`)
      .join('|')}`;
    if (seedImagesKeyRef.current === key) return;
    seedImagesKeyRef.current = key;
    const next = { ...objectsRef.current };
    for (const im of initialImages) {
      if (!Number.isFinite(im.page) || im.page < 1 || im.page > numPages) continue;
      const obj: EditObj = {
        id: makeObjId(),
        type: 'image',
        page: im.page,
        x: Math.min(1, Math.max(0, im.x)),
        y: Math.min(1, Math.max(0, im.y)),
        w: Math.max(0.01, Math.min(1, im.w)),
        h: Math.max(0.01, Math.min(1, im.h)),
        color: '#111111',
        imageSrc: im.src,
        rotation: 0,
        opacity: 1,
        // Same PowerPoint-style default as placeImage — the branding
        // option decides how text added later flows around the seeded
        // image (default "smart").
        layout: defaultImageLayout,
      };
      next[im.page] = [...(next[im.page] ?? []), obj];
    }
    objectsRef.current = next;
    setObjectsByPage(next);
  }, [initialImages, numPages, defaultImageLayout]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadPdf(file);
  }, [loadPdf]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  // ─── Page dimensions (handles mixed page sizes + user-inserted blanks) ───
  // Fix 6 — display page → PDF page mapping: a user-inserted blank page has
  // NO pdf.js page, and every real page after a mid-document break shifts.
  // Caches are keyed by PDF page, so later breaks can never poison them.
  const isBlankDisplayPage = useCallback((d: number): boolean => insertedPagesRef.current.has(d), []);

  const pdfPageOfDisplay = useCallback((d: number): number => {
    let pdfPage = d;
    for (const ins of insertedPagesRef.current) {
      if (ins <= d) pdfPage -= 1;
    }
    return Math.max(1, pdfPage);
  }, []);

  const ensurePageDims = useCallback(async (pageNo: number): Promise<{ w: number; h: number }> => {
    const pdf = pdfDocRef.current;
    if (!pdf) return baseWHRef.current;
    // User-inserted blank pages inherit the PREVIOUS displayed page's size.
    if (isBlankDisplayPage(pageNo)) {
      let base = pageNo - 1;
      while (base > 1 && isBlankDisplayPage(base)) base -= 1;
      if (base >= 1 && !isBlankDisplayPage(base)) return ensurePageDims(base);
      return baseWHRef.current;
    }
    const key = pdfPageOfDisplay(pageNo);
    const cached = pageWHCacheRef.current.get(key);
    if (cached) return cached;
    if (key > pdf.numPages) return baseWHRef.current;
    const page = await pdf.getPage(Math.min(Math.max(1, key), pdf.numPages));
    const vp = page.getViewport({ scale: 1 });
    const dims = { w: vp.width, h: vp.height };
    pageWHCacheRef.current.set(key, dims);
    try { await page.cleanup(); } catch { /* ignore */ }
    return dims;
  }, [isBlankDisplayPage, pdfPageOfDisplay]);

    // ─── Fit-scale computation ───
  useEffect(() => {
    if (!pdfFile) return;
    const el = canvasWrapRef.current;
    if (!el) return;
    const compute = () => {
      const { w, h } = baseWHRef.current;
      const avail = el.clientWidth - 32;
      const availH = el.clientHeight - 32;
      if (w > 0 && avail > 100) {
        const byW = avail / w;
        const byH = availH > 120 ? availH / h : Infinity;
        setFitScale(Math.min(2.5, Math.max(0.3, Math.min(byW, byH))));
      }
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pdfFile, pdfReadyTick, resultBlobUrl]);

  const pxPerPt = fitScale * zoom;

  // ─── Cover color: sample the page pixels around a text line so the whiteout
  // matches the actual page background (white, cream, a table cell...).
  const sampleCoverColor = useCallback((rx: number, ry: number, rw: number, rh: number): string => {
    const canvas = canvasRef.current;
    if (!canvas) return '#ffffff';
    const ctx = canvas.getContext('2d');
    if (!ctx) return '#ffffff';
    try {
      const cw = canvas.width, chh = canvas.height;
      const px = (f: number, max: number) => Math.max(0, Math.min(max - 1, Math.round(f * max)));
      const band = Math.max(2, Math.round(chh * 0.004));
      const rx0 = px(rx, cw), ry0 = px(ry, chh);
      const rx1 = px(rx + rw, cw), ry1 = px(ry + rh, chh);
      const samples: { r: number; g: number; b: number }[] = [];
      const grab = (x0: number, y0: number, x1: number, y1: number) => {
        const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
        if (x0 < 0 || y0 < 0 || x1 > cw || y1 > chh) return;
        const data = ctx.getImageData(x0, y0, w, h).data;
        const step = Math.max(4, Math.floor((w * h * 4) / 160 / 4) * 4);
        for (let i = 0; i < data.length; i += step) {
          samples.push({ r: data[i], g: data[i + 1], b: data[i + 2] });
        }
      };
      grab(rx0, Math.max(0, ry0 - band), rx1, ry0);              // above
      grab(rx0, ry1, rx1, Math.min(chh, ry1 + band));            // below
      grab(Math.max(0, rx0 - band), ry0, rx0, ry1);              // left
      grab(rx1, ry0, Math.min(cw, rx1 + band), ry1);             // right
      if (samples.length === 0) return '#ffffff';
      const chan = (k: 'r' | 'g' | 'b') => {
        const arr = samples.map((s) => s[k]).sort((a, b) => a - b);
        return arr[Math.floor(arr.length / 2)];
      };
      const r = chan('r'), g = chan('g'), b = chan('b');
      const hex = (v: number) => v.toString(16).padStart(2, '0');
      return `#${hex(r)}${hex(g)}${hex(b)}`;
    } catch {
      return '#ffffff';
    }
  }, []);

  // Visibility test for an original text item: sample the item's own pixels —
  // if they are (almost) all background color there is nothing to see (the
  // text sits under a whiteout cover or is an invisible OCR layer), so it
  // must NOT become an editable block and must NOT be covered again.
  const isItemInvisible = useCallback((it: { leftF: number; topF: number; wF: number; hF: number }): boolean => {
    const canvas = canvasRef.current;
    if (!canvas) return false;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    try {
      const cw = canvas.width, ch = canvas.height;
      const x0 = Math.max(0, Math.round(it.leftF * cw));
      const y0 = Math.max(0, Math.round(it.topF * ch));
      const x1 = Math.min(cw, Math.round((it.leftF + it.wF) * cw));
      const y1 = Math.min(ch, Math.round((it.topF + it.hF) * ch));
      const w = x1 - x0, h = y1 - y0;
      if (w < 2 || h < 2) return true;
      const data = ctx.getImageData(x0, y0, w, h).data;
      // Background = median of the box's own border pixels (the box may sit
      // on a solid fill, so sample inside edges rather than outside bands).
      const edge: number[] = [];
      const at = (px: number, py: number) => (py * w + px) * 4;
      for (let px = 0; px < w; px++) { edge.push(at(px, 0), at(px, h - 1)); }
      for (let py = 0; py < h; py++) { edge.push(at(0, py), at(w - 1, py)); }
      const chMed = (k: number) => {
        const arr = edge.filter((_, i) => i % 4 === k).sort((a, b) => a - b);
        return arr[Math.floor(arr.length / 2)] ?? 255;
      };
      const bgR = chMed(0), bgG = chMed(1), bgB = chMed(2);
      let diff = 0;
      const total = w * h;
      const step = Math.max(1, Math.floor(total / 900));
      let sampled = 0;
      for (let i = 0; i < total; i += step) {
        const o = i * 4;
        const dr = Math.abs(data[o] - bgR);
        const dg = Math.abs(data[o + 1] - bgG);
        const db = Math.abs(data[o + 2] - bgB);
        if (dr > 30 || dg > 30 || db > 30) diff += 1;
        sampled += 1;
      }
      return sampled > 0 && diff / sampled < 0.02;
    } catch {
      return false;
    }
  }, []);
  useEffect(() => {
    if (!pdfFile || !pdfDocRef.current) return;
    let cancelled = false;
    let debounceT: ReturnType<typeof setTimeout> | null = null;

    const renderNow = async () => {
      const pdf = pdfDocRef.current;
      const canvas = canvasRef.current;
      if (!pdf || !canvas) return;
      // cancel any in-flight render first — never stack renders (no lag, no leak)
      try { renderTaskRef.current?.cancel(); } catch { /* ignore */ }
      renderTaskRef.current = null;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      try {
        // Fix 7 — resolve the page size INSIDE the render step: on
        // mixed-size PDFs the render used to start before the page-size
        // effect resolved and imported text with the previous page's size.
        const { w: Wpt, h: Hpt } = await ensurePageDims(currentPage);
        baseWHRef.current = { w: Wpt, h: Hpt };
        // Backing-store clamp: never exceed ~5000px on the long edge.
        const maxBacking = 5000;
        const renderScale = Math.min(pxPerPt * dpr, maxBacking / Math.max(Wpt, Hpt));
        const backingW = Math.max(1, Math.floor(Wpt * renderScale));
        const backingH = Math.max(1, Math.floor(Hpt * renderScale));
        canvas.width = backingW;
        canvas.height = backingH;
        canvas.style.width = `${Math.round(Wpt * pxPerPt)}px`;
        canvas.style.height = `${Math.round(Hpt * pxPerPt)}px`;
        // read-frequently: cover-color and visibility probes read pixels
        // hundreds of times per render — keep the CPU path fast (Fix 12).
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        // Fix 5 — the page canvas itself paints the chosen background color
        // immediately (cover sampling then matches automatically).
        const bgCss = pageBgRef.current[currentPage] ?? '#ffffff';
        ctx.fillStyle = bgCss;
        ctx.fillRect(0, 0, backingW, backingH);
        // User-inserted blank page (Page Break): paint a clean page and
        // skip pdf.js rendering/text extraction — the notepad layer effect
        // places any blocks the user added below the break. Real pages are
        // resolved through the display→PDF mapping, so a break in the
        // middle shows the RIGHT pdf.js page (Fix 6).
        if (isBlankDisplayPage(currentPage)) return;
        const page = await pdf.getPage(pdfPageOfDisplay(currentPage));
        if (cancelled) return;
        const vp = page.getViewport({ scale: renderScale });
        // pdf.js paints its own white page background over the fill — the
        // `background` render option replaces it with the chosen color so
        // the tint survives the render (Fix 5).
        const task = page.render({ canvasContext: ctx, viewport: vp, canvas, background: bgCss });
        renderTaskRef.current = task;
        await task.promise;
        renderTaskRef.current = null;
        if (cancelled) return;
        // Extract positioned text items for the notepad layer. The cache
        // is keyed by PDF page (display numbers go stale after a break).
        const pdfCacheKey = pdfPageOfDisplay(currentPage);
        if (!textItemsCacheRef.current.has(pdfCacheKey)) {
          const items = await extractPdfTextItems(page, Wpt, Hpt);
          if (!cancelled) textItemsCacheRef.current.set(pdfCacheKey, items);
        }
        try { await page.cleanup(); } catch { /* ignore */ }
        if (cancelled) return;
        const items = textItemsCacheRef.current.get(pdfCacheKey);
        // Only items whose text the standard/embedded fonts can represent AND
        // whose glyphs are actually visible on the canvas become editable
        // blocks — text hidden under whiteout covers or invisible OCR layers
        // is skipped, and anything exotic stays untouched so no content is
        // ever lost.
        const assignable = dedupeOverlappingItems((items ?? [])
          .filter((it) => it.str.trim() && sanitizeWinAnsi(it.str) === it.str)
          .filter((it) => !isItemInvisible(it)));
        // Build the notepad blocks once per page, BEFORE painting covers
        // (cover colors are sampled from the freshly rendered pixels).
        // Import rules for an unmarked page:
        //  · no blocks yet            → import (normal first visit)
        //  · blocks already MANAGE the original text (imported before a
        //    Page Break, restored by undo — origin 'original' or carrying
        //    covers)              → skip: re-importing would duplicate text
        //  · blocks are purely user content (e.g. a reflow continuation that
        //    landed on a never-visited page) → MERGE: the original text is
        //    imported AND the user blocks survive. Skipping here used to
        //    erase the page's original text from the canvas with nothing
        //    replacing it.
        if (!builtPagesRef.current.has(currentPage)) {
          builtPagesRef.current.add(currentPage);
          const existingBlocks = blocksRef.current[currentPage] ?? [];
          const managesOriginal = existingBlocks.some((b) => b.origin === 'original' || b.covers.length > 0);
          if (assignable.length > 0 && !managesOriginal) {
            const lines = groupItemsIntoLines(assignable);
            const paras = mergeLinesIntoParagraphs(lines, Wpt, Hpt);
            const blocks: NotepadBlock[] = paras.map((p) => ({
              id: makeObjId(),
              page: currentPage,
              x: p.xPt,
              y: p.yPt,
              width: p.widthPt,
              fontSize: p.fontSize,
              fontId: p.fontId,
              color: '#111111',
              align: p.align,
              bold: false,
              italic: false,
              underline: false,
              lineFactor: p.lineFactor,
              html: plainTextToHtml(p.text),
              // Frozen baseline = the ORIGINAL text extent (original line
              // count × leading). If a substitute font wraps the paragraph
              // onto extra lines, the baseline still matches the original
              // document, so the block pushes its neighbours instead of
              // overlapping them.
              baselineHpt: Math.max(
                1,
                new Set(p.items.map((it) => it.baselineTopF)).size * p.fontSize * p.lineFactor,
              ),
              covers: p.items.map((it) => ({
                x: Math.max(0, it.leftPt - 1),
                y: Math.max(0, it.topF * Hpt - 1),
                w: it.widthPt + 2,
                h: it.hF * Hpt + 2,
                color: sampleCoverColor(it.leftF, it.topF, it.wF, it.hF),
              })),
              origin: 'original' as const,
            }));
            // MERGE — user blocks already on this page (e.g. a reflow
            // continuation that arrived before this first visit) survive
            // alongside the freshly imported original text.
            blocksRef.current = { ...blocksRef.current, [currentPage]: [...existingBlocks, ...blocks] };
            for (const b of blocks) liveHtmlRef.current.set(b.id, b.html);
            setBlocksByPage({ ...blocksRef.current });
            // Fix 4 (bug no6) — record the freshly imported text layer as its
            // own history snapshot. Without this, the stack only held the
            // pre-import empty document, so undoing the FIRST user edit
            // (e.g. a paragraph move) wiped the whole text layer instead of
            // restoring the unmodified import.
            pushHistory();
          }
        }
        // Fix 1 — erase the original glyphs from the canvas so only graphics,
        // borders and images remain. The notepad blocks carry the text.
        // Pages whose blocks were undone away keep their original text. Only
        // VISIBLE items are covered (hidden OCR layers stay untouched).
        if (assignable.length > 0 && (blocksRef.current[currentPage]?.length ?? 0) > 0) {
          const padPt = 1.2;
          const sx = canvas.width / Wpt;
          const sy = canvas.height / Hpt;
          for (const it of assignable) {
            const x = Math.max(0, (it.leftPt - padPt) * sx);
            const y = Math.max(0, (it.topF * Hpt - padPt) * sy);
            const w = (it.widthPt + padPt * 2) * sx;
            const h = (it.hF * Hpt + padPt * 2) * sy;
            ctx.fillStyle = sampleCoverColor(it.leftF, it.topF, it.wF, it.hF);
            ctx.fillRect(x, y, w, h);
          }
        }
      } catch (err) {
        renderTaskRef.current = null;
        const msg = err instanceof Error ? err.message : String(err);
        if (!msg.toLowerCase().includes('cancel')) {
          // eslint-disable-next-line no-console -- unexpected render failure surfaces for debugging
          console.error('renderPage failed:', err);
        }
      }
    };

    const schedule = (delay: number) => {
      if (debounceT) clearTimeout(debounceT);
      debounceT = setTimeout(() => { if (!cancelled) void renderNow(); }, delay);
    };
    // Immediate for page changes / new file; tiny debounce for zoom drags.
    schedule(0);

    return () => {
      cancelled = true;
      if (debounceT) clearTimeout(debounceT);
      try { renderTaskRef.current?.cancel(); } catch { /* ignore */ }
      renderTaskRef.current = null;
    };
  }, [pdfFile, currentPage, pxPerPt, pdfReadyTick, sampleCoverColor, isItemInvisible, pageBgByPage, pushHistory, ensurePageDims, isBlankDisplayPage, pdfPageOfDisplay, resultBlobUrl]);

  // ─── Coordinate helpers ───
  const clientToPt = useCallback((clientX: number, clientY: number) => {
    const overlay = overlayRef.current;
    if (!overlay) return { x: 0, y: 0, fx: 0, fy: 0 };
    const rect = overlay.getBoundingClientRect();
    const { w, h } = baseWHRef.current;
    const fx = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const fy = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    return { x: fx * w, y: fy * h, fx, fy };
  }, []);

  // ─── Object mutation helpers ───
  // objectsRef mirrors objectsByPage so updaters read current state directly —
  // no side effects inside setState updaters (StrictMode-safe).
  const objectsRef = useRef<Record<number, EditObj[]>>({});

  const updateObjects = useCallback((updater: (prev: Record<number, EditObj[]>) => Record<number, EditObj[]>, record = true) => {
    const next = updater(objectsRef.current);
    objectsRef.current = next;
    setObjectsByPage(next);
    if (record) pushHistory();
  }, [pushHistory]);

  // ─── Selection helpers (group-aware, PowerPoint-style) ───
  const expandSelection = useCallback((ids: string[]): string[] => {
    const objs = objectsRef.current[currentPage] ?? [];
    const want = new Set(ids);
    const out = new Set<string>();
    for (const o of objs) {
      if (want.has(o.id)) {
        out.add(o.id);
        if (o.groupId) for (const q of objs) if (q.groupId === o.groupId) out.add(q.id);
      }
    }
    return [...out];
  }, [currentPage]);

  // Fix 7 (images) — when a picture, table or sticky note is selected, the
  // text layer must not keep focus: Delete/Backspace would edit TEXT
  // instead of deleting the picture, and the ribbon kept restyling the old
  // paragraph. Blur the layer, clear its selection and the focused block.
  const clearTextFocusForObjects = useCallback(() => {
    const layer = blocksLayerRef.current;
    if (layer && document.activeElement === layer) layer.blur();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && layer && layer.contains(sel.anchorNode)) sel.removeAllRanges();
    if (focusedBlockRef.current) { focusedBlockRef.current = null; setFocusedBlockId(null); }
  }, []);

  const setSelection = useCallback((ids: string[]) => {
    setSelectedIds(expandSelection(ids));
    if (ids.length > 0) clearTextFocusForObjects();
  }, [expandSelection, clearTextFocusForObjects]);

  const bumpReflow = useCallback(() => setReflowTick((t) => t + 1), []);

  // ─── Stage image layer handlers (image section only) ───
  const stageSelect = useCallback((id: string, additive: boolean) => {
    if (additive) {
      const expanded = expandSelection([id]);
      const cur = new Set(selectedIds);
      const removing = expanded.every((x) => cur.has(x));
      setSelectedIds(removing ? [...cur].filter((x) => !expanded.includes(x)) : [...new Set([...cur, ...expanded])]);
      clearTextFocusForObjects();
      return;
    }
    setSelectedIds(selectedIds.includes(id) ? selectedIds : expandSelection([id]));
    clearTextFocusForObjects();
  }, [expandSelection, selectedIds, clearTextFocusForObjects]);

  const handleStageImagesChange = useCallback((next: StageImageObj[], commit: boolean) => {
    const { w: Wpt, h: Hpt } = baseWHRef.current;
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => {
        if (o.type !== 'image') return o;
        const m = next.find((n) => n.id === o.id);
        if (!m) return o;
        return { ...o, x: m.x / Wpt, y: m.y / Hpt, w: m.w / Wpt, h: m.h / Hpt, rotation: m.rotation, opacity: m.opacity, layout: m.layout };
      }),
    }), commit);
  }, [currentPage, updateObjects]);

  const stageDuplicate = useCallback((id: string) => {
    const o = (objectsRef.current[currentPage] ?? []).find((q) => q.id === id);
    if (!o) return;
    const copy: EditObj = {
      ...o,
      id: makeObjId(),
      groupId: undefined,
      x: o.x + 0.02, y: o.y + 0.02,
      x2: o.x2 != null ? o.x2 + 0.02 : undefined,
      y2: o.y2 != null ? o.y2 + 0.02 : undefined,
      points: o.points?.map((p) => ({ x: p.x + 0.02, y: p.y + 0.02 })),
    };
    updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), copy] }));
    setSelectedIds([copy.id]);
  }, [currentPage, updateObjects]);

  const stageDelete = useCallback((id: string) => {
    updateObjects((prev) => ({ ...prev, [currentPage]: (prev[currentPage] ?? []).filter((q) => q.id !== id) }));
    setSelectedIds((cur) => cur.filter((q) => q !== id));
  }, [currentPage, updateObjects]);

  // Bounding box of an object in pt space (for marquee select + floating toolbar)
  const objBBoxPt = useCallback((o: EditObj): { x: number; y: number; w: number; h: number } => {
    const { w: W, h: H } = baseWHRef.current;
    if (o.type === 'line' && o.x2 != null && o.y2 != null) {
      return { x: Math.min(o.x, o.x2) * W, y: Math.min(o.y, o.y2) * H, w: Math.abs(o.x2 - o.x) * W, h: Math.abs(o.y2 - o.y) * H };
    }
    if (o.type === 'ink' && o.points && o.points.length) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const p of o.points) {
        minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y);
      }
      return { x: minX * W, y: minY * H, w: (maxX - minX) * W, h: (maxY - minY) * H };
    }
    return { x: o.x * W, y: o.y * H + (o.displayDy ?? 0), w: (o.w ?? 0) * W, h: (o.h ?? 0) * H };
  }, []);

  // ─── Hit testing (pt space, topmost last-drawn first) ───
  const hitTest = useCallback((px: number, py: number): EditObj | null => {
    const objs = objectsByPage[currentPage] ?? [];
    const { w, h } = baseWHRef.current;
    const tol = 6 / pxPerPt; // 6px tolerance in pt
    for (let i = objs.length - 1; i >= 0; i--) {
      const o = objs[i];
      if (o.type === 'image') continue; // images are handled by StageImageLayer
      if (o.type === 'line' && o.x2 != null && o.y2 != null) {
        const x1 = o.x * w, y1 = o.y * h, x2 = o.x2 * w, y2 = o.y2 * h;
        const dx = x2 - x1, dy = y2 - y1;
        const len2 = dx * dx + dy * dy;
        const t = len2 > 0 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
        const cx = x1 + t * dx, cy = y1 + t * dy;
        const dist = Math.hypot(px - cx, py - cy);
        if (dist <= Math.max(tol, (o.strokeW ?? 2) + tol)) return o;
      } else if (o.type === 'ink' && o.points && o.points.length > 1) {
        for (let s = 1; s < o.points.length; s++) {
          const x1 = o.points[s - 1].x * w, y1 = o.points[s - 1].y * h;
          const x2 = o.points[s].x * w, y2 = o.points[s].y * h;
          const dx = x2 - x1, dy = y2 - y1;
          const len2 = dx * dx + dy * dy;
          const t = len2 > 0 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
          const cx = x1 + t * dx, cy = y1 + t * dy;
          if (Math.hypot(px - cx, py - cy) <= Math.max(tol, (o.strokeW ?? 2) + tol)) return o;
        }
      } else {
        const ow = (o.w ?? 0) * w;
        const oh = (o.h ?? 0) * h;
        const ox = o.x * w, oy = o.y * h + (o.displayDy ?? 0);
        if (px >= ox - tol && px <= ox + ow + tol && py >= oy - tol && py <= oy + oh + tol) return o;
      }
    }
    return null;
  }, [objectsByPage, currentPage, pxPerPt]);

  // ─── New notepad block at a point (Notepad-style: click anywhere, type) ───
  const addBlockAt = useCallback((fx: number, fy: number) => {
    const { w: W, h: H } = baseWHRef.current;
    const size = textStyle.size;
    const x = Math.min(Math.max(4, fx * W), Math.max(4, W - 80));
    const width = Math.max(80, W - x - 12);
    const baselineOffset = ((1.25 - 1) / 2 + 0.8) * size;
    const y = Math.min(Math.max(0, fy * H - baselineOffset), Math.max(0, H - size * 1.4));
    const b: NotepadBlock = {
      id: makeObjId(),
      page: currentPage,
      x, y, width,
      fontSize: size,
      fontId: textStyle.fontId,
      color: textStyle.color,
      align: textStyle.align,
      bold: textStyle.bold,
      italic: textStyle.italic,
      underline: textStyle.underline,
      lineFactor: 1.25,
      html: '',
      covers: [],
      origin: 'new',
      // Frozen baseline: one line at the block's own metrics. User text
      // boxes are pushed by others but NEVER push anything (the solver's
      // canPush = false via origin 'new').
      baselineHpt: Math.max(1, size * 1.25),
    };
    blocksRef.current = { ...blocksRef.current, [currentPage]: [...(blocksRef.current[currentPage] ?? []), b] };
    setBlocksByPage({ ...blocksRef.current });
    pendingFocusRef.current = b.id;
    pushHistory();
    setActiveTool('select');
  }, [currentPage, textStyle, pushHistory]);

  // ─── Pointer interactions on the overlay ───
  const onOverlayPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!pdfFile) return;
    const tEl = e.target as HTMLElement | null;
    const inBlock = !!(tEl && typeof tEl.closest === 'function' && tEl.closest('[data-notepad-block]'));
    const nativeTextTool = activeTool === 'select' || activeTool === 'text';
    if (inBlock && nativeTextTool) return; // Notepad behavior: native caret placement
    // Fix 5 (images) — presses on pictures, tables and sticky notes belong
    // to their marked layers: the page handler must never steal pointer
    // capture, clear the selection or drop a stray text block under them.
    const inStageObj = !!(tEl && typeof tEl.closest === 'function'
      && tEl.closest('[data-stage-image],[data-table-obj],[data-note-obj]'));
    if (inStageObj) return;
    if (!nativeTextTool) e.preventDefault(); // box tools never steal the caret
    // Capture must never abort the tool action: on some browsers/edge cases
    // (pointer already released, Safari touch quirks, synthetic events)
    // setPointerCapture throws NotFoundError.
    try { (e.currentTarget as HTMLDivElement).setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
    const pt = clientToPt(e.clientX, e.clientY);

    if (activeTool === 'select') {
      const hit = hitTest(pt.x, pt.y);
      if (hit) {
        if (e.shiftKey) {
          // Shift+click toggles membership (group expanded)
          const expanded = expandSelection([hit.id]);
          const cur = new Set(selectedIds);
          const removing = expanded.every((id) => cur.has(id));
          const next = removing ? [...cur].filter((id) => !expanded.includes(id)) : [...new Set([...cur, ...expanded])];
          setSelectedIds(next);
          return;
        }
        // Click (or drag) on an object: select it — plus everything it is
        // grouped with — and start moving the WHOLE selection together.
        const alreadyIn = selectedIds.includes(hit.id);
        const target = alreadyIn ? selectedIds : expandSelection([hit.id]);
        if (!alreadyIn) setSelectedIds(target);
        const origAll = (objectsRef.current[currentPage] ?? []).filter((o) => target.includes(o.id));
        dragStateRef.current = { kind: 'move', startX: pt.x, startY: pt.y, origAll, moved: false };
        setMarqueeSynced(null);
        return;
      }
      // Press on empty space: a click creates a new text block at the spot
      // (Notepad), a drag becomes a marquee multi-select of objects.
      dragStateRef.current = { kind: 'marquee', startX: pt.x, startY: pt.y, moved: false };
      // Suppress native text selection while rubber-banding objects — the host
      // is hit-testable now (Fix: cross-block selection), so a marquee drag
      // must never also drag-select paragraph text.
      try { (e.currentTarget as HTMLDivElement).dataset.marqueeDrag = '1'; } catch { /* ignore */ }
      setMarqueeSynced(null);
      return;
    }

    if (activeTool === 'text') {
      addBlockAt(pt.fx, pt.fy);
      return;
    }

    if (activeTool === 'ink') {
      dragStateRef.current = { kind: 'ink', startX: pt.x, startY: pt.y };
      setDraftSynced({
        id: 'draft', type: 'ink', page: currentPage,
        x: pt.fx, y: pt.fy,
        points: [{ x: pt.fx, y: pt.fy }],
        color: style.color, strokeW: style.strokeW,
      });
      return;
    }

    // drag-creation tools (whiteout / highlight)
    dragStateRef.current = { kind: 'create', startX: pt.x, startY: pt.y };
    setDraftSynced({
      id: 'draft',
      type: activeTool,
      page: currentPage,
      x: pt.fx, y: pt.fy,
      w: 0, h: 0,
      x2: pt.fx, y2: pt.fy,
      color: activeTool === 'highlight' ? style.color : (pageBgRef.current[currentPage] ?? '#ffffff'),
      strokeW: style.strokeW,
      opacity: activeTool === 'highlight' ? style.opacity : undefined,
    });
  }, [pdfFile, activeTool, clientToPt, hitTest, currentPage, style, addBlockAt, expandSelection, selectedIds, setMarqueeSynced, setDraftSynced]);

  const onOverlayPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const pt = clientToPt(e.clientX, e.clientY);
    const { w, h } = baseWHRef.current;
    const st = dragStateRef.current;
    if (!st) return;
    if (st.kind !== 'marquee' && st.kind !== 'resize') {
      // Track whether a press on an object ever became a real drag.
      if (Math.hypot(pt.x - st.startX, pt.y - st.startY) > 3 / pxPerPt) st.moved = true;
    }
    if (st.kind === 'marquee') {
      const moved = Math.hypot(pt.x - st.startX, pt.y - st.startY) > 5 / pxPerPt;
      st.moved = moved;
      setMarqueeSynced(moved
        ? {
            x: Math.min(st.startX, pt.x),
            y: Math.min(st.startY, pt.y),
            w: Math.abs(pt.x - st.startX),
            h: Math.abs(pt.y - st.startY),
          }
        : null);
      return;
    }
    if (st.kind === 'create' || st.kind === 'ink') {
      const d = draftRef.current;
      if (!d) return;
      let next: EditObj;
      if (d.type === 'ink') {
        next = { ...d, points: [...(d.points ?? []), { x: pt.fx, y: pt.fy }] };
      } else {
        next = {
          ...d,
          x: Math.min(st.startX / w, pt.fx),
          y: Math.min(st.startY / h, pt.fy),
          w: Math.abs(pt.fx - st.startX / w),
          h: Math.abs(pt.fy - st.startY / h),
        };
      }
      draftRef.current = next;
      setDraft(next);
    } else if (st.kind === 'move' && st.origAll && st.origAll.length) {
      // Move EVERY selected object together (group/multi-select integration)
      const dx = (pt.x - st.startX) / w;
      const dy = (pt.y - st.startY) / h;
      const byId = new Map<string, EditObj>();
      for (const o of st.origAll) {
        byId.set(o.id, o.points
          ? { ...o, points: o.points.map((p) => ({ x: p.x + dx, y: p.y + dy })), x: o.x + dx, y: o.y + dy }
          : { ...o, x: o.x + dx, y: o.y + dy, x2: o.x2 != null ? o.x2 + dx : undefined, y2: o.y2 != null ? o.y2 + dy : undefined });
      }
      updateObjects((prev) => ({
        ...prev,
        [currentPage]: (prev[currentPage] ?? []).map((q) => byId.get(q.id) ?? q),
      }), false);
    } else if (st.kind === 'resize' && st.orig) {
      const o = st.orig;
      const dx = (pt.x - st.startX) / w;
      const dy = (pt.y - st.startY) / h;
      const resized: EditObj = {
        ...o,
        w: Math.max(0.01, (o.w ?? 0) + dx),
        h: Math.max(0.01, (o.h ?? 0) + dy),
      };
      updateObjects((prev) => ({
        ...prev,
        [currentPage]: (prev[currentPage] ?? []).map((q) => (q.id === o.id ? resized : q)),
      }), false);
    }
  }, [clientToPt, currentPage, updateObjects, setMarqueeSynced, pxPerPt]);

  const commitDrag = useCallback(() => {
    const st = dragStateRef.current;
    dragStateRef.current = null;
    const d = draftRef.current;
    draftRef.current = null;
    setDraft(null);
    if (!st) return;
    const { w, h } = baseWHRef.current;
    if (st.kind === 'marquee') {
      const wrap = overlayRef.current;
      if (wrap) { try { delete wrap.dataset.marqueeDrag; } catch { /* ignore */ } }
      const m = marqueeRef.current;
      setMarqueeSynced(null);
      if (m && m.w * pxPerPt > 8 && m.h * pxPerPt > 8) {
        // Select every object intersecting the marquee rect
        const objs = objectsRef.current[currentPage] ?? [];
        const ids: string[] = [];
        for (const o of objs) {
          const b = objBBoxPt(o);
          if (b.x < m.x + m.w && b.x + b.w > m.x && b.y < m.y + m.h && b.y + b.h > m.y) ids.push(o.id);
        }
        setSelection(ids);
      } else if (selectedIds.length > 0) {
        setSelection([]);
      } else {
        // Notepad-style: click any empty spot and just start typing.
        addBlockAt(st.startX / w, st.startY / h);
      }
      return;
    }
    if (st.kind === 'create' || st.kind === 'ink') {
      if (!d) return;
      if (d.type === 'ink') {
        const pts = d.points ?? [];
        if (pts.length < 2) return;
        const committed: EditObj = { ...d, id: makeObjId(), points: pts };
        updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), committed] }));
        // Auto-select the fresh stroke (PowerPoint behavior) so Backspace/
        // Delete and the floating toolbar act on it immediately.
        setSelection([committed.id]);
        return;
      }
      const minPx = 6 / pxPerPt;
      if ((d.w ?? 0) * w < minPx && (d.h ?? 0) * h < minPx) {
        return;
      }
      const committed: EditObj = { ...d, id: makeObjId() };
      // Verified bug 9 — anchor a highlight/whiteout drawn over a text block
      // to that block: when the text reflows (image push, block growth) the
      // box follows the same dy. Requires ≥20% of the box to overlap the
      // block, so a box over graphics/empty space never anchors by accident.
      if (ENABLE_TEXT_ANCHORING && (d.type === 'highlight' || d.type === 'whiteout')) {
        const { w: Wpt, h: Hpt } = baseWHRef.current;
        const bx = (d.x ?? 0) * Wpt, by = (d.y ?? 0) * Hpt;
        const bw = (d.w ?? 0) * Wpt, bh = (d.h ?? 0) * Hpt;
        let best: NotepadBlock | null = null;
        let bestArea = 0;
        for (const bl of blocksRef.current[currentPage] ?? []) {
          if (bl.coverHolder) continue;
          const bhh = pageHeightCacheRef.current.get(bl.id)
            ?? Math.max(1, bl.baselineHpt ?? bl.fontSize * bl.lineFactor);
          const ix = Math.min(bx + bw, bl.x + bl.width) - Math.max(bx, bl.x);
          const iy = Math.min(by + bh, bl.y + bhh) - Math.max(by, bl.y);
          const area = ix > 0 && iy > 0 ? ix * iy : 0;
          if (area > bestArea) { bestArea = area; best = bl; }
        }
        if (best && bestArea > 0.2 * bw * bh) committed.anchorBlockId = best.id;
      }
      updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), committed] }));
      setSelection([committed.id]);
    } else if (st.kind === 'move' || st.kind === 'resize') {
      // Record history for the completed move/resize (state already updated without record)
      if (st.moved !== false) pushHistory();
    }
  }, [currentPage, updateObjects, pxPerPt, pushHistory, objBBoxPt, setSelection, setMarqueeSynced, selectedIds, addBlockAt]);

  const onOverlayPointerUp = useCallback(() => {
    commitDrag();
  }, [commitDrag]);

  // ─── Image placement (file picker + drop onto page) ───
  // Fix 2 (images) — center of the VISIBLE part of the page (zoom and
  // scroll aware): the default landing spot for the picker, paste and
  // one-click inserts, so a picture never lands off-screen.
  const visiblePageCenterFraction = useCallback((): { x: number; y: number } => {
    const wrap = canvasWrapRef.current;
    const overlay = overlayRef.current;
    if (!wrap || !overlay) return { x: 0.5, y: 0.4 };
    const wr = wrap.getBoundingClientRect();
    const or = overlay.getBoundingClientRect();
    if (or.width <= 0 || or.height <= 0) return { x: 0.5, y: 0.4 };
    const vx0 = Math.max(or.left, wr.left);
    const vx1 = Math.min(or.right, wr.right);
    const vy0 = Math.max(or.top, wr.top);
    const vy1 = Math.min(or.bottom, wr.bottom);
    if (vx1 <= vx0 || vy1 <= vy0) return { x: 0.5, y: 0.4 };
    const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
    return {
      x: clamp01(((vx0 + vx1) / 2 - or.left) / or.width),
      y: clamp01(((vy0 + vy1) / 2 - or.top) / or.height),
    };
  }, []);

  const placeImage = useCallback((dataUrl: string, w: number, h: number, atFrac: { x: number; y: number }) => {
    const { w: W, h: H } = baseWHRef.current;
    // Fix 1 (images) — the default rect fits within 40% of the page width
    // AND 50% of its height, never smaller than ~28 pt, and is clamped
    // FULLY inside the page (a tall phone photo can no longer run off it).
    const rect = defaultImageRect(w, h, W, H, atFrac.x * W, atFrac.y * H);
    const obj: EditObj = {
      id: makeObjId(), type: 'image', page: currentPage,
      x: rect.x / W,
      y: rect.y / H,
      w: rect.w / W, h: rect.h / H,
      color: '#111111', imageSrc: dataUrl,
      rotation: 0, opacity: 1,
      // Fix 9 (images) — the default reflow mode comes from the tool's
      // branding option (default "smart"): text wraps beside the picture
      // when enough width stays free, otherwise it moves below it. Stamp
      // and signature tools can opt into "float".
      layout: defaultImageLayout,
    };
    updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), obj] }));
    setSelection([obj.id]);
    setActiveTool('select');
    setError(null);
  }, [currentPage, updateObjects, setSelection, defaultImageLayout]);

  useEffect(() => {
    const isTextSurface = (t: EventTarget | null): boolean => {
      const el = t as HTMLElement | null;
      return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable === true);
    };
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type === 'application/pdf') {
          const file = items[i].getAsFile();
          if (file) { loadPdf(file); e.preventDefault(); break; }
        }
      }
      // Fix 4 (images) — pasting an image places it on the page. NEVER
      // hijacks text pastes: text-entry surfaces are skipped, and a
      // clipboard that also carries text/html is treated as a text copy,
      // not a picture.
      if (!pdfFileRef.current || isTextSurface(e.target)) return;
      const types = Array.from(items, (it) => it.type);
      if (types.includes('text/plain') || types.includes('text/html')) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            void (async () => {
              const norm = await normalizeImageFile(file);
              if (!norm) { setError('Could not read that image file.'); return; }
              placeImage(norm.dataUrl, norm.w, norm.h, visiblePageCenterFraction());
            })();
          }
          break;
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadPdf, placeImage, visiblePageCenterFraction]);

  // Web fonts finish loading AFTER the first solve: their real metrics
  // change text heights, so the measurement cache is invalidated and the
  // page re-solved once fonts settle. A timeout fallback guarantees a hung
  // font can never freeze layout updates.
  useEffect(() => {
    if (!pdfFile) return;
    let cancelled = false;
    let done = false;
    const finish = () => {
      if (cancelled || done) return;
      done = true;
      measureCacheRef.current.clear();
      scheduleResolve();
    };
    const timer = setTimeout(finish, 3000);
    document.fonts?.ready.then(finish).catch(() => finish());
    return () => { cancelled = true; clearTimeout(timer); };
  }, [pdfFile, scheduleResolve]);

    const handleImageChosen = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please pick an image file (PNG, JPG, WebP, GIF).');
      return;
    }
    void (async () => {
      const norm = await normalizeImageFile(file);
      if (!norm) { setError('Could not read that image file.'); return; }
      // Fix 2 (images) — no click point recorded → the center of the
      // VISIBLE part of the page (zoom/scroll aware), never a fixed spot.
      const at = pendingImageClickRef.current ?? visiblePageCenterFraction();
      pendingImageClickRef.current = null;
      placeImage(norm.dataUrl, norm.w, norm.h, at);
    })();
  }, [placeImage, visiblePageCenterFraction]);

  const handleCanvasFileDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setImageDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) { loadPdf(file); return; }
      setError('Drop an image file (PNG, JPG, WebP, GIF) to place it on the page.');
      return;
    }
    const wrap = overlayRef.current;
    void (async () => {
      const norm = await normalizeImageFile(file);
      if (!norm) { setError('Could not read that image file.'); return; }
      let at = { x: 0.5, y: 0.5 };
      if (wrap) {
        const rect = wrap.getBoundingClientRect();
        at = {
          x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
          y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
        };
      }
      placeImage(norm.dataUrl, norm.w, norm.h, at);
    })();
  }, [placeImage, loadPdf]);

  // ─── Notepad block DOM layer ──────────────────────────────────────────────
  // The blocks are created and styled imperatively (never via React children)
  // so typing, caret position and selection are NEVER disturbed by re-renders.
  // React only decides WHICH blocks exist and what their box/font style is;
  // every displayed POSITION comes from the one derived-layout solve.
  useEffect(() => {
    const layer = blocksLayerRef.current;
    if (!layer || !pdfFile) return;
    const ppt = pxPerPt;
    const pageBlocks = blocksRef.current[currentPage] ?? [];
    const live = new Set<string>();

    for (const b of pageBlocks) {
      // Invisible cover holders (page-break leftovers) own whiteout covers
      // but never render and never receive presses (Fix 6).
      if (b.coverHolder && !b.html) continue;
      live.add(b.id);
      let el = blockElsRef.current.get(b.id);
      if (el && !el.isConnected) {
        // Workspace remount (Save result card → Keep editing): React
        // detached the old DOM but this map still points at it — treat the
        // stale element as new so it is re-created on the live layer.
        el = undefined;
      }
      if (!el) {
        el = document.createElement('div');
        el.className = 'notepad-block';
        // Editability is inherited from the single contenteditable LAYER (one
        // editing host for the whole page — see Fix 3 notes below).
        el.spellcheck = false;
        el.dataset.notepadBlock = '1';
        el.dataset.blockId = b.id;
        el.setAttribute('role', 'textbox');
        el.setAttribute('aria-multiline', 'true');
        el.setAttribute('aria-label', 'Editable paragraph');
        const html = liveHtmlRef.current.get(b.id) ?? b.html;
        el.innerHTML = html;
        // Fix 5 — store the browser's NORMALIZED html immediately. Blocks
        // were created with raw html but compared against the browser's
        // normalized markup, so the DOM was reset whenever this effect
        // re-ran (a Bold click lost the caret and the selection).
        liveHtmlRef.current.set(b.id, el.innerHTML);
        // Style FIRST (the first paint must already carry the final font).
        styleBlockElement(el, b, reflowOffsetsRef.current.get(b.id), ppt);
        layer.appendChild(el);
        blockElsRef.current.set(b.id, el);
      } else {
        // Resync content only when the DOM diverges from the live record
        // (undo/redo or page switch) — never while the user is typing.
        const want = liveHtmlRef.current.get(b.id) ?? b.html;
        if (el.innerHTML !== want) {
          el.innerHTML = want;
          liveHtmlRef.current.set(b.id, el.innerHTML);
        }
      }
      styleBlockElement(el, b, reflowOffsetsRef.current.get(b.id), ppt);
    }
    // Remove elements of blocks that no longer exist (undo / page switch).
    // Live html is intentionally KEPT — a page switch must never discard
    // text that has not been flushed yet.
    for (const [id, el] of [...blockElsRef.current]) {
      if (!live.has(id)) {
        el.remove();
        blockElsRef.current.delete(id);
      }
    }
    // ONE deterministic solve for the whole page (same function the export
    // uses): measured heights + natural geometry + obstacle rects →
    // additive offsets. Replaces the resize-observer cascade AND the
    // per-frame overlap settle — neither mutated stored positions anymore,
    // so nothing can drift.
    resolveNow();
    // Focus freshly created blocks (and drop pending Insert text into them).
    requestAnimationFrame(() => {
      const pf = pendingFocusRef.current;
      if (pf) {
        pendingFocusRef.current = null;
        const el = blockElsRef.current.get(pf);
        if (el) {
          // Single editing host: focus the LAYER, place the caret in the block.
          blocksLayerRef.current?.focus({ preventScroll: true });
          placeCaretEnd(el);
          // Insert + menu items (Date / Equation) with no focused block:
          // drop the text once the fresh block has the caret.
          const ins = pendingInsertRef.current;
          if (ins) {
            pendingInsertRef.current = null;
            document.execCommand('insertText', false, ins);
            liveHtmlRef.current.set(pf, el.innerHTML);
            if ((el.textContent ?? '').trim()) everTextRef.current.add(pf);
            scheduleFlush(60);
          }
        }
      }
    });
  }, [blocksByPage, currentPage, pxPerPt, pdfFile, scheduleFlush, resolveNow, objectsByPage, reflowTick, resultBlobUrl]);

  // ─── Notepad formatting: highlight (inline <mark>), bullets, links ────────

  // Fix 5 — the highlight is an inline <mark> INSIDE the paragraph text, so
  // it wraps across lines, moves on Enter, and deletes cleanly with Backspace.
  const applyMarkToSelection = useCallback((color: string) => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    const layer = blocksLayerRef.current;
    if (!layer) return;
    // Touched blocks: the start block, the end block, and every block between
    // them in layer order (a cross-paragraph drag selection spans several).
    const startBlock = blockElOf(range.startContainer);
    const endBlock = blockElOf(range.endContainer);
    if (!startBlock || !endBlock) return;
    const allBlocks = Array.from(layer.querySelectorAll('[data-notepad-block]')) as HTMLElement[];
    const si = allBlocks.indexOf(startBlock);
    const ei = allBlocks.indexOf(endBlock);
    if (si < 0 || ei < 0) return;
    const [lo, hi] = si <= ei ? [si, ei] : [ei, si];
    let any = false;
    for (let i = lo; i <= hi; i++) {
      const el = allBlocks[i];
      if (!el) continue;
      // The portion of the selection inside THIS block.
      const sub = document.createRange();
      if (el.contains(range.startContainer)) sub.setStart(range.startContainer, range.startOffset);
      else sub.selectNodeContents(el);
      if (el.contains(range.endContainer)) sub.setEnd(range.endContainer, range.endOffset);
      else sub.selectNodeContents(el);
      if (sub.collapsed) continue;
      const markOf = (n: Node | null): HTMLElement | null => {
        const base = n && n.nodeType === Node.TEXT_NODE ? n.parentElement : (n as HTMLElement | null);
        return base && base !== el ? (base.closest('mark') as HTMLElement | null) : null;
      };
      const mStart = markOf(sub.startContainer);
      const mEnd = markOf(sub.endContainer);
      if (mStart && mStart === mEnd && cssColorToHex(mStart.style.backgroundColor, '') === color) {
        // Toggle off: unwrap the existing mark.
        const parent = mStart.parentNode;
        if (parent) {
          while (mStart.firstChild) parent.insertBefore(mStart.firstChild, mStart);
          parent.removeChild(mStart);
          el.normalize();
        }
      } else {
        const frag = sub.extractContents();
        const mark = document.createElement('mark');
        mark.style.backgroundColor = color;
        mark.style.color = 'inherit';
        mark.appendChild(frag);
        sub.insertNode(mark);
        el.normalize();
      }
      const bid = el.dataset.blockId;
      if (!bid) continue;
      if (el.textContent && el.textContent.trim()) everTextRef.current.add(bid);
      liveHtmlRef.current.set(bid, el.innerHTML);
      any = true;
    }
    if (!any) return;
    // Collapse the caret after the last wrapped mark (Word behavior).
    try {
      const marks = Array.from(layer.querySelectorAll('mark'));
      const last = marks[marks.length - 1];
      if (last) {
        const after = document.createRange();
        after.setStartAfter(last);
        after.collapse(true);
        sel.removeAllRanges();
        sel.addRange(after);
      }
    } catch { /* ignore */ }
    scheduleFlush(60);
  }, [scheduleFlush]);

  // Fix 5 — Text Color applies to the EXACT selected range (a colored
  // <span> wrapping only the highlighted words) when a selection exists
  // inside the focused block, and to the whole block otherwise. Toggling
  // the same color on already-colored text removes it (Word behavior).
  const applyColorToSelection = useCallback((color: string) => {
    const sel = window.getSelection();
    const layer = blocksLayerRef.current;
    const range = sel && sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
    // No live selection (or it lives outside the editable layer): set the
    // default for new text blocks.
    if (!sel || !layer || !range || sel.isCollapsed) {
      setTextStyle((s) => ({ ...s, color }));
      return;
    }
    const startBlock = blockElOf(range.startContainer);
    const endBlock = blockElOf(range.endContainer);
    if (!startBlock || !endBlock) {
      setTextStyle((s) => ({ ...s, color }));
      return;
    }
    // Fix 3 — the selection may span MULTIPLE paragraphs: the color applies
    // to every touched block's exact portion (Word behavior).
    const allBlocks = Array.from(layer.querySelectorAll('[data-notepad-block]')) as HTMLElement[];
    const si = allBlocks.indexOf(startBlock);
    const ei = allBlocks.indexOf(endBlock);
    if (si < 0 || ei < 0) {
      setTextStyle((s) => ({ ...s, color }));
      return;
    }
    const [lo, hi] = si <= ei ? [si, ei] : [ei, si];
    let any = false;
    for (let i = lo; i <= hi; i++) {
      const el = allBlocks[i];
      if (!el) continue;
      // The portion of the selection inside THIS block.
      const sub = document.createRange();
      if (el.contains(range.startContainer)) sub.setStart(range.startContainer, range.startOffset);
      else sub.selectNodeContents(el);
      if (el.contains(range.endContainer)) sub.setEnd(range.endContainer, range.endOffset);
      else sub.selectNodeContents(el);
      if (sub.collapsed) continue;
      const spanOf = (n: Node | null): HTMLElement | null => {
        const base = n && n.nodeType === Node.TEXT_NODE ? n.parentElement : (n as HTMLElement | null);
        return base && base !== el ? (base.closest('span') as HTMLElement | null) : null;
      };
      const sStart = spanOf(sub.startContainer);
      const sEnd = spanOf(sub.endContainer);
      if (sStart && sStart === sEnd && cssColorToHex(sStart.style.color, '') === color) {
        // Toggle off: unwrap the existing colored span.
        const parent = sStart.parentNode;
        if (parent) {
          while (sStart.firstChild) parent.insertBefore(sStart.firstChild, sStart);
          parent.removeChild(sStart);
          el.normalize();
        }
      } else {
        const frag = sub.extractContents();
        const span = document.createElement('span');
        span.style.color = color;
        span.appendChild(frag);
        sub.insertNode(span);
        el.normalize();
      }
      const bid = el.dataset.blockId;
      if (!bid) continue;
      if (el.textContent && el.textContent.trim()) everTextRef.current.add(bid);
      liveHtmlRef.current.set(bid, el.innerHTML);
      any = true;
    }
    if (!any) return;
    // Collapse the caret after the last colored span (Word behavior).
    try {
      const spans = Array.from(layer.querySelectorAll('span'));
      const last = spans[spans.length - 1];
      if (last) {
        const after = document.createRange();
        after.setStartAfter(last);
        after.collapse(true);
        sel.removeAllRanges();
        sel.addRange(after);
      }
    } catch { /* ignore */ }
    scheduleFlush(60);
  }, [scheduleFlush]);

  // Fix 7 — apply one of the six bullet/list styles to the focused block's
  // lines (disc / circle / square / check / arrow / numbered), or remove the
  // list markers entirely. Clicking the SAME style again toggles it off.
  const applyBulletStyle = useCallback((styleId: BulletStyleId | null) => {
    const id = focusedBlockRef.current;
    const el = id ? blockElsRef.current.get(id) : null;
    if (!id || !el) return;
    const text = segmentsToPlainText(collectBlockSegments(el));
    const html = plainTextToHtml(toggleBulletListLines(text, styleId));
    el.innerHTML = html;
    if (el.textContent && el.textContent.trim()) everTextRef.current.add(id);
    liveHtmlRef.current.set(id, html);
    flushBlocks();
    setOpenMenu(null);
  }, [flushBlocks]);

  const applyLinkToBlock = useCallback(async () => {
    const id = focusedBlockRef.current;
    const b = id ? findBlockById(id) : null;
    if (!b || !id) return;
    // Toggle: clicking Link on already-linked text removes the link.
    if (b.link) { setBlockProps(id, { link: undefined }); return; }
    let url: string | null = null;
    try {
      const clip = await navigator.clipboard?.readText?.();
      if (clip && looksLikeUrl(clip)) url = normalizeUrl(clip);
    } catch { /* clipboard blocked → fall through to the prompt */ }
    if (!url) {
      const answer = window.prompt('Paste the link for this text (e.g. https://example.com):', 'https://');
      if (answer === null) return; // cancelled
      url = normalizeUrl(answer);
    }
    if (!url) return;
    setBlockProps(id, { link: url });
  }, [findBlockById, setBlockProps]);

  // ─── More Text menu (Aa): case ops + strikethrough + sub/sup ─────────────

  // Runs an inline text command against the focused block's selection and
  // syncs the live DOM state (same flow as highlight/bullets).
  const runInlineTextCmd = useCallback((fn: () => boolean) => {
    const id = focusedBlockRef.current;
    const el = id ? blockElsRef.current.get(id) : null;
    if (!el || !id) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    if (!el.contains(sel.getRangeAt(0).commonAncestorContainer)) return;
    if (fn()) {
      el.normalize();
      if ((el.textContent ?? '').trim()) everTextRef.current.add(id);
      liveHtmlRef.current.set(id, el.innerHTML);
      scheduleFlush(60);
    }
  }, [scheduleFlush]);

  const selectionCase = useCallback((mode: 'lower' | 'upper' | 'cap') => {
    runInlineTextCmd(() => transformSelectionCase(mode));
  }, [runInlineTextCmd]);

  const selectionStrike = useCallback(() => {
    runInlineTextCmd(() => toggleInlineWrap('del'));
  }, [runInlineTextCmd]);

  const selectionScript = useCallback((kind: 'sub' | 'sup') => {
    runInlineTextCmd(() => toggleInlineWrap(kind));
  }, [runInlineTextCmd]);

  // ─── Align menu: alignment + outdent/indent ────────────────────────────────

  const setBlockAlign = useCallback((a: 'left' | 'center' | 'right' | 'justify') => {
    const bid = focusedBlockRef.current;
    if (bid) {
      const b = findBlockById(bid);
      if (b) { setBlockProps(bid, { align: a }); return; }
    }
    // No focused paragraph: set the default for new text blocks.
    setTextStyle((s) => ({ ...s, align: a }));
  }, [findBlockById, setBlockProps]);

  const adjustBlockIndent = useCallback((delta: number) => {
    const bid = focusedBlockRef.current;
    if (!bid) return;
    const b = findBlockById(bid);
    if (!b) return;
    const cur = b.indentPt ?? 0;
    const next = Math.max(0, Math.min(240, cur + delta));
    if (next === cur) return;
    setBlockProps(bid, { indentPt: next });
  }, [findBlockById, setBlockProps]);

  // ─── Insert + menu ─────────────────────────────────────────────────────────

  // Insert plain text at the caret of the focused block (Date / Equation).
  const insertTextAtCaret = useCallback((text: string) => {
    const id = focusedBlockRef.current;
    const el = id ? blockElsRef.current.get(id) : null;
    if (el && id) {
      blocksLayerRef.current?.focus({ preventScroll: true });
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || !el.contains(sel.getRangeAt(0).commonAncestorContainer)) {
        placeCaretEnd(el);
      }
      document.execCommand('insertText', false, text);
      if ((el.textContent ?? '').trim()) everTextRef.current.add(id);
      liveHtmlRef.current.set(id, el.innerHTML);
      scheduleFlush(60);
      return;
    }
    // No focused paragraph: create one and drop the text in when it appears.
    pendingInsertRef.current = text;
    addBlockAt(0.25, 0.4);
  }, [addBlockAt, scheduleFlush]);

  const insertHorizontalRule = useCallback(() => {
    const { w: W, h: H } = baseWHRef.current;
    const bid = focusedBlockRef.current;
    const b = bid ? findBlockById(bid) : null;
    const hPt = b ? measuredBlockHpt(b) : 0;
    const yPt = b ? Math.min(H - 24, b.y + hPt + 8) : H * 0.45;
    // NO stored-y pushes: the divider is a push obstacle in the derived
    // layout solve, so blocks below it slide down deterministically (and
    // undo restores their exact stored positions).
    const hr: EditObj = {
      id: makeObjId(), type: 'line', page: currentPage,
      x: 36 / W, y: yPt / H, x2: (W - 36) / W, y2: yPt / H,
      color: '#94a3b8', strokeW: 1,
    };
    updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), hr] }));
    setSelection([hr.id]);
    setOpenMenu(null);
  }, [currentPage, findBlockById, setSelection, updateObjects, measuredBlockHpt]);

  const insertPageBreak = useCallback(() => {
    flushBlocks();
    const { h: H } = baseWHRef.current;
    const cur = currentPageRef.current;
    const nextPage = cur + 1;
    const bid = focusedBlockRef.current;
    const focused = bid ? findBlockById(bid) : null;

    // Split the focused paragraph at the caret when the caret sits mid-block;
    // the lines from the caret down become the new page's first paragraph.
    let splitHtml: string | null = null;
    let breakY: number;
    if (focused) {
      const el = blockElsRef.current.get(focused.id);
      const hPt = measuredBlockHpt(focused);
      breakY = focused.y + hPt;
      if (el) {
        const sel = window.getSelection();
        const line = sel && sel.rangeCount > 0 ? caretLineInfo(el) : null;
        if (sel && sel.rangeCount > 0 && line && el.contains(line.el)) {
          try {
            const rg = sel.getRangeAt(0);
            const pre = document.createRange();
            pre.setStart(line.el, 0);
            pre.setEnd(rg.startContainer, rg.startOffset);
            const lineIdx = (pre.toString().match(/\n/g) ?? []).length;
            const lines = segmentsToPlainText(collectBlockSegments(el)).split('\n');
            if (lineIdx > 0 && lineIdx < lines.length) {
              const top = lines.slice(0, lineIdx).join('\n');
              const bottom = lines.slice(lineIdx).join('\n');
              if (top.trim() && bottom.trim()) {
                el.innerHTML = plainTextToHtml(top);
                liveHtmlRef.current.set(focused.id, el.innerHTML);
                splitHtml = plainTextToHtml(bottom);
              }
            }
          } catch { /* fall back to a clean block-level split */ }
        }
      }
    } else {
      breakY = H / 2;
    }

    // Fix 6 — shift EVERY page-keyed structure on a break: the records
    // (blocks and objects WITH their page fields), the inserted-page marks
    // and the per-page background colors. Later breaks shift earlier marks.
    // The shift math lives in ONE tested pure module (doc-stage) so no
    // page-keyed record can ever be forgotten again.
    blocksRef.current = shiftPageRecords(blocksRef.current, cur);
    objectsRef.current = shiftPageRecords(objectsRef.current, cur);
    insertedPagesRef.current = shiftPageSet(insertedPagesRef.current, cur);
    setInsertedPageCount(insertedPagesRef.current.size);
    pageBgRef.current = shiftPageStringRecord(pageBgRef.current, cur);
    setPageBgByPage({ ...pageBgRef.current });
    // Shift the built-page marks with their content: a real page that moved
    // from D to D+1 keeps its import mark, and the fresh blank page stays
    // unmarked. Without this, visiting a moved page re-imported the ORIGINAL
    // text over the user's edited blocks (silent data loss).
    const shiftedBuilt = new Set<number>();
    for (const p of builtPagesRef.current) shiftedBuilt.add(p > cur ? p + 1 : p);
    builtPagesRef.current = shiftedBuilt;

    // Move blocks below the break onto the new page (y relative to the
    // top). A block that carries whiteout covers leaves an INVISIBLE,
    // NON-CLICKABLE cover holder behind on the old page, so the original
    // glyphs stay erased there — moving the covers with the block used to
    // resurrect the original text on the old page AND duplicate it in the
    // saved PDF (Fix 6).
    const kept: NotepadBlock[] = [];
    const moved: NotepadBlock[] = [];
    for (const b of blocksRef.current[cur] ?? []) {
      if (b.y >= breakY - 0.5) {
        moved.push({ ...b, page: nextPage, y: Math.max(8, b.y - breakY + 36) });
        if (!b.coverHolder && b.covers.length > 0) {
          kept.push({
            id: makeObjId(), page: cur, x: b.x, y: b.y, width: b.width,
            fontSize: b.fontSize, fontId: b.fontId, color: b.color,
            align: 'left', bold: false, italic: false, underline: false,
            lineFactor: b.lineFactor, html: '', covers: b.covers,
            origin: 'new', coverHolder: true, baselineHpt: 0,
          });
          b.covers = [];
        }
      } else kept.push(b);
    }
    if (splitHtml && focused) {
      moved.unshift({ ...focused, id: makeObjId(), page: nextPage, y: 36, html: splitHtml, covers: [], origin: 'new' });
    }
    blocksRef.current = { ...blocksRef.current, [cur]: kept, [nextPage]: [...(blocksRef.current[nextPage] ?? []), ...moved] };

    const keptO: EditObj[] = [];
    const movedO: EditObj[] = [];
    for (const o of objectsRef.current[cur] ?? []) {
      const oy = o.y * H;
      if (oy >= breakY - 0.5) {
        movedO.push({
          ...o,
          page: nextPage,
          y: Math.max(0.01, (oy - breakY + 36) / H),
          points: o.points?.map((p) => ({ ...p, y: Math.max(0.0001, (p.y * H - breakY + 36) / H) })),
        });
      } else keptO.push(o);
    }
    objectsRef.current = { ...objectsRef.current, [cur]: keptO, [nextPage]: [...(objectsRef.current[nextPage] ?? []), ...movedO] };

    // (the new blank mark was added by shiftPageSet above — counting it here
    // would double-count the page)
    setObjectsByPage({ ...objectsRef.current });
    setBlocksByPage({ ...blocksRef.current });
    setSelectedIds([]);
    setFocusedBlockId(null);
    focusedBlockRef.current = null;
    setOpenMenu(null);
    pushHistory();
    setCurrentPage(nextPage);
  }, [findBlockById, flushBlocks, pushHistory, measuredBlockHpt]);

  // ─── Overflow auto-reflow (verified bugs 6 + 10) ─────────────────────────
  // A pasted 5,000-character paragraph is ONE block: it cannot fit a page,
  // the solver can only flag it, and the export used to clip it silently.
  // The banner offers "Reflow automatically": the over-tall block is split
  // at a visual-line boundary (same inline styling, zero characters lost)
  // into a head that fits plus a continuation block on the next page, and
  // the loop repeats until every block fits. All page-keyed records shift
  // through the same tested helpers the Page Break uses.

  // Append a blank display page AFTER `pageNo` (everything after it shifts
  // down one page — identical to a Page Break, minus the content move).
  const appendBlankPageAfter = useCallback((pageNo: number) => {
    blocksRef.current = shiftPageRecords(blocksRef.current, pageNo);
    objectsRef.current = shiftPageRecords(objectsRef.current, pageNo);
    insertedPagesRef.current = shiftPageSet(insertedPagesRef.current, pageNo);
    setInsertedPageCount(insertedPagesRef.current.size);
    pageBgRef.current = shiftPageStringRecord(pageBgRef.current, pageNo);
    setPageBgByPage({ ...pageBgRef.current });
    const shiftedBuilt = new Set<number>();
    for (const p of builtPagesRef.current) shiftedBuilt.add(p > pageNo ? p + 1 : p);
    builtPagesRef.current = shiftedBuilt;
  }, []);

  const splitOverflowingBlock = useCallback((blockId: string): number => {
    const b = findBlockById(blockId);
    if (!b || b.coverHolder) return 0;
    const { h: Hpt } = baseWHRef.current;
    const dy = reflowOffsetsRef.current.get(blockId)?.dy ?? 0;
    // Space from the block's PUSHED top edge down to the export overflow
    // line — the same `pageH - 4` rule the banner detection uses. At least
    // one line always stays in the head so a page never ends up empty.
    const lineH = b.fontSize * Math.max(1, b.lineFactor);
    const usable = Math.max(lineH, (Hpt - 4) - (b.y + dy));
    const wrapWidth = Math.max(24, b.width - (b.indentPt ?? 0));
    const html = liveHtmlRef.current.get(blockId) ?? b.html;
    const segs = collectBlockSegmentsFromHtml(html);
    // Browser measure — the SAME fonts and CSS the preview renders with,
    // so the split point matches what the user sees exactly (the export
    // re-wraps with its own parity measurement afterwards). The probe span
    // renders at 8× scale: at fit-to-view zooms the raw font would be a few
    // px wide and offsetWidth rounding would under-measure every token,
    // packing too many characters into the predicted head (the head kept
    // overflowing after the split).
    const K = 8;
    const host = ensureMeasureLayer();
    const fd = getFontById(b.fontId);
    const mCache = new Map<string, number>();
    const measure = (text: string, style: SegStyleKey): number => {
      const k = `${text}|${style.bold ? 1 : 0}|${style.italic ? 1 : 0}|${style.sub ? 1 : 0}|${style.sup ? 1 : 0}`;
      const hit = mCache.get(k);
      if (hit != null) return hit;
      const span = document.createElement('span');
      const fcss = getPreviewFontCss(fd, !!style.bold, !!style.italic);
      const fs = (style.sub || style.sup ? b.fontSize * 0.75 : b.fontSize) * K;
      span.style.cssText = [
        'position:absolute', 'left:0', 'top:0', 'visibility:hidden',
        'display:inline-block', 'white-space:pre', 'letter-spacing:normal',
        `font-size:${fs}px`,
        `font-family:${fcss.fontFamily}`,
        `font-weight:${fcss.fontWeight}`,
        `font-style:${fcss.fontStyle}`,
        'margin:0', 'padding:0', 'border:none',
      ].join(';');
      span.textContent = text;
      host.appendChild(span);
      const w = Math.max(0.1, span.offsetWidth / K);
      span.remove();
      mCache.set(k, w);
      return w;
    };
    // Split, then VERIFY the head with the engine's canonical measure (the
    // same off-screen div the banner and the solver use). If the predicted
    // head still measures over the budget, shrink the line budget and retry
    // — the two measurements can disagree by a couple of wrapped lines, and
    // the banner must NEVER show a block the splitter claimed to fix.
    let effUsable = usable;
    let split: ReturnType<typeof splitBlockSegmentsAtLines> = null;
    for (let attempt = 0; attempt < 8; attempt++) {
      split = splitBlockSegmentsAtLines(segs, b.fontSize, b.lineFactor, effUsable, measure, wrapWidth);
      if (!split) break;
      // Throwaway id: measureBlockHeightPt prefers the LIVE html map, and
      // the real block's live html is still the pre-split content here.
      const probe: NotepadBlock = { ...b, id: `probe:${b.id}`, html: split.headHtml };
      const headH = measureBlockHeightPt(probe, wrapWidth);
      if (headH <= usable + 0.5) break;
      // Head over budget → cut at least one more wrapped line per attempt.
      effUsable = effUsable - Math.max(1, Math.ceil((headH - usable) / (b.fontSize * Math.max(1, b.lineFactor)))) * b.fontSize * Math.max(1, b.lineFactor);
      if (effUsable < b.fontSize * Math.max(1, b.lineFactor)) { split = null; break; }
    }
    if (!split) return 0; // already fits / nothing splittable — banner stays truthful

    const storyId = b.storyId ?? makeObjId();
    // Head keeps the covers: they hide the ORIGINAL glyphs at their fixed
    // page positions, which is exactly where they must stay.
    setBlockProps(blockId, {
      html: split.headHtml,
      storyId,
      storyOrder: b.storyOrder ?? 0,
    }, false);
    liveHtmlRef.current.set(blockId, split.headHtml);

    const nextPage = b.page + 1;
    const total = Math.max(1, (numPages ?? 0) + insertedPageCount);
    if (nextPage > total) appendBlankPageAfter(b.page);

    const cont: NotepadBlock = {
      ...b,
      id: makeObjId(),
      page: nextPage,
      y: 36,
      html: split.tailHtml,
      covers: [],
      origin: 'new',
      baselineHpt: 1,
      storyId,
      storyOrder: (b.storyOrder ?? 0) + 1,
    };
    blocksRef.current = {
      ...blocksRef.current,
      [nextPage]: [...(blocksRef.current[nextPage] ?? []), cont],
    };
    liveHtmlRef.current.set(cont.id, cont.html);
    setBlocksByPage({ ...blocksRef.current });
    pushHistory();
    scheduleResolve();
    return 1;
  }, [findBlockById, ensureMeasureLayer, measureBlockHeightPt, numPages, insertedPageCount, appendBlankPageAfter, setBlockProps, pushHistory, scheduleResolve]);

  // One split per pass, re-solving in between: every pass the solver re-runs
  // on the CURRENT records, so chains of continuations each get their own
  // truthful overflow verdict. Guarded — a pathological block can never spin.
  const reflowAllOverflowed = useCallback(() => {
    let guard = 0;
    while (guard < 40) {
      guard += 1;
      resolveNow();
      const ids = [...overflowedRef.current];
      if (ids.length === 0) break;
      let any = false;
      for (const id of ids) {
        if (splitOverflowingBlock(id) > 0) { any = true; break; }
      }
      if (!any) break;
    }
    // Restore the truthful state: whatever still cannot fit re-raises the
    // banner (the export warning remains the final safety net).
    overflowedRef.current = new Set();
    setOverflowBlocks(new Set());
    resolveNow();
  }, [resolveNow, splitOverflowingBlock]);

    const insertTable = useCallback((rows: number, cols: number) => {
    const { w: W, h: H } = baseWHRef.current;
    const bid = focusedBlockRef.current;
    const b = bid ? findBlockById(bid) : null;
    const hPt = b ? measuredBlockHpt(b) : 0;
    const yPt = b ? Math.min(H - rows * 26 - 12, b.y + hPt + 10) : H * 0.35;
    const rowHpt = rows * 26;
    // NO stored-y pushes — the table pushes text through the derived
    // layout solve (deterministic, undo-exact).
    const obj: EditObj = {
      id: makeObjId(), type: 'table', page: currentPage,
      x: 36 / W, y: yPt / H,
      w: (W - 72) / W, h: rowHpt / H,
      color: '#475569',
      rows, cols,
      cells: Array.from({ length: rows * cols }, () => ''),
      cellFontSize: 10,
    };
    updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), obj] }));
    setSelection([obj.id]);
    setOpenMenu(null);
  }, [currentPage, findBlockById, setSelection, updateObjects, measuredBlockHpt]);

  const insertStickyNote = useCallback(() => {
    const { w: W, h: H } = baseWHRef.current;
    const bid = focusedBlockRef.current;
    const b = bid ? findBlockById(bid) : null;
    const hPt = b ? measuredBlockHpt(b) : 0;
    const yPt = b ? Math.min(H - 130, b.y + hPt + 12) : 48;
    const obj: EditObj = {
      id: makeObjId(), type: 'note', page: currentPage,
      x: Math.max(4, (W - 174) / W), y: yPt / H,
      w: 150 / W, h: 110 / H,
      color: '#fde047', text: '', collapsed: false,
    };
    updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), obj] }));
    setSelection([obj.id]);
    setOpenMenu(null);
  }, [currentPage, findBlockById, setSelection, updateObjects, measuredBlockHpt]);

  const insertDate = useCallback(() => {
    const stamp = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    insertTextAtCaret(stamp);
    setOpenMenu(null);
  }, [insertTextAtCaret]);

  const insertEquationText = useCallback(() => {
    const formatted = formatEquation(eqText).trim();
    if (!formatted) return;
    insertTextAtCaret(formatted);
    setEqText('');
    setEqOpen(false);
    setOpenMenu(null);
  }, [eqText, insertTextAtCaret]);

  const insertImageOneClick = useCallback(() => {
    // Fix 3 — one click = the OS file picker / mobile gallery immediately.
    // Fix 2 (images) — the picture lands at the center of the VISIBLE part
    // of the page, even when the user is zoomed or scrolled.
    pendingImageClickRef.current = visiblePageCenterFraction();
    setOpenMenu(null);
    imageInputRef.current?.click();
  }, [visiblePageCenterFraction]);

  // Patch any object (tables / notes typing + gestures; images use their own
  // StageImageLayer path — untouched).
  const patchObject = useCallback((id: string, patch: Partial<EditObj>, commit: boolean) => {
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => (o.id === id ? { ...o, ...patch } : o)),
    }), commit);
  }, [currentPage, updateObjects]);

  const deleteObjectById = useCallback((id: string) => {
    updateObjects((prev) => ({ ...prev, [currentPage]: (prev[currentPage] ?? []).filter((q) => q.id !== id) }));
    setSelectedIds((c) => c.filter((q) => q !== id));
  }, [currentPage, updateObjects]);

  // Close the ribbon dropdown when clicking anywhere outside it.
  useEffect(() => {
    if (!openMenu) return;
    const onDocPointer = (ev: PointerEvent) => {
      const t = ev.target as HTMLElement | null;
      if (t && typeof t.closest === 'function' && t.closest('[data-ribbon-menu]')) return;
      setOpenMenu(null);
    };
    document.addEventListener('pointerdown', onDocPointer);
    return () => document.removeEventListener('pointerdown', onDocPointer);
  }, [openMenu]);

  // ─── Fix 3 — single editing host: layer-level editing listeners ───────────
  // The blocks LAYER is the page's one contenteditable root, so native drag /
  // Shift+click / double-click selection crosses paragraphs natively (this is
  // what makes "select the full description" work). All editing events are
  // handled at the layer (they bubble from the block the user is in).
  useEffect(() => {
    const layer = blocksLayerRef.current;
    if (!layer || !pdfFile) return;
    const blockOfSelection = (): { el: HTMLDivElement; id: string } | null => {
      const sel = window.getSelection();
      const anchor = sel && sel.rangeCount > 0 ? sel.getRangeAt(0).startContainer : null;
      const el = blockElOf(anchor);
      const id = el?.dataset.blockId ?? '';
      return el && id ? { el, id } : null;
    };
    const syncAllLive = () => {
      for (const [id, el] of blockElsRef.current) {
        if (!el.isConnected) continue;
        liveHtmlRef.current.set(id, el.innerHTML);
        if ((el.textContent ?? '').trim()) everTextRef.current.add(id);
      }
    };
    const onInput = () => {
      // Absorb loose text nodes the browser may drop into the host root when
      // the caret lands outside every block (arrow-key overflow, edge clicks).
      for (const node of [...layer.childNodes]) {
        if (node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim()) {
          const last = layer.querySelector('[data-notepad-block]:last-of-type') as HTMLElement | null;
          if (last) last.appendChild(node);
        }
      }
      // Structural merges (Backspace/Delete across paragraphs) fuse block
      // elements — reconcile records + covers before syncing live HTML.
      reconcileMergedBlocks();
      syncAllLive();
      // One frame-throttled re-solve restyles positions; it never touches
      // content, caret or selection.
      scheduleResolve();
      scheduleFlush(700);
    };
    const onPaste = (ev: ClipboardEvent) => {
      // Word-like: paste is always plain text — foreign markup can never
      // poison the blocks or the saved PDF.
      ev.preventDefault();
      const text = ev.clipboardData?.getData('text/plain') ?? '';
      if (text) document.execCommand('insertText', false, text);
      onInput();
    };
    const onKeydown = (ev: KeyboardEvent) => {
      const kev = ev as KeyboardEvent;
      const hit = blockOfSelection();
      if (!hit) return;
      const { el, id } = hit;
      if (kev.key === 'Escape') { kev.preventDefault(); layer.blur(); return; }
      // Fix 3 companion — a NON-COLLAPSED selection spanning multiple paragraphs:
      // remove the selected text and merge the fragments (Word behavior) instead
      // of letting the native engine consume whole block elements.
      if ((kev.key === 'Delete' || kev.key === 'Backspace') && !kev.ctrlKey && !kev.metaKey && !kev.altKey && !kev.isComposing) {
        const selNow = window.getSelection();
        if (selNow && selNow.rangeCount > 0 && !selNow.isCollapsed) {
          const r0 = selNow.getRangeAt(0);
          const sb = blockElOf(r0.startContainer);
          const eb = blockElOf(r0.endContainer);
          if (sb && eb && sb !== eb && deleteCrossBlockSelection()) {
            kev.preventDefault();
            onInput();
            return;
          }
        }
      }
      // Fix 2 — Backspace at offset 0 merges this block into the previous
      // one (Word behavior): pull the lower lines up cleanly at the merge
      // junction. Plain Backspace inside text keeps native char deletion.
      if (kev.key === 'Backspace' && !kev.ctrlKey && !kev.metaKey && !kev.altKey && !kev.isComposing) {
        if (mergeBlockBackspace(el, id)) {
          kev.preventDefault();
          onInput();
          return;
        }
      }
      // Fix 2 (mirror) — Forward Delete at the block END merges the next
      // block into this one (the native structural delete can swallow text).
      if (kev.key === 'Delete' && !kev.ctrlKey && !kev.metaKey && !kev.altKey && !kev.isComposing) {
        if (mergeNextIntoBlock(el, id)) {
          kev.preventDefault();
          onInput();
          return;
        }
      }
      // Notepad bullet lists: Enter continues the list; Enter on an empty
      // bullet ends it. Line detection is caret-relative so multi-line
      // paragraphs (a single div holding \n breaks) behave correctly.
      if (kev.key === 'Enter' && !kev.shiftKey && !kev.isComposing) {
        const selNow = window.getSelection();
        if (!selNow || selNow.rangeCount === 0) return;
        const rg = selNow.getRangeAt(0);
        const line = caretLineInfo(el);
        if (!line) return;
        let currentLine = '';
        let hasPrecedingBreak = false;
        try {
          const pre = document.createRange();
          pre.setStart(line.el, 0);
          pre.setEnd(rg.startContainer, rg.startOffset);
          const preText = pre.toString();
          const brAt = preText.lastIndexOf('\n');
          currentLine = brAt >= 0 ? preText.slice(brAt + 1) : preText;
          hasPrecedingBreak = brAt >= 0;
        } catch { currentLine = line.text ?? ''; }
        const m = /^(\s*)\u2022\s?(.*)$/.exec(currentLine);
        if (!m) return;
        kev.preventDefault();
        if (!m[2].trim()) {
          // Empty bullet → end the list: erase "\u2022 " and the line break.
          const backspaceCount = 2 + (hasPrecedingBreak ? 1 : 0);
          for (let i = 0; i < backspaceCount; i++) document.execCommand('delete');
        } else {
          // pre-wrap renders the literal \n as a real line break, and the
          // segment serializer/export treat \n as a hard break — WYSIWYG.
          document.execCommand('insertText', false, '\n\u2022 ');
        }
        onInput();
        scheduleFlush(60);
      }
    };
    const onFocusIn = (ev: FocusEvent) => {
      const el = blockElOf(ev.target as Node);
      const id = el?.dataset.blockId ?? null;
      focusedBlockRef.current = id;
      setFocusedBlockId(id);
    };
    const onBlur = () => scheduleFlush(60);
    // The focused paragraph follows the caret (selection moves without refiring
    // focusin once the host is focused).
    const onSelectionChange = () => {
      const hit = blockOfSelection();
      const id = hit?.id ?? null;
      if (id && id !== focusedBlockRef.current) {
        focusedBlockRef.current = id;
        setFocusedBlockId(id);
      }
    };
    layer.addEventListener('input', onInput);
    layer.addEventListener('paste', onPaste);
    layer.addEventListener('keydown', onKeydown);
    layer.addEventListener('focusin', onFocusIn);
    layer.addEventListener('blur', onBlur);
    document.addEventListener('selectionchange', onSelectionChange);
    return () => {
      layer.removeEventListener('input', onInput);
      layer.removeEventListener('paste', onPaste);
      layer.removeEventListener('keydown', onKeydown);
      layer.removeEventListener('focusin', onFocusIn);
      layer.removeEventListener('blur', onBlur);
      document.removeEventListener('selectionchange', onSelectionChange);
    };
  }, [pdfFile, scheduleFlush, scheduleResolve, mergeBlockBackspace, mergeNextIntoBlock, deleteCrossBlockSelection, reconcileMergedBlocks, resultBlobUrl]);

  // ─── Fix 1 (bug no6) — whole-paragraph select + drag as one unit ──────────
  // Word/PowerPoint paragraph behavior layered on the single editing host:
  //   · Triple-click a paragraph → the WHOLE block's text is selected. The
  //     native triple-click only grabbed one visual line (each block renders
  //     its lines as child <div>s), so "select the entire paragraph" used to
  //     fail and only single items were selectable.
  //   · When a block's full text is selected, pressing and dragging moves the
  //     ENTIRE paragraph as one unit — live position preview, committed with
  //     history so Undo restores it. The text content is never touched.
  //   · A plain click (press + release, no drag) on a fully selected block
  //     collapses back to a caret at the click point, so normal typing and
  //     selection behave exactly as before.
  // Genuinely separate blocks keep their single-element behavior: the drag
  // moves exactly one block and never its neighbors.
  useEffect(() => {
    const layer = blocksLayerRef.current;
    if (!layer || !pdfFile) return;

    // Cross-browser caret placement at a viewport point (Chrome/Safari:
    // caretRangeFromPoint; Firefox: caretPositionFromPoint).
    const caretAtPoint = (x: number, y: number): Range | null => {
      try {
        const doc = document as Document & {
          caretRangeFromPoint?: (x: number, y: number) => Range | null;
          caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
        };
        if (doc.caretRangeFromPoint) return doc.caretRangeFromPoint(x, y);
        const pos = doc.caretPositionFromPoint?.(x, y);
        if (pos) {
          const r = document.createRange();
          r.setStart(pos.offsetNode, pos.offset);
          r.collapse(true);
          return r;
        }
      } catch { /* ignore */ }
      return null;
    };

    // TRUE when the live selection is exactly the block's entire contents.
    const blockFullySelected = (el: HTMLElement): boolean => {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return false;
      const r = sel.getRangeAt(0);
      try {
        const all = document.createRange();
        all.selectNodeContents(el);
        return all.compareBoundaryPoints(Range.START_TO_START, r) === 0
          && all.compareBoundaryPoints(Range.END_TO_END, r) === 0;
      } catch { return false; }
    };

    let tapCount = 0;
    let lastTapT = 0;
    let lastTapX = 0;
    let lastTapY = 0;
    let move: {
      id: string; el: HTMLDivElement;
      startX: number; startY: number; origX: number; origY: number;
      // Page clamp (pt): the block stays fully inside the page (Fix 9).
      minXPt: number; maxXPt: number; minYPt: number; maxYPt: number;
      ppt: number; moved: boolean; prevCursor: string;
    } | null = null;

    const detach = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
    // Belt-and-braces: a live drag must never become a native text
    // drag-and-drop of the selected paragraph.
    const onDragStart = (ev: DragEvent) => {
      if (move) ev.preventDefault();
    };
    const restoreLook = (m: NonNullable<typeof move>) => {
      m.el.style.cursor = m.prevCursor;
    };
    const onMove = (ev: PointerEvent) => {
      if (!move) return;
      const dxPx = ev.clientX - move.startX;
      const dyPx = ev.clientY - move.startY;
      if (!move.moved && Math.hypot(dxPx, dyPx) < 3) return;
      move.moved = true;
      const nx = Math.min(Math.max(move.origX + dxPx / move.ppt, move.minXPt), move.maxXPt);
      const ny = Math.min(Math.max(move.origY + dyPx / move.ppt, move.minYPt), move.maxYPt);
      move.el.style.left = `${nx * move.ppt}px`;
      move.el.style.top = `${ny * move.ppt}px`;
    };
    const onUp = (ev: PointerEvent) => {
      const m = move;
      move = null;
      detach();
      if (!m) return;
      restoreLook(m);
      if (!m.moved) {
        // Plain click on the selected paragraph → collapse to a caret at the
        // click point (the normal editing flow is preserved).
        const sel = window.getSelection();
        const r = caretAtPoint(ev.clientX, ev.clientY);
        if (r && layer.contains(r.startContainer)) {
          sel?.removeAllRanges();
          sel?.addRange(r);
        } else {
          placeCaretEnd(m.el);
        }
        return;
      }
      // Commit the move through the block record (records + history); the
      // blocks effect re-applies the exact same geometry from the record, so
      // the saved PDF matches the screen 1:1.
      const dxPt = (ev.clientX - m.startX) / m.ppt;
      const dyPt = (ev.clientY - m.startY) / m.ppt;
      // Keep the moved block fully inside the page.
      const nx = Math.min(Math.max(m.origX + dxPt, m.minXPt), m.maxXPt);
      const ny = Math.min(Math.max(m.origY + dyPt, m.minYPt), m.maxYPt);
      setBlockProps(m.id, { x: nx, y: ny });
    };
    const onCancel = () => {
      const m = move;
      move = null;
      detach();
      if (!m) return;
      restoreLook(m);
      // Restore the exact pre-drag position.
      m.el.style.left = `${m.origX * m.ppt}px`;
      m.el.style.top = `${m.origY * m.ppt}px`;
    };

    const onLayerPointerDown = (ev: PointerEvent) => {
      const tool = activeToolRef.current;
      if (tool !== 'select' && tool !== 'text') return; // box tools keep native flow
      if (move) return;
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      const el = blockElOf(ev.target as Node | null);
      if (!el) return;
      const id = el.dataset.blockId ?? '';
      if (!id) return;
      const now = performance.now();
      const chained = now - lastTapT < 500 && Math.hypot(ev.clientX - lastTapX, ev.clientY - lastTapY) < 6;
      tapCount = chained ? tapCount + 1 : 1;
      lastTapT = now;
      lastTapX = ev.clientX;
      lastTapY = ev.clientY;

      // Triple-click (and beyond) → select the WHOLE paragraph's text.
      if (tapCount >= 3 && !ev.shiftKey) {
        ev.preventDefault(); // suppress the native one-line triple-click select
        try {
          const sel = window.getSelection();
          const r = document.createRange();
          r.selectNodeContents(el);
          sel?.removeAllRanges();
          sel?.addRange(r);
        } catch { /* ignore */ }
        layer.focus({ preventScroll: true });
        focusedBlockRef.current = id;
        setFocusedBlockId(id);
        // The selecting press itself never starts a drag — releasing it
        // must leave the whole paragraph selected (no caret collapse).
        if (tapCount === 3) return;
        // tapCount >= 4: pressing again right after a triple-click keeps
        // the fresh full selection alive, so fall through to the drag
        // check below (fast users drag without waiting for the chain to
        // expire).
      }

      // Press on a fully selected paragraph → drag moves the whole block.
      // Covers a later press (tapCount === 1) AND an immediate re-press
      // right after the triple-click (tapCount >= 4).
      if (!ev.shiftKey && blockFullySelected(el)) {
        const b = findBlockById(id);
        if (!b) return;
        ev.preventDefault(); // keep the caret/selection: no collapse, no native text drag
        layer.focus({ preventScroll: true });
        focusedBlockRef.current = id;
        setFocusedBlockId(id);
        // Fix 9 — start from the DISPLAYED position (natural + layout
        // offset): starting from the stored one made the block jump by its
        // offset the moment the drag began.
        const off = reflowOffsetsRef.current.get(id);
        const { w: Wpt, h: Hpt } = baseWHRef.current;
        const hPt = pageHeightCacheRef.current.get(id) ?? b.fontSize * b.lineFactor;
        move = {
          id, el,
          startX: ev.clientX, startY: ev.clientY,
          origX: b.x + (off?.dx ?? 0),
          origY: b.y + (off?.dy ?? 0),
          minXPt: 0,
          maxXPt: Math.max(0, Wpt - Math.min(b.width, Wpt)),
          minYPt: 0,
          maxYPt: Math.max(0, Hpt - hPt),
          ppt: pxPerPtRef.current || 1,
          moved: false,
          prevCursor: el.style.cursor,
        };
        el.style.cursor = 'move';
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onCancel);
      }
    };

    layer.addEventListener('pointerdown', onLayerPointerDown);
    layer.addEventListener('dragstart', onDragStart);
    return () => {
      layer.removeEventListener('pointerdown', onLayerPointerDown);
      layer.removeEventListener('dragstart', onDragStart);
      detach();
      move = null;
    };
  }, [pdfFile, setBlockProps, findBlockById, resultBlobUrl]);

  // ─── Ribbon menu keyboard shortcuts ───────────────────────────────────────
  // All combos work INSIDE contenteditable blocks (this listener intentionally
  // does not bail on text targets) and never touch plain typing keys.
  useEffect(() => {
    if (!pdfFile) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpenMenu(null); setEqOpen(false); return; }
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const k = e.key.toLowerCase();
      // More Text menu
      if (e.altKey && !e.shiftKey && (k === '4' || e.code === 'Digit4')) { e.preventDefault(); selectionCase('lower'); return; }
      if (e.altKey && !e.shiftKey && (k === '5' || e.code === 'Digit5')) { e.preventDefault(); selectionCase('upper'); return; }
      if (e.altKey && !e.shiftKey && (k === '6' || e.code === 'Digit6')) { e.preventDefault(); selectionCase('cap'); return; }
      if (e.shiftKey && !e.altKey && k === 'x') { e.preventDefault(); selectionStrike(); return; }
      if (!e.shiftKey && !e.altKey && k === ',') { e.preventDefault(); selectionScript('sub'); return; }
      if (!e.shiftKey && !e.altKey && k === '.') { e.preventDefault(); selectionScript('sup'); return; }
      // Align menu
      if (e.altKey && !e.shiftKey && k === 'l') { e.preventDefault(); setBlockAlign('left'); return; }
      if (e.altKey && !e.shiftKey && k === 'e') { e.preventDefault(); setBlockAlign('center'); return; }
      if (e.altKey && !e.shiftKey && k === 'r') { e.preventDefault(); setBlockAlign('right'); return; }
      if (e.altKey && !e.shiftKey && k === 'j') { e.preventDefault(); setBlockAlign('justify'); return; }
      if (!e.altKey && k === '[') { e.preventDefault(); adjustBlockIndent(-24); return; }
      if (!e.altKey && k === ']') { e.preventDefault(); adjustBlockIndent(24); return; }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [pdfFile, selectionCase, selectionStrike, selectionScript, setBlockAlign, adjustBlockIndent]);

  // ─── Restyle helpers (focused block first, then selected objects) ───
  const restyleSelected = useCallback((patch: Partial<EditObj> & Partial<NotepadBlock>) => {
    // Mirror the change into the matching defaults for the next object
    const { color, strokeW, opacity, fontId, size, bold, italic, underline, align } = patch;
    if (color != null) setStyle((s) => ({ ...s, color }));
    if (strokeW != null) setStyle((s) => ({ ...s, strokeW }));
    if (opacity != null) setStyle((s) => ({ ...s, opacity }));
    if (fontId != null || size != null || bold != null || italic != null || underline != null || align != null) {
      setTextStyle((s) => ({
        ...s,
        ...(fontId != null ? { fontId } : {}),
        ...(size != null ? { size } : {}),
        ...(bold != null ? { bold } : {}),
        ...(italic != null ? { italic } : {}),
        ...(underline != null ? { underline } : {}),
        ...(align != null ? { align } : {}),
      }));
    }
    // A focused notepad block wins (Word behavior: the paragraph being edited
    // is restyled instantly). Fix 3 — when the live selection spans MULTIPLE
    // paragraphs (cross-block drag / Shift+click), the change applies to every
    // touched paragraph, so a full description can be restyled in one click.
    const touchedIds = selectionBlockIds(window.getSelection(), blocksLayerRef.current);
    const bid = focusedBlockRef.current;
    if (touchedIds.length > 1) {
      const bp: Partial<NotepadBlock> = {};
      if (color != null) bp.color = color;
      if (fontId != null) bp.fontId = fontId;
      if (size != null) bp.fontSize = size;
      if (bold != null) bp.bold = bold;
      if (italic != null) bp.italic = italic;
      if (underline != null) bp.underline = underline;
      if (align != null) bp.align = align;
      const next: Record<number, NotepadBlock[]> = {};
      let changed = false;
      for (const [k, arr] of Object.entries(blocksRef.current)) {
        next[Number(k)] = arr.map((b) => (touchedIds.includes(b.id) ? { ...b, ...bp } : b));
        if (arr.some((b) => touchedIds.includes(b.id))) changed = true;
      }
      if (changed) {
        blocksRef.current = next;
        setBlocksByPage({ ...blocksRef.current });
        pushHistory();
      }
      return;
    }
    if (bid) {
      const b = findBlockById(bid);
      if (b) {
        const bp: Partial<NotepadBlock> = {};
        if (color != null) bp.color = color;
        if (fontId != null) bp.fontId = fontId;
        if (size != null) bp.fontSize = size;
        if (bold != null) bp.bold = bold;
        if (italic != null) bp.italic = italic;
        if (underline != null) bp.underline = underline;
        if (align != null) bp.align = align;
        setBlockProps(bid, bp);
        return;
      }
    }
    if (selectedIds.length === 0) return;
    // Apply the patch to EVERY selected object so a multi-selected set of
    // shapes can be restyled in one click — instantly.
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => (selectedIds.includes(o.id) ? { ...o, ...patch } : o)),
    }), false);
    pushHistory();
  }, [selectedIds, currentPage, updateObjects, pushHistory, findBlockById, setBlockProps]);

  const duplicateSelection = useCallback(() => {
    const objs = objectsRef.current[currentPage] ?? [];
    const sel = objs.filter((o) => selectedIds.includes(o.id));
    if (sel.length === 0) return;
    const idMap = new Map<string, string>();
    for (const o of sel) idMap.set(o.id, makeObjId());
    const gidMap = new Map<string, string>();
    for (const o of sel) if (o.groupId && !gidMap.has(o.groupId)) gidMap.set(o.groupId, makeObjId());
    const copies: EditObj[] = sel.map((o) => ({
      ...o,
      id: idMap.get(o.id) ?? makeObjId(),
      groupId: o.groupId ? gidMap.get(o.groupId) : undefined,
      x: o.x + 0.02, y: o.y + 0.02,
      x2: o.x2 != null ? o.x2 + 0.02 : undefined,
      y2: o.y2 != null ? o.y2 + 0.02 : undefined,
      points: o.points?.map((p) => ({ x: p.x + 0.02, y: p.y + 0.02 })),
    }));
    updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), ...copies] }));
    setSelectedIds(copies.map((c) => c.id));
  }, [selectedIds, currentPage, updateObjects]);

  const groupSelection = useCallback(() => {
    if (selectedIds.length < 2) return;
    const gid = makeObjId();
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => (selectedIds.includes(o.id) ? { ...o, groupId: gid } : o)),
    }));
  }, [selectedIds, currentPage, updateObjects]);

  const ungroupSelection = useCallback(() => {
    const objs = objectsRef.current[currentPage] ?? [];
    const hasGroup = objs.some((o) => selectedIds.includes(o.id) && o.groupId);
    if (!hasGroup) return;
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => (selectedIds.includes(o.id) ? { ...o, groupId: undefined } : o)),
    }));
  }, [selectedIds, currentPage, updateObjects]);

  const deleteSelection = useCallback(() => {
    if (selectedIds.length === 0) return;
    const doomed = new Set<string>(selectedIds);
    updateObjects((prev) => {
      const next: Record<number, EditObj[]> = {};
      for (const [k, arr] of Object.entries(prev)) {
        next[Number(k)] = arr.filter((o) => !doomed.has(o.id));
      }
      return next;
    });
    setSelectedIds([]);
  }, [selectedIds, updateObjects]);

  // ─── Keyboard: undo/redo/delete/nudge (objects; blocks handle their own keys) ───
  const nudgeSelection = useCallback((dxPt: number, dyPt: number) => {
    if (selectedIds.length === 0) return;
    const { w, h } = baseWHRef.current;
    const byId = new Set(selectedIds);
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => (byId.has(o.id)
        ? { ...o, x: o.x + dxPt / w, y: o.y + dyPt / h, x2: o.x2 != null ? o.x2 + dxPt / w : undefined, y2: o.y2 != null ? o.y2 + dyPt / h : undefined, points: o.points?.map((p) => ({ x: p.x + dxPt / w, y: p.y + dyPt / h })) }
        : o)),
    }));
  }, [selectedIds, currentPage, updateObjects]);

  useEffect(() => {
    if (!pdfFile) return;
    const handler = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      // Fix 2 — never swallow typing keys (Backspace included) while the user
      // is editing a notepad block or any other text field: both the event
      // target AND the focused element must be text-entry surfaces to bail.
      const ae = document.activeElement as HTMLElement | null;
      const isTextEntry = (el: HTMLElement | null) => !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
      // The notepad blocks host is contenteditable, so after any interaction
      // that focuses the layer (e.g. a whole-paragraph drag, which commits
      // through the app history) this guard must NOT swallow Ctrl+Z/Ctrl+Y —
      // the app history already snapshots text edits (flushBlocks →
      // pushHistory), and native contenteditable undo would desync from it.
      const isNotepadSurface = (el: HTMLElement | null) => {
        let n: HTMLElement | null = el;
        while (n) {
          if (n === blocksLayerRef.current) return true;
          n = n.parentElement;
        }
        return false;
      };
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'y')
        && (isNotepadSurface(t) || isNotepadSurface(ae))) {
        e.preventDefault(); // own undo inside the notepad layer
        if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') undo();
        else redo();
        return;
      }
      if (isTextEntry(t) || isTextEntry(ae)) return;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      } else if (((e.ctrlKey || e.metaKey) && (e.shiftKey && e.key.toLowerCase() === 'z')) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y')) {
        e.preventDefault();
        redo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.length) {
        e.preventDefault();
        deleteSelection();
      } else if (e.key === 'ArrowLeft' && selectedIds.length) {
        e.preventDefault(); nudgeSelection(-1, 0);
      } else if (e.key === 'ArrowRight' && selectedIds.length) {
        e.preventDefault(); nudgeSelection(1, 0);
      } else if (e.key === 'ArrowUp' && selectedIds.length) {
        e.preventDefault(); nudgeSelection(0, -1);
      } else if (e.key === 'ArrowDown' && selectedIds.length) {
        e.preventDefault(); nudgeSelection(0, 1);
      } else if (e.key === 'Escape') {
        setSelectedIds([]);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [pdfFile, undo, redo, selectedIds, deleteSelection, nudgeSelection]);

  // ─── Save via pdf-lib ───
  const handleSave = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    flushBlocks();
    // Export parity — web fonts finish loading asynchronously; measuring
    // before they land would wrap text differently than the preview.
    try { await document.fonts.ready; } catch { /* ignore */ }
    const allBlocks = blocksRef.current;
    const allObjects = objectsRef.current;
    const blockCount = Object.values(allBlocks).reduce((m, arr) => m + arr.length, 0);
    const objectCount = Object.values(allObjects).reduce((m, arr) => m + arr.length, 0);
    if (blockCount === 0 && objectCount === 0) {
      setError('Add something first: click a paragraph to edit it, or pick a tool and drag on the page.');
      return;
    }
    setError(null);
    setSaveWarnings(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    try {
      const { PDFDocument, StandardFonts, rgb, PDFName, PDFArray, PDFString } = await import('pdf-lib');
      const fontkit = (await import('@pdf-lib/fontkit')).default;
      setProgressLabel('Reading file...');
      setProgress(15);
      const bytes = await pdfFile.arrayBuffer();
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      doc.registerFontkit(fontkit);
      let pages = doc.getPages();
      // Create the user-inserted blank pages (Page Break) so doc page count
      // matches the display page count, then refresh the page list.
      const inserted = [...insertedPagesRef.current].sort((a, b) => a - b);
      if (inserted.length > 0) {
        for (const disp of inserted) {
          // Fix 6 — the blank page takes its size from the page displayed
          // BEFORE it, resolved against the CURRENT document list (with two
          // breaks, a stale list pointed the second blank at the wrong
          // page's size).
          pages = doc.getPages();
          const srcPage = pages[Math.max(0, Math.min(pages.length - 1, disp - 2))];
          const s = srcPage?.getSize() ?? { width: 612, height: 792 };
          doc.insertPage(disp - 1, [s.width, s.height]);
        }
        pages = doc.getPages();
      }
      // Bottom-overflow report (export parity): blocks pushed below the
      // page bottom warn on save instead of silently clipping.
      const overflowPages = new Set<number>();
      // Embed cache for stage images: one entry per data URL per save.
      const embedCache = new Map<string, EmbedCacheEntry>();
      setProgressLabel('Drawing edits...');
      setProgress(45);

      // Font cache for this save: key = fontId|bold|italic
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const fontCache = new Map<string, any>();
      const warnings: string[] = [];
      const getFontFor = async (fontId: string, bold: boolean, italic: boolean) => {
        const fd = getFontById(fontId);
        const b = !!(fd.supportsBold && bold);
        const i = !!(fd.supportsItalic && italic);
        const key = `${fd.id}|${b ? 1 : 0}|${i ? 1 : 0}`;
        let f = fontCache.get(key);
        if (f) return f;
        const stdEnum = getStandardFontEnum(fd, b, i);
        if (stdEnum) {
          f = await doc.embedFont(StandardFonts[stdEnum]);
        } else if (fd.source === 'custom' && fd.ttfFile) {
          let ttfBytes = fontBytesCacheRef.current.get(fd.id);
          if (!ttfBytes) {
            const res = await fetch(`/fonts/${fd.ttfFile}`);
            if (!res.ok) throw new Error(`Could not load font "${fd.name}".`);
            ttfBytes = await res.arrayBuffer();
            fontBytesCacheRef.current.set(fd.id, ttfBytes);
          }
          f = await doc.embedFont(ttfBytes, { subset: true });
        } else {
          f = await doc.embedFont(StandardFonts.Helvetica);
        }
        fontCache.set(key, f);
        return f;
      };

      // Prompt B — Unicode fallback font (bundled DejaVu Sans): bullet
      // symbols (✓ ➔ ▪ ◦), math (√ ∑ π ≤ ≥ ≠ ∞), arrows, emoji and non-Latin
      // scripts crash Standard-font WinAnsi encoding. Runs that contain any
      // non-WinAnsi character are drawn/measured with this embedded font
      // instead — zero "WinAnsi cannot encode" errors, zero silent char loss.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- pdf-lib PDFFont is loosely typed across versions
      let unicodeFontPromise: Promise<any> | null = null;
      const getUnicodeFont = async () => {
        if (!unicodeFontPromise) {
          unicodeFontPromise = (async () => {
            try {
              const res = await fetch('/fonts/DejaVuSans.ttf');
              if (!res.ok) return null;
              const buf = await res.arrayBuffer();
              return await doc.embedFont(buf, { subset: true });
            } catch { return null; }
          })();
        }
        return unicodeFontPromise;
      };
      const needsUni = (t: string): boolean => sanitizeWinAnsi(t) !== t;

      // Clickable link annotation over a drawn line of text. A failing link
      // must never break the save, so everything is guarded.
      const addLinkAnnot = (
        page: (typeof pages)[number],
        rect: [number, number, number, number],
        url: string,
      ) => {
        try {
          // Fix 10 — only http, https, mailto and tel may become link
          // annotations; anything else is skipped.
          if (!SAFE_LINK_SCHEME_RE.test(url)) return;
          const [x1, y1, x2, y2] = rect;
          const annot = doc.context.obj({
            Type: 'Annot',
            Subtype: 'Link',
            Rect: [Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)],
            Border: [0, 0, 0],
            A: { S: 'URI', URI: PDFString.of(url) },
          });
          const ref = doc.context.register(annot);
          let annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
          if (!annots) {
            annots = doc.context.obj([]);
            page.node.set(PDFName.of('Annots'), annots);
          }
          annots.push(ref);
        } catch { /* ignore annotation failures */ }
      };

      const drawBlockText = async (
        page: (typeof pages)[number],
        b: NotepadBlock,
        pageWpt: number,
        pageHpt: number,
        off: SolverOffset,
      ) => {
        const html = liveHtmlRef.current.get(b.id) ?? b.html;
        const root = document.createElement('div');
        root.innerHTML = html;
        const segs: BlockSeg[] = collectBlockSegments(root);
        // Drop trailing blank lines — they are never meaningful content.
        while (segs.length > 0) {
          const last = segs[segs.length - 1];
          const trimmed = last.text.replace(/\n+$/, '');
          if (trimmed === '') segs.pop();
          else { last.text = trimmed; break; }
        }
        if (!segs.some((s) => s.text.trim())) return;
        const size = b.fontSize;
        // Effective geometry = natural block + paragraph indent + image-reflow
        // offsets (image section only — text drawing logic itself unchanged).
        const indent = b.indentPt ?? 0;
        const effX = b.x + off.dx + indent;
        const effY = b.y + off.dy;
        const effWidth = Math.max(24, b.width + off.dw - indent);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const fontMap = new Map<string, any>();
        const fontKey = (bold: boolean, italic: boolean, uni: boolean) => `${bold ? 1 : 0}|${italic ? 1 : 0}|${uni ? 1 : 0}`;
        // Save/export parity — block-level Bold/Italic are CSS on the whole
        // block: the segment collector reads a detached element and cannot
        // see them, so they must be applied to EVERY run here (measure and
        // draw alike) or the preview shows them and the saved PDF loses them.
        const effBold = (v?: boolean) => !!v || b.bold;
        const effItalic = (v?: boolean) => !!v || b.italic;
        const needed = new Set<string>();
        for (const s of segs) needed.add(fontKey(effBold(s.bold), effItalic(s.italic), needsUni(s.text)));
        // Pre-embed the Unicode fallback when ANY run needs it (lazy — saves
        // without exotic characters never fetch or embed the fallback font).
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- pdf-lib PDFFont is loosely typed across versions
        let uniFont: any = null;
        for (const k of needed) {
          if (k.endsWith('|1')) { uniFont = await getUnicodeFont(); break; }
        }
        for (const k of needed) {
          const [bv, iv, uv] = k.split('|').map((x) => x === '1');
          if (uv && uniFont) fontMap.set(k, uniFont);
          else fontMap.set(k, await getFontFor(b.fontId, bv, iv));
        }
        // Pre-embed the Helvetica fallback so per-run failures never need an
        // await inside the (synchronous) line loop.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let helvFallback: any = null;
        try { helvFallback = await getFontFor('helvetica', false, false); } catch { /* ignore */ }
        // Resolve the SAME font (and possibly stripped text) that draw uses so
        // wrapping and painting agree 1:1 for every run.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- pdf-lib PDFFont is loosely typed across versions
        const resolveRunFont = (text: string, bold: boolean, italic: boolean): { f: any; t: string } => {
          const uni = needsUni(text);
          let f = fontMap.get(fontKey(bold, italic, uni));
          let t = text;
          if (uni && !f) {
            // Unicode fallback unavailable → strip exotic chars (last resort).
            f = fontMap.get(fontKey(bold, italic, false)) ?? helvFallback;
            t = sanitizeWinAnsi(text);
          }
          return { f, t };
        };
        const measure = (text: string, st: { bold?: boolean; italic?: boolean; sub?: boolean; sup?: boolean }): number => {
          const { f, t } = resolveRunFont(text, effBold(st.bold), effItalic(st.italic));
          let w: number;
          if (!f) w = t.length * size * 0.5;
          else {
            try { w = f.widthOfTextAtSize(t, size); } catch { w = t.length * size * 0.5; }
          }
          // Subscript / superscript render at 0.75× — wrap metrics match.
          return st.sub || st.sup ? w * 0.75 : w;
        };
        const linesW = wrapSegmentsToVisualLines(segs, effWidth, measure);
        const lh = size * b.lineFactor;
        const baselineOffset = ((b.lineFactor - 1) / 2 + 0.8) * size;
        linesW.forEach((line, li) => {
          const isLastLine = li === linesW.length - 1;
          // Justify: stretch every line except the last one of the block.
          const justifyExtra = b.align === 'justify' && !isLastLine && line.runs.length > 1
            ? Math.max(0, effWidth - line.width) / (line.runs.length - 1)
            : 0;
          let x = b.align === 'center'
            ? effX + (effWidth - line.width) / 2
            : b.align === 'right'
              ? effX + effWidth - line.width
              : effX; // left + justify both start at the left edge
          const lineX0 = x;
          const baselineY = pageHpt - (effY + li * lh + baselineOffset);
          line.runs.forEach((run, ri) => {
            // Sub / sup runs render at 0.75× size with a vertical offset.
            const runSize = run.style.sub || run.style.sup ? size * 0.75 : size;
            const runBaseY = baselineY + (run.style.sup ? size * 0.33 : run.style.sub ? -size * 0.15 : 0);
            // Fix 5 — per-run text color: inline <span style="color"> wins,
            // otherwise the block's base color (exact RGB exported 1:1).
            const runColSrc = run.style.color ?? b.color;
            const rc = hexToRgb(runColSrc);
            const runCol = rgb(rc.r / 255, rc.g / 255, rc.b / 255);
            if (run.style.mark) {
              const mc = hexToRgb(run.style.mark);
              page.drawRectangle({
                x,
                y: runBaseY - runSize * 0.22,
                width: Math.max(0.5, run.width),
                height: runSize * 1.06,
                color: rgb(mc.r / 255, mc.g / 255, mc.b / 255),
                opacity: 1,
              });
            }
            const resolved = resolveRunFont(run.text, effBold(run.style.bold), effItalic(run.style.italic));
            const f = resolved.f;
            const text = resolved.t;
            if (text) {
              try {
                page.drawText(text, { x, y: runBaseY, size: runSize, font: f, color: runCol });
              } catch {
                // Custom font failed on these characters — fall back silently.
                if (helvFallback) {
                  try {
                    page.drawText(sanitizeWinAnsi(text), { x, y: runBaseY, size: runSize, font: helvFallback, color: runCol });
                    if (!warnings.length) warnings.push('Some characters were saved with Helvetica because the chosen font could not render them.');
                  } catch { /* give up on this run */ }
                }
              }
            }
            // Strikethrough: a crisp line through the text midpoint.
            if (run.style.strike) {
              page.drawRectangle({
                x,
                y: runBaseY - runSize * 0.28,
                width: Math.max(0.5, run.width),
                height: Math.max(0.5, runSize * 0.05),
                color: runCol,
                opacity: 1,
              });
            }
            // Block-level underline — and the link underline the preview
            // shows via CSS text-decoration — must be drawn too.
            if (run.underline || b.underline || b.link) {
              page.drawRectangle({
                x,
                y: runBaseY - runSize * 0.18,
                width: Math.max(0.5, run.width),
                height: Math.max(0.5, runSize * 0.055),
                color: runCol,
                opacity: 1,
              });
            }
            x += run.width;
            // Justify distributes the leftover width between runs.
            if (justifyExtra > 0 && ri < line.runs.length - 1) x += justifyExtra;
          });
          if (b.link && line.width > 0) {
            addLinkAnnot(page, [lineX0, baselineY - size * 0.25, lineX0 + line.width, baselineY + size * 0.85], b.link);
          }
        });
        // Only warn when NO Unicode fallback was available and exotic
        // characters had to be stripped or drawn with Helvetica.
        if (!uniFont) {
          const all = segs.map((s) => s.text).join('');
          if (needsUni(all) && !warnings.some((w) => w.startsWith('Some characters'))) {
            warnings.push('Some characters were saved with Helvetica because the chosen font could not render them.');
          }
        }
      };

      for (let p = 1; p <= pages.length; p++) {
        // Prompt B — chunked export: yield to the main thread every 10 pages
        // with a live progress indicator, so a 500-page save never freezes
        // the tab or triggers the "Page Unresponsive" dialog.
        if (pages.length > 10 && (p - 1) % 10 === 0) {
          await new Promise<void>((r) => setTimeout(r, 0));
        }
        if (pages.length > 6) {
          setProgressLabel(`Exporting page ${p} of ${pages.length}...`);
          setProgress(45 + Math.round(38 * ((p - 1) / Math.max(1, pages.length))));
        }
        const blocks = allBlocks[p] ?? [];
        const objs = allObjects[p] ?? [];
        const pageBg = pageBgRef.current[p];
        if (blocks.length === 0 && objs.length === 0 && !pageBg) continue;
        const page = pages[p - 1];
        const { width, height } = page.getSize();
        // Anchored highlights/whiteouts follow their block's reflow dy
        // (verified bug 9) — top edge moves DOWN on screen → smaller pdf y.
        const anchoredDy = (o0: EditObj): number => (o0.displayDy ?? 0);
        // Fix 5 — custom page background: a full-page rectangle drawn FIRST
        // (bottom layer) so every edit sits on the chosen color, and the
        // white-out text masks below automatically match it (zero white boxes).
        if (pageBg) {
          const bgc = hexToRgb(pageBg);
          page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(bgc.r / 255, bgc.g / 255, bgc.b / 255), opacity: 1 });
        }
        // Export uses the SAME pure solver and the SAME off-screen
        // measurement as the preview — one code path for every page (no
        // image/no-image solver split, so adding/deleting/undoing an image
        // can never switch layouts and reset baselines). Obstacles include
        // tables, notes and horizontal rules so pushed text matches the
        // preview exactly.
        const pObs: SolverObstacle[] = [];
        for (const o of objs) {
          if (o.type === 'image' && o.imageSrc) {
            pObs.push({
              x: o.x * width, y: o.y * height,
              w: (o.w ?? 0) * width, h: (o.h ?? 0) * height,
              rotation: o.rotation ?? 0, mode: o.layout ?? 'smart',
            });
          } else if (o.type === 'table' || o.type === 'note') {
            pObs.push({ x: o.x * width, y: o.y * height, w: (o.w ?? 0) * width, h: (o.h ?? 0) * height, mode: 'push' });
          } else if (o.type === 'line' && o.x2 != null && o.y2 != null) {
            pObs.push({
              x: Math.min(o.x, o.x2) * width,
              y: Math.min(o.y, o.y2) * height,
              w: Math.abs(o.x2 - o.x) * width,
              h: Math.max(1, Math.abs(o.y2 - o.y) * height),
              mode: 'push',
            });
          }
        }
        const pBlocks: SolverBlock[] = blocks.map((b) => {
          const h = measureBlockHeightPt(b, Math.max(24, b.width - (b.indentPt ?? 0)));
          return { id: b.id, x: b.x, y: b.y, w: b.width, h, h0: Math.max(1, b.baselineHpt ?? h), canPush: b.origin === 'original' && !b.coverHolder };
        });
        const offs: Map<string, SolverOffset> = solveDerivedLayout(pBlocks, pObs);
        for (const pb of pBlocks) {
          const off = offs.get(pb.id);
          if (pb.y + (off?.dy ?? 0) + pb.h > height - 4) overflowPages.add(p);
        }
        // 1) Covers: hide the original glyphs the blocks replaced. On pages
        // with a custom background the covers use THAT color so the redrawn
        // text never sits in a white box (Fix 5).
        for (const b of blocks) {
          for (const c of b.covers) {
            const effColor = pageBg ?? c.color;
            const cc = hexToRgb(effColor);
            page.drawRectangle({
              x: c.x,
              y: height - c.y - c.h,
              width: Math.max(0.5, c.w),
              height: Math.max(0.5, c.h),
              color: rgb(cc.r / 255, cc.g / 255, cc.b / 255),
              opacity: 1,
            });
          }
        }
        // 2) Block text: paragraphs, inline highlights, links.
        for (const b of blocks) {
          try { await drawBlockText(page, b, width, height, offs.get(b.id) ?? { dx: 0, dy: 0, dw: 0 }); } catch { /* never fail the save on one block */ }
        }
        // 3) Objects (images, shapes, highlight/whiteout boxes) — drawn last,
        //    so a whiteout box over a paragraph covers it, like on screen.
        for (const o of objs) {
          const x = o.x * width;
          const yTop = o.y * height + anchoredDy(o);
          const w = (o.w ?? 0) * width;
          const hgt = (o.h ?? 0) * height;
          const c = hexToRgb(o.color);
          const col = rgb(c.r / 255, c.g / 255, c.b / 255);
          switch (o.type) {
            case 'image': {
              await drawStageImageOnPage(
                page,
                { x: o.x, y: o.y, w: o.w ?? 0, h: o.h ?? 0, rotation: o.rotation, opacity: o.opacity, imageSrc: o.imageSrc },
                width,
                height,
                embedCache,
              );
              break;
            }
            case 'line':
              if (o.x2 != null && o.y2 != null) {
                page.drawLine({ start: { x, y: height - yTop }, end: { x: o.x2 * width, y: height - o.y2 * height }, color: col, thickness: o.strokeW ?? 2 });
              }
              break;
            case 'ink': {
              const pts = o.points ?? [];
              for (let s = 1; s < pts.length; s++) {
                page.drawLine({
                  start: { x: pts[s - 1].x * width, y: height - pts[s - 1].y * height },
                  end: { x: pts[s].x * width, y: height - pts[s].y * height },
                  color: col,
                  thickness: o.strokeW ?? 2,
                  lineCap: 1,
                });
              }
              break;
            }
            case 'highlight': {
              page.drawRectangle({ x, y: height - yTop - hgt, width: w, height: hgt, color: col, opacity: o.opacity ?? 0.35 });
              break;
            }
            case 'whiteout': {
              // Whiteout matches the page's custom background when one is
              // set, so a removal box never shows as a white patch on a
              // tinted page (Fix 5).
              const wEff = pageBg ?? (o.color ?? '#ffffff');
              page.drawRectangle({
                x,
                y: height - yTop - hgt,
                width: Math.max(0.5, w),
                height: Math.max(0.5, hgt),
                color: rgb(hexToRgb(wEff).r / 255, hexToRgb(wEff).g / 255, hexToRgb(wEff).b / 255),
                opacity: 1,
              });
              break;
            }
            case 'table': {
              // Insert + menu table: crisp grid lines + wrapped cell text.
              const rows = Math.max(1, o.rows ?? 1);
              const cols = Math.max(1, o.cols ?? 1);
              const cw = w / cols;
              const chh = hgt / rows;
              const cellFs = Math.max(5, Math.min(o.cellFontSize ?? 10, chh * 0.55));
              try {
                const tf = await getFontFor(o.fontId ?? 'helvetica', false, false);
                const cells = o.cells ?? [];
                // Grid lines
                for (let ri = 0; ri <= rows; ri++) {
                  const yy = height - yTop - ri * chh;
                  page.drawLine({ start: { x, y: yy }, end: { x: x + w, y: yy }, color: col, thickness: 1 });
                }
                for (let ci = 0; ci <= cols; ci++) {
                  const xx = x + ci * cw;
                  page.drawLine({ start: { x: xx, y: height - yTop }, end: { x: xx, y: height - yTop - hgt }, color: col, thickness: 1 });
                }
                const cellCol = rgb(0.07, 0.07, 0.09);
                // Unicode fallback for exotic cell content (✓, ➔, math, CJK).
                const anyUni = (o.cells ?? []).some((c) => needsUni(c));
                const uniCellFont = anyUni ? await getUnicodeFont() : null;
                for (let ri = 0; ri < rows; ri++) {
                  for (let ci = 0; ci < cols; ci++) {
                    const raw = cells[ri * cols + ci] ?? '';
                    if (!raw.trim()) continue;
                    const useUni = !!uniCellFont && needsUni(raw);
                    const t = useUni ? raw : sanitizeWinAnsi(raw);
                    const cf = useUni ? uniCellFont : tf;
                    if (!t.trim() || !cf) continue;
                    const wrapW = Math.max(8, cw - 6);
                    const meas = (tt: string): number => {
                      try { return cf.widthOfTextAtSize(tt, cellFs); } catch { return tt.length * cellFs * 0.5; }
                    };
                    const cellLines = wrapSegmentsToVisualLines([{ text: t }], wrapW, meas);
                    let baseTop = yTop + ri * chh + 3 + cellFs * 0.85;
                    for (const ln of cellLines) {
                      if (baseTop > yTop + (ri + 1) * chh - 2) break; // clip at the cell bottom
                      const lineText = ln.runs.map((r) => r.text).join('');
                      if (lineText) {
                        try {
                          page.drawText(lineText, { x: x + ci * cw + 3, y: height - baseTop, size: cellFs, font: cf, color: cellCol });
                        } catch { /* skip a line that cannot encode */ }
                      }
                      baseTop += cellFs * 1.2;
                    }
                  }
                }
              } catch { /* never fail the save on one table */ }
              break;
            }
            case 'note': {
              // Insert + menu sticky note: yellow card + wrapped comment.
              if (!includeNotesRef.current) break;
              try {
                page.drawRectangle({ x, y: height - yTop - hgt, width: Math.max(0.5, w), height: Math.max(0.5, hgt), color: col, opacity: 1 });
                const headH = Math.min(14, hgt);
                page.drawRectangle({ x, y: height - yTop - headH, width: Math.max(0.5, w), height: Math.max(0.5, headH), color: rgb(0.98, 0.82, 0.35), opacity: 1 });
                const rawText = o.text ?? '';
                if (rawText.trim()) {
                  // Unicode fallback for exotic note content.
                  const useUni = needsUni(rawText);
                  const uniNoteFont = useUni ? await getUnicodeFont() : null;
                  const nf = (useUni && uniNoteFont) ? uniNoteFont : await getFontFor('helvetica', false, false);
                  const t = (useUni && uniNoteFont) ? rawText : sanitizeWinAnsi(rawText);
                  const nfs = 9;
                  const meas = (tt: string): number => {
                    try { return nf.widthOfTextAtSize(tt, nfs); } catch { return tt.length * nfs * 0.5; }
                  };
                  const noteLines = wrapSegmentsToVisualLines([{ text: t }], Math.max(8, w - 8), meas);
                  let baseTop = yTop + headH + 4 + nfs * 0.85;
                  for (const ln of noteLines) {
                    if (baseTop > yTop + hgt - 3) break;
                    const lineText = ln.runs.map((r) => r.text).join('');
                    if (lineText) {
                      try {
                        page.drawText(lineText, { x: x + 4, y: height - baseTop, size: nfs, font: nf, color: rgb(0.18, 0.12, 0) });
                      } catch { /* skip */ }
                    }
                    baseTop += nfs * 1.25;
                  }
                }
              } catch { /* never fail the save on one note */ }
              break;
            }
            default:
              break;
          }
        }
      }
      setProgressLabel('Saving PDF...');
      setProgress(85);
      if (overflowPages.size > 0) {
        const list = [...overflowPages].sort((a, b) => a - b).join(', ');
        warnings.push(`Some text no longer fits on page ${list} and would be clipped at the bottom. Make room or move the text up.`);
      }
      const outBytes = await doc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
      // Fix 11 — every warning is shown, not just the first.
      setSaveWarnings(warnings.length ? warnings.join(' ') : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while saving. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages, flushBlocks, measureBlockHeightPt]);

  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-${resultFileSuffix}.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, pdfFile, resultFileSuffix]);

  const handleReset = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    if (loadingTaskRef.current) { try { loadingTaskRef.current.destroy(); } catch { /* ignore */ } loadingTaskRef.current = null; }
    pdfDocRef.current = null;
    renderTaskRef.current = null;
    loadSeqRef.current += 1; // invalidate any in-flight load
    if (resolveRafRef.current != null) { cancelAnimationFrame(resolveRafRef.current); resolveRafRef.current = null; }
    // Prompt B — release the canvas backing store and every pooled buffer so
    // a fresh upload starts with a flat memory baseline.
    if (canvasRef.current) { canvasRef.current.width = 0; canvasRef.current.height = 0; }
    imgPoolRef.current.clear();
    imgPoolKeysRef.current.clear();
    // Tools that handed off a pre-built file (Text-to-PDF) return to their
    // own landing instead of the engine dropzone.
    initialFileKeyRef.current = null;
    seedImagesKeyRef.current = '';
    onExited?.();
    setPdfFile(null);
    setNumPages(null);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setError(null);
    setSaveWarnings(null);
    setObjectsByPage({});
    objectsRef.current = {};
    pageBgRef.current = {};
    setPageBgByPage({});
    blocksRef.current = {};
    setBlocksByPage({});
    for (const [, el] of blockElsRef.current) el.remove();
    blockElsRef.current.clear();
    liveHtmlRef.current.clear();
    pageHeightCacheRef.current.clear();
    measureCacheRef.current.clear();
    everTextRef.current.clear();
    builtPagesRef.current.clear();
    insertedPagesRef.current.clear();
    setInsertedPageCount(0);
    setSelectedIds([]);
    setFocusedBlockId(null);
    focusedBlockRef.current = null;
    setActiveTool('select');
    setDraftSynced(null);
    setMarqueeSynced(null);
    setOpenMenu(null);
    setEqOpen(false);
    setEqText('');
    pendingInsertRef.current = null;
    pageWHCacheRef.current = new Map();
    textItemsCacheRef.current = new Map();
    historyRef.current = { stack: [], index: -1 };
    setHistoryMeta({ canUndo: false, canRedo: false });
  }, [setDraftSynced, setMarqueeSynced, onExited]);

  const selected = selectedIds.length
    ? (objectsByPage[currentPage] ?? []).find((o) => o.id === selectedIds[selectedIds.length - 1]) ?? null
    : null;
  const pageObjs = useMemo<EditObj[]>(() => objectsByPage[currentPage] ?? [], [objectsByPage, currentPage]);
  const selectedObjs = selectedIds.length ? pageObjs.filter((o) => selectedIds.includes(o.id)) : [];
  const pageBlocks = useMemo<NotepadBlock[]>(() => blocksByPage[currentPage] ?? [], [blocksByPage, currentPage]);
  const totalObjects = Object.values(objectsByPage).reduce((m, arr) => m + arr.length, 0);
  const totalBlocks = Object.values(blocksByPage).reduce((m, arr) => m + arr.length, 0);
  const { w: BASE_W, h: BASE_H } = baseWHRef.current;

  // Stage image model for the current page (pt space) + natural block geoms
  // used as PowerPoint snap targets.
  const stageImages = useMemo<StageImageObj[]>(() => (
    pageObjs
      .filter((o) => o.type === 'image' && o.imageSrc)
      .map((o) => ({
        id: o.id,
        page: currentPage,
        x: o.x * BASE_W,
        y: o.y * BASE_H,
        w: (o.w ?? 0) * BASE_W,
        h: (o.h ?? 0) * BASE_H,
        rotation: o.rotation ?? 0,
        opacity: o.opacity ?? 1,
        src: o.imageSrc as string,
        layout: o.layout ?? 'smart',
      }))
  ), [pageObjs, currentPage, BASE_W, BASE_H]);
  // Fix 8 (images) — the picture layer snaps against REAL block heights
  // (measured off-screen and cached by the layout solve), not zeros.
  const pageBlockGeoms = useMemo<BlockGeom[]>(() => (
    pageBlocks.map((b) => ({
      id: b.id, x: b.x, y: b.y, w: b.width,
      h: pageHeightCacheRef.current.get(b.id)
        ?? Math.max(1, b.baselineHpt ?? b.fontSize * b.lineFactor),
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pageHeightCacheRef is a cache; identity follows reflowTick
  ), [pageBlocks, reflowTick]);

  // ─── SVG preview rendering for one object ───
  const renderObjSvg = useCallback((o: EditObj, _isDraft: boolean) => {
    const common = { stroke: o.color, strokeWidth: o.strokeW ?? 2, fill: 'none' as const };
    switch (o.type) {
      case 'image':
        return null; // images render as absolutely-positioned <img> below
      case 'table':
      case 'note':
        return null; // rendered by the interactive TableNoteLayer below
      case 'line':
        return <line key={o.id} x1={o.x * BASE_W} y1={o.y * BASE_H} x2={(o.x2 ?? o.x) * BASE_W} y2={(o.y2 ?? o.y) * BASE_H} {...common} strokeLinecap="round" />;
      case 'ink': {
        const pts = (o.points ?? []).map((p) => `${p.x * BASE_W},${p.y * BASE_H}`).join(' ');
        return <polyline key={o.id} points={pts} {...common} strokeLinecap="round" strokeLinejoin="round" />;
      }
      case 'highlight':
        return <rect key={o.id} x={o.x * BASE_W} y={o.y * BASE_H + (o.displayDy ?? 0)} width={Math.max(0.5, (o.w ?? 0) * BASE_W)} height={Math.max(0.5, (o.h ?? 0) * BASE_H)} fill={o.color} fillOpacity={o.opacity ?? 0.35} stroke="none" />;
      case 'whiteout':
        // Screen fill matches the export: whiteout blends into the page's
        // custom background when one is set (Fix 5).
        return <rect key={o.id} x={o.x * BASE_W} y={o.y * BASE_H + (o.displayDy ?? 0)} width={Math.max(0.5, (o.w ?? 0) * BASE_W)} height={Math.max(0.5, (o.h ?? 0) * BASE_H)} fill={pageBgByPage[o.page] ?? o.color ?? '#ffffff'} stroke="none" />;
      default:
        return null;
    }
  }, [BASE_W, BASE_H, pageBgByPage]);

  const selectedBox = selected ? { w: (selected.w ?? 0) * BASE_W, h: (selected.h ?? 0) * BASE_H } : null;

  // Union bounding box of everything selected (pt space) — floating toolbar anchor.
  const selUnion = (() => {
    if (selectedObjs.length === 0) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const o of selectedObjs) {
      const b = objBBoxPt(o);
      minX = Math.min(minX, b.x); minY = Math.min(minY, b.y);
      maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h);
    }
    if (!Number.isFinite(minX)) return null;
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  })();

  // ─── Context flags ───
  const shapeContext = activeTool === 'ink' || (selected ? selected.type === 'ink' || selected.type === 'line' : false);
  const highlightContext = activeTool === 'highlight' || selected?.type === 'highlight';
  const allGrouped = selectedObjs.length > 0 && selectedObjs.every((o) => o.groupId) && new Set(selectedObjs.map((o) => o.groupId)).size === 1;
  // When ONLY images are selected, their own pill (Smart Wrap / Push Below /
  // Float Over / Duplicate / Delete) is the toolbar — hide the generic one.
  const imagesOnlySelection = selectedObjs.length > 0 && selectedObjs.every((o) => o.type === 'image');

  const SectionLabel = ({ children }: { children: React.ReactNode }) => (
    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">{children}</p>
  );

  // Ribbon (Word/PowerPoint-style toolbar) button style — 44px touch targets
  // on phones, compact on desktop
  const ribbonBtn = (activeState: boolean) =>
    'inline-flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg transition-colors ' +
    (activeState
      ? 'bg-primary text-primary-foreground shadow-sm'
      : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground');
  const ribbonFmt = (activeState: boolean) =>
    'inline-flex h-10 w-10 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-md text-xs font-bold transition-colors ' +
    (activeState
      ? 'bg-primary/15 text-primary'
      : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground');
  // Keep the block focused + its DOM selection alive when a ribbon button is
  // tapped (Word behavior) — formatting must apply to the selected words.
  const keepFocus = (e: React.MouseEvent) => e.preventDefault();

  // Values shown in the formatting ribbon: focused block wins, else defaults
  const focusedBlock = focusedBlockId ? (blocksByPage[currentPage] ?? []).find((b) => b.id === focusedBlockId) ?? null : null;
  const fmtFontId = focusedBlock ? focusedBlock.fontId : textStyle.fontId;
  const fmtSize = focusedBlock ? Math.round(focusedBlock.fontSize) : textStyle.size;
  const fmtBold = focusedBlock ? focusedBlock.bold : textStyle.bold;
  const fmtItalic = focusedBlock ? focusedBlock.italic : textStyle.italic;
  const fmtUnderline = focusedBlock ? focusedBlock.underline : textStyle.underline;
  const fmtAlign = focusedBlock ? focusedBlock.align : textStyle.align;
  const fmtColor = focusedBlock ? focusedBlock.color : textStyle.color;
  const activeFontDef = getFontById(fmtFontId);
  const stylePresetId = matchStylePreset(fmtSize, fmtBold);
  const hasTextTarget = !!focusedBlock;
  // Display page count = pdf.js pages + user-inserted blanks (Page Break).
  const displayNumPages = (numPages ?? 0) + insertedPageCount;

  // Thumbnail rail document: the same display→PDF page mapping the editor
  // uses (Fix 6). A blank page paints as a clean white thumbnail; every
  // real page reads through the mapping, so a mid-document break shows the
  // right pdf.js page in the rail too.
  const thumbRailDoc = useMemo(() => {
    const pdf = pdfDocRef.current;
    if (!pdf || insertedPageCount === 0) return pdfDocRef.current;
    const inserted = insertedPagesRef.current;
    const mapPage = (d: number) => {
      let pdfPage = d;
      for (const ins of inserted) if (ins <= d) pdfPage -= 1;
      return Math.max(1, pdfPage);
    };
    return {
      numPages: displayNumPages,
      getPage: async (d: number) => {
        if (!inserted.has(d)) return pdf.getPage(mapPage(d));
        const dims = pageWHCacheRef.current.get(d) ?? baseWHRef.current;
        const w = dims.w;
        const h = dims.h;
        return {
          cleanup: async () => undefined,
          getViewport: ({ scale }: { scale: number }) => ({ width: w * scale, height: h * scale }),
          render: (opts: { canvasContext: CanvasRenderingContext2D; viewport: { width: number; height: number } }) => {
            const cctx = opts.canvasContext;
            cctx.fillStyle = '#ffffff';
            cctx.fillRect(0, 0, opts.viewport.width, opts.viewport.height);
            return { promise: Promise.resolve(), cancel: () => undefined };
          },
        };
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refs are read intentionally; identity follows the doc + page count
  }, [pdfReadyTick, numPages, insertedPageCount, displayNumPages]);

  // ─── Desktop shortcut engine (opt-in handlers only) ───
  // The engine's own window listener below keeps undo/redo, Delete,
  // arrow-nudge and Escape — this hook registers ONLY what it does not
  // already own: Ctrl+S save · Ctrl+D duplicate · PageUp/Down page turns ·
  // Home/End · Ctrl+=/-/0/1 zoom · Ctrl+Wheel stage zoom · ? shortcuts modal.
  const shortcuts = usePdfDesktopShortcuts({
    toolName: branding?.name || 'PDF Editor',
    handlers: {
      onSave: () => { if (pdfFile && numPages && !isProcessing) void handleSave(); },
      onDuplicate: () => { if (selectedIds.length > 0) duplicateSelection(); },
      onNextPage: () => { if (displayNumPages > 1) { flushBlocks(); setCurrentPage(Math.min(currentPage + 1, displayNumPages)); setSelectedIds([]); } },
      onPrevPage: () => { if (currentPage > 1) { flushBlocks(); setCurrentPage(currentPage - 1); setSelectedIds([]); } },
      onFirstPage: () => { if (currentPage !== 1) { flushBlocks(); setCurrentPage(1); setSelectedIds([]); } },
      onLastPage: () => { if (displayNumPages > 0 && currentPage !== displayNumPages) { flushBlocks(); setCurrentPage(displayNumPages); setSelectedIds([]); } },
      onZoomIn: () => setZoom((z) => Math.min(3, Math.round((z + 0.25) * 100) / 100)),
      onZoomOut: () => setZoom((z) => Math.max(0.4, Math.round((z - 0.25) * 100) / 100)),
      onZoomReset: () => setZoom(1),
      onZoomFitWidth: () => setZoom(1),
      onWheelZoom: (deltaY) => setZoom((z) => {
        const f = Math.exp(-deltaY * 0.0012);
        return Math.min(3, Math.max(0.4, Math.round(z * f * 100) / 100));
      }),
    },
    extraShortcuts: [
      { keys: 'Ctrl+Z', label: 'Undo', group: 'History' },
      { keys: 'Ctrl+Shift+Z / Ctrl+Y', label: 'Redo', group: 'History' },
      { keys: 'Del', label: 'Delete selection', group: 'Edit' },
      { keys: 'Arrows', label: 'Nudge selection 1 px', group: 'Edit' },
      { keys: 'Shift+Arrows', label: 'Nudge selection 10 px', group: 'Edit' },
      { keys: 'Esc', label: 'Deselect / close menus', group: 'Edit' },
    ],
  });
  const pageTables = useMemo(() => (
    pageObjs
      .filter((o) => o.type === 'table')
      .map((o) => ({
        id: o.id, page: o.page, x: o.x, y: o.y, w: o.w ?? 0, h: o.h ?? 0,
        rows: Math.max(1, o.rows ?? 1), cols: Math.max(1, o.cols ?? 1),
        cells: o.cells ?? [], color: o.color || '#475569',
      }))
  ), [pageObjs]);
  const pageNotes = useMemo(() => (
    pageObjs
      .filter((o) => o.type === 'note')
      .map((o) => ({
        id: o.id, page: o.page, x: o.x, y: o.y, w: o.w ?? 0, h: o.h ?? 0,
        text: o.text ?? '', color: o.color || '#fde047', collapsed: o.collapsed ?? false,
      }))
  ), [pageObjs]);

  // Ribbon dropdown helpers — fixed-position panels escape the ribbon's
  // overflow-x clipping; anchors are captured from the trigger button rect.
  const openRibbonMenu = (m: 'text' | 'align' | 'insert' | 'bullets', e: React.MouseEvent<HTMLButtonElement>) => {
    if (openMenu === m) { setOpenMenu(null); return; }
    const r = e.currentTarget.getBoundingClientRect();
    setMenuAnchor({ left: Math.min(r.left, window.innerWidth - 280), top: r.bottom + 6 });
    setGridHover(null);
    setOpenMenu(m);
  };
  const MenuItem = ({ label, hint, active, onClick }: { label: React.ReactNode; hint?: string; active?: boolean; onClick: () => void }) => (
    <button
      type="button"
      onMouseDown={keepFocus}
      onClick={onClick}
      className={'flex w-full items-center justify-between gap-6 rounded-md px-3 py-1.5 text-left text-xs font-semibold transition-colors ' + (active ? 'bg-primary/15 text-primary' : 'text-foreground hover:bg-muted/60')}
    >
      <span className="min-w-0 truncate">{label}</span>
      {hint && <span className="shrink-0 text-[10px] font-medium text-muted-foreground tabular-nums">{hint}</span>}
    </button>
  );
  const MenuDivider = () => <div className="my-1 h-px bg-border/70" aria-hidden="true" />;
  // Fix 7 — detect whether the focused block carries a list and WHICH style,
  // so the Bullets menu can show the active item (and the ribbon trigger can
  // light up while a list is present).
  const bulletListInfo = (() => {
    if (!focusedBlock) return { any: false, style: null as BulletStyleId | null };
    const el = blockElsRef.current.get(focusedBlock.id);
    const txt = el ? (el.textContent ?? '') : segmentsToPlainText(collectBlockSegmentsFromHtml(focusedBlock.html));
    const nonEmpty = txt.split('\n').filter((l) => l.trim());
    if (nonEmpty.length === 0) return { any: false, style: null as BulletStyleId | null };
    const any = nonEmpty.some((l) => LIST_MARKER_RE.test(l));
    let style: BulletStyleId | null = null;
    for (const id of Object.keys(BULLET_STYLES) as BulletStyleId[]) {
      const re = id === 'number' ? /^\s*\d{1,3}[.)]\s+/ : new RegExp(`^\\s*${BULLET_STYLES[id].glyph}\\s+`);
      if (nonEmpty.every((l) => re.test(l))) { style = id; break; }
    }
    return { any, style };
  })();
  const linkActive = !!focusedBlock?.link;

  return (
    <ContentPageShell>
      <style dangerouslySetInnerHTML={{ __html: FONT_FACE_CSS }} />
      <style>{`
        .notepad-block {
          position: absolute;
          margin: 0;
          padding: 0;
          border: none;
          outline: none;
          background: transparent;
          white-space: pre-wrap;
          word-break: break-word;
          overflow-wrap: break-word;
          /* Fix 12 — geometric text rendering keeps wrapping stable across
             zoom levels (glyph advances stop being snapped per device zoom). */
          text-rendering: geometricprecision;
          cursor: text;
          z-index: 5;
          touch-action: auto;
          caret-color: #2563eb;
          min-height: 1em;
          /* Fix 3 — free character-by-character selection: the browser's native
             caret/selection is never overridden by any handler, so dragging
             always selects the exact characters under the cursor. */
          user-select: text;
          -webkit-user-select: text;
        }
        .notepad-block:hover { background: rgba(37, 99, 235, 0.04); }
        .notepad-block:focus { background: transparent; }
        .notepad-block mark { color: inherit; padding: 0 1px; border-radius: 1px; background-color: #fde047; }
        .notepad-block b, .notepad-block strong { font-weight: 700; }
        .notepad-block del, .notepad-block s { text-decoration: line-through; }
        .notepad-block sub { vertical-align: sub; font-size: 0.75em; }
        .notepad-block sup { vertical-align: super; font-size: 0.75em; }
        .notepad-block::selection { background: rgba(37, 99, 235, 0.22); }
        /* Single editing host (Fix 3): the layer itself is the contenteditable
           root; blocks inherit editability. The host is hit-testable so a
           drag-selection keeps extending across the gaps BETWEEN blocks (and
           across paragraphs) — native selection never dies at a block edge.
           While an object marquee is rubber-banding, text selection inside the
           host is suspended so the two gestures can never fight. */
        .notepad-host { pointer-events: auto; outline: none; }
        .notepad-host .notepad-block { pointer-events: auto; }
        [data-marquee-drag='1'] .notepad-host { user-select: none !important; -webkit-user-select: none !important; }
        .pdf-obj-svg { pointer-events: none; }
      `}</style>
      <div className={pdfFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!pdfFile && (
          <PdfToolHero
            icon={heroIcon}
            title={toolTitle}
            tagline={heroTagline}
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className={pdfFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!pdfFile ? (
                <div className="w-full">
                  <PdfUploadDropzone
                    fileInputRef={fileInputRef}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onFileInput={handleFileInput}
                    dragOver={dragOver}
                    isProcessing={isReading}
                    error={error}
                    ariaLabel={dropzoneAriaLabel}
                    accept="application/pdf,.pdf"
                    multiple={false}
                    buttonLabel={dropzoneButtonLabel}
                  />
                </div>
              ) : resultBlobUrl ? (
                /* ── RESULT CARD ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">{resultReadyTitle}</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                          {resultSummary
                            ? resultSummary({ edits: totalBlocks + totalObjects, originalSize: pdfFile?.size ?? 0, resultSize })
                            : `${totalBlocks + totalObjects} edit${totalBlocks + totalObjects === 1 ? '' : 's'} applied · ${formatBytes(resultSize)}`}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                          aria-label="Download the edited PDF"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                      {saveWarnings && (
                        <p className="text-[11px] text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">{saveWarnings}</p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        <Button
                          onClick={() => { if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current); setResultBlobUrl(null); setResultSize(0); }}
                          variant="outline"
                          className="rounded-full"
                        >
                          <Pencil className="h-4 w-4" /> Keep editing
                        </Button>
                        <Button onClick={handleReset} variant="outline" className="rounded-full">
                          <ArrowLeft className="h-4 w-4" /> {resetLabel}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                /* ═══ EDITOR WORKSPACE — nav rail + Word-style ribbon ═══ */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  <PdfToolNavRail activeHref={navRailHref} />
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 editor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .editor-workspace { overflow: hidden !important; }
                    .editor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .editor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .editor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .editor-workspace > div > div:first-child,
                    .editor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    *::-webkit-scrollbar,
                    html::-webkit-scrollbar,
                    body::-webkit-scrollbar,
                    main::-webkit-scrollbar,
                    .editor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .editor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    .editor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    @media (max-width: 1023px) {
                      .pdf-mobile-drawer aside {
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
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept={imageAccept}
                    onChange={handleImageChosen}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title={toolTitle}
                    icon={heroIcon}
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
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to rounded-none! border-0"
                    /* ── LEFT: Word/Notepad-style ribbon toolbar on top, the page
                       canvas below it, and the scrollable page thumbnail rail on
                       the right (multi-page PDFs only). Click text = place the
                       cursor · click object = move · drag empty = marquee. ── */
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0">
                        {/* ── RIBBON: tools + live formatting (Word Home-tab style) ── */}
                        <div
                          role="toolbar"
                          aria-label="Editor tools and formatting"
                          className="shrink-0 flex items-center gap-1.5 border-b border-border/60 bg-background/95 dark:bg-card/95 backdrop-blur px-2 py-1.5 overflow-x-auto custom-scrollbar"
                        >
                          {/* Tool cluster */}
                          <div className="flex items-center gap-0.5 shrink-0">
                            {TOOL_META.map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => { setActiveTool(t.id); if (t.id !== 'select') { setSelectedIds([]); } }}
                                aria-pressed={activeTool === t.id}
                                title={t.hint}
                                aria-label={`${t.label} tool — ${t.hint}`}
                                className={ribbonBtn(activeTool === t.id)}
                              >
                                <t.icon className="h-4 w-4" />
                              </button>
                            ))}
                            {/* Image upload, one click: the OS file picker / mobile
                                gallery opens IMMEDIATELY and the picture lands on
                                the page — labeled so it is easy to find. */}
                            <button
                              type="button"
                              onClick={() => insertImageOneClick()}
                              title="Add image — opens the file picker immediately; the picture lands on the page, then drag or resize it"
                              aria-label="Add image"
                              className={ribbonBtn(false) + ' border-primary/50 text-primary'}
                            >
                              <ImageIcon className="h-4 w-4" />
                            </button>
                          </div>
                          <span className="mx-1 h-6 w-px bg-border shrink-0" aria-hidden="true" />
                          {/* Text formatting cluster (always visible — applies to the
                              focused paragraph instantly, or sets defaults for new text) */}
                          <div className="flex items-center gap-1 shrink-0">
                            <select
                              value={fmtFontId}
                              onChange={(e) => restyleSelected({ fontId: e.target.value })}
                              className="h-8 w-32 lg:w-40 rounded-md border border-border bg-card px-1.5 text-xs font-semibold text-foreground shrink-0"
                              aria-label="Font family"
                              title="Font family"
                            >
                              {PDF_FONTS.map((f) => (
                                <option key={f.id} value={f.id}>{f.name}</option>
                              ))}
                            </select>
                            <select
                              value={stylePresetId}
                              onChange={(e) => {
                                const p = TEXT_STYLE_PRESETS.find((x) => x.id === e.target.value);
                                if (p) restyleSelected({ size: p.size, bold: p.bold });
                              }}
                              className="h-8 w-24 lg:w-28 rounded-md border border-border bg-card px-1.5 text-xs font-semibold text-foreground shrink-0"
                              aria-label="Text style preset"
                              title="Text style: Title, Subtitle, Heading, Body…"
                            >
                              <option value="custom" disabled>Custom</option>
                              {TEXT_STYLE_PRESETS.map((p) => (
                                <option key={p.id} value={p.id}>{p.label}</option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onMouseDown={keepFocus}
                              onClick={() => restyleSelected({ size: Math.max(6, fmtSize - 1) })}
                              className={ribbonFmt(false)}
                              aria-label="Smaller text"
                              title="Smaller text"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <input
                              type="number"
                              min={6}
                              max={96}
                              value={fmtSize}
                              onChange={(e) => {
                                const n = parseInt(e.target.value, 10);
                                if (Number.isFinite(n)) restyleSelected({ size: Math.min(96, Math.max(6, n)) });
                              }}
                              className="h-8 w-11 rounded-md border border-border bg-card text-center text-xs font-bold tabular-nums text-foreground shrink-0"
                              aria-label="Font size in points"
                              title="Font size (pt)"
                            />
                            <button
                              type="button"
                              onMouseDown={keepFocus}
                              onClick={() => restyleSelected({ size: Math.min(96, fmtSize + 1) })}
                              className={ribbonFmt(false)}
                              aria-label="Bigger text"
                              title="Bigger text"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-1" />
                            <button
                              type="button"
                              onMouseDown={keepFocus}
                              onClick={() => restyleSelected({ bold: !fmtBold })}
                              disabled={!activeFontDef.supportsBold}
                              title={activeFontDef.supportsBold ? 'Bold' : `${activeFontDef.name} has no bold variant`}
                              aria-pressed={fmtBold}
                              className={ribbonFmt(fmtBold) + ' disabled:opacity-40 disabled:pointer-events-none'}
                            >
                              <Bold className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onMouseDown={keepFocus}
                              onClick={() => restyleSelected({ italic: !fmtItalic })}
                              disabled={!activeFontDef.supportsItalic}
                              title={activeFontDef.supportsItalic ? 'Italic' : `${activeFontDef.name} has no italic variant`}
                              aria-pressed={fmtItalic}
                              className={ribbonFmt(fmtItalic) + ' disabled:opacity-40 disabled:pointer-events-none'}
                            >
                              <Italic className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onMouseDown={keepFocus}
                              onClick={() => restyleSelected({ underline: !fmtUnderline })}
                              title="Underline"
                              aria-pressed={fmtUnderline}
                              className={ribbonFmt(fmtUnderline)}
                            >
                              <Underline className="h-4 w-4" />
                            </button>
                            <span className="w-1" />
                            {(['left', 'center', 'right'] as const).map((a) => {
                              const IconCmp = a === 'left' ? AlignLeft : a === 'center' ? AlignCenter : AlignRight;
                              return (
                                <button
                                  key={a}
                                  type="button"
                                  onMouseDown={keepFocus}
                                  onClick={() => restyleSelected({ align: a })}
                                  title={`Align ${a}`}
                                  aria-pressed={fmtAlign === a}
                                  aria-label={`Align ${a}`}
                                  className={ribbonFmt(fmtAlign === a)}
                                >
                                  <IconCmp className="h-4 w-4" />
                                </button>
                              );
                            })}
                            <label
                              className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border cursor-pointer"
                              title="Text color"
                              aria-label="Text color"
                            >
                              <span className="h-4 w-4 rounded-sm border border-border" style={{ backgroundColor: fmtColor }} />
                              <input
                                type="color"
                                value={fmtColor}
                                onChange={(e) => applyColorToSelection(e.target.value)}
                                className="absolute inset-0 opacity-0 cursor-pointer"
                                aria-label="Pick text color"
                              />
                            </label>
                            {/* Fix 7 — Bullets / Lists menu: six styles with
                                visual marker icons; Enter continues the list. */}
                            <button
                              type="button"
                              data-ribbon-menu="trigger"
                              onMouseDown={keepFocus}
                              onClick={(e) => { if (!hasTextTarget) return; openRibbonMenu('bullets', e); }}
                              disabled={!hasTextTarget}
                              aria-haspopup="menu"
                              aria-expanded={openMenu === 'bullets'}
                              title="Bullet and list styles — disc, circle, square, check, arrow, numbered"
                              aria-label="Bullet and list styles menu"
                              className={ribbonFmt(bulletListInfo.any) + ' disabled:opacity-40 disabled:pointer-events-none'}
                            >
                              <ListIcon className="h-4 w-4" />
                              <ChevronDown className="h-2.5 w-2.5" />
                            </button>
                            <button
                              type="button"
                              onMouseDown={keepFocus}
                              onClick={() => { void applyLinkToBlock(); }}
                              disabled={!hasTextTarget}
                              aria-pressed={linkActive}
                              title={linkActive ? 'Remove link' : 'Make this text a clickable link (paste the URL)'}
                              aria-label="Toggle hyperlink"
                              className={ribbonFmt(linkActive) + ' disabled:opacity-40 disabled:pointer-events-none'}
                            >
                              <LinkIcon className="h-4 w-4" />
                            </button>
                            {/* ── Three ribbon dropdown menus: More Text (Aa),
                                Align, Insert + — highlighted text keeps its
                                selection (keepFocus on every trigger/item) ── */}
                            <span className="w-1" />
                            <button
                              type="button"
                              data-ribbon-menu="trigger"
                              onMouseDown={keepFocus}
                              onClick={(e) => openRibbonMenu('text', e)}
                              aria-haspopup="menu"
                              aria-expanded={openMenu === 'text'}
                              title="More text formatting — case, strikethrough, subscript, superscript"
                              aria-label="More text formatting"
                              className="inline-flex h-9 items-center gap-0.5 rounded-lg px-2 text-xs font-bold text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                            >
                              Aa <ChevronDown className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              data-ribbon-menu="trigger"
                              onMouseDown={keepFocus}
                              onClick={(e) => openRibbonMenu('align', e)}
                              aria-haspopup="menu"
                              aria-expanded={openMenu === 'align'}
                              title="Alignment and indentation"
                              aria-label="Alignment and indentation menu"
                              className="inline-flex h-9 items-center gap-0.5 rounded-lg px-2 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                            >
                              <AlignLeft className="h-4 w-4" /> <ChevronDown className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              data-ribbon-menu="trigger"
                              onMouseDown={keepFocus}
                              onClick={(e) => openRibbonMenu('insert', e)}
                              aria-haspopup="menu"
                              aria-expanded={openMenu === 'insert'}
                              title="Insert elements — rule, page break, image, table, sticky note, date, equation"
                              aria-label="Insert elements menu"
                              className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-bold text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                            >
                              <Plus className="h-4 w-4" /> Insert
                            </button>
                          </div>
                          {/* Shape / highlight context cluster — marker colors also
                              highlight a SELECTED substring inside a paragraph
                              Word-style (select → tap a color) */}
                          {(shapeContext || highlightContext || hasTextTarget) && (
                            <>
                              <span className="mx-1 h-6 w-px bg-border shrink-0" aria-hidden="true" />
                              <div className="flex items-center gap-1.5 shrink-0">
                                {shapeContext && !(selected?.type === 'whiteout') && (
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10px] font-semibold text-muted-foreground shrink-0">Stroke</span>
                                    <input
                                      type="range"
                                      min={1}
                                      max={16}
                                      step={1}
                                      value={selected?.strokeW ?? style.strokeW}
                                      onChange={(e) => restyleSelected({ strokeW: Number(e.target.value) })}
                                      className="w-16 lg:w-24 accent-[var(--color-primary, #7c3aed)]"
                                      aria-label="Stroke width in points"
                                    />
                                    <span className="text-[10px] font-bold tabular-nums w-6 text-right text-muted-foreground">{selected?.strokeW ?? style.strokeW}</span>
                                  </div>
                                )}
                                {highlightContext || hasTextTarget ? (
                                  <div className="flex items-center gap-1">
                                    {HIGHLIGHT_PRESETS.slice(0, 6).map((c) => (
                                      <button
                                        key={c}
                                        type="button"
                                        onMouseDown={keepFocus}
                                        onClick={() => {
                                          if (hasTextTarget) {
                                            applyMarkToSelection(c);
                                          } else {
                                            restyleSelected({ color: c });
                                          }
                                        }}
                                        className={'h-6 w-6 sm:h-5 sm:w-5 rounded-full border-2 transition-transform hover:scale-110 shrink-0 ' + ((selected?.color ?? style.color) === c ? 'border-primary ring-2 ring-primary/30' : 'border-border')}
                                        style={{ backgroundColor: c }}
                                        aria-label={`Highlight color ${c}`}
                                        title="Highlight the selected text"
                                      />
                                    ))}
                                    {!hasTextTarget && highlightContext && (
                                      <input
                                        type="range"
                                        min={10}
                                        max={90}
                                        step={5}
                                        value={Math.round((selected?.opacity ?? style.opacity) * 100)}
                                        onChange={(e) => restyleSelected({ opacity: Number(e.target.value) / 100 })}
                                        className="w-14 lg:w-20 accent-[var(--color-primary, #7c3aed)]"
                                        aria-label="Highlight opacity"
                                      />
                                    )}
                                  </div>
                                ) : null}
                              </div>
                            </>
                          )}
                          {/* Right cluster: shortcuts help / undo / redo */}
                          <div className="ml-auto flex items-center gap-0.5 pl-2 shrink-0">
                            {shortcuts.button}
                            <button
                              type="button"
                              onClick={undo}
                              disabled={!historyMeta.canUndo || isProcessing}
                              className={ribbonBtn(false) + ' disabled:opacity-30 disabled:pointer-events-none'}
                              aria-label="Undo"
                              title="Undo (Ctrl+Z)"
                            >
                              <Undo2 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={redo}
                              disabled={!historyMeta.canRedo || isProcessing}
                              className={ribbonBtn(false) + ' disabled:opacity-30 disabled:pointer-events-none'}
                              aria-label="Redo"
                              title="Redo (Ctrl+Shift+Z)"
                            >
                              <Redo2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {/* ── Ribbon dropdown panels (fixed position — escapes the
                            ribbon's horizontal-scroll clipping; closes on outside
                            click / Escape; selection inside blocks is preserved) ── */}
                        {openMenu && menuAnchor && (
                          <div
                            ref={menuPanelRef}
                            data-ribbon-menu="panel"
                            role="menu"
                            aria-label={openMenu === 'text' ? 'More text formatting' : openMenu === 'align' ? 'Alignment and indentation' : openMenu === 'bullets' ? 'Bullet and list styles' : 'Insert elements'}
                            className="fixed z-[220] w-[240px] rounded-xl border border-border bg-card/95 dark:bg-slate-900/95 shadow-xl backdrop-blur py-1.5 px-1"
                            style={{ left: menuAnchor.left, top: menuAnchor.top }}
                          >
                            {openMenu === 'text' && (
                              <>
                                <MenuItem label="Lowercase" hint="Ctrl+Alt+4" onClick={() => { selectionCase('lower'); setOpenMenu(null); }} />
                                <MenuItem label="Uppercase" hint="Ctrl+Alt+5" onClick={() => { selectionCase('upper'); setOpenMenu(null); }} />
                                <MenuItem label="Capitalize" hint="Ctrl+Alt+6" onClick={() => { selectionCase('cap'); setOpenMenu(null); }} />
                                <MenuDivider />
                                <MenuItem label={<span className="line-through">Strikethrough</span>} hint="Ctrl+Shift+X" onClick={() => { selectionStrike(); setOpenMenu(null); }} />
                                <MenuItem label={<span>X<sub className="text-[9px]">2</sub> Subscript</span>} hint="Ctrl+," onClick={() => { selectionScript('sub'); setOpenMenu(null); }} />
                                <MenuItem label={<span>X<sup className="text-[9px]">2</sup> Superscript</span>} hint="Ctrl+." onClick={() => { selectionScript('sup'); setOpenMenu(null); }} />
                              </>
                            )}
                            {openMenu === 'align' && (
                              <>
                                {/* Fix 7 — clear alignment/indentation icons next
                                    to every label (recognizable at a glance). */}
                                <MenuItem
                                  label={<span className="inline-flex items-center gap-2"><AlignLeft className="h-3.5 w-3.5 text-muted-foreground" /> Left</span>}
                                  hint="Ctrl+Alt+L" active={fmtAlign === 'left'} onClick={() => { setBlockAlign('left'); setOpenMenu(null); }}
                                />
                                <MenuItem
                                  label={<span className="inline-flex items-center gap-2"><AlignCenter className="h-3.5 w-3.5 text-muted-foreground" /> Center</span>}
                                  hint="Ctrl+Alt+E" active={fmtAlign === 'center'} onClick={() => { setBlockAlign('center'); setOpenMenu(null); }}
                                />
                                <MenuItem
                                  label={<span className="inline-flex items-center gap-2"><AlignRight className="h-3.5 w-3.5 text-muted-foreground" /> Right</span>}
                                  hint="Ctrl+Alt+R" active={fmtAlign === 'right'} onClick={() => { setBlockAlign('right'); setOpenMenu(null); }}
                                />
                                <MenuItem
                                  label={<span className="inline-flex items-center gap-2"><AlignJustify className="h-3.5 w-3.5 text-muted-foreground" /> Justify</span>}
                                  hint="Ctrl+Alt+J" active={fmtAlign === 'justify'} onClick={() => { setBlockAlign('justify'); setOpenMenu(null); }}
                                />
                                <MenuDivider />
                                <MenuItem
                                  label={<span className="inline-flex items-center gap-2"><OutdentIcon className="h-3.5 w-3.5 text-muted-foreground" /> Outdent</span>}
                                  hint="Ctrl+[" onClick={() => { adjustBlockIndent(-24); setOpenMenu(null); }}
                                />
                                <MenuItem
                                  label={<span className="inline-flex items-center gap-2"><IndentIcon className="h-3.5 w-3.5 text-muted-foreground" /> Indent</span>}
                                  hint="Ctrl+]" onClick={() => { adjustBlockIndent(24); setOpenMenu(null); }}
                                />
                              </>
                            )}
                            {openMenu === 'insert' && (
                              <>
                                <MenuItem label={<span className="inline-flex items-center gap-2"><Minus className="h-3.5 w-3.5 text-muted-foreground" /> Horizontal Rule</span>} onClick={() => insertHorizontalRule()} />
                                <MenuItem label={<span className="inline-flex items-center gap-2"><SplitSquareHorizontal className="h-3.5 w-3.5 text-muted-foreground" /> Page Break</span>} onClick={() => insertPageBreak()} />
                                <MenuItem label={<span className="inline-flex items-center gap-2"><ImageIcon className="h-3.5 w-3.5 text-muted-foreground" /> Image</span>} onClick={() => insertImageOneClick()} />
                                {/* Table: compact Word-style grid picker (3 × 3 default) */}
                                <div className="px-3 pt-1 pb-2">
                                  <div className="mb-1.5 inline-flex items-center gap-2 text-xs font-semibold text-foreground">
                                    <Table2 className="h-3.5 w-3.5 text-muted-foreground" /> Table
                                    <span className="text-[10px] font-bold text-muted-foreground tabular-nums">{gridHover?.c ?? 3} × {gridHover?.r ?? 3}</span>
                                  </div>
                                  <div className="grid grid-cols-5 gap-1" style={{ width: 120 }}>
                                    {Array.from({ length: 25 }, (_, i) => {
                                      const r = Math.floor(i / 5) + 1;
                                      const c = (i % 5) + 1;
                                      const on = gridHover && r <= gridHover.r && c <= gridHover.c;
                                      return (
                                        <button
                                          key={i}
                                          type="button"
                                          onMouseDown={keepFocus}
                                          onMouseEnter={() => setGridHover({ r, c })}
                                          onClick={() => insertTable(r, c)}
                                          aria-label={`Insert ${c} by ${r} table`}
                                          className={'h-5 w-5 rounded-sm border transition-colors ' + (on ? 'bg-primary/25 border-primary' : 'border-border bg-muted/40 hover:bg-muted')}
                                        />
                                      );
                                    })}
                                  </div>
                                </div>
                                <MenuDivider />
                                <MenuItem label={<span className="inline-flex items-center gap-2"><StickyNote className="h-3.5 w-3.5 text-muted-foreground" /> Sticky Note</span>} onClick={() => insertStickyNote()} />
                                <MenuItem label={<span className="inline-flex items-center gap-2"><CalendarDays className="h-3.5 w-3.5 text-muted-foreground" /> Date</span>} onClick={() => insertDate()} />
                                <MenuItem label={<span className="inline-flex items-center gap-2"><Sigma className="h-3.5 w-3.5 text-muted-foreground" /> Equation</span>} onClick={() => { setEqOpen(true); setOpenMenu(null); }} />
                              </>
                            )}
                            {openMenu === 'bullets' && (
                              <>
                                {/* Fix 7 — the six bullet/list styles, each with its
                                    visual marker; the active style is highlighted. */}
                                {(Object.keys(BULLET_STYLES) as BulletStyleId[]).map((id) => (
                                  <MenuItem
                                    key={id}
                                    label={(
                                      <span className="inline-flex items-center gap-2.5">
                                        <span className="inline-flex w-6 justify-center text-sm font-bold text-foreground tabular-nums">
                                          {id === 'number' ? '1.' : BULLET_STYLES[id].glyph}
                                        </span>
                                        {BULLET_STYLES[id].label}
                                      </span>
                                    )}
                                    active={bulletListInfo.style === id}
                                    onClick={() => applyBulletStyle(id)}
                                  />
                                ))}
                                <MenuDivider />
                                <MenuItem label="Remove list" onClick={() => applyBulletStyle(null)} />
                              </>
                            )}
                          </div>
                        )}

                        {/* Edit-time overflow banner (verified bugs 6 + 10):
                            same rule as the export — these blocks WILL clip
                            on save. Offers a one-click lossless reflow. */}
                        {ENABLE_OVERFLOW_REFLOW && overflowBlocks.size > 0 && (
                          <div
                            role="alert"
                            className="mx-4 mb-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
                          >
                            <span>
                              <strong>{overflowBlocks.size}</strong>{' '}
                              {overflowBlocks.size === 1 ? 'block exceeds' : 'blocks exceed'} the page boundary and would clip on save.
                            </span>
                            <button
                              type="button"
                              className="rounded-md border border-red-400 bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700"
                              onClick={reflowAllOverflowed}
                            >
                              Reflow automatically
                            </button>
                            <button
                              type="button"
                              className="rounded-md border border-red-400 bg-white px-2 py-1 text-xs text-red-800 hover:bg-red-100 dark:bg-transparent dark:text-red-200 dark:hover:bg-red-900/40"
                              onClick={() => {
                                setOverflowBlocks(new Set());
                              }}
                            >
                              Dismiss
                            </button>
                          </div>
                        )}
                        {/* ── CANVAS + THUMB RAIL ── */}
                        <div className="flex-1 min-h-0 flex">
                          <div
                            ref={canvasWrapRef}
                            className={'flex-1 min-w-0 flex h-full w-full min-h-0 items-center justify-center overflow-auto p-4 transition-shadow ' + (imageDragOver ? 'ring-2 ring-inset ring-primary' : '')}
                            onDragOver={(e) => {
                              const hasFile = Array.from(e.dataTransfer.types).includes('Files');
                              if (hasFile) { e.preventDefault(); setImageDragOver(true); }
                            }}
                            onDragLeave={(e) => { e.preventDefault(); setImageDragOver(false); }}
                            onDrop={handleCanvasFileDrop}
                          >
                            <div className="relative m-auto shadow-[0_4px_24px_rgba(0,0,0,0.35)]" style={{ lineHeight: 0, flex: '0 0 auto' }}>
                              {isReading && (
                                <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/80">
                                  <Loader2 className="h-7 w-7 animate-spin text-primary" />
                                </div>
                              )}
                              <canvas ref={canvasRef} className="block bg-white" aria-label={`PDF page ${currentPage} preview`} />
                              {/* Overlay: notepad text blocks (bottom), object SVG +
                                  interaction layer (top) */}
                              <div
                                ref={overlayRef}
                                className="absolute inset-0"
                                style={{
                                  cursor: activeTool === 'select' ? 'default' : 'crosshair',
                                  touchAction: activeTool === 'ink' || activeTool === 'select' ? 'none' : 'auto',
                                }}
                                onPointerDown={onOverlayPointerDown}
                                onPointerMove={onOverlayPointerMove}
                                onPointerUp={onOverlayPointerUp}
                                onPointerCancel={onOverlayPointerUp}
                              >
                                {/* Notepad blocks — imperative DOM (never React children).
                                    ONE contenteditable host for the whole page: native
                                    selection can then cross paragraphs (Word behavior). */}
                                <div
                                  ref={blocksLayerRef}
                                  className="absolute inset-0 notepad-host"
                                  contentEditable={activeTool === 'select' || activeTool === 'text'}
                                  suppressContentEditableWarning
                                  spellCheck={false}
                                  aria-label="Editable text layer"
                                  role="textbox"
                                  aria-multiline="true"
                                />
                                <svg
                                  className="absolute inset-0 w-full h-full pdf-obj-svg"
                                  viewBox={`0 0 ${BASE_W} ${BASE_H}`}
                                  preserveAspectRatio="none"
                                  aria-hidden="true"
                                >
                                  {pageObjs.filter((o) => o.type !== 'image').map((o) => renderObjSvg(o, false))}
                                  {draft ? renderObjSvg(draft, true) : null}
                                  {/* marquee multi-select rect */}
                                  {marquee && (
                                    <rect
                                      x={marquee.x}
                                      y={marquee.y}
                                      width={marquee.w}
                                      height={marquee.h}
                                      fill="#7c3aed"
                                      fillOpacity={0.08}
                                      stroke="#7c3aed"
                                      strokeOpacity={0.8}
                                      strokeWidth={1}
                                      strokeDasharray="4 3"
                                    />
                                  )}
                                  {/* selection outlines (every selected object) */}
                                  {selectedObjs.filter((o) => o.type !== 'image').map((o) => (
                                    <rect
                                      key={`sel-${o.id}`}
                                      x={o.x * BASE_W - 3}
                                      y={o.y * BASE_H - 3}
                                      width={Math.max(8, (o.w ?? 0) * BASE_W) + 6}
                                      height={Math.max(8, (o.h ?? 0) * BASE_H) + 6}
                                      fill="none"
                                      stroke="#7c3aed"
                                      strokeWidth={1.5}
                                      strokeDasharray="4 3"
                                    />
                                  ))}
                                  {/* resize handle — single selection only (shapes; images
                                      use the StageImageLayer 8-point handles) */}
                                  {selectedObjs.length === 1 && selected && selected.type !== 'line' && selected.type !== 'ink' && selected.type !== 'image' && selectedBox && (
                                    <rect
                                      x={selected.x * BASE_W + Math.max(8, selectedBox.w) - 1}
                                      y={selected.y * BASE_H + Math.max(8, selectedBox.h) - 1}
                                      width={12}
                                      height={12}
                                      fill="#7c3aed"
                                      stroke="#ffffff"
                                      strokeWidth={1.5}
                                      style={{ cursor: 'nwse-resize', pointerEvents: 'auto' }}
                                      onPointerDown={(ev) => {
                                        ev.stopPropagation();
                                        try { (overlayRef.current as HTMLDivElement)?.setPointerCapture?.(ev.pointerId); } catch { /* ignore */ }
                                        dragStateRef.current = {
                                          kind: 'resize',
                                          startX: selected.x * BASE_W + Math.max(8, selectedBox.w),
                                          startY: selected.y * BASE_H + Math.max(8, selectedBox.h),
                                          orig: selected,
                                        };
                                      }}
                                    />
                                  )}
                                </svg>
                                {/* PowerPoint image layer: drag / 8-point resize /
                                    rotate / snap guides / reflow pill (images only —
                                    the layer root is click-through so text blocks and
                                    the overlay below keep working untouched) */}
                                <StageImageLayer
                                  images={stageImages}
                                  pxPerPt={pxPerPt}
                                  pageWpt={BASE_W}
                                  pageHpt={BASE_H}
                                  selectedIds={selectedIds}
                                  snapBlocks={pageBlockGeoms}
                                  marginPt={36}
                                  onSelect={stageSelect}
                                  onChange={handleStageImagesChange}
                                  onReflow={bumpReflow}
                                  onDuplicate={stageDuplicate}
                                  onDelete={stageDelete}
                                />
                                {/* Insert + objects: editable tables + sticky notes
                                    (click-through root — text blocks below keep working) */}
                                <TableNoteLayer
                                  pxPerPt={pxPerPt}
                                  pageWpt={BASE_W}
                                  pageHpt={BASE_H}
                                  selectedIds={selectedIds}
                                  onSelect={stageSelect}
                                  onPatch={(id, patch, commit) => patchObject(id, patch as Partial<EditObj>, commit)}
                                  onDelete={deleteObjectById}
                                  tables={pageTables}
                                  notes={pageNotes}
                                />
                                {/* PowerPoint-style floating toolbar above the selection */}
                                {selUnion && !imagesOnlySelection && (() => {
                                  const cx = Math.min(0.9, Math.max(0.1, ((selUnion.x + selUnion.w / 2) / BASE_W) * 100));
                                  const above = selUnion.y / BASE_H > 0.12;
                                  const topPct = above
                                    ? Math.max(2, (selUnion.y / BASE_H) * 100)
                                    : Math.min(97, ((selUnion.y + selUnion.h) / BASE_H) * 100);
                                  return (
                                    <div
                                      role="toolbar"
                                      aria-label="Selected object actions"
                                      className="absolute z-20 flex items-center gap-0.5 rounded-xl border border-border bg-card/95 dark:bg-slate-900/95 shadow-lg backdrop-blur px-1 py-1"
                                      style={{
                                        left: `${cx}%`,
                                        top: `${topPct}%`,
                                        transform: above ? 'translate(-50%, calc(-100% - 6px))' : 'translate(-50%, 6px)',
                                      }}
                                      onPointerDown={(e) => e.stopPropagation()}
                                    >
                                      {selectedObjs.length >= 2 && !allGrouped && (
                                        <button
                                          type="button"
                                          onClick={groupSelection}
                                          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-bold text-foreground hover:bg-muted/60 transition-colors"
                                          title="Group — move and delete these together"
                                        >
                                          <Combine className="h-3.5 w-3.5" /> Group
                                        </button>
                                      )}
                                      {allGrouped && (
                                        <button
                                          type="button"
                                          onClick={ungroupSelection}
                                          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-bold text-foreground hover:bg-muted/60 transition-colors"
                                          title="Ungroup"
                                        >
                                          <Layers className="h-3.5 w-3.5" /> Ungroup
                                        </button>
                                      )}
                                      {/* Table row/column quick ops (Insert + tables) */}
                                      {selectedObjs.length === 1 && selected?.type === 'table' && (
                                        <>
                                          <span className="mx-0.5 h-5 w-px bg-border" aria-hidden="true" />
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const nextCells = [...(selected.cells ?? [])];
                                              for (let c = 0; c < (selected.cols ?? 1); c++) nextCells.push('');
                                              patchObject(selected.id, { rows: (selected.rows ?? 1) + 1, cells: nextCells }, true);
                                            }}
                                            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-bold text-foreground hover:bg-muted/60 transition-colors"
                                            title="Add row"
                                          >
                                            <Plus className="h-3.5 w-3.5" /> Row
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const rows = Math.max(1, (selected.rows ?? 1) - 1);
                                              patchObject(selected.id, { rows, cells: (selected.cells ?? []).slice(0, rows * (selected.cols ?? 1)) }, true);
                                            }}
                                            disabled={(selected.rows ?? 1) <= 1}
                                            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-bold text-foreground hover:bg-muted/60 transition-colors disabled:opacity-30 disabled:pointer-events-none"
                                            title="Remove row"
                                          >
                                            <Minus className="h-3.5 w-3.5" /> Row
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const old = selected.cells ?? [];
                                              const rows = selected.rows ?? 1;
                                              const cols = selected.cols ?? 1;
                                              const next: string[] = [];
                                              for (let r = 0; r < rows; r++) {
                                                for (let c = 0; c < cols; c++) next.push(old[r * cols + c] ?? '');
                                                next.push('');
                                              }
                                              patchObject(selected.id, { cols: cols + 1, cells: next }, true);
                                            }}
                                            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-bold text-foreground hover:bg-muted/60 transition-colors"
                                            title="Add column"
                                          >
                                            <Plus className="h-3.5 w-3.5" /> Col
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const old = selected.cells ?? [];
                                              const rows = selected.rows ?? 1;
                                              const cols = Math.max(1, (selected.cols ?? 1) - 1);
                                              const next: string[] = [];
                                              for (let r = 0; r < rows; r++) {
                                                for (let c = 0; c < cols; c++) next.push(old[r * (selected.cols ?? 1) + c] ?? '');
                                              }
                                              patchObject(selected.id, { cols, cells: next }, true);
                                            }}
                                            disabled={(selected.cols ?? 1) <= 1}
                                            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-bold text-foreground hover:bg-muted/60 transition-colors disabled:opacity-30 disabled:pointer-events-none"
                                            title="Remove column"
                                          >
                                            <Minus className="h-3.5 w-3.5" /> Col
                                          </button>
                                        </>
                                      )}
                                      <button
                                        type="button"
                                        onClick={duplicateSelection}
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
                                        title="Duplicate (Ctrl+D)"
                                        aria-label="Duplicate selection"
                                      >
                                        <Copy className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={deleteSelection}
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                                        title="Delete"
                                        aria-label="Delete selection"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  );
                                })()}
                              </div>
                            </div>
                          </div>
                          {/* Scrollable page-thumbnail rail — every page of a
                              multi-page PDF shows as a small, clickable thumbnail
                              beside the canvas. Lazy-rendered through a sequential
                              queue with a capped cache, so even 1000-page files
                              scroll smoothly (single-page docs: hidden). */}
                          <PdfPageThumbRail
                            pdfDoc={thumbRailDoc}
                            numPages={displayNumPages}
                            pageNum={currentPage}
                            onSelect={(n) => { flushBlocks(); setCurrentPage(n); setSelectedIds([]); }}
                            ariaLabel="PDF pages"
                          />
                        </div>
                      </div>
                    }
                    /* ── RIGHT: lean settings — zoom, page, undo/redo.
                       All tools + formatting live in the ribbon above the
                       page, and a floating toolbar sits on the selection. ── */
                    rightPane={
                      <div className="w-full">
                        {/* View: zoom — shared control, same in every tool */}
                        <div className="py-4 border-b border-border/70">
                          <SectionLabel>Zoom</SectionLabel>
                          <PdfSettingsZoom
                            zoom={zoom}
                            onZoomChange={(z) => setZoom(z)}
                            min={0.4}
                            max={3}
                            onFit={() => setZoom(1)}
                          />
                        </div>

                        {/* Page navigation — shared control, same in every tool.
                            displayNumPages includes user-inserted blank pages. */}
                        <div className="py-4 border-b border-border/70">
                          <SectionLabel>Page</SectionLabel>
                          <PdfSettingsPageNav
                            page={currentPage}
                            numPages={displayNumPages}
                            onPageChange={(n) => { flushBlocks(); setCurrentPage(n); setSelectedIds([]); }}
                          />
                        </div>

                        {/* Sticky notes: include / exclude from the saved PDF */}
                        <div className="py-4 border-b border-border/70">
                          <SectionLabel>Sticky Notes</SectionLabel>
                          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                            <input
                              type="checkbox"
                              checked={includeNotes}
                              onChange={(e) => setIncludeNotes(e.target.checked)}
                              className="h-4 w-4 accent-[var(--color-primary, #7c3aed)]"
                              aria-label="Include sticky notes in the saved PDF"
                            />
                            Include sticky notes in the saved PDF
                          </label>
                        </div>

                        {/* Fix 5 — Page background color: updates the on-screen
                            page instantly and exports as the bottom layer, with
                            white-out masks matching the chosen color. */}
                        <div className="py-4 border-b border-border/70">
                          <SectionLabel>Page Background</SectionLabel>
                          <div className="flex items-center gap-2">
                            <label
                              className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border cursor-pointer"
                              title="Page background color"
                              aria-label="Pick the page background color"
                            >
                              <span className="h-5 w-5 rounded-sm border border-border" style={{ backgroundColor: pageBgByPage[currentPage] ?? '#ffffff' }} />
                              <input
                                type="color"
                                value={pageBgByPage[currentPage] ?? '#ffffff'}
                                onChange={(e) => applyPageBg(currentPage, e.target.value)}
                                className="absolute inset-0 opacity-0 cursor-pointer"
                                aria-label="Page background color picker"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => applyPageBgToAll(pageBgByPage[currentPage] ?? '#ffffff')}
                              className="h-9 rounded-md border border-border px-2.5 text-xs font-semibold text-foreground hover:bg-muted/60 transition-colors"
                              title="Apply this background color to every page"
                            >
                              All pages
                            </button>
                            <button
                              type="button"
                              onClick={() => applyPageBg(currentPage, null)}
                              disabled={!pageBgByPage[currentPage]}
                              className="h-9 rounded-md border border-border px-2.5 text-xs font-semibold text-muted-foreground hover:bg-muted/60 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                              title="Reset this page to its original background"
                            >
                              Reset
                            </button>
                          </div>
                          <p className="mt-1.5 text-[10px] text-muted-foreground">
                            Tints the whole page on screen and in the saved PDF — white-out masks match automatically.
                          </p>
                        </div>

                        <div className="py-4 border-b border-border/70">
                          <p className="text-[10px] text-muted-foreground">
                            {totalBlocks + totalObjects} edit{totalBlocks + totalObjects === 1 ? '' : 's'} · page {currentPage}: {pageBlocks.length} paragraph{pageBlocks.length === 1 ? '' : 's'}, {pageObjs.length} object{pageObjs.length === 1 ? '' : 's'}
                          </p>
                        </div>

                        {/* Quick legend: what the mouse does right now */}
                        <div className="py-4">
                          <SectionLabel>Mouse</SectionLabel>
                          <p className="text-[11px] text-muted-foreground leading-relaxed">
                            {activeTool === 'select'
                              ? 'Click a paragraph to place the cursor — type, backspace, Enter, select and highlight · click an object to move it · drag empty space to multi-select · click empty space to start new text.'
                              : activeTool === 'text'
                                ? 'Click the page to start typing.'
                                : activeTool === 'ink'
                                  ? 'Drag to draw.'
                                  : 'Drag on the page.'}
                          </p>
                        </div>

                        {error && !isProcessing && (
                          <div className="mt-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                            {error}
                          </div>
                        )}
                      </div>
                    }
                    actionLabel={actionLabel}
                    onAction={handleSave}
                    isProcessing={isProcessing}
                    actionDisabled={!numPages || (totalObjects === 0 && totalBlocks === 0)}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : `${totalBlocks + totalObjects} edit${totalBlocks + totalObjects === 1 ? '' : 's'} on ${displayNumPages || '?'} page${displayNumPages === 1 ? '' : 's'}`}
                  />
                  {shortcuts.modal}
                  {/* ── Equation bar (Insert + menu): common math symbols + smart
                      formatting (sqrt, +/-, <=, >=, !=, ^n, _n) with live preview ── */}
                  {eqOpen && (
                    <div
                      role="dialog"
                      aria-label="Insert equation"
                      className="fixed bottom-6 left-1/2 z-[230] w-[min(600px,92vw)] -translate-x-1/2 rounded-xl border border-border bg-card/95 dark:bg-slate-900/95 shadow-xl backdrop-blur"
                    >
                      <div className="flex items-center gap-1 border-b border-border/60 px-2 py-1.5">
                        {['\u00B1', '\u00D7', '\u00F7', '\u221A', '\u2211', '\u03C0', '\u2264', '\u2265', '\u2260', '\u00BD', '\u221E', '\u00B0', '\u00B2', '\u00B3'].map((sym) => (
                          <button
                            key={sym}
                            type="button"
                            onClick={() => setEqText((t) => t + sym)}
                            className="h-7 min-w-7 rounded-md px-1 text-sm font-semibold text-foreground hover:bg-muted/60 transition-colors"
                            aria-label={`Insert ${sym}`}
                          >
                            {sym}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setEqOpen(false)}
                          className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
                          aria-label="Close equation bar"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="px-3 py-2">
                        <input
                          type="text"
                          value={eqText}
                          onChange={(e) => setEqText(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); insertEquationText(); } }}
                          placeholder="Type an equation — sqrt(x), a^2, x_1, +/-, <= — or tap a symbol"
                          aria-label="Equation input"
                          className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                          autoFocus
                        />
                        <div className="mt-2 flex items-center justify-between gap-3">
                          <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                            Preview: <span className="font-semibold text-foreground">{formatEquation(eqText) || '\u2014'}</span>
                          </p>
                          <Button
                            type="button"
                            size="sm"
                            onClick={insertEquationText}
                            disabled={!formatEquation(eqText).trim()}
                            className="rounded-full px-4"
                          >
                            Insert into text
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                  </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (desktop lg+ uses inline sidebar) ── */}
              {pdfFile && !resultBlobUrl && (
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
                    className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-lg active:scale-95 transition-transform"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
                    Settings
                  </button>
                </>
              )}
          </div>
        </section>

        {belowContent ? belowContent(!!pdfFile) : null}

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}

// Helper used only by the ribbon's bullet-active flag when the focused block
// element is not mounted (e.g. right after a page switch).
function collectBlockSegmentsFromHtml(html: string): BlockSeg[] {
  const root = document.createElement('div');
  root.innerHTML = html;
  return collectBlockSegments(root);
}
