'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Clock, Hourglass, CalendarDays, Equal } from '@/components/shared/sprite-icons';

/**
 * Time Calculator — two sections.
 *
 * (a) Duration add/subtract: convert both durations to seconds
 *     (d·86400 + h·3600 + m·60 + s), apply the operator, then renormalize
 *     with div/mod — borrowing is automatic. Negative results keep a sign.
 * (b) Clock math: minutes since midnight ± offset minutes, wrapped mod 1440;
 *     Math.floor(raw / 1440) yields the day shift (next/previous day chip).
 */

interface Props { faqs: { q: string; a: string }[] }

const fmtInt = (v: number): string => Math.round(v).toLocaleString('en-US');
const fmtDec = (v: number, frac = 2): string =>
  Number.isFinite(v) ? new Intl.NumberFormat('en-US', { maximumFractionDigits: frac }).format(v) : '—';

const num = (s: string): number | null => {
  const t = s.trim();
  if (t === '') return null;
  const v = Number(t);
  return Number.isFinite(v) ? v : NaN;
};

const pad2 = (n: number): string => String(n).padStart(2, '0');

function splitDuration(totalSec: number) {
  const neg = totalSec < 0;
  const abs = Math.abs(Math.round(totalSec));
  return {
    neg,
    days: Math.floor(abs / 86400),
    hours: Math.floor((abs % 86400) / 3600),
    minutes: Math.floor((abs % 3600) / 60),
    seconds: abs % 60,
  };
}

const FEATURES = [
  { icon: Clock, title: 'Durations + Clock Math', desc: 'One tool covers both: add or subtract whole durations like 1 d 8 h 30 m 45 s, and shift wall-clock times like 08:30 by hours and minutes.' },
  { icon: Hourglass, title: 'Borrowing Handled', desc: 'Values are folded into seconds and split back with division and remainder, so 45 s + 50 s becomes 1 m 35 s automatically — no manual carrying, ever.' },
  { icon: CalendarDays, title: 'Midnight-Aware Clocks', desc: 'Clock results wrap modulo 24 h: 23:30 + 2 h 30 m reads 02:00 with a "next day" chip, and subtracting past 00:00 flags "previous day".' },
  { icon: Equal, title: 'Three Totals at Once', desc: 'The breakdown panel converts the result into total seconds, total minutes, and total hours simultaneously — 134,195 s is 2,236.58 min or 37.28 h.' },
];

const HOW_IT_WORKS = [
  { icon: Clock, title: '1. Set the Base Duration', desc: 'Type the starting length in days, hours, minutes, and seconds. Leave a box empty or at zero to skip that unit.' },
  { icon: Equal, title: '2. Add or Subtract a Second Duration', desc: 'Pick the + or − operator and enter the second length. The normalized days/hours/minutes/seconds result updates instantly.' },
  { icon: CalendarDays, title: '3. Shift a Clock Time', desc: 'In the clock section, enter a start time, an offset, and the direction — the result time appears with a next/previous-day chip when it crosses midnight.' },
];

export default function TimeCalculatorClient({ faqs }: Props) {
  // (a) duration inputs
  const [bd, setBd] = useState('1');
  const [bh, setBh] = useState('8');
  const [bm, setBm] = useState('30');
  const [bs, setBs] = useState('45');
  const [op1, setOp1] = useState<'+' | '−'>('+');
  const [sd, setSd] = useState('0');
  const [sh, setSh] = useState('4');
  const [sm, setSm] = useState('45');
  const [ss, setSs] = useState('50');

  // (b) clock inputs
  const [clockStart, setClockStart] = useState('08:30');
  const [clockOp, setClockOp] = useState<'+' | '−'>('+');
  const [clockH, setClockH] = useState('2');
  const [clockM, setClockM] = useState('45');

  // ——— (a) duration math ———
  const dur = useMemo(() => {
    const fields = [bd, bh, bm, bs, sd, sh, sm, ss];
    if (fields.every((f) => f.trim() === '')) return { state: 'empty' as const };
    const vals = fields.map((f) => num(f) ?? 0);
    if (vals.some((v) => Number.isNaN(v))) return { state: 'invalid' as const };
    if (vals.some((v) => v < 0)) return { state: 'negative-input' as const };

    const sign = op1 === '+' ? 1 : -1;
    const baseTotal = vals[0] * 86400 + vals[1] * 3600 + vals[2] * 60 + vals[3];
    const secondTotal = vals[4] * 86400 + vals[5] * 3600 + vals[6] * 60 + vals[7];
    const total = baseTotal + sign * secondTotal;
    return {
      state: 'ok' as const,
      ...splitDuration(total),
      baseTotal,
      secondTotal,
      total,
      totalMinutes: total / 60,
      totalHours: total / 3600,
    };
  }, [bd, bh, bm, bs, op1, sd, sh, sm, ss]);

  // ——— (b) clock math ———
  const clock = useMemo(() => {
    if (clockStart.trim() === '') return { state: 'empty' as const };
    const mStart = clockStart.match(/^(\d{1,2}):(\d{2})$/);
    if (!mStart) return { state: 'invalid' as const };
    const startMin = Number(mStart[1]) * 60 + Number(mStart[2]);
    const h = num(clockH) ?? 0;
    const m = num(clockM) ?? 0;
    if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || m < 0) return { state: 'invalid' as const };
    const offsetMin = h * 60 + m;
    const raw = startMin + (clockOp === '+' ? 1 : -1) * offsetMin;
    const wrapped = ((raw % 1440) + 1440) % 1440;
    const dayShift = Math.floor(raw / 1440);
    return {
      state: 'ok' as const,
      result: `${pad2(Math.floor(wrapped / 60))}:${pad2(wrapped % 60)}`,
      dayShift,
      offsetMin,
    };
  }, [clockStart, clockOp, clockH, clockM]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';
  const unitCls = 'text-center text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/70 mb-1';

  const unitRow = (prefix: string, pairs: [string, (v: string) => void][]) => (
    <div className="grid grid-cols-4 gap-2">
      {(['Days', 'Hours', 'Min', 'Sec'] as const).map((u, i) => (
        <div key={u}>
          <div className={unitCls}>{u}</div>
          <NumberInput
            type="number"
            inputMode="numeric"
            min={0}
            step="1"
            className={`${inputCls} text-center`}
            value={pairs[i][0]}
            onChange={(e) => pairs[i][1](e.target.value)}
            aria-label={`${prefix} ${u.toLowerCase()}`}
          />
        </div>
      ))}
    </div>
  );

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Time Calculator"
      seoTitle="Time Calculator"
      seoDescription="Add or subtract durations with automatic borrowing, plus clock-time math that wraps across midnight."
      icon={Clock}
      statusNote="100% on-device"
      tagline="Duration arithmetic in days/hours/minutes/seconds and clock shifts that wrap correctly past midnight."
      features={FEATURES}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* SECTION A — durations */}
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">A · Add or Subtract Durations</div>

              <div>
                <label className={labelCls}>Base Time</label>
                {unitRow('Base', [[bd, setBd], [bh, setBh], [bm, setBm], [bs, setBs]])}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[88px_1fr] sm:items-end">
                <div>
                  <label htmlFor="time-op1" className={labelCls}>Operator</label>
                  <Select value={op1} onValueChange={(v) => setOp1(v as '+' | '−')}>
                    <SelectTrigger id="time-op1" className="h-11 text-sm" aria-label="Duration operator">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="+">+ (add)</SelectItem>
                      <SelectItem value="−">− (subtract)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className={labelCls}>Second Time</label>
                  {unitRow('Second', [[sd, setSd], [sh, setSh], [sm, setSm], [ss, setSs]])}
                </div>
              </div>

              {dur.state === 'empty' && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Hourglass className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter a base time (and a second time) to add or subtract durations.</p>
                </div>
              )}
              {dur.state === 'invalid' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">All duration fields must be valid numbers.</p>
                </div>
              )}
              {dur.state === 'negative-input' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Duration fields cannot be negative — use the operator to subtract instead.</p>
                </div>
              )}

              {dur.state === 'ok' && (
                <>
                  {/* Normalized result */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Normalized Result</div>
                    <div className="flex items-end justify-center gap-3 sm:gap-4 flex-wrap">
                      {dur.neg && <span className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none">−</span>}
                      {([
                        ['DAYS', dur.days],
                        ['HOURS', dur.hours],
                        ['MINUTES', dur.minutes],
                        ['SECONDS', dur.seconds],
                      ] as const).map(([lbl, v]) => (
                        <div key={lbl}>
                          <div className="text-2xl sm:text-3xl font-bold font-mono text-foreground leading-none">{v.toLocaleString('en-US')}</div>
                          <div className="text-[10px] text-muted-foreground font-semibold mt-1">{lbl}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    <span className="font-mono font-bold text-foreground">{fmtInt(dur.baseTotal)} s {op1} {fmtInt(dur.secondTotal)} s = {fmtInt(dur.total)} s</span>
                    {dur.neg && ' — negative duration: the subtracted time exceeds the base time.'}
                  </p>
                </>
              )}

              {/* SECTION B — clock math */}
              <div className="border-t border-border pt-4 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">B · Clock Time Math</div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_88px_1fr] sm:items-end">
                <div>
                  <label htmlFor="clock-start" className={labelCls}>Start Time</label>
                  <Input id="clock-start" type="time" value={clockStart} onChange={(e) => setClockStart(e.target.value)} className={inputCls} aria-label="Start clock time" />
                </div>
                <div>
                  <label htmlFor="clock-op" className={labelCls}>Operator</label>
                  <Select value={clockOp} onValueChange={(v) => setClockOp(v as '+' | '−')}>
                    <SelectTrigger id="clock-op" className="h-11 text-sm" aria-label="Clock operator">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="+">+</SelectItem>
                      <SelectItem value="−">−</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="clock-h" className={labelCls}>Offset h</label>
                    <NumberInput id="clock-h" type="number" inputMode="numeric" min={0} step="1" className={`${inputCls} text-center`} value={clockH} onChange={(e) => setClockH(e.target.value)} aria-label="Offset hours" />
                  </div>
                  <div>
                    <label htmlFor="clock-m" className={labelCls}>Offset m</label>
                    <NumberInput id="clock-m" type="number" inputMode="numeric" min={0} step="1" className={`${inputCls} text-center`} value={clockM} onChange={(e) => setClockM(e.target.value)} aria-label="Offset minutes" />
                  </div>
                </div>
              </div>

              {clock.state === 'empty' && (
                <p className="rounded-lg border border-border/60 bg-muted/30 px-3.5 py-3 text-center text-[12px] text-muted-foreground">Pick a start time to shift the clock.</p>
              )}
              {clock.state === 'invalid' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Offset must be a valid, non-negative time.</p>
                </div>
              )}

              {clock.state === 'ok' && (
                <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                  <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Result Clock Time</div>
                  <div className="flex items-center justify-center gap-3">
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none">{clock.result}</div>
                    {clock.dayShift === 1 && (
                      <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">Next Day</span>
                    )}
                    {clock.dayShift === -1 && (
                      <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">Previous Day</span>
                    )}
                  </div>
                  <div className="mt-2 font-mono text-[12px] font-bold text-foreground">
                    {clockStart} {clockOp} {clock.offsetMin.toLocaleString('en-US')} min
                    {clock.dayShift !== 0 && ` (${clock.dayShift > 0 ? '+' : ''}${clock.dayShift} day${Math.abs(clock.dayShift) === 1 ? '' : 's'})`}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — breakdown card */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Duration Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-2.5 py-2">
              {dur.state === 'ok' ? (
                <>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Total Seconds</div>
                    <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-signal">{dur.neg ? '−' : ''}{fmtInt(Math.abs(dur.total))} s</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Total Minutes</div>
                    <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-foreground">{fmtDec(dur.totalMinutes)} min</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Total Hours</div>
                    <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-foreground">{fmtDec(dur.totalHours)} h</div>
                  </div>
                  <p className="px-1 text-[11px] leading-relaxed text-muted-foreground">
                    The same duration read three ways — 1 day = 24 h = 1,440 min = 86,400 s, so the totals always agree with the normalized result on the left.
                  </p>
                </>
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">
                  Enter the base and second durations to see the result expressed in total seconds, total minutes, and total hours.
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Clock math wraps at 24 h (1,440 minutes) — a "next day" or "previous day" chip marks any midnight crossing.
            </p>
          </div>
        </div>
      }
    />
  );
}
