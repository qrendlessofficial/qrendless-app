'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  CalendarDays, CalendarRange, Plus, Minus, Shield, Zap, Copy, Check, Equal,
} from 'lucide-react';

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
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* ignore */ }
  }, [mode, diff, resultDate, resultDateLong]);

  return (
    <GeneratorToolShell toolFirst={true}
      title="Date Calculator"
      seoTitle="Date Calculator"
      seoDescription="Calculate the difference between two dates in days, weeks, months, and years — or add/subtract days to a date. Handles month and year boundaries correctly. 100% browser-based, no signup."
      features={[
        { icon: CalendarRange, title: 'Date Difference', desc: 'Get the precise number of days, weeks (with remainder), months, and years between two dates. Calendar-aware — borrows days from the preceding month, so Feb 28 → Mar 31 is exactly 1 month, 3 days.' },
        { icon: CalendarDays, title: 'Add / Subtract Days', desc: 'Enter a start date and a positive or negative number of days to compute the resulting date. Works across month and year boundaries (e.g. Jan 28 + 5 days = Feb 2).' },
        { icon: Zap, title: 'DST-Safe Math', desc: 'Calculations use local noon and setDate arithmetic to avoid off-by-one errors around daylight-saving transitions. The result is always the calendar date you expect.' },
        { icon: Shield, title: '100% Private', desc: 'All date math runs in your browser. No dates are uploaded to a server, no signup required, and there is no daily limit.' },
      ]}
      faqs={[
        { q: 'How is the date difference calculated?', a: 'Total days is the difference between the two dates in milliseconds divided by 86,400,000. The calendar breakdown (years, months, days) borrows days from the preceding month when the end day is earlier than the start day, so 1 month always means "same day next month".' },
        { q: 'How are weeks shown?', a: 'Weeks are total days ÷ 7 (rounded down). The remainder in days is also shown so you can see exactly "8 weeks and 3 days" instead of a fractional number.' },
        { q: 'What if the end date is before the start date?', a: 'The calculator still works — total days will be negative, and the calendar breakdown (years/months/days) is computed from the earlier date forward.' },
        { q: 'How does "add/subtract days" handle month boundaries?', a: 'It uses native JavaScript Date arithmetic: setDate(getDate() + n). The browser correctly rolls over to the next month or year. For example, January 28 + 5 days = February 2.' },
        { q: 'Are leap years handled?', a: 'Yes. JavaScript\'s native Date object understands leap years, so February 29 is valid in leap years and is handled correctly when subtracting days or computing differences.' },
      ]}
      toolArea={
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
      }
    />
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
