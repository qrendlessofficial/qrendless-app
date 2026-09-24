'use client';

/**
 * SiteReviewBanner — TEMPORARY popup modal (5–10 day upgrade window)
 * ─────────────────────────────────────────────────────────────────────────────
 * Shows ONCE per browser session (using sessionStorage) on the homepage.
 * Collects anonymous user feedback: name (optional) + message (required, min 10
 * chars). POSTs to /api/site-reviews. Shows green "Thank you" state on success.
 *
 * Tear-down (after 5–10 days):
 *   1. Set `BANNER_ENABLED = false` below → banner stops showing immediately,
 *      no rebuild of dependencies needed (just save the file).
 *   2. Optional: delete this file + the API route + the `<SiteReviewBanner />`
 *      line in src/app/page.tsx + the SiteReview model in prisma/schema.prisma.
 *   3. Run `bun run db:push` to drop the table.
 *
 * UX:
 *  - Does NOT render on the server (returns null until mount) — avoids any
 *    hydration mismatch + keeps SSR output clean.
 *  - 1.5-second delay before showing so it doesn't flash on initial load.
 *  - Dismissable via "Maybe later" button, X button, or backdrop click.
 *  - Once dismissed or submitted, sets sessionStorage flag → won't reappear
 *    until the user closes their browser/tab and reopens.
 *
 * Security (client-side, supplements server-side):
 *  - Honeypot field "company" — visually hidden, bots fill it, server rejects.
 *  - maxLength on inputs (server also bounds).
 *  - No client-side secrets.
 */

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useScrollLockOn } from '@/lib/scroll';
import { X, Send, Loader2, CheckCircle2, Sparkles } from 'lucide-react';

// ─── KILL-SWITCH ────────────────────────────────────────────────────────────
// Flip to false to disable the banner immediately. After 5–10 days, set to
// false, then proceed with the full tear-down described in the file header.
const BANNER_ENABLED = true;

const SESSION_KEY = 'siteReviewDismissed';
const SHOW_DELAY_MS = 1500;

type SubmitState = 'idle' | 'submitting' | 'submitted' | 'error';

export default function SiteReviewBanner() {
  const [visible, setVisible] = useState(false);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [hp, setHp] = useState(''); // honeypot — should always be empty
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [error, setError] = useState<string | null>(null);

  // ─── Dismiss — declared early so Escape handler can reference it ──────────
  // (Avoids the "accessed before declared" react-hooks/immutability error.)
  function dismiss() {
    setVisible(false);
    try {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      /* ignore */
    }
  }

  // Mount-only effect — sets up session-storage check + delayed show.
  // visible starts false on both server and client (no hydration mismatch).
  // The first state update happens via setTimeout — not directly in effect.
  useEffect(() => {
    if (!BANNER_ENABLED) return;
    if (typeof window === 'undefined') return;
    try {
      const dismissed = window.sessionStorage.getItem(SESSION_KEY);
      if (dismissed) return;
    } catch {
      // sessionStorage unavailable (private mode etc.) — proceed with show
    }
    const t = setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  // Close on Escape key
  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible]);

  // Lock the real scroll container (not body) while modal is open.
  // Uses the project's sanctioned useScrollLockOn helper.
  useScrollLockOn(visible);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitState === 'submitting') return;
    setError(null);

    // Client-side validation (server also validates)
    if (message.trim().length < 10) {
      setError('Please write at least 10 characters so we can help.');
      return;
    }

    setSubmitState('submitting');
    try {
      const res = await fetch('/api/site-reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          message: message.trim(),
          page: typeof window !== 'undefined' ? window.location.pathname : '',
          hp, // honeypot — should be empty for real users
        }),
      });

      // Server returns 201 for both real success AND honeypot-trapped bots
      // (so bots don't know they were caught). Both paths show success UI.
      if (res.status === 201) {
        setSubmitState('submitted');
        try {
          window.sessionStorage.setItem(SESSION_KEY, '1');
        } catch {
          /* ignore */
        }
        // Auto-close after 2 seconds showing the success state
        setTimeout(() => {
          setVisible(false);
        }, 2000);
        return;
      }

      const data = await res.json().catch(() => ({}));
      setError(data.error || 'Could not submit. Please try again.');
      setSubmitState('error');
    } catch {
      setError('Network error. Please check your connection and try again.');
      setSubmitState('error');
    }
  }

  // ─── Render: nothing on server + before visible ───────────────────────────
  // Avoids hydration mismatch + keeps SSR output clean.
  if (!BANNER_ENABLED || !visible) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-banner-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={dismiss}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="relative w-full max-w-lg rounded-xl bg-background border border-border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Top accent strip */}
        <div className="h-1 bg-gradient-to-r from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to" />

        {/* Close X */}
        <button
          type="button"
          onClick={dismiss}
          className="absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors z-10"
          aria-label="Close review banner"
        >
          <X className="h-4 w-4" />
        </button>

        {submitState === 'submitted' ? (
          /* ─── Success state ─── */
          <div className="p-8 text-center">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 mb-3">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h2 className="text-base font-bold text-foreground mb-1">
              Thank you! 💜
            </h2>
            <p className="text-xs text-muted-foreground">
              We got your message. We'll fix it soon.
            </p>
          </div>
        ) : (
          /* ─── Form state ─── */
          <form onSubmit={handleSubmit} className="p-6 sm:p-7">
            <div className="mb-4 pr-8">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary mb-2">
                <Sparkles className="h-4 w-4" />
              </div>
              <h2
                id="review-banner-title"
                className="text-base sm:text-lg font-extrabold text-foreground mb-2 leading-tight"
              >
                💜 Thanks for using this site!
              </h2>
              <p className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed">
                We are making every tool better right now. If something does not
                work, is missing, feels slow, or has any other problem — tell
                us below. We read every message and fix things fast.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="review-name"
                  className="block text-xs font-medium text-foreground mb-1.5"
                >
                  Your name <span className="text-muted-foreground/70 font-normal">(you can leave this empty)</span>
                </label>
                <Input
                  id="review-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={100}
                  autoComplete="off"
                  placeholder="Type your name here, or stay anonymous"
                  className="h-10 text-sm"
                  disabled={submitState === 'submitting'}
                />
              </div>

              <div>
                <label
                  htmlFor="review-message"
                  className="block text-xs font-medium text-foreground mb-1.5"
                >
                  What's the problem? <span className="text-red-500">*</span>
                </label>
                <Textarea
                  id="review-message"
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    // Auto-grow: expand height to fit content, capped at 320px
                    const el = e.target;
                    el.style.height = 'auto';
                    el.style.height = `${Math.min(el.scrollHeight, 320)}px`;
                  }}
                  rows={6}
                  maxLength={5000}
                  required
                  placeholder={"Tell us what's wrong or what could be better.\n\nExamples you can write:\n• \"The PDF compressor shows an error on large files\"\n• \"The QR scanner can't read dark QR codes\"\n• \"The merger is slow when I add 10+ files\"\n• \"I wish there was a way to undo a step\""}
                  className="text-sm resize-none leading-relaxed"
                  style={{ minHeight: '140px' }}
                  disabled={submitState === 'submitting'}
                  autoFocus
                />
                <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>Min 10 characters · No login · No email</span>
                  <span className="tabular-nums">{message.length}/5000</span>
                </div>
              </div>

              {/* Honeypot — visually hidden but reachable to bots */}
              <input
                type="text"
                value={hp}
                onChange={(e) => setHp(e.target.value)}
                name="company"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="absolute opacity-0 -z-50 pointer-events-none h-0 w-0"
              />

              {error && (
                <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={dismiss}
                  className="text-xs h-9"
                  disabled={submitState === 'submitting'}
                >
                  Maybe later
                </Button>
                <Button
                  type="submit"
                  disabled={submitState === 'submitting'}
                  className="flex-1 h-9"
                >
                  {submitState === 'submitting' ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-1" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-1" />
                      Submit review
                    </>
                  )}
                </Button>
              </div>

              <p className="text-[10px] text-muted-foreground/70 text-center pt-1">
                Plain text only · Code &amp; images auto-stripped · 100% private
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
