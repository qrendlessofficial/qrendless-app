'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Columns2, Hash, Sigma, Combine } from '@/components/shared/sprite-icons';

/**
 * Permutation & Combination Calculator — pure JS, no libraries.
 *
 * nPr = n!/(n−r)!  computed as the product of the r descending factors
 *   n × (n−1) × … × (n−r+1)  — never forms n!, so no factorial overflow.
 * nCr = nPr / r!   with r! built by a plain ascending product loop.
 * Guards: n, r must be whole numbers with 0 ≤ r ≤ n.
 */

const LABEL = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

/** Strict integer parse — "12" ok; "12.5", "" or "- " → NaN. */
function parseInteger(s: string): number {
  const t = s.trim();
  if (!/^-?\d+$/.test(t)) return NaN;
  return parseInt(t, 10);
}

/** Product of the r descending factors n, n−1, …, n−r+1 (equals n!/(n−r)!). */
function fallingFactorial(n: number, r: number): number {
  let p = 1;
  for (let i = 0; i < r; i++) p *= n - i;
  return p;
}

/** k! via ascending product loop (returns 1 for k ≤ 1). */
function factorial(k: number): number {
  let f = 1;
  for (let i = 2; i <= k; i++) f *= i;
  return f;
}

/** Grouped integer below 1e15, scientific notation above, em-dash when not finite. */
function fmtBig(n: number): string {
  if (isNaN(n) || !isFinite(n)) return '—';
  if (Math.abs(n) >= 1e15) {
    return new Intl.NumberFormat('en-US', { notation: 'scientific', maximumSignificantDigits: 6 }).format(n);
  }
  return n.toLocaleString('en-US');
}

/** "10 × 9 × 8" style factor string (collapsed with an ellipsis for long chains). */
function factorString(n: number, r: number): string {
  if (r <= 8) {
    const terms: string[] = [];
    for (let i = 0; i < r; i++) terms.push(String(n - i));
    return terms.join(' × ');
  }
  return `${n} × ${n - 1} × … × ${n - r + 1}`;
}

type Result =
  | { ok: true; n: number; r: number; nPr: number; nCr: number; rFact: number; line1: string; line2: string }
  | { ok: false; reason: string };

export default function PermutationCombinationClient({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [nStr, setNStr] = useState('10');
  const [rStr, setRStr] = useState('3');

  const result = useMemo<Result>(() => {
    const n = parseInteger(nStr);
    const r = parseInteger(rStr);
    if (Number.isNaN(n) || Number.isNaN(r)) {
      return { ok: false, reason: 'n and r must be whole numbers — try 10 and 3.' };
    }
    if (n < 0) return { ok: false, reason: 'n must be 0 or greater.' };
    if (r < 0 || r > n) return { ok: false, reason: 'r must satisfy 0 ≤ r ≤ n — you cannot choose more items than exist.' };
    const nPr = fallingFactorial(n, r);
    const rFact = factorial(r);
    const nCr = nPr / rFact;
    if (!isFinite(nPr) || !isFinite(nCr)) {
      return { ok: false, reason: 'Result exceeds ~1.8 × 10³⁰⁸, the largest number a browser can hold. Try smaller n or r.' };
    }
    const line1 = r === 0 ? 'empty product (no factors) = 1' : `${factorString(n, r)} = ${fmtBig(nPr)}`;
    const line2 =
      r === 0
        ? '0! = 1 by definition, so nCr = nPr = 1'
        : r === 1
          ? `${fmtBig(nPr)} ÷ 1! = ${fmtBig(nCr)}`
          : `${fmtBig(nPr)} ÷ ${r}! = ${fmtBig(nPr)} ÷ ${fmtBig(rFact)} = ${fmtBig(nCr)}`;
    return { ok: true, n, r, nPr, nCr, rFact, line1, line2 };
  }, [nStr, rStr]);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Permutation and Combination Calculator"
      seoTitle="Permutation and Combination Calculator"
      seoDescription="Compute nPr permutations and nCr combinations for any n and r, with step-by-step multiplication working, formula cards, and range guards. 100% in-browser."
      icon={Columns2}
      statusNote="100% on-device"
      tagline="Ordered arrangements and unordered selections from any pool of n items."
      features={[
        { icon: Columns2, title: 'Both Counts at Once', desc: 'Enter n and r once and get nPr (ordered) and nCr (unordered) together — e.g. 10P3 = 720 and 10C3 = 120 from the same pair of inputs.' },
        { icon: Hash, title: 'No Factorial Overflow', desc: 'The product loop multiplies just the r descending factors n × (n−1) × … instead of evaluating n!/(n−r)!, so results stay exact where naive factorial math would collapse to NaN.' },
        { icon: Sigma, title: 'Step Working Shown', desc: 'See the actual multiplication chain (10 × 9 × 8 = 720) and the division by r! (720 ÷ 6 = 120) — perfect for checking homework by hand.' },
        { icon: Combine, title: 'Range Guards Built In', desc: 'Non-integers, negative values, or r greater than n are caught instantly with a clear message instead of a wrong answer.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Hash, title: '1. Set n and r', desc: 'Type the pool size n (default 10) and how many items you arrange or pick, r (default 3). Both must be whole numbers with 0 ≤ r ≤ n.' },
        { icon: Sigma, title: '2. Read Both Results', desc: 'The ordered count nPr and unordered count nCr update live, with big figures up top and the full working lines underneath.' },
        { icon: Combine, title: '3. Check the Formulas', desc: 'The right panel keeps the n!/(n−r)! and nPr ÷ r! formulas pinned next to your live numbers so you can verify each step.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="perm-n" className={LABEL}>Total Items n</label>
                  <NumberInput
                    id="perm-n" type="number" inputMode="numeric" min={0} step={1}
                    value={nStr}
                    onChange={(e) => setNStr(e.target.value)}
                    className="h-11 text-sm"
                    placeholder="10"
                  />
                </div>
                <div>
                  <label htmlFor="perm-r" className={LABEL}>Chosen Items r</label>
                  <NumberInput
                    id="perm-r" type="number" inputMode="numeric" min={0} step={1}
                    value={rStr}
                    onChange={(e) => setRStr(e.target.value)}
                    className="h-11 text-sm"
                    placeholder="3"
                  />
                </div>
              </div>

              {!result.ok && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">{result.reason}</p>
                </div>
              )}

              {result.ok && (
                <>
                  {/* Big results */}
                  <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-4 text-center">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">{result.n}P{result.r} — ordered</div>
                      <div className="mt-1 break-all font-mono text-2xl font-bold text-signal tabular-nums sm:text-3xl">{fmtBig(result.nPr)}</div>
                      <div className="mt-1 text-[10px] text-muted-foreground">permutations = n!/(n−r)!</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-4 text-center">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">{result.n}C{result.r} — unordered</div>
                      <div className="mt-1 break-all font-mono text-2xl font-bold text-foreground tabular-nums sm:text-3xl">{fmtBig(result.nCr)}</div>
                      <div className="mt-1 text-[10px] text-muted-foreground">combinations = nPr ÷ r!</div>
                    </div>
                  </div>

                  {/* Step working lines */}
                  <div className="rounded-lg border border-border/40 bg-muted/30 p-3.5 font-mono text-[12px] leading-relaxed text-muted-foreground">
                    <div>
                      nPr: <span className="font-bold text-foreground">{result.line1}</span>
                    </div>
                    <div className="mt-1">
                      nCr: <span className="font-bold text-foreground">{result.line2}</span>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    From <span className="font-bold text-foreground">{result.n}</span> items you can form{' '}
                    <span className="font-bold text-signal">{fmtBig(result.nPr)}</span> ordered sequences or{' '}
                    <span className="font-bold text-foreground">{fmtBig(result.nCr)}</span> unordered groups of{' '}
                    <span className="font-bold text-foreground">{result.r}</span> — exactly{' '}
                    <span className="font-bold text-foreground">{result.rFact}</span> orderings per group.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — formula card (this tool's reference panel) */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Formulas</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-3 py-2">
              <div className="rounded-lg border border-border/40 bg-muted/30 p-4">
                <div className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Permutation — order matters</div>
                <div className="font-mono text-base font-bold text-foreground sm:text-lg">nPr = n! / (n − r)!</div>
                {result.ok && (
                  <div className="mt-2 font-mono text-[12px] leading-relaxed text-muted-foreground">
                    {result.n}P{result.r} = {result.n}! / ({result.n} − {result.r})! = {fmtBig(result.nPr)}
                  </div>
                )}
              </div>
              <div className="rounded-lg border border-border/40 bg-muted/30 p-4">
                <div className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Combination — order ignored</div>
                <div className="font-mono text-base font-bold text-foreground sm:text-lg">nCr = nPr / r! = n! / (r!(n − r)!)</div>
                {result.ok && (
                  <div className="mt-2 font-mono text-[12px] leading-relaxed text-muted-foreground">
                    {result.n}C{result.r} = {fmtBig(result.nPr)} / {result.r}! = {fmtBig(result.nCr)}
                  </div>
                )}
              </div>
              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                <span className="font-bold text-foreground">Same pool, two questions:</span> nPr counts seatings, rankings, and passcodes where order matters; nCr counts teams, hands, and samples where it does not.
              </p>
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              The substitution lines re-solve live as you edit n and r — nothing is calculated on a server.
            </p>
          </div>
        </div>
      }
    />
  );
}
