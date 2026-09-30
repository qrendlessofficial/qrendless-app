'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Calculator, Shield, Star, Keyboard, Delete } from 'lucide-react';

/**
 * Basic Calculator — premium design matching reference screenshots.
 * Dark mode: thin font, dark gray buttons, golden-brown operators, orange =.
 * Light mode: bold font, light gray buttons, pale orange operators, orange =.
 * Math logic is UNCHANGED. Only the UI is upgraded.
 */

const ALLOWED_CHARS = /^[\d+\-*/.() ]*$/;

function tryEvaluate(expr: string): string {
  if (!expr) return '';
  if (!ALLOWED_CHARS.test(expr)) return '';
  try {
    const fn = new Function('"use strict"; return (' + expr + ')');
    const result = fn();
    if (typeof result !== 'number' || !Number.isFinite(result)) return '';
    return String(Number(result.toFixed(10)));
  } catch { return ''; }
}

function negateTrailing(expr: string): string {
  const m = expr.match(/(\d*\.?\d+)$/);
  if (!m) return expr;
  const idx = m.index ?? 0;
  const before = expr.slice(0, idx);
  if (before.endsWith('(-') && expr.endsWith(')')) return expr;
  return before + `(-${m[1]})`;
}

function percentTrailing(expr: string): string {
  const m = expr.match(/(\d*\.?\d+)$/);
  if (!m) return expr;
  const idx = m.index ?? 0;
  const num = parseFloat(m[1]) / 100;
  if (!Number.isFinite(num)) return expr;
  return expr.slice(0, idx) + String(num);
}

type KeyDef = { label: string; onClick: string; variant: 'digit' | 'op' | 'clear' | 'equals'; span?: 2 };

const KEYS: KeyDef[] = [
  { label: 'AC', onClick: 'C', variant: 'clear' },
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

const OP_INTERNAL: Record<string, string> = { '×': '*', '÷': '/', '−': '-' };

function displayFontSize(value: string): string {
  const len = value.replace(/[-.]/g, '').length;
  if (len <= 8) return 'text-5xl sm:text-6xl';
  if (len <= 11) return 'text-4xl sm:text-5xl';
  return 'text-3xl sm:text-4xl';
}

function formatDisplay(value: string): string {
  if (!value || value === 'Error' || value === '0') return value;
  const num = parseFloat(value);
  if (!Number.isFinite(num)) return value;
  if (Math.abs(num) >= 1e15 || (Math.abs(num) > 0 && Math.abs(num) < 1e-9)) return num.toExponential(6);
  return num.toLocaleString('en-US', { maximumFractionDigits: 10 });
}

/** Button classes — matches both dark + light screenshots */
function keyClass(variant: KeyDef['variant']): string {
  switch (variant) {
    case 'clear':
      // AC: same gray bg as digits, but red/rose text (both modes)
      return 'bg-zinc-100 dark:bg-zinc-800 text-rose-500 dark:text-rose-400 hover:bg-zinc-200 dark:hover:bg-zinc-700';
    case 'op':
      // Operators: pale orange bg in light, dark amber bg in dark; orange text
      return 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/40 font-semibold';
    case 'equals':
      // Equals: vibrant orange with glow (same in both modes)
      return 'bg-orange-500 text-white shadow-lg shadow-orange-500/40 hover:bg-orange-600 font-bold';
    default:
      // Digits: light gray in light, dark gray in dark
      return 'bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white hover:bg-zinc-200 dark:hover:bg-zinc-700';
  }
}

export default function BasicCalculatorClient() {
  const [expr, setExpr] = useState('');
  const [committed, setCommitted] = useState('');
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [error, setError] = useState(false);

  const livePreview = useMemo(() => tryEvaluate(expr), [expr]);
  const displayed = justEvaluated ? committed : (livePreview || (expr ? '' : '0'));
  const formattedDisplay = error ? 'Error' : (displayed ? formatDisplay(displayed) : '\u00A0');

  const press = useCallback((key: string) => {
    setError(false);
    if (key === 'C') { setExpr(''); setCommitted(''); setJustEvaluated(false); return; }
    if (key === '=') {
      const r = tryEvaluate(expr);
      if (r === '') { setError(true); } else { setExpr(r); setCommitted(r); setJustEvaluated(true); }
      return;
    }
    if (key === '±') { setExpr(prev => negateTrailing(prev)); setJustEvaluated(false); return; }
    if (key === '%') { setExpr(prev => percentTrailing(prev)); setJustEvaluated(false); return; }
    const internal = OP_INTERNAL[key] ?? key;
    setExpr(prev => {
      if (justEvaluated) {
        if (/[\d.]/.test(internal)) { setJustEvaluated(false); return internal; }
        setJustEvaluated(false); return prev + internal;
      }
      return prev + internal;
    });
  }, [expr, justEvaluated]);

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
      else if (k === 'Backspace') { e.preventDefault(); setExpr(prev => prev.slice(0, -1)); setJustEvaluated(false); }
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
        <div className="relative">
          {/* Ambient glow — warm top gradient (both modes) */}
          <div className="pointer-events-none absolute -top-8 left-1/2 h-32 w-48 -translate-x-1/2 rounded-full bg-amber-400/10 dark:bg-amber-500/15 blur-3xl" aria-hidden="true" />

          <div className="relative space-y-3">
            {/* Display — thin font in dark, bold in light; right-aligned, tabular-nums */}
            <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-900/60 px-5 py-4 min-h-[110px] flex flex-col justify-end overflow-hidden">
              {/* Expression line */}
              <div className="text-right text-xs text-zinc-400 dark:text-zinc-500 font-mono tabular-nums break-all min-h-[16px] leading-tight truncate">
                {displayExpr || '\u00A0'}
              </div>
              {/* Result — auto-shrink, font weight changes per mode */}
              <div className={`text-right font-mono tabular-nums break-all mt-1 leading-tight ${displayFontSize(displayed)} ${error ? 'text-rose-500 font-bold' : 'font-extrabold dark:font-light text-black dark:text-white'}`}>
                {formattedDisplay}
              </div>
            </div>

            {/* Keypad — 5 rows × 4 cols, h-14, rounded-2xl, gap-3 */}
            <div className="grid grid-cols-4 gap-3">
              {KEYS.map(k => (
                <button
                  key={k.label}
                  type="button"
                  onClick={() => press(k.onClick)}
                  className={`h-14 text-xl font-medium rounded-2xl transition-all active:scale-95 focus-visible:ring-2 focus-visible:ring-orange-400/60 focus-visible:ring-offset-1 ${keyClass(k.variant)} ${k.span === 2 ? 'col-span-2 text-left pl-6' : ''}`}
                  aria-label={`Calculator key ${k.label}`}
                >
                  {k.label}
                </button>
              ))}
            </div>

            {/* Footer — hint + backspace */}
            <div className="flex items-center justify-between pt-0.5">
              <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
                Use your keyboard · Esc clear · Enter =
              </p>
              <button
                type="button"
                onClick={() => { setExpr(prev => prev.slice(0, -1)); setJustEvaluated(false); }}
                className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-[11px] font-medium transition-all active:scale-95"
                aria-label="Backspace"
              >
                <Delete className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      }
    />
  );
}
