'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Copy, Check, ArrowLeftRight, Shield, Zap, Globe, Link, AlertTriangle,
} from 'lucide-react';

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
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for non-secure contexts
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

  const handleSwap = useCallback(() => {
    if (!output) return;
    setInput(output);
    setMode((m) => (m === 'encode' ? 'decode' : 'encode'));
    setCopied(false);
  }, [output]);

  const inputPlaceholder =
    mode === 'encode'
      ? 'Enter text or URL to encode\u2026  e.g. https://example.com/search?q=hello world & coffee'
      : 'Enter percent-encoded string to decode\u2026  e.g. https%3A%2F%2Fexample.com%2Fsearch%3Fq%3Dhello%2520world';

  return (
    <GeneratorToolShell
      title="URL Encoder / Decoder"
      seoTitle="Free URL Encoder Decoder Online — Percent Encoding | QREndlessPro"
      seoDescription="Encode and decode URLs, query strings, and form data with percent-encoding. Convert special characters to %XX or + form, preserve URL structure, and safely decode invalid input. 100% browser-based, free, no signup."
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
        <div className="space-y-5">
          {/* Mode selector */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Mode</label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={mode === 'encode' ? 'default' : 'secondary'}
                onClick={() => setMode('encode')}
                className="h-11 font-semibold"
                aria-pressed={mode === 'encode'}
              >
                Encode
              </Button>
              <Button
                type="button"
                variant={mode === 'decode' ? 'default' : 'secondary'}
                onClick={() => setMode('decode')}
                className="h-11 font-semibold"
                aria-pressed={mode === 'decode'}
              >
                Decode
              </Button>
            </div>
          </div>

          {/* Input */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="ue-input" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Input</label>
              <span className="text-[10px] text-muted-foreground/70 font-medium tabular-nums">{input.length} chars</span>
            </div>
            <Textarea
              id="ue-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={inputPlaceholder}
              className="min-h-[120px] font-mono text-xs sm:text-sm resize-y break-all"
              spellCheck={false}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
            />
          </div>

          {/* Encoding options (only relevant in encode mode) */}
          {mode === 'encode' && (
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Encoding Options</label>
              <div className="space-y-2">
                <label className="flex items-start gap-2.5 cursor-pointer rounded-md border border-border/40 px-2.5 py-2 hover:bg-muted/40 transition-colors">
                  <Checkbox checked={encodeEntire} onCheckedChange={(v) => setEncodeEntire(v === true)} className="mt-0.5" disabled={preserveStructure} />
                  <div className="min-w-0">
                    <span className="text-[11px] font-medium text-foreground block">Encode entire string</span>
                    <span className="text-[10px] text-muted-foreground/70 block leading-snug">Uses encodeURIComponent — encodes everything except A-Za-z0-9-_.!~*&apos;()</span>
                  </div>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer rounded-md border border-border/40 px-2.5 py-2 hover:bg-muted/40 transition-colors">
                  <Checkbox checked={preserveStructure} onCheckedChange={(v) => setPreserveStructure(v === true)} className="mt-0.5" />
                  <div className="min-w-0">
                    <span className="text-[11px] font-medium text-foreground block">Preserve URL structure</span>
                    <span className="text-[10px] text-muted-foreground/70 block leading-snug">Uses encodeURI — keeps ://?&=# intact, only encodes unsafe chars in path/query values</span>
                  </div>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer rounded-md border border-border/40 px-2.5 py-2 hover:bg-muted/40 transition-colors">
                  <Checkbox checked={spacesAsPercent20} onCheckedChange={(v) => setSpacesAsPercent20(v === true)} className="mt-0.5" />
                  <div className="min-w-0">
                    <span className="text-[11px] font-medium text-foreground block">Encode spaces as %20</span>
                    <span className="text-[10px] text-muted-foreground/70 block leading-snug">When off, spaces become + (application/x-www-form-urlencoded style)</span>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* Output */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="ue-output" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Output</label>
              <span className="text-[10px] text-muted-foreground/70 font-medium tabular-nums">{output.length} chars</span>
            </div>
            <Textarea
              id="ue-output"
              value={output}
              readOnly
              placeholder="Result will appear here…"
              className="min-h-[120px] font-mono text-xs sm:text-sm resize-y bg-muted/30 break-all"
              aria-invalid={!!error}
            />
            {error && (
              <p className="mt-1.5 text-[11px] text-red-600 dark:text-red-400 font-semibold flex items-center gap-1">
                <AlertTriangle className="h-3 w-3 shrink-0" /> {error}
              </p>
            )}
          </div>

          {/* Action buttons */}
          <div className="border-t border-border/40 pt-4 flex flex-wrap gap-2">
            <Button onClick={handleSwap} variant="secondary" className="flex-1 h-11 font-semibold" disabled={!output || !!error}>
              <ArrowLeftRight className="h-4 w-4 mr-2" /> Swap
            </Button>
            <Button onClick={handleCopy} className="flex-1 h-11 font-semibold" disabled={!output}>
              <Copy className="h-4 w-4 mr-2" /> {copied ? 'Copied!' : 'Copy Output'}
            </Button>
          </div>
          {copied && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1"><Check className="h-3 w-3" /> Copied to clipboard</p>}
        </div>
      }
    />
  );
}
