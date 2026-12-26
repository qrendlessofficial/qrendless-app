'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { PercentCircle, Scale, Sigma, CheckCircle2 } from '@/components/shared/sprite-icons';

/**
 * Percent Error Calculator.
 *   percent error = |observed − true| / |true| × 100
 *   absolute error = |observed − true|
 *   signed error   = (observed − true) / true × 100
 * Interpretation bands (lab-class convention, not hard rules):
 *   <1% very accurate · <5% acceptable · <10% fair · ≥10% poor
 */

function fmtPct(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 }).format(n)}%`;
}

function fmtNum(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { maximumSignificantDigits: 6 }).format(n);
}

interface Props { faqs: { q: string; a: string }[] }

export default function PercentErrorCalculatorClient({ faqs }: Props) {
  // String state so an empty field stays "empty" — an empty input must NOT
  // silently compute as 0, and a typed 0 must stay visible in the field.
  const [observed, setObserved] = useState<string>('6.8');
  const [trueVal, setTrueVal] = useState<string>('7.0');

  const parseNum = (s: string): number => {
    if (s.trim() === '') return NaN;
    const n = parseFloat(s);
    return isNaN(n) ? NaN : n;
  };

  const observedNum = parseNum(observed);
  const trueNum = parseNum(trueVal);

  const calc = useMemo(() => {
    const o = observedNum;
    const t = trueNum;
    if (!isFinite(o) || !isFinite(t)) {
      return { valid: false, pe: NaN, abs: NaN, signed: NaN, zeroTrue: false };
    }
    if (t === 0) {
      return { valid: false, pe: NaN, abs: Math.abs(o), signed: NaN, zeroTrue: true };
    }
    const abs = Math.abs(o - t);
    const pe = (abs / Math.abs(t)) * 100;
    const signed = ((o - t) / t) * 100;
    return { valid: true, pe, abs, signed, zeroTrue: false };
  }, [observedNum, trueNum]);

  const tier = !calc.valid || !isFinite(calc.pe) ? null
    : calc.pe < 1 ? { label: 'Very accurate', cls: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500' }
    : calc.pe < 5 ? { label: 'Acceptable', cls: 'border-amber-500/40 bg-amber-500/10 text-amber-500' }
    : calc.pe < 10 ? { label: 'Fair', cls: 'border-orange-500/40 bg-orange-500/10 text-orange-500' }
    : { label: 'Poor', cls: 'border-red-500/40 bg-red-500/10 text-red-500' };

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Percent Error Calculator"
      seoTitle="Percent Error Calculator"
      seoDescription="Percent error from observed and true values, with absolute error, signed error, and an accuracy band."
      icon={PercentCircle}
      statusNote="100% on-device"
      tagline="Grade any measurement against its true value — in percent, instantly."
      features={[
        { icon: PercentCircle, title: 'Error in Three Forms', desc: 'Unsigned percent error, absolute error, and signed error together — report accuracy and diagnose bias without running the math twice.' },
        { icon: Scale, title: 'Any Magnitude', desc: 'Works from 0.001 to millions with full decimal support — the ratio math is scale-free, so 6.8 vs 7.0 grades exactly like 6,800 vs 7,000.' },
        { icon: Sigma, title: 'Instant Interpretation', desc: 'A live chip grades the result against the common lab bands — under 1%, 5%, and 10% — so you know at a glance whether the measurement passes.' },
        { icon: CheckCircle2, title: 'Direction-Aware', desc: 'The signed figure shows whether you measured high or low — the clue that separates random scatter from a systematic offset.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Sigma, title: '1. Enter Observed Value', desc: 'Type your experimental or measured result — decimals welcome.' },
        { icon: Scale, title: '2. Enter True Value', desc: 'Type the theoretical, accepted, or reference value to compare against (it cannot be zero).' },
        { icon: CheckCircle2, title: '3. Read and Grade', desc: 'Percent, absolute, and signed error update instantly, with a pass-style interpretation chip.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Observed */}
              <div>
                <label htmlFor="pe-observed" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Observed / Experimental Value</label>
                <NumberInput
                  id="pe-observed" type="number" inputMode="decimal" step="any"
                  value={observed}
                  onChange={(e) => setObserved(e.target.value)}
                  className="h-11 text-sm"
                  placeholder="6.8"
                />
              </div>

              {/* True */}
              <div>
                <label htmlFor="pe-true" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">True / Theoretical Value</label>
                <NumberInput
                  id="pe-true" type="number" inputMode="decimal" step="any"
                  value={trueVal}
                  onChange={(e) => setTrueVal(e.target.value)}
                  className="h-11 text-sm"
                  placeholder="7.0"
                />
              </div>

              {!calc.valid ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[13px] font-semibold text-red-500">
                    {calc.zeroTrue
                      ? 'The true value cannot be zero — percent error divides by it.'
                      : 'Enter both an observed and a true value to compute the error.'}
                  </p>
                </div>
              ) : (
                <>
                  {/* Big percent error + interpretation chip */}
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-4 py-4">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Percent Error</div>
                    <div className="mt-1 flex flex-wrap items-center gap-3">
                      <div className="break-all text-3xl sm:text-4xl font-bold text-signal tabular-nums">{fmtPct(calc.pe)}</div>
                      {tier && (
                        <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${tier.cls}`}>
                          {tier.label}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-[10px] text-muted-foreground/80">
                      Bands are lab-class conventions, not hard rules — your protocol sets the real tolerance.
                    </p>
                  </div>

                  {/* Absolute + signed */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Absolute Error</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.abs)}</div>
                      <div className="text-[9px] text-muted-foreground/70">|observed − true|</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Signed Error</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtPct(calc.signed)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{calc.signed > 0 ? 'measured high' : calc.signed < 0 ? 'measured low' : 'exact match'}</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    The measurement of <span className="font-bold text-foreground">{fmtNum(observedNum)}</span> against a true value of{' '}
                    <span className="font-bold text-foreground">{fmtNum(trueNum)}</span> missed by{' '}
                    <span className="font-bold text-signal">{fmtNum(calc.abs)}</span> — a{' '}
                    <span className="font-bold text-signal">{fmtPct(calc.pe)}</span> error, {calc.signed >= 0 ? 'above' : 'below'} the reference.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — observed vs true bars */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Observed vs True</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={`Bar chart comparing the observed value ${fmtNum(observedNum)} with the true value ${fmtNum(trueNum)}`}
                rows={[
                  { label: 'Observed', value: Number.isFinite(observedNum) ? observedNum : 0, formatted: fmtNum(observedNum), color: CHART_SIGNAL },
                  { label: 'True', value: Number.isFinite(trueNum) ? trueNum : 0, formatted: fmtNum(trueNum), color: CHART_INK },
                ]}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the closer the two bars, the smaller the gap your percent error quantifies.
            </p>
          </div>
        </div>
      }
    />
  );
}
