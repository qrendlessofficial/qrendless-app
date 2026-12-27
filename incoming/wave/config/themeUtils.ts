import { STORAGE_KEYS } from './brandConfig';
import { THEME_TRANSITION_LOCK } from './designTokens';

interface ViewTransitionLike {
  finished: Promise<void>;
  ready: Promise<void>;
  updateCallbackDone: Promise<void>;
  skipTransition?: () => void;
}

type DocumentWithVT = Document & {
  startViewTransition?: (updateCallback: () => void | Promise<void>) => ViewTransitionLike;
};

let activeTransition: ViewTransitionLike | null = null;
let fallbackTimer: number | null = null;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  );
}

export function applyThemeInstant(isDark: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', isDark);
  try {
    localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
  } catch {
    // Ignore storage quota/privacy errors
  }
}

/**
 * Transitions the app between light and dark themes with an instant-feeling,
 * GPU-composited liquid cross-fade (View Transitions API) and a clean
 * synchronized CSS fallback for browsers without View Transitions support.
 */
export function runThemeTransitionWave(nextIsDark: boolean, applyState: () => void): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    applyState();
    return;
  }

  const root = document.documentElement;

  if (prefersReducedMotion()) {
    applyThemeInstant(nextIsDark);
    applyState();
    return;
  }

  const doc = document as DocumentWithVT;

  // Cancel any in-flight transition cleanly so rapid toggles never stall
  if (activeTransition) {
    try {
      activeTransition.skipTransition?.();
    } catch {
      // Safe to ignore
    }
    activeTransition = null;
  }
  if (fallbackTimer !== null) {
    window.clearTimeout(fallbackTimer);
    fallbackTimer = null;
  }

  // Primary path: GPU-composited View Transition cross-fade (zero per-node lag)
  if (typeof doc.startViewTransition === 'function' && document.visibilityState === 'visible') {
    root.classList.remove(THEME_TRANSITION_LOCK.activeClass);
    root.classList.add(THEME_TRANSITION_LOCK.vtClass);

    let vt: ViewTransitionLike | null = null;
    try {
      vt = doc.startViewTransition(() => {
        applyThemeInstant(nextIsDark);
        applyState();
      });
    } catch {
      root.classList.remove(THEME_TRANSITION_LOCK.vtClass);
      applyThemeInstant(nextIsDark);
      applyState();
      return;
    }

    activeTransition = vt;
    const cleanup = () => {
      if (activeTransition === vt) {
        activeTransition = null;
        root.classList.remove(THEME_TRANSITION_LOCK.vtClass);
      }
    };
    vt.finished.then(cleanup, cleanup);
    return;
  }

  // Fallback path: force transition styles to commit before toggling .dark
  root.classList.add(THEME_TRANSITION_LOCK.activeClass);
  void root.offsetWidth;
  applyThemeInstant(nextIsDark);
  applyState();

  fallbackTimer = window.setTimeout(() => {
    root.classList.remove(THEME_TRANSITION_LOCK.activeClass);
    fallbackTimer = null;
  }, THEME_TRANSITION_LOCK.durationMs + 40);
}

export function cleanupThemeTransitionClasses(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  if (fallbackTimer !== null) {
    window.clearTimeout(fallbackTimer);
    fallbackTimer = null;
  }
  document.documentElement.classList.remove(
    THEME_TRANSITION_LOCK.activeClass,
    THEME_TRANSITION_LOCK.vtClass
  );
}
