'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { setImageHandoff, useAdoptImageHandoff } from '@/lib/image-handoff';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Download, Zap, Shield, Star, Globe, Brush, Droplets, Layers } from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { type OutputFormat, FORMAT_LABELS, ALL_FORMATS, downloadCanvasAsFormat, formatNeedsBg } from '@/lib/image-formats';

type PaintingStyle = 'oil' | 'watercolor' | 'impasto';

// Ops budget for the Kuwahara / box-blur loops (~150M pixel-samples per run).
// Beyond this the filter freezes the main thread for multiple seconds, so the
// effective brush radius is capped for large images instead.
const PAINT_OPS_BUDGET = 150_000_000;

type StyleOption = {
  value: PaintingStyle;
  label: string;
  icon: typeof Brush;
  blurb: string;
};

const STYLE_OPTIONS: StyleOption[] = [
  { value: 'oil', label: 'Oil', icon: Brush, blurb: 'Kuwahara — smooth color blocks with preserved edges.' },
  { value: 'watercolor', label: 'Watercolor', icon: Droplets, blurb: 'Soft box blur + reduced saturation for a washy look.' },
  { value: 'impasto', label: 'Impasto', icon: Layers, blurb: 'Heavier Kuwahara + canvas grain overlay.' },
];

/**
 * Oil / Kuwahara-style painterly effect.
 * For each pixel, scan the (2*radius+1)² neighborhood, bucket neighbors by
 * brightness into `levels` bins, and average the bucket closest to the center
 * pixel's luminance. Produces smooth color regions with preserved edges.
 */
function applyOilKuwahara(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
): Uint8ClampedArray {
  const levels = 8;
  const result = new Uint8ClampedArray(pixels.length);
  for (let i = 0; i < pixels.length; i += 4) {
    const px = (i / 4) % width;
    const py = Math.floor(i / 4 / width);
    const centerLum = (pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114) / 255;
    const intensityBin = Math.floor(centerLum * levels) / levels;
    let bestR = 0, bestG = 0, bestB = 0, bestCount = 0;
    for (let dy = -radius; dy <= radius; dy++) {
      const y = py + dy;
      if (y < 0 || y >= height) continue;
      for (let dx = -radius; dx <= radius; dx++) {
        const x = px + dx;
        if (x < 0 || x >= width) continue;
        const idx = (y * width + x) * 4;
        const bin = Math.floor(
          ((pixels[idx] * 0.299 + pixels[idx + 1] * 0.587 + pixels[idx + 2] * 0.114) / 255) * levels,
        ) / levels;
        if (Math.abs(bin - intensityBin) < 0.05) {
          bestR += pixels[idx];
          bestG += pixels[idx + 1];
          bestB += pixels[idx + 2];
          bestCount++;
        }
      }
    }
    if (bestCount > 0) {
      result[i] = bestR / bestCount;
      result[i + 1] = bestG / bestCount;
      result[i + 2] = bestB / bestCount;
      result[i + 3] = 255;
    } else {
      result[i] = pixels[i];
      result[i + 1] = pixels[i + 1];
      result[i + 2] = pixels[i + 2];
      result[i + 3] = 255;
    }
  }
  return result;
}

/**
 * Watercolor: separable box blur (horizontal then vertical) with the given
 * radius, then multiply each pixel's saturation by 0.7 using the fast
 * luminance-lerp approximation.
 */
function applyWatercolor(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
): Uint8ClampedArray {
  const window = 2 * radius + 1;
  const tmp = new Float32Array(src.length); // horizontal-blurred RGBA (floats for accuracy)
  const out = new Uint8ClampedArray(src.length);

  // Horizontal pass: average each row over a (2r+1) window, edges clamped.
  for (let y = 0; y < height; y++) {
    const rowOff = y * width * 4;
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0;
      for (let dx = -radius; dx <= radius; dx++) {
        const sx = x + dx < 0 ? 0 : x + dx >= width ? width - 1 : x + dx;
        const idx = rowOff + sx * 4;
        r += src[idx];
        g += src[idx + 1];
        b += src[idx + 2];
      }
      const o = rowOff + x * 4;
      tmp[o] = r / window;
      tmp[o + 1] = g / window;
      tmp[o + 2] = b / window;
      tmp[o + 3] = 255;
    }
  }

  // Vertical pass over `tmp` + saturation reduction (×0.7 via luminance lerp).
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      let r = 0, g = 0, b = 0;
      for (let dy = -radius; dy <= radius; dy++) {
        const sy = y + dy < 0 ? 0 : y + dy >= height ? height - 1 : y + dy;
        const idx = (sy * width + x) * 4;
        r += tmp[idx];
        g += tmp[idx + 1];
        b += tmp[idx + 2];
      }
      let pr = r / window;
      let pg = g / window;
      let pb = b / window;
      // Reduce saturation to 70% using fast approximation:
      //   gray = luminance; channel = gray + (channel - gray) * 0.7
      const gray = pr * 0.299 + pg * 0.587 + pb * 0.114;
      pr = gray + (pr - gray) * 0.7;
      pg = gray + (pg - gray) * 0.7;
      pb = gray + (pb - gray) * 0.7;
      const o = (y * width + x) * 4;
      out[o] = pr;
      out[o + 1] = pg;
      out[o + 2] = pb;
      out[o + 3] = 255;
    }
  }
  return out;
}

/**
 * Impasto: take the oil/Kuwahara result and add a subtle canvas grain overlay
 * by perturbing each channel with a small random noise (±15 per channel).
 */
function applyImpastoGrain(oilResult: Uint8ClampedArray): Uint8ClampedArray {
  const out = new Uint8ClampedArray(oilResult.length);
  for (let i = 0; i < oilResult.length; i += 4) {
    const noise = (Math.random() - 0.5) * 30; // ±15
    out[i] = oilResult[i] + noise;
    out[i + 1] = oilResult[i + 1] + noise;
    out[i + 2] = oilResult[i + 2] + noise;
    out[i + 3] = 255;
  }
  return out;
}

export default function ImageToOilPaintingClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [style, setStyle] = useState<PaintingStyle>('oil');
  const [brushSize, setBrushSize] = useState(8);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [format, setFormat] = useState<OutputFormat>('original');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const originalUrlRef = useRef<string | null>(null);

  const loadFile = useCallback((file: File) => {
    const notImage = !file.type.startsWith('image/');
    if (notImage || file.size > 50 * 1024 * 1024) {
      setErrorMsg(notImage
        ? 'That file is not an image. Please choose a JPG, PNG, WebP, GIF, or BMP file.'
        : 'This file is larger than 50 MB. Please choose a smaller image.');
      setNoticeMsg(null);
      // If no image is open yet, anchor the workspace so the message is visible.
      if (!originalUrlRef.current) {
        const url = URL.createObjectURL(file);
        originalUrlRef.current = url;
        setOriginalUrl(url); setOriginalFile(file);
      }
      return;
    }
    setErrorMsg(null); setNoticeMsg(null);
    const url = URL.createObjectURL(file);
    // Revoke the previous object URL (replace hygiene).
    const prev = originalUrlRef.current;
    originalUrlRef.current = url;
    if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
    setOriginalUrl(url); setOriginalFile(file);
    setImageHandoff(file);
    setResultUrl(null);
    const img = new Image();
    img.onload = () => {
      if (originalUrlRef.current !== url) return; // a newer file replaced this one
      setOriginalDims({ width: img.naturalWidth, height: img.naturalHeight });
      imgRef.current = img;
    };
    img.onerror = () => {
      if (originalUrlRef.current !== url) return; // a newer file replaced this one
      // Keep the workspace anchored so the error stays visible; just make
      // sure nothing ever processes the undecodable file.
      imgRef.current = null;
      setOriginalDims(null);
      setResultUrl(null);
      setErrorMsg('This file could not be read as an image — it may be corrupted or in an unsupported format (e.g. HEIC). Try a JPG or PNG.');
    };
    img.src = url;
  }, []);
  // Dashboard carry-over: adopt the image the user brought from another
  // image tool (arrived via the sidebar rail — imgDash flag set).
  useAdoptImageHandoff(loadFile);

  // Revoke the object URL on unmount (revoke hygiene).
  useEffect(() => {
    return () => {
      if (originalUrlRef.current && originalUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(originalUrlRef.current);
      }
    };
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => { if (e.target.files?.[0]) loadFile(e.target.files[0]); }, [loadFile]);
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); if (e.dataTransfer.files?.[0]) loadFile(e.dataTransfer.files[0]); }, [loadFile]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleReset = useCallback(() => {
    if (originalUrlRef.current && originalUrlRef.current.startsWith('blob:')) URL.revokeObjectURL(originalUrlRef.current);
    originalUrlRef.current = null;
    setOriginalUrl(null); setOriginalFile(null); setOriginalDims(null); setResultUrl(null);
    setStyle('oil'); setBrushSize(8); setFormat('original'); setErrorMsg(null); setNoticeMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      (async () => {
        try {
          setErrorMsg(null);
          // Working-canvas cap on the LONG side: Oil/Impasto 800px (Kuwahara is
          // O(w*h*r²)), Watercolor 1200px (separable box blur is fast).
          // The old code capped width only, so portrait images got working
          // canvases far above the documented cap and a much smaller radius.
          const cap = style === 'watercolor' ? 1200 : 800;
          const scale = Math.min(1, cap / Math.max(originalDims.width, originalDims.height));
          const w = Math.max(1, Math.round(originalDims.width * scale));
          const h = Math.max(1, Math.round(originalDims.height * scale));
          if (w <= 0 || h <= 0) {
            setErrorMsg('Image dimensions could not be read. Please try a different file.');
            return;
          }

          // Ops budget guard: Kuwahara does ~(2r+1)² samples per pixel, the
          // separable box blur ~2×(2r+1). On a large working canvas with a big
          // brush this can reach ~1e9 operations (multi-second freeze), so cap
          // the effective radius for that image and tell the user.
          const requestedRadius = Math.max(1, Math.round(brushSize));
          const workPixels = w * h;
          let radius = requestedRadius;
          if (style === 'watercolor') {
            const maxR = Math.floor((PAINT_OPS_BUDGET / (workPixels * 2) - 1) / 2);
            radius = Math.max(1, Math.min(requestedRadius, maxR));
          } else {
            const maxR = Math.floor((Math.sqrt(PAINT_OPS_BUDGET / workPixels) - 1) / 2);
            radius = Math.max(1, Math.min(requestedRadius, maxR));
          }
          setNoticeMsg(radius < requestedRadius
            ? `Large image — brush radius limited to ${radius}px (requested ${requestedRadius}px) to keep the preview responsive.`
            : null);

          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) { setErrorMsg('Could not start canvas processing on this device.'); return; }
          ctx.drawImage(imgRef.current, 0, 0, w, h);
          const data = ctx.getImageData(0, 0, w, h);
          const pixels = data.data;

          // Yield to the event loop so the UI can paint before the heavy
          // filter loops block the main thread.
          await new Promise<void>((resolve) => setTimeout(resolve, 0));
          if (cancelled) return;

          let result: Uint8ClampedArray;
          if (style === 'watercolor') {
            result = applyWatercolor(pixels, w, h, radius);
          } else if (style === 'impasto') {
            const oilResult = applyOilKuwahara(pixels, w, h, radius);
            result = applyImpastoGrain(oilResult);
          } else {
            result = applyOilKuwahara(pixels, w, h, radius);
          }

          // Cap output canvas to 4096px max side (preserving aspect ratio).
          let outW = originalDims.width;
          let outH = originalDims.height;
          const maxSide = 4096;
          if (Math.max(outW, outH) > maxSide) {
            const scale = maxSide / Math.max(outW, outH);
            outW = Math.max(1, Math.round(outW * scale));
            outH = Math.max(1, Math.round(outH * scale));
          }

          const outCanvas = document.createElement('canvas');
          outCanvas.width = outW; outCanvas.height = outH;
          const outCtx = outCanvas.getContext('2d');
          if (!outCtx) { setErrorMsg('Could not start canvas processing on this device.'); return; }
          const smallCanvas = document.createElement('canvas');
          smallCanvas.width = w; smallCanvas.height = h;
          const smallCtx = smallCanvas.getContext('2d');
          if (!smallCtx) { setErrorMsg('Could not start canvas processing on this device.'); return; }
          smallCtx.putImageData(new ImageData(result, w, h), 0, 0);
          const needsBg = formatNeedsBg(format);
          if (needsBg) {
            outCtx.fillStyle = '#ffffff';
            outCtx.fillRect(0, 0, outW, outH);
          }
          outCtx.imageSmoothingEnabled = true;
          outCtx.imageSmoothingQuality = 'high';
          outCtx.drawImage(smallCanvas, 0, 0, outW, outH);
          const mime = format === 'png' ? 'image/png'
            : format === 'jpg' ? 'image/jpeg'
            : format === 'webp' ? 'image/webp'
            : format === 'bmp' ? 'image/bmp'
            : 'image/png'; // for original/pdf preview
          const quality = (format === 'png' || format === 'bmp') ? undefined : 0.92;
          setResultUrl(outCanvas.toDataURL(mime, quality));
        } catch (err) {
          // Never crash the page — surface the failure to the user.
          console.error('Image to painting processing failed:', err);
          if (!cancelled) setErrorMsg('Painting effect failed — the image may be too large for this device. Try a smaller image.');
        }
      })();
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [originalDims, brushSize, format, style]);

  const handleDownload = useCallback(() => {
    if (!resultUrl || !imgRef.current) return;
    // For original: download the original file directly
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
    // For BMP: browsers don't support toDataURL('image/bmp') and the spec
    // silently re-encodes as PNG — download with the honest extension,
    // same behavior as image-to-blur / image-to-pixel.
    if (format === 'bmp') {
      const isPngFallback = resultUrl.startsWith('data:image/png');
      const a = document.createElement('a');
      a.href = resultUrl;
      a.download = `${originalFile?.name?.replace(/\.[^.]+$/, '') || 'image'}-${style}-painting.${isPngFallback ? 'png' : 'bmp'}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }
    // For PDF: use shared download utility (renders to a fresh canvas first)
    // Guarded end-to-end — load errors, canvas failures and encode errors all
    // surface to the user (no silent failure, no uncaught exception).
    if (format === 'pdf') {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            setErrorMsg('Could not prepare the PDF download. Please try again.');
            return;
          }
          if (formatNeedsBg(format)) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.drawImage(img, 0, 0);
          downloadCanvasAsFormat(canvas, format, originalFile?.name?.replace(/\.[^.]+$/, '') || 'image', originalFile, originalFile?.type || null);
        } catch {
          setErrorMsg('Could not build the PDF (image may be too large). Try a smaller style output or the PNG format.');
        }
      };
      img.onerror = () => {
        setErrorMsg('Could not load the painted image for the PDF. Please try again.');
      };
      img.src = resultUrl;
      return;
    }
    // For PNG/JPG/WebP: direct data URL download
    const a = document.createElement('a');
    a.href = resultUrl;
    const ext = format === 'jpg' ? 'jpg' : format === 'webp' ? 'webp' : 'png';
    a.download = `${originalFile?.name?.replace(/\.[^.]+$/, '') || 'image'}-${style}-painting.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [resultUrl, originalFile, format, style]);

  const hasImage = !!originalUrl;
  const activeStyle = STYLE_OPTIONS.find((s) => s.value === style) ?? STYLE_OPTIONS[0];
  return (
    <ImageToolShell icon={Brush} title="Image to Oil Painting" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      quickDownload={{ label: `Download ${FORMAT_LABELS[format]}`, onDownload: handleDownload, disabled: !resultUrl }}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image to Oil Painting"
      seoDescription="Convert any image to an oil painting. 3 painting styles: Oil (Kuwahara), Watercolor (soft + desaturated), Impasto (heavy texture + canvas grain). Adjustable brush size. Download PNG/JPG/WebP. 100% browser-based, free."
      leftPane={resultUrl ? <img src={resultUrl} alt={`${activeStyle.label} painting preview`} className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" /> : <Zap className="h-8 w-8 animate-spin text-white/80" />}
      rightPane={<>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Painting Style</label>
          <div className="grid grid-cols-3 gap-2">
            {STYLE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = style === opt.value;
              return (
                <button key={opt.value} type="button" onClick={() => setStyle(opt.value)}
                  className={`flex flex-col items-center justify-center gap-1 px-1 py-2 rounded-md text-xs font-bold transition-all ${active ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>
                  <Icon className="h-4 w-4" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Brush Size</label>
          <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-foreground">{brushSize}px</span></div>
          <Slider value={[brushSize]} min={2} max={20} step={1} onValueChange={(v) => setBrushSize(v[0] ?? 8)} />
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output Format</label>
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-1.5">
            {ALL_FORMATS.map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormat(fmt)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  format === fmt ? 'bg-primary text-primary-foreground' : 'bg-muted/40 hover:bg-primary/10 hover:text-primary text-foreground'
                }`
              }
              >
                {FORMAT_LABELS[fmt]}
              </button>
            ))}
          </div>
        </div>
        {noticeMsg && (
          <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-3">
            <p className="text-[11px] text-amber-600 leading-relaxed">{noticeMsg}</p>
          </div>
        )}
        {errorMsg && (
          <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-3">
            <p className="text-[11px] text-destructive leading-relaxed">{errorMsg}</p>
          </div>
        )}
        <div className="border-t border-border/40 pt-4">
          <Button onClick={handleDownload} disabled={!resultUrl} className="w-full h-11 font-semibold"><Download className="h-4 w-4 mr-2" /> Download {FORMAT_LABELS[format]}</Button>
        </div>
      </>}
      features={[
        { icon: Brush, title: '3 Painting Styles', desc: 'Choose Oil (Kuwahara — smooth blocks, preserved edges), Watercolor (soft blur + desaturated washy look), or Impasto (heavy texture with canvas grain overlay).' },
        { icon: Star, title: 'Adjustable Brush Size', desc: 'Drag the brush size slider from 2 to 20 px. For Oil and Impasto it sets the Kuwahara neighborhood radius; for Watercolor the box-blur radius. Live preview with 300ms debounce.' },
        { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. All processing happens in your browser using the Canvas API — no upload, no signup.' },
        { icon: Globe, title: '3 Output Formats', desc: 'Download as PNG, JPG, or WebP. No watermark, no signup, free forever. Output capped at 4096px on the long side.' },
      ]}
      faqs={[
        { q: 'Is the painting converter free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit.' },
        { q: 'What is the difference between Oil, Watercolor, and Impasto?', a: 'Oil uses a simplified Kuwahara filter — it groups nearby pixels by brightness into 8 bins and averages the dominant bucket, creating smooth color blocks with preserved edges. Watercolor applies a separable box blur and reduces saturation to ~70% for a soft, washy look. Impasto runs the same Kuwahara as Oil and then adds a subtle canvas grain overlay (per-pixel random noise ±15) for a thick-paint texture.' },
        { q: 'How does the brush size slider work?', a: 'For Oil and Impasto it is the Kuwahara neighborhood radius — larger values produce more abstract, blockier strokes. For Watercolor it is the box-blur radius. Range is 2–20 px; default is 8.' },
        { q: 'Does my image leave my device?', a: 'No. All processing happens in your browser using the Canvas API. Your image is never uploaded to a server.' },
        { q: 'Why is the preview capped at 800–1200px?', a: 'The Kuwahara filter is O(width × height × radius²), so for Oil and Impasto the working canvas is capped at 800px on the long side. Watercolor uses a fast separable box blur, so it gets a larger 1200px cap. On very large images the effective brush radius is also limited so the filter never blocks the page for seconds. After processing, the small canvas is upscaled back to your original resolution (capped at 4096px) with high-quality smoothing.' },
      ]}
      guideContent={<>
        <h3>What Is an Image to Oil Painting Converter?</h3>
        <p>
          An <strong>image to oil painting converter</strong> is a tool that takes a regular
          photograph and re-renders it to look like a hand-painted oil canvas. Instead of the
          sharp, pixel-perfect detail of a photo, every region becomes a smooth block of color
          with preserved edges — exactly the way a painter lays down brush strokes. You upload
          a photo, pick a style, drag a brush-size slider, and download a PNG, JPG, or WebP that
          looks like art, not a snapshot.
        </p>
        <p>
          Think of it as a digital easel. You hand the tool a photo, choose how heavy the
          brush should be, and the algorithm sweeps through every pixel averaging nearby
          colors into painterly blocks. Nothing is uploaded. Nothing is sent to a server.
          Every stroke is computed inside your browser using the HTML5 Canvas API.
        </p>

        <h3>Why Use Our Free Image to Oil Painting Tool?</h3>
        <p>Here are five reasons people pick our converter:</p>
        <ul>
          <li>
            <strong>Three real painting styles.</strong> Choose Oil (Kuwahara filter — smooth
            color blocks with preserved edges), Watercolor (soft box blur with reduced
            saturation for a washy look), or Impasto (the same Kuwahara plus a subtle canvas
            grain overlay). Each one is a different algorithm, not just a different label.
          </li>
          <li>
            <strong>Adjustable brush size.</strong> Drag the brush-size slider from 2 to 20 px.
            For Oil and Impasto it sets the Kuwahara neighborhood radius — larger values produce
            more abstract, blockier strokes. For Watercolor it sets the box-blur radius. A live
            preview redraws with a 300 ms debounce so you can dial in the exact look.
          </li>
          <li>
            <strong>Three output formats.</strong> Save the painting as PNG (lossless, supports
            transparency), JPG (smallest, best for sharing), or WebP (modern, even smaller).
            No watermark, no signup, free forever.
          </li>
          <li>
            <strong>100% browser-based.</strong> No software to install. No sign-up. Your photo
            never leaves your device. Every brush stroke is computed on the HTML5 Canvas inside
            your browser — perfect for sensitive or personal photos.
          </li>
          <li>
            <strong>Free and unlimited.</strong> Convert as many photos as you want. No daily
            limits, no hidden fees, no paywall. The tool is free forever for everyone.
          </li>
        </ul>

        <h3>How the Oil Painting Effect Works: A Simple Explanation</h3>
        <p>
          Behind the screen, the tool uses one core browser feature — the <strong>HTML5 Canvas
          API</strong> — and a classic image-processing algorithm called the <strong>Kuwahara
          filter</strong>. When you click Convert, the tool does four things:
        </p>
        <p>
          First, it loads your image into memory and reads its width and height. Second, it
          scales the image down to a working canvas (capped at 800 px for Oil and Impasto
          because Kuwahara is O(width × height × radius²), or 1200 px for Watercolor because
          the box blur is fast). Third, it runs the chosen algorithm — for Oil it scans each
          pixel&apos;s (2·radius+1)² neighborhood, buckets neighbors by brightness into 8 bins,
          and averages the bucket closest to the center pixel&apos;s luminance. Fourth, it
          redraws the small painted canvas back up to your original resolution (capped at 4096
          px) with high-quality smoothing and hands you the result as a data URL.
        </p>
        <p>
          All of this happens inside your browser. The original photo never leaves your device.
          That means your personal photos, client work, or anything sensitive stays completely
          private — perfect for portraits, family pictures, or commercial projects.
        </p>

        <h3>Step-by-Step: Using the Image to Oil Painting Converter</h3>
        <p>Follow these four steps to turn any photo into a painting:</p>
        <ol>
          <li>
            <strong>Upload your image.</strong> Click the drop zone and pick a file, drag a
            photo onto the zone, or paste a screenshot from your clipboard. The image appears
            on the left pane inside a gradient preview, with its original dimensions and file
            size shown in the info bar.
          </li>
          <li>
            <strong>Pick a painting style.</strong> Tap Oil for smooth color blocks with crisp
            edges, Watercolor for a soft, washy, desaturated look, or Impasto for the heaviest,
            most textured result (canvas grain overlay). The preview redraws within 300 ms of
            every change.
          </li>
          <li>
            <strong>Set the brush size.</strong> Drag the slider from 2 to 20 px. Smaller
            values keep more photo detail; larger values produce more abstract, blockier
            strokes. Start at the default 8 px and adjust to taste.
          </li>
          <li>
            <strong>Choose format and download.</strong> Pick PNG (lossless), JPG (smallest),
            or WebP (modern). Click Download and the painting is saved with a filename like
            <code>my-photo-oil-painting.png</code>. No watermark, no signup, no fee.
          </li>
        </ol>

        <h3>Real-World Examples of the Oil Painting Effect</h3>
        <p>Here are three real jobs where the oil painting converter shines:</p>
        <ul>
          <li>
            <strong>Portrait turned into a canvas print.</strong> A family uploads a photo of
            their child, picks Oil with brush size 12, downloads as PNG at high resolution,
            and orders a 24×36 inch canvas print online. The result looks hand-painted rather
            than photographic.
          </li>
          <li>
            <strong>Real-estate listing as a watercolor.</strong> An agent photographs a house,
            runs it through Watercolor with brush size 10 to soften the harsh midday shadows,
            and posts the softened version alongside the real photo on Instagram. The softer
            image gets more engagement.
          </li>
          <li>
            <strong>Product photo with impasto texture.</strong> A small shop wants a hand-made
            look for its hero banner. They run the product shot through Impasto at brush size
            14, which adds canvas grain and heavy brushwork — the photo now reads as a painting
            on the homepage.
          </li>
        </ul>

        <h3>Who Uses an Image to Oil Painting Converter? Industries and Roles</h3>
        <p>Lots of people want a painted look without picking up a brush. Here are five common groups:</p>
        <ul>
          <li>
            <strong>Artists &amp; illustrators.</strong> Digital painters use the converter as
            a starting point — they take a reference photo, run it through Oil, and trace or
            paint over the resulting blocks to fast-forward the underpainting stage.
          </li>
          <li>
            <strong>Photographers &amp; retouchers.</strong> Photographers offer painted
            portraits as a premium product. They run a portrait through Oil or Impasto,
            print it on canvas, and sell it as wall art without spending hours in Photoshop.
          </li>
          <li>
            <strong>Marketers &amp; social media managers.</strong> Marketers need thumb-stopping
            visuals for Instagram and Facebook. A painted photo stands out in a feed full of
            identical snapshots and reads as more premium.
          </li>
          <li>
            <strong>Interior designers &amp; home stagers.</strong> Designers use painted versions
            of family photos, wedding pictures, or travel shots as statement wall pieces —
            they look hand-commissioned at a fraction of the cost.
          </li>
          <li>
            <strong>Hobbyists &amp; gift makers.</strong> Everyday users turn a pet photo, a
            vacation shot, or a picture of a loved one into a painted keepsake, then print it
            at home or at a print shop for a birthday or anniversary gift.
          </li>
        </ul>

        <h3>Image to Oil Painting Glossary: Key Terms Explained</h3>
        <p>These six words show up a lot when people talk about painterly effects. Here is what each one means:</p>
        <dl>
          <div>
            <dt><strong>Kuwahara Filter</strong></dt>
            <dd>An edge-preserving smoothing filter that buckets nearby pixels by brightness
            and averages the dominant bucket. The result looks like smooth color blocks with
            preserved edges — exactly the look of an oil painting.</dd>
          </div>
          <div>
            <dt><strong>Brush Size</strong></dt>
            <dd>The radius of the neighborhood each pixel looks at. Bigger brush = more abstract,
            blockier strokes. Smaller brush = more photo detail retained. Range is 2–20 px;
            default is 8.</dd>
          </div>
          <div>
            <dt><strong>Impasto</strong></dt>
            <dd>A thick-paint technique where brush strokes leave visible texture on the canvas.
            Our Impasto style runs the same Kuwahara as Oil and then adds a subtle canvas grain
            overlay (per-pixel random noise ±15 per channel).</dd>
          </div>
          <div>
            <dt><strong>Watercolor</strong></dt>
            <dd>A soft, washy look produced by a separable box blur plus a saturation reduction
            to 70%. Edges soften and colors mute — like pigment bleeding into wet paper.</dd>
          </div>
          <div>
            <dt><strong>Canvas API</strong></dt>
            <dd>A built-in browser feature that lets JavaScript draw on a rectangle. We use it
            to redraw your photo at the working resolution, run the filter, and scale the result
            back up with high-quality smoothing.</dd>
          </div>
          <div>
            <dt><strong>Saturation</strong></dt>
            <dd>How intense a color is. The Watercolor style reduces saturation to 70% by lerping
            each pixel toward its own luminance — producing muted, washy tones.</dd>
          </div>
        </dl>

        <h3>Tips for Getting the Best Results</h3>
        <p>Follow these five tips and your oil paintings will look hand-crafted:</p>
        <ul>
          <li>
            <strong>Start with a well-lit photo.</strong> The Kuwahara filter groups pixels by
            brightness. If your photo has flat, even lighting, every region buckets cleanly and
            the painting looks crisp. Harsh shadows or blown-out highlights make the buckets muddy.
          </li>
          <li>
            <strong>Pick the right style for the subject.</strong> Portraits and landscapes love
            Oil — smooth skin and sky become painterly blocks. Watercolor is best for soft
            subjects like flowers and morning light. Impasto is for when you want maximum texture
            and a hand-made feel.
          </li>
          <li>
            <strong>Match brush size to image detail.</strong> Small detailed photos (like a
            tight portrait) want brush size 4–8. Wide landscapes or architecture can take 12–16
            without losing the subject. Always preview at the largest size before downloading.
          </li>
          <li>
            <strong>Save as PNG for prints, JPG/WebP for web.</strong> PNG is lossless and the
            best choice for canvas prints or framed gifts. JPG at 90%+ is fine for social media.
            WebP is the smallest at the same quality — use it when the platform supports it.
          </li>
          <li>
            <strong>Cap very large photos.</strong> The working canvas is capped at 800 px (Oil
            and Impasto) or 1200 px (Watercolor) for speed, but the output is upscaled back to
            your original resolution up to 4096 px. For photos larger than 4096 px, downscale
            first for the best quality-to-speed trade-off.
          </li>
        </ul>

        <h3>Common Mistakes to Avoid</h3>
        <p>These four mistakes cause most painterly-effect problems:</p>
        <ul>
          <li>
            <strong>Using a low-resolution photo.</strong> If your source is 400×300, the working
            canvas shrinks below 800 px and the result looks blocky rather than painterly. Start
            with at least 1024 px on the long side for the best effect.
          </li>
          <li>
            <strong>Cranking the brush size to 20.</strong> Maximum brush produces extreme
            abstraction — faces become unrecognizable. Stay in the 4–12 range for most subjects
            and only go higher for abstract or architectural shots.
          </li>
          <li>
            <strong>Picking the wrong style for the subject.</strong> Running Watercolor on a
            sharp product photo flattens the product into mush. Running Impasto on a soft pet
            portrait adds unwanted grain. Match the style to the subject.
          </li>
          <li>
            <strong>Saving as JPG at low quality.</strong> JPG at 50% introduces blocky artifacts
            that look like accident, not art. For painted output stay at 85%+ for JPG, or just
            use PNG — the file size is fine for a single painting.
          </li>
        </ul>

        <h3>Image to Oil Painting vs Other Painterly Tools</h3>
        <p>
          A <strong>desktop painting app</strong> like Corel Painter or Adobe Fresco gives you
          full control over every brush, palette, and texture. The trade-off is hours of work
          per image and a steep learning curve. Our browser tool trades that fine control for
          speed and privacy — one slider, one click, one painting in seconds, with no install
          and no upload.
        </p>
        <p>
          A <strong>server-based AI art generator</strong> like a diffusion model can produce
          stunning painterly results, but every image is uploaded to a third-party server, you
          may wait in a queue, and the output may be watermarked or rate-limited. Our tool
          runs the classic Kuwahara algorithm locally in your browser — instant, private, and
          free. Use AI art generators when you want to invent a scene from scratch; use our
          tool when you want to keep your photo and just give it a painted look.
        </p>

        <h3>Ready to Turn Your Photo Into an Oil Painting?</h3>
        <p>
          You now know what an image to oil painting converter is, how the Kuwahara filter
          works, who uses it, and what mistakes to avoid. The next step is to try it yourself.
          Open the tool above, drop your photo onto the upload zone, pick a style, drag the
          brush-size slider, and click Download. In a couple of seconds you will have a
          painted PNG, JPG, or WebP that looks like art — free, private, and 100% inside your
          browser.
        </p>
      </>}
      demoImage={
        <ToolDemoImage
          src="/images/image-tools/image-to-oil-painting.webp"
          alt="Free online oil painting effect tool illustration showing a photo turning into brush stroke painting texture"
          ariaLabel="image-to-oil-painting illustration"
          eager={false}
        />
      }
    />
  );
}
