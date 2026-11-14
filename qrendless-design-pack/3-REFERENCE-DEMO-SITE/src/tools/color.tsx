import { useMemo, useState } from "react";
import { Btn, CopyBtn, IcSwap, Panel, Stat, copyText } from "../lib/core";
import { cn } from "../utils/cn";

/* ------------------------------------------------------------------ */
/* Color math                                                          */
/* ------------------------------------------------------------------ */

type RGB = { r: number; g: number; b: number };

const hexToRgb = (hex: string): RGB | null => {
  let h = hex.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(h)) h = [...h].map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
};

const rgbToHex = ({ r, g, b }: RGB) =>
  "#" + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");

const rgbToHsl = ({ r, g, b }: RGB) => {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: l * 100 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  else if (max === gn) h = ((bn - rn) / d + 2) * 60;
  else h = ((rn - gn) / d + 4) * 60;
  return { h, s: s * 100, l: l * 100 };
};

const hslToRgb = (h: number, s: number, l: number): RGB => {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let rgb: [number, number, number] = [0, 0, 0];
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return { r: (rgb[0] + m) * 255, g: (rgb[1] + m) * 255, b: (rgb[2] + m) * 255 };
};

const rgbToHsv = ({ r, g, b }: RGB) => {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
    else if (max === gn) h = ((bn - rn) / d + 2) * 60;
    else h = ((rn - gn) / d + 4) * 60;
  }
  return { h, s: max === 0 ? 0 : (d / max) * 100, v: max * 100 };
};

const luminance = ({ r, g, b }: RGB) => {
  const f = (v: number) => {
    const n = v / 255;
    return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};

export const contrastRatio = (a: RGB, b: RGB) => {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};

/* ------------------------------------------------------------------ */
/* Color Converter                                                     */
/* ------------------------------------------------------------------ */

export function ColorConverter() {
  const [hex, setHex] = useState("#E44E0C");
  const [draft, setDraft] = useState("#E44E0C");
  const rgb = useMemo(() => hexToRgb(hex), [hex]);

  const pick = (h: string) => {
    setHex(h);
    setDraft(h);
  };

  const commitDraft = () => {
    if (hexToRgb(draft)) pick(draft.startsWith("#") ? draft : "#" + draft);
    else setDraft(hex);
  };

  const rows = useMemo(() => {
    if (!rgb) return [];
    const hsl = rgbToHsl(rgb);
    const hsv = rgbToHsv(rgb);
    const rnd = (n: number) => Math.round(n);
    return [
      { l: "HEX", v: hex.toUpperCase() },
      { l: "RGB", v: `rgb(${rnd(rgb.r)}, ${rnd(rgb.g)}, ${rnd(rgb.b)})` },
      { l: "HSL", v: `hsl(${rnd(hsl.h)}, ${rnd(hsl.s)}%, ${rnd(hsl.l)}%)` },
      { l: "HSV", v: `hsv(${rnd(hsv.h)}, ${rnd(hsv.s)}%, ${rnd(hsv.v)})` },
      { l: "CSS / HSL", v: `${rnd(hsl.h)} ${rnd(hsl.s)}% ${rnd(hsl.l)}%` },
      { l: "Int", v: String((rnd(rgb.r) << 16) + (rnd(rgb.g) << 8) + rnd(rgb.b)) },
    ];
  }, [rgb, hex]);

  const shades = useMemo(() => {
    if (!rgb) return [] as string[];
    const { h, s, l } = rgbToHsl(rgb);
    const out: string[] = [];
    for (const dl of [-32, -24, -16, -8]) out.push(rgbToHex(hslToRgb(h, s, Math.max(2, l + dl))));
    for (const dl of [8, 16, 24, 32]) out.push(rgbToHex(hslToRgb(h, s, Math.min(98, l + dl))));
    return out;
  }, [rgb]);

  const random = () => {
    const h = Math.floor(Math.random() * 360);
    const s = 45 + Math.random() * 50;
    const l = 35 + Math.random() * 40;
    pick(rgbToHex(hslToRgb(h, s, l)));
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-4">
          <div
            className="relative h-40 rounded-lg border-2 border-ink shadow-[5px_5px_0_0_rgba(25,28,35,0.9)] transition-colors duration-300"
            style={{ background: hex }}
          >
            <span
              className="absolute bottom-3 left-3 rounded bg-paper/90 px-2 py-0.5 font-mono text-[12px] font-bold"
              style={{ color: rgb && luminance(rgb) > 0.5 ? "#191c23" : "#191c23" }}
            >
              {hex.toUpperCase()}
            </span>
          </div>
          <div className="flex gap-2">
            <label className="relative h-11 w-14 shrink-0 cursor-pointer overflow-hidden rounded-md border-2 border-ink">
              <input
                type="color"
                value={hexToRgb(hex) ? hex : "#000000"}
                onChange={(e) => pick(e.target.value)}
                className="absolute -inset-2 h-16 w-20 cursor-pointer"
              />
            </label>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitDraft}
              onKeyDown={(e) => e.key === "Enter" && commitDraft()}
              spellCheck={false}
              className="fld flex-1 font-mono uppercase"
              placeholder="#RRGGBB"
            />
            <Btn variant="solid" onClick={random}>
              Random
            </Btn>
          </div>
          <div>
            <div className="lbl">Tints & shades — click to copy</div>
            <div className="grid grid-cols-8 gap-1">
              {shades.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    pick(c);
                    copyText(c.toUpperCase(), `${c.toUpperCase()} copied`);
                  }}
                  title={c.toUpperCase()}
                  className="h-9 cursor-pointer rounded border border-ink/15 transition hover:scale-110 hover:border-ink"
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="space-y-2">
          {rows.map((r) => (
            <div key={r.l} className="group flex items-center gap-3 rounded-md border border-line bg-card px-3 py-2.5 transition hover:border-ink">
              <span className="w-20 shrink-0 font-mono text-[11px] font-bold uppercase tracking-wide text-sig">{r.l}</span>
              <code className="min-w-0 flex-1 truncate font-mono text-[13px]">{r.v}</code>
              <CopyBtn text={r.v} label="Copy" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Contrast Checker (WCAG)                                             */
/* ------------------------------------------------------------------ */

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <div className="lbl">{label}</div>
      <div className="flex gap-2">
        <label className="relative h-10 w-12 shrink-0 cursor-pointer overflow-hidden rounded-md border border-line2">
          <input
            type="color"
            value={hexToRgb(value) ? value : "#000000"}
            onChange={(e) => onChange(e.target.value)}
            className="absolute -inset-2 h-16 w-20 cursor-pointer"
          />
        </label>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          className="fld flex-1 font-mono uppercase"
        />
      </div>
    </div>
  );
}

export function ContrastChecker() {
  const [fg, setFg] = useState("#191C23");
  const [bg, setBg] = useState("#F2F0E9");

  const a = hexToRgb(fg) ?? { r: 0, g: 0, b: 0 };
  const b = hexToRgb(bg) ?? { r: 255, g: 255, b: 255 };
  const ratio = contrastRatio(a, b);
  const r2 = ratio.toFixed(2);

  const badge = (min: number, label: string) => {
    const pass = ratio >= min;
    return (
      <div
        key={label}
        className={cn(
          "flex items-center justify-between rounded-md border px-3 py-2.5",
          pass ? "border-ok/40 bg-ok/10" : "border-bad/40 bg-bad/10"
        )}
      >
        <span className="text-[13px] font-semibold text-ink">{label}</span>
        <span className={cn("font-mono text-[12px] font-bold", pass ? "text-ok" : "text-bad")}>
          {pass ? "PASS" : "FAIL"} · {min}:1
        </span>
      </div>
    );
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.25fr]">
      <div className="space-y-4">
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          <ColorField label="Text color" value={fg} onChange={setFg} />
          <button
            type="button"
            onClick={() => {
              setFg(bg);
              setBg(fg);
            }}
            className="mb-0.5 cursor-pointer rounded-md border border-line2 bg-card p-2.5 text-ink2 transition hover:border-ink hover:text-ink"
            title="Swap colors"
          >
            <IcSwap className="h-4 w-4" />
          </button>
          <ColorField label="Background" value={bg} onChange={setBg} />
        </div>
        <Panel className="p-4 text-center">
          <div className="lbl">Contrast ratio</div>
          <p className="font-display text-5xl font-bold tracking-tight">
            {r2}
            <span className="text-2xl text-mut">:1</span>
          </p>
          <div className="mx-auto mt-3 h-2 w-full max-w-xs overflow-hidden rounded-full border border-line bg-paper">
            <div
              className={cn("h-full rounded-full transition-all duration-500", ratio >= 4.5 ? "bg-ok" : ratio >= 3 ? "bg-warn" : "bg-bad")}
              style={{ width: `${Math.min(100, (ratio / 21) * 100)}%` }}
            />
          </div>
        </Panel>
        <div className="space-y-2">
          {badge(4.5, "AA · normal text")}
          {badge(3, "AA · large text / UI")}
          {badge(7, "AAA · normal text")}
          {badge(4.5, "AAA · large text")}
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border-2 border-ink shadow-[5px_5px_0_0_rgba(25,28,35,0.9)] transition-colors duration-300" style={{ background: bg }}>
        <div className="space-y-5 p-7" style={{ color: fg }}>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] opacity-70">Live preview</p>
            <h2 className="mt-2 font-display text-4xl font-bold leading-tight">Big display headline</h2>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed">
              Body text at 15px. WCAG wants at least <b>4.5:1</b> for comfortable reading, and <b>3:1</b> for large
              text and interface components like this one.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-md px-4 py-2 text-[13.5px] font-semibold" style={{ background: fg, color: bg }}>
              Button on text color
            </span>
            <span className="rounded-md border-2 px-4 py-2 text-[13.5px] font-semibold" style={{ borderColor: fg }}>
              Outline button
            </span>
            <span className="text-[13px] underline decoration-2 underline-offset-4">A plain link</span>
          </div>
          <div className="grid grid-cols-3 gap-2 font-mono text-[11px] opacity-80">
            <Stat label="FG" value={fg.toUpperCase()} />
            <Stat label="BG" value={bg.toUpperCase()} />
            <Stat label="Ratio" value={`${r2}:1`} />
          </div>
        </div>
      </div>
    </div>
  );
}
