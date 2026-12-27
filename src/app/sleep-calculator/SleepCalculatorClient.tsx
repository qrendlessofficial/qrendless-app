'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Input } from '@/components/ui/input';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Moon, Clock, Hourglass, CalendarDays } from '@/components/shared/sprite-icons';

/**
 * Sleep Calculator — 100% browser-based pure JS clock math (no server, no Canvas, no API).
 *
 * Sleep cycles: 90 minutes each; options n = 6, 5, 4, 3 cycles (9 h … 4.5 h).
 * "Wake up at" mode:  bedtime  = wake − latency − n × 90   (mod 24 h)
 * "Go to bed now":    wake    = now   + latency + n × 90   (mod 24 h)
 * Latency = minutes to fall asleep (default 14).
 */

const CYCLES = [6, 5, 4, 3] as const;
const CYCLE_MIN = 90;

function parseTime(t: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const mm = Number(m[2]);
  if (h < 0 || h > 23 || mm < 0 || mm > 59) return null;
  return h * 60 + mm;
}

function fmtTime(totalMin: number): string {
  if (!isFinite(totalMin) || isNaN(totalMin)) return '—';
  const m = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

function fmtHours(n: number): string {
  return `${Number.isInteger(n) ? n : n.toFixed(1)} h`;
}

const HOW_IT_WORKS = [
  { icon: Clock, title: '1. Pick a Mode', desc: 'Enter the alarm you cannot move ("Wake up at"), or choose "Go to bed now" to see the wake times a nap or full night gives you.' },
  { icon: Hourglass, title: '2. Set Your Latency', desc: 'Minutes it takes you to fall asleep — 14 is the average. It is subtracted (or added) so the times are honest lights-out times.' },
  { icon: CalendarDays, title: '3. Choose a Cycle Count', desc: 'Five or six cycles (7.5-9 h) suit most adults; three or four are the short-night options. Read the matching time off the chip.' },
];

const SCIENCE_NOTES = [
  'A sleep cycle runs about 90 minutes through light sleep, deep sleep and REM.',
  'Waking mid-cycle triggers sleep inertia — cycle-aligned alarms simply feel easier.',
  'Cycles vary from 80 to 100 minutes between people; the 14-minute average fall-asleep lag is already accounted for.',
];

interface OptionRow {
  n: number;
  hours: number;
  time: string;
  recommended: boolean;
}

export default function SleepCalculatorClient({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [mode, setMode] = useState<string>('wake');
  const [wakeTime, setWakeTime] = useState<string>('07:00');
  const [latency, setLatency] = useState<number>(14);

  // Device clock is only needed for "Go to bed now" mode, which is never the
  // initial render — so reading it in useMemo is hydration-safe.
  const nowMin = useMemo(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }, [mode]);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const lat = isFinite(latency) ? Math.min(120, Math.max(0, Math.round(latency))) : 0;
    if (mode === 'wake') {
      const wake = parseTime(wakeTime);
      if (wake === null) return { ok: false as const, rows: [] as OptionRow[] };
      const rows: OptionRow[] = CYCLES.map((n) => ({
        n,
        hours: (n * CYCLE_MIN) / 60,
        time: fmtTime(wake - lat - n * CYCLE_MIN),
        recommended: n >= 5,
      }));
      return { ok: true as const, rows, target: fmtTime(wake), verb: 'bed by' as const };
    }
    const rows: OptionRow[] = CYCLES.map((n) => ({
      n,
      hours: (n * CYCLE_MIN) / 60,
      time: fmtTime(nowMin + lat + n * CYCLE_MIN),
      recommended: n >= 5,
    }));
    return { ok: true as const, rows, target: fmtTime(nowMin), verb: 'wake at' as const };
  }, [mode, wakeTime, latency, nowMin]);

  return (
    <GeneratorToolShell toolFirst={true} bareTool={true}
      title="Sleep Calculator"
      seoTitle="Sleep Calculator"
      seoDescription="Free sleep calculator. Enter your wake-up time and fall-asleep lag to see bedtimes for 3-6 complete 90-minute sleep cycles, or go to bed now and get matching wake times. All math runs on-device."
      icon={Moon}
      statusNote="100% on-device"
      tagline="Cycle-aligned bedtimes and wake times around 90-minute sleep cycles."
      features={[
        { icon: Moon, title: 'Wake-Up Mode', desc: 'Enter an alarm like 07:00 and get four bedtimes at once — 6 cycles (9 h) down to 3 (4.5 h), latency already subtracted.' },
        { icon: Clock, title: 'Go-to-Bed-Now Mode', desc: 'Lying down right now? The tool anchors to your device clock and lists the four matching wake times, latency included.' },
        { icon: Hourglass, title: 'Latency-Aware Times', desc: 'The average 14-minute drift-off is built into every result, so a listed bedtime is when to get into bed — not wishful lights-out.' },
        { icon: CalendarDays, title: 'Cycle Science Notes', desc: 'Why 90 minutes, why waking mid-cycle grogs you out, and when short nights are acceptable — written next to the chart, not buried.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Mode */}
              <div>
                <label htmlFor="sleep-mode" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Mode</label>
                <Select value={mode} onValueChange={setMode}>
                  <SelectTrigger id="sleep-mode" className="h-11 w-full text-sm" aria-label="Sleep calculator mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="wake">Wake Up At — find bedtimes</SelectItem>
                    <SelectItem value="bed">Go To Bed Now — find wake times</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Wake time (wake mode) */}
              {mode === 'wake' ? (
                <div>
                  <label htmlFor="sleep-wake" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Target Wake Time</label>
                  <Input
                    id="sleep-wake"
                    type="time"
                    value={wakeTime}
                    onChange={(e) => setWakeTime(e.target.value || '07:00')}
                    className="h-11 text-sm"
                  />
                </div>
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-4 text-center">
                  <p className="text-[12px] text-muted-foreground">
                    Anchored to your device clock: <span className="font-bold text-foreground">{calc.ok ? calc.target : '—'}</span> — lights out now, the chips below are your wake options.
                  </p>
                </div>
              )}

              {/* Latency */}
              <div>
                <label htmlFor="sleep-latency" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Fall-asleep Latency (min)</label>
                <NumberInput
                  id="sleep-latency"
                  type="number" inputMode="numeric" min={0} max={120}
                  value={latency || ''}
                  onChange={(e) => setLatency(Math.min(120, Math.max(0, Math.round(parseNum(e.target.value)))))}
                  className="h-11 text-sm"
                  placeholder="14"
                />
                <p className="mt-1 text-[10px] text-muted-foreground/70">0-120 min — 14 is the adult average.</p>
              </div>

              {/* Results */}
              {!calc.ok ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[12px] font-medium text-red-600 dark:text-red-400">
                    Enter a valid wake time (HH:MM) to compute bedtimes.
                  </p>
                </div>
              ) : (
                <>
                  {/* Option chips */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {calc.rows.map((r) => (
                      <div
                        key={r.n}
                        className={`rounded-lg border px-3.5 py-3 ${
                          r.recommended ? 'border-signal/40 bg-signal/5' : 'border-border/40 bg-muted/30'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                            {r.n} cycles · {fmtHours(r.hours)}
                          </span>
                          {r.recommended ? (
                            <span className="rounded-full border border-signal/40 px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase tracking-wider text-signal">recommended</span>
                          ) : null}
                        </div>
                        <div className={`mt-1 text-lg font-extrabold tabular-nums ${r.recommended ? 'text-signal' : 'text-foreground'}`}>
                          {r.time}
                        </div>
                        <div className="text-[9px] text-muted-foreground/70">
                          {mode === 'wake' ? 'bed by' : 'wake at'} for {r.n} full cycles
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {mode === 'wake' ? (
                      <>
                        To wake at <span className="font-bold text-foreground">{calc.target}</span> with a{' '}
                        <span className="font-bold text-foreground">{latency || 0} min</span> drift-off: six cycles (9 h) means lights out at{' '}
                        <span className="font-bold text-signal">{calc.rows[0].time}</span>; three cycles (4.5 h) is the short-night floor at{' '}
                        <span className="font-bold text-foreground">{calc.rows[3].time}</span>. Bedtime = wake − latency − n × 90 min.
                      </>
                    ) : (
                      <>
                        Getting into bed at <span className="font-bold text-foreground">{calc.target}</span> with a{' '}
                        <span className="font-bold text-foreground">{latency || 0} min</span> drift-off: after six cycles (9 h) you wake at{' '}
                        <span className="font-bold text-signal">{calc.rows[0].time}</span>; after three (4.5 h) at{' '}
                        <span className="font-bold text-foreground">{calc.rows[3].time}</span>. Wake = now + latency + n × 90 min.
                      </>
                    )}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — cycle options chart + science card */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Total Sleep per Option</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={calc.ok ? `Bar chart of total sleep: 6 cycles 9 hours, 5 cycles 7.5 hours, 4 cycles 6 hours, 3 cycles 4.5 hours` : 'Bar chart waiting for a valid wake time'}
                rows={calc.rows.map((r) => ({
                  label: `${r.n} cycles`,
                  value: r.hours,
                  formatted: fmtHours(r.hours),
                  color: r.recommended ? CHART_SIGNAL : CHART_PRIMARY,
                }))}
              />
            </div>

            {/* Cycle science card */}
            <div className="mt-4 rounded-lg border border-border/40 bg-muted/30 p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-foreground">
                <Hourglass className="h-3.5 w-3.5 text-signal" aria-hidden="true" />
                Why 90-minute cycles?
              </div>
              <ul className="mt-2.5 space-y-2">
                {SCIENCE_NOTES.map((note) => (
                  <li key={note} className="flex items-start gap-2 text-[11.5px] leading-relaxed text-muted-foreground">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-signal" aria-hidden="true" />
                    {note}
                  </li>
                ))}
              </ul>
            </div>

            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Every option steps 90 minutes — orange bars (5-6 cycles, 7.5-9 h) suit most adults. A planning aid, not medical advice.
            </p>
          </div>
        </div>
      }
    />
  );
}
