'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { StarButton } from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { CompareBars, ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED } from '@/components/shared/ToolCharts';
import {
  Calendar,
  Star,
  Cake,
  Clock,
  Hourglass,
  ArrowRight,
  Calculator,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));


const FEATURE_CARDS = [
        { icon: Calendar, title: 'Exact Age', desc: 'Years, months, and days calculated by walking calendar months — not fixed 30-day blocks. Handles month-end and leap-year edge cases correctly.' },
        { icon: Clock, title: 'Total Counts', desc: 'Total days, total weeks, total months, and total hours since your birthdate — handy for tracking milestones or anniversaries.' },
        { icon: Cake, title: 'Next Birthday', desc: 'See the date of your next birthday and how many days are left until it. Plan celebrations, set reminders, or just satisfy curiosity.' },
        { icon: Star, title: 'Day of Week Born', desc: 'Find out which day of the week you were born — Sunday through Saturday — based on your birthdate. Plus the date you turned (or will turn) any milestone age.' },
      ];

const HOW_IT_WORKS = [
  {
    icon: Calendar,
    title: "1. Enter Your Birthdate",
    desc: "Pick your birthdate in the date input. The field is capped at today so you cannot pick a date in the future.",
  },
  {
    icon: Clock,
    title: "2. Pick the Target Date",
    desc: "By default the target is today. Change it to any past or future date to compute your age on that day.",
  },
  {
    icon: Cake,
    title: "3. See Your Exact Age",
    desc: "Years, months, and days appear instantly along with totals, the weekday you were born on, and your next-birthday countdown.",
  },
];

const FAQ_ITEMS = [
        { q: 'How is the age in years/months/days calculated?', a: 'The calculator walks calendar months from your birthdate to the target date. It counts full years (12 calendar months each), then remaining calendar months, then leftover days (borrowing from the previous month\'s length if the day-of-month underflows). This is more accurate than dividing total days by 365.25.' },
        { q: 'What is "age at date"?', a: 'By default the calculator uses today as the target date. Change "Age at date" to compute your age on any past or future date — useful for filling forms that ask your age as of a specific day, or for working out how old you will be on a future milestone.' },
        { q: 'Why does the day count not match years × 365?', a: 'Calendar years average ~365.2425 days (leap years add an extra day every 4 years, skipping 3 every 400 years). Over a lifetime these add up, so total days usually exceed years × 365. The total days figure is exact — counted from your birthdate to the target date.' },
        { q: 'How does the next-birthday countdown work?', a: 'The calculator looks at your birth month and day in the current year. If that date has already passed (or is today), it uses the same month/day next year. The countdown is the number of calendar days from today to that next birthday.' },
        { q: 'Is my birthdate stored anywhere?', a: 'No. All date math runs in your browser. Your birthdate is never uploaded, logged, or sent to any server. No signup, no cookies, no tracking.' },
      ];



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
  <ContentPageShell>
    <div className="flex min-h-dvh flex-col">

        <section className="qre-grid">
          <div className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 lg:px-8 xl:px-12 2xl:px-16">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0">
                            <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Calendar className="h-5 w-5" /></div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.15] sm:mb-1.5">
                Age Calculator
              </h1>
              </div>
              <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
                Enter your birthdate to get exact age in years, months, and days, plus total days/weeks/hours, day of week born, and days until your next birthday.
              </p>
              </div>
              <div className="mt-1 flex shrink-0 items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
                <StarButton />
              </div>
            </div>
          </div>
        </section>

        <section className="qre-grid scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="w-full">

              {/* Blueprint Bench tool area — controls left, live bars right */}
              <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">
                {/* LEFT — inputs + live results */}
                <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                  <div className="space-y-4">
                {/* Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Birthdate</label>
                    <Input type="date" value={birthStr} onChange={e => setBirthStr(e.target.value)} className={inputCls} max={todayStr} />
                  </div>
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Age at Date</label>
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
                {result && !result.invalid && (
                  <>
                    {/* Primary age display */}
                    <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                      <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Your Age</div>
                      <div className="flex items-end justify-center gap-3 sm:gap-4 flex-wrap">
                        <div>
                          <div className="text-3xl sm:text-4xl font-bold font-mono text-foreground leading-none">{result.years}</div>
                          <div className="text-[10px] text-muted-foreground font-semibold mt-1">YEARS</div>
                        </div>
                        <span className="text-2xl text-muted-foreground/40 font-bold">·</span>
                        <div>
                          <div className="text-3xl sm:text-4xl font-bold font-mono text-foreground leading-none">{result.months}</div>
                          <div className="text-[10px] text-muted-foreground font-semibold mt-1">MONTHS</div>
                        </div>
                        <span className="text-2xl text-muted-foreground/40 font-bold">·</span>
                        <div>
                          <div className="text-3xl sm:text-4xl font-bold font-mono text-foreground leading-none">{result.days}</div>
                          <div className="text-[10px] text-muted-foreground font-semibold mt-1">DAYS</div>
                        </div>
                      </div>
                    </div>

                    {/* Totals stat cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                      {[
                        { icon: Hourglass, label: 'Total Days', value: result.totalDays.toLocaleString() },
                        { icon: Calendar, label: 'Total Weeks', value: result.totalWeeks.toLocaleString() },
                        { icon: Clock, label: 'Total Months', value: result.totalMonths.toLocaleString() },
                        { icon: Clock, label: 'Total Hours', value: result.totalHours.toLocaleString() },
                      ].map(t => {
                        const Icon = t.icon;
                        return (
                          <div key={t.label} className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                            <Icon className="h-3.5 w-3.5 text-muted-foreground mb-1" aria-hidden="true" />
                            <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">{t.label}</div>
                            <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums break-all">{t.value}</div>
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

                    {/* Note */}
                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      Born on a <span className="font-bold text-foreground">{result.weekdayBorn}</span> —{' '}
                      <span className="font-bold text-signal">{result.next.daysUntil.toLocaleString()} days</span> until your next
                      birthday on <span className="font-bold text-foreground">{fmtDate(result.next.date)}</span>.
                    </p>
                  </>
                )}
                  </div>
                </div>

                {/* RIGHT — live totals bars */}
                <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                  <ChartLabel>Live Breakdown</ChartLabel>
                  <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                  {result && !result.invalid ? (
                    <CompareBars
                      ariaLabel={`Your age compared across time units: ${result.years} years, ${result.totalMonths} months, ${result.totalWeeks} weeks, ${result.totalDays} days, ${result.totalHours} hours`}
                      rows={[
                        { label: 'Years', value: result.years, formatted: result.years.toLocaleString(), color: CHART_INK },
                        { label: 'Months', value: result.totalMonths, formatted: result.totalMonths.toLocaleString(), color: CHART_PRIMARY },
                        { label: 'Weeks', value: result.totalWeeks, formatted: result.totalWeeks.toLocaleString(), color: CHART_MUTED },
                        { label: 'Days', value: result.totalDays, formatted: result.totalDays.toLocaleString(), color: CHART_SIGNAL },
                        { label: 'Hours', value: result.totalHours, formatted: result.totalHours.toLocaleString(), color: CHART_PRIMARY },
                      ]}
                    />
                  ) : (
                    <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter a birthdate to plot your age across every time unit.</p>
                  )}
                  </div>
                  <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                    Updates live as you edit the dates — bars compare your age in years, months, weeks, days, and hours.
                  </p>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* More-in + Prev/Next — right after the tool (reference position) */}
        <section className="qre-grid">
          <div className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 xl:px-12 2xl:px-16">
            <ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/age-calculator/" family="Calculators" />
          </div>
        </section>

                <ToolDemoImage src="/images/calculator-tools/age-calculator.webp" alt="Free online age calculator showing exact age in years, months, and days from a birthdate, plus totals and next-birthday countdown" ariaLabel="age calculator illustration" />

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Why Choose Us
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Age Calculator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Exact years/months/days math walked over calendar months. Handles leap years and month-end edge cases. Pure JavaScript Date arithmetic.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-3 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{card.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{card.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                How It Works
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Calculate Your Age in 3 Steps
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {HOW_IT_WORKS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <Card key={i} className="border-border/40">
                    <CardContent className="p-4 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{step.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{step.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  FAQ
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Frequently Asked Questions
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about how the age math works.
                </p>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details
                    key={i}
                    className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors"
                  >
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Calculate Your Age?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Exact years, months, and days. Totals, weekday born, next-birthday countdown. No signup, no tracking.
            </p>

            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Calculator className="h-4 w-4" /> Open the Calculator
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
          </div>
        </section>

        <div className="mt-auto">
          <PremiumFooter />
        </div>
    </div>
  </ContentPageShell>
);

}
