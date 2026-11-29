'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Wifi, Clock, HardDrive, Scale } from '@/components/shared/sprite-icons';

/**
 * Bandwidth Calculator — download time / required Mbps / streaming totals.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * Decimal units: 1 GB = 10^9 bytes, 1 Mbps = 10^6 bits/s, 1 byte = 8 bits.
 * download seconds = size_GB × 8e9 ÷ (speed_Mbps × 1e6) = size_GB × 8000 ÷ speed_Mbps
 * required Mbps    = size_GB × 8e9 ÷ (target_seconds × 1e6)
 * streaming GB     = bitrate_Mbps × hours × 3600 ÷ 8000   (bits → bytes → GB)
 */

type Mode = 'download' | 'required' | 'streaming';

function fmtSig(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return parseFloat(n.toPrecision(4)).toString();
}

function fmtHMS(s: number): string {
  if (!isFinite(s) || isNaN(s) || s <= 0) return '—';
  const total = Math.round(s);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

const HOW_IT_WORKS = [
  { icon: Clock, title: '1. Pick a Mode', desc: 'Download Time, Required Bandwidth or Streaming — the input fields swap to match the question you are asking.' },
  { icon: HardDrive, title: '2. Enter Size, Speed or Bitrate', desc: 'Use decimal GB and Mbps as quoted by ISPs and drive makers; the tool keeps bits and bytes honest for you.' },
  { icon: Scale, title: '3. Read the Answer Both Ways', desc: 'Time shows as h:mm:ss, speeds as Mbps, data as GB — plus a bar chart of the same file at 10/25/50/100 Mbps.' },
];

interface Props { faqs: { q: string; a: string }[] }

export default function BandwidthCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<Mode>('download');
  const [sizeGB, setSizeGB] = useState<number>(10);
  const [speedMbps, setSpeedMbps] = useState<number>(50);
  const [targetMin, setTargetMin] = useState<number>(30);
  const [bitrateMbps, setBitrateMbps] = useState<number>(8);
  const [durationH, setDurationH] = useState<number>(2);
  const [monthlyH, setMonthlyH] = useState<number>(30);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const size = Math.max(0, sizeGB || 0);
    const speed = Math.max(0, speedMbps || 0);
    const target = Math.max(0, targetMin || 0);
    const bitrate = Math.max(0, bitrateMbps || 0);
    const dur = Math.max(0, durationH || 0);
    const monthly = Math.max(0, monthlyH || 0);

    const downloadSeconds = size > 0 && speed > 0 ? (size * 8000) / speed : null;
    const requiredMbps = size > 0 && target > 0 ? (size * 8e9) / (target * 60 * 1e6) : null;
    const sessionGB = bitrate > 0 && dur > 0 ? (bitrate * dur * 3600) / 8000 : null;
    const monthlyGB = bitrate > 0 && monthly > 0 ? (bitrate * monthly * 3600) / 8000 : null;

    const effectiveSizeGB = mode === 'streaming' ? (sessionGB ?? 0) : size;
    return { size, speed, target, bitrate, dur, monthly, downloadSeconds, requiredMbps, sessionGB, monthlyGB, effectiveSizeGB };
  }, [mode, sizeGB, speedMbps, targetMin, bitrateMbps, durationH, monthlyH]);

  const chartRows = useMemo(() => {
    const rows = [10, 25, 50, 100].map((s) => {
      const seconds = calc.effectiveSizeGB > 0 ? (calc.effectiveSizeGB * 8000) / s : null;
      return {
        label: `${s} Mbps`,
        value: seconds === null ? 0 : seconds,
        formatted: fmtHMS(seconds ?? NaN),
        color: mode === 'download' && calc.speed === s ? CHART_SIGNAL : CHART_INK,
      };
    });
    return rows;
  }, [calc, mode]);

  const fieldLabel = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Bandwidth Calculator"
      seoTitle="Bandwidth Calculator"
      seoDescription="File size and Mbps to h:mm:ss download time, Mbps needed for a deadline, and monthly GB burned by streaming — decimal units, no rounding tricks."
      icon={Wifi}
      statusNote="100% on-device"
      tagline="How long a download takes, what speed you need, what streaming costs you."
      features={[
        { icon: Wifi, title: 'Three Modes In One Tool', desc: 'Download Time, Required Bandwidth and Streaming switch in place — each keeps its own inputs, from 10 GB at 50 Mbps to an 8 Mbps nightly stream.' },
        { icon: Clock, title: 'Honest h:mm:ss Timing', desc: 'Seconds are computed from decimal GB × 8 × 10⁹ bits at Mbps × 10⁶ bit/s, then rendered as hours:minutes:seconds — 10 GB at 50 Mbps is exactly 0:26:40.' },
        { icon: HardDrive, title: 'Data-Cap Budgeting', desc: 'Streaming mode multiplies bitrate × session hours into GB and rolls it into a monthly figure — 8 Mbps for 30 hours a month is 108 GB against your cap.' },
        { icon: Scale, title: 'Decimal vs Binary, Stated', desc: 'The tool uses ISP units on purpose (GB = 10⁹ bytes) and says so — including why a 100 GB file can appear as 93 GiB in your operating system.' },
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
                <label className={fieldLabel}>Mode</label>
                <Select value={mode} onValueChange={(v) => setMode(v as Mode)}>
                  <SelectTrigger className="h-11 w-full text-sm" aria-label="Bandwidth calculator mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="download" className="text-sm">Download Time</SelectItem>
                    <SelectItem value="required" className="text-sm">Required Bandwidth</SelectItem>
                    <SelectItem value="streaming" className="text-sm">Streaming</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Inputs per mode */}
              {mode === 'download' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={fieldLabel}>File Size (GB)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="any" min={0}
                      value={calc.size || ''}
                      onChange={(e) => setSizeGB(parseNum(e.target.value))}
                      className="h-11 text-sm font-semibold"
                      placeholder="10"
                      aria-label="File size in gigabytes"
                    />
                  </div>
                  <div>
                    <label className={fieldLabel}>Speed (Mbps)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="any" min={0}
                      value={calc.speed || ''}
                      onChange={(e) => setSpeedMbps(parseNum(e.target.value))}
                      className="h-11 text-sm font-semibold"
                      placeholder="50"
                      aria-label="Connection speed in megabits per second"
                    />
                  </div>
                </div>
              )}

              {mode === 'required' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={fieldLabel}>File Size (GB)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="any" min={0}
                      value={calc.size || ''}
                      onChange={(e) => setSizeGB(parseNum(e.target.value))}
                      className="h-11 text-sm font-semibold"
                      placeholder="10"
                      aria-label="File size in gigabytes"
                    />
                  </div>
                  <div>
                    <label className={fieldLabel}>Target Time (min)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="any" min={0}
                      value={calc.target || ''}
                      onChange={(e) => setTargetMin(parseNum(e.target.value))}
                      className="h-11 text-sm font-semibold"
                      placeholder="30"
                      aria-label="Target transfer time in minutes"
                    />
                  </div>
                </div>
              )}

              {mode === 'streaming' && (
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className={fieldLabel}>Bitrate (Mbps)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="any" min={0}
                      value={calc.bitrate || ''}
                      onChange={(e) => setBitrateMbps(parseNum(e.target.value))}
                      className="h-11 text-sm font-semibold"
                      placeholder="8"
                      aria-label="Stream bitrate in megabits per second"
                    />
                  </div>
                  <div>
                    <label className={fieldLabel}>Duration (h)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="any" min={0}
                      value={calc.dur || ''}
                      onChange={(e) => setDurationH(parseNum(e.target.value))}
                      className="h-11 text-sm font-semibold"
                      placeholder="2"
                      aria-label="Session duration in hours"
                    />
                  </div>
                  <div>
                    <label className={fieldLabel}>Hours / Month</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="any" min={0}
                      value={calc.monthly || ''}
                      onChange={(e) => setMonthlyH(parseNum(e.target.value))}
                      className="h-11 text-sm font-semibold"
                      placeholder="30"
                      aria-label="Streaming hours per month"
                    />
                  </div>
                </div>
              )}

              {/* Primary result */}
              <div className="rounded-lg border border-border/40 bg-muted/30 px-4 py-4">
                <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">
                  {mode === 'download' ? 'Download Time' : mode === 'required' ? 'Required Speed' : 'Data per Session'}
                </div>
                <div className="mt-1 break-all text-2xl sm:text-3xl font-bold text-signal tabular-nums">
                  {mode === 'download'
                    ? fmtHMS(calc.downloadSeconds ?? NaN)
                    : mode === 'required'
                      ? calc.requiredMbps !== null ? `${fmtSig(calc.requiredMbps)} Mbps` : '—'
                      : calc.sessionGB !== null ? `${fmtSig(calc.sessionGB)} GB` : '—'}
                </div>
                <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                  {mode === 'download' && calc.downloadSeconds !== null && (
                    <>≈ {(calc.downloadSeconds / 60).toFixed(1)} min — {fmtSig(calc.effectiveSizeGB)} GB × 8 × 10⁹ bits ÷ {fmtSig(calc.speed)} × 10⁶ bit/s</>
                  )}
                  {mode === 'required' && calc.requiredMbps !== null && (
                    <>{fmtSig(calc.effectiveSizeGB)} GB × 8000 ÷ {fmtSig(calc.target * 60)} s = {fmtSig(calc.requiredMbps)} Mbps</>
                  )}
                  {mode === 'streaming' && calc.sessionGB !== null && (
                    <>{fmtSig(calc.bitrate)} Mbps × {fmtSig(calc.dur)} h × 3600 ÷ 8000 = {fmtSig(calc.sessionGB)} GB</>
                  )}
                </div>
              </div>

              {/* Secondary stats per mode */}
              <div className="grid grid-cols-3 gap-2.5">
                {mode === 'download' && (
                  <>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Data</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtSig(calc.size)} GB</div>
                      <div className="text-[9px] text-muted-foreground/70">= {(calc.size * 8).toLocaleString('en-US')} Gb</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Line Rate</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtSig(calc.speed)} Mbps</div>
                      <div className="text-[9px] text-muted-foreground/70">≈ {fmtSig(calc.speed / 8)} MB/s</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Per Hour</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtSig(calc.speed > 0 ? (calc.speed * 3600) / 8000 : 0)} GB</div>
                      <div className="text-[9px] text-muted-foreground/70">at this speed</div>
                    </div>
                  </>
                )}
                {mode === 'required' && (
                  <>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Deadline</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtSig(calc.target)} min</div>
                      <div className="text-[9px] text-muted-foreground/70">= {fmtSig(calc.target / 60)} h</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Needed</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{calc.requiredMbps !== null ? `${fmtSig(calc.requiredMbps)} Mbps` : '—'}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">In MB/s</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.requiredMbps !== null ? fmtSig(calc.requiredMbps / 8) : '—'}</div>
                      <div className="text-[9px] text-muted-foreground/70">same speed, bytes</div>
                    </div>
                  </>
                )}
                {mode === 'streaming' && (
                  <>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Per Hour</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.bitrate > 0 ? fmtSig((calc.bitrate * 3600) / 8000) : '—'} GB</div>
                      <div className="text-[9px] text-muted-foreground/70">{fmtSig(calc.bitrate)} Mbps stream</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Per Session</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.sessionGB !== null ? `${fmtSig(calc.sessionGB)} GB` : '—'}</div>
                      <div className="text-[9px] text-muted-foreground/70">{fmtSig(calc.dur)} h long</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Per Month</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-signal tabular-nums">{calc.monthlyGB !== null ? `${fmtSig(calc.monthlyGB)} GB` : '—'}</div>
                      <div className="text-[9px] text-muted-foreground/70">{fmtSig(calc.monthly)} h streamed</div>
                    </div>
                  </>
                )}
              </div>

              {/* Unit note card */}
              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                <span className="font-bold text-signal">Decimal vs binary:</span> this tool uses ISP units —{' '}
                <span className="font-bold text-foreground">1 GB = 10⁹ bytes</span>, <span className="font-bold text-foreground">1 Mbps = 10⁶ bit/s</span>. Many operating systems report GiB instead, where{' '}
                <span className="font-bold text-foreground">1 GiB = 2³⁰ bytes ≈ 1.074 GB</span> — the same file can read 100 GB here and 93 GiB in a file manager. Bits vs bytes: divide Mbps by 8 for MB/s.
              </p>
            </div>
          </div>

          {/* RIGHT — speed comparison bars */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Download Time at Other Speeds</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={`Horizontal bars comparing how long ${fmtSig(calc.effectiveSizeGB)} gigabytes takes at 10, 25, 50 and 100 megabits per second`}
                rows={chartRows}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the same {fmtSig(calc.effectiveSizeGB)} GB of data timed at 10, 25, 50 and 100 Mbps{mode === 'download' ? '; the orange bar is your current speed.' : '.'}
            </p>
          </div>
        </div>
      }
    />
  );
}
