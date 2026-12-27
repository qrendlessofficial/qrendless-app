'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { NumberInput } from '@/components/ui/number-input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Percent, Shield, Zap, TrendingUp, Calculator } from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';

/**
 * Percentage Calculator — three live modes.
 * (a) What is X% of Y?      → (X/100) * Y
 * (b) X is what % of Y?     → (X/Y) * 100
 * (c) % change from X to Y  → ((Y - X) / |X|) * 100
 * 100% browser-based — pure JS math, no network.
 */

function fmt(n: number, decimals = 4): string {
  if (!Number.isFinite(n)) return '—';
  // Round + strip trailing zeros, but cap precision.
  const rounded = Number(n.toFixed(decimals));
  return rounded.toLocaleString(undefined, { maximumFractionDigits: decimals });
}

function parseNum(s: string): number {
  if (!s.trim()) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: Calculator,
    title: '1. Pick a Mode',
    desc: 'Choose between three modes: “What is X% of Y”, “X is what % of Y”, or “% change from X to Y”. Each mode solves a different real-world percentage problem.',
  },
  {
    icon: Zap,
    title: '2. Type Two Numbers',
    desc: 'Type the two values into the inputs. Results update live — no buttons to press, no waiting, no page reload. The math runs as you type.',
  },
  {
    icon: TrendingUp,
    title: '3. See the Live Result',
    desc: 'Get the answer with full precision (up to 4 decimals, trailing zeros stripped). % change mode also tells you whether it’s an increase or decrease.',
  },
];

export default function PercentageCalculatorClient() {
  // Mode A: What is X% of Y?
  const [pctA, setPctA] = useState('');
  const [numA, setNumA] = useState('');

  // Mode B: X is what % of Y?
  const [partB, setPartB] = useState('');
  const [wholeB, setWholeB] = useState('');

  // Mode C: % change from X to Y
  const [fromC, setFromC] = useState('');
  const [toC, setToC] = useState('');

  const aPct = parseNum(pctA);
  const aNum = parseNum(numA);
  const aResult = useMemo(() => {
    if (Number.isNaN(aPct) || Number.isNaN(aNum)) return null;
    return (aPct / 100) * aNum;
  }, [aPct, aNum]);

  const bPart = parseNum(partB);
  const bWhole = parseNum(wholeB);
  const bResult = useMemo(() => {
    if (Number.isNaN(bPart) || Number.isNaN(bWhole) || bWhole === 0) return null;
    return (bPart / bWhole) * 100;
  }, [bPart, bWhole]);

  const cFrom = parseNum(fromC);
  const cTo = parseNum(toC);
  const cResult = useMemo(() => {
    if (Number.isNaN(cFrom) || Number.isNaN(cTo) || cFrom === 0) return null;
    return ((cTo - cFrom) / Math.abs(cFrom)) * 100;
  }, [cFrom, cTo]);

  const inputCls = 'h-11 text-sm';

  return (
    <GeneratorToolShell toolFirst={true} bareTool={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/percentage-calculator.webp"
          alt="Free online percentage calculator computing percent of a number, percentage increase and decrease, and percent difference"
        />
      }
      title="Percentage Calculator"
      seoTitle="Percentage Calculator"
      seoDescription="Free online percentage calculator. Three modes: what is X% of Y, X is what % of Y, and % change from X to Y. Live calculation."
      icon={Percent}
      statusNote="100% on-device"
      tagline="P% of X, Y is what % of X, and increase or decrease."
      inlineNav={<ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/percentage-calculator/" family="Calculators" />}
      features={[
        { icon: Percent, title: 'Three Modes', desc: 'Calculate % of a number, what percent one number is of another, and percent change (increase or decrease) between two values.' },
        { icon: Zap, title: 'Live Calculation', desc: 'Results update instantly as you type. No buttons to press, no waiting — just type the numbers and read the answer.' },
        { icon: Shield, title: '100% Private', desc: 'All math runs in your browser. No data is uploaded, no signup, no cookies stored. Your numbers never leave your device.' },
        { icon: TrendingUp, title: 'Change Direction', desc: 'The % change mode tells you both the magnitude and direction (increase or decrease), and handles negative and zero starting values gracefully.' },
      ]}
      faqs={[
        { q: 'How do I calculate what is X% of Y?', a: 'Use the first tab. Enter X in the "Percentage" field and Y in the "of number" field. The tool computes (X / 100) × Y. For example, 15% of 200 = 30.' },
        { q: 'How do I calculate what percent X is of Y?', a: 'Use the second tab. Enter X (the part) and Y (the whole). The tool computes (X / Y) × 100. For example, 30 is 15% of 200.' },
        { q: 'How is percent change calculated?', a: 'Use the third tab. Enter the original value and the new value. The formula is ((new − original) / |original|) × 100. A positive result is an increase, a negative result is a decrease.' },
        { q: 'Why does the tool show "—" sometimes?', a: 'A dash appears when the calculation is undefined — for example dividing by zero, or when one of the inputs is empty or not a valid number. Type both values to see the result.' },
        { q: 'Are the calculations rounded?', a: 'Results are rounded to at most 4 decimal places (trailing zeros stripped) for readability. The underlying math is full-precision floating point, so chained calculations stay accurate.' },
      ]}
      toolArea={
        <Tabs defaultValue="of" className="w-full">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + live results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                <TabsList className="grid grid-cols-3 w-full h-10">
                  <TabsTrigger value="of" className="text-[11px] sm:text-xs">X% of Y</TabsTrigger>
                  <TabsTrigger value="iswhat" className="text-[11px] sm:text-xs">X is what % of Y</TabsTrigger>
                  <TabsTrigger value="change" className="text-[11px] sm:text-xs">% change</TabsTrigger>
                </TabsList>

                {/* Mode A: What is X% of Y? */}
                <TabsContent value="of" className="mt-0">
                  <div className="space-y-4">
                    <div>
                      <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Percentage (X)</label>
                      <div className="relative">
                        <NumberInput
                          type="number"
                          inputMode="decimal"
                          placeholder="15"
                          value={pctA}
                          onChange={e => setPctA(e.target.value)}
                          className={`${inputCls} pr-8`}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-semibold pointer-events-none">%</span>
                      </div>
                    </div>
                    <div>
                      <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Of Number (Y)</label>
                      <NumberInput
                        type="number"
                        inputMode="decimal"
                        placeholder="200"
                        value={numA}
                        onChange={e => setNumA(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Result</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums break-all">
                          {aResult !== null ? fmt(aResult) : '—'}
                        </div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Working</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums break-all">
                          {aResult !== null ? `${fmt(aPct)}% × ${fmt(aNum)}` : '—'}
                        </div>
                      </div>
                    </div>
                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      {aResult !== null ? (
                        <>
                          <span className="font-bold text-signal">{fmt(aPct)}%</span> of{' '}
                          <span className="font-bold text-foreground">{fmt(aNum)}</span> ={' '}
                          <span className="font-bold text-signal">{fmt(aResult)}</span> — the bar on the right compares the part against the whole.
                        </>
                      ) : (
                        <>Type both numbers to see the part and the whole compared live on the right.</>
                      )}
                    </p>
                  </div>
                </TabsContent>

                {/* Mode B: X is what % of Y? */}
                <TabsContent value="iswhat" className="mt-0">
                  <div className="space-y-4">
                    <div>
                      <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Part (X)</label>
                      <NumberInput
                        type="number"
                        inputMode="decimal"
                        placeholder="30"
                        value={partB}
                        onChange={e => setPartB(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Whole (Y)</label>
                      <NumberInput
                        type="number"
                        inputMode="decimal"
                        placeholder="200"
                        value={wholeB}
                        onChange={e => setWholeB(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Result</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums break-all">
                          {bResult !== null ? `${fmt(bResult)}%` : '—'}
                        </div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Working</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums break-all">
                          {bResult !== null ? `${fmt(bPart)} ÷ ${fmt(bWhole)}` : '—'}
                        </div>
                      </div>
                    </div>
                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      {bResult !== null ? (
                        <>
                          <span className="font-bold text-foreground">{fmt(bPart)}</span> is{' '}
                          <span className="font-bold text-signal">{fmt(bResult)}%</span> of{' '}
                          <span className="font-bold text-foreground">{fmt(bWhole)}</span> — the bar on the right compares part against whole.
                        </>
                      ) : (
                        <>Type a part and a non-zero whole to see them compared live on the right.</>
                      )}
                    </p>
                  </div>
                </TabsContent>

                {/* Mode C: % change from X to Y */}
                <TabsContent value="change" className="mt-0">
                  <div className="space-y-4">
                    <div>
                      <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">From (original)</label>
                      <NumberInput
                        type="number"
                        inputMode="decimal"
                        placeholder="100"
                        value={fromC}
                        onChange={e => setFromC(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">To (new)</label>
                      <NumberInput
                        type="number"
                        inputMode="decimal"
                        placeholder="125"
                        value={toC}
                        onChange={e => setToC(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Percent Change</div>
                        <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold tabular-nums break-all ${cResult !== null && cResult > 0 ? 'text-emerald-600 dark:text-emerald-400' : cResult !== null && cResult < 0 ? 'text-red-500' : cResult !== null ? 'text-foreground' : 'text-muted-foreground'}`}>
                          {cResult !== null ? `${cResult > 0 ? '+' : ''}${fmt(cResult)}%` : '—'}
                        </div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Direction</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">
                          {cResult !== null ? (cResult > 0 ? 'Increase' : cResult < 0 ? 'Decrease' : 'No change') : '—'}
                        </div>
                      </div>
                    </div>
                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      {cResult !== null ? (
                        <>
                          <span className="font-bold text-signal">{cResult > 0 ? 'Increase' : cResult < 0 ? 'Decrease' : 'No change'}</span> from{' '}
                          <span className="font-bold text-foreground">{fmt(cFrom)}</span> to{' '}
                          <span className="font-bold text-foreground">{fmt(cTo)}</span> — the bars on the right compare both values.
                        </>
                      ) : (
                        <>Type an original and a new value (original ≠ 0) to see both compared live on the right.</>
                      )}
                    </p>
                  </div>
                </TabsContent>
              </div>
            </div>

            {/* RIGHT — live comparison graph */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Breakdown</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">

              {/* Mode A chart */}
              <TabsContent value="of" className="mt-0">
                {aResult !== null ? (
                  <CompareBars
                    ariaLabel={`Bar comparison: ${fmt(aPct)}% of ${fmt(aNum)} is ${fmt(aResult)}`}
                    rows={[
                      { label: 'Part (X% of Y)', value: Math.max(0, aResult), formatted: fmt(aResult), color: CHART_INK },
                      { label: 'Whole (Y)', value: Math.max(0, aNum), formatted: fmt(aNum), color: CHART_SIGNAL },
                    ]}
                  />
                ) : (
                  <div className="rounded-lg border border-dashed border-border/60 px-4 py-8 text-center text-xs text-muted-foreground">
                    Type a percentage and a number to compare the part against the whole.
                  </div>
                )}
              </TabsContent>

              {/* Mode B chart */}
              <TabsContent value="iswhat" className="mt-0">
                {bResult !== null ? (
                  <CompareBars
                    ariaLabel={`Bar comparison: ${fmt(bPart)} is ${fmt(bResult)}% of ${fmt(bWhole)}`}
                    rows={[
                      { label: 'Part (X)', value: Math.max(0, bPart), formatted: fmt(bPart), color: CHART_INK },
                      { label: 'Whole (Y)', value: Math.max(0, bWhole), formatted: fmt(bWhole), color: CHART_SIGNAL },
                    ]}
                  />
                ) : (
                  <div className="rounded-lg border border-dashed border-border/60 px-4 py-8 text-center text-xs text-muted-foreground">
                    Type a part and a non-zero whole to compare their magnitudes.
                  </div>
                )}
              </TabsContent>

              {/* Mode C chart */}
              <TabsContent value="change" className="mt-0">
                {cResult !== null ? (
                  <CompareBars
                    ariaLabel={`Bar comparison: from ${fmt(cFrom)} to ${fmt(cTo)} is ${fmt(cResult)}% change`}
                    rows={[
                      { label: 'From (original)', value: Math.abs(cFrom), formatted: fmt(cFrom), color: CHART_INK },
                      { label: 'To (new)', value: Math.abs(cTo), formatted: fmt(cTo), color: CHART_SIGNAL },
                    ]}
                  />
                ) : (
                  <div className="rounded-lg border border-dashed border-border/60 px-4 py-8 text-center text-xs text-muted-foreground">
                    Type an original and a new value (original ≠ 0) to compare both magnitudes.
                  </div>
                )}
              </TabsContent>

              </div>

              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you type — the bars compare the two values of the active mode, scaled to the larger one.
              </p>
            </div>
          </div>
        </Tabs>
      }
    howItWorks={HOW_IT_WORKS}
        />
  );
}
