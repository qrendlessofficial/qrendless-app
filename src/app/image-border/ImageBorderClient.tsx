'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Download, Zap, Shield, Star, Globe, Palette, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';

/**
 * Image Border Adder — 3 border styles, 100% browser-based.
 *
 * Border styles:
 *  - Solid: a single `ctx.strokeRect` on the outer edge of the canvas.
 *  - Double: two parallel `strokeRect`s — one centered at borderWidth/4, one
 *    at 3*borderWidth/4, each with lineWidth = borderWidth/3. Produces the
 *    classic "double frame" look.
 *  - Rounded: a single rounded-rect stroke using `ctx.roundRect` (with a
 *    manual fallback to quadraticCurveTo for older browsers).
 *
 * Canvas layout:
 *   output = original dims + 2*(borderWidth + innerPadding) on each side.
 *   1) Fill the entire canvas with the background color (fills both the
 *      padding gap region AND under the image).
 *   2) Draw the image inset by (borderWidth + innerPadding).
 *   3) Stroke the border on the outer edge of the canvas.
 *
 * All processing uses the HTML5 Canvas API — no server upload, no crash on
 * large images (output canvas capped to 4096px max side for mobile safety).
 * Canvas processing is wrapped in try/catch so any failure (tainted canvas,
 * OOM, etc.) is silently ignored.
 */

type BorderStyle = 'solid' | 'double' | 'rounded';
type OutFormat = 'png' | 'jpeg' | 'webp';

const BORDER_STYLES: { key: BorderStyle; label: string; desc: string }[] = [
  { key: 'solid', label: 'Solid', desc: 'Single stroke frame' },
  { key: 'double', label: 'Double', desc: 'Two parallel lines' },
  { key: 'rounded', label: 'Rounded', desc: 'Soft rounded corners' },
];

/** Manually draw a rounded-rect path on a 2D context (fallback for older browsers). */
function traceRoundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export default function ImageBorderClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [borderWidth, setBorderWidth] = useState(20);
  const [borderColor, setBorderColor] = useState('#000000');
  const [borderStyle, setBorderStyle] = useState<BorderStyle>('solid');
  const [innerPadding, setInnerPadding] = useState(0);
  const [bgColor, setBgColor] = useState('#ffffff');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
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
    setBorderWidth(20);
    setBorderColor('#000000');
    setBorderStyle('solid');
    setInnerPadding(0);
    setBgColor('#ffffff');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const timer = setTimeout(() => {
      try {
        const ow = originalDims.width;
        const oh = originalDims.height;
        const bw = Math.max(0, Math.min(100, Math.floor(borderWidth)));
        const ip = Math.max(0, Math.min(50, Math.floor(innerPadding)));
        const margin = bw + ip;

        // Cap working/output canvas to 4096px max side (mobile safety).
        // Cap is applied to the OUTPUT (image + margins) so the border ratio
        // is preserved.
        const MAX_OUT = 4096;
        const outTotalW = ow + 2 * margin;
        const outTotalH = oh + 2 * margin;
        const longest = Math.max(outTotalW, outTotalH);
        const outScale = longest > MAX_OUT ? MAX_OUT / longest : 1;
        const outW = Math.max(1, Math.floor(outTotalW * outScale));
        const outH = Math.max(1, Math.floor(outTotalH * outScale));
        const scaledMargin = margin * outScale;
        const scaledImgW = Math.max(1, Math.floor(ow * outScale));
        const scaledImgH = Math.max(1, Math.floor(oh * outScale));

        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // 1) Fill the whole canvas with the background color (covers the
        //    padding gap region and the image's own area).
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, outW, outH);

        // 2) Draw the image inset by (margin).
        ctx.drawImage(imgRef.current, scaledMargin, scaledMargin, scaledImgW, scaledImgH);

        // 3) Draw the border on the outer edge.
        if (bw > 0) {
          ctx.strokeStyle = borderColor;
          ctx.fillStyle = borderColor;

          if (borderStyle === 'solid') {
            // strokeRect is centered on the path → inset by bw/2 so the
            // entire stroke is visible inside the canvas.
            const lw = Math.max(1, bw * outScale);
            ctx.lineWidth = lw;
            const half = lw / 2;
            ctx.strokeRect(half, half, outW - lw, outH - lw);
          } else if (borderStyle === 'double') {
            // Two parallel strokes within the outer borderWidth region.
            // Outer stroke centered at bw/4, inner at 3*bw/4, each lineWidth
            // = bw/3. The remaining 1/3 in between is the gap.
            const lw = Math.max(1, (bw / 3) * outScale);
            ctx.lineWidth = lw;
            const c1 = (bw / 4) * outScale;
            const c2 = (3 * bw / 4) * outScale;
            ctx.strokeRect(c1, c1, outW - 2 * c1, outH - 2 * c1);
            ctx.strokeRect(c2, c2, outW - 2 * c2, outH - 2 * c2);
          } else {
            // Rounded border — rounded-rect stroke.
            const lw = Math.max(1, bw * outScale);
            ctx.lineWidth = lw;
            const half = lw / 2;
            const radius = Math.min(outW, outH) / 8;
            if (typeof ctx.roundRect === 'function') {
              ctx.beginPath();
              ctx.roundRect(half, half, outW - lw, outH - lw, radius);
              ctx.stroke();
            } else {
              traceRoundRectPath(ctx, half, half, outW - lw, outH - lw, radius);
              ctx.stroke();
            }
          }
        }

        const mime = format === 'png' ? 'image/png' : format === 'jpeg' ? 'image/jpeg' : 'image/webp';
        setResultUrl(canvas.toDataURL(mime, format === 'png' ? undefined : 0.92));
      } catch {
        // Guard: any canvas error (tainted canvas, OOM, etc.) → silently ignore
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [originalDims, borderWidth, borderColor, borderStyle, innerPadding, bgColor, format]);

  const handleDownload = useCallback(() => {
    if (!resultUrl) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    const ext = format === 'jpeg' ? 'jpg' : format;
    a.download = `${originalFile?.name?.replace(/\.[^.]+$/, '') || 'image'}-border-${borderStyle}-${borderWidth}px.${ext}`;
    a.click();
  }, [resultUrl, originalFile, borderStyle, borderWidth, format]);

  const hasImage = !!originalUrl;

  return (
    <ImageToolShell title="Image Border" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image Border"
      seoDescription="Add a colored border or frame to any image. Solid, double, or rounded styles. Custom width, color, inner padding, background. Download PNG/JPG/WebP. 100% browser-based, free."
      leftPane={resultUrl ? <img src={resultUrl} alt="Image with border preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl" /> : <Zap className="h-8 w-8 animate-spin text-white/80" />}
      rightPane={<>
        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Border Style</label>
          <div className="grid grid-cols-3 gap-2">
            {BORDER_STYLES.map(s => (
              <button key={s.key} type="button" onClick={() => setBorderStyle(s.key)} title={s.desc}
                className={`px-2 py-2 rounded-md text-center transition-all border ${borderStyle === s.key ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border-border/40'}`}>
                <Square className="h-4 w-4 mx-auto mb-1" />
                <span className="text-[11px] font-bold block leading-tight">{s.label}</span>
                <span className={`text-[9px] block leading-tight mt-0.5 ${borderStyle === s.key ? 'text-primary-foreground/70' : 'text-muted-foreground/70'}`}>{s.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Border Width</label>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-foreground">{borderWidth}px</span>
          </div>
          <Slider value={[borderWidth]} min={0} max={100} step={1} onValueChange={(v) => setBorderWidth(v[0] ?? 20)} />
          <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>0px (none)</span><span>100px (thick)</span></div>
        </div>

        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Border Color</label>
          <div className="flex items-center gap-2">
            <input type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} aria-label="Border color" className="h-9 w-12 rounded-md border border-border/40 bg-background cursor-pointer p-0.5" />
            <input type="text" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} aria-label="Border color hex" className="flex-1 h-9 rounded-md border border-border/40 bg-background px-2 text-xs font-mono" />
          </div>
        </div>

        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Inner Padding</label>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-foreground">{innerPadding}px</span>
          </div>
          <Slider value={[innerPadding]} min={0} max={50} step={1} onValueChange={(v) => setInnerPadding(v[0] ?? 0)} />
          <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>0px (flush)</span><span>50px (wide gap)</span></div>
        </div>

        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Background Color (gap fill)</label>
          <div className="flex items-center gap-2">
            <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} aria-label="Background color" className="h-9 w-12 rounded-md border border-border/40 bg-background cursor-pointer p-0.5" />
            <input type="text" value={bgColor} onChange={(e) => setBgColor(e.target.value)} aria-label="Background color hex" className="flex-1 h-9 rounded-md border border-border/40 bg-background px-2 text-xs font-mono" />
          </div>
          <p className="text-[9px] text-muted-foreground/60 mt-1.5">Fills the gap between the image and the border when Inner Padding &gt; 0.</p>
        </div>

        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output Format</label>
          <div className="grid grid-cols-3 gap-2">
            {(['png', 'jpeg', 'webp'] as const).map(f => (
              <button key={f} type="button" onClick={() => setFormat(f)} className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all ${format === f ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{f.toUpperCase()}</button>
            ))}
          </div>
        </div>

        <div className="border-t border-border/40 pt-4">
          <Button onClick={handleDownload} disabled={!resultUrl} className="w-full h-11 font-semibold"><Download className="h-4 w-4 mr-2" /> Download {format.toUpperCase()}</Button>
        </div>
      </>}
      features={[
        { icon: Square, title: '3 Border Styles', desc: 'Solid (a single clean stroke frame), Double (two parallel lines for the classic double-frame look), and Rounded (soft rounded corners using ctx.roundRect with a manual fallback for older browsers).' },
        { icon: Palette, title: 'Full Color Control', desc: 'Pick any border color and any background color with a native color picker plus hex input. The background fills the gap between the image and the border when you use Inner Padding.' },
        { icon: Zap, title: 'Live Preview', desc: 'Drag the border-width slider from 0 to 100px and the inner-padding slider from 0 to 50px. The preview updates live with a 150ms debounce — no clicking "Apply" required.' },
        { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. All border drawing happens in your browser using the Canvas API. No upload, no signup, no watermark.' },
        { icon: Star, title: '3 Output Formats', desc: 'Download as PNG (lossless), JPG (small), or WebP (modern). No watermark, free forever.' },
        { icon: Globe, title: 'Any Device', desc: 'Works on Mac, Windows, iPhone, and Android. Output canvas is capped to 4096px max side to stay fast and crash-free on phones.' },
      ]}
      faqs={[
        { q: 'Is the image border tool free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit. Add borders to as many images as you want.' },
        { q: 'What border styles are available?', a: 'Three: Solid (a single ctx.strokeRect on the outer edge of the canvas — a clean uniform-width frame), Double (two parallel strokeRects — the outer centered at borderWidth/4 and the inner at 3*borderWidth/4, each with lineWidth = borderWidth/3, leaving a clean gap in the middle), and Rounded (a rounded-rect stroke using ctx.roundRect, with a manual quadraticCurveTo fallback for older browsers). The corner radius is min(outW, outH)/8.' },
        { q: 'What is Inner Padding?', a: 'Inner Padding is the gap between the image itself and the border. The padding area is filled with your chosen Background Color. Set it to 0 for a flush border that touches the image, or up to 50px for a wide matted frame look.' },
        { q: 'How is the canvas sized?', a: 'The output canvas = original image dimensions + 2*(borderWidth + innerPadding) on each side. So an image that is 1000×600 with a 20px border and 10px padding becomes 1060×660. The whole canvas is first filled with the background color, then the image is drawn inset by (borderWidth + innerPadding), then the border is stroked on the outer edge.' },
        { q: 'Does my image leave my device?', a: 'No. All processing happens in your browser using the HTML5 Canvas API. Your image is never uploaded to any server.' },
        { q: 'Why is the output capped at 4096px?', a: 'To keep the tool fast and crash-free on phones and tablets. Images whose total output (image + borders) exceeds 4096px on the longest side are scaled down proportionally before drawing — the border ratio is fully preserved. Canvas processing is wrapped in try/catch so any error is silently ignored.' },
      ]}
    />
  );
}
