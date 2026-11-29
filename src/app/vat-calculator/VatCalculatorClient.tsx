'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, DonutChart, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Stamp, Receipt, Percent, Scale } from '@/components/shared/sprite-icons';

/**
 * VAT Calculator — add or remove value-added tax.
 *   Add:    gross = net × (1 + r);  VAT = gross − net
 *   Remove: net = gross ÷ (1 + r);  VAT = gross − net
 * where r = rate / 100. Removing divides (never subtracts) because the rate
 * applies to the net price, not the gross.
 */

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

const QUICK_RATES = [5, 7, 10, 12, 15, 20, 21, 23, 25];

interface Props { faqs: { q: string; a: string }[] }

export default function VatCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<'add' | 'remove'>('add');
  const [amount, setAmount] = useState<number>(100);
  const [rate, setRate] = useState<number>(20);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const r = rate / 100;
    if (!isFinite(amount) || !isFinite(rate) || r < 0) {
      return { net: NaN, vat: NaN, gross: NaN, valid: false };
    }
    if (mode === 'add') {
      const net = amount;
      const gross = net * (1 + r);
      return { net, vat: gross - net, gross, valid: true };
    }
    const gross = amount;
    const net = gross / (1 + r);
    return { net, vat: gross - net, gross, valid: true };
  }, [mode, amount, rate]);

  const fmtPct = (n: number): string =>
    isFinite(n) ? `${parseFloat(n.toFixed(1))}%` : '—';
  const vatShare = calc.gross > 0 ? (calc.vat / calc.gross) * 100 : NaN;

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="VAT Calculator"
      seoTitle="VAT Calculator"
      seoDescription="Add VAT to a net price or extract VAT from a gross price with net, VAT, and gross amounts updating live."
      icon={Stamp}
      statusNote="100% on-device"
      tagline="Add VAT to a net price or strip it out of a tax-inclusive gross price."
      features={[
        { icon: Stamp, title: 'Both Directions', desc: 'Switch between adding VAT to a net price and extracting VAT from a gross price — the form relabels itself so the figure you already have is always the one it asks for.' },
        { icon: Receipt, title: 'One-Tap Rate Presets', desc: 'Nine common VAT rates — 5, 7, 10, 12, 15, 20, 21, 23 and 25% — as instant buttons, plus a custom field for any rate your jurisdiction charges.' },
        { icon: Scale, title: 'Net, VAT, Gross at a Glance', desc: 'Three live cards show the net price, the exact VAT portion, and the gross total — computed to the cent and never drifting from the formula.' },
        { icon: Percent, title: 'See the Tax Share', desc: 'A live donut splits the gross price into net value and tax, so you can see what fraction of a shelf price is actually VAT — 20% of the net is only 16.7% of the gross.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Receipt, title: '1. Pick a Direction', desc: 'Choose Add VAT if you have a net price, or Remove VAT if you are working back from a tax-inclusive total.' },
        { icon: Percent, title: '2. Enter Amount and Rate', desc: 'Type the price and the VAT rate, or tap a preset button for a standard rate like 20% or 21%.' },
        { icon: Stamp, title: '3. Read the Breakdown', desc: 'Net, VAT, and gross update instantly — copy them straight into an invoice, a VAT return, or a margin check.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Mode */}
              <div>
                <label htmlFor="vat-mode" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Direction</label>
                <Select value={mode} onValueChange={(v) => setMode(v === 'remove' ? 'remove' : 'add')}>
                  <SelectTrigger id="vat-mode" className="h-11 w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="add">Add VAT — net price to gross</SelectItem>
                    <SelectItem value="remove">Remove VAT — gross price to net</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Amount */}
              <div>
                <label htmlFor="vat-amount" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  {mode === 'add' ? 'Net Price ($)' : 'Gross Price ($)'}
                </label>
                <NumberInput
                  id="vat-amount" type="number" inputMode="decimal" step="0.01" min={0}
                  value={amount || ''}
                  onChange={(e) => setAmount(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder={mode === 'add' ? '100.00' : '120.00'}
                />
              </div>

              {/* Rate */}
              <div>
                <label htmlFor="vat-rate" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">VAT Rate (%)</label>
                <NumberInput
                  id="vat-rate" type="number" inputMode="decimal" step="0.1" min={0}
                  value={rate || ''}
                  onChange={(e) => setRate(Math.max(0, parseNum(e.target.value)))}
                  className="h-11 text-sm"
                  placeholder="20"
                />
              </div>

              {/* Quick rate presets */}
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5">Quick Rates</div>
                <div className="grid grid-cols-5 gap-2">
                  {QUICK_RATES.map((p) => (
                    <Button
                      key={p} type="button"
                      variant={rate === p ? 'default' : 'secondary'}
                      className="h-9 text-xs font-semibold"
                      onClick={() => setRate(p)}
                    >{p}%</Button>
                  ))}
                </div>
              </div>

              {/* Live stat cards */}
              <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Net</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.net)}</div>
                  <div className="text-[9px] text-muted-foreground/70">before tax</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">VAT</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.vat)}</div>
                  <div className="text-[9px] text-muted-foreground/70">{rate}% of net</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Gross</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.gross)}</div>
                  <div className="text-[9px] text-muted-foreground/70">what is paid</div>
                </div>
              </div>

              {/* Summary note */}
              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                {mode === 'add' ? (
                  <>
                    A net price of <span className="font-bold text-foreground">{fmtUSD(calc.net)}</span> at{' '}
                    <span className="font-bold text-foreground">{rate}%</span> VAT gives a gross price of{' '}
                    <span className="font-bold text-signal">{fmtUSD(calc.gross)}</span> — the VAT is{' '}
                    <span className="font-bold text-signal">{fmtPct(vatShare)}</span> of what the customer pays, not {rate}%.
                  </>
                ) : (
                  <>
                    A gross price of <span className="font-bold text-foreground">{fmtUSD(calc.gross)}</span> at{' '}
                    <span className="font-bold text-foreground">{rate}%</span> VAT works back to{' '}
                    <span className="font-bold text-signal">{fmtUSD(calc.net)}</span> net — VAT was{' '}
                    <span className="font-bold text-signal">{fmtUSD(calc.vat)}</span>, which is{' '}
                    <span className="font-bold text-signal">{fmtPct(vatShare)}</span> of the total.
                  </>
                )}
              </p>
            </div>
          </div>

          {/* RIGHT — live donut */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <DonutChart
                ariaLabel={`Donut chart: VAT is ${fmtPct(vatShare)} of the gross price`}
                segments={[
                  { label: 'Net', value: Math.max(0, calc.net), formatted: fmtUSD(calc.net), color: CHART_INK },
                  { label: 'VAT', value: Math.max(0, calc.vat), formatted: fmtUSD(calc.vat), color: CHART_SIGNAL },
                ]}
                centerLabel="VAT share"
                centerValue={fmtPct(vatShare)}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the ring splits every dollar of the gross price between the net value and the tax inside it.
            </p>
          </div>
        </div>
      }
    />
  );
}
