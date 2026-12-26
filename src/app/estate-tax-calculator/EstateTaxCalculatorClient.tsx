'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { FileText, Scale, Landmark, Receipt } from '@/components/shared/sprite-icons';

/**
 * Estate Tax Calculator — federal estate tax (top-rate model).
 *
 *   taxableEstate    = gross − (debts + charitable + funeral/admin + state taxes)
 *   taxableTransfers = max(0, taxableEstate − exemption)
 *   federalTax       = 40% × taxableTransfers          (top bracket ceiling)
 *   effectiveRate    = federalTax ÷ gross × 100
 * Exemption defaults to $13,990,000 (2025 federal exclusion) and is editable.
 */

interface Props { faqs: { q: string; a: string }[] }

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

function fmtPct(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${n.toFixed(2)}%`;
}

const LABEL_CLS = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

export default function EstateTaxCalculatorClient({ faqs }: Props) {
  const [gross, setGross] = useState<number>(8500000);
  const [debts, setDebts] = useState<number>(200000);
  const [charitable, setCharitable] = useState<number>(300000);
  const [funeral, setFuneral] = useState<number>(25000);
  const [stateTaxes, setStateTaxes] = useState<number>(0);
  const [exemption, setExemption] = useState<number>(13990000);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const G = Math.max(0, gross);
  const EX = Math.max(0, exemption);

  const calc = useMemo(() => {
    const totalDeductions = Math.max(0, debts) + Math.max(0, charitable) + Math.max(0, funeral) + Math.max(0, stateTaxes);
    const taxableEstate = Math.max(0, G - totalDeductions);
    const aboveExemption = Math.max(0, taxableEstate - EX);
    const tax = aboveExemption * 0.4;
    const effRate = G > 0 ? (tax / G) * 100 : 0;
    const underExemption = taxableEstate <= EX;
    return { totalDeductions, taxableEstate, aboveExemption, tax, effRate, underExemption };
  }, [G, debts, charitable, funeral, stateTaxes, EX]);

  const rows = [
    { label: 'Gross estate', value: G, formatted: fmtUSD(G), color: CHART_INK },
    { label: '2025 exemption', value: EX, formatted: fmtUSD(EX), color: CHART_PRIMARY },
    { label: 'Above exemption', value: calc.aboveExemption, formatted: fmtUSD(calc.aboveExemption), color: CHART_SIGNAL },
  ];

  const deductionFields: Array<{ id: string; label: string; value: number; set: (v: number) => void }> = [
    { id: 'et-debts', label: 'Debts ($)', value: debts, set: setDebts },
    { id: 'et-charitable', label: 'Charitable Bequests ($)', value: charitable, set: setCharitable },
    { id: 'et-funeral', label: 'Funeral & Admin ($)', value: funeral, set: setFuneral },
    { id: 'et-state', label: 'State Taxes Paid ($)', value: stateTaxes, set: setStateTaxes },
  ];

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Estate Tax Calculator"
      seoTitle="Estate Tax Calculator"
      seoDescription="Federal estate tax on your estate: deductions, exemption headroom, and 40% top-rate exposure."
      icon={FileText}
      statusNote="100% on-device"
      tagline="Will the IRS take 40% of what your heirs inherit?"
      features={[
        { icon: Landmark, title: '2025 Exemption, Editable', desc: 'Ships with the $13.99M federal exclusion prefilled and editable — model 2024\u2019s $13.61M, a future lower exemption, or a married couple\u2019s ported double shelter.' },
        { icon: Receipt, title: 'All Four Deduction Boxes', desc: 'Debts, charitable bequests, funeral and admin costs, and state taxes paid — the deductions allowed on Form 706 before the exemption even comes into play.' },
        { icon: Scale, title: 'Top-Rate Ceiling Estimate', desc: 'Applies the conservative 40% top bracket to everything above the exemption — the FAQ explains the real 18–40% graduation makes this an upper bound, never an underestimate.' },
        { icon: FileText, title: 'Exemption Headroom View', desc: 'A three-bar chart stacks the gross estate against the exemption and the exposed excess, so you can see at a glance how much planning room remains.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: FileText, title: '1. Value the Gross Estate', desc: 'Enter the fair-market value of everything the estate holds at date of death — property, accounts, business interests, life insurance owned by the decedent.' },
        { icon: Receipt, title: '2. Subtract Deductions', desc: 'Fill in debts, charitable gifts, funeral and admin costs, and any state taxes paid — defaults model a $8.5M estate with $525,000 of deductions.' },
        { icon: Landmark, title: '3. Check the Exemption', desc: 'Confirm the federal exemption (2025: $13,990,000) and read the taxable transfers above it, the 40% top-rate estimate, and the effective rate on the whole estate.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Gross estate */}
              <div>
                <label htmlFor="et-gross" className={LABEL_CLS}>Gross Estate ($)</label>
                <NumberInput
                  id="et-gross"
                  type="number" inputMode="decimal" step="10000" min={0}
                  value={gross || ''}
                  onChange={(e) => setGross(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="8500000"
                />
              </div>

              {/* Deductions */}
              <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-foreground">Deductions</span>
                  <span className="font-mono text-[12px] font-bold tabular-nums text-foreground">{fmtUSD(calc.totalDeductions)}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {deductionFields.map((f) => (
                    <div key={f.id}>
                      <label htmlFor={f.id} className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground block">{f.label}</label>
                      <NumberInput
                        id={f.id}
                        type="number" inputMode="decimal" step="5000" min={0}
                        value={f.value || ''}
                        onChange={(e) => f.set(parseNum(e.target.value))}
                        className="h-10 text-sm"
                        placeholder="0"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Exemption */}
              <div>
                <label htmlFor="et-exemption" className={LABEL_CLS}>2025 Federal Exemption — Editable ($)</label>
                <NumberInput
                  id="et-exemption"
                  type="number" inputMode="decimal" step="10000" min={0}
                  value={exemption || ''}
                  onChange={(e) => setExemption(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="13990000"
                />
                <p className="mt-1 text-[10px] text-muted-foreground/70">Married couples can port a deceased spouse&rsquo;s unused exemption — enter the combined shelter here.</p>
              </div>

              {/* Stat cards */}
              <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Taxable Estate</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.taxableEstate)}</div>
                  <div className="text-[9px] text-muted-foreground/70">gross minus {fmtUSD(calc.totalDeductions)} deductions</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Above Exemption</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.aboveExemption)}</div>
                  <div className="text-[9px] text-muted-foreground/70">{calc.underExemption ? 'fully sheltered' : 'exposed to tax'}</div>
                </div>
                <div className="rounded-lg border border-signal/50 bg-signal/5 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Estimated Federal Tax</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.tax)}</div>
                  <div className="text-[9px] text-muted-foreground/70">40% top-rate ceiling</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Effective Rate</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtPct(calc.effRate)}</div>
                  <div className="text-[9px] text-muted-foreground/70">of the gross estate</div>
                </div>
              </div>

              {/* Summary note */}
              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                {calc.underExemption ? (
                  <>After <span className="font-bold text-foreground">{fmtUSD(calc.totalDeductions)}</span> of deductions, the taxable estate of{' '}
                  <span className="font-bold text-foreground">{fmtUSD(calc.taxableEstate)}</span> sits{' '}
                  <span className="font-bold text-signal">{fmtUSD(EX - calc.taxableEstate)}</span> under the {fmtUSD(EX)} exemption — no federal estate tax is due, and{' '}
                  <span className="font-bold text-foreground">100% passes to your heirs</span> under this model.</>
                ) : (
                  <>After deductions, <span className="font-bold text-foreground">{fmtUSD(calc.aboveExemption)}</span> of the estate sits above the exemption and faces the{' '}
                  <span className="font-bold text-signal">40% top rate</span> — roughly <span className="font-bold text-signal">{fmtUSD(calc.tax)}</span> federal tax, an effective{' '}
                  <span className="font-bold text-foreground">{fmtPct(calc.effRate)}</span> of the gross estate. Actual brackets (18–40%) would charge less.</>
                )}
              </p>

              {/* State tax note card */}
              <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                <span className="font-bold text-foreground">State taxes are not included.</span> About a dozen states levy separate estate or inheritance taxes with much lower exemptions (some under $2M) — those apply even when no federal tax is due.
              </div>
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars ariaLabel="Horizontal bar chart comparing the gross estate, the federal exemption, and the taxable amount above the exemption" rows={rows} />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — when the ink bar stays shorter than the exemption bar, the estate is fully sheltered and the exposed excess is zero.
            </p>
          </div>
        </div>
      }
    />
  );
}
