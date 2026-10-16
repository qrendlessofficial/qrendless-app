'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import RelatedCalculatorTools from '@/components/shared/RelatedCalculatorTools';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Percent, Shield, Zap, TrendingUp } from 'lucide-react';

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
    <GeneratorToolShell toolFirst={true}
      title="Percentage Calculator"
      seoTitle="Percentage Calculator"
      seoDescription="Free online percentage calculator. Three modes: what is X% of Y, X is what % of Y, and % change from X to Y. Live calculation."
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
          <TabsList className="grid grid-cols-3 w-full h-10">
            <TabsTrigger value="of" className="text-[11px] sm:text-xs">X% of Y</TabsTrigger>
            <TabsTrigger value="iswhat" className="text-[11px] sm:text-xs">X is what % of Y</TabsTrigger>
            <TabsTrigger value="change" className="text-[11px] sm:text-xs">% change</TabsTrigger>
          </TabsList>

          {/* Mode A: What is X% of Y? */}
          <TabsContent value="of" className="mt-4">
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Percentage (X)</label>
                <div className="relative">
                  <Input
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
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Of Number (Y)</label>
                <Input
                  type="number"
                  inputMode="decimal"
                  placeholder="200"
                  value={numA}
                  onChange={e => setNumA(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="rounded-lg border border-border/60 bg-muted/30 p-4 text-center">
                <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Result</div>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-foreground break-all">
                  {aResult !== null ? fmt(aResult) : '—'}
                </div>
                {aResult !== null && (
                  <div className="text-[11px] text-muted-foreground mt-1">
                    {fmt(aPct)}% of {fmt(aNum)} = <span className="font-semibold text-foreground">{fmt(aResult)}</span>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Mode B: X is what % of Y? */}
          <TabsContent value="iswhat" className="mt-4">
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Part (X)</label>
                <Input
                  type="number"
                  inputMode="decimal"
                  placeholder="30"
                  value={partB}
                  onChange={e => setPartB(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Whole (Y)</label>
                <Input
                  type="number"
                  inputMode="decimal"
                  placeholder="200"
                  value={wholeB}
                  onChange={e => setWholeB(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="rounded-lg border border-border/60 bg-muted/30 p-4 text-center">
                <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Result</div>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-foreground break-all">
                  {bResult !== null ? `${fmt(bResult)}%` : '—'}
                </div>
                {bResult !== null && (
                  <div className="text-[11px] text-muted-foreground mt-1">
                    {fmt(bPart)} is <span className="font-semibold text-foreground">{fmt(bResult)}%</span> of {fmt(bWhole)}
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Mode C: % change from X to Y */}
          <TabsContent value="change" className="mt-4">
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">From (original)</label>
                <Input
                  type="number"
                  inputMode="decimal"
                  placeholder="100"
                  value={fromC}
                  onChange={e => setFromC(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">To (new)</label>
                <Input
                  type="number"
                  inputMode="decimal"
                  placeholder="125"
                  value={toC}
                  onChange={e => setToC(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="rounded-lg border border-border/60 bg-muted/30 p-4 text-center">
                <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Percent Change</div>
                {cResult !== null ? (
                  <>
                    <div className={`text-2xl sm:text-3xl font-bold font-mono break-all ${cResult > 0 ? 'text-emerald-600 dark:text-emerald-400' : cResult < 0 ? 'text-red-500' : 'text-foreground'}`}>
                      {cResult > 0 ? '+' : ''}{fmt(cResult)}%
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-1">
                      {cResult > 0 ? 'Increase' : cResult < 0 ? 'Decrease' : 'No change'} from {fmt(cFrom)} to {fmt(cTo)}
                    </div>
                  </>
                ) : (
                  <div className="text-2xl sm:text-3xl font-bold font-mono text-muted-foreground">—</div>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      }
    relatedTools={<RelatedCalculatorTools currentHref="/percentage-calculator/" />}
    />
  );
}
