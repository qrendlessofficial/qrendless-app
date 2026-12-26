'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Users, CalendarDays, TrendingUp, Scale } from '@/components/shared/sprite-icons';
import { SSA_CLAIM_FACTORS } from '@/lib/finance-math';

/**
 * Social Security Calculator — claiming-age comparison.
 *
 *   monthlyAtClaim = PIA × factor / 100   (SSA factors, FRA = 67)
 *   cumulative     = Σ monthly × (1 + COLA)^(months since claiming)
 *   break-even     = ssaBreakEvenYears() — month-level crossover vs age 67
 *
 * Defaults: PIA $2,500/mo, claiming at 67, 2% COLA. 100% browser-based.
 */

const CLAIM_AGES = [62, 63, 64, 65, 66, 67, 68, 69, 70];

function fmtUSD(n: number, decimals = 0): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: decimals, maximumFractionDigits: decimals,
  }).format(n);
}

function fmtPct(n: number, decimals = 1): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${n.toFixed(decimals)}%`;
}

interface Props { faqs: { q: string; a: string }[] }

export default function SocialSecurityCalculatorClient({ faqs }: Props) {
  const [pia, setPia] = useState(2500);
  const [claimAge, setClaimAge] = useState(67);
  const [cola, setCola] = useState(2.0);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    if (!(pia > 0)) return null;
    const factor = SSA_CLAIM_FACTORS[claimAge];
    if (!factor) return null;
    const monthlyFRA = pia * (SSA_CLAIM_FACTORS[67] / 100);
    const monthly = pia * (factor / 100);
    const table = CLAIM_AGES.map((a) => {
      const f = SSA_CLAIM_FACTORS[a];
      const m = pia * (f / 100);
      return { age: a, factor: f, monthly: m, annual: m * 12 };
    });
    // COLA-grown cumulative collected from claiming through `byAge`.
    const cumFor = (claim: number, byAge: number): number => {
      const cf = SSA_CLAIM_FACTORS[claim];
      if (!cf || byAge <= claim) return 0;
      const m = pia * (cf / 100);
      const colaF = Math.max(0, cola) / 100;
      const months = Math.round((byAge - claim) * 12);
      let total = 0;
      for (let i = 0; i < months; i++) total += m * Math.pow(1 + colaF, i / 12);
      return total;
    };
    const cumRows = [80, 85, 90].map((by) => ({ by, selected: cumFor(claimAge, by), fra: cumFor(67, by) }));
    let beAge: number | null = null;
    // Break-even MUST use the same COLA convention as the cumulative table above
    // (each strategy's checks grow from its own claiming date), otherwise the note
    // and the table contradict each other for any COLA > 0.
    const breakEvenYears = (earlyAge: number, lateAge: number): number | null => {
      const fe = SSA_CLAIM_FACTORS[earlyAge];
      const fl = SSA_CLAIM_FACTORS[lateAge];
      if (!fe || !fl || lateAge <= earlyAge) return null;
      const me = pia * (fe / 100);
      const ml = pia * (fl / 100);
      const colaF = Math.max(0, cola) / 100;
      let cumEarly = 0;
      let cumLate = 0;
      for (let m = earlyAge * 12; m <= 100 * 12; m++) {
        cumEarly += me * Math.pow(1 + colaF, (m - earlyAge * 12) / 12);
        if (m >= lateAge * 12) cumLate += ml * Math.pow(1 + colaF, (m - lateAge * 12) / 12);
        if (cumLate > cumEarly && cumLate > 0) return m / 12 - earlyAge;
      }
      return null;
    };
    if (claimAge < 67) {
      const yrs = breakEvenYears(claimAge, 67);
      if (yrs !== null) beAge = claimAge + yrs;
    } else if (claimAge > 67) {
      const yrs = breakEvenYears(67, claimAge);
      if (yrs !== null) beAge = 67 + yrs;
    }
    return { factor, monthly, monthlyFRA, annual: monthly * 12, table, cumRows, beAge };
  }, [pia, claimAge, cola]);

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  const diff = calc ? calc.monthly - calc.monthlyFRA : 0;
  const diffStr = !calc || diff === 0 ? '$0.00' : `${diff > 0 ? '+' : '-'}${fmtUSD(Math.abs(diff), 2)}`;

  const breakEvenNote = (() => {
    if (!calc) return null;
    if (claimAge === 67) {
      return (
        <>
          You selected exactly <span className="font-bold text-foreground">Full Retirement Age</span> — 100% of your PIA with no
          reduction or delay credits. Switch the claiming age to 62 or 70 to see a real break-even comparison against 67.
        </>
      );
    }
    if (calc.beAge === null) {
      return <>No crossover within the simulation horizon — compare the cumulative totals below instead.</>;
    }
    if (claimAge < 67) {
      return (
        <>
          Claiming at <span className="font-bold text-foreground">{claimAge}</span> starts smaller checks sooner. Cumulative benefits
          from waiting until 67 overtake claiming at {claimAge} at <span className="font-bold text-signal">age ~{calc.beAge.toFixed(1)}</span> —
          live past that and waiting wins in lifetime dollars.
        </>
      );
    }
    return (
      <>
        Claiming at <span className="font-bold text-foreground">{claimAge}</span> skips the first years of checks but pays{' '}
        {fmtPct(calc.factor - 100)} of PIA each month. Cumulative benefits from claiming at {claimAge} overtake claiming at 67 at{' '}
        <span className="font-bold text-signal">age ~{calc.beAge.toFixed(1)}</span> — live past that and the delay wins.
      </>
    );
  })();

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Social Security Calculator"
      seoTitle="Social Security Calculator"
      seoDescription="Estimate monthly Social Security benefits for claiming ages 62-70, with break-even vs FRA 67 and cumulative totals."
      icon={Users}
      statusNote="100% on-device"
      tagline="Compare claiming ages 62-70 with official SSA factors, COLA growth, and break-even analysis against FRA 67."
      features={[
        { icon: Users, title: 'All Claiming Ages 62-70', desc: 'Official SSA factors (70% at 62 up to 124% at 70) applied to your PIA, with a side-by-side table of monthly and annual amounts for every age.' },
        { icon: CalendarDays, title: 'Break-Even vs FRA 67', desc: 'Month-by-month simulation finds the exact age where claiming at your chosen age overtakes — or is overtaken by — waiting until 67.' },
        { icon: TrendingUp, title: 'COLA-Aware Totals', desc: 'Cumulative benefits collected by ages 80, 85, and 90 grow at your chosen COLA, matching how checks actually rise over a long retirement.' },
        { icon: Scale, title: 'Early vs Delayed Tradeoff', desc: 'See the real monthly gap: claiming at 62 cuts a $2,500 PIA to $1,750, while waiting to 70 lifts it to $3,100 — a $1,350 spread.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Users, title: '1. Enter Your PIA', desc: 'Copy the estimated monthly benefit at Full Retirement Age from your ssa.gov statement — that figure is your PIA.' },
        { icon: CalendarDays, title: '2. Pick a Claiming Age', desc: 'Select 62-70 and a COLA assumption. Your monthly amount, factor, and break-even age update instantly.' },
        { icon: TrendingUp, title: '3. Compare the Tables', desc: 'Scan every age\'s factor and monthly amount, then check cumulative totals by 80, 85, and 90 to choose your strategy.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="sc-pia" className={labelCls}>Monthly Benefit at FRA — PIA ($)</label>
                    <NumberInput id="sc-pia" type="number" inputMode="numeric" min={0} className="h-11 text-sm" value={pia || ''} onChange={(e) => setPia(parseNum(e.target.value))} placeholder="2500" />
                  </div>
                  <div>
                    <label htmlFor="sc-cola" className={labelCls}>COLA (%)</label>
                    <NumberInput id="sc-cola" type="number" inputMode="decimal" min={0} step="0.1" className="h-11 text-sm" value={cola || ''} onChange={(e) => setCola(parseNum(e.target.value))} placeholder="2.0" />
                  </div>
                </div>

                <div>
                  <label htmlFor="sc-age" className={labelCls}>Claiming Age</label>
                  <Select value={String(claimAge)} onValueChange={(v) => setClaimAge(Number(v))}>
                    <SelectTrigger id="sc-age" aria-label="Claiming age" className="h-11 w-full text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CLAIM_AGES.map((a) => (
                        <SelectItem key={a} value={String(a)}>
                          Age {a}{a === 67 ? ' (Full Retirement Age)' : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {calc ? (
                  <>
                    {/* Primary result */}
                    <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                      <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Monthly Benefit at {claimAge}</div>
                      <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none tabular-nums">{fmtUSD(calc.monthly, 2)}</div>
                      <div className="text-[11px] text-muted-foreground mt-2">
                        {fmtPct(calc.factor)} of your PIA · {fmtUSD(calc.annual)} per year
                      </div>
                    </div>

                    {/* Stat cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Annual Benefit</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.annual)}</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Claiming Factor</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtPct(calc.factor)}</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Monthly vs 67</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{diffStr}</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Collected by 90</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.cumRows[2].selected)}</div>
                      </div>
                    </div>

                    {/* Break-even note */}
                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      {breakEvenNote}
                    </p>
                  </>
                ) : (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                    <p className="text-sm font-semibold text-red-500">Enter a positive expected monthly benefit (PIA) to see your claiming options.</p>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT — monthly benefit by claiming age */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Breakdown</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                {calc ? (
                  <CompareBars
                    ariaLabel={`Monthly Social Security benefit by claiming age: ${calc.table.map((r) => `age ${r.age} ${fmtUSD(r.monthly)}`).join(', ')}`}
                    rows={calc.table.map((r) => ({
                      label: `Age ${r.age}`,
                      value: r.monthly,
                      formatted: fmtUSD(r.monthly),
                      color: r.age === claimAge ? CHART_SIGNAL : CHART_PRIMARY,
                    }))}
                  />
                ) : (
                  <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter a PIA to plot monthly benefits across claiming ages.</p>
                )}
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — bars compare monthly benefits across ages 62-70; your selected age is highlighted.
              </p>
            </div>
          </div>

          {/* Comparison tables */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Every Claiming Age (62-70)</ChartLabel>
              {calc ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-left">Age</TableHead>
                      <TableHead className="text-right">Factor</TableHead>
                      <TableHead className="text-right">Monthly</TableHead>
                      <TableHead className="text-right">Annual</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {calc.table.map((r) => (
                      <TableRow key={r.age} className={r.age === claimAge ? 'bg-primary/10' : undefined}>
                        <TableCell className={`font-mono text-xs font-semibold ${r.age === claimAge ? 'text-signal' : ''}`}>{r.age}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtPct(r.factor)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtUSD(r.monthly, 2)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtUSD(r.annual)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-sm text-muted-foreground">Enter a PIA to populate the comparison.</p>
              )}
            </div>

            <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Cumulative Benefits Collected (COLA-Grown)</ChartLabel>
              {calc ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-left">By Age</TableHead>
                      <TableHead className="text-right">Claim at {claimAge}</TableHead>
                      <TableHead className="text-right">Claim at 67</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {calc.cumRows.map((r) => (
                      <TableRow key={r.by}>
                        <TableCell className="font-mono text-xs font-semibold">{r.by}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtUSD(r.selected)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtUSD(r.fra)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-sm text-muted-foreground">Enter a PIA to populate the cumulative totals.</p>
              )}
              <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground/70">
                Totals assume benefits start the month you claim and grow {fmtPct(cola)} per year from then on.
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
