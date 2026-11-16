'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_GENERATOR_TOOLS } from '@/components/shared/RelatedGeneratorTools';
import {
  Copy, RefreshCw, Check, Shield, Zap, Star, Fingerprint,
  Database, Clock, KeyRound, Layers, Braces, Sparkles,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * UUID Generator — cryptographically secure UUID v4 / v1 / v7 in bulk.
 *
 * All randomness comes from `crypto.getRandomValues` (Web Crypto API).
 * 100% browser-based: no network request is made at any point.
 *
 *  - v4: 16 random bytes, version 4, variant 10 (RFC 4122).
 *  - v1: 60-bit Gregorian timestamp + 14-bit clock seq + 48-bit random node.
 *  - v7: 48-bit Unix-ms timestamp + 12-bit random + 62-bit random + variant 10
 *        (RFC 9562).
 */

type UuidVersion = 'v4' | 'v1' | 'v7';

const COUNTS = [1, 5, 10, 50, 100] as const;
const VERSIONS: { key: UuidVersion; label: string; tag: string }[] = [
  { key: 'v4', label: 'UUID v4', tag: 'RANDOM' },
  { key: 'v1', label: 'UUID v1', tag: 'TIME-BASED' },
  { key: 'v7', label: 'UUID v7', tag: 'UNIX-MS' },
];

/** Gregorian epoch (1582-10-15 UTC) in 100-ns ticks, as a BigInt. */
const GREGORIAN_EPOCH_100NS = BigInt(Date.UTC(1582, 9, 15)) * 10000n;

/** Format 16 raw bytes into a UUID string. */
function formatBytes(bytes: Uint8Array, hyphenated: boolean, upper: boolean): string {
  const hex = new Array<string>(16);
  for (let i = 0; i < 16; i++) {
    hex[i] = bytes[i].toString(16).padStart(2, '0');
  }
  let s: string;
  if (hyphenated) {
    s =
      hex.slice(0, 4).join('') + '-' +
      hex.slice(4, 6).join('') + '-' +
      hex.slice(6, 8).join('') + '-' +
      hex.slice(8, 10).join('') + '-' +
      hex.slice(10, 16).join('');
  } else {
    s = hex.join('');
  }
  return upper ? s.toUpperCase() : s;
}

/** RFC 4122 v4 — fully random UUID. */
function uuidV4(hyphenated: boolean, upper: boolean): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10
  return formatBytes(bytes, hyphenated, upper);
}

/** RFC 4122 v1 — time-based UUID (Gregorian timestamp + random node). */
function uuidV1(hyphenated: boolean, upper: boolean): string {
  // 60-bit timestamp (100-ns intervals since 1582-10-15 UTC)
  const now100ns = BigInt(Date.now()) * 10000n;
  const ts = now100ns - GREGORIAN_EPOCH_100NS;
  const timeLow = ts & 0xffffffffn;
  const timeMid = (ts >> 32n) & 0xffffn;
  const timeHi = (ts >> 48n) & 0x0fffn;
  const timeHiAndVersion = (1n << 12n) | timeHi;

  // 14-bit clock sequence (random) + 48-bit random node
  const rnd = new Uint8Array(8);
  crypto.getRandomValues(rnd);
  const clockSeq = ((rnd[0] & 0x3f) << 8) | rnd[1];
  const clockSeqHi = 0b10000000 | (clockSeq >> 8); // variant 10 + high 6 bits
  const clockSeqLo = clockSeq & 0xff;

  // Random 48-bit node with multicast bit set (RFC 4122 §4.5) so it cannot
  // collide with a real hardware MAC address.
  const node = rnd.subarray(2, 8);
  node[0] |= 0x01;

  const bytes = new Uint8Array(16);
  bytes[0] = Number((timeLow >> 24n) & 0xffn);
  bytes[1] = Number((timeLow >> 16n) & 0xffn);
  bytes[2] = Number((timeLow >> 8n) & 0xffn);
  bytes[3] = Number(timeLow & 0xffn);
  bytes[4] = Number((timeMid >> 8n) & 0xffn);
  bytes[5] = Number(timeMid & 0xffn);
  bytes[6] = Number((timeHiAndVersion >> 8n) & 0xffn);
  bytes[7] = Number(timeHiAndVersion & 0xffn);
  bytes[8] = clockSeqHi;
  bytes[9] = clockSeqLo;
  for (let i = 0; i < 6; i++) bytes[10 + i] = node[i];

  return formatBytes(bytes, hyphenated, upper);
}

/** RFC 9562 v7 — Unix-ms timestamp + random. */
function uuidV7(hyphenated: boolean, upper: boolean): string {
  const bytes = new Uint8Array(16);
  // 48-bit Unix timestamp (ms), big-endian, in bytes 0-5
  const ms = BigInt(Date.now());
  bytes[0] = Number((ms >> 40n) & 0xffn);
  bytes[1] = Number((ms >> 32n) & 0xffn);
  bytes[2] = Number((ms >> 24n) & 0xffn);
  bytes[3] = Number((ms >> 16n) & 0xffn);
  bytes[4] = Number((ms >> 8n) & 0xffn);
  bytes[5] = Number(ms & 0xffn);
  // 74 random bits for the rest
  crypto.getRandomValues(bytes.subarray(6));
  bytes[6] = (bytes[6] & 0x0f) | 0x70; // version 7
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10
  return formatBytes(bytes, hyphenated, upper);
}

/** Copy text to clipboard with a non-secure-context fallback. */
async function copyToClipboard(text: string): Promise<boolean> {
  // HONEST FEEDBACK (audit H-7): the util returns true only if the copy
  // actually succeeded (clipboard API result OR the execCommand boolean).
  return safeCopyToClipboard(text);
}

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: Fingerprint,
    title: '1. Pick Version + Count',
    desc: 'Choose UUID v4 (random), v1 (time-based), or v7 (Unix-ms sortable), and how many you need: 1, 5, 10, 50, or 100 per batch.',
  },
  {
    icon: RefreshCw,
    title: '2. Tune the Format',
    desc: 'Toggle hyphens (8-4-4-4-12 vs 32 contiguous hex chars) and uppercase/lowercase hex. Every change regenerates the full batch instantly from the Web Crypto API.',
  },
  {
    icon: Copy,
    title: '3. Copy All or Copy First',
    desc: 'Copy the whole list joined by newlines for a seed file or fixture, or grab just the top UUID. Click Regenerate any time for a fresh batch.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: Database, name: 'Database Primary Keys', desc: 'Generate v4 or v7 IDs for records that must be unique across shards, merges, and offline writes — no sequence server or auto-increment coordination needed.' },
  { icon: KeyRound, name: 'Tokens & Request IDs', desc: 'Hand out one-off session tokens, API request IDs, download links, and idempotency keys. 122 random bits means nobody can guess an issued value.' },
  { icon: Layers, name: 'Test Fixtures & Seeds', desc: 'Generate 100 UUIDs in one click and paste them into seed scripts, unit tests, or staging data instead of inventing fake IDs by hand.' },
  { icon: Braces, name: 'API Design', desc: 'Expose opaque resource identifiers (/orders/550e8400-…) instead of sequential integers that leak volume and can be enumerated by scrapers.' },
  { icon: Clock, name: 'Time-Series Data', desc: 'UUID v7 embeds a millisecond timestamp, so newly generated IDs sort chronologically — ideal for B-tree indexes on event logs and append-heavy tables.' },
  { icon: Sparkles, name: 'Apps & Games', desc: 'Unique IDs for saved games, user-generated content, device installs, or A/B experiment arms — generated on-device with no backend round-trip.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to UUID generator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">UUID Generator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">What a UUID actually is, how v4, v1, and v7 differ, why the randomness source matters, and how to pick the right version for databases, APIs, and tokens.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is a UUID?</h3>
          <p>A <strong>UUID (Universally Unique Identifier)</strong> is a 128-bit label written as 32 hexadecimal digits in five groups — <code>550e8400-e29b-41d4-a716-446655440000</code>. The promise is in the name: two UUIDs generated anywhere, by anyone, at any time can be assumed to be different without a central authority checking. That is why UUIDs are the standard identifier for records created on distributed systems — mobile apps, microservices, offline-first databases — where a shared auto-increment counter is impossible.</p>
          <p>This generator produces RFC-compliant UUIDs entirely in your browser. The randomness comes from <code>crypto.getRandomValues</code>, the same cryptographic primitive your browser uses for TLS sessions.</p>

          <h3>UUID v4 vs v1 vs v7: Which Should You Pick?</h3>
          <ul>
            <li><strong>v4 — the default choice.</strong> 122 fully random bits. No timestamp, no MAC address, nothing to correlate. Pick v4 whenever you just need unique IDs and have no strong opinion.</li>
            <li><strong>v1 — time-based, the legacy format.</strong> A 60-bit Gregorian timestamp (100-ns ticks since October 1582) plus a clock sequence and a 48-bit random node. It encodes <em>when</em> an ID was made but sorts awkwardly because the timestamp bytes are split across the string. Still required by some older specs (Microsoft COM, some enterprise systems).</li>
            <li><strong>v7 — the modern time-based format (RFC 9562).</strong> A 48-bit Unix-millisecond timestamp first, then 74 random bits. v7 IDs sort chronologically as plain strings, which makes them excellent for database indexes and log lines. If you want time-ordering, choose v7; use v1 only when a legacy spec demands it.</li>
          </ul>

          <h3>Why the Randomness Source Matters</h3>
          <p>Plenty of tutorials build UUIDs from <code>Math.random()</code> — do not. <code>Math.random()</code> is a fast but predictable pseudo-random generator: its output can be reconstructed from a couple of observed values, which is catastrophic if the UUID doubles as a secret (a download link, a password-reset token). <strong><code>crypto.getRandomValues</code></strong> is a cryptographically secure random number source seeded by the operating system. Every v4 UUID from this tool has its 122 random bits drawn from it, so generated IDs are unguessable as well as unique — safe to embed in URLs where guessability would be a security hole.</p>

          <h3>How Likely Is a Collision, Really?</h3>
          <p>For v4, the random space is 2¹²² ≈ 5.3 × 10³⁶. The famous birthday-paradox math says you would need to generate about <strong>2.7 quintillion v4 UUIDs</strong> before the probability of even one collision reaches 50%. Put practically: a server generating a billion UUIDs per second for 85 years would still have a collision probability under 50% — and at realistic volumes the risk is not just negligible, it is unmeasurable. v7 gets the same guarantee from its 74 random bits plus the guarantee that IDs from different milliseconds cannot collide on the timestamp alone. In day-to-day engineering, treat UUID collisions as impossible and spend your worry elsewhere.</p>

          <h3>Hyphenated or Compact? Uppercase or Lowercase?</h3>
          <p>The canonical rendering is lowercase with hyphens — 8-4-4-4-12 — and that is what most validators, regexes, and databases expect. But both toggles exist for good reasons:</p>
          <ul>
            <li><strong>Hyphens OFF</strong> gives 32 contiguous hex characters: useful for compact storage, URL path segments without percent-encoding concerns, or CSV columns where the dashes cause spreadsheet auto-formatting (Excel turning IDs into dates is a real bug).</li>
            <li><strong>Uppercase ON</strong> matches environments that canonically uppercase (some .NET and Oracle contexts). Hex digits compare case-insensitively in every UUID implementation, so <code>AB</code> and <code>ab</code> are the same ID — just keep your convention consistent across systems.</li>
          </ul>

          <h3>UUIDs as Database Primary Keys</h3>
          <p>UUID keys trade index locality for global uniqueness. Random v4 keys land anywhere in a B-tree, which causes page splits and cache misses at scale — that is precisely the problem <strong>v7</strong> solves: its leading timestamp makes new keys monotonic-ish, so inserts stay right-packed like an auto-increment while remaining globally unique and merge-safe. Common practice: v7 or v4 for externally visible IDs and cross-system merges; plain integers only when the dataset is small, single-writer, and never leaves one database.</p>
          <p>If you store UUIDs in Postgres, use the native <code>uuid</code> type (16 bytes) rather than <code>varchar(36)</code> — half the storage, faster comparisons, and no quoting mistakes.</p>

          <h3>Step-by-Step: Using the UUID Generator</h3>
          <ol>
            <li><strong>Choose the count.</strong> 1, 5, 10, 50, or 100 UUIDs per batch — the output area scrolls for large batches.</li>
            <li><strong>Choose the version.</strong> v4 for general use, v7 when you want time-sortable IDs, v1 for legacy compatibility.</li>
            <li><strong>Set format toggles.</strong> Hyphenated on/off and uppercase on/off apply to the whole batch immediately.</li>
            <li><strong>Copy All</strong> for the full newline-joined list (seed files, spreadsheets), or <strong>Copy First</strong> for a single ID.</li>
            <li><strong>Regenerate</strong> whenever you want a fresh batch — nothing is cached server-side because there is no server involved.</li>
          </ol>

          <h3>Ready to Generate UUIDs?</h3>
          <p>You know which version fits your use case, why the cryptographic randomness source matters, why collisions are a non-issue, and how to format IDs for spreadsheets and databases. Scroll back up, pick a count, and copy a batch of cryptographically secure UUIDs in one click.</p>
          <p><a href="#tool">Jump back to the UUID generator above ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

export default function UuidGeneratorClient() {
  const [count, setCount] = useState<number>(10);
  const [version, setVersion] = useState<UuidVersion>('v4');
  const [uppercase, setUppercase] = useState(false);
  const [hyphenated, setHyphenated] = useState(true);
  const [uuids, setUuids] = useState<string[]>([]);
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedFirst, setCopiedFirst] = useState(false);
  const allTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const regen = useCallback(() => {
    const fn = version === 'v4' ? uuidV4 : version === 'v1' ? uuidV1 : uuidV7;
    const list: string[] = [];
    for (let i = 0; i < count; i++) list.push(fn(hyphenated, uppercase));
    setUuids(list);
    setCopiedAll(false);
    setCopiedFirst(false);
  }, [count, version, uppercase, hyphenated]);

  // Generate on mount + whenever any option changes
  useEffect(() => { regen(); }, [regen]);

  const handleCopyAll = useCallback(async () => {
    if (uuids.length === 0) return;
    const ok = await copyToClipboard(uuids.join('\n'));
    if (ok) {
      setCopiedAll(true);
      if (allTimer.current) clearTimeout(allTimer.current);
      allTimer.current = setTimeout(() => setCopiedAll(false), 1800);
    }
  }, [uuids]);

  const handleCopyFirst = useCallback(async () => {
    if (uuids.length === 0) return;
    const ok = await copyToClipboard(uuids[0]);
    if (ok) {
      setCopiedFirst(true);
      if (firstTimer.current) clearTimeout(firstTimer.current);
      firstTimer.current = setTimeout(() => setCopiedFirst(false), 1800);
    }
  }, [uuids]);

  const output = uuids.join('\n');

  return (
    <GeneratorToolShell
      demoImage={
        <ToolDemoImage
          src="/images/generator-tools/uuid-generator.webp"
          alt="Free online UUID generator creating random UUID v4 identifiers in bulk with copy and download"
        />
      }
      title="UUID Generator"
      seoTitle="UUID Generator"
      seoDescription="Generate UUID v4, v1, and v7 in bulk online. Cryptographically secure via the Web Crypto API (crypto.getRandomValues). Uppercase, hyphenated, copy-all, copy-first. 100% browser-based, no signup, unlimited."
      bareTool
      icon={Sparkles}
      statusNote="100% on-device"
      tagline="Batch v4 UUIDs from crypto.randomUUID — hyphens & case options."
      inlineNav={<ToolMoreNav tools={ALL_GENERATOR_TOOLS} currentHref="/uuid-generator/" family="Generators" />}
      features={[
        {
          icon: Fingerprint,
          title: '3 UUID Versions',
          desc: 'Generate RFC 4122 v4 (random), v1 (time-based with Gregorian timestamp + random node), or RFC 9562 v7 (Unix-ms timestamp + random). All bits drawn from the Web Crypto API.',
        },
        {
          icon: Shield,
          title: '100% Private',
          desc: 'Every UUID is generated entirely in your browser with `crypto.getRandomValues`. Nothing is uploaded, logged, or sent to any server. No signup, no tracking.',
        },
        {
          icon: Zap,
          title: 'Bulk Generation',
          desc: 'Generate 1, 5, 10, 50, or 100 UUIDs in one click. Copy-all copies the full list joined by newlines; copy-first grabs just the top UUID. Instant regeneration on any option change.',
        },
        {
          icon: Star,
          title: 'Format Control',
          desc: 'Toggle uppercase hex, toggle hyphens on/off (32 contiguous hex chars when off). One-click copy with clipboard fallback for non-secure contexts. Fully responsive on any device.',
        },
      ]}
      faqs={[
        {
          q: 'Is this UUID generator safe to use?',
          a: 'Yes. All randomness comes from `crypto.getRandomValues`, the same cryptographic primitive browsers use for TLS. UUIDs are generated entirely in your browser — no network request is ever made.',
        },
        {
          q: 'What is the difference between UUID v4, v1, and v7?',
          a: 'v4 is fully random (RFC 4122). v1 is time-based: a 60-bit timestamp in 100-ns intervals since the Gregorian epoch (1582-10-15 UTC) plus a 14-bit clock sequence and a 48-bit random node. v7 (RFC 9562) puts a 48-bit Unix-millisecond timestamp first, then 74 random bits — so v7 UUIDs sort chronologically, which is ideal for database indexes.',
        },
        {
          q: 'How many UUIDs can I generate at once?',
          a: 'Pick 1, 5, 10, 50, or 100 from the count grid. The output is one UUID per line in a scrollable area; click "Copy All" to copy the whole list joined by newlines, or "Copy First" for just the top one.',
        },
        {
          q: 'Are the generated UUIDs collision-free?',
          a: 'For v4, the random space is 2^122 — collision probability is effectively zero until you have generated billions. For v1, the random 48-bit node plus 14-bit clock sequence makes collisions extremely unlikely even across machines. For v7, the 74 random bits plus the millisecond timestamp make collisions essentially impossible in practice.',
        },
        {
          q: 'What does the "Hyphenated" toggle do?',
          a: 'When ON (default), UUIDs are formatted as 8-4-4-4-12 with hyphens (e.g. `550e8400-e29b-41d4-a716-446655440000`). When OFF, the 32 hex characters are concatenated without hyphens — useful for compact storage or as URL/path-safe identifiers.',
        },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            {/* left: controls panel */}
            <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Count</span>
              <div className="mt-2 grid grid-cols-5 gap-2">
                {COUNTS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCount(c)}
                    className={
                      count === c
                        ? 'inline-flex h-10 cursor-pointer items-center justify-center rounded-md border border-primary bg-primary px-2 font-mono text-xs font-bold text-primary-foreground shadow-sm transition hover:bg-primary'
                        : 'inline-flex h-10 cursor-pointer items-center justify-center rounded-md border border-border bg-card px-2 font-mono text-xs font-bold text-foreground transition hover:border-foreground/50 hover:bg-muted/40'
                    }
                  >
                    {c}
                  </button>
                ))}
              </div>

              <div className="mt-4">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">UUID Version</span>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {VERSIONS.map((v) => (
                    <button
                      key={v.key}
                      type="button"
                      onClick={() => setVersion(v.key)}
                      className={
                        version === v.key
                          ? 'inline-flex cursor-pointer flex-col items-center rounded-md border border-primary bg-primary px-2 py-2 text-center shadow-sm transition hover:bg-primary'
                          : 'inline-flex cursor-pointer flex-col items-center rounded-md border border-border bg-card px-2 py-2 text-center transition hover:border-foreground/50 hover:bg-muted/40'
                      }
                    >
                      <span className={`block text-xs font-bold ${version === v.key ? 'text-primary-foreground' : 'text-foreground'}`}>{v.label}</span>
                      <span className={`mt-0.5 block text-[9px] font-semibold ${version === v.key ? 'text-primary-foreground/70' : 'text-muted-foreground/70'}`}>
                        {v.tag}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Format toggles */}
              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setHyphenated((v) => !v)}
                  aria-label="Hyphenated (8-4-4-4-12)"
                  className="flex cursor-pointer items-center gap-2.5 text-left"
                >
                  <span className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors ${hyphenated ? 'border-primary bg-primary' : 'border-border bg-muted'}`}>
                    <span className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-all ${hyphenated ? 'left-[18px] bg-primary-foreground' : 'left-[3px] bg-muted-foreground/50'}`} />
                  </span>
                  <span className="text-[13px] font-medium text-foreground">Hyphenated (8-4-4-4-12)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUppercase((v) => !v)}
                  aria-label="Uppercase hex (A-F)"
                  className="flex cursor-pointer items-center gap-2.5 text-left"
                >
                  <span className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors ${uppercase ? 'border-primary bg-primary' : 'border-border bg-muted'}`}>
                    <span className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-all ${uppercase ? 'left-[18px] bg-primary-foreground' : 'left-[3px] bg-muted-foreground/50'}`} />
                  </span>
                  <span className="text-[13px] font-medium text-foreground">Uppercase hex (A-F)</span>
                </button>
              </div>

              {/* Copy / Regenerate row */}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={handleCopyAll}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40"
                >
                  {copiedAll ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  Copy All
                </button>
                <button
                  type="button"
                  onClick={handleCopyFirst}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40"
                >
                  {copiedFirst ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  Copy First
                </button>
                <button
                  type="button"
                  onClick={regen}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-[13px] font-bold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-none"
                >
                  <RefreshCw className="h-4 w-4" /> Regenerate
                </button>
              </div>
            </div>

            {/* right: output list */}
            <div className="min-w-0">
              <div className="mb-2 flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Generated UUIDs
                </span>
                <span className="ml-auto font-mono text-[11px] font-semibold text-muted-foreground">
                  {uuids.length} {uuids.length === 1 ? 'UUID' : 'UUIDs'} · {version.toUpperCase()}
                </span>
              </div>
              <style dangerouslySetInnerHTML={{ __html: `
                .uuid-scroll::-webkit-scrollbar { width: 8px; height: 8px; }
                .uuid-scroll::-webkit-scrollbar-track { background: transparent; }
                .uuid-scroll::-webkit-scrollbar-thumb { background: rgba(128,128,128,0.35); border-radius: 4px; }
                .uuid-scroll::-webkit-scrollbar-thumb:hover { background: rgba(128,128,128,0.55); }
                .uuid-scroll { scrollbar-width: thin; scrollbar-color: rgba(128,128,128,0.35) transparent; }
              `}} />
              <div className="uuid-scroll max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
                {uuids.map((uid, i) => (
                  <button
                    key={uid + i}
                    type="button"
                    onClick={() => safeCopyToClipboard(uid)}
                    title="Click to copy"
                    className="group flex w-full cursor-pointer items-center gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5 text-left transition hover:border-foreground/40 hover:bg-muted/30"
                  >
                    <span className="w-6 shrink-0 font-mono text-[10px] text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                    <code className="min-w-0 flex-1 truncate font-mono text-[12px] text-foreground/85">{uid}</code>
                    <span className="shrink-0 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground transition-colors group-hover:text-foreground">Copy</span>
                  </button>
                ))}
              </div>
              {copiedAll && (
                <p className="mt-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <Check className="h-3 w-3" /> All {uuids.length} UUIDs copied to clipboard
                </p>
              )}
              {copiedFirst && (
                <p className="mt-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <Check className="h-3 w-3" /> First UUID copied to clipboard
                </p>
              )}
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
