'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { CalendarRange, CreditCard, TrendingDown, Scale } from '@/components/shared/sprite-icons';

/**
 * Credit Cards Payoff Calculator — avalanche vs snowball over 3 cards.
 *
 * Month-by-month simulation (cap 600), order recomputed every month:
 *   - every card accrues interest first: balance += balance × APR/100/12
 *   - non-target cards pay minimums: max(2% × balance, $25), capped at balance
 *   - the target card (highest APR = avalanche, smallest balance = snowball)
 *     receives the entire budget surplus: budget − actual minimums spent
 *   - if the surplus cannot cover the target's interest, the plan fails
 */

interface Props { faqs: { q: string; a: string }[] }

interface CardInput { bal: number; apr: number }

interface StrategyResult {
  months: number | null;
  interest: number | null;
  fail: boolean;
  payMonths: number[]; // payoff month per card index, 0 = never paid
}

function fmtUSD(n: number | null): string {
  if (n === null || !isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n);
}

const MIN_PCT = 2;      // 2% of balance
const MIN_FLOOR = 25;   // $25 minimum
const CAP = 600;        // simulation month cap

function runStrategy(cards: CardInput[], budget: number, strategy: 'avalanche' | 'snowball'): StrategyResult {
  const st = cards.map((c) => ({ bal: Math.max(0, c.bal), apr: Math.max(0, c.apr), payMonth: 0 }));
  const anyDebt = st.some((c) => c.bal > 0.005);
  if (!anyDebt) return { months: 0, interest: 0, fail: false, payMonths: st.map(() => 0) };
  let ti = 0;
  let months = 0;
  let fail = false;
  for (let m = 1; m <= CAP; m++) {
    const alive = st.map((c, idx) => ({ c, idx })).filter((x) => x.c.bal > 0.005);
    if (alive.length === 0) break;
    months = m;
    // Recompute order every month: avalanche = highest APR first, snowball = smallest balance first.
    const order = alive.slice().sort((a, b) =>
      strategy === 'avalanche' ? b.c.apr - a.c.apr : a.c.bal - b.c.bal,
    );
    const target = order[0];
    let spent = 0;
    // Minimums on the others (payment capped at the balance — no overpay).
    for (const { c, idx } of alive) {
      if (idx === target.idx) continue;
      const interest = c.bal * (c.apr / 100 / 12);
      const pay = Math.max((MIN_PCT / 100) * c.bal, MIN_FLOOR);
      if (pay <= interest) { fail = true; break; } // this minimum never covers its interest
      c.bal += interest;
      ti += interest;
      const applied = Math.min(pay, c.bal);
      c.bal -= applied;
      spent += applied;
      if (c.bal <= 0.005) { c.bal = 0; c.payMonth = m; }
    }
    if (fail) break;
    // All surplus to the target card.
    const surplus = budget - spent;
    const tInterest = target.c.bal * (target.c.apr / 100 / 12);
    if (surplus <= tInterest) { fail = true; break; }
    target.c.bal += tInterest;
    ti += tInterest;
    target.c.bal -= Math.min(surplus, target.c.bal);
    if (target.c.bal <= 0.005) { target.c.bal = 0; target.c.payMonth = m; }
  }
  const done = !fail && st.every((c) => c.bal <= 0.005);
  return {
    months: done ? months : null,
    interest: done ? ti : null,
    fail: fail || !done,
    payMonths: st.map((c) => c.payMonth),
  };
}

const LABEL_CLS = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

export default function CreditCardPayoffCalculatorClient({ faqs }: Props) {
  const [c1Bal, setC1Bal] = useState<number>(3000);
  const [c1Apr, setC1Apr] = useState<number>(22.9);
  const [c2Bal, setC2Bal] = useState<number>(6000);
  const [c2Apr, setC2Apr] = useState<number>(19.9);
  const [c3Bal, setC3Bal] = useState<number>(2500);
  const [c3Apr, setC3Apr] = useState<number>(14.9);
  const [budget, setBudget] = useState<number>(300);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const cards: CardInput[] = useMemo(
    () => [
      { bal: Math.max(0, c1Bal), apr: Math.max(0, c1Apr) },
      { bal: Math.max(0, c2Bal), apr: Math.max(0, c2Apr) },
      { bal: Math.max(0, c3Bal), apr: Math.max(0, c3Apr) },
    ],
    [c1Bal, c1Apr, c2Bal, c2Apr, c3Bal, c3Apr],
  );
  const b = Math.max(0, budget);

  const { avalanche, snowball } = useMemo(
    () => ({ avalanche: runStrategy(cards, b, 'avalanche'), snowball: runStrategy(cards, b, 'snowball') }),
    [cards, b],
  );

  // Winner: fewer months; tie broken by lower interest.
  const winner = useMemo(() => {
    if (avalanche.months === null && snowball.months === null) return null;
    if (avalanche.months === null) return 'snowball' as const;
    if (snowball.months === null) return 'avalanche' as const;
    if (avalanche.months !== snowball.months) return avalanche.months < snowball.months ? ('avalanche' as const) : ('snowball' as const);
    return (avalanche.interest ?? 0) <= (snowball.interest ?? 0) ? ('avalanche' as const) : ('snowball' as const);
  }, [avalanche, snowball]);

  const winMonths = winner === 'avalanche' ? avalanche.months : winner === 'snowball' ? snowball.months : null;
  const loseMonths = winner === 'avalanche' ? snowball.months : winner === 'snowball' ? avalanche.months : null;
  const savings = winner === null
    ? null
    : Math.abs((avalanche.interest ?? 0) - (snowball.interest ?? 0));
  const monthsSaved = winner === null || winMonths === null || loseMonths === null ? null : Math.abs(loseMonths - winMonths);

  // Per-card payoff order under the avalanche plan.
  const avalancheOrder = useMemo(() => {
    if (avalanche.months === null) return null;
    return cards
      .map((c, idx) => ({ idx, ...c, payMonth: avalanche.payMonths[idx] }))
      .filter((c) => c.bal > 0)
      .sort((a, z) => a.payMonth - z.payMonth);
  }, [avalanche, cards]);

  const totalDebt = cards.reduce((s, c) => s + c.bal, 0);
  const minTotal = cards.filter((c) => c.bal > 0).reduce((s, c) => s + Math.max((MIN_PCT / 100) * c.bal, MIN_FLOOR), 0);

  const monthRows = [
    { label: 'Avalanche', value: avalanche.months ?? 0, formatted: avalanche.months === null ? '—' : `${avalanche.months} mo`, color: CHART_PRIMARY },
    { label: 'Snowball', value: snowball.months ?? 0, formatted: snowball.months === null ? '—' : `${snowball.months} mo`, color: CHART_SIGNAL },
  ];
  const interestRows = [
    { label: 'Avalanche', value: avalanche.interest ?? 0, formatted: fmtUSD(avalanche.interest), color: CHART_PRIMARY },
    { label: 'Snowball', value: snowball.interest ?? 0, formatted: fmtUSD(snowball.interest), color: CHART_SIGNAL },
  ];

  const cardFields: Array<{ idx: number; bal: number; setBal: (v: number) => void; apr: number; setApr: (v: number) => void }> = [
    { idx: 1, bal: c1Bal, setBal: setC1Bal, apr: c1Apr, setApr: setC1Apr },
    { idx: 2, bal: c2Bal, setBal: setC2Bal, apr: c2Apr, setApr: setC2Apr },
    { idx: 3, bal: c3Bal, setBal: setC3Bal, apr: c3Apr, setApr: setC3Apr },
  ];

  const strategyCard = (name: string, r: StrategyResult, isWinner: boolean) => (
    <div className={`rounded-lg border px-3 py-3 ${isWinner ? 'border-signal/50 bg-signal/5' : 'border-border/40 bg-muted/30'}`}>
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-foreground">{name}</span>
        {isWinner && <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">Winner</span>}
        {r.fail && <span className="rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-red-600 dark:text-red-400">Fails</span>}
      </div>
      <div className="mt-1.5 break-all text-[15px] sm:text-lg font-bold tabular-nums text-signal">
        {r.months === null ? '—' : `${r.months} mo`}
      </div>
      <div className="text-[9px] text-muted-foreground/70">debt-free in · interest {fmtUSD(r.interest)}</div>
    </div>
  );

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Credit Cards Payoff Calculator"
      seoTitle="Credit Cards Payoff Calculator"
      seoDescription="Avalanche vs snowball payoff plans for three cards on one monthly budget."
      icon={CalendarRange}
      statusNote="100% on-device"
      tagline="One budget, three cards — find the order that clears them fastest."
      features={[
        { icon: CalendarRange, title: 'True Month-by-Month Simulation', desc: 'Every month each card accrues APR ÷ 12 interest, non-target cards pay 2%-of-balance minimums ($25 floor), and the re-computed order decides where your surplus lands — capped at 600 months.' },
        { icon: Scale, title: 'Avalanche vs Snowball Head-to-Head', desc: 'Both strategies run on the same budget and the same cards, with a winner chip showing which plan finishes sooner and exactly how many dollars of interest it saves.' },
        { icon: CreditCard, title: 'Per-Card Payoff Order', desc: 'See the avalanche kill order: which card dies first, which drags to the final month, and the payoff month for each card as the surplus snowballs forward.' },
        { icon: TrendingDown, title: 'Failure Detection', desc: 'If the budget cannot even cover the interest being charged — or a 2% minimum cannot cover its own card\u2019s interest — the plan is flagged in red, never faked.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: CreditCard, title: '1. Enter Your Cards', desc: 'Fill in each card\u2019s balance and APR (defaults show a typical 3-card situation). Leave a balance at 0 if you have fewer cards.' },
        { icon: CalendarRange, title: '2. Set the Monthly Budget', desc: 'Enter the total you can commit each month — it must at least cover the minimums plus the highest card\u2019s monthly interest.' },
        { icon: Scale, title: '3. Compare the Plans', desc: 'Read months-to-debt-free and total interest for avalanche (highest APR first) vs snowball (smallest balance first), then follow the winner\u2019s kill order.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Three card inputs */}
              {cardFields.map((f) => (
                <div key={f.idx} className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    <CreditCard className="h-3.5 w-3.5" /> Card {f.idx}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor={`cp-bal-${f.idx}`} className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground block">Balance ($)</label>
                      <NumberInput
                        id={`cp-bal-${f.idx}`}
                        type="number" inputMode="decimal" step="0.01" min={0}
                        value={f.bal || ''}
                        onChange={(e) => f.setBal(parseNum(e.target.value))}
                        className="h-10 text-sm"
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <label htmlFor={`cp-apr-${f.idx}`} className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground block">APR (%)</label>
                      <NumberInput
                        id={`cp-apr-${f.idx}`}
                        type="number" inputMode="decimal" step="0.1" min={0}
                        value={f.apr || ''}
                        onChange={(e) => f.setApr(parseNum(e.target.value))}
                        className="h-10 text-sm"
                        placeholder="0"
                      />
                    </div>
                  </div>
                </div>
              ))}

              {/* Budget */}
              <div>
                <label htmlFor="cp-budget" className={LABEL_CLS}>Total Monthly Budget ($)</label>
                <NumberInput
                  id="cp-budget"
                  type="number" inputMode="decimal" step="1" min={0}
                  value={budget || ''}
                  onChange={(e) => setBudget(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="300"
                />
                <p className="mt-1 text-[10px] text-muted-foreground/70">
                  Minimums due at defaults: {fmtUSD(minTotal)} per month — the rest becomes your surplus payment.
                </p>
              </div>

              {/* Strategy result cards */}
              <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                {strategyCard('Avalanche', avalanche, winner === 'avalanche')}
                {strategyCard('Snowball', snowball, winner === 'snowball')}
              </div>

              {/* Winner note */}
              {winner !== null && savings !== null ? (
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  <span className="font-bold text-foreground">{winner === 'avalanche' ? 'Avalanche' : 'Snowball'}</span> wins on these inputs — debt-free{' '}
                  {monthsSaved && monthsSaved > 0 ? <><span className="font-bold text-signal">{monthsSaved} month{monthsSaved > 1 ? 's' : ''}</span> sooner </> : 'in the same number of months '}
                  and saves <span className="font-bold text-signal">{fmtUSD(savings)}</span> in interest.
                  Both plans attack {fmtUSD(totalDebt)} of debt on a {fmtUSD(b)} monthly budget.
                </p>
              ) : (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-600 dark:text-red-400">
                  <span className="font-bold">This budget can never pay off these cards.</span> Raise the budget above the total monthly interest (or above each card&rsquo;s minimum-plus-interest) and the simulation will find a payoff path.
                </div>
              )}

              {/* Per-card payoff order (avalanche) */}
              {avalancheOrder && (
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Avalanche Payoff Order</div>
                  <ol className="space-y-1.5">
                    {avalancheOrder.map((c, i) => (
                      <li key={c.idx} className="flex items-baseline justify-between gap-2 text-[12px]">
                        <span className="font-semibold text-foreground">{i + 1}. Card {c.idx + 1}</span>
                        <span className="tabular-nums text-muted-foreground">
                          {fmtUSD(c.bal)} @ {c.apr}% — paid off month {c.payMonth || avalanche.months}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-6 py-2">
              <div>
                <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">Months to debt-free</div>
                <CompareBars ariaLabel="Horizontal bar chart comparing months to debt-free for the avalanche versus the snowball payoff strategy" rows={monthRows} />
              </div>
              <div>
                <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">Total interest paid</div>
                <CompareBars ariaLabel="Horizontal bar chart comparing total interest paid under the avalanche versus the snowball payoff strategy" rows={interestRows} />
              </div>
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — both bars re-simulate every month on identical inputs, so the gap between them is pure strategy.
            </p>
          </div>
        </div>
      }
    />
  );
}
