'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { PiggyBank, Home, Percent, CalendarDays } from '@/components/shared/sprite-icons';

/**
 * Down Payment Calculator — savings timeline to a target down payment.
 *
 * target   = price × target% / 100
 * gap      = max(0, target − alreadySaved)
 * months   = iterate balance = balance × (1 + mRate) + monthlySaving
 *            where mRate = (1 + APY)^(1/12) − 1 (the exact monthly rate implied
 *            by the entered APY, so a 4% APY compounds to exactly 4%/yr)
 *            until balance ≥ target (cap 600 months)
 * pmi      = if target% < 20: loan × (PMI% / 100) / 12  (loan = price × (1 − %))
 */

interface Props { faqs: { q: string; a: string }[] }

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(n);
}

function fmtMonths(m: number): string {
  if (!isFinite(m) || m < 0) return '—';
  if (m === 0) return 'Goal reached';
  const y = Math.floor(m / 12);
  const mo = m % 12;
  if (y === 0) return `${mo} mo`;
  return mo === 0 ? `${y} yr` : `${y} yr ${mo} mo`;
}

const HOW_IT_WORKS = [
  { icon: Home, title: '1. Set Price & Target Percent', desc: 'Enter the home price and pick a down payment percent — 3/5/10/15/20% presets cover the common loan programs.' },
  { icon: PiggyBank, title: '2. Add Your Savings Plan', desc: 'Enter what you have saved already, what you can add each month, and the APY your account actually pays.' },
  { icon: CalendarDays, title: '3. Read the Timeline', desc: 'See the target, the remaining gap, the exact month count to the goal, and the PMI bill you would pay below 20% down.' },
];

export default function DownPaymentCalculatorClient({ faqs }: Props) {
  const [price, setPrice] = useState<number>(400000);
  const [pct, setPct] = useState<number>(20);
  const [saved, setSaved] = useState<number>(25000);
  const [monthly, setMonthly] = useState<number>(800);
  const [apy, setApy] = useState<number>(4.0);
  const [pmiRate, setPmiRate] = useState<number>(0.8);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    if (price <= 0 || pct <= 0) return null;
    const target = price * (pct / 100);
    const gap = Math.max(0, target - saved);
    // Iterative monthly solve: interest posts on the opening balance, then the
    // contribution lands; cap at 600 months (50 years) so it always terminates.
    // The input is an APY (effective annual yield) — convert it to the exact
    // monthly rate (1+APY)^(1/12) − 1 so yearly growth equals the entered APY
    // exactly. Using APY/12 would over-credit interest (a nominal-APR habit).
    const iM = Math.pow(1 + apy / 100, 1 / 12) - 1;
    let balance = saved;
    let months: number | null = null;
    let capHit = false;
    if (balance >= target) {
      months = 0;
    } else if (iM === 0 && monthly <= 0) {
      months = null; // unreachable
    } else {
      for (let m = 1; m <= 600; m++) {
        balance = balance * (1 + iM) + monthly;
        if (balance >= target) { months = m; break; }
      }
      if (months === null) capHit = true; // reachable but slower than 50 years
    }
    const pmiActive = pct < 20;
    const loan = price * (1 - pct / 100);
    const pmiMonthly = pmiActive ? loan * (pmiRate / 100) / 12 : 0;
    return { target, gap, months, capHit, pmiActive, loan, pmiMonthly, pct };
  }, [price, pct, saved, monthly, apy, pmiRate]);

  const presets = [3, 5, 10, 15, 20];

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Down Payment Calculator"
      seoTitle="Down Payment Calculator"
      seoDescription="Calculates the down payment needed for any home price, the remaining gap from your savings, the month-by-month timeline at your APY, and monthly PMI below 20% down."
      icon={PiggyBank}
      statusNote="100% on-device"
      tagline="From today's balance to closing day — target, gap, timeline, and the PMI you are avoiding."
      features={[
        { icon: Percent, title: 'Loan-Program Presets', desc: 'One tap for 3/5/10/15/20% targets — compare the conventional minimum, FHA 3.5% territory, and the 20% no-PMI benchmark instantly.' },
        { icon: CalendarDays, title: 'Month-Exact Timeline', desc: 'Simulates interest posting monthly on your balance before each contribution lands, so the finish date reflects how savings accounts actually work.' },
        { icon: Percent, title: 'Automatic PMI Warning', desc: 'Below 20% down the tool prices mortgage insurance at your entered rate (default 0.8%/yr) on the resulting loan amount — the hidden monthly cost of a small down payment.' },
        { icon: PiggyBank, title: 'Gap vs. Saved View', desc: 'A live bar comparison of what is already banked against what is still needed, so you always know the real distance to closing.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="dp-price" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Home Price ($)</label>
                  <NumberInput id="dp-price" type="number" inputMode="decimal" min={0} value={price || ''} onChange={(e) => setPrice(parseNum(e.target.value))} className="h-11 text-sm" placeholder="400000" />
                </div>
                <div>
                  <label htmlFor="dp-saved" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Already Saved ($)</label>
                  <NumberInput id="dp-saved" type="number" inputMode="decimal" min={0} value={saved || ''} onChange={(e) => setSaved(Math.max(0, parseNum(e.target.value)))} className="h-11 text-sm" placeholder="25000" />
                </div>
                <div>
                  <label htmlFor="dp-monthly" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Monthly Saving ($)</label>
                  <NumberInput id="dp-monthly" type="number" inputMode="decimal" min={0} value={monthly || ''} onChange={(e) => setMonthly(Math.max(0, parseNum(e.target.value)))} className="h-11 text-sm" placeholder="800" />
                </div>
                <div>
                  <label htmlFor="dp-apy" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Savings APY (%)</label>
                  <NumberInput id="dp-apy" type="number" inputMode="decimal" min={0} step="0.1" value={apy || ''} onChange={(e) => setApy(Math.max(0, parseNum(e.target.value)))} className="h-11 text-sm" placeholder="4.0" />
                </div>
              </div>

              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5">Target Down Payment</div>
                <div className="grid grid-cols-5 gap-2">
                  {presets.map((p) => (
                    <Button key={p} type="button" variant={pct === p ? 'default' : 'secondary'} className="h-9 text-xs font-semibold" onClick={() => setPct(p)}>{p}%</Button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="dp-pmi" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">PMI Rate (%/yr, applies under 20% down)</label>
                <NumberInput id="dp-pmi" type="number" inputMode="decimal" min={0} step="0.1" value={pmiRate || ''} onChange={(e) => setPmiRate(Math.max(0, parseNum(e.target.value)))} className="h-11 text-sm" placeholder="0.8" />
              </div>

              {!calc && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Home className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter a home price and a target percent to start the plan.</p>
                </div>
              )}

              {calc && (
                <>
                  {/* Primary display */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Time to {fmtUSD(calc.target)} ({calc.pct}% of price)</div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none tabular-nums">
                      {calc.months === null ? '—' : fmtMonths(calc.months)}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-1.5">
                      {calc.months === null
                        ? (calc.capHit
                            ? 'not reached within 50 years at this pace — raise the monthly saving or the APY'
                            : 'unreachable with $0 monthly saving and 0% APY — increase either input')
                        : calc.months === 0
                          ? 'you have the target banked already'
                          : `${calc.months} monthly deposits of ${fmtUSD(monthly)}`}
                    </div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Target Down Payment</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.target)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Gap Remaining</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.gap)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Loan at Closing</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.loan)}</div>
                    </div>
                    <div className={`rounded-lg border px-3 py-3 ${calc.pmiActive ? 'border-red-500/30 bg-red-500/10' : 'border-border/40 bg-muted/30'}`}>
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">PMI Monthly</div>
                      <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold tabular-nums ${calc.pmiActive ? 'text-red-500' : 'text-foreground'}`}>
                        {calc.pmiActive ? fmtUSD(calc.pmiMonthly) : '$0'}
                      </div>
                      <div className="text-[9px] text-muted-foreground/70">{calc.pmiActive ? `until 20% equity (${pmiRate}%/yr)` : 'no PMI at 20% down'}</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {calc.pmiActive
                      ? <>At <span className="font-bold text-foreground">{calc.pct}%</span> down you will also pay about <span className="font-bold text-red-500">{fmtUSD(calc.pmiMonthly)}/mo in PMI</span> — roughly <span className="font-bold text-foreground">{fmtUSD(calc.pmiMonthly * 12 * Math.max(0, (calc.months ?? 0)))} over your saving period</span>. Stretching to 20% usually pays for itself.</>
                      : <>At <span className="font-bold text-foreground">{calc.pct}%</span> down you avoid PMI entirely — the strongest lever this plan has besides the rate itself.</>}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live comparison bars */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {calc ? (
                <CompareBars
                  ariaLabel={`Comparison of savings already banked (${fmtUSD(saved)}) against the down payment gap still needed (${fmtUSD(calc.gap)}) toward a ${fmtUSD(calc.target)} target`}
                  rows={[
                    { label: 'Already Saved', value: Math.max(0, saved), formatted: fmtUSD(Math.max(0, saved)), color: CHART_INK },
                    { label: 'Still Needed', value: calc.gap, formatted: fmtUSD(calc.gap), color: CHART_SIGNAL },
                  ]}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter a price and target percent to see saved vs. remaining.</p>
              )}
              {calc && calc.months !== null && (
                <p className="mt-6 text-center text-[11px] leading-relaxed text-muted-foreground">
                  Target {fmtUSD(calc.target)} = {calc.pct}% of {fmtUSD(price)} · interest at {apy}% APY adds about{' '}
                  <span className="font-bold text-foreground">{fmtUSD(Math.max(0, calc.target - saved - monthly * calc.months))}</span> over the timeline.
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — bars split the target between what is banked and what is still needed.
            </p>
          </div>
        </div>
      }
    />
  );
}
