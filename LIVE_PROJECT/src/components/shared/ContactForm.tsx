'use client';

import { useState } from 'react';
import { CheckCircle, AlertCircle, Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { trackContactSubmit } from '@/lib/analytics';

export function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;

    setStatus('sending');
    setErrorMsg('');

    try {
      // ─── Submit to API → SQLite (local) / D1 (production) ─────────────────
      // Data is stored in your database (local SQLite or Cloudflare D1).
      // View submissions via the admin panel or Cloudflare Dashboard.
      const res = await fetch('/api/contact/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
          honeypot: '',  // Anti-spam: bots fill hidden fields, humans don't
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setStatus('success');
        trackContactSubmit();
        setName('');
        setEmail('');
        setMessage('');
      } else {
        setStatus('error');
        setErrorMsg(data.error || 'Something went wrong. Please try again.');
      }
    } catch {
      setStatus('error');
      setErrorMsg('Network error. Please check your connection and try again, or email us at hello@qrendless.pro');
    }
  };

  return (
    <section className="p-4 rounded-lg bg-muted/50 border border-border/30">
      <h3 className="text-foreground font-bold text-lg mb-3">Send Us a Message</h3>

      {status === 'success' ? (
        <div className="flex items-center gap-2 py-4">
          <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
          <div>
            <p className="text-sm text-emerald-600 font-medium">Message sent successfully!</p>
            <p className="text-xs text-muted-foreground mt-1">We&apos;ll get back to you within 48 hours.</p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Honeypot — hidden field for spam protection. Humans never see it. */}
          <div className="absolute -left-[9999px]" aria-hidden="true">
            <input type="text" name="honeypot" tabIndex={-1} autoComplete="off" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contact-name" className="text-sm text-foreground font-medium">Name</Label>
            <Input
              id="contact-name"
              type="text"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              disabled={status === 'sending'}
              className="bg-background"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contact-email" className="text-sm text-foreground font-medium">Email</Label>
            <Input
              id="contact-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={status === 'sending'}
              className="bg-background"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contact-message" className="text-sm text-foreground font-medium">Message</Label>
            <Textarea
              id="contact-message"
              placeholder="How can we help? (min 10 characters)"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              minLength={10}
              rows={4}
              disabled={status === 'sending'}
              className="bg-background"
            />
          </div>

          {status === 'error' && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/30">
              <AlertCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm text-red-600 dark:text-red-400">{errorMsg}</p>
            </div>
          )}

          <Button
            type="submit"
            className="w-full sm:w-auto"
            disabled={status === 'sending'}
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
        </form>
      )}
    </section>
  );
}
