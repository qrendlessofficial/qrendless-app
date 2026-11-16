'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_GENERATOR_TOOLS } from '@/components/shared/RelatedGeneratorTools';
import { Textarea } from '@/components/ui/textarea';
import {
  Copy, Check, Upload, FileText, Shield, Zap, Hash,
  AlertTriangle, X, Loader2,
  Download, Braces, Database, Lock, Globe, FileSearch,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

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

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: FileText,
    title: '1. Paste Text or Pick a File',
    desc: 'Hash any text as you type (UTF-8 encoded), or drop a file up to 500 MB — the bytes are read locally, never uploaded.',
  },
  {
    icon: Hash,
    title: '2. Choose the Algorithms',
    desc: 'Toggle any of MD5, SHA-1, SHA-256, SHA-384, and SHA-512. SHA-* runs on the native Web Crypto API; MD5 uses a pure-JS RFC 1321 implementation for checksums.',
  },
  {
    icon: Copy,
    title: '3. Copy and Compare',
    desc: 'Every hash shows lowercase hex with copy-per-algorithm and copy-all. Paste it next to a published checksum to verify your download in seconds.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: Download, name: 'Download Verification', desc: 'Compare your file’s hash against the checksum a project publishes — the standard way to confirm an ISO, installer, or archive arrived intact and untampered.' },
  { icon: Braces, name: 'Git & Build Pipelines', desc: 'Understand what commit SHAs, lockfile integrity hashes, and content-addressed bundles are doing — and reproduce them by hand when CI disagrees.' },
  { icon: Database, name: 'Deduplication & Caching', desc: 'Hash files or records to find duplicates and build content-addressed cache keys — identical inputs always produce identical digests.' },
  { icon: Lock, name: 'Password Storage Context', desc: 'See why storing MD5(password) is indefensible and what salting plus a slow KDF (bcrypt, Argon2) adds — educational, with the tool as the counterexample generator.' },
  { icon: Globe, name: 'Blockchain & Signatures', desc: 'Block hashes, Merkle trees, and signature schemes are all SHA-256 at the core — hash real payloads here to see the primitives firsthand.' },
  { icon: FileSearch, name: 'Malware Triage', desc: 'Hash a suspicious file and look the digest up in threat databases — AV engines index known samples by MD5/SHA-256 exactly like this.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to hash generator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Hash Generator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">What a hash function is, how MD5 and the SHA family differ, which ones are still safe, how to verify downloads, and why hashing a password is not password security.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is a Hash Function?</h3>
          <p>A <strong>cryptographic hash function</strong> digests input of any size — a password, a sentence, a 4 GB ISO — into a fixed-length string of hex characters called the digest. Three properties make it useful: it is <strong>deterministic</strong> (same input, same hash, always), it is <strong>one-way</strong> (you cannot reconstruct the input from the digest), and it is <strong>collision-resistant</strong> (nobody can practically craft two different inputs with the same hash). Change a single byte anywhere in the input and the entire digest changes — which is exactly what makes hashes the universal tool for verifying that data is what it claims to be.</p>
          <p>This tool computes hashes entirely in your browser: the SHA family via the native Web Crypto API, MD5 via an embedded pure-JS implementation. Text and files never leave your device — hash confidential files with confidence.</p>

          <h3>The Five Algorithms: MD5, SHA-1, SHA-256, SHA-384, SHA-512</h3>
          <ul>
            <li><strong>MD5</strong> — 128-bit digest, from 1991. Fast, everywhere, and <strong>cryptographically broken</strong>: collisions can be manufactured in seconds. Still fine for detecting accidental corruption; worthless against adversaries. Web Crypto dropped it for this reason — this tool ships it only for legacy checksum matching.</li>
            <li><strong>SHA-1</strong> — 160-bit, the long-time default for Git commits and TLS. Practical collision attacks were demonstrated in 2017 (SHAttered), so browsers and CAs have retired it. Treat like MD5: checksums yes, security no.</li>
            <li><strong>SHA-256</strong> — 256-bit, the modern workhorse. TLS certificates, Bitcoin, package registries, download checksums — when a site prints one hash today, it is almost always SHA-256. Start here.</li>
            <li><strong>SHA-384 / SHA-512</strong> — same SHA-2 family, larger digests (384/512 bits). SHA-512 is actually <em>faster</em> than SHA-256 on 64-bit machines and the go-to for large-file integrity; SHA-384 pairs with certain TLS and government profiles.</li>
          </ul>

          <h3>Checksum vs Password Hashing: The Critical Difference</h3>
          <p>The single most common hash misunderstanding: <strong>hashing a password is not “securing” it</strong>. MD5 and SHA-* are designed to be fast — that is the point for checksums, and the disaster for passwords, because an attacker with your database can try billions of guesses per second against fast hashes. Real password storage needs <em>slow, salted</em> key-derivation functions — bcrypt, scrypt, or Argon2 — that make each guess expensive and add a unique salt so identical passwords do not produce identical digests. Use this tool to verify files and compare data; use your framework&rsquo;s password API (it picks the KDF for you) for logins.</p>

          <h3>Verifying Downloads the Right Way</h3>
          <p>Projects publish checksums like <code>a3f2…c9e1  ubuntu-24.04.iso</code>. The verification loop: hash your downloaded file here (file mode, SHA-256), copy the digest, and compare it character-by-character with the published one — or paste both into a diff tool, because a single wrong character matters. Match means the file is bit-for-bit what the publisher hashed; mismatch means a corrupted or tampered download, and it does not matter how plausible the file looks afterwards. One nuance: this proves integrity <em>relative to the published checksum</em> — for full assurance, fetch the checksum over HTTPS (or its GPG signature) from the project&rsquo;s official site.</p>

          <h3>Where You Already Meet Hashes Daily</h3>
          <ul>
            <li><strong>Git</strong> — every commit ID is a SHA-1 (migrating to SHA-256) over the commit content plus history, which is why history is tamper-evident.</li>
            <li><strong>Package managers</strong> — npm lockfiles pin integrity hashes; pip and Cargo verify every download against a recorded digest.</li>
            <li><strong>CDN caching</strong> — content-addressed filenames (app.a3f2c9.js) mean “changed content = changed name = cache busted automatically”.</li>
            <li><strong>Blockchains</strong> — block hashes chain to the previous block (hence the name), and Merkle trees summarize thousands of transactions with one root digest.</li>
          </ul>

          <h3>The Avalanche Effect</h3>
          <p>Try this experiment in the tool: hash <code>Hello world</code>, then hash <code>Hello world.</code> — one added period. Every hex digit of the SHA-256 output changes. This is the <strong>avalanche effect</strong>: a well-designed hash spreads a one-bit input change across all output bits, so digests reveal nothing about their input (not its length, structure, or similarity to anything else). It is also why “these two files are 99.99% identical” is a statement only hashes can adjudicate — compare digests, not eyeballs.</p>

          <h3>Why 100% In-Browser Matters for Hashing</h3>
          <p>Hashing is the one tool category where “upload your file” is actively risky: you might be hashing something confidential — a contract, an un-published build, a suspicious download — and shipping it to a stranger&rsquo;s server to have it hashed. This generator computes everything locally: <code>crypto.subtle.digest</code> runs in your browser&rsquo;s secure context, MD5 runs in JS, and 500 MB files are read with the File API without a single network request. Verify in DevTools if you like — the Network tab stays empty.</p>

          <h3>Step-by-Step: Using the Hash Generator</h3>
          <ol>
            <li><strong>Choose text or file mode.</strong> Text hashes as you type (UTF-8); files can be dropped in up to 500 MB.</li>
            <li><strong>Select algorithms.</strong> SHA-256 by default; add SHA-512 for large files, MD5/SHA-1 only to match legacy published checksums.</li>
            <li><strong>Read the digests.</strong> Lowercase hex, the standard format for comparison with published checksums.</li>
            <li><strong>Copy per-algorithm or copy-all</strong> into your verification notes, ticket, or terminal <code>echo</code> comparison.</li>
            <li><strong>Compare exactly.</strong> Every character must match — or use your OS’s built-in checker (shasum -a 256, certutil) as a second opinion.</li>
          </ol>

          <h3>Ready to Generate a Hash?</h3>
          <p>You know which algorithm to trust, why MD5 survives only as a checksum, how to verify a download properly, and what the avalanche effect proves. Scroll back up, drop your file, and get a SHA-256 digest in seconds — computed entirely on your device.</p>
          <p><a href="#tool">Jump back to the hash generator above ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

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
    const ok = await safeCopyToClipboard(value);
    if (!ok) {
      toast.error('Copy failed — please copy manually.');
      return;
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
    const ok = await safeCopyToClipboard(allText);
    if (!ok) {
      toast.error('Copy failed — please copy manually.');
      return;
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
  // Presentation-only derived values for the ink digest bar + stats cards.
  const activeAlgo = selectedAlgos[0];
  const activeValue = activeAlgo ? results[activeAlgo] : undefined;

  return (
    <GeneratorToolShell
      demoImage={
        <ToolDemoImage
          src="/images/generator-tools/hash-generator.webp"
          alt="Free online hash generator computing MD5, SHA-1, SHA-256, and SHA-512 hashes from any text"
        />
      }
      title="Hash Generator"
      seoTitle="Hash Generator"
      seoDescription="Generate MD5, SHA-1, SHA-256, SHA-384, SHA-512 hashes of any text or file. 100% browser-based using native Web Crypto API. No upload, no signup, unlimited, free."
      bareTool
      icon={Database}
      statusNote="100% on-device"
      tagline="MD5, SHA-1, SHA-256, SHA-384 & SHA-512 of any text or file."
      inlineNav={<ToolMoreNav tools={ALL_GENERATOR_TOOLS} currentHref="/hash-generator/" family="Generators" />}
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
        <div className="space-y-4">
          {/* ── Ink digest bar (active algorithm) ── */}
          {selectedAlgos.length > 0 && (
            <div className="flex items-stretch gap-2 overflow-hidden rounded-lg bg-foreground shadow-[0_10px_24px_-10px_rgba(0,0,0,0.55)]">
              <code className="min-w-0 flex-1 select-all break-all bg-transparent px-4 py-4 font-mono text-base font-medium text-background sm:text-lg">
                {activeValue && activeValue !== 'Error computing hash' ? (
                  activeValue
                ) : activeValue === 'Error computing hash' ? (
                  <span className="text-red-500">{activeValue}</span>
                ) : computing ? (
                  <Loader2 className="h-4 w-4 animate-spin text-background/60" />
                ) : (
                  <span className="text-background/40">…</span>
                )}
              </code>
              <button
                type="button"
                onClick={() => handleCopy(activeAlgo, activeValue ?? '')}
                disabled={!activeValue || activeValue === 'Error computing hash'}
                aria-label={`Copy ${activeAlgo} hash`}
                className="m-2 flex shrink-0 cursor-pointer items-center justify-center rounded border border-background/20 bg-background/5 p-2.5 text-background transition hover:bg-background/15 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {copiedAlgo === activeAlgo ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          )}

          {/* ── Split: input ⇄ digests ── */}
          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            {/* left: input + options panel */}
            <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Input Mode</span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('text')}
                  className={
                    mode === 'text'
                      ? 'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-primary bg-primary px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-primary-foreground shadow-sm transition hover:bg-primary'
                      : 'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40'
                  }
                >
                  <FileText className="h-3.5 w-3.5" /> Text
                </button>
                <button
                  type="button"
                  onClick={() => setMode('file')}
                  className={
                    mode === 'file'
                      ? 'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-primary bg-primary px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-primary-foreground shadow-sm transition hover:bg-primary'
                      : 'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40'
                  }
                >
                  <Upload className="h-3.5 w-3.5" /> File
                </button>
              </div>

              {mode === 'text' ? (
                <div className="mt-4">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Text to Hash</span>
                  <Textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Type or paste text here…"
                    className="mt-2 font-mono text-sm min-h-32 resize-y"
                    spellCheck={false}
                  />
                  <p className="mt-1.5 text-[10px] text-muted-foreground/70">
                    {text.length > 0
                      ? `${text.length.toLocaleString()} characters · ${formatBytes(new TextEncoder().encode(text).length)}`
                      : 'Hashes compute instantly as you type.'}
                  </p>
                </div>
              ) : (
                <div className="mt-4">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">File to Hash</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    onChange={onFileChange}
                    aria-label="Select file to hash"
                  />
                  {file ? (
                    <div className="mt-2 flex items-center gap-3 rounded-lg border border-border bg-muted/30 px-3 py-3">
                      <div className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary shrink-0">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-foreground truncate">{file.name}</p>
                        <p className="text-[10px] text-muted-foreground">{formatBytes(file.size)} · {file.type || 'unknown type'}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFile(null)}
                        aria-label="Remove file"
                        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition hover:border-foreground/50 hover:bg-muted/40 hover:text-foreground"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      onDrop={onDrop}
                      onDragOver={onDragOver}
                      onDragLeave={onDragLeave}
                      className={`mt-2 w-full rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors ${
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

              {/* Algorithm selector chips */}
              <div className="mt-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Algorithms</span>
                  <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                    {algos.size} selected
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ALGORITHMS.map((algo) => {
                    const active = algos.has(algo);
                    return (
                      <button
                        key={algo}
                        type="button"
                        onClick={() => toggleAlgo(algo)}
                        aria-pressed={active}
                        className={
                          active
                            ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-primary bg-primary px-3.5 py-2 font-mono text-[11.5px] font-semibold text-primary-foreground shadow-sm transition hover:bg-primary'
                            : 'inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-3.5 py-2 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40'
                        }
                      >
                        {active && <Check className="h-3 w-3" />}
                        {algo}
                      </button>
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
                <div className="mt-4 flex items-start gap-2 rounded-md border border-red-500/30 bg-red-500/5 px-3 py-2.5">
                  <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-red-700 dark:text-red-400 leading-relaxed">{error}</p>
                </div>
              )}
            </div>

            {/* right: digest list + stats */}
            <div className="min-w-0">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Hash Output</span>
                <button
                  type="button"
                  onClick={handleCopyAll}
                  disabled={!hasAnyResult}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-[13px] font-bold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-none disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {copiedAll ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy All
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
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
                {selectedAlgos.slice(1).map((algo) => {
                  const value = results[algo];
                  return (
                    <button
                      key={algo}
                      type="button"
                      onClick={() => handleCopy(algo, value ?? '')}
                      disabled={!value || value === 'Error computing hash'}
                      aria-label={`Copy ${algo} hash`}
                      className="group flex w-full cursor-pointer items-center gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5 text-left transition hover:border-foreground/40 hover:bg-muted/30 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <span className="w-16 shrink-0 font-mono text-[10px] font-bold text-foreground">{algo}</span>
                      {computing && !value && <Loader2 className="h-3 w-3 shrink-0 animate-spin text-muted-foreground" />}
                      {value === 'Error computing hash' && <AlertTriangle className="h-3 w-3 shrink-0 text-red-500" />}
                      <code className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-foreground/80">
                        {value && value !== 'Error computing hash' ? (
                          value
                        ) : value === 'Error computing hash' ? (
                          <span className="text-red-500">{value}</span>
                        ) : computing ? (
                          <span className="text-muted-foreground/60">computing…</span>
                        ) : (
                          <span className="text-muted-foreground/40">—</span>
                        )}
                      </code>
                      <span className="shrink-0 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground transition-colors group-hover:text-foreground">Copy</span>
                    </button>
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

              {/* Stats */}
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-border bg-card px-3.5 py-3">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Digest size</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-foreground">
                    {activeAlgo ? (activeAlgo === 'MD5' ? '128-bit' : activeAlgo === 'SHA-1' ? '160-bit' : activeAlgo.replace('SHA-', '') + '-bit') : '—'}
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-card px-3.5 py-3">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Source</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-primary">
                    {activeAlgo ? (activeAlgo === 'MD5' ? 'Pure JS' : 'Web Crypto') : '—'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
      howItWorks={HOW_IT_WORKS}
      useCases={USE_CASES}
      guide={guideContent}
          />
  );
}
