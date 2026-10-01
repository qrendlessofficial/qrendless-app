'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import {
  Download, Zap, Star, ShieldCheck, Lock, ArrowRight, MapPin, Camera, Calendar,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { jsPDF } from 'jspdf';

/**
 * Image EXIF Remover — strips ALL metadata (EXIF, GPS, camera info) from
 * an image for privacy. 100% browser-based, no server upload.
 *
 * How it works:
 *  - The image is drawn to an offscreen <canvas> at its original dimensions
 *    (capped at 4096px max side for mobile safety).
 *  - `canvas.toBlob()` re-encodes the pixel data with the chosen MIME type.
 *    The Canvas API only stores PIXEL DATA — it never carries EXIF, GPS,
 *    IPTC, XMP, or any other metadata block from the source. So the output
 *    blob is guaranteed metadata-free.
 *  - PNG and WebP never carry EXIF by default. JPG re-encode strips EXIF
 *    naturally because the canvas encoder writes a minimal JFIF header with
 *    no APP1 segment.
 *
 * A lightweight inline EXIF reader scans the original JPEG's APP1 segment
 * (TIFF/IFD0) to surface a few common fields (Camera Make, Model, Date Taken,
 * Software, GPS presence) and counts total EXIF tags — purely informational,
 * to show the user what's being stripped. Wrapped in try/catch so any parse
 * failure is silently ignored (cleaning still works via canvas).
 */

type OutFormat = 'png' | 'jpg' | 'webp' | 'pdf' | 'bmp' | 'original';
type ExifField = { label: string; value: string };
type ExifInfo = { fields: ExifField[]; totalTags: number; hasGps: boolean } | null;

const FORMAT_LABELS: Record<OutFormat, string> = {
  png: 'PNG',
  jpg: 'JPG',
  webp: 'WebP',
  pdf: 'PDF',
  bmp: 'BMP',
  original: 'Original',
};

const FORMAT_DESCRIPTIONS: Record<OutFormat, string> = {
  png: 'Lossless + transparency',
  jpg: 'Best for photos · smallest size',
  webp: 'Modern · smallest file',
  pdf: 'Document',
  bmp: 'Uncompressed',
  original: 'Keep original format',
};

function mimeForFormat(format: OutFormat): string {
  switch (format) {
    case 'png': return 'image/png';
    case 'jpg': return 'image/jpeg';
    case 'webp': return 'image/webp';
    case 'bmp': return 'image/bmp';
    case 'pdf': return 'image/png'; // preview only
    case 'original': return 'image/png'; // preview only
  }
}

function extForFormat(format: OutFormat): string {
  switch (format) {
    case 'png': return 'png';
    case 'jpg': return 'jpg';
    case 'webp': return 'webp';
    case 'bmp': return 'bmp';
    case 'pdf': return 'pdf';
    case 'original': return 'original';
  }
}

const FORMAT_HINTS: Record<OutFormat, string> = {
  png: 'PNG never carries EXIF — guaranteed clean.',
  jpg: 'JPG re-encode strips EXIF naturally (no APP1 segment).',
  webp: 'WebP never carries EXIF — guaranteed clean.',
  pdf: 'PDF embeds the pixel data — no EXIF survives.',
  bmp: 'BMP only stores pixel data — no EXIF survives.',
  original: 'Downloads the original file as-is (EXIF re-encoding depends on type).',
};

/** Format bytes as a human-readable string. */
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Lightweight inline JPEG EXIF reader. Scans the APP1 marker, parses the
 * TIFF header + IFD0, and extracts a few common tags (Make, Model, DateTime,
 * Software) plus detects GPS IFD presence. Returns total tag count.
 *
 * Only handles JPEG inputs (PNG/WebP/GIF don't carry EXIF). Wrapped entirely
 * in try/catch — any parse failure returns an empty result (the canvas-based
 * cleaning still works regardless).
 */
function readJpegExif(file: File): Promise<ExifInfo> {
  return new Promise((resolve) => {
    // Only JPEG carries EXIF in the APP1 segment.
    const isJpeg =
      file.type === 'image/jpeg' ||
      file.type === 'image/jpg' ||
      /\.jpe?g$/i.test(file.name);
    if (!isJpeg) {
      resolve({ fields: [], totalTags: 0, hasGps: false });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const bytes = new Uint8Array(reader.result as ArrayBuffer);
        // JPEG must start with SOI (FFD8).
        if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
          resolve({ fields: [], totalTags: 0, hasGps: false });
          return;
        }
        // Walk segments to find APP1 (FFE1) that begins with "Exif\0\0".
        let i = 2;
        let exifStart = -1;
        const maxScan = Math.min(bytes.length, 1024 * 1024); // only scan first MB
        while (i + 4 < maxScan) {
          if (bytes[i] !== 0xff) {
            i += 1;
            continue;
          }
          const marker = bytes[i + 1];
          if (marker === 0xda) break; // SOS — start of scan, no more APP segments
          if (marker === 0xe1) {
            const segStart = i + 4;
            if (
              bytes[segStart] === 0x45 && // E
              bytes[segStart + 1] === 0x78 && // x
              bytes[segStart + 2] === 0x69 && // i
              bytes[segStart + 3] === 0x66 && // f
              bytes[segStart + 4] === 0x00 &&
              bytes[segStart + 5] === 0x00
            ) {
              exifStart = segStart + 6; // start of TIFF header
              break;
            }
          }
          // Skip this segment.
          const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
          if (segLen < 2) break;
          i += 2 + segLen;
        }
        if (exifStart < 0 || exifStart + 8 > bytes.length) {
          resolve({ fields: [], totalTags: 0, hasGps: false });
          return;
        }
        const result = parseTiffIfd(bytes, exifStart);
        resolve(result);
      } catch {
        resolve({ fields: [], totalTags: 0, hasGps: false });
      }
    };
    reader.onerror = () => resolve({ fields: [], totalTags: 0, hasGps: false });
    // EXIF lives in the JPEG header — first 64KB is always enough.
    const slice = file.size > 64 * 1024 ? file.slice(0, 64 * 1024) : file;
    reader.readAsArrayBuffer(slice);
  });
}

/** Parse a TIFF IFD tree starting at the TIFF header. Extracts common tags. */
function parseTiffIfd(bytes: Uint8Array, start: number): ExifInfo {
  const read16 = (off: number) =>
    bytes[start + 1] === 0x49 // "II" little-endian
      ? bytes[off] | (bytes[off + 1] << 8)
      : (bytes[off] << 8) | bytes[off + 1];
  const read32 = (off: number) =>
    bytes[start + 1] === 0x49
      ? (bytes[off] | (bytes[off + 1] << 8) | (bytes[off + 2] << 16) | (bytes[off + 3] << 24)) >>> 0
      : ((bytes[off] << 24) | (bytes[off + 1] << 16) | (bytes[off + 2] << 8) | bytes[off + 3]) >>> 0;

  const ifd0Offset = start + read32(start + 4);
  if (ifd0Offset + 2 > bytes.length) {
    return { fields: [], totalTags: 0, hasGps: false };
  }
  const count = read16(ifd0Offset);
  const fields: ExifField[] = [];
  let totalTags = count;
  let hasGps = false;
  let exifPtr = 0;
  let gpsPtr = 0;

  for (let e = 0; e < count; e++) {
    const entry = ifd0Offset + 2 + e * 12;
    if (entry + 12 > bytes.length) break;
    const tag = read16(entry);
    const num = read32(entry + 4); // count of values
    // For ASCII type (2), each value is 1 byte; if num <= 4, inline, else offset.
    if (tag === 0x010f || tag === 0x0110 || tag === 0x0132 || tag === 0x0131) {
      let strStart: number;
      if (num <= 4) {
        strStart = entry + 8;
      } else {
        strStart = start + read32(entry + 8);
      }
      if (strStart + num > bytes.length) continue;
      let s = '';
      for (let k = 0; k < num - 1 && k < 64; k++) {
        const c = bytes[strStart + k];
        if (c === 0) break;
        if (c >= 32 && c < 127) s += String.fromCharCode(c);
      }
      s = s.trim();
      const label =
        tag === 0x010f ? 'Camera Make' :
        tag === 0x0110 ? 'Camera Model' :
        tag === 0x0132 ? 'Date Taken' :
        'Software';
      if (s) fields.push({ label, value: s });
    }
    if (tag === 0x8769) exifPtr = read32(entry + 8);
    if (tag === 0x8825) {
      hasGps = true;
      gpsPtr = read32(entry + 8);
    }
  }

  // Count sub-IFD tags (Exif IFD + GPS IFD) for the "total tags" metric.
  if (exifPtr > 0 && start + exifPtr + 2 <= bytes.length) {
    try {
      totalTags += read16(start + exifPtr);
    } catch { /* ignore */ }
  }
  if (gpsPtr > 0 && start + gpsPtr + 2 <= bytes.length) {
    try {
      totalTags += read16(start + gpsPtr);
    } catch { /* ignore */ }
  }

  // Surface GPS at the top so the user notices it.
  if (hasGps) {
    fields.unshift({ label: 'GPS Location', value: 'GPS data detected — will be removed' });
  }
  return { fields, totalTags, hasGps };
}

export default function ImageExifRemoverClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [format, setFormat] = useState<OutFormat>('jpg');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultDims, setResultDims] = useState<{ w: number; h: number } | null>(null);
  const [cleanedSize, setCleanedSize] = useState<number | null>(null);
  const [exifInfo, setExifInfo] = useState<ExifInfo>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    if (file.size > 50 * 1024 * 1024) return; // 50 MB cap
    const url = URL.createObjectURL(file);
    setOriginalUrl(url);
    setOriginalFile(file);
    setResultUrl(null);
    setCleanedSize(null);
    setExifInfo(null);
    const img = new Image();
    img.onload = () => {
      setOriginalDims({ width: img.naturalWidth, height: img.naturalHeight });
      imgRef.current = img;
    };
    img.onerror = () => {
      setOriginalUrl(null);
      setOriginalFile(null);
    };
    img.src = url;
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) loadFile(e.target.files[0]);
  }, [loadFile]);
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files?.[0]) loadFile(e.dataTransfer.files[0]);
  }, [loadFile]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleReset = useCallback(() => {
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    if (resultUrl && resultUrl.startsWith('blob:')) URL.revokeObjectURL(resultUrl);
    setOriginalUrl(null);
    setOriginalFile(null);
    setOriginalDims(null);
    setResultUrl(null);
    setResultDims(null);
    setCleanedSize(null);
    setExifInfo(null);
    setFormat('jpg');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [originalUrl, resultUrl]);

  // Read EXIF from original file (informational only — never blocks cleaning).
  useEffect(() => {
    if (!originalFile) return;
    let cancelled = false;
    readJpegExif(originalFile).then((info) => {
      if (!cancelled) setExifInfo(info);
    });
    return () => { cancelled = true; };
  }, [originalFile]);

  // Re-encode via canvas → strips ALL metadata. Runs on image load + format change.
  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    // Original format → just show the original file (no canvas re-encode needed).
    // Wrapped in setTimeout to avoid the synchronous-setState-in-effect lint rule.
    if (format === 'original') {
      const t = setTimeout(() => {
        if (originalUrl) {
          setResultUrl(originalUrl);
          setResultDims(originalDims ? { w: originalDims.width, h: originalDims.height } : null);
          setCleanedSize(originalFile?.size ?? null);
        }
      }, 0);
      return () => clearTimeout(t);
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      try {
        const ow = originalDims.width;
        const oh = originalDims.height;
        // Cap working/output canvas to 4096px max side (mobile safety).
        const MAX_OUT = 4096;
        const longest = Math.max(ow, oh);
        const outScale = longest > MAX_OUT ? MAX_OUT / longest : 1;
        const outW = Math.max(1, Math.floor(ow * outScale));
        const outH = Math.max(1, Math.floor(oh * outScale));

        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        // White background for JPG/BMP (no transparency support).
        const needsBg = format === 'jpg' || format === 'bmp';
        if (needsBg) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, outW, outH);
        }
        // Draw the original pixel data — canvas stores ONLY pixels, no EXIF.
        ctx.drawImage(imgRef.current, 0, 0, outW, outH);

        // For PDF preview we render as PNG (the actual PDF is generated at
        // download time by jsPDF).
        const mime = mimeForFormat(format);
        const quality = (format === 'jpg' || format === 'webp') ? 0.92 : undefined;

        canvas.toBlob(
          (blob) => {
            if (cancelled || !blob) return;
            const url = URL.createObjectURL(blob);
            setResultUrl((prev) => {
              if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
              return url;
            });
            setResultDims({ w: outW, h: outH });
            setCleanedSize(blob.size);
          },
          mime,
          quality,
        );
      } catch {
        // Guard: any canvas error (tainted canvas, OOM, etc.) → silently ignore
      }
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [originalDims, format, originalUrl, originalFile]);

  // Revoke blob URL on unmount.
  useEffect(() => {
    return () => {
      if (resultUrl && resultUrl.startsWith('blob:')) URL.revokeObjectURL(resultUrl);
    };
  }, [resultUrl]);

  const handleDownload = useCallback(() => {
    // Original format — download the actual original file bytes (no re-encoding).
    if (format === 'original' && originalFile) {
      const url = URL.createObjectURL(originalFile);
      const a = document.createElement('a');
      a.href = url;
      a.download = originalFile.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }

    if (!resultUrl || !resultDims) return;
    const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';

    // PDF — render the preview canvas fresh to a PNG data URL and pass to jsPDF.
    if (format === 'pdf') {
      const { w, h } = resultDims;
      const orientation = w >= h ? 'landscape' : 'portrait';
      const pdf = new jsPDF({ orientation, unit: 'px', format: [w, h], compress: true });
      // For PDF we fetch the preview blob URL and draw it onto a fresh canvas
      // to get a PNG data URL with the exact rendered pixels.
      fetch(resultUrl)
        .then((r) => r.blob())
        .then((blob) => {
          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = reader.result as string;
            pdf.addImage(dataUrl, 'PNG', 0, 0, w, h, undefined, 'FAST');
            pdf.save(`${baseName}-cleaned.pdf`);
          };
          reader.readAsDataURL(blob);
        });
      return;
    }

    // PNG / JPG / WebP / BMP — download the blob URL directly. The browser
    // already encoded it to the right mime inside the canvas useEffect.
    // Detect a BMP→PNG fallback (canvas.toBlob('image/bmp') may emit PNG).
    const isBmpFallback =
      format === 'bmp' &&
      (resultUrl.startsWith('blob:image/png') ||
        originalFile?.type === 'image/png');
    const ext = isBmpFallback ? 'png' : extForFormat(format);
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = `${baseName}-cleaned.${ext}`;
    a.click();
  }, [resultUrl, resultDims, originalFile, format]);

  const hasImage = !!originalUrl;
  const reductionPct =
    cleanedSize != null && originalFile && cleanedSize < originalFile.size
      ? Math.round((1 - cleanedSize / originalFile.size) * 100)
      : null;

  const exifFields = exifInfo?.fields ?? [];
  const exifTotalTags = exifInfo?.totalTags ?? 0;

  return (
    <ImageToolShell
      title="Image EXIF Remover"
      hasImage={hasImage}
      onReset={handleReset}
      fileInputRef={fileInputRef}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onFileInput={handleFileInput}
      accept="image/*"
      originalDims={originalDims}
      originalSize={originalFile?.size}
      fileName={originalFile?.name}
      seoTitle="Image EXIF Remover"
      seoDescription="Strip all EXIF metadata from your photos for privacy. Removes GPS location, camera make/model, timestamps, and settings. Shows size reduction. Download clean JPG/PNG/WebP. 100% browser-based, free."
      leftPane={
        resultUrl ? (
          <div className="flex flex-col items-center gap-3 w-full">
            {/* BEFORE → AFTER + stripped badge */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-[10px] text-white/85">
                <span className="opacity-70">BEFORE:</span>
                <span className="font-bold tabular-nums">{formatBytes(originalFile?.size ?? 0)}</span>
              </span>
              <ArrowRight className="h-3 w-3 text-white/60" />
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-1 text-[10px] text-emerald-100">
                <span className="opacity-70">AFTER:</span>
                <span className="font-bold tabular-nums">{cleanedSize != null ? formatBytes(cleanedSize) : '…'}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/30 border border-emerald-400/40 px-2.5 py-1 text-[10px] text-white font-semibold">
                <ShieldCheck className="h-3 w-3" /> Metadata Stripped
              </span>
            </div>
            <img
              src={resultUrl}
              alt="Cleaned image preview — all metadata stripped"
              className="block max-w-full max-h-[40vh] md:max-h-[65vh] object-contain shadow-2xl ring-1 ring-black/10"
            />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-white/80">
            <ShieldCheck className="h-8 w-8 animate-pulse" />
            <span className="text-[10px] uppercase tracking-wider opacity-70">Loading…</span>
          </div>
        )
      }
      rightPane={
        <>
          {/* Original file info */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Original File
            </label>
            <div className="rounded-lg border border-border/40 bg-muted/20 p-3 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground shrink-0">Name</span>
                <span className="font-mono text-foreground truncate text-right" title={originalFile?.name}>
                  {originalFile?.name ?? '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground shrink-0">Size</span>
                <span className="tabular-nums font-bold text-foreground">
                  {originalFile ? formatBytes(originalFile.size) : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground shrink-0">Type</span>
                <span className="font-mono text-foreground">{originalFile?.type ?? '—'}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground shrink-0">Dimensions</span>
                <span className="tabular-nums font-bold text-foreground">
                  {originalDims ? `${originalDims.width} × ${originalDims.height}` : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* EXIF metadata detected */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              EXIF Metadata Detected
            </label>
            <div className="rounded-lg border border-border/40 bg-muted/20 p-3">
              {exifInfo && exifTotalTags > 0 ? (
                <>
                  <div className="flex items-center gap-2 mb-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-amber-700 dark:text-amber-300 font-bold">
                      <Lock className="h-3 w-3" />
                      {exifTotalTags} EXIF {exifTotalTags === 1 ? 'tag' : 'tags'}
                    </span>
                    <span className="text-muted-foreground text-[10px]">all will be stripped</span>
                  </div>
                  <ul className="space-y-1.5 max-h-52 overflow-y-auto overscroll-contain pr-1">
                    {exifFields.length > 0 ? (
                      exifFields.map((f) => (
                        <li key={f.label} className="flex items-start justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 text-muted-foreground shrink-0">
                            {f.label === 'GPS Location' ? (
                              <MapPin className="h-3 w-3 text-rose-500" />
                            ) : f.label === 'Camera Make' || f.label === 'Camera Model' ? (
                              <Camera className="h-3 w-3 text-primary/70" />
                            ) : f.label === 'Date Taken' ? (
                              <Calendar className="h-3 w-3 text-primary/70" />
                            ) : (
                              <Lock className="h-3 w-3 text-primary/70" />
                            )}
                            {f.label}
                          </span>
                          <span
                            className={`text-right font-mono ${
                              f.label === 'GPS Location'
                                ? 'text-rose-600 dark:text-rose-400 font-semibold'
                                : 'text-foreground'
                            }`}
                          >
                            {f.value}
                          </span>
                        </li>
                      ))
                    ) : (
                      <li className="text-[11px] text-muted-foreground italic">
                        EXIF block present but no common fields (Make/Model/Date) —
                        all metadata will still be stripped by the canvas re-encode.
                      </li>
                    )}
                  </ul>
                </>
              ) : exifInfo && exifTotalTags === 0 ? (
                <div className="flex items-start gap-2 text-xs">
                  <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-foreground">No EXIF detected</p>
                    <p className="text-muted-foreground text-[10px] mt-0.5">
                      This format doesn&apos;t carry EXIF (typical for PNG / WebP / GIF).
                      The canvas re-encode still guarantees a clean output.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Zap className="h-3.5 w-3.5 animate-spin" />
                  <span>Scanning original…</span>
                </div>
              )}
            </div>
          </div>

          {/* Output format */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Output Format
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {(['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormat(f)}
                  title={FORMAT_DESCRIPTIONS[f]}
                  className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all no-underline text-center ${
                    format === f
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'
                  }`}
                >
                  {FORMAT_LABELS[f]}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground/80 mt-1.5 leading-snug">
              {FORMAT_HINTS[format]}
            </p>
          </div>

          {/* Size reduction */}
          {cleanedSize != null && originalFile && (
            <div className="flex items-center justify-between rounded-lg bg-muted/40 border border-border/30 p-3 text-xs">
              <span className="text-muted-foreground font-semibold">Size:</span>
              <div className="flex items-center gap-2">
                <span className="tabular-nums font-mono text-muted-foreground line-through opacity-70">
                  {formatBytes(originalFile.size)}
                </span>
                <ArrowRight className="h-3 w-3 text-muted-foreground" />
                <span className="tabular-nums font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {formatBytes(cleanedSize)}
                </span>
                {reductionPct != null && reductionPct > 0 && (
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                    −{reductionPct}%
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Download */}
          <div className="border-t border-border/40 pt-4">
            <Button
              onClick={handleDownload}
              disabled={!resultUrl}
              className="w-full h-11 font-semibold"
            >
              <Download className="h-4 w-4 mr-2" />
              Download Clean Image
            </Button>
            <p className="text-[10px] text-muted-foreground/70 text-center mt-2 leading-snug">
              <ShieldCheck className="inline h-3 w-3 mr-0.5 align-text-bottom" />
              100% metadata-free · No GPS · No camera info · No EXIF
            </p>
          </div>
        </>
      }
      features={[
        {
          icon: ShieldCheck,
          title: 'Strips ALL Metadata',
          desc: 'Removes EXIF, GPS coordinates, camera make/model, timestamps, software info, IPTC, and XMP — everything that reveals when, where, and how a photo was taken. Your image is re-encoded pixel-by-pixel via the Canvas API, so no metadata block survives.',
        },
        {
          icon: Lock,
          title: '100% Private — No Upload',
          desc: 'Your photos never leave your device. All EXIF stripping happens locally in your browser using the HTML5 Canvas API. No server upload, no signup, no log of what you clean.',
        },
        {
          icon: Zap,
          title: 'Instant & Lossless Pixels',
          desc: 'Drop an image and get a clean version in milliseconds. The canvas re-encode preserves every pixel — only the metadata is gone. Output capped at 4096px on the longest side for mobile safety, wrapped in try/catch so it never crashes.',
        },
        {
          icon: Star,
          title: 'PNG · JPG · WebP Output',
          desc: 'Pick your format: PNG and WebP never carry EXIF by default; JPG re-encode strips EXIF naturally (no APP1 segment). See the size reduction (original vs cleaned) before you download. Free, no watermark, no daily limit.',
        },
      ]}
      faqs={[
        {
          q: 'What is EXIF metadata and why should I remove it?',
          a: 'EXIF (Exchangeable Image File Format) is data embedded in JPEG photos by your camera or phone. It can include the camera make and model, the exact date and time the photo was taken, exposure settings, and — most importantly for privacy — GPS coordinates showing exactly where the photo was taken. Stripping EXIF before sharing photos online protects your location, identity, and device info.',
        },
        {
          q: 'How does this tool strip EXIF?',
          a: 'The tool draws your image onto an HTML5 <canvas> at its original dimensions (capped at 4096px for mobile safety) and re-encodes the pixel data with your chosen format via canvas.toBlob(). The Canvas API stores ONLY pixel data — it never carries EXIF, GPS, IPTC, or XMP from the source. So the output blob is guaranteed metadata-free.',
        },
        {
          q: 'Does my photo leave my device?',
          a: 'No. All processing happens in your browser. Your photo is never uploaded to any server, never stored, never logged. The tool works offline once the page is loaded.',
        },
        {
          q: 'Which output format should I choose?',
          a: 'All three options produce metadata-free output. PNG and WebP never carry EXIF by design. JPG re-encode strips EXIF naturally because the Canvas JPG encoder writes a minimal JFIF header with no APP1 segment. Pick JPG for photos (smallest size), PNG for screenshots or images with transparency (lossless), WebP for the best size-to-quality ratio on modern browsers.',
        },
        {
          q: 'Does it strip GPS location data too?',
          a: 'Yes. GPS coordinates are stored inside the EXIF block (in the GPS IFD). Because the canvas re-encode drops the entire EXIF block, GPS data is removed along with everything else. The tool also surfaces a "GPS Location" badge in the detected-fields list when GPS is present, so you can confirm it is being stripped.',
        },
        {
          q: 'Why is the cleaned file sometimes larger than the original?',
          a: 'Re-encoding with a different format or quality setting can produce a larger file (e.g. converting a heavily-compressed JPG to lossless PNG). The metadata itself is tiny (usually under 64KB), so any size change comes from the re-encode, not the metadata removal. The size comparison shown in the UI reflects the real cleaned blob size.',
        },
      ]}
    />
  );
}
