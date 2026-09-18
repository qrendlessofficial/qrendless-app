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
  Keyboard,
  Volume2,
  VolumeX,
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
  count?: number;
}

const MAX_CAMERA_RESULTS = 100;
const SCAN_COOLDOWN_MS = 800;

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
  const [soundEnabled, setSoundEnabled] = useState(false); // beep OFF by default — user can toggle on

  // Keyboard scanner state
  const [keyboardListening, setKeyboardListening] = useState(false);
  const [keyboardBuffer, setKeyboardBuffer] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const readerRef = useRef<{ reset: () => void } | null>(null);
  const lastCameraTextRef = useRef<string | null>(null);
  const lastCameraTimeRef = useRef<number>(0);
  const cameraScanCountRef = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const keyboardInputRef = useRef<HTMLInputElement>(null);
  const keyboardBufferRef = useRef<string>('');
  const keyboardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keyboardScanCountRef = useRef(0);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      try {
        readerRef.current?.reset();
      } catch {
        // ignore — already disposed
      }
      readerRef.current = null;
      try {
        if (audioContextRef.current) {
          void audioContextRef.current.close();
        }
      } catch {
        // ignore
      }
      audioContextRef.current = null;
      if (keyboardTimerRef.current) clearTimeout(keyboardTimerRef.current);
    };
  }, []);

  // ─── Beep (Web Audio API) ──────────────────────────────────────────────────
  const playBeep = useCallback(() => {
    try {
      if (!audioContextRef.current) {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AC) return;
        audioContextRef.current = new AC();
      }
      const ctx = audioContextRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now); // A5 — crisp retail beep
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.25, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.2);
    } catch {
      // AudioContext unavailable
    }
  }, []);

  // ─── Add or increment a scan result (retail deduplication) ──────────────────
  const addScanResult = useCallback(
    (entry: { filename: string; format: string; text: string; status: 'success' }) => {
      setResults((prev) => {
        // Find existing entry with the same decoded text (retail duplicate counting)
        const idx = prev.findIndex(
          (r) => r.text === entry.text && r.status === 'success',
        );
        if (idx >= 0) {
          const existing = prev[idx];
          const updated = [...prev];
          updated.splice(idx, 1);
          updated.unshift({
            ...existing,
            count: (existing.count || 1) + 1,
            format: entry.format || existing.format,
            filename: entry.filename,
          });
          return updated.slice(0, MAX_CAMERA_RESULTS);
        }
        return [{ ...entry, count: 1 }, ...prev].slice(0, MAX_CAMERA_RESULTS);
      });
      setLastScan(entry.text);
      if (soundEnabled) playBeep();
    },
    [playBeep, soundEnabled],
  );

  // ─── Image decode (file or fetched blob) ────────────────────────────────────
  const decodeImage = useCallback(
    async (file: File, label?: string): Promise<ScanResult> => {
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
    },
    [],
  );

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const fileArray = Array.from(files).filter((f) => f.type.startsWith('image/'));
      if (fileArray.length === 0) return;

      setIsProcessing(true);
      // Process files one by one — add each result as it completes (no fragile index math)
      for (let i = 0; i < fileArray.length; i++) {
        const result = await decodeImage(fileArray[i]);
        if (result.status === 'success' && result.text) {
          addScanResult({ filename: result.filename, format: result.format, text: result.text, status: 'success' });
        } else {
          setResults((prev) => [{ ...result, count: 1 }, ...prev].slice(0, MAX_CAMERA_RESULTS));
        }
      }
      setIsProcessing(false);
    },
    [decodeImage, addScanResult],
  );

  // ─── Paste URL mode ─────────────────────────────────────────────────────────
  const handleUrls = useCallback(async () => {
    const urls = urlInput
      .split(/\r?\n/)
      .map((u) => u.trim())
      .filter((u) => u.length > 0);
    if (urls.length === 0) return;

    setUrlProcessing(true);

    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];
      const label = url.length > 60 ? url.slice(0, 57) + '…' : url;
      const result: ScanResult = {
        filename: label,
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
        const decoded = await decodeImage(file, label);
        result.format = decoded.format;
        result.text = decoded.text;
        result.status = decoded.status;
      } catch {
        result.status = 'error';
        result.text = null;
      }

      if (result.status === 'success' && result.text) {
        addScanResult({ filename: label, format: result.format, text: result.text, status: 'success' });
      } else {
        setResults((prev) => [{ ...result, count: 1 }, ...prev].slice(0, MAX_CAMERA_RESULTS));
      }
    }
    setUrlProcessing(false);
  }, [urlInput, decodeImage, addScanResult]);

  // ─── Camera mode (continuous scanning with retail dedup + beep) ──────────────
  const startCamera = useCallback(async () => {
    setCameraError(null);
    setCameraStarting(true);
    // Initialize AudioContext on user gesture (browser autoplay policy)
    if (!audioContextRef.current) {
      try {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AC) audioContextRef.current = new AC();
      } catch {
        // ignore
      }
    }
    try {
      const { BrowserMultiFormatReader } = await import('@zxing/library');
      const reader = new BrowserMultiFormatReader();
      readerRef.current = reader;
      lastCameraTextRef.current = null;
      lastCameraTimeRef.current = 0;
      cameraScanCountRef.current = 0;

      await reader.decodeFromVideoDevice(
        null,
        videoRef.current as HTMLVideoElement,
        (result: unknown, err: unknown) => {
          if (result && typeof result === 'object') {
            const r = result as {
              getText?: () => string;
              getBarcodeFormat?: () => unknown;
            };
            const text = r.getText?.() ?? null;
            const fmt = String(r.getBarcodeFormat?.() ?? 'Unknown');
            if (!text) return;

            const now = Date.now();
            // Cooldown: skip if same barcode was just scanned (still in frame)
            const isCooldown =
              text === lastCameraTextRef.current &&
              now - lastCameraTimeRef.current < SCAN_COOLDOWN_MS;
            if (isCooldown) return;

            lastCameraTextRef.current = text;
            lastCameraTimeRef.current = now;
            cameraScanCountRef.current += 1;
            addScanResult({
              filename: `Camera #${cameraScanCountRef.current}`,
              format: fmt,
              text,
              status: 'success',
            });
          }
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
  }, [addScanResult]);

  const stopCamera = useCallback(() => {
    try {
      readerRef.current?.reset();
    } catch {
      // ignore
    }
    readerRef.current = null;
    setCameraActive(false);
    setLastScan(null);
    lastCameraTextRef.current = null;
    lastCameraTimeRef.current = 0;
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

  // ─── Keyboard scanner mode ─────────────────────────────────────────────────
  const handleKeyboardScan = useCallback(
    (text: string) => {
      keyboardScanCountRef.current += 1;
      addScanResult({
        filename: `Keyboard #${keyboardScanCountRef.current}`,
        format: 'Keyboard Input',
        text,
        status: 'success',
      });
    },
    [addScanResult],
  );

  // Focus invisible input when the Keyboard tab becomes active
  useEffect(() => {
    if (keyboardListening) {
      const t = setTimeout(() => keyboardInputRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
    keyboardBufferRef.current = '';
    setKeyboardBuffer('');
    if (keyboardTimerRef.current) {
      clearTimeout(keyboardTimerRef.current);
      keyboardTimerRef.current = null;
    }
  }, [keyboardListening]);

  const handleKeyboardInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      keyboardBufferRef.current = e.target.value;
      setKeyboardBuffer(e.target.value);
      if (keyboardTimerRef.current) clearTimeout(keyboardTimerRef.current);
      // Auto-flush buffer if no input for 1.5s (scanner died mid-scan)
      keyboardTimerRef.current = setTimeout(() => {
        keyboardBufferRef.current = '';
        setKeyboardBuffer('');
      }, 1500);
    },
    [],
  );

  const handleKeyboardKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const v = keyboardBufferRef.current.trim();
        if (v) handleKeyboardScan(v);
        keyboardBufferRef.current = '';
        setKeyboardBuffer('');
        if (keyboardTimerRef.current) {
          clearTimeout(keyboardTimerRef.current);
          keyboardTimerRef.current = null;
        }
      }
    },
    [handleKeyboardScan],
  );

  const exportCSV = useCallback(() => {
    const headers = ['Filename', 'Format', 'Decoded Data', 'Count', 'Status'];
    const rows = results.map((r) =>
      [r.filename, r.format, r.text || '', String(r.count || 1), r.status]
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
  const totalCount = results.reduce((sum, r) => sum + (r.count || 1), 0);

  return (
    <ContentPageShell>
      <>
        {/* ═══════════════════════════════════════════════════════════════════
            FULL-SCREEN NO-SCROLL WRAPPER (fits viewport — footer is a sibling, revealed on scroll)
            ═══════════════════════════════════════════════════════════════════ */}
        <div className="flex flex-col h-full">
          {/* ═══════════════════════════════════════════════════════════════════
              COMPACT HERO (primary gradient, just badge + title)
              ═══════════════════════════════════════════════════════════════════ */}
          <section className="relative shrink-0 overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
            <div
              className="absolute inset-0 opacity-20 pointer-events-none"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.25) 1px, transparent 0)',
                backgroundSize: '24px 24px',
              }}
              aria-hidden="true"
            />
            <div className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3.5">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 border border-white/20">
                  <ScanLine className="h-5 w-5 sm:h-6 sm:w-6 text-white" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <Badge
                    variant="secondary"
                    className="mb-0.5 text-[9px] sm:text-[10px] bg-white/10 text-white border-white/20"
                  >
                    Free · 1D + 2D · No Signup
                  </Badge>
                  <h1 className="text-base sm:text-xl lg:text-2xl font-extrabold tracking-tight text-white leading-tight truncate">
                    Free Barcode Scanner
                  </h1>
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-2 shrink-0">
                {cameraActive && (
                  <div className="flex items-center gap-1.5 rounded-full px-2.5 py-1 bg-emerald-500/90 border border-emerald-300/30 backdrop-blur-sm">
                    <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                    <span className="text-[10px] font-bold text-white tracking-wide">
                      ● READY TO SCAN
                    </span>
                  </div>
                )}
                <button
                  onClick={() => setSoundEnabled(v => !v)}
                  className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 border transition-all ${
                    soundEnabled
                      ? 'bg-emerald-500/90 border-emerald-300/30'
                      : 'bg-white/10 border-white/15'
                  }`}
                  title={soundEnabled ? 'Sound ON — click to mute' : 'Sound OFF — click to enable beep'}
                >
                  {soundEnabled
                    ? <Volume2 className="h-3 w-3 text-white" aria-hidden="true" />
                    : <VolumeX className="h-3 w-3 text-white/60" aria-hidden="true" />}
                  <span className="text-[10px] font-semibold text-white">{soundEnabled ? 'Sound ON' : 'Sound OFF'}</span>
                </button>
              </div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════════════════════════════
              SCANNER + RESULTS SPLIT VIEW (fits viewport, no page scroll)
              Desktop: scanner (45%) | results (55%)
              Mobile:  scanner (48vh) on top / results below
              ═══════════════════════════════════════════════════════════════════ */}
          <main className="flex-1 min-h-0 flex flex-col md:flex-row gap-2 sm:gap-3 p-2 sm:p-3 md:p-4 overflow-hidden">
            {/* ─── LEFT/TOP: Scanner area ─── */}
            <div className="md:w-[45%] md:shrink-0 h-[48vh] md:h-auto md:min-h-0 flex flex-col min-h-0">
              <Tabs
                defaultValue="upload"
                onValueChange={(v) => setKeyboardListening(v === 'keyboard')}
                className="flex-1 min-h-0 flex flex-col gap-2"
              >
                <TabsList className="grid grid-cols-4 h-auto w-full p-1 shrink-0">
                  <TabsTrigger
                    value="upload"
                    className="flex flex-col sm:flex-row items-center gap-1 py-2 text-[10px] sm:text-xs"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    <span>Upload</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="camera"
                    className="flex flex-col sm:flex-row items-center gap-1 py-2 text-[10px] sm:text-xs"
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    <span>Camera</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="url"
                    className="flex flex-col sm:flex-row items-center gap-1 py-2 text-[10px] sm:text-xs"
                  >
                    <Link2 className="h-4 w-4" aria-hidden="true" />
                    <span>Paste URL</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="keyboard"
                    className="flex flex-col sm:flex-row items-center gap-1 py-2 text-[10px] sm:text-xs"
                  >
                    <Keyboard className="h-4 w-4" aria-hidden="true" />
                    <span>Keyboard</span>
                  </TabsTrigger>
                </TabsList>

                {/* ─── Upload Tab (default) ─── */}
                <TabsContent value="upload" className="flex-1 min-h-0 overflow-hidden">
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                    className={`h-full flex flex-col items-center justify-center text-center cursor-pointer rounded-xl border-2 border-dashed p-4 transition-all ${
                      dragOver
                        ? 'border-primary bg-primary/10 scale-[1.01]'
                        : 'border-primary/40 bg-primary/5 hover:border-primary hover:bg-primary/10'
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
                      {isProcessing ? (
                        <Loader2
                          className="h-6 w-6 sm:h-7 sm:w-7 text-primary animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Upload className="h-6 w-6 sm:h-7 sm:w-7 text-primary" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-sm font-semibold text-foreground mb-1">
                      {isProcessing ? 'Processing images…' : 'Drop barcode images or click to upload'}
                    </p>
                    <p className="text-[11px] text-muted-foreground max-w-xs">
                      PNG · JPG · WebP · GIF · BMP · 100+ bulk upload supported
                    </p>
                  </div>
                </TabsContent>

                {/* ─── Camera Tab ─── */}
                <TabsContent value="camera" className="flex-1 min-h-0 overflow-hidden">
                  <Card className="h-full overflow-hidden border-border/60 flex flex-col">
                    <CardContent className="p-0 flex-1 min-h-0 flex flex-col">
                      {/* Video viewport */}
                      <div className="relative flex-1 min-h-0 bg-slate-900 flex items-center justify-center overflow-hidden">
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
                            <div className="relative w-2/3 max-w-xs aspect-square">
                              <div className="absolute inset-0 rounded-xl border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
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
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center p-4">
                            <Camera className="h-8 w-8 text-white/60" aria-hidden="true" />
                            <p className="text-sm font-semibold text-white/80">
                              Tap start to begin live scanning
                            </p>
                            <p className="text-[11px] text-white/50 max-w-xs">
                              Point at any 1D or 2D barcode — results appear instantly with a beep.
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

                        {/* LIVE badge */}
                        {cameraActive && (
                          <div className="absolute top-2 left-2 flex items-center gap-1.5 rounded-full px-2 py-1 bg-black/60 backdrop-blur-sm border border-white/10">
                            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                            <span className="text-[9px] font-bold text-white tracking-wide">LIVE</span>
                          </div>
                        )}

                        {/* Ready-to-scan indicator */}
                        {cameraActive && (
                          <div className="absolute top-2 right-2 flex items-center gap-1.5 rounded-full px-2 py-1 bg-emerald-500/90 backdrop-blur-sm border border-emerald-300/30">
                            <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                            <span className="text-[9px] font-bold text-white tracking-wide">READY</span>
                          </div>
                        )}
                      </div>

                      {/* Controls */}
                      <div className="shrink-0 p-2 sm:p-3 border-t border-border/60 space-y-2">
                        {cameraError && (
                          <div className="flex items-start gap-2 p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900">
                            <X
                              className="h-3.5 w-3.5 text-rose-600 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <p className="text-[11px] text-rose-700 dark:text-rose-300">
                              {cameraError}
                            </p>
                          </div>
                        )}

                        <div className="flex items-center gap-2 justify-between">
                          {!cameraActive ? (
                            <Button
                              onClick={startCamera}
                              disabled={cameraStarting}
                              size="sm"
                              className="gap-1.5 bg-primary-gradient-from text-primary-foreground hover:opacity-90"
                            >
                              {cameraStarting ? (
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              ) : (
                                <Play className="h-4 w-4" aria-hidden="true" />
                              )}
                              {cameraStarting ? 'Starting…' : 'Start'}
                            </Button>
                          ) : (
                            <Button
                              onClick={stopCamera}
                              variant="destructive"
                              size="sm"
                              className="gap-1.5"
                            >
                              <Square className="h-4 w-4" aria-hidden="true" /> Stop
                            </Button>
                          )}
                          {lastScan && (
                            <div className="flex items-center gap-1.5 rounded-lg px-2 py-1 bg-primary/10 border border-primary/20 max-w-[60%]">
                              <Check className="h-3 w-3 text-primary shrink-0" aria-hidden="true" />
                              <span className="text-[10px] font-mono text-primary truncate">
                                {lastScan}
                              </span>
                            </div>
                          )}
                        </div>

                        <p className="text-[10px] text-muted-foreground">
                          Continuous scan · dedupes identical barcodes · beeps on each new scan ·
                          retail-ready.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ─── Paste URL Tab ─── */}
                <TabsContent value="url" className="flex-1 min-h-0 overflow-hidden">
                  <Card className="h-full flex flex-col border-border/60">
                    <CardContent className="p-3 sm:p-4 flex-1 min-h-0 flex flex-col gap-2">
                      <div className="flex items-center gap-2 shrink-0">
                        <Link2 className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                        <h3 className="text-sm font-semibold text-foreground">Paste image URLs</h3>
                      </div>
                      <Textarea
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        placeholder={
                          'https://example.com/barcode.png\nhttps://example.com/qr.jpg\n(one URL per line)'
                        }
                        className="flex-1 min-h-0 resize-none font-mono text-xs sm:text-sm custom-scrollbar"
                      />
                      <div className="flex items-center justify-between gap-2 shrink-0">
                        <p className="text-[10px] text-muted-foreground">
                          One URL per line · CORS-enabled hosts only
                        </p>
                        <Button
                          onClick={handleUrls}
                          disabled={urlProcessing || urlInput.trim().length === 0}
                          size="sm"
                          className="gap-1.5 bg-primary-gradient-from text-primary-foreground hover:opacity-90"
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

                {/* ─── Keyboard Scanner Tab (USB/Bluetooth HID scanners) ─── */}
                <TabsContent value="keyboard" className="flex-1 min-h-0 overflow-hidden">
                  <div
                    onClick={() => keyboardInputRef.current?.focus()}
                    className="h-full flex flex-col items-center justify-center text-center gap-3 rounded-xl border border-border/60 bg-card p-4 relative cursor-text"
                  >
                    {/* Listening badge */}
                    {keyboardListening && (
                      <div className="absolute top-3 right-3 flex items-center gap-1.5 rounded-full px-2.5 py-1 bg-emerald-500/15 border border-emerald-500/30 backdrop-blur-sm">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                          Listening…
                        </span>
                      </div>
                    )}
                    <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-primary/10">
                      <Keyboard className="h-6 w-6 sm:h-7 sm:w-7 text-primary" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground mb-1">
                        Point your scanner at a barcode
                      </p>
                      <p className="text-[11px] text-muted-foreground max-w-sm">
                        Works with any USB or Bluetooth HID scanner that emulates a keyboard. Just
                        pull the trigger — the captured text appears in results the moment your
                        scanner sends Enter.
                      </p>
                    </div>
                    {lastScan && keyboardListening && (
                      <div className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 bg-primary/10 border border-primary/20 max-w-full">
                        <Check className="h-3 w-3 text-primary shrink-0" aria-hidden="true" />
                        <span className="text-[11px] font-mono text-primary truncate">
                          {lastScan}
                        </span>
                      </div>
                    )}
                    {keyboardBuffer && (
                      <div className="text-[10px] text-muted-foreground font-mono max-w-full truncate">
                        buffer: {keyboardBuffer.slice(-32)}
                      </div>
                    )}
                    {/* Invisible input that captures keyboard scanner events */}
                    <input
                      ref={keyboardInputRef}
                      type="text"
                      aria-label="Keyboard scanner input"
                      autoComplete="off"
                      spellCheck={false}
                      value={keyboardBuffer}
                      onChange={handleKeyboardInputChange}
                      onKeyDown={handleKeyboardKeyDown}
                      className="sr-only"
                    />
                    <p className="text-[10px] text-muted-foreground/70 mt-1">
                      Click anywhere here to refocus if scanner input isn&apos;t captured.
                    </p>
                  </div>
                </TabsContent>
              </Tabs>
            </div>

            {/* ─── RIGHT/BOTTOM: Results list (internal scroll only) ─── */}
            <div className="flex-1 min-h-0 flex flex-col rounded-xl border border-border/60 bg-card overflow-hidden">
              {/* Stats + actions */}
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 p-2.5 sm:p-3 border-b border-border/60">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-foreground">{totalCount} scanned</span>
                  <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                    <Check className="h-3 w-3" aria-hidden="true" /> {successCount}
                  </span>
                  {errorCount > 0 && (
                    <span className="inline-flex items-center gap-0.5 text-rose-600 dark:text-rose-400">
                      <X className="h-3 w-3" aria-hidden="true" /> {errorCount}
                    </span>
                  )}
                  {results.length > 0 && results.length !== totalCount && (
                    <span className="text-[10px] text-muted-foreground">
                      · {results.length} unique
                    </span>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={exportCSV}
                    disabled={results.length === 0}
                    className="gap-1.5 border-primary/30 text-primary hover:bg-primary/5 h-7 px-2 text-[11px]"
                  >
                    <Download className="h-3 w-3" /> CSV
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={clearResults}
                    disabled={results.length === 0}
                    className="gap-1.5 h-7 px-2 text-[11px]"
                  >
                    <Trash2 className="h-3 w-3" /> Clear
                  </Button>
                </div>
              </div>

              {/* Scrollable results list */}
              <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-2 space-y-1.5">
                {results.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center gap-2 p-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted/60">
                      <ScanLine className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      No scans yet — pick a mode and start scanning.
                    </p>
                  </div>
                ) : (
                  results.map((r, i) => (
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
                      <CardContent className="p-2 flex items-start gap-2.5">
                        <div className="shrink-0 mt-0.5">
                          {r.status === 'pending' ? (
                            <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center">
                              <Loader2
                                className="h-3.5 w-3.5 text-muted-foreground animate-spin"
                                aria-hidden="true"
                              />
                            </div>
                          ) : r.status === 'success' ? (
                            <div className="h-7 w-7 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center">
                              <Check
                                className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                                aria-hidden="true"
                              />
                            </div>
                          ) : (
                            <div className="h-7 w-7 rounded-full bg-rose-100 dark:bg-rose-950 flex items-center justify-center">
                              <X
                                className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400"
                                aria-hidden="true"
                              />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] sm:text-[11px] font-mono text-foreground/80 truncate">
                              {r.filename}
                            </span>
                            {r.format &&
                              r.format !== '...' &&
                              r.format !== 'Unknown' && (
                                <Badge
                                  variant="secondary"
                                  className="text-[8px] bg-primary/10 text-primary border border-primary/20"
                                >
                                  {r.format}
                                </Badge>
                              )}
                            {(r.count || 1) > 1 && (
                              <Badge
                                variant="secondary"
                                className="text-[8px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-300/40 dark:border-emerald-800/40"
                              >
                                ×{r.count}
                              </Badge>
                            )}
                          </div>
                          {r.text && (
                            <p className="mt-0.5 text-[10px] sm:text-[11px] font-mono text-foreground/85 break-all line-clamp-2">
                              {r.text}
                            </p>
                          )}
                          {r.status === 'error' && (
                            <p className="mt-0.5 text-[10px] text-muted-foreground/70">
                              No barcode found or image unreadable
                            </p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>
          </main>
        </div>

        {/* PremiumFooter (outside the scroll area — revealed when user scrolls the main viewport) */}
        <PremiumFooter />
      </>
    </ContentPageShell>
  );
}
