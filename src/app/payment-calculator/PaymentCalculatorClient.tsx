'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, DonutChart, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Receipt, Calculator, Percent, Hourglass } from '@/components/shared/sprite-icons';
import { amortizationPayment } from '@/lib/finance-math';

/**
 * Payment Calculator — two solver directions on a fixed-rate amortizing loan.
 *
 * Fixed Term:      payment = P·i / (1 − (1+i)^−n)           (amortizationPayment)
 * Fixed Payment:   months  = ceil( ln(pmt/(pmt − P·i)) / ln(1+i) ),  i = APR/100/12
 *                  invalid when pmt ≤ P·i (payment never beats first-month interest)
 * Total interest: fixed-term = M·n − P (exact, level payments); fixed-payment =
 * (n−1) full payments + one smaller final payment, so the last (partial) payment
 * is never billed as a full one.
 */

interface Props { faqs: { q: string; a: string }[] }

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function fmtPayoff(m: number): string {
  if (!isFinite(m) || m < 1) return '—';
  const y = Math.floor(m / 12);
  const mo = m % 12;
  return `${y} year${y === 1 ? '' : 's'} ${mo} month${mo === 1 ? '' : 's'}`;
}

const HOW_IT_WORKS = [
  { icon: Calculator, title: '1. Pick a Direction', desc: 'Choose Fixed Term to solve for the payment, or Fixed Payment to solve for how long the loan will take to retire.' },
  { icon: Percent, title: '2. Enter Loan Facts', desc: 'Type the amount financed and the annual rate. For a fixed term also give the years; for a fixed payment give your target monthly amount.' },
  { icon: Hourglass, title: '3. Read the Live Results', desc: 'The payment, payoff time, total interest and total paid update as you type — plus a live principal-vs-interest donut.' },
];

export default function PaymentCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<'term' | 'payment'>('term');
  const [amount, setAmount] = useState<number>(50000);
  const [ratePct, setRatePct] = useState<number>(8.0);
  const [termYears, setTermYears] = useState<number>(5);
  const [desiredPmt, setDesiredPmt] = useState<number>(1000);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const P = Math.max(0, amount);
    const rate = Math.max(0, ratePct);
    const i = rate / 100 / 12;

    if (mode === 'term') {
      const months = Math.max(0, Math.round((termYears || 0) * 12));
      const payment = amortizationPayment(P, rate, months);
      const valid = P > 0 && months > 0 && payment > 0;
      const totalInterest = valid ? payment * months - P : NaN;
      const totalPaid = valid ? payment * months : NaN;
      return { valid, payment, months, totalInterest, totalPaid, firstInterest: P * i };
    }

    const pmt = Math.max(0, desiredPmt);
    const firstInterest = P * i;
    const valid = P > 0 && pmt > 0 && pmt > firstInterest;
    let months = NaN;
    let totalInterest = NaN;
    let totalPaid = NaN;
    if (valid) {
      const nExact = i === 0
        ? P / pmt
        : Math.log(pmt / (pmt - firstInterest)) / Math.log(1 + i);
      months = Math.ceil(nExact);
      // Exact totals: nFull full payments plus one smaller final payment.
      // (pmt × months − P would bill the partial last payment as a full one and
      //  overstate interest — e.g. $50,000 @ 8% at $1,000/mo: $12,000 vs $11,022.35.)
      const nFull = Math.floor(nExact);
      const lastPayment = i === 0
        ? P - pmt * nFull
        : (P * Math.pow(1 + i, nFull) - pmt * (Math.pow(1 + i, nFull) - 1) / i) * (1 + i);
      totalPaid = pmt * nFull + lastPayment;
      totalInterest = totalPaid - P;
    }
    return { valid, payment: pmt, months, totalInterest, totalPaid, firstInterest };
  }, [mode, amount, ratePct, termYears, desiredPmt]);

  const statCards = mode === 'term'
    ? [
        { label: 'Monthly Payment', value: fmtUSD(calc.payment), sub: `${calc.months} payments`, primary: true },
        { label: 'Total Interest', value: fmtUSD(calc.totalInterest), sub: 'over full term', primary: false },
        { label: 'Total Paid', value: fmtUSD(calc.totalPaid), sub: 'principal + interest', primary: false },
      ]
    : [
        { label: 'Payoff Time', value: fmtPayoff(calc.months), sub: `${calc.months} payments`, primary: true },
        { label: 'Total Interest', value: fmtUSD(calc.totalInterest), sub: 'pmt×months − principal', primary: false },
        { label: 'Total Paid', value: fmtUSD(calc.totalPaid), sub: 'principal + interest', primary: false },
      ];

  const principal = Math.max(0, amount);
  const interest = isFinite(calc.totalInterest) && calc.totalInterest > 0 ? calc.totalInterest : 0;
  const total = principal + interest;
  const interestShare = total > 0 ? Math.round((interest / total) * 100) : 0;

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Payment Calculator"
      seoTitle="Payment Calculator"
      seoDescription="Free payment calculator. Solve the monthly payment for any loan amount, rate and term — or flip it around: enter a fixed monthly payment and see payoff time and total interest. Live amortization math."
      icon={Receipt}
      statusNote="100% on-device"
      tagline="The monthly payment — or the payoff time — for any fixed-rate loan."
      features={[
        { icon: Receipt, title: 'Two Solver Directions', desc: 'Fixed Term answers "what will my payment be?" (e.g. $50,000 at 8% for 5 years → $1,013.82/mo). Fixed Payment answers "how long until it\u2019s gone?" for any target amount.' },
        { icon: Calculator, title: 'Exact Amortization Math', desc: 'Uses the standard textbook formula P·i/(1−(1+i)^−n) — the same one lenders quote — with a clean straight division at 0% APR.' },
        { icon: Percent, title: 'Interest-Guard Warnings', desc: 'In Fixed Payment mode a payment that doesn\u2019t beat the first month\u2019s interest (P×APR÷12) shows a red "never amortizes" state instead of a fake number.' },
        { icon: Hourglass, title: 'Live Principal vs Interest', desc: 'A live donut splits every dollar you will pay into principal and interest, so you can see the true cost of the term or payment you chose.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Mode */}
              <div>
                <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Solver Mode</label>
                <Select value={mode} onValueChange={(v) => setMode(v === 'payment' ? 'payment' : 'term')}>
                  <SelectTrigger className="h-11 w-full text-sm" aria-label="Solver mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="term">Fixed Term — solve for payment</SelectItem>
                    <SelectItem value="payment">Fixed Payment — solve for payoff time</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Loan amount */}
              <div>
                <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Loan Amount ($)</label>
                <NumberInput
                  type="number" inputMode="decimal" step="100" min={0}
                  value={amount || ''}
                  onChange={(e) => setAmount(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="50000"
                />
              </div>

              {/* Rate */}
              <div>
                <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Interest Rate (APR %)</label>
                <NumberInput
                  type="number" inputMode="decimal" step="0.1" min={0}
                  value={ratePct || ''}
                  onChange={(e) => setRatePct(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="8.0"
                />
              </div>

              {mode === 'term' ? (
                /* Term years */
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Term (Years)</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="1" min={0}
                    value={termYears || ''}
                    onChange={(e) => setTermYears(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="5"
                  />
                </div>
              ) : (
                /* Desired payment */
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Desired Monthly Payment ($)</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="50" min={0}
                    value={desiredPmt || ''}
                    onChange={(e) => setDesiredPmt(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="1000"
                  />
                </div>
              )}

              {/* Invalid state */}
              {!calc.valid && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[12px] font-semibold leading-relaxed text-red-500">
                    {mode === 'payment' && amount > 0 && desiredPmt > 0
                      ? `A $${desiredPmt.toLocaleString()} payment can\u2019t beat the first month\u2019s interest of ${fmtUSD(calc.firstInterest)} — the balance would never shrink. Raise the payment above that threshold.`
                      : 'Enter a loan amount (and a term or payment above zero) to see results.'}
                  </p>
                </div>
              )}

              {/* Live stat cards */}
              {calc.valid && (
                <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                  {statCards.map((c) => (
                    <div key={c.label} className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">{c.label}</div>
                      <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold tabular-nums ${c.primary ? 'text-signal' : 'text-foreground'}`}>{c.value}</div>
                      <div className="text-[9px] text-muted-foreground/70">{c.sub}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Summary note */}
              {calc.valid && (
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  {mode === 'term'
                    ? <>Borrowing <span className="font-bold text-foreground">{fmtUSD(principal)}</span> at <span className="font-bold text-foreground">{ratePct}%</span> for {fmtPayoff(calc.months)} costs <span className="font-bold text-signal">{fmtUSD(calc.payment)}</span>/month — {fmtUSD(calc.totalInterest)} in interest, {interestShare}% of everything you pay.</>
                    : <>Paying <span className="font-bold text-signal">{fmtUSD(calc.payment)}</span>/month on {fmtUSD(principal)} at {ratePct}% retires the loan in <span className="font-bold text-foreground">{fmtPayoff(calc.months)}</span> — {fmtUSD(calc.totalInterest)} in interest along the way.</>}
                </p>
              )}
            </div>
          </div>

          {/* RIGHT — live donut graph */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <DonutChart
                ariaLabel={`Donut chart: interest is ${interestShare}% of the total paid`}
                segments={[
                  { label: 'Principal', value: principal, formatted: fmtUSD(principal), color: CHART_INK },
                  { label: 'Interest', value: interest, formatted: fmtUSD(interest), color: CHART_SIGNAL },
                ]}
                centerLabel="Total paid"
                centerValue={fmtUSD(total)}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the ring splits everything you will pay into the principal you borrowed and the interest the lender keeps.
            </p>
          </div>
        </div>
      }
    />
  );
}
