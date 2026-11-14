import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { Btn, Field, IcDl, IcImg, Panel, Stat, copyText, fmtBytes } from "../lib/core";
import { cn } from "../utils/cn";

/* ------------------------------------------------------------------ */
/* Shared dropzone                                                     */
/* ------------------------------------------------------------------ */

type LoadedImage = {
  file: File;
  url: string;
  width: number;
  height: number;
  bitmap: ImageBitmap;
};

function Dropzone({ onImage, hint }: { onImage: (img: LoadedImage) => void; hint: string }) {
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    const bitmap = await createImageBitmap(file);
    onImage({ file, url, width: bitmap.width, height: bitmap.height, bitmap });
  }, [onImage]);

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) void load(f);
  };

  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith("image/"));
      const f = item?.getAsFile();
      if (f) void load(f);
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [load]);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      onClick={() => inputRef.current?.click()}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed px-6 py-12 text-center transition",
        over ? "border-sig bg-sig/10" : "border-line2 bg-card hover:border-ink"
      )}
    >
      <div className={cn("tile h-14 w-14 rounded-lg", over && "border-sig bg-sig text-paper")}>
        <IcImg className="h-7 w-7" />
      </div>
      <div>
        <p className="font-display text-lg font-bold">Drop an image, click to browse, or paste</p>
        <p className="mt-1 font-mono text-[12px] text-mut">{hint} · processed locally, never uploaded</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void load(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function SourceCard({ img, onClear }: { img: LoadedImage; onClear: () => void }) {
  return (
    <div className="flex items-center gap-4 rounded-lg border border-line bg-card p-3">
      <img src={img.url} alt="source preview" className="h-16 w-16 rounded-md border border-line object-cover" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-semibold">{img.file.name}</p>
        <p className="font-mono text-[12px] text-mut">
          {img.width}×{img.height}px · {img.file.type || "image"} · {fmtBytes(img.file.size)}
        </p>
      </div>
      <Btn variant="ghost" onClick={onClear}>
        Change
      </Btn>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Image Converter                                                     */
/* ------------------------------------------------------------------ */

const FORMATS = [
  { v: "image/png", l: "PNG", q: false },
  { v: "image/jpeg", l: "JPEG", q: true },
  { v: "image/webp", l: "WebP", q: true },
] as const;

export function ImageConverter() {
  const [img, setImg] = useState<LoadedImage | null>(null);
  const [format, setFormat] = useState<(typeof FORMATS)[number]["v"]>("image/webp");
  const [quality, setQuality] = useState(0.9);
  const [out, setOut] = useState<{ url: string; size: number } | null>(null);

  useEffect(() => {
    if (!img) {
      setOut(null);
      return;
    }
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d")!;
    if (format === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.drawImage(img.bitmap, 0, 0);
    const q = FORMATS.find((f) => f.v === format)!.q ? quality : undefined;
    c.toBlob(
      (blob) => {
        if (!blob) return;
        setOut((prev) => {
          if (prev) URL.revokeObjectURL(prev.url);
          return { url: URL.createObjectURL(blob), size: blob.size };
        });
      },
      format,
      q
    );
  }, [img, format, quality]);

  const needsQ = FORMATS.find((f) => f.v === format)!.q;
  const saved = img && out ? ((img.file.size - out.size) / img.file.size) * 100 : 0;
  const ext = format.split("/")[1];

  return (
    <div className="space-y-5">
      {!img ? (
        <Dropzone onImage={setImg} hint="PNG · JPEG · WebP · GIF · BMP" />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
          <div className="space-y-4">
            <SourceCard img={img} onClear={() => setImg(null)} />
            <Field label="Output format">
              <div className="flex gap-2">
                {FORMATS.map((f) => (
                  <button
                    key={f.v}
                    type="button"
                    onClick={() => setFormat(f.v)}
                    className={cn(
                      "flex-1 cursor-pointer rounded-md border px-3 py-2.5 font-mono text-[13px] font-bold transition",
                      format === f.v
                        ? "border-ink bg-ink text-paper shadow-[2px_2px_0_0_var(--color-sig)]"
                        : "border-line2 bg-card text-ink2 hover:border-ink hover:text-ink"
                    )}
                  >
                    {f.l}
                  </button>
                ))}
              </div>
            </Field>
            {needsQ && (
              <Field label="Quality" hint={`${Math.round(quality * 100)}%`}>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-full accent-sig"
                />
              </Field>
            )}
            {out && (
              <div className="grid grid-cols-2 gap-2.5">
                <Stat label="Output size" value={fmtBytes(out.size)} accent />
                <Stat label="vs. original" value={`${saved >= 0 ? "−" : "+"}${Math.abs(saved).toFixed(1)}%`} />
              </div>
            )}
          </div>
          <Panel className="flex flex-col items-center justify-center gap-4 p-4">
            {out ? (
              <>
                <img src={out.url} alt="converted preview" className="max-h-72 w-auto rounded-md border border-line object-contain" />
                <div className="flex flex-wrap justify-center gap-2">
                  <Btn
                    variant="accent"
                    onClick={() => {
                      const name = img.file.name.replace(/\.[^.]+$/, "") + "." + (ext === "jpeg" ? "jpg" : ext);
                      const a = document.createElement("a");
                      a.href = out.url;
                      a.download = name;
                      a.click();
                    }}
                  >
                    <IcDl className="h-4 w-4" />
                    Download {ext.toUpperCase()}
                  </Btn>
                  <Btn variant="line" onClick={() => copyText(out.url, "Object URL copied")}>
                    Copy URL
                  </Btn>
                </div>
              </>
            ) : (
              <p className="p-8 font-mono text-[12.5px] text-mut">Converting…</p>
            )}
          </Panel>
        </div>
      )}
      <p className="font-mono text-[11.5px] text-mut">
        Tip: paste straight from your clipboard (Ctrl/⌘+V). Conversion uses the canvas API — your image never leaves this tab.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Image Compressor & Resizer                                          */
/* ------------------------------------------------------------------ */

export function ImageCompressor() {
  const [img, setImg] = useState<LoadedImage | null>(null);
  const [maxW, setMaxW] = useState(1920);
  const [quality, setQuality] = useState(0.78);
  const [format, setFormat] = useState<"image/webp" | "image/jpeg">("image/webp");
  const [out, setOut] = useState<{ url: string; size: number; w: number; h: number } | null>(null);

  useEffect(() => {
    if (!img) {
      setOut(null);
      return;
    }
    const scale = maxW > 0 && img.width > maxW ? maxW / img.width : 1;
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    if (format === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(img.bitmap, 0, 0, w, h);
    c.toBlob(
      (blob) => {
        if (!blob) return;
        setOut((prev) => {
          if (prev) URL.revokeObjectURL(prev.url);
          return { url: URL.createObjectURL(blob), size: blob.size, w, h };
        });
      },
      format,
      quality
    );
  }, [img, maxW, quality, format]);

  const pct = img && out ? Math.max(0, (out.size / img.file.size) * 100) : 100;

  return (
    <div className="space-y-5">
      {!img ? (
        <Dropzone onImage={setImg} hint="Best with large photos — shrink dimensions & file size" />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
          <div className="space-y-4">
            <SourceCard img={img} onClear={() => setImg(null)} />
            <Field label="Max width (px)" hint="0 = keep original">
              <input
                type="number"
                min={0}
                step={80}
                value={maxW}
                onChange={(e) => setMaxW(Number(e.target.value))}
                className="fld font-mono"
              />
            </Field>
            <Field label="Output format">
              <div className="flex gap-2">
                {(["image/webp", "image/jpeg"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormat(f)}
                    className={cn(
                      "flex-1 cursor-pointer rounded-md border px-3 py-2 font-mono text-[13px] font-bold transition",
                      format === f
                        ? "border-ink bg-ink text-paper shadow-[2px_2px_0_0_var(--color-sig)]"
                        : "border-line2 bg-card text-ink2 hover:border-ink"
                    )}
                  >
                    {f.split("/")[1].toUpperCase()}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Quality" hint={`${Math.round(quality * 100)}%`}>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.02}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-sig"
              />
            </Field>
          </div>
          <Panel className="flex flex-col justify-center gap-4 p-4">
            {out ? (
              <>
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <div className="lbl">Result</div>
                    <p className="font-mono text-[13px] text-ink2">
                      {out.w}×{out.h}px · <b className="text-sig">{fmtBytes(out.size)}</b>
                    </p>
                  </div>
                  <p className="font-mono text-[12px] text-mut">
                    was {fmtBytes(img.file.size)} · saved <b className="text-ok">{Math.max(0, 100 - pct).toFixed(0)}%</b>
                  </p>
                </div>
                <div className="h-3 overflow-hidden rounded-full border border-line bg-paper">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-ok to-sig transition-all duration-500"
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
                <img src={out.url} alt="compressed preview" className="max-h-64 w-auto self-center rounded-md border border-line object-contain" />
                <Btn
                  variant="accent"
                  className="self-center"
                  onClick={() => {
                    const a = document.createElement("a");
                    a.href = out.url;
                    a.download = img.file.name.replace(/\.[^.]+$/, "") + "-compressed." + (format === "image/jpeg" ? "jpg" : "webp");
                    a.click();
                  }}
                >
                  <IcDl className="h-4 w-4" />
                  Download compressed
                </Btn>
              </>
            ) : (
              <p className="p-8 text-center font-mono text-[12.5px] text-mut">Crunching pixels…</p>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
