'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import ContentPageShell from '@/components/shared/ContentPageShell';
import dynamic from 'next/dynamic';
import { Calculator, Delete, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

/**
 * Basic Calculator — PRD "same to same" pixel-perfect design.
 * Uses theme tokens (bg-muted, bg-card, text-foreground) so it works
 * in BOTH dark + light mode. Amber accent (never blue/indigo).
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

type KeyDef = { label: string; onClick: string; variant: 'digit' | 'op' | 'func' | 'clear' | 'equals'; span?: 2 };

// PRD §10 — Standard keypad map (5×4 grid)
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

// PRD §3 — auto-shrink font for long numbers
function displayFontSize(value: string): string {
  const len = value.replace(/[-.]/g, '').length;
  if (len <= 8) return 'text-5xl sm:text-6xl';
  if (len <= 11) return 'text-4xl sm:text-5xl';
  return 'text-3xl sm:text-4xl';
}

// PRD §3 — thousand separators + scientific notation
function formatDisplay(value: string): string {
  if (!value || value === 'Error' || value === '0') return value;
  const num = parseFloat(value);
  if (!Number.isFinite(num)) return value;
  if (Math.abs(num) >= 1e15 || (Math.abs(num) > 0 && Math.abs(num) < 1e-9)) return num.toExponential(6);
  return num.toLocaleString('en-US', { maximumFractionDigits: 10 });
}

// PRD §8 — exact button variant classes (theme tokens, not hardcoded zinc)
function keyClass(variant: KeyDef['variant']): string {
  switch (variant) {
    case 'clear':
      return 'bg-muted/40 hover:bg-rose-500/15 text-rose-500/90 font-semibold shadow-sm';
    case 'func':
      return 'bg-muted/40 hover:bg-muted/70 text-muted-foreground shadow-sm';
    case 'op':
      return 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-600 dark:text-amber-400 active:bg-amber-500/35 font-semibold shadow-sm';
    case 'equals':
      return 'bg-amber-500 hover:bg-amber-600 text-white shadow-lg shadow-amber-500/30 active:bg-amber-700 font-bold';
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
      {/* PRD §9 — App shell: relative h-[100dvh] flex-col overflow-hidden bg-background */}
      <div className="relative flex min-h-dvh flex-col bg-background">

        {/* PRD §7 — Ambient background layers (4 layers, pointer-events-none) */}
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
          {/* Layer 1: vertical gradient */}
          <div className="absolute inset-0 bg-gradient-to-b from-amber-50/40 via-background to-background dark:from-amber-950/10 dark:via-zinc-950 dark:to-zinc-950" />
          {/* Layer 2: top-center glow */}
          <div className="absolute left-1/2 top-0 h-[40vh] w-[60vh] -translate-x-1/2 rounded-full bg-amber-400/10 dark:bg-amber-500/10 blur-[120px]" />
          {/* Layer 3: bottom-right glow */}
          <div className="absolute bottom-0 right-0 h-[30vh] w-[40vh] rounded-full bg-amber-300/10 dark:bg-amber-600/5 blur-[100px]" />
          {/* Layer 4: dot grid */}
          <div className="absolute inset-0 opacity-[0.025] dark:opacity-[0.04]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        </div>

        {/* PRD §9 — Main: centered calculator card */}
        <div className="flex flex-1 items-center justify-center px-4 py-4">
          <div className="w-full max-w-[400px]">
            {/* PRD §6 — Glassmorphic card: bg-card/80 backdrop-blur-2xl border-white/10 rounded-[28px] shadow-2xl */}
            <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-card/80 backdrop-blur-2xl shadow-2xl shadow-black/40 p-4">

              {/* PRD §7 — Inside-card glows */}
              <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-amber-500/20 blur-3xl" aria-hidden="true" />
              <div className="pointer-events-none absolute -bottom-24 -right-10 h-40 w-40 rounded-full bg-amber-400/10 blur-3xl" aria-hidden="true" />

              <div className="relative">
                {/* PRD §9 — Brand row: amber logo + "Calc" + "Premium calculator" + theme toggle */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500 text-lg font-bold text-white shadow-lg shadow-amber-500/30">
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

                {/* PRD §10 — Display: min-h-[120px], px-5 pb-3 pt-6, text-right, font-semibold, tabular-nums */}
                <div className="min-h-[120px] px-5 pb-3 pt-6 text-right">
                  {/* Expression line (muted, above result) */}
                  <div className="text-xs text-muted-foreground font-mono tabular-nums break-all min-h-[16px] leading-tight truncate">
                    {displayExpr || '\u00A0'}
                  </div>
                  {/* Result — font-semibold (600), auto-shrink, tabular-nums */}
                  <div className={`font-mono tabular-nums break-all mt-1 leading-tight ${displayFontSize(displayed)} ${error ? 'text-rose-500 font-bold' : 'font-semibold text-foreground'}`}>
                    {formattedDisplay}
                  </div>
                </div>

                {/* PRD §10 — Keypad: 5×4 grid, gap-2.5, h-14, rounded-2xl */}
                <div className="grid grid-cols-4 gap-2.5 pt-2">
                  {KEYS.map(k => (
                    <button
                      key={k.label}
                      type="button"
                      onClick={() => press(k.onClick)}
                      className={`h-14 text-xl sm:text-2xl font-medium rounded-2xl transition-all active:scale-95 focus-visible:ring-2 focus-visible:ring-amber-400/60 focus-visible:ring-offset-2 ${keyClass(k.variant)} ${k.span === 2 ? 'col-span-2 text-left pl-6' : ''}`}
                      aria-label={`Calculator key ${k.label}`}
                    >
                      {k.label}
                    </button>
                  ))}
                </div>

                {/* PRD §10 — Backspace row: hint + icon button */}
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
              </div>
            </div>

            {/* PRD §9 — Footer: max-w-[400px], text-[11px], text-muted-foreground/70 */}
            <div className="mx-auto flex max-w-[400px] items-center justify-between px-5 py-3 text-[11px] text-muted-foreground/70">
              <span>Crafted with <span className="font-medium text-amber-500">care</span></span>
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
