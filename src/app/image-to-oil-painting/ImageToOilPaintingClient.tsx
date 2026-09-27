'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Download, Zap, Shield, Star, Globe, Brush } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';

export default function ImageToOilPaintingClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [intensity, setIntensity] = useState(50);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [format, setFormat] = useState<'png' | 'jpeg' | 'webp'>('png');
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
  const handleReset = useCallback(() => { setOriginalUrl(null); setOriginalFile(null); setOriginalDims(null); setResultUrl(null); setIntensity(50); if (fileInputRef.current) fileInputRef.current.value = ''; }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const timer = setTimeout(() => {
      const w = Math.min(originalDims.width, 800);
      const h = Math.round((originalDims.height / originalDims.width) * w);
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(imgRef.current, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h);
      const pixels = data.data;
      const radius = Math.max(1, Math.round(intensity / 10));
      const levels = 8;
      const height = h, width = w;
      const result = new Uint8ClampedArray(pixels.length);
      for (let i = 0; i < pixels.length; i += 4) {
        const intensityBin = Math.floor(((pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114) / 255) * levels) / levels;
        let bestR = 0, bestG = 0, bestB = 0, bestCount = 0;
        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            const x = (i / 4) % width + dx;
            const y = Math.floor((i / 4) / width) + dy;
            if (x < 0 || x >= width || y < 0 || y >= height) continue;
            const idx = (y * width + x) * 4;
            const bin = Math.floor(((pixels[idx] * 0.299 + pixels[idx + 1] * 0.587 + pixels[idx + 2] * 0.114) / 255) * levels) / levels;
            if (Math.abs(bin - intensityBin) < 0.05) {
              bestR += pixels[idx]; bestG += pixels[idx + 1]; bestB += pixels[idx + 2]; bestCount++;
            }
          }
        }
        if (bestCount > 0) { result[i] = bestR / bestCount; result[i + 1] = bestG / bestCount; result[i + 2] = bestB / bestCount; result[i + 3] = 255; }
        else { result[i] = pixels[i]; result[i + 1] = pixels[i + 1]; result[i + 2] = pixels[i + 2]; result[i + 3] = 255; }
      }
      const outCanvas = document.createElement('canvas');
      outCanvas.width = originalDims.width; outCanvas.height = originalDims.height;
      const outCtx = outCanvas.getContext('2d')!;
      const smallCanvas = document.createElement('canvas');
      smallCanvas.width = w; smallCanvas.height = h;
      const smallCtx = smallCanvas.getContext('2d')!;
      smallCtx.putImageData(new ImageData(result, w, h), 0, 0);
      outCtx.imageSmoothingEnabled = true; outCtx.imageSmoothingQuality = 'high';
      outCtx.drawImage(smallCanvas, 0, 0, originalDims.width, originalDims.height);
      const mime = format === 'png' ? 'image/png' : format === 'jpeg' ? 'image/jpeg' : 'image/webp';
      setResultUrl(outCanvas.toDataURL(mime, 0.92));
    }, 300);
    return () => clearTimeout(timer);
  }, [originalDims, intensity, format]);

  const handleDownload = useCallback(() => {
    if (!resultUrl) return;
    const a = document.createElement('a'); a.href = resultUrl;
    a.download = `${originalFile?.name?.replace(/\.[^.]+$/, '') || 'image'}-oil-painting.${format === 'jpeg' ? 'jpg' : format}`;
    a.click();
  }, [resultUrl, originalFile, format]);

  const hasImage = !!originalUrl;
  return (
    <ImageToolShell title="Image to Oil Painting" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image to Oil Painting" seoDescription="Convert any image to an oil painting effect. Adjust brush intensity, live preview, download PNG/JPG/WebP."
      leftPane={resultUrl ? <img src={resultUrl} alt="Oil painting preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" /> : <Zap className="h-8 w-8 animate-spin text-white/80" />}
      rightPane={<>
        <div><label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Brush Intensity</label>
          <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-foreground">{intensity}%</span></div>
          <Slider value={[intensity]} min={10} max={100} step={5} onValueChange={(v) => setIntensity(v[0] ?? 50)} />
          <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>10% (subtle)</span><span>100% (heavy)</span></div>
        </div>
        <div><label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output Format</label>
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
        { icon: Brush, title: 'Oil Painting Effect', desc: 'The Kuwahara filter creates a painterly look — smooth color blocks with preserved edges, just like a real oil painting.' },
        { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. All processing happens in your browser using Canvas API.' },
        { icon: Star, title: 'Adjustable Intensity', desc: 'Drag the intensity slider from 10% (subtle) to 100% (heavy). See the oil painting update live.' },
        { icon: Globe, title: '3 Output Formats', desc: 'Download as PNG, JPG, or WebP. No watermark, no signup, free forever.' },
      ]}
      faqs={[
        { q: 'Is the oil painting converter free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit.' },
        { q: 'How does the oil painting effect work?', a: 'The tool uses a simplified Kuwahara filter — it groups nearby pixels by brightness and averages the most common group, creating smooth color blocks with preserved edges.' },
        { q: 'Does my image leave my device?', a: 'No. All processing happens in your browser using Canvas API. Your image is never uploaded.' },
        { q: 'Why is it slower than other tools?', a: 'The oil painting effect requires checking neighboring pixels for every pixel, which is computationally intensive. Larger images take a few seconds.' },
      ]}
    />
  );
}
