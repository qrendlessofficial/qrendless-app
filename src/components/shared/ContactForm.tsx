'use client';

import { useState } from 'react';
import { CheckCircle, AlertCircle, Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

// ─── Web3Forms Configuration ────────────────────────────────────────────────
// Web3Forms is a free form backend service that works with static sites.
// It stores submissions in their dashboard and forwards them to your email.
//
// How to get your free access key:
//   1. Go to https://web3forms.com
//   2. Enter your email (support@qrendless.pro)
//   3. You'll receive an access key via email
//   4. Set it as NEXT_PUBLIC_WEB3FORMS_KEY in your Cloudflare Pages environment variables
//      OR replace the placeholder below with your key
//
// Free plan: 250 submissions/month, email notifications, dashboard storage
// No server needed — works perfectly with static export!

const WEB3FORMS_KEY = process.env.NEXT_PUBLIC_WEB3FORMS_KEY || '';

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

    // ─── Web3Forms Submission ──────────────────────────────────────────────
    // If Web3Forms key is configured, submit to their API.
    // Otherwise, fall back to mailto: (opens email client).
    if (WEB3FORMS_KEY) {
      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            access_key: WEB3FORMS_KEY,
            name: name.trim(),
            email: email.trim(),
            message: message.trim(),
            subject: `New Contact from ${name.trim()} — QREndlessPro`,
            from_name: 'QREndlessPro Contact Form',
          }),
        });

        const data = await res.json();

        if (data.success) {
          setStatus('success');
          setName('');
          setEmail('');
          setMessage('');
        } else {
          setStatus('error');
          setErrorMsg(data.message || 'Something went wrong. Please try again.');
        }
      } catch {
        setStatus('error');
        setErrorMsg('Network error. Please check your connection and try again.');
      }
    } else {
      // ─── Fallback: mailto: ────────────────────────────────────────────────
      // No Web3Forms key configured — open email client instead.
      try {
        const subject = encodeURIComponent(`Contact from ${name.trim()}`);
        const body = encodeURIComponent(
          `Name: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}`
        );
        window.location.href = `mailto:support@qrendless.pro?subject=${subject}&body=${body}`;

        setTimeout(() => {
          setStatus('success');
          setName('');
          setEmail('');
          setMessage('');
        }, 500);
      } catch {
        setStatus('error');
        setErrorMsg('Could not open email client. Please email us directly at support@qrendless.pro');
      }
    }
  };

  return (
    <section className="p-4 rounded-lg bg-muted/50 border border-border/30">
      <h3 className="text-foreground font-bold text-lg mb-3">Send Us a Message</h3>

      {status === 'success' ? (
        <div className="flex items-center gap-2 py-4">
          <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
          <div>
            <p className="text-sm text-emerald-600 font-medium">
              {WEB3FORMS_KEY ? 'Message sent successfully!' : 'Email client opened!'}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {WEB3FORMS_KEY
                ? "We'll get back to you within 48 hours."
                : 'Please send the email from your client. We\'ll get back to you within 48 hours.'}
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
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
            {WEB3FORMS_KEY
              ? 'Your message will be sent securely. We typically respond within 48 hours.'
              : 'This will open your email client with a pre-filled message. For urgent matters, email us directly at support@qrendless.pro'}
          </p>
        </form>
      )}
    </section>
  );
}
