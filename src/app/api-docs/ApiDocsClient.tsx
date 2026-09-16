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
  Globe,
  FileCode2,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
  Server,
  KeyRound,
  Activity,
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
  { name: 'data', type: 'string', required: true, default: '—', description: 'Text or URL to encode. Max 2,048 chars (GET) or 10,000 chars (POST).' },
  { name: 'format', type: 'string', required: false, default: 'png', description: 'Output format: png | svg | json.' },
  { name: 'size', type: 'number', required: false, default: '256', description: 'Image size in pixels. Range: 64–1024.' },
  { name: 'dark', type: 'string', required: false, default: '#000000', description: 'Hex color for dark modules. Format: #RGB or #RRGGBB.' },
  { name: 'light', type: 'string', required: false, default: '#ffffff', description: 'Hex color for light background. Format: #RGB or #RRGGBB.' },
  { name: 'ecc', type: 'string', required: false, default: 'M', description: 'Error correction level: L (7%) | M (15%) | Q (25%) | H (30%).' },
  { name: 'margin', type: 'number', required: false, default: '4', description: 'Quiet zone margin in modules. Range: 0–10.' },
];

const ERROR_CODES = [
  { code: '200', meaning: 'OK — QR code generated successfully.' },
  { code: '204', meaning: 'No Content — CORS preflight (OPTIONS) succeeded.' },
  { code: '400', meaning: 'Bad Request — missing or invalid `data` parameter.' },
  { code: '413', meaning: 'Payload Too Large — data exceeds max length. Use POST for longer data.' },
  { code: '429', meaning: 'Too Many Requests — rate limit exceeded. Check Retry-After header.' },
  { code: '500', meaning: 'Internal Server Error — QR generation failed. Try again later.' },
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
                PNG, SVG, or JSON
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <ImageIcon className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span className="font-bold text-sm text-foreground">PNG</span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
                    Binary <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">image/png</code>. Use for downloading, saving to disk, or embedding via blob URL.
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
                    Text <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">image/svg+xml</code>. Vector format, scalable to any size. Ideal for print.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Code2 className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span className="font-bold text-sm text-foreground">JSON</span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
                    <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">application/json</code> with <code className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">dataUrl</code> field. Use in JS without blob handling.
                  </p>
                </CardContent>
              </Card>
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
      </main>

      <PremiumFooter />
    </div>
  );
}
