'use client';

import { useState, useMemo, useCallback } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Hammer, Shield, DollarSign, Layers, Copy, Check, Package } from 'lucide-react';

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
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* ignore */ }
  }, [result]);

  return (
    <GeneratorToolShell toolFirst={true}
      title="Concrete Calculator"
      seoTitle="Concrete Calculator"
      seoDescription="Calculate concrete volume for your slab in cubic feet, cubic yards, and cubic meters. Get the number of 40lb, 60lb, and 80lb bags of concrete to buy plus a cost estimate. 100% browser-based, no signup."
      features={[
        { icon: Hammer, title: 'Slab Volume', desc: 'Enter length, width, and thickness (in inches or feet) and instantly get the volume in cubic feet, cubic yards (÷27), and cubic meters (×0.0283168).' },
        { icon: Package, title: 'Bag Calculator', desc: 'Know exactly how many bags of premix concrete to buy. The calculator returns counts for 40lb (yields 0.30 cu ft), 60lb (0.45), and 80lb (0.60) bags, rounded up so you never run short.' },
        { icon: DollarSign, title: 'Cost Estimate', desc: 'Enter the price per cubic yard of ready-mix concrete and get an instant cost estimate for your project, ready to compare against bagged premix pricing.' },
        { icon: Shield, title: '100% Private', desc: 'All calculations run in your browser. Nothing is uploaded, there is no signup, and there is no daily limit. Use it on site from your phone.' },
      ]}
      faqs={[
        { q: 'How much concrete do I need for a 10×10 slab that is 4 inches thick?', a: 'A 10×10 slab at 4 inches thick is 100 sq ft × 0.333 ft = 33.3 cu ft, which is about 1.23 cubic yards (÷27) or roughly 56 sixty-pound bags of premix concrete. Always order 5–10% extra for spillage and uneven subgrade.' },
        { q: 'How is the volume calculated?', a: 'For a rectangular slab the formula is V = length × width × thickness. The thickness in inches is converted to feet by dividing by 12. Cubic yards are obtained by dividing cubic feet by 27 (since 1 yard³ = 27 ft³). Cubic meters = cu ft × 0.0283168.' },
        { q: 'How many cubic feet does a bag of concrete yield?', a: 'A 40 lb bag yields about 0.30 cu ft, a 60 lb bag about 0.45 cu ft, and an 80 lb bag about 0.60 cu ft of cured concrete. These are industry-standard values for standard premix; specialty blends may differ slightly.' },
        { q: 'Should I order extra concrete?', a: 'Yes — order 5 to 10 percent more than the calculator shows to cover spillage, over-excavation, and an uneven subgrade. Running short means a cold joint and a second delivery fee; a small surplus is cheap insurance.' },
        { q: 'Is the calculator free to use?', a: 'Yes — 100% free, no signup, and no daily limit. It runs entirely in your browser so you can use it on site, on your phone, with or without a signal.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Length (ft)</label>
              <Input type="number" inputMode="decimal" step="any" min="0" value={length} onChange={(e) => setLength(e.target.value)} aria-label="Length in feet" />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Width (ft)</label>
              <Input type="number" inputMode="decimal" step="any" min="0" value={width} onChange={(e) => setWidth(e.target.value)} aria-label="Width in feet" />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Thickness</label>
              <div className="flex gap-2">
                <Input type="number" inputMode="decimal" step="any" min="0" value={thickness} onChange={(e) => setThickness(e.target.value)} aria-label="Thickness" className="flex-1" />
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
            <Input type="number" inputMode="decimal" step="any" min="0" value={pricePerYard} onChange={(e) => setPricePerYard(e.target.value)} aria-label="Price per cubic yard" className="max-w-[200px]" />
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
      }
    />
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
