import { useMemo, useState } from "react";
import {
  Btn,
  CopyBtn,
  Field,
  OutBox,
  Panel,
  Seg,
  Stat,
  Toggle,
} from "../lib/core";
import { cn } from "../utils/cn";

/* ------------------------------------------------------------------ */
/* Word & Character Counter                                            */
/* ------------------------------------------------------------------ */

export function WordCounter() {
  const [text, setText] = useState(
    "Paste or type your text here. Every stat updates instantly — nothing leaves your browser."
  );

  const s = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = [...text].length;
    const noSpaces = [...text.replace(/\s/g, "")].length;
    const sentences = trimmed ? (trimmed.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g) || []).length : 0;
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n+/).filter((p) => p.trim()).length : 0;
    const lines = text ? text.split("\n").length : 0;
    const freq = new Map<string, number>();
    for (const w of trimmed.toLowerCase().match(/[a-zà-ÿ'’-]{3,}/gi) || []) {
      freq.set(w, (freq.get(w) || 0) + 1);
    }
    const top = [...freq.entries()]
      .filter(([w]) => !["the", "and", "for", "with", "that", "this", "from", "your"].includes(w))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    return { words, chars, noSpaces, sentences, paragraphs, lines, top };
  }, [text]);

  const readMin = Math.ceil(s.words / 200) || 0;
  const speakMin = Math.ceil(s.words / 130) || 0;

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <Field label="Your text" hint="updates live">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={16}
          placeholder="Start typing or paste your text…"
          className="fld resize-y text-[15px] leading-relaxed"
          autoFocus
        />
      </Field>
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
          <Stat label="Words" value={s.words.toLocaleString()} accent />
          <Stat label="Characters" value={s.chars.toLocaleString()} />
          <Stat label="No spaces" value={s.noSpaces.toLocaleString()} />
          <Stat label="Sentences" value={s.sentences.toLocaleString()} />
          <Stat label="Paragraphs" value={s.paragraphs.toLocaleString()} />
          <Stat label="Lines" value={s.lines.toLocaleString()} />
        </div>
        <Panel className="p-4">
          <div className="lbl">Reading time</div>
          <p className="font-mono text-[13.5px] text-ink2">
            ≈ <b className="text-ink">{readMin} min</b> reading · <b className="text-ink">{speakMin} min</b> speaking
          </p>
          <div className="lbl mt-4">Top keywords</div>
          {s.top.length ? (
            <div className="flex flex-wrap gap-1.5">
              {s.top.map(([w, n]) => (
                <span key={w} className="rounded-full border border-line bg-paper px-2.5 py-1 font-mono text-[11.5px] text-ink2">
                  {w} <b className="text-sig">×{n}</b>
                </span>
              ))}
            </div>
          ) : (
            <p className="font-mono text-[12px] text-mut">—</p>
          )}
        </Panel>
        <div className="flex gap-2">
          <CopyBtn text={text} label="Copy text" />
          <Btn variant="ghost" onClick={() => setText("")}>
            Clear
          </Btn>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Case Converter                                                      */
/* ------------------------------------------------------------------ */

const splitWords = (s: string): string[] =>
  s
    .replace(/([a-zà-ÿ0-9])([A-ZÀ-Ý])/g, "$1 $2")
    .split(/[^A-Za-z0-9À-ÿ]+/)
    .filter(Boolean);

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

const CASES: { name: string; fn: (s: string) => string }[] = [
  { name: "Sentence case", fn: (s) => s.toLowerCase().replace(/(^\s*[a-zà-ÿ]|[.!?]\s+[a-zà-ÿ])/g, (m) => m.toUpperCase()) },
  { name: "lower case", fn: (s) => s.toLowerCase() },
  { name: "UPPER CASE", fn: (s) => s.toUpperCase() },
  { name: "Title Case", fn: (s) => s.replace(/\w\S*/g, (w) => cap(w)) },
  { name: "camelCase", fn: (s) => splitWords(s).map((w, i) => (i ? cap(w) : w.toLowerCase())).join("") },
  { name: "PascalCase", fn: (s) => splitWords(s).map(cap).join("") },
  { name: "snake_case", fn: (s) => splitWords(s).map((w) => w.toLowerCase()).join("_") },
  { name: "kebab-case", fn: (s) => splitWords(s).map((w) => w.toLowerCase()).join("-") },
  { name: "CONSTANT_CASE", fn: (s) => splitWords(s).map((w) => w.toUpperCase()).join("_") },
  { name: "aLtErNaTiNg", fn: (s) => [...s].map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join("") },
  { name: "Inverse Case", fn: (s) => [...s].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join("") },
  { name: "dot.case", fn: (s) => splitWords(s).map((w) => w.toLowerCase()).join(".") },
];

export function CaseConverter() {
  const [input, setInput] = useState("the quick brown Fox jumps over the lazy dog");
  const [active, setActive] = useState("UPPER CASE");
  const fn = CASES.find((c) => c.name === active)!.fn;
  const out = useMemo(() => fn(input), [input, fn]);

  return (
    <div className="space-y-5">
      <Field label="Input">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={4}
          className="fld resize-y text-[15px]"
          autoFocus
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        {CASES.map((c) => (
          <button
            key={c.name}
            type="button"
            onClick={() => setActive(c.name)}
            className={cn(
              "cursor-pointer rounded-md border px-3 py-1.5 font-mono text-[12.5px] font-medium transition",
              active === c.name
                ? "border-ink bg-ink text-paper shadow-[2px_2px_0_0_var(--color-sig)]"
                : "border-line2 bg-card text-ink2 hover:border-ink hover:text-ink"
            )}
          >
            {c.name}
          </button>
        ))}
      </div>
      <Field label={`Output — ${active}`}>
        <OutBox value={out} rows={4} />
      </Field>
      <div className="flex gap-2">
        <CopyBtn text={out} label="Copy output" />
        <Btn
          variant="ghost"
          onClick={() => {
            setInput(out);
          }}
        >
          Use as input
        </Btn>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Text Diff                                                           */
/* ------------------------------------------------------------------ */

type DiffRow = { t: "same" | "add" | "del"; text: string };

function diffLines(a: string, b: string): DiffRow[] | null {
  const A = a.split("\n");
  const B = b.split("\n");
  if (A.length * B.length > 900_000) return null;
  const n = A.length;
  const m = B.length;
  const dp: Int32Array[] = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: DiffRow[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) {
      out.push({ t: "same", text: A[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ t: "del", text: A[i] });
      i++;
    } else {
      out.push({ t: "add", text: B[j] });
      j++;
    }
  }
  while (i < n) out.push({ t: "del", text: A[i++] });
  while (j < m) out.push({ t: "add", text: B[j++] });
  return out;
}

export function TextDiff() {
  const [a, setA] = useState("The quick brown fox\njumps over\nthe lazy dog");
  const [b, setB] = useState("The quick red fox\njumps over\nthe very lazy dog\nand naps");

  const res = useMemo(() => diffLines(a, b), [a, b]);
  const added = res ? res.filter((r) => r.t === "add").length : 0;
  const removed = res ? res.filter((r) => r.t === "del").length : 0;

  return (
    <div className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Original (A)">
          <textarea value={a} onChange={(e) => setA(e.target.value)} rows={9} className="fld fld-mono resize-y" spellCheck={false} />
        </Field>
        <Field label="Changed (B)">
          <textarea value={b} onChange={(e) => setB(e.target.value)} rows={9} className="fld fld-mono resize-y" spellCheck={false} />
        </Field>
      </div>
      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper px-4 py-2.5">
          <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.12em] text-ink2">Line-by-line diff</span>
          {res ? (
            <span className="font-mono text-[12px]">
              <b className="text-ok">+{added}</b> added · <b className="text-bad">−{removed}</b> removed
            </span>
          ) : null}
        </div>
        {res ? (
          <div className="max-h-[420px] overflow-auto p-2 font-mono text-[12.5px] leading-6">
            {res.every((r) => r.t === "same") ? (
              <p className="px-3 py-2 text-mut">No differences — the texts are identical.</p>
            ) : (
              res.map((r, k) => (
                <div
                  key={k}
                  className={cn(
                    "flex gap-3 whitespace-pre-wrap rounded px-3",
                    r.t === "add" && "bg-ok/10 text-ok",
                    r.t === "del" && "bg-bad/10 text-bad line-through decoration-bad/40",
                    r.t === "same" && "text-ink2"
                  )}
                >
                  <span className="w-3 shrink-0 select-none font-semibold">{r.t === "add" ? "+" : r.t === "del" ? "−" : " "}</span>
                  <span className="min-w-0">{r.text || "\u00A0"}</span>
                </div>
              ))
            )}
          </div>
        ) : (
          <p className="px-4 py-6 text-center font-mono text-[12.5px] text-warn">
            Texts too large for line diff — try shorter inputs (under ~900 lines each).
          </p>
        )}
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Text Cleaner                                                        */
/* ------------------------------------------------------------------ */

export function TextCleaner() {
  const [input, setInput] = useState(
    "  banana\napple\n\nbanana\n  cherry  \napple\ndate\n\n\nelderberry  "
  );
  const [trimLines, setTrimLines] = useState(true);
  const [emptyLines, setEmptyLines] = useState(true);
  const [dedupe, setDedupe] = useState(true);
  const [collapse, setCollapse] = useState(false);
  const [numbering, setNumbering] = useState(false);
  const [sort, setSort] = useState<"none" | "asc" | "desc">("none");

  const out = useMemo(() => {
    let lines = input.split("\n");
    if (trimLines) lines = lines.map((l) => l.trim());
    if (collapse) lines = lines.map((l) => l.replace(/[ \t]+/g, " "));
    if (emptyLines) lines = lines.filter((l) => l.length > 0);
    if (dedupe) lines = [...new Set(lines)];
    if (sort === "asc") lines = [...lines].sort((x, y) => x.localeCompare(y));
    if (sort === "desc") lines = [...lines].sort((x, y) => y.localeCompare(x));
    if (numbering) lines = lines.map((l, i) => `${i + 1}. ${l}`);
    return lines.join("\n");
  }, [input, trimLines, emptyLines, dedupe, collapse, numbering, sort]);

  const before = input.split("\n").length;
  const after = out ? out.split("\n").length : 0;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
      <div className="space-y-5">
        <Field label="Input">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={12}
            className="fld fld-mono resize-y"
            spellCheck={false}
          />
        </Field>
      </div>
      <div className="space-y-5">
        <Panel className="grid gap-x-6 gap-y-1 p-4 sm:grid-cols-2">
          <Toggle on={trimLines} onChange={setTrimLines} label="Trim each line" />
          <Toggle on={emptyLines} onChange={setEmptyLines} label="Remove empty lines" />
          <Toggle on={dedupe} onChange={setDedupe} label="Remove duplicates" />
          <Toggle on={collapse} onChange={setCollapse} label="Collapse whitespace" />
          <Toggle on={numbering} onChange={setNumbering} label="Number lines" />
          <div className="flex items-center gap-2 py-1">
            <Seg
              options={[
                { v: "none", l: "No sort" },
                { v: "asc", l: "A→Z" },
                { v: "desc", l: "Z→A" },
              ]}
              value={sort}
              onChange={setSort}
            />
          </div>
        </Panel>
        <Field label="Output" hint={`${before} → ${after} lines`}>
          <OutBox value={out} rows={12} />
        </Field>
        <div className="flex gap-2">
          <CopyBtn text={out} label="Copy output" />
          <Btn variant="ghost" onClick={() => setInput(out)}>
            Use as input
          </Btn>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Find & Replace                                                      */
/* ------------------------------------------------------------------ */

export function FindReplace() {
  const [input, setInput] = useState("Hello world, hello Qrendless. HELLO again!");
  const [find, setFind] = useState("hello");
  const [replace, setReplace] = useState("hi");
  const [isRegex, setIsRegex] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(true);

  const { out, count, err } = useMemo(() => {
    if (!find) return { out: input, count: 0, err: "" };
    try {
      const src = isRegex ? find : find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(src, ignoreCase ? "gi" : "g");
      const matches = input.match(re);
      return { out: input.replace(re, replace), count: matches?.length ?? 0, err: "" };
    } catch (e) {
      return { out: input, count: 0, err: (e as Error).message };
    }
  }, [input, find, replace, isRegex, ignoreCase]);

  return (
    <div className="space-y-5">
      <Field label="Input text">
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={6} className="fld resize-y text-[15px]" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Find">
          <input value={find} onChange={(e) => setFind(e.target.value)} className="fld fld-mono" spellCheck={false} />
        </Field>
        <Field label="Replace with">
          <input value={replace} onChange={(e) => setReplace(e.target.value)} className="fld fld-mono" spellCheck={false} />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <Toggle on={isRegex} onChange={setIsRegex} label="Regular expression" />
        <Toggle on={ignoreCase} onChange={setIgnoreCase} label="Ignore case" />
        <span
          className={cn(
            "font-mono text-[12.5px] font-semibold",
            err ? "text-bad" : count ? "text-ok" : "text-mut"
          )}
        >
          {err ? `⚠ ${err}` : `${count} match${count === 1 ? "" : "es"} replaced`}
        </span>
      </div>
      <Field label="Result">
        <OutBox value={out} rows={6} />
      </Field>
      <CopyBtn text={out} label="Copy result" />
    </div>
  );
}
