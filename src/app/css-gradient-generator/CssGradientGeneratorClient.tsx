'use client';

import { useState, useCallback, useMemo, useRef } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import {
  Copy, Check, Plus, Trash2, Shuffle, Shield, Zap, Star, Palette,
} from 'lucide-react';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * CSS Gradient Generator — linear / radial / conic gradients with live preview.
 * 100% browser-based: no server calls, no upload, no signup.
 */

type GradientType = 'linear' | 'radial' | 'conic';

type ColorStop = {
  color: string; // hex like #ff00aa
  pos: number;   // 0-100 (%)
};

const MIN_STOPS = 2;
const MAX_STOPS = 6;

const DEFAULT_STOPS: ColorStop[] = [
  { color: '#ff5e7a', pos: 0 },
  { color: '#7c3aed', pos: 50 },
  { color: '#06b6d4', pos: 100 },
];

const NICE_COLORS = [
  '#ff5e7a', '#ff8a5c', '#ffd166', '#06d6a0', '#06b6d4', '#3b82f6',
  '#7c3aed', '#a855f7', '#ec4899', '#f43f5e', '#22c55e', '#eab308',
  '#0ea5e9', '#8b5cf6', '#f97316', '#10b981', '#ef4444', '#84cc16',
];

/** Unbiased random integer in [0, max) using crypto.getRandomValues. */
function secureRandomInt(max: number): number {
  if (max <= 0) return 0;
  const u32 = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / max) * max;
  for (let i = 0; i < 64; i++) {
    crypto.getRandomValues(u32);
    if (u32[0] < limit) return u32[0] % max;
  }
  crypto.getRandomValues(u32);
  return u32[0] % max;
}

function randomColor(): string {
  return NICE_COLORS[secureRandomInt(NICE_COLORS.length)];
}

function buildCssString(
  type: GradientType,
  stops: ColorStop[],
  angle: number,
  cx: number,
  cy: number,
): string {
  const stopsStr = stops.map((s) => `${s.color} ${Math.round(s.pos)}%`).join(', ');
  if (type === 'linear') return `linear-gradient(${Math.round(angle)}deg, ${stopsStr})`;
  if (type === 'radial') return `radial-gradient(circle at ${Math.round(cx)}% ${Math.round(cy)}%, ${stopsStr})`;
  return `conic-gradient(from ${Math.round(angle)}deg at ${Math.round(cx)}% ${Math.round(cy)}%, ${stopsStr})`;
}

export default function CssGradientGeneratorClient() {
  const [type, setType] = useState<GradientType>('linear');
  const [stops, setStops] = useState<ColorStop[]>(DEFAULT_STOPS);
  const [angle, setAngle] = useState(45);
  const [cx, setCx] = useState(50);
  const [cy, setCy] = useState(50);

  const [copied, setCopied] = useState(false);
  const [copiedTw, setCopiedTw] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTwTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showAngle = type === 'linear' || type === 'conic';
  const showCenter = type === 'radial' || type === 'conic';

  const cssString = useMemo(
    () => buildCssString(type, stops, angle, cx, cy),
    [type, stops, angle, cx, cy],
  );

  const cssFull = `background: ${cssString};`;
  const tailwind = `bg-[${cssString}]`;

  const updateStop = useCallback((idx: number, patch: Partial<ColorStop>) => {
    setStops((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  }, []);

  const addStop = useCallback(() => {
    setStops((prev) => {
      if (prev.length >= MAX_STOPS) return prev;
      // Insert new stop between last two stops, at midpoint position
      const last = prev[prev.length - 1];
      const beforeLast = prev[prev.length - 2];
      const midPos = beforeLast && last
        ? Math.min(100, Math.round((beforeLast.pos + last.pos) / 2))
        : 50;
      return [...prev, { color: randomColor(), pos: midPos }];
    });
  }, []);

  const removeStop = useCallback((idx: number) => {
    setStops((prev) => {
      if (prev.length <= MIN_STOPS) return prev;
      return prev.filter((_, i) => i !== idx);
    });
  }, []);

  const copyToClipboard = useCallback(async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback for non-secure contexts
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { /* ignore */ }
      document.body.removeChild(ta);
      return ok;
    }
  }, []);

  const handleCopyCss = useCallback(async () => {
    const ok = await copyToClipboard(cssFull);
    if (ok) {
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    }
  }, [cssFull, copyToClipboard]);

  const handleCopyTailwind = useCallback(async () => {
    const ok = await copyToClipboard(tailwind);
    if (ok) {
      setCopiedTw(true);
      if (copyTwTimer.current) clearTimeout(copyTwTimer.current);
      copyTwTimer.current = setTimeout(() => setCopiedTw(false), 1800);
    }
  }, [tailwind, copyToClipboard]);

  const randomize = useCallback(() => {
    // Random 2-3 stop gradient using crypto.getRandomValues
    const count = 2 + secureRandomInt(2); // 2 or 3
    const types: GradientType[] = ['linear', 'radial', 'conic'];
    const newType = types[secureRandomInt(types.length)];
    const newStops: ColorStop[] = Array.from({ length: count }, (_, i) => ({
      color: randomColor(),
      pos: count === 1 ? 0 : Math.round((i * 100) / (count - 1)),
    }));
    // Guarantee distinct adjacent colors
    for (let i = 1; i < newStops.length; i++) {
      let attempts = 0;
      while (newStops[i].color === newStops[i - 1].color && attempts < 8) {
        newStops[i].color = randomColor();
        attempts++;
      }
    }
    setType(newType);
    setStops(newStops);
    setAngle(secureRandomInt(361));
    setCx(10 + secureRandomInt(81));
    setCy(10 + secureRandomInt(81));
    setCopied(false);
    setCopiedTw(false);
  }, []);

  const typeButtons: { key: GradientType; label: string }[] = [
    { key: 'linear', label: 'Linear' },
    { key: 'radial', label: 'Radial' },
    { key: 'conic', label: 'Conic' },
  ];

  return (
    <GeneratorToolShell
      demoImage={
        <ToolDemoImage
          src="/images/generator-tools/css-gradient-generator.png"
          alt="Free online CSS gradient generator creating linear and radial gradients with copyable CSS code"
        />
      }
      title="CSS Gradient Generator"
      seoTitle="Free CSS Gradient Generator Online — Linear Radial Conic | QREndless"
      seoDescription="Generate linear, radial, and conic CSS gradients with a live preview. Add up to 6 color stops, control angle and center position, and copy clean CSS or Tailwind classes. 100% browser-based, free, no signup."
      features={[
        { icon: Palette, title: 'Three Gradient Types', desc: 'Switch between Linear, Radial, and Conic gradients with one click. Adjust angle for Linear/Conic, and center position for Radial/Conic — all with smooth sliders and instant preview.' },
        { icon: Zap, title: 'Live Preview', desc: 'See your gradient render in real time as you move sliders or pick colors. Up to 6 color stops with independent 0-100% positions. Add and remove stops freely (min 2, max 6).' },
        { icon: Shield, title: '100% Browser-based', desc: 'No server round-trip, no signup, no upload. Everything runs in your browser with the Web Crypto API for random gradients. Your colors and stops never leave the page.' },
        { icon: Star, title: 'Copy CSS or Tailwind', desc: 'One click to copy production-ready CSS: `background: linear-gradient(...)`. Or copy as a Tailwind arbitrary value: `bg-[linear-gradient(...)]`. Plus a Random button for instant inspiration.' },
      ]}
      faqs={[
        { q: 'Is this CSS gradient generator free?', a: 'Yes — completely free, no signup, no daily limit, no watermark. Generate as many gradients as you like on any device. The tool is 100% browser-based.' },
        { q: 'What is the difference between linear, radial, and conic gradients?', a: 'A linear gradient transitions colors along a straight line at a given angle (0-360°). A radial gradient radiates outward from a center point (X/Y position). A conic gradient sweeps colors around a center point starting from a given angle, like a color wheel.' },
        { q: 'How many color stops can I add?', a: 'You can add from 2 up to 6 color stops. Each stop has a color picker and a 0-100% position slider. Use the Add button to append a stop, and the Trash icon on each stop to remove it (you must keep at least 2).' },
        { q: 'How do I use the generated gradient in my project?', a: 'Click "Copy CSS" to copy a ready-to-paste declaration like `background: linear-gradient(45deg, #ff5e7a 0%, #7c3aed 100%);`. If you use Tailwind CSS, click "Copy as Tailwind" to copy the arbitrary value class `bg-[linear-gradient(45deg,...)]`.' },
        { q: 'Does the Random button use a secure random source?', a: 'Yes — the Random button uses `crypto.getRandomValues` (the Web Crypto API) to pick colors and parameters, the same CSPRNG browsers use for TLS. No Math.random() anywhere in the code path.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Gradient type selector */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Gradient Type</label>
            <div className="grid grid-cols-3 gap-2">
              {typeButtons.map((b) => {
                const active = type === b.key;
                return (
                  <button
                    key={b.key}
                    type="button"
                    onClick={() => setType(b.key)}
                    className={`h-11 rounded-lg text-xs font-semibold transition-colors border ${
                      active
                        ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                        : 'bg-background text-foreground border-border/60 hover:bg-muted/50'
                    }`}
                    aria-pressed={active}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live preview */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Live Preview</label>
            <div
              className="h-48 sm:h-64 w-full rounded-lg border border-border/60 shadow-inner"
              style={{ background: cssString }}
              role="img"
              aria-label="Gradient preview"
            />
          </div>

          {/* Color stops */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Color Stops ({stops.length}/{MAX_STOPS})</label>
              <Button
                type="button"
                onClick={addStop}
                disabled={stops.length >= MAX_STOPS}
                variant="secondary"
                size="sm"
                className="h-7 px-2.5 text-[11px] font-semibold"
              >
                <Plus className="h-3.5 w-3.5 mr-1" /> Add Stop
              </Button>
            </div>
            <div className="space-y-2.5">
              {stops.map((s, i) => (
                <div key={i} className="rounded-lg border border-border/40 bg-muted/20 p-2.5">
                  <div className="flex items-center gap-2.5">
                    <label className="relative shrink-0 inline-flex items-center justify-center h-9 w-9 rounded-md border border-border/60 overflow-hidden cursor-pointer" title="Pick color">
                      <input
                        type="color"
                        value={s.color}
                        onChange={(e) => updateStop(i, { color: e.target.value })}
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                        aria-label={`Color ${i + 1}`}
                      />
                      <span className="pointer-events-none h-7 w-7 rounded-sm" style={{ backgroundColor: s.color }} />
                    </label>
                    <code className="text-[11px] font-mono text-foreground/80 shrink-0 w-20 uppercase">{s.color}</code>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[9px] text-muted-foreground uppercase tracking-wider">Position</span>
                        <span className="text-[11px] font-bold text-foreground tabular-nums">{Math.round(s.pos)}%</span>
                      </div>
                      <Slider
                        value={[s.pos]}
                        min={0}
                        max={100}
                        step={1}
                        onValueChange={(v) => updateStop(i, { pos: v[0] ?? 0 })}
                      />
                    </div>
                    <Button
                      type="button"
                      onClick={() => removeStop(i)}
                      disabled={stops.length <= MIN_STOPS}
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0 text-muted-foreground hover:text-red-500"
                      aria-label={`Remove stop ${i + 1}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Angle (Linear + Conic) */}
          {showAngle && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Angle</label>
                <span className="text-xs font-bold text-foreground tabular-nums">{Math.round(angle)}°</span>
              </div>
              <Slider value={[angle]} min={0} max={360} step={1} onValueChange={(v) => setAngle(v[0] ?? 0)} />
              <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>0°</span><span>360°</span></div>
            </div>
          )}

          {/* Center position (Radial + Conic) */}
          {showCenter && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Center X</label>
                  <span className="text-xs font-bold text-foreground tabular-nums">{Math.round(cx)}%</span>
                </div>
                <Slider value={[cx]} min={0} max={100} step={1} onValueChange={(v) => setCx(v[0] ?? 50)} />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Center Y</label>
                  <span className="text-xs font-bold text-foreground tabular-nums">{Math.round(cy)}%</span>
                </div>
                <Slider value={[cy]} min={0} max={100} step={1} onValueChange={(v) => setCy(v[0] ?? 50)} />
              </div>
            </div>
          )}

          {/* Output CSS code */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Generated CSS</label>
            <pre className="rounded-lg border border-border/60 bg-muted/30 p-3 overflow-x-auto">
              <code className="text-[11px] sm:text-xs font-mono text-foreground/90 whitespace-pre-wrap break-all">{cssFull}</code>
            </pre>
          </div>

          {/* Action buttons */}
          <div className="border-t border-border/40 pt-4 flex flex-wrap gap-2">
            <Button onClick={randomize} variant="secondary" className="flex-1 h-11 font-semibold min-w-[120px]">
              <Shuffle className="h-4 w-4 mr-2" /> Random
            </Button>
            <Button onClick={handleCopyCss} className="flex-1 h-11 font-semibold min-w-[120px]">
              {copied ? <Check className="h-4 w-4 mr-2 text-emerald-300" /> : <Copy className="h-4 w-4 mr-2" />}
              {copied ? 'Copied!' : 'Copy CSS'}
            </Button>
            <Button onClick={handleCopyTailwind} variant="outline" className="flex-1 h-11 font-semibold min-w-[120px]">
              {copiedTw ? <Check className="h-4 w-4 mr-2 text-emerald-500" /> : <Copy className="h-4 w-4 mr-2" />}
              {copiedTw ? 'Copied!' : 'Copy as Tailwind'}
            </Button>
          </div>

          {(copied || copiedTw) && (
            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
              <Check className="h-3 w-3" /> Copied to clipboard
            </p>
          )}
        </div>
      }
    />
  );
}
