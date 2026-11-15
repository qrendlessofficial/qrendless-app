'use client';

import { useState, useMemo, useCallback } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Clock, Shield, Calendar, Briefcase, Copy, Check, Trash2, DollarSign, Moon,
  Wallet, Building2, Users, Calculator, FileText,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Time Card Calculator — 100% browser-based, pure JS Date/time math.
 *
 * Inputs: 7-day weekly timesheet. Each day has:
 *   - start time (HH:MM, native <input type="time">)
 *   - end time   (HH:MM)
 *   - break minutes
 * Hourly rate + optional overtime multiplier (default 1.5×).
 *
 * Daily hours = (end − start − break) / 60, with overnight handling:
 *   if end < start, end is treated as the next day (+24h).
 *
 * Weekly total → regular (≤40h) + overtime (>40h) → pay =
 *   regular × rate + overtime × rate × otMult
 *
 * "Copy timesheet" button exports a plain-text weekly summary.
 */

interface DayEntry {
  name: string;
  start: string; // "09:00" or ""
  end: string;   // "17:30" or ""
  breakMin: number;
}

const DEFAULT_DAYS: DayEntry[] = [
  { name: 'Mon', start: '09:00', end: '17:00', breakMin: 30 },
  { name: 'Tue', start: '09:00', end: '17:00', breakMin: 30 },
  { name: 'Wed', start: '09:00', end: '17:00', breakMin: 30 },
  { name: 'Thu', start: '09:00', end: '17:00', breakMin: 30 },
  { name: 'Fri', start: '09:00', end: '17:00', breakMin: 30 },
  { name: 'Sat', start: '', end: '', breakMin: 0 },
  { name: 'Sun', start: '', end: '', breakMin: 0 },
];

function parseTimeToMinutes(t: string): number | null {
  if (!t) return null;
  const m = t.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  if (h < 0 || h > 23 || mm < 0 || mm > 59) return null;
  return h * 60 + mm;
}

function computeDayHours(d: DayEntry): { hours: number; overnight: boolean } {
  const s = parseTimeToMinutes(d.start);
  const e = parseTimeToMinutes(d.end);
  if (s === null || e === null) return { hours: 0, overnight: false };
  let end = e;
  const overnight = e < s;
  if (overnight) end = e + 1440; // next day
  const raw = (end - s - (d.breakMin || 0)) / 60;
  return { hours: Math.max(0, raw), overnight };
}

function fmtHours(n: number): string {
  if (!isFinite(n)) return '0.00';
  return n.toFixed(2);
}

function fmtMoney(n: number): string {
  if (!isFinite(n)) return '0.00';
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const HOW_IT_WORKS = [
  { icon: Clock, title: '1. Enter Clock-In/Out', desc: 'Type your start and end times for each work day — including lunch breaks.' },
  { icon: Calendar, title: '2. Add All Work Days', desc: 'Enter times for each day of the week — the calculator totals hours automatically.' },
  { icon: Wallet, title: '3. See Hours & Pay', desc: 'Get total regular hours, overtime hours, and gross pay — with your hourly rate.' },
];

const USE_CASES = [
  { icon: Clock, name: 'Hourly Workers', desc: 'Track work hours accurately — calculate weekly pay from time card entries.' },
  { icon: Briefcase, name: 'Freelancers', desc: 'Bill clients by the hour — log start/end times and calculate billable hours.' },
  { icon: Building2, name: 'Employers', desc: 'Verify employee time cards — calculate gross pay before running payroll.' },
  { icon: Users, name: 'Contractors', desc: 'Track project hours — calculate billable time across multiple projects.' },
  { icon: Calculator, name: 'Temp Workers', desc: 'Log varying daily hours — see total pay including overtime if applicable.' },
  { icon: FileText, name: 'Payroll Admins', desc: 'Reconcile time card data — verify hours before processing payroll.' },
];

const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-3xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Time Card Calculator: The Complete Guide</h2>
        </div>
        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-strong:text-foreground">
          <p>A time card calculator computes total work hours and gross pay from clock-in and clock-out times. By entering your daily start and end times, you can see regular hours, overtime, and total pay for the week.</p>
                <h3>How Time Card Calculation Works</h3>
                <p>For each work day, subtract the clock-in time from the clock-out time, then subtract unpaid break time. Add up all daily hours for the weekly total. Hours over 40 are typically overtime.</p>

                <h3>Understanding Overtime</h3>
                <p>Under US federal law, hours over 40 in a workweek must be paid at 1.5 times the regular rate. Some states have daily overtime. This calculator separates regular and overtime hours.</p>

                <h3>Who Uses a Time Card Calculator?</h3>
                <p>Hourly workers, freelancers, employers, contractors, temp workers, and payroll administrators.</p>

                <h3>Tips for Accurate Time Tracking</h3>
                <p>Clock in and out at the exact time. Track unpaid lunch breaks separately. Keep a record of each day times. Use this calculator daily rather than remembering at week end.</p>

                <h3>Ready to Calculate Your Hours?</h3>
                <p>Enter your clock-in and clock-out times above. The calculator shows total regular hours, overtime hours, and gross pay.</p>

        </article>
      </div>
    </div>
  </section>
);

export default function TimeCardCalculatorClient() {
  const [days, setDays] = useState<DayEntry[]>(DEFAULT_DAYS);
  const [hourlyRate, setHourlyRate] = useState('20');
  const [otMult, setOtMult] = useState('1.5');
  const [applyOt, setApplyOt] = useState(true);
  const [copied, setCopied] = useState(false);

  const dayResults = useMemo(() => days.map((d) => ({ ...d, ...computeDayHours(d) })), [days]);
  const totalHours = useMemo(() => dayResults.reduce((s, d) => s + d.hours, 0), [dayResults]);
  const regularHours = useMemo(() => Math.min(40, totalHours), [totalHours]);
  const overtimeHours = useMemo(() => Math.max(0, totalHours - 40), [totalHours]);

  const pay = useMemo(() => {
    const rate = parseFloat(hourlyRate);
    if (!isFinite(rate) || rate < 0) return 0;
    const mult = applyOt ? (parseFloat(otMult) || 1) : 1;
    if (!isFinite(mult) || mult < 1) return totalHours * rate;
    return regularHours * rate + overtimeHours * rate * mult;
  }, [totalHours, regularHours, overtimeHours, hourlyRate, otMult, applyOt]);

  const updateDay = (i: number, patch: Partial<DayEntry>) => {
    setDays((prev) => prev.map((d, idx) => (idx === i ? { ...d, ...patch } : d)));
  };

  const clearAll = useCallback(() => {
    setDays(DEFAULT_DAYS.map((d) => ({ ...d, start: '', end: '', breakMin: 0 })));
  }, []);

  const handleCopy = useCallback(async () => {
    const rate = parseFloat(hourlyRate);
    const rateStr = isFinite(rate) ? `$${rate.toFixed(2)}/hr` : '$—/hr';
    const lines: string[] = ['Weekly Timesheet', '----------------'];
    for (const d of dayResults) {
      const start = d.start || '  --  ';
      const end = d.end || '  --  ';
      const brk = d.breakMin ? `(${d.breakMin}m break)` : '';
      const ovn = d.overnight ? ' *overnight' : '';
      lines.push(`${d.name}: ${start}–${end} ${brk}${ovn} = ${fmtHours(d.hours)}h`);
    }
    lines.push('----------------');
    lines.push(`Total: ${fmtHours(totalHours)}h (Regular: ${fmtHours(regularHours)}h, Overtime: ${fmtHours(overtimeHours)}h)`);
    lines.push(`Rate: ${rateStr}${applyOt ? ` (OT ×${parseFloat(otMult) || 1})` : ''}`);
    lines.push(`Gross pay: $${fmtMoney(pay)}`);
    const ok = await safeCopyToClipboard(lines.join('\n'));
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Copy failed — please copy manually.');
    }
  }, [dayResults, totalHours, regularHours, overtimeHours, hourlyRate, otMult, applyOt, pay]);

  return (
    <GeneratorToolShell toolFirst={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/time-card-calculator.webp"
          alt="Free online time card calculator computing work hours, breaks, overtime, and gross pay from weekly time sheets"
        />
      }
      title="Time Card Calculator"
      seoTitle="Time Card Calculator"
      seoDescription="Calculate weekly work hours and pay from a 7-day timesheet. Enter start/end times and break minutes per day. Get daily hours, weekly total, regular + overtime (over 40h), and gross pay. Handles overnight shifts. Copy timesheet to clipboard."
      icon={Clock}
      statusNote="100% on-device"
      tagline="Weekly hours and pay from daily clock-ins with breaks."
      inlineNav={<ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/time-card-calculator/" family="Calculators" />}
      features={[
        { icon: Clock, title: 'Daily + Weekly Hours', desc: 'Enter start/end times and break minutes for each of the 7 days. The calculator instantly returns daily hours and the weekly total, with overnight-shift handling built in.' },
        { icon: Briefcase, title: 'Regular + Overtime', desc: 'Weekly hours are split into regular (up to 40h) and overtime (everything above 40h). The overtime multiplier defaults to 1.5× but is fully adjustable.' },
        { icon: Moon, title: 'Overnight Shifts', desc: 'If end time is earlier than start time the calculator automatically treats the shift as crossing midnight — e.g. 22:00 → 06:00 = 8 hours, not negative 16.' },
        { icon: Shield, title: '100% Private', desc: 'Your timesheet stays in your browser. No clock data is uploaded, no signup, no daily limit. Copy your final timesheet to paste into payroll or invoice software.' },
      ]}
      faqs={[
        { q: 'How are daily hours calculated?', a: 'For each day: hours = (end − start − break) / 60. The start and end times come from native time inputs (HH:MM). Break minutes are subtracted before dividing by 60. If either time is left blank, that day counts as 0 hours (a day off).' },
        { q: 'How are overnight shifts handled?', a: 'If the end time is earlier than the start time, the calculator assumes the shift crossed midnight and adds 24 hours to the end. For example, a 22:00 → 06:00 shift with no break = (6 + 24 − 22) hours = 8 hours. The row is marked with an overnight indicator.' },
        { q: 'What counts as overtime?', a: 'By default, anything above 40 hours in the week is overtime. The calculator splits total hours into regular (≤ 40) and overtime (> 40). The overtime multiplier defaults to 1.5× but you can change it (e.g. 2.0 for double time) or uncheck the box to pay everything at straight time.' },
        { q: 'How is gross pay computed?', a: 'With overtime enabled: pay = regular × rate + overtime × rate × multiplier (default 1.5). With the "Apply overtime multiplier" box unchecked, all hours are paid at the straight rate: pay = total × rate. Use whichever matches your employer\'s policy.' },
        { q: 'Can I copy the timesheet?', a: 'Yes — the Copy button produces a plain-text weekly summary (day-by-day hours + totals + gross pay) that you can paste into an email, payroll system, or invoice. The summary includes overnight markers and the OT multiplier used.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Header row */}
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <Calendar className="h-3 w-3" /> Weekly Timesheet
            </div>
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground hover:text-foreground"
              aria-label="Clear timesheet"
            >
              <Trash2 className="h-3 w-3" /> Clear
            </button>
          </div>

          {/* Day rows */}
          <div className="space-y-2">
            {dayResults.map((d, i) => (
              <div key={d.name} className="rounded-md border border-border/30 px-2.5 py-2 bg-card/40">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-foreground">{d.name}</span>
                    {d.overnight && (
                      <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-violet-600 dark:text-violet-400 bg-violet-500/10 rounded px-1 py-0.5">
                        <Moon className="h-2.5 w-2.5" /> overnight
                      </span>
                    )}
                  </div>
                  <span className={`font-mono text-sm font-bold ${d.hours > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                    {fmtHours(d.hours)}h
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">Start</label>
                    <Input type="time" value={d.start} onChange={(e) => updateDay(i, { start: e.target.value })} aria-label={`${d.name} start time`} className="h-8 text-xs" />
                  </div>
                  <div>
                    <label className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">End</label>
                    <Input type="time" value={d.end} onChange={(e) => updateDay(i, { end: e.target.value })} aria-label={`${d.name} end time`} className="h-8 text-xs" />
                  </div>
                  <div>
                    <label className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">Break (min)</label>
                    <Input type="number" inputMode="numeric" min="0" step="5" value={d.breakMin || ''} onChange={(e) => updateDay(i, { breakMin: Math.max(0, parseInt(e.target.value || '0', 10)) })} aria-label={`${d.name} break minutes`} className="h-8 text-xs" placeholder="0" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pay inputs */}
          <div className="border-t border-border/40 pt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Hourly rate ($)</label>
                <Input type="number" inputMode="decimal" step="any" min="0" value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} aria-label="Hourly rate" />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">OT multiplier</label>
                <Input type="number" inputMode="decimal" step="any" min="1" value={otMult} onChange={(e) => setOtMult(e.target.value)} disabled={!applyOt} aria-label="Overtime multiplier" className={!applyOt ? 'opacity-50' : ''} />
              </div>
            </div>
            <label className="flex items-center gap-2 cursor-pointer rounded-md border border-border/40 px-2.5 py-2 hover:bg-muted/40 transition-colors">
              <Checkbox checked={applyOt} onCheckedChange={(v) => setApplyOt(v === true)} />
              <span className="text-[11px] font-medium text-foreground">Apply overtime multiplier (1.5×) to hours over 40</span>
            </label>
          </div>

          {/* Summary */}
          <div className="grid grid-cols-3 gap-2">
            <SummaryStat label="Total Hours" value={`${fmtHours(totalHours)}h`} highlight />
            <SummaryStat label="Regular" value={`${fmtHours(regularHours)}h`} />
            <SummaryStat label="Overtime" value={`${fmtHours(overtimeHours)}h`} accent={overtimeHours > 0 ? 'amber' : undefined} />
          </div>

          {/* Pay headline */}
          <div className="flex items-stretch gap-2">
            <div className="flex-1 min-w-0 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-3 flex items-center justify-between">
              <div>
                <div className="text-[10px] text-muted-foreground mb-0.5 uppercase tracking-wider flex items-center gap-1">
                  <DollarSign className="h-3 w-3" /> Gross Pay
                </div>
                <div className="font-mono text-2xl sm:text-3xl font-bold text-emerald-600 dark:text-emerald-400 break-all">
                  ${fmtMoney(pay)}
                </div>
              </div>
            </div>
            <Button onClick={handleCopy} variant="default" className="shrink-0 h-auto px-3 flex-col gap-0.5" aria-label="Copy timesheet">
              {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              <span className="text-[9px] font-semibold">{copied ? 'Copied!' : 'Timesheet'}</span>
            </Button>
          </div>

          {copied && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1"><Check className="h-3 w-3" /> Weekly timesheet copied to clipboard</p>}
        </div>
      }
    howItWorks={HOW_IT_WORKS}
      useCases={USE_CASES}
      guide={guideContent}
          />
  );
}

function SummaryStat({ label, value, highlight, accent }: { label: string; value: string; highlight?: boolean; accent?: 'amber' }) {
  const borderClass = highlight
    ? 'border-primary/40 bg-primary/10'
    : accent === 'amber'
    ? 'border-amber-500/30 bg-amber-500/10'
    : 'border-border/40 bg-muted/20';
  const textClass = highlight
    ? 'text-primary'
    : accent === 'amber'
    ? 'text-amber-600 dark:text-amber-400'
    : 'text-foreground';
  return (
    <div className={`rounded-lg border ${borderClass} px-2.5 py-2 text-center`}>
      <div className="text-[9px] text-muted-foreground uppercase tracking-wider">{label}</div>
      <div className={`font-mono text-base sm:text-lg font-bold ${textClass}`}>{value}</div>
    </div>
  );
}
