'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Copy, RefreshCw, Check, Shield, Zap, Star, Globe, KeyRound,
} from 'lucide-react';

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
    try {
      await navigator.clipboard.writeText(passphrase);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for non-secure contexts
      const ta = document.createElement('textarea');
      ta.value = passphrase;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        if (copyTimer.current) clearTimeout(copyTimer.current);
        copyTimer.current = setTimeout(() => setCopied(false), 1800);
      } catch {
        /* ignore */
      }
      document.body.removeChild(ta);
    }
  }, [passphrase]);

  const entropy = passphraseEntropy({ wordCount, appendNumber, appendSymbol });
  const strength = strengthFromEntropy(entropy);

  return (
    <GeneratorToolShell
      title="Passphrase Generator"
      seoTitle="Free Passphrase Generator Online — Diceware Word Passphrases | QREndlessPro"
      seoDescription="Generate strong, memorable Diceware-style passphrases online. Choose 3-10 words from a 200-word list, separator, optional number & symbol. 100% browser-based using the Web Crypto API. No signup, no upload, unlimited."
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
        <div className="space-y-5">
          {/* Passphrase display */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Generated Passphrase
            </label>
            <div className="flex items-stretch gap-2">
              <div className="flex-1 min-w-0 rounded-lg border border-border/60 bg-muted/30 px-3 py-3 font-mono text-sm sm:text-base break-all select-all">
                {passphrase || '—'}
              </div>
              <Button
                onClick={handleCopy}
                variant="default"
                className="shrink-0 h-auto px-3"
                aria-label="Copy passphrase"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              </Button>
              <Button
                onClick={regen}
                variant="secondary"
                className="shrink-0 h-auto px-3"
                aria-label="Regenerate passphrase"
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
            {/* Strength meter */}
            <div className="mt-2.5">
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="font-semibold text-muted-foreground">Strength</span>
                <span className="font-bold text-foreground">
                  {strength.label}{' '}
                  <span className="text-muted-foreground font-normal">· {entropy.toFixed(0)} bits</span>
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full ${strength.color} transition-all duration-300`}
                  style={{ width: `${strength.pct}%` }}
                />
              </div>
            </div>
            {copied && (
              <p className="mt-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <Check className="h-3 w-3" /> Copied to clipboard
              </p>
            )}
          </div>

          {/* Word count */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Word Count
            </label>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-foreground">{wordCount} words</span>
            </div>
            <Slider
              value={[wordCount]}
              min={3}
              max={10}
              step={1}
              onValueChange={(v) => setWordCount(v[0] ?? 5)}
            />
            <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1">
              <span>3 (short)</span>
              <span>10 (max)</span>
            </div>
          </div>

          {/* Separator */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Separator
            </label>
            <div className="grid grid-cols-5 gap-2">
              {SEPARATORS.map((s) => {
                const selected = s.key === separatorKey;
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setSeparatorKey(s.key)}
                    className={
                      selected
                        ? 'h-9 rounded-md bg-primary text-primary-foreground shadow-sm text-xs font-bold font-mono'
                        : 'h-9 rounded-md bg-muted/50 text-foreground hover:bg-muted border border-border/40 text-xs font-bold font-mono transition-colors'
                    }
                    aria-pressed={selected}
                    aria-label={`Separator: ${s.key}`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Append options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="flex items-center gap-2 cursor-pointer rounded-md border border-border/40 px-2.5 py-2 hover:bg-muted/40 transition-colors">
              <Checkbox checked={appendNumber} onCheckedChange={(v) => setAppendNumber(v === true)} />
              <span className="text-[11px] font-medium text-foreground">Append number (0-9999)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer rounded-md border border-border/40 px-2.5 py-2 hover:bg-muted/40 transition-colors">
              <Checkbox checked={appendSymbol} onCheckedChange={(v) => setAppendSymbol(v === true)} />
              <span className="text-[11px] font-medium text-foreground">Append symbol (!@#$…)</span>
            </label>
          </div>

          <div className="border-t border-border/40 pt-4 flex flex-wrap gap-2">
            <Button onClick={regen} className="flex-1 h-11 font-semibold">
              <RefreshCw className="h-4 w-4 mr-2" /> Generate New
            </Button>
            <Button onClick={handleCopy} variant="secondary" className="flex-1 h-11 font-semibold">
              <Copy className="h-4 w-4 mr-2" /> {copied ? 'Copied!' : 'Copy'}
            </Button>
          </div>
        </div>
      }
    />
  );
}
