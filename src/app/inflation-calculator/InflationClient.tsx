'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Activity, TrendingUp, Percent, CalendarDays } from '@/components/shared/sprite-icons';

/**
 * Inflation Calculator — two modes.
 *
 * Buying Power:  equivalent = amount × (1 + r)^(toYear − fromYear)
 *                lost %     = (1 − amount / equivalent) × 100
 *                yearsToDouble = ln2 / ln(1 + r)
 * Future Price:  future = price × (1 + r)^years
 * Rate is user-entered (US long-run average ≈ 3%; use BLS CPI for precision).
 */

function fmtUSD(n: number, digits = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
}

function fmtPct(n: number, digits = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${n.toFixed(digits)}%`;
}

interface Props { faqs: { q: string; a: string }[] }

export default function InflationClient({ faqs }: Props) {
  const [mode, setMode] = useState<string>('power');

  // Mode A — buying power across years
  const [amount, setAmount] = useState<number>(100);
  const [fromYear, setFromYear] = useState<number>(2000);
  const [toYear, setToYear] = useState<number>(2025);
  const [rateA, setRateA] = useState<number>(2.5);

  // Mode B — future price
  const [price, setPrice] = useState<number>(100);
  const [rateB, setRateB] = useState<number>(3);
  const [yearsB, setYearsB] = useState<number>(20);

  const calc = useMemo(() => {
    if (mode === 'power') {
      const span = toYear - fromYear;
      const r = rateA / 100;
      const ok = isFinite(amount) && amount > 0 && isFinite(span) && span >= 0 && isFinite(rateA) && 1 + r > 0;
      if (!ok) {
        return { ok: false as const, mode: 'power', span, equivalent: NaN, lostPct: NaN, doubleYears: NaN, totalInflPct: NaN };
      }
      const equivalent = amount * Math.pow(1 + r, span);
      const lostPct = (1 - amount / equivalent) * 100;
      const doubleYears = r > 0 ? Math.log(2) / Math.log(1 + r) : NaN;
      const totalInflPct = (Math.pow(1 + r, span) - 1) * 100;
      return { ok: true as const, mode: 'power', span, equivalent, lostPct, doubleYears, totalInflPct };
    }
    const r = rateB / 100;
    const ok = isFinite(price) && price > 0 && isFinite(yearsB) && yearsB >= 0 && isFinite(rateB) && 1 + r > 0;
    if (!ok) {
      return { ok: false as const, mode: 'price', span: yearsB, equivalent: NaN, lostPct: NaN, doubleYears: NaN, totalInflPct: NaN };
    }
    const future = price * Math.pow(1 + r, yearsB);
    const doubleYears = r > 0 ? Math.log(2) / Math.log(1 + r) : NaN;
    const totalInflPct = (Math.pow(1 + r, yearsB) - 1) * 100;
    return { ok: true as const, mode: 'price', span: yearsB, equivalent: future, lostPct: NaN, doubleYears, totalInflPct };
  }, [mode, amount, fromYear, toYear, rateA, price, rateB, yearsB]);

  const isPower = mode === 'power';
  const original = isPower ? amount : price;

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Inflation Calculator"
      seoTitle="Inflation Calculator"
      seoDescription="See what an amount from one year is worth in another, project future prices at any inflation rate, and find how long prices take to double."
      icon={Activity}
      statusNote="100% on-device"
      tagline="What inflation does to a dollar — across years or down the road."
      features={[
        { icon: CalendarDays, title: 'Year-to-Year Buying Power', desc: 'Pick any two years and a rate: $100 from 2000 compounds to $185.39 by 2025 at 2.5% — and the tool shows the 46.1% of purchasing power that vanished.' },
        { icon: TrendingUp, title: 'Future Price Projection', desc: 'Grow today\u2019s price forward — a $100 basket at 3% inflation becomes $180.61 after 20 years, useful for salary, tuition, or retirement budget targets.' },
        { icon: Percent, title: 'Years-to-Double Rule', desc: 'The exact ln(2)/ln(1+r) figure replaces the rough rule-of-70: at 2.5% inflation prices double in 28.1 years, not the 28.8 the shortcut suggests.' },
        { icon: Activity, title: 'Any Rate, Any Country', desc: 'You enter the inflation rate, so the same form handles US CPI averages, a hyperinflation decade, or a deflation scenario without country-specific hardcoding.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: CalendarDays, title: '1. Choose the Question', desc: 'Pick "Buying Power" to convert money between two years, or "Future Price" to project what something will cost.' },
        { icon: Percent, title: '2. Set the Rate', desc: 'Enter an average annual inflation rate — for US precision, derive one from BLS CPI data for your exact years.' },
        { icon: TrendingUp, title: '3. Read the Compounding', desc: 'Compare the original against the inflated value, and use years-to-double to sense how quickly the rate snowballs.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div>
                <label htmlFor="infl-mode" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Mode
                </label>
                <Select value={mode} onValueChange={(v) => setMode(v)}>
                  <SelectTrigger id="infl-mode" className="h-11 w-full text-sm" aria-label="Inflation mode">
                    <SelectValue placeholder="Select mode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="power">Buying Power (across years)</SelectItem>
                    <SelectItem value="price">Future Price</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {isPower ? (
                <>
                  <div>
                    <label htmlFor="infl-amount" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                      Amount ($)
                    </label>
                    <NumberInput
                      id="infl-amount"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step={10}
                      value={amount || ''}
                      onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                      className="h-11 text-sm"
                      placeholder="100"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="infl-from" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                        From Year
                      </label>
                      <NumberInput
                        id="infl-from"
                        type="number"
                        inputMode="numeric"
                        min={1900}
                        max={2100}
                        step={1}
                        value={fromYear || ''}
                        onChange={(e) => setFromYear(Math.floor(parseFloat(e.target.value) || 0))}
                        className="h-11 text-sm"
                        placeholder="2000"
                      />
                    </div>
                    <div>
                      <label htmlFor="infl-to" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                        To Year
                      </label>
                      <NumberInput
                        id="infl-to"
                        type="number"
                        inputMode="numeric"
                        min={1900}
                        max={2100}
                        step={1}
                        value={toYear || ''}
                        onChange={(e) => setToYear(Math.floor(parseFloat(e.target.value) || 0))}
                        className="h-11 text-sm"
                        placeholder="2025"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="infl-rate-a" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                      Avg Inflation Rate (% / year)
                    </label>
                    <NumberInput
                      id="infl-rate-a"
                      type="number"
                      inputMode="decimal"
                      step={0.1}
                      value={rateA || ''}
                      onChange={(e) => setRateA(parseFloat(e.target.value) || 0)}
                      className="h-11 text-sm"
                      placeholder="2.5"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label htmlFor="infl-price" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                      Current Price ($)
                    </label>
                    <NumberInput
                      id="infl-price"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step={5}
                      value={price || ''}
                      onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                      className="h-11 text-sm"
                      placeholder="100"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="infl-rate-b" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                        Inflation Rate (% / year)
                      </label>
                      <NumberInput
                        id="infl-rate-b"
                        type="number"
                        inputMode="decimal"
                        step={0.1}
                        value={rateB || ''}
                        onChange={(e) => setRateB(parseFloat(e.target.value) || 0)}
                        className="h-11 text-sm"
                        placeholder="3"
                      />
                    </div>
                    <div>
                      <label htmlFor="infl-years-b" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                        Years
                      </label>
                      <NumberInput
                        id="infl-years-b"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1}
                        value={yearsB || ''}
                        onChange={(e) => setYearsB(Math.max(0, Math.floor(parseFloat(e.target.value) || 0)))}
                        className="h-11 text-sm"
                        placeholder="20"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-2.5 border-t border-border pt-4">
                {!calc.ok ? (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-500" role="status">
                    {isPower
                      ? 'Enter a positive amount, a "to year" not earlier than the "from year", and a rate above −100%.'
                      : 'Enter a positive price, a rate above −100%, and a non-negative number of years.'}
                  </div>
                ) : (
                  <>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">
                        {isPower ? `Equivalent Value in ${toYear}` : `Projected Price in ${yearsB} Years`}
                      </div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.equivalent)}</div>
                      <div className="text-[9px] text-muted-foreground/70">
                        {fmtUSD(original)} compounded {calc.span} year{calc.span === 1 ? '' : 's'} at {fmtPct(isPower ? rateA : rateB, 1)}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      {isPower && (
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Purchasing Power Lost</div>
                          <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtPct(calc.lostPct)}</div>
                          <div className="text-[9px] text-muted-foreground/70">erased by inflation</div>
                        </div>
                      )}
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Inflation</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtPct(calc.totalInflPct)}</div>
                        <div className="text-[9px] text-muted-foreground/70">over {calc.span} years</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Years to Double</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{isFinite(calc.doubleYears) ? calc.doubleYears.toFixed(1) : '—'}</div>
                        <div className="text-[9px] text-muted-foreground/70">ln(2) / ln(1 + r)</div>
                      </div>
                    </div>

                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      {isPower ? (
                        <>
                          <span className="font-bold text-foreground">{fmtUSD(amount)}</span> from {fromYear} carries the spending power of{' '}
                          <span className="font-bold text-signal">{fmtUSD(calc.equivalent)}</span> in {toYear} — money that waits {calc.span} years loses{' '}
                          <span className="font-bold text-foreground">{fmtPct(calc.lostPct)}</span> of what it can buy.
                        </>
                      ) : (
                        <>
                          A <span className="font-bold text-foreground">{fmtUSD(price)}</span> basket today costs{' '}
                          <span className="font-bold text-signal">{fmtUSD(calc.equivalent)}</span> after {yearsB} years at {fmtPct(rateB, 1)} — prices double
                          every {isFinite(calc.doubleYears) ? calc.doubleYears.toFixed(1) : '—'} years at that pace.
                        </>
                      )}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={isPower
                  ? `Bar chart comparing ${fmtUSD(amount)} from ${fromYear} with its equivalent ${fmtUSD(calc.equivalent)} in ${toYear}`
                  : `Bar chart comparing the current price ${fmtUSD(price)} with its projected price ${fmtUSD(calc.equivalent)}`}
                rows={[
                  { label: isPower ? `Original (${fromYear})` : 'Current Price', value: original, formatted: fmtUSD(original), color: CHART_INK },
                  { label: isPower ? `Equivalent (${toYear})` : `In ${yearsB} Years`, value: calc.equivalent, formatted: fmtUSD(calc.equivalent), color: CHART_SIGNAL },
                ]}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the gap between the two bars is pure compounding: {fmtPct(isPower ? rateA : rateB, 1)} per year for {calc.span} years.
            </p>
          </div>
        </div>
      }
    />
  );
}
