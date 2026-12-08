'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { NumberInput } from '@/components/ui/number-input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DonutChart, ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Landmark, DollarSign, Home, TrendingUp, Percent } from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Mortgage Calculator — full PITI breakdown.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * Loan amount = home price − down payment (entered as $ or %).
 * P&I uses the standard amortization formula:
 *   M = L × [r(1+r)^n] / [(1+r)^n - 1]
 * Property tax + insurance are entered annually; HOA is monthly.
 */

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: Home,
    title: '1. Enter Home Price + Down Payment',
    desc: 'Type the home price and your down payment — toggle between percent (20%) or dollars ($90,000). Loan amount = price minus down payment, computed automatically.',
  },
  {
    icon: Percent,
    title: '2. Set Rate + Term + Escrow',
    desc: 'Enter the interest rate, loan term in years, annual property tax, annual home insurance, and monthly HOA. These four items make up your full PITI payment.',
  },
  {
    icon: DollarSign,
    title: '3. See Monthly PITI + Total Interest',
    desc: 'Get the total monthly payment (P&I + tax + insurance + HOA), a per-component breakdown, and the total interest you’ll pay the bank over the full loan term.',
  },
];

export default function MortgageCalculatorClient() {
  const [homePrice, setHomePrice] = useState<number>(450000);
  const [dpMode, setDpMode] = useState<'percent' | 'dollars'>('percent');
  const [dpValue, setDpValue] = useState<number>(20);  // 20% by default
  const [loanTerm, setLoanTerm] = useState<number>(30);
  const [interestRate, setInterestRate] = useState<number>(6.5);
  const [propertyTax, setPropertyTax] = useState<number>(5400);
  const [homeInsurance, setHomeInsurance] = useState<number>(1500);
  const [hoa, setHoa] = useState<number>(0);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const price = Math.max(0, homePrice);
    const downPayment = dpMode === 'percent'
      ? (Math.max(0, dpValue) / 100) * price
      : Math.max(0, dpValue);
    const loanAmount = Math.max(0, price - downPayment);
    const n = Math.max(1, loanTerm) * 12;
    const r = (Math.max(0, interestRate) / 100) / 12;
    let monthlyPI = 0;
    if (r === 0) monthlyPI = loanAmount / n;
    else {
      // Numerically stable form — identical to M = L·r(1+r)^n/((1+r)^n − 1) but
      // avoids Infinity/Infinity → NaN at absurd rates (matches finance-math.ts).
      monthlyPI = (loanAmount * r) / (1 - Math.pow(1 + r, -n));
    }
    const monthlyTax = Math.max(0, propertyTax) / 12;
    const monthlyInsurance = Math.max(0, homeInsurance) / 12;
    const monthlyHOA = Math.max(0, hoa);
    const totalMonthly = monthlyPI + monthlyTax + monthlyInsurance + monthlyHOA;
    const totalInterest = Math.max(0, monthlyPI * n - loanAmount);
    return {
      downPayment, loanAmount, n,
      monthlyPI, monthlyTax, monthlyInsurance, monthlyHOA,
      totalMonthly, totalInterest,
    };
  }, [homePrice, dpMode, dpValue, loanTerm, interestRate, propertyTax, homeInsurance, hoa]);

  // Presentation-only donut shares (live chart): escrow cost over the full loan life.
  const escrowTotal = (calc.monthlyTax + calc.monthlyInsurance + calc.monthlyHOA) * calc.n;
  const donutTotal = calc.loanAmount + calc.totalInterest + escrowTotal;
  const interestSharePct = donutTotal > 0 ? Math.round((calc.totalInterest / donutTotal) * 100) : 0;

  return (
    <GeneratorToolShell toolFirst={true} bareTool={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/mortgage-calculator.webp"
          alt="Free online mortgage calculator showing monthly home loan payment with principal, interest, taxes, and insurance breakdown"
        />
      }
      title="Mortgage Calculator"
      seoTitle="Mortgage Calculator"
      seoDescription="Free mortgage calculator with PITI. Enter home price, down payment, loan term, interest rate, property tax, insurance, and HOA. See monthly P&I, tax, insurance, HOA, total monthly payment, and total interest."
      icon={Home}
      statusNote="100% on-device"
      tagline="Monthly payment with down payment, term, taxes and insurance."
      inlineNav={<ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/mortgage-calculator/" family="Calculators" />}
      features={[
        { icon: Landmark, title: 'Full PITI', desc: 'Calculates principal + interest plus monthly property tax, home insurance, and HOA — the true all-in monthly housing payment.' },
        { icon: Percent, title: 'Down Payment $ or %', desc: 'Toggle down payment between dollars (e.g. $50,000) and percent (e.g. 20%). Loan amount auto-computed as price minus down.' },
        { icon: TrendingUp, title: 'Total Interest', desc: 'See the lifetime interest cost of your loan — what you pay the bank on top of principal over the full amortization period.' },
        { icon: Home, title: 'Any Loan Term', desc: 'Standard 15/30-year terms supported, plus any custom term in years. Default 30-year fixed mortgage at standard market rate.' },
      ]}
      faqs={[
        { q: 'What is PITI?', a: 'PITI = Principal + Interest + Taxes + Insurance. It is the true total monthly housing payment — what you actually write a check for, including escrow for property tax and home insurance, plus HOA if applicable.' },
        { q: 'How is the down payment applied?', a: 'If you enter a percentage (e.g. 20%), the calculator multiplies it by the home price. If you enter dollars (e.g. $90,000), it subtracts that directly. Loan amount = home price − down payment.' },
        { q: 'Does this include PMI (private mortgage insurance)?', a: 'No. PMI is typically required when down payment is below 20%. This calculator shows P&I, property tax, insurance, and HOA only — add PMI separately if it applies to your loan.' },
        { q: 'Are property tax and insurance entered annually?', a: 'Yes. Enter your annual property tax (in dollars) and annual home insurance premium (in dollars). The calculator divides by 12 to add them to your monthly payment. HOA is entered as a monthly amount.' },
        { q: 'Is my data private?', a: 'Yes. Every calculation runs entirely in your browser. No data is uploaded to any server.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + live results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
          {/* Home price */}
          <div>
            <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Home Price ($)</label>
            <div className="relative">
              <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <NumberInput
                type="number" inputMode="decimal" min={0}
                value={homePrice || ''}
                onChange={(e) => setHomePrice(parseNum(e.target.value))}
                className="pl-8"
                placeholder="450000"
              />
            </div>
          </div>

          {/* Down payment with $/% toggle */}
          <div>
            <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Down Payment</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                {dpMode === 'dollars' && <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />}
                {dpMode === 'percent' && <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>}
                <NumberInput
                  type="number" inputMode="decimal" min={0}
                  value={dpValue || ''}
                  onChange={(e) => setDpValue(parseNum(e.target.value))}
                  className={dpMode === 'dollars' ? 'pl-8' : 'pr-8'}
                  placeholder={dpMode === 'percent' ? '20' : '90000'}
                />
              </div>
              <Tabs value={dpMode} onValueChange={(v) => setDpMode(v as 'percent' | 'dollars')}>
                <TabsList className="h-9">
                  <TabsTrigger value="percent" className="text-xs px-3">%</TabsTrigger>
                  <TabsTrigger value="dollars" className="text-xs px-3">$</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            <p className="text-[10px] text-muted-foreground/70 mt-1.5">Down payment: {fmtUSD(calc.downPayment)} · Loan amount: {fmtUSD(calc.loanAmount)}</p>
          </div>

          {/* Loan term + interest rate */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Loan Term (years)</label>
              <NumberInput
                type="number" inputMode="numeric" min={1}
                value={loanTerm || ''}
                onChange={(e) => setLoanTerm(Math.max(1, parseNum(e.target.value)))}
                placeholder="30"
              />
            </div>
            <div>
              <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Interest Rate (%)</label>
              <NumberInput
                type="number" inputMode="decimal" step="0.01" min={0}
                value={interestRate || ''}
                onChange={(e) => setInterestRate(parseNum(e.target.value))}
                placeholder="6.5"
              />
            </div>
          </div>

          {/* Tax / Insurance / HOA */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Property Tax / yr ($)</label>
              <NumberInput
                type="number" inputMode="decimal" min={0}
                value={propertyTax || ''}
                onChange={(e) => setPropertyTax(parseNum(e.target.value))}
                placeholder="5400"
              />
            </div>
            <div>
              <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Home Insurance / yr ($)</label>
              <NumberInput
                type="number" inputMode="decimal" min={0}
                value={homeInsurance || ''}
                onChange={(e) => setHomeInsurance(parseNum(e.target.value))}
                placeholder="1500"
              />
            </div>
            <div>
              <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">HOA / month ($)</label>
              <NumberInput
                type="number" inputMode="decimal" min={0}
                value={hoa || ''}
                onChange={(e) => setHoa(parseNum(e.target.value))}
                placeholder="0"
              />
            </div>
          </div>

          {/* Live stat mini-cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 border-t border-border pt-4">
            <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
              <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Monthly PITI</div>
              <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.totalMonthly)}</div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
              <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">P&amp;I</div>
              <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.monthlyPI)}</div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
              <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Property Tax</div>
              <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.monthlyTax)}</div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
              <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Insurance</div>
              <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.monthlyInsurance)}</div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
              <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">HOA</div>
              <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.monthlyHOA)}</div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
              <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Interest</div>
              <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalInterest)}</div>
            </div>
          </div>

          {/* Note */}
          <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
            Pay <span className="font-bold text-signal">{fmtUSD(calc.totalMonthly)}</span>/mo PITI on a{' '}
            <span className="font-bold text-foreground">{fmtUSD(homePrice)}</span> home —{' '}
            <span className="font-bold text-foreground">{fmtUSD(calc.monthlyTax + calc.monthlyInsurance + calc.monthlyHOA)}</span>/mo of it is escrow (tax + insurance + HOA), and you&rsquo;ll pay{' '}
            <span className="font-bold text-signal">{fmtUSD(calc.totalInterest)}</span> interest over <span className="font-bold text-foreground">{loanTerm} years</span>.
          </p>
              </div>
            </div>

            {/* RIGHT — live donut graph */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Breakdown</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <DonutChart
                  ariaLabel={`Donut chart: ${interestSharePct}% of lifetime housing cost is interest`}
                  segments={[
                    { label: 'Principal', value: calc.loanAmount, formatted: fmtUSD(calc.loanAmount), color: CHART_INK },
                    { label: 'Interest', value: calc.totalInterest, formatted: fmtUSD(calc.totalInterest), color: CHART_SIGNAL },
                    { label: 'Tax + Ins + HOA', value: escrowTotal, formatted: fmtUSD(escrowTotal), color: CHART_PRIMARY },
                  ]}
                  centerLabel="Interest share"
                  centerValue={`${interestSharePct}%`}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — the ring splits lifetime housing cost between loan principal, bank interest, and escrow (tax + insurance + HOA over the term).
              </p>
            </div>
          </div>
        </div>
      }
    howItWorks={HOW_IT_WORKS}
        />
  );
}
