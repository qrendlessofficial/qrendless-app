'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Shapes, Ruler, Sigma, Scale } from '@/components/shared/sprite-icons';

/**
 * Triangle Calculator — pure JS trigonometry, no libraries.
 *
 * SSS (3 sides): Law of Cosines per angle — cos A = (b²+c²−a²)/2bc;
 *                area by Heron: s = (a+b+c)/2, K = √(s(s−a)(s−b)(s−c)).
 * SAS (2 sides + included angle): c² = a²+b²−2ab·cos C; K = ½ab·sin C;
 *                remaining angles via Law of Cosines.
 * AAS (2 angles + side): C = 180° − A − B; Law of Sines a/sin A = b/sin B = c/sin C;
 *                K = ½ab·sin C.
 *
 * Guards: strict triangle inequality (a+b > c for every pairing); angles in
 * (0°, 180°); AAS requires A + B < 180°. Type chip: equilateral/isosceles/
 * scalene × acute/right/obtuse (right detection tolerance 10⁻⁶°).
 *
 * Scale drawing: A(0,0), B(c,0), C placed at x = (b²−a²+c²)/2c,
 * y = √(b²−x²) — derived from CA = b and CB = a — then fitted into the
 * SVG viewBox with aspect ratio preserved.
 */

const LABEL = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

const RAD2DEG = 180 / Math.PI;
const DEG2RAD = Math.PI / 180;

/** Law-of-Cosines angle in degrees, clamped to the valid arccos range. */
function acosDeg(cos: number): number {
  return Math.acos(Math.min(1, Math.max(-1, cos))) * RAD2DEG;
}

/** Parse a decimal input; blank or malformed → NaN. */
function parseNum(s: string): number {
  if (s.trim() === '') return NaN;
  return Number(s);
}

function fmtNum(n: number, dp = 3): string {
  if (isNaN(n) || !isFinite(n)) return '—';
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: dp }).format(n);
}

/** Vertices + outward label anchors for the scale drawing (SVG coordinate space). */
function layoutTriangle(a: number, b: number, c: number) {
  const W = 320;
  const H = 250;
  const PAD = 36;
  // Vertex coordinates: A(0,0), B(c,0), C from CA = b and CB = a.
  const cx = (b * b - a * a + c * c) / (2 * c);
  const cy = Math.sqrt(Math.max(0, b * b - cx * cx));
  const width = Math.max(c, cx);
  const scale = Math.min((W - 2 * PAD) / Math.max(width, 1e-9), (H - 2 * PAD) / Math.max(cy, 1e-9));
  const offX = (W - width * scale) / 2;
  const offY = (H - cy * scale) / 2;
  const tx = (x: number) => offX + x * scale;
  const ty = (y: number) => offY + (cy - y) * scale;
  const pA = { x: tx(0), y: ty(0) };
  const pB = { x: tx(c), y: ty(0) };
  const pC = { x: tx(cx), y: ty(cy) };
  const g = { x: (pA.x + pB.x + pC.x) / 3, y: (pA.y + pB.y + pC.y) / 3 };
  const outward = (p: { x: number; y: number }) => ({
    x: p.x + (p.x - g.x) * 0.26,
    y: p.y + (p.y - g.y) * 0.26,
  });
  return { pA, pB, pC, lA: outward(pA), lB: outward(pB), lC: outward(pC) };
}

type Solved = {
  a: number;
  b: number;
  c: number;
  A: number;
  B: number;
  C: number;
  area: number;
  perimeter: number;
  typeLabel: string;
  steps: string[];
  svg: ReturnType<typeof layoutTriangle>;
};

type Result = { ok: true; solved: Solved } | { ok: false; reason: string };

export default function TriangleCalculatorClient({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [mode, setMode] = useState<'sss' | 'sas' | 'aas'>('sss');
  const [sssA, setSssA] = useState('5');
  const [sssB, setSssB] = useState('6');
  const [sssC, setSssC] = useState('7');
  const [sasA, setSasA] = useState('5');
  const [sasB, setSasB] = useState('6');
  const [sasC, setSasC] = useState('60');
  const [aasA, setAasA] = useState('50');
  const [aasB, setAasB] = useState('60');
  const [aasSide, setAasSide] = useState('5');

  const result = useMemo<Result>(() => {
    let solved: Solved | null = null;

    if (mode === 'sss') {
      const a = parseNum(sssA);
      const b = parseNum(sssB);
      const c = parseNum(sssC);
      if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(c)) {
        return { ok: false, reason: 'All three sides must be valid numbers.' };
      }
      if (a <= 0 || b <= 0 || c <= 0) {
        return { ok: false, reason: 'Side lengths must be greater than 0.' };
      }
      if (a + b <= c || a + c <= b || b + c <= a) {
        return { ok: false, reason: `Invalid triangle — the two shorter sides (${fmtNum(Math.min(a + b, a + c, b + c), 2)}) must add to strictly more than the longest side.` };
      }
      const A = acosDeg((b * b + c * c - a * a) / (2 * b * c));
      const B = acosDeg((a * a + c * c - b * b) / (2 * a * c));
      const C = 180 - A - B;
      const s = (a + b + c) / 2;
      const area = Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)));
      solved = {
        a, b, c, A, B, C,
        area,
        perimeter: a + b + c,
        typeLabel: '',
        steps: [
          `Law of Cosines: cos A = (b² + c² − a²)/2bc = ${fmtNum((b * b + c * c - a * a) / (2 * b * c), 4)} → A = ${A.toFixed(2)}°`,
          `cos B = (a² + c² − b²)/2ac → B = ${B.toFixed(2)}°, C = 180° − A − B = ${C.toFixed(2)}°`,
          `Heron: s = (a+b+c)/2 = ${fmtNum(s, 2)}, area = √(s(s−a)(s−b)(s−c)) = ${fmtNum(area)}`,
        ],
        svg: layoutTriangle(a, b, c),
      };
    } else if (mode === 'sas') {
      const a = parseNum(sasA);
      const b = parseNum(sasB);
      const Cang = parseNum(sasC);
      if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(Cang)) {
        return { ok: false, reason: 'Both sides and the included angle must be valid numbers.' };
      }
      if (a <= 0 || b <= 0) {
        return { ok: false, reason: 'Side lengths must be greater than 0.' };
      }
      if (Cang <= 0 || Cang >= 180) {
        return { ok: false, reason: 'The included angle must be strictly between 0° and 180°.' };
      }
      const c2 = a * a + b * b - 2 * a * b * Math.cos(Cang * DEG2RAD);
      const c = Math.sqrt(c2);
      const area = 0.5 * a * b * Math.sin(Cang * DEG2RAD);
      const A = acosDeg((b * b + c * c - a * a) / (2 * b * c));
      const B = 180 - Cang - A;
      solved = {
        a, b, c, A, B, C: Cang,
        area,
        perimeter: a + b + c,
        typeLabel: '',
        steps: [
          `Law of Cosines: c² = a² + b² − 2ab·cos C = ${fmtNum(c2, 4)} → c = ${fmtNum(c, 4)}`,
          `Area = ½·a·b·sin C = ½·${fmtNum(a, 2)}·${fmtNum(b, 2)}·sin ${fmtNum(Cang, 2)}° = ${fmtNum(area)}`,
          `cos A = (b² + c² − a²)/2bc → A = ${A.toFixed(2)}°, B = 180° − C − A = ${B.toFixed(2)}°`,
        ],
        svg: layoutTriangle(a, b, c),
      };
    } else {
      const Aang = parseNum(aasA);
      const Bang = parseNum(aasB);
      const a = parseNum(aasSide);
      if (Number.isNaN(Aang) || Number.isNaN(Bang) || Number.isNaN(a)) {
        return { ok: false, reason: 'Both angles and side a must be valid numbers.' };
      }
      if (Aang <= 0 || Bang <= 0 || Aang + Bang >= 180) {
        return { ok: false, reason: 'Angles must be positive and sum to strictly less than 180° — the third angle is what remains.' };
      }
      if (a <= 0) {
        return { ok: false, reason: 'Side a must be greater than 0.' };
      }
      const Cang = 180 - Aang - Bang;
      const ratio = a / Math.sin(Aang * DEG2RAD);
      const b = ratio * Math.sin(Bang * DEG2RAD);
      const c = ratio * Math.sin(Cang * DEG2RAD);
      const area = 0.5 * a * b * Math.sin(Cang * DEG2RAD);
      solved = {
        a, b, c, A: Aang, B: Bang, C: Cang,
        area,
        perimeter: a + b + c,
        typeLabel: '',
        steps: [
          `C = 180° − ${fmtNum(Aang, 2)}° − ${fmtNum(Bang, 2)}° = ${Cang.toFixed(2)}°`,
          `Law of Sines: a/sin A = ${fmtNum(ratio, 4)} → b = ${fmtNum(b, 4)}, c = ${fmtNum(c, 4)}`,
          `Area = ½·a·b·sin C = ${fmtNum(area)}`,
        ],
        svg: layoutTriangle(a, b, c),
      };
    }

    // Type chip: side classes, then angle class.
    const tol = 1e-6 * Math.max(solved.a, solved.b, solved.c, 1);
    const eqAB = Math.abs(solved.a - solved.b) < tol;
    const eqBC = Math.abs(solved.b - solved.c) < tol;
    const eqCA = Math.abs(solved.c - solved.a) < tol;
    const sideType = eqAB && eqBC ? 'Equilateral' : eqAB || eqBC || eqCA ? 'Isosceles' : 'Scalene';
    const maxAngle = Math.max(solved.A, solved.B, solved.C);
    const angleType = Math.abs(maxAngle - 90) < 1e-6 ? 'Right' : maxAngle > 90 ? 'Obtuse' : 'Acute';
    solved.typeLabel = `${sideType} · ${angleType}`;
    return { ok: true, solved };
  }, [mode, sssA, sssB, sssC, sasA, sasB, sasC, aasA, aasB, aasSide]);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Triangle Calculator"
      seoTitle="Triangle Calculator"
      seoDescription="Solve any triangle from SSS, SAS, or AAS inputs: every side and angle, area, perimeter, type chip, and a to-scale SVG drawing. 100% in-browser."
      icon={Shapes}
      statusNote="100% on-device"
      tagline="Every side, angle, area, and perimeter — plus a drawing that proves the shape."
      features={[
        { icon: Shapes, title: 'Three Solve Modes', desc: 'Three sides (SSS), two sides plus the included angle (SAS), or two angles plus a side (AAS) — the three unambiguous triangle specifications.' },
        { icon: Ruler, title: 'To-Scale SVG Drawing', desc: 'The triangle is plotted from your solved geometry — A and B on the baseline, C from its Law-of-Cosines coordinates — so you can eyeball the true shape.' },
        { icon: Sigma, title: 'Full Working Shown', desc: 'Law of Cosines and Law of Sines substitutions with your numbers, Heron\'s square root, and ½ab·sin C — every step traceable.' },
        { icon: Scale, title: 'Type Detection Chip', desc: 'Equilateral / isosceles / scalene and acute / right / obtuse detected automatically — 5-6-7 comes out Scalene · Acute, 3-4-5 as Scalene · Right.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Shapes, title: '1. Pick What You Know', desc: 'SSS for three measured sides, SAS for two sides and the angle between them, AAS for two angles and any side.' },
        { icon: Sigma, title: '2. Enter the Values', desc: 'Sides in any units (all the same), angles in degrees. Defaults 5-6-7 solve immediately.' },
        { icon: Ruler, title: '3. Read Sides, Angles, Area', desc: 'All six measures, area, perimeter, the type chip, and the scale drawing update live as you type.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div>
                <label htmlFor="tri-mode" className={LABEL}>Solve Mode</label>
                <Select value={mode} onValueChange={(v) => setMode(v as 'sss' | 'sas' | 'aas')}>
                  <SelectTrigger id="tri-mode" className="h-11 w-full text-sm" aria-label="Triangle solve mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sss">3 sides (SSS)</SelectItem>
                    <SelectItem value="sas">2 sides + included angle (SAS)</SelectItem>
                    <SelectItem value="aas">2 angles + side (AAS)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {mode === 'sss' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="tri-sss-a" className={LABEL}>Side a</label>
                    <NumberInput id="tri-sss-a" type="number" inputMode="decimal" step="0.01" min={0} value={sssA} onChange={(e) => setSssA(e.target.value)} className="h-11 text-sm" placeholder="5" />
                  </div>
                  <div>
                    <label htmlFor="tri-sss-b" className={LABEL}>Side b</label>
                    <NumberInput id="tri-sss-b" type="number" inputMode="decimal" step="0.01" min={0} value={sssB} onChange={(e) => setSssB(e.target.value)} className="h-11 text-sm" placeholder="6" />
                  </div>
                  <div>
                    <label htmlFor="tri-sss-c" className={LABEL}>Side c</label>
                    <NumberInput id="tri-sss-c" type="number" inputMode="decimal" step="0.01" min={0} value={sssC} onChange={(e) => setSssC(e.target.value)} className="h-11 text-sm" placeholder="7" />
                  </div>
                </div>
              )}

              {mode === 'sas' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="tri-sas-a" className={LABEL}>Side a</label>
                    <NumberInput id="tri-sas-a" type="number" inputMode="decimal" step="0.01" min={0} value={sasA} onChange={(e) => setSasA(e.target.value)} className="h-11 text-sm" placeholder="5" />
                  </div>
                  <div>
                    <label htmlFor="tri-sas-b" className={LABEL}>Side b</label>
                    <NumberInput id="tri-sas-b" type="number" inputMode="decimal" step="0.01" min={0} value={sasB} onChange={(e) => setSasB(e.target.value)} className="h-11 text-sm" placeholder="6" />
                  </div>
                  <div>
                    <label htmlFor="tri-sas-c" className={LABEL}>Angle C (° included)</label>
                    <NumberInput id="tri-sas-c" type="number" inputMode="decimal" step="0.1" min={0} max={180} value={sasC} onChange={(e) => setSasC(e.target.value)} className="h-11 text-sm" placeholder="60" />
                  </div>
                </div>
              )}

              {mode === 'aas' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="tri-aas-a" className={LABEL}>Angle A (°)</label>
                    <NumberInput id="tri-aas-a" type="number" inputMode="decimal" step="0.1" min={0} max={180} value={aasA} onChange={(e) => setAasA(e.target.value)} className="h-11 text-sm" placeholder="50" />
                  </div>
                  <div>
                    <label htmlFor="tri-aas-b" className={LABEL}>Angle B (°)</label>
                    <NumberInput id="tri-aas-b" type="number" inputMode="decimal" step="0.1" min={0} max={180} value={aasB} onChange={(e) => setAasB(e.target.value)} className="h-11 text-sm" placeholder="60" />
                  </div>
                  <div>
                    <label htmlFor="tri-aas-side" className={LABEL}>Side a (opposite A)</label>
                    <NumberInput id="tri-aas-side" type="number" inputMode="decimal" step="0.01" min={0} value={aasSide} onChange={(e) => setAasSide(e.target.value)} className="h-11 text-sm" placeholder="5" />
                  </div>
                </div>
              )}

              {!result.ok && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">{result.reason}</p>
                </div>
              )}

              {result.ok && (
                <>
                  {/* Type chip */}
                  <div className="flex items-center justify-center border-t border-border pt-4">
                    <span className="rounded-full bg-primary/10 px-4 py-1.5 font-mono text-xs font-bold tracking-wide text-primary">
                      {result.solved.typeLabel}
                    </span>
                  </div>

                  {/* Six measures */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { label: 'Side a', value: fmtNum(result.solved.a) },
                      { label: 'Side b', value: fmtNum(result.solved.b) },
                      { label: 'Side c', value: fmtNum(result.solved.c) },
                      { label: 'Angle A', value: `${result.solved.A.toFixed(2)}°` },
                      { label: 'Angle B', value: `${result.solved.B.toFixed(2)}°` },
                      { label: 'Angle C', value: `${result.solved.C.toFixed(2)}°` },
                    ].map((s) => (
                      <div key={s.label} className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3 text-center">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">{s.label}</div>
                        <div className="mt-0.5 font-mono text-[15px] font-bold text-foreground tabular-nums sm:text-lg">{s.value}</div>
                      </div>
                    ))}
                  </div>

                  {/* Area + perimeter */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-3 text-center">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Area</div>
                      <div className="mt-0.5 font-mono text-[15px] font-bold text-signal tabular-nums sm:text-lg">{fmtNum(result.solved.area)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3 text-center">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Perimeter</div>
                      <div className="mt-0.5 font-mono text-[15px] font-bold text-foreground tabular-nums sm:text-lg">{fmtNum(result.solved.perimeter)}</div>
                    </div>
                  </div>

                  {/* Working steps */}
                  <div className="rounded-lg border border-border/40 bg-muted/30 p-3.5 font-mono text-[11px] leading-relaxed text-muted-foreground sm:text-[12px]">
                    {result.solved.steps.map((line, i) => (
                      <div key={i} className={i > 0 ? 'mt-1' : ''}>
                        <span className="font-bold text-foreground">{line}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — scale drawing */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Scale Drawing</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {result.ok ? (
                <svg
                  viewBox="0 0 320 250"
                  className="h-auto w-full"
                  role="img"
                  aria-label={`Triangle drawn to scale: sides ${fmtNum(result.solved.a)}, ${fmtNum(result.solved.b)}, ${fmtNum(result.solved.c)}; angles ${result.solved.A.toFixed(1)}, ${result.solved.B.toFixed(1)}, ${result.solved.C.toFixed(1)} degrees`}
                >
                  <polygon
                    points={`${result.solved.svg.pA.x},${result.solved.svg.pA.y} ${result.solved.svg.pB.x},${result.solved.svg.pB.y} ${result.solved.svg.pC.x},${result.solved.svg.pC.y}`}
                    fill="var(--signal)"
                    fillOpacity="0.12"
                    stroke="var(--signal)"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  {[result.solved.svg.pA, result.solved.svg.pB, result.solved.svg.pC].map((p, i) => (
                    <circle key={i} cx={p.x} cy={p.y} r="3.5" fill="var(--foreground)" />
                  ))}
                  <text x={result.solved.svg.lA.x} y={result.solved.svg.lA.y} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--foreground)" style={{ fontFamily: 'var(--font-mono)' }}>
                    A · {result.solved.A.toFixed(1)}°
                  </text>
                  <text x={result.solved.svg.lB.x} y={result.solved.svg.lB.y} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--foreground)" style={{ fontFamily: 'var(--font-mono)' }}>
                    B · {result.solved.B.toFixed(1)}°
                  </text>
                  <text x={result.solved.svg.lC.x} y={result.solved.svg.lC.y - 6} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--foreground)" style={{ fontFamily: 'var(--font-mono)' }}>
                    C · {result.solved.C.toFixed(1)}°
                  </text>
                </svg>
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Shapes className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" />
                  <p className="text-sm text-muted-foreground">Enter valid measurements to draw the triangle to scale.</p>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — vertices are placed from the solved geometry (A and B on the baseline, C by its Law-of-Cosines coordinates), so the drawing is true to scale.
            </p>
          </div>
        </div>
      }
    />
  );
}
