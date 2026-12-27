'use client';

import { useMemo, useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Hash, Sigma, Equal, Calculator } from '@/components/shared/sprite-icons';

/**
 * Big Number Calculator — exact BigInt arithmetic on two integer operands:
 *   + , − , ×  → single result
 *   ÷          → integer quotient (truncated toward zero) + exact remainder
 *                (BigInt % keeps the dividend's sign; B × q + r = A always)
 * Guards: /^[+-]?\d+$/ input, 2,000-digit cap per operand, division by zero.
 * Thousands grouping is done by string chunking from the right.
 */

interface Props { faqs: { q: string; a: string }[] }

const ZERO = BigInt(0);
const MAX_DIGITS = 2000;

function groupBigIntString(s: string): string {
  let sign = '';
  let digits = s;
  if (digits.startsWith('-')) { sign = '-'; digits = digits.slice(1); }
  else if (digits.startsWith('+')) { digits = digits.slice(1); }
  const parts: string[] = [];
  while (digits.length > 3) { parts.unshift(digits.slice(-3)); digits = digits.slice(0, -3); }
  parts.unshift(digits);
  return sign + parts.join(',');
}

function digitCount(s: string): number {
  return s.replace(/^[-+]/, '').length;
}

function signWord(n: bigint): string {
  if (n === ZERO) return 'Zero';
  return n > ZERO ? 'Positive' : 'Negative';
}

const FACT_NOTE: Record<string, string> = {
  add: 'Addition aligns digits column by column with carries — exact at any length.',
  sub: 'Subtraction borrows across columns exactly, preserving the true sign.',
  mul: 'Multiplication can roughly double the digit count — every partial product stays exact.',
  div: 'Quotient is truncated toward zero; the remainder keeps the dividend\u2019s sign and B × q + r = A holds exactly.',
};

const FEATURES = [
  { icon: Hash, title: 'Arbitrary Precision', desc: 'Built on JavaScript BigInt: 30-digit operands like 123,456,789,012,345,678,901,234,567,890 add digit-exactly — no 2^53 ceiling.' },
  { icon: Sigma, title: 'Four Operations', desc: 'Add, subtract, multiply, and divide (integer quotient with exact remainder). Division by zero is caught and flagged in red.' },
  { icon: Equal, title: 'Thousands Grouping', desc: 'Results print with comma chunking from the right — 1,111,111,110,111,111,111,011,111,111,100 — so digit counts stay readable at any size.' },
  { icon: Calculator, title: 'Result Facts Panel', desc: 'Live digit counts for both operands and the result, the result\u2019s sign, and which operand is larger — all updated as you type.' },
];

const HOW_IT_WORKS = [
  { icon: Hash, title: '1. Paste Two Integers', desc: 'Digits only, with an optional leading minus sign, up to 2,000 digits per operand.' },
  { icon: Sigma, title: '2. Pick the Operation', desc: 'Choose +, −, ×, or ÷ from the dropdown; division also reports the exact remainder.' },
  { icon: Equal, title: '3. Read the Grouped Result', desc: 'The exact answer appears with thousands separators, plus digit counts and a sign summary in the facts panel.' },
];

type Op = 'add' | 'sub' | 'mul' | 'div';

type BigRes =
  | 'empty'
  | 'invalid'
  | 'toolong'
  | 'divzero'
  | { kind: 'ok'; aStr: string; bStr: string; A: bigint; B: bigint; main: bigint; rem: bigint | null };

export default function BigNumberCalculatorClient({ faqs }: Props) {
  const [aStr, setAStr] = useState('123456789012345678901234567890');
  const [bStr, setBStr] = useState('987654321098765432109876543210');
  const [op, setOp] = useState<Op>('add');

  const res = useMemo<BigRes>(() => {
    const ta = aStr.trim();
    const tb = bStr.trim();
    if (ta === '' || tb === '') return 'empty';
    if (!/^[+-]?\d+$/.test(ta) || !/^[+-]?\d+$/.test(tb)) return 'invalid';
    if (ta.length > MAX_DIGITS + 1 || tb.length > MAX_DIGITS + 1) return 'toolong';
    const A = BigInt(ta);
    const B = BigInt(tb);
    if (op === 'div' && B === ZERO) return 'divzero';
    if (op === 'add') return { kind: 'ok', aStr: ta, bStr: tb, A, B, main: A + B, rem: null };
    if (op === 'sub') return { kind: 'ok', aStr: ta, bStr: tb, A, B, main: A - B, rem: null };
    if (op === 'mul') return { kind: 'ok', aStr: ta, bStr: tb, A, B, main: A * B, rem: null };
    const q = A / B;
    const r = A % B;
    return { kind: 'ok', aStr: ta, bStr: tb, A, B, main: q, rem: r };
  }, [aStr, bStr, op]);

  const inputCls = 'h-11 text-sm font-mono';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  const facts = (() => {
    if (typeof res === 'object' && res.kind === 'ok') {
      const dA = digitCount(res.aStr);
      const dB = digitCount(res.bStr);
      const dMain = digitCount(res.main.toString());
      const dRem = res.rem === null ? null : digitCount(res.rem.toString());
      const larger = res.A > res.B ? 'Operand A' : res.A < res.B ? 'Operand B' : 'Equal';
      return { dA, dB, dMain, dRem, larger, sign: signWord(res.main) };
    }
    return null;
  })();

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Big Number Calculator"
      seoTitle="Big Number Calculator"
      seoDescription="Exact BigInt arithmetic for integers far beyond the 64-bit float limit, with grouped output."
      icon={Hash}
      statusNote="100% on-device"
      tagline="Exact BigInt arithmetic for integers far beyond the 64-bit float limit."
      features={FEATURES}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Operand A */}
              <div>
                <label htmlFor="bignum-a" className={labelCls}>Operand A</label>
                <Input id="bignum-a" type="text" inputMode="numeric" autoComplete="off" className={inputCls} value={aStr} onChange={(e) => setAStr(e.target.value)} placeholder="e.g. 123456789012345678901234567890" aria-label="Operand A, a large integer" />
              </div>

              {/* Operand B */}
              <div>
                <label htmlFor="bignum-b" className={labelCls}>Operand B</label>
                <Input id="bignum-b" type="text" inputMode="numeric" autoComplete="off" className={inputCls} value={bStr} onChange={(e) => setBStr(e.target.value)} placeholder="e.g. 987654321098765432109876543210" aria-label="Operand B, a large integer" />
              </div>

              {/* Operation */}
              <div>
                <label htmlFor="bignum-op" className={labelCls}>Operation</label>
                <Select value={op} onValueChange={(v) => setOp(v as Op)}>
                  <SelectTrigger id="bignum-op" className="h-11 w-full text-sm" aria-label="Operation">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="add">Addition (+)</SelectItem>
                    <SelectItem value="sub">Subtraction (−)</SelectItem>
                    <SelectItem value="mul">Multiplication (×)</SelectItem>
                    <SelectItem value="div">Division (÷) — quotient and remainder</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {res === 'empty' && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Hash className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter two integers to compute exactly with BigInt.</p>
                </div>
              )}

              {(res === 'invalid' || res === 'toolong' || res === 'divzero') && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">
                    {res === 'invalid' && 'Digits only — a single leading minus (or plus) sign is allowed.'}
                    {res === 'toolong' && `Keep each operand under ${MAX_DIGITS.toLocaleString('en-US')} digits.`}
                    {res === 'divzero' && 'Division by zero is undefined.'}
                  </p>
                </div>
              )}

              {typeof res === 'object' && res.kind === 'ok' && (
                <>
                  {/* Big result */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                      {op === 'div' ? 'Quotient' : 'Result'}
                    </div>
                    <div className="font-mono text-xl sm:text-2xl font-bold text-signal leading-snug break-all">{groupBigIntString(res.main.toString())}</div>
                  </div>

                  {/* Remainder card for division */}
                  {res.rem !== null && (
                    <div className="rounded-lg border border-border/40 bg-muted/30 p-4 text-center">
                      <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Remainder</div>
                      <div className="font-mono text-lg sm:text-xl font-bold text-foreground leading-snug break-all">{groupBigIntString(res.rem.toString())}</div>
                      <div className="mt-2 inline-flex rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        ✓ B × quotient + remainder = A
                      </div>
                      <p className="mt-1.5 text-[10px] text-muted-foreground">Quotient is truncated toward zero; the remainder takes the dividend&apos;s sign.</p>
                    </div>
                  )}

                  {/* Stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Digits A</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{facts?.dA}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Digits B</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{facts?.dB}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Digits Result</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-signal">{facts?.dMain}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Sign</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground">{facts?.sign}</div>
                    </div>
                  </div>

                  {/* Note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {FACT_NOTE[op]} Ordinary numbers fail past <span className="font-bold text-foreground">2^53 − 1</span>; this runs on <span className="font-bold text-signal">BigInt</span>, so every digit is exact.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — result facts card */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Result Facts</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-2.5 py-2">
              {facts && typeof res === 'object' && res.kind === 'ok' ? (
                <>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-2.5">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Operand A</div>
                    <div className="mt-0.5 font-mono text-[12px] font-bold text-foreground break-all">{facts.dA.toLocaleString('en-US')} digits · {groupBigIntString(res.aStr.slice(0, 27))}{res.aStr.length > 27 ? '…' : ''}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-2.5">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Operand B</div>
                    <div className="mt-0.5 font-mono text-[12px] font-bold text-foreground break-all">{facts.dB.toLocaleString('en-US')} digits · {groupBigIntString(res.bStr.slice(0, 27))}{res.bStr.length > 27 ? '…' : ''}</div>
                  </div>
                  <div className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2.5">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Result</div>
                    <div className="mt-0.5 font-mono text-[12px] font-bold text-signal break-all">
                      {facts.dMain.toLocaleString('en-US')} digits{facts.dRem !== null ? ` · remainder ${facts.dRem.toLocaleString('en-US')} digits` : ''}
                    </div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-2.5">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Sign & Comparison</div>
                    <div className="mt-0.5 font-mono text-[12px] font-bold text-foreground">
                      {facts.sign} · {facts.larger === 'Equal' ? 'A = B' : `${facts.larger} is larger`}
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter two valid integers to see digit counts, sign, and comparison facts.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Digit counts update live — × can double the digit count, ÷ shrinks it, and the grouping keeps every result readable.
            </p>
          </div>
        </div>
      }
    />
  );
}
