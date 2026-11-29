'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, DonutChart, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { ShoppingBag, DollarSign, Receipt, Percent } from '@/components/shared/sprite-icons';

/**
 * Commission Calculator — base salary + commission for a pay period.
 *   Flat : commission = sales × rate/100
 *   Tier : commission = max(0, sales − quota) × rate/100   (rate only above quota)
 *   Base salary is entered monthly and scaled ×1/×3/×12 to match the sales period.
 *   Total pay = scaled base + commission.
 */

type Period = 'monthly' | 'quarterly' | 'annual';

const PERIOD_MONTHS: Record<Period, number> = { monthly: 1, quarterly: 3, annual: 12 };
const PERIOD_LABEL: Record<Period, string> = { monthly: 'month', quarterly: 'quarter', annual: 'year' };

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function fmtPct(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${parseFloat(n.toFixed(1))}%`;
}

interface Props { faqs: { q: string; a: string }[] }

export default function CommissionCalculatorClient({ faqs }: Props) {
  const [sales, setSales] = useState<number>(50000);
  const [rate, setRate] = useState<number>(5);
  const [base, setBase] = useState<number>(2000);
  const [period, setPeriod] = useState<Period>('monthly');
  const [tierMode, setTierMode] = useState<boolean>(false);
  const [quota, setQuota] = useState<number>(30000);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const s = Math.max(0, sales);
    const r = Math.max(0, rate);
    const months = PERIOD_MONTHS[period];
    const baseForPeriod = Math.max(0, base) * months;
    const commission = tierMode
      ? Math.max(0, s - Math.max(0, quota)) * (r / 100)
      : s * (r / 100);
    const total = baseForPeriod + commission;
    const effective = s > 0 ? (commission / s) * 100 : NaN;
    return { s, r, months, baseForPeriod, commission, total, effective, valid: isFinite(sales) && isFinite(rate) && isFinite(base) };
  }, [sales, rate, base, period, tierMode, quota]);

  const share = calc.total > 0 ? (calc.commission / calc.total) * 100 : NaN;

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Commission Calculator"
      seoTitle="Commission Calculator"
      seoDescription="Commission plus base salary for any pay period, with an above-quota tier mode for threshold sales plans."
      icon={ShoppingBag}
      statusNote="100% on-device"
      tagline="Commission, base salary, and total pay for monthly, quarterly, or annual sales."
      features={[
        { icon: ShoppingBag, title: 'Any Pay Period', desc: 'Model monthly, quarterly, or annual sales with the base salary scaled to match — total pay always spans the same period as your sales figure.' },
        { icon: DollarSign, title: 'Base + Commission', desc: 'Fixed salary and variable commission shown separately and summed — see exactly how much of your pay is guaranteed versus earned on the deal sheet.' },
        { icon: Percent, title: 'Above-Quota Plans', desc: 'Toggle tier mode so the rate applies only to sales past your quota — the standard structure for accelerator and threshold commission plans.' },
        { icon: Receipt, title: 'Effective Rate Check', desc: 'See what percentage of total sales you actually pocket — a flat 5%, or a 2% effective rate once the quota carve-out is applied.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: ShoppingBag, title: '1. Enter Sales and Rate', desc: 'Type your sales for the period and your commission percentage.' },
        { icon: Receipt, title: '2. Add Salary and Period', desc: 'Enter your monthly base salary and pick the period the sales figure covers — monthly, quarterly, or annual.' },
        { icon: Percent, title: '3. Check the Split', desc: 'Read total pay and the base/commission split — and with tier mode on, pay on the over-quota slice only.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Sales */}
              <div>
                <label htmlFor="comm-sales" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Sales Amount ($) — this {PERIOD_LABEL[period]}</label>
                <NumberInput
                  id="comm-sales" type="number" inputMode="decimal" step="500" min={0}
                  value={sales || ''}
                  onChange={(e) => setSales(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="50000"
                />
              </div>

              {/* Rate + period */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="comm-rate" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Commission Rate (%)</label>
                  <NumberInput
                    id="comm-rate" type="number" inputMode="decimal" step="0.5" min={0}
                    value={rate || ''}
                    onChange={(e) => setRate(Math.max(0, parseNum(e.target.value)))}
                    className="h-11 text-sm"
                    placeholder="5"
                  />
                </div>
                <div>
                  <label htmlFor="comm-period" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Period</label>
                  <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
                    <SelectTrigger id="comm-period" className="h-11 w-full text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="quarterly">Quarterly</SelectItem>
                      <SelectItem value="annual">Annual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Base salary */}
              <div>
                <label htmlFor="comm-base" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Base Salary ($ per month)</label>
                <NumberInput
                  id="comm-base" type="number" inputMode="decimal" step="100" min={0}
                  value={base || ''}
                  onChange={(e) => setBase(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="2000"
                />
              </div>

              {/* Tier mode toggle */}
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5">Commission Structure</div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={!tierMode ? 'default' : 'secondary'}
                    className="h-9 text-xs font-semibold"
                    onClick={() => setTierMode(false)}
                  >Flat rate on all sales</Button>
                  <Button
                    type="button"
                    variant={tierMode ? 'default' : 'secondary'}
                    className="h-9 text-xs font-semibold"
                    onClick={() => setTierMode(true)}
                  >Above quota only</Button>
                </div>
              </div>

              {/* Quota (tier mode only) */}
              {tierMode && (
                <div>
                  <label htmlFor="comm-quota" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Quota ($ — rate applies above this)</label>
                  <NumberInput
                    id="comm-quota" type="number" inputMode="decimal" step="1000" min={0}
                    value={quota || ''}
                    onChange={(e) => setQuota(Math.max(0, parseNum(e.target.value)))}
                    className="h-11 text-sm"
                    placeholder="30000"
                  />
                </div>
              )}

              {/* Stat cards */}
              <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Pay ({PERIOD_LABEL[period]})</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.total)}</div>
                  <div className="text-[9px] text-muted-foreground/70">base + commission</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Commission</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.commission)}</div>
                  <div className="text-[9px] text-muted-foreground/70">{fmtPct(calc.effective)} of sales</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Base ({PERIOD_LABEL[period]})</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.baseForPeriod)}</div>
                  <div className="text-[9px] text-muted-foreground/70">{fmtUSD(base)}/mo × {calc.months}</div>
                </div>
              </div>

              {/* Summary note */}
              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                {tierMode ? (
                  calc.s > quota ? (
                    <>
                      Above-quota plan: <span className="font-bold text-foreground">{fmtUSD(calc.s - Math.max(0, quota))}</span> of sales sits past the{' '}
                      <span className="font-bold text-foreground">{fmtUSD(quota)}</span> quota, earning{' '}
                      <span className="font-bold text-signal">{fmtUSD(calc.commission)}</span> at {rate}% — an effective{' '}
                      <span className="font-bold text-signal">{fmtPct(calc.effective)}</span> on total sales, plus{' '}
                      <span className="font-bold text-foreground">{fmtUSD(calc.baseForPeriod)}</span> base for the {PERIOD_LABEL[period]}.
                    </>
                  ) : (
                    <>
                      Sales are at or below the <span className="font-bold text-foreground">{fmtUSD(quota)}</span> quota, so the {rate}% rate earns{' '}
                      <span className="font-bold text-signal">$0.00</span> commission — the plan pays on the amount above quota only. Base pay for the {PERIOD_LABEL[period]} is{' '}
                      <span className="font-bold text-foreground">{fmtUSD(calc.baseForPeriod)}</span>.
                    </>
                  )
                ) : (
                  <>
                    Flat plan: <span className="font-bold text-foreground">{fmtPct(calc.effective)}</span> of{' '}
                    <span className="font-bold text-foreground">{fmtUSD(calc.s)}</span> in {PERIOD_LABEL[period]}ly sales earns{' '}
                    <span className="font-bold text-signal">{fmtUSD(calc.commission)}</span> commission, plus{' '}
                    <span className="font-bold text-foreground">{fmtUSD(calc.baseForPeriod)}</span> base ({fmtUSD(base)}/mo × {calc.months}) —{' '}
                    <span className="font-bold text-signal">{fmtUSD(calc.total)}</span> total pay.
                  </>
                )}
              </p>
            </div>
          </div>

          {/* RIGHT — base vs commission donut */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Pay Split</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <DonutChart
                ariaLabel={`Donut chart: commission is ${fmtPct(share)} of total pay`}
                segments={[
                  { label: 'Base salary', value: Math.max(0, calc.baseForPeriod), formatted: fmtUSD(calc.baseForPeriod), color: CHART_INK },
                  { label: 'Commission', value: Math.max(0, calc.commission), formatted: fmtUSD(calc.commission), color: CHART_SIGNAL },
                ]}
                centerLabel="Commission"
                centerValue={fmtPct(share)}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the ring shows how much of this {PERIOD_LABEL[period]}&apos;s pay is guaranteed salary versus performance-based commission.
            </p>
          </div>
        </div>
      }
    />
  );
}
