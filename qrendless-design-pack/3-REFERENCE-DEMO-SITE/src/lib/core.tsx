import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { cn } from "../utils/cn";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type Icon = ComponentType<{ className?: string }>;

export type ToolMeta = {
  id: string;
  name: string;
  tag: string;
  cat: string;
  kw: string;
  icon: Icon;
  el: ComponentType;
  daily?: boolean;
};

/* ------------------------------------------------------------------ */
/* Routing                                                             */
/* ------------------------------------------------------------------ */

export function useHash(): string {
  const [h, setH] = useState(() => window.location.hash);
  useEffect(() => {
    const f = () => setH(window.location.hash);
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return h.replace(/^#/, "") || "/";
}

export const nav = (to: string) => {
  window.location.hash = to;
};

/* ------------------------------------------------------------------ */
/* Persistent stores (favourites + recents)                            */
/* ------------------------------------------------------------------ */

const readLS = (k: string, fb: string) => {
  try {
    return localStorage.getItem(k) ?? fb;
  } catch {
    return fb;
  }
};
const writeLS = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private mode */
  }
};

export const favs = {
  get: (): string[] => JSON.parse(readLS("q.favs", "[]")) as string[],
  has: (id: string) => favs.get().includes(id),
  toggle: (id: string): boolean => {
    const cur = favs.get();
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur];
    writeLS("q.favs", JSON.stringify(next));
    window.dispatchEvent(new Event("qstore"));
    return next.includes(id);
  },
};

export const recents = {
  get: (): string[] => JSON.parse(readLS("q.rec", "[]")) as string[],
  push: (id: string) => {
    const next = [id, ...recents.get().filter((x) => x !== id)].slice(0, 6);
    writeLS("q.rec", JSON.stringify(next));
    window.dispatchEvent(new Event("qstore"));
  },
};

/** Re-render when favourites/recents change. */
export function useStore() {
  const [, setV] = useState(0);
  useEffect(() => {
    const f = () => setV((v) => v + 1);
    window.addEventListener("qstore", f);
    return () => window.removeEventListener("qstore", f);
  }, []);
}

/* ------------------------------------------------------------------ */
/* Misc hooks                                                          */
/* ------------------------------------------------------------------ */

export function useNow(ms = 1000): Date {
  const [n, setN] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setN(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return n;
}

export function useLocalState<T>(
  key: string,
  init: T
): [T, (v: T | ((p: T) => T)) => void] {
  const [val, setVal] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw != null ? (JSON.parse(raw) as T) : init;
    } catch {
      return init;
    }
  });
  const set = (v: T | ((p: T) => T)) =>
    setVal((p) => {
      const next = typeof v === "function" ? (v as (p: T) => T)(p) : v;
      writeLS(key, JSON.stringify(next));
      return next;
    });
  return [val, set];
}

/* ------------------------------------------------------------------ */
/* Toast bus                                                           */
/* ------------------------------------------------------------------ */

type ToastItem = { id: number; msg: string };
let pushToast: ((m: string) => void) | null = null;

export function toast(msg: string) {
  pushToast?.(msg);
}

export function Toasts() {
  const [list, setList] = useState<ToastItem[]>([]);
  useEffect(() => {
    pushToast = (msg) => {
      const id = Date.now() + Math.random();
      setList((l) => [...l.slice(-2), { id, msg }]);
      setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 2100);
    };
    return () => {
      pushToast = null;
    };
  }, []);
  return (
    <div className="pointer-events-none fixed bottom-24 left-1/2 z-[95] flex -translate-x-1/2 flex-col items-center gap-2 sm:bottom-28">
      {list.map((t) => (
        <div
          key={t.id}
          className="pop flex items-center gap-2 rounded-md border-2 border-ink bg-ink px-3.5 py-2 font-mono text-[12.5px] font-medium text-paper shadow-[3px_3px_0_0_rgba(25,28,35,0.25)]"
        >
          <IcCheck className="h-3.5 w-3.5 text-[#6fce9a]" />
          {t.msg}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Clipboard + download helpers                                        */
/* ------------------------------------------------------------------ */

export async function copyText(t: string, msg = "Copied to clipboard") {
  try {
    await navigator.clipboard.writeText(t);
    toast(msg);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = t;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    toast(msg);
  }
}

export function download(name: string, data: Blob | string, mime = "text/plain") {
  const blob = typeof data === "string" ? new Blob([data], { type: mime }) : data;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export const fmtBytes = (b: number): string => {
  if (!isFinite(b)) return "—";
  if (b < 1024) return `${b} B`;
  if (b < 1024 ** 2) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 ** 2).toFixed(2)} MB`;
};

/* ------------------------------------------------------------------ */
/* Icons (custom stroke set, 24px)                                     */
/* ------------------------------------------------------------------ */

const Svg = ({ children, className }: { children: ReactNode; className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className ?? "h-5 w-5"}
    aria-hidden="true"
  >
    {children}
  </svg>
);

export const IcNut: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="M12 2.9 20 7.45v9.1L12 21.1l-8-4.55v-9.1z" />
    <circle cx="12" cy="12" r="3.4" />
  </Svg>
);
export const IcSearch: Icon = ({ className }) => (
  <Svg className={className}>
    <circle cx="11" cy="11" r="6.2" />
    <path d="m16.6 16.6 4.4 4.4" />
  </Svg>
);
export const IcStar: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="m12 3.6 2.5 5.2 5.7.7-4.2 4 1.1 5.6L12 16.3l-5.1 2.8 1.1-5.6-4.2-4 5.7-.7z" />
  </Svg>
);
export const IcStarFill: Icon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className ?? "h-5 w-5"} aria-hidden="true">
    <path d="m12 3.6 2.5 5.2 5.7.7-4.2 4 1.1 5.6L12 16.3l-5.1 2.8 1.1-5.6-4.2-4 5.7-.7z" />
  </svg>
);
export const IcCopy: Icon = ({ className }) => (
  <Svg className={className}>
    <rect x="9" y="9" width="11.5" height="11.5" rx="2.2" />
    <path d="M5.5 14.5h-1a1.5 1.5 0 0 1-1.5-1.5V5a2 2 0 0 1 2-2h8a1.5 1.5 0 0 1 1.5 1.5v1" />
  </Svg>
);
export const IcCheck: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="m4.5 12.5 5 5L19.5 6.5" />
  </Svg>
);
export const IcDl: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="M12 4v11" />
    <path d="m7 10.5 5 5 5-5" />
    <path d="M4.5 20h15" />
  </Svg>
);
export const IcArrow: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="M4 12h15.5" />
    <path d="m13.5 6 6 6-6 6" />
  </Svg>
);
export const IcSwap: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="M7.5 20.5 3.5 16.5l4-4" />
    <path d="M3.5 16.5h17" />
    <path d="m16.5 3.5 4 4-4 4" />
    <path d="M20.5 7.5h-17" />
  </Svg>
);
export const IcX: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="m6 6 12 12M18 6 6 18" />
  </Svg>
);
export const IcBolt: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="M13 2.5 4.5 14H10l-1 7.5L17.5 10H12z" />
  </Svg>
);
export const IcShield: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="m12 3 7 2.8v6c0 4.4-2.9 7.4-7 9.2-4.1-1.8-7-4.8-7-9.2v-6z" />
    <path d="m9 11.8 2.2 2.2L15.5 9.5" />
  </Svg>
);
export const IcClock: Icon = ({ className }) => (
  <Svg className={className}>
    <circle cx="12" cy="12" r="8.4" />
    <path d="M12 7.2V12l3.2 2" />
  </Svg>
);
export const IcRefresh: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="M20 5v5h-5" />
    <path d="M4 19v-5h5" />
    <path d="M5.5 9a7 7 0 0 1 12.6-1.7L20 10M4 14l1.9 2.7A7 7 0 0 0 18.5 15" />
  </Svg>
);

/* tool icons */
export const IcList: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="M9 6h11.5M9 12h11.5M9 18h11.5" />
    <path d="M4 6h.01M4 12h.01M4 18h.01" />
  </Svg>
);
export const IcCase: Icon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className ?? "h-5 w-5"} aria-hidden="true">
    <text x="2.5" y="17.5" fontSize="14.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
      Aa
    </text>
  </svg>
);
export const IcDiff: Icon = ({ className }) => (
  <Svg className={className}>
    <rect x="3.2" y="4.2" width="7.4" height="15.6" rx="1.6" />
    <rect x="13.4" y="4.2" width="7.4" height="15.6" rx="1.6" />
    <path d="M5.8 8.4h2.2M5.8 12h2.2M16 8.4h2.2" />
  </Svg>
);
export const IcFunnel: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="M4 5h16l-6.2 7.2V18l-3.6 2.2v-8z" />
  </Svg>
);
export const IcFind: Icon = ({ className }) => (
  <Svg className={className}>
    <circle cx="10.5" cy="10.5" r="6.2" />
    <path d="m16.2 16.2 4.6 4.6" />
    <path d="M10.5 8v5M8 10.5h5" />
  </Svg>
);
export const IcBraces: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="M8.5 4c-2 0-2.7 1-2.7 2.6v2.1c0 1.4-.7 2.3-2.3 2.3v2c1.6 0 2.3.9 2.3 2.3v2.1c0 1.6.7 2.6 2.7 2.6" />
    <path d="M15.5 4c2 0 2.7 1 2.7 2.6v2.1c0 1.4.7 2.3 2.3 2.3v2c-1.6 0-2.3.9-2.3 2.3v2.1c0 1.6-.7 2.6-2.7 2.6" />
  </Svg>
);
export const IcLayers: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="m12 3.4 8.8 4.8L12 13 3.2 8.2z" />
    <path d="m3.2 12.6 8.8 4.8 8.8-4.8" />
    <path d="m3.2 16.6 8.8 4.8 8.8-4.8" />
  </Svg>
);
export const IcLink: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="M10 14a4.2 4.2 0 0 0 6 0l3-3a4.24 4.24 0 0 0-6-6l-1.6 1.6" />
    <path d="M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.24 4.24 0 0 0 6 6l1.6-1.6" />
  </Svg>
);
export const IcToken: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="m12 2.8 8 4.6v9.2l-8 4.6-8-4.6V7.4z" />
    <circle cx="12" cy="12" r="2.7" />
    <path d="M12 9.3V6.6M12 17.4v-2.7" />
  </Svg>
);
export const IcHashBox: Icon = ({ className }) => (
  <Svg className={className}>
    <rect x="3.4" y="3.4" width="17.2" height="17.2" rx="3" />
    <path d="M10 7.5 8.6 16.5M15.4 7.5 14 16.5M7 10.2h10.4M6.6 13.8H17" />
  </Svg>
);
export const IcId: Icon = ({ className }) => (
  <Svg className={className}>
    <rect x="2.8" y="5" width="18.4" height="14" rx="2.2" />
    <path d="M6.6 10h6M6.6 14h4" />
    <circle cx="17" cy="12" r="1.7" />
  </Svg>
);
export const IcImg: Icon = ({ className }) => (
  <Svg className={className}>
    <rect x="3.4" y="4.4" width="17.2" height="15.2" rx="2.2" />
    <circle cx="9" cy="10" r="1.8" />
    <path d="m4.5 17.5 4.7-4.6 3.3 3.2 3-2.9 4 4.2" />
  </Svg>
);
export const IcSqueeze: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="M3.5 9.5h6v-6M20.5 9.5h-6v-6M3.5 14.5h6v6M20.5 14.5h-6v6" />
  </Svg>
);
export const IcDrop: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="M12 3.4s-6.2 6.8-6.2 10.7a6.2 6.2 0 0 0 12.4 0C18.2 10.2 12 3.4 12 3.4z" />
    <path d="M9.4 14.2a2.7 2.7 0 0 0 2.4 2.6" />
  </Svg>
);
export const IcHalf: Icon = ({ className }) => (
  <Svg className={className}>
    <circle cx="12" cy="12" r="8.4" />
    <path d="M12 3.6a8.4 8.4 0 0 1 0 16.8z" fill="currentColor" stroke="none" />
  </Svg>
);
export const IcKey: Icon = ({ className }) => (
  <Svg className={className}>
    <circle cx="7.6" cy="15.6" r="3.9" />
    <path d="m10.6 12.6 9.2-9.2" />
    <path d="M15.2 4.2l4.4 4.4M12.8 6.6l3.2 3.2" />
  </Svg>
);
export const IcQr: Icon = ({ className }) => (
  <Svg className={className}>
    <rect x="3.6" y="3.6" width="6.6" height="6.6" rx="1.2" />
    <rect x="13.8" y="3.6" width="6.6" height="6.6" rx="1.2" />
    <rect x="3.6" y="13.8" width="6.6" height="6.6" rx="1.2" />
    <path d="M13.8 13.8h2.8v2.8h-2.8zM17.6 17.6h2.8v2.8h-2.8zM13.8 20.4v-1M20.4 13.8h-1" />
  </Svg>
);
export const IcRuler: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="m3 16.2 13.2-13.2 4.8 4.8L7.8 21z" />
    <path d="m7.6 11.6 2 2M10.8 8.4l2 2M14 5.2l2 2" />
  </Svg>
);
export const IcCal: Icon = ({ className }) => (
  <Svg className={className}>
    <rect x="3.4" y="5" width="17.2" height="15.6" rx="2.2" />
    <path d="M3.4 9.8h17.2M8.2 3v3.4M15.8 3v3.4" />
    <path d="M7.6 13.6h2M11 13.6h2M14.4 13.6h2M7.6 16.8h2M11 16.8h2" />
  </Svg>
);
export const IcPct: Icon = ({ className }) => (
  <Svg className={className}>
    <circle cx="7.4" cy="7.4" r="2.9" />
    <circle cx="16.6" cy="16.6" r="2.9" />
    <path d="M19 5 5 19" />
  </Svg>
);
export const IcPulse: Icon = ({ className }) => (
  <Svg className={className}>
    <path d="M3 12.5h3.6l2.6-6.8 4 12.6 2.6-5.8H21" />
  </Svg>
);
export const IcCoin: Icon = ({ className }) => (
  <Svg className={className}>
    <circle cx="12" cy="12" r="8.4" />
    <path d="M12 6.8v10.4" />
    <path d="M15 9.2c0-1.3-1.3-2.1-3-2.1s-3 .8-3 2.1c0 2.9 6 1.5 6 4.3 0 1.3-1.3 2.1-3 2.1s-3-.8-3-2.1" />
  </Svg>
);

/* ------------------------------------------------------------------ */
/* UI primitives                                                       */
/* ------------------------------------------------------------------ */

export function Btn({
  variant = "solid",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "solid" | "accent" | "line" | "ghost";
}) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-md px-3.5 py-2 text-[13.5px] font-semibold transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40",
        variant === "solid" && "bg-ink text-paper hover:bg-sig",
        variant === "accent" && "bg-sig text-paper hover:bg-sig2",
        variant === "line" && "border border-line2 bg-card text-ink hover:border-ink",
        variant === "ghost" && "text-ink2 hover:bg-ink/5 hover:text-ink",
        className
      )}
    />
  );
}

export function CopyBtn({ text, label = "Copy" }: { text: string; label?: string }) {
  return (
    <Btn variant="line" className="px-2.5 py-1.5 font-mono text-[11.5px]" onClick={() => copyText(text)}>
      <IcCopy className="h-3.5 w-3.5" />
      {label}
    </Btn>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-lg border border-line bg-card", className)}>{children}</div>;
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="lbl">{label}</span>
        {hint && <span className="font-mono text-[11px] text-mut">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

export function Seg<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: { v: T; l: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex flex-wrap gap-1 rounded-md border border-line bg-paper p-1", className)}>
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          onClick={() => onChange(o.v)}
          className={cn(
            "cursor-pointer rounded px-2.5 py-1 font-mono text-[12px] font-medium transition",
            value === o.v ? "bg-ink text-paper shadow-sm" : "text-ink2 hover:bg-ink/5 hover:text-ink"
          )}
        >
          {o.l}
        </button>
      ))}
    </div>
  );
}

export function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      className="flex cursor-pointer items-center gap-2.5 py-1 text-left"
    >
      <span
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full border transition-colors",
          on ? "border-sig bg-sig" : "border-line2 bg-paper"
        )}
      >
        <span
          className={cn(
            "absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-all",
            on ? "left-[18px] bg-paper" : "left-[3px] bg-line2"
          )}
        />
      </span>
      <span className={cn("text-[13.5px] font-medium", on ? "text-ink" : "text-ink2")}>{label}</span>
    </button>
  );
}

export function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: ReactNode;
  accent?: boolean;
}) {
  return (
    <div className="rounded-md border border-line bg-paper px-3 py-2.5">
      <div className="lbl !mb-0.5">{label}</div>
      <div
        className={cn(
          "font-mono text-lg font-semibold leading-tight",
          accent ? "text-sig" : "text-ink"
        )}
      >
        {value}
      </div>
    </div>
  );
}

export function OutBox({
  value,
  rows = 8,
  className,
  placeholder = "Output appears here…",
}: {
  value: string;
  rows?: number;
  className?: string;
  placeholder?: string;
}) {
  return (
    <textarea
      readOnly
      value={value}
      rows={rows}
      placeholder={placeholder}
      spellCheck={false}
      className={cn("fld fld-mono resize-y", className)}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Reveal-on-scroll                                                    */
/* ------------------------------------------------------------------ */

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ob = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("in");
          ob.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );
    ob.observe(el);
    return () => ob.disconnect();
  }, []);
  return (
    <div ref={ref} className={cn("rv", className)} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tool page shell                                                     */
/* ------------------------------------------------------------------ */

export function ToolShell({
  tool,
  prev,
  next,
  related,
  children,
}: {
  tool: ToolMeta;
  prev?: ToolMeta;
  next?: ToolMeta;
  related: ToolMeta[];
  children: ReactNode;
}) {
  useStore();
  useEffect(() => {
    recents.push(tool.id);
    document.title = `${tool.name} — Qrendless`;
    return () => {
      document.title = "Qrendless — Free Browser Toolbox · 22 tools, 0 servers";
    };
  }, [tool.id]);

  const starred = favs.has(tool.id);
  const TIcon = tool.icon;

  return (
    <div className="pop mx-auto w-full max-w-6xl px-4 pb-20 pt-8 sm:px-6">
      <nav className="mb-5 flex flex-wrap items-center gap-1.5 font-mono text-[11.5px] font-medium uppercase tracking-[0.12em] text-mut">
        <a href="#/" className="transition hover:text-sig">
          All tools
        </a>
        <span>/</span>
        <span className="text-ink2">{tool.cat}</span>
        <span>/</span>
        <span className="text-ink">{tool.name}</span>
      </nav>

      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="tile h-12 w-12 rounded-lg border-2 border-ink bg-sig text-paper">
            <TIcon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {tool.name}
            </h1>
            <p className="mt-1 max-w-xl text-[14.5px] text-ink2">{tool.tag}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="mr-1 hidden items-center gap-1.5 font-mono text-[11px] font-medium text-ok sm:flex">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-ok" />
            100% on-device
          </span>
          <Btn variant={starred ? "accent" : "line"} onClick={() => favs.toggle(tool.id)}>
            {starred ? <IcStarFill className="h-4 w-4" /> : <IcStar className="h-4 w-4" />}
            {starred ? "Starred" : "Star"}
          </Btn>
        </div>
      </div>

      {children}

      <div className="mt-12 border-t border-line pt-6">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="lbl !mb-0">More in {tool.cat}</span>
          {related.map((r) => {
            const RIcon = r.icon;
            return (
              <a key={r.id} href={`#/t/${r.id}`} className="chip">
                <RIcon className="h-3.5 w-3.5" />
                {r.name}
              </a>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {prev ? (
            <a
              href={`#/t/${prev.id}`}
              className="group flex items-center gap-2.5 rounded-md border border-line bg-card px-3.5 py-2.5 transition hover:border-ink"
            >
              <IcArrow className="h-4 w-4 rotate-180 text-mut transition group-hover:text-sig" />
              <span>
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-mut">Previous</span>
                <span className="text-[13.5px] font-semibold">{prev.name}</span>
              </span>
            </a>
          ) : (
            <span />
          )}
          {next && (
            <a
              href={`#/t/${next.id}`}
              className="group flex items-center gap-2.5 rounded-md border border-line bg-card px-3.5 py-2.5 text-right transition hover:border-ink"
            >
              <span>
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-mut">Next</span>
                <span className="text-[13.5px] font-semibold">{next.name}</span>
              </span>
              <IcArrow className="h-4 w-4 text-mut transition group-hover:text-sig" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
