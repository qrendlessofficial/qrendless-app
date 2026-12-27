'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { setImageHandoff, useAdoptImageHandoff } from '@/lib/image-handoff';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Download, Zap, Shield, Star, Aperture } from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { jsPDF } from 'jspdf';

/**
 * Image to Blur Converter — 4 blur algorithms, 100% browser-based.
 *
 * Blur types:
 *  - Gaussian: uses the Canvas 2D `ctx.filter = 'blur(Npx)'` (native, fast,
 *    smooth). Browsers without ctx.filter support (Safari < 18) fall back to
 *    the manual box blur so the image is still actually blurred.
 *  - Box: manual separable box-blur. Two passes (horizontal then vertical),
 *    each pass averages a 2*radius+1 neighborhood per pixel. O(w*h*radius)
 *    per pass.
 *  - Motion: single horizontal pass — averages 2*radius+1 horizontal
 *    neighbors per pixel. Produces a left-right streak.
 *  - Radial (zoom/explode): for each output pixel, samples `radius` points
 *    along the line from image center through the pixel, at zoom factors
 *    interpolated from 1.0 to (1.0 + radius/50). Averages them.
 *
 * All processing uses the HTML5 Canvas API — no server upload, no crash on
 * large images (working + output canvas capped to 4096px max side for safety
 * on mobile; manual blur modes get an ops-budget guard that caps the effective
 * radius on large images). Canvas processing is wrapped in try/catch so any
 * failure (tainted canvas, OOM, etc.) is surfaced as an inline error.
 */

type BlurType = 'gaussian' | 'box' | 'motion' | 'radial';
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

const BLUR_TYPES: { key: BlurType; label: string; desc: string }[] = [
  { key: 'gaussian', label: 'Gaussian', desc: 'Smooth, native Canvas blur' },
  { key: 'box', label: 'Box', desc: 'Separable N×N average' },
  { key: 'motion', label: 'Motion', desc: 'Horizontal streak blur' },
  { key: 'radial', label: 'Radial', desc: 'Zoom / explode from center' },
];

/** Separable box blur — horizontal pass then vertical pass. */
function boxBlur(src: Uint8ClampedArray, w: number, h: number, radius: number): Uint8ClampedArray {
  const tmp = new Uint8ClampedArray(src.length);
  const out = new Uint8ClampedArray(src.length);
  const d = radius * 2 + 1;
  // Horizontal pass
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let k = -radius; k <= radius; k++) {
        const xi = x + k < 0 ? 0 : x + k >= w ? w - 1 : x + k;
        const idx = (y * w + xi) * 4;
        r += src[idx]; g += src[idx + 1]; b += src[idx + 2]; a += src[idx + 3];
      }
      const oi = (y * w + x) * 4;
      tmp[oi] = r / d; tmp[oi + 1] = g / d; tmp[oi + 2] = b / d; tmp[oi + 3] = a / d;
    }
  }
  // Vertical pass
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let k = -radius; k <= radius; k++) {
        const yi = y + k < 0 ? 0 : y + k >= h ? h - 1 : y + k;
        const idx = (yi * w + x) * 4;
        r += tmp[idx]; g += tmp[idx + 1]; b += tmp[idx + 2]; a += tmp[idx + 3];
      }
      const oi = (y * w + x) * 4;
      out[oi] = r / d; out[oi + 1] = g / d; out[oi + 2] = b / d; out[oi + 3] = a / d;
    }
  }
  return out;
}

/** Motion blur — single horizontal pass (left-right streak). */
function motionBlur(src: Uint8ClampedArray, w: number, h: number, radius: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src.length);
  const d = radius * 2 + 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let k = -radius; k <= radius; k++) {
        const xi = x + k < 0 ? 0 : x + k >= w ? w - 1 : x + k;
        const idx = (y * w + xi) * 4;
        r += src[idx]; g += src[idx + 1]; b += src[idx + 2]; a += src[idx + 3];
      }
      const oi = (y * w + x) * 4;
      out[oi] = r / d; out[oi + 1] = g / d; out[oi + 2] = b / d; out[oi + 3] = a / d;
    }
  }
  return out;
}

/** Radial / zoom blur — sample along line from center through pixel. */
function radialBlur(src: Uint8ClampedArray, w: number, h: number, radius: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src.length);
  const cx = (w - 1) / 2;
  const cy = (h - 1) / 2;
  const maxZoom = 1.0 + radius / 50;
  const steps = Math.max(2, radius); // sample `radius` points
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - cx;
      const dy = y - cy;
      let r = 0, g = 0, b = 0, a = 0;
      for (let s = 0; s < steps; s++) {
        const t = s / (steps - 1); // 0 → 1
        const zoom = 1.0 + (maxZoom - 1.0) * t;
        const sx = Math.floor(cx + dx * zoom);
        const sy = Math.floor(cy + dy * zoom);
        const xi = sx < 0 ? 0 : sx >= w ? w - 1 : sx;
        const yi = sy < 0 ? 0 : sy >= h ? h - 1 : sy;
        const idx = (yi * w + xi) * 4;
        r += src[idx]; g += src[idx + 1]; b += src[idx + 2]; a += src[idx + 3];
      }
      const oi = (y * w + x) * 4;
      out[oi] = r / steps; out[oi + 1] = g / steps; out[oi + 2] = b / steps; out[oi + 3] = a / steps;
    }
  }
  return out;
}

// Ops budget for the manual JS blur loops (box / motion / radial): ~150M
// pixel-samples per run keeps the main-thread block well under a second on
// desktop and ~1–2s on low-end mobile. Above it, the effective radius is
// capped for that image instead of freezing the page.
const MANUAL_BLUR_OPS_BUDGET = 150_000_000;

/**
 * Largest radius that keeps a manual blur within the ops budget for a
 * (w × h) canvas. box = 2 separable passes → ops ≈ w·h·2·(2r+1);
 * motion = 1 pass → ops ≈ w·h·(2r+1); radial ≈ w·h·r sample points.
 */
function capRadiusForBudget(w: number, h: number, radius: number, blurType: Exclude<BlurType, 'gaussian'>): number {
  const px = w * h;
  if (px <= 0) return radius;
  if (blurType === 'radial') {
    return Math.max(1, Math.min(radius, Math.floor(MANUAL_BLUR_OPS_BUDGET / px)));
  }
  const passFactor = blurType === 'box' ? 2 : 1;
  const maxR = Math.floor((MANUAL_BLUR_OPS_BUDGET / (px * passFactor) - 1) / 2);
  return Math.max(1, Math.min(radius, maxR));
}

export default function ImageToBlurClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [blurRadius, setBlurRadius] = useState(5);
  const [blurType, setBlurType] = useState<BlurType>('gaussian');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultDims, setResultDims] = useState<{ w: number; h: number } | null>(null);
  const [format, setFormat] = useState<OutFormat>('png');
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
        setOriginalUrl(url);
        setOriginalFile(file);
      }
      return;
    }
    setErrorMsg(null); setNoticeMsg(null);
    const url = URL.createObjectURL(file);
    // Revoke the previous object URL (replace hygiene).
    const prev = originalUrlRef.current;
    originalUrlRef.current = url;
    if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
    setOriginalUrl(url);
    setOriginalFile(file);
    setImageHandoff(file);
    setResultUrl(null);
    setResultDims(null);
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
      setResultDims(null);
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
    if (originalUrlRef.current && originalUrlRef.current.startsWith('blob:')) URL.revokeObjectURL(originalUrlRef.current);
    originalUrlRef.current = null;
    setOriginalUrl(null);
    setOriginalFile(null);
    setOriginalDims(null);
    setResultUrl(null);
    setResultDims(null);
    setBlurRadius(5);
    setBlurType('gaussian');
    setErrorMsg(null);
    setNoticeMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      (async () => {
        try {
          setErrorMsg(null);
          const ow = originalDims.width;
          const oh = originalDims.height;
          // Cap working/output canvas to 4096px max side (mobile safety)
          const MAX_OUT = 4096;
          const longest = Math.max(ow, oh);
          const outScale = longest > MAX_OUT ? MAX_OUT / longest : 1;
          const outW = Math.max(1, Math.floor(ow * outScale));
          const outH = Math.max(1, Math.floor(oh * outScale));

          const canvas = document.createElement('canvas');
          canvas.width = outW;
          canvas.height = outH;
          const ctx = canvas.getContext('2d');
          if (!ctx) { setErrorMsg('Could not start canvas processing on this device.'); return; }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';

          // White background for JPG/BMP (no transparency support).
          const needsBg = format === 'jpg' || format === 'bmp';
          if (needsBg) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, outW, outH);
          }

          const radius = Math.max(1, Math.min(50, Math.floor(blurRadius)));

          // Safari < 18 does not implement ctx.filter — assigning it is a
          // silent no-op, so "Gaussian" would output the UNBLURRED image.
          // Detect support and fall back to the manual separable box blur
          // (a close approximation) so every browser gets a real blur.
          const supportsCanvasFilter = typeof ctx.filter === 'string';
          const manualType: 'box' | 'motion' | 'radial' =
            blurType === 'gaussian' ? 'box' : blurType;

          // Ops-budget guard for the manual JS modes (O(w·h·r) — at 4096px
          // and a large radius this can reach ~1e9 ops / multi-second freeze).
          // Cap the effective radius for the image and tell the user. Also
          // applies when Gaussian falls back to the manual box blur.
          let effectiveRadius = radius;
          const notices: string[] = [];
          if (blurType === 'gaussian' && !supportsCanvasFilter) {
            notices.push('This browser does not support the native Gaussian canvas filter — using a box blur approximation instead.');
          }
          if (blurType !== 'gaussian' || !supportsCanvasFilter) {
            const capped = capRadiusForBudget(outW, outH, radius, manualType);
            if (capped < radius) {
              effectiveRadius = capped;
              notices.push(`Large image — ${blurType === 'gaussian' ? 'blur' : blurType} radius limited to ${capped}px (requested ${radius}px) to keep the preview responsive.`);
            }
          }
          setNoticeMsg(notices.length > 0 ? notices.join(' ') : null);

          // Yield to the event loop so the UI can paint before the heavy
          // pixel loops block the main thread.
          await new Promise<void>((resolve) => setTimeout(resolve, 0));
          if (cancelled) return;

          if (blurType === 'gaussian' && supportsCanvasFilter) {
            // Native Canvas filter — fast, smooth
            ctx.filter = `blur(${radius}px)`;
            ctx.drawImage(imgRef.current, 0, 0, outW, outH);
            ctx.filter = 'none';
          } else {
            // Manual pixel algorithms (box / motion / radial, or the box-blur
            // fallback for browsers without ctx.filter support)
            ctx.drawImage(imgRef.current, 0, 0, outW, outH);
            const imageData = ctx.getImageData(0, 0, outW, outH);
            let out: Uint8ClampedArray;
            if (manualType === 'box') {
              out = boxBlur(imageData.data, outW, outH, effectiveRadius);
            } else if (manualType === 'motion') {
              out = motionBlur(imageData.data, outW, outH, effectiveRadius);
            } else {
              out = radialBlur(imageData.data, outW, outH, effectiveRadius);
            }
            imageData.data.set(out);
            ctx.putImageData(imageData, 0, 0);
          }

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
        } catch (err) {
          // Guard: any canvas error (tainted canvas, OOM, etc.) → surface it.
          console.error('Image to blur processing failed:', err);
          if (!cancelled) setErrorMsg('Blur failed — the image may be too large for this device. Try a smaller image or a lower radius.');
        }
      })();
    }, 150);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [originalDims, blurRadius, blurType, format]);

  const handleDownload = useCallback(() => {
    const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';
    const suffix = `blur-${blurType}-${blurRadius}px`;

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
    // Guarded: a giant canvas can throw (OOM / encoding) — never let that
    // reach the user as an uncaught error (no silent failure).
    if (format === 'pdf') {
      try {
        const { w, h } = resultDims;
        const orientation = w >= h ? 'landscape' : 'portrait';
        const pdf = new jsPDF({ orientation, unit: 'px', format: [w, h], compress: true });
        pdf.addImage(resultUrl, 'PNG', 0, 0, w, h, undefined, 'FAST');
        const filename = `${baseName}-${suffix}.pdf`;
        pdf.save(filename);
      } catch {
        setErrorMsg('Could not build the PDF (image may be too large). Try a smaller blur output or the PNG format.');
      }
      return;
    }

    // PNG / JPG / WebP / BMP — download the data URL directly.
    const isBmpFallback = format === 'bmp' && resultUrl.startsWith('data:image/png');
    const ext = isBmpFallback ? 'png' : extForFormat(format);
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = `${baseName}-${suffix}.${ext}`;
    a.click();
  }, [resultUrl, resultDims, originalFile, blurType, blurRadius, format]);

  const hasImage = !!originalUrl;
  const radiusLabel = blurType === 'radial'
    ? `${Math.round((blurRadius / 50) * 100)}% zoom`
    : `${blurRadius}px`;

  return (
    <ImageToolShell icon={Aperture} title="Image to Blur" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      quickDownload={{ label: `Download ${FORMAT_LABELS[format]}`, onDownload: handleDownload, disabled: !resultUrl && format !== 'original' }}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image to Blur"
      seoDescription="Blur any image with 4 blur types: Gaussian, box, motion, radial (zoom). Adjustable radius 1-50px. Download PNG/JPG/WebP. 100% browser-based, free, no signup."
      leftPane={resultUrl ? <img src={resultUrl} alt="Blurred preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" /> : <Zap className="h-8 w-8 animate-spin text-white/80" />}
      rightPane={<>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Blur Type</label>
          <div className="grid grid-cols-2 gap-2">
            {BLUR_TYPES.map(t => (
              <button key={t.key} type="button" onClick={() => setBlurType(t.key)} title={t.desc}
                className={`px-2 py-2 rounded-md text-left transition-all border ${blurType === t.key ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border-border/40'}`}>
                <span className="text-xs font-bold block leading-tight">{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Blur Radius</label>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-foreground">{radiusLabel}</span>
          </div>
          <Slider value={[blurRadius]} min={1} max={50} step={1} onValueChange={(v) => setBlurRadius(v[0] ?? 5)} />
        </div>

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output Format</label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {(['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as const).map(f => (
              <button key={f} type="button" onClick={() => setFormat(f)} title={FORMAT_DESCRIPTIONS[f]} className={`px-1 py-1.5 rounded-md text-xs font-bold transition-all no-underline text-center ${format === f ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{FORMAT_LABELS[f]}</button>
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
          <Button onClick={handleDownload} disabled={!resultUrl && format !== 'original'} className="w-full h-11 font-semibold"><Download className="h-4 w-4 mr-2" /> Download {FORMAT_LABELS[format]}</Button>
        </div>
      </>}
      features={[
        { icon: Aperture, title: '4 Blur Types', desc: 'Gaussian (smooth native Canvas blur), Box (separable N×N average), Motion (horizontal streak), and Radial (zoom / explode from center). Pick a type and watch the preview update live.' },
        { icon: Zap, title: 'Instant Preview', desc: 'Drag the radius slider from 1px to 50px. For Motion it controls the horizontal trail length; for Radial it controls the zoom strength. Live preview updates as you drag.' },
        { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. All blur processing happens in your browser using the Canvas API. No upload, no signup.' },
        { icon: Star, title: '3 Output Formats', desc: 'Download as PNG (lossless), JPG (small), or WebP (modern). No watermark, free forever.' },
      ]}
      faqs={[
        { q: 'Is the blur tool free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit. Blur as many images as you want.' },
        { q: 'What blur types are available?', a: 'Four: Gaussian (the native Canvas filter — smooth, fast, the classic photo blur), Box (a manual separable box-blur that averages a 2*radius+1 neighborhood in two passes — a clean uniform blur), Motion (a horizontal-only blur that averages pixels along a left-right line, producing a speed streak), and Radial (a zoom/explode effect that samples along the line from image center through each pixel at increasing zoom factors).' },
        { q: 'How does the radial / zoom blur work?', a: 'For every output pixel, the tool samples `radius` points along the line from the image center through that pixel, at zoom factors interpolated from 1.0 (the pixel itself) up to 1.0 + radius/50. Averaging those samples produces the zoom/explode trail effect. Higher radius = stronger zoom.' },
        { q: 'Does my image leave my device?', a: 'No. All processing happens in your browser using the HTML5 Canvas API. Your image is never uploaded to any server.' },
        { q: 'Why is the output capped at 4096px?', a: 'To keep the tool fast and crash-free on phones and tablets. Images larger than 4096px on the longest side are scaled down proportionally before blur processing — the blur result is fully preserved. On very large images the manual blur modes (Box, Motion, Radial) also cap the effective radius automatically, and any processing error is shown as a clear inline message instead of failing silently.' },
      ]}
      guideContent={(
        <>
          <h3>What Is an Image to Blur Converter?</h3>
          <p>
            An <strong>image to blur converter</strong> is a tool that takes any photo and softens it by mixing neighboring pixels together. Instead of opening a heavy photo editor, applying a blur filter, and re-saving, you drop your image onto the tool, pick a blur style, drag a slider, and download the blurred result. The whole process takes a few seconds.
          </p>
          <p>
            Blur is one of the oldest image effects in photography. It hides sensitive details like faces, license plates, and account numbers. It creates a depth-of-field look where the background fades softly behind a sharp subject. It also produces the dreamy, glowing look popular in modern web design. With four different blur algorithms — Gaussian, Box, Motion, and Radial — this tool covers every common blur style in one place.
          </p>

          <h3>Why Use Our Free Image to Blur Tool?</h3>
          <p>Here are five reasons people choose this blur tool over a desktop editor:</p>
          <ul>
            <li>
              <strong>Four distinct blur types.</strong> Gaussian gives you the smooth, natural blur most photos need. Box delivers a uniform, blocky softening. Motion adds a horizontal streak that simulates movement. Radial creates a zoom-out, explode-from-center effect. Pick a type and watch the preview update live.
            </li>
            <li>
              <strong>Adjustable radius from 1 to 50.</strong> Drag the radius slider to control blur strength. A small radius (3 to 6px) gives a subtle soft focus; a large radius (30 to 50px) hides faces and text completely. For Radial blur, the slider controls the zoom strength instead of the pixel size.
            </li>
            <li>
              <strong>Live preview, no waiting.</strong> Every slider drag and every type switch redraws the preview immediately. You see exactly what the final image will look like before you click Download.
            </li>
            <li>
              <strong>100% browser-based and private.</strong> Your image never leaves your device. All blur processing happens in your browser through the HTML5 Canvas API. No upload, no signup, no server-side storage — perfect for blurring private or sensitive material.
            </li>
            <li>
              <strong>Six output formats.</strong> Save as PNG (lossless), JPG (smallest), WebP (modern), PDF (document), BMP (uncompressed), or Original (keep the source format). Pick the format that fits your workflow.
            </li>
          </ul>

          <h3>How Image Blurring Works: A Simple Explanation</h3>
          <p>
            Every blur algorithm mixes the color of each pixel with the colors of its neighbors. The bigger the neighborhood, the stronger the blur. The four blur types in this tool use different mixing patterns, all running through the HTML5 Canvas API on your device.
          </p>
          <p>
            <strong>Gaussian</strong> uses the native Canvas filter (<code>ctx.filter = "blur(Npx)"</code>) — a fast, hardware-accelerated smooth blur. <strong>Box</strong> runs a two-pass separable average: it scans horizontally averaging each pixel with its left-right neighbors, then scans vertically doing the same top-to-bottom. <strong>Motion</strong> averages pixels in only one direction (left-to-right), which produces the streak that suggests fast horizontal movement. <strong>Radial</strong> samples pixels along a line that runs from the image center through the current pixel, at increasing zoom factors — producing the zoom-out or explode effect you see in action movie posters.
          </p>
          <p>
            All of this runs in plain JavaScript inside your browser. No data is uploaded. The original image stays on your device the whole time, so even faces and license plates you want to blur stay private.
          </p>

          <h3>Step-by-Step: Using the Image to Blur Tool</h3>
          <p>Follow these four steps to blur any image:</p>
          <ol>
            <li>
              <strong>Add your image.</strong> Click the drop zone to browse, drag and drop a file from your desktop, or paste from your clipboard with Ctrl/Cmd + V. JPG, PNG, WebP, GIF, and BMP all work. The original filename and dimensions appear in the info bar.
            </li>
            <li>
              <strong>Pick a blur type.</strong> Tap Gaussian for the classic smooth photo blur, Box for a uniform softening, Motion for a horizontal speed streak, or Radial for a zoom-out explode effect. The preview updates the moment you switch.
            </li>
            <li>
              <strong>Drag the radius slider.</strong> Slide from 1 to 50 to set blur strength. The label shows the value in pixels (or % zoom for Radial). Watch the preview change in real time until you find the look you want.
            </li>
            <li>
              <strong>Pick a format and download.</strong> Choose PNG (lossless), JPG (small), WebP (modern), PDF, BMP, or Original. Click Download and the blurred image saves to your device with a descriptive filename like <code>myphoto-blur-gaussian-12px.png</code>.
            </li>
          </ol>

          <h3>Real-World Examples of Blurring Images</h3>
          <p>Here are three real jobs where a blur tool is the right pick:</p>
          <ul>
            <li>
              <strong>Privacy blur on a street photo.</strong> A blogger shot a busy market scene and wants to publish it, but five stranger faces are clearly visible. They drop the photo in, choose Gaussian, set the radius to 35px, and use the preview to confirm every face is unrecognizable. One download and the photo is safe to publish.
            </li>
            <li>
              <strong>Motion blur on a car photo.</strong> A used-car dealer has a clean studio shot of a vehicle but wants it to look like it was shot driving down the road. They drop it in, pick Motion blur, set the radius to 20px, and the static photo gains a horizontal speed streak. The result looks like an action shot.
            </li>
            <li>
              <strong>Radial blur on a poster background.</strong> A graphic designer needs a dramatic background for a movie-style event poster. They drop in a city skyline, pick Radial blur, push the zoom slider up to 80%, and the static skyline explodes outward from the center. Add some text on top and the poster is done.
            </li>
          </ul>

          <h3>Who Uses an Image to Blur Converter? Industries and Roles</h3>
          <p>Blur is one of the most-used image effects across many jobs. Here are five groups that reach for a blur tool regularly:</p>
          <ul>
            <li>
              <strong>Journalists and bloggers.</strong> Privacy blur for faces, license plates, and identifying details in crowd photos, protest shots, or street scenes where subjects did not give consent.
            </li>
            <li>
              <strong>Web and UI designers.</strong> Blurred background images behind text blocks, hero sections, and modal overlays. The blur keeps text legible while still showing the image as ambient decoration.
            </li>
            <li>
              <strong>E-commerce and product sellers.</strong> Soft-focus backgrounds behind product cutouts, or radial zoom effects to make a featured product pop in a hero banner.
            </li>
            <li>
              <strong>Social media marketers.</strong> Dreamy Gaussian blur on lifestyle photos, motion streaks on sports or automotive content, and radial zoom on event recaps.
            </li>
            <li>
              <strong>Teachers, researchers, and lawyers.</strong> Redact sensitive information from screenshots and documents before sharing — blur a student name, a witness face, or a medical chart.
            </li>
          </ul>

          <h3>Image to Blur Glossary: Key Terms Explained</h3>
          <p>These six words show up a lot when people talk about image blur. Here is what each one means:</p>
          <dl>
            <div>
              <dt><strong>Gaussian Blur</strong></dt>
              <dd>A smooth, natural blur based on a Gaussian (bell-curve) weight distribution. Pixels near the center of the neighborhood count more than pixels at the edge. The result is the soft, photographic blur most people picture when they hear the word blur.</dd>
            </div>
            <div>
              <dt><strong>Box Blur</strong></dt>
              <dd>A blur that averages every pixel in the neighborhood equally. Two passes (horizontal then vertical) produce a uniform softening that is slightly less smooth than Gaussian but faster to compute.</dd>
            </div>
            <div>
              <dt><strong>Motion Blur</strong></dt>
              <dd>A directional blur that simulates movement. Averaging pixels along a single line (left-to-right in this tool) produces a horizontal streak that mimics a fast pan shot or a moving subject.</dd>
            </div>
            <div>
              <dt><strong>Radial (Zoom) Blur</strong></dt>
              <dd>A blur that samples pixels along a line from the image center outward at increasing zoom factors. The result is an explode-from-center or zoom-out effect, often seen in action movie posters.</dd>
            </div>
            <div>
              <dt><strong>Radius</strong></dt>
              <dd>The size of the neighborhood each blur algorithm looks at. A radius of 1 barely softens; a radius of 50 hides most detail. For Radial blur, the slider controls zoom strength (1 to 100%) instead of pixel size.</dd>
            </div>
            <div>
              <dt><strong>Canvas API</strong></dt>
              <dd>A built-in browser feature that lets JavaScript read and modify image pixels on a rectangle. Our tool uses it to load your image, run the blur math, and render the result — all on your device.</dd>
            </div>
          </dl>

          <h3>Tips for Getting the Best Results</h3>
          <p>Follow these five tips and your blurred images will look exactly the way you want:</p>
          <ul>
            <li>
              <strong>Match the blur type to the goal.</strong> Use Gaussian for natural photo softening and privacy blur. Use Box for a uniform softening that is slightly faster. Use Motion for a speed-streak effect. Use Radial for an explode-from-center zoom. Picking the right type beats cranking the radius on the wrong one.
            </li>
            <li>
              <strong>Start with a small radius and grow it.</strong> Begin at 5 to 10px and watch the preview. Push the radius up only until the detail you want to hide is gone. Anything more flattens the image and looks heavy-handed.
            </li>
            <li>
              <strong>For privacy, verify with the preview.</strong> When blurring faces or text, zoom into the preview and look closely. A radius of 25 to 35px usually does the job, but always confirm visually before downloading.
            </li>
            <li>
              <strong>Pick the right format.</strong> PNG keeps the most detail and supports transparency — best for logos and graphics. JPG is smallest and best for photos. WebP is even smaller and works in all modern browsers. For Radial blurs used as backgrounds, JPG or WebP at 90% quality is usually plenty.
            </li>
            <li>
              <strong>Watch out for very large images.</strong> The output canvas is capped at 4096px on the longest side to keep the tool from crashing on phones. If your source is bigger, it will be scaled down proportionally before blurring — the blur result is fully preserved at the smaller size.
            </li>
          </ul>

          <h3>Common Mistakes to Avoid</h3>
          <p>These four mistakes cause most blur-tool problems:</p>
          <ul>
            <li>
              <strong>Using a too-large radius for backgrounds.</strong> A 50px Gaussian blur on a background image can look like a flat wash of color. Drop the radius to 15 to 25px for backgrounds behind text — you want just enough blur to keep text readable, not so much that the image looks like a single color.
            </li>
            <li>
              <strong>Picking the wrong blur type.</strong> Reach for Radial when you want a zoom effect, not when you want privacy blur. Motion blur looks weird on portraits. Gaussian is the safe default for almost anything.
            </li>
            <li>
              <strong>Saving a soft photo as PNG.</strong> PNG is lossless, which is great for sharp graphics but produces huge files for soft photo content. JPG or WebP at 90% quality looks identical and downloads in a fraction of the time.
            </li>
            <li>
              <strong>Forgetting that JPG has no transparency.</strong> If your image has transparent areas and you save as JPG, the transparent parts become solid white. The tool handles this for you by filling a white background, but the result is no longer transparent. Use PNG or WebP to keep transparency.
            </li>
          </ul>

          <h3>Image to Blur vs Other Blur Tools</h3>
          <p>
            A <strong>desktop photo editor</strong> like Photoshop or GIMP gives you precise control with layer masks, brush-based blur, and tilt-shift effects. The trade-off is the cost, the install, and the learning curve. Most users do not need that power for a single quick blur — they need to drop an image in, blur it, save it, and move on.
          </p>
          <p>
            A <strong>browser-based image to blur tool</strong> is the right choice when you have one photo to blur and you want it done in seconds. You add the file, pick a blur type, drag the radius, and download — all without installing anything or signing up. The trade-off is that you do not get advanced tools like brush masks or tilt-shift; for that you would need a full editor. For 90% of blur jobs — privacy blur, soft-focus backgrounds, motion streaks, and radial zoom — this tool covers everything in one place.
          </p>

          <h3>Ready to Blur Your Images?</h3>
          <p>
            You now know what an image to blur converter is, how each of the four blur algorithms works, who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your image onto the upload zone, pick a blur type, drag the radius, and click Download. In a few seconds you will have a blurred image ready to use. It is free, private, and runs entirely inside your browser.
          </p>
        </>
      )}
      demoImage={
        <ToolDemoImage
          src="/images/image-tools/image-to-blur.webp"
          alt="Free online image blur tool illustration showing a photo half sharp and half softly blurred"
          ariaLabel="image-to-blur illustration"
          eager={false}
        />
      }
    />
  );
}
