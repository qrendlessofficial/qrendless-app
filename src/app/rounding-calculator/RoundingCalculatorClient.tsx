'use client';

import { useMemo, useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { CircleDot, Hash, Scale, CheckCircle2 } from '@/components/shared/sprite-icons';

/**
 * Rounding Calculator — pure JS, epsilon-safe:
 *   nearest    → half away from zero: sign(x)·round(|s| + ε)
 *   up         → ceiling toward +∞:  ceil(s − ε)
 *   down       → floor toward −∞:    floor(s + ε)
 *   half-even  → banker's rounding: exact ties go to the even integer
 * where s = x / place. Sig-fig mode rounds to N significant digits via
 * Number(x.toPrecision(n)) and is always nearest.
 */

interface Props { faqs: { q: string; a: string }[] }

function trimNum(x: number): string {
  if (!isFinite(x)) return '—';
  const r = Number(x.toPrecision(12));
  return String(r === 0 ? 0 : r);
}

function fmtNum(x: number): string {
  if (!isFinite(x)) return '—';
  if (Number.isInteger(x) && Math.abs(x) < 1e15) return x.toLocaleString('en-US');
  const r = Number(x.toPrecision(12));
  if (r !== 0 && (Math.abs(r) >= 1e15 || Math.abs(r) < 1e-6)) return r.toExponential(6);
  return r.toLocaleString('en-US', { maximumFractionDigits: 12 });
}

function epsOf(s: number): number {
  return Math.max(1e-9, Math.abs(s) * 1e-12);
}

function roundNearestScaled(s: number): number {
  return Math.sign(s) * Math.round(Math.abs(s) + epsOf(s));
}

function ceilScaled(s: number): number {
  return Math.ceil(s - epsOf(s));
}

function floorScaled(s: number): number {
  return Math.floor(s + epsOf(s));
}

function roundHalfEvenScaled(s: number): number {
  const sign = s < 0 ? -1 : 1;
  const a = Math.abs(s);
  const fl = Math.floor(a);
  const frac = a - fl;
  if (Math.abs(frac - 0.5) < epsOf(s)) return sign * (fl % 2 === 0 ? fl : fl + 1);
  return frac > 0.5 ? sign * (fl + 1) : sign * fl;
}

const MODE_LABEL: Record<string, string> = {
  nearest: 'Nearest (half away from zero)',
  up: 'Round Up (ceiling → +∞)',
  down: 'Round Down (floor → −∞)',
  'half-even': 'Half Even (banker\u2019s rounding)',
};

const PLACE_LABEL: Record<string, string> = {
  '0.1': 'tenths (0.1)',
  '0.01': 'hundredths (0.01)',
  '0.001': 'thousandths (0.001)',
  '1': 'ones (1)',
  '10': 'tens (10)',
  '100': 'hundreds (100)',
};

const RULES = [
  { rule: 'Nearest', desc: 'Picks the closer value; exact ties go away from zero — 2.5 → 3 and −2.5 → −3.' },
  { rule: 'Round Up', desc: 'Ceiling toward +∞ — 2.31 → 3 on tens, and −2.31 → −2 (up means mathematically greater, not bigger in magnitude).' },
  { rule: 'Round Down', desc: 'Floor toward −∞ — 2.31 → 2 on tens, and −2.31 → −3.' },
  { rule: 'Half Even', desc: 'Banker\u2019s rounding: exact halfway ties go to the even neighbor — 2.5 → 2 but 3.5 → 4, removing upward bias in aggregates.' },
  { rule: 'Significant Figures', desc: 'Rounds to N meaningful digits, nearest only — 1234 → 1200 at 2 s.f.; leading zeros never count as significant.' },
  { rule: 'Float Safety', desc: 'Values are scaled with an epsilon guard so 2.675 rounds to 2.68 at hundredths, not 2.67, despite binary-float drift.' },
];

const FEATURES = [
  { icon: CircleDot, title: 'Four Rounding Modes', desc: 'Nearest (halves away from zero), Round Up (ceiling toward +∞), Round Down (floor toward −∞), and Banker\u2019s rounding (ties to the even digit).' },
  { icon: Hash, title: 'Places from Tenths to Hundreds', desc: '0.1, 0.01, 0.001, 1, 10, or 100 — values are scaled, rounded with an epsilon guard, and unscaled without binary-float drift.' },
  { icon: Scale, title: 'Significant Figures 1–9', desc: 'Switch to 1–9 s.f. and 3.14159 snaps to 3.14, 123,456 to 120,000 (2 s.f.) — formatted cleanly with no floating-point artifacts.' },
  { icon: CheckCircle2, title: 'Delta in the Open', desc: 'The exact difference between the original and rounded value is displayed with its sign, so you always see how much was rounded away.' },
];

const HOW_IT_WORKS = [
  { icon: CircleDot, title: '1. Enter the Number', desc: 'Any decimal or integer, negative included. The result updates live as you type.' },
  { icon: Scale, title: '2. Choose Mode and Place', desc: 'Pick nearest / up / down / half-even and a place from tenths to hundreds — or switch to 1–9 significant figures.' },
  { icon: CheckCircle2, title: '3. Read Original → Rounded', desc: 'See the rounded value big, the signed delta, and a note describing exactly which rule was applied.' },
];

type RoundRes =
  | 'empty'
  | 'invalid'
  | { kind: 'ok'; x: number; r: number; delta: number; rule: string; note: string };

export default function RoundingCalculatorClient({ faqs }: Props) {
  const [numStr, setNumStr] = useState('3.14159');
  const [mode, setMode] = useState('nearest');
  const [place, setPlace] = useState('0.01');

  const res = useMemo<RoundRes>(() => {
    const t = numStr.trim();
    if (t === '') return 'empty';
    const x = parseFloat(t);
    if (!isFinite(x)) return 'invalid';

    if (place.startsWith('sig')) {
      const k = parseInt(place.slice(3), 10);
      const r = Number(x.toPrecision(k));
      const delta = Number((r - x).toPrecision(6));
      const ord = k === 1 ? 'st' : k === 2 ? 'nd' : k === 3 ? 'rd' : 'th';
      return {
        kind: 'ok',
        x,
        r,
        delta,
        rule: `Nearest · ${k} significant figure${k === 1 ? '' : 's'}`,
        note: `Rounded to ${k} significant digit${k === 1 ? '' : 's'}: every digit after the ${k}${ord} significant one is dropped with standard nearest rounding. Leading zeros are never significant, so 0.004189 → 0.0042 at 2 s.f.`,
      };
    }

    const p = parseFloat(place);
    const sc = x / p;
    let q: number;
    if (mode === 'nearest') q = roundNearestScaled(sc);
    else if (mode === 'up') q = ceilScaled(sc);
    else if (mode === 'down') q = floorScaled(sc);
    else q = roundHalfEvenScaled(sc);

    const r = Number((q * p).toPrecision(12));
    const delta = Number((r - x).toPrecision(6));
    const lo = floorScaled(sc) * p;
    const hi = ceilScaled(sc) * p;
    const rule = `${MODE_LABEL[mode]} · ${PLACE_LABEL[place]}`;
    const note =
      mode === 'nearest'
        ? `${trimNum(x)} sits between ${fmtNum(lo)} and ${fmtNum(hi)} — the rounded value is whichever is closer.`
        : mode === 'up'
          ? `Round Up (ceiling) moves toward +∞ to the next allowed value at or above the input: ${fmtNum(lo)} → ${fmtNum(hi)}.`
          : mode === 'down'
            ? `Round Down (floor) moves toward −∞ to the next allowed value at or below the input: ${fmtNum(hi)} → ${fmtNum(lo)}.`
            : `Half Even sends exact halfway ties (…0.5) to the even neighbor and everything else to the closer value.`;
    return { kind: 'ok', x, r, delta, rule, note };
  }, [numStr, mode, place]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Rounding Calculator"
      seoTitle="Rounding Calculator"
      seoDescription="Round to any decimal place or significant figure with nearest, up, down, and banker's modes."
      icon={CircleDot}
      statusNote="100% on-device"
      tagline="Nearest, up, down, or banker's rounding to any place — significant figures included."
      features={FEATURES}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Number input */}
              <div>
                <label htmlFor="round-num" className={labelCls}>Number</label>
                <NumberInput id="round-num" type="number" inputMode="decimal" step="any" className={inputCls} value={numStr} onChange={(e) => setNumStr(e.target.value)} aria-label="Number to round" />
              </div>

              {/* Mode + place */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="round-mode" className={labelCls}>Mode</label>
                  <Select value={mode} onValueChange={setMode}>
                    <SelectTrigger id="round-mode" className="h-11 w-full text-sm" aria-label="Rounding mode">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nearest">Nearest (half away from zero)</SelectItem>
                      <SelectItem value="up">Round Up (ceiling)</SelectItem>
                      <SelectItem value="down">Round Down (floor)</SelectItem>
                      <SelectItem value="half-even">Half Even (banker&apos;s)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label htmlFor="round-place" className={labelCls}>Place</label>
                  <Select value={place} onValueChange={setPlace}>
                    <SelectTrigger id="round-place" className="h-11 w-full text-sm" aria-label="Rounding place or significant figures">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectLabel>Decimal places</SelectLabel>
                        <SelectItem value="0.1">Tenths (0.1)</SelectItem>
                        <SelectItem value="0.01">Hundredths (0.01)</SelectItem>
                        <SelectItem value="0.001">Thousandths (0.001)</SelectItem>
                      </SelectGroup>
                      <SelectGroup>
                        <SelectLabel>Whole places</SelectLabel>
                        <SelectItem value="1">Ones (1)</SelectItem>
                        <SelectItem value="10">Tens (10)</SelectItem>
                        <SelectItem value="100">Hundreds (100)</SelectItem>
                      </SelectGroup>
                      <SelectGroup>
                        <SelectLabel>Significant figures</SelectLabel>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => (
                          <SelectItem key={k} value={`sig${k}`}>{k} significant figure{k === 1 ? '' : 's'}</SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {res === 'empty' && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <CircleDot className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter a number to round it.</p>
                </div>
              )}

              {res === 'invalid' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Enter a valid finite number.</p>
                </div>
              )}

              {typeof res === 'object' && res.kind === 'ok' && (
                <>
                  {/* Big rounded value */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Rounded</div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none break-all">{fmtNum(res.r)}</div>
                    <div className="mt-2 font-mono text-[12px] sm:text-sm font-bold text-foreground break-all">{fmtNum(res.x)} → {fmtNum(res.r)}</div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Original</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground break-all">{fmtNum(res.x)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Delta</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground break-all">
                        {res.delta === 0 ? '0' : `${res.delta > 0 ? '+' : ''}${fmtNum(res.delta)}`}
                      </div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Rule Applied</div>
                      <div className="mt-0.5 text-[12px] sm:text-sm font-bold text-foreground leading-snug">{res.rule}</div>
                    </div>
                  </div>

                  {/* Note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {res.note} The signed delta shows exactly how much rounding moved the value.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — rounding rules card */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Rounding Rules</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-2.5 py-2">
              {RULES.map((r) => (
                <div key={r.rule} className="rounded-lg border border-border/40 bg-muted/30 px-3 py-2.5">
                  <div className="font-mono text-[12px] font-bold text-foreground">{r.rule}</div>
                  <div className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{r.desc}</div>
                </div>
              ))}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              The rules card stays a fixed reference — the delta and note on the left reflect your exact inputs live.
            </p>
          </div>
        </div>
      }
    />
  );
}
