'use client';

import { useState } from 'react';
import { ArrowLeft, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ContactUsContent } from '@/components/shared/LegalContent';

function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;

    try {
      const existing = JSON.parse(localStorage.getItem('qrendless-contact-submissions') || '[]');
      localStorage.setItem(
        'qrendless-contact-submissions',
        JSON.stringify([...existing, { name, email, message, timestamp: new Date().toISOString() }])
      );
    } catch {
      // localStorage unavailable, ignore
    }

    setSubmitted(true);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <section className="p-4 rounded-lg bg-muted/50 border border-border/30">
      <h3 className="text-foreground font-bold text-lg mb-3">Send Us a Message</h3>

      {submitted ? (
        <div className="flex items-center gap-2 py-4">
          <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
          <p className="text-sm text-emerald-600 font-medium">Message sent! We&apos;ll get back to you soon.</p>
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
              className="bg-background"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contact-message" className="text-sm text-foreground font-medium">Message</Label>
            <Textarea
              id="contact-message"
              placeholder="How can we help?"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              rows={4}
              className="bg-background"
            />
          </div>
          <Button type="submit" className="w-full sm:w-auto">
            Send Message
          </Button>
          <p className="text-xs text-muted-foreground pt-1">
            We typically respond within 48 hours. For urgent matters, email us directly at support@qrendless.pro
          </p>
        </form>
      )}
    </section>
  );
}

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="shrink-0 border-b border-border/40 bg-background/95 backdrop-blur-md">
        <div className="mx-auto max-w-4xl flex items-center gap-3 px-4 sm:px-6 h-14 sm:h-16">
          <Button variant="ghost" size="sm" asChild className="gap-1.5 text-muted-foreground hover:text-foreground shrink-0 -ml-1">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              <span className="text-sm font-medium">Back to Home</span>
            </Link>
          </Button>
        </div>
      </header>
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6 sm:py-10 pb-[max(2rem,env(safe-area-inset-bottom)+2rem)]">
          <ContactUsContent contactForm={<ContactForm />} />
          <div className="mt-10 pt-6 border-t border-border/20 text-center">
            <p className="text-[11px] text-muted-foreground/40">
              © {new Date().getFullYear()} QREndless by Digital Tools Inc. All rights reserved.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
