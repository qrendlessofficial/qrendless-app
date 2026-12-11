'use client';
import { useState, useCallback, useRef, useEffect, type ReactNode } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { setImageHandoff, useAdoptImageHandoff } from '@/lib/image-handoff';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Camera, Copy, Check, Shield, Zap, Star, Globe, MapPin, AlertCircle, Aperture, Clock,
} from '@/components/shared/sprite-icons';
// All of Camera / Copy / Check / Shield / Zap / Star / Globe / MapPin are used
// (per task spec) plus AlertCircle / Aperture / Clock for extra UI affordances.

/**
 * Image EXIF Viewer — pure-JS JPEG EXIF parser, 100% browser-based.
 *
 * The parser walks the JPEG marker stream looking for APP1 (0xFFE1) carrying
 * an "Exif\0\0" magic, then descends into the TIFF header (II/MM byte order +
 * 0x002A magic) and the Image File Directory (IFD) chain:
 *
 *   IFD0 (main image tags) → ExifIFD (sub-IFD, pointer at 0x8769)
 *                          → GPSIFD  (sub-IFD, pointer at 0x8825)
 *
 * Each IFD entry is 12 bytes: tag(2) + type(2) + count(4) + value/offset(4).
 * If the value's total byte size fits in 4, it's stored inline; otherwise the
 * 4-byte field is an offset from the start of the TIFF header. Both little-
 * endian ("II") and big-endian ("MM") byte orders are supported.
 *
 * The whole parser is wrapped in try/catch at the call site so a corrupt EXIF
 * segment never crashes the page — the UI shows "Could not parse EXIF"
 * instead. PNG / WebP / stripped JPEGs (no APP1 EXIF marker) → "No EXIF
 * metadata found in this image."
 *
 * No npm EXIF library is used. ~150 lines of parser + display formatters.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ExifValue =
  | string
  | number
  | number[]
  | [number, number]
  | [number, number][];

interface ExifData {
  main: Record<number, ExifValue>;
  exif: Record<number, ExifValue>;
  gps: Record<number, ExifValue>;
}

interface DisplayRow {
  label: string;
  value: ReactNode;
  icon?: typeof Camera;
}

// ---------------------------------------------------------------------------
// EXIF parser (pure JS, no deps)
// ---------------------------------------------------------------------------

/** Byte size of one element of each TIFF tag type. */
const TYPE_SIZES: Record<number, number> = {
  1: 1,  // BYTE
  2: 1,  // ASCII
  3: 2,  // SHORT
  4: 4,  // LONG
  5: 8,  // RATIONAL (two LONGs)
  6: 1,  // SBYTE
  7: 1,  // UNDEFINED
  8: 2,  // SSHORT
  9: 4,  // SLONG
  10: 8, // SRATIONAL (two SLONGs)
  11: 4, // FLOAT
  12: 8, // DOUBLE
};

/**
 * Read a single IFD entry value. Inline if its total size is ≤ 4 bytes,
 * otherwise follow the offset (relative to TIFF header start) to the data.
 * Returns null on any bounds error so the caller can skip the tag.
 */
function readTagValue(
  view: DataView,
  type: number,
  count: number,
  valueOffset: number,
  tiffStart: number,
  le: boolean,
  length: number,
): ExifValue | null {
  if (count <= 0 || count > 1_000_000) return null;
  const elemSize = TYPE_SIZES[type] ?? 1;
  const size = elemSize * count;
  let dataOffset = valueOffset;
  if (size > 4) {
    if (valueOffset + 4 > length) return null;
    dataOffset = tiffStart + view.getUint32(valueOffset, le);
  }
  if (dataOffset < 0 || dataOffset + size > length) return null;

  switch (type) {
    case 2: {
      // ASCII — read up to count bytes, stop at first NUL
      let str = '';
      for (let i = 0; i < count; i++) {
        const c = view.getUint8(dataOffset + i);
        if (c === 0) break;
        str += String.fromCharCode(c);
      }
      return str;
    }
    case 1: // BYTE
    case 7: {
      // UNDEFINED
      if (count === 1) return view.getUint8(dataOffset);
      const arr: number[] = [];
      for (let i = 0; i < count; i++) arr.push(view.getUint8(dataOffset + i));
      return arr;
    }
    case 3: {
      // SHORT
      if (count === 1) return view.getUint16(dataOffset, le);
      const arr: number[] = [];
      for (let i = 0; i < count; i++) arr.push(view.getUint16(dataOffset + i * 2, le));
      return arr;
    }
    case 4: {
      // LONG
      if (count === 1) return view.getUint32(dataOffset, le);
      const arr: number[] = [];
      for (let i = 0; i < count; i++) arr.push(view.getUint32(dataOffset + i * 4, le));
      return arr;
    }
    case 5: {
      // RATIONAL (unsigned num/den)
      if (count === 1) return [view.getUint32(dataOffset, le), view.getUint32(dataOffset + 4, le)];
      const arr: [number, number][] = [];
      for (let i = 0; i < count; i++) {
        arr.push([
          view.getUint32(dataOffset + i * 8, le),
          view.getUint32(dataOffset + i * 8 + 4, le),
        ]);
      }
      return arr;
    }
    case 9: {
      // SLONG
      if (count === 1) return view.getInt32(dataOffset, le);
      const arr: number[] = [];
      for (let i = 0; i < count; i++) arr.push(view.getInt32(dataOffset + i * 4, le));
      return arr;
    }
    case 10: {
      // SRATIONAL (signed num/den)
      if (count === 1) return [view.getInt32(dataOffset, le), view.getInt32(dataOffset + 4, le)];
      const arr: [number, number][] = [];
      for (let i = 0; i < count; i++) {
        arr.push([
          view.getInt32(dataOffset + i * 8, le),
          view.getInt32(dataOffset + i * 8 + 4, le),
        ]);
      }
      return arr;
    }
    default:
      return null;
  }
}

/**
 * Max IFD recursion depth. Real-world files never nest deeper than
 * IFD0 → Exif/GPS sub-IFD (2 levels); 6 is a generous safety margin so a
 * crafted TIFF with a deep/cyclic IFD chain cannot stack-overflow the tab.
 */
const MAX_IFD_DEPTH = 6;

/**
 * Walk one IFD, writing every entry into `target`. Recurses into the Exif
 * sub-IFD (tag 0x8769) and GPS sub-IFD (tag 0x8825) when their LONG pointer
 * values are encountered.
 *
 * Hardened against crafted TIFFs:
 *  - `depth` caps recursion (deeply chained sub-IFDs stop parsing gracefully —
 *    everything decoded so far is still rendered).
 *  - `visited` (Set of IFD offsets) breaks cycles — a sub-IFD pointer that
 *    loops back to an ancestor IFD can no longer recurse infinitely.
 */
function parseIFD(
  view: DataView,
  ifdStart: number,
  tiffStart: number,
  le: boolean,
  length: number,
  target: Record<number, ExifValue>,
  result: ExifData,
  depth: number = 1,
  visited: Set<number> = new Set<number>(),
): void {
  if (ifdStart < 0 || ifdStart + 2 > length) return;
  if (depth > MAX_IFD_DEPTH) return; // too deep — stop gracefully
  if (visited.has(ifdStart)) return; // cycle — already parsed this IFD
  visited.add(ifdStart);
  let entryCount = 0;
  try {
    entryCount = view.getUint16(ifdStart, le);
  } catch {
    return;
  }
  // Sanity cap to avoid runaway loops on corrupt headers
  if (entryCount > 10000) return;
  let offset = ifdStart + 2;
  for (let i = 0; i < entryCount; i++) {
    if (offset + 12 > length) break;
    try {
      const tag = view.getUint16(offset, le);
      const type = view.getUint16(offset + 2, le);
      const count = view.getUint32(offset + 4, le);
      const valueOffset = offset + 8;
      const value = readTagValue(view, type, count, valueOffset, tiffStart, le, length);
      if (value !== null && value !== undefined) target[tag] = value;

      // Recurse into sub-IFDs by following their LONG pointer.
      if (tag === 0x8769 && typeof value === 'number') {
        // ExifIFDPointer
        parseIFD(view, tiffStart + value, tiffStart, le, length, result.exif, result, depth + 1, visited);
      } else if (tag === 0x8825 && typeof value === 'number') {
        // GPSIFDPointer
        parseIFD(view, tiffStart + value, tiffStart, le, length, result.gps, result, depth + 1, visited);
      }
    } catch {
      // Skip a single bad entry rather than aborting the whole IFD.
    }
    offset += 12;
  }
}

/**
 * Top-level EXIF parser. Walks the JPEG marker stream to find the APP1 (0xFFE1)
 * segment carrying "Exif\0\0", then parses the TIFF header + IFD0 chain.
 * Returns null when no EXIF segment exists (e.g. PNG, WebP, stripped JPEGs),
 * or when the TIFF header is malformed.
 */
function parseExif(buffer: ArrayBuffer): ExifData | null {
  const view = new DataView(buffer);
  const length = buffer.byteLength;
  if (length < 4) return null;
  // JPEG SOI marker (0xFFD8). Non-JPEGs have no EXIF.
  if (view.getUint16(0, false) !== 0xffd8) return null;
  let offset = 2;
  while (offset + 4 <= length) {
    const marker = view.getUint16(offset, false);
    offset += 2;
    if (marker === 0xffe1) {
      // APP1 segment
      if (offset + 2 > length) return null;
      const segLen = view.getUint16(offset, false);
      if (
        segLen >= 8 &&
        offset + 8 <= length &&
        view.getUint8(offset + 2) === 0x45 && // 'E'
        view.getUint8(offset + 3) === 0x78 && // 'x'
        view.getUint8(offset + 4) === 0x69 && // 'i'
        view.getUint8(offset + 5) === 0x66 && // 'f'
        view.getUint8(offset + 6) === 0x00 &&
        view.getUint8(offset + 7) === 0x00
      ) {
        const tiffStart = offset + 8;
        if (tiffStart + 8 > length) return null;
        const byteOrder = view.getUint16(tiffStart, false);
        const le = byteOrder === 0x4949; // "II" little-endian
        if (!le && byteOrder !== 0x4d4d) return null; // not "MM" big-endian
        const magic = view.getUint16(tiffStart + 2, le);
        if (magic !== 0x002a) return null; // TIFF magic
        const ifd0Offset = view.getUint32(tiffStart + 4, le);
        const result: ExifData = { main: {}, exif: {}, gps: {} };
        parseIFD(view, tiffStart + ifd0Offset, tiffStart, le, length, result.main, result, 1, new Set<number>());
        return result;
      }
      // Not an EXIF APP1 — skip past this segment.
      offset += segLen;
    } else if (marker >= 0xffd0 && marker <= 0xffd9) {
      // RSTn / SOI / EOI — standalone markers, no length field.
      continue;
    } else if (marker === 0xffda) {
      // SOS — start of scan. EXIF lives before this; abort.
      return null;
    } else {
      // Any other APPn / DQT / DHT / SOF segment has a length field.
      if (offset + 2 > length) return null;
      const segLen = view.getUint16(offset, false);
      offset += segLen;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Display formatters
// ---------------------------------------------------------------------------

/** "YYYY:MM:DD HH:MM:SS" (EXIF date format) → "YYYY-MM-DD HH:MM:SS". */
function fmtDate(s: string | undefined): string | undefined {
  if (!s || s.length < 10) return s;
  return s.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3');
}

/** Exposure time rational (e.g. 1/250 → "1/250 s"; 2/1 → "2.0 s"). */
function fmtExposureTime(r: [number, number] | undefined): string {
  if (!r || !Array.isArray(r) || r.length < 2 || r[1] === 0) return '';
  const v = r[0] / r[1];
  if (v >= 1) return `${v.toFixed(1)} s`;
  const inv = Math.round(1 / v);
  return inv > 0 ? `1/${inv} s` : `${v.toFixed(3)} s`;
}

/** APEX ShutterSpeedValue (SRATIONAL) → exposure time in seconds. */
function fmtApexShutter(sr: [number, number] | undefined): string {
  if (!sr || !Array.isArray(sr) || sr.length < 2 || sr[1] === 0) return '';
  const tv = sr[0] / sr[1];
  const exp = Math.pow(2, -tv);
  if (exp >= 1) return `${exp.toFixed(1)} s`;
  const inv = Math.round(1 / exp);
  return inv > 0 ? `1/${inv} s` : `${exp.toFixed(3)} s`;
}

/** APEX ApertureValue (RATIONAL) → f-number. f = 2^(Av/2). */
function fmtApexAperture(ar: [number, number] | undefined): string {
  if (!ar || !Array.isArray(ar) || ar.length < 2 || ar[1] === 0) return '';
  const av = ar[0] / ar[1];
  const fn = Math.pow(2, av / 2);
  return `f/${fn.toFixed(1)}`;
}

const FLASH_CODES: Record<number, string> = {
  0x00: 'Did not fire',
  0x01: 'Fired',
  0x05: 'Fired, return not detected',
  0x07: 'Fired, return detected',
  0x09: 'Fired, compulsory',
  0x0d: 'Fired, compulsory, return not detected',
  0x0f: 'Fired, compulsory, return detected',
  0x10: 'Did not fire, compulsory',
  0x18: 'Did not fire, auto',
  0x19: 'Fired, auto',
  0x1d: 'Fired, auto, return not detected',
  0x1f: 'Fired, auto, return detected',
  0x20: 'No flash function',
  0x41: 'Fired, red-eye',
  0x45: 'Fired, red-eye, return not detected',
  0x47: 'Fired, red-eye, return detected',
  0x49: 'Fired, compulsory, red-eye',
  0x4d: 'Fired, compulsory, red-eye, return not detected',
  0x4f: 'Fired, compulsory, red-eye, return detected',
  0x59: 'Fired, auto, red-eye',
  0x5d: 'Fired, auto, red-eye, return not detected',
  0x5f: 'Fired, auto, red-eye, return detected',
};

function fmtFlash(value: number | undefined): string {
  if (value === undefined || value === null) return '';
  if (FLASH_CODES[value]) return `${FLASH_CODES[value]} (code ${value})`;
  return (value & 1) === 1 ? `Fired (code ${value})` : `Did not fire (code ${value})`;
}

const ORIENTATION_LABELS: Record<number, string> = {
  1: '1 — Normal',
  2: '2 — Mirrored horizontally',
  3: '3 — Rotated 180°',
  4: '4 — Mirrored vertically',
  5: '5 — Mirrored horizontal + rotated 270° CW',
  6: '6 — Rotated 90° CW (portrait)',
  7: '7 — Mirrored horizontal + rotated 90° CW',
  8: '8 — Rotated 270° CW (portrait)',
};

/**
 * Convert GPS DMS rationals (deg/min/sec) + N-S/E-W ref to decimal degrees
 * plus a Google Maps query link. Returns null when lat or lon is missing.
 */
function fmtGPS(
  gps: Record<number, ExifValue>,
): { dd: string; link: string } | null {
  const latRat = gps[0x0002] as [number, number][] | undefined;
  const latRef = gps[0x0001] as string | undefined;
  const lonRat = gps[0x0004] as [number, number][] | undefined;
  const lonRef = gps[0x0003] as string | undefined;
  if (
    !latRat || !lonRat || !Array.isArray(latRat) || !Array.isArray(lonRat) ||
    latRat.length < 3 || lonRat.length < 3
  ) return null;
  const dmsToDD = (r: [number, number][], ref: string | undefined): number => {
    const d = r[0][0] / r[0][1];
    const m = r[1][0] / r[1][1];
    const s = r[2][0] / r[2][1];
    let dd = d + m / 60 + s / 3600;
    if (ref === 'S' || ref === 'W') dd = -dd;
    return dd;
  };
  const lat = dmsToDD(latRat, latRef);
  const lon = dmsToDD(lonRat, lonRef);
  if (!isFinite(lat) || !isFinite(lon)) return null;
  return {
    dd: `${Math.abs(lat).toFixed(6)}° ${latRef || (lat >= 0 ? 'N' : 'S')}, ${Math.abs(lon).toFixed(6)}° ${lonRef || (lon >= 0 ? 'E' : 'W')}`,
    link: `https://www.google.com/maps?q=${lat.toFixed(6)},${lon.toFixed(6)}`,
  };
}

// ---------------------------------------------------------------------------
// React component
// ---------------------------------------------------------------------------

export default function ExifViewerClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [exifData, setExifData] = useState<ExifData | null>(null);
  const [parseError, setParseError] = useState<boolean>(false);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Tracks the current preview object URL so it can be revoked on replace,
  // decode failure, reset, and unmount (objectURL revoke hygiene).
  const originalUrlRef = useRef<string | null>(null);

  // Revoke the preview object URL when the component unmounts.
  useEffect(() => {
    return () => {
      if (originalUrlRef.current) URL.revokeObjectURL(originalUrlRef.current);
    };
  }, []);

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
    setExifData(null);
    setParseError(false);
    const img = new Image();
    img.onload = () =>
      setOriginalDims({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => {
      // Decode failed (corrupt / unsupported file) — revoke the URL, return to
      // the upload zone, and tell the user instead of failing silently.
      URL.revokeObjectURL(url);
      if (originalUrlRef.current === url) originalUrlRef.current = null;
      setOriginalUrl(null);
      setOriginalFile(null);
      setOriginalDims(null);
      toast.error('Could not decode this image — the file may be corrupt or in an unsupported format.');
    };
    img.src = url;
    // Read raw bytes and parse EXIF inline — never touches a server.
    file
      .arrayBuffer()
      .then((buf) => {
        try {
          setExifData(parseExif(buf));
        } catch {
          setExifData(null);
          setParseError(true);
        }
      })
      .catch(() => {
        setExifData(null);
        setParseError(true);
      });
  }, []);
  // Dashboard carry-over: adopt the image the user brought from another
  // image tool (arrived via the sidebar rail — imgDash flag set).
  useAdoptImageHandoff(loadFile);

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files?.[0]) loadFile(e.target.files[0]);
    },
    [loadFile],
  );
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (e.dataTransfer.files?.[0]) loadFile(e.dataTransfer.files[0]);
    },
    [loadFile],
  );
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  }, []);
  // Paste-from-clipboard handler (document-level) — the dropzone label and the
  // step-by-step guide promise Ctrl/Cmd + V, so wire it for real (same
  // pattern as the rotator/flipper/cropper clients).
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
    setOriginalUrl(null);
    setOriginalFile(null);
    setOriginalDims(null);
    setExifData(null);
    setParseError(false);
    setCopied(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [originalUrl]);

  const handleCopyJson = useCallback(async () => {
    if (!exifData) return;
    const hexify = (obj: Record<number, ExifValue>) =>
      Object.fromEntries(
        Object.entries(obj).map(([k, v]) => [
          `0x${Number(k).toString(16).toUpperCase().padStart(4, '0')}`,
          v,
        ]),
      );
    const json = JSON.stringify(
      {
        main: hexify(exifData.main),
        exif: hexify(exifData.exif),
        gps: hexify(exifData.gps),
      },
      null,
      2,
    );
    // HONEST FEEDBACK (audit H-7): util covers the execCommand fallback AND
    // reports whether the copy actually succeeded.
    const ok = await safeCopyToClipboard(json);
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error('Could not copy the EXIF JSON to the clipboard. Your browser may block clipboard access.');
    }
  }, [exifData]);

  // Build the human-readable display rows from the parsed EXIF maps.
  const rows: DisplayRow[] = [];
  if (exifData) {
    const main = exifData.main;
    const exif = exifData.exif;
    const gps = exifData.gps;

    const make = main[0x010f] as string | undefined;
    const model = main[0x0110] as string | undefined;
    if (make || model) {
      rows.push({
        label: 'Camera',
        value: `${make ?? ''}${model ? ` ${model}` : ''}`.trim(),
        icon: Camera,
      });
    }

    const lensMake = exif[0xa433] as string | undefined;
    const lensModel = exif[0xa434] as string | undefined;
    if (lensMake || lensModel) {
      rows.push({
        label: 'Lens',
        value: `${lensMake ?? ''}${lensModel ? ` ${lensModel}` : ''}`.trim(),
        icon: Aperture,
      });
    }

    const focal = exif[0x920a] as [number, number] | undefined;
    const focal35 = exif[0xa405] as number | undefined;
    if (focal) {
      const fl = focal[0] / focal[1];
      rows.push({
        label: 'Focal Length',
        value:
          focal35 != null
            ? `${fl.toFixed(1)} mm  (35mm equiv: ${focal35} mm)`
            : `${fl.toFixed(1)} mm`,
      });
    }

    // Aperture: prefer direct FNumber (0x829D), fall back to APEX
    // MaxApertureValue (0x9205).
    const fNumber = exif[0x829d] as [number, number] | undefined;
    if (fNumber) {
      const fn = fNumber[0] / fNumber[1];
      rows.push({ label: 'Aperture (F-Number)', value: `f/${fn.toFixed(1)}` });
    } else {
      const av = exif[0x9205] as [number, number] | undefined;
      if (av) rows.push({ label: 'Aperture (APEX)', value: fmtApexAperture(av) });
    }

    // Shutter: prefer direct ExposureTime (0x829A), fall back to APEX
    // ShutterSpeedValue (0x9207).
    const expTime = exif[0x829a] as [number, number] | undefined;
    if (expTime) {
      rows.push({
        label: 'Exposure Time',
        value: fmtExposureTime(expTime),
        icon: Clock,
      });
    } else {
      const tv = exif[0x9207] as [number, number] | undefined;
      if (tv) rows.push({ label: 'Shutter Speed (APEX)', value: fmtApexShutter(tv) });
    }

    const iso = exif[0x8827] as number | undefined;
    if (iso) rows.push({ label: 'ISO Speed', value: `ISO ${iso}` });

    const expBias = exif[0x9204] as [number, number] | undefined;
    if (expBias) {
      const ev = expBias[0] / expBias[1];
      rows.push({
        label: 'Exposure Bias',
        value: `${ev > 0 ? '+' : ''}${ev.toFixed(2)} EV`,
      });
    }

    const flash = exif[0x9209] as number | undefined;
    if (flash !== undefined && flash !== null) {
      rows.push({ label: 'Flash', value: fmtFlash(flash) });
    }

    const orientation = main[0x0112] as number | undefined;
    if (orientation) {
      rows.push({
        label: 'Orientation',
        value: ORIENTATION_LABELS[orientation] || `Code ${orientation}`,
      });
    }

    const dateTaken = fmtDate(exif[0x9003] as string | undefined);
    if (dateTaken) rows.push({ label: 'Date Taken', value: dateTaken, icon: Clock });

    const dateDigitized = fmtDate(exif[0x9004] as string | undefined);
    if (dateDigitized) rows.push({ label: 'Date Digitized', value: dateDigitized });

    const dateTime = fmtDate(main[0x0132] as string | undefined);
    if (dateTime) rows.push({ label: 'Date Modified', value: dateTime });

    const software = main[0x0131] as string | undefined;
    if (software) rows.push({ label: 'Software', value: software });

    const artist = main[0x013b] as string | undefined;
    if (artist) rows.push({ label: 'Artist / Photographer', value: artist });

    const imgDesc = main[0x010e] as string | undefined;
    if (imgDesc) rows.push({ label: 'Image Description', value: imgDesc });

    const xRes = main[0x011a] as [number, number] | undefined;
    const yRes = main[0x011b] as [number, number] | undefined;
    const resUnit = main[0x0128] as number | undefined;
    if (xRes && yRes) {
      const unit = resUnit === 2 ? 'DPI' : resUnit === 3 ? 'DPC' : '';
      rows.push({
        label: 'Resolution',
        value: `${(xRes[0] / xRes[1]).toFixed(1)} × ${(yRes[0] / yRes[1]).toFixed(1)}${unit ? ` ${unit}` : ''}`,
      });
    }

    const pixX = exif[0xa002] as number | undefined;
    const pixY = exif[0xa003] as number | undefined;
    if (pixX && pixY) {
      rows.push({ label: 'Pixel Dimensions', value: `${pixX} × ${pixY} px` });
    }

    const gpsInfo = fmtGPS(gps);
    if (gpsInfo) {
      rows.push({
        label: 'GPS Location',
        value: (
          <a
            href={gpsInfo.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-start gap-1 text-primary underline underline-offset-2 hover:no-underline break-all"
          >
            <Globe className="h-3 w-3 mt-0.5 shrink-0" />
            <span>{gpsInfo.dd}</span>
          </a>
        ),
        icon: MapPin,
      });
    }

    const altitude = gps[0x0006] as [number, number] | undefined;
    if (altitude) {
      // GPSAltitudeRef (0x0005): BYTE 0 = above sea level, 1 = below sea level.
      const altRef = gps[0x0005] as number | undefined;
      const below = altRef === 1;
      const meters = altitude[0] / altitude[1];
      rows.push({
        label: 'GPS Altitude',
        value: `${below ? '-' : ''}${Math.abs(meters).toFixed(1)} m ${below ? 'below' : 'above'} sea level`,
      });
    }
  }

  const hasImage = !!originalUrl;
  const hasExif = !!exifData && rows.length > 0;
  // A valid EXIF block was parsed but none of the tags we display were found —
  // say so honestly instead of the misleading "No EXIF metadata found".
  const showExifUnrecognized = !!exifData && rows.length === 0 && !parseError;
  const showNoExif = !parseError && !exifData;

  return (
    <ImageToolShell
      icon={Camera}
      title="Image EXIF Viewer"
      hasImage={hasImage}
      onReset={handleReset}
      fileInputRef={fileInputRef}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onFileInput={handleFileInput}
      accept="image/*"
      dropzoneLabel="Drop a JPEG photo (or click to browse)"
      originalDims={originalDims}
      originalSize={originalFile?.size}
      fileName={originalFile?.name}
      seoTitle="Image EXIF Viewer"
      seoDescription="View all EXIF metadata from a photo. Camera make/model, lens, focal length, aperture, shutter speed, ISO, flash, orientation, date taken, GPS location. Copy as JSON. 100% browser-based, free."
      leftPane={
        originalUrl ? (
          <img
            src={originalUrl}
            alt="Uploaded photo preview"
            className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10"
          />
        ) : (
          <Zap className="h-8 w-8 animate-spin text-white/80" />
        )
      }
      rightPane={
        <>
          {parseError && (
            <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                <strong>Could not parse EXIF.</strong> The image may have
                corrupt or unsupported metadata. The parser is wrapped in a
                try/catch so the rest of the page still works.
              </span>
            </div>
          )}

          {showNoExif && (
            <div className="rounded-md border border-border/40 bg-muted/30 p-4 text-center">
              <AlertCircle className="h-5 w-5 mx-auto mb-2 text-muted-foreground/70" />
              <p className="text-xs font-semibold text-foreground">
                No EXIF metadata found in this image.
              </p>
              <p className="text-[10px] text-muted-foreground/70 mt-1.5 leading-relaxed">
                PNG and WebP usually don&apos;t carry EXIF. JPEGs that have
                been re-saved through most image editors or social platforms
                are also stripped. Try a JPEG straight from a camera or phone.
              </p>
            </div>
          )}

          {showExifUnrecognized && (
            <div className="rounded-md border border-border/40 bg-muted/30 p-4 text-center">
              <AlertCircle className="h-5 w-5 mx-auto mb-2 text-muted-foreground/70" />
              <p className="text-xs font-semibold text-foreground">
                EXIF metadata is present, but it contains none of the standard
                tags this viewer displays.
              </p>
              <p className="text-[10px] text-muted-foreground/70 mt-1.5 leading-relaxed">
                The APP1 EXIF block parsed successfully — it just holds only
                non-standard or vendor-specific tags this viewer has no row
                formatter for.
              </p>
            </div>
          )}

          {hasExif && (
            <>
              <div className="flex items-center justify-between gap-2 mb-1">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  EXIF Metadata
                </h3>
                <Button
                  onClick={handleCopyJson}
                  size="sm"
                  variant="outline"
                  className="h-8 text-[11px] font-semibold"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 mr-1.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy EXIF as JSON
                    </>
                  )}
                </Button>
              </div>

              <div className="overflow-hidden rounded-lg border border-border/40 bg-card">
                <dl className="divide-y divide-border/40">
                  {rows.map((row, i) => {
                    const Icon = row.icon;
                    return (
                      <div
                        key={i}
                        className="grid grid-cols-[7rem_1fr] sm:grid-cols-[8rem_1fr] gap-2 px-3 py-2.5"
                      >
                        <dt className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                          {Icon && (
                            <Icon className="h-3 w-3 shrink-0 text-primary/70" />
                          )}
                          <span className="truncate">{row.label}</span>
                        </dt>
                        <dd className="text-[11px] text-foreground break-words leading-snug">
                          {row.value}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </div>

              <p className="text-[10px] text-muted-foreground/60 leading-relaxed pt-1">
                All metadata was parsed inline in your browser from the
                JPEG&apos;s APP1 segment — no file data was uploaded to any
                server. Click <strong>Copy EXIF as JSON</strong> to copy the
                raw tag→value map (with hex tag IDs) to your clipboard.
              </p>
            </>
          )}
        </>
      }
      features={[
        {
          icon: Camera,
          title: 'Full EXIF Decode',
          desc: 'Inline pure-JS parser walks the JPEG APP1 marker, TIFF header (II/MM byte order), and IFD chain — pulling camera make/model, lens, focal length, aperture, shutter speed, ISO, flash, orientation, date taken, GPS coordinates, software and more.',
        },
        {
          icon: MapPin,
          title: 'GPS Geo-Tag',
          desc: 'Reads the GPS sub-IFD (lat/long DMS rationals + N/S/E/W refs) and converts to decimal degrees — with a one-click link to open the exact capture location in Google Maps.',
        },
        {
          icon: Shield,
          title: '100% Private',
          desc: 'Your photo is read as an ArrayBuffer and parsed entirely in your browser. No upload to any server, no signup, no telemetry. The bytes never leave your device.',
        },
        {
          icon: Star,
          title: 'Copy as JSON',
          desc: 'One button copies the full parsed EXIF tree (main + Exif sub-IFD + GPS sub-IFD) as a clean JSON object with hex tag IDs — perfect for developers, archivists, or piping into another tool.',
        },
      ]}
      faqs={[
        {
          q: 'Is the EXIF viewer free?',
          a: 'Yes. 100% free, no signup, no watermark, no daily limit. View EXIF on as many photos as you want.',
        },
        {
          q: 'What is EXIF metadata?',
          a: 'EXIF (Exchangeable Image File Format) is the metadata block embedded in JPEG photos by digital cameras and phones. It records the camera make & model, lens, focal length, aperture (f-number), shutter speed (exposure time), ISO speed, flash mode, orientation sensor, the exact date & time the photo was taken, and (if your camera has GPS) the latitude/longitude of where the photo was shot. This tool decodes all of it inline.',
        },
        {
          q: 'Why does my image show "No EXIF metadata found"?',
          a: 'PNG and WebP files almost never carry EXIF (PNG stores metadata in its own chunks, not in a JPEG APP1 segment). JPEGs that have been re-saved through most image editors, social media platforms (Facebook, Twitter, Instagram, WhatsApp), or batch-resize tools are routinely stripped of EXIF for privacy. Try a JPEG straight from the camera or phone gallery.',
        },
        {
          q: 'How does the parser work?',
          a: 'The file is read as an ArrayBuffer. The parser walks the JPEG marker stream to find the APP1 segment (marker 0xFFE1) carrying the "Exif\\0\\0" magic, then descends into the TIFF header — reading byte order ("II" little-endian or "MM" big-endian), the 0x002A magic, and the first Image File Directory. Each IFD entry is 12 bytes (tag + type + count + value/offset). The parser follows the Exif sub-IFD pointer (tag 0x8769) and GPS sub-IFD pointer (tag 0x8825) and decodes every entry. All wrapped in try/catch so corrupt EXIF never crashes the page.',
        },
        {
          q: 'Does my photo leave my device?',
          a: 'No. Everything — file read, EXIF parsing, GPS-to-Google-Maps link, clipboard copy — happens in your browser using the File API and a pure-JS EXIF parser. The image bytes are never uploaded to any server.',
        },
      ]}
      guideContent={
        <>
          <h3>What Is an Image EXIF Viewer?</h3>
          <p>
            An <strong>image EXIF viewer</strong> is a tool that reads the hidden metadata block embedded
            inside JPEG photos and displays it in a clean, readable list. When you snap a photo with a
            digital camera or a smartphone, the device does not just save the pixels — it also writes a
            block of text data into the file that records the camera make and model, the lens, the focal
            length, the aperture, the shutter speed, the ISO, the flash mode, the orientation sensor
            reading, the exact date and time the photo was taken, and (if your camera has GPS) the
            latitude and longitude of where you were standing. That block is called EXIF, short for
            Exchangeable Image File Format.
          </p>
          <p>
            Think of EXIF as a tiny sticky note attached to the back of every JPEG. An EXIF viewer is the
            tool that flips the photo over and reads that note for you. Instead of staring at a photo and
            wondering "what camera was this taken with?" or "where exactly was this shot?", you drop the
            file into the viewer and get back a tidy list of every piece of metadata the camera recorded —
            nothing is uploaded to any server, everything is parsed locally inside your browser.
          </p>

          <h3>Why Use Our Free Image EXIF Viewer?</h3>
          <p>Here are five reasons people pick our EXIF reader:</p>
          <ul>
            <li>
              <strong>Full EXIF decode, no library.</strong> A pure-JavaScript parser walks the JPEG APP1
              segment, descends into the TIFF header (both little-endian "II" and big-endian "MM"
              byte orders), and follows the IFD chain into the Exif sub-IFD and the GPS sub-IFD. You get
              camera make/model, lens, focal length, aperture, shutter speed, ISO, flash, orientation,
              date taken, GPS coordinates, software and more — all decoded on your device.
            </li>
            <li>
              <strong>GPS to Google Maps in one click.</strong> When the photo has a GPS sub-IFD, the
              tool converts the DMS rationals plus N/S/E/W reference tags into clean decimal degrees and
              builds a link that opens the exact capture spot in Google Maps. No more guessing where a
              photo was taken — click and see the pin on the map.
            </li>
            <li>
              <strong>Copy as JSON.</strong> One button copies the full parsed EXIF tree (main IFD +
              Exif sub-IFD + GPS sub-IFD) as a clean JSON object with hex tag IDs. Perfect for
              developers, archivists, photo forensics, or piping into another tool. No copy-paste
              gymnastics — one click and the whole tree is on your clipboard.
            </li>
            <li>
              <strong>100% private and browser-based.</strong> Your photo is read as an ArrayBuffer and
              parsed entirely in your browser using the File API. No file is ever uploaded to any server.
              No sign up. No telemetry. The bytes never leave your device — perfect for sensitive
              personal photos, client work, or confidential press images.
            </li>
            <li>
              <strong>Free and unlimited.</strong> View EXIF on as many photos as you want. No
              watermarks, no daily limits, no signup, no hidden fees. The tool is free forever.
            </li>
          </ul>

          <h3>How EXIF Metadata Works: A Simple Explanation</h3>
          <p>
            Behind the screen, the tool uses three built-in browser features: the <strong>File API</strong>
            to read the photo as an ArrayBuffer, a <strong>pure-JS EXIF parser</strong> (~150 lines of
            code, no npm library) that walks the JPEG marker stream, and the <strong>Clipboard API</strong>
            for one-click JSON copy. When you drop a photo into the tool, the parser does five things:
          </p>
          <p>
            First, it scans the JPEG byte stream for the APP1 marker (0xFFE1) that carries the
            "Exif\0\0" magic header. Second, it reads the TIFF header that follows — picking up the byte
            order ("II" for little-endian or "MM" for big-endian) and the 0x002A magic number that proves
            this is a real TIFF block. Third, it walks the first Image File Directory (IFD0), where every
            entry is exactly 12 bytes long: tag ID (2 bytes) + data type (2 bytes) + count (4 bytes) +
            value or offset (4 bytes). If the value fits in 4 bytes it is stored inline; otherwise the
            4-byte field is a pointer to the real data.
          </p>
          <p>
            Fourth, the parser follows two important pointers — the Exif sub-IFD pointer (tag 0x8769)
            that holds lens, focal length, aperture, and exposure data, and the GPS sub-IFD pointer (tag
            0x8825) that holds latitude, longitude, altitude, and a timestamp. Fifth, it formats every
            decoded value into a human-readable string (DMS to decimal degrees for GPS, rationals to
            fractions for aperture, milliseconds to "1/250 s" for shutter speed). The whole pipeline is
            wrapped in try/catch, so a corrupt EXIF segment never crashes the page — you just see a
            friendly "Could not parse EXIF" message.
          </p>

          <h3>Step-by-Step: Using the Image EXIF Viewer</h3>
          <p>Follow these four steps to read the EXIF from any JPEG:</p>
          <ol>
            <li>
              <strong>Drop your JPEG.</strong> Click the upload zone and pick a JPEG photo, drag a file
              onto the zone, or paste a screenshot from your clipboard with Ctrl/Cmd + V. The image
              preview appears on the left. JPG files work best — PNG and WebP usually do not carry EXIF.
            </li>
            <li>
              <strong>Wait for the parse.</strong> The file is read as an ArrayBuffer and the parser
              walks the APP1 marker, TIFF header, IFD0, Exif sub-IFD, and GPS sub-IFD in a few
              milliseconds. The decoded rows appear on the right with a small icon next to each one
              (camera, lens, aperture, clock, map pin, etc.) so you can scan them at a glance.
            </li>
            <li>
              <strong>Read and explore.</strong> Scroll the list to see camera make and model, lens,
              focal length, aperture (f-number), shutter speed, ISO speed, flash mode, orientation, date
              taken, software, and (if present) GPS coordinates with a one-click Google Maps link. Each
              row is a single line so you can read top-to-bottom in seconds.
            </li>
            <li>
              <strong>Copy as JSON.</strong> Click <strong>Copy EXIF as JSON</strong> to copy the full
              parsed tree to your clipboard — main IFD + Exif sub-IFD + GPS sub-IFD, with hex tag IDs as
              keys. Paste into a text editor, a developer console, or another tool. The button turns
              green and shows "Copied" for a moment so you know it worked.
            </li>
          </ol>

          <h3>Real-World Examples of Using EXIF Data</h3>
          <p>Here are three real jobs where an EXIF viewer saves the day:</p>
          <ul>
            <li>
              <strong>Recovering a forgotten photo location.</strong> A photographer took a sunset shot
              on vacation two years ago and cannot remember the beach. They drop the JPEG into the EXIF
              viewer, see the GPS coordinates in the list, click the Google Maps link, and the exact spot
              pops up — ready to be added to a travel blog or shared with friends.
            </li>
            <li>
              <strong>Proving a photo is genuine.</strong> A journalist needs to verify that a photo
              from a source was actually taken with the claimed camera on the claimed date. They drop
              the JPEG into the viewer and check the make/model, the date taken, the software field
              (Photoshop, Lightroom, or none), and the orientation. If the software field names an
              editor, or the date does not match the story, they know the image was tampered with.
            </li>
            <li>
              <strong>Reverse-engineering a hero shot.</strong> A hobbyist sees a stunning wildlife
              photo online and wants to know what lens was used. They save the JPEG (with EXIF still
              intact), drop it into the viewer, and read the focal length, aperture, shutter speed, ISO,
              and lens model. They now know the photo was shot at 400mm, f/4, 1/2000s, ISO 800 — and can
              plan their own gear purchase with that knowledge.
            </li>
          </ul>

          <h3>Who Uses an Image EXIF Viewer? Industries and Roles</h3>
          <p>Lots of people need to read photo metadata. Here are five common groups:</p>
          <ul>
            <li>
              <strong>Photographers — workflow and recall.</strong> Pros check the EXIF of their own
              shots to remember the lens, focal length, and exposure they used for a keeper, so they can
              repeat the setup. They also use it to sort photos by camera body or by date taken when
              organizing a big shoot.
            </li>
            <li>
              <strong>Journalists &amp; investigators — verifying authenticity.</strong> Reporters and
              OSINT analysts inspect EXIF to confirm when, where, and with what device a photo was
              taken. The software field is a giveaway for retouched images, and GPS coordinates can
              place a photo at a real-world location.
            </li>
            <li>
              <strong>Stock photo buyers — checking license tags.</strong> Buyers and art directors
              drop a downloaded stock image into the viewer to read the embedded copyright, creator,
              and software fields before publishing. The EXIF often carries the photographer's name and
              contact info.
            </li>
            <li>
              <strong>Real estate &amp; insurance — date and location proof.</strong> Agents and
              adjusters use the date taken and GPS coordinates to prove a property photo was captured
              on a specific day at a specific place. Useful for before/after claim photos and listing
              audits.
            </li>
            <li>
              <strong>Developers &amp; archivists — JSON pipelines.</strong> Engineers building photo
              apps and digital archivists preserving old JPEGs use the Copy as JSON button to dump the
              EXIF tree into a script, a database, or a preservation log. The hex tag IDs make it easy
              to script against any field.
            </li>
          </ul>

          <h3>Image EXIF Viewer Glossary: Key Terms Explained</h3>
          <p>These six words show up a lot when people talk about EXIF. Here is what each one means:</p>
          <dl>
            <div>
              <dt><strong>EXIF</strong></dt>
              <dd>Exchangeable Image File Format. The metadata block embedded in JPEG photos by digital
              cameras and phones. Records camera make/model, lens, focal length, aperture, shutter
              speed, ISO, flash, orientation, date taken, and GPS coordinates (when available).</dd>
            </div>
            <div>
              <dt><strong>APP1 marker</strong></dt>
              <dd>The JPEG byte-stream marker (0xFFE1) that carries the EXIF block. The parser scans the
              byte stream for this marker, then reads the "Exif\0\0" magic and the TIFF header that
              follow it.</dd>
            </div>
            <div>
              <dt><strong>IFD (Image File Directory)</strong></dt>
              <dd>A list of metadata entries inside the TIFF block. Each entry is exactly 12 bytes: a
              tag ID, a data type, a count, and a value or pointer. The parser walks three IFDs: IFD0
              (main tags), the Exif sub-IFD (lens and exposure tags), and the GPS sub-IFD (lat/long
              and altitude).</dd>
            </div>
            <div>
              <dt><strong>Focal length</strong></dt>
              <dd>The distance from the lens to the sensor, in millimeters. A 50mm lens is "normal", a
              400mm is a long telephoto, and a 16mm is an ultra-wide. EXIF stores focal length as a
              rational (e.g., 400/1) and the tool shows it as a clean "400 mm".</dd>
            </div>
            <div>
              <dt><strong>Aperture (f-number)</strong></dt>
              <dd>The size of the lens opening, written as f/1.4, f/2.8, f/4, f/8, f/16, etc. Smaller
              numbers mean a larger opening, more light, and a blurrier background. EXIF stores it as a
              rational like 28/10 (f/2.8) and the tool formats it as "f/2.8".</dd>
            </div>
            <div>
              <dt><strong>GPS sub-IFD</strong></dt>
              <dd>A sub-directory of EXIF tags that holds the latitude, longitude, altitude, and a
              timestamp for where the photo was shot. The tool converts the DMS rationals (degrees,
              minutes, seconds) plus the N/S/E/W reference into clean decimal degrees and a Google
              Maps link.</dd>
            </div>
          </dl>

          <h3>Tips for Getting the Best Results</h3>
          <p>Follow these five tips and you will get clean, complete EXIF reads every time:</p>
          <ul>
            <li>
              <strong>Use a JPEG straight from the camera or phone.</strong> The original file in your
              camera roll or SD card has the richest EXIF. Avoid screenshots, re-saved JPEGs, or images
              that have passed through social media — those are routinely stripped for privacy.
            </li>
            <li>
              <strong>Avoid PNG and WebP for EXIF reads.</strong> PNG stores metadata in its own chunks
              (tEXt, iTXt), not in a JPEG APP1 segment, so this parser will report "No EXIF metadata
              found". WebP uses XMP and EXIF XMP-like containers. For metadata reading, JPEG is the
              gold standard.
            </li>
            <li>
              <strong>Check the software field for retouching.</strong> If the Software tag names
              Photoshop, Lightroom, Snapseed, or GIMP, the photo was edited after capture. A clean
              "Software: X-T3 Ver4.00" (or similar camera firmware string) means the JPEG is straight
              from the camera.
            </li>
            <li>
              <strong>Use the GPS link to confirm location.</strong> When the GPS sub-IFD is present,
              always click the Google Maps link to verify the pin. Older phones sometimes cache a stale
              GPS fix, so the pin may be a few hundred meters off — but it will get you to the right
              block.
            </li>
            <li>
              <strong>Use Copy as JSON for bulk processing.</strong> If you need to script against EXIF
              (e.g., building a photo index), use Copy as JSON to get the full tree with hex tag IDs.
              Paste into a .json file, run jq or a Node script against it, and you have a structured
              metadata record for every photo.
            </li>
          </ul>

          <h3>Common Mistakes to Avoid</h3>
          <p>These four mistakes cause most EXIF-reading confusion:</p>
          <ul>
            <li>
              <strong>Expecting EXIF on every image.</strong> PNG, WebP, GIF, and most stripped JPEGs
              (from Facebook, WhatsApp, Instagram, or compressed email attachments) carry no EXIF. The
              tool will show "No EXIF metadata found in this image." — that is correct, not a bug. Use a
              JPEG straight from the camera or phone gallery.
            </li>
            <li>
              <strong>Confusing date taken with date modified.</strong> EXIF DateTimeOriginal is when
              the shutter was pressed. The file's filesystem modified date is when you last saved,
              copied, or moved the file. They are usually different — and only the EXIF one reflects
              when the photo was actually captured.
            </li>
            <li>
              <strong>Assuming GPS is always accurate.</strong> A phone's GPS can take a few seconds to
              lock on, and indoor shots often inherit the last known fix. Treat GPS coordinates as a
              strong hint, not a survey-grade truth. Always click the map link to sanity-check the pin.
            </li>
            <li>
              <strong>Forgetting that EXIF can be stripped for privacy.</strong> When you share a JPEG
              online, the platform (Twitter, Facebook, Instagram, WhatsApp) usually strips EXIF before
              serving the public copy. So the image your friends download will not have your camera
              info or your GPS — but the original on your phone still does. Run anything you intend to
              share through this viewer first to see what you are leaking.
            </li>
          </ul>

          <h3>Image EXIF Viewer vs Other Metadata Tools</h3>
          <p>
            An <strong>OS-level file info panel</strong> (right-click → Properties on Windows, Get Info
            on macOS) shows only a tiny subset of EXIF: dimensions, file size, and sometimes the date
            taken. It does not show the lens, focal length, aperture, shutter speed, ISO, flash, or GPS.
            It is fine for a quick sanity check, but useless for any real photo work.
          </p>
          <p>
            A <strong>dedicated EXIF viewer like ours</strong> decodes the entire EXIF tree — IFD0, Exif
            sub-IFD, and GPS sub-IFD — into a clean, icon-tagged list, with a one-click Google Maps link
            for GPS coordinates and a one-click JSON copy for developers. The trade-off is that it only
            works on one file at a time, but most jobs (verifying a photo, checking your own gear,
            reading GPS) only need one file. For batch metadata inspection of an entire folder, you
            would want a bulk EXIF dumper — but for everyday use, a single-file viewer is faster,
            cleaner, and 100% private.
          </p>

          <h3>Ready to View Your Photo&apos;s Hidden Data?</h3>
          <p>
            You now know what EXIF is, how the parser works, who uses it, and what mistakes to avoid.
            The next step is to try it yourself. Open the tool above, drop a JPEG straight from your
            camera or phone gallery onto the upload zone, and in a few milliseconds you will see the
            full decoded metadata list — camera make/model, lens, focal length, aperture, shutter
            speed, ISO, flash, orientation, date taken, and GPS coordinates with a one-click Google
            Maps link. Click <strong>Copy EXIF as JSON</strong> to dump the full tree to your
            clipboard for scripting or archiving. It is free, private, and runs fully inside your
            browser.
          </p>
          <p>
            <a href="#tool">Jump back to the EXIF viewer above ↑</a>
          </p>
        </>
      }
      demoImage={
        <ToolDemoImage
          src="/images/image-tools/image-exif-viewer.webp"
          alt="Free online EXIF viewer illustration showing a photo with a metadata information panel and magnifying glass"
          ariaLabel="image-exif-viewer illustration"
          eager={false}
        />
      }
    />
  );
}
