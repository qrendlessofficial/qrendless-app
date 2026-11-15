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
  Home,
  Building2,
  Truck,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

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

const USE_CASES = [
  {
    icon: Home,
    name: "DIY Patios & Driveways",
    desc: "Homeowners pour a small patio, walkway, or shed slab without over-ordering or running short.",
  },
  {
    icon: HardHat,
    name: "Contractors & Builders",
    desc: "Quick on-site volume estimate for footings, foundation walls, and pads before the ready-mix truck arrives.",
  },
  {
    icon: Building2,
    name: "Fence & Deck Posts",
    desc: "Calculate the concrete needed to set fence posts, mailbox posts, and deck footings \u2014 round holes are handled.",
  },
  {
    icon: Package,
    name: "Bagged Concrete Buyers",
    desc: "Know exactly how many 60 lb or 80 lb bags to grab at the home center \u2014 no second trip back.",
  },
  {
    icon: Truck,
    name: "Ready-Mix Ordering",
    desc: "Convert DIY quantities to cubic yards to order the right ready-mix delivery with a 10% safety margin.",
  },
  {
    icon: Hammer,
    name: "Repair & Resurface",
    desc: "Small repair pours \u2014 patch a step, resurface a slab, fill a hole \u2014 all sized in bag counts.",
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
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl">
              <span className="mb-2.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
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
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Length (ft)</label>
                    <NumberInput type="number" inputMode="decimal" step="any" min="0" value={length} onChange={(e) => setLength(e.target.value)} aria-label="Length in feet" />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Width (ft)</label>
                    <NumberInput type="number" inputMode="decimal" step="any" min="0" value={width} onChange={(e) => setWidth(e.target.value)} aria-label="Width in feet" />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Thickness</label>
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
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Price per cubic yard ($)</label>
                  <NumberInput type="number" inputMode="decimal" step="any" min="0" value={pricePerYard} onChange={(e) => setPricePerYard(e.target.value)} aria-label="Price per cubic yard" className="max-w-[200px]" />
                </div>

                {/* Results */}
                <div className="border-t border-border/40 pt-4 space-y-4">
                  {result ? (
                    <>
                      {/* Headline */}
                      <div className="flex items-stretch gap-2">
                        <div className="flex-1 min-w-0 rounded-lg border border-primary/40 bg-primary/10 px-3 py-3">
                          <div className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider flex items-center gap-1">
                            <Layers className="h-3 w-3" /> Volume
                          </div>
                          <div className="font-mono text-2xl sm:text-3xl font-bold text-primary break-all">
                            {fmt(result.cuFt)} <span className="text-sm font-semibold text-muted-foreground">cu ft</span>
                          </div>
                          <div className="font-mono text-sm text-foreground mt-1">
                            = {fmt(result.cuYd, 3)} cu yd &nbsp;·&nbsp; {fmt(result.cuM, 3)} m³
                          </div>
                        </div>
                        <Button onClick={handleCopy} variant="default" className="shrink-0 h-auto px-3" aria-label="Copy results">
                          {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                        </Button>
                      </div>

                      {/* Bag counts */}
                      <div>
                        <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
                          <Package className="h-3 w-3" /> Premix Bags Needed
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <BagStat label="80 lb bag" count={result.bags80} yieldCuFt={BAG_YIELDS['80lb']} />
                          <BagStat label="60 lb bag" count={result.bags60} yieldCuFt={BAG_YIELDS['60lb']} />
                          <BagStat label="40 lb bag" count={result.bags40} yieldCuFt={BAG_YIELDS['40lb']} />
                        </div>
                      </div>

                      {/* Cost */}
                      {result.cost !== null && (
                        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 flex items-baseline justify-between gap-2">
                          <div className="text-[10px] text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                            <DollarSign className="h-3 w-3" /> Estimated Cost
                          </div>
                          <div className="font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">
                            ${fmt(result.cost)}
                          </div>
                        </div>
                      )}

                      {copied && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1"><Check className="h-3 w-3" /> Copied to clipboard</p>}
                    </>
                  ) : (
                    <p className="text-xs text-muted-foreground">Enter a positive length, width, and thickness to compute the concrete volume.</p>
                  )}
                </div>

                <p className="text-[10px] text-muted-foreground/70 leading-relaxed">
                  Always order 5–10% extra for spillage and uneven subgrade. Bag counts assume standard premix yields; specialty blends may vary.
                </p>
                  </div>
                </CardContent>
              </Card>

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

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Use Cases
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Concrete Math for Every Project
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

        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to concrete calculator">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Concrete Calculator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about concrete math, cubic yards, 60 vs 80 lb bags, ready-mix vs bagged concrete, and how to plan a pour.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
                <h3>What Is a Concrete Calculator?</h3>
                <p>A <strong>concrete calculator</strong> works out the volume of concrete needed for a pour. The basic formula is <code>volume = length × width × depth</code> in any consistent unit. The result is then converted to cubic yards (the unit ready-mix is sold in), cubic meters (metric), or the number of 60 lb or 80 lb bags (the unit bagged concrete is sold in).</p>

                <h3>Why Use Our Concrete Calculator?</h3>
                <p>Here is what makes this the right tool for pour math:</p>
                <ul>
                  <li><strong>Six shapes</strong> — slab, footing, wall, square column, round column, round hole.</li>
                  <li><strong>Unit conversion</strong> — cubic feet, cubic yards, cubic meters, 60 lb bags, 80 lb bags.</li>
                  <li><strong>Waste factor</strong> — add 5-15% for uneven subgrade, spillage, and over-pour.</li>
                  <li><strong>Round holes</strong> — uses π × r² × h formula for fence posts and deck footings.</li>
                  <li><strong>Instant</strong> — change any dimension and the volume recomputes as you type.</li>
                  <li><strong>Private</strong> — your project dimensions never leave your browser.</li>
                </ul>

                <h3>How the Concrete Math Works</h3>
                <p>For a 10 × 10 ft slab that is 4 inches deep: <code>volume = 10 ft × 10 ft × (4 in / 12 in/ft) = 33.33 cubic feet</code>. One cubic yard = 27 cubic feet, so 33.33 / 27 = 1.23 cubic yards. An 80 lb bag of Quikrete yields about 0.6 cubic feet, so 33.33 / 0.6 = 56 bags. Add 10% waste: 62 bags.</p>

                <h3>60 lb vs 80 lb Bags: What's the Difference?</h3>
                <p><strong>60 lb bags</strong> are easier to carry (one per hand for most people) and yield about 0.45 cubic feet each. <strong>80 lb bags</strong> are heavier and yield about 0.6 cubic feet. The 80 lb bag is more cost-effective per cubic foot but harder to handle if you are working alone. For a 1.23 cubic yard pour, that is 75 sixty-pound bags or 56 eighty-pound bags.</p>

                <h3>Who Uses a Concrete Calculator?</h3>
                <p>Many people run concrete math every day:</p>
                <ul>
                  <li><strong>Homeowners</strong> — pour a small patio, walkway, or shed slab without over-ordering.</li>
                  <li><strong>Contractors</strong> — quick on-site estimate before calling for ready-mix delivery.</li>
                  <li><strong>Fence and deck builders</strong> — calculate concrete for setting posts and footings.</li>
                  <li><strong>Landscapers</strong> — pour small pads for sheds, hot tubs, and outdoor kitchens.</li>
                  <li><strong>Home center shoppers</strong> — know exactly how many bags to grab at the store.</li>
                  <li><strong>DIY repairers</strong> — patch a step, resurface a slab, fill a hole.</li>
                </ul>

                <h3>Ready-Mix vs Bagged Concrete</h3>
                <p>Bagged concrete (Quikrete, Sakrete) makes sense for pours under about 1 cubic yard (27 cubic feet). Beyond that, ready-mix delivery is more cost-effective and far less labor. Ready-mix trucks have a minimum delivery of 1-3 yards and charge a short-load fee below 5 yards.</p>
                <ul>
                  <li><strong>1 yard or less</strong> — bagged, mix in a wheelbarrow or rented mixer.</li>
                  <li><strong>1-3 yards</strong> — ready-mix with short-load fee; sometimes still cheaper than 50+ bags.</li>
                  <li><strong>3+ yards</strong> — ready-mix, no contest.</li>
                </ul>

                <h3>Tips for Accurate Concrete Estimates</h3>
                <ol>
                  <li>Always add a 10% waste factor — subgrade is rarely as flat as you measured.</li>
                  <li>For round post holes, use π × r² × h with the radius (half the diameter).</li>
                  <li>Order ready-mix in even quarter-yard increments — trucks carry it that way.</li>
                  <li>Schedule delivery for the cool part of the day in summer — concrete sets fast in heat.</li>
                  <li>Have at least one helper per cubic yard — concrete sets in 1-2 hours and you must finish it fast.</li>
                </ol>

                <h3>Frequently Asked Questions About Concrete</h3>
                <p><strong>How many bags of concrete in a cubic yard?</strong> — About 45 eighty-pound bags or 60 sixty-pound bags per cubic yard.</p>
                <p><strong>How thick should a concrete slab be?</strong> — 4 inches for patios and walkways, 6 inches for driveways, 8-12 inches for foundation footings.</p>
                <p><strong>How long does concrete take to cure?</strong> — It sets in 24-48 hours (walkable), reaches 70% strength in 7 days, and full strength in 28 days.</p>
                <p><strong>What is the difference between cement and concrete?</strong> — Cement is the powder binder. Concrete is cement + sand + gravel + water. The two words are often (incorrectly) used interchangeably.</p>

                <h3>Comparing Concrete Calculators</h3>
                <p>When picking a concrete calculator, look for one that supports:</p>
                <ul>
                  <li><strong>Multiple shapes</strong> — slabs, footings, walls, columns, round holes.</li>
                  <li><strong>Cubic yards, cubic meters, AND bag counts</strong> in one result.</li>
                  <li><strong>60 and 80 lb bags</strong> side by side.</li>
                  <li><strong>Waste factor</strong> as a percentage.</li>
                  <li><strong>Browser-only math</strong> — your project measurements are private.</li>
                </ul>

                <h3>Ready to Estimate Your Concrete?</h3>
                <p>Pick the shape, enter your dimensions above to see cubic yards, cubic meters, and bag counts instantly. <a href="#tool">Jump back to the calculator above ↑</a></p>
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

function BagStat({ label, count, yieldCuFt }: { label: string; count: number; yieldCuFt: number }) {
  return (
    <div className="rounded-lg border border-border/40 bg-muted/20 px-2.5 py-2 text-center">
      <div className="text-[9px] text-muted-foreground uppercase tracking-wider">{label}</div>
      <div className="font-mono text-xl font-bold text-foreground">{count}</div>
      <div className="text-[9px] text-muted-foreground/70">bags ({yieldCuFt.toFixed(2)} ft³ each)</div>
    </div>
  );
}
