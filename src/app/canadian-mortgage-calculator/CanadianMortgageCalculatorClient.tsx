'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, DonutChart, GrowthLineChart, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { House, PiggyBank, Percent, CalendarRange, Clock, Zap, LineChart, Landmark } from '@/components/shared/sprite-icons';

/**
 * Canadian Mortgage Calculator — payments under the Canadian semi-annual
 * compounding convention (federal Interest Act): posted annual rates compound
 * twice a year while payments run monthly or faster.
 *
 *   effective monthly rate    i  = (1 + r/2)^(1/6) − 1    (r = posted rate, decimal)
 *   effective bi-weekly rate  i2 = (1 + r/2)^(2/26) − 1   (same convention, 26 periods/yr)
 *   payment = P·i / (1 − (1+i)^−n)                          (n = amortization periods)
 *   effective annual rate  EAR = (1 + r/2)² − 1
 *
 * Accelerated bi-weekly charges half the monthly payment 26 times a year
 * (13 monthly-equivalent payments per year); its payoff is simulated
 * payment-by-payment, exactly like a lender applies it.
 *
 * NOTE: the shared finance-math helpers (amortizationPayment etc.) assume
 * nominal r/periodsPerYear periodic compounding, which does NOT match the
 * Canadian semi-annual convention — the rate conversion is implemented
 * LOCALLY in this file on purpose. Do not swap in the shared helper.
 *
 * Verification (default example): C$500,000 price, C$100,000 down (20%),
 * 5.14% posted, 25-year amortization, monthly payments →
 *   loan P = C$400,000
 *   i = (1 + 0.0514/2)^(1/6) − 1 = 0.0042381735  (0.42381735% per month)
 *   payment = 400,000 × i / (1 − (1+i)^−300) = C$2,358.40
 *   EAR = (1.0257)² − 1 = 5.2060% → 5.21%
 *   total interest (monthly) ≈ C$307,520; accelerated bi-weekly
 *   (C$1,179.20 × 26/yr) pays off in 557 periods ≈ 21 yr 5 mo, saving
 *   ≈ 43 months and ≈ C$50,849 of interest.
 */

type Freq = 'monthly' | 'biweekly' | 'accel-biweekly' | 'weekly';
type DownMode = 'amount' | 'percent';

const FREQ_PER_YEAR: Record<Freq, number> = { monthly: 12, biweekly: 26, 'accel-biweekly': 26, weekly: 52 };

const PAYMENT_LABEL: Record<Freq, string> = {
  monthly: 'Monthly Payment',
  biweekly: 'Bi-weekly Payment',
  'accel-biweekly': 'Accelerated Bi-weekly Payment',
  weekly: 'Weekly Payment',
};

const PAYMENT_SUB: Record<Freq, string> = {
  monthly: '12 payments a year',
  biweekly: '26 payments a year',
  'accel-biweekly': 'half the monthly, 26 a year',
  weekly: '52 payments a year',
};

const FREQ_NAME: Record<Freq, string> = {
  monthly: 'monthly',
  biweekly: 'bi-weekly',
  'accel-biweekly': 'accelerated bi-weekly',
  weekly: 'weekly',
};

function parseNum(s: string): number {
  if (s === '') return 0;
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

function fmtCAD(n: number, digits = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-CA', {
    style: 'currency', currency: 'CAD',
    minimumFractionDigits: digits, maximumFractionDigits: digits,
  }).format(n);
}

function fmtPct(n: number, digits = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${parseFloat(n.toFixed(digits))}%`;
}

function fmtMonths(m: number): string {
  if (!isFinite(m) || m <= 0) return '—';
  const mm = Math.round(m);
  const y = Math.floor(mm / 12);
  const mo = mm % 12;
  if (y === 0) return `${mo} mo`;
  return mo === 0 ? `${y} yr` : `${y} yr ${mo} mo`;
}

/**
 * Canadian rate conversion — a posted annual rate compounds every six months,
 * so a period covering 1/k of a year grows the balance by (1 + r/2)^(2/k·periods).
 * For k periods per year: i = (1 + r/2)^(2/k) − 1. Monthly (k = 12) gives the
 * classic (1 + r/2)^(1/6) − 1.
 */
function canadianPeriodicRate(annualRatePct: number, periodsPerYear: number): number {
  return Math.pow(1 + annualRatePct / 200, 2 / periodsPerYear) - 1;
}

function canadianMonthlyRate(annualRatePct: number): number {
  return canadianPeriodicRate(annualRatePct, 12);
}

/** Standard annuity payment at an already-converted periodic rate i. */
function annuityPayment(principal: number, i: number, n: number): number {
  if (principal <= 0 || n <= 0) return 0;
  if (i === 0) return principal / n;
  return (principal * i) / (1 - Math.pow(1 + i, -n));
}

export interface SimResult {
  ok: boolean;
  /** periods actually needed to reach zero */
  periods: number;
  totalInterest: number;
  /** balance at the start of year 0, 1, 2, … — zeros once paid off */
  yearly: number[];
}

/**
 * Payment-by-payment simulation at an already-converted periodic rate.
 * Records the balance at each anniversary (every `periodsPerYear` payments)
 * so the monthly and accelerated series can share one year axis.
 */
function simulateSchedule(principal: number, i: number, payment: number, periodsPerYear: number, spanYears: number): SimResult {
  const yearly = new Array<number>(spanYears + 1).fill(0);
  yearly[0] = Math.max(0, principal);
  if (principal <= 0 || payment <= 0 || spanYears < 1) {
    return { ok: false, periods: 0, totalInterest: 0, yearly };
  }
  if (i > 0 && payment <= principal * i) {
    return { ok: false, periods: 0, totalInterest: 0, yearly }; // never amortizes
  }
  const cap = spanYears * periodsPerYear + periodsPerYear; // one year of headroom
  let bal = principal;
  let totalInterest = 0;
  let period = 0;
  while (bal > 0.005 && period < cap) {
    period += 1;
    const interest = bal * i;
    let principalPart = payment - interest;
    if (principalPart <= 0) return { ok: false, periods: period, totalInterest, yearly };
    if (principalPart > bal) principalPart = bal; // prorate the final payment
    bal -= principalPart;
    totalInterest += interest;
    if (period % periodsPerYear === 0) yearly[period / periodsPerYear] = Math.max(0, bal);
  }
  if (bal > 0.005) return { ok: false, periods: period, totalInterest, yearly };
  return { ok: true, periods: period, totalInterest, yearly };
}

/** Canadian minimum down payment bands (informational guidance, not advice). */
function minimumDownPayment(price: number): number {
  if (price < 500000) return price * 0.05;
  if (price < 1000000) return 25000 + (price - 500000) * 0.10;
  return price * 0.20;
}

function minDownBandText(price: number): string {
  if (price < 500000) return '5% of the purchase price below the C$500,000 threshold';
  if (price < 1000000) return '5% of the first C$500,000 plus 10% of the amount above it (C$500,000 to C$999,999)';
  return '20% of the purchase price at C$1,000,000 and above';
}

interface Props { faqs: { q: string; a: string }[] }

export default function CanadianMortgageCalculatorClient({ faqs }: Props) {
  const [homePrice, setHomePrice] = useState<number>(500000);
  const [downMode, setDownMode] = useState<DownMode>('amount');
  const [downValue, setDownValue] = useState<number>(100000);
  const [ratePct, setRatePct] = useState<number>(5.14);
  const [years, setYears] = useState<number>(25);
  const [freq, setFreq] = useState<Freq>('monthly');

  // Toggling the unit converts the current value so the loan stays put.
  const changeDownMode = (v: string) => {
    const next = v as DownMode;
    if (next === downMode) return;
    const price = Math.max(0, homePrice);
    if (next === 'percent') setDownValue(price > 0 ? (downValue / price) * 100 : 0);
    else setDownValue((downValue / 100) * price);
    setDownMode(next);
  };

  const calc = useMemo(() => {
    const price = Math.max(0, homePrice);
    const amortYears = Math.min(30, Math.max(5, Math.round(years)));
    const perYear = FREQ_PER_YEAR[freq];
    const downDollars = downMode === 'amount'
      ? Math.max(0, downValue)
      : price * (Math.max(0, downValue) / 100);
    const loan = price - downDollars;
    const minDown = minimumDownPayment(price);

    const invalid = {
      ok: false as const,
      err: 'Enter a home price above zero and a down payment smaller than the price.',
      price, downDollars, loan, amortYears, perYear, minDown,
      belowMin: false, monthlyPayment: NaN, freqPayment: NaN,
      totalInterest: NaN, totalCost: NaN, payoffMonths: NaN, principalShare: NaN,
      earPct: NaN, monthlyRatePct: NaN,
      monthlyYearly: [] as number[], accelYearly: [] as number[],
      accelPayoffMonths: NaN, monthsSaved: NaN, interestSaved: NaN,
    };

    if (!(price > 0 && loan > 0 && ratePct >= 0 && ratePct < 100)) return invalid;

    // Amortization is labelled 5–30 years — reject out-of-range entries instead of
    // silently computing on a clamped term the user never asked for.
    if (!(years >= 5 && years <= 30 && years === Math.round(years))) {
      return { ...invalid, err: 'Choose an amortization between 5 and 30 whole years.' };
    }

    const iMonthly = canadianMonthlyRate(ratePct);
    const monthlyPayment = annuityPayment(loan, iMonthly, amortYears * 12);
    const accelPayment = monthlyPayment / 2;
    const freqPayment = freq === 'accel-biweekly'
      ? accelPayment
      : annuityPayment(loan, canadianPeriodicRate(ratePct, perYear), amortYears * perYear);

    // Monthly vs accelerated bi-weekly share one year axis for the balance chart.
    const monthlySim = simulateSchedule(loan, iMonthly, monthlyPayment, 12, amortYears);
    const accelSim = simulateSchedule(loan, canadianPeriodicRate(ratePct, 26), accelPayment, 26, amortYears);
    const selSim = freq === 'monthly'
      ? monthlySim
      : freq === 'accel-biweekly'
        ? accelSim
        : simulateSchedule(loan, canadianPeriodicRate(ratePct, perYear), freqPayment, perYear, amortYears);

    if (!(monthlySim.ok && accelSim.ok && selSim.ok)) {
      return { ...invalid, err: 'This rate and amortization combination never pays off — check the numbers and try again.' };
    }

    const totalInterest = selSim.totalInterest;
    const totalCost = loan + totalInterest;
    const payoffMonths = (selSim.periods * 12) / perYear;
    const accelPayoffMonths = (accelSim.periods * 12) / 26;
    const monthsSaved = amortYears * 12 - accelPayoffMonths;
    const interestSaved = monthlySim.totalInterest - accelSim.totalInterest;
    const principalShare = totalCost > 0 ? Math.round((loan / totalCost) * 100) : 0;
    const earPct = (Math.pow(1 + ratePct / 200, 2) - 1) * 100;
    const monthlyRatePct = iMonthly * 100;
    const downPct = (downDollars / price) * 100;

    return {
      ok: true as const,
      err: '',
      price, downDollars, loan, amortYears, perYear, minDown,
      belowMin: downDollars < minDown - 0.005,
      monthlyPayment, freqPayment, totalInterest, totalCost, payoffMonths, principalShare,
      earPct, monthlyRatePct, downPct,
      monthlyYearly: monthlySim.yearly, accelYearly: accelSim.yearly,
      accelPayoffMonths, monthsSaved, interestSaved,
    };
  }, [homePrice, downMode, downValue, ratePct, years, freq]);

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';
  const statCls = 'rounded-lg border border-border/40 bg-muted/30 px-3 py-3';
  const statLabelCls = 'text-[9px] font-semibold text-muted-foreground uppercase tracking-wider';
  const statSubCls = 'text-[9px] text-muted-foreground/70';
  const amberHeading = 'text-amber-700 dark:text-amber-400';

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Canadian Mortgage Calculator"
      seoTitle="Canadian Mortgage Calculator"
      seoDescription="Home price, down payment, posted rate, and frequency in — Canadian mortgage payment, total interest, and payoff time out, with semi-annual compounding done right."
      icon={House}
      statusNote="100% on-device"
      tagline="Canadian mortgage payments with true semi-annual compounding, accelerated bi-weekly savings, and C$ totals."
      features={[
        { icon: Landmark, title: 'True Semi-Annual Compounding', desc: 'Canadian posted rates compound twice a year by convention. The tool converts them exactly — an effective monthly rate of (1 + r/2)^(1/6) − 1, not the US-style r/12 — so payments match what lenders actually charge.' },
        { icon: CalendarRange, title: 'Four Payment Frequencies', desc: 'Monthly, bi-weekly, accelerated bi-weekly, and weekly — each computed on its own Canadian-converted periodic rate, with total interest and payoff time for the schedule you plan to run.' },
        { icon: Zap, title: 'Accelerated Savings, Quantified', desc: 'Half the monthly payment every two weeks means 13 monthly-equivalent payments a year. The tool measures exactly how many months that shaves off the amortization and how much interest it deletes.' },
        { icon: LineChart, title: 'Balance Chart & Cost Split', desc: 'A two-line balance chart overlays monthly versus accelerated bi-weekly payoff on the same year axis, and a live donut splits every dollar of total cost between capital and interest.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: PiggyBank, title: '1. Price & Down Payment', desc: 'Enter the home price, then the down payment in dollars or as a percent — the guidance panel flags the minimum down payment band for your price as general information.' },
        { icon: Percent, title: '2. Rate & Amortization', desc: 'Type the posted annual rate and set an amortization from 5 to 30 years — insured purchases with under 20% down are commonly capped at 25, which the panel reminds you of.' },
        { icon: Clock, title: '3. Choose a Frequency', desc: 'Pick monthly, bi-weekly, accelerated bi-weekly, or weekly and read the payment, payoff time, and totals — then compare the two balance lines to see what acceleration buys.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + live results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cm-price" className={labelCls}>Home Price (C$)</label>
                    <NumberInput id="cm-price" type="number" inputMode="decimal" step="1000" min={0}
                      value={homePrice || ''}
                      onChange={(e) => setHomePrice(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="500000" />
                  </div>
                  <div>
                    <label htmlFor="cm-down" className={labelCls}>Down Payment</label>
                    <div className="flex gap-2">
                      <NumberInput id="cm-down" type="number" inputMode="decimal"
                        step={downMode === 'amount' ? '1000' : '1'} min={0}
                        value={downValue || ''}
                        onChange={(e) => setDownValue(Math.max(0, parseNum(e.target.value)))}
                        className="h-11 min-w-0 flex-1 text-sm" placeholder="100000" />
                      <Select value={downMode} onValueChange={changeDownMode}>
                        <SelectTrigger aria-label="Down payment unit" className="h-11 w-[72px] shrink-0 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="amount">C$</SelectItem>
                          <SelectItem value="percent">%</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cm-rate" className={labelCls}>Posted Rate (% / yr)</label>
                    <NumberInput id="cm-rate" type="number" inputMode="decimal" step="0.05" min={0} max={99.99}
                      value={ratePct || ''}
                      onChange={(e) => setRatePct(Math.max(0, parseNum(e.target.value)))}
                      className="h-11 text-sm" placeholder="5.14" />
                  </div>
                  <div>
                    <label htmlFor="cm-years" className={labelCls}>Amortization (5–30 yrs)</label>
                    <NumberInput id="cm-years" type="number" inputMode="numeric" step="1" min={5} max={30}
                      value={years || ''}
                      onChange={(e) => setYears(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="25" />
                  </div>
                </div>

                <div>
                  <label htmlFor="cm-freq" className={labelCls}>Payment Frequency</label>
                  <Select value={freq} onValueChange={(v) => setFreq(v as Freq)}>
                    <SelectTrigger id="cm-freq" className="h-11 w-full text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly (12 payments / year)</SelectItem>
                      <SelectItem value="biweekly">Bi-weekly (26 payments / year)</SelectItem>
                      <SelectItem value="accel-biweekly">Accelerated bi-weekly (26 payments / year)</SelectItem>
                      <SelectItem value="weekly">Weekly (52 payments / year)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {!calc.ok ? (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                    <p className="text-[13px] font-semibold text-red-500">{calc.err}</p>
                  </div>
                ) : (
                  <>
                    {/* Live stat cards */}
                    <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4 sm:grid-cols-3">
                      <div className={statCls}>
                        <div className={statLabelCls}>Loan Amount</div>
                        <div className="mt-0.5 break-words text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtCAD(calc.loan, 0)}</div>
                        <div className={statSubCls}>price − down payment</div>
                      </div>
                      <div className={statCls}>
                        <div className={statLabelCls}>Down Payment</div>
                        <div className="mt-0.5 break-words text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtCAD(calc.downDollars, 0)}</div>
                        <div className={statSubCls}>{calc.downPct.toFixed(1)}% of price</div>
                      </div>
                      <div className={statCls}>
                        <div className={statLabelCls}>{PAYMENT_LABEL[freq]}</div>
                        <div className="mt-0.5 break-words text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtCAD(calc.freqPayment)}</div>
                        <div className={statSubCls}>{PAYMENT_SUB[freq]}</div>
                      </div>
                      <div className={statCls}>
                        <div className={statLabelCls}>Total Interest</div>
                        <div className="mt-0.5 break-words text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtCAD(calc.totalInterest, 0)}</div>
                        <div className={statSubCls}>over full amortization</div>
                      </div>
                      <div className={statCls}>
                        <div className={statLabelCls}>Total Cost</div>
                        <div className="mt-0.5 break-words text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtCAD(calc.totalCost, 0)}</div>
                        <div className={statSubCls}>principal + interest</div>
                      </div>
                      <div className={statCls}>
                        <div className={statLabelCls}>Payoff Time</div>
                        <div className="mt-0.5 break-words text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMonths(calc.payoffMonths)}</div>
                        <div className={statSubCls}>{freq === 'accel-biweekly' ? `≈ ${fmtMonths(calc.monthsSaved)} sooner than monthly` : 'fixed schedule to zero'}</div>
                      </div>
                    </div>

                    {/* Summary note */}
                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      {calc.ok && (
                        <>
                          A <span className="font-bold text-foreground">{fmtCAD(calc.loan, 0)}</span> mortgage at{' '}
                          <span className="font-bold text-foreground">{ratePct}%</span> posted compounds semi-annually into{' '}
                          <span className="font-bold text-signal">{fmtPct(calc.monthlyRatePct, 4)}</span> per month and{' '}
                          <span className="font-bold text-signal">{fmtPct(calc.earPct)}</span> a year effective. Paid{' '}
                          {FREQ_NAME[freq]}, the <span className="font-bold text-foreground">{fmtCAD(calc.freqPayment)}</span> payment
                          clears it in <span className="font-bold text-foreground">{fmtMonths(calc.payoffMonths)}</span> with{' '}
                          <span className="font-bold text-foreground">{fmtCAD(calc.totalInterest, 0)}</span> of interest —{' '}
                          <span className="font-bold text-foreground">{fmtCAD(calc.totalCost, 0)}</span> all-in.{' '}
                          {freq === 'accel-biweekly' ? (
                            <>Dropping back to plain monthly payments would stretch payoff by{' '}
                              <span className="font-bold text-signal">{fmtMonths(calc.monthsSaved)}</span> and add about{' '}
                              <span className="font-bold text-signal">{fmtCAD(calc.interestSaved, 0)}</span> of interest.</>
                          ) : (
                            <>Accelerated bi-weekly (<span className="font-bold text-foreground">{fmtCAD(calc.monthlyPayment / 2)}</span> every two
                              weeks) would finish <span className="font-bold text-signal">{fmtMonths(calc.monthsSaved)}</span> sooner and save
                              roughly <span className="font-bold text-signal">{fmtCAD(calc.interestSaved, 0)}</span> of interest.</>
                          )}
                        </>
                      )}
                    </p>
                  </>
                )}

                {/* Minimum down payment guidance — informational only */}
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
                  <div className="flex items-center gap-2">
                    <Landmark className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className={`font-mono text-[10px] font-bold uppercase tracking-[0.18em] ${amberHeading}`}>Minimum Down Payment — General Guidance</span>
                  </div>
                  <p className="mt-2 text-[12px] leading-relaxed text-foreground">
                    For a home priced <span className="font-bold">{fmtCAD(calc.price, 0)}</span>, the minimum down payment is{' '}
                    <span className="font-bold">{fmtCAD(calc.minDown, 0)}</span> — {minDownBandText(calc.price)}.
                    {calc.ok && (calc.belowMin ? (
                      <> <span className="font-bold text-red-500">A {fmtCAD(calc.downDollars, 0)} down payment sits below that minimum band.</span></>
                    ) : calc.downPct >= 20 ? (
                      <> Your {calc.downPct.toFixed(1)}% down payment clears the 20% mark, where mortgage default insurance is typically not required.</>
                    ) : (
                      <> Down payments under 20% usually require mortgage default insurance, added on top of the loan.</>
                    ))}
                  </p>
                  <p className={`mt-1.5 text-[11px] leading-relaxed ${amberHeading}`}>
                    Amortization can run up to 30 years, but insured purchases with under 20% down are commonly capped at 25.
                    General guidance only — not lending advice; confirm details with a lender.
                  </p>
                </div>
              </div>
            </div>

            {/* RIGHT — capital vs interest donut + rate readouts */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Capital vs Interest</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <DonutChart
                  ariaLabel={`Donut chart: capital is ${calc.ok ? calc.principalShare : 0}% of the total cost of this mortgage`}
                  segments={[
                    { label: 'Capital', value: calc.ok ? calc.loan : 0, formatted: fmtCAD(calc.ok ? calc.loan : 0, 0), color: CHART_INK },
                    { label: 'Interest', value: calc.ok ? calc.totalInterest : 0, formatted: fmtCAD(calc.ok ? calc.totalInterest : 0, 0), color: CHART_SIGNAL },
                  ]}
                  centerLabel="Capital share"
                  centerValue={calc.ok ? `${calc.principalShare}%` : '—'}
                />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                <div className={statCls}>
                  <div className={statLabelCls}>Effective Annual Rate</div>
                  <div className="mt-0.5 break-words text-[15px] sm:text-lg font-bold text-signal tabular-nums">{calc.ok ? fmtPct(calc.earPct) : '—'}</div>
                  <div className={statSubCls}>(1 + r/2)² − 1</div>
                </div>
                <div className={statCls}>
                  <div className={statLabelCls}>Effective Monthly Rate</div>
                  <div className="mt-0.5 break-words text-[15px] sm:text-lg font-bold text-signal tabular-nums">{calc.ok ? fmtPct(calc.monthlyRatePct, 4) : '—'}</div>
                  <div className={statSubCls}>(1 + r/2)^(1/6) − 1</div>
                </div>
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — the ring splits every dollar this mortgage will cost between the capital you borrowed and the interest the semi-annually compounded rate accrues.
              </p>
            </div>
          </div>

          {/* Balance chart — monthly vs accelerated bi-weekly on one year axis */}
          <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Balance Over Time — Monthly vs Accelerated Bi-weekly</ChartLabel>
            {calc.ok ? (
              <>
                <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CHART_INK }} aria-hidden="true" />
                    <span className="font-medium text-foreground">Monthly</span>
                    <span className="font-mono tabular-nums">payoff {fmtMonths(calc.payoffMonths)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CHART_SIGNAL }} aria-hidden="true" />
                    <span className="font-medium text-foreground">Accelerated bi-weekly</span>
                    <span className="font-mono tabular-nums">payoff {fmtMonths(calc.accelPayoffMonths)}</span>
                  </span>
                </div>
                <div className="grid gap-6 md:grid-cols-2">
                  <div>
                    <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Monthly payments</div>
                    <GrowthLineChart
                      points={calc.monthlyYearly}
                      color={CHART_INK}
                      height={150}
                      formatY={(n) => fmtCAD(n, 0)}
                      xLabels={['Year 0', `Year ${calc.amortYears}`]}
                      ariaLabel={`Line chart: mortgage balance falls from ${fmtCAD(calc.loan, 0)} to zero after ${calc.amortYears} years of monthly payments`}
                      baselineZero={true}
                    />
                  </div>
                  <div>
                    <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Accelerated bi-weekly payments</div>
                    <GrowthLineChart
                      points={calc.accelYearly}
                      color={CHART_SIGNAL}
                      height={150}
                      formatY={(n) => fmtCAD(n, 0)}
                      xLabels={['Year 0', `Year ${calc.amortYears}`]}
                      ariaLabel={`Line chart: mortgage balance falls from ${fmtCAD(calc.loan, 0)} to zero in about ${fmtMonths(calc.accelPayoffMonths)} with accelerated bi-weekly payments, ${fmtMonths(calc.monthsSaved)} sooner than monthly`}
                      baselineZero={true}
                    />
                  </div>
                </div>
                <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                  Both lines start at the same loan amount on the same year axis — the signal line reaches zero first, and that gap is exactly what acceleration buys.
                </p>
              </>
            ) : (
              <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                <LineChart className="mx-auto mb-2 h-6 w-6 text-muted-foreground/50" />
                <p className="text-[12px] text-muted-foreground">Enter a valid home price and down payment above to see the balance chart.</p>
              </div>
            )}
          </div>
        </div>
      }
    />
  );
}
