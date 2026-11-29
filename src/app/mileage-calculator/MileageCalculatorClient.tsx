'use client';

import { useState, useMemo } from 'react';
import type { ReactNode } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Route, Car, Receipt, MapPin } from '@/components/shared/sprite-icons';

/**
 * Mileage Calculator — trip fuel cost, IRS-style reimbursement, commute cost.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * gallons       = miles ÷ mpg                          (miles ×2 when round trip)
 * cost          = gallons × price per gallon
 * per passenger = cost ÷ passengers
 * per mile      = cost ÷ total miles driven
 * reimbursement = reimbursable miles × rate per mile   (2025 IRS standard-style $0.70 default, editable)
 * monthly miles = daily miles × workdays per month
 * monthly cost  = monthly miles ÷ mpg × price per gallon
 */

interface Props {
  faqs: { q: string; a: string }[];
}

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function fmtPerMile(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 3, maximumFractionDigits: 3,
  }).format(n);
}

function fmtDigits(n: number, digits: number, grouping = false): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: grouping,
  }).format(n);
}

const fmt1 = (n: number) => fmtDigits(n, 1);
const fmt0 = (n: number) => fmtDigits(n, 0, true);
const fmtAuto = (n: number): string => {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n);
};

const LABEL_CLS = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

const HOW_IT_WORKS = [
  { icon: Route, title: '1. Enter the Trip', desc: 'Type trip distance in miles, your vehicle’s MPG, and the current gas price per gallon. Add passengers to split the cost.' },
  { icon: Car, title: '2. Toggle Round Trip', desc: 'Flip the round-trip switch if you’re driving back — fuel needed and total cost update live for both scenarios.' },
  { icon: Receipt, title: '3. Check Reimbursement & Commute', desc: 'Compare a per-mile payout against your fuel cost, then enter daily commute miles to reveal the monthly and annual spend.' },
];

function Stat({ label, value, sub, accent = false }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`mt-0.5 break-all text-[15px] font-bold tabular-nums sm:text-lg ${accent ? 'text-signal' : 'text-foreground'}`}>{value}</div>
      {sub ? <div className="text-[9px] text-muted-foreground/70">{sub}</div> : null}
    </div>
  );
}

function SubLabel({ children }: { children: ReactNode }) {
  return (
    <div className="mb-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
      {children}
    </div>
  );
}

export default function MileageCalculatorClient({ faqs }: Props) {
  const [distance, setDistance] = useState<number>(240);
  const [mpg, setMpg] = useState<number>(30);
  const [price, setPrice] = useState<number>(3.65);
  const [passengers, setPassengers] = useState<number>(1);
  const [roundTrip, setRoundTrip] = useState<boolean>(false);
  const [reimbMiles, setReimbMiles] = useState<number>(240);
  const [rate, setRate] = useState<number>(0.7);
  const [dailyMiles, setDailyMiles] = useState<number>(30);
  const [workdays, setWorkdays] = useState<number>(22);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const c = useMemo(() => {
    const dist = Math.max(0, distance);
    const eff = Math.max(0, mpg);
    const gas = Math.max(0, price);
    const pax = Math.max(1, Math.floor(passengers || 1));
    const effOK = eff > 0;
    const tripOK = dist > 0 && effOK;
    const factor = roundTrip ? 2 : 1;

    // Trip scenarios — one-way vs round trip, both always computed for the chart.
    const oneWayMiles = dist;
    const oneWayGal = tripOK ? dist / eff : NaN;
    const oneWayCost = tripOK ? oneWayGal * gas : NaN;
    const oneWayPerMile = tripOK ? oneWayCost / dist : NaN;
    const roundMiles = dist * 2;
    const roundGal = tripOK ? roundMiles / eff : NaN;
    const roundCost = tripOK ? roundGal * gas : NaN;
    const roundPerMile = tripOK ? roundCost / roundMiles : NaN;

    // Current selection (toggle-aware).
    const milesTotal = dist * factor;
    const gallons = tripOK ? milesTotal / eff : NaN;
    const cost = tripOK ? gallons * gas : NaN;
    const perPax = tripOK ? cost / pax : NaN;
    const perMile = tripOK ? cost / milesTotal : NaN;
    const perMileBase = effOK ? gas / eff : NaN;

    // IRS-style reimbursement.
    const rMiles = Math.max(0, reimbMiles);
    const rRate = Math.max(0, rate);
    const reimbValid = rMiles > 0;
    const reimb = reimbValid ? rMiles * rRate : NaN;
    const netReimb = reimbValid && tripOK ? reimb - cost : NaN;

    // Monthly commute.
    const daily = Math.max(0, dailyMiles);
    const days = Math.max(0, Math.floor(workdays || 0));
    const monthlyMiles = daily * days;
    const monthlyGal = effOK ? monthlyMiles / eff : NaN;
    const monthlyCost = effOK ? monthlyGal * gas : NaN;
    const annualCost = effOK ? monthlyCost * 12 : NaN;

    return {
      dist, eff, gas, pax, effOK, tripOK,
      oneWayMiles, oneWayGal, oneWayCost, oneWayPerMile,
      roundMiles, roundGal, roundCost, roundPerMile,
      milesTotal, gallons, cost, perPax, perMile, perMileBase,
      rMiles, rRate, reimbValid, reimb, netReimb,
      daily, days, monthlyMiles, monthlyGal, monthlyCost, annualCost,
    };
  }, [distance, mpg, price, passengers, roundTrip, reimbMiles, rate, dailyMiles, workdays]);

  const summaryRows = [
    {
      name: 'One-way trip',
      miles: fmtAuto(c.dist),
      fuel: fmt1(c.oneWayGal),
      cost: fmtUSD(c.oneWayCost),
      perMile: fmtPerMile(c.oneWayPerMile),
      accent: false,
    },
    {
      name: 'Round trip',
      miles: fmtAuto(c.roundMiles),
      fuel: fmt1(c.roundGal),
      cost: fmtUSD(c.roundCost),
      perMile: fmtPerMile(c.roundPerMile),
      accent: false,
    },
    {
      name: 'Monthly commute',
      miles: fmtAuto(c.monthlyMiles),
      fuel: fmt1(c.monthlyGal),
      cost: fmtUSD(c.monthlyCost),
      perMile: fmtPerMile(c.monthlyMiles > 0 && c.effOK ? c.monthlyCost / c.monthlyMiles : NaN),
      accent: false,
    },
    {
      name: 'Reimbursement',
      miles: fmtAuto(c.rMiles),
      fuel: '—',
      cost: fmtUSD(c.reimb),
      perMile: c.reimbValid ? fmtPerMile(c.rRate) : '—',
      accent: true,
    },
  ];

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Mileage Calculator"
      seoTitle="Mileage Calculator"
      seoDescription="Trip fuel cost from distance, MPG and gas price — plus IRS-style per-mile reimbursement and monthly commute cost, all computed on-device."
      icon={Route}
      statusNote="100% on-device"
      tagline="Fuel cost, per-passenger split, IRS-style reimbursement and commute math for any trip."
      features={[
        { icon: Route, title: 'One-Way / Round-Trip Toggle', desc: 'Flip one switch to double the miles, gallons and cost — the live chart plots both scenarios side by side so you can quote either number instantly.' },
        { icon: Car, title: 'True Pump Math', desc: 'Gallons = miles ÷ MPG, cost = gallons × price per gallon. Works with any vehicle rating and any pump price; every figure recomputes as you type.' },
        { icon: Receipt, title: 'IRS-Style Reimbursement Mode', desc: 'Multiply reimbursable miles by the 2025 IRS standard-style rate ($0.70/mi default, fully editable) and compare the payout against fuel-only cost in one view.' },
        { icon: MapPin, title: 'Monthly Commute Cost', desc: 'Enter daily miles and workdays per month to see what the drive to work really costs — 30 mi × 22 days at 30 MPG and $3.65 is about $80.30 a month, $963.60 a year.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + live results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Section: trip fuel cost */}
              <div>
                <SubLabel>Trip Fuel Cost</SubLabel>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="trip-distance" className={LABEL_CLS}>Trip Distance</label>
                    <div className="relative">
                      <NumberInput
                        id="trip-distance"
                        type="number" inputMode="decimal" min={0} step="1"
                        value={distance || ''}
                        onChange={(e) => setDistance(parseNum(e.target.value))}
                        className="h-11 pr-10 text-sm"
                        placeholder="240"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] font-bold uppercase text-muted-foreground">mi</span>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="fuel-mpg" className={LABEL_CLS}>Fuel Efficiency</label>
                    <div className="relative">
                      <NumberInput
                        id="fuel-mpg"
                        type="number" inputMode="decimal" min={0} step="0.1"
                        value={mpg || ''}
                        onChange={(e) => setMpg(parseNum(e.target.value))}
                        className="h-11 pr-12 text-sm"
                        placeholder="30"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] font-bold uppercase text-muted-foreground">mpg</span>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="gas-price" className={LABEL_CLS}>Gas Price ($/gal)</label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-[10px] font-bold text-muted-foreground">$</span>
                      <NumberInput
                        id="gas-price"
                        type="number" inputMode="decimal" min={0} step="0.01"
                        value={price || ''}
                        onChange={(e) => setPrice(parseNum(e.target.value))}
                        className="h-11 pl-7 text-sm"
                        placeholder="3.65"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="trip-passengers" className={LABEL_CLS}>Passengers</label>
                    <div className="flex items-center gap-2">
                      <Button type="button" variant="outline" size="sm" className="h-9 w-9 shrink-0 p-0 text-lg" onClick={() => setPassengers(Math.max(1, (passengers || 1) - 1))} aria-label="Fewer passengers">−</Button>
                      <NumberInput
                        id="trip-passengers"
                        type="number" inputMode="numeric" min={1} step="1"
                        value={passengers || ''}
                        onChange={(e) => setPassengers(Math.max(1, Math.floor(parseNum(e.target.value))))}
                        className="h-11 min-w-0 text-center font-semibold"
                        placeholder="1"
                      />
                      <Button type="button" variant="outline" size="sm" className="h-9 w-9 shrink-0 p-0 text-lg" onClick={() => setPassengers((passengers || 1) + 1)} aria-label="More passengers">+</Button>
                    </div>
                  </div>
                </div>

                {/* Round-trip toggle */}
                <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
                  <div className="min-w-0">
                    <label htmlFor="roundtrip" className="cursor-pointer text-[13px] font-semibold text-foreground">Round trip</label>
                    <p className="text-[10px] text-muted-foreground">one-way {fmtAuto(c.dist)} mi · round-trip {fmtAuto(c.roundMiles)} mi</p>
                  </div>
                  <Switch id="roundtrip" checked={roundTrip} onCheckedChange={setRoundTrip} aria-label="Toggle round trip" />
                </div>

                {!c.tripOK && (
                  <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] font-medium leading-relaxed text-red-600 dark:text-red-400">
                    Trip math needs a distance above 0 mi and fuel efficiency above 0 MPG — fix either field and every figure updates instantly.
                  </div>
                )}
              </div>

              {/* Trip stat cards */}
              <div className="grid grid-cols-2 gap-2.5">
                <Stat
                  label="Fuel Needed"
                  value={c.tripOK ? `${fmt1(c.gallons)} gal` : '—'}
                  sub={c.tripOK ? `${fmtAuto(c.milesTotal)} mi ÷ ${fmtAuto(c.eff)} MPG` : undefined}
                />
                <Stat
                  accent
                  label="Total Fuel Cost"
                  value={fmtUSD(c.cost)}
                  sub={c.tripOK ? `${fmt1(c.gallons)} gal × ${fmtUSD(c.gas)}` : undefined}
                />
                <Stat
                  label="Per Passenger"
                  value={fmtUSD(c.perPax)}
                  sub={`split ${c.pax} way${c.pax > 1 ? 's' : ''}`}
                />
                <Stat
                  label="Cost per Mile"
                  value={fmtPerMile(c.perMile)}
                  sub={c.tripOK ? `${fmtUSD(c.cost)} ÷ ${fmtAuto(c.milesTotal)} mi` : undefined}
                />
              </div>

              {/* Section: reimbursement */}
              <div className="border-t border-border pt-4">
                <SubLabel>Reimbursement · IRS-Style</SubLabel>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reimb-miles" className={LABEL_CLS}>Reimbursable Miles</label>
                    <div className="relative">
                      <NumberInput
                        id="reimb-miles"
                        type="number" inputMode="decimal" min={0} step="1"
                        value={reimbMiles || ''}
                        onChange={(e) => setReimbMiles(parseNum(e.target.value))}
                        className="h-11 pr-10 text-sm"
                        placeholder="240"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] font-bold uppercase text-muted-foreground">mi</span>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="reimb-rate" className={LABEL_CLS}>Rate per Mile</label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-[10px] font-bold text-muted-foreground">$</span>
                      <NumberInput
                        id="reimb-rate"
                        type="number" inputMode="decimal" min={0} step="0.01"
                        value={rate || ''}
                        onChange={(e) => setRate(parseNum(e.target.value))}
                        className="h-11 pl-7 text-sm"
                        placeholder="0.70"
                      />
                    </div>
                  </div>
                </div>
                <p className="mt-1.5 text-[10px] leading-relaxed text-muted-foreground">
                  Defaults to the 2025 IRS standard-style rate, editable to match your employer, accountant, or local authority.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <Stat
                    accent
                    label="Reimbursement Payout"
                    value={fmtUSD(c.reimb)}
                    sub={c.reimbValid ? `${fmtAuto(c.rMiles)} mi × ${fmtPerMile(c.rRate)}/mi` : 'enter miles above 0'}
                  />
                  <Stat
                    label="vs Fuel Cost"
                    value={isFinite(c.netReimb) ? fmtUSD(c.netReimb) : '—'}
                    sub={isFinite(c.netReimb) ? (c.netReimb >= 0 ? 'surplus above fuel-only cost' : 'shortfall vs fuel-only cost') : undefined}
                  />
                </div>
              </div>

              {/* Section: monthly commute */}
              <div className="border-t border-border pt-4">
                <SubLabel>Monthly Commute</SubLabel>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="commute-daily" className={LABEL_CLS}>Daily Miles</label>
                    <div className="relative">
                      <NumberInput
                        id="commute-daily"
                        type="number" inputMode="decimal" min={0} step="1"
                        value={dailyMiles || ''}
                        onChange={(e) => setDailyMiles(parseNum(e.target.value))}
                        className="h-11 pr-10 text-sm"
                        placeholder="30"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] font-bold uppercase text-muted-foreground">mi</span>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="commute-days" className={LABEL_CLS}>Workdays / Month</label>
                    <div className="relative">
                      <NumberInput
                        id="commute-days"
                        type="number" inputMode="numeric" min={0} step="1"
                        value={workdays || ''}
                        onChange={(e) => setWorkdays(Math.max(0, Math.floor(parseNum(e.target.value))))}
                        className="h-11 pr-12 text-sm"
                        placeholder="22"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] font-bold uppercase text-muted-foreground">days</span>
                    </div>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2.5">
                  <Stat
                    label="Monthly Miles"
                    value={`${fmtAuto(c.monthlyMiles)} mi`}
                    sub={`${fmtAuto(c.daily)} mi × ${fmt0(c.days)} workdays`}
                  />
                  <Stat
                    accent
                    label="Monthly Cost"
                    value={fmtUSD(c.monthlyCost)}
                    sub={c.effOK ? `${fmt1(c.monthlyGal)} gal @ ${fmtUSD(c.gas)}/gal` : undefined}
                  />
                  <Stat
                    label="Annual Cost"
                    value={fmtUSD(c.annualCost)}
                    sub={c.effOK ? '12 × monthly' : undefined}
                  />
                </div>
              </div>

              {/* Summary note */}
              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                {c.tripOK ? (
                  <>
                    At <span className="font-bold text-foreground">{fmtUSD(c.gas)}/gal</span> and{' '}
                    <span className="font-bold text-foreground">{fmtAuto(c.eff)} MPG</span>,{' '}
                    <span className="font-bold text-foreground">{fmtAuto(c.dist)} mi</span> costs{' '}
                    <span className="font-bold text-signal">{fmtUSD(c.oneWayCost)}</span> one-way (
                    <span className="font-bold text-foreground">{fmtUSD(c.roundCost)}</span> round trip) —{' '}
                    <span className="font-bold text-signal">{fmtPerMile(c.perMileBase)}/mi</span> at the pump.{' '}
                  </>
                ) : (
                  <>Enter a trip distance and MPG above zero — every figure updates live as you type.{' '}</>
                )}
                {c.reimbValid && c.tripOK ? (
                  <>
                    A <span className="font-bold text-foreground">{fmtUSD(c.rRate)}/mi</span> reimbursement for{' '}
                    <span className="font-bold text-foreground">{fmtAuto(c.rMiles)} mi</span> pays{' '}
                    <span className="font-bold text-signal">{fmtUSD(c.reimb)}</span>
                    {isFinite(c.netReimb) ? (
                      <>
                        , {c.netReimb >= 0 ? fmtUSD(c.netReimb) : fmtUSD(-c.netReimb)} {c.netReimb >= 0 ? 'above' : 'below'} fuel alone.{' '}
                      </>
                    ) : null}
                  </>
                ) : null}
                {c.effOK && c.monthlyMiles > 0 ? (
                  <>
                    Commuting <span className="font-bold text-foreground">{fmtAuto(c.daily)} mi</span> ×{' '}
                    <span className="font-bold text-foreground">{fmt0(c.days)} workdays</span> adds{' '}
                    <span className="font-bold text-signal">{fmtUSD(c.monthlyCost)}</span> a month.
                  </>
                ) : null}
              </p>
            </div>
          </div>

          {/* RIGHT — live charts + summary table */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-6 py-2">
              <div>
                <SubLabel>One-Way vs Round-Trip Fuel Cost</SubLabel>
                <CompareBars
                  ariaLabel={`Horizontal bar chart comparing one-way trip fuel cost ${fmtUSD(c.oneWayCost)} with round-trip fuel cost ${fmtUSD(c.roundCost)}`}
                  rows={[
                    { label: 'One-way', value: isFinite(c.oneWayCost) ? c.oneWayCost : 0, formatted: fmtUSD(c.oneWayCost), color: CHART_INK },
                    { label: 'Round trip', value: isFinite(c.roundCost) ? c.roundCost : 0, formatted: fmtUSD(c.roundCost), color: CHART_SIGNAL },
                  ]}
                />
              </div>

              <div>
                <SubLabel>Reimbursement vs Fuel Cost</SubLabel>
                <CompareBars
                  ariaLabel={`Horizontal bar chart comparing a ${fmtUSD(c.reimb)} reimbursement against ${fmtUSD(c.cost)} of fuel for the current trip selection`}
                  rows={[
                    { label: 'Reimbursement', value: isFinite(c.reimb) ? c.reimb : 0, formatted: fmtUSD(c.reimb), color: CHART_PRIMARY },
                    { label: `Fuel cost${roundTrip ? ' (round trip)' : ' (one-way)'}`, value: isFinite(c.cost) ? c.cost : 0, formatted: fmtUSD(c.cost), color: CHART_INK },
                  ]}
                />
              </div>

              <div>
                <SubLabel>Trip Summary</SubLabel>
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="h-8 px-2 text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Scenario</TableHead>
                      <TableHead className="h-8 px-2 text-right text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Miles</TableHead>
                      <TableHead className="h-8 px-2 text-right text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Fuel (gal)</TableHead>
                      <TableHead className="h-8 px-2 text-right text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Cost</TableHead>
                      <TableHead className="h-8 px-2 text-right text-[9px] font-bold uppercase tracking-wider text-muted-foreground">$ / Mile</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summaryRows.map((r) => (
                      <TableRow key={r.name}>
                        <TableCell className="px-2 py-1.5 text-[12px] font-medium text-foreground">{r.name}</TableCell>
                        <TableCell className="px-2 py-1.5 text-right font-mono text-[11px] tabular-nums text-muted-foreground">{r.miles}</TableCell>
                        <TableCell className="px-2 py-1.5 text-right font-mono text-[11px] tabular-nums text-muted-foreground">{r.fuel}</TableCell>
                        <TableCell className={`px-2 py-1.5 text-right font-mono text-[11px] tabular-nums ${r.accent ? 'font-bold text-signal' : 'font-semibold text-foreground'}`}>{r.cost}</TableCell>
                        <TableCell className="px-2 py-1.5 text-right font-mono text-[11px] tabular-nums text-muted-foreground">{r.perMile}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — fuel bars follow the round-trip toggle and pump price, and the reimbursement bar uses your editable per-mile rate.
            </p>
          </div>
        </div>
      }
    />
  );
}
