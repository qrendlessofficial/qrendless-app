'use client';

import { useMemo, useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Code2, Hash, Equal, Calculator } from '@/components/shared/sprite-icons';

/**
 * Hex Calculator — base-16 arithmetic + four-base converter. Exact BigInt.
 *
 *   parse  : strict /^[0-9a-f]+$/i after stripping spaces, underscores, 0x prefix
 *   ops    : +, −, × and ÷ (÷ → quotient + remainder, truncating toward zero)
 *   output : hex (primary), decimal, binary, octal — all with base prefixes
 *   converter : one value entered as hex/dec/bin/oct → shown in all four bases
 *
 * Inputs are unsigned. Guards: invalid characters and ÷ by 0 → red state / "—".
 */

type Op = 'add' | 'sub' | 'mul' | 'div';
type ConvBase = 'hex' | 'dec' | 'bin' | 'oct';

const OPS: { value: Op; label: string; sym: string }[] = [
  { value: 'add', label: 'Addition (+)', sym: '+' },
  { value: 'sub', label: 'Subtraction (−)', sym: '−' },
  { value: 'mul', label: 'Multiplication (×)', sym: '×' },
  { value: 'div', label: 'Division (÷, quotient + remainder)', sym: '÷' },
];

const CONV_BASES: { value: ConvBase; label: string }[] = [
  { value: 'hex', label: 'Input is Hex' },
  { value: 'dec', label: 'Input is Decimal' },
  { value: 'bin', label: 'Input is Binary' },
  { value: 'oct', label: 'Input is Octal' },
];

const HEX_DIGITS = '0123456789ABCDEF'.split('');

function parseHex(s: string): bigint | null {
  const clean = s.trim().replace(/[\s_]/g, '').replace(/^0x/i, '');
  if (clean === '' || !/^[0-9a-f]+$/i.test(clean)) return null;
  return BigInt('0x' + clean);
}

function parseByBase(s: string, base: ConvBase): bigint | null {
  const clean = s.trim().replace(/[\s_]/g, '').replace(/^(0x|0b|0o)/i, '');
  if (clean === '') return null;
  const pat: Record<ConvBase, RegExp> = { hex: /^[0-9a-f]+$/i, dec: /^[0-9]+$/, bin: /^[01]+$/, oct: /^[0-7]+$/ };
  if (!pat[base].test(clean)) return null;
  const prefix: Record<ConvBase, string> = { hex: '0x', dec: '', bin: '0b', oct: '0o' };
  return BigInt(prefix[base] + clean);
}

const fHex = (n: bigint) => (n < 0n ? '−0x' + (-n).toString(16).toUpperCase() : '0x' + n.toString(16).toUpperCase());
const fBin = (n: bigint) => (n < 0n ? '−0b' + (-n).toString(2) : '0b' + n.toString(2));
const fOct = (n: bigint) => (n < 0n ? '−0o' + (-n).toString(8) : '0o' + n.toString(8));

type HexResult =
  | { ok: false; aValid: boolean; bValid: boolean; divZero: boolean }
  | { ok: true; A: bigint; B: bigint; value: bigint; remainder: bigint | null; sym: string };

interface Props {
  faqs: { q: string; a: string }[];
}

export default function HexCalculatorClient({ faqs }: Props) {
  const [aStr, setAStr] = useState('1A');
  const [bStr, setBStr] = useState('2F');
  const [op, setOp] = useState<Op>('add');
  const [convStr, setConvStr] = useState('1A');
  const [convBase, setConvBase] = useState<ConvBase>('hex');

  const result = useMemo<HexResult>(() => {
    const A = parseHex(aStr);
    const B = parseHex(bStr);
    if (A === null || B === null) {
      return { ok: false, aValid: A !== null, bValid: B !== null, divZero: false };
    }
    if (op === 'div' && B === 0n) {
      return { ok: false, aValid: true, bValid: true, divZero: true };
    }
    const sym = OPS.find((o) => o.value === op)?.sym ?? '+';
    const value = op === 'add' ? A + B : op === 'sub' ? A - B : op === 'mul' ? A * B : A / B;
    const remainder = op === 'div' ? A % B : null;
    return { ok: true, A, B, value, remainder, sym };
  }, [aStr, bStr, op]);

  const conv = useMemo<{ ok: true; value: bigint } | { ok: false }>(() => {
    const v = parseByBase(convStr, convBase);
    return v === null ? { ok: false } : { ok: true, value: v };
  }, [convStr, convBase]);

  const usedDigits = useMemo(() => {
    const set = new Set<string>();
    for (const ch of (aStr + bStr).toUpperCase()) {
      if (/[0-9A-F]/.test(ch)) set.add(ch);
    }
    return set;
  }, [aStr, bStr]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Hex Calculator"
      seoTitle="Hex Calculator"
      seoDescription="Hexadecimal +, −, ×, ÷ with hex, decimal, binary, and octal output, plus a four-base converter."
      icon={Code2}
      statusNote="100% on-device"
      tagline="Hexadecimal arithmetic with hex, decimal, binary, and octal output plus a base converter."
      features={[
        {
          icon: Code2,
          title: 'Hex In, Four Bases Out',
          desc: 'Enter two hex values and an operation; the result is shown simultaneously in hex, decimal, binary, and octal with base prefixes.',
        },
        {
          icon: Hash,
          title: 'Exact BigInt Math',
          desc: 'No 32-bit wrapping: operands of any length compute exactly, and ÷ reports quotient plus remainder so the split is verifiable.',
        },
        {
          icon: Equal,
          title: 'Built-in Base Converter',
          desc: 'Type one value as hex, decimal, binary, or octal and instantly see it in the other three bases — prefixes optional.',
        },
        {
          icon: Calculator,
          title: '0–F Digit Table',
          desc: 'A live reference card of all sixteen hex digits with decimal and binary equivalents; digits used in your operands are highlighted.',
        },
      ]}
      faqs={faqs}
      howItWorks={[
        {
          icon: Hash,
          title: '1. Enter Two Hex Values',
          desc: 'Digits 0–9 and A–F, case-insensitive, 0x prefix optional. Invalid characters are flagged in red before any math runs.',
        },
        {
          icon: Equal,
          title: '2. Choose +, −, ×, or ÷',
          desc: 'Division truncates toward zero and shows the remainder so you can reconstruct the exact answer.',
        },
        {
          icon: Calculator,
          title: '3. Copy the Base You Need',
          desc: 'Read hex large, grab decimal/binary/octal from the stat cards, or use the converter for one-off base switches.',
        },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results + converter */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls} htmlFor="hex-a">Operand A (hex)</label>
                  <Input
                    id="hex-a"
                    type="text"
                    autoComplete="off"
                    spellCheck={false}
                    value={aStr}
                    onChange={(e) => setAStr(e.target.value)}
                    className={inputCls + ' font-mono' + (result.ok || result.aValid ? '' : ' border-red-500/60 focus-visible:ring-red-500')}
                    aria-invalid={result.ok ? false : !result.aValid}
                  />
                  <p className="mt-1 text-[9px] text-muted-foreground/70">0–9, A–F · 0x prefix optional</p>
                </div>
                <div>
                  <label className={labelCls} htmlFor="hex-b">Operand B (hex)</label>
                  <Input
                    id="hex-b"
                    type="text"
                    autoComplete="off"
                    spellCheck={false}
                    value={bStr}
                    onChange={(e) => setBStr(e.target.value)}
                    className={inputCls + ' font-mono' + (result.ok || result.bValid ? '' : ' border-red-500/60 focus-visible:ring-red-500')}
                    aria-invalid={result.ok ? false : !result.bValid}
                  />
                  <p className="mt-1 text-[9px] text-muted-foreground/70">0–9, A–F · 0x prefix optional</p>
                </div>
              </div>

              {/* Operation */}
              <div>
                <label className={labelCls} htmlFor="hex-op">Operation</label>
                <Select value={op} onValueChange={(v) => setOp(v as Op)}>
                  <SelectTrigger id="hex-op" className={inputCls} aria-label="Hex operation">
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
                      : 'Hexadecimal values may only contain 0–9 and A–F (spaces, underscores, and a 0x prefix are ignored).'}
                  </p>
                </div>
              )}

              {/* Result */}
              {result && result.ok && (
                <>
                  {/* Primary hex result */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Result — Hex ({result.sym})
                    </div>
                    <div className="font-mono text-2xl sm:text-3xl font-bold leading-tight text-foreground break-all">
                      {fHex(result.value)}
                    </div>
                  </div>

                  {/* Dec / bin / oct (+ remainder) stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Decimal</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{result.value.toString()}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Binary</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fBin(result.value)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Octal</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fOct(result.value)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {result.remainder !== null ? 'Remainder' : 'Nibbles'}
                      </div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">
                        {result.remainder !== null ? fHex(result.remainder) : `${result.value.toString(16).toUpperCase().length}`}
                      </div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    <span className="font-mono font-bold text-foreground">{fHex(result.A)}</span> (decimal {result.A.toString()}) {result.sym}{' '}
                    <span className="font-mono font-bold text-foreground">{fHex(result.B)}</span> (decimal {result.B.toString()}) ={' '}
                    <span className="font-mono font-bold text-signal">{fHex(result.value)}</span> (decimal {result.value.toString()})
                    {result.remainder !== null ? (
                      <>
                        , remainder <span className="font-mono font-bold text-foreground">{fHex(result.remainder)}</span>
                      </>
                    ) : null}
                    . One hex digit = 4 bits — two hex digits are exactly one byte.
                  </p>
                </>
              )}

              {/* A↔B converter mini-section */}
              <div className="space-y-3 border-t border-border pt-4">
                <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Base Converter — one value, all four bases</div>
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_11rem] gap-3">
                  <div>
                    <label className={labelCls} htmlFor="hex-conv">Value</label>
                    <Input
                      id="hex-conv"
                      type="text"
                      autoComplete="off"
                      spellCheck={false}
                      value={convStr}
                      onChange={(e) => setConvStr(e.target.value)}
                      className={inputCls + ' font-mono' + (conv.ok ? '' : ' border-red-500/60 focus-visible:ring-red-500')}
                      aria-invalid={!conv.ok}
                    />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="hex-conv-base">Input Base</label>
                    <Select value={convBase} onValueChange={(v) => setConvBase(v as ConvBase)}>
                      <SelectTrigger id="hex-conv-base" className={inputCls} aria-label="Input base for converter">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CONV_BASES.map((b) => (
                          <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {conv.ok ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { base: 'HEX', val: fHex(conv.value) },
                      { base: 'DEC', val: conv.value.toString() },
                      { base: 'BIN', val: fBin(conv.value) },
                      { base: 'OCT', val: fOct(conv.value) },
                    ].map((r) => (
                      <div key={r.base} className="flex items-center justify-between gap-2 rounded-lg border border-border/40 bg-muted/30 px-3 py-2">
                        <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">{r.base}</span>
                        <span className="min-w-0 break-all text-right font-mono text-[13px] font-bold tabular-nums text-foreground">{r.val}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-500">
                    Not a valid {convBase === 'dec' ? 'decimal' : convBase} number — check the digits for this base.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT — hex digit reference table */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Hex Digit Reference</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <div className="grid grid-cols-4 gap-2" role="img" aria-label="Reference table of the sixteen hex digits 0 to F with their decimal and binary values">
                {HEX_DIGITS.map((d, idx) => {
                  const used = usedDigits.has(d);
                  return (
                    <div
                      key={d}
                      className={
                        'rounded-lg border px-2 py-1.5 text-center ' +
                        (used ? 'border-primary/40 bg-primary/5' : 'border-border/40 bg-muted/30')
                      }
                    >
                      <div className={'font-mono text-sm font-bold ' + (used ? 'text-primary' : 'text-foreground')}>{d}</div>
                      <div className="mt-0.5 font-mono text-[9px] text-muted-foreground">
                        {idx} · {idx.toString(2).padStart(4, '0')}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Each digit shows its decimal and 4-bit binary value — digits used in your operands are highlighted. Hex is case-insensitive: 1A = 1a.
            </p>
          </div>
        </div>
      }
    />
  );
}
