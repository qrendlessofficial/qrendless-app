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
  DollarSign, TrendingUp, BadgePercent, Percent, Coins,
  Store, ShoppingBag, Factory, Briefcase, Coffee, Tag, Calculator,
} from '@/components/shared/sprite-icons';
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

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: Store, name: 'Retail Stores', desc: 'Set shelf prices from wholesale cost using standard retail markups — keystone (100%), 2×, or 2.5× — and verify margin targets per category.' },
  { icon: ShoppingBag, name: 'Etsy & Craft Sellers', desc: 'Handmade product sellers who need to price materials + labor + profit margin correctly so they don’t underprice their work.' },
  { icon: Coffee, name: 'Cafes & Restaurants', desc: 'Food-cost markup pricing: typical restaurant food cost is 25–35% of menu price, which equals a 200–300% markup on ingredient cost.' },
  { icon: Factory, name: 'Manufacturers', desc: 'Production-line pricing: apply a markup to per-unit manufacturing cost (materials + direct labor + overhead) to hit a target gross margin.' },
  { icon: Briefcase, name: 'Freelancers & Consultants', desc: 'Service pricing: cost = your hourly rate × hours worked, plus materials; markup = profit buffer for slow months, taxes, and benefits.' },
  { icon: Tag, name: 'Wholesale to Retail', desc: 'Brand owners selling to retailers: wholesale price = cost × 2, then retailer applies 2× keystone for the shelf price. Verify each layer.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to markup calculator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Markup Calculator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">Everything you need to know about markup vs margin, keystone pricing, and how to set prices that hit your profit target.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is a Markup Calculator?</h3>
          <p>A <strong>markup calculator</strong> is a free tool that takes your unit cost and a markup percentage and tells you the selling price you should charge. It also shows the dollar profit and the resulting profit margin — because markup and margin are different, and confusing them is the most common pricing mistake small businesses make.</p>
          <p>This tool runs in two directions. <strong>Mode 1</strong> takes cost + markup % and returns selling price. <strong>Mode 2</strong> takes cost + selling price and recovers the markup % — useful when you’re reverse-engineering a competitor’s price or auditing your own pricing strategy.</p>

          <h3>Why Use Our Free Markup Calculator?</h3>
          <ul>
            <li><strong>Two calculation modes</strong> — Cost + Markup % → Selling Price, or Cost + Selling Price → Markup %. Cover both pricing workflows in one tool.</li>
            <li><strong>Markup vs margin shown together</strong> — the tool computes both so you can see that a 100% markup equals only a 50% margin. Never confuse the two again.</li>
            <li><strong>Quick markup buttons</strong> — one-tap presets for 25%, 50%, 75%, 100% (keystone), 150%, and 200% — the standard retail markups.</li>
            <li><strong>Fine-tune slider</strong> — dial any value from 0% to 500% to handle luxury goods, fashion, or specialty items with high markups.</li>
            <li><strong>Live calculation</strong> — every number updates the moment you type. No buttons, no waiting, no page reload.</li>
            <li><strong>100% private</strong> — runs in your browser. Your costs, prices, and profit figures never leave your device. No signup, no tracking.</li>
          </ul>

          <h3>Markup vs Margin: The Critical Difference</h3>
          <p>Markup and margin describe the same dollar profit from different denominators — and getting them confused will cost you money.</p>
          <ul>
            <li><strong>Markup</strong> = profit ÷ cost. A $50 cost marked up 100% gives a $100 selling price and a $50 profit. The markup is $50 ÷ $50 = 100%.</li>
            <li><strong>Margin</strong> = profit ÷ selling price. The same $50 profit on a $100 selling price is a 50% margin.</li>
          </ul>
          <p>Notice that 100% markup = 50% margin. The markup is always higher than the margin for the same profit, because the denominator (cost) is always smaller than the selling price. Many small business owners aim for a “50% margin” and accidentally compute a 50% markup — leaving real money on the table.</p>

          <h3>The Markup and Margin Formulas</h3>
          <p>The two core formulas pairs:</p>
          <ul>
            <li><strong>Mode 1 — Cost + Markup → Selling Price</strong> — sellingPrice = cost × (1 + markup% ÷ 100). Profit = sellingPrice − cost. Margin = profit ÷ sellingPrice × 100.</li>
            <li><strong>Mode 2 — Cost + Selling Price → Markup</strong> — markup% = (sellingPrice − cost) ÷ cost × 100. Profit = sellingPrice − cost. Margin = profit ÷ sellingPrice × 100.</li>
          </ul>
          <p>For example, $50 cost at 60% markup → selling price = $50 × 1.60 = $80. Profit = $80 − $50 = $30. Margin = $30 ÷ $80 × 100 = 37.5%. Note the margin (37.5%) is smaller than the markup (60%) — this is always true.</p>

          <h3>What Is Keystone Pricing?</h3>
          <p><strong>Keystone</strong> is retail shorthand for a 100% markup — doubling the wholesale cost. A $40 wholesale item is sold for $80 retail. The markup is 100% and the margin is 50%.</p>
          <p>Keystone became a default because it’s easy to calculate in your head and historically produced enough gross margin to cover rent, labor, and shrinkage in a typical retail store. Modern retail has moved away from keystone in many categories (electronics run thinner, fashion runs higher) but it remains the default for gift shops, jewelry, and small specialty retail.</p>
          <p>The “Quick Markups” row in this calculator includes 100% as the keystone preset — tap it to instantly double any cost figure.</p>

          <h3>How to Set a Markup That Hits Your Target Margin</h3>
          <p>If you know your target gross margin (say 40%), you can compute the markup you need with this formula:</p>
          <p><strong>markup% = margin ÷ (1 − margin) × 100</strong></p>
          <p>For a 40% target margin: markup% = 0.40 ÷ 0.60 × 100 = 66.67%. So a 66.67% markup produces a 40% margin. Verify with the calculator: cost $50 × 1.6667 = $83.33 selling price. Profit = $33.33. Margin = $33.33 ÷ $83.33 = 40%. Correct.</p>
          <p>Use Mode 2 in this calculator to verify any competitor’s price: enter your cost and their shelf price, see what markup and margin they’re running.</p>

          <h3>Step-by-Step: Using the Markup Calculator</h3>
          <ol>
            <li><strong>Pick the mode.</strong> Mode 1 (cost + markup → selling price) for forward pricing. Mode 2 (cost + selling price → markup) for reverse-engineering.</li>
            <li><strong>Enter your cost.</strong> Include materials + direct labor + inbound shipping + packaging — everything that goes into one unit before profit.</li>
            <li><strong>Enter the markup % or selling price.</strong> Use the slider for fine control, or tap a quick button (25/50/75/100/150/200%) for common markups.</li>
            <li><strong>Read the big result.</strong> In Mode 1 the headline is selling price; in Mode 2 the headline is markup %. Below it shows the cost, profit, and margin.</li>
            <li><strong>Verify the margin.</strong> Always check the profit margin % — it tells you what fraction of revenue is gross profit. Compare against your category’s target.</li>
          </ol>

          <h3>Typical Markups by Industry</h3>
          <ul>
            <li><strong>Grocery</strong> — 10–15% markup (1–2% net margin). Volume business; the margin is razor-thin.</li>
            <li><strong>Restaurants</strong> — 200–300% markup on food cost (65–75% gross margin). Beverage is even higher.</li>
            <li><strong>Fashion & apparel</strong> — 200–400% markup from wholesale to retail.</li>
            <li><strong>Jewelry</strong> — 200%+ (keystone is the floor; fine jewelry often 300–500%).</li>
            <li><strong>Electronics</strong> — 30–60% markup on small accessories, 8–15% on big-ticket items.</li>
            <li><strong>Handmade / Etsy</strong> — typically 100–200% to cover the labor and slow inventory turns.</li>
            <li><strong>Software / SaaS</strong> — 80%+ gross margin (i.e. 400%+ markup) because incremental cost is near zero.</li>
          </ul>

          <h3>Common Markup Mistakes to Avoid</h3>
          <ul>
            <li><strong>Confusing markup with margin.</strong> If a vendor asks for “a 50% margin” and you compute a 50% markup, you’ve underpriced by ~17%. Always confirm which the other party means.</li>
            <li><strong>Forgetting overhead in the cost.</strong> Rent, utilities, marketing, payment processing fees, returns, and shrinkage are not in your unit cost — they come out of gross profit. Set your margin high enough to absorb them.</li>
            <li><strong>Ignoring payment processing fees.</strong> A 2.9% + $0.30 card fee on a $50 sale is 3.5% of revenue. If your margin is 30%, that’s 12% of your profit gone to Stripe.</li>
            <li><strong>Underpricing labor.</strong> Handmade sellers often price materials + a few dollars of “time” — but labor should be at your hourly rate × actual hours, plus a profit buffer for slow weeks.</li>
            <li><strong>Setting one markup for everything.</strong> Loss-leader items can run lower markup to drive traffic; premium items should run higher. Segment your pricing.</li>
            <li><strong>Not revisiting pricing when costs change.</strong> Wholesale cost jumps 10%? A flat-dollar markup doesn’t preserve margin. Use a percentage markup and the math adjusts automatically.</li>
          </ul>

          <h3>Ready to Price Your Products?</h3>
          <p>Now you know the difference between markup and margin, how keystone works, what typical markups look like in your industry, and how to convert a target margin into the markup you need. Scroll back to the calculator above, enter your cost, choose a mode, and see your selling price, profit, and margin instantly.</p>
          <p><a href="#tool">Jump back to the markup calculator ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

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
    <GeneratorToolShell toolFirst={true}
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
        <div className="space-y-5">
          {/* Mode tabs */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Mode</label>
            <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
              <TabsList className="h-9 w-full grid grid-cols-2">
                <TabsTrigger value="markup" className="text-xs">Cost + Markup % → Selling Price</TabsTrigger>
                <TabsTrigger value="selling" className="text-xs">Cost + Selling Price → Markup %</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Cost input */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Cost ($)</label>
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
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Markup Percentage</label>
                <span className="text-sm font-bold text-foreground tabular-nums">{markupPct}%</span>
              </div>
              <Slider value={[markupPct]} min={0} max={500} step={1} onValueChange={(v) => setMarkupPct(v[0] ?? 60)} />
              <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>0%</span><span>250%</span><span>500%</span></div>

              <div className="mt-3">
                <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Quick Markups</div>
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
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Selling Price ($)</label>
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

          {/* Big result */}
          <div className="rounded-xl border border-border/60 bg-primary/5 p-4 sm:p-5">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              {mode === 'markup' ? 'Selling Price' : 'Markup Percentage'}
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums">
              {mode === 'markup' ? fmtUSD(calc.selling) : fmtPct(calc.markup)}
            </div>
            <div className="mt-2 text-[10px] text-muted-foreground">
              {fmtUSD(calc.cost)} cost · {fmtUSD(calc.profit)} profit · {fmtPct(calc.margin)} margin
            </div>
          </div>

          {/* Result grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Profit</div>
              <div className="text-base sm:text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{fmtUSD(calc.profit)}</div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                {mode === 'markup' ? 'Markup %' : 'Selling Price'}
              </div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">
                {mode === 'markup' ? fmtPct(calc.markup) : fmtUSD(calc.selling)}
              </div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3 col-span-2">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Profit Margin %</div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtPct(calc.margin)}</div>
              <div className="text-[10px] text-muted-foreground/70 mt-1">Margin = profit ÷ selling price. Note this is always smaller than markup (which is profit ÷ cost).</div>
            </div>
          </div>

          <p className="text-[10px] text-muted-foreground/70 leading-relaxed">
            Estimate only. Does not include sales tax, discounts, payment processing fees, shipping, or operating expenses. Use it for pricing strategy and gross margin benchmarking.
          </p>
        </div>
      }
    howItWorks={HOW_IT_WORKS}
    useCases={USE_CASES}
    guide={guideContent}
        />
  );
}
