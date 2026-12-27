'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { TrendingDown, Receipt, Hourglass, PiggyBank } from '@/components/shared/sprite-icons';
import { payoffMonths, payoffTotalInterest } from '@/lib/finance-math';

/**
 * Debt Payoff Calculator — base payment vs payment + extra.
 *
 * Closed form via finance-math (i = APR/100/12):
 *   months = ceil( −ln(1 − i·B/P) / ln(1 + i) )   → null when P ≤ B·i
 *   total interest = payments×n − balance         (last payment prorated)
 * Run twice: at P, and at P + extra. Savings = difference.
 */

interface Props { faqs: { q: string; a: string }[] }

function fmtUSD(n: number | null): string {
  if (n === null || !isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n);
}

function fmtMonths(m: number | null): string {
  if (m === null || !isFinite(m)) return '—';
  const yrs = Math.floor(m / 12);
  const rem = m % 12;
  if (yrs === 0) return `${m} mo`;
  return `${m} mo (${yrs} yr${yrs > 1 ? 's' : ''}${rem > 0 ? ` ${rem} mo` : ''})`;
}

const LABEL_CLS = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

export default function DebtPayoffCalculatorClient({ faqs }: Props) {
  const [debt, setDebt] = useState<number>(18000);
  const [apr, setApr] = useState<number>(14.5);
  const [payment, setPayment] = useState<number>(400);
  const [extra, setExtra] = useState<number>(100);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const B = Math.max(0, debt);
  const P = Math.max(0, payment);
  const X = Math.max(0, extra);

  const calc = useMemo(() => {
    const baseMonths = payoffMonths(B, apr, P);
    const baseInterest = payoffTotalInterest(B, apr, P);
    const fastMonths = payoffMonths(B, apr, P + X);
    const fastInterest = payoffTotalInterest(B, apr, P + X);
    const baseInvalid = baseMonths === null;
    const fastInvalid = fastMonths === null;
    return {
      baseMonths,
      baseInterest,
      fastMonths,
      fastInterest,
      baseInvalid,
      fastInvalid,
      interestSaved: baseInterest !== null && fastInterest !== null ? baseInterest - fastInterest : null,
      monthsSaved: baseMonths !== null && fastMonths !== null ? baseMonths - fastMonths : null,
      breakEvenPayment: B * (apr / 100 / 12),
    };
  }, [B, apr, P, X]);

  const anyInvalid = calc.baseInvalid || calc.fastInvalid;

  const monthRows = [
    { label: 'Without extra', value: calc.baseMonths ?? 0, formatted: calc.baseMonths === null ? 'Never' : `${calc.baseMonths} mo`, color: CHART_PRIMARY },
    { label: 'With extra', value: calc.fastMonths ?? 0, formatted: calc.fastMonths === null ? 'Never' : `${calc.fastMonths} mo`, color: CHART_SIGNAL },
  ];
  const interestRows = [
    { label: 'Without extra', value: calc.baseInterest ?? 0, formatted: fmtUSD(calc.baseInterest), color: CHART_PRIMARY },
    { label: 'With extra', value: calc.fastInterest ?? 0, formatted: fmtUSD(calc.fastInterest), color: CHART_SIGNAL },
  ];

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Debt Payoff Calculator"
      seoTitle="Debt Payoff Calculator"
      seoDescription="Months and interest saved by adding an extra monthly payment to your debt."
      icon={TrendingDown}
      statusNote="100% on-device"
      tagline="What an extra $100 a month really does to your debt timeline."
      features={[
        { icon: Hourglass, title: 'Months Saved, Precisely', desc: 'Compares your fixed payment against payment + extra with the exact amortization formula — down to the single month, with the prorated final payment included.' },
        { icon: PiggyBank, title: 'Interest Saved in Dollars', desc: 'Shows the total-interest gap between the two plans, so you can weigh an extra $100/month against what it earns or buys elsewhere.' },
        { icon: TrendingDown, title: 'Never-Amortize Guard', desc: 'If the payment cannot cover one month of interest, the debt never amortizes — you get a red break-even warning instead of a nonsense number.' },
        { icon: Receipt, title: 'Works for Any Installment Debt', desc: 'Personal loans, auto loans, private student loans, or a fixed-payment card — anything with a balance, an APR, and a monthly payment.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Receipt, title: '1. Enter Debt & APR', desc: 'Type the total balance you owe and its annual percentage rate — the defaults model $18,000 at 14.5%.' },
        { icon: Hourglass, title: '2. Set Your Payment', desc: 'Enter your current fixed monthly payment, then the extra you could add on top each month (default $100).' },
        { icon: PiggyBank, title: '3. Read the Savings', desc: 'Compare months-to-debt-free and total interest with and without the extra, and see exactly what the extra buys you.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Total debt */}
              <div>
                <label htmlFor="dp-debt" className={LABEL_CLS}>Total Debt ($)</label>
                <NumberInput
                  id="dp-debt"
                  type="number" inputMode="decimal" step="0.01" min={0}
                  value={debt || ''}
                  onChange={(e) => setDebt(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="18000"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* APR */}
                <div>
                  <label htmlFor="dp-apr" className={LABEL_CLS}>APR (%)</label>
                  <NumberInput
                    id="dp-apr"
                    type="number" inputMode="decimal" step="0.1" min={0}
                    value={apr || ''}
                    onChange={(e) => setApr(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="14.5"
                  />
                </div>
                {/* Payment */}
                <div>
                  <label htmlFor="dp-payment" className={LABEL_CLS}>Monthly Payment ($)</label>
                  <NumberInput
                    id="dp-payment"
                    type="number" inputMode="decimal" step="1" min={0}
                    value={payment || ''}
                    onChange={(e) => setPayment(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="400"
                  />
                </div>
              </div>

              {/* Extra */}
              <div>
                <label htmlFor="dp-extra" className={LABEL_CLS}>Extra Monthly Payment ($)</label>
                <NumberInput
                  id="dp-extra"
                  type="number" inputMode="decimal" step="1" min={0}
                  value={extra || ''}
                  onChange={(e) => setExtra(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="100"
                />
                <p className="mt-1 text-[10px] text-muted-foreground/70">Applied to principal every month until the balance hits zero.</p>
              </div>

              {/* Stat cards: with/without extra */}
              <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Without Extra</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">
                    {calc.baseInvalid ? '—' : fmtMonths(calc.baseMonths)}
                  </div>
                  <div className="text-[9px] text-muted-foreground/70">interest {calc.baseInvalid ? '—' : fmtUSD(calc.baseInterest)}</div>
                </div>
                <div className="rounded-lg border border-signal/50 bg-signal/5 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">With Extra</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">
                    {calc.fastInvalid ? '—' : fmtMonths(calc.fastMonths)}
                  </div>
                  <div className="text-[9px] text-muted-foreground/70">interest {calc.fastInvalid ? '—' : fmtUSD(calc.fastInterest)}</div>
                </div>
              </div>

              {/* Savings stat cards */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Interest Saved</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">
                    {calc.interestSaved === null ? '—' : fmtUSD(calc.interestSaved)}
                  </div>
                  <div className="text-[9px] text-muted-foreground/70">extra ${extra || 0}/mo buys this much back</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Time Saved</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">
                    {calc.monthsSaved === null ? '—' : `${calc.monthsSaved} month${calc.monthsSaved === 1 ? '' : 's'}`}
                  </div>
                  <div className="text-[9px] text-muted-foreground/70">earlier debt-free date</div>
                </div>
              </div>

              {/* Invalid state */}
              {anyInvalid && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-600 dark:text-red-400">
                  <span className="font-bold">This payment never covers the interest.</span> One month of interest on {fmtUSD(B)} at {apr || 0}% APR is {fmtUSD(calc.breakEvenPayment)} — the payoff plan only works above that amount.
                </div>
              )}

              {/* Summary note */}
              {!anyInvalid && B > 0 && (
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  Paying <span className="font-bold text-foreground">{fmtUSD(P)}</span> clears {fmtUSD(B)} in{' '}
                  <span className="font-bold text-foreground">{fmtMonths(calc.baseMonths)}</span>. Adding{' '}
                  <span className="font-bold text-signal">{fmtUSD(X)}</span> per month finishes in{' '}
                  <span className="font-bold text-foreground">{fmtMonths(calc.fastMonths)}</span> —{' '}
                  <span className="font-bold text-signal">{fmtUSD(calc.interestSaved ?? 0)}</span> of interest stays in your pocket.
                </p>
              )}
              {B <= 0 && (
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  Debt is zero — nothing to pay off. Enter a balance to compare payoff plans.
                </p>
              )}
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-6 py-2">
              <div>
                <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">Months to debt-free</div>
                <CompareBars ariaLabel="Horizontal bar chart comparing months to debt-free without the extra payment versus with it" rows={monthRows} />
              </div>
              <div>
                <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">Total interest paid</div>
                <CompareBars ariaLabel="Horizontal bar chart comparing total interest paid without the extra payment versus with it" rows={interestRows} />
              </div>
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the shorter bar is your payoff with the extra applied, the longer one your plan as it stands today.
            </p>
          </div>
        </div>
      }
    />
  );
}
