'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_GENERATOR_TOOLS } from '@/components/shared/RelatedGeneratorTools';
import { Textarea } from '@/components/ui/textarea';
import {
  Copy, Check, ArrowLeftRight, Shield, Zap, Globe, Link, AlertTriangle,
  Braces, Search, Code2, Mail, Share2,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * URL Encoder / Decoder — percent-encode and decode URLs and query strings.
 * 100% browser-based: nothing is uploaded, no signup, no limit.
 *
 * Implements RFC 3986 percent-encoding:
 *   - encodeURIComponent: encodes everything except A-Za-z0-9-_.!~*'()  (default)
 *   - encodeURI:          keeps URL-reserved chars (://?&=#) intact      (preserve-structure mode)
 * Space handling:
 *   - %20  (default) — standard for URL paths
 *   - +     (form-urlencoded) — application/x-www-form-urlencoded style
 */

type Mode = 'encode' | 'decode';

interface EncodeOptions {
  encodeEntire: boolean;
  spacesAsPercent20: boolean;
  preserveStructure: boolean;
}

function encodeUrl(input: string, opts: EncodeOptions): string {
  if (!input) return '';

  // Step 1: pick the base encoding function based on options.
  // preserveStructure takes precedence over encodeEntire — encodeURI keeps
  // URL syntax characters (://?&=#) intact, which is the more specific intent.
  let result: string;
  if (opts.preserveStructure) {
    result = encodeURI(input);
  } else if (opts.encodeEntire) {
    result = encodeURIComponent(input);
  } else {
    // Both off: leave non-space characters untouched (user opted out).
    result = input;
  }

  // Step 2: handle space representation.
  if (opts.spacesAsPercent20) {
    // Ensure any literal space (U+0020) is %20. encodeURI/encodeURIComponent
    // already produce %20, but if no base function ran we must do it ourselves.
    result = result.replace(/ /g, '%20');
  } else {
    // Convert spaces (literal or already encoded as %20) to `+`.
    result = result.replace(/%20/g, '+').replace(/ /g, '+');
  }

  return result;
}

function decodeUrl(input: string): string {
  if (!input) return '';
  // Try the strict decoder first (decodes %XX, including reserved chars).
  try {
    return decodeURIComponent(input);
  } catch {
    // Fall back to the lenient decoder (keeps reserved chars encoded-decoded where possible).
    try {
      return decodeURI(input);
    } catch {
      throw new Error('Invalid URL encoding');
    }
  }
}

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: Link,
    title: '1. Paste a URL or Text',
    desc: 'Feed in any URL, query string, or piece of text — accented characters, spaces, emoji, ampersands, whatever you have.',
  },
  {
    icon: Zap,
    title: '2. Pick Encoding Options',
    desc: 'Encode everything (RFC 3986) or preserve URL structure (://?&=# stay readable). Choose %20 for paths or + for form-style spaces — output updates live.',
  },
  {
    icon: Copy,
    title: '3. Copy or Flip Direction',
    desc: 'Copy the result, swap encode↔decode with one click, and decode anything back to human-readable text — malformed sequences are caught with a clear error.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: Braces, name: 'Query Params & APIs', desc: 'Safely embed values in ?key=…&q=… parameters — spaces, ampersands, and # in user data will silently truncate a URL unless encoded.' },
  { icon: Globe, name: 'Internationalized URLs', desc: 'Turn café, 日本語, or emoji search terms into percent-encoded forms servers accept — and decode the %C3%A9 soup in logs back into words.' },
  { icon: Search, name: 'UTM & Tracking Links', desc: 'Build shareable campaign URLs where utm_source, utm_campaign, and dynamic values survive the trip through ad platforms and mail merges.' },
  { icon: Code2, name: 'Debugging & Logs', desc: 'Decode the percent-encoded request lines in server logs and browser devtools to see what was actually requested — and re-encode to reproduce it.' },
  { icon: Mail, name: 'mailto & Form Data', desc: 'Prefill mailto:?subject=…&body=… links that survive every client, and understand the + vs %20 convention your form backend speaks.' },
  { icon: Share2, name: 'Share & Redirect URLs', desc: 'Nest a URL inside a ?redirect= parameter without the inner & and ? corrupting the outer link — the classic one-level-of-encoding problem.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to url encoder decoder">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">URL Encoder/Decoder: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">How percent-encoding works, reserved vs unreserved characters, encodeURIComponent vs encodeURI, %20 vs +, and the double-encoding bugs that break redirects.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is URL Encoding (Percent-Encoding)?</h3>
          <p>URLs can only carry a limited alphabet reliably: letters, digits, and a handful of symbols (<code>- _ . ~</code>). Everything else — spaces, <code>&amp;</code>, <code>?</code>, <code>#</code>, <code>é</code>, emoji — must be written as <strong>percent-encoding</strong>: a <code>%</code> followed by the byte’s two-digit hexadecimal value. A space becomes <code>%20</code>, é becomes <code>%C3%A9</code> (two UTF-8 bytes), and 😊 becomes <code>%F0%9F%98%8A</code> (four). RFC 3986 defines the scheme, and every server, browser, and API on the web speaks it. Encoding converts your data into that safe form; decoding reverses it back into readable text.</p>

          <h3>Reserved vs Unreserved Characters</h3>
          <p>The characters that make URLs <em>work</em> are the ones that make encoding tricky. <strong>Reserved</strong> characters have structural jobs: <code>?</code> starts the query, <code>&amp;</code> separates parameters, <code>=</code> assigns values, <code>#</code> starts the fragment, <code>/</code> separates path segments, <code>+</code> and <code>:</code> play their parts too. Inside a <em>value</em> you are writing (like a search term or a nested URL), any of these must be encoded — <code>%26</code> for a literal <code>&amp;</code> — or the server will read it as structure instead of data. <strong>Unreserved</strong> characters (<code>A–Z a–z 0–9 - _ . ~</code>) never need encoding, which is why clean slugs look the way they do.</p>

          <h3>encodeURIComponent vs encodeURI</h3>
          <p>JavaScript ships two encoders, and picking the wrong one is a classic bug. <strong><code>encodeURIComponent</code></strong> encodes everything except the unreserved set — it is for <em>values</em>: a single query parameter, a piece of text, a nested URL. <strong><code>encodeURI</code></strong> is for <em>whole URLs</em>: it deliberately preserves <code>://?&amp;=#</code> so the link stays navigable. Run <code>encodeURI</code> on a value and an ampersand sneaks through unencoded; run <code>encodeURIComponent</code> on a whole URL and the colons and slashes become <code>%3A%2F%2F</code> soup. This tool exposes both as “encode everything” vs “preserve structure” so the difference is one toggle, not a debugging session.</p>

          <h3>%20 vs +: Two Ways to Say “Space”</h3>
          <p>Spaces have two legal spellings and two separate histories. In URL <strong>paths</strong>, the standard is <code>%20</code>. In <strong>HTML form submissions</strong> (<code>application/x-www-form-urlencoded</code>, the <code>GET</code> encoding behind every search box) a space is written as <code>+</code>. They are <em>not</em> interchangeable in every context: some strict path parsers treat a literal <code>+</code> as a plus sign, and some form decoders never translate <code>%20</code>. Practical rule: query strings built from forms use <code>+</code>, everything else uses <code>%20</code> — which is why this tool makes the choice explicit instead of guessing.</p>

          <h3>When Decoding Fails</h3>
          <p>Decoding goes wrong in two ways. First, <strong>malformed sequences</strong>: a stray <code>%</code> not followed by two hex digits (the classic <code>100% done</code> typed into a field) is invalid encoding, and strict decoders throw — this tool catches the error and tells you instead of silently corrupting data. Second, <strong>the plus-sign question</strong>: <code>%2B</code> is a real plus, while a bare <code>+</code> usually means “space” — decode tools that treat every <code>+</code> as a space will mangle base64 values pasted into URLs. When a decoded string still looks encoded, you are looking at double encoding — see below.</p>

          <h3>Query Strings, UTM Parameters, and Analytics</h3>
          <p>Everything after the <code>?</code> is a list of <code>key=value</code> pairs joined by <code>&amp;</code>. The rule that matters: <strong>encode the values, never the separators</strong>. A campaign link like <code>utm_source=news+letter&amp;utm_campaign=spring%202025</code> survives mail merges and ad platforms; an unencoded space or ampersand inside a value truncates the parameter list mid-way and your analytics silently lose the campaign name. UTM values with spaces, ampersands, or non-ASCII characters are the most common source of broken tracking — encode them here before pasting into any ad platform.</p>

          <h3>Double Encoding: The Bug That Eats Redirects</h3>
          <p>Encoding is not idempotent: <code>%20</code> encoded again is <code>%2520</code> (the <code>%</code> itself became <code>%25</code>). Double encoding happens whenever a value passes through two layers that both encode — a redirect service wrapping a URL that an app already encoded, or a template that escapes a value you escaped yourself. The symptom: users land on <code>your-site.com/redirect?url=https%3A%2F%2F…%3Fq%3Dcaf%25C3%25A9</code> and the inner page receives <code>caf%C3%A9</code> instead of café. The fix is discipline: encode exactly <strong>once</strong> per layer, and decode with this tool repeatedly when untangling an existing mess — each pass strips one layer.</p>

          <h3>Step-by-Step: Using the URL Encoder/Decoder</h3>
          <ol>
            <li><strong>Paste your input.</strong> A full URL, a bare query string, or a plain text value.</li>
            <li><strong>Pick the direction.</strong> Encode by default; hit the swap to decode.</li>
            <li><strong>Choose the space style and scope.</strong> %20 + encode-everything for values; preserve-structure for whole URLs; + for form-style parameters.</li>
            <li><strong>Read the live output</strong> as you type — 200 ms debounce keeps it snappy on long inputs.</li>
            <li><strong>Copy the result</strong> into your link, config, or code. Decoding a mangled URL? Paste it in decode mode and watch it become readable.</li>
          </ol>

          <h3>Ready to Encode or Decode?</h3>
          <p>You know what percent-encoding is, when to reach for encodeURIComponent behavior vs encodeURI, why spaces have two spellings, and how to unwind double-encoded URLs. Scroll back up, paste your text, and convert it live — nothing leaves your browser.</p>
          <p><a href="#tool">Jump back to the URL encoder/decoder above ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

export default function UrlEncoderDecoderClient() {
  const [mode, setMode] = useState<Mode>('encode');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [encodeEntire, setEncodeEntire] = useState(true);
  const [spacesAsPercent20, setSpacesAsPercent20] = useState(true);
  const [preserveStructure, setPreserveStructure] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Live encode/decode (200ms debounce) — runs whenever input/mode/options change.
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      if (!input) {
        setOutput('');
        setError(null);
        return;
      }
      if (mode === 'encode') {
        try {
          setOutput(encodeUrl(input, { encodeEntire, spacesAsPercent20, preserveStructure }));
          setError(null);
        } catch {
          // Encoding via built-ins basically never throws — but guard anyway.
          setError('Invalid URL encoding');
          setOutput('');
        }
      } else {
        try {
          setOutput(decodeUrl(input));
          setError(null);
        } catch {
          setError('Invalid URL encoding');
          setOutput('');
        }
      }
    }, 200);
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [input, mode, encodeEntire, spacesAsPercent20, preserveStructure]);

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
    setMode((m) => (m === 'encode' ? 'decode' : 'encode'));
    setCopied(false);
  }, [output]);

  // Presentation-only: short single-line outputs render as the blueprint ink bar;
  // long or multiline outputs keep the scrollable panel box for usability.
  const shortOutput = !!output && !output.includes('\n') && output.length <= 120;

  const inputPlaceholder =
    mode === 'encode'
      ? 'Enter text or URL to encode\u2026  e.g. https://example.com/search?q=hello world & coffee'
      : 'Enter percent-encoded string to decode\u2026  e.g. https%3A%2F%2Fexample.com%2Fsearch%3Fq%3Dhello%2520world';

  return (
    <GeneratorToolShell
      demoImage={
        <ToolDemoImage
          src="/images/generator-tools/url-encoder-decoder.webp"
          alt="Free online URL encoder and decoder converting special characters to and from percent encoding"
        />
      }
      title="URL Encoder / Decoder"
      seoTitle="Free URL Encoder Decoder Online — Percent Encoding | QREndless"
      seoDescription="Encode and decode URLs, query strings, and form data with percent-encoding. Convert special characters to %XX or + form, preserve URL structure, and safely decode invalid input. 100% browser-based, free, no signup."
      bareTool
      icon={Braces}
      statusNote="100% on-device"
      tagline="Percent-encode components or normalize a full URL."
      inlineNav={<ToolMoreNav tools={ALL_GENERATOR_TOOLS} currentHref="/url-encoder-decoder/" family="Generators" />}
      features={[
        { icon: Link, title: 'RFC 3986 Percent-Encoding', desc: 'Implements standard percent-encoding via encodeURIComponent and encodeURI. Reserved and unsafe characters become %XX hex sequences safe for URLs and query strings.' },
        { icon: Shield, title: '100% Private', desc: 'All encoding and decoding runs entirely in your browser. Your text is never uploaded, logged, or sent to any server — no signup, no tracking, no daily limit.' },
        { icon: Zap, title: 'Live Conversion', desc: 'Real-time encode/decode as you type (200ms debounce). Instantly see percent-encoded output or human-readable decoded text with live character counts.' },
        { icon: Globe, title: 'Smart Modes', desc: 'Encode entire strings, preserve URL structure (keep ://?&=# intact), switch spaces between %20 and +, and swap input↔output with one click.' },
      ]}
      faqs={[
        { q: 'What is URL encoding (percent-encoding)?', a: 'URL encoding converts characters that are not allowed in a URL into a percent sign followed by two hexadecimal digits. For example, a space becomes %20 and the character \u00e9 becomes %C3%A9. This is defined by RFC 3986 and lets URLs be safely transmitted over the internet.' },
        { q: 'What is the difference between encodeURIComponent and encodeURI?', a: 'encodeURIComponent encodes everything except A-Za-z0-9-_.!~*\'() — it is meant for individual URL components such as a single query-parameter value. encodeURI keeps URL-reserved characters (://?&=#) intact, so it is meant for full URLs. Toggle "Preserve URL structure" to switch to encodeURI mode.' },
        { q: 'Should spaces be encoded as %20 or +?', a: 'In a URL path, the standard is %20. In application/x-www-form-urlencoded form data (e.g., POST bodies and query strings in older APIs), spaces are encoded as +. The "Encode spaces as %20" option toggles between these conventions — %20 is the safer default for modern URLs.' },
        { q: 'Why does decoding show "Invalid URL encoding"?', a: 'This happens when the input contains a malformed percent sequence — for example a lone % not followed by two hex digits, or % followed by non-hex characters such as %zz. The decoder refuses to produce garbage output and shows the error so you can fix the input. The tool never crashes.' },
        { q: 'Is my data sent to a server?', a: 'No. This tool is 100% browser-based. All encoding and decoding runs as JavaScript inside your browser. Your text never leaves your device, nothing is logged, and there is no signup or daily limit.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            {/* left: controls panel */}
            <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Mode</span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('encode')}
                  aria-pressed={mode === 'encode'}
                  className={
                    mode === 'encode'
                      ? 'inline-flex cursor-pointer items-center justify-center rounded-md border border-primary bg-primary px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-primary-foreground shadow-sm transition hover:bg-primary'
                      : 'inline-flex cursor-pointer items-center justify-center rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40'
                  }
                >
                  Encode
                </button>
                <button
                  type="button"
                  onClick={() => setMode('decode')}
                  aria-pressed={mode === 'decode'}
                  className={
                    mode === 'decode'
                      ? 'inline-flex cursor-pointer items-center justify-center rounded-md border border-primary bg-primary px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-primary-foreground shadow-sm transition hover:bg-primary'
                      : 'inline-flex cursor-pointer items-center justify-center rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40'
                  }
                >
                  Decode
                </button>
              </div>

              {/* Input */}
              <div className="mt-4">
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="ue-input" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Input</label>
                  <span className="font-mono text-[11px] font-semibold text-muted-foreground tabular-nums">{input.length} chars</span>
                </div>
                <Textarea
                  id="ue-input"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={inputPlaceholder}
                  className="min-h-[120px] resize-y break-all font-mono text-xs sm:text-sm"
                  spellCheck={false}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                />
              </div>

              {/* Encoding options (only relevant in encode mode) */}
              {mode === 'encode' && (
                <div className="mt-4">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Encoding Options</span>
                  <div className="mt-2 space-y-3">
                    <button
                      type="button"
                      onClick={() => setEncodeEntire((v) => !v)}
                      disabled={preserveStructure}
                      aria-label="Encode entire string"
                      className="flex cursor-pointer items-start gap-2.5 text-left disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <span className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full border transition-colors ${encodeEntire ? 'border-primary bg-primary' : 'border-border bg-muted'}`}>
                        <span className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-all ${encodeEntire ? 'left-[18px] bg-primary-foreground' : 'left-[3px] bg-muted-foreground/50'}`} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[13px] font-medium text-foreground">Encode entire string</span>
                        <span className="block text-[10px] leading-snug text-muted-foreground/70">Uses encodeURIComponent — encodes everything except A-Za-z0-9-_.!~*&apos;()</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreserveStructure((v) => !v)}
                      aria-label="Preserve URL structure"
                      className="flex cursor-pointer items-start gap-2.5 text-left"
                    >
                      <span className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full border transition-colors ${preserveStructure ? 'border-primary bg-primary' : 'border-border bg-muted'}`}>
                        <span className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-all ${preserveStructure ? 'left-[18px] bg-primary-foreground' : 'left-[3px] bg-muted-foreground/50'}`} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[13px] font-medium text-foreground">Preserve URL structure</span>
                        <span className="block text-[10px] leading-snug text-muted-foreground/70">Uses encodeURI — keeps ://?&=# intact, only encodes unsafe chars in path/query values</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpacesAsPercent20((v) => !v)}
                      aria-label="Encode spaces as %20"
                      className="flex cursor-pointer items-start gap-2.5 text-left"
                    >
                      <span className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full border transition-colors ${spacesAsPercent20 ? 'border-primary bg-primary' : 'border-border bg-muted'}`}>
                        <span className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-all ${spacesAsPercent20 ? 'left-[18px] bg-primary-foreground' : 'left-[3px] bg-muted-foreground/50'}`} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[13px] font-medium text-foreground">Encode spaces as %20</span>
                        <span className="block text-[10px] leading-snug text-muted-foreground/70">When off, spaces become + (application/x-www-form-urlencoded style)</span>
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={handleSwap}
                  disabled={!output || !!error}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" /> Swap
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!output}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-[13px] font-bold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-none disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Copy className="h-3.5 w-3.5" /> {copied ? 'Copied!' : 'Copy Output'}
                </button>
              </div>
              {copied && (
                <p className="mt-2 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <Check className="h-3 w-3" /> Copied to clipboard
                </p>
              )}
            </div>

            {/* right: output */}
            <div className="min-w-0">
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="ue-output" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Output</label>
                <span className="font-mono text-[11px] font-semibold text-muted-foreground tabular-nums">{output.length} chars</span>
              </div>
              {shortOutput ? (
                <div className="flex items-stretch gap-2 overflow-hidden rounded-lg bg-foreground shadow-[0_10px_24px_-10px_rgba(0,0,0,0.55)]">
                  <code className="min-w-0 flex-1 select-all break-all bg-transparent px-4 py-4 font-mono text-base font-medium text-background sm:text-lg">
                    {output}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopy}
                    aria-label="Copy output"
                    className="m-2 flex shrink-0 cursor-pointer items-center justify-center rounded border border-background/20 bg-background/5 p-2.5 text-background transition hover:bg-background/15 active:scale-95"
                  >
                    {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              ) : (
                <Textarea
                  id="ue-output"
                  value={output}
                  readOnly
                  placeholder="Result will appear here…"
                  className="min-h-[120px] rounded-lg border border-border bg-card font-mono text-xs sm:text-sm resize-y break-all"
                  aria-invalid={!!error}
                />
              )}
              {error && (
                <p className="mt-1.5 text-[11px] text-red-600 dark:text-red-400 font-semibold flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3 shrink-0" /> {error}
                </p>
              )}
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
