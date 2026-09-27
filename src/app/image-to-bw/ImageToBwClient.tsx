'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Download, Zap, Shield, Star, Globe, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';

export default function ImageToBwClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [intensity, setIntensity] = useState(100);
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
  const handleReset = useCallback(() => { setOriginalUrl(null); setOriginalFile(null); setOriginalDims(null); setResultUrl(null); setIntensity(100); if (fileInputRef.current) fileInputRef.current.value = ''; }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const timer = setTimeout(() => {
      const canvas = document.createElement('canvas');
      canvas.width = originalDims.width; canvas.height = originalDims.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(imgRef.current, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const pixels = data.data;
      const factor = intensity / 100;
      for (let i = 0; i < pixels.length; i += 4) {
        const gray = pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114;
        pixels[i] = pixels[i] * (1 - factor) + gray * factor;
        pixels[i + 1] = pixels[i + 1] * (1 - factor) + gray * factor;
        pixels[i + 2] = pixels[i + 2] * (1 - factor) + gray * factor;
      }
      ctx.putImageData(data, 0, 0);
      const mime = format === 'png' ? 'image/png' : format === 'jpeg' ? 'image/jpeg' : 'image/webp';
      setResultUrl(canvas.toDataURL(mime, 0.92));
    }, 150);
    return () => clearTimeout(timer);
  }, [originalDims, intensity, format]);

  const handleDownload = useCallback(() => {
    if (!resultUrl) return;
    const a = document.createElement('a'); a.href = resultUrl;
    a.download = `${originalFile?.name?.replace(/\.[^.]+$/, '') || 'image'}-bw.${format === 'jpeg' ? 'jpg' : format}`;
    a.click();
  }, [resultUrl, originalFile, format]);

  const hasImage = !!originalUrl;
  return (
    <ImageToolShell title="Image to Black & White" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image to Black & White" seoDescription="Convert any image to black and white. Adjust intensity, live preview, download PNG/JPG/WebP."
      leftPane={resultUrl ? <img src={resultUrl} alt="B&W preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" /> : <Zap className="h-8 w-8 animate-spin text-white/80" />}
      rightPane={<>
        <div><label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Grayscale Intensity</label>
          <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-foreground">{intensity}%</span></div>
          <Slider value={[intensity]} min={0} max={100} step={5} onValueChange={(v) => setIntensity(v[0] ?? 100)} />
          <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>0% (color)</span><span>100% (full B&W)</span></div>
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
        { icon: Zap, title: 'Instant Grayscale', desc: 'Drag the intensity slider from 0% (full color) to 100% (full black and white). See the result update live.' },
        { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. All grayscale conversion happens inside your browser using Canvas API.' },
        { icon: Star, title: '3 Output Formats', desc: 'Download as PNG (lossless), JPG (smallest), or WebP (modern). No watermark, no signup, free forever.' },
        { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser. Desktop, tablet, mobile. No install needed. Convert images to B&W on the go.' },
      ]}
      faqs={[
        { q: 'Is the black & white converter free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit.' },
        { q: 'Can I partially desaturate?', a: 'Yes. Set the intensity slider below 100% to keep some color. At 50% you get a muted look. At 100% you get full grayscale.' },
        { q: 'Does my image leave my device?', a: 'No. All processing happens in your browser using the Canvas API. Your image is never uploaded to any server.' },
        { q: 'What is grayscale?', a: 'Grayscale converts each pixel to a shade of gray based on its brightness. The standard formula is 0.299R + 0.587G + 0.114B.' },
      ]}
    />
  );
}
