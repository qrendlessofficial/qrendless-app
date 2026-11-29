'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED } from '@/components/shared/ToolCharts';
import { CalendarRange, Hourglass, Clock, Sigma } from '@/components/shared/sprite-icons';

/**
 * Time Duration Calculator — span between two datetimes, in every unit.
 *
 * msDiff = end − start (guard: end < start → red state).
 * Full breakdown: floor/remainder chain over whole seconds
 *   days = ⌊s/86400⌋, hours = ⌊s%86400/3600⌋, minutes = ⌊s%3600/60⌋, s %= 60.
 * Decimal totals: days = ms/86.4M, hours = ms/3.6M, minutes = ms/60k, seconds = ⌊ms/1000⌋.
 * Weeks+days: weeks = ⌊days/7⌋ + remainder. Business days: Mon–Fri calendar
 * dates from start through end INCLUSIVE (noted on the card, holidays excluded).
 * Chart bars are log10-scaled because the units differ by 60×/24× steps.
 */

interface Props { faqs: { q: string; a: string }[] }

const fmtInt = (v: number): string => Math.round(v).toLocaleString('en-US');
const fmtDec = (v: number, frac = 2): string =>
  Number.isFinite(v) ? new Intl.NumberFormat('en-US', { maximumFractionDigits: frac }).format(v) : '—';

const DAY_FMT = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

function parseDt(s: string): Date | null {
  const m = s.trim().match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]), h = Number(m[4]), mi = Number(m[5]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return null;
  const dt = new Date(y, mo - 1, d, h, mi);
  // Roundtrip rejects impossible dates (e.g. Feb 30).
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return dt;
}

function businessDaysInclusive(start: Date, end: Date): number {
  const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  let count = 0;
  let guard = 0;
  const cur = new Date(s);
  while (cur.getTime() <= e.getTime() && guard < 100000) {
    const dow = cur.getDay();
    if (dow >= 1 && dow <= 5) count++;
    cur.setDate(cur.getDate() + 1);
    guard++;
  }
  return count;
}

const FEATURES = [
  { icon: CalendarRange, title: 'Start & End, One Step', desc: 'Two datetime-local fields replace manual unit entry — the defaults (Mon Jan 6, 9:00 → Fri Jan 17, 18:30, 2025) resolve instantly to 11 days 9 h 30 m 0 s.' },
  { icon: Hourglass, title: 'Every Unit Simultaneously', desc: 'Full days/hours/minutes/seconds breakdown plus decimal totals in days, hours, minutes, seconds, and a weeks+days form — 1 week, 4 days, 9 h 30 m — all from one millisecond count.' },
  { icon: Clock, title: 'Business Days Counted', desc: 'Mon–Fri calendar dates between the two dates, inclusive of both endpoints — 10 for the defaults — so partial first and last days are never silently dropped.' },
  { icon: Sigma, title: 'Honest Log-Scale Bars', desc: 'Seconds outnumber days 86,400-to-1, so the comparison chart scales bar lengths logarithmically while the labels always show the true unscaled values.' },
];

const HOW_IT_WORKS = [
  { icon: CalendarRange, title: '1. Set Start & End', desc: 'Pick both datetimes — date and time, minute precision. Reversed ranges are caught immediately with a red state.' },
  { icon: Hourglass, title: '2. Read the Full Breakdown', desc: 'Get the floor/remainder split into days, hours, minutes, seconds, plus decimal totals and the weeks+days form in the same view.' },
  { icon: Clock, title: '3. Check Business Days', desc: 'See how many Mon–Fri calendar dates the span covers, inclusive of both endpoint days, for planning and payroll estimates.' },
];

type Res =
  | { state: 'incomplete' }
  | { state: 'invalid' }
  | { state: 'reversed' }
  | {
      state: 'ok';
      totalSec: number;
      days: number; hours: number; minutes: number; seconds: number;
      decDays: number; totalHours: number; totalMinutes: number;
      weeks: number; remDays: number;
      biz: number;
      start: Date; end: Date;
    };

export default function TimeDurationCalculatorClient({ faqs }: Props) {
  const [startS, setStartS] = useState('2025-01-06T09:00');
  const [endS, setEndS] = useState('2025-01-17T18:30');

  const res = useMemo<Res>(() => {
    if (startS.trim() === '' || endS.trim() === '') return { state: 'incomplete' };
    const start = parseDt(startS);
    const end = parseDt(endS);
    if (!start || !end) return { state: 'invalid' };
    const ms = end.getTime() - start.getTime();
    if (ms < 0) return { state: 'reversed' };

    const totalSec = Math.floor(ms / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    return {
      state: 'ok',
      totalSec,
      days, hours, minutes, seconds,
      decDays: ms / 86400000,
      totalHours: ms / 3600000,
      totalMinutes: ms / 60000,
      weeks: Math.floor(days / 7),
      remDays: days % 7,
      biz: businessDaysInclusive(start, end),
      start, end,
    };
  }, [startS, endS]);

  // Log-scaled bar lengths — units differ by 60× and 24× steps, so linear bars
  // for days would be invisible next to seconds. Labels stay real.
  const chartRows = res.state === 'ok'
    ? [
        { label: 'Total Seconds', raw: Math.max(0, res.totalSec), formatted: fmtInt(res.totalSec), color: CHART_SIGNAL },
        { label: 'Total Minutes', raw: Math.max(0, res.totalMinutes), formatted: fmtDec(res.totalMinutes, 1), color: CHART_PRIMARY },
        { label: 'Total Hours', raw: Math.max(0, res.totalHours), formatted: fmtDec(res.totalHours), color: CHART_MUTED },
        { label: 'Total Days', raw: Math.max(0, res.decDays), formatted: fmtDec(res.decDays), color: CHART_INK },
      ].map((r) => ({ label: r.label, value: Math.log10(r.raw + 1), formatted: r.formatted, color: r.color }))
    : [];

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Time Duration Calculator"
      seoTitle="Time Duration Calculator"
      seoDescription="Duration between two datetimes in days, hours, minutes, seconds, weeks, and business days."
      icon={CalendarRange}
      statusNote="100% on-device"
      tagline="The span between two moments in every unit at once — breakdown, decimal totals, weeks, and business days."
      features={FEATURES}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + duration results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Inputs */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="dur-start" className={labelCls}>Start</label>
                  <Input id="dur-start" type="datetime-local" value={startS} onChange={(e) => setStartS(e.target.value)} className={inputCls} aria-label="Start date and time" />
                </div>
                <div>
                  <label htmlFor="dur-end" className={labelCls}>End</label>
                  <Input id="dur-end" type="datetime-local" value={endS} onChange={(e) => setEndS(e.target.value)} className={inputCls} aria-label="End date and time" />
                </div>
              </div>

              {/* States */}
              {res.state === 'incomplete' && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <CalendarRange className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Pick both a start and an end datetime to measure the span.</p>
                </div>
              )}
              {res.state === 'invalid' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Both fields need valid datetimes (e.g. 2025-01-06 09:00).</p>
                </div>
              )}
              {res.state === 'reversed' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">The end must be after the start — swap the two fields to fix.</p>
                </div>
              )}

              {/* Results */}
              {res.state === 'ok' && (
                <>
                  {/* Full breakdown */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Full Breakdown</div>
                    <div className="flex items-end justify-center gap-3 sm:gap-4 flex-wrap">
                      {([
                        ['DAYS', res.days],
                        ['HOURS', res.hours],
                        ['MIN', res.minutes],
                        ['SEC', res.seconds],
                      ] as const).map(([lbl, v]) => (
                        <div key={lbl}>
                          <div className="text-2xl sm:text-3xl font-bold font-mono text-foreground leading-none">{v.toLocaleString('en-US')}</div>
                          <div className="text-[10px] text-muted-foreground font-semibold mt-1">{lbl}</div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2.5 font-mono text-[11px] text-muted-foreground">
                      {DAY_FMT.format(res.start)} → {DAY_FMT.format(res.end)}
                    </div>
                  </div>

                  {/* Decimal totals */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Total Days</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-signal">{fmtDec(res.decDays)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Total Hours</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{fmtDec(res.totalHours)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Total Minutes</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{fmtDec(res.totalMinutes, 1)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Total Seconds</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{fmtInt(res.totalSec)}</div>
                    </div>
                  </div>

                  {/* Weeks + days form */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Weeks + days form: <span className="font-mono font-bold text-foreground">
                      {res.weeks > 0 ? `${res.weeks} week${res.weeks === 1 ? '' : 's'}, ` : ''}
                      {res.remDays} day{res.remDays === 1 ? '' : 's'}
                    </span>{' '}
                    — plus <span className="font-mono font-bold text-foreground">{res.hours} h {res.minutes} m {res.seconds} s</span> remainder after the whole days.
                  </p>

                  {/* Business days */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Business days (Mon–Fri): <span className="font-bold text-signal">{fmtInt(res.biz)}</span> — counted on calendar dates from {DAY_FMT.format(res.start)} through {DAY_FMT.format(res.end)}, <span className="font-bold text-foreground">inclusive of both endpoint days</span> (partial first/last days still count). Weekends only — public holidays are not subtracted.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — log-scale unit comparison */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Unit Comparison — Log Scale</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {res.state === 'ok' ? (
                <CompareBars
                  ariaLabel={`Duration in four units (bar lengths log-scaled): ${fmtInt(res.totalSec)} seconds, ${fmtDec(res.totalMinutes, 1)} minutes, ${fmtDec(res.totalHours)} hours, ${fmtDec(res.decDays)} days`}
                  rows={chartRows}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">
                  Enter a valid start and end to compare the duration across seconds, minutes, hours, and days.
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Bars are log-scaled because the units differ by 60× and 24× steps — each label above shows the true, unscaled value.
            </p>
          </div>
        </div>
      }
    />
  );
}
