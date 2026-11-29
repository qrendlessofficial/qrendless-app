'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_MUTED } from '@/components/shared/ToolCharts';
import { Calculator, Percent, FunctionSquare, Scale } from '@/components/shared/sprite-icons';

/**
 * Finance Calculator — TVM solver (end-of-period payments).
 *
 * Equation:  PV(1+i)^N + PMT·((1+i)^N − 1)/i + FV = 0    with i = annual%/100/ppy
 *   FV  = −(PV(1+i)^N + PMT·((1+i)^N−1)/i)
 *   PMT = −(PV(1+i)^N + FV)·i / ((1+i)^N − 1)
 *   PV  = −(PMT·((1+i)^N−1)/i + FV) / (1+i)^N
 *   N   = iterate balance per period (cap 1,200), interpolate crossing; i = 0 guard
 *   i   = bisection on the equation over [−0.99, 5] per period
 * Sign convention: cash paid out is negative (lender receives PMT < 0).
 */

function fmtMoney(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n);
}

function fmtNum(n: number, digits = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return n.toFixed(digits);
}

function fmtPct(n: number, digits = 4): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${n.toFixed(digits)}%`;
}

type SolveFor = 'N' | 'I' | 'PV' | 'PMT' | 'FV';

interface Props { faqs: { q: string; a: string }[] }

export default function FinanceClient({ faqs }: Props) {
  const [nPeriods, setNPeriods] = useState<number>(60);
  const [annualI, setAnnualI] = useState<number>(6);
  const [pv, setPv] = useState<number>(20000);
  const [pmt, setPmt] = useState<number>(-400);
  const [fv, setFv] = useState<number>(0);
  const [solveFor, setSolveFor] = useState<SolveFor>('FV');
  const [ppy, setPpy] = useState<number>(12);

  const calc = useMemo(() => {
    const i = annualI / 100 / ppy;
    const iValid = isFinite(i) && 1 + i > 0;
    const N = Math.max(0, nPeriods);
    const f = (r: number): number => {
      if (r === 0) return pv + pmt * N + fv;
      const g = Math.pow(1 + r, N);
      if (!isFinite(g)) return NaN;
      return pv * g + pmt * ((g - 1) / r) + fv;
    };

    // ── Solve PV / PMT / FV (closed forms) ──
    let solved: number | null = null;
    if (iValid && N >= 0) {
      const g = Math.pow(1 + i, N);
      if (i === 0) {
        // Equation collapses to PV + PMT·N + FV = 0
        if (solveFor === 'FV') solved = -(pv + pmt * N);
        else if (solveFor === 'PMT') solved = -(pv + fv) / N;
        else if (solveFor === 'PV') solved = -(pmt * N + fv);
      } else if (solveFor === 'FV' && isFinite(g)) {
        solved = -(pv * g + pmt * ((g - 1) / i));
      } else if (solveFor === 'PMT' && isFinite(g) && Math.abs(g - 1) > 1e-12) {
        solved = -((pv * g + fv) * i) / (g - 1);
      } else if (solveFor === 'PV' && isFinite(g) && g !== 0) {
        solved = -(pmt * ((g - 1) / i) + fv) / g;
      }
    }

    // ── Solve N: iterate balance per period until it reaches −FV ──
    if (solveFor === 'N' && iValid) {
      const startRemaining = pv + fv;
      if (startRemaining <= 0) {
        solved = 0;
      } else {
        let bal = pv;
        let prevRemaining = startRemaining;
        let found: number | null = null;
        for (let t = 1; t <= 1200; t++) {
          bal = bal * (1 + i) + pmt;
          const remaining = bal + fv;
          if (remaining <= 0) {
            const span = prevRemaining - remaining;
            const frac = span > 0 ? prevRemaining / span : 1;
            found = t - 1 + Math.min(1, Math.max(0, frac));
            break;
          }
          prevRemaining = remaining;
        }
        solved = found; // null if balance never reaches −FV within 1,200 periods
      }
    }

    // ── Solve i: bisection on the equation over [−0.99, 5] ──
    if (solveFor === 'I') {
      let lo = -0.99;
      let hi = 5;
      const flo = f(lo);
      const fhi = f(hi);
      if (isFinite(flo) && isFinite(fhi) && ((flo < 0 && fhi > 0) || (flo > 0 && fhi < 0))) {
        for (let it = 0; it < 200; it++) {
          const mid = (lo + hi) / 2;
          const fm = f(mid);
          if (!isFinite(fm)) break;
          if ((fm < 0 && f(lo) < 0) || (fm > 0 && f(lo) > 0) || fm === 0) lo = mid;
          else hi = mid;
          if (Math.abs(fm) < 1e-9) break;
        }
        solved = ((lo + hi) / 2) * ppy * 100; // annualized %
      } else {
        solved = null; // no sign change — no rate zeroes the equation in range
      }
    }

    // Chart components (using the equation's pieces at the current inputs)
    let pvGrown = NaN;
    let pmtGrown = NaN;
    let endFv = fv;
    if (iValid && N >= 0) {
      const g = Math.pow(1 + i, N);
      if (isFinite(g)) {
        pvGrown = pv * g;
        pmtGrown = pmt * ((g - 1) / i);
        if (solveFor === 'FV' && solved !== null) endFv = solved;
      }
    }

    const valid = solved !== null && isFinite(solved);
    return { i, iValid, f, solved, valid, pvGrown, pmtGrown, endFv };
  }, [nPeriods, annualI, pv, pmt, fv, solveFor, ppy]);

  const displayValue = (field: SolveFor): number => {
    if (solveFor === field && calc.solved !== null && isFinite(calc.solved)) return calc.solved;
    if (field === 'N') return nPeriods;
    if (field === 'I') return annualI;
    if (field === 'PV') return pv;
    if (field === 'PMT') return pmt;
    return fv;
  };

  const solvedBig = (): string => {
    if (calc.solved === null || !isFinite(calc.solved)) return '—';
    if (solveFor === 'N') return `${fmtNum(calc.solved)} periods`;
    if (solveFor === 'I') return fmtPct(calc.solved);
    return fmtMoney(calc.solved);
  };

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Finance Calculator"
      seoTitle="Finance Calculator"
      seoDescription="Solve any TVM variable — N, I%, PV, PMT, or FV — from the other four using the standard end-of-period equation, with monthly, quarterly, or annual periods."
      icon={Calculator}
      statusNote="100% on-device"
      tagline="Five time-value-of-money inputs, one unknown — the classic financial-calculator solver, in your browser."
      features={[
        { icon: Calculator, title: 'Solve Any Variable', desc: 'Pick which of the five TVM values to leave blank and the solver fills it in — payment, balance, term, rate, or future value all close-form or numerically.' },
        { icon: Percent, title: 'Rate Bisection Solver', desc: 'Solving I% runs a 200-step bisection between −99% and 500% per period, finding the exact rate that zeroes the equation even when no closed form exists.' },
        { icon: FunctionSquare, title: 'Exact Period Handling', desc: 'A periods-per-year switch (12 / 4 / 1) converts your annual rate to the true periodic rate, matching how loans and investments actually accrue.' },
        { icon: Scale, title: 'Real Sign Convention', desc: 'Follows the cashflow convention financial professionals use — money you pay is negative — and guards every edge case with an explicit no-solution state.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Scale, title: '1. Fill Four of the Five', desc: 'Enter periods N, annual rate, present value, payment, and future value — leaving the one you want solved set to any value; it will be replaced.' },
        { icon: Calculator, title: '2. Choose "Solve For"', desc: 'Use the select to mark the unknown field. It grays out and the big result card shows the solved value immediately.' },
        { icon: Percent, title: '3. Mind the Signs', desc: 'Money you pay out (loan payments, deposits you make) is negative; money you receive (loan proceeds, withdrawals) is positive.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="fin-solve" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Solve For
                  </label>
                  <Select value={solveFor} onValueChange={(v) => setSolveFor(v as SolveFor)}>
                    <SelectTrigger id="fin-solve" className="h-11 w-full text-sm" aria-label="Variable to solve for">
                      <SelectValue placeholder="Select variable" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="N">N — Number of periods</SelectItem>
                      <SelectItem value="I">I% — Interest rate</SelectItem>
                      <SelectItem value="PV">PV — Present value</SelectItem>
                      <SelectItem value="PMT">PMT — Payment</SelectItem>
                      <SelectItem value="FV">FV — Future value</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label htmlFor="fin-ppy" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Periods per Year
                  </label>
                  <Select value={String(ppy)} onValueChange={(v) => setPpy(Number(v))}>
                    <SelectTrigger id="fin-ppy" className="h-11 w-full text-sm" aria-label="Periods per year">
                      <SelectValue placeholder="Select frequency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="12">Monthly (12)</SelectItem>
                      <SelectItem value="4">Quarterly (4)</SelectItem>
                      <SelectItem value="1">Annually (1)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Five TVM inputs — solved one is disabled */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="fin-n" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    N — Periods {solveFor === 'N' && <span className="text-signal">(solving)</span>}
                  </label>
                  <NumberInput
                    id="fin-n"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={1}
                    disabled={solveFor === 'N'}
                    value={displayValue('N') || ''}
                    onChange={(e) => setNPeriods(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="h-11 text-sm disabled:opacity-60"
                    placeholder="60"
                  />
                </div>
                <div>
                  <label htmlFor="fin-i" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    I% — Annual Rate {solveFor === 'I' && <span className="text-signal">(solving)</span>}
                  </label>
                  <NumberInput
                    id="fin-i"
                    type="number"
                    inputMode="decimal"
                    step={0.25}
                    disabled={solveFor === 'I'}
                    value={displayValue('I') || ''}
                    onChange={(e) => setAnnualI(parseFloat(e.target.value) || 0)}
                    className="h-11 text-sm disabled:opacity-60"
                    placeholder="6"
                  />
                </div>
                <div>
                  <label htmlFor="fin-pv" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    PV — Present Value ($) {solveFor === 'PV' && <span className="text-signal">(solving)</span>}
                  </label>
                  <NumberInput
                    id="fin-pv"
                    type="number"
                    inputMode="decimal"
                    step={500}
                    disabled={solveFor === 'PV'}
                    value={displayValue('PV') || ''}
                    onChange={(e) => setPv(parseFloat(e.target.value) || 0)}
                    className="h-11 text-sm disabled:opacity-60"
                    placeholder="20000"
                  />
                </div>
                <div>
                  <label htmlFor="fin-pmt" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    PMT — Payment ($) {solveFor === 'PMT' && <span className="text-signal">(solving)</span>}
                  </label>
                  <NumberInput
                    id="fin-pmt"
                    type="number"
                    inputMode="decimal"
                    step={50}
                    disabled={solveFor === 'PMT'}
                    value={displayValue('PMT') || ''}
                    onChange={(e) => setPmt(parseFloat(e.target.value) || 0)}
                    className="h-11 text-sm disabled:opacity-60"
                    placeholder="-400"
                  />
                </div>
                <div>
                  <label htmlFor="fin-fv" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    FV — Future Value ($) {solveFor === 'FV' && <span className="text-signal">(solving)</span>}
                  </label>
                  <NumberInput
                    id="fin-fv"
                    type="number"
                    inputMode="decimal"
                    step={500}
                    disabled={solveFor === 'FV'}
                    value={displayValue('FV') || ''}
                    onChange={(e) => setFv(parseFloat(e.target.value) || 0)}
                    className="h-11 text-sm disabled:opacity-60"
                    placeholder="0"
                  />
                </div>
                <div className="flex items-end">
                  <p className="w-full rounded-lg border border-border/40 bg-muted/30 px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
                    <span className="font-bold text-foreground">Sign convention:</span> money you pay out is negative — a loan you repay is PMT &lt; 0.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-border pt-4">
                {!calc.iValid ? (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-500" role="status">
                    The periodic rate fell below −100% (rate ÷ periods) — the equation has no meaning there. Raise the annual rate or the periods per year.
                  </div>
                ) : calc.solved === null ? (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-500" role="status">
                    {solveFor === 'N' ? (
                      <>
                        <span className="font-bold">No solution within 1,200 periods.</span> The balance never reaches the target — try a larger payment
                        (more negative), a smaller FV draw, or a higher rate.
                      </>
                    ) : solveFor === 'I' ? (
                      <>
                        <span className="font-bold">No rate solves this equation.</span> The balance never crosses zero anywhere between −99% and 500% per
                        period — check that PV, PMT, and FV are not all pulling in the same direction.
                      </>
                    ) : (
                      <>
                        <span className="font-bold">Cannot solve this combination.</span> Verify N is above zero and the other four values are entered —
                        the equation needs a resolvable balance for the unknown.
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">
                        Solved {solveFor === 'N' ? 'N — Number of Periods' : solveFor === 'I' ? 'I% — Annual Rate' : solveFor === 'PV' ? 'PV — Present Value' : solveFor === 'PMT' ? 'PMT — Payment' : 'FV — Future Value'}
                      </div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{solvedBig()}</div>
                      <div className="text-[9px] text-muted-foreground/70">
                        {solveFor === 'I'
                          ? `${fmtPct(calc.i * 100, 4)} per period (÷${ppy})`
                          : solveFor === 'N'
                            ? `${ppy} periods per year`
                            : `end-of-period payments, ÷${ppy} periods/yr`}
                      </div>
                    </div>

                    {/* All five values in a stat grid */}
                    <div className="grid grid-cols-5 gap-2">
                      <div className={`rounded-lg border px-2 py-2 text-center ${solveFor === 'N' ? 'border-signal/50 bg-signal/10' : 'border-border/40 bg-muted/30'}`}>
                        <div className="text-[8px] font-semibold text-muted-foreground uppercase tracking-wider">N</div>
                        <div className="mt-0.5 text-[13px] font-bold tabular-nums text-foreground">{fmtNum(displayValue('N'))}</div>
                      </div>
                      <div className={`rounded-lg border px-2 py-2 text-center ${solveFor === 'I' ? 'border-signal/50 bg-signal/10' : 'border-border/40 bg-muted/30'}`}>
                        <div className="text-[8px] font-semibold text-muted-foreground uppercase tracking-wider">I%</div>
                        <div className="mt-0.5 text-[13px] font-bold tabular-nums text-foreground">{fmtNum(displayValue('I'))}</div>
                      </div>
                      <div className={`rounded-lg border px-2 py-2 text-center ${solveFor === 'PV' ? 'border-signal/50 bg-signal/10' : 'border-border/40 bg-muted/30'}`}>
                        <div className="text-[8px] font-semibold text-muted-foreground uppercase tracking-wider">PV</div>
                        <div className="mt-0.5 text-[13px] font-bold tabular-nums text-foreground">{fmtNum(displayValue('PV'), 0)}</div>
                      </div>
                      <div className={`rounded-lg border px-2 py-2 text-center ${solveFor === 'PMT' ? 'border-signal/50 bg-signal/10' : 'border-border/40 bg-muted/30'}`}>
                        <div className="text-[8px] font-semibold text-muted-foreground uppercase tracking-wider">PMT</div>
                        <div className="mt-0.5 text-[13px] font-bold tabular-nums text-foreground">{fmtNum(displayValue('PMT'), 0)}</div>
                      </div>
                      <div className={`rounded-lg border px-2 py-2 text-center ${solveFor === 'FV' ? 'border-signal/50 bg-signal/10' : 'border-border/40 bg-muted/30'}`}>
                        <div className="text-[8px] font-semibold text-muted-foreground uppercase tracking-wider">FV</div>
                        <div className="mt-0.5 text-[13px] font-bold tabular-nums text-foreground">{fmtNum(displayValue('FV'), 0)}</div>
                      </div>
                    </div>

                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      With {fmtNum(displayValue('N'))} periods at {fmtNum(annualI)}% (÷{ppy}), a {fmtMoney(displayValue('PV'))} balance and{' '}
                      {fmtMoney(displayValue('PMT'))} payments resolve to{' '}
                      <span className="font-bold text-signal">{solvedBig()}</span>{' '}
                      {solveFor === 'FV' ? 'of future value.' : 'for the solved variable.'}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={`Bar chart of PV growth components: initial balance grown to ${fmtMoney(calc.pvGrown)}, payment stream grown to ${fmtMoney(calc.pmtGrown)}, ending value ${fmtMoney(calc.endFv)}`}
                rows={[
                  { label: 'PV Grown', value: calc.pvGrown, formatted: fmtMoney(calc.pvGrown), color: CHART_INK },
                  { label: 'Payments Grown', value: calc.pmtGrown, formatted: fmtMoney(calc.pmtGrown), color: CHART_MUTED },
                  { label: 'Ending FV', value: calc.endFv, formatted: fmtMoney(calc.endFv), color: CHART_SIGNAL },
                ]}
              />
            </div>
            <div className="mt-4 space-y-2 border-t border-border pt-3 text-[11px] leading-relaxed text-muted-foreground">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em]">The Equation</p>
              <p className="rounded-lg border border-border/40 bg-muted/30 px-3 py-2 text-center font-mono text-[11px] text-foreground">
                PV(1+i)<sup>N</sup> + PMT·((1+i)<sup>N</sup>−1)/i + FV = 0
              </p>
              <p className="text-center">
                Payments arrive at the end of each period. PV grown minus the payments stream must land exactly on −FV — that is what &ldquo;solve&rdquo; balances.
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
