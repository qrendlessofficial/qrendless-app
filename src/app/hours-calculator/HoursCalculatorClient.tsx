'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Input } from '@/components/ui/input';
import { ChartLabel, CompareBars, CHART_PRIMARY, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Hourglass, Clock, Receipt, CalendarDays } from '@/components/shared/sprite-icons';

/**
 * Hours Calculator — 3-row timesheet.
 *
 * Per row: worked = (out − in) − break, in minutes; if out < in the shift
 * crosses midnight and 1440 minutes are added (overnight chip). Rows with a
 * break longer than the shift are flagged. Totals sum paid minutes; the
 * decimal total is minutes ÷ 60 and overtime is max(0, worked − threshold)
 * per row against the daily threshold input.
 */

interface Props { faqs: { q: string; a: string }[] }

const pad2 = (n: number): string => String(n).padStart(2, '0');

function parseTime(s: string): number | null {
  const m = s.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

const fmtDec = (v: number, frac = 2): string =>
  Number.isFinite(v) ? new Intl.NumberFormat('en-US', { maximumFractionDigits: frac }).format(v) : '—';

type RowRes =
  | { state: 'incomplete' }
  | { state: 'invalid' }
  | { state: 'ok'; workedMin: number; overnight: boolean; otMin: number };

const FEATURES = [
  { icon: Hourglass, title: 'Three Days at a Glance', desc: 'A ready 3-row timesheet — 09:00→17:00, 08:45→17:30, 10:00→16:30 — already totals 22 paid hours so you can verify the math before entering your own shifts.' },
  { icon: Clock, title: 'Overnight Shifts Handled', desc: 'An out time earlier than the in time is treated as a midnight crossing: 22:00→06:00 minus a 30-minute break computes 7.5 hours and gets an "overnight" chip.' },
  { icon: Receipt, title: 'Overtime vs Threshold', desc: 'Set a daily threshold (8 h by default) and each row reports its own overtime — max(0, worked − threshold) — instead of letting long days cancel short ones.' },
  { icon: CalendarDays, title: 'Decimal + h:mm Together', desc: 'Every total appears both as a decimal (22 h for payroll math) and as h:mm (22:00 for schedules), derived from the exact same minute count.' },
];

const HOW_IT_WORKS = [
  { icon: Clock, title: '1. Enter Each Shift', desc: 'Fill the in time, out time, and unpaid break minutes for up to three days. Rows update the totals the moment you type.' },
  { icon: Receipt, title: '2. Set the Overtime Threshold', desc: 'Adjust the h/day threshold to your policy — 8 is standard — and overtime appears per row, not averaged across the period.' },
  { icon: Hourglass, title: '3. Read the Totals', desc: 'Get decimal hours, h:mm, total overtime, and the daily average, with a bar chart comparing paid hours across the three days.' },
];

export default function HoursCalculatorClient({ faqs }: Props) {
  const [rows, setRows] = useState([
    { in: '09:00', out: '17:00', brk: '30' },
    { in: '08:45', out: '17:30', brk: '45' },
    { in: '10:00', out: '16:30', brk: '0' },
  ]);
  const [thresholdS, setThresholdS] = useState('8');

  const threshold = Number(thresholdS);
  const thresholdOk = thresholdS.trim() !== '' && Number.isFinite(threshold) && threshold >= 0 && threshold <= 24;

  const rowResults = useMemo<RowRes[]>(() => {
    return rows.map((r) => {
      const inMin = parseTime(r.in);
      const outMin = parseTime(r.out);
      const brk = r.brk.trim() === '' ? 0 : Number(r.brk);
      if ((inMin === null && r.in.trim() === '') && (outMin === null && r.out.trim() === '')) return { state: 'incomplete' };
      if (inMin === null || outMin === null || !Number.isFinite(brk) || brk < 0) return { state: 'invalid' };
      let worked = outMin - inMin;
      const overnight = outMin < inMin;
      if (overnight) worked += 1440;
      return { state: 'ok', workedMin: worked - brk, overnight, otMin: 0 };
    });
  }, [rows]);

  const totals = useMemo(() => {
    let paidMin = 0;
    let otMin = 0;
    let validRows = 0;
    rowResults.forEach((r) => {
      if (r.state !== 'ok' || r.workedMin < 0) return;
      validRows++;
      paidMin += r.workedMin;
      if (thresholdOk && r.workedMin > 0) {
        otMin += Math.max(0, r.workedMin / 60 - threshold) * 60;
      }
    });
    return {
      anyValid: validRows > 0,
      paidMin,
      dec: paidMin / 60,
      hm: `${Math.floor(paidMin / 60)}:${pad2(paidMin % 60)}`,
      otDec: otMin / 60,
      avg: validRows > 0 ? paidMin / 60 / validRows : 0,
      validRows,
    };
  }, [rowResults, thresholdOk, threshold]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Hours Calculator"
      seoTitle="Hours Calculator"
      seoDescription="Timesheet hours across three days with break deductions, overnight shifts, and daily overtime."
      icon={Hourglass}
      statusNote="100% on-device"
      tagline="Worked hours per day minus unpaid breaks — totals in decimal and h:mm, with per-row overtime."
      features={FEATURES}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — timesheet rows + totals */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Threshold */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[220px_1fr] sm:items-end">
                <div>
                  <label htmlFor="hours-threshold" className={labelCls}>Overtime Threshold (h/day)</label>
                  <NumberInput id="hours-threshold" type="number" inputMode="decimal" min={0} max={24} step="0.25" className={inputCls} value={thresholdS} onChange={(e) => setThresholdS(e.target.value)} aria-label="Daily overtime threshold in hours" />
                </div>
                {!thresholdOk && (
                  <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-[12px] font-semibold text-red-500 sm:mb-0.5">
                    Threshold must be between 0 and 24 hours — overtime is paused until it is fixed.
                  </p>
                )}
              </div>

              {/* Rows */}
              <div className="space-y-3">
                {rows.map((r, i) => {
                  const rr = rowResults[i];
                  const otDec = rr.state === 'ok' && rr.workedMin >= 0 && thresholdOk ? Math.max(0, rr.workedMin / 60 - threshold) : 0;
                  return (
                    <div key={i} className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Day {i + 1}</span>
                        {rr.state === 'ok' && rr.overnight && (
                          <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">Overnight</span>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label htmlFor={`hours-in-${i}`} className="mb-1 block text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/70">In</label>
                          <Input id={`hours-in-${i}`} type="time" value={r.in} onChange={(e) => setRows((prev) => prev.map((p, j) => (j === i ? { ...p, in: e.target.value } : p)))} className={`${inputCls} text-center`} aria-label={`Day ${i + 1} in time`} />
                        </div>
                        <div>
                          <label htmlFor={`hours-out-${i}`} className="mb-1 block text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/70">Out</label>
                          <Input id={`hours-out-${i}`} type="time" value={r.out} onChange={(e) => setRows((prev) => prev.map((p, j) => (j === i ? { ...p, out: e.target.value } : p)))} className={`${inputCls} text-center`} aria-label={`Day ${i + 1} out time`} />
                        </div>
                        <div>
                          <label htmlFor={`hours-brk-${i}`} className="mb-1 block text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/70">Break (min)</label>
                          <NumberInput id={`hours-brk-${i}`} type="number" inputMode="numeric" min={0} step="1" className={`${inputCls} text-center`} value={r.brk} onChange={(e) => setRows((prev) => prev.map((p, j) => (j === i ? { ...p, brk: e.target.value } : p)))} aria-label={`Day ${i + 1} break minutes`} />
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        {rr.state === 'ok' && rr.workedMin >= 0 ? (
                          <>
                            <span className="text-[12px] text-muted-foreground">
                              Worked <span className="font-mono font-bold text-foreground">{Math.floor(rr.workedMin / 60)}:{pad2(rr.workedMin % 60)}</span> ({fmtDec(rr.workedMin / 60)} h)
                            </span>
                            <span className={`text-[11px] font-bold ${otDec > 0 ? 'text-signal' : 'text-muted-foreground'}`}>
                              OT {otDec > 0 ? `+${fmtDec(otDec)} h` : '0 h'}
                            </span>
                          </>
                        ) : rr.state === 'ok' && rr.workedMin < 0 ? (
                          <span className="text-[12px] font-semibold text-red-500">Break is longer than the shift — fix the times or the break.</span>
                        ) : rr.state === 'invalid' ? (
                          <span className="text-[12px] font-semibold text-red-500">Invalid time or break — this row is excluded from totals.</span>
                        ) : (
                          <span className="text-[12px] text-muted-foreground">Enter the in and out times to compute this day.</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Totals */}
              <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4 sm:grid-cols-4">
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Total (decimal)</div>
                  <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-signal">{totals.anyValid ? fmtDec(totals.dec) : '—'} h</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Total h:mm</div>
                  <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{totals.anyValid ? totals.hm : '—'}</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Total Overtime</div>
                  <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{totals.anyValid ? fmtDec(totals.otDec) : '—'} h</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Daily Average</div>
                  <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{totals.anyValid ? fmtDec(totals.avg) : '—'} h</div>
                </div>
              </div>

              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                Paid minutes = (out − in) − break per row{totals.validRows < 3 && totals.anyValid ? ` — summed over ${totals.validRows} valid row${totals.validRows === 1 ? '' : 's'}` : ''}; overtime is charged per day against the {thresholdOk ? `${fmtDec(threshold)} h` : '—'} threshold.
              </p>
            </div>
          </div>

          {/* RIGHT — hours per row */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Hours per Day</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {totals.anyValid ? (
                <CompareBars
                  ariaLabel={`Paid hours per day: ${rowResults.map((r, i) => (r.state === 'ok' && r.workedMin >= 0 ? `day ${i + 1}: ${fmtDec(r.workedMin / 60)} hours` : `day ${i + 1}: no data`)).join(', ')}`}
                  rows={rowResults.map((r, i) => {
                    const ok = r.state === 'ok' && r.workedMin >= 0;
                    const dec = r.state === 'ok' && r.workedMin >= 0 ? r.workedMin / 60 : 0;
                    const ot = ok && thresholdOk ? Math.max(0, dec - threshold) : 0;
                    return {
                      label: `Day ${i + 1}${ot > 0 ? ' · OT' : ''}`,
                      value: Math.max(0, dec),
                      formatted: ok ? `${fmtDec(dec)} h` : '—',
                      color: ot > 0 ? CHART_SIGNAL : CHART_PRIMARY,
                    };
                  })}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Fill at least one shift to compare paid hours across the three days.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Bars show paid hours (shift minus break); rows exceeding the {thresholdOk ? `${fmtDec(threshold)} h` : '—'} daily threshold are highlighted as overtime.
            </p>
          </div>
        </div>
      }
    />
  );
}
