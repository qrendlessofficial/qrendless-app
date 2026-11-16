'use client';

import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_GENERATOR_TOOLS } from '@/components/shared/RelatedGeneratorTools';
import { toast } from 'sonner';
import { safeCopyToClipboard } from '@/lib/clipboard';
import {
  Copy, RefreshCw, Check, Download, Lock, Unlock,
  Shield, Globe, Palette, Sparkles, Layers, BarChart3, Users, Wand2,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Color Palette Generator — generate harmonious color palettes
 * (Random, Monochromatic, Complementary, Analogous, Triadic).
 *
 * Color math is done in HSL, converted to RGB/Hex for display.
 * The base hue/seed is generated with `crypto.getRandomValues`
 * (Web Crypto API) — the same primitive browsers use for TLS.
 * 100% browser-based: nothing is uploaded, logged, or sent to a server.
 */

type HSL = { h: number; s: number; l: number };
type RGB = { r: number; g: number; b: number };
type Mode = 'random' | 'monochromatic' | 'complementary' | 'analogous' | 'triadic';

const MODES: { key: Mode; label: string; hint: string }[] = [
  { key: 'random', label: 'Random', hint: '5 fully random colors' },
  { key: 'monochromatic', label: 'Monochromatic', hint: '5 shades of one hue' },
  { key: 'complementary', label: 'Complementary', hint: 'Hue + opposite hue' },
  { key: 'analogous', label: 'Analogous', hint: 'Adjacent hues' },
  { key: 'triadic', label: 'Triadic', hint: '3 hues, 120° apart' },
];

// ---------- Color math ----------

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

function hueToRgb(p: number, q: number, t: number): number {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}

function hslToRgb({ h, s, l }: HSL): RGB {
  h = ((h % 360) + 360) % 360;
  const H = h / 360;
  const S = Math.max(0, Math.min(100, s)) / 100;
  const L = Math.max(0, Math.min(100, l)) / 100;
  let r: number, g: number, b: number;
  if (S === 0) {
    r = g = b = L;
  } else {
    const q = L < 0.5 ? L * (1 + S) : L + S - L * S;
    const p = 2 * L - q;
    r = hueToRgb(p, q, H + 1 / 3);
    g = hueToRgb(p, q, H);
    b = hueToRgb(p, q, H - 1 / 3);
  }
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}

function rgbToHex({ r, g, b }: RGB): string {
  return '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

function rgbToHsl({ r, g, b }: RGB): HSL {
  const rr = r / 255, gg = g / 255, bb = b / 255;
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rr: h = (gg - bb) / d + (gg < bb ? 6 : 0); break;
      case gg: h = (bb - rr) / d + 2; break;
      case bb: h = (rr - gg) / d + 4; break;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

/** Relative luminance → choose black/white text for a given background hex. */
function contrastColor(hex: string): '#ffffff' | '#0a0a0a' {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum > 0.55 ? '#0a0a0a' : '#ffffff';
}

// ---------- Palette generation ----------

/**
 * Generate a 5-color palette for the given mode.
 * `lockedHexes[i]` (if non-null) is preserved verbatim — the other
 * slots regenerate around the locked ones (Coolors-style behavior).
 */
function generatePalette(mode: Mode, lockedHexes: (string | null)[]): string[] {
  const result: string[] = new Array(5).fill('#000000');
  const baseHue = secureRandomInt(360);

  const place = (i: number, hex: string) => {
    result[i] = lockedHexes[i] ?? hex;
  };

  switch (mode) {
    case 'random': {
      for (let i = 0; i < 5; i++) {
        const hsl: HSL = {
          h: secureRandomInt(360),
          s: 45 + secureRandomInt(55),
          l: 25 + secureRandomInt(60),
        };
        place(i, rgbToHex(hslToRgb(hsl)));
      }
      break;
    }
    case 'monochromatic': {
      const H = baseHue;
      const S = 60 + secureRandomInt(31); // 60–90
      const lightnesses = [25, 40, 55, 70, 85];
      for (let i = 0; i < 5; i++) {
        place(i, rgbToHex(hslToRgb({ h: H, s: S, l: lightnesses[i] })));
      }
      break;
    }
    case 'complementary': {
      const H = baseHue;
      const S = 55 + secureRandomInt(35);
      const items: HSL[] = [
        { h: H, s: S, l: 50 },
        { h: (H + 180) % 360, s: S, l: 50 },
        { h: H, s: S, l: 35 },
        { h: (H + 180) % 360, s: S, l: 65 },
        { h: (H + 180) % 360, s: S * 0.7, l: 80 },
      ];
      for (let i = 0; i < 5; i++) place(i, rgbToHex(hslToRgb(items[i])));
      break;
    }
    case 'analogous': {
      const H = baseHue;
      const S = 65 + secureRandomInt(25);
      const offsets = [0, 30, -30, 60, -60];
      const lights = [55, 60, 50, 65, 45];
      for (let i = 0; i < 5; i++) {
        const hsl: HSL = {
          h: ((H + offsets[i]) % 360 + 360) % 360,
          s: S,
          l: lights[i],
        };
        place(i, rgbToHex(hslToRgb(hsl)));
      }
      break;
    }
    case 'triadic': {
      const H = baseHue;
      const S = 60 + secureRandomInt(30);
      const items: HSL[] = [
        { h: H, s: S, l: 50 },
        { h: (H + 120) % 360, s: S, l: 50 },
        { h: (H + 240) % 360, s: S, l: 50 },
        { h: H, s: S, l: 70 },
        { h: H, s: S, l: 30 },
      ];
      for (let i = 0; i < 5; i++) place(i, rgbToHex(hslToRgb(items[i])));
      break;
    }
  }
  return result;
}

function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 0xff, g: (n >> 8) & 0xff, b: n & 0xff };
}

function hexInfo(hex: string) {
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb);
  return {
    rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
    hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
  };
}

// ---------- Clipboard ----------

async function copyText(text: string): Promise<boolean> {
  // HONEST FEEDBACK (audit H-7): the util returns true only if the copy
  // actually succeeded (clipboard API result OR the execCommand boolean).
  return safeCopyToClipboard(text);
}

// ---------- Component ----------

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: Palette,
    title: '1. Pick a Harmony Mode',
    desc: 'Random, Monochromatic, Complementary, Analogous, or Triadic. Each mode builds a 5-color palette from a base hue drawn with the Web Crypto API.',
  },
  {
    icon: Lock,
    title: '2. Lock What You Like',
    desc: 'Pin any swatch with the lock icon and regenerate — locked colors stay put while the rest of the palette reshuffles around them, Coolors-style, until it feels right.',
  },
  {
    icon: Copy,
    title: '3. Copy or Export',
    desc: 'Click a swatch to copy its hex, copy the whole palette as CSS custom properties, or download a 1500×300 PNG strip. Hex, RGB, and HSL are shown for every color.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: Sparkles, name: 'Brand & Logo Design', desc: 'Explore monochromatic and complementary schemes around a client’s favorite hue, lock the hero color, and generate supporting shades in seconds.' },
  { icon: Globe, name: 'Websites & Landing Pages', desc: 'Generate a primary + accent set, export it as CSS custom properties, and drop it straight into :root — buttons, links, and highlights stay consistent.' },
  { icon: Layers, name: 'Design Systems', desc: 'Build the base ramp: one hue at 5 lightness steps gives you a ready-made tint/shade scale for tokens like primary-100 through primary-900.' },
  { icon: BarChart3, name: 'Data Visualization', desc: 'Charts need 5 clearly distinct colors. Analogous and triadic modes separate hues far enough to keep every series readable at a glance.' },
  { icon: Users, name: 'Social Media Creators', desc: 'Lock a brand color and generate matching post palettes; export the PNG strip as a reference card so every thumbnail and story stays on scheme.' },
  { icon: Wand2, name: 'Illustration & Art', desc: 'Analogous palettes produce the low-contrast harmony painters use for scenes; complementary gives you the pop for focal points and shadows.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to color palette generator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Color Palette Generator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">Color harmony modes explained, hex vs RGB vs HSL, how to lock and refine a palette, the 60-30-10 rule, contrast basics, and exporting to CSS or PNG.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is a Color Palette Generator?</h3>
          <p>A <strong>color palette generator</strong> produces sets of colors that look deliberate together, based on color theory rather than trial and error. Instead of nudging sliders until something clicks, you pick a harmony — shades of one hue, opposites, neighbors, or a triangle — and get five coordinated swatches with their hex, RGB, and HSL values. This generator runs the math in HSL inside your browser and seeds every palette from <code>crypto.getRandomValues</code>, so clicking Regenerate genuinely explores new territory instead of cycling through the same few combos.</p>

          <h3>The 5 Harmony Modes Explained</h3>
          <ul>
            <li><strong>Monochromatic</strong> — one hue, five lightness steps (25% → 85%). The safest scheme and the backbone of most design systems: your brand color plus its tints and shades for hover states, backgrounds, and borders.</li>
            <li><strong>Complementary</strong> — a hue plus the one 180° across the wheel (blue vs orange, purple vs yellow). Maximum contrast and energy; use one as the workhorse and the other as the accent, or the design vibrates.</li>
            <li><strong>Analogous</strong> — neighbors within ±60° (teal → blue → violet). Calm and cohesive, common in nature photography and illustration; differentiate with lightness rather than hue.</li>
            <li><strong>Triadic</strong> — three hues 120° apart (red-yellow-blue territory). Vibrant but balanced — the classic playbook for playful brands, infographics, and charts where categories must not blur together.</li>
            <li><strong>Random</strong> — five unconstrained colors for pure exploration. Great for a spark; refine with the lock feature afterward.</li>
          </ul>

          <h3>Hex, RGB, and HSL: Which Format When</h3>
          <p>Every swatch shows all three because each has a job. <strong>Hex</strong> (<code>#3B82F6</code>) is the design hand-off standard — compact, universal in CSS and design tools. <strong>RGB</strong> is what screens actually mix, and what you need for <code>rgba()</code> alpha work. <strong>HSL</strong> is the one worth learning: because it maps to how humans describe color, it makes systematic edits trivial — <code>hsl(217, 91%, 60%)</code> can be darkened to 45% lightness or desaturated to 60% saturation with one number changing. That is exactly how the monochromatic mode here builds its five shades: same hue and saturation, five lightness values.</p>

          <h3>Refining with the Lock Feature</h3>
          <p>Random generation is a starting point, not a finished palette. The <strong>lock</strong> turns it into a conversation: pin the two colors you love, hit Regenerate, and the tool keeps them verbatim while replacing only the rest. Workflow that works: lock your brand color first, add locks to whatever survives a regeneration round, and unlock anything that stops earning its place. In monochromatic mode this effectively lets you steer lightness and saturation while the hue stays fixed; in complementary mode it lets you find the perfect opposite after the base is set.</p>

          <h3>Build a 60-30-10 Layout Around the Palette</h3>
          <p>Five colors is more than one screen needs. The interior-design <strong>60-30-10 rule</strong> maps cleanly onto a generated palette: pick the most neutral swatch for ~60% of the surface (backgrounds, large areas), a secondary for ~30% (cards, sections), and the boldest for ~10% (buttons, links, badges). The two leftover colors become states — hover, focus ring, success, or chart series. If everything screams, nothing is heard; reserving the complementary partner for accents is what makes complementary schemes work in practice.</p>

          <h3>Contrast and Accessibility Basics</h3>
          <p>Pretty palettes can still fail readability. WCAG requires a contrast ratio of <strong>4.5:1 for body text</strong> and 3:1 for large text against its background. Two fast checks: never put mid-tone text on a mid-tone swatch, and when a swatch carries a label, the tool automatically flips its text between black and white using relative luminance — the same calculation you should apply to buttons. If your brand color is too light for white text, generate a darker shade of the same hue (drop the HSL lightness 15–20 points) rather than switching hue.</p>

          <h3>Exporting: CSS Variables and PNG</h3>
          <p><strong>Copy All CSS</strong> emits a ready-to-paste block — <code>:root {'{'} --color-1: #...; {'}'}</code> — the custom-property format every modern stylesheet, Tailwind config, and CSS-in-JS setup consumes. Rename the variables semantically (<code>--color-primary</code>, <code>--color-accent</code>) before committing. <strong>Download PNG</strong> produces a 1500×300 strip of the five colors: attach it to a ticket, drop it in a mood board, or keep it as the palette&rsquo;s shareable source of truth.</p>

          <h3>Step-by-Step: Using the Color Palette Generator</h3>
          <ol>
            <li><strong>Choose a harmony mode.</strong> Monochromatic for dependable systems, complementary for contrast, analogous for calm, triadic for vibrant variety.</li>
            <li><strong>Regenerate</strong> until a swatch catches your eye.</li>
            <li><strong>Lock the keepers</strong> and regenerate again — the palette converges toward what you want without losing what you had.</li>
            <li><strong>Read the HSL values</strong> to understand the scheme (are the hues 30° apart? 180°?).</li>
            <li><strong>Copy All CSS</strong> for development, single-swatch click for quick one-off values.</li>
            <li><strong>Download the PNG strip</strong> for documentation, hand-offs, and mood boards.</li>
          </ol>

          <h3>Ready to Generate Your Palette?</h3>
          <p>You know what each harmony mode produces, which format to copy where, how the lock converges a random palette into a deliberate one, and how to apply 60-30-10 and contrast rules. Scroll back up, pick a mode, and lock your way to a palette worth shipping.</p>
          <p><a href="#tool">Jump back to the color palette generator above ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

export default function ColorPaletteGeneratorClient() {
  const [mode, setMode] = useState<Mode>('monochromatic');
  const [palette, setPalette] = useState<string[]>([]);
  const [lockedHexes, setLockedHexes] = useState<(string | null)[]>([
    null, null, null, null, null,
  ]);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const regenerate = useCallback(() => {
    setPalette(generatePalette(mode, lockedHexes));
  }, [mode, lockedHexes]);

  // Generate on mount + whenever the mode changes.
  // Note: lockedHexes is intentionally NOT a dependency here — we want the
  // palette to regenerate when the user clicks Regenerate, but not every time
  // they toggle a lock (which would be jarring). Locks are applied at the
  // point of generation.
  useEffect(() => {
    setPalette(generatePalette(mode, lockedHexes));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const toggleLock = useCallback((i: number) => {
    setLockedHexes((prev) => {
      const next = [...prev];
      next[i] = prev[i] ? null : (palette[i] ?? null);
      return next;
    });
  }, [palette]);

  const handleCopySwatch = useCallback(async (i: number) => {
    const hex = palette[i];
    if (!hex) return;
    const ok = await copyText(hex);
    if (ok) {
      setCopiedIdx(i);
      if (copiedTimer.current) clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopiedIdx(null), 1800);
      toast.success(`Copied ${hex.toUpperCase()} to clipboard`);
    } else {
      toast.error('Could not copy to clipboard');
    }
  }, [palette]);

  const cssBlock = useMemo(() => {
    const lines = palette.map((hex, i) => `  --color-${i + 1}: ${hex.toUpperCase()};`);
    return `:root {\n${lines.join('\n')}\n}`;
  }, [palette]);

  const handleCopyAllCss = useCallback(async () => {
    const ok = await copyText(cssBlock);
    if (ok) toast.success('Copied CSS variables to clipboard');
    else toast.error('Could not copy to clipboard');
  }, [cssBlock]);

  const handleDownloadPng = useCallback(() => {
    try {
      const W = 1500, H = 300;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('canvas-unavailable');
      const segW = W / palette.length;
      palette.forEach((hex, i) => {
        ctx.fillStyle = hex;
        ctx.fillRect(i * segW, 0, segW, H);
        // Subtle divider
        if (i > 0) {
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          ctx.fillRect(i * segW - 1, 0, 2, H);
        }
      });
      const link = document.createElement('a');
      link.download = 'color-palette.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      toast.success('Palette PNG downloaded');
    } catch {
      toast.error('Could not generate PNG');
    }
  }, [palette]);

  return (
    <GeneratorToolShell
      demoImage={
        <ToolDemoImage
          src="/images/generator-tools/color-palette-generator.webp"
          alt="Free online color palette generator building matching color palettes from a base color with hex codes"
        />
      }
      title="Color Palette Generator"
      seoTitle="Free Color Palette Generator Online — Hex RGB HSL | QREndless"
      seoDescription="Generate harmonious color palettes online — Random, Monochromatic, Complementary, Analogous, and Triadic. Hex, RGB, and HSL values for each swatch. Lock colors, copy as CSS variables, download PNG. 100% browser-based, free, no signup."
      bareTool
      icon={Palette}
      statusNote="100% on-device"
      tagline="Harmonious palettes from any base color, copy-ready."
      inlineNav={<ToolMoreNav tools={ALL_GENERATOR_TOOLS} currentHref="/color-palette-generator/" family="Generators" />}
      features={[
        {
          icon: Palette,
          title: '5 Harmony Modes',
          desc: 'Random, Monochromatic, Complementary, Analogous, and Triadic. Each is computed from a base hue drawn from the Web Crypto API CSPRNG — high-quality, unpredictable palettes every click.',
        },
        {
          icon: Shield,
          title: '100% Browser-Based',
          desc: 'All color math runs in your browser. No upload, no signup, no server call. Your palettes and your clipboard never leave your device.',
        },
        {
          icon: Lock,
          title: 'Lock Colors',
          desc: 'Coolors-style lock: pin a swatch and the rest of the palette regenerates around it. Great for refining a palette while keeping the colors you already love.',
        },
        {
          icon: Globe,
          title: 'Hex · RGB · HSL · PNG',
          desc: 'Every swatch shows hex, RGB, and HSL. One click copies a single hex; one click copies the whole palette as CSS variables; one click downloads a PNG strip.',
        },
      ]}
      faqs={[
        {
          q: 'Is this color palette generator free to use?',
          a: 'Yes — 100% free with no signup, no daily limit, and no watermark. Generate as many palettes as you like, on any device. All processing happens in your browser.',
        },
        {
          q: 'What harmony modes are available?',
          a: 'Five: Random (5 fully random colors), Monochromatic (5 shades/tints of one base hue), Complementary (base hue + its opposite), Analogous (3 hues 30° apart + variants), and Triadic (3 hues 120° apart + tints of the base).',
        },
        {
          q: 'How does the lock feature work?',
          a: 'Click the lock icon on any swatch to pin it. When you regenerate (or switch modes), locked colors stay exactly where they are, and the others regenerate around them. Click again to unlock.',
        },
        {
          q: 'How do I export the palette?',
          a: 'Two ways: (1) "Copy All CSS" copies a `:root { --color-1: ...; --color-2: ...; }` block ready to paste into your stylesheet; (2) "Download PNG" exports a 1500×300 image strip of the 5 colors side by side.',
        },
        {
          q: 'Are the colors truly random?',
          a: 'Yes. The base hue and saturation seed come from `crypto.getRandomValues`, the same cryptographic RNG browsers use for TLS. This gives genuinely unpredictable, high-quality palettes — not the streaky output of `Math.random()`.',
        },
      ]}
      toolArea={
        <div className="space-y-3.5">
          {/* Harmony mode selector */}
          <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                Harmony Mode
              </span>
              <div className="flex flex-wrap gap-2">
              {MODES.map((m) => {
                const active = mode === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setMode(m.key)}
                    aria-pressed={active}
                    aria-label={`Harmony mode: ${m.label}`}
                    className={`rounded-md border px-3 py-2.5 text-center transition active:scale-95 ${
                      active
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-card text-foreground hover:border-foreground/50 hover:bg-muted/40'
                    }`}
                  >
                    <div className="text-xs font-bold leading-tight">{m.label}</div>
                    <div className={`mt-0.5 text-[9px] leading-tight ${active ? 'text-primary-foreground/70' : 'text-muted-foreground/70'}`}>
                      {m.hint}
                    </div>
                  </button>
                );
              })}
              </div>
            </div>
          </div>

          {/* Swatches */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                Palette
              </span>
              <span className="text-[10px] text-muted-foreground/70">
                Click a swatch to copy · Lock to keep
              </span>
            </div>
            <div
              className="flex flex-col gap-2 overflow-hidden rounded-xl border border-border sm:flex-row"
              role="list"
              aria-label="Generated color palette"
            >
              {palette.length === 0
                ? Array.from({ length: 5 }).map((_, i) => (
                    <div
                      key={i}
                      className="flex-1 min-h-[120px] sm:min-h-[180px] bg-muted/40 animate-pulse"
                      role="listitem"
                    />
                  ))
                : palette.map((hex, i) => {
                    const fg = contrastColor(hex);
                    const info = hexInfo(hex);
                    const isLocked = lockedHexes[i] !== null;
                    const justCopied = copiedIdx === i;
                    return (
                      <button
                        key={i}
                        type="button"
                        role="listitem"
                        onClick={() => handleCopySwatch(i)}
                        aria-label={`Color ${i + 1}: ${hex}. Click to copy hex. Lock is ${isLocked ? 'on' : 'off'}.`}
                        className="group relative flex-1 min-h-[120px] sm:min-h-[180px] flex flex-col justify-end p-3 transition-transform hover:scale-[1.01] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-md"
                        style={{ backgroundColor: hex, color: fg }}
                      >
                        {/* Lock toggle (separate button overlay) */}
                        <span
                          role="button"
                          tabIndex={0}
                          aria-label={isLocked ? `Unlock color ${hex}` : `Lock color ${hex}`}
                          onClick={(e) => { e.stopPropagation(); toggleLock(i); }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              e.stopPropagation();
                              toggleLock(i);
                            }
                          }}
                          className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-sm transition-colors"
                          style={{
                            backgroundColor: 'rgba(0,0,0,0.25)',
                            color: '#ffffff',
                          }}
                        >
                          {isLocked
                            ? <Lock className="h-3.5 w-3.5" />
                            : <Unlock className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100" />}
                        </span>

                        {/* Copied badge */}
                        {justCopied && (
                          <span
                            className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
                            style={{ backgroundColor: 'rgba(0,0,0,0.55)', color: '#ffffff' }}
                          >
                            <Check className="h-3 w-3" /> Copied
                          </span>
                        )}

                        {/* Color info */}
                        <div className="relative z-10 pointer-events-none">
                          <div className="font-mono text-sm sm:text-base font-bold tracking-wide">{hex.toUpperCase()}</div>
                          <div className="text-[10px] opacity-80 font-mono leading-tight hidden sm:block">{info.rgb}</div>
                          <div className="text-[10px] opacity-80 font-mono leading-tight hidden sm:block">{info.hsl}</div>
                        </div>
                      </button>
                    );
                  })}
            </div>
            {/* Mobile-only RGB/HSL summary (since swatch hides them on small screens) */}
            <div className="sm:hidden mt-2 grid grid-cols-1 gap-1">
              {palette.map((hex, i) => {
                const info = hexInfo(hex);
                return (
                  <div key={i} className="flex items-center gap-2 text-[10px] font-mono">
                    <span className="inline-block h-3 w-3 rounded-sm border border-border/40" style={{ backgroundColor: hex }} />
                    <span className="font-bold text-foreground">{hex.toUpperCase()}</span>
                    <span className="text-muted-foreground">{info.rgb}</span>
                    <span className="text-muted-foreground">{info.hsl}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action buttons — single row */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={regenerate}
              className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-[13px] font-bold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-none"
            >
              <RefreshCw className="h-4 w-4" /> Regenerate Palette
            </button>
            <button
              type="button"
              onClick={handleCopyAllCss}
              className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40"
            >
              <Copy className="h-3.5 w-3.5" /> Copy All CSS
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40"
            >
              <Download className="h-3.5 w-3.5" /> Download PNG
            </button>
          </div>

          {/* CSS variables output panel */}
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                CSS Variables
              </span>
              <button
                type="button"
                onClick={handleCopyAllCss}
                aria-label="Copy CSS variables"
                className="flex shrink-0 cursor-pointer items-center justify-center rounded border border-border bg-muted/40 p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-95"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
            <pre className="max-h-48 overflow-auto p-3 font-mono text-[11px] text-foreground sm:text-xs">
              {cssBlock}
            </pre>
          </div>
        </div>
      }
      howItWorks={HOW_IT_WORKS}
      useCases={USE_CASES}
      guide={guideContent}
          />
  );
}
