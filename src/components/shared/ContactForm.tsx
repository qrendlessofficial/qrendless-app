'use client';

/**
 * ContactForm — Full Spam Protection Stack
 * ─────────────────────────────────────────────────────────────────────────────
 * Security layers (same approach as Stripe, Vercel, Cloudflare):
 *   1. Cloudflare Turnstile (free CAPTCHA — stops bots that submit once slowly)
 *   2. Honeypot (hidden field — catches laziest bots without Turnstile)
 *   3. Per-IP rate limit (3/hour — stops flood from one IP)
 *   4. Per-email rate limit (2/hour — stops rotation across IPs)
 *
 * Turnstile is FREE and UNLIMITED — made by Cloudflare, not a third party.
 * No reCAPTCHA, no Google tracking, no privacy concerns.
 *
 * Setup:
 *   1. Go to https://dash.cloudflare.com → Turnstile → Add Site
 *   2. Add qrendless.pro as the domain
 *   3. Copy Site Key → set as NEXT_PUBLIC_TURNSTILE_SITE_KEY in .env
 *   4. Copy Secret Key → set as TURNSTILE_SECRET_KEY in Cloudflare Pages env vars
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { CheckCircle, AlertCircle, Loader2, Send, ShieldCheck } from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { trackContactSubmit } from '@/lib/analytics';

// Turnstile site key — public (safe to expose).
// Falls back to hardcoded key if env var is not set (ensures widget always shows).
// Get yours at: https://dash.cloudflare.com → Turnstile → Add Site
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '0x4AAAAAAEotJEPDIMnOPTPK';

// Turnstile widget ID for reset/cleanup
let turnstileWidgetId: string | null = null;

export function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  // If no Turnstile site key is configured, the form is immediately ready
  // (honeypot + rate limits still protect) — computed at init so the loader
  // effect below never needs a synchronous setState.
  const [turnstileReady, setTurnstileReady] = useState<boolean>(!TURNSTILE_SITE_KEY);
  const turnstileContainerRef = useRef<HTMLDivElement>(null);

  // ─── Render Turnstile widget ────────────────────────────────────
  // Declared BEFORE the loader effect below (the effect calls it when the
  // script is already cached — declaring it after triggered the
  // "accessed before it is declared" lint error).
  const renderTurnstile = useCallback(() => {
    if (!window.turnstile || !turnstileContainerRef.current || turnstileWidgetId) return;

    turnstileWidgetId = window.turnstile.render(turnstileContainerRef.current, {
      sitekey: TURNSTILE_SITE_KEY,
      theme: 'light',
      callback: (token: string) => {
        setTurnstileToken(token);
        setTurnstileReady(true);
      },
      'expired-callback': () => {
        setTurnstileToken(null);
        setTurnstileReady(false);
      },
      'error-callback': () => {
        setTurnstileToken(null);
        setTurnstileReady(false);
      },
    });
  }, []);

  // ─── Load Turnstile script ──────────────────────────────────────────────
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) {
      // No site key configured — ready state was initialized to true above.
      return;
    }

    // Check if script already loaded
    if (window.turnstile) {
      renderTurnstile();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    script.async = true;
    script.defer = true;
    script.onload = () => renderTurnstile();
    document.head.appendChild(script);

    return () => {
      // Cleanup widget on unmount
      if (window.turnstile && turnstileWidgetId) {
        try {
          window.turnstile.remove(turnstileWidgetId);
        } catch {}
        turnstileWidgetId = null;
      }
    };
  }, [renderTurnstile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;

    // Check Turnstile (if configured)
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setStatus('error');
      setErrorMsg('Please complete the security check above.');
      return;
    }

    setStatus('sending');
    setErrorMsg('');

    try {
      const res = await fetch('/api/contact/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
          honeypot: '',  // Anti-spam: bots fill hidden fields, humans don't
          turnstileToken: turnstileToken || undefined,  // Turnstile token for server verification
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setStatus('success');
        trackContactSubmit();
        setName('');
        setEmail('');
        setMessage('');

        // Reset Turnstile for next submission
        if (window.turnstile && turnstileWidgetId) {
          try {
            window.turnstile.reset(turnstileWidgetId);
          } catch {}
          setTurnstileToken(null);
          setTurnstileReady(false);
        }
      } else {
        setStatus('error');
        setErrorMsg(data.error || 'Something went wrong. Please try again.');

        // Reset Turnstile on error (token may be consumed)
        if (window.turnstile && turnstileWidgetId) {
          try {
            window.turnstile.reset(turnstileWidgetId);
          } catch {}
          setTurnstileToken(null);
          setTurnstileReady(false);
        }
      }
    } catch {
      setStatus('error');
      setErrorMsg('Network error. Please check your connection and try again, or email us at hello@qrendless.pro');
    }
  };

  return (
    <section className="bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-xl min-w-0">
      <h2 className="text-2xl font-black uppercase tracking-tighter text-foreground mb-5">Send Us a Message</h2>

      {status === 'success' ? (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/30">
          <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-emerald-600 font-medium">Message sent successfully!</p>
            <p className="text-xs text-muted-foreground mt-1">We&apos;ll get back to you within 48 hours.</p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Honeypot — hidden field for spam protection. Humans never see it. */}
          <div className="absolute -left-[9999px]" aria-hidden="true">
            <input type="text" name="honeypot" tabIndex={-1} autoComplete="off" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contact-name" className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground">Name</Label>
            <Input
              id="contact-name"
              type="text"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              disabled={status === 'sending'}
              className="h-12 rounded-2xl bg-muted/30 border-border text-base sm:text-sm font-bold placeholder:text-muted-foreground/60 focus-visible:ring-primary-500/30"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contact-email" className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground">Email</Label>
            <Input
              id="contact-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={status === 'sending'}
              className="h-12 rounded-2xl bg-muted/30 border-border text-base sm:text-sm font-bold placeholder:text-muted-foreground/60 focus-visible:ring-primary-500/30"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contact-message" className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground">Message</Label>
            <Textarea
              id="contact-message"
              placeholder="How can we help? (min 10 characters)"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              minLength={10}
              rows={5}
              disabled={status === 'sending'}
              className="rounded-2xl bg-muted/30 border-border text-base sm:text-sm font-medium placeholder:text-muted-foreground/60 focus-visible:ring-primary-500/30 min-h-[120px]"
            />
          </div>

          {/* ─── Cloudflare Turnstile (free CAPTCHA) ─── */}
          {TURNSTILE_SITE_KEY && (
            <div className="space-y-1.5">
              <div ref={turnstileContainerRef} className="min-h-[65px]"></div>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <ShieldCheck className="h-3 w-3" />
                Protected by Cloudflare Turnstile — no tracking, no cookies
              </p>
            </div>
          )}

          {status === 'error' && (
            <div className="flex items-start gap-2 p-3 rounded-2xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/30">
              <AlertCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm text-red-600 dark:text-red-400">{errorMsg}</p>
            </div>
          )}

          <Button
            type="submit"
            className="w-full sm:w-auto min-h-[48px] px-7 py-3.5 rounded-2xl text-xs font-black uppercase tracking-widest shadow-lg shadow-primary-500/20"
            disabled={status === 'sending' || (TURNSTILE_SITE_KEY && !turnstileReady)}
          >
            {status === 'sending' ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Send Message
              </>
            )}
          </Button>
          <p className="text-xs text-muted-foreground pt-1">
            We typically respond within 48 hours. For urgent matters, email us directly at hello@qrendless.pro
          </p>
          <p className="text-xs text-muted-foreground">
            We delete contact submissions permanently within 90 days; never used for marketing. See our privacy policy for what is stored (name, email, message, IP for abuse prevention).
          </p>
        </form>
      )}
    </section>
  );
}

// ─── TypeScript declarations for Turnstile ─────────────────────────────────
declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: {
        sitekey: string;
        theme?: 'light' | 'dark' | 'auto';
        callback?: (token: string) => void;
        'expired-callback'?: () => void;
        'error-callback'?: () => void;
      }) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}
