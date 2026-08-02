'use client';

import { useState, useEffect, useCallback } from 'react';
import { Inbox, RefreshCw, ChevronDown, ChevronUp, User, Mail, Clock, Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Submission {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
}

export function ContactSubmissions() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchSubmissions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/contact');
      if (res.ok) {
        const data = await res.json();
        setSubmissions(data.submissions || []);
      }
    } catch {
      // Silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchSubmissions();
    }
  }, [isOpen, fetchSubmissions]);

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <section className="p-4 rounded-lg bg-muted/50 border border-border/30">
      {/* ─── Header with toggle ──────────────────────────────────────────── */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-2">
          <Inbox className="h-5 w-5 text-primary shrink-0" />
          <div>
            <h3 className="text-foreground font-bold text-lg">Submitted Messages</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isOpen ? 'View all contact form submissions' : 'Click to view submitted messages'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {submissions.length > 0 && !isOpen && (
            <span className="inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 rounded-full bg-primary text-primary-foreground text-xs font-bold">
              {submissions.length}
            </span>
          )}
          {isOpen ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </button>

      {/* ─── Submissions List ────────────────────────────────────────────── */}
      {isOpen && (
        <div className="mt-4 space-y-3">
          {/* Refresh button */}
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Data stored in <strong className="text-foreground">local SQLite database</strong> (dev) or{' '}
              <strong className="text-foreground">Cloudflare D1</strong> (production)
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchSubmissions}
              disabled={loading}
              className="h-7 text-xs gap-1"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-sm text-muted-foreground">Loading...</span>
            </div>
          ) : submissions.length === 0 ? (
            <div className="text-center py-8">
              <Inbox className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No messages submitted yet</p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                Submit a message using the form above to see it here
              </p>
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
              {submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="p-3 rounded-lg bg-background border border-border/50 hover:border-border transition-colors"
                >
                  <button
                    onClick={() => setExpandedId(expandedId === sub.id ? null : sub.id)}
                    className="w-full text-left"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="text-sm font-medium text-foreground truncate">
                          {sub.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                        <Clock className="h-3 w-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatDate(sub.createdAt)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <Mail className="h-3 w-3 text-muted-foreground shrink-0" />
                      <span className="text-xs text-muted-foreground truncate">{sub.email}</span>
                    </div>
                  </button>

                  {expandedId === sub.id && (
                    <div className="mt-3 pt-3 border-t border-border/50">
                      <p className="text-sm text-foreground/80 whitespace-pre-wrap leading-relaxed">
                        {sub.message}
                      </p>
                      <div className="mt-2 flex items-center gap-1">
                        <Trash2 className="h-3 w-3 text-muted-foreground/50" />
                        <span className="text-xs text-muted-foreground/50">
                          ID: {sub.id}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Storage info */}
          <div className="mt-3 p-3 rounded-lg bg-primary/5 border border-primary/10">
            <p className="text-xs text-muted-foreground leading-relaxed">
              <strong className="text-foreground">Where is data stored?</strong>
              <br />
              <strong>Local dev:</strong> SQLite database at <code className="text-xs bg-muted px-1 py-0.5 rounded">db/custom.db</code>
              <br />
              <strong>Production:</strong> Cloudflare D1 database (view via Cloudflare Dashboard → D1)
              <br />
              <strong>Only 1 place:</strong> Yes — same data, same schema. In dev it&apos;s SQLite, in production it&apos;s D1. No third-party services involved.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
