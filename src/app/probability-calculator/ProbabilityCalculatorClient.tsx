'use client';

import { useMemo, useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, DonutChart, CHART_SIGNAL, CHART_MUTED } from '@/components/shared/ToolCharts';
import { Sparkles, Scale, Percent, Sigma } from '@/components/shared/sprite-icons';

/**
 * Probability Calculator — classical single-event + two independent events.
 *
 * Single event : P(E) = favorable/total · complement = 1 − P(E)
 *                odds for = favorable : against (GCD-reduced), odds against = reverse
 * Two events   : AND = pA·pB · OR = pA + pB − AND · exactly one = pA + pB − 2·AND
 *                neither = 1 − OR · P(A|B) = AND/pB (guarded: pB = 0 → undefined)
 *
 * All probabilities clamped/validated to [0, 1]; invalid inputs → red state.
 */

type Mode = 'single' | 'two';

const MODE_OPTIONS: { value: Mode; label: string }[] = [
  { value: 'single', label: 'Single event — favorable ÷ total' },
  { value: 'two', label: 'Two independent events — P(A), P(B)' },
];

function num(s: string): number | null {
  const t = s.trim();
  if (t === '' || !Number.isFinite(Number(t))) return null;
  return Number(t);
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y > 0) {
    const r = x % y;
    x = y;
    y = r;
  }
  return x;
}

function fmt(n: number, dp = 4): string {
  if (!Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  if (Number.isInteger(n) && abs < 1e15) return n.toLocaleString('en-US');
  if (abs !== 0 && (abs < 1e-6 || abs >= 1e15)) return n.toExponential(4);
  return n.toFixed(dp).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
}

const pct = (n: number) => `${fmt(n * 100, 3)}%`;

type SingleResult =
  | { ok: false; bad: string[] }
  | { ok: true; p: number; comp: number; frac: string; oddsFor: string; oddsAgainst: string; note: string };

type TwoResult =
  | { ok: false; bad: string[] }
  | { ok: true; and: number; or: number; exactlyOne: number; neither: number; cond: number | null; note: string };

interface Props {
  faqs: { q: string; a: string }[];
}

export default function ProbabilityCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<Mode>('single');
  const [favStr, setFavStr] = useState('13');
  const [totalStr, setTotalStr] = useState('52');
  const [paStr, setPaStr] = useState('0.5');
  const [pbStr, setPbStr] = useState('0.5');

  const single = useMemo<SingleResult>(() => {
    const F = num(favStr);
    const T = num(totalStr);
    const bad: string[] = [];
    if (T === null || T <= 0) bad.push('total outcomes');
    if (F === null || F < 0 || F > T) bad.push('favorable outcomes');
    if (bad.length) return { ok: false, bad };
    const p = F / T;
    const comp = 1 - p;
    const isInt = Number.isInteger(F) && Number.isInteger(T);
    const against = T - F;
    const g = isInt ? gcd(F, T) : 0;
    const frac = isInt ? `${F / g}/${T / g}` : fmt(p);
    const og = isInt ? gcd(F, against) : 0;
    const oddsFor =
      against === 0 ? '1 : 0 (certain)' : F === 0 ? '0 : 1 (impossible)' : isInt ? `${F / og} : ${against / og}` : `${fmt(F / against, 3)} : 1`;
    const oddsAgainst =
      against === 0 ? '0 : 1' : F === 0 ? '1 : 0 (certain against)' : isInt ? `${against / og} : ${F / og}` : `${fmt(against / F, 3)} : 1`;
    const oneIn = p > 0 ? Math.max(1, Math.round(1 / p)) : null;
    const note =
      oneIn !== null
        ? `About 1 in ${oneIn.toLocaleString('en-US')} — the complement (the event does NOT occur) is ${pct(comp)}. Odds compare favorable : unfavorable outcomes; probability compares favorable : total.`
        : p === 0
          ? 'The event is impossible under the classical model — favorable outcomes is 0.'
          : 'The event is certain — favorable equals total outcomes.';
    return { ok: true, p, comp, frac, oddsFor, oddsAgainst, note };
  }, [favStr, totalStr]);

  const two = useMemo<TwoResult>(() => {
    const PA = num(paStr);
    const PB = num(pbStr);
    const bad: string[] = [];
    if (PA === null || PA < 0 || PA > 1) bad.push('P(A)');
    if (PB === null || PB < 0 || PB > 1) bad.push('P(B)');
    if (bad.length) return { ok: false, bad };
    const and = PA * PB;
    const or = PA + PB - and;
    const exactlyOne = PA + PB - 2 * and;
    const neither = 1 - or;
    const cond = PB > 0 ? and / PB : null;
    const note =
      cond !== null
        ? `Assumes A and B are independent: P(A∩B) = P(A)·P(B). Conditional P(A|B) = P(A∩B)/P(B) = ${pct(cond)} — under independence this equals P(A). For dependent events (e.g. drawing without replacement) use the real joint probability instead.`
        : 'P(B) = 0, so the conditional P(A|B) = P(A∩B)/P(B) is undefined — division by zero.';
    return { ok: true, and, or, exactlyOne, neither, cond, note };
  }, [paStr, pbStr]);

  const invalidMsg =
    mode === 'single'
      ? 'Favorable outcomes must be a number between 0 and the total outcomes, and the total must be positive.'
      : 'Probabilities P(A) and P(B) must be numbers between 0 and 1.';
  const active = mode === 'single' ? single : two;

  // Donut: occurrence vs complement (single) / AND vs not-both (two events)
  const donut =
    mode === 'single' && single.ok
      ? {
          segments: [
            { label: 'Event occurs', value: single.p, formatted: pct(single.p), color: CHART_SIGNAL },
            { label: 'Complement', value: single.comp, formatted: pct(single.comp), color: CHART_MUTED },
          ],
          centerLabel: 'P(E)',
          centerValue: pct(single.p),
        }
      : mode === 'two' && two.ok
        ? {
            segments: [
              { label: 'A and B both occur', value: two.and, formatted: pct(two.and), color: CHART_SIGNAL },
              { label: 'Not both', value: 1 - two.and, formatted: pct(1 - two.and), color: CHART_MUTED },
            ],
            centerLabel: 'P(A∩B)',
            centerValue: pct(two.and),
          }
        : null;

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';
  const statCard = 'rounded-lg border border-border/40 bg-muted/30 px-3 py-3';
  const statLabel = 'text-[9px] font-semibold uppercase tracking-wider text-muted-foreground';
  const statValue = 'mt-0.5 break-all text-[15px] sm:text-lg font-bold tabular-nums';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Probability Calculator"
      seoTitle="Probability Calculator"
      seoDescription="Single-event probability with odds and complement, plus AND/OR/exactly-one/neither and P(A|B) for two events."
      icon={Sparkles}
      statusNote="100% on-device"
      tagline="Single-event odds, or two independent events: AND, OR, exactly one, neither, P(A|B)."
      features={[
        {
          icon: Sparkles,
          title: 'Two Modes',
          desc: 'Single event (favorable ÷ total) or two independent events (P(A), P(B)) — the stat grid adapts to the mode you pick.',
        },
        {
          icon: Scale,
          title: 'Odds & Complement',
          desc: 'Odds for and against are simplified by GCD, the complement is 1 − P(E), and a plain-English "about 1 in N" readout translates the fraction.',
        },
        {
          icon: Percent,
          title: 'AND · OR · Exactly One',
          desc: 'Two-event mode returns P(A∩B), P(A∪B), exactly one, neither, and the conditional P(A|B) — all from just two inputs.',
        },
        {
          icon: Sigma,
          title: 'Guarded Conditional',
          desc: 'P(A|B) = P(A∩B)/P(B) is only computed when P(B) > 0; otherwise it shows a dash with an explanation instead of a wrong number.',
        },
      ]}
      faqs={faqs}
      howItWorks={[
        {
          icon: Scale,
          title: '1. Choose the Mode',
          desc: 'Single event takes counts (favorable, total); two-event mode takes probabilities between 0 and 1.',
        },
        {
          icon: Percent,
          title: '2. Enter Your Numbers',
          desc: 'Counts must be whole with favorable ≤ total; probabilities must sit in [0, 1] or the field flags red.',
        },
        {
          icon: Sigma,
          title: '3. Read the Full Breakdown',
          desc: 'Probability, fraction, decimal, odds, and complement (or the five two-event statistics) update live, with a donut for occurrence vs complement.',
        },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Mode */}
              <div>
                <label className={labelCls} htmlFor="prob-mode">Mode</label>
                <Select value={mode} onValueChange={(v) => setMode(v as Mode)}>
                  <SelectTrigger id="prob-mode" className={inputCls} aria-label="Probability mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MODE_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Inputs */}
              {mode === 'single' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="prob-fav">Favorable Outcomes</label>
                    <NumberInput
                      id="prob-fav"
                      type="number"
                      inputMode="numeric"
                      step="1"
                      min="0"
                      value={favStr}
                      onChange={(e) => setFavStr(e.target.value)}
                      className={inputCls + (!single.ok && single.bad.includes('favorable outcomes') ? ' border-red-500/60 focus-visible:ring-red-500' : '')}
                    />
                    <p className="mt-1 text-[9px] text-muted-foreground/70">e.g. 13 hearts in a deck</p>
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="prob-total">Total Outcomes</label>
                    <NumberInput
                      id="prob-total"
                      type="number"
                      inputMode="numeric"
                      step="1"
                      min="1"
                      value={totalStr}
                      onChange={(e) => setTotalStr(e.target.value)}
                      className={inputCls + (!single.ok && single.bad.includes('total outcomes') ? ' border-red-500/60 focus-visible:ring-red-500' : '')}
                    />
                    <p className="mt-1 text-[9px] text-muted-foreground/70">e.g. 52 cards in a deck</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="prob-pa">P(A) — 0 to 1</label>
                    <NumberInput
                      id="prob-pa"
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      max="1"
                      value={paStr}
                      onChange={(e) => setPaStr(e.target.value)}
                      className={inputCls + (!two.ok && two.bad.includes('P(A)') ? ' border-red-500/60 focus-visible:ring-red-500' : '')}
                    />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="prob-pb">P(B) — 0 to 1</label>
                    <NumberInput
                      id="prob-pb"
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      max="1"
                      value={pbStr}
                      onChange={(e) => setPbStr(e.target.value)}
                      className={inputCls + (!two.ok && two.bad.includes('P(B)') ? ' border-red-500/60 focus-visible:ring-red-500' : '')}
                    />
                  </div>
                </div>
              )}

              {/* Invalid state */}
              {active && !active.ok && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">{invalidMsg}</p>
                </div>
              )}

              {/* Results */}
              {mode === 'single' && single.ok && (
                <>
                  {/* Primary P(E) */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Probability P(E)</div>
                    <div className="font-mono text-3xl sm:text-4xl font-bold leading-none text-foreground">{pct(single.p)}</div>
                    <div className="mt-1.5 text-[11px] text-muted-foreground">= {single.frac} = {fmt(single.p)}</div>
                  </div>

                  {/* Stat grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className={statCard}>
                      <div className={statLabel}>Complement P(not E)</div>
                      <div className={statValue + ' text-foreground'}>{pct(single.comp)}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>Odds For</div>
                      <div className={statValue + ' text-foreground'}>{single.oddsFor}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>Odds Against</div>
                      <div className={statValue + ' text-foreground'}>{single.oddsAgainst}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>Simplified Fraction</div>
                      <div className={statValue + ' text-foreground'}>{single.frac}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>Decimal</div>
                      <div className={statValue + ' text-foreground'}>{fmt(single.p)}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>Percent</div>
                      <div className={statValue + ' text-signal'}>{pct(single.p)}</div>
                    </div>
                  </div>

                  {/* Note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {single.note}
                  </p>
                </>
              )}

              {mode === 'two' && two.ok && (
                <>
                  {/* Primary AND */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">P(A AND B) — both occur</div>
                    <div className="font-mono text-3xl sm:text-4xl font-bold leading-none text-foreground">{pct(two.and)}</div>
                    <div className="mt-1.5 text-[11px] text-muted-foreground">= P(A) × P(B) = {fmt(Number(paStr))} × {fmt(Number(pbStr))}</div>
                  </div>

                  {/* Stat grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className={statCard}>
                      <div className={statLabel}>P(A OR B) — at least one</div>
                      <div className={statValue + ' text-foreground'}>{pct(two.or)}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>Exactly One Occurs</div>
                      <div className={statValue + ' text-foreground'}>{pct(two.exactlyOne)}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>Neither Occurs</div>
                      <div className={statValue + ' text-foreground'}>{pct(two.neither)}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>P(A|B) — given B</div>
                      <div className={statValue + (two.cond === null ? ' text-muted-foreground' : ' text-signal')}>
                        {two.cond === null ? '—' : pct(two.cond)}
                      </div>
                      {two.cond === null && <div className="mt-0.5 text-[9px] text-muted-foreground/70">undefined: P(B) = 0</div>}
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>P(A) · P(B) inputs</div>
                      <div className={statValue + ' text-foreground'}>
                        {fmt(Number(paStr))} · {fmt(Number(pbStr))}
                      </div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>OR = P(A) + P(B) − AND</div>
                      <div className={statValue + ' text-foreground'}>{fmt(Number(paStr))} + {fmt(Number(pbStr))} − {fmt(two.and)}</div>
                    </div>
                  </div>

                  {/* Note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {two.note}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — occurrence vs complement donut */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {donut ? (
                <DonutChart
                  segments={donut.segments}
                  centerLabel={donut.centerLabel}
                  centerValue={donut.centerValue}
                  ariaLabel={`Donut comparing ${donut.centerLabel} of ${donut.centerValue} against its complement`}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">
                  Enter valid {mode === 'single' ? 'counts' : 'probabilities'} to plot occurrence against complement.
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              {mode === 'single'
                ? 'The donut splits total outcomes into the event occurring vs not occurring — it always fills to 100%.'
                : 'The donut shows the chance both events occur together vs not both — independence assumed.'}
            </p>
          </div>
        </div>
      }
    />
  );
}
