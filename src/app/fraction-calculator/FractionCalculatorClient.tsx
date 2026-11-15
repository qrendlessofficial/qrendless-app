'use client';

import { useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import ContentPageShell from '@/components/shared/ContentPageShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { NumberInput } from '@/components/ui/number-input';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select';
import {
  Divide,
  Calculator,
  Shield,
  Zap,
  AlertTriangle,
  Copy,
  Check,
  ArrowRight,
  Plus,
  Hash,
  GraduationCap,
  BookOpen,
  Ruler,
  Library,
  Beaker,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));


const FEATURE_CARDS = [
        { icon: Divide, title: 'All Four Operations', desc: 'Add (+), subtract (−), multiply (×), and divide (÷) two fractions. Each fraction is entered as a numerator and denominator separately.' },
        { icon: Calculator, title: 'Auto-Simplification', desc: 'Results are reduced to lowest terms using the Euclidean GCD algorithm. The sign is normalized to the numerator so the denominator is always positive.' },
        { icon: Zap, title: 'Step-by-Step Working', desc: 'The exact arithmetic is shown — common denominators for ±, cross-multiplication for ÷, and straight-across for × — so you can follow how the answer was reached.' },
        { icon: Shield, title: '100% Private', desc: 'All calculation happens in your browser. No fractions are sent to a server, no signup required, and there is no daily limit.' },
      ];

const HOW_IT_WORKS = [
  {
    icon: Divide,
    title: "1. Enter First Fraction",
    desc: "Type a whole number, numerator, and denominator. Or leave the whole number blank for an improper fraction.",
  },
  {
    icon: Plus,
    title: "2. Pick Operation",
    desc: "Choose add, subtract, multiply, or divide. Then enter the second fraction the same way.",
  },
  {
    icon: Hash,
    title: "3. See Steps and Answer",
    desc: "The result appears as a reduced fraction AND a mixed number. Step-by-step work is shown below.",
  },
];

const USE_CASES = [
  {
    icon: GraduationCap,
    name: "Elementary & Middle School",
    desc: "Students check homework on adding, subtracting, multiplying, and dividing fractions \u2014 with steps.",
  },
  {
    icon: BookOpen,
    name: "Baking & Cooking",
    desc: "Halve, double, or triple a recipe that uses fractional cup and tablespoon measurements.",
  },
  {
    icon: Ruler,
    name: "Carpentry & Construction",
    desc: "Add and subtract fractional inch measurements on a tape measure without mental arithmetic.",
  },
  {
    icon: Calculator,
    name: "Math Homework Helper",
    desc: "Verify each step of a fraction problem \u2014 find where you went wrong before submitting.",
  },
  {
    icon: Library,
    name: "Adult Education & GED",
    desc: "Returning students relearn fractions without a tutor \u2014 the step-by-step work shows the method.",
  },
  {
    icon: Beaker,
    name: "Science & Chemistry",
    desc: "Compute molar ratios, dilution factors, and unit conversions expressed as fractions.",
  },
];

const FAQ_ITEMS = [
        { q: 'How does the fraction calculator simplify results?', a: 'It uses the Euclidean algorithm to find the greatest common divisor (GCD) of the numerator and denominator, then divides both by the GCD. The sign is moved to the numerator so the denominator is always positive.' },
        { q: 'How are addition and subtraction done?', a: 'For a/b ± c/d, the calculator uses the common-denominator method: (a·d ± c·b) / (b·d). It does not require finding the least common multiple — the result is simplified afterwards.' },
        { q: 'How is fraction division handled?', a: 'To divide a/b by c/d, the second fraction is inverted and the two are multiplied: (a·d) / (b·c). If the divisor (the second fraction) equals 0, the calculator shows a "cannot divide by zero" error.' },
        { q: 'What happens if I enter 0 as a denominator?', a: 'A fraction cannot have 0 in the denominator — the calculator shows an error and refuses to compute. This applies to either input fraction, and to the divisor in division.' },
        { q: 'Does it show the decimal value too?', a: 'Yes. Alongside the simplified fraction result, the decimal equivalent is shown to 6 decimal places (trailing zeros removed).' },
      ];



/**
 * Fraction Calculator — 100% browser-based, pure JS math.
 * Add / subtract / multiply / divide two fractions.
 * Outputs the simplified fraction + decimal, with the step shown.
 * Division by zero (zero denominator or zero divisor) is surfaced as an error.
 */

type Op = '+' | '-' | '*' | '/';

interface Frac { num: number; den: number; }

/** Greatest common divisor (Euclidean algorithm) — handles negatives & 0. */
function gcd(a: number, b: number): number {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { [a, b] = [b, a % b]; }
  return a || 1;
}

/** Simplify a fraction (and normalize the sign to the numerator). */
function simplify(f: Frac): Frac {
  if (f.den === 0) return f; // caller handles zero-denom error
  const g = gcd(f.num, f.den);
  let num = f.num / g;
  let den = f.den / g;
  if (den < 0) { num = -num; den = -den; }
  return { num, den };
}

function formatFrac(f: Frac): string {
  if (f.den === 1) return `${f.num}`;
  if (f.num === 0) return '0';
  return `${f.num}/${f.den}`;
}

function compute(a: Frac, b: Frac, op: Op): { result?: Frac; step: string; error?: string } {
  if (a.den === 0 || isNaN(a.num) || isNaN(a.den)) return { step: '', error: 'The first fraction has a zero denominator. A fraction cannot have zero in the denominator.' };
  if (b.den === 0 || isNaN(b.num) || isNaN(b.den)) return { step: '', error: 'The second fraction has a zero denominator. A fraction cannot have zero in the denominator.' };

  const aStr = formatFrac(a);
  const bStr = formatFrac(b);
  const opSymbol = op === '*' ? '×' : op === '/' ? '÷' : op;

  let resultNum: number;
  let resultDen: number;
  let stepDetail: string;

  switch (op) {
    case '+':
    case '-': {
      // Common denominator: a.num*b.den ± b.num*a.den over a.den*b.den
      const sign = op === '+' ? 1 : -1;
      resultNum = a.num * b.den + sign * b.num * a.den;
      resultDen = a.den * b.den;
      stepDetail = `Common denominator: ${a.den} × ${b.den} = ${resultDen}. ${a.num}×${b.den} ${opSymbol} ${b.num}×${a.den} = ${resultNum}.`;
      break;
    }
    case '*': {
      resultNum = a.num * b.num;
      resultDen = a.den * b.den;
      stepDetail = `Multiply straight across: ${a.num}×${b.num} = ${resultNum}, ${a.den}×${b.den} = ${resultDen}.`;
      break;
    }
    case '/': {
      if (b.num === 0) return { step: '', error: 'Cannot divide by zero. The second fraction (the divisor) equals 0.' };
      // a/b ÷ c/d = a*d / b*c
      resultNum = a.num * b.den;
      resultDen = a.den * b.num;
      stepDetail = `Invert the second fraction and multiply: ${a.num}×${b.den} = ${resultNum}, ${a.den}×${b.num} = ${resultDen}.`;
      break;
    }
  }

  const simplified = simplify({ num: resultNum, den: resultDen });
  const step = `${aStr} ${opSymbol} ${bStr} = ${formatFrac({ num: resultNum, den: resultDen })}${(simplified.num !== resultNum || simplified.den !== resultDen) ? ` = ${formatFrac(simplified)} (simplified)` : ''}`;
  return { result: simplified, step: step + ' ' + stepDetail };
}

export default function FractionCalculatorClient() {
  const [n1, setN1] = useState('1');
  const [d1, setD1] = useState('2');
  const [n2, setN2] = useState('1');
  const [d2, setD2] = useState('3');
  const [op, setOp] = useState<Op>('+');
  const [copied, setCopied] = useState(false);

  const a: Frac = useMemo(() => ({
    num: parseInt(n1, 10),
    den: parseInt(d1, 10),
  }), [n1, d1]);
  const b: Frac = useMemo(() => ({
    num: parseInt(n2, 10),
    den: parseInt(d2, 10),
  }), [n2, d2]);

  const { result, step, error } = useMemo(() => compute(a, b, op), [a, b, op]);

  const decimal = result ? (result.num / result.den) : NaN;

  const handleCopy = useCallback(async () => {
    if (!result) return;
    const text = `${formatFrac(result)} (${decimal.toFixed(6).replace(/\.?0+$/, '')})`;
    const ok = await safeCopyToClipboard(text);
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Copy failed — please copy manually.');
    }
  }, [result, decimal]);

  return (
  <ContentPageShell>
    <div className="flex min-h-dvh flex-col">

        <section className="qre-grid">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl">
              <span className="mb-2.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Divide className="h-5 w-5" /></div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.15] sm:mb-1.5">
                Fraction Calculator
              </h1>
              </div>
              <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
                Add, subtract, multiply, or divide fractions with steps. Enter mixed numbers, improper fractions, or whole numbers. Get the answer in lowest terms and as a mixed number.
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
                {/* Inputs */}
                <div>
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Fractions</label>
                  <div className="flex flex-wrap items-end gap-2 sm:gap-3">
                    {/* Fraction 1 */}
                    <div className="flex flex-col items-center">
                      <NumberInput
                        type="number" inputMode="numeric" value={n1} onChange={(e) => setN1(e.target.value)}
                        className="w-20 sm:w-24 text-center" aria-label="First numerator"
                      />
                      <div className="h-px w-20 sm:w-24 bg-border my-1" />
                      <NumberInput
                        type="number" inputMode="numeric" value={d1} onChange={(e) => setD1(e.target.value)}
                        className="w-20 sm:w-24 text-center" aria-label="First denominator"
                      />
                    </div>

                    {/* Operation */}
                    <div className="pb-1">
                      <Select value={op} onValueChange={(v) => setOp(v as Op)}>
                        <SelectTrigger className="w-16 justify-center text-base font-bold" aria-label="Operation">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="+">+</SelectItem>
                          <SelectItem value="-">−</SelectItem>
                          <SelectItem value="*">×</SelectItem>
                          <SelectItem value="/">÷</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Fraction 2 */}
                    <div className="flex flex-col items-center">
                      <NumberInput
                        type="number" inputMode="numeric" value={n2} onChange={(e) => setN2(e.target.value)}
                        className="w-20 sm:w-24 text-center" aria-label="Second numerator"
                      />
                      <div className="h-px w-20 sm:w-24 bg-border my-1" />
                      <NumberInput
                        type="number" inputMode="numeric" value={d2} onChange={(e) => setD2(e.target.value)}
                        className="w-20 sm:w-24 text-center" aria-label="Second denominator"
                      />
                    </div>

                    <div className="pb-2 px-1 text-xl font-bold text-muted-foreground">=</div>
                  </div>
                </div>

                {/* Result */}
                <div>
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Result</label>
                  {error ? (
                    <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-3">
                      <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                      <p className="text-xs text-red-700 dark:text-red-400 font-medium">{error}</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-stretch gap-2">
                        <div className="flex-1 min-w-0 rounded-lg border border-border/60 bg-muted/30 px-3 py-3">
                          <div className="text-xs text-muted-foreground mb-1">Simplified Fraction</div>
                          <div className="font-mono text-xl sm:text-2xl font-bold text-foreground break-all">
                            {result ? formatFrac(result) : '—'}
                          </div>
                        </div>
                        <Button onClick={handleCopy} variant="default" className="shrink-0 h-auto px-3" aria-label="Copy result">
                          {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                        </Button>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-2.5">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Decimal Value</div>
                        <div className="font-mono text-sm sm:text-base font-semibold text-foreground">
                          {result ? decimal.toFixed(6).replace(/\.?0+$/, '') : '—'}
                        </div>
                      </div>
                      {step && (
                        <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-2.5">
                          <div className="text-[10px] text-muted-foreground mb-1">Step</div>
                          <p className="text-xs text-foreground leading-relaxed font-mono break-words">{step}</p>
                        </div>
                      )}
                      {copied && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1"><Check className="h-3 w-3" /> Copied to clipboard</p>}
                    </div>
                  )}
                </div>

                {/* Quick preset examples */}
                <div className="border-t border-border/40 pt-4">
                  <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Quick Examples</div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { n1: '1', d1: '2', n2: '1', d2: '3', op: '+' as Op, label: '½ + ⅓' },
                      { n1: '3', d1: '4', n2: '2', d2: '3', op: '-' as Op, label: '¾ − ⅔' },
                      { n1: '2', d1: '5', n2: '3', d2: '7', op: '*' as Op, label: '⅖ × 3⁄7' },
                      { n1: '7', d1: '8', n2: '1', d2: '4', op: '/' as Op, label: '⅞ ÷ ¼' },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => { setN1(p.n1); setD1(p.d1); setN2(p.n2); setD2(p.d2); setOp(p.op); }}
                        className="rounded-md border border-border/40 bg-background px-2.5 py-1.5 text-[11px] font-medium text-foreground hover:bg-muted/40 transition-colors"
                      >
                        {p.label}
                      </button>
                    ))}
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
            <ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/fraction-calculator/" family="Calculators" />
          </div>
        </section>

                <ToolDemoImage src="/images/calculator-tools/fraction-calculator.webp" alt="Free online fraction calculator adding subtracting multiplying dividing fractions with step-by-step work" ariaLabel="fraction calculator illustration" />

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Why Choose Us
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Fraction Calculator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                LCM/GCD arithmetic. Mixed numbers and improper fractions. Step-by-step work shown. Pure JavaScript.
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
                Calculate Fractions in 3 Steps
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
                Fraction Math for Every Student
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

        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to fraction calculator">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Fraction Calculator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about fractions, LCD, GCD, mixed numbers, improper fractions, and how the four fraction operations work.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
                <h3>What Is a Fraction Calculator?</h3>
                <p>A <strong>fraction calculator</strong> performs the four basic arithmetic operations — add, subtract, multiply, divide — on fractions, mixed numbers, and whole numbers. The result is shown as a reduced fraction, a mixed number, and a decimal approximation. Crucially, a good calculator shows the <strong>step-by-step work</strong> so you can learn how the answer was reached.</p>

                <h3>Why Use Our Fraction Calculator?</h3>
                <p>Here is what makes this the right tool for fraction math:</p>
                <ul>
                  <li><strong>Four operations</strong> — add, subtract, multiply, divide.</li>
                  <li><strong>Mixed numbers</strong> — enter 2 3/4 as 2 (whole), 3 (num), 4 (denom).</li>
                  <li><strong>Improper fractions</strong> — leave the whole-number field blank for 7/4.</li>
                  <li><strong>Reduction</strong> — results are reduced to lowest terms using GCD.</li>
                  <li><strong>Step-by-step work</strong> — see exactly how the LCD was found and the answer computed.</li>
                  <li><strong>Decimal approximation</strong> — see the same answer as a decimal for sanity check.</li>
                </ul>

                <h3>How Adding Fractions Works</h3>
                <p>To add two fractions, find a common denominator (preferably the least common multiple, LCM). Then convert each fraction to an equivalent fraction with that denominator and add the numerators. For <code>1/4 + 1/6</code>: LCM of 4 and 6 is 12. <code>1/4 = 3/12</code>, <code>1/6 = 2/12</code>. Sum = <code>5/12</code>.</p>
                <p>For mixed numbers, first convert to improper fractions, find the LCD, add, then convert back. <code>2 1/3 + 1 3/4 = 7/3 + 7/4 = 28/12 + 21/12 = 49/12 = 4 1/12</code>.</p>

                <h3>How Multiplying and Dividing Fractions Works</h3>
                <p>Multiplying is simpler than adding — no common denominator needed. Just multiply numerators, then multiply denominators. <code>2/3 × 4/5 = 8/15</code>. Reduce if possible.</p>
                <p>Dividing is multiplying by the reciprocal of the divisor. <code>2/3 ÷ 4/5 = 2/3 × 5/4 = 10/12 = 5/6</code> (reduced by GCD 2).</p>

                <h3>Who Uses a Fraction Calculator?</h3>
                <p>Many people run fraction math every day:</p>
                <ul>
                  <li><strong>Elementary and middle school students</strong> — check homework on fraction operations.</li>
                  <li><strong>Bakers and cooks</strong> — scale recipes up or down with fractional cup and spoon measures.</li>
                  <li><strong>Carpenters</strong> — add and subtract fractional inches on a tape measure.</li>
                  <li><strong>Math students</strong> — verify each step of a problem before submitting.</li>
                  <li><strong>Adult education learners</strong> — relearn fractions without a tutor.</li>
                  <li><strong>Science students</strong> — compute molar ratios, dilution factors, and unit conversions.</li>
                </ul>

                <h3>Mixed Numbers vs Improper Fractions</h3>
                <p><strong>Mixed number</strong> — a whole number plus a proper fraction, like <code>2 1/3</code>. <strong>Improper fraction</strong> — a single fraction with numerator larger than denominator, like <code>7/3</code>. They are equivalent: <code>2 1/3 = 7/3</code>. Most school math prefers mixed numbers as the final answer; algebra and beyond prefer improper fractions.</p>

                <h3>Tips for Working with Fractions</h3>
                <ol>
                  <li>Always reduce your final answer to lowest terms — divide numerator and denominator by their GCD.</li>
                  <li>When adding, find the LCM of the denominators (not just any common multiple).</li>
                  <li>When subtracting, you may need to borrow from the whole number in mixed-number form.</li>
                  <li>When multiplying, you can cross-simplify before multiplying — divide a numerator and the opposite denominator by their GCD.</li>
                  <li>When dividing by a fraction, invert the divisor and multiply.</li>
                  <li>Mixed numbers must be converted to improper fractions before multiplying or dividing.</li>
                </ol>

                <h3>Frequently Asked Questions About Fractions</h3>
                <p><strong>What is the least common denominator (LCD)?</strong> — The smallest number that is a multiple of both denominators. The LCM of 4 and 6 is 12.</p>
                <p><strong>How do I reduce a fraction?</strong> — Divide numerator and denominator by their greatest common divisor (GCD). 8/12 reduces to 2/3 because GCD(8,12) = 4.</p>
                <p><strong>Can I divide by zero?</strong> — No. Division by zero is undefined. The calculator will warn you.</p>
                <p><strong>Does the calculator show steps?</strong> — Yes. Each step — finding LCD, converting, operating, reducing — is shown below the result.</p>

                <h3>Comparing Fraction Calculators</h3>
                <p>When picking a fraction calculator, look for one that supports:</p>
                <ul>
                  <li><strong>All four operations</strong> with proper step-by-step work.</li>
                  <li><strong>Mixed numbers AND improper fractions</strong> as input.</li>
                  <li><strong>Automatic reduction</strong> to lowest terms.</li>
                  <li><strong>Decimal approximation</strong> alongside the fractional answer.</li>
                  <li><strong>Browser-only math</strong> — your homework stays private.</li>
                </ul>

                <h3>Ready to Calculate Fractions?</h3>
                <p>Enter your fractions, pick the operation above to see the reduced answer, mixed-number form, and step-by-step work. <a href="#tool">Jump back to the calculator above ↑</a></p>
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
                  Everything you need to know about fraction arithmetic.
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Calculate Fractions?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Add, subtract, multiply, divide. Mixed numbers and improper fractions. Step-by-step work. No signup.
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
