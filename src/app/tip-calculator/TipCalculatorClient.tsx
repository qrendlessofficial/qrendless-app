'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { NumberInput } from '@/components/ui/number-input';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { DonutChart, ChartLabel, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import {
  Receipt, DollarSign, Users, Calculator,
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
    // Tip in exact cents, rounded half-up like calculator.net:
    // 85.50 × 15% = 12.825 → $12.83 (plain float math would show $12.82).
    const tipAmount = Math.round(b * pct) / 100;
    const totalBill = b + tipAmount;
    const perPerson = totalBill / p;
    const tipPerPerson = tipAmount / p;
    return { tipAmount, totalBill, perPerson, tipPerPerson, people: p };
  }, [bill, tipPct, people]);

  const quickPcts = [10, 15, 18, 20, 25];

  // Presentation-only: tip as a share of the total bill (for the live donut center).
  const tipSharePct = calc.totalBill > 0 ? Math.round((calc.tipAmount / calc.totalBill) * 100) : 0;

  return (
    <GeneratorToolShell toolFirst={true} bareTool={true}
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
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + live results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                {/* Bill amount */}
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Bill Amount ($)</label>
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
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Tip Percentage</label>
                    <span className="text-sm font-bold text-foreground tabular-nums">{tipPct}%</span>
                  </div>
                  <Slider value={[tipPct]} min={0} max={30} step={1} onValueChange={(v) => setTipPct(v[0] ?? 18)} />
                  <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>0%</span><span>15%</span><span>30%</span></div>
                </div>

                {/* Quick buttons */}
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5">Quick Tips</div>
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
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Number of People</label>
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

                {/* Live stat cards */}
                <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Per Person</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.perPerson)}</div>
                    <div className="text-[9px] text-muted-foreground/70">split {calc.people} way{calc.people > 1 ? 's' : ''}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Tip Amount</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.tipAmount)}</div>
                    <div className="text-[9px] text-muted-foreground/70">{fmtUSD(calc.tipPerPerson)}/person</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Bill</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalBill)}</div>
                    <div className="text-[9px] text-muted-foreground/70">incl. tip</div>
                  </div>
                </div>

                {/* Note */}
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  <span className="font-bold text-signal">{fmtUSD(bill)}</span> bill +{' '}
                  <span className="font-bold text-foreground">{tipPct}%</span> tip ={' '}
                  <span className="font-bold text-foreground">{fmtUSD(calc.totalBill)}</span> total — the tip is{' '}
                  <span className="font-bold text-signal">{tipSharePct}%</span> of what you pay.
                </p>
              </div>
            </div>

            {/* RIGHT — live donut graph */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Breakdown</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <DonutChart
                ariaLabel={`Donut chart: tip is ${tipSharePct}% of the total bill`}
                segments={[
                  { label: 'Bill', value: Math.max(0, bill), formatted: fmtUSD(Math.max(0, bill)), color: CHART_INK },
                  { label: 'Tip', value: calc.tipAmount, formatted: fmtUSD(calc.tipAmount), color: CHART_SIGNAL },
                ]}
                centerLabel="Tip share"
                centerValue={`${tipSharePct}%`}
              />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — the ring splits every dollar of the final bill between the bill itself and the tip.
              </p>
            </div>
          </div>
        </div>
      }
    howItWorks={HOW_IT_WORKS}
          />
  );
}
