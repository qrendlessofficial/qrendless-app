'use client';

import { useCallback, useState } from 'react';
import { useProtectStore } from '@/lib/qr-protect-store';
import {
  generatePassword,
  calculateStrength,
  PASSWORD_PRESETS,
  type CharsetKey,
  type PasswordStrength,
} from '@/lib/password-utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

const CHARSET_LABELS: Record<CharsetKey, string> = {
  lowercase: 'abc',
  uppercase: 'ABC',
  numbers: '123',
  symbols: '!@#',
};

export function PasswordGenerator() {
  const {
    generatedPassword,
    setGeneratedPassword,
    pwLength,
    setPwLength,
    pwCharsets,
    setPwCharsets,
  } = useProtectStore();

  const [copied, setCopied] = useState(false);
  const [strength, setStrength] = useState<PasswordStrength | null>(null);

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
      console.warn('[PasswordGenerator] copy failed:', error);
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

  const handleUsePassword = useCallback(() => {
    if (!generatedPassword) return;
    useProtectStore.getState().setEncryptPassword(generatedPassword);
    useProtectStore.getState().setActiveTab('encrypt');
    toast.success('Password applied to Encrypt tab');
  }, [generatedPassword]);

  const StrengthIcon = strength
    ? strength.score >= 4
      ? ShieldCheck
      : strength.score >= 3
      ? Shield
      : strength.score >= 2
      ? ShieldAlert
      : ShieldX
    : ShieldX;

  return (
    <div className="flex flex-col gap-4">
      {/* Generated Password Display */}
      <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
          <KeyRound className="h-3.5 w-3.5 text-primary dark:text-foreground" />
          <span className="text-xs font-semibold">Generated Password</span>
        </div>
        <div className="p-4 space-y-3">
          {/* Password Display */}
          <div className="relative">
            <div className="rounded-lg border border-border bg-muted/30 p-3 pr-20 min-h-[44px] flex items-center">
              <code className="text-sm font-mono break-all select-all leading-relaxed">
                {generatedPassword || 'Click Generate to create a password'}
              </code>
            </div>
            <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 sm:h-7 sm:w-7 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0"
                onClick={handleCopy}
                disabled={!generatedPassword}
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 sm:h-7 sm:w-7 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0"
                onClick={handleGenerate}
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Strength Meter */}
          <AnimatePresence>
            {strength && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-2"
              >
                <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${strength.percent}%` }}
                    className="h-full rounded-full transition-colors"
                    style={{ backgroundColor: strength.color }}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <StrengthIcon className="h-3.5 w-3.5" style={{ color: strength.color }} />
                    <span className="text-xs font-medium" style={{ color: strength.color }}>
                      {strength.label}
                    </span>
                  </div>
                  <span className="text-[11px] sm:text-[10px] text-muted-foreground">
                    {strength.entropy} bits · {strength.crackTime} to crack
                  </span>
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
              <Badge variant="secondary" className="text-[11px] sm:text-[10px] tabular-nums px-1.5">
                {pwLength}
              </Badge>
            </div>
            <Slider
              value={[pwLength]}
              onValueChange={([v]) => setPwLength(v)}
              min={4}
              max={64}
              step={1}
              className="w-full"
            />
            <div className="flex justify-between text-[10px] sm:text-[9px] text-muted-foreground/50">
              <span>4</span>
              <span>16</span>
              <span>32</span>
              <span>64</span>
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
                  <div
                    className={`h-5 w-5 sm:h-4 sm:w-4 rounded border flex items-center justify-center text-[10px] sm:text-[8px] transition-colors ${
                      pwCharsets[key]
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : 'border-border'
                    }`}
                  >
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

      {/* Actions */}
      <div className="flex gap-2">
        <Button
          onClick={handleGenerate}
          className="flex-1 gap-2 bg-primary text-primary-foreground"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Generate
        </Button>
        <Button
          variant="outline"
          onClick={handleUsePassword}
          disabled={!generatedPassword}
          className="flex-1 gap-2"
        >
          <Shield className="h-3.5 w-3.5" />
          Use for Encrypt
        </Button>
      </div>
    </div>
  );
}
