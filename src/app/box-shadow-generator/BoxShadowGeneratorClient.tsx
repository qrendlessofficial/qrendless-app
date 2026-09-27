'use client';

import { useState, useCallback, useRef, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Copy, Check, Shuffle, Shield, Zap, Star, Square } from 'lucide-react';

/**
 * CSS Box Shadow Generator — visual editor for single-layer box-shadows.
 * 100% browser-based: no server calls, no signup, no upload.
 *
 * CSS STRING FORMAT (per spec):
 *   `${inset ? 'inset ' : ''}${x}px ${y}px ${blur}px ${spread}px rgba(r,g,b,a)`
 * where `a` is the opacity slider value (0-100%) divided by 100.
 */

type ShadowState = {
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string; // hex like #1a1a1a
  opacity: number; // 0-100 (percentage)
  inset: boolean;
};

/** 8 curated, production-ready shadow presets. Picked via crypto.getRandomValues. */
const PRESETS: ShadowState[] = [
  { x: 0, y: 4, blur: 6, spread: -1, color: '#000000', opacity: 10, inset: false },   // subtle drop
  { x: 0, y: 10, blur: 25, spread: -5, color: '#000000', opacity: 15, inset: false },  // soft float
  { x: 4, y: 4, blur: 0, spread: 0, color: '#000000', opacity: 25, inset: false },     // sharp edge
  { x: 0, y: 20, blur: 50, spread: -10, color: '#000000', opacity: 25, inset: false }, // big float
  { x: 0, y: 15, blur: 30, spread: -5, color: '#000000', opacity: 30, inset: false },  // long drop
  { x: 0, y: 0, blur: 0, spread: 2, color: '#000000', opacity: 20, inset: true },       // inset border
  { x: 0, y: 0, blur: 30, spread: 0, color: '#10b981', opacity: 40, inset: false },    // emerald glow
  { x: 0, y: 0, blur: 25, spread: 5, color: '#f59e0b', opacity: 35, inset: false },    // amber glow
];

const DEFAULT_SHADOW: ShadowState = PRESETS[1]; // soft float

/** Convert a #rrggbb hex string to an [r,g,b] tuple. Falls back to [0,0,0]. */
function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  if (h.length !== 6) return [0, 0, 0];
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return [0, 0, 0];
  return [r, g, b];
}

/** Build the CSS box-shadow declaration value (without the trailing `;`). */
function buildBoxShadow(s: ShadowState): string {
  const [r, g, b] = hexToRgb(s.color);
  const a = Math.round(s.opacity) / 100;
  const aStr = Number.isInteger(a) ? a.toFixed(0) : a.toFixed(2);
  const insetPrefix = s.inset ? 'inset ' : '';
  return `${insetPrefix}${s.x}px ${s.y}px ${s.blur}px ${s.spread}px rgba(${r}, ${g}, ${b}, ${aStr})`;
}

/** Pick a preset uniformly at random using crypto.getRandomValues (unbiased). */
function pickRandomPresetIndex(): number {
  const max = PRESETS.length;
  const u32 = new Uint32Array(1);
  const limit = Math.floor(0xFFFFFFFF / max) * max;
  for (let i = 0; i < 64; i++) {
    crypto.getRandomValues(u32);
    if (u32[0] < limit) return u32[0] % max;
  }
  crypto.getRandomValues(u32);
  return u32[0] % max;
}

export default function BoxShadowGeneratorClient() {
  const [x, setX] = useState<number>(DEFAULT_SHADOW.x);
  const [y, setY] = useState<number>(DEFAULT_SHADOW.y);
  const [blur, setBlur] = useState<number>(DEFAULT_SHADOW.blur);
  const [spread, setSpread] = useState<number>(DEFAULT_SHADOW.spread);
  const [color, setColor] = useState<string>(DEFAULT_SHADOW.color);
  const [opacity, setOpacity] = useState<number>(DEFAULT_SHADOW.opacity);
  const [inset, setInset] = useState<boolean>(DEFAULT_SHADOW.inset);

  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const shadow: ShadowState = useMemo(
    () => ({ x, y, blur, spread, color, opacity, inset }),
    [x, y, blur, spread, color, opacity, inset],
  );

  const cssValue = useMemo(() => buildBoxShadow(shadow), [shadow]);
  const cssDeclaration = `box-shadow: ${cssValue};`;

  const applyPreset = useCallback((p: ShadowState) => {
    setX(p.x);
    setY(p.y);
    setBlur(p.blur);
    setSpread(p.spread);
    setColor(p.color);
    setOpacity(p.opacity);
    setInset(p.inset);
    setCopied(false);
  }, []);

  const handleRandomPreset = useCallback(() => {
    applyPreset(PRESETS[pickRandomPresetIndex()]);
  }, [applyPreset]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(cssDeclaration);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for non-secure contexts
      const ta = document.createElement('textarea');
      ta.value = cssDeclaration;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        if (copyTimer.current) clearTimeout(copyTimer.current);
        copyTimer.current = setTimeout(() => setCopied(false), 1800);
      } catch {
        /* ignore */
      }
      document.body.removeChild(ta);
    }
  }, [cssDeclaration]);

  return (
    <GeneratorToolShell
      title="CSS Box Shadow Generator"
      seoTitle="Free CSS Box Shadow Generator Online | QREndlessPro"
      seoDescription="Visually generate CSS box-shadow declarations. Drag X/Y offset, blur, spread, color, opacity and inset toggle with a live preview. 8 curated presets. Copy clean CSS instantly. 100% browser-based, free, no signup."
      features={[
        { icon: Zap, title: 'Live Preview', desc: 'Every slider drag updates the preview box in real time — see exactly how your shadow looks before copying the CSS. No build step, no guesswork.' },
        { icon: Square, title: 'Pixel-Perfect CSS', desc: 'Outputs a clean, copy-ready `box-shadow:` declaration. Spread and blur are in `px`; the color is emitted as `rgba(r, g, b, a)` with the alpha baked in. One click to copy.' },
        { icon: Star, title: '8 Curated Presets', desc: 'Hand-picked professional shadows — subtle drop, soft float, sharp edge, big float, long drop, inset border, emerald glow, amber glow. Pick one at random with `crypto.getRandomValues`.' },
        { icon: Shield, title: '100% Private', desc: 'All math runs in your browser. No CSS is uploaded, logged, or sent to any server. No signup, no daily limit, works offline once loaded.' },
      ]}
      faqs={[
        { q: 'What is a CSS box-shadow?', a: 'A `box-shadow` declaration adds one or more drop shadows to an element. The full syntax is `box-shadow: <inset?> <x-offset> <y-offset> <blur-radius> <spread-radius> <color>;`. The X and Y offsets move the shadow, blur softens its edges, spread expands (positive) or contracts (negative) its size, and `inset` turns it into an inner shadow.' },
        { q: 'How do I make an inset (inner) shadow?', a: 'Tick the "Inset" checkbox. The CSS output will prefix the value with the `inset` keyword, e.g. `box-shadow: inset 0 0 0 2px rgba(0,0,0,0.20);`. Inset shadows render inside the element\'s border, useful for depressed / neumorphic looks.' },
        { q: "What's the difference between blur radius and spread radius?", a: 'Blur radius (`blur`) controls how soft the shadow\'s edges are — 0 means a sharp copy of the element\'s shape, larger values produce a softer, more diffused shadow. Spread radius (`spread`) grows (positive) or shrinks (negative) the shadow\'s overall size by that many pixels in every direction. A negative spread with a large blur produces the popular "floating card" look.' },
        { q: 'How is the alpha opacity applied to the color?', a: 'The opacity slider (0-100%) is converted to a decimal alpha and emitted as part of an `rgba(r, g, b, a)` color. For example, opacity 25% on `#000000` becomes `rgba(0, 0, 0, 0.25)`. This keeps the CSS self-contained — no separate `opacity` or `color` overrides needed.' },
        { q: 'Can I layer multiple box-shadows?', a: 'This tool generates one shadow at a time so the controls stay simple. To combine multiple shadows in your final CSS, separate each with a comma, e.g. `box-shadow: 0 4px 6px rgba(0,0,0,0.1), 0 10px 25px rgba(0,0,0,0.15);`. You can generate each layer here, copy it, and join them by hand in your stylesheet.' },
        { q: 'Is this tool free and private?', a: 'Yes. The Box Shadow Generator is 100% browser-based, free forever, and requires no signup. Your settings and the generated CSS never leave your device — there are no server calls of any kind.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Live preview */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Square className="h-3.5 w-3.5 text-muted-foreground" />
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Live Preview</label>
            </div>
            <div className="rounded-lg border border-border/40 bg-neutral-100 dark:bg-neutral-900 p-6 sm:p-10 flex items-center justify-center min-h-[280px] overflow-hidden">
              <div
                className="w-[200px] h-[200px] rounded-2xl bg-white"
                style={{ boxShadow: cssValue }}
                aria-label="Box shadow preview"
              />
            </div>
          </div>

          {/* CSS output */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">CSS Output</label>
              <span className="ml-auto text-[10px] text-muted-foreground/60 font-mono">read-only</span>
            </div>
            <div className="flex items-stretch gap-2">
              <pre
                className="flex-1 min-w-0 rounded-lg border border-border/60 bg-muted/30 px-3 py-3 font-mono text-[11px] sm:text-sm break-all whitespace-pre-wrap select-all overflow-x-auto"
                aria-label="Generated CSS box-shadow declaration"
              >
                {cssDeclaration}
              </pre>
              <Button
                onClick={handleCopy}
                variant="default"
                className="shrink-0 h-auto px-3"
                aria-label="Copy CSS"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            {copied && (
              <p className="mt-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <Check className="h-3 w-3" /> Copied to clipboard
              </p>
            )}
          </div>

          {/* X / Y offset */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">X Offset</label>
                <span className="text-xs font-bold text-foreground">{x}px</span>
              </div>
              <Slider value={[x]} min={-100} max={100} step={1} onValueChange={(v) => setX(v[0] ?? 0)} />
              <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>-100</span><span>0</span><span>100</span></div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Y Offset</label>
                <span className="text-xs font-bold text-foreground">{y}px</span>
              </div>
              <Slider value={[y]} min={-100} max={100} step={1} onValueChange={(v) => setY(v[0] ?? 0)} />
              <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>-100</span><span>0</span><span>100</span></div>
            </div>
          </div>

          {/* Blur / Spread */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Blur Radius</label>
                <span className="text-xs font-bold text-foreground">{blur}px</span>
              </div>
              <Slider value={[blur]} min={0} max={100} step={1} onValueChange={(v) => setBlur(v[0] ?? 0)} />
              <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>0 (sharp)</span><span>100 (soft)</span></div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Spread Radius</label>
                <span className="text-xs font-bold text-foreground">{spread}px</span>
              </div>
              <Slider value={[spread]} min={-50} max={50} step={1} onValueChange={(v) => setSpread(v[0] ?? 0)} />
              <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>-50 (shrink)</span><span>0</span><span>50 (grow)</span></div>
            </div>
          </div>

          {/* Color + Opacity */}
          <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-3 sm:gap-4 items-start">
            <div className="flex items-center gap-2.5 rounded-md border border-border/40 px-2.5 py-2">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-8 w-8 rounded cursor-pointer border-0 bg-transparent p-0"
                aria-label="Shadow color"
              />
              <span className="text-[11px] font-mono font-semibold text-foreground uppercase">{color}</span>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Opacity</label>
                <span className="text-xs font-bold text-foreground">{opacity}%</span>
              </div>
              <Slider value={[opacity]} min={0} max={100} step={1} onValueChange={(v) => setOpacity(v[0] ?? 0)} />
              <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>0% (transparent)</span><span>100% (opaque)</span></div>
            </div>
          </div>

          {/* Inset toggle */}
          <label className="flex items-center gap-2 cursor-pointer rounded-md border border-border/40 px-2.5 py-2 hover:bg-muted/40 transition-colors w-fit">
            <Checkbox checked={inset} onCheckedChange={(v) => setInset(v === true)} />
            <span className="text-[11px] font-medium text-foreground">Inset (inner shadow)</span>
          </label>

          {/* Action buttons */}
          <div className="border-t border-border/40 pt-4 flex flex-wrap gap-2">
            <Button onClick={handleCopy} className="flex-1 h-11 font-semibold">
              <Copy className="h-4 w-4 mr-2" /> {copied ? 'Copied!' : 'Copy CSS'}
            </Button>
            <Button onClick={handleRandomPreset} variant="secondary" className="flex-1 h-11 font-semibold">
              <Shuffle className="h-4 w-4 mr-2" /> Random Preset
            </Button>
          </div>
        </div>
      }
    />
  );
}
