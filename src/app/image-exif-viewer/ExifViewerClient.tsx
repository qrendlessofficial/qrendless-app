'use client';
import { useState, useCallback, useRef, type ReactNode } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Button } from '@/components/ui/button';
import {
  Camera, Copy, Check, Shield, Zap, Star, Globe, MapPin, AlertCircle, Aperture, Clock,
} from 'lucide-react';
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
 * Walk one IFD, writing every entry into `target`. Recurses into the Exif
 * sub-IFD (tag 0x8769) and GPS sub-IFD (tag 0x8825) when their LONG pointer
 * values are encountered.
 */
function parseIFD(
  view: DataView,
  ifdStart: number,
  tiffStart: number,
  le: boolean,
  length: number,
  target: Record<number, ExifValue>,
  result: ExifData,
): void {
  if (ifdStart < 0 || ifdStart + 2 > length) return;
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
        parseIFD(view, tiffStart + value, tiffStart, le, length, result.exif, result);
      } else if (tag === 0x8825 && typeof value === 'number') {
        // GPSIFDPointer
        parseIFD(view, tiffStart + value, tiffStart, le, length, result.gps, result);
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
        parseIFD(view, tiffStart + ifd0Offset, tiffStart, le, length, result.main, result);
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

  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    if (file.size > 50 * 1024 * 1024) return; // 50 MB cap
    const url = URL.createObjectURL(file);
    setOriginalUrl(url);
    setOriginalFile(file);
    setExifData(null);
    setParseError(false);
    const img = new Image();
    img.onload = () =>
      setOriginalDims({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => {
      setOriginalUrl(null);
      setOriginalFile(null);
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
  const handleReset = useCallback(() => {
    if (originalUrl) URL.revokeObjectURL(originalUrl);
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
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API can be blocked in non-secure contexts — fall back to
      // a temporary <textarea> + document.execCommand('copy').
      try {
        const ta = document.createElement('textarea');
        ta.value = json;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        /* give up silently */
      }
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
      rows.push({
        label: 'GPS Altitude',
        value: `${(altitude[0] / altitude[1]).toFixed(1)} m above sea level`,
      });
    }
  }

  const hasImage = !!originalUrl;
  const hasExif = !!exifData && rows.length > 0;
  const showNoExif = !parseError && (!exifData || rows.length === 0);

  return (
    <ImageToolShell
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
      seoTitle="Free Image EXIF Viewer Online — View Photo Metadata & Camera Settings | QREndlessPro"
      seoDescription="View all EXIF metadata embedded in a photo — camera, lens, focal length, aperture, shutter speed, ISO, flash, orientation, date taken, and GPS. 100% browser-based, no upload, no signup."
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

          {showNoExif && !parseError && (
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
    />
  );
}
