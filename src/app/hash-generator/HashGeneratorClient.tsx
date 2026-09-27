'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Copy, Check, Upload, FileText, Shield, Zap, Hash,
  AlertTriangle, X, Loader2,
} from 'lucide-react';

/**
 * Hash Generator — compute MD5, SHA-1, SHA-256, SHA-384, SHA-512 hashes of
 * text or files. 100% browser-based:
 *  - SHA-* uses the native Web Crypto API (`crypto.subtle.digest`)
 *  - MD5 is a pure-JS implementation of RFC 1321 (Web Crypto dropped MD5
 *    because it's cryptographically broken — kept here only for checksum use)
 * No npm hash library, no server calls, no upload.
 */

const ALGORITHMS = ['MD5', 'SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const;
type Algo = (typeof ALGORITHMS)[number];

const SHA_ALGOS: ReadonlySet<Algo> = new Set<Algo>(['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']);

const MAX_FILE_BYTES = 500 * 1024 * 1024; // 500 MB — above this we skip to avoid browser crashes

/* -------------------------------------------------------------------------- */
/*  MD5 — pure JS (RFC 1321, public domain)                                   */
/* -------------------------------------------------------------------------- */

const MD5_K = new Uint32Array([
  0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
  0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
  0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
  0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
  0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
  0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
  0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1,
  0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391,
]);

const MD5_SHFT = new Uint8Array([
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
]);

/**
 * Pure-JS MD5 — RFC 1321 4-round hash. Web Crypto does not support MD5
 * (it is cryptographically broken), so we ship this for checksum use only.
 * Operates on a `Uint8Array` (any length, any content).
 */
function md5Hex(input: Uint8Array): string {
  const origLen = input.length;
  // Bit length of the original message, as a 64-bit little-endian pair.
  const bitLenLo = (origLen * 8) >>> 0;
  const bitLenHi = Math.floor(origLen / 0x20000000) >>> 0; // (origLen * 8) >> 32

  // Padding: append 0x80, then zeros, then 8-byte little-endian length.
  let paddedLen = origLen + 1;
  while (paddedLen % 64 !== 56) paddedLen++;
  paddedLen += 8;

  const data = new Uint8Array(paddedLen);
  data.set(input);
  data[origLen] = 0x80;
  const dv = new DataView(data.buffer);
  dv.setUint32(paddedLen - 8, bitLenLo, true);
  dv.setUint32(paddedLen - 4, bitLenHi, true);

  // Initial hash values (RFC 1321 §3.3)
  let a0 = 0x67452301 >>> 0;
  let b0 = 0xefcdab89 >>> 0;
  let c0 = 0x98badcfe >>> 0;
  let d0 = 0x10325476 >>> 0;

  // Process each 512-bit (64-byte) block
  for (let off = 0; off < paddedLen; off += 64) {
    const M = new Array<number>(16);
    for (let i = 0; i < 16; i++) M[i] = dv.getUint32(off + i * 4, true) >>> 0;

    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F: number, g: number;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }

      // F = (F + A + K[i] + M[g]) mod 2^32
      F = (F + A + MD5_K[i] + M[g]) >>> 0;
      const s = MD5_SHFT[i];
      A = D;
      D = C;
      C = B;
      // Left-rotate F by s, add B, mask to 32 bits
      B = (B + ((F << s) | (F >>> (32 - s)))) >>> 0;
    }

    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  // Output: 4 little-endian 32-bit words → 16 bytes → 32 hex chars
  const out = new Uint8Array(16);
  const odv = new DataView(out.buffer);
  odv.setUint32(0, a0, true);
  odv.setUint32(4, b0, true);
  odv.setUint32(8, c0, true);
  odv.setUint32(12, d0, true);

  let hex = '';
  for (let i = 0; i < 16; i++) hex += out[i].toString(16).padStart(2, '0');
  return hex;
}

/* -------------------------------------------------------------------------- */
/*  SHA via Web Crypto                                                        */
/* -------------------------------------------------------------------------- */

function bufferToHex(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, '0');
  return hex;
}

async function shaHex(algo: Algo, data: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest(algo, data);
  return bufferToHex(digest);
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

export default function HashGeneratorClient() {
  const [mode, setMode] = useState<'text' | 'file'>('text');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [algos, setAlgos] = useState<Set<Algo>>(new Set<Algo>(['SHA-256']));
  const [results, setResults] = useState<Partial<Record<Algo, string>>>({});
  const [computing, setComputing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedAlgo, setCopiedAlgo] = useState<Algo | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const copyTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const toggleAlgo = useCallback((algo: Algo) => {
    setAlgos((prev) => {
      const next = new Set(prev);
      if (next.has(algo)) next.delete(algo);
      else next.add(algo);
      return next;
    });
  }, []);

  /* Compute hashes whenever the input or algorithm selection changes */
  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      setError(null);
      setResults({});
      if (algos.size === 0) return;

      try {
        // Gather input
        let data: ArrayBuffer | null = null;
        if (mode === 'text') {
          if (!text) return;
          data = new TextEncoder().encode(text).buffer as ArrayBuffer;
        } else {
          if (!file) return;
          if (file.size > MAX_FILE_BYTES) {
            setError(
              `File is ${formatBytes(file.size)} — larger than the 500 MB limit. Please use a smaller file to avoid browser crashes.`,
            );
            return;
          }
          setComputing(true);
          data = await file.arrayBuffer();
        }
        if (cancelled || !data) return;

        setComputing(true);

        // Compute each selected algorithm (one at a time, updating as we go)
        const out: Partial<Record<Algo, string>> = {};
        for (const algo of ALGORITHMS) {
          if (!algos.has(algo)) continue;
          if (cancelled) return;
          try {
            if (algo === 'MD5') {
              out[algo] = md5Hex(new Uint8Array(data));
            } else if (SHA_ALGOS.has(algo)) {
              out[algo] = await shaHex(algo, data);
            }
          } catch {
            out[algo] = 'Error computing hash';
          }
          if (!cancelled) setResults({ ...out });
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Failed to compute hash');
        }
      } finally {
        if (!cancelled) setComputing(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [mode, text, file, algos]);

  const handleCopy = useCallback(async (algo: Algo, value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch { /* ignore */ }
      document.body.removeChild(ta);
    }
    setCopiedAlgo(algo);
    const prev = copyTimers.current[algo];
    if (prev) clearTimeout(prev);
    copyTimers.current[algo] = setTimeout(() => setCopiedAlgo(null), 1800);
  }, []);

  const handleCopyAll = useCallback(async () => {
    const lines = ALGORITHMS
      .filter((a) => results[a])
      .map((a) => `${a}: ${results[a]}`);
    const allText = lines.join('\n');
    if (!allText) return;
    try {
      await navigator.clipboard.writeText(allText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = allText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch { /* ignore */ }
      document.body.removeChild(ta);
    }
    setCopiedAll(true);
    const prev = copyTimers.current['all'];
    if (prev) clearTimeout(prev);
    copyTimers.current['all'] = setTimeout(() => setCopiedAll(false), 1800);
  }, [results]);

  const onFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setFile(f);
    // Reset input so selecting the same file again triggers change
    e.target.value = '';
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) setFile(f);
  }, []);

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const selectedAlgos = ALGORITHMS.filter((a) => algos.has(a));
  const hasAnyResult = selectedAlgos.some((a) => results[a]);
  const hasInput = mode === 'text' ? !!text : !!file;

  return (
    <GeneratorToolShell
      title="Hash Generator"
      seoTitle="Hash Generator"
      seoDescription="Generate MD5, SHA-1, SHA-256, SHA-384, SHA-512 hashes of any text or file. 100% browser-based using native Web Crypto API. No upload, no signup, unlimited, free."
      features={[
        {
          icon: Shield,
          title: '100% Private',
          desc: 'Every hash is computed entirely in your browser using native Web Crypto. No upload, no server calls, no logging. Your data never leaves your device.',
        },
        {
          icon: Zap,
          title: 'Native Web Crypto',
          desc: 'SHA-1, SHA-256, SHA-384 and SHA-512 use `crypto.subtle.digest` — the same cryptographic primitive browsers use for TLS. No npm hash library, no polyfill.',
        },
        {
          icon: FileText,
          title: 'Text & File',
          desc: 'Hash any text you type or paste, or drop any file (binary included). Drag-and-drop supported. Up to 500 MB per file to keep the browser stable.',
        },
        {
          icon: Hash,
          title: '5 Algorithms at Once',
          desc: 'Toggle MD5, SHA-1, SHA-256, SHA-384 and SHA-512 simultaneously and compare outputs side-by-side. One-click copy per row, plus Copy All to clipboard.',
        },
      ]}
      faqs={[
        {
          q: 'Is this hash generator safe to use for sensitive data?',
          a: 'Yes. All hashing happens locally in your browser using the native Web Crypto API (`crypto.subtle.digest`) for SHA algorithms and a pure-JS implementation for MD5. No text or file is ever uploaded — there is no network request at all.',
        },
        {
          q: 'Why does the tool include MD5 if MD5 is broken?',
          a: 'MD5 is cryptographically broken and unsuitable for security purposes (passwords, signatures, etc.). It is still widely used as a fast checksum for detecting accidental file corruption and for legacy integration. We show a clear warning whenever MD5 is selected. For any security-sensitive use, pick SHA-256 or SHA-512 instead.',
        },
        {
          q: 'How large a file can I hash?',
          a: 'Up to 500 MB. Beyond that the browser may run out of memory when calling `crypto.subtle.digest`, so the tool shows a warning and skips the file. For very large files you would normally use a streaming hash library, but that requires a polyfill since Web Crypto does not support incremental hashing.',
        },
        {
          q: 'Is SHA-256 suitable for storing passwords?',
          a: 'No. SHA-256 (and any other plain hash) is too fast and easily brute-forced. For password storage you must use a password-specific key derivation function such as bcrypt, scrypt or Argon2 with a per-user salt. This tool is designed for file integrity checks, checksums and learning — not password storage.',
        },
        {
          q: 'What is the difference between SHA-256, SHA-384 and SHA-512?',
          a: 'All three belong to the SHA-2 family. SHA-256 outputs 256 bits (32 bytes / 64 hex chars). SHA-384 and SHA-512 operate on 64-bit words and produce 384 and 512 bits respectively (96 and 128 hex chars). SHA-512 is generally faster on 64-bit CPUs and offers the largest security margin.',
        },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Input mode selector */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Input Mode
            </label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={mode === 'text' ? 'default' : 'outline'}
                onClick={() => setMode('text')}
                className="h-10 font-semibold"
              >
                <FileText className="h-4 w-4 mr-2" /> Text
              </Button>
              <Button
                type="button"
                variant={mode === 'file' ? 'default' : 'outline'}
                onClick={() => setMode('file')}
                className="h-10 font-semibold"
              >
                <Upload className="h-4 w-4 mr-2" /> File
              </Button>
            </div>
          </div>

          {/* Input area */}
          {mode === 'text' ? (
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
                Text to Hash
              </label>
              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type or paste text here…"
                className="font-mono text-sm min-h-32 resize-y"
                spellCheck={false}
              />
              <p className="text-[10px] text-muted-foreground/70 mt-1.5">
                {text.length > 0
                  ? `${text.length.toLocaleString()} characters · ${formatBytes(new TextEncoder().encode(text).length)}`
                  : 'Hashes compute instantly as you type.'}
              </p>
            </div>
          ) : (
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
                File to Hash
              </label>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={onFileChange}
                aria-label="Select file to hash"
              />
              {file ? (
                <div className="flex items-center gap-3 rounded-lg border border-border/60 bg-muted/30 px-3 py-3">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary shrink-0">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-foreground truncate">{file.name}</p>
                    <p className="text-[10px] text-muted-foreground">{formatBytes(file.size)} · {file.type || 'unknown type'}</p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setFile(null)}
                    className="h-8 w-8 p-0"
                    aria-label="Remove file"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDrop={onDrop}
                  onDragOver={onDragOver}
                  onDragLeave={onDragLeave}
                  className={`w-full rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors ${
                    dragOver
                      ? 'border-primary bg-primary/5'
                      : 'border-border/60 bg-muted/20 hover:bg-muted/40 hover:border-border'
                  }`}
                  aria-label="Drop a file here or click to select"
                >
                  <Upload className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-xs font-semibold text-foreground">
                    {dragOver ? 'Drop file to hash' : 'Click to select or drag and drop'}
                  </p>
                  <p className="text-[10px] text-muted-foreground/70 mt-1">
                    Any file type · Max 500 MB
                  </p>
                </button>
              )}
            </div>
          )}

          {/* Algorithm selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Algorithms
              </label>
              <span className="text-[10px] text-muted-foreground/70">
                {algos.size} selected
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {ALGORITHMS.map((algo) => {
                const active = algos.has(algo);
                return (
                  <Button
                    key={algo}
                    type="button"
                    variant={active ? 'default' : 'outline'}
                    onClick={() => toggleAlgo(algo)}
                    className="font-mono text-xs h-9"
                    aria-pressed={active}
                  >
                    {active && <Check className="h-3 w-3 mr-1.5" />}
                    {algo}
                  </Button>
                );
              })}
            </div>
            {algos.has('MD5') && (
              <p className="text-[10px] text-amber-600 dark:text-amber-500 mt-2 flex items-start gap-1.5">
                <AlertTriangle className="h-3 w-3 mt-0.5 shrink-0" />
                <span>
                  <strong>MD5 is cryptographically broken</strong> — use it only for non-security
                  checksums and legacy compatibility. For any security-sensitive use, pick SHA-256 or
                  SHA-512.
                </span>
              </p>
            )}
          </div>

          {/* Error / warning */}
          {error && (
            <div className="flex items-start gap-2 rounded-md border border-red-500/30 bg-red-500/5 px-3 py-2.5">
              <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
              <p className="text-[11px] text-red-700 dark:text-red-400 leading-relaxed">{error}</p>
            </div>
          )}

          {/* Output */}
          <div className="border-t border-border/40 pt-4">
            <div className="flex items-center justify-between mb-3">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Hash Output
              </label>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleCopyAll}
                disabled={!hasAnyResult}
                className="h-8"
              >
                {copiedAll ? (
                  <>
                    <Check className="h-3.5 w-3.5 mr-1.5 text-emerald-500" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy All
                  </>
                )}
              </Button>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {selectedAlgos.length === 0 && (
                <div className="text-center py-6 text-xs text-muted-foreground">
                  Select at least one algorithm to compute hashes.
                </div>
              )}
              {selectedAlgos.length > 0 && !hasInput && (
                <div className="text-center py-6 text-xs text-muted-foreground">
                  {mode === 'text'
                    ? 'Enter some text to compute hashes.'
                    : 'Select a file to compute hashes.'}
                </div>
              )}
              {selectedAlgos.map((algo) => {
                const value = results[algo];
                return (
                  <div
                    key={algo}
                    className="rounded-lg border border-border/60 bg-muted/20 overflow-hidden"
                  >
                    <div className="flex items-center gap-2 px-3 py-2 border-b border-border/40 bg-muted/30">
                      <span className="font-mono text-[11px] font-bold text-foreground">{algo}</span>
                      <span className="text-[9px] text-muted-foreground/70 uppercase tracking-wider">
                        {algo === 'MD5' ? '128-bit' : algo === 'SHA-1' ? '160-bit' : algo.replace('SHA-', '') + '-bit'}
                      </span>
                      {computing && !value && (
                        <Loader2 className="h-3 w-3 animate-spin text-muted-foreground ml-1" />
                      )}
                      {value === 'Error computing hash' && (
                        <AlertTriangle className="h-3 w-3 text-red-500 ml-1" />
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCopy(algo, value ?? '')}
                        disabled={!value || value === 'Error computing hash'}
                        className="ml-auto h-7 px-2"
                        aria-label={`Copy ${algo} hash`}
                      >
                        {copiedAlgo === algo ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                    <div className="px-3 py-2.5 font-mono text-[11px] sm:text-xs break-all leading-relaxed text-foreground select-all min-h-[2.25rem] flex items-center">
                      {value && value !== 'Error computing hash' ? (
                        value
                      ) : value === 'Error computing hash' ? (
                        <span className="text-red-500">{value}</span>
                      ) : computing ? (
                        <span className="text-muted-foreground/60">computing…</span>
                      ) : (
                        <span className="text-muted-foreground/40">—</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {copiedAlgo && (
              <p className="mt-2 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <Check className="h-3 w-3" /> {copiedAlgo} hash copied to clipboard
              </p>
            )}
            {copiedAll && (
              <p className="mt-2 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <Check className="h-3 w-3" /> All hashes copied to clipboard
              </p>
            )}
          </div>
        </div>
      }
    />
  );
}
