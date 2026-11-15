'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { NumberInput } from '@/components/ui/number-input';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DollarSign, BadgePercent, Percent, TrendingUp, Tag, Receipt,
  Calculator, ShoppingCart, Store, Building2, Users,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Sales Tax Calculator — add-tax and reverse-tax modes.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * Add tax (pre-tax → total):
 *   tax   = preTax × (rate / 100)
 *   total = preTax + tax = preTax × (1 + rate/100)
 *
 * Reverse tax (total → pre-tax):
 *   preTax = total / (1 + rate/100)
 *   tax    = total − preTax
 */

type Mode = 'add' | 'reverse';

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

const HOW_IT_WORKS = [
  { icon: Receipt, title: '1. Enter Price', desc: 'Type the pre-tax price of your item or purchase.' },
  { icon: Percent, title: '2. Set Tax Rate', desc: 'Enter the sales tax percentage for your location.' },
  { icon: Calculator, title: '3. See Final Price', desc: 'Get the tax amount and total price — instantly.' },
];

const USE_CASES = [
  { icon: ShoppingCart, name: 'Shoppers', desc: 'Calculate final prices before checkout — know the true cost including tax.' },
  { icon: Store, name: 'Retailers', desc: 'Verify POS tax calculations — ensure your register charges the right amount.' },
  { icon: Receipt, name: 'E-commerce Sellers', desc: 'Calculate tax for different states — know what to charge customers.' },
  { icon: Building2, name: 'Business Owners', desc: 'Budget for business purchases — include sales tax in expense projections.' },
  { icon: Calculator, name: 'Accountants', desc: 'Verify tax filings — reconcile sales tax collected with calculated amounts.' },
  { icon: Users, name: 'Travelers', desc: 'Compare sales tax rates across states — plan purchases in lower-tax locations.' },
];

const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-3xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Sales Tax Calculator: The Complete Guide</h2>
        </div>
        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-strong:text-foreground">
          <p>A sales tax calculator computes the tax amount and final price for any purchase. By entering the pre-tax price and the sales tax rate, you can see exactly what you will pay at the register.</p>
                <h3>How Sales Tax Works</h3>
                <p>Sales tax is a percentage added to the price of goods at the point of sale. The formula is Tax = Price x (Rate / 100). Final Price = Price + Tax.</p>

                <h3>State vs Local Sales Tax</h3>
                <p>Most states have a base rate (e.g., 6% in California). Counties and cities add their own rates on top. Some states have no sales tax at all (Oregon, Montana, etc.).</p>

                <h3>Who Uses a Sales Tax Calculator?</h3>
                <p>Shoppers, retailers, e-commerce sellers, business owners, accountants, and travelers.</p>

                <h3>Sales Tax Exemptions</h3>
                <p>Many states exempt groceries, prescription drugs, and clothing from sales tax. Some have tax-free weekends for back-to-school shopping.</p>

                <h3>Ready to Calculate Sales Tax?</h3>
                <p>Enter the price and sales tax rate above. The calculator shows the tax amount and total price.</p>

        </article>
      </div>
    </div>
  </section>
);

export default function SalesTaxCalculatorClient() {
  const [mode, setMode] = useState<Mode>('add');
  const [preTax, setPreTax] = useState<number>(100);
  const [total, setTotal] = useState<number>(108);
  const [rate, setRate] = useState<number>(7.25);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const r = Math.max(0, rate);
    if (mode === 'add') {
      const pre = Math.max(0, preTax);
      const tax = pre * (r / 100);
      const tot = pre + tax;
      return { pre, tax, tot };
    } else {
      const tot = Math.max(0, total);
      const pre = (1 + r / 100) > 0 ? tot / (1 + r / 100) : 0;
      const tax = Math.max(0, tot - pre);
      return { pre, tax, tot };
    }
  }, [mode, preTax, total, rate]);

  const quickStates = [
    { label: 'CA', rate: 7.25 },
    { label: 'NY', rate: 8.0 },
    { label: 'TX', rate: 6.25 },
    { label: 'FL', rate: 6.0 },
    { label: 'No Tax', rate: 0 },
  ];

  return (
    <GeneratorToolShell toolFirst={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/sales-tax-calculator.webp"
          alt="Free online sales tax calculator showing final price with tax added or pre-tax amount removed"
        />
      }
      title="Sales Tax Calculator"
      seoTitle="Sales Tax Calculator"
      seoDescription="Free sales tax calculator with two modes. Add tax: enter pre-tax amount and rate to find tax amount and total with tax. Reverse tax: enter total and rate to find the pre-tax amount. Quick buttons for CA 7.25%, NY 8%, TX 6.25%, FL 6%, no-tax 0%."
      icon={Receipt}
      statusNote="100% on-device"
      tagline="Price with tax, tax amount and the pre-tax price both ways."
      inlineNav={<ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/sales-tax-calculator/" family="Calculators" />}
      features={[
        { icon: Tag, title: 'Add Tax Mode', desc: 'Enter the pre-tax price and a tax rate to compute the tax amount and the total with tax — perfect for ringing up a sale or estimating checkout total.' },
        { icon: TrendingUp, title: 'Reverse Tax Mode', desc: 'Already know the total charged and the tax rate? Reverse mode recovers the original pre-tax amount so you can split tax from total.' },
        { icon: BadgePercent, title: 'Quick State Buttons', desc: 'One-tap presets for state base rates: California 7.25%, New York 8%, Texas 6.25%, Florida 6%, and a no-tax (0%) option. Fine-tune any rate with the slider.' },
        { icon: Receipt, title: 'Checkout-Ready Output', desc: 'Clean dollar output for tax amount and grand total. Use it for receipts, expense reports, budgeting, or splitting the bill at checkout.' },
      ]}
      faqs={[
        { q: 'How is sales tax added to a price?', a: 'Multiply the pre-tax amount by the rate (as a decimal) to get the tax, then add it to the pre-tax amount. For example, $100 × 7.25% = $7.25 tax → total $107.25. Equivalently, total = pre-tax × (1 + rate/100).' },
        { q: 'How do I reverse a sales tax from a total?', a: 'Divide the total by (1 + rate/100) to get the pre-tax amount, then subtract to get the tax. For example, $107.25 total at 7.25% tax → $107.25 ÷ 1.0725 = $100 pre-tax, $7.25 tax. This recovers the original sticker price.' },
        { q: 'Do the quick state buttons include local taxes?', a: 'No. The preset rates are base state rates only (CA 7.25%, NY 8%, TX 6.25%, FL 6%). Cities and counties often add on top — California localities can reach 10%+ and New York City ~8.875%. Use the slider or input to enter the combined rate.' },
        { q: 'Why do some states have no sales tax?', a: 'Five US states have no state-level sales tax: Alaska, Delaware, Montana, New Hampshire, and Oregon. (Alaska allows local sales taxes.) Many other countries have a VAT (value-added tax) instead — the math is the same; just use the country\'s rate.' },
        { q: 'Is my data private?', a: 'Yes. All calculations run entirely in your browser. No prices or tax amounts are sent anywhere.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Mode tabs */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Mode</label>
            <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
              <TabsList className="h-9 w-full grid grid-cols-2">
                <TabsTrigger value="add" className="text-xs">Add Tax (Pre-Tax → Total)</TabsTrigger>
                <TabsTrigger value="reverse" className="text-xs">Reverse Tax (Total → Pre-Tax)</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Amount input — label changes by mode */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
              {mode === 'add' ? 'Pre-Tax Amount ($)' : 'Total Amount with Tax ($)'}
            </label>
            <div className="relative">
              <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <NumberInput
                type="number" inputMode="decimal" step="0.01" min={0}
                value={(mode === 'add' ? preTax : total) || ''}
                onChange={(e) => {
                  const v = parseNum(e.target.value);
                  if (mode === 'add') setPreTax(v);
                  else setTotal(v);
                }}
                className="pl-8"
                placeholder={mode === 'add' ? '100.00' : '107.25'}
              />
            </div>
          </div>

          {/* Rate slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Tax Rate (%)</label>
              <span className="text-sm font-bold text-foreground tabular-nums">{rate.toFixed(2)}%</span>
            </div>
            <Slider value={[rate]} min={0} max={15} step={0.05} onValueChange={(v) => setRate(v[0] ?? 7.25)} />
            <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>0%</span><span>7.5%</span><span>15%</span></div>
          </div>

          {/* Quick state rate buttons */}
          <div>
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Quick State Rates</div>
            <div className="grid grid-cols-5 gap-2">
              {quickStates.map((s) => (
                <Button
                  key={s.label}
                  type="button"
                  variant={rate === s.rate ? 'default' : 'secondary'}
                  className="h-auto py-2 px-1 text-[10px] sm:text-xs font-semibold leading-tight"
                  onClick={() => setRate(s.rate)}
                >
                  <span className="block">
                    {s.label}
                    <span className="block text-[9px] font-normal opacity-70">{s.rate}%</span>
                  </span>
                </Button>
              ))}
            </div>
          </div>

          {/* Big result */}
          <div className="rounded-xl border border-border/60 bg-primary/5 p-4 sm:p-5">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              {mode === 'add' ? 'Total (With Tax)' : 'Pre-Tax Amount'}
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums">
              {fmtUSD(mode === 'add' ? calc.tot : calc.pre)}
            </div>
            <div className="mt-2 text-[10px] text-muted-foreground">
              {rate.toFixed(2)}% tax on {fmtUSD(mode === 'add' ? calc.pre : calc.tot)}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                {mode === 'add' ? 'Pre-Tax Amount' : 'Total with Tax'}
              </div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">
                {fmtUSD(mode === 'add' ? calc.pre : calc.tot)}
              </div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Tax Amount</div>
              <div className="text-base sm:text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{fmtUSD(calc.tax)}</div>
            </div>
          </div>

          <p className="text-[10px] text-muted-foreground/70 leading-relaxed">
            Estimate only. Actual sales tax may include state, county, city, and special district components, and some items (groceries, prescription drugs) may be exempt. Use the slider to enter your exact combined local rate.
          </p>
        </div>
      }
    howItWorks={HOW_IT_WORKS}
      useCases={USE_CASES}
      guide={guideContent}
          />
  );
}
