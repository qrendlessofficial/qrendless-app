'use client';

import { useMemo, useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { GitCompare, Hash, Combine, Sigma } from '@/components/shared/sprite-icons';

/**
 * GCF Calculator — Euclid's algorithm folded across 2–4 positive integers:
 * gcd(a, b): replace (a, b) with (b, a mod b) until remainder 0. Also lists all
 * factors of each input (trial division up to √n, inputs ≤ 10^7), highlights the
 * common factors (which are exactly the factors of the GCF), and computes the
 * LCM of the set with BigInt as a bonus.
 */

interface Props { faqs: { q: string; a: string }[] }

const ZERO = BigInt(0);

function bgcdBig(a: bigint, b: bigint): bigint {
  a = a < ZERO ? -a : a;
  b = b < ZERO ? -b : b;
  while (b > ZERO) { const t = a % b; a = b; b = t; }
  return a;
}

function groupBig(n: bigint): string {
  let s = n.toString();
  let sign = '';
  if (s.startsWith('-')) { sign = '-'; s = s.slice(1); }
  const parts: string[] = [];
  while (s.length > 3) { parts.unshift(s.slice(-3)); s = s.slice(0, -3); }
  parts.unshift(s);
  return sign + parts.join(',');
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

function euclidSteps(a: number, b: number): string[] {
  const lines: string[] = [];
  let x = Math.max(a, b);
  let y = Math.min(a, b);
  while (y > 0) {
    const q = Math.floor(x / y);
    const r = x % y;
    lines.push(`${x} = ${q} × ${y} + ${r}`);
    x = y;
    y = r;
  }
  return lines;
}

const FEATURES = [
  { icon: GitCompare, title: 'Euclid at the Core', desc: 'The GCF folds gcd across 2–4 inputs with the remainder algorithm; the steps card prints every division for the first pair (180 = 3 × 48 + 36 …).' },
  { icon: Hash, title: 'Every Factor Listed', desc: 'All factors of each input are found by trial division up to √n and shown as chips — 48 yields 1, 2, 3, 4, 6, 8, 12, 16, 24, 48.' },
  { icon: Combine, title: 'Common Factors + Bonus LCM', desc: 'Shared factors are highlighted in every chip row, and the LCM of the whole set is computed with BigInt (720 for 48 and 180).' },
  { icon: Sigma, title: 'Live and Exact', desc: 'Results update as you type; a coprime flag tells you instantly when the GCF is 1 and nothing but 1 is shared.' },
];

const HOW_IT_WORKS = [
  { icon: GitCompare, title: '1. Enter Two to Four Integers', desc: 'Two inputs are required, up to four are supported. The GCF works for values up to 10^15; factor chips appear for inputs up to 10 million.' },
  { icon: Hash, title: '2. Scan the Factor Chips', desc: 'Compare each input\u2019s factors — the highlighted ones appear in every row and are exactly the common factors of the whole set.' },
  { icon: Combine, title: '3. Read GCF, Steps and LCM', desc: 'Get the GCF big, the Euclid divisions for the first pair, and the LCM bonus with the GCF × LCM = product identity.' },
];

type GcfRes =
  | 'empty'
  | 'invalid'
  | {
      kind: 'ok';
      nums: number[];
      gcf: number;
      steps: string[];
      lists: (number[] | null)[];
      common: number[] | null;
      lcm: bigint;
    };

const FACTOR_CAP = 1e7;

export default function GcfCalculatorClient({ faqs }: Props) {
  const [s1, setS1] = useState('48');
  const [s2, setS2] = useState('180');
  const [s3, setS3] = useState('');
  const [s4, setS4] = useState('');

  const res = useMemo<GcfRes>(() => {
    const nums: number[] = [];
    for (const s of [s1, s2, s3, s4]) {
      const t = s.trim();
      if (t === '') continue;
      if (!/^\d+$/.test(t)) return 'invalid';
      const v = Number(t);
      if (v < 1 || v > 1e15) return 'invalid';
      nums.push(v);
    }
    if (nums.length < 2) return 'empty';

    // GCF fold (Euclid on numbers — inputs ≤ 1e15 stay within double precision).
    let cur = nums[0];
    for (let i = 1; i < nums.length; i++) {
      let a = cur;
      let b = nums[i];
      while (b > 0) { const t = a % b; a = b; b = t; }
      cur = a;
    }
    const gcf = cur;

    // Euclid division steps for the first pair only.
    const steps = euclidSteps(nums[0], nums[1]);

    // Factor lists (per-input cap) — common factors are exactly the factors of the GCF.
    const lists = nums.map((n) => (n <= FACTOR_CAP ? factorsOf(n) : null));
    const common = gcf <= FACTOR_CAP ? factorsOf(gcf) : null;

    // Bonus LCM via BigInt fold.
    let l = BigInt(nums[0]);
    for (let i = 1; i < nums.length; i++) {
      l = (l * BigInt(nums[i])) / bgcdBig(l, BigInt(nums[i]));
    }

    return { kind: 'ok', nums, gcf, steps, lists, common, lcm: l };
  }, [s1, s2, s3, s4]);

  const commonSet = new Set(typeof res === 'object' && res.kind === 'ok' && res.common ? res.common : []);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  const inputs = [
    { id: 'gcf-1', value: s1, set: setS1, hint: 'required' },
    { id: 'gcf-2', value: s2, set: setS2, hint: 'required' },
    { id: 'gcf-3', value: s3, set: setS3, hint: 'optional' },
    { id: 'gcf-4', value: s4, set: setS4, hint: 'optional' },
  ];

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Greatest Common Factor Calculator"
      seoTitle="Greatest Common Factor Calculator"
      seoDescription="Find the GCF with Euclid steps, full factor lists, common factors, and the LCM as a bonus."
      icon={GitCompare}
      statusNote="100% on-device"
      tagline="Greatest common factor with Euclid steps, full factor lists, and the LCM as a bonus."
      features={FEATURES}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Inputs */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {inputs.map((inp, i) => (
                  <div key={inp.id}>
                    <label htmlFor={inp.id} className={labelCls}>Number {i + 1}</label>
                    <NumberInput id={inp.id} type="number" inputMode="numeric" step="1" min={1} className={inputCls} value={inp.value} onChange={(e) => inp.set(e.target.value)} aria-label={`Number ${i + 1}`} />
                    <p className="text-[9px] text-muted-foreground/70 mt-1">{inp.hint}</p>
                  </div>
                ))}
              </div>

              {res === 'empty' && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <GitCompare className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter at least two positive integers to compute the GCF.</p>
                </div>
              )}

              {res === 'invalid' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Every input must be a whole number from 1 to 10^15.</p>
                </div>
              )}

              {typeof res === 'object' && res.kind === 'ok' && (
                <>
                  {/* Big GCF */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Greatest Common Factor</div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none">{res.gcf.toLocaleString('en-US')}</div>
                    <div className="mt-2 font-mono text-[12px] sm:text-sm font-bold text-foreground">GCF({res.nums.join(', ')})</div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Coprime?</div>
                      <div className={`mt-0.5 text-[13px] sm:text-sm font-bold ${res.gcf === 1 ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'}`}>
                        {res.gcf === 1 ? 'Yes — GCF is 1' : `No — GCF ${res.gcf}`}
                      </div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Common Factors</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{res.common ? res.common.length : '—'}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Bonus LCM</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-signal break-all">{groupBig(res.lcm)}</div>
                    </div>
                  </div>

                  {/* Factor chips per input */}
                  <div className="max-h-56 space-y-3 overflow-y-auto rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 pr-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-track]:bg-transparent">
                    {res.lists.map((list, idx) => (
                      <div key={idx}>
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Factors of {res.nums[idx].toLocaleString('en-US')}</div>
                        {list ? (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {list.map((f) => {
                              const isCommon = commonSet.has(f);
                              return (
                                <span
                                  key={f}
                                  className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${isCommon ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-card text-muted-foreground'}`}
                                >
                                  {f.toLocaleString('en-US')}
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="mt-1 text-[11px] text-muted-foreground">Too large to list — factor chips are capped at 10,000,000.</p>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    The common factors are exactly the factors of the GCF{res.common ? `: ${res.common.join(', ')}` : ''}.{res.nums.length === 2 ? (
                      <> For two numbers the identity holds: <span className="font-bold text-foreground">GCF × LCM = product</span> — {res.gcf} × {groupBig(res.lcm)} = {groupBig(BigInt(res.nums[0]) * BigInt(res.nums[1]))}.</>
                    ) : (
                      <> The exact LCM of all {res.nums.length} inputs is shown above as a bonus.</>
                    )}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — Euclid steps card */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Euclid Steps — First Pair</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-2.5 py-2">
              {typeof res === 'object' && res.kind === 'ok' ? (
                <>
                  {res.steps.map((line, i) => (
                    <div key={i} className="rounded-lg border border-border/40 bg-muted/30 px-3 py-2.5">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Division {i + 1}</div>
                      <div className="mt-0.5 font-mono text-[12px] font-bold text-foreground">{line}</div>
                    </div>
                  ))}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2.5 text-center">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Last Non-Zero Remainder</div>
                    <div className="mt-0.5 font-mono text-[13px] font-bold text-signal">GCF({res.nums[0]}, {res.nums[1]}) = {res.gcf}</div>
                  </div>
                </>
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter two valid integers to see the Euclid divisions: each line shows quotient and remainder until it hits 0.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Euclid replaces (a, b) with (b, a mod b) until the remainder is 0 — remaining pairs use the same algorithm.
            </p>
          </div>
        </div>
      }
    />
  );
}
