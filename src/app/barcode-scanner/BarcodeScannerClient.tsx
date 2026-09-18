'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import {
  Upload,
  ScanLine,
  Download,
  Trash2,
  Check,
  X,
  Loader2,
  Camera,
  Play,
  Square,
  Link2,
  Zap,
  Shield,
  Layers,
  ArrowRight,
  Barcode,
  ImageIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));
import ContentPageShell from '@/components/shared/ContentPageShell';

interface ScanResult {
  filename: string;
  format: string;
  text: string | null;
  status: 'success' | 'error' | 'pending';
}

const FEATURE_CARDS = [
  {
    icon: Zap,
    title: 'Super-Fast Decoding',
    desc: 'ZXing-powered engine reads 1D + 2D barcodes in milliseconds. Camera, upload, or URL — pick the fastest path.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Layers,
    title: 'Unlimited Bulk Scan',
    desc: 'Upload 100+ images at once. Paste dozens of URLs. Live camera with continuous scan. No caps, no signup.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Shield,
    title: '100% Private',
    desc: 'All decoding runs locally in your browser. No image leaves your device. Export to CSV when done.',
    color: 'from-amber-600 to-amber-500',
  },
];

const MAX_CAMERA_RESULTS = 100;

export default function BarcodeScannerClient() {
  const [results, setResults] = useState<ScanResult[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // Camera mode state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastScan, setLastScan] = useState<string | null>(null);

  // URL mode state
  const [urlInput, setUrlInput] = useState('');
  const [urlProcessing, setUrlProcessing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const readerRef = useRef<{ reset: () => void } | null>(null);
  const lastCameraTextRef = useRef<string | null>(null);
  const cameraScanCountRef = useRef(0);

  // Stop the camera reader & release streams on unmount
  useEffect(() => {
    return () => {
      try {
        readerRef.current?.reset();
      } catch {
        // ignore — already disposed
      }
      readerRef.current = null;
    };
  }, []);

  // ─── Image decode (file or fetched blob) ────────────────────────────────────
  const decodeImage = useCallback(async (file: File, label?: string): Promise<ScanResult> => {
    const result: ScanResult = {
      filename: label || file.name,
      format: 'Unknown',
      text: null,
      status: 'pending',
    };

    try {
      const { BrowserMultiFormatReader } = await import('@zxing/library');
      const reader = new BrowserMultiFormatReader();

      const img = new Image();
      const url = URL.createObjectURL(file);
      img.src = url;

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
      });

      const decoded = await reader.decodeFromImageElement(img);
      URL.revokeObjectURL(url);

      result.format = String(decoded.getBarcodeFormat?.() || 'Unknown');
      result.text = decoded.getText();
      result.status = 'success';
    } catch {
      result.status = 'error';
      result.text = null;
    }

    return result;
  }, []);

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (fileArray.length === 0) return;

    setIsProcessing(true);
    const pending: ScanResult[] = fileArray.map((f) => ({
      filename: f.name,
      format: '...',
      text: null,
      status: 'pending' as const,
    }));
    setResults((prev) => [...pending, ...prev]);

    for (let i = 0; i < fileArray.length; i++) {
      const result = await decodeImage(fileArray[i]);
      setResults((prev) => {
        const updated = [...prev];
        const pendingIdx = updated.length - (pending.length - i);
        if (pendingIdx >= 0 && updated[pendingIdx]?.status === 'pending') {
          updated[pendingIdx] = result;
        }
        return updated;
      });
    }
    setIsProcessing(false);
  }, [decodeImage]);

  // ─── Paste URL mode ─────────────────────────────────────────────────────────
  const handleUrls = useCallback(async () => {
    const urls = urlInput
      .split(/\r?\n/)
      .map((u) => u.trim())
      .filter((u) => u.length > 0);
    if (urls.length === 0) return;

    setUrlProcessing(true);
    const pending: ScanResult[] = urls.map((u) => ({
      filename: u.length > 60 ? u.slice(0, 57) + '...' : u,
      format: '...',
      text: null,
      status: 'pending' as const,
    }));
    setResults((prev) => [...pending, ...prev]);

    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];
      const result: ScanResult = {
        filename: url.length > 60 ? url.slice(0, 57) + '...' : url,
        format: 'Unknown',
        text: null,
        status: 'pending',
      };

      try {
        const res = await fetch(url, { mode: 'cors' });
        if (!res.ok) throw new Error('Fetch failed');
        const blob = await res.blob();
        if (!blob.type.startsWith('image/')) {
          throw new Error('Not an image');
        }
        const file = new File([blob], 'url-image', { type: blob.type });
        const decoded = await decodeImage(file, result.filename);
        result.format = decoded.format;
        result.text = decoded.text;
        result.status = decoded.status;
      } catch {
        result.status = 'error';
        result.text = null;
      }

      setResults((prev) => {
        const updated = [...prev];
        const pendingIdx = updated.length - (pending.length - i);
        if (pendingIdx >= 0 && updated[pendingIdx]?.status === 'pending') {
          updated[pendingIdx] = result;
        }
        return updated;
      });
    }
    setUrlProcessing(false);
  }, [urlInput, decodeImage]);

  // ─── Camera mode ───────────────────────────────────────────────────────────
  const startCamera = useCallback(async () => {
    setCameraError(null);
    setCameraStarting(true);
    try {
      const { BrowserMultiFormatReader } = await import('@zxing/library');
      const reader = new BrowserMultiFormatReader();
      readerRef.current = reader;
      lastCameraTextRef.current = null;
      cameraScanCountRef.current = 0;

      await reader.decodeFromVideoDevice(
        null,
        videoRef.current as HTMLVideoElement,
        (result: unknown, err: unknown) => {
          // Callback signature is (result, error). Success has a result.
          if (result && typeof result === 'object') {
            const r = result as {
              getText?: () => string;
              getBarcodeFormat?: () => unknown;
            };
            const text = r.getText?.() ?? null;
            const fmt = String(r.getBarcodeFormat?.() ?? 'Unknown');
            if (text && text !== lastCameraTextRef.current) {
              lastCameraTextRef.current = text;
              cameraScanCountRef.current += 1;
              setLastScan(text);
              setResults((prev) => {
                const entry: ScanResult = {
                  filename: `Camera Scan #${cameraScanCountRef.current}`,
                  format: fmt,
                  text,
                  status: 'success',
                };
                // Cap to MAX_CAMERA_RESULTS to prevent runaway memory
                const next = [entry, ...prev];
                return next.length > MAX_CAMERA_RESULTS
                  ? next.slice(0, MAX_CAMERA_RESULTS)
                  : next;
              });
            }
          }
          // Errors are expected intermittently (no barcode in frame) — ignore.
          void err;
        },
      );
      setCameraActive(true);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Camera access failed';
      setCameraError(
        /denied|permission/i.test(msg)
          ? 'Camera permission denied. Please allow camera access in your browser settings.'
          : `Camera error: ${msg}`,
      );
      setCameraActive(false);
    } finally {
      setCameraStarting(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    try {
      readerRef.current?.reset();
    } catch {
      // ignore
    }
    readerRef.current = null;
    setCameraActive(false);
    setLastScan(null);
    // Stop the video element's tracks as a safety net
    const video = videoRef.current;
    if (video?.srcObject) {
      const stream = video.srcObject as MediaStream | null;
      stream?.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const exportCSV = useCallback(() => {
    const headers = ['Filename', 'Format', 'Decoded Data', 'Status'];
    const rows = results.map((r) =>
      [r.filename, r.format, r.text || '', r.status]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(','),
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `barcode-scan-results-${Date.now()}.csv`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  }, [results]);

  const clearResults = useCallback(() => {
    setResults([]);
    setLastScan(null);
  }, []);

  const successCount = results.filter((r) => r.status === 'success').length;
  const errorCount = results.filter((r) => r.status === 'error').length;

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (primary gradient)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          {/* Decorative grid */}
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.25) 1px, transparent 0)',
              backgroundSize: '24px 24px',
            }}
            aria-hidden="true"
          />
          <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16 text-center">
            <Badge
              variant="secondary"
              className="mb-3 sm:mb-4 text-[10px] sm:text-xs bg-white/10 text-white border-white/20 backdrop-blur-sm"
            >
              <ScanLine className="h-3 w-3 mr-1.5" aria-hidden="true" />
              Free · 1D + 2D · No Signup
            </Badge>
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">
              Free Barcode Scanner
            </h1>
            <p className="text-xs sm:text-sm text-white/75 max-w-2xl mx-auto leading-relaxed">
              Scan barcodes with your camera, upload images in bulk, or paste image URLs.
              Decode Code128, EAN-13, UPC-A, Data Matrix, PDF417, QR, Aztec and more.
              Super-fast, unlimited, 100% browser-based.
            </p>

            {/* Quick stats */}
            <div className="mt-5 sm:mt-6 flex flex-wrap justify-center gap-2 sm:gap-3">
              <div className="flex items-center gap-1.5 rounded-full px-3 py-1.5 bg-white/10 border border-white/15">
                <Camera className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                <span className="text-[10px] sm:text-xs font-semibold text-white">Live Camera</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-full px-3 py-1.5 bg-white/10 border border-white/15">
                <Upload className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                <span className="text-[10px] sm:text-xs font-semibold text-white">100+ Bulk Upload</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-full px-3 py-1.5 bg-white/10 border border-white/15">
                <Link2 className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                <span className="text-[10px] sm:text-xs font-semibold text-white">Paste URL</span>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 2: SCANNER (3 modes via Tabs)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background flex-1">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
            <Tabs defaultValue="camera" className="w-full">
              <TabsList className="w-full grid grid-cols-3 h-auto p-1 gap-1">
                <TabsTrigger value="camera" className="flex flex-col sm:flex-row items-center gap-1 py-2 text-xs sm:text-sm">
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>Camera</span>
                </TabsTrigger>
                <TabsTrigger value="upload" className="flex flex-col sm:flex-row items-center gap-1 py-2 text-xs sm:text-sm">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Upload</span>
                </TabsTrigger>
                <TabsTrigger value="url" className="flex flex-col sm:flex-row items-center gap-1 py-2 text-xs sm:text-sm">
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                  <span>Paste URL</span>
                </TabsTrigger>
              </TabsList>

              {/* ─── Camera Tab ─── */}
              <TabsContent value="camera" className="mt-4 sm:mt-6">
                <Card className="overflow-hidden border-border/60">
                  <CardContent className="p-0">
                    {/* Video viewport */}
                    <div className="relative aspect-video bg-slate-900 flex items-center justify-center overflow-hidden">
                      <video
                        ref={videoRef}
                        className="w-full h-full object-cover"
                        playsInline
                        muted
                        autoPlay
                      />
                      {/* Scanning frame overlay */}
                      {cameraActive && (
                        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                          <div className="relative w-2/3 max-w-sm aspect-square">
                            <div className="absolute inset-0 rounded-xl border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.4)]" />
                            {/* Corner accents */}
                            <div className="absolute -top-px -left-px h-6 w-6 border-t-4 border-l-4 border-primary rounded-tl-xl" />
                            <div className="absolute -top-px -right-px h-6 w-6 border-t-4 border-r-4 border-primary rounded-tr-xl" />
                            <div className="absolute -bottom-px -left-px h-6 w-6 border-b-4 border-l-4 border-primary rounded-bl-xl" />
                            <div className="absolute -bottom-px -right-px h-6 w-6 border-b-4 border-r-4 border-primary rounded-br-xl" />
                            {/* Scan line */}
                            <div
                              className="absolute left-0 right-0 h-0.5 bg-primary/80 shadow-[0_0_8px_var(--primary)] animate-pulse"
                              style={{ top: '50%' }}
                              aria-hidden="true"
                            />
                          </div>
                        </div>
                      )}

                      {/* Idle placeholder */}
                      {!cameraActive && !cameraStarting && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center p-6">
                          <Camera className="h-10 w-10 text-white/60" aria-hidden="true" />
                          <p className="text-sm font-semibold text-white/80">
                            Tap start to begin live scanning
                          </p>
                          <p className="text-[11px] text-white/50 max-w-xs">
                            Point your camera at any 1D or 2D barcode. Results appear instantly below.
                          </p>
                        </div>
                      )}

                      {/* Starting overlay */}
                      {cameraStarting && (
                        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80">
                          <div className="flex items-center gap-2 text-white text-sm font-semibold">
                            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                            Starting camera…
                          </div>
                        </div>
                      )}

                      {/* Live badge */}
                      {cameraActive && (
                        <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full px-2.5 py-1 bg-black/60 backdrop-blur-sm border border-white/10">
                          <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                          <span className="text-[10px] font-bold text-white tracking-wide">LIVE</span>
                        </div>
                      )}
                    </div>

                    {/* Controls */}
                    <div className="p-4 sm:p-5 border-t border-border/60 space-y-3">
                      {cameraError && (
                        <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900">
                          <X className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                          <p className="text-xs text-rose-700 dark:text-rose-300">{cameraError}</p>
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 sm:items-center sm:justify-between">
                        <div className="flex gap-2">
                          {!cameraActive ? (
                            <Button
                              onClick={startCamera}
                              disabled={cameraStarting}
                              className="gap-1.5 bg-primary-gradient-from text-primary-foreground hover:opacity-90"
                            >
                              {cameraStarting ? (
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              ) : (
                                <Play className="h-4 w-4" aria-hidden="true" />
                              )}
                              {cameraStarting ? 'Starting…' : 'Start Camera'}
                            </Button>
                          ) : (
                            <Button
                              onClick={stopCamera}
                              variant="destructive"
                              className="gap-1.5"
                            >
                              <Square className="h-4 w-4" aria-hidden="true" />
                              Stop Camera
                            </Button>
                          )}
                        </div>

                        {/* Last scan pill */}
                        {lastScan && (
                          <div className="flex items-center gap-2 rounded-lg px-3 py-1.5 bg-primary/10 border border-primary/20 max-w-full">
                            <Check className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
                            <span className="text-[11px] font-mono text-primary truncate max-w-[200px] sm:max-w-sm">
                              {lastScan}
                            </span>
                          </div>
                        )}
                      </div>

                      <p className="text-[11px] text-muted-foreground">
                        Continuous scanning · deduplicates identical barcodes · keeps last {MAX_CAMERA_RESULTS} results.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ─── Upload Tab ─── */}
              <TabsContent value="upload" className="mt-4 sm:mt-6">
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={`rounded-xl border-2 border-dashed p-6 sm:p-10 text-center cursor-pointer transition-all ${
                    dragOver
                      ? 'border-primary bg-primary/5 scale-[1.01]'
                      : 'border-border/60 hover:border-primary/50 hover:bg-primary/[0.03]'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => e.target.files && handleFiles(e.target.files)}
                  />
                  <div className="mx-auto mb-3 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-primary/10">
                    <Upload className="h-6 w-6 sm:h-7 sm:w-7 text-primary" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-foreground mb-1">
                    {isProcessing ? 'Processing images…' : 'Drop barcode images here or click to upload'}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    PNG, JPG, WebP, GIF, BMP · 100+ bulk upload supported · 100% browser-based
                  </p>
                </div>
              </TabsContent>

              {/* ─── Paste URL Tab ─── */}
              <TabsContent value="url" className="mt-4 sm:mt-6">
                <Card className="border-border/60">
                  <CardContent className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-center gap-2">
                      <Link2 className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                      <h3 className="text-sm font-semibold text-foreground">Paste image URLs</h3>
                    </div>
                    <Textarea
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder={'https://example.com/barcode.png\nhttps://example.com/qr.jpg\n(one URL per line)'}
                      rows={6}
                      className="font-mono text-xs sm:text-sm resize-y custom-scrollbar"
                    />
                    <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
                      <p className="text-[11px] text-muted-foreground">
                        One URL per line · images fetched &amp; decoded locally · CORS-enabled hosts only
                      </p>
                      <Button
                        onClick={handleUrls}
                        disabled={urlProcessing || urlInput.trim().length === 0}
                        className="gap-1.5 bg-primary-gradient-from text-primary-foreground hover:opacity-90 sm:w-auto"
                      >
                        {urlProcessing ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <ScanLine className="h-4 w-4" aria-hidden="true" />
                        )}
                        {urlProcessing ? 'Scanning…' : 'Scan URLs'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            {/* ═══════════════════════════════════════════════════════════════════
                SECTION 3: RESULTS
                ═══════════════════════════════════════════════════════════════════ */}
            {results.length > 0 && (
              <div className="mt-6 sm:mt-8">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-semibold text-foreground">{results.length} scanned</span>
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <Check className="h-3 w-3" aria-hidden="true" /> {successCount} decoded
                    </span>
                    {errorCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                        <X className="h-3 w-3" aria-hidden="true" /> {errorCount} failed
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={exportCSV} className="gap-1.5 border-primary/30 text-primary hover:bg-primary/5">
                      <Download className="h-3.5 w-3.5" /> CSV
                    </Button>
                    <Button size="sm" variant="ghost" onClick={clearResults} className="gap-1.5">
                      <Trash2 className="h-3.5 w-3.5" /> Clear
                    </Button>
                  </div>
                </div>

                <div className="space-y-2 max-h-[460px] overflow-y-auto custom-scrollbar pr-1">
                  {results.map((r, i) => (
                    <Card
                      key={i}
                      className={
                        r.status === 'success'
                          ? 'border-emerald-300/40 dark:border-emerald-800/40'
                          : r.status === 'error'
                            ? 'border-rose-300/40 dark:border-rose-800/40'
                            : 'border-border/60'
                      }
                    >
                      <CardContent className="p-3 flex items-center gap-3">
                        <div className="shrink-0">
                          {r.status === 'pending' ? (
                            <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                              <Loader2 className="h-4 w-4 text-muted-foreground animate-spin" aria-hidden="true" />
                            </div>
                          ) : r.status === 'success' ? (
                            <div className="h-8 w-8 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center">
                              <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                            </div>
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-rose-100 dark:bg-rose-950 flex items-center justify-center">
                              <X className="h-4 w-4 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            {r.status === 'success' ? (
                              <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                            ) : r.status === 'error' ? (
                              <X className="h-3 w-3 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
                            ) : (
                              <ImageIcon className="h-3 w-3 text-muted-foreground shrink-0" aria-hidden="true" />
                            )}
                            <span className="text-[11px] sm:text-xs font-mono text-foreground truncate">{r.filename}</span>
                            {r.format && r.format !== '...' && r.format !== 'Unknown' && (
                              <Badge
                                variant="secondary"
                                className="text-[8px] sm:text-[9px] bg-primary/10 text-primary border border-primary/20"
                              >
                                {r.format}
                              </Badge>
                            )}
                          </div>
                          {r.text && (
                            <p className="mt-1 text-[10px] sm:text-[11px] font-mono text-foreground/80 break-all line-clamp-2">
                              {r.text}
                            </p>
                          )}
                          {r.status === 'error' && (
                            <p className="mt-1 text-[10px] text-muted-foreground/70">
                              No barcode found or image unreadable
                            </p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* ═══════════════════════════════════════════════════════════════════
                SECTION 4: FEATURES
                ═══════════════════════════════════════════════════════════════════ */}
            <div className="mt-8 sm:mt-10">
              <div className="text-center mb-4 sm:mb-6">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Why Our Scanner
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Advanced, Super-Fast, Unlimited
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                {FEATURE_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <Card key={card.title} className="border-border/60 hover:border-primary/30 hover:shadow-md transition-all">
                      <CardContent className="p-4 sm:p-5 text-center">
                        <div
                          className={`mx-auto mb-3 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-gradient-to-br ${card.color} text-white shadow-lg`}
                        >
                          <Icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                        </div>
                        <h4 className="text-sm font-bold text-foreground mb-1">{card.title}</h4>
                        <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
                          {card.desc}
                        </p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════════════
                SECTION 5: CTA → Barcode Generator
                ═══════════════════════════════════════════════════════════════════ */}
            <div className="mt-8 sm:mt-10">
              <a
                href="/barcode-generator/"
                className="group block rounded-xl border border-border/60 bg-gradient-to-br from-primary-gradient-from/5 via-primary-gradient-via/5 to-primary-gradient-to/5 dark:from-primary-gradient-from/10 dark:via-primary-gradient-via/10 dark:to-primary-gradient-to/10 p-5 sm:p-6 hover:border-primary/40 transition-all"
              >
                <div className="flex items-center gap-4 sm:gap-5">
                  <div className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to text-white shadow-lg">
                    <Barcode className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-foreground">
                      Need to generate barcodes instead?
                    </h3>
                    <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">
                      Try our free Barcode Generator — 100+ types, PNG &amp; SVG, no watermark.
                    </p>
                  </div>
                  <ArrowRight className="h-5 w-5 text-primary shrink-0 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                </div>
              </a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
