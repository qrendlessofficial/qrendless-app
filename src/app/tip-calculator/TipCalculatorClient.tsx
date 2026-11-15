'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { NumberInput } from '@/components/ui/number-input';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import {
  Receipt, DollarSign, Users, Calculator,
  Utensils, Briefcase,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Tip Calculator + Bill Splitter.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * tipAmount = bill × (tipPct / 100)
 * totalBill = bill + tipAmount
 * perPerson = totalBill / people
 */

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

const HOW_IT_WORKS = [
  { icon: Receipt, title: '1. Enter Bill Amount', desc: 'Type the total bill before tip — the pre-tax amount is best.' },
  { icon: Users, title: '2. Set Tip %', desc: 'Choose your tip percentage — 15%, 18%, 20%, or custom.' },
  { icon: Calculator, title: '3. Split the Bill', desc: 'Enter the number of people to split the total — see per-person cost.' },
];

const USE_CASES = [
  { icon: Utensils, name: 'Diners', desc: 'Calculate tips at restaurants — never struggle with math at the table.' },
  { icon: Users, name: 'Groups', desc: 'Split the bill fairly — per-person tip and total for large parties.' },
  { icon: Receipt, name: 'Travelers', desc: 'Tip correctly in different countries — know local tipping customs.' },
  { icon: Calculator, name: 'Delivery Customers', desc: 'Calculate tip for food delivery — 15-20% is standard for good service.' },
  { icon: Utensils, name: 'Bar Patrons', desc: 'Calculate bar tabs — standard tip is $1 per drink or 15-20% of the total.' },
  { icon: Briefcase, name: 'Business Travelers', desc: 'Track tip expenses for reimbursement — calculate and record per meal.' },
];

const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-3xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Tip Calculator: The Complete Guide</h2>
        </div>
        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-strong:text-foreground">
          <p>A tip calculator computes the tip amount and total bill for any percentage. By entering the bill amount, tip percentage, and number of people, you can split the cost fairly — no mental math at the table.</p>
                <h3>How Much Should You Tip?</h3>
                <p>In the United States, standard tipping is 15-20% for restaurant service. 15% is minimum for acceptable service. 18% for good service. 20%+ for excellent service. For bartenders, $1 per drink or 15-20% of the tab.</p>

                <h3>Tipping Around the World</h3>
                <p>Tipping customs vary by country. In Japan, tipping is not expected. In Europe, 5-10% is appreciated. In Canada and the US, 15-20% is standard. Research local customs when traveling.</p>

                <h3>Who Uses a Tip Calculator?</h3>
                <p>Diners, groups splitting bills, travelers, delivery customers, bar patrons, and business travelers tracking tip expenses.</p>

                <h3>Pre-Tax vs Post-Tax Tipping</h3>
                <p>Some tip on the pre-tax amount (the subtotal). Others tip on the post-tax total. Tipping on pre-tax is technically correct. This calculator uses the bill amount you enter.</p>

                <h3>Ready to Calculate Your Tip?</h3>
                <p>Enter the bill amount, choose your tip percentage, and optionally split by the number of people above. The calculator shows the tip, total, and per-person cost.</p>

        </article>
      </div>
    </div>
  </section>
);

export default function TipCalculatorClient() {
  const [bill, setBill] = useState<number>(100);
  const [tipPct, setTipPct] = useState<number>(18);
  const [people, setPeople] = useState<number>(1);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const b = Math.max(0, bill);
    const pct = Math.max(0, tipPct);
    const p = Math.max(1, Math.floor(people || 1));
    const tipAmount = b * (pct / 100);
    const totalBill = b + tipAmount;
    const perPerson = totalBill / p;
    const tipPerPerson = tipAmount / p;
    return { tipAmount, totalBill, perPerson, tipPerPerson, people: p };
  }, [bill, tipPct, people]);

  const quickPcts = [10, 15, 18, 20, 25];

  return (
    <GeneratorToolShell toolFirst={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/tip-calculator.webp"
          alt="Free online tip calculator showing tip amount, tip per person, and total bill for any split"
        />
      }
      title="Tip Calculator"
      seoTitle="Tip Calculator"
      seoDescription="Free tip calculator. Enter bill amount, choose tip percentage (slider 0-30% with quick buttons 10/15/18/20/25%), and split by number of people. See tip amount, total bill, and per-person share."
      icon={Calculator}
      statusNote="100% on-device"
      tagline="Tip amount and split per person from any bill."
      inlineNav={<ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/tip-calculator/" family="Calculators" />}
      features={[
        { icon: Receipt, title: 'Quick Tip Buttons', desc: 'One-tap preset tip percentages: 10%, 15%, 18%, 20%, 25%. Or fine-tune any value from 0-30% with the slider for full control.' },
        { icon: Users, title: 'Bill Splitter', desc: 'Enter the number of diners (default 1) and the calculator splits the total — tip included — evenly across all people.' },
        { icon: DollarSign, title: 'Tip + Total + Per Person', desc: "See the tip amount, total bill (bill + tip), and each person's share clearly — no math required at the table." },
        { icon: Calculator, title: 'Any Group Size', desc: 'Works for solo dining, date night, or large parties. Handles service charges and split-checks with the same form.' },
      ]}
      faqs={[
        { q: 'How much should I tip?', a: 'In the US, 15-20% is standard for sit-down restaurant service. 18% is common for groups of 6+. For exceptional service, 22-25%. Counter service or takeout: 10% or none is acceptable.' },
        { q: 'Is the tip calculated on the pre-tax or post-tax amount?', a: 'Conventionally, tip is calculated on the pre-tax subtotal. This calculator uses your entered bill amount (treat it as pre-tax). If you want to tip on tax-inclusive total, enter the tax-included amount as the bill.' },
        { q: 'How is the split calculated?', a: 'Tip amount = bill × (tip% ÷ 100). Total = bill + tip. Per person = total ÷ number of people. The tip is split evenly across all diners by default.' },
        { q: 'Does this work outside the US?', a: 'Yes. In countries where tipping is not customary (Japan, much of Europe), set the tip percentage to 0. In countries with different norms, adjust the slider accordingly.' },
        { q: 'Is my data private?', a: 'Yes. All calculations run entirely in your browser. Your bill amount and tip never leave your device.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Bill amount */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Bill Amount ($)</label>
            <div className="relative">
              <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <NumberInput
                type="number" inputMode="decimal" step="0.01" min={0}
                value={bill || ''}
                onChange={(e) => setBill(parseNum(e.target.value))}
                className="pl-8"
                placeholder="100.00"
              />
            </div>
          </div>

          {/* Tip slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Tip Percentage</label>
              <span className="text-sm font-bold text-foreground tabular-nums">{tipPct}%</span>
            </div>
            <Slider value={[tipPct]} min={0} max={30} step={1} onValueChange={(v) => setTipPct(v[0] ?? 18)} />
            <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>0%</span><span>15%</span><span>30%</span></div>
          </div>

          {/* Quick buttons */}
          <div>
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Quick Tips</div>
            <div className="grid grid-cols-5 gap-2">
              {quickPcts.map((p) => (
                <Button
                  key={p} type="button"
                  variant={tipPct === p ? 'default' : 'secondary'}
                  className="h-9 text-xs font-semibold"
                  onClick={() => setTipPct(p)}
                >{p}%</Button>
              ))}
            </div>
          </div>

          {/* Number of people */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Number of People</label>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" className="h-9 w-9 p-0 text-lg" onClick={() => setPeople(Math.max(1, (people || 1) - 1))} aria-label="Fewer people">−</Button>
              <NumberInput
                type="number" inputMode="numeric" min={1}
                value={people || ''}
                onChange={(e) => setPeople(Math.max(1, Math.floor(parseNum(e.target.value))))}
                className="text-center font-semibold"
                placeholder="1"
              />
              <Button type="button" variant="outline" size="sm" className="h-9 w-9 p-0 text-lg" onClick={() => setPeople((people || 1) + 1)} aria-label="More people">+</Button>
            </div>
          </div>

          {/* Big per-person result */}
          <div className="rounded-xl border border-border/60 bg-primary/5 p-4 sm:p-5">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Per Person</div>
            <div className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums">{fmtUSD(calc.perPerson)}</div>
            <div className="mt-2 text-[10px] text-muted-foreground">{fmtUSD(bill)} bill + {tipPct}% tip · split {calc.people} way{calc.people > 1 ? 's' : ''}</div>
          </div>

          {/* Breakdown */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Tip Amount</div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.tipAmount)}</div>
              <div className="text-[9px] text-muted-foreground/70">{fmtUSD(calc.tipPerPerson)}/person</div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Total Bill</div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalBill)}</div>
              <div className="text-[9px] text-muted-foreground/70">incl. tip</div>
            </div>
          </div>
        </div>
      }
    howItWorks={HOW_IT_WORKS}
      useCases={USE_CASES}
      guide={guideContent}
          />
  );
}
