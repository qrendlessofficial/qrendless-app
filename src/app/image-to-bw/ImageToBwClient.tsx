'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Download, Zap, Shield, Star, Contrast } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { type OutputFormat, FORMAT_LABELS, ALL_FORMATS, downloadCanvasAsFormat, formatNeedsBg } from '@/lib/image-formats';

type BwMode = 'grayscale' | 'threshold' | 'high-contrast' | 'sepia';

// Cap output canvas to 4096px on the longer side so very large images don't crash the browser.
const MAX_OUTPUT_SIDE = 4096;

const MODES: { id: BwMode; label: string; short: string }[] = [
  { id: 'grayscale', label: 'Grayscale', short: 'LUMINOSITY' },
  { id: 'threshold', label: 'Threshold', short: '1-BIT B&W' },
  { id: 'high-contrast', label: 'High-Contrast', short: 'BOOSTED' },
  { id: 'sepia', label: 'Sepia', short: 'WARM VINTAGE' },
];

export default function ImageToBwClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [intensity, setIntensity] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [threshold, setThreshold] = useState(128);
  const [mode, setMode] = useState<BwMode>('grayscale');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [format, setFormat] = useState<OutputFormat>('original');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    if (file.size > 50 * 1024 * 1024) return;
    const url = URL.createObjectURL(file);
    setOriginalUrl(url); setOriginalFile(file);
    const img = new Image();
    img.onload = () => { setOriginalDims({ width: img.naturalWidth, height: img.naturalHeight }); imgRef.current = img; };
    img.src = url;
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => { if (e.target.files?.[0]) loadFile(e.target.files[0]); }, [loadFile]);
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); if (e.dataTransfer.files?.[0]) loadFile(e.dataTransfer.files[0]); }, [loadFile]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleReset = useCallback(() => {
    setOriginalUrl(null); setOriginalFile(null); setOriginalDims(null); setResultUrl(null);
    setIntensity(100); setContrast(100); setThreshold(128); setMode('grayscale');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const img = imgRef.current;
    const timer = setTimeout(() => {
      try {
        // Cap output canvas to MAX_OUTPUT_SIDE on the longer side, scaling proportionally.
        let outW = originalDims.width;
        let outH = originalDims.height;
        const longer = Math.max(outW, outH);
        if (longer > MAX_OUTPUT_SIDE) {
          const scale = MAX_OUTPUT_SIDE / longer;
          outW = Math.max(1, Math.round(outW * scale));
          outH = Math.max(1, Math.round(outH * scale));
        }
        if (!img) return;
        const canvas = document.createElement('canvas');
        canvas.width = outW; canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const needsBg = formatNeedsBg(format);
        if (needsBg) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, outW, outH);
        }
        ctx.drawImage(img, 0, 0, outW, outH);
        const data = ctx.getImageData(0, 0, outW, outH);
        const pixels = data.data;
        const factor = intensity / 100;          // intensity blend (0=orig, 1=full effect)
        const cf = contrast / 100;                // contrast factor (1.0 = no change, 0 = flat gray, 2 = extreme)
        const clamp255 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i];
          const g = pixels[i + 1];
          const b = pixels[i + 2];
          // Step 1: compute base effect for the active mode
          let er: number, eg: number, eb: number;
          if (mode === 'threshold') {
            const lum = r * 0.299 + g * 0.587 + b * 0.114;
            const v = lum > threshold ? 255 : 0;
            er = eg = eb = v;
          } else if (mode === 'high-contrast') {
            const gray = r * 0.299 + g * 0.587 + b * 0.114;
            er = eg = eb = gray;
          } else if (mode === 'sepia') {
            er = 0.393 * r + 0.769 * g + 0.189 * b;
            eg = 0.349 * r + 0.686 * g + 0.168 * b;
            eb = 0.272 * r + 0.534 * g + 0.131 * b;
          } else {
            // grayscale (luminosity) — current default behavior
            const gray = r * 0.299 + g * 0.587 + b * 0.114;
            er = eg = eb = gray;
          }
          // Step 2: apply contrast formula to each effect channel
          er = clamp255((er - 128) * cf + 128);
          eg = clamp255((eg - 128) * cf + 128);
          eb = clamp255((eb - 128) * cf + 128);
          // Step 3: apply intensity blend LAST (orig vs effect)
          pixels[i]     = r * (1 - factor) + er * factor;
          pixels[i + 1] = g * (1 - factor) + eg * factor;
          pixels[i + 2] = b * (1 - factor) + eb * factor;
        }
        ctx.putImageData(data, 0, 0);
        const mime = format === 'png' ? 'image/png'
          : format === 'jpg' ? 'image/jpeg'
          : format === 'webp' ? 'image/webp'
          : format === 'bmp' ? 'image/bmp'
          : 'image/png'; // for original/pdf preview
        const quality = (format === 'png' || format === 'bmp') ? undefined : 0.92;
        setResultUrl(canvas.toDataURL(mime, quality));
      } catch {
        // Silently ignore any canvas processing error — never crash the page.
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [originalDims, intensity, contrast, threshold, mode, format]);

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
    // For PDF/BMP: use shared download utility (renders to a fresh canvas first)
    if (format === 'pdf' || format === 'bmp') {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        if (formatNeedsBg(format)) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);
        downloadCanvasAsFormat(canvas, format, originalFile?.name?.replace(/\.[^.]+$/, '') || 'image', originalFile, originalFile?.type || null);
      };
      img.src = resultUrl;
      return;
    }
    // For PNG/JPG/WebP: direct data URL download
    const a = document.createElement('a');
    a.href = resultUrl;
    const ext = format === 'jpg' ? 'jpg' : format === 'webp' ? 'webp' : 'png';
    a.download = `${originalFile?.name?.replace(/\.[^.]+$/, '') || 'image'}-bw.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [resultUrl, originalFile, format]);

  const hasImage = !!originalUrl;
  return (
    <ImageToolShell title="Image to Black & White" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image to Black & White"
      seoDescription="Convert any image to black and white. 4 B&W modes: grayscale, threshold (1-bit), high-contrast, sepia. Adjustable intensity and contrast. Download PNG/JPG/WebP. 100% browser-based, free."
      leftPane={resultUrl ? <img src={resultUrl} alt="B&W preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" /> : <Zap className="h-8 w-8 animate-spin text-white/80" />}
      rightPane={<>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">B&W Mode</label>
          <div className="grid grid-cols-2 gap-2">
            {MODES.map(m => (
              <button key={m.id} type="button" onClick={() => setMode(m.id)}
                className={`px-2 py-2 rounded-md text-xs font-bold transition-all ${mode === m.id ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>
                <span className="block leading-tight">{m.label}</span>
              </button>
            ))}
          </div>
        </div>

        {mode === 'threshold' && (
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Threshold</label>
            <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-foreground">{threshold}</span></div>
            <Slider value={[threshold]} min={0} max={255} step={1} onValueChange={(v) => setThreshold(v[0] ?? 128)} />
          </div>
        )}

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block"><Contrast className="h-3 w-3 mr-1 inline align-middle" />Contrast</label>
          <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-foreground">{contrast}%</span></div>
          <Slider value={[contrast]} min={0} max={200} step={5} onValueChange={(v) => setContrast(v[0] ?? 100)} />
        </div>

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Intensity</label>
          <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-foreground">{intensity}%</span></div>
          <Slider value={[intensity]} min={0} max={100} step={5} onValueChange={(v) => setIntensity(v[0] ?? 100)} />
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

        <div className="border-t border-border/40 pt-4">
          <Button onClick={handleDownload} disabled={!resultUrl} className="w-full h-11 font-semibold"><Download className="h-4 w-4 mr-2" /> Download {FORMAT_LABELS[format]}</Button>
        </div>
      </>}
      features={[
        { icon: Zap, title: '4 B&W Modes', desc: 'Grayscale (luminosity 0.299R+0.587G+0.114B), Threshold (1-bit pure black & white), High-Contrast (boosted), and Sepia (warm vintage). Switch instantly with live preview.' },
        { icon: Contrast, title: 'Contrast & Intensity', desc: 'Dial in the look with a contrast slider (0–200%, 100% = no change) and an intensity blend (0–100% color → effect). Fine-tune every B&W style.' },
        { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. All conversion runs in your browser via the Canvas API. No upload, no signup, no watermark.' },
        { icon: Star, title: '3 Output Formats', desc: 'Download as PNG (lossless), JPG (smallest), or WebP (modern). Free forever. Large images are safely capped at 4096px to prevent browser crashes.' },
      ]}
      faqs={[
        { q: 'Is the black & white converter free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit.' },
        { q: 'What B&W modes are available?', a: 'Four modes: Grayscale (standard luminosity 0.299R+0.587G+0.114B), Threshold (1-bit pure black & white with an adjustable 0–255 cutoff), High-Contrast (grayscale with a contrast boost), and Sepia (warm vintage monochrome using the standard sepia matrix).' },
        { q: 'How does the contrast slider work?', a: 'The contrast slider (0–200%) applies the formula newVal = clamp((val − 128) × contrastFactor + 128) to every effect pixel, where contrastFactor = contrast/100. At 100% there is no change. At 0% everything flattens to mid-gray (128). At 200% you get extreme contrast.' },
        { q: 'Can I partially desaturate?', a: 'Yes. The intensity slider (0–100%) blends between your original color image (0%) and the full B&W effect (100%). At 50% you get a muted look; at 100% you get the complete effect.' },
        { q: 'Does my image leave my device?', a: 'No. All processing happens in your browser using the Canvas API. Your image is never uploaded to any server. For safety on very large images, the output canvas is capped at 4096px on the longer side.' },
      ]}
    />
  );
}
