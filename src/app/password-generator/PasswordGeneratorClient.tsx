'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Copy, RefreshCw, Check, Shield, Zap, Star, Globe, KeyRound, Eye, EyeOff } from 'lucide-react';

/**
 * Password Generator — cryptographically secure random passwords.
 * Uses `crypto.getRandomValues` (Web Crypto API) — never Math.random().
 * 100% browser-based: the generated password never leaves the device.
 */

const SETS = {
  upper: 'ABCDEFGHJKLMNPQRSTUVWXYZ',      // ambiguous I, O removed by default base; controlled by `excludeAmbiguous`
  lower: 'abcdefghijkmnpqrstuvwxyz',
  digits: '23456789',
  symbols: '!@#$%^&*-_=+?',
};
const AMBIGUOUS = /[Il1O0o]/g;

type Charset = 'upper' | 'lower' | 'digits' | 'symbols';

/** Unbiased random integer in [0, max) using crypto.getRandomValues. */
function secureRandomInt(max: number): number {
  const u32 = new Uint32Array(1);
  // Reject bias: keep only values below the largest multiple of max
  const limit = Math.floor(0xFFFFFFFF / max) * max;
  for (let i = 0; i < 64; i++) {
    crypto.getRandomValues(u32);
    if (u32[0] < limit) return u32[0] % max;
  }
  crypto.getRandomValues(u32);
  return u32[0] % max;
}

function generatePassword(opts: {
  length: number;
  upper: boolean; lower: boolean; digits: boolean; symbols: boolean;
  excludeAmbiguous: boolean;
}): string {
  let pool = '';
  const active: Charset[] = [];
  if (opts.upper) { pool += SETS.upper; active.push('upper'); }
  if (opts.lower) { pool += SETS.lower; active.push('lower'); }
  if (opts.digits) { pool += SETS.digits; active.push('digits'); }
  if (opts.symbols) { pool += SETS.symbols; active.push('symbols'); }
  if (opts.excludeAmbiguous) pool = pool.replace(AMBIGUOUS, '');
  if (!pool) return '';

  const chars = [...pool];
  // Guarantee at least one of each active set, then fill the rest at random
  const result: string[] = [];
  for (const set of active) {
    let s = SETS[set];
    if (opts.excludeAmbiguous) s = s.replace(AMBIGUOUS, '');
    if (s) result.push(s[secureRandomInt(s.length)]);
  }
  while (result.length < opts.length) {
    result.push(chars[secureRandomInt(chars.length)]);
  }
  // Shuffle (Fisher-Yates with secure RNG)
  for (let i = result.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result.slice(0, opts.length).join('');
}

function passwordStrength(pwd: string, opts: { upper: boolean; lower: boolean; digits: boolean; symbols: boolean }) {
  if (!pwd) return { score: 0, label: 'Empty', pct: 0, color: 'bg-muted' };
  let pool = 0;
  if (opts.upper) pool += 26;
  if (opts.lower) pool += 26;
  if (opts.digits) pool += 10;
  if (opts.symbols) pool += 26;
  if (pool === 0) return { score: 0, label: 'Empty', pct: 0, color: 'bg-muted' };
  // entropy = length * log2(pool)
  const entropy = pwd.length * Math.log2(pool);
  let label = 'Weak', color = 'bg-red-500', pct = 25;
  if (entropy >= 35) { label = 'Fair'; color = 'bg-amber-500'; pct = 50; }
  if (entropy >= 60) { label = 'Good'; color = 'bg-yellow-500'; pct = 70; }
  if (entropy >= 80) { label = 'Strong'; color = 'bg-emerald-500'; pct = 88; }
  if (entropy >= 120) { label = 'Very Strong'; color = 'bg-emerald-600'; pct = 100; }
  return { score: entropy, label, pct, color };
}

export default function PasswordGeneratorClient() {
  const [length, setLength] = useState(16);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(true);
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(true);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const regen = useCallback(() => {
    setPassword(generatePassword({ length, upper, lower, digits, symbols, excludeAmbiguous }));
    setCopied(false);
  }, [length, upper, lower, digits, symbols, excludeAmbiguous]);

  // Generate on mount + whenever any option changes
  useEffect(() => { regen(); }, [regen]);

  const handleCopy = useCallback(async () => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for non-secure contexts
      const ta = document.createElement('textarea');
      ta.value = password;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); setCopied(true); if (copyTimer.current) clearTimeout(copyTimer.current); copyTimer.current = setTimeout(() => setCopied(false), 1800); } catch { /* ignore */ }
      document.body.removeChild(ta);
    }
  }, [password]);

  const strength = passwordStrength(password, { upper, lower, digits, symbols });

  return (
    <GeneratorToolShell
      title="Password Generator"
      seoTitle="Password Generator"
      seoDescription="Generate strong, secure, random passwords with the Web Crypto API. Choose length (8-64), uppercase, lowercase, numbers, symbols. 100% browser-based, unlimited, no signup."
      features={[
        { icon: KeyRound, title: 'Cryptographically Secure', desc: 'Uses the Web Crypto API (`crypto.getRandomValues`) — never Math.random(). Each character is drawn from an unbiased secure RNG with Fisher-Yates shuffle.' },
        { icon: Shield, title: '100% Private', desc: 'Your password is generated and displayed entirely in your browser. Nothing is uploaded, logged, or sent to any server. No signup.' },
        { icon: Star, title: 'Strength Meter', desc: 'Live entropy-based strength rating (Weak → Very Strong). Tweak length and character sets and watch the strength bar update instantly.' },
        { icon: Globe, title: 'Fully Customizable', desc: 'Length 8-64, uppercase, lowercase, digits, symbols, exclude ambiguous chars (Il1O0). One click to copy, one click to regenerate.' },
      ]}
      faqs={[
        { q: 'Is this password generator safe to use?', a: 'Yes. Passwords are generated entirely in your browser using `crypto.getRandomValues`, the same cryptographic primitive browsers use for TLS. The password never leaves your device — no network request is made.' },
        { q: 'Why not Math.random()?', a: 'Math.random() is not cryptographically secure — its output can be predicted. The Web Crypto API draws from the operating system CSPRNG, which is unpredictable and suitable for passwords and secrets.' },
        { q: 'How long should my password be?', a: 'Aim for at least 16 characters with all four character sets enabled — that gives ~100 bits of entropy, which is "Very Strong" and resistant to brute force for the foreseeable future.' },
        { q: 'What does "exclude ambiguous characters" do?', a: 'It removes characters that look similar (uppercase I, lowercase l, digit 1, uppercase O, digit 0, lowercase o) so the password is easier to read and type.' },
        { q: 'Is there a daily limit?', a: 'No. Generate as many passwords as you want, any time, on any device. The tool is 100% free with no signup and no limit.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Password display */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Generated Password</label>
              <button type="button" onClick={() => setShow(s => !s)} className="ml-auto inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground hover:text-foreground" aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} {show ? 'Hide' : 'Show'}
              </button>
            </div>
            <div className="flex items-stretch gap-2">
              <div className="flex-1 min-w-0 rounded-lg border border-border/60 bg-muted/30 px-3 py-3 font-mono text-sm sm:text-base break-all select-all">
                {show ? (password || '—') : '•'.repeat(Math.max(8, password.length))}
              </div>
              <Button onClick={handleCopy} variant="default" className="shrink-0 h-auto px-3" aria-label="Copy password">
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              </Button>
              <Button onClick={regen} variant="secondary" className="shrink-0 h-auto px-3" aria-label="Regenerate password">
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
            {/* Strength meter */}
            <div className="mt-2.5">
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="font-semibold text-muted-foreground">Strength</span>
                <span className="font-bold text-foreground">{strength.label} {strength.score > 0 && <span className="text-muted-foreground font-normal">· {strength.score.toFixed(0)} bits</span>}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                <div className={`h-full ${strength.color} transition-all duration-300`} style={{ width: `${strength.pct}%` }} />
              </div>
            </div>
            {copied && <p className="mt-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1"><Check className="h-3 w-3" /> Copied to clipboard</p>}
          </div>

          {/* Length */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Length</label>
            <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-foreground">{length} characters</span></div>
            <Slider value={[length]} min={8} max={64} step={1} onValueChange={(v) => setLength(v[0] ?? 16)} />
            <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>8 (short)</span><span>64 (max)</span></div>
          </div>

          {/* Character sets */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Character Sets</label>
            <div className="grid grid-cols-2 gap-2.5">
              {([
                { key: 'upper', label: 'Uppercase (A-Z)', val: upper, set: setUpper },
                { key: 'lower', label: 'Lowercase (a-z)', val: lower, set: setLower },
                { key: 'digits', label: 'Numbers (0-9)', val: digits, set: setDigits },
                { key: 'symbols', label: 'Symbols (!@#$)', val: symbols, set: setSymbols },
              ] as const).map(c => (
                <label key={c.key} className="flex items-center gap-2 cursor-pointer rounded-md border border-border/40 px-2.5 py-2 hover:bg-muted/40 transition-colors">
                  <Checkbox checked={c.val} onCheckedChange={(v) => c.set(v === true)} />
                  <span className="text-[11px] font-medium text-foreground">{c.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Exclude ambiguous */}
          <label className="flex items-center gap-2 cursor-pointer rounded-md border border-border/40 px-2.5 py-2 hover:bg-muted/40 transition-colors">
            <Checkbox checked={excludeAmbiguous} onCheckedChange={(v) => setExcludeAmbiguous(v === true)} />
            <span className="text-[11px] font-medium text-foreground">Exclude ambiguous characters (I, l, 1, O, 0, o)</span>
          </label>

          <div className="border-t border-border/40 pt-4 flex flex-wrap gap-2">
            <Button onClick={regen} className="flex-1 h-11 font-semibold"><RefreshCw className="h-4 w-4 mr-2" /> Generate New</Button>
            <Button onClick={handleCopy} variant="secondary" className="flex-1 h-11 font-semibold"><Copy className="h-4 w-4 mr-2" /> {copied ? 'Copied!' : 'Copy'}</Button>
          </div>
        </div>
      }
    />
  );
}
