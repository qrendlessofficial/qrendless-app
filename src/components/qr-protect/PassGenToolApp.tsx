'use client';

/**
 * QREndless — Standalone Password Generator Tool
 *
 * Completely separated from the Password Protect tool.
 * Generates secure passwords with configurable length and character sets.
 *
 * All randomness from crypto.getRandomValues() — no Math.random().
 */

import {
  useState,
  useCallback,
  Component,
  type ReactNode,
} from 'react';
import { usePassGenToolStore } from '@/lib/passgen-tool-store';
import {
  generatePassword,
  PASSWORD_PRESETS,
  type CharsetKey,
  type PasswordStrength,
} from '@/lib/password-utils';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import {
  KeyRound,
  RefreshCw,
  Copy,
  Check,
  Zap,
  Shield,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  RotateCcw,
  AlertTriangle,
  Lock,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

const CHARSET_LABELS: Record<CharsetKey, string> = {
  lowercase: 'abc',
  uppercase: 'ABC',
  numbers: '123',
  symbols: '!@#',
};

// ─── Error Boundary ────────────────────────────────────────────────────────

class PageErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center space-y-3">
            <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto" />
            <p className="text-sm text-muted-foreground">Something went wrong. Try refreshing.</p>
            <Button variant="outline" size="sm" onClick={() => this.setState({ hasError: false })}>Retry</Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════════════════════════

export default function PassGenToolApp() {
  const generatedPassword = usePassGenToolStore((s) => s.generatedPassword);
  const setGeneratedPassword = usePassGenToolStore((s) => s.setGeneratedPassword);
  const pwLength = usePassGenToolStore((s) => s.pwLength);
  const setPwLength = usePassGenToolStore((s) => s.setPwLength);
  const pwCharsets = usePassGenToolStore((s) => s.pwCharsets);
  const setPwCharsets = usePassGenToolStore((s) => s.setPwCharsets);
  const resetAll = usePassGenToolStore((s) => s.resetAll);

  const [copied, setCopied] = useState(false);
  const [strength, setStrength] = useState<PasswordStrength | null>(null);
  const [showReset, setShowReset] = useState(false);

  const handleGenerate = useCallback(() => {
    const result = generatePassword({
      length: pwLength,
      charsets: pwCharsets as Record<CharsetKey, boolean>,
    });
    setGeneratedPassword(result.password);
    setStrength(result.strength);
  }, [pwLength, pwCharsets, setGeneratedPassword]);

  const handleCopy = useCallback(async () => {
    if (!generatedPassword) return;
    try {
      await navigator.clipboard.writeText(generatedPassword);
      setCopied(true);
      toast.success('Password copied');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.warn('[PassGenToolApp] copy failed:', error);
      toast.error('Failed to copy');
    }
  }, [generatedPassword]);

  const handleCharsetToggle = useCallback(
    (key: CharsetKey) => {
      const current = { ...pwCharsets };
      const activeCount = Object.values(current).filter(Boolean).length;
      if (current[key] && activeCount <= 1) {
        toast.error('At least one character type must be selected');
        return;
      }
      current[key] = !current[key];
      setPwCharsets(current);
    },
    [pwCharsets, setPwCharsets]
  );

  const handleReset = useCallback(() => {
    resetAll();
    setShowReset(false);
  }, [resetAll]);

  const StrengthIcon = strength
    ? strength.score >= 4
      ? ShieldCheck
      : strength.score >= 3
        ? Shield
        : strength.score >= 2
          ? ShieldAlert
          : ShieldX
    : ShieldX;

  // Show SEO hero only in initial state
  const isInitialState = !generatedPassword;

  return (
    <PageErrorBoundary>
      <div className="flex-1 min-h-0 flex flex-col bg-background text-foreground overflow-hidden">
        {/* ─── SEO Hero H1 (initial state only) ─── */}
        {isInitialState && (
          <section className="py-8 sm:py-12 px-4 sm:px-6 bg-gradient-to-b from-background to-muted/30">
            <div className="mx-auto max-w-7xl text-center">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground mb-3">
                Password Generator
              </h1>
              <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
                Generate cryptographically secure passwords with customizable length and character sets. All randomness from crypto.getRandomValues() — no Math.random(). 100% browser-based.
              </p>
            </div>
          </section>
        )}

        {/* ─── Tool Title Bar ─── */}
        <div className="shrink-0 px-3 sm:px-4 lg:px-5 pt-2 sm:pt-3 pb-1">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg">
              <KeyRound className="h-4 w-4 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-bold text-foreground">Password Generator</h2>
              <p className="text-[10px] sm:text-[9px] text-muted-foreground truncate">Cryptographic password generation</p>
            </div>
            <div className="flex-1" />
            <div className="hidden sm:flex items-center gap-1.5">
              <Badge variant="secondary" className="text-[10px] sm:text-[9px] gap-0.5 px-1.5">
                <Lock className="h-2.5 w-2.5 text-primary" /> Crypto Secure
              </Badge>
            </div>
            {/* Reset button */}
            {!showReset ? (
              <Button variant="ghost" size="icon" onClick={() => setShowReset(true)}
                className="h-9 w-9 sm:h-7 sm:w-7 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0">
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <div className="flex items-center gap-1">
                <Button variant="destructive" size="sm" onClick={handleReset} className="min-h-[44px] h-11 sm:h-6 text-[11px] sm:text-[10px] px-3 sm:px-2">Yes</Button>
                <Button variant="ghost" size="sm" onClick={() => setShowReset(false)} className="min-h-[44px] h-11 sm:h-6 text-[11px] sm:text-[10px] px-3 sm:px-2">No</Button>
              </div>
            )}
          </div>
        </div>

        {/* ─── Main Content ─── */}
        <main className="flex-1 min-h-0 flex flex-col lg:flex-row gap-0 overflow-hidden">
          {/* Left Panel: Form */}
          <div className="w-full lg:w-[420px] xl:w-[460px] shrink-0 overflow-y-auto scrollbar-none p-3 sm:p-4 lg:p-5 space-y-3 lg:space-y-4">
            {/* Generated Password Display */}
            <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
                <KeyRound className="h-3.5 w-3.5 text-primary dark:text-foreground" />
                <span className="text-xs font-semibold">Generated Password</span>
              </div>
              <div className="p-4 space-y-3">
                <div className="relative">
                  <div className="rounded-lg border border-border bg-muted/30 p-3 pr-20 min-h-[44px] flex items-center">
                    <code className="text-sm font-mono break-all select-all leading-relaxed">
                      {generatedPassword || 'Click Generate to create a password'}
                    </code>
                  </div>
                  <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                    <Button variant="ghost" size="icon" className="h-9 w-9 sm:h-7 sm:w-7 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0" onClick={handleCopy} disabled={!generatedPassword}>
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    </Button>
                    <Button variant="ghost" size="icon" className="h-9 w-9 sm:h-7 sm:w-7 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0" onClick={handleGenerate}>
                      <RefreshCw className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Strength Meter */}
                <AnimatePresence>
                  {strength && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-2">
                      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                        <motion.div initial={{ width: 0 }} animate={{ width: `${strength.percent}%` }} className="h-full rounded-full transition-colors" style={{ backgroundColor: strength.color }} />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <StrengthIcon className="h-3.5 w-3.5" style={{ color: strength.color }} />
                          <span className="text-xs font-medium" style={{ color: strength.color }}>{strength.label}</span>
                        </div>
                        <span className="text-[10px] text-muted-foreground">{strength.entropy} bits · {strength.crackTime} to crack</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Configuration */}
            <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
              <div className="flex items-center px-4 py-2.5 border-b border-border/30">
                <span className="text-xs font-semibold">Configuration</span>
              </div>
              <div className="p-4 space-y-5">
                {/* Length Slider */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">Length</Label>
                    <Badge variant="secondary" className="text-[10px] tabular-nums px-1.5">{pwLength}</Badge>
                  </div>
                  <Slider value={[pwLength]} onValueChange={([v]) => setPwLength(v)} min={4} max={64} step={1} className="w-full" />
                  <div className="flex justify-between text-[10px] sm:text-[9px] text-muted-foreground/50">
                    <span>4</span><span>16</span><span>32</span><span>64</span>
                  </div>
                </div>

                {/* Charset Toggles */}
                <div className="space-y-2">
                  <Label className="text-xs">Character Types</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(CHARSET_LABELS) as CharsetKey[]).map((key) => (
                      <button
                        key={key}
                        onClick={() => handleCharsetToggle(key)}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-all active:scale-95 ${
                          pwCharsets[key]
                            ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                            : 'border-border/50 bg-muted/20 text-muted-foreground'
                        }`}
                      >
                        <div className={`h-5 w-5 sm:h-4 sm:w-4 rounded border flex items-center justify-center text-[10px] sm:text-[8px] transition-colors ${
                          pwCharsets[key] ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-border'
                        }`}>
                          {pwCharsets[key] && <Check className="h-2.5 w-2.5" />}
                        </div>
                        <span className="font-mono text-[11px] sm:text-[10px]">{CHARSET_LABELS[key]}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Presets */}
            <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
              <div className="flex items-center px-4 py-2.5 border-b border-border/30">
                <span className="text-xs font-semibold">Quick Presets</span>
              </div>
              <div className="p-3">
                <div className="grid grid-cols-1 gap-1.5">
                  {PASSWORD_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      onClick={() => {
                        setPwLength(preset.options.length);
                        setPwCharsets(preset.options.charsets as Record<string, boolean>);
                      }}
                      className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2 text-left hover:bg-accent/50 transition-all active:scale-[0.98]"
                    >
                      <div>
                        <span className="text-xs font-medium">{preset.name}</span>
                        <span className="text-[11px] sm:text-[10px] text-muted-foreground ml-2">{preset.description}</span>
                      </div>
                      <Zap className="h-3 w-3 text-amber-500 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Generate Button */}
            <Button
              onClick={handleGenerate}
              className="w-full h-12 text-sm font-semibold gap-2 bg-primary text-primary-foreground shadow-lg shadow-primary/25"
              size="lg"
            >
              <RefreshCw className="h-4 w-4" /> Generate Password
            </Button>
          </div>

          {/* Divider */}
          <div className="hidden lg:block w-px bg-border/20 shrink-0" />

          {/* Right Panel: Info */}
          <div className="flex-1 min-w-0 overflow-y-auto scrollbar-none p-3 sm:p-4 lg:p-5 space-y-3 lg:space-y-4">
            <div className="rounded-xl border border-border/40 bg-muted/10 p-5 max-w-md mx-auto w-full">
              <div className="flex items-center gap-2 mb-3">
                <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
                  <KeyRound className="h-4 w-4 text-primary-foreground" />
                </div>
                <span className="text-sm font-bold">Cryptographic Security</span>
              </div>
              <div className="space-y-2">
                {[
                  'All randomness from crypto.getRandomValues() — no Math.random()',
                  'Rejection sampling for uniform distribution',
                  'Fisher-Yates shuffle with crypto-grade randomness',
                  'Entropy calculation uses Shannon formula',
                  'Crack time estimates based on GPU attack benchmarks',
                ].map((text, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <ShieldCheck className="h-3 w-3 text-emerald-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-muted-foreground">{text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>

        {/* ─── Footer ─── */}
        <div className="shrink-0 px-3 sm:px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] border-t border-border/20">
          <div className="flex items-center justify-center gap-1.5 text-muted-foreground/40">
            <Lock className="h-2.5 w-2.5" />
            <p className="text-[10px] sm:text-[9px]">crypto.getRandomValues() · Rejection Sampling · Fisher-Yates · 100% Client-Side</p>
          </div>
        </div>
      </div>
    </PageErrorBoundary>
  );
}
