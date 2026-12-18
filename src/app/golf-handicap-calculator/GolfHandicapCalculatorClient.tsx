'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui/table';
import { CircleDot, Award, Sigma, TrendingUp, Check } from '@/components/shared/sprite-icons';

/**
 * Golf Handicap Calculator — WHS five-round shortcut. 100% browser-based pure JS math.
 *
 * Score differential per round:  diff = (gross − course rating) × 113 ÷ slope rating
 *   (113 is the standard slope; e.g. (85 − 72.5) × 113 ÷ 131 = 10.78)
 * Handicap index (5-round shortcut): average of the LOWEST 2 differentials × 0.96
 *   (full WHS uses best 8 of 20 — documented honestly in the FAQ).
 * Course handicap: round(index × slope ÷ 113).
 */

interface RoundRow {
  round: number;
  gross: number | null;
  diff: number | null;
  used: boolean;
}

type Calc =
  | { ok: false; rounds: RoundRow[]; reason: string }
  | {
      ok: true;
      rounds: RoundRow[];
      index: number;
      course: number;
      best: number;
      worst: number;
      avg: number;
      lowTwo: [number, number];
    };

function fmtDiff(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return n.toFixed(2);
}

const HOW_IT_WORKS = [
  { icon: Award, title: '1. Enter Course Data', desc: 'Copy the course rating and slope rating straight off the scorecard for the tees you played — 72.5 / 131 is a typical municipal setup.' },
  { icon: Sigma, title: '2. Add Five Gross Scores', desc: 'Type each round\'s gross strokes. No ESC or net adjustments needed here — the differential formula handles course difficulty.' },
  { icon: TrendingUp, title: '3. Read Index & Course Strokes', desc: 'See the index (one decimal) plus the strokes you get on this course, with the counting differentials highlighted in the table.' },
];

export default function GolfHandicapCalculatorClient({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [rating, setRating] = useState<number>(72.5);
  const [slope, setSlope] = useState<number>(131);
  const [scores, setScores] = useState<number[]>([85, 88, 82, 90, 84]);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const setScore = (i: number, v: number) => {
    setScores((prev) => prev.map((s, idx) => (idx === i ? v : s)));
  };

  const calc: Calc = useMemo<Calc>(() => {
    const validScore = (v: number) => isFinite(v) && v > 0 && v <= 300;
    const ratingOK = isFinite(rating) && rating > 0 && rating <= 100;
    const slopeOK = isFinite(slope) && slope >= 55 && slope <= 155;

    if (!ratingOK || !slopeOK) {
      return {
        ok: false,
        rounds: [],
        reason: !ratingOK
          ? 'Enter a course rating between 1 and 100 (e.g. 72.5 from your scorecard).'
          : 'Enter a slope rating between 55 and 155 (e.g. 131).',
      };
    }

    const rounds: RoundRow[] = scores.map((s, i) => ({
      round: i + 1,
      gross: validScore(s) ? s : null,
      diff: validScore(s) ? ((s - rating) * 113) / slope : null,
      used: false,
    }));

    const valid = rounds.filter((r) => r.diff !== null) as { round: number; gross: number; diff: number }[];
    if (valid.length < 2) {
      return {
        ok: false,
        rounds,
        reason: 'Enter at least two valid gross scores — the shortcut averages your lowest two differentials.',
      };
    }

    const sorted = [...valid].sort((a, b) => a.diff - b.diff);
    const usedRounds = new Set([sorted[0].round, sorted[1].round]);
    for (const r of rounds) r.used = usedRounds.has(r.round);

    const lowTwo: [number, number] = [sorted[0].diff, sorted[1].diff];
    const index = ((lowTwo[0] + lowTwo[1]) / 2) * 0.96;
    const course = Math.round((index * slope) / 113);

    const diffs = valid.map((r) => r.diff);
    return {
      ok: true,
      rounds,
      index,
      course,
      best: Math.min(...diffs),
      worst: Math.max(...diffs),
      avg: diffs.reduce((a, b) => a + b, 0) / diffs.length,
      lowTwo,
    };
  }, [rating, slope, scores]);

  return (
    <GeneratorToolShell toolFirst={true} bareTool={true}
      title="Golf Handicap Calculator"
      seoTitle="Golf Handicap Calculator"
      seoDescription="Free golf handicap calculator using the WHS method. Enter course rating, slope and five gross scores to get score differentials, a handicap index (lowest 2 × 0.96) and your course handicap — all computed on-device."
      icon={CircleDot}
      statusNote="100% on-device"
      tagline="Score differentials, index and course strokes from five rounds — WHS-style."
      features={[
        { icon: CircleDot, title: 'Five-Round WHS Shortcut', desc: 'Averages your lowest 2 differentials × 0.96 — the documented shortcut for short score histories — and says so plainly instead of pretending to run the full best-8-of-20 rule.' },
        { icon: Award, title: 'Course Handicap Strokes', desc: 'Translates your index into strokes for your course: index × slope ÷ 113, rounded — an 8.7 index plays to about 10 on a slope-131 course.' },
        { icon: Sigma, title: 'Differential Table', desc: 'Every round shows gross score, computed differential and a checkmark on the two rounds that actually set your index.' },
        { icon: TrendingUp, title: 'Live Recalculation', desc: 'Replace any gross score and the differentials, index, course strokes and comparison bars update instantly — no submit button.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Course rating + slope */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="golf-rating" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Course Rating</label>
                  <NumberInput
                    id="golf-rating"
                    type="number" inputMode="decimal" step={0.1} min={1} max={100}
                    value={rating || ''}
                    onChange={(e) => setRating(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="72.5"
                  />
                </div>
                <div>
                  <label htmlFor="golf-slope" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Slope Rating</label>
                  <NumberInput
                    id="golf-slope"
                    type="number" inputMode="numeric" step={1} min={55} max={155}
                    value={slope || ''}
                    onChange={(e) => setSlope(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="131"
                  />
                </div>
              </div>

              {/* Five gross scores */}
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5">Gross Scores — Last 5 Rounds</div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                  {scores.map((s, i) => (
                    <div key={i}>
                      <label htmlFor={`golf-score-${i}`} className="mb-1 block text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Rd {i + 1}</label>
                      <NumberInput
                        id={`golf-score-${i}`}
                        type="number" inputMode="numeric" min={1} max={300}
                        value={s || ''}
                        onChange={(e) => setScore(i, parseNum(e.target.value))}
                        className="h-11 text-center font-semibold"
                        placeholder="85"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Results */}
              {!calc.ok ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[12px] font-medium text-red-600 dark:text-red-400">{calc.reason}</p>
                  {calc.rounds.length > 0 ? (
                    <p className="mt-1.5 text-[11px] text-red-600/80 dark:text-red-400/80">
                      Rounds with a valid gross score still show their differentials in the table below.
                    </p>
                  ) : null}
                </div>
              ) : (
                <>
                  {/* Index + course handicap */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-4 py-4 text-center">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Handicap Index</div>
                      <div className="mt-1 text-4xl font-extrabold tracking-tight text-signal tabular-nums">{calc.index.toFixed(1)}</div>
                      <div className="mt-1 text-[9px] text-muted-foreground/70">lowest 2 avg × 0.96</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-4 py-4 text-center">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Course Handicap</div>
                      <div className="mt-1 text-4xl font-extrabold tracking-tight text-foreground tabular-nums">{calc.course}</div>
                      <div className="mt-1 text-[9px] text-muted-foreground/70">strokes on slope {slope || '—'}</div>
                    </div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Best Diff</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtDiff(calc.best)}</div>
                      <div className="text-[9px] text-muted-foreground/70">counts</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Avg Diff</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtDiff(calc.avg)}</div>
                      <div className="text-[9px] text-muted-foreground/70">all {calc.rounds.filter((r) => r.diff !== null).length} rounds</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Worst Diff</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtDiff(calc.worst)}</div>
                      <div className="text-[9px] text-muted-foreground/70">ignored by the rule</div>
                    </div>
                  </div>

                  {/* Differentials table */}
                  <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
                    <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-foreground">
                      <Sigma className="h-3.5 w-3.5 text-signal" aria-hidden="true" />
                      Score differentials
                    </div>
                    <div className="overflow-hidden rounded-md border border-border/40">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="h-8 text-[10px]">Round</TableHead>
                            <TableHead className="h-8 text-[10px]">Gross</TableHead>
                            <TableHead className="h-8 text-[10px]">Differential</TableHead>
                            <TableHead className="h-8 text-[10px]">Counts</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {calc.rounds.map((r) => (
                            <TableRow key={r.round} className={r.used ? 'bg-signal/10' : ''}>
                              <TableCell className="h-8 py-1 font-mono text-[11px] text-muted-foreground">Rd {r.round}</TableCell>
                              <TableCell className="h-8 py-1 font-mono text-[11px] tabular-nums text-foreground">{r.gross ?? '—'}</TableCell>
                              <TableCell className="h-8 py-1 font-mono text-[11px] font-bold tabular-nums text-foreground">{r.diff !== null ? fmtDiff(r.diff) : '—'}</TableCell>
                              <TableCell className="h-8 py-1">
                                {r.used ? (
                                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-signal">
                                    <Check className="h-3 w-3" aria-hidden="true" /> yes
                                  </span>
                                ) : (
                                  <span className="font-mono text-[10px] text-muted-foreground/60">—</span>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    With rating <span className="font-bold text-foreground">{rating || '—'}</span> and slope{' '}
                    <span className="font-bold text-foreground">{slope || '—'}</span>, each diff = (gross − rating) × 113 ÷ slope.
                    The lowest two (<span className="font-bold text-signal">{fmtDiff(calc.lowTwo[0])}</span> and{' '}
                    <span className="font-bold text-signal">{fmtDiff(calc.lowTwo[1])}</span>) average{' '}
                    <span className="font-bold text-foreground">{fmtDiff((calc.lowTwo[0] + calc.lowTwo[1]) / 2)}</span>; × 0.96 → index{' '}
                    <span className="font-bold text-signal">{calc.index.toFixed(1)}</span>. Course handicap = index × {slope} ÷ 113 →{' '}
                    <span className="font-bold text-foreground">{calc.course} strokes</span>.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live differential bars */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Differentials by Round</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={
                  calc.ok
                    ? `Bar chart of score differentials: ${calc.rounds.map((r) => `round ${r.round} ${r.diff !== null ? fmtDiff(r.diff) : 'invalid'}`).join(', ')}; the lowest two are highlighted`
                    : 'Bar chart waiting for valid scores'
                }
                rows={calc.rounds.map((r) => ({
                  label: `Round ${r.round}`,
                  value: r.diff ?? 0,
                  formatted: r.diff !== null ? fmtDiff(r.diff) : '—',
                  color: r.used ? CHART_SIGNAL : CHART_PRIMARY,
                }))}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              {calc.ok ? (
                <>Orange bars are the lowest two differentials — they alone set the index. Lower is better; a bigger slope means a harder course for a bogey golfer.</>
              ) : (
                <>Bars fill in as you enter each gross score: diff = (gross − rating) × 113 ÷ slope. The two lowest set the index.</>
              )}
            </p>
          </div>
        </div>
      }
    />
  );
}
