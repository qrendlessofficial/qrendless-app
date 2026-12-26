'use client';
import { useState, useCallback, useRef, useEffect, useLayoutEffect, useMemo } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { setImageHandoff, useAdoptImageHandoff } from '@/lib/image-handoff';
import {
  Download, Shield, Gauge, Loader2, StopCircle, Trash2, Plus, Zap,
  FileArchive, TriangleAlert, Info, MousePointerClick, Layers,
} from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Progress } from '@/components/ui/progress';
import {
  type ImgFormatId, IMG_FORMAT_BY_ID, ENCODABLE_FORMATS,
  decodeImageFile, decodeAnimation, encodeCanvas, smartCompressToTarget,
  formatBytes, outputFileName, downloadBlob, yieldToUI,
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
  resultBlob?: Blob;
  resultUrl?: string;
  resultSize?: number;
  downscaled?: boolean;
  targetMissed?: boolean;
};

type OutMode = 'original' | ImgFormatId;

/** Where "Keep original" re-encodes each source format (browser capability map). */
function mapOriginalTarget(src: ImgFormatId, width: number, height: number): ImgFormatId {
  switch (src) {
    case 'jpeg': return 'jpeg';
    case 'webp': return 'webp';
    case 'gif': return 'gif';
    case 'bmp': return 'bmp';
    case 'tiff': return 'tiff';
    case 'png': return 'png';
    case 'svg': return 'png';
    case 'ico': return Math.max(width, height) <= 256 ? 'ico' : 'png';
    case 'avif': return 'avif';
    case 'heic': return 'jpeg';
    case 'jxl': return 'png';
    default: return 'jpeg';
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

// Checkerboard background for transparency preview (same as Image Resizer)
const CHECKERBOARD_STYLE: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, rgba(0,0,0,0.06) 25%, transparent 25%), linear-gradient(-45deg, rgba(0,0,0,0.06) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(0,0,0,0.06) 75%), linear-gradient(-45deg, transparent 75%, rgba(0,0,0,0.06) 75%)',
  backgroundSize: '16px 16px',
  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
};

export default function ImageCompressorClient() {
  const [items, setItems] = useState<Item[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [outMode, setOutMode] = useState<OutMode>('original');
  const [quality, setQuality] = useState(80);
  const [targetMode, setTargetMode] = useState(false);
  const [targetKb, setTargetKb] = useState(200);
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
  const activeIdRef = useRef<number | null>(null);
  // Settings generation — bumped every time the user changes compression
  // settings. Each encode captures the generation it started with; results
  // that finish stale are re-queued instead of shown, so a live slider drag
  // can never display an outdated encode.
  const genRef = useRef(0);
  // Fresh settings for the queue loop (stable runQueue reads these per item).
  const settingsRef = useRef({ outMode, quality, targetMode, targetKb });
  useLayoutEffect(() => { settingsRef.current = { outMode, quality, targetMode, targetKb }; });
  // itemsRef syncs in a layout effect so the queue loop never reads a stale
  // snapshot after its yieldToUI macrotask (prevents duplicate encodes).
  useLayoutEffect(() => { itemsRef.current = items; });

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

  const setActive = useCallback((id: number) => { activeIdRef.current = id; setActiveId(id); }, []);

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
    if (activeIdRef.current === null) {
      const first = accepted.find((i) => i.status === 'queued');
      if (first) { activeIdRef.current = first.id; setActiveId(first.id); }
    }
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

  // Keep the active selection valid (item removed / everything cleared).
  useEffect(() => {
    if (items.length === 0) {
      if (activeId !== null) { activeIdRef.current = null; setActiveId(null); }
      return;
    }
    if (activeId === null || !items.some((i) => i.id === activeId)) {
      const first = items.find((i) => i.status !== 'failed') ?? items[0];
      activeIdRef.current = first.id;
      setActiveId(first.id);
    }
  }, [items, activeId]);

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
    activeIdRef.current = null;
    setActiveId(null);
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

  // ── Live settings: any change re-processes the whole batch, active first ───
  // 300 ms debounce groups slider drags into one encode burst. The queue loop
  // reads settingsRef fresh per item, and the generation guard throws away
  // encodes that started under older settings — the preview always shows the
  // real output of the CURRENT settings.
  const settingsKey = `${outMode}|${quality}|${targetMode}|${targetKb}`;
  const firstSettingsRun = useRef(true);
  useEffect(() => {
    if (firstSettingsRun.current) { firstSettingsRun.current = false; return; }
    if (itemsRef.current.length === 0) return;
    const t = window.setTimeout(() => {
      genRef.current += 1;
      const prev = itemsRef.current;
      const next = prev.map((i) => {
        if (i.status === 'done' || i.status === 'stopped') {
          if (i.resultUrl) releaseUrl(i.resultUrl);
          return {
            ...i,
            status: 'queued' as ItemStatus,
            resultBlob: undefined,
            resultUrl: undefined,
            resultSize: undefined,
            downscaled: undefined,
            targetMissed: undefined,
          };
        }
        return i;
      });
      const aid = activeIdRef.current;
      const ordered = aid !== null && next.some((i) => i.id === aid)
        ? [...next.filter((i) => i.id === aid), ...next.filter((i) => i.id !== aid)]
        : next;
      setItems(ordered);
    }, 300);
    return () => window.clearTimeout(t);
  }, [settingsKey]);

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
        patch(next.id, { status: 'working', error: undefined, downscaled: undefined, targetMissed: undefined });
        releaseUrl(next.resultUrl);
        const itemGen = genRef.current;
        const s = settingsRef.current;
        try {
          // 1) Decode any supported input format.
          const decoded = await decodeImageFile(next.file);
          // 2) Resolve the output format.
          let target: ImgFormatId;
          if (s.outMode === 'original') {
            target = mapOriginalTarget(decoded.format, decoded.width, decoded.height);
          } else {
            target = s.outMode;
            if (!IMG_FORMAT_BY_ID[target]?.encodable) {
              throw new Error(`${IMG_FORMAT_BY_ID[target]?.label ?? target} cannot be written in the browser — pick JPEG, PNG, WebP, AVIF, GIF, BMP, TIFF, ICO, SVG or PDF.`);
            }
          }
          // 3) Animated GIF/WebP source → animated GIF target.
          let animation: DecodedAnimation | null = null;
          if (target === 'gif' && (decoded.format === 'gif' || decoded.format === 'webp')) {
            animation = await decodeAnimation(next.file, IMG_FORMAT_BY_ID[decoded.format].mime);
          }
          // 4) Encode: smart target size or plain quality.
          let blob: Blob;
          let downscaled = false;
          let targetMissed = false;
          if (s.targetMode && s.targetKb > 0) {
            if (animation && animation.frames.length > 1) {
              blob = await encodeCanvas(decoded.canvas, target, { quality: s.quality / 100, animation });
            } else {
              const res = await smartCompressToTarget(decoded.canvas, target, s.targetKb * 1024, { allowDownscale: true });
              blob = res.blob;
              downscaled = res.downscaled;
              targetMissed = res.targetMissed;
            }
          } else {
            const useQuality = target === 'jpeg' || target === 'webp' || target === 'avif' ? s.quality / 100 : undefined;
            blob = await encodeCanvas(decoded.canvas, target, {
              quality: useQuality,
              background: '#ffffff',
              animation,
            });
          }
          // 5) Store the result — unless settings changed mid-encode, in which
          //    case re-queue so the item is re-encoded with the new settings.
          if (genRef.current !== itemGen) {
            patch(next.id, { status: 'queued' });
          } else {
            const url = trackUrl(URL.createObjectURL(blob));
            patch(next.id, {
              status: 'done', resultBlob: blob, resultUrl: url,
              resultSize: blob.size, downscaled, targetMissed,
            });
          }
        } catch (err) {
          if (genRef.current === itemGen) {
            patch(next.id, {
              status: 'failed',
              error: err instanceof Error ? err.message : 'This file could not be processed.',
            });
          } else {
            patch(next.id, { status: 'queued' });
          }
        }
        await yieldToUI();
      }
    } finally {
      processingRef.current = false;
      setProcessing(false);
      setProgress({ done: 0, total: 0, current: '' });
    }
  }, []);

  // Auto-start processing whenever new queued items arrive.
  useEffect(() => {
    if (!processingRef.current && items.some((i) => i.status === 'queued')) void runQueue();
  }, [items, runQueue]);

  const stopProcessing = useCallback(() => {
    stopRef.current = true;
    setItems((prev) => prev.map((i) => (i.status === 'queued' ? { ...i, status: 'stopped' as ItemStatus } : i)));
  }, []);

  const resumeStopped = useCallback(() => {
    setItems((prev) => prev.map((i) => (i.status === 'stopped' ? { ...i, status: 'queued' as ItemStatus } : i)));
  }, []);

  const retryFailed = useCallback(() => {
    setItems((prev) => prev.map((i) => (i.status === 'failed' && i.thumbUrl ? { ...i, status: 'queued' as ItemStatus, error: undefined } : i)));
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
  const stoppedCount = items.filter((i) => i.status === 'stopped').length;
  const failedCount = items.filter((i) => i.status === 'failed' && i.thumbUrl).length;
  const activeItem = items.find((i) => i.id === activeId) ?? null;
  const previewSrc = activeItem
    ? (activeItem.status === 'done' && activeItem.resultUrl ? activeItem.resultUrl : activeItem.thumbUrl)
    : '';

  // ── LEFT PANE: big live preview (Image Resizer pattern) ────────────────────
  const leftPane = (
    <div className="w-full h-full max-w-3xl mx-auto flex flex-col gap-2.5 min-h-0">
      <div className="flex-1 min-h-0 flex items-center justify-center">
        {activeItem && previewSrc ? (
          <div
            className="relative max-w-full max-h-full rounded-lg overflow-hidden shadow-2xl ring-1 ring-black/10 flex items-center justify-center"
            style={CHECKERBOARD_STYLE}
          >
            <img
              src={previewSrc}
              alt={activeItem.status === 'done'
                ? `Compressed preview of ${activeItem.file.name}`
                : `Preview of ${activeItem.file.name}`}
              className="block max-w-full max-h-full w-auto h-auto object-contain"
            />
          </div>
        ) : activeItem ? (
          <div className="flex items-center justify-center rounded-lg bg-black/25 border border-white/20 h-40 w-64">
            <TriangleAlert className="h-8 w-8 text-white/70" aria-hidden="true" />
          </div>
        ) : (
          <Loader2 className="h-8 w-8 animate-spin text-white/80" />
        )}
      </div>

      {/* Size pill — the ONLY text under the preview: original → after */}
      <div className="shrink-0 flex flex-col items-center gap-1.5 min-h-[30px]" aria-live="polite">
        {activeItem && (
          activeItem.status === 'failed' ? (
            <span
              role="alert"
              className="max-w-full truncate rounded-full bg-red-500/25 border border-red-300/30 px-3 py-1 text-[11px] font-semibold text-red-100"
            >
              {activeItem.error}
            </span>
          ) : activeItem.status === 'stopped' ? (
            <span className="rounded-full bg-amber-500/25 border border-amber-300/30 px-3 py-1 text-[11px] font-semibold text-amber-100">
              Stopped — press Resume
            </span>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] text-white/85">
                <span className="opacity-70">Original</span>
                <span className="font-bold tabular-nums">{formatBytes(activeItem.file.size)}</span>
              </span>
              {activeItem.status === 'done' && activeItem.resultSize != null && (
                <>
                  <span className="text-white/60 text-xs" aria-hidden="true">&rarr;</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] text-white/85">
                    <span className="opacity-70">Compressed</span>
                    <span className="font-bold tabular-nums">{formatBytes(activeItem.resultSize)}</span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      activeItem.file.size - activeItem.resultSize > 0
                        ? 'bg-emerald-500/25 text-emerald-200'
                        : 'bg-amber-500/25 text-amber-100'
                    }`}
                  >
                    {activeItem.file.size - activeItem.resultSize > 0
                      ? `-${Math.round(((activeItem.file.size - activeItem.resultSize) / activeItem.file.size) * 100)}%`
                      : `+${Math.round(((activeItem.resultSize - activeItem.file.size) / activeItem.file.size) * 100)}%`}
                  </span>
                </>
              )}
              {(activeItem.status === 'working' || activeItem.status === 'queued') && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold text-white/85">
                  {activeItem.status === 'working'
                    ? <><Loader2 className="h-3 w-3 animate-spin" /> Compressing&hellip;</>
                    : 'Queued'}
                </span>
              )}
            </div>
          )
        )}
        {activeItem?.status === 'done' && activeItem.downscaled && (
          <span className="text-[10px] text-amber-200/90">Downscaled to reach the target size</span>
        )}
        {activeItem?.status === 'done' && activeItem.targetMissed && (
          <span className="text-[10px] text-amber-200/90">Target missed — closest achievable size kept</span>
        )}
      </div>

      {/* Thumbnail strip — batch switcher (only with multiple files) */}
      {items.length > 1 && (
        <div
          className="shrink-0 flex items-center gap-2 overflow-x-auto pb-1 px-0.5"
          style={{ scrollbarWidth: 'thin' }}
          role="listbox"
          aria-label="Batch images"
        >
          {items.map((item) => (
            <div key={item.id} className="relative shrink-0">
              <button
                type="button"
                role="option"
                aria-selected={item.id === activeId}
                onClick={() => setActive(item.id)}
                aria-label={`Preview ${item.file.name}`}
                className={`h-14 w-14 rounded-lg overflow-hidden border-2 transition-all ${
                  item.id === activeId
                    ? 'border-white shadow-lg'
                    : 'border-white/25 hover:border-white/60'
                }`}
              >
                <img
                  src={item.resultUrl ?? item.thumbUrl}
                  alt=""
                  className={`h-full w-full object-cover ${item.status === 'failed' ? 'opacity-40' : ''}`}
                />
                {item.status === 'done' && (
                  <span className="absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                )}
                {item.status === 'failed' && (
                  <span className="absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full bg-red-400" aria-hidden="true" />
                )}
              </button>
              {!processing && (
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove ${item.file.name}`}
                  className="absolute -top-1.5 -right-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full border border-white/40 bg-slate-900/85 text-white hover:bg-red-600/90 transition-colors"
                >
                  <Trash2 className="h-2.5 w-2.5" />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Add more images"
            className="h-14 w-14 shrink-0 rounded-lg border-2 border-dashed border-white/40 text-white/80 hover:border-white hover:text-white flex items-center justify-center transition-colors"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );

  // ── RIGHT PANE: settings — mode → quality/target → format LAST ─────────────
  const rightPane = (
    <>
      {/* 1 — Compression mode */}
      <div>
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Compression mode</label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTargetMode(false)}
            aria-pressed={!targetMode}
            className={`px-2.5 py-2.5 rounded-lg text-center text-xs font-bold transition-all border ${!targetMode ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/50 hover:bg-muted/50'}`}
          >
            Quality
          </button>
          <button
            type="button"
            onClick={() => setTargetMode(true)}
            aria-pressed={targetMode}
            className={`px-2.5 py-2.5 rounded-lg text-center text-xs font-bold transition-all border ${targetMode ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/50 hover:bg-muted/50'}`}
          >
            Target size
          </button>
        </div>
      </div>

      {/* 2 — Quality slider OR target KB input */}
      {targetMode ? (
        <div>
          <label htmlFor="target-kb" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Target file size (KB)</label>
          <input
            id="target-kb"
            type="number"
            inputMode="numeric"
            min={10}
            max={20480}
            value={targetKb}
            onChange={(e) => setTargetKb(Math.max(10, Math.min(20480, parseInt(e.target.value || '0', 10) || 10)))}
            className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm font-bold text-foreground"
          />
        </div>
      ) : (
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Quality</label>
            <span className="text-xs font-bold text-foreground tabular-nums">{quality}%</span>
          </div>
          <Slider
            value={[quality]}
            min={10}
            max={100}
            step={1}
            onValueChange={(v) => setQuality(v[0] ?? 80)}
            aria-label="Compression quality"
          />
        </div>
      )}

      {/* 3 — LAST: output format */}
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
      </div>

      {/* 4 — Actions */}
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
        {processing && (
          <Button onClick={stopProcessing} variant="destructive" className="w-full h-11 font-semibold">
            <StopCircle className="h-4 w-4 mr-2" /> Stop
          </Button>
        )}
        {!processing && stoppedCount > 0 && (
          <Button onClick={resumeStopped} className="w-full h-11 font-semibold">
            <Zap className="h-4 w-4 mr-2" /> Resume {stoppedCount} stopped
          </Button>
        )}
        {!processing && failedCount > 0 && (
          <Button onClick={retryFailed} variant="outline" className="w-full h-11 font-semibold">
            <Plus className="h-4 w-4 mr-2" /> Retry {failedCount} failed
          </Button>
        )}
        {!processing && activeItem?.status === 'done' && activeItem.resultBlob && (
          <Button onClick={() => void downloadItem(activeItem)} className="w-full h-11 font-semibold">
            <Download className="h-4 w-4 mr-2" /> Download compressed image
          </Button>
        )}
        {!processing && summary.doneCount > 1 && (
          <Button onClick={() => void downloadZip()} disabled={zipBusy} variant="outline" className="w-full h-11 font-semibold">
            <FileArchive className="h-4 w-4 mr-2" /> {zipBusy ? 'Building ZIP…' : `Download all ${summary.doneCount} as ZIP`}
          </Button>
        )}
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
      fileName={undefined}
      quickDownload={
        summary.doneCount > 1
          ? { label: `Download all ${summary.doneCount} as ZIP`, onDownload: () => void downloadZip(), disabled: zipBusy }
          : activeItem?.status === 'done' && activeItem.resultBlob
            ? { label: 'Download compressed image', onDownload: () => void downloadItem(activeItem) }
            : undefined
      }
      leftPane={leftPane}
      rightPane={rightPane}
      seoTitle="Image Compressor"
      seoDescription="Compress images online free to an exact KB target or quality level. JPG, PNG, WebP, GIF, BMP, TIFF, AVIF, SVG, ICO, HEIC. Batch, ZIP download, no upload."
      features={[
        { icon: Gauge, title: 'Two Compression Modes', desc: 'Drag a quality slider and watch the compressed preview update live, or flip to Target Size and the engine binary-searches quality (and size) until your exact KB budget is hit.' },
        { icon: Layers, title: 'Unlimited Batch + ZIP', desc: 'Drop a whole folder — files are processed one at a time with live progress, then saved individually or as one ZIP. No file-count limit, no watermark, no signup.' },
        { icon: MousePointerClick, title: 'Every Input Format', desc: 'JPEG, PNG, APNG, WebP, GIF, BMP, TIFF (multi-page), AVIF, SVG, ICO, and HEIC on iPhone/iPad/Mac — formats sniffed by magic bytes, not by file extension.' },
        { icon: Shield, title: '100% On-Device', desc: 'Nothing is uploaded. Decoding, compression and encoding all run in this browser tab — the file never leaves your phone or computer.' },
      ]}
      howItWorks={[
        { icon: MousePointerClick, title: 'Add your images', desc: 'Drag and drop, click to browse, or paste from the clipboard. Add more files at any time — they join the same queue.' },
        { icon: Gauge, title: 'Pick quality or a KB target', desc: 'The compressed preview updates live as you tune — real output sizes shown under the image, so you set the exact balance you want.' },
        { icon: Download, title: 'Download one or all', desc: 'Save the image you are previewing, or grab the whole batch as a single ZIP. Every size shown is the real final file size.' },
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
        { q: 'How does Target Size mode work?', a: 'The engine binary-searches the JPEG/WebP quality value — up to 7 probe encodes per file — for the highest quality that stays under your KB budget. If even the lowest quality is too big, it downscales proportionally and searches again. For lossless formats it searches for the largest size that fits. The preview tells you honestly when a downscale happened or a target was missed.' },
        { q: 'Why can’t I compress HEIC or JPEG XL output?', a: 'No browser engine can write HEIC, and no current browser decodes or writes JPEG XL — those two stay input-only. AVIF output IS supported: a bundled WebAssembly encoder (compiled under the site’s CSP via wasm-unsafe-eval) writes real AVIF files. An AVIF photo can also compress perfectly well as WebP or JPEG.' },
        { q: 'Is my image uploaded to a server?', a: 'No. Compression runs in your browser with the Canvas API and pure-JavaScript encoders. There is no upload, no queue, no copy of your file anywhere.' },
        { q: 'Why did my PNG get bigger instead of smaller?', a: 'PNG is lossless, so re-encoding only helps when the original had extra metadata or an inefficient encoder. Switch the output format to WebP or JPEG, or enable Target Size, and the file will shrink.' },
        { q: 'How many images can I compress at once?', a: 'There is no limit. Files are processed sequentially so the page never freezes, and you can keep adding files while earlier ones are processing. Each file is capped at 50 MB to keep your browser tab safe.' },
        { q: 'Does compressing reduce image quality?', a: 'JPEG and WebP at 80–90% are visually indistinguishable from the original for photos, and the live preview shows exactly what you get before you download. PNG, GIF, BMP and TIFF re-encodes are lossless — pixels stay identical unless Target Size downscales to reach your KB budget.' },
      ]}
      guideContent={(
        <>
          <h3>What Is an Image Compressor?</h3>
          <p>
            An <strong>image compressor</strong> rewrites your picture files so they occupy fewer bytes while looking — as close as possible — exactly the same. Every JPEG, PNG and WebP file carries more than pixels: camera metadata, edit history, color profiles and, often, the encoder’s lazy default settings. A compressor strips what nobody sees and re-encodes what everybody does, usually cutting file sizes by 50–90% before a single visible pixel changes.
          </p>
          <p>
            This page runs that entire pipeline inside your browser tab. The file you drop in is read with the Canvas API, decoded, re-encoded, and written straight back to your device. There is no upload button because there is no upload — which also means there is no waiting room, no queue position, no “free users get 720p” downgrade and no file limit.
          </p>
          <h3>Quality Slider vs Target Size — Which Should You Use?</h3>
          <p>
            The <strong>quality slider</strong> is the honest, predictable control. At 90% a JPEG photo is visually identical to the original; at 80% it is typically 40–60% smaller and still looks clean; at 50% text and sharp edges start to show artifacts. You move the slider and the compressed preview updates live, with the real file size printed under the image — you see exactly what you will download before you download it.
          </p>
          <p>
            The <strong>Target Size</strong> mode answers a different question: “make this fit”. Set 200 KB because your CMS demands it, set 100 KB because a portal rejects anything bigger, and the engine does the tuning for you. It binary-searches the quality scale — each probe re-encodes the image and checks the byte count — for the highest quality that sneaks under your number. If the floor of the quality scale is still too heavy, it downscales proportionally and searches again, so a 12-megapixel photo that cannot hit 100 KB at any quality becomes a 4-megapixel photo that can. The preview tells you honestly which happened.
          </p>
          <h3>Every Format In, Sensible Formats Out</h3>
          <p>
            Input is sniffed from the file’s magic bytes — the actual bytes at the start of the file — not from the file name, so a mislabeled <code>.jpg</code> that is really a PNG still opens correctly. The full input list: JPEG and JFIF variants, PNG and APNG, WebP (animated included), GIF, BMP, multi-page TIFF (first page), AVIF, SVG (rasterized at its declared size), ICO, and HEIC on Safari where Apple’s engine decodes iPhone photos natively.
          </p>
          <p>
            Output stays sensible: <strong>Keep Original</strong> re-encodes each file in its own container, while AVIF, JPEG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG and PDF targets are one tap away. HEIC and JPEG XL cannot be <em>written</em> by any browser engine — no codec exists for them — so HEIC sources are compressed as JPEG. AVIF output is real: a bundled WebAssembly encoder writes genuine AVIF files, compiled under the site&apos;s <code>wasm-unsafe-eval</code> policy. Nothing pretends otherwise.
          </p>
          <h3>Built for Batches That Don’t Freeze the Page</h3>
          <p>
            Compressing hundreds of files naively locks the browser tab. This tool processes the queue one file at a time, yielding to the interface between files: progress stays live, the Stop button always answers, and finished images appear in the preview strip as they complete. Files already compressed are kept — add more images at any point and they simply join the queue. When everything is done, the Download-All button bundles every result into one ZIP, deduplicated by file name, generated by JSZip on your device.
          </p>
          <h3>Resolution Drives Size — Target Size Handles It for You</h3>
          <p>
            Resolution drives file size far more than quality does. A 4032 × 3024 phone photo at quality 80 is typically 1.5–2.5 MB; the same photo at 1920 px on the long side lands near 300–500 KB. If the image is only ever displayed at 800 px wide — blog posts, product cards, avatars — storing 4032 px wastes bandwidth on pixels nobody renders. Instead of asking you to resize by hand, Target Size mode combines both levers automatically: it searches quality first, then downscales only as much as the math requires. For design work and print, use the plain Quality slider and every pixel is preserved.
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
