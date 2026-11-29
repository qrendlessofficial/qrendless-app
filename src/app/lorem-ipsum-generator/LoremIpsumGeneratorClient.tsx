'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_GENERATOR_TOOLS } from '@/components/shared/RelatedGeneratorTools';
import { Slider } from '@/components/ui/slider';
import {
  Copy, RefreshCw, Check, Download, Shield, Zap, Star, Globe,
  AlignLeft, AlignJustify, Type, Layers, FileText, Wrench, Palette, Users,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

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

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: Type,
    title: '1. Choose Unit + Amount',
    desc: 'Pick paragraphs, sentences, or words and slide the amount from 1 to 100 (500 words). Paragraphs are 3–6 sentences; sentences run 8–20 words, just like classic dummy text.',
  },
  {
    icon: Zap,
    title: '2. Generate Fresh Text',
    desc: 'Words are drawn with crypto.getRandomValues from the canonical ~80-word Lorem ipsum vocabulary, so every click produces a different, natural-looking block of placeholder.',
  },
  {
    icon: Copy,
    title: '3. Copy or Download',
    desc: 'Toggle the classic “Lorem ipsum dolor sit amet…” opening on or off, then copy the output to your clipboard or download it as a .txt file for your design files.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: Layers, name: 'Web & UI Designers', desc: 'Fill wireframes and hi-fi mockups with realistic text blocks to judge line length, spacing, and hierarchy before a single real word is written.' },
  { icon: Palette, name: 'Marketing Mockups', desc: 'Drop placeholder copy into landing page drafts, ad previews, and email templates so stakeholders react to layout now and wording later.' },
  { icon: FileText, name: 'Print & Publishing', desc: 'Flow dummy text through magazine spreads, book galleys, and brochure grids to see how columns balance and where images should break the text.' },
  { icon: Wrench, name: 'Developers & QA', desc: 'Seed components, templates, and databases with believable-length content to test truncation, pagination, overflow, and empty-vs-filled states.' },
  { icon: Users, name: 'Agencies & Client Work', desc: 'Present drafts without lorem-barren gaps — or without accidental real copy clients mistake for final. Placeholder keeps reviews on structure, not wording.' },
  { icon: Star, name: 'Templates & Themes', desc: 'Ship theme demos, CMS starter content, and portfolio samples with neutral text that does not need translating, licensing, or fact-checking.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to lorem ipsum generator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Lorem Ipsum Generator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">Where Lorem ipsum comes from, why designers still use it, which unit fits your mockup, how much text you actually need, and the alternatives worth knowing.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is Lorem Ipsum (and Why Is It Latin)?</h3>
          <p><strong>Lorem ipsum</strong> is scrambled pseudo-Latin used as placeholder text since the 1500s, when a printer scrambled a passage of Cicero&rsquo;s “De Finibus Bonorum et Malorum” to make a type-specimen book. The scrambled words have just enough letter-pattern realism — varied word lengths, punctuation, capitalization — that your eye treats a paragraph as real text instead of a gray box. It has been the typesetting industry&rsquo;s dummy text for five centuries and the web inherited the habit with Letraset sheets and Aldus PageMaker.</p>
          <p>This generator rebuilds that text from the canonical ~80-word vocabulary, with crypto-secure randomness choosing every word and sentence length — so output varies each time instead of repeating the same tired three paragraphs.</p>

          <h3>Why Placeholder Text Instead of Real Copy?</h3>
          <ul>
            <li><strong>Content and design move at different speeds.</strong> Layout work should not block on copywriting — placeholder lets the design proceed and the words land later.</li>
            <li><strong>Readable text hijacks review.</strong> Give stakeholders a draft with real words and the meeting becomes a copy edit. Lorem ipsum keeps attention on hierarchy, spacing, and imagery.</li>
            <li><strong>Neutral text measures honestly.</strong> Lorem ipsum&rsquo;s average word length is close to English, so line counts and column fills approximate real behavior without any language&rsquo;s quirks.</li>
            <li><strong>Nothing is accidentally published.</strong> A page full of “dolor sit amet” is visibly unfinished; leaked draft copy is not.</li>
          </ul>

          <h3>Paragraphs, Sentences, or Words: Which Unit When</h3>
          <ul>
            <li><strong>Paragraphs</strong> for body-copy regions — article pages, card grids, testimonial sections. Paragraph breaks matter because they control visual rhythm; 3–6 sentences each mirrors real publishing.</li>
            <li><strong>Sentences</strong> for headlines, CTAs, pull quotes, and text that will never wrap — anywhere you need a controlled amount of content without committing to a full block.</li>
            <li><strong>Words</strong> for precise constraints: a 30-word meta description slot, a two-line button label, a character-limited input. Count exact words instead of eyeballing a paragraph.</li>
          </ul>

          <h3>Should It Start with “Lorem ipsum dolor sit amet…”?</h3>
          <p>The canonical opening — <em>Lorem ipsum dolor sit amet, consectetur adipiscing elit…</em> — is the most recognized sentence in design. Keeping it (the default here) signals instantly to any viewer that this is placeholder, and matches the output of every classic Lorem ipsum tool, which matters when comparing mockups. Turn it off when you want fully random text: repeating the same opening across dozens of mock screens can make clients think you pasted the same block everywhere.</p>

          <h3>How Much Placeholder Text Do You Need?</h3>
          <p>A rough field guide: a hero headline takes 1–2 sentences (8–20 words); a product card takes 1 short paragraph; a blog page needs 3–5 paragraphs to show heading, body, and pull-quote styles; a magazine spread wants 5–10 paragraphs to balance columns. For database seeding, 100 paragraphs stresses pagination and lazy-loading better than 5. Generate more than you need and trim — the Slider goes to 100 paragraphs / 500 words per pass, and Regenerate gives you a different block whenever the first one feels wrong.</p>

          <h3>Lorem Ipsum Alternatives and When to Use Them</h3>
          <ul>
            <li><strong>Classic Lorem ipsum</strong> — the universal default. Best when reviewers know the convention.</li>
            <li><strong>“Cupcake ipsum” / themed filler</strong> — real words from one topic; friendlier for client demos where Latin feels alien.</li>
            <li><strong>Localized placeholder</strong> — for international products, dummy text in the target language exposes font and wrapping problems Latin hides.</li>
            <li><strong>Real, final copy</strong> — the only text that reveals true line breaks and widow words. Swap it in before handoff; Lorem ipsum is a stand-in, not a destination.</li>
          </ul>

          <h3>Step-by-Step: Using the Lorem Ipsum Generator</h3>
          <ol>
            <li><strong>Pick the unit.</strong> Paragraphs for body copy, sentences for headings and quotes, words for exact counts.</li>
            <li><strong>Set the amount.</strong> 1–100 on the slider; in words mode each step is 5 words, up to 500.</li>
            <li><strong>Choose the opening.</strong> Keep “Lorem ipsum dolor sit amet…” for the classic look, disable it for fully random output.</li>
            <li><strong>Regenerate until it fits.</strong> Every pass is a new draw — different sentence lengths and word mixes.</li>
            <li><strong>Copy</strong> straight into Figma, your CMS, or code, or <strong>download .txt</strong> to attach to a ticket.</li>
          </ol>

          <h3>Ready to Generate Placeholder Text?</h3>
          <p>You know why the industry standard exists, which unit fits which layout, how much text a hero or a spread needs, and when to keep the classic opening. Scroll back up, slide to your amount, and fill your mockup with realistic dummy text in one click.</p>
          <p><a href="#tool">Jump back to the lorem ipsum generator above ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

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
    const ok = await safeCopyToClipboard(output);
    setCopied(ok);
    if (ok) {
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Copy failed — please copy manually.');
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
      demoImage={
        <ToolDemoImage
          src="/images/generator-tools/lorem-ipsum-generator.webp"
          alt="Free online lorem ipsum generator producing placeholder text by paragraphs, sentences, or words"
        />
      }
      title="Lorem Ipsum Generator"
      seoTitle="Free Lorem Ipsum Generator Online — Placeholder Text | QREndless"
      seoDescription="Generate Lorem ipsum placeholder text in paragraphs, sentences, or words (up to 500). 100% browser-based using the Web Crypto API. No signup, no upload, unlimited. Copy or download as .txt."
      bareTool
      icon={Type}
      statusNote="100% on-device"
      tagline="Paragraphs, sentences or words of clean placeholder text."
      inlineNav={<ToolMoreNav tools={ALL_GENERATOR_TOOLS} currentHref="/lorem-ipsum-generator/" family="Generators" />}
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
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
          {/* ── Controls panel ── */}
          <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Generate
            </div>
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
                    className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border px-2 py-2.5 font-mono text-[11.5px] font-semibold transition ${
                      active
                        ? 'border-primary bg-primary text-primary-foreground hover:bg-primary'
                        : 'border-border bg-card text-foreground hover:border-foreground/50 hover:bg-muted/40'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {b.label}
                  </button>
                );
              })}
            </div>

            <div className="mb-2 mt-4 flex items-baseline justify-between">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Amount</span>
              <span className="font-mono text-[11px] font-semibold text-muted-foreground">{countLabel}</span>
            </div>
            <Slider
              value={[sliderValue]}
              min={1}
              max={100}
              step={1}
              onValueChange={(v) => setSliderValue(v[0] ?? 5)}
              aria-label="Amount"
            />
            <div className="mt-1 flex justify-between font-mono text-[9px] text-muted-foreground">
              <span>1 {unit === 'words' ? '(5 words)' : `(${unit === 'paragraphs' ? 'paragraph' : 'sentence'})`}</span>
              <span>100 {unit === 'words' ? '(500 words)' : `(${unit})`}</span>
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={() => setStartWithLorem(!startWithLorem)}
                aria-pressed={startWithLorem}
                className="flex cursor-pointer items-center gap-2.5 text-left"
              >
                <span className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors ${startWithLorem ? 'border-primary bg-primary' : 'border-border bg-muted'}`}>
                  <span className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-all ${startWithLorem ? 'left-[18px] bg-primary-foreground' : 'left-[3px] bg-muted-foreground/50'}`} />
                </span>
                <span className="text-[13px] font-medium text-foreground">
                  Start with &ldquo;Lorem ipsum dolor sit amet&hellip;&rdquo;
                </span>
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
              <button
                type="button"
                onClick={regen}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-[13px] font-bold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-none"
              >
                <RefreshCw className="h-4 w-4" /> Regenerate
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40"
              >
                <Download className="h-3.5 w-3.5" /> Download .txt
              </button>
            </div>
          </div>

          {/* ── Output panel (the instrument) ── */}
          <div>
            <div className="rounded-lg border border-border bg-card">
              <div className="flex items-center gap-2 border-b border-border px-3.5 py-2">
                <span className="min-w-0 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Generated Lorem Ipsum
                </span>
                <span className="ml-auto shrink-0 font-mono text-[11px] font-semibold text-muted-foreground">
                  {output.length.toLocaleString()} chars
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label="Copy output"
                  className="flex shrink-0 cursor-pointer items-center justify-center rounded border border-border bg-muted/40 p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-95"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
              <div
                className="max-h-[360px] overflow-y-auto whitespace-pre-wrap px-4 py-3 font-mono text-xs leading-relaxed text-foreground selection:bg-primary/20 sm:text-sm"
                aria-label="Generated lorem ipsum output"
                role="textbox"
                aria-readonly="true"
              >
                {output || '—'}
              </div>
            </div>
            {copied && (
              <p className="mt-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <Check className="h-3 w-3" /> Copied to clipboard
              </p>
            )}
          </div>
        </div>
      }
      howItWorks={HOW_IT_WORKS}
      useCases={USE_CASES}
      guide={guideContent}
          />
  );
}
