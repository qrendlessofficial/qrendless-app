/**
 * ToolDeepGuide — the six-part "capability deep dive" content block.
 * ─────────────────────────────────────────────────────────────────────────────
 * Owner request (SEO / low-value-content fix): every tool landing page gets a
 * structured six-section block rendered DIRECTLY ABOVE the existing
 * "Complete A-to-Z Guide" section:
 *
 *   1. What Is {Tool Name}?
 *   2. Why Use Our Free {Tool Name}?
 *   3. Full Tool Features Explained
 *   4. Real Issues Users Face
 *   5. How Our Tool Solves Every Issue
 *   6. How {Tool Name} Works Behind the Scenes
 *
 * Zero-harm contract:
 *   - Pure presentational, server-safe component (no state, no client hooks).
 *   - The existing guide section, FAQ, More Tools grid and every upload box
 *     are untouched — this block only ADDS content above the guide.
 *   - `content` is optional; a missing/undefined entry renders nothing, so
 *     pages without a data entry compile and render unchanged.
 *   - All copy is passed in by the caller (per-tool content lives in
 *     src/lib/pdf-deep-guide-content.ts) — this module owns NO content.
 *   - Semantic H2 headings + real lists (ul/li) keep every subsection
 *     crawlable and indexable (long-tail SEO, low-value-content fix).
 */

import { CheckCircle2 } from '@/components/shared/sprite-icons';

export interface DeepGuideReason {
  /** Bold lead of a "why use" bullet. */
  title: string;
  /** Explanation after the bold lead. */
  desc: string;
}

export interface DeepGuideFeature {
  /** Feature name shown in the mini-card. */
  title: string;
  /** What the feature does for the user, in plain words. */
  desc: string;
}

export interface DeepGuideIssue {
  /** Short name of the real-world problem users hit. */
  issue: string;
  /** Why the problem happens / what it looks like (the "Real Issues" card). */
  detail: string;
  /** How this tool solves that exact issue (the "Solves Every Issue" list). */
  fix: string;
}

export interface DeepGuideContent {
  /** Canonical slug key, e.g. '/pdf-merger/' (informational). */
  slug: string;
  /** Human tool name, e.g. 'PDF Merger'. */
  toolName: string;
  /** Task noun for the issues heading, e.g. 'Merging PDF Files'. */
  taskNoun: string;
  /** 2 paragraphs under "What Is {Tool Name}?". */
  whatIs: string[];
  /** 5-6 bold-lead reasons under "Why Use Our Free {Tool Name}?". */
  whyUse: DeepGuideReason[];
  /** 6 features under "Full Tool Features Explained". */
  features: DeepGuideFeature[];
  /** 5 issues under "Real Issues Users Face". */
  issues: DeepGuideIssue[];
  /** 2 paragraphs under "How {Tool Name} Works Behind the Scenes". */
  behindScenes: string[];
}

/* Shared visual tokens — same design language as ToolLanding / the guide. */
const H2_CLASS =
  'scroll-mt-14 text-center text-lg font-bold tracking-[-0.03em] text-foreground sm:text-2xl';
const P_CLASS = 'text-[13px] leading-relaxed text-muted-foreground sm:text-sm';
const WRAP = 'mx-auto max-w-4xl';

/** Thin rule + rhythm between the six subsections. */
function Divider() {
  return <div className="mt-8 border-t border-border/40 sm:mt-10" />;
}

export function ToolDeepGuide({ content }: { content?: DeepGuideContent }) {
  if (!content) return null;
  const { toolName, taskNoun, whatIs, whyUse, features, issues, behindScenes } = content;

  return (
    <section
      id="deep-guide"
      className="scroll-mt-14 bg-background"
      aria-label={`${toolName} deep dive: what it is, why use it, features, issues and how it works`}
    >
      <div className="px-4 py-8 sm:px-6 sm:py-12 lg:px-8 xl:px-12 2xl:px-16">
        <div className={WRAP}>
          {/* 1 — What Is {Tool Name}? */}
          <div>
            <div className="mb-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-primary sm:text-xs">
              Deep Dive
            </div>
            <h2 id="what-is" className={H2_CLASS}>
              What Is the {toolName}?
            </h2>
            <div className="mt-3 space-y-3">
              {whatIs.map((p, i) => (
                <p key={i} className={P_CLASS}>
                  {p}
                </p>
              ))}
            </div>
          </div>

          {/* 2 — Why Use Our Free {Tool Name}? */}
          {whyUse.length > 0 && (
            <>
              <Divider />
              <h2 id="why-use" className={H2_CLASS}>
                Why Use Our Free {toolName}?
              </h2>
              <ul className="mt-4 space-y-2.5">
                {whyUse.map((r) => (
                  <li key={r.title} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <p className={P_CLASS}>
                      <strong className="font-semibold text-foreground">{r.title}</strong> {r.desc}
                    </p>
                  </li>
                ))}
              </ul>
            </>
          )}

          {/* 3 — Full Tool Features Explained */}
          {features.length > 0 && (
            <>
              <Divider />
              <h2 id="features-explained" className={H2_CLASS}>
                Full {toolName} Features Explained
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {features.map((f) => (
                  <div
                    key={f.title}
                    className="rounded-xl border border-border/60 bg-card p-4 shadow-sm transition-colors hover:border-border"
                  >
                    <h3 className="text-[13px] font-bold text-foreground sm:text-sm">{f.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                      {f.desc}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* 4 — Real Issues Users Face */}
          {issues.length > 0 && (
            <>
              <Divider />
              <h2 id="real-issues" className={H2_CLASS}>
                Real Issues Users Face With {taskNoun}
              </h2>
              <div className="mt-4 space-y-3">
                {issues.map((it, i) => (
                  <div
                    key={it.issue}
                    className="rounded-xl border border-border/60 bg-card p-4 shadow-sm"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 shrink-0 rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-extrabold tabular-nums text-primary">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <h3 className="text-[13px] font-bold text-foreground sm:text-sm">{it.issue}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                          {it.detail}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* 5 — How Our Tool Solves Every Issue */}
          {issues.length > 0 && (
            <>
              <Divider />
              <h2 id="solutions" className={H2_CLASS}>
                How Our {toolName} Solves Every Issue
              </h2>
              <ul className="mt-4 space-y-2.5">
                {issues.map((it) => (
                  <li key={it.issue} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <p className={P_CLASS}>
                      <strong className="font-semibold text-foreground">{it.issue}:</strong> {it.fix}
                    </p>
                  </li>
                ))}
              </ul>
            </>
          )}

          {/* 6 — How {Tool Name} Works Behind the Scenes */}
          {behindScenes.length > 0 && (
            <>
              <Divider />
              <h2 id="behind-the-scenes" className={H2_CLASS}>
                How the {toolName} Works Behind the Scenes
              </h2>
              <div className="mt-3 space-y-3">
                {behindScenes.map((p, i) => (
                  <p key={i} className={P_CLASS}>
                    {p}
                  </p>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default ToolDeepGuide;
