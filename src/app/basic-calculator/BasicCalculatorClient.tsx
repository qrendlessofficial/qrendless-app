'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import ContentPageShell from '@/components/shared/ContentPageShell';
import dynamic from 'next/dynamic';
import { Calculator, Shield, Star, Keyboard, Delete, Moon, Sun, History } from 'lucide-react';
import { useTheme } from 'next-themes';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

/**
 * Basic Calculator — standalone premium design matching reference site.
 * Full-screen calculator card (dark bg, amber accents, orange equals).
 * SEO content (features, FAQ, CTA) below the fold.
 * Math logic UNCHANGED.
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

function keyClass(variant: KeyDef['variant']): string {
  switch (variant) {
    case 'clear':
      return 'bg-zinc-800 dark:bg-zinc-800 text-rose-400 hover:bg-zinc-700';
    case 'op':
      return 'bg-amber-950/40 dark:bg-amber-950/40 text-amber-400 hover:bg-amber-900/40 font-semibold';
    case 'equals':
      return 'bg-orange-500 text-white shadow-lg shadow-orange-500/40 hover:bg-orange-600 font-bold';
    default:
      return 'bg-zinc-800 dark:bg-zinc-800 text-white hover:bg-zinc-700';
  }
}

export default function BasicCalculatorClient() {
  const [expr, setExpr] = useState('');
  const [committed, setCommitted] = useState('');
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [error, setError] = useState(false);
  const { theme, setTheme } = useTheme();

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
  const isDark = theme === 'dark';

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col bg-zinc-950 dark:bg-zinc-950">
        {/* Standalone calculator — fills the viewport */}
        <div className="flex-1 flex items-center justify-center px-4 py-4">
          <div className="w-full max-w-[400px]">
            {/* Calculator card — matches reference site exactly */}
            <div className="relative overflow-hidden rounded-[32px] border border-zinc-800 bg-zinc-900 shadow-2xl shadow-black/50 p-5 sm:p-6">
              {/* Ambient glow — warm amber radial at top */}
              <div className="pointer-events-none absolute -top-16 left-1/2 h-40 w-56 -translate-x-1/2 rounded-full bg-amber-500/12 blur-3xl" aria-hidden="true" />
              <div className="pointer-events-none absolute -bottom-10 -right-6 h-28 w-28 rounded-full bg-amber-400/8 blur-3xl" aria-hidden="true" />

              <div className="relative">
                {/* Brand row */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white shadow-lg shadow-orange-500/30 text-lg font-bold">
                      <Calculator className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-base font-bold text-white leading-tight">Calc</p>
                      <p className="text-[11px] text-zinc-500 leading-tight">Premium calculator</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTheme(isDark ? 'light' : 'dark')}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-white hover:bg-zinc-700 transition-colors"
                    aria-label="Toggle theme"
                  >
                    {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                  </button>
                </div>

                {/* Display — thin font, right-aligned, tabular-nums, auto-shrink */}
                <div className="rounded-2xl bg-zinc-950/60 px-5 py-4 min-h-[110px] flex flex-col justify-end mb-3 overflow-hidden">
                  <div className="text-right text-xs text-zinc-600 font-mono tabular-nums break-all min-h-[16px] leading-tight truncate">
                    {displayExpr || '\u00A0'}
                  </div>
                  <div className={`text-right font-mono tabular-nums break-all mt-1 leading-tight ${displayFontSize(displayed)} ${error ? 'text-rose-500 font-bold' : 'font-light text-white'}`}>
                    {formattedDisplay}
                  </div>
                </div>

                {/* Keypad — 5×4 grid, h-14, rounded-2xl, gap-3 */}
                <div className="grid grid-cols-4 gap-3">
                  {KEYS.map(k => (
                    <button
                      key={k.label}
                      type="button"
                      onClick={() => press(k.onClick)}
                      className={`h-14 text-xl font-medium rounded-2xl transition-all active:scale-95 focus-visible:ring-2 focus-visible:ring-orange-400/60 focus-visible:ring-offset-1 focus-visible:ring-offset-zinc-900 ${keyClass(k.variant)} ${k.span === 2 ? 'col-span-2 text-left pl-6' : ''}`}
                      aria-label={`Calculator key ${k.label}`}
                    >
                      {k.label}
                    </button>
                  ))}
                </div>

                {/* Footer inside card */}
                <div className="flex items-center justify-between mt-3">
                  <p className="text-[11px] text-zinc-600">
                    Use your keyboard · Esc clear · Enter =
                  </p>
                  <button
                    type="button"
                    onClick={() => { setExpr(prev => prev.slice(0, -1)); setJustEvaluated(false); }}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-800 text-zinc-500 hover:text-white hover:bg-zinc-700 transition-colors"
                    aria-label="Backspace"
                  >
                    <Delete className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Credit footer */}
            <div className="flex items-center justify-between mt-3 px-1">
              <p className="text-[11px] text-zinc-600">
                Crafted with <span className="text-orange-500">care</span>
              </p>
              <p className="text-[11px] text-zinc-700 font-mono">v1.0</p>
            </div>
          </div>
        </div>

        {/* SEO content below the fold — features + FAQ */}
        <section className="bg-zinc-950 border-t border-zinc-900 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 max-w-5xl mx-auto">
              {[
                { icon: Calculator, title: 'Full Keypad', desc: 'Standard 4×5 calculator layout: digits 0-9, +, −, ×, ÷, %, ±, decimal, clear, equals. Live result preview as you type.' },
                { icon: Keyboard, title: 'Keyboard Support', desc: 'Type numbers and operators directly. Enter = equals, Esc = clear, Backspace deletes the last char. Works on any keyboard, any device.' },
                { icon: Shield, title: '100% Private', desc: 'Every calculation runs entirely in your browser. No network request, no signup, no server. Your math never leaves your device.' },
                { icon: Star, title: 'Strict & Safe', desc: 'The expression is sanitized to digits and operators only — no template literals, no property access. Chained calculations continue from the previous result.' },
              ].map((f) => {
                const Icon = f.icon;
                return (
                  <div key={f.title} className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 sm:p-5">
                    <div className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-500 mb-3"><Icon className="h-4 w-4 sm:h-5 sm:w-5" /></div>
                    <h3 className="text-sm sm:text-base font-bold text-white mb-1.5">{f.title}</h3>
                    <p className="text-[11px] sm:text-xs text-zinc-400 leading-relaxed">{f.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-zinc-900/50 border-t border-zinc-900 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-3xl mx-auto">
              <div className="space-y-2">
                {[
                  { q: 'Is this basic calculator free?', a: 'Yes, completely free with no signup, no daily limit, and no ads inside the tool. Use it as often as you need, on any device.' },
                  { q: 'Can I use my keyboard?', a: 'Yes. Type digits and +, -, *, / directly. Press Enter (or =) for equals, Esc for clear, Backspace to delete the last character.' },
                  { q: 'How does the % button work?', a: 'The percent button converts the trailing number to its percentage value (divides by 100). So pressing 5 then % turns it into 0.05.' },
                  { q: 'What does ± do?', a: 'It negates the trailing number by wrapping it as (-N). So an entry like 5 becomes (-5).' },
                  { q: 'What happens after I press =?', a: 'The result becomes the new expression. If you press a digit, the calculator starts fresh; if you press an operator, it chains from the result.' },
                ].map((item, i) => (
                  <details key={i} className="group rounded-lg border border-zinc-800 bg-zinc-900/50 p-3 sm:p-4 hover:border-zinc-700 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3"><span className="text-xs sm:text-sm font-semibold text-white flex-1">{item.q}</span></summary>
                    <p className="mt-2 text-[11px] sm:text-xs text-zinc-400 leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="relative overflow-hidden bg-gradient-to-br from-orange-600 via-orange-500 to-amber-500">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">Ready to calculate?</h2>
            <p className="text-xs sm:text-sm text-white/80 mb-4 max-w-lg mx-auto">Free, no signup, no watermark. 100% browser-based. Your math never leaves your device.</p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-orange-600 hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg no-underline">Open calculator</a>
          </div>
        </section>

        <div className="mt-auto">
          <PremiumFooter />
        </div>
      </div>
    </ContentPageShell>
  );
}
