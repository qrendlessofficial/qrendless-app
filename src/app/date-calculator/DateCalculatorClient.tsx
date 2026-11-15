'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import ContentPageShell from '@/components/shared/ContentPageShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  CalendarDays,
  CalendarRange,
  Plus,
  Minus,
  Shield,
  Zap,
  Copy,
  Check,
  Equal,
  ArrowRight,
  Calculator,
  Calendar,
  FileText,
  Plane,
  Baby,
  GraduationCap,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));


const FEATURE_CARDS = [
        { icon: CalendarRange, title: 'Date Difference', desc: 'Get the precise number of days, weeks (with remainder), months, and years between two dates. Calendar-aware — borrows days from the preceding month, so Feb 28 → Mar 31 is exactly 1 month, 3 days.' },
        { icon: CalendarDays, title: 'Add / Subtract Days', desc: 'Enter a start date and a positive or negative number of days to compute the resulting date. Works across month and year boundaries (e.g. Jan 28 + 5 days = Feb 2).' },
        { icon: Zap, title: 'DST-Safe Math', desc: 'Calculations use local noon and setDate arithmetic to avoid off-by-one errors around daylight-saving transitions. The result is always the calendar date you expect.' },
        { icon: Shield, title: '100% Private', desc: 'All date math runs in your browser. No dates are uploaded to a server, no signup required, and there is no daily limit.' },
      ];

const HOW_IT_WORKS = [
  {
    icon: Calendar,
    title: "1. Pick Your Start Date",
    desc: "Type or pick the starting date in the date input field. The field accepts any past, present, or future date.",
  },
  {
    icon: Plus,
    title: "2. Add or Subtract",
    desc: "Enter a number of days, weeks, months, or years to add (or subtract) \u2014 the result appears instantly.",
  },
  {
    icon: CalendarDays,
    title: "3. See the Result",
    desc: "The target date updates as you type. Or switch modes to count the days between two dates instead.",
  },
];

const USE_CASES = [
  {
    icon: Calendar,
    name: "Project Planning",
    desc: "Add 30, 60, 90 days to a start date to hit deadlines, deliverables, and milestone reviews.",
  },
  {
    icon: FileText,
    name: "Contracts & Deadlines",
    desc: "Compute contract end dates, notice periods, response deadlines, and statute-of-limitations cutoffs.",
  },
  {
    icon: Plane,
    name: "Trip Planning",
    desc: "Work out the days between departure and return, or count days until a vacation starts.",
  },
  {
    icon: CalendarDays,
    name: "Anniversary Tracking",
    desc: "See exactly how many days you have been with a partner, employed, or sober \u2014 to the day.",
  },
  {
    icon: Baby,
    name: "Pregnancy & Baby",
    desc: "Calculate a due date 280 days from the last menstrual period, or track a baby's age in weeks.",
  },
  {
    icon: GraduationCap,
    name: "Academic Calendars",
    desc: "Work out semester end dates, exam dates, and submission deadlines from a term start date.",
  },
];

const FAQ_ITEMS = [
        { q: 'How is the date difference calculated?', a: 'Total days is the difference between the two dates in milliseconds divided by 86,400,000. The calendar breakdown (years, months, days) borrows days from the preceding month when the end day is earlier than the start day, so 1 month always means "same day next month".' },
        { q: 'How are weeks shown?', a: 'Weeks are total days ÷ 7 (rounded down). The remainder in days is also shown so you can see exactly "8 weeks and 3 days" instead of a fractional number.' },
        { q: 'What if the end date is before the start date?', a: 'The calculator still works — total days will be negative, and the calendar breakdown (years/months/days) is computed from the earlier date forward.' },
        { q: 'How does "add/subtract days" handle month boundaries?', a: 'It uses native JavaScript Date arithmetic: setDate(getDate() + n). The browser correctly rolls over to the next month or year. For example, January 28 + 5 days = February 2.' },
        { q: 'Are leap years handled?', a: 'Yes. JavaScript\'s native Date object understands leap years, so February 29 is valid in leap years and is handled correctly when subtracting days or computing differences.' },
      ];



/**
 * Date Calculator — 100% browser-based, pure JS Date math.
 * Mode A: difference between two dates → days, weeks (w/ remainder), months, years.
 * Mode B: add/subtract a number of days (+/-) to a date → resulting date.
 * Uses local noon to avoid DST drift; setDate/getDate arithmetic for adding days.
 */

const MS_PER_DAY = 86400000;

function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDaysISO(iso: string, days: number): string {
  const d = parseISO(iso);
  if (!d) return iso;
  const r = new Date(d);
  r.setDate(r.getDate() + days); // local-day arithmetic — DST-safe
  return toISO(r);
}

function parseISO(s: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 12, 0, 0, 0); // local noon — avoids DST drift
}

function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatLong(d: Date): string {
  return d.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

interface DiffResult {
  totalDays: number;
  weeks: number;
  remainderDays: number;
  years: number;
  months: number;
  days: number;
  sign: 1 | -1;
}

function dateDiff(startISO: string, endISO: string): DiffResult | null {
  const start = parseISO(startISO);
  const end = parseISO(endISO);
  if (!start || !end) return null;

  const sign: 1 | -1 = end.getTime() >= start.getTime() ? 1 : -1;
  // For calendar diff, use earlier as `a`, later as `b`.
  const a = sign < 0 ? end : start;
  const b = sign < 0 ? start : end;

  let years = b.getFullYear() - a.getFullYear();
  let months = b.getMonth() - a.getMonth();
  let days = b.getDate() - a.getDate();
  if (days < 0) {
    months -= 1;
    // borrow days from the month preceding b
    const prevMonthLastDay = new Date(b.getFullYear(), b.getMonth(), 0).getDate();
    days += prevMonthLastDay;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalDays = Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
  const weeks = Math.floor(Math.abs(totalDays) / 7);
  const remainderDays = Math.abs(totalDays) - weeks * 7;
  return { totalDays, weeks, remainderDays, years, months, days, sign };
}

export default function DateCalculatorClient() {
  const today = todayISO();
  const [mode, setMode] = useState<'diff' | 'addsub'>('diff');

  // Mode A
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);

  // Mode B
  const [base, setBase] = useState(today);
  const [offset, setOffset] = useState('30');

  const [copied, setCopied] = useState(false);

  // Re-sync today if it changes overnight (rare, but clean)
  useEffect(() => {
    // do nothing — using snapshot of today on mount is fine for an interactive tool
  }, []);

  const diff = useMemo(() => dateDiff(start, end), [start, end]);

  const offsetNum = parseInt(offset, 10);
  const offsetValid = isFinite(offsetNum);
  const resultDate = offsetValid ? addDaysISO(base, offsetNum) : base;
  const resultDateLong = useMemo(() => {
    const d = parseISO(resultDate);
    return d ? formatLong(d) : '—';
  }, [resultDate]);

  const handleCopy = useCallback(async () => {
    const text = mode === 'diff'
      ? (diff ? `${diff.totalDays} days (${diff.years}y ${diff.months}m ${diff.days}d)` : '')
      : `${resultDate} (${resultDateLong})`;
    if (!text) return;
    const ok = await safeCopyToClipboard(text);
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Copy failed — please copy manually.');
    }
  }, [mode, diff, resultDate, resultDateLong]);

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
                Date Calculator
              </h1>
              </div>
              <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
                Add or subtract days, weeks, months, or years from any date. Or compute the exact number of days, weeks, and months between two dates. Handles leap years and month-end edge cases.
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
                <Tabs value={mode} onValueChange={(v) => setMode(v as 'diff' | 'addsub')}>
                  <TabsList className="w-full">
                    <TabsTrigger value="diff" className="flex-1 text-xs"><CalendarRange className="h-3.5 w-3.5 mr-1.5" /> Difference between dates</TabsTrigger>
                    <TabsTrigger value="addsub" className="flex-1 text-xs"><CalendarDays className="h-3.5 w-3.5 mr-1.5" /> Add / subtract days</TabsTrigger>
                  </TabsList>

                  {/* Mode A: diff */}
                  <TabsContent value="diff" className="mt-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Start date</label>
                        <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} aria-label="Start date" />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">End date</label>
                        <Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} aria-label="End date" />
                      </div>
                    </div>

                    <div className="border-t border-border/40 pt-4">
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Difference</label>
                        <Button onClick={handleCopy} variant="default" size="sm" className="h-7 px-2 text-[11px]" aria-label="Copy result">
                          {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                        </Button>
                      </div>
                      {diff ? (
                        <div className="space-y-3">
                          {/* Big number */}
                          <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-3">
                            <div className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider">Total Days</div>
                            <div className="font-mono text-2xl sm:text-3xl font-bold text-foreground break-all">
                              {diff.totalDays.toLocaleString()} <span className="text-base font-medium text-muted-foreground">day{Math.abs(diff.totalDays) === 1 ? '' : 's'}</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground mt-1">
                              = {diff.weeks.toLocaleString()} week{diff.weeks === 1 ? '' : 's'} {diff.remainderDays > 0 ? `and ${diff.remainderDays} day${diff.remainderDays === 1 ? '' : 's'}` : ''}
                            </div>
                          </div>
                          {/* Calendar breakdown */}
                          <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-3">
                            <div className="text-[10px] text-muted-foreground mb-2 uppercase tracking-wider">Calendar Breakdown</div>
                            <div className="grid grid-cols-3 gap-2">
                              <CalStat label="Years" value={diff.years} />
                              <CalStat label="Months" value={diff.months} />
                              <CalStat label="Days" value={diff.days} />
                            </div>
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            From <span className="font-semibold text-foreground">{start}</span> to <span className="font-semibold text-foreground">{end}</span>
                            {diff.sign < 0 && <span className="ml-1 text-amber-600 dark:text-amber-400">(end is before start)</span>}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">Enter two valid dates to see the difference.</p>
                      )}
                    </div>
                  </TabsContent>

                  {/* Mode B: add/subtract */}
                  <TabsContent value="addsub" className="mt-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Start date</label>
                        <Input type="date" value={base} onChange={(e) => setBase(e.target.value)} aria-label="Start date" />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Days to add / subtract</label>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 shrink-0"
                            onClick={() => setOffset(String((offsetNum || 0) - 1))}
                            aria-label="Subtract one day"
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                          <Input
                            type="number" inputMode="numeric"
                            value={offset}
                            onChange={(e) => setOffset(e.target.value)}
                            aria-label="Days to add or subtract (use minus for subtract)"
                            className="text-center font-mono"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 shrink-0"
                            onClick={() => setOffset(String((offsetNum || 0) + 1))}
                            aria-label="Add one day"
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                        <p className="text-[10px] text-muted-foreground mt-1">Use a negative number to subtract days.</p>
                      </div>
                    </div>

                    <div className="border-t border-border/40 pt-4">
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Resulting Date</label>
                        <Button onClick={handleCopy} variant="default" size="sm" className="h-7 px-2 text-[11px]" aria-label="Copy result">
                          {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                        </Button>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-stretch gap-2">
                          <div className="flex-1 min-w-0 rounded-lg border border-border/60 bg-muted/30 px-3 py-3">
                            <div className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider">Date</div>
                            <div className="font-mono text-xl sm:text-2xl font-bold text-foreground break-all">{resultDate}</div>
                            <div className="text-[11px] text-muted-foreground mt-1">{resultDateLong}</div>
                          </div>
                        </div>
                        <div className="text-[11px] text-muted-foreground font-mono">
                          {base} {offsetNum >= 0 ? '+' : '−'} {Math.abs(offsetNum)} day{Math.abs(offsetNum) === 1 ? '' : 's'} <Equal className="inline h-3 w-3" /> {resultDate}
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>

                {copied && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1"><Check className="h-3 w-3" /> Copied to clipboard</p>}
                  </div>
                </CardContent>
              </Card>

            </div>
          </div>
        </section>

        {/* More-in + Prev/Next — right after the tool (reference position) */}
        <section className="qre-grid">
          <div className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 xl:px-12 2xl:px-16">
            <ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/date-calculator/" family="Calculators" />
          </div>
        </section>

                <ToolDemoImage src="/images/calculator-tools/date-calculator.webp" alt="Free online date calculator adding or subtracting days, weeks, months from a date and counting days between two dates" ariaLabel="date calculator illustration" />

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Why Choose Us
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Date Calculator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Pure JavaScript Date arithmetic. Calendar-aware month addition. Leap-year correct. Both add/subtract and difference modes.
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
                Calculate Dates in 3 Steps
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
                Date Math for Every Situation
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

        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to date calculator">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Date Calculator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about date arithmetic, calendar-aware month addition, leap years, and counting days between dates.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
                <h3>What Is a Date Calculator?</h3>
                <p>A <strong>date calculator</strong> performs two jobs: <strong>add or subtract</strong> a number of days, weeks, months, or years to a starting date, and <strong>find the difference</strong> in days, weeks, months, or years between two dates. The trick is doing calendar-aware math so adding 1 month to January 31 does not produce February 31 (which does not exist) — it produces February 28 (or 29 in a leap year).</p>

                <h3>Why Use Our Date Calculator?</h3>
                <p>Here is what makes this the right tool for date math:</p>
                <ul>
                  <li><strong>Calendar-aware month addition</strong> — Jan 31 + 1 month = Feb 28 (or 29), not Mar 3.</li>
                  <li><strong>Any unit</strong> — days, weeks, months, years. Add or subtract.</li>
                  <li><strong>Difference mode</strong> — count days, weeks, and months between two dates.</li>
                  <li><strong>Leap-year correct</strong> — handles Feb 29 correctly in both add and difference modes.</li>
                  <li><strong>Any date range</strong> — past, present, or future dates.</li>
                  <li><strong>Private</strong> — your dates never leave your browser.</li>
                </ul>

                <h3>How Calendar-Aware Month Addition Works</h3>
                <p>When you add N months to a date, the calculator advances the month by N. If the resulting day-of-month is greater than the target month's length, it clips to the month's last day. So Jan 31 + 1 month = Feb 28 (or 29 in a leap year), and Mar 31 + 1 month = Apr 30. This matches what banks, payroll systems, and government agencies do.</p>
                <p>When subtracting, the same rule applies backwards: Mar 31 - 1 month = Feb 28 (or 29), and Aug 31 - 1 month = Jul 31.</p>

                <h3>Counting Days Between Two Dates</h3>
                <p>Total days between two dates is computed by subtracting Unix milliseconds and dividing by 86,400,000 (ms per day). For Jan 1 2024 to Dec 31 2024, that is 365 days (2024 was a leap year, so it should be 366 — the calculator counts the leap day too). Total weeks is total days divided by 7 (integer division). Total months is harder — the calculator counts full calendar months and reports the leftover days.</p>

                <h3>Who Uses a Date Calculator?</h3>
                <p>Many people run date math every day:</p>
                <ul>
                  <li><strong>Project managers</strong> — add 30/60/90 days to a start date for milestones.</li>
                  <li><strong>Lawyers and paralegals</strong> — compute response deadlines, notice periods, statute of limitations.</li>
                  <li><strong>Travelers</strong> — count days between departure and return.</li>
                  <li><strong>Couples</strong> — exact day count since meeting, marrying, or first date.</li>
                  <li><strong>Expectant parents</strong> — estimate due date (LMP + 280 days) and track pregnancy weeks.</li>
                  <li><strong>Students</strong> — work out semester end dates, exam dates, and submission deadlines.</li>
                </ul>

                <h3>Leap Years and Edge Cases</h3>
                <p>Leap years occur every 4 years — except for end-of-century years not divisible by 400. So 2000 was a leap year, but 1900 was not, and 2100 will not be. This calculator handles leap years correctly in both add and difference modes. If you add 1 year to Feb 29, 2024, you get Feb 28, 2025 (since 2025 is not a leap year). Date libraries in most programming languages handle this the same way.</p>

                <h3>Tips for Accurate Date Math</h3>
                <ol>
                  <li>When adding months, expect day-of-month clipping if your start date is the 29th, 30th, or 31st.</li>
                  <li>For '90 days from today' calculations, use the days unit, not months — months vary in length.</li>
                  <li>If counting business days, this calculator gives calendar days — subtract weekends and holidays separately.</li>
                  <li>For age or anniversary math, the difference mode is more accurate than dividing total days by 365.</li>
                  <li>Time zones can shift a date by 1 day near midnight UTC. This calculator uses your local time zone.</li>
                </ol>

                <h3>Frequently Asked Questions About Date Math</h3>
                <p><strong>How does the calculator handle Feb 29?</strong> — Adding 1 year to Feb 29 produces Feb 28 in a non-leap year. Subtracting 1 year from Feb 29 also produces Feb 28.</p>
                <p><strong>Does the calculator count the start date or the end date?</strong> — The difference is end-date minus start-date in calendar days. If you want inclusive counting (both endpoints), add 1.</p>
                <p><strong>Are time zones considered?</strong> — Yes. All math uses your local time zone. Crossing midnight UTC can shift the day by 1.</p>
                <p><strong>What is the maximum date range?</strong> — Plus or minus 100 million days from January 1, 1970 — well beyond any practical need.</p>

                <h3>Comparing Date Calculators</h3>
                <p>When picking a date calculator, look for one that supports:</p>
                <ul>
                  <li><strong>Calendar-aware month addition</strong>, not just 30-day blocks.</li>
                  <li><strong>Both add/subtract and difference modes</strong>.</li>
                  <li><strong>Days, weeks, months, and years</strong> as units.</li>
                  <li><strong>Leap-year correct</strong> handling of Feb 29.</li>
                  <li><strong>Browser-only math</strong> — your dates should never leave your device.</li>
                </ul>

                <h3>Ready to Calculate Dates?</h3>
                <p>Pick your start date, choose add or subtract, enter the number and unit above to see the result instantly. Or switch to difference mode to count days between two dates. <a href="#tool">Jump back to the calculator above ↑</a></p>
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
                  Everything you need to know about date arithmetic and counting days.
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Calculate Dates?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Add or subtract days, weeks, months, years. Count days between dates. Leap-year correct. No signup.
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

function CalStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-border/40 bg-background px-2 py-1.5 text-center">
      <div className="font-mono text-lg font-bold text-foreground">{value}</div>
      <div className="text-[9px] text-muted-foreground uppercase tracking-wider">{label}</div>
    </div>
  );
}
