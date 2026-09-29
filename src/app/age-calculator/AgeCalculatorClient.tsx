'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { Calendar, Star, Cake, Clock, Hourglass } from 'lucide-react';

/**
 * Age Calculator — exact age in years/months/days + totals + next birthday.
 *
 * The years/months/days breakdown walks calendar months (not fixed 30-day
 * blocks) so it correctly handles month-end and leap-year edge cases.
 *
 * 100% browser-based — pure JS Date math, no network, no signup.
 */

function parseDate(s: string): Date | null {
  if (!s) return null;
  const parts = s.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [y, m, d] = parts;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(y, m - 1, d);
  // Roundtrip check rejects invalid (e.g. Feb 30).
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return dt;
}

function ageBreakdown(birth: Date, at: Date) {
  let years = at.getFullYear() - birth.getFullYear();
  let months = at.getMonth() - birth.getMonth();
  let days = at.getDate() - birth.getDate();
  if (days < 0) {
    months--;
    // Days in the month preceding `at` (i.e. last day of previous month).
    const prevMonthLen = new Date(at.getFullYear(), at.getMonth(), 0).getDate();
    days += prevMonthLen;
  }
  if (months < 0) {
    years--;
    months += 12;
  }
  return { years, months, days };
}

function nextBirthday(birth: Date, at: Date): { date: Date; daysUntil: number } {
  const y = at.getFullYear();
  const next = new Date(y, birth.getMonth(), birth.getDate());
  // Compare on calendar-day basis (strip time of day).
  const today = new Date(at.getFullYear(), at.getMonth(), at.getDate());
  if (next.getTime() < today.getTime()) {
    next.setFullYear(y + 1);
  }
  const msPerDay = 1000 * 60 * 60 * 24;
  const daysUntil = Math.round((next.getTime() - today.getTime()) / msPerDay);
  return { date: next, daysUntil };
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function fmtDate(d: Date): string {
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export default function AgeCalculatorClient() {
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const [birthStr, setBirthStr] = useState('');
  const [atStr, setAtStr] = useState(todayStr);

  const result = useMemo(() => {
    const birth = parseDate(birthStr);
    const at = parseDate(atStr);
    if (!birth || !at) return null;
    // Compare on calendar-day basis.
    const bDay = new Date(birth.getFullYear(), birth.getMonth(), birth.getDate());
    const aDay = new Date(at.getFullYear(), at.getMonth(), at.getDate());
    if (aDay.getTime() < bDay.getTime()) return { invalid: true as const };

    const breakdown = ageBreakdown(birth, at);
    const msPerDay = 1000 * 60 * 60 * 24;
    const totalDays = Math.floor((aDay.getTime() - bDay.getTime()) / msPerDay);
    const totalHours = totalDays * 24;
    const totalWeeks = Math.floor(totalDays / 7);
    const totalMonths = breakdown.years * 12 + breakdown.months;
    const weekdayBorn = WEEKDAYS[birth.getDay()];
    const next = nextBirthday(birth, at);
    return { invalid: false as const, ...breakdown, totalDays, totalHours, totalWeeks, totalMonths, weekdayBorn, next, birth, at };
  }, [birthStr, atStr]);

  const inputCls = 'h-11 text-sm';

  return (
    <GeneratorToolShell toolFirst={true}
      title="Age Calculator"
      seoTitle="Age Calculator"
      seoDescription="Free online age calculator. Enter your birthdate to get exact age in years, months, days, plus total days, weeks, hours, day of week born, and days until your next birthday. 100% browser-based, no signup."
      features={[
        { icon: Calendar, title: 'Exact Age', desc: 'Years, months, and days calculated by walking calendar months — not fixed 30-day blocks. Handles month-end and leap-year edge cases correctly.' },
        { icon: Clock, title: 'Total Counts', desc: 'Total days, total weeks, total months, and total hours since your birthdate — handy for tracking milestones or anniversaries.' },
        { icon: Cake, title: 'Next Birthday', desc: 'See the date of your next birthday and how many days are left until it. Plan celebrations, set reminders, or just satisfy curiosity.' },
        { icon: Star, title: 'Day of Week Born', desc: 'Find out which day of the week you were born — Sunday through Saturday — based on your birthdate. Plus the date you turned (or will turn) any milestone age.' },
      ]}
      faqs={[
        { q: 'How is the age in years/months/days calculated?', a: 'The calculator walks calendar months from your birthdate to the target date. It counts full years (12 calendar months each), then remaining calendar months, then leftover days (borrowing from the previous month\'s length if the day-of-month underflows). This is more accurate than dividing total days by 365.25.' },
        { q: 'What is "age at date"?', a: 'By default the calculator uses today as the target date. Change "Age at date" to compute your age on any past or future date — useful for filling forms that ask your age as of a specific day, or for working out how old you will be on a future milestone.' },
        { q: 'Why does the day count not match years × 365?', a: 'Calendar years average ~365.2425 days (leap years add an extra day every 4 years, skipping 3 every 400 years). Over a lifetime these add up, so total days usually exceed years × 365. The total days figure is exact — counted from your birthdate to the target date.' },
        { q: 'How does the next-birthday countdown work?', a: 'The calculator looks at your birth month and day in the current year. If that date has already passed (or is today), it uses the same month/day next year. The countdown is the number of calendar days from today to that next birthday.' },
        { q: 'Is my birthdate stored anywhere?', a: 'No. All date math runs in your browser. Your birthdate is never uploaded, logged, or sent to any server. No signup, no cookies, no tracking.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Birthdate</label>
              <Input type="date" value={birthStr} onChange={e => setBirthStr(e.target.value)} className={inputCls} max={todayStr} />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Age at Date</label>
              <Input type="date" value={atStr} onChange={e => setAtStr(e.target.value)} className={inputCls} />
            </div>
          </div>

          {/* No-input / invalid states */}
          {!result && (
            <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
              <Calendar className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Enter your birthdate above to see your exact age.</p>
            </div>
          )}

          {result && 'invalid' in result && result.invalid && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
              <p className="text-sm font-semibold text-red-500">The "age at" date must be on or after your birthdate.</p>
            </div>
          )}

          {/* Result */}
          {result && !('invalid' in result) && (
            <>
              {/* Primary age display */}
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Your Age</div>
                <div className="flex items-end justify-center gap-3 sm:gap-4 flex-wrap">
                  <div>
                    <div className="text-3xl sm:text-4xl font-extrabold font-mono text-foreground leading-none">{result.years}</div>
                    <div className="text-[10px] text-muted-foreground font-semibold mt-1">YEARS</div>
                  </div>
                  <span className="text-2xl text-muted-foreground/40 font-bold">·</span>
                  <div>
                    <div className="text-3xl sm:text-4xl font-extrabold font-mono text-foreground leading-none">{result.months}</div>
                    <div className="text-[10px] text-muted-foreground font-semibold mt-1">MONTHS</div>
                  </div>
                  <span className="text-2xl text-muted-foreground/40 font-bold">·</span>
                  <div>
                    <div className="text-3xl sm:text-4xl font-extrabold font-mono text-foreground leading-none">{result.days}</div>
                    <div className="text-[10px] text-muted-foreground font-semibold mt-1">DAYS</div>
                  </div>
                </div>
              </div>

              {/* Totals grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { icon: Hourglass, label: 'Total Days', value: result.totalDays.toLocaleString() },
                  { icon: Calendar, label: 'Total Weeks', value: result.totalWeeks.toLocaleString() },
                  { icon: Clock, label: 'Total Months', value: result.totalMonths.toLocaleString() },
                  { icon: Clock, label: 'Total Hours', value: result.totalHours.toLocaleString() },
                ].map(t => {
                  const Icon = t.icon;
                  return (
                    <div key={t.label} className="rounded-lg border border-border/40 bg-muted/30 p-3 text-center">
                      <Icon className="h-4 w-4 text-muted-foreground mx-auto mb-1.5" />
                      <div className="text-base sm:text-lg font-bold font-mono text-foreground leading-tight break-all">{t.value}</div>
                      <div className="text-[9px] text-muted-foreground font-semibold uppercase tracking-wide mt-1">{t.label}</div>
                    </div>
                  );
                })}
              </div>

              {/* Day born + Next birthday */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Cake className="h-4 w-4 text-primary" />
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Day of Week Born</div>
                  </div>
                  <div className="text-base font-bold text-foreground">{result.weekdayBorn}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">{fmtDate(result.birth)}</div>
                </div>
                <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Calendar className="h-4 w-4 text-primary" />
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Next Birthday</div>
                  </div>
                  <div className="text-base font-bold text-foreground">{fmtDate(result.next.date)}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    {result.next.daysUntil === 0
                      ? '🎉 Today is your birthday!'
                      : `${result.next.daysUntil.toLocaleString()} days to go`}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      }
    />
  );
}
