'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Landmark, TrendingUp, PiggyBank, Percent } from '@/components/shared/sprite-icons';
import { futureValueAnnuity } from '@/lib/finance-math';

/**
 * IRA Calculator — tax-advantaged vs taxable account growth.
 *
 *   IRA FV     = futureValueAnnuity(monthly, return, years, 12, initial)
 *   Taxable FV = futureValueAnnuity(monthly, return − taxDrag, years, 12, initial)
 *                (annual tax drag on gains reduces the compounding rate)
 *   Advantage  = IRA FV − Taxable FV
 *
 * Defaults: $5,000 initial, $400/mo, 7%, 25 years, 1% drag. 100% browser-based.
 */

function fmtUSD(n: number, decimals = 0): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: decimals, maximumFractionDigits: decimals,
  }).format(n);
}

function fmtPct(n: number, decimals = 1): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${n.toFixed(decimals)}%`;
}

interface Props { faqs: { q: string; a: string }[] }

export default function IraCalculatorClient({ faqs }: Props) {
  const [initial, setInitial] = useState(5000);
  const [monthly, setMonthly] = useState(400);
  const [returnPct, setReturnPct] = useState(7);
  const [years, setYears] = useState(25);
  const [taxDrag, setTaxDrag] = useState(1.0);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const y = Math.floor(years);
    if (!isFinite(y) || y < 1 || y > 60) return null;
    const ret = Math.max(0, returnPct);
    const netRet = Math.max(0, ret - Math.max(0, taxDrag));
    const advFv = futureValueAnnuity(Math.max(0, monthly), ret, y, 12, Math.max(0, initial));
    const taxableFv = futureValueAnnuity(Math.max(0, monthly), netRet, y, 12, Math.max(0, initial));
    const contributed = Math.max(0, initial) + Math.max(0, monthly) * 12 * y;
    return { advFv, taxableFv, advantage: advFv - taxableFv, contributed, netRet, y };
  }, [initial, monthly, returnPct, years, taxDrag]);

  const annualContrib = Math.max(0, monthly) * 12;
  const overLimit = annualContrib > 7000;

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="IRA Calculator"
      seoTitle="IRA Calculator"
      seoDescription="Project IRA balance growth from monthly contributions and compare it against a taxable account with annual tax drag."
      icon={Landmark}
      statusNote="100% on-device"
      tagline="Tax-deferred compounding versus a taxable account — quantify exactly what the annual tax drag costs over decades."
      features={[
        { icon: Landmark, title: 'Tax-Deferred Compounding', desc: 'The IRA compounds at the full return forever — $400/mo at 7% for 25 years reaches $352,656 with no annual tax leakage.' },
        { icon: Percent, title: 'Adjustable Tax Drag', desc: 'Model the taxable account at return minus drag: index funds around 0.5-1%, active funds up to 2%. The advantage updates instantly.' },
        { icon: TrendingUp, title: 'Tax-Deferred Advantage in Dollars', desc: 'The headline gap is stated as real money: $352,656 vs $299,522 is a $53,133 edge for the same contributions and risk.' },
        { icon: PiggyBank, title: '2025 Limit Awareness', desc: 'An informational card compares your planned annual contributions against the $7,000 IRA limit ($8,000 at 50+) and flags excesses.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: PiggyBank, title: '1. Enter Your Contributions', desc: 'Type the opening balance and monthly contribution you plan to save — both accounts get identical contributions.' },
        { icon: Percent, title: '2. Set Return + Tax Drag', desc: 'Enter the gross return and the annual tax drag your taxable holdings would suffer (1% is a sensible index-fund default).' },
        { icon: TrendingUp, title: '3. Read the Advantage', desc: 'Compare the IRA balance, taxable balance, and the dollar gap — then check the contribution-limit card before you overfund.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ic-initial" className={labelCls}>Initial Balance ($)</label>
                  <NumberInput id="ic-initial" type="number" inputMode="numeric" min={0} className="h-11 text-sm" value={initial || ''} onChange={(e) => setInitial(parseNum(e.target.value))} placeholder="5000" />
                </div>
                <div>
                  <label htmlFor="ic-monthly" className={labelCls}>Monthly Contribution ($)</label>
                  <NumberInput id="ic-monthly" type="number" inputMode="numeric" min={0} className="h-11 text-sm" value={monthly || ''} onChange={(e) => setMonthly(parseNum(e.target.value))} placeholder="400" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="ic-return" className={labelCls}>Annual Return (%)</label>
                  <NumberInput id="ic-return" type="number" inputMode="decimal" min={0} step="0.1" className="h-11 text-sm" value={returnPct || ''} onChange={(e) => setReturnPct(parseNum(e.target.value))} placeholder="7" />
                </div>
                <div>
                  <label htmlFor="ic-years" className={labelCls}>Years</label>
                  <NumberInput id="ic-years" type="number" inputMode="numeric" min={1} max={60} className="h-11 text-sm" value={years || ''} onChange={(e) => setYears(parseNum(e.target.value))} placeholder="25" />
                </div>
                <div>
                  <label htmlFor="ic-drag" className={labelCls}>Taxable Tax Drag (%)</label>
                  <NumberInput id="ic-drag" type="number" inputMode="decimal" min={0} step="0.1" className="h-11 text-sm" value={taxDrag || ''} onChange={(e) => setTaxDrag(parseNum(e.target.value))} placeholder="1.0" />
                </div>
              </div>

              {calc ? (
                <>
                  {/* Primary result */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Tax-Advantaged Balance at Retirement</div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none tabular-nums">{fmtUSD(calc.advFv)}</div>
                    <div className="text-[11px] text-muted-foreground mt-2">
                      versus {fmtUSD(calc.taxableFv)} in a taxable account at {fmtPct(calc.netRet)} net return
                    </div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Taxable Account FV</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.taxableFv)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Tax-Deferred Advantage</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.advantage)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Total Contributed</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.contributed)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Net Taxable Return</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtPct(calc.netRet)}</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Same <span className="font-bold text-foreground">{fmtUSD(monthly, 2)}/mo</span> at a{' '}
                    <span className="font-bold text-foreground">{fmtPct(returnPct)}</span> gross return: the IRA shields gains from annual
                    taxation and finishes at <span className="font-bold text-signal">{fmtUSD(calc.advFv)}</span> versus{' '}
                    <span className="font-bold text-foreground">{fmtUSD(calc.taxableFv)}</span> taxable — a{' '}
                    <span className="font-bold text-foreground">{fmtUSD(calc.advantage)}</span> tax-deferred advantage at {fmtPct(taxDrag)} drag.
                  </p>

                  {/* Contribution limit note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    <span className="font-bold text-foreground">2025 IRA contribution limit: $7,000</span> (plus a $1,000 catch-up at 50+
                    for a total of $8,000). Your plan saves <span className="font-bold text-signal">{fmtUSD(annualContrib)}/yr</span>
                    {overLimit
                      ? ' — over the base limit; excess contributions carry a 6% excise tax until corrected.'
                      : ' — inside the base limit, with headroom if you want to save more.'}
                  </p>
                </>
              ) : (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Enter a horizon of 1-60 years to project both accounts.</p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — IRA vs taxable bars */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {calc ? (
                <CompareBars
                  ariaLabel={`Tax-advantaged IRA ends at ${fmtUSD(calc.advFv)} versus ${fmtUSD(calc.taxableFv)} in a taxable account`}
                  rows={[
                    { label: 'IRA (Tax-Advantaged)', value: calc.advFv, formatted: fmtUSD(calc.advFv), color: CHART_SIGNAL },
                    { label: `Taxable Account (${fmtPct(calc.netRet)} Net)`, value: calc.taxableFv, formatted: fmtUSD(calc.taxableFv), color: CHART_PRIMARY },
                  ]}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter valid inputs to compare IRA growth against a taxable account.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — bars contrast the tax-sheltered IRA with a taxable account bleeding annual tax on gains.
            </p>
          </div>
        </div>
      }
    />
  );
}
