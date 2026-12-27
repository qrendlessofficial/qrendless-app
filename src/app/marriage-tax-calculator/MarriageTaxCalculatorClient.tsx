'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Heart, FileText, Scale, Receipt } from '@/components/shared/sprite-icons';

/**
 * Marriage Tax Calculator — MFJ vs two single filers (2025 IRS brackets).
 *
 *   taxMFJ    = federalTax2025(i1 + i2 − 30,000, 'mfj')
 *   taxSingle = federalTax2025(i1 − 15,000, 'single')
 *             + federalTax2025(i2 − 15,000, 'single')
 *   diff      = taxMFJ − taxSingle
 *   diff < 0  → marriage BONUS     diff > 0  → marriage PENALTY
 * Custom deduction D: MFJ subtracts 2·D, each single subtracts D.
 */

interface Props { faqs: { q: string; a: string }[] }

// ─── 2025 IRS figures (self-contained so this page has no shared-lib dependency) ───
const STANDARD_DEDUCTION_2025: { single: number; mfj: number } = { single: 15000, mfj: 30000 };

const BRACKETS_2025: Record<'single' | 'mfj', Array<[number, number]>> = {
  single: [[11925, 0.10], [48475, 0.12], [103350, 0.22], [197300, 0.24], [250525, 0.32], [626350, 0.35], [Infinity, 0.37]],
  mfj: [[23850, 0.10], [96950, 0.12], [206700, 0.22], [394600, 0.24], [501050, 0.32], [751600, 0.35], [Infinity, 0.37]],
};

function federalTax2025(taxable: number, status: 'single' | 'mfj'): number {
  let tax = 0;
  let prev = 0;
  for (const [limit, rate] of BRACKETS_2025[status]) {
    if (taxable <= prev) break;
    tax += (Math.min(taxable, limit) - prev) * rate;
    prev = limit;
  }
  return tax;
}

function fmtUSD(n: number | null): string {
  if (n === null || !isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n);
}

const LABEL_CLS = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

export default function MarriageTaxCalculatorClient({ faqs }: Props) {
  const [income1, setIncome1] = useState<number>(60000);
  const [income2, setIncome2] = useState<number>(30000);
  const [deductionMode, setDeductionMode] = useState<'standard' | 'custom'>('standard');
  const [customDed, setCustomDed] = useState<number>(15000);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const i1 = Math.max(0, income1);
  const i2 = Math.max(0, income2);
  const dedPerReturn = deductionMode === 'standard' ? STANDARD_DEDUCTION_2025.single : Math.max(0, customDed);
  const dedMFJ = deductionMode === 'standard' ? STANDARD_DEDUCTION_2025.mfj : Math.max(0, customDed) * 2;

  const calc = useMemo(() => {
    const taxMFJ = federalTax2025(Math.max(0, i1 + i2 - dedMFJ), 'mfj');
    const tax1 = federalTax2025(Math.max(0, i1 - dedPerReturn), 'single');
    const tax2 = federalTax2025(Math.max(0, i2 - dedPerReturn), 'single');
    const taxSingle = tax1 + tax2;
    const diff = taxMFJ - taxSingle;
    const verdict: 'bonus' | 'penalty' | 'even' = diff < -0.5 ? 'bonus' : diff > 0.5 ? 'penalty' : 'even';
    const combined = i1 + i2;
    const effRateMFJ = combined > 0 ? (taxMFJ / combined) * 100 : 0;
    const effRateSingle = combined > 0 ? (taxSingle / combined) * 100 : 0;
    return { taxMFJ, tax1, tax2, taxSingle, diff, verdict, effRateMFJ, effRateSingle };
  }, [i1, i2, dedMFJ, dedPerReturn]);

  const verdictChip = () => {
    if (calc.verdict === 'bonus') {
      return <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">Marriage Bonus</span>;
    }
    if (calc.verdict === 'penalty') {
      return <span className="rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-red-600 dark:text-red-400">Marriage Penalty</span>;
    }
    return <span className="rounded-full border border-border/60 bg-muted/50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Break-Even</span>;
  };

  const rows = [
    { label: 'Married filing jointly', value: calc.taxMFJ, formatted: fmtUSD(calc.taxMFJ), color: CHART_PRIMARY },
    { label: 'Two single filers', value: calc.taxSingle, formatted: fmtUSD(calc.taxSingle), color: CHART_SIGNAL },
  ];

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Marriage Tax Calculator"
      seoTitle="Marriage Tax Calculator"
      seoDescription="Marriage bonus or penalty: joint filing tax vs two single filers on 2025 brackets."
      icon={Heart}
      statusNote="100% on-device"
      tagline="Does marriage raise or lower your 2025 federal tax bill?"
      features={[
        { icon: FileText, title: 'Official 2025 IRS Brackets', desc: 'Uses the published 2025 brackets and standard deductions ($30,000 MFJ, $15,000 single) from Rev. Proc. 2024-40 — the same numbers your tax software starts from.' },
        { icon: Scale, title: 'Bonus vs Penalty Verdict', desc: 'The difference stat flips between a green Marriage Bonus chip and a red Marriage Penalty chip (with a Break-even state), showing the exact dollar amount riding on the marriage license.' },
        { icon: Receipt, title: 'Both Sides of the Ledger', desc: 'See the combined MFJ bill, each partner\u2019s single-filer bill, and effective rates — so you can tell whether the gap comes from bracket stacking or deduction width.' },
        { icon: Heart, title: 'Asymmetric-Income Insight', desc: 'Defaults show a typical $60k/$30k couple; change either income and watch two very different incomes swing the verdict toward a bonus, or two equal ones toward a penalty.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Heart, title: '1. Enter Both Incomes', desc: 'Type each partner\u2019s gross wages — the defaults model one $60,000 earner and one $30,000 earner.' },
        { icon: FileText, title: '2. Pick the Deduction', desc: 'Keep Standard for the real $30,000/$15,000 amounts, or switch to Custom and enter your itemized deduction per return.' },
        { icon: Scale, title: '3. Read the Verdict', desc: 'Compare the combined married tax against the two-singles total — a negative difference is a bonus, a positive one is the penalty you are paying to say "I do".' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Your income */}
              <div>
                <label htmlFor="mt-income1" className={LABEL_CLS}>Your Income ($)</label>
                <NumberInput
                  id="mt-income1"
                  type="number" inputMode="decimal" step="1000" min={0}
                  value={income1 || ''}
                  onChange={(e) => setIncome1(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="60000"
                />
              </div>

              {/* Spouse income */}
              <div>
                <label htmlFor="mt-income2" className={LABEL_CLS}>Spouse Income ($)</label>
                <NumberInput
                  id="mt-income2"
                  type="number" inputMode="decimal" step="1000" min={0}
                  value={income2 || ''}
                  onChange={(e) => setIncome2(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="30000"
                />
              </div>

              {/* Deduction mode */}
              <div>
                <label htmlFor="mt-dedmode" className={LABEL_CLS}>Deduction</label>
                <Select value={deductionMode} onValueChange={(v) => setDeductionMode(v === 'custom' ? 'custom' : 'standard')}>
                  <SelectTrigger id="mt-dedmode" className="h-11 w-full text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">Standard ($30,000 MFJ / $15,000 single)</SelectItem>
                    <SelectItem value="custom">Custom (per return)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {deductionMode === 'custom' && (
                <div>
                  <label htmlFor="mt-customded" className={LABEL_CLS}>Custom Deduction per Return ($)</label>
                  <NumberInput
                    id="mt-customded"
                    type="number" inputMode="decimal" step="100" min={0}
                    value={customDed || ''}
                    onChange={(e) => setCustomDed(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="15000"
                  />
                  <p className="mt-1 text-[10px] text-muted-foreground/70">Married return subtracts {fmtUSD(Math.max(0, customDed) * 2)} (2×); each single return subtracts {fmtUSD(Math.max(0, customDed))}.</p>
                </div>
              )}

              {/* Stat cards */}
              <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Tax — Married</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.taxMFJ)}</div>
                  <div className="text-[9px] text-muted-foreground/70">MFJ · {calc.effRateMFJ.toFixed(1)}% effective</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Tax — Unmarried</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.taxSingle)}</div>
                  <div className="text-[9px] text-muted-foreground/70">two singles · {calc.effRateSingle.toFixed(1)}% effective</div>
                </div>
                <div className="rounded-lg border border-signal/50 bg-signal/5 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Difference</div>
                  <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold tabular-nums ${calc.verdict === 'penalty' ? 'text-red-600 dark:text-red-400' : calc.verdict === 'bonus' ? 'text-emerald-600 dark:text-emerald-400' : 'text-signal'}`}>
                    {calc.diff >= 0 ? '+' : '\u2212'}{fmtUSD(Math.abs(calc.diff))}
                  </div>
                  <div className="mt-0.5">{verdictChip()}</div>
                </div>
              </div>

              {/* Summary note */}
              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                Married filing jointly, you would owe <span className="font-bold text-foreground">{fmtUSD(calc.taxMFJ)}</span> on{' '}
                <span className="font-bold text-foreground">{fmtUSD(i1 + i2)}</span> of combined income. Filing as two singles you would owe{' '}
                <span className="font-bold text-foreground">{fmtUSD(calc.tax1)}</span> + <span className="font-bold text-foreground">{fmtUSD(calc.tax2)}</span> ={' '}
                <span className="font-bold text-foreground">{fmtUSD(calc.taxSingle)}</span>.
                {calc.verdict === 'bonus' && <> Getting married <span className="font-bold text-emerald-600 dark:text-emerald-400">saves {fmtUSD(Math.abs(calc.diff))}</span> per year.</>}
                {calc.verdict === 'penalty' && <> Getting married <span className="font-bold text-red-600 dark:text-red-400">costs {fmtUSD(calc.diff)}</span> more per year.</>}
                {calc.verdict === 'even' && <> The two scenarios land <span className="font-bold text-signal">within 50 cents</span> — a break-even income split.</>}
              </p>
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars ariaLabel="Horizontal bar chart comparing combined federal tax as a married couple filing jointly versus two single filers" rows={rows} />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the taller bar is the more expensive filing scenario for the same two incomes.
            </p>
          </div>
        </div>
      }
    />
  );
}
