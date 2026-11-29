'use client';

import { useState, useMemo } from 'react';
import type { ReactNode } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_TRACK } from '@/components/shared/ToolCharts';
import { Circle, Ruler, Gauge, Car } from '@/components/shared/sprite-icons';

/**
 * Tire Size Calculator — metric size parser + exact geometry + stock comparison.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * sidewall      = width × aspect / 100                          (mm)
 * rimMm         = rimIn × 25.4                                  (mm)
 * diameter      = rimMm + 2 × sidewall                          (mm)
 * circumference = π × diameter                                  (mm)
 * revsPerMile   = 1,609,344 ÷ circumference                     (1 mile = 1,609,344 mm)
 *
 * ratio = newDiameter ÷ stockDiameter
 *   actual speed = indicated × ratio  → at dash 60 mph you travel 60 × ratio
 *   indicated    = actual ÷ ratio    → at true 60 mph the dash shows 60 ÷ ratio
 * odometer error % = (stock ÷ new − 1) × 100   (bigger tire under-reports miles)
 * ride height Δ    = (newDiameter − stockDiameter) ÷ 2         (mm, body rises/falls)
 */

interface Props {
  faqs: { q: string; a: string }[];
}

type Parsed = { ok: true; width: number; aspect: number; rim: number } | { ok: false; msg: string };

type Geo = {
  width: number;
  aspect: number;
  rim: number;
  sidewall: number;
  rimMm: number;
  diameter: number;
  circumference: number;
  revsPerMile: number;
  sidewallIn: number;
  diameterIn: number;
};

const TIRE_RE = /^(\d{3})\/(\d{2})R(\d{2})$/;

function parseSize(raw: string): Parsed {
  const s = raw.trim().toUpperCase();
  const m = TIRE_RE.exec(s);
  if (!m) {
    return { ok: false, msg: 'Use metric format: three digits / two digits R two digits — e.g. 225/45R17.' };
  }
  const width = Number(m[1]);
  const aspect = Number(m[2]);
  const rim = Number(m[3]);
  if (width < 100 || width > 395 || aspect < 20 || aspect > 95 || rim < 8 || rim > 30) {
    return { ok: false, msg: 'Implausible size — check width (100–395 mm), aspect (20–95%) and rim (8–30 in).' };
  }
  const sidewall = (width * aspect) / 100;
  const diameter = rim * 25.4 + 2 * sidewall;
  if (width > diameter * 0.62) {
    return { ok: false, msg: 'Implausible proportions — section width is out of line with this rim and aspect.' };
  }
  return { ok: true, width, aspect, rim };
}

function geometry(p: { width: number; aspect: number; rim: number }): Geo {
  const sidewall = (p.width * p.aspect) / 100;
  const rimMm = p.rim * 25.4;
  const diameter = rimMm + 2 * sidewall;
  const circumference = Math.PI * diameter;
  const revsPerMile = 1609344 / circumference;
  return {
    ...p,
    sidewall,
    rimMm,
    diameter,
    circumference,
    revsPerMile,
    sidewallIn: sidewall / 25.4,
    diameterIn: diameter / 25.4,
  };
}

function fmtDigits(n: number, digits: number, grouping = false): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: grouping,
  }).format(n);
}

const fmt1 = (n: number) => fmtDigits(n, 1);
const fmt2 = (n: number) => fmtDigits(n, 2);
const fmt0g = (n: number) => fmtDigits(n, 0, true);
const fmtSigned1 = (n: number) => (!isFinite(n) ? '—' : (n > 0 ? '+' : '') + fmt1(n));
const fmtSigned2 = (n: number) => (!isFinite(n) ? '—' : (n > 0 ? '+' : '') + fmt2(n));

const LABEL_CLS = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

const HOW_IT_WORKS = [
  { icon: Circle, title: '1. Type Your Size', desc: 'Enter a metric size like 225/45R17 — width in mm, aspect ratio in %, rim in inches, separated exactly like on the sidewall.' },
  { icon: Ruler, title: '2. Read the Geometry', desc: 'Sidewall height, overall diameter in mm and inches, circumference and revolutions per mile appear instantly, with a to-scale diagram.' },
  { icon: Gauge, title: '3. Compare Against Stock', desc: 'Type the factory size (205/55R16 by default) to see diameter delta, speedometer error, odometer drift and the 3% clearance check.' },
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

/**
 * TireDiagram — to-scale SVG cross-section: rim circle + tire annulus.
 * The outer circle is fixed at 102 px; rim, sidewall and width scale
 * proportionally (k px per mm), so every ratio stays geometrically exact.
 */
function TireDiagram({ geo, sizeLabel }: { geo: Geo; sizeLabel: string }) {
  const CX = 170;
  const CY = 170;
  const R_OUTER = 102;
  const k = R_OUTER / (geo.diameter / 2);
  const rRim = (geo.rimMm / 2) * k;
  const halfW = (geo.width / 2) * k;
  const rMid = (R_OUTER + rRim) / 2;
  const Y_WBAR = 30;
  const Y_RIMDIM = 294;
  const SQ = Math.SQRT1_2;

  const aRim = { x: CX + rRim * SQ, y: CY - rRim * SQ };
  const aOut = { x: CX + R_OUTER * SQ, y: CY - R_OUTER * SQ };
  const elbow = { x: aOut.x + 10, y: aOut.y - 10 };
  const tx = elbow.x + 5;

  const spokes = [-90, -18, 54, 126, 198].map((deg) => {
    const rad = (deg * Math.PI) / 180;
    const outer = Math.max(20, rRim - 5);
    return {
      key: deg,
      x1: CX + 16 * Math.cos(rad),
      y1: CY + 16 * Math.sin(rad),
      x2: CX + outer * Math.cos(rad),
      y2: CY + outer * Math.sin(rad),
    };
  });

  return (
    <svg
      viewBox="0 0 340 324"
      role="img"
      aria-label={`To-scale tire cross-section of ${sizeLabel}: overall diameter ${fmt1(geo.diameter)} mm, rim diameter ${fmt1(geo.rimMm)} mm, sidewall ${fmt2(geo.sidewall)} mm, section width ${geo.width} mm`}
      className="mx-auto h-auto w-full max-w-[340px]"
    >
      {/* tire body (annulus between rim and outer diameter) */}
      <circle cx={CX} cy={CY} r={R_OUTER} fill="var(--signal)" opacity="0.14" />
      {/* carcass centerline (dashed) */}
      <circle cx={CX} cy={CY} r={rMid} fill="none" stroke="var(--muted-foreground)" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="5 5" />
      {/* rim face + bead seat */}
      <circle cx={CX} cy={CY} r={rRim} fill={CHART_TRACK} stroke="var(--muted-foreground)" strokeWidth="1.5" />
      {/* wheel spokes + hub */}
      {spokes.map((s) => (
        <line key={s.key} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke="var(--muted-foreground)" strokeOpacity="0.35" strokeWidth="4" strokeLinecap="round" />
      ))}
      <circle cx={CX} cy={CY} r={10} fill="var(--muted-foreground)" opacity="0.7" />
      {/* outer edge (tread) drawn last so it sits above the fill */}
      <circle cx={CX} cy={CY} r={R_OUTER} fill="none" stroke="var(--foreground)" strokeWidth="2.5" />

      {/* section width bar (to scale) */}
      <line x1={CX - halfW} x2={CX + halfW} y1={Y_WBAR} y2={Y_WBAR} stroke="var(--signal)" strokeWidth="7" strokeLinecap="round" />
      <line x1={CX - halfW} x2={CX - halfW} y1={Y_WBAR - 9} y2={Y_WBAR + 9} stroke="var(--foreground)" strokeOpacity="0.5" strokeWidth="1" />
      <line x1={CX + halfW} x2={CX + halfW} y1={Y_WBAR - 9} y2={Y_WBAR + 9} stroke="var(--foreground)" strokeOpacity="0.5" strokeWidth="1" />
      <text x={CX} y={Y_WBAR - 15} textAnchor="middle" className="fill-muted-foreground" style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, fontWeight: 700, letterSpacing: '0.14em' }}>
        SECTION WIDTH {geo.width} mm
      </text>

      {/* overall diameter dimension (through center) */}
      <line x1={CX - R_OUTER} x2={CX + R_OUTER} y1={CY} y2={CY} stroke="var(--foreground)" strokeOpacity="0.75" strokeWidth="1.2" />
      <line x1={CX - R_OUTER} x2={CX - R_OUTER} y1={CY - 6} y2={CY + 6} stroke="var(--foreground)" strokeOpacity="0.75" strokeWidth="1.2" />
      <line x1={CX + R_OUTER} x2={CX + R_OUTER} y1={CY - 6} y2={CY + 6} stroke="var(--foreground)" strokeOpacity="0.75" strokeWidth="1.2" />
      <text
        x={CX}
        y={CY - 11}
        textAnchor="middle"
        className="fill-foreground"
        stroke="var(--card)"
        strokeWidth="4"
        style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 800, paintOrder: 'stroke' }}
      >
        Ø {fmt1(geo.diameter)} mm · {fmt2(geo.diameterIn)} in
      </text>

      {/* rim diameter dimension (below the circle) */}
      <line x1={CX - rRim} x2={CX + rRim} y1={Y_RIMDIM} y2={Y_RIMDIM} stroke="var(--muted-foreground)" strokeWidth="1.2" />
      <line x1={CX - rRim} x2={CX - rRim} y1={Y_RIMDIM - 6} y2={Y_RIMDIM + 6} stroke="var(--muted-foreground)" strokeWidth="1.2" />
      <line x1={CX + rRim} x2={CX + rRim} y1={Y_RIMDIM - 6} y2={Y_RIMDIM + 6} stroke="var(--muted-foreground)" strokeWidth="1.2" />
      <text x={CX} y={Y_RIMDIM + 16} textAnchor="middle" className="fill-muted-foreground" style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, fontWeight: 700, letterSpacing: '0.14em' }}>
        RIM Ø {fmt1(geo.rimMm)} mm · {geo.rim} in
      </text>

      {/* sidewall callout at 45° upper-right */}
      <line x1={aRim.x} y1={aRim.y} x2={aOut.x} y2={aOut.y} stroke="var(--signal)" strokeWidth="2.5" />
      <line x1={aOut.x} y1={aOut.y} x2={elbow.x} y2={elbow.y} stroke="var(--signal)" strokeWidth="1.25" />
      <text x={tx} y={elbow.y - 4} className="fill-foreground" style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700 }}>
        {fmt2(geo.sidewall)} mm
      </text>
      <text x={tx} y={elbow.y + 8} className="fill-muted-foreground" style={{ fontFamily: 'var(--font-mono)', fontSize: 9 }}>
        {geo.aspect}% of {geo.width} mm
      </text>
    </svg>
  );
}

export default function TireSizeCalculatorClient({ faqs }: Props) {
  const [size, setSize] = useState<string>('225/45R17');
  const [stockSize, setStockSize] = useState<string>('205/55R16');
  const [compare, setCompare] = useState<boolean>(true);

  const parsed = useMemo(() => parseSize(size), [size]);
  const stockParsed = useMemo(() => parseSize(stockSize), [stockSize]);

  const geo = useMemo(() => (parsed.ok ? geometry(parsed) : null), [parsed]);
  const stockGeo = useMemo(() => (stockParsed.ok ? geometry(stockParsed) : null), [stockParsed]);

  const cmp = useMemo(() => {
    if (!compare || !geo || !stockGeo) return null;
    const diffMm = geo.diameter - stockGeo.diameter;
    const ratio = geo.diameter / stockGeo.diameter;
    return {
      diffMm,
      pct: (diffMm / stockGeo.diameter) * 100,
      ratio,
      rideHeight: diffMm / 2,
      indicatedAtTrue60: 60 / ratio,
      actualAtIndicated60: 60 * ratio,
      odoPct: (1 / ratio - 1) * 100,
      true12000Shown: 12000 / ratio,
      revDelta: geo.revsPerMile - stockGeo.revsPerMile,
    };
  }, [compare, geo, stockGeo]);

  const sizeLabel = size.trim().toUpperCase();
  const stockLabel = stockSize.trim().toUpperCase();

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Tire Size Calculator"
      seoTitle="Tire Size Calculator"
      seoDescription="Parse any metric tire size into sidewall, diameter, circumference and revs per mile, and compare speedometer and clearance error against stock."
      icon={Circle}
      statusNote="100% on-device"
      tagline="Sidewall, overall diameter, revs per mile and speedometer error from any metric size."
      features={[
        { icon: Circle, title: 'To-Scale Cross-Section', desc: 'The rim circle and tire annulus are drawn at true scale from your numbers — 634.3 mm outside, 431.8 mm rim, sidewall in between — with live dimension labels.' },
        { icon: Ruler, title: 'Exact Geometry, No Guessing', desc: 'Sidewall = width × aspect ÷ 100; diameter = rim × 25.4 + 2 × sidewall; circumference = π × diameter; revs per mile = 1,609,344 ÷ circumference.' },
        { icon: Gauge, title: 'Speedo & Odometer Error', desc: 'See what the dash shows at a true 60 mph (and your real speed at an indicated 60), plus how far the odometer drifts across 12,000 miles.' },
        { icon: Car, title: 'Stock-Size Comparison', desc: 'Enter the factory size to get the diameter delta in mm and %, ride-height change in mm, revs-per-mile shift, and a clearance chip when the difference tops 3%.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + live results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Size input */}
              <div>
                <label htmlFor="tire-size" className={LABEL_CLS}>Your Tire Size (Metric)</label>
                <Input
                  id="tire-size"
                  type="text"
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  placeholder="225/45R17"
                  spellCheck={false}
                  autoCapitalize="characters"
                  autoComplete="off"
                  aria-invalid={!parsed.ok}
                  aria-describedby="tire-size-hint"
                  className="h-11 font-mono text-base font-bold tracking-[0.12em]"
                />
                {parsed.ok ? (
                  <p id="tire-size-hint" className="mt-1.5 text-[11px] text-muted-foreground">
                    Parsed:{' '}
                    <span className="font-mono font-semibold text-foreground">{parsed.width} mm</span> width ·{' '}
                    <span className="font-mono font-semibold text-foreground">{parsed.aspect}%</span> aspect ·{' '}
                    <span className="font-mono font-semibold text-foreground">{parsed.rim} in</span> rim
                  </p>
                ) : (
                  <p id="tire-size-hint" className="mt-1.5 text-[11px] font-medium text-red-600 dark:text-red-400">
                    {parsed.msg}
                  </p>
                )}
                {!parsed.ok && (
                  <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] font-medium leading-relaxed text-red-600 dark:text-red-400">
                    Can’t compute geometry until the size matches the metric pattern — fix it above and everything updates instantly.
                  </div>
                )}
              </div>

              {/* Main geometry stats */}
              <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                <Stat
                  accent
                  label="Overall Diameter"
                  value={geo ? `${fmt1(geo.diameter)} mm` : '—'}
                  sub={geo ? `${fmt2(geo.diameterIn)} in tall · rim ${fmt1(geo.rimMm)} mm` : undefined}
                />
                <Stat
                  label="Sidewall Height"
                  value={geo ? `${fmt2(geo.sidewall)} mm` : '—'}
                  sub={geo ? `${fmt2(geo.sidewallIn)} in · ${geo.aspect}% of ${geo.width} mm` : undefined}
                />
                <Stat
                  label="Circumference"
                  value={geo ? `${fmt1(geo.circumference)} mm` : '—'}
                  sub={geo ? `${fmt2(geo.circumference / 1000)} m per revolution` : undefined}
                />
                <Stat
                  label="Revs per Mile"
                  value={geo ? fmt1(geo.revsPerMile) : '—'}
                  sub={geo ? '1,609,344 mm ÷ circumference' : undefined}
                />
              </div>

              {/* Compare with stock */}
              <div className="space-y-3 border-t border-border pt-4">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="compare-mode" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Compare with Stock Size</label>
                  <Switch id="compare-mode" checked={compare} onCheckedChange={setCompare} aria-label="Toggle stock-size comparison" />
                </div>

                {compare && (
                  <>
                    <div>
                      <label htmlFor="stock-size" className={LABEL_CLS}>Stock Size (Factory)</label>
                      <Input
                        id="stock-size"
                        type="text"
                        value={stockSize}
                        onChange={(e) => setStockSize(e.target.value)}
                        placeholder="205/55R16"
                        spellCheck={false}
                        autoCapitalize="characters"
                        autoComplete="off"
                        aria-invalid={!stockParsed.ok}
                        aria-describedby="stock-size-hint"
                        className="h-11 font-mono text-base font-bold tracking-[0.12em]"
                      />
                      {stockParsed.ok ? (
                        <p id="stock-size-hint" className="mt-1.5 text-[11px] text-muted-foreground">
                          The size your speedometer and odometer were calibrated for.
                        </p>
                      ) : (
                        <p id="stock-size-hint" className="mt-1.5 text-[11px] font-medium text-red-600 dark:text-red-400">
                          {stockParsed.msg}
                        </p>
                      )}
                    </div>

                    {cmp && geo && stockParsed.ok && stockGeo ? (
                      <>
                        <div className="grid grid-cols-2 gap-2.5">
                          <Stat
                            accent
                            label="Diameter Δ"
                            value={`${fmtSigned1(cmp.diffMm)} mm`}
                            sub={`${fmtSigned2(cmp.pct)} vs stock`}
                          />
                          <Stat
                            label="Ride Height"
                            value={`${fmtSigned1(cmp.rideHeight)} mm`}
                            sub={cmp.rideHeight >= 0 ? 'body sits taller' : 'body sits lower'}
                          />
                          <Stat
                            label="Speedo at True 60 mph"
                            value={`${fmt1(cmp.indicatedAtTrue60)} mph`}
                            sub={cmp.pct > 0 ? 'reads low — taller tire' : cmp.pct < 0 ? 'reads high — shorter tire' : 'exact match'}
                          />
                          <Stat
                            label="Actual at Dash 60 mph"
                            value={`${fmt1(cmp.actualAtIndicated60)} mph`}
                            sub={cmp.pct > 0 ? 'faster than indicated' : cmp.pct < 0 ? 'slower than indicated' : 'exact match'}
                          />
                          <Stat
                            label="Odometer Error"
                            value={fmtSigned2(cmp.odoPct)}
                            sub={`12,000 true mi shows ${fmt0g(cmp.true12000Shown)} mi`}
                          />
                          <Stat
                            label="Revs per Mile Δ"
                            value={fmtSigned1(cmp.revDelta)}
                            sub={`vs stock ${fmt1(stockGeo.revsPerMile)}/mi`}
                          />
                        </div>

                        <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                          Swapping stock <span className="font-bold text-foreground">{stockLabel}</span> for{' '}
                          <span className="font-bold text-foreground">{sizeLabel}</span> changes overall diameter by{' '}
                          <span className="font-bold text-signal">{fmtSigned2(cmp.pct)}</span> ({fmtSigned1(cmp.diffMm)} mm). When
                          the speedometer shows 60 mph you’re actually traveling{' '}
                          <span className="font-bold text-foreground">{fmt1(cmp.actualAtIndicated60)} mph</span>; at a true 60 mph
                          the dash reads <span className="font-bold text-foreground">{fmt1(cmp.indicatedAtTrue60)} mph</span>. The
                          odometer {cmp.odoPct < 0 ? 'under-reports' : cmp.odoPct > 0 ? 'over-reports' : 'matches'} distance by{' '}
                          <span className="font-bold text-signal">{fmt2(Math.abs(cmp.odoPct))}%</span> — about{' '}
                          <span className="font-bold text-foreground">{fmt0g(Math.abs((cmp.odoPct / 100) * 12000))} miles</span> per
                          12,000 driven.
                        </p>
                      </>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT — to-scale SVG diagram + diameter comparison */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>To-Scale Cross-Section</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-4 py-2">
              {geo ? (
                <>
                  <TireDiagram geo={geo} sizeLabel={sizeLabel} />

                  {/* dimension legend */}
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {[
                      ['Overall Ø', `${fmt1(geo.diameter)} mm`],
                      ['Rim', `${fmt1(geo.rimMm)} mm · ${geo.rim} in`],
                      ['Sidewall', `${fmt2(geo.sidewall)} mm · ${geo.aspect}%`],
                      ['Width', `${geo.width} mm`],
                    ].map(([k, v]) => (
                      <span key={k} className="inline-flex items-center gap-1.5 rounded-md border border-border/50 bg-muted/30 px-2 py-1 font-mono text-[10px] tabular-nums text-muted-foreground">
                        <span className="font-bold uppercase tracking-wider text-foreground/70">{k}</span> {v}
                      </span>
                    ))}
                  </div>

                  {cmp && stockGeo && geo && (
                    <div className="mt-1 border-t border-border pt-4">
                      <SubLabel>Overall Diameter — Stock vs Yours</SubLabel>
                      <CompareBars
                        ariaLabel={`Bar chart comparing overall diameter: stock ${stockLabel} at ${fmt1(stockGeo.diameter)} mm versus yours ${sizeLabel} at ${fmt1(geo.diameter)} mm`}
                        rows={[
                          { label: `Stock ${stockLabel}`, value: stockGeo.diameter, formatted: `${fmt1(stockGeo.diameter)} mm`, color: CHART_INK },
                          { label: `Yours ${sizeLabel}`, value: geo.diameter, formatted: `${fmt1(geo.diameter)} mm`, color: CHART_SIGNAL },
                        ]}
                      />
                      <div className="mt-3 flex justify-center">
                        {Math.abs(cmp.pct) > 3 ? (
                          <span className="inline-flex items-center gap-2 rounded-full border border-red-500/40 bg-red-500/10 px-3.5 py-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
                            <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" aria-hidden="true" />
                            Clearance warning — {fmtSigned2(cmp.pct)} vs stock exceeds the common 3% rule of thumb
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
                            {fmtSigned2(cmp.pct)} vs stock — inside the common ±3% fitment tolerance
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Circle className="mx-auto h-8 w-8 text-muted-foreground/50" aria-hidden="true" />
                  <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
                    Type a metric size like <span className="font-mono font-bold text-foreground">225/45R17</span> and the tire redraws to scale with live dimension labels.
                  </p>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Drawn to scale — rim, sidewall and width keep their true proportions. Bars and the clearance chip update live as you edit either size.
            </p>
          </div>
        </div>
      }
    />
  );
}
