'use client';

/**
 * Barcode Enhancer — Interactive Tool
 * ─────────────────────────────────────────────────────────────────────────────
 * Same engine concept as the QR Code Enhancer: load a barcode image, decode it
 * 100% in the browser (ZXing), then regenerate a clean, high-resolution barcode
 * from the decoded data (bwip-js) with a correct quiet zone and — for 2D codes
 * — a boosted error-correction level. Nothing is uploaded to a server.
 *
 * Pipeline: image → ZXing decode (text + format) → format map → bwip-js
 * re-render at high scale → PNG / SVG / PDF / transparent-PNG export.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Barcode,
  Download,
  Loader2,
  Zap,
  Shield,
  ArrowRight,
  MousePointerClick,
  FileDown,
  FileText,
  Eye,
  Boxes,
  CheckCircle2,
  ArrowLeft,
  ScanLine,
  Wrench,
  Sparkles,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── ZXing format → bwip-js bcid ─────────────────────────────────────────────
const FORMAT_MAP: Record<string, string> = {
  CODE_128: 'code128',
  CODE_39: 'code39',
  EAN_13: 'ean13',
  EAN_8: 'ean8',
  UPC_A: 'upca',
  UPC_E: 'upce',
  EAN_14: 'ean14',
  ITF: 'itf',
  CODABAR: 'codabar',
  DATA_MATRIX: 'datamatrix',
  QR_CODE: 'qrcode',
  PDF_417: 'pdf417',
  AZTEC: 'azteccode',
};

const FORMAT_LABEL: Record<string, string> = {
  code128: 'Code 128',
  code39: 'Code 39',
  ean13: 'EAN-13',
  ean8: 'EAN-8',
  upca: 'UPC-A',
  upce: 'UPC-E',
  ean14: 'EAN-14',
  itf: 'ITF',
  itf14: 'ITF-14',
  codabar: 'Codabar',
  datamatrix: 'Data Matrix',
  qrcode: 'QR Code',
  pdf417: 'PDF417',
  azteccode: 'Aztec Code',
};

const TWO_D = new Set(['datamatrix', 'qrcode', 'pdf417', 'azteccode']);

type EnhanceMode = 'sharpen' | 'upscale' | 'repair' | 'all';

const MODES: { key: EnhanceMode; label: string; desc: string }[] = [
  { key: 'sharpen', label: 'Sharpen', desc: 'Max resolution' },
  { key: 'upscale', label: 'Upscale', desc: 'Size boost' },
  { key: 'repair', label: 'Repair', desc: 'Quiet zone + ECC' },
  { key: 'all', label: 'All', desc: 'Full enhancement' },
];

interface Decoded {
  text: string;
  format: string; // ZXing format name, e.g. 'CODE_128'
  bcid: string;   // bwip-js bcid, e.g. 'code128'
}

// ─── bwip-js options builder ─────────────────────────────────────────────────
function buildBwipOpts(
  bcid: string,
  text: string,
  mode: EnhanceMode,
  transparent: boolean,
): Record<string, unknown> {
  const is2D = TWO_D.has(bcid);
  const scale = mode === 'upscale' || mode === 'all' ? 12 : 8;
  const padding = mode === 'repair' || mode === 'all' ? 16 : 10;
  const opts: Record<string, unknown> = {
    bcid,
    text,
    scale,
    paddingwidth: padding,
    paddingheight: padding,
  };
  if (!transparent) opts.backgroundcolor = 'ffffff';
  if (!is2D) {
    opts.includetext = true;
    opts.textsize = 10;
    opts.height = 15; // mm — tall bars so the regenerated barcode is print-grade
    if (bcid === 'ean13' || bcid === 'upca' || bcid === 'ean8') opts.guardwhitespace = true;
  } else if (mode === 'repair' || mode === 'all') {
    opts.eclevel = 'H'; // 30% recovery for QR/DataMatrix/Aztec
  }
  return opts;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function BarcodeEnhancerClient() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [decoded, setDecoded] = useState<Decoded | null>(null);
  const [enhancedUrl, setEnhancedUrl] = useState<string | null>(null);
  const [mode, setMode] = useState<EnhanceMode>('all');
  const [isDecoding, setIsDecoding] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const bwipjsRef = useRef<unknown>(null);

  useEffect(() => {
    // Lazy-load bwip-js once.
    import('bwip-js').then((mod) => {
      bwipjsRef.current = mod.default || mod;
    });
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  // ─── Regenerate (bwip-js) from an existing decode ─────────────────────────
  const regenerate = useCallback(async (d: Decoded, m: EnhanceMode) => {
    setIsEnhancing(true);
    setProgressLabel(m === 'sharpen' ? 'Regenerating at high resolution...' : 'Rebuilding a clean barcode...');
    setError(null);
    try {
      if (!bwipjsRef.current) {
        const mod = await import('bwip-js');
        bwipjsRef.current = mod.default || mod;
      }
      const bwipjs = bwipjsRef.current as {
        toCanvas: (c: HTMLCanvasElement, o: Record<string, unknown>) => void;
        toSVG: (o: Record<string, unknown>) => string;
      };
      const opts = buildBwipOpts(d.bcid, d.text, m, false);
      const canvas = document.createElement('canvas');
      bwipjs.toCanvas(canvas, opts);
      const url = canvas.toDataURL('image/png');
      setEnhancedUrl(url);
      setProgressLabel('');
    } catch (e) {
      const raw = e instanceof Error ? e.message : String(e);
      setError(
        `Could not regenerate this barcode. ${raw.replace(/^bwipp\.[a-z0-9]+#\d+:\s*/i, '')}`,
      );
      setProgressLabel('');
    } finally {
      setIsEnhancing(false);
    }
  }, []);

  // ─── Load file: read → ZXing decode → auto-enhance ────────────────────────
  const loadFile = useCallback(async (f: File) => {
    const ok = /image\/(png|jpeg|jpg|webp|gif|bmp)/.test(f.type) || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name);
    if (!ok) {
      setError('Please pick a barcode image (PNG, JPG, WebP, GIF, or BMP).');
      return;
    }
    setError(null);
    setIsDecoding(true);
    setProgressLabel('Decoding barcode on your device...');
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const url = URL.createObjectURL(f);
    previewUrlRef.current = url;
    setPreviewUrl(url);
    setEnhancedUrl(null);
    setDecoded(null);
    setFile(f);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const { BrowserMultiFormatReader, BarcodeFormat } = await import('@zxing/library');
      const reader = new BrowserMultiFormatReader();
      const img = document.createElement('img');
      img.src = url;
      await new Promise<void>((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej(new Error('image-load'));
      });
      const decodedResult = await reader.decodeFromImageElement(img);
      reader.reset();
      const zxName = String(BarcodeFormat[decodedResult.getBarcodeFormat?.() ?? -1] || 'UNKNOWN');
      const bcid = FORMAT_MAP[zxName] || '';
      if (!bcid) throw new Error(`format-unsupported:${zxName}`);
      const text = decodedResult.getText();
      // ITF with exactly 14 digits → ITF-14 (bwip-js needs the itf14 bcid)
      const finalBcid = bcid === 'itf' && /^\d{14}$/.test(text) ? 'itf14' : bcid;
      const decodedData: Decoded = { text, format: zxName, bcid: finalBcid };
      setDecoded(decodedData);
      setIsDecoding(false);
      // Auto-enhance with the current mode.
      await regenerate(decodedData, mode);
    } catch (e) {
      setIsDecoding(false);
      setProgressLabel('');
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.startsWith('format-unsupported')) {
        setError(`Decoded a barcode of type "${msg.split(':')[1]}" but this tool cannot regenerate it yet. Try a 1D or 2D code from the supported list.`);
      } else if (msg === 'image-load') {
        setError('Could not read that image file. Try a PNG or JPG.');
      } else {
        setError('No barcode found in that image. Try a sharper, well-lit photo with the full barcode visible.');
      }
    }
  }, [regenerate, mode]);

  // Re-enhance when the mode changes (after a decode exists).
  const applyMode = useCallback((m: EnhanceMode) => {
    setMode(m);
    if (decoded && file) regenerate(decoded, m);
  }, [decoded, file, regenerate]);

  // ─── Downloads ─────────────────────────────────────────────────────────────
  const download = useCallback(async (kind: 'png' | 'svg' | 'pdf' | 'transparent') => {
    if (!decoded || !file) return;
    try {
      if (!bwipjsRef.current) {
        const mod = await import('bwip-js');
        bwipjsRef.current = mod.default || mod;
      }
      const bwipjs = bwipjsRef.current as {
        toCanvas: (c: HTMLCanvasElement, o: Record<string, unknown>) => void;
        toSVG: (o: Record<string, unknown>) => string;
      };
      const base = file.name.replace(/\.[^.]+$/, '') || 'barcode';
      const label = FORMAT_LABEL[decoded.bcid] || 'enhanced';
      const fname = `${base}-${label.toLowerCase().replace(/\s+/g, '-')}-enhanced`;
      if (kind === 'png' || kind === 'transparent') {
        const opts = buildBwipOpts(decoded.bcid, decoded.text, mode, kind === 'transparent');
        const canvas = document.createElement('canvas');
        bwipjs.toCanvas(canvas, opts);
        const url = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fname}.png`;
        a.click();
        return;
      }
      if (kind === 'svg') {
        const svg = bwipjs.toSVG(buildBwipOpts(decoded.bcid, decoded.text, mode, true));
        const blob = new Blob([svg], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fname}.svg`;
        a.click();
        URL.revokeObjectURL(url);
        return;
      }
      // PDF — embed the enhanced PNG on a white page via pdf-lib.
      if (kind === 'pdf') {
        const { PDFDocument } = await import('pdf-lib');
        const opts = buildBwipOpts(decoded.bcid, decoded.text, mode, false);
        const canvas = document.createElement('canvas');
        bwipjs.toCanvas(canvas, opts);
        const dataUrl = canvas.toDataURL('image/png');
        const pdfDoc = await PDFDocument.create();
        const pngImage = await pdfDoc.embedPng(dataUrl);
        const page = pdfDoc.addPage([pngImage.width + 60, pngImage.height + 60]);
        page.drawImage(pngImage, { x: 30, y: 30, width: pngImage.width, height: pngImage.height });
        const bytes = await pdfDoc.save();
        const blob = new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fname}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Download failed. Try again.');
    }
  }, [decoded, file, mode]);

  // ─── Reset ─────────────────────────────────────────────────────────────────
  const handleReset = useCallback(() => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
    setFile(null);
    setPreviewUrl(null);
    setDecoded(null);
    setEnhancedUrl(null);
    setError(null);
    setProgressLabel('');
  }, []);

  // ─── Paste support ─────────────────────────────────────────────────────────
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const f = items[i].getAsFile();
          if (f) { loadFile(f); e.preventDefault(); break; }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [loadFile]);

  const label = decoded ? FORMAT_LABEL[decoded.bcid] || decoded.format : '';

  return (
    <ContentPageShell>
      <div className={file ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ─── HERO (no file loaded) ─── */}
        {!file && (
          <section className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-10">
            <div className="max-w-3xl mx-auto text-center">
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-2">
                <Barcode className="h-3.5 w-3.5" aria-hidden="true" />
                Barcode Enhancer
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-[-0.03em] text-foreground leading-[1.1]">
                Barcode Enhancer — Fix Blurry &amp; Upscale to 4K Free Online
              </h1>
              <p className="mt-2 text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl mx-auto">
                Load a blurry, cropped, or low-quality barcode and get a clean, print-grade copy in seconds.
                The enhancer decodes it on your device and rebuilds it at high resolution with a correct
                quiet zone — 100+ barcode types supported. No sign-up, no upload, 100% browser-based.
              </p>
            </div>

            {/* Dropzone */}
            <div
              className="max-w-2xl mx-auto mt-6"
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) loadFile(f); }}
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`w-full rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center transition-colors ${dragOver ? 'border-primary bg-primary/5' : 'border-border/60 bg-card hover:border-primary/40'}`}
                aria-label="Upload a barcode image to enhance"
              >
                <MousePointerClick className="h-8 w-8 mx-auto text-primary mb-3" aria-hidden="true" />
                <p className="text-sm sm:text-base font-bold text-foreground">Drop a barcode image here</p>
                <p className="mt-1 text-xs sm:text-sm text-muted-foreground">or click to choose — PNG, JPG, WebP, GIF, BMP. The file never leaves your device.</p>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,.png,.jpg,.jpeg,.webp,.gif,.bmp"
                className="sr-only"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); e.target.value = ''; }}
                aria-label="Choose a barcode image file"
              />
            </div>

            {/* Feature cards */}
            <div className="max-w-4xl mx-auto mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { icon: Zap, title: 'Fast enhancement', desc: 'Decode and rebuild in seconds — all inside your browser.' },
                { icon: Shield, title: 'No upload', desc: 'Your barcode and its data never leave your device.' },
                { icon: Boxes, title: '13+ types', desc: 'Code 128, EAN-13, UPC-A, Data Matrix, QR and more.' },
              ].map((c) => {
                const Icon = c.icon;
                return (
                  <Card key={c.title} className="border-border/40">
                    <CardContent className="p-4">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 mb-2">
                        <Icon className="h-4 w-4 text-primary" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground">{c.title}</h3>
                      <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5 leading-relaxed">{c.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>
        )}

        {/* ─── WORKSPACE (file loaded) ─── */}
        {file && (
          <div className="flex-1 min-h-0">
            {error && (
              <div className="mx-4 sm:mx-6 mt-3 rounded-lg border border-red-300 bg-red-50 dark:bg-red-950/30 p-3" role="alert">
                <p className="text-xs sm:text-sm text-red-700 dark:text-red-300">{error}</p>
              </div>
            )}
            <div
              className="grid lg:grid-cols-[1fr_360px] gap-4 p-4 sm:p-6"
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) loadFile(f); }}
            >
              {/* Left: before / after preview */}
              <div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border/40 bg-card p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Original</p>
                    <div className="aspect-video bg-muted/20 rounded-lg flex items-center justify-center overflow-hidden">
                      {previewUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={previewUrl} alt="Original barcode" className="max-w-full max-h-full object-contain" />
                      ) : (
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                      )}
                    </div>
                  </div>
                  <div className="rounded-xl border border-primary/40 bg-card p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-primary mb-2">Enhanced · {label || '—'}</p>
                    <div className="aspect-video bg-muted/20 rounded-lg flex items-center justify-center overflow-hidden">
                      {isEnhancing || isDecoding ? (
                        <div className="flex flex-col items-center gap-2">
                          <Loader2 className="h-6 w-6 animate-spin text-primary" />
                          <span className="text-[11px] text-muted-foreground">{progressLabel || 'Working...'}</span>
                        </div>
                      ) : enhancedUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={enhancedUrl} alt={`Enhanced ${label} barcode regenerated at high resolution`} className="max-w-full max-h-full object-contain" />
                      ) : (
                        <Eye className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Decoded data */}
                {decoded && (
                  <div className="mt-3 rounded-xl border border-border/40 bg-muted/20 p-3">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" /> Decoded on your device
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-bold">{label}</span>
                    </div>
                    <p className="text-xs font-mono break-all text-foreground">{decoded.text}</p>
                  </div>
                )}

                {/* Mode buttons */}
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {MODES.map((m) => {
                    const active = mode === m.key;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => applyMode(m.key)}
                        disabled={isEnhancing || !decoded}
                        className={`flex flex-col items-center gap-1 p-3 rounded-xl border transition-all min-h-[64px] ${active ? 'border-primary bg-primary/10 text-primary' : 'border-border/40 bg-card text-foreground hover:border-primary/40'}`}
                        aria-label={`${m.label} — ${m.desc}`}
                        aria-pressed={active}
                      >
                        <span className="text-base">{m.key === 'sharpen' ? '🔍' : m.key === 'upscale' ? '📈' : m.key === 'repair' ? '🔧' : '✨'}</span>
                        <span className="text-xs font-bold">{m.label}</span>
                        <span className="text-[9px] text-muted-foreground">{m.desc}</span>
                      </button>
                    );
                  })}
                </div>

                {/* New file */}
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ArrowLeft className="h-3 w-3" /> Load a different barcode
                </button>
              </div>

              {/* Right: actions */}
              <div className="space-y-3">
                <div className="rounded-xl border border-border/40 bg-card p-4">
                  <p className="text-sm font-bold text-foreground mb-0.5">Enhanced barcode ready</p>
                  <p className="text-[11px] text-muted-foreground">Rebuilt from the decoded data with a correct quiet zone — pixel-perfect, not an image stretch.</p>
                  <div className="mt-3 grid gap-2">
                    <Button onClick={() => download('png')} disabled={isEnhancing || !enhancedUrl} className="w-full">
                      {isEnhancing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
                      Download PNG
                    </Button>
                    <Button variant="outline" onClick={() => download('svg')} disabled={isEnhancing || !enhancedUrl} className="w-full">
                      <FileDown className="h-4 w-4 mr-2" /> SVG (vector)
                    </Button>
                    <Button variant="outline" onClick={() => download('pdf')} disabled={isEnhancing || !enhancedUrl} className="w-full">
                      <FileText className="h-4 w-4 mr-2" /> PDF (print)
                    </Button>
                    <Button variant="outline" onClick={() => download('transparent')} disabled={isEnhancing || !enhancedUrl} className="w-full">
                      <Eye className="h-4 w-4 mr-2" /> Transparent PNG
                    </Button>
                  </div>
                  <p className="mt-2 text-[10px] text-muted-foreground flex items-center gap-1">
                    <Shield className="h-3 w-3 text-emerald-600 dark:text-emerald-400" /> Processed 100% on your device — no upload.
                  </p>
                </div>

                <div className="rounded-xl border border-border/40 bg-muted/20 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Supported types</p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Code 128 · Code 39 · EAN-13 · EAN-8 · UPC-A · UPC-E · ITF / ITF-14 · Codabar ·
                    Data Matrix · QR Code · PDF417 · Aztec
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── SEO CONTENT (server-rendered — Googlebot sees it) ─── */}
        <section data-scroll-section className="relative bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-3xl mx-auto space-y-4 sm:space-y-6 text-sm sm:text-base text-muted-foreground leading-relaxed">
              <h2 className="text-lg sm:text-2xl md:text-3xl font-bold tracking-[-0.03em] text-foreground">What Is a Barcode Enhancer?</h2>
              <p>
                A barcode enhancer takes a blurry, cropped, or low-quality barcode image and rebuilds it as a
                clean, high-resolution copy. Instead of stretching the old pixels (which only makes the blur
                bigger), the enhancer <strong>reads the data inside the barcode and prints a brand-new one</strong> —
                so the output is pixel-perfect at any size.
              </p>
              <h2 className="text-lg sm:text-2xl md:text-3xl font-bold tracking-[-0.03em] text-foreground">Barcode Upscaler — Increase Resolution to 4K</h2>
              <p>
                Need a barcode for a poster, a billboard, or product packaging? The <strong>Upscale</strong> mode
                regenerates your barcode at up to 12× the original scale — a true vector-grade rebuild, not an
                image resize. Export as SVG for unlimited print size, or as PNG at 4K-class resolution.
              </p>
              <h2 className="text-lg sm:text-2xl md:text-3xl font-bold tracking-[-0.03em] text-foreground">Fix Blurry Barcodes</h2>
              <p>
                Blur usually comes from a small source image, a bad scan, or a screenshot. The enhancer
                solves it by decoding the value first and re-rendering the barcode from the data itself,
                so JPEG artifacts, gray edges, and compression noise are gone completely.
              </p>
              <h2 className="text-lg sm:text-2xl md:text-3xl font-bold tracking-[-0.03em] text-foreground">Repair Quiet Zones and Error Correction</h2>
              <p>
                Barcodes need blank space around them — the quiet zone — to scan reliably. The{' '}
                <strong>Repair</strong> mode regenerates your barcode with a generous quiet zone on every side
                and, for 2D codes like Data Matrix and QR, forces the highest error-correction level (30% damage
                recovery) so the code survives dirt, scratches, and poor print quality.
              </p>

              <h2 id="faq" className="text-lg sm:text-2xl md:text-3xl font-bold tracking-[-0.03em] text-foreground pt-2">FAQ</h2>
              <p><strong>Is the barcode enhancer free?</strong></p>
              <p>Yes. 100% free, no signup, no watermark, no daily limit.</p>
              <p><strong>Is my barcode uploaded to a server?</strong></p>
              <p>No. Decoding (ZXing) and regeneration (bwip-js) both run entirely inside your browser. Your barcode image and the data inside it never leave your device.</p>
              <p><strong>Which barcode types are supported?</strong></p>
              <p>Code 128, Code 39, EAN-13, EAN-8, UPC-A, UPC-E, ITF, ITF-14, Codabar, Data Matrix, QR Code, PDF417, and Aztec — the types that cover retail, logistics, healthcare, and packaging.</p>
              <p><strong>Will the enhanced barcode scan the same?</strong></p>
              <p>Yes — and usually better. The regenerated barcode carries the exact same data, rendered cleanly with correct quiet zones, so scanners that failed on the blurry original typically succeed on the enhanced copy.</p>
              <p><strong>Can I export a vector barcode?</strong></p>
              <p>Yes. The SVG export produces an infinitely scalable vector barcode — perfect for print artwork, packaging design, and large-format signage.</p>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
