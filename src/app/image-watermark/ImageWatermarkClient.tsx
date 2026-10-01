'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import {
  Type, Download, Zap, Shield, Star,
  ArrowUpLeft, ArrowUp, ArrowUpRight,
  ArrowLeft, ArrowRight,
  ArrowDownLeft, ArrowDown, ArrowDownRight,
  Circle, type LucideIcon,
} from 'lucide-react';
import { jsPDF } from 'jspdf';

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
 * (tainted canvas, OOM, etc.) is silently ignored.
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

  // Output
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultDims, setResultDims] = useState<{ w: number; h: number } | null>(null);
  const [format, setFormat] = useState<OutFormat>('png');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    if (file.size > 50 * 1024 * 1024) return; // 50 MB cap
    const url = URL.createObjectURL(file);
    setOriginalUrl(url);
    setOriginalFile(file);
    const img = new Image();
    img.onload = () => {
      setOriginalDims({ width: img.naturalWidth, height: img.naturalHeight });
      imgRef.current = img;
    };
    img.onerror = () => {
      setOriginalUrl(null);
      setOriginalFile(null);
    };
    img.src = url;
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
    setOriginalUrl(null);
    setOriginalFile(null);
    setOriginalDims(null);
    setResultUrl(null);
    setResultDims(null);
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
    setFormat('png');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const handleTileToggle = useCallback((checked: boolean) => {
    setTile(checked);
    // Sensible opacity defaults for each mode (per spec: tile ~30%)
    if (checked) setOpacity(30);
    else setOpacity(100);
  }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const timer = setTimeout(() => {
      try {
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
        if (!ctx) return;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // White background for JPG/BMP (no transparency support).
        const needsBg = format === 'jpg' || format === 'bmp';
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
        ctx.fillStyle = color;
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

        const mime = mimeForFormat(format);
        const quality = (format === 'jpg' || format === 'webp') ? 0.92 : undefined;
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
        // Guard: any canvas error (tainted canvas, OOM, etc.) → silently ignore
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [originalDims, text, fontFamily, fontSize, color, bold, italic, position, opacity, tile, tileAngle, format]);

  const handleDownload = useCallback(() => {
    const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';
    const suffix = tile ? 'watermark' : 'text';

    // Original format — download the actual original file bytes (no re-encoding).
    if (format === 'original' && originalFile) {
      const url = URL.createObjectURL(originalFile);
      const a = document.createElement('a');
      a.href = url;
      a.download = originalFile.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }

    if (!resultUrl || !resultDims) return;

    // PDF — use jsPDF with the PNG data URL of the processed canvas.
    if (format === 'pdf') {
      const { w, h } = resultDims;
      const orientation = w >= h ? 'landscape' : 'portrait';
      const pdf = new jsPDF({ orientation, unit: 'px', format: [w, h], compress: true });
      pdf.addImage(resultUrl, 'PNG', 0, 0, w, h, undefined, 'FAST');
      const filename = `${baseName}-${suffix}.pdf`;
      pdf.save(filename);
      return;
    }

    // PNG / JPG / WebP / BMP — download the data URL directly.
    const isBmpFallback = format === 'bmp' && resultUrl.startsWith('data:image/png');
    const ext = isBmpFallback ? 'png' : extForFormat(format);
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = `${baseName}-${suffix}.${ext}`;
    a.click();
  }, [resultUrl, resultDims, originalFile, format, tile]);

  const hasImage = !!originalUrl;

  return (
    <ImageToolShell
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
        resultUrl ? (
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
          {/* Text content */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Text Content</label>
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              placeholder="Enter text (use Enter for a new line)"
              className="text-sm resize-none"
            />
          </div>

          {/* Font family */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Font Family</label>
            <div className="grid grid-cols-4 gap-1.5">
              {FONT_FAMILIES.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFontFamily(f.key)}
                  style={{ fontFamily: f.stack }}
                  className={`px-1 py-2 rounded-md text-[11px] font-bold transition-all border ${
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
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Font Size</label>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-foreground">{fontSize}px</span>
            </div>
            <Slider value={[fontSize]} min={16} max={120} step={1} onValueChange={(v) => setFontSize(v[0] ?? 48)} />
            <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1">
              <span>16px</span>
              <span>120px</span>
            </div>
          </div>

          {/* Color */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Text Color</label>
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
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Position</label>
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
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Opacity</label>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-foreground">{opacity}%</span>
            </div>
            <Slider value={[opacity]} min={0} max={100} step={1} onValueChange={(v) => setOpacity(v[0] ?? 100)} />
            <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1">
              <span>0%</span>
              <span>100%</span>
            </div>
          </div>

          {/* Tile / repeat watermark */}
          <div className="border-t border-border/40 pt-4 space-y-3">
            <div className="flex items-center gap-2">
              <Checkbox id="tile" checked={tile} onCheckedChange={(v) => handleTileToggle(!!v)} />
              <label htmlFor="tile" className="text-xs font-medium cursor-pointer">Tile / Repeat Watermark</label>
            </div>
            {tile && (
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Tile Angle</label>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-foreground">{tileAngle}°</span>
                </div>
                <Slider value={[tileAngle]} min={0} max={90} step={1} onValueChange={(v) => setTileAngle(v[0] ?? 30)} />
                <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1">
                  <span>0°</span>
                  <span>90°</span>
                </div>
              </div>
            )}
          </div>

          {/* Output format */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output Format</label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {(['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormat(f)}
                  title={FORMAT_DESCRIPTIONS[f]}
                  className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all no-underline text-center ${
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
            <Button onClick={handleDownload} disabled={!resultUrl && format !== 'original'} className="w-full h-11 font-semibold">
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
        { q: 'Is the text on image tool free?', a: 'Yes. 100% free, no signup, no watermark on output, no daily limit. Add text to as many images as you want.' },
        { q: 'Can I add multiple lines of text?', a: 'Yes. Type your text in the Text Content box and press Enter for a new line. Each line is rendered with the chosen font, size, color, and style. Multi-line text is positioned as a single block at your chosen position — so the whole block stays correctly centered, top-aligned, or bottom-aligned.' },
        { q: 'How does the tile / repeat watermark work?', a: 'When you enable "Tile / Repeat Watermark", your text is drawn in a grid pattern across the entire image, then the whole grid is rotated by the tile angle (0-90°) around the image center. The text repeats at ~200px spacing (scaled with font size) so it covers the whole image — perfect for protecting stock photos, design proofs, or any image you want to credit. Tile alpha is auto-capped lower (~30-60%) so the watermark does not overpower the underlying image.' },
        { q: 'Does my image leave my device?', a: 'No. All text rendering happens in your browser using the HTML5 Canvas API. Your image is never uploaded to any server. Everything is computed locally on your device.' },
        { q: 'Why is the output capped at 4096px?', a: 'To keep the tool fast and crash-free on phones and tablets. Images larger than 4096px on the longest side are scaled down proportionally before text rendering — the text overlay is fully preserved. Canvas processing is wrapped in try/catch so any error (tainted canvas, OOM, etc.) is silently ignored.' },
      ]}
    />
  );
}
