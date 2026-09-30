'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import ContentPageShell from '@/components/shared/ContentPageShell';
import dynamic from 'next/dynamic';
import { Delete } from 'lucide-react';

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
      return 'bg-muted border border-border/50 text-rose-500 font-bold';
    case 'func':
      return 'bg-muted border border-border/50 text-muted-foreground font-bold';
    case 'op':
      return 'bg-muted border border-border/50 text-primary dark:text-primary font-bold';
    case 'equals':
      return 'bg-primary border border-primary text-primary-foreground active:scale-95 font-bold';
    default:
      return 'bg-muted border border-border/50 text-foreground active:bg-muted/80 font-bold';
  }
}

export default function BasicCalculatorClient() {
  const [expr, setExpr] = useState('');
  const [committed, setCommitted] = useState('');
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [error, setError] = useState(false);

  const livePreview = useMemo(() => tryEvaluate(expr), [expr]);
  // When no live preview, show the raw expression in the BIG font (not empty)
  const displayed = justEvaluated ? committed : (livePreview || expr || '0');
  // Only format numbers (when livePreview exists); show raw expression otherwise
  const formattedDisplay = error ? 'Error' : (livePreview ? formatDisplay(livePreview) : displayed);
  // Only show the expression line when there IS a result (avoid duplication)
  const showExprLine = !!livePreview || justEvaluated;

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
    <ContentPageShell>
      {/* Clean page background — uses site theme (bg-background), no extra dark mode */}
      <div className="flex min-h-dvh flex-col bg-background">
        {/* Calculator — centered */}
        <div className="flex flex-1 items-center justify-center px-4 py-4">
          <div className="w-full max-w-[400px]">
            {/* Premium card — full border + layered shadow + ring for clear visibility in both modes */}
            <div className="relative overflow-hidden rounded-[28px] border border-border bg-card shadow-[0_8px_30px_rgb(0,0,0,0.12)] ring-1 ring-black/[0.04] dark:ring-white/[0.04] p-4">

              <div className="relative">
                {/* Display box — high contrast from card in both modes */}
                <div className="rounded-2xl bg-muted/60 border border-border/60 shadow-sm px-5 pb-3 pt-6 min-h-[120px] flex flex-col justify-end text-right">
                  {/* Expression line — only shows when there IS a result (no duplication) */}
                  {showExprLine && (
                    <div className="text-sm sm:text-base text-foreground/70 font-mono tabular-nums break-all min-h-[20px] leading-tight truncate">
                      {displayExpr || '\u00A0'}
                    </div>
                  )}
                  {/* Big display — shows result OR raw expression (always visible, always BIG) */}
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
                      className={`h-14 text-2xl sm:text-3xl rounded-2xl transition-all duration-150 active:scale-90 focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 ${keyClass(k.variant)} ${k.span === 2 ? 'col-span-2 text-left pl-6' : ''}`}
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
