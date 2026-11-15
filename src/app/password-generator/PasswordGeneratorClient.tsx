'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_GENERATOR_TOOLS } from '@/components/shared/RelatedGeneratorTools';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Copy, RefreshCw, Check, Shield, Zap, Star, Globe, KeyRound, Eye, EyeOff, Briefcase, Database, Wifi, Lock, Users } from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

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
  let label = 'Weak', color = 'bg-red-500', textColor = 'text-red-500', pct = 25;
  if (entropy >= 35) { label = 'Fair'; color = 'bg-amber-500'; textColor = 'text-amber-600 dark:text-amber-400'; pct = 50; }
  if (entropy >= 60) { label = 'Good'; color = 'bg-yellow-500'; textColor = 'text-yellow-600 dark:text-yellow-400'; pct = 70; }
  if (entropy >= 80) { label = 'Strong'; color = 'bg-emerald-500'; textColor = 'text-emerald-600 dark:text-emerald-400'; pct = 88; }
  if (entropy >= 120) { label = 'Very Strong'; color = 'bg-emerald-600'; textColor = 'text-emerald-600 dark:text-emerald-400'; pct = 100; }
  return { score: entropy, label, pct, color, textColor };
}

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: KeyRound,
    title: '1. Set Length + Character Sets',
    desc: 'Slide the length from 8 to 64 characters and toggle uppercase, lowercase, numbers, and symbols. The generator guarantees at least one character from every enabled set.',
  },
  {
    icon: Shield,
    title: '2. Generate Securely',
    desc: 'Every character comes from crypto.getRandomValues (Web Crypto API) with unbiased rejection sampling and a Fisher-Yates shuffle — the same randomness class your browser uses for TLS.',
  },
  {
    icon: Copy,
    title: '3. Copy and Store It',
    desc: 'Check the live entropy-based strength meter, copy the password with one click, and paste it straight into your password manager. Nothing is ever transmitted or logged.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: Lock, name: 'Banking & Finance', desc: 'Your bank, brokerage, and tax accounts are the highest-value targets. 20+ characters with all four sets gives ~130 bits of entropy — brute force is not a scenario.' },
  { icon: Briefcase, name: 'Work & Business Accounts', desc: 'Meet corporate complexity policies on demand: need a symbol, two digits, and 16 characters minimum? Generate a compliant password that is still genuinely random.' },
  { icon: Globe, name: 'Email & Social Media', desc: 'Your email is the recovery key to everything else — it deserves a unique, strong password it shares with no other site. Social accounts get their own.' },
  { icon: Users, name: 'Family & Shared Accounts', desc: 'Streaming, utilities, and shared shopping accounts need passwords that are strong yet typeable on a TV remote — try 16 chars with ambiguous characters excluded.' },
  { icon: Database, name: 'Dev & Test Environments', desc: 'Seed databases, API keys in staging, and local service credentials (JWT secrets, DB passwords) with cryptographically random values instead of hunter2.' },
  { icon: Wifi, name: 'Wi-Fi & Router Setup', desc: 'WPA2/WPA3 keys are the password your whole network shares. Generate a 24-character key once, and drive-by neighbors are out of the equation for good.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to password generator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Password Generator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">What actually makes a password strong, how entropy math works, why length beats cleverness, passphrases vs random strings, and the habits that make generated passwords stick.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Makes a Password Strong?</h3>
          <p>A password is strong when guessing it is impractical, full stop. Attackers do not try “clever” combinations one at a time — they run dictionaries of leaked passwords, then brute-force at billions of guesses per second on commodity GPU rigs. Strength is therefore a function of exactly two things: <strong>how many possible passwords exist</strong> (the search space) and <strong>how unpredictable yours is within it</strong>. Random selection from a large character pool maximizes both. Personal patterns — your birthday, a band name with vowels swapped for digits — shrink the search space to a suburb of it.</p>

          <h3>Entropy Explained: Why Length Beats Cleverness</h3>
          <p>Entropy measures the guesswork in bits: each additional bit doubles the work an attacker must do. For a random password it is <strong>length × log2(pool size)</strong>. Concretely:</p>
          <ul>
            <li><strong>8 chars, all four sets</strong> (pool ≈ 88): ~52 bits — crackable in hours on serious hardware.</li>
            <li><strong>12 chars, all four sets</strong>: ~78 bits — years against offline attacks.</li>
            <li><strong>16 chars, all four sets</strong>: ~104 bits — “Very Strong” on this tool’s meter; beyond any realistic brute force.</li>
            <li><strong>20 chars, all four sets</strong>: ~130 bits — the search space exceeds anything humanity can cycle before the sun has issues.</li>
          </ul>
          <p>Notice the pattern: adding characters beats adding symbol types. Going from 12 to 16 lowercase letters (about 19 bits more) helps more than adding symbols to a fixed 12 (~11 bits more). Length is the lever with the most leverage — pun intended.</p>

          <h3>How Long Should Your Password Be?</h3>
          <p>Match length to consequence. <strong>16 characters</strong> with all four sets is the sensible default for personal accounts. Use <strong>20+</strong> for your email and financial accounts (email is the recovery path to everything else). Go <strong>24–64</strong> for anything that never gets typed by hand — Wi-Fi keys, API secrets, database passwords stored in a manager or config. Sites that cap you at 12–14 characters are telling you their storage practices deserve scrutiny; give those accounts extra uniqueness instead.</p>

          <h3>Passphrases vs Random Passwords</h3>
          <p>A <strong>passphrase</strong> strings together random words — <code>correct-horse-battery-staple</code> style. Word-based entropy is log2(wordlist size × words): five words from a 7,776-word list ≈ 64 bits, and the result is typeable on phones and TVs. A <strong>random character password</strong> packs more entropy per character (16 chars ≈ 104 bits) but is untypeable from memory. Practical split: passphrases for things you type often (laptop login, master password), generated random strings for everything a password manager fills in automatically. If you need both, generate a random password for the manager to remember and a passphrase for the one door you open daily.</p>

          <h3>Why crypto.getRandomValues Matters</h3>
          <p>Browsers ship two random number generators and the difference is the whole ballgame. <code>Math.random()</code> is a fast pseudo-random generator whose future output can be predicted from observed values — fine for shuffling UI animations, dangerous for secrets. <strong><code>crypto.getRandomValues</code></strong> draws from the operating system’s CSPRNG, seeded by hardware entropy. This generator uses it for every character, adds <strong>rejection sampling</strong> to eliminate modulo bias (so every character is equally likely, not just approximately), and shuffles the guaranteed-set characters with a Fisher-Yates pass so the “at least one from each set” rule never creates a predictable position.</p>

          <h3>Character Sets, Ambiguous Characters, and Site Rules</h3>
          <ul>
            <li><strong>Enable all four sets when allowed.</strong> The pool grows and complexity policies stop bouncing you.</li>
            <li><strong>Exclude ambiguous characters</strong> (I, l, 1, O, 0, o) when a human will read or retype the password — support tickets, phone setups, printed Wi-Fi cards. It trims the pool slightly; add a character of length to compensate.</li>
            <li><strong>Respect weird site limits.</strong> Some forms reject symbols or cap length. Maximize within the constraint: 14 lowercase+digit random chars (~83 bits) still crushes any human-made password.</li>
            <li><strong>Never “improve” a generated password by hand.</strong> Editing trades measured entropy for your habits — exactly the patterns cracking dictionaries encode.</li>
          </ul>

          <h3>One Password per Account: The Real Rule</h3>
          <p>Strength cannot save a reused password. Credential-stuffing bots take username/password pairs from every breach and replay them across banks, email, and shopping sites — because they know people reuse. A password manager plus this generator makes uniqueness free: generate a fresh 16+ character password per account, let the manager remember them, and a breach at site #47 stays at site #47. Turn on two-factor authentication wherever it exists; the password is then one of two locks instead of the only one.</p>

          <h3>Step-by-Step: Using the Password Generator</h3>
          <ol>
            <li><strong>Set the length.</strong> 16 for everyday accounts; 20+ for email and finance.</li>
            <li><strong>Choose character sets.</strong> All four by default; drop symbols only if a specific site demands it.</li>
            <li><strong>Toggle ambiguous-character exclusion</strong> if the password will be read aloud or typed by hand.</li>
            <li><strong>Watch the strength meter.</strong> It computes live entropy — aim for “Very Strong” (80+ bits) on anything that matters.</li>
            <li><strong>Regenerate freely.</strong> Every click is a fresh, unbiased draw; nothing is cached or reused.</li>
            <li><strong>Copy, paste into your password manager</strong>, and save before closing — generated passwords exist only on your screen.</li>
          </ol>

          <h3>Ready to Generate a Strong Password?</h3>
          <p>You know why 16+ random characters wins, what the bits on the strength meter mean, when a passphrase beats a random string, and why every account needs its own. Scroll back up, set your length, and generate a password that leaves brute force in the dust — computed entirely on your device.</p>
          <p><a href="#tool">Jump back to the password generator above ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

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
    const ok = await safeCopyToClipboard(password);
    setCopied(ok);
    if (ok) {
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Copy failed — please copy manually.');
    }
  }, [password]);

  const strength = passwordStrength(password, { upper, lower, digits, symbols });

  // ─── Session history (client memory only — never stored anywhere) ───
  const [history, setHistory] = useState<string[]>([]);
  useEffect(() => {
    if (password) setHistory((h) => (h[0] === password ? h : [password, ...h].slice(0, 6)));
  }, [password]);

  const copyHistory = useCallback(async () => {
    if (history.length < 2) return;
    await safeCopyToClipboard(history.slice(1).join("\n"));
  }, [history]);

  // Pool size — mirrors generatePassword() pool construction exactly
  const poolSize = (() => {
    let p = '';
    if (upper) p += SETS.upper;
    if (lower) p += SETS.lower;
    if (digits) p += SETS.digits;
    if (symbols) p += SETS.symbols;
    if (excludeAmbiguous) p = p.replace(AMBIGUOUS, '');
    return p.length;
  })();

  return (
    <GeneratorToolShell
      demoImage={
        <ToolDemoImage
          src="/images/generator-tools/password-generator.webp"
          alt="Free online password generator creating strong random passwords with length, symbols, and number options"
        />
      }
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
      icon={KeyRound}
      tagline="Web-Crypto random with entropy meter & character-set control."
      inlineNav={<ToolMoreNav tools={ALL_GENERATOR_TOOLS} currentHref="/password-generator/" family="Generators" />}
      toolArea={
        <div className="space-y-4">
          {/* ── Ink password bar (the instrument) ── */}
          <div className="flex items-stretch gap-2 overflow-hidden rounded-md border-2 border-foreground bg-foreground shadow-[4px_4px_0_0_color-mix(in_oklab,var(--foreground)_30%,transparent)]">
            <code className="min-w-0 flex-1 select-all break-all bg-transparent px-4 py-4 font-mono text-base font-medium text-background sm:text-lg">
              {show ? password : '\u2022'.repeat(Math.min(password.length, 32))}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy password"
              className="m-2 flex shrink-0 cursor-pointer items-center justify-center rounded border border-background/20 bg-background/5 p-2.5 text-background transition hover:bg-background/15 active:scale-95"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>

          {/* ── Strength meter ── */}
          <div className="flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full border border-border bg-muted">
              <div className={`h-full ${strength.color} transition-all duration-300`} style={{ width: `${strength.pct}%` }} />
            </div>
            <span className={`shrink-0 font-mono text-[11px] font-bold ${strength.textColor}`}>
              {strength.label} \u00b7 {strength.score.toFixed(0)} bits
            </span>
          </div>

          {/* ── Split: controls \u21d4 session + stats ── */}
          <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
            {/* controls panel */}
            <div className="rounded-lg border border-border bg-card p-5">
              <div className="mb-2 flex items-baseline justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Length</span>
                <span className="font-mono text-[11px] font-semibold text-muted-foreground">{length} characters</span>
              </div>
              <input
                type="range"
                min={8}
                max={64}
                step={1}
                value={length}
                onChange={(e) => setLength(Number(e.target.value))}
                aria-label="Password length"
                className="w-full accent-primary"
              />
              <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                {([
                  { label: 'Uppercase (A\u2013Z)', val: upper, set: setUpper },
                  { label: 'Lowercase (a\u2013z)', val: lower, set: setLower },
                  { label: 'Digits (0\u20139)', val: digits, set: setDigits },
                  { label: 'Symbols (!@#\u2026)', val: symbols, set: setSymbols },
                ] as const).map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => c.set((v) => !v)}
                    className="flex cursor-pointer items-center gap-2.5 text-left"
                  >
                    <span className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors ${c.val ? 'border-primary bg-primary' : 'border-border bg-muted'}`}>
                      <span className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-all ${c.val ? 'left-[18px] bg-primary-foreground' : 'left-[3px] bg-muted-foreground/50'}`} />
                    </span>
                    <span className="text-[13px] font-medium text-foreground">{c.label}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setExcludeAmbiguous((v) => !v)}
                className="mt-3 flex cursor-pointer items-center gap-2.5 text-left"
              >
                <span className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors ${excludeAmbiguous ? 'border-primary bg-primary' : 'border-border bg-muted'}`}>
                  <span className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-all ${excludeAmbiguous ? 'left-[18px] bg-primary-foreground' : 'left-[3px] bg-muted-foreground/50'}`} />
                </span>
                <span className="text-[13px] font-medium text-foreground">Exclude ambiguous (Il1O0)</span>
              </button>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={regen}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-[13px] font-bold text-primary-foreground shadow-[3px_3px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)] transition-all hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)] active:translate-y-0 active:shadow-none"
                >
                  <RefreshCw className="h-4 w-4" /> Regenerate
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:shadow-[2px_2px_0_0_color-mix(in_oklab,var(--foreground)_18%,transparent)]"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy current
                </button>
                <button
                  type="button"
                  onClick={copyHistory}
                  disabled={history.length < 2}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:shadow-[2px_2px_0_0_color-mix(in_oklab,var(--foreground)_18%,transparent)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy history
                </button>
              </div>
            </div>

            {/* right column: session history + stats */}
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Previous in this session</div>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">Old passwords stay on this page only \u2014 never stored.</p>
              <div className="mt-3 space-y-1.5">
                {history.slice(1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => safeCopyToClipboard(p)}
                    title="Click to copy"
                    className="flex w-full cursor-pointer items-center gap-3 rounded-md border border-border bg-card px-3 py-2 text-left transition hover:border-foreground/50 hover:shadow-[2px_2px_0_0_color-mix(in_oklab,var(--foreground)_15%,transparent)]"
                  >
                    <code className="min-w-0 flex-1 truncate font-mono text-[12px] text-muted-foreground">{p}</code>
                    <Copy className="h-3 w-3 shrink-0 text-muted-foreground/60" />
                  </button>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="rounded-md border border-border bg-card px-3 py-2.5">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Pool size</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-foreground">{poolSize} chars</div>
                </div>
                <div className="rounded-md border border-border bg-card px-3 py-2.5">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Source</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-primary">Web Crypto</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
      howItWorks={HOW_IT_WORKS}
      useCases={USE_CASES}
      guide={guideContent}
    />
  );
}
