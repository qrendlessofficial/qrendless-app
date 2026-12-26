'use client';

/**
 * Crash Boundary — global React render-crash reporter with one-shot auto-retry.
 * ═══════════════════════════════════════════════════════════════════════════
 * Behavior contract (ZERO HARM):
 *   - Normal operation: renders children untouched — identical to before.
 *   - A render crash is REPORTED to the crash monitor (severity: fatal) with
 *     the component stack, then the subtree is retried ONCE (transient errors
 *     — e.g. a hiccup during hydration — usually recover on re-render).
 *   - If the crash repeats, a minimal standalone fallback is shown instead of
 *     a white screen (previously there was no recovery at all).
 *
 * The retry-then-fallback pattern prevents infinite error loops: max 1 retry,
 * then fallback. Reporting is fire-and-forget (never blocks rendering).
 * ═══════════════════════════════════════════════════════════════════════════
 */

import React from 'react';
import { reportCrash } from '@/lib/crash/capture';

interface CrashBoundaryProps {
  children: React.ReactNode;
}

interface CrashBoundaryState {
  hasError: boolean;
  attempts: number;
}

export class CrashBoundary extends React.Component<CrashBoundaryProps, CrashBoundaryState> {
  state: CrashBoundaryState = { hasError: false, attempts: 0 };

  static getDerivedStateFromError(): Partial<CrashBoundaryState> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // Report (fire-and-forget, self-silenced inside the capture agent).
    try {
      const componentStack = info?.componentStack || '';
      reportCrash({
        type: 'boundary',
        severity: 'fatal',
        message: error?.message || String(error || 'Unknown render crash'),
        stack: [error?.stack, '--- React component stack ---', componentStack]
          .filter(Boolean)
          .join('\n'),
        component: CrashBoundary.firstComponent(componentStack),
      });
    } catch {
      /* never re-crash from reporting */
    }

    // One automatic retry (no loop: attempts only ever increments).
    if (this.state.attempts < 1) {
      this.setState((s) => ({ hasError: false, attempts: s.attempts + 1 }));
    }
  }

  /** First meaningful component name from the React component stack. */
  private static firstComponent(componentStack: string): string {
    if (!componentStack) return '';
    for (const line of componentStack.split('\n')) {
      const trimmed = line.trim();
      if (trimmed && !/in CrashBoundary|in ErrorBoundary/i.test(trimmed)) {
        return trimmed.replace(/^in\s+/, '').slice(0, 120);
      }
    }
    return '';
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-[60vh] flex items-center justify-center p-6"
          role="alert"
          aria-live="assertive"
        >
          <div className="max-w-sm w-full text-center border rounded-xl p-6 bg-card">
            <div aria-hidden="true" className="mx-auto mb-3 h-10 w-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center font-bold text-lg">!</div>
            <h1 className="text-lg font-semibold mb-2">Something went wrong</h1>
            <p className="text-sm text-muted-foreground mb-4">
              The page hit an unexpected error. It has been logged automatically.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex h-10 px-4 items-center justify-center rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
