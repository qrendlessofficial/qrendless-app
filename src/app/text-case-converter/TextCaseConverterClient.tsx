'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Copy, Check, ArrowLeftRight, Type, Shield, Zap, Star,
} from 'lucide-react';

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
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for non-secure contexts (HTTP, old browsers)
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
      } catch {
        /* ignore */
      }
      document.body.removeChild(ta);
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
      title="Text Case Converter"
      seoTitle="Free Text Case Converter Online — UPPER lower Title camelCase | QREndlessPro"
      seoDescription="Convert text between 9 case formats: UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case, kebab-case, CONSTANT_CASE. Live preview, copy & swap. 100% browser-based, free, no signup."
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
        <div className="space-y-5">
          {/* INPUT */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Input Text
              </label>
              <span className="ml-auto text-[10px] text-muted-foreground/70 font-medium">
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

          {/* CASE SELECTOR */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Case Format
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CASE_OPTIONS.map((opt) => {
                const active = selectedCase === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedCase(opt.key)}
                    aria-pressed={active}
                    className={[
                      'rounded-md border px-2.5 py-2 text-xs sm:text-sm font-semibold transition-colors',
                      active
                        ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                        : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40',
                    ].join(' ')}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* OUTPUT */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Converted Output
              </label>
              <span className="ml-auto text-[10px] text-muted-foreground/70 font-medium">
                {wordCount(output)} words · {charCount(output)} chars
              </span>
            </div>
            <Textarea
              value={output}
              readOnly
              placeholder="The converted text will appear here..."
              className="min-h-28 resize-y font-mono text-sm font-medium"
              aria-label="Converted output (read-only)"
            />
            {copied && (
              <p className="mt-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <Check className="h-3 w-3" /> Copied to clipboard
              </p>
            )}
          </div>

          {/* ACTION ROW */}
          <div className="border-t border-border/40 pt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
            <Button
              onClick={handleCopy}
              className="h-11 font-semibold col-span-2 sm:col-span-1"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 mr-2 text-emerald-400" /> Copied!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 mr-2" /> Copy Output
                </>
              )}
            </Button>
            <Button
              onClick={handleSwap}
              variant="secondary"
              className="h-11 font-semibold"
            >
              <ArrowLeftRight className="h-4 w-4 mr-2" /> Swap
            </Button>
            <Button
              onClick={handleClear}
              variant="secondary"
              className="h-11 font-semibold"
            >
              <Type className="h-4 w-4 mr-2" /> Clear
            </Button>
          </div>
        </div>
      }
    />
  );
}
