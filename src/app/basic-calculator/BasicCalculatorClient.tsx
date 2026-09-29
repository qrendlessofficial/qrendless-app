'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Calculator, Shield, Star, Keyboard } from 'lucide-react';

/**
 * Basic Calculator — standard arithmetic keypad with live results.
 * Strict sanitization: only digits, +, -, *, /, ., (, ) and whitespace are
 * passed to the JS evaluator (no `%` ever reaches eval — the % button divides
 * the trailing number by 100 inline). 100% browser-based.
 */

const ALLOWED_CHARS = /^[\d+\-*/.() ]*$/;

function tryEvaluate(expr: string): string {
  if (!expr) return '';
  if (!ALLOWED_CHARS.test(expr)) return '';
  try {
    // Expression is sanitized to only digits, math operators, parens, dot.
    const fn = new Function('"use strict"; return (' + expr + ')');
    const result = fn();
    if (typeof result !== 'number' || !Number.isFinite(result)) return '';
    // Round to 10 sig decimals to dodge float noise, then strip trailing zeros.
    return String(Number(result.toFixed(10)));
  } catch {
    return '';
  }
}

/** Negate the trailing number in the expression by wrapping it like `(-3)`. */
function negateTrailing(expr: string): string {
  const m = expr.match(/(\d*\.?\d+)$/);
  if (!m) return expr;
  const idx = m.index ?? 0;
  // Avoid double-negating an already-wrapped (-N) → just unwrap.
  const before = expr.slice(0, idx);
  if (before.endsWith('(-') && expr.endsWith(')')) return expr;
  return before + `(-${m[1]})`;
}

/** Convert trailing number to its percentage (divide by 100). */
function percentTrailing(expr: string): string {
  const m = expr.match(/(\d*\.?\d+)$/);
  if (!m) return expr;
  const idx = m.index ?? 0;
  const num = parseFloat(m[1]) / 100;
  if (!Number.isFinite(num)) return expr;
  return expr.slice(0, idx) + String(num);
}

type KeyDef = {
  label: string;
  onClick: string;
  variant: 'digit' | 'op' | 'clear' | 'equals';
  span?: 2;
};

const KEYS: KeyDef[] = [
  { label: 'C', onClick: 'C', variant: 'clear' },
  { label: '±', onClick: '±', variant: 'op' },
  { label: '%', onClick: '%', variant: 'op' },
  { label: '÷', onClick: '÷', variant: 'op' },
  { label: '7', onClick: '7', variant: 'digit' },
  { label: '8', onClick: '8', variant: 'digit' },
  { label: '9', onClick: '9', variant: 'digit' },
  { label: '×', onClick: '×', variant: 'op' },
  { label: '4', onClick: '4', variant: 'digit' },
  { label: '5', onClick: '5', variant: 'digit' },
  { label: '6', onClick: '6', variant: 'digit' },
  { label: '−', onClick: '-', variant: 'op' },
  { label: '1', onClick: '1', variant: 'digit' },
  { label: '2', onClick: '2', variant: 'digit' },
  { label: '3', onClick: '3', variant: 'digit' },
  { label: '+', onClick: '+', variant: 'op' },
  { label: '0', onClick: '0', variant: 'digit', span: 2 },
  { label: '.', onClick: '.', variant: 'digit' },
  { label: '=', onClick: '=', variant: 'equals' },
];

const OP_INTERNAL: Record<string, string> = {
  '×': '*',
  '÷': '/',
  '−': '-',
};

function keyClass(variant: KeyDef['variant']): string {
  switch (variant) {
    case 'clear':
      return 'bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/20';
    case 'op':
      return 'bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20';
    case 'equals':
      return 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 border border-primary';
    default:
      return 'bg-muted/50 text-foreground hover:bg-muted border border-border/40';
  }
}

export default function BasicCalculatorClient() {
  const [expr, setExpr] = useState('');
  const [committed, setCommitted] = useState(''); // result set only on `=`
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [error, setError] = useState(false);

  // Live preview is derived — no setState in effect.
  const livePreview = useMemo(() => tryEvaluate(expr), [expr]);
  const displayed = justEvaluated ? committed : (livePreview || (expr ? '' : '0'));

  const press = useCallback((key: string) => {
    setError(false);

    if (key === 'C') {
      setExpr('');
      setCommitted('');
      setJustEvaluated(false);
      return;
    }

    if (key === '=') {
      const r = tryEvaluate(expr);
      if (r === '') {
        setError(true);
      } else {
        setExpr(r);
        setCommitted(r);
        setJustEvaluated(true);
      }
      return;
    }

    if (key === '±') {
      setExpr(prev => negateTrailing(prev));
      setJustEvaluated(false);
      return;
    }

    if (key === '%') {
      setExpr(prev => percentTrailing(prev));
      setJustEvaluated(false);
      return;
    }

    // Digits, operators, decimal, parens.
    const internal = OP_INTERNAL[key] ?? key;
    setExpr(prev => {
      // After `=`, start fresh on a digit/decimal, or chain on an operator.
      if (justEvaluated) {
        if (/[\d.]/.test(internal)) {
          setJustEvaluated(false);
          return internal;
        }
        setJustEvaluated(false);
        return prev + internal;
      }
      return prev + internal;
    });
  }, [expr, justEvaluated]);

  // Keyboard support.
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
      else if (k === '%') press('%');
      else if (k === '(' || k === ')') press(k);
      else if (k === 'Enter' || k === '=') { e.preventDefault(); press('='); }
      else if (k === 'Escape') press('C');
      else if (k === 'Backspace') {
        e.preventDefault();
        setExpr(prev => prev.slice(0, -1));
        setJustEvaluated(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [press]);

  const displayExpr = expr.replace(/\*/g, '×').replace(/\//g, '÷').replace(/(?<!\d)-/g, '−');

  return (
    <GeneratorToolShell toolFirst={true}
      title="Basic Calculator"
      seoTitle="Basic Calculator"
      seoDescription="Free online basic calculator with a keypad UI. Add, subtract, multiply, divide, percent, negate. Keyboard support, live results. 100% browser-based, no signup, unlimited."
      features={[
        { icon: Calculator, title: 'Full Keypad', desc: 'Standard 4×5 calculator layout: digits 0-9, +, −, ×, ÷, %, ±, decimal, clear, equals. Live result preview as you type.' },
        { icon: Keyboard, title: 'Keyboard Support', desc: 'Type numbers and operators directly. Enter = equals, Esc = clear, Backspace deletes the last char. Works on any keyboard, any device.' },
        { icon: Shield, title: '100% Private', desc: 'Every calculation runs entirely in your browser. No network request, no signup, no server. Your math never leaves your device.' },
        { icon: Star, title: 'Strict & Safe', desc: 'The expression is sanitized to digits and operators only — no template literals, no property access. Chained calculations continue from the previous result.' },
      ]}
      faqs={[
        { q: 'Is this basic calculator free?', a: 'Yes, completely free with no signup, no daily limit, and no ads inside the tool. Use it as often as you need, on any device.' },
        { q: 'Can I use my keyboard?', a: 'Yes. Type digits and +, -, *, / directly. Press Enter (or =) for equals, Esc for clear, Backspace to delete the last character. The calculator intercepts these keys globally so you never need to click.' },
        { q: 'How does the % button work?', a: 'The percent button converts the trailing number to its percentage value (divides by 100). So pressing 5 then % turns it into 0.05, ready to use in further calculations. It never uses JavaScript\'s modulo operator.' },
        { q: 'What does ± do?', a: 'It negates the trailing number by wrapping it as (-N). So an entry like 5 becomes (-5). You can negate any operand in your expression, not just the first one.' },
        { q: 'What happens after I press =?', a: 'The result becomes the new expression. If you press a digit, the calculator starts fresh; if you press an operator, it chains from the result (e.g. = then × then 5 multiplies the previous result by 5).' },
      ]}
      toolArea={
        <div className="space-y-4">
          {/* Display */}
          <div className="rounded-lg border border-border/60 bg-background px-4 py-3 min-h-[92px] flex flex-col justify-end">
            <div className="text-right text-xs sm:text-sm text-muted-foreground font-mono break-all min-h-[18px] leading-tight">
              {displayExpr || '\u00A0'}
            </div>
            <div className={`text-right text-2xl sm:text-3xl font-bold font-mono break-all mt-1 leading-tight ${error ? 'text-red-500' : 'text-foreground'}`}>
              {error ? 'Error' : (displayed || '\u00A0')}
            </div>
          </div>

          {/* Keypad */}
          <div className="grid grid-cols-4 gap-2">
            {KEYS.map(k => (
              <Button
                key={k.label}
                onClick={() => press(k.onClick)}
                className={`h-12 sm:h-14 text-base sm:text-lg font-semibold rounded-lg active:scale-95 transition-transform ${keyClass(k.variant)} ${k.span === 2 ? 'col-span-2' : ''}`}
                aria-label={`Calculator key ${k.label}`}
              >
                {k.label}
              </Button>
            ))}
          </div>

          <p className="text-[10px] text-muted-foreground/70 text-center">
            Keyboard: digits, +, -, *, /, Enter (=), Esc (clear), Backspace (delete)
          </p>
        </div>
      }
    />
  );
}
