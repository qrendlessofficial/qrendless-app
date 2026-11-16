'use client';

import { useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { StarButton } from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { NumberInput } from '@/components/ui/number-input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Hammer,
  Shield,
  DollarSign,
  Layers,
  Copy,
  Check,
  Package,
  ArrowRight,
  Calculator,
  Ruler,
  HardHat,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { CompareBars, ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));


const FEATURE_CARDS = [
        { icon: Hammer, title: 'Slab Volume', desc: 'Enter length, width, and thickness (in inches or feet) and instantly get the volume in cubic feet, cubic yards (÷27), and cubic meters (×0.0283168).' },
        { icon: Package, title: 'Bag Calculator', desc: 'Know exactly how many bags of premix concrete to buy. The calculator returns counts for 40lb (yields 0.30 cu ft), 60lb (0.45), and 80lb (0.60) bags, rounded up so you never run short.' },
        { icon: DollarSign, title: 'Cost Estimate', desc: 'Enter the price per cubic yard of ready-mix concrete and get an instant cost estimate for your project, ready to compare against bagged premix pricing.' },
        { icon: Shield, title: '100% Private', desc: 'All calculations run in your browser. Nothing is uploaded, there is no signup, and there is no daily limit. Use it on site from your phone.' },
      ];

const HOW_IT_WORKS = [
  {
    icon: Ruler,
    title: "1. Pick the Shape",
    desc: "Choose a slab, footing, wall, square column, round column, or round hole. Each has different inputs.",
  },
  {
    icon: HardHat,
    title: "2. Enter Dimensions",
    desc: "Type the length, width, and depth (or diameter) of your pour. Enter in feet/inches or meters/centimeters.",
  },
  {
    icon: Package,
    title: "3. Get Bag Count",
    desc: "Volume in cubic yards and the number of 60 or 80 lb bags appears instantly. Add 10% for waste.",
  },
];

const FAQ_ITEMS = [
        { q: 'How much concrete do I need for a 10×10 slab that is 4 inches thick?', a: 'A 10×10 slab at 4 inches thick is 100 sq ft × 0.333 ft = 33.3 cu ft, which is about 1.23 cubic yards (÷27) or roughly 56 sixty-pound bags of premix concrete. Always order 5–10% extra for spillage and uneven subgrade.' },
        { q: 'How is the volume calculated?', a: 'For a rectangular slab the formula is V = length × width × thickness. The thickness in inches is converted to feet by dividing by 12. Cubic yards are obtained by dividing cubic feet by 27 (since 1 yard³ = 27 ft³). Cubic meters = cu ft × 0.0283168.' },
        { q: 'How many cubic feet does a bag of concrete yield?', a: 'A 40 lb bag yields about 0.30 cu ft, a 60 lb bag about 0.45 cu ft, and an 80 lb bag about 0.60 cu ft of cured concrete. These are industry-standard values for standard premix; specialty blends may differ slightly.' },
        { q: 'Should I order extra concrete?', a: 'Yes — order 5 to 10 percent more than the calculator shows to cover spillage, over-excavation, and an uneven subgrade. Running short means a cold joint and a second delivery fee; a small surplus is cheap insurance.' },
        { q: 'Is the calculator free to use?', a: 'Yes — 100% free, no signup, and no daily limit. It runs entirely in your browser so you can use it on site, on your phone, with or without a signal.' },
      ];



/**
 * Concrete Calculator — 100% browser-based, pure JS Math.
 *
 * Inputs: length (ft), width (ft), thickness (in OR ft — toggle), price per cubic yard.
 * Output: volume in cu ft, cu yd (÷27), m³ (×0.0283168466), bag counts
 *   (40lb=0.30 cu ft, 60lb=0.45, 80lb=0.60), total cost.
 *
 * The volume math is the standard "rectangular slab" formula: V = L × W × T.
 */

const BAG_YIELDS = {
  '40lb': 0.30,
  '60lb': 0.45,
  '80lb': 0.60,
} as const;

interface ConcreteResult {
  cuFt: number;
  cuYd: number;
  cuM: number;
  cost: number | null;
  bags40: number;
  bags60: number;
  bags80: number;
}

function computeConcrete(opts: {
  length: number; width: number; thickness: number; thicknessUnit: 'in' | 'ft';
  pricePerYard: number;
}): ConcreteResult | null {
  const { length: L, width: W, thickness: T, thicknessUnit, pricePerYard } = opts;
  if (!isFinite(L) || !isFinite(W) || !isFinite(T) || L <= 0 || W <= 0 || T <= 0) return null;
  const tFt = thicknessUnit === 'in' ? T / 12 : T;
  const cuFt = L * W * tFt;
  const cuYd = cuFt / 27;
  const cuM = cuFt * 0.0283168466;
  const cost = isFinite(pricePerYard) && pricePerYard >= 0 ? cuYd * pricePerYard : null;
  const bags40 = Math.ceil(cuFt / BAG_YIELDS['40lb']);
  const bags60 = Math.ceil(cuFt / BAG_YIELDS['60lb']);
  const bags80 = Math.ceil(cuFt / BAG_YIELDS['80lb']);
  return { cuFt, cuYd, cuM, cost, bags40, bags60, bags80 };
}

function fmt(n: number | null | undefined, dp = 2): string {
  if (n === null || n === undefined) return '—';
  if (!isFinite(n)) return '—';
  const s = n.toFixed(dp);
  return s.replace(/\.?0+$/, '');
}

export default function ConcreteCalculatorClient() {
  const [length, setLength] = useState('10');
  const [width, setWidth] = useState('10');
  const [thickness, setThickness] = useState('4');
  const [thicknessUnit, setThicknessUnit] = useState<'in' | 'ft'>('in');
  const [pricePerYard, setPricePerYard] = useState('150');
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => {
    const price = parseFloat(pricePerYard);
    return computeConcrete({
      length: parseFloat(length),
      width: parseFloat(width),
      thickness: parseFloat(thickness),
      thicknessUnit,
      pricePerYard: isFinite(price) ? price : 0,
    });
  }, [length, width, thickness, thicknessUnit, pricePerYard]);

  const handleCopy = useCallback(async () => {
    if (!result) return;
    const text = [
      `Concrete needed:`,
      `  ${fmt(result.cuFt)} cu ft`,
      `  ${fmt(result.cuYd, 3)} cu yards`,
      `  ${fmt(result.cuM, 3)} m³`,
      `Bags: 80lb × ${result.bags80}, 60lb × ${result.bags60}, 40lb × ${result.bags40}`,
      result.cost !== null ? `Estimated cost: $${fmt(result.cost)}` : '',
    ].filter(Boolean).join('\n');
    const ok = await safeCopyToClipboard(text);
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Copy failed — please copy manually.');
    }
  }, [result]);

  return (
  <ContentPageShell>
    <div className="flex min-h-dvh flex-col">

        <section className="qre-grid">
          <div className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 lg:px-8 xl:px-12 2xl:px-16">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0">
                            <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><HardHat className="h-5 w-5" /></div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.15] sm:mb-1.5">
                Concrete Calculator
              </h1>
              </div>
              <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
                Estimate cubic yards, cubic meters, or 60/80 lb bags of concrete needed for a slab, footing, wall, column, or round hole. Enter dimensions and get an instant material list.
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

              {/* Blueprint Bench tool area — controls left, live unit bars right */}
              <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">
                {/* LEFT — inputs + live results */}
                <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                  <div className="space-y-4">
                {/* Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Length (ft)</label>
                    <NumberInput type="number" inputMode="decimal" step="any" min="0" value={length} onChange={(e) => setLength(e.target.value)} aria-label="Length in feet" />
                  </div>
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Width (ft)</label>
                    <NumberInput type="number" inputMode="decimal" step="any" min="0" value={width} onChange={(e) => setWidth(e.target.value)} aria-label="Width in feet" />
                  </div>
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Thickness</label>
                    <div className="flex gap-2">
                      <NumberInput type="number" inputMode="decimal" step="any" min="0" value={thickness} onChange={(e) => setThickness(e.target.value)} aria-label="Thickness" className="flex-1" />
                      <Tabs value={thicknessUnit} onValueChange={(v) => setThicknessUnit(v as 'in' | 'ft')}>
                        <TabsList className="h-9">
                          <TabsTrigger value="in" className="px-3 text-xs">in</TabsTrigger>
                          <TabsTrigger value="ft" className="px-3 text-xs">ft</TabsTrigger>
                        </TabsList>
                      </Tabs>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Price per cubic yard ($)</label>
                  <NumberInput type="number" inputMode="decimal" step="any" min="0" value={pricePerYard} onChange={(e) => setPricePerYard(e.target.value)} aria-label="Price per cubic yard" className="max-w-[200px]" />
                </div>

                {/* Results */}
                {result ? (
                  <>
                    {/* Live stat cards — volume */}
                    <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                          <Layers className="h-3 w-3" /> Cu Ft
                        </div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmt(result.cuFt)}</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Cu Yd</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(result.cuYd, 3)}</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Cu M</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(result.cuM, 3)}</div>
                      </div>
                    </div>

                    {/* Cost + copy */}
                    <div className={`flex items-stretch gap-2 ${result.cost === null ? 'justify-end' : ''}`}>
                      {result.cost !== null && (
                        <div className="flex-1 min-w-0 rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                            <DollarSign className="h-3 w-3" /> Estimated Cost
                          </div>
                          <div className="mt-0.5 break-all font-mono text-xl font-bold text-foreground tabular-nums">${fmt(result.cost)}</div>
                        </div>
                      )}
                      <Button onClick={handleCopy} variant="default" className="shrink-0 h-auto px-3" aria-label="Copy results">
                        {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>

                    {/* Bag counts */}
                    <div>
                      <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 flex items-center gap-1">
                        <Package className="h-3 w-3" /> Premix Bags Needed
                      </div>
                      <div className="grid grid-cols-3 gap-2.5">
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3 text-center">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">80 lb bag</div>
                          <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{result.bags80}</div>
                          <div className="text-[9px] text-muted-foreground/70">({BAG_YIELDS['80lb'].toFixed(2)} ft³ each)</div>
                        </div>
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3 text-center">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">60 lb bag</div>
                          <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{result.bags60}</div>
                          <div className="text-[9px] text-muted-foreground/70">({BAG_YIELDS['60lb'].toFixed(2)} ft³ each)</div>
                        </div>
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3 text-center">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">40 lb bag</div>
                          <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{result.bags40}</div>
                          <div className="text-[9px] text-muted-foreground/70">({BAG_YIELDS['40lb'].toFixed(2)} ft³ each)</div>
                        </div>
                      </div>
                    </div>

                    {copied && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1"><Check className="h-3 w-3" /> Copied to clipboard</p>}
                  </>
                ) : (
                  <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center text-sm text-muted-foreground">Enter a positive length, width, and thickness to compute the concrete volume.</div>
                )}

                {/* Note */}
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  Always order <span className="font-bold text-signal">5–10% extra</span> for spillage and uneven subgrade. Bag counts assume standard premix yields; specialty blends may vary.
                </p>
                  </div>
                </div>

                {/* RIGHT — live unit conversion bars */}
                <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                  <ChartLabel>Live Breakdown</ChartLabel>
                  <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                  <CompareBars
                    ariaLabel="Concrete volume compared across cubic yards, cubic meters, and 80 lb premix bags"
                    rows={result ? [
                      { label: 'Cu yd', value: result.cuYd, formatted: `${fmt(result.cuYd, 3)} yd³`, color: CHART_INK },
                      { label: 'Cu m', value: result.cuM, formatted: `${fmt(result.cuM, 3)} m³`, color: CHART_PRIMARY },
                      { label: '80 lb bags', value: result.bags80, formatted: `${result.bags80} bags`, color: CHART_SIGNAL },
                    ] : [
                      { label: 'Cu yd', value: 0, formatted: '—', color: CHART_INK },
                      { label: 'Cu m', value: 0, formatted: '—', color: CHART_PRIMARY },
                      { label: '80 lb bags', value: 0, formatted: '—', color: CHART_SIGNAL },
                    ]}
                  />
                  </div>
                  <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                    Updates live as you edit — ready-mix volume in yards and meters next to the 80 lb premix-bag count (60/40 lb on the left).
                  </p>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* More-in + Prev/Next — right after the tool (reference position) */}
        <section className="qre-grid">
          <div className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 xl:px-12 2xl:px-16">
            <ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/concrete-calculator/" family="Calculators" />
          </div>
        </section>

                <ToolDemoImage src="/images/calculator-tools/concrete-calculator.webp" alt="Free online concrete calculator estimating cubic yards and bag counts for slabs, footings, walls, and columns" ariaLabel="concrete calculator illustration" />

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Why Choose Us
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Concrete Calculator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Volume = L × W × D. Auto-converts between cubic yards, cubic meters, and 60/80 lb bags. Handles round holes too. Pure JavaScript.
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
                Estimate Concrete in 3 Steps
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
                  Everything you need to know about concrete volume and bag counts.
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Estimate Your Concrete?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Slabs, footings, walls, columns, round holes. Cubic yards, cubic meters, 60/80 lb bags. No signup.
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
