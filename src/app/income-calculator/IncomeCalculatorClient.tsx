'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  DollarSign, Receipt, TrendingUp, Shield, Users,
  Briefcase, Building2, FileText, PiggyBank, Calculator,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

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

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: DollarSign,
    title: '1. Enter Gross Income',
    desc: 'Type your total annual taxable income — salary, wages, tips, freelance earnings, side-hustle money, bonuses, and self-employment income all go here before deductions.',
  },
  {
    icon: Users,
    title: '2. Pick Filing Status + Deductions',
    desc: 'Choose Single, Married Filing Jointly, Married Separately, or Head of Household. Use the 2024 standard deduction automatically, or enter a custom itemized amount.',
  },
  {
    icon: Calculator,
    title: '3. See Federal Tax + Take-Home',
    desc: 'Instantly get your federal tax, take-home pay, effective rate (overall %), and marginal rate (the bracket your top dollar falls into) — plus a full bracket breakdown.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: Briefcase, name: 'Salaried Employees', desc: 'Estimate annual federal tax and take-home pay from a W-2 job offer, raise, or year-end bonus before the paycheck arrives.' },
  { icon: PiggyBank, name: 'Freelancers & 1099 Workers', desc: 'Plan quarterly estimated tax payments by projecting full-year income tax across all four filing statuses.' },
  { icon: Users, name: 'Married Couples', desc: 'Compare Married Filing Jointly vs Married Filing Separately side-by-side to find the lower-tax option for your household.' },
  { icon: TrendingUp, name: 'Side-Hustle Earners', desc: 'See how extra income is taxed at your marginal rate — useful for deciding whether a side gig or overtime shift is worth it.' },
  { icon: Building2, name: 'Job Offer Evaluators', desc: 'Compare gross vs net salary across two job offers. A $10k raise may only add $7k of take-home pay after federal tax.' },
  { icon: FileText, name: 'Year-End Tax Planners', desc: 'Fine-tune deductions (retirement contributions, HSA, itemized) before December 31 to lower taxable income for the current tax year.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to income tax calculator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Income Tax Calculator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">Everything you need to know about US federal income tax, the 2024 brackets, marginal vs effective rates, and how to estimate your take-home pay.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is an Income Tax Calculator?</h3>
          <p>An <strong>income tax calculator</strong> is a free online tool that estimates how much federal income tax you owe based on your gross annual income, filing status, and deductions. The US uses a <strong>progressive bracket system</strong>, meaning different chunks of your income are taxed at different rates — 10% on the first dollars you earn, climbing to 37% on the very top dollars. A good calculator walks through every bracket, computes the tax on each chunk, and adds them up for your total federal tax.</p>
          <p>The result is split into three useful numbers: your <strong>total federal tax</strong> (what you owe), your <strong>take-home pay</strong> (what hits your bank account after federal tax), and two percentage rates — the <strong>effective rate</strong> (overall average) and the <strong>marginal rate</strong> (the rate on your next dollar earned). The marginal rate matters for deciding whether overtime or a side gig is worth it; the effective rate tells you how much of your income is actually going to Washington.</p>

          <h3>Why Use Our Free Income Tax Calculator?</h3>
          <ul>
            <li><strong>Official 2024 IRS brackets</strong> — all seven brackets (10/12/22/24/32/35/37%) for all four filing statuses, embedded inline. No API call, no lookup table.</li>
            <li><strong>Four filing statuses</strong> — Single, Married Filing Jointly, Married Filing Separately, Head of Household. Each has its own thresholds and standard deduction.</li>
            <li><strong>Standard or custom deduction</strong> — use the 2024 IRS standard deduction automatically, or enter your own itemized amount (mortgage interest, state taxes, charitable giving, etc).</li>
            <li><strong>Effective vs marginal rate</strong> — see both numbers side by side. The effective rate is what you actually pay overall; the marginal rate is what your next dollar costs you.</li>
            <li><strong>Live bracket breakdown</strong> — the table highlights exactly which brackets your income falls into, so you can see how progressive taxation actually applies to your numbers.</li>
            <li><strong>100% private</strong> — runs entirely in your browser. Your salary never leaves your device. No signup, no cookies, no tracking.</li>
          </ul>

          <h3>How the US Progressive Tax System Works</h3>
          <p>The US federal income tax is <strong>progressive</strong>, which means the more you earn, the higher the rate on the additional dollars — but only on the additional dollars. Many people think "if I earn $100,001 I get pushed into the 24% bracket and owe 24% on everything." That is wrong. Only the dollar that pushed you over the threshold is taxed at 24%.</p>
          <p>Here is how it actually works for a Single filer in 2024 with $50,000 of taxable income:</p>
          <ul>
            <li><strong>10% bracket</strong> on the first $11,600 = $1,160</li>
            <li><strong>12% bracket</strong> on $11,600–$47,150 ($35,550 chunk) = $4,266</li>
            <li><strong>22% bracket</strong> on $47,150–$50,000 ($2,850 chunk) = $627</li>
            <li><strong>Total federal tax</strong> = $1,160 + $4,266 + $627 = $6,053</li>
          </ul>
          <p>The effective rate is $6,053 ÷ $50,000 = 12.1%, but the marginal rate is 22% — that is the bracket your top dollar falls into. Earning an extra $1,000 would push your top dollars further into the 22% bracket, adding about $220 of tax on that $1,000.</p>

          <h3>2024 Federal Tax Brackets Explained</h3>
          <p>Each November the IRS adjusts brackets for inflation. For <strong>tax year 2024</strong> (filed in early 2025), Single filers face these seven brackets:</p>
          <ul>
            <li><strong>10%</strong> — $0 to $11,600</li>
            <li><strong>12%</strong> — $11,600 to $47,150</li>
            <li><strong>22%</strong> — $47,150 to $100,525</li>
            <li><strong>24%</strong> — $100,525 to $191,950</li>
            <li><strong>32%</strong> — $191,950 to $243,725</li>
            <li><strong>35%</strong> — $243,725 to $609,350</li>
            <li><strong>37%</strong> — $609,350 and above</li>
          </ul>
          <p>Married Filing Jointly brackets are roughly double these thresholds at the low end (the 10% bracket goes to $23,200, the 12% to $94,300), but the 37% top bracket kicks in at $731,200. Head of Household thresholds sit between Single and MFJ. The calculator selects the right brackets for your filing status automatically.</p>

          <h3>Effective Rate vs Marginal Rate</h3>
          <p>The two rates describe your tax situation from two different angles:</p>
          <ul>
            <li><strong>Effective rate</strong> = total tax ÷ gross income. This is the average percent of your income that actually goes to federal tax. For most middle-income earners, it is much lower than people expect — usually between 8% and 18%.</li>
            <li><strong>Marginal rate</strong> = the rate on your next dollar of income. This is the bracket your top dollar falls into. If you are a Single filer earning $60,000 taxable, your marginal rate is 22% — every extra dollar is taxed at 22% until you cross into the 24% bracket.</li>
          </ul>
          <p>The marginal rate is the one that matters for decision-making: should you work overtime, take a side gig, convert a Traditional 401(k) to Roth, or realize a capital gain? The cost or benefit of that decision is taxed at your marginal rate, not your effective rate.</p>

          <h3>Standard Deduction vs Itemized Deductions</h3>
          <p>Before computing tax, you subtract a <strong>deduction</strong> from your gross income. You can take either the <strong>standard deduction</strong> (a flat amount based on filing status) or your <strong>itemized deductions</strong> (the sum of mortgage interest, state and local taxes up to $10k, charitable contributions, and medical expenses over 7.5% of AGI).</p>
          <p>For 2024 the standard deduction is:</p>
          <ul>
            <li><strong>Single or Married Filing Separately</strong> — $14,600</li>
            <li><strong>Married Filing Jointly</strong> — $29,200</li>
            <li><strong>Head of Household</strong> — $21,900</li>
          </ul>
          <p>About 90% of taxpayers now take the standard deduction because it is larger than what they could itemize after the 2017 tax law changes. Use the calculator's Custom mode only if your itemized deductions total more than the standard deduction for your status.</p>

          <h3>Filing Statuses: Single, MFJ, MFS, HoH</h3>
          <p>Your filing status determines your brackets and your standard deduction. Pick the one that matches your situation on December 31 of the tax year:</p>
          <ul>
            <li><strong>Single</strong> — unmarried, divorced, or legally separated on Dec 31.</li>
            <li><strong>Married Filing Jointly (MFJ)</strong> — you and your spouse combine income on one return. Brackets are wider, standard deduction is doubled, usually results in lower total tax.</li>
            <li><strong>Married Filing Separately (MFS)</strong> — each spouse files separately. Brackets are halved, some credits are disallowed, but useful in specific cases (large medical expenses, income-based loan payments, spouse has prior tax liability).</li>
            <li><strong>Head of Household (HoH)</strong> — unmarried but paying more than half the cost of keeping up a home for a qualifying dependent. Brackets and standard deduction are higher than Single.</li>
          </ul>

          <h3>Step-by-Step: Using the Income Tax Calculator</h3>
          <ol>
            <li><strong>Enter your gross annual income.</strong> Include salary, wages, tips, freelance, side-hustle, bonuses, and self-employment income — before any deductions.</li>
            <li><strong>Pick your filing status.</strong> Single, MFJ, MFS, or Head of Household. The standard deduction updates automatically.</li>
            <li><strong>Choose Standard or Custom deduction.</strong> Most users should leave it on Standard. Switch to Custom only if you itemize (mortgage interest + SALT + charity + large medical).</li>
            <li><strong>Read the results.</strong> Estimated Federal Tax is the headline number. Take-Home Pay is what's left after federal tax. Effective and Marginal rates are shown side by side.</li>
            <li><strong>Scan the bracket breakdown table.</strong> Highlighted rows are the brackets your taxable income falls into. Only the portion in each bracket is taxed at that bracket's rate.</li>
          </ol>

          <h3>What's Not Included: FICA, State Tax, Credits</h3>
          <p>This calculator estimates <strong>federal income tax only</strong>. Your real paycheck has more deductions than that:</p>
          <ul>
            <li><strong>FICA</strong> — Social Security (6.2% up to $168,600 in 2024) and Medicare (1.45% on all wages, plus 0.9% Additional Medicare Tax over $200k single). Employees pay ~7.65% combined.</li>
            <li><strong>State income tax</strong> — varies from 0% (TX, FL, WA, NV, SD, WY, AK, TN, NH for wages) to over 13% (CA top marginal rate).</li>
            <li><strong>Local income tax</strong> — some cities and counties (NYC, Baltimore, many Ohio municipalities) add another 1–4%.</li>
            <li><strong>Tax credits</strong> — Child Tax Credit (up to $2,000 per child), Earned Income Credit, Education credits, Saver's Credit. These reduce tax dollar-for-dollar.</li>
            <li><strong>Pre-tax deductions</strong> — 401(k), HSA, FSA, health insurance premiums reduce taxable income before the bracket math runs.</li>
          </ul>
          <p>Your actual take-home will be lower than what this calculator shows. Use the result as a federal-tax estimate, then layer in FICA and state tax separately.</p>

          <h3>Tips for Reducing Your Federal Tax Bill</h3>
          <ul>
            <li><strong>Max retirement contributions</strong> — 401(k) up to $23,000 in 2024 ($30,500 if 50+), Traditional IRA up to $7,000. Every dollar is pre-tax, lowering taxable income.</li>
            <li><strong>Fund an HSA</strong> — up to $4,150 single / $8,300 family in 2024, triple-tax-advantaged (pre-tax in, tax-free growth, tax-free out for medical).</li>
            <li><strong>Bunch itemized deductions</strong> — alternate years between standard and itemized by prepaying charitable gifts or pulling them forward into the current year.</li>
            <li><strong>Harvest tax losses</strong> — sell losing investments to offset gains, then buy a similar (not identical) fund to stay invested.</li>
            <li><strong>Contribute to a 529 plan</strong> — many states offer a deduction or credit for 529 contributions, even if you take the federal standard deduction.</li>
            <li><strong>Time income strategically</strong> — if you are near a bracket boundary, defer a bonus into January or accelerate a deductible expense into December.</li>
          </ul>

          <h3>Ready to Calculate Your Federal Income Tax?</h3>
          <p>Now you know what an income tax calculator does, how the US progressive bracket system works, what your effective and marginal rates mean, and what is (and is not) included. Scroll back to the calculator above, enter your gross annual income, pick your filing status, and see your estimated federal tax, take-home pay, and full bracket breakdown in under a second.</p>
          <p><a href="#tool">Jump back to the income tax calculator ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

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
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/income-calculator.webp"
          alt="Free online income calculator converting hourly wage to annual, monthly, and weekly income"
        />
      }
      title="Income Tax Calculator"
      seoTitle="Income Tax Calculator"
      seoDescription="Free 2024 US federal income tax calculator. Enter gross annual income, filing status (single, married jointly, married separately, head of household), and standard or custom deductions. See taxable income, federal tax, effective rate, marginal rate, and take-home pay."
      icon={Calculator}
      statusNote="100% on-device"
      tagline="Hourly, daily, weekly, monthly and yearly pay conversions."
      inlineNav={<ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/income-calculator/" family="Calculators" />}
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
            <div className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums">{fmtUSD(calc.tax)}</div>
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
    howItWorks={HOW_IT_WORKS}
    useCases={USE_CASES}
    guide={guideContent}
        />
  );
}
