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
import {
  RotateCw, ArrowUp, ArrowDown, FileDown, Search, Crop, Replace,
  AlignHorizontalJustifyStart, AlignHorizontalJustifyCenter, AlignHorizontalJustifyEnd,
  AlignVerticalJustifyStart, AlignVerticalJustifyCenter, AlignVerticalJustifyEnd,
  ArrowLeftRight, ArrowUpDown,
  FlipHorizontal, FlipVertical, Lock, Unlock,
} from 'lucide-react';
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
import { extractPdfTextItems } from '@/lib/pdf-text-items';
import { loadPdfjs } from '@/lib/pdfjs';
import {
  collectBlockSegments, segmentsToPlainText, plainTextToHtml,
  buildPageParagraphs, wrapSegmentsToVisualLines,
  sanitizeWinAnsi, cssColorToHex, hexToRgb,
  toggleBulletListLines, LIST_MARKER_RE, BULLET_STYLES,
  looksLikeUrl, normalizeUrl,
  type NotepadBlock, type BlockSeg, type BulletStyleId, type SegStyleKey,
} from '@/lib/notepad-blocks';
import { splitBlockSegmentsAtLines, joinBlockHtml, type SplitBlockResult } from '@/lib/notepad-split';
import { preloadFontkitFont, fontkitFontLoaded, fontkitMeasureLineCount } from '@/lib/pdf-metrics';
import {
  defaultImageRect, readJpegExifOrientation,
  solveDerivedLayoutResult, REFLOW_GAP_PT, SMART_WRAP_MIN_PT,
  computeOverflowingBlocks, shiftPageRecords, shiftPageSet, shiftPageStringRecord,
  shiftPageKeyedRecord,
  removePageRecords, removePageKeyedRecord, removePageSet,
  reorderPageRecords, reorderPageKeyedRecord, reorderPageSet,
  splitTableRows,
  type SolverBlock, type SolverObstacle, type SolverOffset, type SolverResult,
  type SolverOptions,
  type StageImageObj, type BlockGeom,
} from '@/lib/doc-stage';
import {
  PAGE_SIZE_PRESETS, getPageSizePreset, parseCustomSizeMM, formatSizeMm, MM_TO_PT,
} from '@/lib/page-sizes';
import { drawStageImageOnPage, type EmbedCacheEntry } from '@/lib/stage-image-export';
import StageImageLayer from '@/components/shared/StageImageLayer';
import TableNoteLayer from '@/components/shared/TableNoteLayer';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// (Tool-specific marketing data lives in each tool client — pdf-edit-engine
//  renders only the interactive editing experience plus the `belowContent` slot.)
// ─── Editor types ────────────────────────────────────────────────────────────
// AUDIT E7.1 — upper bound for a single paste: beyond this the synchronous
// DOM insert plus ~50 JSON snapshots of the result freeze the tab.
const MAX_PASTE_CHARS = 1_000_000;

// FINAL PHASE 7 (audit FIX 3) — the top margin (pt) where a story
// continuation block sits on its continuation page. Single source of truth:
// the reflow splitter places new continuations at exactly this y, and
// propagateStory re-seats drifted cross-page continuations back to it, so a
// head edit can never leave a page-2 segment stranded mid-page.
const STORY_CONT_TOP_PT = 36;

/**
 * FIX 1.3 — continuation/story re-seat target. NEVER blindly pin a block to
 * `STORY_CONT_TOP_PT`: the target is floored below every non-coverHolder
 * block that starts above the continuation zone (fixpoint — raising the
 * target can expose more blocks) plus REFLOW_GAP_PT clearance, so multiple
 * continuations or stories landing on the same page stack cleanly with
 * >= REFLOW_GAP_PT clearance instead of colliding at y = 36.
 */
function continuationTopPt(
  arr: NotepadBlock[],
  heightOf: (b: NotepadBlock) => number,
  excludeStoryId?: string,
): number {
  let targetY = STORY_CONT_TOP_PT;
  for (let guard = 0; guard < 8; guard++) {
    let maxBottom = 0;
    for (const nb of arr) {
      if (nb.coverHolder) continue;
      if (excludeStoryId && nb.storyId === excludeStoryId) continue;
      if (nb.y >= targetY) continue; // starts at/below the continuation zone
      maxBottom = Math.max(maxBottom, nb.y + heightOf(nb));
    }
    const next = Math.max(STORY_CONT_TOP_PT, maxBottom + REFLOW_GAP_PT);
    if (next <= targetY) break;
    targetY = next;
  }
  return targetY;
}

// FINAL PHASE 5c (audit FIX 4) — live reflow while typing. When TRUE, the
// debounced auto-reflow may split the block the user is TYPING IN after a
// typing pause, and the caret follows the text onto the continuation page
// (Word behavior). Safeguards: the user must have paused (no keystroke for
// the arm window), the caret must sit at the very END of the block (never
// mid-edit), and the stale head element is discarded so no keystroke can
// sync the pre-split content back over the trimmed record. Flip to FALSE to
// revert to the original click-away-only behavior instantly.
const ENABLE_LIVE_REFLOW = true;
// FIX 2 — instant Word-speed reflow: the cascade arms within one frame
// burst (60 ms) of typing/pausing and retries at 32 ms — no perceptible
// delay. Mid-word safety comes from the keydown cancel + the caret-at-end
// probe, not from a long debounce.
const LIVE_REFLOW_ARM_MS = 60;
const LIVE_REFLOW_RETRY_MS = 32;

// AUDIT A1.1 — these were declared inside the component body: a new identity
// every render remounted their whole DOM subtrees on unrelated re-renders
// (hover flicker in open dropdowns). All are stateless → module scope.
const keepFocus = (e: React.MouseEvent) => e.preventDefault();

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">{children}</p>
);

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
  // FINAL PHASE 15b/15c — image mirror + object lock. Flip mirrors about the
  // box center in BOTH the preview (CSS scale) and the export (scale operator);
  // locked objects cannot be dragged, resized, rotated, nudged or deleted.
  flipH?: boolean;
  flipV?: boolean;
  locked?: boolean;
  // Table fields (type 'table' — Insert + menu): uniform grid of editable cells
  rows?: number;
  cols?: number;
  cells?: string[]; // row-major plain text
  cellFontSize?: number;
  // Sticky-note fields (type 'note' — Insert + menu)
  collapsed?: boolean;
  // Anchored box objects (highlight / whiteout): the notepad block this box
  // visually belongs to. When text reflow pushes that block (displayDy), the
  // box follows — hit-testing, the preview, the floating toolbar and the PDF
  // export all read the SAME derived offset, so what you click is what you
  // see and what you save.
  anchorBlockId?: string;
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

/** Parse "2-4" / "3" into a validated list of display pages (null = invalid). */
function parsePageRange(input: string, max: number): number[] | null {
  const t = input.trim();
  if (!t) return null;
  let lo: number;
  let hi: number;
  const m = t.match(/^(\d+)\s*[-\u2013]\s*(\d+)$/);
  if (m) {
    lo = parseInt(m[1], 10);
    hi = parseInt(m[2], 10);
  } else if (/^\d+$/.test(t)) {
    lo = hi = parseInt(t, 10);
  } else {
    return null;
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return null;
  if (lo > hi) { const tmp = lo; lo = hi; hi = tmp; }
  if (lo < 1 || hi > max) return null;
  const out: number[] = [];
  for (let i = lo; i <= hi; i++) out.push(i);
  return out;
}

// ─── Page numbers + header/footer (FINAL PHASE 8 — pure helpers) ────────────

export type PageNumberFormat = 'x' | 'x-of-y' | 'x-slash-y' | 'page-x' | 'page-x-of-y';

/** Render "3 of 10"-style labels for the chosen format. */
export function formatPageNumber(format: PageNumberFormat, n: number, total: number): string {
  switch (format) {
    case 'x': return `${n}`;
    case 'x-of-y': return `${n} of ${total}`;
    case 'x-slash-y': return `${n} / ${total}`;
    case 'page-x': return `Page ${n}`;
    case 'page-x-of-y': return `Page ${n} of ${total}`;
    default: return `${n}`;
  }
}

/** Replace {page} {pages} {date} {title} placeholders (unknowns stay). */
export function expandPlaceholders(
  text: string,
  vars: { page: number; pages: number; date: string; title: string },
): string {
  return text
    .replace(/\{page\}/g, String(vars.page))
    .replace(/\{pages\}/g, String(vars.pages))
    .replace(/\{date\}/g, vars.date)
    .replace(/\{title\}/g, vars.title);
}

export interface PageNumberSettings {
  enabled: boolean;
  format: PageNumberFormat;
  position: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
  fontSize: number;
  fontId: string;
  color: string;
  marginPt: number;
  skipFirst: boolean;
  startNumber: number;
  headerText: string;
  headerPosition: 'left' | 'center' | 'right';
  headerMarginPt: number;
  footerText: string;
  footerPosition: 'left' | 'center' | 'right';
  footerMarginPt: number;
}

export const PAGE_NUMBER_DEFAULTS: PageNumberSettings = {
  enabled: false,
  format: 'x-of-y',
  position: 'bottom-center',
  fontSize: 10,
  fontId: 'helvetica',
  color: '#111111',
  marginPt: 20,
  skipFirst: false,
  startNumber: 1,
  headerText: '',
  headerPosition: 'center',
  headerMarginPt: 15,
  footerText: '',
  footerPosition: 'center',
  footerMarginPt: 15,
};

/** Shared layout for one overlay text (page number / header / footer). */
export function overlayTextPos(
  band: 'top' | 'bottom',
  pos: 'left' | 'center' | 'right',
  marginPt: number,
  size: number,
  textW: number,
  pageW: number,
  pageH: number,
): { x: number; yTop: number } {
  const x = pos === 'left' ? marginPt : pos === 'center' ? Math.max(marginPt, (pageW - textW) / 2) : Math.max(0, pageW - marginPt - textW);
  const yTop = band === 'top' ? marginPt : Math.max(0, pageH - marginPt - size);
  return { x, yTop };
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
 * FIX 5 — insert the ONE inter-word space a live DOM merge junction consumed
 * (Backspace at offset 0 / Forward Delete at the block end / cross-paragraph
 * delete). When the host's retained text ends with a word character (never
 * whitespace or '-') and the moved content starts with a word character, a
 * single ' ' text node goes between them — "the" + "cursor" can never fuse
 * into "thecursor" in the merged paragraph. Punctuation / hyphen / whitespace
 * seams join untouched, exactly like joinBlockHtml's seam rule.
 */
function insertMergeSpace(host: HTMLElement, movedFirst: Node | null, hostTextBefore: string): void {
  try {
    if (!movedFirst) return;
    const headEndsWord = /[^\s-]$/.test(hostTextBefore);
    const firstText = movedFirst.nodeType === Node.TEXT_NODE
      ? (movedFirst.textContent ?? '')
      : ((movedFirst as HTMLElement).textContent ?? '');
    const tailStartsWord = /^[^\s\u200B.,;:!?)}]/.test(firstText);
    if (headEndsWord && tailStartsWord) {
      host.insertBefore(document.createTextNode(' '), movedFirst);
    }
  } catch { /* spacing must never break a merge */ }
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

/** Cover-color sampling core — canvas-parameterized so the OFFSCREEN page
 *  build (ensurePageBuilt) can sample the right page's pixels: the visible
 *  canvas belongs to the DISPLAYED page and would answer every probe with
 *  the wrong page's colors. */
function sampleCoverColorOnCanvas(
  ctx: CanvasRenderingContext2D, cw: number, chh: number,
  rx: number, ry: number, rw: number, rh: number,
): string {
  try {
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
}

/** Item-visibility core — canvas-parameterized twin of the probe the visible
 *  render uses (see sampleCoverColorOnCanvas for why). */
function isItemInvisibleOnCanvas(
  ctx: CanvasRenderingContext2D, cw: number, ch: number,
  it: { leftF: number; topF: number; wF: number; hF: number },
): boolean {
  try {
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
}

/** Caret-at-end probe for the LIVE reflow safeguard: the split may only
 *  happen under a live caret when the user is APPENDING text (caret at the
 *  very end of the focused block) — never mid-edit. */
function caretAtFocusedBlockEnd(): boolean {
  try {
    const sel = window.getSelection();
    if (!sel || !sel.isCollapsed || sel.rangeCount === 0) return false;
    const r = sel.getRangeAt(0);
    const node = r.endContainer;
    const el = (node.nodeType === Node.TEXT_NODE ? node.parentElement : (node as HTMLElement))?.closest('[data-notepad-block]') as HTMLElement | null;
    if (!el) return false;
    const probe = document.createRange();
    probe.selectNodeContents(el);
    probe.setEnd(r.endContainer, r.endOffset);
    // FIX 2 — strip trailing newlines and zero-width spaces from BOTH sides:
    // a trailing <br> / zero-width space at the end of the block must never
    // read as "mid-paragraph" and block (or worse, mis-judge) a live split.
    const stripTail = (s: string) => s.replace(/[\n\u200B]+$/, '');
    return stripTail(probe.toString()).length >= stripTail(el.textContent ?? '').length;
  } catch {
    return false;
  }
}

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
 */
function dedupeOverlappingItems(items: { baselineTopF: number; leftF: number; wF: number }[]): typeof items {
  const kept: typeof items = [];
  for (const it of items) {
    let dupIdx = -1;
    for (let i = 0; i < kept.length; i++) {
      const k = kept[i];
      if (Math.abs(k.baselineTopF - it.baselineTopF) > 0.004) continue;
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

/**
 * Derived vertical offset (pt, top-left down) an anchored box object
 * (highlight / whiteout) inherits from its anchor block's derived-layout
 * solve. 0 when the object is unanchored, the anchor block is gone, or the
 * provided solve has no entry for it. Every consumer — hit-test, preview
 * SVG, floating toolbar, PDF export — reads the SAME value, so what you
 * click is what you see and what you save.
 */
function anchoredObjDy(o: EditObj, offsets?: Map<string, SolverOffset> | null): number {
  if (!o.anchorBlockId) return 0;
  if (o.type !== 'highlight' && o.type !== 'whiteout') return 0;
  return offsets?.get(o.anchorBlockId)?.dy ?? 0;
}

/** FINAL PHASE 9c — select [charIndex, charIndex+length) inside a block's
 *  DOM text (TreeWalker across inline styled runs) so a find match becomes a
 *  real, visible text selection in the contenteditable layer. */
function selectTextMatch(el: HTMLElement, charIndex: number, length: number): boolean {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let node: Node | null = null;
  let pos = 0;
  let sN: Text | null = null;
  let sO = 0;
  let eN: Text | null = null;
  let eO = 0;
  while ((node = walker.nextNode())) {
    const tn = node as Text;
    const nodeEnd = pos + tn.data.length;
    if (!sN && charIndex < nodeEnd) {
      sN = tn;
      sO = charIndex - pos;
    }
    if (sN && charIndex + length <= nodeEnd) {
      eN = tn;
      eO = charIndex + length - pos;
      break;
    }
    pos = nodeEnd;
  }
  if (!sN) return false;
  const sel = window.getSelection();
  if (!sel) return false;
  try {
    const r = document.createRange();
    r.setStart(sN, sO);
    if (eN) r.setEnd(eN, eO);
    else r.setEnd(sN, Math.min(sN.data.length, sO + length));
    sel.removeAllRanges();
    sel.addRange(r);
    return true;
  } catch {
    return false;
  }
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
  // FINAL PHASE 5/6 — page-ops panel state.
  const [blankSizeId, setBlankSizeId] = useState('a4');
  const [blankCustom, setBlankCustom] = useState('');
  const [resizeSizeId, setResizeSizeId] = useState('a4');
  const [resizeCustom, setResizeCustom] = useState('');
  const [resizeScope, setResizeScope] = useState<'current' | 'all' | 'range'>('current');
  const [resizeRange, setResizeRange] = useState('');
  const [resizeMode, setResizeMode] = useState<'stretch' | 'center' | 'preserve'>('stretch');
  const [extractRange, setExtractRange] = useState('');
  const [marginId, setMarginId] = useState('normal');
  const [marginCustom, setMarginCustom] = useState('');
  const [marginScope, setMarginScope] = useState<'current' | 'all'>('current');
  // FINAL PHASE 8 — page numbers + header/footer settings (one snapshot field).
  const [pnSettings, setPnSettings] = useState<PageNumberSettings>(PAGE_NUMBER_DEFAULTS);
  const pnSettingsRef = useRef<PageNumberSettings>(PAGE_NUMBER_DEFAULTS);
  useEffect(() => { pnSettingsRef.current = pnSettings; }, [pnSettings]);
  // FINAL PHASE 9 — clipboard (objects + focused block), select-all and find.
  const clipboardRef = useRef<{ objects: EditObj[]; blocks: NotepadBlock[]; page: number }>({ objects: [], blocks: [], page: 1 });
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  // TEST_38 — Replace All: the find bar grows a replace field and a one-shot
  // "Replace all" action over EVERY block on EVERY page (markup-preserving).
  const [replaceQuery, setReplaceQuery] = useState('');
  const [replaceMsg, setReplaceMsg] = useState('');
  const [findResults, setFindResults] = useState<Array<{ page: number; blockId: string; index: number; length: number; snippet: string }>>([]);
  const [findIndex, setFindIndex] = useState(0);
  const findInputRef = useRef<HTMLInputElement | null>(null);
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
  // FINAL PHASE 14 fix — while an undo/redo snapshot is being applied, the
  // canvas builder may legitimately build a page the snapshot left unbuilt
  // (e.g. the page revealed by a delete-undo). That rebuild must NOT push a
  // snapshot — it would truncate the redo stack and make the pre-op state
  // unreachable (every undo re-applied the same post-op state).
  const historyApplyingRef = useRef(false);
  // AUDIT B2 — set by page ops: the lazy builder's import for the page a
  // page op REVEALED must fold into the op's own snapshot instead of
  // pushing its own (which ate the user's first undo as a no-op).
  const foldNextBuildPushRef = useRef(false);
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
  const [reflowTick, setReflowTick] = useState(0);
  // Last solve's per-block dy values — compared after every solve so anchored
  // box objects (highlights/whiteouts rendered through React) re-render when
  // the layout actually moved (blocks restyle imperatively; the SVG does not).
  const anchoredDysRef = useRef<Map<string, number>>(new Map());
  // FINAL PHASE 12b — solver input hash: when the (blocks, obstacles) inputs
  // and the page are IDENTICAL to the last solve, the offsets are identical
  // too — skip the walk and the restyle entirely (~2x faster re-solves on
  // dense pages). Reset on any document rebuild (pdfReadyTick).
  const solverHashRef = useRef<{ key: string; page: number }>({ key: '', page: 0 });
  useEffect(() => { solverHashRef.current = { key: '', page: 0 }; }, [pdfReadyTick]);
  // Bottom-overflow detection (current page): ids of blocks pushed past the
  // printable bottom by the derived-layout solve. The SAME pure rule the
  // export warning uses (computeOverflowingBlocks, height - 4 convention).
  const [overflowIds, setOverflowIds] = useState<Set<string>>(new Set());
  const overflowIdsRef = useRef<Set<string>>(new Set());
  // FINAL PHASE 5c/5d — Word-style AUTO reflow. When the solve reports
  // bottom-overflow and the user is NOT typing, a 500 ms debounce hands the
  // overflow to the SAME splitter the banner button uses. The toggle restores
  // banner-only manual behavior (spec Test 8: auto OFF → banner, no split).
  const [autoReflowEnabled, setAutoReflowEnabled] = useState(true);
  const autoReflowEnabledRef = useRef(true);
  useEffect(() => { autoReflowEnabledRef.current = autoReflowEnabled; }, [autoReflowEnabled]);
  const autoReflowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoReflowBusyRef = useRef(false);
  // FIX 4 — zero-lag live reflow: typing/paste arm this kick; the scheduled
  // frame-throttled resolve consumes it IN THE SAME rAF tick and fires the
  // overflow cascade immediately when the solve reports overflow, auto-reflow
  // is on, no cascade is busy and the caret sits at the focused block's end.
  const pendingLiveReflowRef = useRef(false);
  // Late-bound reflowOverflowNow (declared further down the component body —
  // a direct reference would be a temporal-dead-zone crash in scheduleResolve).
  const reflowOverflowNowRef = useRef<((opts?: { liveCaretBlockId?: string | null }) => Promise<void>) | null>(null);
  // Audit FIX 1 — re-arm tick. The trigger effect only re-runs when one of
  // its deps changes, and while the caret is live it early-returns on the
  // LIVE blockLayerFocused() check WITHOUT scheduling the debounce. Blur
  // (empty canvas / outside click) fires no dep change at all, so the
  // overflow detected during typing never re-armed the timer and the
  // auto-split silently never ran. Every flush (typing quiet period AND the
  // post-blur flush) bumps this tick so the effect re-evaluates; its own
  // guards (toggle, processing, focus, busy) still own every decision.
  const [autoReflowArmTick, setAutoReflowArmTick] = useState(0);
  useEffect(() => () => { if (autoReflowTimerRef.current) clearTimeout(autoReflowTimerRef.current); }, []);
  const pendingImageClickRef = useRef<{ x: number; y: number } | null>(null);
  // Insert + menu state: user-inserted blank pages (Page Break), ribbon
  // dropdowns, equation bar and the sticky-note export toggle.
  const insertedPagesRef = useRef<Set<number>>(new Set());
  // FINAL PHASE 9/10 — display pages the REFLOW created on its own (split
  // continuations). Only these may ever be auto-removed by the pull-up
  // cleanup; pages the user created (Add blank page / Page Break / Duplicate)
  // are never touched. Travels with the history snapshot.
  const autoCreatedPagesRef = useRef<Set<number>>(new Set());
  // FINAL PHASE 9 — pull-up is defined AFTER flushBlocks (it needs the
  // splitter + measure helpers declared further down); flushBlocks reaches
  // it through this ref so the hook order stays render-safe.
  const pullUpStoryRef = useRef<((id: string) => void) | null>(null);
  const cleanupEmptyAutoPagesRef = useRef<(() => void) | null>(null);
  const [insertedPageCount, setInsertedPageCount] = useState<number>(0);
  // ── FINAL PHASE 5/6 — page operations model ──
  // pagePdfMapRef is THE display→source map: display page d → original pdf.js
  // page (1-based), 0 = user-inserted blank. Every page op (delete, blank,
  // duplicate, reorder) renumbers display pages via the pure doc-stage helpers
  // and updates this map, so preview, thumbnails and the export assembly all
  // share one source of truth. Page-level decorations (rotation, blank size,
  // resize override) travel with their pages through the same re-keying.
  const pagePdfMapRef = useRef<Record<number, number>>({});
  const pageRotationRef = useRef<Record<number, number>>({});
  const blankPageSizeRef = useRef<Record<number, { w: number; h: number }>>({});
  const pageResizeRef = useRef<Record<number, { w: number; h: number }>>({});
  // Resize MODE per page: stretch (scale content), center (move inward),
  // preserve (size only). Orientation swaps use 'fit' internally.
  const pageResizeModeRef = useRef<Record<number, 'stretch' | 'center' | 'preserve' | 'fit'>>({});
  // Version bump for UI mirrors that read the refs above during render.
  const [pageOpsVersion, setPageOpsVersion] = useState(0);
  const bumpPageOps = useCallback(() => setPageOpsVersion((v) => v + 1), []);
  // Bytes of the LAST completed export (invalidated by any new edit) — the
  // extract-pages feature splits the fully edited PDF.
  const lastExportBytesRef = useRef<Uint8Array | null>(null);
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
    // FIX 7 — TRUE when a notepad TEXT block held the caret when this press
    // started: the click-off on empty canvas must only blur/flush that block,
    // never also drop a stray new text block under the release point.
    wasTextFocusedOnDown?: boolean;
  }>(null);
  // FIX 6 — cached <img> elements for the thumbnail overlay painter (src →
  // decoded image). Painted only once complete; loads warm asynchronously.
  const thumbImgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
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
  // AUDIT FIX 4 — last user input timestamp for the live-reflow pause guard.
  const lastUserInputAtRef = useRef<number>(0);
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // AUDIT A6.1 — find-result retry chain timer, cleared on unmount.
  const findRetryTimerRef = useRef<number | null>(null);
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
      if (findRetryTimerRef.current != null) { clearTimeout(findRetryTimerRef.current); findRetryTimerRef.current = null; }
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

  // The notepad block an anchored box (highlight/whiteout) should follow:
  // the non-holder block with the largest overlap area under the given pt
  // rect. Null when no block sits under it — the box then stays at its
  // natural position and never moves with reflow.
  const anchorBlockIdFor = useCallback((page: number, rx: number, ry: number, rw: number, rh: number): string | null => {
    let best: string | null = null;
    let bestArea = 0;
    for (const b of blocksRef.current[page] ?? []) {
      if (b.coverHolder) continue;
      const bh = Math.max(1, pageHeightCacheRef.current.get(b.id) ?? b.baselineHpt ?? b.fontSize * b.lineFactor);
      const ox = Math.min(rx + rw, b.x + b.width) - Math.max(rx, b.x);
      const oy = Math.min(ry + rh, b.y + bh) - Math.max(ry, b.y);
      if (ox > 1 && oy > 1) {
        const area = ox * oy;
        if (area > bestArea) { bestArea = area; best = b.id; }
      }
    }
    return best;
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

  const measureBlockHeightPt = useCallback((b: NotepadBlock, widthPt: number, htmlOverride?: string): number => {
    const ppt = pxPerPtRef.current || 1;
    // htmlOverride — probes measure HYPOTHETICAL content (split heads, merged
    // pull-up heads). Without the override the live-html read would measure
    // the block's OLD content and every capacity probe would be wrong.
    const html = htmlOverride ?? liveHtmlRef.current.get(b.id) ?? b.html;
    let hash = 5381;
    for (let i = 0; i < html.length; i++) hash = ((hash << 5) + hash + html.charCodeAt(i)) | 0;
    const key = `${hash}|${html.length}|${Math.round(widthPt * 10)}|${b.fontId}|${b.fontSize}|${b.lineFactor}|${b.bold ? 1 : 0}|${b.italic ? 1 : 0}`;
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

  // ─── FIX 1 — 2-PASS WRAPPED-WIDTH SOLVER ────────────────────────────────────
  // Pass 1: the deterministic solve. A "smart"-wrapped block (negative dw)
  // renders at a NARROWER width than the height the solver was given, so
  // Pass 1 under-reports its true height and everything below can collide.
  // Re-measure: every block with (off?.dw ?? 0) < -0.5 gets its ACTUAL
  // wrapped height at wrappedW = max(24, b.width + off.dw − indentPt) via
  // measureBlockHeightPt. Pass 2: any block whose wrapped height exceeds the
  // solved height re-runs the solve with the corrected heights so every
  // block below shifts downward by the true height + REFLOW_GAP_PT — zero
  // text-on-text collision beside images, preview / reflow / export agree.
  const solveTwoPass = useCallback((
    solverBlocks: SolverBlock[],
    obstacles: SolverObstacle[],
    opts: SolverOptions,
    blockOf: (id: string) => NotepadBlock | undefined,
  ): SolverResult => {
    const first = solveDerivedLayoutResult(solverBlocks, obstacles, opts);
    let changed = false;
    const adjusted = solverBlocks.map((sb) => {
      const off = first.offsets.get(sb.id);
      const dw = off?.dw ?? 0;
      if (dw >= -0.5) return sb;
      const b = blockOf(sb.id);
      if (!b) return sb;
      const wrappedW = Math.max(24, b.width + dw - (b.indentPt ?? 0));
      const hWrapped = measureBlockHeightPt(b, wrappedW);
      if (hWrapped > sb.h + 0.5) {
        changed = true;
        return { ...sb, h: hWrapped };
      }
      return sb;
    });
    if (!changed) return first;
    return solveDerivedLayoutResult(adjusted, obstacles, opts);
  }, [measureBlockHeightPt]);

  // DOM width measure for the splitter — the SAME font CSS the preview wraps
  // with; sub/sup at 0.75× exactly like the export's own measure. A per-call
  // cache keeps a 5,000-character wrap from re-measuring identical tokens.
  // Lives ABOVE buildBlocksFromItems so the import bold-predictor (audit
  // FIX 5) can reference it without a temporal-dead-zone crash — the deps
  // array is evaluated during render, before later consts initialize.
  const measureTextWidthPtFor = useCallback((fontId: string, sizePt: number, blockBold: boolean, blockItalic: boolean) => {
    const ppt = pxPerPtRef.current || 1;
    const cache = new Map<string, number>();
    const host = ensureMeasureLayer();
    return (text: string, st: SegStyleKey): number => {
      const key = `${text}|${st.bold ? 1 : 0}|${st.italic ? 1 : 0}|${st.sub || st.sup ? 1 : 0}`;
      const hit = cache.get(key);
      if (hit != null) return hit;
      const fd = getFontById(fontId);
      const css = getPreviewFontCss(fd, !!st.bold || blockBold, !!st.italic || blockItalic);
      const el = document.createElement('span');
      el.style.cssText = [
        'position:absolute', 'left:0', 'top:0', 'white-space:pre',
        `font-size:${sizePt * (st.sub || st.sup ? 0.75 : 1) * ppt}px`,
        `font-family:${css.fontFamily}`,
        `font-weight:${css.fontWeight}`,
        `font-style:${css.fontStyle}`,
        'margin:0', 'padding:0', 'border:none',
      ].join(';');
      el.textContent = text;
      host.appendChild(el);
      const w = el.offsetWidth / ppt;
      el.remove();
      cache.set(key, w);
      return w;
    };
  }, [ensureMeasureLayer]);

  // ─── Page dimensions (handles mixed page sizes + user-inserted blanks) ───
  // Fix 6 — display page → PDF page mapping. FINAL PHASE 5/6: the explicit
  // display→pdf map is the source of truth (blanks = 0, duplicates point at
  // their source); the legacy inserted-marks formula remains as fallback for
  // states where the map has not been built yet.
  // (Moved above resolveNow so the virtual-cascade helpers below can reference
  // these without forward declarations — every consumer below still resolves.)
  const isBlankDisplayPage = useCallback((d: number): boolean => {
    const mapped = pagePdfMapRef.current[d];
    if (mapped != null) return mapped === 0;
    return insertedPagesRef.current.has(d);
  }, []);

  const pdfPageOfDisplay = useCallback((d: number): number => {
    const mapped = pagePdfMapRef.current[d];
    if (mapped != null && mapped > 0) return mapped;
    let pdfPage = d;
    for (const ins of insertedPagesRef.current) {
      if (ins <= d) pdfPage -= 1;
    }
    return Math.max(1, pdfPage);
  }, []);

  const ensurePageDims = useCallback(async (pageNo: number): Promise<{ w: number; h: number }> => {
    // FINAL PHASE 6 — an explicit resize override wins over everything.
    const resized = pageResizeRef.current[pageNo];
    if (resized) return { w: resized.w, h: resized.h };
    const pdf = pdfDocRef.current;
    if (!pdf) return baseWHRef.current;
    // User-inserted blank pages inherit the PREVIOUS displayed page's size —
    // unless a size was chosen for them explicitly (FINAL PHASE 6).
    if (isBlankDisplayPage(pageNo)) {
      const stored = blankPageSizeRef.current[pageNo];
      if (stored) return { w: stored.w, h: stored.h };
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

  // VIRTUAL CASCADE — Sync page dimensions — used by cascade without awaiting
  // pdf.js. For same-size PDFs (99% of documents) this returns baseWHRef
  // accurately. For mixed-size PDFs, unvisited pages fall back to baseWHRef
  // (approximation — accurate enough for overflow detection since height
  // usually matches).
  const getPageDimsSync = useCallback((pageNo: number): { w: number; h: number } => {
    if (blankPageSizeRef.current[pageNo]) return blankPageSizeRef.current[pageNo];
    if (pageResizeRef.current[pageNo]) return pageResizeRef.current[pageNo];
    const pdfPage = pdfPageOfDisplay(pageNo);
    const cached = pageWHCacheRef.current.get(pdfPage);
    if (cached) return cached;
    return baseWHRef.current;
  }, [pdfPageOfDisplay]);

  // Collect obstacles for ANY page (not just the current one).
  // Same obstacle rules as resolveNow — extracted for reuse in cascade.
  const collectObstaclesForPage = useCallback((pageNo: number): SolverObstacle[] => {
    const { w: Wpt, h: Hpt } = getPageDimsSync(pageNo);
    const obstacles: SolverObstacle[] = [];
    for (const o of objectsRef.current[pageNo] ?? []) {
      if (o.type === 'image' && o.imageSrc) {
        obstacles.push({
          x: o.x * Wpt, y: o.y * Hpt,
          w: (o.w ?? 0) * Wpt, h: (o.h ?? 0) * Hpt,
          rotation: o.rotation ?? 0, mode: o.layout ?? 'smart',
        });
      } else if (o.type === 'table' || o.type === 'note') {
        obstacles.push({
          x: o.x * Wpt, y: o.y * Hpt,
          w: (o.w ?? 0) * Wpt, h: (o.h ?? 0) * Hpt,
          mode: 'push',
        });
      } else if (o.type === 'line' && o.x2 != null && o.y2 != null) {
        obstacles.push({
          x: Math.min(o.x, o.x2) * Wpt, y: Math.min(o.y, o.y2) * Hpt,
          w: Math.abs(o.x2 - o.x) * Wpt,
          h: Math.max(1, Math.abs(o.y2 - o.y) * Hpt),
          mode: 'push',
        });
      }
    }
    return obstacles;
  }, [getPageDimsSync]);

  // Solve ANY page virtually — returns the solver result without touching
  // currentPage state or reflowOffsetsRef. Used by the cascade to check if
  // the next page absorbed the overflow without rendering it.
  //
  // Returns null when the solve would rest on GUESSED dimensions (a page
  // pdf.js has not measured yet): a false "fits" verdict could stop the
  // cascade early and silently clip content on export, so in that case the
  // caller falls back to the full rescan instead of trusting an approximation.
  const solvePageVirtual = useCallback((pageNo: number): SolverResult | null => {
    const blocks = blocksRef.current[pageNo] ?? [];
    if (blocks.length === 0) return null;
    const exact =
      !!blankPageSizeRef.current[pageNo] ||
      !!pageResizeRef.current[pageNo] ||
      (!isBlankDisplayPage(pageNo) && pageWHCacheRef.current.has(pdfPageOfDisplay(pageNo)));
    if (!exact) return null;
    const dims = getPageDimsSync(pageNo);
    const obstacles = collectObstaclesForPage(pageNo);
    const visibleBlocks = blocks.filter((b) => !b.coverHolder);
    const solverBlocks: SolverBlock[] = visibleBlocks
      .map((b) => {
        const h = measuredBlockHpt(b);
        pageHeightCacheRef.current.set(b.id, h);
        return {
          id: b.id, x: b.x, y: b.y, w: b.width, h,
          h0: Math.max(1, b.baselineHpt ?? h),
          canPush: b.origin === 'original',
        };
      });
    // NOTE: the task sheet's snippet called solveDerivedLayout(...) typed as
    // SolverResult; the API that actually returns the full report is
    // solveDerivedLayoutResult (solveDerivedLayout returns only the Map).
    // FIX 1 — the virtual verdict uses the SAME 2-pass wrapped-width rules
    // as the preview, the reflow and the export, so "the next page absorbed
    // the overflow" can never rest on an under-measured smart-wrapped block.
    return solveTwoPass(solverBlocks, obstacles, {
      pageHeightPt: dims.h,
      pageWidthPt: dims.w,
      minGapPt: 4,
      marginBottomPt: 12,
      minWrapWidthPt: 90,
    }, (id) => visibleBlocks.find((b) => b.id === id));
  }, [getPageDimsSync, collectObstaclesForPage, measuredBlockHpt, isBlankDisplayPage, pdfPageOfDisplay, solveTwoPass]);

  // The one place display offsets are computed. Runs on every change and at
  // export — on the current page and on ANY page when saving — always with
  // the same measurement, so preview and saved PDF agree 1:1.
  const resolveNow = useCallback(() => {
    const page = currentPageRef.current;
    const pageBlocks = blocksRef.current[page] ?? [];
    // VIRTUAL CASCADE parity — the solve uses THIS page's real dims (blank
    // pages with a chosen size, resized pages), not the document base. For
    // base-size pages this is identical to the old baseWHRef read.
    const { w: Wpt, h: Hpt } = getPageDimsSync(page);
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
    // FINAL PHASE 12b — identical inputs ⇒ identical offsets: skip.
    // The page dims are part of the identity (a resize with unchanged block
    // records must still re-run the overflow detection).
    {
      const inputKey = JSON.stringify([solverBlocks, obstacles, Wpt, Hpt]);
      if (solverHashRef.current.page === page && solverHashRef.current.key === inputKey) return;
      solverHashRef.current = { key: inputKey, page };
    }
    // FIX-MARKER-FINAL-V3 — ONE solve pass now produces the offsets AND the
    // overflow report (same rule as computeOverflowingBlocks(..., Hpt, 4)).
    // Landed-spec tunables are passed explicitly: 12 pt obstacle clearance
    // (≥ the 4 pt minimum the spec requires) and the 110 pt wrap floor
    // (never squeezes text into a <90 pt column). Bare 2-arg calls elsewhere
    // keep the exact pre-options behavior.
    // FIX 1 — 2-pass wrapped-width solve: smart-wrapped blocks (dw < 0) get
    // re-measured at their ACTUAL narrowed width and the solve re-runs so
    // everything below shifts by the true wrapped height + REFLOW_GAP_PT.
    const solverResult = solveTwoPass(solverBlocks, obstacles, {
      pageHeightPt: Hpt,
      pageWidthPt: Wpt,
      minGapPt: REFLOW_GAP_PT,
      marginBottomPt: 4,
      minWrapWidthPt: SMART_WRAP_MIN_PT,
    }, (id) => pageBlocks.find((b) => b.id === id));
    reflowOffsetsRef.current = solverResult.offsets;
    // Bottom-overflow detection: one shared pure rule (banner, reflow and the
    // save-time warning can never disagree about what "no longer fits").
    const overflowNow = solverResult.overflowed;
    const prevOverflow = overflowIdsRef.current;
    const overflowChanged = prevOverflow.size !== overflowNow.size
      || [...overflowNow].some((id) => !prevOverflow.has(id));
    overflowIdsRef.current = overflowNow;
    if (overflowChanged) setOverflowIds(overflowNow);
    // Anchored-box re-render signal: compare this solve's dy values against
    // the previous ones and bump the reflow tick when any moved (the notepad
    // blocks were just restyled imperatively; highlights/whiteouts anchored
    // to them render through React and need the tick to follow).
    const prevDys = anchoredDysRef.current;
    let dysChanged = prevDys.size !== solverResult.offsets.size;
    if (!dysChanged) {
      for (const [id, off] of solverResult.offsets) {
        if ((prevDys.get(id) ?? 0) !== off.dy) { dysChanged = true; break; }
      }
    }
    if (dysChanged) {
      const nextDys = new Map<string, number>();
      for (const [id, off] of solverResult.offsets) nextDys.set(id, off.dy);
      anchoredDysRef.current = nextDys;
      setReflowTick((t) => t + 1);
    }
    const ppt = pxPerPtRef.current || 1;
    for (const b of pageBlocks) {
      const el = blockElsRef.current.get(b.id);
      if (el) styleBlockElement(el, b, reflowOffsetsRef.current.get(b.id), ppt);
    }
  }, [measuredBlockHpt, getPageDimsSync, solveTwoPass]);

  // Frame-throttled: typing, paste and structural edits trigger exactly ONE
  // re-solve per frame, and it only restyles positions — it never touches
  // content, caret or selection.
  const scheduleResolve = useCallback(() => {
    if (resolveRafRef.current != null) return;
    resolveRafRef.current = requestAnimationFrame(() => {
      resolveRafRef.current = null;
      resolveNow();
      // FIX 4 — ZERO-LAG live reflow: typing/paste armed the kick; the solve
      // just ran in THIS frame. When it reports overflow, auto-reflow is on,
      // no cascade is busy and the caret sits at the very END of the focused
      // block, the cascade fires inside the SAME requestAnimationFrame tick —
      // overflowing text never becomes visible and the 60/32 ms debounce
      // timer remains only as the fallback path.
      if (pendingLiveReflowRef.current) {
        pendingLiveReflowRef.current = false;
        if (autoReflowEnabledRef.current
          && !autoReflowBusyRef.current
          && overflowIdsRef.current.size > 0
          && caretAtFocusedBlockEnd()) {
          const kick = reflowOverflowNowRef.current;
          if (kick) {
            autoReflowBusyRef.current = true;
            kick({ liveCaretBlockId: focusedBlockRef.current })
              .catch(() => undefined)
              .finally(() => { autoReflowBusyRef.current = false; });
          }
        }
      }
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

  const poolParse = useCallback((snap: string): { o: Record<number, EditObj[]>; b: Record<number, NotepadBlock[]>; ip?: number[]; bg?: Record<number, string>; bp?: number[]; pr?: Record<number, number>; bs?: Record<number, { w: number; h: number }>; rs?: Record<number, { w: number; h: number }>; rm?: Record<number, 'stretch' | 'center' | 'preserve' | 'fit'>; pm?: Record<number, number>; pn?: PageNumberSettings; ap?: number[] } => {
    return JSON.parse(snap, (_k, v) => {
      // AUDIT A8.3 (hardening) — reject dangerous keys. JSON.parse alone
      // creates __proto__ as a plain own property (no pollution), but the
      // reviver now guarantees no snapshot content can ever touch
      // Object.prototype regardless of how the parsed object is spread.
      if (_k === '__proto__' || _k === 'constructor' || _k === 'prototype') return undefined;
      if (typeof v === 'string' && v.startsWith('\u0000POOL:')) {
        return imgPoolRef.current.get(v.slice(7)) ?? '';
      }
      return v;
    });
  }, []);

  // Serialize the CURRENT editor state (with a flush of live DOM html).
  // Shared by pushHistory and the page-op fold path (AUDIT B2).
  const buildSnapshot = useCallback((): string => {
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
    return poolStringify({
      o: objectsRef.current,
      b: blocksRef.current,
      ip: [...insertedPagesRef.current].sort((a, b) => a - b),
      bg: pageBgRef.current,
      // Built-page marks travel with the snapshot: a page break shifts
      // display page numbers, so undoing/redoing one must shift the marks
      // back too — otherwise the builder re-extracts the ORIGINAL text on a
      // shifted page and silently wipes the user's moved/edited blocks.
      bp: [...builtPagesRef.current].sort((a, b) => a - b),
      // FINAL PHASE 5/6 — page-op decorations restore with the layout:
      // rotations, blank sizes and resize overrides. The display→pdf map
      // itself is rebuilt from the ip marks + numPages below.
      pr: pageRotationRef.current,
      bs: blankPageSizeRef.current,
      rs: pageResizeRef.current,
      // AUDIT A8.1 (P0) — the resize MODE decides how the export transforms
      // the page (scaleContent vs translateContent vs fit). Without it, undo
      // of a resize/orientation/white-border op restored the SIZES but kept
      // the CURRENT mode → the saved PDF silently used the wrong transform
      // while the preview looked fine. Modes travel with the sizes now.
      rm: pageResizeModeRef.current,
      pm: pagePdfMapRef.current,
      pn: pnSettingsRef.current,
      // FINAL PHASE 9/10 — auto-created page marks restore with the layout
      // (undo of a reflow/pull-up must restore exactly which pages were
      // machine-created so the cleanup never eats a user page).
      ap: [...autoCreatedPagesRef.current].sort((a, b) => a - b),
    });
  }, [poolStringify]);

  const pushHistory = useCallback(() => {
    const snap = buildSnapshot();
    const h = historyRef.current;
    if (h.stack[h.index] === snap) return;
    h.stack = h.stack.slice(0, h.index + 1);
    h.stack.push(snap);
    // FINAL PHASE 5 — any edit invalidates the cached export bytes used by
    // Extract pages (it must always split the CURRENT document).
    lastExportBytesRef.current = null;
    if (h.stack.length > 50) {
      h.stack.shift();
      // AUDIT A6.2 (P2) — the image pool grew without bound: every cropped,
      // re-pasted or replaced image kept its full data URL for the whole
      // session even after no snapshot referenced it. History was capped at
      // 50 but the pool never was. Evict entries no REMAINING snapshot
      // references (undo/redo can only ever parse snapshots still in the
      // stack, so eviction is provably safe). The scan is gated on a large
      // pool so it cannot run per keystroke.
      if (imgPoolRef.current.size > 128) {
        const referenced = new Set<string>();
        const poolRefRe = /\\u0000POOL:([\w:]+)/g; // the escaped sentinel inside snapshot strings
        for (const s of h.stack) {
          let m: RegExpExecArray | null;
          while ((m = poolRefRe.exec(s))) referenced.add(m[1]);
        }
        for (const key of [...imgPoolRef.current.keys()]) {
          if (!referenced.has(key)) {
            const url = imgPoolRef.current.get(key);
            imgPoolRef.current.delete(key);
            if (url) imgPoolKeysRef.current.delete(url);
          }
        }
      }
    }
    h.index = h.stack.length - 1;
    setHistoryMeta({ canUndo: h.index > 0, canRedo: false });
  }, [buildSnapshot]);

  // AUDIT B2 — page ops push the POST-op snapshot; the lazy builder then
  // imports the revealed page's text and pushed ITS OWN snapshot on top, so
  // the user's FIRST undo only undid the invisible import (no visible
  // change) and they had to press undo twice. Ops mark the next builder
  // push; the builder folds the import into the op's snapshot instead.
  const pushHistoryAfterPageOp = useCallback(() => {
    pushHistory();
    foldNextBuildPushRef.current = true;
    window.setTimeout(() => { foldNextBuildPushRef.current = false; }, 1500);
  }, [pushHistory]);

  const applySnapshot = useCallback((snap: string) => {
    // TEST_54 — snapshot restoration cancels all pending frame work: a rAF
    // resolve / debounced reflow / flush scheduled against the PRE-undo state
    // must not fire AFTER the restore and re-apply stale offsets on top of
    // the restored records (the typing/undo race found by the audit).
    if (resolveRafRef.current != null) { cancelAnimationFrame(resolveRafRef.current); resolveRafRef.current = null; }
    if (autoReflowTimerRef.current != null) { clearTimeout(autoReflowTimerRef.current); autoReflowTimerRef.current = null; }
    if (flushTimerRef.current != null) { clearTimeout(flushTimerRef.current); flushTimerRef.current = null; }
    historyApplyingRef.current = true;
    const parsed = poolParse(snap);
    objectsRef.current = parsed.o ?? {};
    blocksRef.current = parsed.b ?? {};
    const ip = new Set<number>(parsed.ip ?? []);
    insertedPagesRef.current = ip;
    setInsertedPageCount(ip.size);
    // Restore built-page marks when the snapshot carries them. Snapshots
    // WITHOUT bp (older in-session timelines) hold marks from a dead
    // timeline — a shifted page could keep a stale 'built' mark and its
    // lazy text import would never run again (original text stranded as
    // canvas-only). Clear them so every page re-evaluates on its next
    // visit; the import merge guard prevents duplicate text on pages whose
    // restored blocks already manage the original content (upstream
    // a29c08cf, merged with the bp-carrying snapshot restore).
    builtPagesRef.current = parsed.bp ? new Set<number>(parsed.bp) : new Set<number>();
    pageBgRef.current = parsed.bg ?? {};
    // FINAL PHASE 5/6 — page-op decorations (older snapshots predate them).
    pageRotationRef.current = parsed.pr ?? pageRotationRef.current;
    blankPageSizeRef.current = parsed.bs ?? blankPageSizeRef.current;
    pageResizeRef.current = parsed.rs ?? pageResizeRef.current;
    pageResizeModeRef.current = parsed.rm ?? pageResizeModeRef.current;
    // FINAL PHASE 9/10 — auto-created page marks (older snapshots predate
    // the field — keep the live marks then).
    if (parsed.ap) autoCreatedPagesRef.current = new Set<number>(parsed.ap);
    // The display→pdf map travels with the snapshot (deletes/duplicates/
    // reorders make it non-derivable). Older snapshots derive it from the
    // blank marks + pdf.js page count.
    if (parsed.pm && Object.keys(parsed.pm).length > 0) {
      pagePdfMapRef.current = parsed.pm;
    } else {
      const total = Math.max(1, (pdfDocRef.current?.numPages ?? 0) + ip.size);
      const map: Record<number, number> = {};
      let src = 1;
      for (let d = 1; d <= total; d++) {
        if (ip.has(d)) { map[d] = 0; continue; }
        map[d] = src;
        src += 1;
      }
      pagePdfMapRef.current = map;
    }
    // FINAL PHASE 8 — page number / header / footer settings restore.
    if (parsed.pn) { pnSettingsRef.current = parsed.pn; setPnSettings(parsed.pn); }
    bumpPageOps();
    setPageBgByPage({ ...pageBgRef.current });
    setObjectsByPage(objectsRef.current);
    setBlocksByPage(blocksRef.current);
    setSelectedIds([]);
    setFocusedBlockId(null);
    focusedBlockRef.current = null;
    // A snapshot's block records ARE built content — any page holding blocks
    // is by definition already built. Without this, undoing a page DELETE
    // (or a reflow split) re-extracted the ORIGINAL pdf text OVER the user's
    // restored blocks AND pushed a duplicate snapshot that ate the redo
    // stack (found by FINAL PHASE 14 browser verification).
    for (const [k, arr] of Object.entries(blocksRef.current)) {
      if (arr.length > 0) builtPagesRef.current.add(Number(k));
    }
    for (const arr of Object.values(blocksRef.current)) {
      for (const b of arr) liveHtmlRef.current.set(b.id, b.html);
    }
    // The canvas white-out depends on which pages have blocks — after an
    // undo/redo the page may need its original text back on the canvas, so
    // force a re-render of the current page.
    setPdfReadyTick((t) => t + 1);
  }, [poolParse, bumpPageOps]);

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

  // FINAL PHASE 7 — story propagation. A story is the head + continuation
  // chain the reflow splitter stamps with storyId/storyOrder. After any text
  // flush, same-page story segments re-stack directly below their predecessor
  // (4 pt gap) so editing the head keeps the tail glued under it — Word-style
  // flow. The derived-layout solver still owns collisions: segments pushed
  // past the printable bottom surface in the overflow banner / auto-reflow
  // instead of being silently hidden. Cross-page continuations re-seat at
  // the TOP of their page (STORY_CONT_TOP_PT — the splitter's own margin):
  // the head's growth is owned by the reflow cascade (which re-splits and
  // re-keys pages), the pull-up path owns moving content backwards when the
  // head shrinks, and this propagation only self-heals a drifted continuation
  // so a page-1 edit can never leave the page-2 segment misaligned.
  const propagateStory = useCallback((changedBlockId: string) => {
    const changedBlock = findBlockById(changedBlockId);
    const storyId = changedBlock?.storyId;
    if (!changedBlock || !storyId || changedBlock.coverHolder) return;
    const story: Array<{ page: number; block: NotepadBlock }> = [];
    for (const [pageStr, arr] of Object.entries(blocksRef.current)) {
      const p = Number(pageStr);
      for (const b of arr) {
        if (b.storyId === storyId && !b.coverHolder) story.push({ page: p, block: b });
      }
    }
    if (story.length < 2) return;
    story.sort((a, b) => (a.block.storyOrder ?? 0) - (b.block.storyOrder ?? 0) || a.page - b.page);
    let prevBottomPt: number | null = null;
    let prevPage = -1;
    const updatedPages = new Set<number>();
    for (let i = 0; i < story.length; i++) {
      const { page: p, block: b } = story[i];
      if (i > 0 && prevBottomPt != null) {
        if (prevPage === p) {
          // Same page — stack directly below the predecessor (4 pt gap).
          const newY = Math.max(4, prevBottomPt + 4);
          if (Math.abs(newY - b.y) > 0.5) {
            const arr = blocksRef.current[p] ?? [];
            blocksRef.current = { ...blocksRef.current, [p]: arr.map((x) => (x.id === b.id ? { ...x, y: newY } : x)) };
            updatedPages.add(p);
          }
        } else {
          // Cross-page (audit FIX 3) — the continuation re-seats at the TOP
          // of its page. The head-grew direction is owned by the reflow
          // cascade (it re-splits the head and re-keys pages); head-shrank is
          // owned by pull-up. This branch guarantees the invariant the
          // splitter establishes: a cross-page continuation sits at the
          // continuation top — floored below any non-story content already
          // occupying the top zone (FIX 1.3: never blindly pin y = 36, so
          // multiple continuations/stories on one page keep >= REFLOW_GAP_PT
          // clearance). IMPORT story segments (origin 'original') keep their
          // natural y — they were placed by the original document's layout
          // and a re-seat would visibly shift them for no reason.
          if (b.origin === 'new') {
            const arr = blocksRef.current[p] ?? [];
            const targetY = continuationTopPt(arr, measuredBlockHpt, storyId);
            if (Math.abs(targetY - b.y) > 0.5) {
              blocksRef.current = { ...blocksRef.current, [p]: arr.map((x) => (x.id === b.id ? { ...x, y: targetY } : x)) };
              updatedPages.add(p);
            }
          }
        }
      }
      const cur = updatedPages.has(p) ? (blocksRef.current[p] ?? []).find((x) => x.id === b.id) : b;
      prevBottomPt = (cur?.y ?? b.y) + measuredBlockHpt(b);
      prevPage = p;
    }
    if (updatedPages.size > 0) {
      setBlocksByPage({ ...blocksRef.current });
      if (updatedPages.has(currentPageRef.current)) scheduleResolve();
    }
  }, [findBlockById, measuredBlockHpt, scheduleResolve]);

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
    // FINAL PHASE 7 + 9 — after the flush synced content + GC'd empties,
    // story segments re-stack below their (possibly resized) predecessors
    // and SHRUNK heads pull their continuation's top lines back up.
    for (const b of blocksRef.current[currentPageRef.current] ?? []) {
      if (b.storyId && !b.coverHolder) {
        propagateStory(b.id);
        pullUpStoryRef.current?.(b.id);
      }
    }
    if (changed || htmlChanged) setBlocksByPage({ ...blocksRef.current });
    // Audit FIX 1 — flush marks the auto-reflow trigger for re-evaluation:
    // the LAST flush of a typing session is the post-blur one, so the
    // overflow the solve detected mid-typing is handed to the debounced
    // cascade exactly once the caret is gone (the effect's own guards
    // suppress scheduling while the user is still in a block).
    setAutoReflowArmTick((t) => t + 1);
  }, [pushHistory, propagateStory]);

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
    // FIX 5 — the host's retained text BEFORE the move (the merge-junction
    // seam check reads this, not the post-move content).
    const hostTextBefore = host.textContent ?? '';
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
    // FIX 5 — "the" + "cursor" merges as "the cursor", never "thecursor".
    insertMergeSpace(host, inserted[0] ?? null, hostTextBefore);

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
    // FIX 5 — the host's retained text BEFORE the move (after the trailing
    // break removal above) drives the merge-junction seam check.
    const hostTextBeforeNext = host.textContent ?? '';
    while (nextEl.firstChild) {
      const n = nextEl.firstChild;
      host.appendChild(n);
      inserted.push(n);
    }
    // FIX 5 — "the" + "cursor" merges as "the cursor", never "thecursor".
    insertMergeSpace(host, inserted[0] ?? null, hostTextBeforeNext);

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
      // FIX 5 — the survivor's retained text BEFORE the move drives the
      // merge-junction seam check.
      const hostTextBeforeCut = host.textContent ?? '';
      const movedFirst = lastBlk.firstChild;
      while (lastBlk.firstChild) host.appendChild(lastBlk.firstChild);
      // FIX 5 — "the" + "cursor" merges as "the cursor", never "thecursor".
      insertMergeSpace(host, movedFirst, hostTextBeforeCut);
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
    // TEST_51 — a 0-byte (or header-only) file is never a readable PDF: fail
    // UPFRONT with an actionable message instead of a cryptic parser error
    // after the spinner starts.
    if (file.size === 0) { setError('This PDF is empty (0 bytes). Pick a valid PDF file.'); return; }
    if (file.size < 100) { setError('Could not read that PDF — the file is too small or corrupt. Pick a valid PDF file.'); return; }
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
    // FINAL PHASE 5/6 — reset the page-operation model for the new document.
    pagePdfMapRef.current = {};
    pageRotationRef.current = {};
    blankPageSizeRef.current = {};
    pageResizeRef.current = {};
    pageResizeModeRef.current = {};
    lastExportBytesRef.current = null;
    bumpPageOps();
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
      // FINAL PHASE 5/6 — identity display→pdf map for the fresh document.
      {
        const map: Record<number, number> = {};
        for (let i = 1; i <= pdf.numPages; i++) map[i] = i;
        pagePdfMapRef.current = map;
        pageRotationRef.current = {};
        blankPageSizeRef.current = {};
        pageResizeRef.current = {};
        pageResizeModeRef.current = {};
      }
      bumpPageOps();
      setNumPages(pdf.numPages);
      setPdfReadyTick((t) => t + 1);
      // FIX 4 — pre-warm the reflow pipeline INSIDE loadPdf so the first
      // overflow cascade runs synchronously with no network / pdf.js stalls:
      //  · ensurePageDims for display pages 1..min(numPages, 20) (viewport
      //    reads are cached for the solver and the virtual cascade);
      //  · preloadFontkitFont for every bundled document font with a TTF
      //    (the export-parity line measure needs the parsed font ready).
      try {
        const warmDims: Promise<unknown>[] = [];
        for (let d = 1, to = Math.min(pdf.numPages, 20); d <= to; d++) {
          warmDims.push(ensurePageDims(d).catch(() => undefined));
        }
        const warmFonts = PDF_FONTS
          .filter((f) => !!f.ttfFile)
          .map((f) => preloadFontkitFont(f.id, f.ttfFile as string).catch(() => undefined));
        await Promise.race([
          Promise.all([...warmDims, ...warmFonts]),
          new Promise<void>((r) => setTimeout(r, 1500)),
        ]);
      } catch { /* pre-warm is best-effort */ }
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
  }, [pushHistory, setDraftSynced, bumpPageOps, ensurePageDims]);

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

  // ─── Page operations (FINAL PHASE 5/6) ────────────────────────────────────
  // Every op renumbers display pages with the pure doc-stage helpers (the
  // SAME shift/remove/reorder family the page break uses), updates the
  // display→pdf map, snapshots everything (undo restores all of it), and
  // bumps the page-ops version so the canvas/thumbnails re-render.

  const totalDisplayPages = useCallback((): number => {
    const n = Object.keys(pagePdfMapRef.current).length;
    return n > 0 ? n : Math.max(1, (numPages ?? 0) + insertedPagesRef.current.size);
  }, [numPages]);

  /** Open a one-page display gap at `at` (new page number = at). */
  const openGapAt = useCallback((at: number) => {
    blocksRef.current = shiftPageRecords(blocksRef.current, at - 1);
    objectsRef.current = shiftPageRecords(objectsRef.current, at - 1);
    pageBgRef.current = shiftPageStringRecord(pageBgRef.current, at - 1);
    insertedPagesRef.current = shiftPageSet(insertedPagesRef.current, at - 1);
    builtPagesRef.current = shiftPageSet(builtPagesRef.current, at - 1);
    // FINAL PHASE 9/10 — auto-created marks follow their pages.
    const shiftedAuto = new Set<number>();
    for (const q of autoCreatedPagesRef.current) shiftedAuto.add(q >= at ? q + 1 : q);
    autoCreatedPagesRef.current = shiftedAuto;
    pageRotationRef.current = shiftPageKeyedRecord(pageRotationRef.current, at - 1);
    blankPageSizeRef.current = shiftPageKeyedRecord(blankPageSizeRef.current, at - 1);
    pageResizeRef.current = shiftPageKeyedRecord(pageResizeRef.current, at - 1);
    pageResizeModeRef.current = shiftPageKeyedRecord(pageResizeModeRef.current, at - 1);
    const map = pagePdfMapRef.current;
    const next: Record<number, number> = {};
    for (const [k, v] of Object.entries(map)) {
      const n = Number(k);
      next[n >= at ? n + 1 : n] = v;
    }
    next[at] = 0; // the fresh page is blank until the caller fills it
    pagePdfMapRef.current = next;
  }, []);

  /** Drop display page `page`; everything after shifts down by one. */
  const removePageAt = useCallback((page: number) => {
    blocksRef.current = removePageRecords(blocksRef.current, page);
    objectsRef.current = removePageRecords(objectsRef.current, page);
    pageBgRef.current = removePageKeyedRecord(pageBgRef.current, page);
    insertedPagesRef.current = removePageSet(insertedPagesRef.current, page);
    builtPagesRef.current = removePageSet(builtPagesRef.current, page);
    // FINAL PHASE 9/10 — auto-created marks follow their pages.
    const nextAuto = new Set<number>();
    for (const q of autoCreatedPagesRef.current) {
      if (q === page) continue;
      nextAuto.add(q > page ? q - 1 : q);
    }
    autoCreatedPagesRef.current = nextAuto;
    pageRotationRef.current = removePageKeyedRecord(pageRotationRef.current, page);
    blankPageSizeRef.current = removePageKeyedRecord(blankPageSizeRef.current, page);
    pageResizeRef.current = removePageKeyedRecord(pageResizeRef.current, page);
    pageResizeModeRef.current = removePageKeyedRecord(pageResizeModeRef.current, page);
    pagePdfMapRef.current = removePageKeyedRecord(pagePdfMapRef.current, page);
  }, []);

  /** Move display page `from` to position `to` (everything between shifts). */
  const movePage = useCallback((from: number, to: number) => {
    if (from === to) return;
    blocksRef.current = reorderPageRecords(blocksRef.current, from, to);
    objectsRef.current = reorderPageRecords(objectsRef.current, from, to);
    pageBgRef.current = reorderPageKeyedRecord(pageBgRef.current, from, to);
    insertedPagesRef.current = reorderPageSet(insertedPagesRef.current, from, to);
    builtPagesRef.current = reorderPageSet(builtPagesRef.current, from, to);
    // FINAL PHASE 9/10 — auto-created marks follow their pages.
    autoCreatedPagesRef.current = reorderPageSet(autoCreatedPagesRef.current, from, to);
    pageRotationRef.current = reorderPageKeyedRecord(pageRotationRef.current, from, to);
    blankPageSizeRef.current = reorderPageKeyedRecord(blankPageSizeRef.current, from, to);
    pageResizeRef.current = reorderPageKeyedRecord(pageResizeRef.current, from, to);
    pageResizeModeRef.current = reorderPageKeyedRecord(pageResizeModeRef.current, from, to);
    pagePdfMapRef.current = reorderPageKeyedRecord(pagePdfMapRef.current, from, to);
  }, []);

  const deleteCurrentPage = useCallback(() => {
    if (!pdfFile) return;
    const total = totalDisplayPages();
    if (total <= 1) {
      setError('The document only has one page — it cannot be deleted. Start over with a different file if needed.');
      return;
    }
    flushBlocks();
    const cur = currentPageRef.current;
    removePageAt(cur);
    setInsertedPageCount(insertedPagesRef.current.size);
    setObjectsByPage({ ...objectsRef.current });
    setBlocksByPage({ ...blocksRef.current });
    setPageBgByPage({ ...pageBgRef.current });
    setSelectedIds([]);
    setFocusedBlockId(null);
    focusedBlockRef.current = null;
    setCurrentPage(Math.max(1, Math.min(cur, total - 1)));
    bumpPageOps();
    pushHistoryAfterPageOp();
    scheduleResolve();
  }, [pdfFile, totalDisplayPages, flushBlocks, removePageAt, bumpPageOps, pushHistoryAfterPageOp, scheduleResolve]);

  const duplicateCurrentPage = useCallback(() => {
    if (!pdfFile) return;
    flushBlocks();
    const cur = currentPageRef.current;
    const at = cur + 1;
    openGapAt(at);
    // The duplicate shows the SAME pdf source page (real pages) or stays
    // blank (a duplicated blank page) — the display→pdf map carries it.
    const srcPdf = pagePdfMapRef.current[cur];
    pagePdfMapRef.current = { ...pagePdfMapRef.current, [at]: srcPdf };
    if (srcPdf === 0) insertedPagesRef.current.add(at);
    // Copy the source page's records onto the duplicate with FRESH ids so
    // the two pages can be edited independently from now on.
    const srcBlocks = (blocksRef.current[cur] ?? []).map((b) => ({
      ...b,
      id: makeObjId(),
      page: at,
      covers: b.covers.map((c) => ({ ...c })),
      origin: 'new' as const,
      baselineHpt: Math.max(1, b.baselineHpt ?? 1),
    }));
    blocksRef.current = { ...blocksRef.current, [at]: srcBlocks };
    for (const b of srcBlocks) liveHtmlRef.current.set(b.id, b.html);
    const srcObjs = (objectsRef.current[cur] ?? []).map((o) => ({ ...o, id: makeObjId(), page: at }));
    objectsRef.current = { ...objectsRef.current, [at]: srcObjs };
    if (pageBgRef.current[cur]) pageBgRef.current = { ...pageBgRef.current, [at]: pageBgRef.current[cur] };
    if (pageRotationRef.current[cur]) pageRotationRef.current = { ...pageRotationRef.current, [at]: pageRotationRef.current[cur] };
    if (blankPageSizeRef.current[cur]) blankPageSizeRef.current = { ...blankPageSizeRef.current, [at]: { ...blankPageSizeRef.current[cur] } };
    if (pageResizeRef.current[cur]) pageResizeRef.current = { ...pageResizeRef.current, [at]: { ...pageResizeRef.current[cur] } };
    if (pageResizeModeRef.current[cur]) pageResizeModeRef.current = { ...pageResizeModeRef.current, [at]: pageResizeModeRef.current[cur] };
    setInsertedPageCount(insertedPagesRef.current.size);
    setObjectsByPage({ ...objectsRef.current });
    setBlocksByPage({ ...blocksRef.current });
    setPageBgByPage({ ...pageBgRef.current });
    setSelectedIds([]);
    setFocusedBlockId(null);
    focusedBlockRef.current = null;
    setCurrentPage(at);
    bumpPageOps();
    pushHistoryAfterPageOp();
    scheduleResolve();
  }, [pdfFile, flushBlocks, openGapAt, bumpPageOps, pushHistoryAfterPageOp, scheduleResolve]);

  const rotateCurrentPage = useCallback((deg: 90 | 180 | 270) => {
    if (!pdfFile) return;
    flushBlocks();
    const cur = currentPageRef.current;
    pageRotationRef.current = {
      ...pageRotationRef.current,
      [cur]: (((pageRotationRef.current[cur] ?? 0) + deg) % 360 + 360) % 360,
    };
    setSelectedIds([]);
    bumpPageOps();
    pushHistoryAfterPageOp();
  }, [pdfFile, flushBlocks, bumpPageOps, pushHistoryAfterPageOp]);

  const reorderPages = useCallback((from: number, to: number) => {
    if (!pdfFile) return;
    const total = totalDisplayPages();
    if (from === to || from < 1 || from > total || to < 1 || to > total) return;
    flushBlocks();
    movePage(from, to);
    setSelectedIds([]);
    setFocusedBlockId(null);
    focusedBlockRef.current = null;
    setCurrentPage(to);
    bumpPageOps();
    pushHistoryAfterPageOp();
    scheduleResolve();
  }, [pdfFile, totalDisplayPages, flushBlocks, movePage, bumpPageOps, pushHistoryAfterPageOp, scheduleResolve]);

  /** Insert a blank page (with an optional chosen size) before/after `displayPage`. */
  const insertBlankPageWithSize = useCallback((displayPage: number, size: { w: number; h: number } | null, before: boolean) => {
    if (!pdfFile) return;
    flushBlocks();
    const at = Math.max(1, Math.min(before ? displayPage : displayPage + 1, totalDisplayPages() + 1));
    openGapAt(at);
    if (size) blankPageSizeRef.current = { ...blankPageSizeRef.current, [at]: size };
    setInsertedPageCount(insertedPagesRef.current.size);
    setObjectsByPage({ ...objectsRef.current });
    setBlocksByPage({ ...blocksRef.current });
    setPageBgByPage({ ...pageBgRef.current });
    setSelectedIds([]);
    setFocusedBlockId(null);
    focusedBlockRef.current = null;
    setCurrentPage(at);
    bumpPageOps();
    pushHistoryAfterPageOp();
    scheduleResolve();
  }, [pdfFile, flushBlocks, openGapAt, totalDisplayPages, bumpPageOps, pushHistoryAfterPageOp, scheduleResolve]);

  /** Resize target pages to an exact pt size (preview + export). */
  const resizePages = useCallback((size: { w: number; h: number }, targets: number[], mode: 'stretch' | 'center' | 'preserve' = 'stretch') => {
    if (!pdfFile || targets.length === 0) return;
    flushBlocks();
    const next = { ...pageResizeRef.current };
    const nextModes = { ...pageResizeModeRef.current };
    for (const p of targets) {
      next[p] = { w: size.w, h: size.h };
      nextModes[p] = mode;
    }
    pageResizeRef.current = next;
    pageResizeModeRef.current = nextModes;
    bumpPageOps();
    pushHistory();
  }, [pdfFile, flushBlocks, bumpPageOps, pushHistory]);

  /** Portrait/Landscape: swaps each target page's CURRENT dimensions —
   *  already-correct pages are a no-op. */
  const setPageOrientation = useCallback(async (orientation: 'portrait' | 'landscape', targets: number[]) => {
    if (!pdfFile || targets.length === 0) return;
    flushBlocks();
    // AUDIT A4.2 — ensurePageDims → pdf.getPage can reject (died worker,
    // unreadable page). Without a catch the button silently did nothing and
    // the rejection was unhandled. Now: visible error, no half-mutated state.
    try {
      let changed = false;
      const next = { ...pageResizeRef.current };
      for (const p of targets) {
        const dims = await ensurePageDims(p);
        const isPortrait = dims.h >= dims.w;
        const wantPortrait = orientation === 'portrait';
        if (isPortrait === wantPortrait) continue; // already correct → no-op
        next[p] = { w: dims.h, h: dims.w };
        changed = true;
      }
      if (!changed) return;
      pageResizeRef.current = next;
      const nextModes = { ...pageResizeModeRef.current };
      for (const p of targets) nextModes[p] = 'fit'; // uniform scale + center
      pageResizeModeRef.current = nextModes;
      bumpPageOps();
      pushHistory();
    } catch {
      setError('Could not read the page size — the PDF may have become unreadable. Try reloading the file.');
    }
  }, [pdfFile, flushBlocks, ensurePageDims, bumpPageOps, pushHistory]);

  /** FINAL PHASE 7 — Add white border: grows each target page by 2×margin on
   *  both axes and shifts content inward by the margin (translateContent,
   *  never scaled). Text blocks/objects/covers move with the content so the
   *  preview matches the saved PDF 1:1. */
  const addWhiteMargin = useCallback(async (marginMM: number, targets: number[]) => {
    if (!pdfFile || targets.length === 0 || !(marginMM > 0)) return;
    flushBlocks();
    // AUDIT A4.3 — same unhandled-rejection hole as setPageOrientation: the
    // first ensurePageDims await ran outside any catch. Wrapped so a dead
    // pdf.js worker shows an error instead of silently doing nothing.
    try {
      const m = marginMM * MM_TO_PT;
      const next = { ...pageResizeRef.current };
      const nextModes = { ...pageResizeModeRef.current };
      for (const p of targets) {
        const dims = await ensurePageDims(p);
        const newW = dims.w + 2 * m;
        const newH = dims.h + 2 * m;
        next[p] = { w: newW, h: newH };
        nextModes[p] = 'center'; // export: translateContent(m, m) + setSize — content NEVER scaled
        // Blocks (pt space) + their original-glyph covers shift by the margin.
        const arr = blocksRef.current[p] ?? [];
        blocksRef.current = {
          ...blocksRef.current,
          [p]: arr.map((b) => ({
            ...b,
            x: b.x + m,
            y: b.y + m,
            covers: b.covers.map((c) => ({ ...c, x: c.x + m, y: c.y + m })),
          })),
        };
        // Objects (fractions) re-anchor to the GROWN page.
        const objs = objectsRef.current[p] ?? [];
        objectsRef.current = {
          ...objectsRef.current,
          [p]: objs.map((o) => ({
            ...o,
            x: (o.x * dims.w + m) / newW,
            y: (o.y * dims.h + m) / newH,
            x2: o.x2 != null ? (o.x2 * dims.w + m) / newW : undefined,
            y2: o.y2 != null ? (o.y2 * dims.h + m) / newH : undefined,
            points: o.points?.map((pt) => ({ x: (pt.x * dims.w + m) / newW, y: (pt.y * dims.h + m) / newH })),
          })),
        };
      }
      pageResizeRef.current = next;
      pageResizeModeRef.current = nextModes;
      setObjectsByPage({ ...objectsRef.current });
      setBlocksByPage({ ...blocksRef.current });
      bumpPageOps();
      pushHistory();
      scheduleResolve();
    } catch {
      setError('Could not apply the white border — the PDF may have become unreadable. Try reloading the file.');
    }
  }, [pdfFile, flushBlocks, ensurePageDims, bumpPageOps, pushHistory, scheduleResolve]);


    // ─── Fit-scale computation ───
  useEffect(() => {
    if (!pdfFile) return;
    const el = canvasWrapRef.current;
    if (!el) return;
    const compute = () => {
      const { w, h } = baseWHRef.current;
      // FINAL PHASE 5 — fit against the VISIBLE (rotated) page box.
      const rot = (((pageRotationRef.current[currentPageRef.current] ?? 0) % 360) + 360) % 360;
      const visW = rot % 180 === 90 ? h : w;
      const visH = rot % 180 === 90 ? w : h;
      const avail = el.clientWidth - 32;
      const availH = el.clientHeight - 32;
      if (visW > 0 && avail > 100) {
        const byW = avail / visW;
        const byH = availH > 120 ? availH / visH : Infinity;
        setFitScale(Math.min(2.5, Math.max(0.3, Math.min(byW, byH))));
      }
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pdfFile, pdfReadyTick, resultBlobUrl, pageOpsVersion, currentPage]);

  const pxPerPt = fitScale * zoom;

  // ─── Cover color: sample the page pixels around a text line so the whiteout
  // matches the actual page background (white, cream, a table cell...).
  const sampleCoverColor = useCallback((rx: number, ry: number, rw: number, rh: number): string => {
    const canvas = canvasRef.current;
    if (!canvas) return '#ffffff';
    const ctx = canvas.getContext('2d');
    if (!ctx) return '#ffffff';
    return sampleCoverColorOnCanvas(ctx, canvas.width, canvas.height, rx, ry, rw, rh);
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
    return isItemInvisibleOnCanvas(ctx, canvas.width, canvas.height, it);
  }, []);

  // ─── AUDIT FIX 2 — one import builder, two callers ──────────────────────────
  // While a reflow cascade is running, pages it builds must NOT push their
  // own history entries: the cascade folds EVERYTHING into its final
  // page-op snapshot (pushHistoryAfterPageOp). The builder consults this
  // flag; the cascade raises it for its whole run.
  const suppressBuildHistoryRef = useRef(false);

  /** AUDIT FIX 3 — import-time cross-page story linking. A paragraph the
   *  ORIGINAL document cut across a page break imports as two unrelated
   *  blocks (page N's bottom part + page N+1's top part), so editing the
   *  head never pulled from the continuation and a reflow split of the head
   *  duplicated the flow. When the cut LOOKS like mid-paragraph flow (the
   *  upper part ends within ~2.5 lines of the printable bottom, the lower
   *  part starts within ~3 lines of the page top, both share a column and a
   *  comparable width), the lower block joins the upper one's story chain
   *  (storyId + next storyOrder). Chain-aware: page N+1's block may itself
   *  already carry the story (a 3-page paragraph) — the NEW link always
   *  appends at the story's max order + 1. Runs after EVERY page build in
   *  both directions (building page N links N-1→N; building N-1 later links
   *  N-1→N when N is already built). Same-page flow needs no story: the
   *  derived-layout solver already pushes neighbours on growth. */
  const linkImportStoryAt = useCallback((curPageNo: number) => {
    const prevPageNo = curPageNo - 1;
    if (prevPageNo < 1) return;
    const prevArr = (blocksRef.current[prevPageNo] ?? []).filter((b) => !b.coverHolder && b.origin === 'original');
    const curArrAll = blocksRef.current[curPageNo] ?? [];
    const curArr = curArrAll.filter((b) => !b.coverHolder && b.origin === 'original');
    if (prevArr.length === 0 || curArr.length === 0) return;
    const prevLast = prevArr.reduce((a, b) => (b.y + measuredBlockHpt(b) > a.y + measuredBlockHpt(a) ? b : a));
    const curFirst = curArr.reduce((a, b) => (b.y < a.y ? b : a));
    if (curFirst.storyId) return; // already a story segment (chain or split)
    // Column + width comparability (a footer/heading in another column must
    // never inherit the previous page's story).
    const overlap = Math.min(prevLast.x + prevLast.width, curFirst.x + curFirst.width) - Math.max(prevLast.x, curFirst.x);
    if (!(overlap >= 0.5 * Math.min(prevLast.width, curFirst.width))) return;
    const { h: HptPrev } = getPageDimsSync(prevPageNo);
    const lineH = Math.max(6, prevLast.fontSize * Math.max(1, prevLast.lineFactor));
    const prevBottom = prevLast.y + measuredBlockHpt(prevLast);
    // The upper part must reach the printable bottom (it was CUT there), and
    // the lower part must start at the very top of its page.
    if (!(prevBottom >= HptPrev - 4 - 2.5 * lineH)) return;
    const lineH2 = Math.max(6, curFirst.fontSize * Math.max(1, curFirst.lineFactor));
    if (!(curFirst.y <= 3 * lineH2)) return;
    // Chain-aware order: append at the story's max order + 1. The HEAD is
    // stamped too — without a storyId on the upper block, flushBlocks'
    // story walk (and pull-up) never sees it and the chain is inert.
    const chainId = prevLast.storyId ?? `imp-${prevLast.id}`;
    if (!prevLast.storyId) {
      blocksRef.current = {
        ...blocksRef.current,
        [prevPageNo]: (blocksRef.current[prevPageNo] ?? []).map((x) => (x.id === prevLast.id ? { ...x, storyId: chainId, storyOrder: x.storyOrder ?? 0 } : x)),
      };
    }
    let maxOrder = -1;
    for (const arr of Object.values(blocksRef.current)) {
      for (const sb of arr) {
        if (sb.storyId === chainId) maxOrder = Math.max(maxOrder, sb.storyOrder ?? 0);
      }
    }
    const nextOrder = maxOrder + 1;
    blocksRef.current = {
      ...blocksRef.current,
      [curPageNo]: curArrAll.map((x) => (x.id === curFirst.id ? { ...x, storyId: chainId, storyOrder: nextOrder } : x)),
    };
    setBlocksByPage({ ...blocksRef.current });
  }, [getPageDimsSync, measuredBlockHpt]);

  /** The import pipeline shared by the visible render and the offscreen
   *  ensurePageBuilt build: items → lines → paragraphs → NotepadBlocks,
   *  records + live-html + state sync, then the build-time history push
   *  (with the undo/redo and op-fold guards renderNow always had). */
  const buildBlocksFromItems = useCallback((pageNo: number, assignable: Parameters<typeof dedupeOverlappingItems>[0], Wpt: number, Hpt: number, sampleColor: (rx: number, ry: number, rw: number, rh: number) => string) => {
    if (assignable.length === 0) return;
    // AUDIT FIX 1 — column-zone split (vertical XY-cut) + zone-scoped line
    // grouping and paragraph fusion: 2-column pages and tables import with
    // their structure intact. AUDIT FIX 5 — a real-font width predictor
    // powers the geometric bold detection (headings arrive bold).
    const predictWidth = (text: string, fontId: string, fontSize: number): number =>
      measureTextWidthPtFor(fontId, fontSize, false, false)(text, { bold: false, italic: false, underline: false, strike: false, sub: false, sup: false });
    const paras = buildPageParagraphs(assignable, Wpt, Hpt, predictWidth);
    const blocks: NotepadBlock[] = paras.map((p) => ({
      id: makeObjId(),
      page: pageNo,
      // TEST_57 — negative/oversized import coordinates are clamped before the
      // solver sees them: a hostile/odd PDF with leftPt < 0 or a box wider
      // than the page previously fed impossible geometry into the derived
      // layout (text pushed off-page on import).
      x: Math.max(0, Math.min(Wpt - 24, p.xPt)),
      y: Math.max(0, Math.min(Hpt - 12, p.yPt)),
      width: Math.max(24, Math.min(Wpt, p.widthPt)),
      fontSize: p.fontSize,
      fontId: p.fontId,
      color: '#111111',
      align: p.align,
      bold: p.bold,
      italic: false,
      underline: false,
      lineFactor: p.lineFactor,
      // FIX 4.2 — NO redundant <div><b>…</b></div> wrapper: `bold: p.bold`
      // already carries the block-level flag through the preview CSS
      // (styleBlockElement), the measure cache and the pdf-lib export
      // (effBold). Injecting per-line <b> tags double-bolded the text and
      // bloated every split/pull-up fragment with wrapper noise.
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
        color: sampleColor(it.leftF, it.topF, it.wF, it.hF),
      })),
      origin: 'original' as const,
    }));
    blocksRef.current = { ...blocksRef.current, [pageNo]: blocks };
    for (const b of blocks) liveHtmlRef.current.set(b.id, b.html);
    setBlocksByPage({ ...blocksRef.current });
    // AUDIT FIX 3 — after importing this page, link the page break flow:
    // this page's first block may continue the previous page's last block.
    linkImportStoryAt(pageNo);
    // Fix 4 (bug no6) — record the freshly imported text layer as its
    // own history snapshot. Without this, the stack only held the
    // pre-import empty document, so undoing the FIRST user edit
    // (e.g. a paragraph move) wiped the whole text layer instead of
    // restoring the unmodified import.
    // FINAL PHASE 14 fix — NOT while an undo/redo is applying: the
    // builder may re-visit the page an undone page-op revealed; that
    // rebuild belongs to the undo and must not truncate the redo stack.
    // AUDIT FIX 2 — NOT while a reflow cascade is running: the cascade's
    // final snapshot already carries every page it built.
    if (!historyApplyingRef.current && !suppressBuildHistoryRef.current) {
      // AUDIT B2 — fold op-revealed imports into the op's snapshot
      // (the op's snapshot must stay the direct undo target).
      if (foldNextBuildPushRef.current && historyRef.current.stack.length > 0) {
        foldNextBuildPushRef.current = false;
        historyRef.current.stack[historyRef.current.index] = buildSnapshot();
      } else {
        pushHistory();
      }
    }
  }, [pushHistory, buildSnapshot, linkImportStoryAt, measureTextWidthPtFor]);

  /** AUDIT FIX 2 — build a page's notepad blocks WITHOUT the visible canvas.
   *  The reflow cascade and any cross-page writer must import a page's
   *  original text BEFORE appending continuation/relocated content to it,
   *  otherwise the import on first visit REPLACED the page's records and
   *  wiped the machine-written blocks (the "page 2 shows reflow OR content"
   *  overlap bug). Renders the page OFFSCREEN at low scale so cover-color
   *  and item-visibility probes sample THIS page's real pixels. */
  const ensurePageBuilt = useCallback(async (pageNo: number): Promise<void> => {
    if (builtPagesRef.current.has(pageNo)) return;
    const pdf = pdfDocRef.current;
    if (!pdf) return;
    // A user-inserted blank page has no original text to import.
    if (isBlankDisplayPage(pageNo)) {
      builtPagesRef.current.add(pageNo);
      return;
    }
    // Mark built FIRST so a concurrent visible render can't start a second
    // build of the same page; a failure un-marks so the visit path retries.
    builtPagesRef.current.add(pageNo);
    try {
      const { w: Wpt, h: Hpt } = await ensurePageDims(pageNo);
      const off = document.createElement('canvas');
      const bgCss = pageBgRef.current[pageNo] ?? '#ffffff';
      const scale = Math.max(0.35, Math.min(1, 700 / Math.max(Wpt, Hpt)));
      off.width = Math.max(1, Math.floor(Wpt * scale));
      off.height = Math.max(1, Math.floor(Hpt * scale));
      const octx = off.getContext('2d', { willReadFrequently: true });
      if (!octx) return;
      octx.fillStyle = bgCss;
      octx.fillRect(0, 0, off.width, off.height);
      const page = await pdf.getPage(pdfPageOfDisplay(pageNo));
      const vp = page.getViewport({ scale });
      await page.render({ canvasContext: octx, viewport: vp, canvas: off, background: bgCss }).promise;
      const pdfCacheKey = pdfPageOfDisplay(pageNo);
      if (!textItemsCacheRef.current.has(pdfCacheKey)) {
        const items = await extractPdfTextItems(page, Wpt, Hpt);
        textItemsCacheRef.current.set(pdfCacheKey, items);
      }
      try { await page.cleanup(); } catch { /* ignore */ }
      const items = textItemsCacheRef.current.get(pdfCacheKey);
      const assignable = dedupeOverlappingItems((items ?? [])
        .filter((it) => it.str.trim() && sanitizeWinAnsi(it.str) === it.str)
        .filter((it) => !isItemInvisibleOnCanvas(octx, off.width, off.height, it)));
      buildBlocksFromItems(pageNo, assignable, Wpt, Hpt, (rx, ry, rw, rh) => sampleCoverColorOnCanvas(octx, off.width, off.height, rx, ry, rw, rh));
    } catch {
      // Page unreadable — leave it unbuilt so the visible visit path
      // (renderNow) retries with its own error surface.
      builtPagesRef.current.delete(pageNo);
    }
  }, [ensurePageDims, isBlankDisplayPage, pdfPageOfDisplay, buildBlocksFromItems]);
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
        // FINAL PHASE 5 — page rotation is applied by the page-box CSS
        // wrapper (canvas + overlay rotate TOGETHER, so all coordinates stay
        // in unrotated pt space and every tool keeps working). The render
        // itself therefore always uses the unrotated viewport.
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
        // AUDIT FIX 2 — the construction + history rules live in ONE shared
        // builder (the offscreen ensurePageBuilt path uses the same one).
        if (!builtPagesRef.current.has(currentPage)) {
          builtPagesRef.current.add(currentPage);
          buildBlocksFromItems(currentPage, assignable, Wpt, Hpt, sampleCoverColor);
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
      } finally {
        historyApplyingRef.current = false;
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
  }, [pdfFile, currentPage, pxPerPt, pdfReadyTick, sampleCoverColor, isItemInvisible, pageBgByPage, pushHistory, buildSnapshot, buildBlocksFromItems, ensurePageDims, isBlankDisplayPage, pdfPageOfDisplay, resultBlobUrl, pageOpsVersion]);

  // ─── Coordinate helpers ───
  const clientToPt = useCallback((clientX: number, clientY: number) => {
    const overlay = overlayRef.current;
    if (!overlay) return { x: 0, y: 0, fx: 0, fy: 0 };
    const rect = overlay.getBoundingClientRect();
    const { w, h } = baseWHRef.current;
    // FINAL PHASE 5 — the page box co-rotates with the canvas for rotated
    // pages; map the screen point back into the UNROTATED pt space so every
    // tool keeps working on rotated pages.
    const rot = (((pageRotationRef.current[currentPageRef.current] ?? 0) % 360) + 360) % 360;
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    let ex = sx;
    let ey = sy;
    if (rot === 90) { ex = sy; ey = rect.width - sx; }
    else if (rot === 180) { ex = rect.width - sx; ey = rect.height - sy; }
    else if (rot === 270) { ex = rect.height - sy; ey = sx; }
    const ppt = pxPerPtRef.current || 1;
    const fx = Math.min(1, Math.max(0, ex / Math.max(1, w * ppt)));
    const fy = Math.min(1, Math.max(0, ey / Math.max(1, h * ppt)));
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
        return { ...o, x: m.x / Wpt, y: m.y / Hpt, w: m.w / Wpt, h: m.h / Hpt, rotation: m.rotation, opacity: m.opacity, layout: m.layout, flipH: m.flipH, flipV: m.flipV, locked: m.locked };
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
    // Anchored boxes ride with their block's reflow offset — the outline,
    // the floating toolbar and the marquee all track the VISIBLE position.
    const anchoredDy = anchoredObjDy(o, reflowOffsetsRef.current);
    return { x: o.x * W, y: o.y * H + anchoredDy, w: (o.w ?? 0) * W, h: (o.h ?? 0) * H };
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
        const ox = o.x * w;
        // Anchored boxes (highlights/whiteouts) carry a derived displayDy —
        // the SAME value the preview renders and the export draws with.
        // Hit-testing at the visual position matches what the user sees,
        // not the pre-reflow position.
        const oy = o.y * h + anchoredObjDy(o, reflowOffsetsRef.current);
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
      // FIX 7 — capture whether a text block held the caret when the press
      // started (the click-off decision reads it at pointerup).
      const aeNow = typeof document !== 'undefined' ? document.activeElement : null;
      const layerNow = blocksLayerRef.current;
      const wasTextFocusedOnDown = !!layerNow && !!aeNow && (aeNow === layerNow || layerNow.contains(aeNow));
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
        dragStateRef.current = { kind: 'move', startX: pt.x, startY: pt.y, origAll, moved: false, wasTextFocusedOnDown };
        setMarqueeSynced(null);
        return;
      }
      // Press on empty space: a click creates a new text block at the spot
      // (Notepad), a drag becomes a marquee multi-select of objects.
      // FIX 7 — when a text block was focused, this press may only blur/flush
      // it (see commitDrag) — never create a stray block.
      dragStateRef.current = { kind: 'marquee', startX: pt.x, startY: pt.y, moved: false, wasTextFocusedOnDown };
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
    // FIX 3 — a LIVE crop drag: the overlay owns the captured pointer, so the
    // crop rect is driven here (the SVG handle's own handlers never see
    // retargeted events).
    if (cropDragRef.current) {
      cropPointerMoveRef.current?.(e);
      return;
    }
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
      // FIX 7 — a click (no drag) on empty canvas while a TEXT block held the
      // caret only blurs/flushes that block: it never also drops a stray new
      // text block. The NEXT empty-canvas click (nothing focused) creates it.
      if (!st.moved && st.wasTextFocusedOnDown) {
        blocksLayerRef.current?.blur();
        scheduleFlush(60);
      }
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
      } else if (!st.wasTextFocusedOnDown || st.moved) {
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
      // Anchor the fresh box to the text block it visually marks — the most
      // overlapped non-holder block under the drag rect. Anchored boxes ride
      // the block's reflow offset (displayDy) in preview AND export.
      if (d.type === 'highlight' || d.type === 'whiteout') {
        const anchor = anchorBlockIdFor(currentPage, d.x * w, d.y * h, (d.w ?? 0) * w, (d.h ?? 0) * h);
        if (anchor) committed.anchorBlockId = anchor;
      }
      updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), committed] }));
      setSelection([committed.id]);
    } else if (st.kind === 'move' || st.kind === 'resize') {
      // Re-anchor moved/resized box objects to whatever block sits under
      // them NOW (a highlight dragged onto another paragraph follows that
      // paragraph from then on).
      const draggedIds = new Set((st.origAll ?? []).map((o) => o.id));
      if (st.moved !== false && draggedIds.size > 0) {
        const { w: W2, h: H2 } = baseWHRef.current;
        const needsReanchor = (objectsRef.current[currentPage] ?? []).some(
          (o) => draggedIds.has(o.id) && (o.type === 'highlight' || o.type === 'whiteout'),
        );
        if (needsReanchor) {
          updateObjects((prev) => ({
            ...prev,
            [currentPage]: (prev[currentPage] ?? []).map((o) => {
              if (!draggedIds.has(o.id) || (o.type !== 'highlight' && o.type !== 'whiteout')) return o;
              const anchor = anchorBlockIdFor(currentPage, o.x * W2, o.y * H2, (o.w ?? 0) * W2, (o.h ?? 0) * H2);
              return { ...o, anchorBlockId: anchor ?? undefined };
            }),
          }), false);
        }
      }
      // Record history for the completed move/resize (state already updated without record)
      if (st.moved !== false) pushHistory();
    }
  }, [currentPage, updateObjects, pxPerPt, pushHistory, objBBoxPt, setSelection, setMarqueeSynced, selectedIds, addBlockAt, anchorBlockIdFor, scheduleFlush, blocksLayerRef]);

  const onOverlayPointerUp = useCallback(() => {
    // FIX 3 — end a live crop drag (the captured pointerup lands here, not on
    // the SVG handle), then run the regular drag commit (no-op for crops).
    cropPointerUpRef.current?.();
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
    // (blocks and objects WITH their page fields), the inserted-page marks,
    // the per-page background colors AND the built-page marks. Later breaks
    // shift earlier marks. The pure helpers live in doc-stage and are the
    // SAME ones the automatic reflow uses — one re-keying rule everywhere.
    blocksRef.current = shiftPageRecords(blocksRef.current, cur);
    objectsRef.current = shiftPageRecords(objectsRef.current, cur);
    insertedPagesRef.current = shiftPageSet(insertedPagesRef.current, cur);
    setInsertedPageCount(insertedPagesRef.current.size);
    pageBgRef.current = shiftPageStringRecord(pageBgRef.current, cur);
    setPageBgByPage({ ...pageBgRef.current });
    // Built-page marks follow their content: an already-built display page
    // that moves below the break stays "built" at its NEW number, so the
    // notepad builder never re-extracts the original PDF text over the
    // user's moved/edited blocks (that wipe was silent data loss).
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

    // (nextPage is already registered by shiftPageSet above — the set holds
    // the new blank mark; the count was set from its size.)
    setObjectsByPage({ ...objectsRef.current });
    setBlocksByPage({ ...blocksRef.current });
    setSelectedIds([]);
    setFocusedBlockId(null);
    focusedBlockRef.current = null;
    setOpenMenu(null);
    pushHistoryAfterPageOp();
    setCurrentPage(nextPage);
  }, [findBlockById, flushBlocks, pushHistoryAfterPageOp, measuredBlockHpt]);

  // ─── Automatic reflow: split overflowing blocks/tables across pages ────────
  // The splitter (notepad-split) cuts a block at a VISUAL LINE boundary and
  // rebuilds head/tail HTML that keeps every inline run — the no-silent-loss
  // invariant. The page re-keying helpers (the SAME ones the page break uses)
  // insert the continuation page. One pass splits at most one block or table
  // per page; passes repeat (guard-capped) until nothing overflows anywhere.
  // History gets ONE snapshot for the whole operation, so undo reverts it all.

  const reflowOverflowNow = useCallback(async (opts?: { liveCaretBlockId?: string | null }) => {
    if (!pdfFile || isProcessing) return;
    flushBlocks();
    setIsProcessing(true);
    // AUDIT FIX 2 — pages the cascade builds mid-run must not push their own
    // history entries; the final page-op snapshot carries everything.
    suppressBuildHistoryRef.current = true;
    let didSplit = false;
    // VIRTUAL CASCADE — pages before this index are provably unchanged (a
    // split only mutates records at p and > p), so the next pass resumes
    // here instead of rescanning the whole document.
    let resumeFrom = 1;
    // VIRTUAL CASCADE — set when both the trimmed page and the continuation
    // page solve clean virtually: no further pass can find anything to split.
    let cascadeComplete = false;
    // Display page the last split sent its tail to (null = no tail this pass,
    // e.g. the font-shrink fallback which only mutates page p itself).
    let splitTargetNext: number | null = null;
    try {
      for (let pass = 0; pass < 30; pass++) {
        let any = false;
        const pageKeys = Object.keys(blocksRef.current).map(Number).sort((a, b) => a - b);
        for (const p of pageKeys) {
          if (p < resumeFrom) continue;
          const recBlocks = (blocksRef.current[p] ?? []).filter((b) => !b.coverHolder);
          const recObjs = objectsRef.current[p] ?? [];
          if (recBlocks.length === 0 && recObjs.length === 0) continue;
          const { w: Wpt, h: Hpt } = await ensurePageDims(p);
          // Obstacles — identical mapping to resolveNow and the export solve.
          const obstacles: SolverObstacle[] = [];
          for (const o of recObjs) {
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
          for (const b of recBlocks) {
            const h = measuredBlockHpt(b);
            solverBlocks.push({ id: b.id, x: b.x, y: b.y, w: b.width, h, h0: Math.max(1, b.baselineHpt ?? h), canPush: b.origin === 'original' });
          }
          // FIX 1.2 — the SAME 3-arg solver rules as the preview and the
          // export run here: reflow must never disagree with what the user
          // sees or what the PDF saves.
          // FIX 1 — 2-pass wrapped-width solve: smart-wrapped blocks are
          // re-measured at their actual narrowed width before the cascade
          // decides what overflows (an under-measured block would neither
          // split nor push its neighbours).
          const solverResult = solveTwoPass(solverBlocks, obstacles, {
            pageHeightPt: Hpt,
            pageWidthPt: Wpt,
            minGapPt: REFLOW_GAP_PT,
            marginBottomPt: 4,
            minWrapWidthPt: SMART_WRAP_MIN_PT,
          }, (id) => recBlocks.find((b) => b.id === id));
          const offsets = solverResult.offsets;
          const overflowing = computeOverflowingBlocks(solverBlocks, offsets, Hpt, 4);

          // A) fix overflowing TEXT blocks. Walk the overflow report top-down:
          // split the first target that yields a head/tail cut; shrink the
          // font when the content is unbreakable; and when a target can do
          // NEITHER — a 1-line push victim with no room for even one line —
          // move the WHOLE block to the next page (branch C below).
          const textTargets = solverBlocks.filter((sb) => overflowing.has(sb.id)).sort((a, b) => a.y - b.y);
          for (const target of textTargets) {
            const b = recBlocks.find((x) => x.id === target.id);
            const off = offsets.get(target.id);
            if (!b || !off) continue;
            const headTop = b.y + off.dy;
            const headSpace = Hpt - 4 - headTop;
            const effWidth = Math.max(24, b.width + off.dw - (b.indentPt ?? 0));
            const html = liveHtmlRef.current.get(b.id) ?? b.html;
            const root = document.createElement('div');
            root.innerHTML = html;
            const segs = collectBlockSegments(root);
            let yielded = false;
            if (headSpace > 0 && segs.some((s) => s.text.trim())) {
                // Export-parity head cap: pdf-lib wraps with the REAL TTF —
                // the head must fit under BOTH measurements, so the fontkit
                // line count (when the bundled font is available) can only
                // SHRINK the head. Never under-report, never clip on save.
                let headCap = headSpace;
                const fd = getFontById(b.fontId);
                if (fd.ttfFile) {
                  const ok = await preloadFontkitFont(b.fontId, fd.ttfFile);
                  if (ok && fontkitFontLoaded(b.fontId)) {
                    const plain = segmentsToPlainText(segs);
                    const fkLines = fontkitMeasureLineCount(b.fontId, plain, b.fontSize, effWidth);
                    if (fkLines != null) headCap = Math.min(headCap, fkLines * b.fontSize * b.lineFactor);
                  }
                }
                const split0 = splitBlockSegmentsAtLines(
                  segs, b.fontSize, b.lineFactor, headCap,
                  measureTextWidthPtFor(b.fontId, b.fontSize, b.bold, b.italic),
                  effWidth,
                );
                // AUDIT FIX (split idempotency) — the head must fit under BOTH
                // measurements. pdf-metrics plans the wrap; the PREVIEW DOM
                // (solver heights via measuredBlockHpt) can disagree by ~10%
                // with fallback fonts. A head that fits pdf-metrics but still
                // overflows the page under the DOM measure re-overflowed the
                // solve on the very next cascade pass, so the SAME head was
                // re-split every pass — duplicating tail fragments onto
                // successive pages and drifting characters away with every
                // flush. Shrink the head one line at a time (re-split with a
                // smaller cap) until the PREVIEW measure fits too; the tail
                // carries the difference, losslessly.
                let split = split0;
                if (split0) {
                  const lineH = b.fontSize * Math.max(1, b.lineFactor);
                  let cap = headCap;
                  for (let guard = 0; guard < 80; guard++) {
                    const probe = { ...b, html: split.headHtml };
                    const probeH = measureBlockHeightPt(probe, Math.max(24, probe.width - (probe.indentPt ?? 0)), split.headHtml);
                    if (headTop + probeH <= Hpt - 4) break; // fits BOTH measures
                    cap -= lineH;
                    if (cap <= 0) break; // cannot shrink further
                    const smaller = splitBlockSegmentsAtLines(
                      segs, b.fontSize, b.lineFactor, cap,
                      measureTextWidthPtFor(b.fontId, b.fontSize, b.bold, b.italic),
                      effWidth,
                    );
                    if (!smaller) break; // head already ≤ one line — keep it
                    split = smaller;
                  }
                }
                if (split) {
                  const nextPage = p + 1;
                  splitTargetNext = nextPage;
                  const totalNow = (numPages ?? 0) + insertedPagesRef.current.size;
                  if (nextPage <= totalNow) {
                    // AUDIT FIX 2 — the continuation lands on the EXISTING
                    // next page: import its original text FIRST. Without this
                    // the page built later (first visit) REPLACED the records
                    // and wiped the continuation (the page-2 overlap bug).
                    await ensurePageBuilt(nextPage);
                    // Mid-document insert: shift every page-keyed record down
                    // one page (the SAME pure helpers the page break uses).
                    blocksRef.current = shiftPageRecords(blocksRef.current, p);
                    objectsRef.current = shiftPageRecords(objectsRef.current, p);
                    insertedPagesRef.current = shiftPageSet(insertedPagesRef.current, p);
                    pageBgRef.current = shiftPageStringRecord(pageBgRef.current, p);
                    const shiftedBuilt = new Set<number>();
                    for (const q of builtPagesRef.current) shiftedBuilt.add(q > p ? q + 1 : q);
                    builtPagesRef.current = shiftedBuilt;
                    // AUDIT FIX (reflow page growth) — the display→pdf map must
                    // shift with the records and gain the blank continuation
                    // page (0 = machine-created blank). Without this the UI
                    // never shows the new page, the ORIGINAL next page's
                    // content becomes unreachable and would silently drop
                    // out of the saved PDF.
                    const nextMap: Record<number, number> = {};
                    for (const [k, v] of Object.entries(pagePdfMapRef.current)) {
                      const n = Number(k);
                      nextMap[n > p ? n + 1 : n] = v;
                    }
                    nextMap[nextPage] = 0;
                    pagePdfMapRef.current = nextMap;
                    // FINAL PHASE 9/10 — the continuation page is machine-
                    // created: existing auto marks shift with their pages.
                    const nextAuto = new Set<number>();
                    for (const q of autoCreatedPagesRef.current) nextAuto.add(q > p ? q + 1 : q);
                    nextAuto.add(nextPage);
                    autoCreatedPagesRef.current = nextAuto;
                  } else {
                    // Appended after the last page — still machine-created.
                    pagePdfMapRef.current = { ...pagePdfMapRef.current, [nextPage]: 0 };
                    autoCreatedPagesRef.current = new Set([...autoCreatedPagesRef.current, nextPage]);
                    // FIX (reflow append blank-mark) — mark the machine-created
                    // page in insertedPagesRef like EVERY other machine page
                    // (mid-doc split, page break, duplicate). Without the mark
                    // isBlankDisplayPage(nextPage) stays false, so
                    // ensurePageDims cannot inherit the source page's size: on
                    // mixed-size documents the on-screen continuation page fell
                    // back to page 1's dims while the export used prevRealSize
                    // — preview and saved PDF disagreed. (setInsertedPageCount
                    // runs once in the didSplit block below.)
                    insertedPagesRef.current = new Set([...insertedPagesRef.current, nextPage]);
                  }
                  // Trim the original block to the head (records only — the
                  // live DOM rebuilds from state). Story provenance: head
                  // keeps the story (id + order) it already had — or starts
                  // one keyed by the original block id.
                  const arr = blocksRef.current[p] ?? [];
                  const storyId = b.storyId ?? b.id;
                  const storyOrder = b.storyOrder ?? 0;
                  blocksRef.current = { ...blocksRef.current, [p]: arr.map((x) => (x.id === b.id ? { ...x, html: split.headHtml, storyId, storyOrder } : x)) };
                  liveHtmlRef.current.set(b.id, split.headHtml);
                  // Continuation on the next page: same styling, no covers,
                  // never pushes (origin 'new') — and the SAME story with the
                  // next order, so head→tail chains stay traceable.
                  // FIX 1.3 — never blindly pin y = 36: floor the continuation
                  // below any content already occupying the top of nextPage
                  // (+ REFLOW_GAP_PT clearance).
                  const contY = continuationTopPt(
                    blocksRef.current[nextPage] ?? [],
                    (nb) => pageHeightCacheRef.current.get(nb.id) ?? measuredBlockHpt(nb),
                    storyId,
                  );
                  const cont: NotepadBlock = { ...b, id: makeObjId(), page: nextPage, y: contY, html: split.tailHtml, covers: [], origin: 'new', baselineHpt: 1, storyId, storyOrder: storyOrder + 1 };
                  blocksRef.current = { ...blocksRef.current, [nextPage]: [...(blocksRef.current[nextPage] ?? []), cont] };
                  liveHtmlRef.current.set(cont.id, cont.html);
                  // AUDIT FIX 3 — the head may already belong to an IMPORT
                  // story (a paragraph the original document cut across the
                  // page break) with LATER segments: the continuation takes
                  // headOrder+1, so every existing later segment shifts one
                  // order to keep storyOrder == reading order (otherwise the
                  // import continuation and the new continuation tie on the
                  // same order and the chain sorts ambiguously).
                  {
                    const bumped = new Map<string, number>();
                    for (const arr2 of Object.values(blocksRef.current)) {
                      for (const sb of arr2) {
                        if (sb.storyId === storyId && sb.id !== b.id && sb.id !== cont.id && (sb.storyOrder ?? 0) > storyOrder) {
                          bumped.set(sb.id, (sb.storyOrder ?? 0) + 1);
                        }
                      }
                    }
                    if (bumped.size > 0) {
                      const patched: Record<number, NotepadBlock[]> = {};
                      for (const [pgStr, arr2] of Object.entries(blocksRef.current)) {
                        patched[Number(pgStr)] = arr2.map((sb) => (bumped.has(sb.id) ? { ...sb, storyOrder: bumped.get(sb.id) ?? (sb.storyOrder ?? 0) } : sb));
                      }
                      blocksRef.current = patched;
                    }
                  }
                  didSplit = true;
                  any = true;
                  yielded = true;
                  // AUDIT FIX 4 — live-caret split: hand the caret to the
                  // continuation so typing continues exactly where the text
                  // flowed (Word behavior). The stale head element is
                  // discarded IMMEDIATELY — a keystroke landing in it before
                  // the rebuild would sync its FULL pre-split content back
                  // over the trimmed record. pendingFocus + the page switch
                  // drive the focus transfer through the layer's rAF path.
                  if (opts?.liveCaretBlockId && b.id === opts.liveCaretBlockId) {
                    const staleEl = blockElsRef.current.get(b.id);
                    if (staleEl) { staleEl.remove(); blockElsRef.current.delete(b.id); }
                    pendingFocusRef.current = cont.id;
                    setCurrentPage(nextPage);
                  }
                } else {
                  // Unbreakable (single token taller than the space) — shrink
                  // the font until the block fits, floored at 6 pt.
                  let size = b.fontSize;
                  while (size > 6) {
                    size -= 1;
                    const probe = { ...b, fontSize: size };
                    const hAt = measureBlockHeightPt(probe, Math.max(24, probe.width - (probe.indentPt ?? 0)));
                    if (b.y + off.dy + hAt <= Hpt - 4) {
                      const arr = blocksRef.current[p] ?? [];
                      blocksRef.current = { ...blocksRef.current, [p]: arr.map((x) => (x.id === b.id ? { ...x, fontSize: size } : x)) };
                      didSplit = true;
                      any = true;
                      yielded = true;
                      break;
                    }
                  }
                }
              }
              if (yielded) break;
              // C) AUDIT FIX (push-victim flow) — this target can yield
              // nothing: a 1-line block pushed past the printable bottom has
              // no room for even one line (headSpace ≤ one line height), so
              // the splitter returns null and the 6 pt font floor can never
              // fit either. The old code stopped here — the cascade stalled,
              // the banner never cleared and the page kept its overflow.
              // Word behavior: the last lines of a FULL page flow onto the
              // next page WHOLE. Move the block to page p+1 (created when
              // missing, same machine-page marks the split append uses),
              // placed below that page's existing content. Story invariant:
              // the block always lands on p+1, so head→continuation chains
              // stay page+1 and pull-up keeps working.
              const nextPage = p + 1;
              splitTargetNext = nextPage;
              const totalNowReloc = (numPages ?? 0) + insertedPagesRef.current.size;
              if (nextPage > totalNowReloc) {
                // Appended after the last page — machine-created.
                pagePdfMapRef.current = { ...pagePdfMapRef.current, [nextPage]: 0 };
                autoCreatedPagesRef.current = new Set([...autoCreatedPagesRef.current, nextPage]);
                insertedPagesRef.current = new Set([...insertedPagesRef.current, nextPage]);
              } else {
                // AUDIT FIX 2 — import the next page's original text BEFORE
                // the relocated block joins its records (same overwrite guard
                // as the split branch).
                await ensurePageBuilt(nextPage);
              }
              const nextExisting = blocksRef.current[nextPage] ?? [];
              let belowTop = 0;
              for (const nb of nextExisting) {
                if (nb.coverHolder) continue;
                const nh = pageHeightCacheRef.current.get(nb.id) ?? measuredBlockHpt(nb);
                belowTop = Math.max(belowTop, nb.y + nh);
              }
              // FIX 1.3 — continuation-grade clearance (REFLOW_GAP_PT) below
              // the deepest non-cover block, never above STORY_CONT_TOP_PT.
              const moved: NotepadBlock = { ...b, page: nextPage, y: Math.max(STORY_CONT_TOP_PT, belowTop + REFLOW_GAP_PT) };
              blocksRef.current = {
                ...blocksRef.current,
                [p]: (blocksRef.current[p] ?? []).filter((x) => x.id !== b.id),
                [nextPage]: [...nextExisting, moved],
              };
              blockElsRef.current.get(b.id)?.remove();
              blockElsRef.current.delete(b.id);
              didSplit = true;
              any = true;
              break;
          }
          if (any) { // records changed (pages may have shifted) — rebuild on the next pass
            resumeFrom = p;
            // VIRTUAL CASCADE — check without rendering whether the trimmed
            // page AND the continuation page now fit. Only a verdict built on
            // exact dims (non-null result) may stop the cascade early; an
            // unknown dims verdict (null) falls back to the full rescan.
            const virtP = solvePageVirtual(p);
            const pClean = virtP != null && virtP.overflowed.size === 0;
            let nextClean = splitTargetNext == null;
            if (splitTargetNext != null) {
              const nextBlocks = blocksRef.current[splitTargetNext] ?? [];
              const virtNext = solvePageVirtual(splitTargetNext);
              nextClean = nextBlocks.length === 0 || (virtNext != null && virtNext.overflowed.size === 0);
            }
            if (pClean && nextClean) cascadeComplete = true;
            splitTargetNext = null;
            break;
          }

          // B) split the first overflowing TABLE (tables are obstacles, not
          // solver blocks — the head keeps the rows that fit, the tail
          // continues on the next page).
          for (const o of recObjs) {
            if (o.type !== 'table') continue;
            const topPt = o.y * Hpt;
            const hPt = (o.h ?? 0) * Hpt;
            if (topPt + hPt <= Hpt - 4) continue;
            const rows = Math.max(1, o.rows ?? 1);
            const rowH = hPt / rows;
            const maxRows = Math.floor(Math.max(0, Hpt - 4 - topPt) / Math.max(1, rowH));
            const sp = splitTableRows(o, maxRows);
            if (!sp) continue;
            const nextPage = p + 1;
            const totalNow = (numPages ?? 0) + insertedPagesRef.current.size;
            if (nextPage <= totalNow) {
              // AUDIT FIX 2 — import the next page's original text before the
              // table tail joins its records (same overwrite guard as the
              // text-split branch).
              await ensurePageBuilt(nextPage);
              blocksRef.current = shiftPageRecords(blocksRef.current, p);
              objectsRef.current = shiftPageRecords(objectsRef.current, p);
              insertedPagesRef.current = shiftPageSet(insertedPagesRef.current, p);
              pageBgRef.current = shiftPageStringRecord(pageBgRef.current, p);
              const shiftedBuilt = new Set<number>();
              for (const q of builtPagesRef.current) shiftedBuilt.add(q > p ? q + 1 : q);
              builtPagesRef.current = shiftedBuilt;
              // AUDIT FIX (reflow page growth) — map shifts + gains the blank
              // continuation page (same invariant as the text-split branch).
              const nextMap: Record<number, number> = {};
              for (const [k, v] of Object.entries(pagePdfMapRef.current)) {
                const n = Number(k);
                nextMap[n > p ? n + 1 : n] = v;
              }
              nextMap[nextPage] = 0;
              pagePdfMapRef.current = nextMap;
              // FINAL PHASE 9/10 — machine-created continuation page.
              const nextAuto = new Set<number>();
              for (const q of autoCreatedPagesRef.current) nextAuto.add(q > p ? q + 1 : q);
              nextAuto.add(nextPage);
              autoCreatedPagesRef.current = nextAuto;
            } else {
              pagePdfMapRef.current = { ...pagePdfMapRef.current, [nextPage]: 0 };
              autoCreatedPagesRef.current = new Set([...autoCreatedPagesRef.current, nextPage]);
              // FIX (reflow append blank-mark) — same invariant as the text
              // split: the machine-created page is marked in insertedPagesRef
              // so dims inherit the source page (preview/export 1:1).
              insertedPagesRef.current = new Set([...insertedPagesRef.current, nextPage]);
            }
            const arr = objectsRef.current[p] ?? [];
            objectsRef.current = {
              ...objectsRef.current,
              [p]: arr.map((x) => (x.id === o.id ? { ...x, rows: sp.headRows, cells: sp.headCells, h: Math.max(0.01, (sp.headRows * rowH) / Hpt) } : x)),
              [nextPage]: [
                ...(objectsRef.current[nextPage] ?? []),
                {
                  ...o,
                  id: makeObjId(),
                  page: nextPage,
                  y: Math.max(0.01, 12 / Hpt),
                  h: Math.max(0.01, (sp.tailRows * rowH) / Hpt),
                  rows: sp.tailRows,
                  cells: sp.tailCells,
                } as EditObj,
              ],
            };
            didSplit = true;
            any = true;
            break;
          }
          if (any) {
            resumeFrom = p;
            break;
          }
        }
        if (!any || cascadeComplete) break;
      }
    } catch {
      // AUDIT A4.4 — this loop had try/finally only: a rejected
      // ensurePageDims / preloadFontkitFont escaped as an unhandled
      // rejection while the overflow banner stayed up with no explanation.
      setError('Reflow could not read every page — the PDF may have become unreadable. Try reloading the file.');
    } finally {
      // AUDIT FIX 2 — the cascade's snapshot now carries every page it built.
      suppressBuildHistoryRef.current = false;
      setIsProcessing(false);
    }
    if (didSplit) {
      setObjectsByPage({ ...objectsRef.current });
      setBlocksByPage({ ...blocksRef.current });
      setPageBgByPage({ ...pageBgRef.current });
      setInsertedPageCount(insertedPagesRef.current.size);
      // AUDIT FIX (reflow page growth) — the display→pdf map changed, so the
      // canvas/thumbnail rail must re-render (they watch pageOpsVersion).
      bumpPageOps();
      pushHistoryAfterPageOp();
      bumpReflow();
      scheduleResolve();
      // Banner clears as soon as the re-solve reports nothing overflowing.
      overflowIdsRef.current = new Set();
      setOverflowIds(new Set());
    }
  }, [pdfFile, isProcessing, flushBlocks, ensurePageBuilt, ensurePageDims, measuredBlockHpt, measureBlockHeightPt, measureTextWidthPtFor, numPages, pushHistoryAfterPageOp, bumpPageOps, bumpReflow, scheduleResolve, solvePageVirtual, solveTwoPass]);
  // FIX 4 — late binding: scheduleResolve's rAF kick consumes the cascade
  // through this ref (a direct reference would be a TDZ crash — the cascade
  // is declared further down the component body).
  useEffect(() => { reflowOverflowNowRef.current = reflowOverflowNow; }, [reflowOverflowNow]);

  // FINAL PHASE 5c — debounced auto-reflow trigger. Keyed on the overflow
  // report, the toggle, the processing flag AND the focus state, so a blur
  // (focusedBlockId → null) re-arms the timer after a typing session
  // (spec Test 12) while typing itself never triggers a split (Test 11).
  // Focus is checked LIVE (activeElement inside the contenteditable layer) —
  // the blur handler deliberately never clears focusedBlockRef, so a stale
  // ref alone would block the post-blur auto-split forever. Audit FIX 1:
  // autoReflowArmTick re-runs this effect after EVERY flush (the last flush
  // of a session is the post-blur one), closing the gap where an overflow
  // detected while focused early-returned and then never re-armed.
  // AUDIT FIX 4 — with ENABLE_LIVE_REFLOW the timer ALSO fires under a live
  // caret, but only when the user has PAUSED typing (no keystroke inside the
  // arm window — the timer re-arms itself while they keep going) AND the
  // caret sits at the very END of the focused block (appending, never
  // mid-edit); the cascade then carries the caret onto the continuation.
  const blockLayerFocused = () => {
    const layer = blocksLayerRef.current;
    const ae = typeof document !== 'undefined' ? document.activeElement : null;
    return !!layer && !!ae && (ae === layer || layer.contains(ae));
  };
  useEffect(() => {
    if (!pdfFile) return;
    if (!autoReflowEnabled) return;
    if (isProcessing) return;
    if (overflowIds.size === 0) return;
    if (!ENABLE_LIVE_REFLOW && blockLayerFocused()) return;
    if (autoReflowTimerRef.current) clearTimeout(autoReflowTimerRef.current);
    let retries = 0;
    const arm = (delay: number) => {
      autoReflowTimerRef.current = setTimeout(() => {
        autoReflowTimerRef.current = null;
        if (!autoReflowEnabledRef.current) return;
        if (autoReflowBusyRef.current) return;
        if (overflowIdsRef.current.size === 0) return;
        const focused = blockLayerFocused();
        if (focused && !ENABLE_LIVE_REFLOW) return;
        if (focused) {
          // LIVE split safeguards (audit FIX 4):
          // (a) pause — no keystroke for the arm window; while the user
          //     keeps typing, re-arm instead of dropping the trigger.
          if (Date.now() - lastUserInputAtRef.current < LIVE_REFLOW_ARM_MS - 50 && retries < 24) {
            retries += 1;
            arm(LIVE_REFLOW_RETRY_MS);
            return;
          }
          // (b) caret at the very end of the focused block — never split
          //     under a mid-edit caret.
          if (!caretAtFocusedBlockEnd()) return;
          autoReflowBusyRef.current = true;
          void reflowOverflowNow({ liveCaretBlockId: focusedBlockRef.current }).finally(() => { autoReflowBusyRef.current = false; });
          return;
        }
        autoReflowBusyRef.current = true;
        void reflowOverflowNow().finally(() => { autoReflowBusyRef.current = false; });
      }, delay);
    };
    arm(LIVE_REFLOW_ARM_MS);
    return () => {
      if (autoReflowTimerRef.current) {
        clearTimeout(autoReflowTimerRef.current);
        autoReflowTimerRef.current = null;
      }
    };
  }, [pdfFile, autoReflowEnabled, isProcessing, overflowIds, focusedBlockId, autoReflowArmTick, reflowOverflowNow]);

  // FINAL PHASE 9 — two-way pull-up (Word-style reverse flow). When a story
  // head SHRINKS (text deleted on the head's page), the continuation on the
  // next page pulls its top lines back up into the head while space allows;
  // a fully absorbed continuation is removed, and an emptied AUTO-CREATED
  // page goes with it (user-inserted blank pages / page breaks / duplicates
  // are never touched — spec Test 17). Runs only while no block holds a live
  // caret, folds the whole operation into ONE history entry, and measures
  // with the SAME splitter the forward reflow uses (no-silent-loss invariant).
  const pullUpStory = useCallback((changedBlockId: string) => {
    if (blockLayerFocused()) return; // never restructure under a live caret
    // AUDIT FIX 2 — pull-up is SYNCHRONOUS, so it cannot import an unbuilt
    // tail page (that needs an async pdf.js render/extract). An unbuilt next
    // page simply has no tail records yet → the loop below no-ops harmlessly
    // (nothing to pull, nothing written), and the pull opportunity returns
    // on the next flush after the user visits that page. The dangerous
    // direction — WRITING to an unbuilt page — is guarded at every write
    // site in the reflow cascade (ensurePageBuilt before split / relocate).
    const head0 = findBlockById(changedBlockId);
    const storyId0 = head0?.storyId;
    if (!head0 || !storyId0 || head0.coverHolder) return;
    let changedAny = false;
    let pageRemoved = false;
    // FIX 3 — the pull-up CASCADE walks the whole story chain: when the
    // active block on page P pulls lines from the tail on P + 1, the tail
    // (still holding remaining lines after a partial pull) becomes the next
    // active block, so the next iteration immediately pulls from P + 2 up
    // into P + 1 — Word-style Page 2 ← Page 3 ← Page 4 ← Page 5 — instead of
    // stopping after a single page.
    let activeId = changedBlockId;
    let guard = 0;
    while (guard++ < 40) {
      const head = findBlockById(activeId);
      if (!head || head.coverHolder || !head.storyId) break;
      const story: Array<{ page: number; block: NotepadBlock }> = [];
      for (const [pageStr, arr] of Object.entries(blocksRef.current)) {
        const p = Number(pageStr);
        for (const b of arr) {
          if (b.storyId === head.storyId && !b.coverHolder) story.push({ page: p, block: b });
        }
      }
      if (story.length < 2) break;
      story.sort((a, b) => (a.block.storyOrder ?? 0) - (b.block.storyOrder ?? 0) || a.page - b.page);
      const idx = story.findIndex((s) => s.block.id === activeId);
      if (idx < 0 || idx >= story.length - 1) break;
      const tailEntry = story[idx + 1];
      const nextPageNo = tailEntry.page;
      if (nextPageNo !== head.page + 1) break; // chains are page+1 by construction
      const tail = tailEntry.block;
      const tailHtml = liveHtmlRef.current.get(tail.id) ?? tail.html;
      const root = document.createElement('div');
      root.innerHTML = tailHtml;
      const segs = collectBlockSegments(root);
      if (!segs.some((s) => s.text.trim())) {
        // Degenerate: an empty continuation lingers → drop it outright.
        const arr = blocksRef.current[nextPageNo] ?? [];
        blocksRef.current = { ...blocksRef.current, [nextPageNo]: arr.filter((x) => x.id !== tail.id) };
        blockElsRef.current.get(tail.id)?.remove();
        blockElsRef.current.delete(tail.id);
        liveHtmlRef.current.delete(tail.id);
        pageHeightCacheRef.current.delete(tail.id);
        changedAny = true;
      } else {
        const { h: Hpt } = getPageDimsSync(head.page);
        const headOff = reflowOffsetsRef.current.get(head.id);
        const headTop = head.y + (headOff?.dy ?? 0);
        const available = Hpt - 4 - (headTop + measuredBlockHpt(head));
        if (!(available > 0)) break; // head page has no room
        // Measure at the HEAD's wrap width — the text is moving INTO the head.
        const headWidth = Math.max(24, head.width - (head.indentPt ?? 0));
        const measureForPull = measureTextWidthPtFor(head.fontId, tail.fontSize, tail.bold, tail.italic);
        // AUDIT FIX (pull-up parity) — capacity is verified with the SAME dual
        // measure as the forward split: pdf-metrics plans the lines, then the
        // merged head must ALSO fit by the preview DOM measure (measuredBlockHpt).
        // Without this, an absorption that fit pdf-metrics but overflowed the
        // DOM re-overflowed the solve and the auto-reflow pushed the SAME text
        // back down — the pull-up/split oscillation that duplicated fragments.
        const domFits = (mergedHtml: string): boolean => {
          const probe = { ...head, html: mergedHtml };
          return headTop + measureBlockHeightPt(probe, Math.max(24, probe.width - (probe.indentPt ?? 0)), mergedHtml) <= Hpt - 4;
        };
        const lineH = tail.fontSize * Math.max(1, tail.lineFactor);
        const headArr = blocksRef.current[head.page] ?? [];
        const curHtml = liveHtmlRef.current.get(head.id) ?? head.html;
        // FIX 4.3 — probes measure the EXACT html that will be committed
        // (space-restoring join), so capacity math and the commit agree 1:1.
        const wholeFits = domFits(joinBlockHtml(curHtml, tailHtml));
        // Largest pdf-metrics cap whose pulled lines keep the merged head
        // within the page under the DOM measure. null = nothing fits.
        let pullSplit: SplitBlockResult | null = null;
        let cap = available;
        for (let g = 0; g < 80 && cap > 0; g++) {
          const attempt = splitBlockSegmentsAtLines(segs, tail.fontSize, tail.lineFactor, cap, measureForPull, headWidth);
          if (!attempt) break; // whole tail already fits this cap
          if (domFits(joinBlockHtml(curHtml, attempt.headHtml))) { pullSplit = attempt; break; }
          cap -= lineH;
        }
        if (!wholeFits && !pullSplit) break; // head page cannot take even one line
        if (wholeFits) {
          // The whole tail fits into the head's remaining space → absorb it.
          // FIX 4.3 — restore the inter-word space the wrap boundary ate.
          const merged = joinBlockHtml(curHtml, tailHtml);
          blocksRef.current = { ...blocksRef.current, [head.page]: headArr.map((x) => (x.id === head.id ? { ...x, html: merged } : x)) };
          liveHtmlRef.current.set(head.id, merged);
          const nextArr = blocksRef.current[nextPageNo] ?? [];
          blocksRef.current = { ...blocksRef.current, [nextPageNo]: nextArr.filter((x) => x.id !== tail.id) };
          blockElsRef.current.get(tail.id)?.remove();
          blockElsRef.current.delete(tail.id);
          liveHtmlRef.current.delete(tail.id);
          pageHeightCacheRef.current.delete(tail.id);
          changedAny = true;
        } else if (pullSplit) {
          // Partial pull: the head absorbs the fitted lines; the tail keeps
          // the rest. FIX 3 — the ACTIVE block advances to the tail so the
          // next iteration pulls lines from page P + 2 up into P + 1 (the
          // multi-page backward cascade). FIX 4.3 — the join restores the
          // inter-word space at the wrap boundary.
          const merged = joinBlockHtml(curHtml, pullSplit.headHtml);
          blocksRef.current = { ...blocksRef.current, [head.page]: headArr.map((x) => (x.id === head.id ? { ...x, html: merged } : x)) };
          liveHtmlRef.current.set(head.id, merged);
          const nextArr = blocksRef.current[nextPageNo] ?? [];
          blocksRef.current = { ...blocksRef.current, [nextPageNo]: nextArr.map((x) => (x.id === tail.id ? { ...x, html: pullSplit.tailHtml } : x)) };
          liveHtmlRef.current.set(tail.id, pullSplit.tailHtml);
          changedAny = true;
          activeId = tail.id; // cascade continues: P + 1 ← P + 2
        }
      }
      // Tail absorbed → an emptied AUTO-CREATED page goes with it.
      const stillBlocks = (blocksRef.current[nextPageNo] ?? []).length > 0;
      const stillObjects = (objectsRef.current[nextPageNo] ?? []).length > 0;
      if (!stillBlocks && !stillObjects && autoCreatedPagesRef.current.has(nextPageNo) && nextPageNo > 1) {
        removePageAt(nextPageNo);
        pageRemoved = true;
      }
    }
    if (changedAny) {
      setBlocksByPage({ ...blocksRef.current });
      setObjectsByPage({ ...objectsRef.current });
      bumpReflow();
      scheduleResolve();
      // FIX 3 — the cascade may empty ANY trailing auto-created page (its
      // own loop removes the tail's page; this sweep catches the rest).
      // The page-op folds into the SAME history entry.
      const pagesBefore = totalDisplayPages();
      cleanupEmptyAutoPagesRef.current?.();
      const pageOpHappened = pageRemoved || totalDisplayPages() !== pagesBefore;
      if (pageOpHappened) {
        setInsertedPageCount(insertedPagesRef.current.size);
        bumpPageOps();
        setCurrentPage(Math.max(1, Math.min(currentPageRef.current, totalDisplayPages())));
        pushHistoryAfterPageOp();
      } else {
        pushHistory();
      }
    }
  }, [findBlockById, measuredBlockHpt, measureBlockHeightPt, measureTextWidthPtFor, getPageDimsSync, scheduleResolve, pushHistory, pushHistoryAfterPageOp, bumpReflow, bumpPageOps, removePageAt, totalDisplayPages]);
  useEffect(() => { pullUpStoryRef.current = pullUpStory; }, [pullUpStory]);

  // FINAL PHASE 10 — empty auto-page cleanup. A display page the REFLOW
  // created that now holds neither blocks nor objects is removed (Word
  // deletes the trailing empty page when content shrinks). User-created
  // pages and page 1 are never touched. Walks from the LAST page down so
  // the record shifts never invalidate not-yet-checked indices.
  const cleanupEmptyAutoPages = useCallback(() => {
    const total = totalDisplayPages();
    let removedAny = false;
    for (let pageNo = total; pageNo >= 2; pageNo--) {
      if (!autoCreatedPagesRef.current.has(pageNo)) continue;
      const hasBlocks = (blocksRef.current[pageNo] ?? []).length > 0;
      const hasObjects = (objectsRef.current[pageNo] ?? []).length > 0;
      if (hasBlocks || hasObjects) continue;
      removePageAt(pageNo);
      removedAny = true;
    }
    if (removedAny) {
      setInsertedPageCount(insertedPagesRef.current.size);
      bumpPageOps();
      setObjectsByPage({ ...objectsRef.current });
      setBlocksByPage({ ...blocksRef.current });
      setPageBgByPage({ ...pageBgRef.current });
      setCurrentPage(Math.max(1, Math.min(currentPageRef.current, totalDisplayPages())));
      scheduleResolve();
    }
  }, [totalDisplayPages, removePageAt, bumpPageOps, scheduleResolve]);
  useEffect(() => { cleanupEmptyAutoPagesRef.current = cleanupEmptyAutoPages; }, [cleanupEmptyAutoPages]);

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
      // AUDIT FIX 4 — typing timestamp for the live-reflow pause guard.
      lastUserInputAtRef.current = Date.now();
      // One frame-throttled re-solve restyles positions; it never touches
      // content, caret or selection.
      scheduleResolve();
      // FIX 4 — arm the ZERO-LAG kick: the frame-throttled resolve above runs
      // in THIS frame; if it reports overflow (and auto-reflow is on, no
      // cascade busy, caret at the block end) the cascade fires inside the
      // same requestAnimationFrame tick — overflowing text never becomes
      // visible while typing or pasting.
      pendingLiveReflowRef.current = true;
      // FIX 2 — Word-speed flush: 120 ms quiet-period (was 700 ms) so the
      // instant reflow pipeline arms within a frame burst of typing.
      scheduleFlush(120);
    };
    const onPaste = (ev: ClipboardEvent) => {
      // Word-like: paste is always plain text — foreign markup can never
      // poison the blocks or the saved PDF.
      ev.preventDefault();
      // AUDIT E7.1 (P2) — a multi-megabyte paste froze the tab twice: the
      // synchronous execCommand insert, then 50 history snapshots each
      // carrying the full html. Cap at 1,000,000 characters (~ a 700-page
      // book); the user gets visible feedback instead of a dead tab.
      let text = ev.clipboardData?.getData('text/plain') ?? '';
      if (text.length > MAX_PASTE_CHARS) {
        text = text.slice(0, MAX_PASTE_CHARS);
        setError(`Pasted text was truncated to ${Math.round(MAX_PASTE_CHARS / 1000)}k characters — very large pastes can freeze the editor. Split very long documents into parts.`);
      }
      if (text) document.execCommand('insertText', false, text);
      onInput();
    };
    const onKeydown = (ev: KeyboardEvent) => {
      // FIX 2 — cancel any pending auto-reflow split on EVERY keydown inside
      // the notepad layer BEFORE re-arming: fast continuous typing must never
      // split mid-word. The next flush re-arms the cascade via its arm tick.
      if (autoReflowTimerRef.current != null) {
        clearTimeout(autoReflowTimerRef.current);
        autoReflowTimerRef.current = null;
      }
      const kev = ev as KeyboardEvent;
      const hit = blockOfSelection();
      if (!hit) return;
      const { el, id } = hit;
      // F2 — Ctrl/Cmd+A inside the text layer selects only the CURRENT block,
      // not the entire editing host. Prevents the audit's "select all → type
      // wipes the whole document" trap. (Outside the layer the window handler
      // keeps its object select-all — untouched here.)
      if ((kev.ctrlKey || kev.metaKey) && !kev.altKey && (kev.key === 'a' || kev.key === 'A')) {
        kev.preventDefault();
        kev.stopPropagation();
        try {
          const sel = window.getSelection();
          const r = document.createRange();
          r.selectNodeContents(el);
          sel?.removeAllRanges();
          sel?.addRange(r);
        } catch { /* ignore */ }
        return;
      }
      // F1 — Ctrl/Cmd+B/I/U apply bold/italic/underline to the CURRENT block,
      // matching the ribbon buttons (previous audit: toolbar-only). Fires only
      // when the caret lives inside the notepad layer (hit above guarantees it)
      // and falls through to the browser default otherwise.
      if ((kev.ctrlKey || kev.metaKey) && !kev.altKey && !kev.shiftKey) {
        const f1k = kev.key.toLowerCase();
        if (f1k === 'b' || f1k === 'i' || f1k === 'u') {
          kev.preventDefault();
          kev.stopPropagation();
          const b = findBlockById(id);
          if (b) {
            if (f1k === 'b') setBlockProps(id, { bold: !b.bold });
            else if (f1k === 'i') setBlockProps(id, { italic: !b.italic });
            else setBlockProps(id, { underline: !b.underline });
          }
          return;
        }
      }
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
  }, [pdfFile, scheduleFlush, scheduleResolve, mergeBlockBackspace, mergeNextIntoBlock, deleteCrossBlockSelection, reconcileMergedBlocks, resultBlobUrl, setBlockProps, findBlockById]);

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
        // FIX 2 — a font-size / font mutation across multiple blocks re-solves
        // immediately (the rebuild effect also resolves; this makes it instant).
        if (size != null || fontId != null) resolveNow();
      }
      return;
    }
    if (bid) {
      const b = findBlockById(bid);
      if (b) {
        // FIX 2 — a font-size / font mutation re-solves the page IMMEDIATELY
        // and moves the story in the direction of the height change: SHRANK
        // → Page 2+ continuation lines pull back onto this page (pull-up);
        // GREW → the overflow cascade pushes the surplus forward.
        const sizeOrFontMutated = size != null || fontId != null;
        const hBefore = sizeOrFontMutated ? measuredBlockHpt(b) : 0;
        const bp: Partial<NotepadBlock> = {};
        if (color != null) bp.color = color;
        if (fontId != null) bp.fontId = fontId;
        if (size != null) bp.fontSize = size;
        if (bold != null) bp.bold = bold;
        if (italic != null) bp.italic = italic;
        if (underline != null) bp.underline = underline;
        if (align != null) bp.align = align;
        setBlockProps(bid, bp);
        if (sizeOrFontMutated) {
          resolveNow();
          const bAfter = findBlockById(bid);
          const hAfter = bAfter ? measuredBlockHpt(bAfter) : hBefore;
          if (hAfter < hBefore - 0.5) {
            // pull-up never restructures under a live caret — release it
            // (the blur's own flush keeps the DOM the source of truth).
            blocksLayerRef.current?.blur();
            pullUpStoryRef.current?.(bid);
          } else if (hAfter > hBefore + 0.5) {
            void reflowOverflowNow();
          }
        }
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
  }, [selectedIds, currentPage, updateObjects, pushHistory, findBlockById, setBlockProps, measuredBlockHpt, resolveNow, reflowOverflowNow]);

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
    const locked = new Set(
      (objectsByPage[currentPage] ?? []).filter((o) => o.locked).map((o) => o.id),
    );
    const doomed = new Set(selectedIds.filter((id) => !locked.has(id)));
    if (doomed.size === 0) return;
    updateObjects((prev) => {
      const next: Record<number, EditObj[]> = {};
      for (const [k, arr] of Object.entries(prev)) {
        next[Number(k)] = arr.filter((o) => !doomed.has(o.id));
      }
      return next;
    });
    setSelectedIds((cur) => cur.filter((id) => !doomed.has(id)));
  }, [selectedIds, updateObjects, objectsByPage, currentPage]);

  // Derived selection state — hoisted above the Phase 10 callbacks that read it.
  const selected = selectedIds.length
    ? (objectsByPage[currentPage] ?? []).find((o) => o.id === selectedIds[selectedIds.length - 1]) ?? null
    : null;
  const pageObjs = useMemo<EditObj[]>(() => objectsByPage[currentPage] ?? [], [objectsByPage, currentPage]);
  const selectedObjs = useMemo<EditObj[]>(
    () => (selectedIds.length ? pageObjs.filter((o) => selectedIds.includes(o.id)) : []),
    [pageObjs, selectedIds],
  );
  const pageBlocks = useMemo<NotepadBlock[]>(() => blocksByPage[currentPage] ?? [], [blocksByPage, currentPage]);

  // ─── FINAL PHASE 9 — copy / paste / select-all / find ────────────────────
  const copySelection = useCallback(() => {
    const cur = currentPageRef.current;
    const objs = (objectsRef.current[cur] ?? []).filter((o) => selectedIds.includes(o.id));
    const bid = focusedBlockRef.current;
    const block = bid ? findBlockById(bid) : null;
    clipboardRef.current = {
      objects: objs.map((o) => ({ ...o })),
      blocks: block ? [{ ...block }] : [],
      page: cur,
    };
  }, [selectedIds, findBlockById]);

  const pasteClipboard = useCallback(() => {
    const clip = clipboardRef.current;
    if (clip.objects.length === 0 && clip.blocks.length === 0) return;
    flushBlocks();
    const cur = currentPageRef.current;
    const samePage = clip.page === cur;
    // Clones with fresh ids, offset by ~20 pt (0.02 of the page), detached
    // from any group — PowerPoint paste semantics.
    const newObjs = clip.objects.map((o) => ({
      ...o,
      id: makeObjId(),
      page: cur,
      groupId: undefined,
      x: o.x + 0.02,
      y: o.y + 0.02,
      x2: o.x2 != null ? o.x2 + 0.02 : undefined,
      y2: o.y2 != null ? o.y2 + 0.02 : undefined,
      points: o.points?.map((pt) => ({ x: pt.x + 0.02, y: pt.y + 0.02 })),
    }));
    // Blocks: covers only travel within the SAME page (they mask THAT page's
    // original glyphs); on another page the pasted text starts clean.
    const newBlocks = clip.blocks.map((b) => ({
      ...b,
      id: makeObjId(),
      page: cur,
      covers: samePage ? b.covers.map((c) => ({ ...c })) : [],
      origin: 'new' as const,
      baselineHpt: Math.max(1, b.baselineHpt ?? 1),
    }));
    if (newObjs.length > 0) {
      objectsRef.current = { ...objectsRef.current, [cur]: [...(objectsRef.current[cur] ?? []), ...newObjs] };
    }
    if (newBlocks.length > 0) {
      blocksRef.current = { ...blocksRef.current, [cur]: [...(blocksRef.current[cur] ?? []), ...newBlocks] };
      for (const b of newBlocks) {
        liveHtmlRef.current.set(b.id, b.html);
        if ((segmentsToPlainText(collectBlockSegmentsFromHtml(b.html)) ?? '').trim()) everTextRef.current.add(b.id);
      }
      pendingFocusRef.current = newBlocks[0].id;
      focusedBlockRef.current = newBlocks[0].id;
      setFocusedBlockId(newBlocks[0].id);
    }
    setObjectsByPage({ ...objectsRef.current });
    setBlocksByPage({ ...blocksRef.current });
    setSelectedIds(newObjs.map((o) => o.id));
    pushHistory();
    scheduleResolve();
    scheduleFlush(60);
  }, [flushBlocks, pushHistory, scheduleResolve, scheduleFlush]);

  // Jump to a result: switch page, focus the block and select the match.
  const focusFindResult = useCallback((res: { page: number; blockId: string; index: number; length: number }) => {
    flushBlocks();
    setCurrentPage(res.page);
    setSelectedIds([]);
    focusedBlockRef.current = res.blockId;
    setFocusedBlockId(res.blockId);
    // The block element rebuilds after the page switch — retry briefly.
    // AUDIT A6.1 — the retry chain is cancellable: the timer lives in a ref
    // cleared on unmount, so a closed editor never fires stale retries.
    if (findRetryTimerRef.current != null) { clearTimeout(findRetryTimerRef.current); findRetryTimerRef.current = null; }
    let tries = 0;
    const trySelect = () => {
      findRetryTimerRef.current = null;
      tries += 1;
      const el = blockElsRef.current.get(res.blockId);
      if (el) {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        if (!selectTextMatch(el, res.index, res.length)) {
          const layer = blocksLayerRef.current;
          if (layer) layer.focus({ preventScroll: true });
        } else {
          const layer = blocksLayerRef.current;
          if (layer) layer.focus({ preventScroll: true });
        }
        return;
      }
      if (tries < 20) findRetryTimerRef.current = window.setTimeout(trySelect, 60);
    };
    findRetryTimerRef.current = window.setTimeout(trySelect, 60);
  }, [flushBlocks]);

  const runFind = useCallback((q: string) => {
    setFindQuery(q);
    const query = q.trim().toLowerCase();
    if (!query) { setFindResults([]); setFindIndex(0); return; }
    const results: Array<{ page: number; blockId: string; index: number; length: number; snippet: string }> = [];
    const pageKeys = Object.keys(blocksRef.current).map(Number).sort((a, b) => a - b);
    for (const p of pageKeys) {
      const arr = [...(blocksRef.current[p] ?? [])].sort((x, y) => (x.y - y.y) || (x.x - y.x));
      for (const b of arr) {
        if (b.coverHolder) continue;
        const text = segmentsToPlainText(collectBlockSegmentsFromHtml(liveHtmlRef.current.get(b.id) ?? b.html));
        const lower = text.toLowerCase();
        let idx = lower.indexOf(query);
        while (idx >= 0 && results.length < 500) {
          results.push({
            page: p,
            blockId: b.id,
            index: idx,
            length: query.length,
            snippet: text.slice(Math.max(0, idx - 24), Math.min(text.length, idx + query.length + 24)),
          });
          idx = lower.indexOf(query, idx + Math.max(1, query.length));
        }
        if (results.length >= 500) break;
      }
      if (results.length >= 500) break;
    }
    setFindResults(results);
    setFindIndex(0);
    if (results.length > 0) focusFindResult(results[0]);
  }, [focusFindResult]);

  const findNext = useCallback((dir: 1 | -1) => {
    if (findResults.length === 0) return;
    const next = (findIndex + dir + findResults.length) % findResults.length;
    setFindIndex(next);
    focusFindResult(findResults[next]);
  }, [findResults, findIndex, focusFindResult]);

  // TEST_38 — Replace All: one operation replaces EVERY case-insensitive
  // match of the find query across EVERY block on EVERY page. Text-node
  // replacement inside a detached parse preserves the block's inline markup
  // (bold/italic/highlight runs survive); records, live html, history and
  // the derived-layout solve all update in the same flush so the cascade
  // fires exactly once. Returns the number of replacements made.
  const replaceAllInDoc = useCallback((): number => {
    const find = findQuery.trim();
    if (!find) return 0;
    flushBlocks();
    const findLower = find.toLowerCase();
    const esc = find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(esc, 'gi');
    let replaced = 0;
    const pageKeys = Object.keys(blocksRef.current).map(Number).sort((a, b) => a - b);
    for (const p of pageKeys) {
      const arr = blocksRef.current[p] ?? [];
      let pageChanged = false;
      const nextArr = arr.map((b) => {
        if (b.coverHolder) return b;
        const html = liveHtmlRef.current.get(b.id) ?? b.html;
        if (!html.toLowerCase().includes(findLower)) return b;
        const temp = document.createElement('div');
        temp.innerHTML = html;
        const walker = document.createTreeWalker(temp, NodeFilter.SHOW_TEXT);
        let node: Node | null;
        let hits = 0;
        while ((node = walker.nextNode())) {
          const tn = node as Text;
          if (!tn.data.toLowerCase().includes(findLower)) continue;
          const before = tn.data;
          tn.data = tn.data.replace(re, replaceQuery);
          if (tn.data !== before) hits += 1;
        }
        if (hits === 0) return b;
        replaced += hits;
        pageChanged = true;
        const newHtml = temp.innerHTML;
        liveHtmlRef.current.set(b.id, newHtml);
        return { ...b, html: newHtml };
      });
      if (pageChanged) blocksRef.current = { ...blocksRef.current, [p]: nextArr };
    }
    if (replaced > 0) {
      setBlocksByPage({ ...blocksRef.current });
      pushHistory();
      scheduleResolve();
      scheduleFlush(60);
      setReplaceMsg(`Replaced ${replaced} match${replaced === 1 ? '' : 'es'}`);
      runFind(findQuery); // refresh the match list against the new text
    } else {
      setReplaceMsg('No matches');
    }
    return replaced;
  }, [findQuery, replaceQuery, flushBlocks, pushHistory, scheduleResolve, scheduleFlush, runFind]);

  // ─── FINAL PHASE 11 — image crop ─────────────────────────────────────────────
  const [cropState, setCropState] = useState<null | { objId: string; rect: { x1: number; y1: number; x2: number; y2: number } }>(null);
  const cropDragRef = useRef<null | { mode: 'move' | 'nw' | 'ne' | 'sw' | 'se'; startX: number; startY: number; orig: { x1: number; y1: number; x2: number; y2: number } }>(null);
  // FIX 5 — the scroll position captured when the crop session opened; the
  // lock effect below pins the viewport so it never jumps away from the image.
  const cropScrollLockRef = useRef<null | { left: number; top: number }>(null);

  // FIX 3 — the crop target derives from cropState ALONE (never from the
  // selectedIds): the mask, the frame and the visible-image state stay
  // anchored to the object actually being cropped, even if the selection
  // shifts mid-session.
  const cropTarget = cropState ? pageObjs.find((o) => o.id === cropState.objId) ?? null : null;

  const startCrop = useCallback((objIdArg?: string) => {
    const oid = objIdArg ?? selectedObjs[0]?.id;
    if (!oid || selectedObjs.length > 1) return;
    const o = (objectsRef.current[currentPage] ?? []).find((q) => q.id === oid);
    if (!o || o.type !== 'image') return;
    // FIX 5 — freeze the viewport exactly where the user can see the image.
    const wrap = canvasWrapRef.current;
    if (wrap) cropScrollLockRef.current = { left: wrap.scrollLeft, top: wrap.scrollTop };
    setCropState({ objId: oid, rect: { x1: 0, y1: 0, x2: 1, y2: 1 } });
  }, [selectedObjs, currentPage]);

  // FIX 5 — while a crop session is open, pin the canvas wrap's scroll
  // position to where it was when the session started.
  useEffect(() => {
    if (!cropState) { cropScrollLockRef.current = null; return; }
    const wrap = canvasWrapRef.current;
    if (!wrap) return;
    const lock = () => {
      const l = cropScrollLockRef.current;
      if (l && (wrap.scrollLeft !== l.left || wrap.scrollTop !== l.top)) {
        wrap.scrollLeft = l.left;
        wrap.scrollTop = l.top;
      }
    };
    wrap.addEventListener('scroll', lock, { passive: true });
    lock();
    return () => wrap.removeEventListener('scroll', lock);
  }, [cropState]);

  const cropPointerDown = useCallback((ev: React.PointerEvent, mode: 'move' | 'nw' | 'ne' | 'sw' | 'se') => {
    if (!cropState) return;
    ev.stopPropagation();
    const pt = clientToPt(ev.clientX, ev.clientY);
    cropDragRef.current = { mode, startX: pt.x, startY: pt.y, orig: { ...cropState.rect } };
    try { (overlayRef.current as HTMLDivElement)?.setPointerCapture?.(ev.pointerId); } catch { /* ignore */ }
  }, [cropState, clientToPt]);

  // FIX 3 — the overlay captures the pointer when a crop drag starts, so
  // every following pointermove/pointerup is RETARGETED to the overlay div
  // and the SVG handle's own React handlers never fire. The overlay's
  // pointer pipeline therefore forwards the live crop drag: move updates the
  // rect, up ends it. Late-bound refs (the crop callbacks are declared
  // further down the component body — direct references would TDZ-crash).
  const cropPointerMoveRef = useRef<((ev: React.PointerEvent) => void) | null>(null);
  const cropPointerUpRef = useRef<(() => void) | null>(null);

  const cropPointerMove = useCallback((ev: React.PointerEvent) => {
    const st = cropDragRef.current;
    if (!st || !cropState) return;
    const o = (objectsRef.current[currentPage] ?? []).find((q) => q.id === cropState.objId);
    if (!o) return;
    const pt = clientToPt(ev.clientX, ev.clientY);
    // Deltas in fractions OF THE IMAGE BOX.
    const bw = Math.max(1, (o.w ?? 0) * baseWHRef.current.w);
    const bh = Math.max(1, (o.h ?? 0) * baseWHRef.current.h);
    const dxF = (pt.x - st.startX) / bw;
    const dyF = (pt.y - st.startY) / bh;
    const r = { ...st.orig };
    const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
    if (st.mode === 'move') {
      const w = Math.abs(r.x2 - r.x1);
      const h = Math.abs(r.y2 - r.y1);
      const left = clamp01(Math.min(r.x1, r.x2) + dxF);
      const top = clamp01(Math.min(r.y1, r.y2) + dyF);
      r.x1 = left; r.y1 = top; r.x2 = Math.min(1, left + w); r.y2 = Math.min(1, top + h);
    } else {
      if (st.mode.includes('w')) r.x1 = clamp01(st.orig.x1 + dxF);
      if (st.mode.includes('e')) r.x2 = clamp01(st.orig.x2 + dxF);
      if (st.mode.includes('n')) r.y1 = clamp01(st.orig.y1 + dyF);
      if (st.mode.includes('s')) r.y2 = clamp01(st.orig.y2 + dyF);
    }
    setCropState({ ...cropState, rect: r });
  }, [cropState, currentPage, clientToPt]);

  const cropPointerUp = useCallback(() => {
    cropDragRef.current = null;
  }, []);
  useEffect(() => { cropPointerMoveRef.current = cropPointerMove; }, [cropPointerMove]);
  useEffect(() => { cropPointerUpRef.current = cropPointerUp; }, [cropPointerUp]);

  const applyImageCrop = useCallback(async () => {
    if (!cropState) return;
    const o = (objectsRef.current[currentPage] ?? []).find((q) => q.id === cropState.objId);
    if (!o?.imageSrc) { setCropState(null); return; }
    const left = Math.min(cropState.rect.x1, cropState.rect.x2);
    const right = Math.max(cropState.rect.x1, cropState.rect.x2);
    const top = Math.min(cropState.rect.y1, cropState.rect.y2);
    const bottom = Math.max(cropState.rect.y1, cropState.rect.y2);
    const wF = Math.max(0.02, right - left);
    const hF = Math.max(0.02, bottom - top);
    setIsProcessing(true);
    setError(null);
    try {
      const img = await new Promise<HTMLImageElement | null>((res) => {
        const el = new window.Image();
        el.onload = () => res(el);
        el.onerror = () => res(null);
        el.src = o.imageSrc as string;
      });
      if (!img) throw new Error('Could not read the image for cropping.');
      const natW = img.naturalWidth;
      const natH = img.naturalHeight;
      const sx = Math.min(natW - 1, Math.max(0, Math.round(left * natW)));
      const sy = Math.min(natH - 1, Math.max(0, Math.round(top * natH)));
      const sw = Math.max(1, Math.min(natW - sx, Math.round(wF * natW)));
      const sh = Math.max(1, Math.min(natH - sy, Math.round(hF * natH)));
      const canvas = document.createElement('canvas');
      const maxEdge = 1600;
      const scale = Math.min(1, maxEdge / Math.max(sw, sh));
      canvas.width = Math.max(1, Math.round(sw * scale));
      canvas.height = Math.max(1, Math.round(sh * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas is unavailable for cropping.');
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL(o.imageSrc.startsWith('data:image/jpeg') ? 'image/jpeg' : 'image/png', 0.92);
      // Re-encode path: the cropped sub-region becomes the image's new src —
      // undo restores the ORIGINAL data URL from the history snapshot.
      // FIX 5 — the object's geometry follows the crop PROPORTIONALLY (the
      // sub-rectangle maps 1:1 onto the box), so preview and pdf-lib export
      // render the cropped pixels at the correct position/size with NO
      // stretched aspect ratio.
      updateObjects((prev) => ({
        ...prev,
        [currentPage]: (prev[currentPage] ?? []).map((q) => (q.id === o.id ? {
          ...q,
          imageSrc: dataUrl,
          x: o.x + left * (o.w ?? 0),
          y: o.y + top * (o.h ?? 0),
          w: wF * (o.w ?? 0),
          h: hF * (o.h ?? 0),
        } : q)),
      }));
      setCropState(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Crop failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [cropState, currentPage, updateObjects]);

/** FINAL PHASE 10 — shift one object by a FRACTION delta (all geometry forms). */
function shiftObjByFraction(o: EditObj, dxF: number, dyF: number): EditObj {
  return {
    ...o,
    x: o.x + dxF,
    y: o.y + dyF,
    x2: o.x2 != null ? o.x2 + dxF : undefined,
    y2: o.y2 != null ? o.y2 + dyF : undefined,
    points: o.points?.map((pt) => ({ x: pt.x + dxF, y: pt.y + dyF })),
  };
}

  // ─── FINAL PHASE 10 — z-order + align/distribute ────────────────────────────
  const bringToFront = useCallback(() => {
    if (selectedIds.length === 0) return;
    updateObjects((prev) => {
      const arr = prev[currentPage] ?? [];
      const sel = new Set(selectedIds);
      return { ...prev, [currentPage]: [...arr.filter((o) => !sel.has(o.id)), ...arr.filter((o) => sel.has(o.id))] };
    });
  }, [selectedIds, currentPage, updateObjects]);

  const sendToBack = useCallback(() => {
    if (selectedIds.length === 0) return;
    updateObjects((prev) => {
      const arr = prev[currentPage] ?? [];
      const sel = new Set(selectedIds);
      return { ...prev, [currentPage]: [...arr.filter((o) => sel.has(o.id)), ...arr.filter((o) => !sel.has(o.id))] };
    });
  }, [selectedIds, currentPage, updateObjects]);

  const alignSelected = useCallback((mode: 'left' | 'right' | 'top' | 'bottom' | 'center-h' | 'center-v') => {
    if (selectedObjs.length < 2) return;
    const { w: W, h: H } = baseWHRef.current;
    const boxes = selectedObjs.map((o) => ({ id: o.id, bb: objBBoxPt(o) }));
    const minX = Math.min(...boxes.map((b) => b.bb.x));
    const maxX = Math.max(...boxes.map((b) => b.bb.x + b.bb.w));
    const minY = Math.min(...boxes.map((b) => b.bb.y));
    const maxY = Math.max(...boxes.map((b) => b.bb.y + b.bb.h));
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => {
        const hit = boxes.find((b) => b.id === o.id);
        if (!hit) return o;
        const bb = hit.bb;
        let dxF = 0;
        let dyF = 0;
        if (mode === 'left') dxF = (minX - bb.x) / W;
        else if (mode === 'right') dxF = (maxX - (bb.x + bb.w)) / W;
        else if (mode === 'top') dyF = (minY - bb.y) / H;
        else if (mode === 'bottom') dyF = (maxY - (bb.y + bb.h)) / H;
        else if (mode === 'center-h') dxF = (centerX - (bb.x + bb.w / 2)) / W;
        else dyF = (centerY - (bb.y + bb.h / 2)) / H;
        if (dxF === 0 && dyF === 0) return o;
        return shiftObjByFraction(o, dxF, dyF);
      }),
    }));
  }, [selectedObjs, currentPage, updateObjects, objBBoxPt]);

  const distributeSelected = useCallback((axis: 'h' | 'v') => {
    if (selectedObjs.length < 3) return;
    const { w: W, h: H } = baseWHRef.current;
    const boxes = selectedObjs
      .map((o) => ({ o, bb: objBBoxPt(o) }))
      .sort((a, b) => (axis === 'h' ? a.bb.x - b.bb.x : a.bb.y - b.bb.y));
    const first = boxes[0];
    const last = boxes[boxes.length - 1];
    const spanStart = axis === 'h' ? first.bb.x : first.bb.y;
    const spanEnd = axis === 'h' ? last.bb.x + last.bb.w : last.bb.y + last.bb.h;
    const midSize = boxes.slice(1, -1).reduce((m, b) => m + (axis === 'h' ? b.bb.w : b.bb.h), 0);
    const gap = (spanEnd - spanStart - midSize) / (boxes.length - 1);
    const deltas = new Map<string, { dxF: number; dyF: number }>();
    let cursor = axis === 'h' ? first.bb.x + first.bb.w : first.bb.y + first.bb.h;
    for (const b of boxes.slice(1, -1)) {
      const size = axis === 'h' ? b.bb.w : b.bb.h;
      const target = cursor + gap;
      if (axis === 'h') deltas.set(b.o.id, { dxF: (target - b.bb.x) / W, dyF: 0 });
      else deltas.set(b.o.id, { dxF: 0, dyF: (target - b.bb.y) / H });
      cursor = target + size;
    }
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => {
        const d = deltas.get(o.id);
        if (!d) return o;
        return shiftObjByFraction(o, d.dxF, d.dyF);
      }),
    }));
  }, [selectedObjs, currentPage, updateObjects, objBBoxPt]);

  // ─── Keyboard: undo/redo/delete/nudge (objects; blocks handle their own keys) ───
  const nudgeSelection = useCallback((dxPt: number, dyPt: number) => {
    if (selectedIds.length === 0) return;
    const { w, h } = baseWHRef.current;
    const locked = new Set(
      (objectsByPage[currentPage] ?? []).filter((o) => o.locked).map((o) => o.id),
    );
    const byId = new Set(selectedIds.filter((id) => !locked.has(id)));
    if (byId.size === 0) return;
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => (byId.has(o.id)
        ? { ...o, x: o.x + dxPt / w, y: o.y + dyPt / h, x2: o.x2 != null ? o.x2 + dxPt / w : undefined, y2: o.y2 != null ? o.y2 + dyPt / h : undefined, points: o.points?.map((p) => ({ x: p.x + dxPt / w, y: p.y + dyPt / h })) }
        : o)),
    }));
  }, [selectedIds, currentPage, updateObjects, objectsByPage]);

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
      // FINAL PHASE 9 fix — Ctrl+F opens the in-app find even while the
      // notepad layer holds focus (the browser's own find is unavailable).
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setFindOpen(true);
        setTimeout(() => findInputRef.current?.focus(), 40);
        return;
      }
      // Copy/paste/select-all on OBJECTS must stay native whenever the user
      // is actually working with TEXT: an input/textarea focus, or a live
      // (non-collapsed) selection inside the notepad layer.
      const textSelectionLive = (() => {
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return false;
        const layer = blocksLayerRef.current;
        return !!(layer && sel.anchorNode && layer.contains(sel.anchorNode));
      })();
      const inPlainText = isTextEntry(t) || isTextEntry(ae);
      const inLayerWithCaret = ae === blocksLayerRef.current;
      if (inPlainText && !textSelectionLive && !inLayerWithCaret) return;
      if (inPlainText && textSelectionLive) return;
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
        e.preventDefault(); nudgeSelection(e.shiftKey ? -10 : -1, 0); // FINAL PHASE 9d — 1 pt, Shift = 10 pt
      } else if (e.key === 'ArrowRight' && selectedIds.length) {
        e.preventDefault(); nudgeSelection(e.shiftKey ? 10 : 1, 0);
      } else if (e.key === 'ArrowUp' && selectedIds.length) {
        e.preventDefault(); nudgeSelection(0, e.shiftKey ? -10 : -1);
      } else if (e.key === 'ArrowDown' && selectedIds.length) {
        e.preventDefault(); nudgeSelection(0, e.shiftKey ? 10 : 1);
      } else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'c' && selectedIds.length > 0 && !textSelectionLive) {
        // FINAL PHASE 9a — copy selected objects (text still copies natively
        // inside the contenteditable layer; the isTextEntry guard above keeps
        // this branch out of the way while typing/selecting text).
        e.preventDefault();
        copySelection();
      } else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'v' && !textSelectionLive && !inLayerWithCaret) {
        e.preventDefault();
        pasteClipboard();
      } else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'a' && !textSelectionLive && !inLayerWithCaret) {
        // FINAL PHASE 9b — select all objects on the current page.
        e.preventDefault();
        setSelectedIds((objectsRef.current[currentPageRef.current] ?? []).map((o) => o.id));
        clearTextFocusForObjects();
      } else if (e.key === 'Escape') {
        setSelectedIds([]);
        setFindOpen(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [pdfFile, undo, redo, selectedIds, deleteSelection, nudgeSelection, copySelection, pasteClipboard, clearTextFocusForObjects]);

  // ─── Save via pdf-lib ───
  const handleSave = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    flushBlocks();
    // Export parity — web fonts finish loading asynchronously; measuring
    // before they land would wrap text differently than the preview.
    try { await document.fonts.ready; } catch { /* ignore */ }
    // FINAL PHASE 12a — export safety net: NEVER silently clip. Any block
    // whose final bottom (y + solver dy + measured height) passes the
    // printable bottom aborts the save with an actionable error — the red
    // banner's "Reflow automatically" is the one-click fix.
    // AUDIT A4.1 — the overflow pre-check runs BEFORE handleSave's main
    // try/catch, so a rejected ensurePageDims here escaped as an unhandled
    // rejection: Save silently did nothing with no message and no spinner.
    try {
      const overflowPageNos: number[] = [];
      const pageKeys = Object.keys(blocksRef.current).map(Number).sort((a, b) => a - b);
      for (const p of pageKeys) {
        const recBlocks = (blocksRef.current[p] ?? []).filter((b) => !b.coverHolder);
        const recObjs = objectsRef.current[p] ?? [];
        if (recBlocks.length === 0) continue;
        const { w: Wpt, h: Hpt } = await ensurePageDims(p);
        const obstacles: SolverObstacle[] = [];
        for (const o of recObjs) {
          if (o.type === 'image' && o.imageSrc) {
            obstacles.push({ x: o.x * Wpt, y: o.y * Hpt, w: (o.w ?? 0) * Wpt, h: (o.h ?? 0) * Hpt, rotation: o.rotation ?? 0, mode: o.layout ?? 'smart' });
          } else if (o.type === 'table' || o.type === 'note') {
            obstacles.push({ x: o.x * Wpt, y: o.y * Hpt, w: (o.w ?? 0) * Wpt, h: (o.h ?? 0) * Hpt, mode: 'push' });
          } else if (o.type === 'line' && o.x2 != null && o.y2 != null) {
            obstacles.push({ x: Math.min(o.x, o.x2) * Wpt, y: Math.min(o.y, o.y2) * Hpt, w: Math.abs(o.x2 - o.x) * Wpt, h: Math.max(1, Math.abs(o.y2 - o.y) * Hpt), mode: 'push' });
          }
        }
        const solverBlocks: SolverBlock[] = recBlocks.map((b) => {
          const h = measuredBlockHpt(b);
          return { id: b.id, x: b.x, y: b.y, w: b.width, h, h0: Math.max(1, b.baselineHpt ?? h), canPush: b.origin === 'original' };
        });
        // FIX 1.2 — the pre-check runs the SAME 3-arg solver rules as the
        // preview and the reflow (identical gap / wrap / margin tuning), so
        // the save gate can never disagree with what the editor shows.
        // FIX 1 — 2-pass wrapped-width solve: smart-wrapped blocks count at
        // their ACTUAL narrowed width, so a save never passes the gate on an
        // under-measured height and then clips on export.
        const result = solveTwoPass(solverBlocks, obstacles, {
          pageHeightPt: Hpt,
          pageWidthPt: Wpt,
          minGapPt: REFLOW_GAP_PT,
          marginBottomPt: 4,
          minWrapWidthPt: SMART_WRAP_MIN_PT,
        }, (id) => recBlocks.find((b) => b.id === id));
        if (computeOverflowingBlocks(solverBlocks, result.offsets, Hpt, 4).size > 0) overflowPageNos.push(p);
      }
      if (overflowPageNos.length > 0) {
        setError(`Page ${overflowPageNos.join(', ')}: some text no longer fits and would be clipped — use the red banner's "Reflow automatically" (or move/shrink the text), then save again.`);
        return;
      }
    } catch {
      setError('Could not check the pages before saving — the PDF may have become unreadable. Try reloading the file, then save again.');
      return;
    }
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
      const { PDFDocument, StandardFonts, rgb, PDFName, PDFArray, PDFString, degrees } = await import('pdf-lib');
      const fontkit = (await import('@pdf-lib/fontkit')).default;
      setProgressLabel('Reading file...');
      setProgress(15);
      const bytes = await pdfFile.arrayBuffer();
      const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (srcDoc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      srcDoc.registerFontkit(fontkit);
      // FINAL PHASE 5/6 — assemble the OUTPUT document in DISPLAY order from
      // the display→pdf map: blank pages (0) are created with their chosen
      // size, every real/duplicated page is COPIED from the source, deleted
      // pages are simply absent, and reorders are encoded by the map order.
      // This one loop replaces the old insertPage/blank-mark gymnastics.
      const N = Math.max(1, Object.keys(pagePdfMapRef.current).length || ((numPages ?? 0) + insertedPageCount));
      const doc = await PDFDocument.create();
      doc.registerFontkit(fontkit);
      const srcPagesAll = srcDoc.getPages();
      let prevRealSize: { width: number; height: number } | null = null;
      for (let d = 1; d <= N; d++) {
        if (N > 10 && d % 10 === 0) await new Promise<void>((r) => setTimeout(r, 0)); // yield on huge docs
        const src = pagePdfMapRef.current[d];
        if (src != null && src > 0) {
          const idx = Math.min(srcPagesAll.length, Math.max(1, src)) - 1;
          const srcPage = srcPagesAll[idx];
          const s = srcPage.getSize();
          prevRealSize = { width: s.width, height: s.height };
          const [copied] = await doc.copyPages(srcDoc, [idx]);
          doc.addPage(copied);
          // FINAL PHASE 5 — rotate: the user delta on top of the ORIGINAL
          // page rotation (the copy carries the original's /Rotate).
          const userRot = pageRotationRef.current[d] ?? 0;
          if (userRot) copied.setRotation(degrees((copied.getRotation().angle + userRot) % 360));
          // FINAL PHASE 6 — resize modes applied to the ORIGINAL content
          // before the edit layers draw (edits draw in the NEW size space).
          const rsz = pageResizeRef.current[d];
          if (rsz) {
            const curW = s.width;
            const curH = s.height;
            const mode = pageResizeModeRef.current[d] ?? 'stretch';
            if (mode === 'stretch') {
              copied.scaleContent(curW > 0 ? rsz.w / curW : 1, curH > 0 ? rsz.h / curH : 1);
            } else if (mode === 'center') {
              copied.translateContent((rsz.w - curW) / 2, (rsz.h - curH) / 2);
            } else if (mode === 'fit') {
              const fit = Math.min(curW > 0 ? rsz.w / curW : 1, curH > 0 ? rsz.h / curH : 1);
              copied.scaleContent(fit, fit);
              copied.translateContent((rsz.w - curW * fit) / 2, (rsz.h - curH * fit) / 2);
            } // 'preserve' → size only
            copied.setSize(rsz.w, rsz.h);
          }
        } else {
          // blankPageSizeRef stores { w, h } — normalize for addPage([width, height]).
          const bs0 = blankPageSizeRef.current[d];
          const bs = bs0 ? { width: bs0.w, height: bs0.h } : prevRealSize ?? { width: 612, height: 792 };
          const added = doc.addPage([bs.width, bs.height]);
          // Blank pages carry the SAME page-level decorations as real ones —
          // rotation and the resize override — so the preview and the saved
          // PDF stay 1:1.
          const userRot = pageRotationRef.current[d] ?? 0;
          if (userRot) added.setRotation(degrees((added.getRotation().angle + userRot) % 360));
          const rsz = pageResizeRef.current[d];
          if (rsz) {
            const mode = pageResizeModeRef.current[d] ?? 'stretch';
            if (mode === 'center') added.translateContent((rsz.w - bs.width) / 2, (rsz.h - bs.height) / 2);
            else if (mode === 'fit') {
              const fit = Math.min(bs.width > 0 ? rsz.w / bs.width : 1, bs.height > 0 ? rsz.h / bs.height : 1);
              added.scaleContent(fit, fit);
              added.translateContent((rsz.w - bs.width * fit) / 2, (rsz.h - bs.height * fit) / 2);
            } // 'stretch' / 'preserve' on a blank page: size only
            added.setSize(rsz.w, rsz.h);
          }
        }
      }
      const pages = doc.getPages();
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

      // FINAL PHASE 8 — page numbers + header/footer drawn on EVERY page
      // (empty pages included). Positions/geometry shared with the preview
      // overlay via overlayTextPos so what you see is what you save.
      const drawPageOverlayText = async (page: (typeof pages)[number], p: number, width: number, height: number) => {
        const pn = pnSettingsRef.current;
        const hasPn = pn.enabled && !(pn.skipFirst && p === 1);
        if (!hasPn && !pn.headerText.trim() && !pn.footerText.trim()) return;
        let f: Awaited<ReturnType<typeof getFontFor>> | null = null;
        try { f = await getFontFor(pn.fontId || 'helvetica', false, false); } catch { f = null; }
        if (!f) return;
        const colSrc = pn.color || '#111111';
        const cc = hexToRgb(colSrc);
        const col = rgb(cc.r / 255, cc.g / 255, cc.b / 255);
        let metaTitle = '';
        try { metaTitle = (doc.getTitle() ?? '') || (pdfFile?.name.replace(/\.[^.]+$/, '') ?? ''); } catch { metaTitle = ''; }
        const dateStr = new Date().toISOString().slice(0, 10);
        const items: Array<{ text: string; band: 'top' | 'bottom'; pos: 'left' | 'center' | 'right'; marginPt: number; size: number }> = [];
        if (hasPn) {
          const band = pn.position.startsWith('top') ? 'top' as const : 'bottom' as const;
          const pos = pn.position.endsWith('left') ? 'left' as const : pn.position.endsWith('right') ? 'right' as const : 'center' as const;
          items.push({ text: formatPageNumber(pn.format, p - 1 + pn.startNumber, N), band, pos, marginPt: pn.marginPt, size: pn.fontSize });
        }
        if (pn.headerText.trim()) {
          items.push({
            text: expandPlaceholders(pn.headerText, { page: p - 1 + pn.startNumber, pages: N, date: dateStr, title: metaTitle }),
            band: 'top', pos: pn.headerPosition, marginPt: pn.headerMarginPt, size: 10,
          });
        }
        if (pn.footerText.trim()) {
          items.push({
            text: expandPlaceholders(pn.footerText, { page: p - 1 + pn.startNumber, pages: N, date: dateStr, title: metaTitle }),
            band: 'bottom', pos: pn.footerPosition, marginPt: pn.footerMarginPt, size: 10,
          });
        }
        for (const it of items) {
          let w = 0;
          try { w = f.widthOfTextAtSize(it.text, it.size); } catch { w = it.text.length * it.size * 0.5; }
          const { x, yTop } = overlayTextPos(it.band, it.pos, it.marginPt, it.size, w, width, height);
          const baseline = height - yTop - it.size * 0.8;
          try {
            page.drawText(it.text, { x, y: baseline, size: it.size, font: f, color: col });
          } catch { /* never fail the save on one overlay line */ }
        }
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
        const page = pages[p - 1];
        const { width, height } = page.getSize();
        if (blocks.length === 0 && objs.length === 0 && !pageBg) {
          // FINAL PHASE 8 — page numbers / headers / footers appear on EMPTY
          // pages too (a blank page with a number is still "every page").
          await drawPageOverlayText(page, p, width, height);
          continue;
        }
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
        // FIX 1.2 — export runs the IDENTICAL 3-arg solve as the preview
        // (12 pt obstacle clearance, 110 pt wrap floor, 4 pt bottom margin)
        // so preview, reflow and the saved PDF share one solver contract.
        const offs: Map<string, SolverOffset> = solveDerivedLayoutResult(pBlocks, pObs, {
          pageHeightPt: height,
          pageWidthPt: width,
          minGapPt: REFLOW_GAP_PT,
          marginBottomPt: 4,
          minWrapWidthPt: SMART_WRAP_MIN_PT,
        }).offsets;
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
          const yTop = o.y * height;
          const w = (o.w ?? 0) * width;
          const hgt = (o.h ?? 0) * height;
          const c = hexToRgb(o.color);
          const col = rgb(c.r / 255, c.g / 255, c.b / 255);
          switch (o.type) {
            case 'image': {
              await drawStageImageOnPage(
                page,
                { x: o.x, y: o.y, w: o.w ?? 0, h: o.h ?? 0, rotation: o.rotation, opacity: o.opacity, imageSrc: o.imageSrc, flipH: o.flipH, flipV: o.flipV },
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
              // Anchored highlight rides its block's reflow offset — the SAME
              // dy the preview hit-tested. PDF space: y decreases by dy
              // (top-left "down" offset ⇒ subtract at draw time).
              const dyPdf = anchoredObjDy(o, offs);
              page.drawRectangle({ x, y: height - yTop - hgt - dyPdf, width: w, height: hgt, color: col, opacity: o.opacity ?? 0.35 });
              break;
            }
            case 'whiteout': {
              // Whiteout matches the page's custom background when one is
              // set, so a removal box never shows as a white patch on a
              // tinted page (Fix 5) — and rides the anchor block's reflow
              // offset exactly like the preview and the hit-test.
              const wEff = pageBg ?? (o.color ?? '#ffffff');
              const dyPdf = anchoredObjDy(o, offs);
              page.drawRectangle({
                x,
                y: height - yTop - hgt - dyPdf,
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
        // 4) FINAL PHASE 8 — page number + header + footer on top.
        await drawPageOverlayText(page, p, width, height);
      }
      setProgressLabel('Saving PDF...');
      setProgress(85);
      if (overflowPages.size > 0) {
        const list = [...overflowPages].sort((a, b) => a - b).join(', ');
        warnings.push(`Some text no longer fits on page ${list} and would be clipped at the bottom. Make room or move the text up.`);
      }
      const outBytes = await doc.save();
      lastExportBytesRef.current = outBytes; // FINAL PHASE 5 — Extract pages splits THIS bytes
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
  }, [pdfFile, numPages, insertedPageCount, flushBlocks, measureBlockHeightPt, ensurePageDims, measuredBlockHpt, solveTwoPass]);

  // FINAL PHASE 5 — Extract pages: splits the FULLY EDITED document (the
  // last export bytes, rebuilt on demand when edits happened since) into a
  // new PDF holding only the requested display-page range, downloaded
  // directly. Runs the normal save pipeline first when the bytes are stale
  // so the extracted file always carries every user edit.
  const extractPages = useCallback(async (rangeStr: string) => {
    if (!pdfFile || isProcessing) return;
    const N = Math.max(1, Object.keys(pagePdfMapRef.current).length || ((numPages ?? 0) + insertedPageCount));
    const range = parsePageRange(rangeStr, N);
    if (!range || range.length === 0) {
      setError(`Enter a page or range within 1–${N}, like "2-4".`);
      return;
    }
    flushBlocks();
    setIsProcessing(true);
    setError(null);
    try {
      let bytes = lastExportBytesRef.current;
      if (!bytes) {
        await handleSave();
        bytes = lastExportBytesRef.current;
      }
      if (!bytes) throw new Error('Could not build the edited PDF for extraction.');
      const { PDFDocument } = await import('pdf-lib');
      const src = await PDFDocument.load(bytes.slice());
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, range.map((d) => d - 1));
      for (const p of copied) out.addPage(p);
      const outBytes = await out.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const base = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
      a.download = `${base}-pages-${range[0]}-${range[range.length - 1]}.pdf`;
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      // The save above produced a result card — dismiss it so the user
      // lands back in the editor (the download already started).
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
      setResultBlobUrl(null);
      setResultSize(0);
      setSaveWarnings(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not extract those pages. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, isProcessing, numPages, insertedPageCount, flushBlocks, handleSave]);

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
        flipH: o.flipH,
        flipV: o.flipV,
        locked: o.locked,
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
        return <rect key={o.id} x={o.x * BASE_W} y={o.y * BASE_H + anchoredObjDy(o, reflowOffsetsRef.current)} width={Math.max(0.5, (o.w ?? 0) * BASE_W)} height={Math.max(0.5, (o.h ?? 0) * BASE_H)} fill={o.color} fillOpacity={o.opacity ?? 0.35} stroke="none" />;
      case 'whiteout':
        // Screen fill matches the export: whiteout blends into the page's
        // custom background when one is set (Fix 5) and rides the anchor
        // block's reflow offset like the highlight and the export do.
        return <rect key={o.id} x={o.x * BASE_W} y={o.y * BASE_H + anchoredObjDy(o, reflowOffsetsRef.current)} width={Math.max(0.5, (o.w ?? 0) * BASE_W)} height={Math.max(0.5, (o.h ?? 0) * BASE_H)} fill={pageBgByPage[o.page] ?? o.color ?? '#ffffff'} stroke="none" />;
      default:
        return null;
    }
  }, [BASE_W, BASE_H, pageBgByPage]);

  const selectedBox = selected ? (() => { const bb = objBBoxPt(selected); return { x: bb.x, y: bb.y, w: bb.w, h: bb.h }; })() : null;

  // FINAL PHASE 5 — visible page box for the rotated preview: the whole
  // box (canvas + overlay) co-rotates; children keep unrotated coordinates.
  const previewRot = (((pageRotationRef.current[currentPage] ?? 0) % 360) + 360) % 360;
  const previewUnW = Math.round(BASE_W * pxPerPt);
  const previewUnH = Math.round(BASE_H * pxPerPt);
  const previewBoxW = previewRot % 180 === 90 ? previewUnH : previewUnW;
  const previewBoxH = previewRot % 180 === 90 ? previewUnW : previewUnH;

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

  // (SectionLabel / MenuItem / MenuDivider / keepFocus live at module scope —
  // AUDIT A1.1: inner declarations remounted their DOM on every re-render.)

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
  // Display page count — FINAL PHASE 5: the display→pdf map is the source of
  // truth once built (delete/duplicate/reorder keep it contiguous 1..N); the
  // pdf.js + blanks formula remains the fallback. pageOpsVersion triggers the
  // re-render that re-reads the ref after every page operation.
  void pageOpsVersion;
  const displayNumPages = Math.max(
    1,
    Object.keys(pagePdfMapRef.current).length || ((numPages ?? 0) + insertedPageCount),
  );

  // ─── FIX 6 — LIVE thumbnail painting ────────────────────────────────────────
  // Paints the page's LIVE edit state onto a thumbnail canvas with the SAME
  // geometry rules the main preview uses: page background, whiteout covers,
  // reflowed text (the derived-layout solve + wrapSegmentsToVisualLines) and
  // every object (images / highlights / whiteouts / lines / ink / tables /
  // notes). Runs for BOTH real pages (on top of the pdf.js raster — covers
  // hide the original glyphs first) and blank/auto-reflow continuation pages.
  const paintLivePageOverlayToCanvas = useCallback((
    ctx: CanvasRenderingContext2D,
    displayPageNo: number,
    scale: number,
    Wpt: number,
    Hpt: number,
  ) => {
    try {
      // Page background (when the user tinted the page).
      const bg = pageBgRef.current[displayPageNo];
      if (bg) {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, Wpt * scale, Hpt * scale);
      }
      // Whiteout covers FIRST — they mask the page's original glyphs.
      for (const b of blocksRef.current[displayPageNo] ?? []) {
        for (const c of b.covers ?? []) {
          ctx.fillStyle = bg ?? c.color;
          ctx.fillRect(c.x * scale, c.y * scale, c.w * scale, c.h * scale);
        }
      }
      // Reflowed text — the SAME derived-layout solve the preview renders.
      const blocks = (blocksRef.current[displayPageNo] ?? []).filter((b) => !b.coverHolder);
      if (blocks.length > 0) {
        const obstacles = collectObstaclesForPage(displayPageNo);
        const solverBlocks: SolverBlock[] = blocks.map((b) => {
          const h = measuredBlockHpt(b);
          return { id: b.id, x: b.x, y: b.y, w: b.width, h, h0: Math.max(1, b.baselineHpt ?? h), canPush: b.origin === 'original' };
        });
        const result = solveDerivedLayoutResult(solverBlocks, obstacles, {
          pageHeightPt: Hpt,
          pageWidthPt: Wpt,
          minGapPt: REFLOW_GAP_PT,
          marginBottomPt: 4,
          minWrapWidthPt: SMART_WRAP_MIN_PT,
        });
        for (const b of blocks) {
          const off = result.offsets.get(b.id);
          const html = liveHtmlRef.current.get(b.id) ?? b.html;
          if (!html) continue;
          const root = document.createElement('div');
          root.innerHTML = html;
          const segs = collectBlockSegments(root);
          if (!segs.some((s) => s.text.trim())) continue;
          const effW = Math.max(24, b.width + (off?.dw ?? 0) - (b.indentPt ?? 0));
          const fd = getFontById(b.fontId);
          const family = getPreviewFontCss(fd, b.bold, b.italic).fontFamily;
          const boldOf = (st: { bold?: boolean }) => ((st.bold || b.bold) ? '700 ' : '400 ');
          // Measure at SCALE 1 (pt widths) — positions are scaled at draw time.
          const measure = (text: string, st: SegStyleKey): number => {
            ctx.font = `${st.italic ? 'italic ' : ''}${boldOf(st)}${b.fontSize}px ${family}`;
            return ctx.measureText(text).width;
          };
          const lines = wrapSegmentsToVisualLines(segs, effW, measure);
          const lineH = b.fontSize * Math.max(1, b.lineFactor) * scale;
          const leftPx = (b.x + (off?.dx ?? 0) + (b.indentPt ?? 0)) * scale;
          const topPx = (b.y + (off?.dy ?? 0)) * scale;
          const ascentPx = ((Math.max(1, b.lineFactor) - 1) / 2 + 0.8) * b.fontSize * scale;
          let li = 0;
          for (const ln of lines) {
            const lineW = ln.width * scale;
            let x = leftPx;
            if (b.align === 'center') x = leftPx + (effW * scale - lineW) / 2;
            else if (b.align === 'right') x = leftPx + (effW * scale - lineW);
            const baseY = topPx + li * lineH + ascentPx;
            for (const run of ln.runs) {
              const fs = b.fontSize * (run.style.sub || run.style.sup ? 0.75 : 1) * scale;
              ctx.font = `${run.style.italic ? 'italic ' : ''}${boldOf(run.style)}${fs}px ${family}`;
              ctx.fillStyle = run.style.color ?? b.color;
              const dy = run.style.sub
                ? b.fontSize * 0.2 * scale
                : run.style.sup
                  ? -b.fontSize * 0.35 * scale
                  : 0;
              ctx.fillText(run.text, x, baseY + dy);
              if (run.underline) {
                ctx.fillRect(x, baseY + b.fontSize * 0.12 * scale, run.width * scale, Math.max(1, b.fontSize * 0.06 * scale));
              }
              x += run.width * scale;
            }
            li += 1;
          }
        }
      }
      // Objects — images / highlights / whiteouts / lines / ink / tables / notes.
      for (const o of objectsRef.current[displayPageNo] ?? []) {
        const x = o.x * Wpt * scale;
        const y = o.y * Hpt * scale;
        const w = (o.w ?? 0) * Wpt * scale;
        const h = (o.h ?? 0) * Hpt * scale;
        if (o.type === 'image' && o.imageSrc) {
          const src = o.imageSrc;
          const img = thumbImgCacheRef.current.get(src);
          if (img && img.complete && img.naturalWidth > 0) {
            ctx.save();
            ctx.globalAlpha = o.opacity ?? 1;
            ctx.drawImage(img, x, y, Math.max(1, w), Math.max(1, h));
            ctx.restore();
          } else if (!img) {
            // Warm the decode — the NEXT revision repaint draws it.
            const el = new window.Image();
            el.onload = () => { /* cached; next paint draws */ };
            el.src = src;
            thumbImgCacheRef.current.set(src, el);
          }
        } else if (o.type === 'highlight') {
          ctx.save();
          ctx.globalAlpha = o.opacity ?? 0.35;
          ctx.fillStyle = o.color;
          ctx.fillRect(x, y, Math.max(1, w), Math.max(1, h));
          ctx.restore();
        } else if (o.type === 'whiteout') {
          ctx.fillStyle = o.color;
          ctx.fillRect(x, y, Math.max(1, w), Math.max(1, h));
        } else if (o.type === 'line' && o.x2 != null && o.y2 != null) {
          ctx.save();
          ctx.strokeStyle = o.color;
          ctx.lineWidth = Math.max(0.5, (o.strokeW ?? 1) * scale);
          ctx.beginPath();
          ctx.moveTo(o.x * Wpt * scale, o.y * Hpt * scale);
          ctx.lineTo(o.x2 * Wpt * scale, o.y2 * Hpt * scale);
          ctx.stroke();
          ctx.restore();
        } else if (o.type === 'ink') {
          const pts = o.points ?? [];
          if (pts.length >= 2) {
            ctx.save();
            ctx.strokeStyle = o.color;
            ctx.lineWidth = Math.max(0.5, (o.strokeW ?? 1) * scale);
            ctx.beginPath();
            pts.forEach((p, i) => {
              const px = p.x * Wpt * scale;
              const py = p.y * Hpt * scale;
              if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            });
            ctx.stroke();
            ctx.restore();
          }
        } else if (o.type === 'table') {
          ctx.save();
          ctx.strokeStyle = o.color ?? '#475569';
          ctx.lineWidth = Math.max(0.5, 1 * scale);
          const rows = Math.max(1, o.rows ?? 1);
          const cols = Math.max(1, o.cols ?? 1);
          ctx.strokeRect(x, y, Math.max(1, w), Math.max(1, h));
          for (let r = 1; r < rows; r++) {
            const yy = y + (h * r) / rows;
            ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke();
          }
          for (let c = 1; c < cols; c++) {
            const xx = x + (w * c) / cols;
            ctx.beginPath(); ctx.moveTo(xx, y); ctx.lineTo(xx, y + h); ctx.stroke();
          }
          ctx.restore();
        } else if (o.type === 'note') {
          ctx.save();
          ctx.fillStyle = o.color ?? '#fde047';
          ctx.fillRect(x, y, Math.max(4, w), Math.max(4, h));
          ctx.restore();
        }
      }
    } catch { /* a thumbnail must never break the editor */ }
  }, [collectObstaclesForPage, measuredBlockHpt]);

  // Thumbnail rail document: the same display→PDF page mapping the editor
  // uses (Fix 6 + FINAL PHASE 5 map). A blank page paints as a clean white
  // thumbnail; every real/duplicated page reads through the map, so deletes,
  // blanks and reorders all show the RIGHT page in the rail too.
  // FIX 6 — BOTH real and blank pages paint the LIVE edit overlay on top:
  // real pages via a render proxy that paints after the pdf.js raster
  // resolves, blank shims via the painter inside their render.
  const thumbRailDoc = useMemo(() => {
    const pdf = pdfDocRef.current;
    if (!pdf) return null;
    type RailViewport = { width: number; height: number; scale?: number };
    type RailPage = {
      cleanup: () => Promise<void> | void;
      getViewport: (o: { scale: number }) => RailViewport;
      render: (o: { canvasContext: CanvasRenderingContext2D; viewport: RailViewport; canvas?: HTMLCanvasElement }) => { promise: Promise<void>; cancel: () => void };
    };
    const blankShim = (dims: { w: number; h: number }, d: number): RailPage => ({
      cleanup: async () => undefined,
      getViewport: ({ scale }: { scale: number }) => ({ width: dims.w * scale, height: dims.h * scale, scale }),
      render: (opts: { canvasContext: CanvasRenderingContext2D; viewport: RailViewport }) => {
        const cctx = opts.canvasContext;
        cctx.fillStyle = '#ffffff';
        cctx.fillRect(0, 0, opts.viewport.width, opts.viewport.height);
        const sc = dims.w > 0 ? opts.viewport.width / dims.w : 1;
        paintLivePageOverlayToCanvas(cctx, d, sc, dims.w, dims.h);
        return { promise: Promise.resolve(), cancel: () => undefined };
      },
    });
    const realPageProxy = (page: RailPage, d: number): RailPage => ({
      cleanup: () => page.cleanup(),
      getViewport: (o: { scale: number }) => page.getViewport(o),
      render: (opts: { canvasContext: CanvasRenderingContext2D; viewport: RailViewport; canvas?: HTMLCanvasElement }) => {
        const task = page.render(opts);
        return {
          cancel: () => task.cancel(),
          promise: task.promise.then(() => {
            // FIX 6 — the live overlay paints AFTER the raster: covers hide
            // the original glyphs, then the reflowed text + objects draw.
            const dims = getPageDimsSync(d);
            const sc = opts.viewport.scale ?? (dims.w > 0 ? opts.viewport.width / dims.w : 1);
            paintLivePageOverlayToCanvas(opts.canvasContext, d, sc, dims.w, dims.h);
          }),
        };
      },
    });
    const asRailPage = (page: unknown): RailPage => page as RailPage;
    const map = pagePdfMapRef.current;
    if (Object.keys(map).length > 0) {
      return {
        numPages: displayNumPages,
        getPage: async (d: number) => {
          const src = map[d];
          if (src != null && src > 0) {
            const page = await pdf.getPage(Math.min(src, pdf.numPages));
            return realPageProxy(asRailPage(page), d);
          }
          return blankShim(blankPageSizeRef.current[d] ?? baseWHRef.current, d);
        },
      };
    }
    if (insertedPageCount === 0) return pdfDocRef.current;
    const inserted = insertedPagesRef.current;
    const mapPage = (d: number) => {
      let pdfPage = d;
      for (const ins of inserted) if (ins <= d) pdfPage -= 1;
      return Math.max(1, pdfPage);
    };
    return {
      numPages: displayNumPages,
      getPage: async (d: number) => {
        if (!inserted.has(d)) {
          const page = await pdf.getPage(mapPage(d));
          return realPageProxy(asRailPage(page), d);
        }
        const dims = blankPageSizeRef.current[d] ?? baseWHRef.current;
        return blankShim(dims, d);
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refs are read intentionally; identity follows the doc + page count
  }, [pdfReadyTick, numPages, insertedPageCount, displayNumPages, pageOpsVersion, getPageDimsSync, paintLivePageOverlayToCanvas]);

  // FIX 6 — debounced LIVE revision key for the thumbnail rail: derived from
  // every state that changes what a page looks like (block records, objects,
  // page backgrounds, the reflow tick, page operations and the current page's
  // build). 150 ms quiet-period keeps a typing burst from re-rendering the
  // rail on every keystroke while still repainting well under a blink.
  const [thumbRevision, setThumbRevision] = useState(0);
  useEffect(() => {
    const t = window.setTimeout(() => setThumbRevision((v) => v + 1), 150);
    return () => window.clearTimeout(t);
  }, [blocksByPage, objectsByPage, pageBgByPage, reflowTick, pageOpsVersion, currentPage]);

  // FINAL PHASE 6 — current page's effective dims (drives the size label and
  // the orientation toggle's active state). Re-syncs on page ops.
  const [curPageDims, setCurPageDims] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    if (!pdfFile) { setCurPageDims(null); return; }
    let alive = true;
    ensurePageDims(currentPage).then((d) => { if (alive) setCurPageDims({ w: d.w, h: d.h }); }).catch(() => { /* ignore */ });
    return () => { alive = false; };
  }, [pdfFile, currentPage, pageOpsVersion, pdfReadyTick, ensurePageDims, resultBlobUrl]);

  // FINAL PHASE 5/6 — panel helpers (render scope).
  const resolveTargets = (scope: 'current' | 'all' | 'range', rangeStr: string): number[] | null => {
    const count = displayNumPages;
    if (scope === 'current') return [currentPage];
    if (scope === 'all') return Array.from({ length: count }, (_, i) => i + 1);
    const list = parsePageRange(rangeStr, count);
    return list && list.length > 0 ? list : null;
  };
  const sizeFromPicker = (id: string, custom: string): { w: number; h: number } | null => {
    if (id === 'custom') return parseCustomSizeMM(custom);
    const preset = getPageSizePreset(id);
    return preset ? { w: preset.widthPt, h: preset.heightPt } : null;
  };

  // ─── Desktop shortcut engine (opt-in handlers only) ───
  // The engine's own window listener below keeps undo/redo, Delete,
  // arrow-nudge and Escape — this hook registers ONLY what it does not
  // already own: Ctrl+S save · Ctrl+D duplicate · PageUp/Down page turns ·
  // Home/End · Ctrl+=/-/0/1 zoom · Ctrl+Wheel stage zoom · ? shortcuts modal.
  const shortcuts = usePdfDesktopShortcuts({
    toolName: toolTitle,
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
  // (MenuItem / MenuDivider at module scope — AUDIT A1.1.)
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

                        {/* ── CANVAS + THUMB RAIL ── */}
                        <div className="flex-1 min-h-0 flex">
                          <div
                            ref={canvasWrapRef}
                            className={'flex-1 min-w-0 grid h-full w-full min-h-0 place-items-center overflow-auto p-4 transition-shadow ' + (imageDragOver ? 'ring-2 ring-inset ring-primary' : '')}
                            onDragOver={(e) => {
                              const hasFile = Array.from(e.dataTransfer.types).includes('Files');
                              if (hasFile) { e.preventDefault(); setImageDragOver(true); }
                            }}
                            onDragLeave={(e) => { e.preventDefault(); setImageDragOver(false); }}
                            onDrop={handleCanvasFileDrop}
                          >
                            {/* FIX 4 — overflow-hidden: reflowed text can never
                                visually bleed outside the page sheet while the
                                cascade (same-frame kick) trims it. */}
                            <div className="relative m-auto overflow-hidden shadow-[0_4px_24px_rgba(0,0,0,0.35)]" style={{ lineHeight: 0, flex: '0 0 auto', width: previewBoxW, height: previewBoxH }}>
                              {/* FINAL PHASE 9c — find bar (Ctrl+F), floating over
                                  the page top; Enter/Next jump through matches. */}
                              {findOpen && (
                                <div
                                  role="search"
                                  aria-label="Find and replace text in the document"
                                  className="absolute left-1/2 top-2 z-40 flex w-[min(94%,560px)] -translate-x-1/2 flex-col gap-1 rounded-xl border border-border bg-card/95 px-2 py-1.5 shadow-lg backdrop-blur dark:bg-slate-900/95"
                                >
                                  <div className="flex items-center gap-1.5">
                                    <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                                    <input
                                      ref={findInputRef}
                                      value={findQuery}
                                      onChange={(e) => runFind(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') { e.preventDefault(); findNext(e.shiftKey ? -1 : 1); }
                                        if (e.key === 'Escape') { e.preventDefault(); setFindOpen(false); }
                                      }}
                                      placeholder="Find in document…"
                                      className="h-8 min-w-0 flex-1 rounded-md border border-border bg-background px-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                                      aria-label="Search text"
                                    />
                                    <span className="shrink-0 text-[11px] font-semibold tabular-nums text-muted-foreground" aria-live="polite">
                                      {findResults.length > 0 ? `${findIndex + 1} of ${findResults.length}` : '0 of 0'}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => findNext(-1)}
                                      disabled={findResults.length === 0}
                                      className="inline-flex h-8 items-center rounded-md border border-border px-2 text-[11px] font-bold text-foreground hover:bg-muted/60 disabled:opacity-40 disabled:pointer-events-none"
                                      aria-label="Previous match"
                                    >
                                      <ArrowUp className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => findNext(1)}
                                      disabled={findResults.length === 0}
                                      className="inline-flex h-8 items-center rounded-md border border-border px-2 text-[11px] font-bold text-foreground hover:bg-muted/60 disabled:opacity-40 disabled:pointer-events-none"
                                      aria-label="Next match"
                                    >
                                      <ArrowDown className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setFindOpen(false)}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                                      aria-label="Close find bar"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                  {/* TEST_38 — Replace All row: one-shot replace of
                                      every case-insensitive match on every page. */}
                                  <div className="flex items-center gap-1.5">
                                    <Replace className="h-4 w-4 shrink-0 text-muted-foreground" />
                                    <input
                                      value={replaceQuery}
                                      onChange={(e) => { setReplaceQuery(e.target.value); setReplaceMsg(''); }}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') { e.preventDefault(); replaceAllInDoc(); }
                                        if (e.key === 'Escape') { e.preventDefault(); setFindOpen(false); }
                                      }}
                                      placeholder="Replace with…"
                                      className="h-8 min-w-0 flex-1 rounded-md border border-border bg-background px-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                                      aria-label="Replace text with"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => replaceAllInDoc()}
                                      disabled={!findQuery.trim()}
                                      className="inline-flex h-8 shrink-0 items-center rounded-md border border-border px-2.5 text-[11px] font-bold text-foreground hover:bg-muted/60 disabled:opacity-40 disabled:pointer-events-none"
                                      aria-label="Replace all matches"
                                    >
                                      Replace all
                                    </button>
                                    <span className="w-24 shrink-0 truncate text-right text-[11px] font-semibold text-muted-foreground" aria-live="polite">
                                      {replaceMsg}
                                    </span>
                                  </div>
                                </div>
                              )}
                              {isReading && (
                                <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/80">
                                  <Loader2 className="h-7 w-7 animate-spin text-primary" />
                                </div>
                              )}
                              {/* Bottom-overflow banner: the derived-layout solve
                                  reports blocks pushed past the printable bottom.
                                  "Reflow automatically" splits them across pages.
                                  Audit FIX 2 — manual-mode only: when auto-reflow
                                  is ON the 500 ms debounced trigger owns the split
                                  silently, so the banner never flashes during the
                                  debounce window (auto OFF restores the banner). */}
                              {overflowIds.size > 0 && !isReading && !autoReflowEnabled && (
                                <div
                                  role="alert"
                                  className="absolute left-1/2 top-2 z-30 w-[min(92%,520px)] -translate-x-1/2 rounded-xl border border-red-200 bg-red-50/95 px-3 py-2 text-xs text-red-800 shadow-lg backdrop-blur dark:border-red-900 dark:bg-red-950/90 dark:text-red-200"
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="font-semibold">
                                      {overflowIds.size} block{overflowIds.size > 1 ? 's' : ''} no longer fit{overflowIds.size > 1 ? '' : 's'} on this page
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => { void reflowOverflowNow(); }}
                                      disabled={isProcessing}
                                      className="ml-auto rounded-lg border border-red-300 bg-white px-2.5 py-1 font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-800 dark:bg-red-900/60 dark:text-red-100 dark:hover:bg-red-900"
                                    >
                                      Reflow automatically
                                    </button>
                                  </div>
                                  <div className="mt-0.5 text-red-700 dark:text-red-300">
                                    Use "Reflow automatically" to split overflowing blocks across pages, or reduce font size / delete some text.
                                  </div>
                                </div>
                              )}
                              {/* FINAL PHASE 5 — co-rotating page box: the canvas and
                                  every overlay layer live inside this wrapper so
                                  rotated pages keep all coordinates unrotated. */}
                              <div
                                className="absolute left-1/2 top-1/2"
                                style={{ width: previewUnW, height: previewUnH, transform: `translate(-50%, -50%) rotate(${previewRot}deg)` }}
                              >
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
                                  {/* selection outlines (every selected object) —
                                      anchored boxes outline at their VISIBLE
                                      (reflow-offset) position via objBBoxPt */}
                                  {selectedObjs.filter((o) => o.type !== 'image').map((o) => {
                                    const bb = objBBoxPt(o);
                                    return (
                                      <rect
                                        key={`sel-${o.id}`}
                                        x={bb.x - 3}
                                        y={bb.y - 3}
                                        width={Math.max(8, bb.w) + 6}
                                        height={Math.max(8, bb.h) + 6}
                                        fill="none"
                                        stroke="#7c3aed"
                                        strokeWidth={1.5}
                                        strokeDasharray="4 3"
                                      />
                                    );
                                  })}
                                  {/* resize handle — single selection only (shapes; images
                                      use the StageImageLayer 8-point handles) */}
                                  {selectedObjs.length === 1 && selected && selected.type !== 'line' && selected.type !== 'ink' && selected.type !== 'image' && selectedBox && (
                                    <rect
                                      x={selectedBox.x + Math.max(8, selectedBox.w) - 1}
                                      y={selectedBox.y + Math.max(8, selectedBox.h) - 1}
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
                                          startX: selectedBox.x + Math.max(8, selectedBox.w),
                                          startY: selectedBox.y + Math.max(8, selectedBox.h),
                                          orig: selected,
                                        };
                                      }}
                                    />
                                  )}
                                  {/* FINAL PHASE 11 — crop overlay: mask +
                                      draggable rect + corner handles (pt space).
                                      FIX 3 — gated on cropTarget (cropState ALONE),
                                      never on the live selection. */}
                                  {cropState && cropTarget && (() => {
                                    const bx = cropTarget.x * BASE_W;
                                    const by = cropTarget.y * BASE_H;
                                    const bw = Math.max(1, (cropTarget.w ?? 0) * BASE_W);
                                    const bh = Math.max(1, (cropTarget.h ?? 0) * BASE_H);
                                    const r = cropState.rect;
                                    const rx = bx + Math.min(r.x1, r.x2) * bw;
                                    const ry = by + Math.min(r.y1, r.y2) * bh;
                                    const rw = Math.abs(r.x2 - r.x1) * bw;
                                    const rh = Math.abs(r.y2 - r.y1) * bh;
                                    const H = 6;
                                    return (
                                      <g aria-label="Image crop overlay">
                                        {/* FIX 5 — INVERTED 4-strip outer mask: dim
                                            everything OUTSIDE the crop window (top,
                                            bottom, left, right) so the active crop
                                            rectangle is 100% clear and the framed
                                            pixels stay directly visible. */}
                                        <rect x={bx} y={by} width={bw} height={Math.max(0, ry - by)} fill="#000000" fillOpacity={0.55} style={{ pointerEvents: 'none' }} />
                                        <rect x={bx} y={ry + rh} width={bw} height={Math.max(0, by + bh - (ry + rh))} fill="#000000" fillOpacity={0.55} style={{ pointerEvents: 'none' }} />
                                        <rect x={bx} y={ry} width={Math.max(0, rx - bx)} height={rh} fill="#000000" fillOpacity={0.55} style={{ pointerEvents: 'none' }} />
                                        <rect x={rx + rw} y={ry} width={Math.max(0, bx + bw - (rx + rw))} height={rh} fill="#000000" fillOpacity={0.55} style={{ pointerEvents: 'none' }} />
                                        <rect
                                          x={rx} y={ry} width={rw} height={rh}
                                          fill="#ffffff" fillOpacity={0.06}
                                          stroke="#7c3aed" strokeWidth={1.5}
                                          style={{ cursor: 'move', pointerEvents: 'auto' }}
                                          onPointerDown={(ev) => cropPointerDown(ev, 'move')}
                                          onPointerMove={cropPointerMove}
                                          onPointerUp={cropPointerUp}
                                          onPointerCancel={cropPointerUp}
                                        />
                                        {/* rule-of-thirds guides */}
                                        <line x1={rx + rw / 3} y1={ry} x2={rx + rw / 3} y2={ry + rh} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={0.7} style={{ pointerEvents: 'none' }} />
                                        <line x1={rx + (2 * rw) / 3} y1={ry} x2={rx + (2 * rw) / 3} y2={ry + rh} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={0.7} style={{ pointerEvents: 'none' }} />
                                        <line x1={rx} y1={ry + rh / 3} x2={rx + rw} y2={ry + rh / 3} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={0.7} style={{ pointerEvents: 'none' }} />
                                        <line x1={rx} y1={ry + (2 * rh) / 3} x2={rx + rw} y2={ry + (2 * rh) / 3} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={0.7} style={{ pointerEvents: 'none' }} />
                                        {([['nw', rx, ry], ['ne', rx + rw, ry], ['sw', rx, ry + rh], ['se', rx + rw, ry + rh]] as const).map(([mode, cx, cy]) => (
                                          <rect
                                            key={mode}
                                            x={cx - H / 2}
                                            y={cy - H / 2}
                                            width={H}
                                            height={H}
                                            fill="#7c3aed"
                                            stroke="#ffffff"
                                            strokeWidth={1}
                                            style={{ pointerEvents: 'auto', cursor: mode === 'nw' || mode === 'se' ? 'nwse-resize' : 'nesw-resize' }}
                                            onPointerDown={(ev) => cropPointerDown(ev, mode)}
                                            onPointerMove={cropPointerMove}
                                            onPointerUp={cropPointerUp}
                                            onPointerCancel={cropPointerUp}
                                          />
                                        ))}
                                      </g>
                                    );
                                  })()}
                                  {/* FINAL PHASE 8 — page number + header +
                                      footer preview (non-interactive, same
                                      geometry the export draws with). */}
                                  {(() => {
                                    const pn = pnSettings;
                                    const out: React.ReactNode[] = [];
                                    const pnFamily = getPreviewFontCss(getFontById(pn.fontId), false, false).fontFamily;
                                    const hasPn = pn.enabled && !(pn.skipFirst && currentPage === 1);
                                    const dateStr = new Date().toISOString().slice(0, 10);
                                    const previewTitle = pdfFile?.name.replace(/\.[^.]+$/, '') ?? '';
                                    if (hasPn) {
                                      const band = pn.position.startsWith('top') ? 'top' as const : 'bottom' as const;
                                      const pos = pn.position.endsWith('left') ? 'left' as const : pn.position.endsWith('right') ? 'right' as const : 'center' as const;
                                      const label = formatPageNumber(pn.format, currentPage - 1 + pn.startNumber, displayNumPages);
                                      const estW = label.length * pn.fontSize * 0.5;
                                      const { x, yTop } = overlayTextPos(band, pos, pn.marginPt, pn.fontSize, estW, BASE_W, BASE_H);
                                      out.push(
                                        <text key="pn-preview" x={x} y={yTop + pn.fontSize * 0.8} fontFamily={pnFamily} fontSize={pn.fontSize} fill={pn.color}>{label}</text>,
                                      );
                                    }
                                    const hfRows: Array<{ text: string; pos: 'left' | 'center' | 'right'; marginPt: number; band: 'top' | 'bottom'; key: string }> = [];
                                    if (pn.headerText.trim()) hfRows.push({ text: expandPlaceholders(pn.headerText, { page: currentPage - 1 + pn.startNumber, pages: displayNumPages, date: dateStr, title: previewTitle }), pos: pn.headerPosition, marginPt: pn.headerMarginPt, band: 'top', key: 'hdr' });
                                    if (pn.footerText.trim()) hfRows.push({ text: expandPlaceholders(pn.footerText, { page: currentPage - 1 + pn.startNumber, pages: displayNumPages, date: dateStr, title: previewTitle }), pos: pn.footerPosition, marginPt: pn.footerMarginPt, band: 'bottom', key: 'ftr' });
                                    for (const row of hfRows) {
                                      const estW = row.text.length * 10 * 0.5;
                                      const { x, yTop } = overlayTextPos(row.band, row.pos, row.marginPt, 10, estW, BASE_W, BASE_H);
                                      out.push(
                                        <text key={`${row.key}-preview`} x={x} y={yTop + 8} fontFamily={pnFamily} fontSize={10} fill={pn.color}>{row.text}</text>,
                                      );
                                    }
                                    return out;
                                  })()}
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
                                  onCrop={startCrop}
                                  cropObjId={cropState?.objId ?? null}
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
                                {/* PowerPoint-style floating toolbar above the selection.
                                    FIX 6 — NEVER rendered for an image-only selection
                                    (single OR multi): StageImageLayer's own action pill
                                    owns those actions, so the two toolbars can never
                                    overlap. */}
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
                                      )}                                      {/* FINAL PHASE 10 — z-order: front/back */}
                                      {selectedObjs.length >= 1 && (
                                        <>
                                          <span className="mx-0.5 h-5 w-px bg-border" aria-hidden="true" />
                                          <button
                                            type="button"
                                            onClick={bringToFront}
                                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
                                            title="Bring to front"
                                            aria-label="Bring selection to front"
                                          >
                                            <ArrowUp className="h-3.5 w-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={sendToBack}
                                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
                                            title="Send to back"
                                            aria-label="Send selection to back"
                                          >
                                            <ArrowDown className="h-3.5 w-3.5" />
                                          </button>
                                        </>
                                      )}
                                      {/* FINAL PHASE 15b/15c — flip (images) + lock:
                                          the same controls the image pill shows,
                                          surfaced for object selections too. */}
                                      {selectedObjs.length >= 1 && (
                                        <>
                                          {selectedObjs.some((o) => o.type === 'image') && (
                                            <>
                                              <span className="mx-0.5 h-5 w-px bg-border" aria-hidden="true" />
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const ids = new Set(selectedObjs.filter((o) => o.type === 'image').map((o) => o.id));
                                                  updateObjects((prev) => ({
                                                    ...prev,
                                                    [currentPage]: (prev[currentPage] ?? []).map((o) => (ids.has(o.id) ? { ...o, flipH: !o.flipH } : o)),
                                                  }));
                                                }}
                                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
                                                title="Flip horizontal"
                                                aria-label="Flip selection horizontally"
                                              >
                                                <FlipHorizontal className="h-3.5 w-3.5" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const ids = new Set(selectedObjs.filter((o) => o.type === 'image').map((o) => o.id));
                                                  updateObjects((prev) => ({
                                                    ...prev,
                                                    [currentPage]: (prev[currentPage] ?? []).map((o) => (ids.has(o.id) ? { ...o, flipV: !o.flipV } : o)),
                                                  }));
                                                }}
                                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
                                                title="Flip vertical"
                                                aria-label="Flip selection vertically"
                                              >
                                                <FlipVertical className="h-3.5 w-3.5" />
                                              </button>
                                            </>
                                          )}
                                          <span className="mx-0.5 h-5 w-px bg-border" aria-hidden="true" />
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const ids = new Set(selectedIds);
                                              const anyUnlocked = selectedObjs.some((o) => !o.locked);
                                              updateObjects((prev) => ({
                                                ...prev,
                                                [currentPage]: (prev[currentPage] ?? []).map((o) => (ids.has(o.id) ? { ...o, locked: anyUnlocked } : o)),
                                              }));
                                            }}
                                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
                                            title={selectedObjs.some((o) => !o.locked) ? 'Lock selection (no move / resize / delete)' : 'Unlock selection'}
                                            aria-label={selectedObjs.some((o) => !o.locked) ? 'Lock selection' : 'Unlock selection'}
                                          >
                                            {selectedObjs.some((o) => !o.locked) ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                                          </button>
                                        </>
                                      )}
                                      {/* FINAL PHASE 10 — align (needs 2+) */}
                                      {selectedObjs.length >= 2 && (
                                        <>
                                          <span className="mx-0.5 h-5 w-px bg-border" aria-hidden="true" />
                                          <button type="button" onClick={() => alignSelected('left')} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors" title="Align left edges" aria-label="Align left">
                                            <AlignHorizontalJustifyStart className="h-3.5 w-3.5" />
                                          </button>
                                          <button type="button" onClick={() => alignSelected('center-h')} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors" title="Align horizontal centers" aria-label="Align horizontal centers">
                                            <AlignHorizontalJustifyCenter className="h-3.5 w-3.5" />
                                          </button>
                                          <button type="button" onClick={() => alignSelected('right')} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors" title="Align right edges" aria-label="Align right">
                                            <AlignHorizontalJustifyEnd className="h-3.5 w-3.5" />
                                          </button>
                                          <button type="button" onClick={() => alignSelected('top')} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors" title="Align top edges" aria-label="Align top">
                                            <AlignVerticalJustifyStart className="h-3.5 w-3.5" />
                                          </button>
                                          <button type="button" onClick={() => alignSelected('center-v')} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors" title="Align vertical centers" aria-label="Align vertical centers">
                                            <AlignVerticalJustifyCenter className="h-3.5 w-3.5" />
                                          </button>
                                          <button type="button" onClick={() => alignSelected('bottom')} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors" title="Align bottom edges" aria-label="Align bottom">
                                            <AlignVerticalJustifyEnd className="h-3.5 w-3.5" />
                                          </button>
                                        </>
                                      )}
                                      {/* FINAL PHASE 10 — distribute (needs 3+) */}
                                      {selectedObjs.length >= 3 && (
                                        <>
                                          <span className="mx-0.5 h-5 w-px bg-border" aria-hidden="true" />
                                          <button type="button" onClick={() => distributeSelected('h')} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors" title="Distribute horizontally (even gaps)" aria-label="Distribute horizontally">
                                            <ArrowLeftRight className="h-3.5 w-3.5" />
                                          </button>
                                          <button type="button" onClick={() => distributeSelected('v')} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors" title="Distribute vertically (even gaps)" aria-label="Distribute vertically">
                                            <ArrowUpDown className="h-3.5 w-3.5" />
                                          </button>
                                        </>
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
                                      {/* FINAL PHASE 11 — crop a single image.
                                          (Unreachable since FIX 6 — image-only
                                          selections show StageImageLayer's pill;
                                          kept as a defensive fallback.) */}
                                      {selectedObjs.length === 1 && selected?.type === 'image' && (
                                        <button
                                          type="button"
                                          onClick={() => startCrop(selected.id)}
                                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
                                          title="Crop image"
                                          aria-label="Crop image"
                                        >
                                          <Crop className="h-3.5 w-3.5" />
                                        </button>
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
                            revision={thumbRevision}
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

                        {/* FINAL PHASE 5 — Page operations: delete / rotate /
                            reorder / duplicate / extract, all undo-able. */}
                        <div className="py-4 border-b border-border/70">
                          <SectionLabel>Page operations</SectionLabel>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={deleteCurrentPage}
                              disabled={isProcessing || displayNumPages <= 1}
                              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border px-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-40 disabled:pointer-events-none"
                              title="Delete this page (undo restores it)"
                              aria-label="Delete current page"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Delete page
                            </button>
                            <button
                              type="button"
                              onClick={duplicateCurrentPage}
                              disabled={isProcessing}
                              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border px-2 text-xs font-semibold text-foreground hover:bg-muted/60 disabled:opacity-40 disabled:pointer-events-none"
                              title="Duplicate this page right after it"
                              aria-label="Duplicate current page"
                            >
                              <Copy className="h-3.5 w-3.5" /> Duplicate
                            </button>
                          </div>
                          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                            {[90, 180, 270].map((deg) => (
                              <button
                                key={deg}
                                type="button"
                                onClick={() => rotateCurrentPage(deg as 90 | 180 | 270)}
                                disabled={isProcessing}
                                className="inline-flex h-9 items-center justify-center gap-1 rounded-md border border-border px-1 text-xs font-semibold text-foreground hover:bg-muted/60 disabled:opacity-40 disabled:pointer-events-none"
                                title={`Rotate this page ${deg}° clockwise (preview + export)`}
                                aria-label={`Rotate current page ${deg} degrees`}
                              >
                                <RotateCw className="h-3.5 w-3.5" /> {deg}°
                              </button>
                            ))}
                          </div>
                          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => reorderPages(currentPage, currentPage - 1)}
                              disabled={isProcessing || currentPage <= 1}
                              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border px-2 text-xs font-semibold text-foreground hover:bg-muted/60 disabled:opacity-40 disabled:pointer-events-none"
                              title="Move this page one position earlier"
                              aria-label="Move page earlier"
                            >
                              <ArrowUp className="h-3.5 w-3.5" /> Move up
                            </button>
                            <button
                              type="button"
                              onClick={() => reorderPages(currentPage, currentPage + 1)}
                              disabled={isProcessing || currentPage >= displayNumPages}
                              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border px-2 text-xs font-semibold text-foreground hover:bg-muted/60 disabled:opacity-40 disabled:pointer-events-none"
                              title="Move this page one position later"
                              aria-label="Move page later"
                            >
                              <ArrowDown className="h-3.5 w-3.5" /> Move down
                            </button>
                          </div>
                          <div className="mt-2 flex items-center gap-1.5">
                            <input
                              type="text"
                              value={extractRange}
                              onChange={(e) => setExtractRange(e.target.value)}
                              placeholder={`1-${displayNumPages}`}
                              inputMode="numeric"
                              className="h-9 w-20 rounded-md border border-border bg-card px-2 text-xs font-semibold tabular-nums text-foreground"
                              aria-label="Pages to extract, e.g. 2-4"
                              title="Pages to extract — a single page (3) or a range (2-4)"
                            />
                            <button
                              type="button"
                              onClick={() => { void extractPages(extractRange); }}
                              disabled={isProcessing || !extractRange.trim()}
                              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md border border-border px-2 text-xs font-semibold text-foreground hover:bg-muted/60 disabled:opacity-40 disabled:pointer-events-none"
                              title="Extract those pages into a new PDF (all edits included) and download it"
                              aria-label="Extract pages to a new PDF"
                            >
                              <FileDown className="h-3.5 w-3.5" /> Extract to PDF
                            </button>
                          </div>
                        </div>

                        {/* FINAL PHASE 6 — blank page with a chosen size. */}
                        <div className="py-4 border-b border-border/70">
                          <SectionLabel>Add blank page</SectionLabel>
                          <div className="flex items-center gap-1.5">
                            <select
                              value={blankSizeId}
                              onChange={(e) => setBlankSizeId(e.target.value)}
                              className="h-9 w-full rounded-md border border-border bg-card px-1.5 text-xs font-semibold text-foreground"
                              aria-label="Blank page size"
                              title="Size of the new blank page"
                            >
                              {PAGE_SIZE_PRESETS.map((p) => (
                                <option key={p.id} value={p.id}>{p.label}</option>
                              ))}
                              <option value="custom">Custom (mm)…</option>
                            </select>
                          </div>
                          {blankSizeId === 'custom' && (
                            <input
                              type="text"
                              value={blankCustom}
                              onChange={(e) => setBlankCustom(e.target.value)}
                              placeholder="200x300 (width x height, mm)"
                              inputMode="numeric"
                              className="mt-1.5 h-9 w-full rounded-md border border-border bg-card px-2 text-xs font-semibold text-foreground"
                              aria-label="Custom blank page size in millimeters"
                            />
                          )}
                          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const size = sizeFromPicker(blankSizeId, blankCustom);
                                if (blankSizeId === 'custom' && !size) { setError('Enter a custom size like 200x300 (mm, 50–2000).'); return; }
                                setError(null);
                                insertBlankPageWithSize(currentPage, size, false);
                              }}
                              disabled={isProcessing}
                              className="inline-flex h-9 items-center justify-center rounded-md border border-border px-2 text-xs font-semibold text-foreground hover:bg-muted/60 disabled:opacity-40 disabled:pointer-events-none"
                              title="Insert a blank page AFTER the current page"
                              aria-label="Add blank page after current page"
                            >
                              <Plus className="h-3.5 w-3.5" /> After
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const size = sizeFromPicker(blankSizeId, blankCustom);
                                if (blankSizeId === 'custom' && !size) { setError('Enter a custom size like 200x300 (mm, 50–2000).'); return; }
                                setError(null);
                                insertBlankPageWithSize(currentPage, size, true);
                              }}
                              disabled={isProcessing}
                              className="inline-flex h-9 items-center justify-center rounded-md border border-border px-2 text-xs font-semibold text-foreground hover:bg-muted/60 disabled:opacity-40 disabled:pointer-events-none"
                              title="Insert a blank page BEFORE the current page"
                              aria-label="Add blank page before current page"
                            >
                              <Plus className="h-3.5 w-3.5" /> Before
                            </button>
                          </div>
                        </div>

                        {/* FINAL PHASE 6 — page size (resize modes) + orientation. */}
                        <div className="py-4 border-b border-border/70">
                          <SectionLabel>Page size</SectionLabel>
                          <p className="mb-1.5 text-[10px] font-semibold tabular-nums text-muted-foreground">
                            Current: {curPageDims ? formatSizeMm(curPageDims.w, curPageDims.h) : '—'}
                            {' · '}{curPageDims ? `${Math.round(curPageDims.w)} × ${Math.round(curPageDims.h)} pt` : ''}
                          </p>
                          <select
                            value={resizeSizeId}
                            onChange={(e) => setResizeSizeId(e.target.value)}
                            className="h-9 w-full rounded-md border border-border bg-card px-1.5 text-xs font-semibold text-foreground"
                            aria-label="New page size"
                            title="New page size"
                          >
                            {PAGE_SIZE_PRESETS.map((p) => (
                              <option key={p.id} value={p.id}>{p.label}</option>
                            ))}
                            <option value="custom">Custom (mm)…</option>
                          </select>
                          {resizeSizeId === 'custom' && (
                            <input
                              type="text"
                              value={resizeCustom}
                              onChange={(e) => setResizeCustom(e.target.value)}
                              placeholder="200x300 (width x height, mm)"
                              inputMode="numeric"
                              className="mt-1.5 h-9 w-full rounded-md border border-border bg-card px-2 text-xs font-semibold text-foreground"
                              aria-label="Custom page size in millimeters"
                            />
                          )}
                          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                            <select
                              value={resizeScope}
                              onChange={(e) => setResizeScope(e.target.value as 'current' | 'all' | 'range')}
                              className="h-9 w-full rounded-md border border-border bg-card px-1.5 text-xs font-semibold text-foreground"
                              aria-label="Which pages to resize"
                              title="Which pages to resize"
                            >
                              <option value="current">Current page</option>
                              <option value="all">All pages</option>
                              <option value="range">Range…</option>
                            </select>
                            <select
                              value={resizeMode}
                              onChange={(e) => setResizeMode(e.target.value as 'stretch' | 'center' | 'preserve')}
                              className="h-9 w-full rounded-md border border-border bg-card px-1.5 text-xs font-semibold text-foreground"
                              aria-label="How existing content fits the new size"
                              title="Stretch scales content · Center moves it inward · Preserve keeps original scale"
                            >
                              <option value="stretch">Stretch content</option>
                              <option value="center">Center content</option>
                              <option value="preserve">Preserve scale</option>
                            </select>
                          </div>
                          {resizeScope === 'range' && (
                            <input
                              type="text"
                              value={resizeRange}
                              onChange={(e) => setResizeRange(e.target.value)}
                              placeholder={`Pages, e.g. 2-4 (of ${displayNumPages})`}
                              inputMode="numeric"
                              className="mt-1.5 h-9 w-full rounded-md border border-border bg-card px-2 text-xs font-semibold text-foreground"
                              aria-label="Page range to resize"
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const targets = resolveTargets(resizeScope, resizeRange);
                              if (!targets) { setError(`Enter a valid page range within 1–${displayNumPages}.`); return; }
                              const size = sizeFromPicker(resizeSizeId, resizeCustom);
                              if (!size) { setError('Enter a custom size like 200x300 (mm, 50–2000).'); return; }
                              setError(null);
                              resizePages(size, targets, resizeMode);
                            }}
                            disabled={isProcessing}
                            className="mt-1.5 inline-flex h-9 w-full items-center justify-center rounded-md bg-primary px-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-40 disabled:pointer-events-none"
                            aria-label="Apply the new page size"
                          >
                            Apply size
                          </button>
                          <div className="mt-2 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const targets = resolveTargets(resizeScope, resizeRange);
                                if (!targets) { setError(`Enter a valid page range within 1–${displayNumPages}.`); return; }
                                setError(null);
                                void setPageOrientation('portrait', targets);
                              }}
                              disabled={isProcessing}
                              aria-pressed={!!curPageDims && curPageDims.h >= curPageDims.w}
                              className={'inline-flex h-9 flex-1 items-center justify-center rounded-md border px-2 text-xs font-semibold disabled:opacity-40 disabled:pointer-events-none ' + (curPageDims && curPageDims.h >= curPageDims.w ? 'border-primary bg-primary/10 text-primary' : 'border-border text-foreground hover:bg-muted/60')}
                              title="Swap the page to portrait (already-portrait pages are skipped)"
                              aria-label="Set portrait orientation"
                            >
                              Portrait
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const targets = resolveTargets(resizeScope, resizeRange);
                                if (!targets) { setError(`Enter a valid page range within 1–${displayNumPages}.`); return; }
                                setError(null);
                                void setPageOrientation('landscape', targets);
                              }}
                              disabled={isProcessing}
                              aria-pressed={!!curPageDims && curPageDims.w > curPageDims.h}
                              className={'inline-flex h-9 flex-1 items-center justify-center rounded-md border px-2 text-xs font-semibold disabled:opacity-40 disabled:pointer-events-none ' + (curPageDims && curPageDims.w > curPageDims.h ? 'border-primary bg-primary/10 text-primary' : 'border-border text-foreground hover:bg-muted/60')}
                              title="Swap the page to landscape (already-landscape pages are skipped)"
                              aria-label="Set landscape orientation"
                            >
                              Landscape
                            </button>
                          </div>
                          <p className="mt-1.5 text-[10px] text-muted-foreground">
                            Orientation uses the scope above (Current / All / Range) and swaps each page's current dimensions.
                          </p>
                        </div>

                        {/* FINAL PHASE 5d — auto-reflow toggle. ON (default):
                            overflowing blocks split across pages automatically
                            after a short pause when the caret is not in a block.
                            OFF: the red banner + its button stay as the manual
                            path (spec Test 8). */}
                        <div className="py-4 border-b border-border/70">
                          <SectionLabel>Automatic reflow</SectionLabel>
                          <label className="mt-1 flex cursor-pointer items-center gap-2 text-xs font-semibold text-foreground">
                            <input
                              type="checkbox"
                              checked={autoReflowEnabled}
                              onChange={(e) => setAutoReflowEnabled(e.target.checked)}
                              className="h-4 w-4 shrink-0 accent-[var(--primary)]"
                              aria-label="Auto-reflow overflowing blocks"
                            />
                            Auto-reflow overflowing blocks (Word-style)
                          </label>
                          <p className="mt-1 text-[10px] text-muted-foreground">
                            When ON, text that no longer fits splits onto the next page automatically after a short pause. When OFF, use the red banner's "Reflow automatically" button.
                          </p>
                        </div>

                        {/* FINAL PHASE 7 — Add white border: grows the page and
                            shifts content inward (for print, bleed, framed docs).
                            NOT text margins — text does not reflow in a PDF. */}
                        <div className="py-4 border-b border-border/70">
                          <SectionLabel>Add white border</SectionLabel>
                          <p className="mb-1.5 text-[10px] text-muted-foreground">
                            Grows the page and shifts content inward — for print, bleed, framed docs. (Text does not reflow — this is a PDF, not Word.)
                          </p>
                          <select
                            value={marginId}
                            onChange={(e) => setMarginId(e.target.value)}
                            className="h-9 w-full rounded-md border border-border bg-card px-1.5 text-xs font-semibold text-foreground"
                            aria-label="White border width"
                            title="White border width"
                          >
                            <option value="narrow">Narrow (12 mm)</option>
                            <option value="normal">Normal (25 mm)</option>
                            <option value="wide">Wide (38 mm)</option>
                            <option value="custom">Custom (mm)…</option>
                          </select>
                          {marginId === 'custom' && (
                            <input
                              type="text"
                              value={marginCustom}
                              onChange={(e) => setMarginCustom(e.target.value)}
                              placeholder="Border width in mm, e.g. 15"
                              inputMode="decimal"
                              className="mt-1.5 h-9 w-full rounded-md border border-border bg-card px-2 text-xs font-semibold text-foreground"
                              aria-label="Custom border width in millimeters"
                            />
                          )}
                          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => setMarginScope('current')}
                              aria-pressed={marginScope === 'current'}
                              className={'inline-flex h-9 items-center justify-center rounded-md border px-2 text-xs font-semibold ' + (marginScope === 'current' ? 'border-primary bg-primary/10 text-primary' : 'border-border text-foreground hover:bg-muted/60')}
                              aria-label="Apply border to current page only"
                            >
                              Current page
                            </button>
                            <button
                              type="button"
                              onClick={() => setMarginScope('all')}
                              aria-pressed={marginScope === 'all'}
                              className={'inline-flex h-9 items-center justify-center rounded-md border px-2 text-xs font-semibold ' + (marginScope === 'all' ? 'border-primary bg-primary/10 text-primary' : 'border-border text-foreground hover:bg-muted/60')}
                              aria-label="Apply border to all pages"
                            >
                              All pages
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const mm = marginId === 'custom'
                                ? parseFloat(marginCustom)
                                : marginId === 'narrow' ? 12 : marginId === 'wide' ? 38 : 25;
                              if (!Number.isFinite(mm) || mm <= 0 || mm > 200) { setError('Enter a border width in mm (1–200).'); return; }
                              setError(null);
                              void addWhiteMargin(mm, marginScope === 'all'
                                ? Array.from({ length: displayNumPages }, (_, i) => i + 1)
                                : [currentPage]);
                            }}
                            disabled={isProcessing}
                            className="mt-1.5 inline-flex h-9 w-full items-center justify-center rounded-md bg-primary px-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-40 disabled:pointer-events-none"
                            aria-label="Add the white border"
                          >
                            Apply white border
                          </button>
                        </div>

                        {/* FINAL PHASE 8 — Page numbers + header + footer. */}
                        <div className="py-4 border-b border-border/70">
                          <SectionLabel>Page numbers</SectionLabel>
                          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                            <input
                              type="checkbox"
                              checked={pnSettings.enabled}
                              onChange={(e) => setPnSettings((s0) => ({ ...s0, enabled: e.target.checked }))}
                              className="h-4 w-4 accent-[var(--color-primary, #7c3aed)]"
                              aria-label="Add page numbers to the saved PDF"
                            />
                            Add page numbers
                          </label>
                          {pnSettings.enabled && (
                            <>
                              <select
                                value={pnSettings.format}
                                onChange={(e) => setPnSettings((s0) => ({ ...s0, format: e.target.value as PageNumberFormat }))}
                                className="mt-1.5 h-9 w-full rounded-md border border-border bg-card px-1.5 text-xs font-semibold text-foreground"
                                aria-label="Page number format"
                                title="Page number format"
                              >
                                <option value="x">1</option>
                                <option value="x-of-y">1 of 10</option>
                                <option value="x-slash-y">1 / 10</option>
                                <option value="page-x">Page 1</option>
                                <option value="page-x-of-y">Page 1 of 10</option>
                              </select>
                              <select
                                value={pnSettings.position}
                                onChange={(e) => setPnSettings((s0) => ({ ...s0, position: e.target.value as PageNumberSettings['position'] }))}
                                className="mt-1.5 h-9 w-full rounded-md border border-border bg-card px-1.5 text-xs font-semibold text-foreground"
                                aria-label="Page number position"
                              >
                                <option value="bottom-center">Bottom center</option>
                                <option value="bottom-left">Bottom left</option>
                                <option value="bottom-right">Bottom right</option>
                                <option value="top-center">Top center</option>
                                <option value="top-left">Top left</option>
                                <option value="top-right">Top right</option>
                              </select>
                              <div className="mt-1.5 flex items-center gap-1.5">
                                <select
                                  value={pnSettings.fontId}
                                  onChange={(e) => setPnSettings((s0) => ({ ...s0, fontId: e.target.value }))}
                                  className="h-9 w-full rounded-md border border-border bg-card px-1.5 text-xs font-semibold text-foreground"
                                  aria-label="Page number font"
                                >
                                  {PDF_FONTS.map((f) => (
                                    <option key={f.id} value={f.id}>{f.name}</option>
                                  ))}
                                </select>
                                <input
                                  type="number"
                                  min={6}
                                  max={28}
                                  value={pnSettings.fontSize}
                                  onChange={(e) => {
                                    const n = parseInt(e.target.value, 10);
                                    if (Number.isFinite(n)) setPnSettings((s0) => ({ ...s0, fontSize: Math.min(28, Math.max(6, n)) }));
                                  }}
                                  className="h-9 w-14 rounded-md border border-border bg-card text-center text-xs font-bold tabular-nums text-foreground"
                                  aria-label="Page number font size"
                                  title="Font size (pt)"
                                />
                                <label className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border cursor-pointer" title="Page number color">
                                  <span className="h-4 w-4 rounded-sm border border-border" style={{ backgroundColor: pnSettings.color }} />
                                  <input
                                    type="color"
                                    value={pnSettings.color}
                                    onChange={(e) => setPnSettings((s0) => ({ ...s0, color: e.target.value }))}
                                    className="absolute inset-0 opacity-0 cursor-pointer"
                                    aria-label="Pick page number color"
                                  />
                                </label>
                              </div>
                              <div className="mt-1.5 flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min={6}
                                  max={72}
                                  value={pnSettings.marginPt}
                                  onChange={(e) => {
                                    const n = parseInt(e.target.value, 10);
                                    if (Number.isFinite(n)) setPnSettings((s0) => ({ ...s0, marginPt: Math.min(72, Math.max(6, n)) }));
                                  }}
                                  className="h-9 w-16 rounded-md border border-border bg-card text-center text-xs font-bold tabular-nums text-foreground"
                                  aria-label="Page number margin in points"
                                  title="Distance from the page edge (pt)"
                                />
                                <input
                                  type="number"
                                  min={1}
                                  max={10000}
                                  value={pnSettings.startNumber}
                                  onChange={(e) => {
                                    const n = parseInt(e.target.value, 10);
                                    if (Number.isFinite(n)) setPnSettings((s0) => ({ ...s0, startNumber: Math.min(10000, Math.max(1, n)) }));
                                  }}
                                  className="h-9 w-16 rounded-md border border-border bg-card text-center text-xs font-bold tabular-nums text-foreground"
                                  aria-label="First page number"
                                  title="The number shown on the first page"
                                />
                                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-[11px] font-medium text-foreground">
                                  <input
                                    type="checkbox"
                                    checked={pnSettings.skipFirst}
                                    onChange={(e) => setPnSettings((s0) => ({ ...s0, skipFirst: e.target.checked }))}
                                    className="h-4 w-4 accent-[var(--color-primary, #7c3aed)]"
                                    aria-label="Skip the first page"
                                  />
                                  <span className="truncate">Skip first</span>
                                </label>
                              </div>
                            </>
                          )}

                          <p className="mt-3 text-[11px] font-semibold text-foreground">Header</p>
                          <input
                            type="text"
                            value={pnSettings.headerText}
                            onChange={(e) => setPnSettings((s0) => ({ ...s0, headerText: e.target.value }))}
                            placeholder="Report — {date} ({page} of {pages})"
                            className="mt-1 h-9 w-full rounded-md border border-border bg-card px-2 text-xs font-semibold text-foreground"
                            aria-label="Header text with placeholders"
                            title="Placeholders: {page} {pages} {date} {title}"
                          />
                          <div className="mt-1 flex items-center gap-1.5">
                            <select
                              value={pnSettings.headerPosition}
                              onChange={(e) => setPnSettings((s0) => ({ ...s0, headerPosition: e.target.value as 'left' | 'center' | 'right' }))}
                              className="h-9 w-full rounded-md border border-border bg-card px-1.5 text-xs font-semibold text-foreground"
                              aria-label="Header alignment"
                            >
                              <option value="left">Left</option>
                              <option value="center">Center</option>
                              <option value="right">Right</option>
                            </select>
                            <input
                              type="number"
                              min={6}
                              max={72}
                              value={pnSettings.headerMarginPt}
                              onChange={(e) => {
                                const n = parseInt(e.target.value, 10);
                                if (Number.isFinite(n)) setPnSettings((s0) => ({ ...s0, headerMarginPt: Math.min(72, Math.max(6, n)) }));
                              }}
                              className="h-9 w-16 rounded-md border border-border bg-card text-center text-xs font-bold tabular-nums text-foreground"
                              aria-label="Header margin in points"
                              title="Distance from the top edge (pt)"
                            />
                          </div>

                          <p className="mt-3 text-[11px] font-semibold text-foreground">Footer</p>
                          <input
                            type="text"
                            value={pnSettings.footerText}
                            onChange={(e) => setPnSettings((s0) => ({ ...s0, footerText: e.target.value }))}
                            placeholder="{title} · Confidential"
                            className="mt-1 h-9 w-full rounded-md border border-border bg-card px-2 text-xs font-semibold text-foreground"
                            aria-label="Footer text with placeholders"
                            title="Placeholders: {page} {pages} {date} {title}"
                          />
                          <div className="mt-1 flex items-center gap-1.5">
                            <select
                              value={pnSettings.footerPosition}
                              onChange={(e) => setPnSettings((s0) => ({ ...s0, footerPosition: e.target.value as 'left' | 'center' | 'right' }))}
                              className="h-9 w-full rounded-md border border-border bg-card px-1.5 text-xs font-semibold text-foreground"
                              aria-label="Footer alignment"
                            >
                              <option value="left">Left</option>
                              <option value="center">Center</option>
                              <option value="right">Right</option>
                            </select>
                            <input
                              type="number"
                              min={6}
                              max={72}
                              value={pnSettings.footerMarginPt}
                              onChange={(e) => {
                                const n = parseInt(e.target.value, 10);
                                if (Number.isFinite(n)) setPnSettings((s0) => ({ ...s0, footerMarginPt: Math.min(72, Math.max(6, n)) }));
                              }}
                              className="h-9 w-16 rounded-md border border-border bg-card text-center text-xs font-bold tabular-nums text-foreground"
                              aria-label="Footer margin in points"
                              title="Distance from the bottom edge (pt)"
                            />
                          </div>
                          <p className="mt-1.5 text-[10px] text-muted-foreground">
                            Placeholders: {'{page}'} {'{pages}'} {'{date}'} {'{title}'}. Everything updates in the preview and exports exactly as shown.
                          </p>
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
                  {/* FINAL PHASE 11 — crop confirm bar */}
                  {cropState && (
                    <div
                      role="dialog"
                      aria-label="Confirm crop"
                      className="fixed bottom-6 left-1/2 z-[230] flex -translate-x-1/2 items-center gap-2 rounded-xl border border-border bg-card/95 dark:bg-slate-900/95 px-3 py-2 shadow-xl backdrop-blur pointer-events-none"
                    >
                      <Crop className="h-4 w-4 text-primary" />
                      <span className="text-xs font-semibold text-foreground">Drag the frame, then apply the crop.</span>
                      {/* FIX 3 — the bar's root is click-through (its fixed
                          position can land over the crop handles inside the
                          transformed workspace shell): only the action buttons
                          capture the pointer. */}
                      <Button type="button" size="sm" onClick={() => { void applyImageCrop(); }} disabled={isProcessing} className="rounded-full px-4 pointer-events-auto">Apply crop</Button>
                      <Button type="button" size="sm" variant="outline" onClick={() => setCropState(null)} className="rounded-full px-4 pointer-events-auto">Cancel</Button>
                    </div>
                  )}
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
