'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Copy, RefreshCw, Check, Download, Shield, Zap, Star, Globe,
  AlignLeft, AlignJustify, Type,
} from 'lucide-react';

/**
 * Lorem Ipsum Generator — 100% browser-based placeholder text generator.
 *
 * Uses `crypto.getRandomValues` (Web Crypto API) to randomly pick words and
 * sentence lengths so output varies on every regeneration. The full Lorem
 * ipsum wordlist is embedded inline (~80 classic vocabulary words) — no
 * network fetch of any kind.
 *
 * Units: paragraphs (3-6 sentences each), sentences (8-20 words each), or
 * words. A single slider 1-100 drives the count: for paragraphs/sentences
 * the value is the count, for words it is multiplied by 5 (so 100 = 500
 * words). "Start with Lorem ipsum…" prepends the canonical opening phrase.
 */

// Classic ~86-word Lorem ipsum vocabulary (deduped, all lowercase).
const WORDS: string[] = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit',
  'sed', 'do', 'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore',
  'magna', 'aliqua', 'enim', 'ad', 'minim', 'veniam', 'quis', 'nostrud',
  'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip', 'ex', 'ea', 'commodo',
  'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit', 'voluptate',
  'velit', 'esse', 'cillum', 'eu', 'fugiat', 'nulla', 'pariatur', 'excepteur',
  'sint', 'occaecat', 'cupidatat', 'non', 'proident', 'sunt', 'culpa', 'qui',
  'officia', 'deserunt', 'mollit', 'anim', 'id', 'est', 'laborum', 'vero',
  'eos', 'accusam', 'justo', 'ducimus', 'nam', 'libero', 'tempore', 'soluta',
  'nobis', 'optio', 'voluptas', 'assumenda', 'tota', 'voluptatibus', 'dignissimos',
  'itaque', 'earum', 'rerum', 'accusamus', 'blanditiis', 'praesentium',
];

// The canonical opening phrase (a full sentence).
const OPENING_SENTENCE =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';

// The opening phrase split into individual words (with their original punctuation
// preserved) so the words-mode "Start with Lorem ipsum…" option can prefix the
// first 19 words verbatim when the count is large enough.
const OPENING_WORDS: string[] = [
  'Lorem', 'ipsum', 'dolor', 'sit', 'amet,', 'consectetur', 'adipiscing', 'elit,',
  'sed', 'do', 'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore',
  'magna', 'aliqua',
];

type Unit = 'paragraphs' | 'sentences' | 'words';

/** Unbiased random integer in [0, max) using crypto.getRandomValues. */
function secureRandomInt(max: number): number {
  if (max <= 0) return 0;
  const u32 = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / max) * max;
  for (let i = 0; i < 64; i++) {
    crypto.getRandomValues(u32);
    if (u32[0] < limit) return u32[0] % max;
  }
  crypto.getRandomValues(u32);
  return u32[0] % max;
}

function pickWord(): string {
  return WORDS[secureRandomInt(WORDS.length)]!;
}

/** Build one sentence of 8-20 random words, capitalized and terminated with a period. */
function buildSentence(): string {
  const n = 8 + secureRandomInt(13); // 8..20 words
  const words: string[] = [];
  for (let i = 0; i < n; i++) words.push(pickWord());
  let s = words.join(' ');
  s = s.charAt(0).toUpperCase() + s.slice(1);
  return s + '.';
}

/** Build one paragraph of 3-6 sentences. Optionally prepend the canonical opening sentence. */
function buildParagraph(startWithLorem: boolean): string {
  const n = 3 + secureRandomInt(4); // 3..6 sentences
  const sentences: string[] = [];
  if (startWithLorem) sentences.push(OPENING_SENTENCE);
  while (sentences.length < n) sentences.push(buildSentence());
  return sentences.join(' ');
}

/** Generate the full Lorem ipsum output for the given unit + count + start-with-lorem flag. */
function generateLorem(unit: Unit, count: number, startWithLorem: boolean): string {
  if (unit === 'paragraphs') {
    const paragraphs: string[] = [];
    for (let i = 0; i < count; i++) {
      paragraphs.push(buildParagraph(startWithLorem && i === 0));
    }
    return paragraphs.join('\n\n');
  }

  if (unit === 'sentences') {
    const sentences: string[] = [];
    if (startWithLorem) sentences.push(OPENING_SENTENCE);
    while (sentences.length < count) sentences.push(buildSentence());
    return sentences.join(' ');
  }

  // words
  const words: string[] = [];
  if (startWithLorem) {
    const n = Math.min(OPENING_WORDS.length, count);
    for (let i = 0; i < n; i++) words.push(OPENING_WORDS[i]!);
  }
  while (words.length < count) {
    const w = WORDS[secureRandomInt(WORDS.length)]!;
    words.push(w);
  }
  // Capitalize first word if we did not prepend the opening phrase (the opening
  // phrase already starts with the capitalized "Lorem").
  if (words.length > 0 && !(startWithLorem && count >= 1)) {
    words[0] = words[0]!.charAt(0).toUpperCase() + words[0]!.slice(1);
  }
  return words.join(' ');
}

export default function LoremIpsumGeneratorClient() {
  const [unit, setUnit] = useState<Unit>('paragraphs');
  const [sliderValue, setSliderValue] = useState(5);
  const [startWithLorem, setStartWithLorem] = useState(true);
  const [output, setOutput] = useState('');
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The slider is 1-100; for words, each step equals 5 words (so 100 → 500 words).
  const count = unit === 'words' ? sliderValue * 5 : sliderValue;

  const regen = useCallback(() => {
    setOutput(generateLorem(unit, count, startWithLorem));
    setCopied(false);
  }, [unit, count, startWithLorem]);

  // Generate on mount + whenever any option changes.
  useEffect(() => {
    regen();
  }, [regen]);

  const handleCopy = useCallback(async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for non-secure contexts.
      const ta = document.createElement('textarea');
      ta.value = output;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        if (copyTimer.current) clearTimeout(copyTimer.current);
        copyTimer.current = setTimeout(() => setCopied(false), 1800);
      } catch { /* ignore */ }
      document.body.removeChild(ta);
    }
  }, [output]);

  const handleDownload = useCallback(() => {
    if (!output) return;
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lorem-ipsum.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [output]);

  const countLabel =
    unit === 'paragraphs'
      ? `${count} paragraph${count === 1 ? '' : 's'}`
      : unit === 'sentences'
        ? `${count} sentence${count === 1 ? '' : 's'}`
        : `${count} words`;

  const unitButtons: { key: Unit; label: string; icon: typeof AlignJustify }[] = [
    { key: 'paragraphs', label: 'Paragraphs', icon: AlignJustify },
    { key: 'sentences', label: 'Sentences', icon: AlignLeft },
    { key: 'words', label: 'Words', icon: Type },
  ];

  return (
    <GeneratorToolShell
      title="Lorem Ipsum Generator"
      seoTitle="Free Lorem Ipsum Generator Online — Placeholder Text | QREndlessPro"
      seoDescription="Generate Lorem ipsum placeholder text in paragraphs, sentences, or words (up to 500). 100% browser-based using the Web Crypto API. No signup, no upload, unlimited. Copy or download as .txt."
      features={[
        {
          icon: AlignLeft,
          title: 'Classic Lorem Ipsum',
          desc: 'Built from the canonical ~80-word Lorem ipsum vocabulary. Sentences of 8-20 words, paragraphs of 3-6 sentences — just like the original typesetting dummy text.',
        },
        {
          icon: Shield,
          title: '100% Private',
          desc: 'Every word is picked in your browser using `crypto.getRandomValues`. Nothing is uploaded, logged, or sent to any server. No signup required.',
        },
        {
          icon: Zap,
          title: 'Instant & Unlimited',
          desc: 'Up to 100 paragraphs, 100 sentences, or 500 words at once. Regenerate as often as you like — output varies every time thanks to the secure RNG.',
        },
        {
          icon: Globe,
          title: 'Copy & Download',
          desc: 'One click to copy to clipboard, one click to download as a .txt file. Works on Mac, Windows, Linux, iOS, and Android — anywhere a browser runs.',
        },
      ]}
      faqs={[
        {
          q: 'What is Lorem ipsum text used for?',
          a: 'Lorem ipsum is placeholder (dummy) text used by designers, developers, and content creators to fill layouts before the real copy is ready. It looks like natural language so you can judge typography, spacing, and layout without being distracted by readable content.',
        },
        {
          q: 'Is the generated text random?',
          a: 'Yes. Each word and sentence length is chosen with `crypto.getRandomValues` — the same cryptographic RNG browsers use for TLS. The output is different on every regeneration, so you will never get the same block twice.',
        },
        {
          q: 'Why does the first paragraph start with "Lorem ipsum dolor sit amet…"?',
          a: 'That is the canonical opening of the original Lorem ipsum passage, dating back to the 1500s. Toggling "Start with Lorem ipsum…" keeps the classic opening for the first paragraph/sentence/word-block — turn it off for fully random output.',
        },
        {
          q: 'Can I download the generated text?',
          a: 'Yes. Click the "Download .txt" button and the browser saves the current output as a UTF-8 text file named `lorem-ipsum.txt`. You can also copy it straight to your clipboard.',
        },
        {
          q: 'Is there a limit on how much I can generate?',
          a: 'You can generate up to 100 paragraphs, 100 sentences, or 500 words per pass, and you can regenerate as many times as you want. The tool is 100% free with no signup and no daily limit.',
        },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Output display */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Generated Lorem Ipsum
              </label>
              <span className="ml-auto text-[10px] font-semibold text-muted-foreground/70">
                {output.length.toLocaleString()} chars
              </span>
            </div>
            <div
              className="rounded-lg border border-border/60 bg-muted/30 px-3 py-3 text-xs sm:text-sm leading-relaxed text-foreground whitespace-pre-wrap max-h-[400px] overflow-y-auto font-mono selection:bg-primary/20"
              aria-label="Generated lorem ipsum output"
              role="textbox"
              aria-readonly="true"
            >
              {output || '—'}
            </div>
            {copied && (
              <p className="mt-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <Check className="h-3 w-3" /> Copied to clipboard
              </p>
            )}
          </div>

          {/* Unit selector */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Generate
            </label>
            <div className="grid grid-cols-3 gap-2">
              {unitButtons.map((b) => {
                const Icon = b.icon;
                const active = unit === b.key;
                return (
                  <button
                    key={b.key}
                    type="button"
                    onClick={() => setUnit(b.key)}
                    aria-pressed={active}
                    className={`inline-flex items-center justify-center gap-1.5 h-10 rounded-md border px-2 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                        : 'bg-background text-foreground border-border/60 hover:bg-muted/50'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {b.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Count slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Amount
              </label>
              <span className="text-xs font-bold text-foreground">{countLabel}</span>
            </div>
            <Slider
              value={[sliderValue]}
              min={1}
              max={100}
              step={1}
              onValueChange={(v) => setSliderValue(v[0] ?? 5)}
              aria-label="Amount"
            />
            <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1">
              <span>1 {unit === 'words' ? '(5 words)' : `(${unit === 'paragraphs' ? 'paragraph' : 'sentence'})`}</span>
              <span>100 {unit === 'words' ? '(500 words)' : `(${unit})`}</span>
            </div>
          </div>

          {/* Start with Lorem */}
          <label className="flex items-center gap-2 cursor-pointer rounded-md border border-border/40 px-2.5 py-2 hover:bg-muted/40 transition-colors">
            <Checkbox
              checked={startWithLorem}
              onCheckedChange={(v) => setStartWithLorem(v === true)}
            />
            <span className="text-[11px] font-medium text-foreground">
              Start with &ldquo;Lorem ipsum dolor sit amet&hellip;&rdquo;
            </span>
          </label>

          {/* Action buttons */}
          <div className="border-t border-border/40 pt-4 flex flex-wrap gap-2">
            <Button
              onClick={regen}
              className="flex-1 h-11 font-semibold min-w-[120px]"
            >
              <RefreshCw className="h-4 w-4 mr-2" /> Regenerate
            </Button>
            <Button
              onClick={handleCopy}
              variant="secondary"
              className="flex-1 h-11 font-semibold min-w-[120px]"
            >
              {copied ? <Check className="h-4 w-4 mr-2 text-emerald-500" /> : <Copy className="h-4 w-4 mr-2" />}
              {copied ? 'Copied!' : 'Copy'}
            </Button>
            <Button
              onClick={handleDownload}
              variant="secondary"
              className="flex-1 h-11 font-semibold min-w-[120px]"
            >
              <Download className="h-4 w-4 mr-2" /> Download .txt
            </Button>
          </div>
        </div>
      }
    />
  );
}
