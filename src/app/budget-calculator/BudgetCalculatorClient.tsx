'use client';

import { useState, useMemo } from 'react';
import type { ChangeEvent, Dispatch, ReactNode, SetStateAction } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { DonutChart, ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Wallet, Receipt, PiggyBank, Scale } from '@/components/shared/sprite-icons';

/**
 * Budget Calculator — actual spending vs the 50/30/20 rule.
 *
 *   needs %   = Σ(needs) ÷ take-home × 100      target ≤ 50%
 *   wants %   = Σ(wants) ÷ take-home × 100      target ≤ 30%
 *   savings % = Σ(savings+debt) ÷ income × 100 target ≥ 20%
 * Deviation chip = actual − target dollars (green when healthy for that bucket,
 * red when over/under in the wrong direction). Unallocated = income − all lines.
 */

interface Props { faqs: { q: string; a: string }[] }

type Buckets = Record<string, number>;

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

function fmtPct(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${n.toFixed(1)}%`;
}

const LABEL_CLS = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

const NEEDS_FIELDS = [
  { key: 'housing', label: 'Housing ($)' },
  { key: 'utilities', label: 'Utilities ($)' },
  { key: 'groceries', label: 'Groceries ($)' },
  { key: 'transport', label: 'Transport ($)' },
  { key: 'insurance', label: 'Insurance ($)' },
] as const;

const WANTS_FIELDS = [
  { key: 'dining', label: 'Dining ($)' },
  { key: 'entertainment', label: 'Entertainment ($)' },
  { key: 'shopping', label: 'Shopping ($)' },
  { key: 'other', label: 'Other Wants ($)' },
] as const;

const SAVINGS_FIELDS = [
  { key: 'retirement', label: 'Retirement ($)' },
  { key: 'emergency', label: 'Emergency Fund ($)' },
  { key: 'extraDebt', label: 'Extra Debt Payments ($)' },
] as const;

export default function BudgetCalculatorClient({ faqs }: Props) {
  const [income, setIncome] = useState<number>(4500);
  const [needs, setNeeds] = useState<Buckets>({ housing: 1500, utilities: 250, groceries: 500, transport: 300, insurance: 200 });
  const [wants, setWants] = useState<Buckets>({ dining: 350, entertainment: 150, shopping: 200, other: 100 });
  const [savings, setSavings] = useState<Buckets>({ retirement: 300, emergency: 150, extraDebt: 100 });

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const makeHandler = (setter: Dispatch<SetStateAction<Buckets>>, key: string) =>
    (e: ChangeEvent<HTMLInputElement>) => setter((prev) => ({ ...prev, [key]: parseNum(e.target.value) }));

  const calc = useMemo(() => {
    const inc = Math.max(0, income);
    const sum = (b: Buckets) => Object.values(b).reduce((s, v) => s + Math.max(0, v), 0);
    const needsTotal = sum(needs);
    const wantsTotal = sum(wants);
    const savingsTotal = sum(savings);
    const allocated = needsTotal + wantsTotal + savingsTotal;
    const leftover = inc - allocated;
    const pct = (v: number) => (inc > 0 ? (v / inc) * 100 : 0);
    const needsTarget = inc * 0.5;
    const wantsTarget = inc * 0.3;
    const savingsTarget = inc * 0.2;
    const potentialSavingsPct = inc > 0 ? ((savingsTotal + Math.max(0, leftover)) / inc) * 100 : 0;
    return {
      inc,
      needsTotal,
      wantsTotal,
      savingsTotal,
      allocated,
      leftover,
      needsPct: pct(needsTotal),
      wantsPct: pct(wantsTotal),
      savingsPct: pct(savingsTotal),
      needsTarget,
      wantsTarget,
      savingsTarget,
      needsDev: needsTotal - needsTarget,
      wantsDev: wantsTotal - wantsTarget,
      savingsDev: savingsTotal - savingsTarget,
      potentialSavingsPct,
    };
  }, [income, needs, wants, savings]);

  const chip = (dev: number, overIsBad: boolean) => {
    if (Math.abs(dev) < 0.5) {
      return <span className="rounded-full border border-border/60 bg-muted/50 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">On target</span>;
    }
    const over = dev > 0;
    const good = overIsBad ? !over : over;
    const text = `${over ? '+' : '\u2212'}${fmtUSD(Math.abs(dev))} ${overIsBad ? (over ? 'over' : 'under') : (over ? 'above' : 'below')}`;
    return (
      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${good ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400'}`}>
        {text}
      </span>
    );
  };

  const fieldRow = (fields: readonly { key: string; label: string }[], bucket: Buckets, setter: Dispatch<SetStateAction<Buckets>>) => (
    <div className="grid grid-cols-2 gap-3">
      {fields.map((f) => (
        <div key={f.key}>
          <label htmlFor={`bg-${f.key}`} className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground block">{f.label}</label>
          <NumberInput
            id={`bg-${f.key}`}
            type="number" inputMode="decimal" step="1" min={0}
            value={bucket[f.key] || ''}
            onChange={makeHandler(setter, f.key)}
            className="h-10 text-sm"
            placeholder="0"
          />
        </div>
      ))}
    </div>
  );

  const groupHeader = (title: string, target: string, total: number, pctOf: number, chipEl: ReactNode) => (
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
      <div>
        <div className="text-[10px] font-bold uppercase tracking-wider text-foreground">{title}</div>
        <div className="text-[9px] text-muted-foreground/70">{target} · actual {fmtPct(pctOf)}</div>
      </div>
      <div className="flex items-center gap-2">
        <span className="font-mono text-[12px] font-bold tabular-nums text-foreground">{fmtUSD(total)}</span>
        {chipEl}
      </div>
    </div>
  );

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Budget Calculator"
      seoTitle="Budget Calculator"
      seoDescription="Needs, wants, and savings split of your take-home pay against 50/30/20 targets."
      icon={Wallet}
      statusNote="100% on-device"
      tagline="Where every paycheck actually goes — measured against 50/30/20."
      features={[
        { icon: Wallet, title: 'Twelve Line Items, Three Buckets', desc: 'Enter real amounts for 5 needs, 4 wants, and 3 savings lines — the model mirrors how an actual monthly statement breaks down, not a vague single-input estimate.' },
        { icon: Scale, title: '50/30/20 Deviation Chips', desc: 'Each bucket gets a live chip: green when needs/wants sit under their caps or savings clears 20%, red with the exact dollar gap when a bucket breaks its target.' },
        { icon: PiggyBank, title: 'True Savings Rate', desc: 'The headline stat is the share of take-home pay actually saved (including extra debt payments), benchmarked against the 20% rule and re-computed on every keystroke.' },
        { icon: Receipt, title: 'Unallocated Awareness', desc: 'Money that is not budgeted is money that disappears — the calculator tracks leftover income and shows the savings rate you would hit if you directed it to savings.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Wallet, title: '1. Enter Take-Home Pay', desc: 'Use your actual monthly net income — after tax and payroll deductions, the amount that hits your account.' },
        { icon: Receipt, title: '2. Fill In Real Amounts', desc: 'Enter what you actually spent last month per line item, not what you wish you had spent — the diagnosis is only as honest as the inputs.' },
        { icon: PiggyBank, title: '3. Fix the Red Buckets', desc: 'Read the deviation chips: pull needs under 50%, cap wants at 30%, and lift savings toward — then past — 20%.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Income */}
              <div>
                <label htmlFor="bg-income" className={LABEL_CLS}>Monthly Take-Home Pay ($)</label>
                <NumberInput
                  id="bg-income"
                  type="number" inputMode="decimal" step="1" min={0}
                  value={income || ''}
                  onChange={(e) => setIncome(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="4500"
                />
              </div>

              {/* Needs */}
              <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                {groupHeader('Needs', 'Target \u2264 50%', calc.needsTotal, calc.needsPct, chip(calc.needsDev, true))}
                {fieldRow(NEEDS_FIELDS, needs, setNeeds)}
              </div>

              {/* Wants */}
              <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                {groupHeader('Wants', 'Target \u2264 30%', calc.wantsTotal, calc.wantsPct, chip(calc.wantsDev, true))}
                {fieldRow(WANTS_FIELDS, wants, setWants)}
              </div>

              {/* Savings / debt */}
              <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                {groupHeader('Savings & Debt', 'Target \u2265 20%', calc.savingsTotal, calc.savingsPct, chip(calc.savingsDev, false))}
                {fieldRow(SAVINGS_FIELDS, savings, setSavings)}
              </div>

              {/* Big stat cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                <div className="rounded-lg border border-signal/50 bg-signal/5 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Saved</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtPct(calc.savingsPct)}</div>
                  <div className="text-[9px] text-muted-foreground/70">target 20%</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Needs</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtPct(calc.needsPct)}</div>
                  <div className="text-[9px] text-muted-foreground/70">cap 50%</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Wants</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtPct(calc.wantsPct)}</div>
                  <div className="text-[9px] text-muted-foreground/70">cap 30%</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Unallocated</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(Math.max(0, calc.leftover))}</div>
                  <div className="text-[9px] text-muted-foreground/70">{calc.leftover < 0 ? 'over-budget!' : 'not yet budgeted'}</div>
                </div>
              </div>

              {/* Summary note */}
              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                You save <span className="font-bold text-signal">{fmtPct(calc.savingsPct)}</span> of {fmtUSD(calc.inc)} — the 50/30/20 rule asks for 20%.
                {calc.leftover > 0 && (
                  <> Directing your <span className="font-bold text-foreground">{fmtUSD(calc.leftover)}</span> unallocated into savings would lift that to{' '}
                  <span className="font-bold text-signal">{fmtPct(calc.potentialSavingsPct)}</span>.</>
                )}
                {calc.leftover < 0 && (
                  <> You are over-budget by <span className="font-bold text-red-600 dark:text-red-400">{fmtUSD(Math.abs(calc.leftover))}</span> — trim the red buckets before saving more.</>
                )}
              </p>
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <DonutChart
                ariaLabel={`Donut chart splitting monthly take-home pay of ${fmtUSD(calc.inc)} between needs, wants, and savings`}
                segments={[
                  { label: 'Needs', value: calc.needsTotal, formatted: `${fmtUSD(calc.needsTotal)} · ${fmtPct(calc.needsPct)}`, color: CHART_INK },
                  { label: 'Wants', value: calc.wantsTotal, formatted: `${fmtUSD(calc.wantsTotal)} · ${fmtPct(calc.wantsPct)}`, color: CHART_PRIMARY },
                  { label: 'Savings & Debt', value: calc.savingsTotal, formatted: `${fmtUSD(calc.savingsTotal)} · ${fmtPct(calc.savingsPct)}`, color: CHART_SIGNAL },
                ]}
                centerLabel="Saved"
                centerValue={fmtPct(calc.savingsPct)}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the ring splits every dollar of take-home pay into needs, wants, and savings; 50/30/20 wants the orange slice at a fifth of the circle.
            </p>
          </div>
        </div>
      }
    />
  );
}
