'use client';

import { useState } from 'react';
import { CheckCircle, AlertCircle, Loader2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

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
      // Static export: no server-side API. Open the user's email client
      // with a pre-filled message to support@qrendless.pro.
      const subject = encodeURIComponent(`Contact from ${name.trim()}`);
      const body = encodeURIComponent(
        `Name: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}`
      );
      const mailtoUrl = `mailto:support@qrendless.pro?subject=${subject}&body=${body}`;

      // Open the mailto link
      window.location.href = mailtoUrl;

      // Mark as success after a short delay (the email client will open)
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
  };

  return (
    <section className="p-4 rounded-lg bg-muted/50 border border-border/30">
      <h3 className="text-foreground font-bold text-lg mb-3">Send Us a Message</h3>

      {status === 'success' ? (
        <div className="flex items-center gap-2 py-4">
          <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
          <div>
            <p className="text-sm text-emerald-600 font-medium">Email client opened!</p>
            <p className="text-xs text-muted-foreground mt-1">Please send the email from your client. We&apos;ll get back to you within 48 hours.</p>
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
                Opening email client...
              </>
            ) : (
              <>
                <Mail className="h-4 w-4 mr-2" />
                Send Message
              </>
            )}
          </Button>
          <p className="text-xs text-muted-foreground pt-1">
            This will open your email client with a pre-filled message. For urgent matters, email us directly at support@qrendless.pro
          </p>
        </form>
      )}
    </section>
  );
}
