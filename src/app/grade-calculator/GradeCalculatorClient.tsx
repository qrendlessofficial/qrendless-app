'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED } from '@/components/shared/ToolCharts';
import { Award, GraduationCap, BookOpen, Percent } from '@/components/shared/sprite-icons';

/**
 * Grade Calculator — two independent modes on one page.
 *
 * (a) Weighted current grade over up to 6 assignment rows:
 *       grade = Σ(score_i × weight_i) / Σ(weight_i)   (rows with blanks are skipped)
 *     Letter mapping: A ≥ 90, B ≥ 80, C ≥ 70, D ≥ 60, else F.
 *
 * (b) Final exam score needed to reach a target course grade:
 *       needed = (desired − current × (1 − w)) / w    w = final weight / 100
 *     Guards: w ≤ 0 → em dash; needed ≤ 0 → already secured;
 *             needed > 100 → unreachable (flagged red).
 */

interface Row {
  name: string;
  score: string;
  weight: string;
}

const BLANK_ROW: Row = { name: '', score: '', weight: '' };

function letterFor(pct: number): { letter: string; cls: string } {
  if (pct >= 90) return { letter: 'A', cls: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' };
  if (pct >= 80) return { letter: 'B', cls: 'border-border bg-muted/50 text-foreground' };
  if (pct >= 70) return { letter: 'C', cls: 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400' };
  if (pct >= 60) return { letter: 'D', cls: 'border-orange-500/30 bg-orange-500/10 text-orange-600 dark:text-orange-400' };
  return { letter: 'F', cls: 'border-red-500/30 bg-red-500/10 text-red-500' };
}

const BAR_COLORS = [CHART_SIGNAL, CHART_PRIMARY, CHART_INK, CHART_MUTED, CHART_SIGNAL, CHART_PRIMARY];

interface Props {
  faqs: { q: string; a: string }[];
}

export default function GradeCalculatorClient({ faqs }: Props) {
  const [rows, setRows] = useState<Row[]>([
    { name: 'Homework avg', score: '90', weight: '20' },
    { name: 'Quizzes', score: '85', weight: '15' },
    { name: 'Midterm exam', score: '78', weight: '25' },
    { name: 'Project', score: '92', weight: '10' },
    { ...BLANK_ROW },
    { ...BLANK_ROW },
  ]);

  // Section (b) inputs — independent of section (a).
  const [currentGrade, setCurrentGrade] = useState(78);
  const [desiredGrade, setDesiredGrade] = useState(85);
  const [finalWeight, setFinalWeight] = useState(40);

  const updateRow = (i: number, patch: Partial<Row>) => {
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  };

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  // (a) weighted grade over rows that have both a score and a weight
  const currentCalc = useMemo(() => {
    let wSum = 0;
    let swSum = 0;
    const scored: { label: string; score: number }[] = [];
    rows.forEach((r, i) => {
      const s = parseFloat(r.score);
      const w = parseFloat(r.weight);
      if (isFinite(s) && isFinite(w) && w > 0) {
        wSum += w;
        swSum += s * w;
        scored.push({ label: r.name.trim() || `Assignment ${i + 1}`, score: s });
      }
    });
    const grade = wSum > 0 ? swSum / wSum : null;
    return { wSum, grade, scored };
  }, [rows]);

  // (b) final exam score needed
  const neededScore = useMemo((): number | null => {
    const w = finalWeight / 100;
    if (w <= 0 || !isFinite(currentGrade) || !isFinite(desiredGrade)) return null;
    return (desiredGrade - currentGrade * (1 - w)) / w;
  }, [currentGrade, desiredGrade, finalWeight]);

  const grade = currentCalc.grade;
  const letter = grade != null ? letterFor(grade) : null;
  const weightOff = currentCalc.wSum > 0 && Math.abs(currentCalc.wSum - 100) > 0.01;

  // Needed-score status: 0 = achievable, 1 = already secured, -1 = unreachable
  const neededStatus = neededScore == null ? null : neededScore <= 0 ? 1 : neededScore > 100 ? -1 : 0;

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Grade Calculator"
      seoTitle="Grade Calculator"
      seoDescription="Weighted current grade from up to six assignments, plus the final-exam score needed to hit any target grade."
      icon={Award}
      statusNote="100% on-device"
      tagline="Weighted current grade and the final-exam score needed to reach your target."
      features={[
        {
          icon: Award,
          title: 'Two Modes in One Tool',
          desc: 'Compute your weighted grade so far from up to 6 assignments, or solve for the exact final-exam score that lands a target course grade.',
        },
        {
          icon: GraduationCap,
          title: 'Six Weighted Rows',
          desc: 'Name each assignment, enter its score and weight. Blank rows are ignored automatically, so mid-semester grades work with partial data.',
        },
        {
          icon: BookOpen,
          title: 'A–F Letter Chip',
          desc: 'Instant letter mapping — A at 90+, B at 80+, C at 70+, D at 60+, F below — shown as a color-coded chip beside the percentage.',
        },
        {
          icon: Percent,
          title: 'Weight-Sum Warning',
          desc: 'A live chip shows Σ weights and flags anything other than 100% — the most common source of wrong grade math on weighted syllabi.',
        },
      ]}
      faqs={faqs}
      howItWorks={[
        {
          icon: GraduationCap,
          title: '1. Enter Your Assignments',
          desc: 'Fill in a name, score, and weight for each graded item. The pre-filled example rows show the pattern; blanks are skipped in the average.',
        },
        {
          icon: BookOpen,
          title: '2. Check the Weight Total',
          desc: 'The Σ chip should read 100%. It warns in amber otherwise — the grade stays a valid weighted average, but true course grades divide by 100.',
        },
        {
          icon: Percent,
          title: '3. Plan the Final Exam',
          desc: 'Enter your current grade, the course grade you want, and the final weight to see the exact exam score the target requires.',
        },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — both modes stacked */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* (a) header + weight-sum chip */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Current Grade — Weighted</div>
                {currentCalc.wSum > 0 && (
                  <span
                    className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
                      weightOff
                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    Σ {currentCalc.wSum % 1 === 0 ? currentCalc.wSum : currentCalc.wSum.toFixed(1)}%
                    {weightOff ? ' — should total 100' : ' — OK'}
                  </span>
                )}
              </div>

              {/* Column headers */}
              <div className="grid grid-cols-[1fr,4.5rem,4.5rem] gap-2">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Name</div>
                <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground text-center">Score %</div>
                <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground text-center">Weight %</div>
              </div>

              {/* 6 assignment rows */}
              <div className="space-y-2">
                {rows.map((r, i) => (
                  <div key={i} className="grid grid-cols-[1fr,4.5rem,4.5rem] gap-2">
                    <Input
                      type="text"
                      value={r.name}
                      onChange={(e) => updateRow(i, { name: e.target.value })}
                      placeholder={`Assignment ${i + 1}`}
                      aria-label={`Assignment ${i + 1} name`}
                      className="h-9 text-sm"
                    />
                    <NumberInput
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={100}
                      step="0.1"
                      value={r.score}
                      onChange={(e) => updateRow(i, { score: e.target.value })}
                      placeholder="0"
                      aria-label={`Assignment ${i + 1} score percent`}
                      className="h-9 text-center text-sm"
                    />
                    <NumberInput
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={100}
                      step="0.5"
                      value={r.weight}
                      onChange={(e) => updateRow(i, { weight: e.target.value })}
                      placeholder="0"
                      aria-label={`Assignment ${i + 1} weight percent`}
                      className="h-9 text-center text-sm"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2">
                <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={() => setRows(rows.map(() => ({ ...BLANK_ROW })))}>
                  Clear all rows
                </Button>
                <span className="text-[10px] text-muted-foreground">A 90+ · B 80+ · C 70+ · D 60+ · F</span>
              </div>

              {/* (a) result */}
              {grade != null && letter ? (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3">
                  <div>
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Weighted Grade</div>
                    <div className="text-2xl font-bold text-signal tabular-nums leading-tight">{grade.toFixed(2)}%</div>
                    <div className="text-[10px] text-muted-foreground">Σ score × weight ÷ Σ weight</div>
                  </div>
                  <span className={`inline-flex h-12 w-12 items-center justify-center rounded-xl border text-2xl font-bold ${letter.cls}`} aria-label={`Letter grade ${letter.letter}`}>
                    {letter.letter}
                  </span>
                </div>
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-4 text-center">
                  <p className="text-sm text-muted-foreground">Enter at least one assignment with a score and a weight to see your grade.</p>
                </div>
              )}

              {/* (b) final exam needed */}
              <div className="border-t border-border pt-4 space-y-3">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Final Exam Needed</div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="gc-current" className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground mb-1 block">
                      Current %
                    </label>
                    <NumberInput
                      id="gc-current"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={100}
                      step="0.1"
                      value={currentGrade || ''}
                      onChange={(e) => setCurrentGrade(parseNum(e.target.value))}
                      aria-label="Current grade percent"
                      className="h-9 text-center text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="gc-desired" className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground mb-1 block">
                      Target %
                    </label>
                    <NumberInput
                      id="gc-desired"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={100}
                      step="0.1"
                      value={desiredGrade || ''}
                      onChange={(e) => setDesiredGrade(parseNum(e.target.value))}
                      aria-label="Desired course grade percent"
                      className="h-9 text-center text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="gc-weight" className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground mb-1 block">
                      Final wt %
                    </label>
                    <NumberInput
                      id="gc-weight"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={100}
                      step="1"
                      value={finalWeight || ''}
                      onChange={(e) => setFinalWeight(parseNum(e.target.value))}
                      aria-label="Final exam weight percent"
                      className="h-9 text-center text-sm"
                    />
                  </div>
                </div>

                {neededScore == null ? (
                  <div className="rounded-lg border border-border/60 bg-muted/30 px-3.5 py-3 text-center text-sm text-muted-foreground">
                    Enter a final weight above 0% to solve for the needed exam score.
                  </div>
                ) : (
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Needed on the Final</div>
                        <div className="text-2xl font-bold tabular-nums leading-tight text-signal">
                          {neededStatus === -1 ? `>100% (${neededScore.toFixed(1)}%)` : `${neededScore.toFixed(1)}%`}
                        </div>
                      </div>
                      {neededStatus === 1 && (
                        <span className="inline-flex items-center rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                          ALREADY SECURED
                        </span>
                      )}
                      {neededStatus === 0 && (
                        <span className="inline-flex items-center rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                          ACHIEVABLE
                        </span>
                      )}
                      {neededStatus === -1 && (
                        <span className="inline-flex items-center rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1 font-mono text-[10px] font-bold text-red-500">
                          NOT REACHABLE
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                      {neededStatus === 1
                        ? 'Any final-exam score keeps you at or above the target — the math already works out.'
                        : neededStatus === -1
                          ? 'Even a perfect 100% exam cannot reach this target at the current weight. Raise earlier grades, or lower the target.'
                          : 'Score at or above this on the final exam to land your target course grade.'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT — assignment score comparison */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {currentCalc.scored.length > 0 ? (
                <CompareBars
                  ariaLabel={`Assignment score comparison: ${currentCalc.scored.map((s) => `${s.label} ${s.score}%`).join(', ')}`}
                  rows={currentCalc.scored.map((s, i) => ({
                    label: s.label,
                    value: Math.max(0, s.score),
                    formatted: `${s.score}%`,
                    color: BAR_COLORS[i % BAR_COLORS.length],
                  }))}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">
                  Enter at least one assignment with a score and weight to plot the breakdown.
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit the rows — bars compare the score of every graded assignment side by side.
            </p>
          </div>
        </div>
      }
    />
  );
}
