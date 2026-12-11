'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { setImageHandoff, useAdoptImageHandoff } from '@/lib/image-handoff';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import {
  Type, Download, Zap, Shield, Star, Sparkles, Check, AlertTriangle,
  ArrowUpLeft, ArrowUp, ArrowUpRight,
  ArrowLeft, ArrowRight,
  ArrowDownLeft, ArrowDown, ArrowDownRight,
  Circle, type LucideIcon,
} from '@/components/shared/sprite-icons';
// jsPDF is dynamically imported in handleDownload (PDF format only) so it is
// not pulled into the route's initial bundle — same pattern as Image to PDF.

/**
 * Image Watermark — add a text watermark to an image to an image, 100% browser-based.
 *
 * Drawing pipeline:
 *  - Draw the source image to an offscreen canvas (capped at 4096px max side).
 *  - Build the font shorthand: `${italic?'italic ':''}${bold?'bold ':''}${size}px ${stack}`.
 *  - Set ctx.fillStyle = color, ctx.globalAlpha = opacity/100.
 *  - Single text: position via the 3x3 grid using ctx.textAlign + ctx.textBaseline
 *    + a computed top-Y (so multi-line text blocks stay correctly aligned).
 *  - Tile watermark: ctx.save() → translate to canvas center → rotate by
 *    tileAngle → draw the text in a diagonal grid covering the rotated
 *    diagonal extent → ctx.restore(). Tile alpha is capped lower (~30-60%)
 *    so the watermark doesn't overpower the underlying image.
 *
 * All processing uses the HTML5 Canvas API — no server upload, no crash on
 * large images (working + output canvas capped to 4096px max side for safety
 * on mobile). Canvas processing is wrapped in try/catch so any failure
 * (tainted canvas, OOM, etc.) is caught and surfaced inline.
 */

type FontFamily = 'sans' | 'serif' | 'mono' | 'cursive';
type Position =
  | 'top-left' | 'top-center' | 'top-right'
  | 'mid-left' | 'center' | 'mid-right'
  | 'bottom-left' | 'bottom-center' | 'bottom-right';
type OutFormat = 'png' | 'jpg' | 'webp' | 'pdf' | 'bmp' | 'original';

const FORMAT_LABELS: Record<OutFormat, string> = {
  png: 'PNG',
  jpg: 'JPG',
  webp: 'WebP',
  pdf: 'PDF',
  bmp: 'BMP',
  original: 'Original',
};

const FORMAT_DESCRIPTIONS: Record<OutFormat, string> = {
  png: 'Lossless + transparency',
  jpg: 'Best for photos · smallest size',
  webp: 'Modern · smallest file',
  pdf: 'Document',
  bmp: 'Uncompressed',
  original: 'Keep original format',
};

function mimeForFormat(format: OutFormat): string {
  switch (format) {
    case 'png': return 'image/png';
    case 'jpg': return 'image/jpeg';
    case 'webp': return 'image/webp';
    case 'bmp': return 'image/bmp';
    case 'pdf': return 'image/png'; // preview only
    case 'original': return 'image/png'; // preview only
  }
}

function extForFormat(format: OutFormat): string {
  switch (format) {
    case 'png': return 'png';
    case 'jpg': return 'jpg';
    case 'webp': return 'webp';
    case 'bmp': return 'bmp';
    case 'pdf': return 'pdf';
    case 'original': return 'original';
  }
}

// Canvas ignores invalid fillStyle values (silently keeps the previous one),
// so a hand-typed hex without "#" (e.g. "fff") would silently fall back to the
// previous color. Normalize "#rgb"/"#rrggbb" (with or without "#") and fall
// back to the control's default on anything else.
function normalizeHexColor(input: string, fallback: string): string {
  let v = input.trim();
  if (v && !v.startsWith('#')) v = `#${v}`;
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) return v;
  return fallback;
}

// "Original" keeps the SOURCE format for the watermarked output when the
// browser can encode it (JPEG/PNG/WebP); GIF/BMP/etc. fall back to PNG
// (same fallback as the explicit BMP option).
function mimeForOutput(format: OutFormat, origMime: string): string {
  if (format === 'original') {
    return origMime === 'image/jpeg' || origMime === 'image/webp' || origMime === 'image/png'
      ? origMime
      : 'image/png';
  }
  return mimeForFormat(format);
}

function qualityForOutput(format: OutFormat, origMime: string): number | undefined {
  if (format === 'jpg' || format === 'webp') return 0.92;
  if (format === 'original' && (origMime === 'image/jpeg' || origMime === 'image/webp')) return 0.92;
  return undefined;
}

// Derive the file extension from the ACTUAL encoded data URL, so BMP→PNG and
// GIF→PNG fallbacks (and "Original" re-encodes) always get a correct name.
function extFromDataUrl(dataUrl: string, format: OutFormat): string {
  if (format === 'original') {
    const m = dataUrl.slice(5, dataUrl.indexOf(';'));
    if (m === 'image/jpeg') return 'jpg';
    if (m === 'image/webp') return 'webp';
    if (m === 'image/bmp') return 'bmp';
    return 'png';
  }
  if (format === 'bmp' && dataUrl.startsWith('data:image/png')) return 'png';
  return extForFormat(format);
}

const FONT_FAMILIES: { key: FontFamily; label: string; stack: string }[] = [
  { key: 'sans', label: 'Sans', stack: 'Arial, Helvetica, sans-serif' },
  { key: 'serif', label: 'Serif', stack: 'Georgia, "Times New Roman", serif' },
  { key: 'mono', label: 'Mono', stack: '"Courier New", monospace' },
  { key: 'cursive', label: 'Cursive', stack: '"Brush Script MT", "Lucida Handwriting", cursive' },
];

const POSITIONS: { key: Position; icon: LucideIcon; label: string; row: number; col: number }[] = [
  { key: 'top-left', icon: ArrowUpLeft, label: 'Top Left', row: 0, col: 0 },
  { key: 'top-center', icon: ArrowUp, label: 'Top Center', row: 0, col: 1 },
  { key: 'top-right', icon: ArrowUpRight, label: 'Top Right', row: 0, col: 2 },
  { key: 'mid-left', icon: ArrowLeft, label: 'Middle Left', row: 1, col: 0 },
  { key: 'center', icon: Circle, label: 'Center', row: 1, col: 1 },
  { key: 'mid-right', icon: ArrowRight, label: 'Middle Right', row: 1, col: 2 },
  { key: 'bottom-left', icon: ArrowDownLeft, label: 'Bottom Left', row: 2, col: 0 },
  { key: 'bottom-center', icon: ArrowDown, label: 'Bottom Center', row: 2, col: 1 },
  { key: 'bottom-right', icon: ArrowDownRight, label: 'Bottom Right', row: 2, col: 2 },
];

// ─── Style presets ─────────────────────────────────────────────────────────
// One tap applies the whole look (font, size, color, weight, position,
// opacity, tile mode + angle) to the user's own text. Every value maps 1:1
// onto the controls below, so a preset is just a recipe — fully tweakable
// afterwards. Tile/ghost looks intentionally run at lower opacity: that is
// what keeps them readable OVER a photo (the engine also caps tile alpha at
// 60%), while solid single-stamp looks run 75–100% so they always read.
type WatermarkPreset = {
  id: string;
  name: string;
  blurb: string;
  sampleText: string;
  config: {
    fontFamily: FontFamily;
    fontSize: number;
    color: string;
    bold: boolean;
    italic: boolean;
    position: Position;
    opacity: number;
    tile: boolean;
    tileAngle: number;
  };
};

const TEXT_PRESETS: WatermarkPreset[] = [
  { id: 'proof-tile', name: 'Proof Tile', blurb: 'Diagonal PROOF repeat — the stock-photo proof look', sampleText: 'PROOF',
    config: { fontFamily: 'mono', fontSize: 40, color: '#FFFFFF', bold: true, italic: false, position: 'center', opacity: 35, tile: true, tileAngle: 45 } },
  { id: 'classic-draft', name: 'Classic Draft', blurb: 'The classic diagonal DRAFT overlay', sampleText: 'DRAFT',
    config: { fontFamily: 'sans', fontSize: 48, color: '#FFFFFF', bold: true, italic: false, position: 'center', opacity: 30, tile: true, tileAngle: 30 } },
  { id: 'confidential', name: 'Confidential', blurb: 'Red typewriter warning across the photo', sampleText: 'CONFIDENTIAL',
    config: { fontFamily: 'mono', fontSize: 30, color: '#DC2626', bold: true, italic: false, position: 'center', opacity: 45, tile: true, tileAngle: 15 } },
  { id: 'dark-tile', name: 'Dark Tile', blurb: 'Ink tiling that shows up on bright or white photos', sampleText: 'SAMPLE',
    config: { fontFamily: 'sans', fontSize: 36, color: '#111827', bold: true, italic: false, position: 'center', opacity: 30, tile: true, tileAngle: 45 } },
  { id: 'center-brand', name: 'Center Brand', blurb: 'Bold centered brand mark', sampleText: 'YOUR BRAND',
    config: { fontFamily: 'sans', fontSize: 56, color: '#FFFFFF', bold: true, italic: false, position: 'center', opacity: 80, tile: false, tileAngle: 30 } },
  { id: 'ghost-center', name: 'Ghost Center', blurb: 'Huge soft ghost stamp across the middle', sampleText: 'SAMPLE',
    config: { fontFamily: 'sans', fontSize: 96, color: '#FFFFFF', bold: true, italic: false, position: 'center', opacity: 18, tile: false, tileAngle: 30 } },
  { id: 'solid-sold', name: 'Solid Sold', blurb: 'Full-strength center stamp — listings & sales', sampleText: 'SOLD',
    config: { fontFamily: 'sans', fontSize: 88, color: '#FFFFFF', bold: true, italic: false, position: 'center', opacity: 100, tile: false, tileAngle: 30 } },
  { id: 'studio-credit', name: 'Studio Credit', blurb: 'Discreet copyright line in the corner', sampleText: '© Your Studio',
    config: { fontFamily: 'sans', fontSize: 24, color: '#FFFFFF', bold: false, italic: false, position: 'bottom-right', opacity: 75, tile: false, tileAngle: 30 } },
  { id: 'photo-credit', name: 'Photo Credit', blurb: 'Classic @handle credit, bottom corner', sampleText: '@yourhandle',
    config: { fontFamily: 'sans', fontSize: 22, color: '#FFFFFF', bold: false, italic: false, position: 'bottom-left', opacity: 80, tile: false, tileAngle: 30 } },
  { id: 'elegant-serif', name: 'Elegant Serif', blurb: 'Italic serif caption along the bottom', sampleText: 'Your Name',
    config: { fontFamily: 'serif', fontSize: 36, color: '#FFFFFF', bold: false, italic: true, position: 'bottom-center', opacity: 85, tile: false, tileAngle: 30 } },
  { id: 'script-signature', name: 'Script Signature', blurb: 'Handwritten-style signature mark', sampleText: 'Alex Morgan',
    config: { fontFamily: 'cursive', fontSize: 48, color: '#FFFFFF', bold: false, italic: false, position: 'bottom-right', opacity: 90, tile: false, tileAngle: 30 } },
  { id: 'top-handle', name: 'Top Handle', blurb: 'Social handle tag in the top corner', sampleText: '@yourbrand',
    config: { fontFamily: 'sans', fontSize: 26, color: '#FFFFFF', bold: true, italic: false, position: 'top-left', opacity: 85, tile: false, tileAngle: 30 } },
];

export default function ImageWatermarkClient() {
  // Upload state
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);

  // Text settings
  const [text, setText] = useState('Sample Text');
  const [fontFamily, setFontFamily] = useState<FontFamily>('sans');
  const [fontSize, setFontSize] = useState(48);
  const [color, setColor] = useState('#ffffff');
  const [bold, setBold] = useState(false);
  const [italic, setItalic] = useState(false);
  const [position, setPosition] = useState<Position>('center');
  const [opacity, setOpacity] = useState(100);
  const [tile, setTile] = useState(false);
  const [tileAngle, setTileAngle] = useState(30);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  // Output
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultDims, setResultDims] = useState<{ w: number; h: number } | null>(null);
  const [format, setFormat] = useState<OutFormat>('png');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // True when a load attempt failed — keeps the workspace visible so the
  // inline error card is shown instead of silently returning to the dropzone.
  const [loadFailed, setLoadFailed] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  // Track the current object URL so it can be revoked on replace / reset / unmount
  const objectUrlRef = useRef<string | null>(null);
  useEffect(() => { objectUrlRef.current = originalUrl; }, [originalUrl]);

  const loadFile = useCallback((file: File) => {
    setErrorMsg(null);
    setLoadFailed(false);
    if (!file.type.startsWith('image/')) {
      setErrorMsg(`${file.name} is not a supported image file. Try JPG, PNG, or WebP.`);
      setLoadFailed(true);
      return;
    }
    if (file.size > 50 * 1024 * 1024) { // 50 MB cap
      setErrorMsg(`${file.name} is larger than 50 MB. Please choose a smaller file.`);
      setLoadFailed(true);
      return;
    }
    // Revoke the previous image's object URL (replace flow)
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setOriginalUrl(url);
    setOriginalFile(file);
    setImageHandoff(file);
    const img = new Image();
    img.onload = () => {
      setOriginalDims({ width: img.naturalWidth, height: img.naturalHeight });
      imgRef.current = img;
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      if (objectUrlRef.current === url) objectUrlRef.current = null;
      imgRef.current = null;
      setOriginalUrl(null);
      setOriginalFile(null);
      setOriginalDims(null);
      setResultUrl(null);
      setResultDims(null);
      setErrorMsg('Could not read this image file. It may be corrupt or in an unsupported format. Try JPG or PNG.');
      setLoadFailed(true);
    };
    img.src = url;
  }, []);
  // Dashboard carry-over: adopt the image the user brought from another
  // image tool (arrived via the sidebar rail — imgDash flag set).
  useAdoptImageHandoff(loadFile);

  // Revoke the object URL on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) loadFile(e.target.files[0]);
  }, [loadFile]);
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files?.[0]) loadFile(e.dataTransfer.files[0]);
  }, [loadFile]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);

  const handleReset = useCallback(() => {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = null;
    imgRef.current = null;
    setOriginalUrl(null);
    setOriginalFile(null);
    setOriginalDims(null);
    setResultUrl(null);
    setResultDims(null);
    setErrorMsg(null);
    setLoadFailed(false);
    setText('Sample Text');
    setFontFamily('sans');
    setFontSize(48);
    setColor('#ffffff');
    setBold(false);
    setItalic(false);
    setPosition('center');
    setOpacity(100);
    setTile(false);
    setTileAngle(30);
    setActivePresetId(null);
    setFormat('png');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const handleTileToggle = useCallback((checked: boolean) => {
    setTile(checked);
    // Sensible opacity defaults for each mode (per spec: tile ~30%)
    if (checked) setOpacity(30);
    else setOpacity(100);
  }, []);

  // One tap = the whole look. The user's own text is kept — only an empty
  // or untouched box adopts the preset's sample wording.
  const applyPreset = useCallback((preset: WatermarkPreset) => {
    const c = preset.config;
    if (!text.trim() || text === 'Sample Text') setText(preset.sampleText);
    setFontFamily(c.fontFamily);
    setFontSize(c.fontSize);
    setColor(c.color);
    setBold(c.bold);
    setItalic(c.italic);
    setPosition(c.position);
    setOpacity(c.opacity);
    setTile(c.tile);
    setTileAngle(c.tileAngle);
    setActivePresetId(preset.id);
  }, [text]);

  // Truthful highlight: the chip stays lit only while every preset-controlled
  // setting still matches the preset exactly. Any manual tweak clears it.
  useEffect(() => {
    if (!activePresetId) return;
    const preset = TEXT_PRESETS.find((p) => p.id === activePresetId);
    if (!preset) { setActivePresetId(null); return; }
    const c = preset.config;
    const matches =
      fontFamily === c.fontFamily && fontSize === c.fontSize &&
      color.toLowerCase() === c.color.toLowerCase() && bold === c.bold &&
      italic === c.italic && position === c.position && opacity === c.opacity &&
      tile === c.tile && tileAngle === c.tileAngle;
    if (!matches) setActivePresetId(null);
  }, [activePresetId, fontFamily, fontSize, color, bold, italic, position, opacity, tile, tileAngle]);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const timer = setTimeout(() => {
      try {
        setErrorMsg(null);
        const ow = originalDims.width;
        const oh = originalDims.height;
        // Cap working/output canvas to 4096px max side (mobile safety)
        const MAX_OUT = 4096;
        const longest = Math.max(ow, oh);
        const scale = longest > MAX_OUT ? MAX_OUT / longest : 1;
        const outW = Math.max(1, Math.floor(ow * scale));
        const outH = Math.max(1, Math.floor(oh * scale));

        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setErrorMsg('Could not render the watermarked image. Try a smaller image.');
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // "Original" re-encodes in the source format (JPEG sources need the
        // white background — no transparency support).
        const origMime = originalFile?.type ?? '';
        // White background for JPEG output (no transparency support).
        const needsBg = mimeForOutput(format, origMime) === 'image/jpeg';
        if (needsBg) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, outW, outH);
        }

        // 1. Draw base image
        ctx.drawImage(imgRef.current, 0, 0, outW, outH);

        // 2. Setup text style
        const actualFontSize = Math.max(1, fontSize * scale);
        const fontStack = FONT_FAMILIES.find((f) => f.key === fontFamily)?.stack ?? 'sans-serif';
        ctx.font = `${italic ? 'italic ' : ''}${bold ? 'bold ' : ''}${actualFontSize}px ${fontStack}`;
        ctx.fillStyle = normalizeHexColor(color, '#ffffff');
        ctx.globalAlpha = opacity / 100;

        const textLines = text.split('\n');
        const lineHeight = actualFontSize * 1.2;
        const blockH = lineHeight * textLines.length;

        if (tile) {
          // 3a. Tiled watermark — diagonal repeat
          ctx.save();
          ctx.translate(outW / 2, outH / 2);
          ctx.rotate((tileAngle * Math.PI) / 180);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';

          // Cap alpha lower for tile mode so the watermark doesn't overpower
          // the underlying image (per spec: ~30%).
          ctx.globalAlpha = Math.min(opacity / 100, 0.6);

          // Spacing scales with font size, with a sensible minimum (~200px)
          const spacingX = Math.max(200 * scale, actualFontSize * 5);
          const spacingY = Math.max(150 * scale, actualFontSize * 3.5);

          // Cover the rotated area — diagonal extent (sqrt(w² + h²))
          const diag = Math.sqrt(outW * outW + outH * outH);
          const half = Math.ceil(diag);

          for (let y = -half; y <= half; y += spacingY) {
            for (let x = -half; x <= half; x += spacingX) {
              for (let i = 0; i < textLines.length; i++) {
                ctx.fillText(textLines[i], x, y - blockH / 2 + i * lineHeight);
              }
            }
          }
          ctx.restore();
        } else {
          // 3b. Single text — position via 3x3 grid
          const padMin = Math.max(24 * scale, Math.min(outW, outH) * 0.04);
          const padX = padMin;
          const padY = padMin;

          const pos = POSITIONS.find((p) => p.key === position);
          const row = pos?.row ?? 1;
          const col = pos?.col ?? 1;

          // Horizontal alignment
          if (col === 0) ctx.textAlign = 'left';
          else if (col === 1) ctx.textAlign = 'center';
          else ctx.textAlign = 'right';
          const x = col === 0 ? padX : col === 1 ? outW / 2 : outW - padX;

          // Vertical alignment — use 'top' baseline + computed top-Y so
          // multi-line text blocks stay correctly centered/bottom-aligned.
          ctx.textBaseline = 'top';
          let topY: number;
          if (row === 0) {
            topY = padY;
          } else if (row === 1) {
            topY = outH / 2 - blockH / 2;
          } else {
            topY = outH - padY - blockH;
          }

          for (let i = 0; i < textLines.length; i++) {
            ctx.fillText(textLines[i], x, topY + i * lineHeight);
          }
        }

        ctx.globalAlpha = 1.0;

        const mime = mimeForOutput(format, origMime);
        const quality = qualityForOutput(format, origMime);
        let dataUrl: string;
        try {
          dataUrl = canvas.toDataURL(mime, quality);
        } catch {
          if (mime === 'image/bmp') {
            dataUrl = canvas.toDataURL('image/png');
          } else {
            throw new Error('Conversion failed');
          }
        }
        setResultUrl(dataUrl);
        setResultDims({ w: outW, h: outH });
      } catch {
        // Surface canvas failures (tainted canvas, OOM, etc.) as an inline error
        setErrorMsg('Could not draw the watermark on this image. Try a smaller image.');
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [originalDims, originalFile, text, fontFamily, fontSize, color, bold, italic, position, opacity, tile, tileAngle, format]);

  const handleDownload = useCallback(async () => {
    if (loadFailed) return;
    const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';
    const suffix = tile ? 'watermark' : 'text';

    try {
      if (!resultUrl || !resultDims) return;

      // PDF — use jsPDF with the PNG data URL of the processed canvas.
      if (format === 'pdf') {
        const { w, h } = resultDims;
        const orientation = w >= h ? 'landscape' : 'portrait';
        const { jsPDF } = await import('jspdf');
        const pdf = new jsPDF({ orientation, unit: 'px', format: [w, h], compress: true });
        pdf.addImage(resultUrl, 'PNG', 0, 0, w, h, undefined, 'FAST');
        const filename = `${baseName}-${suffix}.pdf`;
        pdf.save(filename);
        return;
      }

      // PNG / JPG / WebP / BMP / Original — download the data URL directly.
      // Extension derived from the ACTUAL encoded mime (handles BMP→PNG and
      // GIF→PNG fallbacks and the "Original" source-format re-encode).
      const a = document.createElement('a');
      a.href = resultUrl;
      a.download = `${baseName}-${suffix}.${extFromDataUrl(resultUrl, format)}`;
      a.click();
    } catch {
      // jsPDF / encoding failures must not be silent
      setErrorMsg('Download failed. Please try again, or pick a different format.');
    }
  }, [resultUrl, resultDims, originalFile, format, tile, loadFailed]);

  const hasImage = !!originalUrl || loadFailed;

  return (
    <ImageToolShell
      icon={Type}
      title="Image Watermark"
      hasImage={hasImage}
      onReset={handleReset}
      fileInputRef={fileInputRef}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onFileInput={handleFileInput}
      accept="image/*"
      originalDims={originalDims}
      originalSize={originalFile?.size}
      fileName={originalFile?.name}
      seoTitle="Image Watermark"
      seoDescription="Add a text watermark to any image. Font family, size, color, 9-point position grid, opacity, tile/repeat mode with angle for full-image protection. Download PNG/JPG/WebP. 100% browser-based, free."
      leftPane={
        loadFailed && !originalUrl && errorMsg ? (
          <div role="alert" className="max-w-sm rounded-2xl bg-black/30 border border-white/20 px-6 py-8 text-center">
            <AlertTriangle className="h-8 w-8 mx-auto mb-3 text-white/80" aria-hidden="true" />
            <p className="text-sm font-bold text-white leading-snug">{errorMsg}</p>
          </div>
        ) : resultUrl ? (
          <img
            src={resultUrl}
            alt="Text overlay preview"
            className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10"
          />
        ) : (
          <Zap className="h-8 w-8 animate-spin text-white/80" />
        )
      }
      rightPane={
        <>
          {/* Inline error message (load / process / download failures) */}
          {errorMsg && (
            <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-3">
              <p className="text-[11px] text-destructive leading-relaxed">{errorMsg}</p>
            </div>
          )}

          {/* Text content */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Text Content</label>
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              placeholder="Enter text (use Enter for a new line)"
              className="text-sm resize-none"
            />
          </div>

          {/* Style presets — one-tap looks */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Style presets · 12 looks</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-72 overflow-y-auto pr-1">
              {TEXT_PRESETS.map((p) => {
                const active = activePresetId === p.id;
                const c = p.config;
                const stack = FONT_FAMILIES.find((f) => f.key === c.fontFamily)?.stack ?? 'sans-serif';
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p)}
                    aria-pressed={active}
                    title={p.blurb}
                    className={`relative flex flex-col items-start gap-1 rounded-lg border p-2 text-left transition-all ${
                      active
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border/50 bg-muted/40 hover:bg-muted hover:border-border'
                    }`}
                  >
                    {active && <Check className="absolute right-1.5 top-1.5 h-3 w-3 text-primary" />}
                    {/* Mini swatch on a photo-like slate backdrop so light AND dark watermark colors both read truthfully */}
                    <span
                      className="inline-flex h-8 w-full items-center justify-center overflow-hidden rounded-md border border-border/40"
                      style={{ background: 'linear-gradient(135deg, #8ea3b8, #64748b)' }}
                      aria-hidden="true"
                    >
                      <span
                        style={{
                          fontFamily: stack,
                          color: c.color,
                          opacity: Math.max(0.35, c.opacity / 100),
                          fontWeight: c.bold ? 700 : 400,
                          fontStyle: c.italic ? 'italic' : 'normal',
                          fontSize: c.tile ? 11 : 15,
                        }}
                        className="leading-none"
                      >
                        Aa
                      </span>
                    </span>
                    <span className="text-[11px] font-bold text-foreground leading-tight w-full truncate">{p.name}</span>
                    <span className="text-[9px] text-muted-foreground leading-tight w-full truncate">
                      {c.tile ? `Tile ${c.tileAngle}°` : POSITIONS.find((pos) => pos.key === c.position)?.label} · {c.fontSize}px · {c.opacity}%
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[10px] text-muted-foreground leading-relaxed">
              One tap applies the whole look to your text — tile presets repeat it across the photo at a softer opacity so the photo stays visible. Everything stays adjustable below.
            </p>
          </div>

          {/* Font family */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Font Family</label>
            <div className="grid grid-cols-4 gap-1.5">
              {FONT_FAMILIES.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFontFamily(f.key)}
                  style={{ fontFamily: f.stack }}
                  className={`px-1 py-2 rounded-md text-xs font-bold transition-all border ${
                    fontFamily === f.key
                      ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                      : 'bg-muted/50 text-foreground hover:bg-muted border-border/40'
                  }`}
                  title={`${f.label} font`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Font size */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Font Size</label>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-foreground">{fontSize}px</span>
            </div>
            <Slider value={[fontSize]} min={16} max={120} step={1} onValueChange={(v) => setFontSize(v[0] ?? 48)} />
          </div>

          {/* Color */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Text Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-9 w-12 rounded-md border border-border/40 cursor-pointer bg-transparent p-0.5"
                aria-label="Text color picker"
              />
              <Input
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="font-mono text-xs h-9 flex-1"
                aria-label="Text color hex"
                maxLength={7}
              />
            </div>
          </div>

          {/* Bold + Italic */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-2">
              <Checkbox id="bold" checked={bold} onCheckedChange={(v) => setBold(!!v)} />
              <label htmlFor="bold" className="text-xs font-medium cursor-pointer">Bold</label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="italic" checked={italic} onCheckedChange={(v) => setItalic(!!v)} />
              <label htmlFor="italic" className="text-xs font-medium cursor-pointer">Italic</label>
            </div>
          </div>

          {/* Position (3×3 grid) */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Position</label>
            <div className="grid grid-cols-3 gap-1.5 max-w-[180px]">
              {POSITIONS.map((p) => {
                const Icon = p.icon;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setPosition(p.key)}
                    aria-label={p.label}
                    title={p.label}
                    className={`aspect-square flex items-center justify-center rounded-md transition-all ${
                      position === p.key
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Opacity */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Opacity</label>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-foreground">{opacity}%</span>
            </div>
            <Slider value={[opacity]} min={0} max={100} step={1} onValueChange={(v) => setOpacity(v[0] ?? 100)} />
          </div>

          {/* Tile / repeat watermark */}
          <div className="border-t border-border/40 pt-4 space-y-3">
            <div className="flex items-center gap-2">
              <Checkbox id="tile" checked={tile} onCheckedChange={(v) => handleTileToggle(!!v)} />
              <label htmlFor="tile" className="text-xs font-medium cursor-pointer">Tile / Repeat Watermark</label>
            </div>
            {tile && (
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Tile Angle</label>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-foreground">{tileAngle}°</span>
                </div>
                <Slider value={[tileAngle]} min={0} max={90} step={1} onValueChange={(v) => setTileAngle(v[0] ?? 30)} />
              </div>
            )}
          </div>

          {/* Output format */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output Format</label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {(['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormat(f)}
                  title={FORMAT_DESCRIPTIONS[f]}
                  className={`px-1 py-1.5 rounded-md text-xs font-bold transition-all no-underline text-center ${
                    format === f
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'
                  }`}
                >
                  {FORMAT_LABELS[f]}
                </button>
              ))}
            </div>
          </div>

          {/* Download */}
          <div className="border-t border-border/40 pt-4">
            <Button onClick={handleDownload} disabled={!resultUrl} className="w-full h-11 font-semibold">
              <Download className="h-4 w-4 mr-2" /> Download {FORMAT_LABELS[format]}
            </Button>
          </div>
        </>
      }
      features={[
        {
          icon: Type,
          title: 'Full Typography Control',
          desc: 'Pick from 4 font families (Sans, Serif, Mono, Cursive), set size 16-120px, choose any color, toggle Bold & Italic. Multi-line text supported — press Enter for a new line. Buttons render in their own font so you can preview instantly.',
        },
        {
          icon: Zap,
          title: '9-Point Positioning + Live Preview',
          desc: 'Place text anywhere with a 3×3 grid (top / middle / bottom × left / center / right). Adjustable opacity (0-100%). Live preview updates in 150ms as you drag any slider or change any setting.',
        },
        {
          icon: Shield,
          title: 'Tile / Repeat Watermark Mode',
          desc: 'Enable "Tile / Repeat Watermark" to repeat your text in a diagonal pattern across the whole image — perfect for protecting stock photos and design proofs. Adjust tile angle (0-90°) for the perfect coverage.',
        },
        {
          icon: Star,
          title: '100% Private + 3 Formats',
          desc: 'Your image never leaves your device. All rendering uses the HTML5 Canvas API. Download as PNG (lossless), JPG (small), or WebP (modern). No watermark on output, free forever.',
        },
      ]}
      faqs={[
        { q: 'Can I get a styled watermark without fiddling with settings?', a: 'Yes — the settings panel opens with 12 one-tap style presets: Proof Tile, Classic Draft, Confidential, Dark Tile, Center Brand, Ghost Center, Solid Sold, Studio Credit, Photo Credit, Elegant Serif, Script Signature, and Top Handle. One tap applies the entire look (font, size, color, position, opacity, tile mode) to your own text, and every setting stays adjustable afterwards.' },
        { q: 'Is the text on image tool free?', a: 'Yes. 100% free, no signup, no watermark on output, no daily limit. Add text to as many images as you want.' },
        { q: 'Can I add multiple lines of text?', a: 'Yes. Type your text in the Text Content box and press Enter for a new line. Each line is rendered with the chosen font, size, color, and style. Multi-line text is positioned as a single block at your chosen position — so the whole block stays correctly centered, top-aligned, or bottom-aligned.' },
        { q: 'How does the tile / repeat watermark work?', a: 'When you enable "Tile / Repeat Watermark", your text is drawn in a grid pattern across the entire image, then the whole grid is rotated by the tile angle (0-90°) around the image center. The text repeats at ~200px spacing (scaled with font size) so it covers the whole image — perfect for protecting stock photos, design proofs, or any image you want to credit. Tile alpha is auto-capped lower (~30-60%) so the watermark does not overpower the underlying image.' },
        { q: 'Does my image leave my device?', a: 'No. All text rendering happens in your browser using the HTML5 Canvas API. Your image is never uploaded to any server. Everything is computed locally on your device.' },
        { q: 'Why is the output capped at 4096px?', a: 'To keep the tool fast and crash-free on phones and tablets. Images larger than 4096px on the longest side are scaled down proportionally before text rendering — the text overlay is fully preserved. Canvas processing is wrapped in try/catch so any error (tainted canvas, OOM, etc.) is surfaced to you inline.' },
      ]}
      guideContent={
        <>
          <h3>What Is an Image Watermark Tool?</h3>
          <p>
            An <strong>image watermark tool</strong> is a tool that overlays text on a photo so that the
            photo can be credited, branded, or protected from unauthorized reuse. Instead of opening
            Photoshop, creating a text layer, picking a font, sizing it, placing it, exporting — you
            drop an image into the tool, type your text, pick a font and color, drag a slider for
            opacity, and click one button. Out comes a single image with your text rendered onto it
            cleanly, ready to post, print, or share.
          </p>
          <p>
            Think of a watermark as a signature on a painting. It tells anyone who sees the image who
            made it, where it came from, or that it is a draft. A photographer signs every photo with
            their name in the corner; a stock-photo site stamps a diagonal pattern of "PREVIEW" across
            every unlicensed download; a designer sends a proof to a client with "DRAFT — DO NOT
            PUBLISH" tiled across it. Our tool does all three styles in seconds, in your browser,
            with no upload and no signup.
          </p>

          <h3>Why Use Our Free Image Watermark Tool?</h3>
          <p>Here are five reasons people pick our watermark tool:</p>
          <ul>
            <li>
              <strong>Full typography control.</strong> Pick from 4 font families (Sans, Serif, Mono,
              Cursive), set size 16–120 px, choose any color, toggle Bold and Italic. Multi-line text
              is supported — press Enter in the text box for a new line. Every font button renders in
              its own font so you can preview the look before applying.
            </li>
            <li>
              <strong>9-point positioning + live preview.</strong> Place your text anywhere with a 3×3
              grid (top / middle / bottom × left / center / right). Adjustable opacity from 0% to 100%.
              The preview updates in 150 ms as you drag any slider or change any setting — what you
              see is exactly what you get.
            </li>
            <li>
              <strong>Tile / repeat watermark mode.</strong> Enable "Tile / Repeat Watermark" to
              repeat your text in a diagonal pattern across the whole image — perfect for protecting
              stock photos, design proofs, or any image you want to credit. Adjust the tile angle
              (0–90°) for the perfect coverage. Tile alpha is auto-capped lower (~30–60%) so the
              watermark never overpowers the underlying image.
            </li>
            <li>
              <strong>100% private and browser-based.</strong> Your image never leaves your device.
              All rendering uses the HTML5 Canvas API inside your browser. No upload, no signup, no
              telemetry, no watermark on output (ironic, right? — we add your watermark, not ours).
              Perfect for sensitive client work or personal photos.
            </li>
            <li>
              <strong>Free, unlimited, multiple formats.</strong> Watermark as many images as you
              want. No watermarks of our own, no daily limits, no hidden fees. Download as PNG
              (lossless, transparency), JPG (small), or WebP (modern, even smaller) — your choice.
            </li>
          </ul>

          <h3>How Image Watermark Rendering Works: A Simple Explanation</h3>
          <p>
            Behind the screen, the tool uses two built-in browser features: the <strong>HTML5 Canvas
            API</strong> for drawing and the <strong>File API</strong> for loading the source image.
            When you drop a photo and change any setting, the tool does four things:
          </p>
          <p>
            First, it loads the image into memory and reads its original width and height. If the
            longest side is over 4096 px, the image is scaled down proportionally before rendering —
            the text overlay is fully preserved at the new dimensions. This cap keeps the tool fast
            and crash-free on phones and tablets. Second, it creates a canvas at the (possibly scaled)
            image dimensions and draws the image onto it as the background layer.
          </p>
          <p>
            Third, it sets the canvas 2D context <code>font</code>, <code>fillStyle</code>, and
            <code>globalAlpha</code> properties from your chosen font family, size, color, bold,
            italic, and opacity. Fourth, it draws the text — either once at the position you picked on
            the 3×3 grid, or in a tiled grid pattern rotated by the tile angle around the image
            center (in Tile mode). The whole pipeline is wrapped in try/catch, so a tainted canvas
            (cross-origin image), an out-of-memory condition, or a decode error is silently ignored —
            no crash, no broken page. The original image never leaves your device.
          </p>

          <h3>Step-by-Step: Using the Image Watermark Tool</h3>
          <p>Follow these six steps to watermark any image:</p>
          <ol>
            <li>
              <strong>Drop your image.</strong> Click the drop zone and pick a file, drag an image
              onto the zone, or paste from your clipboard with Ctrl/Cmd + V. JPG, PNG, WebP, GIF, and
              BMP all work. The image preview appears on the left with no watermark yet.
            </li>
            <li>
              <strong>Type your text.</strong> Enter your watermark text in the Text Content box.
              Press Enter for a new line — multi-line watermarks are rendered as a single block at
              your chosen position, so the whole block stays correctly centered, top-aligned, or
              bottom-aligned.
            </li>
            <li>
              <strong>Pick font, size, and color.</strong> Choose Sans, Serif, Mono, or Cursive —
              each button renders in its own font so you can preview. Drag the Font Size slider from
              16 px to 120 px. Pick a Text Color with the color picker or type a hex code. Toggle
              Bold and Italic as needed.
            </li>
            <li>
              <strong>Pick position and opacity.</strong> Click any of the 9 cells in the Position
              grid (top / middle / bottom × left / center / right). Drag the Opacity slider from 0%
              (invisible) to 100% (solid). A 30%–50% white watermark is the classic photographer's
              corner signature; a 20% black watermark tiles nicely across a stock photo.
            </li>
            <li>
              <strong>Optional: enable Tile / Repeat.</strong> Tick "Tile / Repeat Watermark" to
              repeat your text in a diagonal pattern across the whole image — perfect for protecting
              stock photos and design proofs. Drag the Tile Angle slider (0–90°) to control the
              diagonal. Tile alpha is auto-capped lower so the watermark does not overpower the
              underlying image.
            </li>
            <li>
              <strong>Click Download.</strong> Pick PNG (lossless, transparency), JPG (smallest, best
              for photos), or WebP (modern, even smaller). The output is one watermarked image,
              ready to post, print, or share. Everything happened inside your browser — the original
              image was never uploaded to any server.
            </li>
          </ol>

          <h3>Real-World Examples of Watermarked Images</h3>
          <p>Here are three real jobs where a watermark tool saves the day:</p>
          <ul>
            <li>
              <strong>Photographer's corner signature.</strong> A pro wedding photographer wants
              every gallery preview to carry their name. They drop the image, type "Jane Doe
              Photography", pick Serif 48 px, white, opacity 60%, position Bottom-Right. Download as
              quality-90 JPG — clean, professional, on-brand.
            </li>
            <li>
              <strong>Stock photo preview protection.</strong> A stock site owner wants unlicensed
              downloads to carry a clear "PREVIEW" stamp. They drop the image, type "PREVIEW", pick
              Sans 64 px, white, opacity 30%, enable Tile mode, tile angle 30°. The text repeats in a
              diagonal pattern across the whole image — impossible to crop out without destroying the
              photo.
            </li>
            <li>
              <strong>Designer proof for client review.</strong> A graphic designer sends a logo
              proof to a client and wants to prevent the unapproved file from being used. They drop
              the proof, type "DRAFT — DO NOT PUBLISH", pick Mono 36 px, red, opacity 40%, enable
              Tile mode, tile angle 45°. The client sees a clear diagonal warning across the proof
              and knows it is not the final version.
            </li>
          </ul>

          <h3>Who Uses an Image Watermark Tool? Industries and Roles</h3>
          <p>Lots of people need to brand or protect images. Here are five common groups:</p>
          <ul>
            <li>
              <strong>Photographers — credit and brand.</strong> Pros add their name, studio, or
              logo to every gallery preview and social post so clients know who shot it and prospects
              can find them. A subtle corner signature is the classic look.
            </li>
            <li>
              <strong>Stock photo sites — preview protection.</strong> Stock sites stamp a diagonal
              "PREVIEW" or "SAMPLE" across every unlicensed download so the image is unusable until
              the license is paid. The Tile mode in our tool replicates that pattern in seconds.
            </li>
            <li>
              <strong>Designers &amp; agencies — proof protection.</strong> Designers watermark
              client proofs with "DRAFT — DO NOT PUBLISH" so the unapproved file cannot be used in
              production. The Tile mode with a 45° angle is the industry-standard pattern.
            </li>
            <li>
              <strong>E-commerce &amp; brands — brand stamping.</strong> Sellers stamp their shop
              name or logo on product photos so scammers cannot copy the image and resell it on a
              fake site. A semi-transparent corner watermark is enough to identify the original
              source.
            </li>
            <li>
              <strong>Content creators &amp; influencers — credit on reposts.</strong> Bloggers and
              creators watermark their photos before sharing so reposters carry the credit forward.
              A clean corner signature in the brand font keeps the credit visible without
              overpowering the image.
            </li>
          </ul>

          <h3>Image Watermark Tool Glossary: Key Terms Explained</h3>
          <p>These six words show up a lot when people talk about watermarking. Here is what each means:</p>
          <dl>
            <div>
              <dt><strong>Watermark</strong></dt>
              <dd>A text or logo overlay on an image used to brand, credit, or protect it from
              unauthorized reuse. Watermarks can be subtle (a corner signature) or aggressive (a
              tiled pattern across the whole image).</dd>
            </div>
            <div>
              <dt><strong>Opacity</strong></dt>
              <dd>How transparent the watermark is, from 0% (invisible) to 100% (solid). A 30%–50%
              watermark is visible but does not overpower the underlying image. A 100% solid
              watermark is for stamps that must be impossible to miss.</dd>
            </div>
            <div>
              <dt><strong>Tile / Repeat mode</strong></dt>
              <dd>A mode where the watermark text is drawn in a grid pattern across the entire image,
              then the whole grid is rotated by the tile angle (0–90°) around the image center. The
              text repeats at ~200 px spacing (scaled with font size) so it covers the whole image
              — perfect for protecting stock photos and design proofs.</dd>
            </div>
            <div>
              <dt><strong>Tile angle</strong></dt>
              <dd>The rotation (in degrees, 0–90°) applied to the tiled watermark grid. A 0° tile
              makes straight horizontal-and-vertical lines; a 30° or 45° tile makes a diagonal
              pattern that is harder to crop out without destroying the image.</dd>
            </div>
            <div>
              <dt><strong>9-point position grid</strong></dt>
              <dd>A 3×3 grid (top / middle / bottom × left / center / right) for placing a single
              watermark. The classic photographer's signature is Bottom-Right; a centered credit is
              Middle-Center. Pick any of the 9 cells with one click.</dd>
            </div>
            <div>
              <dt><strong>Font family</strong></dt>
              <dd>The typeface of the watermark text. Sans (clean, modern), Serif (classic,
              editorial), Mono (technical, code-like), or Cursive (handwritten feel). Each button in
              the tool renders in its own font so you can preview before applying.</dd>
            </div>
          </dl>

          <h3>Tips for Getting the Best Results</h3>
          <p>Follow these five tips and your watermark will look pro and protect effectively:</p>
          <ul>
            <li>
              <strong>Match the watermark color to the image.</strong> White watermarks with 30%–50%
              opacity work on most photos. For dark images, use a light watermark; for bright
              images, use a dark one. Pick a contrast that makes the text readable without
              overpowering the photo.
            </li>
            <li>
              <strong>Use Tile mode for true protection.</strong> A single corner watermark is easy
              to crop out. A tiled diagonal pattern covers the whole image and is impossible to
              remove without destroying the photo — perfect for stock previews and design proofs. Use
              a 30°–45° angle for the most coverage.
            </li>
            <li>
              <strong>Keep opacity below 60% in Tile mode.</strong> The tool auto-caps tile alpha
              lower (~30%–60%) so the watermark does not overpower the underlying image. Trust the
              cap — anything higher than 60% in Tile mode turns the photo into a wall of text, which
              defeats the point of showing the image.
            </li>
            <li>
              <strong>Match the font to the brand.</strong> Serif for editorial and wedding work,
              Sans for modern brands and tech, Mono for code and technical content, Cursive for
              personal and lifestyle. Each font button in the tool renders in its own typeface, so
              click through them to preview before applying.
            </li>
            <li>
              <strong>Test on a small image first.</strong> Drop a 500 px image, set your watermark,
              and click Download. Check that the text is readable, the opacity is right, and the
              position works. Then run the same settings on your full-resolution photo — the text
              scales proportionally so the look is consistent.
            </li>
          </ul>

          <h3>Common Mistakes to Avoid</h3>
          <p>These four mistakes cause most watermark problems:</p>
          <ul>
            <li>
              <strong>Making the watermark too subtle.</strong> A 10% opacity corner signature is
              invisible on most photos — anyone can crop it out or claim the image as their own. For
              credit, stay above 30%. For protection, use Tile mode at 30%–50%.
            </li>
            <li>
              <strong>Making the watermark too aggressive.</strong> A 100% opacity, 120 px tiled
              watermark in red turns the photo into a wall of text. No one will buy the licensed
              version because they cannot see the preview. Stay below 60% in Tile mode and let the
              photo breathe.
            </li>
            <li>
              <strong>Forgetting that JPG does not support transparency.</strong> If your source
              image has transparency and you download as JPG, the transparent areas become solid
              white (or black). Use PNG or WebP to preserve transparency — JPG is for solid photos
              only.
            </li>
            <li>
              <strong>Watermarking the only copy.</strong> Always keep an un-watermarked master copy
              of every photo. The watermarked version is for sharing, posting, and proofing — the
              master is for licensing, printing, and archiving. The tool runs in your browser, so
              the original file you dropped is never modified — but if you save the watermarked
              version over the original filename, you lose the master. Always use a different
              filename for the watermarked export.
            </li>
          </ul>

          <h3>Image Watermark Tool vs Other Branding Tools</h3>
          <p>
            A <strong>desktop photo editor</strong> (Photoshop, GIMP, Affinity Photo) gives you
            pixel-perfect control over every aspect of a watermark — text on a path, layer effects,
            blend modes, vector logos, gradient overlays. It is the right tool for a hero banner or
            a magazine cover. The downside is the workflow: open the file, create a text layer, pick
            a font, size it, place it, set opacity, export. Five minutes per image, and you have to
            repeat every step for each new photo.
          </p>
          <p>
            A <strong>browser-based watermark tool like ours</strong> is the right choice when you
            want a clean text watermark fast and you do not need vector logos or blend modes. You
            drop the image, type the text, pick a font, drag a couple of sliders, and click Download
            — one watermarked image in seconds. The trade-off is that you are limited to text
            watermarks (no logos), 4 font families, and a 9-point position grid. Most people use this
            tool for everyday credit signatures and stock-preview protection, and reach for a desktop
            editor only for client hero images and brand-critical deliverables.
          </p>

          <h3>Ready to Watermark Your Images?</h3>
          <p>
            You now know what an image watermark tool is, how it works, who uses it, and what
            mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your
            image onto the upload zone, type your watermark text, pick a font and color, drag the
            opacity slider, choose a position (or enable Tile mode for full-image protection), and
            click Download. In a few seconds you will have a single watermarked image ready to post,
            print, or share. It is free, private, and runs fully inside your browser.
          </p>
          <p>
            <a href="#tool">Jump back to the watermark tool above ↑</a>
          </p>
        </>
      }
      demoImage={
        <ToolDemoImage
          src="/images/image-tools/image-watermark.webp"
          alt="Free online image watermark tool illustration showing a photo with a semi-transparent stamp overlay and shield"
          ariaLabel="image-watermark illustration"
          eager={false}
        />
      }
    />
  );
}
