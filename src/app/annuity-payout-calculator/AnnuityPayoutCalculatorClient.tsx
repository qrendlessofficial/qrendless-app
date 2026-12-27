'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChartLabel, DonutChart, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { CalendarDays, Receipt, Percent, TrendingDown } from '@/components/shared/sprite-icons';
import { amortizationPayment, amortizationSchedule } from '@/lib/finance-math';

/**
 * Annuity Payout Calculator — fixed-period payout from a lump sum.
 *
 *   payment = amortizationPayment(balance, rate, years × freq, freq)
 *           = P·i / (1 − (1+i)^−n),  i = rate/freq, n = years × freq
 *   total received = payment × n (exactly exhausts the balance)
 *   interest earned across the payout = total − balance
 *
 * Modes: fixed years (20) or "to age" (target 85 − current 65 = 20).
 * Frequency: monthly (12) / quarterly (4) / annual (1). 100% browser-based.
 */

type PayoutMode = 'years' | 'to-age';

function fmtUSD(n: number, decimals = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: decimals, maximumFractionDigits: decimals,
  }).format(n);
}

interface Props { faqs: { q: string; a: string }[] }

export default function AnnuityPayoutCalculatorClient({ faqs }: Props) {
  const [balance, setBalance] = useState(300000);
  const [rate, setRate] = useState(5.0);
  const [payoutMode, setPayoutMode] = useState<PayoutMode>('years');
  const [fixedYears, setFixedYears] = useState(20);
  const [currentAge, setCurrentAge] = useState(65);
  const [targetAge, setTargetAge] = useState(85);
  const [freq, setFreq] = useState(12);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const years = payoutMode === 'years' ? Math.floor(fixedYears) : Math.floor(targetAge - currentAge);

  const calc = useMemo(() => {
    if (!isFinite(years) || years < 1 || years > 60 || !(balance > 0)) return null;
    const f = freq === 4 || freq === 1 ? freq : 12;
    const periods = years * f;
    const r = Math.max(0, rate);
    const pay = amortizationPayment(balance, r, periods, f);
    if (!(pay > 0)) return null;
    const sched = amortizationSchedule(balance, r, periods, 0, f);
    return { pay, periods, f, total: sched.totalPaid, interest: sched.totalInterest, rows: sched.rows };
  }, [balance, rate, years, freq]);

  // Schedule: first 4 + last 2 periods with a gap divider on long schedules.
  const schedRows = useMemo(() => {
    if (!calc) return [];
    const rows = calc.rows;
    if (rows.length <= 7) return rows.map((r) => ({ gap: false as const, ...r }));
    return [
      ...rows.slice(0, 4).map((r) => ({ gap: false as const, ...r })),
      { gap: true as const, n: 0, payment: 0, interest: 0, principal: 0, balance: 0 },
      ...rows.slice(-2).map((r) => ({ gap: false as const, ...r })),
    ];
  }, [calc]);

  const freqLabel = freq === 4 ? 'Quarterly' : freq === 1 ? 'Annual' : 'Monthly';
  const freqWord = freq === 4 ? 'quarter' : freq === 1 ? 'year' : 'month';
  const interestShare = calc && calc.total > 0 ? Math.round((calc.interest / calc.total) * 100) : 0;

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Annuity Payout Calculator"
      seoTitle="Annuity Payout Calculator"
      seoDescription="Compute fixed-period annuity payouts: monthly, quarterly, or annual payments that exhaust a lump sum over your chosen term."
      icon={CalendarDays}
      statusNote="100% on-device"
      tagline="Convert a lump sum into level payouts for a fixed term or to a target age — balance to zero, mathematically exact."
      features={[
        { icon: CalendarDays, title: 'Fixed Years or To-Age', desc: 'Set a 20-year window or pay until a target age (85 − 65 = 20 years) — the horizon drives the payment automatically.' },
        { icon: Receipt, title: 'Monthly, Quarterly, or Annual', desc: 'The per-period rate adjusts with frequency, so a $300,000 balance at 5% pays $1,979.87/mo, $5,953.96/quarter, or $24,072.78/yr over 20 years.' },
        { icon: TrendingDown, title: 'Balance Runs to Exactly Zero', desc: 'Fully-amortizing math retires interest then principal every period, ending the final payment at a $0 balance — no leftover, no shortfall.' },
        { icon: Percent, title: 'Interest vs Principal Split', desc: 'A donut shows how much of the total you receive is your own balance versus credited interest: $475,168 received, $175,168 of it earnings.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: CalendarDays, title: '1. Enter the Balance + Rate', desc: 'Type the lump-sum balance and the annuity\'s credited rate (net of fees). Both come from your contract or quote sheet.' },
        { icon: Receipt, title: '2. Choose the Payout Shape', desc: 'Pick fixed years or a target age, then set monthly, quarterly, or annual frequency — the number of periods updates automatically.' },
        { icon: TrendingDown, title: '3. Read Payment + Schedule', desc: 'The per-period payment, total received, and interest share appear live; the schedule shows how the balance decays to zero.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ap-balance" className={labelCls}>Balance ($)</label>
                    <NumberInput id="ap-balance" type="number" inputMode="numeric" min={0} className="h-11 text-sm" value={balance || ''} onChange={(e) => setBalance(parseNum(e.target.value))} placeholder="300000" />
                  </div>
                  <div>
                    <label htmlFor="ap-rate" className={labelCls}>Rate (%)</label>
                    <NumberInput id="ap-rate" type="number" inputMode="decimal" min={0} step="0.1" className="h-11 text-sm" value={rate || ''} onChange={(e) => setRate(parseNum(e.target.value))} placeholder="5.0" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ap-mode" className={labelCls}>Payout Period</label>
                    <Select value={payoutMode} onValueChange={(v) => setPayoutMode(v as PayoutMode)}>
                      <SelectTrigger id="ap-mode" aria-label="Payout period mode" className="h-11 w-full text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="years">Fixed Years</SelectItem>
                        <SelectItem value="to-age">To Age</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label htmlFor="ap-freq" className={labelCls}>Payment Frequency</label>
                    <Select value={String(freq)} onValueChange={(v) => setFreq(Number(v))}>
                      <SelectTrigger id="ap-freq" aria-label="Payment frequency" className="h-11 w-full text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="12">Monthly</SelectItem>
                        <SelectItem value="4">Quarterly</SelectItem>
                        <SelectItem value="1">Annual</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {payoutMode === 'years' ? (
                  <div>
                    <label htmlFor="ap-years" className={labelCls}>Payout Years</label>
                    <NumberInput id="ap-years" type="number" inputMode="numeric" min={1} max={60} className="h-11 text-sm" value={fixedYears || ''} onChange={(e) => setFixedYears(parseNum(e.target.value))} placeholder="20" />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="ap-current" className={labelCls}>Current Age</label>
                      <NumberInput id="ap-current" type="number" inputMode="numeric" min={0} max={120} className="h-11 text-sm" value={currentAge || ''} onChange={(e) => setCurrentAge(parseNum(e.target.value))} placeholder="65" />
                    </div>
                    <div>
                      <label htmlFor="ap-target" className={labelCls}>Payout To Age</label>
                      <NumberInput id="ap-target" type="number" inputMode="numeric" min={0} max={120} className="h-11 text-sm" value={targetAge || ''} onChange={(e) => setTargetAge(parseNum(e.target.value))} placeholder="85" />
                    </div>
                  </div>
                )}

                {calc ? (
                  <>
                    {/* Primary result */}
                    <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                      <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">{freqLabel} Payment</div>
                      <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none tabular-nums">{fmtUSD(calc.pay)}</div>
                      <div className="text-[11px] text-muted-foreground mt-2">
                        for {years} years · {calc.periods.toLocaleString()} {freqLabel.toLowerCase()} payments · balance ends at $0.00
                      </div>
                    </div>

                    {/* Stat cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Total Received</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.total)}</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Interest Earned</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.interest)}</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Number of Periods</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.periods.toLocaleString()}</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Payout Horizon</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{years} yrs</div>
                      </div>
                    </div>

                    {/* Summary note */}
                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      Every {freqWord}, <span className="font-bold text-signal">{fmtUSD(calc.pay)}</span> is paid out of the{' '}
                      <span className="font-bold text-foreground">{fmtUSD(balance)}</span> balance. Across{' '}
                      <span className="font-bold text-foreground">{years} years</span> you receive{' '}
                      <span className="font-bold text-foreground">{fmtUSD(calc.total)}</span> — the last payment leaves exactly{' '}
                      <span className="font-bold text-foreground">$0.00</span> remaining.
                    </p>
                  </>
                ) : (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                    <p className="text-sm font-semibold text-red-500">
                      {payoutMode === 'to-age' && targetAge <= currentAge
                        ? 'The payout-to age must be above your current age.'
                        : 'Enter a positive balance and a payout horizon of 1-60 years.'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT — balance vs interest donut */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Breakdown</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                {calc ? (
                  <DonutChart
                    ariaLabel={`Payout composition: ${fmtUSD(balance)} of returned balance and ${fmtUSD(calc.interest)} of interest earned`}
                    segments={[
                      { label: 'Your Balance', value: balance, formatted: fmtUSD(balance), color: CHART_INK },
                      { label: 'Interest Earned', value: calc.interest, formatted: fmtUSD(calc.interest), color: CHART_SIGNAL },
                    ]}
                    centerLabel="Interest share"
                    centerValue={`${interestShare}%`}
                  />
                ) : (
                  <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter valid inputs to see how the payout splits between balance and interest.</p>
                )}
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — the ring splits everything you receive into returned principal and credited interest.
              </p>
            </div>
          </div>

          {/* Payout schedule */}
          <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Payout Schedule ({freqLabel})</ChartLabel>
            {calc ? (
              <div className="max-h-96 overflow-y-auto [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar]:w-1.5">
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-card">
                    <TableRow>
                      <TableHead className="text-left">Period</TableHead>
                      <TableHead className="text-right">Payment</TableHead>
                      <TableHead className="text-right">Interest</TableHead>
                      <TableHead className="text-right">Principal</TableHead>
                      <TableHead className="text-right">Remaining Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {schedRows.map((r, i) =>
                      r.gap ? (
                        <TableRow key={`gap-${i}`} className="hover:bg-transparent">
                          <TableCell colSpan={5} className="py-1 text-center font-mono text-[10px] text-muted-foreground/60">···</TableCell>
                        </TableRow>
                      ) : (
                        <TableRow key={r.n}>
                          <TableCell className="font-mono text-xs font-semibold">#{r.n}</TableCell>
                          <TableCell className="text-right tabular-nums">{fmtUSD(r.payment)}</TableCell>
                          <TableCell className="text-right tabular-nums">{fmtUSD(r.interest)}</TableCell>
                          <TableCell className="text-right tabular-nums">{fmtUSD(r.principal)}</TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">{fmtUSD(r.balance)}</TableCell>
                        </TableRow>
                      ),
                    )}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">The period-by-period schedule appears once the inputs are valid.</p>
            )}
          </div>
        </div>
      }
    />
  );
}
