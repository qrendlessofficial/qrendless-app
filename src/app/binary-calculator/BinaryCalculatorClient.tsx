'use client';

import { useMemo, useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Binary, Hash, Equal, Calculator } from '@/components/shared/sprite-icons';

/**
 * Binary Calculator — base-2 arithmetic with exact BigInt math. No libraries.
 *
 *   parse  : strict /^[01]+$/ after stripping spaces, underscores, 0b prefix
 *   ops    : +, −, × and ÷ (÷ → quotient + remainder, truncating toward zero)
 *   output : binary (primary), decimal, hexadecimal; bit counts for operands
 *
 * Negative results are sign-magnitude (−binary), NOT two's complement.
 * Guards: empty/invalid strings and division by zero → red invalid state.
 */

type Op = 'add' | 'sub' | 'mul' | 'div';

const OPS: { value: Op; label: string; sym: string }[] = [
  { value: 'add', label: 'Addition (+)', sym: '+' },
  { value: 'sub', label: 'Subtraction (−)', sym: '−' },
  { value: 'mul', label: 'Multiplication (×)', sym: '×' },
  { value: 'div', label: 'Division (÷, quotient + remainder)', sym: '÷' },
];

function parseBinary(s: string): bigint | null {
  const clean = s.trim().replace(/[\s_]/g, '').replace(/^0b/i, '');
  if (clean === '' || !/^[01]+$/.test(clean)) return null;
  return BigInt('0b' + clean);
}

const toBin = (n: bigint) => (n < 0n ? '−' + (-n).toString(2) : n.toString(2));
const toHex = (n: bigint) => (n < 0n ? '−0x' + (-n).toString(16).toUpperCase() : '0x' + n.toString(16).toUpperCase());
const bitLen = (n: bigint) => (n === 0n ? 1 : (n < 0n ? -n : n).toString(2).length);

type BinResult =
  | { ok: false; aValid: boolean; bValid: boolean; divZero: boolean }
  | { ok: true; A: bigint; B: bigint; value: bigint; remainder: bigint | null; sym: string; note: string };

/** Schoolbook column addition of two non-negative binary strings (≤ 16 bits each). */
function buildColumnAddition(a: bigint, b: bigint) {
  const as = a.toString(2);
  const bs = b.toString(2);
  const n = Math.max(as.length, bs.length);
  if (n > 16) return null;
  const A = as.padStart(n, '0').split('');
  const B = bs.padStart(n, '0').split('');
  const digits: string[] = new Array(n).fill('0');
  const carryOut: number[] = new Array(n).fill(0);
  let carry = 0;
  for (let i = n - 1; i >= 0; i--) {
    const sum = (A[i] === '1' ? 1 : 0) + (B[i] === '1' ? 1 : 0) + carry;
    digits[i] = sum % 2 === 1 ? '1' : '0';
    carry = sum >= 2 ? 1 : 0;
    carryOut[i] = carry;
  }
  const carryIn: string[] = new Array(n).fill('');
  for (let i = 0; i < n - 1; i++) carryIn[i] = carryOut[i + 1] === 1 ? '1' : '';
  return { n, A, B, digits, carryIn, overflow: carryOut[0] === 1 };
}

interface Props {
  faqs: { q: string; a: string }[];
}

export default function BinaryCalculatorClient({ faqs }: Props) {
  const [aStr, setAStr] = useState('1010');
  const [bStr, setBStr] = useState('1011');
  const [op, setOp] = useState<Op>('add');

  const result = useMemo<BinResult>(() => {
    const A = parseBinary(aStr);
    const B = parseBinary(bStr);
    if (A === null || B === null) {
      return { ok: false, aValid: A !== null, bValid: B !== null, divZero: false };
    }
    if (op === 'div' && B === 0n) {
      return { ok: false, aValid: true, bValid: true, divZero: true };
    }
    const sym = OPS.find((o) => o.value === op)?.sym ?? '+';
    const value = op === 'add' ? A + B : op === 'sub' ? A - B : op === 'mul' ? A * B : A / B;
    const remainder = op === 'div' ? A % B : null;
    const note =
      op === 'div'
        ? `Check: ${toBin(value)} × ${toBin(B)} + ${toBin(remainder ?? 0n)} = ${toBin(A)} (quotient × divisor + remainder = dividend).`
        : `In decimal: ${A.toString()} ${sym} ${B.toString()} = ${value.toString()}.`;
    return { ok: true, A, B, value, remainder, sym, note };
  }, [aStr, bStr, op]);

  const demo = result.ok ? buildColumnAddition(result.A, result.B) : null;
  const RULES = ['0 + 0 = 0', '0 + 1 = 1', '1 + 0 = 1', '1 + 1 = 10 (carry 1)', '1 + 1 + 1 = 11 (carry 1)'];

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';
  const cellCls = 'text-center font-mono text-sm leading-6';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Binary Calculator"
      seoTitle="Binary Calculator"
      seoDescription="Binary +, −, ×, ÷ with results in binary, decimal, and hex, bit-width notes, and live column addition."
      icon={Binary}
      statusNote="100% on-device"
      tagline="Binary arithmetic with decimal and hex output, bit widths, and column-addition carries."
      features={[
        {
          icon: Binary,
          title: 'Four Operations, Exact',
          desc: 'Add, subtract, multiply, and divide with native BigInt — arbitrary-length operands with no 32/64-bit overflow and no float rounding.',
        },
        {
          icon: Hash,
          title: 'Three Bases at Once',
          desc: 'Every result is shown in binary (large), decimal, and hexadecimal, with bit counts for both operands and the result.',
        },
        {
          icon: Equal,
          title: 'Division With Remainder',
          desc: '÷ returns quotient and remainder (truncating toward zero), plus a quotient × divisor + remainder = dividend verification line.',
        },
        {
          icon: Calculator,
          title: 'Column-Addition Demo',
          desc: 'The right panel replays schoolbook column addition on your operands — carries light up as columns overflow past 1.',
        },
      ]}
      faqs={faqs}
      howItWorks={[
        {
          icon: Hash,
          title: '1. Enter Two Binary Strings',
          desc: 'Digits 0 and 1 only; spaces and underscores are ignored and a 0b prefix is accepted. Invalid characters get flagged in red.',
        },
        {
          icon: Equal,
          title: '2. Pick an Operation',
          desc: 'Choose +, −, ×, or ÷. Division reports quotient and remainder instead of a fraction.',
        },
        {
          icon: Calculator,
          title: '3. Read Binary, Decimal & Hex',
          desc: 'The result appears in all three bases with a bit-width note, and the column-addition panel shows how the carries formed.',
        },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls} htmlFor="bin-a">Operand A (binary)</label>
                  <Input
                    id="bin-a"
                    type="text"
                    inputMode="text"
                    autoComplete="off"
                    spellCheck={false}
                    value={aStr}
                    onChange={(e) => setAStr(e.target.value)}
                    className={inputCls + ' font-mono' + (result.ok || result.aValid ? '' : ' border-red-500/60 focus-visible:ring-red-500')}
                    aria-invalid={result.ok ? false : !result.aValid}
                  />
                  <p className="mt-1 text-[9px] text-muted-foreground/70">digits 0–1 only</p>
                </div>
                <div>
                  <label className={labelCls} htmlFor="bin-b">Operand B (binary)</label>
                  <Input
                    id="bin-b"
                    type="text"
                    inputMode="text"
                    autoComplete="off"
                    spellCheck={false}
                    value={bStr}
                    onChange={(e) => setBStr(e.target.value)}
                    className={inputCls + ' font-mono' + (result.ok || result.bValid ? '' : ' border-red-500/60 focus-visible:ring-red-500')}
                    aria-invalid={result.ok ? false : !result.bValid}
                  />
                  <p className="mt-1 text-[9px] text-muted-foreground/70">digits 0–1 only</p>
                </div>
              </div>

              {/* Operation */}
              <div>
                <label className={labelCls} htmlFor="bin-op">Operation</label>
                <Select value={op} onValueChange={(v) => setOp(v as Op)}>
                  <SelectTrigger id="bin-op" className={inputCls} aria-label="Binary operation">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {OPS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Invalid state */}
              {result && !result.ok && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">
                    {result.divZero
                      ? 'Division by zero is undefined.'
                      : 'Binary numbers may only contain the digits 0 and 1 (spaces and underscores are ignored).'}
                  </p>
                </div>
              )}

              {/* Result */}
              {result && result.ok && (
                <>
                  {/* Primary binary result */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Result — Binary ({result.sym})
                    </div>
                    <div className="font-mono text-2xl sm:text-3xl font-bold leading-tight text-foreground break-all">
                      {toBin(result.value)}
                      <span className="text-sm font-semibold text-muted-foreground">₂</span>
                    </div>
                  </div>

                  {/* Decimal / hex / bits stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Decimal</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{result.value.toString()}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Hexadecimal</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{toHex(result.value)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Bits — Result</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{bitLen(result.value)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Bits — A / B</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">
                        {bitLen(result.A)} / {bitLen(result.B)}
                      </div>
                    </div>
                    {result.remainder !== null && (
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3 sm:col-span-2">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Remainder (binary · decimal)</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">
                          {toBin(result.remainder)} · {result.remainder.toString()}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bit-width note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Operand A = <span className="font-mono font-bold text-foreground">{toBin(result.A)}₂</span> ({bitLen(result.A)} bits, decimal {result.A.toString()}) · Operand B ={' '}
                    <span className="font-mono font-bold text-foreground">{toBin(result.B)}₂</span> ({bitLen(result.B)} bits, decimal {result.B.toString()}) · Result = {bitLen(result.value)} bits.{' '}
                    <span className="font-bold text-signal">BigInt arithmetic</span> — exact at any length, no 32/64-bit overflow. {result.note}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — binary column-addition explanation card */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Binary Column Addition</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {demo ? (
                <div className="flex flex-col items-center gap-4">
                  <div
                    className="inline-grid"
                    style={{ gridTemplateColumns: `3.25rem repeat(${demo.n + 1}, 1.5rem)` }}
                    role="img"
                    aria-label={`Column addition of ${demo.A.join('')} and ${demo.B.join('')} equals ${demo.digits.join('')}${demo.overflow ? ' with a final carry' : ''}, carries shown above each column`}
                  >
                    {/* carry row */}
                    <span />
                    <span className={cellCls} />
                    {demo.carryIn.map((c, i) => (
                      <span key={`c${i}`} className={cellCls + (c ? ' font-bold text-signal' : '')}>{c}</span>
                    ))}
                    {/* A row */}
                    <span className="pr-1 text-right text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">A</span>
                    <span className={cellCls} />
                    {demo.A.map((d, i) => (
                      <span key={`a${i}`} className={cellCls + ' text-muted-foreground'}>{d}</span>
                    ))}
                    {/* B row */}
                    <span className="pr-1 text-right text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">B</span>
                    <span className={cellCls} />
                    {demo.B.map((d, i) => (
                      <span key={`b${i}`} className={cellCls + ' text-muted-foreground'}>{d}</span>
                    ))}
                    <div className="my-1 h-px bg-border" style={{ gridColumn: '1 / -1' }} />
                    {/* sum row */}
                    <span className="pr-1 text-right text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Sum</span>
                    <span className={cellCls + ' font-bold text-foreground'}>{demo.overflow ? '1' : ''}</span>
                    {demo.digits.map((d, i) => (
                      <span key={`d${i}`} className={cellCls + ' font-bold text-foreground'}>{d}</span>
                    ))}
                  </div>
                  <div className="flex max-w-full flex-wrap justify-center gap-1.5">
                    {RULES.map((r) => (
                      <span key={r} className="rounded-md border border-border/60 bg-muted/40 px-2 py-1 font-mono text-[10px] font-semibold text-muted-foreground">
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border/60 px-4 py-6 text-center">
                  <p className="text-[12px] leading-relaxed text-muted-foreground">
                    Align both numbers on the right, then add column by column from the least-significant bit: 1 + 1 = 10 —
                    write 0 and carry 1 into the next column. Enter valid operands up to 16 bits each to replay the
                    column method live on your own numbers.
                  </p>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Orange digits are carries generated as each column overflows past 1 — base 2 overflows every two, not every ten.
            </p>
          </div>
        </div>
      }
    />
  );
}
