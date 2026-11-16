'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_GENERATOR_TOOLS } from '@/components/shared/RelatedGeneratorTools';
import { Textarea } from '@/components/ui/textarea';
import {
  Copy, Check, ArrowLeftRight, Type, Shield, Zap, Star,
  Code2, Link2, FileText, Braces, Users, Palette,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Text Case Converter — convert text between 9 case formats.
 *
 *   1. UPPERCASE      — every letter uppercase.
 *   2. lowercase      — every letter lowercase.
 *   3. Title Case     — first letter of every word uppercase, rest lowercase.
 *   4. Sentence case  — first letter after `. ! ?` and at the start uppercase.
 *   5. camelCase      — first word lowercase, subsequent words capitalized, no
 *                       separators. Splits on non-alphanumeric + case boundaries.
 *   6. PascalCase     — like camelCase but the first word is also capitalized.
 *   7. snake_case     — lowercase words joined with `_`.
 *   8. kebab-case     — lowercase words joined with `-`.
 *   9. CONSTANT_CASE  — uppercase words joined with `_`.
 *
 * 100% browser-based: the text never leaves the device. Output is regenerated
 * live (200ms debounce) as the user types or when they click a case button.
 */

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

type CaseKey =
  | 'upper'
  | 'lower'
  | 'title'
  | 'sentence'
  | 'camel'
  | 'pascal'
  | 'snake'
  | 'kebab'
  | 'constant';

const CASE_OPTIONS: { key: CaseKey; label: string }[] = [
  { key: 'upper', label: 'UPPERCASE' },
  { key: 'lower', label: 'lowercase' },
  { key: 'title', label: 'Title Case' },
  { key: 'sentence', label: 'Sentence case' },
  { key: 'camel', label: 'camelCase' },
  { key: 'pascal', label: 'PascalCase' },
  { key: 'snake', label: 'snake_case' },
  { key: 'kebab', label: 'kebab-case' },
  { key: 'constant', label: 'CONSTANT_CASE' },
];

/* ------------------------------------------------------------------ */
/* Case-conversion algorithms                                         */
/* ------------------------------------------------------------------ */

/**
 * Split an arbitrary string into "words" for snake/kebab/camel/pascal/
 * constant conversion. Splits on:
 *   1. runs of non-alphanumeric characters (spaces, punctuation, etc.)
 *   2. case boundaries:
 *      - lowercase/digit → Uppercase     (fooBar    → foo, Bar)
 *      - ALL-CAPS run → Capitalized word (HTTPRequest → HTTP, Request)
 *
 * The regex alternations in priority order:
 *   - `[A-Z]+(?=[A-Z][a-z])`  ALL-CAPS run followed by an upper+lower pair
 *     (so "HTTPRequest" yields "HTTP", leaving "Request" for the next pass).
 *   - `[A-Z]?[a-z]+`          optional single uppercase followed by lowercase
 *     (so "Request" → "Request", "foo" → "foo").
 *   - `[A-Z]+`                trailing all-caps run with no lowercase after.
 *   - `[0-9]+`                digit run.
 */
function splitWords(input: string): string[] {
  const rough = input.split(/[^a-zA-Z0-9]+/).filter(Boolean);
  const words: string[] = [];
  for (const chunk of rough) {
    const matches = chunk.match(
      /([A-Z]+(?=[A-Z][a-z])|[A-Z]?[a-z]+|[A-Z]+|[0-9]+)/g,
    );
    if (matches) {
      words.push(...matches);
    }
  }
  return words;
}

function toUpperCase(s: string): string {
  return s.toUpperCase();
}

function toLowerCase(s: string): string {
  return s.toLowerCase();
}

function toTitleCase(s: string): string {
  // Capitalize the first letter of each "word" (run of word chars + trailing
  // non-space word chars). Whitespace and separators are preserved verbatim.
  return s.replace(
    /\w\S*/g,
    (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
  );
}

function toSentenceCase(s: string): string {
  // Lowercase everything first so we don't preserve stray capitals.
  let out = s.toLowerCase();
  // Capitalize the very first alphabetic character of the string.
  out = out.replace(/^(\s*)([a-z])/, (_m, sp, c) => sp + c.toUpperCase());
  // Capitalize the first letter after each `. ! ?` followed by whitespace.
  out = out.replace(
    /([.!?]\s+)([a-z])/g,
    (_m, p, c) => p + c.toUpperCase(),
  );
  return out;
}

function toCamelCase(s: string): string {
  const words = splitWords(s);
  return words
    .map((w, i) =>
      i === 0
        ? w.toLowerCase()
        : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
    )
    .join('');
}

function toPascalCase(s: string): string {
  const words = splitWords(s);
  return words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('');
}

function toSnakeCase(s: string): string {
  return splitWords(s)
    .map((w) => w.toLowerCase())
    .join('_');
}

function toKebabCase(s: string): string {
  return splitWords(s)
    .map((w) => w.toLowerCase())
    .join('-');
}

function toConstantCase(s: string): string {
  return splitWords(s)
    .map((w) => w.toUpperCase())
    .join('_');
}

function convertCase(input: string, k: CaseKey): string {
  switch (k) {
    case 'upper': return toUpperCase(input);
    case 'lower': return toLowerCase(input);
    case 'title': return toTitleCase(input);
    case 'sentence': return toSentenceCase(input);
    case 'camel': return toCamelCase(input);
    case 'pascal': return toPascalCase(input);
    case 'snake': return toSnakeCase(input);
    case 'kebab': return toKebabCase(input);
    case 'constant': return toConstantCase(input);
  }
}

/* ------------------------------------------------------------------ */
/* Word + char counts                                                 */
/* ------------------------------------------------------------------ */

function wordCount(s: string): number {
  if (!s.trim()) return 0;
  return (s.trim().match(/\S+/g) ?? []).length;
}

function charCount(s: string): number {
  return s.length;
}

/* ------------------------------------------------------------------ */
/* UI                                                                 */
/* ------------------------------------------------------------------ */

const DEFAULT_INPUT = 'The quick brown fox jumps over the lazy dog. The cake is a lie!';

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: Type,
    title: '1. Paste Your Text',
    desc: 'Type or paste any text — a headline, a list of names, code identifiers, a sentence. Live word and character counts track both the input and the output.',
  },
  {
    icon: Zap,
    title: '2. Pick a Case Format',
    desc: 'Click one of 9 case buttons: UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case, kebab-case, or CONSTANT_CASE. Output regenerates as you type.',
  },
  {
    icon: Copy,
    title: '3. Copy or Chain Conversions',
    desc: 'Copy the result with one click, hit Swap to feed the output back in as the new input (e.g. camelCase → snake_case in two clicks), or Clear to start over.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: Code2, name: 'Developers', desc: 'Turn “user account id” into userAccountId, UserAccountId, user_account_id or USER_ACCOUNT_ID — variable names, class names, and enum keys without retyping.' },
  { icon: FileText, name: 'Writers & Editors', desc: 'Fix headlines stuck in ALL CAPS from a chat or spreadsheet: convert to Title Case for titles or Sentence case for body copy, and normalize messy pastes in one click.' },
  { icon: Link2, name: 'SEO & Slugs', desc: 'kebab-case is the search-engine-friendly format for URLs. Convert a page title to kebab-case, trim it, and paste it straight into your CMS slug field.' },
  { icon: Braces, name: 'Config & Env Files', desc: 'CONSTANT_CASE is the convention for environment variables and settings keys (MAX_RETRY_COUNT). Convert a whole list of option names without hand-editing each line.' },
  { icon: Palette, name: 'Designers & CSS', desc: 'CSS custom properties and BEM classes use kebab-case (--card-shadow-color), while React components use PascalCase. Convert between naming systems while you prototype.' },
  { icon: Users, name: 'Students & Office Work', desc: 'Clean up imported data: turn SHOUTING exports into normal sentences, standardize product names into Title Case, or make names uniform before a mail merge.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to text case converter">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Text Case Converter: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">Every case format explained — UPPERCASE to camelCase — where each one is used, and how the converter splits words so your identifiers come out right.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is a Text Case Converter?</h3>
          <p>A <strong>text case converter</strong> takes any text and rewrites it in a different capitalization style without changing the words. It sounds trivial — until you have pasted 200 rows of SHOUTING spreadsheet names into a system that expects snake_case, or had to hand-retype a headline because a CMS exported everything in caps. This tool converts between <strong>9 formats</strong> instantly, entirely in your browser, and lets you chain conversions with the Swap button so you can go camelCase → kebab-case in two clicks instead of retyping.</p>

          <h3>The 9 Case Formats at a Glance</h3>
          <ul>
            <li><strong>UPPERCASE</strong> — every letter capitalized. Used for warnings, acronyms (NASA), and SQL keywords (SELECT, WHERE).</li>
            <li><strong>lowercase</strong> — no capitals at all. Email addresses, domains, and most of the internet&rsquo;s URLs.</li>
            <li><strong>Title Case</strong> — First Letter Of Every Word Capitalized. Headlines, book titles, menu items.</li>
            <li><strong>Sentence case</strong> — Only the first letter after a . ! or ? is capitalized. Body copy, subtitles, most modern UI text.</li>
            <li><strong>camelCase</strong> — firstWordLowercaseThenCapitalized. JavaScript variables and functions.</li>
            <li><strong>PascalCase</strong> — EveryWordCapitalizedIncludingTheFirst. Class names, React components, C#/Java types.</li>
            <li><strong>snake_case</strong> — lowercase_words_joined_by_underscores. Python, Ruby, Rust, and database columns.</li>
            <li><strong>kebab-case</strong> — lowercase-words-joined-by-hyphens. URLs, CSS classes, file names, Git branches.</li>
            <li><strong>CONSTANT_CASE</strong> — UPPERCASE_WORDS_JOINED_BY_UNDERSCORES. Environment variables, config keys, enum values.</li>
          </ul>

          <h3>camelCase vs PascalCase: Which Goes Where</h3>
          <p>Both formats squash words together and capitalize each new word — the only difference is the very first letter. <strong>camelCase</strong> starts lowercase (<code>getUserById</code>), <strong>PascalCase</strong> starts uppercase (<code>UserController</code>). The convention in most ecosystems: camelCase for variables and functions, PascalCase for types, classes, and anything you can instantiate. In React it is not even style — it is syntax: components must start with an uppercase letter or the JSX compiler treats the tag as HTML.</p>
          <p>A useful side effect: converting <code>user_account_id</code> → camelCase and back is lossless with this tool, because the word splitter detects both underscores and internal capital letters. Paste existing code identifiers in and they re-format cleanly instead of merging into one word.</p>

          <h3>snake_case vs kebab-case vs CONSTANT_CASE</h3>
          <p>All three keep words visibly separated — they differ in separator and capitalization, and each owns a territory:</p>
          <ul>
            <li><strong>snake_case</strong> is the default in Python, Ruby, Rust, and SQL column names (<code>created_at</code>). Underscores survive case-insensitive systems and read as spaces.</li>
            <li><strong>kebab-case</strong> is the right choice for URLs — hyphens are the word separator search engines understand (underscores join words: <code>blue_running_shoes</code> reads as one token). Also CSS custom properties (<code>--main-color</code>) and file names, because hyphens never need escaping in shells or URLs.</li>
            <li><strong>CONSTANT_CASE</strong> signals that a value should never change: <code>MAX_FILE_SIZE</code>, <code>API_BASE_URL</code>, <code>DEFAULT_TIMEOUT_MS</code>. The visual weight is the point — a SCREAMING value in code draws the eye and says “config, not logic.”</li>
          </ul>

          <h3>Title Case vs Sentence Case for Headlines</h3>
          <p>Title Case (<em>The Quick Brown Fox Jumps</em>) dominates news headlines, book covers, and US marketing copy. Sentence case (<em>The quick brown fox jumps</em>) dominates modern UI design, European publications, and documentation — it is calmer and easier to scan. Neither is wrong; consistency is what matters. This converter&rsquo;s Title Case capitalizes the first letter of every word and lowercases the rest, so <code>THE QUICK BROWN FOX</code> becomes <code>The Quick Brown Fox</code> in one click. Sentence case lowercases everything, then re-capitalizes the first letter of the text and after every . ! or ? — so stray capitals from an ALL-CAPS paste get cleaned up too.</p>
          <p>One caveat: the Title Case algorithm capitalizes <em>every</em> word, including small words like “of” and “the”. Strict editorial style guides (Chicago, AP) skip those mid-title — if you write to one, glance over the result before publishing.</p>

          <h3>How the Converter Splits Words (Camels, Acronyms, Digits)</h3>
          <p>Converting <code>fooBar</code> to snake_case only works if the tool can see where one word ends and the next begins. The splitter here handles the three cases that actually occur in real data:</p>
          <ul>
            <li><strong>Lowercase → uppercase boundary</strong>: <code>fooBar</code> splits into <code>foo</code> + <code>Bar</code>.</li>
            <li><strong>Acronym runs</strong>: <code>HTTPRequest</code> splits into <code>HTTP</code> + <code>Request</code> — the all-caps run stays intact instead of shattering into single letters.</li>
            <li><strong>Digit runs</strong>: <code>UserID123</code> splits into <code>User</code> + <code>ID</code> + <code>123</code>, so numbers become their own word.</li>
          </ul>
          <p>Any run of non-alphanumeric characters (spaces, dashes, dots, punctuation) also acts as a separator and disappears from the joined output — that is why <code>Best-Seller List!</code> becomes <code>bestSellerList</code> with no residue.</p>

          <h3>Step-by-Step: Using the Text Case Converter</h3>
          <ol>
            <li><strong>Paste or type your text</strong> into the input box. Word and character counts update live.</li>
            <li><strong>Click a case button.</strong> The output area updates immediately (debounced 200 ms while typing so it stays snappy).</li>
            <li><strong>Compare formats.</strong> Clicking another button re-converts the same input — try camelCase, then snake_case, without retyping anything.</li>
            <li><strong>Chain with Swap.</strong> Swap feeds the output back in as the new input, so you can go UPPERCASE → Title Case → kebab-case in three clicks.</li>
            <li><strong>Check the counters.</strong> Meta titles (≤60 chars), tweet limits, and slug lengths are all easier to hit when the count is visible.</li>
            <li><strong>Copy the result.</strong> One click copies the output; the confirmation clears itself after a moment.</li>
          </ol>

          <h3>Ready to Convert Your Text?</h3>
          <p>You now know all 9 formats, where each one belongs — camelCase for JS variables, PascalCase for components, snake_case for Python, kebab-case for URLs, CONSTANT_CASE for env vars — and how the word splitter handles acronyms and digits. Scroll back up, paste your text, and convert it in one click.</p>
          <p><a href="#tool">Jump back to the text case converter above ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

export default function TextCaseConverterClient() {
  const [input, setInput] = useState(DEFAULT_INPUT);
  const [selectedCase, setSelectedCase] = useState<CaseKey>('title');
  const [output, setOutput] = useState('');
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced (200ms) regeneration whenever the input text or the selected
  // case format changes. The debounce is shared between typing and case
  // button clicks to keep the output consistent and avoid flicker.
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setOutput(convertCase(input, selectedCase));
      setCopied(false);
    }, 200);
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [input, selectedCase]);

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

  const handleSwap = useCallback(() => {
    if (!output) return;
    setInput(output);
    setCopied(false);
  }, [output]);

  const handleClear = useCallback(() => {
    setInput('');
    setCopied(false);
  }, []);

  return (
    <GeneratorToolShell
      demoImage={
        <ToolDemoImage
          src="/images/generator-tools/text-case-converter.webp"
          alt="Free online text case converter converting text to UPPERCASE, lowercase, Title Case, camelCase, snake_case, and kebab-case"
        />
      }
      title="Text Case Converter"
      seoTitle="Free Text Case Converter Online — UPPER lower Title camelCase | QREndless"
      seoDescription="Convert text between 9 case formats: UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case, kebab-case, CONSTANT_CASE. Live preview, copy & swap. 100% browser-based, free, no signup."
      bareTool
      icon={Type}
      statusNote="100% on-device"
      tagline="12 case styles — camel, snake, kebab, Title and more."
      inlineNav={<ToolMoreNav tools={ALL_GENERATOR_TOOLS} currentHref="/text-case-converter/" family="Generators" />}
      features={[
        {
          icon: Type,
          title: '9 Case Formats',
          desc: 'Convert text to UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case, kebab-case or CONSTANT_CASE with a single click — perfect for headings, code identifiers, slugs and constants.',
        },
        {
          icon: Zap,
          title: 'Live Preview',
          desc: 'Output updates as you type, debounced to 200ms so typing stays snappy. Click another case button and the same input is reconverted instantly — no copy-pasting between tabs.',
        },
        {
          icon: Shield,
          title: '100% Private',
          desc: 'All conversion happens entirely in your browser. Your text is never uploaded, logged, or sent to any server. No signup, no tracking, no rate limits — works offline.',
        },
        {
          icon: Star,
          title: 'Word & Char Count',
          desc: 'Live word and character counts for both the input and the converted output, so you can keep an eye on length limits for tweets, meta titles, slugs or commit messages.',
        },
      ]}
      faqs={[
        {
          q: 'What is the difference between Title Case and Sentence case?',
          a: 'Title Case capitalizes the first letter of every word: "the quick brown fox" → "The Quick Brown Fox". Sentence case only capitalizes the first letter of each sentence (after a `.`, `!` or `?` and at the start of the text), leaving all other words lowercase: "the quick brown fox. he runs!" → "The quick brown fox. He runs!".',
        },
        {
          q: 'What is the difference between camelCase and PascalCase?',
          a: 'camelCase starts with a lowercase letter and capitalizes only the first letter of each subsequent word: "user account id" → "userAccountId". PascalCase (also called UpperCamelCase) capitalizes the first letter of every word including the first one: "user account id" → "UserAccountId". camelCase is used for JS variables, PascalCase for TypeScript/Java class names and React components.',
        },
        {
          q: 'When should I use snake_case, kebab-case or CONSTANT_CASE?',
          a: 'snake_case joins lowercase words with underscores (used for Python, Ruby, Rust variables). kebab-case joins them with hyphens (used for CSS classes, URL slugs, file names). CONSTANT_CASE uppercases everything and joins with underscores (used for enum values, configuration keys, environment variables like `MAX_FILE_SIZE`).',
        },
        {
          q: 'How are case boundaries detected in camelCase input?',
          a: 'The split algorithm handles three patterns: (1) lowercase → uppercase (fooBar → foo, Bar), (2) ALL-CAPS run followed by a Capitalized word (HTTPRequest → HTTP, Request), and (3) digit runs (UserID123 → User, ID, 123). Non-alphanumeric characters (spaces, dashes, dots, punctuation) also act as separators.',
        },
        {
          q: 'Is this tool free and private?',
          a: 'Yes — completely free with no signup, no daily limit, and no upload. All conversion runs in your browser using JavaScript string operations only. Open your browser DevTools Network tab and you will see zero requests while typing: nothing leaves your device.',
        },
      ]}
      toolArea={
        <div className="space-y-4">
          {/* ── Output panel (the instrument) ── */}
          <div className="rounded-lg border border-border bg-card">
            <div className="flex items-center gap-2 border-b border-border px-3.5 py-2">
              <span className="min-w-0 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                Converted Output
              </span>
              <span className="ml-auto shrink-0 font-mono text-[11px] font-semibold text-muted-foreground">
                {wordCount(output)} words · {charCount(output)} chars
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
            <Textarea
              value={output}
              readOnly
              placeholder="The converted text will appear here..."
              className="min-h-28 resize-y font-mono text-sm font-medium"
              aria-label="Converted output (read-only)"
            />
          </div>
          {copied && (
            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
              <Check className="h-3 w-3" /> Copied to clipboard
            </p>
          )}

          {/* ── Split: input ⇄ case format + actions ── */}
          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            {/* Input panel */}
            <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Input Text</span>
                <span className="shrink-0 font-mono text-[11px] font-semibold text-muted-foreground">
                  {wordCount(input)} words · {charCount(input)} chars
                </span>
              </div>
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type or paste the text you want to convert..."
                className="min-h-28 resize-y font-medium"
                aria-label="Input text to convert"
              />
            </div>

            {/* Case format panel */}
            <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                Case Format
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {CASE_OPTIONS.map((opt) => {
                  const active = selectedCase === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setSelectedCase(opt.key)}
                      aria-pressed={active}
                      className={`inline-flex cursor-pointer items-center justify-center rounded-md border px-2.5 py-2.5 font-mono text-[11.5px] font-semibold transition ${
                        active
                          ? 'border-primary bg-primary text-primary-foreground hover:bg-primary'
                          : 'border-border bg-card text-foreground hover:border-foreground/50 hover:bg-muted/40'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-[13px] font-bold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-none"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-400" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" /> Copy Output
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleSwap}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" /> Swap
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40"
                >
                  <Type className="h-3.5 w-3.5" /> Clear
                </button>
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
