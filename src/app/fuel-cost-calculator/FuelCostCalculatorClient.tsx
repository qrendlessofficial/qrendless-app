'use client';

import { useState, useMemo, useCallback } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Fuel, Shield, Route, Gauge, DollarSign, Copy, Check } from 'lucide-react';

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
    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* ignore */ }
  }, [result, system, distanceVal, distUnit, effLabel, volUnit, usMpg, metricL100, usPrice, metricPrice, fuelNeeded, totalCost, costPerDist]);

  return (
    <GeneratorToolShell toolFirst={true}
      title="Fuel Cost Calculator"
      seoTitle="Fuel Cost Calculator"
      seoDescription="Calculate trip fuel cost online free. Enter distance, fuel efficiency (MPG or L/100km), and fuel price to get fuel needed (gallons or liters), total cost, and cost per mile or km. Toggle between US (MPG) and metric (L/100km) systems. 100% browser-based, no signup."
      features={[
        { icon: Fuel, title: 'Trip Fuel Estimate', desc: 'Enter distance, efficiency, and fuel price and instantly get the total fuel needed and total trip cost. Works for daily commutes, road trips, or fleet budgeting.' },
        { icon: Route, title: 'US + Metric Modes', desc: 'A single toggle switches between US (miles, MPG, gallons, $/gal) and metric (km, L/100km, liters, $/L). Your input values are kept separate so switching never loses them.' },
        { icon: Gauge, title: 'Cost per Mile / Km', desc: 'Beyond the bottom-line cost, the calculator returns cost per mile (US) or cost per km (metric) — perfect for mileage reimbursement, ride-share pricing, or comparing vehicles.' },
        { icon: Shield, title: '100% Private', desc: 'All calculations run in your browser. No trip data, no fuel prices, no vehicle info is uploaded. No signup and no daily limit.' },
      ]}
      faqs={[
        { q: 'How is the fuel needed for a trip calculated?', a: 'In US mode: fuel (gallons) = distance (miles) ÷ MPG. In metric mode: fuel (liters) = distance (km) × (L/100km ÷ 100). The total cost is then fuel needed × fuel price, and cost per mile/km is total cost ÷ distance.' },
        { q: 'What is the difference between MPG and L/100km?', a: 'MPG (miles per gallon) is fuel efficiency expressed as distance-per-volume — higher is better. L/100km (liters per 100 km) is volume-per-distance — lower is better. The metric system is used in most of the world; MPG is used in the US and UK. The calculator handles both with a toggle.' },
        { q: 'How do I switch between US and metric units?', a: 'Use the toggle at the top of the calculator. Switching changes the unit labels and the math applied; your US and metric inputs are kept separately, so toggling back and forth never loses what you typed.' },
        { q: 'What is "cost per mile" and why does it matter?', a: 'Cost per mile (or per km) is total fuel cost ÷ distance. It is the standard figure used for mileage reimbursement (e.g. the US IRS rate), ride-share and delivery pricing, and comparing the running cost of two vehicles. Lower is cheaper to operate.' },
        { q: 'Does the calculator include wear-and-tear or depreciation?', a: 'No — this calculator is for fuel cost only. For the full "cost to drive" you would add per-mile maintenance, depreciation, insurance, and registration on top. Fuel is usually the largest variable cost, but not the only one.' },
      ]}
      toolArea={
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
                <Input type="number" inputMode="decimal" step="any" min="0" value={usDist} onChange={(e) => setUsDist(e.target.value)} aria-label="Distance in miles" />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Efficiency (MPG)</label>
                <Input type="number" inputMode="decimal" step="any" min="0" value={usMpg} onChange={(e) => setUsMpg(e.target.value)} aria-label="Fuel efficiency in MPG" />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Price ($/gal)</label>
                <Input type="number" inputMode="decimal" step="any" min="0" value={usPrice} onChange={(e) => setUsPrice(e.target.value)} aria-label="Fuel price per gallon" />
              </div>
            </div>
          ) : (
            /* Inputs — Metric */
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Distance (km)</label>
                <Input type="number" inputMode="decimal" step="any" min="0" value={metricDist} onChange={(e) => setMetricDist(e.target.value)} aria-label="Distance in km" />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Efficiency (L/100km)</label>
                <Input type="number" inputMode="decimal" step="any" min="0" value={metricL100} onChange={(e) => setMetricL100(e.target.value)} aria-label="Fuel efficiency in L/100km" />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Price ($/L)</label>
                <Input type="number" inputMode="decimal" step="any" min="0" value={metricPrice} onChange={(e) => setMetricPrice(e.target.value)} aria-label="Fuel price per liter" />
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
      }
    />
  );
}
