'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DonutChart, ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED } from '@/components/shared/ToolCharts';
import { Landmark, Shield, Receipt, Percent } from '@/components/shared/sprite-icons';
import { amortizationPayment } from '@/lib/finance-math';

/**
 * FHA Loan Calculator — full monthly payment with FHA mortgage insurance.
 *
 * baseLoan   = price × (1 − downPct/100)
 * loan       = baseLoan × (1 + ufmipPct/100)          (1.75% UFMIP financed)
 * PI         = amortizationPayment(loan, rate, months)
 * MIP/month  = baseLoan × annualMipPct / 100 / 12     (annual MIP on base loan)
 * tax/month  = price × taxPct / 100 / 12
 * ins/month  = insurance$/yr ÷ 12
 */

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

interface Props { faqs: { q: string; a: string }[] }

export default function FhaLoanCalculatorClient({ faqs }: Props) {
  const [price, setPrice] = useState<number>(350000);
  const [downPct, setDownPct] = useState<number>(3.5);
  const [ratePct, setRatePct] = useState<number>(6.25);
  const [years, setYears] = useState<number>(30);
  const [ufmipPct, setUfmipPct] = useState<number>(1.75);
  const [mipRatePct, setMipRatePct] = useState<number>(0.55);
  const [taxPct, setTaxPct] = useState<number>(1.1);
  const [insYr, setInsYr] = useState<number>(1200);

  const calc = useMemo(() => {
    const P = Math.max(0, price);
    const dp = Math.max(0, downPct);
    const months = Math.max(1, Math.round(Math.max(0, years) * 12));
    const valid = P > 0 && years > 0 && ratePct >= 0 && dp < 100;
    const belowMinDown = valid && dp < 3.5;

    const downAmt = P * (dp / 100);
    const baseLoan = P * (1 - dp / 100);
    const ufmipAmt = baseLoan * (Math.max(0, ufmipPct) / 100);
    const loan = baseLoan + ufmipAmt;
    const PI = valid && loan > 0 ? amortizationPayment(loan, ratePct, months) : NaN;
    const mipM = baseLoan * (Math.max(0, mipRatePct) / 100) / 12;
    const taxM = P * (Math.max(0, taxPct) / 100) / 12;
    const insM = Math.max(0, insYr) / 12;
    const total = PI + mipM + taxM + insM;
    const ok = isFinite(PI) && PI > 0;

    return {
      valid, ok, belowMinDown, downAmt, baseLoan, ufmipAmt, loan,
      PI, mipM, taxM, insM, total, mipRatePct,
    };
  }, [price, downPct, ratePct, years, ufmipPct, mipRatePct, taxPct, insYr]);

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';
  const donutOk = calc.ok && isFinite(calc.total) && calc.total > 0;

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="FHA Loan Calculator"
      seoTitle="FHA Loan Calculator"
      seoDescription="Model an FHA purchase: base loan from price and down payment, financed 1.75% upfront MIP, monthly MIP tier, property tax, insurance, and the all-in payment."
      icon={Landmark}
      statusNote="100% on-device"
      tagline="The real FHA payment — financed UFMIP and monthly MIP included."
      features={[
        { icon: Landmark, title: 'Financed Upfront MIP', desc: 'Adds the 1.75% upfront premium to the loan balance automatically — on a $350,000 home with 3.5% down that is $5,910.63 financed, raising the payment exactly like a lender computes it.' },
        { icon: Shield, title: 'Annual MIP Tiers', desc: 'Switch between the 0.35%, 0.55%, and 0.75% annual MIP tiers to match your term and LTV — the monthly premium is charged on the base loan, not the UFMIP-inflated balance.' },
        { icon: Receipt, title: 'True Monthly Payment', desc: 'Principal and interest plus monthly MIP, property tax, and homeowners insurance in one number — what actually leaves your bank account each month.' },
        { icon: Percent, title: 'Loan Breakdown Stats', desc: 'Base loan, down payment dollars, financed UFMIP, total loan amount, and each monthly component shown separately so nothing is hidden inside a blended figure.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Shield, title: '1. Set Price and Down Payment', desc: 'Enter the purchase price and down payment percent — 3.5% is the FHA minimum for 580+ credit; the tool warns below that.' },
        { icon: Percent, title: '2. Pick Your MIP Tier', desc: 'Choose the annual MIP rate (default 0.55% for most 30-year loans) and confirm the 1.75% upfront premium you are financing.' },
        { icon: Receipt, title: '3. Read the Full Payment', desc: 'See the base loan, financed UFMIP, and each monthly line item — PI, MIP, tax, and insurance — summed into one payment.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + live results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="fha-price">Home Price ($)</label>
                    <NumberInput id="fha-price" type="number" inputMode="decimal" step="5000" min={0}
                      value={price || ''}
                      onChange={(e) => setPrice(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="350000" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="fha-down">Down Payment (%)</label>
                    <NumberInput id="fha-down" type="number" inputMode="decimal" step="0.5" min={0}
                      value={downPct || ''}
                      onChange={(e) => setDownPct(parseNum(e.target.value))}
                      className={`h-11 text-sm ${calc.belowMinDown ? 'border-red-500/60' : ''}`}
                      placeholder="3.5" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="fha-rate">Rate (% / yr)</label>
                    <NumberInput id="fha-rate" type="number" inputMode="decimal" step="0.05" min={0}
                      value={ratePct || ''}
                      onChange={(e) => setRatePct(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="6.25" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="fha-years">Term (Years)</label>
                    <NumberInput id="fha-years" type="number" inputMode="numeric" step="1" min={1}
                      value={years || ''}
                      onChange={(e) => setYears(Math.max(0, parseNum(e.target.value)))}
                      className="h-11 text-sm" placeholder="30" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="fha-ufmip">Upfront MIP (%)</label>
                    <NumberInput id="fha-ufmip" type="number" inputMode="decimal" step="0.05" min={0}
                      value={ufmipPct || ''}
                      onChange={(e) => setUfmipPct(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="1.75" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="fha-mip">Annual MIP Rate</label>
                    <Select value={String(mipRatePct)} onValueChange={(v) => setMipRatePct(parseFloat(v))}>
                      <SelectTrigger id="fha-mip" className="h-11 text-sm" aria-label="Annual MIP rate">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0.35">0.35% — ≤15-year loans</SelectItem>
                        <SelectItem value="0.55">0.55% — most 30-year loans</SelectItem>
                        <SelectItem value="0.75">0.75% — certain cash-out refis</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="fha-tax">Property Tax (% / yr)</label>
                    <NumberInput id="fha-tax" type="number" inputMode="decimal" step="0.05" min={0}
                      value={taxPct || ''}
                      onChange={(e) => setTaxPct(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="1.1" />
                  </div>
                </div>
                <div>
                  <label className={labelCls} htmlFor="fha-ins">Home Insurance ($ / yr)</label>
                  <NumberInput id="fha-ins" type="number" inputMode="decimal" step="100" min={0}
                    value={insYr || ''}
                    onChange={(e) => setInsYr(Math.max(0, parseNum(e.target.value)))}
                    className="h-11 text-sm" placeholder="1200" />
                </div>

                {/* Loan breakdown stats */}
                <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Base Loan</div>
                    <div className="mt-0.5 break-all text-[13px] sm:text-[15px] font-bold text-foreground tabular-nums">{fmtUSD(calc.baseLoan)}</div>
                    <div className="text-[9px] text-muted-foreground/70">price − {downPct}% down</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Upfront MIP</div>
                    <div className="mt-0.5 break-all text-[13px] sm:text-[15px] font-bold text-foreground tabular-nums">{fmtUSD(calc.ufmipAmt)}</div>
                    <div className="text-[9px] text-muted-foreground/70">{ufmipPct}% financed</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Loan</div>
                    <div className="mt-0.5 break-all text-[13px] sm:text-[15px] font-bold text-foreground tabular-nums">{fmtUSD(calc.loan)}</div>
                    <div className="text-[9px] text-muted-foreground/70">base + UFMIP</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Monthly Payment (All-In)</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.total)}</div>
                    <div className="text-[9px] text-muted-foreground/70">PI + MIP + tax + insurance</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">PI + MIP</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.PI)} / {fmtUSD(calc.mipM)}</div>
                    <div className="text-[9px] text-muted-foreground/70">tax {fmtUSD(calc.taxM)}, ins {fmtUSD(calc.insM)}</div>
                  </div>
                </div>

                {calc.belowMinDown && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] text-red-500">
                    FHA requires a minimum 3.5% down payment with a 580+ credit score (10% below 580). Your {downPct}% entry does not qualify — the numbers above assume a lender would still price it, but confirm program rules.
                  </div>
                )}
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
                    ? `Donut chart: monthly payment split between principal and interest ${fmtUSD(calc.PI)}, MIP ${fmtUSD(calc.mipM)}, tax ${fmtUSD(calc.taxM)}, and insurance ${fmtUSD(calc.insM)}`
                    : 'Donut chart of the monthly FHA payment'}
                  segments={[
                    { label: 'Principal & Interest', value: donutOk ? calc.PI : 0, formatted: fmtUSD(calc.PI), color: CHART_SIGNAL },
                    { label: 'Monthly MIP', value: donutOk ? calc.mipM : 0, formatted: fmtUSD(calc.mipM), color: CHART_PRIMARY },
                    { label: 'Property Tax', value: donutOk ? calc.taxM : 0, formatted: fmtUSD(calc.taxM), color: CHART_INK },
                    { label: 'Insurance', value: donutOk ? calc.insM : 0, formatted: fmtUSD(calc.insM), color: CHART_MUTED },
                  ]}
                  centerLabel="All-in / mo"
                  centerValue={fmtUSD(calc.total)}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — MIP is FHA mortgage insurance on top of the payment, not part of the amortized loan payment itself.
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
