'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_GENERATOR_TOOLS } from '@/components/shared/RelatedGeneratorTools';
import { Input } from '@/components/ui/input';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Ruler, Weight, Thermometer, Beaker, Square, Gauge, HardDrive, ArrowRightLeft, Shield, Zap, Copy, Check,
  Globe, Utensils, Database, Briefcase, GraduationCap, Dumbbell,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Unit Converter — 100% browser-based, pure JS Math.
 * 7 categories, each with a base unit. Most use a multiplier (value in base = value × multiplier).
 * Temperature uses special formulas (F→C, K→C, and the inverse).
 */

interface UnitDef { id: string; label: string; }
interface Category {
  id: string; label: string; icon: typeof Ruler; units: UnitDef[];
  multipliers?: Record<string, number>;   // value_in_base = value * multipliers[id]
  toBase?: (v: number, id: string) => number;  // for temperature
  fromBase?: (v: number, id: string) => number;
}

const CATEGORIES: Category[] = [
  {
    id: 'length', label: 'Length', icon: Ruler,
    units: [
      { id: 'm', label: 'Meter (m)' },
      { id: 'km', label: 'Kilometer (km)' },
      { id: 'cm', label: 'Centimeter (cm)' },
      { id: 'mm', label: 'Millimeter (mm)' },
      { id: 'mi', label: 'Mile (mi)' },
      { id: 'ft', label: 'Foot (ft)' },
      { id: 'in', label: 'Inch (in)' },
      { id: 'yd', label: 'Yard (yd)' },
    ],
    multipliers: {
      m: 1, km: 1000, cm: 0.01, mm: 0.001,
      mi: 1609.344, ft: 0.3048, in: 0.0254, yd: 0.9144,
    },
  },
  {
    id: 'weight', label: 'Weight', icon: Weight,
    units: [
      { id: 'kg', label: 'Kilogram (kg)' },
      { id: 'g', label: 'Gram (g)' },
      { id: 'mg', label: 'Milligram (mg)' },
      { id: 'lb', label: 'Pound (lb)' },
      { id: 'oz', label: 'Ounce (oz)' },
      { id: 'ton', label: 'Metric Ton (t)' },
    ],
    multipliers: {
      kg: 1, g: 0.001, mg: 1e-6,
      lb: 0.45359237, oz: 0.028349523125, ton: 1000,
    },
  },
  {
    id: 'temperature', label: 'Temperature', icon: Thermometer,
    units: [
      { id: 'C', label: 'Celsius (°C)' },
      { id: 'F', label: 'Fahrenheit (°F)' },
      { id: 'K', label: 'Kelvin (K)' },
    ],
    // Base unit: Celsius
    toBase: (v, id) => {
      if (id === 'C') return v;
      if (id === 'F') return (v - 32) * 5 / 9;
      if (id === 'K') return v - 273.15;
      return v;
    },
    fromBase: (v, id) => {
      if (id === 'C') return v;
      if (id === 'F') return v * 9 / 5 + 32;
      if (id === 'K') return v + 273.15;
      return v;
    },
  },
  {
    id: 'volume', label: 'Volume', icon: Beaker,
    units: [
      { id: 'L', label: 'Liter (L)' },
      { id: 'mL', label: 'Milliliter (mL)' },
      { id: 'gal', label: 'Gallon — US (gal)' },
      { id: 'qt', label: 'Quart — US (qt)' },
      { id: 'pt', label: 'Pint — US (pt)' },
      { id: 'cup', label: 'Cup — US (cup)' },
      { id: 'floz', label: 'Fluid Ounce — US (fl oz)' },
    ],
    // 1 gal (US) = 3.785411784 L; gal = 4 qt = 8 pt = 16 cup = 128 fl oz
    multipliers: {
      L: 1, mL: 0.001,
      gal: 3.785411784,
      qt: 3.785411784 / 4,
      pt: 3.785411784 / 8,
      cup: 3.785411784 / 16,
      floz: 3.785411784 / 128,
    },
  },
  {
    id: 'area', label: 'Area', icon: Square,
    units: [
      { id: 'm2', label: 'Square Meter (m²)' },
      { id: 'km2', label: 'Square Kilometer (km²)' },
      { id: 'ha', label: 'Hectare (ha)' },
      { id: 'ft2', label: 'Square Foot (ft²)' },
      { id: 'ac', label: 'Acre (ac)' },
      { id: 'mi2', label: 'Square Mile (mi²)' },
    ],
    multipliers: {
      m2: 1, km2: 1e6, ha: 1e4,
      ft2: 0.09290304,
      ac: 4046.8564224,
      mi2: 2589988.110336,
    },
  },
  {
    id: 'speed', label: 'Speed', icon: Gauge,
    units: [
      { id: 'ms', label: 'Meters / second (m/s)' },
      { id: 'kmh', label: 'Kilometers / hour (km/h)' },
      { id: 'mph', label: 'Miles / hour (mph)' },
      { id: 'knot', label: 'Knot (kn)' },
    ],
    multipliers: {
      ms: 1,
      kmh: 1000 / 3600,         // 0.27777...
      mph: 1609.344 / 3600,     // 0.44704
      knot: 1852 / 3600,        // 0.514444...
    },
  },
  {
    id: 'storage', label: 'Digital Storage', icon: HardDrive,
    units: [
      { id: 'B', label: 'Byte (B)' },
      { id: 'KB', label: 'Kilobyte (KB)' },
      { id: 'MB', label: 'Megabyte (MB)' },
      { id: 'GB', label: 'Gigabyte (GB)' },
      { id: 'TB', label: 'Terabyte (TB)' },
      { id: 'PB', label: 'Petabyte (PB)' },
    ],
    // 1024-base (binary) convention
    multipliers: { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4, PB: 1024 ** 5 },
  },
];

function convert(value: number, cat: Category, fromId: string, toId: string): number {
  if (!isFinite(value)) return NaN;
  if (cat.toBase && cat.fromBase) {
    const base = cat.toBase(value, fromId);
    return cat.fromBase(base, toId);
  }
  const m = cat.multipliers ?? {};
  const fromM = m[fromId] ?? 1;
  const toM = m[toId] ?? 1;
  if (toM === 0) return NaN;
  return (value * fromM) / toM;
}

function fmtNumber(n: number): string {
  if (!isFinite(n)) return '—';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs < 1e-4 || abs >= 1e15) return n.toExponential(6);
  // up to 8 significant digits, then strip trailing zeros
  const s = n.toPrecision(8);
  const stripped = parseFloat(s).toString();
  return stripped;
}

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: Ruler,
    title: '1. Pick a Category',
    desc: 'Seven tabs: length, weight, temperature, volume, area, speed, and digital storage. Switching categories resets to that category’s two most common units.',
  },
  {
    icon: ArrowRightLeft,
    title: '2. Set Value + Units',
    desc: 'Type any number, then choose the from and to units from the dropdowns — or hit the swap button to flip the direction instantly.',
  },
  {
    icon: Copy,
    title: '3. Read or Copy the Result',
    desc: 'The result recalculates live as you type (base-unit math, exact factors like 1 mi = 1609.344 m). One click copies the full “1 Mile = 1.609344 Kilometer” line.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: Globe, name: 'Travel & Road Trips', desc: 'Convert mph↔km/h before driving abroad, miles↔kilometers for rental-car limits, and °F↔°C for the weather forecast you are about to complain about.' },
  { icon: Utensils, name: 'Cooking & Baking', desc: 'Recipe in cups and fluid ounces, kitchen scale in grams? Convert volume (1 US cup = 236.6 mL) and weight instantly — baking punishes rounding errors.' },
  { icon: Briefcase, name: 'Engineering & Construction', desc: 'Switch between mm/cm/m drawings and ft/in job sites, check area in ft² vs m², and keep metric tons and pounds straight on material orders.' },
  { icon: Database, name: 'IT & Storage Planning', desc: 'Translate disk sizes, RAM, and transfer volumes across B→KB→MB→GB→TB→PB (1024-base) and sanity-check what “1 PB” actually means.' },
  { icon: GraduationCap, name: 'Students & Homework', desc: 'Physics and chemistry problems live in SI units. Convert m/s, km/h, and knots, check your work, and learn the base-unit method the tool uses.' },
  { icon: Dumbbell, name: 'Fitness & Health', desc: 'Gym plates in kg, your head in lb (1 kg = 2.20462 lb), running pace in m/s vs km/h — convert the numbers your watch and the rack disagree on.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to unit converter">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Unit Converter: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">How base-unit conversion math works, why temperature breaks the rules, the US-vs-metric traps worth memorizing, and the 1000-vs-1024 storage question.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is a Unit Converter?</h3>
          <p>A <strong>unit converter</strong> translates a measurement from one unit to another — 26.2 miles to kilometers, 350 °F to Celsius, 500 GB to megabytes — without you memorizing factors or hunting for a formula. This one covers <strong>7 categories</strong> (length, weight, temperature, volume, area, speed, digital storage), recalculates live as you type, and runs entirely in your browser with exact published conversion factors rather than rounded approximations.</p>

          <h3>The 7 Categories at a Glance</h3>
          <ul>
            <li><strong>Length</strong> — m, km, cm, mm, mi, ft, in, yd. The everyday workhorse: road distances, room dimensions, screen diagonals.</li>
            <li><strong>Weight</strong> — kg, g, mg, lb, oz, metric ton. Cooking, shipping, gym math (1 kg = 2.20462 lb).</li>
            <li><strong>Temperature</strong> — °C, °F, K. Special offset formulas, explained below.</li>
            <li><strong>Volume</strong> — L, mL, and US gal/qt/pt/cup/fl oz. Note “US”: imperial (UK) gallons are 20% bigger.</li>
            <li><strong>Area</strong> — m², km², ha, ft², acre, mi². Real estate and land: 1 ha = 10,000 m² ≈ 2.471 acres.</li>
            <li><strong>Speed</strong> — m/s, km/h, mph, knot. Physics class (m/s) vs road signs (km/h, mph) vs sailing (knot = 1.852 km/h).</li>
            <li><strong>Digital storage</strong> — B through PB in 1024 steps. See the binary-vs-decimal section below.</li>
          </ul>

          <h3>How Base-Unit Conversion Math Works</h3>
          <p>Every category has a <strong>base unit</strong> (meter, kilogram, liter…), and each unit stores one exact multiplier: how many base units one of that unit equals. Converting is then two multiplications — input × from-multiplier gives the value in the base unit, ÷ to-multiplier gives the answer. The factors themselves come from international definitions: the inch is exactly 2.54 cm by treaty (since 1959), the mile is exactly 1609.344 m, the US gallon is exactly 3.785411784 L. Because the tool chains through the base unit, <em>any</em> pair of units in a category works — including conversions you would never memorize, like knots to mph.</p>

          <h3>Why Temperature Is Different</h3>
          <p>Temperature scales do not share a zero. 0 °C is 32 °F and 273.15 K, so a simple multiplier cannot work — you need an <strong>offset</strong>. The formulas: <strong>F → C = (F − 32) × 5/9</strong>, <strong>C → F = C × 9/5 + 32</strong>, and <strong>K = C + 273.15</strong>. This is where cheap converters fail: applying a 1.8× multiplier without the ±32 offset turns 100 °C into 180 °F instead of 212 °F. The tool converts through Celsius as the base with the offset handled correctly in both directions, so °F ↔ K works even though neither is the base.</p>

          <h3>US Customary vs Metric: The Traps Worth Knowing</h3>
          <ul>
            <li><strong>Gallons are not gallons.</strong> A US gallon is 3.785 L; an imperial (UK) gallon is 4.546 L — 20% more. Same for pints and quarts. This tool uses US units; UK recipes need care.</li>
            <li><strong>Tons are not tons.</strong> Metric ton (t) = 1000 kg; US short ton = 907 kg; UK long ton = 1016 kg. Shipping quotes live or die on this.</li>
            <li><strong>Pounds vs pounds-force.</strong> lb is mass in everyday use; engineers keep lbf separate. For recipes and bodyweight, ignore this — for load calculations, do not.</li>
            <li><strong>Cups measure volume, not weight.</strong> 1 cup of flour ≠ 1 cup of sugar in mass — that is why serious baking recipes specify grams.</li>
          </ul>

          <h3>Kilobytes: 1000 vs 1024 (SI vs Binary)</h3>
          <p>Storage units have two competing conventions. Drive manufacturers and networks use <strong>decimal</strong> prefixes: 1 kB = 1000 B, 1 MB = 1000² B. Memory and most software conventions use <strong>binary</strong> prefixes: 1 KiB = 1024 B. This converter uses the <strong>1024-based convention</strong> (1 KB = 1024 B), which matches what most people mean by “kilobyte” — and explains the classic complaint that a “500 GB drive” shows ~465 GB in an OS that counts binary GiB against a decimal GB. Both answers are “correct”; they are measuring with different rulers.</p>

          <h3>Accuracy and Rounding</h3>
          <p>The tool keeps up to <strong>8 significant digits</strong> and strips trailing zeros, switching to scientific notation for extremes (below 0.0001 or above 10¹⁵) instead of printing a wall of digits. Practical guidance: match the precision to the measurement. A tape measure supports millimeters, not micrometers — 5 ft 8 in is 1.7272 m, but “1.73 m” is the honest report. Copy the full-precision result and round in your own context, never the other way around.</p>

          <h3>Step-by-Step: Using the Unit Converter</h3>
          <ol>
            <li><strong>Choose the category tab</strong> that matches what you are measuring.</li>
            <li><strong>Type the value.</strong> The result updates on every keystroke — no calculate button.</li>
            <li><strong>Pick from/to units</strong> in the two dropdowns; swap them with one click to reverse the question.</li>
            <li><strong>Read the result</strong> at full precision, or copy the labeled “X from-unit = Y to-unit” line for notes and docs.</li>
            <li><strong>Spot-check famous anchors</strong> to build intuition: 1 mi = 1.609344 km, 1 kg = 2.20462 lb, 100 °C = 212 °F, 1 GB = 1024 MB.</li>
          </ol>

          <h3>Ready to Convert Units?</h3>
          <p>You know how the base-unit math works, why temperature needs offsets, which US-vs-metric traps to watch, and what 1024-based storage really means. Scroll back up, pick a category, and get an exact conversion as you type — free, private, no signup.</p>
          <p><a href="#tool">Jump back to the unit converter above ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

export default function UnitConverterClient() {
  const [catId, setCatId] = useState<string>('length');
  const cat = CATEGORIES.find((c) => c.id === catId) ?? CATEGORIES[0];

  const [value, setValue] = useState('1');
  const [fromId, setFromId] = useState(cat.units[0].id);
  const [toId, setToId] = useState(cat.units[1].id);
  const [copied, setCopied] = useState(false);

  // When category changes, reset units to the first two of that category
  useEffect(() => {
    setFromId(cat.units[0].id);
    setToId(cat.units[1].id);
    setValue('1');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catId]);

  const num = parseFloat(value);
  const result = useMemo(() => convert(num, cat, fromId, toId), [num, cat, fromId, toId]);

  const swap = useCallback(() => {
    setFromId(toId);
    setToId(fromId);
  }, [fromId, toId]);

  const handleCopy = useCallback(async () => {
    if (!isFinite(result)) return;
    const fromLabel = cat.units.find((u) => u.id === fromId)?.label ?? fromId;
    const toLabel = cat.units.find((u) => u.id === toId)?.label ?? toId;
    const text = `${fmtNumber(num)} ${fromLabel} = ${fmtNumber(result)} ${toLabel}`;
    const ok = await safeCopyToClipboard(text);
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Copy failed — please copy manually.');
    }
  }, [result, num, cat, fromId, toId]);

  const fromLabel = cat.units.find((u) => u.id === fromId)?.label ?? fromId;
  const toLabel = cat.units.find((u) => u.id === toId)?.label ?? toId;

  return (
    <GeneratorToolShell toolFirst={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/unit-converter.webp"
          alt="Free online unit converter converting length, weight, temperature, volume, and speed units instantly"
        />
      }
      title="Unit Converter"
      seoTitle="Unit Converter"
      seoDescription="Convert units across 7 categories — length, weight, temperature, volume, area, speed, and digital storage. Live conversion using base-unit math, with special formulas for temperature."
      bareTool
      icon={Ruler}
      statusNote="100% on-device"
      tagline="Length, weight, temperature, area, volume, speed, data & time."
      inlineNav={<ToolMoreNav tools={ALL_GENERATOR_TOOLS} currentHref="/unit-converter/" family="Generators" />}
      features={[
        { icon: Ruler, title: '7 Categories', desc: 'Length, weight, temperature, volume, area, speed, and digital storage. Each category lists its common units with their exact conversion factors relative to a base unit.' },
        { icon: Zap, title: 'Live Conversion', desc: 'The result updates instantly as you type the value or change either unit. No submit button — just type and read. Use the swap button to flip from and to in one click.' },
        { icon: Thermometer, title: 'Temperature Formulas', desc: 'Temperature uses Celsius as the base with the proper offset formulas: F→C = (F−32)×5/9 and K→C = K−273.15. Offset conversions get this right where simple multipliers fail.' },
        { icon: Shield, title: '100% Private', desc: 'All conversions happen in your browser. No values are sent to a server, no signup required, and there is no daily limit.' },
      ]}
      faqs={[
        { q: 'How does the unit converter work internally?', a: 'Each category has a base unit. For most categories, every unit has a multiplier (how many base units one of that unit equals). The converter first multiplies your input by the source unit\'s multiplier to get the value in the base unit, then divides by the target unit\'s multiplier to get the answer.' },
        { q: 'Why does temperature need special handling?', a: 'Temperature scales have an offset, not just a multiplier. 0°C is not 0°F or 0 K. The converter uses Celsius as the base, with the formulas F→C = (F−32)×5/9 and K→C = K−273.15 (and the inverse) — so simple multiplier math would give wrong answers.' },
        { q: 'What conventions does the digital storage category use?', a: 'KB, MB, GB, TB, and PB are treated as binary units (1 KB = 1024 B, 1 MB = 1024² B, etc.) — the convention most users expect when they say "kilobyte".' },
        { q: 'Are the volume units US or imperial?', a: 'All non-metric volume units (gallon, quart, pint, cup, fluid ounce) are US customary. 1 US gallon = 3.785411784 L, 1 gallon = 4 quarts = 8 pints = 16 cups = 128 fluid ounces.' },
        { q: 'Are the area conversions exact?', a: 'Yes. 1 ft² = 0.09290304 m² (exactly 0.3048²), 1 acre = 4046.8564224 m², and 1 mi² = 2,589,988.110336 m² (exactly 1609.344²). The hectare is 10,000 m² exactly.' },
      ]}
      toolArea={
        <div className="space-y-4">
          {/* ── Split: converter controls ⇄ result + reference ── */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
            {/* Converter controls panel */}
            <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
              {/* Category tabs */}
              <div className="overflow-x-auto -mx-1 px-1 pb-1">
                <Tabs value={catId} onValueChange={setCatId}>
                  <TabsList className="h-auto flex-wrap">
                    {CATEGORIES.map((c) => {
                      const Icon = c.icon;
                      return (
                        <TabsTrigger key={c.id} value={c.id} className="text-[11px] gap-1.5 py-1.5">
                          <Icon className="h-3.5 w-3.5" />
                          {c.label}
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>
                </Tabs>
              </div>

              {/* From row */}
              <div className="mt-4">
                <div className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">From</div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    type="number" inputMode="decimal"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className="flex-1 text-base font-mono"
                    aria-label="Value to convert from"
                  />
                  <Select value={fromId} onValueChange={setFromId}>
                    <SelectTrigger className="sm:w-56 w-full" aria-label="From unit">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {cat.units.map((u) => (
                        <SelectItem key={u.id} value={u.id}>{u.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Swap button */}
              <div className="my-3 flex justify-center">
                <button
                  type="button"
                  onClick={swap}
                  aria-label="Swap from and to units"
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-none"
                >
                  <ArrowRightLeft className="h-4 w-4" />
                </button>
              </div>

              {/* To row */}
              <div>
                <div className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">To</div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="min-w-0 flex-1 rounded-md border border-border bg-muted/30 px-3 py-2.5 font-mono text-base break-all text-foreground">
                    {fmtNumber(result)}
                  </div>
                  <Select value={toId} onValueChange={setToId}>
                    <SelectTrigger className="sm:w-56 w-full" aria-label="To unit">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {cat.units.map((u) => (
                        <SelectItem key={u.id} value={u.id}>{u.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Right column: ink result bar + unit reference */}
            <div className="space-y-3">
              {/* ── Ink result bar (the instrument) ── */}
              <div className="flex items-stretch gap-2 overflow-hidden rounded-lg bg-foreground shadow-[0_10px_24px_-10px_rgba(0,0,0,0.55)]">
                <code className="min-w-0 flex-1 select-all break-all bg-transparent px-4 py-4 font-mono text-base font-medium text-background sm:text-lg">
                  <span className="font-bold">{fmtNumber(num)}</span> {fromLabel}
                  <span className="mx-2 opacity-60">=</span>
                  <span className="font-bold">{fmtNumber(result)}</span> {toLabel}
                </code>
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label="Copy result"
                  className="m-2 flex shrink-0 cursor-pointer items-center justify-center rounded border border-background/20 bg-background/5 p-2.5 text-background transition hover:bg-background/15 active:scale-95"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
              {copied && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1"><Check className="h-3 w-3" /> Copied to clipboard</p>}

              {/* Unit reference table */}
              <div>
                <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  {cat.label} Units
                </div>
                <div className="max-h-52 overflow-y-auto pr-1 rounded-lg border border-border bg-card">
                  <table className="w-full text-[11px]">
                    <thead className="sticky top-0 bg-muted/80 backdrop-blur">
                      <tr className="text-left text-muted-foreground">
                        <th className="px-2.5 py-1.5 font-semibold">Unit</th>
                        <th className="px-2.5 py-1.5 font-semibold">In base units (1 unit =)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cat.units.map((u) => {
                        const base = cat.multipliers
                          ? cat.multipliers[u.id]
                          : (cat.toBase ? cat.toBase(1, u.id) : null);
                        const baseUnit = cat.units[0].id;
                        const baseUnitLabel = cat.units[0].label.split(' ')[0];
                        return (
                          <tr key={u.id} className="border-t border-border/20">
                            <td className="px-2.5 py-1.5 font-medium text-foreground">{u.label}</td>
                            <td className="px-2.5 py-1.5 font-mono text-muted-foreground">
                              {base !== null && base !== undefined ? `${fmtNumber(base)} ${baseUnit === u.id ? '(base)' : baseUnitLabel}` : 'see formula'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
      howItWorks={HOW_IT_WORKS}
      useCases={USE_CASES}
      guide={guideContent}
          />
  );
}
