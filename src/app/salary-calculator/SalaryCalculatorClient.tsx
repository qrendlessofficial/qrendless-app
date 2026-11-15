'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { NumberInput } from '@/components/ui/number-input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Wallet, Clock, Calendar, Percent,
  Calculator, Briefcase, Building2, Users, FileText,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Salary Calculator — convert any pay rate to all 6 frequencies.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * All conversions flow through an annual figure:
 *   hourly    → annual = hourly × hoursPerWeek × 52
 *   daily     → annual = daily  × (hoursPerWeek / 8) × 52
 *   weekly    → annual = weekly × 52
 *   bi-weekly → annual = biWeekly × 26
 *   monthly   → annual = monthly × 12
 *   annual    → annual = annual
 *
 * Then derive all six equivalents from annual:
 *   hourly    = annual / (hoursPerWeek × 52)
 *   daily     = annual / ((hoursPerWeek / 8) × 52)
 *   weekly    = annual / 52
 *   bi-weekly = annual / 26
 *   monthly   = annual / 12
 *   annual    = annual
 *
 * Take-home = annual × (1 − taxRate/100)
 */

type Freq = 'hourly' | 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'annual';

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

const parseNum = (s: string): number => {
  if (s === '') return 0;
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
};

const FREQ_LABELS: Record<Freq, { label: string; short: string }> = {
  hourly: { label: 'Hourly', short: 'per hour' },
  daily: { label: 'Daily', short: 'per day' },
  weekly: { label: 'Weekly', short: 'per week' },
  biweekly: { label: 'Bi-Weekly', short: 'per 2 weeks' },
  monthly: { label: 'Monthly', short: 'per month' },
  annual: { label: 'Annual', short: 'per year' },
};

const HOW_IT_WORKS = [
  { icon: Wallet, title: '1. Enter Annual Salary', desc: 'Type your annual salary or hourly rate — the calculator converts both ways.' },
  { icon: Calendar, title: '2. Set Hours & Days', desc: 'Adjust weekly hours, work days, and holidays to match your actual schedule.' },
  { icon: Calculator, title: '3. See All Breakdowns', desc: 'View hourly, daily, weekly, biweekly, monthly, and annual equivalents.' },
];

const USE_CASES = [
  { icon: Briefcase, name: 'Employees', desc: 'Understand your true hourly rate — see what your annual salary means per hour.' },
  { icon: Wallet, name: 'Freelancers', desc: 'Set hourly rates from target annual income — never underprice your services.' },
  { icon: Building2, name: 'HR Teams', desc: 'Create salary structures — convert between pay periods for job postings.' },
  { icon: Users, name: 'Job Seekers', desc: 'Compare salary offers — translate annual salary to hourly for easy comparison.' },
  { icon: FileText, name: 'Budget Planners', desc: 'Convert salary to monthly income for mortgage, rent, and budget calculations.' },
  { icon: Calculator, name: 'Overtime Workers', desc: 'Calculate overtime pay — see how extra hourly work adds to annual income.' },
];

const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-3xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Salary Calculator: The Complete Guide</h2>
        </div>
        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-strong:text-foreground">
          <p>A salary calculator converts between annual salary and hourly rate. Whether you are comparing job offers, setting freelance rates, or budgeting, this tool shows your pay in every time period.</p>
                <h3>How Salary Conversion Works</h3>
                <p>The standard formula assumes 2,080 work hours per year (40 hours x 52 weeks). Annual salary divided by 2,080 gives hourly rate. Hourly rate times 2,080 gives annual salary.</p>

                <h3>Gross vs Net Salary</h3>
                <p>This calculator shows GROSS salary — before taxes and deductions. Your net (take-home) pay is typically 70-80% of gross, depending on tax bracket and deductions.</p>

                <h3>Who Uses a Salary Calculator?</h3>
                <p>Employees, freelancers, HR teams, job seekers, budget planners, and overtime workers.</p>

                <h3>Salary Negotiation Tips</h3>
                <p>Know your market value. Convert the offer to hourly rate. Consider total compensation, not just base salary. A 5% raise compounded over a career adds up to tens of thousands.</p>

                <h3>Ready to Calculate Your Salary?</h3>
                <p>Enter your annual salary or hourly rate above. The calculator shows your pay in every time period.</p>

        </article>
      </div>
    </div>
  </section>
);

export default function SalaryCalculatorClient() {
  const [amount, setAmount] = useState<number>(30);
  const [inputFreq, setInputFreq] = useState<Freq>('hourly');
  const [hoursPerWeek, setHoursPerWeek] = useState<number>(40);
  const [taxRate, setTaxRate] = useState<number>(22);

  const calc = useMemo(() => {
    const amt = Math.max(0, amount);
    const hpw = Math.max(1, hoursPerWeek);
    const tr = Math.max(0, Math.min(100, taxRate));

    // Convert input to annual
    let annual = 0;
    switch (inputFreq) {
      case 'hourly':    annual = amt * hpw * 52; break;
      case 'daily':     annual = amt * (hpw / 8) * 52; break;
      case 'weekly':    annual = amt * 52; break;
      case 'biweekly':  annual = amt * 26; break;
      case 'monthly':   annual = amt * 12; break;
      case 'annual':    annual = amt; break;
    }

    // Derive all six
    const hourly    = annual / (hpw * 52);
    const daily     = annual / ((hpw / 8) * 52);
    const weekly    = annual / 52;
    const biweekly  = annual / 26;
    const monthly   = annual / 12;
    const annualOut = annual;

    const takeHomeAnnual   = annual * (1 - tr / 100);
    const takeHomeMonthly  = takeHomeAnnual / 12;
    const takeHomeWeekly   = takeHomeAnnual / 52;
    const takeHomeHourly   = takeHomeAnnual / (hpw * 52);

    return {
      hourly, daily, weekly, biweekly, monthly, annual: annualOut,
      takeHomeAnnual, takeHomeMonthly, takeHomeWeekly, takeHomeHourly,
    };
  }, [amount, inputFreq, hoursPerWeek, taxRate]);

  const allFreqs: { freq: Freq; value: number }[] = [
    { freq: 'hourly',   value: calc.hourly },
    { freq: 'daily',    value: calc.daily },
    { freq: 'weekly',   value: calc.weekly },
    { freq: 'biweekly', value: calc.biweekly },
    { freq: 'monthly',  value: calc.monthly },
    { freq: 'annual',   value: calc.annual },
  ];

  return (
    <GeneratorToolShell toolFirst={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/salary-calculator.webp"
          alt="Free online salary calculator converting annual salary to monthly, weekly, hourly, and daily pay"
        />
      }
      title="Salary Calculator"
      seoTitle="Salary Calculator"
      seoDescription="Convert any pay rate to all 6 frequencies: hourly, daily, weekly, bi-weekly, monthly, and annual. Enter hourly wage or annual salary, set hours per week and tax rate, and see take-home pay."
      icon={Briefcase}
      statusNote="100% on-device"
      tagline="Gross to net breakdown across yearly, monthly and hourly."
      inlineNav={<ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/salary-calculator/" family="Calculators" />}
      features={[
        { icon: Wallet, title: 'All 6 Frequencies', desc: 'Enter your pay in any one frequency (hourly, daily, weekly, bi-weekly, monthly, annual) and instantly see the equivalent in all six — no separate calculations needed.' },
        { icon: Clock, title: 'Hours per Week', desc: 'Adjust hours per week (default 40) to accurately convert hourly wages to annual salary, including part-time and overtime scenarios.' },
        { icon: Calendar, title: 'Bi-Weekly Aware', desc: 'Knows that bi-weekly = 26 paychecks/year (not 24) and that monthly = annual ÷ 12. Most pay-converter tools miss this detail and over- or under-count your paychecks.' },
        { icon: Percent, title: 'Take-Home Pay', desc: 'Set an effective tax rate (default 22% US federal-average) and see estimated take-home pay annually, monthly, weekly, and hourly after tax.' },
      ]}
      faqs={[
        { q: 'How is hourly wage converted to annual salary?', a: 'Annual = hourly × hoursPerWeek × 52. For example, $30/hr × 40 hr/wk × 52 wk = $62,400/yr. The 52-week year assumes you are paid for 52 weeks of work (no unpaid leave).' },
        { q: 'Why is bi-weekly calculated as annual ÷ 26?', a: 'There are 52 weeks in a year, and bi-weekly paychecks arrive every 2 weeks, so 52 ÷ 2 = 26 paychecks per year. Many calculators incorrectly divide monthly by 2 (which would only give 24 paychecks). This tool uses the correct 26-paycheck convention.' },
        { q: 'How is daily rate computed?', a: 'Daily rate = annual ÷ ((hoursPerWeek ÷ 8) × 52), where 8 is assumed hours per workday. So for a 40-hour week: days/week = 5, days/year = 260. Daily rate = annual ÷ 260.' },
        { q: 'How accurate is the take-home pay figure?', a: 'It uses a simple flat tax-rate model: take-home = annual × (1 − taxRate/100). Real take-home depends on federal brackets, state tax, FICA, deductions, and credits — so this is an estimate, not tax advice. Adjust the rate up or down to match your real paystub.' },
        { q: 'Is my salary information private?', a: 'Yes. All calculations run entirely in your browser using JavaScript. Your wage and hours never leave your device — no signup, no server, no tracking.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Input amount */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Amount</label>
            <div className="relative">
              <Wallet className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <NumberInput
                type="number" inputMode="decimal" step="0.01" min={0}
                value={amount || ''}
                onChange={(e) => setAmount(parseNum(e.target.value))}
                className="pl-8 text-base font-semibold"
                placeholder="30"
              />
            </div>
          </div>

          {/* Pay frequency */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Pay Frequency</label>
            <Tabs value={inputFreq} onValueChange={(v) => setInputFreq(v as Freq)}>
              <TabsList className="grid grid-cols-3 sm:grid-cols-6 w-full h-auto">
                <TabsTrigger value="hourly" className="text-[11px] py-1.5">Hourly</TabsTrigger>
                <TabsTrigger value="daily" className="text-[11px] py-1.5">Daily</TabsTrigger>
                <TabsTrigger value="weekly" className="text-[11px] py-1.5">Weekly</TabsTrigger>
                <TabsTrigger value="biweekly" className="text-[11px] py-1.5">Bi-Wkly</TabsTrigger>
                <TabsTrigger value="monthly" className="text-[11px] py-1.5">Monthly</TabsTrigger>
                <TabsTrigger value="annual" className="text-[11px] py-1.5">Annual</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Hours per week + tax rate */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Hours per Week</label>
              <div className="relative">
                <Clock className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <NumberInput
                  type="number" inputMode="numeric" min={1} max={168}
                  value={hoursPerWeek || ''}
                  onChange={(e) => setHoursPerWeek(parseNum(e.target.value))}
                  className="pl-8"
                  placeholder="40"
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Tax Rate (%)</label>
              <div className="relative">
                <Percent className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <NumberInput
                  type="number" inputMode="decimal" step="0.1" min={0} max={100}
                  value={taxRate || ''}
                  onChange={(e) => setTaxRate(parseNum(e.target.value))}
                  className="pl-8"
                  placeholder="22"
                />
              </div>
            </div>
          </div>

          {/* Big result — annual */}
          <div className="rounded-xl border border-border/60 bg-primary/5 p-4 sm:p-5">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Annual Salary</div>
            <div className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums">{fmtUSD(calc.annual)}</div>
            <div className="mt-2 text-[10px] text-muted-foreground">
              Based on {fmtUSD(amount)} {FREQ_LABELS[inputFreq].short} · {hoursPerWeek} hr/wk
            </div>
          </div>

          {/* All 6 frequencies */}
          <div>
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Equivalent Pay in All 6 Frequencies</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {allFreqs.map(({ freq, value }) => (
                <div
                  key={freq}
                  className={`rounded-lg border p-3 ${
                    freq === inputFreq
                      ? 'border-primary/60 bg-primary/10'
                      : 'border-border/40 bg-muted/30'
                  }`}
                >
                  <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                    {FREQ_LABELS[freq].label}
                    {freq === inputFreq && (
                      <span className="text-[9px] px-1 py-0.5 rounded bg-primary/20 text-primary font-bold">INPUT</span>
                    )}
                  </div>
                  <div className="text-base font-bold text-foreground tabular-nums">{fmtUSD(value)}</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">{FREQ_LABELS[freq].short}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Take-home pay */}
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">Take-Home Pay (after {taxRate}% tax)</div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <div className="text-[10px] text-muted-foreground mb-0.5">Annual</div>
                <div className="text-sm sm:text-base font-bold text-foreground tabular-nums">{fmtUSD(calc.takeHomeAnnual)}</div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground mb-0.5">Monthly</div>
                <div className="text-sm sm:text-base font-bold text-foreground tabular-nums">{fmtUSD(calc.takeHomeMonthly)}</div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground mb-0.5">Weekly</div>
                <div className="text-sm sm:text-base font-bold text-foreground tabular-nums">{fmtUSD(calc.takeHomeWeekly)}</div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground mb-0.5">Hourly</div>
                <div className="text-sm sm:text-base font-bold text-foreground tabular-nums">{fmtUSD(calc.takeHomeHourly)}</div>
              </div>
            </div>
            <p className="text-[10px] text-muted-foreground/70 mt-2.5">
              Take-home = annual × (1 − tax/100). Real take-home depends on federal brackets, state tax, FICA, and deductions — use this as an estimate, not tax advice.
            </p>
          </div>
        </div>
      }
    howItWorks={HOW_IT_WORKS}
      useCases={USE_CASES}
      guide={guideContent}
          />
  );
}
