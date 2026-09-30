'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import ContentPageShell from '@/components/shared/ContentPageShell';
import dynamic from 'next/dynamic';
import { Calculator, Delete, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

/**
 * Basic Calculator — uses the MAIN WEBSITE's primary colour (not amber/orange).
 * Clean premium design. No extra dark mode. Math logic UNCHANGED.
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

type KeyDef = { label: string; onClick: string; variant: 'digit' | 'op' | 'func' | 'clear' | 'equals'; span?: 2 };

const KEYS: KeyDef[] = [
  { label: 'AC', onClick: 'C', variant: 'clear' },
  { label: '±', onClick: '±', variant: 'func' },
  { label: '%', onClick: '%', variant: 'func' },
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

/** Uses the WEBSITE's --primary colour (not amber/orange) */
function keyClass(variant: KeyDef['variant']): string {
  switch (variant) {
    case 'clear':
      return 'bg-muted/40 hover:bg-rose-500/15 text-rose-500 font-semibold shadow-sm';
    case 'func':
      return 'bg-muted/40 hover:bg-muted/70 text-muted-foreground shadow-sm';
    case 'op':
      return 'bg-primary/10 hover:bg-primary/20 text-primary dark:text-primary font-semibold shadow-sm';
    case 'equals':
      return 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/30 active:scale-95 font-bold';
    default:
      return 'bg-muted/60 hover:bg-muted text-foreground active:bg-muted/80 shadow-sm';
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
      {/* Clean page background — uses site theme (bg-background), no extra dark mode */}
      <div className="flex min-h-dvh flex-col bg-background">
        {/* Calculator — centered */}
        <div className="flex flex-1 items-center justify-center px-4 py-4">
          <div className="w-full max-w-[400px]">
            {/* Premium card — uses site theme tokens, no hardcoded dark bg */}
            <div className="relative overflow-hidden rounded-[28px] border border-border/40 bg-card shadow-2xl shadow-black/10 p-4">

              <div className="relative">
                {/* Brand row — uses primary colour (site theme) */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/30">
                      <Calculator className="h-5 w-5" />
                    </div>
                    <div className="leading-none">
                      <p className="text-sm font-semibold tracking-tight text-foreground">Calc</p>
                      <p className="text-[11px] text-muted-foreground">Premium calculator</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTheme(isDark ? 'light' : 'dark')}
                    className="flex size-9 items-center justify-center rounded-xl border border-border/60 bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                    aria-label="Toggle theme"
                  >
                    {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                  </button>
                </div>

                {/* Clean premium display box */}
                <div className="rounded-2xl bg-muted/30 border border-border/20 px-5 pb-3 pt-6 min-h-[120px] flex flex-col justify-end text-right">
                  <div className="text-xs text-muted-foreground font-mono tabular-nums break-all min-h-[16px] leading-tight truncate">
                    {displayExpr || '\u00A0'}
                  </div>
                  <div className={`font-mono tabular-nums break-all mt-1 leading-tight ${displayFontSize(displayed)} ${error ? 'text-rose-500 font-bold' : 'font-semibold text-foreground'}`}>
                    {formattedDisplay}
                  </div>
                </div>

                {/* Keypad — 5×4 grid, gap-2.5, h-14, rounded-2xl */}
                <div className="grid grid-cols-4 gap-2.5 pt-2">
                  {KEYS.map(k => (
                    <button
                      key={k.label}
                      type="button"
                      onClick={() => press(k.onClick)}
                      className={`h-14 text-xl sm:text-2xl font-medium rounded-2xl transition-all active:scale-95 focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 ${keyClass(k.variant)} ${k.span === 2 ? 'col-span-2 text-left pl-6' : ''}`}
                      aria-label={`Calculator key ${k.label}`}
                    >
                      {k.label}
                    </button>
                  ))}
                </div>

                {/* Bottom row — hint + backspace + motion glow */}
                <div className="flex items-center justify-between px-5 pb-4 pt-1">
                  <p className="text-[11px] text-muted-foreground/70">
                    Use your keyboard · Esc clear · Enter =
                  </p>
                  <button
                    type="button"
                    onClick={() => { setExpr(prev => prev.slice(0, -1)); setJustEvaluated(false); }}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                    aria-label="Backspace"
                  >
                    <Delete className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Motion glow at the bottom — subtle pulsing primary glow */}
                <div className="pointer-events-none absolute -bottom-2 left-1/2 h-6 w-3/4 -translate-x-1/2 rounded-full bg-primary/10 blur-xl animate-pulse" aria-hidden="true" />
              </div>
            </div>

            {/* Footer */}
            <div className="mx-auto flex max-w-[400px] items-center justify-between px-5 py-3 text-[11px] text-muted-foreground/70">
              <span>Crafted with <span className="font-medium text-primary">care</span></span>
              <span className="font-mono">v1.0</span>
            </div>
          </div>
        </div>

        <div className="mt-auto">
          <PremiumFooter />
        </div>
      </div>
    </ContentPageShell>
  );
}
