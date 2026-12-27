'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect, useLayoutEffect, type RefObject } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import { Stamp, Download, Settings2, Zap, Shield, ArrowRight, MousePointerClick, FileDown, FileText, Smartphone, Boxes, FileType, RotateCw, CheckCircle2, ArrowLeft, Sparkles, Bold, Italic, Underline, Square, Type, Image as ImageIcon, ImagePlus, X, Loader2 } from '@/components/shared/sprite-icons';
import { PdfSettingsPageNav, PdfSettingsZoom, PdfSettingsUndoRedo } from '@/components/shared/pdf-settings-controls';
import PdfPageThumbRail from '@/components/shared/PdfPageThumbRail';
import { usePdfDesktopShortcuts } from '@/hooks/use-pdf-desktop-shortcuts';

import {
  getFontsByCategory,
  getFontById,
  getStandardFontEnum,
  getPreviewFontCss,
  FONT_FACE_CSS,
  type FontDef,
} from '@/lib/pdf-fonts';
import { measureTextTracked, drawTextTracked } from '@/lib/pdf-text-tracking';
import type { PDFName, PDFDocument, PDFImage } from 'pdf-lib';
import type { PDFDocumentProxy, PDFDocumentLoadingTask } from 'pdfjs-dist';
import { loadPdfjs } from '@/lib/pdfjs';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("Text Watermark", "100% Browser-Based", "No Sign-up Needed",
// "Customize Everything") were removed across Tasks 31 + 33. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Watermark', desc: 'Type your text or upload your logo, pick a position, click Add Watermark. The new PDF is ready in seconds. No waiting, no page reload, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF and logo never leave your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no copies.', color: 'from-primary to-primary' },
  { icon: Settings2, title: 'Full Control', desc: 'Start from 15 curated style presets for an instant pro look, or set everything yourself: 17 fonts with bold, italic, and underline, background box, border, letter spacing, size, color, opacity, a 3×3 position grid, Mosaic tiling, and rotation — or stamp an image logo with the same controls.', color: 'from-amber-600 to-amber-500' },
  { icon: Stamp, title: 'Stamp Every Page', desc: 'The watermark goes on every page of the PDF in one click. Perfect for DRAFT, CONFIDENTIAL, copyright, or brand labels.', color: 'from-teal-600 to-teal-500' },
];

// Full WinAnsi (CP1252) printable charset: ASCII + Latin-1 supplement +
// the typographic punctuation/symbol block. Standard PDF fonts cannot encode
// anything else (emoji, CJK, ★…), so those characters are stripped before
// drawing — otherwise pdf-lib throws a raw "WinAnsi cannot encode" error.
const WINANSI_SAFE_RE = /[\u0020-\u007E\u00A0-\u00FF\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178]/;
function sanitizeWinAnsi(input: string): string {
  return Array.from(input).filter((ch) => WINANSI_SAFE_RE.test(ch)).join('');
}

const USE_CASES = [
  { icon: FileText, name: 'Mark Drafts', desc: 'Add a big "DRAFT" watermark across the center of every page so readers know the file is not final. Set opacity low so text stays readable.' },
  { icon: Shield, name: 'Label Confidential', desc: 'Stamp "CONFIDENTIAL" diagonally on every page before you share a contract, a report, or an internal document.' },
  { icon: Stamp, name: 'Brand Your PDFs', desc: 'Add your company name — or your actual logo image — to the corner of every page. Free branding for slide decks, white papers, and ebooks.' },
  { icon: Smartphone, name: 'Date and Time', desc: 'Add the date a document was approved or printed. The text watermark can include any text — dates, names, version numbers.' },
  { icon: Boxes, name: 'Version Stamps', desc: 'Mark slide decks with "v1.0", "v2.0", or "REVIEW COPY" so readers always know which version they are reading.' },
  { icon: FileType, name: 'Copyright Notice', desc: 'Add a small "© 2024 Your Name" to the bottom corner of every page so anyone who copies the PDF knows who owns it.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Type Text or Upload a Logo', desc: 'Text: type your own words, tap one of 15 style presets, or pick a font (17 choices with bold, italic, underline, background, border, and letter spacing). Logo: upload a PNG, JPG, WebP, GIF, BMP, or SVG image. Both share size, color/opacity, position (or Mosaic tiling), and rotation.' },
  { icon: FileDown, title: '3. Add Watermark and Download', desc: 'Click "Add Watermark". The tool stamps every page with your text. Then click "Download" to save the watermarked PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF watermark tool free?', a: 'Yes. 100% free. No signup, no account, no daily limit. We do not add our own watermark to your file. Watermark one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF watermark tool work?', a: 'The tool loads your PDF in your browser using the pdf-lib JavaScript library. It loops through every page and draws your stamp — text via page.drawText() with your font, size, color, opacity, rotation, and position, or an uploaded logo via embedPng/embedJpg + page.drawImage(). The result is saved as a new PDF. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All watermarking happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'Can I pick the position of the watermark?', a: 'Yes. Tap a cell in the 3×3 position grid — nine zones from Top Left to Bottom Right — or drag the watermark right in the live preview to place it anywhere, clicking the page to jump it. Want all-over coverage? Turn on Mosaic and the watermark repeats across the whole page in a grid, with your rotation and opacity applied to every stamp.' },
  { q: 'Can I make the watermark transparent?', a: 'Yes. The opacity slider runs from 10% to 100%. Lower opacity makes a faint, see-through watermark over the text. Higher opacity makes a solid, bold watermark on top.' },
  { q: 'Can I rotate the watermark?', a: 'Yes — two direct ways. Grab the round knob that floats above the watermark frame in the live preview and drag it like a dial to turn the stamp freely (up is straight, drag in a circle to rotate), or Shift + scroll over the frame in 5° steps. The sidebar slider still offers fine −180° to +180° control in 5° steps plus presets: 0° (straight), 45° and -45° (diagonals), 90° and -90° (sideways), 135°, and 180° (upside down). A diagonal watermark across the center is the classic draft stamp look.' },
  { q: 'What font does the watermark use?', a: 'You pick the font. There are 17 choices: three standard PDF fonts (Helvetica, Times, Courier — each with bold and italic variants, built into every PDF viewer so they add almost nothing to the file size) plus 14 premium fonts (sans, serif, signature scripts like Dancing Script and Great Vibes, and display faces like Bebas Neue and Anton). Premium fonts are embedded into the watermarked PDF, so they display correctly on any device even without the font installed.' },
  { q: 'Can I get a styled watermark without fiddling with settings?', a: 'Yes — 15 curated style presets are built in: Classic Diagonal, Confidential Stamp, Ghost Slate, Spine Label, Signature Gold, Editorial Serif, Monogram Tag, Wedding Blush, Studio Mark, Mosaic Slate, Legal Footer, Top Secret Banner, Rosé Pop, First Edition, and Approved Tag. Type your own text, tap a preset, and it sets the font, size, color, rotation, position (or Mosaic tiling), letter spacing, and background/border in one tap — always at full 100% opacity, with subtlety coming from refined colors. Every value stays editable — tweak anything afterwards to make the look yours.' },
  { q: 'Can I add an image or logo watermark instead of text?', a: 'Yes. Switch the Watermark type toggle to “Logo (image)” and upload your image — PNG (keeps transparent backgrounds), JPG, WebP, GIF, BMP, or SVG. Set the logo size, opacity, position (or drag it in the live preview), rotation, and Mosaic tiling exactly like a text watermark. The image is embedded into the PDF right in your browser — it is never uploaded to a server.' },
  { q: 'Can I watermark only specific pages?', a: 'Yes. In the “Apply to pages” section pick Custom range, set From and To (say 1 to 3), and tap Add — add as many ranges as you need; each becomes a chip you can remove with one tap. Only those pages get the stamp and the rest stay clean. All pages (the default) keeps stamping every page.' },
];

// ─── Apply-to-pages custom ranges (same-to-same with the Splitter) ──────────
// A range is a 1-based closed interval [from, to]. Ranges are clamped into
// [1, totalPages] and swapped when reversed, so a chip can never be invalid —
// the union of all chips is the set of pages that get stamped. Empty input is
// impossible; the only invalid state is "custom mode with zero chips", which
// keeps the action button disabled and shows a hint.
interface WmRange { from: number; to: number; }

/* One undo/redo snapshot of every watermark setting (same-to-same with the
   Sign PDF history). The logo image rides along BY REFERENCE — never
   JSON-stringified (its data URL can be megabytes); its identity is
   fingerprinted inside the change key so upload/remove still creates an
   undo step. previewPage / transient UI flags (dragging, busy, drawer)
   are intentionally NOT snapshotted. */
type WmSnapshot = {
  wmText: string;
  fontSize: number;
  color: string;
  opacity: number;
  position: WmPosition;
  customPos: { x: number; y: number } | null;
  rotation: number;
  mosaic: boolean;
  fontId: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  bgEnabled: boolean;
  bgColor: string;
  bgPadding: number;
  borderEnabled: boolean;
  borderColor: string;
  borderWidth: number;
  letterSpacing: number;
  wmMode: 'text' | 'image';
  logo: LogoData | null;
  logoWidth: number;
  behindPage: boolean;
  fitToPage: boolean;
  symbolsStripped: boolean;
  activePresetId: string | null;
  pageScope: 'all' | 'custom';
  wmRanges: WmRange[];
};

function clampWmRange(from: number, to: number, total: number): WmRange {
  const totalSafe = Math.max(1, total || 1);
  let f = Math.max(1, Math.min(totalSafe, Math.round(from || 1)));
  let t = Math.max(1, Math.min(totalSafe, Math.round(to || 1)));
  if (f > t) { const tmp = f; f = t; t = tmp; }
  return { from: f, to: t };
}

function buildWmScope(ranges: WmRange[], total: number): Set<number> {
  const pages = new Set<number>();
  for (const r of ranges) {
    const { from, to } = clampWmRange(r.from, r.to, total);
    for (let p = from; p <= to; p++) pages.add(p);
  }
  return pages;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type WmPosition = 'center' | 'top-left' | 'top-center' | 'top-right' | 'right-center' | 'bottom-right' | 'bottom-center' | 'bottom-left' | 'left-center' | 'custom';

const POSITION_LABELS: Record<WmPosition, string> = {
  'center': 'Center',
  'top-left': 'Top Left',
  'top-center': 'Top Center',
  'top-right': 'Top Right',
  'right-center': 'Right Center',
  'bottom-right': 'Bottom Right',
  'bottom-center': 'Bottom Center',
  'bottom-left': 'Bottom Left',
  'left-center': 'Left Center',
  'custom': 'Custom',
};

const POSITION_OPTIONS: WmPosition[] = [
  'top-left', 'top-center', 'top-right',
  'left-center', 'center', 'right-center',
  'bottom-left', 'bottom-center', 'bottom-right',
];

const PRESET_COLORS = [
  { name: 'Black', hex: '#000000' },
  { name: 'Red', hex: '#FF0000' },
  { name: 'Orange', hex: '#FF8C00' },
  { name: 'Amber', hex: '#F59E0B' },
  { name: 'Green', hex: '#16A34A' },
  { name: 'Blue', hex: '#2563EB' },
  { name: 'Purple', hex: '#7C3AED' },
  { name: 'Gray', hex: '#6B7280' },
];

// ─── 15 curated text watermark style presets ───
// One-tap looks for the user's OWN typed text (the text is never replaced —
// only style controls change; an empty box gets the preset's sample text).
// EVERY preset applies at full 100% opacity (user request) — subtlety comes
// from refined colors (soft slates, golds, blush) instead of transparency,
// which is how premium watermark packs keep their looks crisp in any viewer.
// Every value maps 1:1 onto an existing control and respects the slider
// bounds (opacity 10–100 step 5, rotation −180..180 step 5, size 8–144,
// spacing −3..15, padding 0–40, border width 0.5–10). Applying sets the
// activePresetId highlight; any manual tweak afterwards clears it (see the
// divergence effect) and the look simply becomes the user's custom one.
type TextPreset = {
  id: string;
  name: string;
  blurb: string;
  sampleText: string; // dropped in only when the text box is empty
  config: {
    fontId: string;
    bold: boolean;
    italic: boolean;
    underline: boolean;
    fontSize: number;
    color: string;
    opacity: number;
    position: WmPosition;
    mosaic: boolean;
    rotation: number;
    letterSpacing: number;
    bgEnabled: boolean;
    bgColor: string;
    bgPadding: number;
    borderEnabled: boolean;
    borderColor: string;
    borderWidth: number;
  };
};

const TEXT_PRESETS: TextPreset[] = [
  {
    id: 'classic-diagonal',
    name: 'Classic Diagonal',
    blurb: 'The pro standard — tracked red diagonal across the center.',
    sampleText: 'DRAFT',
    config: { fontId: 'helvetica', bold: true, italic: false, underline: false, fontSize: 64, color: '#DC2626', opacity: 100, position: 'center', mosaic: false, rotation: 45, letterSpacing: 6, bgEnabled: false, bgColor: '#FFFFFF', bgPadding: 4, borderEnabled: false, borderColor: '#000000', borderWidth: 1 },
  },
  {
    id: 'confidential-stamp',
    name: 'Confidential Stamp',
    blurb: 'Boxed typewriter stamp with a slight tilt — office classic.',
    sampleText: 'CONFIDENTIAL',
    config: { fontId: 'courier', bold: true, italic: false, underline: false, fontSize: 42, color: '#DC2626', opacity: 100, position: 'center', mosaic: false, rotation: -10, letterSpacing: 2, bgEnabled: true, bgColor: '#FFFFFF', bgPadding: 10, borderEnabled: true, borderColor: '#DC2626', borderWidth: 2 },
  },
  {
    id: 'ghost-slate',
    name: 'Ghost Slate',
    blurb: 'Oversized soft-slate ghost — the premium document look.',
    sampleText: 'DRAFT',
    config: { fontId: 'anton', bold: false, italic: false, underline: false, fontSize: 110, color: '#E5E7EB', opacity: 100, position: 'center', mosaic: false, rotation: 0, letterSpacing: 0, bgEnabled: false, bgColor: '#FFFFFF', bgPadding: 4, borderEnabled: false, borderColor: '#000000', borderWidth: 1 },
  },
  {
    id: 'spine-label',
    name: 'Spine Label',
    blurb: 'Sideways soft label down the edge, like a book spine.',
    sampleText: 'SAMPLE',
    config: { fontId: 'oswald', bold: false, italic: false, underline: false, fontSize: 56, color: '#D1D5DB', opacity: 100, position: 'right-center', mosaic: false, rotation: 90, letterSpacing: 10, bgEnabled: false, bgColor: '#FFFFFF', bgPadding: 4, borderEnabled: false, borderColor: '#000000', borderWidth: 1 },
  },
  {
    id: 'signature-gold',
    name: 'Signature Gold',
    blurb: 'Handwritten signature in champagne gold.',
    sampleText: 'Alex Morgan',
    config: { fontId: 'greatvibes', bold: false, italic: false, underline: false, fontSize: 56, color: '#B8860B', opacity: 100, position: 'center', mosaic: false, rotation: -10, letterSpacing: 0, bgEnabled: false, bgColor: '#FFFFFF', bgPadding: 4, borderEnabled: false, borderColor: '#000000', borderWidth: 1 },
  },
  {
    id: 'editorial-serif',
    name: 'Editorial Serif',
    blurb: 'Quiet charcoal serif — magazines would approve.',
    sampleText: 'Your Brand',
    config: { fontId: 'playfair', bold: false, italic: false, underline: false, fontSize: 44, color: '#1F2937', opacity: 100, position: 'bottom-center', mosaic: false, rotation: 0, letterSpacing: 0, bgEnabled: false, bgColor: '#FFFFFF', bgPadding: 4, borderEnabled: false, borderColor: '#000000', borderWidth: 1 },
  },
  {
    id: 'monogram-tag',
    name: 'Monogram Tag',
    blurb: 'Boxed caps label — fashion-house style, top-left.',
    sampleText: 'YOUR BRAND',
    config: { fontId: 'bebas', bold: false, italic: false, underline: false, fontSize: 22, color: '#111827', opacity: 100, position: 'top-left', mosaic: false, rotation: 0, letterSpacing: 6, bgEnabled: true, bgColor: '#FFFFFF', bgPadding: 8, borderEnabled: true, borderColor: '#111827', borderWidth: 1.5 },
  },
  {
    id: 'wedding-blush',
    name: 'Wedding Blush',
    blurb: 'Delicate rose script for invitations and events.',
    sampleText: 'With Love',
    config: { fontId: 'sacramento', bold: false, italic: false, underline: false, fontSize: 60, color: '#C76B84', opacity: 100, position: 'center', mosaic: false, rotation: 0, letterSpacing: 0, bgEnabled: false, bgColor: '#FFFFFF', bgPadding: 4, borderEnabled: false, borderColor: '#000000', borderWidth: 1 },
  },
  {
    id: 'studio-mark',
    name: 'Studio Mark',
    blurb: 'Small tracked studio mark in the bottom corner.',
    sampleText: 'Your Brand',
    config: { fontId: 'montserrat', bold: false, italic: false, underline: false, fontSize: 16, color: '#4B5563', opacity: 100, position: 'bottom-right', mosaic: false, rotation: 0, letterSpacing: 3, bgEnabled: false, bgColor: '#FFFFFF', bgPadding: 4, borderEnabled: false, borderColor: '#000000', borderWidth: 1 },
  },
  {
    id: 'mosaic-slate',
    name: 'Mosaic Slate',
    blurb: 'All-over soft-slate tiling for secure copies.',
    sampleText: 'SECURE COPY',
    config: { fontId: 'montserrat', bold: false, italic: false, underline: false, fontSize: 14, color: '#D1D5DB', opacity: 100, position: 'center', mosaic: true, rotation: 0, letterSpacing: 2, bgEnabled: false, bgColor: '#FFFFFF', bgPadding: 4, borderEnabled: false, borderColor: '#000000', borderWidth: 1 },
  },
  {
    id: 'legal-footer',
    name: 'Legal Footer',
    blurb: 'Underlined copyright line on every page.',
    sampleText: '© 2025 Your Company',
    config: { fontId: 'times', bold: true, italic: false, underline: true, fontSize: 30, color: '#374151', opacity: 100, position: 'bottom-center', mosaic: false, rotation: 0, letterSpacing: 0, bgEnabled: false, bgColor: '#FFFFFF', bgPadding: 4, borderEnabled: false, borderColor: '#000000', borderWidth: 1 },
  },
  {
    id: 'top-secret-banner',
    name: 'Top Secret Banner',
    blurb: 'Black-on-amber banner nobody can miss.',
    sampleText: 'TOP SECRET',
    config: { fontId: 'anton', bold: false, italic: false, underline: false, fontSize: 48, color: '#111827', opacity: 100, position: 'top-center', mosaic: false, rotation: 0, letterSpacing: 2, bgEnabled: true, bgColor: '#FCD34D', bgPadding: 6, borderEnabled: false, borderColor: '#000000', borderWidth: 1 },
  },
  {
    id: 'rose-pop',
    name: 'Rosé Pop',
    blurb: 'Playful pink statement for promos and drops.',
    sampleText: 'BIG SALE',
    config: { fontId: 'poppins', bold: true, italic: false, underline: false, fontSize: 48, color: '#DB2777', opacity: 100, position: 'center', mosaic: false, rotation: -15, letterSpacing: 0, bgEnabled: false, bgColor: '#FFFFFF', bgPadding: 4, borderEnabled: false, borderColor: '#000000', borderWidth: 1 },
  },
  {
    id: 'first-edition',
    name: 'First Edition',
    blurb: 'Aged sepia script for books, menus, keepsakes.',
    sampleText: 'First Edition',
    config: { fontId: 'satisfy', bold: false, italic: false, underline: false, fontSize: 42, color: '#78350F', opacity: 100, position: 'bottom-left', mosaic: false, rotation: -10, letterSpacing: 0, bgEnabled: false, bgColor: '#FFFFFF', bgPadding: 4, borderEnabled: false, borderColor: '#000000', borderWidth: 1 },
  },
  {
    id: 'approved-tag',
    name: 'Approved Tag',
    blurb: 'Green boxed APPROVED in the top corner.',
    sampleText: 'APPROVED',
    config: { fontId: 'inter', bold: true, italic: false, underline: false, fontSize: 14, color: '#16A34A', opacity: 100, position: 'top-right', mosaic: false, rotation: 0, letterSpacing: 3, bgEnabled: true, bgColor: '#FFFFFF', bgPadding: 6, borderEnabled: true, borderColor: '#16A34A', borderWidth: 1 },
  },
];

// ─── Font system (same-to-same with the Add Text tool) ───
// The full font registry lives in @/lib/pdf-fonts: 3 standard PDF fonts
// (Helvetica / Times / Courier — pdf-lib built-ins, support Bold+Italic via
// StandardFonts variants) plus 14 premium TTFs bundled in /public/fonts/
// (fetched same-origin on demand and embedded into the PDF via pdf-lib's
// embedFont + @pdf-lib/fontkit — no third-party API, still 100% browser-based).
// The categorized font picker below renders every font in its own typeface.

// Full WinAnsi sanitize is shared with the Add Text tool (declared above).

// (the layer type was removed together with the no-op "Under content" option)

// A logo (image) watermark ready to embed: original file name, embed-ready
// bytes (PNG or JPEG — the two formats pdf-lib embeds natively), a data URL
// for the live preview <img>, and the decoded natural pixel dimensions.
type LogoData = {
  name: string;
  bytes: Uint8Array;
  type: 'png' | 'jpg';
  dataUrl: string;
  w: number;
  h: number;
};

// FileReader data URL → embed-ready binary bytes.
function dataUrlToBytes(dataUrl: string): Uint8Array {
  const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// Displayed/embedded logo stamp size in pt — width = the user's slider value,
// height keeps the image's aspect ratio. Single source of truth shared by the
// live preview and the PDF engine so what you see is what gets drawn.
function logoStampDims(logo: { w: number; h: number }, widthPt: number): { w: number; h: number } {
  const w = Math.max(12, Math.min(1000, widthPt));
  return { w, h: w * (logo.h / logo.w) };
}

// Embed the uploaded logo into the PDF. PNG/JPEG go straight through pdf-lib's
// native embedders; rare encodings its own decoder rejects (interlaced PNG,
// CMYK / exotic progressive JPEG) fall back to a browser-canvas re-encode to
// PNG — still 100% client-side, nothing is uploaded anywhere.
async function embedLogoImage(pdfDoc: PDFDocument, logo: LogoData): Promise<PDFImage> {
  try {
    return logo.type === 'png' ? await pdfDoc.embedPng(logo.bytes) : await pdfDoc.embedJpg(logo.bytes);
  } catch {
    const img = new window.Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('The logo image could not be decoded.'));
      img.src = logo.dataUrl;
    });
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, logo.w);
    cv.height = Math.max(1, logo.h);
    const cx = cv.getContext('2d');
    if (!cx) throw new Error('The logo image could not be re-encoded.');
    cx.drawImage(img, 0, 0, cv.width, cv.height);
    return pdfDoc.embedPng(dataUrlToBytes(cv.toDataURL('image/png')));
  }
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let h = hex.replace('#', '').trim();
  // Expand 3-digit (and 4-digit #RGBA) shorthands — "#f00" used to parse as
  // one 2-digit pair and fall through to black. Non-hex pairs parse to NaN,
  // so every channel is NaN-guarded to 0 instead of poisoning rgb().
  if (h.length === 3 || h.length === 4) {
    h = Array.from(h)
      .map((c) => c + c)
      .join('')
      .slice(0, 6);
  }
  const m = h.match(/.{2}/g);
  if (!m || m.length < 3) return { r: 0, g: 0, b: 0 };
  const chan = (s: string) => {
    const n = parseInt(s, 16);
    return (Number.isNaN(n) ? 0 : Math.max(0, Math.min(255, n))) / 255;
  };
  return { r: chan(m[0]), g: chan(m[1]), b: chan(m[2]) };
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfWatermarkClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [wmText, setWmText] = useState<string>('DRAFT');
  const [fontSize, setFontSize] = useState<number>(48);
  const [color, setColor] = useState<string>('#FF0000');
  // Default 50% — a clearly visible classic watermark out of the box (30% read
  // as "almost invisible" on white pages; the slider still runs 10–100%).
  const [opacity, setOpacity] = useState<number>(50);
  const [position, setPosition] = useState<WmPosition>('center');
  // Free placement — set by DRAGGING the watermark in the live preview (or
  // clicking anywhere on the page), same-to-same with the Add Text tool.
  // PDF view-space points (x from left, y up from bottom). While set, the
  // 3×3 grid shows no active cell and the engine uses this exact anchor
  // instead of a zone. Picking a grid zone (or Reset) clears it.
  const [customPos, setCustomPos] = useState<{ x: number; y: number } | null>(null);
  const [isDraggingStamp, setIsDraggingStamp] = useState<boolean>(false);
  // Auto-hide selection frame — the dashed frame stays visible while the user
  // hovers, clicks or drags the watermark, and hides the moment they click
  // the empty page or stage, so the preview can be inspected clean. Hovering
  // the stamp frame brings it straight back (the frame keeps hit-testing).
  const [stampFrameActive, setStampFrameActive] = useState<boolean>(true);
  // True once a drag actually moved — lets the click-to-jump handler ignore
  // the click event that fires right after a drag ends.
  const stampDragMovedRef = useRef<boolean>(false);
  // Two-finger pinch state for frame zoom (start distance + start stamp size).
  const stampPinchRef = useRef<{ d0: number; s0: number } | null>(null);
  // Live anchor mirror (display px, top-left space) — refreshed on every
  // overlay render so a drag can start from the stamp's VISUAL position.
  const lastStampAnchorRef = useRef<{ x: number; y: number } | null>(null);
  // Grab offset in view-space points (anchor − pointer at drag start). Keeping
  // it means the watermark follows the cursor EXACTLY as grabbed — it never
  // jumps so its anchor snaps under the finger/cursor (the old jump bug).
  const dragGrabOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [rotation, setRotation] = useState<number>(45);
  // Mosaic — repeat the watermark across the whole page (position is ignored
  // while it's on; the 3×3 grid dims to show that).
  const [mosaic, setMosaic] = useState<boolean>(false);
  // ─── Font + style settings (same-to-same with the Add Text tool) ───
  // Default = Helvetica + Bold → identical look to the old 'HelveticaBold'
  // default, so nothing changes for users who never touch the font picker.
  const [fontId, setFontId] = useState<string>('helvetica');
  const [bold, setBold] = useState<boolean>(true);
  const [italic, setItalic] = useState<boolean>(false);
  const [underline, setUnderline] = useState<boolean>(false);
  // Background box behind the watermark text (drawn as a filled rectangle).
  const [bgEnabled, setBgEnabled] = useState<boolean>(false);
  const [bgColor, setBgColor] = useState<string>('#FFFFFF');
  const [bgPadding, setBgPadding] = useState<number>(4);
  // Border around the watermark text box (rectangle outline).
  const [borderEnabled, setBorderEnabled] = useState<boolean>(false);
  const [borderColor, setBorderColor] = useState<string>('#000000');
  const [borderWidth, setBorderWidth] = useState<number>(1);
  // Letter spacing (tracking) — drawn per character (see pdf-text-tracking);
  // pdf-lib has no charSpacing option, so tracking is implemented glyph-by-glyph.
  const [letterSpacing, setLetterSpacing] = useState<number>(0);
  // ─── Style presets: 15 curated one-tap looks ───
  // Tracks which preset is applied so its chip stays highlighted. Cleared by
  // the divergence effect below whenever a preset-controlled setting is
  // changed by hand (slider, font, zone, drag-to-place, Mosaic toggle…).
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  // ─── Watermark type: typed text OR uploaded logo image ───
  // Both modes share opacity, position (grid + drag/custom), rotation, and
  // Mosaic tiling; only the stamp painter differs (drawText vs drawImage).
  const [wmMode, setWmMode] = useState<'text' | 'image'>('text');
  const [logo, setLogo] = useState<LogoData | null>(null);
  const [logoBusy, setLogoBusy] = useState<boolean>(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [logoWidth, setLogoWidth] = useState<number>(120);
  // Live mirror for gesture handlers (pinch zoom reads the current value
  // without re-binding listeners mid-gesture).
  const logoWidthRef = useRef<number>(120);
  logoWidthRef.current = logoWidth;
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [logoDragOver, setLogoDragOver] = useState<boolean>(false);
  // ─── PDFCraft parity additions ───
  // Behind page content (PDFCraft behind: true): the stamp's content stream is
  // moved in front of the page's existing content streams after drawing, so
  // the watermark renders underneath the page's own text and images.
  const [behindPage, setBehindPage] = useState<boolean>(false);
  // Fit to page (PDFCraft font_size 0): the text size is computed per page so
  // the widest line spans about half the page diagonal (clamped 6-300 pt)
  // instead of the fixed slider value.
  const [fitToPage, setFitToPage] = useState<boolean>(false);
  // Watermark from a PDF page (PDFCraft file + file_page): removed per user
  // request — the tool now offers exactly two stamp types: Text and Logo.
  const [symbolsStripped, setSymbolsStripped] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false); // mobile-only settings drawer (same pattern as Merge PDF)
  // ─── Preview page navigation (user request: preview ANY page, not just 1) ──
  // 1-based page number the live preview renders. Prev/Next controls under the
  // preview box change it; a new file (or Start over) resets it to 1.
  const [previewPage, setPreviewPage] = useState<number>(1);
  // ─── Preview zoom — the same big/small bar the other PDF tools have ───
  // 1 = fit. Scales the whole preview box (canvas + overlay scale together;
  // the ratio-based placement math is zoom-safe). View-only — never affects
  // the exported PDF.
  const [previewZoom, setPreviewZoom] = useState<number>(1);
  // Resolved pdf.js document for the shared page-thumb rail. Reuses the
  // already-open document (zero extra memory, same-to-same with
  // PdfPagePreview); null clears the rail.
  const [railDoc, setRailDoc] = useState<PDFDocumentProxy | null>(null);
  // ─── Page targeting: stamp ALL pages (default) or only custom ranges ────
  // Default 'all' stamps every page (previous behavior, zero change).
  // 'custom' stamps the union of the added range chips (From–To + Apply,
  // same-to-same with the Splitter). Ranges are clamped/swapped on add, so a
  // chip can never be invalid — the engines re-clamp against the REAL loaded
  // page count, so stale state can never mismatch.
  const [pageScope, setPageScope] = useState<'all' | 'custom'>('all');
  const [wmRanges, setWmRanges] = useState<WmRange[]>([]);
  const [rangeFrom, setRangeFrom] = useState<number>(1);
  const [rangeTo, setRangeTo] = useState<number>(1);
  const wmScopePages = pageScope === 'custom' && numPages ? buildWmScope(wmRanges, numPages) : null;
  const pageScopeInvalid = pageScope === 'custom' && (!wmScopePages || wmScopePages.size === 0);
  const stampedCount = wmScopePages ? wmScopePages.size : (numPages ?? 0);
  const previewPageStamped = wmScopePages ? wmScopePages.has(previewPage) : true;
  // Instant drawer response: flip the drawer DOM synchronously in the tap frame.
  // React's async commit (measured ~40ms desktop dev; 100-300ms on phones) must
  // never delay the first animation frame. State stays the source of truth — the
  // re-render that follows writes the exact same values, so DOM and state agree.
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
  const fileInputRef = useRef<HTMLInputElement>(null) as RefObject<HTMLInputElement>;
  const resultBlobUrlRef = useRef<string | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  // ─── Live preview geometry (same-to-same with the Add Text preview) ───
  // previewDims = page-1 VIEW dimensions in PDF points (the pdf.js viewport
  // already includes /Rotate) — drives the preview box's real page aspect.
  // previewBoxW = measured on-screen width of that box (ResizeObserver) so
  // the overlay can scale pt→px with the exact ratio the engine uses.
  // textWpx = measured pixel width of the typed text in the preview font, so
  // right/center/middle anchoring and every Mosaic tile hug the REAL glyphs
  // instead of the old char-count guess.
  const [previewDims, setPreviewDims] = useState<{ w: number; h: number } | null>(null);
  const [previewBoxW, setPreviewBoxW] = useState<number>(0);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [textWpx, setTextWpx] = useState<number | null>(null);
  const previewBoxRef = useRef<HTMLDivElement | null>(null);
  const previewRoRef = useRef<ResizeObserver | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const stageRoRef = useRef<ResizeObserver | null>(null);
  const measSpanRef = useRef<HTMLSpanElement | null>(null);
  // Callback ref: the preview box mounts only after a file is uploaded, so
  // its listeners must attach on mount (not in a mount-time effect).
  // The same mount point also binds the non-passive wheel listener used for
  // frame zoom (see stampWheelHandlerRef). The bound-ref guard keeps exactly
  // ONE listener even when React StrictMode mounts → unmounts → remounts
  // the same DOM node in dev (otherwise every wheel tick zoomed twice).
  const stampWheelBoundRef = useRef<{ el: HTMLDivElement; fn: (e: WheelEvent) => void } | null>(null);
  const attachPreviewBox = useCallback((el: HTMLDivElement | null) => {
    previewBoxRef.current = el;
    previewRoRef.current?.disconnect();
    previewRoRef.current = null;
    if (stampWheelBoundRef.current) {
      stampWheelBoundRef.current.el.removeEventListener('wheel', stampWheelBoundRef.current.fn);
      stampWheelBoundRef.current = null;
    }
    if (el) {
      const fn = (e: WheelEvent) => stampWheelHandlerRef.current(e);
      el.addEventListener('wheel', fn, { passive: false });
      stampWheelBoundRef.current = { el, fn };
    }
    if (el && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        const w = entries[0]?.contentRect?.width ?? 0;
        setPreviewBoxW((prev) => (Math.abs(prev - w) < 0.5 ? prev : Math.round(w * 10) / 10));
      });
      ro.observe(el);
      previewRoRef.current = ro;
    }
  }, []);
  // Stage measurement (Edit PDF approach): observe the STABLE non-scrolling
  // wrapper — the scrollable page area inside it is absolutely positioned,
  // so scrollbars can never feed back into the fit measurement.
  const attachStage = useCallback((el: HTMLDivElement | null) => {
    stageRef.current = el;
    stageRoRef.current?.disconnect();
    stageRoRef.current = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        const r = entries[0]?.contentRect;
        const w = r?.width ?? 0;
        const h = r?.height ?? 0;
        setStageSize((prev) =>
          Math.abs(prev.w - w) < 0.5 && Math.abs(prev.h - h) < 0.5
            ? prev
            : { w: Math.round(w * 10) / 10, h: Math.round(h * 10) / 10 },
        );
      });
      ro.observe(el);
      stageRoRef.current = ro;
    }
  }, []);
  // Cache for fetched custom-font TTF ArrayBuffers — keyed by font id. The
  // PDFFont objects themselves are tied to a specific PDFDocument and can't
  // be cached, but the raw bytes can be reused across operations.
  const fontBytesCacheRef = useRef<Map<string, ArrayBuffer>>(new Map());

  const fontDef: FontDef = getFontById(fontId);

  // Live "will strip" notice — the standard-font engine removes characters the
  // WinAnsi charset can't encode; warn BEFORE export (the old flow only showed
  // the warning after the download, when the preview had been showing the
  // full text all along). Premium TTF fonts accept the full Latin set → never
  // strips. Line splits are exempt (\n is the line separator, not a glyph).
  const stripNotice = (() => {
    if (wmMode !== 'text' || !wmText.trim()) return false;
    const stdEnum = getStandardFontEnum(fontDef, bold, italic);
    const isStdPath = !!stdEnum || !(fontDef.source === 'custom' && fontDef.ttfFile);
    if (!isStdPath) return false;
    return wmText.split('\n').some((l) => sanitizeWinAnsi(l) !== l);
  })();

  // Auto-close the mobile settings drawer whenever the workspace leaves the file state
  useEffect(() => {
    if (!pdfFile || resultBlobUrl) setSettingsOpen(false);
  }, [pdfFile, resultBlobUrl]);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    };
  }, []);

  // ─── Render the SELECTED preview page to canvas (real preview, under the
  // watermark overlay). The parsed pdf.js document is cached per File so
  // flipping preview pages never re-parses the file (critical on 1000-page
  // PDFs). Every render cancels the previous task before touching the canvas
  // (pdf.js forbids two concurrent renders on one canvas), and switching
  // files / leaving the workspace destroys the document to free the worker's
  // memory — no leaks even after many page flips.
  // pdf.js v6 destroys the document through its LOADING TASK (the proxy has
  // no public destroy), so the cache keeps the task alongside its promise.
  const pdfjsDocEntryRef = useRef<{ key: File; task: PDFDocumentLoadingTask | null; docPromise: Promise<PDFDocumentProxy> } | null>(null);
  const getPdfjsDoc = useCallback((file: File): Promise<PDFDocumentProxy> => {
    const cached = pdfjsDocEntryRef.current;
    if (cached && cached.key === file) return cached.docPromise;
    const pdfjsPromise = (async () => {
      const pdfjs = await loadPdfjs();
      const buf = await file.arrayBuffer();
      return pdfjs.getDocument({ data: buf });
    })();
    const entry: { key: File; task: PDFDocumentLoadingTask | null; docPromise: Promise<PDFDocumentProxy> } = { key: file, task: null, docPromise: null as unknown as Promise<PDFDocumentProxy> };
    entry.docPromise = pdfjsPromise.then((t) => {
      entry.task = t;
      pdfjsDocEntryRef.current = entry;
      return t.promise;
    });
    pdfjsDocEntryRef.current = entry;
    // A failed load clears its own cache entry (the next call retries) and
    // destroys the loading task — the task holds the pdf.js worker document,
    // so skipping destroy() used to retain worker memory after a bad file.
    entry.docPromise.catch(() => {
      if (pdfjsDocEntryRef.current === entry) pdfjsDocEntryRef.current = null;
      try { entry.task?.destroy(); } catch { /* task not created yet */ }
    });
    // Destroy the previous file's document (frees the pdf.js worker memory).
    if (cached && cached.key !== file && cached.task) {
      cached.task.destroy().catch(() => {});
    }
    return entry.docPromise;
  }, []);
  const destroyPdfjsDoc = useCallback(() => {
    const cached = pdfjsDocEntryRef.current;
    pdfjsDocEntryRef.current = null;
    if (cached?.task) cached.task.destroy().catch(() => {});
  }, []);
  // Free the pdf.js worker document when the component unmounts (memory).
  useEffect(() => () => destroyPdfjsDoc(), [destroyPdfjsDoc]);

  useEffect(() => {
    let cancelled = false;
    let task: { cancel: () => void } | null = null;
    async function renderPreview() {
      if (!pdfFile) {
        setPreviewDims(null);
        setRailDoc(null);
        return;
      }
      const canvas = previewCanvasRef.current;
      if (!canvas) return;
      try {
        const doc = await getPdfjsDoc(pdfFile);
        if (cancelled) return;
        // Hand the open document to the shared thumb rail (multi-page docs
        // only render it) — same-to-same with PdfPagePreview.
        setRailDoc(doc);
        const pageNo = Math.max(1, Math.min(previewPage, doc.numPages));
        const page = await doc.getPage(pageNo);
        if (cancelled) return;
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) return;
        // Crop-PDF-grade render (longest side ≤1600, scale ≤2.5) so the page
        // stays crisp at the full-size preview box (same-to-same sizing).
        const viewportBase = page.getViewport({ scale: 1 });
        // Real VIEW dimensions in points for THIS page (pdf.js viewport
        // already includes /Rotate) — the preview box takes the true page
        // aspect and the overlay scales pt→px with the same ratio the
        // engine uses.
        setPreviewDims({ w: viewportBase.width, h: viewportBase.height });
        // View-only zoom: re-render sharper as the user zooms in (same
        // approach as Add Image) — base fit scale times zoom, capped for
        // memory safety on very large pages.
        const baseScale = Math.min(2.5, 1600 / Math.max(viewportBase.width, viewportBase.height));
        const scale = Math.min(baseScale * previewZoom, 5);
        const viewport = page.getViewport({ scale });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.maxWidth = '100%';
        canvas.style.maxHeight = '100%';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const renderTask = page.render({ canvas, canvasContext: ctx, viewport });
        task = renderTask;
        await renderTask.promise;
      } catch {
        // Render cancelled (page flip) or pdfjs failed — the watermark
        // overlay still shows on the last painted page
      }
    }
    void renderPreview();
    return () => {
      cancelled = true;
      try { task?.cancel(); } catch { /* already done */ }
    };
  }, [pdfFile, previewPage, previewZoom, getPdfjsDoc]);

  // ─── Preview font + scale (computed once per render, shared by the
  // measurer span, the overlay stamps, and the anchor math below) ───
  const previewCss = getPreviewFontCss(fontDef, bold, italic);
  // Premium fonts ship one weight — the browser synthesizes bold/italic the
  // same way the PDF engine simulates them (fill+stroke / slant), so what you
  // see matches the output. Standard fonts get their real CSS B/I.
  const effPreviewCss = fontDef.source === 'custom'
    ? { fontFamily: previewCss.fontFamily, fontWeight: bold ? 700 : 400, fontStyle: italic ? 'italic' : 'normal' }
    : previewCss;
  const viewWpt = previewDims?.w ?? 595;
  const viewHpt = previewDims?.h ?? 842;
  const previewScale = previewBoxW > 0 && viewWpt > 0 ? previewBoxW / viewWpt : 0;
  const previewFontPx = previewScale > 0 ? fontSize * previewScale : 0;
  // Fit-to-page size in page points (PDFCraft formula: half the page diagonal
  // divided by the text's width at 1 pt, clamped 6-300). Derived from the live
  // measurement so the overlay shows the exact size the engine draws.
  const fitFontSizePt = (() => {
    if (!fitToPage || !previewDims || !textWpx || previewFontPx <= 0 || previewScale <= 0) return null;
    const widest1pt = textWpx / previewFontPx; // px/px = pt per pt — preview fit now equals the engine fit
    return Math.max(6, Math.min(300, (Math.hypot(viewWpt, viewHpt) * 0.5) / Math.max(0.01, widest1pt)));
  })();
  const effFontSize = fitToPage && fitFontSizePt !== null ? fitFontSizePt : fontSize;
  // Live mirror for the corner-resize gesture: with Fit to page ON the VISUAL
  // size is effFontSize, not the raw slider value — resizing must scale from
  // what the user actually sees (the old code started from the raw value and
  // the stamp visibly shrank/jumped on the first drag step).
  const effFontSizeRef = useRef<number>(fontSize);
  effFontSizeRef.current = effFontSize;
  const effPreviewFontPx = effFontSize * previewScale;
  const effTextWpx = textWpx !== null && fontSize > 0 ? textWpx * (effFontSize / fontSize) : null;
  const previewLsPx = letterSpacing * previewScale;
  // Logo stamp display size — same pt→px 1:1 scaling as the text stamp, from
  // the shared logoStampDims (width slider + aspect ratio).
  const logoWpt = logo ? logoStampDims(logo, logoWidth).w : 0;
  const logoHpt = logo ? logoStampDims(logo, logoWidth).h : 0;
  const logoWpx = logoWpt * previewScale;
  const logoHpx = logoHpt * previewScale;

  // Measure the REAL rendered text width in the preview font (two-pass,
  // settled before paint): the overlay anchors — right/center/middle zones
  // and every Mosaic tile — use this instead of a char-count estimate, so
  // typed text sits properly left/right and the size slider drives the
  // preview 1:1 with what the PDF engine will draw.
  useLayoutEffect(() => {
    const el = measSpanRef.current;
    if (!el) return;
    const w = el.getBoundingClientRect().width / (previewZoom || 1); // fractional — offsetWidth rounds; divide out CSS zoom so measurement stays layout-px consistent with previewScale
    setTextWpx((prev) => (prev !== null && Math.abs(prev - w) < 0.5 ? prev : w));
  }, [wmText, fontId, bold, italic, letterSpacing, previewFontPx, previewDims, previewZoom]);

  // pt→display anchor computation — EXACT same zone/tile math as the drawing
  // engines (handleAddWatermark for text, handleAddLogoWatermark for logos),
  // mapped into preview space. In PDF space the anchor (vx, vy) sits at the
  // stamp's baseline-left (text) or unrotated bottom-left (logo); here it
  // becomes a top-left pixel position (text lifts its baseline onto it).
  // Generic in the stamp's unrotated pt size (Wpt × Hpt) so text and logo
  // share ONE proven implementation — the two modes cannot drift apart.
  const computeAnchorsFor = useCallback((Wpt: number, Hpt: number, opts?: { dropPt?: number; ascPt?: number }): Array<{ x: number; y: number }> => {
    if (!previewDims || previewScale <= 0 || Wpt <= 0 || Hpt <= 0) return [];
    // Multi-line support: the block hangs BELOW line 0's baseline by dropPt
    // (extra line boxes + descender), and its visible top sits ascPt above the
    // baseline. Defaults (dropPt 0, ascPt = Hpt) reduce EXACTLY to the
    // historical single-line formulas — logos and one-line stamps are unchanged.
    const dropPt = opts?.dropPt ?? 0;
    const ascPt = opts?.ascPt ?? Hpt;
    const dispH = viewHpt * previewScale;
    const marginPt = Math.max(8, Hpt * 0.3);
    const rad = (rotation * Math.PI) / 180;
    const c = Math.abs(Math.cos(rad));
    const s = Math.abs(Math.sin(rad));
    const rotW = Wpt * c + Hpt * s;
    const rotH = Wpt * s + Hpt * c;
    const toDisp = (vx: number, vy: number) => ({ x: vx * previewScale, y: dispH - vy * previewScale });
    if (!mosaic && customPos) {
      // Free placement (drag/click in the preview) — the stored view-space
      // anchor is used exactly as-is (clamped to the page), the same point
      // the PDF engine draws from.
      const vx = Math.max(0, Math.min(viewWpt, customPos.x));
      const vy = Math.max(0, Math.min(viewHpt, customPos.y));
      return [toDisp(vx, vy)];
    }
    if (mosaic) {
      // Same centered, overlap-free tile grid as the engines (incl. the
      // 200-tile safety valve that stretches spacing on tiny stamps).
      const gapX = Math.max(Hpt * 0.6, rotW * 0.55);
      const gapY = Math.max(Hpt * 0.8, rotH * 0.55);
      let stepX = Math.max(rotW + gapX, 12);
      let stepY = Math.max(rotH + gapY, 12);
      const tileCount = (span: number, step: number, tile: number) => Math.max(1, Math.floor((span - tile) / step) + 1);
      let nX = tileCount(viewWpt, stepX, rotW);
      let nY = tileCount(viewHpt, stepY, rotH);
      const MAX_TILES = 200;
      if (nX * nY > MAX_TILES) {
        const k = Math.sqrt((nX * nY) / MAX_TILES);
        stepX *= k;
        stepY *= k;
        nX = tileCount(viewWpt, stepX, rotW);
        nY = tileCount(viewHpt, stepY, rotH);
      }
      const gridW = (nX - 1) * stepX + rotW;
      const gridH = (nY - 1) * stepY + rotH;
      const startX = (viewWpt - gridW) / 2;
      const startY = (viewHpt - gridH) / 2;
      const out: Array<{ x: number; y: number }> = [];
      for (let ix = 0; ix < nX; ix++) {
        for (let iy = 0; iy < nY; iy++) {
          out.push(toDisp(startX + ix * stepX, startY + iy * stepY));
        }
      }
      return out;
    }
    let vx = 0;
    let vy = 0;
    switch (position) {
      case 'top-left': vx = marginPt; vy = viewHpt - marginPt - ascPt; break;
      case 'top-center': vx = (viewWpt - rotW) / 2; vy = viewHpt - marginPt - ascPt; break;
      case 'top-right': vx = viewWpt - marginPt - rotW; vy = viewHpt - marginPt - ascPt; break;
      case 'right-center': vx = viewWpt - marginPt - rotW; vy = (viewHpt - rotH) / 2 + dropPt; break;
      case 'bottom-right': vx = viewWpt - marginPt - rotW; vy = marginPt + dropPt; break;
      case 'bottom-center': vx = (viewWpt - rotW) / 2; vy = marginPt + dropPt; break;
      case 'bottom-left': vx = marginPt; vy = marginPt + dropPt; break;
      case 'left-center': vx = marginPt; vy = (viewHpt - rotH) / 2 + dropPt; break;
      case 'center':
      default: vx = (viewWpt - rotW) / 2; vy = (viewHpt - rotH) / 2 + dropPt; break;
    }
    return [toDisp(vx, vy)];
  }, [previewDims, previewScale, viewWpt, viewHpt, rotation, mosaic, customPos, position]);

  // Text stamps anchor at baseline-left with the measured pixel width
  // (scaled to the effective font size when Fit to page is on). Multi-line
  // text mirrors the engine's block model: extra line boxes hang below
  // line 0's baseline, and the zone math reserves the full block height.
  const computeStampAnchors = (): Array<{ x: number; y: number }> => {
    if (!previewDims || !effTextWpx || previewScale <= 0 || effPreviewFontPx <= 0) return [];
    const lc = Math.max(1, wmText.split('\n').length);
    const lineHpt = effFontSize * 1.2;
    const Hpt = lc > 1 ? effFontSize * 1.05 + (lc - 1) * lineHpt : effFontSize;
    const dropPt = lc > 1 ? (lc - 1) * lineHpt : 0;
    const ascPt = lc > 1 ? effFontSize * 0.85 : effFontSize;
    return computeAnchorsFor(effTextWpx / previewScale, Hpt, { dropPt, ascPt });
  };

  // Logo stamps anchor at the unrotated logo's bottom-left corner (the
  // pdf-lib drawImage pivot).
  const computeImageStampAnchors = (): Array<{ x: number; y: number }> => {
    if (!logo || previewScale <= 0) return [];
    const dims = logoStampDims(logo, logoWidth);
    return computeAnchorsFor(dims.w, dims.h);
  };

  // Style for one preview stamp — mirrors what the engine draws for that
  // stamp: real font (CSS B/I for standard fonts, browser-synthesized for
  // premium), scaled padding/border/underline/spacing, and rotation around
  // the text's own baseline-left point (the exact pivot pdf-lib uses).
  // `top` is the BASELINE position; translateY(-78%) lifts the line box so
  // its baseline (~78% down, same empirical ratio as the Add Text overlay)
  // sits exactly on that point, then rotate pivots around it — pdf-lib's
  // drawText rotates around the pen anchor too, so glyphs land where the
  // PDF puts them.
  const stampStyle = (ax: number, ay: number): React.CSSProperties => ({
    position: 'absolute',
    left: `${ax}px`,
    top: `${ay}px`,
    transformOrigin: '0 78%',
    transform: `translateY(-78%)${rotation !== 0 ? ` rotate(${-rotation}deg)` : ''}`,
    fontFamily: effPreviewCss.fontFamily,
    fontWeight: effPreviewCss.fontWeight,
    fontStyle: effPreviewCss.fontStyle,
    fontSize: `${effPreviewFontPx}px`,
    color,
    opacity: Math.max(0, Math.min(1, opacity / 100)),
    whiteSpace: 'pre',
    lineHeight: 1.2,
    letterSpacing: previewLsPx ? `${previewLsPx}px` : undefined,
    background: bgEnabled ? bgColor : undefined,
    padding: bgEnabled ? `${Math.max(0, bgPadding) * previewScale}px` : undefined,
    outline: borderEnabled ? `${Math.max(0.5, borderWidth) * previewScale}px solid ${borderColor}` : undefined,
    textDecoration: underline ? 'underline' : undefined,
    textDecorationThickness: `${Math.max(1, effPreviewFontPx / 18)}px`,
    textUnderlineOffset: `${effPreviewFontPx * 0.08}px`,
  });

  // Style for one preview LOGO stamp — mirrors page.drawImage: the image's
  // unrotated bottom-left corner sits on the anchor and rotation pivots
  // around exactly that point (transformOrigin '0 100%' + CSS angle
  // -rotation = pdf-lib's counterclockwise degrees). Visual only — the
  // straight selection frame on top carries all interaction.
  const imgStampStyle = (ax: number, ay: number): React.CSSProperties => ({
    position: 'absolute',
    left: `${ax}px`,
    top: `${ay - logoHpx}px`,
    width: `${logoWpx}px`,
    height: `${logoHpx}px`,
    transformOrigin: '0 100%',
    transform: rotation !== 0 ? `rotate(${-rotation}deg)` : undefined,
    opacity: Math.max(0, Math.min(1, opacity / 100)),
    userSelect: 'none',
    pointerEvents: 'none',
  });

  // ─── Load PDF to read page count ───
  const loadPdf = useCallback(async (file: File) => {
    const sizeErr = pdfSizeRejection(file.size, file.name);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    setIsReading(true);
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setNumPages(null);
    setPreviewPage(1);
    setPdfFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const buf = await file.arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('PDF is encrypted — password required');
      setNumPages(doc.getPageCount());
    } catch {
      setError('Could not read that PDF — damaged or password-protected.');
      setPdfFile(null);
      setNumPages(null);
    } finally {
      setIsReading(false);
    }
  }, []);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadPdf(file);
    e.target.value = '';
  }, [loadPdf]);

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

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type === 'application/pdf') {
          const file = items[i].getAsFile();
          if (file) {
            loadPdf(file);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadPdf]);

  // When any option changes, clear previous result so the user re-runs
  const clearResult = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setError(null);
  }, []);

  // ─── Undo / redo history (same-to-same with the Sign PDF tool) ───
  // Every committed setting change pushes the PREVIOUS snapshot; rapid
  // bursts (slider drags, typing) coalesce into ONE undo step after 350ms
  // of stillness. Undo/redo swap snapshots through the regular setters so
  // every derived effect (preset divergence, overlay anchoring, file-name
  // suggestion) reacts exactly as if the user had typed it by hand.
  const wmPastRef = useRef<WmSnapshot[]>([]);
  const wmFutureRef = useRef<WmSnapshot[]>([]);
  const [wmHistLen, setWmHistLen] = useState<{ past: number; future: number }>({ past: 0, future: 0 });
  // Bumped by every snapshot restore so the commit effect below re-runs even
  // when the restored key is identical to the current one (see applyWmSnapshot).
  const [wmRestoreNonce, setWmRestoreNonce] = useState<number>(0);
  const wmUndoRestoringRef = useRef(false);
  const wmLastKeyRef = useRef<string | null>(null);
  const wmLastSnapRef = useRef<WmSnapshot | null>(null);
  const wmCurrentSnapRef = useRef<WmSnapshot | null>(null);

  // Fingerprint for the logo (identity WITHOUT stringifying megabyte data
  // URLs) — name + dimensions + payload length catches upload/remove/replace.
  const wmLogoId = logo ? `${logo.name}|${logo.w}|${logo.h}|${logo.dataUrl.length}|${logo.type}` : null;

  // Change key — covers every snapshotted field (logo via fingerprint).
  const wmSnapKey = JSON.stringify({
    wmText, fontSize, color, opacity, position, customPos, rotation, mosaic,
    fontId, bold, italic, underline, bgEnabled, bgColor, bgPadding,
    borderEnabled, borderColor, borderWidth, letterSpacing, wmMode,
    logoId: wmLogoId, logoWidth, behindPage, fitToPage, symbolsStripped,
    pageScope, wmRanges,
  });

  const buildWmSnapshot = (): WmSnapshot => ({
    wmText, fontSize, color, opacity, position, customPos, rotation, mosaic,
    fontId, bold, italic, underline, bgEnabled, bgColor, bgPadding,
    borderEnabled, borderColor, borderWidth, letterSpacing, wmMode, logo,
    logoWidth, behindPage, fitToPage, symbolsStripped, activePresetId,
    pageScope, wmRanges,
  });
  wmCurrentSnapRef.current = buildWmSnapshot();

  // Commit bursts of changes into the undo stack (coalesced).
  useEffect(() => {
    if (wmUndoRestoringRef.current) {
      // A snapshot is being applied through the setters — adopt it as the
      // new baseline without recording another history step.
      wmLastKeyRef.current = wmSnapKey;
      wmLastSnapRef.current = wmCurrentSnapRef.current;
      wmUndoRestoringRef.current = false;
      return;
    }
    if (wmLastKeyRef.current === null) {
      wmLastKeyRef.current = wmSnapKey;
      wmLastSnapRef.current = wmCurrentSnapRef.current;
      return;
    }
    if (wmSnapKey === wmLastKeyRef.current) return;
    const prevSnap = wmLastSnapRef.current;
    const t = setTimeout(() => {
      if (prevSnap) {
        wmPastRef.current.push(prevSnap);
        if (wmPastRef.current.length > 100) wmPastRef.current.shift();
        wmFutureRef.current = [];
        setWmHistLen({ past: wmPastRef.current.length, future: 0 });
      }
      wmLastKeyRef.current = wmSnapKey;
      wmLastSnapRef.current = wmCurrentSnapRef.current;
    }, 350);
    return () => clearTimeout(t);
  }, [wmSnapKey, wmRestoreNonce]);

  // Apply a snapshot through the regular setters (never the wrapper
  // handlers — those push their own clearResult + preset divergence logic).
  const applyWmSnapshot = useCallback((s: WmSnapshot) => {
    wmUndoRestoringRef.current = true;
    setWmText(s.wmText);
    setFontSize(s.fontSize);
    setColor(s.color);
    setOpacity(s.opacity);
    setPosition(s.position);
    setCustomPos(s.customPos);
    setRotation(s.rotation);
    setMosaic(s.mosaic);
    setFontId(s.fontId);
    setBold(s.bold);
    setItalic(s.italic);
    setUnderline(s.underline);
    setBgEnabled(s.bgEnabled);
    setBgColor(s.bgColor);
    setBgPadding(s.bgPadding);
    setBorderEnabled(s.borderEnabled);
    setBorderColor(s.borderColor);
    setBorderWidth(s.borderWidth);
    setLetterSpacing(s.letterSpacing);
    setWmMode(s.wmMode);
    setLogo(s.logo);
    setLogoWidth(s.logoWidth);
    setBehindPage(s.behindPage);
    setFitToPage(s.fitToPage);
    setSymbolsStripped(s.symbolsStripped);
    setActivePresetId(s.activePresetId);
    setPageScope(s.pageScope);
    setWmRanges(s.wmRanges);
    // Bump a nonce so the history-commit effect re-runs EVEN WHEN the restored
    // state is identical to the current one (same wmSnapKey). Without it the
    // one-shot wmUndoRestoringRef stayed true forever and silently swallowed
    // the user's NEXT edit from the undo history.
    setWmRestoreNonce((v) => v + 1);
    clearResult();
  }, [clearResult]);

  const undoWm = useCallback(() => {
    const prev = wmPastRef.current.pop();
    if (!prev) return;
    if (wmCurrentSnapRef.current) wmFutureRef.current.push(wmCurrentSnapRef.current);
    applyWmSnapshot(prev);
    setWmHistLen({ past: wmPastRef.current.length, future: wmFutureRef.current.length });
  }, [applyWmSnapshot]);

  const redoWm = useCallback(() => {
    const nxt = wmFutureRef.current.pop();
    if (!nxt) return;
    if (wmCurrentSnapRef.current) wmPastRef.current.push(wmCurrentSnapRef.current);
    applyWmSnapshot(nxt);
    setWmHistLen({ past: wmPastRef.current.length, future: wmFutureRef.current.length });
  }, [applyWmSnapshot]);

  // ─── Custom-range chip actions (declared here because they clear the
  // stale result). Add the From–To inputs as a range chip (clamped +
  // swapped like the Splitter), then auto-advance the inputs to the next
  // page so adding "1–3" then "4–6" is two taps. Enter in either input
  // adds too.
  const addWmRange = useCallback(() => {
    if (!numPages) return;
    const r = clampWmRange(rangeFrom, rangeTo, numPages);
    setWmRanges((prev) => [...prev, r]);
    const next = Math.min(numPages, r.to + 1);
    setRangeFrom(next);
    setRangeTo(next);
    clearResult();
  }, [numPages, rangeFrom, rangeTo, clearResult]);
  const removeWmRange = useCallback((idx: number) => {
    setWmRanges((prev) => prev.filter((_, i) => i !== idx));
    clearResult();
  }, [clearResult]);
  const clearWmRanges = useCallback(() => {
    setWmRanges([]);
    setRangeFrom(1);
    setRangeTo(1);
    clearResult();
  }, [clearResult]);

  const onTextChange = useCallback((v: string) => { setWmText(v); clearResult(); }, [clearResult]);
  const onFontSizeChange = useCallback((v: number) => { setFontSize(v); clearResult(); }, [clearResult]);
  // Live font-size mirror for gesture handlers (pinch zoom reads the current
  // value without re-binding listeners mid-gesture).
  const fontSizeRef = useRef<number>(fontSize);
  fontSizeRef.current = fontSize;
  // Zoom the watermark straight from the preview frame (wheel / pinch) —
  // clamps match the sliders (text font 8–144 pt, logo width 24–432 pt).
  const zoomStampSize = useCallback((steps: number) => {
    if (wmMode === 'image') setLogoWidth((w) => Math.max(24, Math.min(432, Math.round(w + steps))));
    else setFontSize((fs) => Math.max(8, Math.min(144, Math.round(fs + steps))));
    clearResult();
  }, [wmMode, clearResult]);
  const onColorChange = useCallback((v: string) => { setColor(v); clearResult(); }, [clearResult]);
  const onOpacityChange = useCallback((v: number) => { setOpacity(v); clearResult(); }, [clearResult]);
  const onPositionChange = useCallback((v: WmPosition) => { setPosition(v); setCustomPos(null); clearResult(); }, [clearResult]);

  // ─── PDFCraft parity change handlers ───
  const onBehindPageChange = useCallback((v: boolean) => { setBehindPage(v); clearResult(); }, [clearResult]);
  const onFitToPageChange = useCallback((v: boolean) => { setFitToPage(v); clearResult(); }, [clearResult]);

  // ─── Watermark type + logo image handlers ───
  const onWmModeChange = useCallback((v: 'text' | 'image') => { setWmMode(v); clearResult(); }, [clearResult]);
  const onLogoWidthChange = useCallback((v: number) => { setLogoWidth(v); clearResult(); }, [clearResult]);
  const removeLogo = useCallback(() => { setLogo(null); setLogoError(null); clearResult(); }, [clearResult]);
  // Logo upload (100% client-side): reads the image with FileReader, decodes
  // its natural size, and stores embed-ready bytes — PNG and JPEG are kept
  // as-is (pdf-lib embeds them natively, transparency preserved); every other
  // browser-decodable type (WebP, GIF, BMP, SVG) and oversized files (>4 MB
  // or >2000 px on the long side) are re-encoded through a canvas so the
  // watermarked PDF stays small. Nothing ever leaves the device.
  const processLogoFile = useCallback(async (file: File) => {
    setLogoError(null);
    const looksImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(file.name);
    if (!looksImage) {
      setLogoError('Please pick an image file — PNG, JPG, WebP, GIF, BMP, or SVG.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setLogoError('Image too large — pick a logo under 20 MB.');
      return;
    }
    setLogoBusy(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result));
        fr.onerror = () => reject(new Error('read-failed'));
        fr.readAsDataURL(file);
      });
      const img = new window.Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('decode-failed'));
        img.src = dataUrl;
      });
      const natW = img.naturalWidth || img.width;
      const natH = img.naturalHeight || img.height;
      if (!natW || !natH) throw new Error('no-dimensions');
      const isPng = file.type === 'image/png';
      const isJpg = file.type === 'image/jpeg';
      const MAX_SIDE = 2000;
      const needsReencode = (!isPng && !isJpg) || file.size > 4 * 1024 * 1024 || Math.max(natW, natH) > MAX_SIDE;
      if (needsReencode) {
        const scale = Math.min(1, MAX_SIDE / Math.max(natW, natH));
        const cw = Math.max(1, Math.round(natW * scale));
        const ch = Math.max(1, Math.round(natH * scale));
        const cv = document.createElement('canvas');
        cv.width = cw;
        cv.height = ch;
        const cx = cv.getContext('2d');
        if (!cx) throw new Error('canvas-failed');
        cx.drawImage(img, 0, 0, cw, ch);
        if (isJpg) {
          // Photos stay JPEG so the PDF does not balloon — no transparency to lose.
          const jpgUrl = cv.toDataURL('image/jpeg', 0.92);
          setLogo({ name: file.name, bytes: dataUrlToBytes(jpgUrl), type: 'jpg', dataUrl: jpgUrl, w: cw, h: ch });
        } else {
          const pngUrl = cv.toDataURL('image/png');
          setLogo({ name: file.name, bytes: dataUrlToBytes(pngUrl), type: 'png', dataUrl: pngUrl, w: cw, h: ch });
        }
      } else {
        const raw = new Uint8Array(await file.arrayBuffer());
        setLogo({ name: file.name, bytes: raw, type: isPng ? 'png' : 'jpg', dataUrl, w: natW, h: natH });
      }
      clearResult();
    } catch {
      setLogoError('Could not read that image — try a PNG or JPG.');
    } finally {
      setLogoBusy(false);
    }
  }, [clearResult]);
  const handleLogoInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void processLogoFile(file);
    e.target.value = '';
  }, [processLogoFile]);
  const handleLogoDrop = useCallback((e: React.DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setLogoDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processLogoFile(file);
  }, [processLogoFile]);
  const handleLogoDragOver = useCallback((e: React.DragEvent<HTMLButtonElement>) => { e.preventDefault(); setLogoDragOver(true); }, []);
  const handleLogoDragLeave = useCallback((e: React.DragEvent<HTMLButtonElement>) => { e.preventDefault(); setLogoDragOver(false); }, []);

  // ─── Drag / click placement in the live preview (same-to-same with Add Text) ───
  // Convert a mouse/touch client coordinate → PDF view-space points using the
  // preview box's on-screen rect (it carries the real page aspect).
  const previewBoxToView = useCallback((clientX: number, clientY: number): { x: number; y: number } | null => {
    const el = previewBoxRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    return {
      x: Math.max(0, Math.min(viewWpt, (px / rect.width) * viewWpt)),
      y: Math.max(0, Math.min(viewHpt, viewHpt - (py / rect.height) * viewHpt)),
    };
  }, [viewWpt, viewHpt]);

  // Click anywhere on the page preview to JUMP the watermark there (fast
  // placement); dragging the stamp itself fine-tunes. Ignored while Mosaic
  // repeats the stamp (position is meaningless there) and for clicks that
  // end a drag.
  const handlePreviewClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (mosaic || isDraggingStamp || stampDragMovedRef.current) return;
    // Click-to-jump only — the selection frame stays visible so the watermark
    // is always easy to find and drag (fix: frame no longer auto-hides).
    const pt = previewBoxToView(e.clientX, e.clientY);
    if (!pt) return;
    setCustomPos({ x: Math.round(pt.x), y: Math.round(pt.y) });
    clearResult();
  }, [mosaic, isDraggingStamp, previewBoxToView, clearResult]);

  const onRotationChange = useCallback((v: number) => { setRotation(v); clearResult(); }, [clearResult]);

  // Drag / pinch the selection frame: mousedown/touchstart on it →
  // document-level move updates the anchor in real time, release ends. Same
  // gesture model as the Add Text overlay, with one fix: the GRAB OFFSET is
  // captured at drag start (anchor − pointer), so the watermark follows the
  // cursor exactly as grabbed and NEVER jumps so its anchor snaps under the
  // finger/cursor. Starting with TWO fingers is a pinch-zoom instead of a
  // drag — the finger distance scales the font size (8–144 pt clamp).
  const handleStampDragStart = useCallback((e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (mosaic || (wmMode === 'text' ? !wmText.trim() : !logo)) return;
    e.preventDefault();
    e.stopPropagation();
    // Clicking or grabbing the watermark always (re)shows the selection frame.
    setStampFrameActive(true);
    stampDragMovedRef.current = false;
    setIsDraggingStamp(true);
    const startTouches = 'touches' in e ? Array.from(e.touches) : null;
    if (startTouches && startTouches.length >= 2) {
      stampPinchRef.current = {
        d0: Math.max(1, Math.hypot(startTouches[0].clientX - startTouches[1].clientX, startTouches[0].clientY - startTouches[1].clientY)),
        s0: wmMode === 'image' ? logoWidthRef.current : fontSizeRef.current,
      };
    }
    // Grab-offset fix: remember where the user grabbed RELATIVE to the stamp
    // anchor (view-space points) so the stamp tracks the pointer 1:1.
    const mx0 = startTouches ? startTouches[0]?.clientX ?? 0 : (e as React.MouseEvent).clientX;
    const my0 = startTouches ? startTouches[0]?.clientY ?? 0 : (e as React.MouseEvent).clientY;
    const startPt = previewBoxToView(mx0, my0);
    const anchorDisp = lastStampAnchorRef.current;
    if (startPt && anchorDisp && previewScale > 0) {
      const anchorView = { x: anchorDisp.x / previewScale, y: viewHpt - anchorDisp.y / previewScale };
      dragGrabOffsetRef.current = { x: anchorView.x - startPt.x, y: anchorView.y - startPt.y };
    } else {
      dragGrabOffsetRef.current = { x: 0, y: 0 };
    }
    const twoFingerDist = (ev: MouseEvent | TouchEvent) => {
      if (!('touches' in ev) || ev.touches.length < 2) return 0;
      return Math.hypot(ev.touches[0].clientX - ev.touches[1].clientX, ev.touches[0].clientY - ev.touches[1].clientY);
    };
    const onMove = (ev: MouseEvent | TouchEvent) => {
      stampDragMovedRef.current = true;
      if (stampPinchRef.current) {
        // Pinch-zoom in progress: finger distance scales the stamp size
        // (logo width in logo mode, font size in text mode).
        const d = twoFingerDist(ev);
        if (d > 0) {
          const scaled = Math.round((stampPinchRef.current.s0 * d) / stampPinchRef.current.d0);
          if (wmMode === 'image') setLogoWidth(Math.max(24, Math.min(432, scaled)));
          else setFontSize(Math.max(8, Math.min(144, scaled)));
          clearResult();
        }
        return;
      }
      const mx = 'touches' in ev ? ev.touches[0]?.clientX ?? 0 : (ev as MouseEvent).clientX;
      const my = 'touches' in ev ? ev.touches[0]?.clientY ?? 0 : (ev as MouseEvent).clientY;
      const pt = previewBoxToView(mx, my);
      if (!pt) return;
      setCustomPos({
        x: Math.round(Math.max(0, Math.min(viewWpt, pt.x + dragGrabOffsetRef.current.x))),
        y: Math.round(Math.max(0, Math.min(viewHpt, pt.y + dragGrabOffsetRef.current.y))),
      });
    };
    const onUp = () => {
      setIsDraggingStamp(false);
      stampPinchRef.current = null;
      if (stampDragMovedRef.current) clearResult();
      // Reset the moved-flag AFTER the click event that trails this mouseup
      // has been seen (the click handler uses it to ignore drag-ending
      // clicks) — otherwise every later click-to-jump stays blocked.
      setTimeout(() => { stampDragMovedRef.current = false; }, 0);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onUp);
      document.removeEventListener('touchcancel', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onUp);
    document.addEventListener('touchcancel', onUp);
  }, [mosaic, wmMode, wmText, logo, previewBoxToView, previewScale, viewWpt, viewHpt, clearResult]);

  // ─── Drag-to-rotate handle on the selection frame ───
  // A small round handle at the frame's bottom edge: grabbing it and moving
  // the pointer turns the watermark around the frame's center — the pointer
  // angle IS the angle. Tapping the frame's rotate chip (above) adds 15° per
  // tap; Shift + scroll over the frame turns in 5° steps.
  const handleRotateDragStart = useCallback((e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (mosaic || (wmMode === 'text' ? !wmText.trim() : !logo)) return;
    e.preventDefault();
    e.stopPropagation();
    setStampFrameActive(true);
    setIsDraggingStamp(true);
    const frameEl = (e.currentTarget as HTMLElement).closest('[data-stamp-frame]') as HTMLElement | null;
    const rect = frameEl?.getBoundingClientRect();
    const cx = rect ? rect.left + rect.width / 2 : 0;
    const cy = rect ? rect.top + rect.height / 2 : 0;
    const pointerOf = (ev: MouseEvent | TouchEvent): { x: number; y: number } | null => {
      const p = 'touches' in ev ? ev.touches[0] : (ev as MouseEvent);
      return p ? { x: p.clientX, y: p.clientY } : null;
    };
    const first = pointerOf('touches' in e ? (e as React.TouchEvent) : (e as React.MouseEvent));
    const startAngle = first ? Math.atan2(first.y - cy, first.x - cx) : 0;
    const startRotation = rotation;
    let moved = false;
    const onMove = (ev: MouseEvent | TouchEvent) => {
      const p = pointerOf(ev);
      if (!p) return;
      moved = true;
      stampDragMovedRef.current = true;
      const ang = Math.atan2(p.y - cy, p.x - cx);
      // Screen atan2 grows CLOCKWISE (y-down). The preview stamps rotate with
      // CSS rotate(-rotation), so the stamp follows the pointer when the
      // rotation decreases by the pointer-angle delta.
      const delta = ((ang - startAngle) * 180) / Math.PI;
      const next = ((startRotation - delta + 180) % 360 + 360) % 360 - 180;
      onRotationChange(Math.round(next));
    };
    const onUp = () => {
      setIsDraggingStamp(false);
      if (moved) clearResult();
      setTimeout(() => { stampDragMovedRef.current = false; }, 0);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onUp);
      document.removeEventListener('touchcancel', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onUp);
    document.addEventListener('touchcancel', onUp);
  }, [mosaic, wmMode, wmText, logo, rotation, onRotationChange, clearResult]);

  // ─── Corner resize handles on the selection frame (Sign-PDF parity) ───
  // Grabbing any white corner handle and dragging scales the stamp from the
  // OPPOSITE corner — the same aspect-locked gesture the Sign tool's
  // selection uses (size0 × distance ratio, clamped to the slider bounds).
  // Text mode scales the font size (8–144 pt), logo mode the logo width
  // (24–432 pt); manual sizing turns fit-to-page off so the drag always wins.
  const handleCornerResizeStart = useCallback((e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (mosaic || (wmMode === 'text' ? !wmText.trim() : !logo)) return;
    const frameEl = (e.currentTarget as HTMLElement).closest('[data-stamp-frame]') as HTMLElement | null;
    const rect = frameEl?.getBoundingClientRect();
    if (!rect) return;
    e.preventDefault();
    e.stopPropagation();
    setStampFrameActive(true);
    setIsDraggingStamp(true);
    stampDragMovedRef.current = true; // the trailing click must never jump the stamp
    const corner = (e.currentTarget as HTMLElement).getAttribute('data-stamp-corner') || 'se';
    const anchor = ({
      nw: { x: rect.right, y: rect.bottom },
      ne: { x: rect.left, y: rect.bottom },
      sw: { x: rect.right, y: rect.top },
      se: { x: rect.left, y: rect.top },
    } as Record<string, { x: number; y: number }>)[corner] || { x: rect.left, y: rect.top };
    const pointerOf = (ev: MouseEvent | TouchEvent): { x: number; y: number } | null => {
      const p = 'touches' in ev ? ev.touches[0] : (ev as MouseEvent);
      return p ? { x: p.clientX, y: p.clientY } : null;
    };
    const first = pointerOf('touches' in e ? (e as React.TouchEvent) : (e as React.MouseEvent));
    const startDist = Math.max(4, first ? Math.hypot(first.x - anchor.x, first.y - anchor.y) : 4);
    // Base size = what the user SEES right now: with Fit to page ON the text
    // renders at effFontSize, not the raw slider value — scaling from the raw
    // value made the stamp jump/shrink on the first drag step.
    const size0 = wmMode === 'image'
      ? logoWidthRef.current
      : (fitToPage ? Math.max(8, effFontSizeRef.current) : fontSizeRef.current);
    let moved = false;
    const onMove = (ev: MouseEvent | TouchEvent) => {
      const p = pointerOf(ev);
      if (!p) return;
      moved = true;
      stampDragMovedRef.current = true;
      const d = Math.max(4, Math.hypot(p.x - anchor.x, p.y - anchor.y));
      const scaled = Math.round(size0 * Math.max(0.05, d / startDist));
      if (wmMode === 'image') setLogoWidth(Math.max(24, Math.min(432, scaled)));
      else {
        if (fitToPage) setFitToPage(false); // manual size wins over auto-fit
        setFontSize(Math.max(8, Math.min(144, scaled)));
      }
    };
    const onUp = () => {
      setIsDraggingStamp(false);
      if (moved) clearResult();
      setTimeout(() => { stampDragMovedRef.current = false; }, 0);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onUp);
      document.removeEventListener('touchcancel', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onUp);
    document.addEventListener('touchcancel', onUp);
  }, [mosaic, wmMode, wmText, logo, fitToPage, clearResult]);

  // ─── On-frame controls: Sign-PDF-style direct handles ───
  // Four white corner handles (drag to make the stamp bigger or smaller from
  // the opposite corner) and a round drag-to-rotate knob on a short stem
  // floating above the top edge — every watermark adjustment is available
  // right on the preview, with no sidebar trip (touch friendly). Handles stop
  // propagation so grabbing them never starts a frame drag or a click-to-jump.
  const stopFrameBubbling = (e: React.SyntheticEvent) => { e.stopPropagation(); };
  const stampFrameControls = (compact: boolean) => {
    const s = compact ? 10 : 12;
    const half = s / 2;
    const handleStyle = (left: number | string, top: number | string): React.CSSProperties => ({
      position: 'absolute',
      left,
      top,
      width: s,
      height: s,
      marginLeft: -half,
      marginTop: -half,
      background: '#ffffff',
      border: '1.5px solid #dc2626',
      borderRadius: 2,
      boxShadow: '0 1px 3px rgba(0,0,0,0.25)',
      zIndex: 10,
      touchAction: 'none',
      pointerEvents: 'auto',
    });
    const sizeLabel = wmMode === 'image' ? 'Drag to resize the logo — bigger or smaller' : 'Drag to resize the watermark — bigger or smaller';
    const mkCorner = (k: 'nw' | 'ne' | 'sw' | 'se', left: number | string, top: number | string, cursor: string) => (
      <div
        key={k}
        data-stamp-corner={k}
        role="button"
        tabIndex={-1}
        aria-label={sizeLabel}
        title={sizeLabel}
        onMouseDown={handleCornerResizeStart}
        onTouchStart={handleCornerResizeStart}
        onClick={stopFrameBubbling}
        className={cursor}
        style={handleStyle(left, top)}
      />
    );
    return (
      <>
        {mkCorner('nw', 0, 0, 'cursor-nwse-resize')}
        {mkCorner('ne', '100%', 0, 'cursor-nesw-resize')}
        {mkCorner('sw', 0, '100%', 'cursor-nesw-resize')}
        {mkCorner('se', '100%', '100%', 'cursor-nwse-resize')}
        {/* Rotation knob — floats on a stem above the top edge, sign-tool style */}
        <div
          className="absolute left-1/2 z-10 flex flex-col items-center"
          style={{ top: 0, transform: 'translate(-50%, -100%)', pointerEvents: 'none' }}
        >
          <div
            data-stamp-rotate
            role="slider"
            tabIndex={0}
            aria-label="Drag to rotate the watermark — up is straight, a full circle turns it all the way around"
            aria-valuemin={-180}
            aria-valuemax={180}
            aria-valuenow={rotation}
            title="Drag to rotate"
            onMouseDown={handleRotateDragStart}
            onTouchStart={handleRotateDragStart}
            onKeyDown={(e) => {
              // Keyboard parity for the slider role: arrows turn in 5° steps
              // (same granularity as Shift+scroll and the sidebar slider).
              if (mosaic) return;
              const norm = (v: number) => (((v + 180) % 360) + 360) % 360 - 180;
              let next: number | null = null;
              if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = rotation - 5;
              else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = rotation + 5;
              else if (e.key === 'Home') next = -180;
              else if (e.key === 'End') next = 180;
              if (next === null) return;
              e.preventDefault();
              e.stopPropagation();
              onRotationChange(norm(next));
            }}
            onClick={stopFrameBubbling}
            className={'inline-flex items-center justify-center rounded-full border-[1.5px] border-red-600 bg-white shadow-md cursor-grab active:cursor-grabbing ' + (compact ? 'h-3.5 w-3.5' : 'h-4 w-4')}
            style={{ touchAction: 'none', pointerEvents: 'auto' }}
          >
            <RotateCw className={(compact ? 'h-2 w-2' : 'h-2.5 w-2.5') + ' text-red-600'} />
          </div>
          <div className="w-0 border-l-[1.5px] border-dashed border-red-600" style={{ height: compact ? 10 : 14 }} />
        </div>
      </>
    );
  };

  // Wheel zoom on the selection frame — zooms ONLY when the cursor hovers
  // the frame itself (checked via [data-stamp-frame]); elsewhere the page
  // scrolls normally. Attached as a non-passive native listener on the
  // preview box (React's root wheel listener is passive, so preventDefault
  // inside onWheel would not stop the scroll). The handler reads fresh state
  // through a ref because the box outlives re-renders.
  const stampWheelHandlerRef = useRef<(e: WheelEvent) => void>(() => {});
  stampWheelHandlerRef.current = (e: WheelEvent) => {
    if (mosaic || (wmMode === 'text' ? !wmText.trim() : !logo)) return;
    if (!(e.target instanceof Element) || !e.target.closest('[data-stamp-frame]')) return;
    e.preventDefault();
    // Shift + scroll over the frame turns the watermark in 5° steps — a
    // direct rotate gesture that never leaves the preview.
    if (e.shiftKey) {
      const next = ((rotation + (e.deltaY < 0 ? 5 : -5) + 180) % 360 + 360) % 360 - 180;
      onRotationChange(next);
      return;
    }
    zoomStampSize(e.deltaY < 0 ? 2 : -2);
  };
  const onMosaicChange = useCallback((v: boolean) => { setMosaic(v); clearResult(); }, [clearResult]);
  // Font + style change handlers (clear the stale result, same as every other option)
  const onFontChange = useCallback((v: string) => { setFontId(v); clearResult(); }, [clearResult]);
  const onBoldChange = useCallback((v: boolean) => { setBold(v); clearResult(); }, [clearResult]);
  const onItalicChange = useCallback((v: boolean) => { setItalic(v); clearResult(); }, [clearResult]);
  const onUnderlineChange = useCallback((v: boolean) => { setUnderline(v); clearResult(); }, [clearResult]);
  const onBgEnabledChange = useCallback((v: boolean) => { setBgEnabled(v); clearResult(); }, [clearResult]);
  const onBgColorChange = useCallback((v: string) => { setBgColor(v); clearResult(); }, [clearResult]);
  const onBgPaddingChange = useCallback((v: number) => { setBgPadding(v); clearResult(); }, [clearResult]);
  const onBorderEnabledChange = useCallback((v: boolean) => { setBorderEnabled(v); clearResult(); }, [clearResult]);
  const onBorderColorChange = useCallback((v: string) => { setBorderColor(v); clearResult(); }, [clearResult]);
  const onBorderWidthChange = useCallback((v: number) => { setBorderWidth(v); clearResult(); }, [clearResult]);
  const onLetterSpacingChange = useCallback((v: number) => { setLetterSpacing(v); clearResult(); }, [clearResult]);

  // ─── Style presets: one-tap curated looks ───
  // Applies the preset's full recipe to the CURRENTLY TYPED text — the text
  // is the user's own and is never replaced (an empty box gets the preset's
  // sample so the result is never blank). Every value is a plain existing
  // control, so the user can keep fine-tuning afterwards.
  const applyPreset = useCallback((preset: TextPreset) => {
    const c = preset.config;
    if (!wmText.trim()) setWmText(preset.sampleText);
    setFontId(c.fontId);
    setBold(c.bold);
    setItalic(c.italic);
    setUnderline(c.underline);
    setFontSize(c.fontSize);
    setColor(c.color);
    setOpacity(c.opacity);
    setPosition(c.position);
    setMosaic(c.mosaic);
    setRotation(c.rotation);
    setLetterSpacing(c.letterSpacing);
    setBgEnabled(c.bgEnabled);
    setBgColor(c.bgColor);
    setBgPadding(c.bgPadding);
    setBorderEnabled(c.borderEnabled);
    setBorderColor(c.borderColor);
    setBorderWidth(c.borderWidth);
    setCustomPos(null);
    setActivePresetId(preset.id);
    clearResult();
  }, [wmText, clearResult]);

  // Truthful highlight: the active preset chip stays lit only while every
  // preset-controlled setting still matches the preset exactly. Any manual
  // tweak drops the highlight — the look is now the user's custom one.
  useEffect(() => {
    if (!activePresetId) return;
    const preset = TEXT_PRESETS.find((p) => p.id === activePresetId);
    if (!preset) {
      setActivePresetId(null);
      return;
    }
    const c = preset.config;
    const matches =
      fontId === c.fontId &&
      bold === c.bold &&
      italic === c.italic &&
      underline === c.underline &&
      fontSize === c.fontSize &&
      color.toLowerCase() === c.color.toLowerCase() &&
      opacity === c.opacity &&
      position === c.position &&
      mosaic === c.mosaic &&
      rotation === c.rotation &&
      letterSpacing === c.letterSpacing &&
      bgEnabled === c.bgEnabled &&
      bgColor.toLowerCase() === c.bgColor.toLowerCase() &&
      bgPadding === c.bgPadding &&
      borderEnabled === c.borderEnabled &&
      borderColor.toLowerCase() === c.borderColor.toLowerCase() &&
      borderWidth === c.borderWidth &&
      customPos === null;
    if (!matches) setActivePresetId(null);
  }, [activePresetId, fontId, bold, italic, underline, fontSize, color, opacity, position, mosaic, rotation, letterSpacing, bgEnabled, bgColor, bgPadding, borderEnabled, borderColor, borderWidth, customPos]);

  // ─── Add watermark using pdf-lib drawText ───
  // Same drawing engine as the Add Text tool: standard fonts with Bold/Italic
  // variants, premium TTF fonts embedded via @pdf-lib/fontkit, optional
  // background box, border, underline, letter spacing, and page-rotation
  // compensation (/Rotate 90/180/270) so the stamp lands in the chosen zone
  // and stays upright on rotated pages too.
  const handleAddWatermark = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    if (!wmText.trim()) {
      setError('Type the watermark text first.');
      return;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    setSymbolsStripped(false);
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    try {
      const { PDFDocument, StandardFonts, rgb, degrees, TextRenderingMode, pushGraphicsState, popGraphicsState, beginText, endText, setFillingColor, setStrokingColor, setTextRenderingMode, setLineWidth, setFontAndSize, rotateAndSkewTextRadiansAndTranslate, showText, setGraphicsState, PDFName, PDFArray } = await import('pdf-lib');
      // @pdf-lib/fontkit is required to embed custom TTF fonts (Dancing Script,
      // Great Vibes, etc). Standard pdf-lib fonts don't need it, but registering
      // it eagerly is harmless and means premium fonts Just Work when picked.
      const fontkit = (await import('@pdf-lib/fontkit')).default;
      setProgressLabel('Reading file...');
      setProgress(20);
      const bytes = await pdfFile.arrayBuffer();
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (pdfDoc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');

      // ─── Page targeting — validated BEFORE any expensive work (font fetch /
      // embed used to run first, so an empty scope wasted seconds before the
      // error). An empty scope can't happen through the UI (the action button
      // is disabled until a chip exists), but we still guard.
      const pages = pdfDoc.getPages();
      const scope = pageScope === 'custom' ? buildWmScope(wmRanges, pages.length) : null;
      if (scope && scope.size === 0) {
        setError('Add a page range first.');
        setIsProcessing(false);
        setProgress(0);
        setProgressLabel('');
        return;
      }

      pdfDoc.registerFontkit(fontkit);

      // ─── Embed the chosen font ───
      // Standard fonts (Helvetica/Times/Courier) use pdf-lib's built-in
      // StandardFonts enum, which also supports Bold/Italic variants at no
      // extra bytes cost. Premium fonts are fetched as TTF ArrayBuffers
      // (cached per font id from /fonts/ — same-origin, no external service)
      // and embedded with subsetting so the file stays small.
      let fontObj;
      const standardEnum = getStandardFontEnum(fontDef, bold, italic);
      if (standardEnum) {
        // Standard font with optional B/I variant
        fontObj = await pdfDoc.embedFont(StandardFonts[standardEnum]);
      } else if (fontDef.source === 'custom' && fontDef.ttfFile) {
        // Premium font — fetch TTF (cached) then embed
        setProgressLabel('Loading premium font...');
        setProgress(35);
        let ttfBytes = fontBytesCacheRef.current.get(fontDef.id);
        if (!ttfBytes) {
          const res = await fetch(`/fonts/${fontDef.ttfFile}`);
          if (!res.ok) throw new Error(`Could not load font "${fontDef.name}".`);
          ttfBytes = await res.arrayBuffer();
          fontBytesCacheRef.current.set(fontDef.id, ttfBytes);
        }
        fontObj = await pdfDoc.embedFont(ttfBytes, { subset: true });
      } else {
        // Fallback to Helvetica
        fontObj = await pdfDoc.embedFont(StandardFonts.Helvetica);
      }

      setProgressLabel('Drawing watermark...');
      setProgress(50);
      const isStandardFont = !!standardEnum || !(fontDef.source === 'custom' && fontDef.ttfFile);
      // Standard fonts (Helvetica/Times/Courier) can only encode the WinAnsi
      // charset — any other character makes drawText throw. Strip unsafe
      // characters up front so the action never crashes, and tell the user
      // when something was removed. Premium TTF fonts accept the full Latin
      // set, so no stripping is needed there.
      // Hard cap to keep the file small — code-point safe (Array.from never
      // cuts a surrogate pair in half, which could poison font encoding).
      const rawText = Array.from(wmText).slice(0, 200).join('');
      // ─── Multi-line: split FIRST, sanitize per line ───
      // \n is not in the WinAnsi charset: the old sanitize stripped it and
      // glued the lines together on standard fonts, while premium fonts drew
      // the raw \n as a tofu glyph (or dropped it in the tracked path). The
      // preview already renders real line breaks (white-space: pre), so the
      // engine now draws one line per row and matches it 1:1.
      const rawLines = rawText.split('\n');
      const lines = isStandardFont ? rawLines.map((l) => sanitizeWinAnsi(l)) : rawLines;
      if (lines.every((l) => l.length === 0)) {
        setError('Text unsupported by this font — use letters, numbers, or punctuation.');
        setIsProcessing(false);
        setProgress(0);
        setProgressLabel('');
        return;
      }
      setSymbolsStripped(lines.some((l, i) => l !== rawLines[i]));
      // Convert opacity 0-100 to 0-1
      const op = Math.max(0, Math.min(1, opacity / 100));
      const { r, g, b } = hexToRgb(color);
      const textColor = rgb(r, g, b);
      // ─── Synthetic Bold/Italic for premium single-weight fonts ───
      // The 3 standard fonts (Helvetica/Times/Courier) already got their REAL
      // Bold/Italic variants via getStandardFontEnum above. Premium TTFs ship
      // in a single weight, so B/I used to be dead buttons there — now:
      //   • Bold  → PDF fill+stroke text rendering mode (Tr 2), the same
      //     trick Word/browsers use for faux bold. Fill and stroke share one
      //     color and one ExtGState (ca+CA), so low-opacity stamps stay
      //     uniform instead of going darker the way a double-draw would.
      //   • Italic → xSkew slant around the baseline (12°), exactly how the
      //     text matrix shears a glyph. Standard fonts never hit this path.
      const usingTtfFont = !standardEnum && fontDef.source === 'custom' && !!fontDef.ttfFile;
      const synthBold = usingTtfFont && bold;
      const synthItalic = usingTtfFont && italic;
      const skewDeg = synthItalic ? 12 : 0;
      // Fit-to-page (PDFCraft font_size 0): the size is computed PER PAGE so
      // the text spans about half the page diagonal, clamped 6-300 pt. The
      // width at 1 pt is measured once here; each page divides its own
      // diagonal by it (same formula as PdfCraft's add_watermark).
      // Fit-to-page size for the WIDTH MEASURE: the widest LINE's width at
      // 1 pt, tracking included — the preview's fit size is derived from its
      // live measured (tracked) width, so the engine must measure the same
      // way or Fit to page exported a different size than the preview showed.
      let widest1 = 0.01;
      for (const l of lines) {
        if (!l) continue;
        try { widest1 = Math.max(widest1, measureTextTracked(l, fontObj, 1, letterSpacing)); }
        catch { widest1 = Math.max(widest1, l.length * 0.5); }
      }
      widest1 = Math.max(0.01, widest1);
      const fitSizeFor = (vw: number, vh: number) => Math.max(6, Math.min(300, (Math.hypot(vw, vh) * 0.5) / widest1));
      let boldStrokeW = Math.max(0.35, fontSize * 0.03);
      // Visual bbox extras: the stroke extends past the glyph outline by ~⅔
      // of its width; the 12° slant pushes the ~0.85em ascender sideways by
      // tan(12°). Both keep zone centering + bg/border boxes hugging the text.
      let boldExtraW = synthBold ? boldStrokeW * 0.66 : 0;
      let italicExtraW = synthItalic ? fontSize * 0.85 * Math.tan((12 * Math.PI) / 180) : 0;
      // Measure text width for positioning (WIDEST line; includes letter
      // spacing when set). Multi-line geometry mirrors the preview's CSS line
      // boxes (line-height 1.2): every line is drawn from its own baseline
      // step below line 0, and for a single line every value below reduces
      // EXACTLY to the previous code path — zero change for one-line stamps.
      const lineCount = lines.length;
      let baseTextWidth = 0;
      for (const l of lines) {
        if (!l) continue;
        baseTextWidth = Math.max(baseTextWidth, measureTextTracked(l, fontObj, fontSize, letterSpacing));
      }
      let textWidth = baseTextWidth + boldExtraW + italicExtraW;
      let textHeight = lineCount > 1 ? fontSize * 1.05 + (lineCount - 1) * fontSize * 1.2 : fontSize;
      let margin = Math.max(8, textHeight * 0.3); // breath around the text block

      // Colors for the optional background box + border
      const bgRgb = hexToRgb(bgColor);
      const bgRgbColor = rgb(bgRgb.r, bgRgb.g, bgRgb.b);
      const borderRgb = hexToRgb(borderColor);
      const borderRgbColor = rgb(borderRgb.r, borderRgb.g, borderRgb.b);

      // The rotation in pdf-lib is applied around the (x, y) origin (bottom-left of text baseline).
      // For zone positioning with rotation, compute the offset so the rotated text stays in its zone.
      const rad = (rotation * Math.PI) / 180;
      const cos = Math.abs(Math.cos(rad));
      const sin = Math.abs(Math.sin(rad));
      let rotW = textWidth * cos + textHeight * sin;
      let rotH = textWidth * sin + textHeight * cos;

      // ─── Page-rotation compensation (/Rotate 90/180/270) — same-to-same
      // with the Add Text tool. Scanned PDFs and rotated exports commonly
      // carry a /Rotate entry. pdf-lib draws in the page's UNROTATED
      // coordinate space, while the preview shows the ROTATED view the user
      // sees and picks zones on. We compute the stamp anchor in VIEW space
      // (x from left, y up from bottom of the DISPLAYED page), convert it to
      // unrotated PDF space, and add the page rotation to the text rotation
      // so glyphs render upright in the chosen zone on every page. For
      // unrotated pages this mapping is the identity — zero change from the
      // proven zone math.
      const norm360 = (a: number) => ((Math.round(a || 0) % 360) + 360) % 360;
      const viewToPage = (vx: number, vy: number, rt: number, W: number, H: number) => {
        switch (rt) {
          case 90: return { x: W - vy, y: vx };
          case 180: return { x: W - vx, y: H - vy };
          case 270: return { x: vy, y: H - vx };
          default: return { x: vx, y: vy };
        }
      };

      setProgressLabel('Drawing watermark...');
      setProgress(50);
      for (let i = 0; i < pages.length; i++) {
        if (scope && !scope.has(i + 1)) continue; // outside range — page stays clean
        const page = pages[i];
        const { width: W, height: H } = page.getSize();
        const rot = norm360(page.getRotation()?.angle ?? 0);
        // Visible (view) page dimensions — swapped for quarter-turned pages
        const viewW = rot === 90 || rot === 270 ? H : W;
        const viewH = rot === 90 || rot === 270 ? W : H;
        // Fit-to-page size for THIS page (PDFCraft computes it per page); the
        // fixed slider value otherwise. All per-page geometry below follows.
        const sizeNow = fitToPage ? fitSizeFor(viewW, viewH) : fontSize;
        boldStrokeW = Math.max(0.35, sizeNow * 0.03);
        boldExtraW = synthBold ? boldStrokeW * 0.66 : 0;
        italicExtraW = synthItalic ? sizeNow * 0.85 * Math.tan((12 * Math.PI) / 180) : 0;
        // Widest line drives the horizontal footprint; the block height
        // (extra line boxes at line-height 1.2) drives the vertical one.
        const lineWidths: number[] = [];
        baseTextWidth = 0;
        for (const l of lines) {
          const lw = l ? measureTextTracked(l, fontObj, sizeNow, letterSpacing) : 0;
          lineWidths.push(lw);
          if (lw > baseTextWidth) baseTextWidth = lw;
        }
        textWidth = baseTextWidth + boldExtraW + italicExtraW;
        textHeight = lineCount > 1 ? sizeNow * 1.05 + (lineCount - 1) * sizeNow * 1.2 : sizeNow;
        margin = Math.max(8, textHeight * 0.3);
        rotW = textWidth * cos + textHeight * sin;
        rotH = textWidth * sin + textHeight * cos;
        const lineH = sizeNow * 1.2; // one preview line box (line-height 1.2)

        // Draws one complete stamp (background box + text + underline) with
        // its rotated bounding box anchored at a VIEW-space (vx, vy). Shared
        // by the single-position mode and every Mosaic tile so both paths
        // always render identically.
        const drawStampAt = (vx: number, vy: number) => {
          // ─── 1. Background rectangle + Border (BEFORE text so text appears on top) ───
          // The rect hugs the unrotated text box around the same anchor the
          // text is drawn from, and inherits the same draw rotation. Extra
          // lines hang BELOW line 0's baseline, so the box extends downward
          // by (lineCount − 1) · lineH — for a single line that term is 0 and
          // the rect is byte-identical to the historical one.
          if (bgEnabled || borderEnabled) {
            const pad = Math.max(0, bgPadding);
            const ascenderH = sizeNow * 0.85;
            const descenderH = sizeNow * 0.20;
            const blockDrop = (lineCount - 1) * lineH;
            const rectVX = vx - pad;
            const rectVY = vy - descenderH - blockDrop - pad;
            const rectW = textWidth + pad * 2;
            const rectH = ascenderH + descenderH + blockDrop + pad * 2;
            const rc = viewToPage(rectVX, rectVY, rot, W, H);
            page.drawRectangle({
              x: rc.x,
              y: rc.y,
              width: rectW,
              height: rectH,
              color: bgEnabled ? bgRgbColor : undefined,
              opacity: bgEnabled ? op : 0,
              borderColor: borderEnabled ? borderRgbColor : undefined,
              borderWidth: borderEnabled ? Math.max(0.5, borderWidth) : 0,
              borderOpacity: borderEnabled ? op : 0,
              rotate: degrees(rotation + rot),
            });
          }

          // ─── 2. Watermark text — one draw per LINE ───
          // Line i's baseline sits i · lineH below line 0's. The offset
          // (0, −i·lineH) is rotated by the user rotation in VIEW space (the
          // same space the anchor lives in) and mapped into page space like
          // every other anchor — so multi-line blocks rotate as one rigid
          // block, exactly like the preview's CSS line boxes. Line 0 keeps
          // the historical anchor and operator stream untouched.
          const viewRad = (rotation * Math.PI) / 180;
          const lineAnchorPage = (li: number) => {
            const laView = {
              x: vx + Math.sin(viewRad) * li * lineH,
              y: vy - Math.cos(viewRad) * li * lineH,
            };
            return viewToPage(laView.x, laView.y, rot, W, H);
          };
          if (synthBold) {
            // Premium font + Bold → fill+stroke text (Tr 2) via raw operators.
            // One ExtGState carries both fill (ca) and stroke (CA) alpha so
            // the stamp stays one uniform color/opacity at any setting.
            const pageExt = page as unknown as {
              fontKey?: PDFName;
              maybeEmbedGraphicsState?: (o: { opacity?: number; borderOpacity?: number }) => PDFName | undefined;
            };
            page.setFont(fontObj);
            const fontKey = pageExt.fontKey;
            if (!fontKey) throw new Error('Could not register the embedded font for simulated bold.');
            const gsKey = pageExt.maybeEmbedGraphicsState?.({ opacity: op, borderOpacity: op });
            const rotRad = ((rotation + rot) * Math.PI) / 180;
            const skewRad = (skewDeg * Math.PI) / 180;
            const pushChunkAt = (chunk: string, baseP: { x: number; y: number }, dx: number, dy: number, cursor: number) => {
              page.pushOperators(
                pushGraphicsState(),
                ...(gsKey ? [setGraphicsState(gsKey)] : []),
                beginText(),
                setFillingColor(textColor),
                setStrokingColor(textColor),
                setLineWidth(boldStrokeW),
                setTextRenderingMode(TextRenderingMode.FillAndOutline),
                setFontAndSize(fontKey, sizeNow),
                rotateAndSkewTextRadiansAndTranslate(rotRad, skewRad, 0, baseP.x + dx * cursor, baseP.y + dy * cursor),
                showText(fontObj.encodeText(chunk)),
                endText(),
                popGraphicsState(),
              );
            };
            const dxB = Math.cos(rotRad);
            const dyB = Math.sin(rotRad);
            for (let li = 0; li < lineCount; li++) {
              const lineText = lines[li];
              if (!lineText) continue; // blank row — nothing to draw
              const laP = lineAnchorPage(li);
              if (letterSpacing === 0) {
                pushChunkAt(lineText, laP, 0, 0, 0);
              } else {
                // Tracked bold: step each glyph along the rotated baseline and
                // stroke+fill it individually (same math as drawTextTracked).
                let cursor = 0;
                for (const ch of Array.from(lineText)) {
                  pushChunkAt(ch, laP, dxB, dyB, cursor);
                  let w = 0;
                  try { w = fontObj.widthOfTextAtSize(ch, sizeNow); } catch { w = ch.length * sizeNow * 0.55; }
                  cursor += w + letterSpacing;
                }
              }
            }
          } else {
            // Standard font (real B/I variant) or premium font without bold.
            // Synthetic italic rides in via xSkew on every drawText call.
            for (let li = 0; li < lineCount; li++) {
              const lineText = lines[li];
              if (!lineText) continue; // blank row — nothing to draw
              const laP = lineAnchorPage(li);
              drawTextTracked(
                (t, o) => page.drawText(t, {
                  ...(o as unknown as Parameters<typeof page.drawText>[1]),
                  ...(skewDeg ? { xSkew: degrees(skewDeg) } : {}),
                }),
                fontObj,
                lineText,
                {
                  x: laP.x,
                  y: laP.y,
                  size: sizeNow,
                  rotateDeg: rotation + rot,
                  degreesFn: degrees,
                  color: textColor,
                  opacity: op,
                  spacing: letterSpacing,
                },
              );
            }
          }

          // ─── 3. Underline (AFTER text so it appears on top of bg + below glyphs visually) ───
          // One underline PER LINE, each drawn as a thin line below that
          // line's baseline (baseline-advance length, excluding slant/stroke
          // bbox extras). Both endpoints are converted through the same
          // view→page mapping so rotated pages underline correctly.
          if (underline) {
            const lineThickness = Math.max(0.5, sizeNow / 18);
            for (let li = 0; li < lineCount; li++) {
              if (!lines[li]) continue;
              const ly = vy - li * lineH - sizeNow * 0.18;
              const sp = viewToPage(vx, ly, rot, W, H);
              const ep = viewToPage(vx + lineWidths[li], ly, rot, W, H);
              page.drawLine({
                start: { x: sp.x, y: sp.y },
                end: { x: ep.x, y: ep.y },
                thickness: lineThickness,
                color: textColor,
                opacity: op,
              });
            }
          }
        };

        if (mosaic) {
          // ─── Mosaic: repeat the stamp across the whole page ───
          // Tiles step along the PAGE axes with the rotated stamp box
          // (rotW × rotH) as the cell footprint, so rotated stamps never
          // overlap. The grid is centered and kept fully inside the page.
          const gapX = Math.max(sizeNow * 0.6, rotW * 0.55);
          const gapY = Math.max(sizeNow * 0.8, rotH * 0.55);
          let stepX = Math.max(rotW + gapX, 12);
          let stepY = Math.max(rotH + gapY, 12);
          // Tiles that fully fit: floor((span - tile)/step) + 1
          const tileCount = (span: number, step: number, tile: number) => Math.max(1, Math.floor((span - tile) / step) + 1);
          let nX = tileCount(viewW, stepX, rotW);
          let nY = tileCount(viewH, stepY, rotH);
          // Safety valve: very small text could tile thousands of times.
          // Cap the per-page tile count by stretching the grid spacing.
          const MAX_TILES = 200;
          if (nX * nY > MAX_TILES) {
            const scale = Math.sqrt((nX * nY) / MAX_TILES);
            stepX *= scale;
            stepY *= scale;
            nX = tileCount(viewW, stepX, rotW);
            nY = tileCount(viewH, stepY, rotH);
          }
          const gridW = (nX - 1) * stepX + rotW;
          const gridH = (nY - 1) * stepY + rotH;
          const startX = (viewW - gridW) / 2;
          const startY = (viewH - gridH) / 2;
          for (let ix = 0; ix < nX; ix++) {
            for (let iy = 0; iy < nY; iy++) {
              drawStampAt(startX + ix * stepX, startY + iy * stepY);
            }
          }
        } else {
          // Single stamp — rotated bounding box centered in the chosen zone (VIEW space).
          // Multi-line blocks hang BELOW line 0's baseline, so every zone
          // offsets the baseline down by drop (0 for a single line → the
          // historical anchor formula, byte-identical).
          let vx: number;
          let vy: number;
          if (customPos) {
            // Free placement from drag/click in the live preview — the stored
            // view-space anchor is used exactly as-is (clamped to the page),
            // same-to-same with what the preview shows. Per-page clamping
            // keeps the anchor inside pages of a different size.
            vx = Math.max(0, Math.min(viewW, customPos.x));
            vy = Math.max(0, Math.min(viewH, customPos.y));
          } else {
            const drop = (lineCount - 1) * lineH;
            switch (position) {
            case 'top-left':
              vx = margin;
              vy = lineCount > 1 ? viewH - margin - sizeNow * 0.85 : viewH - margin - textHeight;
              break;
            case 'top-center':
              vx = (viewW - rotW) / 2;
              vy = lineCount > 1 ? viewH - margin - sizeNow * 0.85 : viewH - margin - textHeight;
              break;
            case 'top-right':
              vx = viewW - margin - rotW;
              vy = lineCount > 1 ? viewH - margin - sizeNow * 0.85 : viewH - margin - textHeight;
              break;
            case 'right-center':
              vx = viewW - margin - rotW;
              vy = (viewH - rotH) / 2 + drop;
              break;
            case 'bottom-right':
              vx = viewW - margin - rotW;
              vy = margin + drop;
              break;
            case 'bottom-center':
              vx = (viewW - rotW) / 2;
              vy = margin + drop;
              break;
            case 'bottom-left':
              vx = margin;
              vy = margin + drop;
              break;
            case 'left-center':
              vx = margin;
              vy = (viewH - rotH) / 2 + drop;
              break;
            case 'center':
            default:
              vx = (viewW - rotW) / 2;
              vy = (viewH - rotH) / 2 + drop;
              break;
            }
          }
          drawStampAt(vx, vy);
        }
        // ─── Behind page content (PDFCraft behind: true) ───
        // pdf-lib appended the stamp into its own content stream at the end of
        // the page's /Contents array. Moving that stream in front of the
        // page's original streams renders the watermark UNDER the page's own
        // text and images — the same result PdfCraft's behind mode produces.
        if (behindPage) {
          const contents = page.node.get(PDFName.of('Contents'));
          if (contents instanceof PDFArray && contents.size() > 1) {
            const stampRef = contents.get(contents.size() - 1);
            const rest: ReturnType<typeof contents.get>[] = [];
            for (let ci = 0; ci < contents.size() - 1; ci++) rest.push(contents.get(ci));
            page.node.set(PDFName.of('Contents'), pdfDoc.context.obj([stampRef, ...rest]));
          }
        }
        if (i % 5 === 0 && i > 0) {
          setProgress(50 + Math.round((i / pages.length) * 30));
        }
      }
      setProgressLabel('Saving PDF...');
      setProgress(85);
      const outBytes = await pdfDoc.save();
      // `as unknown as BlobPart` — pdf-lib's Uint8Array view type vs the DOM
      // lib's BlobPart generic mismatch (same quirk as the logo engine).
      const blob = new Blob([outBytes as unknown as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong while adding the watermark. Please try again.';
      if (/encrypted|password/i.test(message)) {
        setError('PDF is password-protected — remove the password first.');
      } else {
        setError(`Could not add watermark to that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages, wmText, fontSize, color, opacity, position, rotation, mosaic, customPos, fontDef, bold, italic, underline, bgEnabled, bgColor, bgPadding, borderEnabled, borderColor, borderWidth, letterSpacing, pageScope, wmRanges, fitToPage, behindPage]);

  // ─── Add LOGO watermark using pdf-lib drawImage (Logo mode) ───
  // Mirrors the text engine's proven placement math — same zone switch, same
  // centered overlap-free Mosaic tile grid with the 200-tile valve, same
  // custom-anchor clamping, same /Rotate page-rotation compensation — but
  // paints with page.drawImage instead of drawText. The uploaded image is
  // embedded with embedPng / embedJpg (canvas re-encode fallback for rare
  // encodings), 100% browser-based. The anchor (vx, vy) is the unrotated
  // logo's bottom-left corner in VIEW space — the exact point pdf-lib
  // rotates around, and the exact point the preview pins the <img> to.
  const handleAddLogoWatermark = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    if (!logo) {
      setError('Upload a logo image first.');
      return;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    try {
      const { PDFDocument, degrees } = await import('pdf-lib');
      setProgressLabel('Reading file...');
      setProgress(20);
      const bytes = await pdfFile.arrayBuffer();
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (pdfDoc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');

      // ─── Page targeting — validated BEFORE embedding (an empty scope used
      // to wait for the full image embed first and waste time before the
      // error). Same rule as the text stamp path above (custom range chips,
      // re-clamped against the REAL loaded page count).
      const pages = pdfDoc.getPages();
      const scope = pageScope === 'custom' ? buildWmScope(wmRanges, pages.length) : null;
      if (scope && scope.size === 0) {
        setError('Add a page range first.');
        setIsProcessing(false);
        setProgress(0);
        setProgressLabel('');
        return;
      }

      setProgressLabel('Embedding logo...');
      setProgress(40);
      const imgObj = await embedLogoImage(pdfDoc, logo);
      const dims = logoStampDims(logo, logoWidth);
      const stampW = dims.w;
      const stampH = dims.h;
      const stampMargin = Math.max(8, stampH * 0.3);
      const op = Math.max(0, Math.min(1, opacity / 100));
      const rad = (rotation * Math.PI) / 180;
      const cos = Math.abs(Math.cos(rad));
      const sin = Math.abs(Math.sin(rad));
      const rotW = stampW * cos + stampH * sin;
      const rotH = stampW * sin + stampH * cos;

      // ─── Page-rotation compensation — identical to the text engine ───
      const norm360 = (a: number) => ((Math.round(a || 0) % 360) + 360) % 360;
      const viewToPage = (vx: number, vy: number, rt: number, W: number, H: number) => {
        switch (rt) {
          case 90: return { x: W - vy, y: vx };
          case 180: return { x: W - vx, y: H - vy };
          case 270: return { x: vy, y: H - vx };
          default: return { x: vx, y: vy };
        }
      };

      setProgressLabel('Drawing logo...');
      setProgress(50);
      for (let i = 0; i < pages.length; i++) {
        if (scope && !scope.has(i + 1)) continue; // outside range — page stays clean
        const page = pages[i];
        const { width: W, height: H } = page.getSize();
        const rot = norm360(page.getRotation()?.angle ?? 0);
        const viewW = rot === 90 || rot === 270 ? H : W;
        const viewH = rot === 90 || rot === 270 ? W : H;

        const drawLogoAt = (vx: number, vy: number) => {
          const anchorP = viewToPage(vx, vy, rot, W, H);
          page.drawImage(imgObj, {
            x: anchorP.x,
            y: anchorP.y,
            width: stampW,
            height: stampH,
            rotate: degrees(rotation + rot),
            opacity: op,
          });
        };

        if (mosaic) {
          // Same centered, overlap-free tile grid as the text engine.
          const gapX = Math.max(stampH * 0.6, rotW * 0.55);
          const gapY = Math.max(stampH * 0.8, rotH * 0.55);
          let stepX = Math.max(rotW + gapX, 12);
          let stepY = Math.max(rotH + gapY, 12);
          const tileCount = (span: number, step: number, tile: number) => Math.max(1, Math.floor((span - tile) / step) + 1);
          let nX = tileCount(viewW, stepX, rotW);
          let nY = tileCount(viewH, stepY, rotH);
          const MAX_TILES = 200;
          if (nX * nY > MAX_TILES) {
            const k = Math.sqrt((nX * nY) / MAX_TILES);
            stepX *= k;
            stepY *= k;
            nX = tileCount(viewW, stepX, rotW);
            nY = tileCount(viewH, stepY, rotH);
          }
          const gridW = (nX - 1) * stepX + rotW;
          const gridH = (nY - 1) * stepY + rotH;
          const startX = (viewW - gridW) / 2;
          const startY = (viewH - gridH) / 2;
          for (let ix = 0; ix < nX; ix++) {
            for (let iy = 0; iy < nY; iy++) {
              drawLogoAt(startX + ix * stepX, startY + iy * stepY);
            }
          }
        } else {
          // Single stamp — rotated bounding box centered in the chosen zone
          // (VIEW space), identical formula to the text engine with the
          // logo's stamp size swapped in.
          let vx: number;
          let vy: number;
          if (customPos) {
            vx = Math.max(0, Math.min(viewW, customPos.x));
            vy = Math.max(0, Math.min(viewH, customPos.y));
          } else {
            switch (position) {
              case 'top-left':
                vx = stampMargin;
                vy = viewH - stampMargin - stampH;
                break;
              case 'top-center':
                vx = (viewW - rotW) / 2;
                vy = viewH - stampMargin - stampH;
                break;
              case 'top-right':
                vx = viewW - stampMargin - rotW;
                vy = viewH - stampMargin - stampH;
                break;
              case 'right-center':
                vx = viewW - stampMargin - rotW;
                vy = (viewH - rotH) / 2;
                break;
              case 'bottom-right':
                vx = viewW - stampMargin - rotW;
                vy = stampMargin;
                break;
              case 'bottom-center':
                vx = (viewW - rotW) / 2;
                vy = stampMargin;
                break;
              case 'bottom-left':
                vx = stampMargin;
                vy = stampMargin;
                break;
              case 'left-center':
                vx = stampMargin;
                vy = (viewH - rotH) / 2;
                break;
              case 'center':
              default:
                vx = (viewW - rotW) / 2;
                vy = (viewH - rotH) / 2;
                break;
            }
          }
          drawLogoAt(vx, vy);
        }
        // ─── Behind page content (PDFCraft behind: true) — same reorder as
        // the text engine: the stamp stream is moved in front of the page's
        // original content streams so the logo renders underneath them.
        if (behindPage) {
          const { PDFName, PDFArray } = await import('pdf-lib');
          const contents = page.node.get(PDFName.of('Contents'));
          if (contents instanceof PDFArray && contents.size() > 1) {
            const stampRef = contents.get(contents.size() - 1);
            const rest: ReturnType<typeof contents.get>[] = [];
            for (let ci = 0; ci < contents.size() - 1; ci++) rest.push(contents.get(ci));
            page.node.set(PDFName.of('Contents'), pdfDoc.context.obj([stampRef, ...rest]));
          }
        }
        if (i % 5 === 0 && i > 0) {
          setProgress(50 + Math.round((i / pages.length) * 30));
        }
      }
      setProgressLabel('Saving PDF...');
      setProgress(85);
      const outBytes = await pdfDoc.save();
      // `as unknown as BlobPart` — pdf-lib's Uint8Array view type vs the DOM
      // lib's BlobPart generic mismatch (same quirk as the text engine).
      const blob = new Blob([outBytes as unknown as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong while adding the logo watermark. Please try again.';
      if (/encrypted|password/i.test(message)) {
        setError('PDF is password-protected — remove the password first.');
      } else {
        setError(`Could not add the logo watermark to that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages, logo, logoWidth, opacity, position, rotation, mosaic, customPos, pageScope, wmRanges, behindPage]);

  // Apply dispatches to the right engine for the active watermark type
  // (the PDF page stamp mode was removed per user request — Text and Logo only).
  const handleApplyWatermark = useCallback(() => {
    if (wmMode === 'image') void handleAddLogoWatermark();
    else void handleAddWatermark();
  }, [wmMode, handleAddLogoWatermark, handleAddWatermark]);

  // ─── Download the result ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-watermarked.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, pdfFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setPdfFile(null);
    setNumPages(null);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setError(null);
    setCustomPos(null);
    setIsDraggingStamp(false);
    stampDragMovedRef.current = false;
    // Full clean slate: preview back to page 1, page targeting back to "all
    // pages", range chips cleared, pdf.js worker document freed.
    setPreviewPage(1);
    setPageScope('all');
    setWmRanges([]);
    setRangeFrom(1);
    setRangeTo(1);
    destroyPdfjsDoc();
  }, [destroyPdfjsDoc]);

  // ─── Desktop shortcuts (additive, shared engine) ────────────────────────────
  // Registers ONLY what this tool genuinely supports — it had no keyboard
  // shortcuts before. Escape closes the mobile settings drawer only while it
  // is open. Ctrl/⌘+Wheel directly over the watermark frame keeps resizing
  // the stamp (the tool's own non-passive listener preventDefaults first, so
  // the engine never double-handles it); everywhere else Ctrl/⌘+Wheel zooms
  // the preview.
  const shortcuts = usePdfDesktopShortcuts({
    toolName: 'PDF Watermark',
    disabled: !pdfFile,
    handlers: {
      onSave: handleApplyWatermark,
      onZoomIn: () => setPreviewZoom((z) => Math.min(4, +(z + 0.25).toFixed(2))),
      onZoomOut: () => setPreviewZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2))),
      onZoomReset: () => setPreviewZoom(1),
      onWheelZoom: (deltaY: number) => {
        // Smooth exponential zoom (deltaY > 0 = out), clamped to the preview's 0.5x–4x range.
        setPreviewZoom((z) => Math.min(4, Math.max(0.5, +(z * Math.exp(-deltaY * 0.0012)).toFixed(2))));
      },
      onNextPage: () => setPreviewPage((p) => Math.max(1, Math.min(numPages || 1, p + 1))),
      onPrevPage: () => setPreviewPage((p) => Math.max(1, Math.min(numPages || 1, p - 1))),
      onFirstPage: () => setPreviewPage(1),
      onLastPage: () => setPreviewPage(numPages || 1),
      onEscape: () => { if (settingsOpen) closeSettingsNow(); },
    },
  });

  return (
    <ContentPageShell>
      <div className={pdfFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!pdfFile && (
          <PdfToolHero
            icon={<Stamp className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Watermark"
            tagline="Add a text or logo watermark to every page of a PDF. Type text — start from 15 style presets or 17 fonts — or upload a PNG/JPG logo, then set size, opacity, position (or drag it anywhere in the preview), Mosaic tiling, and rotation. 100% browser-based — your files never leave your device."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 33, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={pdfFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!pdfFile ? (
                <div className="w-full">
                  {/* ── UPLOAD DROPZONE (ilovepdf pattern: icon + drop text + Select button + hint) ── */}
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
                    multiple={false}
                    buttonLabel="Select PDF files"
                  />
                </div>
              ) : resultBlobUrl ? (
                /* ── RESULT CARD (preserved) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/50/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your watermarked PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {numPages} page{numPages === 1 ? '' : 's'} stamped · {wmMode === 'image' && logo ? <>logo &quot;{logo.name.slice(0, 30)}{logo.name.length > 30 ? '…' : ''}&quot;</> : <>&quot;{wmText.slice(0, 30)}{wmText.length > 30 ? '…' : ''}&quot;</>} · {formatBytes(resultSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                      {symbolsStripped && (
                        <div className="rounded-md border border-amber-300/60 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                          Some characters were removed — unsupported by the selected standard PDF font.
                        </div>
                      )}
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
                /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL (ilovepdf.com style) ── */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  {/* LEFT NAV RAIL — shared component, all 40 PDF tools */}
                  <PdfToolNavRail activeHref="/pdf-watermark/" />
                  {/* WORKSPACE — existing split-view */}
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  {/* @font-face declarations for premium fonts (Dancing Script,
                      Great Vibes, Pacifico, etc) — loads TTFs from /fonts/
                      on demand for the live preview only. The same TTFs are
                      fetched + embedded by pdf-lib when the user clicks
                      "Add Watermark" to draw the stamp into the actual PDF. */}
                  <style dangerouslySetInnerHTML={{ __html: FONT_FACE_CSS }} />
                  {/* Scoped style: flat (no curve) + ALL page scroll locked + hidden scrollbar (full scroll feel) + hide divider line */}
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    /* Pin the sidebar action button: the scroll area above it
                       gets a definite height, so the sticky Add Watermark
                       button stays clickable at the bottom of the sidebar on
                       every screen size (desktop inline + mobile drawer). */
                    .compressor-workspace aside > div:first-child { min-height: 0 !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .compressor-workspace > div > div:first-child,
                    .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    /* COMPLETELY hide ALL scrollbars — full page scroll feel (scroll works via mouse/touch, ZERO visible bar anywhere) */
                    *::-webkit-scrollbar,
                    html::-webkit-scrollbar,
                    body::-webkit-scrollbar,
                    main::-webkit-scrollbar,
                    .compressor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    /* Left pane uses full page scroll (whole area scrolls, no bar) */
                    .compressor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    /* ── Mobile-only settings drawer (Add Watermark tool — desktop lg+ completely untouched) ── */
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
                  {/* Persistent file input — always in DOM so post-upload “Add more” works without a separate dropzone ref */}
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
                    title="Add Watermark"
                    icon={<Stamp className="h-5 w-5" />}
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
                    leftPane={
                      <div
                        className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4"
                      >
                        {/* Live watermark preview row — preview stage + the
                            shared page-thumb rail (multi-page docs, sm+). */}
                        <div className="flex items-stretch min-h-0 flex-1">
                        <div className={'flex flex-col flex-1 min-w-0 py-4 ' + (previewZoom > 1 ? 'items-start justify-start overflow-x-auto' : 'items-center justify-center')}>
                          <div
                            ref={attachPreviewBox}
                            onClick={handlePreviewClick}
                            className="mx-auto shrink-0 rounded-md border border-border/60 bg-white shadow-sm overflow-hidden relative w-[min(100%,calc(58vh_*_var(--wm-ar,0.75)))] lg:w-[min(100%,calc((100dvh_-_57px_-_6rem)_*_var(--wm-ar,0.75)))]"
                            style={
                              {
                                aspectRatio: previewDims ? `${previewDims.w} / ${previewDims.h}` : '3 / 4',
                                '--wm-ar': previewDims ? (previewDims.w / previewDims.h).toFixed(6) : '0.75',
                                // View-only zoom (the sidebar Zoom bar): CSS
                                // zoom scales the box, canvas and overlay
                                // together — the ratio-based placement math
                                // (getBoundingClientRect) is zoom-safe. Never
                                // affects the exported PDF.
                                zoom: previewZoom !== 1 ? previewZoom : undefined,
                              } as React.CSSProperties
                            }
                          >
                            {/* Real PDF first page rendered to canvas (background) */}
                            <canvas
                              ref={previewCanvasRef}
                              data-file-idx={0}
                              className="absolute inset-0 m-auto bg-white cursor-crosshair"
                              style={{ maxWidth: '100%', maxHeight: '100%' }}
                            />
                            {/* Hidden measurer — measures the REAL rendered
                                width of the typed text in the preview font so
                                right/center anchoring and every Mosaic tile
                                hug the true glyphs instead of an estimate. */}
                            <span
                              ref={measSpanRef}
                              aria-hidden="true"
                              style={{ position: 'absolute', visibility: 'hidden', whiteSpace: 'pre', left: -99999, top: 0, lineHeight: 1.2, padding: 0, margin: 0, fontFamily: effPreviewCss.fontFamily, fontWeight: effPreviewCss.fontWeight, fontStyle: effPreviewCss.fontStyle, fontSize: `${previewFontPx}px`, letterSpacing: previewLsPx ? `${previewLsPx}px` : undefined }}
                            >
                              {wmText || 'DRAFT'}
                            </span>
                            {/* Watermark overlay — HTML like the Add Text
                                preview: the browser lays out the REAL typed
                                text, size scales pt→px 1:1 with the page (the
                                size slider drives it directly), and each stamp
                                is anchored with the EXACT same zone/tile math
                                the PDF engine uses. The single stamp gets a
                                straight (axis-aligned) selection frame that
                                NEVER rotates with the text — only the text (and
                                its background/border) rotates inside it. The
                                frame is the drag handle: grab it to move,
                                scroll or pinch it to resize. Mosaic tiles stay
                                non-interactive. In custom-range mode the
                                overlay is hidden on pages OUTSIDE the ranges —
                                the preview must never show a stamp the export
                                will not draw (the "clean page" hint lied
                                before). */}
                            {previewDims && previewScale > 0 && wmMode === 'image' && logo && (pageScope !== 'custom' || previewPageStamped) && (() => {
                              const anchors = computeImageStampAnchors();
                              // Mirror the visual anchor for the drag grab-offset
                              // (the drag starts from where the stamp IS, not
                              // from where the pointer is).
                              lastStampAnchorRef.current = anchors[0] ?? null;
                              // Straight selection frame around the ROTATED logo —
                              // exact rotated-AABB of the image rect (pivot = the
                              // bottom-left anchor, the page.drawImage convention)
                              // plus a small padding. The frame never rotates, so
                              // it stays a straight, draggable box at any angle;
                              // only the logo itself rotates inside it.
                              const frameForImage = (a: { x: number; y: number }) => {
                                const phi = (-rotation * Math.PI) / 180;
                                const cosP = Math.cos(phi);
                                const sinP = Math.sin(phi);
                                const corners: Array<[number, number]> = [[0, -logoHpx], [logoWpx, -logoHpx], [0, 0], [logoWpx, 0]];
                                let minX = Infinity;
                                let maxX = -Infinity;
                                let minY = Infinity;
                                let maxY = -Infinity;
                                for (const [cx0, cy0] of corners) {
                                  const rx = cx0 * cosP - cy0 * sinP;
                                  const ry = cx0 * sinP + cy0 * cosP;
                                  if (rx < minX) minX = rx;
                                  if (rx > maxX) maxX = rx;
                                  if (ry < minY) minY = ry;
                                  if (ry > maxY) maxY = ry;
                                }
                                const pad = 4;
                                const width = maxX - minX + pad * 2;
                                const height = maxY - minY + pad * 2;
                                // Clamp to the page box so the drag frame never
                                // clips to a broken corner sliver at page edges.
                                const boxW = viewWpt * previewScale;
                                const boxH = viewHpt * previewScale;
                                const left = Math.max(Math.min(a.x + minX - pad, boxW - 56), 56 - width);
                                const top = Math.max(Math.min(a.y + minY - pad, boxH - 56), 56 - height);
                                return { left, top, width, height };
                              };
                              return (
                                <div
                                  className={`absolute inset-0 ${mosaic ? 'pointer-events-none' : ''}`}
                                  {...(mosaic ? { role: 'img', 'aria-label': 'Watermark live preview' } : {})}
                                >
                                  {anchors.map((a, i) => (
                                    <img key={i} src={logo.dataUrl} alt="" draggable={false} style={imgStampStyle(a.x, a.y)} />
                                  ))}
                                  {!mosaic && anchors[0] && (() => {
                                    const f = frameForImage(anchors[0]);
                                    return (
                                      <div
                                        data-stamp-frame
                                        onMouseDown={handleStampDragStart}
                                        onTouchStart={handleStampDragStart}
                                        onMouseEnter={() => setStampFrameActive(true)}
                                        onClick={(e) => e.stopPropagation()}
                                        role="slider"
                                        aria-label="Drag to move the watermark on the page — drag any white corner handle to make it bigger or smaller, drag the round knob above the frame to rotate"
                                        aria-valuemin={0}
                                        aria-valuemax={Math.round(viewWpt)}
                                        aria-valuenow={Math.round(customPos ? customPos.x : anchors[0].x / (previewScale || 1))}
                                        style={{
                                          position: 'absolute',
                                          left: `${f.left}px`,
                                          top: `${f.top}px`,
                                          width: `${f.width}px`,
                                          height: `${f.height}px`,
                                          border: isDraggingStamp
                                            ? '1.5px solid rgba(220,38,38,0.9)'
                                            : stampFrameActive
                                              ? '1.5px dashed rgba(220,38,38,0.8)'
                                              : '1.5px dashed rgba(220,38,38,0.6)',
                                          boxShadow: isDraggingStamp ? '0 0 0 3px rgba(220,38,38,0.18)' : 'none',
                                          borderRadius: '2px',
                                          cursor: isDraggingStamp ? 'grabbing' : 'grab',
                                          pointerEvents: 'auto',
                                          userSelect: 'none',
                                          touchAction: 'none',
                                          zIndex: 6,
                                        }}
                                      >
                                        {stampFrameControls(f.width < 150 || f.height < 70)}
                                      </div>
                                    );
                                  })()}
                                </div>
                              );
                            })()}
                            {previewDims && previewScale > 0 && wmMode === 'text' && textWpx !== null && wmText.trim() && (pageScope !== 'custom' || previewPageStamped) && (() => {
                              const anchors = computeStampAnchors();
                              // Mirror the visual anchor for the drag grab-offset
                              // (the drag starts from where the stamp IS, not
                              // from where the pointer is).
                              lastStampAnchorRef.current = anchors[0] ?? null;
                              // Straight selection frame around the ROTATED text
                              // — rotated-AABB math around the baseline-left
                              // anchor: d = baseline direction, u = ascender
                              // direction, line box = 1.2em with the baseline
                              // at 78% (same ratios as the span transform).
                              const frameFor = (a: { x: number; y: number }) => {
                                const phi = (-rotation * Math.PI) / 180;
                                const cosP = Math.cos(phi);
                                const sinP = Math.sin(phi);
                                // Use the EFFECTIVE (fit-to-page) sizes so the
                                // frame hugs the text the engine actually draws
                                // in every mode — slider sizes only when fit is off.
                                // Multi-line: the CSS block is lc line boxes of
                                // 1.2em, and its center sits (0.5·lc − 0.78) line
                                // boxes from line 0's baseline — for a single line
                                // that is exactly the historical −0.28·H offset.
                                const lc = Math.max(1, wmText.split('\n').length);
                                const lineHpx = (effPreviewFontPx || previewFontPx) * 1.2;
                                const w = (effTextWpx ?? textWpx);
                                const H = lc * lineHpx;
                                const extra = (bgEnabled ? Math.max(0, bgPadding) * previewScale : 0) + (borderEnabled ? Math.max(0.5, borderWidth) * previewScale : 0);
                                const pad = 3 + extra;
                                const halfW = (w * Math.abs(cosP) + H * Math.abs(sinP)) / 2 + pad;
                                const halfH = (w * Math.abs(sinP) + H * Math.abs(cosP)) / 2 + pad;
                                const cx = a.x + (w / 2) * cosP - ((0.5 * lc) - 0.78) * lineHpx * sinP;
                                const cy = a.y + (w / 2) * sinP + ((0.5 * lc) - 0.78) * lineHpx * cosP;
                                const width = halfW * 2;
                                const height = halfH * 2;
                                // Clamp to the page box so the drag frame never
                                // clips to a broken corner sliver at page edges.
                                const boxW = viewWpt * previewScale;
                                const boxH = viewHpt * previewScale;
                                const left = Math.max(Math.min(cx - halfW, boxW - 56), 56 - width);
                                const top = Math.max(Math.min(cy - halfH, boxH - 56), 56 - height);
                                return { left, top, width, height };
                              };
                              return (
                                <div
                                  className={`absolute inset-0 ${mosaic ? 'pointer-events-none' : ''}`}
                                  {...(mosaic ? { role: 'img', 'aria-label': 'Watermark live preview' } : {})}
                                >
                                  {anchors.map((a, i) => (
                                    <span key={i} style={stampStyle(a.x, a.y)}>{wmText}</span>
                                  ))}
                                  {!mosaic && anchors[0] && (() => {
                                    const f = frameFor(anchors[0]);
                                    return (
                                      <div
                                        data-stamp-frame
                                        onMouseDown={handleStampDragStart}
                                        onTouchStart={handleStampDragStart}
                                        onMouseEnter={() => setStampFrameActive(true)}
                                        onClick={(e) => e.stopPropagation()}
                                        role="slider"
                                        aria-label="Drag to move the watermark on the page — drag any white corner handle to make it bigger or smaller, drag the round knob above the frame to rotate"
                                        aria-valuemin={0}
                                        aria-valuemax={Math.round(viewWpt)}
                                        aria-valuenow={Math.round(customPos ? customPos.x : anchors[0].x / (previewScale || 1))}
                                        style={{
                                          position: 'absolute',
                                          left: `${f.left}px`,
                                          top: `${f.top}px`,
                                          width: `${f.width}px`,
                                          height: `${f.height}px`,
                                          border: isDraggingStamp
                                            ? '1.5px solid rgba(220,38,38,0.9)'
                                            : stampFrameActive
                                              ? '1.5px dashed rgba(220,38,38,0.8)'
                                              : '1.5px dashed rgba(220,38,38,0.6)',
                                          boxShadow: isDraggingStamp ? '0 0 0 3px rgba(220,38,38,0.18)' : 'none',
                                          borderRadius: '2px',
                                          cursor: isDraggingStamp ? 'grabbing' : 'grab',
                                          pointerEvents: 'auto',
                                          userSelect: 'none',
                                          touchAction: 'none',
                                          zIndex: 6,
                                        }}
                                      >
                                        {stampFrameControls(f.width < 150 || f.height < 70)}
                                      </div>
                                    );
                                  })()}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                        {/* ─── Page thumbnails — the shared scrollable rail
                            (same-to-same with PdfPagePreview): multi-page
                            documents get a lazy-loaded thumb strip beside the
                            live preview; single-page docs and phones show
                            nothing extra. ─── */}
                        {railDoc && numPages && numPages > 1 ? (
                          <PdfPageThumbRail
                            pdfDoc={railDoc}
                            numPages={numPages}
                            pageNum={previewPage}
                            onSelect={(n) => setPreviewPage(Math.max(1, Math.min(numPages, n)))}
                          />
                        ) : null}
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* ─── PAGE — standard section, same position in every PDF tool.
                            Flips the live preview through ANY page of the uploaded PDF
                            (1000-page files included); the watermark overlay re-anchors
                            to each page instantly. In custom range mode the hint says
                            whether THIS page is stamped. ─── */}
                        <div className="py-4 border-b border-border/70">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Page</div>
                          <PdfSettingsPageNav
                            page={previewPage}
                            numPages={numPages}
                            onPageChange={(n) => setPreviewPage(Math.max(1, Math.min(numPages || 1, n)))}
                          />
                          {pageScope === 'custom' && wmRanges.length > 0 && (
                            <p className={
                              'mt-1.5 text-[11px] leading-snug ' +
                              (previewPageStamped ? 'text-primary font-semibold' : 'text-muted-foreground')
                            }>
                              {previewPageStamped ? 'This page is stamped.' : 'This page is clean — outside your chosen ranges.'}
                            </p>
                          )}
                        </div>

                        {/* ─── ZOOM — standard section, same position in every PDF tool.
                            Scales the live preview big/small (canvas + watermark overlay
                            scale together). View-only: the exported PDF is unaffected. ─── */}
                        <div className="py-4 border-b border-border/70">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Zoom</div>
                          <PdfSettingsZoom
                            zoom={previewZoom}
                            onZoomChange={(z) => setPreviewZoom(z)}
                            min={0.5}
                            max={4}
                            onFit={() => setPreviewZoom(1)}
                          />
                        </div>

                        {/* ─── UNDO / REDO — standard section (same-to-same with Sign PDF).
                            Steps through committed watermark-setting changes; rapid
                            slider/typing bursts coalesce into a single step. ─── */}
                        <div className="py-4 border-b border-border/70">
                          <PdfSettingsUndoRedo
                            canUndo={wmHistLen.past > 0}
                            canRedo={wmHistLen.future > 0}
                            onUndo={undoWm}
                            onRedo={redoWm}
                            disabled={isProcessing}
                          />
                        </div>

                        {/* ─── WATERMARK TYPE: Text or Logo image ───
                            Both modes share opacity, position (grid + drag),
                            rotation, and Mosaic tiling; the sections below
                            switch to match the active type. */}
                        <div className="border-b border-border/70 py-4">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Watermark type</span>
                          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Watermark type">
                            <button
                              type="button"
                              onClick={() => onWmModeChange('text')}
                              aria-pressed={wmMode === 'text'}
                              className={`inline-flex h-11 items-center justify-center gap-2 border text-sm font-bold transition-all cursor-pointer ${wmMode === 'text' ? 'border-primary bg-primary/5 ring-1 ring-primary/40 text-foreground' : 'border-border/60 text-muted-foreground hover:bg-muted/40'}`}
                            >
                              <Type className="h-4 w-4" /> Text
                            </button>
                            <button
                              type="button"
                              onClick={() => onWmModeChange('image')}
                              aria-pressed={wmMode === 'image'}
                              className={`inline-flex h-11 items-center justify-center gap-2 border text-sm font-bold transition-all cursor-pointer ${wmMode === 'image' ? 'border-primary bg-primary/5 ring-1 ring-primary/40 text-foreground' : 'border-border/60 text-muted-foreground hover:bg-muted/40'}`}
                            >
                              <ImageIcon className="h-4 w-4" /> Logo (image)
                            </button>
                          </div>
                        </div>

                        {wmMode === 'text' && (<>
                        {/* Text — bordered section (click Text → this input bar
                            shows right under the type picker) */}
                        <div className="border-b border-border/70 py-4">
                          <label htmlFor="wm-text" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Watermark text</label>
                          {/* Multi-line watermark text: a real textarea so
                              Enter / pasted line breaks actually reach the
                              engine (a single-line <input> strips \n on paste,
                              which made the preview's multi-line rendering
                              unreachable). The engine draws one line per row
                              and the preview mirrors it via white-space: pre. */}
                          <Textarea
                            id="wm-text"
                            value={wmText}
                            onChange={(e) => onTextChange(e.target.value)}
                            placeholder="DRAFT, CONFIDENTIAL, your name, © 2024 ..."
                            maxLength={200}
                            rows={2}
                            spellCheck={false}
                            className="text-base min-h-[3.25rem] resize-none py-2 leading-relaxed"
                          />
                          {stripNotice && (
                            <p className="mt-1.5 text-[10px] text-amber-600 dark:text-amber-400 leading-snug" role="status">
                              Some characters can&apos;t be drawn with {fontDef.name} — they will be removed when the PDF is stamped. Switch to a premium font to keep them.
                            </p>
                          )}
                        </div>
                        </>)}

                        {/* ─── LOGO IMAGE (image mode): upload + size (click Logo →
                            this upload box shows right under the type picker) ─── */}
                        {wmMode === 'image' && (
                        <div className="border-b border-border/70 py-4">
                          <div className="flex items-center gap-1.5 mb-2">
                            <ImageIcon className="h-3 w-3 text-primary" />
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Logo image</span>
                          </div>
                          <input
                            ref={logoInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/svg+xml"
                            className="hidden"
                            onChange={handleLogoInput}
                            aria-label="Upload logo image"
                          />
                          {!logo ? (
                            <button
                              type="button"
                              onClick={() => logoInputRef.current?.click()}
                              onDrop={handleLogoDrop}
                              onDragOver={handleLogoDragOver}
                              onDragLeave={handleLogoDragLeave}
                              disabled={logoBusy}
                              className={`flex w-full flex-col items-center justify-center gap-1 border border-dashed px-3 py-6 text-center transition-colors ${logoDragOver ? 'border-primary bg-primary/5' : 'border-border/70 hover:border-primary/40 hover:bg-muted/40'} ${logoBusy ? 'opacity-60' : ''}`}
                              aria-label="Upload a logo image: click or drag and drop"
                            >
                              {logoBusy ? <Loader2 className="h-5 w-5 animate-spin text-primary" /> : <ImagePlus className="h-5 w-5 text-muted-foreground" />}
                              <span className="text-xs font-bold text-foreground">{logoBusy ? 'Reading image…' : 'Upload logo'}</span>
                              <span className="text-[10px] text-muted-foreground">Click or drag &amp; drop — PNG, JPG, WebP, GIF, BMP, SVG</span>
                            </button>
                          ) : (
                            <div className="flex items-center gap-3 border border-border/60 p-2">
                              <span
                                className="inline-flex h-14 w-14 shrink-0 items-center justify-center border border-border/40 p-1"
                                style={{
                                  backgroundImage: 'linear-gradient(45deg, #e2e2e2 25%, transparent 25%), linear-gradient(-45deg, #e2e2e2 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e2e2 75%), linear-gradient(-45deg, transparent 75%, #e2e2e2 75%)',
                                  backgroundSize: '8px 8px',
                                  backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0',
                                }}
                              >
                                {/* Checkerboard shows through transparent logos */}
                                <img src={logo.dataUrl} alt="Selected logo preview" className="max-h-full max-w-full object-contain" draggable={false} />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-xs font-bold text-foreground">{logo.name}</div>
                                <div className="text-[10px] text-muted-foreground">
                                  {logo.w}×{logo.h} px · {formatBytes(logo.bytes.length)} · {logo.type === 'png' ? 'PNG — transparency kept' : 'JPG'}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={removeLogo}
                                aria-label="Remove logo image"
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-border/60 text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors cursor-pointer"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                          {logoError && (
                            <p className="mt-1.5 text-[10px] text-red-600 dark:text-red-400">{logoError}</p>
                          )}
                          <div className="mt-3 flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Logo size</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{logoWidth} pt</span>
                          </div>
                          <input
                            id="wm-logo-size"
                            type="range"
                            min={24}
                            max={432}
                            step={1}
                            value={logoWidth}
                            onChange={(e) => onLogoWidthChange(parseInt(e.target.value, 10))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Logo width in points"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>24 pt</span>
                            <span>200 pt</span>
                            <span>432 pt</span>
                          </div>
                        </div>
                        )}

                        {/* ─── APPLY TO PAGES: every page (default) or custom range chips ───
                            Same-to-same flow for BOTH stamp types: pick Text or Logo,
                            provide it, then choose the pages. Custom = From–To + Add
                            chips (Splitter pattern); chips are clamped into the
                            document, reversed ranges auto-swap, duplicates collapse. */}
                        <div className="border-b border-border/70 py-4">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Apply to pages</span>
                          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Apply watermark to pages">
                            <button
                              type="button"
                              onClick={() => setPageScope('all')}
                              aria-pressed={pageScope === 'all'}
                              className={`inline-flex h-11 items-center justify-center gap-2 border text-sm font-bold transition-all cursor-pointer ${pageScope === 'all' ? 'border-primary bg-primary/5 ring-1 ring-primary/40 text-foreground' : 'border-border/60 text-muted-foreground hover:bg-muted/40'}`}
                            >
                              <Stamp className="h-4 w-4" /> All pages
                            </button>
                            <button
                              type="button"
                              onClick={() => setPageScope('custom')}
                              aria-pressed={pageScope === 'custom'}
                              className={`inline-flex h-11 items-center justify-center gap-2 border text-sm font-bold transition-all cursor-pointer ${pageScope === 'custom' ? 'border-primary bg-primary/5 ring-1 ring-primary/40 text-foreground' : 'border-border/60 text-muted-foreground hover:bg-muted/40'}`}
                            >
                              <FileText className="h-4 w-4" /> Custom range
                            </button>
                          </div>
                          {pageScope === 'custom' && (
                            <div className="mt-2.5">
                              <div className="flex items-center gap-1.5">
                                <Input
                                  type="number"
                                  min={1}
                                  max={numPages || 1}
                                  value={rangeFrom}
                                  onChange={(e) => setRangeFrom(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addWmRange(); } }}
                                  className="h-9 w-full text-center text-sm tabular-nums"
                                  aria-label="Range from page"
                                />
                                <span className="text-[11px] text-muted-foreground shrink-0">–</span>
                                <Input
                                  type="number"
                                  min={1}
                                  max={numPages || 1}
                                  value={rangeTo}
                                  onChange={(e) => setRangeTo(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addWmRange(); } }}
                                  className="h-9 w-full text-center text-sm tabular-nums"
                                  aria-label="Range to page"
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  className="h-9 px-4 shrink-0 text-xs font-bold"
                                  onClick={addWmRange}
                                  disabled={!numPages}
                                >
                                  Add
                                </Button>
                              </div>
                              {wmRanges.length === 0 ? (
                                <p className="mt-1.5 text-[10px] text-muted-foreground leading-snug">
                                  No ranges yet.
                                </p>
                              ) : (
                                <div className="mt-2">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-semibold text-muted-foreground tabular-nums" aria-live="polite">
                                      Stamping <strong className="text-foreground">{stampedCount}</strong> of {numPages ?? '?'} pages
                                    </span>
                                    <button
                                      type="button"
                                      onClick={clearWmRanges}
                                      className="text-[10px] font-semibold text-muted-foreground hover:text-red-600 transition-colors"
                                    >
                                      Clear all
                                    </button>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1.5 rounded-lg border border-border/40 bg-muted/20">
                                    {wmRanges.map((r, i) => (
                                      <span
                                        key={`${r.from}-${r.to}-${i}`}
                                        className="inline-flex items-center gap-0.5 h-7 pl-2 pr-0.5 border bg-primary/10 border-primary/40 text-primary text-[11px] font-bold tabular-nums"
                                      >
                                        {r.from === r.to ? `${r.from}` : `${r.from}–${r.to}`}
                                        <button
                                          type="button"
                                          onClick={() => removeWmRange(i)}
                                          aria-label={`Remove range ${r.from} to ${r.to}`}
                                          className="inline-flex items-center justify-center h-5 w-5 hover:bg-primary/20 transition-colors"
                                        >
                                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {wmMode === 'text' && (<>
                        {/* ─── STYLE PRESETS: 15 curated one-tap looks ───
                            Sits right under the text box: type your text, tap a
                            look, done. A preset sets font, style, size, color,
                            opacity, angle, position (or Mosaic), letter spacing,
                            and background/border — using only the controls below,
                            so anything can still be fine-tuned by hand. The chip
                            highlight clears as soon as a setting is changed. */}
                        <div className="border-b border-border/70 py-4">
                          <div className="flex items-center gap-1.5 mb-2">
                            <Sparkles className="h-3 w-3 text-primary" />
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Style presets · 15 looks</span>
                          </div>
                          <div className="max-h-72 overflow-y-auto -mr-1 pr-1">
                            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                              {TEXT_PRESETS.map((p) => {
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
                                          textDecoration: p.config.underline ? 'underline' : undefined,
                                          background: p.config.bgEnabled ? p.config.bgColor : undefined,
                                          outline: p.config.borderEnabled ? `1.5px solid ${p.config.borderColor}` : undefined,
                                          outlineOffset: '1px',
                                          padding: p.config.bgEnabled || p.config.borderEnabled ? '1px 2px' : undefined,
                                        }}
                                      >
                                        Aa
                                      </span>
                                    </span>
                                    <span className="min-w-0 flex-1">
                                      <span className="block text-xs font-bold text-foreground truncate">{p.name}</span>
                                      <span className="block text-[9px] text-muted-foreground truncate tabular-nums">
                                        {p.config.fontSize} pt · {p.config.mosaic ? 'Mosaic' : POSITION_LABELS[p.config.position]} · {p.config.rotation}°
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
                        </div>

                        {/* ─── PREMIUM FONT PICKER (same-to-same with Add Text) ───
                            Categorized grid: Sans / Serif / Signature / Display / Mono.
                            Each font button is rendered in its own typeface so users
                            see exactly what they're picking — like Canva / Word.
                            Standard fonts (Helvetica/Times/Courier) are pdf-lib
                            built-ins; premium fonts are TTFs bundled on this site
                            and embedded into the PDF on apply. */}
                        <div className="border-b border-border/70 py-4">
                          <div className="flex items-center gap-1.5 mb-2">
                            <Sparkles className="h-3 w-3 text-primary" />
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
                                        onClick={() => onFontChange(f.id)}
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

                        {/* ─── STYLE TOOLBAR: Bold / Italic / Underline ───
                            Standard fonts (Helvetica/Times/Courier) get REAL
                            Bold/Italic pdf-lib variants. Premium single-weight
                            fonts get SIMULATED styles: bold via PDF fill+stroke
                            rendering (Tr 2 — same trick Word uses, uniform color
                            at any opacity) and italic via a 12° baseline slant.
                            Underline is always available. */}
                        <div className="border-b border-border/70 py-4">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Style</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onBoldChange(!bold)}
                              className={`inline-flex items-center justify-center h-9 w-9 text-sm font-bold border transition-all cursor-pointer ${bold ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'}`}
                              aria-pressed={bold}
                              title={fontDef.supportsBold ? 'Bold' : `Bold (simulated for ${fontDef.name})`}
                            >
                              <Bold className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onItalicChange(!italic)}
                              className={`inline-flex items-center justify-center h-9 w-9 text-sm italic border transition-all cursor-pointer ${italic ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'}`}
                              aria-pressed={italic}
                              title={fontDef.supportsItalic ? 'Italic' : `Italic (simulated for ${fontDef.name})`}
                            >
                              <Italic className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onUnderlineChange(!underline)}
                              className={`inline-flex items-center justify-center h-9 w-9 text-sm underline border transition-all ${underline ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'} cursor-pointer`}
                              aria-pressed={underline}
                              title="Underline"
                            >
                              <Underline className="h-4 w-4" />
                            </button>
                          </div>
                          {fontDef.source === 'custom' && (
                            <p className="mt-1.5 text-[10px] text-muted-foreground leading-tight">
                              {fontDef.name} ships in a single weight — bold and italic are applied as a simulated style.
                            </p>
                          )}
                        </div>

                        {/* ─── BACKGROUND SECTION (box behind the watermark text) ─── */}
                        <div className="border-b border-border/70 py-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                              <Square className="h-3 w-3" /> Background
                            </span>
                            <button
                              type="button"
                              onClick={() => onBgEnabledChange(!bgEnabled)}
                              className="keep-rounded relative inline-flex h-5 w-9 items-center rounded-full transition-colors bg-primary"
                              aria-pressed={bgEnabled}
                              aria-label={bgEnabled ? 'Disable watermark background' : 'Enable watermark background'}
                            >
                              <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${bgEnabled ? 'translate-x-5' : 'translate-x-1'}`} />
                            </button>
                          </div>
                          {bgEnabled && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <input
                                  type="color"
                                  value={bgColor}
                                  onChange={(e) => onBgColorChange(e.target.value)}
                                  className="h-9 w-12 cursor-pointer bg-background p-0.5 border border-border/60"
                                  aria-label="Pick background color"
                                />
                                <input
                                  type="text"
                                  value={bgColor}
                                  onChange={(e) => onBgColorChange(e.target.value)}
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
                                  value={bgPadding}
                                  onChange={(e) => {
                                    const n = parseInt(e.target.value, 10);
                                    if (!isNaN(n) && n >= 0 && n <= 40) onBgPaddingChange(n);
                                  }}
                                  className="w-20 text-sm h-8"
                                  aria-label="Background padding in points"
                                />
                              </div>
                              {/* Quick swatches */}
                              <div className="flex items-center gap-1 flex-wrap">
                                {['#FFFFFF', '#000000', '#FFD600', '#FFEB3B', '#4CAF50', '#2196F3', '#FF9800', '#F44336'].map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => onBgColorChange(c)}
                                    className="keep-rounded h-6 w-6 border border-border/60 hover:scale-110 transition-transform"
                                    style={{ background: c }}
                                    aria-label={`Background color ${c}`}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* ─── BORDER SECTION (outline around the watermark text box) ─── */}
                        <div className="border-b border-border/70 py-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                              <Square className="h-3 w-3" /> Border
                            </span>
                            <button
                              type="button"
                              onClick={() => onBorderEnabledChange(!borderEnabled)}
                              className="keep-rounded relative inline-flex h-5 w-9 items-center rounded-full transition-colors bg-primary"
                              aria-pressed={borderEnabled}
                              aria-label={borderEnabled ? 'Disable watermark border' : 'Enable watermark border'}
                            >
                              <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${borderEnabled ? 'translate-x-5' : 'translate-x-1'}`} />
                            </button>
                          </div>
                          {borderEnabled && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <input
                                  type="color"
                                  value={borderColor}
                                  onChange={(e) => onBorderColorChange(e.target.value)}
                                  className="h-9 w-12 cursor-pointer bg-background p-0.5 border border-border/60"
                                  aria-label="Pick border color"
                                />
                                <input
                                  type="text"
                                  value={borderColor}
                                  onChange={(e) => onBorderColorChange(e.target.value)}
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
                                  value={borderWidth}
                                  onChange={(e) => {
                                    const n = parseFloat(e.target.value);
                                    if (!isNaN(n) && n >= 0.5 && n <= 10) onBorderWidthChange(n);
                                  }}
                                  className="w-20 text-sm h-8"
                                  aria-label="Border width in points"
                                />
                              </div>
                              {/* Quick border color swatches */}
                              <div className="flex items-center gap-1 flex-wrap">
                                {['#000000', '#525252', '#DC2626', '#16A34A', '#2563EB', '#CA8A04', '#7C3AED', '#FFFFFF'].map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => onBorderColorChange(c)}
                                    className={`keep-rounded h-6 w-6 border ${c === '#FFFFFF' ? 'border-border' : 'border-border/60'} hover:scale-110 transition-transform`}
                                    style={{ background: c }}
                                    aria-label={`Border color ${c}`}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* ─── LETTER SPACING (tracking) slider ─── */}
                        <div className="border-b border-border/70 py-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Letter spacing</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{letterSpacing > 0 ? '+' : ''}{letterSpacing} pt</span>
                          </div>
                          <input
                            type="range"
                            min={-3}
                            max={15}
                            step={0.5}
                            value={letterSpacing}
                            onChange={(e) => onLetterSpacingChange(Number(e.target.value))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Letter spacing"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>-3pt (tight)</span>
                            <span>15pt (loose)</span>
                          </div>
                        </div>

                        {/* Font size — raw slider bordered section */}
                        <div className="border-b border-border/70 py-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Font size</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{fontSize} pt</span>
                          </div>
                          <input
                            id="wm-size"
                            type="range"
                            min={8}
                            max={144}
                            step={1}
                            value={fontSize}
                            onChange={(e) => onFontSizeChange(parseInt(e.target.value, 10))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Font size"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>8 pt</span>
                            <span>72 pt</span>
                            <span>144 pt</span>
                          </div>
                          {/* Fit to page (PDFCraft font_size 0): size is computed
                              per page so the text spans about half the page
                              diagonal (clamped 6-300 pt). */}
                          <div className="mt-2.5 flex items-center gap-2">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={fitToPage}
                              onClick={() => onFitToPageChange(!fitToPage)}
                              className="keep-rounded relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors bg-primary"
                              aria-label={fitToPage ? 'Disable fit to page size' : 'Enable fit to page size'}
                            >
                              <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${fitToPage ? 'translate-x-5' : 'translate-x-1'}`} />
                            </button>
                            <span className="text-sm font-bold text-foreground">Fit to page</span>
                            <span className="text-[10px] text-muted-foreground">{fitToPage ? `Size follows the page (${Math.round(effFontSize)} pt on page 1)` : 'Size the text to about half the page diagonal, per page'}</span>
                          </div>
                        </div>

                        {/* Color — bordered section */}
                        <div className="border-b border-border/70 py-4">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Color</span>
                          <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                            {PRESET_COLORS.map((c) => {
                              const active = color.toUpperCase() === c.hex.toUpperCase();
                              return (
                                <button
                                  key={c.hex}
                                  type="button"
                                  onClick={() => onColorChange(c.hex)}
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
                              id="wm-color"
                              type="color"
                              value={color}
                              onChange={(e) => onColorChange(e.target.value)}
                              className="h-8 w-12 border border-border/40 cursor-pointer p-0 bg-transparent"
                              aria-label="Custom color"
                            />
                            <input
                              type="text"
                              value={color}
                              onChange={(e) => onColorChange(e.target.value)}
                              className="text-[11px] font-mono h-8 w-24 px-2 border border-border/40 bg-background text-foreground"
                              aria-label="Hex color"
                            />
                            <span className="text-[10px] text-muted-foreground">Custom hex</span>
                          </div>
                        </div>
                        </>)}

                        {/* Opacity — raw slider bordered section */}
                        <div className="border-b border-border/70 py-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Opacity</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{opacity}%</span>
                          </div>
                          <input
                            id="wm-opacity"
                            type="range"
                            min={10}
                            max={100}
                            step={5}
                            value={opacity}
                            onChange={(e) => onOpacityChange(parseInt(e.target.value, 10))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Opacity"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>10% (faint)</span>
                            <span>55%</span>
                            <span>100% (solid)</span>
                          </div>
                        </div>

                        {/* Position — 3×3 grid picker + Mosaic + free drag placement.
                            Nine zones make picking instant; dragging the stamp
                            in the live preview places it anywhere (Custom).
                            Mosaic ignores the zone and repeats the stamp across
                            the whole page, so the grid dims while it's on. */}
                        <div className="border-b border-border/70 py-4">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2.5">Position</span>
                          <div className="flex items-center gap-4 sm:gap-5">
                            <div
                              role="radiogroup"
                              aria-label="Watermark position on the page"
                              className={`grid shrink-0 grid-cols-3 border border-border/70 transition-opacity ${mosaic ? 'pointer-events-none opacity-35' : ''}`}
                            >
                              {POSITION_OPTIONS.map((pos) => {
                                const active = !mosaic && !customPos && position === pos;
                                return (
                                  <button
                                    key={pos}
                                    type="button"
                                    role="radio"
                                    aria-checked={active}
                                    aria-label={POSITION_LABELS[pos]}
                                    onClick={() => onPositionChange(pos)}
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
                                  aria-checked={mosaic}
                                  onClick={() => onMosaicChange(!mosaic)}
                                  className="keep-rounded relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors bg-primary"
                                  aria-label={mosaic ? 'Disable mosaic tiling' : 'Enable mosaic tiling'}
                                >
                                  <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${mosaic ? 'translate-x-5' : 'translate-x-1'}`} />
                                </button>
                                <span className="text-sm font-bold text-foreground">Mosaic</span>
                              </div>
                              <p className="mt-1 text-[10px] text-muted-foreground leading-snug">
                                {mosaic
                                  ? 'Tiled across the page — position ignored.'
                                  : 'Single stamp — position applies.'}
                              </p>
                              <p className="mt-1 text-[10px] leading-snug" aria-live="polite">
                                {customPos && !mosaic ? (
                                  <span className="font-semibold text-primary">Custom — drag in the preview to fine-tune.</span>
                                ) : null}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Rotation — slider + quick presets (fine −180°..+180° control in one
                            compact block; the classic diagonal 45° is still one tap away) */}
                        <div className="border-b border-border/70 py-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Rotation</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{rotation}°</span>
                          </div>
                          <input
                            id="wm-rotation"
                            type="range"
                            min={-180}
                            max={180}
                            step={5}
                            value={rotation}
                            onChange={(e) => onRotationChange(Number(e.target.value))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Rotation angle"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>-180°</span>
                            <span>0°</span>
                            <span>+180°</span>
                          </div>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {[-90, -45, 0, 45, 90, 135, 180].map((r) => {
                              const active = rotation === r;
                              return (
                                <button
                                  key={r}
                                  type="button"
                                  onClick={() => onRotationChange(r)}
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

                        {/* ─── BEHIND PAGE CONTENT (PDFCraft behind: true) ───
                            Draws the stamp underneath the page's own text and
                            images instead of on top. */}
                        <div className="border-b border-border/70 py-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Behind page content</span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={behindPage}
                              onClick={() => onBehindPageChange(!behindPage)}
                              className="keep-rounded relative inline-flex h-5 w-9 items-center rounded-full transition-colors bg-primary"
                              aria-label={behindPage ? 'Disable behind page content' : 'Enable behind page content'}
                            >
                              <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${behindPage ? 'translate-x-5' : 'translate-x-1'}`} />
                            </button>
                          </div>
                          <p className="text-[10px] text-muted-foreground leading-snug">
                            {behindPage
                              ? 'Drawn under page text and images.'
                              : 'Off — drawn on top of page content.'}
                          </p>
                        </div>

                      </div>
                    }
                    actionLabel="Add Watermark"
                    onAction={handleApplyWatermark}
                    isProcessing={isProcessing}
                    actionDisabled={!numPages || (wmMode === 'text' ? !wmText.trim() : !logo) || pageScopeInvalid}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel
                      ? progressLabel
                      : numPages && pdfFile
                        ? `${numPages} page${numPages === 1 ? '' : 's'} · ${formatBytes(pdfFile.size)}`
                        : 'Reading PDF…'}
                  />
                  {shortcuts.modal}
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                  </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (Add Watermark — desktop lg+ uses inline sidebar, untouched) ──
                  GATED: only rendered while the split-view workspace exists (file uploaded, no result yet). */}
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


        {!pdfFile && (<>
          {/* Demo image — clean text-free illustration with SEO microdata */}
          <ToolDemoImage
          src="/images/pdf-tools/pdf-watermark.webp"
          alt="Free online PDF watermark tool illustration showing a document with a semi-transparent stamp overlay"
          ariaLabel="pdf-watermark illustration"
          eager={false}
          />
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <FeatureList title='The Best Free PDF Watermark' sub='Text or logo image, fonts, color, opacity, position, rotation — full control. No signup, no watermark from us, no limits. 100% browser-based.' features={FEATURE_CARDS} band="light" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: HOW IT WORKS
            ═══════════════════════════════════════════════════════════════════ */}
        <HowItWorksSteps title='Watermark a PDF in 3 Steps' steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
        <UseCaseList title='Stamp PDFs for Every Job' sub='From draft stamps to brand labels to copyright notices — watermark PDFs the easy way.' useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7.5: COMPLETE A-TO-Z GUIDE
            ═══════════════════════════════════════════════════════════════════ */}
        {/* SECTION 7.4: DEEP GUIDE — sits ABOVE the Complete Guide */}
        <ToolDeepGuide content={PDF_DEEP_GUIDE['/pdf-watermark/']} />

        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to adding text and logo watermarks to PDF pages">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Watermark: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about adding a text watermark to PDF pages — positions, opacity, rotation, font size, and how to make the mark permanent.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Watermark?</h3>
                <p>
                  A <strong>PDF watermark</strong> is a tool that adds a text label — or your logo image — across every page of a PDF. Instead of opening the PDF in an editor, drawing the text by hand on each page, and re-exporting, you drop the file onto the tool, type your text (or upload a logo), pick a position, opacity, rotation, and size, click one button, and get back a new PDF with the watermark stamped on every page.
                </p>
                <p>
                  Think of it as a rubber stamp for digital documents. You tell the tool what to print (DRAFT, CONFIDENTIAL, your name, a date, a brand) and how it should look (which of the 17 fonts, where on the page, how solid, what angle, how big). Standard PDF fonts (Helvetica, Times, Courier) are built into every viewer; premium fonts are embedded into the file, so the watermark opens the same way in any reader. Nothing is uploaded. Nothing is sent to a server. Everything happens inside your browser.
                </p>

                <h3>Why Use Our Free PDF Watermark?</h3>
                <p>Here are six reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Nine positions + Mosaic tiling.</strong> Tap a cell in the 3×3 position grid — Center, the four corners, or the four edges — and the tool calculates the right x and y for each page. Want all-over coverage? Flip on Mosaic and the stamp repeats across the whole page.
                  </li>
                  <li>
                    <strong>17 fonts with full styling.</strong> Standard PDF fonts (Helvetica, Times, Courier) with bold and italic variants, plus 14 premium fonts — signature scripts for name stamps, display faces for big DRAFT marks. Bold, italic, underline, letter spacing, a background box, and a border box are all one click away.
                  </li>
                  <li>
                    <strong>Adjustable opacity.</strong> The opacity slider runs from 10 percent to 100 percent. Lower opacity makes a faint, see-through watermark over the text. Higher opacity makes a solid, bold watermark on top.
                  </li>
                  <li>
                    <strong>Adjustable rotation.</strong> Drag the rotation slider anywhere from -180 to +180 degrees in 5-degree steps, or tap a preset: 0 (straight), 45 and -45 (diagonals), 90 and -90 (sideways), 135, and 180 (upside down). A diagonal watermark across the center is the classic draft stamp look.
                  </li>
                  <li>
                    <strong>Adjustable font size.</strong> Drag the slider from 8 to 144 points. Bigger sizes are more visible but can crowd the page. Smaller sizes are subtle but may be missed. Standard fonts render identically on every device; premium fonts are embedded so they travel with the file.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No PDF is ever uploaded to a server. The whole job runs inside your browser using the pdf-lib JavaScript library.
                  </li>
                </ul>

                <h3>How PDF Watermarking Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>pdf-lib</strong> JavaScript library. When you click Watermark &amp; Download, the tool does four things:
                </p>
                <p>
                  First, it loads your PDF into memory and reads the page count and size. Second, it reads your settings — the text, font, style, position, opacity, rotation, font size, and color. Third, it loops through every page and calls page.drawText() with your text and the calculated x and y coordinates (compensating for any page rotation so the stamp lands upright). Fourth, it saves the new PDF and offers it for download.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your device. That means your contracts, client work, or internal documents stay completely private — perfect for sensitive material you cannot risk uploading to a random website.
                </p>

                <h3>Step-by-Step: Using the PDF Watermark</h3>
                <p>Follow these five steps to watermark a PDF:</p>
                <ol>
                  <li>
                    <strong>Add your PDF.</strong> Click the drop zone and pick a file, drag a PDF onto the zone, or paste from clipboard with Ctrl/Cmd + V. The file name, page count, and size appear in the panel below.
                  </li>
                  <li>
                    <strong>Type your watermark text — or upload a logo.</strong> In Text mode, type the words you want stamped on every page (DRAFT, CONFIDENTIAL, INTERNAL ONLY, your name, a date, a brand). In Logo mode, upload a PNG, JPG, WebP, GIF, BMP, or SVG image — PNG keeps its transparent background. Keep logos reasonably small; the size slider scales them in points.
                  </li>
                  <li>
                    <strong>Pick a position.</strong> Tap a cell in the 3×3 grid, or simply drag the watermark in the live preview to place it anywhere on the page (clicking the page jumps it there). Turn on Mosaic to repeat the stamp across the whole page. Center is the classic draft stamp look. Top-right or Bottom-right are good for small brand marks. Top-center and Bottom-center work for headers and footers.
                  </li>
                  <li>
                    <strong>Set opacity, rotation, and font size.</strong> Drag the opacity slider (10 to 100 percent). Drag the rotation slider (0 straight, 45 diagonal). Drag the font size slider (8 is small, 144 is large) — or work directly on the red frame in the live preview: drag it to move, drag any white corner handle to make it bigger or smaller, and grab the round knob above the frame to rotate it right there, scroll or pinch its frame to resize, and click the page to jump it anywhere. Adjust until the preview looks right.
                  </li>
                  <li>
                    <strong>Click Watermark &amp; Download.</strong> The tool writes the text onto every page in your browser, saves the new PDF, and offers it for download. Open it in any PDF viewer to confirm the result.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Watermarking</h3>
                <p>Here are three real jobs where a PDF watermark is exactly the right tool:</p>
                <ul>
                  <li>
                    <strong>DRAFT stamp on contracts.</strong> A lawyer has a 30-page contract to send to opposing counsel for review. They drop it in, type DRAFT, pick Center, set opacity to 30 percent, pick rotation 45 degrees, set font size 72, click Watermark &amp; Download. Every page now reads DRAFT across the middle.
                  </li>
                  <li>
                    <strong>CONFIDENTIAL on internal docs.</strong> An HR coordinator has a 15-page policy document to send to managers. They drop it in, type CONFIDENTIAL, pick Top-center, set opacity to 80 percent, pick rotation 0, set font size 24, click Watermark &amp; Download. The word CONFIDENTIAL sits on top of every page.
                  </li>
                  <li>
                    <strong>Brand name on marketing PDFs.</strong> A marketing manager has a 40-page product catalog to email to dealers. They drop it in, type the brand name, pick Bottom-right, set opacity to 100 percent, pick rotation 0, set font size 18, click Watermark &amp; Download. The brand mark sits in the corner of every page.
                  </li>
                </ul>

                <h3>Who Uses a PDF Watermark? Industries and Roles</h3>
                <p>Many people need to stamp a label across every page. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Legal — drafts and confidential.</strong> Lawyers stamp DRAFT on contracts in negotiation, CONFIDENTIAL on internal memoranda, and PRIVILEGED on attorney work product before sharing.
                  </li>
                  <li>
                    <strong>Designers and marketing — brand marks.</strong> Designers stamp their brand, client name, or project code on mockups, presentations, and proofs before sending for review so the source is clear.
                  </li>
                  <li>
                    <strong>Sales — proposals and quotes.</strong> Sales teams stamp PROPOSAL, VALID 30 DAYS, or the customer name on quotes and proposals so the document is clearly tied to a deal and a date.
                  </li>
                  <li>
                    <strong>Authors — manuscript drafts.</strong> Authors stamp DRAFT v1.2 or their name on manuscript PDFs sent to editors and beta readers so the version is clear and the source is credited.
                  </li>
                  <li>
                    <strong>HR — internal policies.</strong> HR coordinators stamp INTERNAL ONLY or CONFIDENTIAL on policy documents, salary guides, and org charts before distribution to managers and staff.
                  </li>
                </ul>

                <h3>PDF Watermark Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about watermarking PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Watermark</strong></dt>
                    <dd>A text label written on top of the content of every page. Watermarks identify a document as a draft, confidential, branded, or versioned without changing the underlying text.</dd>
                  </div>
                  <div>
                    <dt><strong>Opacity</strong></dt>
                    <dd>How solid the watermark looks. 100 percent means fully solid (the watermark sits on top of everything). 10 percent means almost see-through. Most draft stamps use 25 to 50 percent opacity.</dd>
                  </div>
                  <div>
                    <dt><strong>Position</strong></dt>
                    <dd>Where on the page the watermark sits. The 3×3 grid offers nine positions (Center, four corners, four edges); the tool calculates the right x and y for each page size. Mosaic tiling overrides the position and repeats the stamp everywhere.</dd>
                  </div>
                  <div>
                    <dt><strong>Rotation</strong></dt>
                    <dd>The angle of the watermark text. 0 degrees is straight, 45 degrees is diagonal (the classic draft stamp look), negative 45 degrees is the other diagonal. A slider plus one-tap presets cover the common looks.</dd>
                  </div>
                  <div>
                    <dt><strong>Standard vs embedded fonts</strong></dt>
                    <dd>Standard PDF fonts (Helvetica, Times, Courier) are built into every viewer and add almost nothing to the file size. Premium fonts (like Dancing Script or Bebas Neue) are embedded into the watermarked PDF — a slightly bigger file, but the exact typeface displays on every device.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>A JavaScript library that can read, modify, and write PDF files in the browser. We use it to load your PDF, call page.drawText() on every page with your settings, and save the watermarked copy.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your watermarked PDFs will look clean and professional:</p>
                <ul>
                  <li>
                    <strong>Use a 45-degree diagonal for draft stamps.</strong> A diagonal DRAFT or CONFIDENTIAL across the center is the classic look readers expect. Set opacity to 25 to 35 percent so the text shows through clearly without hiding content.
                  </li>
                  <li>
                    <strong>Lower opacity for subtle branding.</strong> For brand marks and version labels, set opacity to 50 to 70 percent so the watermark is visible but does not fight with the page content. Place in a corner (Bottom-right is classic).
                  </li>
                  <li>
                    <strong>Higher opacity for clear notices.</strong> For INTERNAL ONLY or DO NOT DISTRIBUTE notices that readers must see, set opacity to 100 percent and place at Top-center. The watermark sits solid on top of the page.
                  </li>
                  <li>
                    <strong>Test on one page first.</strong> Drop the PDF, set everything, click Watermark &amp; Download, and check the result on page 1. If the size or opacity is wrong, tweak the settings and run again — the original is untouched.
                  </li>
                  <li>
                    <strong>Keep the original PDF.</strong> The tool builds a new watermarked copy — your source file stays untouched on your device. Keep both so you can re-watermark with different text or settings if the first version was wrong.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most watermark problems:</p>
                <ul>
                  <li>
                    <strong>Too high opacity that hides text.</strong> A 100-percent watermark on top of body text can make the page unreadable. For draft and confidential stamps, stick to 20 to 40 percent opacity.
                  </li>
                  <li>
                    <strong>Wrong position for the content.</strong> A Bottom-center watermark may overlap page numbers or footers. A Center watermark may overlap charts. Check the result on a busy page and pick a position that fits.
                  </li>
                  <li>
                    <strong>Too small font size.</strong> A font size of 12 is hard to see. For draft stamps across the page, start at 48 to 72 points. For corner brand marks, 18 to 24 points is fine.
                  </li>
                  <li>
                    <strong>Forgetting to set rotation.</strong> A straight (0-degree) watermark is fine for headers and footers but looks odd as a draft stamp. For the classic draft look, pick 45 degrees diagonal across the center.
                  </li>
                </ul>

                <h3>PDF Watermark vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF watermark</strong> is the right tool when you need to stamp a label on every page — draft, confidential, brand, version, or owner. It only writes new text, so the underlying content stays identical. The trade-off is that the file size grows slightly because the watermark text is added to every page.
                </p>
                <p>
                  A <strong>PDF merger</strong> bundles many small PDFs into one — useful when the watermark is the last step before sharing. A <strong>PDF compressor</strong> shrinks file size without changing what readers see. Most users keep several tools around: the watermark for stamping, the merger for combining, and the compressor for slimming. A common workflow is merge, watermark, compress — in that order.
                </p>

                <h3>Ready to Watermark Your PDF?</h3>
                <p>
                  You now know what a PDF watermark is, how it works, who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your PDF onto the upload zone, type your watermark text, pick a position, opacity, rotation, and font size, and click Watermark &amp; Download. In a few seconds you will have a new PDF with your text stamped on every page. It is free, private, and runs fully inside your browser.
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ════════════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-watermark/" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">
              Ready to Watermark Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark from us. Start from 15 style presets or pick from 17 fonts, set color, opacity, position, rotation. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Stamp className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-page-remover/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Page Remover</a>{' · '}
              <a href="/pdf-page-reorder/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Page Reorder</a>{' · '}
              <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
