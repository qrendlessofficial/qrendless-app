'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { setImageHandoff, useAdoptImageHandoff } from '@/lib/image-handoff';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Download, Zap, Shield, Star, Globe, Palette, Square, AlertTriangle } from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
// jsPDF is dynamically imported in handleDownload (PDF format only) so it is
// not pulled into the route's initial bundle — same pattern as Image to PDF.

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
 * OOM, etc.) is caught and surfaced inline.
 */

type BorderStyle = 'solid' | 'double' | 'rounded';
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

// Canvas ignores invalid fillStyle/strokeStyle values (silently keeps the
// previous one), so a hand-typed hex without "#" (e.g. "f5f5f5") would fall
// back to the previous color instead of erroring. Normalize "#rgb"/
// "#rrggbb" (with or without "#") and fall back to the control's default.
function normalizeHexColor(input: string, fallback: string): string {
  let v = input.trim();
  if (v && !v.startsWith('#')) v = `#${v}`;
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) return v;
  return fallback;
}

// "Original" keeps the SOURCE format for the bordered output when the browser
// can encode it (JPEG/PNG/WebP); GIF/BMP/etc. fall back to PNG (same fallback
// as the explicit BMP option).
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
    setBorderWidth(20);
    setBorderColor('#000000');
    setBorderStyle('solid');
    setInnerPadding(0);
    setBgColor('#ffffff');
    setFormat('png');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const timer = setTimeout(() => {
      try {
        setErrorMsg(null);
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
        if (!ctx) {
          setErrorMsg('Could not render the bordered image. Try a smaller image.');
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

        // 1) Fill the whole canvas with the background color (covers the
        //    padding gap region and the image's own area).
        ctx.fillStyle = normalizeHexColor(bgColor, '#ffffff');
        ctx.fillRect(0, 0, outW, outH);

        // 2) Draw the image inset by (margin).
        ctx.drawImage(imgRef.current, scaledMargin, scaledMargin, scaledImgW, scaledImgH);

        // 3) Draw the border on the outer edge.
        if (bw > 0) {
          const normalizedBorderColor = normalizeHexColor(borderColor, '#000000');
          ctx.strokeStyle = normalizedBorderColor;
          ctx.fillStyle = normalizedBorderColor;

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

        const mime = mimeForOutput(format, origMime);
        const quality = qualityForOutput(format, origMime);
        let dataUrl: string;
        try {
          dataUrl = canvas.toDataURL(mime, quality);
        } catch {
          // BMP fallback to PNG if browser doesn't support image/bmp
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
        setErrorMsg('Could not draw the border on this image. Try a smaller image.');
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [originalDims, originalFile, borderWidth, borderColor, borderStyle, innerPadding, bgColor, format]);

  const handleDownload = useCallback(async () => {
    if (loadFailed) return;
    const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';
    const suffix = `border-${borderStyle}-${borderWidth}px`;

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
  }, [resultUrl, resultDims, originalFile, borderStyle, borderWidth, format, loadFailed]);

  const hasImage = !!originalUrl || loadFailed;

  return (
    <ImageToolShell icon={Palette} title="Image Border" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image Border"
      seoDescription="Add a colored border or frame to any image. Solid, double, or rounded styles. Custom width, color, inner padding, background. Download PNG/JPG/WebP. 100% browser-based, free."
      leftPane={loadFailed && !originalUrl && errorMsg ? (
        <div role="alert" className="max-w-sm rounded-2xl bg-black/30 border border-white/20 px-6 py-8 text-center">
          <AlertTriangle className="h-8 w-8 mx-auto mb-3 text-white/80" aria-hidden="true" />
          <p className="text-sm font-bold text-white leading-snug">{errorMsg}</p>
        </div>
      ) : resultUrl ? <img src={resultUrl} alt="Image with border preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl" /> : <Zap className="h-8 w-8 animate-spin text-white/80" />}
      rightPane={<>
        {errorMsg && (
          <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-3">
            <p className="text-[11px] text-destructive leading-relaxed">{errorMsg}</p>
          </div>
        )}

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Border Style</label>
          <div className="grid grid-cols-3 gap-2">
            {BORDER_STYLES.map(s => (
              <button key={s.key} type="button" onClick={() => setBorderStyle(s.key)} title={s.desc}
                className={`px-2 py-2 rounded-md text-center transition-all border ${borderStyle === s.key ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border-border/40'}`}>
                <Square className="h-4 w-4 mx-auto mb-1" />
                <span className="text-xs font-bold block leading-tight">{s.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Border Width</label>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-foreground">{borderWidth}px</span>
          </div>
          <Slider value={[borderWidth]} min={0} max={100} step={1} onValueChange={(v) => setBorderWidth(v[0] ?? 20)} />
        </div>

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Border Color</label>
          <div className="flex items-center gap-2">
            <input type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} aria-label="Border color" className="h-9 w-12 rounded-md border border-border/40 bg-background cursor-pointer p-0.5" />
            <input type="text" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} aria-label="Border color hex" className="flex-1 h-9 rounded-md border border-border/40 bg-background px-2 text-xs font-mono" />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Inner Padding</label>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-foreground">{innerPadding}px</span>
          </div>
          <Slider value={[innerPadding]} min={0} max={50} step={1} onValueChange={(v) => setInnerPadding(v[0] ?? 0)} />
        </div>

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Background Color (gap fill)</label>
          <div className="flex items-center gap-2">
            <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} aria-label="Background color" className="h-9 w-12 rounded-md border border-border/40 bg-background cursor-pointer p-0.5" />
            <input type="text" value={bgColor} onChange={(e) => setBgColor(e.target.value)} aria-label="Background color hex" className="flex-1 h-9 rounded-md border border-border/40 bg-background px-2 text-xs font-mono" />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output Format</label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {(['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as const).map(f => (
              <button key={f} type="button" onClick={() => setFormat(f)} title={FORMAT_DESCRIPTIONS[f]} className={`px-1 py-1.5 rounded-md text-xs font-bold transition-all no-underline text-center ${format === f ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{FORMAT_LABELS[f]}</button>
            ))}
          </div>
        </div>

        <div className="border-t border-border/40 pt-4">
          <Button onClick={handleDownload} disabled={!resultUrl} className="w-full h-11 font-semibold"><Download className="h-4 w-4 mr-2" /> Download {FORMAT_LABELS[format]}</Button>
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
      guideContent={
        <>
          <h3>What Is an Image Border Tool?</h3>
          <p>
            An <strong>image border tool</strong> adds a colored frame around
            your photo. You pick a border style, a width in pixels, a color,
            and an optional inner padding, and the tool draws the border on
            the outer edge of the image. The result is a photo with a clean
            visual frame that makes the picture stand out on a page, a feed,
            or a print layout.
          </p>
          <p>
            Borders are useful for product shots that need a uniform frame,
            social media posts that should look consistent, printable
            certificates, framed family photos, or any image that needs a
            clear edge to set it apart from its background. With three border
            styles (Solid, Double, Rounded), full color control, and live
            preview, you can design the exact frame your photo needs — without
            opening a desktop editor.
          </p>

          <h3>Why Use Our Free Image Border Tool?</h3>
          <p>Here are five reasons people pick our tool:</p>
          <ul>
            <li>
              <strong>Three border styles.</strong> Pick Solid for a single
              clean stroke frame, Double for two parallel lines that give the
              classic double-frame look, or Rounded for soft rounded corners.
              Each style is rendered with the HTML5 Canvas API — Solid and
              Double via <code>ctx.strokeRect</code>, Rounded via
              <code> ctx.roundRect</code> (with a manual fallback for older
              browsers).
            </li>
            <li>
              <strong>Full color control.</strong> Pick any border color and
              any background color with a native color picker plus a hex
              input. The background fills the gap between the image and the
              border when you use Inner Padding — perfect for a matted frame
              look.
            </li>
            <li>
              <strong>Live preview with sliders.</strong> Drag the
              border-width slider from 0 to 100px and the inner-padding
              slider from 0 to 50px. The preview updates live with a 150ms
              debounce — no clicking Apply required.
            </li>
            <li>
              <strong>100% private.</strong> Your image never leaves your
              device. All border drawing happens in your browser using the
              Canvas API. No upload, no signup, no watermark.
            </li>
            <li>
              <strong>Six output formats.</strong> Download as PNG (lossless),
              JPG (smallest, best for photos), WebP (modern, even smaller),
              PDF, BMP, or keep the original format. Free, no watermark, no
              daily limit.
            </li>
          </ul>

          <h3>How Image Border Drawing Works: A Simple Explanation</h3>
          <p>
            Behind the screen, the tool uses one built-in browser feature: the
            <strong> HTML5 Canvas API</strong>. When you set the border width,
            color, style, padding, and background, the tool does three things:
          </p>
          <p>
            First, it sizes the output canvas. The output dimensions equal
            the original image dimensions plus two times the sum of border
            width and inner padding on each side. So an image that is 1000×600
            with a 20px border and 10px padding becomes 1060×660. Second, it
            fills the entire canvas with the background color (which fills
            both the padding gap region and under the image). Third, it draws
            the image inset by (border width + inner padding), then strokes
            the border on the outer edge of the canvas.
          </p>
          <p>
            For the Solid style, the tool does one
            <code> ctx.strokeRect</code> on the outer edge. For Double, it
            draws two parallel stroke rects — one centered at one-quarter of
            the border width, one at three-quarters — each with a line width
            of one-third of the border width, leaving a clean gap in the
            middle. For Rounded, it uses <code>ctx.roundRect</code> with a
            corner radius of one-eighth of the shorter canvas side (with a
            manual quadraticCurveTo fallback for older browsers). The whole
            pipeline runs locally — your image never leaves your device.
          </p>

          <h3>Step-by-Step: Using the Image Border Tool</h3>
          <p>Follow these five steps to frame a photo:</p>
          <ol>
            <li>
              <strong>Add your image.</strong> Click the drop zone and pick a
              file, drag a photo onto the zone, or paste a screenshot from
              your clipboard with Ctrl/Cmd + V. The image preview appears in
              the left pane.
            </li>
            <li>
              <strong>Pick a border style.</strong> Choose Solid for a single
              clean frame, Double for the classic two-line look, or Rounded
              for soft rounded corners. The style buttons sit at the top of
              the right pane.
            </li>
            <li>
              <strong>Set width, color, padding, and background.</strong>
              Drag the Border Width slider (0–100px). Pick a Border Color
              with the color picker or hex input. Drag the Inner Padding
              slider (0–50px) to add a gap between image and border. Pick a
              Background Color that fills the gap (and under the image).
            </li>
            <li>
              <strong>Pick your output format.</strong> Choose PNG for
              lossless (best for graphics), JPG for photos (smallest size),
              WebP for the best size-to-quality ratio on modern browsers, or
              keep the original format. PDF and BMP are also available for
              special use cases.
            </li>
            <li>
              <strong>Download.</strong> Click the Download button. The tool
              renders the final canvas at full quality and saves the file to
              your device. The preview updates live as you adjust, so what
              you see is what you get.
            </li>
          </ol>

          <h3>Real-World Examples of Image Borders</h3>
          <p>Here are four real jobs where an image border saves time:</p>
          <ul>
            <li>
              <strong>Product catalog photos.</strong> A small seller wants
              every product photo on the shop to have the same brand frame —
              a 10px solid white border with 5px inner padding and a
              light-gray background. They drop each photo in, set the same
              settings, and download. Every product photo now has a uniform
              frame.
            </li>
            <li>
              <strong>Social media post frame.</strong> A content creator
              wants their Instagram posts to look consistent. They add a 30px
              double border in their brand color to every photo. The
              double-frame look becomes a recognizable signature across the
              feed.
            </li>
            <li>
              <strong>Framed family photo.</strong> A parent wants to print a
              family photo with a matted frame look. They set the border
              width to 40px, inner padding to 30px, border color white,
              background color cream. The output PNG looks like a printed,
              matted frame — ready for a digital frame or a print.
            </li>
            <li>
              <strong>Certificate or award image.</strong> An organizer needs
              to add a gold border to a certificate image. They pick Solid,
              20px width, gold color (#D4AF37), 10px inner padding, white
              background. The output is a clean, framed certificate ready to
              email or print.
            </li>
          </ul>

          <h3>Who Uses an Image Border Tool? Roles and Reasons</h3>
          <p>Many people need to frame photos quickly. Here are five common groups:</p>
          <ul>
            <li>
              <strong>E-commerce sellers.</strong> Online shop owners add a
              uniform border to every product photo so the catalog looks
              consistent across the store.
            </li>
            <li>
              <strong>Social media managers.</strong> Content creators add a
              brand-colored frame to every post so the feed looks branded and
              recognizable at a glance.
            </li>
            <li>
              <strong>Designers and marketers.</strong> Ad creatives add
              borders to banner images, hero shots, and ad graphics so they
              stand out against any background they are placed on.
            </li>
            <li>
              <strong>Parents and event hosts.</strong> People add a matted
              frame look to family photos, wedding shots, or party pictures
              before sharing them or printing them.
            </li>
            <li>
              <strong>Educators and certificate makers.</strong> Teachers
              and organizers add gold or colored borders to certificate
              images, award graphics, or printable documents.
            </li>
          </ul>

          <h3>Image Border Glossary: Key Terms Explained</h3>
          <p>These six words show up a lot when people talk about image borders. Here is what each one means:</p>
          <dl>
            <div>
              <dt><strong>Border Style</strong></dt>
              <dd>The visual treatment of the frame edge. Our tool supports
              three: Solid (a single stroke rect), Double (two parallel stroke
              rects with a gap), and Rounded (a rounded-rect stroke using
              ctx.roundRect with a manual fallback).</dd>
            </div>
            <div>
              <dt><strong>Border Width</strong></dt>
              <dd>The thickness of the border in pixels. Range 0–100px. The
              width is added to both sides of the image, so a 20px border
              adds 40px to the total canvas width (20px on each side).</dd>
            </div>
            <div>
              <dt><strong>Inner Padding</strong></dt>
              <dd>The gap between the image itself and the border, in pixels.
              Range 0–50px. The padding area is filled with the background
              color. Set to 0 for a flush border that touches the image, or up
              to 50px for a wide matted frame look.</dd>
            </div>
            <div>
              <dt><strong>Background Color</strong></dt>
              <dd>The color that fills both the padding gap and the area
              under the image. When inner padding is 0, the background color is
              only visible behind any transparent areas of the image (useful
              for PNGs with transparency).</dd>
            </div>
            <div>
              <dt><strong>Stroke Rect</strong></dt>
              <dd>A Canvas API method (<code>ctx.strokeRect</code>) that
              draws the outline of a rectangle using the current stroke
              style and line width. Used for the Solid and Double border
              styles.</dd>
            </div>
            <div>
              <dt><strong>Round Rect</strong></dt>
              <dd>A Canvas API method (<code>ctx.roundRect</code>) that draws
              a rounded rectangle outline. Used for the Rounded border style.
              Older browsers get a manual quadraticCurveTo fallback.</dd>
            </div>
          </dl>

          <h3>Tips for Getting the Best Results</h3>
          <p>Follow these five tips and your framed photos will look polished and consistent:</p>
          <ul>
            <li>
              <strong>Match the border color to your background.</strong> If
              the photo will sit on a white page, pick a border color that
              contrasts with both the photo and the page. A black border on a
              white page gives the cleanest edge.
            </li>
            <li>
              <strong>Use Double style for a classic look.</strong> The
              Double border gives a formal, framed-art feel that works well
              for portraits, certificates, and gallery photos. Solid is best
              for a clean, modern frame; Rounded is best for soft, friendly
              designs.
            </li>
            <li>
              <strong>Add Inner Padding for a matte.</strong> A 20–30px inner
              padding with a cream or white background color simulates a
              printed matted frame. Pair with a thin border (5–10px) for the
              full frame effect.
            </li>
            <li>
              <strong>Save as PNG for graphics, JPG for photos.</strong> PNG
              keeps lossless pixels and transparency (best for graphics with
              sharp edges). JPG gives the smallest file for photos. WebP is
              the best size-to-quality ratio on modern browsers.
            </li>
            <li>
              <strong>Keep total canvas under 4096px.</strong> The tool caps
              the output canvas at 4096px on the longest side for mobile
              safety. If your image plus borders exceeds that, the whole
              output is scaled down proportionally — the border ratio is
              preserved.
            </li>
          </ul>

          <h3>Common Mistakes to Avoid</h3>
          <p>These four mistakes cause most border problems:</p>
          <ul>
            <li>
              <strong>Setting the border too thick.</strong> A 100px border
              on a 500px photo eats 200px of the canvas (40% of the width) —
              the photo drowns in the frame. Keep borders under 30px for most
              photos. For large prints, scale up proportionally.
            </li>
            <li>
              <strong>Forgetting the background color.</strong> If your image
              has transparent areas (PNG with transparency) and you set the
              background color to the same as the border color, the
              transparency is invisible. Always pick a background color that
              contrasts with the image content.
            </li>
            <li>
              <strong>Using Solid on a rounded photo.</strong> If your photo
              has rounded corners or transparent corners, a Solid border will
              look mismatched. Use the Rounded style to match — or first fill
              the transparency with the background color.
            </li>
            <li>
              <strong>Picking the wrong output format.</strong> Saving a
              photo with sharp border edges as JPG can introduce blur around
              the edge. Use PNG for graphics with sharp lines, JPG only for
              photos where the border is the same color as the surrounding
              content.
            </li>
          </ul>

          <h3>Image Border vs Other Tools</h3>
          <p>
            A <strong>desktop photo editor</strong> like Photoshop can add a
            border via Layer Style &gt; Stroke, but you have to install the
            software, open the file, click through layer menus, and export.
            For most people who just want one framed photo, that is overkill.
            Our tool does the same job in one click, in any browser, on any
            device, with no install.
          </p>
          <p>
            An <strong>online border tool</strong> runs in a browser tab but
            usually uploads your photo to a server. That is fine for public
            images, but not for client work, family photos, or anything
            sensitive. Our tool draws the border entirely in your browser —
            no upload, no server copy, no risk.
          </p>

          <h3>Ready to Add a Border to Your Image?</h3>
          <p>
            You now know what an image border tool is, how it works, who
            uses it, and what mistakes to avoid. The next step is to try it
            yourself. Open the tool above, drop your image onto the upload
            zone, pick a border style, set the width and color, and click
            Download. In a second you will have a framed photo ready to share
            anywhere. It is free, private, and runs fully inside your browser.
          </p>
          <p>
            <a href="#tool">Jump back to the image border tool above ↑</a>
          </p>
        </>
      }
      demoImage={
        <ToolDemoImage
          src="/images/image-tools/image-border.webp"
          alt="Free online image border tool illustration showing a photo with a thick decorative frame border being added around it"
          ariaLabel="image-border illustration"
          eager={false}
        />
      }
    />
  );
}
