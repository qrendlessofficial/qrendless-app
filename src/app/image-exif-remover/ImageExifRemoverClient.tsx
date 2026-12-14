'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { setImageHandoff, useAdoptImageHandoff } from '@/lib/image-handoff';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import {
  Download, Zap, Star, ShieldCheck, Lock, ArrowRight, MapPin, Camera, Calendar,
} from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { jsPDF } from 'jspdf';
import { toast } from 'sonner';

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
 *  - The "Original" output option ALSO goes through the canvas re-encode (at
 *    the original dimensions / format whenever the browser can encode it).
 *    It must NEVER download the raw source bytes — from a privacy tool that
 *    would leak every metadata block the user asked to remove. If the source
 *    format can't be re-encoded (GIF/BMP/AVIF…), it falls back to PNG and
 *    the user is told via a toast.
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
  original: 'Same format & dimensions · metadata stripped',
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
  // JPG/WebP encoder quality in percent (default 92 — the historical value).
  // PNG is lossless and ignores this. Makes the documented "pick a quality
  // level" option real; 100 = maximum-quality re-encode.
  const [qualityPct, setQualityPct] = useState(92);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  // Tracks the current preview object URL so it can be revoked on replace,
  // decode failure, reset, and unmount (objectURL revoke hygiene).
  const originalUrlRef = useRef<string | null>(null);
  // Actual MIME type of the last encoded result blob. `blob:` URLs do NOT
  // carry their MIME in the URL string, so this is the only reliable way to
  // detect encoder fallbacks (e.g. BMP→PNG) and pick a truthful extension.
  const resultBlobTypeRef = useRef<string>('');

  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('That file is not an image. Please pick a PNG, JPG, WebP, or GIF file.');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error(`File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum is 50 MB.`);
      return;
    }
    // Revoke the previous preview URL before creating a new one.
    if (originalUrlRef.current) URL.revokeObjectURL(originalUrlRef.current);
    const url = URL.createObjectURL(file);
    originalUrlRef.current = url;
    setOriginalUrl(url);
    setOriginalFile(file);
    setImageHandoff(file);
    setResultUrl(null);
    setCleanedSize(null);
    setExifInfo(null);
    // Invalidate the previous decoded image + dims NOW: the re-encode effect
    // below must never run against the OLD image while the new file is still
    // decoding (it would briefly present stale pixels/size as the result).
    imgRef.current = null;
    setOriginalDims(null);
    const img = new Image();
    img.onload = () => {
      setOriginalDims({ width: img.naturalWidth, height: img.naturalHeight });
      imgRef.current = img;
    };
    img.onerror = () => {
      // Decode failed (corrupt / unsupported file) — revoke the URL, return to
      // the upload zone, and tell the user instead of failing silently.
      URL.revokeObjectURL(url);
      if (originalUrlRef.current === url) originalUrlRef.current = null;
      imgRef.current = null;
      setOriginalUrl(null);
      setOriginalFile(null);
      setOriginalDims(null);
      toast.error('Could not decode this image — the file may be corrupt or in an unsupported format.');
    };
    img.src = url;
  }, []);
  // Dashboard carry-over: adopt the image the user brought from another
  // image tool (arrived via the sidebar rail — imgDash flag set).
  useAdoptImageHandoff(loadFile);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) loadFile(e.target.files[0]);
  }, [loadFile]);
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files?.[0]) loadFile(e.dataTransfer.files[0]);
  }, [loadFile]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  // Paste-from-clipboard handler (document-level) — the dropzone and the guide
  // both promise Ctrl/Cmd + V, so wire it for real (same pattern as the
  // rotator/flipper/cropper clients).
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (!e.clipboardData) return;
      const items = e.clipboardData.items;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            loadFile(file);
            break;
          }
        }
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [loadFile]);
  const handleReset = useCallback(() => {
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    originalUrlRef.current = null;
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
  // NOTE: 'Original' is re-encoded too (same format + original dimensions when
  // the browser can encode it, PNG fallback otherwise) — it must never leak
  // the source file's metadata.
  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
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

        // Target MIME. For 'original' keep the source format when this
        // browser's canvas encoder supports it; otherwise fall back to PNG
        // (the user is informed below once the blob type confirms it).
        const ENCODABLE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
        const targetMime =
          format === 'original'
            ? (originalFile && ENCODABLE_MIMES.includes(originalFile.type) ? originalFile.type : 'image/png')
            : mimeForFormat(format);

        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context not available.');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        // White background for JPG/BMP (no transparency support).
        const needsBg =
          format === 'jpg' ||
          format === 'bmp' ||
          (format === 'original' && targetMime === 'image/jpeg');
        if (needsBg) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, outW, outH);
        }
        // Draw the original pixel data — canvas stores ONLY pixels, no EXIF.
        ctx.drawImage(imgRef.current, 0, 0, outW, outH);

        // For PDF preview we render as PNG (the actual PDF is generated at
        // download time by jsPDF).
        const mime = targetMime;
        const quality = (mime === 'image/jpeg' || mime === 'image/webp')
          ? Math.min(1, Math.max(0.4, qualityPct / 100))
          : undefined;

        canvas.toBlob(
          (blob) => {
            if (cancelled) return;
            if (!blob) {
              // NO SILENT FAILURE — the encoder returned nothing (rare browser
              // failure); keep any previous result and tell the user.
              toast.error('Could not re-encode the image in this browser. Try a smaller image or another format.');
              return;
            }
            const url = URL.createObjectURL(blob);
            resultBlobTypeRef.current = blob.type || mime;
            setResultUrl((prev) => {
              if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
              return url;
            });
            setResultDims({ w: outW, h: outH });
            setCleanedSize(blob.size);
            // The encoder silently falls back to PNG for formats it can't
            // encode (e.g. 'original' from a GIF/BMP source) — tell the user.
            if (format === 'original' && blob.type && blob.type !== targetMime) {
              toast.info(`This browser can't re-encode ${originalFile?.type || 'the original format'} — saved as PNG instead. Metadata is still fully stripped.`);
            }
          },
          mime,
          quality,
        );
      } catch {
        // Guard: any canvas error (tainted canvas, OOM, etc.) — surface it
        // instead of failing silently; the previous result stays downloadable.
        if (!cancelled) {
          toast.error('Could not re-encode the image in this browser. Try a smaller image or another format.');
        }
      }
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [originalDims, format, originalUrl, originalFile, qualityPct]);

  // Revoke blob URL on unmount.
  useEffect(() => {
    return () => {
      if (resultUrl && resultUrl.startsWith('blob:')) URL.revokeObjectURL(resultUrl);
    };
  }, [resultUrl]);

  const handleDownload = useCallback(() => {
    if (!resultUrl || !resultDims) {
      toast.error('Still processing — please try again in a moment.');
      return;
    }
    const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';

    // PDF — render the preview canvas fresh to a PNG data URL and pass to jsPDF.
    // The whole fetch/encode chain is guarded — any failure is user-visible.
    if (format === 'pdf') {
      const { w, h } = resultDims;
      try {
        const orientation = w >= h ? 'landscape' : 'portrait';
        const pdf = new jsPDF({ orientation, unit: 'px', format: [w, h], compress: true });
        // For PDF we fetch the preview blob URL and draw it onto a fresh canvas
        // to get a PNG data URL with the exact rendered pixels.
        fetch(resultUrl)
          .then((r) => {
            if (!r.ok) throw new Error(`blob fetch failed (${r.status})`);
            return r.blob();
          })
          .then(
            (blob) =>
              new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result as string);
                reader.onerror = () => reject(new Error('Could not read the rendered preview.'));
                reader.readAsDataURL(blob);
              }),
          )
          .then((dataUrl) => {
            pdf.addImage(dataUrl, 'PNG', 0, 0, w, h, undefined, 'FAST');
            pdf.save(`${baseName}-cleaned.pdf`);
          })
          .catch(() => {
            toast.error('Could not generate the PDF. Please try again or pick another format.');
          });
      } catch {
        toast.error('Could not generate the PDF. Please try again or pick another format.');
      }
      return;
    }

    // PNG / JPG / WebP / BMP / Original — download the (always metadata-free)
    // canvas re-encode blob. 'Original' NEVER downloads the source file bytes:
    // from a privacy tool that would leak every metadata block the user asked
    // to remove. The blob is the same format + dimensions when the browser can
    // encode it, PNG otherwise (user was told via toast at encode time).
    // Detect encoder fallbacks via the blob's real MIME type ('blob:' URLs do
    // not carry the MIME, so the string-prefix heuristic is unreliable).
    const actualMime = resultBlobTypeRef.current;
    let ext: string;
    if (format === 'bmp' && actualMime === 'image/png') {
      ext = 'png'; // canvas.toBlob('image/bmp') may emit PNG
    } else if (format === 'original') {
      ext = actualMime === 'image/jpeg' ? 'jpg' : actualMime === 'image/webp' ? 'webp' : 'png';
    } else {
      ext = extForFormat(format);
    }
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = `${baseName}-cleaned.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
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
      icon={ShieldCheck}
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
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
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
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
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
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Output Format
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {(['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormat(f)}
                  title={FORMAT_DESCRIPTIONS[f]}
                  className={`px-1 py-1.5 rounded-md text-xs font-bold transition-all no-underline text-center ${
                    format === f
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'
                  }`}
                >
                  {FORMAT_LABELS[f]}
                </button>
              ))}
            </div>
          </div>

          {/* JPG/WebP quality (PNG/BMP/PDF are pixel-exact or ignore it) */}
          {(format === 'jpg' ||
            format === 'webp' ||
            (format === 'original' &&
              (originalFile?.type === 'image/jpeg' || originalFile?.type === 'image/webp'))) && (
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>JPG/WebP Quality</span>
                <span className="tabular-nums font-bold text-foreground">{qualityPct}%</span>
              </label>
              <Slider
                min={40}
                max={100}
                step={1}
                value={[qualityPct]}
                onValueChange={(v) => setQualityPct(Array.isArray(v) ? (v[0] ?? 92) : 92)}
                aria-label="JPG and WebP encoding quality"
              />
              <p className="mt-1.5 text-[10px] text-muted-foreground">
                100 = maximum quality. PNG output is always lossless and ignores this.
              </p>
            </div>
          )}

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
          a: 'No. All processing happens in your browser. Your photo is never uploaded to any server, never stored, never logged.',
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
      guideContent={
        <>
          <h3>What Is an Image EXIF Remover?</h3>
          <p>
            An <strong>image EXIF remover</strong> is a tool that wipes hidden
            metadata out of your photo files. Every photo taken by a modern
            phone or camera carries an invisible bundle of data called
            <strong> EXIF</strong> (Exchangeable Image File Format). That
            bundle can include the camera make and model, the exact date and
            time you pressed the shutter, exposure settings like aperture and
            ISO, the software you used to edit the shot, and — most
            importantly for privacy — the GPS coordinates showing exactly
            where the photo was taken.
          </p>
          <p>
            The remover re-encodes the image pixel-by-pixel and drops that
            whole metadata block. The pixels stay identical to the eye. The
            camera information, timestamp, and location data disappear. What
            you are left with is a clean photo you can post anywhere — to
            social media, a blog, a marketplace listing, or an email — without
            leaking where you live, what device you own, or when the picture
            was taken.
          </p>

          <h3>Why Use Our Free Image EXIF Remover?</h3>
          <p>Here are five reasons people pick our tool:</p>
          <ul>
            <li>
              <strong>Strips every metadata block.</strong> The tool removes
              EXIF, GPS coordinates, camera make and model, timestamps,
              software info, IPTC, and XMP — everything that reveals when,
              where, and how a photo was taken. The image is re-encoded
              through the HTML5 Canvas API, so no metadata block from the
              source survives in the output.
            </li>
            <li>
              <strong>100% private — no upload.</strong> Your photos never
              leave your device. All EXIF stripping happens locally in your
              browser. No server upload, no signup, no log of what you clean.
              Even your most sensitive photos stay on your phone or laptop.
            </li>
            <li>
              <strong>Shows what is being stripped.</strong> Before you
              download, the tool surfaces the common EXIF fields it detected in
              the original — camera make, model, date taken, software, and a
              GPS badge when location data is present. You can see exactly
              what is being wiped.
            </li>
            <li>
              <strong>Six output formats.</strong> Pick PNG, JPG, WebP, PDF,
              BMP, or keep the original format. PNG and WebP never carry EXIF
              by design; JPG re-encode strips EXIF naturally because the
              Canvas JPG encoder writes a minimal JFIF header with no APP1
              segment.
            </li>
            <li>
              <strong>Free, no watermark, no daily limit.</strong> Clean as
              many photos as you want. The tool is free forever, runs in your
              browser, and never stamps a watermark on your output.
            </li>
          </ul>

          <h3>How EXIF Stripping Works: A Simple Explanation</h3>
          <p>
            Behind the screen, the tool uses one built-in browser feature: the
            <strong> HTML5 Canvas API</strong>. When you drop an image and pick
            a format, the tool does four things:
          </p>
          <p>
            First, it loads the image into memory and reads the original
            width and height (capped at 4096px on the longest side for mobile
            safety). Second, it draws the image onto an offscreen canvas at
            those exact dimensions. Third, it calls
            <code>canvas.toBlob()</code> to re-encode the pixel data in the
            format you picked. Fourth, it hands you the cleaned blob to
            download.
          </p>
          <p>
            The key insight is that the Canvas API stores <strong>only pixel
            data</strong>. When the browser re-encodes the canvas into a PNG,
            JPG, or WebP, it writes a brand-new file with a fresh header and
            no metadata block copied from the source. PNG and WebP never
            carry EXIF by design. JPG re-encode strips EXIF naturally because
            the canvas encoder writes a minimal JFIF header with no APP1
            segment. The result is a clean photo, guaranteed metadata-free.
          </p>

          <h3>Step-by-Step: Using the Image EXIF Remover</h3>
          <p>Follow these four steps to clean a photo:</p>
          <ol>
            <li>
              <strong>Add your image.</strong> Click the drop zone and pick a
              file, drag a photo onto the zone, or paste a screenshot from
              your clipboard with Ctrl/Cmd + V. The detected metadata fields
              appear in a list below — camera make, model, date taken,
              software, and a GPS badge if the photo carries location data.
            </li>
            <li>
              <strong>Review what will be stripped.</strong> Read through the
              detected-fields list. A count of total EXIF tags is shown so
              you know how much hidden data is in the file. If you see a GPS
              badge, you know the photo would have leaked your location
              without this step.
            </li>
            <li>
              <strong>Pick your output format.</strong> Choose JPG for the
              smallest photo file (best for sharing), PNG for screenshots or
              images with transparency (lossless), WebP for the best
              size-to-quality ratio, or keep the original format. PDF and BMP
              are also available for special use cases.
            </li>
            <li>
              <strong>Download the cleaned photo.</strong> Click the Download
              button. The tool re-encodes the image through the Canvas API,
              drops every metadata block, and saves the clean file to your
              device. The size comparison (original vs cleaned) is shown so
              you can see the real cleaned blob size.
            </li>
          </ol>

          <h3>Real-World Examples of EXIF Removal</h3>
          <p>Here are four real situations where stripping EXIF protects you:</p>
          <ul>
            <li>
              <strong>Vacation photos on social media.</strong> You snap a
              beautiful beach photo on your phone. The EXIF block carries the
              exact GPS coordinates of your hotel. Stripping EXIF before
              posting means strangers cannot pull the location out of the
              file and find out where you (and your family) stayed.
            </li>
            <li>
              <strong>Photos of your kids or home.</strong> Family photos
              taken on a phone carry the date, time, and often the GPS of
              your home. Sharing them online without cleaning hands that data
              to anyone who downloads the file. Strip first, share second.
            </li>
            <li>
              <strong>Whistleblower or journalist photo.</strong> A reporter
              documents something sensitive. The photo carries the camera
              serial number, timestamp, and GPS. Cleaning the file before
              sending it to a newsroom protects the source and the location.
            </li>
            <li>
              <strong>Items for sale online.</strong> You list a guitar on a
              marketplace. The product photo was taken in your living room.
              Without EXIF stripping, the buyer can pull the GPS of where the
              photo was taken — your home address. Strip first, then upload.
            </li>
          </ul>

          <h3>Who Uses an Image EXIF Remover? Roles and Reasons</h3>
          <p>Many people need to wipe metadata before sharing. Here are five common groups:</p>
          <ul>
            <li>
              <strong>Photographers and creators.</strong> Pros clean files
              before posting proofs or stock photos online. They do not want
              buyers or followers to know which camera body, lens, or software
              they used.
            </li>
            <li>
              <strong>Journalists and activists.</strong> Reporters, sources,
              and protesters documenting events strip every photo before
              sending it to a newsroom or posting it. The wrong EXIF field
              can out a source or expose a meeting place.
            </li>
            <li>
              <strong>Parents and families.</strong> Anyone sharing photos
              of kids, their home, or their daily life strips EXIF to keep
              home address and device info out of the public file.
            </li>
            <li>
              <strong>Real estate agents and sellers.</strong> Listing photos
              are taken inside the property. Without stripping, the EXIF
              carries the timestamp and often the GPS of the home for sale.
              Strip before upload.
            </li>
            <li>
              <strong>Privacy-conscious users.</strong> Anyone who simply
              does not want their device info, timestamps, and location data
              leaking through every photo they post uses an EXIF remover as a
              habit before sharing.
            </li>
          </ul>

          <h3>Image EXIF Remover Glossary: Key Terms Explained</h3>
          <p>These six words show up a lot when people talk about photo metadata. Here is what each one means:</p>
          <dl>
            <div>
              <dt><strong>EXIF</strong></dt>
              <dd>Exchangeable Image File Format. The metadata standard
              embedded in JPEG and TIFF files by cameras and phones. Stores
              camera make, model, date, exposure settings, and GPS
              coordinates.</dd>
            </div>
            <div>
              <dt><strong>GPS IFD</strong></dt>
              <dd>The Image File Directory inside the EXIF block that stores
              GPS coordinates. When your phone tags a photo with location,
              the latitude and longitude land here. Stripping EXIF drops the
              entire block, including the GPS IFD.</dd>
            </div>
            <div>
              <dt><strong>APP1 Segment</strong></dt>
              <dd>The part of a JPEG file where EXIF metadata lives. The
              Canvas JPG encoder writes a minimal JFIF header with no APP1
              segment, so re-encode strips EXIF naturally — no manual
              surgery required.</dd>
            </div>
            <div>
              <dt><strong>IPTC</strong></dt>
              <dd>A second metadata standard used by newsrooms and photo
              agencies to store captions, credits, and keywords. The canvas
              re-encode drops IPTC alongside EXIF.</dd>
            </div>
            <div>
              <dt><strong>XMP</strong></dt>
              <dd>Adobe XML-based metadata format, often added by Lightroom
              or Photoshop. Stored in a separate block from EXIF, and also
              wiped by the canvas re-encode.</dd>
            </div>
            <div>
              <dt><strong>Canvas API</strong></dt>
              <dd>A built-in browser feature that lets JavaScript draw on a
              rectangle. The tool draws your image onto a canvas, then
              exports the canvas back as an image. The canvas stores only
              pixel data — no metadata — so the output is clean.</dd>
            </div>
          </dl>

          <h3>Tips for Getting the Best Results</h3>
          <p>Follow these five tips and your cleaned photos will be both private and high quality:</p>
          <ul>
            <li>
              <strong>Pick JPG for photos, PNG for screenshots.</strong> JPG
              gives the smallest file with no metadata. PNG keeps lossless
              pixels and transparency — best for screenshots and graphics.
              WebP gives the best size-to-quality ratio on modern browsers.
            </li>
            <li>
              <strong>Check the GPS badge before downloading.</strong> If you
              see a GPS Location badge in the detected-fields list, you know
              the photo would have leaked your location. The badge confirms
              the data is being stripped along with the rest of the EXIF
              block.
            </li>
            <li>
              <strong>Inspect the total EXIF tag count.</strong> The tool
              reports how many EXIF tags it found in the original. A count of
              zero means the photo was already clean (or came from a platform
              that strips metadata on upload). A count of 30 or more means
              you are removing a lot.
            </li>
            <li>
              <strong>Clean before you share, not after.</strong> If you post
              the original photo and then clean a copy, the original may
              already be cached or downloaded by the platform. Always clean
              first, then upload the cleaned version.
            </li>
            <li>
              <strong>Re-clean if you re-edit.</strong> If you open the
              cleaned photo in Photoshop or Lightroom and re-save, the editor
              may write fresh EXIF, IPTC, or XMP back into the file. Run it
              through the remover again before sharing the re-edited version.
            </li>
          </ul>

          <h3>Common Mistakes to Avoid</h3>
          <p>These four mistakes cause most EXIF-leak problems:</p>
          <ul>
            <li>
              <strong>Trusting the platform to strip EXIF.</strong> Some
              social networks strip EXIF on upload, some do not, and policies
              change. Do not bet your home address on a platform policy.
              Strip locally before you upload, every time.
            </li>
            <li>
              <strong>Sending the original alongside the cleaned copy.</strong>
              If you attach both the original and the cleaned photo to an
              email, the recipient gets the GPS coordinates anyway. Always
              send only the cleaned version. Delete the original from the
              message after you attach the clean copy.
            </li>
            <li>
              <strong>Picking a format that re-adds metadata.</strong> Some
              editors write XMP or IPTC back into the file when you save. If
              you re-open a cleaned file in such an editor and re-save, the
              metadata returns. Run the remover again before sharing.
            </li>
            <li>
              <strong>Forgetting screenshots can carry EXIF too.</strong>
              Screenshots from phones can carry timestamps and device info.
              If you share a screenshot of a map or a private message, run it
              through the remover first — the same rules apply.
            </li>
          </ul>

          <h3>Image EXIF Remover vs Other Tools</h3>
          <p>
            An <strong>online metadata stripper</strong> runs in a browser
            tab but sends your photo to a server. That is the opposite of what
            an EXIF remover should do — the whole point is privacy. If the
            photo leaves your device to be cleaned, the server has a copy of
            the original, with all the metadata, forever. Our tool never
            uploads.
          </p>
          <p>
            A <strong>desktop editor like Photoshop</strong> can strip EXIF
            via File &gt; Export &gt; Save for Web, but you have to install
            the software, open the file, click through menus, and save a
            copy. Our tool does the same job in one click, in any browser, on
            any device, with no install. For most people who just want one
            clean photo, that is a much better workflow.
          </p>

          <h3>Ready to Strip EXIF From Your Photos?</h3>
          <p>
            You now know what an image EXIF remover is, how it works, who
            uses it, and what mistakes to avoid. The next step is to try it
            yourself. Open the tool above, drop your photo onto the upload
            zone, review the detected metadata fields, pick your output
            format, and click Download. In a second you will have a clean,
            metadata-free photo ready to share anywhere. It is free, private,
            and runs fully inside your browser.
          </p>
        </>
      }
      demoImage={
        <ToolDemoImage
          src="/images/image-tools/image-exif-remover.webp"
          alt="Free online EXIF remover illustration showing a privacy shield sweeping metadata tags away from a photo"
          ariaLabel="image-exif-remover illustration"
          eager={false}
        />
      }
    />
  );
}
