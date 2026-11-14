import { useEffect, useMemo, useRef, useState } from "react";
import { CATS, TOOLS, byId, searchTools } from "./lib/registry";
import {
  IcArrow,
  IcClock,
  IcNut,
  IcSearch,
  IcStarFill,
  Toasts,
  ToolShell,
  nav,
  recents,
  useHash,
  useNow,
  useStore,
  type ToolMeta,
} from "./lib/core";
import { cn } from "./utils/cn";
import { Home } from "./components/Home";
import { PackBar } from "./components/PackBar";

/* ------------------------------------------------------------------ */
/* Command palette                                                     */
/* ------------------------------------------------------------------ */

function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useStore();

  useEffect(() => {
    if (open) {
      setQ("");
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const results = useMemo(() => (q.trim() ? searchTools(q).slice(0, 8) : []), [q]);
  const recIds = recents.get().map(byId).filter(Boolean) as ToolMeta[];
  const list = q.trim() ? results : recIds.length ? recIds : TOOLS.slice(0, 8);

  useEffect(() => setActive(0), [q]);

  if (!open) return null;

  const go = (t: ToolMeta) => {
    nav(`/t/${t.id}`);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[85] bg-ink/45 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pop mx-auto mt-[10vh] w-full max-w-xl overflow-hidden rounded-xl border-2 border-ink bg-card shadow-[8px_8px_0_0_rgba(25,28,35,0.9)]">
        <div className="flex items-center gap-3 border-b-2 border-ink bg-paper px-4">
          <IcSearch className="h-4.5 w-4.5 shrink-0 text-mut" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, list.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter" && list[active]) {
                go(list[active]);
              } else if (e.key === "Escape") {
                onClose();
              }
            }}
            placeholder="Jump to a tool…"
            className="h-14 w-full bg-transparent text-[15.5px] font-medium outline-none placeholder:text-mut/70"
          />
          <span className="kbd shrink-0">ESC</span>
        </div>
        <div className="max-h-[46vh] overflow-y-auto p-2">
          <div className="px-2.5 pb-1.5 pt-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-mut">
            {q.trim() ? `${results.length} match${results.length === 1 ? "" : "es"}` : recIds.length ? "Recent tools" : "All tools"}
          </div>
          {list.length ? (
            list.map((t, i) => {
              const TIcon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(t)}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-3 rounded-md px-2.5 py-2.5 text-left transition-colors",
                    i === active ? "bg-ink text-paper" : "text-ink"
                  )}
                >
                  <span className={cn("tile !h-8 !w-8", i === active ? "!border-paper/30 !bg-paper/10 !text-paper" : "")}>
                    <TIcon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold">{t.name}</span>
                    <span className={cn("block truncate text-[11.5px]", i === active ? "text-paper/60" : "text-mut")}>{t.tag}</span>
                  </span>
                  <span className={cn("shrink-0 font-mono text-[10px] uppercase tracking-wide", i === active ? "text-paper/50" : "text-mut/70")}>
                    {t.cat}
                  </span>
                  {i === active && <IcArrow className="h-3.5 w-3.5 shrink-0 text-sig" />}
                </button>
              );
            })
          ) : (
            <p className="px-3 py-6 text-center font-mono text-[12.5px] text-mut">No tool named “{q.trim()}” — try another word.</p>
          )}
        </div>
        <div className="flex items-center gap-4 border-t border-line bg-paper px-4 py-2 font-mono text-[10.5px] text-mut">
          <span className="flex items-center gap-1"><span className="kbd">↑</span><span className="kbd">↓</span> navigate</span>
          <span className="flex items-center gap-1"><span className="kbd">↵</span> open</span>
          <span className="ml-auto">everything runs in your browser</span>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Header                                                              */
/* ------------------------------------------------------------------ */

function Header({ onSearch }: { onSearch: () => void }) {
  const now = useNow(1000);
  const time = now.toLocaleTimeString(undefined, { hour12: false });

  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-6">
        <a href="#/" className="group flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-md border-2 border-ink bg-sig text-paper shadow-[2px_2px_0_0_var(--color-ink)] transition group-hover:rotate-12">
            <IcNut className="h-5 w-5" />
          </span>
          <span className="leading-none">
            <span className="block font-display text-[19px] font-bold tracking-tight">Qrendless</span>
            <span className="mt-0.5 block font-mono text-[9.5px] font-semibold uppercase tracking-[0.24em] text-mut">
              Browser toolbox
            </span>
          </span>
        </a>

        <nav className="ml-6 hidden items-center gap-1 lg:flex">
          {CATS.slice(0, 4).map((c) => (
            <a
              key={c.id}
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                if (window.location.hash && window.location.hash !== "#/") {
                  nav("/");
                  setTimeout(() => document.getElementById(`cat-${c.id}`)?.scrollIntoView({ block: "start" }), 60);
                } else {
                  document.getElementById(`cat-${c.id}`)?.scrollIntoView({ block: "start" });
                }
              }}
              className="rounded-md px-2.5 py-1.5 text-[13px] font-semibold text-ink2 transition hover:bg-ink/5 hover:text-ink"
            >
              {c.name}
            </a>
          ))}
          <a href="#/" className="rounded-md px-2.5 py-1.5 text-[13px] font-semibold text-ink2 transition hover:bg-ink/5 hover:text-ink">
            All tools
          </a>
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <span className="hidden items-center gap-1.5 font-mono text-[11px] font-semibold text-ok md:flex">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-ok" />
            ON-DEVICE
          </span>
          <span className="hidden items-center gap-1.5 font-mono text-[12px] font-medium tabular-nums text-ink2 sm:flex">
            <IcClock className="h-3.5 w-3.5 text-mut" />
            {time}
          </span>
          <button
            type="button"
            onClick={onSearch}
            className="flex cursor-pointer items-center gap-2 rounded-md border-2 border-ink bg-card px-3 py-1.5 text-[13px] font-semibold shadow-[2px_2px_0_0_var(--color-ink)] transition hover:-translate-y-px hover:bg-sig hover:text-paper hover:shadow-[3px_3px_0_0_var(--color-ink)]"
          >
            <IcSearch className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Search</span>
            <span className="kbd !bg-paper !text-ink2">⌘K</span>
          </button>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Footer                                                              */
/* ------------------------------------------------------------------ */

function Footer() {
  return (
    <footer className="mt-8 border-t-2 border-ink bg-card">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md border-2 border-ink bg-sig text-paper">
              <IcNut className="h-4.5 w-4.5" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight">Qrendless</span>
          </div>
          <p className="mt-4 max-w-sm text-[13.5px] leading-relaxed text-ink2">
            {TOOLS.length} hand-picked tools people use on repeat — running entirely in your tab. Close it, and
            your data is gone. That's the whole privacy policy.
          </p>
          <p className="mt-4 flex items-center gap-2 font-mono text-[11px] font-semibold text-ok">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-ok" />
            0 cookies · 0 trackers · 0 uploads
          </p>
        </div>
        <div>
          <div className="lbl">Benches</div>
          <ul className="mt-3 space-y-2">
            {CATS.map((c) => (
              <li key={c.id}>
                <a
                  href="#/"
                  onClick={(e) => {
                    e.preventDefault();
                    if (window.location.hash && window.location.hash !== "#/") {
                      nav("/");
                      setTimeout(() => document.getElementById(`cat-${c.id}`)?.scrollIntoView({ block: "start" }), 60);
                    } else {
                      document.getElementById(`cat-${c.id}`)?.scrollIntoView({ block: "start" });
                    }
                  }}
                  className="text-[13.5px] font-medium text-ink2 transition hover:text-sig"
                >
                  {c.name}
                  <span className="ml-1.5 font-mono text-[11px] text-mut">{TOOLS.filter((t) => t.cat === c.id).length}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="lbl">Shortcuts</div>
          <ul className="mt-3 space-y-2.5 text-[13.5px] text-ink2">
            <li className="flex items-center justify-between gap-3">
              Open search anywhere <span className="flex gap-1"><span className="kbd">⌘</span><span className="kbd">K</span></span>
            </li>
            <li className="flex items-center justify-between gap-3">
              Open top result <span className="kbd">↵</span>
            </li>
            <li className="flex items-center justify-between gap-3">
              Clear / close <span className="kbd">ESC</span>
            </li>
            <li className="flex items-center justify-between gap-3">
              Star a tool <span className="flex items-center gap-1 text-sig"><IcStarFill className="h-3.5 w-3.5" /></span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 font-mono text-[11px] text-mut sm:px-6">
          <span>© 2026 Qrendless — free forever, no strings.</span>
          <span>
            Built for daily use · <b className="text-ink">{TOOLS.length} tools</b> · <b className="text-ink">0 servers</b>
          </span>
        </div>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/* App                                                                 */
/* ------------------------------------------------------------------ */

export default function App() {
  const hash = useHash();
  const [paletteOpen, setPaletteOpen] = useState(false);

  /* global keyboard shortcuts */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }
      if (e.key === "Escape") {
        setPaletteOpen(false);
        return;
      }
      if (e.key === "/" && !paletteOpen) {
        const t = e.target as HTMLElement;
        if (t.tagName !== "INPUT" && t.tagName !== "TEXTAREA" && t.tagName !== "SELECT" && !t.isContentEditable) {
          e.preventDefault();
          setPaletteOpen(true);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen]);

  /* scroll top + home title */
  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (!hash.startsWith("/t/")) {
      document.title = "Qrendless — Free Browser Toolbox · 22 tools, 0 servers";
    }
  }, [hash]);

  const m = /^\/t\/([\w-]+)/.exec(hash);
  const tool = m ? byId(m[1]) : undefined;

  let content;
  if (hash === "/" || hash === "") {
    content = <Home />;
  } else if (tool) {
    const idx = TOOLS.indexOf(tool);
    const El = tool.el;
    const related = TOOLS.filter((t) => t.cat === tool.cat && t.id !== tool.id);
    content = (
      <ToolShell
        tool={tool}
        prev={TOOLS[idx - 1]}
        next={TOOLS[idx + 1]}
        related={related}
      >
        <El />
      </ToolShell>
    );
  } else {
    content = (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="font-mono text-[12px] font-bold uppercase tracking-[0.2em] text-sig">404 · tool not found</p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight">That drawer is empty.</h1>
        <p className="mt-3 text-[14.5px] text-ink2">The tool you're after isn't on the bench — everything we ship is listed on the home page.</p>
        <a
          href="#/"
          className="mt-6 inline-flex items-center gap-2 rounded-md border-2 border-ink bg-sig px-5 py-2.5 text-[14px] font-semibold text-paper shadow-[3px_3px_0_0_var(--color-ink)] transition hover:-translate-y-px"
        >
          Back to the bench
          <IcArrow className="h-4 w-4" />
        </a>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header onSearch={() => setPaletteOpen(true)} />
      <main className="flex-1">{content}</main>
      <Footer />
      <div className="h-24 sm:h-24" aria-hidden="true" />
      <Palette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <PackBar />
      <Toasts />
    </div>
  );
}
