'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Scale, Weight, Globe, Sigma } from '@/components/shared/sprite-icons';

/**
 * Weight Calculator — W = m × g.
 *   weight (N) = mass (kg) × surface gravity g (m/s²)
 *   kgf        = weight (N) ÷ 9.80665 (standard Earth gravity)
 *   lb → kg    = lb × 0.45359237
 */

const LB_TO_KG = 0.45359237;
const G_EARTH = 9.80665;

const BODIES = [
  { key: 'earth', name: 'Earth', g: 9.80665 },
  { key: 'moon', name: 'Moon', g: 1.62 },
  { key: 'mars', name: 'Mars', g: 3.71 },
  { key: 'venus', name: 'Venus', g: 8.87 },
  { key: 'jupiter', name: 'Jupiter', g: 24.79 },
  { key: 'saturn', name: 'Saturn', g: 10.44 },
  { key: 'mercury', name: 'Mercury', g: 3.7 },
  { key: 'neptune', name: 'Neptune', g: 11.15 },
  { key: 'pluto', name: 'Pluto', g: 0.62 },
] as const;

interface Props { faqs: { q: string; a: string }[] }

function fmtNum(n: number, d = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
}

const HOW_IT_WORKS = [
  { icon: Globe, title: '1. Enter Your Mass', desc: 'Type your mass and choose kg or lb — pounds are converted to kilograms at exactly 0.45359237 kg per lb before any gravity math.' },
  { icon: Scale, title: '2. Pick a Celestial Body', desc: 'Select Earth, the Moon, or any planet from the dropdown to apply its standard surface gravity.' },
  { icon: Sigma, title: '3. Read Weight Everywhere', desc: 'See newtons and kgf for the chosen body, then compare all nine worlds in the table and live bar chart.' },
];

export default function WeightCalculatorClient({ faqs }: Props) {
  const [mass, setMass] = useState<number>(70);
  const [unit, setUnit] = useState<'kg' | 'lb'>('kg');
  const [body, setBody] = useState<string>('earth');

  const calc = useMemo(() => {
    const raw = isFinite(mass) ? mass : 0;
    const massKg = unit === 'lb' ? raw * LB_TO_KG : raw;
    const valid = massKg > 0;
    const rows = BODIES.map((b) => ({
      ...b,
      newtons: valid ? massKg * b.g : NaN,
      kgf: valid ? (massKg * b.g) / G_EARTH : NaN,
    }));
    const sel = rows.find((r) => r.key === body) ?? rows[0];
    const moon = rows.find((r) => r.key === 'moon') ?? rows[0];
    return { massKg, valid, rows, sel, moon, gravityRatio: sel.g / G_EARTH };
  }, [mass, unit, body]);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Weight Calculator"
      seoTitle="Weight Calculator"
      seoDescription="Convert mass into weight in newtons and kgf across Earth, the Moon, Mars, Jupiter and five more bodies, with a live nine-world gravity table."
      icon={Scale}
      statusNote="100% on-device"
      tagline="Your mass × the gravity of nine worlds, from Pluto to Jupiter."
      features={[
        { icon: Globe, title: '9 Worlds Side by Side', desc: 'Earth, Moon, Mars, Venus, Jupiter, Saturn, Mercury, Neptune, and Pluto with standard surface gravities from 0.62 to 24.79 m/s² — pick one or scan the full table.' },
        { icon: Weight, title: 'Newtons + kgf Together', desc: 'Get the force in newtons and the kilogram-force equivalent at the same time, so classroom answers and everyday intuition always agree.' },
        { icon: Scale, title: 'kg or lb Input', desc: 'Enter mass in kilograms or pounds — pounds convert at exactly 0.45359237 kg per lb before the gravity multiplication happens.' },
        { icon: Sigma, title: 'Live Gravity Comparison', desc: 'A bar chart rescales your weight across all nine bodies as you type — the Jupiter bar fills out while Pluto barely moves the needle.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Mass + unit */}
              <div>
                <label htmlFor="wc-mass" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Mass</label>
                <div className="grid grid-cols-[1fr_7.5rem] gap-2">
                  <NumberInput
                    id="wc-mass"
                    type="number" inputMode="decimal" step="0.1" min={0}
                    value={mass || ''}
                    onChange={(e) => setMass(e.target.value === '' ? 0 : parseFloat(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="70"
                  />
                  <Select value={unit} onValueChange={(v) => setUnit(v === 'lb' ? 'lb' : 'kg')}>
                    <SelectTrigger id="wc-unit" aria-label="Mass unit" className="h-11 w-full text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="kg">kg</SelectItem>
                      <SelectItem value="lb">lb</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Body select */}
              <div>
                <label htmlFor="wc-body" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Celestial Body</label>
                <Select value={body} onValueChange={setBody}>
                  <SelectTrigger id="wc-body" className="h-11 w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {BODIES.map((b) => (
                      <SelectItem key={b.key} value={b.key}>{b.name} — {b.g} m/s²</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Results */}
              {calc.valid ? (
                <>
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Weight on {calc.sel.name}</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtNum(calc.sel.newtons)} N</div>
                      <div className="text-[9px] text-muted-foreground/70">force of gravity</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Kilogram-force</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.sel.kgf)} kgf</div>
                      <div className="text-[9px] text-muted-foreground/70">÷ 9.80665 standard g</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Gravity vs Earth</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">×{fmtNum(calc.gravityRatio, 3)}</div>
                      <div className="text-[9px] text-muted-foreground/70">Earth = ×1.000</div>
                    </div>
                  </div>

                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    <span className="font-bold text-foreground">{unit === 'lb' ? `${fmtNum(mass, 1)} lb ≈ ${fmtNum(calc.massKg)} kg` : `${fmtNum(calc.massKg)} kg`}</span> weighs{' '}
                    <span className="font-bold text-signal">{fmtNum(calc.sel.newtons)} N</span> on {calc.sel.name} — and just{' '}
                    <span className="font-bold text-foreground">{fmtNum(calc.moon.newtons)} N</span> on the Moon, roughly one-sixth of the Earth pull.
                  </p>

                  {/* All bodies table */}
                  <div className="max-h-96 overflow-y-auto rounded-lg border border-border/40">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-[10px] uppercase tracking-wider">Body</TableHead>
                          <TableHead className="text-right text-[10px] uppercase tracking-wider">g (m/s²)</TableHead>
                          <TableHead className="text-right text-[10px] uppercase tracking-wider">Weight (N)</TableHead>
                          <TableHead className="text-right text-[10px] uppercase tracking-wider">Weight (kgf)</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {calc.rows.map((r) => (
                          <TableRow key={r.key} className={r.key === body ? 'bg-muted/50' : undefined}>
                            <TableCell className="py-2 font-semibold">{r.name}{r.key === body ? <span className="ml-1.5 text-[9px] font-bold uppercase tracking-wider text-signal">selected</span> : null}</TableCell>
                            <TableCell className="py-2 text-right font-mono tabular-nums">{r.g}</TableCell>
                            <TableCell className="py-2 text-right font-mono tabular-nums">{fmtNum(r.newtons, 1)}</TableCell>
                            <TableCell className="py-2 text-right font-mono tabular-nums">{fmtNum(r.kgf, 1)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </>
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Weight className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Enter a mass above zero to see its weight on every body.</p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — live bar chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={`Bar chart comparing the weight of ${fmtNum(calc.massKg)} kilograms across nine celestial bodies; ${calc.sel.name} is selected`}
                rows={calc.rows.map((r) => ({
                  label: r.name,
                  value: isFinite(r.newtons) ? r.newtons : 0,
                  formatted: `${fmtNum(r.newtons, 1)} N`,
                  color: r.key === body ? CHART_SIGNAL : CHART_INK,
                }))}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — bars scale to Jupiter&apos;s 24.79 m/s², the strongest gravity here, while Pluto (0.62 m/s²) barely registers. Your selected body is highlighted.
            </p>
          </div>
        </div>
      }
    />
  );
}
