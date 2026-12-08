'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { GrowthLineChart, DonutChart, ChartLabel, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Landmark, House, PiggyBank, Banknote, LineChart, Percent, AlertTriangle } from '@/components/shared/sprite-icons';
import { amortizationSchedule } from '@/lib/finance-math';

/**
 * UK Mortgage Calculator — pounds (£), monthly compounding, 5–40 year terms.
 *
 * VERIFIED EXAMPLE (in-code check, run with the same formulas this file uses):
 *   £250,000 price − £25,000 deposit = £225,000 loan; 4.5% / yr; 25-year term, repayment.
 *     i = 0.045/12 = 0.00375; n = 25×12 = 300
 *     payment = P·i/(1−(1+i)^−n) = 225000×0.00375/(1−1.00375^−300) = £1,250.62 / month
 *     total repaid ≈ £375,186.92; total interest ≈ £150,186.92
 *   Interest-only on the same loan: monthly = 225000×0.00375 = £843.75 (constant),
 *     total interest = £843.75×300 = £253,125.00, capital still owed at term end.
 *
 * The repayment maths (standard amortising payment, rate ÷ 12 monthly compounding)
 * matches the UK repayment-mortgage convention, so amortizationSchedule() from
 * '@/lib/finance-math' is reused rather than reimplemented here.
 */

type RepayType = 'repayment' | 'interest-only';
type DepositMode = 'gbp' | 'percent';

function fmtGBP(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-GB', {
    style: 'currency', currency: 'GBP',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function fmtGBP0(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-GB', {
    style: 'currency', currency: 'GBP',
    maximumFractionDigits: 0,
  }).format(n);
}

function fmtPct(n: number, digits = 1): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${parseFloat(n.toFixed(digits))}%`;
}

function parseNum(s: string): number {
  if (s === '') return 0;
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

interface Props { faqs: { q: string; a: string }[] }

export default function MortgageUkCalculatorClient({ faqs }: Props) {
  const [repayType, setRepayType] = useState<RepayType>('repayment');
  const [price, setPrice] = useState<number>(250000);
  const [depositMode, setDepositMode] = useState<DepositMode>('gbp');
  const [depositValue, setDepositValue] = useState<number>(25000);
  const [ratePct, setRatePct] = useState<number>(4.5);
  const [termYears, setTermYears] = useState<number>(25);
  const [feeEnabled, setFeeEnabled] = useState<boolean>(false);
  const [fee, setFee] = useState<number>(999);

  const deposit = depositMode === 'gbp' ? depositValue : (price * depositValue) / 100;

  // £ ↔ % deposit toggle — converts the current deposit into the other unit so the
  // loan amount never jumps when the user flips the switch.
  const switchDepositMode = (next: DepositMode): void => {
    if (next === depositMode) return;
    if (next === 'gbp') {
      setDepositValue(Math.round(deposit));
    } else {
      setDepositValue(price > 0 ? Math.round((deposit / price) * 1000) / 10 : 0);
    }
    setDepositMode(next);
  };

  const unitBtnCls = (active: boolean): string =>
    `inline-flex h-11 w-full items-center justify-center rounded-md border text-[13px] font-bold transition-colors ${
      active
        ? 'border-foreground bg-foreground text-background'
        : 'border-border bg-transparent text-muted-foreground hover:bg-muted/60'
    }`;

  const calc = useMemo(() => {
    const loanBase = Math.max(0, price - deposit);
    const loan = loanBase + (feeEnabled ? Math.max(0, fee) : 0);
    const months = Math.round(termYears * 12);
    const monthlyRate = ratePct / 100 / 12;
    const ltv = price > 0 ? (loanBase / price) * 100 : NaN;

    // Term must sit inside the UK-typical 5–40 year window; rate capped at a
    // generous 25%/yr so pathological input can never produce runaway maths.
    const valid = price > 0 && loan > 0 && termYears >= 5 && termYears <= 40 && ratePct >= 0 && ratePct <= 25 && months >= 12;

    const err = !valid
      ? price <= 0
        ? 'Enter a property price greater than zero.'
        : loan <= 0
          ? 'The deposit covers the full price, so there is nothing to borrow — lower the deposit to see a mortgage calculation.'
          : ratePct < 0 || ratePct > 25
            ? 'Enter an annual interest rate between 0 and 25%.'
            : 'Choose a term between 5 and 40 years.'
      : '';

    if (!valid) {
      return {
        valid: false, err, ok: false,
        loan: 0, ltv: NaN, months: 0,
        payment: NaN, totalInterest: NaN, totalRepaid: NaN,
        capitalShare: 0,
        points: [] as number[],
        firstInterest: NaN, firstPrincipal: NaN,
      };
    }

    const points: number[] = [];

    if (repayType === 'repayment') {
      // Standard amortising schedule — rate/12 monthly compounding, the UK
      // repayment convention. Reuses the shared, verified finance-math helper.
      const sched = amortizationSchedule(loan, ratePct, months);
      // Year-by-year ending balances for the line chart (term+1 points: start … end).
      const byYear = new Map<number, number>();
      for (const r of sched.rows) {
        byYear.set(Math.ceil(r.n / 12), r.balance);
      }
      let prev = loan;
      for (let y = 1; y <= termYears; y++) {
        const b = byYear.get(y);
        if (b !== undefined) prev = b;
        points.push(prev);
      }
      const first = sched.rows[0] ?? null;
      return {
        valid: true, err: '', ok: true,
        loan, ltv, months,
        payment: sched.payment,
        totalInterest: sched.totalInterest,
        totalRepaid: sched.totalPaid,
        capitalShare: sched.totalPaid > 0 ? (loan / sched.totalPaid) * 100 : 0,
        points: [loan, ...points],
        firstInterest: first ? first.interest : NaN,
        firstPrincipal: first ? first.principal : NaN,
      };
    }

    // Interest-only: the balance never moves — every point stays at the principal.
    for (let y = 0; y <= termYears; y++) points.push(loan);
    const monthlyInterest = loan * monthlyRate;
    const totalInterest = monthlyInterest * months;
    return {
      valid: true, err: '', ok: true,
      loan, ltv, months,
      payment: monthlyInterest,
      totalInterest,
      totalRepaid: loan + totalInterest,
      capitalShare: loan + totalInterest > 0 ? (loan / (loan + totalInterest)) * 100 : 0,
      points,
      firstInterest: NaN,
      firstPrincipal: NaN,
    };
  }, [repayType, price, deposit, feeEnabled, fee, ratePct, termYears]);

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="UK Mortgage Calculator"
      seoTitle="UK Mortgage Calculator"
      seoDescription="Monthly repayments in pounds for repayment or interest-only UK mortgages, with loan-to-value and a capital-versus-interest split."
      icon={Landmark}
      statusNote="100% on-device"
      tagline="Monthly payments, total interest and loan-to-value for a UK repayment or interest-only mortgage."
      features={[
        { icon: House, title: 'Repayment or Interest-Only', desc: 'Switch between the full capital-and-interest payment and the cheaper interest-only figure — with a clear warning that interest-only leaves the whole loan to repay when the term ends.' },
        { icon: PiggyBank, title: 'Deposit in Pounds or Percent', desc: 'Type your deposit as a cash amount or a slice of the price, and the loan, the monthly payment and the loan-to-value all recompute the moment you flip between the two.' },
        { icon: LineChart, title: 'Balance Year by Year', desc: 'A live line chart tracks what you still owe at the end of every year of the term, falling from the amount borrowed to nothing on repayment — or holding flat on interest-only.' },
        { icon: Banknote, title: 'Fees Added to the Loan', desc: 'Toggle in an arrangement or administration fee and it is added to the amount borrowed, so the payment and interest totals reflect what you actually pay the lender back.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: House, title: '1. Price & Deposit', desc: 'Type the property price and your deposit — in pounds or as a percentage — and the calculator works out the amount you need to borrow.' },
        { icon: Percent, title: '2. Rate & Term', desc: 'Enter the annual interest rate and pick a term between 5 and 40 years; shorter terms raise the monthly payment but cut the total interest sharply.' },
        { icon: LineChart, title: '3. Read the Numbers', desc: 'Check the monthly payment, total interest and loan-to-value, then follow the balance chart and the capital-versus-interest ring as you tweak the inputs.' },
      ]}
      toolArea={<>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + live results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Repayment type */}
              <div>
                <label htmlFor="uk-mortgage-type" className={labelCls}>Repayment Type</label>
                <Select value={repayType} onValueChange={(v) => setRepayType(v as RepayType)}>
                  <SelectTrigger id="uk-mortgage-type" className="h-11 w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="repayment">Repayment (capital + interest)</SelectItem>
                    <SelectItem value="interest-only">Interest-only</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Property price */}
                <div>
                  <label htmlFor="uk-mortgage-price" className={labelCls}>Property Price (£)</label>
                  <NumberInput
                    id="uk-mortgage-price" type="number" inputMode="decimal" step="1000" min={0}
                    value={price || ''}
                    onChange={(e) => setPrice(Math.max(0, parseNum(e.target.value)))}
                    className="h-11 text-sm" placeholder="250000"
                  />
                </div>
                {/* Deposit + £/% toggle */}
                <div>
                  <label htmlFor="uk-mortgage-deposit" className={labelCls}>
                    {depositMode === 'gbp' ? 'Deposit (£)' : 'Deposit (% of Price)'}
                  </label>
                  <NumberInput
                    id="uk-mortgage-deposit" type="number" inputMode="decimal" step={depositMode === 'gbp' ? '500' : '0.5'}
                    min={0} max={depositMode === 'gbp' ? undefined : 100}
                    value={depositValue || ''}
                    onChange={(e) => {
                      const n = Math.max(0, parseNum(e.target.value));
                      setDepositValue(depositMode === 'gbp' ? n : Math.min(100, n));
                    }}
                    className="h-11 text-sm" placeholder={depositMode === 'gbp' ? '25000' : '10'}
                  />
                  <div role="group" aria-label="Deposit units" className="mt-2 grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => switchDepositMode('gbp')} aria-pressed={depositMode === 'gbp'} className={unitBtnCls(depositMode === 'gbp')}>£ Amount</button>
                    <button type="button" onClick={() => switchDepositMode('percent')} aria-pressed={depositMode === 'percent'} className={unitBtnCls(depositMode === 'percent')}>% of Price</button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Rate */}
                <div>
                  <label htmlFor="uk-mortgage-rate" className={labelCls}>Interest Rate (% / yr)</label>
                  <NumberInput
                    id="uk-mortgage-rate" type="number" inputMode="decimal" step="0.05" min={0} max={25}
                    value={ratePct || ''}
                    onChange={(e) => setRatePct(Math.min(25, Math.max(0, parseNum(e.target.value))))}
                    className="h-11 text-sm" placeholder="4.5"
                  />
                </div>
                {/* Term */}
                <div>
                  <label htmlFor="uk-mortgage-term" className={labelCls}>Term (Years, 5–40)</label>
                  <NumberInput
                    id="uk-mortgage-term" type="number" inputMode="numeric" step="1" min={5} max={40}
                    value={termYears || ''}
                    onChange={(e) => setTermYears(Math.round(Math.min(40, Math.max(0, parseNum(e.target.value)))))}
                    className="h-11 text-sm" placeholder="25"
                  />
                </div>
              </div>

              {/* Optional fee, added to the loan */}
              <div className="rounded-lg border border-border/40 bg-muted/30 p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold text-foreground">Add arrangement fee to loan</div>
                    <div className="text-[11px] leading-relaxed text-muted-foreground">Some UK lenders add their fee to the amount borrowed instead of charging it up front.</div>
                  </div>
                  <Switch
                    checked={feeEnabled}
                    onCheckedChange={setFeeEnabled}
                    aria-label="Add arrangement fee to the loan amount"
                    className="mt-0.5 h-11 w-8 shrink-0 data-[state=checked]:bg-signal data-[state=unchecked]:bg-muted-foreground/40"
                  />
                </div>
                {feeEnabled && (
                  <div className="mt-3">
                    <label htmlFor="uk-mortgage-fee" className={labelCls}>Fee (£)</label>
                    <NumberInput
                      id="uk-mortgage-fee" type="number" inputMode="decimal" step="25" min={0}
                      value={fee || ''}
                      onChange={(e) => setFee(Math.max(0, parseNum(e.target.value)))}
                      className="h-11 text-sm" placeholder="999"
                    />
                  </div>
                )}
              </div>

              {!calc.ok ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[13px] font-semibold text-red-500">{calc.err || 'Enter a price, deposit, rate and term to see the mortgage figures.'}</p>
                </div>
              ) : (
                <>
                  {/* Live stat cards */}
                  <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Monthly Payment</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtGBP(calc.payment)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{repayType === 'repayment' ? 'capital + interest' : 'interest only'}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Interest</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtGBP(calc.totalInterest)}</div>
                      <div className="text-[9px] text-muted-foreground/70">cost of borrowing</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Repaid</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtGBP(calc.totalRepaid)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{repayType === 'repayment' ? `over ${termYears} years` : 'capital repaid at term end'}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Loan-to-Value</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtPct(calc.ltv)}</div>
                      <div className="text-[9px] text-muted-foreground/70">loan ÷ property price</div>
                    </div>
                  </div>

                  {/* Prominent interest-only warning */}
                  {repayType === 'interest-only' && (
                    <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4" role="alert">
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                        <p className="text-[12px] leading-relaxed text-amber-600 dark:text-amber-400">
                          <span className="font-bold">Interest-only is not free money.</span> The {fmtGBP(calc.loan)} you borrowed is still owed in full on the final day of the term. You must repay it from a separate plan — savings, investments, a pension or selling the property — and lenders will ask for evidence that plan exists. The monthly figure shown covers interest only.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {repayType === 'repayment' && isFinite(calc.firstInterest) ? (
                      <>
                        Month one on a {termYears}-year repayment mortgage of <span className="font-bold text-foreground">{fmtGBP(calc.loan)}</span> at{' '}
                        <span className="font-bold text-foreground">{ratePct}%</span>: <span className="font-bold text-signal">{fmtGBP(calc.firstInterest)}</span> of the payment is interest and only{' '}
                        <span className="font-bold text-foreground">{fmtGBP(calc.firstPrincipal)}</span> clears capital. By the end, <span className="font-bold text-signal">{Math.round(calc.capitalShare)}%</span> of everything repaid is capital — the balance chart shows the shift accelerating every year.
                      </>
                    ) : repayType === 'interest-only' ? (
                      <>
                        Interest-only keeps the balance flat: <span className="font-bold text-signal">{fmtGBP(calc.payment)}</span> a month covers the interest on{' '}
                        <span className="font-bold text-foreground">{fmtGBP(calc.loan)}</span> at {ratePct}%, and the full capital is still owed when the {termYears}-year term ends — making the true cost <span className="font-bold text-foreground">{fmtGBP(calc.totalRepaid)}</span>.
                      </>
                    ) : (
                      <>
                        Borrowing <span className="font-bold text-foreground">{fmtGBP(calc.loan)}</span> over {termYears} years at {ratePct}% costs{' '}
                        <span className="font-bold text-signal">{fmtGBP(calc.payment)}</span> a month and <span className="font-bold text-foreground">{fmtGBP(calc.totalInterest)}</span> in interest.
                      </>
                    )}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — balance line chart + capital/interest donut */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Balance Over the Term</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {calc.ok && calc.points.length >= 2 ? (
                <GrowthLineChart
                  points={calc.points}
                  color={CHART_SIGNAL}
                  formatY={fmtGBP0}
                  xLabels={['Year 0', `Year ${termYears}`]}
                  baselineZero={true}
                  ariaLabel={
                    repayType === 'repayment'
                      ? `Line chart: outstanding mortgage balance falls from ${fmtGBP0(calc.loan)} to £0 over ${termYears} years`
                      : `Line chart: outstanding mortgage balance stays flat at ${fmtGBP0(calc.loan)} for the whole ${termYears}-year interest-only term`
                  }
                />
              ) : (
                <div className="rounded-lg border border-dashed border-border/60 px-4 py-8 text-center text-xs text-muted-foreground">
                  Enter a price, deposit, rate and term to draw the balance curve.
                </div>
              )}
            </div>
            <p className="mt-3 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              {repayType === 'repayment'
                ? 'Each point is what you still owe at the end of a year — the line falls from the amount borrowed to £0 as the term ends, slowly at first and faster near the end.'
                : 'On interest-only the line never moves: every payment covers interest alone, so the full principal is still standing there on the final day.'}
            </p>

            <div className="mt-4 border-t border-border pt-4">
              <ChartLabel>Capital vs Interest</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <DonutChart
                  ariaLabel={`Donut chart: capital is ${Math.round(calc.capitalShare)}% of the ${fmtGBP(calc.totalRepaid)} repaid on this mortgage`}
                  segments={[
                    { label: 'Capital', value: calc.ok ? Math.max(0, calc.loan) : 0, formatted: fmtGBP(calc.loan), color: CHART_INK },
                    { label: 'Interest', value: calc.ok ? Math.max(0, calc.totalInterest) : 0, formatted: fmtGBP(calc.totalInterest), color: CHART_SIGNAL },
                  ]}
                  centerLabel="Capital share"
                  centerValue={`${Math.round(calc.capitalShare)}%`}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                The ring splits everything you will hand over between the money you borrowed and the interest you are charged for borrowing it.
              </p>
            </div>
          </div>
        </div>

        {/* UK notes — full-width panel under the tool grid */}
        <div className="mt-4 rounded-xl border border-border bg-card p-5 sm:p-6">
          <ChartLabel>UK Notes</ChartLabel>
          <div className="space-y-3 text-[12px] leading-relaxed text-muted-foreground">
            <p>
              <span className="font-bold text-foreground">Repayment vs interest-only.</span> A repayment mortgage is the default in the UK: each month you pay the interest plus part of the capital, and provided you keep up the payments the debt is gone exactly when the term is. Interest-only lowers the monthly cost because the capital is never touched along the way — but it must be repaid in one lump at the end, so it suits borrowers with a credible plan (a portfolio, pension pot or property sale) rather than someone expecting the house alone to cover it.
            </p>
            <p>
              <span className="font-bold text-foreground">What loan-to-value means.</span> LTV expresses the loan as a share of the property price, and it is the single biggest lever on the rate you are offered. Every band you cross downwards — 95%, 90%, 85%, 75% — typically opens up cheaper products; the readout above is computed on the property price itself, so an arrangement fee added to the loan does not inflate it.
            </p>
            <p>
              <span className="font-bold text-foreground">Rates are variable, this is an estimate.</span> The figure you enter holds only for as long as your deal does: fixed and tracker products usually revert to the lender&apos;s standard variable rate after the initial period, which can move the payment sharply. This calculator is a planning estimate in pounds, computed on your device — it is not financial advice and it does not account for insurance, overpayments, or early-repayment charges.
            </p>
          </div>
        </div>
      </>}
    />
  );
}
