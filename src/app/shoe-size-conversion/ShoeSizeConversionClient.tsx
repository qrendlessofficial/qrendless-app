'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui/table';
import { ShoppingBag, ArrowLeftRight, Ruler, Users } from '@/components/shared/sprite-icons';

/**
 * Shoe Size Conversion — 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * Standard published conversion relationships (rounded to half sizes):
 *   US M  = 3 × foot length (in) − 22                     -> inverted: length (in) = (US + 22) / 3
 *   UK M  = US M − 1
 *   EU    = 1.27 × US M + 31      (rounded to the nearest 0.5)
 *   US W  = US M + 1.5    (women's numbering for the same foot)
 *   UK W  = US W − 2      (= US M − 0.5)
 *
 * Reference tables are data arrays built from those formulas:
 *   men's: US M 6-15 (half steps), women's: US W 4-13 (half steps).
 */

function r05(x: number): number {
  return Math.round(x * 2) / 2;
}

function fmtSize(x: number): string {
  if (!isFinite(x) || isNaN(x)) return '—';
  return String(r05(x));
}

function fmtCm(x: number): string {
  if (!isFinite(x) || isNaN(x)) return '—';
  return x.toFixed(1);
}

function fmtIn(x: number): string {
  if (!isFinite(x) || isNaN(x)) return '—';
  return x.toFixed(2);
}

interface Row {
  us: number;
  uk: number;
  eu: number;
  cm: number;
  inch: number;
}

const MEN_ROWS: Row[] = Array.from({ length: 19 }, (_, i) => {
  const us = r05(6 + i * 0.5);
  const inch = (us + 22) / 3;
  return { us, uk: r05(us - 1), eu: r05(1.27 * us + 31), cm: inch * 2.54, inch };
});

const WOMEN_ROWS: Row[] = Array.from({ length: 19 }, (_, i) => {
  const us = r05(4 + i * 0.5);
  const usM = us - 1.5;
  const inch = (usM + 22) / 3;
  return { us, uk: r05(us - 2), eu: r05(1.27 * usM + 31), cm: inch * 2.54, inch };
});

const MEASURE_STEPS = [
  'Tape a sheet of paper to the floor against a wall and stand on it, heel touching the wall.',
  'Mark the tip of your longest toe — on many feet that is not the big toe.',
  'Measure the wall-to-mark distance in centimetres, and measure both feet: size to the longer one.',
  'Measure at the end of the day — feet swell up to half a size from morning to evening.',
];

const HOW_IT_WORKS = [
  { icon: ArrowLeftRight, title: '1. Choose a Starting Point', desc: 'Enter a foot length in cm, or a size you already know in US, UK or EU — the tool works from any of the four.' },
  { icon: Ruler, title: '2. Measure if You Need To', desc: 'Heel against a wall, mark the longest toe, measure in cm, and use the longer of your two feet.' },
  { icon: Users, title: '3. Read the Grid', desc: 'Pick men\'s or women\'s to see US, UK, EU and foot length in cm and inches, highlighted on the reference chart.' },
];

export default function ShoeSizeConversionClient({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [mode, setMode] = useState<string>('length');
  const [gender, setGender] = useState<string>('men');
  const [footCm, setFootCm] = useState<number>(26.0);
  const [sizeVal, setSizeVal] = useState<number>(8.5);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    let usM: number | null = null; // men's-equivalent US size for this foot
    if (mode === 'length') {
      if (!isFinite(footCm) || footCm <= 0 || footCm > 40) return null;
      usM = r05(3 * (footCm / 2.54) - 22);
    } else {
      if (!isFinite(sizeVal) || sizeVal <= 0) return null;
      const v = r05(sizeVal);
      if (mode === 'us') usM = gender === 'men' ? v : v - 1.5;
      else if (mode === 'uk') usM = gender === 'men' ? v + 1 : v + 0.5;
      else usM = r05((v - 31) / 1.27);
    }
    const inch = (usM + 22) / 3;
    const us = gender === 'men' ? usM : usM + 1.5;
    const uk = gender === 'men' ? usM - 1 : usM - 0.5;
    const eu = r05(1.27 * usM + 31);
    const outOfRange =
      gender === 'men' ? (usM < 6 || usM > 15) : (us < 4 || us > 13);
    return { usM, us, uk, eu, cm: inch * 2.54, inch, outOfRange };
  }, [mode, gender, footCm, sizeVal]);

  const rows = gender === 'men' ? MEN_ROWS : WOMEN_ROWS;
  const usLabel = gender === 'men' ? 'US M' : 'US W';
  const genderLabel = gender === 'men' ? "Men's" : "Women's";
  const rangeNote = gender === 'men' ? 'US M 6-15' : 'US W 4-13';

  const activeRow = useMemo(() => {
    if (!calc) return null;
    return rows.find((r) => Math.abs(r.us - calc.us) < 0.25) ?? null;
  }, [calc, rows]);

  return (
    <GeneratorToolShell toolFirst={true} bareTool={true}
      title="Shoe Size Conversion"
      seoTitle="Shoe Size Conversion"
      seoDescription="Free shoe size converter. Start from foot length in cm or any known US, UK or EU size and see the full conversion for men's and women's shoes — with a measuring guide and reference chart. Runs entirely on-device."
      icon={ShoppingBag}
      statusNote="100% on-device"
      tagline="US, UK and EU from one input — foot length or any size you already know."
      features={[
        { icon: ShoppingBag, title: 'Four Input Modes', desc: 'Start from what you know: a foot length in centimetres, a US size, a UK size or an EU size — the tool converts from any of the four.' },
        { icon: ArrowLeftRight, title: 'Full Round-Trip Grid', desc: 'One entry yields US M/W, UK, EU and your foot length in both cm and inches — everything an international checkout asks for.' },
        { icon: Ruler, title: "Men's & Women's Charts", desc: "Women's US numbering runs 1.5 above men's for the same foot; the toggle switches tables so the grid always matches the shelf you're buying from." },
        { icon: Users, title: 'Half-Size Precision', desc: 'Published conversions rounded to half sizes, with an honest note when your result falls outside the standard published range.' },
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
                <label htmlFor="shoe-mode" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Convert By</label>
                <Select value={mode} onValueChange={setMode}>
                  <SelectTrigger id="shoe-mode" className="h-11 w-full text-sm" aria-label="Conversion input mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="length">By Foot Length (cm)</SelectItem>
                    <SelectItem value="us">By US Size</SelectItem>
                    <SelectItem value="uk">By UK Size</SelectItem>
                    <SelectItem value="eu">By EU Size</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Men's / women's toggle */}
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5">Sizing Chart</div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={gender === 'men' ? 'default' : 'secondary'}
                    className="h-10 text-xs font-semibold"
                    onClick={() => setGender('men')}
                    aria-pressed={gender === 'men'}
                  >Men's</Button>
                  <Button
                    type="button"
                    variant={gender === 'women' ? 'default' : 'secondary'}
                    className="h-10 text-xs font-semibold"
                    onClick={() => setGender('women')}
                    aria-pressed={gender === 'women'}
                  >Women's</Button>
                </div>
              </div>

              {/* Value input */}
              <div>
                <label htmlFor="shoe-value" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  {mode === 'length' ? 'Foot Length (cm)' : mode === 'us' ? `Known ${usLabel} Size` : mode === 'uk' ? 'Known UK Size' : 'Known EU Size'}
                </label>
                {mode === 'length' ? (
                  <NumberInput
                    id="shoe-value"
                    type="number" inputMode="decimal" step={0.5} min={0}
                    value={footCm || ''}
                    onChange={(e) => setFootCm(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="26.0"
                  />
                ) : (
                  <NumberInput
                    id="shoe-value"
                    type="number" inputMode="decimal" step={0.5} min={0}
                    value={sizeVal || ''}
                    onChange={(e) => setSizeVal(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="8.5"
                  />
                )}
              </div>

              {/* Results grid */}
              {!calc ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[12px] font-medium text-red-600 dark:text-red-400">
                    {mode === 'length'
                      ? 'Enter a foot length in centimetres (e.g. 26.0) to convert.'
                      : 'Enter a positive size to convert.'}
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">{usLabel}</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtSize(calc.us)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{genderLabel} US</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">UK</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtSize(calc.uk)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{genderLabel} UK</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">EU</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtSize(calc.eu)}</div>
                      <div className="text-[9px] text-muted-foreground/70">continental</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Length cm</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtCm(calc.cm)}</div>
                      <div className="text-[9px] text-muted-foreground/70">heel to toe</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Length in</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtIn(calc.inch)}</div>
                      <div className="text-[9px] text-muted-foreground/70">same foot, inches</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {mode === 'length' ? <>A <span className="font-bold text-foreground">{fmtCm(footCm)} cm</span> foot</> : <>A {mode.toUpperCase()} size <span className="font-bold text-foreground">{fmtSize(sizeVal)}</span> ({genderLabel.toLowerCase()})</>}{' '}
                    maps to <span className="font-bold text-signal">{usLabel} {fmtSize(calc.us)}</span> ·{' '}
                    <span className="font-bold text-foreground">UK {fmtSize(calc.uk)}</span> ·{' '}
                    <span className="font-bold text-foreground">EU {fmtSize(calc.eu)}</span> — about{' '}
                    <span className="font-bold text-foreground">{fmtCm(calc.cm)} cm</span> ({fmtIn(calc.inch)} in) of foot length.
                    {calc.outOfRange ? <span className="block mt-1 text-amber-600 dark:text-amber-400">Outside the published {genderLabel.toLowerCase()} range ({rangeNote}) — treat this extrapolation with extra caution.</span> : null}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — measuring instructions + reference chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>How to Measure Your Foot</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-start py-2">
              <ol className="space-y-2">
                {MEASURE_STEPS.map((step, i) => (
                  <li key={step} className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border bg-muted/40 font-mono text-[10px] font-bold text-foreground">{i + 1}</span>
                    <span className="text-[12px] leading-relaxed text-muted-foreground">{step}</span>
                  </li>
                ))}
              </ol>

              {/* Reference table */}
              <div className="mt-4 rounded-lg border border-border/40 bg-muted/30 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-foreground">Reference Chart — {genderLabel}</span>
                  <span className="font-mono text-[10px] text-muted-foreground">rounded to 0.5</span>
                </div>
                <div className="max-h-64 overflow-y-auto rounded-md border border-border/40 [scrollbar-width:thin]">
                  <Table>
                    <TableHeader className="sticky top-0 bg-card">
                      <TableRow>
                        <TableHead className="h-8 text-[10px]">{usLabel}</TableHead>
                        <TableHead className="h-8 text-[10px]">UK</TableHead>
                        <TableHead className="h-8 text-[10px]">EU</TableHead>
                        <TableHead className="h-8 text-[10px]">cm</TableHead>
                        <TableHead className="h-8 text-[10px]">in</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((r) => {
                        const active = activeRow !== null && Math.abs(r.us - activeRow.us) < 0.25;
                        return (
                          <TableRow key={r.us} className={active ? 'bg-signal/10' : ''}>
                            <TableCell className={`h-8 py-1 font-mono text-[11px] tabular-nums ${active ? 'font-bold text-signal' : ''}`}>{fmtSize(r.us)}</TableCell>
                            <TableCell className="h-8 py-1 font-mono text-[11px] tabular-nums">{fmtSize(r.uk)}</TableCell>
                            <TableCell className="h-8 py-1 font-mono text-[11px] tabular-nums">{fmtSize(r.eu)}</TableCell>
                            <TableCell className="h-8 py-1 font-mono text-[11px] tabular-nums">{fmtCm(r.cm)}</TableCell>
                            <TableCell className="h-8 py-1 font-mono text-[11px] tabular-nums">{fmtIn(r.inch)}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Your converted size is highlighted on the chart. Published tables are a midpoint — brands vary by last shape, so expect to drift half a size either way.
            </p>
          </div>
        </div>
      }
    />
  );
}
