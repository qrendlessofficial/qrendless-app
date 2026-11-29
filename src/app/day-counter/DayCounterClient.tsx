'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { CalendarDays, Calendar, Hourglass, Sigma } from '@/components/shared/sprite-icons';

/**
 * Day Counter — counts calendar days, weekdays, weekend days and full weeks
 * between two dates by iterating day-by-day (pure JS Date math, no libraries).
 *
 * total     = inclusive ? (diffDays + 1) : diffDays      (end >= start)
 * weekday   = getDay() in 1..5 (Mon–Fri), weekend = getDay() 0 or 6
 * fullWeeks = floor(total / 7)
 * Guard: spans over 20,000 days are rejected with a red note instead of
 * hanging the browser tab.
 */

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const MAX_SPAN_DAYS = 20000;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_ABBR = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseDate(s: string): Date | null {
  if (!s) return null;
  const parts = s.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [y, m, d] = parts;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(y, m - 1, d);
  // Roundtrip check rejects invalid dates (e.g. Feb 30).
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return dt;
}

function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function fmtLong(d: Date): string {
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

type DayCountResult =
  | null
  | { kind: 'invalid' }
  | { kind: 'overflow' }
  | {
      kind: 'ok';
      total: number;
      weekdays: number;
      weekendDays: number;
      fullWeeks: number;
      perDow: number[];
      start: Date;
      end: Date;
    };

interface Props {
  faqs: { q: string; a: string }[];
}

export default function DayCounterClient({ faqs }: Props) {
  const now = new Date();
  const [startStr, setStartStr] = useState(toISODate(now));
  const [endStr, setEndStr] = useState(toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30)));
  const [inclusive, setInclusive] = useState(true);

  const result = useMemo((): DayCountResult => {
    const start = parseDate(startStr);
    const end = parseDate(endStr);
    if (!start || !end) return null;
    if (end.getTime() < start.getTime()) return { kind: 'invalid' };

    const diffDays = Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
    const count = inclusive ? diffDays + 1 : diffDays;
    if (count > MAX_SPAN_DAYS) return { kind: 'overflow' };

    const perDow = [0, 0, 0, 0, 0, 0, 0];
    let weekdays = 0;
    let weekendDays = 0;
    const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const last = inclusive ? end : new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1);
    while (cursor.getTime() <= last.getTime()) {
      const dow = cursor.getDay();
      perDow[dow] += 1;
      if (dow === 0 || dow === 6) weekendDays += 1;
      else weekdays += 1;
      cursor.setDate(cursor.getDate() + 1);
    }
    const total = weekdays + weekendDays;
    return {
      kind: 'ok',
      total,
      weekdays,
      weekendDays,
      fullWeeks: Math.floor(total / 7),
      perDow,
      start,
      end,
    };
  }, [startStr, endStr, inclusive]);

  const ok = result && result.kind === 'ok' ? result : null;

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Day Counter"
      seoTitle="Day Counter"
      seoDescription="Count total days, weekdays, weekend days, and full weeks between any two dates — with an inclusive end-date toggle."
      icon={CalendarDays}
      statusNote="100% on-device"
      tagline="Days, weekdays, weekend days, and full weeks between any two dates."
      features={[
        {
          icon: CalendarDays,
          title: 'Inclusive End-Date Toggle',
          desc: 'Decide whether the end date counts as a day. Default includes both endpoints, so a today-to-today-plus-30 range reads 31 days; switch it off for elapsed-day counting.',
        },
        {
          icon: Calendar,
          title: 'Weekday vs Weekend Split',
          desc: 'Every day in the range is classified as a Monday–Friday weekday or a Saturday–Sunday weekend day, with the exact number of each shown live.',
        },
        {
          icon: Hourglass,
          title: 'Full Weeks + Per-Weekday Counts',
          desc: 'See how many complete 7-day weeks fit in the span plus a Mon–Sun breakdown of every day — handy for scheduling recurring weekly events.',
        },
        {
          icon: Sigma,
          title: '20,000-Day Safety Guard',
          desc: 'Spans up to roughly 54 years are iterated day-by-day for exact results; anything longer is flagged with a red note instead of hanging the page.',
        },
      ]}
      faqs={faqs}
      howItWorks={[
        {
          icon: Calendar,
          title: '1. Set the Start Date',
          desc: 'Defaults to today. Change it to any past or future date — project kickoff, lease start, or trip departure.',
        },
        {
          icon: Hourglass,
          title: '2. Pick the End Date',
          desc: 'Defaults to 30 days from today. If the end date lands before the start date, a red note appears instead of a negative count.',
        },
        {
          icon: Sigma,
          title: '3. Read the Breakdown',
          desc: 'Total days, weekdays, weekend days, full weeks, and the per-weekday split update instantly with every edit — no Calculate button.',
        },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="dc-start" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Start Date
                  </label>
                  <Input id="dc-start" type="date" value={startStr} onChange={(e) => setStartStr(e.target.value)} className="h-11 text-sm" />
                </div>
                <div>
                  <label htmlFor="dc-end" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    End Date
                  </label>
                  <Input id="dc-end" type="date" value={endStr} onChange={(e) => setEndStr(e.target.value)} className="h-11 text-sm" />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
                <div className="min-w-0">
                  <div className="text-[12px] font-semibold text-foreground">Include the end date in the count</div>
                  <div className="text-[11px] leading-relaxed text-muted-foreground">
                    On = both endpoints count (today → today+30 reads 31 days). Off = the end date itself is excluded.
                  </div>
                </div>
                <Switch checked={inclusive} onCheckedChange={(v) => setInclusive(v === true)} aria-label="Include the end date in the count" />
              </div>

              {!result && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <CalendarDays className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Pick a start and end date to count the days between them.</p>
                </div>
              )}

              {result && result.kind === 'invalid' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">The end date must be on or after the start date.</p>
                </div>
              )}

              {result && result.kind === 'overflow' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">
                    Range exceeds the 20,000-day guard (about 54 years). Narrow the dates so the day-by-day count stays instant.
                  </p>
                </div>
              )}

              {ok && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <Hourglass className="h-3.5 w-3.5 text-muted-foreground mb-1" aria-hidden="true" />
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Total Days</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{ok.total.toLocaleString()}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground mb-1" aria-hidden="true" />
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Weekdays (Mon–Fri)</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{ok.weekdays.toLocaleString()}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <CalendarDays className="h-3.5 w-3.5 text-muted-foreground mb-1" aria-hidden="true" />
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Weekend Days (Sat–Sun)</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{ok.weekendDays.toLocaleString()}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <Sigma className="h-3.5 w-3.5 text-muted-foreground mb-1" aria-hidden="true" />
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Full Weeks</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{ok.fullWeeks.toLocaleString()}</div>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Per-Weekday Breakdown</div>
                    <div className="grid grid-cols-7 gap-1.5">
                      {[1, 2, 3, 4, 5, 6, 0].map((dow) => (
                        <div key={dow} className="rounded-lg border border-border/40 bg-muted/30 px-1 py-2 text-center">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">{DAY_ABBR[dow]}</div>
                          <div className="mt-0.5 text-sm font-bold tabular-nums text-foreground">{ok.perDow[dow]}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    From <span className="font-bold text-foreground">{fmtLong(ok.start)}</span> to{' '}
                    <span className="font-bold text-foreground">{fmtLong(ok.end)}</span> —{' '}
                    <span className="font-bold text-signal">{ok.total.toLocaleString()} days</span> in total:{' '}
                    <span className="font-bold text-foreground">{ok.weekdays.toLocaleString()}</span> weekdays and{' '}
                    <span className="font-bold text-foreground">{ok.weekendDays.toLocaleString()}</span> weekend days, covering{' '}
                    <span className="font-bold text-foreground">{ok.fullWeeks.toLocaleString()}</span> full weeks
                    {inclusive ? ' (end date included)' : ' (end date excluded)'}.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live comparison bars */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {ok ? (
                <CompareBars
                  ariaLabel={`Day count comparison: ${ok.weekdays} weekdays, ${ok.weekendDays} weekend days, ${ok.total} total days`}
                  rows={[
                    { label: 'Total Days', value: ok.total, formatted: ok.total.toLocaleString(), color: CHART_INK },
                    { label: 'Weekdays (Mon-Fri)', value: ok.weekdays, formatted: ok.weekdays.toLocaleString(), color: CHART_PRIMARY },
                    { label: 'Weekend Days (Sat-Sun)', value: ok.weekendDays, formatted: ok.weekendDays.toLocaleString(), color: CHART_SIGNAL },
                  ]}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">
                  {result && result.kind === 'overflow'
                    ? 'The selected range is too large to chart — narrow it to 20,000 days or fewer.'
                    : 'Pick a start and end date to plot weekdays, weekend days, and total days.'}
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit the dates — bars compare total days against weekdays and weekend days.
            </p>
          </div>
        </div>
      }
    />
  );
}
