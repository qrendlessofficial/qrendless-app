'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, DonutChart, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { fmtMoney, bondPrice } from '@/lib/finance-math';
import { ScrollText, Percent, TrendingUp, Scale } from '@/components/shared/sprite-icons';

/**
 * Bond Calculator — price a bond, or back-solve its yield to maturity.
 *
 * Price      = bondPrice(face, coupon, years, yield, ppy)
 *            = Σ coupon·(1+y/ppy)^−k  +  face·(1+y/ppy)^−n
 * CurrentYld = (face × coupon%/100) / price × 100
 * YTM mode   = 100-iteration bisection on yield so bondPrice(y) = observed price
 *
 * 100% browser-based — no server, no storage.
 */

interface Props { faqs: { q: string; a: string }[] }

const PPY_OPTIONS = [
  { value: '2', label: 'Semiannual (2/yr)', n: 2 },
  { value: '1', label: 'Annual (1/yr)', n: 1 },
  { value: '4', label: 'Quarterly (4/yr)', n: 4 },
];

/** 100-iteration bisection: find annual yield % where bondPrice(y) = observed. */
function solveYtm(observed: number, face: number, couponPct: number, years: number, ppy: number): number {
  const f = (y: number) => bondPrice(face, couponPct, years, y, ppy);
  if (!(observed > 0)) return NaN;
  if (observed > f(0)) return NaN; // price exceeds undiscounted coupon+face — impossible
  if (observed < f(100)) return NaN; // price below even a 100% annual yield — impossible
  let lo = 0;
  let hi = 100;
  for (let k = 0; k < 100; k++) {
    const mid = (lo + hi) / 2;
    if (f(mid) > observed) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export default function BondCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<string>('price');
  const [face, setFace] = useState<number>(1000);
  const [coupon, setCoupon] = useState<number>(5);
  const [years, setYears] = useState<number>(10);
  const [yieldPct, setYieldPct] = useState<number>(4.5);
  const [ppy, setPpy] = useState<string>('2');
  const [observed, setObserved] = useState<number>(950);

  const parse = (s: string): number => {
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const result = useMemo(() => {
    const F = face;
    const c = coupon;
    const T = years;
    const ppyN = (PPY_OPTIONS.find((o) => o.value === ppy) ?? PPY_OPTIONS[0]).n;
    if (!(F > 0) || c < 0 || !(T > 0) || T > 100 || !isFinite(F + c + T)) return null;

    let price: number;
    let marketPct: number;
    let ytmSolved: number | null = null;

    if (mode === 'ytm') {
      const solved = solveYtm(observed, F, c, T, ppyN);
      if (!isFinite(solved)) return { invalid: true as const, F, price: NaN, marketPct: NaN, ytmSolved: null, pvCoupons: NaN, pvFace: NaN, couponAnnual: F * (c / 100) };
      ytmSolved = solved;
      marketPct = solved;
      price = bondPrice(F, c, T, solved, ppyN); // == observed by construction
    } else {
      if (yieldPct < 0 || !isFinite(yieldPct)) return null;
      marketPct = yieldPct;
      price = bondPrice(F, c, T, yieldPct, ppyN);
    }

    // Price components at the applicable market yield (mirror of bondPrice internals).
    const y = marketPct / 100 / ppyN;
    const n = T * ppyN;
    const couponPay = F * (c / 100 / ppyN);
    const pvCoupons = y === 0 ? couponPay * n : couponPay * ((1 - Math.pow(1 + y, -n)) / y);
    const pvFace = F / Math.pow(1 + y, n);

    const diff = price - F;
    const relation = Math.abs(diff) < 0.005 ? 'At par' : diff > 0 ? 'Premium' : 'Discount';
    const currentYield = price > 0 ? ((F * c) / 100 / price) * 100 : NaN;

    return {
      invalid: false as const,
      F,
      price,
      marketPct,
      ytmSolved,
      pvCoupons,
      pvFace,
      diff,
      relation,
      currentYield,
      couponAnnual: F * (c / 100),
      ppyN,
    };
  }, [mode, face, coupon, years, yieldPct, ppy, observed]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Bond Calculator"
      seoTitle="Bond Calculator"
      seoDescription="Price a bond from face value, coupon, maturity and market yield — or solve yield to maturity from an observed price — with premium/discount and current yield."
      icon={ScrollText}
      statusNote="100% on-device"
      tagline="What a bond is worth today — and what yield its market price implies."
      features={[
        { icon: ScrollText, title: 'Full DCF Pricing', desc: 'Discounts every coupon and the face repayment at the market yield — $1,000 face, 5% coupon, 10 years at a 4.5% yield prices at $1,039.91, correctly flagged as a premium.' },
        { icon: Percent, title: 'YTM Solver Built In', desc: 'Switch to YTM mode, type any observed price, and a 100-step bisection recovers the exact yield to maturity — the rate that makes all future cash flows equal today\u2019s price.' },
        { icon: TrendingUp, title: 'Premium / Discount Clarity', desc: 'Instantly see whether the bond trades above or below face, by how many dollars, and the current yield (coupons ÷ price) that a quoted price really pays.' },
        { icon: Scale, title: 'Any Payment Schedule', desc: 'Semiannual (the US convention), annual, or quarterly coupons — the discounting period count adapts so municipal, corporate, and note structures all price correctly.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: ScrollText, title: '1. Describe the Bond', desc: 'Enter face value, annual coupon rate, years to maturity, and how often coupons pay.' },
        { icon: Percent, title: '2. Pick the Mode', desc: 'Price mode discounts at a market yield you supply; YTM mode takes an observed market price and solves the yield behind it.' },
        { icon: Scale, title: '3. Read Price and Components', desc: 'The result shows the price (or solved YTM), premium/discount versus face, current yield, and the coupon-vs-face split of the price in the donut.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Mode select */}
              <div>
                <label htmlFor="bc-mode" className={labelCls}>Solve Mode</label>
                <Select value={mode} onValueChange={setMode}>
                  <SelectTrigger id="bc-mode" aria-label="Solve mode" className="w-full h-11 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="price">Price from market yield</SelectItem>
                    <SelectItem value="ytm">YTM from observed price</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bc-face" className={labelCls}>Face Value ($)</label>
                  <NumberInput id="bc-face" type="number" inputMode="decimal" min={0} step="100" value={face || ''} onChange={(e) => setFace(parse(e.target.value))} className={inputCls} placeholder="1000" />
                </div>
                <div>
                  <label htmlFor="bc-coupon" className={labelCls}>Coupon Rate (%/yr)</label>
                  <NumberInput id="bc-coupon" type="number" inputMode="decimal" min={0} step="0.25" value={coupon || ''} onChange={(e) => setCoupon(parse(e.target.value))} className={inputCls} placeholder="5" />
                </div>
                <div>
                  <label htmlFor="bc-years" className={labelCls}>Years to Maturity</label>
                  <NumberInput id="bc-years" type="number" inputMode="decimal" min={0} step="1" value={years || ''} onChange={(e) => setYears(parse(e.target.value))} className={inputCls} placeholder="10" />
                </div>
                {mode === 'price' ? (
                  <div>
                    <label htmlFor="bc-yield" className={labelCls}>Market Yield (%/yr)</label>
                    <NumberInput id="bc-yield" type="number" inputMode="decimal" min={0} step="0.25" value={yieldPct || ''} onChange={(e) => setYieldPct(parse(e.target.value))} className={inputCls} placeholder="4.5" />
                  </div>
                ) : (
                  <div>
                    <label htmlFor="bc-observed" className={labelCls}>Observed Price ($)</label>
                    <NumberInput id="bc-observed" type="number" inputMode="decimal" min={0} step="5" value={observed || ''} onChange={(e) => setObserved(parse(e.target.value))} className={inputCls} placeholder="950" />
                  </div>
                )}
                <div className="col-span-2">
                  <label htmlFor="bc-ppy" className={labelCls}>Payments Per Year</label>
                  <Select value={ppy} onValueChange={setPpy}>
                    <SelectTrigger id="bc-ppy" aria-label="Payments per year" className="w-full h-11 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PPY_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Invalid state */}
              {!result && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Enter a positive face value and a positive term (up to 100 years).</p>
                </div>
              )}
              {result && result.invalid && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">No yield reproduces that price — it is above the undiscounted coupons + face, or below any plausible yield.</p>
                </div>
              )}

              {/* Results */}
              {result && !result.invalid && (
                <>
                  {/* Solved figure — big stat */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                      {mode === 'ytm' ? 'Solved Yield to Maturity' : 'Bond Price'}
                    </div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none tabular-nums">
                      {mode === 'ytm' ? `${result.ytmSolved?.toFixed(4) ?? '—'}%` : fmtMoney(result.price)}
                    </div>
                    <div className="text-[10px] text-muted-foreground font-semibold mt-2">
                      {mode === 'ytm'
                        ? `bisection on ${fmtMoney(face)} face, ${coupon}% coupon`
                        : `at a ${result.marketPct}% market yield, ${result.ppyN} payment${result.ppyN > 1 ? 's' : ''}/yr`}
                    </div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">vs Face</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">
                        {isFinite(result.diff) ? (result.relation === 'At par' ? 'At par' : `${result.relation} ${fmtMoney(Math.abs(result.diff))}`) : '—'}
                      </div>
                      <div className="text-[9px] text-muted-foreground/70">{isFinite(result.diff) ? `${result.diff > 0 ? '+' : ''}${result.diff.toFixed(2)} vs ${fmtMoney(result.F)}` : ''}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Current Yield</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{isFinite(result.currentYield) ? `${result.currentYield.toFixed(3)}%` : '—'}</div>
                      <div className="text-[9px] text-muted-foreground/70">coupons ÷ price</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Annual Coupon</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMoney(result.couponAnnual)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{fmtMoney(result.couponAnnual / result.ppyN)} per payment</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {mode === 'ytm' ? (
                      <>
                        Paying <span className="font-bold text-foreground">{fmtMoney(observed)}</span> for a{' '}
                        <span className="font-bold text-foreground">{coupon}%</span> coupon bond with{' '}
                        <span className="font-bold text-foreground">{years} yr</span> left locks in a{' '}
                        <span className="font-bold text-signal">{result.ytmSolved?.toFixed(3) ?? '—'}%</span> yield to maturity.
                      </>
                    ) : (
                      <>
                        A <span className="font-bold text-foreground">{coupon}%</span> coupon against a{' '}
                        <span className="font-bold text-foreground">{result.marketPct}%</span> market yield prices at{' '}
                        <span className="font-bold text-signal">{fmtMoney(result.price)}</span> — a {result.relation.toLowerCase()} of{' '}
                        <span className="font-bold text-foreground">{fmtMoney(Math.abs(result.diff))}</span> versus face.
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
              {result && !result.invalid && isFinite(result.price) ? (
                <DonutChart
                  ariaLabel={`Donut chart: the bond price of ${result.price.toFixed(2)} dollars is ${result.pvCoupons.toFixed(2)} dollars of discounted coupons plus ${result.pvFace.toFixed(2)} dollars of discounted face value`}
                  segments={[
                    { label: 'PV of coupons', value: Math.max(0, result.pvCoupons), formatted: fmtMoney(Math.max(0, result.pvCoupons)), color: CHART_INK },
                    { label: 'PV of face', value: Math.max(0, result.pvFace), formatted: fmtMoney(Math.max(0, result.pvFace)), color: CHART_SIGNAL },
                  ]}
                  centerLabel="Price"
                  centerValue={fmtMoney(result.price)}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter bond terms to see the price split between discounted coupons and discounted face value.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the ring splits the price into the present value of the coupon stream and the present value of the face repayment.
            </p>
          </div>
        </div>
      }
    />
  );
}
