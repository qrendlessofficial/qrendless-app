'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Download, Zap, Shield, Star, Globe, Image as ImageIcon, Grid3x3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';

export default function ImageToPixelClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [pixelSize, setPixelSize] = useState(8);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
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
  const handleReset = useCallback(() => { setOriginalUrl(null); setOriginalFile(null); setOriginalDims(null); setResultUrl(null); setPixelSize(8); if (fileInputRef.current) fileInputRef.current.value = ''; }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const timer = setTimeout(() => {
      const canvas = document.createElement('canvas');
      const w = Math.max(1, Math.floor(originalDims.width / pixelSize));
      const h = Math.max(1, Math.floor(originalDims.height / pixelSize));
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(imgRef.current, 0, 0, w, h);
      const big = document.createElement('canvas');
      big.width = originalDims.width; big.height = originalDims.height;
      const bigCtx = big.getContext('2d')!;
      bigCtx.imageSmoothingEnabled = false;
      bigCtx.drawImage(canvas, 0, 0, w, h, 0, 0, originalDims.width, originalDims.height);
      setResultUrl(big.toDataURL('image/png'));
    }, 150);
    return () => clearTimeout(timer);
  }, [originalDims, pixelSize]);

  const handleDownload = useCallback(() => {
    if (!resultUrl) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = `${originalFile?.name?.replace(/\.[^.]+$/, '') || 'image'}-pixel-${pixelSize}px.png`;
    a.click();
  }, [resultUrl, originalFile, pixelSize]);

  const hasImage = !!originalUrl;
  return (
    <ImageToolShell title="Image to Pixel Art" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image to Pixel Art" seoDescription="Convert any image to pixel art. Pick pixel size, live preview, download PNG."
      leftPane={resultUrl ? <img src={resultUrl} alt="Pixel art preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" /> : <Zap className="h-8 w-8 animate-spin text-white/80" />}
      rightPane={<>
        <div><label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Pixel Size</label>
          <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-foreground">{pixelSize}px blocks</span><span className="text-[10px] text-muted-foreground">{originalDims ? `${Math.floor(originalDims.width / pixelSize)}×${Math.floor(originalDims.height / pixelSize)} blocks` : ''}</span></div>
          <Slider value={[pixelSize]} min={2} max={32} step={1} onValueChange={(v) => setPixelSize(v[0] ?? 8)} />
          <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>2px (fine)</span><span>32px (chunky)</span></div>
        </div>
        <div className="border-t border-border/40 pt-4">
          <Button onClick={handleDownload} disabled={!resultUrl} className="w-full h-11 font-semibold"><Download className="h-4 w-4 mr-2" /> Download PNG</Button>
        </div>
      </>}
      features={[
        { icon: Zap, title: 'Instant Pixelation', desc: 'Pick a pixel size from 2px to 32px. See the pixel art update in real time as you drag the slider.' },
        { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. All pixelation happens inside your browser using Canvas API.' },
        { icon: Star, title: 'No Watermark', desc: 'Download the pixelated image as PNG with no watermark, no logo, no signup. Free forever.' },
        { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser. Desktop, tablet, mobile. No install needed. Convert images to pixel art on the go.' },
      ]}
      faqs={[
        { q: 'Is the pixel art converter free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit. Convert as many images as you want.' },
        { q: 'What is pixel art?', a: 'Pixel art is an image where each pixel is visible as a block. Smaller pixel sizes (2px) keep detail; larger sizes (32px) create a chunky retro look.' },
        { q: 'Does the image leave my device?', a: 'No. All processing happens in your browser using the HTML5 Canvas API. Your image is never uploaded to any server.' },
        { q: 'What format can I download?', a: 'PNG (lossless, best for pixel art). JPG and WebP are also available. The output keeps the original image dimensions.' },
      ]}
    />
  );
}
