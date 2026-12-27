'use client';

import { useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Gamepad2, Sparkles, Hash, RefreshCcw } from '@/components/shared/sprite-icons';

/**
 * Dice Roller — 100% browser-based pure JS randomness (no server, no Canvas, no API).
 *
 * Uniform die roll via rejection sampling over crypto.getRandomValues:
 *   range = 2^32; limit = range - (range mod faces)   // largest multiple of faces
 *   draw v from [0, 2^32) until v < limit; face = (v mod faces) + 1
 * Total = sum(dice) + modifier;  Average roll = sum(dice) / count (modifier excluded).
 */

interface Roll {
  at: string;
  label: string;
  dice: number[];
  mod: number;
  sum: number;
  total: number;
}

const DICE = [
  { faces: 4, label: 'd4' },
  { faces: 6, label: 'd6' },
  { faces: 8, label: 'd8' },
  { faces: 10, label: 'd10' },
  { faces: 12, label: 'd12' },
  { faces: 20, label: 'd20' },
  { faces: 100, label: 'd100' },
] as const;

const MAX_DICE = 20;
const HISTORY_LEN = 5;

function rollDie(faces: number): number {
  const range = 4294967296; // 2^32 — the whole Uint32 space
  const limit = range - (range % faces); // largest multiple of `faces` (no modulo bias)
  const buf = new Uint32Array(1);
  let v = 0;
  do {
    crypto.getRandomValues(buf);
    v = buf[0];
  } while (v >= limit);
  return (v % faces) + 1;
}

function fmtSigned(n: number): string {
  if (!isFinite(n)) return '0';
  return n > 0 ? `+${n}` : `${n}`;
}

function fmtNum(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return n.toFixed(2).replace(/\.00$/, '');
}

const HOW_IT_WORKS = [
  { icon: Gamepad2, title: '1. Pick Your Dice', desc: 'Choose d4 through d100 and set how many dice to throw (1-20).' },
  { icon: Hash, title: '2. Add a Modifier', desc: 'Optional bonus or penalty applied once to the total — leave +0 to skip.' },
  { icon: RefreshCcw, title: '3. Roll and Read', desc: 'Hit Roll: every die appears as a chip, with the total, modifier and average.' },
];

export default function DiceRollerClient({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [diceType, setDiceType] = useState<string>('6');
  const [count, setCount] = useState<number>(2);
  const [modifier, setModifier] = useState<number>(0);
  const [current, setCurrent] = useState<Roll | null>(null);
  const [history, setHistory] = useState<Roll[]>([]);

  const faces = Number(diceType) || 6;
  const label = DICE.find((d) => d.faces === faces)?.label ?? `d${faces}`;
  const expected = (faces + 1) / 2;

  const doRoll = () => {
    const n = Math.min(MAX_DICE, Math.max(1, Math.floor(count || 1)));
    const mod = isFinite(modifier) ? Math.trunc(modifier) : 0;
    const dice: number[] = [];
    for (let i = 0; i < n; i++) dice.push(rollDie(faces));
    const sum = dice.reduce((a, b) => a + b, 0);
    const roll: Roll = {
      at: new Date().toISOString(),
      label: `${n}×${label}`,
      dice,
      mod,
      sum,
      total: sum + mod,
    };
    setCurrent(roll);
    setHistory((h) => [roll, ...h].slice(0, HISTORY_LEN));
  };

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  return (
    <GeneratorToolShell toolFirst={true} bareTool={true}
      title="Dice Roller"
      seoTitle="Dice Roller"
      seoDescription="Free dice roller with cryptographically fair randomness. Roll d4, d6, d8, d10, d12, d20 or d100 — up to 20 dice plus a modifier — and see each die, the total and the average, with a five-roll history."
      icon={Gamepad2}
      statusNote="100% on-device"
      tagline="Cryptographically fair dice from d4 to d100, with totals, averages and history."
      features={[
        { icon: Gamepad2, title: 'Seven Dice Types', desc: 'd4, d6, d8, d10, d12, d20 and d100 in one selector — enough for tabletop RPGs, board games and probability demos.' },
        { icon: Sparkles, title: 'Crypto-Grade Fairness', desc: 'Rolls use rejection sampling over crypto.getRandomValues, so every face is exactly 1-in-N with zero modulo bias — fairer than worn physical dice.' },
        { icon: Hash, title: 'Modifier Math', desc: 'Add a D&D-style bonus or penalty (+2 damage, −1 curse) to the total; the raw dice sum and average stay visible for comparison.' },
        { icon: RefreshCcw, title: 'Roll History', desc: 'The last 5 rolls stay on screen, newest first, so you can sanity-check long-run averages against the expected value.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Dice type */}
              <div>
                <label htmlFor="dice-type" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Dice Type</label>
                <Select value={diceType} onValueChange={setDiceType}>
                  <SelectTrigger id="dice-type" className="h-11 w-full text-sm" aria-label="Dice type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DICE.map((d) => (
                      <SelectItem key={d.faces} value={String(d.faces)}>{d.label} — 1 to {d.faces}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Number of dice */}
              <div>
                <label htmlFor="dice-count" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Number of Dice (1-{MAX_DICE})</label>
                <div className="flex items-center gap-2">
                  <Button type="button" variant="outline" size="sm" className="h-11 w-11 p-0 text-lg" onClick={() => setCount(Math.max(1, (count || 1) - 1))} aria-label="Fewer dice">−</Button>
                  <NumberInput
                    id="dice-count"
                    type="number" inputMode="numeric" min={1} max={MAX_DICE}
                    value={count || ''}
                    onChange={(e) => setCount(Math.min(MAX_DICE, Math.max(1, Math.floor(parseNum(e.target.value) || 1))))}
                    className="text-center font-semibold"
                    placeholder="2"
                  />
                  <Button type="button" variant="outline" size="sm" className="h-11 w-11 p-0 text-lg" onClick={() => setCount(Math.min(MAX_DICE, (count || 1) + 1))} aria-label="More dice">+</Button>
                </div>
              </div>

              {/* Modifier */}
              <div>
                <label htmlFor="dice-modifier" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Modifier (added to total)</label>
                <NumberInput
                  id="dice-modifier"
                  type="number" inputMode="numeric" step={1}
                  value={modifier || ''}
                  onChange={(e) => setModifier(Math.trunc(parseNum(e.target.value)))}
                  className="h-11 text-sm"
                  placeholder="+0"
                />
              </div>

              {/* Roll button */}
              <Button type="button" className="h-12 w-full text-sm font-bold gap-2" onClick={doRoll}>
                <RefreshCcw className="h-4 w-4" aria-hidden="true" />
                Roll {count || 1}×{label}{modifier ? fmtSigned(modifier) : ''}
              </Button>

              {/* Current roll */}
              {current === null ? (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Gamepad2 className="mx-auto h-7 w-7 text-muted-foreground/50" aria-hidden="true" />
                  <p className="mt-2 text-[12px] text-muted-foreground">No rolls yet — press Roll to throw {count || 1} {label} with crypto-grade fairness.</p>
                </div>
              ) : (
                <div className="space-y-3 border-t border-border pt-4">
                  <div className="flex flex-wrap gap-1.5" aria-label={`Dice results: ${current.dice.join(', ')}`}>
                    {current.dice.map((v, i) => (
                      <span key={`${current.at}-${i}`} className="rounded-md border border-border/60 bg-muted/40 px-2.5 py-1 font-mono text-sm font-bold tabular-nums text-foreground">{v}</span>
                    ))}
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-signal tabular-nums">{current.total}</div>
                      <div className="text-[9px] text-muted-foreground/70">{current.mod ? `${current.sum} ${fmtSigned(current.mod)}` : 'dice only'}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Dice Sum</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{current.sum}</div>
                      <div className="text-[9px] text-muted-foreground/70">before modifier</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Modifier</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtSigned(current.mod)}</div>
                      <div className="text-[9px] text-muted-foreground/70">applied once</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Avg Roll</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(current.sum / current.dice.length)}</div>
                      <div className="text-[9px] text-muted-foreground/70">expected {fmtNum(expected)}</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Rolled <span className="font-bold text-foreground">{current.label}</span>:{' '}
                    <span className="font-mono text-foreground">{current.dice.join(' · ')}</span>
                    {current.mod ? <> with <span className="font-bold text-foreground">{fmtSigned(current.mod)}</span></> : null} ={' '}
                    <span className="font-bold text-signal">{current.total}</span>. The average die showed{' '}
                    <span className="font-bold text-foreground">{fmtNum(current.sum / current.dice.length)}</span> against an expected{' '}
                    <span className="font-bold text-foreground">{fmtNum(expected)}</span>.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — history + distribution note */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Roll History</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-start py-2">
              {history.length === 0 ? (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <RefreshCcw className="mx-auto h-7 w-7 text-muted-foreground/50" aria-hidden="true" />
                  <p className="mt-2 text-[12px] text-muted-foreground">Your last 5 rolls will appear here, most recent first.</p>
                </div>
              ) : (
                <ol className="space-y-2" aria-label="Last five rolls, most recent first">
                  {history.map((r, i) => (
                    <li
                      key={`${r.at}-${i}`}
                      className={`flex items-baseline justify-between gap-3 rounded-lg border px-3 py-2 ${
                        i === 0 ? 'border-signal/40 bg-signal/5' : 'border-border/40 bg-muted/20'
                      }`}
                    >
                      <span className="min-w-0 break-all font-mono text-[11px] text-muted-foreground">
                        {r.label}: {r.dice.join(' · ')}
                      </span>
                      <span className={`shrink-0 font-mono text-[13px] font-bold tabular-nums ${i === 0 ? 'text-signal' : 'text-foreground'}`}>
                        {r.mod ? `${r.sum}${fmtSigned(r.mod)} → ${r.total}` : r.total}
                      </span>
                    </li>
                  ))}
                </ol>
              )}

              {/* Distribution note card */}
              <div className="mt-4 rounded-lg border border-border/40 bg-muted/30 p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-signal" aria-hidden="true" />
                  Fairness of the dice
                </div>
                <div className="mt-2.5 space-y-1">
                  {DICE.map((d) => (
                    <div
                      key={d.faces}
                      className={`flex items-baseline justify-between rounded px-2 py-1 font-mono text-[11px] tabular-nums ${
                        d.faces === faces ? 'bg-muted/70 font-bold text-foreground' : 'text-muted-foreground'
                      }`}
                    >
                      <span>{d.label}</span>
                      <span>expected avg {(d.faces + 1) / 2}</span>
                      <span className="text-muted-foreground/70">1 in {d.faces} per face</span>
                    </div>
                  ))}
                </div>
                <p className="mt-2.5 text-[11px] leading-relaxed text-muted-foreground">
                  Every face of a fair die is equally likely, so the long-run average is <span className="font-bold text-signal">(faces + 1) ÷ 2</span> — 3.5 for a d6, 10.5 for a d20. Watch your history: averages drift toward that number as rolls accumulate.
                </p>
              </div>
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Newest roll highlighted. History is capped at five rolls and lives only in this tab — refresh wipes it.
            </p>
          </div>
        </div>
      }
    />
  );
}
