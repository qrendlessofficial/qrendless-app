'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED } from '@/components/shared/ToolCharts';
import { fmtMoney } from '@/lib/finance-math';
import { Archive, CalendarDays, Percent, TrendingUp } from '@/components/shared/sprite-icons';

/**
 * CD Calculator — certificate of deposit maturity, renewals, early withdrawal.
 *
 * APY mode:  maturity = D × (1 + apy/100)^(months/12)        (yield already effective)
 * APR mode:  maturity = D × (1 + apr/100/m)^(m·months/12)  (nominal, m compounds/yr — m periods per year × months/12 years)
 * Renewal:   balance rolled over k identical terms → D × growth^k
 * Penalty:   interest × (penaltyMonths / termMonths)         (months-of-interest rule)
 *
 * 100% browser-based — no server, no storage.
 */

interface Props { faqs: { q: string; a: string }[] }

const COMPOUND_OPTIONS = [
  { value: '365', label: 'Daily (365×/yr)', m: 365 },
  { value: '12', label: 'Monthly (12×/yr)', m: 12 },
  { value: '4', label: 'Quarterly (4×/yr)', m: 4 },
  { value: '1', label: 'Annually (1×/yr)', m: 1 },
];

export default function CdCalculatorClient({ faqs }: Props) {
  const [deposit, setDeposit] = useState<number>(25000);
  const [rateMode, setRateMode] = useState<string>('apy');
  const [rate, setRate] = useState<number>(4.35);
  const [termMonths, setTermMonths] = useState<number>(12);
  const [compounding, setCompounding] = useState<string>('12');
  const [penaltyMonths, setPenaltyMonths] = useState<number>(3);

  const parse = (s: string): number => {
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const result = useMemo(() => {
    const D = deposit;
    const months = Math.floor(termMonths);
    const ratePct = rate;
    const opt = COMPOUND_OPTIONS.find((o) => o.value === compounding) ?? COMPOUND_OPTIONS[1];
    if (!(D > 0) || ratePct < 0 || months <= 0 || months > 1200 || !isFinite(D + ratePct + months)) return null;

    const growth =
      rateMode === 'apy'
        ? Math.pow(1 + ratePct / 100, months / 12)
        : Math.pow(1 + ratePct / 100 / opt.m, (opt.m * months) / 12);

    const maturity = D * growth;
    const interest = maturity - D;

    // Renewal projection: roll the balance over 3 identical consecutive terms.
    const renewals: { term: number; start: number; end: number; interest: number }[] = [];
    let bal = D;
    for (let k = 1; k <= 3; k++) {
      const start = bal;
      bal *= growth;
      renewals.push({ term: k, start, end: bal, interest: bal - start });
    }

    // Early withdrawal: penalty = term interest × (penaltyMonths / termMonths)
    const pm = Math.max(0, penaltyMonths);
    const penalty = interest * (pm / months);

    return { D, months, maturity, interest, renewals, penalty, rateMode, compLabel: opt.label, effectiveAprNote: rateMode === 'apy' ? 'APY compounds itself — no frequency needed' : `APR compounded ${opt.label.toLowerCase()}` };
  }, [deposit, rateMode, rate, termMonths, compounding, penaltyMonths]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="CD Calculator"
      seoTitle="CD Calculator"
      seoDescription="Certificate of deposit maturity value from APY or APR, three renewal terms rolled at the same rate, and an early-withdrawal penalty in months of interest."
      icon={Archive}
      statusNote="100% on-device"
      tagline="What a CD matures to, what three renewals build, and what an early exit costs."
      features={[
        { icon: Archive, title: 'APY or APR Input', desc: 'Enter the yield exactly as advertised. APY compounds directly over months/12; APR compounds at your chosen frequency — the two conventions can differ by real dollars on the same quote.' },
        { icon: CalendarDays, title: 'Any Term Length', desc: 'Terms in months (1 to 1200): 6-month specials, 12-month classics, 5-year ladders. The growth factor adapts to the exact term, not a rounded year count.' },
        { icon: TrendingUp, title: 'Three-Term Renewal Plan', desc: 'A table rolls the matured balance into three consecutive identical terms — $25,000 at 4.35% APY reaches $28,406.48 after three 12-month renewals, $3,406.48 of it pure rollover interest.' },
        { icon: Percent, title: 'Early-Withdrawal Pricing', desc: 'Penalty = interest × (penalty months ÷ term months). Set your bank\u2019s rule (commonly 3-12 months) and see the exact cost of breaking the CD before maturity.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Archive, title: '1. Enter Deposit and Rate', desc: 'Type the amount you would lock up, choose APY or APR, and enter the advertised percentage.' },
        { icon: CalendarDays, title: '2. Set the Term', desc: 'Give the term in months; for APR quotes also pick the compounding frequency from the disclosure.' },
        { icon: TrendingUp, title: '3. Read Maturity and Penalties', desc: 'See maturity value, interest earned, the 3-term rollover projection, and the early-withdrawal penalty for your chosen months-of-interest rule.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label htmlFor="cd-deposit" className={labelCls}>Deposit ($)</label>
                  <NumberInput id="cd-deposit" type="number" inputMode="decimal" min={0} step="500" value={deposit || ''} onChange={(e) => setDeposit(parse(e.target.value))} className={inputCls} placeholder="25000" />
                </div>
                <div>
                  <label htmlFor="cd-mode" className={labelCls}>Rate Mode</label>
                  <Select value={rateMode} onValueChange={setRateMode}>
                    <SelectTrigger id="cd-mode" aria-label="Rate mode" className="w-full h-11 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="apy">APY (effective yield)</SelectItem>
                      <SelectItem value="apr">APR (nominal rate)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label htmlFor="cd-rate" className={labelCls}>Rate (%)</label>
                  <NumberInput id="cd-rate" type="number" inputMode="decimal" min={0} step="0.05" value={rate || ''} onChange={(e) => setRate(parse(e.target.value))} className={inputCls} placeholder="4.35" />
                </div>
                <div>
                  <label htmlFor="cd-term" className={labelCls}>Term (months)</label>
                  <NumberInput id="cd-term" type="number" inputMode="numeric" min={1} step="1" value={termMonths || ''} onChange={(e) => setTermMonths(parse(e.target.value))} className={inputCls} placeholder="12" />
                </div>
                <div>
                  <label htmlFor="cd-penalty" className={labelCls}>Penalty (months of interest)</label>
                  <NumberInput id="cd-penalty" type="number" inputMode="numeric" min={0} step="1" value={penaltyMonths || ''} onChange={(e) => setPenaltyMonths(parse(e.target.value))} className={inputCls} placeholder="3" />
                </div>
                {rateMode === 'apr' && (
                  <div className="col-span-2">
                    <label htmlFor="cd-comp" className={labelCls}>APR Compounding</label>
                    <Select value={compounding} onValueChange={setCompounding}>
                      <SelectTrigger id="cd-comp" aria-label="APR compounding frequency" className="w-full h-11 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {COMPOUND_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              {/* Invalid state */}
              {!result && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Enter a positive deposit and a term of at least one month.</p>
                </div>
              )}

              {/* Results */}
              {result && (
                <>
                  {/* Stat cards */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Maturity Value</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtMoney(result.maturity)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{result.months} mo · {result.effectiveAprNote}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Interest Earned</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMoney(result.interest)}</div>
                      <div className="text-[9px] text-muted-foreground/70">one term</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Early Penalty</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMoney(result.penalty)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{penaltyMonths} of {result.months} mo</div>
                    </div>
                  </div>

                  {/* Renewal table */}
                  <div className="max-h-96 overflow-y-auto custom-scrollbar rounded-lg border border-border/60">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Renewal Term</TableHead>
                          <TableHead className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground text-right">Start Balance</TableHead>
                          <TableHead className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground text-right">Interest</TableHead>
                          <TableHead className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground text-right">End Balance</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {result.renewals.map((r) => (
                          <TableRow key={r.term}>
                            <TableCell className="py-2 text-xs font-semibold text-foreground">Term {r.term}</TableCell>
                            <TableCell className="py-2 text-xs tabular-nums text-right text-muted-foreground">{fmtMoney(r.start)}</TableCell>
                            <TableCell className="py-2 text-xs tabular-nums text-right text-muted-foreground">{fmtMoney(r.interest)}</TableCell>
                            <TableCell className="py-2 text-xs font-bold tabular-nums text-right text-foreground">{fmtMoney(r.end)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    <span className="font-bold text-foreground">{fmtMoney(result.D)}</span> matures at{' '}
                    <span className="font-bold text-signal">{fmtMoney(result.maturity)}</span>; breaking it early costs{' '}
                    <span className="font-bold text-foreground">{fmtMoney(result.penalty)}</span>, while holding three renewals ends at{' '}
                    <span className="font-bold text-foreground">{fmtMoney(result.renewals[2].end)}</span>.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {result ? (
                <CompareBars
                  ariaLabel={`Deposit ${result.D.toFixed(0)} dollars, one-term maturity ${result.maturity.toFixed(0)} dollars, three-term rollover ${result.renewals[2].end.toFixed(0)} dollars`}
                  rows={[
                    { label: 'Deposit', value: result.D, formatted: fmtMoney(result.D), color: CHART_MUTED },
                    { label: 'Maturity (1 term)', value: result.maturity, formatted: fmtMoney(result.maturity), color: CHART_PRIMARY },
                    { label: 'After 3 renewals', value: result.renewals[2].end, formatted: fmtMoney(result.renewals[2].end), color: CHART_SIGNAL },
                  ]}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter a CD to compare the deposit, one-term maturity, and three-term rollover balance.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — bars show how one term compounds your deposit and how renewing repeatedly amplifies it.
            </p>
          </div>
        </div>
      }
    />
  );
}
