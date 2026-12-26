'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Tag, Ruler, Scale, Users, Check } from '@/components/shared/sprite-icons';

/**
 * Bra Size Calculator — 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * Band (US/UK): underbust (in) rounded to nearest whole, bumped to even, floored at 28.
 *   e.g. 31 in -> round 31 -> odd -> 32 band.
 * Band (EU):   band + 15 (band 32 -> EU 47). Cross-check tag: underbust cm rounded to nearest 5.
 * Cup:   difference = bust (in) - band (in); whole inches map to letters:
 *   US/EU: 1=A, 2=B, 3=C, 4=D, 5=DD(E), 6=DDD(F), 7=G, 8=H
 *   UK:    1=A, 2=B, 3=C, 4=D, 5=DD, 6=E, 7=F, 8=FF, 9=G, 10=GG
 * Sister size: band - 2 with cup + 1 (US letters) keeps the same cup volume.
 */

const US_CUPS = ['A', 'B', 'C', 'D', 'DD', 'DDD', 'G', 'H'];
const US_ALIASES: Record<string, string> = { DD: 'E', DDD: 'F' };
const UK_CUPS = ['A', 'B', 'C', 'D', 'DD', 'E', 'F', 'FF', 'G', 'GG'];

function bandFromUnderbust(underbustIn: number): number {
  let b = Math.round(underbustIn);
  if (b % 2 === 1) b += 1;
  return Math.max(28, b);
}

function fmtIn(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return n.toFixed(n % 1 === 0 ? 0 : 1);
}

function fmtCm(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return n.toFixed(1);
}

const FIT_TIPS = [
  'Fasten on the loosest hook: a new band should be snug but let you slide two fingers under it.',
  'Band rides up at the back? Go down a band size — the band does 90% of the supporting, not the straps.',
  'Cup wrinkling means go down a cup; spillage at the edge or under the arm means go up.',
  'Straps leaving dents points to a band problem first — tighten the band before shortening straps.',
  'Re-measure every 6-12 months; elastic relaxes and bodies change more than brands do.',
];

const HOW_IT_WORKS = [
  { icon: Ruler, title: '1. Measure Underbust & Bust', desc: 'Snug tape under the bust for the band; level tape over the fullest point for the bust. Exhale normally for the first one.' },
  { icon: Scale, title: '2. Pick Unit & System', desc: 'Enter inches or centimetres, then choose the sizing system you are shopping in: US, UK or EU.' },
  { icon: Users, title: '3. Read and Fit-Check', desc: 'Get your size with the cup-gap breakdown and sister size, then run the five-point fit checklist in the mirror.' },
];

export default function BraSizeCalculatorClient({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [underbust, setUnderbust] = useState<number>(31);
  const [bust, setBust] = useState<number>(36);
  const [unit, setUnit] = useState<string>('in');
  const [system, setSystem] = useState<string>('US');

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const u = unit === 'cm' ? underbust / 2.54 : underbust;
    const b = unit === 'cm' ? bust / 2.54 : bust;
    const validInputs = isFinite(u) && isFinite(b) && u > 0 && b > 0;
    if (!validInputs) return { ok: false as const };

    const bandIn = bandFromUnderbust(u);
    const diff = b - bandIn;
    const cupIdx = Math.round(diff);
    const cups = system === 'UK' ? UK_CUPS : US_CUPS;
    const cup = cupIdx === 0 ? 'AA' : cupIdx >= 1 && cupIdx <= cups.length ? cups[cupIdx - 1] : null;
    const euBand = bandIn + 15;
    const cmTag = Math.round((u * 2.54) / 5) * 5;

    // Sister size: down a band, up a cup (US letters), same cup volume.
    const sisterBand = bandIn - 2;
    const sisterCup = cupIdx >= 0 && cupIdx + 1 <= US_CUPS.length ? US_CUPS[cupIdx] : null;
    const sister = sisterBand >= 28 && sisterCup !== null ? `${sisterBand}${sisterCup}` : null;

    return {
      ok: true as const,
      u, b, bandIn, diff, cupIdx, cup, euBand, cmTag, sister,
      bustLessThanUnderbust: b < u,
    };
  }, [underbust, bust, unit, system]);

  const unitLabel = unit === 'cm' ? 'cm' : 'in';
  const sizeLabel = calc.ok && calc.cup ? `${system === 'EU' ? 'EU ' : ''}${system === 'EU' ? calc.euBand : calc.bandIn}${calc.cup}` : null;

  return (
    <GeneratorToolShell toolFirst={true} bareTool={true}
      title="Bra Size Calculator"
      seoTitle="Bra Size Calculator"
      seoDescription="Free bra size calculator. Enter underbust and bust in inches or cm and get your band, cup letter and sister size in US, UK and EU conventions — with a five-point fit checklist. Runs entirely on-device."
      icon={Tag}
      statusNote="100% on-device"
      tagline="Band and cup from two tape measurements, mapped to US, UK and EU tags."
      features={[
        { icon: Tag, title: 'US, UK and EU Systems', desc: 'One pair of measurements, three tag conventions. Cup letters are mapped per system — US DD/DDD vs UK DD/E/FF — so the label matches the store you are buying from.' },
        { icon: Ruler, title: 'Inches or Centimetres', desc: 'Enter 31 in or 79 cm — centimetre inputs are converted (÷ 2.54) before sizing, and every result shows the converted figures for cross-checking.' },
        { icon: Scale, title: 'Sister Sizes Built In', desc: 'When a band pinches but the cups fit, go down a band and up a cup (32D becomes 30DD) — the tool computes the equivalent for you.' },
        { icon: Users, title: 'Fit-Check Checklist', desc: 'Five mirror checks — band level, no spillage, no wrinkling, strap dents, re-measure cadence — to validate the computed size before you buy.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Underbust */}
              <div>
                <label htmlFor="bra-underbust" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Underbust ({unitLabel})</label>
                <NumberInput
                  id="bra-underbust"
                  type="number" inputMode="decimal" step={unit === 'cm' ? 0.5 : 0.25} min={0}
                  value={underbust || ''}
                  onChange={(e) => setUnderbust(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder={unit === 'cm' ? '79' : '31'}
                />
              </div>

              {/* Bust */}
              <div>
                <label htmlFor="bra-bust" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Bust ({unitLabel})</label>
                <NumberInput
                  id="bra-bust"
                  type="number" inputMode="decimal" step={unit === 'cm' ? 0.5 : 0.25} min={0}
                  value={bust || ''}
                  onChange={(e) => setBust(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder={unit === 'cm' ? '91' : '36'}
                />
              </div>

              {/* Unit + system selects */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bra-unit" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Unit</label>
                  <Select value={unit} onValueChange={setUnit}>
                    <SelectTrigger id="bra-unit" className="h-11 w-full text-sm" aria-label="Measurement unit">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="in">Inches (in)</SelectItem>
                      <SelectItem value="cm">Centimetres (cm)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label htmlFor="bra-system" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Band System</label>
                  <Select value={system} onValueChange={setSystem}>
                    <SelectTrigger id="bra-system" className="h-11 w-full text-sm" aria-label="Band sizing system">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="US">US</SelectItem>
                      <SelectItem value="UK">UK</SelectItem>
                      <SelectItem value="EU">EU</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Results */}
              {!calc.ok ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[12px] font-medium text-red-600 dark:text-red-400">
                    Enter positive measurements for both underbust and bust to compute a size.
                  </p>
                </div>
              ) : calc.bustLessThanUnderbust ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[12px] font-medium text-red-600 dark:text-red-400">
                    Bust measures smaller than underbust — double-check the tape: underbust is the snug ribcage line, bust is the fullest point.
                  </p>
                </div>
              ) : (
                <>
                  {/* Size card */}
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-4 py-5 text-center">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">{system} Size</div>
                    <div className="mt-1 text-4xl font-extrabold tracking-tight text-signal tabular-nums">
                      {sizeLabel ?? '—'}
                    </div>
                    <div className="mt-1.5 text-[11px] text-muted-foreground">
                      band {calc.bandIn} in · cup gap {fmtIn(calc.diff)} in
                      {calc.cup === null ? ' · cup beyond table' : ''}
                    </div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Band</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.bandIn}</div>
                      <div className="text-[9px] text-muted-foreground/70">{system === 'EU' ? `EU ${calc.euBand} (band+15)` : 'US/UK convention'}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Cup Gap</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtIn(calc.diff)} in</div>
                      <div className="text-[9px] text-muted-foreground/70">{calc.cup ? `letter ${calc.cup}` : 'no letter'}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Sister Size</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-signal tabular-nums">{calc.sister ?? '—'}</div>
                      <div className="text-[9px] text-muted-foreground/70">down band, up cup</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Underbust {fmtIn(calc.u)} in rounds to a <span className="font-bold text-foreground">{calc.bandIn}</span> band (nearest even, floor 28).
                    Bust {fmtIn(calc.b)} in − {calc.bandIn} in = <span className="font-bold text-foreground">{fmtIn(calc.diff)} in</span> gap →{' '}
                    <span className="font-bold text-signal">{calc.cup ?? 'beyond table'}</span> cup
                    {calc.cup && US_ALIASES[calc.cup] ? <span> (also sold as {US_ALIASES[calc.cup]})</span> : null}.
                    {system === 'EU' ? <> EU reads <span className="font-bold text-foreground">{calc.euBand}</span> (band + 15); brand tags in cm round your underbust {fmtCm(calc.u * 2.54)} cm to <span className="font-bold text-foreground">{calc.cmTag}</span>.</> : null}
                    {' '}Sister size <span className="font-bold text-signal">{calc.sister ?? '—'}</span> fits the same cup volume on a smaller band.
                  </p>
                </>
              )}

              {/* Fit-tip checklist */}
              <div className="rounded-lg border border-border/40 bg-muted/30 p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-foreground">
                  <Users className="h-3.5 w-3.5 text-signal" aria-hidden="true" />
                  Fit-check checklist
                </div>
                <ul className="mt-2.5 space-y-2">
                  {FIT_TIPS.map((tip) => (
                    <li key={tip} className="flex items-start gap-2 text-[11.5px] leading-relaxed text-muted-foreground">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal" aria-hidden="true" />
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* RIGHT — live measurement breakdown */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Measurement Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={
                  calc.ok
                    ? `Bar chart: underbust ${fmtIn(calc.u)} inches, band ${calc.bandIn} inches, bust ${fmtIn(calc.b)} inches, cup gap ${fmtIn(calc.diff)} inches`
                    : 'Bar chart: waiting for valid measurements'
                }
                rows={[
                  { label: 'Bust', value: calc.ok ? calc.b : 0, formatted: calc.ok ? `${fmtIn(calc.b)} in` : '—', color: CHART_SIGNAL },
                  { label: 'Band', value: calc.ok ? calc.bandIn : 0, formatted: calc.ok ? `${calc.bandIn} in` : '—', color: CHART_INK },
                  { label: 'Underbust', value: calc.ok ? calc.u : 0, formatted: calc.ok ? `${fmtIn(calc.u)} in` : '—', color: CHART_PRIMARY },
                ]}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              {calc.ok && calc.cupIdx >= 1 ? (
                <>Cup gap = bust − band = <span className="font-bold text-signal">{fmtIn(calc.diff)} in</span>. Every whole inch of difference is one letter: 1=A, 2=B, 3=C, 4=D, up to 8=H (US) or 10=GG (UK).</>
              ) : calc.ok ? (
                <>The bust and band bars overlap — cup gap is {fmtIn(calc.diff)} in, so letter {calc.cup ?? '—'}. Cups start counting at a 1-inch difference (A).</>
              ) : (
                <>Bars fill in live as you type — underbust sets the band, bust minus band sets the cup letter.</>
              )}
            </p>
          </div>
        </div>
      }
    />
  );
}
