'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { LayoutGrid, Ruler, Receipt, Scale } from '@/components/shared/sprite-icons';

/**
 * Tile Calculator — 100% browser-based pure JS math (no server, no API).
 *
 * areaSqIn       = roomL × roomW × 144            (ft² → in²)
 * tileArea       = tileL × tileW                  (in²)
 * tilesBase      = ceil(areaSqIn ÷ tileArea)
 * tilesWithWaste = ceil(tilesBase × (1 + waste%) × layoutMult)
 * boxes          = ceil(tiles ÷ tilesPerBox)
 * cost           = tiles × priceEach
 * Layout multipliers: straight 1.00, brick 1.05, diagonal 1.15.
 */

interface Props {
  faqs: { q: string; a: string }[];
}

const LAYOUTS = [
  { value: 'straight', label: 'Straight lay — ×1.00', mult: 1.0 },
  { value: 'brick', label: 'Brick / running bond — ×1.05', mult: 1.05 },
  { value: 'diagonal', label: 'Diagonal — ×1.15 (adds cuts)', mult: 1.15 },
];

const WASTE_CHIPS = [0, 5, 10, 15];

function fmtInt(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);
}

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

const HOW_IT_WORKS = [
  { icon: Ruler, title: '1. Measure the room', desc: 'Enter the floor length and width in feet — a 12 × 10 ft bedroom is 120 sq ft to cover.' },
  { icon: Receipt, title: '2. Add tile size and price', desc: 'Type tile length and width in inches (12 × 12, 12 × 24, mosaics — anything rectangular), the price per tile and tiles per box.' },
  { icon: Scale, title: '3. Choose layout and waste', desc: 'Pick straight, brick or diagonal lay, set a waste allowance, and read tiles, boxes and total cost instantly.' },
];

export default function TileCalculatorClient({ faqs }: Props) {
  const [roomL, setRoomL] = useState<number>(12);
  const [roomW, setRoomW] = useState<number>(10);
  const [tileL, setTileL] = useState<number>(12);
  const [tileW, setTileW] = useState<number>(12);
  const [price, setPrice] = useState<number>(2.5);
  const [waste, setWaste] = useState<number>(15);
  const [layout, setLayout] = useState<string>('straight');
  const [perBox, setPerBox] = useState<number>(9);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const ok =
      roomL > 0 && roomW > 0 && tileL > 0 && tileW > 0 &&
      perBox > 0 && waste >= 0 && price >= 0 &&
      isFinite(roomL + roomW + tileL + tileW + perBox + waste + price);
    if (!ok) return null;
    const areaSqIn = roomL * roomW * 144;
    const tileArea = tileL * tileW;
    const tilesBase = Math.ceil(areaSqIn / tileArea);
    const mult = LAYOUTS.find((l) => l.value === layout)?.mult ?? 1;
    const tilesWithWaste = Math.ceil(tilesBase * (1 + waste / 100) * mult);
    const boxes = Math.ceil(tilesWithWaste / perBox);
    const cost = tilesWithWaste * price;
    return {
      areaSqFt: roomL * roomW,
      tilesBase,
      tilesWithWaste,
      boxes,
      cost,
      spare: tilesWithWaste - tilesBase,
      mult,
    };
  }, [roomL, roomW, tileL, tileW, price, waste, layout, perBox]);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Tile Calculator"
      seoTitle="Tile Calculator"
      seoDescription="Free tile calculator. Enter room size, tile dimensions, price each, waste allowance and layout (straight, brick, diagonal) to get tiles needed, boxes to buy and total cost instantly."
      icon={LayoutGrid}
      statusNote="100% on-device"
      tagline="Tiles, boxes and cost for any room, waste included."
      features={[
        { icon: LayoutGrid, title: 'Base Count + Waste Margin', desc: 'First the exact base count (a 12 × 10 ft room with 12 × 12 in tiles is exactly 120 tiles), then your waste percentage and layout multiplier are layered on top and rounded up to whole tiles.' },
        { icon: Ruler, title: 'Any Rectangular Tile', desc: 'Works with 12 × 12 ceramic, 12 × 24 plank porcelain, subway mosaics — enter tile dimensions in inches and room dimensions in feet, mixed units handled for you.' },
        { icon: Scale, title: 'Layout Multipliers', desc: 'Straight lay ×1.00, brick/running bond ×1.05, diagonal ×1.15. Diagonal and brick patterns generate more offcuts, so the multiplier adds the extra tiles automatically.' },
        { icon: Receipt, title: 'Boxes and Total Cost', desc: 'Rounds the tile count up to full boxes (default 9 tiles per box, adjustable) and multiplies by price each — know the checkout total before you reach the store.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Room dimensions */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tile-room-l" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Room Length (ft)</label>
                  <NumberInput id="tile-room-l" type="number" inputMode="decimal" step="0.1" min={0} value={roomL || ''} onChange={(e) => setRoomL(parseNum(e.target.value))} className="h-11 text-sm" placeholder="12" />
                </div>
                <div>
                  <label htmlFor="tile-room-w" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Room Width (ft)</label>
                  <NumberInput id="tile-room-w" type="number" inputMode="decimal" step="0.1" min={0} value={roomW || ''} onChange={(e) => setRoomW(parseNum(e.target.value))} className="h-11 text-sm" placeholder="10" />
                </div>
              </div>

              {/* Tile dimensions */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tile-len" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Tile Length (in)</label>
                  <NumberInput id="tile-len" type="number" inputMode="decimal" step="0.5" min={0} value={tileL || ''} onChange={(e) => setTileL(parseNum(e.target.value))} className="h-11 text-sm" placeholder="12" />
                </div>
                <div>
                  <label htmlFor="tile-wid" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Tile Width (in)</label>
                  <NumberInput id="tile-wid" type="number" inputMode="decimal" step="0.5" min={0} value={tileW || ''} onChange={(e) => setTileW(parseNum(e.target.value))} className="h-11 text-sm" placeholder="12" />
                </div>
              </div>

              {/* Price + per box */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tile-price" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Tile Price ($ Each)</label>
                  <NumberInput id="tile-price" type="number" inputMode="decimal" step="0.05" min={0} value={price || ''} onChange={(e) => setPrice(parseNum(e.target.value))} className="h-11 text-sm" placeholder="2.50" />
                </div>
                <div>
                  <label htmlFor="tile-box" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Tiles per Box</label>
                  <NumberInput id="tile-box" type="number" inputMode="numeric" step="1" min={1} value={perBox || ''} onChange={(e) => setPerBox(Math.max(1, Math.floor(parseNum(e.target.value))))} className="h-11 text-sm" placeholder="9" />
                </div>
              </div>

              {/* Waste */}
              <div>
                <label htmlFor="tile-waste" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Waste Allowance (%)</label>
                <NumberInput id="tile-waste" type="number" inputMode="decimal" step="1" min={0} value={waste || ''} onChange={(e) => setWaste(Math.max(0, parseNum(e.target.value)))} className="h-11 text-sm" placeholder="15" />
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {WASTE_CHIPS.map((p) => (
                    <Button key={p} type="button" variant={waste === p ? 'default' : 'secondary'} className="h-9 text-xs font-semibold" onClick={() => setWaste(p)}>
                      {p}%
                    </Button>
                  ))}
                </div>
              </div>

              {/* Layout */}
              <div>
                <label htmlFor="tile-layout" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Layout Pattern</label>
                <Select value={layout} onValueChange={setLayout}>
                  <SelectTrigger id="tile-layout" className="h-11 w-full text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {LAYOUTS.map((l) => (
                      <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">Diagonal and brick patterns create more offcuts — the multiplier adds those extra tiles for you.</p>
              </div>

              {/* Results / invalid state */}
              {calc ? (
                <>
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Tiles Needed</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtInt(calc.tilesWithWaste)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{fmtInt(calc.tilesBase)} base + {fmtInt(calc.spare)} spare</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Boxes to Buy</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtInt(calc.boxes)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{perBox} tiles per box</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Cost</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.cost)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{fmtInt(calc.tilesWithWaste)} × {fmtUSD(price)}</div>
                    </div>
                  </div>

                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    A <span className="font-bold text-foreground">{roomL} × {roomW} ft</span> room (<span className="font-bold text-foreground">{fmtInt(calc.areaSqFt)} sq ft</span>) with{' '}
                    <span className="font-bold text-foreground">{tileL} × {tileW} in</span> tiles needs{' '}
                    <span className="font-bold text-foreground">{fmtInt(calc.tilesBase)}</span> tiles base — with{' '}
                    <span className="font-bold text-foreground">{waste}% waste</span> and a{' '}
                    <span className="font-bold text-foreground">×{calc.mult} layout factor</span> that becomes{' '}
                    <span className="font-bold text-signal">{fmtInt(calc.tilesWithWaste)} tiles</span>, or{' '}
                    <span className="font-bold text-foreground">{fmtInt(calc.boxes)} boxes</span> for{' '}
                    <span className="font-bold text-signal">{fmtUSD(calc.cost)}</span>.
                  </p>
                </>
              ) : (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[12px] font-semibold leading-relaxed text-red-500">
                    Enter a room size, tile size and tiles-per-box greater than zero to see tiles, boxes and cost. Waste and price can be zero, but dimensions cannot.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {calc ? (
                <CompareBars
                  ariaLabel={`Bar chart: ${calc.tilesBase} base tiles versus ${calc.tilesWithWaste} tiles including waste and layout allowance`}
                  rows={[
                    { label: 'Base tiles', value: calc.tilesBase, formatted: fmtInt(calc.tilesBase), color: CHART_INK },
                    { label: 'With waste', value: calc.tilesWithWaste, formatted: fmtInt(calc.tilesWithWaste), color: CHART_SIGNAL },
                  ]}
                />
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Scale className="mx-auto mb-2 h-6 w-6 text-muted-foreground/50" />
                  <p className="text-[12px] text-muted-foreground">Enter valid room and tile dimensions to see the base-versus-waste comparison.</p>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the gap between the bars is your safety margin: spare tiles absorb cuts, breakage and future repairs.
            </p>
          </div>
        </div>
      }
    />
  );
}
