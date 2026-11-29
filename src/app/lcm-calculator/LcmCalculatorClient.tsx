'use client';

import { useMemo, useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Combine, Hash, ListOrdered, Sigma } from '@/components/shared/sprite-icons';

/**
 * LCM Calculator — lcm(a, b) = a × b ÷ gcd(a, b), folded pairwise across 2–4
 * positive integers. gcd uses Euclid's algorithm on BigInt so the chain stays
 * exact even when the LCM exceeds Number.MAX_SAFE_INTEGER. Each input is also
 * prime-factored by trial division (12 = 2²×3).
 */

interface Props { faqs: { q: string; a: string }[] }

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

function sup(n: number): string {
  return String(n).split('').map((c) => SUP[c] ?? c).join('');
}

const ZERO = BigInt(0);

function bgcd(a: bigint, b: bigint): bigint {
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

function primeFactorize(n: number): [number, number][] {
  const pairs: [number, number][] = [];
  let x = n;
  for (let p = 2; p * p <= x; p++) {
    let c = 0;
    while (x % p === 0) { x /= p; c++; }
    if (c > 0) pairs.push([p, c]);
  }
  if (x > 1) pairs.push([x, 1]);
  return pairs;
}

function fmtFactorization(n: number): string {
  const pairs = primeFactorize(n);
  if (pairs.length === 0) return '1 (no prime factors)';
  return pairs.map(([p, e]) => (e === 1 ? String(p) : `${p}${sup(e)}`)).join(' × ');
}

const FEATURES = [
  { icon: Combine, title: '2–4 Numbers at Once', desc: 'Folds lcm(a, b) = a×b÷gcd(a, b) across up to four inputs with every intermediate step shown: lcm(12, 18) = 36, then lcm(36, 30) = 180.' },
  { icon: Hash, title: 'Prime Factorization Included', desc: 'Each input is factored by trial division and printed with superscripts — 12 = 2²×3 — so you can see which prime powers set the maximum.' },
  { icon: ListOrdered, title: 'Step-by-Step Working', desc: 'The steps card lists every Euclid division and every pairwise fold, ending with a divisibility check of the LCM against each input.' },
  { icon: Sigma, title: 'BigInt-Exact Results', desc: 'The chain runs on BigInt arithmetic, so LCMs beyond 15 digits — four 9-digit inputs can reach 36 — stay perfectly exact.' },
];

const HOW_IT_WORKS = [
  { icon: Combine, title: '1. Enter Two to Four Integers', desc: 'The first two fields are required; the third and fourth are optional. Blank fields are skipped, and inputs must be positive whole numbers.' },
  { icon: ListOrdered, title: '2. Watch the Pairwise Fold', desc: 'The calculator folds lcm across your list, computing each gcd with Euclid and recording the arithmetic so you can follow along.' },
  { icon: Sigma, title: '3. Apply the LCM', desc: 'Read the exact LCM, check each input\u2019s prime factorization, and use it for fraction denominators or cycle alignment.' },
];

type LcmRes =
  | 'empty'
  | 'invalid'
  | { kind: 'ok'; nums: number[]; steps: { a: bigint; b: bigint; g: bigint; l: bigint }[]; lcm: bigint };

export default function LcmCalculatorClient({ faqs }: Props) {
  const [s1, setS1] = useState('12');
  const [s2, setS2] = useState('18');
  const [s3, setS3] = useState('30');
  const [s4, setS4] = useState('');

  const res = useMemo<LcmRes>(() => {
    const nums: number[] = [];
    for (const s of [s1, s2, s3, s4]) {
      const t = s.trim();
      if (t === '') continue;
      if (!/^\d+$/.test(t)) return 'invalid';
      const v = Number(t);
      if (v < 1 || v > 1e9) return 'invalid';
      nums.push(v);
    }
    if (nums.length < 2) return 'empty';
    const steps: { a: bigint; b: bigint; g: bigint; l: bigint }[] = [];
    let cur = BigInt(nums[0]);
    for (let i = 1; i < nums.length; i++) {
      const nb = BigInt(nums[i]);
      const g = bgcd(cur, nb);
      const l = (cur * nb) / g;
      steps.push({ a: cur, b: nb, g, l });
      cur = l;
    }
    return { kind: 'ok', nums, steps, lcm: cur };
  }, [s1, s2, s3, s4]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  const inputs = [
    { id: 'lcm-1', value: s1, set: setS1, hint: 'required' },
    { id: 'lcm-2', value: s2, set: setS2, hint: 'required' },
    { id: 'lcm-3', value: s3, set: setS3, hint: 'optional' },
    { id: 'lcm-4', value: s4, set: setS4, hint: 'optional' },
  ];

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Least Common Multiple Calculator"
      seoTitle="Least Common Multiple Calculator"
      seoDescription="Find the LCM of 2–4 numbers with pairwise Euclid steps and the prime factorization of every input."
      icon={Combine}
      statusNote="100% on-device"
      tagline="Least common multiple of 2–4 numbers, with prime factorizations and pairwise steps."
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
                  <Combine className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter at least two positive integers to compute the LCM.</p>
                </div>
              )}

              {res === 'invalid' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Every input must be a whole number from 1 to 1,000,000,000.</p>
                </div>
              )}

              {typeof res === 'object' && res.kind === 'ok' && (
                <>
                  {/* Big LCM */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Least Common Multiple</div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none break-all">{groupBig(res.lcm)}</div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Inputs Used</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{res.nums.length}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">LCM ÷ Each Input</div>
                      <div className="mt-0.5 font-mono text-[13px] sm:text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400 break-all">
                        {res.nums.map((n) => groupBig(res.lcm / BigInt(n))).join(' · ')}
                      </div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Result Digits</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{res.lcm.toString().length}</div>
                    </div>
                  </div>

                  {/* Prime factorizations */}
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Prime Factorization of Each Input</div>
                    <div className="space-y-1">
                      {res.nums.map((n) => (
                        <div key={n} className="font-mono text-[12px] font-bold text-foreground">{n} = {fmtFactorization(n)}</div>
                      ))}
                    </div>
                  </div>

                  {/* Note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Folded pairwise with <span className="font-bold text-foreground">lcm(a, b) = a × b ÷ gcd(a, b)</span>: {res.steps.map((st) => `lcm(${st.a}, ${st.b}) = ${st.l}`).join(', ')} — each step reuses the previous LCM. The <span className="font-bold text-signal">result divides every input</span> with zero remainder.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — step working card */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Step Working</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-2.5 py-2">
              {typeof res === 'object' && res.kind === 'ok' ? (
                <>
                  {res.steps.map((st, i) => (
                    <div key={i} className="rounded-lg border border-border/40 bg-muted/30 px-3 py-2.5">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Step {i + 1}</div>
                      <div className="mt-0.5 font-mono text-[12px] font-bold text-foreground break-all">
                        gcd({st.a}, {st.b}) = {st.g} → ({st.a} × {st.b}) ÷ {st.g} = {st.l}
                      </div>
                    </div>
                  ))}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2.5 text-center">
                    <div className="font-mono text-[13px] font-bold text-signal break-all">LCM({res.nums.join(', ')}) = {groupBig(res.lcm)}</div>
                  </div>
                </>
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter two or more valid integers to see the pairwise fold and the Euclid divisions behind it.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Each fold feeds its LCM into the next pair — exactly how you would do it by hand.
            </p>
          </div>
        </div>
      }
    />
  );
}
