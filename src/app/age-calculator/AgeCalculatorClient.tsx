'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Calendar,
  Star,
  Cake,
  Clock,
  Hourglass,
  ArrowRight,
  Calculator,
  Users,
  FileText,
  Baby,
  Heart,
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

const USE_CASES = [
  {
    icon: Users,
    name: "Personal Milestones",
    desc: "Find out exactly how old you are in years, months, and days \u2014 or how old you will be on a future date like a wedding or graduation.",
  },
  {
    icon: Cake,
    name: "Birthday Countdowns",
    desc: "See how many days remain until your next birthday and which day of the week it falls on. Never miss a celebration again.",
  },
  {
    icon: FileText,
    name: "Forms & Legal Documents",
    desc: "Compute your age as of a specific date for visa applications, school enrolment, insurance forms, pension eligibility, and contests.",
  },
  {
    icon: Baby,
    name: "Baby & Child Tracking",
    desc: "Track a baby's age in weeks and months for pediatric visits, vaccination schedules, and developmental milestones.",
  },
  {
    icon: Heart,
    name: "Anniversaries & Relationships",
    desc: "Work out exactly how long you have been with a partner, employed at a job, or living in a city \u2014 in years, months, and days.",
  },
  {
    icon: Calculator,
    name: "Quick Date Math",
    desc: "Skip the mental arithmetic. Get precise day counts between any two dates without worrying about leap years or month lengths.",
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
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl">
              <span className="mb-2.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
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
          </div>
        </section>

        <section className="qre-grid scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">

              {/* Premium tool card — same rounded-[28px] shell as QR generator /
                  GeneratorToolShell landing pages (unified gold-standard UI) */}
              <Card className="rounded-[28px] border border-border bg-card shadow-[0_8px_30px_rgb(0,0,0,0.12)] ring-1 ring-black/[0.04] dark:ring-white/[0.04] overflow-hidden">
                <CardContent className="p-4 sm:p-6">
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
                </CardContent>
              </Card>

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

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Use Cases
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Age Calculation for Every Situation
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {USE_CASES.map((uc) => {
                const Icon = uc.icon;
                return (
                  <Card key={uc.name} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 shrink-0">
                          <Icon className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xs sm:text-sm font-bold text-foreground">{uc.name}</h3>
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">
                            {uc.desc}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to age calculator">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Age Calculator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about calculating age, calendar math, and how this calculator handles leap years, month-end edge cases, and next-birthday countdowns.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
                <h3>What Is an Age Calculator?</h3>
                <p>An <strong>age calculator</strong> works out the exact time between two dates — typically your birthdate and today. Instead of just dividing total days by 365.25 and rounding, a good calculator walks calendar months one at a time. That way the years, months, and days breakdown stays correct even when month lengths change (28, 29, 30, or 31 days) or when a leap day falls in between.</p>

                <h3>Why Use Our Age Calculator?</h3>
                <p>Here is what makes this tool the right choice for age math:</p>
                <ul>
                  <li><strong>Exact years / months / days</strong> — walked over real calendar months, not estimated from total days.</li>
                  <li><strong>Totals row</strong> — total days, total weeks, total months, and total hours since your birthdate.</li>
                  <li><strong>Day of week born</strong> — find out whether you were born on a Monday, Tuesday, or any other weekday.</li>
                  <li><strong>Next-birthday countdown</strong> — see the date and the number of days until your next birthday.</li>
                  <li><strong>Any target date</strong> — compute your age on a past or future date, not just today.</li>
                  <li><strong>Private</strong> — every calculation runs in your browser. Your birthdate is never uploaded.</li>
                </ul>

                <h3>How the Age Math Works</h3>
                <p>The calculator starts from your birthdate and walks forward one calendar month at a time until it reaches the target date. Each time the month-day of your birthday rolls around, the years counter goes up by one. The remaining months and days are then counted directly.</p>
                <p>If the day-of-month underflows (for example, you were born on the 31st but the target month only has 30 days), the calculator borrows days from the previous month's length. This handles the February 28/29 and April 30 / May 31 edge cases that trip up naive calculators.</p>
                <p>Total days is computed exactly by subtracting the birthdate's Unix milliseconds from the target date's milliseconds and dividing by 86,400,000 (the number of milliseconds in a day). Total weeks is total days divided by 7 (integer division). Total hours is total days × 24.</p>

                <h3>Why the Day Count Is Not Years × 365</h3>
                <p>Calendar years average about 365.2425 days long. Leap years add an extra day every 4 years, but the Gregorian rule skips 3 leap years every 400 years. Over a 30-year lifespan, this drift adds up to about 7 extra days. That is why your total-days count usually exceeds years × 365 — the math is exact, not estimated.</p>

                <h3>Who Uses an Age Calculator?</h3>
                <p>Many people need exact age math every day:</p>
                <ul>
                  <li><strong>Parents</strong> — track a baby's age in weeks and months for pediatric milestones and vaccination schedules.</li>
                  <li><strong>Students and applicants</strong> — fill in age on school enrolment, scholarship, visa, and contest forms that require age as of a specific date.</li>
                  <li><strong>Couples</strong> — count exactly how long they have been together, married, or engaged.</li>
                  <li><strong>HR and payroll teams</strong> — verify age for retirement, pension, and dependent-benefits eligibility.</li>
                  <li><strong>Event planners</strong> — count down to a milestone birthday, anniversary, or reunion.</li>
                  <li><strong>Genealogists</strong> — work out ages at death, marriage, or immigration for family-history research.</li>
                </ul>

                <h3>Leap Years and Edge Cases</h3>
                <p>Leap years occur when a year is divisible by 4 — except for end-of-century years which must be divisible by 400. So 2000 was a leap year, but 1900 was not. If you were born on February 29, your legal birthday in non-leap years is usually considered March 1 (or February 28, depending on jurisdiction). This calculator uses the same month-and-day in the current year for the next-birthday countdown, so it will correctly say there are 365+ days until your next real February 29 celebration in a non-leap year.</p>
                <p>Month-end edge cases (born on the 31st of a long month, target date in a short month) are handled by borrowing days from the previous month's length. This is the same approach used by date libraries like Python's dateutil and PHP's Carbon — and it matches how most governments compute age for legal purposes.</p>

                <h3>Tips for Accurate Results</h3>
                <ol>
                  <li>Type your birthdate in the date picker rather than typing it freehand — the picker enforces a valid date.</li>
                  <li>If your country uses a non-Gregorian calendar (Hijri, Hebrew, Persian), convert to the Gregorian equivalent first. This calculator only understands Gregorian dates.</li>
                  <li>Set the target date explicitly when filling out a form that asks for your age as of a specific day. Otherwise the calculator uses today.</li>
                  <li>For a baby under 1 year, the months and days breakdown is what pediatricians care about. Years will read 0 — that is correct.</li>
                  <li>If you were born late at night and your target is early morning, the day count may differ from what you expect by 1 day. The calculator compares calendar days, not 24-hour windows.</li>
                </ol>

                <h3>Frequently Asked Questions About Age Math</h3>
                <p><strong>Why does my age in months look wrong?</strong> — The months figure is the leftover months after counting full years. So a 25-year-old born 3 months ago today will read 25 years, 3 months, 0 days. That is correct, not 25 × 12 + 3 = 303 months total — that is what the Total Months figure shows.</p>
                <p><strong>Does the calculator store my birthdate?</strong> — No. All date math runs in your browser. No server, no cookies, no logs.</p>
                <p><strong>Can I compute age in the past?</strong> — Yes. Change the Age At Date to any past date and the calculator will show your age on that day.</p>
                <p><strong>Does it work for babies under 1 year?</strong> — Yes. The years figure reads 0 and the months/days figures show the precise age pediatricians use for vaccinations and milestones.</p>

                <h3>Comparing Age Calculators: What to Look For</h3>
                <p>Most online age calculators give you only years and total days. That is fine for casual curiosity but breaks down for legal forms, baby tracking, and anniversaries. When comparing calculators, look for:</p>
                <ul>
                  <li><strong>Years / months / days breakdown</strong>, not just years and total days.</li>
                  <li><strong>Total weeks and total hours</strong> for milestone tracking.</li>
                  <li><strong>Day of week born</strong> — a small but fun detail many calculators skip.</li>
                  <li><strong>Next-birthday countdown</strong> with the actual date, not just a days-remaining number.</li>
                  <li><strong>Custom target date</strong> so you can compute age as of any past or future day.</li>
                  <li><strong>Browser-only math</strong> — your birthdate is personal; it should never leave your device.</li>
                </ul>

                <h3>Ready to Calculate Your Age?</h3>
                <p>Type your birthdate above and the calculator will instantly show your exact age in years, months, and days, plus totals, the day of the week you were born, and the countdown to your next birthday. <a href="#tool">Jump back to the calculator above ↑</a></p>
              </article>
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
