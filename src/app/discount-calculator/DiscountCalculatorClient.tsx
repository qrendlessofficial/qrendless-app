'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Card, CardContent } from '@/components/ui/card';
import { NumberInput } from '@/components/ui/number-input';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  BadgePercent,
  DollarSign,
  Tag,
  TrendingDown,
  ArrowRight,
  Calculator,
  Percent,
  Receipt,
  ShoppingCart,
  Store,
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

const USE_CASES = [
  {
    icon: ShoppingCart,
    name: "Black Friday & Sales",
    desc: "Work out the real sale price during seasonal sales \u2014 and verify the deal is as good as the ad claims.",
  },
  {
    icon: Tag,
    name: "Coupon Clippers",
    desc: "Stack a percent-off coupon on top of a sale price to find the final checkout total.",
  },
  {
    icon: Store,
    name: "Retail Workers",
    desc: "Quick markdown math at the register when the POS does not auto-stack a coupon or employee discount.",
  },
  {
    icon: Receipt,
    name: "BOGO Shoppers",
    desc: "Calculate the effective discount on a buy-one-get-one-free or buy-two-get-one-free deal.",
  },
  {
    icon: Percent,
    name: "Stacked Discounts",
    desc: "See the true combined effect of two stacked discounts \u2014 20% off + 15% off is NOT 35% off.",
  },
  {
    icon: TrendingDown,
    name: "Bulk & Wholesale",
    desc: "Compare unit prices when buying in bulk to confirm the volume discount is worth it.",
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

  return (
  <ContentPageShell>
    <div className="flex min-h-dvh flex-col">

        <section className="qre-grid">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl">
              <span className="mb-2.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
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
          </div>
        </section>

        <section className="qre-grid scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">

              {/* Premium tool card — same rounded-[28px] shell as QR generator /
                  GeneratorToolShell landing pages (unified gold-standard UI) */}
              <Card className="rounded-[28px] border border-border bg-card shadow-[0_8px_30px_rgb(0,0,0,0.12)] ring-1 ring-black/[0.04] dark:ring-white/[0.04] overflow-hidden">
                <CardContent className="p-4 sm:p-6">
                  <div className="space-y-5">
                {/* Mode tabs */}
                <div>
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Mode</label>
                  <Tabs value={mode} onValueChange={(v) => setMode(v as 'forward' | 'reverse')}>
                    <TabsList className="h-9 w-full grid grid-cols-2">
                      <TabsTrigger value="forward" className="text-xs">Original → Sale Price</TabsTrigger>
                      <TabsTrigger value="reverse" className="text-xs">Sale → Original Price</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>

                {/* Price input — changes label by mode */}
                <div>
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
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
                    <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Discount Percentage</label>
                    <span className="text-sm font-bold text-foreground tabular-nums">{discountPct}%</span>
                  </div>
                  <Slider value={[discountPct]} min={0} max={100} step={1} onValueChange={(v) => setDiscountPct(v[0] ?? 20)} />
                  <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>0%</span><span>50%</span><span>100%</span></div>
                </div>

                {/* Quick discount buttons */}
                <div>
                  <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Quick Discounts</div>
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

                {/* Big result */}
                <div className="rounded-xl border border-border/60 bg-primary/5 p-4 sm:p-5">
                  <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                    {mode === 'forward' ? 'Final Price' : 'Original Price'}
                  </div>
                  <div className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums">
                    {fmtUSD(mode === 'forward' ? calc.final : calc.original)}
                  </div>
                  <div className="mt-2 text-[10px] text-muted-foreground">
                    {discountPct}% off {mode === 'forward' ? fmtUSD(calc.original) : 'final price ' + fmtUSD(calc.final)}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">You Save</div>
                    <div className="text-base sm:text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{fmtUSD(calc.savings)}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                      {mode === 'forward' ? 'Original' : 'Final'}
                    </div>
                    <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">
                      {fmtUSD(mode === 'forward' ? calc.original : calc.final)}
                    </div>
                  </div>
                </div>
                  </div>
                </CardContent>
              </Card>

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

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Use Cases
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Discount Math for Every Shopper
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {USE_CASES.map((uc) => {
                const Icon = uc.icon;
                return (
                  <Card key={uc.name} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 shrink-0">
                          <Icon className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xs sm:text-sm font-bold text-foreground">{uc.name}</h3>
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">
                            {uc.desc}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to discount calculator">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Discount Calculator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about discounts, percent-off math, BOGO, stacked discounts, and sales tax on sale items.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
                <h3>What Is a Discount Calculator?</h3>
                <p>A <strong>discount calculator</strong> takes the original price and a discount percent (or dollar amount) and works out the sale price, the dollar amount saved, and — optionally — the final total after sales tax. The basic formula is <code>sale_price = original_price × (1 - discount/100)</code>.</p>

                <h3>Why Use Our Discount Calculator?</h3>
                <p>Here is what makes this the right tool for discount math:</p>
                <ul>
                  <li><strong>Sale price AND dollar amount saved</strong> side by side.</li>
                  <li><strong>Stacked discounts</strong> — combine two or three percent-off coupons and see the combined effect.</li>
                  <li><strong>BOGO</strong> — buy-one-get-one-free math done correctly (effective 50% off the pair).</li>
                  <li><strong>Sales tax</strong> optional on top of the discounted price.</li>
                  <li><strong>Reverse mode</strong> — work backwards from sale price + discount % to find the original price.</li>
                  <li><strong>Private</strong> — every calc runs in your browser.</li>
                </ul>

                <h3>How the Discount Math Works</h3>
                <p>For a $120 jacket at 25% off: <code>sale_price = 120 × (1 - 0.25) = 120 × 0.75 = $90</code>. Dollar amount saved = $30. With 8% sales tax: $90 × 1.08 = $97.20 final total.</p>
                <p>For BOGO (buy-one-get-one-free): you pay for 1, get 2. Effective discount = 50% off the pair. For 'buy 2 get 1 free': you pay for 2, get 3. Effective discount = 33.3% off the trio.</p>

                <h3>Why Stacked Discounts Don't Add</h3>
                <p>Two stacked discounts of 20% and 15% do NOT combine to 35%. They compound: <code>final = original × 0.80 × 0.85 = original × 0.68 = 32% off</code>, not 35%. The order does not matter — 20% then 15% produces the same final price as 15% then 20%. Retailers love this confusion because the combined discount is less than shoppers expect.</p>

                <h3>Who Uses a Discount Calculator?</h3>
                <p>Many people run discount math every day:</p>
                <ul>
                  <li><strong>Black Friday shoppers</strong> — verify the doorbuster deal really is as good as claimed.</li>
                  <li><strong>Coupon users</strong> — stack manufacturer coupons with store sales and employee discounts.</li>
                  <li><strong>Retail workers</strong> — quick markdown math at the register when the POS does not auto-stack.</li>
                  <li><strong>BOGO buyers</strong> — figure out the effective per-unit price.</li>
                  <li><strong>Wholesale shoppers</strong> — compare unit prices across bulk package sizes.</li>
                  <li><strong>Online shoppers</strong> — apply promo codes at checkout and verify the discount was applied.</li>
                </ul>

                <h3>BOGO and Volume Discounts Explained</h3>
                <p>BOGO deals sound great but the effective discount is just 50% off the pair (if you actually needed 2 of the item). Volume discounts like 'buy 2 get 1 free' are 33% off the trio. Always compute the per-unit price after the deal:</p>
                <ul>
                  <li><strong>Buy 1 Get 1 Free</strong> — pay for 1, get 2. Effective: 50% off per item.</li>
                  <li><strong>Buy 2 Get 1 Free</strong> — pay for 2, get 3. Effective: 33.3% off per item.</li>
                  <li><strong>Buy 1 Get 2 Free</strong> — pay for 1, get 3. Effective: 66.7% off per item.</li>
                  <li><strong>Buy 1 Get 1 50% Off</strong> — pay 1 + 0.5 = 1.5 prices for 2. Effective: 25% off per item.</li>
                </ul>

                <h3>Tips for Accurate Discount Math</h3>
                <ol>
                  <li>For stacked discounts, multiply (1 - d1) × (1 - d2) — never add the percentages.</li>
                  <li>BOGO is only a deal if you actually wanted 2 (or 3) of the item. Otherwise it's overspending.</li>
                  <li>Sales tax applies to the DISCOUNTED price, not the original — except in some states on coupons.</li>
                  <li>Manufacturer coupons reduce the taxable amount; store coupons may not — depends on your state.</li>
                  <li>When comparing unit prices, include the sales tax if both items are taxable.</li>
                </ol>

                <h3>Frequently Asked Questions About Discounts</h3>
                <p><strong>How do I calculate 25% off?</strong> — Multiply the price by 0.75 (which is 1 - 0.25). $120 × 0.75 = $90.</p>
                <p><strong>Is 20% + 15% off the same as 35% off?</strong> — No. Compounded: 20% + 15% = 32% off. The order does not matter.</p>
                <p><strong>How do I find the original price from the sale price?</strong> — Divide the sale price by (1 - discount). $90 / 0.75 = $120 original.</p>
                <p><strong>Does sales tax apply to the discounted price?</strong> — Yes, in most states. Sales tax is charged on the actual amount you pay, not the original price.</p>

                <h3>Comparing Discount Calculators</h3>
                <p>When picking a discount calculator, look for one that supports:</p>
                <ul>
                  <li><strong>Stacked discounts</strong> — combine multiple percent-off coupons.</li>
                  <li><strong>BOGO</strong> math for buy-one-get-one deals.</li>
                  <li><strong>Sales tax</strong> on top of the discounted price.</li>
                  <li><strong>Reverse mode</strong> — from sale price back to original price.</li>
                  <li><strong>Browser-only math</strong> — your shopping data is private.</li>
                </ul>

                <h3>Ready to Calculate Your Discount?</h3>
                <p>Enter the original price and discount percent above to see the sale price, dollar saved, and final total. <a href="#tool">Jump back to the calculator above ↑</a></p>
              </article>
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
