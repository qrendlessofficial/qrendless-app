'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Copy, Check, AlertCircle } from '@/components/shared/sprite-icons';

// ─── Live API playground ─────────────────────────────────────────────────────
// Builds a real request URL against the public GET /api/qr/ endpoint (Cloudflare
// Pages Function, same origin in production). The preview <img> uses a relative
// src so it resolves wherever the site is served; the copyable URL is the full
// public endpoint documented below. Preview requests count toward the public
// 60 req/min rate limit — same as any other consumer.

const API_BASE = '/api/qr/';
const PUBLIC_BASE = 'https://qrendless.pro/api/qr/';
const SIZES = ['64', '128', '256', '512', '1024'];
const FORMATS = ['png', 'jpg', 'svg', 'pdf'] as const;
const ECC_LEVELS = ['L', 'M', 'Q', 'H'] as const;

export default function ApiTryIt() {
  const [data, setData] = useState('https://qrendless.pro');
  const [format, setFormat] = useState<string>('png');
  const [size, setSize] = useState<string>('256');
  const [ecc, setEcc] = useState<string>('M');
  const [margin, setMargin] = useState('4');
  const [transparent, setTransparent] = useState(false);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  const supportsTransparent = format === 'png' || format === 'svg';

  const query = useMemo(() => {
    const params = new URLSearchParams();
    params.set('data', data || ' ');
    params.set('format', format);
    params.set('size', size);
    params.set('ecc', ecc);
    const m = String(Math.max(0, Math.min(10, parseInt(margin, 10) || 0)));
    params.set('margin', m);
    if (transparent && supportsTransparent) params.set('transparent', 'true');
    return params.toString();
  }, [data, format, size, ecc, margin, transparent, supportsTransparent]);

  const previewSrc = `${API_BASE}?${query}`;
  const publicUrl = `${PUBLIC_BASE}?${query}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable (permissions / insecure context) — the URL is
      // selectable as plain text right below, so no further action needed.
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-6 space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 sm:items-end">
        <div className="flex-1 space-y-1.5">
          <Label htmlFor="api-try-data" className="text-xs font-medium">
            data <span className="text-muted-foreground">(required — text or URL to encode)</span>
          </Label>
          <Input
            id="api-try-data"
            value={data}
            onChange={(e) => {
              setData(e.target.value);
              setFailed(false);
            }}
            placeholder="https://example.com"
            maxLength={2000}
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        <Button onClick={handleCopy} variant="outline" className="gap-1.5 h-10 shrink-0" aria-label="Copy request URL">
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Copied' : 'Copy URL'}
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="api-try-format" className="text-xs font-medium">format</Label>
          <Select value={format} onValueChange={(v) => { setFormat(v); setFailed(false); }}>
            <SelectTrigger id="api-try-format" aria-label="Response format"><SelectValue /></SelectTrigger>
            <SelectContent>
              {FORMATS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="api-try-size" className="text-xs font-medium">size (px)</Label>
          <Select value={size} onValueChange={setSize}>
            <SelectTrigger id="api-try-size" aria-label="Image size in pixels"><SelectValue /></SelectTrigger>
            <SelectContent>
              {SIZES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="api-try-ecc" className="text-xs font-medium">ecc</Label>
          <Select value={ecc} onValueChange={setEcc}>
            <SelectTrigger id="api-try-ecc" aria-label="Error correction level"><SelectValue /></SelectTrigger>
            <SelectContent>
              {ECC_LEVELS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="api-try-margin" className="text-xs font-medium">margin (0-10)</Label>
          <Input
            id="api-try-margin"
            type="number"
            min={0}
            max={10}
            value={margin}
            onChange={(e) => { setMargin(e.target.value); setFailed(false); }}
            aria-label="Quiet zone margin in modules"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/30 px-3 py-2.5">
        <div className="space-y-0.5">
          <Label htmlFor="api-try-transparent" className="text-xs font-medium">transparent</Label>
          <p className="text-[11px] text-muted-foreground">
            {supportsTransparent
              ? 'Transparent background — PNG and SVG only.'
              : 'Not available for jpg and pdf (white background).'}
          </p>
        </div>
        <Switch
          id="api-try-transparent"
          checked={transparent && supportsTransparent}
          onCheckedChange={(v) => { setTransparent(v); setFailed(false); }}
          disabled={!supportsTransparent}
          aria-label="Transparent background"
        />
      </div>

      {/* The exact request this playground fires — developers copy it as-is. */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Request URL</p>
        <pre className="overflow-x-auto rounded-lg bg-muted/60 border border-border/60 p-3 text-[11px] sm:text-xs font-mono text-foreground whitespace-pre break-all">
          <code>{publicUrl}</code>
        </pre>
      </div>

      <div className="space-y-2">
        <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Response preview</p>
        <div className="flex justify-center rounded-lg border border-border/60 bg-muted/30 p-4 min-h-[220px] items-center">
          {/* Raw API image response — next/image adds nothing here. */}
          <img
            key={previewSrc}
            src={previewSrc}
            alt={`QR code preview for: ${data || 'empty data'}`}
            width={Number(size)}
            height={Number(size)}
            className="max-w-full h-auto rounded-md"
            onError={() => setFailed(true)}
          />
        </div>
        {failed && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Could not load the live preview here. Copy the request URL above and open it directly in your browser — it returns the QR image instantly.</span>
          </div>
        )}
        <p className="text-[11px] text-muted-foreground">
          Preview requests are real API requests and count toward the 60 requests per minute limit.
        </p>
      </div>
    </div>
  );
}
