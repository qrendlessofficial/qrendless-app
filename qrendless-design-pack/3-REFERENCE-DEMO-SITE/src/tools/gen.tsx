import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  Btn,
  CopyBtn,
  Field,
  IcDl,
  IcRefresh,
  Panel,
  Stat,
  Toggle,
  copyText,
} from "../lib/core";
import { cn } from "../utils/cn";

/* ------------------------------------------------------------------ */
/* Password Generator                                                  */
/* ------------------------------------------------------------------ */

const SETS = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lower: "abcdefghijklmnopqrstuvwxyz",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.<>?/~",
};
const AMBIGUOUS = new Set("Il1O0o5S8B".split(""));

export function PasswordGenerator() {
  const [len, setLen] = useState(18);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [noAmb, setNoAmb] = useState(false);
  const [current, setCurrent] = useState("");
  const [history, setHistory] = useState<string[]>([]);

  const pool = useMemo(() => {
    let p = "";
    if (upper) p += SETS.upper;
    if (lower) p += SETS.lower;
    if (digits) p += SETS.digits;
    if (symbols) p += SETS.symbols;
    if (noAmb) p = [...p].filter((c) => !AMBIGUOUS.has(c)).join("");
    return p;
  }, [upper, lower, digits, symbols, noAmb]);

  const generate = useMemo(
    () => () => {
      if (!pool) return "";
      const buf = new Uint32Array(len);
      crypto.getRandomValues(buf);
      return [...buf].map((n) => pool[n % pool.length]).join("");
    },
    [pool, len]
  );

  useEffect(() => {
    const p = generate();
    setCurrent(p);
    setHistory((h) => (h[0] === p ? h : [p, ...h].slice(0, 5)));
  }, [generate]);

  const entropy = Math.round(len * Math.log2(Math.max(2, pool.length)));
  const strength =
    entropy >= 100 ? ["Fortress", "text-ok", 100] : entropy >= 70 ? ["Strong", "text-ok", 80] : entropy >= 45 ? ["Decent", "text-warn", 55] : ["Weak", "text-bad", 30];

  return (
    <div className="space-y-5">
      <Panel className="overflow-hidden">
        <div className="flex items-center gap-3 bg-ink px-4 py-5">
          <code className="min-w-0 flex-1 break-all font-mono text-lg font-medium tracking-wide text-paper sm:text-xl">
            {current || <span className="text-paper/40">select at least one character set</span>}
          </code>
          <button
            type="button"
            onClick={() => copyText(current)}
            className="shrink-0 cursor-pointer rounded-md border border-paper/30 p-2.5 text-paper transition hover:border-sig hover:bg-sig"
            title="Copy password"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-4.5 w-4.5">
              <rect x="9" y="9" width="11.5" height="11.5" rx="2.2" />
              <path d="M5.5 14.5h-1a1.5 1.5 0 0 1-1.5-1.5V5a2 2 0 0 1 2-2h8a1.5 1.5 0 0 1 1.5 1.5v1" />
            </svg>
          </button>
        </div>
        <div className="flex items-center gap-4 border-t border-line bg-paper px-4 py-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full border border-line bg-card">
            <div
              className={cn("h-full rounded-full transition-all duration-500", strength[1] === "text-ok" ? "bg-ok" : strength[1] === "text-warn" ? "bg-warn" : "bg-bad")}
              style={{ width: `${strength[2]}%` }}
            />
          </div>
          <span className={cn("font-mono text-[12px] font-bold", strength[1])}>
            {strength[0]} · {entropy} bits
          </span>
        </div>
      </Panel>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Panel className="space-y-4 p-4">
          <Field label="Length" hint={`${len} characters`}>
            <input
              type="range"
              min={6}
              max={64}
              value={len}
              onChange={(e) => setLen(Number(e.target.value))}
              className="w-full accent-sig"
            />
          </Field>
          <div className="grid grid-cols-2 gap-x-6">
            <Toggle on={upper} onChange={setUpper} label="Uppercase (A–Z)" />
            <Toggle on={lower} onChange={setLower} label="Lowercase (a–z)" />
            <Toggle on={digits} onChange={setDigits} label="Digits (0–9)" />
            <Toggle on={symbols} onChange={setSymbols} label="Symbols (!@#…)" />
            <Toggle on={noAmb} onChange={setNoAmb} label="Exclude ambiguous (Il1O0)" />
          </div>
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            <Btn variant="accent" onClick={() => {
              const p = generate();
              setCurrent(p);
              setHistory((h) => [p, ...h].slice(0, 5));
            }}>
              <IcRefresh className="h-4 w-4" />
              Regenerate
            </Btn>
            <CopyBtn text={current} label="Copy current" />
            <CopyBtn text={history.join("\n")} label="Copy history" />
          </div>
        </Panel>
        <div>
          <div className="lbl">Previous in this session</div>
          <div className="space-y-1.5">
            {history.slice(1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => copyText(p)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-md border border-line bg-card px-3 py-2 text-left transition hover:border-ink"
                title="Click to copy"
              >
                <code className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-ink2">{p}</code>
                <span className="font-mono text-[10px] uppercase text-mut">copy</span>
              </button>
            ))}
            {history.length <= 1 && <p className="font-mono text-[12px] text-mut">Old passwords stay on this page only — never stored.</p>}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Stat label="Pool size" value={`${pool.length} chars`} />
            <Stat label="Source" value="Web Crypto" accent />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* QR Code Generator                                                   */
/* ------------------------------------------------------------------ */

export function QrGenerator() {
  const [text, setText] = useState("https://qrendless.pro");
  const [size, setSize] = useState(512);
  const [ec, setEc] = useState<"L" | "M" | "Q" | "H">("M");
  const [dark, setDark] = useState("#191C23");
  const [light, setLight] = useState("#FBFAF5");
  const [margin, setMargin] = useState(2);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ok, setOk] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !text.trim()) return;
    QRCode.toCanvas(
      canvas,
      text,
      {
        width: size,
        margin,
        errorCorrectionLevel: ec,
        color: { dark, light },
      },
      (err) => setOk(!err)
    );
  }, [text, size, ec, dark, light, margin]);

  const dl = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "qrendless-qr.png";
    a.click();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
      <div className="space-y-4">
        <Field label="Content" hint={`${text.length} chars`}>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            placeholder="URL, text, WiFi string, vCard…"
            className="fld fld-mono resize-y"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Size (px)">
            <select value={size} onChange={(e) => setSize(Number(e.target.value))} className="fld font-mono">
              {[256, 384, 512, 768, 1024].map((s) => (
                <option key={s} value={s}>
                  {s} × {s}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Error correction">
            <select value={ec} onChange={(e) => setEc(e.target.value as typeof ec)} className="fld font-mono">
              <option value="L">L — ~7% recovery</option>
              <option value="M">M — ~15% recovery</option>
              <option value="Q">Q — ~25% recovery</option>
              <option value="H">H — ~30% (for logos)</option>
            </select>
          </Field>
          <Field label="Foreground">
            <div className="flex gap-2">
              <label className="relative h-10 w-12 shrink-0 cursor-pointer overflow-hidden rounded-md border border-line2">
                <input type="color" value={dark} onChange={(e) => setDark(e.target.value)} className="absolute -inset-2 h-16 w-20 cursor-pointer" />
              </label>
              <input value={dark} onChange={(e) => setDark(e.target.value)} className="fld flex-1 font-mono uppercase" spellCheck={false} />
            </div>
          </Field>
          <Field label="Background">
            <div className="flex gap-2">
              <label className="relative h-10 w-12 shrink-0 cursor-pointer overflow-hidden rounded-md border border-line2">
                <input type="color" value={light} onChange={(e) => setLight(e.target.value)} className="absolute -inset-2 h-16 w-20 cursor-pointer" />
              </label>
              <input value={light} onChange={(e) => setLight(e.target.value)} className="fld flex-1 font-mono uppercase" spellCheck={false} />
            </div>
          </Field>
        </div>
        <Field label="Quiet zone (modules)" hint={String(margin)}>
          <input type="range" min={0} max={8} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className="w-full accent-sig" />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Btn variant="accent" onClick={dl} disabled={!ok || !text.trim()}>
            <IcDl className="h-4 w-4" />
            Download PNG
          </Btn>
          <Btn
            variant="line"
            onClick={() => {
              const c = canvasRef.current;
              if (!c) return;
              c.toBlob((b) => b && copyText(URL.createObjectURL(b), "PNG object URL copied"));
            }}
          >
            Copy image URL
          </Btn>
        </div>
      </div>
      <Panel className="flex flex-col items-center justify-center gap-4 p-6">
        <div className="rounded-lg border border-line bg-card p-3 shadow-[4px_4px_0_0_rgba(25,28,35,0.12)]">
          <canvas ref={canvasRef} className="block h-auto max-w-full" style={{ width: 280, imageRendering: "pixelated" }} />
        </div>
        <p className={cn("font-mono text-[12px]", ok ? "text-mut" : "text-bad")}>
          {text.trim() ? (ok ? "Rendered locally with node-qrcode · scans instantly" : "Content too long for this EC level — shorten it or lower correction.") : "Type something to generate"}
        </p>
      </Panel>
    </div>
  );
}
