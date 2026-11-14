import { useMemo, useRef, useState } from "react";
import { CATS, TOOLS, searchTools } from "../lib/registry";
import {
  IcArrow,
  IcBolt,
  IcCheck,
  IcClock,
  IcSearch,
  IcShield,
  IcStarFill,
  IcX,
  Reveal,
  favs,
  nav,
  recents,
  useNow,
  useStore,
  type ToolMeta,
} from "../lib/core";
import { cn } from "../utils/cn";

/* ------------------------------------------------------------------ */

function StarButton({ id }: { id: string }) {
  const starred = favs.has(id);
  return (
    <button
      type="button"
      aria-label={starred ? "Unstar tool" : "Star tool"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        favs.toggle(id);
      }}
      className={cn(
        "cursor-pointer rounded p-1 transition",
        starred
          ? "text-sig opacity-100"
          : "text-mut opacity-0 hover:text-sig group-hover:opacity-100"
      )}
    >
      <IcStarFill className="h-4 w-4" />
    </button>
  );
}

function ToolCard({ t, index }: { t: ToolMeta; index?: number }) {
  const TIcon = t.icon;
  return (
    <a
      href={`#/t/${t.id}`}
      className="group flex flex-col rounded-lg border border-line bg-card p-4 transition-all duration-200 hover:-translate-y-1 hover:border-ink hover:shadow-[4px_4px_0_0_var(--color-ink)]"
    >
      <div className="mb-3 flex items-start justify-between">
        <div className="tile group-hover:border-sig group-hover:bg-sig group-hover:text-paper">
          <TIcon className="h-5 w-5" />
        </div>
        <div className="flex items-center gap-1">
          {index !== undefined && (
            <span className="font-mono text-[10.5px] font-semibold text-mut/70">
              {String(index).padStart(2, "0")}
            </span>
          )}
          <StarButton id={t.id} />
        </div>
      </div>
      <h3 className="font-display text-[16.5px] font-bold leading-snug tracking-tight">{t.name}</h3>
      <p className="mt-1 flex-1 text-[13px] leading-relaxed text-ink2">{t.tag}</p>
      <span className="mt-3 inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-mut transition group-hover:text-sig">
        Open tool
        <IcArrow className="h-3 w-3 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
      </span>
    </a>
  );
}

/* ------------------------------------------------------------------ */

function BenchBoard() {
  const now = useNow(1000);
  const start = useRef(Date.now());
  const session = Math.floor((Date.now() - start.current) / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  const utc = `${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())}`;
  const local = now.toLocaleTimeString(undefined, { hour12: false });
  const counts = CATS.map((c) => ({ ...c, n: TOOLS.filter((t) => t.cat === c.id).length }));
  const colors = ["#E44E0C", "#2257D6", "#1E7A46", "#A8720D", "#191C23", "#7d828f"];

  return (
    <div className="overflow-hidden rounded-lg border-2 border-ink bg-card shadow-[6px_6px_0_0_rgba(25,28,35,0.9)]">
      <div className="flex items-center justify-between border-b-2 border-ink bg-ink px-4 py-2.5">
        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-paper">Bench status</span>
        <span className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-[#6fce9a]">
          <span className="live-dot h-1.5 w-1.5 rounded-full bg-[#6fce9a]" />
          LIVE
        </span>
      </div>
      <div className="grid grid-cols-2 gap-px bg-line">
        {[
          { l: "Local time", v: local },
          { l: "UTC", v: utc },
          { l: "Tools online", v: `${TOOLS.length} / ${TOOLS.length}` },
          { l: "Session", v: `${pad(Math.floor(session / 60))}:${pad(session % 60)}` },
          { l: "Bytes uploaded", v: "0 B" },
          { l: "Requests sent", v: "0" },
        ].map((r) => (
          <div key={r.l} className="bg-card px-4 py-3">
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-mut">{r.l}</div>
            <div className="mt-0.5 font-mono text-[15px] font-semibold text-ink tabular-nums">{r.v}</div>
          </div>
        ))}
      </div>
      <div className="border-t border-line px-4 py-3.5">
        <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-mut">Tool distribution</div>
        <div className="flex h-2.5 overflow-hidden rounded-full border border-line">
          {counts.map((c, i) => (
            <div key={c.id} title={`${c.name}: ${c.n}`} style={{ width: `${(c.n / TOOLS.length) * 100}%`, background: colors[i % colors.length] }} />
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          {counts.map((c, i) => (
            <span key={c.id} className="flex items-center gap-1 font-mono text-[10px] text-ink2">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: colors[i % colors.length] }} />
              {c.name} <b>{c.n}</b>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function ChipRow({ title, ids, icon }: { title: string; ids: string[]; icon?: "star" | "clock" }) {
  if (!ids.length) return null;
  return (
    <div className="mb-8">
      <div className="mb-3 flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-mut">
        {icon === "star" && <IcStarFill className="h-3.5 w-3.5 text-sig" />}
        {icon === "clock" && <IcClock className="h-3.5 w-3.5 text-bp" />}
        {title}
      </div>
      <div className="flex flex-wrap gap-2">
        {ids.map((id) => {
          const t = TOOLS.find((x) => x.id === id);
          if (!t) return null;
          const TIcon = t.icon;
          return (
            <a
              key={id}
              href={`#/t/${id}`}
              className="chip !px-3.5 !py-2 hover:!border-sig hover:shadow-[2px_2px_0_0_var(--color-sig)]"
            >
              <TIcon className="h-3.5 w-3.5" />
              <span className="font-body text-[13px] font-semibold">{t.name}</span>
            </a>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function Home() {
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useStore();

  const results = useMemo(() => searchTools(q), [q]);
  const searching = q.trim().length > 0;
  const daily = TOOLS.filter((t) => t.daily);
  const recentIds = recents.get();
  const favIds = favs.get();
  const quick = ["json", "qr code", "password", "word count", "color", "units", "diff", "base64"];

  let running = 0;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      {/* ------- opening bench ------- */}
      <section className="grid items-start gap-8 pb-14 pt-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10 lg:pt-14">
        <div>
          <p className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11.5px] font-semibold uppercase tracking-[0.16em] text-ink2">
            <span className="text-sig">Free forever</span>
            <span className="text-line2">·</span>
            <span>No sign-up</span>
            <span className="text-line2">·</span>
            <span>0 servers</span>
            <span className="text-line2">·</span>
            <span>{TOOLS.length} tools</span>
          </p>
          <h1 className="font-display text-[42px] font-bold leading-[1.02] tracking-tight sm:text-6xl lg:text-[68px]">
            The tools you open
            <br />
            every day.
            <br />
            <span className="text-sig">Nothing you don't.</span>
          </h1>
          <p className="mt-5 max-w-lg text-[15.5px] leading-relaxed text-ink2">
            Qrendless is a curated bench of <b className="text-ink">{TOOLS.length} high-utility tools</b> people
            actually use on repeat — every one of them running entirely in your browser. No uploads, no
            accounts, no filler pages.
          </p>

          <div className="relative mt-7" id="home-search">
            <IcSearch className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-mut" />
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && results[0]) nav(`/t/${results[0].id}`);
                if (e.key === "Escape") setQ("");
              }}
              placeholder="Search a tool — try “hash”, “resize”, “diff”…"
              className="h-14 w-full rounded-lg border-2 border-ink bg-card pl-12 pr-28 text-[16px] font-medium shadow-[4px_4px_0_0_rgba(25,28,35,0.9)] transition placeholder:text-mut/70 focus:border-sig focus:shadow-[4px_4px_0_0_var(--color-sig)] focus:outline-none"
            />
            <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-2">
              {q && (
                <button type="button" onClick={() => setQ("")} className="cursor-pointer rounded p-1 text-mut transition hover:text-bad" aria-label="Clear search">
                  <IcX className="h-4 w-4" />
                </button>
              )}
              <span className="kbd">⌘K</span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-mut">Jump to</span>
            {quick.map((s) => (
              <button key={s} type="button" onClick={() => setQ(s)} className="chip">
                {s}
              </button>
            ))}
          </div>

          {searching && (
            <p className="mt-4 font-mono text-[12.5px] text-ink2">
              <b className="text-sig">{results.length}</b> match{results.length === 1 ? "" : "es"}
              {results[0] && (
                <>
                  {" "}· press <span className="kbd">↵</span> to open <b className="text-ink">{results[0].name}</b>
                </>
              )}
            </p>
          )}
        </div>
        <Reveal delay={120} className="lg:sticky lg:top-24">
          <BenchBoard />
        </Reveal>
      </section>

      {searching ? (
        /* ------- search results ------- */
        <section className="pb-20">
          <div className="mb-5 flex items-baseline justify-between border-b-2 border-ink pb-3">
            <h2 className="font-display text-2xl font-bold tracking-tight">
              Results for “{q.trim()}”
            </h2>
            <button type="button" onClick={() => setQ("")} className="cursor-pointer font-mono text-[12px] text-mut transition hover:text-sig">
              clear · esc
            </button>
          </div>
          {results.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {results.map((t, i) => (
                <ToolCard key={t.id} t={t} index={i + 1} />
              ))}
            </div>
          ) : (
            <div className="rounded-lg border-2 border-dashed border-line2 bg-card p-12 text-center">
              <p className="font-display text-xl font-bold">No tool matches “{q.trim()}”</p>
              <p className="mt-1 font-mono text-[13px] text-mut">Try “text”, “image”, “convert” or press Esc to browse all {TOOLS.length}.</p>
            </div>
          )}
        </section>
      ) : (
        <>
          {/* ------- daily drivers ------- */}
          <section className="pb-14">
            <Reveal>
              <div className="mb-5 flex items-baseline gap-3">
                <span className="font-mono text-[12px] font-bold text-sig">(01)</span>
                <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Daily drivers</h2>
                <span className="hidden font-mono text-[11.5px] text-mut sm:inline">— the ones people open on repeat</span>
              </div>
            </Reveal>
            <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
              {daily.map((t, i) => {
                const TIcon = t.icon;
                return (
                  <Reveal key={t.id} delay={i * 60} className="snap-start">
                    <a
                      href={`#/t/${t.id}`}
                      className={cn(
                        "group flex h-full min-w-[230px] max-w-[250px] flex-col rounded-lg border-2 p-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-[5px_5px_0_0_var(--color-ink)]",
                        i === 0 ? "border-sig bg-sig text-paper hover:shadow-[5px_5px_0_0_rgba(25,28,35,0.35)]" : "border-ink bg-card hover:border-ink"
                      )}
                    >
                      <div className={cn("tile mb-3", i === 0 ? "border-paper/40 bg-paper/15 text-paper" : "bg-paper")}>
                        <TIcon className="h-5 w-5" />
                      </div>
                      <h3 className="font-display text-[17px] font-bold leading-snug tracking-tight">{t.name}</h3>
                      <p className={cn("mt-1 flex-1 text-[12.5px] leading-relaxed", i === 0 ? "text-paper/80" : "text-ink2")}>{t.tag}</p>
                      <span className={cn("mt-3 inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em]", i === 0 ? "text-paper/70 group-hover:text-paper" : "text-mut group-hover:text-sig")}>
                        Open
                        <IcArrow className="h-3 w-3 transition group-hover:translate-x-1" />
                      </span>
                    </a>
                  </Reveal>
                );
              })}
            </div>
          </section>

          {/* ------- recents + favourites ------- */}
          <ChipRow title="Pick up where you left off" ids={recentIds} icon="clock" />
          <ChipRow title="Starred tools" ids={favIds} icon="star" />

          {/* ------- all categories ------- */}
          <section className="pb-8">
            <Reveal>
              <div className="mb-8 flex items-baseline gap-3">
                <span className="font-mono text-[12px] font-bold text-sig">(02)</span>
                <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">The full bench</h2>
                <span className="font-mono text-[11.5px] text-mut">{TOOLS.length} tools · 6 benches</span>
              </div>
            </Reveal>
            {CATS.map((c, ci) => {
              const tools = TOOLS.filter((t) => t.cat === c.id);
              return (
                <Reveal key={c.id} className="mb-12" delay={40}>
                  <div id={`cat-${c.id}`} className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b-2 border-ink pb-3">
                    <span className="font-mono text-[12px] font-bold text-sig">{String(ci + 1).padStart(2, "0")}</span>
                    <h3 className="font-display text-xl font-bold tracking-tight sm:text-2xl">{c.name}</h3>
                    <span className="rounded-full border border-line2 bg-card px-2 py-0.5 font-mono text-[10.5px] font-semibold text-ink2">
                      {tools.length}
                    </span>
                    <span className="ml-auto hidden text-[12.5px] text-mut md:block">{c.blurb}</span>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {tools.map((t) => {
                      running += 1;
                      return <ToolCard key={t.id} t={t} index={running} />;
                    })}
                  </div>
                </Reveal>
              );
            })}
          </section>

          {/* ------- why strip ------- */}
          <Reveal>
            <section className="mb-16 overflow-hidden rounded-lg border-2 border-ink bg-ink text-paper shadow-[6px_6px_0_0_var(--color-sig)]">
              <div className="grid divide-y divide-paper/10 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
                {[
                  { ic: <IcBolt className="h-5 w-5" />, t: "Instant", d: "No network round-trips — every result is computed the moment you type." },
                  { ic: <IcShield className="h-5 w-5" />, t: "Private", d: "Your text, images and keys never leave this tab. Close it and they're gone." },
                  { ic: <IcCheck className="h-5 w-5" />, t: "No filler", d: "Only tools people use on repeat. No SEO pages, no fake utilities." },
                  { ic: <IcClock className="h-5 w-5" />, t: "Always on", d: "No accounts, no rate limits, no paywalls. Free forever, works offline." },
                ].map((f) => (
                  <div key={f.t} className="flex gap-3.5 p-5 transition hover:bg-paper/5">
                    <span className="mt-0.5 text-sig">{f.ic}</span>
                    <div>
                      <h4 className="font-display text-[16px] font-bold">{f.t}</h4>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-paper/65">{f.d}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </Reveal>
        </>
      )}
    </div>
  );
}
