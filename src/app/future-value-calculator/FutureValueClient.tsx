'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { ArrowUp, TrendingUp, PiggyBank, CalendarDays, Percent } from '@/components/shared/sprite-icons';
import { futureValueLump, futureValueAnnuity } from '@/lib/finance-math';

/**
 * Future Value Calculator — starting balance + periodic contributions.
 *
 *   FV = futureValueLump(pv, rate, years, n) + futureValueAnnuity(pmt, rate, years, n)
 *   i  = annual/100/n (per period),  periods = years × n, end-of-period payments
 *   totalInvested = pv + pmt × ppy × years   (pmt lands once per compounding period)
 *   interestEarned = FV − totalInvested
 *   Yearly rows re-evaluate both formulas at each year boundary.
 */

function fmtUSD(n: number, digits = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
}

interface Props { faqs: { q: string; a: string }[] }

export default function FutureValueClient({ faqs }: Props) {
  const [pv, setPv] = useState<number>(10000);
  const [pmt, setPmt] = useState<number>(200);
  const [rate, setRate] = useState<number>(7);
  const [years, setYears] = useState<number>(10);
  const [ppy, setPpy] = useState<number>(12);

  const calc = useMemo(() => {
    const okInputs =
      isFinite(pv) && pv >= 0 &&
      isFinite(pmt) && pmt >= 0 &&
      isFinite(rate) && 1 + rate / 100 / Math.max(1, ppy) > 0 &&
      isFinite(years) && years > 0 &&
      [12, 4, 1, 365].includes(ppy);
    if (!okInputs) {
      return { ok: false, fv: NaN, invested: NaN, interest: NaN, yearly: [] as { year: number; invested: number; interest: number; balance: number }[] };
    }
    const fv = futureValueLump(pv, rate, years, ppy) + futureValueAnnuity(pmt, rate, years, ppy);
    const invested = pv + pmt * ppy * years;
    const interest = fv - invested;
    const yearly: { year: number; invested: number; interest: number; balance: number }[] = [];
    for (let y = 1; y <= Math.min(Math.ceil(years), 50); y++) {
      const bal = futureValueLump(pv, rate, y, ppy) + futureValueAnnuity(pmt, rate, y, ppy);
      const inv = pv + pmt * ppy * y;
      yearly.push({ year: y, invested: inv, interest: bal - inv, balance: bal });
    }
    return { ok: true, fv, invested, interest, yearly };
  }, [pv, pmt, rate, years, ppy]);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Future Value Calculator"
      seoTitle="Future Value Calculator"
      seoDescription="Project what a starting balance plus regular contributions grows into at any rate and compounding frequency, with interest earned and a year-by-year table."
      icon={ArrowUp}
      statusNote="100% on-device"
      tagline="Where your money lands — starting balance plus every contribution, compounded."
      features={[
        { icon: ArrowUp, title: 'Lump Sum + Contributions', desc: 'Combines both growth engines: your starting balance compounds from day one, and each payment compounds from the period it lands — no shortcuts.' },
        { icon: CalendarDays, title: 'Four Compounding Modes', desc: 'Switch between monthly (12), quarterly (4), annual (1), and daily (365) periods per year to see exactly how frequency changes the finish line.' },
        { icon: PiggyBank, title: 'Principal vs Interest Split', desc: 'Separates what you put in from what the market added — with the defaults, $34,000 invested becomes $54,713, so $20,713 of the finish line is pure growth.' },
        { icon: TrendingUp, title: 'Year-by-Year Table', desc: 'A yearly schedule of invested-to-date, interest-to-date, and balance, so you can see compounding accelerate in the later rows rather than take it on faith.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: PiggyBank, title: '1. Enter Your Money', desc: 'Type the starting balance and the payment you will add each period — both can be zero to isolate just one growth engine.' },
        { icon: Percent, title: '2. Set Rate and Term', desc: 'Enter the annual rate, the horizon in years, and how often interest compounds — monthly is the default for bank and brokerage accounts.' },
        { icon: ArrowUp, title: '3. Watch It Compound', desc: 'Read the future value and interest earned, then scan the yearly table to find the year where interest growth starts outrunning deposits.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="fv-pv" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Starting Amount ($)
                  </label>
                  <NumberInput
                    id="fv-pv"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={500}
                    value={pv || ''}
                    onChange={(e) => setPv(parseFloat(e.target.value) || 0)}
                    className="h-11 text-sm"
                    placeholder="10000"
                  />
                </div>
                <div>
                  <label htmlFor="fv-pmt" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Payment per Period ($)
                  </label>
                  <NumberInput
                    id="fv-pmt"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={25}
                    value={pmt || ''}
                    onChange={(e) => setPmt(parseFloat(e.target.value) || 0)}
                    className="h-11 text-sm"
                    placeholder="200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="fv-rate" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Annual Rate (%)
                  </label>
                  <NumberInput
                    id="fv-rate"
                    type="number"
                    inputMode="decimal"
                    step={0.25}
                    value={rate || ''}
                    onChange={(e) => setRate(parseFloat(e.target.value) || 0)}
                    className="h-11 text-sm"
                    placeholder="7"
                  />
                </div>
                <div>
                  <label htmlFor="fv-years" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Years
                  </label>
                  <NumberInput
                    id="fv-years"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    value={years || ''}
                    onChange={(e) => setYears(Math.max(0, Math.floor(parseFloat(e.target.value) || 0)))}
                    className="h-11 text-sm"
                    placeholder="10"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="fv-ppy" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Compounding Periods per Year
                </label>
                <Select value={String(ppy)} onValueChange={(v) => setPpy(Number(v))}>
                  <SelectTrigger id="fv-ppy" className="h-11 w-full text-sm" aria-label="Compounding periods per year">
                    <SelectValue placeholder="Select frequency" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="365">Daily (365)</SelectItem>
                    <SelectItem value="12">Monthly (12)</SelectItem>
                    <SelectItem value="4">Quarterly (4)</SelectItem>
                    <SelectItem value="1">Annually (1)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  Your payment is applied at the end of each compounding period — {ppy === 12 ? 'monthly, as entered.' : `${ppy === 365 ? 'daily' : ppy === 4 ? 'quarterly' : 'annually'}: a $${pmt} payment lands once per period (${ppy}× per year).`}
                </p>
              </div>

              <div className="space-y-2.5 border-t border-border pt-4">
                {!calc.ok ? (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-500" role="status">
                    Enter a non-negative starting amount and payment, a rate above −100%, and at least one year.
                  </div>
                ) : (
                  <>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Future Value in {years} Years</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.fv)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{years * ppy} compounding periods</div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Invested</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.invested)}</div>
                        <div className="text-[9px] text-muted-foreground/70">{fmtUSD(pv)} + {fmtUSD(pmt, 0)}/period</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Interest Earned</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.interest)}</div>
                        <div className="text-[9px] text-muted-foreground/70">{isFinite(calc.fv) && calc.invested > 0 ? `${((calc.interest / calc.invested) * 100).toFixed(1)}% of what you put in` : 'growth on top'}</div>
                      </div>
                    </div>

                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      <span className="font-bold text-foreground">{fmtUSD(calc.invested)}</span> of contributions grows to{' '}
                      <span className="font-bold text-signal">{fmtUSD(calc.fv)}</span> at {rate}% — compounding adds{' '}
                      <span className="font-bold text-signal">{fmtUSD(calc.interest)}</span> you never deposited.
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT — live chart + yearly table */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={`Bar chart comparing total invested ${fmtUSD(calc.invested)}, interest earned ${fmtUSD(calc.interest)}, and final value ${fmtUSD(calc.fv)}`}
                rows={[
                  { label: 'Total Invested', value: calc.invested, formatted: fmtUSD(calc.invested), color: CHART_INK },
                  { label: 'Interest Earned', value: calc.interest, formatted: fmtUSD(calc.interest), color: CHART_SIGNAL },
                  { label: 'Future Value', value: calc.fv, formatted: fmtUSD(calc.fv), color: CHART_PRIMARY },
                ]}
              />
            </div>
            {calc.ok && calc.yearly.length > 0 && (
              <div className="mt-4 max-h-96 overflow-y-auto rounded-lg border border-border/40 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar]:w-1.5">
                <Table className="text-[11px]">
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="h-8 text-[9px] uppercase tracking-wider">Year</TableHead>
                      <TableHead className="h-8 text-right text-[9px] uppercase tracking-wider">Invested</TableHead>
                      <TableHead className="h-8 text-right text-[9px] uppercase tracking-wider">Interest</TableHead>
                      <TableHead className="h-8 text-right text-[9px] uppercase tracking-wider">Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="font-mono tabular-nums">
                    {calc.yearly.map((row) => (
                      <TableRow key={row.year}>
                        <TableCell className="py-1.5 font-semibold text-foreground">{row.year}</TableCell>
                        <TableCell className="py-1.5 text-right text-muted-foreground">{fmtUSD(row.invested)}</TableCell>
                        <TableCell className="py-1.5 text-right text-muted-foreground">{fmtUSD(row.interest)}</TableCell>
                        <TableCell className="py-1.5 text-right font-bold text-foreground">{fmtUSD(row.balance)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            <p className="mt-3 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — watch the interest bar overtake the invested bar in the table’s later years.
            </p>
          </div>
        </div>
      }
    />
  );
}
