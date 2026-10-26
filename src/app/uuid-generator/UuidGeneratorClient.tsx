'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Copy, RefreshCw, Check, Shield, Zap, Star, Fingerprint,
} from 'lucide-react';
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
          src="/images/generator-tools/uuid-generator.png"
          alt="Free online UUID generator creating random UUID v4 identifiers in bulk with copy and download"
        />
      }
      title="UUID Generator"
      seoTitle="UUID Generator"
      seoDescription="Generate UUID v4, v1, and v7 in bulk online. Cryptographically secure via the Web Crypto API (crypto.getRandomValues). Uppercase, hyphenated, copy-all, copy-first. 100% browser-based, no signup, unlimited."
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
        <div className="space-y-5">
          {/* Output */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Generated UUIDs
              </label>
              <span className="ml-auto text-[10px] font-semibold text-muted-foreground">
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
            <div className="uuid-scroll rounded-lg border border-border/60 bg-muted/30 max-h-[300px] overflow-y-auto">
              <pre className="px-3 py-2.5 font-mono text-xs sm:text-sm leading-relaxed whitespace-pre select-all break-all">
                {output || '—'}
              </pre>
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

          {/* Copy / Regenerate row */}
          <div className="border-t border-border/40 pt-4 flex flex-wrap gap-2">
            <Button onClick={handleCopyAll} className="flex-1 h-11 font-semibold min-w-[120px]">
              {copiedAll ? <Check className="h-4 w-4 mr-2 text-emerald-400" /> : <Copy className="h-4 w-4 mr-2" />}
              Copy All
            </Button>
            <Button onClick={handleCopyFirst} variant="secondary" className="flex-1 h-11 font-semibold min-w-[120px]">
              {copiedFirst ? <Check className="h-4 w-4 mr-2 text-emerald-400" /> : <Copy className="h-4 w-4 mr-2" />}
              Copy First
            </Button>
            <Button onClick={regen} variant="secondary" className="flex-1 h-11 font-semibold min-w-[120px]">
              <RefreshCw className="h-4 w-4 mr-2" /> Regenerate
            </Button>
          </div>

          {/* Count */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Count
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {COUNTS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCount(c)}
                  className={`h-10 rounded-md text-xs font-bold transition-colors ${
                    count === c
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Version */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              UUID Version
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {VERSIONS.map((v) => (
                <button
                  key={v.key}
                  type="button"
                  onClick={() => setVersion(v.key)}
                  className={`h-auto py-2 px-2 rounded-md text-center transition-colors ${
                    version === v.key
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'
                  }`}
                >
                  <span className="block text-xs font-bold">{v.label}</span>
                  <span className={`block text-[9px] font-semibold mt-0.5 ${version === v.key ? 'text-primary-foreground/70' : 'text-muted-foreground/70'}`}>
                    {v.tag}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Format toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="flex items-center gap-2 cursor-pointer rounded-md border border-border/40 px-2.5 py-2 hover:bg-muted/40 transition-colors">
              <Checkbox checked={hyphenated} onCheckedChange={(v) => setHyphenated(v === true)} />
              <span className="text-[11px] font-medium text-foreground">Hyphenated (8-4-4-4-12)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer rounded-md border border-border/40 px-2.5 py-2 hover:bg-muted/40 transition-colors">
              <Checkbox checked={uppercase} onCheckedChange={(v) => setUppercase(v === true)} />
              <span className="text-[11px] font-medium text-foreground">Uppercase hex (A-F)</span>
            </label>
          </div>
        </div>
      }
    />
  );
}
