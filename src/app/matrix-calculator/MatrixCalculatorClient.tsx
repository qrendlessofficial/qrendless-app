'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Sliders, Grid3X3, Sigma, Equal } from '@/components/shared/sprite-icons';

/**
 * Matrix Calculator — pure JS, no libraries.
 *
 * det (2×2) : ad − bc
 * det (3×3) : first-row cofactor expansion a(ei−fh) − b(di−fg) + c(dh−eg)
 * inverse   : adjugate ÷ det, guarded det = 0 → singular, no inverse
 *             2×2 adj = [[d, −b], [−c, a]]
 *             3×3 adj = [[ei−fh, ch−bi, bf−ce], [fg−di, ai−cg, cd−af], [dh−eg, bg−ah, ae−bd]]
 * transpose : (i, j) ↔ (j, i)
 * scalar    : every entry × k
 * multiply  : C[i][j] = Σₖ A[i][k]·B[k][j]
 */

const LABEL = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

type Size = '2' | '3';
type Op = 'det' | 'inverse' | 'transpose' | 'scalar' | 'multiply';

const OP_LABEL: Record<Op, string> = {
  det: 'Determinant',
  inverse: 'Inverse A⁻¹',
  transpose: 'Transpose Aᵀ',
  scalar: 'Scalar k × A',
  multiply: 'Product A × B',
};

/** Parse one cell; blank or malformed → NaN. */
function parseCell(s: string): number {
  if (s.trim() === '') return NaN;
  return Number(s);
}

/** Flat string cells → row-major number matrix, or null when any cell is invalid. */
function toMatrix(cells: string[], size: number): number[][] | null {
  const rows: number[][] = [];
  for (let r = 0; r < size; r++) {
    const row: number[] = [];
    for (let c = 0; c < size; c++) {
      const v = parseCell(cells[r * size + c]);
      if (Number.isNaN(v) || !isFinite(v)) return null;
      row.push(v);
    }
    rows.push(row);
  }
  return rows;
}

function det2(m: number[][]): number {
  return m[0][0] * m[1][1] - m[0][1] * m[1][0];
}

function det3(m: number[][]): number {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
}

/** Determinant of any small square matrix (delegates to closed forms). */
function determinant(m: number[][]): number {
  return m.length === 2 ? det2(m) : det3(m);
}

/** Inverse via adjugate ÷ det. Entries: 2×2 [[d,−b],[−c,a]]; 3×3 standard adjugate rows. */
function inverse(m: number[][]): number[][] {
  if (m.length === 2) {
    const [[a, b], [c, d]] = m;
    const det = det2(m);
    return [
      [d / det, -b / det],
      [-c / det, a / det],
    ];
  }
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const det = det3(m);
  // Adjugate rows (transpose of the cofactor matrix).
  const adj = [
    [e * i - f * h, c * h - b * i, b * f - c * e],
    [f * g - d * i, a * i - c * g, c * d - a * f],
    [d * h - e * g, b * g - a * h, a * e - b * d],
  ];
  return adj.map((row) => row.map((v) => v / det));
}

function transpose(m: number[][]): number[][] {
  return m[0].map((_, j) => m.map((row) => row[j]));
}

function scalarMultiply(m: number[][], k: number): number[][] {
  return m.map((row) => row.map((v) => v * k));
}

function multiply(a: number[][], b: number[][]): number[][] {
  const n = a.length;
  const out: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < n; k++) {
      for (let j = 0; j < n; j++) {
        out[i][j] += a[i][k] * b[k][j];
      }
    }
  }
  return out;
}

/** Up to 6 decimal places, trimmed; normalizes −0. */
function fmtMat(n: number): string {
  if (isNaN(n) || !isFinite(n)) return '—';
  if (Object.is(n, -0)) n = 0;
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 }).format(n);
}

type Result =
  | { ok: true; kind: 'value'; value: number; steps: string }
  | { ok: true; kind: 'matrix'; rows: number[][]; steps: string }
  | { ok: true; kind: 'singular'; det: number; steps: string }
  | { ok: false; reason: string };

export default function MatrixCalculatorClient({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [size, setSize] = useState<Size>('2');
  const [op, setOp] = useState<Op>('det');
  const [kStr, setKStr] = useState('2');
  const [a2, setA2] = useState(['3', '1', '2', '4']);
  const [b2, setB2] = useState(['2', '1', '1', '3']);
  const [a3, setA3] = useState(['4', '2', '1', '2', '3', '2', '1', '1', '2']);
  const [b3, setB3] = useState(['1', '0', '2', '0', '1', '1', '3', '0', '1']);

  const n = size === '2' ? 2 : 3;
  const aCells = size === '2' ? a2 : a3;
  const bCells = size === '2' ? b2 : b3;

  const result = useMemo<Result>(() => {
    const A = toMatrix(size === '2' ? a2 : a3, n);
    if (!A) return { ok: false, reason: 'Every entry of matrix A must be a valid number.' };

    if (op === 'det') {
      const det = determinant(A);
      const steps =
        n === 2
          ? `det(A) = ad − bc = (${fmtMat(A[0][0])})(${fmtMat(A[1][1])}) − (${fmtMat(A[0][1])})(${fmtMat(A[1][0])}) = ${fmtMat(det)}`
          : `det(A) = a(ei−fh) − b(di−fg) + c(dh−eg) — cofactor expansion along row 1 = ${fmtMat(det)}`;
      return { ok: true, kind: 'value', value: det, steps };
    }
    if (op === 'transpose') {
      return { ok: true, kind: 'matrix', rows: transpose(A), steps: 'Entry (i, j) of Aᵀ equals entry (j, i) of A — rows become columns.' };
    }
    if (op === 'scalar') {
      const k = parseCell(kStr);
      if (Number.isNaN(k)) return { ok: false, reason: 'Scalar k must be a valid number.' };
      return { ok: true, kind: 'matrix', rows: scalarMultiply(A, k), steps: `Every entry of A multiplied by k = ${fmtMat(k)}.` };
    }
    if (op === 'multiply') {
      const B = toMatrix(size === '2' ? b2 : b3, n);
      if (!B) return { ok: false, reason: 'Every entry of matrix B must be a valid number.' };
      return { ok: true, kind: 'matrix', rows: multiply(A, B), steps: `C[i][j] = Σₖ A[i][k]·B[k][j] — each row of A dotted into each column of B (${n} terms per entry).` };
    }
    // inverse
    const det = determinant(A);
    if (det === 0 || !isFinite(1 / det)) {
      return {
        ok: true,
        kind: 'singular',
        det,
        steps: 'A matrix is invertible only when det ≠ 0 — here the columns are linearly dependent, so no inverse exists.',
      };
    }
    return { ok: true, kind: 'matrix', rows: inverse(A), steps: `A⁻¹ = adj(A) ÷ det(A) with det(A) = ${fmtMat(det)} — every adjugate entry divided by the determinant.` };
  }, [size, op, kStr, a2, b2, a3, b3, n]);

  const setACell = (idx: number, val: string) => {
    const next = [...aCells];
    next[idx] = val;
    if (size === '2') setA2(next);
    else setA3(next);
  };
  const setBCell = (idx: number, val: string) => {
    const next = [...bCells];
    next[idx] = val;
    if (size === '2') setB2(next);
    else setB3(next);
  };

  const renderMatrixInputs = (cells: string[], setter: (idx: number, val: string) => void, name: string) => (
    <div>
      <div className={LABEL}>{name}</div>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {cells.slice(0, n * n).map((cell, idx) => (
          <NumberInput
            key={`${name}-${idx}`}
            type="number"
            inputMode="decimal"
            step="any"
            value={cell}
            onChange={(e) => setter(idx, e.target.value)}
            className="h-11 text-center font-mono text-sm"
            aria-label={`${name} row ${Math.floor(idx / n) + 1} column ${(idx % n) + 1}`}
          />
        ))}
      </div>
    </div>
  );

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Matrix Calculator"
      seoTitle="Matrix Calculator"
      seoDescription="Compute determinant, inverse, transpose, scalar multiple, and A×B product for 2x2 or 3x3 matrices with step-by-step working and a singular-matrix guard. 100% in-browser."
      icon={Sliders}
      statusNote="100% on-device"
      tagline="Determinants, inverses, and products for 2×2 and 3×3 matrices — with the working shown."
      features={[
        { icon: Sliders, title: 'Five Operations', desc: 'Determinant, inverse, transpose, scalar multiply (any k), and full A × B product — switch instantly, results recompute on every keystroke.' },
        { icon: Grid3X3, title: '2×2 and 3×3', desc: 'Nine-entry grid for 3×3 work, six-entry for 2×2 — defaults det([[3,1],[2,4]]) = 10 and inverse 1/10·[[4,−1],[−2,3]] show a live result immediately.' },
        { icon: Sigma, title: 'Steps, Not Just Answers', desc: 'Each result carries its working: ad − bc substituted with your numbers, cofactor-expansion notes, and the adjugate ÷ det recipe.' },
        { icon: Equal, title: 'Singular-Matrix Guard', desc: 'When det = 0 the tool says "singular, no inverse" in plain red instead of printing garbage — e.g. [[1,2],[2,4]].' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Grid3X3, title: '1. Pick a Size and Fill A', desc: 'Choose 2×2 or 3×3, then type the entries — the default A = [[3,1],[2,4]] already produces det = 10.' },
        { icon: Sliders, title: '2. Choose the Operation', desc: 'Determinant, Inverse, Transpose, Scalar (set k), or Multiply (a second matrix B appears for A × B).' },
        { icon: Equal, title: '3. Read the Result Grid', desc: 'The right panel renders the result as a bordered matrix with up to 6-decimal precision, plus the formula used.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="mx-size" className={LABEL}>Size</label>
                  <Select value={size} onValueChange={(v) => setSize(v as Size)}>
                    <SelectTrigger id="mx-size" className="h-11 w-full text-sm" aria-label="Matrix size">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2">2 × 2</SelectItem>
                      <SelectItem value="3">3 × 3</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label htmlFor="mx-op" className={LABEL}>Operation</label>
                  <Select value={op} onValueChange={(v) => setOp(v as Op)}>
                    <SelectTrigger id="mx-op" className="h-11 w-full text-sm" aria-label="Matrix operation">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="det">Determinant</SelectItem>
                      <SelectItem value="inverse">Inverse</SelectItem>
                      <SelectItem value="transpose">Transpose</SelectItem>
                      <SelectItem value="scalar">Scalar multiply</SelectItem>
                      <SelectItem value="multiply">Matrix multiply A × B</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {renderMatrixInputs(aCells, setACell, 'Matrix A')}

              {op === 'multiply' && renderMatrixInputs(bCells, setBCell, 'Matrix B')}

              {op === 'scalar' && (
                <div>
                  <label htmlFor="mx-k" className={LABEL}>Scalar k</label>
                  <NumberInput
                    id="mx-k" type="number" inputMode="decimal" step="any"
                    value={kStr}
                    onChange={(e) => setKStr(e.target.value)}
                    className="h-11 text-sm"
                    placeholder="2"
                  />
                </div>
              )}

              {!result.ok && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">{result.reason}</p>
                </div>
              )}

              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                Entries are read <span className="font-bold text-foreground">row by row</span>. For multiplication, matrix B must have the same shape as A here (square {n}×{n}), so the product is always defined — but remember A × B ≠ B × A in general.
              </p>
            </div>
          </div>

          {/* RIGHT — result display */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Result</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-4 py-2">
              <div className="text-center font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{OP_LABEL[op]}</div>

              {result.ok && result.kind === 'value' && (
                <div className="rounded-lg border border-primary/30 bg-primary/5 p-5 text-center">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">det(A)</div>
                  <div className="mt-1 font-mono text-4xl font-bold text-signal tabular-nums">{fmtMat(result.value)}</div>
                </div>
              )}

              {result.ok && result.kind === 'singular' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-5 text-center">
                  <p className="font-mono text-lg font-bold text-red-500">det(A) = {fmtMat(result.det)}</p>
                  <p className="mt-1 text-sm font-semibold text-red-500">Singular matrix — no inverse exists.</p>
                </div>
              )}

              {result.ok && result.kind === 'matrix' && (
                <div className="flex justify-center">
                  <div className="inline-block overflow-hidden rounded-lg border border-border">
                    {result.rows.map((row, ri) => (
                      <div key={ri} className={`flex ${ri > 0 ? 'border-t border-border' : ''}`}>
                        {row.map((v, ci) => (
                          <div
                            key={ci}
                            className={`flex h-12 w-[4.5rem] items-center justify-center bg-muted/30 px-1 font-mono text-sm font-bold tabular-nums text-foreground sm:w-20 ${ci > 0 ? 'border-l border-border' : ''}`}
                          >
                            <span className="block max-w-full truncate" title={fmtMat(v)}>{fmtMat(v)}</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!result.ok && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Grid3X3 className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" />
                  <p className="text-sm text-muted-foreground">Fill every entry with a valid number to see the result.</p>
                </div>
              )}

              {result.ok && (
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 font-mono text-[12px] leading-relaxed text-muted-foreground">
                  <span className="font-bold text-foreground">{result.steps}</span>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit the matrices — the result grid re-solves on every keystroke, entirely on this device.
            </p>
          </div>
        </div>
      }
    />
  );
}
