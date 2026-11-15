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
  Fuel,
  Shield,
  Route,
  Gauge,
  DollarSign,
  Copy,
  Check,
  ArrowRight,
  Calculator,
  MapPin,
  Car,
  Plane,
  Truck,
  Leaf,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));


const FEATURE_CARDS = [
        { icon: Fuel, title: 'Trip Fuel Estimate', desc: 'Enter distance, efficiency, and fuel price and instantly get the total fuel needed and total trip cost. Works for daily commutes, road trips, or fleet budgeting.' },
        { icon: Route, title: 'US + Metric Modes', desc: 'A single toggle switches between US (miles, MPG, gallons, $/gal) and metric (km, L/100km, liters, $/L). Your input values are kept separate so switching never loses them.' },
        { icon: Gauge, title: 'Cost per Mile / Km', desc: 'Beyond the bottom-line cost, the calculator returns cost per mile (US) or cost per km (metric) — perfect for mileage reimbursement, ride-share pricing, or comparing vehicles.' },
        { icon: Shield, title: '100% Private', desc: 'All calculations run in your browser. No trip data, no fuel prices, no vehicle info is uploaded. No signup and no daily limit.' },
      ];

const HOW_IT_WORKS = [
  {
    icon: MapPin,
    title: "1. Enter Trip Distance",
    desc: "Type the distance of your trip in miles or kilometers. Toggle round-trip if you are coming back.",
  },
  {
    icon: Car,
    title: "2. Set Vehicle MPG",
    desc: "Enter your vehicle's fuel economy \u2014 MPG (US/UK) or L/100km. A higher number means more efficient.",
  },
  {
    icon: Fuel,
    title: "3. Add Fuel Price",
    desc: "Type the price per gallon or liter. Total fuel used and total trip cost appear instantly.",
  },
];

const USE_CASES = [
  {
    icon: Plane,
    name: "Road Trips & Vacations",
    desc: "Budget the gas cost of a long road trip before you leave \u2014 see if flying would be cheaper.",
  },
  {
    icon: Car,
    name: "Daily Commuters",
    desc: "Work out weekly, monthly, and yearly fuel cost of your commute to decide if a hybrid or EV pays off.",
  },
  {
    icon: Truck,
    name: "Truckers & Fleet Managers",
    desc: "Estimate per-load fuel cost and margin before accepting a freight run.",
  },
  {
    icon: MapPin,
    name: "Delivery Drivers",
    desc: "Verify that delivery fees actually cover your gas and time \u2014 many do not.",
  },
  {
    icon: Fuel,
    name: "MPG Comparison",
    desc: "Compare the fuel cost of two vehicles side by side before deciding which to buy.",
  },
  {
    icon: Leaf,
    name: "EV vs Gas",
    desc: "Compare the per-mile energy cost of an EV (kWh/mi \u00d7 $/kWh) vs a gas car (MPG \u00d7 $/gal).",
  },
];

const FAQ_ITEMS = [
        { q: 'How is the fuel needed for a trip calculated?', a: 'In US mode: fuel (gallons) = distance (miles) ÷ MPG. In metric mode: fuel (liters) = distance (km) × (L/100km ÷ 100). The total cost is then fuel needed × fuel price, and cost per mile/km is total cost ÷ distance.' },
        { q: 'What is the difference between MPG and L/100km?', a: 'MPG (miles per gallon) is fuel efficiency expressed as distance-per-volume — higher is better. L/100km (liters per 100 km) is volume-per-distance — lower is better. The metric system is used in most of the world; MPG is used in the US and UK. The calculator handles both with a toggle.' },
        { q: 'How do I switch between US and metric units?', a: 'Use the toggle at the top of the calculator. Switching changes the unit labels and the math applied; your US and metric inputs are kept separately, so toggling back and forth never loses what you typed.' },
        { q: 'What is "cost per mile" and why does it matter?', a: 'Cost per mile (or per km) is total fuel cost ÷ distance. It is the standard figure used for mileage reimbursement (e.g. the US IRS rate), ride-share and delivery pricing, and comparing the running cost of two vehicles. Lower is cheaper to operate.' },
        { q: 'Does the calculator include wear-and-tear or depreciation?', a: 'No — this calculator is for fuel cost only. For the full "cost to drive" you would add per-mile maintenance, depreciation, insurance, and registration on top. Fuel is usually the largest variable cost, but not the only one.' },
      ];



/**
 * Fuel Cost Calculator — 100% browser-based, pure JS Math.
 *
 * Supports two unit systems via a top-level toggle:
 *
 *   US (MPG):      distance in miles, efficiency in MPG, price in $/gallon
 *     fuelNeeded_gal = distance_mi / mpg
 *     totalCost      = fuelNeeded_gal × price_per_gallon
 *     costPerMile    = totalCost / distance_mi
 *
 *   Metric (L/100km): distance in km, efficiency in L/100km, price in $/liter
 *     fuelNeeded_L   = distance_km × (eff_L100 / 100)
 *     totalCost      = fuelNeeded_L × price_per_L
 *     costPerKm      = totalCost / distance_km
 *
 * The two sets of state are kept separately so values persist across
 * system toggles — switching tabs never loses user input.
 */

type System = 'us' | 'metric';

interface UsResult {
  fuelNeeded: number; // gallons
  totalCost: number;
  costPerMile: number;
}
interface MetricResult {
  fuelNeeded: number; // liters
  totalCost: number;
  costPerKm: number;
}

function computeUs(dist: number, mpg: number, price: number): UsResult | null {
  if (!isFinite(dist) || !isFinite(mpg) || !isFinite(price) || dist <= 0 || mpg <= 0 || price < 0) return null;
  const fuelNeeded = dist / mpg;
  const totalCost = fuelNeeded * price;
  const costPerMile = totalCost / dist;
  return { fuelNeeded, totalCost, costPerMile };
}
function computeMetric(dist: number, l100: number, price: number): MetricResult | null {
  if (!isFinite(dist) || !isFinite(l100) || !isFinite(price) || dist <= 0 || l100 < 0 || price < 0) return null;
  const fuelNeeded = dist * (l100 / 100);
  const totalCost = fuelNeeded * price;
  const costPerKm = totalCost / dist;
  return { fuelNeeded, totalCost, costPerKm };
}

function fmt(n: number | null | undefined, dp = 2): string {
  if (n === null || n === undefined) return '—';
  if (!isFinite(n)) return '—';
  const s = n.toFixed(dp);
  return s.replace(/\.?0+$/, '');
}
function fmtMoney(n: number, dp = 2): string {
  if (!isFinite(n)) return '0.00';
  return n.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });
}

export default function FuelCostCalculatorClient() {
  const [system, setSystem] = useState<System>('us');

  // US inputs
  const [usDist, setUsDist] = useState('250');
  const [usMpg, setUsMpg] = useState('28');
  const [usPrice, setUsPrice] = useState('3.45');
  // Metric inputs
  const [metricDist, setMetricDist] = useState('400');
  const [metricL100, setMetricL100] = useState('7.5');
  const [metricPrice, setMetricPrice] = useState('1.55');

  const [copied, setCopied] = useState(false);

  const usResult = useMemo(
    () => computeUs(parseFloat(usDist), parseFloat(usMpg), parseFloat(usPrice)),
    [usDist, usMpg, usPrice]
  );
  const metricResult = useMemo(
    () => computeMetric(parseFloat(metricDist), parseFloat(metricL100), parseFloat(metricPrice)),
    [metricDist, metricL100, metricPrice]
  );

  const result = system === 'us' ? usResult : metricResult;
  const distUnit = system === 'us' ? 'mi' : 'km';
  const volUnit = system === 'us' ? 'gal' : 'L';
  const effLabel = system === 'us' ? 'MPG' : 'L/100km';
  const fuelNeeded = result ? (system === 'us' ? (usResult as UsResult).fuelNeeded : (metricResult as MetricResult).fuelNeeded) : 0;
  const totalCost = result ? (system === 'us' ? (usResult as UsResult).totalCost : (metricResult as MetricResult).totalCost) : 0;
  const costPerDist = result ? (system === 'us' ? (usResult as UsResult).costPerMile : (metricResult as MetricResult).costPerKm) : 0;
  const distanceVal = system === 'us' ? usDist : metricDist;

  const handleCopy = useCallback(async () => {
    if (!result) return;
    const lines = [
      `Trip fuel estimate`,
      `  Distance: ${distanceVal} ${distUnit}`,
      `  Efficiency: ${system === 'us' ? usMpg : metricL100} ${effLabel}`,
      `  Fuel price: $${fmt(system === 'us' ? parseFloat(usPrice) : parseFloat(metricPrice))}/${volUnit === 'gal' ? 'gal' : 'L'}`,
      `  Fuel needed: ${fmt(fuelNeeded)} ${volUnit}`,
      `  Total cost: $${fmtMoney(totalCost)}`,
      `  Cost per ${distUnit}: $${fmt(costPerDist, 4)}`,
    ].join('\n');
    const ok = await safeCopyToClipboard(lines);
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Copy failed — please copy manually.');
    }
  }, [result, system, distanceVal, distUnit, effLabel, volUnit, usMpg, metricL100, usPrice, metricPrice, fuelNeeded, totalCost, costPerDist]);

  return (
  <ContentPageShell>
    <div className="flex min-h-dvh flex-col">

        <section className="qre-grid">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl">
              <span className="mb-2.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Fuel className="h-5 w-5" /></div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.15] sm:mb-1.5">
                Fuel Cost Calculator
              </h1>
              </div>
              <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
                Estimate the fuel cost of any trip. Enter distance, your vehicle's MPG (or L/100km), and fuel price per gallon (or liter). See total fuel used and total cost instantly.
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
                {/* System toggle */}
                <div>
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Unit System</label>
                  <Tabs value={system} onValueChange={(v) => setSystem(v as System)}>
                    <TabsList className="h-9 w-full max-w-sm">
                      <TabsTrigger value="us" className="flex-1 text-xs">US · MPG · gallons</TabsTrigger>
                      <TabsTrigger value="metric" className="flex-1 text-xs">Metric · L/100km · liters</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>

                {/* Inputs — US */}
                {system === 'us' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Distance (mi)</label>
                      <NumberInput type="number" inputMode="decimal" step="any" min="0" value={usDist} onChange={(e) => setUsDist(e.target.value)} aria-label="Distance in miles" />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Efficiency (MPG)</label>
                      <NumberInput type="number" inputMode="decimal" step="any" min="0" value={usMpg} onChange={(e) => setUsMpg(e.target.value)} aria-label="Fuel efficiency in MPG" />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Price ($/gal)</label>
                      <NumberInput type="number" inputMode="decimal" step="any" min="0" value={usPrice} onChange={(e) => setUsPrice(e.target.value)} aria-label="Fuel price per gallon" />
                    </div>
                  </div>
                ) : (
                  /* Inputs — Metric */
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Distance (km)</label>
                      <NumberInput type="number" inputMode="decimal" step="any" min="0" value={metricDist} onChange={(e) => setMetricDist(e.target.value)} aria-label="Distance in km" />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Efficiency (L/100km)</label>
                      <NumberInput type="number" inputMode="decimal" step="any" min="0" value={metricL100} onChange={(e) => setMetricL100(e.target.value)} aria-label="Fuel efficiency in L/100km" />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Price ($/L)</label>
                      <NumberInput type="number" inputMode="decimal" step="any" min="0" value={metricPrice} onChange={(e) => setMetricPrice(e.target.value)} aria-label="Fuel price per liter" />
                    </div>
                  </div>
                )}

                {/* Results */}
                <div className="border-t border-border/40 pt-4 space-y-4">
                  {result ? (
                    <>
                      {/* Headline cost */}
                      <div className="flex items-stretch gap-2">
                        <div className="flex-1 min-w-0 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-3">
                          <div className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider flex items-center gap-1">
                            <DollarSign className="h-3 w-3" /> Total Trip Cost
                          </div>
                          <div className="font-mono text-2xl sm:text-3xl font-bold text-emerald-600 dark:text-emerald-400 break-all">
                            ${fmtMoney(totalCost)}
                          </div>
                        </div>
                        <Button onClick={handleCopy} variant="default" className="shrink-0 h-auto px-3" aria-label="Copy results">
                          {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                        </Button>
                      </div>

                      {/* Breakdown */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-2.5">
                          <div className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider flex items-center gap-1">
                            <Fuel className="h-3 w-3" /> Fuel Needed
                          </div>
                          <div className="font-mono text-lg font-bold text-foreground break-all">
                            {fmt(fuelNeeded)} <span className="text-sm font-semibold text-muted-foreground">{volUnit}</span>
                          </div>
                        </div>
                        <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-2.5">
                          <div className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider flex items-center gap-1">
                            <Gauge className="h-3 w-3" /> Cost per {distUnit}
                          </div>
                          <div className="font-mono text-lg font-bold text-foreground break-all">
                            ${fmt(costPerDist, 4)} <span className="text-sm font-semibold text-muted-foreground">/{distUnit}</span>
                          </div>
                        </div>
                      </div>

                      {/* Formula breakdown */}
                      <div className="rounded-lg border border-border/30 bg-muted/10 px-3 py-2.5 text-[11px] text-muted-foreground leading-relaxed">
                        <span className="font-semibold text-foreground">Formula:</span>{' '}
                        {system === 'us' ? (
                          <>
                            fuel (gal) = distance (mi) ÷ MPG = {usDist} ÷ {usMpg} = <span className="font-mono text-foreground">{fmt(fuelNeeded)}</span> gal;
                            cost = fuel × $/gal = {fmt(fuelNeeded)} × ${fmt(parseFloat(usPrice))} = <span className="font-mono text-foreground">${fmtMoney(totalCost)}</span>.
                          </>
                        ) : (
                          <>
                            fuel (L) = distance (km) × (L/100km ÷ 100) = {metricDist} × ({metricL100} ÷ 100) = <span className="font-mono text-foreground">{fmt(fuelNeeded)}</span> L;
                            cost = fuel × $/L = {fmt(fuelNeeded)} × ${fmt(parseFloat(metricPrice))} = <span className="font-mono text-foreground">${fmtMoney(totalCost)}</span>.
                          </>
                        )}
                      </div>

                      {copied && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1"><Check className="h-3 w-3" /> Copied to clipboard</p>}
                    </>
                  ) : (
                    <p className="text-xs text-muted-foreground">Enter a positive distance and efficiency (and a non-negative fuel price) to compute the trip cost.</p>
                  )}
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
            <ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/fuel-cost-calculator/" family="Calculators" />
          </div>
        </section>

                <ToolDemoImage src="/images/calculator-tools/fuel-cost-calculator.webp" alt="Free online fuel cost calculator estimating trip gas cost from distance, MPG, and fuel price" ariaLabel="fuel cost calculator illustration" />

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Why Choose Us
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Fuel Cost Calculator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Imperial (MPG, $/gal) and metric (L/100km, $/L) units. One-way and round-trip. Pure JavaScript arithmetic.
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
                Estimate Your Fuel Cost in 3 Steps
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
                Fuel Math for Every Driver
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

        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to fuel cost calculator">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Fuel Cost Calculator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about fuel cost math, MPG vs L/100km, real-world vs EPA mileage, and how to lower your gas bill.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
                <h3>What Is a Fuel Cost Calculator?</h3>
                <p>A <strong>fuel cost calculator</strong> estimates the total fuel used and total cost of a trip from the distance, vehicle fuel economy, and fuel price. The basic formula is <code>fuel_used = distance / MPG</code> and <code>total_cost = fuel_used × price_per_gallon</code>.</p>

                <h3>Why Use Our Fuel Cost Calculator?</h3>
                <p>Here is what makes this the right tool for fuel math:</p>
                <ul>
                  <li><strong>Imperial and metric</strong> — MPG (US or UK) or L/100km, gallons or liters.</li>
                  <li><strong>Round-trip toggle</strong> — doubles the distance automatically.</li>
                  <li><strong>Any vehicle</strong> — car, truck, motorcycle, RV, boat.</li>
                  <li><strong>Any fuel</strong> — gasoline, diesel, E85, even kWh for EVs.</li>
                  <li><strong>Instant</strong> — change any input and the result recomputes as you type.</li>
                  <li><strong>Private</strong> — your trip data never leaves your browser.</li>
                </ul>

                <h3>How the Fuel Cost Math Works</h3>
                <p>For a 300-mile trip in a 30 MPG car with $3.50/gal gas: <code>fuel_used = 300 / 30 = 10 gallons</code>. <code>total_cost = 10 × 3.50 = $35.00</code>. Round trip doubles both: 600 miles, 20 gallons, $70.</p>
                <p>For L/100km: <code>fuel_used_liters = distance_km × (L_per_100km / 100)</code>. For a 500 km trip in a 7 L/100km car with $1.80/L: 500 × 0.07 = 35 liters, 35 × 1.80 = $63.</p>

                <h3>MPG vs L/100km: What's the Difference?</h3>
                <p><strong>MPG (miles per gallon)</strong> — US/UK — measures how far you drive per unit of fuel. Higher is better. <strong>L/100km (liters per 100 km)</strong> — metric — measures fuel used per distance. Lower is better. The two cannot be compared directly without conversion: <code>L/100km = 235.215 / MPG</code>. So 30 MPG = 7.84 L/100km.</p>

                <h3>Who Uses a Fuel Cost Calculator?</h3>
                <p>Many people run fuel math every day:</p>
                <ul>
                  <li><strong>Road trippers</strong> — budget the gas cost before leaving; compare to flying.</li>
                  <li><strong>Daily commuters</strong> — see if a hybrid or EV would pay off over time.</li>
                  <li><strong>Truckers and fleet managers</strong> — estimate per-load fuel cost before accepting freight.</li>
                  <li><strong>Delivery drivers</strong> — verify delivery fees actually cover gas and time.</li>
                  <li><strong>Car shoppers</strong> — compare two vehicles' fuel costs side by side.</li>
                  <li><strong>EV early adopters</strong> — compare per-mile energy cost of EV vs gas car.</li>
                </ul>

                <h3>Real-World vs EPA Mileage</h3>
                <p>EPA fuel economy numbers are laboratory-tested and usually optimistic. Real-world MPG is typically 10-20% lower due to:</p>
                <ul>
                  <li><strong>City driving</strong> — stop-and-go traffic drops MPG significantly.</li>
                  <li><strong>Highway speeds over 65 MPH</strong> — aerodynamic drag rises with the square of speed.</li>
                  <li><strong>Cold weather</strong> — winter blends of gasoline have less energy; cold engines run rich.</li>
                  <li><strong>AC and heating</strong> — accessory load drops MPG 5-25%.</li>
                  <li><strong>Roof cargo</strong> — bike racks and cargo boxes drop MPG 5-20%.</li>
                </ul>
                <p>Use the EPA number as an upper bound and your real-world average as the input.</p>

                <h3>Tips for Accurate Fuel Cost Estimates</h3>
                <ol>
                  <li>Use your real-world average MPG, not the EPA number — track it over 5+ fill-ups.</li>
                  <li>For round trips, double the distance — or toggle round-trip in the calculator.</li>
                  <li>Add 10-15% for city driving, AC use, or winter weather.</li>
                  <li>For towing or roof cargo, drop the MPG by 20-30%.</li>
                  <li>Compare prices along your route — gas can be $0.50/gal cheaper 50 miles down the highway.</li>
                </ol>

                <h3>Frequently Asked Questions About Fuel Cost</h3>
                <p><strong>How do I convert MPG to L/100km?</strong> — Divide 235.215 by MPG. 30 MPG = 7.84 L/100km.</p>
                <p><strong>Is diesel cheaper than gas?</strong> — Per gallon, diesel often costs more than regular gas. But diesel engines get 20-30% better fuel economy, so per-mile cost is usually lower.</p>
                <p><strong>How much does AC cost in fuel?</strong> — About 0.5-1 MPG drop in modern cars, less than driving with the windows down at highway speeds.</p>
                <p><strong>Is an EV always cheaper per mile?</strong> — Usually yes — about 3-5 cents/mile for EV vs 10-15 cents/mile for gas. But if electricity is expensive (Hawaii, California) or gas is cheap, the math can flip.</p>

                <h3>Comparing Fuel Cost Calculators</h3>
                <p>When picking a fuel cost calculator, look for one that supports:</p>
                <ul>
                  <li><strong>Both MPG and L/100km</strong> for fuel economy.</li>
                  <li><strong>Gallons and liters</strong> for fuel price.</li>
                  <li><strong>Round-trip toggle</strong>.</li>
                  <li><strong>Total fuel used AND total cost</strong> in the output.</li>
                  <li><strong>Browser-only math</strong> — your trip data is private.</li>
                </ul>

                <h3>Ready to Estimate Your Fuel Cost?</h3>
                <p>Enter your trip distance, vehicle MPG, and fuel price above to see total fuel used and total cost instantly. <a href="#tool">Jump back to the calculator above ↑</a></p>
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
                  Everything you need to know about fuel cost and MPG math.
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Estimate Your Fuel Cost?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Imperial and metric units. Round-trip toggle. Any vehicle, any fuel. No signup.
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
