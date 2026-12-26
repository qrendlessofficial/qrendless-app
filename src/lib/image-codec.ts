/**
 * image-codec.ts — universal browser-based image codec engine.
 *
 * Powers /image-compressor/ and /image-converter/ (and reusable by any other
 * image tool). Fully client-side: files never leave the device.
 *
 * ─── CSP-COMPATIBILITY (updated by the CSP audit 2026-12) ──────────────────
 * The site ships a hardened CSP (public/_headers):
 *   • script-src now carries 'wasm-unsafe-eval' — WebAssembly compiles fine.
 *     (Before the audit it was missing, which blocked every WASM codec —
 *      verified and fixed. JS eval() stays forbidden: no 'unsafe-eval'.)
 *   • connect-src allows cdn.jsdelivr.net → fetch() of library source works.
 *   • worker-src allows blob: → pure-JS code fetched as TEXT can be executed
 *     inside a Blob-URL Worker (verified: UTIF round-trips encode+decode).
 * Therefore the engine uses exactly four mechanisms, all CSP-safe:
 *   1. Native browser decode/encode (Canvas / createImageBitmap / ImageDecoder)
 *   2. Pure-JS encoders bundled at build time (gifenc) or hand-rolled (BMP,
 *      ICO, SVG container)
 *   3. Pure-JS libraries fetched as text + executed in a Blob Worker (UTIF
 *      for TIFF decode/encode — the tesseract.js pattern)
 *   4. Bundled WASM codecs compiled under 'wasm-unsafe-eval' (@jsquash/avif
 *      for AVIF encode — the wasm binary ships same-origin via the bundler,
 *      zero CDN script execution)
 *
 * ─── FORMAT MATRIX (honest capabilities) ───
 *   Input  (decode): JPEG/JFIF, PNG/APNG, GIF (static+animated), WebP
 *                    (static+animated), BMP, ICO/CUR, SVG, AVIF, TIFF/TIF,
 *                    HEIC/HEIF (Safari/iOS native decode), JXL (no browser
 *                    decodes it natively today → honest per-file error)
 *   Output (encode): JPEG, PNG, WebP (Chromium/Safari; detected at runtime),
 *                    GIF (static + animated passthrough), BMP, ICO, TIFF,
 *                    SVG (raster-embedded), PDF (jsPDF), AVIF (@jsquash/avif
 *                    WASM encoder, quality 1-100)
 *   NOT encodable by any browser codec today: HEIC, JXL → the UI shows these
 *   as decode-only with a clear reason.
 */

import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import { sanitizeFilename } from '@/lib/qr-generator';

// ─── Public types ────────────────────────────────────────────────────────────

export type ImgFormatId =
  | 'jpeg' | 'png' | 'webp' | 'gif' | 'bmp'
  | 'tiff' | 'avif' | 'svg' | 'ico' | 'heic' | 'jxl' | 'pdf';

export type ImgFormatDef = {
  id: ImgFormatId;
  /** Display label, e.g. "JPEG". */
  label: string;
  /** File extension used for downloads. */
  ext: string;
  mime: string;
  /** True when the engine can re-encode to this format in the browser. */
  encodable: boolean;
  /** True when the format supports lossy quality control. */
  lossy?: boolean;
  /** True when transparent pixels survive the round trip. */
  alpha?: boolean;
  /** True when the format can carry animation (decode side). */
  animatedIn?: boolean;
  /** Honest one-line capability note for the UI. */
  note: string;
};

export const IMG_FORMATS: ImgFormatDef[] = [
  { id: 'jpeg', label: 'JPEG', ext: 'jpg', mime: 'image/jpeg', encodable: true, lossy: true, note: 'Smallest photos. No transparency.' },
  { id: 'png', label: 'PNG', ext: 'png', mime: 'image/png', encodable: true, alpha: true, note: 'Lossless. Keeps transparency.' },
  { id: 'webp', label: 'WebP', ext: 'webp', mime: 'image/webp', encodable: true, lossy: true, alpha: true, animatedIn: true, note: 'Modern, tiny. Keeps transparency.' },
  { id: 'gif', label: 'GIF', ext: 'gif', mime: 'image/gif', encodable: true, alpha: true, animatedIn: true, note: '256 colors. Animation kept GIF-to-GIF.' },
  { id: 'bmp', label: 'BMP', ext: 'bmp', mime: 'image/bmp', encodable: true, note: 'Uncompressed archive format.' },
  { id: 'tiff', label: 'TIFF', ext: 'tif', mime: 'image/tiff', encodable: true, alpha: true, note: 'Print/scanning. First page decoded.' },
  { id: 'ico', label: 'ICO', ext: 'ico', mime: 'image/x-icon', encodable: true, alpha: true, note: 'Favicon/desktop icon. Max 256px.' },
  { id: 'svg', label: 'SVG', ext: 'svg', mime: 'image/svg+xml', encodable: true, alpha: true, note: 'Vector container around the raster image.' },
  { id: 'pdf', label: 'PDF', ext: 'pdf', mime: 'application/pdf', encodable: true, note: 'One single-page PDF per image.' },
  { id: 'avif', label: 'AVIF', ext: 'avif', mime: 'image/avif', encodable: true, lossy: true, alpha: true, animatedIn: true, note: 'Smallest modern format. WASM encoder, keeps transparency. Slower on big photos.' },
  { id: 'heic', label: 'HEIC', ext: 'heic', mime: 'image/heic', encodable: false, alpha: true, note: 'Decode only — opens on iPhone/iPad/Mac (Safari). No maintained browser engine can write HEIC.' },
  { id: 'jxl', label: 'JPEG XL', ext: 'jxl', mime: 'image/jxl', encodable: false, alpha: true, note: 'Decode only — no current browser decodes JPEG XL natively.' },
];

export const IMG_FORMAT_BY_ID: Record<ImgFormatId, ImgFormatDef> = IMG_FORMATS.reduce(
  (acc, f) => { acc[f.id] = f; return acc; },
  {} as Record<ImgFormatId, ImgFormatDef>,
);

/** Source formats a File can be decoded from (everything in the catalog minus the PDF pseudo-format). */
export const DECODABLE_FORMATS: ImgFormatId[] = [
  'jpeg', 'png', 'webp', 'gif', 'bmp', 'tiff', 'avif', 'svg', 'ico', 'heic', 'jxl',
];

/** Formats offered as ENCODER targets in the UI. */
export const ENCODABLE_FORMATS: ImgFormatId[] = IMG_FORMATS.filter((f) => f.encodable).map((f) => f.id);

// ─── Small helpers ───────────────────────────────────────────────────────────

/** Human-readable byte size ("1.2 MB"). */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(bytes < 100 * 1024 * 1024 ? 2 : 1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

/** Path-safe output basename (no traversal, no extension). */
export function safeBaseName(fileName: string): string {
  return sanitizeFilename(fileName.replace(/\.[^.]+$/, '')) || 'image';
}

/** Yield to the event loop so the UI thread never locks up mid-batch. */
export function yieldToUI(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

// ─── Format sniffing (magic bytes first, extension fallback) ─────────────────

const EXT_MAP: Record<string, ImgFormatId> = {
  jpg: 'jpeg', jpeg: 'jpeg', jfif: 'jpeg', pjpeg: 'jpeg', pjp: 'jpeg',
  png: 'png', apng: 'png',
  gif: 'gif',
  webp: 'webp',
  bmp: 'bmp', dib: 'bmp',
  tif: 'tiff', tiff: 'tiff',
  avif: 'avif', heic: 'heic', heif: 'heic',
  ico: 'ico', cur: 'ico',
  svg: 'svg',
  jxl: 'jxl',
};

/**
 * Sniff the true container format from magic bytes, falling back to the file
 * extension and finally the browser-provided MIME. Returns null when the
 * bytes match no known image signature AND the extension is unknown.
 */
export function sniffImageFormat(bytes: Uint8Array, fileName: string, fileMime: string): ImgFormatId | null {
  const b = bytes;
  const u16 = (i: number) => (b[i] ?? 0) | ((b[i + 1] ?? 0) << 8);
  const ascii = (i: number, n: number) => String.fromCharCode(...Array.from(b.slice(i, i + n)));
  if (b.length >= 12) {
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
    if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
    if (ascii(0, 3) === 'GIF' && (ascii(3, 3) === '87a' || ascii(3, 3) === '89a')) return 'gif';
    if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') return 'webp';
    if (b[0] === 0x42 && b[1] === 0x4d) return 'bmp';
    if ((b[0] === 0x49 && b[1] === 0x49 && u16(2) === 0x2a) || (b[0] === 0x4d && b[1] === 0x4d && u16(2) === 0x2a00)) return 'tiff';
    if (b[0] === 0x00 && b[1] === 0x00 && (b[2] === 0x01 || b[2] === 0x02) && b[3] === 0x00) return 'ico';
    if (ascii(4, 4) === 'ftyp') {
      const brand = ascii(8, 4).toLowerCase();
      if (brand.startsWith('avif') || brand.startsWith('avis') || brand.startsWith('av01')) return 'avif';
      const heifBrands = ['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs', 'mif1', 'msf1', 'heif'];
      if (heifBrands.some((x) => brand === x || brand.startsWith(x))) return 'heic';
    }
    if (b[0] === 0xff && b[1] === 0x0a) return 'jxl';
    if (ascii(0, 4) === '\x00\x00\x00\x0c' && ascii(4, 4) === 'JXL ') return 'jxl';
  } else if (b.length >= 3) {
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
    if (b[0] === 0x42 && b[1] === 0x4d) return 'bmp';
  }
  // Text-based SVG: look for an <svg tag inside the first 1 KB.
  if (b.length >= 5) {
    const head = ascii(0, Math.min(1024, b.length));
    const trimmed = head.replace(/^\uFEFF/, '').trimStart();
    if (trimmed[0] === '<' && /<svg[\s>]/i.test(head)) return 'svg';
  }
  // Extension fallback (magic unknown / newer signatures).
  const ext = (fileName.split('.').pop() || '').toLowerCase();
  if (ext && EXT_MAP[ext]) return EXT_MAP[ext];
  const mime = (fileMime || '').toLowerCase();
  for (const f of IMG_FORMATS) {
    if (mime === f.mime) return f.id;
    if (mime.startsWith(`${f.mime.split('/')[0]}/`) && mime.includes(f.id)) return f.id;
  }
  return null;
}

// ─── UTIF (TIFF) Blob-Worker transport — CSP-safe (fetch text → blob worker) ─

const UTIF_URL = 'https://cdn.jsdelivr.net/npm/utif@3.1.0/UTIF.js';

const UTIF_WORKER_GLUE = `
;self.onmessage = function (e) {
  var d = e.data || {};
  try {
    if (d.op === 'decode') {
      var ifds = UTIF.decode(d.buf);
      if (!ifds || !ifds.length) throw new Error('No image found inside the TIFF file');
      UTIF.decodeImage(d.buf, ifds[0]);
      var rgba = UTIF.toRGBA8(ifds[0]);
      self.postMessage({ id: d.id, w: ifds[0].width, h: ifds[0].height, rgba: rgba, pages: ifds.length }, [rgba.buffer]);
    } else if (d.op === 'encode') {
      var tiff = UTIF.encodeImage(new Uint8Array(d.rgba), d.w, d.h);
      self.postMessage({ id: d.id, tiff: tiff }, [tiff]);
    } else {
      self.postMessage({ id: d.id, err: 'Unknown operation' });
    }
  } catch (err) {
    self.postMessage({ id: d.id, err: String(err && err.message || err) });
  }
};`;

type UtifWorker = {
  worker: Worker;
  decode: (buf: ArrayBuffer) => Promise<{ w: number; h: number; rgba: Uint8Array; pages: number }>;
  encode: (rgba: Uint8Array, w: number, h: number) => Promise<ArrayBuffer>;
  terminate: () => void;
};

let utifWorkerPromise: Promise<UtifWorker> | null = null;

async function getUtifWorker(): Promise<UtifWorker> {
  if (utifWorkerPromise) return utifWorkerPromise;
  utifWorkerPromise = (async () => {
    // connect-src allows cdn.jsdelivr.net — fetch the library as plain text.
    const res = await fetch(UTIF_URL);
    if (!res.ok) throw new Error(`Could not load the TIFF codec (${res.status})`);
    const src = await res.text();
    const url = URL.createObjectURL(new Blob([src + UTIF_WORKER_GLUE], { type: 'text/javascript' }));
    const worker = new Worker(url);
    URL.revokeObjectURL(url); // safe: the worker has already loaded its script
    let seq = 0;
    const pending = new Map<number, (v: never) => void>();
    worker.onmessage = (e: MessageEvent<{ id: number; err?: string } & Record<string, unknown>>) => {
      const resolve = pending.get(e.data.id) as unknown as (v: Record<string, unknown>) => void;
      if (!resolve) return;
      pending.delete(e.data.id);
      resolve(e.data as unknown as Record<string, unknown>);
    };
    worker.onerror = () => {
      // Surface a failed worker to every pending request, then allow a fresh one later.
      for (const resolve of pending.values()) {
        (resolve as unknown as (v: Record<string, unknown>) => void)({ err: 'The TIFF codec worker crashed' } as Record<string, unknown>);
      }
      pending.clear();
      utifWorkerPromise = null;
    };
    const call = <T>(msg: Record<string, unknown>, transfer: Transferable[]): Promise<T> =>
      new Promise<T>((resolve, reject) => {
        const id = ++seq;
        pending.set(id, resolve as unknown as (v: never) => void);
        worker.postMessage({ id, ...msg }, transfer);
        setTimeout(() => {
          if (pending.has(id)) {
            pending.delete(id);
            reject(new Error('TIFF processing timed out'));
          }
        }, 60_000);
      });
    return {
      worker,
      decode: async (buf: ArrayBuffer) => {
        const r = await call<{ w: number; h: number; rgba: Uint8Array; pages: number; err?: string }>({ op: 'decode', buf }, [buf]);
        if (r.err) throw new Error(r.err);
        return { w: r.w, h: r.h, rgba: r.rgba, pages: r.pages };
      },
      encode: async (rgba: Uint8Array, w: number, h: number) => {
        const copy = new Uint8Array(rgba); // transfer a private copy
        const r = await call<{ tiff: ArrayBuffer; err?: string }>({ op: 'encode', rgba: copy.buffer, w, h }, [copy.buffer]);
        if (r.err) throw new Error(r.err);
        return r.tiff;
      },
      terminate: () => worker.terminate(),
    };
  })();
  return utifWorkerPromise;
}

// ─── Native decode pipeline ──────────────────────────────────────────────────

export type DecodedImage = {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  format: ImgFormatId;
  /** Number of TIFF pages when the source was a multi-page TIFF. */
  tiffPages?: number;
};

function canvasFromImageBitmapOrImageData(
  source: ImageBitmap | ImageData,
  width: number,
  height: number,
): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  if ('data' in source && source instanceof ImageData) ctx.putImageData(source, 0, 0);
  else ctx.drawImage(source as ImageBitmap, 0, 0);
  return canvas;
}

async function decodeNative(blob: Blob): Promise<{ canvas: HTMLCanvasElement; width: number; height: number }> {
  // createImageBitmap is the fastest + lowest-memory path and applies EXIF
  // orientation. Try the explicit orientation option first, then plain.
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  } catch {
    try {
      bitmap = await createImageBitmap(blob);
    } catch {
      bitmap = null;
    }
  }
  if (bitmap) {
    const canvas = canvasFromImageBitmapOrImageData(bitmap, bitmap.width, bitmap.height);
    bitmap.close();
    if (canvas) return { canvas, width: canvas.width, height: canvas.height };
  }
  // Fallback: classic Image element (covers older browsers + odd containers).
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('This browser could not decode the image'));
      el.src = url;
    });
    const w = img.naturalWidth || 0;
    const h = img.naturalHeight || 0;
    if (w > 0 && h > 0) {
      const canvas = canvasFromImageBitmapOrImageData(img as unknown as ImageBitmap, w, h);
      if (canvas) return { canvas, width: w, height: h };
    }
    // SVG without intrinsic size — rasterize at a sane default box.
    const vw = 1024;
    const vh = 1024;
    const canvas = canvasFromImageBitmapOrImageData(img as unknown as ImageBitmap, vw, vh);
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, vw, vh);
      return { canvas, width: vw, height: vh };
    }
    throw new Error('This browser could not decode the image');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** ImageDecoder-based fallback for containers createImageBitmap rejects (some AVIF/HEIC builds). */
async function decodeViaImageDecoder(blob: Blob, mime: string): Promise<{ canvas: HTMLCanvasElement; width: number; height: number } | null> {
  const DecoderCtor = getImageDecoderCtor();
  if (!DecoderCtor) return null;
  try {
    const supported = await DecoderCtor.isTypeSupported(mime).catch(() => false);
    if (!supported) return null;
    const data = await blob.arrayBuffer();
    const decoder = new DecoderCtor({ data, type: mime });
    await decoder.tracks.ready.catch(() => undefined);
    const { image } = await decoder.decode({ frameIndex: 0 });
    const w = image.displayWidth || image.codedWidth;
    const h = image.displayHeight || image.codedHeight;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) { image.close(); return null; }
    ctx.drawImage(image as unknown as CanvasImageSource, 0, 0);
    image.close();
    return { canvas, width: w, height: h };
  } catch {
    return null;
  }
}

/** SVG size extraction: declared width/height, else viewBox, else 1024x1024. */
function svgRasterSize(text: string): { w: number; h: number } {
  const widthAttr = /<svg[^>]*\bwidth\s*=\s*["']?([\d.]+)/i.exec(text);
  const heightAttr = /<svg[^>]*\bheight\s*=\s*["']?([\d.]+)/i.exec(text);
  if (widthAttr && heightAttr) {
    const w = Math.round(parseFloat(widthAttr[1]));
    const h = Math.round(parseFloat(heightAttr[1]));
    if (w > 0 && h > 0) return { w: Math.min(w, 4096), h: Math.min(h, 4096) };
  }
  const viewBox = /<svg[^>]*\bviewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(text);
  if (viewBox) {
    const w = Math.round(parseFloat(viewBox[1]));
    const h = Math.round(parseFloat(viewBox[2]));
    if (w > 0 && h > 0) return { w: Math.min(w, 4096), h: Math.min(h, 4096) };
  }
  return { w: 1024, h: 1024 };
}

/** Animated frame data (ImageDecoder, Chromium). Durations are milliseconds. */
export type DecodedAnimation = {
  width: number;
  height: number;
  frames: ImageData[];
  delaysMs: number[];
};

/** ImageDecoder data accepts ArrayBuffer or ReadableStream (NOT Blob) — WebCodecs spec. */
type ImageDecoderInitData = BufferSource | ReadableStream;

interface ImageDecoderLike {
  tracks: { ready: Promise<unknown>; selectedTrack: { frameCount: number } | null };
  decode: (opts: { frameIndex: number }) => Promise<{ image: VideoFrame }>;
  completed: Promise<unknown>;
}

interface ImageDecoderCtor {
  new (init: { data: ImageDecoderInitData; type: string }): ImageDecoderLike;
  isTypeSupported: (type: string) => Promise<boolean>;
}

function getImageDecoderCtor(): ImageDecoderCtor | null {
  const ctor = (window as unknown as { ImageDecoder?: ImageDecoderCtor }).ImageDecoder;
  return ctor ?? null;
}

const MAX_ANIMATION_FRAMES = 240;

export async function decodeAnimation(file: File, mime: string): Promise<DecodedAnimation | null> {
  const DecoderCtor = getImageDecoderCtor();
  if (!DecoderCtor) return null;
  try {
    const data = await file.arrayBuffer();
    const decoder = new DecoderCtor({ data, type: mime });
    await decoder.tracks.ready.catch(() => undefined);
    const track = decoder.tracks.selectedTrack;
    if (!track || track.frameCount <= 1) return null;
    await decoder.completed.catch(() => undefined);
    const count = Math.min(Math.max(track.frameCount, 1), MAX_ANIMATION_FRAMES);
    const frames: ImageData[] = [];
    const delaysMs: number[] = [];
    let width = 0;
    let height = 0;
    for (let i = 0; i < count; i++) {
      const { image } = await decoder.decode({ frameIndex: i });
      const w = image.displayWidth || image.codedWidth;
      const h = image.displayHeight || image.codedHeight;
      if (!width) { width = w; height = h; }
      const tmp = document.createElement('canvas');
      tmp.width = w;
      tmp.height = h;
      const ctx = tmp.getContext('2d', { willReadFrequently: true });
      if (!ctx) { image.close(); break; }
      ctx.drawImage(image as unknown as CanvasImageSource, 0, 0);
      image.close();
      frames.push(ctx.getImageData(0, 0, w, h));
      // duration hint (microseconds) when the browser exposes it
      const d = (image as unknown as { duration?: number }).duration;
      delaysMs.push(Math.max(20, Math.round((d ?? 100_000) / 1000)));
      if (i % 8 === 0) await yieldToUI();
    }
    if (frames.length === 0) return null;
    return { width, height, frames, delaysMs };
  } catch {
    return null;
  }
}

/**
 * Decode ANY supported input file into a rasterized canvas.
 * Throws Error with an honest, user-facing message on failure.
 */
export async function decodeImageFile(file: File): Promise<DecodedImage> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const format = sniffImageFormat(bytes, file.name, file.type);
  if (!format) {
    throw new Error('Not a recognized image file. Supported: JPG, PNG, WebP, GIF, BMP, TIFF, AVIF, SVG, ICO, HEIC.');
  }
  if (format === 'svg') {
    const text = new TextDecoder().decode(bytes.slice(0, Math.min(bytes.length, 2 * 1024 * 1024)));
    const size = svgRasterSize(text);
    const { canvas } = await decodeNative(file);
    // Rasterize at the declared size when the browser's natural size is the
    // 300x150 default fallback; otherwise keep the natural raster.
    if (canvas.width <= 300 && canvas.height <= 150 && (size.w > 300 || size.h > 150)) {
      const scaled = document.createElement('canvas');
      scaled.width = size.w;
      scaled.height = size.h;
      const url = URL.createObjectURL(file);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('The SVG file could not be read'));
          el.src = url;
        });
        const ctx = scaled.getContext('2d');
        ctx?.drawImage(img, 0, 0, size.w, size.h);
        return { canvas: scaled, width: size.w, height: size.h, format };
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    return { canvas, width: canvas.width, height: canvas.height, format };
  }
  if (format === 'tiff') {
    const utif = await getUtifWorker();
    const copy = buf.slice(0);
    const out = await utif.decode(copy);
    if (out.w <= 0 || out.h <= 0) throw new Error('The TIFF file contains no decodable page');
    const rgbaClamped = new Uint8ClampedArray(out.rgba.buffer as ArrayBuffer, out.rgba.byteOffset, out.w * out.h * 4);
    const data = new ImageData(rgbaClamped, out.w, out.h);
    const canvas = canvasFromImageBitmapOrImageData(data, out.w, out.h);
    if (!canvas) throw new Error('The TIFF image is too large for this browser to process');
    return { canvas, width: out.w, height: out.h, format, tiffPages: out.pages };
  }
  // Native containers: JPEG, PNG, GIF, WebP, BMP, ICO, AVIF (+ HEIC on Safari).
  const blob = new Blob([buf], { type: file.type || IMG_FORMAT_BY_ID[format].mime });
  try {
    return { ...(await decodeNative(blob)), format };
  } catch (err) {
    const viaDecoder = await decodeViaImageDecoder(blob, IMG_FORMAT_BY_ID[format].mime);
    if (viaDecoder) return { ...viaDecoder, format };
    if (format === 'heic') {
      throw new Error('HEIC needs a browser that decodes it natively (iPhone/iPad/Mac Safari). On this browser, convert the photo to JPG in the Files app or camera settings first.');
    }
    if (format === 'jxl') {
      throw new Error('JPEG XL is not decoded natively by any current browser, so this file cannot be opened here.');
    }
    if (format === 'avif') {
      throw new Error('This AVIF file could not be decoded. Your browser may not support AVIF — try Chrome, Firefox or Safari 16.4+.');
    }
    throw err instanceof Error ? err : new Error('This image could not be decoded');
  }
}

// ─── Encoders ────────────────────────────────────────────────────────────────

export function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('The browser failed to encode the image'));
      },
      mime,
      quality,
    );
  });
}

async function webpEncodeSupported(): Promise<boolean> {
  try {
    const c = document.createElement('canvas');
    c.width = 2;
    c.height = 2;
    c.getContext('2d')?.fillRect(0, 0, 2, 2);
    const blob = await canvasToBlob(c, 'image/webp', 0.8);
    return blob.type === 'image/webp';
  } catch {
    return false;
  }
}

let webpSupportCache: boolean | null = null;
export async function isWebpEncodeSupported(): Promise<boolean> {
  if (webpSupportCache === null) webpSupportCache = await webpEncodeSupported();
  return webpSupportCache;
}

/** Composite `fill` UNDER the canvas content (for formats without alpha). */
function compositeUnder(canvas: HTMLCanvasElement, fill: string): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}

/** Write one quantized frame into a GIF encoder (gifenc, pure JS, bundled). */
function gifWriteFrame(
  enc: ReturnType<typeof GIFEncoder>,
  data: ImageData,
  delayMs: number,
): void {
  // gifenc types its input as Uint8Array — ImageData.data is Uint8ClampedArray.
  const px = data.data as unknown as Uint8Array;
  const palette = quantize(px, 256, { format: 'rgba4444', oneBitAlpha: true });
  const index = applyPalette(px, palette, 'rgba4444');
  const tIndex = palette.findIndex((c) => (c[3] ?? 255) === 0);
  enc.writeFrame(index, data.width, data.height, {
    palette,
    delay: Math.max(20, delayMs),
    transparent: tIndex >= 0,
    transparentIndex: tIndex >= 0 ? tIndex : undefined,
    dispose: tIndex >= 0 ? 2 : 0,
  });
}

/** Static single-frame GIF. */
function gifEncodeStatic(data: ImageData): Blob {
  const enc = GIFEncoder({ auto: true });
  gifWriteFrame(enc, data, 100);
  enc.finish();
  return new Blob([enc.bytesView().slice()], { type: 'image/gif' });
}

/** Hand-rolled 24-bit BMP encoder (alpha blended over white). */
function bmpEncode(data: ImageData): Blob {
  const { width: w, height: h } = data;
  const src = data.data;
  const rowSize = Math.floor((24 * w + 31) / 32) * 4;
  const pixelBytes = rowSize * h;
  const fileBytes = 54 + pixelBytes;
  const out = new ArrayBuffer(fileBytes);
  const view = new DataView(out);
  view.setUint8(0, 0x42);
  view.setUint8(1, 0x4d);
  view.setUint32(2, fileBytes, true);
  view.setUint32(10, 54, true);
  view.setUint32(14, 40, true);
  view.setInt32(18, w, true);
  view.setInt32(22, h, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(34, pixelBytes, true);
  view.setInt32(38, 2835, true);
  view.setInt32(42, 2835, true);
  const pixels = new Uint8Array(out, 54);
  for (let y = 0; y < h; y++) {
    const srcRow = h - 1 - y; // bottom-up
    let p = y * rowSize;
    for (let x = 0; x < w; x++) {
      const i = (srcRow * w + x) * 4;
      const a = src[i + 3] / 255;
      pixels[p++] = Math.round(src[i + 2] * a + 255 * (1 - a)); // B
      pixels[p++] = Math.round(src[i + 1] * a + 255 * (1 - a)); // G
      pixels[p++] = Math.round(src[i] * a + 255 * (1 - a)); // R
    }
  }
  return new Blob([out], { type: 'image/bmp' });
}

/** PNG-in-ICO container (fits inside 256x256 like every icon consumer expects). */
async function icoEncode(canvas: HTMLCanvasElement): Promise<Blob> {
  let w = canvas.width;
  let h = canvas.height;
  let source = canvas;
  const longest = Math.max(w, h);
  if (longest > 256) {
    const scale = 256 / longest;
    w = Math.max(1, Math.round(w * scale));
    h = Math.max(1, Math.round(h * scale));
    const scaled = document.createElement('canvas');
    scaled.width = w;
    scaled.height = h;
    const ctx = scaled.getContext('2d');
    if (!ctx) throw new Error('Could not prepare the ICO frame');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, 0, 0, w, h);
    source = scaled;
  }
  const pngBlob = await canvasToBlob(source, 'image/png');
  const png = new Uint8Array(await pngBlob.arrayBuffer());
  const out = new ArrayBuffer(6 + 16 + png.length);
  const view = new DataView(out);
  view.setUint16(2, 1, true); // type: icon
  view.setUint16(4, 1, true); // one image
  const entry = 6;
  view.setUint8(entry, w >= 256 ? 0 : w);
  view.setUint8(entry + 1, h >= 256 ? 0 : h);
  view.setUint16(entry + 4, 1, true); // planes
  view.setUint16(entry + 6, 32, true); // bit depth
  view.setUint32(entry + 8, png.length, true);
  view.setUint32(entry + 12, 22, true); // data offset
  new Uint8Array(out, 22).set(png);
  return new Blob([out], { type: 'image/x-icon' });
}

/** SVG container embedding the raster (universal viewer compatibility). */
async function svgEncode(canvas: HTMLCanvasElement): Promise<Blob> {
  const pngBlob = await canvasToBlob(canvas, 'image/png');
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not embed the raster image'));
    reader.readAsDataURL(pngBlob);
  });
  const { width, height } = canvas;
  const svg =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
    `width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<image width="${width}" height="${height}" xlink:href="${dataUrl}" href="${dataUrl}"/>` +
    `</svg>`;
  return new Blob([svg], { type: 'image/svg+xml' });
}

async function pdfEncode(canvas: HTMLCanvasElement, title: string): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: canvas.width >= canvas.height ? 'landscape' : 'portrait',
    unit: 'px',
    format: [canvas.width, canvas.height],
    compress: true,
  });
  pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
  const blob = pdf.output('blob') as Blob;
  void title;
  return blob;
}

export type EncodeOptions = {
  /** 0–1 quality for lossy targets. */
  quality?: number;
  /** Flatten transparency onto this color for JPEG/BMP. */
  background?: string;
  /** Animated frames for GIF output (from decodeAnimation). */
  animation?: DecodedAnimation | null;
};

/**
 * Encode a canvas (or animated frames) to any encodable target format.
 * Throws honest, user-facing errors for browser-unsupported targets.
 */
export async function encodeCanvas(
  canvas: HTMLCanvasElement,
  target: ImgFormatId,
  opts: EncodeOptions = {},
): Promise<Blob> {
  const def = IMG_FORMAT_BY_ID[target];
  if (!def || !def.encodable) {
    throw new Error(`${def?.label ?? target} output is not available in any browser codec today. Pick JPEG, PNG, WebP, AVIF, GIF, BMP, TIFF, ICO, SVG or PDF instead.`);
  }
  const quality = typeof opts.quality === 'number' ? Math.min(1, Math.max(0.01, opts.quality)) : 0.8;
  switch (target) {
    case 'jpeg': {
      compositeUnder(canvas, opts.background || '#ffffff');
      return canvasToBlob(canvas, 'image/jpeg', quality);
    }
    case 'png':
      return canvasToBlob(canvas, 'image/png');
    case 'webp': {
      const supported = await isWebpEncodeSupported();
      if (!supported) {
        throw new Error('This browser cannot write WebP files. Chrome, Edge and Safari 18+ can — or pick PNG/JPEG instead.');
      }
      return canvasToBlob(canvas, 'image/webp', quality);
    }
    case 'gif': {
      if (opts.animation && opts.animation.frames.length > 1) {
        const enc = GIFEncoder({ auto: true });
        for (let i = 0; i < opts.animation.frames.length; i++) {
          gifWriteFrame(enc, opts.animation.frames[i], opts.animation.delaysMs[i] ?? 100);
          if (i % 4 === 0) await yieldToUI();
        }
        enc.finish();
        return new Blob([enc.bytesView().slice()], { type: 'image/gif' });
      }
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Could not read the image pixels');
      return gifEncodeStatic(ctx.getImageData(0, 0, canvas.width, canvas.height));
    }
    case 'bmp': {
      compositeUnder(canvas, opts.background || '#ffffff');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Could not read the image pixels');
      return bmpEncode(ctx.getImageData(0, 0, canvas.width, canvas.height));
    }
    case 'tiff': {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Could not read the image pixels');
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const utif = await getUtifWorker();
      const tiff = await utif.encode(data.data as unknown as Uint8Array, data.width, data.height);
      return new Blob([tiff], { type: 'image/tiff' });
    }
    case 'avif': {
      // @jsquash/avif — WASM encoder compiled under the CSP's
      // 'wasm-unsafe-eval' directive; the 3.4 MB wasm binary ships
      // same-origin via the bundler (no CDN scripts, no eval).
      if (typeof WebAssembly === 'undefined') {
        throw new Error('This browser cannot run the AVIF encoder (WebAssembly unavailable). Pick JPEG, PNG or WebP instead.');
      }
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Could not read the image pixels');
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const avif = await import('@jsquash/avif');
      const avifQuality = Math.round(Math.min(100, Math.max(1, quality * 100)));
      try {
        const encoded = await avif.encode(data, { quality: avifQuality, speed: 6 });
        return new Blob([encoded], { type: 'image/avif' });
      } catch (err) {
        throw new Error(`AVIF encoding failed on this browser (${err instanceof Error ? err.message : 'unknown error'}). Pick JPEG, PNG or WebP instead.`);
      }
    }
    case 'ico':
      return icoEncode(canvas);
    case 'svg':
      return svgEncode(canvas);
    case 'pdf':
      return pdfEncode(canvas, '');
    default:
      throw new Error('This output format is not available');
  }
}

// ─── Resize helpers ──────────────────────────────────────────────────────────

/** Downscale (never upscale) so the longest side fits `maxSide`. Returns the same canvas when no change is needed. */
export function fitCanvasToMaxSide(canvas: HTMLCanvasElement, maxSide: number | null): HTMLCanvasElement {
  if (!maxSide || maxSide <= 0) return canvas;
  const longest = Math.max(canvas.width, canvas.height);
  if (longest <= maxSide) return canvas;
  const scale = maxSide / longest;
  const w = Math.max(1, Math.round(canvas.width * scale));
  const h = Math.max(1, Math.round(canvas.height * scale));
  const scaled = document.createElement('canvas');
  scaled.width = w;
  scaled.height = h;
  const ctx = scaled.getContext('2d');
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, w, h);
  return scaled;
}

function scaleCanvas(canvas: HTMLCanvasElement, scale: number): HTMLCanvasElement {
  const w = Math.max(1, Math.round(canvas.width * scale));
  const h = Math.max(1, Math.round(canvas.height * scale));
  const scaled = document.createElement('canvas');
  scaled.width = w;
  scaled.height = h;
  const ctx = scaled.getContext('2d');
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, w, h);
  return scaled;
}

// ─── Smart compression (target file size) ────────────────────────────────────

export type SmartCompressResult = {
  blob: Blob;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** Final quality (0–1) when the target format is lossy; undefined otherwise. */
  quality?: number;
  /** True when the image had to be downscaled to approach the target. */
  downscaled: boolean;
  /** True when the exact target could not be reached. */
  targetMissed: boolean;
};

const SEARCH_ITERATIONS = 7;

/**
 * Binary-search the highest quality that fits `targetBytes` for a lossy
 * format (JPEG/WebP). Optionally downscales once (proportional to the
 * remaining gap) when even the lowest quality misses the target.
 */
async function smartSearchLossy(
  canvas: HTMLCanvasElement,
  targetBytes: number,
  probe: (quality: number) => Promise<Blob>,
  allowDownscale: boolean,
): Promise<SmartCompressResult> {
  let lo = 0.02;
  let hi = 0.97;
  let bestBlob: Blob | null = null;
  let bestQ = lo;
  for (let i = 0; i < SEARCH_ITERATIONS; i++) {
    const mid = (lo + hi) / 2;
    const blob = await probe(mid);
    if (blob.size <= targetBytes) {
      bestBlob = blob;
      bestQ = mid;
      lo = mid;
    } else {
      hi = mid;
    }
    await yieldToUI();
  }
  let workCanvas = canvas;
  let downscaled = false;
  if (!bestBlob) {
    // Even minimum quality misses — capture the smallest-quality attempt.
    bestQ = 0.02;
    bestBlob = await probe(0.02);
    if (allowDownscale && bestBlob.size > targetBytes && Math.max(canvas.width, canvas.height) > 320) {
      const gap = Math.sqrt(targetBytes / bestBlob.size);
      const scale = Math.min(0.9, Math.max(0.12, gap));
      workCanvas = scaleCanvas(canvas, scale);
      downscaled = true;
      lo = 0.02;
      hi = 0.97;
      bestBlob = null;
      bestQ = lo;
      for (let i = 0; i < SEARCH_ITERATIONS; i++) {
        const mid = (lo + hi) / 2;
        const blob = await probe(mid);
        if (blob.size <= targetBytes) {
          bestBlob = blob;
          bestQ = mid;
          lo = mid;
        } else {
          hi = mid;
        }
        await yieldToUI();
      }
      if (!bestBlob) {
        bestQ = 0.02;
        bestBlob = await probe(0.02);
      }
    }
  }
  return {
    blob: bestBlob,
    canvas: workCanvas,
    width: workCanvas.width,
    height: workCanvas.height,
    quality: bestQ,
    downscaled,
    targetMissed: bestBlob.size > targetBytes,
  };
}

/**
 * Scale-only search for lossless formats (PNG/GIF/BMP/TIFF): find the largest
 * size whose re-encode fits the target. GIF quantizes to 256 colors too.
 */
async function smartSearchScale(
  canvas: HTMLCanvasElement,
  targetBytes: number,
  target: ImgFormatId,
): Promise<SmartCompressResult> {
  let lo = 0.08;
  let hi = 1;
  let best: { blob: Blob; canvas: HTMLCanvasElement; scale: number } | null = null;
  let smallest: { blob: Blob; canvas: HTMLCanvasElement; scale: number } | null = null;
  for (let i = 0; i < SEARCH_ITERATIONS; i++) {
    const mid = (lo + hi) / 2;
    const scaled = mid < 1 ? scaleCanvas(canvas, mid) : canvas;
    const blob = await encodeCanvas(scaled, target);
    const attempt = { blob, canvas: scaled, scale: mid };
    if (mid === 1 || !smallest || blob.size < smallest.blob.size) smallest = attempt;
    if (blob.size <= targetBytes) {
      best = attempt;
      lo = mid;
    } else {
      hi = mid;
    }
    await yieldToUI();
  }
  const chosen = best ?? smallest;
  if (!chosen) throw new Error('Could not reach the target size');
  return {
    blob: chosen.blob,
    canvas: chosen.canvas,
    width: chosen.canvas.width,
    height: chosen.canvas.height,
    downscaled: chosen.scale < 1,
    targetMissed: chosen.blob.size > targetBytes,
  };
}

/**
 * Compress to a target file size for any encodable format, picking the right
 * search strategy per format. `allowDownscale` only affects lossy formats
 * (lossless formats always need resizing to shrink below their floor).
 */
export async function smartCompressToTarget(
  canvas: HTMLCanvasElement,
  target: ImgFormatId,
  targetBytes: number,
  opts: { allowDownscale?: boolean; animation?: DecodedAnimation | null } = {},
): Promise<SmartCompressResult> {
  if (target === 'jpeg') {
    return smartSearchLossy(canvas, targetBytes, (q) => canvasToBlob(canvas, 'image/jpeg', q), opts.allowDownscale !== false);
  }
  if (target === 'webp') {
    const supported = await isWebpEncodeSupported();
    if (!supported) throw new Error('This browser cannot write WebP files. Chrome, Edge and Safari 18+ can — or pick JPEG instead.');
    return smartSearchLossy(canvas, targetBytes, (q) => canvasToBlob(canvas, 'image/webp', q), opts.allowDownscale !== false);
  }
  if (target === 'avif') {
    // AVIF target-size search — same binary search, probing the WASM encoder
    // instead of canvas.toBlob (browsers cannot natively encode AVIF).
    if (typeof WebAssembly === 'undefined') {
      throw new Error('This browser cannot run the AVIF encoder (WebAssembly unavailable). Pick JPEG or WebP instead.');
    }
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Could not read the image pixels');
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const avif = await import('@jsquash/avif');
    const probe = async (q: number): Promise<Blob> => {
      const encoded = await avif.encode(pixels, { quality: Math.round(Math.min(100, Math.max(1, q * 100))), speed: 6 });
      return new Blob([encoded], { type: 'image/avif' });
    };
    return smartSearchLossy(canvas, targetBytes, probe, opts.allowDownscale !== false);
  }
  return smartSearchScale(canvas, targetBytes, target);
}

// ─── Filename helper ─────────────────────────────────────────────────────────

export function outputFileName(sourceName: string, target: ImgFormatId, suffix?: string): string {
  const base = safeBaseName(sourceName);
  const ext = target === 'jpeg' ? 'jpg' : IMG_FORMAT_BY_ID[target].ext;
  return `${base}${suffix ? `-${suffix}` : ''}.${ext}`;
}

/** Trigger a browser download for a Blob (Safari-safe via the shared util). */
export async function downloadBlob(blob: Blob, fileName: string): Promise<void> {
  const { downloadBlob: sharedDownload } = await import('@/lib/download-utils');
  await sharedDownload(blob, fileName);
}
