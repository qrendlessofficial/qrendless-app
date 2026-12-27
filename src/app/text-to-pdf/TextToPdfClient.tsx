'use client';

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { PdfToolWorkspace, PdfPillSelect } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfPagePreview from '@/components/shared/PdfPagePreview';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
import PdfEditEngine, { type PdfEditEngineBranding } from '@/components/shared/pdf-edit-engine';
import { PDF_FONTS, getFontById, getStandardFontEnum, getFontsByCategory, FONT_FACE_CSS } from '@/lib/pdf-fonts';
import { looksLikeUrl, normalizeUrl } from '@/lib/notepad-blocks';
import {
  Type,
  ClipboardPaste,
  FileUp,
  Download,
  FileDown,
  Settings2,
  CheckCircle2,
  RotateCw,
  ArrowLeft,
  ArrowRight,
  MousePointerClick,
  Shield,
  Zap,
  SlidersHorizontal,
  ScrollText,
  Globe,
  FileText,
  X,
  Undo2,
  Redo2,
  Search,
  Eraser,
  Bold,
  Italic,
  Underline,
  Image as ImageIcon,
  Link as LinkIcon,
  List as ListIcon,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  CalendarDays,
  Sigma,
} from '@/components/shared/sprite-icons';
import DOMPurify from 'dompurify';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: Zap, title: 'Text to PDF in Seconds', desc: 'Type or paste, click "Create PDF", and the full editor opens on your generated document — refine anything visually, then save. Lines wrap to fit the page automatically.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Type, title: 'Edit Like Microsoft Word', desc: 'A Word-style editor: bold, italic, underline, text color, highlighter, and fonts applied to anything you select. Insert images anywhere in the text.', color: 'from-primary to-primary' },
  { icon: SlidersHorizontal, title: 'Every Page Option', desc: 'Page size, orientation, font, font size, margins, and line spacing. Add page numbers and a first-page title if you want them.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Your text never leaves your device. The PDF is built inside your browser with pdf-lib. No uploads. No tracking. No copies.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Save Notes as PDF', desc: 'Paste meeting notes or class notes and get a tidy, printable PDF in one click — ready to share or archive.' },
  { icon: FileUp, name: 'Turn .txt Into PDF', desc: 'Load a plain .txt file — exports, logs, manuscripts — and hand it over as a proper document instead of a raw text file.' },
  { icon: ScrollText, name: 'Share Your Writing', desc: 'Send stories, scripts, or drafts as PDFs that look the same on every device, with no font surprises.' },
  { icon: Globe, name: 'Print From Anywhere', desc: 'No Word, no printer drivers. Open this page on any phone or laptop, paste, and print the PDF.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Type or Paste Your Text', desc: 'Type directly, paste from your clipboard, or load a .txt file. Blank lines stay blank lines in the PDF.' },
  { icon: Settings2, title: '2. Format and Set Up the Page', desc: 'Select text to make it bold, italic, highlighted, or colored — like Word. Pick page size, orientation, font, size, margins, and spacing.' },
  { icon: FileDown, title: '3. Create and Download', desc: 'Click "Create PDF" and the full editor opens — tweak text, fonts, and images if you want, then Save PDF and download with any file name.' },
];

const FAQ_ITEMS = [
  { q: 'Is the text to PDF converter free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one note or a hundred — same free price forever.' },
  { q: 'Can I format the text like in Word?', a: 'Yes. Select any text and make it bold, italic, or underlined, change its color, or highlight it with the marker colors. You can also apply a different font to a selection and insert images anywhere in the text. Everything you format is drawn into the PDF exactly as you see it.' },
  { q: 'Which characters and languages work?', a: 'Every character you type survives. Standard fonts (Helvetica, Times Roman, Courier — each with true bold and italic variants) cover the WinAnsi European set; anything beyond it — bullets, math symbols like √ ∑ π ≤ ≥ ≠, arrows, Hindi, Assamese, Bengali and other regional scripts — is drawn with an embedded DejaVu Sans Unicode fallback, so nothing turns into "?". Premium fonts (Roboto, Inter, Poppins, Montserrat, Playfair Display, Dancing Script, Great Vibes, Pacifico, Sacramento, Satisfy, Lobster, Bebas Neue, Anton, Oswald) are embedded into the saved file like in PDF Edit, so your text looks right on every device.' },
  { q: 'Why does the layout look different from my text editor?', a: 'The PDF uses real fonts and real word wrap. Lines break where they fit on the page for your chosen font, size, margins, and line spacing — not where your editor broke them. That is what makes the text selectable and searchable in the PDF.' },
  { q: 'Is my text uploaded to a server?', a: 'No. Your text never leaves your device. The PDF is built inside your browser with pdf-lib. There is no upload, no server, and no copy saved anywhere. 100% private.' },
];

// ─── Constants ───────────────────────────────────────────────────────────────

type PageSize = 'a4' | 'letter' | 'legal' | 'a5';
type Orientation = 'portrait' | 'landscape';
// Font ids come from the SHARED catalog in @/lib/pdf-fonts — the exact same
// 16-font list PDF Edit offers (A-to-Z same-to-same: Helvetica, Times,
// Courier with true B/I variants plus the premium Google fonts embedded
// into the saved PDF via fontkit).
type FontKey = string;
type MarginKey = 'narrow' | 'normal' | 'wide';
type SpacingKey = 'one' | 'one15' | 'onehalf';

const PAGE_SIZES: Record<PageSize, { w: number; h: number; label: string }> = {
  a4: { w: 595.28, h: 841.89, label: 'A4' },
  letter: { w: 612, h: 792, label: 'Letter' },
  legal: { w: 612, h: 1008, label: 'Legal' },
  a5: { w: 419.53, h: 595.28, label: 'A5' },
};

const MARGIN_PT: Record<MarginKey, number> = { narrow: 36, normal: 54, wide: 72 };
const SPACING: Record<SpacingKey, number> = { one: 1, one15: 1.15, onehalf: 1.5 };

// Editor display factor: 1 pt of PDF text renders as 1.15 px in the editor.
const EDITOR_PX_PER_PT = 1.15;

const HIGHLIGHT_PRESETS = ['#fde047', '#facc15', '#86efac', '#7dd3fc', '#fda4af', '#d8b4fe'];
const INK_COLOR = '#17171c';

// ─── Premium TTF cache (module level, shared across builds) ──────────────
// Same-origin fetch of /fonts/<file>.ttf — identical pipeline to the Watermark
// and Add Text tools. Cached per file so repeated Create clicks never refetch.
const customTtfCache = new Map<string, ArrayBuffer>();
async function fetchCustomTtf(file: string): Promise<ArrayBuffer> {
  let buf = customTtfCache.get(file);
  if (!buf) {
    const res = await fetch(`/fonts/${file}`);
    if (!res.ok) throw new Error(`Font ${file} failed to load — check your connection and retry.`);
    buf = await res.arrayBuffer();
    customTtfCache.set(file, buf);
  }
  return buf;
}

/** First CSS family token of a shared-catalog font (for execCommand fontName). */
function fontPrimaryCss(id: string): string {
  return getFontById(id).cssFamily.split(',')[0].replace(/['"]/g, '').trim();
}

// Same-to-same with PdfEditEngine (Fix 10): only http, https, mailto and tel
// may ever become a link — in the DOM AND in a PDF /URI annotation.
const SAFE_LINK_SCHEME_RE = /^(https?:\/\/|mailto:|tel:)/i;

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Characters the standard PDF fonts can draw (WinAnsi / cp1252 specials).
const WINANSI_SPECIAL = new Set([
  '\u20AC', '\u201A', '\u0192', '\u201E', '\u2026', '\u2020', '\u2021', '\u02C6', '\u2030',
  '\u0160', '\u2039', '\u0152', '\u017D', '\u2018', '\u2019', '\u201C', '\u201D', '\u2022',
  '\u2013', '\u2014', '\u02DC', '\u2122', '\u0161', '\u203A', '\u0153', '\u017E', '\u0178',
]);

/** Replace characters the built-in PDF fonts cannot draw so pdf-lib never throws. */
function sanitizeWinAnsi(input: string): string {
  const s = input
    .replace(/\r\n?/g, '\n')
    .replace(/[\u000B\u000C]/g, '\n')
    .replace(/\t/g, '    ')
    .replace(/[\u200B-\u200F\u2028\u2029\uFEFF]/g, '');
  let out = '';
  for (const ch of s) {
    if (ch === '\n') { out += ' '; continue; }
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 0x20 && code <= 0x7e) { out += ch; continue; }   // basic ASCII
    if (code >= 0xa0 && code <= 0xff) { out += ch; continue; }   // Latin-1 supplement
    if (WINANSI_SPECIAL.has(ch)) { out += ch; continue; }        // curly quotes, dashes, ellipsis...
    if (code === 0x2010 || code === 0x2011 || code === 0x2212) { out += '-'; continue; }
    out += '?';
  }
  return out;
}

/** Convert any CSS color string (hex / rgb / rgba) to a #rrggbb hex string. */
function cssColorToHex(css: string | undefined | null, fallback: string): string {
  if (!css) return fallback;
  const s = css.trim().toLowerCase();
  if (s === 'transparent' || s === 'rgba(0, 0, 0, 0)') return fallback;
  const hexm = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (hexm) {
    const m = hexm[1];
    if (m.length === 3) return '#' + m.split('').map((c) => c + c).join('');
    return '#' + m;
  }
  const rgbm = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgbm) {
    const hex = (v: number) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0');
    return `#${hex(Number(rgbm[1]))}${hex(Number(rgbm[2]))}${hex(Number(rgbm[3]))}`;
  }
  return fallback;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ─── Security: sanitized export name + strict paste sanitizer ───────────────

/** Sanitized export name: strips path separators, illegal filename chars and
 *  control characters, trims trailing dots/spaces, and returns a clean base
 *  name (the .pdf suffix is appended by every download site). */
function sanitizePdfFileName(name: string): string {
  const base = (name || '')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\.pdf$/i, '')
    .trim()
    .replace(/\.+$/, '');
  return base || 'text-to-pdf';
}

// Strict paste sanitizer (same-to-same hardening with PdfEditEngine): external
// clipboard HTML can never inject <script>/<iframe>/onerror= handlers or
// javascript:/data:/file: URLs into editorRef. DOMPurify strips everything not
// on the formatting allow-list; the URI regexp additionally drops unsafe
// href/src values (inline data:image is kept so pasted screenshots survive).
function sanitizeExternalHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['P', 'DIV', 'BR', 'SPAN', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'DEL', 'STRIKE', 'SUB', 'SUP', 'FONT', 'MARK', 'A', 'UL', 'OL', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'PRE', 'CODE', 'IMG', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH'],
    ALLOWED_ATTR: ['style', 'href', 'src', 'color', 'face', 'size', 'bgcolor', 'width', 'height', 'alt'],
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel):|data:image\/(?:png|jpe?g|gif|webp);base64,)/i,
    KEEP_CONTENT: true,
  });
}

// ─── Legacy <font size> mapping + Markdown import ────────────────────────

// Legacy <font size="1..7"> → px (browser legacy mapping), incl. "+1"/"-1".
const LEGACY_FONT_SIZE_PX: Record<number, number> = { 1: 10, 2: 13, 3: 16, 4: 18, 5: 24, 6: 32, 7: 48 };
function parseLegacyFontSize(attr: string): number | undefined {
  const m = attr.trim().match(/^([+-])?(\d)$/);
  if (!m) return undefined;
  const n = Math.min(7, Math.max(1, m[1] ? 3 + Number(`${m[1]}${m[2]}`) : Number(m[2])));
  return LEGACY_FONT_SIZE_PX[n];
}

/** Minimal Markdown → editor HTML (headings, bold, italic, code, lists, safe
 *  links) so a .md file opens with its structure intact. Everything is escaped
 *  first; links only survive the SAFE_LINK_SCHEME_RE allow-list. */
function markdownToHtml(md: string): string {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let inUl = false;
  let inOl = false;
  const inline = (s: string): string => escapeHtml(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/\*([^*]+)\*/g, '<i>$1</i>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, t, u) => {
      const href = String(u).trim();
      return SAFE_LINK_SCHEME_RE.test(href) ? `<a href="${href}">${t}</a>` : String(t);
    });
  const closeLists = () => {
    if (inUl) { out.push('</ul>'); inUl = false; }
    if (inOl) { out.push('</ol>'); inOl = false; }
  };
  for (const line of lines) {
    const t = line.trim();
    const ul = t.match(/^[-*+]\s+(.*)$/);
    const ol = t.match(/^\d+[.)]\s+(.*)$/);
    if (ul) {
      if (inOl) { out.push('</ol>'); inOl = false; }
      if (!inUl) { out.push('<ul>'); inUl = true; }
      out.push(`<li>${inline(ul[1])}</li>`);
      continue;
    }
    if (ol) {
      if (inUl) { out.push('</ul>'); inUl = false; }
      if (!inOl) { out.push('<ol>'); inOl = true; }
      out.push(`<li>${inline(ol[1])}</li>`);
      continue;
    }
    closeLists();
    const h = t.match(/^(#{1,6})\s+(.*)$/);
    if (h) { out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); continue; }
    if (!t) { out.push('<div><br></div>'); continue; }
    out.push(`<div>${inline(t)}</div>`);
  }
  closeLists();
  return out.join('');
}

// ─── Equation formatting (Insert menu) — identical to PdfEditEngine ─────
const EQ_SUP = '\u2070\u00B9\u00B2\u00B3\u2074\u2075\u2076\u2077\u2078\u2079';
const EQ_SUB = '\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089';
const EQ_SYMBOLS = ['\u00B1', '\u00D7', '\u00F7', '\u221A', '\u2211', '\u03C0', '\u2264', '\u2265', '\u2260', '\u00BD', '\u221E', '\u00B0', '\u00B2', '\u00B3'];

/** Turn plain math notation into formatted symbols: sqrt( → √(, +/- → ±,
 *  <= ≥ ≠, ^n / _n → superscript/subscript digits. */
function formatEquation(s: string): string {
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

// Word-style inline wrap toggle for Strikethrough / Subscript / Superscript —
// same-to-same with PdfEditEngine.toggleInlineWrap: a second tap unwraps.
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

/** Downscale an image file to a data URL capped at 1400px on the long edge. */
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
    const MAX_EDGE = 1400;
    const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const keepOriginal = scale === 1 && (file.type === 'image/png' || file.type === 'image/jpeg');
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

// Word/Google-Docs-style paragraph presets — one tap sizes the selection
const STYLE_PRESETS = [
  { id: 'title', label: 'Title', delta: 8, bold: true },
  { id: 'heading', label: 'Heading', delta: 4, bold: true },
  { id: 'subheading', label: 'Subheading', delta: 2, bold: true },
  { id: 'body', label: 'Body', delta: 0, bold: false },
  { id: 'small', label: 'Small', delta: -2, bold: false },
] as const;

// ─── Rich text DOM parsing (editor DOM → styled runs) ────────────────────────

interface TextRun {
  kind: 'text';
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  color?: string;
  highlight?: string;
  fontCss?: string;
  sizePx?: number;
  link?: string;
  strike?: boolean;
  sub?: boolean;
  sup?: boolean;
}

interface ImageRun {
  kind: 'image';
  src: string;
  wPx: number;
  hPx: number;
}

type Run = TextRun | ImageRun;

interface RunStyle {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  color?: string;
  highlight?: string;
  fontCss?: string;
  sizePx?: number;
  link?: string;
  strike?: boolean;
  sub?: boolean;
  sup?: boolean;
}

const BLOCK_TAGS = new Set(['DIV', 'P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'PRE', 'UL', 'OL', 'LI', 'SECTION', 'ARTICLE', 'TABLE', 'TR']);

function parsePx(el: HTMLElement): number | undefined {
  const fs = el.style?.fontSize;
  if (!fs) return undefined;
  const m = fs.match(/^([\d.]+)px$/);
  return m ? Number(m[1]) : undefined;
}

function mergeStyle(el: HTMLElement, st: RunStyle): RunStyle {
  const next: RunStyle = { ...st };
  const tag = el.tagName;
  if (tag === 'B' || tag === 'STRONG') next.bold = true;
  const fw = el.style?.fontWeight;
  if (fw && (fw === 'bold' || Number(fw) >= 600)) next.bold = true;
  if (tag === 'I' || tag === 'EM') next.italic = true;
  if (el.style?.fontStyle === 'italic') next.italic = true;
  if (tag === 'U') next.underline = true;
  const td = el.style?.textDecorationLine || el.style?.textDecoration;
  if (td && td.includes('underline')) next.underline = true;
  // Same-to-same with PdfEditEngine: strikethrough (<del>/<s>/<strike>),
  // subscript (<sub>) and superscript (<sup>) inline tags.
  if (tag === 'DEL' || tag === 'S' || tag === 'STRIKE') next.strike = true;
  if (td && td.includes('line-through')) next.strike = true;
  if (tag === 'SUB') next.sub = true;
  if (el.style?.verticalAlign === 'sub') next.sub = true;
  if (tag === 'SUP') next.sup = true;
  if (el.style?.verticalAlign === 'super') next.sup = true;
  // Legacy <font color/face/size> tags (old editors paste these): resolved to
  // the same run style the modern toolbar controls produce.
  if (tag === 'FONT') {
    const fc = el.getAttribute('color');
    if (fc) next.color = cssColorToHex(fc, next.color ?? INK_COLOR);
    const face = el.getAttribute('face');
    if (face) next.fontCss = face;
    const sizeAttr = el.getAttribute('size');
    if (sizeAttr) {
      const legacy = parseLegacyFontSize(sizeAttr);
      if (legacy) next.sizePx = legacy;
    }
  }
  const color = el.style?.color;
  if (color && color !== 'inherit' && color !== 'currentcolor') next.color = cssColorToHex(color, next.color ?? INK_COLOR);
  const bg = el.style?.backgroundColor;
  if (bg) {
    const hex = cssColorToHex(bg, '');
    if (hex) next.highlight = hex;
  }
  if (tag === 'MARK') {
    const mbg = cssColorToHex(el.style?.backgroundColor ?? el.getAttribute('bgcolor'), '');
    if (mbg) next.highlight = mbg;
  }
  const fam = el.style?.fontFamily;
  if (fam) next.fontCss = fam;
  const px = parsePx(el);
  if (px) next.sizePx = px;
  if (tag === 'A') {
    const href = (el.getAttribute('href') ?? '').trim();
    // SAFE_LINK_SCHEME_RE — javascript:/data:/file: hrefs never become links.
    if (href && SAFE_LINK_SCHEME_RE.test(href)) { next.link = href; next.underline = true; }
  }
  return next;
}

function collectRuns(node: Node, st: RunStyle, out: Run[]): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const t = node.textContent ?? '';
    if (t.length > 0) out.push({ kind: 'text', text: t, ...st });
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const el = node as HTMLElement;
  if (el.tagName === 'BR') { out.push({ kind: 'text', text: '\n', ...st }); return; }
  if (el.tagName === 'IMG') {
    const img = el as HTMLImageElement;
    out.push({
      kind: 'image',
      src: img.getAttribute('src') ?? '',
      wPx: img.naturalWidth || img.clientWidth || 200,
      hPx: img.naturalHeight || img.clientHeight || 150,
    });
    return;
  }
  // Lists can be nested inside divs (the browser wraps them freely), so the
  // marker glyph is added here — wherever the list lives in the tree.
  if (el.tagName === 'UL' || el.tagName === 'OL') {
    let idx = 1;
    for (const li of Array.from(el.children)) {
      if (el.tagName === 'UL') out.push({ kind: 'text', text: '\u2022 ', ...st });
      else out.push({ kind: 'text', text: `${idx}. `, ...st });
      collectRuns(li, st, out);
      idx += 1;
    }
    return;
  }
  const next = mergeStyle(el, st);
  for (const c of Array.from(el.childNodes)) collectRuns(c, next, out);
}

function runsHaveContent(runs: Run[]): boolean {
  return runs.some((r) => (r.kind === 'image' && r.src) || (r.kind === 'text' && r.text.trim().length > 0));
}

type ParagraphAlign = 'left' | 'center' | 'right' | 'justify';

interface Paragraph {
  runs: Run[];
  align: ParagraphAlign;
}

const ALIGN_VALUES: ParagraphAlign[] = ['left', 'center', 'right', 'justify'];

/** Block-level text-align of an element, when it carries one the export honors. */
function blockAlign(el: HTMLElement): ParagraphAlign | null {
  const a = (el.style?.textAlign ?? '') as ParagraphAlign | '';
  return a && ALIGN_VALUES.includes(a) ? a : null;
}

/**
 * Walk the editor DOM into paragraphs of styled runs. Every block element is
 * a paragraph; <br> splits paragraphs; lists produce one paragraph per item;
 * images become image runs inside the flow; block text-align (Alignment
 * toolbar group) is carried per paragraph so the PDF draws it.
 */
function collectParagraphs(root: HTMLElement): Paragraph[] {
  const paras: Paragraph[] = [];
  const pushPara = (runs: Run[], align: ParagraphAlign = 'left') => {
    // Split runs on explicit newline markers (from <br> inside inline trees).
    let cur: Run[] = [];
    for (const r of runs) {
      if (r.kind === 'text' && r.text.includes('\n')) {
        const parts = r.text.split('\n');
        parts.forEach((p, i) => {
          if (i > 0) { paras.push({ runs: cur, align }); cur = []; }
          if (p.length > 0) cur.push({ ...r, text: p });
        });
      } else {
        cur.push(r);
      }
    }
    paras.push({ runs: cur, align });
  };
  const visit = (parent: Node, st: RunStyle) => {
    let buf: Run[] = [];
    const flush = () => {
      if (runsHaveContent(buf)) pushPara(buf);
      else paras.push({ runs: [], align: 'left' });
      buf = [];
    };
    for (const child of Array.from(parent.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        const t = child.textContent ?? '';
        if (t.length > 0) buf.push({ kind: 'text', text: t, ...st });
        continue;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) continue;
      const el = child as HTMLElement;
      if (el.tagName === 'BR') { flush(); continue; }
      if (BLOCK_TAGS.has(el.tagName)) {
        flush();
        const elAlign = blockAlign(el);
        if (el.tagName === 'UL' || el.tagName === 'OL') {
          // List items become plain paragraphs with a real marker glyph so the
          // PDF shows the bullets exactly like the editor does.
          let idx = 1;
          for (const li of Array.from(el.children)) {
            const runs: Run[] = [];
            const marker = el.tagName === 'UL' ? '\u2022 ' : `${idx}. `;
            runs.push({ kind: 'text', text: marker, ...st });
            collectRuns(li, st, runs);
            pushPara(runs, elAlign ?? 'left');
            idx += 1;
          }
        } else {
          const runs: Run[] = [];
          collectRuns(el, st, runs);
          pushPara(runs, elAlign ?? 'left');
        }
      } else {
        collectRuns(el, st, buf);
      }
    }
    flush();
  };
  visit(root, { bold: false, italic: false, underline: false });
  return paras;
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function TextToPdfClient() {
  const [docText, setDocText] = useState('');
  const [txtName, setTxtName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [hasResult, setHasResult] = useState(false);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultSize, setResultSize] = useState(0);
  const [resultPages, setResultPages] = useState(0);
  const [fileName, setFileName] = useState('text-to-pdf');
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Same-to-same editor hand-off: when set, the generated document opens in
  // the shared PdfEditEngine (identical experience to /pdf-edit).
  const [engineFile, setEngineFile] = useState<File | null>(null);

  // Settings
  const [pageSize, setPageSize] = useState<PageSize>('a4');
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [font, setFont] = useState<FontKey>('helvetica');
  const [fontSize, setFontSize] = useState(11);
  const [marginKey, setMarginKey] = useState<MarginKey>('normal');
  const [spacingKey, setSpacingKey] = useState<SpacingKey>('one');
  const [addPageNumbers, setAddPageNumbers] = useState(false);
  const [addTitle, setAddTitle] = useState(false);
  const [title, setTitle] = useState('');

  const hasInput = docText.trim().length > 0;

  // Persistent editor HTML — survives landing ↔ workspace view switches.
  const htmlRef = useRef('');
  const editorRef = useRef<HTMLDivElement | null>(null);
  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const txtInputRef = useRef<HTMLInputElement>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);

  // ─── Result reset ─────────────────────────────────────────────────────────
  const resetResult = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    setResultPages(0);
    setProgress(0);
  }, []);
  const resetResultRef = useRef(resetResult);
  useEffect(() => { resetResultRef.current = resetResult; }, [resetResult]);

  // ─── Editor wiring ────────────────────────────────────────────────────────
  // Bumped on every editor mutation (typing AND formatting). docText is plain
  // text, so Bold/Italic/color/highlight changes never alter it — without this
  // tick the debounced preview kept showing the stale, unformatted page.
  const [htmlTick, setHtmlTick] = useState(0);
  const syncFromEditor = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    htmlRef.current = el.innerHTML;
    // innerText reflects the real visible text (Word-like stats + gating)
    setDocText(el.innerText);
    setHtmlTick((t) => t + 1);
  }, []);

  const handleEditorInput = useCallback(() => {
    syncFromEditor();
    resetResultRef.current();
  }, [syncFromEditor]);

  const focusEditor = useCallback((caretEnd = true) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    if (caretEnd) {
      try {
        const sel = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        sel?.removeAllRanges();
        sel?.addRange(range);
      } catch { /* ignore */ }
    }
  }, []);

  const exec = useCallback((cmd: string, value?: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    try {
      document.execCommand('styleWithCSS', false, 'true');
      document.execCommand(cmd, false, value);
    } catch { /* ignore unsupported commands */ }
    syncFromEditor();
    resetResultRef.current();
  }, [syncFromEditor]);

  // Word-style Title/Heading presets: wrap the selected text in a span with
  // the preset's size + weight so it exports exactly as displayed.
  const applyStylePreset = useCallback((deltaPt: number, bold: boolean) => {
    const el = editorRef.current;
    if (!el) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
      setError('Select the text first, then pick a style.');
      return;
    }
    const range = sel.getRangeAt(0);
    if (!el.contains(range.commonAncestorContainer)) return;
    const sizePx = Math.max(6, (fontSize + deltaPt) * EDITOR_PX_PER_PT);
    const frag = range.extractContents();
    const span = document.createElement('span');
    span.style.fontSize = `${sizePx}px`;
    if (bold) span.style.fontWeight = '700';
    span.appendChild(frag);
    range.insertNode(span);
    try {
      const r2 = document.createRange();
      r2.selectNodeContents(span);
      sel.removeAllRanges();
      sel.addRange(r2);
    } catch { /* ignore */ }
    syncFromEditor();
    resetResultRef.current();
  }, [fontSize, syncFromEditor]);

  // Clickable links (same flow as the PDF Edit tool): selection → clipboard →
  // prompt, then the selection becomes a real <a> that exports as a URI link.
  const applyLinkToSelection = useCallback(async () => {
    const el = editorRef.current;
    if (!el) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
      setError('Select the text first, then tap Link.');
      return;
    }
    const range = sel.getRangeAt(0);
    if (!el.contains(range.commonAncestorContainer)) return;
    let url: string | null = null;
    const picked = sel.toString().trim();
    if (looksLikeUrl(picked)) url = normalizeUrl(picked);
    if (!url) {
      try {
        const clip = await navigator.clipboard?.readText?.();
        if (clip && looksLikeUrl(clip)) url = normalizeUrl(clip);
      } catch { /* clipboard blocked → fall through to the prompt */ }
    }
    if (!url) {
      const answer = window.prompt('Paste the link for this text (e.g. https://example.com):', 'https://');
      if (answer === null) return;
      const raw = answer.trim();
      // SAFE_LINK_SCHEME_RE — reject unsafe schemes BEFORE normalization:
      // javascript:, data:, file: (any scheme outside the allow-list) never
      // becomes a link, in the DOM or in the PDF /URI annotation.
      if (/^[a-z][a-z0-9+.-]*:/i.test(raw) && !SAFE_LINK_SCHEME_RE.test(raw)) {
        setError('Only http(s), mailto: and tel: links are allowed.');
        return;
      }
      url = normalizeUrl(raw);
    }
    if (!url || !SAFE_LINK_SCHEME_RE.test(url)) {
      setError('Only http(s), mailto: and tel: links are allowed.');
      return;
    }
    const frag = range.extractContents();
    const a = document.createElement('a');
    a.href = url;
    a.style.textDecoration = 'underline';
    a.appendChild(frag);
    range.insertNode(a);
    syncFromEditor();
    resetResultRef.current();
  }, [syncFromEditor]);

  // ─── Font size −/+ & numeric input (Word-style) ────────────────────────
  // Applies to the SELECTED text as a span (exports exactly as displayed);
  // with no selection it becomes the document default size.
  const lastSelSizeRef = useRef<number | null>(null);
  const applyFontSizeToSelection = useCallback((pt: number) => {
    const v = Math.max(6, Math.min(96, Math.round(pt)));
    lastSelSizeRef.current = v;
    const el = editorRef.current;
    const sel = window.getSelection();
    if (!el || !sel || sel.rangeCount === 0 || sel.isCollapsed || !el.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      setFontSize(v);
      resetResult();
      return;
    }
    const range = sel.getRangeAt(0);
    const sizePx = Math.max(6, v * EDITOR_PX_PER_PT);
    const frag = range.extractContents();
    const span = document.createElement('span');
    span.style.fontSize = `${sizePx}px`;
    span.appendChild(frag);
    range.insertNode(span);
    try {
      const r2 = document.createRange();
      r2.selectNodeContents(span);
      sel.removeAllRanges();
      sel.addRange(r2);
    } catch { /* ignore */ }
    syncFromEditor();
    resetResult();
  }, [resetResult, syncFromEditor]);

  // ─── Strikethrough / Subscript / Superscript (More-Text parity) ────────
  const selectionStrike = useCallback(() => {
    if (!toggleInlineWrap('del')) {
      setError('Select the text first, then tap Strikethrough.');
      return;
    }
    syncFromEditor();
    resetResultRef.current();
  }, [syncFromEditor]);
  const selectionScript = useCallback((kind: 'sub' | 'sup') => {
    if (!toggleInlineWrap(kind)) {
      setError(`Select the text first, then tap ${kind === 'sub' ? 'Subscript' : 'Superscript'}.`);
      return;
    }
    syncFromEditor();
    resetResultRef.current();
  }, [syncFromEditor]);

  // ─── Insert Date / Equation (Insert-menu parity) ───────────────────────
  const insertCurrentDate = useCallback(() => {
    exec('insertText', new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }));
  }, [exec]);
  const [eqOpen, setEqOpen] = useState(false);
  const [eqText, setEqText] = useState('');
  const insertEquationText = useCallback(() => {
    const formatted = formatEquation(eqText);
    if (!formatted.trim()) return;
    exec('insertText', formatted);
    setEqText('');
    setEqOpen(false);
  }, [eqText, exec]);

  // ─── Result reset moved above (resetResultRef) ───

  // Instant drawer response: flip the drawer DOM synchronously in the tap frame.
  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'block';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'inline-flex';
    setSettingsOpen(true);
  };
  const closeSettingsNow = useCallback(() => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'none';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'none';
    setSettingsOpen(false);
  }, []);

  // Auto-close the mobile settings drawer whenever the workspace leaves the input state
  useEffect(() => {
    if (!hasInput || hasResult) {
      if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
      if (backdropRef.current) backdropRef.current.style.display = 'none';
      if (closeBtnRef.current) closeBtnRef.current.style.display = 'none';
      setSettingsOpen(false);
    }
  }, [hasInput, hasResult]);

  useEffect(() => {
    return () => {
      if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(resultUrlRef.current);
      }
      if (previewUrlRef.current) { URL.revokeObjectURL(previewUrlRef.current); previewUrlRef.current = null; }
    };
  }, []);

  // ─── Live stats (characters, words, estimated pages) ───────────────────────
  const stats = useMemo(() => {
    const characters = docText.length;
    const words = docText.trim() ? docText.trim().split(/\s+/).filter(Boolean).length : 0;
    let estPages = 0;
    if (docText.trim()) {
      const size = PAGE_SIZES[pageSize];
      let pw = size.w;
      let ph = size.h;
      if (orientation === 'landscape') { const t = pw; pw = ph; ph = t; }
      const margin = MARGIN_PT[marginKey];
      const lineHeight = fontSize * 1.2 * SPACING[spacingKey];
      const titleBlock = addTitle && title.trim() ? (fontSize + 6) * 1.25 * 2 : 0;
      const usableW = pw - margin * 2;
      const usableH = ph - margin * 2 - titleBlock;
      const charW = font === 'courier' ? fontSize * 0.6 : fontSize * 0.5;
      const charsPerLine = Math.max(8, Math.floor(usableW / charW));
      const linesPerPage = Math.max(1, Math.floor(usableH / lineHeight));
      let totalLines = 0;
      for (const para of docText.split('\n')) {
        const p = para.trim();
        if (!p) totalLines += 1;
        else totalLines += Math.max(1, Math.ceil(p.length / charsPerLine));
      }
      estPages = Math.max(1, Math.ceil(totalLines / linesPerPage));
    }
    // Reading time at ~200 words per minute (Word-style readability stat).
    const readMin = Math.max(1, Math.round(words / 200));
    return { characters, words, estPages, readMin };
  }, [docText, pageSize, orientation, font, fontSize, marginKey, spacingKey, addTitle, title]);

  // ─── Find & Replace (over the editor's text nodes) ─────────────────────────
  const findInputRef = useRef<HTMLInputElement | null>(null);
  const [findOpen, setFindOpen] = useState(false);
  const [findStr, setFindStr] = useState('');
  const [replStr, setReplStr] = useState('');

  const findCount = useMemo(() => {
    if (!findStr || !docText) return 0;
    let count = 0;
    let idx = docText.toLowerCase().indexOf(findStr.toLowerCase());
    while (idx !== -1) { count += 1; idx = docText.toLowerCase().indexOf(findStr.toLowerCase(), idx + Math.max(1, findStr.length)); }
    return count;
  }, [docText, findStr]);

  const replaceMatches = useCallback((all: boolean) => {
    const el = editorRef.current;
    if (!el || !findStr) return;
    const needle = findStr.toLowerCase();
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let replaced = 0;
    const nodes: Text[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    for (const node of nodes) {
      const data = node.data ?? '';
      const lower = data.toLowerCase();
      let idx = lower.indexOf(needle);
      if (idx === -1) continue;
      if (!all) {
        node.data = data.slice(0, idx) + replStr + data.slice(idx + findStr.length);
        replaced += 1;
        break;
      }
      let out = '';
      let pos = 0;
      while (idx !== -1) {
        out += data.slice(pos, idx) + replStr;
        pos = idx + findStr.length;
        idx = lower.indexOf(needle, pos);
      }
      out += data.slice(pos);
      node.data = out;
      replaced += 1;
    }
    if (replaced > 0) { syncFromEditor(); resetResultRef.current(); }
  }, [findStr, replStr, syncFromEditor]);

  // ─── Paste from clipboard / .txt upload ───────────────────────────────────
  const insertTextIntoEditor = useCallback((plain: string) => {
    const el = editorRef.current;
    if (!el) return;
    // Unicode parity: no WinAnsi collapse here — non-WinAnsi characters are
    // drawn with the DejaVu Sans fallback at export time (buildPdf pipeline).
    const html = plain.replace(/\r\n?/g, '\n')
      .split('\n')
      .map((line) => (line ? `<div>${escapeHtml(line)}</div>` : '<div><br></div>'))
      .join('');
    el.insertAdjacentHTML(el.innerHTML.trim().length > 0 ? 'beforeend' : 'afterbegin', html);
    syncFromEditor();
    resetResultRef.current();
  }, [syncFromEditor]);

  const handlePasteFromClipboard = useCallback(async () => {
    setError(null);
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip) {
        setError('Clipboard empty — copy text first.');
        return;
      }
      insertTextIntoEditor(clip);
      focusEditor(true);
    } catch {
      setError('Clipboard blocked — paste with Ctrl/Cmd+V.');
    }
  }, [insertTextIntoEditor, focusEditor]);

  const handleDocFile = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const ext = (file.name.match(/\.([a-z0-9]+)$/i)?.[1] ?? '').toLowerCase();
    const ok = ['txt', 'md', 'markdown', 'html', 'htm'].includes(ext) || file.type === 'text/plain' || file.type === '';
    if (!ok) {
      setError('Please pick a .txt, .md or .html file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('File over 5 MB — split it first.');
      return;
    }
    try {
      const content = await file.text();
      if (editorRef.current) editorRef.current.innerHTML = '';
      htmlRef.current = '';
      let html: string;
      if (ext === 'html' || ext === 'htm') {
        // Strict sanitizer pass — the exact same profile as clipboard HTML.
        html = sanitizeExternalHtml(content);
      } else if (ext === 'md' || ext === 'markdown') {
        html = markdownToHtml(content);
      } else {
        html = content
          .replace(/\r\n?/g, '\n')
          .split('\n')
          .map((line) => (line ? `<div>${escapeHtml(line)}</div>` : '<div><br></div>'))
          .join('');
      }
      const el = editorRef.current;
      if (el && html) el.insertAdjacentHTML('beforeend', html);
      syncFromEditor();
      resetResultRef.current();
      setTxtName(file.name);
      setError(null);
    } catch {
      setError('Could not read file — use plain .txt, .md or .html.');
    }
  }, [syncFromEditor]);

  // ─── Image insert at caret ────────────────────────────────────────────────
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
      const el = editorRef.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      const sel = window.getSelection();
      const img = document.createElement('img');
      img.src = norm.dataUrl;
      img.style.maxWidth = '100%';
      if (sel && sel.rangeCount > 0 && el.contains(sel.getRangeAt(0).commonAncestorContainer)) {
        const range = sel.getRangeAt(0);
        range.deleteContents();
        range.insertNode(img);
        const after = document.createRange();
        after.setStartAfter(img);
        after.collapse(true);
        sel.removeAllRanges();
        sel.addRange(after);
      } else {
        el.appendChild(img);
      }
      syncFromEditor();
      resetResultRef.current();
    })();
  }, [syncFromEditor]);

  // ─── Clear / reset ────────────────────────────────────────────────────────
  const clearEditor = useCallback(() => {
    if (editorRef.current) editorRef.current.innerHTML = '';
    htmlRef.current = '';
    setDocText('');
    setTxtName(null);
    setError(null);
    resetResult();
  }, [resetResult]);

  // ─── Engine: rich DOM → wrapped lines → drawn PDF ─────────────────────────
  // Fonts come from the SHARED catalog (@/lib/pdf-fonts) — same-to-same with
  // PDF Edit: standard fonts resolve through getStandardFontEnum (true bold /
  // italic variants) and premium fonts are fetched from /fonts and embedded
  // via @pdf-lib/fontkit with subsetting.

  const buildPdfBytes = useCallback(async (): Promise<{ bytes: Uint8Array; pages: number }> => {
    const el = editorRef.current;
    if (!el) throw new Error('The editor is not ready yet — try again.');
    const { PDFDocument, StandardFonts, rgb, PDFName, PDFArray, PDFString } = await import('pdf-lib');

    const size = PAGE_SIZES[pageSize];
    let pw = size.w;
    let ph = size.h;
    if (orientation === 'landscape') { const t = pw; pw = ph; ph = t; }
    const margin = MARGIN_PT[marginKey];
    const lineHeight = fontSize * 1.2 * SPACING[spacingKey];
    const usableW = pw - margin * 2;
    const usableH = ph - margin * 2;

    const doc = await PDFDocument.create();
    // Same-to-same with PdfEditEngine: fontkit is registered once so every
    // custom TTF (premium fonts AND the DejaVu Sans Unicode fallback) embeds
    // with subsetting.
    const fontkit = (await import('@pdf-lib/fontkit')).default;
    doc.registerFontkit(fontkit);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- pdf-lib font union type
    const fontCache = new Map<string, any>();
    const getFont = async (family: FontKey, bold: boolean, ital: boolean) => {
      const key = `${family}|${bold ? 1 : 0}|${ital ? 1 : 0}`;
      let f = fontCache.get(key);
      if (f) return f;
      const def = getFontById(family);
      const stdEnum = getStandardFontEnum(def, bold, ital);
      if (stdEnum) {
        // Standard font with true bold/italic variant (pdf-lib built-in).
        f = await doc.embedFont(StandardFonts[stdEnum as keyof typeof StandardFonts]);
      } else if (def.ttfFile) {
        // Premium font — embed the bundled TTF via fetchCustomTtf + fontkit
        // (subset keeps files small). Same pipeline as PDF Edit.
        const buf = await fetchCustomTtf(def.ttfFile);
        f = await doc.embedFont(buf, { subset: true });
      } else {
        f = await doc.embedFont(StandardFonts.Helvetica);
      }
      fontCache.set(key, f);
      return f;
    };
    // Prompt B — Unicode fallback font (bundled DejaVu Sans): bullet symbols
    // (✓ ➔ ▪ ◦), math (√ ∑ π ≤ ≥ ≠ ∞), arrows and regional scripts (Hindi/
    // Assamese/Bengali) crash Standard-font WinAnsi encoding. Runs containing
    // any non-WinAnsi character are drawn/measured with this embedded font —
    // zero "?" replacement, zero "WinAnsi cannot encode" errors. Lazy: saves
    // without exotic characters never fetch or embed the fallback.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- pdf-lib PDFFont is loosely typed across versions
    let unicodeFontPromise: Promise<any> | null = null;
    const getUnicodeFont = async () => {
      if (!unicodeFontPromise) {
        unicodeFontPromise = (async () => {
          try {
            const buf = await fetchCustomTtf('DejaVuSans.ttf');
            return await doc.embedFont(buf, { subset: true });
          } catch {
            return null;
          }
        })();
      }
      return unicodeFontPromise;
    };
    const needsUni = (t: string): boolean => sanitizeWinAnsi(t) !== t;
    // Map a computed/execCommand CSS font-family back to a shared-catalog id:
    // the run's primary family token is compared against the normalized primary
    // CSS family of every PDF_FONTS entry (fontPrimaryCss(f.id)) so mixed
    // inline fonts — a Playfair Display heading inside an Inter body — each
    // embed their own TTF exactly like PDF Edit does. Generic class fallbacks
    // (mono/serif) come last.
    const cssToFamily = (css?: string): FontKey => {
      if (!css) return font;
      const norm = (s: string) => s.toLowerCase().replace(/['"]/g, '').trim();
      const runPrimary = norm(css.split(',')[0]);
      if (runPrimary) {
        for (const def of PDF_FONTS) {
          if (norm(def.cssFamily.split(',')[0]) === runPrimary) return def.id;
        }
        for (const def of PDF_FONTS) {
          const defPrimary = norm(def.cssFamily.split(',')[0]);
          if (defPrimary && runPrimary.includes(defPrimary)) return def.id;
        }
      }
      const s = css.toLowerCase();
      if (s.includes('mono')) return 'courier';
      if (s.includes('serif')) return 'times';
      return font;
    };

    // Clickable link annotation over a drawn run (never breaks the save).
    const addLinkAnnot = (p: typeof page, rect: [number, number, number, number], url: string) => {
      try {
        // AUDIT A5.1 — same sink-side scheme allow-list as PdfEditEngine
        // (SAFE_LINK_SCHEME_RE): never write javascript:/data:/file: URI
        // annotations into the saved PDF.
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
        let annots = p.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
        if (!annots) {
          annots = doc.context.obj([]);
          p.node.set(PDFName.of('Annots'), annots);
        }
        annots.push(ref);
      } catch { /* ignore annotation failures */ }
    };

    const paras = collectParagraphs(el);

    let page = doc.addPage([pw, ph]);
    let y = ph - margin - fontSize * 0.8; // first baseline
    const minY = margin;
    const newPage = () => {
      page = doc.addPage([pw, ph]);
      y = ph - margin - fontSize * 0.8;
    };
    const ensureSpace = (needed: number) => {
      if (y - needed < minY) newPage();
    };

    // Optional title block on the first page (bold, centered, up to 3 lines).
    if (addTitle && title.trim()) {
      const titleSize = Math.min(32, fontSize + 6);
      // Unicode parity: a title containing non-WinAnsi characters is measured
      // and drawn with the DejaVu Sans fallback instead of collapsing to "?".
      const uniTitle = needsUni(title.trim());
      const boldFont = (uniTitle ? await getUnicodeFont() : null) ?? await getFont(font, true, false);
      const tLines: string[] = [];
      const rawTitle = uniTitle
        ? title.trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u200B-\u200F\u2028\u2029\uFEFF]/g, '')
        : sanitizeWinAnsi(title.trim());
      let line = '';
      for (const word of rawTitle.split(/\s+/).filter(Boolean)) {
        const candidate = line ? line + ' ' + word : word;
        if (boldFont.widthOfTextAtSize(candidate, titleSize) <= usableW) { line = candidate; continue; }
        if (line) tLines.push(line);
        line = word;
      }
      if (line) tLines.push(line);
      for (const tl of tLines.slice(0, 3)) {
        const w = boldFont.widthOfTextAtSize(tl, titleSize);
        page.drawText(tl, { x: (pw - w) / 2, y, size: titleSize, font: boldFont, color: rgb(0.09, 0.09, 0.11) });
        y -= titleSize * 1.25;
      }
      y -= titleSize * 0.6; // gap under the title
    }

    const hexRgb = (hex: string) => {
      const m = hex.replace('#', '');
      const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
      const num = parseInt(full, 16);
      return rgb(((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255);
    };

    interface Part {
      text: string;
      family: FontKey;
      fontSource: 'standard' | 'custom';
      bold: boolean;
      ital: boolean;
      size: number;
      color: string;
      highlight?: string;
      underline: boolean;
      strike?: boolean;
      sub?: boolean;
      sup?: boolean;
      uni?: boolean;
      link?: string;
      width: number;
    }
    type DrawLine = { parts: Part[]; width: number };

    const drawLine = async (line: DrawLine, align: ParagraphAlign = 'left', justify = false) => {
      ensureSpace(lineHeight);
      // Word-style justify: stretch the leftover width between the parts of a
      // non-final line (engine parity).
      const justifyExtra = align === 'justify' && justify && line.parts.length > 1
        ? Math.max(0, (usableW - line.width) / (line.parts.length - 1))
        : 0;
      let x = align === 'center'
        ? margin + (usableW - line.width) / 2
        : align === 'right'
          ? margin + usableW - line.width
          : margin; // left + justify both start at the left edge
      for (let pi = 0; pi < line.parts.length; pi++) {
        const part = line.parts[pi];
        // Unicode parity: runs containing non-WinAnsi characters draw with the
        // embedded DejaVu Sans fallback (engine getUnicodeFont pipeline).
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- pdf-lib font union
        let f: any = null;
        if (part.uni) f = await getUnicodeFont();
        if (!f) f = await getFont(part.family, part.bold, part.ital);
        // Sub/sup runs render at 0.75× size with a vertical offset (engine
        // parity — part.size is already the effective 0.75× size).
        const runBaseY = y + (part.sup ? part.size * 0.44 : part.sub ? -part.size * 0.2 : 0);
        if (part.highlight) {
          page.drawRectangle({
            x,
            y: runBaseY - part.size * 0.22,
            width: Math.max(1, part.width),
            height: part.size * 1.06,
            color: hexRgb(part.highlight),
            opacity: 1,
          });
        }
        page.drawText(part.text, { x, y: runBaseY, size: part.size, font: f, color: hexRgb(part.color) });
        if (part.strike) {
          // Strikethrough: a crisp line through the text midpoint.
          page.drawRectangle({
            x,
            y: runBaseY - part.size * 0.28,
            width: Math.max(1, part.width),
            height: Math.max(0.5, part.size * 0.05),
            color: hexRgb(part.color),
          });
        }
        if (part.underline) {
          page.drawRectangle({
            x,
            y: runBaseY - part.size * 0.18,
            width: Math.max(1, part.width),
            height: Math.max(0.5, part.size * 0.055),
            color: hexRgb(part.color),
          });
        }
        if (part.link) {
          addLinkAnnot(page, [x, runBaseY - part.size * 0.25, x + Math.max(1, part.width), runBaseY + part.size * 0.85], part.link);
        }
        x += part.width;
        if (justifyExtra > 0 && pi < line.parts.length - 1) x += justifyExtra;
      }
      y -= lineHeight;
    };

    for (const para of paras) {
      const runs = para.runs;
      const paraAlign: ParagraphAlign = para.align ?? 'left';
      if (!runsHaveContent(runs)) {
        ensureSpace(lineHeight);
        y -= lineHeight;
        continue;
      }
      let line: DrawLine = { parts: [], width: 0 };
      // Word-style justify, streaming-friendly: every line except the LAST one
      // of the paragraph is stretched to the full width. The completed line is
      // held as `pending` and drawn (justified) when the NEXT line flushes;
      // the final flush draws it without justification.
      let pending: DrawLine | null = null;
      const drawPending = async (justify: boolean) => {
        if (pending) {
          await drawLine(pending, paraAlign, justify);
          pending = null;
        }
      };
      const flushLine = async (final = false) => {
        if (line.parts.length === 0) {
          if (final) await drawPending(false);
          return;
        }
        await drawPending(true);
        if (final) {
          await drawLine(line, paraAlign, false);
          line = { parts: [], width: 0 };
        } else {
          pending = line;
          line = { parts: [], width: 0 };
        }
      };

      for (const run of runs) {
        if (run.kind === 'image') {
          if (!run.src) continue;
          await flushLine();
          // CSS px → pt at 96dpi, fit width, cap height, page-break if needed.
          let wpt = run.wPx * 0.75;
          let hpt = run.hPx * 0.75;
          const scaleW = Math.min(1, usableW / Math.max(1, wpt));
          wpt *= scaleW; hpt *= scaleW;
          const maxH = usableH * 0.8;
          if (hpt > maxH) { const s = maxH / hpt; wpt *= s; hpt *= s; }
          ensureSpace(hpt);
          try {
            const isPng = run.src.startsWith('data:image/png');
            // eslint-disable-next-line @typescript-eslint/no-explicit-any -- pdf-lib image union
            const img: any = isPng ? await doc.embedPng(run.src) : await doc.embedJpg(run.src);
            page.drawImage(img, { x: margin, y: y - hpt, width: wpt, height: hpt });
            y -= hpt + lineHeight * 0.35;
          } catch {
            // Unreadable image — skip it rather than fail the whole PDF.
          }
          continue;
        }
        if (!run.text) continue;
        const family = cssToFamily(run.fontCss);
        const size = run.sizePx ? Math.max(6, Math.min(96, Math.round((run.sizePx / EDITOR_PX_PER_PT) * 10) / 10)) : fontSize;
        const subSup = run.sub || run.sup;
        // Sub/sup render at 0.75× — measurement and drawing share ONE effective
        // size so wrap metrics and painted glyphs agree (engine parity).
        const effSize = subSup ? Math.max(4, Math.round(size * 0.75 * 10) / 10) : size;
        const runStyle = { family, fontSource: getFontById(family).source, bold: run.bold, ital: run.italic, size: effSize, color: run.color ?? INK_COLOR, highlight: run.highlight, underline: run.underline, strike: !!run.strike, sub: !!run.sub, sup: !!run.sup, link: run.link };
        // Tokenize into words + whitespace, keeping styles attached.
        const tokens = run.text.split(/(\s+)/).filter((t) => t.length > 0);
        for (const token of tokens) {
          // Unicode parity: standard fonts only draw WinAnsi. Tokens containing
          // ANY non-WinAnsi character (bullets ✓ ➔ ▪ ◦, math √ ∑ π ≤ ≥ ≠ ∞,
          // arrows, Hindi/Assamese/Bengali scripts) are drawn/measured with the
          // embedded DejaVu Sans fallback instead of collapsing to "?" — the
          // exact engine resolveRunFont pipeline.
          const raw = token.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u200B-\u200F\u2028\u2029\uFEFF]/g, '');
          if (!raw) continue;
          const uni = needsUni(raw);
          let clean = raw;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any -- pdf-lib font union
          let f: any = null;
          if (uni) f = await getUnicodeFont();
          if (uni && !f) clean = sanitizeWinAnsi(raw); // fallback unavailable — last resort
          if (!clean) continue;
          if (!f) f = await getFont(runStyle.family, runStyle.bold, runStyle.ital);
          const isSpace = /^\s+$/.test(clean);
          let width = 0;
          try { width = f.widthOfTextAtSize(clean, runStyle.size); } catch { width = clean.length * runStyle.size * 0.5; }
          if (isSpace && line.parts.length === 0) continue; // no leading space
          if (line.width + width > usableW && line.parts.length > 0 && !isSpace) {
            await flushLine();
          }
          // Hard-split tokens wider than the whole line (long URLs).
          if (!isSpace && width > usableW) {
            let chunk = '';
            for (const ch of clean) {
              const next = chunk + ch;
              let w2 = 0;
              try { w2 = f.widthOfTextAtSize(next, runStyle.size); } catch { w2 = next.length * runStyle.size * 0.5; }
              if (chunk && w2 > usableW) {
                let wc = 0;
                try { wc = f.widthOfTextAtSize(chunk, runStyle.size); } catch { wc = chunk.length * runStyle.size * 0.5; }
                line.parts.push({ text: chunk, ...runStyle, uni, width: wc });
                await flushLine();
                chunk = ch;
              } else {
                chunk = next;
              }
            }
            if (chunk) {
              let wc = 0;
              try { wc = f.widthOfTextAtSize(chunk, runStyle.size); } catch { wc = chunk.length * runStyle.size * 0.5; }
              line.parts.push({ text: chunk, ...runStyle, uni, width: wc });
              line.width += wc;
            }
            continue;
          }
          line.parts.push({ text: clean, ...runStyle, uni, width });
          line.width += width;
        }
      }
      await flushLine(true);
    }

    // Optional page numbers, bottom center of every page.
    if (addPageNumbers) {
      const pages = doc.getPages();
      const numSize = Math.max(8, Math.min(10, fontSize - 2));
      const numFont = await getFont(font, false, false);
      pages.forEach((p, idx) => {
        const label = String(idx + 1);
        const w = numFont.widthOfTextAtSize(label, numSize);
        p.drawText(label, {
          x: (pw - w) / 2,
          y: Math.max(12, margin / 2 - numSize / 2),
          size: numSize,
          font: numFont,
          color: rgb(0.45, 0.45, 0.5),
        });
      });
    }

    const outBytes = await doc.save();
    return { bytes: new Uint8Array(outBytes), pages: doc.getPageCount() };
  }, [pageSize, orientation, font, fontSize, marginKey, spacingKey, addPageNumbers, addTitle, title]);

  const handleCreate = useCallback(async () => {
    if (!docText.trim()) return;
    if (docText.length > 400000) {
      setError('Over 400,000 characters — split into smaller parts.');
      return;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    try {
      setProgress(40);
      const { bytes } = await buildPdfBytes();
      setProgress(90);
      // Same-to-same with Edit PDF: hand the generated document to the shared
      // PdfEditEngine — the full editor opens on it (ribbon, notepad blocks,
      // images, undo, thumb rail, settings sidebar, Save PDF pipeline).
      const safe = sanitizePdfFileName(fileName);
      const f = new File([bytes as unknown as BlobPart], `${safe}.pdf`, { type: 'application/pdf' });
      setEngineFile(f);
      closeSettingsNow();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong — try less text.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
    }
  }, [docText, buildPdfBytes, fileName, closeSettingsNow]);

  // Direct Download PDF — builds the exact same document as "Create PDF" but
  // skips the editor hand-off and downloads immediately (sanitized name).
  const [isDirectDownloading, setIsDirectDownloading] = useState(false);
  const handleDirectDownload = useCallback(async () => {
    if (!docText.trim()) return;
    if (docText.length > 400000) {
      setError('Over 400,000 characters — split into smaller parts.');
      return;
    }
    setError(null);
    setIsDirectDownloading(true);
    try {
      const { bytes } = await buildPdfBytes();
      const blob = new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      resultUrlRef.current = url;
      const a = document.createElement('a');
      a.href = url;
      a.download = `${sanitizePdfFileName(fileName)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => {
        if (resultUrlRef.current === url) {
          URL.revokeObjectURL(url);
          resultUrlRef.current = null;
        }
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong — try less text.');
    } finally {
      setIsDirectDownloading(false);
    }
  }, [docText, buildPdfBytes, fileName]);

  // ─── Debounced live preview: rebuild the PDF as text/settings change ───────
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [isPreviewBuilding, setIsPreviewBuilding] = useState(false);
  const previewUrlRef = useRef<string | null>(null);
  const previewSeqRef = useRef(0);
  useEffect(() => {
    if (!hasInput || !docText.trim() || docText.length > 200000 || hasResult || engineFile) {
      setPreviewFile(null);
      return;
    }
    const seq = ++previewSeqRef.current;
    void htmlTick; // formatting-only changes bump this — plain docText does not
    setIsPreviewBuilding(true);
    const timer = setTimeout(async () => {
      try {
        const { bytes } = await buildPdfBytes();
        if (seq !== previewSeqRef.current) return; // stale build — drop it
        if (previewUrlRef.current) { URL.revokeObjectURL(previewUrlRef.current); previewUrlRef.current = null; }
        const url = URL.createObjectURL(new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }));
        previewUrlRef.current = url;
        const f = new File([bytes as unknown as BlobPart], 'text-to-pdf-preview.pdf', { type: 'application/pdf' });
        if (seq !== previewSeqRef.current) { URL.revokeObjectURL(url); return; }
        setPreviewFile(f);
      } catch {
        if (seq === previewSeqRef.current) setPreviewFile(null);
      } finally {
        if (seq === previewSeqRef.current) setIsPreviewBuilding(false);
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [hasInput, docText, htmlTick, hasResult, buildPdfBytes, engineFile]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (!resultBytes) return;
    const safe = sanitizePdfFileName(fileName);
    const blob = new Blob([resultBytes as unknown as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = safe + '.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      if (resultUrlRef.current === url) {
        URL.revokeObjectURL(url);
        resultUrlRef.current = null;
      }
    }, 1500);
  }, [resultBytes, fileName]);

  const handleReset = useCallback(() => {
    resetResult();
    clearEditor();
    setTitle('');
    setError(null);
  }, [resetResult, clearEditor]);

  const handleBackToWorkspace = useCallback(() => {
    resetResult();
    setError(null);
  }, [resetResult]);

  // When the first characters flip the landing → workspace switch, the editor
  // DOM is replaced. Keep the user typing: focus the new editor at the end
  // (same gesture chain on desktop; a single tap resumes on mobile).
  const prevHasInputRef = useRef(false);
  useEffect(() => {
    if (hasInput && !prevHasInputRef.current) {
      const raf = requestAnimationFrame(() => focusEditor(true));
      return () => cancelAnimationFrame(raf);
    }
    prevHasInputRef.current = hasInput;
  }, [hasInput, focusEditor]);
  useEffect(() => { prevHasInputRef.current = hasInput; }, [hasInput]);

  // ─── The rich editor node (shared by landing card + workspace pane) ────────
  const editorStyle: React.CSSProperties = {
    fontFamily: getFontById(font).cssFamily,
    fontSize: `${fontSize * EDITOR_PX_PER_PT}px`,
    lineHeight: 1.2 * SPACING[spacingKey],
    color: INK_COLOR,
  };
  const editorBoxClass = 'w-full min-h-[300px] max-h-[440px] overflow-y-auto rounded-lg border border-border/60 bg-white text-foreground px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary rich-editor';

  // Inline ref: seeds the editor DOM only on mount. The div is a stable
  // element across settings re-renders — changing font/size never remounts
  // it, so the caret and focus always survive. STABLE callback (a fresh
  // arrow per render made React detach/reattach the node every keystroke,
  // which could blank the preview with "editor is not ready yet").
  const editorRefCb = useCallback((node: HTMLDivElement | null) => {
    editorRef.current = node;
    if (node && node.dataset.seeded !== '1') {
      node.innerHTML = htmlRef.current;
      node.dataset.seeded = '1';
    }
  }, []);

  const editorKeyHandler = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'f') {
      e.preventDefault();
      setFindOpen(true);
      setTimeout(() => findInputRef.current?.focus(), 30);
    }
  };

  // Word-style paste: images land at the caret through the same safe
  // pipeline as the image button; EVERYTHING else pastes as plain text so
  // external HTML (trackers, foreign font sizes, broken images) can never
  // poison the document or silently vanish at export.
  const editorPasteHandler = useCallback((e: React.ClipboardEvent<HTMLDivElement>) => {
    const dt = e.clipboardData;
    if (!dt) return;
    const imgFile = Array.from(dt.files ?? []).find((f) => f.type.startsWith('image/'));
    if (imgFile) {
      e.preventDefault();
      void (async () => {
        const norm = await normalizeImageFile(imgFile);
        const el = editorRef.current;
        if (!norm || !el) return;
        el.focus({ preventScroll: true });
        const sel = window.getSelection();
        const img = document.createElement('img');
        img.src = norm.dataUrl;
        img.style.maxWidth = '100%';
        if (sel && sel.rangeCount > 0 && el.contains(sel.getRangeAt(0).commonAncestorContainer)) {
          const range = sel.getRangeAt(0);
          range.deleteContents();
          range.insertNode(img);
          const after = document.createRange();
          after.setStartAfter(img);
          after.collapse(true);
          sel.removeAllRanges();
          sel.addRange(after);
        } else {
          el.appendChild(img);
        }
        syncFromEditor();
        resetResultRef.current();
      })();
      return;
    }
    // Word-style paste: rich HTML goes through the strict DOMPurify profile
    // (scripts/iframes/event handlers/unsafe URLs stripped) so external
    // clipboard content can never inject XSS payloads into editorRef; plain
    // text pastes insert as plain text exactly as typed.
    const html = dt.getData('text/html');
    if (html && html.trim()) {
      e.preventDefault();
      const clean = sanitizeExternalHtml(html);
      document.execCommand('insertHTML', false, clean || '');
      return;
    }
    const text = dt.getData('text/plain');
    if (text) {
      e.preventDefault();
      document.execCommand('insertText', false, text);
    }
  }, [syncFromEditor]);

  const toolbarBtn = (activeState: boolean) =>
    'inline-flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-md text-sm font-bold transition-colors ' +
    (activeState
      ? 'bg-primary/15 text-primary'
      : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground');

  const keepSelection = (e: React.MouseEvent) => e.preventDefault();

  const fmtBar = (
    <div
      role="toolbar"
      aria-label="Text formatting"
      className="flex items-center gap-1 flex-wrap rounded-lg border border-border/60 bg-card/80 px-1.5 py-1.5 mb-2"
    >
      <select
        value={font}
        onChange={(e) => {
          const v = e.target.value as FontKey;
          const sel = window.getSelection();
          if (sel && !sel.isCollapsed) exec('fontName', fontPrimaryCss(v));
          setFont(v);
          resetResult();
        }}
        className="h-11 sm:h-8 w-28 sm:w-32 rounded-md border border-border bg-card px-1.5 text-xs font-semibold text-foreground shrink-0"
        aria-label="Font family"
        title="Font family (applies to selected text, or the whole document) — the same 16 fonts as PDF Edit"
      >
        {getFontsByCategory().map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.fonts.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </optgroup>
        ))}
      </select>
      <select
        defaultValue=""
        onChange={(e) => {
          const p = STYLE_PRESETS.find((x) => x.id === e.target.value);
          if (p) applyStylePreset(p.delta, p.bold);
          e.target.value = '';
        }}
        className="h-11 sm:h-8 w-28 sm:w-32 rounded-md border border-border bg-card px-1.5 text-xs font-semibold text-foreground shrink-0"
        aria-label="Text style preset"
        title="Title, Heading, Subheading, Body, Small — applies to the selected text"
      >
        <option value="" disabled>Style</option>
        {STYLE_PRESETS.map((p) => (
          <option key={p.id} value={p.id}>{p.label}</option>
        ))}
      </select>
      <button
        type="button"
        onMouseDown={keepSelection}
        onClick={() => applyFontSizeToSelection((lastSelSizeRef.current ?? fontSize) - 1)}
        className={toolbarBtn(false)}
        aria-label="Decrease font size"
        title="Font size − (applies to the selected text, or the whole document)"
      >
        −
      </button>
      <button
        type="button"
        onMouseDown={keepSelection}
        onClick={() => applyFontSizeToSelection((lastSelSizeRef.current ?? fontSize) + 1)}
        className={toolbarBtn(false)}
        aria-label="Increase font size"
        title="Font size + (applies to the selected text, or the whole document)"
      >
        +
      </button>
      <input
        type="number"
        min={6}
        max={96}
        value={fontSize}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n) && n >= 6 && n <= 96) applyFontSizeToSelection(Math.round(n));
        }}
        className="h-11 sm:h-8 w-12 rounded-md border border-border bg-card px-1 text-xs font-semibold text-foreground tabular-nums shrink-0"
        aria-label="Font size in points"
        title="Font size — applies to the selected text, or the whole document"
      />
      <span className="mx-0.5 h-6 w-px bg-border" aria-hidden="true" />
      <button type="button" onMouseDown={keepSelection} onClick={() => exec('bold')} className={toolbarBtn(false)} aria-label="Bold" title="Bold (Ctrl+B)">
        <Bold className="h-4 w-4" />
      </button>
      <button type="button" onMouseDown={keepSelection} onClick={() => exec('italic')} className={toolbarBtn(false)} aria-label="Italic" title="Italic (Ctrl+I)">
        <Italic className="h-4 w-4" />
      </button>
      <button type="button" onMouseDown={keepSelection} onClick={() => exec('underline')} className={toolbarBtn(false)} aria-label="Underline" title="Underline (Ctrl+U)">
        <Underline className="h-4 w-4" />
      </button>
      <button
        type="button"
        onMouseDown={keepSelection}
        onClick={selectionStrike}
        className={toolbarBtn(false)}
        aria-label="Strikethrough"
        title="Strikethrough — tap again to remove"
      >
        <span className="line-through decoration-2">S</span>
      </button>
      <button
        type="button"
        onMouseDown={keepSelection}
        onClick={() => selectionScript('sub')}
        className={toolbarBtn(false)}
        aria-label="Subscript"
        title="Subscript — tap again to remove"
      >
        <span>X<sub className="text-[9px]">2</sub></span>
      </button>
      <button
        type="button"
        onMouseDown={keepSelection}
        onClick={() => selectionScript('sup')}
        className={toolbarBtn(false)}
        aria-label="Superscript"
        title="Superscript — tap again to remove"
      >
        <span>X<sup className="text-[9px]">2</sup></span>
      </button>
      <button
        type="button"
        onMouseDown={keepSelection}
        onClick={() => exec('insertUnorderedList')}
        className={toolbarBtn(false)}
        aria-label="Bullet list"
        title="Bullet list — Enter keeps adding bullets"
      >
        <ListIcon className="h-4 w-4" />
      </button>
      <button
        type="button"
        onMouseDown={keepSelection}
        onClick={() => exec('insertOrderedList')}
        className={toolbarBtn(false)}
        aria-label="Numbered list"
        title="Numbered list — Enter keeps numbering"
      >
        <ListOrdered className="h-4 w-4" />
      </button>
      <button
        type="button"
        onMouseDown={keepSelection}
        onClick={() => { void applyLinkToSelection(); }}
        className={toolbarBtn(false)}
        aria-label="Make selected text a clickable link"
        title="Link — paste the URL for the selected text"
      >
        <LinkIcon className="h-4 w-4" />
      </button>
      <span className="mx-0.5 h-6 w-px bg-border" aria-hidden="true" />
      <button type="button" onMouseDown={keepSelection} onClick={() => exec('justifyLeft')} className={toolbarBtn(false)} aria-label="Align left" title="Align left">
        <AlignLeft className="h-4 w-4" />
      </button>
      <button type="button" onMouseDown={keepSelection} onClick={() => exec('justifyCenter')} className={toolbarBtn(false)} aria-label="Align center" title="Align center">
        <AlignCenter className="h-4 w-4" />
      </button>
      <button type="button" onMouseDown={keepSelection} onClick={() => exec('justifyRight')} className={toolbarBtn(false)} aria-label="Align right" title="Align right">
        <AlignRight className="h-4 w-4" />
      </button>
      <button type="button" onMouseDown={keepSelection} onClick={() => exec('justifyFull')} className={toolbarBtn(false)} aria-label="Justify" title="Justify">
        <AlignJustify className="h-4 w-4" />
      </button>
      <span className="mx-0.5 h-6 w-px bg-border" aria-hidden="true" />
      <button
        type="button"
        onMouseDown={keepSelection}
        onClick={insertCurrentDate}
        className={toolbarBtn(false)}
        aria-label="Insert today's date"
        title="Insert today's date at the cursor"
      >
        <CalendarDays className="h-4 w-4" />
      </button>
      <button
        type="button"
        onMouseDown={keepSelection}
        onClick={() => setEqOpen((o) => !o)}
        className={'inline-flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-md border transition-colors ' + (eqOpen ? 'border-primary bg-primary/10 text-primary' : 'border-border/60 bg-card text-foreground hover:bg-muted/60')}
        aria-label="Insert equation"
        title="Insert equation — sqrt(x), a^2, x_1, +/-, <= — or tap a symbol"
      >
        <Sigma className="h-4 w-4" />
      </button>
      <span className="mx-0.5 h-6 w-px bg-border" aria-hidden="true" />
      {HIGHLIGHT_PRESETS.map((c) => (
        <button
          key={c}
          type="button"
          onMouseDown={keepSelection}
          onClick={() => exec('hiliteColor', c)}
          className="h-6 w-6 rounded-full border-2 border-border transition-transform hover:scale-110 shrink-0"
          style={{ backgroundColor: c }}
          aria-label={`Highlight with color ${c}`}
          title="Highlight selected text"
        />
      ))}
      <label
        className="relative inline-flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-md border border-border cursor-pointer"
        title="Text color"
        aria-label="Pick text color"
      >
        <span className="h-4 w-4 rounded-sm border border-border" style={{ backgroundColor: INK_COLOR }} />
        <input
          type="color"
          defaultValue={INK_COLOR}
          onChange={(e) => exec('foreColor', e.target.value)}
          className="absolute inset-0 opacity-0 cursor-pointer"
          aria-label="Pick text color"
        />
      </label>
      <span className="mx-0.5 h-6 w-px bg-border" aria-hidden="true" />
      <button
        type="button"
        onMouseDown={keepSelection}
        onClick={() => imgInputRef.current?.click()}
        className={toolbarBtn(false)}
        aria-label="Insert image at cursor"
        title="Insert image at the cursor"
      >
        <ImageIcon className="h-4 w-4" />
      </button>
      <button type="button" onMouseDown={keepSelection} onClick={() => exec('undo')} className={toolbarBtn(false)} aria-label="Undo" title="Undo (Ctrl+Z)">
        <Undo2 className="h-4 w-4" />
      </button>
      <button type="button" onMouseDown={keepSelection} onClick={() => exec('redo')} className={toolbarBtn(false)} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
        <Redo2 className="h-4 w-4" />
      </button>
      <button
        type="button"
        onMouseDown={keepSelection}
        onClick={() => { setFindOpen((o) => !o); setTimeout(() => findInputRef.current?.focus(), 30); }}
        className={'inline-flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-md border transition-colors ' + (findOpen ? 'border-primary bg-primary/10 text-primary' : 'border-border/60 bg-card text-foreground hover:bg-muted/60')}
        aria-label="Find and replace text"
        title="Find & Replace (Ctrl+F)"
      >
        <Search className="h-4 w-4" />
      </button>
      <button
        type="button"
        onMouseDown={keepSelection}
        onClick={() => { if (docText) clearEditor(); }}
        disabled={!docText}
        className="inline-flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-md border border-border/60 bg-card text-foreground hover:bg-muted/60 hover:text-red-600 disabled:opacity-40 disabled:pointer-events-none transition-colors"
        aria-label="Clear all text"
        title="Clear all text"
      >
        <Eraser className="h-4 w-4" />
      </button>
    </div>
  );

  const findPanel = findOpen ? (
    <div className="rounded-lg border border-border/60 bg-card/60 p-2 mb-2 space-y-1.5">
      <div className="flex items-center gap-1.5">
        <Input
          ref={findInputRef}
          value={findStr}
          onChange={(e) => setFindStr(e.target.value)}
          placeholder="Find"
          className="h-9 sm:h-8 text-xs"
          aria-label="Find text"
        />
        <span className="text-[10px] text-muted-foreground tabular-nums whitespace-nowrap min-w-[52px] text-right">
          {findStr ? (findCount === 0 ? 'No matches' : `${findCount} match${findCount === 1 ? '' : 'es'}`) : ''}
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <Input
          value={replStr}
          onChange={(e) => setReplStr(e.target.value)}
          placeholder="Replace with"
          className="h-9 sm:h-8 text-xs"
          aria-label="Replace text"
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => replaceMatches(false)}
          disabled={!findStr || findCount === 0}
          className="h-9 sm:h-8 rounded-md px-2.5 text-[11px] font-semibold"
          aria-label="Replace first match"
        >
          Replace
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => replaceMatches(true)}
          disabled={!findStr || findCount === 0}
          className="h-9 sm:h-8 rounded-md px-2.5 text-[11px] font-semibold"
          aria-label="Replace all matches"
        >
          All
        </Button>
      </div>
    </div>
  ) : null;

  const errorBox = error ? (
    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2" role="alert">
      {error}
    </div>
  ) : null;

  const statsGrid = (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
        <div className="text-[10px] text-muted-foreground mb-0.5">Words</div>
        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{stats.words.toLocaleString()}</div>
      </div>
      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
        <div className="text-[10px] text-muted-foreground mb-0.5">Characters</div>
        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{stats.characters.toLocaleString()}</div>
      </div>
      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
        <div className="text-[10px] text-muted-foreground mb-0.5">Est. pages</div>
        <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{stats.estPages || '—'}</div>
      </div>
      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
        <div className="text-[10px] text-muted-foreground mb-0.5">Reading time</div>
        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">~{stats.readMin} min</div>
      </div>
    </div>
  );

  // Equation bar (Insert menu parity) — common math symbols + smart
  // formatting (sqrt, +/-, <=, >=, !=, ^n, _n) with live preview.
  const eqPanel = eqOpen ? (
    <div
      role="dialog"
      aria-label="Insert equation"
      className="rounded-lg border border-border/60 bg-card/60 p-2 mb-2 space-y-1.5"
    >
      <div className="flex items-center gap-1 flex-wrap">
        {EQ_SYMBOLS.map((sym) => (
          <button
            key={sym}
            type="button"
            onMouseDown={keepSelection}
            onClick={() => setEqText((t) => t + sym)}
            className="h-7 min-w-7 rounded-md px-1 text-sm font-semibold text-foreground hover:bg-muted/60 transition-colors"
            aria-label={`Insert ${sym}`}
          >
            {sym}
          </button>
        ))}
        <button
          type="button"
          onMouseDown={keepSelection}
          onClick={() => setEqOpen(false)}
          className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
          aria-label="Close equation bar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex items-center gap-1.5">
        <Input
          value={eqText}
          onChange={(e) => setEqText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); insertEquationText(); } }}
          placeholder="Type an equation — sqrt(x), a^2, x_1, +/-, <= — or tap a symbol"
          className="h-9 sm:h-8 text-xs"
          aria-label="Equation input"
        />
        <Button
          type="button"
          variant="outline"
          onClick={insertEquationText}
          disabled={!formatEquation(eqText).trim()}
          className="h-9 sm:h-8 rounded-md px-2.5 text-[11px] font-semibold"
          aria-label="Insert equation into text"
        >
          Insert
        </Button>
      </div>
      <p className="text-[10px] text-muted-foreground truncate">
        Preview: <span className="font-semibold text-foreground">{formatEquation(eqText) || '—'}</span>
      </p>
    </div>
  ) : null;

  // Same-to-same editor branding (Text to PDF) — the generated document opens
  // in the exact same editing experience as Edit PDF.
  const engineBranding: PdfEditEngineBranding = {
    toolTitle: 'Text to PDF',
    heroIcon: <Type className="h-5 w-5 sm:h-6 sm:w-6" />,
    heroTagline: 'Your text, now a real document — refine it in the same editor as PDF Edit: click any paragraph and type, select and highlight, drop in images, full undo. 100% browser-based.',
    dropzoneAriaLabel: 'Upload a PDF: click, drag and drop, or paste from clipboard',
    dropzoneButtonLabel: 'Select PDF files',
    actionLabel: 'Save PDF',
    navRailHref: '/text-to-pdf/',
    resultFileSuffix: 'converted',
    resultReadyTitle: 'Your PDF is ready!',
    resetLabel: 'Create another PDF',
    imageAccept: 'image/png,image/jpeg,image/webp,image/gif',
  };

  // Editor mode: the generated document handed to the shared engine — the
  // full A-to-Z editing experience (ribbon, blocks, images, undo, thumb rail,
  // zoom, settings sidebar, Save PDF). Reset returns to the text landing.
  if (engineFile) {
    return (
      <PdfEditEngine
        branding={engineBranding}
        initialFile={engineFile}
        onExited={() => setEngineFile(null)}
        defaultImageLayout="smart"
      />
    );
  }

  return (
    <ContentPageShell>
      <style>{`
        .rich-editor:empty:before {
          content: attr(data-placeholder);
          color: rgba(0,0,0,0.35);
          pointer-events: none;
        }
        .rich-editor img { max-width: 100%; height: auto; display: inline-block; vertical-align: baseline; margin: 2px 0; }
        .rich-editor div { min-height: 1em; }
        .rich-editor ul { list-style: disc; margin: 0; padding-left: 1.6em; }
        .rich-editor ol { list-style: decimal; margin: 0; padding-left: 1.6em; }
        .rich-editor li { display: list-item; }
        .rich-editor a { color: inherit; text-decoration: underline; cursor: pointer; }
      `}</style>
      {/* Premium font faces for the editor + live preview — same-origin TTFs,
          the exact same faces PDF Edit embeds into its saved files. */}
      <style>{FONT_FACE_CSS}</style>
      <div className={hasInput ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* Hidden pickers — mounted ONCE at the root so the toolbar's image
            and .txt buttons work in EVERY view (the landing image button was
            dead before: its input only existed in the workspace branch). */}
        <input
          ref={txtInputRef}
          type="file"
          accept=".txt,.md,.markdown,.html,.htm,text/plain,text/markdown,text/html"
          onChange={handleDocFile}
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
        />
        <input
          ref={imgInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleImageChosen}
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
        />
        {!hasInput && (
          <PdfToolHero
            icon={<Type className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="Text to PDF"
            tagline="Turn text into a clean, printable PDF — with Word-style bold, italic, highlight, colors, and images. Paste text or load a .txt file, pick the page setup, and download real selectable text. 100% browser-based, your text never leaves your device."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className={hasInput ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
            {!hasInput ? (
              /* ── LANDING: input panel ── */
              <div className="max-w-2xl mx-auto">
                <div className="rounded-xl border border-border/60 bg-card p-3 sm:p-5 space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Your text</span>
                      {txtName && (
                        <span className="text-[10px] text-muted-foreground truncate max-w-[50%]" title={txtName}>From {txtName}</span>
                      )}
                    </div>
                    {fmtBar}
                    {findPanel}
                    {eqPanel}
                    <div
                      ref={editorRefCb}
                      contentEditable
                      suppressContentEditableWarning
                      role="textbox"
                      aria-multiline="true"
                      aria-label="Rich text editor — type, paste, and format your document"
                      spellCheck={false}
                      className={editorBoxClass}
                      style={editorStyle}
                      onInput={handleEditorInput}
                      onKeyDown={editorKeyHandler}
                      onPaste={editorPasteHandler}
                      data-placeholder="Type or paste your text here…"
 />
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handlePasteFromClipboard}
                        className="h-11 rounded-lg px-4 text-xs font-semibold gap-1.5"
                        aria-label="Paste text from your clipboard"
                      >
                        <ClipboardPaste className="h-4 w-4" /> Paste from clipboard
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => txtInputRef.current?.click()}
                        className="h-11 rounded-lg px-4 text-xs font-semibold gap-1.5"
                        aria-label="Upload a .txt, .md or .html file"
                      >
                        <FileUp className="h-4 w-4" /> Upload .txt / .md / .html
                      </Button>
                    </div>
                  </div>
                  {errorBox}
                  {statsGrid}
                  <div className="flex items-start gap-2 rounded-lg bg-muted/60 border border-border/60 px-3 py-2.5">
                    <Shield className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                    <p className="text-xs text-muted-foreground leading-snug">
                      100% browser-based — bullets, math symbols and Indic scripts embed via the DejaVu Sans Unicode fallback.
                    </p>
                  </div>
                  <p className="text-[11px] sm:text-xs text-muted-foreground text-center">
                    Type or paste text to open the full page setup.
                  </p>
                </div>
              </div>
            ) : hasResult ? (
              /* ── RESULT CARD ── */
              <div className="max-w-2xl mx-auto">
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                        <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your PDF is ready!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                          {PAGE_SIZES[pageSize].label} · {orientation} · {formatBytes(resultSize)}
                        </div>
                      </div>
                      <Button
                        onClick={handleDownload}
                        className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        aria-label="Download the created PDF"
                      >
                        <Download className="h-4 w-4" /> Download
                      </Button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:gap-3">
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Pages</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{resultPages}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Words</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{stats.words.toLocaleString()}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-primary/10 border border-primary/40">
                        <div className="text-[10px] text-primary mb-0.5">PDF size</div>
                        <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(resultSize)}</div>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ttp-filename" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                        File name
                      </Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id="ttp-filename"
                          value={fileName}
                          onChange={(e) => setFileName(e.target.value)}
                          className="h-10 text-sm"
                          aria-label="Output file name"
                          spellCheck={false}
                        />
                        <span className="text-[11px] text-muted-foreground shrink-0">.pdf</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button variant="outline" onClick={handleBackToWorkspace} className="rounded-full px-5 py-2.5 h-auto">
                        <RotateCw className="h-3.5 w-3.5" /> Convert again
                      </Button>
                      <Button variant="outline" onClick={handleReset} className="rounded-full px-5 py-2.5 h-auto">
                        <ArrowLeft className="h-3.5 w-3.5" /> Start over
                      </Button>
                      <a href="/" className="text-xs sm:text-xs text-muted-foreground hover:text-foreground underline underline-offset-4">Back to home</a>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL (ilovepdf.com style) ── */
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/text-to-pdf/" />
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
                  <PdfToolWorkspace
                    title="Text to PDF"
                    icon={<Type className="h-5 w-5" />}
                    headerBadge={
                      <button
                        type="button"
                        onClick={handleReset}
                        className="pdf-drawer-back group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Clear
                      </button>
                    }
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to rounded-none! border-0"
                    infoText="Real selectable text, wrapped to fit."
                    progress={isProcessing ? progress : null}
                    actionLabel="Create PDF"
                    onAction={handleCreate}
                    isProcessing={isProcessing}
                    actionDisabled={isProcessing || !docText.trim()}
                    actionHint={docText.trim()
                      ? `About ${stats.estPages} page${stats.estPages === 1 ? '' : 's'} · Unicode scripts embed via the DejaVu Sans fallback.`
                      : 'Type or paste some text first.'}
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto">
                        {/* Live PDF preview — rebuilds as text or settings change.
                            No caption bar under the preview on purpose. */}
                        <div className="flex-1 min-h-[280px]">
                          {docText.length > 200000 ? (
                            <div className="flex h-full items-center justify-center px-6 text-center">
                              <p className="text-xs text-muted-foreground max-w-sm">
                                Live preview is off for very long documents (200,000+ characters) to keep your browser fast.
                                Create PDF still works exactly the same.
                              </p>
                            </div>
                          ) : (
                            <PdfPagePreview
                              file={previewFile}
                              hint={null}
                              caption={isPreviewBuilding}
                              captionText={isPreviewBuilding ? 'Building preview…' : null}
                              ariaLabel="Live preview of the generated PDF"
                            />
                          )}
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full space-y-4">
                        {/* Your text — Word-style rich editor: direct typing,
                            backspace, selection formatting, highlighter, images */}
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="text-[11px] font-bold text-foreground uppercase tracking-wider">Your text</div>
                            <span className="text-[10px] text-muted-foreground tabular-nums">
                              {stats.words.toLocaleString()} word{stats.words === 1 ? '' : 's'} · {stats.characters.toLocaleString()} character{stats.characters === 1 ? '' : 's'} · ~{stats.estPages} page{stats.estPages === 1 ? '' : 's'} · ~{stats.readMin} min read
                            </span>
                          </div>
                          {fmtBar}
                          {findPanel}
                          {eqPanel}
                          <div
                            ref={editorRefCb}
                            contentEditable
                            suppressContentEditableWarning
                            role="textbox"
                            aria-multiline="true"
                            aria-label="Rich text editor — type, paste, and format your document"
                            spellCheck={false}
                            className={editorBoxClass}
                            style={editorStyle}
                            onInput={handleEditorInput}
                            onKeyDown={editorKeyHandler}
                            onPaste={editorPasteHandler}
                            data-placeholder="Type or paste your text here…"
                          />
                          <div className="flex flex-wrap items-center gap-2 mt-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={handlePasteFromClipboard}
                              className="h-11 rounded-lg px-4 text-xs font-semibold gap-1.5"
                              aria-label="Paste text from your clipboard"
                            >
                              <ClipboardPaste className="h-4 w-4" /> Paste from clipboard
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => txtInputRef.current?.click()}
                              className="h-11 rounded-lg px-4 text-xs font-semibold gap-1.5"
                              aria-label="Upload a .txt, .md or .html file"
                            >
                              <FileUp className="h-4 w-4" /> Upload .txt / .md / .html
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => { void handleDirectDownload(); }}
                              disabled={isDirectDownloading || !docText.trim()}
                              className="h-11 rounded-lg px-4 text-xs font-semibold gap-1.5"
                              aria-label="Direct download the PDF without opening the editor"
                            >
                              <FileDown className="h-4 w-4" /> {isDirectDownloading ? 'Building…' : 'Direct download PDF'}
                            </Button>
                          </div>
                          {errorBox}
                        </div>

                        {/* Page size */}
                        <div>
                          <div className="text-[11px] font-bold text-foreground uppercase tracking-wider">Page size</div>
                          <PdfPillSelect<PageSize>
                            value={pageSize}
                            onChange={(v) => { setPageSize(v); resetResult(); }}
                            options={[
                              { value: 'a4', label: 'A4' },
                              { value: 'letter', label: 'Letter' },
                              { value: 'legal', label: 'Legal' },
                              { value: 'a5', label: 'A5' },
                            ]}
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">A4 is 210 × 297 mm. Letter is standard in the US.</p>
                        </div>

                        {/* Orientation */}
                        <div>
                          <div className="text-[11px] font-bold text-foreground uppercase tracking-wider">Orientation</div>
                          <PdfPillSelect<Orientation>
                            value={orientation}
                            onChange={(v) => { setOrientation(v); resetResult(); }}
                            options={[
                              { value: 'portrait', label: 'Portrait' },
                              { value: 'landscape', label: 'Landscape' },
                            ]}
                          />
                        </div>

                        {/* Font */}
                        <div>
                          <div className="text-[11px] font-bold text-foreground uppercase tracking-wider">Document font</div>
                          <PdfPillSelect<FontKey>
                            value={font}
                            onChange={(v) => { setFont(v); resetResult(); }}
                            options={[
                              { value: 'helvetica', label: 'Helvetica' },
                              { value: 'times', label: 'Times' },
                              { value: 'courier', label: 'Courier' },
                            ]}
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">Default for text without its own font. Select text and use the toolbar to override it.</p>
                        </div>

                        {/* Font size */}
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[11px] font-bold text-foreground uppercase tracking-wider">Font size</span>
                            <span className="text-[11px] font-bold text-primary tabular-nums">{fontSize} pt</span>
                          </div>
                          <p className="text-[11px] text-muted-foreground mb-2">Body text size. 11 pt is standard for documents.</p>
                          <Slider
                            value={[fontSize]}
                            min={8}
                            max={24}
                            step={1}
                            onValueChange={(v) => { setFontSize(v[0] ?? 11); resetResult(); }}
                            aria-label="Font size in points"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground/70 mt-1"><span>8 pt</span><span>24 pt</span></div>
                        </div>

                        {/* Margins */}
                        <div>
                          <div className="text-[11px] font-bold text-foreground uppercase tracking-wider">Margins</div>
                          <p className="text-[11px] text-muted-foreground mb-1.5">White space around the text on every edge.</p>
                          <PdfPillSelect<MarginKey>
                            value={marginKey}
                            onChange={(v) => { setMarginKey(v); resetResult(); }}
                            options={[
                              { value: 'narrow', label: 'Narrow' },
                              { value: 'normal', label: 'Normal' },
                              { value: 'wide', label: 'Wide' },
                            ]}
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">Narrow 36 pt · Normal 54 pt · Wide 72 pt.</p>
                        </div>

                        {/* Line spacing */}
                        <div>
                          <div className="text-[11px] font-bold text-foreground uppercase tracking-wider">Line spacing</div>
                          <p className="text-[11px] text-muted-foreground mb-1.5">Space between lines of text.</p>
                          <PdfPillSelect<SpacingKey>
                            value={spacingKey}
                            onChange={(v) => { setSpacingKey(v); resetResult(); }}
                            options={[
                              { value: 'one', label: '1.0' },
                              { value: 'one15', label: '1.15' },
                              { value: 'onehalf', label: '1.5' },
                            ]}
                          />
                        </div>

                        {/* Page numbers */}
                        <div className="flex items-start gap-2 rounded-lg border border-border/60 p-3">
                          <Checkbox
                            id="ttp-page-numbers"
                            checked={addPageNumbers}
                            onCheckedChange={(v) => { setAddPageNumbers(v === true); resetResult(); }}
                            className="mt-0.5"
                          />
                          <Label htmlFor="ttp-page-numbers" className="text-xs font-semibold leading-snug cursor-pointer">
                            Add page numbers (bottom center)
                            <span className="block text-[10px] font-normal text-muted-foreground mt-0.5">Draws 1, 2, 3 … at the bottom center of every page.</span>
                          </Label>
                        </div>

                        {/* Title */}
                        <div className="rounded-lg border border-border/60 p-3 space-y-2">
                          <div className="flex items-start gap-2">
                            <Checkbox
                              id="ttp-add-title"
                              checked={addTitle}
                              onCheckedChange={(v) => { setAddTitle(v === true); resetResult(); }}
                              className="mt-0.5"
                            />
                            <Label htmlFor="ttp-add-title" className="text-xs font-semibold leading-snug cursor-pointer">
                              Add a title on the first page
                              <span className="block text-[10px] font-normal text-muted-foreground mt-0.5">A big, bold, centered line above your text.</span>
                            </Label>
                          </div>
                          {addTitle && (
                            <Input
                              id="ttp-title"
                              value={title}
                              onChange={(e) => { setTitle(e.target.value); resetResult(); }}
                              placeholder="My document title"
                              className="h-10 text-sm"
                              aria-label="Title text for the first page"
                            />
                          )}
                        </div>
                      </div>
                    }
                  />
                </div>
              </div>
            )}

            {/* ── Mobile-only settings drawer controls (gated to the workspace state) ── */}
            {hasInput && !hasResult && (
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
                  className="lg:hidden fixed top-[68px] right-3 z-[200] inline-flex h-11 w-11 items-center justify-center rounded-full bg-card/95 dark:bg-slate-800/95 text-foreground dark:text-slate-200 shadow-lg border border-border dark:border-slate-700"
                  style={{ display: settingsOpen ? 'inline-flex' : 'none' }}
                  aria-label="Close settings panel"
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={openSettingsNow}
                  aria-expanded={settingsOpen}
                  aria-label="Open settings panel"
                  className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-lg active:scale-95 transition-transform"
                >
                  <Settings2 className="h-4 w-4" /> Settings
                </button>
              </>
            )}
          </div>
        </section>

        {!hasInput && (
          <>
            {/* SECTION: FEATURES — unified ToolLanding kit (grid had no h2; titled per the unified "The Best Free ..." convention) */}
            <FeatureList title="The Best Free Text to PDF Converter" features={FEATURE_CARDS} band="light" />

            {/* SECTION: HOW IT WORKS — unified ToolLanding kit */}
            <HowItWorksSteps title="Three Steps From Text to PDF" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

            {/* SECTION: USE CASES — unified ToolLanding kit */}
            <UseCaseList title="Who Turns Text Into PDFs?" useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
          </>
        )}

        {/* SECTION: FAQ — unified ToolLanding kit */}
        {/* SECTION: DEEP GUIDE — six-part capability block, sits ABOVE the FAQ (guide/FAQ/More-Tools untouched) */}
        <ToolDeepGuide content={PDF_DEEP_GUIDE['/text-to-pdf/']} />

        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        <section className="relative bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Turn Text Into a PDF?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Real selectable text with full page control. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <Type className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-add-text/" className="text-white/80 underline underline-offset-2 hover:text-white">Add Text to PDF</a>{' · '}
              <a href="/pdf-page-numbers/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Page Numbers</a>{' · '}
              <a href="/pdf-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Watermark</a>{' · '}
              <a href="/html-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">HTML to PDF</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>
            </div>
          </div>
        </section>

        {!hasInput && <RelatedPdfTools currentHref="/text-to-pdf/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
