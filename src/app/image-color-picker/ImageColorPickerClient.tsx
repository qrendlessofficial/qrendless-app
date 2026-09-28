'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Pipette, Copy, Check, Star, Shield, Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Image Color Picker — eyedropper to pick colors from an image, 100% browser-based.
 *
 * How it works:
 *  - On image load, the image is drawn to an offscreen canvas at its full natural
 *    resolution (capped at 8192px per side for mobile safety).
 *  - On click on the displayed image, the click position is mapped from the
 *    displayed bounding rect back to the image's natural pixel coordinates
 *    (the <img> element preserves aspect ratio under max-w/max-h constraints,
 *    so the bounding rect equals the displayed image area — no letterboxing).
 *  - ctx.getImageData(x, y, 1, 1).data returns the RGBA at that pixel.
 *  - The color is shown as a large swatch + HEX (#RRGGBB) + RGB (r, g, b) +
 *    HSL (h, s%, l%). 12-color history (deduped by HEX, most-recent first).
 *  - Copy HEX / RGB / HSL buttons use navigator.clipboard with an execCommand
 *    fallback and a 1.8s "Copied!" state.
 *
 * No server calls. No download (this is a picker, not an editor).
 */

type PickedColor = {
  r: number; g: number; b: number; a: number;
  hex: string;     // #RRGGBB uppercase
  rgb: string;     // "r, g, b"
  hsl: string;     // "h, s%, l%"
};

const MAX_HISTORY = 12;
const MAX_CANVAS = 8192; // cap offscreen canvas per side for mobile safety

function rgbToHex(r: number, g: number, b: number): string {
  const h = (v: number) => v.toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`.toUpperCase();
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rr = r / 255, gg = g / 255, bb = b / 255;
  const max = Math.max(rr, gg, bb), min = Math.min(rr, gg, bb);
  const l = (max + min) / 2;
  let h = 0, s = 0;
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
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function makeColor(r: number, g: number, b: number, a: number): PickedColor {
  const [hh, ss, ll] = rgbToHsl(r, g, b);
  return {
    r, g, b, a,
    hex: rgbToHex(r, g, b),
    rgb: `${r}, ${g}, ${b}`,
    hsl: `${hh}, ${ss}%, ${ll}%`,
  };
}

/** Copy text via navigator.clipboard with an execCommand fallback. */
async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  // execCommand fallback for older browsers / non-HTTPS contexts
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export default function ImageColorPickerClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [currentColor, setCurrentColor] = useState<PickedColor | null>(null);
  const [history, setHistory] = useState<PickedColor[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgElRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    if (file.size > 50 * 1024 * 1024) return; // 50 MB cap
    const url = URL.createObjectURL(file);
    setOriginalUrl(url);
    setOriginalFile(file);
    setCurrentColor(null);
    setHistory([]);
    canvasRef.current = null;
    const img = new Image();
    img.onload = () => {
      setOriginalDims({ width: img.naturalWidth, height: img.naturalHeight });
      // Pre-render offscreen canvas at full natural res (capped for mobile safety)
      try {
        const ow = img.naturalWidth;
        const oh = img.naturalHeight;
        const longest = Math.max(ow, oh);
        const scale = longest > MAX_CANVAS ? MAX_CANVAS / longest : 1;
        const cw = Math.max(1, Math.floor(ow * scale));
        const ch = Math.max(1, Math.floor(oh * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(img, 0, 0, cw, ch);
          canvasRef.current = canvas;
        }
      } catch {
        // tainted canvas / OOM — picking will be disabled silently
      }
    };
    img.onerror = () => {
      setOriginalUrl(null);
      setOriginalFile(null);
    };
    img.src = url;
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) loadFile(e.target.files[0]);
  }, [loadFile]);
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files?.[0]) loadFile(e.dataTransfer.files[0]);
  }, [loadFile]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleReset = useCallback(() => {
    setOriginalUrl(null);
    setOriginalFile(null);
    setOriginalDims(null);
    setCurrentColor(null);
    setHistory([]);
    canvasRef.current = null;
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  // Revoke object URL when originalUrl changes (covers reset + re-upload) + on unmount
  useEffect(() => {
    return () => {
      if (originalUrl) URL.revokeObjectURL(originalUrl);
    };
  }, [originalUrl]);

  const handlePick = useCallback((e: React.MouseEvent<HTMLImageElement>) => {
    const imgEl = imgElRef.current;
    const canvas = canvasRef.current;
    if (!imgEl || !canvas) return;
    const rect = imgEl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dispX = e.clientX - rect.left;
    const dispY = e.clientY - rect.top;
    if (dispX < 0 || dispY < 0 || dispX > rect.width || dispY > rect.height) return;
    const naturalW = imgEl.naturalWidth;
    const naturalH = imgEl.naturalHeight;
    if (!naturalW || !naturalH) return;
    // Displayed image preserves aspect ratio under max-w/max-h (no explicit
    // width/height attrs), so the bounding rect maps directly to the displayed
    // image area — no object-contain letterboxing to account for.
    const scaleX = naturalW / rect.width;
    const scaleY = naturalH / rect.height;
    const nx = Math.floor(dispX * scaleX);
    const ny = Math.floor(dispY * scaleY);
    if (nx < 0 || ny < 0 || nx >= naturalW || ny >= naturalH) return;
    try {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      // Canvas may be scaled (capped at MAX_CANVAS); map natural → canvas coords
      const cw = canvas.width;
      const ch = canvas.height;
      const cx = Math.min(cw - 1, Math.max(0, Math.floor((nx / naturalW) * cw)));
      const cy = Math.min(ch - 1, Math.max(0, Math.floor((ny / naturalH) * ch)));
      const data = ctx.getImageData(cx, cy, 1, 1).data;
      const color = makeColor(data[0], data[1], data[2], data[3]);
      setCurrentColor(color);
      setHistory((prev) => {
        // Dedupe by hex; most-recent first; cap at MAX_HISTORY
        const filtered = prev.filter((c) => c.hex !== color.hex);
        return [color, ...filtered].slice(0, MAX_HISTORY);
      });
    } catch {
      // tainted canvas / cross-origin
    }
  }, []);

  const triggerCopy = useCallback((key: string, text: string) => {
    copyText(text).then((ok) => {
      if (ok) {
        setCopiedKey(key);
        setTimeout(() => {
          setCopiedKey((cur) => (cur === key ? null : cur));
        }, 1800);
      }
    });
  }, []);

  const hasImage = !!originalUrl;

  const leftPane = originalUrl ? (
    <img
      ref={imgElRef}
      src={originalUrl}
      alt="Uploaded image — click any pixel to pick its color"
      onClick={handlePick}
      className="block max-w-full max-h-[45vh] md:max-h-[72vh] cursor-crosshair shadow-2xl ring-1 ring-black/10 select-none"
      draggable={false}
    />
  ) : (
    <Pipette className="h-8 w-8 text-white/80" />
  );

  const rightPane = (
    <>
      {/* Current color */}
      <div>
        <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Current Color</label>
        {currentColor ? (
          <div className="rounded-lg border border-border/40 overflow-hidden">
            <div className="h-24 w-full" style={{ backgroundColor: currentColor.hex }} />
            <div className="p-3 space-y-1.5 bg-card">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">HEX</span>
                <span className="text-xs font-mono text-foreground tabular-nums">{currentColor.hex}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">RGB</span>
                <span className="text-xs font-mono text-foreground tabular-nums">rgb({currentColor.rgb})</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">HSL</span>
                <span className="text-xs font-mono text-foreground tabular-nums">hsl({currentColor.hsl})</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border-2 border-dashed border-border/40 p-6 text-center bg-muted/20">
            <Pipette className="h-6 w-6 text-muted-foreground/60 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">Click any pixel on the image to pick its color.</p>
          </div>
        )}
      </div>

      {/* Copy buttons */}
      {currentColor && (
        <div className="grid grid-cols-3 gap-2">
          <Button onClick={() => triggerCopy('hex', currentColor.hex)} variant="outline" className="h-10 text-[11px] font-semibold">
            {copiedKey === 'hex' ? <><Check className="h-3.5 w-3.5 mr-1" /> Copied</> : <><Copy className="h-3.5 w-3.5 mr-1" /> HEX</>}
          </Button>
          <Button onClick={() => triggerCopy('rgb', `rgb(${currentColor.rgb})`)} variant="outline" className="h-10 text-[11px] font-semibold">
            {copiedKey === 'rgb' ? <><Check className="h-3.5 w-3.5 mr-1" /> Copied</> : <><Copy className="h-3.5 w-3.5 mr-1" /> RGB</>}
          </Button>
          <Button onClick={() => triggerCopy('hsl', `hsl(${currentColor.hsl})`)} variant="outline" className="h-10 text-[11px] font-semibold">
            {copiedKey === 'hsl' ? <><Check className="h-3.5 w-3.5 mr-1" /> Copied</> : <><Copy className="h-3.5 w-3.5 mr-1" /> HSL</>}
          </Button>
        </div>
      )}

      {/* History */}
      <div className="border-t border-border/40 pt-4">
        <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
          Picked Colors History ({history.length}/{MAX_HISTORY})
        </label>
        {history.length === 0 ? (
          <p className="text-[11px] text-muted-foreground/70">No colors picked yet. Click on the image to start.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-80 overflow-y-auto overscroll-contain pr-1">
            {history.map((c, i) => (
              <div key={`${c.hex}-${i}`} className="rounded-md border border-border/40 overflow-hidden bg-card">
                <button
                  type="button"
                  onClick={() => setCurrentColor(c)}
                  className="block w-full h-10"
                  style={{ backgroundColor: c.hex }}
                  title={`Re-select ${c.hex}`}
                  aria-label={`Re-select ${c.hex}`}
                />
                <div className="flex items-center justify-between px-2 py-1.5 gap-1">
                  <span className="text-[10px] font-mono text-foreground truncate tabular-nums">{c.hex}</span>
                  <button
                    type="button"
                    onClick={() => triggerCopy(`hist-${i}`, c.hex)}
                    className="text-muted-foreground hover:text-foreground transition-colors shrink-0 p-0.5"
                    title={`Copy ${c.hex}`}
                    aria-label={`Copy ${c.hex}`}
                  >
                    {copiedKey === `hist-${i}` ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Hint */}
      <div className="rounded-lg bg-muted/30 border border-border/20 p-3">
        <p className="text-[11px] text-muted-foreground leading-relaxed flex items-start gap-2">
          <Pipette className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary" />
          <span>Tip: Hover over the image — the crosshair cursor helps you aim precisely. Click to capture that exact pixel&apos;s color. Click any history swatch to re-select it, or use its copy button.</span>
        </p>
      </div>
    </>
  );

  return (
    <ImageToolShell
      title="Image Color Picker"
      hasImage={hasImage}
      onReset={handleReset}
      fileInputRef={fileInputRef}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onFileInput={handleFileInput}
      accept="image/*"
      originalDims={originalDims}
      originalSize={originalFile?.size}
      fileName={originalFile?.name}
      seoTitle="Free Image Color Picker Online — Eyedropper From Image | QREndlessPro"
      seoDescription="Pick any color from an image with this free online eyedropper. Click any pixel to get HEX, RGB and HSL. Copy colors, keep a history of up to 12 picks. 100% browser-based."
      leftPane={leftPane}
      rightPane={rightPane}
      features={[
        { icon: Pipette, title: 'Pixel-Perfect Eyedropper', desc: 'Click any pixel on your image to capture its exact color. The image is drawn to an offscreen canvas at full natural resolution (capped at 8192px per side for mobile safety), and ctx.getImageData reads the exact RGBA at the pixel you clicked.' },
        { icon: Palette, title: 'HEX · RGB · HSL Output', desc: 'Every pick is shown in three formats: HEX (#RRGGBB, uppercase), RGB (r, g, b — 0-255 each), and HSL (h, s%, l% — hue 0-360, saturation and lightness 0-100). One-click copy any format.' },
        { icon: Star, title: '12-Color History', desc: 'Your last 12 picks are kept in a history list — deduped by HEX so you never get repeats, most-recent first. Click any swatch to re-select it, or use its per-swatch copy button.' },
        { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. All color picking happens in your browser using the Canvas API. No upload, no signup, no watermark. No download either — this is a picker, not an editor.' },
      ]}
      faqs={[
        { q: 'Is the color picker free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit. Pick as many colors as you want from as many images as you want.' },
        { q: 'How does the eyedropper work?', a: 'When you upload an image, it is drawn to an offscreen canvas at its full natural resolution (capped at 8192px per side for mobile safety). When you click a pixel on the displayed image, the click position is mapped back to the image\'s natural pixel coordinates by scaling with (naturalWidth / displayedWidth) and (naturalHeight / displayedHeight). The canvas coordinates are then derived proportionally, and ctx.getImageData(x, y, 1, 1).data returns the exact RGBA at that pixel.' },
        { q: 'What color formats do I get?', a: 'Three: HEX (#RRGGBB, uppercase, e.g. #FF8A00), RGB (e.g. rgb(255, 138, 0) — 0-255 per channel), and HSL (e.g. hsl(32, 100%, 50%) — hue 0-360, saturation and lightness 0-100). Each format has its own Copy button.' },
        { q: 'How does the copy button work?', a: 'It uses navigator.clipboard.writeText when available, with an execCommand("copy") fallback for older browsers or non-HTTPS contexts. After copying, the button shows a "Copied!" state for 1.8 seconds. The per-swatch copy buttons in the history list work the same way.' },
        { q: 'How is the click position calculated when the image is scaled?', a: 'The displayed image element\'s bounding rect is read with getBoundingClientRect. The click position relative to that rect is scaled by (naturalWidth / rect.width) and (naturalHeight / rect.height) to get the natural pixel coordinates. Because the <img> element preserves aspect ratio under max-w-full and max-h constraints (no explicit width/height attributes), the bounding rect maps directly to the displayed image area — no letterboxing to account for.' },
        { q: 'Does my image leave my device?', a: 'No. All processing happens in your browser using the HTML5 Canvas API. Your image is never uploaded to any server. There is also no download — this is a picker, not an editor. The only output is the color values you copy.' },
      ]}
    />
  );
}
