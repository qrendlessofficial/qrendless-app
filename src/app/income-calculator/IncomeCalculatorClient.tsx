'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import RelatedCalculatorTools from '@/components/shared/RelatedCalculatorTools';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  DollarSign, Receipt, TrendingUp, Shield, Users,
} from 'lucide-react';

/**
 * Income Tax Calculator — 2024 US federal income tax.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * Progressive bracket calculation:
 *   For each bracket {lower, rate}, the portion of taxable income that falls
 *   in [lower, next-lower) is taxed at that rate.
 *
 * 2024 federal tax brackets (tax year 2024, filed in 2025) embedded inline.
 */

type FilingStatus = 'single' | 'married-jointly' | 'married-separately' | 'head-of-household';

// Each bracket: { lower bound, marginal rate }.
// Brackets MUST be sorted ascending. The last bracket has no upper bound.
type Bracket = { lower: number; rate: number };

// 2024 US federal income tax brackets — standard seven-bracket progressive system.
const BRACKETS: Record<FilingStatus, Bracket[]> = {
  single: [
    { lower: 0, rate: 0.10 },
    { lower: 11600, rate: 0.12 },
    { lower: 47150, rate: 0.22 },
    { lower: 100525, rate: 0.24 },
    { lower: 191950, rate: 0.32 },
    { lower: 243725, rate: 0.35 },
    { lower: 609350, rate: 0.37 },
  ],
  'married-jointly': [
    { lower: 0, rate: 0.10 },
    { lower: 23200, rate: 0.12 },
    { lower: 94300, rate: 0.22 },
    { lower: 201050, rate: 0.24 },
    { lower: 383900, rate: 0.32 },
    { lower: 487450, rate: 0.35 },
    { lower: 731200, rate: 0.37 },
  ],
  'married-separately': [
    { lower: 0, rate: 0.10 },
    { lower: 11600, rate: 0.12 },
    { lower: 47150, rate: 0.22 },
    { lower: 100525, rate: 0.24 },
    { lower: 191950, rate: 0.32 },
    { lower: 243725, rate: 0.35 },
    { lower: 365900, rate: 0.37 },
  ],
  'head-of-household': [
    { lower: 0, rate: 0.10 },
    { lower: 16550, rate: 0.12 },
    { lower: 63050, rate: 0.22 },
    { lower: 100500, rate: 0.24 },
    { lower: 191950, rate: 0.32 },
    { lower: 243700, rate: 0.35 },
    { lower: 609350, rate: 0.37 },
  ],
};

// 2024 standard deduction by filing status.
const STANDARD_DEDUCTION: Record<FilingStatus, number> = {
  single: 14600,
  'married-jointly': 29200,
  'married-separately': 14600,
  'head-of-household': 21900,
};

const STATUS_LABELS: Record<FilingStatus, string> = {
  single: 'Single',
  'married-jointly': 'Married Filing Jointly',
  'married-separately': 'Married Filing Separately',
  'head-of-household': 'Head of Household',
};

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function fmtPct(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '0.0%';
  return `${(n * 100).toFixed(2)}%`;
}

/** Compute progressive federal tax + marginal rate for taxable income. */
function computeProgressiveTax(taxableIncome: number, brackets: Bracket[]) {
  let tax = 0;
  let marginalRate = brackets.length > 0 ? brackets[0].rate : 0;
  for (let i = 0; i < brackets.length; i++) {
    const lower = brackets[i].lower;
    const upper = i < brackets.length - 1 ? brackets[i + 1].lower : Infinity;
    if (taxableIncome <= lower) break;
    const taxableInBracket = Math.min(taxableIncome, upper) - lower;
    tax += taxableInBracket * brackets[i].rate;
    marginalRate = brackets[i].rate;
  }
  return { tax, marginalRate };
}

export default function IncomeCalculatorClient() {
  const [grossIncome, setGrossIncome] = useState<number>(75000);
  const [status, setStatus] = useState<FilingStatus>('single');
  const [deductionMode, setDeductionMode] = useState<'standard' | 'custom'>('standard');
  const [customDeduction, setCustomDeduction] = useState<number>(14600);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const gross = Math.max(0, grossIncome);
    const deduction = deductionMode === 'standard'
      ? STANDARD_DEDUCTION[status]
      : Math.max(0, customDeduction);
    const taxableIncome = Math.max(0, gross - deduction);
    const brackets = BRACKETS[status];
    const { tax, marginalRate } = computeProgressiveTax(taxableIncome, brackets);
    const takeHome = Math.max(0, gross - tax);
    const effectiveRate = gross > 0 ? tax / gross : 0;
    return { gross, deduction, taxableIncome, tax, marginalRate, takeHome, effectiveRate };
  }, [grossIncome, status, deductionMode, customDeduction]);

  return (
    <GeneratorToolShell toolFirst={true}
      title="Income Tax Calculator"
      seoTitle="Income Tax Calculator"
      seoDescription="Free 2024 US federal income tax calculator. Enter gross annual income, filing status (single, married jointly, married separately, head of household), and standard or custom deductions. See taxable income, federal tax, effective rate, marginal rate, and take-home pay."
      features={[
        { icon: Receipt, title: '2024 Federal Brackets', desc: 'Uses the official 2024 IRS seven-bracket progressive system (10/12/22/24/32/35/37%) with thresholds for all four filing statuses embedded inline — no API, no lookup.' },
        { icon: Users, title: 'Four Filing Statuses', desc: 'Switch between Single, Married Filing Jointly, Married Filing Separately, and Head of Household. Each has its own bracket thresholds and standard deduction.' },
        { icon: TrendingUp, title: 'Effective vs Marginal', desc: 'See both rates: effective rate is your overall tax ÷ gross income; marginal rate is the rate on your next dollar earned — the bracket your top dollar falls into.' },
        { icon: Shield, title: 'Standard or Custom', desc: 'Use the 2024 standard deduction for your status automatically, or enter a custom deduction amount (itemized, business, adjustments to income, etc).' },
      ]}
      faqs={[
        { q: 'How is the federal income tax calculated?', a: 'The US uses a progressive bracket system. Each chunk of your taxable income is taxed at the rate for the bracket it falls in. For a single filer with $50,000 taxable income in 2024: 10% on the first $11,600 ($1,160) + 12% on $11,600–$47,150 ($4,266) + 22% on $47,150–$50,000 ($629) = $6,055 total tax. The result is not "22% of $50,000" — only the top chunk is taxed at 22%.' },
        { q: 'What is the difference between effective and marginal rate?', a: 'Your effective rate is total tax ÷ gross income — the average rate you actually pay. Your marginal rate is the rate on your next dollar earned, which is the bracket your top income dollar falls into. The marginal rate matters for deciding if extra work or a side gig is "worth it".' },
        { q: 'What filing status should I pick?', a: 'Single (unmarried); Married Filing Jointly (you and spouse combined income, usually lower tax); Married Filing Separately (you and spouse file separately, often higher tax but useful in specific situations); Head of Household (unmarried, pays more than half cost of keeping up a home for a qualifying person — lower tax than Single).' },
        { q: 'Does this include state tax, FICA, or credits?', a: 'No. This calculator estimates federal income tax only — it does not include Social Security/Medicare (FICA, ~7.65% for employees), state income tax, or tax credits like the Child Tax Credit or Earned Income Credit. Your actual take-home pay will be lower after FICA and (if applicable) state tax.' },
        { q: 'What are the 2024 standard deductions?', a: 'Single and Married Filing Separately: $14,600. Married Filing Jointly: $29,200. Head of Household: $21,900. The calculator selects the right standard deduction automatically based on your filing status. Use "Custom" if you itemize deductions or have adjustments to income.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Gross annual income */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Gross Annual Income ($)</label>
            <div className="relative">
              <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                type="number" inputMode="decimal" step="0.01" min={0}
                value={grossIncome || ''}
                onChange={(e) => setGrossIncome(parseNum(e.target.value))}
                className="pl-8"
                placeholder="75000"
              />
            </div>
            <p className="text-[10px] text-muted-foreground/70 mt-1.5">Total taxable income before any deductions — your salary, wages, tips, freelance income, etc.</p>
          </div>

          {/* Filing status */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Filing Status</label>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(STATUS_LABELS) as FilingStatus[]).map((s) => (
                <Button
                  key={s}
                  type="button"
                  variant={status === s ? 'default' : 'secondary'}
                  className="h-auto py-2 px-2.5 text-[11px] font-semibold leading-tight whitespace-normal"
                  onClick={() => setStatus(s)}
                >
                  {STATUS_LABELS[s]}
                </Button>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground/70 mt-1.5">
              2024 standard deduction for {STATUS_LABELS[status]}: <span className="font-semibold text-foreground">{fmtUSD(STANDARD_DEDUCTION[status])}</span>
            </p>
          </div>

          {/* Deduction mode */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Deductions</label>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <Button
                type="button"
                variant={deductionMode === 'standard' ? 'default' : 'secondary'}
                className="h-9 text-xs font-semibold"
                onClick={() => setDeductionMode('standard')}
              >Standard Deduction</Button>
              <Button
                type="button"
                variant={deductionMode === 'custom' ? 'default' : 'secondary'}
                className="h-9 text-xs font-semibold"
                onClick={() => setDeductionMode('custom')}
              >Custom Amount</Button>
            </div>
            {deductionMode === 'custom' && (
              <div className="relative">
                <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  type="number" inputMode="decimal" step="0.01" min={0}
                  value={customDeduction || ''}
                  onChange={(e) => setCustomDeduction(parseNum(e.target.value))}
                  className="pl-8"
                  placeholder="14600"
                />
                <p className="text-[10px] text-muted-foreground/70 mt-1.5">Enter your itemized deductions, business expenses, or adjustments to income (above-the-line).</p>
              </div>
            )}
          </div>

          {/* Big result: federal tax */}
          <div className="rounded-xl border border-border/60 bg-primary/5 p-4 sm:p-5">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Estimated Federal Tax</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-foreground tabular-nums">{fmtUSD(calc.tax)}</div>
            <div className="mt-2 text-[10px] text-muted-foreground">
              On {fmtUSD(calc.gross)} gross · {STATUS_LABELS[status]} · {fmtPct(calc.marginalRate)} marginal rate
            </div>
          </div>

          {/* Result grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Taxable Income</div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.taxableIncome)}</div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Take-Home Pay</div>
              <div className="text-base sm:text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{fmtUSD(calc.takeHome)}</div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Effective Rate</div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtPct(calc.effectiveRate)}</div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Marginal Rate</div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtPct(calc.marginalRate)}</div>
            </div>
          </div>

          {/* Bracket breakdown */}
          <div className="rounded-lg border border-border/40 bg-muted/20 p-3">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">2024 Tax Brackets — {STATUS_LABELS[status]}</div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/40">
                  <tr>
                    <th className="px-2 py-1.5 text-left font-semibold text-muted-foreground">Bracket</th>
                    <th className="px-2 py-1.5 text-right font-semibold text-muted-foreground">Taxable Income</th>
                    <th className="px-2 py-1.5 text-right font-semibold text-muted-foreground">Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {BRACKETS[status].map((b, i) => {
                    const next = i < BRACKETS[status].length - 1 ? BRACKETS[status][i + 1].lower : Infinity;
                    const isActive = calc.taxableIncome > b.lower;
                    return (
                      <tr key={i} className={`border-t border-border/30 ${isActive ? 'bg-primary/5' : ''}`}>
                        <td className="px-2 py-1.5 text-muted-foreground">{i + 1}</td>
                        <td className="px-2 py-1.5 text-right tabular-nums text-foreground">
                          {fmtUSD(b.lower)}{isFinite(next) ? ` – ${fmtUSD(next)}` : '+'}
                        </td>
                        <td className="px-2 py-1.5 text-right tabular-nums font-semibold text-foreground">{fmtPct(b.rate)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-[10px] text-muted-foreground/70 mt-1.5">Highlighted rows are the brackets your taxable income falls into. Only the portion of income in each bracket is taxed at that bracket's rate.</p>
          </div>

          <p className="text-[10px] text-muted-foreground/70 leading-relaxed">
            Estimate only. Federal income tax — does not include FICA (Social Security/Medicare ~7.65%), state tax, or tax credits. The 2024 tax brackets are for tax year 2024 (filed in 2025). Consult a tax professional for advice specific to your situation.
          </p>
        </div>
      }
    relatedTools={<RelatedCalculatorTools currentHref="/income-calculator/" />}
    />
  );
}
