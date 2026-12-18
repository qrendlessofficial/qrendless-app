'use client';

/**
 * ImageDashboardHost — PERSISTENT in-place tool switching for the image
 * dashboard.
 *
 * Owner rule (the one this component exists for): switching tools via the
 * sidebar must NOT close anything. No route change, no page remount, no
 * landing flash, no upload-box blink. The dashboard frame — sidebar rail +
 * image preview — stays mounted for the whole session and ONLY the settings
 * section swaps.
 *
 * How the swap works (in-place tool mounting):
 *   1. A tool's workspace branch wraps its workspace in this host. The
 *      workspace (its own rail + preview + settings) becomes the INITIAL slot
 *      — never unmounted while the session lives.
 *   2. A rail click (this tool's rail or any mounted tool's rail — they all
 *      read the same nav context) calls switchTo(): the target tool's client
 *      is dynamically imported and mounted IN PLACE beside the initial slot.
 *      Its own normal mount flow runs (dashboard-session gate → adoption of
 *      the carried image → its workspace) — zero engine changes, identical
 *      validation.
 *   3. While a freshly mounted tool prepares, the carry-over stage
 *      (ImageCarryOverWorkspace — rail + carried image + settings skeleton)
 *      covers the slots. Visually NOTHING closes: the rail and the image stay
 *      exactly where they were; only the settings pane reads as "swapping".
 *      Readiness is DOM-based: every workspace section carries
 *      `data-img-ready`, a 150 ms poll lifts the stage the moment the target
 *      workspace appears. Visited clients stay mounted (hidden + inert), so
 *      switching BACK is instant and keeps every tool's settings state.
 *   4. Failsafes: a chunk that fails to load (or adoption that stalls, e.g.
 *      an expired handoff) flips the stage to an honest retry card whose
 *      button performs a real navigation — the dashboard session flag makes
 *      the target page re-open the dashboard with the carried image, never
 *      the marketing landing. Tools outside the registry (nav returns false)
 *      fall back to the rail's normal navigation + session markers — their
 *      dashboard opens exactly as before.
 *
 * Session lifecycle: the host owns the session exit — when any mounted tool's
 * Back/reset ends the session (exitDashboardMode → IMAGE_DASH_EVENT with the
 * flag false), the host calls onExitSession so the owning tool resets to its
 * landing and the whole host unmounts cleanly.
 *
 * The URL is intentionally NOT rewritten by in-place switches: zero router
 * involvement means zero navigation races. Reloads and browser back/forward
 * keep working through the session markers (handoff adoption on session
 * history entries) — same-to-same with the previous behavior.
 */

import {
  ComponentType,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import ImageCarryOverWorkspace from '@/components/shared/ImageCarryOverWorkspace';
import {
  IMAGE_DASH_EVENT,
  ImageToolNavContext,
  clearRailArrival,
  getImageDashboard,
  markDashboardNav,
} from '@/lib/image-dashboard';
import { getImageHandoffSync } from '@/lib/image-handoff';
import {
  IMAGE_TOOLS,
  findImageToolByHref,
  prefetchAllImageTools,
  type ImageToolDef,
} from '@/lib/image-tool-registry';

type SwitchPhase = { kind: 'loading' | 'failed'; slug: string };

const READY_POLL_MS = 150;
const READY_TIMEOUT_MS = 7000;

export default function ImageDashboardHost({
  initialHref,
  title,
  onExitSession,
  children,
}: {
  /** Canonical href of the tool that owns this session (its workspace is the initial slot) */
  initialHref: string;
  /** Initial tool title (carry-over stage / retry card fallback) */
  title: string;
  /** Called when the dashboard session ends (any mounted tool's Back/reset) */
  onExitSession: () => void;
  /** The initial tool's workspace (its own rail + preview + settings) */
  children: ReactNode;
}) {
  const initialSlug = findImageToolByHref(initialHref)?.slug ?? '';

  // Active tool = which slot is visible. Visited = dynamic clients ever
  // mounted — kept mounted (hidden + inert) so switching back is instant and
  // preserves each tool's settings state. Nothing the user touched is thrown
  // away mid-session.
  const [activeSlug, setActiveSlug] = useState(initialSlug);
  const [visited, setVisited] = useState<string[]>([]);
  const [phase, setPhase] = useState<SwitchPhase | null>(null);

  const slotRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const activeSlugRef = useRef(initialSlug);
  const exitRef = useRef(onExitSession);
  useEffect(() => { exitRef.current = onExitSession; });

  const activeHref = IMAGE_TOOLS.find((t) => t.slug === activeSlug)?.href ?? initialHref;
  const activeTitle = IMAGE_TOOLS.find((t) => t.slug === activeSlug)?.title ?? title;

  // Warm every tool chunk after mount — the FIRST switch to any tool loads
  // instantly instead of waiting on the network.
  useEffect(() => { prefetchAllImageTools(); }, []);

  // Session exit: any mounted tool's Back/reset ends the session (flag false)
  // → the owning tool resets to its landing; the host unmounts with it.
  useEffect(() => {
    const sync = () => {
      if (!getImageDashboard()) exitRef.current();
    };
    window.addEventListener(IMAGE_DASH_EVENT, sync);
    return () => window.removeEventListener(IMAGE_DASH_EVENT, sync);
  }, []);

  const switchTo = useCallback((href: string): boolean => {
    const def = findImageToolByHref(href);
    if (!def) return false; // not in-place-able (e.g. the AI Upscaler) — rail falls back to navigation
    if (activeSlugRef.current === def.slug) return true; // already active
    activeSlugRef.current = def.slug;
    // A stale navigation-hop stamp must never leak into the freshly mounted
    // client (it would render a nested carry-over frame inside its slot).
    clearRailArrival();
    // Adoption gate for the target client (one-shot marker — its own mount
    // flow consumes it; the session history-entry mark covers the re-read).
    markDashboardNav();
    setVisited((v) => (v.includes(def.slug) ? v : [...v, def.slug]));
    // Already-ready slots flip instantly (no stage); fresh ones get the
    // carry-over stage until their workspace section (data-img-ready) exists.
    const slot = slotRefs.current[def.slug];
    if (!(slot && slot.querySelector('[data-img-ready]'))) {
      setPhase({ kind: 'loading', slug: def.slug });
    }
    setActiveSlug(def.slug);
    return true;
  }, []);

  // Readiness poll — lifts the carry-over stage the moment the target's
  // workspace section appears in its slot (DOM-based: no custom events, no
  // missed dispatches, safe across rapid multi-switches).
  useEffect(() => {
    if (!phase || phase.kind !== 'loading') return;
    const target = phase.slug;
    const startedAt = Date.now();
    const id = window.setInterval(() => {
      const slot = slotRefs.current[target];
      if (slot && slot.querySelector('[data-img-ready]')) {
        setPhase(null);
      } else if (Date.now() - startedAt > READY_TIMEOUT_MS) {
        setPhase({ kind: 'failed', slug: target });
      }
    }, READY_POLL_MS);
    return () => window.clearInterval(id);
  }, [phase]);

  const retryFailed = useCallback((slug: string) => {
    const def = IMAGE_TOOLS.find((t) => t.slug === slug);
    // Honest fallback: a real navigation. The session flag is still set, so
    // the target page re-opens the dashboard with the carried image.
    if (def) window.location.assign(def.href);
  }, []);

  return (
    <ImageToolNavContext.Provider value={{ nav: switchTo, activeHref }}>
      <div className="relative w-full flex-1 min-h-0">
        {/* Initial slot — the owning tool's workspace. Never unmounted. */}
        <div
          ref={(el) => { slotRefs.current[initialSlug] = el; }}
          className={'absolute inset-0 flex ' + (activeSlug === initialSlug ? '' : 'hidden')}
          aria-hidden={activeSlug === initialSlug ? undefined : true}
          inert={activeSlug === initialSlug ? undefined : true}
        >
          {children}
        </div>

        {/* Visited tool slots — mounted once, kept alive, hidden when inactive */}
        {visited
          .filter((slug) => slug !== initialSlug)
          .map((slug) => {
            const def = IMAGE_TOOLS.find((t) => t.slug === slug);
            if (!def) return null;
            return (
              <DynamicToolSlot
                key={slug}
                def={def}
                active={activeSlug === slug}
                setRef={(el) => { slotRefs.current[slug] = el; }}
              />
            );
          })}

        {/* Carry-over stage — ONLY while a fresh tool prepares. Rail + image
            + skeleton: visually nothing closes, only the settings pane swaps. */}
        {phase?.kind === 'loading' && (
          <div className="absolute inset-0 z-20 flex">
            <ImageCarryOverWorkspace
              activeHref={activeHref}
              title={activeTitle}
              handoff={getImageHandoffSync()}
              onImageError={() => setPhase(null)}
              onBack={() => exitRef.current()}
            />
          </div>
        )}

        {/* Load failed / stalled — honest retry card (keeps the frame). */}
        {phase?.kind === 'failed' && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/95 p-6">
            <div className="max-w-sm text-center">
              <p className="text-sm font-bold text-foreground">
                Couldn&apos;t load {IMAGE_TOOLS.find((t) => t.slug === phase.slug)?.title ?? activeTitle} here
              </p>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Your image stays in the dashboard — open the tool to continue.
              </p>
              <button
                type="button"
                onClick={() => retryFailed(phase.slug)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm hover:bg-primary/90 active:scale-95 transition-all"
              >
                Open {IMAGE_TOOLS.find((t) => t.slug === phase.slug)?.title ?? 'tool'}
              </button>
            </div>
          </div>
        )}
      </div>
    </ImageToolNavContext.Provider>
  );
}

/**
 * DynamicToolSlot — one embedded tool client. Mounts the client via dynamic
 * import on first visit; stays mounted (hidden + inert) while inactive so
 * switching back restores its exact state with zero loading.
 */
function DynamicToolSlot({
  def,
  active,
  setRef,
}: {
  def: ImageToolDef;
  active: boolean;
  setRef: (el: HTMLDivElement | null) => void;
}) {
  const [Comp, setComp] = useState<ComponentType | null>(null);
  const loadRef = useRef(def.load);

  useEffect(() => {
    let alive = true;
    loadRef.current()
      .then((m) => { if (alive) setComp(() => m.default); })
      .catch(() => { /* the readiness poll's failsafe card takes over */ });
    return () => { alive = false; };
  }, []);

  return (
    <div
      ref={setRef}
      className={'absolute inset-0 flex ' + (active ? '' : 'hidden')}
      aria-hidden={active ? undefined : true}
      inert={active ? undefined : true}
    >
      {Comp ? <Comp /> : null}
    </div>
  );
}
