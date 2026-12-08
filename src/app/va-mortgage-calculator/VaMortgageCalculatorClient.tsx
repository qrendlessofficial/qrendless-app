'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DonutChart, ChartLabel, CHART_INK, CHART_SIGNAL, CHART_MUTED } from '@/components/shared/ToolCharts';
import { Shield, Landmark, Receipt, Percent } from '@/components/shared/sprite-icons';
import { amortizationPayment } from '@/lib/finance-math';

/**
 * VA Mortgage Calculator — VA loan payment with the funding fee financed.
 *
 * baseLoan = price × (1 − downPct/100)
 * feePct   = IRRRL → 0.5%
 *            first use     → down <5%: 2.15 | 5–9.99%: 1.5 | ≥10%: 1.25
 *            subsequent use→ down <5%: 3.3  | 5–9.99%: 1.5 | ≥10%: 1.25
 * loan     = baseLoan × (1 + feePct/100)   (funding fee financed, no PMI)
 * PI       = amortizationPayment(loan, rate, months)
 */

type UseType = 'first' | 'subsequent' | 'irrrl';

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function parseNum(s: string): number {
  if (s === '') return 0;
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

function fundingFeePct(useType: UseType, downPct: number): number {
  if (useType === 'irrrl') return 0.5;
  const dp = Math.max(0, downPct);
  if (dp >= 10) return 1.25;
  if (dp >= 5) return 1.5;
  return useType === 'first' ? 2.15 : 3.3;
}

interface Props { faqs: { q: string; a: string }[] }

export default function VaMortgageCalculatorClient({ faqs }: Props) {
  const [price, setPrice] = useState<number>(350000);
  const [downPct, setDownPct] = useState<number>(0);
  const [ratePct, setRatePct] = useState<number>(6.0);
  const [years, setYears] = useState<number>(30);
  const [useType, setUseType] = useState<UseType>('first');
  const [taxPct, setTaxPct] = useState<number>(1.1);
  const [insYr, setInsYr] = useState<number>(1200);

  const calc = useMemo(() => {
    const P = Math.max(0, price);
    const dp = Math.max(0, downPct);
    const months = Math.max(1, Math.round(Math.max(0, years) * 12));
    const valid = P > 0 && years > 0 && ratePct >= 0 && dp < 100;

    const feePct = fundingFeePct(useType, dp);
    const downAmt = P * (dp / 100);
    const baseLoan = P * (1 - dp / 100);
    const feeAmt = baseLoan * (feePct / 100);
    const loan = baseLoan + feeAmt;
    const PI = valid && loan > 0 ? amortizationPayment(loan, ratePct, months) : NaN;
    const taxM = P * (Math.max(0, taxPct) / 100) / 12;
    const insM = Math.max(0, insYr) / 12;
    const total = PI + taxM + insM;
    const ok = isFinite(PI) && PI > 0;

    return { valid, ok, feePct, downAmt, baseLoan, feeAmt, loan, PI, taxM, insM, total };
  }, [price, downPct, ratePct, years, useType, taxPct, insYr]);

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';
  const donutOk = calc.ok && isFinite(calc.total) && calc.total > 0;

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="VA Mortgage Calculator"
      seoTitle="VA Mortgage Calculator"
      seoDescription="Model a VA loan: financing rate plus the VA funding fee for first use, subsequent use, or IRRRL, with the fee added to the loan amount and no monthly PMI."
      icon={Shield}
      statusNote="100% on-device"
      tagline="VA payment with the funding fee financed — and no monthly PMI."
      features={[
        { icon: Shield, title: 'Funding Fee Tiers Built In', desc: 'Pick first use, subsequent use, or IRRRL and the tool applies the correct rate automatically — 2.15% or 3.3% at 0% down, 1.5% at 5–9.99% down, 1.25% at 10%+ down, 0.5% for IRRRL.' },
        { icon: Landmark, title: 'No PMI, Ever', desc: 'The VA guaranty replaces mortgage insurance at any down payment — the monthly split contains only principal, interest, taxes, and insurance, exactly like a lender\'s VA quote.' },
        { icon: Receipt, title: 'Financed Fee Math', desc: 'The funding fee is added to the loan balance and amortized, the way almost all VA borrowers take it — see the fee in dollars and its effect on principal and interest.' },
        { icon: Percent, title: 'Down-Payment Brackets Live', desc: 'Move the down payment field and watch the fee rate step down at the 5% and 10% brackets — instant feedback on whether 5% down saves real money.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Landmark, title: '1. Enter Price and Down Payment', desc: 'Type the purchase price and your down payment percent — 0% is allowed on VA loans and is the most common choice.' },
        { icon: Shield, title: '2. Choose Your Use Type', desc: 'Select first use, subsequent use, or IRRRL — the funding fee rate updates automatically; exempt veterans can set it to zero cost by noting their waiver.' },
        { icon: Receipt, title: '3. Read the Payment', desc: 'See the funding fee dollars, total loan with the fee financed, and the full monthly payment with taxes and insurance.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + live results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="va-price">Home Price ($)</label>
                    <NumberInput id="va-price" type="number" inputMode="decimal" step="5000" min={0}
                      value={price || ''}
                      onChange={(e) => setPrice(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="350000" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="va-down">Down Payment (%)</label>
                    <NumberInput id="va-down" type="number" inputMode="decimal" step="0.5" min={0}
                      value={downPct || ''}
                      onChange={(e) => setDownPct(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="0" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="va-rate">Rate (% / yr)</label>
                    <NumberInput id="va-rate" type="number" inputMode="decimal" step="0.05" min={0}
                      value={ratePct || ''}
                      onChange={(e) => setRatePct(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="6.0" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="va-years">Term (Years)</label>
                    <NumberInput id="va-years" type="number" inputMode="numeric" step="1" min={1}
                      value={years || ''}
                      onChange={(e) => setYears(Math.max(0, parseNum(e.target.value)))}
                      className="h-11 text-sm" placeholder="30" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="va-use">Use Type</label>
                    <Select value={useType} onValueChange={(v) => setUseType(v as UseType)}>
                      <SelectTrigger id="va-use" className="h-11 text-sm" aria-label="VA loan use type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="first">First use</SelectItem>
                        <SelectItem value="subsequent">Subsequent use</SelectItem>
                        <SelectItem value="irrrl">IRRRL refinance</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="va-tax">Property Tax (% / yr)</label>
                    <NumberInput id="va-tax" type="number" inputMode="decimal" step="0.05" min={0}
                      value={taxPct || ''}
                      onChange={(e) => setTaxPct(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="1.1" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="va-ins">Home Insurance ($ / yr)</label>
                    <NumberInput id="va-ins" type="number" inputMode="decimal" step="100" min={0}
                      value={insYr || ''}
                      onChange={(e) => setInsYr(Math.max(0, parseNum(e.target.value)))}
                      className="h-11 text-sm" placeholder="1200" />
                  </div>
                </div>

                {/* Loan breakdown stats */}
                <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Funding Fee Rate</div>
                    <div className="mt-0.5 break-all text-[13px] sm:text-[15px] font-bold text-foreground tabular-nums">{calc.feePct}%</div>
                    <div className="text-[9px] text-muted-foreground/70">
                      {useType === 'irrrl' ? 'IRRRL flat rate' : downPct >= 10 ? '10%+ down bracket' : downPct >= 5 ? '5–9.99% down bracket' : useType === 'first' ? 'first use, <5% down' : 'subsequent use, <5% down'}
                    </div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Funding Fee $</div>
                    <div className="mt-0.5 break-all text-[13px] sm:text-[15px] font-bold text-foreground tabular-nums">{fmtUSD(calc.feeAmt)}</div>
                    <div className="text-[9px] text-muted-foreground/70">financed into loan</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Loan</div>
                    <div className="mt-0.5 break-all text-[13px] sm:text-[15px] font-bold text-foreground tabular-nums">{fmtUSD(calc.loan)}</div>
                    <div className="text-[9px] text-muted-foreground/70">base + fee</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Monthly Payment (All-In)</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.total)}</div>
                    <div className="text-[9px] text-muted-foreground/70">PI + tax + insurance</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Principal & Interest</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.PI)}</div>
                    <div className="text-[9px] text-muted-foreground/70">no monthly PMI on VA loans</div>
                  </div>
                </div>

                {!calc.valid && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] text-red-500">
                    Invalid input: the price must be greater than 0, the term at least 1 year, and the down payment below 100%.
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT — live donut */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Monthly Payment Split</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <DonutChart
                  ariaLabel={donutOk
                    ? `Donut chart: VA monthly payment split between principal and interest ${fmtUSD(calc.PI)}, tax ${fmtUSD(calc.taxM)}, and insurance ${fmtUSD(calc.insM)}`
                    : 'Donut chart of the monthly VA payment'}
                  segments={[
                    { label: 'Principal & Interest', value: donutOk ? calc.PI : 0, formatted: fmtUSD(calc.PI), color: CHART_SIGNAL },
                    { label: 'Property Tax', value: donutOk ? calc.taxM : 0, formatted: fmtUSD(calc.taxM), color: CHART_INK },
                    { label: 'Insurance', value: donutOk ? calc.insM : 0, formatted: fmtUSD(calc.insM), color: CHART_MUTED },
                  ]}
                  centerLabel="All-in / mo"
                  centerValue={fmtUSD(calc.total)}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — there is no PMI segment by design: the VA guaranty covers the lender, so only the one-time funding fee applies.
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
