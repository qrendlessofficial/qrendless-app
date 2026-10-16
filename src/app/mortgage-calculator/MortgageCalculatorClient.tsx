'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import RelatedCalculatorTools from '@/components/shared/RelatedCalculatorTools';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Landmark, DollarSign, Home, TrendingUp, Percent,
} from 'lucide-react';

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
      const factor = Math.pow(1 + r, n);
      monthlyPI = loanAmount * (r * factor) / (factor - 1);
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

  return (
    <GeneratorToolShell toolFirst={true}
      title="Mortgage Calculator"
      seoTitle="Mortgage Calculator"
      seoDescription="Free mortgage calculator with PITI. Enter home price, down payment, loan term, interest rate, property tax, insurance, and HOA. See monthly P&I, tax, insurance, HOA, total monthly payment, and total interest."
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
        <div className="space-y-5">
          {/* Home price */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Home Price ($)</label>
            <div className="relative">
              <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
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
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Down Payment</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                {dpMode === 'dollars' && <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />}
                {dpMode === 'percent' && <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>}
                <Input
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
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Loan Term (years)</label>
              <Input
                type="number" inputMode="numeric" min={1}
                value={loanTerm || ''}
                onChange={(e) => setLoanTerm(Math.max(1, parseNum(e.target.value)))}
                placeholder="30"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Interest Rate (%)</label>
              <Input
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
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Property Tax / yr ($)</label>
              <Input
                type="number" inputMode="decimal" min={0}
                value={propertyTax || ''}
                onChange={(e) => setPropertyTax(parseNum(e.target.value))}
                placeholder="5400"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Home Insurance / yr ($)</label>
              <Input
                type="number" inputMode="decimal" min={0}
                value={homeInsurance || ''}
                onChange={(e) => setHomeInsurance(parseNum(e.target.value))}
                placeholder="1500"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">HOA / month ($)</label>
              <Input
                type="number" inputMode="decimal" min={0}
                value={hoa || ''}
                onChange={(e) => setHoa(parseNum(e.target.value))}
                placeholder="0"
              />
            </div>
          </div>

          {/* Big total result */}
          <div className="rounded-xl border border-border/60 bg-primary/5 p-4 sm:p-5">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Total Monthly Payment (PITI)</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-foreground tabular-nums">{fmtUSD(calc.totalMonthly)}</div>
            <div className="mt-2 text-[10px] text-muted-foreground">Loan: {fmtUSD(calc.loanAmount)} · {loanTerm} yrs · {interestRate}% APR</div>
          </div>

          {/* Breakdown */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { label: 'P&I', val: calc.monthlyPI },
              { label: 'Property Tax', val: calc.monthlyTax },
              { label: 'Insurance', val: calc.monthlyInsurance },
              { label: 'HOA', val: calc.monthlyHOA },
            ].map((r) => (
              <div key={r.label} className="rounded-lg border border-border/40 bg-muted/30 p-2.5 text-center">
                <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">{r.label}</div>
                <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{fmtUSD(r.val)}</div>
              </div>
            ))}
          </div>

          {/* Total interest */}
          <div className="rounded-lg border border-border/40 bg-muted/30 p-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Total Interest (loan life)</div>
              <div className="text-[10px] text-muted-foreground/70">What you pay the bank over {loanTerm} years</div>
            </div>
            <div className="text-base sm:text-lg font-bold text-foreground tabular-nums shrink-0">{fmtUSD(calc.totalInterest)}</div>
          </div>
        </div>
      }
    relatedTools={<RelatedCalculatorTools currentHref="/mortgage-calculator/" />}
    />
  );
}
