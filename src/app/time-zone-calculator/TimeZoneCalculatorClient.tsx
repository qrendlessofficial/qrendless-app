'use client';

import { useEffect, useMemo, useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Globe, Clock, MapPin, CalendarDays } from '@/components/shared/sprite-icons';

/**
 * Time Zone Calculator — real conversions via Intl.DateTimeFormat(timeZone),
 * i.e. the browser's built-in IANA tz database (DST included, no fake tables).
 *
 * Offset trick: format the SAME instant in a zone with formatToParts, rebuild
 * the wall time as UTC (asUTC), and offset = asUTC − instant (minutes).
 * Wall-time input is resolved to an instant with two guess-and-adjust passes:
 * instant = Date.UTC(wall) − zonedOffset(guess), twice.
 * The difference between the From/To offsets at that instant is the gap shown.
 */

interface Props { faqs: { q: string; a: string }[] }

const ZONES: { id: string; label: string }[] = [
  { id: 'America/New_York', label: 'New York' },
  { id: 'America/Chicago', label: 'Chicago' },
  { id: 'America/Denver', label: 'Denver' },
  { id: 'America/Los_Angeles', label: 'Los Angeles' },
  { id: 'America/Sao_Paulo', label: 'São Paulo' },
  { id: 'Europe/London', label: 'London' },
  { id: 'Europe/Paris', label: 'Paris' },
  { id: 'Europe/Berlin', label: 'Berlin' },
  { id: 'Europe/Moscow', label: 'Moscow' },
  { id: 'Africa/Cairo', label: 'Cairo' },
  { id: 'Africa/Lagos', label: 'Lagos' },
  { id: 'Asia/Dubai', label: 'Dubai' },
  { id: 'Asia/Karachi', label: 'Karachi' },
  { id: 'Asia/Kolkata', label: 'Kolkata' },
  { id: 'Asia/Dhaka', label: 'Dhaka' },
  { id: 'Asia/Shanghai', label: 'Shanghai' },
  { id: 'Asia/Tokyo', label: 'Tokyo' },
  { id: 'Asia/Seoul', label: 'Seoul' },
  { id: 'Asia/Singapore', label: 'Singapore' },
  { id: 'Australia/Sydney', label: 'Sydney' },
  { id: 'Pacific/Auckland', label: 'Auckland' },
  { id: 'UTC', label: 'UTC' },
];

// ——— formatter caches (constructing Intl objects per render is wasteful) ———
const partsCache = new Map<string, Intl.DateTimeFormat>();
const timeCache = new Map<string, Intl.DateTimeFormat>();
const dayCache = new Map<string, Intl.DateTimeFormat>();

function partsFmt(zone: string): Intl.DateTimeFormat {
  let f = partsCache.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: zone, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    partsCache.set(zone, f);
  }
  return f;
}

function timeFmt(zone: string): Intl.DateTimeFormat {
  let f = timeCache.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' });
    timeCache.set(zone, f);
  }
  return f;
}

function dayFmt(zone: string): Intl.DateTimeFormat {
  let f = dayCache.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone: zone, weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    dayCache.set(zone, f);
  }
  return f;
}

function zonedParts(ms: number, zone: string): { wall: { y: number; mo: number; d: number; h: number; mi: number; s: number }; offsetMin: number } | null {
  try {
    const parts = partsFmt(zone).formatToParts(new Date(ms));
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    const wall = { y: get('year'), mo: get('month'), d: get('day'), h: get('hour'), mi: get('minute'), s: get('second') };
    if ([wall.y, wall.mo, wall.d, wall.h, wall.mi, wall.s].some(Number.isNaN)) return null;
    const asUTC = Date.UTC(wall.y, wall.mo - 1, wall.d, wall.h, wall.mi, wall.s);
    const offsetMin = Math.round((asUTC - ms) / 60000);
    return { wall, offsetMin };
  } catch {
    return null;
  }
}

function wallToInstant(wall: { y: number; mo: number; d: number; h: number; mi: number }, zone: string): number {
  const asUTC = () => Date.UTC(wall.y, wall.mo - 1, wall.d, wall.h, wall.mi, 0);
  let guess = asUTC();
  for (let k = 0; k < 2; k++) {
    const off = zonedParts(guess, zone)?.offsetMin ?? 0;
    guess = asUTC() - off * 60000;
  }
  return guess;
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

function zonedInputString(ms: number, zone: string): string | null {
  const z = zonedParts(ms, zone);
  if (!z) return null;
  return `${z.wall.y}-${pad2(z.wall.mo)}-${pad2(z.wall.d)}T${pad2(z.wall.h)}:${pad2(z.wall.mi)}`;
}

function fmtOffset(offMin: number): string {
  const abs = Math.abs(offMin);
  return `UTC${offMin >= 0 ? '+' : '−'}${pad2(Math.floor(abs / 60))}:${pad2(abs % 60)}`;
}

function fmtDiff(diffMin: number): string {
  const abs = Math.abs(diffMin);
  const core = abs % 60 === 0 ? `${abs / 60}` : `${Math.floor(abs / 60)}:${pad2(abs % 60)}`;
  return `${diffMin >= 0 ? '+' : '−'}${core} h`;
}

function nowToLocalInput(ms: number, zone: string): string {
  return zonedInputString(ms, zone) ?? '';
}

const FEATURES = [
  { icon: Globe, title: '22 Major Zones Built In', desc: 'From America/New_York to Pacific/Auckland plus UTC — every zone your distributed team actually schedules across, selectable in two clicks.' },
  { icon: Clock, title: 'Real Browser IANA Data', desc: 'Conversions run through Intl.DateTimeFormat with the timeZone option, so offsets come from your browser\u2019s own IANA database — the same source your OS clock uses.' },
  { icon: MapPin, title: 'DST Handled Automatically', desc: 'New York flips between UTC−5 and UTC−4 and the New York → Tokyo gap between 14 h and 13 h on the right dates, with zero manual rules or lookup tables.' },
  { icon: CalendarDays, title: 'Live World Clock Panel', desc: 'The side panel shows the current time in all 22 zones at once, refreshing every 30 seconds — a one-glance answer to "what time is it over there now?".' },
];

const HOW_IT_WORKS = [
  { icon: MapPin, title: '1. Pick the From Zone', desc: 'Choose where the time is coming from — the date & time input is interpreted as wall-clock time in this zone.' },
  { icon: Clock, title: '2. Set the Moment', desc: 'Type a date and time (the default is right now in the From zone), then pick the To zone you want it converted to.' },
  { icon: Globe, title: '3. Read Both Sides', desc: 'See the source time, the converted time, each zone\u2019s UTC offset, and the difference — plus the live world clock for all 22 zones.' },
];

type Res =
  | { state: 'loading' }
  | { state: 'invalid' }
  | {
      state: 'ok';
      ms: number;
      srcTime: string;
      srcDay: string;
      srcOff: number;
      dstTime: string;
      dstDay: string;
      dstOff: number;
      diffMin: number;
      dstShifted: boolean;
    };

export default function TimeZoneCalculatorClient({ faqs }: Props) {
  const [fromZone, setFromZone] = useState('America/New_York');
  const [toZone, setToZone] = useState('Asia/Tokyo');
  const [dtLocal, setDtLocal] = useState('');
  const [nowTick, setNowTick] = useState<number | null>(null);

  // Fill the datetime input with the current wall time in the From zone on
  // mount, and keep a live tick for the world clock (hydration-safe: both
  // start empty on the server and fill in after mount).
  useEffect(() => {
    const now = Date.now();
    setNowTick(now);
    setDtLocal((cur) => (cur === '' ? nowToLocalInput(now, fromZone) : cur));
    const id = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const res = useMemo<Res>(() => {
    let ms: number | null = null;
    let wallInput: string | null = null;

    if (dtLocal.trim() !== '') {
      const m = dtLocal.trim().match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
      if (!m) return { state: 'invalid' };
      const wall = { y: Number(m[1]), mo: Number(m[2]), d: Number(m[3]), h: Number(m[4]), mi: Number(m[5]) };
      if (wall.mo < 1 || wall.mo > 12 || wall.d < 1 || wall.d > 31 || wall.h > 23 || wall.mi > 59) {
        return { state: 'invalid' };
      }
      wallInput = dtLocal.trim();
      ms = wallToInstant(wall, fromZone);
    } else if (nowTick !== null) {
      ms = nowTick;
    }

    if (ms === null) return { state: 'loading' };

    const from = zonedParts(ms, fromZone);
    const to = zonedParts(ms, toZone);
    if (!from || !to) return { state: 'invalid' };

    const dstShifted = wallInput !== null && zonedInputString(ms, fromZone) !== wallInput;
    const d = new Date(ms);
    return {
      state: 'ok',
      ms,
      srcTime: timeFmt(fromZone).format(d),
      srcDay: dayFmt(fromZone).format(d),
      srcOff: from.offsetMin,
      dstTime: timeFmt(toZone).format(d),
      dstDay: dayFmt(toZone).format(d),
      dstOff: to.offsetMin,
      diffMin: to.offsetMin - from.offsetMin,
      dstShifted,
    };
  }, [dtLocal, nowTick, fromZone, toZone]);

  // ——— live world clock across all zones ———
  const worldClock = useMemo(() => {
    if (nowTick === null) return null;
    const d = new Date(nowTick);
    return ZONES.map((z) => {
      const off = zonedParts(nowTick, z.id);
      return {
        ...z,
        time: timeFmt(z.id).format(d),
        day: dayFmt(z.id).format(d),
        offsetMin: off ? off.offsetMin : NaN,
      };
    });
  }, [nowTick]);

  const fromLabel = ZONES.find((z) => z.id === fromZone)?.label ?? fromZone;
  const toLabel = ZONES.find((z) => z.id === toZone)?.label ?? toZone;

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Time Zone Calculator"
      seoTitle="Time Zone Calculator"
      seoDescription="Convert times between 22 major IANA zones with automatic DST handling and a live world clock."
      icon={Globe}
      statusNote="100% on-device"
      tagline="Convert any moment between 22 major time zones — real IANA data from your browser, DST included."
      features={FEATURES}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — zone inputs + conversion result */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* From zone */}
              <div>
                <label htmlFor="tz-from" className={labelCls}>From Zone</label>
                <Select value={fromZone} onValueChange={setFromZone}>
                  <SelectTrigger id="tz-from" className="h-11 text-sm" aria-label="Source time zone">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {ZONES.map((z) => (
                      <SelectItem key={z.id} value={z.id}>{z.label} <span className="text-muted-foreground">({z.id})</span></SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Datetime */}
              <div>
                <label htmlFor="tz-dt" className={labelCls}>Date &amp; Time — wall time in the From zone</label>
                <Input
                  id="tz-dt"
                  type="datetime-local"
                  value={dtLocal}
                  onChange={(e) => setDtLocal(e.target.value)}
                  className={inputCls}
                  aria-label="Date and time to convert, in the source zone"
                />
              </div>

              {/* To zone */}
              <div>
                <label htmlFor="tz-to" className={labelCls}>To Zone</label>
                <Select value={toZone} onValueChange={setToZone}>
                  <SelectTrigger id="tz-to" className="h-11 text-sm" aria-label="Target time zone">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {ZONES.map((z) => (
                      <SelectItem key={z.id} value={z.id}>{z.label} <span className="text-muted-foreground">({z.id})</span></SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Loading / invalid */}
              {res.state === 'loading' && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Clock className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Reading your browser&apos;s clock and zone data…</p>
                </div>
              )}
              {res.state === 'invalid' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Enter a valid date and time (or clear the field to follow the live clock).</p>
                </div>
              )}

              {/* Result */}
              {res.state === 'ok' && (
                <>
                  {/* Source + Converted */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="rounded-lg border border-border/40 bg-muted/30 p-3.5">
                      <div className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                        <MapPin className="h-3 w-3" aria-hidden="true" /> Source — {fromLabel}
                      </div>
                      <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-foreground leading-none">{res.srcTime}</div>
                      <div className="mt-1.5 text-[11px] text-muted-foreground">{res.srcDay} · {fmtOffset(res.srcOff)}</div>
                    </div>
                    <div className="rounded-lg border border-primary/30 bg-primary/5 p-3.5">
                      <div className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                        <MapPin className="h-3 w-3" aria-hidden="true" /> Converted — {toLabel}
                      </div>
                      <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-signal leading-none">{res.dstTime}</div>
                      <div className="mt-1.5 text-[11px] text-muted-foreground">{res.dstDay} · {fmtOffset(res.dstOff)}</div>
                    </div>
                  </div>

                  {/* Offsets + difference */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">From Offset</div>
                      <div className="mt-0.5 text-[13px] sm:text-[15px] font-bold tabular-nums text-foreground">{fmtOffset(res.srcOff)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">To Offset</div>
                      <div className="mt-0.5 text-[13px] sm:text-[15px] font-bold tabular-nums text-foreground">{fmtOffset(res.dstOff)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Difference</div>
                      <div className="mt-0.5 text-[13px] sm:text-[15px] font-bold tabular-nums text-signal">{fmtDiff(res.diffMin)}</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {res.diffMin === 0 ? (
                      <><span className="font-bold text-foreground">{toLabel}</span> is on the same clock as <span className="font-bold text-foreground">{fromLabel}</span> at this moment.</>
                    ) : (
                      <><span className="font-bold text-foreground">{toLabel}</span> is <span className="font-bold text-signal">{fmtDiff(res.diffMin)}</span> {res.diffMin > 0 ? 'ahead of' : 'behind'} <span className="font-bold text-foreground">{fromLabel}</span> at this instant.</>
                    )}
                    {' '}When it is <span className="font-mono font-bold text-foreground">{res.srcTime}</span> in {fromLabel}, it is <span className="font-mono font-bold text-signal">{res.dstTime}</span> in {toLabel}.
                  </p>

                  {res.dstShifted && (
                    <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-3 text-[12px] leading-relaxed text-amber-600 dark:text-amber-400">
                      That wall time does not exist in {fromLabel} (DST spring-forward gap) — the nearest resolvable instant is used.
                    </p>
                  )}
                </>
              )}

              {/* IANA note chip */}
              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                <Globe className="mr-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />
                Uses your browser&apos;s built-in IANA time zone database — DST handled automatically.
              </p>
            </div>
          </div>

          {/* RIGHT — live world clock */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>World Clock — Live</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {worldClock ? (
                <div
                  className="grid max-h-96 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-track]:bg-transparent"
                  role="list"
                  aria-label="Current time in all supported zones"
                >
                  {worldClock.map((z) => {
                    const isEnds = z.id === fromZone || z.id === toZone;
                    return (
                      <div
                        key={z.id}
                        role="listitem"
                        className={`rounded-lg border px-3 py-2.5 ${isEnds ? 'border-primary/40 bg-primary/5' : 'border-border/40 bg-muted/30'}`}
                      >
                        <div className="flex items-baseline justify-between gap-1">
                          <span className={`text-[11px] font-bold ${isEnds ? 'text-primary' : 'text-foreground'}`}>{z.label}</span>
                          <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">{Number.isNaN(z.offsetMin) ? '—' : fmtOffset(z.offsetMin)}</span>
                        </div>
                        <div className="mt-0.5 font-mono text-[15px] font-bold tabular-nums text-foreground">{z.time}</div>
                        <div className="text-[9px] text-muted-foreground">{z.day}</div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Reading your browser&apos;s clock — the 22-zone world clock appears in a moment.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Current times refresh every 30 s — highlighted rows are your selected From and To zones.
            </p>
          </div>
        </div>
      }
    />
  );
}
