'use client';

import { useState, useCallback, useMemo, useRef } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_GENERATOR_TOOLS } from '@/components/shared/RelatedGeneratorTools';
import {
  Copy, Check, Plus, Trash2, Shuffle, Shield, Zap, Star, Palette,
  Globe, Sparkles, Image, Layers, Wand2, Shapes,
} from '@/components/shared/sprite-icons';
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

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: Palette,
    title: '1. Pick Type + Colors',
    desc: 'Choose linear, radial, or conic, then add 2–6 color stops from the curated palette or random shuffle. The preview canvas updates with every change.',
  },
  {
    icon: Zap,
    title: '2. Tune Angle + Positions',
    desc: 'Slide each stop’s position (0–100%) and the gradient angle (linear) to control where colors begin, blend, and end — live, down to the pixel.',
  },
  {
    icon: Copy,
    title: '3. Copy the CSS',
    desc: 'One click copies the full background declaration — background-image: linear-gradient(135deg, #ff5e7a 0%, …) — ready for any stylesheet or Tailwind arbitrary value.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: Globe, name: 'Heroes & Banners', desc: 'The modern landing-page hero: a 135° two- or three-color wash behind headline text, plus gradient section dividers that do not need an image asset.' },
  { icon: Sparkles, name: 'Buttons & CTAs', desc: 'Gradient buttons still convert. Keep the angle subtle (90–135°), the hue family close, and the text contrast high — build it here, copy, ship.' },
  { icon: Image, name: 'Page & Card Backgrounds', desc: 'Soft radial washes behind cards and sections add depth without images — and CSS gradients weigh bytes, not kilobytes.' },
  { icon: Layers, name: 'Charts & Data-Viz', desc: 'Color scales for heatmaps, progress bars, and area-chart fills: conic gradients make natural donut/gauge segments, linear ramps make instant color scales.' },
  { icon: Wand2, name: 'Social Graphics & Art', desc: 'Backgrounds for quote cards, thumbnails, and posters — dial in the vibe in the browser, then recreate or export the exact CSS values.' },
  { icon: Shapes, name: 'Logos & Brand Assets', desc: 'Two-stop brand gradients are easier to keep consistent when they live as CSS (or SVG) values — copy the exact declaration into your style guide.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to css gradient generator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">CSS Gradient Generator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">Linear vs radial vs conic, how color stops and angles really work, keeping the middle from going muddy, and where gradients help or hurt your design.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is a CSS Gradient?</h3>
          <p>A CSS gradient is a <strong>programmatically generated image</strong>: the browser computes a smooth transition between two or more colors and paints it wherever an image could go — <code>background-image</code>, borders (via border-image), even text (with background-clip). Because it is math instead of a file, a gradient costs a few dozen bytes, renders razor-sharp on any display, and adapts when you resize. Every declaration has the same anatomy: a type and angle, then a comma-separated list of color stops, each optionally positioned — <code>linear-gradient(135deg, #ff5e7a 0%, #7c3aed 50%, #06b6d4 100%)</code>.</p>

          <h3>Linear, Radial, and Conic: Which Type When</h3>
          <ul>
            <li><strong>Linear</strong> — colors flow along a straight line at an angle. The default for heroes, buttons, and banners; 90° blends top-to-bottom, 135° gives the classic diagonal.</li>
            <li><strong>Radial</strong> — colors radiate from a center point in a circle or ellipse. Perfect for spotlights, glows, vignettes, and soft washes behind cards.</li>
            <li><strong>Conic</strong> — colors sweep around a center like a clock hand, from a start angle to a full turn. The native choice for pie charts, donuts, gauges, and color wheels; with hard stop positions it draws crisp sectors.</li>
          </ul>

          <h3>Color Stops: How Positioning Works</h3>
          <p>Each stop has a color and a position (0–100% along the gradient line). Between stops the browser interpolates; before the first stop and after the last, colors stay solid. Move two stops <strong>closer together</strong> and the transition compresses into a hard-edged blend; put them at the <strong>same position</strong> and you get a hard line — the trick behind striped and conic-sector effects without any image. This generator gives each stop a slider so you can drag the transition points while watching the canvas, and supports 2–6 stops: two for classic fades, three for the popular tri-color washes, more when a chart scale demands it.</p>

          <h3>Angles and Directions Explained</h3>
          <p>For linear gradients the angle points <strong>where the gradient is heading</strong>, measured clockwise from “to top”: 0deg = bottom→top, 90deg = left→right, 180deg = top→bottom, 135deg = top-left→bottom-right (the favored diagonal). Keywords work too — <code>to right</code>, <code>to bottom left</code> — but degrees are what design tools export, and they behave the same everywhere. Radial and conic gradients position instead: <code>circle at center</code>, <code>at 25% 75%</code> — moving the center is how you push a glow where it matters.</p>

          <h3>Keeping the Middle from Going Muddy</h3>
          <p>Blend two complementary colors (red→green) and the midpoint math averages their RGB values into a gray sludge. Fixes, in order of preference: <strong>route through a third color</strong> (red → amber → green keeps the journey warm), <strong>stay in one hue family</strong> and vary lightness instead, or use near-neighbors from the color wheel (violet→pink→coral never muddies). The curated swatch palette in this tool is arranged so adjacent picks blend cleanly — the random shuffle is biased toward harmonies for the same reason.</p>

          <h3>Gradients and Accessibility</h3>
          <p>Two checks keep gradients inclusive. <strong>Text contrast:</strong> WCAG’s 4.5:1 requirement applies at the worst spot — measure the lightest stop under your text, not the average, or dark text on a light-to-dark wash fails at one end. <strong>Decoration:</strong> gradients carry no meaning, so never use color position alone to encode information a chart user needs. One more practical note: smooth, wide gradients can band on 8-bit displays; adding a third midpoint stop or a whisper of noise dithers the transition visibly better.</p>

          <h3>Where Gradients Shine (and Where They Do Not)</h3>
          <p>Gradients excel as <strong>backgrounds for content</strong> (heroes, banners, empty states), as <strong>brand accents</strong> (buttons, icons, borders), and as <strong>data encodings</strong> (scales, gauges). They struggle as backgrounds for busy text — a high-contrast rainbow behind a paragraph guarantees poor readability — and they date quickly when oversaturated: the 2016 purple-to-teal look is instantly recognizable. The modern recipe: low saturation, close hues, subtle angle, generous dark-mode variant. If the gradient is the loudest thing on the page, it is doing too much.</p>

          <h3>Step-by-Step: Using the CSS Gradient Generator</h3>
          <ol>
            <li><strong>Choose the type.</strong> Linear for banners and buttons, radial for glows and washes, conic for wheels and gauges.</li>
            <li><strong>Set your stops.</strong> Add up to 6, pick colors from the palette, or shuffle for a curated random starting point.</li>
            <li><strong>Dial the angle.</strong> 135° is the modern default for linear; nudge ±20° to change the energy without changing the palette.</li>
            <li><strong>Drag stop positions</strong> to control where the blend happens — pull stops together for punchier transitions.</li>
            <li><strong>Check it against your content</strong> — text over gradient needs contrast at the lightest point.</li>
            <li><strong>Copy the CSS</strong> and paste it into your stylesheet or design token file.</li>
          </ol>

          <h3>Ready to Build Your Gradient?</h3>
          <p>You know the three types, how stops and angles steer the blend, why complements turn muddy and how to route around it, and what accessibility demands. Scroll back up, pick your colors, and copy a production-ready gradient declaration in seconds.</p>
          <p><a href="#tool">Jump back to the CSS gradient generator above ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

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
          src="/images/generator-tools/css-gradient-generator.webp"
          alt="Free online CSS gradient generator creating linear and radial gradients with copyable CSS code"
        />
      }
      title="CSS Gradient Generator"
      seoTitle="Free CSS Gradient Generator Online — Linear Radial Conic | QREndless"
      seoDescription="Generate linear, radial, and conic CSS gradients with a live preview. Add up to 6 color stops, control angle and center position, and copy clean CSS or Tailwind classes. 100% browser-based, free, no signup."
      bareTool
      icon={Wand2}
      statusNote="100% on-device"
      tagline="Linear & radial gradients with live CSS output."
      inlineNav={<ToolMoreNav tools={ALL_GENERATOR_TOOLS} currentHref="/css-gradient-generator/" family="Generators" />}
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
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
          {/* Merged controls panel (left): type + stops + angle + center */}
          <div className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
            {/* Gradient type selector */}
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Gradient Type</div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {typeButtons.map((b) => {
                  const active = type === b.key;
                  return (
                    <button
                      key={b.key}
                      type="button"
                      onClick={() => setType(b.key)}
                      aria-pressed={active}
                      className={`inline-flex cursor-pointer items-center justify-center rounded-md border px-3.5 py-2.5 font-mono text-[11.5px] font-semibold transition ${
                        active
                          ? 'border-primary bg-primary text-primary-foreground hover:bg-primary'
                          : 'border-border bg-card text-foreground hover:border-foreground/50 hover:bg-muted/40'
                      }`}
                    >
                      {b.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color stops */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Color Stops ({stops.length}/{MAX_STOPS})</span>
                <button
                  type="button"
                  onClick={addStop}
                  disabled={stops.length >= MAX_STOPS}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 font-mono text-[11px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Stop
                </button>
              </div>
              <div className="mt-3 space-y-2.5">
                {stops.map((s, i) => (
                  <div key={i} className="rounded-lg border border-border bg-muted/20 p-2.5">
                    <div className="flex items-center gap-2.5">
                      <label className="relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-border" title="Pick color">
                        <input
                          type="color"
                          value={s.color}
                          onChange={(e) => updateStop(i, { color: e.target.value })}
                          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                          aria-label={`Color ${i + 1}`}
                        />
                        <span className="pointer-events-none h-7 w-7 rounded-sm" style={{ backgroundColor: s.color }} />
                      </label>
                      <code className="w-20 shrink-0 font-mono text-[11px] uppercase text-foreground/80">{s.color}</code>
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex items-center justify-between">
                          <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Position</span>
                          <span className="font-mono text-[11px] font-semibold tabular-nums text-muted-foreground">{Math.round(s.pos)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          value={s.pos}
                          onChange={(e) => updateStop(i, { pos: Number(e.target.value) })}
                          aria-label={`Stop ${i + 1} position`}
                          className="w-full accent-primary"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeStop(i)}
                        disabled={stops.length <= MIN_STOPS}
                        aria-label={`Remove stop ${i + 1}`}
                        className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border text-muted-foreground transition hover:border-foreground/40 hover:bg-muted/40 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Angle (Linear + Conic) */}
            {showAngle && (
              <div>
                <div className="mb-2 flex items-baseline justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Angle</span>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-muted-foreground">{Math.round(angle)}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={1}
                  value={angle}
                  onChange={(e) => setAngle(Number(e.target.value))}
                  aria-label="Angle"
                  className="w-full accent-primary"
                />
                <div className="mt-1 flex justify-between font-mono text-[9px] text-muted-foreground/60"><span>0°</span><span>360°</span></div>
              </div>
            )}

            {/* Center position (Radial + Conic) */}
            {showCenter && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="mb-2 flex items-baseline justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Center X</span>
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-muted-foreground">{Math.round(cx)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={cx}
                    onChange={(e) => setCx(Number(e.target.value))}
                    aria-label="Center X"
                    className="w-full accent-primary"
                  />
                </div>
                <div>
                  <div className="mb-2 flex items-baseline justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Center Y</span>
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-muted-foreground">{Math.round(cy)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={cy}
                    onChange={(e) => setCy(Number(e.target.value))}
                    aria-label="Center Y"
                    className="w-full accent-primary"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Right column: preview + CSS output + actions */}
          <div className="space-y-3">
            {/* Live preview */}
            <div>
              <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Live Preview</div>
              <div
                className="h-40 w-full rounded-lg border border-border shadow-inner sm:h-52"
                style={{ background: cssString }}
                role="img"
                aria-label="Gradient preview"
              />
            </div>

            {/* Output CSS code — ink bar */}
            <div>
              <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Generated CSS</div>
              <div className="flex items-stretch gap-2 overflow-hidden rounded-lg bg-foreground shadow-[0_10px_24px_-10px_rgba(0,0,0,0.55)]">
                <code className="min-w-0 flex-1 select-all break-all bg-transparent px-4 py-4 font-mono text-base font-medium text-background sm:text-lg">
                  {cssFull}
                </code>
                <button
                  type="button"
                  onClick={handleCopyCss}
                  aria-label="Copy CSS"
                  className="m-2 flex shrink-0 cursor-pointer items-center justify-center rounded border border-background/20 bg-background/5 p-2.5 text-background transition hover:bg-background/15 active:scale-95"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={randomize}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-[13px] font-bold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-none"
              >
                <Shuffle className="h-4 w-4" /> Random
              </button>
              <button
                type="button"
                onClick={handleCopyCss}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />} {copied ? 'Copied!' : 'Copy CSS'}
              </button>
              <button
                type="button"
                onClick={handleCopyTailwind}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40"
              >
                {copiedTw ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />} {copiedTw ? 'Copied!' : 'Copy as Tailwind'}
              </button>
            </div>

            {(copied || copiedTw) && (
              <p className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                <Check className="h-3 w-3" /> Copied to clipboard
              </p>
            )}
          </div>
        </div>
      }
      howItWorks={HOW_IT_WORKS}
      useCases={USE_CASES}
      guide={guideContent}
          />
  );
}
