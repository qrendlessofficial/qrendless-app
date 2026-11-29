'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Sliders, Palette, Gauge, Scale } from '@/components/shared/sprite-icons';

/**
 * Resistor Color Code Calculator.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * resistance = (d1 d2 [d3]) × multiplier   — 4-band: 2 digits, 5/6-band: 3 digits
 * tolerance range = resistance × (1 ± tol/100)
 * 6th band = temperature coefficient in ppm/K (Brown 100, Red 50, Orange 15, Yellow 25)
 */

interface ColorOpt {
  name: string;
  hex: string;
  desc: string;
}

// Standard 10-color digit palette: Black 0 … White 9.
const DIGIT_OPTS: ColorOpt[] = [
  { name: 'Black', hex: '#262626', desc: '0' },
  { name: 'Brown', hex: '#7c4a21', desc: '1' },
  { name: 'Red', hex: '#dc2626', desc: '2' },
  { name: 'Orange', hex: '#ea7317', desc: '3' },
  { name: 'Yellow', hex: '#facc15', desc: '4' },
  { name: 'Green', hex: '#16a34a', desc: '5' },
  { name: 'Blue', hex: '#2563eb', desc: '6' },
  { name: 'Violet', hex: '#7c3aed', desc: '7' },
  { name: 'Grey', hex: '#9ca3af', desc: '8' },
  { name: 'White', hex: '#f5f5f5', desc: '9' },
];

// Multiplier band: digit colors ×10^n plus fractional gold/silver.
const MULT_OPTS: (ColorOpt & { value: number })[] = [
  { name: 'Black', hex: '#262626', desc: '×1', value: 1 },
  { name: 'Brown', hex: '#7c4a21', desc: '×10', value: 10 },
  { name: 'Red', hex: '#dc2626', desc: '×100', value: 100 },
  { name: 'Orange', hex: '#ea7317', desc: '×1k', value: 1e3 },
  { name: 'Yellow', hex: '#facc15', desc: '×10k', value: 1e4 },
  { name: 'Green', hex: '#16a34a', desc: '×100k', value: 1e5 },
  { name: 'Blue', hex: '#2563eb', desc: '×1M', value: 1e6 },
  { name: 'Violet', hex: '#7c3aed', desc: '×10M', value: 1e7 },
  { name: 'Gold', hex: '#c8a437', desc: '×0.1', value: 0.1 },
  { name: 'Silver', hex: '#c0c7cf', desc: '×0.01', value: 0.01 },
];

// Tolerance band: Brown 1%, Red 2%, Gold 5%, Silver 10%.
const TOL_OPTS: (ColorOpt & { value: number })[] = [
  { name: 'Brown', hex: '#7c4a21', desc: '±1%', value: 1 },
  { name: 'Red', hex: '#dc2626', desc: '±2%', value: 2 },
  { name: 'Gold', hex: '#c8a437', desc: '±5%', value: 5 },
  { name: 'Silver', hex: '#c0c7cf', desc: '±10%', value: 10 },
];

// 6th band — temperature coefficient in ppm/K.
const TEMPCO_OPTS: (ColorOpt & { value: number })[] = [
  { name: 'Brown', hex: '#7c4a21', desc: '100 ppm/K', value: 100 },
  { name: 'Red', hex: '#dc2626', desc: '50 ppm/K', value: 50 },
  { name: 'Orange', hex: '#ea7317', desc: '15 ppm/K', value: 15 },
  { name: 'Yellow', hex: '#facc15', desc: '25 ppm/K', value: 25 },
];

type BandKey = 'd1' | 'd2' | 'd3' | 'mult' | 'tol' | 'tempco';

interface BandRow {
  key: BandKey;
  label: string;
  short: string;
  options: ColorOpt[];
}

function optOf(options: ColorOpt[], name: string, fallback: ColorOpt): ColorOpt {
  return options.find((o) => o.name === name) ?? fallback;
}

function trimNum(n: number): string {
  return parseFloat(n.toPrecision(6)).toString();
}

function fmtOhms(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  if (n >= 1e9) return `${trimNum(n / 1e9)} GΩ`;
  if (n >= 1e6) return `${trimNum(n / 1e6)} MΩ`;
  if (n >= 1e3) return `${trimNum(n / 1e3)} kΩ`;
  return `${trimNum(n)} Ω`;
}

const HOW_IT_WORKS = [
  { icon: Sliders, title: '1. Pick Band Count', desc: 'Choose 4, 5 or 6 bands. 4-band covers everyday ±5% parts; 5-band is the 3-digit precision style; 6-band adds a ppm/K drift rating.' },
  { icon: Palette, title: '2. Set Each Band Color', desc: 'Match the stripes on the part left to right — the swatch next to every select previews the real band color.' },
  { icon: Gauge, title: '3. Read the Resistance', desc: 'The tool multiplies the digit groups by the multiplier and reports ohms plus the guaranteed min-max tolerance range.' },
];

interface Props { faqs: { q: string; a: string }[] }

export default function ResistorCalculatorClient({ faqs }: Props) {
  const [bands, setBands] = useState<number>(4);
  const [colors, setColors] = useState<Record<BandKey, string>>({
    d1: 'Yellow',
    d2: 'Violet',
    d3: 'Brown',
    mult: 'Red',
    tol: 'Gold',
    tempco: 'Brown',
  });

  const bandRows = useMemo<BandRow[]>(() => {
    const rows: BandRow[] = [
      { key: 'd1', label: 'Band 1 — Digit', short: '1st', options: DIGIT_OPTS },
      { key: 'd2', label: 'Band 2 — Digit', short: '2nd', options: DIGIT_OPTS },
    ];
    if (bands >= 5) rows.push({ key: 'd3', label: 'Band 3 — Digit', short: '3rd', options: DIGIT_OPTS });
    rows.push({ key: 'mult', label: bands >= 5 ? 'Band 4 — Multiplier' : 'Band 3 — Multiplier', short: '×', options: MULT_OPTS });
    rows.push({ key: 'tol', label: bands >= 5 ? 'Band 5 — Tolerance' : 'Band 4 — Tolerance', short: '±', options: TOL_OPTS });
    if (bands === 6) rows.push({ key: 'tempco', label: 'Band 6 — Temp Coeff', short: 'ppm', options: TEMPCO_OPTS });
    return rows;
  }, [bands]);

  const calc = useMemo(() => {
    const d1 = optOf(DIGIT_OPTS, colors.d1, DIGIT_OPTS[4]);
    const d2 = optOf(DIGIT_OPTS, colors.d2, DIGIT_OPTS[6]);
    const d3 = optOf(DIGIT_OPTS, colors.d3, DIGIT_OPTS[1]);
    const mult = MULT_OPTS.find((o) => o.name === colors.mult) ?? MULT_OPTS[2];
    const tol = TOL_OPTS.find((o) => o.name === colors.tol) ?? TOL_OPTS[2];
    const tempco = TEMPCO_OPTS.find((o) => o.name === colors.tempco) ?? TEMPCO_OPTS[0];

    const digits = bands >= 5 ? `${d1.desc}${d2.desc}${d3.desc}` : `${d1.desc}${d2.desc}`;
    const base = Number(digits);
    const resistance = base * mult.value;
    const min = resistance * (1 - tol.value / 100);
    const max = resistance * (1 + tol.value / 100);
    return {
      d1, d2, d3, mult, tol, tempco,
      digits, base, resistance, min, max,
      tempcoLabel: bands === 6 ? `${tempco.value} ppm/K` : null,
    };
  }, [colors, bands]);

  const setBand = (key: BandKey, name: string) => setColors((c) => ({ ...c, [key]: name }));

  const hexFor = (row: BandRow): string => {
    switch (row.key) {
      case 'd1': return calc.d1.hex;
      case 'd2': return calc.d2.hex;
      case 'd3': return calc.d3.hex;
      case 'mult': return calc.mult.hex;
      case 'tol': return calc.tol.hex;
      case 'tempco': return calc.tempco.hex;
    }
  };

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Resistor Color Code Calculator"
      seoTitle="Resistor Color Code Calculator"
      seoDescription="Decode 4, 5 and 6-band resistor color codes into resistance with tolerance range, multiplier and temperature coefficient — bands rendered as real color swatches."
      icon={Sliders}
      statusNote="100% on-device"
      tagline="Turn colored stripes into ohms, tolerance range and ppm/K drift."
      features={[
        { icon: Sliders, title: '4, 5 and 6-Band Codes', desc: 'Switch band count freely: 2-digit (4-band), 3-digit precision (5-band), or precision plus a temperature-coefficient band in ppm/K (6-band).' },
        { icon: Palette, title: 'Real Color Swatches', desc: 'Every band select shows the actual paint color — black through white plus metallic gold and silver — so you can match stripes against the screen.' },
        { icon: Gauge, title: 'Full Value Breakdown', desc: 'See the digit groups, the ×multiplier, the base value and the final ohms, kilohms or megohms figure with six significant digits.' },
        { icon: Scale, title: 'Guaranteed Range', desc: 'Tolerance gold ±5%, silver ±10%, brown ±1%, red ±2% is applied to show the min-max resistance the part is allowed to ship with.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Band count */}
              <div>
                <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Band Count</label>
                <div className="grid grid-cols-3 gap-2">
                  {[4, 5, 6].map((n) => (
                    <Button
                      key={n} type="button"
                      variant={bands === n ? 'default' : 'secondary'}
                      className="h-11 text-sm font-semibold"
                      onClick={() => setBands(n)}
                    >{n} Bands</Button>
                  ))}
                </div>
              </div>

              {/* Per-band color selects */}
              <div className="space-y-2.5">
                {bandRows.map((row) => {
                  const selected = optOf(row.options, colors[row.key], row.options[0]);
                  return (
                    <div key={row.key}>
                      <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">{row.label}</label>
                      <div className="flex items-center gap-2">
                        <span
                          className="h-8 w-8 shrink-0 rounded-full border border-border shadow-inner"
                          style={{ backgroundColor: selected.hex }}
                          aria-hidden="true"
                        />
                        <Select value={colors[row.key]} onValueChange={(v) => setBand(row.key, v)}>
                          <SelectTrigger className="h-11 w-full text-sm" aria-label={row.label}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="max-h-72">
                            {row.options.map((o) => (
                              <SelectItem key={o.name} value={o.name} className="text-sm">
                                <span className="inline-flex items-center gap-2">
                                  <span className="h-3.5 w-3.5 rounded-full border border-border inline-block" style={{ backgroundColor: o.hex }} aria-hidden="true" />
                                  <span className="font-semibold">{o.name}</span>
                                  <span className="font-mono text-[11px] text-muted-foreground">{o.desc}</span>
                                </span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Big resistance result */}
              <div className="rounded-lg border border-border/40 bg-muted/30 px-4 py-4">
                <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Resistance</div>
                <div className="mt-1 break-all text-2xl sm:text-3xl font-bold text-signal tabular-nums">{fmtOhms(calc.resistance)}</div>
                <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                  {calc.digits} × {trimNum(calc.mult.value)} = {fmtOhms(calc.resistance)}
                </div>
              </div>

              {/* Stat cards */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Tolerance</div>
                  <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">±{calc.tol.value}%</div>
                  <div className="text-[9px] text-muted-foreground/70">{calc.tol.name} band</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Min</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtOhms(calc.min)}</div>
                  <div className="text-[9px] text-muted-foreground/70">worst case</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Max</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtOhms(calc.max)}</div>
                  <div className="text-[9px] text-muted-foreground/70">worst case</div>
                </div>
              </div>

              {/* Summary note */}
              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                <span className="font-bold text-foreground">{calc.d1.name} · {calc.d2.name}{bands >= 5 ? ` · ${calc.d3.name}` : ''} · {calc.mult.name} · {calc.tol.name}</span>{' '}
                → digits <span className="font-bold text-foreground">{calc.digits}</span>, multiplier <span className="font-bold text-signal">{calc.mult.desc}</span> — a{' '}
                <span className="font-bold text-signal">{fmtOhms(calc.resistance)}</span> resistor, ±{calc.tol.value}% acceptable between{' '}
                <span className="font-bold text-foreground">{fmtOhms(calc.min)}</span> and <span className="font-bold text-foreground">{fmtOhms(calc.max)}</span>.
                {calc.tempcoLabel ? <> Value drifts up to <span className="font-bold text-foreground">{calc.tempcoLabel}</span> with temperature.</> : null}
              </p>
            </div>
          </div>

          {/* RIGHT — band visual + tolerance range card */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Band Visual</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {/* Resistor body with live band circles */}
              <div className="flex items-center justify-center gap-2 sm:gap-3 py-6" aria-hidden="true">
                <div className="h-0.5 w-6 sm:w-12 rounded-full bg-muted-foreground/40" />
                <div className="flex items-center justify-center gap-2 sm:gap-3 rounded-2xl border border-border bg-muted/40 px-4 sm:px-6 py-6 shadow-inner">
                  {bandRows.map((row) => (
                    <div key={row.key} className="flex flex-col items-center gap-2">
                      <span
                        className="h-9 w-9 sm:h-11 sm:w-11 rounded-full border border-border shadow-md"
                        style={{ backgroundColor: hexFor(row) }}
                      />
                      <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">{row.short}</span>
                    </div>
                  ))}
                </div>
                <div className="h-0.5 w-6 sm:w-12 rounded-full bg-muted-foreground/40" />
              </div>

              {/* Tolerance range card */}
              <div className="rounded-lg border border-border/40 bg-muted/30 px-4 py-4">
                <div className="font-mono text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Tolerance Range (±{calc.tol.value}%)</div>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  <div className="rounded-md border border-border/40 bg-card px-3 py-2.5">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Minimum</div>
                    <div className="mt-0.5 break-all text-sm sm:text-base font-bold tabular-nums text-foreground">{fmtOhms(calc.min)}</div>
                  </div>
                  <div className="rounded-md border border-border/40 bg-card px-3 py-2.5">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Maximum</div>
                    <div className="mt-0.5 break-all text-sm sm:text-base font-bold tabular-nums text-signal">{fmtOhms(calc.max)}</div>
                  </div>
                </div>
                {/* min — nominal — max strip */}
                <div className="mt-3" aria-hidden="true">
                  <div className="relative h-2 rounded-full" style={{ backgroundColor: 'color-mix(in oklab, var(--muted-foreground) 14%, transparent)' }}>
                    <div className="absolute inset-y-0 rounded-full bg-signal/25" style={{ left: '0%', right: '0%' }} />
                    <div
                      className="absolute inset-y-[-3px] w-1 rounded-full bg-foreground"
                      style={{ left: '50%', transform: 'translateX(-50%)' }}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between font-mono text-[9px] text-muted-foreground/70">
                    <span>min</span>
                    <span className="font-bold text-foreground">nominal {fmtOhms(calc.resistance)}</span>
                    <span>max</span>
                  </div>
                </div>
              </div>

              {calc.tempcoLabel ? (
                <div className="mt-3 rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] text-muted-foreground">
                  <span className="font-bold text-foreground">Temperature coefficient:</span>{' '}
                  <span className="font-mono font-bold text-signal">{calc.tempcoLabel}</span> ({calc.tempco.name} band) — resistance changes at most{' '}
                  {calc.tempco.value} parts per million per kelvin above the reference temperature.
                </div>
              ) : (
                <div className="mt-3 rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] text-muted-foreground">
                  <span className="font-bold text-foreground">6-band tip:</span> switch to 6 bands to add the temperature-coefficient stripe (Brown 100, Red 50, Orange 15, Yellow 25 ppm/K).
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — every swatch is the real palette color, and the range card shows the spread the tolerance band guarantees.
            </p>
          </div>
        </div>
      }
    />
  );
}
