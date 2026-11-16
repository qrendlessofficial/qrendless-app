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
import { CompareBars, ChartLabel, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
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
          <div className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 lg:px-8 xl:px-12 2xl:px-16">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0">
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
                      {/* System toggle */}
                      <div>
                        <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Unit System</label>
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
                            <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Distance (mi)</label>
                            <NumberInput type="number" inputMode="decimal" step="any" min="0" value={usDist} onChange={(e) => setUsDist(e.target.value)} aria-label="Distance in miles" />
                          </div>
                          <div>
                            <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Efficiency (MPG)</label>
                            <NumberInput type="number" inputMode="decimal" step="any" min="0" value={usMpg} onChange={(e) => setUsMpg(e.target.value)} aria-label="Fuel efficiency in MPG" />
                          </div>
                          <div>
                            <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Price ($/gal)</label>
                            <NumberInput type="number" inputMode="decimal" step="any" min="0" value={usPrice} onChange={(e) => setUsPrice(e.target.value)} aria-label="Fuel price per gallon" />
                          </div>
                        </div>
                      ) : (
                        /* Inputs — Metric */
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Distance (km)</label>
                            <NumberInput type="number" inputMode="decimal" step="any" min="0" value={metricDist} onChange={(e) => setMetricDist(e.target.value)} aria-label="Distance in km" />
                          </div>
                          <div>
                            <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Efficiency (L/100km)</label>
                            <NumberInput type="number" inputMode="decimal" step="any" min="0" value={metricL100} onChange={(e) => setMetricL100(e.target.value)} aria-label="Fuel efficiency in L/100km" />
                          </div>
                          <div>
                            <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Price ($/L)</label>
                            <NumberInput type="number" inputMode="decimal" step="any" min="0" value={metricPrice} onChange={(e) => setMetricPrice(e.target.value)} aria-label="Fuel price per liter" />
                          </div>
                        </div>
                      )}

                      {/* Results */}
                      <div className="border-t border-border pt-4 space-y-2.5">
                        {result ? (
                          <>
                            {/* Headline cost + copy */}
                            <div className="flex items-stretch gap-2">
                              <div className="flex-1 min-w-0 rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                                <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider mb-0.5 flex items-center gap-1">
                                  <DollarSign className="h-3 w-3" /> Total Trip Cost
                                </div>
                                <div className="font-mono text-xl sm:text-2xl font-bold text-signal tabular-nums break-all">
                                  ${fmtMoney(totalCost)}
                                </div>
                              </div>
                              <Button onClick={handleCopy} variant="default" className="shrink-0 h-auto px-3" aria-label="Copy results">
                                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                              </Button>
                            </div>

                            {/* Live stat cards */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-2.5">
                                <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider mb-0.5 flex items-center gap-1">
                                  <Fuel className="h-3 w-3" /> Fuel Needed
                                </div>
                                <div className="font-mono text-base sm:text-lg font-bold text-foreground tabular-nums break-all">
                                  {fmt(fuelNeeded)} <span className="text-sm font-semibold text-muted-foreground">{volUnit}</span>
                                </div>
                              </div>
                              <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-2.5">
                                <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider mb-0.5 flex items-center gap-1">
                                  <Gauge className="h-3 w-3" /> Cost per {distUnit}
                                </div>
                                <div className="font-mono text-base sm:text-lg font-bold text-foreground tabular-nums break-all">
                                  ${fmt(costPerDist, 4)} <span className="text-sm font-semibold text-muted-foreground">/{distUnit}</span>
                                </div>
                              </div>
                            </div>

                            {/* Note — formula breakdown */}
                            <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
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
                            </p>

                            {copied && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1"><Check className="h-3 w-3" /> Copied to clipboard</p>}
                          </>
                        ) : (
                          <p className="text-xs text-muted-foreground">Enter a positive distance and efficiency (and a non-negative fuel price) to compute the trip cost.</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* RIGHT — live compare graph */}
                  <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                    <ChartLabel>Live Breakdown</ChartLabel>
                    <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                      <CompareBars
                        ariaLabel={`Bar chart: fuel needed ${fmt(fuelNeeded)} ${volUnit}, total trip cost $${fmtMoney(totalCost)}`}
                        rows={[
                          { label: `Fuel Needed (${volUnit})`, value: Math.max(0, fuelNeeded), formatted: `${fmt(fuelNeeded)} ${volUnit}`, color: CHART_INK },
                          { label: 'Total Trip Cost ($)', value: Math.max(0, totalCost), formatted: `$${fmtMoney(totalCost)}`, color: CHART_SIGNAL },
                        ]}
                      />
                    </div>
                    <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                      Updates live as you edit — bars compare the fuel the trip burns against what it costs you.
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
