'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { TrendingUp, PiggyBank, Percent, Activity } from '@/components/shared/sprite-icons';
import { futureValueAnnuity } from '@/lib/finance-math';

/**
 * Investment Calculator — nominal vs real growth with fee drag.
 *
 *   netReturn   = grossReturn − fees           (% / year)
 *   nominal FV  = futureValueAnnuity(monthly, netReturn, years, 12, initial)
 *                 (monthly compounding, end-of-period contributions)
 *   real FV     = nominal FV / (1 + inflation/100)^years
 *   invested    = initial + monthly × 12 × years;  gain = nominal − invested
 *   Yearly table iterates month-by-month: balance = balance×(1 + i) + contribution.
 */

function fmtUSD(n: number, digits = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
}

function fmtPct(n: number, digits = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${n.toFixed(digits)}%`;
}

interface Props { faqs: { q: string; a: string }[] }

export default function InvestmentClient({ faqs }: Props) {
  const [initial, setInitial] = useState<number>(10000);
  const [monthly, setMonthly] = useState<number>(500);
  const [returnPct, setReturnPct] = useState<number>(8);
  const [years, setYears] = useState<number>(20);
  const [fees, setFees] = useState<number>(0.5);
  const [inflation, setInflation] = useState<number>(2.5);

  const calc = useMemo(() => {
    const net = returnPct - fees;
    const i = net / 100 / 12;
    const defl = 1 + inflation / 100;
    const valid =
      isFinite(initial) && initial >= 0 &&
      isFinite(monthly) && monthly >= 0 &&
      isFinite(net) && 1 + i > 0 &&
      isFinite(years) && years > 0 &&
      isFinite(inflation) && defl > 0;
    if (!valid) {
      return {
        ok: false, net, nominal: NaN, real: NaN, invested: NaN, gain: NaN,
        yearly: [] as { year: number; invested: number; balance: number }[],
      };
    }
    const nominal = futureValueAnnuity(monthly, net, years, 12, initial);
    const real = nominal / Math.pow(defl, years);
    const invested = initial + monthly * 12 * years;
    const gain = nominal - invested;

    // Month-by-month iteration for the yearly table.
    const months = Math.round(years * 12);
    let balance = initial;
    const yearly: { year: number; invested: number; balance: number }[] = [];
    for (let m = 1; m <= months; m++) {
      balance = balance * (1 + i) + monthly;
      if (m % 12 === 0) {
        yearly.push({ year: m / 12, invested: initial + monthly * (m / 12) * 12, balance });
      }
    }
    return { ok: true, net, nominal, real, invested, gain, yearly };
  }, [initial, monthly, returnPct, years, fees, inflation]);

  const feeDrag = isFinite(calc.net) && isFinite(calc.nominal) && calc.net < returnPct
    ? futureValueAnnuity(monthly, returnPct, years, 12, initial) - calc.nominal
    : 0;

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Investment Calculator"
      seoTitle="Investment Calculator"
      seoDescription="Project an investment with monthly contributions through fees and inflation — see nominal vs real future value, total gain, and a full yearly balance table."
      icon={TrendingUp}
      statusNote="100% on-device"
      tagline="What your plan really builds — after fees take their cut and inflation shrinks the finish line."
      features={[
        { icon: Percent, title: 'Fee Drag Made Visible', desc: 'The expense ratio is subtracted from your return before compounding — at the defaults, 0.5% in fees quietly removes about $22,300 from the final 20-year balance.' },
        { icon: Activity, title: 'Nominal vs Real Split', desc: 'Two end balances side by side: the sticker figure, and the same figure restated in today\u2019s purchasing power at your inflation assumption.' },
        { icon: PiggyBank, title: 'Monthly Compounding', desc: 'Contributions land at the end of each month and start earning immediately, matching how real brokerage and retirement contributions behave.' },
        { icon: TrendingUp, title: '20-Year Monthly Ledger', desc: 'A full year-by-year table built from an actual month-by-month simulation — not a shortcut formula — so balances tie out to the penny.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: PiggyBank, title: '1. Enter Your Plan', desc: 'Set the starting balance, monthly contribution, gross return, and horizon — defaults model $10,000 plus $500/month for 20 years.' },
        { icon: Percent, title: '2. Subtract the Costs', desc: 'Add your fund\u2019s expense ratio and an inflation assumption; the net return drives all compounding.' },
        { icon: Activity, title: '3. Judge in Today\u2019s Dollars', desc: 'Compare nominal against real FV and scan the yearly table — the real figure is the one that buys groceries.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="inv-initial" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Initial Investment ($)
                  </label>
                  <NumberInput
                    id="inv-initial"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={500}
                    value={initial || ''}
                    onChange={(e) => setInitial(parseFloat(e.target.value) || 0)}
                    className="h-11 text-sm"
                    placeholder="10000"
                  />
                </div>
                <div>
                  <label htmlFor="inv-monthly" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Monthly Contribution ($)
                  </label>
                  <NumberInput
                    id="inv-monthly"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={50}
                    value={monthly || ''}
                    onChange={(e) => setMonthly(parseFloat(e.target.value) || 0)}
                    className="h-11 text-sm"
                    placeholder="500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="inv-return" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Expected Return (% / yr)
                  </label>
                  <NumberInput
                    id="inv-return"
                    type="number"
                    inputMode="decimal"
                    step={0.25}
                    value={returnPct || ''}
                    onChange={(e) => setReturnPct(parseFloat(e.target.value) || 0)}
                    className="h-11 text-sm"
                    placeholder="8"
                  />
                </div>
                <div>
                  <label htmlFor="inv-years" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Years
                  </label>
                  <NumberInput
                    id="inv-years"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    value={years || ''}
                    onChange={(e) => setYears(Math.max(0, Math.floor(parseFloat(e.target.value) || 0)))}
                    className="h-11 text-sm"
                    placeholder="20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="inv-fees" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Fees / Expense Ratio (% / yr)
                  </label>
                  <NumberInput
                    id="inv-fees"
                    type="number"
                    inputMode="decimal"
                    step={0.05}
                    value={fees || ''}
                    onChange={(e) => setFees(parseFloat(e.target.value) || 0)}
                    className="h-11 text-sm"
                    placeholder="0.5"
                  />
                </div>
                <div>
                  <label htmlFor="inv-inflation" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Inflation (% / yr)
                  </label>
                  <NumberInput
                    id="inv-inflation"
                    type="number"
                    inputMode="decimal"
                    step={0.25}
                    value={inflation || ''}
                    onChange={(e) => setInflation(parseFloat(e.target.value) || 0)}
                    className="h-11 text-sm"
                    placeholder="2.5"
                  />
                </div>
              </div>

              <div className="space-y-2.5 border-t border-border pt-4">
                {!calc.ok ? (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-500" role="status">
                    Enter non-negative amounts and contributions, a rate above −100% after fees, at least one year, and inflation above −100%.
                  </div>
                ) : (
                  <>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Nominal Future Value (after {fmtPct(calc.net)} net)</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.nominal)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{fmtPct(returnPct)} gross − {fmtPct(fees)} fees</div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Real FV</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.real)}</div>
                        <div className="text-[9px] text-muted-foreground/70">today’s dollars</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Invested</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.invested)}</div>
                        <div className="text-[9px] text-muted-foreground/70">principal + contributions</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Gain</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.gain)}</div>
                        <div className="text-[9px] text-muted-foreground/70">nominal − invested</div>
                      </div>
                    </div>

                    {feeDrag > 0.5 && (
                      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-[12px] leading-relaxed text-amber-500" role="status">
                        <span className="font-bold">Fee drag:</span> {fmtPct(fees)} in yearly fees quietly removes{' '}
                        <span className="font-bold tabular-nums">{fmtUSD(feeDrag)}</span> from your final balance versus a zero-fee fund.
                      </div>
                    )}

                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      Investing <span className="font-bold text-foreground">{fmtUSD(calc.invested)}</span> over {years} years at{' '}
                      <span className="font-bold text-foreground">{fmtPct(calc.net)}</span> net builds{' '}
                      <span className="font-bold text-signal">{fmtUSD(calc.nominal)}</span> nominally — about{' '}
                      <span className="font-bold text-foreground">{fmtUSD(calc.real)}</span> in today’s purchasing power at {fmtPct(inflation)} inflation.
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
                ariaLabel={`Bar chart comparing total invested ${fmtUSD(calc.invested)}, nominal future value ${fmtUSD(calc.nominal)}, and real future value ${fmtUSD(calc.real)}`}
                rows={[
                  { label: 'Total Invested', value: calc.invested, formatted: fmtUSD(calc.invested), color: CHART_INK },
                  { label: 'Nominal FV', value: calc.nominal, formatted: fmtUSD(calc.nominal), color: CHART_SIGNAL },
                  { label: 'Real FV (today\u2019s $)', value: calc.real, formatted: fmtUSD(calc.real), color: CHART_PRIMARY },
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
                      <TableHead className="h-8 text-right text-[9px] uppercase tracking-wider">Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="font-mono tabular-nums">
                    {calc.yearly.map((row) => (
                      <TableRow key={row.year}>
                        <TableCell className="py-1.5 font-semibold text-foreground">{row.year}</TableCell>
                        <TableCell className="py-1.5 text-right text-muted-foreground">{fmtUSD(row.invested)}</TableCell>
                        <TableCell className="py-1.5 text-right font-bold text-foreground">{fmtUSD(row.balance)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            <p className="mt-3 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the balance column comes from a true month-by-month simulation at your net rate.
            </p>
          </div>
        </div>
      }
    />
  );
}
