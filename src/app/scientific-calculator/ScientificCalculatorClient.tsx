'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { FunctionSquare, Shield, Keyboard, MemoryStick, Delete, type LucideIcon,
  Calculator, Check,
} from '@/components/shared/sprite-icons';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Scientific Calculator — trig, log, powers, factorial, constants, memory.
 *
 * Strict evaluation pipeline:
 *   1. Sanitize the raw expression to a safe charset (digits, math operators,
 *      parens, dot, comma, caret, letters, π, space).
 *   2. Block ~40 dangerous identifiers (window, Math, eval, Function, fetch,
 *      localStorage, navigator, …) — any of these short-circuits to ''.
 *   3. Transform π / e / sin / cos / tan / log / ln / sqrt / fact / abs /
 *      caret into Math.* or injected helper calls.
 *   4. Strip every known-safe token from a copy of the post-transform string;
 *      if anything remains, an unknown identifier was used → return ''.
 *   5. Pass to a Function constructor with only the four injected helpers
 *      (fact, sinD, cosD, tanD) in scope — no global access.
 *
 * 100% browser-based. No network, no Canvas, no z-ai-web-dev-sdk.
 */

type AngleMode = 'deg' | 'rad';

const FORBIDDEN = [
  'window', 'document', 'globalThis', 'self', 'eval', 'Function', 'constructor',
  'process', 'require', 'import', 'fetch', 'while', 'for', 'if', 'return',
  'var', 'let', 'const', 'new', 'class', 'function', 'throw', 'try', 'catch',
  'setTimeout', 'setInterval', 'XMLHttpRequest', 'localStorage', 'sessionStorage',
  'navigator', 'location', 'alert', 'confirm', 'prompt', 'this', 'Number',
  'String', 'Array', 'Object', 'Math', 'JSON', 'RegExp', 'Date', 'Boolean',
  'Symbol', 'Promise', 'Reflect', 'Proxy', 'Intl', 'Map', 'Set', 'WeakMap',
  'WeakSet', 'Error', 'TypeError', 'RangeError', 'BigInt', 'escape', 'unescape',
  'encodeURIComponent', 'decodeURIComponent', 'queueMicrotask',
];

function factorial(n: number): number {
  if (!Number.isFinite(n) || n < 0) return NaN;
  const i = Math.floor(n);
  if (i !== n) return NaN;
  if (i > 170) return Infinity;
  let r = 1;
  for (let k = 2; k <= i; k++) r *= k;
  return r;
}

function evaluateScientific(expr: string, angleMode: AngleMode): string {
  if (!expr) return '';
  // Sanitize charset.
  if (!/^[\d+\-*/%.()^a-zA-Zπ, ]+$/.test(expr)) return '';

  // Block forbidden identifiers.
  for (const w of FORBIDDEN) {
    if (new RegExp(`\\b${w}\\b`, 'i').test(expr)) return '';
  }

  // Transform constants first — single pass so no replacement can be re-matched
  // by a later pass (the old chained \bpi\b/gi used to re-match the "PI" inside
  // the just-inserted Math.PI, corrupting every π/pi expression into an Error).
  let js = expr.replace(/π|\bpi\b|\be\b/gi, (m) => (m === 'e' || m === 'E' ? '(§E§)' : '(§P§)'));

  // Transform function names.
  js = js
    .replace(/\bsin\(/g, angleMode === 'deg' ? '__sinD(' : 'Math.sin(')
    .replace(/\bcos\(/g, angleMode === 'deg' ? '__cosD(' : 'Math.cos(')
    .replace(/\btan\(/g, angleMode === 'deg' ? '__tanD(' : 'Math.tan(')
    // log → __lg helper: the parser's identifier scanner only accepts
    // letters/_/. — "Math.log10(" could never be read (ident stopped at "log"),
    // so every log( expression used to error out.
    .replace(/\blog\(/g, '__lg(')
    .replace(/\bln\(/g, 'Math.log(')
    .replace(/\bsqrt\(/g, 'Math.sqrt(')
    .replace(/\bfact\(/g, '__fact(')
    .replace(/\babs\(/g, 'Math.abs(')
    .replace(/\^/g, '**');

  // Resolve the constant placeholders.
  js = js.replace(/§P§/g, 'Math.PI').replace(/§E§/g, 'Math.E');

  // After transformation, only known-safe tokens should remain. Strip them
  // and reject if anything non-empty is left (an unknown identifier).
  // Scientific-notation numbers (2e3, 1.5e-3) are removed first so the 'e'
  // inside them is not mistaken for a stray identifier.
  const stripped = js
    .replace(/\d*\.?\d+[eE][+-]?\d+/g, '')
    .replace(/Math\.(PI|E|sin|cos|tan|log|sqrt|abs)/g, '')
    .replace(/__(sinD|cosD|tanD|fact|lg)/g, '')
    .replace(/[\d+\-*/%.() ,]/g, '');
  if (stripped.length > 0) return '';

  try {
    const sinD = (x: number) => Math.sin((x * Math.PI) / 180);
    const cosD = (x: number) => Math.cos((x * Math.PI) / 180);
    const tanD = (x: number) => Math.tan((x * Math.PI) / 180);

    // M3 SECURITY FIX: Replaced new Function() (dynamic eval) with a pure-JS
    // recursive descent parser. No eval(), no new Function(), no dynamic code
    // generation. This eliminates the CSP 'unsafe-eval' requirement and closes
    // the last code-injection vector in the calculator.
    //
    // The parser handles: + - * / % ** () Math.PI Math.E Math.sin Math.cos
    // Math.tan __lg Math.log Math.sqrt Math.abs __fact __sinD __cosD __tanD
    const result = pureEval(js, {
      factorial,
      sinD,
      cosD,
      tanD,
    });
    if (typeof result !== 'number' || !Number.isFinite(result)) return '';
    return String(Number(result.toFixed(10)));
  } catch {
    return '';
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// Pure-JS Recursive Descent Evaluator (M3 FIX — replaces new Function())
// ═══════════════════════════════════════════════════════════════════════════

interface EvalContext {
  factorial: (n: number) => number;
  sinD: (x: number) => number;
  cosD: (x: number) => number;
  tanD: (x: number) => number;
}

function pureEval(expr: string, ctx: EvalContext): number {
  let pos = 0;
  const n = expr.length;

  const skipSpaces = () => { while (pos < n && expr[pos] === ' ') pos++; };
  const peek = () => { skipSpaces(); return pos < n ? expr[pos] : ''; };

  // expr → term (('+' | '-') term)*
  function parseExpr(): number {
    let r = parseTerm();
    for (;;) {
      const c = peek();
      if (c === '+') { pos++; r += parseTerm(); }
      else if (c === '-') { pos++; r -= parseTerm(); }
      else break;
    }
    return r;
  }

  // term → factor (('*' | '/' | '%') factor)*
  // NOTE: ** (power) is NOT handled here — it has its own higher-precedence
  // level (parsePower), so 2*3^2 = 18 and 2^3^2 = 512 (right-associative),
  // matching standard math convention instead of (2*3)^2 = 36.
  function parseTerm(): number {
    let r = parseFactor();
    for (;;) {
      const c = peek();
      if (c === '*') { pos++; r *= parseFactor(); }
      else if (c === '/') { pos++; const d = parseFactor(); if (d === 0) throw new Error('div0'); r /= d; }
      else if (c === '%') { pos++; r %= parseFactor(); }
      else break;
    }
    return r;
  }

  // factor → ('+'|'-') factor | power
  // Unary minus binds looser than power: -2^2 = -(2^2) = -4 (math convention).
  function parseFactor(): number {
    skipSpaces();
    const c = expr[pos];

    if (c === '-') { pos++; return -parseFactor(); }
    if (c === '+') { pos++; return parseFactor(); }
    return parsePower();
  }

  // power → primary ('**' factor)?  — right-associative: 2^3^2 = 2^(3^2)
  function parsePower(): number {
    const base = parsePrimary();
    skipSpaces();
    if (peek() === '*' && pos + 1 < n && expr[pos + 1] === '*') {
      pos += 2;
      return Math.pow(base, parseFactor());
    }
    return base;
  }

  // primary → '(' expr ')' | number | function(args) | constant
  function parsePrimary(): number {
    skipSpaces();
    const c = expr[pos];

    // Parenthesized expression
    if (c === '(') {
      pos++; // consume (
      const r = parseExpr();
      skipSpaces();
      if (expr[pos] !== ')') throw new Error('missing )');
      pos++; // consume )
      return r;
    }

    // Number (including scientific notation) — strictly validated so that a
    // trailing 'e' (parseFloat("2e") = 2) can never silently drop the exponent.
    if ((c >= '0' && c <= '9') || c === '.') {
      let num = '';
      while (pos < n && ((expr[pos] >= '0' && expr[pos] <= '9') || expr[pos] === '.' || expr[pos] === 'e' || expr[pos] === 'E' || ((expr[pos] === '+' || expr[pos] === '-') && num.length > 0 && (num.endsWith('e') || num.endsWith('E'))))) {
        num += expr[pos];
        pos++;
      }
      if (!/^(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(num)) throw new Error('bad number');
      const val = parseFloat(num);
      if (isNaN(val)) throw new Error('bad number');
      return val;
    }

    // Identifiers (function names, constants)
    if (c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z' || c === '_') {
      let ident = '';
      while (pos < n && ((expr[pos] >= 'a' && expr[pos] <= 'z') || (expr[pos] >= 'A' && expr[pos] <= 'Z') || expr[pos] === '_' || expr[pos] === '.')) {
        ident += expr[pos];
        pos++;
      }

      // Constants
      if (ident === 'Math.PI') return Math.PI;
      if (ident === 'Math.E') return Math.E;

      // Functions — expect '(' args ')'
      skipSpaces();
      if (expr[pos] !== '(') throw new Error('expected ( after ' + ident);
      pos++; // consume (
      const args: number[] = [];
      skipSpaces();
      if (peek() !== ')') {
        args.push(parseExpr());
        while (peek() === ',') { pos++; args.push(parseExpr()); }
      }
      skipSpaces();
      if (expr[pos] !== ')') throw new Error('expected ) after args');
      pos++; // consume )

      // Dispatch to known functions only
      switch (ident) {
        case 'Math.sin': return Math.sin(args[0]);
        case 'Math.cos': return Math.cos(args[0]);
        case 'Math.tan': return Math.tan(args[0]);
        case 'Math.log': return Math.log(args[0]);
        case '__lg': return Math.log10(args[0]);
        case 'Math.sqrt': return Math.sqrt(args[0]);
        case 'Math.abs': return Math.abs(args[0]);
        case '__fact': return ctx.factorial(args[0]);
        case '__sinD': return ctx.sinD(args[0]);
        case '__cosD': return ctx.cosD(args[0]);
        case '__tanD': return ctx.tanD(args[0]);
        default: throw new Error('unknown function: ' + ident);
      }
    }

    throw new Error('unexpected character: ' + c);
  }

  const result = parseExpr();
  skipSpaces();
  if (pos < n) throw new Error('unexpected trailing input');
  return result;
}

/** Match the trailing number in an expression (returns [full, digits] | null). */
function matchTrailingNumber(expr: string): { idx: number; text: string } | null {
  const m = expr.match(/(\d*\.?\d+(?:e[+-]?\d+)?)$/i);
  if (!m) return null;
  return { idx: m.index ?? 0, text: m[1] };
}

/** Negate the trailing number by wrapping it as (-N). */
function negateTrailing(expr: string): string {
  const t = matchTrailingNumber(expr);
  if (!t) return expr;
  return expr.slice(0, t.idx) + `(-${t.text})`;
}

/** Divide trailing number by 100 (percentage). */
function percentTrailing(expr: string): string {
  const t = matchTrailingNumber(expr);
  if (!t) return expr;
  const v = parseFloat(t.text) / 100;
  if (!Number.isFinite(v)) return expr;
  return expr.slice(0, t.idx) + String(v);
}

/** Reciprocal: wrap trailing number as (1/(N)). */
function reciprocalTrailing(expr: string): string {
  const t = matchTrailingNumber(expr);
  if (!t) return expr + '1/(';
  return expr.slice(0, t.idx) + `(1/(${t.text}))`;
}

/** Factorial: wrap trailing number as fact(N). */
function factorialTrailing(expr: string): string {
  const t = matchTrailingNumber(expr);
  if (!t) return expr;
  return expr.slice(0, t.idx) + `fact(${t.text})`;
}

/** Square: append ^2 to trailing number. */
function squareTrailing(expr: string): string {
  const t = matchTrailingNumber(expr);
  if (!t) return expr + '^2';
  return expr + '^2';
}

const OP_INTERNAL: Record<string, string> = {
  '×': '*',
  '÷': '/',
  '−': '-',
};

type KeyVariant = 'function' | 'operator' | 'digit' | 'op' | 'equals' | 'clear' | 'toggle';
type KeyDef = {
  label: string;
  onClick: string;
  variant: KeyVariant;
  font?: string;
  rowSpan2?: boolean;
  colSpan2?: boolean;
  leftAlign?: boolean;
  dynamic?: boolean;
  icon?: LucideIcon;
};

const KEYS: KeyDef[] = [
  // Row 1: DEG, AC, (, ), ⌫
  { label: 'DEG', onClick: 'toggle-angle', variant: 'toggle', font: 'text-xs font-bold', dynamic: true },
  { label: 'AC', onClick: 'AC', variant: 'clear', font: 'text-xs font-semibold text-rose-500/90' },
  { label: '(', onClick: '(', variant: 'function', font: 'text-lg' },
  { label: ')', onClick: ')', variant: 'function', font: 'text-lg' },
  { label: '⌫', onClick: 'backspace', variant: 'function', icon: Delete },

  // Row 2: sin, cos, tan, ln, log
  { label: 'sin', onClick: 'sin(', variant: 'operator', font: 'text-sm' },
  { label: 'cos', onClick: 'cos(', variant: 'operator', font: 'text-sm' },
  { label: 'tan', onClick: 'tan(', variant: 'operator', font: 'text-sm' },
  { label: 'ln', onClick: 'ln(', variant: 'operator', font: 'text-sm' },
  { label: 'log', onClick: 'log(', variant: 'operator', font: 'text-sm' },

  // Row 3: π, e, xʸ, √, x²
  { label: 'π', onClick: 'π', variant: 'operator', font: 'text-lg' },
  { label: 'e', onClick: 'e', variant: 'operator', font: 'text-lg' },
  { label: 'xʸ', onClick: '^', variant: 'operator', font: 'text-lg' },
  { label: '√', onClick: 'sqrt(', variant: 'operator', font: 'text-lg' },
  { label: 'x²', onClick: '^2', variant: 'operator', font: 'text-base' },

  // Row 4: 7, 8, 9, ÷, n!
  { label: '7', onClick: '7', variant: 'digit', font: 'text-xl' },
  { label: '8', onClick: '8', variant: 'digit', font: 'text-xl' },
  { label: '9', onClick: '9', variant: 'digit', font: 'text-xl' },
  { label: '÷', onClick: '÷', variant: 'op', font: 'text-2xl' },
  { label: 'n!', onClick: 'fact', variant: 'op', font: 'text-lg' },

  // Row 5: 4, 5, 6, ×, %
  { label: '4', onClick: '4', variant: 'digit', font: 'text-xl' },
  { label: '5', onClick: '5', variant: 'digit', font: 'text-xl' },
  { label: '6', onClick: '6', variant: 'digit', font: 'text-xl' },
  { label: '×', onClick: '×', variant: 'op', font: 'text-2xl' },
  { label: '%', onClick: 'percent', variant: 'op', font: 'text-lg' },

  // Row 6: 1, 2, 3, −, = (row-span-2)
  { label: '1', onClick: '1', variant: 'digit', font: 'text-xl' },
  { label: '2', onClick: '2', variant: 'digit', font: 'text-xl' },
  { label: '3', onClick: '3', variant: 'digit', font: 'text-xl' },
  { label: '−', onClick: '-', variant: 'op', font: 'text-2xl' },
  { label: '=', onClick: '=', variant: 'equals', font: 'text-2xl', rowSpan2: true },

  // Row 7: 0 (col-span-2, left-align), ., + (= continues from row 6 via row-span-2)
  { label: '0', onClick: '0', variant: 'digit', font: 'text-xl', colSpan2: true, leftAlign: true },
  { label: '.', onClick: '.', variant: 'digit', font: 'text-xl' },
  { label: '+', onClick: '+', variant: 'op', font: 'text-2xl' },
];

function keyClass(variant: KeyVariant): string {
  switch (variant) {
    case 'function':
      return 'bg-muted text-foreground hover:bg-muted/70 border border-border/40';
    case 'operator':
    case 'op':
      return 'bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20';
    case 'digit':
      return 'bg-muted/50 text-foreground hover:bg-muted border border-border/40';
    case 'equals':
      return 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 border border-primary';
    case 'clear':
      return 'bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 border border-rose-500/20';
    case 'toggle':
      return 'bg-primary/15 text-primary hover:bg-primary/25 border border-primary/30';
    default:
      return 'bg-muted/50 text-foreground hover:bg-muted border border-border/40';
  }
}

const HOW_IT_WORKS = [
  { icon: Calculator, title: '1. Type Your Expression', desc: 'Enter any mathematical expression — trig, log, exp, powers, roots, factorials.' },
  { icon: FunctionSquare, title: '2. Use Scientific Functions', desc: 'Access sin, cos, tan, log, ln, e, pi, x^2, sqrt, n!, and more.' },
  { icon: Check, title: '3. Get Instant Results', desc: 'The calculator evaluates your expression with full floating-point precision.' },
];

/** One-line hints for the keypad functions shown in the Live Tape panel. */
const FUNCTION_HINTS: readonly { fn: string; hint: string }[] = [
  { fn: 'sin(', hint: 'sine (DEG/RAD)' },
  { fn: 'cos(', hint: 'cosine (DEG/RAD)' },
  { fn: 'tan(', hint: 'tangent (DEG/RAD)' },
  { fn: 'log(', hint: 'base-10 logarithm' },
  { fn: 'ln(', hint: 'natural logarithm' },
  { fn: 'sqrt(', hint: 'square root' },
  { fn: '^', hint: 'power (xʸ)' },
  { fn: 'π', hint: 'pi constant' },
  { fn: 'e', hint: 'Euler constant' },
];

/** Pretty-print a stored tape expression with calculator symbols (× ÷ − ^). */
function prettyTapeExpr(expr: string): string {
  return expr
    .replace(/\*\*/g, '^')
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')
    .replace(/(?<!\d|\)|\^)-/g, '−');
}

/** Key-chip styling for the reference rows in the Live Tape panel. */
const KBD_CLASS = 'rounded border border-border bg-muted/40 px-1.5 py-0.5 text-[10px] font-bold text-foreground';

export default function ScientificCalculatorClient() {
  const [expr, setExpr] = useState('');
  const [committed, setCommitted] = useState(''); // result set only on `=`
  const [angleMode, setAngleMode] = useState<AngleMode>('deg');
  const [memory, setMemory] = useState(0);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [error, setError] = useState(false);
  // Live Tape — last 12 evaluated calculations, newest first. Local-only state.
  const [history, setHistory] = useState<{ expr: string; result: string }[]>([]);

  // Live preview is derived — no setState in effect.
  const livePreview = useMemo(() => evaluateScientific(expr, angleMode), [expr, angleMode]);
  const displayed = justEvaluated ? committed : (livePreview || (expr ? '' : '0'));

  const press = useCallback((key: string) => {
    setError(false);

    if (key === 'toggle-angle') {
      setAngleMode(m => (m === 'deg' ? 'rad' : 'deg'));
      return;
    }

    // AC — clear all (expr, committed, justEvaluated, error). Deg mode preserved.
    if (key === 'AC') {
      setExpr('');
      setCommitted('');
      setJustEvaluated(false);
      setError(false);
      return;
    }

    // Backspace — multi-char token removal (sin|cos|tan|ln|log|sqrt|exp|abs|pi|**).
    if (key === 'backspace') {
      setExpr(prev => {
        if (!prev) return prev;
        const m = prev.match(/(asin|acos|atan|sin|cos|tan|ln|log|sqrt|exp|abs|pi|\*\*)$/);
        if (m) return prev.slice(0, -m[1].length);
        return prev.slice(0, -1);
      });
      setJustEvaluated(false);
      return;
    }

    // Equals — auto-paren-balance then evaluate.
    if (key === '=') {
      const openCount = (expr.match(/\(/g) || []).length;
      const closeCount = (expr.match(/\)/g) || []).length;
      const balanced = openCount > closeCount ? expr + ')'.repeat(openCount - closeCount) : expr;
      const r = evaluateScientific(balanced, angleMode);
      if (r === '') {
        setError(true);
      } else {
        setExpr(r);
        setCommitted(r);
        setJustEvaluated(true);
        // Append to the Live Tape exactly where the result is committed (newest first, capped at 12).
        setHistory(prev => [{ expr: balanced, result: r }, ...prev].slice(0, 12));
      }
      return;
    }

    // Memory ops (kept for keyboard parity — no on-grid buttons).
    if (key === 'MC') { setMemory(0); return; }
    if (key === 'MR') {
      setExpr(prev => {
        const v = String(Number(memory.toFixed(10)));
        if (justEvaluated) { setJustEvaluated(false); return v; }
        return prev + v;
      });
      return;
    }
    if (key === 'M+' || key === 'M-') {
      const r = evaluateScientific(expr, angleMode);
      if (r !== '') {
        const n = parseFloat(r);
        setMemory(m => (key === 'M+' ? m + n : m - n));
      }
      return;
    }

    // Unary transformations on the trailing number (legacy helpers, kept untouched).
    if (key === 'negate') { setExpr(negateTrailing); setJustEvaluated(false); return; }
    if (key === 'percent') { setExpr(percentTrailing); setJustEvaluated(false); return; }
    if (key === 'recip') { setExpr(reciprocalTrailing); setJustEvaluated(false); return; }
    if (key === 'fact') { setExpr(factorialTrailing); setJustEvaluated(false); return; }
    if (key === 'square') { setExpr(squareTrailing); setJustEvaluated(false); return; }

    // Function/constant/operator/digit insert with continue-after-equals.
    const internal = OP_INTERNAL[key] ?? key;
    setExpr(prev => {
      if (justEvaluated) {
        setJustEvaluated(false);
        // After `=`: an operator (+,-,*,/,^,%,) , x²) chains from the result;
        // everything else (digits, functions, constants) starts a fresh entry.
        const isOperator = /^[+\-*/^%)]$/.test(internal) || internal === '^2';
        if (internal === '.') return '0.';
        if (isOperator) return prev + internal;
        return internal;
      }
      // A second operator key replaces the pending one (7 + × 3 = → 21).
      if (/^[+\-*/]$/.test(internal) && /[+\-*/]$/.test(prev)) return prev.slice(0, -1) + internal;
      // One decimal point per number; after an operator/( it becomes 0.
      if (internal === '.') {
        const runM = prev.match(/(\d*\.?\d*)$/);
        const run = runM ? runM[1] : '';
        if (run.includes('.')) return prev;
        return prev + (run === '' ? '0.' : '.');
      }
      return prev + internal;
    });
  }, [expr, angleMode, justEvaluated, memory]);

  // Stable clear-history handler for the Live Tape panel.
  const clearHistory = useCallback(() => setHistory([]), []);

  // Keyboard support: digits/operators/letters/Enter/Esc/Backspace.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      const k = e.key;
      if (/^\d$/.test(k)) press(k);
      else if (k === '+') press('+');
      else if (k === '-') press('-');
      else if (k === '*') press('×');
      else if (k === '/') { e.preventDefault(); press('÷'); }
      else if (k === '.') press('.');
      else if (k === '%') press('percent');
      else if (k === '^') press('^');
      else if (k === '(' || k === ')') press(k);
      else if (k === 'e') press('e');
      else if (k === 'Enter' || k === '=') { e.preventDefault(); press('='); }
      else if (k === 'Escape') press('AC');
      else if (k === 'Backspace') { e.preventDefault(); press('backspace'); }
      else if (/^[a-zA-Z]$/.test(k)) {
        // Letters: append lowercase so user can type "sin(" etc.
        setExpr(prev => prev + k.toLowerCase());
        setJustEvaluated(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [press]);

  // Display: replace internal operators with pretty symbols.
  const displayExpr = expr
    .replace(/\*\*/g, '^')
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')
    .replace(/(?<!\d|\)|\^)-/g, '−');

  // 3-tier auto-shrink per spec: text-4xl/5xl short, text-3xl/4xl medium, text-2xl/3xl long.
  const result = error ? 'Error' : (displayed || '');
  const resultLen = (displayed || '').replace(/[^0-9.]/g, '').length;
  const resultSize =
    resultLen > 12 ? 'text-2xl sm:text-3xl'
      : resultLen > 8 ? 'text-3xl sm:text-4xl'
        : 'text-4xl sm:text-5xl';

  const keyLabel = (k: KeyDef): string => {
    if (k.dynamic && k.onClick === 'toggle-angle') return angleMode.toUpperCase();
    return k.label;
  };

  return (
    <GeneratorToolShell toolFirst={true} bareTool={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/scientific-calculator.webp"
          alt="Free online scientific calculator with trigonometry, logarithms, exponents, roots, and memory functions"
        />
      }
      title="Scientific Calculator"
      seoTitle="Scientific Calculator"
      seoDescription="Free online scientific calculator. Trigonometry (sin/cos/tan with deg/rad), logarithms, ln, powers, square root, factorial (n!), π, e, memory keys. Keyboard support."
      icon={Calculator}
      statusNote="100% on-device"
      tagline="Trig, logs, powers and constants with full keyboard support."
      inlineNav={<ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/scientific-calculator/" family="Calculators" />}
      features={[
        { icon: FunctionSquare, title: 'Scientific Functions', desc: 'Trigonometry (sin/cos/tan with deg/rad toggle), common & natural logarithms (log/ln), powers (x², xʸ), square root, reciprocal (1/x), factorial (n!), constants π and e.' },
        { icon: MemoryStick, title: 'Memory Keys', desc: 'MC clears, MR recalls, M+ adds the current result to memory, M− subtracts it. A small "M" badge in the display shows when memory holds a non-zero value.' },
        { icon: Keyboard, title: 'Keyboard Support', desc: 'Type digits, operators, letters (for sin, cos, etc.), parens. Enter = equals, Esc = clear, Backspace deletes. Type π by clicking the π button.' },
        { icon: Shield, title: 'Strict & Private', desc: 'The expression is sanitized to a safe charset and ~40 dangerous identifiers are blocked. Only four narrow math helpers reach the evaluator. No network, no signup.' },
      ]}
      faqs={[
        { q: 'What is the difference between deg and rad?', a: 'Trigonometric functions interpret their argument as an angle. In DEG mode, sin(30) = 0.5 (30 degrees). In RAD mode, sin(π/2) = 1 (1.57 radians). The toggle button switches modes; the choice is reflected in the display badge.' },
        { q: 'How does the factorial (n!) work?', a: 'Press n! after typing a non-negative integer (e.g. 5 then n!). The calculator computes 5! = 5 × 4 × 3 × 2 × 1 = 120. Values above 170! exceed JavaScript\'s number range and return Infinity. Factorial is implemented iteratively, capped at 170.' },
        { q: 'What do log and ln calculate?', a: 'log is the common logarithm (base 10) — log(1000) = 3. ln is the natural logarithm (base e) — ln(e) = 1. Both are applied to a value in parentheses, e.g. log(100) or ln(2.718).' },
        { q: 'How do the memory keys work?', a: 'MC (memory clear) sets the stored value to 0. MR (memory recall) inserts the stored value into the current expression. M+ adds the current result to memory. M− subtracts the current result from memory. The memory persists across calculations until you press MC.' },
        { q: 'Is the calculator safe to use?', a: 'Yes. The expression is sanitized to digits, math operators, parens, and known function names. About 40 dangerous identifiers (window, Math, eval, Function, fetch, localStorage, …) are blocked. Only four narrow math helpers (fact, sinD, cosD, tanD) are in scope at evaluation time. No global access is possible.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — calculator: display + keypad together, classic calculator UX (UNTOUCHED) */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-2">
          {/* Display — min-h-[104px], DEG/RAD badge + scrollable expr + 3-tier auto-shrink result */}
          <div className="relative flex min-h-[104px] flex-col justify-end gap-1 px-5 pb-3 pt-6 text-right">
            <div className="flex min-h-[22px] items-center justify-between gap-2">
              {/* DEG/RAD badge */}
              <span className="rounded bg-primary/15 px-1.5 py-0.5 text-xs font-medium text-primary">
                {angleMode === 'deg' ? 'DEG' : 'RAD'}
              </span>
              {/* Expression line — scrollable, framer-motion fade */}
              <div className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap text-right">
                <motion.span
                  key={displayExpr}
                  initial={{ opacity: 0.4 }}
                  animate={{ opacity: 1 }}
                  className="font-mono text-sm text-muted-foreground/80"
                >
                  {displayExpr || '\u00A0'}
                </motion.span>
              </div>
            </div>
            {/* Result — 3-tier auto-shrink */}
            <div
              className={cn(
                'truncate font-mono font-semibold tabular-nums',
                resultSize,
                error ? 'text-rose-500' : 'text-foreground',
              )}
              title={result}
            >
              {error ? 'Error' : (displayed || '\u00A0')}
            </div>
          </div>

          {/* Keypad — 7 rows × 5 cols, 33 buttons, = spans 2 rows, 0 spans 2 cols */}
          <div className="grid grid-cols-5 gap-2 p-4 pt-2">
            {KEYS.map(k => (
              <motion.button
                key={k.label}
                onClick={() => press(k.onClick)}
                whileTap={{ scale: 0.92 }}
                whileHover={{ y: -2, scale: 1.02 }}
                transition={{ type: 'spring', stiffness: 500, damping: 24, mass: 0.6 }}
                className={cn(
                  'relative overflow-hidden inline-flex items-center justify-center rounded-xl font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2',
                  keyClass(k.variant),
                  k.font || 'text-base',
                  k.rowSpan2 ? 'h-[104px] row-span-2' : 'h-12',
                  k.colSpan2 && 'col-span-2',
                  k.leftAlign && 'justify-start pl-5',
                )}
                aria-label={`Calculator key ${k.label}`}
              >
                {/* Equals glow pulse — subtle continuous glow */}
                {k.variant === 'equals' && (
                  <span className="pointer-events-none absolute inset-0 rounded-xl bg-white/20 animate-pulse" />
                )}
                {/* Button content at z-10 above effects */}
                <span className="relative z-10 flex items-center gap-1">
                  {k.icon ? <k.icon className="size-4" /> : keyLabel(k)}
                </span>
              </motion.button>
            ))}
          </div>
              </div>
            </div>

            {/* RIGHT — Live Panel: history tape + functions reference */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Live Tape</h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clearHistory}
                  aria-label="Clear calculation history"
                  className="h-7 px-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground"
                >
                  Clear
                </Button>
              </div>

              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {/* History tape — last 12 evaluated calculations, newest first. Local-only. */}
              <div className="mt-3 space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
                {history.length === 0 ? (
                  <p className="py-6 text-center font-mono text-[11px] text-muted-foreground/70">Run a calculation to build your tape.</p>
                ) : (
                  history.map((h, i) => (
                    <div key={`${h.result}-${i}`} className="flex items-baseline justify-between gap-3 rounded-lg border border-border/40 bg-muted/30 px-3 py-2">
                      <span className="min-w-0 font-mono text-[11px] text-muted-foreground truncate">{prettyTapeExpr(h.expr)}</span>
                      <span className="min-w-0 break-all text-right font-mono text-[12.5px] font-bold text-foreground tabular-nums">{h.result}</span>
                    </div>
                  ))
                )}
              </div>

              {/* Functions reference */}
              <div className="mt-5 border-t border-border/40 pt-4">
                <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Functions</h3>
                <div className="mt-2 grid grid-cols-2 items-center gap-x-4 gap-y-1.5 font-mono text-[10.5px] text-muted-foreground">
                  {FUNCTION_HINTS.map((f) => (
                    <div key={f.fn} className="flex items-center gap-1.5">
                      <kbd className={KBD_CLASS}>{f.fn}</kbd>
                      <span className="truncate">{f.hint}</span>
                    </div>
                  ))}
                </div>
              </div>
              </div>

              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">Every keystroke evaluates instantly on-device — nothing is sent to any server.</p>
            </div>
          </div>
        </div>
      }
    howItWorks={HOW_IT_WORKS}
          />
  );
}
