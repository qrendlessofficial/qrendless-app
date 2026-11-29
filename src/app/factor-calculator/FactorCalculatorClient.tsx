'use client';

import { useMemo, useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Grid3X3, Hash, ListOrdered, CheckCircle2 } from '@/components/shared/sprite-icons';

/**
 * Factor Calculator — for a positive integer n ≤ 10^9 (pure JS):
 *   • all factors via trial division to √n (pairs i, n÷i)
 *   • factor pairs (a × b rows)
 *   • prime factorization with recorded division steps (72 = 2³×3²)
 *   • is-prime chip (exactly one prime with exponent 1), factor count,
 *     and the divisor-count formula (a1+1)(a2+1)… as a cross-check.
 */

interface Props { faqs: { q: string; a: string }[] }

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

function sup(n: number): string {
  return String(n).split('').map((c) => SUP[c] ?? c).join('');
}

function factorsOf(n: number): number[] {
  const small: number[] = [];
  const big: number[] = [];
  for (let i = 1; i * i <= n; i++) {
    if (n % i === 0) {
      small.push(i);
      if (i !== n / i) big.push(n / i);
    }
  }
  return [...small, ...big.reverse()];
}

function primeFactorSteps(n: number): { pairs: [number, number][]; steps: string[] } {
  const pairs: [number, number][] = [];
  const steps: string[] = [];
  let x = n;
  for (let p = 2; p * p <= x; p++) {
    while (x % p === 0) {
      steps.push(`${x} = ${p} × ${x / p}`);
      x /= p;
      const last = pairs[pairs.length - 1];
      if (last && last[0] === p) last[1] += 1;
      else pairs.push([p, 1]);
    }
  }
  if (x > 1) {
    steps.push(`${x} = ${x} × 1`);
    pairs.push([x, 1]);
  }
  return { pairs, steps };
}

function fmtFactorization(pairs: [number, number][]): string {
  if (pairs.length === 0) return '1 (no prime factors)';
  return pairs.map(([p, e]) => (e === 1 ? String(p) : `${p}${sup(e)}`)).join(' × ');
}

const FEATURES = [
  { icon: Grid3X3, title: 'All Factors at Once', desc: 'Every divisor of your number from 1 to n, found via trial division up to √n — 72 yields 1, 2, 3, 4, 6, 8, 9, 12, 18, 24, 36, 72.' },
  { icon: ListOrdered, title: 'Factor Pairs Rows', desc: 'See the multiplications that build your number: 1×72, 2×36, 3×24, 4×18, 6×12, 8×9 — the pairs meet at √n.' },
  { icon: Hash, title: 'Prime Factorization + Steps', desc: '72 = 2³×3² with the full trial-division story in a side panel, plus the divisor-count formula (3+1)(2+1) = 12 as a cross-check.' },
  { icon: CheckCircle2, title: 'Prime or Composite Chip', desc: 'Numbers with exactly two factors are flagged Prime; 1 is marked neither prime nor composite; everything else shows its composite factor count.' },
];

const HOW_IT_WORKS = [
  { icon: Grid3X3, title: '1. Type a Positive Integer', desc: 'Whole numbers from 1 to 1,000,000,000. Anything else — decimals, negatives, or bigger — shows a clear invalid state.' },
  { icon: ListOrdered, title: '2. Scan Factors and Pairs', desc: 'Chips list every divisor in order; the pairs card shows each a×b row that multiplies back to your number.' },
  { icon: CheckCircle2, title: '3. Read the Prime Story', desc: 'The prime factorization, trial-division steps, is-prime chip, and factor count update live as you edit the input.' },
];

type FactorRes =
  | 'empty'
  | 'invalid'
  | {
      kind: 'ok';
      n: number;
      factors: number[];
      pairs: [number, number][];
      primes: [number, number][];
      steps: string[];
      isPrime: boolean;
    };

export default function FactorCalculatorClient({ faqs }: Props) {
  const [s, setS] = useState('72');

  const res = useMemo<FactorRes>(() => {
    const t = s.trim();
    if (t === '') return 'empty';
    if (!/^\d+$/.test(t)) return 'invalid';
    const n = Number(t);
    if (n < 1 || n > 1e9) return 'invalid';
    const factors = factorsOf(n);
    const pairs: [number, number][] = [];
    for (let i = 1; i * i <= n; i++) {
      if (n % i === 0) pairs.push([i, n / i]);
    }
    const pf = primeFactorSteps(n);
    const isPrime = pf.pairs.length === 1 && pf.pairs[0][1] === 1;
    return { kind: 'ok', n, factors, pairs, primes: pf.pairs, steps: pf.steps, isPrime };
  }, [s]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';
  const scrollCls = '[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-track]:bg-transparent';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Factor Calculator"
      seoTitle="Factor Calculator"
      seoDescription="List every factor and factor pair, prime factorization, and a prime check for any integer up to one billion."
      icon={Grid3X3}
      statusNote="100% on-device"
      tagline="Every factor, factor pair, and the prime factorization of any integer up to one billion."
      features={FEATURES}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — input + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Input */}
              <div>
                <label htmlFor="factor-n" className={labelCls}>Positive Integer</label>
                <NumberInput id="factor-n" type="number" inputMode="numeric" step="1" min={1} max={1000000000} className={inputCls} value={s} onChange={(e) => setS(e.target.value)} aria-label="Positive integer to factor" />
                <p className="text-[9px] text-muted-foreground/70 mt-1">1 to 1,000,000,000 — capped for performance</p>
              </div>

              {res === 'empty' && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Grid3X3 className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter a positive integer to list its factors.</p>
                </div>
              )}

              {res === 'invalid' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Enter a whole number from 1 to 1,000,000,000.</p>
                </div>
              )}

              {typeof res === 'object' && res.kind === 'ok' && (
                <>
                  {/* Big factor count + prime chip */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Factors of {res.n.toLocaleString('en-US')}</div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none">{res.factors.length}</div>
                    <div className="mt-2 flex justify-center">
                      <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${res.isPrime ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'border-border bg-muted/30 text-muted-foreground'}`}>
                        {res.isPrime ? 'Prime' : res.n === 1 ? 'Neither prime nor composite' : 'Composite'}
                      </span>
                    </div>
                  </div>

                  {/* Factor chips */}
                  <div>
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">All Factors</div>
                    <div className={`max-h-40 overflow-y-auto rounded-lg border border-border/40 bg-muted/30 px-3 py-2.5 pr-2 ${scrollCls}`}>
                      <div className="flex flex-wrap gap-1">
                        {res.factors.map((f) => (
                          <span key={f} className="rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-foreground">
                            {f.toLocaleString('en-US')}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Factor pairs */}
                  <div>
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Factor Pairs (a × b = {res.n.toLocaleString('en-US')})</div>
                    <div className={`max-h-40 overflow-y-auto rounded-lg border border-border/40 bg-muted/30 px-3 py-2.5 pr-2 ${scrollCls}`}>
                      <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
                        {res.pairs.map(([a, b]) => (
                          <span key={a} className="rounded-md border border-border bg-card px-1.5 py-0.5 text-center font-mono text-[10px] font-bold tabular-nums text-foreground">
                            {a.toLocaleString('en-US')} × {b.toLocaleString('en-US')}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Factor Count</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{res.factors.length}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Largest Proper Factor</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{res.factors.length >= 2 ? res.factors[res.factors.length - 2].toLocaleString('en-US') : '—'}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Smallest Prime Factor</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{res.primes.length ? res.primes[0][0] : '—'}</div>
                    </div>
                  </div>

                  {/* Prime factorization */}
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
                    <div className="font-mono text-[13px] font-bold text-foreground">{res.n} = {fmtFactorization(res.primes)}</div>
                    {res.primes.length > 0 && (
                      <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                        divisor check: {res.primes.map(([p, e]) => `(${e}+1)`).join(' × ')} = {res.factors.length}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — prime factorization steps card */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Prime Factorization Steps</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-2.5 py-2">
              {typeof res === 'object' && res.kind === 'ok' ? (
                <>
                  <div className={`max-h-64 space-y-1.5 overflow-y-auto pr-1 ${scrollCls}`}>
                    {res.steps.map((line, i) => (
                      <div key={i} className="rounded-lg border border-border/40 bg-muted/30 px-3 py-2">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Division {i + 1}</div>
                        <div className="mt-0.5 font-mono text-[12px] font-bold text-foreground">{line}</div>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2.5 text-center">
                    <div className="font-mono text-[13px] font-bold text-signal">{res.n} = {fmtFactorization(res.primes)}</div>
                    {res.primes.length > 0 && (
                      <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                        ({res.primes.map(([p, e]) => `${e}+1`).join(')(')}) = {res.factors.length} factors
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter a valid integer to watch trial division peel off its primes one at a time.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Trial division only needs to reach √n — every divisor found below it pairs with one above.
            </p>
          </div>
        </div>
      }
    />
  );
}
