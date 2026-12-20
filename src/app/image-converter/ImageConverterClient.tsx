'use client';
import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { setImageHandoff, useAdoptImageHandoff } from '@/lib/image-handoff';
import {
  Download, Zap, Shield, ArrowRightLeft, Loader2, StopCircle, Trash2, Plus,
  FileArchive, TriangleAlert, SlidersHorizontal, MousePointerClick, Layers, Info,
} from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import {
  type ImgFormatId, IMG_FORMAT_BY_ID, ENCODABLE_FORMATS,
  decodeImageFile, decodeAnimation, encodeCanvas,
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
  resultSize?: number;
  resultDims?: { w: number; h: number };
  sourceFormat?: ImgFormatId;
};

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

export default function ImageConverterClient() {
  const [items, setItems] = useState<Item[]>([]);
  const [target, setTarget] = useState<ImgFormatId>('png');
  const [quality, setQuality] = useState(90);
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

  // ── The conversion pipeline ────────────────────────────────────────────────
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
        try {
          // 1) Decode any supported input format (magic-byte sniffed).
          const decoded = await decodeImageFile(next.file);
          const notes: string[] = [];
          if (decoded.tiffPages && decoded.tiffPages > 1) {
            notes.push(`Multi-page TIFF — page 1 of ${decoded.tiffPages} converted.`);
          }
          // 2) Optional resize.
          const canvas = fitCanvasToMaxSide(decoded.canvas, maxSide);
          if (maxSide > 0 && (canvas.width !== decoded.width || canvas.height !== decoded.height)) {
            notes.push(`Resized to ${canvas.width} × ${canvas.height} px.`);
          }
          // 3) Animated source → animated GIF target.
          let animation: DecodedAnimation | null = null;
          if (target === 'gif' && (decoded.format === 'gif' || decoded.format === 'webp')) {
            const mime = IMG_FORMAT_BY_ID[decoded.format].mime;
            animation = await decodeAnimation(next.file, mime);
            if (animation && animation.frames.length > 1) {
              notes.push(`Animation preserved (${animation.frames.length} frames).`);
            }
          } else if (decoded.format === 'gif' || decoded.format === 'webp') {
            notes.push('Animated source — first frame converted. Pick GIF as the output to keep the animation.');
          }
          // 4) Encode to the target format.
          const useQuality = target === 'jpeg' || target === 'webp' ? quality / 100 : undefined;
          const blob = await encodeCanvas(canvas, target, {
            quality: useQuality,
            background: whiteBg ? '#ffffff' : undefined,
            animation,
          });
          // 5) Store the result.
          patch(next.id, {
            status: 'done', resultBlob: blob,
            resultSize: blob.size, resultDims: { w: canvas.width, h: canvas.height },
            sourceFormat: decoded.format,
            note: notes.length > 0 ? notes.join(' ') : undefined,
          });
        } catch (err) {
          patch(next.id, {
            status: 'failed',
            error: err instanceof Error ? err.message : 'This file could not be converted.',
          });
        }
        await yieldToUI();
      }
    } finally {
      processingRef.current = false;
      setProcessing(false);
      setProgress({ done: 0, total: 0, current: '' });
    }
  }, [target, quality, maxSide, whiteBg]);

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
    await downloadBlob(item.resultBlob, outputFileName(item.file.name, mimeToFormat(item.resultBlob.type)));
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
        let name = outputFileName(item.file.name, mimeToFormat(item.resultBlob.type));
        let n = 1;
        while (used.has(name)) {
          const base = outputFileName(item.file.name, mimeToFormat(item.resultBlob.type));
          name = base.replace(/\.([^.]+)$/, `-${++n}.$1`);
        }
        used.add(name);
        zip.file(name, item.resultBlob);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      await downloadBlob(blob, `converted-${target}-${Date.now()}.zip`);
    } finally {
      setZipBusy(false);
    }
  }, [target]);

  // ── Summary numbers ────────────────────────────────────────────────────────
  const summary = useMemo(() => {
    const original = items.reduce((acc, i) => acc + i.file.size, 0);
    const done = items.filter((i) => i.status === 'done' && i.resultSize);
    const converted = done.reduce((acc, i) => acc + (i.resultSize ?? 0), 0);
    const originalOfDone = done.reduce((acc, i) => acc + i.file.size, 0);
    return {
      count: items.length,
      original,
      converted,
      originalOfDone,
      delta: converted - originalOfDone,
      doneCount: done.length,
    };
  }, [items]);

  const hasItems = items.length > 0;
  const queuedCount = items.filter((i) => i.status === 'queued' || i.status === 'stopped').length;
  const targetDef = IMG_FORMAT_BY_ID[target];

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
              <div className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">Converted</div>
              <div className="text-sm font-bold text-white">{summary.doneCount}/{summary.count}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">Output</div>
              <div className="text-sm font-bold text-white">{targetDef.label}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">Size</div>
              <div className="text-sm font-bold text-white">
                {summary.doneCount > 0
                  ? `${formatBytes(summary.originalOfDone)} → ${formatBytes(summary.converted)}`
                  : '—'}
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
                  <Loader2 className="h-3 w-3 animate-spin" /> Converting…
                </p>
              )}
              {item.status === 'queued' && <p className="text-[10px] text-white/60">Queued · {formatBytes(item.file.size)}</p>}
              {item.status === 'stopped' && <p className="text-[10px] text-amber-300">Stopped — tap Retry to convert</p>}
              {item.status === 'failed' && (
                <p className="text-[10px] text-red-300 leading-snug" role="alert">{item.error}</p>
              )}
              {item.status === 'done' && (
                <>
                  <p className="text-[10px] text-white/70">
                    {item.sourceFormat ? IMG_FORMAT_BY_ID[item.sourceFormat].label : '?'} → {targetDef.label}
                    {' · '}{formatBytes(item.resultSize ?? 0)}
                    {item.resultDims ? ` · ${item.resultDims.w} × ${item.resultDims.h}` : ''}
                  </p>
                  {item.note && <p className="text-[10px] text-amber-200/90 leading-snug mt-0.5">{item.note}</p>}
                </>
              )}
            </div>
            <div className="shrink-0 flex items-center gap-1">
              {item.status === 'done' && (
                <button
                  type="button"
                  onClick={() => void downloadItem(item)}
                  aria-label={`Download converted ${item.file.name}`}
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
      {/* Target format — full grid */}
      <div>
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Convert to</label>
        <div className="grid grid-cols-3 gap-2">
          {ENCODABLE_FORMATS.map((fmt) => {
            const def = IMG_FORMAT_BY_ID[fmt];
            const isActive = target === fmt;
            const disabled = fmt === 'webp' && !webpOk;
            return (
              <button
                key={fmt}
                type="button"
                role="radio"
                aria-checked={isActive}
                disabled={disabled}
                onClick={() => setTarget(fmt)}
                className={`px-2 py-2 rounded-lg text-center transition-all border ${disabled ? 'opacity-40 cursor-not-allowed bg-muted text-muted-foreground border-border' : isActive ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/50 hover:bg-muted/50'}`}
              >
                <div className="text-xs font-bold leading-tight">{def.label}</div>
                <div className={`text-[9px] leading-tight mt-0.5 ${isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                  {fmt === 'webp' && !webpOk ? 'no support' : def.lossy ? 'quality' : fmt === 'svg' ? 'raster box' : 'lossless'}
                </div>
              </button>
            );
          })}
        </div>
        <p className="text-[10px] text-muted-foreground leading-relaxed mt-1.5">{targetDef.note}</p>
        <p className="text-[10px] text-muted-foreground leading-relaxed mt-1">
          HEIC and JPEG XL cannot be written by any browser codec — every other format converts both ways, including AVIF output via the bundled WASM encoder.
        </p>
      </div>

      {/* Quality (lossy targets only) */}
      {(target === 'jpeg' || target === 'webp') && (
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
            <SlidersHorizontal className="h-3 w-3 mr-1 inline align-middle" />Quality
          </label>
          <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-foreground">{quality}%</span><span className="text-[10px] text-muted-foreground">{quality >= 90 ? 'near-lossless' : quality >= 70 ? 'balanced' : 'small files'}</span></div>
          <Slider value={[quality]} min={10} max={100} step={1} onValueChange={(v) => setQuality(v[0] ?? 90)} />
        </div>
      )}

      {/* Resize */}
      <div>
        <label htmlFor="conv-max-side" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Resize (longest side)</label>
        <select
          id="conv-max-side"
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
      {(target === 'jpeg' || target === 'bmp') && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-foreground leading-snug">White background for transparent areas<br /><span className="text-[10px] font-normal text-muted-foreground">{target === 'jpeg' ? 'JPEG' : 'BMP'} has no transparency channel</span></span>
          <Switch checked={whiteBg} onCheckedChange={setWhiteBg} aria-label="White background for transparent areas" />
        </div>
      )}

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
            <Zap className="h-4 w-4 mr-2" /> {queuedCount > 0 ? `Convert ${queuedCount} to ${targetDef.label}` : `All converted to ${targetDef.label}`}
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
          Conversions run entirely on this device — no upload, no account, no watermark.
        </p>
      </div>
    </>
  );

  return (
    <ImageToolShell
      icon={ArrowRightLeft}
      title="Image Converter — JPG, PNG, WebP, TIFF, AVIF & More"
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
      seoTitle="Image Converter"
      seoDescription="Convert images online free between JPG, PNG, WebP, AVIF, GIF, BMP, TIFF, ICO, SVG and PDF. AVIF and HEIC input supported. Batch, ZIP, no upload, no signup."
      features={[
        { icon: ArrowRightLeft, title: '9 Output Formats', desc: 'JPEG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG and PDF — pick one target and convert the whole batch in a single pass, quality-controlled where it applies.' },
        { icon: Layers, title: 'Mixed Batches Welcome', desc: 'Drop JPGs, AVIFs, TIFFs and SVGs into the same queue. Every file is sniffed by magic bytes and routed through the right decoder automatically.' },
        { icon: Info, title: 'Animation Kept', desc: 'Animated GIF and WebP files stay animated when you convert GIF → GIF — every frame and its timing, rebuilt frame by frame.' },
        { icon: Shield, title: 'Zero Upload', desc: 'Conversion happens in this browser tab via Canvas, pure-JS encoders and a tiny worker-based TIFF codec. Your files never touch a server.' },
      ]}
      howItWorks={[
        { icon: MousePointerClick, title: 'Add your files', desc: 'Drag and drop, click to browse, or paste from clipboard. Mixed formats are fine — each file is identified by its real bytes.' },
        { icon: ArrowRightLeft, title: 'Pick the output format', desc: 'Nine targets with honest capability notes. JPEG and WebP add a quality slider; GIF keeps animations; ICO auto-fits 256 px.' },
        { icon: Download, title: 'Download one or all', desc: 'Save each converted file with its clean new extension, or export the whole batch as one ZIP in a click.' },
      ]}
      useCases={[
        { icon: Layers, name: 'Designer handoffs', desc: 'Clients send TIFF, HEIC and AVIF files; your CMS wants PNG or WebP. Convert the whole drop in one pass, locally.' },
        { icon: Info, name: 'Icons and favicons', desc: 'Turn logos into ICO with transparent corners, or wrap a crisp PNG into an SVG container for places that only accept vector files.' },
        { icon: FileArchive, name: 'Document pipelines', desc: 'Scan batches arrive as TIFF; convert them to JPEG or PDF for email and archives without uploading client documents anywhere.' },
        { icon: Shield, name: 'Private conversions', desc: 'Passport scans, contracts, personal photos — convert them without ever handing the file to an online service.' },
      ]}
      faqs={[
        { q: 'Is the image converter free?', a: 'Yes. 100% free — no signup, no watermark, no daily limit, no file-count cap and no email required.' },
        { q: 'Which formats can it convert from?', a: 'JPEG/JFIF, PNG/APNG, WebP (animated included), GIF, BMP, TIFF (first page of multi-page files), AVIF, SVG, ICO, and HEIC/HEIF on Safari, iPhone and iPad, which decode HEIC natively. Formats are detected from magic bytes, so mislabeled files still work.' },
        { q: 'Which formats can it convert to?', a: 'AVIF, JPEG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG and PDF. AVIF is written by a bundled WebAssembly encoder (allowed by the site policy via wasm-unsafe-eval). HEIC and JPEG XL remain input-only — no browser engine can write them.' },
        { q: 'Does converting keep GIF animations?', a: 'Yes — when the output is GIF, animated GIF and animated WebP sources are re-encoded frame by frame with their original timing. Converting an animation to a still format keeps the first frame and tells you so.' },
        { q: 'Is my file uploaded to a server?', a: 'No. Decoding and encoding run in your browser tab. You can load the page, go offline, and every conversion still works.' },
        { q: 'How does SVG output work?', a: 'SVG is a vector container — a photo cannot become true vector shapes. The tool wraps your image as a high-quality PNG inside a standards-compliant SVG document, which is the same approach design tools use when exporting raster-in-SVG. It opens anywhere SVG is accepted.' },
        { q: 'Can I convert many images at once?', a: 'Yes. Drop mixed formats into one batch — files are processed sequentially with live progress so the page never freezes, and the whole result set exports as one ZIP.' },
        { q: 'Will converting reduce quality?', a: 'PNG, GIF, BMP, TIFF, ICO and SVG targets are lossless or lossless-wrapped. JPEG and WebP apply your quality slider — 90% is visually identical for photos. Every pixel conversion happens at full source resolution unless you enable the resize option.' },
      ]}
      guideContent={(
        <>
          <h3>What Is an Image Converter?</h3>
          <p>
            An <strong>image converter</strong> changes the container a picture travels in — not the picture itself. A photo saved as HEIC by an iPhone, a logo drawn as SVG, a scanner page saved as TIFF and a screenshot saved as WebP all contain pixels; the container decides which apps open them, how much disk they occupy, and whether transparency and animation survive. Converting re-wraps those pixels in the container your destination actually accepts.
          </p>
          <p>
            This tool does it in your browser. There is no upload step: the file is read locally, decoded to raw pixels with the Canvas API, and re-encoded by the browser’s own JPEG/PNG/WebP encoders, a pure-JavaScript GIF encoder, a hand-rolled BMP/ICO writer, a worker-based TIFF codec, or a PDF document builder. The bytes never leave your device.
          </p>
          <h3>Choosing the Right Output Format</h3>
          <p>
            <strong>JPEG</strong> is the universal photo format — smallest for camera images, no transparency. <strong>PNG</strong> is lossless and keeps transparent corners, making it the safe choice for logos, screenshots and graphics. <strong>WebP</strong> is the modern web default: JPEG-like size with PNG-like transparency support. <strong>GIF</strong> remains the only mainstream animated raster container — converting an animated GIF or animated WebP file to GIF rebuilds every frame with its original timing. <strong>TIFF</strong> serves print shops and scanning pipelines. <strong>ICO</strong> packages favicons and desktop icons at 256 px. <strong>SVG</strong> output embeds your raster in a standards-compliant vector document for portals that only accept the SVG extension. <strong>PDF</strong> produces a single-page document at the image’s exact pixel size — the fastest route from photo to printable, shareable file.
          </p>
          <h3>Magic-Byte Sniffing: Why Mislabeled Files Still Open</h3>
          <p>
            Every converter eventually meets a file named <code>.png</code> that is actually a JPEG renamed by a careless export — or a HEIC that your camera app saved with no extension at all. Tools that trust the file extension reject those files or, worse, decode them wrongly. This engine reads the first bytes of the file and matches them against the format signatures: <code>FF D8 FF</code> for JPEG, <code>89 50 4E 47</code> for PNG, <code>RIFF…WEBP</code> for WebP, <code>ftyp</code> brand codes for AVIF and HEIC, <code>II*\0</code> or <code>MM\0*</code> for TIFF, and the text opening of SVG. Only when the bytes are unknown does it fall back to the extension. The result is that mixed batches “just convert” without trial-and-error.
          </p>
          <h3>Honest Capability Notes</h3>
          <p>
            Two formats cannot be <em>written</em> in any current browser: HEIC and JPEG XL — no codec for them exists, so they appear on the input side only (Apple devices decode HEIC natively) and any affected file gets a clear note rather than a silent failure. AVIF used to be on that list too: the site&apos;s strict Content Security Policy once blocked WebAssembly entirely, which made every WASM codec impossible. A 2026 security audit fixed that the narrow way — the policy now carries <code>wasm-unsafe-eval</code>, which permits WebAssembly compilation only (JavaScript <code>eval()</code> stays forbidden, and no third-party script hosts were added). The payoff is real AVIF output: a bundled encoder writes genuine AVIF files entirely on your device. Every format that <em>is</em> physically encodable in a browser is offered on the output side.
          </p>
          <h3>Batch Conversion Without the Freeze</h3>
          <p>
            Converting a hundred files in one blocking loop is how tools lock up phones. Here the queue runs one file at a time, yielding to the interface between each: progress stays live, Stop always responds, and completed rows stream in as they finish. You can keep adding files while the queue drains — new arrivals simply join. When the batch is done, one click builds a ZIP of every converted file (JSZip, on-device) with clean, deduplicated file names.
          </p>
          <h3>Privacy and the “No Upload” Guarantee</h3>
          <p>
            Upload-based converters receive a full copy of your file — often including EXIF metadata with GPS coordinates, device model and timestamps. This tool has no server-side twin: decoding, conversion and ZIP packing all execute inside your browser process, and the page keeps working offline once loaded. Contracts, ID scans, medical images and personal photos can be converted with the same confidence as a public meme.
          </p>
        </>
      )}
    />
  );
}
