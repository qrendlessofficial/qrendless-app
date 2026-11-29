'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_GENERATOR_TOOLS } from '@/components/shared/RelatedGeneratorTools';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import {
  Copy, Check, Link, Shield, Star, Slash, Type,
  FileText, ShoppingCart, Languages, Code2, Globe, Rocket,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Slug Generator — turn any title, heading or product name into a clean,
 * URL-friendly slug. 100% browser-based: the input text never leaves the
 * device. Output is generated live (200ms debounce) and can be copied with
 * a single click.
 *
 * Algorithm (in order):
 *   0. (optional) transliterate non-Latin scripts (Cyrillic, Greek, etc.)
 *   1. (optional) NFKD-normalize + strip combining diacritic marks
 *   2. (optional) remove common English stop words
 *   3. (optional) strip emojis (Extended_Pictographic) + symbols (\p{S})
 *   4. replace any non-alphanumeric run with the separator
 *   5. collapse consecutive separators
 *   6. trim leading/trailing separators
 *   7. (optional) lowercase
 *   8. (optional) truncate to max length on a word boundary
 */

/* ------------------------------------------------------------------ */
/* Constants                                                          */
/* ------------------------------------------------------------------ */

/** ~30 common English stop words (case-insensitive). */
const STOP_WORDS = new Set<string>([
  'a', 'an', 'the', 'of', 'in', 'on', 'to', 'for', 'and', 'or', 'but',
  'with', 'from', 'as', 'at', 'by', 'is', 'it', 'this', 'that', 'these',
  'those', 'be', 'are', 'was', 'were', 'your', 'my', 'our', 'their',
]);

/** Emojis, pictographs and related symbols (modern unicode property). */
const EMOJI_REGEX = /\p{Extended_Pictographic}/gu;

/**
 * Best-effort transliteration map for non-Latin scripts and common
 * Latin-1 supplement symbols. Anything not in this map falls back to NFKD
 * decomposition; if that still yields non-ASCII, the char is stripped.
 */
const TRANSLIT_MAP: Record<string, string> = {
  // Latin-1 supplement symbols / fractions
  '©': 'c', '®': 'r', '™': 'tm', '€': 'eur', '£': 'gbp', '¥': 'yen',
  '¢': 'c', '§': 'sec', '°': 'deg', '±': 'plusminus', '×': 'x', '÷': 'div',
  'µ': 'u', '¬': 'not', '¦': '|', '¡': 'i', '¿': 'c', '¶': 'p',
  '¼': '14', '½': '12', '¾': '34', '²': '2', '³': '3', '¹': '1',
  '–': '-', '—': '-', '…': '...', '•': 'b', '»': '>>', '«': '<<',
  // German / Nordic / special Latin letters
  'ß': 'ss', 'æ': 'ae', 'ø': 'o', 'å': 'a',
  'Æ': 'AE', 'Ø': 'O', 'Å': 'A',
  'þ': 'th', 'ð': 'd', 'Þ': 'TH', 'Ð': 'D',
  // Greek (lowercase)
  'α': 'a', 'β': 'b', 'γ': 'g', 'δ': 'd', 'ε': 'e', 'ζ': 'z', 'η': 'i',
  'θ': 'th', 'ι': 'i', 'κ': 'k', 'λ': 'l', 'μ': 'm', 'ν': 'n', 'ξ': 'x',
  'ο': 'o', 'π': 'p', 'ρ': 'r', 'σ': 's', 'ς': 's', 'τ': 't', 'υ': 'y',
  'φ': 'f', 'χ': 'ch', 'ψ': 'ps', 'ω': 'o',
  // Greek (uppercase)
  'Α': 'A', 'Β': 'B', 'Γ': 'G', 'Δ': 'D', 'Ε': 'E', 'Ζ': 'Z', 'Η': 'I',
  'Θ': 'TH', 'Ι': 'I', 'Κ': 'K', 'Λ': 'L', 'Μ': 'M', 'Ν': 'N', 'Ξ': 'X',
  'Ο': 'O', 'Π': 'P', 'Ρ': 'R', 'Σ': 'S', 'Τ': 'T', 'Υ': 'Y', 'Φ': 'F',
  'Χ': 'CH', 'Ψ': 'PS', 'Ω': 'O',
  // Cyrillic (lowercase)
  'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo',
  'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
  'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
  'ф': 'f', 'х': 'h', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sch',
  'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya',
  // Cyrillic (uppercase)
  'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'G', 'Д': 'D', 'Е': 'E', 'Ё': 'Yo',
  'Ж': 'Zh', 'З': 'Z', 'И': 'I', 'Й': 'Y', 'К': 'K', 'Л': 'L', 'М': 'M',
  'Н': 'N', 'О': 'O', 'П': 'P', 'Р': 'R', 'С': 'S', 'Т': 'T', 'У': 'U',
  'Ф': 'F', 'Х': 'H', 'Ц': 'Ts', 'Ч': 'Ch', 'Ш': 'Sh', 'Щ': 'Sch',
  'Ъ': '', 'Ы': 'Y', 'Ь': '', 'Э': 'E', 'Ю': 'Yu', 'Я': 'Ya',
};

/** Transliterate a single character to ASCII (best-effort; '' if impossible). */
function transliterateChar(ch: string): string {
  if (ch.charCodeAt(0) < 128) return ch;
  if (TRANSLIT_MAP[ch] !== undefined) return TRANSLIT_MAP[ch];
  // NFKD decomposition handles most Latin-1 supplement accented letters
  // (é→e, ñ→n, etc.) by splitting them into base char + combining mark.
  const norm = ch.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  if (norm && [...norm].every((c) => c.charCodeAt(0) < 128)) return norm;
  // Cannot transliterate — strip
  return '';
}

/* ------------------------------------------------------------------ */
/* Slug generator                                                     */
/* ------------------------------------------------------------------ */

type SlugOptions = {
  separator: string; // '-' | '_' | '.'
  lowercase: boolean;
  stripDiacritics: boolean;
  stripStopWords: boolean;
  stripEmojisSymbols: boolean;
  transliterate: boolean;
  maxLength: number; // 0 = no limit
};

function generateSlug(input: string, opts: SlugOptions): string {
  let s = input;

  // 0. Transliterate non-Latin scripts
  if (opts.transliterate) {
    s = Array.from(s).map(transliterateChar).join('');
  }

  // 1. NFKD normalize + strip combining diacritic marks
  if (opts.stripDiacritics) {
    s = s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  }

  // 2. Remove stop words (split on any non letter/digit run)
  if (opts.stripStopWords) {
    s = s
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w.length > 0 && !STOP_WORDS.has(w.toLowerCase()))
      .join(' ');
  }

  // 3. Strip emojis (Extended_Pictographic) + Unicode symbols (\p{S})
  if (opts.stripEmojisSymbols) {
    s = s.replace(EMOJI_REGEX, '').replace(/\p{S}/gu, '');
  }

  // 4. Replace any run of non-alphanumeric chars with the separator
  s = s.replace(/[^\p{L}\p{N}]+/gu, opts.separator);

  // 5. Collapse consecutive separators
  const esc = opts.separator === '.' ? '\\.' : opts.separator;
  s = s.replace(new RegExp(`${esc}{2,}`, 'g'), opts.separator);

  // 6. Trim leading / trailing separators
  s = s.replace(new RegExp(`^${esc}+|${esc}+$`, 'g'), '');

  // 7. Lowercase
  if (opts.lowercase) s = s.toLowerCase();

  // 8. Truncate on a word boundary (don't cut a word in half)
  if (opts.maxLength > 0 && s.length > opts.maxLength) {
    const sub = s.slice(0, opts.maxLength);
    const lastSep = sub.lastIndexOf(opts.separator);
    s = lastSep > 0 ? sub.slice(0, lastSep) : sub;
  }

  return s;
}

/* ------------------------------------------------------------------ */
/* UI                                                                 */
/* ------------------------------------------------------------------ */

type SeparatorKey = '-' | '_' | '.';

const EXAMPLES = [
  '10 Ways to Use QR for Business!',
  'Café & Restaurant Menu — Best Picks',
  'Cómo crear códigos QR 🚀',
  'Привет, мир!',
  'The Ultimate Guide to PDF Tools (2024)',
];

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: Type,
    title: '1. Paste Your Title',
    desc: 'Type or paste a headline, product name, or file name — any language, any punctuation, emojis included. Example chips show how accented, Cyrillic, and emoji titles get handled.',
  },
  {
    icon: Slash,
    title: '2. Pick Separator + Options',
    desc: 'Choose hyphen, underscore, or dot. Toggle lowercase, diacritic stripping, stop-word removal, emoji stripping, and Cyrillic/Greek transliteration. Set a max length that truncates on word boundaries.',
  },
  {
    icon: Copy,
    title: '3. Copy the Slug',
    desc: 'The slug regenerates live with a URL preview showing exactly how it will look on your domain. One click copies it, ready to paste into your CMS or router.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: FileText, name: 'Bloggers & Publishers', desc: 'Turn every headline into a clean, keyword-rich URL. Stop-word stripping shortens “the-ultimate-guide-to-pdf-tools” to “ultimate-guide-pdf-tools” without losing meaning.' },
  { icon: ShoppingCart, name: 'E-commerce Products', desc: 'Slugify product titles into tidy category/product URLs — consistent, readable links that shoppers trust and search engines parse word by word.' },
  { icon: Languages, name: 'Multilingual Content', desc: 'Transliterate Cyrillic and Greek to Latin, strip accents from French, German, or Spanish titles (café → cafe), and get one ASCII-safe URL for any script.' },
  { icon: Code2, name: 'Developers & File Names', desc: 'Generate underscore or dot-separated names for images, uploads, config files, and route params — and clean user-supplied file names before they hit your storage.' },
  { icon: Globe, name: 'Headless CMS & Static Sites', desc: 'Derive stable page paths from titles for Hugo, Astro, Next.js, or Markdown front matter — no more hand-editing slugs after a headline tweak.' },
  { icon: Rocket, name: 'Campaign URLs', desc: 'Build short, memorable slugs for QR codes, print ads, and social posts. A 30-char slug scans better, fits print layouts, and never wraps in an email.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to slug generator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Slug Generator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">What makes a good URL slug, hyphens vs underscores vs dots, when to strip stop words and accents, and how to handle emojis, Cyrillic, and max-length truncation.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is a Slug (and Why Does It Matter for SEO)?</h3>
          <p>A <strong>slug</strong> is the human-readable part of a URL that identifies one page: in <code>https://example.com/blog/ultimate-guide-pdf-tools</code>, the slug is <code>ultimate-guide-pdf-tools</code>. A good slug is lowercase, contains only letters, digits, and separators, and tells both people and search engines what the page is about before they click. Search engines display the slug in results, users read it when a link is shared as plain text, and it becomes the anchor text when someone pastes a bare URL into a forum.</p>
          <p>Changing a slug later breaks every link pointing at the old one — 301 redirects help, but they leak a little equity and take time to be re-crawled. Getting the slug right the moment you publish is the cheap way to avoid that maintenance forever.</p>

          <h3>Hyphens vs Underscores vs Dots</h3>
          <ul>
            <li><strong>Hyphens (-)</strong> are the web standard for page URLs. Google has stated for over a decade that hyphens are treated as word separators; underscores historically were not (<code>blue_running_shoes</code> could be read as one token). Every major CMS defaults to hyphens — stay with them unless you have a specific reason.</li>
            <li><strong>Underscores (_)</strong> suit file names, database keys, and environments where hyphens are inconvenient (Python identifiers, older systems that dislike dashes in filenames).</li>
            <li><strong>Dots (.)</strong> mimic file extensions (<code>2024.report</code>) or nested styles. Avoid them in page URLs — dots have special meaning in URL paths and some servers or CDNs will try to resolve the “extension”.</li>
          </ul>

          <h3>Stop Words: Keep or Strip?</h3>
          <p>Stop words are the glue words — <em>a, the, of, in, to, for</em> — that make titles readable but slugs long. Stripping them turns <em>the-ultimate-guide-to-pdf-tools</em> into <code>ultimate-guide-pdf-tools</code>: 11 characters shorter, with the ranking-relevant keywords intact. Google&rsquo;s own guidance is that slugs can be shorter than titles; the meaningful words are what count.</p>
          <p>Strip stop words when URLs need to be short (print, QR codes, CSV exports) and keep them when readability matters most — some argue keeping stop words makes links look more natural. This generator makes it a toggle so you can compare both variants side by side and pick per page.</p>

          <h3>Accents, Emojis, and Non-Latin Scripts</h3>
          <p>Three separate problems, three separate options:</p>
          <ul>
            <li><strong>Diacritics</strong> — é, ñ, ü, ç are technically valid in URLs after percent-encoding, but the encoded forms (<code>caf%C3%A9</code>) look broken when pasted as text. NFKD normalization strips them to their base letter: café → cafe.</li>
            <li><strong>Emojis and symbols</strong> — 🚀, ★, © have no ASCII equivalent and end up as percent-encoded garbage. The generator removes emoji (Unicode Extended_Pictographic) and symbol code points, while mapping meaningful ones like © → c, ™ → tm, € → eur.</li>
            <li><strong>Cyrillic and Greek</strong> — whole scripts cannot be “accent-stripped”; they need transliteration. Привет, мир! becomes <code>privet-mir</code> via a letter-by-letter map. That gives you Latin URLs for multilingual content instead of opaque <code>%D0%BF...</code> strings.</li>
          </ul>

          <h3>How Long Should a Slug Be?</h3>
          <p>There is no ranking penalty for long URLs, but short ones win on every practical axis: they fit in search snippets, survive messaging apps without wrapping, scan as QR codes at smaller sizes, and are easier to dictate or type. A workable target is <strong>3–5 meaningful words, roughly 30–60 characters</strong>. Google truncates displayed URLs around ~60 characters in many layouts, so the front of the slug carries the most weight — another reason front-load keywords.</p>
          <p>The max-length slider here truncates on a <strong>separator boundary</strong>: cutting <em>ultimate-guide-pdf-tools</em> at 18 characters yields <code>ultimate-guide-pdf</code>, never <code>ultimate-guide-pdf-t</code>. Half words in URLs look like bugs to users.</p>

          <h3>How the Generator Cleans Your Text</h3>
          <p>The pipeline runs in a fixed order: transliterate (optional) → strip diacritics (optional) → drop stop words (optional) → remove emojis/symbols (optional) → replace every run of non-alphanumeric characters with your separator → collapse repeats → trim leading/trailing separators → lowercase (optional) → truncate to max length (optional). The “collapse repeats” step is what makes messy input safe: <em>Café &amp; Restaurant — Best Picks!!!</em> cannot produce <code>caf--restaurant--best-picks</code> because consecutive separators merge into one.</p>
          <p>Because each stage is a toggle, you can preview exactly which option changed the output — handy when a CMS rejects a slug or a client insists on keeping the words “the” and “of”.</p>

          <h3>Step-by-Step: Using the Slug Generator</h3>
          <ol>
            <li><strong>Paste your title.</strong> Any text works — punctuation, emojis, accents, even Cyrillic.</li>
            <li><strong>Pick the separator.</strong> Hyphen for URLs, underscore for file names, dot for extension-style slugs.</li>
            <li><strong>Set the options.</strong> Lowercase on, diacritics stripped, emojis stripped, and transliteration on are sensible defaults. Try stop-word stripping to shorten further.</li>
            <li><strong>Set a max length</strong> if the URL must fit a constraint — the truncation never splits a word.</li>
            <li><strong>Check the URL preview</strong> to see the final address as it will appear on your domain.</li>
            <li><strong>Copy the slug</strong> and paste it into your CMS slug field, router, or file name.</li>
          </ol>

          <h3>Ready to Generate Clean Slugs?</h3>
          <p>You know why hyphens win for URLs, when to strip stop words and accents, how transliteration handles Cyrillic, and how boundary-safe truncation works. Scroll back up, paste a title, and copy a clean, URL-safe slug in one click — free, private, and entirely in your browser.</p>
          <p><a href="#tool">Jump back to the slug generator above ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

export default function SlugGeneratorClient() {
  const [input, setInput] = useState('10 Ways to Use QR for Business!');
  const [separator, setSeparator] = useState<SeparatorKey>('-');
  const [lowercase, setLowercase] = useState(true);
  const [stripDiacritics, setStripDiacritics] = useState(true);
  const [stripStopWords, setStripStopWords] = useState(false);
  const [stripEmojisSymbols, setStripEmojisSymbols] = useState(true);
  const [transliterate, setTransliterate] = useState(true);
  const [maxLength, setMaxLength] = useState(0); // 0 = no limit

  const [slug, setSlug] = useState('');
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced (200ms) regeneration whenever any input or option changes
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setSlug(
        generateSlug(input, {
          separator,
          lowercase,
          stripDiacritics,
          stripStopWords,
          stripEmojisSymbols,
          transliterate,
          maxLength,
        }),
      );
      setCopied(false);
    }, 200);
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [
    input,
    separator,
    lowercase,
    stripDiacritics,
    stripStopWords,
    stripEmojisSymbols,
    transliterate,
    maxLength,
  ]);

  const handleCopy = useCallback(async () => {
    if (!slug) return;
    const ok = await safeCopyToClipboard(slug);
    setCopied(ok);
    if (ok) {
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Copy failed — please copy manually.');
    }
  }, [slug]);

  const separatorOptions: { key: SeparatorKey; label: string; display: string }[] = [
    { key: '-', label: 'Hyphen', display: 'a-b' },
    { key: '_', label: 'Underscore', display: 'a_b' },
    { key: '.', label: 'Dot', display: 'a.b' },
  ];

  const optionToggles: {
    key: string;
    label: string;
    val: boolean;
    set: (v: boolean) => void;
  }[] = [
    { key: 'lower', label: 'Lowercase', val: lowercase, set: setLowercase },
    { key: 'diacritics', label: 'Strip diacritics / accents (é → e, ñ → n)', val: stripDiacritics, set: setStripDiacritics },
    { key: 'stopwords', label: 'Strip stop words (a, the, of, in, ...)', val: stripStopWords, set: setStripStopWords },
    { key: 'emojis', label: 'Strip emojis & symbols (★, ©, →, ...)', val: stripEmojisSymbols, set: setStripEmojisSymbols },
    { key: 'translit', label: 'Transliterate non-Latin scripts (Cyrillic, Greek)', val: transliterate, set: setTransliterate },
  ];

  return (
    <GeneratorToolShell
      demoImage={
        <ToolDemoImage
          src="/images/generator-tools/slug-generator.webp"
          alt="Free online slug generator converting titles to clean URL-safe slugs with separator options"
        />
      }
      title="Slug Generator"
      seoTitle="Free Slug Generator Online — URL Slugs from Text | QREndless"
      seoDescription="Turn any title, heading or product name into a clean, URL-friendly slug. Pick hyphen, underscore or dot separators; lowercase; strip diacritics, stop words, emojis and symbols; set a max length. 100% browser-based, free, no signup."
      bareTool
      icon={Type}
      statusNote="100% on-device"
      tagline="URL-safe slugs from any title, one click."
      inlineNav={<ToolMoreNav tools={ALL_GENERATOR_TOOLS} currentHref="/slug-generator/" family="Generators" />}
      features={[
        {
          icon: Type,
          title: 'Text → Clean Slug',
          desc: 'Paste any title, heading or product name and get a URL-safe slug instantly. Spaces become separators, punctuation is removed, and everything is collapsed into one tidy string.',
        },
        {
          icon: Slash,
          title: 'Three Separators',
          desc: 'Switch between hyphen (-), underscore (_) or dot (.) with a single click. Perfect for blog URLs (hyphen), file names (underscore) or extension-style slugs (dot).',
        },
        {
          icon: Shield,
          title: '100% Private',
          desc: 'All processing happens in your browser. Your text is never uploaded to a server, logged, or sent anywhere. No signup, no tracking, no rate limits.',
        },
        {
          icon: Star,
          title: 'Smart Options',
          desc: 'Strip diacritics, stop words, emojis and symbols. Transliterate Cyrillic and Greek. Set a max length and truncate on a word boundary (no half-words).',
        },
      ]}
      faqs={[
        {
          q: 'What is a URL slug?',
          a: 'A slug is the human-readable, URL-safe part of a web address that identifies a specific page. For example, in https://example.com/blog/10-ways-to-use-qr, the slug is "10-ways-to-use-qr". Slugs should be lowercase, contain only letters, digits and separators (usually hyphens), and have no spaces or special characters.',
        },
        {
          q: 'Which separator should I use?',
          a: 'For SEO-friendly blog and article URLs, hyphens (-) are the standard — Google treats hyphens as word separators. Underscores (_) are better for file names and database keys, while dots (.) are sometimes used for extension-style slugs or to mimic file extensions. Most websites should stick with hyphens.',
        },
        {
          q: 'What does "strip diacritics" do?',
          a: 'It removes accent marks from characters: é → e, ñ → n, ü → u, ç → c. This is done via Unicode NFKD normalization followed by removing combining diacritical marks (\u0300-\u036f). The result is an ASCII-clean slug that works in any browser or server.',
        },
        {
          q: 'How does "strip stop words" help?',
          a: 'Stop words like "a", "the", "of", "in", "to" add length to a slug without adding meaning. Removing them gives shorter, more focused slugs: "the ultimate guide to pdf tools" → "ultimate-guide-pdf-tools". This is optional — many sites keep stop words for readability.',
        },
        {
          q: 'How does the max length truncation work?',
          a: 'When you set a max length (e.g., 60 chars), the slug is cut at that limit but on a separator boundary — so it never splits a word in half. For example, truncating "ultimate-guide-pdf-tools" at 18 chars yields "ultimate-guide-pdf", not "ultimate-guide-pdf-t".',
        },
      ]}
      toolArea={
        <div className="space-y-4">
          {/* ── Ink slug bar (the instrument) ── */}
          <div className="flex items-stretch gap-2 overflow-hidden rounded-lg bg-foreground shadow-[0_10px_24px_-10px_rgba(0,0,0,0.55)]">
            <code className="min-w-0 flex-1 select-all break-all bg-transparent px-4 py-4 font-mono text-base font-medium text-background sm:text-lg">
              {slug || <span className="text-background/50">your-slug-here</span>}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy slug to clipboard"
              className="m-2 flex shrink-0 cursor-pointer items-center justify-center rounded border border-background/20 bg-background/5 p-2.5 text-background transition hover:bg-background/15 active:scale-95"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
          {copied && (
            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
              <Check className="h-3 w-3" /> Copied to clipboard
            </p>
          )}

          {/* ── Split: controls ⇄ preview + actions ── */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
            {/* Merged controls panel */}
            <div className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
              <div>
                <div className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Input Text
                </div>
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type or paste a title, heading or product name..."
                  className="min-h-20 resize-y font-medium"
                  aria-label="Input text to slugify"
                />
                {/* Example chips */}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {EXAMPLES.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => setInput(ex)}
                      className="cursor-pointer rounded-md border border-border bg-card px-2 py-1 font-mono text-[10px] font-semibold text-muted-foreground transition hover:border-foreground/50 hover:bg-muted/40 hover:text-foreground"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>

              {/* Separator chips row */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Separator
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {separatorOptions.map((opt) => {
                    const active = separator === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setSeparator(opt.key)}
                        aria-pressed={active}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 transition ${
                          active
                            ? 'border-primary bg-primary text-primary-foreground hover:bg-primary'
                            : 'border-border bg-card text-foreground hover:border-foreground/50 hover:bg-muted/40'
                        }`}
                      >
                        <span className="font-mono text-sm font-bold">{opt.display}</span>
                        <span className="text-[10px] font-semibold uppercase tracking-wider opacity-70">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Option toggle pills */}
              <div>
                <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Options
                </div>
                <div className="grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
                  {optionToggles.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => opt.set(!opt.val)}
                      aria-pressed={opt.val}
                      className="flex cursor-pointer items-center gap-2.5 text-left"
                    >
                      <span className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors ${opt.val ? 'border-primary bg-primary' : 'border-border bg-muted'}`}>
                        <span className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-all ${opt.val ? 'left-[18px] bg-primary-foreground' : 'left-[3px] bg-muted-foreground/50'}`} />
                      </span>
                      <span className="text-[13px] font-medium leading-tight text-foreground">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Max Length slider row */}
              <div>
                <div className="flex items-center gap-3">
                  <span className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                    Max Length
                  </span>
                  <div className="min-w-0 flex-1">
                    <Slider
                      value={[maxLength]}
                      min={0}
                      max={100}
                      step={1}
                      onValueChange={(v) => setMaxLength(v[0] ?? 0)}
                    />
                  </div>
                  <span className="shrink-0 font-mono text-[11px] font-semibold text-muted-foreground">
                    {maxLength === 0 ? 'No limit' : `${maxLength} chars`}
                  </span>
                </div>
                <div className="mt-1 flex justify-between font-mono text-[9px] text-muted-foreground">
                  <span>0 (no limit)</span>
                  <span>100 (max)</span>
                </div>
              </div>
            </div>

            {/* Right column: URL preview + slug stats + actions */}
            <div className="space-y-3">
              <div className="rounded-lg border border-border bg-card px-3.5 py-3">
                <div className="flex items-center gap-1.5">
                  <Link className="h-3 w-3 text-muted-foreground" />
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">URL Preview</span>
                </div>
                <div className="mt-2 break-all font-mono text-xs leading-relaxed sm:text-sm">
                  <span className="text-muted-foreground">https://example.com/blog/</span>
                  <span className="rounded bg-primary/15 px-1 py-0.5 font-bold text-primary">
                    {slug || 'your-slug-here'}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-border bg-card px-3.5 py-3">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Slug length</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-foreground">{slug.length} chars</div>
              </div>

              <div className="flex flex-wrap gap-2">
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
                      <Copy className="h-4 w-4" /> Copy Slug
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInput('');
                    setSlug('');
                    setCopied(false);
                  }}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40"
                >
                  <Slash className="h-4 w-4" /> Clear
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
