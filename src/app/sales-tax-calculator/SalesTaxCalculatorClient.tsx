'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { NumberInput } from '@/components/ui/number-input';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DonutChart, ChartLabel, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import {
  DollarSign, BadgePercent, Percent, TrendingUp, Tag, Receipt,
  Calculator,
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
    <GeneratorToolShell toolFirst={true} bareTool={true}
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
        { icon: BadgePercent, title: 'Quick Rate Buttons', desc: 'One-tap presets for common sales tax rates: California 7.25%, New York 8% (typical combined — the NY state base alone is 4%), Texas 6.25%, Florida 6%, and a no-tax (0%) option. Fine-tune any rate with the slider.' },
        { icon: Receipt, title: 'Checkout-Ready Output', desc: 'Clean dollar output for tax amount and grand total. Use it for receipts, expense reports, budgeting, or splitting the bill at checkout.' },
      ]}
      faqs={[
        { q: 'How is sales tax added to a price?', a: 'Multiply the pre-tax amount by the rate (as a decimal) to get the tax, then add it to the pre-tax amount. For example, $100 × 7.25% = $7.25 tax → total $107.25. Equivalently, total = pre-tax × (1 + rate/100).' },
        { q: 'How do I reverse a sales tax from a total?', a: 'Divide the total by (1 + rate/100) to get the pre-tax amount, then subtract to get the tax. For example, $107.25 total at 7.25% tax → $107.25 ÷ 1.0725 = $100 pre-tax, $7.25 tax. This recovers the original sticker price.' },
        { q: 'Do the quick rate buttons include local taxes?', a: 'No — treat the presets as single reference rates. CA 7.25%, TX 6.25%, and FL 6% are the exact base state rates; NY 8% approximates a typical combined rate (the NY state base alone is 4%). Cities and counties often add more — California localities can reach 10%+ and New York City is 8.875%. Use the slider or input to enter your exact combined rate.' },
        { q: 'Why do some states have no sales tax?', a: 'Five US states have no state-level sales tax: Alaska, Delaware, Montana, New Hampshire, and Oregon. (Alaska allows local sales taxes.) Many other countries have a VAT (value-added tax) instead — the math is the same; just use the country\'s rate.' },
        { q: 'Is my data private?', a: 'Yes. All calculations run entirely in your browser. No prices or tax amounts are sent anywhere.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + live results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                {/* Mode tabs */}
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Mode</label>
                  <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
                    <TabsList className="h-9 w-full grid grid-cols-2">
                      <TabsTrigger value="add" className="text-xs">Add Tax (Pre-Tax → Total)</TabsTrigger>
                      <TabsTrigger value="reverse" className="text-xs">Reverse Tax (Total → Pre-Tax)</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>

                {/* Amount input — label changes by mode */}
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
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
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Tax Rate (%)</label>
                    <span className="text-sm font-bold text-foreground tabular-nums">{rate.toFixed(2)}%</span>
                  </div>
                  <Slider value={[rate]} min={0} max={15} step={0.05} onValueChange={(v) => setRate(v[0] ?? 7.25)} />
                  <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>0%</span><span>7.5%</span><span>15%</span></div>
                </div>

                {/* Quick state rate buttons */}
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5">Quick State Rates</div>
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

                {/* Live stat cards */}
                <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">
                      {mode === 'add' ? 'Total (With Tax)' : 'Pre-Tax Amount'}
                    </div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">
                      {fmtUSD(mode === 'add' ? calc.tot : calc.pre)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Tax Amount</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.tax)}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">
                      {mode === 'add' ? 'Pre-Tax Amount' : 'Total with Tax'}
                    </div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">
                      {fmtUSD(mode === 'add' ? calc.pre : calc.tot)}
                    </div>
                  </div>
                </div>

                {/* Note */}
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  <span className="font-bold text-signal">{rate.toFixed(2)}%</span> tax {mode === 'add' ? 'on' : 'inside'}{' '}
                  <span className="font-bold text-foreground">{fmtUSD(mode === 'add' ? calc.pre : calc.tot)}</span> ={' '}
                  <span className="font-bold text-foreground">{fmtUSD(calc.tax)}</span> tax. Estimate only — actual tax may add county, city, and special district components; some items may be exempt.
                </p>
              </div>
            </div>

            {/* RIGHT — live donut graph */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Breakdown</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <DonutChart
                  ariaLabel={`Donut chart: tax rate ${rate.toFixed(2)}%, tax amount ${fmtUSD(calc.tax)}`}
                  segments={[
                    { label: 'Net Price', value: Math.max(0, calc.pre), formatted: fmtUSD(Math.max(0, calc.pre)), color: CHART_INK },
                    { label: 'Tax', value: Math.max(0, calc.tax), formatted: fmtUSD(Math.max(0, calc.tax)), color: CHART_SIGNAL },
                  ]}
                  centerLabel="Tax rate"
                  centerValue={`${rate.toFixed(2)}%`}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — the ring splits every dollar of the total between the net price and the tax.
              </p>
            </div>
          </div>
        </div>
      }
    howItWorks={HOW_IT_WORKS}
          />
  );
}
