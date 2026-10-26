'use client';

import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { safeCopyToClipboard } from '@/lib/clipboard';
import {
  Copy, RefreshCw, Check, Download, Lock, Unlock,
  Shield, Globe, Palette,
} from 'lucide-react';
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
          src="/images/generator-tools/color-palette-generator.png"
          alt="Free online color palette generator building matching color palettes from a base color with hex codes"
        />
      }
      title="Color Palette Generator"
      seoTitle="Free Color Palette Generator Online — Hex RGB HSL | QREndless"
      seoDescription="Generate harmonious color palettes online — Random, Monochromatic, Complementary, Analogous, and Triadic. Hex, RGB, and HSL values for each swatch. Lock colors, copy as CSS variables, download PNG. 100% browser-based, free, no signup."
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
        <div className="space-y-5">
          {/* Harmony mode selector */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Harmony Mode
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {MODES.map((m) => {
                const active = mode === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setMode(m.key)}
                    aria-pressed={active}
                    aria-label={`Harmony mode: ${m.label}`}
                    className={`rounded-lg border px-3 py-2 text-center transition-all active:scale-95 ${
                      active
                        ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                        : 'border-border/60 bg-background hover:bg-muted/40'
                    }`}
                  >
                    <div className="text-xs font-bold leading-tight">{m.label}</div>
                    <div className={`text-[9px] leading-tight mt-0.5 ${active ? 'text-primary-foreground/70' : 'text-muted-foreground/70'}`}>
                      {m.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Swatches */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Palette
              </label>
              <span className="text-[10px] text-muted-foreground/70">
                Click a swatch to copy · Lock to keep
              </span>
            </div>
            <div
              className="flex flex-col sm:flex-row gap-2 rounded-xl overflow-hidden border border-border/40"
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

          {/* Action buttons */}
          <div className="border-t border-border/40 pt-4 space-y-2">
            <Button onClick={regenerate} className="w-full h-11 font-semibold">
              <RefreshCw className="h-4 w-4 mr-2" /> Regenerate Palette
            </Button>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Button onClick={handleCopyAllCss} variant="secondary" className="h-11 font-semibold">
                <Copy className="h-4 w-4 mr-2" /> Copy All CSS
              </Button>
              <Button onClick={handleDownloadPng} variant="secondary" className="h-11 font-semibold">
                <Download className="h-4 w-4 mr-2" /> Download PNG
              </Button>
            </div>
          </div>

          {/* CSS preview */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              CSS Variables
            </label>
            <pre className="font-mono text-[11px] sm:text-xs bg-muted/30 border border-border/40 rounded-lg p-3 overflow-x-auto max-h-48">
              {cssBlock}
            </pre>
          </div>
        </div>
      }
    />
  );
}
