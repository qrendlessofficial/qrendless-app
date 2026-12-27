'use client';

import { useState, useMemo, useEffect } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Shuffle, Hash, Gamepad2, RefreshCcw } from '@/components/shared/sprite-icons';

/**
 * Random Number Generator — cryptographically secure, uniform draws.
 *
 * getSecureInt(min, max):
 *   range = max − min + 1
 *   limit = floor(2^32 / range) × range        (largest exact multiple of range ≤ 2^32)
 *   draw 32-bit samples with crypto.getRandomValues; REJECT any ≥ limit
 *   (rejection sampling — removes modulo bias); return min + (sample % range).
 */

const MAX_U32 = 4294967296; // 2^32
const COUNT_CAP = 1000;

function getSecureInt(min: number, max: number): number {
  const range = max - min + 1;
  const limit = Math.floor(MAX_U32 / range) * range;
  const buf = new Uint32Array(1);
  let x: number;
  do {
    crypto.getRandomValues(buf);
    x = buf[0];
  } while (x >= limit);
  return min + (x % range);
}

interface Props { faqs: { q: string; a: string }[] }

export default function RandomNumberGeneratorClient({ faqs }: Props) {
  const [min, setMin] = useState<number>(1);
  const [max, setMax] = useState<number>(100);
  const [count, setCount] = useState<number>(5);
  const [unique, setUnique] = useState<boolean>(false);
  const [sorted, setSorted] = useState<boolean>(true);
  const [results, setResults] = useState<number[] | null>(null);
  const [error, setError] = useState<string>('');

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  // Integer bounds: shrink the span to whole numbers (ceil min, floor max).
  const bounds = useMemo(() => {
    const lo = Math.ceil(parseNum(String(min)));
    const hi = Math.floor(parseNum(String(max)));
    return { lo, hi, range: hi - lo + 1 };
  }, [min, max]);

  const draw = (howMany: number): number[] => {
    if (!unique) {
      const out: number[] = new Array(howMany);
      for (let i = 0; i < howMany; i++) out[i] = getSecureInt(bounds.lo, bounds.hi);
      return out;
    }
    // Unique — draw without replacement (lottery style).
    const seen = new Set<number>();
    let guard = howMany * 60 + 10000;
    while (seen.size < howMany && guard-- > 0) {
      seen.add(getSecureInt(bounds.lo, bounds.hi));
    }
    return Array.from(seen);
  };

  const validate = (): string => {
    if (!isFinite(min) || !isFinite(max) || bounds.lo > bounds.hi) {
      return 'Min must be less than or equal to Max.';
    }
    if (bounds.range > MAX_U32) {
      return 'Range too large — keep it within 4,294,967,296 total values.';
    }
    const c = Math.floor(count || 0);
    if (c < 1) return 'Generate at least 1 number.';
    if (c > COUNT_CAP) return `Generate at most ${COUNT_CAP.toLocaleString()} numbers per draw.`;
    if (unique && c > bounds.range) {
      return `Unique-only mode can't produce ${c.toLocaleString()} distinct values from ${bounds.lo}–${bounds.hi} — that range only holds ${bounds.range.toLocaleString()} number${bounds.range === 1 ? '' : 's'}.`;
    }
    return '';
  };

  const generate = (): void => {
    const err = validate();
    setError(err);
    if (err) return;
    const c = Math.floor(count || 1);
    setResults(draw(c));
  };

  const rollOnce = (): void => {
    if (!isFinite(min) || !isFinite(max) || bounds.lo > bounds.hi) {
      setError('Min must be less than or equal to Max.');
      return;
    }
    setError('');
    setResults([getSecureInt(bounds.lo, bounds.hi)]);
  };

  // First draw on mount so the tool shows a meaningful result immediately.
  useEffect(() => {
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Summary stats for the generated set.
  const stats = useMemo(() => {
    if (!results || results.length === 0) return null;
    const sum = results.reduce((a, b) => a + b, 0);
    const mn = results.reduce((a, b) => Math.min(a, b), results[0]);
    const mx = results.reduce((a, b) => Math.max(a, b), results[0]);
    return {
      count: results.length,
      min: mn,
      max: mx,
      sum,
      mean: sum / results.length,
      rangeSize: bounds.range,
    };
  }, [results, bounds.range]);

  const display = useMemo(() => {
    if (!results) return [];
    return sorted ? [...results].sort((a, b) => a - b) : results;
  }, [results, sorted]);

  const fmtMean = (n: number): string =>
    isFinite(n) ? new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n) : '—';

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Random Number Generator"
      seoTitle="Random Number Generator"
      seoDescription="Secure, uniform random numbers in any range — duplicates or unique-only, sorted or draw order."
      icon={Shuffle}
      statusNote="100% on-device"
      tagline="Fair random numbers from your browser's cryptographic RNG — no bias, no server."
      features={[
        { icon: Shuffle, title: 'Cryptographic Source', desc: 'Draws use crypto.getRandomValues with rejection sampling — uniform across the whole range with no modulo bias, straight from your browser\'s secure random source.' },
        { icon: Hash, title: 'Up to 1,000 at Once', desc: 'Generate a whole set in one click — ideal for lottery-style draws, audit sampling, or filling a column with test data instantly.' },
        { icon: Gamepad2, title: 'Unique or With Repeats', desc: 'Unique-only mode behaves like lottery balls (no repeats); duplicate mode rolls like dice, where repeats are expected and fine.' },
        { icon: RefreshCcw, title: 'Instant Re-rolls', desc: 'Hit Generate for a fresh set or Roll once for a single pick — every draw is independent and every value equally likely.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Hash, title: '1. Set the Range', desc: 'Enter the minimum and maximum values — whole numbers, negatives allowed (try −10 to 10).' },
        { icon: Shuffle, title: '2. Choose Count and Mode', desc: 'Pick how many numbers you need and whether duplicates are allowed; turn on sorting for an ordered list.' },
        { icon: RefreshCcw, title: '3. Generate or Roll', desc: 'Press Generate for a full set, or Roll once for a single draw — re-roll as often as you like.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Min + Max */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rng-min" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Min</label>
                  <NumberInput
                    id="rng-min" type="number" inputMode="numeric" step="1"
                    value={min || ''}
                    onChange={(e) => setMin(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="1"
                  />
                </div>
                <div>
                  <label htmlFor="rng-max" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Max</label>
                  <NumberInput
                    id="rng-max" type="number" inputMode="numeric" step="1"
                    value={max || ''}
                    onChange={(e) => setMax(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="100"
                  />
                </div>
              </div>

              {/* How many */}
              <div>
                <label htmlFor="rng-count" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">How Many (1–1,000)</label>
                <NumberInput
                  id="rng-count" type="number" inputMode="numeric" step="1" min={1} max={COUNT_CAP}
                  value={count || ''}
                  onChange={(e) => setCount(Math.max(1, Math.min(COUNT_CAP, Math.floor(parseNum(e.target.value) || 1))))}
                  className="h-11 text-sm"
                  placeholder="5"
                />
              </div>

              {/* Mode select */}
              <div>
                <label htmlFor="rng-mode" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Mode</label>
                <Select value={unique ? 'unique' : 'dupes'} onValueChange={(v) => setUnique(v === 'unique')}>
                  <SelectTrigger id="rng-mode" className="h-11 w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dupes">Allow duplicates</SelectItem>
                    <SelectItem value="unique">Unique only</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Sort toggle */}
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5">Order</div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={sorted ? 'default' : 'secondary'}
                    className="h-9 text-xs font-semibold"
                    onClick={() => setSorted(true)}
                  >Sorted</Button>
                  <Button
                    type="button"
                    variant={!sorted ? 'default' : 'secondary'}
                    className="h-9 text-xs font-semibold"
                    onClick={() => setSorted(false)}
                  >Random order</Button>
                </div>
              </div>

              {/* Error state */}
              {error && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[13px] font-semibold text-red-500">{error}</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2 border-t border-border pt-4">
                <Button type="button" className="h-11 flex-1 text-sm font-bold" onClick={generate}>
                  <Shuffle className="h-4 w-4" />
                  Generate
                </Button>
                <Button type="button" variant="outline" className="h-11 text-sm font-semibold" onClick={rollOnce}>
                  <Gamepad2 className="h-4 w-4" />
                  Roll once
                </Button>
              </div>

              {/* Generated numbers — bold mono chips */}
              {results && results.length > 0 && (
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5">
                    {results.length === 1 ? 'Your Roll' : `${results.length} Numbers Drawn`}
                  </div>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {display.map((n, i) => (
                      <div
                        key={`${n}-${i}`}
                        className={`rounded-lg border py-2.5 text-center font-mono text-sm font-bold tabular-nums ${results.length === 1 ? 'border-signal bg-signal/10 text-signal' : 'border-border/60 bg-muted/30 text-foreground'}`}
                      >{n}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — draw summary (no chart; keeps the two-column balance) */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Draw Summary</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {stats ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Count</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{stats.count.toLocaleString()}</div>
                    <div className="text-[9px] text-muted-foreground/70">numbers drawn</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Smallest</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{stats.min.toLocaleString()}</div>
                    <div className="text-[9px] text-muted-foreground/70">low of the set</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Largest</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{stats.max.toLocaleString()}</div>
                    <div className="text-[9px] text-muted-foreground/70">high of the set</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Sum</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{stats.sum.toLocaleString()}</div>
                    <div className="text-[9px] text-muted-foreground/70">all values added</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Mean</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtMean(stats.mean)}</div>
                    <div className="text-[9px] text-muted-foreground/70">average of the set</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Possible Values</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{stats.rangeSize.toLocaleString()}</div>
                    <div className="text-[9px] text-muted-foreground/70">{bounds.lo}–{bounds.hi} range</div>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Gamepad2 className="mx-auto h-8 w-8 text-muted-foreground/50" />
                  <p className="mt-2 text-[12px] text-muted-foreground">Set a range and press Generate — your numbers and their stats appear here.</p>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Numbers come from your device&apos;s cryptographic random source (crypto.getRandomValues) with rejection sampling for perfect uniformity — nothing is sent anywhere.
            </p>
          </div>
        </div>
      }
    />
  );
}
