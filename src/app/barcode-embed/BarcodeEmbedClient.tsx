'use client';

import { useState, useCallback, useRef, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  ArrowLeft,
  Code2,
  Copy,
  Check,
  ExternalLink,
  Zap,
  Globe,
  Shield,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Barcode types for dropdown ──────────────────────────────────────────────
const BARCODE_TYPES = [
  { id: 'code128', name: 'Code 128' },
  { id: 'code39', name: 'Code 39' },
  { id: 'ean13', name: 'EAN-13' },
  { id: 'ean8', name: 'EAN-8' },
  { id: 'upca', name: 'UPC-A' },
  { id: 'upce', name: 'UPC-E' },
  { id: 'datamatrix', name: 'Data Matrix' },
  { id: 'pdf417', name: 'PDF417' },
  { id: 'aztec', name: 'Aztec' },
  { id: 'qrcode', name: 'QR Code' },
  { id: 'isbn', name: 'ISBN' },
  { id: 'issn', name: 'ISSN' },
];

export default function BarcodeEmbedClient() {
  const [data, setData] = useState('ABC-1234');
  const [barcodeType, setBarcodeType] = useState('code128');
  const [scale, setScale] = useState(3);
  const [height, setHeight] = useState(10);
  const [copied, setCopied] = useState(false);
  const previewRef = useRef<HTMLImageElement>(null);

  // Generate embed code + preview URL (useMemo — no cascading renders)
  const { previewUrl, embedCode } = useMemo(() => {
    const params = new URLSearchParams({
      data,
      code: barcodeType,
      scale: String(scale),
      height: String(height),
      format: 'png',
    });
    const url = `https://qrendless.pro/api/barcode/?${params.toString()}`;
    const code = `<!-- QREndlessPro Barcode Widget — Free, No Signup -->
<img src="${url}"
     alt="${barcodeType} barcode: ${data}"
     style="border: 1px solid #ddd; padding: 8px; background: white;" />
<!-- Powered by QREndlessPro — https://qrendless.pro/barcode-generator/ -->`;
    return { previewUrl: url, embedCode: code };
  }, [data, barcodeType, scale, height]);

  const copyCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(embedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* clipboard may fail */ }
  }, [embedCode]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="shrink-0 border-b border-border/40 bg-background/95 backdrop-blur-md sticky top-0 z-50">
        <div className="mx-auto max-w-4xl flex items-center gap-3 px-4 sm:px-6 h-14 sm:h-16">
          <Button variant="ghost" size="sm" asChild className="gap-1.5 text-muted-foreground hover:text-foreground shrink-0 -ml-1">
            <a href="/"><ArrowLeft className="h-4 w-4" /> Home</a>
          </Button>
          <div className="flex-1 text-center">
            <span className="text-xs sm:text-sm font-semibold text-foreground">Barcode Embed Widget</span>
          </div>
          <Badge variant="secondary" className="text-[9px] sm:text-[10px]">Free</Badge>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative bg-gradient-to-br from-slate-800 via-slate-900 to-black">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12 text-center">
            <Badge variant="secondary" className="mb-3 text-[10px] sm:text-xs bg-white/10 text-white border-white/20">
              <Code2 className="h-3 w-3 mr-1.5" aria-hidden="true" />
              Free · No Signup · Works With Any Website
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-3">
              Barcode Embed Widget
            </h1>
            <p className="text-sm text-white/70 max-w-2xl mx-auto leading-relaxed">
              Generate HTML code to add barcodes to your website. Paste one line of code — barcodes appear automatically. Free, no signup, no API key.
            </p>
          </div>
        </section>

        <section className="py-6 sm:py-10">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">

              {/* Left: Settings + Preview */}
              <div className="space-y-4">
                <Card>
                  <CardContent className="p-4 sm:p-6">
                    <h3 className="text-sm font-bold text-foreground mb-3">Settings</h3>
                    <div className="space-y-3">
                      <div>
                        <Label htmlFor="emb-data" className="text-[10px] font-semibold">Data to encode</Label>
                        <Input
                          id="emb-data"
                          value={data}
                          onChange={(e) => setData(e.target.value)}
                          placeholder="ABC-1234"
                          className="mt-1 text-xs sm:text-sm font-mono"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <Label htmlFor="emb-type" className="text-[10px] font-semibold">Barcode type</Label>
                          <select
                            id="emb-type"
                            value={barcodeType}
                            onChange={(e) => setBarcodeType(e.target.value)}
                            className="mt-1 w-full h-9 rounded-md border border-input bg-background px-2 text-xs sm:text-sm"
                          >
                            {BARCODE_TYPES.map(t => (
                              <option key={t.id} value={t.id}>{t.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <Label htmlFor="emb-scale" className="text-[10px] font-semibold">Scale</Label>
                          <Input
                            id="emb-scale"
                            type="number"
                            min={1}
                            max={20}
                            value={scale}
                            onChange={(e) => setScale(Math.min(20, Math.max(1, parseInt(e.target.value || '3', 10) || 3)))}
                            className="mt-1 text-xs sm:text-sm"
                          />
                        </div>
                        <div>
                          <Label htmlFor="emb-height" className="text-[10px] font-semibold">Height</Label>
                          <Input
                            id="emb-height"
                            type="number"
                            min={1}
                            max={50}
                            value={height}
                            onChange={(e) => setHeight(Math.min(50, Math.max(1, parseInt(e.target.value || '10', 10) || 10)))}
                            className="mt-1 text-xs sm:text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4 sm:p-6">
                    <h3 className="text-sm font-bold text-foreground mb-3">Live Preview</h3>
                    <div className="flex flex-col items-center justify-center min-h-[120px] bg-white rounded-lg border border-border/40 p-4">
                      {previewUrl && (
                        <img
                          ref={previewRef}
                          src={previewUrl}
                          alt={`${barcodeType} barcode: ${data}`}
                          className="max-w-full max-h-[150px]"
                          style={{ imageRendering: 'auto' }}
                          onError={() => {}}
                        />
                      )}
                    </div>
                    <p className="mt-2 text-[10px] text-muted-foreground text-center">
                      This is exactly what your visitors will see.
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Right: Embed code */}
              <div className="space-y-4">
                <Card>
                  <CardContent className="p-4 sm:p-6">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-bold text-foreground">Embed Code</h3>
                      <Button size="sm" onClick={copyCode} className="gap-1.5">
                        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copied ? 'Copied!' : 'Copy Code'}
                      </Button>
                    </div>
                    <pre className="text-[9px] sm:text-[10px] font-mono text-foreground p-3 bg-muted/30 border border-border/40 rounded-lg overflow-x-auto whitespace-pre-wrap break-all leading-relaxed">
{embedCode}
                    </pre>
                    <p className="mt-2 text-[10px] text-muted-foreground leading-relaxed">
                      Copy this code and paste it into your website&apos;s HTML. The barcode will appear automatically. No JavaScript needed — just an <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">&lt;img&gt;</code> tag.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4 sm:p-6">
                    <h3 className="text-sm font-bold text-foreground mb-3">Image URL Only</h3>
                    <p className="text-[10px] text-muted-foreground mb-2">
                      Or use the direct image URL in your own <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">&lt;img&gt;</code> tag:
                    </p>
                    <code className="block text-[9px] sm:text-[10px] font-mono text-foreground break-all p-2 bg-muted/30 border border-border/40 rounded">
                      {previewUrl}
                    </code>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* How it works */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Card>
                <CardContent className="p-4 text-center">
                  <Zap className="h-5 w-5 text-primary mx-auto mb-2" aria-hidden="true" />
                  <h4 className="text-xs font-bold text-foreground">1. Pick your barcode</h4>
                  <p className="text-[10px] text-muted-foreground mt-1">Choose type, enter data, adjust settings.</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <Copy className="h-5 w-5 text-primary mx-auto mb-2" aria-hidden="true" />
                  <h4 className="text-xs font-bold text-foreground">2. Copy the code</h4>
                  <p className="text-[10px] text-muted-foreground mt-1">Click copy. The HTML code is ready.</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <Globe className="h-5 w-5 text-primary mx-auto mb-2" aria-hidden="true" />
                  <h4 className="text-xs font-bold text-foreground">3. Paste on your site</h4>
                  <p className="text-[10px] text-muted-foreground mt-1">Paste into your HTML. Barcode appears.</p>
                </CardContent>
              </Card>
            </div>

            {/* Benefits */}
            <div className="mt-6">
              <h3 className="text-sm font-bold text-foreground mb-3">Why Use Our Embed Widget?</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-start gap-2">
                  <Shield className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-[11px] text-muted-foreground leading-relaxed"><span className="font-semibold text-foreground">No tracking.</span> The image is generated on-demand. No cookies, no analytics on your visitors.</p>
                </div>
                <div className="flex items-start gap-2">
                  <Zap className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-[11px] text-muted-foreground leading-relaxed"><span className="font-semibold text-foreground">Fast loading.</span> Barcodes are served from Cloudflare&apos;s global edge network. Cached for 1 week.</p>
                </div>
                <div className="flex items-start gap-2">
                  <ExternalLink className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-[11px] text-muted-foreground leading-relaxed"><span className="font-semibold text-foreground">100+ types.</span> Code128, EAN-13, UPC-A, Data Matrix, PDF417, QR codes, and many more.</p>
                </div>
                <div className="flex items-start gap-2">
                  <Shield className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-[11px] text-muted-foreground leading-relaxed"><span className="font-semibold text-foreground">Free forever.</span> No subscription, no API key, no limits on how many sites you embed on.</p>
                </div>
              </div>
            </div>

            <div className="mt-6 text-center">
              <p className="text-xs text-muted-foreground">
                Need more control? Use our <a href="/barcode-generator/" className="text-primary underline underline-offset-2">Barcode Generator</a> for full settings, or the <a href="/api-docs/" className="text-primary underline underline-offset-2">API documentation</a> for programmatic access.
              </p>
            </div>
          </div>
        </section>
      </main>

      <PremiumFooter />
    </div>
  );
}
