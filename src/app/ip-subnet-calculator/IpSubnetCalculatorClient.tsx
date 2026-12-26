'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Network, Globe, Hash, Scale } from '@/components/shared/sprite-icons';

/**
 * IP Subnet Calculator — IPv4 + CIDR breakdown.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * mask      = (0xFFFFFFFF << (32 - cidr)) >>> 0
 * network   = ip & mask
 * broadcast = network | ~mask
 * total     = 2^(32 - cidr);  usable = max(0, total - 2)
 */

function parseIPv4(s: string): { octets: number[]; num: number } | null {
  const m = s.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const octets = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
  if (octets.some((o) => o < 0 || o > 255)) return null;
  const num = ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;
  return { octets, num };
}

function intToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

function toBin32(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]
    .map((o) => o.toString(2).padStart(8, '0'))
    .join('.');
}

function ipClass(firstOctet: number): string {
  if (firstOctet <= 127) return 'A';
  if (firstOctet <= 191) return 'B';
  if (firstOctet <= 223) return 'C';
  if (firstOctet <= 239) return 'D';
  return 'E';
}

function isRFC1918(octets: number[]): boolean {
  const [a, b] = octets;
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

const HOW_IT_WORKS = [
  { icon: Globe, title: '1. Type an IPv4 Address', desc: 'Enter any dotted-quad address — the default 192.168.1.130 shows a classic home-router /24 the moment the page loads.' },
  { icon: Hash, title: '2. Choose the CIDR Mask', desc: 'Pick any prefix from /1 to /32, or jump with the /8, /16, /24 and /32 quick buttons for the common cases.' },
  { icon: Scale, title: '3. Read the Subnet Layout', desc: 'Network and broadcast addresses, first and last usable host, wildcard mask, class and the full binary breakdown appear instantly.' },
];

interface Props { faqs: { q: string; a: string }[] }

export default function IpSubnetCalculatorClient({ faqs }: Props) {
  const [ip, setIp] = useState<string>('192.168.1.130');
  const [cidr, setCidr] = useState<number>(24);

  const parsed = useMemo(() => parseIPv4(ip), [ip]);

  const calc = useMemo(() => {
    if (!parsed) return null;
    const c = Math.min(32, Math.max(1, Math.floor(cidr)));
    const maskInt = (0xFFFFFFFF << (32 - c)) >>> 0;
    const net = (parsed.num & maskInt) >>> 0;
    const bcast = (net | (~maskInt >>> 0)) >>> 0;
    const wildcard = (~maskInt >>> 0) >>> 0;
    const total = Math.pow(2, 32 - c);
    const usable = Math.max(0, total - 2);
    const first = total > 2 ? net + 1 : null;
    const last = total > 2 ? bcast - 1 : null;
    return {
      c, maskInt, net, bcast, wildcard, total, usable, first, last,
      klass: ipClass(parsed.octets[0]),
      priv: isRFC1918(parsed.octets),
      maskDotted: intToIp(maskInt),
      wildcardDotted: intToIp(wildcard),
      netDotted: intToIp(net),
      bcastDotted: intToIp(bcast),
      firstDotted: first === null ? null : intToIp(first),
      lastDotted: last === null ? null : intToIp(last),
    };
  }, [parsed, cidr]);

  const fmtInt = (n: number): string => (isFinite(n) ? n.toLocaleString('en-US') : '—');

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="IP Subnet Calculator"
      seoTitle="IP Subnet Calculator"
      seoDescription="Split any IPv4 address by CIDR mask: network, broadcast, usable host range, wildcard mask, class and a bit-aligned binary breakdown."
      icon={Network}
      statusNote="100% on-device"
      tagline="IPv4 + CIDR in — network, broadcast, host range and binary out."
      features={[
        { icon: Network, title: 'Every Prefix /1 to /32', desc: 'Bitwise math on true 32-bit unsigned integers — from a /8 with 16.7 million hosts down to a /32 single-host route.' },
        { icon: Globe, title: 'Class + RFC1918 Chips', desc: 'Instantly see A/B/C/D/E class by first octet and whether the address falls in the 10.x, 172.16–31.x or 192.168.x private ranges.' },
        { icon: Hash, title: 'Host Counts That Add Up', desc: 'Total hosts = 2^(32−prefix), usable = total − 2 for the reserved network and broadcast addresses — e.g. 256 total, 254 usable on a /24.' },
        { icon: Scale, title: 'Wildcard Mask Included', desc: 'The inverse mask (0.0.0.255 on a /24) is computed alongside the dotted netmask, ready to paste into Cisco-style ACL rules.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* IP input */}
              <div>
                <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">IPv4 Address</label>
                <Input
                  type="text"
                  value={ip}
                  onChange={(e) => setIp(e.target.value)}
                  className="h-11 font-mono text-sm"
                  placeholder="192.168.1.130"
                  aria-label="IPv4 address"
                  spellCheck={false}
                />
                {!parsed && (
                  <div className="mt-2 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-500">
                    Invalid IPv4 address — enter four octets separated by dots, each 0–255 (for example 192.168.1.130).
                  </div>
                )}
              </div>

              {/* CIDR select + quick buttons */}
              <div>
                <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">CIDR Prefix</label>
                <div className="flex items-center gap-2">
                  <Select value={String(cidr)} onValueChange={(v) => setCidr(Number(v))}>
                    <SelectTrigger className="h-11 w-full max-w-[130px] text-sm" aria-label="CIDR prefix length">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {Array.from({ length: 32 }, (_, i) => i + 1).map((n) => (
                        <SelectItem key={n} value={String(n)} className="text-sm">/{n}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="grid flex-1 grid-cols-4 gap-2">
                    {[8, 16, 24, 32].map((n) => (
                      <Button
                        key={n} type="button"
                        variant={cidr === n ? 'default' : 'secondary'}
                        className="h-11 font-mono text-sm font-semibold"
                        onClick={() => setCidr(n)}
                      >/{n}</Button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Chips */}
              {calc && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-border/60 bg-muted/30 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Class {calc.klass}</span>
                  <span className={`rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider ${calc.priv ? 'border-signal/50 bg-signal/10 text-signal' : 'border-border/60 bg-muted/30 text-muted-foreground'}`}>
                    {calc.priv ? 'Private (RFC1918)' : 'Public'}
                  </span>
                  <span className="rounded-full border border-border/60 bg-muted/30 px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">/{calc.c}</span>
                </div>
              )}

              {/* Network — primary result */}
              {calc && (
                <div className="rounded-lg border border-border/40 bg-muted/30 px-4 py-4">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Network Address</div>
                  <div className="mt-1 break-all font-mono text-2xl sm:text-3xl font-bold text-signal tabular-nums">{calc.netDotted}</div>
                </div>
              )}

              {/* Stat cards */}
              {calc && (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Broadcast</div>
                      <div className="mt-0.5 break-all font-mono text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.bcastDotted}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Usable Hosts</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtInt(calc.usable)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Hosts</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtInt(calc.total)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">First — Last Usable</div>
                      <div className="mt-0.5 break-all font-mono text-[13px] sm:text-[15px] font-bold text-foreground tabular-nums">
                        {calc.firstDotted === null ? '—' : `${calc.firstDotted} — ${calc.lastDotted}`}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Subnet Mask</div>
                      <div className="mt-0.5 break-all font-mono text-[15px] font-bold text-foreground tabular-nums">{calc.maskDotted}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Wildcard Mask</div>
                      <div className="mt-0.5 break-all font-mono text-[15px] font-bold text-foreground tabular-nums">{calc.wildcardDotted}</div>
                    </div>
                  </div>

                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    <span className="font-bold text-foreground">{ip.trim() || '—'}/{calc.c}</span> spans{' '}
                    <span className="font-bold text-signal">{calc.netDotted}</span> through <span className="font-bold text-foreground">{calc.bcastDotted}</span> —{' '}
                    <span className="font-bold text-foreground">{fmtInt(calc.usable)}</span> usable hosts between{' '}
                    <span className="font-bold text-foreground">{calc.firstDotted ?? '—'}</span> and <span className="font-bold text-foreground">{calc.lastDotted ?? '—'}</span>.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — binary breakdown card */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Binary Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {parsed && calc ? (
                <div className="space-y-2.5">
                  {[
                    { label: 'IP', value: toBin32(parsed.num) },
                    { label: 'Mask', value: toBin32(calc.maskInt) },
                    { label: 'Network', value: toBin32(calc.net) },
                  ].map((r) => (
                    <div key={r.label} className="rounded-lg border border-border/40 bg-muted/30 px-3 py-2.5">
                      <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">{r.label}</div>
                      <div className="mt-1 break-all font-mono text-[10px] sm:text-[11px] font-bold tabular-nums text-foreground">{r.value}</div>
                    </div>
                  ))}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    AND-ing the address with the mask keeps only the network bits — the{' '}
                    <span className="font-bold text-foreground">{calc.c}</span> leading ones — and zeroes every host bit, which is why the network row matches the IP everywhere the mask has a{' '}
                    <span className="font-mono font-bold text-foreground">1</span>.
                  </p>
                </div>
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Network className="mx-auto h-8 w-8 text-muted-foreground/50" aria-hidden="true" />
                  <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
                    The 32-bit binary view of the IP, mask and network appears here once the address parses — four octets, eight bits each, aligned column for column.
                  </p>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the mask row’s ones boundary moves with the prefix, and the network row is the IP with host bits masked to zero.
            </p>
          </div>
        </div>
      }
    />
  );
}
