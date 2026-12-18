'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Repeat, Coins, Receipt, Percent } from '@/components/shared/sprite-icons';
import { presentValueAnnuity, amortizationPayment } from '@/lib/finance-math';

/**
 * Annuity Calculator — fixed ordinary annuity, both directions.
 *
 * Present Value of Payments:  PV  = PMT × (1 − (1+i)^−n) / i   (presentValueAnnuity)
 * Payout From Lump Sum:       PMT = P·i / (1 − (1+i)^−n)       (amortizationPayment, n months)
 *
 * Defaults: $1,000/mo for 15y @ 5% → PV $126,455; $200,000 for 20y @ 5%
 * → $1,319.91/mo. 100% browser-based, no network.
 */

type Mode = 'pv' | 'payout';

function fmtUSD(n: number, decimals = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: decimals, maximumFractionDigits: decimals,
  }).format(n);
}

function fmtPct(n: number, decimals = 1): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${n.toFixed(decimals)}%`;
}

interface Props { faqs: { q: string; a: string }[] }

export default function AnnuityCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<Mode>('pv');
  // Present-value mode
  const [pvPayment, setPvPayment] = useState(1000);
  const [pvRate, setPvRate] = useState(5);
  const [pvYears, setPvYears] = useState(15);
  // Payout mode
  const [principal, setPrincipal] = useState(200000);
  const [poRate, setPoRate] = useState(5);
  const [poYears, setPoYears] = useState(20);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    if (mode === 'pv') {
      const yrs = Math.floor(pvYears);
      if (!isFinite(yrs) || yrs < 1 || yrs > 60 || !(pvPayment > 0)) return null;
      const n = yrs * 12;
      const pv = presentValueAnnuity(pvPayment, Math.max(0, pvRate), yrs, 12);
      return {
        primary: pv,
        primaryLabel: 'Present Value Today',
        primarySub: `worth of ${fmtUSD(pvPayment, 2)}/mo for ${yrs} years at ${fmtPct(pvRate)}`,
        total: pvPayment * n,
        perPeriodLabel: 'Monthly Payment',
        perPeriod: pvPayment,
        n,
        rate: pvRate,
        nominal: pvPayment * n,
        pv,
        principal,
        yrs,
      };
    }
    const yrs = Math.floor(poYears);
    if (!isFinite(yrs) || yrs < 1 || yrs > 60 || !(principal > 0)) return null;
    const n = yrs * 12;
    const pmt = amortizationPayment(principal, Math.max(0, poRate), n, 12);
    if (!(pmt > 0)) return null;
    return {
      primary: pmt,
      primaryLabel: 'Monthly Payout',
      primarySub: `from ${fmtUSD(principal, 0)} over ${yrs} years at ${fmtPct(poRate)}`,
      total: pmt * n,
      perPeriodLabel: 'Lump Sum Today',
      perPeriod: principal,
      n,
      rate: poRate,
      nominal: pmt * n,
      pv: principal,
      principal,
      yrs,
    };
  }, [mode, pvPayment, pvRate, pvYears, principal, poRate, poYears]);

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Annuity Calculator"
      seoTitle="Annuity Calculator"
      seoDescription="Compute a fixed annuity's present value from its payments, or the periodic payout a lump sum generates over a term."
      icon={Repeat}
      statusNote="100% on-device"
      tagline="Two-way fixed ordinary annuity math: discount a payment stream to today, or amortize a lump sum into level payouts."
      features={[
        { icon: Repeat, title: 'Both Directions', desc: 'Switch between discounting a payment stream to present value ($1,000/mo for 15y at 5% = $126,455) and amortizing a lump sum into payouts.' },
        { icon: Coins, title: 'Exact Textbook Formulas', desc: 'PV = PMT × (1 − (1+i)^−n)/i and the fully-amortizing payment M = P·i/(1 − (1+i)^−n) — the same equations insurers and lenders use.' },
        { icon: Receipt, title: 'Total Received + Gap', desc: 'Every mode shows the nominal total you collect versus the lump-sum value, so you can see what the discount rate costs or earns you.' },
        { icon: Percent, title: 'Rate Sensitivity Live', desc: 'Nudge the discount rate a point and watch present value or payout move instantly — no recalculate button, results are always current.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Repeat, title: '1. Pick the Direction', desc: 'Choose "Present Value of Payments" to discount a stream you receive, or "Payout From Lump Sum" to amortize money you already have.' },
        { icon: Coins, title: '2. Enter Amount + Term', desc: 'Type the monthly payment or lump-sum balance, the credited/discount rate, and the number of years (payments are monthly, at period end).' },
        { icon: Receipt, title: '3. Read the Result', desc: 'The headline value, total received, and payment count update live — compare the two totals to judge any annuity offer.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div>
                <label htmlFor="ac-mode" className={labelCls}>Calculation Mode</label>
                <Select value={mode} onValueChange={(v) => setMode(v as Mode)}>
                  <SelectTrigger id="ac-mode" aria-label="Calculation mode" className="h-11 w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pv">Present Value of Payments</SelectItem>
                    <SelectItem value="payout">Payout From Lump Sum</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {mode === 'pv' ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="ac-pmt" className={labelCls}>Payment ($/mo)</label>
                    <NumberInput id="ac-pmt" type="number" inputMode="numeric" min={0} className="h-11 text-sm" value={pvPayment || ''} onChange={(e) => setPvPayment(parseNum(e.target.value))} placeholder="1000" />
                  </div>
                  <div>
                    <label htmlFor="ac-pvrate" className={labelCls}>Discount Rate (%)</label>
                    <NumberInput id="ac-pvrate" type="number" inputMode="decimal" min={0} step="0.1" className="h-11 text-sm" value={pvRate || ''} onChange={(e) => setPvRate(parseNum(e.target.value))} placeholder="5" />
                  </div>
                  <div>
                    <label htmlFor="ac-pvyears" className={labelCls}>Years of Payments</label>
                    <NumberInput id="ac-pvyears" type="number" inputMode="numeric" min={1} max={60} className="h-11 text-sm" value={pvYears || ''} onChange={(e) => setPvYears(parseNum(e.target.value))} placeholder="15" />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="ac-principal" className={labelCls}>Lump Sum ($)</label>
                    <NumberInput id="ac-principal" type="number" inputMode="numeric" min={0} className="h-11 text-sm" value={principal || ''} onChange={(e) => setPrincipal(parseNum(e.target.value))} placeholder="200000" />
                  </div>
                  <div>
                    <label htmlFor="ac-porate" className={labelCls}>Credited Rate (%)</label>
                    <NumberInput id="ac-porate" type="number" inputMode="decimal" min={0} step="0.1" className="h-11 text-sm" value={poRate || ''} onChange={(e) => setPoRate(parseNum(e.target.value))} placeholder="5" />
                  </div>
                  <div>
                    <label htmlFor="ac-poyears" className={labelCls}>Years of Payouts</label>
                    <NumberInput id="ac-poyears" type="number" inputMode="numeric" min={1} max={60} className="h-11 text-sm" value={poYears || ''} onChange={(e) => setPoYears(parseNum(e.target.value))} placeholder="20" />
                  </div>
                </div>
              )}

              {calc ? (
                <>
                  {/* Primary result */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">{calc.primaryLabel}</div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none tabular-nums">{fmtUSD(calc.primary)}</div>
                    <div className="text-[11px] text-muted-foreground mt-2">{calc.primarySub}</div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Total Received</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.total)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">{calc.perPeriodLabel}</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.perPeriod)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Number of Payments</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.n.toLocaleString()}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Rate Applied</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtPct(calc.rate)}</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  {mode === 'pv' ? (
                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      Receiving <span className="font-bold text-foreground">{fmtUSD(pvPayment, 2)}/mo</span> for{' '}
                      <span className="font-bold text-foreground">{Math.floor(pvYears)} years</span> totals{' '}
                      <span className="font-bold text-foreground">{fmtUSD(calc.total)}</span> — worth{' '}
                      <span className="font-bold text-signal">{fmtUSD(calc.pv)}</span> in today's dollars at a {fmtPct(pvRate)} discount rate.
                    </p>
                  ) : (
                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      A <span className="font-bold text-foreground">{fmtUSD(principal, 0)}</span> lump sum pays{' '}
                      <span className="font-bold text-signal">{fmtUSD(calc.primary)}</span>/mo for{' '}
                      <span className="font-bold text-foreground">{Math.floor(poYears)} years</span> —{' '}
                      <span className="font-bold text-foreground">{fmtUSD(calc.total)}</span> in total, of which{' '}
                      <span className="font-bold text-foreground">{fmtUSD(calc.total - principal)}</span> is credited earnings.
                    </p>
                  )}
                </>
              ) : (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">
                    {mode === 'pv' ? 'Enter a positive payment and 1-60 years to value the stream.' : 'Enter a positive lump sum and 1-60 years to compute a payout.'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — live bars */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {calc ? (
                mode === 'pv' ? (
                  <CompareBars
                    ariaLabel={`Present value ${fmtUSD(calc.pv)} versus total nominal payments ${fmtUSD(calc.total)}`}
                    rows={[
                      { label: 'Present Value (Today)', value: calc.pv, formatted: fmtUSD(calc.pv), color: CHART_SIGNAL },
                      { label: 'Total Payments (Nominal)', value: calc.total, formatted: fmtUSD(calc.total), color: CHART_PRIMARY },
                    ]}
                  />
                ) : (
                  <CompareBars
                    ariaLabel={`Lump sum ${fmtUSD(calc.principal)} versus total payouts ${fmtUSD(calc.total)}`}
                    rows={[
                      { label: 'Lump Sum (Today)', value: calc.principal, formatted: fmtUSD(calc.principal), color: CHART_SIGNAL },
                      { label: 'Total Payouts (Nominal)', value: calc.total, formatted: fmtUSD(calc.total), color: CHART_PRIMARY },
                    ]}
                  />
                )
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter valid inputs to compare lump-sum value against total payments.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — bars contrast today's value with the nominal total you collect over the full term.
            </p>
          </div>
        </div>
      }
    />
  );
}
