'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Download, Zap, Shield, Star, Globe, Maximize } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function ImageUpscalerClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [scale, setScale] = useState(2);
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
  const handleReset = useCallback(() => { setOriginalUrl(null); setOriginalFile(null); setOriginalDims(null); setResultUrl(null); setScale(2); if (fileInputRef.current) fileInputRef.current.value = ''; }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const timer = setTimeout(() => {
      const canvas = document.createElement('canvas');
      canvas.width = originalDims.width * scale; canvas.height = originalDims.height * scale;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(imgRef.current, 0, 0, originalDims.width * scale, originalDims.height * scale);
      const mime = format === 'png' ? 'image/png' : format === 'jpeg' ? 'image/jpeg' : 'image/webp';
      setResultUrl(canvas.toDataURL(mime, 0.92));
    }, 150);
    return () => clearTimeout(timer);
  }, [originalDims, scale, format]);

  const handleDownload = useCallback(() => {
    if (!resultUrl) return;
    const a = document.createElement('a'); a.href = resultUrl;
    a.download = `${originalFile?.name?.replace(/\.[^.]+$/, '') || 'image'}-${scale}x.${format === 'jpeg' ? 'jpg' : format}`;
    a.click();
  }, [resultUrl, originalFile, scale, format]);

  const hasImage = !!originalUrl;
  return (
    <ImageToolShell title="Image Upscaler" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image Upscaler" seoDescription="Upscale any image 2x, 3x, or 4x. High-quality smoothing, live preview, download PNG/JPG/WebP."
      leftPane={resultUrl ? <img src={resultUrl} alt="Upscaled preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" /> : <Zap className="h-8 w-8 animate-spin text-white/80" />}
      rightPane={<>
        <div><label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Scale Factor</label>
          <div className="grid grid-cols-3 gap-2">
            {[2, 3, 4].map(s => (
              <button key={s} type="button" onClick={() => setScale(s)} className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all ${scale === s ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{s}x</button>
            ))}
          </div>
          {originalDims && <p className="mt-2 text-[10px] text-muted-foreground">{originalDims.width}×{originalDims.height} → <span className="font-bold text-foreground">{originalDims.width * scale}×{originalDims.height * scale}</span> px</p>}
        </div>
        <div><label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output Format</label>
          <div className="grid grid-cols-3 gap-2">
            {(['png', 'jpeg', 'webp'] as const).map(f => (
              <button key={f} type="button" onClick={() => setFormat(f)} className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all ${format === f ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{f.toUpperCase()}</button>
            ))}
          </div>
        </div>
        <div className="border-t border-border/40 pt-4">
          <Button onClick={handleDownload} disabled={!resultUrl} className="w-full h-11 font-semibold"><Download className="h-4 w-4 mr-2" /> Download {scale}x {format.toUpperCase()}</Button>
        </div>
      </>}
      features={[
        { icon: Maximize, title: '2x · 3x · 4x Upscale', desc: 'Pick a scale factor and see the new dimensions live. High-quality smoothing keeps edges sharp.' },
        { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. All upscaling happens in your browser using Canvas API.' },
        { icon: Star, title: '3 Output Formats', desc: 'Download as PNG (lossless), JPG (smallest), or WebP (modern). No watermark, no signup.' },
        { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser. Desktop, tablet, mobile. No install needed.' },
      ]}
      faqs={[
        { q: 'Is the upscaler free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit.' },
        { q: 'Will upscaling improve quality?', a: 'Upscaling adds pixels using high-quality smoothing. The result is larger but may look softer than the original since no new detail is added.' },
        { q: 'What is the max upscale factor?', a: '4x. A 1000×1000 image becomes 4000×4000 at 4x. Larger factors would create very large files.' },
        { q: 'Does my image leave my device?', a: 'No. All processing happens in your browser. Your image is never uploaded to any server.' },
      ]}
    />
  );
}
