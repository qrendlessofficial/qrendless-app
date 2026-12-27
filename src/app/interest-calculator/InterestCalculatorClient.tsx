'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED } from '@/components/shared/ToolCharts';
import { fmtMoney, simpleInterestTotal } from '@/lib/finance-math';
import { Coins, Percent, TrendingUp, Scale } from '@/components/shared/sprite-icons';

/**
 * Interest Calculator — simple vs compound side by side.
 *
 * Simple:      I = P·r·t                                  (linear, no reinvest)
 * Compound:    FV = P·(1 + r/n)^(n·t)                     (reinvested n times/yr)
 * Continuous:  FV = P·e^(r·t)                             (n → ∞ limit)
 *
 * 100% browser-based — no server, no storage.
 */

interface Props { faqs: { q: string; a: string }[] }

const COMPOUND_OPTIONS = [
  { value: '1', label: 'Annually (1×/yr)', n: 1 },
  { value: '4', label: 'Quarterly (4×/yr)', n: 4 },
  { value: '12', label: 'Monthly (12×/yr)', n: 12 },
  { value: '365', label: 'Daily (365×/yr)', n: 365 },
  { value: 'continuous', label: 'Continuous (e^rt)', n: Infinity },
];

function fmtPct(n: number, digits = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${n.toFixed(digits)}%`;
}

export default function InterestCalculatorClient({ faqs }: Props) {
  const [principal, setPrincipal] = useState<number>(10000);
  const [rateA, setRateA] = useState<number>(5);
  const [rateB, setRateB] = useState<number>(7);
  const [years, setYears] = useState<number>(10);
  const [compounding, setCompounding] = useState<string>('12');

  const parse = (s: string): number => {
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const result = useMemo(() => {
    const P = principal;
    const t = years;
    const rA = rateA / 100;
    const rB = rateB / 100;
    if (!(P > 0) || !(t > 0) || rA < 0 || rB < 0 || !isFinite(P) || !isFinite(t)) return null;

    const opt = COMPOUND_OPTIONS.find((o) => o.value === compounding) ?? COMPOUND_OPTIONS[3];
    const grow = (r: number): number => {
      if (r <= 0) return P;
      if (opt.value === 'continuous') return P * Math.exp(r * t);
      return P * Math.pow(1 + r / opt.n, opt.n * t);
    };

    const simpleI = simpleInterestTotal(P, rateA, t); // P·r·t at Rate A
    const fvA = grow(rA);
    const fvB = grow(rB);

    const rows = [
      { key: 'simple', label: `Simple (Rate A ${fmtPct(rateA)})`, final: P + simpleI, interest: simpleI },
      { key: 'compA', label: `Compound A (Rate A ${fmtPct(rateA)})`, final: fvA, interest: fvA - P },
      { key: 'compB', label: `Compound B (Rate B ${fmtPct(rateB)})`, final: fvB, interest: fvB - P },
    ];

    return {
      P,
      rows,
      compLabel: opt.value === 'continuous' ? 'continuous' : `${opt.n}×/yr`,
      bestCompoundGap: Math.max(fvA, fvB) - (P + simpleI),
    };
  }, [principal, rateA, rateB, years, compounding]);

  const inputCls = 'h-11 text-sm';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Interest Calculator"
      seoTitle="Interest Calculator"
      seoDescription="Compare simple interest with compound growth at two rates across annual, quarterly, monthly, daily, or continuous compounding."
      icon={Coins}
      statusNote="100% on-device"
      tagline="How far one deposit grows — simple interest versus compound interest at two rates."
      features={[
        { icon: Coins, title: 'Simple vs Compound in One View', desc: 'See P·r·t linear growth next to (1+r/n)^(n·t) geometric growth for the same principal and term — the exact dollar cost of NOT compounding.' },
        { icon: Percent, title: 'Two Rates, Same Term', desc: 'Run rate A and rate B side by side (defaults 5% vs 7%) so you can price a savings account against a fund or compare two loan offers directly.' },
        { icon: TrendingUp, title: 'Five Compounding Schedules', desc: 'Annual, quarterly, monthly, daily, and continuous Pe^(rt). Watch the final balance nudge upward as interest reinvests more often.' },
        { icon: Scale, title: 'Exact Math, Live Results', desc: 'Closed-form formulas — no approximations or yearly loops. Results update the instant you edit any field, with invalid states shown as em-dashes.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Percent, title: '1. Set the Principal', desc: 'Enter the starting deposit, e.g. $10,000. This is the base for all three growth paths.' },
        { icon: TrendingUp, title: '2. Enter Both Rates and Years', desc: 'Rate A feeds the simple-interest row and Compound A; Rate B feeds Compound B. Pick how long the money sits untouched.' },
        { icon: Scale, title: '3. Choose Compounding', desc: 'Select annually through daily, or continuous. The comparison table and chart re-rank the three outcomes immediately.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor="ic-principal" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Principal ($)</label>
                  <NumberInput id="ic-principal" type="number" inputMode="decimal" min={0} step="100" value={principal || ''} onChange={(e) => setPrincipal(parse(e.target.value))} className={inputCls} placeholder="10000" />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor="ic-years" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Years</label>
                  <NumberInput id="ic-years" type="number" inputMode="decimal" min={0} step="1" value={years || ''} onChange={(e) => setYears(parse(e.target.value))} className={inputCls} placeholder="10" />
                </div>
                <div>
                  <label htmlFor="ic-rateA" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Rate A (%/yr)</label>
                  <NumberInput id="ic-rateA" type="number" inputMode="decimal" min={0} step="0.25" value={rateA || ''} onChange={(e) => setRateA(parse(e.target.value))} className={inputCls} placeholder="5" />
                </div>
                <div>
                  <label htmlFor="ic-rateB" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Rate B (%/yr)</label>
                  <NumberInput id="ic-rateB" type="number" inputMode="decimal" min={0} step="0.25" value={rateB || ''} onChange={(e) => setRateB(parse(e.target.value))} className={inputCls} placeholder="7" />
                </div>
              </div>

              <div>
                <label htmlFor="ic-comp" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Compounding Frequency</label>
                <Select value={compounding} onValueChange={setCompounding}>
                  <SelectTrigger id="ic-comp" aria-label="Compounding frequency" className="w-full h-11 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COMPOUND_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Invalid state */}
              {!result && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Enter a positive principal and a positive number of years.</p>
                </div>
              )}

              {/* Results */}
              {result && (
                <>
                  {/* Stat cards */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Simple Final</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMoney(result.rows[0].final)}</div>
                      <div className="text-[9px] text-muted-foreground/70">+{fmtMoney(result.rows[0].interest)} interest</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Compound A</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMoney(result.rows[1].final)}</div>
                      <div className="text-[9px] text-muted-foreground/70">+{fmtMoney(result.rows[1].interest)} interest</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Compound B</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtMoney(result.rows[2].final)}</div>
                      <div className="text-[9px] text-muted-foreground/70">+{fmtMoney(result.rows[2].interest)} interest</div>
                    </div>
                  </div>

                  {/* Comparison table */}
                  <div className="max-h-96 overflow-y-auto custom-scrollbar rounded-lg border border-border/60">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Method</TableHead>
                          <TableHead className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground text-right">Final Amount</TableHead>
                          <TableHead className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground text-right">Interest Earned</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {result.rows.map((r) => (
                          <TableRow key={r.key}>
                            <TableCell className="py-2 text-xs font-semibold text-foreground">{r.label}</TableCell>
                            <TableCell className="py-2 text-xs font-bold tabular-nums text-right text-foreground">{fmtMoney(r.final)}</TableCell>
                            <TableCell className="py-2 text-xs tabular-nums text-right text-muted-foreground">{fmtMoney(r.interest)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    With <span className="font-bold text-foreground">{result.compLabel}</span> compounding over{' '}
                    <span className="font-bold text-foreground">{years} yr</span>, the better compound rate finishes{' '}
                    <span className="font-bold text-signal">{fmtMoney(result.bestCompoundGap)}</span> ahead of simple interest —
                    that gap is what reinvesting earns.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {result ? (
                <CompareBars
                  ariaLabel={`Final amount after ${years} years: simple ${result.rows[0].final.toFixed(0)} dollars, compound rate A ${result.rows[1].final.toFixed(0)} dollars, compound rate B ${result.rows[2].final.toFixed(0)} dollars`}
                  rows={[
                    { label: 'Simple (A)', value: result.rows[0].final, formatted: fmtMoney(result.rows[0].final), color: CHART_MUTED },
                    { label: 'Compound A', value: result.rows[1].final, formatted: fmtMoney(result.rows[1].final), color: CHART_PRIMARY },
                    { label: 'Compound B', value: result.rows[2].final, formatted: fmtMoney(result.rows[2].final), color: CHART_SIGNAL },
                  ]}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter a principal and term to compare the three growth paths.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — bars rank the final amount of simple interest against compound growth at rate A and rate B.
            </p>
          </div>
        </div>
      }
    />
  );
}
