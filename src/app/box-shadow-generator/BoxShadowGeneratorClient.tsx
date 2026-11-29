'use client';

import { useState, useCallback, useRef, useMemo } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_GENERATOR_TOOLS } from '@/components/shared/RelatedGeneratorTools';
import { Copy, Check, Shuffle, Shield, Zap, Star, Square, Layers, Sparkles, Image, Palette, Gauge, Globe } from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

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

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: Square,
    title: '1. See a Live Preview',
    desc: 'A sample card renders your shadow in real time — drag any slider and the preview updates instantly, dark mode included.',
  },
  {
    icon: Shuffle,
    title: '2. Tune Values or Grab a Preset',
    desc: 'Adjust x/y offset, blur, spread, opacity, and color — or hit Random Preset for one of 8 curated production-ready shadows (subtle drop, soft float, glow, inset…).',
  },
  {
    icon: Copy,
    title: '3. Copy the CSS',
    desc: 'One click copies the exact box-shadow declaration — inset flag, px values, and rgba color — ready to paste into your stylesheet or Tailwind arbitrary value.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: Layers, name: 'Cards & UI Panels', desc: 'Give cards, modals, and dropdowns believable elevation — a 0 10px 25px -5px style float reads as “lifted” without shouting.' },
  { icon: Sparkles, name: 'Glows & Neumorphism', desc: 'Colored glows (emerald, amber) and 0-offset inset shadows build soft-UI effects: focus rings, active states, and extruded surfaces.' },
  { icon: Image, name: 'Heroes & CTA Sections', desc: 'Lift the primary button and hero card off the background with a long, low-opacity drop — the fastest way to direct the eye to the action.' },
  { icon: Palette, name: 'Dark Mode Design', desc: 'Shadows barely show on dark backgrounds — experiment with higher opacity or colored glows and copy values that work on both themes.' },
  { icon: Gauge, name: 'Performance-Conscious UI', desc: 'Compare blur radii before committing: huge blurs on hundreds of elements cost real paint time, so find the smallest value that still reads well.' },
  { icon: Globe, name: 'Design System Tokens', desc: 'Generate the three canonical elevations (sm/md/lg) once, paste them as CSS variables, and every component stays visually consistent.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to box shadow generator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Box Shadow Generator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">Every box-shadow value explained — offset, blur, spread, color, opacity, inset — plus elevation recipes, dark-mode tricks, and performance notes.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is a CSS Box-Shadow?</h3>
          <p>The <code>box-shadow</code> property paints one or more shadows around an element&rsquo;s border box. It is the CSS workhorse for <strong>elevation</strong> — the visual cue that a card floats above the page, a modal sits above the app, or a button is pressable. Because it is pure CSS (no images, no gradients-on-edges hacks), it scales crisply on every display and animates cheaply with a transition.</p>
          <p>A declaration looks like <code>box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.15);</code> — five values: x-offset, y-offset, blur radius, spread, and color. Order matters: x before y, blur before spread, and blur can only be zero or positive while spread can go negative.</p>

          <h3>The Five Values, One by One</h3>
          <ul>
            <li><strong>x-offset</strong> — horizontal shift. Positive moves the shadow right, negative left. 0 keeps it centered under the element.</li>
            <li><strong>y-offset</strong> — vertical shift. Positive moves it down. The single most expressive value: 4px reads as “hovering”, 20px as “floating”.</li>
            <li><strong>blur radius</strong> — how soft the edge is. 0 gives a hard, poster-like edge; 25+ gives a diffuse cloud. The shadow extends this far beyond the offset edge.</li>
            <li><strong>spread</strong> — grows (+) or shrinks (−) the shadow before blur is applied. Negative spread is the pro trick that keeps big-blur shadows tight to the element instead of bleeding everywhere.</li>
            <li><strong>color + opacity</strong> — almost always black at low opacity (8–25%). Low opacity is what separates “designed” shadows from “drop shadow” clip-art.</li>
          </ul>

          <h3>Offset vs Blur vs Spread: The Mental Model</h3>
          <p>Think of the shadow as a <strong>copy of the element&rsquo;s silhouette</strong>. Offset moves that copy. Blur smears its edges outward in every direction. Spread scales the copy before smearing. A hard-edge offset shadow (4px 4px, blur 0) gives the retro “sticker” look; a zero-offset, high-blur, negative-spread shadow gives the modern “soft float”; a zero-offset, zero-blur, positive-spread gives a solid ring (useful for inset effects). When a shadow looks wrong, ask which of the three dials is off — it is usually too much spread with too little blur.</p>

          <h3>Opacity: Why rgba Beats Solid Colors</h3>
          <p>A solid <code>#000</code> shadow at 100% looks like a hole punched in the page. Real-world shadows are faint — ambient light diffuses them — which is why production UI lives in the <strong>8–30% opacity</strong> range. Using <code>rgba(0,0,0,alpha)</code> instead of a pre-darkened gray also means the shadow blends with whatever is underneath: over white it reads light, over a tinted background it picks up that tint automatically. The opacity slider here drives exactly that alpha channel.</p>

          <h3>Inset Shadows and Neumorphism</h3>
          <p>The <code>inset</code> keyword flips the shadow from outside the element to inside it — the classic uses are pressed-in input fields and progress-bar tracks. Push the idea further and you get <strong>neumorphism</strong>: a light inset from the top-left plus a dark drop to the bottom-right (or vice versa) makes a surface look extruded out of, or carved into, the background. Two warnings: neumorphism fails contrast checks for text, and inset shadows need low offsets to avoid banding on large elements.</p>

          <h3>Material-Style Elevation Recipes That Work</h3>
          <p>Google&rsquo;s Material Design popularized a numbered elevation ladder, and the values behind it are worth stealing. Three of the presets in this tool map directly:</p>
          <ul>
            <li><strong>Resting card (elevation 1–2):</strong> <code>0 4px 6px -1px rgba(0,0,0,0.1)</code> — barely there, separates lists from background.</li>
            <li><strong>Floating card (elevation 3–4):</strong> <code>0 10px 25px -5px rgba(0,0,0,0.15)</code> — the default here; the workhorse for modals and hover states.</li>
            <li><strong>Dialog / FAB (elevation 6+):</strong> <code>0 20px 50px -10px rgba(0,0,0,0.25)</code> — unmistakably “above everything”.</li>
          </ul>
          <p>Use the ladder consistently: the bigger the blur, the fewer the elements that earn it.</p>

          <h3>Shadows and Performance</h3>
          <p>Large blur radii are one of the more expensive paint operations in CSS — a 100px blur on hundreds of list items shows up in scroll profiling. Mitigations: prefer <strong>one well-tuned shadow</strong> over three stacked layers, keep blur under ~50px for repeated elements, and animate <code>transform</code> + <code>opacity</code> instead of transitioning the box-shadow itself when you need 60fps hover effects. (Transitioning between two shadows is fine for a single card; it is the 200-card list that hurts.)</p>

          <h3>Step-by-Step: Using the Box Shadow Generator</h3>
          <ol>
            <li><strong>Start from a preset.</strong> Hit Random Preset until you land near the vibe — subtle drop, soft float, sharp edge, long drop, inset, or a colored glow.</li>
            <li><strong>Adjust the offsets.</strong> Keep x at 0 for neutral UI light; add y for lift.</li>
            <li><strong>Balance blur and spread.</strong> Bigger blur usually wants negative spread to stay contained.</li>
            <li><strong>Set color and opacity.</strong> Black at 10–25% for realism; a brand hue at higher opacity for glows.</li>
            <li><strong>Check the preview</strong> on the sample card, then toggle inset if you want the inner-shadow variant.</li>
            <li><strong>Copy the CSS</strong> and paste it in — or store it as a design-system variable.</li>
          </ol>

          <h3>Ready to Create Your Box Shadow?</h3>
          <p>You know what each of the five values does, why low-opacity rgba wins, how inset enables soft-UI effects, and which elevation recipe fits a card versus a dialog. Scroll back up, drag the sliders, and copy a production-ready box-shadow in seconds.</p>
          <p><a href="#tool">Jump back to the box shadow generator above ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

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
    const ok = await safeCopyToClipboard(cssDeclaration);
    setCopied(ok);
    if (ok) {
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Copy failed — please copy manually.');
    }
  }, [cssDeclaration]);

  return (
    <GeneratorToolShell
      demoImage={
        <ToolDemoImage
          src="/images/generator-tools/box-shadow-generator.webp"
          alt="Free online CSS box shadow generator with live preview and adjustable offset, blur, spread, and color"
        />
      }
      title="CSS Box Shadow Generator"
      seoTitle="Free CSS Box Shadow Generator Online | QREndless"
      seoDescription="Visually generate CSS box-shadow declarations. Drag X/Y offset, blur, spread, color, opacity and inset toggle with a live preview. 8 curated presets. Copy clean CSS instantly. 100% browser-based, free, no signup."
      bareTool
      icon={Palette}
      statusNote="100% on-device"
      tagline="Layered CSS shadows with a live preview card."
      inlineNav={<ToolMoreNav tools={ALL_GENERATOR_TOOLS} currentHref="/box-shadow-generator/" family="Generators" />}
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
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
          {/* ── Controls panel ── */}
          <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
            {/* X / Y offset */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-2 flex items-baseline justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">X Offset</span>
                  <span className="font-mono text-[11px] font-semibold text-muted-foreground">{x}px</span>
                </div>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  step={1}
                  value={x}
                  onChange={(e) => setX(Number(e.target.value))}
                  aria-label="X Offset"
                  className="w-full accent-primary"
                />
                <div className="mt-1 flex justify-between font-mono text-[9px] text-muted-foreground/60"><span>-100</span><span>0</span><span>100</span></div>
              </div>
              <div>
                <div className="mb-2 flex items-baseline justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Y Offset</span>
                  <span className="font-mono text-[11px] font-semibold text-muted-foreground">{y}px</span>
                </div>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  step={1}
                  value={y}
                  onChange={(e) => setY(Number(e.target.value))}
                  aria-label="Y Offset"
                  className="w-full accent-primary"
                />
                <div className="mt-1 flex justify-between font-mono text-[9px] text-muted-foreground/60"><span>-100</span><span>0</span><span>100</span></div>
              </div>
            </div>

            {/* Blur / Spread */}
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-2 flex items-baseline justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Blur Radius</span>
                  <span className="font-mono text-[11px] font-semibold text-muted-foreground">{blur}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={blur}
                  onChange={(e) => setBlur(Number(e.target.value))}
                  aria-label="Blur Radius"
                  className="w-full accent-primary"
                />
                <div className="mt-1 flex justify-between font-mono text-[9px] text-muted-foreground/60"><span>0 (sharp)</span><span>100 (soft)</span></div>
              </div>
              <div>
                <div className="mb-2 flex items-baseline justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Spread Radius</span>
                  <span className="font-mono text-[11px] font-semibold text-muted-foreground">{spread}px</span>
                </div>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  step={1}
                  value={spread}
                  onChange={(e) => setSpread(Number(e.target.value))}
                  aria-label="Spread Radius"
                  className="w-full accent-primary"
                />
                <div className="mt-1 flex justify-between font-mono text-[9px] text-muted-foreground/60"><span>-50 (shrink)</span><span>0</span><span>50 (grow)</span></div>
              </div>
            </div>

            {/* Color + Opacity */}
            <div className="mt-4 grid grid-cols-1 items-start gap-3 sm:grid-cols-[auto_1fr]">
              <div className="flex items-center gap-2.5 rounded-md border border-border px-2.5 py-2">
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="h-8 w-8 rounded cursor-pointer border-0 bg-transparent p-0"
                  aria-label="Shadow color"
                />
                <span className="font-mono text-[11px] font-semibold uppercase text-foreground">{color}</span>
              </div>
              <div>
                <div className="mb-2 flex items-baseline justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Opacity</span>
                  <span className="font-mono text-[11px] font-semibold text-muted-foreground">{opacity}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={opacity}
                  onChange={(e) => setOpacity(Number(e.target.value))}
                  aria-label="Opacity"
                  className="w-full accent-primary"
                />
                <div className="mt-1 flex justify-between font-mono text-[9px] text-muted-foreground/60"><span>0% (transparent)</span><span>100% (opaque)</span></div>
              </div>
            </div>

            {/* Inset toggle */}
            <button
              type="button"
              onClick={() => setInset((v) => !v)}
              aria-label="Inset (inner shadow)"
              className="mt-4 flex w-fit cursor-pointer items-center gap-2.5 text-left"
            >
              <span className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors ${inset ? 'border-primary bg-primary' : 'border-border bg-muted'}`}>
                <span className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-all ${inset ? 'left-[18px] bg-primary-foreground' : 'left-[3px] bg-muted-foreground/50'}`} />
              </span>
              <span className="text-[13px] font-medium text-foreground">Inset (inner shadow)</span>
            </button>

            {/* Action buttons */}
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
              <button
                type="button"
                onClick={handleRandomPreset}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-[13px] font-bold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-none"
              >
                <Shuffle className="h-4 w-4" /> Random Preset
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40"
              >
                <Copy className="h-3.5 w-3.5" /> {copied ? 'Copied!' : 'Copy CSS'}
              </button>
            </div>
          </div>

          {/* ── Right column: live preview + CSS output ── */}
          <div className="space-y-3">
            {/* Live preview */}
            <div>
              <div className="mb-2 flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Live Preview</span>
              </div>
              <div className="rounded-lg border border-border bg-neutral-100 p-4 dark:bg-neutral-900 sm:p-6 flex min-h-[200px] items-center justify-center overflow-hidden">
                <div
                  className="h-[200px] w-[200px] rounded-xl bg-white"
                  style={{ boxShadow: cssValue }}
                  aria-label="Box shadow preview"
                />
              </div>
            </div>

            {/* CSS output — ink bar */}
            <div>
              <div className="mb-2 flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">CSS Output</span>
                <span className="ml-auto font-mono text-[10px] text-muted-foreground/60">read-only</span>
              </div>
              <div className="flex items-stretch gap-2 overflow-hidden rounded-lg bg-foreground shadow-[0_10px_24px_-10px_rgba(0,0,0,0.55)]">
                <code
                  className="min-w-0 flex-1 select-all break-all bg-transparent px-4 py-4 font-mono text-base font-medium text-background sm:text-lg"
                  aria-label="Generated CSS box-shadow declaration"
                >
                  {cssDeclaration}
                </code>
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label="Copy CSS"
                  className="m-2 flex shrink-0 cursor-pointer items-center justify-center rounded border border-background/20 bg-background/5 p-2.5 text-background transition hover:bg-background/15 active:scale-95"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
              {copied && (
                <p className="mt-1.5 flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <Check className="h-3 w-3" /> Copied to clipboard
                </p>
              )}
            </div>
          </div>
        </div>
      }
      howItWorks={HOW_IT_WORKS}
      useCases={USE_CASES}
      guide={guideContent}
          />
  );
}
