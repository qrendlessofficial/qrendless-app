'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, DonutChart, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { fmtMoney } from '@/lib/finance-math';
import { ClipboardList, Receipt, Percent, CalendarDays } from '@/components/shared/sprite-icons';

/**
 * Lease Calculator — level payment for an asset with an end-of-term residual.
 *
 * residual$      = value × residual%
 * pvResidual     = residual$ / (1+i)^n                (i = rate/ppy, n = years×ppy)
 * payment        = (value − pvResidual) × i / (1 − (1+i)^−n)
 * depreciation   = (value − pvResidual) / n  per payment
 * interest       = payment − depreciation    per payment
 * total paid     = payment×n + residual$  (buyout)  |  payment×n  (full payout)
 *
 * 100% browser-based — no server, no storage.
 */

interface Props { faqs: { q: string; a: string }[] }

const PPY_OPTIONS = [
  { value: '12', label: 'Monthly (12/yr)', n: 12 },
  { value: '4', label: 'Quarterly (4/yr)', n: 4 },
  { value: '2', label: 'Semiannual (2/yr)', n: 2 },
  { value: '1', label: 'Annual (1/yr)', n: 1 },
];

export default function LeaseCalculatorClient({ faqs }: Props) {
  const [value, setValue] = useState<number>(60000);
  const [residualPct, setResidualPct] = useState<number>(30);
  const [rate, setRate] = useState<number>(7.0);
  const [years, setYears] = useState<number>(5);
  const [ppy, setPpy] = useState<string>('12');
  const [payout, setPayout] = useState<string>('residual');

  const parse = (s: string): number => {
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const result = useMemo(() => {
    const V = value;
    const res = residualPct / 100;
    const yrs = Math.floor(years);
    const ppyN = (PPY_OPTIONS.find((o) => o.value === ppy) ?? PPY_OPTIONS[0]).n;
    const i = rate / 100 / ppyN;
    const n = yrs * ppyN;
    if (!(V > 0) || residualPct < 0 || residualPct > 100 || rate < 0 || n < 1 || yrs > 50 || !isFinite(V + residualPct + rate + yrs)) return null;

    const residualDollars = V * res;
    const pvResidual = residualDollars / Math.pow(1 + i, n);
    const financed = V - pvResidual; // the value actually consumed during the term

    const payment = i === 0 ? financed / n : (financed * i) / (1 - Math.pow(1 + i, -n));
    const depPerPayment = financed / n;
    const intPerPayment = payment - depPerPayment;

    const paymentsTotal = payment * n;
    const totalPaid = payout === 'full' ? paymentsTotal : paymentsTotal + residualDollars;
    const financeCharge = paymentsTotal - financed;
    const totalVsFace = totalPaid / V;

    return { V, residualDollars, pvResidual, financed, payment, depPerPayment, intPerPayment, paymentsTotal, totalPaid, financeCharge, totalVsFace, n, yrs, ppyN, payout, valid: isFinite(payment) && payment > 0 };
  }, [value, residualPct, rate, years, ppy, payout]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Lease Calculator"
      seoTitle="Lease Calculator"
      seoDescription="Equipment and asset lease payments from value, residual %, rate, and term — with the depreciation/interest split per payment and the total cost of leasing."
      icon={ClipboardList}
      statusNote="100% on-device"
      tagline="Level lease payments for equipment or vehicles — and what you really pay once the residual is settled."
      features={[
        { icon: ClipboardList, title: 'Residual-Based Payments', desc: 'Discounts the end-of-term residual ($18,000 on a 30% residual of $60,000) back to today, then amortizes only the value you consume — the way real lessors build quotes.' },
        { icon: Receipt, title: 'Depreciation vs Interest Split', desc: 'Every payment is broken into $788.38 of asset consumption and $148.27 of financing cost on the defaults — check any quote\u2019s money factor against it.' },
        { icon: Percent, title: 'Buyout or Full Payout', desc: 'Toggle between paying the residual at the end (total cost of ownership through the lease) and a finance-lease structure where payments alone recover the full value.' },
        { icon: CalendarDays, title: 'Any Payment Cadence', desc: 'Monthly, quarterly, semiannual, or annual payments across terms up to 50 years — heavy machinery and vehicle schedules both fit the same math.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: ClipboardList, title: '1. Enter the Asset Value', desc: 'The capitalized cost of the equipment or vehicle being leased, e.g. $60,000.' },
        { icon: Percent, title: '2. Set Residual, Rate, and Term', desc: 'Residual % is the asset\u2019s worth at lease end; the rate is the lease\u2019s annual financing rate; pick the payment frequency.' },
        { icon: Receipt, title: '3. Compare Totals', desc: 'Read the level payment and its depreciation/interest split, then toggle the payout option to see the buyout versus full-payout total cost.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label htmlFor="lc-value" className={labelCls}>Asset Value ($)</label>
                  <NumberInput id="lc-value" type="number" inputMode="decimal" min={0} step="1000" value={value || ''} onChange={(e) => setValue(parse(e.target.value))} className={inputCls} placeholder="60000" />
                </div>
                <div>
                  <label htmlFor="lc-residual" className={labelCls}>Residual Value (%)</label>
                  <NumberInput id="lc-residual" type="number" inputMode="decimal" min={0} max={100} step="1" value={residualPct || ''} onChange={(e) => setResidualPct(parse(e.target.value))} className={inputCls} placeholder="30" />
                </div>
                <div>
                  <label htmlFor="lc-rate" className={labelCls}>Annual Rate (%)</label>
                  <NumberInput id="lc-rate" type="number" inputMode="decimal" min={0} step="0.25" value={rate || ''} onChange={(e) => setRate(parse(e.target.value))} className={inputCls} placeholder="7.0" />
                </div>
                <div>
                  <label htmlFor="lc-years" className={labelCls}>Term (years)</label>
                  <NumberInput id="lc-years" type="number" inputMode="numeric" min={1} step="1" value={years || ''} onChange={(e) => setYears(parse(e.target.value))} className={inputCls} placeholder="5" />
                </div>
                <div>
                  <label htmlFor="lc-ppy" className={labelCls}>Payments / Year</label>
                  <Select value={ppy} onValueChange={setPpy}>
                    <SelectTrigger id="lc-ppy" aria-label="Payments per year" className="w-full h-11 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PPY_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2">
                  <label htmlFor="lc-payout" className={labelCls}>Payout Structure</label>
                  <Select value={payout} onValueChange={setPayout}>
                    <SelectTrigger id="lc-payout" aria-label="Payout structure" className="w-full h-11 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="residual">Residual paid at end (buyout / operating lease)</SelectItem>
                      <SelectItem value="full">Full payout — payments recover entire value (finance lease)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Invalid state */}
              {(!result || (result && !result.valid)) && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Enter a positive asset value, a residual between 0 and 100%, and a term of at least one payment.</p>
                </div>
              )}

              {/* Results */}
              {result && result.valid && (
                <>
                  {/* Payment — big stat */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                      Payment per Period
                    </div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none tabular-nums">
                      {fmtMoney(result.payment)}
                    </div>
                    <div className="text-[10px] text-muted-foreground font-semibold mt-2">
                      {result.n} payments · {PPY_OPTIONS.find((o) => o.value === ppy)?.label ?? ''}
                    </div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Paid</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMoney(result.totalPaid)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{result.payout === 'full' ? 'payments only' : 'payments + residual'}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Finance Charge</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMoney(result.financeCharge)}</div>
                      <div className="text-[9px] text-muted-foreground/70">interest over the term</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">PV of Residual</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMoney(result.pvResidual)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{fmtMoney(result.residualDollars)} at end</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Implied vs Face</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{(result.totalVsFace * 100).toFixed(1)}%</div>
                      <div className="text-[9px] text-muted-foreground/70">of {fmtMoney(result.V)} value</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Leasing a <span className="font-bold text-foreground">{fmtMoney(result.V)}</span> asset costs{' '}
                    <span className="font-bold text-signal">{fmtMoney(result.totalPaid)}</span> in total —{' '}
                    <span className="font-bold text-foreground">{(result.totalVsFace * 100).toFixed(1)}%</span> of face value — of which{' '}
                    <span className="font-bold text-foreground">{fmtMoney(result.financeCharge)}</span> is pure interest on the unpaid balance.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live donut */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {result && result.valid ? (
                <DonutChart
                  ariaLabel={`Donut chart: each payment of ${result.payment.toFixed(2)} dollars splits into ${result.depPerPayment.toFixed(2)} dollars of depreciation and ${result.intPerPayment.toFixed(2)} dollars of interest`}
                  segments={[
                    { label: 'Depreciation', value: Math.max(0, result.depPerPayment), formatted: fmtMoney(Math.max(0, result.depPerPayment)), color: CHART_INK },
                    { label: 'Interest', value: Math.max(0, result.intPerPayment), formatted: fmtMoney(Math.max(0, result.intPerPayment)), color: CHART_SIGNAL },
                  ]}
                  centerLabel="Payment"
                  centerValue={fmtMoney(result.payment)}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter lease terms to see how each payment splits between depreciation and interest.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the ring splits every payment into the asset value you consume and the financing cost on the balance.
            </p>
          </div>
        </div>
      }
    />
  );
}
