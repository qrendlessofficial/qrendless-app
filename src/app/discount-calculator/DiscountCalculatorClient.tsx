'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  BadgePercent, DollarSign, Tag, TrendingDown,
} from 'lucide-react';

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
    <GeneratorToolShell toolFirst={true}
      title="Discount Calculator"
      seoTitle="Discount Calculator"
      seoDescription="Free discount calculator with two modes: (1) original price + discount % to find final sale price and savings; (2) final sale price + discount % to find the original price (reverse). Quick buttons 10/20/25/30/50/70%. 100% browser-based."
      features={[
        { icon: Tag, title: 'Forward: Find Sale Price', desc: 'Enter the original price and a discount percentage to compute the savings and the final sale price instantly — perfect for shopping.' },
        { icon: TrendingDown, title: 'Reverse: Find Original', desc: 'Already know the sale price and discount? Reverse-mode recovers the original pre-discount price so you can verify the deal.' },
        { icon: BadgePercent, title: 'Quick Discount Buttons', desc: 'One-tap presets for common markdowns: 10%, 20%, 25%, 30%, 50%, 70%. Fine-tune any value from 0-100% with the slider.' },
        { icon: DollarSign, title: 'Clear Savings', desc: 'See the dollar amount you save alongside the percentage, so you always know exactly how much the discount is worth in real money.' },
      ]}
      faqs={[
        { q: 'How is the final price calculated?', a: 'In forward mode: savings = original × (discount% ÷ 100), and final price = original − savings. For example, a $100 item at 20% off saves $20, final price $80.' },
        { q: 'How does the reverse mode work?', a: 'Given a final sale price and a discount percentage, the original price = final ÷ (1 − discount% ÷ 100). For example, $80 final at 20% off → $80 ÷ 0.80 = $100 original.' },
        { q: 'What is a "stacked" discount and can this calculator handle it?', a: 'Stacked discounts (e.g. 30% off + extra 20% off) are applied sequentially: 100 × 0.70 × 0.80 = $56. To model this, set the discount to 30%, note the result, then enter that as the new original with a 20% discount.' },
        { q: 'Why does the percentage slider cap at 100%?', a: 'A 100% discount means the item is free. Percentages above 100% would imply the seller pays you — not a real discount. The slider is bounded to real-world markdowns.' },
        { q: 'Is my data private?', a: 'Yes. All calculations run entirely in your browser. No prices or discount values are sent anywhere.' },
      ]}
      toolArea={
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
              <Input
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
            <div className="text-2xl sm:text-3xl font-extrabold text-foreground tabular-nums">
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
      }
    />
  );
}
