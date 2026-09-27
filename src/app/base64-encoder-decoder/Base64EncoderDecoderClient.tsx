'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Copy, Check, Download, ArrowLeftRight, Upload,
  Shield, Zap, Star, Binary, FileBox, Loader2,
} from 'lucide-react';

/**
 * Base64 Encoder / Decoder — UTF-8 safe, handles text and files.
 *
 * All encoding/decoding runs in the browser — no server, no upload.
 * UTF-8 safety: encoding uses `new TextEncoder().encode(text)` → bytes →
 * chunked `String.fromCharCode(...chunk)` → `btoa`. Decoding reverses
 * this with chunked `atob` → `Uint8Array` → `new TextDecoder().decode()`.
 * This is safe for non-ASCII (emoji, CJK, etc.), unlike the naive
 * `btoa(unescape(encodeURIComponent(text)))` shortcut which is a common
 * source of mangled UTF-8.
 *
 * Chunking (32KB chunks for encoding, multiple-of-4 chunks for decoding)
 * avoids the "Maximum call stack size exceeded" crash that hits naive
 * `String.fromCharCode(...new Uint8Array(hugeBuffer))` on large inputs.
 */

const CHUNK_SIZE = 32 * 1024;                          // 32 KB
const DECODE_CHUNK = Math.floor(CHUNK_SIZE / 4) * 4;   // 32764 — multiple of 4
const MAX_OUTPUT_BYTES = 50 * 1024 * 1024;              // 50 MB cap (mobile OOM guard)

// ---------------------------------------------------------------------------
//  Encoding helpers
// ---------------------------------------------------------------------------

/** Build a binary string from a Uint8Array in 32KB chunks (avoids call-stack overflow). */
function bytesToBinaryString(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const end = Math.min(i + CHUNK_SIZE, bytes.length);
    const chunk = bytes.subarray(i, end);
    // Spread of a Uint8Array (iterable) into String.fromCharCode.
    // 32KB chunk is well under V8's spread-call limit (~65K args), so this is safe.
    binary += String.fromCharCode(...chunk);
  }
  return binary;
}

/** Encode a UTF-8 string to Base64. */
function encodeText(text: string): string {
  if (!text) return '';
  const bytes = new TextEncoder().encode(text);
  return btoa(bytesToBinaryString(bytes));
}

/** Encode raw bytes (e.g. a file's ArrayBuffer) to Base64. */
function encodeBytes(bytes: Uint8Array): string {
  if (bytes.length === 0) return '';
  return btoa(bytesToBinaryString(bytes));
}

// ---------------------------------------------------------------------------
//  Decoding helpers
// ---------------------------------------------------------------------------

/**
 * Decode a Base64 string into a fresh Uint8Array. Uses chunked `atob` so
 * very large Base64 strings don't overflow the call stack. Whitespace is
 * stripped first; the standard RFC 4648 alphabet (A-Z a-z 0-9 + / =) is
 * enforced — URL-safe variants (`-` and `_`) throw a friendly error.
 */
function decodeToBytes(b64: string): Uint8Array {
  if (!b64) return new Uint8Array(0);
  const clean = b64.replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean)) {
    throw new Error(
      'Invalid Base64: the input contains characters outside the standard alphabet (A–Z, a–z, 0–9, "+", "/", "="). URL-safe Base64 ("-" and "_") is not supported — please convert it first.'
    );
  }
  if (clean.length % 4 !== 0) {
    throw new Error(
      `Invalid Base64: the length after trimming whitespace is ${clean.length}, which is not a multiple of 4. Base64 strings must be padded with "=" to a multiple of 4.`
    );
  }

  const parts: Uint8Array[] = [];
  let total = 0;
  for (let i = 0; i < clean.length; i += DECODE_CHUNK) {
    const end = Math.min(i + DECODE_CHUNK, clean.length);
    const bin = atob(clean.slice(i, end));
    const bytes = new Uint8Array(bin.length);
    for (let j = 0; j < bin.length; j++) bytes[j] = bin.charCodeAt(j);
    parts.push(bytes);
    total += bytes.length;
  }
  const result = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

/** Detect binary content: a null byte anywhere in a 4KB head sample, or >5% non-printable bytes. */
function looksLikeBinary(bytes: Uint8Array): boolean {
  if (bytes.length === 0) return false;
  const sample = Math.min(bytes.length, 4096);
  let nonPrintable = 0;
  for (let i = 0; i < sample; i++) {
    const b = bytes[i];
    if (b === 0) return true;                 // null byte → definitely binary
    if (b < 32 && b !== 9 && b !== 10 && b !== 13) nonPrintable++;
    if (b === 127) nonPrintable++;            // DEL
  }
  return nonPrintable / sample > 0.05;
}

/** Guess a sensible file extension from magic bytes / text prefix. */
function guessExtension(bytes: Uint8Array): string {
  if (bytes.length < 4) return 'bin';

  // --- Text-format sniff (only meaningful if !looksLikeBinary) ---
  try {
    const head = bytes.subarray(0, Math.min(bytes.length, 256));
    const text = new TextDecoder('utf-8', { fatal: false }).decode(head).trimStart().toLowerCase();
    if (text.startsWith('<?xml')) return 'xml';
    if (text.startsWith('<svg')) return 'svg';
    if (text.startsWith('<!doctype html') || text.startsWith('<html') || text.startsWith('<!doctype')) return 'html';
    if (text.startsWith('{') || text.startsWith('[')) return 'json';
  } catch { /* ignore — fall through to byte sniff */ }

  const b = bytes;
  // Images
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'gif';
  if (b[0] === 0x42 && b[1] === 0x4d) return 'bmp';
  // Documents
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return 'pdf';
  // Archives / compressed
  if (b[0] === 0x50 && b[1] === 0x4b && (b[2] === 0x03 || b[2] === 0x05 || b[2] === 0x07)) return 'zip'; // docx/xlsx/pptx/jar/apk also
  if (b[0] === 0x1f && b[1] === 0x8b) return 'gz';
  // Audio
  if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) return 'mp3';                 // ID3 tag
  if (b[0] === 0xff && (b[1] === 0xfb || b[1] === 0xf3 || b[1] === 0xf2)) return 'mp3';
  if (b[0] === 0x4f && b[1] === 0x67 && b[2] === 0x67 && b[3] === 0x53) return 'ogg';
  if (b[0] === 0x66 && b[1] === 0x4c && b[2] === 0x61 && b[3] === 0x43) return 'flac';
  // Video / ISO-BMFF container (mp4 / mov / m4a / m4v)
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) {
    if (b.length > 12) {
      const brand = String.fromCharCode(b[8], b[9], b[10], b[11]);
      if (brand === 'M4A ' || brand === 'M4B ' || brand === 'M4P ') return 'm4a';
      if (brand === 'qt  ') return 'mov';
      if (brand === 'M4V ' || brand === 'mp42') return 'mp4';
    }
    return 'mp4';
  }
  // RIFF family (WebP / WAV / AVI)
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b.length > 11) {
    const fmt = String.fromCharCode(b[8], b[9], b[10], b[11]);
    if (fmt === 'WEBP') return 'webp';
    if (fmt === 'WAVE') return 'wav';
    if (fmt === 'AVI ') return 'avi';
  }
  // Icons / fonts
  if (b[0] === 0x00 && b[1] === 0x00 && b[2] === 0x01 && b[3] === 0x00) return 'ico';
  if (b[0] === 0x77 && b[1] === 0x4f && b[2] === 0x46 && b[3] === 0x46) return 'woff';
  if (b[0] === 0x77 && b[1] === 0x4f && b[2] === 0x46 && b[3] === 0x32) return 'woff2';
  // Tar (ustar magic at offset 257)
  if (bytes.length > 262 && b[257] === 0x75 && b[258] === 0x73 && b[259] === 0x74 && b[260] === 0x61 && b[261] === 0x72) return 'tar';

  return 'bin';
}

const FORMAT_LABELS: Record<string, string> = {
  jpg: 'JPEG image', png: 'PNG image', gif: 'GIF image', bmp: 'BMP image',
  webp: 'WebP image', pdf: 'PDF document', zip: 'ZIP archive (or Office Open XML)',
  gz: 'GZip archive', mp3: 'MP3 audio', m4a: 'M4A audio', mp4: 'MP4 video',
  mov: 'QuickTime video', avi: 'AVI video', wav: 'WAV audio', ico: 'Windows icon',
  woff: 'WOFF font', woff2: 'WOFF2 font', ogg: 'OGG media', flac: 'FLAC audio',
  xml: 'XML document', svg: 'SVG image', html: 'HTML document', json: 'JSON document',
  tar: 'Tar archive', bin: 'Binary file',
};

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function charCount(s: string): string {
  if (!s) return '0 chars';
  const n = s.length;
  return `${n.toLocaleString()} char${n === 1 ? '' : 's'}`;
}

// ---------------------------------------------------------------------------
//  Download helpers
// ---------------------------------------------------------------------------

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// ---------------------------------------------------------------------------
//  Main component
// ---------------------------------------------------------------------------

type Mode = 'encode' | 'decode';

export default function Base64EncoderDecoderClient() {
  const [mode, setMode] = useState<Mode>('encode');
  const [fileMode, setFileMode] = useState(false);
  const [input, setInput] = useState('');

  // Output state — either a string (Base64 in encode mode, or decoded text
  // when the bytes were valid UTF-8 in decode-text mode), or raw bytes
  // (when decoding binary content).
  const [output, setOutput] = useState('');
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const [outputIsBinary, setOutputIsBinary] = useState(false);
  const [outputExt, setOutputExt] = useState('bin');

  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [copied, setCopied] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // ----- Processing effect (80ms debounce to keep typing snappy) -----
  useEffect(() => {
    setError('');
    setWarning('');
    let cancelled = false;

    const id = setTimeout(() => {
      try {
        // ===== File mode =====
        if (fileMode) {
          if (mode === 'encode') {
            // File → Base64
            if (!file) {
              setOutput('');
              setOutputBytes(null);
              setOutputIsBinary(false);
              setOutputExt('bin');
              return;
            }
            setIsProcessing(true);
            file.arrayBuffer().then(
              (buf) => {
                if (cancelled) return;
                try {
                  const bytes = new Uint8Array(buf);
                  const encoded = encodeBytes(bytes);
                  setOutput(encoded);
                  setOutputBytes(null);
                  setOutputIsBinary(false);
                  setOutputExt('txt');
                  if (encoded.length > MAX_OUTPUT_BYTES) {
                    setWarning(
                      `Encoded output is ${formatBytes(encoded.length)}, which exceeds the ${formatBytes(MAX_OUTPUT_BYTES)} safety cap. The browser may slow down or crash on low-memory devices.`
                    );
                  }
                } catch (e) {
                  if (!cancelled) setError(`Failed to encode file: ${e instanceof Error ? e.message : String(e)}`);
                } finally {
                  if (!cancelled) setIsProcessing(false);
                }
              },
              (e) => {
                if (!cancelled) {
                  setError(`Failed to read file: ${e instanceof Error ? e.message : String(e)}`);
                  setIsProcessing(false);
                }
              }
            );
            return;
          }

          // File mode + Decode: input textarea holds the file's Base64.
          if (!input.trim()) {
            setOutput('');
            setOutputBytes(null);
            setOutputIsBinary(false);
            setOutputExt('bin');
            return;
          }
          setIsProcessing(true);
          try {
            const bytes = decodeToBytes(input);
            if (cancelled) return;
            const ext = guessExtension(bytes);
            setOutputBytes(bytes);
            setOutputIsBinary(true);
            setOutputExt(ext);
            setOutput(
              `[Binary data — ${formatBytes(bytes.length)}]\n` +
              `[Detected format: ${FORMAT_LABELS[ext] || 'Unknown'}]\n` +
              `[Click Download to save as decoded.${ext}]`
            );
            if (bytes.length > MAX_OUTPUT_BYTES) {
              setWarning(
                `Decoded size is ${formatBytes(bytes.length)}, which exceeds the ${formatBytes(MAX_OUTPUT_BYTES)} safety cap. Download may be slow on mobile.`
              );
            }
          } catch (e) {
            if (!cancelled) setError(e instanceof Error ? e.message : String(e));
          } finally {
            if (!cancelled) setIsProcessing(false);
          }
          return;
        }

        // ===== Text mode =====
        if (mode === 'encode') {
          if (!input) {
            setOutput('');
            setOutputBytes(null);
            setOutputIsBinary(false);
            setOutputExt('bin');
            return;
          }
          const encoded = encodeText(input);
          setOutput(encoded);
          setOutputBytes(null);
          setOutputIsBinary(false);
          setOutputExt('txt');
          if (encoded.length > MAX_OUTPUT_BYTES) {
            setWarning(
              `Encoded output is ${formatBytes(encoded.length)}, which exceeds the ${formatBytes(MAX_OUTPUT_BYTES)} safety cap.`
            );
          }
          return;
        }

        // Text mode + Decode
        if (!input.trim()) {
          setOutput('');
          setOutputBytes(null);
          setOutputIsBinary(false);
          setOutputExt('bin');
          return;
        }
        setIsProcessing(true);
        try {
          const bytes = decodeToBytes(input);
          if (cancelled) return;
          const binary = looksLikeBinary(bytes);
          const ext = guessExtension(bytes);
          if (binary) {
            setOutputBytes(bytes);
            setOutputIsBinary(true);
            setOutputExt(ext);
            setOutput(
              `[Binary data — ${formatBytes(bytes.length)}]\n` +
              `[Detected format: ${FORMAT_LABELS[ext] || 'Unknown'}]\n` +
              `[Click Download to save as decoded.${ext}]`
            );
          } else {
            const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
            setOutput(text);
            setOutputBytes(null);
            setOutputIsBinary(false);
            setOutputExt('txt');
          }
          if (bytes.length > MAX_OUTPUT_BYTES) {
            setWarning(
              `Decoded size is ${formatBytes(bytes.length)}, which exceeds the ${formatBytes(MAX_OUTPUT_BYTES)} safety cap.`
            );
          }
        } catch (e) {
          if (!cancelled) setError(e instanceof Error ? e.message : String(e));
        } finally {
          if (!cancelled) setIsProcessing(false);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      }
    }, 80);

    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [mode, fileMode, input, file]);

  // ----- Handlers -----
  const handleSwap = useCallback(() => {
    // Swap is meaningful only when output is a string we can re-paste into
    // the input (i.e., not binary). In binary mode we have nothing to swap.
    if (!output || outputIsBinary) return;
    setInput(output);
    setMode((m) => (m === 'encode' ? 'decode' : 'encode'));
    setOutput('');
    setOutputBytes(null);
    setOutputIsBinary(false);
  }, [output, outputIsBinary]);

  const handleCopy = useCallback(async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for non-secure contexts
      const ta = document.createElement('textarea');
      ta.value = output;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        if (copyTimer.current) clearTimeout(copyTimer.current);
        copyTimer.current = setTimeout(() => setCopied(false), 1800);
      } catch { /* ignore */ }
      document.body.removeChild(ta);
    }
  }, [output]);

  const handleDownload = useCallback(() => {
    // Encode mode: always download Base64 as .txt
    if (mode === 'encode') {
      if (!output) return;
      const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
      triggerDownload(blob, 'encoded.txt');
      return;
    }
    // Decode mode: prefer raw bytes if binary; else fall back to text.
    if (outputBytes && outputIsBinary) {
      const blob = new Blob([outputBytes], { type: 'application/octet-stream' });
      triggerDownload(blob, `decoded.${outputExt}`);
      return;
    }
    if (output) {
      const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
      triggerDownload(blob, `decoded.${outputExt || 'txt'}`);
    }
  }, [mode, output, outputBytes, outputIsBinary, outputExt]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setFile(f);
    // Reset the input so picking the same file again still fires onChange
    e.target.value = '';
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) setFile(f);
  }, []);

  const handleRemoveFile = useCallback(() => {
    setFile(null);
    setOutput('');
    setOutputBytes(null);
    setOutputIsBinary(false);
    setOutputExt('bin');
  }, []);

  // When toggling file mode or mode, clear the output so we don't display
  // stale text from the previous configuration.
  useEffect(() => {
    // no-op: state is recomputed by the main effect. This just exists to
    // ensure stale binary preview text is cleared immediately when the
    // user switches mode or file mode (rather than after the 80ms debounce).
    setOutput('');
    setOutputBytes(null);
    setOutputIsBinary(false);
    setOutputExt('bin');
  }, [mode, fileMode]);

  // Compute download button label & disabled state
  const canDownload =
    mode === 'encode'
      ? !!output
      : !!(outputBytes && outputIsBinary) || !!output;
  const downloadLabel =
    mode === 'encode'
      ? 'Download .txt'
      : outputIsBinary
        ? `Download .${outputExt}`
        : 'Download .txt';
  const canSwap = !!output && !outputIsBinary;
  const canCopy = !!output;

  // ===== UI =====
  const inputLabel =
    fileMode && mode === 'encode'
      ? null
      : mode === 'encode'
        ? 'Text to encode'
        : 'Base64 to decode';
  const outputLabel =
    mode === 'encode'
      ? 'Base64 output'
      : outputIsBinary
        ? 'Decoded output'
        : 'Decoded text';

  return (
    <GeneratorToolShell
      title="Base64 Encoder / Decoder"
      seoTitle="Free Base64 Encoder Decoder Online — UTF-8 Safe | QREndlessPro"
      seoDescription="Encode text to Base64 and decode Base64 back to text — UTF-8 safe, supports files up to 50MB, chunked processing for large inputs. 100% browser-based, no signup, no upload, unlimited."
      features={[
        { icon: Binary, title: 'UTF-8 Safe Encoding', desc: 'Uses the standard TextEncoder/TextDecoder pipeline — never mangles emoji, CJK, or other multi-byte characters like the naive `btoa(unescape(encodeURIComponent(...)))` shortcut does.' },
        { icon: Shield, title: '100% Private', desc: 'All encoding and decoding happens in your browser. No file is ever uploaded — your text and binary data never leave your device. No signup, no cookies.' },
        { icon: Zap, title: 'Chunked Processing', desc: 'Input bytes are processed in 32KB chunks (and Base64 in 4-aligned chunks) to avoid the "Maximum call stack exceeded" crash that hits naive `String.fromCharCode(...hugeArray)` on large files.' },
        { icon: Star, title: 'Text & File Mode', desc: 'Encode raw text or any file (images, PDFs, ZIPs). For decoded binary content the file type is auto-detected from magic bytes and the right extension is suggested on download.' },
      ]}
      faqs={[
        { q: 'Is this Base64 encoder/decoder safe for non-ASCII text (emoji, Chinese, etc.)?', a: 'Yes. Encoding uses `new TextEncoder().encode(text)` (which produces UTF-8 bytes) before applying `btoa`, and decoding reverses this with `new TextDecoder().decode(bytes)`. This is the correct UTF-8-safe pipeline. The shortcut `btoa(unescape(encodeURIComponent(text)))` you see in many older tutorials also works, but is harder to read and easier to get wrong.' },
        { q: 'Can I encode or decode files (images, PDFs, ZIPs)?', a: 'Yes. Tick "Encode a file instead" to switch to file mode. For encoding, drop in any file — it is read as an ArrayBuffer and converted to Base64 in 32KB chunks. For decoding, paste the file\'s Base64 into the textarea and the tool will reconstruct the original bytes; the file type is auto-detected from its magic bytes and the correct extension is suggested when you click Download.' },
        { q: 'Why does large input sometimes crash other Base64 tools?', a: 'The most common cause is `String.fromCharCode(...new Uint8Array(buffer))` — spreading the entire byte array as function arguments blows the call stack once the buffer is bigger than ~64KB. This tool processes the input in 32KB chunks (and Base64 in chunks that are always a multiple of 4 characters to stay aligned) so very large inputs are handled without overflowing the stack.' },
        { q: 'Is there a size limit?', a: 'There is a 50MB soft cap on the output size to prevent out-of-memory crashes on mobile devices. If your input produces a larger output, the tool will still try to process it but will show a warning. The browser will be slow or may crash on very low-memory devices (older phones, tabs with many other sites open).' },
        { q: 'My Base64 has "-" and "_" instead of "+" and "/". What\'s wrong?', a: 'That\'s the "URL-safe" Base64 variant (RFC 4648 §5). This tool only accepts the standard alphabet (A–Z, a–z, 0–9, "+", "/", and "=" padding) and will show a friendly error if it sees "-" or "_". Convert URL-safe to standard first (replace "-" with "+" and "_" with "/") and decoding will work.' },
        { q: 'Is anything uploaded to a server?', a: 'No. The tool is 100% client-side. There are no API calls, no server actions, no analytics on your input. You can verify this by opening your browser\'s DevTools Network tab — you will see zero requests when you encode or decode, even for very large files.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Mode selector */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Mode</label>
            <div className="grid grid-cols-2 gap-1.5">
              {(['encode', 'decode'] as const).map((m) => {
                const active = mode === m;
                const label = m === 'encode' ? 'Encode' : 'Decode';
                const tag = m === 'encode' ? 'TEXT → BASE64' : 'BASE64 → TEXT';
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    aria-pressed={active}
                    className={`rounded-lg px-3 py-2 text-left transition-colors ${
                      active
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'
                    }`}
                  >
                    <span className="block text-xs sm:text-sm font-bold">{label}</span>
                    <span className={`block text-[9px] sm:text-[10px] font-semibold tracking-wider mt-0.5 ${active ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>{tag}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* File mode toggle */}
          <label className="flex items-center gap-2 cursor-pointer rounded-md border border-border/40 px-2.5 py-2 hover:bg-muted/40 transition-colors">
            <Checkbox checked={fileMode} onCheckedChange={(v) => setFileMode(v === true)} />
            <span className="text-[11px] font-medium text-foreground">Encode a file instead{mode === 'decode' ? ' (decode → file)' : ''}</span>
          </label>

          {/* Input area: textarea OR file dropzone */}
          {fileMode && mode === 'encode' ? (
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Input file</label>
              {!file ? (
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInputRef.current?.click(); } }}
                  className={`flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 sm:py-12 text-center cursor-pointer transition-colors ${isDragging ? 'border-primary bg-primary/5' : 'border-border/60 hover:border-border hover:bg-muted/40'}`}
                >
                  <Upload className="h-6 w-6 text-muted-foreground" />
                  <span className="text-xs sm:text-sm font-semibold text-foreground">Click or drop a file here</span>
                  <span className="text-[10px] text-muted-foreground">Any file type · up to ~50MB output</span>
                </div>
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-3 flex items-center gap-3">
                  <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <FileBox className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-foreground truncate">{file.name}</p>
                    <p className="text-[10px] text-muted-foreground">{formatBytes(file.size)} · will produce ~{formatBytes(Math.ceil(file.size * 1.34))} Base64</p>
                  </div>
                  <Button onClick={handleRemoveFile} variant="secondary" size="sm" className="shrink-0 h-8 px-2.5 text-[11px]">Remove</Button>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleFileInput}
                aria-hidden="true"
                tabIndex={-1}
              />
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{inputLabel}</label>
                <span className="text-[10px] text-muted-foreground/70">{charCount(input)}</span>
              </div>
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={mode === 'encode' ? 'Type or paste text to encode…' : 'Paste a Base64 string to decode…'}
                className="min-h-[120px] sm:min-h-[160px] max-h-96 font-mono text-xs sm:text-sm leading-relaxed resize-y"
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
              />
            </div>
          )}

          {/* Output area */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{outputLabel}</label>
              <span className="text-[10px] text-muted-foreground/70">
                {outputIsBinary && outputBytes
                  ? `${formatBytes(outputBytes.length)}`
                  : charCount(output)}
              </span>
            </div>
            {isProcessing ? (
              <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-3 min-h-[120px] sm:min-h-[160px] max-h-96 overflow-y-auto flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Processing…
              </div>
            ) : (
              <Textarea
                value={output}
                readOnly
                placeholder="—"
                className="min-h-[120px] sm:min-h-[160px] max-h-96 font-mono text-xs sm:text-sm leading-relaxed resize-y bg-muted/30"
                spellCheck={false}
              />
            )}
            {outputIsBinary && outputBytes && (
              <p className="mt-1.5 text-[10px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                <Binary className="h-3 w-3" /> Binary output detected ({FORMAT_LABELS[outputExt] || 'Unknown'}) — use Download to save the file.
              </p>
            )}
            {error && (
              <p className="mt-1.5 text-[10px] text-red-600 dark:text-red-400 font-semibold leading-relaxed">{error}</p>
            )}
            {warning && (
              <p className="mt-1.5 text-[10px] text-amber-600 dark:text-amber-400 font-semibold leading-relaxed">{warning}</p>
            )}
            {copied && (
              <p className="mt-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <Check className="h-3 w-3" /> Copied to clipboard
              </p>
            )}
          </div>

          {/* Action buttons */}
          <div className="border-t border-border/40 pt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
            <Button
              onClick={handleSwap}
              variant="secondary"
              disabled={!canSwap}
              className="h-11 font-semibold"
              title={outputIsBinary ? 'Cannot swap — output is binary data' : 'Move output to input and switch mode'}
            >
              <ArrowLeftRight className="h-4 w-4 mr-2" /> Swap
            </Button>
            <Button
              onClick={handleCopy}
              variant="secondary"
              disabled={!canCopy}
              className="h-11 font-semibold"
            >
              {copied ? <Check className="h-4 w-4 mr-2 text-emerald-400" /> : <Copy className="h-4 w-4 mr-2" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button
              onClick={handleDownload}
              disabled={!canDownload}
              className="h-11 font-semibold col-span-2 sm:col-span-1"
            >
              <Download className="h-4 w-4 mr-2" /> {downloadLabel}
            </Button>
          </div>

          {/* Tiny helper hint */}
          <p className="text-[10px] text-muted-foreground/70 leading-relaxed -mt-2">
            {mode === 'encode'
              ? 'Encoding UTF-8 text via TextEncoder → bytes → chunked btoa. Output Base64 is ~33% larger than the input.'
              : fileMode
                ? 'Decoding Base64 → chunked atob → Uint8Array → Blob. File type is auto-detected from magic bytes.'
                : 'Decoding via chunked atob → Uint8Array → TextDecoder (UTF-8, non-fatal). Binary data is detected and offered as a file download.'}
          </p>
        </div>
      }
    />
  );
}

