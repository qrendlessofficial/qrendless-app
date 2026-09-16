'use client';

import { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  ArrowLeft,
  Code2,
  Terminal,
  Copy,
  Check,
  Zap,
  Shield,
  ShieldCheck,
  Globe,
  FileCode2,
  FileText,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
  Server,
  KeyRound,
  Activity,
  Wifi,
  User,
  CreditCard,
  Mail,
  Phone,
  MessageSquare,
  MapPin,
  Link as LinkIcon,
  Lock,
  EyeOff,
  Database,
  Cloud,
  X,
  CheckCircle2,
  HelpCircle,
  Building2,
  Boxes,
  ChevronRight,
} from 'lucide-react';
import PremiumFooter from '@/components/shared/PremiumFooter';

// ─── Code samples in multiple languages ──────────────────────────────────────
const CODE_SAMPLES = {
  curl: `# Generate a PNG QR code (default 256x256)
curl "https://qrendless.pro/api/qr/?data=https://example.com" -o qr.png

# SVG format, custom size + color
curl "https://qrendless.pro/api/qr/?data=https://example.com&format=svg&size=512&dark=%231a73e8" -o qr.svg

# JSON response (returns data URL)
curl "https://qrendless.pro/api/qr/?data=hello&format=json"`,
  javascript: `// Browser (fetch + img tag)
const res = await fetch('https://qrendless.pro/api/qr/?data=https://example.com&size=512');
const blob = await res.blob();
const url = URL.createObjectURL(blob);
document.getElementById('qr').src = url;

// Or as <img> src directly (CORS-enabled)
<img src="https://qrendless.pro/api/qr/?data=https://example.com" alt="QR code" />`,
  python: `import requests

# PNG binary → save to file
r = requests.get('https://qrendless.pro/api/qr/', params={
    'data': 'https://example.com',
    'size': 512,
    'format': 'png',
})
with open('qr.png', 'wb') as f:
    f.write(r.content)

# JSON response → data URL
r = requests.get('https://qrendless.pro/api/qr/', params={
    'data': 'Hello, World!',
    'format': 'json',
})
print(r.json()['dataUrl'])`,
  php: `<?php
// PNG → output to browser
$data = urlencode('https://example.com');
$url = "https://qrendless.pro/api/qr/?data={$data}&size=512&format=png";
$png = file_get_contents($url);

header('Content-Type: image/png');
echo $png;

// Or save to file
file_put_contents('qr.png', $png);`,
  nodejs: `// Node.js (axios or fetch)
const fs = require('fs');

const url = 'https://qrendless.pro/api/qr/?data=' +
  encodeURIComponent('https://example.com') +
  '&size=1024&format=png&ecc=H';

const res = await fetch(url);
const buffer = Buffer.from(await res.arrayBuffer());
fs.writeFileSync('qr.png', buffer);`,
} as const;

type LangKey = keyof typeof CODE_SAMPLES;

const LANG_LABELS: Record<LangKey, string> = {
  curl: 'cURL',
  javascript: 'JavaScript',
  python: 'Python',
  php: 'PHP',
  nodejs: 'Node.js',
};

// ─── API Reference table data ─────────────────────────────────────────────────
const API_PARAMS = [
  { name: 'data', type: 'string', required: true, default: '—', description: 'Text or URL to encode. Max 2,048 chars (GET) or 10,000 chars (POST). Covers all 1,421+ QR types — just change the data value.' },
  { name: 'format', type: 'string', required: false, default: 'png', description: 'Output format: png | jpg | svg | pdf | webp. WebP returns 501 with client-side code snippet (edge runtime has no canvas).' },
  { name: 'size', type: 'number', required: false, default: '256', description: 'Image size in pixels. Range: 64–1024.' },
  { name: 'transparent', type: 'boolean', required: false, default: 'false', description: 'Transparent background (PNG only — JPG doesn\'t support alpha). Use transparent=true for overlaying QR on colored backgrounds.' },
  { name: 'dark', type: 'string', required: false, default: '#000000', description: 'Hex color for dark modules. Format: #RGB or #RRGGBB.' },
  { name: 'light', type: 'string', required: false, default: '#ffffff', description: 'Hex color for light background. Ignored when transparent=true.' },
  { name: 'ecc', type: 'string', required: false, default: 'M', description: 'Error correction level: L (7%) | M (15%) | Q (25%) | H (30%).' },
  { name: 'margin', type: 'number', required: false, default: '4', description: 'Quiet zone margin in modules. Range: 0–10.' },
];

const ERROR_CODES = [
  { code: '200', meaning: 'OK — QR code generated successfully (PNG, JPG, SVG, or PDF).' },
  { code: '204', meaning: 'No Content — CORS preflight (OPTIONS) succeeded.' },
  { code: '400', meaning: 'Bad Request — missing or invalid `data` parameter.' },
  { code: '413', meaning: 'Payload Too Large — data exceeds max length (2K GET/10K POST) OR exceeds QR Code capacity (~2,953 bytes with L ECC).' },
  { code: '429', meaning: 'Too Many Requests — rate limit exceeded. Check Retry-After header.' },
  { code: '500', meaning: 'Internal Server Error — QR generation failed unexpectedly. Try again later.' },
  { code: '501', meaning: 'Not Implemented — format=webp (edge runtime has no canvas). Response includes client-side conversion code snippet.' },
];

// ─── "One API for All Categories" — directly answers user's main question ─────
// Shows that 1 endpoint covers all 1,421+ QR types (no need to copy 1,421 APIs)
const ONE_API_EXAMPLES = [
  {
    category: 'URL',
    data: 'https://qrendless.pro',
    sameEndpoint: '/api/qr/?data=https://qrendless.pro',
  },
  {
    category: 'WiFi',
    data: 'WIFI:T:WPA;S:MyNet;P:pass;;',
    sameEndpoint: '/api/qr/?data=WIFI:T:WPA;S:MyNet;P:pass;;',
  },
  {
    category: 'UPI Payment',
    data: 'upi://pay?pa=name@upi&am=100',
    sameEndpoint: '/api/qr/?data=upi://pay?pa=name@upi&am=100',
  },
  {
    category: 'vCard',
    data: 'BEGIN:VCARD...END:VCARD',
    sameEndpoint: '/api/qr/?data=BEGIN:VCARD...END:VCARD',
  },
];

// ─── How big sites provide API (comparison of API architecture patterns) ─────
const API_ARCHITECTURE_PATTERNS = [
  {
    pattern: 'Many endpoints (one per resource type)',
    examples: 'Stripe (/v1/charges, /v1/customers, /v1/products), Twilio (/2010-04-01/Accounts, /Messages)',
    howItWorks: 'Each resource type gets its own URL endpoint. Developers learn many URLs.',
    suitable: 'Complex APIs with many distinct resources (payments, messaging, CRM).',
  },
  {
    pattern: 'One endpoint per tool',
    examples: 'iLovePDF (/api/v1/merge, /api/v1/split, /api/v1/compress), Smallpdf',
    howItWorks: 'Each tool (merge, split, compress) is a separate endpoint. Clear but verbose.',
    suitable: 'Multi-tool suites where each tool does something fundamentally different.',
  },
  {
    pattern: 'One endpoint, action param',
    examples: 'bit.ly (/v4/shorten, /v4/expand — but unified via OAuth scopes)',
    howItWorks: 'Single endpoint + `action` parameter to select behavior. Compact API surface.',
    suitable: 'APIs with related actions on the same data type.',
  },
  {
    pattern: 'One endpoint, data param (QREndlessPro approach)',
    examples: 'QREndlessPro (/api/qr/?data=...), QRCode Monkey (api.qrserver.com/api/create)',
    howItWorks: 'Single endpoint. The `data` parameter determines what the QR encodes. 1 endpoint = 1,421+ QR types.',
    suitable: 'Single-purpose APIs (QR generation) where the input is the only variable.',
  },
];

// ─── Use cases by QR type (SEO-rich, factually accurate) ─────────────────────
// Each use case shows the URL-encoded `data` value + a real-world scenario.
const USE_CASES = [
  {
    icon: LinkIcon,
    title: 'URL / Website QR',
    scenario: 'Marketing campaigns, product packaging, print ads — scan to open a landing page.',
    data: 'https://qrendless.pro',
    tip: 'URL-encode special characters (& = ?) when passing via GET query string.',
  },
  {
    icon: Wifi,
    title: 'WiFi Network QR',
    scenario: 'Cafes, restaurants, hotels, offices — scan to auto-join the WiFi network.',
    data: 'WIFI:T:WPA;S:MyNetwork;P:MyPassword;;',
    tip: 'Format: WIFI:T:<auth>;S:<ssid>;P:<password>;; — supported natively by iOS + Android.',
  },
  {
    icon: User,
    title: 'vCard / Contact QR',
    scenario: 'Business cards, networking events — scan to save contact details to phone.',
    data: 'BEGIN:VCARD\\nVERSION:3.0\\nN:Last;First\\nTEL:+1234567890\\nEND:VCARD',
    tip: 'Use POST /api/qr/ for vCards — they exceed 2,048 chars (GET limit).',
  },
  {
    icon: CreditCard,
    title: 'UPI Payment QR',
    scenario: 'Retail stores, freelancers, donations — scan to pay via UPI apps.',
    data: 'upi://pay?pa=name@upi&pn=Name&am=100&cu=INR',
    tip: 'am= amount, cu= currency. Works with PhonePe, GPay, Paytm, BHIM.',
  },
  {
    icon: Mail,
    title: 'Email QR',
    scenario: 'Support cards, contact forms — scan to open pre-filled email.',
    data: 'mailto:hello@example.com?subject=Hello',
    tip: 'Use mailto: scheme — opens default email client with subject pre-filled.',
  },
  {
    icon: Phone,
    title: 'Phone Call QR',
    scenario: 'Customer support, helplines — scan to dial the number.',
    data: 'tel:+15551234567',
    tip: 'Include country code (+1, +91, +44) for international compatibility.',
  },
  {
    icon: MessageSquare,
    title: 'SMS QR',
    scenario: 'Subscription signups, feedback forms — scan to send a pre-filled SMS.',
    data: 'sms:+15551234567?body=SUBSCRIBE',
    tip: 'Body text is URL-encoded. iOS + Android both support the sms: scheme.',
  },
  {
    icon: MapPin,
    title: 'Location / Geo QR',
    scenario: 'Event venues, real estate, tourism — scan to open in maps app.',
    data: 'geo:40.7128,-74.0060',
    tip: 'Format: geo:<lat>,<long> — opens in Google Maps, Apple Maps, or Waze.',
  },
];

// ─── Tool exposure matrix (which tools have API access) ─────────────────────
// Explains that the API exposes ONLY QR generation — other tools are
// browser-only (require camera/upload which can't be done via HTTP API).
const TOOL_EXPOSURE = [
  {
    name: 'QR Code Generator',
    exposed: true,
    apiEndpoint: 'POST /api/qr/',
    reason: 'Pure text-to-QR generation. Works perfectly via HTTP — no browser needed.',
  },
  {
    name: 'Bulk QR Generator',
    exposed: false,
    apiEndpoint: '—',
    reason: 'Generates up to 5,000 codes per request with split-ZIP downloads. Too heavy for a single HTTP response — runs in-browser for now.',
  },
  {
    name: 'QR Customizer (logo, colors)',
    exposed: false,
    apiEndpoint: '—',
    reason: 'Custom dot styles, frames, gradients, and logo overlays are too complex for query params. Use the in-browser customizer.',
  },
  {
    name: 'QR Scanner (camera)',
    exposed: false,
    apiEndpoint: '—',
    reason: 'Requires camera access (getUserMedia API) — only works in-browser. Cannot be exposed via HTTP.',
  },
  {
    name: 'QR Decoder (image)',
    exposed: false,
    apiEndpoint: '—',
    reason: 'Decoding uploaded images uses jsQR + ZXing client-side. Browser-only by design (no image uploads to server = zero-harm).',
  },
  {
    name: 'QR Enhancer (upscale)',
    exposed: false,
    apiEndpoint: '—',
    reason: 'Image upscaling + contrast repair runs in-browser using sharp/canvas. No server image processing.',
  },
  {
    name: 'QR Expiry Checker',
    exposed: false,
    apiEndpoint: '—',
    reason: 'Uploads QR images for static-vs-dynamic analysis. Browser-only to keep user images private.',
  },
];

// ─── Security posture (comprehensive) ────────────────────────────────────────
const SECURITY_FEATURES = [
  {
    icon: Lock,
    title: 'HTTPS Encrypted in Transit',
    detail: 'All API requests + responses travel over HTTPS. No plaintext exposure.',
  },
  {
    icon: KeyRound,
    title: 'No Authentication Required',
    detail: 'No API key, no OAuth, no JWT, no Bearer tokens. Public read-style API — just send the request.',
  },
  {
    icon: Globe,
    title: 'CORS-Enabled (Cross-Origin)',
    detail: 'Access-Control-Allow-Origin: * — call directly from any website\'s frontend JavaScript.',
  },
  {
    icon: Activity,
    title: 'Rate-Limited per IP',
    detail: '60 requests/minute per IP. Prevents abuse without requiring signup or throttling legitimate users.',
  },
  {
    icon: EyeOff,
    title: 'No PII Logging',
    detail: 'Client IP used only for in-memory rate limiting — never written to disk, never logged, never stored.',
  },
  {
    icon: ShieldCheck,
    title: 'No Tracking Cookies',
    detail: 'API sets zero cookies. No analytics, no fingerprinting, no cross-site tracking.',
  },
  {
    icon: Cloud,
    title: 'Edge-Sandboxed Runtime',
    detail: 'Runs as a Cloudflare Pages Function (V8 isolate). Sandboxed — cannot access filesystem, shell, or other tenants.',
  },
  {
    icon: Database,
    title: 'No Database Access',
    detail: 'This Function has no D1/KV bindings. Cannot read or write any persistent storage — by design.',
  },
  {
    icon: Server,
    title: 'Data Processed + Discarded',
    detail: 'The `data` parameter is used to render the QR, then garbage-collected. Nothing about your data is retained.',
  },
  {
    icon: Zap,
    title: 'nodejs_compat (No Native Modules)',
    detail: 'Uses the `qrcode` npm package via Node.js Buffer polyfill. No native addons, no file I/O, no spawning processes.',
  },
];

// ─── Permissions matrix (what the API requires) ───────────────────────────────
const PERMISSIONS = [
  { requirement: 'API Key', needed: false, note: 'None — public API' },
  { requirement: 'OAuth / Bearer Token', needed: false, note: 'None — no auth flow' },
  { requirement: 'JWT', needed: false, note: 'None — no token exchange' },
  { requirement: 'Referer Header', needed: false, note: 'None — works from any origin' },
  { requirement: 'Account / Signup', needed: false, note: 'None — anonymous use' },
  { requirement: 'Credit Card', needed: false, note: 'None — free tier is the only tier' },
  { requirement: 'CORS preflight (OPTIONS)', needed: true, note: 'Handled automatically by browsers' },
  { requirement: 'HTTPS', needed: true, note: 'Production enforces HTTPS only' },
];

// ─── FAQ items (SEO-rich, beyond JSON-LD) ─────────────────────────────────────
const FAQ_ITEMS = [
  {
    q: 'Is the QR code API really free?',
    a: 'Yes. No paid tier, no credit card, no API key. 60 requests/minute per IP is the only limit. Use it commercially, in production, at any scale within the rate limit.',
  },
  {
    q: 'Can I use the API in production?',
    a: 'Yes. It runs on Cloudflare Pages Functions (edge network with global availability). No uptime SLA, but the underlying infrastructure is Cloudflare\'s production-grade Workers platform.',
  },
  {
    q: 'Do I need to attribute or link back?',
    a: 'No attribution required. The API is GPL-licensed like the rest of QREndlessPro, but using the API endpoint itself does not require any link, badge, or credit in your app.',
  },
  {
    q: 'What happens if I exceed the rate limit?',
    a: 'You get HTTP 429 with a Retry-After header (seconds until reset). The counter resets every 60 seconds. Just back off and retry — no ban, no suspension, no account lockout (there are no accounts).',
  },
  {
    q: 'Do you log the data I encode in QR codes?',
    a: 'No. The `data` parameter is used to render the QR matrix and immediately garbage-collected. We do not log it, store it, or send it to any third party. The only thing we track is the request count per IP (for rate-limiting) — and that\'s an in-memory counter that resets every minute.',
  },
  {
    q: 'Can I get a higher rate limit?',
    a: 'The free tier is 60 req/min per IP. If you need more, options are: (1) proxy through your own backend with multiple IPs, (2) self-host the open-source Cloudflare Function from the GitHub repo, or (3) run the `qrcode` npm package in your own server. We have no paid tier.',
  },
  {
    q: 'Does the API support batch generation?',
    a: 'No. The public API exposes only single-QR generation. For batch (up to 5,000 QR codes per request with split-ZIP download), use the in-browser Bulk QR Generator at /bulk-qr/ — it runs entirely client-side.',
  },
  {
    q: 'Can I add my logo to the QR code via the API?',
    a: 'No. Logos, custom dot styles, frames, and gradients are too complex for query params. Use the in-browser QR Customizer at /qr-customize/ — it has 35+ templates and exports PNG/SVG/PDF.',
  },
  {
    q: 'Why does the API only expose QR generation, not scanning/decoding?',
    a: 'Scanning requires camera access (getUserMedia) — only available in browsers. Decoding requires image uploads — we keep user images browser-side (zero-harm privacy). Generation is the only tool that makes sense as an HTTP API.',
  },
  {
    q: 'Is the API indexed by Google?',
    a: 'Yes. The /api-docs/ page is a server-rendered Next.js page with FAQPage + SoftwareApplication JSON-LD schemas, comprehensive unique content (code samples, use cases, security matrix), and is included in the sitemap. Search "free QR code API" and this page is optimized to rank.',
  },
];

// ─── What you get with this API (clarifies: 1 of 7 tools) ─────────────────────
// Prominent section right after the hero — so users immediately understand
// that copying the API endpoint ≠ access to all 7 site tools.
const WHAT_YOU_GET = {
  toolExposed: 'QR Code Generator',
  toolCount: 7,
  exposedIndex: 1,
  typeCount: '1,421+',
  categoryCount: 38,
  notExposed: [
    'QR Scanner (needs camera)',
    'QR Decoder (needs image upload)',
    'QR Customizer (logo/colors)',
    'Bulk QR Generator (heavy compute)',
    'QR Enhancer (image upscale)',
    'QR Expiry Checker (image upload)',
  ],
};

// ─── Top QR categories the API can generate (via `data` param) ──────────────
// Shows that the Generator tool exposes 1,421+ types across 38 categories.
const QR_CATEGORIES_SAMPLE = [
  { icon: '💬', name: 'Communication', types: 24, sample: 'mailto:hello@example.com' },
  { icon: '💳', name: 'Payment', types: 24, sample: 'upi://pay?pa=name@upi&am=100' },
  { icon: '🍽️', name: 'Food & Restaurant', types: 162, sample: 'https://menu.example.com' },
  { icon: '🏢', name: 'Business & Marketing', types: 28, sample: 'https://biz.example.com' },
  { icon: '📦', name: 'Smart Packaging', types: 106, sample: 'https://track.example.com' },
  { icon: '🚗', name: 'Automotive', types: 102, sample: 'https://service.example.com' },
  { icon: '🏠', name: 'Real Estate', types: 96, sample: 'https://tour.example.com' },
  { icon: '📱', name: 'Social Media', types: 22, sample: 'https://instagram.com/user' },
  { icon: '🎓', name: 'Education', types: 25, sample: 'https://course.example.com' },
  { icon: '🏥', name: 'Health & Emergency', types: 23, sample: 'tel:+155911' },
  { icon: '📅', name: 'Events & Venues', types: 17, sample: 'https://event.example.com' },
  { icon: '🤖', name: 'AI & Automation', types: 31, sample: 'https://api.example.com' },
];

// ─── Comparison with other QR APIs (factual, AdSense-safe) ───────────────────
const API_COMPARISON = [
  {
    feature: 'API Key Required',
    qrendless: false,
    others: 'Usually required (RapidAPI keys, API-Ninjas keys, etc.)',
  },
  {
    feature: 'Free Tier Rate Limit',
    qrendless: '60 req/min per IP',
    others: 'Typically 5–100 req/day on free tier',
  },
  {
    feature: 'CORS (Browser Use)',
    qrendless: true,
    others: 'Often disabled — requires server-side proxy',
  },
  {
    feature: 'Response Formats',
    qrendless: 'PNG + JPG + SVG + PDF + WebP*',
    others: 'Usually PNG only (no SVG, JPG, PDF, or WebP)',
  },
  {
    feature: 'Custom Colors + ECC',
    qrendless: true,
    others: 'Often premium-only or unavailable',
  },
  {
    feature: 'Account / Signup',
    qrendless: false,
    others: 'Required — email verification, credit card on file',
  },
  {
    feature: 'QR Types Supported',
    qrendless: '1,421+ across 38 categories',
    others: 'Usually 5–15 types (URL, text, WiFi, vCard, email)',
  },
  {
    feature: 'Open Source',
    qrendless: true,
    others: 'Usually proprietary',
  },
  {
    feature: 'Hosting Model',
    qrendless: 'Edge (Cloudflare Pages Function)',
    others: 'Centralized servers (US/EU regions)',
  },
  {
    feature: 'Pricing Model',
    qrendless: 'Free forever (GPL)',
    others: 'Freemium — paid tiers from $9–$99/month',
  },
];

// ─── Copy button (with copied state) ──────────────────────────────────────────
function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API may fail in some browsers — silent fail
    }
  }, [text]);
  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] sm:text-xs font-medium rounded-md bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
      aria-label={`Copy ${label} code`}
    >
      {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

// ─── Live Try-It Widget ───────────────────────────────────────────────────────
function TryItWidget() {
  const [data, setData] = useState('https://qrendless.pro');
  const [size, setSize] = useState(256);
  const [format, setFormat] = useState<'png' | 'svg' | 'json'>('png');
  const [dark, setDark] = useState('#000000');
  const [light, setLight] = useState('#ffffff');
  const [ecc, setEcc] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [jsonResult, setJsonResult] = useState<string>('');

  const buildUrl = useCallback(() => {
    const params = new URLSearchParams({
      data: data || '',
      size: String(size),
      format,
      dark,
      light,
      ecc,
    });
    return `/api/qr/?${params.toString()}`;
  }, [data, size, format, dark, light, ecc]);

  const generate = useCallback(async () => {
    if (!data.trim()) {
      setError('Data is required');
      setPreviewUrl('');
      setJsonResult('');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const url = buildUrl();
      // Use fetch for ALL formats so errors (404, 500, network) are caught
      // — important because in dev (next dev) the Cloudflare Pages Function
      // isn't running, so /api/qr/ returns 404. We show a friendly message.
      const res = await fetch(url);

      if (!res.ok) {
        // Try to read the error message from JSON body, fall back to status text
        let message = `${res.status} ${res.statusText}`;
        try {
          const json = await res.json();
          if (json.error) message = json.error;
        } catch {
          // Body wasn't JSON — keep the status text
        }
        if (res.status === 404) {
          message = 'API not available in dev — deploy to Cloudflare Pages to test the live endpoint. The API works in production at https://qrendless.pro/api/qr/';
        }
        setError(message);
        setPreviewUrl('');
        setJsonResult('');
        return;
      }

      if (format === 'json') {
        const json = await res.json();
        if (json.error) {
          setError(json.error);
          setPreviewUrl('');
          setJsonResult('');
        } else {
          setJsonResult(JSON.stringify(json, null, 2));
          setPreviewUrl(json.dataUrl || '');
        }
      } else {
        // PNG or SVG — convert to blob URL for preview
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        setPreviewUrl(blobUrl);
        setJsonResult('');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed — API may not be available in dev mode');
      setPreviewUrl('');
      setJsonResult('');
    } finally {
      setLoading(false);
    }
  }, [data, format, buildUrl]);

  // Auto-generate on first mount + when format/options change
  useEffect(() => {
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [format, size, dark, light, ecc]);

  return (
    <Card className="overflow-hidden border-border/60">
      <CardContent className="p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Terminal className="h-4 w-4 text-primary" aria-hidden="true" />
          <h3 className="text-sm sm:text-base font-bold text-foreground">Live Try-It</h3>
          <Badge variant="secondary" className="text-[9px] sm:text-[10px]">No API key</Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Left: input form */}
          <div className="space-y-3">
            <div>
              <Label htmlFor="try-data" className="text-[10px] sm:text-xs font-semibold text-foreground">Data (URL or text)</Label>
              <Input
                id="try-data"
                value={data}
                onChange={(e) => setData(e.target.value)}
                placeholder="https://example.com"
                className="mt-1 text-xs sm:text-sm font-mono"
                onBlur={generate}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="try-size" className="text-[10px] sm:text-xs font-semibold text-foreground">Size (px)</Label>
                <Input
                  id="try-size"
                  type="number"
                  min={64}
                  max={1024}
                  value={size}
                  onChange={(e) => setSize(Math.min(1024, Math.max(64, parseInt(e.target.value || '256', 10) || 256)))}
                  className="mt-1 text-xs sm:text-sm"
                />
              </div>
              <div>
                <Label htmlFor="try-format" className="text-[10px] sm:text-xs font-semibold text-foreground">Format</Label>
                <select
                  id="try-format"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as 'png' | 'svg' | 'json')}
                  className="mt-1 w-full h-9 rounded-md border border-input bg-background px-3 text-xs sm:text-sm"
                >
                  <option value="png">PNG</option>
                  <option value="svg">SVG</option>
                  <option value="json">JSON</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label htmlFor="try-dark" className="text-[10px] sm:text-xs font-semibold text-foreground">Dark</Label>
                <div className="flex gap-1.5 mt-1">
                  <input
                    id="try-dark"
                    type="color"
                    value={dark}
                    onChange={(e) => setDark(e.target.value)}
                    className="h-9 w-9 rounded border border-input cursor-pointer"
                    aria-label="Dark color"
                  />
                  <Input
                    value={dark}
                    onChange={(e) => setDark(e.target.value)}
                    className="text-xs font-mono"
                    aria-label="Dark color hex"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="try-light" className="text-[10px] sm:text-xs font-semibold text-foreground">Light</Label>
                <div className="flex gap-1.5 mt-1">
                  <input
                    id="try-light"
                    type="color"
                    value={light}
                    onChange={(e) => setLight(e.target.value)}
                    className="h-9 w-9 rounded border border-input cursor-pointer"
                    aria-label="Light color"
                  />
                  <Input
                    value={light}
                    onChange={(e) => setLight(e.target.value)}
                    className="text-xs font-mono"
                    aria-label="Light color hex"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="try-ecc" className="text-[10px] sm:text-xs font-semibold text-foreground">ECC</Label>
                <select
                  id="try-ecc"
                  value={ecc}
                  onChange={(e) => setEcc(e.target.value as 'L' | 'M' | 'Q' | 'H')}
                  className="mt-1 w-full h-9 rounded-md border border-input bg-background px-3 text-xs sm:text-sm"
                >
                  <option value="L">L (7%)</option>
                  <option value="M">M (15%)</option>
                  <option value="Q">Q (25%)</option>
                  <option value="H">H (30%)</option>
                </select>
              </div>
            </div>
            <Button onClick={generate} disabled={loading} size="sm" className="w-full mt-2">
              {loading ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Zap className="h-3.5 w-3.5 mr-1.5" />}
              Generate QR Code
            </Button>
          </div>

          {/* Right: preview + URL */}
          <div className="space-y-3">
            <div className="rounded-lg border border-border/40 bg-muted/20 p-4 flex items-center justify-center min-h-[180px]">
              {error ? (
                <div className="text-center text-xs text-rose-600 flex flex-col items-center gap-2">
                  <AlertCircle className="h-6 w-6" aria-hidden="true" />
                  {error}
                </div>
              ) : loading ? (
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" />
              ) : previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Generated QR code preview"
                  className="max-w-full max-h-[160px] object-contain"
                />
              ) : (
                <span className="text-xs text-muted-foreground">QR preview appears here</span>
              )}
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] sm:text-xs font-semibold text-foreground">Request URL</span>
                <CopyButton text={buildUrl()} />
              </div>
              <pre className="text-[9px] sm:text-[10px] font-mono bg-muted/30 border border-border/40 rounded p-2 overflow-x-auto break-all whitespace-pre-wrap max-h-20">
{buildUrl()}
              </pre>
            </div>
            {jsonResult && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] sm:text-xs font-semibold text-foreground">JSON Response</span>
                  <CopyButton text={jsonResult} label="JSON" />
                </div>
                <pre className="text-[9px] sm:text-[10px] font-mono bg-muted/30 border border-border/40 rounded p-2 overflow-x-auto max-h-32">
{jsonResult}
                </pre>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────
export default function ApiDocsClient() {
  const [activeLang, setActiveLang] = useState<LangKey>('curl');

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="shrink-0 border-b border-border/40 bg-background/95 backdrop-blur-md sticky top-0 z-50">
        <div className="mx-auto max-w-5xl flex items-center gap-3 px-4 sm:px-6 h-14 sm:h-16">
          <Button variant="ghost" size="sm" asChild className="gap-1.5 text-muted-foreground hover:text-foreground shrink-0 -ml-1">
            <a href="/">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </a>
          </Button>
          <div className="flex-1 text-center">
            <span className="text-xs sm:text-sm font-semibold text-foreground">QR Code API Docs</span>
          </div>
          <Badge variant="secondary" className="text-[9px] sm:text-[10px]">v1.0</Badge>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 sm:py-16 text-center">
            <Badge variant="secondary" className="mb-4 text-[10px] sm:text-xs bg-white/10 text-white border-white/20 backdrop-blur-sm">
              <Code2 className="h-3 w-3 mr-1.5" aria-hidden="true" />
              Free · No API Key · CORS-Enabled
            </Badge>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white mb-4 leading-tight">
              QR Code API for Developers
            </h1>
            <p className="text-sm sm:text-base text-white/70 max-w-2xl mx-auto leading-relaxed">
              Generate QR codes programmatically via HTTP. PNG, SVG, or JSON response — no signup, no API key, CORS-enabled. Perfect for websites, apps, and server-side integrations.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg" className="bg-white text-primary hover:bg-white/90">
                <a href="#quickstart">Get Started</a>
              </Button>
              <Button asChild size="lg" variant="outline" className="bg-white/10 border-white/30 text-white hover:bg-white/20">
                <a href="#try">Try it Live</a>
              </Button>
            </div>
            <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
              {[
                { icon: KeyRound, label: 'No API Key', sub: 'No signup' },
                { icon: Globe, label: 'CORS-Enabled', sub: 'Browser-ready' },
                { icon: Zap, label: '60 req/min', sub: 'Per IP free tier' },
                { icon: Shield, label: 'No Tracking', sub: 'Zero harm' },
              ].map((f) => {
                const Icon = f.icon;
                return (
                  <div key={f.label} className="flex items-center gap-2 p-2 rounded-lg bg-white/5 border border-white/10">
                    <Icon className="h-4 w-4 text-white/70 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="text-[10px] sm:text-xs font-semibold text-white truncate">{f.label}</div>
                      <div className="text-[8px] sm:text-[10px] text-white/50 truncate">{f.sub}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Quick Copy — clean, easy-to-copy endpoint URL (no confusion) */}
        <section id="quick-copy" className="py-8 sm:py-10 scroll-mt-16 bg-primary/5 border-y border-primary/20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="mb-4 text-center">
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                <LinkIcon className="h-3 w-3" aria-hidden="true" />
                Quick Copy
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-foreground">
                The Entire API — One URL
              </h2>
              <p className="mt-1 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
                Copy this URL, change the <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">data</code> value, and you&apos;re done. That&apos;s the whole API.
              </p>
            </div>

            {/* Main endpoint — big, prominent, easy to copy */}
            <div className="rounded-xl border-2 border-primary/40 bg-background p-4 sm:p-5 mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] sm:text-xs font-bold text-primary uppercase tracking-wider">Base URL</span>
                <CopyButton text="https://qrendless.pro/api/qr/?data=https://example.com" label="Base URL" />
              </div>
              <code className="block text-xs sm:text-sm font-mono text-foreground break-all leading-relaxed">
                https://qrendless.pro/api/qr/?data=https://example.com
              </code>
            </div>

            {/* Optional params — clean grid, easy to scan */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3">
              {[
                { param: '&format=png', desc: 'PNG (default)', highlight: true },
                { param: '&format=jpg', desc: 'JPG image' },
                { param: '&format=svg', desc: 'SVG vector' },
                { param: '&format=pdf', desc: 'PDF print' },
                { param: '&size=512', desc: '64–1024 px' },
                { param: '&transparent=true', desc: 'No background' },
                { param: '&dark=#1a73e8', desc: 'Dark color' },
                { param: '&light=#ffffff', desc: 'Light color' },
                { param: '&ecc=H', desc: 'L/M/Q/H' },
                { param: '&margin=4', desc: '0–10 modules' },
              ].map((p) => (
                <div key={p.param} className={`rounded-lg border p-2 sm:p-2.5 text-center ${p.highlight ? 'border-primary/40 bg-primary/5' : 'border-border/40 bg-card'}`}>
                  <code className="block text-[9px] sm:text-[10px] font-mono text-foreground break-all leading-tight">{p.param}</code>
                  <span className="block text-[8px] sm:text-[9px] text-muted-foreground mt-1 leading-tight">{p.desc}</span>
                </div>
              ))}
            </div>

            {/* Full example with all params */}
            <div className="mt-4 rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] sm:text-xs font-bold text-foreground uppercase tracking-wider">Full example (all params)</span>
                <CopyButton text="https://qrendless.pro/api/qr/?data=https://example.com&format=png&size=512&transparent=true&dark=%231a73e8&light=%23ffffff&ecc=H&margin=2" label="Full example" />
              </div>
              <code className="block text-[9px] sm:text-[10px] font-mono text-muted-foreground break-all leading-relaxed">
                https://qrendless.pro/api/qr/?data=https://example.com&amp;format=png&amp;size=512&amp;transparent=true&amp;dark=%231a73e8&amp;light=%23ffffff&amp;ecc=H&amp;margin=2
              </code>
            </div>
          </div>
        </section>

        {/* What You Get — prominent clarification: 1 of 7 tools */}
        <section id="what-you-get" className="py-10 sm:py-14 bg-muted/20 scroll-mt-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                <Boxes className="h-3 w-3" aria-hidden="true" />
                What You Get
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                Copying This API = 1 of Our 7 Tools
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                The site has <span className="font-semibold text-foreground">7 tools</span> in the browser. The API exposes only <span className="font-semibold text-foreground">1 tool</span> — the <span className="font-semibold text-foreground">QR Code Generator</span>. The other 6 tools are browser-only (by design — they need camera, image upload, or heavy compute that can&apos;t be done over HTTP).
              </p>
            </div>

            {/* Visual: 1 of 7 exposed */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-8">
              {/* Exposed tool */}
              <div className="rounded-xl border-2 border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <h3 className="text-sm sm:text-base font-bold text-emerald-700 dark:text-emerald-400">✓ What the API Does</h3>
                </div>
                <div className="space-y-2 text-xs sm:text-sm text-emerald-700 dark:text-emerald-300">
                  <p>Generates QR codes from any text/URL via the <code className="px-1 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 font-mono text-[10px] sm:text-xs">data</code> parameter.</p>
                  <p>The Generator covers <span className="font-bold">{WHAT_YOU_GET.typeCount} QR types</span> across <span className="font-bold">{WHAT_YOU_GET.categoryCount} categories</span> — Payment, Business, Food &amp; Restaurant, Real Estate, Automotive, and 33 more.</p>
                  <p className="text-[10px] sm:text-[11px] italic">All {WHAT_YOU_GET.typeCount} types work via the same single endpoint — just pass the right <code className="px-1 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 font-mono text-[10px] sm:text-xs">data</code> value (URL, WiFi string, vCard, UPI URI, etc.).</p>
                </div>
              </div>

              {/* Not exposed tools */}
              <div className="rounded-xl border border-border/60 bg-card p-5">
                <div className="flex items-center gap-2 mb-3">
                  <X className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                  <h3 className="text-sm sm:text-base font-bold text-foreground">✗ What the API Doesn&apos;t Do</h3>
                </div>
                <div className="space-y-1.5 text-xs sm:text-sm text-muted-foreground">
                  <p className="mb-2">These {WHAT_YOU_GET.toolCount - 1} tools are browser-only — not exposed via the API:</p>
                  <ul className="space-y-1">
                    {WHAT_YOU_GET.notExposed.map((tool) => (
                      <li key={tool} className="flex items-start gap-1.5">
                        <X className="h-3 w-3 text-muted-foreground/60 shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="leading-relaxed">{tool}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Big numbers */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { value: '1', label: 'Tool Exposed', sub: 'QR Generator' },
                { value: '7', label: 'Total Tools', sub: 'In-browser suite' },
                { value: WHAT_YOU_GET.typeCount, label: 'QR Types', sub: 'URL, WiFi, vCard, UPI...' },
                { value: String(WHAT_YOU_GET.categoryCount), label: 'Categories', sub: 'Payment, Business, AI...' },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg border border-border/40 bg-card p-3 sm:p-4 text-center">
                  <div className="text-xl sm:text-2xl font-extrabold text-primary tabular-nums">{stat.value}</div>
                  <div className="text-[10px] sm:text-xs font-semibold text-foreground mt-1">{stat.label}</div>
                  <div className="text-[8px] sm:text-[10px] text-muted-foreground/70 mt-0.5">{stat.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* QR Types & Categories — shows the breadth of the Generator tool */}
        <section id="categories" className="py-10 sm:py-14 scroll-mt-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                <Boxes className="h-3 w-3" aria-hidden="true" />
                QR Categories
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                1,421+ QR Types Across 38 Categories — All Work Via API
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                The QR Generator (the tool this API exposes) supports <span className="font-semibold text-foreground">{WHAT_YOU_GET.typeCount} QR types</span> organized into <span className="font-semibold text-foreground">{WHAT_YOU_GET.categoryCount} categories</span>. The API doesn&apos;t care about the category — it just encodes whatever you pass in <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px] sm:text-xs">data</code>. Here&apos;s a sample of 12 categories with the kind of <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px] sm:text-xs">data</code> value each expects.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {QR_CATEGORIES_SAMPLE.map((cat) => (
                <Card key={cat.name}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-lg sm:text-xl" aria-hidden="true">{cat.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-xs sm:text-sm text-foreground leading-tight">{cat.name}</div>
                        <div className="text-[9px] sm:text-[10px] text-muted-foreground tabular-nums">{cat.types} types</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[9px] sm:text-[10px] font-semibold text-foreground uppercase tracking-wider">Sample data</span>
                      <CopyButton text={cat.sample} label={cat.name} />
                    </div>
                    <pre className="text-[9px] sm:text-[10px] font-mono bg-muted/40 border border-border/40 rounded p-2 overflow-x-auto break-all whitespace-pre-wrap">
{cat.sample}
                    </pre>
                  </CardContent>
                </Card>
              ))}
            </div>
            <p className="mt-4 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
              <span className="font-semibold text-foreground">+ 26 more categories</span> including Networking, Events, Education, Health, Smart Packaging, Public Services, Policy, Environment, and more. Browse all {WHAT_YOU_GET.typeCount} types in the in-browser <a href="/qr-generator/" className="text-primary underline underline-offset-2 hover:text-primary/80 transition-colors">QR Generator tool</a>.
            </p>
          </div>
        </section>

        {/* One API for All Categories — directly answers "do I copy APIs one by one?" */}
        <section id="one-api-all-categories" className="py-10 sm:py-14 scroll-mt-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                <LinkIcon className="h-3 w-3" aria-hidden="true" />
                One API, All Categories
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                You Copy ONE API — Not 1,421 Different APIs
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                The QR Generator tool covers <span className="font-semibold text-foreground">1,421+ QR types</span> across <span className="font-semibold text-foreground">38 categories</span> (URL, WiFi, UPI, vCard, Email, Phone, SMS, Geo, etc.). But you do <span className="font-semibold text-foreground">NOT</span> need to copy 1,421 different API endpoints. <span className="font-semibold text-foreground">ONE endpoint</span> covers all of them — the <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px] sm:text-xs">data</code> parameter determines what gets encoded.
              </p>
            </div>

            {/* Visual: 1 endpoint → 1,421+ types */}
            <div className="rounded-xl border-2 border-primary/40 bg-primary/5 p-5 mb-6">
              <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 text-center sm:text-left">
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1">1 Endpoint</div>
                  <code className="text-xs sm:text-sm font-mono text-foreground break-all">/api/qr/?data=...</code>
                  <div className="text-[10px] sm:text-[11px] text-muted-foreground mt-1">Same URL for every QR type</div>
                </div>
                <div className="text-2xl text-primary font-extrabold shrink-0">→</div>
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1">1,421+ QR Types</div>
                  <div className="text-lg sm:text-xl font-extrabold text-foreground">38 Categories</div>
                  <div className="text-[10px] sm:text-[11px] text-muted-foreground mt-1">Just change the <code className="px-1 py-0.5 rounded bg-muted font-mono">data</code> value</div>
                </div>
              </div>
            </div>

            {/* Examples: same endpoint, different data → different QR type */}
            <div className="mb-4">
              <h3 className="text-sm sm:text-base font-bold text-foreground mb-3">Same Endpoint, Different QR Type</h3>
              <div className="space-y-2">
                {ONE_API_EXAMPLES.map((ex) => (
                  <div key={ex.category} className="rounded-lg border border-border/40 bg-card p-3">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                      <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-primary shrink-0 min-w-[100px]">
                        <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
                        {ex.category}
                      </span>
                      <code className="text-[9px] sm:text-[10px] font-mono text-muted-foreground break-all flex-1">{ex.sameEndpoint}</code>
                      <CopyButton text={`https://qrendless.pro${ex.sameEndpoint}`} label={ex.category} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
              <span className="font-semibold text-foreground">Why this works:</span> A QR code is just a 2D barcode that encodes arbitrary text. The QR standard doesn&apos;t care whether the text is a URL, a WiFi string, a vCard, or a UPI URI — it encodes whatever bytes you give it. So one endpoint that accepts <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">data=anything</code> covers every QR type that exists.
            </p>
          </div>
        </section>

        {/* How Big Sites Provide API — architecture pattern comparison */}
        <section id="big-sites-comparison" className="py-10 sm:py-14 bg-muted/20 scroll-mt-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                <Globe className="h-3 w-3" aria-hidden="true" />
                API Architecture
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                How Big Sites Provide APIs — 4 Patterns Compared
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Big API providers use 4 main architecture patterns. QREndlessPro uses pattern #4 (one endpoint, data param) — the simplest for a single-purpose API like QR generation.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {API_ARCHITECTURE_PATTERNS.map((p, i) => (
                <Card
                  key={p.pattern}
                  className={i === API_ARCHITECTURE_PATTERNS.length - 1 ? 'border-2 border-primary/60 bg-primary/5' : ''}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-2 mb-2">
                      <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold shrink-0 ${
                        i === API_ARCHITECTURE_PATTERNS.length - 1
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                      }`}>
                        {i + 1}
                      </span>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground leading-tight">{p.pattern}</h3>
                    </div>
                    <div className="space-y-2 text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">
                      <p><span className="font-semibold text-foreground">Examples:</span> {p.examples}</p>
                      <p><span className="font-semibold text-foreground">How:</span> {p.howItWorks}</p>
                      <p><span className="font-semibold text-foreground">Best for:</span> {p.suitable}</p>
                    </div>
                    {i === API_ARCHITECTURE_PATTERNS.length - 1 && (
                      <div className="mt-2 pt-2 border-t border-primary/20">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-primary">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Our approach
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Quick Start */}
        <section id="quickstart" className="py-10 sm:py-14 scroll-mt-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                <Zap className="h-3 w-3" aria-hidden="true" />
                Quick Start
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                Generate a QR Code in 1 Line
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                The base URL is <code className="px-1.5 py-0.5 rounded bg-muted text-foreground text-[10px] sm:text-xs font-mono">https://qrendless.pro/api/qr/</code>. Use GET with query params or POST with JSON body.
              </p>
            </div>

            {/* Language tabs */}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {(Object.keys(CODE_SAMPLES) as LangKey[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setActiveLang(lang)}
                  className={`px-3 py-1.5 text-[11px] sm:text-xs font-medium rounded-md transition-colors ${
                    activeLang === lang
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                  aria-pressed={activeLang === lang}
                >
                  {LANG_LABELS[lang]}
                </button>
              ))}
            </div>

            {/* Code block */}
            <div className="relative rounded-lg border border-border/60 bg-muted/20 overflow-hidden">
              <div className="absolute top-2 right-2 z-10">
                <CopyButton text={CODE_SAMPLES[activeLang]} label={LANG_LABELS[activeLang]} />
              </div>
              <pre className="text-[10px] sm:text-xs font-mono text-foreground p-4 overflow-x-auto leading-relaxed">
{CODE_SAMPLES[activeLang]}
              </pre>
            </div>
          </div>
        </section>

        {/* Live Try-It */}
        <section id="try" className="py-10 sm:py-14 bg-muted/20 scroll-mt-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                <Terminal className="h-3 w-3" aria-hidden="true" />
                Interactive
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                Try It Live
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Generate a QR code right here — no API key, no signup. Adjust the options and see the live preview + request URL.
              </p>
            </div>
            <TryItWidget />
          </div>
        </section>

        {/* API Reference */}
        <section className="py-10 sm:py-14 scroll-mt-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                <FileCode2 className="h-3 w-3" aria-hidden="true" />
                Reference
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                API Reference
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                All parameters work with both <code className="px-1 py-0.5 rounded bg-muted text-[10px] sm:text-xs font-mono">GET</code> (query string) and <code className="px-1 py-0.5 rounded bg-muted text-[10px] sm:text-xs font-mono">POST</code> (JSON body).
              </p>
            </div>

            <Card>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="bg-muted/40 border-b border-border/40">
                    <tr>
                      <th className="text-left font-semibold text-foreground p-3">Parameter</th>
                      <th className="text-left font-semibold text-foreground p-3">Type</th>
                      <th className="text-left font-semibold text-foreground p-3 hidden sm:table-cell">Required</th>
                      <th className="text-left font-semibold text-foreground p-3 hidden md:table-cell">Default</th>
                      <th className="text-left font-semibold text-foreground p-3">Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {API_PARAMS.map((p) => (
                      <tr key={p.name} className="border-b border-border/20 last:border-0">
                        <td className="p-3 font-mono text-primary font-semibold align-top">{p.name}</td>
                        <td className="p-3 font-mono text-muted-foreground align-top">{p.type}</td>
                        <td className="p-3 align-top hidden sm:table-cell">
                          {p.required ? (
                            <span className="text-rose-600 font-semibold text-[10px] sm:text-xs">Yes</span>
                          ) : (
                            <span className="text-muted-foreground text-[10px] sm:text-xs">No</span>
                          )}
                        </td>
                        <td className="p-3 font-mono text-foreground align-top hidden md:table-cell">{p.default}</td>
                        <td className="p-3 text-muted-foreground text-[11px] sm:text-xs leading-relaxed">{p.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Response Formats */}
        <section className="py-10 sm:py-14 bg-muted/20 scroll-mt-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                <ImageIcon className="h-3 w-3" aria-hidden="true" />
                Response Formats
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                5 Output Formats — PNG, JPG, SVG, PDF, WebP
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Pick the format that fits your use case. All formats (except WebP) are generated server-side via pure-JS encoders (qrcode + pngjs + jpeg-js + jspdf). WebP requires browser canvas — see the client-side code snippet below. PNG supports <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px] sm:text-xs">transparent=true</code> for transparent backgrounds.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <ImageIcon className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span className="font-bold text-sm text-foreground">PNG</span>
                    <Badge variant="secondary" className="text-[8px] sm:text-[9px] ml-auto">Default</Badge>
                  </div>
                  <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
                    Binary <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">image/png</code>. Lossless, universal. Use for downloads, embedding, blob URLs. Supports <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">transparent=true</code> for transparent background (alpha channel).
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <ImageIcon className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span className="font-bold text-sm text-foreground">JPG</span>
                    <Badge variant="secondary" className="text-[8px] sm:text-[9px] ml-auto">New</Badge>
                  </div>
                  <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
                    Binary <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">image/jpeg</code>. Smaller file size (quality 90). Use for colored QRs on web pages. <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">format=jpg</code> or <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">jpeg</code>. No transparency (JPG doesn&apos;t support alpha).
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <FileCode2 className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span className="font-bold text-sm text-foreground">SVG</span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
                    Text <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">image/svg+xml</code>. Vector, scalable to any size. Ideal for print, PDFs, design tools. Supports transparent background.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span className="font-bold text-sm text-foreground">PDF</span>
                    <Badge variant="secondary" className="text-[8px] sm:text-[9px] ml-auto">New</Badge>
                  </div>
                  <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
                    Binary <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">application/pdf</code>. A4 portrait with QR centered. Print-ready for business cards, flyers, posters.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-amber-300 dark:border-amber-700 bg-amber-50/50 dark:bg-amber-950/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <ImageIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    <span className="font-bold text-sm text-foreground">WebP</span>
                    <Badge variant="outline" className="text-[8px] sm:text-[9px] ml-auto text-amber-600 border-amber-400">501 → client</Badge>
                  </div>
                  <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
                    Returns <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">501</code> with a code snippet. Edge runtime has no canvas — convert PNG → WebP client-side via <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">canvas.toDataURL(&apos;image/webp&apos;)</code>. See code below.
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* WebP client-side code snippet */}
            <div className="mt-6 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50/50 dark:bg-amber-950/20 p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  <span className="font-bold text-xs sm:text-sm text-foreground">WebP — Client-Side Conversion (Browser)</span>
                </div>
                <CopyButton text={`const res = await fetch('https://qrendless.pro/api/qr/?data=hello&format=png');
const blob = await res.blob();
const img = await createImageBitmap(blob);
const canvas = document.createElement('canvas');
canvas.width = img.width;
canvas.height = img.height;
canvas.getContext('2d').drawImage(img, 0, 0);
const webpDataUrl = canvas.toDataURL('image/webp', 0.9);`} label="WebP" />
              </div>
              <pre className="text-[9px] sm:text-[10px] font-mono text-foreground p-3 bg-muted/40 border border-border/40 rounded overflow-x-auto leading-relaxed">
{`// Browser-side WebP conversion (fetch PNG → canvas → WebP)
const res = await fetch('https://qrendless.pro/api/qr/?data=hello&format=png');
const blob = await res.blob();
const img = await createImageBitmap(blob);
const canvas = document.createElement('canvas');
canvas.width = img.width;
canvas.height = img.height;
canvas.getContext('2d').drawImage(img, 0, 0);
const webpDataUrl = canvas.toDataURL('image/webp', 0.9);`}
              </pre>
              <p className="mt-2 text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">
                <span className="font-semibold text-foreground">Why 501?</span> Cloudflare Workers (edge runtime) don&apos;t have a canvas API. WebP encoding needs either a browser canvas or a WASM encoder (too heavy for a free API). The recommended pattern: fetch PNG server-side, convert to WebP in the browser. This is 100% browser-based, matching how the existing in-browser QR Generator tool already does WebP.
              </p>
            </div>
          </div>
        </section>

        {/* Use Cases by QR Type */}
        <section id="use-cases" className="py-10 sm:py-14 bg-muted/20 scroll-mt-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                <Boxes className="h-3 w-3" aria-hidden="true" />
                Use Cases
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                Generate Any QR Type via API
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                The API accepts any text or URL scheme in the <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px] sm:text-xs">data</code> parameter. Here are 8 common QR types with real-world scenarios + the exact <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px] sm:text-xs">data</code> value to pass.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {USE_CASES.map((uc) => {
                const Icon = uc.icon;
                return (
                  <Card key={uc.title}>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
                        <span className="font-bold text-sm text-foreground">{uc.title}</span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed mb-3">{uc.scenario}</p>
                      <div className="mb-2">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[9px] sm:text-[10px] font-semibold text-foreground uppercase tracking-wider">Data value</span>
                          <CopyButton text={uc.data} label={uc.title} />
                        </div>
                        <pre className="text-[9px] sm:text-[10px] font-mono bg-muted/40 border border-border/40 rounded p-2 overflow-x-auto break-all whitespace-pre-wrap">
{uc.data}
                        </pre>
                      </div>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground/80 italic leading-relaxed">💡 {uc.tip}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Tools & Permissions */}
        <section id="tools-permissions" className="py-10 sm:py-14 scroll-mt-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                <Building2 className="h-3 w-3" aria-hidden="true" />
                Tools &amp; Permissions
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                What the API Exposes (and What It Doesn&apos;t)
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                QREndlessPro has <span className="font-semibold text-foreground">7 main tools</span> in the browser. The public API exposes only <span className="font-semibold text-foreground">1 capability</span> — QR code generation. The other 6 tools are browser-only (by design, for zero-harm privacy).
              </p>
            </div>

            {/* Tool exposure matrix */}
            <div className="mb-8">
              <h3 className="text-sm sm:text-base font-bold text-foreground mb-3">Tool Exposure Matrix</h3>
              <Card>
                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm">
                    <thead className="bg-muted/40 border-b border-border/40">
                      <tr>
                        <th className="text-left font-semibold text-foreground p-3">Tool</th>
                        <th className="text-left font-semibold text-foreground p-3 hidden sm:table-cell">API Endpoint</th>
                        <th className="text-left font-semibold text-foreground p-3">Exposed?</th>
                        <th className="text-left font-semibold text-foreground p-3 hidden md:table-cell">Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {TOOL_EXPOSURE.map((t) => (
                        <tr key={t.name} className="border-b border-border/20 last:border-0">
                          <td className="p-3 font-semibold text-foreground align-top">{t.name}</td>
                          <td className="p-3 font-mono text-primary text-[10px] sm:text-xs align-top hidden sm:table-cell">{t.apiEndpoint}</td>
                          <td className="p-3 align-top">
                            {t.exposed ? (
                              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold text-[10px] sm:text-xs">
                                <CheckCircle2 className="h-3 w-3" /> Yes
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-muted-foreground font-medium text-[10px] sm:text-xs">
                                <X className="h-3 w-3" /> No
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-muted-foreground text-[10px] sm:text-xs leading-relaxed align-top hidden md:table-cell">{t.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </div>

            {/* Permissions matrix */}
            <div>
              <h3 className="text-sm sm:text-base font-bold text-foreground mb-3">Permissions Required</h3>
              <Card>
                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm">
                    <thead className="bg-muted/40 border-b border-border/40">
                      <tr>
                        <th className="text-left font-semibold text-foreground p-3">Requirement</th>
                        <th className="text-left font-semibold text-foreground p-3">Needed?</th>
                        <th className="text-left font-semibold text-foreground p-3">Note</th>
                      </tr>
                    </thead>
                    <tbody>
                      {PERMISSIONS.map((p) => (
                        <tr key={p.requirement} className="border-b border-border/20 last:border-0">
                          <td className="p-3 font-semibold text-foreground align-top">{p.requirement}</td>
                          <td className="p-3 align-top">
                            {p.needed ? (
                              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold text-[10px] sm:text-xs">
                                <Check className="h-3 w-3" /> Yes
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold text-[10px] sm:text-xs">
                                <X className="h-3 w-3" /> None
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-muted-foreground text-[10px] sm:text-xs leading-relaxed align-top">{p.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
              <p className="mt-3 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
                <span className="font-semibold text-foreground">Summary:</span> The API requires zero authentication. Just send an HTTP GET or POST request — no API key, no signup, no headers beyond <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">Content-Type</code> for POST.
              </p>
            </div>
          </div>
        </section>

        {/* Security Posture */}
        <section id="security" className="py-10 sm:py-14 bg-muted/20 scroll-mt-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-1.5">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                Security
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                Full Security Posture
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                The API is fully secure by design — no authentication surface, no data retention, edge-sandboxed runtime. Here are the 10 security properties enforced.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {SECURITY_FEATURES.map((f) => {
                const Icon = f.icon;
                return (
                  <Card key={f.title}>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-emerald-50 dark:bg-emerald-950/40 shrink-0">
                          <Icon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        </div>
                        <span className="font-bold text-xs sm:text-sm text-foreground leading-tight">{f.title}</span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{f.detail}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Rate Limits + Error Codes */}
        <section className="py-10 sm:py-14 scroll-mt-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                <Activity className="h-3 w-3" aria-hidden="true" />
                Rate Limits
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground mb-3">
                Free Tier Limits
              </h2>
              <div className="space-y-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                <p>• <span className="font-semibold text-foreground">60 requests/minute</span> per IP</p>
                <p>• Each response includes <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px] sm:text-xs">X-RateLimit-Limit</code>, <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px] sm:text-xs">X-RateLimit-Remaining</code>, <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px] sm:text-xs">X-RateLimit-Reset</code> headers</p>
                <p>• When exceeded: HTTP <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px] sm:text-xs">429</code> with <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px] sm:text-xs">Retry-After</code> header (seconds until reset)</p>
                <p>• Rate limit counter resets every 60 seconds</p>
              </div>
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                <Server className="h-3 w-3" aria-hidden="true" />
                Error Codes
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground mb-3">
                HTTP Status Codes
              </h2>
              <div className="space-y-1.5">
                {ERROR_CODES.map((e) => (
                  <div key={e.code} className="flex gap-3 text-xs">
                    <span className="font-mono font-semibold text-primary shrink-0 w-10">{e.code}</span>
                    <span className="text-muted-foreground leading-relaxed">{e.meaning}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Zero-Harm / Privacy */}
        <section className="py-10 sm:py-14 bg-muted/20 scroll-mt-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-5 sm:p-6">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <h2 className="text-base sm:text-lg font-bold text-emerald-700 dark:text-emerald-400">Zero-Harm Privacy Guarantee</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-emerald-700 dark:text-emerald-300">
                <div>✓ No API key required — no email, no signup</div>
                <div>✓ Client IP used only for rate-limiting, never stored</div>
                <div>✓ No tracking cookies, no fingerprinting</div>
                <div>✓ QR data processed and immediately discarded</div>
                <div>✓ No request logging of `data` parameter contents</div>
                <div>✓ HTTPS encrypted in transit</div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ — SEO-rich Q&A */}
        <section id="faq" className="py-10 sm:py-14 scroll-mt-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                <HelpCircle className="h-3 w-3" aria-hidden="true" />
                FAQ
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                Frequently Asked Questions
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                10 common questions about pricing, production use, rate limits, privacy, and what the API can do.
              </p>
            </div>
            <div className="space-y-3">
              {FAQ_ITEMS.map((item, i) => (
                <details
                  key={i}
                  className="group rounded-lg border border-border/40 bg-card p-4 hover:border-border/80 transition-colors"
                >
                  <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                    <span className="text-xs sm:text-sm font-semibold text-foreground leading-relaxed flex-1">
                      {item.q}
                    </span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" aria-hidden="true" />
                  </summary>
                  <p className="mt-3 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Comparison with other QR APIs */}
        <section id="comparison" className="py-10 sm:py-14 bg-muted/20 scroll-mt-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                <Boxes className="h-3 w-3" aria-hidden="true" />
                Comparison
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                How QREndlessPro Compares to Other QR APIs
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Factual feature comparison. Other QR APIs typically require API keys, have restrictive free tiers, and disable CORS for browser use.
              </p>
            </div>
            <Card>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="bg-muted/40 border-b border-border/40">
                    <tr>
                      <th className="text-left font-semibold text-foreground p-3">Feature</th>
                      <th className="text-left font-semibold text-primary p-3">QREndlessPro</th>
                      <th className="text-left font-semibold text-muted-foreground p-3 hidden sm:table-cell">Other QR APIs</th>
                    </tr>
                  </thead>
                  <tbody>
                    {API_COMPARISON.map((c) => (
                      <tr key={c.feature} className="border-b border-border/20 last:border-0">
                        <td className="p-3 font-semibold text-foreground align-top">{c.feature}</td>
                        <td className="p-3 align-top">
                          {typeof c.qrendless === 'boolean' ? (
                            c.qrendless ? (
                              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold text-[10px] sm:text-xs">
                                <CheckCircle2 className="h-3 w-3" /> Yes
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold text-[10px] sm:text-xs">
                                <X className="h-3 w-3" /> None required
                              </span>
                            )
                          ) : (
                            <span className="text-primary font-semibold text-[10px] sm:text-xs">{c.qrendless}</span>
                          )}
                        </td>
                        <td className="p-3 text-muted-foreground text-[10px] sm:text-xs leading-relaxed align-top hidden sm:table-cell">{c.others}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
            <p className="mt-3 text-[10px] sm:text-[11px] text-muted-foreground/70 italic leading-relaxed">
              Comparison is based on publicly documented features of major QR code API providers as of 2025. We do not name specific competitors to remain factual and AdSense-compliant.
            </p>
          </div>
        </section>
      </main>

      <PremiumFooter />
    </div>
  );
}
