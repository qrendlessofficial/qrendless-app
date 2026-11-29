'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Input } from '@/components/ui/input';
import { CompareBars, ChartLabel, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { TrendingUp, TrendingDown, DollarSign, Calendar, Calculator } from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * ROI Calculator — return on investment + annualized (CAGR).
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * ROI (%) = ((finalValue − initialInvestment) / initialInvestment) × 100
 * Net Profit ($) = finalValue − initialInvestment
 * Annualized ROI / CAGR (%) = ((finalValue / initialInvestment)^(1/years) − 1) × 100
 *
 * Edge cases guarded:
 *   - initialInvestment = 0 → ROI undefined (returns 0)
 *   - finalValue = 0 → ROI = -100% (total loss)
 *   - years = 0 → annualized undefined (returns 0)
 */

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function fmtPct(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '0.00%';
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(2)}%`;
}

const parseNum = (s: string): number => {
  if (s === '') return 0;
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
};

const HOW_IT_WORKS = [
  { icon: TrendingUp, title: '1. Enter Investment', desc: 'Type your initial investment amount and the total return you received.' },
  { icon: Calculator, title: '2. See ROI %', desc: 'The calculator computes your return on investment as a percentage.' },
  { icon: Calendar, title: '3. Add Time Period', desc: 'Enter the investment period to see annualized ROI for fair comparisons.' },
];

export default function RoiCalculatorClient() {
  const [initial, setInitial] = useState<number>(10000);
  const [finalValue, setFinalValue] = useState<number>(18500);
  const [years, setYears] = useState<number>(5);

  const calc = useMemo(() => {
    const inv = Math.max(0, initial);
    const fv = Math.max(0, finalValue);
    const yrs = Math.max(0, years);

    const netProfit = fv - inv;
    const roi = inv > 0 ? ((fv - inv) / inv) * 100 : 0;
    // Annualized ROI (CAGR) — only meaningful when fv>0, inv>0, yrs>0
    const ratio = inv > 0 ? fv / inv : 0;
    const annualized =
      ratio > 0 && yrs > 0
        ? (Math.pow(ratio, 1 / yrs) - 1) * 100
        : 0;

    const isGain = netProfit > 0;
    const isLoss = netProfit < 0;
    const isFlat = netProfit === 0;

    // Multiplication factor (e.g. "1.85×")
    const factor = inv > 0 ? fv / inv : 0;

    return {
      netProfit, roi, annualized, isGain, isLoss, isFlat, factor,
      inv, fv, yrs,
    };
  }, [initial, finalValue, years]);

  return (
    <GeneratorToolShell toolFirst={true} bareTool={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/roi-calculator.webp"
          alt="Free online ROI calculator showing return on investment percentage, net profit, and annualized gains"
        />
      }
      title="ROI Calculator"
      seoTitle="ROI Calculator"
      seoDescription="Calculate return on investment (ROI), net profit, and annualized ROI (CAGR). Enter initial investment, final value, and investment duration in years. See if your investment gained or lost value."
      icon={TrendingUp}
      statusNote="100% on-device"
      tagline="Return on investment and annualized gain from cost and profit."
      inlineNav={<ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/roi-calculator/" family="Calculators" />}
      features={[
        { icon: TrendingUp, title: 'ROI %', desc: 'Total return on investment as a percentage: ((final − initial) / initial) × 100. Quickly see whether an investment gained or lost money.' },
        { icon: DollarSign, title: 'Net Profit', desc: 'The absolute dollar gain or loss: finalValue − initialInvestment. Positive = green gain, negative = red loss, displayed in plain currency.' },
        { icon: Calendar, title: 'Annualized ROI (CAGR)', desc: 'Compound annual growth rate: ((final / initial)^(1/years) − 1) × 100. Lets you compare investments held for different lengths of time on equal footing.' },
        { icon: TrendingDown, title: 'Result Interpretation', desc: 'Color-coded verdict — green "Gain" for positive ROI, red "Loss" for negative ROI — plus the total multiplication factor (e.g. 1.85× your money).' },
      ]}
      faqs={[
        { q: 'What is ROI?', a: 'Return on Investment (ROI) measures the profitability of an investment as a percentage of its cost. Formula: ROI = ((finalValue − initialInvestment) / initialInvestment) × 100. A positive ROI means a gain; a negative ROI means a loss.' },
        { q: 'What is annualized ROI (CAGR)?', a: 'Compound Annual Growth Rate (CAGR) is the annualized ROI — the constant annual rate that would grow your initial investment to the final value over the holding period. Formula: CAGR = ((finalValue / initialInvestment)^(1/years) − 1) × 100. It lets you compare a 3-year investment to a 10-year investment on equal footing.' },
        { q: 'How is the multiplication factor calculated?', a: 'It is simply finalValue / initialInvestment. A factor of 2.0 means you doubled your money (a 100% ROI). A factor of 0.5 means you lost half (a -50% ROI). The factor and the ROI percentage tell the same story in different units.' },
        { q: 'Why use annualized ROI instead of just ROI?', a: 'Total ROI does not account for time. A 50% ROI in 1 year is excellent, but a 50% ROI over 20 years is poor (~2% per year). Annualized ROI normalizes for time so you can compare investments held for different durations on an apples-to-apples basis.' },
        { q: 'Is my financial information private?', a: 'Yes. All calculations run entirely in your browser using JavaScript. Your investment amounts never leave your device — no signup, no server, no tracking.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + live results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
          {/* Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Initial Investment ($)</label>
              <div className="relative">
                <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  type="number" inputMode="decimal" min={0} step="0.01"
                  value={initial || ''}
                  onChange={(e) => setInitial(parseNum(e.target.value))}
                  className="pl-8"
                  placeholder="10000"
                />
              </div>
            </div>
            <div>
              <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Final Value ($)</label>
              <div className="relative">
                <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  type="number" inputMode="decimal" min={0} step="0.01"
                  value={finalValue || ''}
                  onChange={(e) => setFinalValue(parseNum(e.target.value))}
                  className="pl-8"
                  placeholder="18500"
                />
              </div>
            </div>
          </div>

          {/* Duration */}
          <div>
            <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Investment Duration (years)</label>
            <div className="relative">
              <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                type="number" inputMode="decimal" min={0} step="0.1"
                value={years || ''}
                onChange={(e) => setYears(parseNum(e.target.value))}
                className="pl-8"
                placeholder="5"
              />
            </div>
          </div>

          {/* Live stat mini-cards */}
          <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
            <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total ROI</div>
                <div className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
                  calc.isGain
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                    : calc.isLoss
                      ? 'bg-red-500/20 text-red-700 dark:text-red-400'
                      : 'bg-muted text-muted-foreground'
                }`}>
                  {calc.isGain && <TrendingUp className="h-2.5 w-2.5" />}
                  {calc.isLoss && <TrendingDown className="h-2.5 w-2.5" />}
                  {calc.isGain ? 'Gain' : calc.isLoss ? 'Loss' : 'Break-even'}
                </div>
              </div>
              <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold tabular-nums ${
                calc.isGain
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : calc.isLoss
                    ? 'text-red-700 dark:text-red-400'
                    : 'text-foreground'
              }`}>
                {fmtPct(calc.roi)}
              </div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
              <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Net Profit</div>
              <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold tabular-nums ${
                calc.isGain
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : calc.isLoss
                    ? 'text-red-700 dark:text-red-400'
                    : 'text-foreground'
              }`}>
                {calc.netProfit >= 0 ? '+' : ''}{fmtUSD(calc.netProfit)}
              </div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
              <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Annualized ROI (CAGR)</div>
              <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold tabular-nums ${
                calc.isGain
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : calc.isLoss
                    ? 'text-red-700 dark:text-red-400'
                    : 'text-foreground'
              }`}>
                {fmtPct(calc.annualized)}
              </div>
              <div className="text-[9px] text-muted-foreground mt-0.5">per year compounded</div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
              <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Multiplication Factor</div>
              <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.factor.toFixed(2)}×</div>
              <div className="text-[9px] text-muted-foreground mt-0.5">final / initial</div>
            </div>
          </div>

          {/* Note — interpretation */}
          <p className={`rounded-lg border px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground ${
            calc.isGain
              ? 'border-emerald-500/30 bg-emerald-500/5'
              : calc.isLoss
                ? 'border-red-500/30 bg-red-500/5'
                : 'border-border/40 bg-muted/30'
          }`}>
            <span className="font-bold text-foreground">
              {calc.isGain && 'Profitable investment — you gained money.'}
              {calc.isLoss && 'Unprofitable investment — you lost money.'}
              {calc.isFlat && 'Break-even — no gain, no loss.'}
            </span>{' '}
            {calc.isGain && (
              <>
                Your investment grew by <span className="font-bold text-foreground">{fmtUSD(calc.netProfit)}</span> over {calc.yrs} year{calc.yrs === 1 ? '' : 's'} — a total ROI of <span className="font-bold text-signal">{fmtPct(calc.roi)}</span> ({fmtPct(calc.annualized)} per year compounded).
              </>
            )}
            {calc.isLoss && (
              <>
                Your investment lost <span className="font-bold text-foreground">{fmtUSD(Math.abs(calc.netProfit))}</span> over {calc.yrs} year{calc.yrs === 1 ? '' : 's'} — a total ROI of <span className="font-bold text-signal">{fmtPct(calc.roi)}</span> ({fmtPct(calc.annualized)} per year compounded).
              </>
            )}
            {calc.isFlat && (
              <>
                Your investment returned exactly the same amount you put in ({fmtUSD(calc.inv)}) over {calc.yrs} year{calc.yrs === 1 ? '' : 's'}.
              </>
            )}
          </p>
              </div>
            </div>

            {/* RIGHT — live comparison bars */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Breakdown</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <CompareBars
                  ariaLabel={`Bar comparison: ${fmtUSD(calc.inv)} invested versus ${fmtUSD(calc.fv)} final value`}
                  rows={[
                    { label: 'Total Invested', value: calc.inv, formatted: fmtUSD(calc.inv), color: CHART_INK },
                    { label: 'Final Value', value: calc.fv, formatted: fmtUSD(calc.fv), color: CHART_SIGNAL },
                  ]}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — net profit{' '}
                <span className="font-bold text-foreground">{calc.netProfit >= 0 ? '+' : ''}{fmtUSD(calc.netProfit)}</span>{' '}
                is the gap between the bars ({fmtPct(calc.roi)} ROI).
              </p>
            </div>
          </div>

          {/* Formulas used — full width */}
          <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-2">Formulas Used</div>
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3.5 text-[11px] text-muted-foreground leading-relaxed font-mono">
              <div>ROI % = ((final − initial) / initial) × 100</div>
              <div>Net Profit = final − initial</div>
              <div>Annualized ROI = ((final / initial)^(1/years) − 1) × 100</div>
              <div>Factor = final / initial</div>
            </div>
          </div>
        </div>
      }
    howItWorks={HOW_IT_WORKS}
          />
  );
}
