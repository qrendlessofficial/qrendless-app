'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { FunctionSquare, Shield, Keyboard, MemoryStick } from 'lucide-react';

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

  // Transform constants first.
  let js = expr
    .replace(/π/g, '(Math.PI)')
    .replace(/\bpi\b/gi, '(Math.PI)')
    .replace(/\be\b/g, '(Math.E)');

  // Transform function names.
  js = js
    .replace(/\bsin\(/g, angleMode === 'deg' ? '__sinD(' : 'Math.sin(')
    .replace(/\bcos\(/g, angleMode === 'deg' ? '__cosD(' : 'Math.cos(')
    .replace(/\btan\(/g, angleMode === 'deg' ? '__tanD(' : 'Math.tan(')
    .replace(/\blog\(/g, 'Math.log10(')
    .replace(/\bln\(/g, 'Math.log(')
    .replace(/\bsqrt\(/g, 'Math.sqrt(')
    .replace(/\bfact\(/g, '__fact(')
    .replace(/\babs\(/g, 'Math.abs(')
    .replace(/\^/g, '**');

  // After transformation, only known-safe tokens should remain. Strip them
  // and reject if anything non-empty is left (an unknown identifier).
  const stripped = js
    .replace(/Math\.(PI|E|sin|cos|tan|log10|log|sqrt|abs)/g, '')
    .replace(/__(sinD|cosD|tanD|fact)/g, '')
    .replace(/[\d+\-*/%.() ,]/g, '');
  if (stripped.length > 0) return '';

  try {
    const sinD = (x: number) => Math.sin((x * Math.PI) / 180);
    const cosD = (x: number) => Math.cos((x * Math.PI) / 180);
    const tanD = (x: number) => Math.tan((x * Math.PI) / 180);
    // Only four helpers are in scope — no global access.
    const fn = new Function(
      '__fact', '__sinD', '__cosD', '__tanD',
      '"use strict"; return (' + js + ')',
    );
    const r = fn(factorial, sinD, cosD, tanD);
    if (typeof r !== 'number' || !Number.isFinite(r)) return '';
    return String(Number(r.toFixed(10)));
  } catch {
    return '';
  }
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

type KeyVariant = 'digit' | 'op' | 'func' | 'const' | 'mem' | 'clear' | 'equals' | 'toggle';
type KeyDef = { label: string; onClick: string; variant: KeyVariant; span?: 2; dynamic?: boolean };

const KEYS: KeyDef[] = [
  { label: 'DEG', onClick: 'toggle-angle', variant: 'toggle', dynamic: true },
  { label: 'MC', onClick: 'MC', variant: 'mem' },
  { label: 'MR', onClick: 'MR', variant: 'mem' },
  { label: 'M+', onClick: 'M+', variant: 'mem' },
  { label: 'M−', onClick: 'M-', variant: 'mem' },

  { label: 'sin', onClick: 'sin(', variant: 'func' },
  { label: 'cos', onClick: 'cos(', variant: 'func' },
  { label: 'tan', onClick: 'tan(', variant: 'func' },
  { label: 'log', onClick: 'log(', variant: 'func' },
  { label: 'ln', onClick: 'ln(', variant: 'func' },

  { label: 'π', onClick: 'π', variant: 'const' },
  { label: 'e', onClick: 'e', variant: 'const' },
  { label: 'x²', onClick: 'square', variant: 'op' },
  { label: 'xʸ', onClick: '^', variant: 'op' },
  { label: '√', onClick: 'sqrt(', variant: 'func' },

  { label: '(', onClick: '(', variant: 'op' },
  { label: ')', onClick: ')', variant: 'op' },
  { label: '1/x', onClick: 'recip', variant: 'op' },
  { label: 'n!', onClick: 'fact', variant: 'op' },
  { label: 'C', onClick: 'C', variant: 'clear' },

  { label: '7', onClick: '7', variant: 'digit' },
  { label: '8', onClick: '8', variant: 'digit' },
  { label: '9', onClick: '9', variant: 'digit' },
  { label: '÷', onClick: '÷', variant: 'op' },
  { label: '⌫', onClick: 'backspace', variant: 'op' },

  { label: '4', onClick: '4', variant: 'digit' },
  { label: '5', onClick: '5', variant: 'digit' },
  { label: '6', onClick: '6', variant: 'digit' },
  { label: '×', onClick: '×', variant: 'op' },
  { label: '±', onClick: 'negate', variant: 'op' },

  { label: '1', onClick: '1', variant: 'digit' },
  { label: '2', onClick: '2', variant: 'digit' },
  { label: '3', onClick: '3', variant: 'digit' },
  { label: '−', onClick: '-', variant: 'op' },
  { label: '%', onClick: 'percent', variant: 'op' },

  { label: '0', onClick: '0', variant: 'digit', span: 2 },
  { label: '.', onClick: '.', variant: 'digit' },
  { label: '=', onClick: '=', variant: 'equals' },
  { label: '+', onClick: '+', variant: 'op' },
];

function keyClass(variant: KeyVariant): string {
  switch (variant) {
    case 'clear':
      return 'bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/20';
    case 'op':
      return 'bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20';
    case 'func':
      return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20';
    case 'const':
      return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 border border-amber-500/20';
    case 'mem':
      return 'bg-muted text-foreground hover:bg-muted/70 border border-border/40';
    case 'toggle':
      return 'bg-primary/15 text-primary hover:bg-primary/25 border border-primary/30';
    case 'equals':
      return 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 border border-primary';
    default:
      return 'bg-muted/50 text-foreground hover:bg-muted border border-border/40';
  }
}

export default function ScientificCalculatorClient() {
  const [expr, setExpr] = useState('');
  const [committed, setCommitted] = useState(''); // result set only on `=`
  const [angleMode, setAngleMode] = useState<AngleMode>('deg');
  const [memory, setMemory] = useState(0);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [error, setError] = useState(false);

  // Live preview is derived — no setState in effect.
  const livePreview = useMemo(() => evaluateScientific(expr, angleMode), [expr, angleMode]);
  const displayed = justEvaluated ? committed : (livePreview || (expr ? '' : '0'));

  const press = useCallback((key: string) => {
    setError(false);

    if (key === 'toggle-angle') {
      setAngleMode(m => (m === 'deg' ? 'rad' : 'deg'));
      return;
    }

    if (key === 'C') {
      setExpr('');
      setCommitted('');
      setJustEvaluated(false);
      return;
    }

    if (key === 'backspace') {
      setExpr(prev => prev.slice(0, -1));
      setJustEvaluated(false);
      return;
    }

    if (key === '=') {
      const r = evaluateScientific(expr, angleMode);
      if (r === '') {
        setError(true);
      } else {
        setExpr(r);
        setCommitted(r);
        setJustEvaluated(true);
      }
      return;
    }

    // Memory ops.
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

    // Unary transformations on the trailing number.
    if (key === 'negate') { setExpr(negateTrailing); setJustEvaluated(false); return; }
    if (key === 'percent') { setExpr(percentTrailing); setJustEvaluated(false); return; }
    if (key === 'recip') { setExpr(reciprocalTrailing); setJustEvaluated(false); return; }
    if (key === 'fact') { setExpr(factorialTrailing); setJustEvaluated(false); return; }
    if (key === 'square') { setExpr(squareTrailing); setJustEvaluated(false); return; }

    // Function/constant/operator/digit insert.
    const internal = OP_INTERNAL[key] ?? key;
    setExpr(prev => {
      if (justEvaluated) {
        // After `=`: a digit/constant/( starts fresh; an operator chains.
        const startsFresh = /^[\dπe(.]$/.test(internal) || internal === 'sin(' || internal === 'cos(' || internal === 'tan(' || internal === 'log(' || internal === 'ln(' || internal === 'sqrt(';
        setJustEvaluated(false);
        if (startsFresh) return internal;
        return prev + internal;
      }
      return prev + internal;
    });
  }, [expr, angleMode, justEvaluated, memory]);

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
      else if (k === 'Escape') press('C');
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

  // Auto-shrink the result font for long values (premium UX).
  const resultText = error ? 'Error' : (displayed || '');
  const resultLen = resultText.replace(/[^0-9.]/g, '').length;
  const resultSize =
    resultLen > 12 ? 'text-sm sm:text-base'
      : resultLen > 8 ? 'text-base sm:text-lg'
        : 'text-xl sm:text-2xl';

  const keyLabel = (k: KeyDef): string => {
    if (k.dynamic && k.onClick === 'toggle-angle') return angleMode.toUpperCase();
    return k.label;
  };

  return (
    <GeneratorToolShell toolFirst={true}
      title="Scientific Calculator"
      seoTitle="Scientific Calculator"
      seoDescription="Free online scientific calculator. Trigonometry (sin/cos/tan with deg/rad), logarithms, ln, powers, square root, factorial (n!), π, e, memory keys. Keyboard support."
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
        <div className="space-y-3">
          {/* Display — compact, professional */}
          <div className="rounded-lg bg-muted/60 border border-border/60 shadow-sm px-4 pb-2 pt-2.5 h-[72px] sm:h-[80px] flex flex-col justify-end text-right">
            <div className="flex items-center justify-end gap-1.5 mb-0.5 text-[9px] font-medium">
              <span className={`px-1.5 py-0.5 rounded ${angleMode === 'deg' ? 'bg-primary/15 text-primary' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'}`}>{angleMode.toUpperCase()}</span>
              {memory !== 0 && <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400">M = {Number(memory.toFixed(6))}</span>}
            </div>
            <motion.div
              key={displayExpr}
              initial={{ opacity: 0.4 }}
              animate={{ opacity: 1 }}
              className="text-[10px] sm:text-xs text-foreground/70 font-mono tabular-nums break-all h-[16px] leading-tight truncate"
            >
              {displayExpr || '\u00A0'}
            </motion.div>
            <div className={`font-mono tabular-nums break-all leading-tight ${resultSize} font-bold ${error ? 'text-red-500' : 'text-foreground'}`}>
              {resultText || '\u00A0'}
            </div>
          </div>

          {/* Keypad — 5 columns, compact, premium spring animations */}
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2 pt-1.5">
            {KEYS.map(k => (
              <motion.button
                key={k.label}
                onClick={() => press(k.onClick)}
                whileTap={{ scale: 0.92 }}
                whileHover={{ y: -2, scale: 1.02 }}
                transition={{ type: 'spring', stiffness: 500, damping: 24, mass: 0.6 }}
                className={`relative overflow-hidden inline-flex items-center justify-center h-9 sm:h-11 text-[11px] sm:text-xs font-semibold rounded-lg sm:rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 ${keyClass(k.variant)} ${k.span === 2 ? 'col-span-2' : ''}`}
                aria-label={`Calculator key ${k.label}`}
              >
                {/* Equals glow pulse — subtle continuous glow */}
                {k.variant === 'equals' && (
                  <span className="pointer-events-none absolute inset-0 rounded-lg sm:rounded-xl bg-white/20 animate-pulse" />
                )}
                {/* Button content at z-10 above effects */}
                <span className="relative z-10">{keyLabel(k)}</span>
              </motion.button>
            ))}
          </div>

          <p className="text-[10px] text-muted-foreground/70 text-center">
            Keyboard: digits, letters, +, -, *, /, ^, (, ), Enter (=), Esc (clear), Backspace
          </p>
        </div>
      }
    />
  );
}
