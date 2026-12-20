'use client';
import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { setImageHandoff, useAdoptImageHandoff } from '@/lib/image-handoff';
import {
  Download, Zap, Shield, Gauge, Loader2, StopCircle, Trash2, Plus,
  FileArchive, TriangleAlert, Info, SlidersHorizontal, MousePointerClick, Layers,
} from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import {
  type ImgFormatId, IMG_FORMAT_BY_ID, ENCODABLE_FORMATS,
  decodeImageFile, decodeAnimation, encodeCanvas, smartCompressToTarget,
  fitCanvasToMaxSide, formatBytes, outputFileName, downloadBlob, yieldToUI,
  type DecodedAnimation, isWebpEncodeSupported,
} from '@/lib/image-codec';
import { imageSizeRejection } from '@/lib/image-size-guard';

// ─── Accept list: every decodable image container, MIME + extension ──────────
const ACCEPT =
  'image/jpeg,.jpg,.jpeg,.jfif,.pjp,.pjpeg,image/png,.png,.apng,image/webp,.webp,' +
  'image/gif,.gif,image/bmp,.bmp,.dib,image/tiff,.tif,.tiff,image/avif,.avif,' +
  'image/x-icon,.ico,.cur,image/svg+xml,.svg,image/heic,.heic,image/heif,.heif,.jxl';

const DROPZONE_FORMATS =
  'JPEG · PNG · WebP · GIF · BMP · TIFF · AVIF · SVG · ICO · HEIC · JXL — processed locally, never uploaded';

type ItemStatus = 'queued' | 'working' | 'done' | 'failed' | 'stopped';

type Item = {
  id: number;
  file: File;
  status: ItemStatus;
  thumbUrl: string;
  error?: string;
  note?: string;
  resultBlob?: Blob;
  resultUrl?: string;
  resultSize?: number;
  resultDims?: { w: number; h: number };
  downscaled?: boolean;
  targetMissed?: boolean;
};

type OutMode = 'original' | ImgFormatId;

const MAX_SIDE_OPTIONS = [
  { value: 0, label: 'Off — keep original size' },
  { value: 4096, label: '4096 px' },
  { value: 2560, label: '2560 px' },
  { value: 1920, label: '1920 px (Full HD)' },
  { value: 1280, label: '1280 px' },
  { value: 1024, label: '1024 px' },
  { value: 800, label: '800 px' },
  { value: 640, label: '640 px' },
  { value: 512, label: '512 px' },
  { value: 256, label: '256 px' },
];

/** Where "Keep original format" re-encodes each source format. */
function mapOriginalTarget(src: ImgFormatId, width: number, height: number): { target: ImgFormatId; note?: string } {
  switch (src) {
    case 'jpeg': return { target: 'jpeg' };
    case 'webp': return { target: 'webp' };
    case 'gif': return { target: 'gif' };
    case 'bmp': return { target: 'bmp' };
    case 'tiff': return { target: 'tiff' };
    case 'png': return { target: 'png', note: 'PNG is lossless — savings come from stripped metadata and resizing. Pick JPEG or WebP for much smaller files.' };
    case 'svg': return { target: 'png', note: 'SVG rasterized — compressed as PNG.' };
    case 'ico':
      if (Math.max(width, height) <= 256) return { target: 'ico' };
      return { target: 'png', note: 'ICO only holds images up to 256 px — re-encoded as PNG.' };
    case 'avif': return { target: 'avif', note: 'AVIF stays AVIF — re-encoded with the WASM encoder (slower on big photos).' };
    case 'heic': return { target: 'jpeg', note: 'Browsers cannot write HEIC — compressed as JPEG.' };
    case 'jxl': return { target: 'png', note: 'JPEG XL cannot be re-encoded — compressed as PNG.' };
    default: return { target: 'jpeg' };
  }
}

/** Best-effort target format from a result Blob's MIME (for file naming). */
function mimeToFormat(mime: string): ImgFormatId {
  switch (mime) {
    case 'image/jpeg': return 'jpeg';
    case 'image/png': return 'png';
    case 'image/webp': return 'webp';
    case 'image/gif': return 'gif';
    case 'image/bmp': return 'bmp';
    case 'image/tiff': return 'tiff';
    case 'image/x-icon': return 'ico';
    case 'image/svg+xml': return 'svg';
    case 'application/pdf': return 'pdf';
    default: return 'png';
  }
}

export default function ImageCompressorClient() {
  const [items, setItems] = useState<Item[]>([]);
  const [outMode, setOutMode] = useState<OutMode>('original');
  const [quality, setQuality] = useState(80);
  const [targetMode, setTargetMode] = useState(false);
  const [targetKb, setTargetKb] = useState(200);
  const [allowDownscale, setAllowDownscale] = useState(true);
  const [maxSide, setMaxSide] = useState(0);
  const [whiteBg, setWhiteBg] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, current: '' });
  const [zipBusy, setZipBusy] = useState(false);
  const [webpOk, setWebpOk] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const idRef = useRef(0);
  const stopRef = useRef(false);
  const objectUrlsRef = useRef<Set<string>>(new Set());
  const processingRef = useRef(false);
  const itemsRef = useRef<Item[]>([]);
  useEffect(() => { itemsRef.current = items; }, [items]);

  // Detect WebP encoder support once (Firefox cannot write WebP).
  useEffect(() => {
    let alive = true;
    void isWebpEncodeSupported().then((ok) => { if (alive) setWebpOk(ok); });
    return () => { alive = false; };
  }, []);

  const trackUrl = (url: string) => { objectUrlsRef.current.add(url); return url; };
  const releaseUrl = (url?: string | null) => {
    if (!url) return;
    URL.revokeObjectURL(url);
    objectUrlsRef.current.delete(url);
  };

  const addFiles = useCallback((incoming: File[]) => {
    const accepted: Item[] = [];
    for (const file of incoming) {
      if (!file) continue;
      const looksLikeImage = (file.type && file.type.startsWith('image/')) ||
        /\.(jpe?g|png|apng|gif|webp|bmp|dib|tiff?|avif|heic|heif|ico|cur|svg|jxl|jfif|pjp|pjpeg)$/i.test(file.name);
      if (!looksLikeImage) {
        accepted.push({
          id: ++idRef.current, file, status: 'failed',
          thumbUrl: '', error: `${file.name} is not an image file.`,
        });
        continue;
      }
      const rejection = imageSizeRejection(file.size, file.name);
      if (rejection) {
        accepted.push({
          id: ++idRef.current, file, status: 'failed',
          thumbUrl: '', error: `${file.name}: ${rejection}`,
        });
        continue;
      }
      accepted.push({
        id: ++idRef.current, file, status: 'queued',
        thumbUrl: trackUrl(URL.createObjectURL(file)),
      });
    }
    if (accepted.length === 0) return;
    setItems((prev) => [...prev, ...accepted]);
    const firstReal = accepted.find((i) => i.status === 'queued');
    if (firstReal) setImageHandoff(firstReal.file);
  }, []);

  // Dashboard carry-over: adopt a single carried file on a rail hop.
  useAdoptImageHandoff((file) => addFiles([file]));

  // Paste support — images from the clipboard land straight in the queue.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f);
      if (files.length > 0) {
        e.preventDefault();
        addFiles(files);
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [addFiles]);

  // Cleanup every object URL on unmount.
  useEffect(() => () => {
    for (const url of objectUrlsRef.current) URL.revokeObjectURL(url);
    objectUrlsRef.current.clear();
  }, []);

  const removeItem = useCallback((id: number) => {
    setItems((prev) => {
      const item = prev.find((i) => i.id === id);
      if (item) {
        releaseUrl(item.thumbUrl);
        releaseUrl(item.resultUrl);
      }
      return prev.filter((i) => i.id !== id);
    });
  }, []);

  const handleReset = useCallback(() => {
    stopRef.current = true;
    for (const url of objectUrlsRef.current) URL.revokeObjectURL(url);
    objectUrlsRef.current.clear();
    setItems([]);
    setProcessing(false);
    setProgress({ done: 0, total: 0, current: '' });
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0) addFiles(files);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [addFiles]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer?.files ?? []);
    if (files.length > 0) addFiles(files);
  }, [addFiles]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);

  // ── The processing pipeline ────────────────────────────────────────────────
  const runQueue = useCallback(async () => {
    if (processingRef.current) return; // already running — queued items join it
    processingRef.current = true;
    setProcessing(true);
    stopRef.current = false;
    const patch = (id: number, data: Partial<Item>) =>
      setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...data } : i)));
    try {
      for (;;) {
        if (stopRef.current) break;
        const next = itemsRef.current.find((i) => i.status === 'queued');
        if (!next) break;
        const remaining = itemsRef.current.filter((i) => i.status === 'queued').length;
        setProgress({ done: Math.max(0, remaining - 1), total: remaining, current: next.file.name });
        patch(next.id, { status: 'working', error: undefined, note: undefined });
        releaseUrl(next.resultUrl);
        try {
          // 1) Decode any supported input format.
          const decoded = await decodeImageFile(next.file);
          const notes: string[] = [];
          if (decoded.tiffPages && decoded.tiffPages > 1) {
            notes.push(`Multi-page TIFF — page 1 of ${decoded.tiffPages} used.`);
          }
          // 2) Resolve the output format.
          let target: ImgFormatId;
          if (outMode === 'original') {
            const mapped = mapOriginalTarget(decoded.format, decoded.width, decoded.height);
            target = mapped.target;
            if (mapped.note) notes.push(mapped.note);
          } else {
            target = outMode;
            if (!IMG_FORMAT_BY_ID[target]?.encodable) {
              throw new Error(`${IMG_FORMAT_BY_ID[target]?.label ?? target} cannot be written in the browser — pick JPEG, PNG, WebP, AVIF, GIF, BMP, TIFF, ICO, SVG or PDF.`);
            }
          }
          // 3) Optional resize.
          let canvas = fitCanvasToMaxSide(decoded.canvas, maxSide);
          if (maxSide > 0 && (canvas.width !== decoded.width || canvas.height !== decoded.height)) {
            notes.push(`Resized to ${canvas.width} × ${canvas.height} px.`);
          }
          // 4) Animated GIF/WebP source → animated GIF target.
          let animation: DecodedAnimation | null = null;
          if (target === 'gif' && (decoded.format === 'gif' || decoded.format === 'webp')) {
            const mime = IMG_FORMAT_BY_ID[decoded.format].mime;
            animation = await decodeAnimation(next.file, mime);
            if (animation && animation.frames.length > 1) {
              notes.push(`Animation preserved (${animation.frames.length} frames).`);
            }
          }
          // 5) Encode: smart target size or plain quality.
          let blob: Blob;
          let dims = { w: canvas.width, h: canvas.height };
          let downscaled = false;
          let targetMissed = false;
          if (targetMode && targetKb > 0) {
            if (animation && animation.frames.length > 1) {
              notes.push('Target size is not applied to animated GIFs — encoded at the chosen quality.');
              blob = await encodeCanvas(canvas, target, { quality: quality / 100, animation });
            } else {
              const res = await smartCompressToTarget(canvas, target, targetKb * 1024, { allowDownscale });
              blob = res.blob;
              canvas = res.canvas;
              dims = { w: res.width, h: res.height };
              downscaled = res.downscaled;
              targetMissed = res.targetMissed;
              if (res.downscaled) notes.push(`Downscaled to ${res.width} × ${res.height} px to reach the target.`);
              if (res.targetMissed) notes.push('Target missed — closest achievable size kept.');
            }
          } else {
            const useQuality = target === 'jpeg' || target === 'webp' || target === 'avif' ? quality / 100 : undefined;
            blob = await encodeCanvas(canvas, target, {
              quality: useQuality,
              background: whiteBg ? '#ffffff' : undefined,
              animation,
            });
          }
          if (blob.size >= next.file.size && !maxSide) {
            notes.push('The re-encoded file is not smaller than the original (already well optimized, or a lossless format) — try WebP/JPEG or Target size mode.');
          }
          // 6) Store the result.
          const url = trackUrl(URL.createObjectURL(blob));
          patch(next.id, {
            status: 'done', resultBlob: blob, resultUrl: url,
            resultSize: blob.size, resultDims: dims,
            downscaled, targetMissed, note: notes.length > 0 ? notes.join(' ') : undefined,
          });
        } catch (err) {
          patch(next.id, {
            status: 'failed',
            error: err instanceof Error ? err.message : 'This file could not be processed.',
          });
        }
        await yieldToUI();
      }
    } finally {
      processingRef.current = false;
      setProcessing(false);
      setProgress({ done: 0, total: 0, current: '' });
    }
  }, [outMode, quality, targetMode, targetKb, allowDownscale, maxSide, whiteBg]);

  // Auto-start processing whenever new queued items arrive.
  useEffect(() => {
    if (!processingRef.current && items.some((i) => i.status === 'queued')) void runQueue();
  }, [items, runQueue]);

  const stopProcessing = useCallback(() => {
    stopRef.current = true;
    setItems((prev) => prev.map((i) => (i.status === 'queued' ? { ...i, status: 'stopped' as ItemStatus } : i)));
  }, []);

  const retryItem = useCallback((id: number) => {
    setItems((prev) => prev.map((i) => (i.id === id && (i.status === 'failed' || i.status === 'stopped') ? { ...i, status: 'queued', error: undefined } : i)));
  }, []);

  const downloadItem = useCallback(async (item: Item) => {
    if (!item.resultBlob) return;
    await downloadBlob(item.resultBlob, outputFileName(item.file.name, mimeToFormat(item.resultBlob.type), 'compressed'));
  }, []);

  // ── ZIP of all results ─────────────────────────────────────────────────────
  const downloadZip = useCallback(async () => {
    const done = itemsRef.current.filter((i) => i.status === 'done' && i.resultBlob);
    if (done.length === 0) return;
    setZipBusy(true);
    try {
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      const used = new Set<string>();
      for (const item of done) {
        let name = outputFileName(item.file.name, mimeToFormat(item.resultBlob.type), 'compressed');
        let n = 1;
        while (used.has(name)) {
          name = outputFileName(item.file.name, mimeToFormat(item.resultBlob.type), `compressed-${++n}`);
        }
        used.add(name);
        zip.file(name, item.resultBlob);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      await downloadBlob(blob, 'compressed-images.zip');
    } finally {
      setZipBusy(false);
    }
  }, []);

  // ── Summary numbers ────────────────────────────────────────────────────────
  const summary = useMemo(() => {
    const original = items.reduce((acc, i) => acc + i.file.size, 0);
    const done = items.filter((i) => i.status === 'done' && i.resultSize);
    const compressed = done.reduce((acc, i) => acc + (i.resultSize ?? 0), 0);
    const originalOfDone = done.reduce((acc, i) => acc + i.file.size, 0);
    const saved = originalOfDone - compressed;
    const pct = originalOfDone > 0 ? Math.round((saved / originalOfDone) * 100) : 0;
    return { count: items.length, original, compressed, saved, pct, doneCount: done.length };
  }, [items]);

  const hasItems = items.length > 0;
  const queuedCount = items.filter((i) => i.status === 'queued' || i.status === 'stopped').length;

  const leftPane = (
    <div className="w-full max-w-2xl flex flex-col gap-3 max-h-[74vh]">
      {hasItems && (
        <div className="rounded-xl bg-black/25 border border-white/15 px-4 py-3 backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-center">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">Files</div>
              <div className="text-sm font-bold text-white">{summary.count}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">Original</div>
              <div className="text-sm font-bold text-white">{formatBytes(summary.original)}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">Compressed</div>
              <div className="text-sm font-bold text-white">{summary.doneCount > 0 ? formatBytes(summary.compressed) : '—'}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">Saved</div>
              <div className={`text-sm font-bold ${summary.saved > 0 ? 'text-emerald-300' : 'text-white'}`}>
                {summary.doneCount > 0 ? `${formatBytes(Math.max(0, summary.saved))} (${Math.max(0, summary.pct)}%)` : '—'}
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2 pr-1" style={{ scrollbarWidth: 'thin' }}>
        {items.map((item) => (
          <div key={item.id} className="rounded-xl bg-black/25 border border-white/15 px-3 py-2.5 flex items-center gap-3">
            {item.thumbUrl ? (
              <img src={item.thumbUrl} alt="" className="h-11 w-11 rounded-lg object-cover shrink-0 bg-black/30" loading="lazy" />
            ) : (
              <div className="h-11 w-11 rounded-lg shrink-0 bg-black/30 flex items-center justify-center">
                <TriangleAlert className="h-4 w-4 text-white/60" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate" title={item.file.name}>{item.file.name}</p>
              {item.status === 'working' && (
                <p className="text-[10px] text-white/70 font-semibold flex items-center gap-1.5">
                  <Loader2 className="h-3 w-3 animate-spin" /> Processing…
                </p>
              )}
              {item.status === 'queued' && <p className="text-[10px] text-white/60">Queued · {formatBytes(item.file.size)}</p>}
              {item.status === 'stopped' && <p className="text-[10px] text-amber-300">Stopped — tap Retry to process</p>}
              {item.status === 'failed' && (
                <p className="text-[10px] text-red-300 leading-snug" role="alert">{item.error}</p>
              )}
              {item.status === 'done' && (
                <>
                  <p className="text-[10px] text-white/70">
                    {formatBytes(item.file.size)} → <span className="font-bold text-white">{formatBytes(item.resultSize ?? 0)}</span>
                    {item.resultDims ? ` · ${item.resultDims.w} × ${item.resultDims.h}` : ''}
                  </p>
                  {item.note && <p className="text-[10px] text-amber-200/90 leading-snug mt-0.5">{item.note}</p>}
                </>
              )}
            </div>
            {item.status === 'done' && item.resultSize != null && (
              <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                item.file.size - item.resultSize > 0
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-amber-500/20 text-amber-200'
              }`}>
                {item.file.size - item.resultSize > 0
                  ? `-${Math.round(((item.file.size - item.resultSize) / item.file.size) * 100)}%`
                  : `+${Math.round(((item.resultSize - item.file.size) / item.file.size) * 100)}%`}
              </span>
            )}
            <div className="shrink-0 flex items-center gap-1">
              {item.status === 'done' && (
                <button
                  type="button"
                  onClick={() => void downloadItem(item)}
                  aria-label={`Download compressed ${item.file.name}`}
                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25 transition-colors"
                >
                  <Download className="h-4 w-4" />
                </button>
              )}
              {(item.status === 'failed' || item.status === 'stopped') && (
                <button
                  type="button"
                  onClick={() => retryItem(item.id)}
                  aria-label={`Retry ${item.file.name}`}
                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
              )}
              {!processing && (
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove ${item.file.name}`}
                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-white/10 text-white/70 hover:bg-white/25 hover:text-white transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const rightPane = (
    <>
      {/* Output format */}
      <div>
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output format</label>
        <div className="flex gap-2 overflow-x-auto overscroll-x-contain pb-1.5 -mx-1 px-1 snap-x" style={{ scrollbarWidth: 'thin' }} role="listbox" aria-label="Output format">
          <button
            type="button" role="option" aria-selected={outMode === 'original'}
            onClick={() => setOutMode('original')}
            className={`shrink-0 snap-start min-w-[64px] px-3 py-2 rounded-lg text-center transition-all border ${outMode === 'original' ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/50 hover:bg-muted/50'}`}
          >
            <div className="text-xs font-bold leading-tight">Keep</div>
            <div className={`text-[9px] leading-tight mt-0.5 ${outMode === 'original' ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>original</div>
          </button>
          {ENCODABLE_FORMATS.map((fmt) => {
            const def = IMG_FORMAT_BY_ID[fmt];
            const isActive = outMode === fmt;
            const disabled = fmt === 'webp' && !webpOk;
            return (
              <button
                key={fmt}
                type="button"
                role="option"
                aria-selected={isActive}
                disabled={disabled}
                onClick={() => setOutMode(fmt)}
                className={`shrink-0 snap-start min-w-[64px] px-3 py-2 rounded-lg text-center transition-all border ${disabled ? 'opacity-40 cursor-not-allowed bg-muted text-muted-foreground border-border' : isActive ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/50 hover:bg-muted/50'}`}
              >
                <div className="text-xs font-bold leading-tight">{def.label}</div>
                <div className={`text-[9px] leading-tight mt-0.5 ${isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                  {fmt === 'webp' && !webpOk ? 'no support' : def.lossy ? 'quality' : 'lossless'}
                </div>
              </button>
            );
          })}
        </div>
        <p className="text-[10px] text-muted-foreground leading-relaxed mt-1">
          {outMode === 'original'
            ? 'Each file stays in its own format (HEIC/JXL sources fall back to JPEG/PNG because no browser codec can write them).'
            : IMG_FORMAT_BY_ID[outMode as ImgFormatId]?.note}
        </p>
        <p className="text-[10px] text-muted-foreground leading-relaxed mt-1">
          AVIF is written with a bundled WASM encoder. HEIC and JPEG XL still cannot be written by any browser — inputs of those formats still open fine.
        </p>
      </div>

      {/* Compression mode */}
      <div>
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Compression mode</label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTargetMode(false)}
            aria-pressed={!targetMode}
            className={`px-2.5 py-2 rounded-lg text-center transition-all border ${!targetMode ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/50 hover:bg-muted/50'}`}
          >
            <span className="block text-xs font-bold leading-tight">Quality slider</span>
            <span className={`block text-[9px] font-semibold leading-tight mt-0.5 ${!targetMode ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>YOU PICK THE LEVEL</span>
          </button>
          <button
            type="button"
            onClick={() => setTargetMode(true)}
            aria-pressed={targetMode}
            className={`px-2.5 py-2 rounded-lg text-center transition-all border ${targetMode ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/50 hover:bg-muted/50'}`}
          >
            <span className="block text-xs font-bold leading-tight">Target size</span>
            <span className={`block text-[9px] font-semibold leading-tight mt-0.5 ${targetMode ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>AUTO-FIT TO KB</span>
          </button>
        </div>
      </div>

      {targetMode ? (
        <div>
          <label htmlFor="target-kb" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Target file size</label>
          <div className="flex items-center gap-2">
            <input
              id="target-kb"
              type="number"
              min={10}
              max={20480}
              value={targetKb}
              onChange={(e) => setTargetKb(Math.max(10, Math.min(20480, parseInt(e.target.value || '0', 10) || 10)))}
              className="h-10 w-28 rounded-lg border border-border bg-card px-3 text-sm font-bold text-foreground"
            />
            <span className="text-xs text-muted-foreground font-semibold">KB per image</span>
          </div>
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs font-semibold text-foreground">Allow downscale if target unreachable</span>
            <Switch checked={allowDownscale} onCheckedChange={setAllowDownscale} aria-label="Allow downscale to reach target size" />
          </div>
          <p className="text-[10px] text-muted-foreground leading-relaxed mt-1.5">
            The engine binary-searches the best quality (then the best size) to hit your number. Lossless formats (PNG/GIF/BMP/TIFF) shrink by resizing.
          </p>
        </div>
      ) : (
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
            <SlidersHorizontal className="h-3 w-3 mr-1 inline align-middle" />Quality
          </label>
          <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-foreground">{quality}%</span><span className="text-[10px] text-muted-foreground">{quality >= 90 ? 'near-lossless' : quality >= 70 ? 'balanced' : 'small files'}</span></div>
          <Slider value={[quality]} min={10} max={100} step={1} onValueChange={(v) => setQuality(v[0] ?? 80)} />
          <p className="text-[10px] text-muted-foreground leading-relaxed mt-1.5">
            Applies to JPEG and WebP. PNG, GIF, BMP and TIFF are lossless — they shrink via metadata removal and the resize option.
          </p>
        </div>
      )}

      {/* Resize */}
      <div>
        <label htmlFor="max-side" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Resize (longest side)</label>
        <select
          id="max-side"
          value={maxSide}
          onChange={(e) => setMaxSide(parseInt(e.target.value, 10))}
          className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm font-semibold text-foreground"
        >
          {MAX_SIDE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {/* White background */}
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-foreground leading-snug">White background for transparent areas<br /><span className="text-[10px] font-normal text-muted-foreground">JPEG and BMP have no transparency</span></span>
        <Switch checked={whiteBg} onCheckedChange={setWhiteBg} aria-label="White background for transparent areas" />
      </div>

      {/* Actions */}
      <div className="border-t border-border/40 pt-4 flex flex-col gap-2">
        {processing && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-semibold text-muted-foreground flex items-center gap-1.5 min-w-0">
                <Loader2 className="h-3 w-3 animate-spin shrink-0" />
                <span className="truncate">{progress.current}</span>
              </span>
              <span className="text-[10px] font-bold text-foreground shrink-0">{progress.done}/{progress.total}</span>
            </div>
            <Progress value={progress.total > 0 ? (progress.done / progress.total) * 100 : 5} />
          </div>
        )}
        {!processing && hasItems && (
          <Button onClick={() => void runQueue()} disabled={queuedCount === 0} className="w-full h-11 font-semibold">
            <Zap className="h-4 w-4 mr-2" /> {queuedCount > 0 ? `Compress ${queuedCount} image${queuedCount > 1 ? 's' : ''}` : 'All images compressed'}
          </Button>
        )}
        {processing && (
          <Button onClick={stopProcessing} variant="destructive" className="w-full h-11 font-semibold">
            <StopCircle className="h-4 w-4 mr-2" /> Stop
          </Button>
        )}
        {summary.doneCount > 1 && (
          <Button onClick={() => void downloadZip()} disabled={zipBusy} variant="outline" className="w-full h-11 font-semibold">
            <FileArchive className="h-4 w-4 mr-2" /> {zipBusy ? 'Building ZIP…' : `Download all ${summary.doneCount} as ZIP`}
          </Button>
        )}
        <p className="text-[10px] text-muted-foreground leading-relaxed">
          Files are decoded, compressed and re-encoded entirely on this device. Nothing is uploaded, nothing is stored.
        </p>
      </div>
    </>
  );

  return (
    <ImageToolShell
      icon={Gauge}
      title="Image Compressor — Shrink JPG, PNG, WebP Online"
      hasImage={hasItems}
      onReset={handleReset}
      fileInputRef={fileInputRef}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onFileInput={handleFileInput}
      accept={ACCEPT}
      multiple
      dropzoneLabel="Drop images, click to browse, or paste — batch ready"
      dropzoneFormats={DROPZONE_FORMATS}
      originalDims={null}
      originalSize={undefined}
      fileName={hasItems ? `${items.length} image${items.length > 1 ? 's' : ''} · ${formatBytes(summary.original)} total` : undefined}
      quickDownload={summary.doneCount > 1 ? { label: 'Download all as ZIP', onDownload: () => void downloadZip(), disabled: zipBusy } : undefined}
      leftPane={leftPane}
      rightPane={rightPane}
      seoTitle="Image Compressor"
      seoDescription="Compress images online free to an exact KB target or quality level. JPG, PNG, WebP, GIF, BMP, TIFF, AVIF, SVG, ICO, HEIC. Batch, ZIP download, no upload."
      features={[
        { icon: Gauge, title: 'Two Compression Modes', desc: 'Drag a quality slider for instant JPEG/WebP control, or flip to Target Size and the engine binary-searches quality (and size) until your exact KB budget is hit.' },
        { icon: Layers, title: 'Unlimited Batch + ZIP', desc: 'Drop a whole folder — files are processed one at a time with live progress, then saved individually or as one ZIP. No file-count limit, no watermark, no signup.' },
        { icon: MousePointerClick, title: 'Every Input Format', desc: 'JPEG, PNG, APNG, WebP, GIF, BMP, TIFF (multi-page), AVIF, SVG, ICO, and HEIC on iPhone/iPad/Mac — formats sniffed by magic bytes, not by file extension.' },
        { icon: Shield, title: '100% On-Device', desc: 'Nothing is uploaded. Decoding, compression and encoding all run in this browser tab — the file never leaves your phone or computer.' },
      ]}
      howItWorks={[
        { icon: MousePointerClick, title: 'Add your images', desc: 'Drag and drop, click to browse, or paste from the clipboard. Add more files at any time — they join the same queue.' },
        { icon: Gauge, title: 'Pick quality or a KB target', desc: 'Choose Keep Original to stay in each file’s own format, or convert while compressing. Optional: cap the longest side to shrink further.' },
        { icon: Download, title: 'Download one or all', desc: 'Save files individually, or grab everything as a single ZIP. Every row shows before → after size and the exact percentage saved.' },
      ]}
      useCases={[
        { icon: Gauge, name: 'Website speed budgets', desc: 'Squeeze hero images under a fixed KB number so pages pass Core Web Vitals — the Target Size mode does the tuning for you.' },
        { icon: FileArchive, name: 'Email and portal limits', desc: 'Forms that reject attachments over 2 MB? Compress the whole batch to fit, then download one ZIP.' },
        { icon: Info, name: 'Cloud storage costs', desc: 'Shrink photo libraries before syncing them to paid storage — thousands of images, no per-file limits.' },
        { icon: Shield, name: 'Private photos', desc: 'Compress ID scans, personal photos or documents without uploading them to any third-party server.' },
      ]}
      faqs={[
        { q: 'Is the image compressor free?', a: 'Yes. 100% free with no signup, no watermark, no daily limit and no file-count cap. One image or a thousand — same price: zero.' },
        { q: 'What image formats can I compress?', a: 'Input: JPEG/JFIF, PNG/APNG, WebP, GIF, BMP, TIFF (first page of multi-page files), AVIF, SVG, ICO and HEIC (on Safari/iPhone/iPad/Mac, which decodes HEIC natively). Output: AVIF, JPEG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG, PDF — or Keep Original to stay in each file’s own format.' },
        { q: 'How does Target Size mode work?', a: 'The engine binary-searches the JPEG/WebP quality value — up to 7 probe encodes per file — for the highest quality that stays under your KB budget. If even the lowest quality is too big, it downscales proportionally and searches again. For lossless formats it searches for the largest size that fits.' },
        { q: 'Why can’t I compress HEIC or JPEG XL output?', a: 'No browser engine can write HEIC, and no current browser decodes or writes JPEG XL — those two stay input-only, with a clear note on every affected row. AVIF output IS supported: a bundled WebAssembly encoder (compiled under the site’s CSP via wasm-unsafe-eval) writes real AVIF files. An AVIF photo can also compress perfectly well as WebP or JPEG.' },
        { q: 'Is my image uploaded to a server?', a: 'No. Compression runs in your browser with the Canvas API and pure-JavaScript encoders. There is no upload, no queue, no copy of your file anywhere.' },
        { q: 'Why did my PNG get bigger instead of smaller?', a: 'PNG is lossless, so re-encoding only helps when the original had extra metadata or an inefficient encoder. The tool tells you per file when this happens — switch that file to WebP or JPEG, or enable Target Size, and it will shrink.' },
        { q: 'How many images can I compress at once?', a: 'There is no limit. Files are processed sequentially so the page never freezes, and you can keep adding files while earlier ones are processing. Each file is capped at 50 MB to keep your browser tab safe.' },
        { q: 'Does compressing reduce image quality?', a: 'JPEG and WebP at 80–90% are visually indistinguishable from the original for photos. PNG, GIF, BMP and TIFF re-encodes are lossless — pixels stay identical unless you enable the resize option.' },
      ]}
      guideContent={(
        <>
          <h3>What Is an Image Compressor?</h3>
          <p>
            An <strong>image compressor</strong> rewrites your picture files so they occupy fewer bytes while looking — as close as possible — exactly the same. Every JPEG, PNG and WebP file carries more than pixels: camera metadata, edit history, color profiles and, often, the encoder’s lazy default settings. A compressor strips what nobody sees and re-encodes what everybody does, usually cutting file sizes by 50–90% before a single visible pixel changes.
          </p>
          <p>
            This page runs that entire pipeline inside your browser tab. The file you drop in is read with the Canvas API, decoded, optionally resized, re-encoded, and written straight back to your device. There is no upload button because there is no upload — which also means there is no waiting room, no queue position, no “free users get 720p” downgrade and no file limit.
          </p>
          <h3>Quality Slider vs Target Size — Which Should You Use?</h3>
          <p>
            The <strong>quality slider</strong> is the honest, predictable control. At 90% a JPEG photo is visually identical to the original; at 80% it is typically 40–60% smaller and still looks clean; at 50% text and sharp edges start to show artifacts. You move the slider, you know exactly what every file gets.
          </p>
          <p>
            The <strong>Target Size</strong> mode answers a different question: “make this fit”. Set 200 KB because your CMS demands it, set 100 KB because a portal rejects anything bigger, and the engine does the tuning for you. It binary-searches the quality scale — each probe re-encodes the image and checks the byte count — for the highest quality that sneaks under your number. If the floor of the quality scale is still too heavy, it downscales proportionally and searches again, so a 12-megapixel photo that cannot hit 100 KB at any quality becomes a 4-megapixel photo that can. The result row tells you honestly which happened.
          </p>
          <h3>Every Format In, Sensible Formats Out</h3>
          <p>
            Input is sniffed from the file’s magic bytes — the actual bytes at the start of the file — not from the file name, so a mislabeled <code>.jpg</code> that is really a PNG still opens correctly. The full input list: JPEG and JFIF variants, PNG and APNG, WebP (animated included), GIF, BMP, multi-page TIFF (first page), AVIF, SVG (rasterized at its declared size), ICO, and HEIC on Safari where Apple’s engine decodes iPhone photos natively.
          </p>
          <p>
            Output stays sensible: <strong>Keep Original</strong> re-encodes each file in its own container, while AVIF, JPEG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG and PDF targets are one tap away. HEIC and JPEG XL cannot be <em>written</em> by any browser engine — no codec exists for them — so HEIC sources are compressed as JPEG, with a note on every affected row. AVIF output is real: a bundled WebAssembly encoder writes genuine AVIF files, compiled under the site&apos;s <code>wasm-unsafe-eval</code> policy. Nothing pretends otherwise.
          </p>
          <h3>Built for Batches That Don’t Freeze the Page</h3>
          <p>
            Compressing hundreds of files naively locks the browser tab. This tool processes the queue one file at a time, yielding to the interface between files: progress stays live, the Stop button always answers, and result rows keep streaming in as they finish. Files already compressed are kept — add more images at any point and they simply join the queue. When everything is done, the Download-All button bundles every result into one ZIP, deduplicated by file name, generated by JSZip on your device.
          </p>
          <h3>When Should You Resize Instead of (or With) Compressing?</h3>
          <p>
            Resolution drives file size far more than quality does. A 4032 × 3024 phone photo at quality 80 is typically 1.5–2.5 MB; drop the longest side to 1920 px and the same quality lands near 300–500 KB. If the image is only ever displayed at 800 px wide — blog posts, product cards, avatars — storing 4032 px wastes bandwidth on pixels nobody renders. The Resize option caps the longest side before encoding, and Target Size mode combines both levers automatically. For design work and print, leave Resize Off and keep every pixel.
          </p>
          <h3>Privacy: Why “No Upload” Is the Whole Point</h3>
          <p>
            Compression sites that process on their servers receive a complete copy of your file — including EXIF metadata with GPS coordinates, device model and timestamps. This tool runs the Canvas API, the gifenc GIF encoder and a small pure-JS TIFF codec inside your own browser process. You can disconnect from the internet after the page loads and every feature keeps working. Your photos never travel, never sit in someone’s queue, and never enter someone’s training set.
          </p>
        </>
      )}
    />
  );
}
