'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { ArrowLeftRight, Home, Building2, Scale } from '@/components/shared/sprite-icons';
import { amortizationPayment, amortizationSchedule } from '@/lib/finance-math';

/**
 * Rent vs. Buy Calculator — full-hold net cost comparison.
 *
 * Owning net cost (year N) = down + Σ P&I over stay + tax + maintenance + insurance
 *                            − (home value at N − remaining balance − 7% selling costs)
 * Renting net cost (year N) = down + Σ (P&I + escrow) over stay − investment pot,
 *   where the pot starts at the down payment and receives the monthly gap between the
 *   owner's payment and the growing rent, compounded at the investment return.
 *   (Both formulas reduce to the same footing: whoever recovers more at exit wins.)
 */

interface Props { faqs: { q: string; a: string }[] }

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(n);
}

interface YearRow { year: number; owning: number; renting: number }

const HOW_IT_WORKS = [
  { icon: Home, title: '1. Describe the Purchase', desc: 'Price, down payment percent, rate, term, tax, maintenance, insurance, and expected appreciation — the owner-side inputs.' },
  { icon: Building2, title: '2. Describe the Alternative', desc: 'The rent you would pay, how fast it rises each year, the return your invested savings earn, and how long you plan to stay.' },
  { icon: Scale, title: '3. Compare Net Cost at Exit', desc: 'Both totals are net of what you walk away with — home equity for the buyer, the investment pot for the renter. The table shows the year-by-year crossover.' },
];

export default function RentVsBuyCalculatorClient({ faqs }: Props) {
  const [price, setPrice] = useState<number>(400000);
  const [downPct, setDownPct] = useState<number>(20);
  const [rate, setRate] = useState<number>(6.5);
  const [term, setTerm] = useState<number>(30);
  const [taxPct, setTaxPct] = useState<number>(1.1);
  const [maintPct, setMaintPct] = useState<number>(1.0);
  const [insYr, setInsYr] = useState<number>(1200);
  const [appPct, setAppPct] = useState<number>(3.0);
  const [rent, setRent] = useState<number>(2200);
  const [rentInfPct, setRentInfPct] = useState<number>(3.0);
  const [retPct, setRetPct] = useState<number>(6.0);
  const [years, setYears] = useState<number>(10);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const stay = Math.max(1, Math.floor(years));
    const nMonths = Math.floor(term) * 12;
    if (price <= 0 || nMonths <= 0) return null;

    const down = price * (downPct / 100);
    const loan = Math.max(0, price - down);
    const pi = loan > 0 ? amortizationPayment(loan, rate, nMonths) : 0;
    const sched = loan > 0 ? amortizationSchedule(loan, rate, nMonths) : null;
    const escrowYr = price * (taxPct / 100) + price * (maintPct / 100) + Math.max(0, insYr);
    const ownerMonthly = pi + escrowYr / 12;

    const balanceAt = (month: number): number => {
      if (!sched || sched.rows.length === 0) return 0;
      const idx = Math.min(Math.max(0, month), sched.rows.length) - 1;
      return sched.rows[Math.max(0, idx)]?.balance ?? 0;
    };

    // Renter pot: starts with the down payment, receives the monthly gap
    // (owner payment − current rent), compounded monthly at the investment return.
    const retM = retPct / 100 / 12;
    let pot = down;
    let cumRent = 0;
    const rows: YearRow[] = [];
    for (let m = 1; m <= stay * 12; m++) {
      const rentMonth = rent * Math.pow(1 + rentInfPct / 100, Math.floor((m - 1) / 12));
      cumRent += rentMonth;
      pot = pot * (1 + retM) + (ownerMonthly - rentMonth);
      if (m % 12 === 0) {
        const y = m / 12;
        const monthsPaid = Math.min(y * 12, nMonths);
        const value = price * Math.pow(1 + appPct / 100, y);
        const equity = value - balanceAt(monthsPaid) - 0.07 * value;
        const owning = down + pi * monthsPaid + escrowYr * y - equity;
        const renting = down + ownerMonthly * 12 * y - pot;
        rows.push({ year: y, owning, renting });
      }
    }

    const last = rows[rows.length - 1];
    const breakEvenYear = rows.find((r) => r.owning < r.renting)?.year ?? null;
    return {
      stay, down, loan, pi, ownerMonthly, escrowYr,
      rows, pot, cumRent,
      owning: last.owning, renting: last.renting,
      diff: Math.abs(last.owning - last.renting),
      cheaper: last.owning <= last.renting ? ('owning' as const) : ('renting' as const),
      breakEvenYear,
    };
  }, [price, downPct, rate, term, taxPct, maintPct, insYr, appPct, rent, rentInfPct, retPct, years]);

  const inputCls = 'h-11 text-sm';

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Rent vs. Buy Calculator"
      seoTitle="Rent vs. Buy Calculator"
      seoDescription="Compares the full net cost of buying versus renting over your hold: mortgage, tax, upkeep, and 7% selling costs against rent invested at a market return, with a year-by-year table."
      icon={ArrowLeftRight}
      statusNote="100% on-device"
      tagline="Which side actually costs less over your stay — including what you walk away with."
      features={[
        { icon: ArrowLeftRight, title: 'Net-of-Exit Comparison', desc: 'Both totals subtract what you recover at the end: home equity minus 7% selling costs for the buyer, the full investment pot for the renter. No apples-to-oranges totals.' },
        { icon: Building2, title: 'Renter\'s Opportunity Cost', desc: 'The down payment and every monthly savings gap are compounded at your investment return — the real cost of tying cash up in a house.' },
        { icon: Home, title: 'Year-by-Year Crossover Table', desc: 'See cumulative net cost for both paths at every year of the hold, so you know how long you must stay before buying pulls ahead.' },
        { icon: Scale, title: 'Honest Friction Modeling', desc: 'Amortization is computed month-by-month, rent compounds annually, and selling costs take 7% off the sale — the frictions that decide short holds.' },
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
                  <label htmlFor="rvb-price" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Home Price ($)</label>
                  <NumberInput id="rvb-price" type="number" inputMode="decimal" min={0} value={price || ''} onChange={(e) => setPrice(parseNum(e.target.value))} className={inputCls} placeholder="400000" />
                </div>
                <div>
                  <label htmlFor="rvb-down" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Down Payment (%)</label>
                  <NumberInput id="rvb-down" type="number" inputMode="decimal" min={0} max={100} step="0.5" value={downPct || ''} onChange={(e) => setDownPct(Math.max(0, Math.min(100, parseNum(e.target.value))))} className={inputCls} placeholder="20" />
                </div>
                <div>
                  <label htmlFor="rvb-rate" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Mortgage Rate (%)</label>
                  <NumberInput id="rvb-rate" type="number" inputMode="decimal" min={0} step="0.05" value={rate || ''} onChange={(e) => setRate(parseNum(e.target.value))} className={inputCls} placeholder="6.5" />
                </div>
                <div>
                  <label htmlFor="rvb-term" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Term (Years)</label>
                  <NumberInput id="rvb-term" type="number" inputMode="numeric" min={1} max={40} value={term || ''} onChange={(e) => setTerm(Math.max(1, Math.min(40, Math.floor(parseNum(e.target.value)))))} className={inputCls} placeholder="30" />
                </div>
                <div>
                  <label htmlFor="rvb-tax" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Property Tax (%/yr)</label>
                  <NumberInput id="rvb-tax" type="number" inputMode="decimal" min={0} step="0.05" value={taxPct || ''} onChange={(e) => setTaxPct(parseNum(e.target.value))} className={inputCls} placeholder="1.1" />
                </div>
                <div>
                  <label htmlFor="rvb-maint" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Maintenance (%/yr)</label>
                  <NumberInput id="rvb-maint" type="number" inputMode="decimal" min={0} step="0.1" value={maintPct || ''} onChange={(e) => setMaintPct(parseNum(e.target.value))} className={inputCls} placeholder="1.0" />
                </div>
                <div>
                  <label htmlFor="rvb-ins" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Insurance ($/yr)</label>
                  <NumberInput id="rvb-ins" type="number" inputMode="decimal" min={0} value={insYr || ''} onChange={(e) => setInsYr(parseNum(e.target.value))} className={inputCls} placeholder="1200" />
                </div>
                <div>
                  <label htmlFor="rvb-app" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Appreciation (%/yr)</label>
                  <NumberInput id="rvb-app" type="number" inputMode="decimal" step="0.1" value={appPct || ''} onChange={(e) => setAppPct(parseNum(e.target.value))} className={inputCls} placeholder="3.0" />
                </div>
                <div>
                  <label htmlFor="rvb-rent" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Monthly Rent ($)</label>
                  <NumberInput id="rvb-rent" type="number" inputMode="decimal" min={0} value={rent || ''} onChange={(e) => setRent(Math.max(0, parseNum(e.target.value)))} className={inputCls} placeholder="2200" />
                </div>
                <div>
                  <label htmlFor="rvb-rentinf" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Rent Inflation (%/yr)</label>
                  <NumberInput id="rvb-rentinf" type="number" inputMode="decimal" step="0.1" value={rentInfPct || ''} onChange={(e) => setRentInfPct(parseNum(e.target.value))} className={inputCls} placeholder="3.0" />
                </div>
                <div>
                  <label htmlFor="rvb-ret" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Investment Return (%/yr)</label>
                  <NumberInput id="rvb-ret" type="number" inputMode="decimal" step="0.1" value={retPct || ''} onChange={(e) => setRetPct(parseNum(e.target.value))} className={inputCls} placeholder="6.0" />
                </div>
                <div>
                  <label htmlFor="rvb-years" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Stay (Years)</label>
                  <NumberInput id="rvb-years" type="number" inputMode="numeric" min={1} max={30} value={years || ''} onChange={(e) => setYears(Math.max(1, Math.min(30, Math.floor(parseNum(e.target.value)))))} className={inputCls} placeholder="10" />
                </div>
              </div>

              {!calc && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <ArrowLeftRight className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter a home price, rent, and stay length to run the comparison.</p>
                </div>
              )}

              {calc && (
                <>
                  {/* Verdict display */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Cheaper over {calc.stay} years</div>
                    <div className="text-2xl sm:text-3xl font-bold font-mono text-signal leading-tight capitalize">{calc.cheaper}</div>
                    <div className="text-[11px] text-muted-foreground mt-1">
                      by {fmtUSD(calc.diff)} — owning {fmtUSD(calc.owning)} vs renting {fmtUSD(calc.renting)} net cost
                    </div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Monthly P&amp;I</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.pi)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Owner Monthly</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.ownerMonthly)}</div>
                      <div className="text-[9px] text-muted-foreground/70">P&amp;I + tax + maint + ins</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Break-even Year</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{calc.breakEvenYear ?? '—'}</div>
                      <div className="text-[9px] text-muted-foreground/70">{calc.breakEvenYear ? 'buying pulls ahead' : 'renting stays ahead'}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Renter Pot at Exit</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.pot)}</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Both totals are net of exit value — the buyer recovers{' '}
                    <span className="font-bold text-foreground">equity minus 7% selling costs</span>, the renter keeps the{' '}
                    <span className="font-bold text-signal">{fmtUSD(calc.pot)}</span> investment pot. Total rent paid over the stay:{' '}
                    <span className="font-bold text-foreground">{fmtUSD(calc.cumRent)}</span>.
                  </p>

                  {/* Year-by-year table */}
                  <div className="border-t border-border pt-4">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-2">Year-by-Year Net Cost</div>
                    <div className="max-h-96 overflow-y-auto rounded-lg border border-border/40">
                      <Table>
                        <TableHeader className="sticky top-0 bg-card z-10">
                          <TableRow>
                            <TableHead className="h-9 text-[10px] uppercase tracking-wider">Year</TableHead>
                            <TableHead className="h-9 text-[10px] uppercase tracking-wider text-right">Owning</TableHead>
                            <TableHead className="h-9 text-[10px] uppercase tracking-wider text-right">Renting</TableHead>
                            <TableHead className="h-9 text-[10px] uppercase tracking-wider text-right">Advantage</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {calc.rows.map((r) => {
                            const ownWins = r.owning <= r.renting;
                            return (
                              <TableRow key={r.year}>
                                <TableCell className="py-1.5 text-xs font-semibold tabular-nums">{r.year}</TableCell>
                                <TableCell className="py-1.5 text-xs text-right font-mono tabular-nums">{fmtUSD(r.owning)}</TableCell>
                                <TableCell className="py-1.5 text-xs text-right font-mono tabular-nums">{fmtUSD(r.renting)}</TableCell>
                                <TableCell className={`py-1.5 text-xs text-right font-mono font-bold tabular-nums ${ownWins ? 'text-signal' : 'text-foreground'}`}>
                                  {ownWins ? 'Buy ' : 'Rent '}{fmtUSD(Math.abs(r.owning - r.renting))}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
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
                  ariaLabel={`Comparison of net cost at year ${calc.stay}: owning ${fmtUSD(calc.owning)} versus renting ${fmtUSD(calc.renting)}`}
                  rows={[
                    { label: `Owning net cost (yr ${calc.stay})`, value: Math.max(0, calc.owning), formatted: fmtUSD(calc.owning), color: CHART_PRIMARY },
                    { label: `Renting net cost (yr ${calc.stay})`, value: Math.max(0, calc.renting), formatted: fmtUSD(calc.renting), color: CHART_SIGNAL },
                  ]}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter valid inputs to compare the two net-cost totals.</p>
              )}
              {calc && (
                <p className="mt-6 text-center text-[11px] leading-relaxed text-muted-foreground">
                  {calc.cheaper === 'owning'
                    ? <>Buying wins because recovered equity (<span className="font-bold text-foreground">value − balance − 7% selling costs</span>) beats the renter&apos;s pot.</>
                    : <>Renting wins because the invested pot (<span className="font-bold text-foreground">{fmtUSD(calc.pot)}</span>) beats recovered home equity.</>}
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — bars compare the two net-cost totals at your chosen exit year; lower wins.
            </p>
          </div>
        </div>
      }
    />
  );
}
