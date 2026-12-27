'use client';

import { useMemo, useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED } from '@/components/shared/ToolCharts';
import { SplitSquareHorizontal, Scale, Equal, Calculator } from '@/components/shared/sprite-icons';

/**
 * Ratio Calculator — two modes, 100% pure JS:
 *  1. Solve proportion A:B = C:D for the selected unknown via cross-multiplication
 *     (A×D = B×C): D = B×C÷A, C = A×D÷B, B = A×D÷C, A = B×C÷D (divisor guarded ≠ 0).
 *  2. Simplify a pair by the GCD (Euclid): 16:24 → both ÷ 8 → 2:3, plus decimal
 *     and 1:x forms. Decimal inputs are scaled to integers first (1.5:2.5 → 15:25 → 3:5).
 */

type Unknown = 'a' | 'b' | 'c' | 'd';

interface Props { faqs: { q: string; a: string }[] }

function trimNum(n: number): string {
  if (!isFinite(n)) return '—';
  const r = Number(n.toPrecision(12));
  return String(r === 0 ? 0 : r);
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b > 0) { const t = a % b; a = b; b = t; }
  return a;
}

function countDecimals(s: string): number {
  const i = s.indexOf('.');
  return i === -1 ? 0 : s.length - i - 1;
}

type SolveResult =
  | 'empty'
  | 'invalid'
  | { value: number; full: { a: number; b: number; c: number; d: number }; line: string; k: number | null };

function solveProportion(v: { a: number; b: number; c: number; d: number }, u: Unknown): SolveResult {
  const need: Unknown[] = u === 'd' ? ['a', 'b', 'c'] : u === 'c' ? ['a', 'b', 'd'] : u === 'b' ? ['a', 'c', 'd'] : ['b', 'c', 'd'];
  for (const k of need) if (!isFinite(v[k])) return 'empty';
  let value: number;
  if (u === 'd') { if (v.a === 0) return 'invalid'; value = (v.b * v.c) / v.a; }
  else if (u === 'c') { if (v.b === 0) return 'invalid'; value = (v.a * v.d) / v.b; }
  else if (u === 'b') { if (v.c === 0) return 'invalid'; value = (v.a * v.d) / v.c; }
  else { if (v.d === 0) return 'invalid'; value = (v.b * v.c) / v.d; }
  if (!isFinite(value)) return 'invalid';
  const full = { ...v };
  full[u] = value;
  const line = `${trimNum(full.a)}:${trimNum(full.b)} = ${trimNum(full.c)}:${trimNum(full.d)}`;
  const k = full.a !== 0 ? full.c / full.a : null;
  return { value, full, line, k };
}

const FORMULA: Record<Unknown, string> = { d: 'D = B×C ÷ A', c: 'C = A×D ÷ B', b: 'B = A×D ÷ C', a: 'A = B×C ÷ D' };

const FEATURES = [
  { icon: SplitSquareHorizontal, title: 'Solve Any Missing Term', desc: 'Tap A, B, C, or D to mark the unknown and the calculator cross-multiplies the other three: D = B×C÷A, C = A×D÷B, B = A×D÷C, or A = B×C÷D.' },
  { icon: Scale, title: 'Simplify to Lowest Terms', desc: 'Enter any pair like 16:24 and get 2:3 via the greatest common divisor, plus the decimal form (0.666667) and the 1:x form — decimal inputs are auto-scaled to integers first.' },
  { icon: Equal, title: 'Cross-Product Check', desc: 'Every solve shows A×D and B×C side by side so you can confirm the two products match, along with the scale factor C÷A that links the two ratios.' },
  { icon: Calculator, title: 'Live Ratio Bars', desc: 'A four-bar chart scales all terms to one axis; matching bar lengths for the left and right pairs visually confirm the proportion is exact.' },
];

const HOW_IT_WORKS = [
  { icon: SplitSquareHorizontal, title: '1. Pick the Unknown', desc: 'Tap A, B, C, or D to mark the missing term. Its field clears to "?" and the previous answer is parked back into the field you just removed.' },
  { icon: Scale, title: '2. Fill the Three Known Terms', desc: 'Type your values — decimals allowed. The moment all three are valid the answer appears; there is no button to press.' },
  { icon: Equal, title: '3. Read or Simplify', desc: 'See the solved value and the full statement (2:3 = 6:9), or switch to Simplify mode to reduce any ratio to lowest terms with the GCD.' },
];

export default function RatioCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<'solve' | 'simplify'>('solve');
  const [unknown, setUnknown] = useState<Unknown>('d');
  const [vals, setVals] = useState({ a: '2', b: '3', c: '6', d: '' });
  const [simpA, setSimpA] = useState('16');
  const [simpB, setSimpB] = useState('24');

  const solve = useMemo(() => {
    const v = { a: parseFloat(vals.a), b: parseFloat(vals.b), c: parseFloat(vals.c), d: parseFloat(vals.d) };
    return solveProportion(v, unknown);
  }, [vals, unknown]);

  const simp = useMemo(() => {
    const sa = simpA.trim();
    const sb = simpB.trim();
    if (!sa || !sb) return null;
    const fa = parseFloat(sa);
    const fb = parseFloat(sb);
    if (!isFinite(fa) || !isFinite(fb)) return null;
    const dec = Math.max(countDecimals(sa), countDecimals(sb));
    const scale = Math.pow(10, Math.min(dec, 9));
    const ia = Math.round(fa * scale);
    const ib = Math.round(fb * scale);
    if (ia === 0 && ib === 0) return 'invalid' as const;
    const g = gcd(ia, ib);
    if (g === 0) return 'invalid' as const;
    const simA = ia / g;
    const simB = ib / g;
    return {
      ia,
      ib,
      g,
      simA,
      simB,
      decimal: simB !== 0 ? Number((simA / simB).toPrecision(6)) : null,
      oneToX: simA !== 0 ? Number((simB / simA).toPrecision(6)) : null,
      line: `${trimNum(fa)}:${trimNum(fb)} = ${simA}:${simB}`,
    };
  }, [simpA, simpB]);

  function pickUnknown(next: Unknown) {
    if (next === unknown) return;
    setVals((prev) => {
      const v = { a: parseFloat(prev.a), b: parseFloat(prev.b), c: parseFloat(prev.c), d: parseFloat(prev.d) };
      const r = solveProportion(v, unknown);
      const nv = { ...prev };
      if (r !== 'empty' && r !== 'invalid' && isFinite(r.value)) nv[unknown] = trimNum(r.value);
      nv[next] = '';
      return nv;
    });
    setUnknown(next);
  }

  const divisorName = unknown === 'd' ? 'A' : unknown === 'c' ? 'B' : unknown === 'b' ? 'C' : 'D';
  const unknownLabel = unknown.toUpperCase();

  const solveOk = solve !== 'empty' && solve !== 'invalid';
  const simpOk = simp !== null && simp !== 'invalid';

  const chartRows = mode === 'solve'
    ? (solveOk
        ? [
            { label: 'A · left', value: solve.full.a, formatted: trimNum(solve.full.a), color: CHART_INK },
            { label: 'C · right', value: solve.full.c, formatted: trimNum(solve.full.c), color: CHART_SIGNAL },
            { label: 'B · left', value: solve.full.b, formatted: trimNum(solve.full.b), color: CHART_PRIMARY },
            { label: 'D · right', value: solve.full.d, formatted: trimNum(solve.full.d), color: CHART_MUTED },
          ]
        : [])
    : (simpOk
        ? [
            { label: 'First term', value: simp.ia, formatted: trimNum(simp.ia), color: CHART_INK },
            { label: 'Second term', value: simp.ib, formatted: trimNum(simp.ib), color: CHART_SIGNAL },
          ]
        : []);

  const chartAria = mode === 'solve'
    ? (solveOk
        ? `Ratio bars for A ${trimNum(solve.full.a)}, B ${trimNum(solve.full.b)}, C ${trimNum(solve.full.c)}, and solved ${unknownLabel} ${trimNum(solve.full.d)} on one scale`
        : 'Ratio bars awaiting valid inputs')
    : (simpOk
        ? `Ratio bars for the simplified pair ${simp.simA} and ${simp.simB}`
        : 'Ratio bars awaiting valid inputs');

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Ratio Calculator"
      seoTitle="Ratio Calculator"
      seoDescription="Solve A:B = C:D for any missing term by cross-multiplication, or simplify any ratio to lowest terms with the GCD."
      icon={SplitSquareHorizontal}
      statusNote="100% on-device"
      tagline="Solve A:B = C:D for the missing term or simplify any ratio to lowest terms."
      features={FEATURES}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Mode toggle */}
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Calculator mode">
                <Button type="button" variant={mode === 'solve' ? 'default' : 'outline'} onClick={() => setMode('solve')} aria-pressed={mode === 'solve'} className="h-10 text-[13px] font-semibold">
                  <SplitSquareHorizontal className="h-4 w-4" /> Solve Proportion
                </Button>
                <Button type="button" variant={mode === 'simplify' ? 'default' : 'outline'} onClick={() => setMode('simplify')} aria-pressed={mode === 'simplify'} className="h-10 text-[13px] font-semibold">
                  <Scale className="h-4 w-4" /> Simplify Ratio
                </Button>
              </div>

              {mode === 'solve' ? (
                <>
                  {/* Unknown picker */}
                  <div>
                    <label className={labelCls}>Unknown Term — tap to switch</label>
                    <div className="grid grid-cols-4 gap-2" role="group" aria-label="Choose the unknown term">
                      {(['a', 'b', 'c', 'd'] as Unknown[]).map((u) => (
                        <Button key={u} type="button" variant={unknown === u ? 'default' : 'outline'} onClick={() => pickUnknown(u)} aria-pressed={unknown === u} className="h-9 font-mono text-[13px] font-bold">
                          {u.toUpperCase()} = ?
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Four terms */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {(['a', 'b', 'c', 'd'] as Unknown[]).map((u) => (
                      <div key={u}>
                        <label htmlFor={`ratio-term-${u}`} className={labelCls}>{u.toUpperCase()}</label>
                        <NumberInput
                          id={`ratio-term-${u}`}
                          type="number"
                          inputMode="decimal"
                          step="any"
                          className={inputCls}
                          value={unknown === u ? '' : vals[u]}
                          placeholder={unknown === u ? '?' : undefined}
                          disabled={unknown === u}
                          onChange={(e) => setVals((prev) => ({ ...prev, [u]: e.target.value }))}
                          aria-label={`Term ${u.toUpperCase()}`}
                        />
                      </div>
                    ))}
                  </div>

                  {solve === 'empty' && (
                    <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                      <SplitSquareHorizontal className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">Fill the three known terms — the missing {unknownLabel} solves live.</p>
                    </div>
                  )}

                  {solve === 'invalid' && (
                    <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                      <p className="text-sm font-semibold text-red-500">{divisorName} cannot be 0 when solving for {unknownLabel} — cross-multiplication would divide by zero.</p>
                    </div>
                  )}

                  {solveOk && (
                    <>
                      {/* Big solved value + full ratio line */}
                      <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                        <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Missing Term {unknownLabel}</div>
                        <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none break-all">{trimNum(solve.value)}</div>
                        <div className="mt-2 font-mono text-[12px] sm:text-sm font-bold text-foreground break-all">{solve.line}</div>
                      </div>

                      {/* Stat cards */}
                      <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Scale Factor C÷A</div>
                          <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground break-all">{solve.k === null ? '—' : trimNum(solve.k)}</div>
                        </div>
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Cross Product A×D</div>
                          <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-signal break-all">{trimNum(solve.full.a * solve.full.d)}</div>
                        </div>
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Cross Product B×C</div>
                          <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-signal break-all">{trimNum(solve.full.b * solve.full.c)}</div>
                        </div>
                      </div>

                      {/* Note */}
                      <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                        A proportion says two ratios are equal, so the cross products match: <span className="font-bold text-foreground">A×D = B×C</span>. Solving for <span className="font-bold text-signal">{unknownLabel}</span> divides the other diagonal —{' '}
                        <span className="font-bold text-foreground">{FORMULA[unknown]} = {trimNum(solve.value)}</span>.
                      </p>
                    </>
                  )}
                </>
              ) : (
                <>
                  {/* Simplify inputs */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="ratio-simp-a" className={labelCls}>First Term</label>
                      <NumberInput id="ratio-simp-a" type="number" inputMode="decimal" step="any" className={inputCls} value={simpA} onChange={(e) => setSimpA(e.target.value)} aria-label="First ratio term" />
                    </div>
                    <div>
                      <label htmlFor="ratio-simp-b" className={labelCls}>Second Term</label>
                      <NumberInput id="ratio-simp-b" type="number" inputMode="decimal" step="any" className={inputCls} value={simpB} onChange={(e) => setSimpB(e.target.value)} aria-label="Second ratio term" />
                    </div>
                  </div>

                  {simp === null && (
                    <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                      <Scale className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">Enter both terms to simplify the ratio to lowest terms.</p>
                    </div>
                  )}

                  {simp === 'invalid' && (
                    <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                      <p className="text-sm font-semibold text-red-500">0:0 is undefined — at least one term must be non-zero.</p>
                    </div>
                  )}

                  {simpOk && (
                    <>
                      {/* Big simplified ratio */}
                      <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                        <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Simplified Ratio</div>
                        <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none">{simp.simA} : {simp.simB}</div>
                        <div className="mt-2 font-mono text-[12px] sm:text-sm font-bold text-foreground break-all">{simp.line}</div>
                      </div>

                      {/* Stat cards */}
                      <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">GCD Used</div>
                          <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{simp.g}</div>
                        </div>
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Decimal Form</div>
                          <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground break-all">{simp.decimal === null ? '—' : trimNum(simp.decimal)}</div>
                        </div>
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">1 : x Form</div>
                          <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground break-all">{simp.oneToX === null ? '—' : `1 : ${trimNum(simp.oneToX)}`}</div>
                        </div>
                      </div>

                      {/* Note */}
                      <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                        Both terms were divided by their GCD <span className="font-bold text-signal">{simp.g}</span>. Decimal inputs are scaled to whole numbers first (<span className="font-bold text-foreground">{simp.ia}</span> and <span className="font-bold text-foreground">{simp.ib}</span>) so the GCD stays exact.
                      </p>
                    </>
                  )}
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live ratio bars */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {chartRows.length > 0 ? (
                <CompareBars ariaLabel={chartAria} rows={chartRows} />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter valid terms to see the ratio bars.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit any term — paired bars for A/C and B/D match in length exactly when the proportion holds.
            </p>
          </div>
        </div>
      }
    />
  );
}
