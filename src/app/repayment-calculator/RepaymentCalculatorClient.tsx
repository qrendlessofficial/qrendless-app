'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { RefreshCcw, Receipt, Percent, Scale } from '@/components/shared/sprite-icons';
import { amortizationPayment, payoffMonths, payoffTotalInterest } from '@/lib/finance-math';

/**
 * Repayment Calculator — plan comparison.
 *
 * Standard  / Extended: payment = amortizationPayment(B, rate, 120|300)
 *                       interest = payment×n − B ;  total = payment×n
 * Custom:               n = payoffMonths(B, rate, pmt)   (null → never amortizes)
 *                       interest = payoffTotalInterest(B, rate, pmt)
 * IDR estimate:         monthly = discretionary × 10% ÷ 12
 *                       (below monthly interest ⇒ flagged, not amortizing)
 */

interface Props { faqs: { q: string; a: string }[] }

interface PlanRow {
  key: string;
  name: string;
  monthly: string;
  payoff: string;
  interest: string;
  total: string;
  valid: boolean;
  totalValue: number | null;
  interestValue: number | null;
}

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function fmtPayoffLong(m: number): string {
  if (!isFinite(m) || m < 1) return '—';
  const y = Math.floor(m / 12);
  const mo = m % 12;
  return `${y} year${y === 1 ? '' : 's'} ${mo} month${mo === 1 ? '' : 's'}`;
}

const HOW_IT_WORKS = [
  { icon: Receipt, title: '1. Enter Balance and Rate', desc: 'Type your loan balance and interest rate — the numbers from your servicer\u2019s statement, not your original amount.' },
  { icon: Percent, title: '2. Set Custom and IDR Inputs', desc: 'Pick a fixed payment you could sustain, and enter your discretionary income for the 10%-of-discretionary IDR estimate.' },
  { icon: Scale, title: '3. Compare the Rows', desc: 'Read every plan\u2019s payment, payoff time, interest and total paid — the cheapest total row is highlighted so the trade-off is unmissable.' },
];

export default function RepaymentCalculatorClient({ faqs }: Props) {
  const [balance, setBalance] = useState<number>(30000);
  const [ratePct, setRatePct] = useState<number>(6.5);
  const [customPmt, setCustomPmt] = useState<number>(200);
  const [discretionary, setDiscretionary] = useState<number>(3000);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const B = Math.max(0, balance);
    const rate = Math.max(0, ratePct);
    const valid = B > 0 && rate >= 0;

    // Standard 10-year
    const stdPayment = valid ? amortizationPayment(B, rate, 120) : 0;
    const stdInterest = valid ? stdPayment * 120 - B : NaN;
    const stdTotal = valid ? stdPayment * 120 : NaN;

    // Extended 25-year
    const extPayment = valid ? amortizationPayment(B, rate, 300) : 0;
    const extInterest = valid ? extPayment * 300 - B : NaN;
    const extTotal = valid ? extPayment * 300 : NaN;

    // Custom fixed payment. NOTE: the shared payoffMonths/payoffTotalInterest
    // divide by ln(1+i), which is 0 at a 0% rate and yields NaN — solve that
    // case directly here (straight division; zero interest accrues at 0%).
    const pmt = Math.max(0, customPmt);
    const zeroRate = rate === 0;
    const customN = valid && pmt > 0
      ? (zeroRate ? Math.ceil(B / pmt) : payoffMonths(B, rate, pmt))
      : null;
    const customInterest = valid && pmt > 0
      ? (zeroRate ? 0 : payoffTotalInterest(B, rate, pmt))
      : null;
    const customTotal = customInterest !== null ? B + customInterest : null;

    // Income-driven estimate: discretionary × 10% / 12
    const idrMonthly = (Math.max(0, discretionary) * 10) / 100 / 12;
    const idrN = valid && idrMonthly > 0
      ? (zeroRate ? Math.ceil(B / idrMonthly) : payoffMonths(B, rate, idrMonthly))
      : null;
    const idrInterest = valid && idrMonthly > 0
      ? (zeroRate ? 0 : payoffTotalInterest(B, rate, idrMonthly))
      : null;
    const idrAmortizes = idrN !== null && idrInterest !== null;
    const idrTotal = idrAmortizes ? B + (idrInterest as number) : null;

    const rows: PlanRow[] = [
      {
        key: 'std', name: 'Standard 10-Year',
        monthly: fmtUSD(stdPayment), payoff: fmtPayoffLong(120),
        interest: fmtUSD(stdInterest), total: fmtUSD(stdTotal),
        valid, totalValue: valid ? stdTotal : null, interestValue: valid ? stdInterest : null,
      },
      {
        key: 'ext', name: 'Extended 25-Year',
        monthly: fmtUSD(extPayment), payoff: fmtPayoffLong(300),
        interest: fmtUSD(extInterest), total: fmtUSD(extTotal),
        valid, totalValue: valid ? extTotal : null, interestValue: valid ? extInterest : null,
      },
      {
        key: 'custom', name: 'Custom Fixed Payment',
        monthly: fmtUSD(pmt),
        payoff: customN !== null ? fmtPayoffLong(customN) : '—',
        interest: customInterest !== null ? fmtUSD(customInterest) : '—',
        total: customTotal !== null ? fmtUSD(customTotal) : '—',
        valid: valid && customN !== null, totalValue: customTotal, interestValue: customInterest,
      },
      {
        key: 'idr', name: 'Income-Driven (est.)',
        monthly: fmtUSD(idrMonthly),
        payoff: idrN !== null ? fmtPayoffLong(idrN) : '—',
        interest: idrInterest !== null ? fmtUSD(idrInterest) : '—',
        total: idrTotal !== null ? fmtUSD(idrTotal) : '—',
        valid: valid && idrAmortizes, totalValue: idrTotal, interestValue: idrInterest,
      },
    ];

    const finiteTotals = rows.filter((r) => r.totalValue !== null && Number.isFinite(r.totalValue)).map((r) => r.totalValue as number);
    const cheapest = finiteTotals.length > 0 ? Math.min(...finiteTotals) : null;
    const chartRows = rows
      .filter((r) => r.interestValue !== null && r.interestValue > 0)
      .map((r, idx) => ({
        label: r.name.replace(' (est.)', ''),
        value: r.interestValue as number,
        formatted: fmtUSD(r.interestValue),
        color: [CHART_INK, CHART_SIGNAL, CHART_PRIMARY][idx % 3],
      }));

    return {
      valid, rows, cheapest,
      monthlyInterest: B * (rate / 100 / 12),
      customAmortizes: customN !== null,
      idrAmortizes, idrMonthly,
      chartRows,
    };
  }, [balance, ratePct, customPmt, discretionary]);

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Repayment Calculator"
      seoTitle="Repayment Calculator"
      seoDescription="Free repayment calculator. Compare Standard 10-year, Extended 25-year, a custom fixed payment and a 10%-of-discretionary income-driven estimate: payment, payoff time, interest and total paid."
      icon={RefreshCcw}
      statusNote="100% on-device"
      tagline="Every repayment plan on one table — see what each path really costs."
      features={[
        { icon: RefreshCcw, title: 'Four Plans, One Table', desc: 'Standard 10-year, Extended 25-year, your own fixed payment, and an income-driven estimate compared on payment, payoff time, interest and total paid.' },
        { icon: Receipt, title: 'Lowest Total Highlighted', desc: 'The cheapest all-in row is flagged automatically — with the defaults, Standard 10-year wins at about $40,877 total versus $60,769 Extended.' },
        { icon: Percent, title: 'Honest IDR Math', desc: 'At the default $3,000 discretionary income, 10%/12 is just $25/month — under the $162.50 monthly interest, so the row honestly reports a dash instead of a fake payoff.' },
        { icon: Scale, title: 'Custom Payment Guard', desc: 'Type any fixed payment and it\u2019s checked against the monthly interest first — a payment that never amortizes gets a clear warning, not a nonsense payoff date.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Loan Balance ($)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="500" min={0}
                      value={balance || ''}
                      onChange={(e) => setBalance(parseNum(e.target.value))}
                      className="h-11 text-sm"
                      placeholder="30000"
                    />
                  </div>
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Interest Rate (%)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="0.25" min={0}
                      value={ratePct || ''}
                      onChange={(e) => setRatePct(parseNum(e.target.value))}
                      className="h-11 text-sm"
                      placeholder="6.5"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Custom Monthly ($)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="25" min={0}
                      value={customPmt || ''}
                      onChange={(e) => setCustomPmt(parseNum(e.target.value))}
                      className="h-11 text-sm"
                      placeholder="200"
                    />
                  </div>
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Discretionary Income ($/mo)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="100" min={0}
                      value={discretionary || ''}
                      onChange={(e) => setDiscretionary(parseNum(e.target.value))}
                      className="h-11 text-sm"
                      placeholder="3000"
                    />
                  </div>
                </div>

                {/* Invalid state — balance */}
                {!calc.valid && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                    <p className="text-[12px] font-semibold leading-relaxed text-red-500">
                      Enter a balance above zero to compare repayment plans.
                    </p>
                  </div>
                )}

                {/* Invalid state — custom payment */}
                {calc.valid && !calc.customAmortizes && customPmt > 0 && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                    <p className="text-[12px] font-semibold leading-relaxed text-red-500">
                      A {fmtUSD(customPmt)} payment can\u2019t cover the monthly interest of {fmtUSD(calc.monthlyInterest)} — this loan never amortizes on that plan. Raise the payment above {fmtUSD(calc.monthlyInterest)}.
                    </p>
                  </div>
                )}

                {/* IDR note */}
                {calc.valid && !calc.idrAmortizes && (
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    The IDR estimate of <span className="font-bold text-foreground">{fmtUSD(calc.idrMonthly)}</span>/month is below the {fmtUSD(calc.monthlyInterest)} monthly interest, so the balance would grow — real income-driven plans forgive what remains after 20–25 years. Check your servicer\u2019s terms.
                  </p>
                )}
              </div>
            </div>

            {/* RIGHT — live comparison bars */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Total Interest by Plan</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                {calc.chartRows.length > 0 ? (
                  <CompareBars
                    ariaLabel="Bar chart comparing total interest paid under each repayment plan"
                    rows={calc.chartRows}
                  />
                ) : (
                  <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                    <Percent className="mx-auto mb-2 h-5 w-5 text-muted-foreground" />
                    <p className="text-[12px] text-muted-foreground">Enter a balance to see each plan\u2019s total interest.</p>
                  </div>
                )}
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — shorter bars mean less of your money becomes interest. The IDR plan is excluded while it never amortizes.
              </p>
            </div>
          </div>

          {/* FULL WIDTH — plan comparison table */}
          {calc.valid && (
            <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Plan Comparison</ChartLabel>
              <div className="max-h-96 overflow-y-auto rounded-lg border border-border/40">
                <Table>
                  <TableHeader className="sticky top-0 bg-muted/80 backdrop-blur">
                    <TableRow>
                      <TableHead className="text-xs uppercase tracking-wider">Plan</TableHead>
                      <TableHead className="text-right text-xs uppercase tracking-wider">Monthly Payment</TableHead>
                      <TableHead className="text-right text-xs uppercase tracking-wider">Payoff Time</TableHead>
                      <TableHead className="text-right text-xs uppercase tracking-wider">Total Interest</TableHead>
                      <TableHead className="text-right text-xs uppercase tracking-wider">Total Paid</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {calc.rows.map((r) => {
                      const isCheapest = r.totalValue !== null && r.totalValue === calc.cheapest;
                      return (
                        <TableRow key={r.key} className={isCheapest ? 'bg-muted/50' : undefined}>
                          <TableCell className="text-xs font-semibold">
                            <span className={isCheapest ? 'text-signal' : 'text-foreground'}>{r.name}</span>
                            {isCheapest && <span className="ml-2 rounded-md bg-foreground px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-background">Lowest total</span>}
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums">{r.monthly}</TableCell>
                          <TableCell className="text-right text-xs tabular-nums">{r.payoff}</TableCell>
                          <TableCell className="text-right text-xs tabular-nums text-muted-foreground">{r.interest}</TableCell>
                          <TableCell className="text-right text-xs font-semibold tabular-nums">{r.total}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              <p className="mt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Longer plans trade a smaller monthly payment for dramatically more interest — the highlighted row is the mathematically cheapest exit.
              </p>
            </div>
          )}
        </div>
      }
    />
  );
}
