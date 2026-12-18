'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel, DonutChart, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Car, Receipt, Percent, CalendarDays } from '@/components/shared/sprite-icons';

/**
 * Auto Lease Calculator — standard dealer lease worksheet.
 *
 * residualValue = MSRP × residual%/100
 * netCap        = capCost − down
 * depreciation  = (netCap − residualValue) / termMonths
 * rentCharge    = (netCap + residualValue) × moneyFactor
 * basePayment   = depreciation + rentCharge
 * monthly       = basePayment × (1 + tax%)
 * dueAtSigning  = down + firstMonthly + acquisitionFee
 * totalLeaseCost = monthly × term + acquisitionFee + down
 * APR equivalent = moneyFactor × 2400
 */

interface Props { faqs: { q: string; a: string }[] }

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

const HOW_IT_WORKS = [
  { icon: Receipt, title: '1. Enter the Deal Sheet', desc: 'Type the MSRP, the agreed cap cost, your down (cap cost reduction), and the residual percentage the bank set — 50–60% of MSRP is typical on 36 months.' },
  { icon: Percent, title: '2. Check the Money Factor', desc: 'Enter the quoted money factor and read the APR-equivalent (×2,400). A 0.0025 factor is a 6.0% APR — anything far above market rates deserves pushback.' },
  { icon: CalendarDays, title: '3. Look Past the Monthly', desc: 'The payment is only part of it — review due at signing (down + first payment + acq fee) and the total lease cost before signing anything.' },
];

export default function AutoLeaseCalculatorClient({ faqs }: Props) {
  const [msrp, setMsrp] = useState<number>(38000);
  const [capCost, setCapCost] = useState<number>(36500);
  const [down, setDown] = useState<number>(3000);
  const [residualPct, setResidualPct] = useState<number>(58);
  const [moneyFactor, setMoneyFactor] = useState<number>(0.0025);
  const [termMonths, setTermMonths] = useState<number>(36);
  const [acqFee, setAcqFee] = useState<number>(650);
  const [taxPct, setTaxPct] = useState<number>(6);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const m = Math.max(0, msrp);
    const cap = Math.max(0, capCost);
    const d = Math.max(0, down);
    const residPct = Math.max(0, residualPct);
    const mf = Math.max(0, moneyFactor);
    const term = Math.max(0, Math.round(termMonths || 0));
    const fee = Math.max(0, acqFee);
    const tax = Math.max(0, taxPct);

    const residualValue = m * (residPct / 100);
    const netCap = cap - d;
    const depreciation = (netCap - residualValue) / term;
    const rentCharge = (netCap + residualValue) * mf;
    // A down payment large enough to prepay the whole lease would produce a
    // negative "monthly payment" — no lessor pays the customer monthly, so
    // treat that deal sheet as invalid instead of showing a fake number.
    const valid = term > 0 && cap > 0 && depreciation + rentCharge >= 0;

    if (!valid) {
      return { valid, residualValue, netCap, depreciation: NaN, rentCharge: NaN, basePayment: 0, monthly: 0, dueAtSigning: NaN, totalCost: NaN, taxPart: 0, aprEquiv: mf * 2400, term };
    }

    const basePayment = depreciation + rentCharge;
    const monthly = basePayment * (1 + tax / 100);
    const taxPart = monthly - basePayment;
    const dueAtSigning = d + monthly + fee;
    const totalCost = monthly * term + fee + d;
    return { valid, residualValue, netCap, depreciation, rentCharge, basePayment, monthly, dueAtSigning, totalCost, taxPart, aprEquiv: mf * 2400, term };
  }, [msrp, capCost, down, residualPct, moneyFactor, termMonths, acqFee, taxPct]);

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Auto Lease Calculator"
      seoTitle="Auto Lease Calculator"
      seoDescription="Free auto lease calculator. Enter MSRP, cap cost, down, residual %, money factor (with live APR-equivalent), term, acquisition fee and tax to get the monthly payment, due at signing and total lease cost."
      icon={Car}
      statusNote="100% on-device"
      tagline="The real lease payment, due at signing, and where every monthly dollar goes."
      features={[
        { icon: Car, title: 'Full Dealer Worksheet', desc: 'Implements the standard lease formula: depreciation on the net cap cost plus the rent charge on (net cap + residual) × money factor — the same math dealers hide behind the "monthly number".' },
        { icon: Percent, title: 'Money Factor → APR Live', desc: 'The APR-equivalent (money factor × 2,400) is shown as you type, so a 0.0025 factor instantly reads as 6.0% — the fastest way to spot a padded rate at the desk.' },
        { icon: Receipt, title: 'Due at Signing, No Surprises', desc: 'Down payment + first monthly payment + acquisition fee totaled up front — the amount that actually leaves your account before you drive off.' },
        { icon: CalendarDays, title: 'Where Each Dollar Goes', desc: 'A live donut splits every monthly payment into depreciation, rent charge and tax — on the defaults, roughly $318 depreciation, $139 rent and $27 tax per month.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">MSRP ($)</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="500" min={0}
                    value={msrp || ''}
                    onChange={(e) => setMsrp(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="38000"
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Agreed Cap Cost ($)</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="250" min={0}
                    value={capCost || ''}
                    onChange={(e) => setCapCost(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="36500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Cap Cost Reduction / Down ($)</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="250" min={0}
                    value={down || ''}
                    onChange={(e) => setDown(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="3000"
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Residual Value (% of MSRP)</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="1" min={0}
                    value={residualPct || ''}
                    onChange={(e) => setResidualPct(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="58"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Money Factor</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="0.0001" min={0}
                    value={moneyFactor || ''}
                    onChange={(e) => setMoneyFactor(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="0.0025"
                  />
                  <p className="mt-1 text-[10px] text-muted-foreground/70">≈ <span className="font-semibold text-foreground">{isFinite(calc.aprEquiv) ? `${calc.aprEquiv.toFixed(2)}%` : '—'}</span> APR equivalent (×2,400)</p>
                </div>
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Term (Months)</label>
                  <NumberInput
                    type="number" inputMode="numeric" step="6" min={0}
                    value={termMonths || ''}
                    onChange={(e) => setTermMonths(Math.max(0, Math.round(parseNum(e.target.value))))}
                    className="h-11 text-sm"
                    placeholder="36"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Acquisition Fee ($)</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="50" min={0}
                    value={acqFee || ''}
                    onChange={(e) => setAcqFee(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="650"
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Sales Tax (%)</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="0.5" min={0}
                    value={taxPct || ''}
                    onChange={(e) => setTaxPct(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="6"
                  />
                </div>
              </div>

              {/* Invalid state */}
              {!calc.valid && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[12px] font-semibold leading-relaxed text-red-500">
                    Enter a cap cost above zero, a term of at least one month, and a down payment that does not overpay the lease to compute the payment.
                  </p>
                </div>
              )}

              {/* Live stat cards */}
              {calc.valid && (
                <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Monthly Payment</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.monthly)}</div>
                    <div className="text-[9px] text-muted-foreground/70">incl. tax, {calc.term} months</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Base Payment</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.basePayment)}</div>
                    <div className="text-[9px] text-muted-foreground/70">before sales tax</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Due at Signing</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.dueAtSigning)}</div>
                    <div className="text-[9px] text-muted-foreground/70">down + first + acq fee</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Lease Cost</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalCost)}</div>
                    <div className="text-[9px] text-muted-foreground/70">payments + fees + down</div>
                  </div>
                </div>
              )}

              {/* Summary note */}
              {calc.valid && (
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  Residual <span className="font-bold text-foreground">{fmtUSD(calc.residualValue)}</span> on {fmtUSD(msrp)} MSRP — every {fmtUSD(calc.monthly)} payment is <span className="font-bold text-foreground">{fmtUSD(calc.depreciation)}</span> depreciation + <span className="font-bold text-foreground">{fmtUSD(calc.rentCharge)}</span> rent charge + {fmtUSD(calc.taxPart)} tax, at a {calc.aprEquiv.toFixed(2)}% APR-equivalent rate.
                </p>
              )}
            </div>
          </div>

          {/* RIGHT — live donut graph */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <DonutChart
                ariaLabel="Donut chart of where each monthly lease dollar goes: depreciation, rent charge and tax"
                segments={[
                  { label: 'Depreciation', value: isFinite(calc.depreciation) ? Math.max(0, calc.depreciation) : 0, formatted: fmtUSD(calc.depreciation), color: CHART_INK },
                  { label: 'Rent Charge', value: isFinite(calc.rentCharge) ? Math.max(0, calc.rentCharge) : 0, formatted: fmtUSD(calc.rentCharge), color: CHART_SIGNAL },
                  { label: 'Tax', value: Math.max(0, calc.taxPart), formatted: fmtUSD(calc.taxPart), color: CHART_PRIMARY },
                ]}
                centerLabel="Monthly"
                centerValue={fmtUSD(calc.monthly)}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the ring splits one monthly payment into the car\u2019s depreciation, the lessor\u2019s rent charge, and sales tax.
            </p>
          </div>
        </div>
      }
    />
  );
}
