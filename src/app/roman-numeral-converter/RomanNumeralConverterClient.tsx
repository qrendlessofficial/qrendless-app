'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Languages, Type, ArrowLeftRight, CheckCircle2 } from '@/components/shared/sprite-icons';

/**
 * Roman Numeral Converter — two-way (number ⇄ roman), 1–3999.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * number → roman: greedy over [1000 M, 900 CM, 500 D, 400 CD, 100 C, 90 XC, 50 L, 40 XL, 10 X, 9 IX, 5 V, 4 IV, 1 I]
 * roman → number: strict regex ^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$,
 *                 then sum left-to-right subtracting when a smaller symbol precedes a larger one.
 */

const PAIRS: [number, string][] = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
  [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
];

const ROMAN_RE = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;

const ROMAN_VALUES: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

function toRoman(n: number): string {
  let rem = Math.floor(n);
  let out = '';
  for (const [v, s] of PAIRS) {
    while (rem >= v) {
      out += s;
      rem -= v;
    }
  }
  return out;
}

interface RomanGroup { v: number; s: string }

function decompose(n: number): RomanGroup[] {
  let rem = Math.floor(n);
  const out: RomanGroup[] = [];
  for (const [v, s] of PAIRS) {
    let count = 0;
    while (rem >= v) {
      rem -= v;
      count++;
    }
    if (count > 0) out.push({ v: v * count, s: s.repeat(count) });
  }
  return out;
}

function fromRoman(raw: string): number | null {
  if (!raw || !ROMAN_RE.test(raw)) return null;
  let total = 0;
  for (let i = 0; i < raw.length; i++) {
    const cur = ROMAN_VALUES[raw[i]];
    const next = i + 1 < raw.length ? ROMAN_VALUES[raw[i + 1]] : 0;
    total += cur < next ? -cur : cur;
  }
  return total;
}

const QUICK_NUMBERS = [1987, 2024, 444, 1066, 3999];

const REFERENCE = [
  { sym: 'I', val: 1, note: 'ones (thumb)' },
  { sym: 'V', val: 5, note: 'fives (open hand)' },
  { sym: 'X', val: 10, note: 'tens (two hands)' },
  { sym: 'L', val: 50, note: 'fifties' },
  { sym: 'C', val: 100, note: 'centum — hundred' },
  { sym: 'D', val: 500, note: 'quingenti — five hundred' },
  { sym: 'M', val: 1000, note: 'mille — thousand' },
];

const SUBTRACTIVE = [
  { sym: 'IV', val: 4 }, { sym: 'IX', val: 9 }, { sym: 'XL', val: 40 },
  { sym: 'XC', val: 90 }, { sym: 'CD', val: 400 }, { sym: 'CM', val: 900 },
];

const HOW_IT_WORKS = [
  { icon: Type, title: '1. Choose a Direction', desc: 'Number → Roman or Roman → Number — the input swaps instantly and remembers its own last value.' },
  { icon: ArrowLeftRight, title: '2. Type or Use a Quick Year', desc: 'Enter any integer 1–3999, or tap a preset like 1987 → MCMLXXXVII to see a real conversion in one click.' },
  { icon: CheckCircle2, title: '3. Trust the Validation', desc: 'Roman input is checked against the strict modern grammar — IIII, IC or VX are rejected with a red error, never guessed.' },
];

interface Props { faqs: { q: string; a: string }[] }

export default function RomanNumeralConverterClient({ faqs }: Props) {
  const [mode, setMode] = useState<'n2r' | 'r2n'>('n2r');
  const [numStr, setNumStr] = useState<string>('1987');
  const [roman, setRoman] = useState<string>('MCMLXXXVII');

  const calc = useMemo(() => {
    if (mode === 'n2r') {
      const n = numStr.trim() === '' ? NaN : parseInt(numStr, 10);
      const valid = Number.isFinite(n) && Number.isInteger(n) && n >= 1 && n <= 3999;
      return {
        number: valid ? n : null,
        romanResult: valid ? toRoman(n) : null,
        groups: valid ? decompose(n) : [],
        n2rValid: valid,
        n2rEmpty: numStr.trim() === '',
        r2nEmpty: false,
        r2nInvalid: false,
      };
    }
    const raw = roman.trim().toUpperCase();
    const value = fromRoman(raw);
    return {
      number: value,
      romanResult: value !== null ? raw : null,
      groups: value !== null ? decompose(value) : [],
      n2rValid: false,
      n2rEmpty: false,
      r2nEmpty: raw === '',
      r2nInvalid: raw !== '' && value === null,
    };
  }, [mode, numStr, roman]);

  const onQuick = (n: number) => {
    if (mode === 'n2r') setNumStr(String(n));
    else setRoman(toRoman(n));
  };

  const fieldLabel = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Roman Numeral Converter"
      seoTitle="Roman Numeral Converter"
      seoDescription="Two-way Roman numeral converter for 1–3999: numbers to numerals and back with strict validation, group breakdowns and a full value reference."
      icon={Languages}
      statusNote="100% on-device"
      tagline="1987 ⇄ MCMLXXXVII — numbers and numerals, both directions."
      features={[
        { icon: Type, title: 'Greedy, Textbook Conversion', desc: 'Number → Roman walks the canonical pair table (1000 M down to 1 I), so 1987 comes out MCMLXXXVII and 3999 comes out MMMCMXCIX.' },
        { icon: CheckCircle2, title: 'Strict Roman Grammar', desc: 'Numeral input must match ^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$ — no IIII, no IC, no guessing; invalid input shows a clear red error.' },
        { icon: ArrowLeftRight, title: 'Two Ways, One Screen', desc: 'Flip direction with one click and both fields keep their values — plus quick year buttons (1987, 2024, 444, 1066, 3999) for instant checks.' },
        { icon: Languages, title: 'Reference Table Included', desc: 'The I V X L C D M values with their Latin roots sit beside the tool, along with every subtractive pair from IV (4) to CM (900).' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — converter */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Direction toggle */}
              <div>
                <label className={fieldLabel}>Direction</label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={mode === 'n2r' ? 'default' : 'secondary'}
                    className="h-11 text-xs font-semibold"
                    onClick={() => setMode('n2r')}
                  >Number → Roman</Button>
                  <Button
                    type="button"
                    variant={mode === 'r2n' ? 'default' : 'secondary'}
                    className="h-11 text-xs font-semibold"
                    onClick={() => setMode('r2n')}
                  >Roman → Number</Button>
                </div>
              </div>

              {/* Input */}
              {mode === 'n2r' ? (
                <div>
                  <label className={fieldLabel}>Number (1–3999)</label>
                  <Input
                    type="text" inputMode="numeric"
                    value={numStr}
                    onChange={(e) => setNumStr(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
                    className="h-11 font-mono text-sm font-semibold"
                    placeholder="1987"
                    aria-label="Number to convert to Roman numerals"
                  />
                </div>
              ) : (
                <div>
                  <label className={fieldLabel}>Roman Numeral</label>
                  <Input
                    type="text"
                    value={roman}
                    onChange={(e) => setRoman(e.target.value.toUpperCase().slice(0, 20))}
                    className="h-11 font-mono text-sm font-semibold"
                    placeholder="MCMLXXXVII"
                    aria-label="Roman numeral to convert to a number"
                    spellCheck={false}
                  />
                </div>
              )}

              {/* Quick conversions */}
              <div>
                <div className={fieldLabel}>Quick Conversions</div>
                <div className="grid grid-cols-5 gap-2">
                  {QUICK_NUMBERS.map((n) => (
                    <Button key={n} type="button" variant="outline" className="h-9 px-0 font-mono text-xs font-semibold" onClick={() => onQuick(n)}>
                      {n}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Result */}
              {mode === 'n2r' && calc.n2rValid && calc.romanResult && (
                <div className="rounded-lg border border-border/40 bg-muted/30 px-4 py-4">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Roman Numeral</div>
                  <div className="mt-1 break-all font-mono text-2xl sm:text-3xl font-bold text-signal tracking-wider">{calc.romanResult}</div>
                  {calc.groups.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {calc.groups.map((g) => (
                        <span key={g.s} className="rounded-md border border-border/40 bg-card px-2 py-1 font-mono text-[10px] tabular-nums">
                          <span className="font-bold text-foreground">{g.s}</span>
                          <span className="ml-1.5 text-muted-foreground">{g.v.toLocaleString('en-US')}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {mode === 'n2r' && !calc.n2rValid && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Type className="mx-auto h-8 w-8 text-muted-foreground/50" aria-hidden="true" />
                  <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
                    {calc.n2rEmpty
                      ? 'Type a whole number from 1 to 3999 — it converts to Roman numerals live as you type.'
                      : 'Enter a whole number between 1 and 3999 — standard Roman numerals cannot represent 0, negatives, or 4000 and above.'}
                  </p>
                </div>
              )}

              {mode === 'r2n' && calc.number !== null && calc.romanResult && (
                <div className="rounded-lg border border-border/40 bg-muted/30 px-4 py-4">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Number</div>
                  <div className="mt-1 break-all text-2xl sm:text-3xl font-bold text-signal tabular-nums">{calc.number.toLocaleString('en-US')}</div>
                  {calc.groups.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {calc.groups.map((g) => (
                        <span key={g.s} className="rounded-md border border-border/40 bg-card px-2 py-1 font-mono text-[10px] tabular-nums">
                          <span className="font-bold text-foreground">{g.s}</span>
                          <span className="ml-1.5 text-muted-foreground">{g.v.toLocaleString('en-US')}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {mode === 'r2n' && calc.r2nEmpty && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Languages className="mx-auto h-8 w-8 text-muted-foreground/50" aria-hidden="true" />
                  <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
                    Type a Roman numeral using only I, V, X, L, C, D, M — it converts to a number live once the string is valid.
                  </p>
                </div>
              )}

              {mode === 'r2n' && calc.r2nInvalid && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-500">
                  Not a valid Roman numeral. Use only I, V, X, L, C, D, M in standard subtractive form — at most three of the same symbol in a row, smaller values before larger ones only as IV, IX, XL, XC, CD, CM (for example MCMLXXXVII).
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — reference table */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Roman Numerals Reference</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <div className="space-y-2">
                <div className="overflow-hidden rounded-lg border border-border/40">
                  {REFERENCE.map((r) => (
                    <div key={r.sym} className="flex items-center justify-between gap-3 border-b border-border/40 bg-muted/30 px-3.5 py-2.5 last:border-b-0">
                      <span className="w-8 font-mono text-lg font-bold text-signal">{r.sym}</span>
                      <span className="flex-1 text-right font-mono text-sm font-bold tabular-nums text-foreground">{r.val.toLocaleString('en-US')}</span>
                      <span className="w-[45%] truncate text-right text-[10px] text-muted-foreground">{r.note}</span>
                    </div>
                  ))}
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
                  <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Subtractive Pairs</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {SUBTRACTIVE.map((s) => (
                      <span key={s.sym} className="rounded-md border border-border/40 bg-card px-2 py-1 font-mono text-[10px] tabular-nums">
                        <span className="font-bold text-foreground">{s.sym}</span>
                        <span className="ml-1.5 text-muted-foreground">{s.val}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              A smaller symbol before a larger one subtracts (IX = 9); anywhere else it adds (XI = 11). The tool applies exactly this rule in both directions.
            </p>
          </div>
        </div>
      }
    />
  );
}
