'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { CreditCard, Receipt, Percent, TrendingDown } from '@/components/shared/sprite-icons';
import { payoffMonths, payoffTotalInterest } from '@/lib/finance-math';

/**
 * Credit Card Calculator — fixed vs minimum payment payoff.
 *
 * Fixed mode (closed form, from finance-math):
 *   months = ceil( −ln(1 − i·B/P) / ln(1 + i) ),  i = APR/100/12
 *   total interest = payments×n − balance  (last payment prorated)
 *
 * Minimum mode (month-by-month simulation, cap 1200):
 *   interest   = balance × i
 *   payment    = max(minPct × balance, floor)
 *   principal  = payment − interest   (never negative → never amortizes)
 *   balance   -= principal
 * Unpaid when the cap is exhausted → reported honestly as "never pays off"
 * (the balance would still take centuries to clear), never as a 1,200-mo figure.
 */

interface Props { faqs: { q: string; a: string }[] }

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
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


/** Month-by-month minimum-payment simulation (interest charged monthly). */
function simulateMinimumPayoff(
  bal: number,
  monthlyRate: number,
  minPct: number,
  minFloor: number,
): { months: number | null; interest: number | null; stuck: boolean } {
  if (bal <= 0) return { months: 0, interest: 0, stuck: false };
  let b = bal;
  let ti = 0;
  let months: number | null = null;
  for (let m = 1; m <= 1200; m++) {
    const interest = b * monthlyRate;
    const pay = Math.max((minPct / 100) * b, minFloor);
    let principal = pay - interest;
    if (principal <= 0) return { months: null, interest: null, stuck: true };
    months = m;
    if (principal > b) principal = b;
    b -= principal;
    ti += interest;
    if (b <= 0.005) break;
  }
  // Cap exhausted without payoff (payment barely above the interest — decay is
  // glacial): report "never" honestly instead of a truncated 1,200-month figure.
  if (b > 0.005) return { months: null, interest: null, stuck: true };
  return months === null ? { months: null, interest: null, stuck: true } : { months, interest: ti, stuck: false };
}

export default function CreditCardCalculatorClient({ faqs }: Props) {
  const [balance, setBalance] = useState<number>(5000);
  const [apr, setApr] = useState<number>(18.9);
  const [fixedPayment, setFixedPayment] = useState<number>(150);
  const [mode, setMode] = useState<'fixed' | 'minimum'>('fixed');
  const [minPct, setMinPct] = useState<number>(2.5);
  const [minFloor, setMinFloor] = useState<number>(35);

  const bal = Math.max(0, balance);
  const monthlyRate = apr / 100 / 12;

  // Fixed mode — closed form from finance-math.
  const fixed = useMemo(() => {
    const m = payoffMonths(bal, apr, fixedPayment);
    const interest = payoffTotalInterest(bal, apr, fixedPayment);
    return {
      months: m,
      interest,
      totalPaid: m === null || interest === null ? null : bal + interest,
      breakEvenPayment: bal * monthlyRate,
    };
  }, [bal, apr, fixedPayment, monthlyRate]);

  // Minimum mode — month-by-month simulation (module-level helper).
  const minimum = useMemo(
    () => simulateMinimumPayoff(bal, monthlyRate, minPct, minFloor),
    [bal, monthlyRate, minPct, minFloor],
  );

  const chosen = mode === 'fixed' ? fixed : minimum;
  const chosenInvalid = mode === 'fixed' ? fixed.months === null : minimum.stuck;
  const chosenMonths = mode === 'fixed' ? fixed.months : minimum.months;
  const chosenInterest = mode === 'fixed' ? fixed.interest : minimum.interest;
  const chosenTotalPaid = mode === 'fixed'
    ? fixed.totalPaid
    : (minimum.interest === null ? null : bal + minimum.interest);

  const monthsRows = [
    {
      label: 'Fixed payment',
      value: fixed.months ?? 0,
      formatted: fixed.months === null ? 'Never pays off' : `${fixed.months} mo`,
      color: CHART_PRIMARY,
    },
    {
      label: 'Minimum payment',
      value: minimum.months ?? 0,
      formatted: minimum.months === null ? 'Never pays off' : `${minimum.months} mo`,
      color: CHART_SIGNAL,
    },
  ];
  const interestRows = [
    {
      label: 'Fixed payment',
      value: fixed.interest ?? 0,
      formatted: fixed.interest === null ? '—' : fmtUSD(fixed.interest),
      color: CHART_PRIMARY,
    },
    {
      label: 'Minimum payment',
      value: minimum.interest ?? 0,
      formatted: minimum.interest === null ? '—' : fmtUSD(minimum.interest),
      color: CHART_SIGNAL,
    },
  ];

  const modeLabel = mode === 'fixed' ? fmtUSD(fixedPayment) : `${minPct}% (min ${fmtUSD(minFloor)})`;

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Credit Card Calculator"
      seoTitle="Credit Card Calculator"
      seoDescription="Months to pay off a credit card and total interest with a fixed or minimum payment."
      icon={CreditCard}
      statusNote="100% on-device"
      tagline="How long your card balance survives — and what it costs to kill it."
      features={[
        { icon: CreditCard, title: 'Fixed or Minimum Modes', desc: 'Model a steady fixed payment, or replicate the typical card minimum: a percent of the balance (default 2.5%) with a $35 floor, interest charged on the balance every month.' },
        { icon: TrendingDown, title: 'Never-Amortize Warning', desc: 'If your payment cannot cover the month\u2019s interest the balance grows forever — the tool flags it in red and shows the break-even payment instead of a fake payoff date.' },
        { icon: Receipt, title: 'True Cost of the Minimum', desc: 'A side stat card always shows both modes at once, so you can see the months added and the dollars of extra interest the minimum habit quietly costs you.' },
        { icon: Percent, title: 'Live Comparison Chart', desc: 'Months-to-debt-free and total-interest bars re-draw on every keystroke — drag the payment up and watch the interest bar collapse in real time.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Receipt, title: '1. Enter Balance & APR', desc: 'Type your current statement balance and the card\u2019s purchase APR — the rate printed on your statement, e.g. 18.9.' },
        { icon: Percent, title: '2. Pick a Payment Mode', desc: 'Choose a fixed monthly payment, or the minimum-payment rule: percent of balance with a dollar floor, recomputed each month.' },
        { icon: TrendingDown, title: '3. Compare & Adjust', desc: 'Read months to debt-free and total interest, then compare against the other mode and raise the payment until the cost looks right.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Balance */}
              <div>
                <label htmlFor="cc-balance" className={LABEL_CLS}>Card Balance ($)</label>
                <div className="relative">
                  <CreditCard className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <NumberInput
                    id="cc-balance"
                    type="number" inputMode="decimal" step="0.01" min={0}
                    value={balance || ''}
                    onChange={(e) => setBalance(parseNum(e.target.value))}
                    className="h-11 pl-8 text-sm"
                    placeholder="5000"
                  />
                </div>
              </div>

              {/* APR */}
              <div>
                <label htmlFor="cc-apr" className={LABEL_CLS}>Purchase APR (%)</label>
                <div className="relative">
                  <Percent className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <NumberInput
                    id="cc-apr"
                    type="number" inputMode="decimal" step="0.1" min={0}
                    value={apr || ''}
                    onChange={(e) => setApr(parseNum(e.target.value))}
                    className="h-11 pl-8 text-sm"
                    placeholder="18.9"
                  />
                </div>
              </div>

              {/* Mode */}
              <div>
                <label htmlFor="cc-mode" className={LABEL_CLS}>Payment Mode</label>
                <Select value={mode} onValueChange={(v) => setMode(v === 'minimum' ? 'minimum' : 'fixed')}>
                  <SelectTrigger id="cc-mode" className="h-11 w-full text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fixed">Fixed Payment</SelectItem>
                    <SelectItem value="minimum">Minimum Payment</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {mode === 'fixed' ? (
                <div>
                  <label htmlFor="cc-fixed" className={LABEL_CLS}>Fixed Monthly Payment ($)</label>
                  <NumberInput
                    id="cc-fixed"
                    type="number" inputMode="decimal" step="1" min={0}
                    value={fixedPayment || ''}
                    onChange={(e) => setFixedPayment(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="150"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cc-minpct" className={LABEL_CLS}>Minimum (% of Balance)</label>
                    <NumberInput
                      id="cc-minpct"
                      type="number" inputMode="decimal" step="0.1" min={0}
                      value={minPct || ''}
                      onChange={(e) => setMinPct(parseNum(e.target.value))}
                      className="h-11 text-sm"
                      placeholder="2.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="cc-minfloor" className={LABEL_CLS}>Minimum Floor ($)</label>
                    <NumberInput
                      id="cc-minfloor"
                      type="number" inputMode="decimal" step="1" min={0}
                      value={minFloor || ''}
                      onChange={(e) => setMinFloor(parseNum(e.target.value))}
                      className="h-11 text-sm"
                      placeholder="35"
                    />
                  </div>
                </div>
              )}

              {/* Live stat cards for the chosen mode */}
              <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Debt-Free In</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">
                    {chosenInvalid ? '—' : fmtMonths(chosenMonths)}
                  </div>
                  <div className="text-[9px] text-muted-foreground/70">{mode === 'fixed' ? 'fixed plan' : 'minimum plan'}</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Interest</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">
                    {chosenInterest === null || chosenInvalid ? '—' : fmtUSD(chosenInterest)}
                  </div>
                  <div className="text-[9px] text-muted-foreground/70">at {apr || 0}% APR</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Paid</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">
                    {chosenTotalPaid === null || chosenInvalid ? '—' : fmtUSD(chosenTotalPaid)}
                  </div>
                  <div className="text-[9px] text-muted-foreground/70">principal + interest</div>
                </div>
              </div>

              {/* Invalid state — payment never covers interest */}
              {chosenInvalid && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-600 dark:text-red-400">
                  {mode === 'fixed' ? (
                    <>
                      <span className="font-bold">This payment never covers the interest.</span> One month of interest on {fmtUSD(bal)} at {apr || 0}% APR is {fmtUSD(fixed.breakEvenPayment)} — pay more than that every month or the balance grows instead of shrinking.
                    </>
                  ) : (
                    <>
                      <span className="font-bold">The minimum never clears this balance.</span> With {minPct}% of the balance (floor {fmtUSD(minFloor)}) against {apr || 0}% APR compounding monthly, the debt was still unpaid after the full 1,200-month (100-year) simulation — effectively never. Raise the floor above {fmtUSD(bal * monthlyRate)} per month.
                    </>
                  )}
                </div>
              )}

              {/* Compare card — fixed vs minimum side stat */}
              <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
                <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Mode Comparison</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-md border border-border/40 bg-background/60 px-3 py-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-foreground">Fixed</div>
                    <div className="mt-0.5 text-[12px] font-semibold tabular-nums text-muted-foreground">
                      {fixed.months === null ? 'Never pays off' : `${fixed.months} mo · ${fmtUSD(fixed.interest ?? 0)} interest`}
                    </div>
                  </div>
                  <div className="rounded-md border border-border/40 bg-background/60 px-3 py-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-foreground">Minimum</div>
                    <div className="mt-0.5 text-[12px] font-semibold tabular-nums text-muted-foreground">
                      {minimum.stuck ? 'Never pays off' : `${minimum.months} mo · ${fmtUSD(minimum.interest)} interest`}
                    </div>
                  </div>
                </div>
              </div>

              {/* Summary note */}
              {!chosenInvalid && bal > 0 && (
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  <span className="font-bold text-foreground">{fmtUSD(bal)}</span> at{' '}
                  <span className="font-bold text-foreground">{apr || 0}% APR</span> with a{' '}
                  <span className="font-bold text-signal">{modeLabel}</span> payment clears the debt in{' '}
                  <span className="font-bold text-foreground">{fmtMonths(chosenMonths)}</span> and costs{' '}
                  <span className="font-bold text-signal">{fmtUSD(chosenInterest ?? 0)}</span> in interest.
                  {!minimum.stuck && fixed.months !== null && fixed.months < minimum.months && (
                    <> The minimum stretches that by <span className="font-bold text-foreground">{minimum.months - fixed.months} months</span> and {fmtUSD((minimum.interest ?? 0) - (fixed.interest ?? 0))} of extra interest.</>
                  )}
                </p>
              )}
              {bal <= 0 && (
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  Balance is zero — nothing to pay off. Enter a card balance to model a payoff plan.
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
                <CompareBars ariaLabel={`Horizontal bar chart comparing months to pay off ${fmtUSD(bal)} with a fixed payment versus the minimum payment`} rows={monthsRows} />
              </div>
              <div>
                <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">Total interest paid</div>
                <CompareBars ariaLabel={`Horizontal bar chart comparing total interest paid on ${fmtUSD(bal)} with a fixed payment versus the minimum payment`} rows={interestRows} />
              </div>
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — each pair of bars stacks the fixed-payment plan against the minimum-payment plan for the same balance and APR.
            </p>
          </div>
        </div>
      }
    />
  );
}
