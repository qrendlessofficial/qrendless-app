'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Ruler, Weight, Thermometer, Beaker, Square, Gauge, HardDrive, ArrowRightLeft, Shield, Zap, Copy, Check,
} from 'lucide-react';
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
          src="/images/calculator-tools/unit-converter.png"
          alt="Free online unit converter converting length, weight, temperature, volume, and speed units instantly"
        />
      }
      title="Unit Converter"
      seoTitle="Unit Converter"
      seoDescription="Convert units across 7 categories — length, weight, temperature, volume, area, speed, and digital storage. Live conversion using base-unit math, with special formulas for temperature."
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
        <div className="space-y-5">
          {/* Category tabs */}
          <div className="overflow-x-auto -mx-1 px-1">
            <Tabs value={catId} onValueChange={setCatId}>
              <TabsList className="w-max h-auto flex-wrap">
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

          {/* From / To rows */}
          <div className="space-y-3">
            {/* From row */}
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">From</label>
              <div className="flex flex-col sm:flex-row gap-2">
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
            <div className="flex justify-center">
              <Button
                onClick={swap}
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-full"
                aria-label="Swap from and to units"
              >
                <ArrowRightLeft className="h-4 w-4" />
              </Button>
            </div>

            {/* To row */}
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">To</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1 min-w-0 rounded-md border border-border/60 bg-muted/30 px-3 py-2.5 font-mono text-base break-all">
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

            {/* Summary line */}
            <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-2.5">
              <div className="text-[10px] text-muted-foreground mb-0.5 uppercase tracking-wider">Result</div>
              <p className="text-xs sm:text-sm text-foreground font-mono break-words">
                <span className="font-bold">{fmtNumber(num)}</span> {fromLabel}
                <span className="text-muted-foreground mx-2">=</span>
                <span className="font-bold">{fmtNumber(result)}</span> {toLabel}
              </p>
            </div>

            <Button onClick={handleCopy} variant="default" className="w-full h-11 font-semibold">
              {copied ? <Check className="h-4 w-4 mr-2 text-emerald-400" /> : <Copy className="h-4 w-4 mr-2" />}
              {copied ? 'Copied!' : 'Copy result'}
            </Button>
            {copied && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1"><Check className="h-3 w-3" /> Copied to clipboard</p>}
          </div>

          {/* Unit reference table */}
          <div className="border-t border-border/40 pt-4">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              {cat.label} Units
            </div>
            <div className="max-h-72 overflow-y-auto pr-1 rounded-lg border border-border/40 bg-muted/10">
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
      }
    />
  );
}
