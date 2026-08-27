'use client';

import { useState, useEffect, useCallback } from 'react';
import { Inbox, RefreshCw, ChevronDown, ChevronUp, User, Mail, Clock, Trash2, Loader2, Reply, Send, X } from 'lucide-react';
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

  // Reply state
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [replyStatus, setReplyStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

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

  const handleReply = async (submission: Submission) => {
    if (!replyMessage.trim()) return;

    setSendingReply(true);
    setReplyStatus(null);

    try {
      const res = await fetch('/api/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: submission.email,
          toName: submission.name,
          replyMessage: replyMessage.trim(),
          originalMessage: submission.message,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setReplyStatus({ type: 'success', message: `Reply sent to ${submission.email}` });
        setReplyMessage('');
        setTimeout(() => {
          setReplyingTo(null);
          setReplyStatus(null);
        }, 3000);
      } else if (data.mailtoLink) {
        // v30: Fallback — open Gmail compose with clean mailto: link
        // The reply API returns a mailto: link when MailChannels is unavailable.
        // We open it in a new tab — Gmail opens with pre-filled subject + body.
        window.open(data.mailtoLink, '_blank');
        setReplyStatus({ type: 'success', message: 'Opening Gmail compose...' });
        setReplyMessage('');
        setTimeout(() => {
          setReplyingTo(null);
          setReplyStatus(null);
        }, 3000);
      } else {
        // v30: Generate a clean mailto: link locally as ultimate fallback
        const subject = `Re: Your message to Qrendless`;
        const body = [
          `Hi ${submission.name},`,
          ``,
          replyMessage.trim(),
          ``,
          `---`,
          `Your original message:`,
          submission.message,
          ``,
          `Best regards,`,
          `Qrendless Support Team`,
          `support@qrendless.pro`,
        ].join('\n');
        // v30: Use raw spaces (no encoding) for clean readability
        const mailtoLink = `mailto:${submission.email}?subject=${subject}&body=${body}`;
        window.open(mailtoLink, '_blank');
        setReplyStatus({ type: 'success', message: 'Opening Gmail compose...' });
        setReplyMessage('');
        setTimeout(() => {
          setReplyingTo(null);
          setReplyStatus(null);
        }, 3000);
      }
    } catch {
      // v30: Ultimate fallback — generate mailto: link locally
      const subject = `Re: Your message to Qrendless`;
      const body = `Hi ${submission.name},\n\n${replyMessage.trim()}\n\n---\nYour original message:\n${submission.message}\n\nBest regards,\nQrendless Support Team\nsupport@qrendless.pro`;
      const mailtoLink = `mailto:${submission.email}?subject=${subject}&body=${body}`;
      window.open(mailtoLink, '_blank');
      setReplyStatus({ type: 'success', message: 'Opening Gmail compose...' });
      setReplyMessage('');
      setTimeout(() => {
        setReplyingTo(null);
        setReplyStatus(null);
      }, 3000);
    } finally {
      setSendingReply(false);
    }
  };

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
              {isOpen ? 'View and reply to contact form submissions' : 'Click to view submitted messages'}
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
              Reply from <strong className="text-foreground">support@qrendless.pro</strong> — your Gmail stays private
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
                    onClick={() => {
                      setExpandedId(expandedId === sub.id ? null : sub.id);
                      if (expandedId === sub.id) {
                        setReplyingTo(null);
                        setReplyStatus(null);
                      }
                    }}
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

                      {/* Reply button */}
                      <div className="mt-3 flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (replyingTo === sub.id) {
                              setReplyingTo(null);
                              setReplyStatus(null);
                            } else {
                              setReplyingTo(sub.id);
                              setReplyMessage('');
                              setReplyStatus(null);
                            }
                          }}
                          className="h-7 text-xs gap-1.5"
                        >
                          {replyingTo === sub.id ? (
                            <>
                              <X className="h-3 w-3" />
                              Cancel
                            </>
                          ) : (
                            <>
                              <Reply className="h-3 w-3" />
                              Reply
                            </>
                          )}
                        </Button>
                        <div className="flex items-center gap-1">
                          <Trash2 className="h-3 w-3 text-muted-foreground/50" />
                          <span className="text-xs text-muted-foreground/50">
                            ID: {sub.id}
                          </span>
                        </div>
                      </div>

                      {/* Reply form */}
                      {replyingTo === sub.id && (
                        <div className="mt-3 space-y-2">
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Send className="h-3 w-3" />
                            <span>From: <strong className="text-foreground">support@qrendless.pro</strong></span>
                            <span className="text-muted-foreground/50">→</span>
                            <span>To: <strong className="text-foreground">{sub.email}</strong></span>
                          </div>
                          <textarea
                            value={replyMessage}
                            onChange={(e) => setReplyMessage(e.target.value)}
                            placeholder="Type your reply here..."
                            rows={3}
                            maxLength={5000}
                            className="w-full text-sm p-2.5 rounded-lg bg-background border border-border/50 focus:border-primary focus:outline-none resize-none placeholder:text-muted-foreground/50"
                          />
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground/50">
                              {replyMessage.length}/5000
                            </span>
                            <Button
                              size="sm"
                              onClick={() => handleReply(sub)}
                              disabled={!replyMessage.trim() || sendingReply}
                              className="h-7 text-xs gap-1.5"
                            >
                              {sendingReply ? (
                                <>
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                  Sending...
                                </>
                              ) : (
                                <>
                                  <Send className="h-3 w-3" />
                                  Send Reply
                                </>
                              )}
                            </Button>
                          </div>

                          {/* Reply status */}
                          {replyStatus && (
                            <div className={`text-xs p-2 rounded-lg ${
                              replyStatus.type === 'success'
                                ? 'bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20'
                                : 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                            }`}>
                              {replyStatus.message}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Storage info */}
          <div className="mt-3 p-3 rounded-lg bg-primary/5 border border-primary/10">
            <p className="text-xs text-muted-foreground leading-relaxed">
              <strong className="text-foreground">Email System</strong>
              <br />
              Incoming: <strong className="text-foreground">hello@qrendless.pro</strong> → your Gmail (private)
              <br />
              Replies: <strong className="text-foreground">support@qrendless.pro</strong> → user&apos;s email (professional)
              <br />
              Powered by Cloudflare Email Worker (free tier — 100 emails/day)
              <br />
              Your personal Gmail is <strong className="text-foreground">never exposed</strong> to users.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
