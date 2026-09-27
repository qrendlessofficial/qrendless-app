'use client';

/**
 * Meta Tag Generator — produces an HTML <head> snippet with SEO meta tags:
 * primary (title / description / canonical / author / keywords),
 * Open Graph (Facebook, LinkedIn, Slack previews),
 * Twitter Card (summary_large_image),
 * and an optional robots tag (index, follow).
 *
 * 100% browser-based: no server calls, no signup. All values stay in the
 * browser. The generated HTML is HTML-escaped to keep attribute values valid
 * even with quotes, ampersands, or angle brackets in the user input.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Copy, Check, Download, Shield, Zap, Tag, Code } from 'lucide-react';

/** HTML-escape attribute/text values so quotes & ampersands can't break the tag. */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

type MetaOpts = {
  pageTitle: string;
  description: string;
  siteUrl: string;
  siteName: string;
  author: string;
  keywords: string;
  ogImage: string;
  twitterHandle: string;
  includeOG: boolean;
  includeTwitter: boolean;
  includeCanonical: boolean;
  includeRobots: boolean;
};

/** Build the HTML snippet. Empty fields are skipped so the output stays clean. */
function buildMeta(o: MetaOpts): string {
  const t = o.pageTitle.trim();
  const sn = o.siteName.trim();
  const d = o.description.trim();
  const u = o.siteUrl.trim();
  const a = o.author.trim();
  const k = o.keywords.trim();
  const img = o.ogImage.trim();
  const thRaw = o.twitterHandle.trim();
  const th = thRaw ? (thRaw.startsWith('@') ? thRaw : '@' + thRaw) : '';

  // <title> = "Page Title | Site Name" when both are set
  const titleParts: string[] = [];
  if (t) titleParts.push(t);
  if (sn) titleParts.push(sn);
  const fullTitle = titleParts.join(' | ');

  const lines: string[] = [];

  // --- Primary Meta Tags ---
  const primary: string[] = [];
  if (fullTitle) primary.push(`<title>${escapeHtml(fullTitle)}</title>`);
  if (d) primary.push(`<meta name="description" content="${escapeHtml(d)}">`);
  if (o.includeCanonical && u) primary.push(`<link rel="canonical" href="${escapeHtml(u)}">`);
  if (a) primary.push(`<meta name="author" content="${escapeHtml(a)}">`);
  if (k) primary.push(`<meta name="keywords" content="${escapeHtml(k)}">`);
  if (primary.length) {
    lines.push('<!-- Primary Meta Tags -->');
    lines.push(...primary);
  }

  // --- Open Graph / Facebook ---
  if (o.includeOG) {
    const og: string[] = [];
    og.push(`<meta property="og:type" content="website">`);
    if (t) og.push(`<meta property="og:title" content="${escapeHtml(t)}">`);
    if (d) og.push(`<meta property="og:description" content="${escapeHtml(d)}">`);
    if (u) og.push(`<meta property="og:url" content="${escapeHtml(u)}">`);
    if (img) og.push(`<meta property="og:image" content="${escapeHtml(img)}">`);
    if (sn) og.push(`<meta property="og:site_name" content="${escapeHtml(sn)}">`);
    lines.push('');
    lines.push('<!-- Open Graph / Facebook -->');
    lines.push(...og);
  }

  // --- Twitter ---
  if (o.includeTwitter) {
    const tw: string[] = [];
    tw.push(`<meta name="twitter:card" content="summary_large_image">`);
    if (t) tw.push(`<meta name="twitter:title" content="${escapeHtml(t)}">`);
    if (d) tw.push(`<meta name="twitter:description" content="${escapeHtml(d)}">`);
    if (img) tw.push(`<meta name="twitter:image" content="${escapeHtml(img)}">`);
    if (th) tw.push(`<meta name="twitter:site" content="${escapeHtml(th)}">`);
    lines.push('');
    lines.push('<!-- Twitter -->');
    lines.push(...tw);
  }

  // --- Robots ---
  if (o.includeRobots) {
    lines.push('');
    lines.push('<!-- Robots -->');
    lines.push(`<meta name="robots" content="index, follow">`);
  }

  return lines.join('\n');
}

const DEFAULTS: MetaOpts = {
  pageTitle: 'My Page Title',
  description: 'A compelling description of the page for search results.',
  siteUrl: 'https://example.com/page',
  siteName: 'My Brand',
  author: 'Jane Doe',
  keywords: 'seo, meta tags, open graph, twitter cards',
  ogImage: 'https://example.com/og.png',
  twitterHandle: '@mybrand',
  includeOG: true,
  includeTwitter: true,
  includeCanonical: true,
  includeRobots: false,
};

/** Tailwind text-color class for a char counter based on length. */
function lenColor(len: number, optMin: number, optMax: number, hardMax: number): string {
  if (len === 0) return 'text-muted-foreground';
  if (len >= optMin && len <= optMax) return 'text-emerald-600 dark:text-emerald-400';
  if (len <= hardMax) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
}

export default function MetaTagGeneratorClient() {
  const [pageTitle, setPageTitle] = useState(DEFAULTS.pageTitle);
  const [description, setDescription] = useState(DEFAULTS.description);
  const [siteUrl, setSiteUrl] = useState(DEFAULTS.siteUrl);
  const [siteName, setSiteName] = useState(DEFAULTS.siteName);
  const [author, setAuthor] = useState(DEFAULTS.author);
  const [keywords, setKeywords] = useState(DEFAULTS.keywords);
  const [ogImage, setOgImage] = useState(DEFAULTS.ogImage);
  const [twitterHandle, setTwitterHandle] = useState(DEFAULTS.twitterHandle);
  const [includeOG, setIncludeOG] = useState(DEFAULTS.includeOG);
  const [includeTwitter, setIncludeTwitter] = useState(DEFAULTS.includeTwitter);
  const [includeCanonical, setIncludeCanonical] = useState(DEFAULTS.includeCanonical);
  const [includeRobots, setIncludeRobots] = useState(DEFAULTS.includeRobots);

  // Live preview (lazy-initialised with the default output so the first paint
  // is not empty); rebuilt with a 200ms debounce on every input change.
  const [html, setHtml] = useState(() => buildMeta(DEFAULTS));
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      setHtml(
        buildMeta({
          pageTitle,
          description,
          siteUrl,
          siteName,
          author,
          keywords,
          ogImage,
          twitterHandle,
          includeOG,
          includeTwitter,
          includeCanonical,
          includeRobots,
        }),
      );
    }, 200);
    return () => clearTimeout(id);
  }, [
    pageTitle,
    description,
    siteUrl,
    siteName,
    author,
    keywords,
    ogImage,
    twitterHandle,
    includeOG,
    includeTwitter,
    includeCanonical,
    includeRobots,
  ]);

  const handleCopy = useCallback(async () => {
    if (!html) return;
    try {
      await navigator.clipboard.writeText(html);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for non-secure contexts (e.g. plain HTTP)
      const ta = document.createElement('textarea');
      ta.value = html;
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
  }, [html]);

  const handleDownload = useCallback(() => {
    if (!html) return;
    // Downloads just the meta snippet (no <html>/<head> wrapper), as a .html
    // file the user can open and copy from if needed.
    const blob = new Blob([html + '\n'], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meta-tags.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [html]);

  const titleLen = pageTitle.length;
  const descLen = description.length;
  // Title: green ≤60, amber 61-75, red >75
  const titleColor = lenColor(titleLen, 1, 60, 75);
  // Description: green 150-160, amber 110-149 / 161-180, red outside
  const descColor = (() => {
    if (descLen === 0) return 'text-muted-foreground';
    if (descLen >= 150 && descLen <= 160) return 'text-emerald-600 dark:text-emerald-400';
    if ((descLen >= 110 && descLen < 150) || (descLen > 160 && descLen <= 180))
      return 'text-amber-600 dark:text-amber-400';
    return 'text-red-600 dark:text-red-400';
  })();

  const toggleRow = [
    { key: 'og', label: 'Open Graph tags', val: includeOG, set: setIncludeOG },
    { key: 'tw', label: 'Twitter Card tags', val: includeTwitter, set: setIncludeTwitter },
    { key: 'can', label: 'Canonical link', val: includeCanonical, set: setIncludeCanonical },
    { key: 'rob', label: 'Robots meta (index, follow)', val: includeRobots, set: setIncludeRobots },
  ] as const;

  return (
    <GeneratorToolShell
      title="Meta Tag Generator"
      seoTitle="Meta Tag Generator"
      seoDescription="Generate SEO meta tags — title, description, Open Graph, Twitter Cards, canonical, robots — as an HTML snippet for your <head>. Live char counters, HTML-escaped output. 100% browser-based, no signup, free."
      features={[
        {
          icon: Tag,
          title: 'SEO + OG + Twitter',
          desc: 'One tool covers every tag search engines and social platforms look for — primary meta tags, Facebook Open Graph previews, and Twitter Card summary_large_image. Copy a complete <head> snippet in one click.',
        },
        {
          icon: Zap,
          title: 'Live Char Counters',
          desc: 'Title and description show live character counts against SEO best-practice limits (≤60 for title, 150-160 for description) with green / amber / red color cues so your snippets are never truncated by Google.',
        },
        {
          icon: Shield,
          title: '100% Private',
          desc: 'Everything is generated in your browser. No server calls, no signup, no upload — paste your page values, copy the HTML, done. You can verify zero network activity in your DevTools Network tab.',
        },
        {
          icon: Code,
          title: 'HTML-Escaped Output',
          desc: 'All attribute values are HTML-escaped (& < > " \') so your tags stay valid even when titles or descriptions contain quotes or ampersands. Download as a .html snippet or copy to clipboard.',
        },
      ]}
      faqs={[
        {
          q: 'What is a meta tag and why do I need it?',
          a: 'Meta tags are HTML elements in the <head> of a page that describe the page to search engines and social platforms. The title and description appear in Google search results, Open Graph tags control how Facebook / LinkedIn / Slack previews look, and Twitter Card tags control the tweet preview. Good meta tags improve click-through rate and shareability.',
        },
        {
          q: 'How long should my title and description be?',
          a: 'Google typically truncates titles around 60 characters and descriptions around 155-160 characters. This tool shows live character counters with green / amber / red cues — green means you are within the recommended range, amber means you are close to the truncation point, red means it will likely be cut off in search results.',
        },
        {
          q: 'Why does Google ignore the keywords meta tag?',
          a: 'Google officially stopped using the keywords meta tag for ranking in 2009 because it was heavily abused for spam. Some smaller search engines and directory sites may still read it, so the field is included as an option — but do not expect SEO gains from it. Focus on the title, description, and structured content.',
        },
        {
          q: 'What size should my Open Graph image be?',
          a: 'The recommended Open Graph image size is 1200×630 pixels. This works well across Facebook, Twitter, LinkedIn, and Slack. Keep the file under 8 MB and use JPG or PNG. Twitter also uses the same image when the card type is summary_large_image (the default this tool generates).',
        },
        {
          q: 'Is this tool free and private?',
          a: 'Yes. 100% free, no signup, no daily limit, and 100% browser-based. Your page title, description, URLs, and image URLs never leave your device — there are no API calls. You can verify this in your browser DevTools Network tab: zero requests fire while you type.',
        },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Page Title */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="mtg-title" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Page Title
              </label>
              <span className={`text-[10px] font-bold tabular-nums ${titleColor}`}>
                {titleLen} / 60
              </span>
            </div>
            <Input
              id="mtg-title"
              value={pageTitle}
              onChange={(e) => setPageTitle(e.target.value)}
              placeholder="My Awesome Page"
              className="h-10"
              autoComplete="off"
            />
            <p className="mt-1 text-[10px] text-muted-foreground/70">
              Recommended ≤ 60 chars — combined with the site name in the title tag.
            </p>
          </div>

          {/* Meta Description */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="mtg-desc" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Meta Description
              </label>
              <span className={`text-[10px] font-bold tabular-nums ${descColor}`}>
                {descLen} / 160
              </span>
            </div>
            <Textarea
              id="mtg-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="A compelling description of the page for search results."
              className="min-h-[80px] font-mono text-xs sm:text-sm"
            />
            <p className="mt-1 text-[10px] text-muted-foreground/70">
              Recommended 150-160 chars — optimal length for Google search snippets.
            </p>
          </div>

          {/* Site URL + Site Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="mtg-url" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
                Site URL
              </label>
              <Input
                id="mtg-url"
                value={siteUrl}
                onChange={(e) => setSiteUrl(e.target.value)}
                placeholder="https://example.com/page"
                className="h-10"
                autoComplete="off"
              />
            </div>
            <div>
              <label htmlFor="mtg-site" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
                Site Name
              </label>
              <Input
                id="mtg-site"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                placeholder="My Brand"
                className="h-10"
                autoComplete="off"
              />
            </div>
          </div>

          {/* Author + Keywords */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="mtg-author" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
                Author (optional)
              </label>
              <Input
                id="mtg-author"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Jane Doe"
                className="h-10"
                autoComplete="off"
              />
            </div>
            <div>
              <label htmlFor="mtg-kw" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
                Keywords (comma-separated)
              </label>
              <Input
                id="mtg-kw"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="seo, meta tags, marketing"
                className="h-10"
                autoComplete="off"
              />
            </div>
          </div>

          {/* OG Image + Twitter Handle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="mtg-og" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
                OG Image URL (1200×630)
              </label>
              <Input
                id="mtg-og"
                value={ogImage}
                onChange={(e) => setOgImage(e.target.value)}
                placeholder="https://example.com/og.png"
                className="h-10"
                autoComplete="off"
              />
            </div>
            <div>
              <label htmlFor="mtg-tw" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
                Twitter Handle
              </label>
              <Input
                id="mtg-tw"
                value={twitterHandle}
                onChange={(e) => setTwitterHandle(e.target.value)}
                placeholder="@mybrand"
                className="h-10"
                autoComplete="off"
              />
            </div>
          </div>

          {/* Include Tags Toggles */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Include Tags
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {toggleRow.map((c) => (
                <label
                  key={c.key}
                  className="flex items-center gap-2 cursor-pointer rounded-md border border-border/40 px-2.5 py-2 hover:bg-muted/40 transition-colors"
                >
                  <Checkbox checked={c.val} onCheckedChange={(v) => c.set(v === true)} />
                  <span className="text-[11px] font-medium text-foreground">{c.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Generated HTML Output */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Generated HTML
              </label>
              <span className="text-[10px] text-muted-foreground/70 tabular-nums">
                {html.length} chars · live preview
              </span>
            </div>
            <pre className="rounded-lg border border-border/60 bg-muted/30 p-3 font-mono text-[10px] sm:text-xs leading-relaxed text-foreground max-h-80 overflow-auto whitespace-pre">
              {html || '—'}
            </pre>
            {copied && (
              <p className="mt-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <Check className="h-3 w-3" /> Copied to clipboard
              </p>
            )}
          </div>

          {/* Action buttons */}
          <div className="border-t border-border/40 pt-4 grid grid-cols-2 gap-2">
            <Button onClick={handleCopy} variant="secondary" className="h-11 font-semibold">
              {copied ? (
                <Check className="h-4 w-4 mr-2 text-emerald-500" />
              ) : (
                <Copy className="h-4 w-4 mr-2" />
              )}
              {copied ? 'Copied!' : 'Copy HTML'}
            </Button>
            <Button onClick={handleDownload} className="h-11 font-semibold">
              <Download className="h-4 w-4 mr-2" /> Download .html
            </Button>
          </div>
        </div>
      }
    />
  );
}
