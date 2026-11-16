'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_GENERATOR_TOOLS } from '@/components/shared/RelatedGeneratorTools';
import {
  Copy, RefreshCw, Check, Shield, Star, Globe, KeyRound,
  Users, Smartphone, Wifi, BookOpen, Briefcase, Lock,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Passphrase Generator — Diceware-style memorable passphrases.
 *
 * Uses `crypto.getRandomValues` (Web Crypto API) — never Math.random().
 * 100% browser-based: the generated passphrase never leaves the device.
 *
 * The wordlist is embedded inline (~200 common 4-7 letter English words,
 * no profanity, no homophones) so the tool works fully offline with zero
 * network calls.
 */

const WORDLIST: string[] = [
  // A (1-20)
  'acorn', 'actor', 'adapt', 'agent', 'alarm', 'album', 'alpaca', 'amber', 'ample', 'anchor',
  'angel', 'angle', 'animal', 'ankle', 'apple', 'apron', 'archer', 'arena', 'arrow', 'artist',
  // A-B (21-30)
  'atlas', 'attic', 'audio', 'autumn', 'avatar', 'award',
  // B (31-50)
  'badge', 'bagel', 'baker', 'ballot', 'bamboo', 'banana', 'bandit', 'banner', 'barber', 'barrel',
  'basket', 'baton', 'beacon', 'beaver', 'bench', 'bishop', 'blanket', 'blossom', 'blade', 'board',
  // B (51-60)
  'bonus', 'border', 'bottle', 'boulder', 'branch', 'brick', 'bridge', 'bright', 'bronze', 'broom',
  // B-C (61-70)
  'bucket', 'budget', 'bundle', 'button', 'cabin', 'cable', 'cactus', 'camel', 'cameo', 'canoe',
  // C (71-90)
  'canyon', 'canvas', 'carbon', 'carpet', 'carrot', 'castle', 'catalog', 'cedar', 'cellar', 'cement',
  'cereal', 'chalk', 'candle', 'chance', 'channel', 'chapel', 'chapter', 'charge', 'charm', 'chart',
  // C (91-110)
  'cherry', 'chest', 'chicken', 'chimney', 'chord', 'cider', 'cigar', 'cinema', 'circle', 'citizen',
  'civic', 'classic', 'clean', 'climate', 'climb', 'clock', 'close', 'cloud', 'clover', 'clown',
  // C (111-130)
  'coach', 'coast', 'coconut', 'coffee', 'comet', 'comic', 'copper', 'coral', 'cosmos', 'cotton',
  'couch', 'country', 'county', 'couple', 'course', 'court', 'cousin', 'cover', 'cowboy', 'coyote',
  // C-D (131-150)
  'crab', 'craft', 'cradle', 'crane', 'crater', 'cream', 'credit', 'crisp', 'crowd', 'crown',
  'crystal', 'cube', 'cuddle', 'curtain', 'cycle', 'daisy', 'dancer', 'danger', 'dazzle', 'debate',
  // D (151-170)
  'decade', 'deck', 'defend', 'define', 'deluxe', 'demand', 'demon', 'deploy', 'depth', 'design',
  'desire', 'detail', 'detect', 'device', 'digit', 'direct', 'distant', 'donate', 'dragon', 'drama',
  // D-E (171-190)
  'drift', 'drink', 'drive', 'drone', 'drum', 'dunes', 'dwarf', 'dwell', 'eagle', 'earth',
  'ebony', 'echo', 'edge', 'editor', 'famous', 'farmer', 'father', 'feather', 'feeble', 'feline',
  // E-F (191-200)
  'ferry', 'fetch', 'fiber', 'field', 'fiesta', 'finance', 'finger', 'finish', 'fission', 'fjord',
  // G (201-204)
  'gadget', 'galaxy', 'gateway', 'glove',
];

const SYMBOLS = '!@#$%^&*-_=+?';

type SeparatorKey = 'dash' | 'underscore' | 'dot' | 'space' | 'none';

const SEPARATORS: { key: SeparatorKey; label: string; value: string }[] = [
  { key: 'dash', label: '-', value: '-' },
  { key: 'underscore', label: '_', value: '_' },
  { key: 'dot', label: '.', value: '.' },
  { key: 'space', label: '␣', value: ' ' },
  { key: 'none', label: 'none', value: '' },
];

/** Unbiased random integer in [0, max) using crypto.getRandomValues. */
function secureRandomInt(max: number): number {
  const u32 = new Uint32Array(1);
  // Reject bias: keep only values below the largest multiple of max
  const limit = Math.floor(0xffffffff / max) * max;
  for (let i = 0; i < 64; i++) {
    crypto.getRandomValues(u32);
    if (u32[0] < limit) return u32[0] % max;
  }
  crypto.getRandomValues(u32);
  return u32[0] % max;
}

function generatePassphrase(opts: {
  wordCount: number;
  separator: string;
  appendNumber: boolean;
  appendSymbol: boolean;
}): string {
  const words: string[] = [];
  for (let i = 0; i < opts.wordCount; i++) {
    words.push(WORDLIST[secureRandomInt(WORDLIST.length)]);
  }
  const sep = opts.separator; // '' for none
  let result = words.join(sep);
  if (opts.appendNumber) {
    const n = secureRandomInt(10000); // 0-9999
    result += sep + String(n).padStart(4, '0');
  }
  if (opts.appendSymbol) {
    result += SYMBOLS[secureRandomInt(SYMBOLS.length)];
  }
  return result;
}

function passphraseEntropy(opts: { wordCount: number; appendNumber: boolean; appendSymbol: boolean }) {
  const wordEntropy = opts.wordCount * Math.log2(WORDLIST.length);
  const numberEntropy = opts.appendNumber ? 13 : 0; // log2(10000) ≈ 13.29
  const symbolEntropy = opts.appendSymbol ? 5 : 0; // ~5 bits per appended symbol
  return wordEntropy + numberEntropy + symbolEntropy;
}

function strengthFromEntropy(entropy: number) {
  if (entropy < 35) return { label: 'Weak', color: 'bg-red-500', pct: 25 };
  if (entropy < 60) return { label: 'Fair', color: 'bg-amber-500', pct: 45 };
  if (entropy < 80) return { label: 'Good', color: 'bg-yellow-500', pct: 65 };
  if (entropy < 120) return { label: 'Strong', color: 'bg-emerald-500', pct: 85 };
  return { label: 'Very Strong', color: 'bg-emerald-600', pct: 100 };
}

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: KeyRound,
    title: '1. Pick Words + Separator',
    desc: 'Slide from 2 to 10 words and choose a separator: dash, underscore, dot, space, or nothing. Optionally append a random 4-digit number and a random symbol.',
  },
  {
    icon: Shield,
    title: '2. Generate Securely',
    desc: 'Words are drawn from the ~200-word embedded list with crypto.getRandomValues and unbiased rejection sampling — Diceware-grade randomness, computed entirely on your device.',
  },
  {
    icon: Copy,
    title: '3. Check Strength, Copy, Done',
    desc: 'The meter computes live entropy from word count and options. Copy the passphrase into your password manager, Wi-Fi settings, or login form — it never leaves your browser.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: Lock, name: 'Password Manager Master Key', desc: 'The one password you must type daily and never store anywhere — 6+ words gives 50+ bits of entropy while staying human-typeable.' },
  { icon: Smartphone, name: 'Phone & Tablet Logins', desc: 'Typing P9!xQz on a phone keyboard is misery; “maple-canyon-drift-42” is fast, autocorrect-safe, and hard to shoulder-surf.' },
  { icon: Wifi, name: 'Wi-Fi Network Keys', desc: 'You will read this one aloud to guests and type it on a TV. A 5–6 word passphrase is both memorable and out of reach of drive-by cracking.' },
  { icon: Users, name: 'Shared & Family Accounts', desc: 'Streaming, utilities, and household logins get passed between people — pick a passphrase everyone can remember without pasting it into a group chat.' },
  { icon: Briefcase, name: 'Workstations & IT Handouts', desc: 'Initial laptop and temp-account passwords that IT can read over the phone unambiguously — no “is that a capital i or a one?” confusion.' },
  { icon: BookOpen, name: 'Teaching Security Basics', desc: 'The clearest way to demonstrate entropy: watch the meter jump as you add words, then compare against a short complex password to see length win.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to passphrase generator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Passphrase Generator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">What a passphrase is, where Diceware came from, how word-count entropy is computed, and when a passphrase beats a random password.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is a Passphrase?</h3>
          <p>A <strong>passphrase</strong> is a password made of random words instead of random characters: <code>canyon-velvet-drift-8341</code> rather than <code>Xq7#mP2!</code>. Done right — with truly random word selection — it delivers comparable security to a random character password while being dramatically easier to remember, type, and say out loud. The words are not a sentence you invented (that would be predictable); they are an arbitrary draw from a wordlist, which is what gives them their strength.</p>

          <h3>Diceware: Where Word-Based Passwords Come From</h3>
          <p>The technique dates to 1995, when Arnold Reinhold published <strong>Diceware</strong>: roll five six-sided dice to pick a word from a 7,776-word list (6⁵ = 7,776), repeat per word. Each roll adds log2(7776) ≈ <strong>12.9 bits</strong> of entropy. The famous xkcd “correct horse battery staple” cartoon pushed the idea mainstream. This generator is the digital equivalent — instead of dice it uses <code>crypto.getRandomValues</code> on an embedded ~200-word list of common 4–7 letter English words, chosen to be unambiguous (no profanity, no confusing homophones) so any drawn word is safe to read aloud or type.</p>

          <h3>How Much Entropy Does a Passphrase Have?</h3>
          <p>Word entropy is <strong>words × log2(list size)</strong>. With a ~200-word list, each word contributes ≈ 7.6 bits, so:</p>
          <ul>
            <li><strong>3 words</strong> ≈ 23 bits — Weak. Fine for a throwaway, not for anything real.</li>
            <li><strong>5 words</strong> ≈ 38 bits — Fair as-is; +13 bits with the appended number ≈ 51.</li>
            <li><strong>6 words</strong> ≈ 46 bits; 6 words + number ≈ 59 — “Good” and comfortably uncrackable offline for realistic targets.</li>
            <li><strong>8 words</strong> ≈ 61 bits; with number and symbol ≈ 79 — “Strong”.</li>
          </ul>
          <p>The live meter computes this for your exact settings — word list size, number, and symbol — so you can watch entropy climb with every word you add.</p>

          <h3>How Many Words Do You Need?</h3>
          <p>Match the passphrase to the threat. For an attacker working <strong>offline</strong> (stolen password database, hashed, guesses at billions per second), aim for <strong>6+ words, or 5 words with the appended number</strong> — roughly 50+ bits. For <strong>online</strong> attacks (rate-limited login forms), even 4 words is effectively uncrackable because the site throttles guesses. For a password-manager master password — the single most valuable secret you own — go long: <strong>7–8 words</strong>. Longer costs only typing effort, and you will type it more than anything else you own.</p>

          <h3>Separators, Numbers, and Symbols</h3>
          <ul>
            <li><strong>Separator choice is cosmetic for security</strong> — dash, underscore, dot, or space all encode the same words. Spaces are the easiest to type and remember but get eaten by some login forms that trim whitespace; dashes are the safest default.</li>
            <li><strong>“None” saves characters</strong> for length-limited fields: canyonvelvetdrift is 17 chars where the dashed form is 23.</li>
            <li><strong>The appended number adds ~13 bits</strong> (log2 of 10,000) — cheap entropy that also satisfies “must contain a digit” policies.</li>
            <li><strong>The appended symbol adds ~5 bits</strong> and satisfies “must contain a special character” rules. It is the weakest of the three entropy sources — if a site demands symbols, this covers the checkbox without inventing a pattern yourself.</li>
          </ul>

          <h3>Passphrases vs Random Passwords: When to Use Which</h3>
          <p>Use a <strong>passphrase</strong> for anything a human types from memory: your laptop login, password-manager master key, phone unlock, Wi-Fi, shared family accounts. Use a <strong>random character password</strong> (16+ chars, ~100 bits) for everything a password manager auto-fills — there, memory is irrelevant and entropy-per-character wins. The two tools are complements, not rivals: one memorable key that unlocks the vault, plus dozens of high-entropy strings stored inside it. Never hand-invent either — humans pick “maple-syrup-sunny-day” patterns; randomness does not.</p>

          <h3>Why crypto.getRandomValues Matters</h3>
          <p>The entire security model collapses if word selection is predictable. A classic Diceware FAQ point applies digitally: seed words from <code>Math.random()</code> or your own “random” picks and an attacker who models the generator cuts the search space enormously. <strong><code>crypto.getRandomValues</code></strong> taps the OS CSPRNG — hardware-seeded, unpredictable — and this tool layers <strong>rejection sampling</strong> on top so every word in the list is exactly equally likely, with no modulo bias. You get true Diceware-grade draws without owning dice.</p>

          <h3>Step-by-Step: Using the Passphrase Generator</h3>
          <ol>
            <li><strong>Set the word count.</strong> 5–6 for most accounts; 7–8 for a master password; 4 only for rate-limited logins.</li>
            <li><strong>Choose a separator.</strong> Dash by default; space for pure memorability; none when a field caps the length.</li>
            <li><strong>Add the number and/or symbol</strong> to satisfy complexity policies and pick up ~18 extra bits.</li>
            <li><strong>Read the strength meter</strong> — it shows the computed entropy in bits for your exact configuration.</li>
            <li><strong>Regenerate until it clicks</strong> — every draw is fresh and unbiased, so rerolling costs nothing.</li>
            <li><strong>Copy it</strong> into the login form or password manager, then close the tab. Nothing was transmitted.</li>
          </ol>

          <h3>Ready to Generate a Passphrase?</h3>
          <p>You know where Diceware came from, how word entropy is computed, why 6 words beats 8 clever characters, and which settings satisfy which policy. Scroll back up, slide to your word count, and generate a passphrase you can actually remember — securely, offline, in one click.</p>
          <p><a href="#tool">Jump back to the passphrase generator above ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

export default function PassphraseGeneratorClient() {
  const [wordCount, setWordCount] = useState(5);
  const [separatorKey, setSeparatorKey] = useState<SeparatorKey>('dash');
  const [appendNumber, setAppendNumber] = useState(false);
  const [appendSymbol, setAppendSymbol] = useState(false);
  const [passphrase, setPassphrase] = useState('');
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const separator = SEPARATORS.find((s) => s.key === separatorKey)?.value ?? '-';

  const regen = useCallback(() => {
    setPassphrase(
      generatePassphrase({
        wordCount,
        separator,
        appendNumber,
        appendSymbol,
      }),
    );
    setCopied(false);
  }, [wordCount, separator, appendNumber, appendSymbol]);

  // Generate on mount + whenever any option changes
  useEffect(() => {
    regen();
  }, [regen]);

  const handleCopy = useCallback(async () => {
    if (!passphrase) return;
    const ok = await safeCopyToClipboard(passphrase);
    setCopied(ok);
    if (ok) {
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Copy failed — please copy manually.');
    }
  }, [passphrase]);

  const entropy = passphraseEntropy({ wordCount, appendNumber, appendSymbol });
  const strength = strengthFromEntropy(entropy);

  return (
    <GeneratorToolShell
      demoImage={
        <ToolDemoImage
          src="/images/generator-tools/passphrase-generator.webp"
          alt="Free online passphrase generator creating strong memorable passphrases with word count and separator options"
        />
      }
      title="Passphrase Generator"
      seoTitle="Free Passphrase Generator Online — Diceware Word Passphrases | QREndless"
      seoDescription="Generate strong, memorable Diceware-style passphrases online. Choose 3-10 words from a 200-word list, separator, optional number & symbol. 100% browser-based using the Web Crypto API. No signup, no upload, unlimited."
      bareTool
      icon={KeyRound}
      statusNote="100% on-device"
      tagline="Memorable word-based passphrases with real entropy."
      inlineNav={<ToolMoreNav tools={ALL_GENERATOR_TOOLS} currentHref="/passphrase-generator/" family="Generators" />}
      features={[
        {
          icon: KeyRound,
          title: 'Diceware-Style Security',
          desc: 'Each word is drawn from a 200-word embedded list using `crypto.getRandomValues` — the same cryptographic primitive browsers use for TLS. Never Math.random().',
        },
        {
          icon: Shield,
          title: '100% Private & Offline',
          desc: 'The full 200-word list is embedded directly in the page. No fetch, no server, no API call. The passphrase is generated entirely in your browser and never leaves your device.',
        },
        {
          icon: Star,
          title: 'Memorable & Strong',
          desc: 'A 5-word passphrase from a 200-word list is ~38 bits of entropy — strong enough for most logins, and far easier to remember than a random string. Add a number or symbol for extra strength.',
        },
        {
          icon: Globe,
          title: 'Fully Customizable',
          desc: 'Word count 3-10, five separators (dash, underscore, dot, space, none), optional 4-digit number, optional symbol. One click to copy, one click to regenerate.',
        },
      ]}
      faqs={[
        {
          q: 'What is a Diceware passphrase?',
          a: 'A Diceware passphrase is a sequence of randomly-chosen words drawn from a fixed wordlist — originally chosen by rolling physical dice. The randomness makes it strong, while the words make it easy to remember. This tool uses the same idea with a 200-word embedded list and the Web Crypto API instead of dice.',
        },
        {
          q: 'How secure is a generated passphrase?',
          a: 'Entropy = wordCount × log₂(wordlistLength) + (number ? 13 : 0) + (symbol ? 5 : 0). With 5 words from a 200-word list you get ~38 bits; 7 words + number + symbol gets ~71 bits; 10 words + number + symbol gets ~94 bits. Aim for 60+ bits for important accounts.',
        },
        {
          q: 'Why use the Web Crypto API instead of Math.random()?',
          a: 'Math.random() is not cryptographically secure — its output can be predicted from internal state. `crypto.getRandomValues` draws from the operating system CSPRNG, which is unpredictable and suitable for passwords and secrets.',
        },
        {
          q: 'Is the wordlist fetched from a URL?',
          a: 'No. The 200-word list is embedded directly in the page JavaScript, so the tool is 100% offline and browser-based. There is no network request when you generate, copy, or change options. Nothing is uploaded, logged, or sent to any server.',
        },
        {
          q: 'Should I add a number and a symbol?',
          a: 'It depends on the policy of the site you are using. Many sites require a digit or symbol; appending one adds ~5-13 bits of entropy and satisfies those requirements while keeping the passphrase memorable.',
        },
      ]}
      toolArea={
        <div className="space-y-4">
          {/* ── Ink passphrase bar (the instrument) ── */}
          <div className="flex items-stretch gap-2 overflow-hidden rounded-lg bg-foreground shadow-[0_10px_24px_-10px_rgba(0,0,0,0.55)]">
            <code className="min-w-0 flex-1 select-all break-all bg-transparent px-4 py-4 font-mono text-base font-medium text-background sm:text-lg">
              {passphrase || <span className="text-background/40">…</span>}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy passphrase"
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
            <span className="shrink-0 font-mono text-[11px] font-bold text-foreground">
              {strength.label} · {entropy.toFixed(0)} bits
            </span>
          </div>

          {/* ── Split: controls ⇄ stats ── */}
          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            {/* controls panel */}
            <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="mb-2 flex items-baseline justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Word count</span>
                <span className="font-mono text-[11px] font-semibold text-muted-foreground">{wordCount} words</span>
              </div>
              <input
                type="range"
                min={3}
                max={10}
                step={1}
                value={wordCount}
                onChange={(e) => setWordCount(Number(e.target.value))}
                aria-label="Word count"
                className="w-full accent-primary"
              />

              <div className="mt-4">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Separator</span>
                <div className="mt-2 grid grid-cols-5 gap-2">
                  {SEPARATORS.map((s) => {
                    const selected = s.key === separatorKey;
                    return (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => setSeparatorKey(s.key)}
                        aria-pressed={selected}
                        aria-label={`Separator: ${s.key}`}
                        className={
                          selected
                            ? 'inline-flex h-9 cursor-pointer items-center justify-center rounded-md border border-primary bg-primary px-2 font-mono text-xs font-bold text-primary-foreground shadow-sm transition hover:bg-primary'
                            : 'inline-flex h-9 cursor-pointer items-center justify-center rounded-md border border-border bg-card px-2 font-mono text-xs font-bold text-foreground transition hover:border-foreground/50 hover:bg-muted/40'
                        }
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setAppendNumber((v) => !v)}
                  aria-label="Append number (0-9999)"
                  className="flex cursor-pointer items-center gap-2.5 text-left"
                >
                  <span className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors ${appendNumber ? 'border-primary bg-primary' : 'border-border bg-muted'}`}>
                    <span className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-all ${appendNumber ? 'left-[18px] bg-primary-foreground' : 'left-[3px] bg-muted-foreground/50'}`} />
                  </span>
                  <span className="text-[13px] font-medium text-foreground">Append number (0-9999)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAppendSymbol((v) => !v)}
                  aria-label="Append symbol (!@#$…)"
                  className="flex cursor-pointer items-center gap-2.5 text-left"
                >
                  <span className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors ${appendSymbol ? 'border-primary bg-primary' : 'border-border bg-muted'}`}>
                    <span className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-all ${appendSymbol ? 'left-[18px] bg-primary-foreground' : 'left-[3px] bg-muted-foreground/50'}`} />
                  </span>
                  <span className="text-[13px] font-medium text-foreground">Append symbol (!@#$…)</span>
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={regen}
                  aria-label="Regenerate passphrase"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-[13px] font-bold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-none"
                >
                  <RefreshCw className="h-4 w-4" /> Generate New
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40"
                >
                  <Copy className="h-3.5 w-3.5" /> {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>

            {/* right column: live stats */}
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Stats</div>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-border bg-card px-3.5 py-3">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Entropy</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-primary">{entropy.toFixed(0)} bits</div>
                </div>
                <div className="rounded-lg border border-border bg-card px-3.5 py-3">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Wordlist</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-foreground">{WORDLIST.length} words</div>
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
