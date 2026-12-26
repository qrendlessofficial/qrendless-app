'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { NumberInput } from '@/components/ui/number-input';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CompareBars, ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { DollarSign, TrendingUp, BadgePercent, Percent, Coins, Calculator } from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Markup Calculator — two calculation modes.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * Mode A (cost + markup% → selling price):
 *   sellingPrice = cost × (1 + markup/100)
 *   profit      = sellingPrice − cost
 *   margin%     = profit / sellingPrice × 100
 *
 * Mode B (cost + selling price → markup%):
 *   markup% = (sellingPrice − cost) / cost × 100
 *   profit  = sellingPrice − cost
 *   margin% = (sellingPrice − cost) / sellingPrice × 100
 */

type Mode = 'markup' | 'selling';

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function fmtPct(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '0.00%';
  return `${n.toFixed(2)}%`;
}

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: DollarSign,
    title: '1. Enter Your Cost',
    desc: 'Type what you paid to produce, buy, or acquire the item — your unit cost. For a handmade product, include materials + labor + packaging per unit.',
  },
  {
    icon: Percent,
    title: '2. Pick a Mode',
    desc: 'Mode 1: enter cost + markup % to find selling price. Mode 2: enter cost + selling price to recover the markup % and profit margin.',
  },
  {
    icon: Calculator,
    title: '3. See Selling Price, Profit, Margin',
    desc: 'Get the selling price, dollar profit, and profit margin % in real time. Quick buttons (25/50/75/100/150/200%) make common retail markups one tap.',
  },
];

export default function MarkupCalculatorClient() {
  const [mode, setMode] = useState<Mode>('markup');
  const [cost, setCost] = useState<number>(50);
  const [markupPct, setMarkupPct] = useState<number>(60);
  const [sellingPrice, setSellingPrice] = useState<number>(80);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const c = Math.max(0, cost);
    if (mode === 'markup') {
      const m = Math.max(0, markupPct);
      const selling = c * (1 + m / 100);
      const profit = selling - c;
      const margin = selling > 0 ? (profit / selling) * 100 : 0;
      return { cost: c, markup: m, selling, profit, margin };
    } else {
      const s = Math.max(0, sellingPrice);
      const markup = c > 0 ? ((s - c) / c) * 100 : 0;
      const profit = s - c;
      const margin = s > 0 ? (profit / s) * 100 : 0;
      return { cost: c, markup, selling: s, profit, margin };
    }
  }, [mode, cost, markupPct, sellingPrice]);

  const quickMarkups = [25, 50, 75, 100, 150, 200];

  return (
    <GeneratorToolShell toolFirst={true} bareTool={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/markup-calculator.webp"
          alt="Free online markup calculator showing selling price, profit, and margin from cost and markup percentage"
        />
      }
      title="Markup Calculator"
      seoTitle="Markup Calculator"
      seoDescription="Free markup calculator with two modes. Enter cost + markup % to find selling price, profit, and profit margin %. Or enter cost + selling price to recover the markup % and margin %. Live calculation as you type."
      icon={TrendingUp}
      statusNote="100% on-device"
      tagline="Sell price and margin from cost and markup percentage."
      inlineNav={<ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/markup-calculator/" family="Calculators" />}
      features={[
        { icon: TrendingUp, title: 'Cost → Selling Price', desc: 'Enter the cost of an item and a markup percentage to instantly compute the selling price, profit in dollars, and profit margin as a percent of revenue.' },
        { icon: Percent, title: 'Selling → Markup %', desc: 'Already know what you charge and what it costs? Recover the markup percentage so you can compare pricing strategies and benchmark gross margin.' },
        { icon: BadgePercent, title: 'Markup vs Margin', desc: 'The two are different: markup is profit ÷ cost, margin is profit ÷ revenue. A 50% markup is only a 33% margin. This tool shows both so you price correctly.' },
        { icon: Coins, title: 'Quick Markup Buttons', desc: 'One-tap presets for common retail markups: 25%, 50%, 75%, 100% (keystone), 150%, 200%. Fine-tune any value from 0–500% with the slider.' },
      ]}
      faqs={[
        { q: 'What is the difference between markup and margin?', a: 'Markup is profit ÷ cost. Margin is profit ÷ selling price (revenue). A 50% markup on a $100 cost gives a $150 selling price, $50 profit. The markup is 50/100 = 50%. But the margin is 50/150 = 33%. They describe the same dollar profit from different bases.' },
        { q: 'How is selling price calculated from cost and markup %?', a: 'Selling price = cost × (1 + markup/100). For example, a $50 cost at 60% markup → $50 × 1.60 = $80 selling price. Profit = $80 − $50 = $30. Margin = $30 ÷ $80 = 37.5%.' },
        { q: 'What is "keystone" pricing?', a: 'Keystone is retail shorthand for a 100% markup — doubling the cost. A $40 item is sold for $80. The markup is 100%; the margin is 50%. Many retailers use keystone as a default pricing rule.' },
        { q: 'Why does my margin not equal my markup?', a: 'Because they have different denominators. Margin is always smaller than markup for the same profit. 50% margin requires a 100% markup; 50% markup produces only 33% margin. Always confirm which one a contract or vendor means.' },
        { q: 'Is my data private?', a: 'Yes. All calculations run entirely in your browser. No costs, prices, or profit figures are sent anywhere.' },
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
                      <TabsTrigger value="markup" className="text-xs">Cost + Markup % → Selling Price</TabsTrigger>
                      <TabsTrigger value="selling" className="text-xs">Cost + Selling Price → Markup %</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>

                {/* Cost input */}
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Cost ($)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <NumberInput
                      type="number" inputMode="decimal" step="0.01" min={0}
                      value={cost || ''}
                      onChange={(e) => setCost(parseNum(e.target.value))}
                      className="pl-8"
                      placeholder="50.00"
                    />
                  </div>
                  <p className="text-[10px] text-muted-foreground/70 mt-1.5">What you paid to produce, buy, or acquire the item — your unit cost.</p>
                </div>

                {/* Mode-specific second input */}
                {mode === 'markup' ? (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Markup Percentage</label>
                      <span className="text-sm font-bold text-foreground tabular-nums">{markupPct}%</span>
                    </div>
                    <Slider value={[markupPct]} min={0} max={500} step={1} onValueChange={(v) => setMarkupPct(v[0] ?? 60)} />
                    <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>0%</span><span>250%</span><span>500%</span></div>

                    <div className="mt-3">
                      <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5">Quick Markups</div>
                      <div className="grid grid-cols-6 gap-2">
                        {quickMarkups.map((m) => (
                          <Button
                            key={m} type="button"
                            variant={markupPct === m ? 'default' : 'secondary'}
                            className="h-9 text-xs font-semibold"
                            onClick={() => setMarkupPct(m)}
                          >{m}%</Button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Selling Price ($)</label>
                    <div className="relative">
                      <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                      <NumberInput
                        type="number" inputMode="decimal" step="0.01" min={0}
                        value={sellingPrice || ''}
                        onChange={(e) => setSellingPrice(parseNum(e.target.value))}
                        className="pl-8"
                        placeholder="80.00"
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground/70 mt-1.5">The price you charge the customer. Profit = selling price − cost.</p>
                  </div>
                )}

                {/* Live stat cards */}
                <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">
                      {mode === 'markup' ? 'Selling Price' : 'Markup %'}
                    </div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">
                      {mode === 'markup' ? fmtUSD(calc.selling) : fmtPct(calc.markup)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Profit</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.profit)}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Margin %</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtPct(calc.margin)}</div>
                    <div className="text-[9px] text-muted-foreground/70">profit ÷ selling price</div>
                  </div>
                </div>

                {/* Note */}
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  <span className="font-bold text-foreground">{fmtUSD(calc.cost)}</span> cost ·{' '}
                  <span className="font-bold text-signal">{fmtUSD(calc.profit)}</span> profit ·{' '}
                  <span className="font-bold text-foreground">{fmtPct(calc.margin)}</span> margin. Margin is always smaller than markup (profit ÷ cost). Estimate only — excludes tax, fees, and operating expenses.
                </p>
              </div>
            </div>

            {/* RIGHT — live compare graph */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Breakdown</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <CompareBars
                  ariaLabel={`Bar chart: cost ${fmtUSD(calc.cost)}, selling price ${fmtUSD(calc.selling)}, markup ${fmtPct(calc.markup)}`}
                  rows={[
                    { label: 'Cost', value: Math.max(0, calc.cost), formatted: fmtUSD(Math.max(0, calc.cost)), color: CHART_INK },
                    { label: 'Selling Price', value: Math.max(0, calc.selling), formatted: fmtUSD(Math.max(0, calc.selling)), color: CHART_SIGNAL },
                    { label: 'Markup', value: Math.max(0, calc.markup), formatted: fmtPct(calc.markup), color: CHART_PRIMARY },
                  ]}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — bars compare your cost, the selling price, and the markup on top.
              </p>
            </div>
          </div>
        </div>
      }
    howItWorks={HOW_IT_WORKS}
        />
  );
}
