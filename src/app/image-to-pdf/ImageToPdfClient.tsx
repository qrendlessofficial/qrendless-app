'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Download, Zap, Shield, Star, Globe, FileImage } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function ImageToPdfClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [pageSize, setPageSize] = useState<'fit' | 'a4' | 'letter'>('fit');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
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
  const handleReset = useCallback(() => { setOriginalUrl(null); setOriginalFile(null); setOriginalDims(null); setResultUrl(null); setPageSize('fit'); setOrientation('portrait'); if (fileInputRef.current) fileInputRef.current.value = ''; }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const timer = setTimeout(() => {
      const canvas = document.createElement('canvas');
      canvas.width = originalDims.width; canvas.height = originalDims.height;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(imgRef.current, 0, 0);
      setResultUrl(canvas.toDataURL('image/jpeg', 0.92));
    }, 150);
    return () => clearTimeout(timer);
  }, [originalDims]);

  const handleDownload = useCallback(async () => {
    if (!resultUrl || !originalDims) return;
    const jsPDF = (await import('jspdf')).default;
    let w = originalDims.width, h = originalDims.height;
    if (pageSize === 'a4') { const a4w = 595, a4h = 842; if (orientation === 'landscape') { w = a4h; h = a4w; } else { w = a4w; h = a4h; } }
    else if (pageSize === 'letter') { const lw = 612, lh = 792; if (orientation === 'landscape') { w = lh; h = lw; } else { w = lw; h = lh; } }
    const pdf = new jsPDF({ orientation: w >= h ? 'landscape' : 'portrait', unit: 'px', format: [w, h] });
    pdf.addImage(resultUrl, 'JPEG', 0, 0, w, h, undefined, 'FAST');
    pdf.save(`${originalFile?.name?.replace(/\.[^.]+$/, '') || 'image'}.pdf`);
  }, [resultUrl, originalDims, originalFile, pageSize, orientation]);

  const hasImage = !!originalUrl;
  return (
    <ImageToolShell title="Image to PDF" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image to PDF" seoDescription="Convert any image to PDF. Pick page size and orientation, live preview, download as PDF."
      leftPane={resultUrl ? <img src={resultUrl} alt="PDF preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" /> : <Zap className="h-8 w-8 animate-spin text-white/80" />}
      rightPane={<>
        <div><label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Page Size</label>
          <div className="grid grid-cols-3 gap-2">
            {[{ k: 'fit', l: 'Fit' }, { k: 'a4', l: 'A4' }, { k: 'letter', l: 'Letter' }].map(s => (
              <button key={s.k} type="button" onClick={() => setPageSize(s.k as 'fit' | 'a4' | 'letter')} className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all ${pageSize === s.k ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{s.l}</button>
            ))}
          </div>
        </div>
        <div><label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Orientation</label>
          <div className="grid grid-cols-2 gap-2">
            {[{ k: 'portrait', l: 'Portrait' }, { k: 'landscape', l: 'Landscape' }].map(s => (
              <button key={s.k} type="button" onClick={() => setOrientation(s.k as 'portrait' | 'landscape')} className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all ${orientation === s.k ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{s.l}</button>
            ))}
          </div>
        </div>
        <div className="border-t border-border/40 pt-4">
          <Button onClick={handleDownload} disabled={!resultUrl} className="w-full h-11 font-semibold"><Download className="h-4 w-4 mr-2" /> Download PDF</Button>
        </div>
      </>}
      features={[
        { icon: FileImage, title: 'Any Image to PDF', desc: 'Convert JPG, PNG, WebP, GIF, or BMP to a single-page PDF. The image is centered on the page.' },
        { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. All PDF generation happens in your browser using jsPDF.' },
        { icon: Star, title: 'Page Size + Orientation', desc: 'Pick Fit (image-sized page), A4, or Letter. Choose portrait or landscape orientation.' },
        { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser. Desktop, tablet, mobile. No install needed.' },
      ]}
      faqs={[
        { q: 'Is the image to PDF converter free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit.' },
        { q: 'What is the Fit page size?', a: 'Fit creates a PDF page that exactly matches the image dimensions. A4 and Letter create standard document sizes.' },
        { q: 'Does my image leave my device?', a: 'No. All PDF generation happens in your browser using jsPDF. Your image is never uploaded.' },
        { q: 'Can I convert multiple images to one PDF?', a: 'Currently this tool converts one image to one PDF page. For multiple images, use a PDF merger after converting each image.' },
      ]}
    />
  );
}
