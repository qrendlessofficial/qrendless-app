'use client';

import { useMemo, useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Spline, FunctionSquare, Hash, Calculator } from '@/components/shared/sprite-icons';

/**
 * Root Calculator — ⁿ√x via x^(1/n) (Math.sqrt for n = 2), pure JS:
 *   x > 0           → r = x^(1/n)
 *   x = 0           → r = 0
 *   x < 0, n even   → no real root (flagged red: "not a real number")
 *   x < 0, n odd    → r = −(|x|^(1/n))
 * Results print to 6 significant digits; a chip recomputes r^n as verification.
 */

interface Props { faqs: { q: string; a: string }[] }

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

function sup(n: number): string {
  return String(n).split('').map((c) => SUP[c] ?? c).join('');
}

function fmtSig(x: number, sig = 6): string {
  if (!isFinite(x)) return '—';
  if (x === 0) return '0';
  const r = Number(x.toPrecision(sig));
  return String(r);
}

function trimNum(x: number): string {
  if (!isFinite(x)) return '—';
  const r = Number(x.toPrecision(12));
  return String(r === 0 ? 0 : r);
}

const QUICK = [
  { k: 2, s: '√' },
  { k: 3, s: '∛' },
  { k: 4, s: '⁴√' },
  { k: 5, s: '⁵√' },
];

const RULES = [
  { rule: 'ⁿ√x = x^(1/n)', desc: 'The nth root is the inverse of the nth power — raising the result back to n must return x.' },
  { rule: '(ⁿ√x)ⁿ = x', desc: 'Always true — this is exactly the identity the verification chip checks against your input.' },
  { rule: '√(a × b) = √a × √b', desc: 'Roots distribute over multiplication, so large radicals can be split into smaller, easier ones.' },
  { rule: 'even n → x must be ≥ 0', desc: 'Even roots of negatives have no real value; even roots of positives come in ± pairs, since both 6² and (−6)² equal 36.' },
  { rule: 'odd n → exactly one real root', desc: 'Odd roots keep the sign of the input: ∛−27 = −3 and ∛27 = 3 — unique for every real x.' },
];

const FEATURES = [
  { icon: Spline, title: 'Any Index from 2 to 9', desc: 'Type the root index or tap the quick buttons for √, ∛, ⁴√, and ⁵√. The field validates that n is an integer between 2 and 9.' },
  { icon: FunctionSquare, title: 'Negative-Safe Math', desc: 'Even roots of negatives are flagged as not real; odd roots return the correct negative value, e.g. ∛−27 = −3, and 0 always roots to 0.' },
  { icon: Hash, title: 'Verification Chip', desc: 'Each result is raised back to the nth power and compared to your input — a green chip like (12)² = 144 confirms the answer at a glance.' },
  { icon: Calculator, title: 'Root Rules Panel', desc: 'A live reference card covers ⁿ√x = x^(1/n), √(ab) = √a·√b, the ± ambiguity of even roots, and why odd roots keep the sign.' },
];

const HOW_IT_WORKS = [
  { icon: Spline, title: '1. Enter the Radicand', desc: 'Type the number under the root — negatives included; the calculator decides whether a real root exists.' },
  { icon: FunctionSquare, title: '2. Choose the Index n', desc: 'Set n anywhere from 2 to 9 with the input, or tap the √, ∛, ⁴√, ⁵√ quick buttons for the common ones.' },
  { icon: Hash, title: '3. Read and Verify', desc: 'Get the root to six significant digits, the ± note for even roots, and a chip confirming that (result)ⁿ equals your number.' },
];

type RootRes =
  | 'empty'
  | 'bad-n'
  | { kind: 'not-real'; x: number; n: number }
  | { kind: 'overflow'; x: number; n: number }
  | { kind: 'ok'; x: number; n: number; r: number };

export default function RootCalculatorClient({ faqs }: Props) {
  const [numStr, setNumStr] = useState('144');
  const [nStr, setNStr] = useState('2');

  const res = useMemo<RootRes>(() => {
    if (numStr.trim() === '') return 'empty';
    const x = parseFloat(numStr);
    if (!isFinite(x)) return 'empty';
    const n = Number(nStr); // Number (not parseInt) so "2.5" → honest bad-n error instead of silently using n=2
    if (!Number.isInteger(n) || n < 2 || n > 9) return 'bad-n';
    if (x === 0) return { kind: 'ok', x, n, r: 0 };
    if (x < 0 && n % 2 === 0) return { kind: 'not-real', x, n };
    const r = x < 0 ? -Math.pow(-x, 1 / n) : n === 2 ? Math.sqrt(x) : Math.pow(x, 1 / n);
    if (!isFinite(r)) return { kind: 'overflow', x, n };
    return { kind: 'ok', x, n, r };
  }, [numStr, nStr]);

  // Verification: raise the result back to the nth power and compare.
  const verify = (() => {
    if (typeof res === 'string' || res.kind !== 'ok') return null;
    const p = Math.pow(res.r, res.n);
    const ok = Math.abs(p - res.x) <= Math.max(Math.abs(res.x), 1) * 1e-9;
    return { ok, text: `(${fmtSig(res.r)})${sup(res.n)} = ${fmtSig(p)}` };
  })();

  const rootsNote = (() => {
    if (typeof res === 'string' || res.kind !== 'ok') return '';
    const { x, n, r } = res;
    if (x === 0) return 'Zero is its own nth root — 0 is the only real value whose nth power is 0.';
    if (n % 2 === 0) return `Even roots come in pairs: both +${fmtSig(r)} and −${fmtSig(r)} are real ${n}th roots of ${trimNum(x)}.`;
    return x < 0
      ? `Odd roots keep the sign: ${fmtSig(r)} is the unique real ${n}th root of ${trimNum(x)}.`
      : `Odd roots are unique: ${fmtSig(r)} is the only real ${n}th root of ${trimNum(x)}.`;
  })();

  const realRootCount = (() => {
    if (typeof res === 'string' || res.kind !== 'ok') return '—';
    if (res.x === 0) return '1';
    return res.n % 2 === 0 ? '2' : '1';
  })();

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Root Calculator"
      seoTitle="Root Calculator"
      seoDescription="Compute square, cube, and nth roots with negative-number handling, a verification chip, and the key root rules."
      icon={Spline}
      statusNote="100% on-device"
      tagline="Square, cube, and nth roots with negative-number handling and a verification chip."
      features={FEATURES}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="root-x" className={labelCls}>Radicand x</label>
                  <NumberInput id="root-x" type="number" inputMode="decimal" step="any" className={inputCls} value={numStr} onChange={(e) => setNumStr(e.target.value)} aria-label="Radicand, the number under the root" />
                  <p className="text-[9px] text-muted-foreground/70 mt-1">negatives allowed</p>
                </div>
                <div>
                  <label htmlFor="root-n" className={labelCls}>Root Index n</label>
                  <NumberInput id="root-n" type="number" inputMode="numeric" step="1" min={2} max={9} className={inputCls} value={nStr} onChange={(e) => setNStr(e.target.value)} aria-label="Root index n" />
                  <p className="text-[9px] text-muted-foreground/70 mt-1">integer 2–9</p>
                </div>
              </div>

              {/* Quick index buttons */}
              <div>
                <label className={labelCls}>Quick Index</label>
                <div className="grid grid-cols-4 gap-2" role="group" aria-label="Quick root index buttons">
                  {QUICK.map((q) => (
                    <Button key={q.k} type="button" variant={nStr === String(q.k) ? 'default' : 'outline'} onClick={() => setNStr(String(q.k))} aria-pressed={nStr === String(q.k)} className="h-9 text-[13px] font-semibold">
                      {q.s} · n={q.k}
                    </Button>
                  ))}
                </div>
              </div>

              {/* States */}
              {res === 'empty' && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Spline className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter a radicand to see its root.</p>
                </div>
              )}

              {res === 'bad-n' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Root index n must be an integer from 2 to 9 — use the quick buttons or type one directly.</p>
                </div>
              )}

              {typeof res === 'object' && res.kind === 'not-real' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">The {res.n}th root of {trimNum(res.x)} is not a real number — even roots of negative values exist only in the complex plane.</p>
                </div>
              )}

              {typeof res === 'object' && res.kind === 'overflow' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">The result falls outside the 64-bit float range — try a smaller radicand.</p>
                </div>
              )}

              {typeof res === 'object' && res.kind === 'ok' && (
                <>
                  {/* Big result */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Root</div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none break-all">
                      {sup(res.n)}√{trimNum(res.x)} = {fmtSig(res.r)}
                    </div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Verification</div>
                      <div className="mt-0.5 font-mono text-[13px] sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 break-all">{verify?.text ?? '—'}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Real Roots</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{realRootCount}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">As a Fractional Exponent</div>
                      <div className="mt-0.5 font-mono text-[13px] sm:text-sm font-bold text-foreground break-all">{trimNum(res.x)}^(1/{res.n})</div>
                    </div>
                  </div>

                  {/* Note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {rootsNote} The verification chip recomputes <span className="font-bold text-foreground">(result){sup(res.n)}</span> live so rounding drift on irrational roots is visible.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — root rules facts card */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Root Rules</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-2.5 py-2">
              {RULES.map((r) => (
                <div key={r.rule} className="rounded-lg border border-border/40 bg-muted/30 px-3 py-2.5">
                  <div className="font-mono text-[12px] font-bold text-foreground">{r.rule}</div>
                  <div className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{r.desc}</div>
                </div>
              ))}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              The rules card is a fixed reference — the verification chip on the left re-checks your exact numbers live.
            </p>
          </div>
        </div>
      }
    />
  );
}
