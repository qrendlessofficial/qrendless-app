/**
 * ToolMoreNav — "More in {family}" chips + Previous / Next tool navigation.
 * ─────────────────────────────────────────────────────────────────────────────
 * UI REDESIGN 2026 — additive component (nothing it replaces; mounted inside
 * the existing Related*Tools sections after the grid). Gives every tool page
 * instant access to its neighbours — same pattern as the reference layout.
 *
 * Safety: links only to hrefs that already exist in the canonical ALL_*_TOOLS
 * lists (no new URLs). Uses design tokens only — fonts & colours untouched.
 */

import { ArrowLeft, ArrowRight } from '@/components/shared/sprite-icons';

type NavTool = { href: string; label: string };

type ToolMoreNavProps = {
  /** The canonical tool list for this family (ALL_GENERATOR_TOOLS etc.). */
  tools: NavTool[];
  /** Current page href — used to derive prev/next and exclude from chips. */
  currentHref: string;
  /** Family name for the "More in …" label (e.g. "Generator tools"). */
  family: string;
};

export default function ToolMoreNav({ tools, currentHref, family }: ToolMoreNavProps) {
  const idx = tools.findIndex((t) => t.href === currentHref);
  const prev = idx > 0 ? tools[idx - 1] : undefined;
  const next = idx >= 0 && idx < tools.length - 1 ? tools[idx + 1] : undefined;
  const others = tools.filter((t) => t.href !== currentHref);

  return (
    <div className="mx-auto mt-6 max-w-5xl border-t-2 border-foreground/80 pt-5 sm:mt-8">
      {/* More in {family} — quick chips */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground sm:text-[11px]">
          More in {family}
        </span>
        {others.slice(0, 8).map((t) => (
          <a
            key={t.href}
            href={t.href}
            className="inline-flex items-center rounded-full border border-border bg-card px-3 py-1.5 text-[11.5px] font-semibold text-muted-foreground no-underline transition-all hover:-translate-y-px hover:border-foreground/50 hover:text-foreground"
          >
            {t.label}
          </a>
        ))}
      </div>

      {/* Previous / Next */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {prev ? (
          <a
            href={prev.href}
            className="group flex items-center gap-2.5 rounded-md border border-border bg-card px-3.5 py-2.5 no-underline shadow-sm transition-all hover:-translate-y-0.5 hover:border-foreground/50 hover:shadow-[3px_3px_0_0_color-mix(in_oklab,var(--foreground)_18%,transparent)]"
          >
            <ArrowLeft className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-foreground" />
            <span>
              <span className="block text-[9.5px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                Previous
              </span>
              <span className="block text-[13px] font-bold text-foreground">{prev.label}</span>
            </span>
          </a>
        ) : (
          <span />
        )}
        {next ? (
          <a
            href={next.href}
            className="group flex items-center gap-2.5 rounded-md border border-border bg-card px-3.5 py-2.5 text-right no-underline shadow-sm transition-all hover:-translate-y-0.5 hover:border-foreground/50 hover:shadow-[3px_3px_0_0_color-mix(in_oklab,var(--foreground)_18%,transparent)]"
          >
            <span>
              <span className="block text-[9.5px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                Next
              </span>
              <span className="block text-[13px] font-bold text-foreground">{next.label}</span>
            </span>
            <ArrowRight className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-foreground" />
          </a>
        ) : null}
      </div>
    </div>
  );
}
