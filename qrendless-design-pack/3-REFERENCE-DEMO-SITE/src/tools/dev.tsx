import { useEffect, useMemo, useState } from "react";
import {
  Btn,
  CopyBtn,
  Field,
  IcCheck,
  IcRefresh,
  IcX,
  OutBox,
  Panel,
  Seg,
  Stat,
  Toggle,
  copyText,
  download,
  useNow,
} from "../lib/core";
import { cn } from "../utils/cn";

/* ------------------------------------------------------------------ */
/* JSON Formatter & Validator                                          */
/* ------------------------------------------------------------------ */

const SAMPLE_JSON = `{"tool":"qrendless","browser_only":true,"tools":22,"servers":0,"stack":["react","vite","tailwind"],"meta":{"launch":2026,"free":true}}`;

export function JsonFormatter() {
  const [input, setInput] = useState(SAMPLE_JSON);
  const [indent, setIndent] = useState<"2" | "4" | "tab" | "min">("2");

  const { out, err, line, col } = useMemo(() => {
    if (!input.trim()) return { out: "", err: "", line: 0, col: 0 };
    try {
      const obj = JSON.parse(input);
      const pad = indent === "tab" ? "\t" : indent === "min" ? undefined : Number(indent);
      return { out: JSON.stringify(obj, null, pad), err: "", line: 0, col: 0 };
    } catch (e) {
      const msg = (e as Error).message;
      const pos = /position (\d+)/i.exec(msg);
      let ln = 0;
      let cl = 0;
      if (pos) {
        const p = Number(pos[1]);
        const upto = input.slice(0, p).split("\n");
        ln = upto.length;
        cl = upto[upto.length - 1].length + 1;
      }
      return { out: "", err: msg, line: ln, col: cl };
    }
  }, [input, indent]);

  const valid = !err && input.trim().length > 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Seg
          options={[
            { v: "2", l: "2 spaces" },
            { v: "4", l: "4 spaces" },
            { v: "tab", l: "Tabs" },
            { v: "min", l: "Minify" },
          ]}
          value={indent}
          onChange={setIndent}
        />
        <div className="flex items-center gap-2">
          <Btn variant="line" className="px-2.5 py-1.5 font-mono text-[11.5px]" onClick={() => setInput(SAMPLE_JSON)}>
            Sample
          </Btn>
          <CopyBtn text={out} label="Copy" />
          <Btn
            variant="solid"
            className="px-2.5 py-1.5 font-mono text-[11.5px]"
            disabled={!out}
            onClick={() => download("formatted.json", out, "application/json")}
          >
            Download .json
          </Btn>
        </div>
      </div>

      <div
        className={cn(
          "flex items-center gap-2 rounded-md border px-3 py-2 font-mono text-[12.5px] font-medium",
          valid && "border-ok/40 bg-ok/10 text-ok",
          err && "border-bad/40 bg-bad/10 text-bad",
          !valid && !err && "border-line bg-paper text-mut"
        )}
      >
        {valid ? (
          <>
            <IcCheck className="h-4 w-4" /> Valid JSON · {out.length.toLocaleString()} chars
          </>
        ) : err ? (
          <>
            <IcX className="h-4 w-4" /> Invalid — {err}
            {line > 0 && <span className="opacity-70">(line {line}, col {col})</span>}
          </>
        ) : (
          "Paste JSON below to validate & format"
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Field label="Input">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={16}
            spellCheck={false}
            className="fld fld-mono resize-y"
            placeholder='{"paste":"your JSON here"}'
          />
        </Field>
        <Field label={`Output — ${indent === "min" ? "minified" : "formatted"}`}>
          <OutBox value={out} rows={16} />
        </Field>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Base64                                                              */
/* ------------------------------------------------------------------ */

const b64encode = (s: string): string => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
};

const b64decode = (s: string): string => {
  const bin = atob(s.replace(/\s/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
};

export function Base64Tool() {
  const [mode, setMode] = useState<"encode" | "decode">("encode");
  const [input, setInput] = useState("Hello from Qrendless — 100% browser based ✅");

  const { out, err } = useMemo(() => {
    if (!input) return { out: "", err: "" };
    try {
      return { out: mode === "encode" ? b64encode(input) : b64decode(input), err: "" };
    } catch {
      return { out: "", err: mode === "decode" ? "Not valid Base64 input." : "Could not encode." };
    }
  }, [input, mode]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Seg
          options={[
            { v: "encode", l: "Encode →" },
            { v: "decode", l: "← Decode" },
          ]}
          value={mode}
          onChange={setMode}
        />
        <div className="flex gap-2">
          <Btn variant="line" className="px-2.5 py-1.5 font-mono text-[11.5px]" onClick={() => setInput(out)}>
            Output → input
          </Btn>
          <CopyBtn text={out} label="Copy" />
        </div>
      </div>
      <Field label={mode === "encode" ? "Plain text" : "Base64 input"}>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={6}
          spellCheck={false}
          className="fld fld-mono resize-y"
        />
      </Field>
      {err ? (
        <p className="rounded-md border border-bad/40 bg-bad/10 px-3 py-2 font-mono text-[12.5px] text-bad">⚠ {err}</p>
      ) : (
        <Field label={mode === "encode" ? "Base64 output" : "Decoded text"} hint={`${out.length.toLocaleString()} chars`}>
          <OutBox value={out} rows={6} />
        </Field>
      )}
      <p className="font-mono text-[11.5px] text-mut">Unicode-safe · encode/decode happens instantly via TextEncoder — no servers involved.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* URL Encoder / Decoder                                               */
/* ------------------------------------------------------------------ */

export function UrlEncoder() {
  const [mode, setMode] = useState<"encode" | "decode">("encode");
  const [scope, setScope] = useState<"component" | "full">("component");
  const [input, setInput] = useState("https://example.com/search?q=hello world&lang=en#top");

  const { out, err } = useMemo(() => {
    if (!input) return { out: "", err: "" };
    try {
      if (mode === "encode") {
        if (scope === "component") return { out: encodeURIComponent(input), err: "" };
        const u = new URL(input);
        return { out: u.href, err: "" };
      }
      return { out: decodeURIComponent(input), err: "" };
    } catch (e) {
      return { out: "", err: (e as Error).message };
    }
  }, [input, mode, scope]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Seg
            options={[
              { v: "encode", l: "Encode →" },
              { v: "decode", l: "← Decode" },
            ]}
            value={mode}
            onChange={setMode}
          />
          {mode === "encode" && (
            <Seg
              options={[
                { v: "component", l: "Component" },
                { v: "full", l: "Normalize full URL" },
              ]}
              value={scope}
              onChange={setScope}
            />
          )}
        </div>
        <div className="flex gap-2">
          <Btn variant="line" className="px-2.5 py-1.5 font-mono text-[11.5px]" onClick={() => setInput(out)}>
            Output → input
          </Btn>
          <CopyBtn text={out} label="Copy" />
        </div>
      </div>
      <Field label={mode === "encode" ? "Raw text / URL" : "Encoded input"}>
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={4} spellCheck={false} className="fld fld-mono resize-y" />
      </Field>
      {err ? (
        <p className="rounded-md border border-bad/40 bg-bad/10 px-3 py-2 font-mono text-[12.5px] text-bad">⚠ {err}</p>
      ) : (
        <Field label="Result">
          <OutBox value={out} rows={4} />
        </Field>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* JWT Decoder                                                         */
/* ------------------------------------------------------------------ */

const SAMPLE_JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfNDIxIiwibmFtZSI6IlFyZW5kbGVzcyBVc2VyIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzY3MjI1NjAwLCJleHAiOjE4OTM0NTYwMDB9.cThIIoDvwdueQB468K5xDc5633seEFoqwxjF_xSJyQ";

export function JwtDecoder() {
  const [input, setInput] = useState("");
  const now = useNow(1000);

  const res = useMemo(() => {
    const t = input.trim();
    if (!t) return null;
    const parts = t.split(".");
    if (parts.length !== 3) return { error: `Expected 3 dot-separated parts, got ${parts.length}.` };
    try {
      const dec = (p: string) => JSON.parse(b64decode(p.replace(/-/g, "+").replace(/_/g, "/")));
      const header = dec(parts[0]);
      const payload = dec(parts[1]);
      return { header, payload, sig: parts[2] };
    } catch {
      return { error: "Header or payload is not valid Base64URL-encoded JSON." };
    }
  }, [input]);

  const claim = (k: string) => (res && "payload" in res ? (res.payload as Record<string, unknown>)[k] : undefined);
  const exp = claim("exp") as number | undefined;
  const expState =
    typeof exp === "number"
      ? exp * 1000 > now.getTime()
        ? "valid"
        : "expired"
      : "none";
  const pretty = (o: unknown) => JSON.stringify(o, null, 2);

  return (
    <div className="space-y-5">
      <Field label="Paste token" hint="header.payload.signature">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={4}
          spellCheck={false}
          placeholder="eyJhbGciOi…"
          className="fld fld-mono resize-y"
        />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <Btn variant="line" className="px-2.5 py-1.5 font-mono text-[11.5px]" onClick={() => setInput(SAMPLE_JWT)}>
          Load sample token
        </Btn>
        {res && !("error" in res) && (
          <span
            className={cn(
              "rounded-full border px-3 py-1 font-mono text-[11.5px] font-semibold",
              expState === "valid" && "border-ok/40 bg-ok/10 text-ok",
              expState === "expired" && "border-bad/40 bg-bad/10 text-bad",
              expState === "none" && "border-line bg-paper text-mut"
            )}
          >
            {expState === "valid" && `✓ Valid · expires ${new Date((exp as number) * 1000).toLocaleString()}`}
            {expState === "expired" && `✗ Expired ${new Date((exp as number) * 1000).toLocaleString()}`}
            {expState === "none" && "No expiry claim"}
          </span>
        )}
      </div>

      {res == null ? (
        <Panel className="p-8 text-center font-mono text-[13px] text-mut">Paste a JWT above — it's decoded locally, never sent anywhere.</Panel>
      ) : "error" in res ? (
        <p className="rounded-md border border-bad/40 bg-bad/10 px-3 py-2 font-mono text-[12.5px] text-bad">⚠ {res.error}</p>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-5">
            <Field label="Header">
              <OutBox value={pretty(res.header)} rows={5} />
            </Field>
            <Field label="Signature" hint="not verified — decoding only">
              <OutBox value={res.sig} rows={3} />
            </Field>
          </div>
          <Field label="Payload (claims)">
            <OutBox value={pretty(res.payload)} rows={12} />
          </Field>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* MD5 (RFC 1321)                                                      */
/* ------------------------------------------------------------------ */

export function md5(str: string): string {
  const K = new Uint32Array(64);
  const S = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0;
  const msg = new TextEncoder().encode(str);
  const bitLen = msg.length * 8;
  const padded = new Uint8Array((((msg.length + 8) >> 6) << 6) + 64);
  padded.set(msg);
  padded[msg.length] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 8, bitLen >>> 0, true);
  dv.setUint32(padded.length - 4, Math.floor(bitLen / 2 ** 32), true);
  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;
  const rotl = (x: number, c: number) => (x << c) | (x >>> (32 - c));
  for (let off = 0; off < padded.length; off += 64) {
    const M = new Uint32Array(16);
    for (let j = 0; j < 16; j++) M[j] = dv.getUint32(off + j * 4, true);
    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;
    for (let i = 0; i < 64; i++) {
      let F: number;
      let g: number;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }
      F = (F + A + K[i] + M[g]) >>> 0;
      A = D;
      D = C;
      C = B;
      B = (B + rotl(F, S[i])) >>> 0;
    }
    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }
  return [a0, b0, c0, d0]
    .map((x) =>
      Array.from(new Uint8Array(new Uint32Array([x]).buffer))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
    )
    .join("");
}

/* ------------------------------------------------------------------ */
/* Hash Generator                                                      */
/* ------------------------------------------------------------------ */

const ALGOS = ["MD5", "SHA-1", "SHA-256", "SHA-384", "SHA-512"] as const;

export function HashGenerator() {
  const [input, setInput] = useState("qrendless");
  const [upper, setUpper] = useState(false);
  const [hashes, setHashes] = useState<Record<string, string>>({});

  useEffect(() => {
    let dead = false;
    (async () => {
      const next: Record<string, string> = {};
      next["MD5"] = md5(input);
      const data = new TextEncoder().encode(input);
      for (const algo of ["SHA-1", "SHA-256", "SHA-384", "SHA-512"]) {
        const buf = await crypto.subtle.digest(algo, data);
        next[algo] = Array.from(new Uint8Array(buf))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
      }
      if (!dead) setHashes(next);
    })();
    return () => {
      dead = true;
    };
  }, [input]);

  return (
    <div className="space-y-5">
      <Field label="Input" hint={`${input.length.toLocaleString()} chars`}>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={4}
          spellCheck={false}
          className="fld fld-mono resize-y"
        />
      </Field>
      <div className="flex items-center justify-between gap-3">
        <Toggle on={upper} onChange={setUpper} label="UPPERCASE output" />
        <CopyBtn
          text={ALGOS.map((a) => `${a}: ${upper ? (hashes[a] || "").toUpperCase() : hashes[a] || ""}`).join("\n")}
          label="Copy all"
        />
      </div>
      <div className="space-y-2">
        {ALGOS.map((a) => (
          <div key={a} className="group flex items-center gap-3 rounded-md border border-line bg-card px-3 py-2.5 transition hover:border-ink">
            <span className="w-20 shrink-0 font-mono text-[11.5px] font-bold uppercase tracking-wide text-sig">{a}</span>
            <code className="min-w-0 flex-1 break-all font-mono text-[12px] leading-relaxed text-ink2">
              {upper ? (hashes[a] || "").toUpperCase() : hashes[a] || "…"}
            </code>
            <button
              type="button"
              onClick={() => copyText(upper ? (hashes[a] || "").toUpperCase() : hashes[a] || "")}
              className="shrink-0 cursor-pointer rounded border border-line2 bg-paper p-1.5 text-mut opacity-0 transition hover:border-ink hover:text-ink group-hover:opacity-100"
              aria-label={`Copy ${a}`}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-3.5 w-3.5">
                <rect x="9" y="9" width="11.5" height="11.5" rx="2.2" />
                <path d="M5.5 14.5h-1a1.5 1.5 0 0 1-1.5-1.5V5a2 2 0 0 1 2-2h8a1.5 1.5 0 0 1 1.5 1.5v1" />
              </svg>
            </button>
          </div>
        ))}
      </div>
      <p className="font-mono text-[11.5px] text-mut">MD5 is legacy (checksums only) — prefer SHA-256+ for anything security-related.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* UUID Generator                                                      */
/* ------------------------------------------------------------------ */

export function UuidGenerator() {
  const [count, setCount] = useState(5);
  const [upper, setUpper] = useState(false);
  const [hyphens, setHyphens] = useState(true);
  const [list, setList] = useState<string[]>([]);

  const gen = () => {
    const n = Math.min(100, Math.max(1, count));
    const out = Array.from({ length: n }, () => crypto.randomUUID());
    setList(out);
  };

  useEffect(gen, []); // eslint-disable-line react-hooks/exhaustive-deps

  const fmt = (u: string) => {
    let s = hyphens ? u : u.replace(/-/g, "");
    if (upper) s = s.toUpperCase();
    return s;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-5">
          <Field label="How many" hint="1–100">
            <input
              type="number"
              min={1}
              max={100}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="fld w-28 font-mono"
            />
          </Field>
          <div className="space-y-1 pb-1">
            <Toggle on={upper} onChange={setUpper} label="UPPERCASE" />
            <Toggle on={hyphens} onChange={setHyphens} label="Include hyphens" />
          </div>
        </div>
        <div className="flex gap-2">
          <CopyBtn text={list.map(fmt).join("\n")} label="Copy all" />
          <Btn variant="accent" onClick={gen}>
            <IcRefresh className="h-4 w-4" />
            Regenerate
          </Btn>
        </div>
      </div>
      <div className="space-y-1.5">
        {list.map((u, i) => (
          <button
            key={u}
            type="button"
            onClick={() => copyText(fmt(u))}
            className="group flex w-full cursor-pointer items-center gap-3 rounded-md border border-line bg-card px-3 py-2 text-left transition hover:border-ink"
            title="Click to copy"
          >
            <span className="w-8 shrink-0 font-mono text-[11px] text-mut">{String(i + 1).padStart(2, "0")}</span>
            <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-ink">{fmt(u)}</code>
            <span className="font-mono text-[10.5px] uppercase tracking-wide text-mut opacity-0 transition group-hover:opacity-100">
              copy
            </span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Version" value="v4" />
        <Stat label="Variant" value="RFC 4122" />
        <Stat label="Source" value="crypto" />
        <Stat label="Entropy" value="122 bits" accent />
      </div>
    </div>
  );
}
