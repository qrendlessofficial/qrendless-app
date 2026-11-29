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
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_GENERATOR_TOOLS } from '@/components/shared/RelatedGeneratorTools';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Copy, Check, Download, Shield, Zap, Tag, Code,
  FileText, Globe, Rocket, ShoppingCart, Briefcase, Code2, Share2,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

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
  siteUrl: 'https://qrendless.pro/',
  siteName: 'My Brand',
  author: 'Jane Doe',
  keywords: 'seo, meta tags, open graph, twitter cards',
  ogImage: 'https://qrendless.pro/og-image.jpg',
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

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: Tag,
    title: '1. Fill In Your Page Details',
    desc: 'Type your page title, meta description, URL, site name, and optional author, keywords, OG image, and Twitter handle. Live counters show title ≤60 and description 150–160 chars.',
  },
  {
    icon: Globe,
    title: '2. Toggle the Tag Groups',
    desc: 'Choose which blocks you need: primary SEO tags, Open Graph for Facebook/LinkedIn/Slack, Twitter Card for tweet previews, canonical link, and the robots meta tag.',
  },
  {
    icon: Code,
    title: '3. Copy or Download the Snippet',
    desc: 'The complete HTML <head> snippet regenerates live as you type, with every value HTML-escaped. Copy it to your clipboard or download it as a .html file and paste into your page.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: Rocket, name: 'Landing Pages', desc: 'Launch a campaign page with correct title, description, and social preview tags from day one — so paid and organic traffic both see a clean, clickable snippet.' },
  { icon: FileText, name: 'Bloggers & Content Teams', desc: 'Generate per-post meta tags in seconds. Keep titles under 60 characters so they are not truncated in Google, and write descriptions that earn the click.' },
  { icon: ShoppingCart, name: 'E-commerce Products', desc: 'Create product-page tags with Open Graph images so shared product links unfurl with a 1200×630 picture on Facebook, WhatsApp, LinkedIn, and Slack.' },
  { icon: Briefcase, name: 'SEO Agencies & Freelancers', desc: 'Produce consistent, ready-to-paste head snippets for client handoffs — no more hand-typing tags or forgetting the canonical link on a new template.' },
  { icon: Code2, name: 'Web Developers', desc: 'Drop a complete, HTML-escaped meta block into any static page, template, or CMS head partial without hunting through documentation for og: property names.' },
  { icon: Share2, name: 'Social Media Managers', desc: 'Control exactly how links look when shared: og:title, og:description, og:image, and twitter:card — instead of letting platforms guess and grab a random image.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to meta tag generator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Meta Tag Generator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">Everything you need to know about title tags, meta descriptions, Open Graph, Twitter Cards, canonical links, and robots meta — and how to write tags that earn clicks.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is a Meta Tag Generator?</h3>
          <p>A <strong>meta tag generator</strong> is a free tool that builds the HTML snippet for your page&rsquo;s <code>&lt;head&gt;</code> — the tags that tell Google what your page is about and tell Facebook, X/Twitter, LinkedIn, and Slack how to render a link preview. Instead of memorising property names like <code>og:image</code> or <code>twitter:card</code>, you fill in plain-language fields, toggle the groups you need, and copy a clean, correctly-escaped block of HTML. This generator runs entirely in your browser: your page data never leaves your device.</p>
          <p>Meta tags do not directly boost rankings the way content and links do, but they control two things you own outright: how your result <strong>looks</strong> in search results and how your link <strong>previews</strong> on social. Both drive click-through rate — and click-through is where identical rankings turn into different traffic numbers.</p>

          <h3>The Title Tag: Your 60-Character Sales Pitch</h3>
          <p>The <code>&lt;title&gt;</code> is the blue clickable headline in Google results and the tab label in the browser. Google typically truncates it around <strong>600 pixels — roughly 60 characters</strong> — so front-load the important words and put your brand last: <em>Primary Keyword — Secondary Benefit | Brand</em>. This tool concatenates your page title and site name with a pipe separator and shows a live counter that turns green at 60 and red past 75.</p>
          <ul>
            <li><strong>One page, one title.</strong> Duplicate titles confuse search engines and split click-through across variants.</li>
            <li><strong>No keyword stuffing.</strong> <em>Cheap shoes, best shoes, shoes sale, buy shoes</em> reads as spam to users and gets rewritten by Google.</li>
            <li><strong>Write for the click.</strong> Numbers, years, and clear benefits (<em>7 Ways to… in 2025</em>) consistently out-earn generic labels.</li>
          </ul>

          <h3>Writing a Meta Description That Gets Clicks</h3>
          <p>The <code>&lt;meta name="description"&gt;</code> is the two-line snippet under your title. Google does not rank on it directly, but it <strong>bolds query matches</strong> inside it and uses it verbatim when it is better than a scraped excerpt. The sweet spot is <strong>150–160 characters</strong>: long enough to make a case, short enough to avoid the ellipsis. Aim for: what the page offers, who it is for, and one concrete reason to click (free, no signup, updated for this year).</p>
          <p>Each page should have a unique description. Reusing one description sitewide is worse than having none — Google will just rewrite it. The live counter in this tool turns green between 150 and 160 characters and warns you past 180.</p>

          <h3>Open Graph Tags: Control Your Social Previews</h3>
          <p>Open Graph (OG) tags were invented by Facebook but are now read by nearly everything: LinkedIn, WhatsApp, Slack, Discord, iMessage, and more. The four that matter most:</p>
          <ul>
            <li><strong>og:title</strong> — the headline of the preview card. Often matches your title tag, but can be punchier.</li>
            <li><strong>og:description</strong> — one or two lines under the headline.</li>
            <li><strong>og:image</strong> — the preview picture. Use <strong>1200×630 px</strong> (a 1.91:1 ratio), JPG or PNG, under 8 MB, with the important content centred so platform cropping does not cut it off.</li>
            <li><strong>og:url</strong> — the canonical URL of the page; it anchors all the other OG data to one address.</li>
          </ul>
          <p>After fixing OG tags, use the platform&rsquo;s debugger (Facebook Sharing Debugger, LinkedIn Post Inspector) to force a re-scrape — platforms cache previews aggressively and will keep showing the old image otherwise.</p>

          <h3>Twitter Cards: summary_large_image Explained</h3>
          <p>X/Twitter falls back to Open Graph if no Twitter tags exist, but adding the explicit tags gives you control. This generator emits <code>twitter:card = summary_large_image</code>, which renders a big rectangular image above the tweet text — consistently the highest-clicking card format. <code>twitter:site</code> is your @handle and credits the account in the card; <code>twitter:title</code>, <code>twitter:description</code>, and <code>twitter:image</code> mirror their OG counterparts. If both sets are present, Twitter prefers its own — so keep the two consistent.</p>

          <h3>Canonical Tags: Avoiding Duplicate Content</h3>
          <p>The <code>&lt;link rel="canonical"&gt;</code> tag tells search engines which URL is the &ldquo;real&rdquo; one when the same content is reachable at several addresses — with and without tracking parameters, trailing slashes, http vs https, or across paginated pages. A canonical to itself is a hint, not a directive, but it consolidates ranking signals that would otherwise be diluted across duplicate URLs. Always make the canonical an <strong>absolute URL</strong> (<code>https://qrendless.pro/</code>, not <code>/page</code>) and make sure it resolves with a 200 status — a canonical that points at a 404 or redirect gets ignored.</p>

          <h3>Robots Meta: index, follow and When to Use It</h3>
          <p>The <code>&lt;meta name="robots"&gt;</code> tag controls crawling and indexing per page. <code>index, follow</code> is the default — it literally means &ldquo;please index this page and follow its links&rdquo;, and most sites do not need to state it. You add the tag when you want the opposite:</p>
          <ul>
            <li><strong>noindex</strong> — keep a page out of search results: thank-you pages, internal admin screens, duplicate print layouts.</li>
            <li><strong>nofollow</strong> — do not pass link equity through this page&rsquo;s links.</li>
            <li><strong>noarchive / nosnippet</strong> — hide the cached copy or prevent snippet generation.</li>
          </ul>
          <p>Important: a robots meta tag can only be obeyed if the page can be crawled. Blocking a URL in robots.txt prevents the crawler from ever reading the tag — use noindex in the page itself instead.</p>

          <h3>What About the Keywords Meta Tag?</h3>
          <p>Nothing. Google has ignored <code>&lt;meta name="keywords"&gt;</code> for ranking since 2009, and Bing treats it mainly as a spam signal. The field is included here because a few niche directories and internal search tools still read it — if you use it, keep it to 5–8 genuinely descriptive terms, comma-separated, and never repeat a term. Spending 10 extra minutes on the description instead will return more.</p>

          <h3>Step-by-Step: Using the Meta Tag Generator</h3>
          <ol>
            <li><strong>Type the page title.</strong> Watch the counter — green at 60 characters or fewer. The tool appends your site name after a pipe.</li>
            <li><strong>Write the meta description.</strong> Target 150–160 chars: offer, audience, and one reason to click.</li>
            <li><strong>Enter the site URL.</strong> The full address of this specific page — it becomes og:url and the canonical link.</li>
            <li><strong>Add site name and author.</strong> Site name is appended to the title tag; author is optional metadata.</li>
            <li><strong>Paste an OG image URL.</strong> 1200×630 px works across Facebook, LinkedIn, and Twitter alike.</li>
            <li><strong>Add your Twitter handle.</strong> It becomes twitter:site with the @ prefix added automatically.</li>
            <li><strong>Toggle the tag groups.</strong> Open Graph and Twitter Card are on by default; canonical and robots are opt-in.</li>
            <li><strong>Copy the snippet.</strong> Paste it between <code>&lt;head&gt;</code> and <code>&lt;/head&gt;</code>, or download the .html file for reference.</li>
          </ol>

          <h3>Ready to Generate Your Meta Tags?</h3>
          <p>You now know the character limits that matter, what each OG and Twitter tag does, why the canonical link exists, and when a robots meta is worth adding. Scroll back up, fill in your page details, and copy a complete, escaped <code>&lt;head&gt;</code> snippet in under a minute — no signup, nothing leaves your browser.</p>
          <p><a href="#tool">Jump back to the meta tag generator above ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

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
    const ok = await safeCopyToClipboard(html);
    setCopied(ok);
    if (ok) {
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Copy failed — please copy manually.');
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
      demoImage={
        <ToolDemoImage
          src="/images/generator-tools/meta-tag-generator.webp"
          alt="Free online meta tag generator creating SEO title, description, keywords, Open Graph, and Twitter card tags"
        />
      }
      title="Meta Tag Generator"
      seoTitle="Meta Tag Generator"
      seoDescription="Generate SEO meta tags — title, description, Open Graph, Twitter Cards, canonical, robots — as an HTML snippet for your <head>. Live char counters, HTML-escaped output. 100% browser-based, no signup, free."
      bareTool
      icon={Code2}
      statusNote="100% on-device"
      tagline="SEO meta tags, Open Graph & Twitter cards in seconds."
      inlineNav={<ToolMoreNav tools={ALL_GENERATOR_TOOLS} currentHref="/meta-tag-generator/" family="Generators" />}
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
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
          {/* Controls panel (left) */}
          <div className="space-y-3.5 rounded-xl border border-border bg-card p-4 sm:p-5">
            {/* Page Title */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="mtg-title" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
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
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="mtg-desc" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="mtg-url" className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Site URL
                </label>
                <Input
                  id="mtg-url"
                  value={siteUrl}
                  onChange={(e) => setSiteUrl(e.target.value)}
                  placeholder="https://qrendless.pro/"
                  className="h-10"
                  autoComplete="off"
                />
              </div>
              <div>
                <label htmlFor="mtg-site" className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="mtg-author" className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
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
                <label htmlFor="mtg-kw" className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="mtg-og" className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  OG Image URL (1200×630)
                </label>
                <Input
                  id="mtg-og"
                  value={ogImage}
                  onChange={(e) => setOgImage(e.target.value)}
                  placeholder="https://qrendless.pro/og-image.jpg"
                  className="h-10"
                  autoComplete="off"
                />
              </div>
              <div>
                <label htmlFor="mtg-tw" className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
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
              <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                Include Tags
              </div>
              <div className="grid grid-cols-2 gap-2">
                {toggleRow.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => c.set(!c.val)}
                    aria-pressed={c.val}
                    aria-label={c.label}
                    className="flex cursor-pointer items-center gap-2.5 text-left"
                  >
                    <span className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors ${c.val ? 'border-primary bg-primary' : 'border-border bg-muted'}`}>
                      <span className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-all ${c.val ? 'left-[18px] bg-primary-foreground' : 'left-[3px] bg-muted-foreground/50'}`} />
                    </span>
                    <span className="text-[13px] font-medium text-foreground">{c.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right column: generated HTML + actions */}
          <div className="space-y-3">
            {/* Generated HTML output panel */}
            <div className="overflow-hidden rounded-lg border border-border bg-card">
              <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Generated HTML
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] tabular-nums text-muted-foreground/70">
                    {html.length} chars · live preview
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    aria-label="Copy HTML"
                    className="flex shrink-0 cursor-pointer items-center justify-center rounded border border-border bg-muted/40 p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-95"
                  >
                    {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <pre className="max-h-80 overflow-auto whitespace-pre p-3.5 font-mono text-[10px] leading-relaxed text-foreground sm:text-xs">
                {html || '—'}
              </pre>
            </div>
            {copied && (
              <p className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                <Check className="h-3 w-3" /> Copied to clipboard
              </p>
            )}

            {/* Action buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-[13px] font-bold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-none"
              >
                <Download className="h-4 w-4" /> Download .html
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />} {copied ? 'Copied!' : 'Copy HTML'}
              </button>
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
