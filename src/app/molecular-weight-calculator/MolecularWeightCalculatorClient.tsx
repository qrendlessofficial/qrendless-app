'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChartLabel, DonutChart, CHART_INK, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED } from '@/components/shared/ToolCharts';
import { Pipette, Beaker, Atom, Sigma } from '@/components/shared/sprite-icons';

/**
 * Molecular Weight Calculator — parse a chemical formula and sum
 *   MW = Σ (count × standard atomic weight)
 * Parser: element symbols [A-Z][a-z]? with optional integer count,
 * parentheses/brackets groups with multipliers (recursive via stack).
 * Hydrates with a middle dot (·) are not supported — flagged as an error.
 */

// Standard IUPAC atomic weights (g/mol) — 41 common elements.
const ATOMIC_WEIGHTS: Record<string, number> = {
  H: 1.008, He: 4.0026, Li: 6.94, Be: 9.0122, B: 10.81,
  C: 12.011, N: 14.007, O: 15.999, F: 18.998, Ne: 20.18,
  Na: 22.99, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974,
  S: 32.06, Cl: 35.45, Ar: 39.948, K: 39.098, Ca: 40.078,
  Ti: 47.867, Cr: 51.996, Mn: 54.938, Fe: 55.845, Co: 58.933,
  Ni: 58.693, Cu: 63.546, Zn: 65.38, Br: 79.904, Ag: 107.87,
  Sn: 118.71, I: 126.9, Ba: 137.33, Cs: 132.91, W: 183.84,
  Pt: 195.08, Au: 196.97, Hg: 200.59, Pb: 207.2, Sr: 87.62,
  U: 238.03,
};

const EXAMPLES = ['H2O', 'CO2', 'NaCl', 'C6H12O6', 'Ca(OH)2', 'H2SO4'];
const DONUT_COLORS = [CHART_SIGNAL, CHART_INK, CHART_PRIMARY, CHART_MUTED, CHART_SIGNAL, CHART_PRIMARY];

type ParseResult = { counts: Record<string, number> | null; error: string | null };

function parseFormula(raw: string): ParseResult {
  const s = raw.trim();
  if (!s) return { counts: null, error: null }; // empty → caller shows the hint state

  const frames: Record<string, number>[] = [{}];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === ' ') { i++; continue; }
    if (ch === '(' || ch === '[') { frames.push({}); i++; continue; }
    if (ch === ')' || ch === ']') {
      if (frames.length === 1) return { counts: null, error: `Unexpected "${ch}" — no matching opening bracket.` };
      i++;
      let numStr = '';
      while (i < s.length && s[i] >= '0' && s[i] <= '9') { numStr += s[i]; i++; }
      const mult = numStr ? parseInt(numStr, 10) : 1;
      if (!Number.isFinite(mult) || mult < 1) return { counts: null, error: `A group multiplier must be a whole number of at least 1.` };
      const group = frames.pop() as Record<string, number>;
      const top = frames[frames.length - 1];
      for (const [el, c] of Object.entries(group)) top[el] = (top[el] ?? 0) + c * mult;
      continue;
    }
    if (ch === '·' || ch === '•' || ch === '.' || ch === '*') {
      return { counts: null, error: 'Hydrate notation with a middle dot (·) is not supported — expand it manually, e.g. CuSO4·5H2O as CuSO4 plus 5 H2O terms.' };
    }
    if (ch >= 'A' && ch <= 'Z') {
      let sym = ch;
      if (i + 1 < s.length && s[i + 1] >= 'a' && s[i + 1] <= 'z') { sym += s[i + 1]; i++; }
      i++;
      let numStr = '';
      while (i < s.length && s[i] >= '0' && s[i] <= '9') { numStr += s[i]; i++; }
      const count = numStr ? parseInt(numStr, 10) : 1;
      if (!Number.isFinite(count) || count < 1) return { counts: null, error: `Invalid count "${numStr}" after ${sym}.` };
      if (!(sym in ATOMIC_WEIGHTS)) return { counts: null, error: `Unknown element "${sym}" — it is not in the built-in 41-element table.` };
      const top = frames[frames.length - 1];
      top[sym] = (top[sym] ?? 0) + count;
      continue;
    }
    return { counts: null, error: `Unexpected character "${ch}" at position ${i + 1} — formulas use element symbols, digits, and brackets only.` };
  }
  if (frames.length > 1) return { counts: null, error: 'Unclosed bracket — every "(" or "[" needs a matching close.' };
  const root = frames[0];
  if (Object.keys(root).length === 0) return { counts: null, error: 'No elements found in that formula.' };
  return { counts: root, error: null };
}

interface Props { faqs: { q: string; a: string }[] }

function fmtNum(n: number, d = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
}

const HOW_IT_WORKS = [
  { icon: Pipette, title: '1. Type the Formula', desc: 'Enter a formula like Ca(OH)2 — or tap an example chip: H2O, CO2, NaCl, C6H12O6, Ca(OH)2, H2SO4.' },
  { icon: Atom, title: '2. Read the Total', desc: 'The molecular weight updates as you type, in g/mol, using standard IUPAC atomic weights for 41 common elements.' },
  { icon: Sigma, title: '3. Inspect the Breakdown', desc: 'See each element\'s count, atomic weight, and mass subtotal — then check which atoms dominate in the donut.' },
];

export default function MolecularWeightCalculatorClient({ faqs }: Props) {
  const [formula, setFormula] = useState<string>('Ca(OH)2');

  const parsed = useMemo(() => {
    const res = parseFormula(formula);
    if (!res.counts) return { error: res.error, entries: [] as { symbol: string; count: number; weight: number; subtotal: number }[], total: NaN };

    const entries = Object.entries(res.counts)
      .map(([symbol, count]) => ({ symbol, count, weight: ATOMIC_WEIGHTS[symbol], subtotal: count * ATOMIC_WEIGHTS[symbol] }))
      .sort((a, b) => b.subtotal - a.subtotal);
    const total = entries.reduce((sum, e) => sum + e.subtotal, 0);
    return { error: null, entries, total };
  }, [formula]);

  const top6 = parsed.entries.slice(0, 6);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Molecular Weight Calculator"
      seoTitle="Molecular Weight Calculator"
      seoDescription="Turn any chemical formula into molecular weight in g/mol with a per-element breakdown table and a live contribution chart."
      icon={Pipette}
      statusNote="100% on-device"
      tagline="Formula in, grams-per-mole out — with the per-element working shown."
      features={[
        { icon: Pipette, title: 'Recursive Group Parsing', desc: 'Parentheses and brackets nest with multipliers, so Ca(OH)2, (NH4)2SO4, and Al2(SO4)3 all count correctly — no manual expansion needed.' },
        { icon: Atom, title: '41-Element IUPAC Table', desc: 'Built-in standard atomic weights from H (1.008) to U (238.03); a symbol outside the table is named in the error instead of silently dropped.' },
        { icon: Beaker, title: 'Per-Element Breakdown', desc: 'A table lists each element\'s count, atomic weight, and mass subtotal sorted by contribution — the exact working a stoichiometry grade requires.' },
        { icon: Sigma, title: 'Donut of Contributions', desc: 'The top six elements by mass are drawn as a live ring, so you can see at a glance that oxygen dominates Ca(OH)2 or carbon dominates glucose.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — input + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Formula input */}
              <div>
                <label htmlFor="mw-formula" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Chemical Formula</label>
                <Input
                  id="mw-formula"
                  type="text"
                  value={formula}
                  onChange={(e) => setFormula(e.target.value)}
                  className="h-11 text-sm font-mono"
                  placeholder="e.g. Ca(OH)2"
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>

              {/* Example chips */}
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5">Examples</div>
                <div className="grid grid-cols-6 gap-2">
                  {EXAMPLES.map((ex) => (
                    <Button
                      key={ex} type="button"
                      variant={formula === ex ? 'default' : 'secondary'}
                      className="h-9 px-1 font-mono text-[11px] font-semibold"
                      onClick={() => setFormula(ex)}
                    >{ex}</Button>
                  ))}
                </div>
              </div>

              {/* Results */}
              {parsed.error ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-sm font-medium text-red-500">{parsed.error}</p>
                </div>
              ) : parsed.entries.length === 0 ? (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Atom className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Type a chemical formula above — element symbols, digits, and ( ) brackets.</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Molecular Weight</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtNum(parsed.total)} g/mol</div>
                      <div className="text-[9px] text-muted-foreground/70">IUPAC atomic weights</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">One Mole Weighs</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(parsed.total)} g</div>
                      <div className="text-[9px] text-muted-foreground/70">6.022 × 10²³ molecules</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Distinct Elements</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{parsed.entries.length}</div>
                      <div className="text-[9px] text-muted-foreground/70">{parsed.entries.reduce((a, e) => a + e.count, 0)} atoms total</div>
                    </div>
                  </div>

                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    The molar mass of <span className="font-mono font-bold text-foreground">{formula.trim() || '—'}</span> is{' '}
                    <span className="font-bold text-signal">{fmtNum(parsed.total)} g/mol</span> — weigh out that many grams to get exactly one mole for solution prep or stoichiometry.
                  </p>

                  {/* Element breakdown table */}
                  <div className="max-h-96 overflow-y-auto rounded-lg border border-border/40">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-[10px] uppercase tracking-wider">Element</TableHead>
                          <TableHead className="text-right text-[10px] uppercase tracking-wider">Count</TableHead>
                          <TableHead className="text-right text-[10px] uppercase tracking-wider">Atomic Wt</TableHead>
                          <TableHead className="text-right text-[10px] uppercase tracking-wider">Subtotal</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {parsed.entries.map((e) => (
                          <TableRow key={e.symbol}>
                            <TableCell className="py-2 font-semibold">
                              <span className="font-mono">{e.symbol}</span>
                              <span className="ml-1.5 text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
                                {((e.subtotal / parsed.total) * 100).toFixed(1)}%
                              </span>
                            </TableCell>
                            <TableCell className="py-2 text-right font-mono tabular-nums">×{e.count}</TableCell>
                            <TableCell className="py-2 text-right font-mono tabular-nums">{e.weight}</TableCell>
                            <TableCell className="py-2 text-right font-mono tabular-nums">{fmtNum(e.subtotal, 3)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live donut */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {top6.length > 0 ? (
                <DonutChart
                  ariaLabel={`Donut chart showing the mass contribution of each element in ${formula.trim() || 'the formula'}; total molecular weight ${fmtNum(parsed.total)} grams per mole`}
                  segments={top6.map((e, idx) => ({
                    label: e.symbol,
                    value: e.subtotal,
                    formatted: `${fmtNum(e.subtotal, 2)} (${((e.subtotal / parsed.total) * 100).toFixed(1)}%)`,
                    color: DONUT_COLORS[idx % DONUT_COLORS.length],
                  }))}
                  centerLabel="Total MW"
                  centerValue={`${fmtNum(parsed.total)}`}
                />
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Sigma className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">The contribution ring appears once a valid formula is parsed.</p>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the ring shows the top six elements by mass share, so you can see which atoms dominate the molecular weight.
            </p>
          </div>
        </div>
      }
    />
  );
}
