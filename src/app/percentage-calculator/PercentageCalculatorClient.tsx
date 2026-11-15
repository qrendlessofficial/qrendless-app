'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { NumberInput } from '@/components/ui/number-input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Percent, Shield, Zap, TrendingUp, ShoppingCart, GraduationCap, Briefcase, Tag, Calculator, BarChart3, TrendingDown } from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Percentage Calculator — three live modes.
 * (a) What is X% of Y?      → (X/100) * Y
 * (b) X is what % of Y?     → (X/Y) * 100
 * (c) % change from X to Y  → ((Y - X) / |X|) * 100
 * 100% browser-based — pure JS math, no network.
 */

function fmt(n: number, decimals = 4): string {
  if (!Number.isFinite(n)) return '—';
  // Round + strip trailing zeros, but cap precision.
  const rounded = Number(n.toFixed(decimals));
  return rounded.toLocaleString(undefined, { maximumFractionDigits: decimals });
}

function parseNum(s: string): number {
  if (!s.trim()) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: Calculator,
    title: '1. Pick a Mode',
    desc: 'Choose between three modes: “What is X% of Y”, “X is what % of Y”, or “% change from X to Y”. Each mode solves a different real-world percentage problem.',
  },
  {
    icon: Zap,
    title: '2. Type Two Numbers',
    desc: 'Type the two values into the inputs. Results update live — no buttons to press, no waiting, no page reload. The math runs as you type.',
  },
  {
    icon: TrendingUp,
    title: '3. See the Live Result',
    desc: 'Get the answer with full precision (up to 4 decimals, trailing zeros stripped). % change mode also tells you whether it’s an increase or decrease.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: ShoppingCart, name: 'Shoppers & Discounts', desc: 'Calculate sale discounts: 25% off a $80 shirt saves $20. Or compute the original price from a discounted total and the % off.' },
  { icon: GraduationCap, name: 'Students & Homework', desc: 'Solve middle-school and high-school percentage homework: “What is 15% of 200?”, “30 is what % of 200?”, and similar one-step problems.' },
  { icon: Briefcase, name: 'Sales & Commission', desc: 'Compute sales commission (% of deal value), tipped wages, or production bonuses — “what is 3% of a $250k sale?” → $7,500 commission.' },
  { icon: BarChart3, name: 'Marketers & Analysts', desc: 'Measure month-over-month or year-over-year growth: web traffic from 12,000 to 15,000 visitors = +25% change. Or compute conversion rates.' },
  { icon: TrendingDown, name: 'Investors', desc: 'Compute gain/loss on a stock position: buy at $100, sell at $125 = +25% gain. Or in reverse: buy at $125, sell at $100 = −20% loss.' },
  { icon: Tag, name: 'Tippers & Splitters', desc: 'Tip 18% of a $64 check = $11.52 tip. Or split $80.50 across 5 diners and add 18% tip — this tool does the percentage part instantly.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to percentage calculator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Percentage Calculator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">Everything you need to know about percentages, % change, and how to calculate any percentage problem in seconds.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is a Percentage Calculator?</h3>
          <p>A <strong>percentage calculator</strong> is a free online tool that solves any of the three most common percentage problems in one second. Type two numbers and read the answer — no formula to remember, no decimals to keep track of, no calculator app to dig out. The three modes are:</p>
          <ul>
            <li><strong>X% of Y</strong> — what is 15% of 200? (answer: 30)</li>
            <li><strong>X is what % of Y</strong> — 30 is what % of 200? (answer: 15%)</li>
            <li><strong>% change from X to Y</strong> — going from 100 to 125 is what % change? (answer: +25%)</li>
          </ul>
          <p>Nearly every percentage problem in life, school, or business is one of these three. This tool handles all of them in one place.</p>

          <h3>Why Use Our Free Percentage Calculator?</h3>
          <ul>
            <li><strong>Three modes in one tool</strong> — switch between % of, % of total, and % change with one tap. No need to remember three different formulas.</li>
            <li><strong>Live calculation</strong> — every result updates the moment you type. No buttons, no waiting, no page reload.</li>
            <li><strong>Increase/decrease direction</strong> — the % change mode tells you both the magnitude (5%) and the direction (increase or decrease), so you don’t have to read the sign.</li>
            <li><strong>Handles edge cases</strong> — negative numbers, zero starting values, and decimals are all handled correctly. A dash appears when the math is undefined.</li>
            <li><strong>Full precision</strong> — up to 4 decimal places, trailing zeros stripped. The underlying math is full-precision floating point, so chained calculations stay accurate.</li>
            <li><strong>100% private</strong> — runs entirely in your browser. No data is uploaded, no signup, no cookies. Your numbers never leave your device.</li>
          </ul>

          <h3>The Three Percentage Formulas</h3>
          <p>Here are the three core formulas this calculator uses:</p>
          <ul>
            <li><strong>Mode 1: What is X% of Y?</strong> — result = (X ÷ 100) × Y. Example: 15% of 200 = 0.15 × 200 = 30.</li>
            <li><strong>Mode 2: X is what % of Y?</strong> — result = (X ÷ Y) × 100. Example: 30 ÷ 200 × 100 = 15%. Returns “—” if Y is 0 (can’t divide by zero).</li>
            <li><strong>Mode 3: % change from X to Y</strong> — result = ((Y − X) ÷ |X|) × 100. Example: (125 − 100) ÷ 100 × 100 = +25% increase. Going from 125 to 100 = (100 − 125) ÷ 125 × 100 = −20% decrease.</li>
          </ul>
          <p>Notice that % change is directional. Going from 100 to 125 is +25% (increase). Going from 125 to 100 is −20% (decrease). The two values are different because the starting point changes the denominator.</p>

          <h3>Real-World Examples of Each Mode</h3>
          <p><strong>Mode 1 — X% of Y</strong>: A store offers 25% off everything. Your cart total is $80 before the discount. The discount = 25% × $80 = $20. Final total = $80 − $20 = $60. Use this mode for tips (18% of $64), discounts (30% off $120), taxes (8.25% of $50), and commission (3% of $250k).</p>
          <p><strong>Mode 2 — X is what % of Y</strong>: You got 42 questions right out of 50 on a test. Your score = 42 ÷ 50 × 100 = 84%. Your sales rep closed $480k of a team total of $1.2M. Their share = $480k ÷ $1.2M × 100 = 40% of team quota.</p>
          <p><strong>Mode 3 — % change</strong>: Web traffic grew from 12,000 visitors in January to 15,000 in February. Change = (15,000 − 12,000) ÷ 12,000 × 100 = +25%. Stock dropped from $125 to $100. Change = (100 − 125) ÷ 125 × 100 = −20%.</p>

          <h3>Why Percent Change Is Not Symmetric</h3>
          <p>Many people are surprised that going from 100 to 125 is a 25% increase but going from 125 to 100 is a 20% decrease (not 25%). The two changes are different percentages because the denominator (the starting value) is different.</p>
          <p>From 100 to 125: change = +25 ÷ 100 × 100 = +25% increase. The starting value was 100, so 25 is divided by 100.</p>
          <p>From 125 to 100: change = −25 ÷ 125 × 100 = −20% decrease. The starting value was 125, so 25 is divided by 125.</p>
          <p>This is why investment return percentages aren’t symmetric: a 25% gain followed by a 25% loss does not return you to your starting value. $100 → $125 → $93.75. You need a 33% gain to recover from a 25% loss.</p>

          <h3>Step-by-Step: Using the Percentage Calculator</h3>
          <ol>
            <li><strong>Pick the mode.</strong> Tap the tab that matches your problem: “X% of Y”, “X is what % of Y”, or “% change”.</li>
            <li><strong>Type the first number.</strong> In Mode 1 this is the percentage (e.g. 15). In Mode 2 it’s the part (e.g. 30). In Mode 3 it’s the original (e.g. 100).</li>
            <li><strong>Type the second number.</strong> In Mode 1 this is the whole (e.g. 200). In Mode 2 it’s the whole (e.g. 200). In Mode 3 it’s the new value (e.g. 125).</li>
            <li><strong>Read the result.</strong> The big number is your answer. In Mode 3 you also see whether it’s an increase, decrease, or no change.</li>
            <li><strong>Fix any “—” output.</strong> A dash means the math is undefined — usually because you divided by zero or left a field blank. Type both values.</li>
          </ol>

          <h3>Percentage vs Percentage Points: A Common Confusion</h3>
          <p>If a bank’s savings rate rises from 2% to 3%, the rate has risen by 1 percentage point (3% − 2% = 1). The percentage increase relative to the starting rate is 50% (1 ÷ 2 = 0.5 = 50% increase).</p>
          <p>Finance and economics writers care about this distinction. Saying “the savings rate rose 1%” is ambiguous — it could mean 2% → 2.02% (a 1% relative increase) or 2% → 3% (a 1 percentage point absolute increase). The clearer statement is “rose by 1 percentage point, or 50% relative increase.”</p>
          <p>For news headlines and casual conversation, most people say “the rate rose 1%” and mean a 1 percentage point increase. For precise writing, use “percentage point” for absolute differences and “% increase” for relative differences.</p>

          <h3>Common Percentage Mistakes to Avoid</h3>
          <ul>
            <li><strong>Confusing % of with % increase.</strong> “20% of 80” is 16 (just the fraction). “A 20% increase from 80” is 96 (80 + 16). These are very different numbers.</li>
            <li><strong>Mixing up the order in % change.</strong> From 100 to 125 is +25%. From 125 to 100 is −20%. Always subtract starting from ending, then divide by the absolute value of the starting number.</li>
            <li><strong>Adding percentages.</strong> A 10% raise followed by a 10% raise is not a 20% raise. $100 → $110 → $121. The total is +21%, not +20%, because the second raise applies to the new (higher) salary.</li>
            <li><strong>Treating 0% as 100% off.</strong> 0% of $50 is $0 off, not $50 off. The free shipping you got is 0% of $50 = $0; the “free” part is a separate promotion.</li>
            <li><strong>Forgetting that percentages can exceed 100%.</strong> If your sales grew from $100k to $250k, that’s a 150% increase. Many people incorrectly say “150% of original” which is correct but means a different thing than “150% increase”.</li>
            <li><strong>Calculating discount on the wrong base.</strong> 20% off a $100 item then another 20% off the discounted price = $80 → $64 = 36% total discount, not 40%.</li>
          </ul>

          <h3>Percentage Tips and Tricks</h3>
          <ul>
            <li><strong>Swap X and Y for % of</strong> — 25% of 80 is the same as 80% of 25 (both = 20). Useful when one number is easier to compute mentally.</li>
            <li><strong>Move the decimal to divide by 100</strong> — 10% = 0.10, 25% = 0.25, 50% = 0.5. To find 8.25% of $50, compute 0.0825 × $50 = $4.125.</li>
            <li><strong>Use 10% as a building block</strong> — to find 15%, compute 10% then add half of that. To find 30%, triple the 10% number.</li>
            <li><strong>Reverse % using division</strong> — if a $80 item is the post-25%-discount price, original = $80 ÷ (1 − 0.25) = $80 ÷ 0.75 = $106.67.</li>
            <li><strong>Compound interest is repeated %</strong> — 7% annual return for 10 years = (1.07)^10 = 1.967 = +96.7% over the decade. Not 70%.</li>
            <li><strong>Tips on pre-tax subtotal</strong> — convention is to tip on pre-tax. If your bill is $50 + $4 tax, tip 18% on $50 = $9, not on $54.</li>
          </ul>

          <h3>Ready to Calculate Your Percentage?</h3>
          <p>Now you know the three percentage formulas, why percent change isn’t symmetric, the difference between percentage and percentage points, and how to avoid the most common percentage mistakes. Scroll back to the calculator above, pick your mode, type your two numbers, and see the answer instantly.</p>
          <p><a href="#tool">Jump back to the percentage calculator ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

export default function PercentageCalculatorClient() {
  // Mode A: What is X% of Y?
  const [pctA, setPctA] = useState('');
  const [numA, setNumA] = useState('');

  // Mode B: X is what % of Y?
  const [partB, setPartB] = useState('');
  const [wholeB, setWholeB] = useState('');

  // Mode C: % change from X to Y
  const [fromC, setFromC] = useState('');
  const [toC, setToC] = useState('');

  const aPct = parseNum(pctA);
  const aNum = parseNum(numA);
  const aResult = useMemo(() => {
    if (Number.isNaN(aPct) || Number.isNaN(aNum)) return null;
    return (aPct / 100) * aNum;
  }, [aPct, aNum]);

  const bPart = parseNum(partB);
  const bWhole = parseNum(wholeB);
  const bResult = useMemo(() => {
    if (Number.isNaN(bPart) || Number.isNaN(bWhole) || bWhole === 0) return null;
    return (bPart / bWhole) * 100;
  }, [bPart, bWhole]);

  const cFrom = parseNum(fromC);
  const cTo = parseNum(toC);
  const cResult = useMemo(() => {
    if (Number.isNaN(cFrom) || Number.isNaN(cTo) || cFrom === 0) return null;
    return ((cTo - cFrom) / Math.abs(cFrom)) * 100;
  }, [cFrom, cTo]);

  const inputCls = 'h-11 text-sm';

  return (
    <GeneratorToolShell toolFirst={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/percentage-calculator.webp"
          alt="Free online percentage calculator computing percent of a number, percentage increase and decrease, and percent difference"
        />
      }
      title="Percentage Calculator"
      seoTitle="Percentage Calculator"
      seoDescription="Free online percentage calculator. Three modes: what is X% of Y, X is what % of Y, and % change from X to Y. Live calculation."
      icon={Percent}
      statusNote="100% on-device"
      tagline="P% of X, Y is what % of X, and increase or decrease."
      inlineNav={<ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/percentage-calculator/" family="Calculators" />}
      features={[
        { icon: Percent, title: 'Three Modes', desc: 'Calculate % of a number, what percent one number is of another, and percent change (increase or decrease) between two values.' },
        { icon: Zap, title: 'Live Calculation', desc: 'Results update instantly as you type. No buttons to press, no waiting — just type the numbers and read the answer.' },
        { icon: Shield, title: '100% Private', desc: 'All math runs in your browser. No data is uploaded, no signup, no cookies stored. Your numbers never leave your device.' },
        { icon: TrendingUp, title: 'Change Direction', desc: 'The % change mode tells you both the magnitude and direction (increase or decrease), and handles negative and zero starting values gracefully.' },
      ]}
      faqs={[
        { q: 'How do I calculate what is X% of Y?', a: 'Use the first tab. Enter X in the "Percentage" field and Y in the "of number" field. The tool computes (X / 100) × Y. For example, 15% of 200 = 30.' },
        { q: 'How do I calculate what percent X is of Y?', a: 'Use the second tab. Enter X (the part) and Y (the whole). The tool computes (X / Y) × 100. For example, 30 is 15% of 200.' },
        { q: 'How is percent change calculated?', a: 'Use the third tab. Enter the original value and the new value. The formula is ((new − original) / |original|) × 100. A positive result is an increase, a negative result is a decrease.' },
        { q: 'Why does the tool show "—" sometimes?', a: 'A dash appears when the calculation is undefined — for example dividing by zero, or when one of the inputs is empty or not a valid number. Type both values to see the result.' },
        { q: 'Are the calculations rounded?', a: 'Results are rounded to at most 4 decimal places (trailing zeros stripped) for readability. The underlying math is full-precision floating point, so chained calculations stay accurate.' },
      ]}
      toolArea={
        <Tabs defaultValue="of" className="w-full">
          <TabsList className="grid grid-cols-3 w-full h-10">
            <TabsTrigger value="of" className="text-[11px] sm:text-xs">X% of Y</TabsTrigger>
            <TabsTrigger value="iswhat" className="text-[11px] sm:text-xs">X is what % of Y</TabsTrigger>
            <TabsTrigger value="change" className="text-[11px] sm:text-xs">% change</TabsTrigger>
          </TabsList>

          {/* Mode A: What is X% of Y? */}
          <TabsContent value="of" className="mt-4">
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Percentage (X)</label>
                <div className="relative">
                  <NumberInput
                    type="number"
                    inputMode="decimal"
                    placeholder="15"
                    value={pctA}
                    onChange={e => setPctA(e.target.value)}
                    className={`${inputCls} pr-8`}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-semibold pointer-events-none">%</span>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Of Number (Y)</label>
                <NumberInput
                  type="number"
                  inputMode="decimal"
                  placeholder="200"
                  value={numA}
                  onChange={e => setNumA(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="rounded-lg border border-border/60 bg-muted/30 p-4 text-center">
                <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Result</div>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-foreground break-all">
                  {aResult !== null ? fmt(aResult) : '—'}
                </div>
                {aResult !== null && (
                  <div className="text-[11px] text-muted-foreground mt-1">
                    {fmt(aPct)}% of {fmt(aNum)} = <span className="font-semibold text-foreground">{fmt(aResult)}</span>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Mode B: X is what % of Y? */}
          <TabsContent value="iswhat" className="mt-4">
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Part (X)</label>
                <NumberInput
                  type="number"
                  inputMode="decimal"
                  placeholder="30"
                  value={partB}
                  onChange={e => setPartB(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Whole (Y)</label>
                <NumberInput
                  type="number"
                  inputMode="decimal"
                  placeholder="200"
                  value={wholeB}
                  onChange={e => setWholeB(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="rounded-lg border border-border/60 bg-muted/30 p-4 text-center">
                <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Result</div>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-foreground break-all">
                  {bResult !== null ? `${fmt(bResult)}%` : '—'}
                </div>
                {bResult !== null && (
                  <div className="text-[11px] text-muted-foreground mt-1">
                    {fmt(bPart)} is <span className="font-semibold text-foreground">{fmt(bResult)}%</span> of {fmt(bWhole)}
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Mode C: % change from X to Y */}
          <TabsContent value="change" className="mt-4">
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">From (original)</label>
                <NumberInput
                  type="number"
                  inputMode="decimal"
                  placeholder="100"
                  value={fromC}
                  onChange={e => setFromC(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">To (new)</label>
                <NumberInput
                  type="number"
                  inputMode="decimal"
                  placeholder="125"
                  value={toC}
                  onChange={e => setToC(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="rounded-lg border border-border/60 bg-muted/30 p-4 text-center">
                <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Percent Change</div>
                {cResult !== null ? (
                  <>
                    <div className={`text-2xl sm:text-3xl font-bold font-mono break-all ${cResult > 0 ? 'text-emerald-600 dark:text-emerald-400' : cResult < 0 ? 'text-red-500' : 'text-foreground'}`}>
                      {cResult > 0 ? '+' : ''}{fmt(cResult)}%
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-1">
                      {cResult > 0 ? 'Increase' : cResult < 0 ? 'Decrease' : 'No change'} from {fmt(cFrom)} to {fmt(cTo)}
                    </div>
                  </>
                ) : (
                  <div className="text-2xl sm:text-3xl font-bold font-mono text-muted-foreground">—</div>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      }
    howItWorks={HOW_IT_WORKS}
    useCases={USE_CASES}
    guide={guideContent}
        />
  );
}
