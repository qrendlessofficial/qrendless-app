'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Input } from '@/components/ui/input';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Ruler, Home, Plus, Trash2, DollarSign, TrendingUp,
  Calculator, Check, Building2, Package, ShoppingCart,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Square Footage Calculator — area in sq ft / sq m + multi-room + cost.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * Conversion: 1 m = 3.28084 ft  →  1 sq m = 10.7639 sq ft.
 *   area_sqft = L × W × (unitFactor^2)   where unitFactor = 1 for feet, 3.28084 for meters.
 *   area_sqm  = area_sqft / 10.7639.
 */

type Unit = 'feet' | 'meters';
type Room = { id: number; label: string; length: number; width: number };

// 1 meter = 3.28084 feet (1 sq m = 10.7639 sq ft)
const FT_PER_M = 3.28084;
const SQFT_PER_SQM = FT_PER_M * FT_PER_M; // ~10.7639

function fmtNum(n: number, digits = 2): string {
  if (!isFinite(n) || isNaN(n)) return '0';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  }).format(n);
}

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

const HOW_IT_WORKS = [
  { icon: Ruler, title: '1. Enter Dimensions', desc: 'Type the length and width of your room or area in feet.' },
  { icon: Calculator, title: '2. Add Multiple Areas', desc: 'Calculate multiple rooms or sections and add them together for a total.' },
  { icon: Check, title: '3. See Square Footage', desc: 'Get the area in square feet — instantly, with optional cost per sq ft.' },
];

const USE_CASES = [
  { icon: Home, name: 'Homeowners', desc: 'Measure rooms for flooring, painting, or carpeting — know how much material to buy.' },
  { icon: Building2, name: 'Contractors', desc: 'Estimate material quantities — tile, paint, drywall — from square footage.' },
  { icon: Ruler, name: 'Real Estate Agents', desc: 'Calculate property square footage for listings — compare price per square foot.' },
  { icon: Package, name: 'Interior Designers', desc: 'Plan room layouts — calculate floor area for furniture and traffic flow.' },
  { icon: ShoppingCart, name: 'DIY Renovators', desc: 'Budget renovation costs — calculate materials and labor from area.' },
  { icon: Calculator, name: 'Appraisers', desc: 'Determine property value — price per square foot comparisons.' },
];

const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-3xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Square Footage Calculator: The Complete Guide</h2>
        </div>
        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-strong:text-foreground">
          <p>A square footage calculator computes the area of a room or space from its length and width. Whether you are buying flooring, painting walls, or comparing property prices, knowing the square footage is essential.</p>
                <h3>How to Calculate Square Footage</h3>
                <p>For a rectangular room, multiply length by width to get square feet. A 12x15 room is 180 sq ft. For irregular shapes, break the area into rectangles and add them.</p>

                <h3>Why Square Footage Matters</h3>
                <p>Flooring is sold by the square foot. Paint coverage is about 350 sq ft per gallon. Property value is often expressed as price per square foot. Construction costs are estimated per square foot.</p>

                <h3>Who Uses a Square Footage Calculator?</h3>
                <p>Homeowners, contractors, real estate agents, interior designers, DIY renovators, and appraisers.</p>

                <h3>Tips for Accurate Measurements</h3>
                <p>Measure the longest walls. Add 10% extra for flooring (waste from cutting). For painting, subtract doors and windows.</p>

                <h3>Ready to Calculate Square Footage?</h3>
                <p>Enter your room dimensions above. The calculator shows the area in square feet.</p>

        </article>
      </div>
    </div>
  </section>
);

export default function SquareFootageCalculatorClient() {
  const [unit, setUnit] = useState<Unit>('feet');
  const [length, setLength] = useState<number>(12);
  const [width, setWidth] = useState<number>(10);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [pricePerSqFt, setPricePerSqFt] = useState<number>(5);
  const [includeCost, setIncludeCost] = useState<boolean>(false);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  // Single room area
  const single = useMemo(() => {
    const L = Math.max(0, length);
    const W = Math.max(0, width);
    // area in feet^2 (if input is meters, convert to feet first then square)
    const areaSqFt = unit === 'feet'
      ? L * W
      : (L * FT_PER_M) * (W * FT_PER_M);
    const areaSqM = unit === 'meters'
      ? L * W
      : (L * W) / SQFT_PER_SQM;
    return { areaSqFt, areaSqM };
  }, [length, width, unit]);

  // Multi-room total
  const multi = useMemo(() => {
    let totalSqFt = 0;
    let totalSqM = 0;
    for (const r of rooms) {
      const L = Math.max(0, r.length);
      const W = Math.max(0, r.width);
      if (unit === 'feet') {
        totalSqFt += L * W;
        totalSqM += (L * W) / SQFT_PER_SQM;
      } else {
        totalSqM += L * W;
        totalSqFt += (L * FT_PER_M) * (W * FT_PER_M);
      }
    }
    return { totalSqFt, totalSqM };
  }, [rooms, unit]);

  // Combined total: prefer multi-room list if it has entries, else single room
  const total = useMemo(() => {
    if (rooms.length > 0) return multi;
    return single;
  }, [rooms.length, multi, single]);

  // Cost
  const totalCost = useMemo(() => {
    return Math.max(0, total.areaSqFt) * Math.max(0, pricePerSqFt);
  }, [total.areaSqFt, pricePerSqFt]);

  // Add room from current L/W inputs
  const addRoom = () => {
    setRooms((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), label: `Room ${prev.length + 1}`, length, width },
    ]);
  };

  const removeRoom = (id: number) => {
    setRooms((prev) => prev.filter((r) => r.id !== id));
  };

  const updateRoom = (id: number, patch: Partial<Room>) => {
    setRooms((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const clearRooms = () => setRooms([]);

  return (
    <GeneratorToolShell toolFirst={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/square-footage-calculator.webp"
          alt="Free online square footage calculator computing area in square feet for rectangles, triangles, and circles"
        />
      }
      title="Square Footage Calculator"
      seoTitle="Square Footage Calculator"
      seoDescription="Free square footage calculator. Enter length × width in feet or meters to get area in square feet and square meters. Multi-room mode adds rooms together for total floor area. Optional cost estimator multiplies area by price per sq ft."
      icon={Ruler}
      statusNote="100% on-device"
      tagline="Area in ft2 and m2 for rooms, lots and multi-section spaces."
      inlineNav={<ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/square-footage-calculator/" family="Calculators" />}
      features={[
        { icon: Ruler, title: 'Feet or Meters', desc: 'Toggle the input unit between feet and meters. The calculator converts internally and displays area in both square feet and square meters automatically.' },
        { icon: Home, title: 'Multi-Room Total', desc: 'Add as many rooms as you need — living room, bedrooms, kitchen, garage — and the calculator sums the total floor area for the entire space, lot, or project.' },
        { icon: TrendingUp, title: 'Cost Estimator', desc: 'Optional: enter a price per square foot for flooring, paint, tile, sod, concrete, or rent. The tool multiplies area × rate to estimate the total project cost.' },
        { icon: DollarSign, title: 'Real Estate Ready', desc: 'Calculate the square footage of a house, apartment, lot, or commercial space — exactly the metric buyers, sellers, appraisers, and contractors use every day.' },
      ]}
      faqs={[
        { q: 'How do I calculate square footage?', a: 'Square footage = length × width, both in feet. For a 12 ft × 10 ft room: 12 × 10 = 120 sq ft. For irregular shapes, split into rectangles, calculate each, then add them together using the multi-room mode.' },
        { q: 'How do I convert square feet to square meters?', a: '1 square meter = 10.7639 square feet. To convert sq ft → sq m, divide by 10.7639. To convert sq m → sq ft, multiply by 10.7639. This calculator does the conversion automatically when you switch the input unit.' },
        { q: 'How do I calculate square footage of a multi-room house?', a: 'Use the multi-room mode. Enter the length and width of the first room, click "Add Room", repeat for each room. The tool sums the area of every room and gives you the total square footage of the entire space.' },
        { q: 'How is the cost estimate calculated?', a: 'Total cost = total square feet × price per square foot. For example, 1,200 sq ft of flooring at $5/sq ft = $6,000. Toggle "Cost estimator" on, enter your $/sq ft rate (materials, labor, or both), and the total updates instantly.' },
        { q: 'Why is square footage important?', a: 'Real estate listing values, property tax assessments, construction estimates, flooring/painting quotes, HVAC sizing, and rent are all based on square footage. Measuring it accurately matters for fair pricing and code compliance.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Unit toggle */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Measurement Unit</label>
            <Tabs value={unit} onValueChange={(v) => setUnit(v as Unit)}>
              <TabsList className="h-9">
                <TabsTrigger value="feet" className="text-xs px-4">Feet (ft)</TabsTrigger>
                <TabsTrigger value="meters" className="text-xs px-4">Meters (m)</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Single room inputs */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Single Room — Length × Width ({unit === 'feet' ? 'ft' : 'm'})</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <Ruler className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <NumberInput
                  type="number" inputMode="decimal" step="0.01" min={0}
                  value={length || ''}
                  onChange={(e) => setLength(parseNum(e.target.value))}
                  className="pl-8"
                  placeholder="12"
                  aria-label="Length"
                />
              </div>
              <div className="relative">
                <Ruler className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <NumberInput
                  type="number" inputMode="decimal" step="0.01" min={0}
                  value={width || ''}
                  onChange={(e) => setWidth(parseNum(e.target.value))}
                  className="pl-8"
                  placeholder="10"
                  aria-label="Width"
                />
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <p className="text-[10px] text-muted-foreground/70">Area of this room: <span className="font-semibold text-foreground">{fmtNum(single.areaSqFt)} sq ft</span> · {fmtNum(single.areaSqM)} sq m</p>
              <Button type="button" variant="secondary" size="sm" className="h-7 text-[10px] font-semibold" onClick={addRoom}>
                <Plus className="h-3 w-3 mr-1" /> Add to Multi-Room
              </Button>
            </div>
          </div>

          {/* Multi-room list */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Multi-Room List</label>
              {rooms.length > 0 && (
                <Button type="button" variant="ghost" size="sm" className="h-7 text-[10px] font-semibold text-muted-foreground hover:text-destructive" onClick={clearRooms}>
                  <Trash2 className="h-3 w-3 mr-1" /> Clear All
                </Button>
              )}
            </div>
            {rooms.length === 0 ? (
              <p className="text-[11px] text-muted-foreground/70 italic rounded-md border border-dashed border-border/50 px-3 py-3">
                No rooms added yet. Use the single-room inputs above and click "Add to Multi-Room" to build a total floor area for an entire house or lot.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {rooms.map((r, i) => {
                  const L = Math.max(0, r.length);
                  const W = Math.max(0, r.width);
                  const areaSqFt = unit === 'feet' ? L * W : (L * FT_PER_M) * (W * FT_PER_M);
                  return (
                    <div key={r.id} className="grid grid-cols-12 gap-1.5 items-center rounded-md border border-border/40 bg-muted/20 p-2">
                      <Input
                        type="text"
                        value={r.label}
                        onChange={(e) => updateRoom(r.id, { label: e.target.value })}
                        className="col-span-3 h-8 text-[11px]"
                        aria-label={`Room ${i + 1} label`}
                      />
                      <NumberInput
                        type="number" inputMode="decimal" step="0.01" min={0}
                        value={r.length || ''}
                        onChange={(e) => updateRoom(r.id, { length: parseNum(e.target.value) })}
                        className="col-span-3 h-8 text-[11px]"
                        aria-label={`Room ${i + 1} length`}
                      />
                      <span className="col-span-1 text-center text-[11px] text-muted-foreground">×</span>
                      <NumberInput
                        type="number" inputMode="decimal" step="0.01" min={0}
                        value={r.width || ''}
                        onChange={(e) => updateRoom(r.id, { width: parseNum(e.target.value) })}
                        className="col-span-3 h-8 text-[11px]"
                        aria-label={`Room ${i + 1} width`}
                      />
                      <span className="col-span-1 text-right text-[11px] font-semibold text-foreground tabular-nums">{fmtNum(areaSqFt)}</span>
                      <Button
                        type="button" variant="ghost" size="sm"
                        className="col-span-1 h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                        onClick={() => removeRoom(r.id)}
                        aria-label={`Remove ${r.label}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Big result: total area */}
          <div className="rounded-xl border border-border/60 bg-primary/5 p-4 sm:p-5">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              Total Area {rooms.length > 0 ? `(${rooms.length} ${rooms.length === 1 ? 'room' : 'rooms'})` : '(single room)'}
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums">{fmtNum(total.areaSqFt)} <span className="text-base sm:text-lg font-bold text-muted-foreground">sq ft</span></div>
            <div className="mt-1 text-sm font-semibold text-muted-foreground tabular-nums">= {fmtNum(total.areaSqM)} sq m</div>
          </div>

          {/* Cost estimator (optional toggle) */}
          <div>
            <label className="flex items-center gap-2 cursor-pointer rounded-md border border-border/40 px-2.5 py-2 hover:bg-muted/40 transition-colors">
              <input
                type="checkbox"
                checked={includeCost}
                onChange={(e) => setIncludeCost(e.target.checked)}
                className="h-3.5 w-3.5 accent-primary"
              />
              <span className="text-[11px] font-medium text-foreground">Cost estimator (price per sq ft × area)</span>
            </label>
          </div>

          {includeCost && (
            <div className="space-y-3 rounded-lg border border-border/40 bg-muted/20 p-3">
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Price per Sq Ft ($)</label>
                <div className="relative">
                  <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <NumberInput
                    type="number" inputMode="decimal" step="0.01" min={0}
                    value={pricePerSqFt || ''}
                    onChange={(e) => setPricePerSqFt(parseNum(e.target.value))}
                    className="pl-8"
                    placeholder="5.00"
                  />
                </div>
                <p className="text-[10px] text-muted-foreground/70 mt-1.5">Materials + labor per square foot (flooring, paint, tile, concrete, sod, rent, etc).</p>
              </div>
              <div className="rounded-md border border-border/40 bg-background p-3">
                <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Estimated Total Cost</div>
                <div className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{fmtUSD(totalCost)}</div>
                <div className="mt-1 text-[10px] text-muted-foreground">{fmtNum(total.areaSqFt)} sq ft × {fmtUSD(pricePerSqFt)}/sq ft</div>
              </div>
            </div>
          )}

          <p className="text-[10px] text-muted-foreground/70 leading-relaxed">
            Estimate only. Real square footage should be measured by a professional for legal, real estate, or construction purposes — irregular layouts, wall thickness, and excluded spaces (stairs, voids, low ceilings) affect official totals. Cost estimates exclude permits, prep, disposal, and taxes.
          </p>
        </div>
      }
    howItWorks={HOW_IT_WORKS}
      useCases={USE_CASES}
      guide={guideContent}
          />
  );
}
