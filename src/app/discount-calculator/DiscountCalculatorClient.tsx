'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { StarButton } from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Card, CardContent } from '@/components/ui/card';
import { NumberInput } from '@/components/ui/number-input';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CompareBars, ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import {
  BadgePercent,
  DollarSign,
  Tag,
  TrendingDown,
  ArrowRight,
  Calculator,
  Percent,
  Receipt,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));


const FEATURE_CARDS = [
        { icon: Tag, title: 'Forward: Find Sale Price', desc: 'Enter the original price and a discount percentage to compute the savings and the final sale price instantly — perfect for shopping.' },
        { icon: TrendingDown, title: 'Reverse: Find Original', desc: 'Already know the sale price and discount? Reverse-mode recovers the original pre-discount price so you can verify the deal.' },
        { icon: BadgePercent, title: 'Quick Discount Buttons', desc: 'One-tap presets for common markdowns: 10%, 20%, 25%, 30%, 50%, 70%. Fine-tune any value from 0-100% with the slider.' },
        { icon: DollarSign, title: 'Clear Savings', desc: 'See the dollar amount you save alongside the percentage, so you always know exactly how much the discount is worth in real money.' },
      ];

const HOW_IT_WORKS = [
  {
    icon: Tag,
    title: "1. Enter Original Price",
    desc: "Type the regular price of the item \u2014 what it would cost without any discount.",
  },
  {
    icon: Percent,
    title: "2. Enter Discount %",
    desc: "Type the percent off (e.g. 25 for 25%). For BOGO, use 50% for the second item.",
  },
  {
    icon: Receipt,
    title: "3. See Sale Price",
    desc: "Sale price, dollar amount saved, and final total with optional sales tax appear instantly.",
  },
];

const FAQ_ITEMS = [
        { q: 'How is the final price calculated?', a: 'In forward mode: savings = original × (discount% ÷ 100), and final price = original − savings. For example, a $100 item at 20% off saves $20, final price $80.' },
        { q: 'How does the reverse mode work?', a: 'Given a final sale price and a discount percentage, the original price = final ÷ (1 − discount% ÷ 100). For example, $80 final at 20% off → $80 ÷ 0.80 = $100 original.' },
        { q: 'What is a "stacked" discount and can this calculator handle it?', a: 'Stacked discounts (e.g. 30% off + extra 20% off) are applied sequentially: 100 × 0.70 × 0.80 = $56. To model this, set the discount to 30%, note the result, then enter that as the new original with a 20% discount.' },
        { q: 'Why does the percentage slider cap at 100%?', a: 'A 100% discount means the item is free. Percentages above 100% would imply the seller pays you — not a real discount. The slider is bounded to real-world markdowns.' },
        { q: 'Is my data private?', a: 'Yes. All calculations run entirely in your browser. No prices or discount values are sent anywhere.' },
      ];



/**
 * Discount Calculator — forward and reverse modes.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * Forward (original → sale):
 *   savings = original × (discount% / 100)
 *   final   = original − savings
 *
 * Reverse (sale → original):
 *   original = final / (1 − discount% / 100)
 *   savings  = original − final
 */

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

export default function DiscountCalculatorClient() {
  const [mode, setMode] = useState<'forward' | 'reverse'>('forward');
  const [originalPrice, setOriginalPrice] = useState<number>(100);
  const [finalPrice, setFinalPrice] = useState<number>(80);
  const [discountPct, setDiscountPct] = useState<number>(20);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const pct = Math.max(0, Math.min(100, discountPct));
    if (mode === 'forward') {
      const orig = Math.max(0, originalPrice);
      const savings = orig * (pct / 100);
      const final = orig - savings;
      return { savings, final, original: orig };
    } else {
      const final = Math.max(0, finalPrice);
      const denom = 1 - pct / 100;
      const original = denom > 0 ? final / denom : 0;
      const savings = Math.max(0, original - final);
      return { savings, final, original };
    }
  }, [mode, originalPrice, finalPrice, discountPct]);

  const quickPcts = [10, 20, 25, 30, 50, 70];

  // Presentation-only: savings as a share of the original price (for the note / top stat).
  const savingsPct = calc.original > 0 ? Math.round((calc.savings / calc.original) * 100) : 0;

  return (
  <ContentPageShell>
    <div className="flex min-h-dvh flex-col">

        <section className="qre-grid">
          <div className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 lg:px-8 xl:px-12 2xl:px-16">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0">
                            <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Percent className="h-5 w-5" /></div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.15] sm:mb-1.5">
                Discount Calculator
              </h1>
              </div>
              <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
                Find the sale price after a discount, the percent saved, or the original price before a markdown. Handles BOGO, stacked discounts, and sales tax.
              </p>
              </div>
              <div className="mt-1 flex shrink-0 items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
                <StarButton />
              </div>
            </div>
          </div>
        </section>

        <section className="qre-grid scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="w-full">

              {/* Blueprint Bench tool area — canonical two-column layout:
                  LEFT = controls + live results, RIGHT = live compare chart */}
              <div className="space-y-4">
                <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">
                  {/* LEFT — inputs + live results */}
                  <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                    <div className="space-y-4">
                      {/* Mode tabs */}
                      <div>
                        <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Mode</label>
                        <Tabs value={mode} onValueChange={(v) => setMode(v as 'forward' | 'reverse')}>
                          <TabsList className="h-9 w-full grid grid-cols-2">
                            <TabsTrigger value="forward" className="text-xs">Original → Sale Price</TabsTrigger>
                            <TabsTrigger value="reverse" className="text-xs">Sale → Original Price</TabsTrigger>
                          </TabsList>
                        </Tabs>
                      </div>

                      {/* Price input — changes label by mode */}
                      <div>
                        <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                          {mode === 'forward' ? 'Original Price ($)' : 'Final Sale Price ($)'}
                        </label>
                        <div className="relative">
                          <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                          <NumberInput
                            type="number" inputMode="decimal" step="0.01" min={0}
                            value={(mode === 'forward' ? originalPrice : finalPrice) || ''}
                            onChange={(e) => {
                              const v = parseNum(e.target.value);
                              if (mode === 'forward') setOriginalPrice(v);
                              else setFinalPrice(v);
                            }}
                            className="pl-8"
                            placeholder={mode === 'forward' ? '100.00' : '80.00'}
                          />
                        </div>
                      </div>

                      {/* Discount slider */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Discount Percentage</label>
                          <span className="text-sm font-bold text-foreground tabular-nums">{discountPct}%</span>
                        </div>
                        <Slider value={[discountPct]} min={0} max={100} step={1} onValueChange={(v) => setDiscountPct(v[0] ?? 20)} />
                        <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>0%</span><span>50%</span><span>100%</span></div>
                      </div>

                      {/* Quick discount buttons */}
                      <div>
                        <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5">Quick Discounts</div>
                        <div className="grid grid-cols-6 gap-2">
                          {quickPcts.map((p) => (
                            <Button
                              key={p} type="button"
                              variant={discountPct === p ? 'default' : 'secondary'}
                              className="h-9 text-xs font-semibold"
                              onClick={() => setDiscountPct(p)}
                            >{p}%</Button>
                          ))}
                        </div>
                      </div>

                      {/* Live stat cards */}
                      <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">
                            {mode === 'forward' ? 'Final Price' : 'Original Price'}
                          </div>
                          <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">
                            {fmtUSD(mode === 'forward' ? calc.final : calc.original)}
                          </div>
                        </div>
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">You Save</div>
                          <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.savings)}</div>
                          <div className="text-[9px] text-muted-foreground/70">{savingsPct}% off</div>
                        </div>
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">
                            {mode === 'forward' ? 'Original' : 'Final'}
                          </div>
                          <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">
                            {fmtUSD(mode === 'forward' ? calc.original : calc.final)}
                          </div>
                        </div>
                      </div>

                      {/* Note */}
                      <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                        {discountPct}% off {mode === 'forward' ? fmtUSD(calc.original) : 'final price ' + fmtUSD(calc.final)} — you save{' '}
                        <span className="font-bold text-signal">{fmtUSD(calc.savings)}</span> (<span className="font-bold text-signal">{savingsPct}%</span>) and pay{' '}
                        <span className="font-bold text-foreground">{fmtUSD(mode === 'forward' ? calc.final : calc.original)}</span>.
                      </p>
                    </div>
                  </div>

                  {/* RIGHT — live compare graph */}
                  <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                    <ChartLabel>Live Breakdown</ChartLabel>
                    <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                      <CompareBars
                        ariaLabel={`Bar chart: original price ${fmtUSD(calc.original)}, you pay ${fmtUSD(calc.final)}, you save ${fmtUSD(calc.savings)} (${savingsPct}%)`}
                        rows={[
                          { label: 'Original Price', value: Math.max(0, calc.original), formatted: fmtUSD(Math.max(0, calc.original)), color: CHART_INK },
                          { label: 'You Pay', value: Math.max(0, calc.final), formatted: fmtUSD(Math.max(0, calc.final)), color: CHART_SIGNAL },
                          { label: 'You Save', value: Math.max(0, calc.savings), formatted: fmtUSD(Math.max(0, calc.savings)), color: CHART_PRIMARY },
                        ]}
                      />
                    </div>
                    <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                      Updates live as you edit — bars compare the original price, what you pay, and what you keep.
                    </p>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* More-in + Prev/Next — right after the tool (reference position) */}
        <section className="qre-grid">
          <div className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 xl:px-12 2xl:px-16">
            <ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/discount-calculator/" family="Calculators" />
          </div>
        </section>

                <ToolDemoImage src="/images/calculator-tools/discount-calculator.webp" alt="Free online discount calculator showing sale price after a percent-off discount, plus original price reverse calculation" ariaLabel="discount calculator illustration" />

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Why Choose Us
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Discount Calculator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Sale price, percent saved, original price. Stacked discounts and BOGO. Pure JavaScript percentage math.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-3 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{card.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{card.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                How It Works
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Calculate Discounts in 3 Steps
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {HOW_IT_WORKS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <Card key={i} className="border-border/40">
                    <CardContent className="p-4 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{step.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{step.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  FAQ
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Frequently Asked Questions
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about percent-off math and BOGO.
                </p>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details
                    key={i}
                    className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors"
                  >
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Calculate Your Discount?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Sale price, percent saved, original price. Stacked discounts and BOGO. No signup.
            </p>

            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Calculator className="h-4 w-4" /> Open the Calculator
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
          </div>
        </section>

        <div className="mt-auto">
          <PremiumFooter />
        </div>
    </div>
  </ContentPageShell>
);

}
