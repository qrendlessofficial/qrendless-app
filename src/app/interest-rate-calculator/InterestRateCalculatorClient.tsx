'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, DonutChart, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { fmtMoney } from '@/lib/finance-math';
import { Percent, TrendingUp, Calculator, Scale } from '@/components/shared/sprite-icons';

/**
 * Interest Rate Calculator — solve for the rate that produced a known growth.
 *
 * Compound mode:  periodic i  = (A/P)^(1/(n·t)) − 1
 *                 nominal     = i × n
 *                 effective   = (1+i)^n − 1          (APY)
 * Simple mode:    r           = (A − P) / (P·t)
 *
 * 100% browser-based — no server, no storage.
 */

interface Props { faqs: { q: string; a: string }[] }

const COMPOUND_OPTIONS = [
  { value: '1', label: 'Annually (n=1)', n: 1 },
  { value: '4', label: 'Quarterly (n=4)', n: 4 },
  { value: '12', label: 'Monthly (n=12)', n: 12 },
  { value: '365', label: 'Daily (n=365)', n: 365 },
];

function fmtPct(n: number, digits = 4): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${n.toFixed(digits)}%`;
}

export default function InterestRateCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<string>('compound');
  const [principal, setPrincipal] = useState<number>(10000);
  const [finalAmount, setFinalAmount] = useState<number>(15000);
  const [years, setYears] = useState<number>(5);
  const [compounding, setCompounding] = useState<string>('12');

  const parse = (s: string): number => {
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const result = useMemo(() => {
    const P = principal;
    const A = finalAmount;
    const t = years;
    const opt = COMPOUND_OPTIONS.find((o) => o.value === compounding) ?? COMPOUND_OPTIONS[2];
    if (!(P > 0) || !(t > 0) || !(A > 0) || !isFinite(P) || !isFinite(A) || !isFinite(t)) return null;

    if (mode === 'simple') {
      const r = ((A - P) / (P * t)) * 100; // r = (A−P)/(P·t)×100
      return { invalid: false as const, mode, periodic: null as number | null, nominal: r, apy: r, P, A, earned: A - P };
    }

    if (A / P <= 0) return { invalid: true as const, mode, periodic: null, nominal: NaN, apy: NaN, P, A, earned: NaN };
    const periodic = (Math.pow(A / P, 1 / (opt.n * t)) - 1) * 100; // per-period %
    const nominal = periodic * opt.n;
    const apy = (Math.pow(1 + periodic / 100, opt.n) - 1) * 100;
    return { invalid: false as const, mode, periodic, nominal, apy, P, A, earned: A - P };
  }, [mode, principal, finalAmount, years, compounding]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Interest Rate Calculator"
      seoTitle="Interest Rate Calculator"
      seoDescription="Back-solve the interest rate from a starting and ending balance — periodic rate, nominal annual rate, and effective APY, or the simple rate."
      icon={Percent}
      statusNote="100% on-device"
      tagline="You know where you started and where you ended — this solves the rate that got you there."
      features={[
        { icon: Percent, title: 'Solves the Hidden Rate', desc: 'Give it any two balances and the time between them; it inverts (A/P)^(1/(n·t)) − 1 to recover the exact per-period rate, no trial-and-error needed.' },
        { icon: TrendingUp, title: 'Nominal vs APY Side by Side', desc: 'See both the quoted nominal rate (periodic × n) and the true effective APY — the 0.3+ point gap that decides which deposit account actually pays more.' },
        { icon: Calculator, title: 'Compound or Simple', desc: 'Compound mode handles 1/4/12/365 compounding schedules; simple mode solves (A−P)/(P·t) for loans and judgments that never reinvest.' },
        { icon: Scale, title: 'Works Backwards on Anything', desc: 'Audit a bank statement, verify a fund\u2019s claimed return, or price an inheritance window — any balance pair, fractional years included.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Calculator, title: '1. Enter Start and End Balances', desc: 'Principal is what you began with; final amount is what it became. Both must be positive.' },
        { icon: TrendingUp, title: '2. Set Years and Compounding', desc: 'Fractional years work (2.5 = two and a half years). For compound mode pick how often interest was added.' },
        { icon: Percent, title: '3. Read the Solved Rate', desc: 'The big figure is the per-period rate for compound mode (with nominal and APY beside it) or the flat annual rate in simple mode.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Mode select */}
              <div>
                <label htmlFor="irc-mode" className={labelCls}>Solve Method</label>
                <Select value={mode} onValueChange={setMode}>
                  <SelectTrigger id="irc-mode" aria-label="Solve method" className="w-full h-11 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="compound">Compound — solve periodic rate, nominal & APY</SelectItem>
                    <SelectItem value="simple">Simple — solve flat annual rate (A−P)/(P·t)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="irc-principal" className={labelCls}>Principal ($)</label>
                  <NumberInput id="irc-principal" type="number" inputMode="decimal" min={0} step="100" value={principal || ''} onChange={(e) => setPrincipal(parse(e.target.value))} className={inputCls} placeholder="10000" />
                </div>
                <div>
                  <label htmlFor="irc-final" className={labelCls}>Final Amount ($)</label>
                  <NumberInput id="irc-final" type="number" inputMode="decimal" min={0} step="100" value={finalAmount || ''} onChange={(e) => setFinalAmount(parse(e.target.value))} className={inputCls} placeholder="15000" />
                </div>
                <div>
                  <label htmlFor="irc-years" className={labelCls}>Years (decimals OK)</label>
                  <NumberInput id="irc-years" type="number" inputMode="decimal" min={0} step="0.5" value={years || ''} onChange={(e) => setYears(parse(e.target.value))} className={inputCls} placeholder="5" />
                </div>
                {mode === 'compound' && (
                  <div>
                    <label htmlFor="irc-comp" className={labelCls}>Compounding</label>
                    <Select value={compounding} onValueChange={setCompounding}>
                      <SelectTrigger id="irc-comp" aria-label="Compounding frequency" className="w-full h-11 text-sm">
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
                  <p className="text-sm font-semibold text-red-500">Enter a positive principal, a positive final amount, and a positive number of years.</p>
                </div>
              )}
              {result && 'invalid' in result && result.invalid && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Compound mode needs the final amount and principal on the same side of zero.</p>
                </div>
              )}

              {/* Results */}
              {result && !result.invalid && (
                <>
                  {/* Solved rate — big stat */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                      {mode === 'compound' ? 'Solved Rate per Period' : 'Solved Simple Annual Rate'}
                    </div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none tabular-nums">
                      {mode === 'compound' ? fmtPct(result.periodic ?? NaN) : fmtPct(result.nominal)}
                    </div>
                    <div className="text-[10px] text-muted-foreground font-semibold mt-2">
                      {mode === 'compound'
                        ? COMPOUND_OPTIONS.find((o) => o.value === compounding)?.label ?? ''
                        : 'r = (A − P) / (P × t)'}
                    </div>
                  </div>

                  {/* Nominal vs APY stat cards */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">{mode === 'compound' ? 'Nominal Annual' : 'Total Growth'}</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{mode === 'compound' ? fmtPct(result.nominal, 3) : fmtPct(result.nominal, 3)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{mode === 'compound' ? 'periodic × n' : `${fmtMoney(result.earned)} earned`}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">{mode === 'compound' ? 'Effective APY' : 'Over Term'}</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{mode === 'compound' ? fmtPct(result.apy, 3) : `${years} yr`}</div>
                      <div className="text-[9px] text-muted-foreground/70">{mode === 'compound' ? '(1+i)^n − 1' : 'no reinvestment'}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Interest Earned</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMoney(result.earned)}</div>
                      <div className="text-[9px] text-muted-foreground/70">A − P</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {mode === 'compound' ? (
                      <>
                        Turning <span className="font-bold text-foreground">{fmtMoney(result.P)}</span> into{' '}
                        <span className="font-bold text-foreground">{fmtMoney(result.A)}</span> in{' '}
                        <span className="font-bold text-foreground">{years} yr</span> implies a nominal{' '}
                        <span className="font-bold text-foreground">{fmtPct(result.nominal, 3)}</span> rate — compounding lifts it to an{' '}
                        <span className="font-bold text-signal">{fmtPct(result.apy, 3)}</span> APY.
                      </>
                    ) : (
                      <>
                        A gain of <span className="font-bold text-foreground">{fmtMoney(result.earned)}</span> on{' '}
                        <span className="font-bold text-foreground">{fmtMoney(result.P)}</span> over{' '}
                        <span className="font-bold text-foreground">{years} yr</span> is a flat{' '}
                        <span className="font-bold text-signal">{fmtPct(result.nominal, 3)}</span> simple annual rate.
                      </>
                    )}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live donut */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {result && !result.invalid ? (
                <DonutChart
                  ariaLabel={`Donut chart: the final amount of ${result.A.toFixed(0)} dollars splits into ${result.P.toFixed(0)} dollars of principal and ${result.earned.toFixed(0)} dollars of interest earned`}
                  segments={[
                    { label: 'Principal', value: result.P, formatted: fmtMoney(result.P), color: CHART_INK },
                    { label: 'Interest earned', value: Math.max(0, result.earned), formatted: fmtMoney(Math.max(0, result.earned)), color: CHART_SIGNAL },
                  ]}
                  centerLabel="Growth"
                  centerValue={`${((result.A / result.P - 1) * 100).toFixed(1)}%`}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter a principal and final amount to see how the ending balance splits between the money you put in and the interest it earned.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the ring shows what share of the final amount is original principal versus earned interest.
            </p>
          </div>
        </div>
      }
    />
  );
}
