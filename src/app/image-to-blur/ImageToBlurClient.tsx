'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Download, Zap, Shield, Star, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';

export default function ImageToBlurClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [blurRadius, setBlurRadius] = useState(5);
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
  const handleReset = useCallback(() => { setOriginalUrl(null); setOriginalFile(null); setOriginalDims(null); setResultUrl(null); setBlurRadius(5); if (fileInputRef.current) fileInputRef.current.value = ''; }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const timer = setTimeout(() => {
      const canvas = document.createElement('canvas');
      canvas.width = originalDims.width; canvas.height = originalDims.height;
      const ctx = canvas.getContext('2d')!;
      ctx.filter = `blur(${blurRadius}px)`;
      ctx.drawImage(imgRef.current, 0, 0);
      ctx.filter = 'none';
      const mime = format === 'png' ? 'image/png' : format === 'jpeg' ? 'image/jpeg' : 'image/webp';
      setResultUrl(canvas.toDataURL(mime, 0.92));
    }, 150);
    return () => clearTimeout(timer);
  }, [originalDims, blurRadius, format]);

  const handleDownload = useCallback(() => {
    if (!resultUrl) return;
    const a = document.createElement('a'); a.href = resultUrl;
    a.download = `${originalFile?.name?.replace(/\.[^.]+$/, '') || 'image'}-blur-${blurRadius}px.${format === 'jpeg' ? 'jpg' : format}`;
    a.click();
  }, [resultUrl, originalFile, blurRadius, format]);

  const hasImage = !!originalUrl;
  return (
    <ImageToolShell title="Image to Blur" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image to Blur" seoDescription="Blur any image. Adjust blur radius, live preview, download PNG/JPG/WebP."
      leftPane={resultUrl ? <img src={resultUrl} alt="Blurred preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" /> : <Zap className="h-8 w-8 animate-spin text-white/80" />}
      rightPane={<>
        <div><label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Blur Radius</label>
          <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-foreground">{blurRadius}px</span></div>
          <Slider value={[blurRadius]} min={1} max={50} step={1} onValueChange={(v) => setBlurRadius(v[0] ?? 5)} />
          <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>1px (subtle)</span><span>50px (heavy)</span></div>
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
        { icon: Zap, title: 'Instant Blur', desc: 'Drag the radius slider from 1px to 50px. See the blur update live in the preview.' },
        { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. All blur processing happens in your browser using Canvas API.' },
        { icon: Star, title: '3 Output Formats', desc: 'Download as PNG, JPG, or WebP. No watermark, no signup, free forever.' },
        { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser. Desktop, tablet, mobile. No install needed.' },
      ]}
      faqs={[
        { q: 'Is the blur tool free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit.' },
        { q: 'How does the blur work?', a: 'The tool uses the Canvas API filter property with a Gaussian blur. The radius controls how much to blur — 1px is subtle, 50px is heavy.' },
        { q: 'Does my image leave my device?', a: 'No. All processing happens in your browser. Your image is never uploaded to any server.' },
        { q: 'Can I blur just part of the image?', a: 'Currently the blur applies to the entire image. For selective blur, download the blurred image and use an image editor to mask areas.' },
      ]}
    />
  );
}
