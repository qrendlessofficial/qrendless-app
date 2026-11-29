'use client';

import { useMemo, useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, ColumnChart, CHART_MUTED, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Calculator, CheckCheck, Divide, Equal, ListOrdered, Repeat, ShieldCheck } from '@/components/shared/sprite-icons';

/**
 * Long Division Calculator — dividend ÷ divisor worked out digit by digit.
 *
 *   Remainder mode : quotient = trunc(dividend ÷ divisor); remainder = dividend − divisor × quotient.
 *                    The quotient is truncated toward zero and the remainder keeps the sign of the
 *                    dividend, so 0 ≤ |remainder| < |divisor| always holds.
 *   Decimal mode   : the integer remainder is expanded place by place — one zero is brought down
 *                    per place; the moment a remainder repeats, the repeating block is marked.
 *
 * All arithmetic uses BigInt, so 15-digit inputs stay exact — no floating-point drift anywhere.
 * The work panel is a pure CSS-grid rebuild of the classic column-division bracket (no images):
 * every partial dividend, partial quotient, product, subtraction line, and bring-down arrow is
 * placed in its own aligned column.
 */

type Mode = 'remainder' | 'decimal';

const NF = new Intl.NumberFormat('en-US');
const PLACE_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const fmtBig = (v: bigint): string => NF.format(v);
const fmtSigned = (v: bigint): string => (v < BigInt(0) ? `−${NF.format(-v)}` : NF.format(v));
const fmtTerm = (v: bigint): string => (v < BigInt(0) ? `(${fmtSigned(v)})` : fmtSigned(v));

/** Keep digits plus one optional leading minus; strip leading zeros; cap at 15 digits. */
function sanitizeInt(raw: string): string {
  const norm = raw.replace(/−/g, '-').trim();
  const neg = norm.startsWith('-');
  let digits = norm.replace(/[^0-9]/g, '');
  digits = digits.replace(/^0+(?=[0-9])/, '');
  if (digits.length > 15) digits = digits.slice(0, 15);
  if (neg && digits.length === 0) return '-';
  if (neg && digits !== '0') return `-${digits}`;
  return digits;
}

/* ─────────────────────────────────────────────────────────────────────────
 * Work-panel data model — a flat grid of single-character cells so every
 * digit of every intermediate value lands in an aligned column.
 * ───────────────────────────────────────────────────────────────────────── */

type CellTone = 'quotient' | 'divisor' | 'dividend' | 'product' | 'partial' | 'final' | 'dot' | 'arrow';

interface TableCell {
  ch: string;
  tone?: CellTone;
  /** subtraction rule line — border-top only, zero height */
  rule?: boolean;
  /** the classic horizontal bar drawn over the dividend row */
  overline?: boolean;
  /** digit belongs to the detected repeating decimal cycle */
  repeat?: boolean;
}

interface WorkStep {
  /** grid column index of the dividend digit consumed by this step */
  col: number;
  /** the digit consumed ('0' for decimal-extension steps) */
  digit: string;
  /** 0 for integer-phase steps, 1..K for decimal extension steps */
  decPlace: number;
  /** partial dividend: running remainder × 10 + digit */
  partial: bigint;
  /** partial quotient digit written at this position (0–9) */
  q: bigint;
  /** abs(divisor) × q */
  product: bigint;
  /** remainder left after this step */
  r: bigint;
  repeat: boolean;
}

interface CalcOk {
  ok: true;
  D: bigint;
  B: bigint;
  absB: bigint;
  rInt: bigint;
  quotient: bigint;
  remainder: bigint;
  checks: boolean;
  signed: boolean;
  steps: WorkStep[];
  hasPoint: boolean;
  decDigits: string[];
  cycle: { start: number; end: number } | null;
  terminated: boolean;
  rows: (TableCell | null)[][];
  totalCols: number;
}

interface CalcErr {
  ok: false;
  err: string;
  severity: 'hint' | 'error';
}

type Calc = CalcOk | CalcErr;

function cellClass(c: TableCell): string {
  const base = 'flex h-6 items-center justify-center leading-none tabular-nums';
  switch (c.tone) {
    case 'quotient':
      return `${base} font-bold ${c.repeat ? 'border-t-2 border-signal text-signal' : 'text-foreground'}`;
    case 'divisor':
      return `${base} font-semibold text-muted-foreground`;
    case 'dividend':
      return `${base} ${c.overline ? 'border-t-2 border-foreground/70 ' : ''}text-foreground`;
    case 'product':
      return `${base} text-muted-foreground`;
    case 'partial':
      return `${base} font-medium text-foreground`;
    case 'final':
      return `${base} font-bold text-signal`;
    case 'arrow':
      return 'flex h-5 items-center justify-center leading-none text-muted-foreground/60';
    default:
      return `${base} text-muted-foreground`;
  }
}

interface Props { faqs: { q: string; a: string }[] }

export default function LongDivisionCalculatorClient({ faqs }: Props) {
  const [dividendStr, setDividendStr] = useState('2746');
  const [divisorStr, setDivisorStr] = useState('17');
  const [mode, setMode] = useState<Mode>('remainder');
  const [places, setPlaces] = useState(6);

  const calc = useMemo<Calc>(() => {
    const ZERO = BigInt(0);
    const TEN = BigInt(10);

    const dividendComplete = /^-?[0-9]+$/.test(dividendStr);
    const divisorComplete = /^-?[0-9]+$/.test(divisorStr);
    if (!dividendComplete) {
      return { ok: false, err: 'Enter a dividend — whole digits only, with an optional minus sign.', severity: 'hint' as const };
    }
    if (!divisorComplete) {
      return { ok: false, err: 'Enter a divisor — any integer except 0.', severity: 'hint' as const };
    }

    const B = BigInt(divisorStr);
    if (B === ZERO) {
      return {
        ok: false,
        err: 'Division by zero is undefined — no quotient and no remainder exist. Enter any integer other than 0 as the divisor.',
        severity: 'error' as const,
      };
    }

    const D = BigInt(dividendStr);
    const absD = D < ZERO ? -D : D;
    const A = B < ZERO ? -B : B;
    const absDigits = absD.toString();
    const n = absDigits.length;
    const divisorW = A.toString().length;
    const D0 = divisorW + 1; // grid column where the first dividend digit sits

    /* Integer phase — digit-by-digit over the absolute dividend. */
    let r = ZERO;
    const intSteps: { partial: bigint; q: bigint; product: bigint; r: bigint; digit: string }[] = [];
    let f = -1; // first index whose partial dividend reaches the divisor
    for (let i = 0; i < n; i++) {
      const partial = r * TEN + BigInt(absDigits[i]);
      const q = partial / A;
      const rem = partial - q * A;
      if (f < 0 && partial >= A) f = i;
      intSteps.push({ partial, q, product: q * A, r: rem, digit: absDigits[i] });
      r = rem;
    }
    const qAbs = absD / A;
    const rInt = absD % A;

    /* Decimal phase — bring down a zero per place; watch remainders for a repeat. */
    const decSteps: { k: number; partial: bigint; q: bigint; product: bigint; r: bigint }[] = [];
    let cycle: { start: number; end: number } | null = null;
    let terminated = false;
    const wantDecimal = mode === 'decimal' && places >= 1 && rInt !== ZERO;
    if (wantDecimal) {
      const seen = new Map<string, number>([[rInt.toString(), 0]]);
      let rr = rInt;
      for (let k = 1; k <= places; k++) {
        const partial = rr * TEN;
        const q = partial / A;
        const nr = partial - q * A;
        decSteps.push({ k, partial, q, product: q * A, r: nr });
        if (nr === ZERO) {
          terminated = true;
          break;
        }
        const prev = seen.get(nr.toString());
        if (prev !== undefined) {
          cycle = { start: prev + 1, end: k };
          break;
        }
        seen.set(nr.toString(), k);
        rr = nr;
      }
    }

    /* Truncation semantics — quotient toward zero, remainder carries the dividend sign. */
    const signsDiffer = (D < ZERO) !== (B < ZERO);
    const quotient = signsDiffer && qAbs !== ZERO ? -qAbs : qAbs;
    const remainder = D - B * quotient;
    const checks = B * quotient + remainder === D;

    /* Worked steps for the tableau, in column order. */
    const hasPoint = wantDecimal && decSteps.length > 0;
    const steps: WorkStep[] = [];
    if (f >= 0) {
      for (let i = f; i < n; i++) {
        const s = intSteps[i];
        steps.push({ col: D0 + i, digit: s.digit, decPlace: 0, partial: s.partial, q: s.q, product: s.product, r: s.r, repeat: false });
      }
    }
    for (const s of decSteps) {
      steps.push({
        col: D0 + n + s.k,
        digit: '0',
        decPlace: s.k,
        partial: s.partial,
        q: s.q,
        product: s.product,
        r: s.r,
        repeat: cycle !== null && s.k >= cycle.start && s.k <= cycle.end,
      });
    }

    /* Build the tableau rows — each row is exactly totalCols cells. */
    const totalCols = D0 + n + (hasPoint ? 1 + decSteps.length : 0);
    const blank = (): (TableCell | null)[] => Array.from({ length: totalCols }, () => null);
    const rows: (TableCell | null)[][] = [];

    // Row 1 — quotient digits above their dividend columns (0 shown when no whole step fits).
    const qRow = blank();
    if (f < 0) qRow[D0 + n - 1] = { ch: '0', tone: 'quotient' };
    for (const s of steps) qRow[s.col] = { ch: s.q.toString(), tone: 'quotient', repeat: s.repeat };
    if (hasPoint) qRow[D0 + n] = { ch: '.', tone: 'dot' };
    rows.push(qRow);

    // Row 2 — divisor ) dividend, with the classic bar drawn over the dividend.
    const dRow = blank();
    const absDivisorStr = A.toString();
    for (let i = 0; i < divisorW; i++) dRow[i] = { ch: absDivisorStr[i], tone: 'divisor' };
    dRow[divisorW] = { ch: ')', tone: 'divisor' };
    for (let j = 0; j < n; j++) dRow[D0 + j] = { ch: absDigits[j], tone: 'dividend', overline: true };
    if (hasPoint) {
      dRow[D0 + n] = { ch: '.', tone: 'dot', overline: true };
      for (let k = 1; k <= decSteps.length; k++) dRow[D0 + n + k] = { ch: '0', tone: 'dividend', overline: true };
    }
    rows.push(dRow);

    // Per step — product row, subtraction rule, bring-down arrow, next partial dividend.
    for (let t = 0; t < steps.length; t++) {
      const s = steps[t];
      const prodStr = s.product.toString();
      const prodStart = s.col - prodStr.length + 1;
      const prodRow = blank();
      for (let c = 0; c < prodStr.length; c++) prodRow[prodStart + c] = { ch: prodStr[c], tone: 'product' };
      rows.push(prodRow);
      const ruleRow = blank();
      for (let c = 0; c < prodStr.length; c++) ruleRow[prodStart + c] = { ch: '', rule: true };
      rows.push(ruleRow);
      if (t + 1 < steps.length) {
        const nxt = steps[t + 1];
        const arrowRow = blank();
        arrowRow[nxt.col] = { ch: '↓', tone: 'arrow' };
        rows.push(arrowRow);
        const partStr = nxt.partial.toString();
        const partRow = blank();
        for (let c = 0; c < partStr.length; c++) partRow[nxt.col - partStr.length + 1 + c] = { ch: partStr[c], tone: 'partial' };
        rows.push(partRow);
      }
    }

    // Final row — the remainder where the work stopped (or the whole dividend when no step ran).
    const lastR = steps.length > 0 ? steps[steps.length - 1].r : absD;
    const lastCol = steps.length > 0 ? steps[steps.length - 1].col : D0 + n - 1;
    const remStr = lastR.toString();
    const remRow = blank();
    for (let c = 0; c < remStr.length; c++) remRow[lastCol - remStr.length + 1 + c] = { ch: remStr[c], tone: 'final' };
    rows.push(remRow);

    return {
      ok: true,
      D,
      B,
      absB: A,
      rInt,
      quotient,
      remainder,
      checks,
      signed: D < ZERO || B < ZERO,
      steps,
      hasPoint,
      decDigits: decSteps.map((s) => s.q.toString()),
      cycle,
      terminated,
      rows,
      totalCols,
    };
  }, [dividendStr, divisorStr, mode, places]);

  /* Decimal-quotient display segments — the repeating block gets a vinculum bar. */
  const decSegs = useMemo(() => {
    if (!calc.ok || mode !== 'decimal') return [];
    const segs: { text: string; repeat: boolean; dim: boolean }[] = [{ text: fmtSigned(calc.quotient), repeat: false, dim: false }];
    if (calc.decDigits.length === 0) return segs;
    segs.push({ text: '.', repeat: false, dim: false });
    calc.decDigits.forEach((d, i) => {
      const k = i + 1;
      const rep = calc.cycle !== null && k >= calc.cycle.start && k <= calc.cycle.end;
      segs.push({ text: d, repeat: rep, dim: false });
    });
    if (!calc.terminated && calc.cycle === null) segs.push({ text: '…', repeat: false, dim: true });
    return segs;
  }, [calc, mode]);

  const chartRows = calc.ok
    ? calc.steps.map((s, i) => ({
        label: String(i + 1),
        value: Number(s.q),
        formatted: s.q.toString(),
        color: s.q === BigInt(0) ? CHART_MUTED : CHART_SIGNAL,
      }))
    : [];

  const emptyPanel = (
    <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border/60 px-4 py-12 text-center font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
      Enter valid numbers to see the work
    </div>
  );

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Long Division Calculator"
      seoTitle="Long Division Calculator"
      seoDescription="Quotient, remainder, and decimal quotients from any two integers — with the full digit-by-digit work shown live."
      icon={Divide}
      statusNote="100% on-device"
      tagline="Integer division the way school taught it — quotient, remainder, and every bring-down shown in a live column layout."
      features={[
        { icon: Divide, title: 'Digit-by-Digit Work', desc: 'A monospace column layout rebuilds the classic long-division bracket in real HTML — every partial dividend, quotient digit, product, and subtraction stays visible and aligned, never a black-box answer.' },
        { icon: Repeat, title: 'Repeating Decimals Caught', desc: 'Decimal mode watches the remainder after each place; the moment one repeats, the cycle is barred and the digits stop — the honest answer to 1 ÷ 3 instead of an endless string.' },
        { icon: Equal, title: 'Proof Line Built In', desc: 'Every result ships with its own verification — divisor × quotient + remainder = dividend rendered with the real figures, computed with exact big-integer math so 15-digit inputs never drift.' },
        { icon: ShieldCheck, title: 'Private and Instant', desc: 'All arithmetic runs on your device with zero network calls — nothing is uploaded, stored, or logged, and the whole panel refreshes on every keystroke.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Calculator, title: '1. Enter the Division', desc: 'Type any two integers — the dividend may carry up to 15 digits and either number may be negative. Pick quotient-and-remainder or decimal mode before or after typing.' },
        { icon: ListOrdered, title: '2. Read the Work', desc: 'The column panel reproduces the school method digit by digit: partial dividends, partial quotients, each product and subtraction, plus an arrow marking every bring-down.' },
        { icon: CheckCheck, title: '3. Trust the Proof', desc: 'The tool multiplies back and adds the remainder, showing divisor × quotient + remainder = dividend with your actual numbers, so every answer is verifiable at a glance.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* ── A — INPUTS + RESULTS ─────────────────────────────────── */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ld-dividend" className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Dividend</label>
                  <NumberInput
                    id="ld-dividend" type="text" inputMode="numeric" autoComplete="off"
                    value={dividendStr}
                    onChange={(e) => setDividendStr(sanitizeInt(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="2746"
                  />
                </div>
                <div>
                  <label htmlFor="ld-divisor" className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Divisor</label>
                  <NumberInput
                    id="ld-divisor" type="text" inputMode="numeric" autoComplete="off"
                    value={divisorStr}
                    onChange={(e) => setDivisorStr(sanitizeInt(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="17"
                  />
                </div>
              </div>
              <p className="-mt-2 text-[10px] leading-relaxed text-muted-foreground">
                Whole numbers only — a leading minus sign is allowed, up to 15 digits each.
              </p>

              {/* Mode + decimal places */}
              <div className="grid grid-cols-2 gap-3">
                <div className={mode === 'remainder' ? 'col-span-2' : ''}>
                  <div className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Mode</div>
                  <div role="group" aria-label="Division mode" className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-muted/40 p-1">
                    <button
                      type="button" onClick={() => setMode('remainder')} aria-pressed={mode === 'remainder'}
                      className={`inline-flex h-11 cursor-pointer items-center justify-center rounded-md px-2 text-center font-mono text-[10px] font-bold uppercase tracking-wider transition-all ${
                        mode === 'remainder' ? 'bg-foreground text-background shadow-sm' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Quotient + Remainder
                    </button>
                    <button
                      type="button" onClick={() => setMode('decimal')} aria-pressed={mode === 'decimal'}
                      className={`inline-flex h-11 cursor-pointer items-center justify-center rounded-md px-2 text-center font-mono text-[10px] font-bold uppercase tracking-wider transition-all ${
                        mode === 'decimal' ? 'bg-foreground text-background shadow-sm' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Decimal Quotient
                    </button>
                  </div>
                </div>
                {mode === 'decimal' && (
                  <div>
                    <label htmlFor="ld-places" className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Decimal Places</label>
                    <Select value={String(places)} onValueChange={(v) => setPlaces(parseInt(v, 10))}>
                      <SelectTrigger id="ld-places" className="h-11 w-full text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PLACE_OPTIONS.map((p) => (
                          <SelectItem key={p} value={String(p)}>{p} {p === 1 ? 'place' : 'places'}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              {!calc.ok ? (
                calc.severity === 'error' ? (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                    <p className="text-[13px] font-semibold text-red-500">{calc.err}</p>
                  </div>
                ) : (
                  <div className="rounded-lg border border-border/60 bg-muted/30 p-4">
                    <p className="text-[13px] font-semibold text-muted-foreground">{calc.err}</p>
                  </div>
                )
              ) : mode === 'remainder' ? (
                /* Quotient + remainder results */
                <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Quotient</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtSigned(calc.quotient)}</div>
                    <div className="text-[9px] text-muted-foreground/70">truncated toward zero</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Remainder</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtSigned(calc.remainder)}</div>
                    <div className="text-[9px] text-muted-foreground/70">always 0 ≤ |r| &lt; |divisor|</div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Decimal quotient */}
                  <div className="mt-4 rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Decimal Quotient — {places} {places === 1 ? 'place' : 'places'}</div>
                    <div className="mt-1 break-all font-mono text-lg sm:text-xl font-bold text-foreground tabular-nums">
                      {decSegs.map((s, i) => (
                        <span
                          key={i}
                          className={s.repeat ? 'border-t-2 border-signal font-bold text-signal' : s.dim ? 'font-normal text-muted-foreground' : undefined}
                        >
                          {s.text}
                        </span>
                      ))}
                    </div>
                    <div className="mt-1 text-[9px] text-muted-foreground/70">
                      {calc.decDigits.length === 0
                        ? 'divides exactly — no fractional part exists'
                        : calc.terminated
                          ? `remainder reached 0 after ${calc.decDigits.length} decimal ${calc.decDigits.length === 1 ? 'place' : 'places'} — exact`
                          : calc.cycle
                            ? `barred digits ${calc.cycle.start}–${calc.cycle.end} repeat forever`
                            : `truncated at ${places} ${places === 1 ? 'place' : 'places'}, not rounded`}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Integer Part</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtSigned(calc.quotient)}</div>
                      <div className="text-[9px] text-muted-foreground/70">whole-number part</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Carried Remainder</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtSigned(calc.remainder)}</div>
                      <div className="text-[9px] text-muted-foreground/70">decimals expand from here</div>
                    </div>
                  </div>
                </>
              )}

              {calc.ok && (
                <>
                  {/* Verification */}
                  <div className={`rounded-lg border px-3.5 py-3 ${calc.checks ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-red-500/30 bg-red-500/10'}`}>
                    <div className="flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                      <CheckCheck className={`h-3.5 w-3.5 ${calc.checks ? 'text-emerald-500' : 'text-red-500'}`} aria-hidden="true" />
                      Verification — multiply back and add
                    </div>
                    <p className="mt-1.5 break-all font-mono text-[12px] sm:text-[13px] font-bold text-foreground tabular-nums">
                      {fmtTerm(calc.B)} × {fmtTerm(calc.quotient)} + {fmtTerm(calc.remainder)} = {fmtSigned(calc.D)}
                    </p>
                  </div>

                  {/* Sign note */}
                  {calc.signed && (
                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      Sign handling — the quotient is truncated toward zero and the remainder keeps the sign of the dividend, matching handheld calculators. Example: (−7) ÷ 2 gives quotient −3 and remainder −1, because 2 × (−3) + (−1) = −7. Books that round down instead would write quotient −4 with remainder 1 — a different but equally valid convention.
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          {/* ── B — COLUMN-DIVISION WORK PANEL ───────────────────────── */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Work Panel — Column Division</ChartLabel>
            {calc.ok ? (
              <>
                <div className="custom-scrollbar max-h-96 overflow-auto rounded-lg border border-border/40 bg-background/60 p-3">
                  <div
                    className="grid font-mono text-[11px] text-foreground sm:text-xs"
                    style={{ gridTemplateColumns: `repeat(${calc.totalCols}, minmax(1ch, 1fr))` }}
                    role="img"
                    aria-label={`Column long-division layout for ${fmtSigned(calc.D)} divided by ${fmtSigned(calc.B)}: quotient ${fmtSigned(calc.quotient)}${mode === 'remainder' ? `, remainder ${fmtSigned(calc.remainder)}` : ' with decimal expansion'}`}
                  >
                    {calc.rows.flatMap((row, ri) =>
                      row.map((cell, ci) => {
                        const key = `${ri}-${ci}`;
                        if (!cell) return <div key={key} />;
                        if (cell.rule) return <div key={key} className="border-t border-border/70" />;
                        return (
                          <div key={key} className={cellClass(cell)}>
                            {cell.ch}
                          </div>
                        );
                      }),
                    )}
                  </div>
                </div>
                <div className="mt-3 space-y-1.5 border-t border-border pt-3 text-[11px] leading-relaxed text-muted-foreground">
                  {calc.signed && <p>The panel works on absolute values — signs are applied to the final answers on the left.</p>}
                  {mode === 'decimal' && calc.hasPoint && <p>Each decimal place brings down one zero; the column after the last dividend digit holds the decimal point.</p>}
                  <p className="flex flex-wrap gap-x-4 gap-y-1">
                    <span><span aria-hidden="true" className="font-bold text-signal">■</span> final remainder</span>
                    <span><span aria-hidden="true">↓</span> bring-down</span>
                    {mode === 'decimal' && calc.cycle && (
                      <span><span aria-hidden="true" className="border-t-2 border-signal font-bold text-signal">3</span> repeating digit</span>
                    )}
                  </p>
                </div>
              </>
            ) : (
              emptyPanel
            )}
          </div>

          {/* ── C — STEP-BY-STEP BREAKDOWN ───────────────────────────── */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Step-by-Step Breakdown</ChartLabel>
            {calc.ok && calc.steps.length > 0 ? (
              <ol className="custom-scrollbar max-h-96 flex-1 overflow-y-auto pr-1" aria-label="Long-division steps in order">
                {calc.steps.map((s, idx) => {
                  const first = idx === 0;
                  const bring = first && s.decPlace === 0
                    ? `Take the leading ${s.partial.toString().length} digits → ${fmtBig(s.partial)}`
                    : first && s.decPlace > 0
                      ? `Divisor exceeds the dividend — remainder ${fmtBig(calc.rInt)} carries over; bring down a 0 → ${fmtBig(s.partial)}`
                      : s.decPlace > 0
                        ? `Bring down a 0 (decimal place ${s.decPlace}) → ${fmtBig(s.partial)}`
                        : `Bring down ${s.digit} → ${fmtBig(s.partial)}`;
                  return (
                    <li key={idx} className="border-b border-border/40 py-2.5 first:pt-0 last:border-b-0 last:pb-0">
                      <div className="flex items-start gap-2.5">
                        <span aria-hidden="true" className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-muted font-mono text-[10px] font-bold text-muted-foreground">
                          {idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] leading-snug text-foreground">
                            {bring} <span className="font-mono">÷ {fmtBig(calc.absB)}</span> → write{' '}
                            <span className={`font-mono font-bold ${s.repeat ? 'text-signal' : 'text-foreground'}`}>{s.q}</span>
                            {s.repeat && <span className="ml-1.5 font-mono text-[9px] uppercase tracking-wider text-signal">(cycle)</span>}
                          </p>
                          <p className="mt-1 break-all font-mono text-[11px] leading-snug text-muted-foreground">
                            {fmtBig(calc.absB)} × {s.q} = {fmtBig(s.product)} · {fmtBig(s.partial)} − {fmtBig(s.product)} = {fmtBig(s.r)}
                          </p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : calc.ok ? (
              <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border/60 px-4 py-10 text-center text-[12px] leading-relaxed text-muted-foreground">
                {calc.D === BigInt(0)
                  ? 'Zero divided by anything leaves quotient 0 and remainder 0 — there is nothing to work.'
                  : 'The divisor is larger than the dividend, so the quotient is 0 and the remainder is the dividend itself — no digit gets written.'}
              </div>
            ) : (
              emptyPanel
            )}
          </div>

          {/* ── D — PARTIAL QUOTIENT CHART + CYCLE INFO ──────────────── */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Partial Quotient per Step</ChartLabel>
            {calc.ok ? (
              <>
                <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                  <ColumnChart
                    rows={chartRows}
                    height={150}
                    ariaLabel={`Column chart of the partial quotient digit written at each of the ${calc.steps.length} long-division steps`}
                  />
                </div>
                {mode === 'decimal' && (
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {calc.decDigits.length === 0 ? (
                      <>The remainder reached 0 with nothing left to expand — this division is exact, so extra decimal places would only add zeros.</>
                    ) : calc.terminated ? (
                      <>The remainder hit 0 after {calc.decDigits.length} decimal {calc.decDigits.length === 1 ? 'place' : 'places'} — the quotient is exact and stops there.</>
                    ) : calc.cycle ? (
                      <>Cycle detected: after digit {calc.cycle.end} the remainder returned to an earlier state, so digits <span className="border-t-2 border-signal font-bold text-signal">{calc.decDigits.slice(calc.cycle.start - 1, calc.cycle.end).join('')}</span> repeat forever.</>
                    ) : (
                      <>No remainder repeated within {places} {places === 1 ? 'place' : 'places'} — the digits shown are truncated, not rounded.</>
                    )}
                  </div>
                )}
                <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                  One column per worked step — the digit written into the quotient at that position. Flat columns mark zero digits, which appear when the running number is still smaller than the divisor.
                </p>
              </>
            ) : (
              emptyPanel
            )}
          </div>
        </div>
      }
    />
  );
}
