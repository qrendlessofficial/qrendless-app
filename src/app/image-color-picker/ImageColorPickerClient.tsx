'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { setImageHandoff, useAdoptImageHandoff } from '@/lib/image-handoff';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Pipette, Copy, Check, Star, Shield, Palette, AlertTriangle } from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // True when a load attempt failed — keeps the workspace visible so the
  // inline error card is shown instead of silently returning to the dropzone.
  const [loadFailed, setLoadFailed] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgElRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const loadFile = useCallback((file: File) => {
    setErrorMsg(null);
    setLoadFailed(false);
    if (!file.type.startsWith('image/')) {
      setErrorMsg(`${file.name} is not a supported image file. Try JPG, PNG, or WebP.`);
      setLoadFailed(true);
      return;
    }
    if (file.size > 50 * 1024 * 1024) { // 50 MB cap
      setErrorMsg(`${file.name} is larger than 50 MB. Please choose a smaller file.`);
      setLoadFailed(true);
      return;
    }
    const url = URL.createObjectURL(file);
    setOriginalUrl(url);
    setOriginalFile(file);
    setImageHandoff(file);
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
        } else {
          setErrorMsg('This image could not be prepared for color picking. Try a different file.');
        }
      } catch {
        // tainted canvas / OOM — surface so picking being disabled is not silent
        setErrorMsg('This image could not be prepared for color picking. Try a different file.');
      }
    };
    img.onerror = () => {
      setOriginalUrl(null);
      setOriginalFile(null);
      setOriginalDims(null);
      canvasRef.current = null;
      setErrorMsg('Could not read this image file. It may be corrupt or in an unsupported format. Try JPG or PNG.');
      setLoadFailed(true);
    };
    img.src = url;
  }, []);
  // Dashboard carry-over: adopt the image the user brought from another
  // image tool (arrived via the sidebar rail — imgDash flag set).
  useAdoptImageHandoff(loadFile);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) loadFile(e.target.files[0]);
  }, [loadFile]);
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files?.[0]) loadFile(e.dataTransfer.files[0]);
  }, [loadFile]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  // Paste-from-clipboard handler (document-level) — the dropzone label and the
  // guide promise Ctrl/Cmd + V, so wire it for real (same pattern as the
  // rotator/flipper/cropper clients).
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (!e.clipboardData) return;
      const items = e.clipboardData.items;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            loadFile(file);
            break;
          }
        }
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [loadFile]);
  const handleReset = useCallback(() => {
    setOriginalUrl(null);
    setOriginalFile(null);
    setOriginalDims(null);
    setCurrentColor(null);
    setHistory([]);
    canvasRef.current = null;
    setErrorMsg(null);
    setLoadFailed(false);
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
      // tainted canvas / cross-origin — surface instead of a silent no-op
      setErrorMsg('Could not read the pixel color — the image data may be protected. Try another file.');
    }
  }, []);

  const triggerCopy = useCallback((key: string, text: string) => {
    copyText(text).then((ok) => {
      if (ok) {
        setCopiedKey(key);
        setTimeout(() => {
          setCopiedKey((cur) => (cur === key ? null : cur));
        }, 1800);
      } else {
        // Honest failure feedback (same pattern as the EXIF viewer's copy
        // button) — never leave a dead copy button silent.
        toast.error('Could not copy — your browser may block clipboard access.');
      }
    });
  }, []);

  const hasImage = !!originalUrl || loadFailed;

  const leftPane = loadFailed && !originalUrl && errorMsg ? (
    <div role="alert" className="max-w-sm rounded-2xl bg-black/30 border border-white/20 px-6 py-8 text-center">
      <AlertTriangle className="h-8 w-8 mx-auto mb-3 text-white/80" aria-hidden="true" />
      <p className="text-sm font-bold text-white leading-snug">{errorMsg}</p>
    </div>
  ) : originalUrl ? (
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
      {/* Inline error message (load / pick failures) */}
      {errorMsg && (
        <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-3">
          <p className="text-[11px] text-destructive leading-relaxed">{errorMsg}</p>
        </div>
      )}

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
      icon={Pipette}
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
      seoTitle="Image Color Picker"
      seoDescription="Pick colors from any image with the eyedropper. Get HEX, RGB, HSL codes. 12-color history with copy buttons. 100% browser-based, free, no signup."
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
      guideContent={<>
        <h3>What Is an Image Color Picker?</h3>
        <p>
          An <strong>image color picker</strong> is a tool that lets you click any pixel on an
          uploaded image and read out its exact color. Behind the scenes it works like the
          eyedropper tool in Photoshop — but inside your browser. You upload an image, click a
          pixel, and the tool returns the color in three formats: HEX, RGB, and HSL. Then you
          copy any format to your clipboard with one tap.
        </p>
        <p>
          Think of it as a digital paint-store scanner. You hold it up to any photo, logo, or
          screenshot, click the exact spot, and the tool hands you back a color code you can
          paste straight into Figma, CSS, Word, or a paint brand&apos;s color-match tool.
          Nothing is uploaded. Nothing is sent to a server. Every pick happens inside your
          browser using the HTML5 Canvas API.
        </p>

        <h3>Why Use Our Free Image Color Picker?</h3>
        <p>Here are five reasons people pick our tool:</p>
        <ul>
          <li>
            <strong>Pixel-perfect eyedropper.</strong> Click any pixel on your image to capture
            its exact color. The image is drawn to an offscreen canvas at its full natural
            resolution (capped at 8192 px per side for mobile safety), and
            <code>ctx.getImageData(x, y, 1, 1)</code> reads the exact RGBA at the pixel you
            clicked — not an averaged, blurred, or interpolated value.
          </li>
          <li>
            <strong>Three color formats.</strong> Every pick is shown as HEX (#RRGGBB,
            uppercase — perfect for CSS and HTML), RGB (r, g, b — 0–255 per channel), and HSL
            (h, s%, l% — hue 0–360, saturation and lightness 0–100). One-click copy any
            format with the copy button.
          </li>
          <li>
            <strong>12-color history.</strong> Your last 12 picks are kept in a history list,
            deduped by HEX so you never get repeats, most-recent first. Click any swatch to
            re-select it, or use the per-swatch copy button to copy that color again.
          </li>
          <li>
            <strong>100% browser-based.</strong> No software to install. No sign-up. No image is
            ever uploaded to a server. All color picking happens inside your browser using the
            Canvas API — perfect for client work, brand assets, or anything confidential.
          </li>
          <li>
            <strong>Free and unlimited.</strong> Pick as many colors as you want from as many
            images as you want. No watermark, no signup, no daily limit. The tool is free
            forever for everyone.
          </li>
        </ul>

        <h3>How the Eyedropper Works: A Simple Explanation</h3>
        <p>
          Behind the screen, the tool uses one core browser feature — the <strong>HTML5 Canvas
          API</strong>. When you upload an image and click a pixel, the tool does four things:
        </p>
        <p>
          First, when the image loads, it is drawn to an offscreen canvas at its full natural
          resolution (capped at 8192 px per side for mobile safety). Second, when you click a
          pixel on the displayed image, the click position is read from the displayed image&apos;s
          bounding rect with <code>getBoundingClientRect</code>. Third, the displayed position
          is scaled by <code>(naturalWidth / rect.width)</code> and
          <code>(naturalHeight / rect.height)</code> to get the natural pixel coordinates —
          because the <code>&lt;img&gt;</code> element preserves aspect ratio under max-w/max-h
          constraints, the bounding rect maps directly to the displayed image area, no
          letterboxing to account for. Fourth, <code>ctx.getImageData(x, y, 1, 1).data</code>
          returns the exact RGBA at that pixel.
        </p>
        <p>
          All of this happens inside your browser. The original image never leaves your device.
          That means your client logos, brand assets, or anything confidential stays completely
          private — perfect for matching brand colors, extracting palettes from product photos,
          or replicating colors you see on screen.
        </p>

        <h3>Step-by-Step: Using the Image Color Picker</h3>
        <p>Follow these four steps to pick a color from any image:</p>
        <ol>
          <li>
            <strong>Upload your image.</strong> Click the drop zone and pick a file, drag an
            image onto the zone, or paste a screenshot from your clipboard with Ctrl/Cmd + V.
            The image appears on the left pane with a crosshair cursor.
          </li>
          <li>
            <strong>Click any pixel.</strong> Hover over the image — the crosshair cursor helps
            you aim precisely. Click the exact pixel whose color you want. The picked color
            instantly appears in the right pane as a large swatch.
          </li>
          <li>
            <strong>Read HEX, RGB, HSL.</strong> The current color card shows all three formats
            side by side. HEX for CSS and HTML, RGB for graphic software, HSL for fine color
            tuning — every format you might need, ready to copy.
          </li>
          <li>
            <strong>Copy the format you need.</strong> Tap the HEX, RGB, or HSL copy button. The
            button shows a &quot;Copied!&quot; state for 1.8 seconds, then you can paste the color
            anywhere. Each pick is also saved in the 12-color history below.
          </li>
        </ol>

        <h3>Real-World Examples of Color Picking</h3>
        <p>Here are three real jobs where an image color picker saves hours:</p>
        <ul>
          <li>
            <strong>Matching a brand color from a logo.</strong> A new designer inherits a brand
            with no style guide. They drop the company logo into the tool, click the brand-blue
            wordmark, copy the HEX (#1E5AA8), and now have the exact brand color for every future
            mockup, slide deck, and email signature.
          </li>
          <li>
            <strong>Building a palette from a photo.</strong> A web designer finds a beautiful
            travel photo and wants to use its colors. They upload the photo, click 5 different
            pixels (sky, sand, foliage, water, shadow), and copy each HEX code. The 12-color
            history preserves all five — ready to paste into a Figma palette.
          </li>
          <li>
            <strong>Replicating a UI color from a screenshot.</strong> A developer sees a button
            color they like on a competitor&apos;s site. They screenshot it, paste into the tool,
            click the button, and copy the RGB value straight into their CSS variable. The match
            is pixel-exact because the picker reads the actual rendered pixel.
          </li>
        </ul>

        <h3>Who Uses an Image Color Picker? Industries and Roles</h3>
        <p>Lots of people need exact color codes from images. Here are five common groups:</p>
        <ul>
          <li>
            <strong>Web &amp; UI designers.</strong> Designers extract brand colors, button
            colors, and palette swatches from reference screenshots and inspiration images.
            Pasting HEX straight into Figma or CSS variables saves hours of guessing.
          </li>
          <li>
            <strong>Brand &amp; identity designers.</strong> Designers reverse-engineer brand
            colors from logos, packaging, and ads when no style guide is available. The picker
            gives them an exact starting point for new mockups that match the existing brand.
          </li>
          <li>
            <strong>Front-end developers.</strong> Developers grab exact colors from design
            comps and competitor screenshots. They paste RGB and HEX straight into CSS, theme
            tokens, or Tailwind config files with no guessing.
          </li>
          <li>
            <strong>Photographers &amp; retouchers.</strong> Photographers sample skin tones,
            sky colors, and shadow values from a reference photo so they can replicate the look
            in their own edits. HSL values are especially useful for color-grading sliders.
          </li>
          <li>
            <strong>Hobbyists &amp; DIY makers.</strong> Crafters match paint, fabric, or yarn
            colors to a photo. The HEX code can be matched at most paint brands or printed on a
            color card to take shopping.
          </li>
        </ul>

        <h3>Image Color Picker Glossary: Key Terms Explained</h3>
        <p>These six words show up a lot when people talk about picking colors. Here is what each one means:</p>
        <dl>
          <div>
            <dt><strong>HEX</strong></dt>
            <dd>A base-16 color code in the form #RRGGBB, where RR, GG, and BB are the red,
            green, and blue channels from 00 to FF (0 to 255). HEX is the standard format for CSS
            and HTML — <code>#FF8A00</code> is bright orange.</dd>
          </div>
          <div>
            <dt><strong>RGB</strong></dt>
            <dd>Red, Green, Blue — the three additive primary colors. Each channel ranges from
            0 to 255. <code>rgb(255, 138, 0)</code> is the same orange as the HEX above, just
            written as three numbers instead of one hex string.</dd>
          </div>
          <div>
            <dt><strong>HSL</strong></dt>
            <dd>Hue, Saturation, Lightness. Hue is a 0–360° angle around the color wheel (0 =
            red, 120 = green, 240 = blue). Saturation and Lightness are 0–100%. HSL is the most
            intuitive format for tweaking colors — change H to shift hue, S for intensity, L
            for brightness.</dd>
          </div>
          <div>
            <dt><strong>RGBA</strong></dt>
            <dd>RGB plus an Alpha (transparency) channel. The picker reads RGBA from the canvas
            but only shows RGB in the output — transparency is collapsed because most color
            codes (HEX, RGB, HSL in CSS) are for solid colors.</dd>
          </div>
          <div>
            <dt><strong>Canvas API</strong></dt>
            <dd>A built-in browser feature that lets JavaScript draw on a rectangle. We use it
            to render your image at full resolution and call <code>getImageData</code> to read
            the exact pixel color at the position you clicked.</dd>
          </div>
          <div>
            <dt><strong>Eyedropper</strong></dt>
            <dd>The classic tool name from Photoshop — you &quot;suck up&quot; a color from
            anywhere on the canvas. Our browser version does the same thing: click any pixel,
            get the exact color back. The cursor turns into a crosshair to help you aim.</dd>
          </div>
        </dl>

        <h3>Tips for Getting the Best Results</h3>
        <p>Follow these five tips and your picked colors will be exact and reproducible:</p>
        <ul>
          <li>
            <strong>Zoom in for precision.</strong> The crosshair cursor is precise, but a single
            pixel can still be ambiguous at low zoom. If your browser lets you zoom the page
            (Ctrl/Cmd +), the click position maps back to the exact natural pixel — so zoom in
            for hairline or single-pixel picks.
          </li>
          <li>
            <strong>Pick from the original, not a re-encoded copy.</strong> Some platforms
            re-encode images (Instagram, Slack) and shift colors slightly. Pick from the
            original file or screenshot for the truest colors. Screenshots preserve exact
            pixel colors.
          </li>
          <li>
            <strong>Use HSL when matching by eye.</strong> HEX and RGB are precise but not
            intuitive. HSL lets you say &quot;I want this hue, less saturated, slightly
            darker&quot; — copy the HSL, tweak the values, paste into your CSS, and the result
            matches what you described.
          </li>
          <li>
            <strong>Build a palette from history.</strong> Click 5–10 colors across your image.
            They are all saved in the 12-color history — copy them all into a Figma swatch
            group or CSS variables for an instant palette from any reference image.
          </li>
          <li>
            <strong>Stay within the 50 MB upload limit.</strong> The tool accepts images up to
            50 MB and caps the offscreen canvas to 8192 px per side for mobile safety. Most
            photos are well under both limits, but very large TIFFs or stitched panoramas may
            be downsampled before picking.
          </li>
        </ul>

        <h3>Common Mistakes to Avoid</h3>
        <p>These four mistakes cause most color-picking problems:</p>
        <ul>
          <li>
            <strong>Picking from a re-encoded copy.</strong> JPEG re-encoding, screenshot
            scaling, and color-managed display all shift colors by 1–2 RGB values. For
            brand-critical picks, use the original file or a lossless PNG screenshot.
          </li>
          <li>
            <strong>Assuming HEX matches across screens.</strong> The same HEX looks different
            on different screens due to color profiles, brightness, and panel type. A picked
            color is exact for the pixel — but the rendered result depends on the display.
          </li>
          <li>
            <strong>Forgetting to copy before picking again.</strong> Each new pick moves the
            old pick into history. If you need to copy the current color, do it before clicking
            another pixel — the previous pick is still in history but no longer the
            &quot;current&quot; color card.
          </li>
          <li>
            <strong>Picking from a downscaled preview.</strong> The displayed image is scaled by
            CSS, but the picker reads from the full-resolution offscreen canvas — so the result
            is exact regardless of preview size. Just make sure you actually clicked on the
            image, not the empty padding around it.
          </li>
        </ul>

        <h3>Image Color Picker vs Other Color Tools</h3>
        <p>
          A <strong>native OS color picker</strong> like macOS DigitalColor Meter or Windows
          PowerToys Color Picker reads any pixel on your screen — including PDFs, videos, and
          other apps. The trade-off is software to install and limited output formats. Our
          browser tool reads any pixel from any uploaded image with no install, three output
          formats (HEX, RGB, HSL), and a 12-color history.
        </p>
        <p>
          A <strong>Photoshop eyedropper</strong> reads from any open document with sample size
          averaging and color-profile awareness. The trade-off is a paid Creative Cloud
          subscription and a heavy install. Our tool reads the exact single pixel — no
          averaging, no profile conversion — and is free with no signup. Use Photoshop when
          you need profile-aware sampling or sample averaging; use our tool when you want a
          fast, free, exact pixel read with HEX, RGB, and HSL outputs.
        </p>

        <h3>Ready to Pick Colors From Your Image?</h3>
        <p>
          You now know what an image color picker is, how the Canvas API reads exact pixels
          inside your browser, who uses it, and what mistakes to avoid. The next step is to
          try it yourself. Open the tool above, drop your image onto the upload zone, hover
          with the crosshair cursor, and click any pixel. The HEX, RGB, and HSL codes appear
          instantly — tap any copy button to put them on your clipboard. Free, private, and
          100% inside your browser.
        </p>
        <p>
          <a href="#tool">Jump back to the image color picker above ↑</a>
        </p>
      </>}
      demoImage={
        <ToolDemoImage
          src="/images/image-tools/image-color-picker.webp"
          alt="Free online image color picker illustration showing an eyedropper picking a color from a photo with palette swatches"
          ariaLabel="image-color-picker illustration"
          eager={false}
        />
      }
    />
  );
}
