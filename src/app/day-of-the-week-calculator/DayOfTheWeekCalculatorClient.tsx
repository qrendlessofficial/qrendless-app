'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Calendar, CalendarDays, Cake, Clock } from '@/components/shared/sprite-icons';

/**
 * Day of the Week Calculator — weekday + year-position facts for any date.
 *
 * weekday      = WEEKDAYS[date.getDay()]                 (0 = Sunday … 6 = Saturday)
 * dayOfYear    = floor((date − Jan 1) / 86400000) + 1     → 1..365 or 1..366
 * daysRemaining= Dec 31 − date                            → days left in the year
 * ISO week     = Thursday-rule: anchor each week at its Thursday, then count
 *                7-day steps from the Thursday of the week containing Jan 4.
 * leap year    = (y % 4 = 0 and y % 100 ≠ 0) or y % 400 = 0
 */

const MS_PER_DAY = 1000 * 60 * 60 * 24;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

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

function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function isoWeek(date: Date): { week: number; year: number } {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dow = (d.getDay() + 6) % 7; // Mon = 0 … Sun = 6
  const thursday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dow + 3);
  const jan4 = new Date(thursday.getFullYear(), 0, 4);
  const jan4Dow = (jan4.getDay() + 6) % 7;
  const jan4Thursday = new Date(jan4.getFullYear(), 0, 4 - jan4Dow + 3);
  const week = 1 + Math.round((thursday.getTime() - jan4Thursday.getTime()) / (7 * MS_PER_DAY));
  return { week, year: thursday.getFullYear() };
}

function fmtLong(d: Date): string {
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

// Static educational copy for the right-hand fun-facts panel.
const WEEKDAY_FACTS = [
  { day: 'Sunday', origin: 'Sun day — from Old English Sunnandæg, translating the Latin dies Solis, the day of the Sun.' },
  { day: 'Monday', origin: 'Moon day — Monandæg in Old English, the day of the Moon, pairing naturally with Sunday.' },
  { day: 'Tuesday', origin: 'Tiw day — named for Tiw (Týr), the one-handed Norse god of war and law.' },
  { day: 'Wednesday', origin: 'Woden day — named for Woden (Odin), the Allfather who traded an eye for wisdom.' },
  { day: 'Thursday', origin: 'Thor day — named for the thunder god and his hammer, the strongest of the weekdays in myth.' },
  { day: 'Friday', origin: 'Frigg day — named for Frigg (or Freyja), the Norse goddess associated with love and foresight.' },
  { day: 'Saturday', origin: 'Saturn day — the only English weekday kept from the Roman gods, honoring Saturn.' },
];

interface Props {
  faqs: { q: string; a: string }[];
}

export default function DayOfTheWeekCalculatorClient({ faqs }: Props) {
  const t0 = new Date();
  const [dateStr, setDateStr] = useState(
    `${t0.getFullYear()}-${String(t0.getMonth() + 1).padStart(2, '0')}-${String(t0.getDate()).padStart(2, '0')}`,
  );

  const result = useMemo(() => {
    const d = parseDate(dateStr);
    if (!d) return null;
    const y = d.getFullYear();
    const dayOfYear = Math.round((d.getTime() - new Date(y, 0, 1).getTime()) / MS_PER_DAY) + 1;
    const daysInYear = isLeapYear(y) ? 366 : 365;
    const daysRemaining = Math.round((new Date(y, 11, 31).getTime() - d.getTime()) / MS_PER_DAY);
    const { week, year: weekYear } = isoWeek(d);
    const t = new Date();
    const today = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    const daysFromToday = Math.round((d.getTime() - today.getTime()) / MS_PER_DAY);
    return {
      date: d,
      dayName: WEEKDAYS[d.getDay()],
      dayOfYear,
      daysInYear,
      daysRemaining,
      isLeap: isLeapYear(y),
      week,
      weekYear,
      daysFromToday,
    };
  }, [dateStr]);

  const inputCls = 'h-11 text-sm';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Day of the Week Calculator"
      seoTitle="Day of the Week Calculator"
      seoDescription="Weekday name, ISO week number, day-of-year, and days left in the year for any date you pick."
      icon={Calendar}
      statusNote="100% on-device"
      tagline="Which day of the week does any date fall on — plus its place in the year."
      features={[
        {
          icon: Calendar,
          title: 'Instant Weekday Name',
          desc: 'Type any date and the full weekday appears immediately — Date.getDay mapped through a Sunday-to-Saturday array, correct across leap years and centuries.',
        },
        {
          icon: CalendarDays,
          title: 'ISO 8601 Week Number',
          desc: 'Week numbers follow the Thursday rule: week 1 contains the first Thursday of January. Matches European planners, payroll calendars, and ISO-8601 week-date notation.',
        },
        {
          icon: Cake,
          title: 'Day-of-Year + Year Countdown',
          desc: 'See the 1-based day number out of 365 or 366, plus exactly how many days remain until December 31 — great for progress-through-the-year trackers.',
        },
        {
          icon: Clock,
          title: 'Leap-Year Chip',
          desc: 'The year is tested with the full Gregorian rule (÷4, except ÷100, except ÷400) and displayed as a Leap Year or Common Year chip with its exact length.',
        },
      ]}
      faqs={faqs}
      howItWorks={[
        {
          icon: CalendarDays,
          title: '1. Choose Any Date',
          desc: 'The input defaults to today. Pick a birthday, holiday, launch day, or deadline — past or future dates both work.',
        },
        {
          icon: Cake,
          title: '2. Read the Weekday',
          desc: 'The big card shows the day name; the stat row adds day-of-year, ISO week number, days left in the year, and the leap-year status.',
        },
        {
          icon: Clock,
          title: '3. Learn the Origins',
          desc: 'The side panel explains where each weekday name comes from — the Sun, the Moon, and the Norse gods who lent their names.',
        },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — input + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div>
                <label htmlFor="dotw-date" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Any Date
                </label>
                <Input id="dotw-date" type="date" value={dateStr} onChange={(e) => setDateStr(e.target.value)} className={inputCls} />
              </div>

              {!result && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Calendar className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Pick a date to see its weekday and position in the year.</p>
                </div>
              )}

              {result && (
                <>
                  {/* Big weekday display */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                      {fmtLong(result.date)} falls on
                    </div>
                    <div className="text-3xl sm:text-4xl font-bold text-foreground leading-none">{result.dayName}</div>
                  </div>

                  {/* Year-position stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <CalendarDays className="h-3.5 w-3.5 text-muted-foreground mb-1" aria-hidden="true" />
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Day of Year</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">
                        {result.dayOfYear}
                        <span className="text-[11px] text-muted-foreground"> / {result.daysInYear}</span>
                      </div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground mb-1" aria-hidden="true" />
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">ISO Week</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">
                        W{result.week}
                        <span className="text-[11px] text-muted-foreground"> · {result.weekYear}</span>
                      </div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <Clock className="h-3.5 w-3.5 text-muted-foreground mb-1" aria-hidden="true" />
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Days Left in Year</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{result.daysRemaining}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <Cake className="h-3.5 w-3.5 text-muted-foreground mb-1" aria-hidden="true" />
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Year Length</div>
                      <div
                        className={`mt-1 inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                          result.isLeap
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : 'border-border bg-muted/50 text-muted-foreground'
                        }`}
                      >
                        {result.isLeap ? 'Leap Year · 366' : 'Common · 365'}
                      </div>
                    </div>
                  </div>

                  {/* Days-from-today line */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {result.daysFromToday === 0 ? (
                      <>
                        <span className="font-bold text-signal">That date is today</span> — a {result.dayName}.
                      </>
                    ) : result.daysFromToday > 0 ? (
                      <>
                        <span className="font-bold text-foreground">{fmtLong(result.date)}</span> is{' '}
                        <span className="font-bold text-signal">{result.daysFromToday.toLocaleString()} days from today</span> — a {result.dayName}.
                      </>
                    ) : (
                      <>
                        <span className="font-bold text-foreground">{fmtLong(result.date)}</span> was{' '}
                        <span className="font-bold text-signal">{Math.abs(result.daysFromToday).toLocaleString()} days ago</span> — a {result.dayName}.
                      </>
                    )}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — fun facts panel (static educational copy) */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Why the Names?</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-2 py-2">
              {WEEKDAY_FACTS.map((f) => (
                <div key={f.day} className="flex items-start gap-3 rounded-lg border border-border/40 bg-muted/30 px-3 py-2">
                  <span className="w-[4.5rem] shrink-0 text-[12px] font-bold text-foreground">{f.day}</span>
                  <span className="min-w-0 text-[11px] leading-relaxed text-muted-foreground">{f.origin}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              English weekday names blend Roman planetary days with Norse gods — Saturday is the only direct survivor from Rome.
            </p>
          </div>
        </div>
      }
    />
  );
}
