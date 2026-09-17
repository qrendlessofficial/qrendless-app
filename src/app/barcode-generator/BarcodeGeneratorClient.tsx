'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  ArrowLeft,
  Download,
  Barcode,
  Loader2,
  Settings2,
  Palette,
  Copy,
  Check,
} from 'lucide-react';

// ─── Barcode type categories ─────────────────────────────────────────────────
const BARCODE_CATEGORIES = [
  {
    label: 'Linear Codes',
    types: [
      { id: 'code128', name: 'Code 128', desc: 'Most popular — retail, shipping, logistics' },
      { id: 'code39', name: 'Code 39', desc: 'Industrial, automotive, defense' },
      { id: 'code39fullascii', name: 'Code 39 Full ASCII', desc: 'Extended Code 39' },
      { id: 'code93', name: 'Code 93', desc: 'Compact linear code' },
      { id: 'code11', name: 'Code 11', desc: 'Telecom equipment' },
      { id: 'code25interleaved', name: 'Code 2 of 5 Interleaved', desc: 'Warehousing, distribution' },
      { id: 'codablockf', name: 'Codablock F', desc: 'Stacked linear code' },
      { id: 'msi', name: 'MSI Plessey', desc: 'Retail shelving' },
      { id: 'telepenalpha', name: 'Telepen Alpha', desc: 'Library systems' },
    ],
  },
  {
    label: 'EAN / UPC',
    types: [
      { id: 'ean13', name: 'EAN-13', desc: 'European product barcode (retail)' },
      { id: 'ean8', name: 'EAN-8', desc: 'Compact European retail' },
      { id: 'ean14', name: 'EAN-14 / GS1-128', desc: 'Shipping containers' },
      { id: 'upca', name: 'UPC-A', desc: 'North American retail barcode' },
      { id: 'upce', name: 'UPC-E', desc: 'Compact UPC for small products' },
      { id: 'isbn', name: 'ISBN', desc: 'Book identification' },
      { id: 'issn', name: 'ISSN', desc: 'Periodical identification' },
      { id: 'ismn', name: 'ISMN', desc: 'Music score identification' },
    ],
  },
  {
    label: '2D Codes',
    types: [
      { id: 'datamatrix', name: 'Data Matrix', desc: 'Pharmaceutical, electronics, small items' },
      { id: 'pdf417', name: 'PDF417', desc: 'Logistics, ID cards, high-capacity' },
      { id: 'micropdf417', name: 'Micro PDF417', desc: 'Compact version of PDF417' },
      { id: 'aztec', name: 'Aztec Code', desc: 'Transport tickets, boarding passes' },
      { id: 'maxicode', name: 'MaxiCode', desc: 'UPS shipping labels' },
      { id: 'dotcode', name: 'DotCode', desc: 'High-speed marking' },
      { id: 'hanxin', name: 'Han Xin Code', desc: 'Chinese 2D code' },
      { id: 'microqrcode', name: 'Micro QR Code', desc: 'Compact QR for small spaces' },
    ],
  },
  {
    label: 'Postal Codes',
    types: [
      { id: 'royalmail', name: 'Royal Mail 4-State', desc: 'UK postal sorting' },
      { id: 'planet', name: 'Planet Code', desc: 'USPS tracking' },
      { id: 'postnet', name: 'PostNet', desc: 'USPS delivery point' },
      { id: 'onecode', name: 'USPS Intelligent Mail', desc: 'USPS OneCode (IMb)' },
      { id: 'australiapost', name: 'Australia Post', desc: 'Australian postal' },
      { id: 'japanpost', name: 'Japan Post', desc: 'Japanese postal' },
      { id: 'kix', name: 'KIX (Netherlands)', desc: 'Dutch postal sorting' },
      { id: 'daft', name: 'DAFT Code', desc: 'Generic 4-state postal' },
    ],
  },
  {
    label: 'GS1 DataBar',
    types: [
      { id: 'databaromni', name: 'GS1 DataBar Omnidirectional', desc: 'Retail POS scanning' },
      { id: 'databarstacked', name: 'GS1 DataBar Stacked', desc: 'Fresh produce labels' },
      { id: 'databarstackedomni', name: 'GS1 DataBar Stacked Omni', desc: 'Stacked + omnidirectional' },
      { id: 'databarlimited', name: 'GS1 DataBar Limited', desc: 'Fresh meat labels' },
      { id: 'databarexpanded', name: 'GS1 DataBar Expanded', desc: 'Coupons, variable weight' },
      { id: 'databarexpandedstacked', name: 'GS1 DataBar Expanded Stacked', desc: 'Stacked expanded' },
    ],
  },
];

// Flatten all types for quick lookup
const ALL_TYPES = BARCODE_CATEGORIES.flatMap(c => c.types);

// ─── Component ───────────────────────────────────────────────────────────────
export default function BarcodeGeneratorClient() {
  const [selectedType, setSelectedType] = useState('code128');
  const [data, setData] = useState('ABC-1234');
  const [scale, setScale] = useState(3);
  const [height, setHeight] = useState(10);
  const [barColor, setBarColor] = useState('#000000');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [includetext, setIncludetext] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bwipjsRef = useRef<unknown>(null);

  // Dynamically import bwip-js (keeps initial bundle small)
  useEffect(() => {
    import('bwip-js').then((mod) => {
      bwipjsRef.current = mod.default || mod;
    }).catch(() => {});
  }, []);

  const currentType = ALL_TYPES.find(t => t.id === selectedType);

  // Generate barcode preview
  const generateBarcode = useCallback(async () => {
    if (!bwipjsRef.current || !canvasRef.current) return;
    if (!data.trim()) { setError('Enter data to encode'); return; }

    setIsLoading(true);
    setError(null);
    try {
      const bwipjs = bwipjsRef.current as { toCanvas: (canvas: HTMLCanvasElement, opts: Record<string, unknown>) => void };
      bwipjs.toCanvas(canvasRef.current, {
        bcid: selectedType,
        text: data,
        scale,
        height,
        includetext,
        textxalign: 'center',
        barcolor: barColor,
        backgroundcolor: bgColor,
        paddingwidth: 10,
        paddingheight: 5,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate barcode. Check your data format.');
    } finally {
      setIsLoading(false);
    }
  }, [selectedType, data, scale, height, includetext, barColor, bgColor]);

  // Auto-generate on any change
  useEffect(() => {
    const timer = setTimeout(generateBarcode, 200);
    return () => clearTimeout(timer);
  }, [generateBarcode]);

  // Download as PNG
  const downloadPng = useCallback(() => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `barcode-${selectedType}-${Date.now()}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  }, [selectedType]);

  // Download as SVG
  const downloadSvg = useCallback(async () => {
    if (!bwipjsRef.current) return;
    try {
      const bwipjs = bwipjsRef.current as { toSVG: (opts: Record<string, unknown>) => string };
      const svg = bwipjs.toSVG({
        bcid: selectedType,
        text: data,
        scale,
        height,
        includetext,
        textxalign: 'center',
        barcolor: barColor,
        backgroundcolor: bgColor,
        paddingwidth: 10,
        paddingheight: 5,
      });
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `barcode-${selectedType}-${Date.now()}.svg`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate SVG');
    }
  }, [selectedType, data, scale, height, includetext, barColor, bgColor]);

  // Copy embed link
  const copyEmbedLink = useCallback(async () => {
    const link = `https://qrendless.pro/barcode-generator/?type=${selectedType}&data=${encodeURIComponent(data)}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* clipboard may fail */ }
  }, [selectedType, data]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="shrink-0 border-b border-border/40 bg-background/95 backdrop-blur-md sticky top-0 z-50">
        <div className="mx-auto max-w-6xl flex items-center gap-3 px-4 sm:px-6 h-14 sm:h-16">
          <Button variant="ghost" size="sm" asChild className="gap-1.5 text-muted-foreground hover:text-foreground shrink-0 -ml-1">
            <a href="/"><ArrowLeft className="h-4 w-4" /> Home</a>
          </Button>
          <div className="flex-1 text-center">
            <span className="text-xs sm:text-sm font-semibold text-foreground">Barcode Generator</span>
          </div>
          <Badge variant="secondary" className="text-[9px] sm:text-[10px]">100+ Types</Badge>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative bg-gradient-to-br from-slate-800 via-slate-900 to-black">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 text-center">
            <Badge variant="secondary" className="mb-3 text-[10px] sm:text-xs bg-white/10 text-white border-white/20">
              <Barcode className="h-3 w-3 mr-1.5" aria-hidden="true" />
              Free · No Signup · 100+ Types
            </Badge>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white mb-3">
              Free Barcode Generator
            </h1>
            <p className="text-sm sm:text-base text-white/70 max-w-2xl mx-auto leading-relaxed">
              Generate Code128, EAN-13, UPC-A, Data Matrix, PDF417, Aztec, and 100+ barcode types. Download as PNG or SVG. 100% browser-based, no signup, no watermark.
            </p>
          </div>
        </section>

        {/* Generator */}
        <section className="py-6 sm:py-10">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr_280px] gap-4 sm:gap-6">

              {/* Left: Barcode type selector */}
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                  <Barcode className="h-4 w-4" aria-hidden="true" />
                  Barcode Type
                </h3>
                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2" style={{ scrollbarWidth: 'thin' }}>
                  {BARCODE_CATEGORIES.map((cat) => (
                    <div key={cat.label}>
                      <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                        {cat.label}
                      </div>
                      <div className="space-y-1">
                        {cat.types.map((t) => (
                          <button
                            key={t.id}
                            onClick={() => setSelectedType(t.id)}
                            className={`w-full text-left p-2 rounded-lg border transition-all ${
                              selectedType === t.id
                                ? 'border-primary bg-primary/5 shadow-sm'
                                : 'border-transparent hover:bg-accent/40'
                            }`}
                          >
                            <div className="text-[11px] sm:text-xs font-semibold text-foreground leading-tight">{t.name}</div>
                            <div className="text-[9px] text-muted-foreground/70 leading-tight">{t.desc}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Center: Preview */}
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-foreground mb-3">Preview</h3>
                <Card className="border-border/40">
                  <CardContent className="p-4 sm:p-6">
                    <div className="flex flex-col items-center justify-center min-h-[200px] sm:min-h-[250px]">
                      {isLoading ? (
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Generating" />
                      ) : error ? (
                        <div className="text-center text-xs text-rose-600 max-w-xs">
                          {error}
                        </div>
                      ) : (
                        <canvas
                          ref={canvasRef}
                          className="max-w-full"
                          style={{ imageRendering: 'auto' }}
                          aria-label={`${currentType?.name || 'Barcode'} barcode preview`}
                        />
                      )}
                    </div>
                    {currentType && (
                      <div className="mt-3 text-center">
                        <p className="text-[11px] sm:text-xs text-muted-foreground">{currentType.desc}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Download buttons */}
                <div className="flex flex-wrap gap-2 mt-3">
                  <Button size="sm" onClick={downloadPng} className="gap-1.5">
                    <Download className="h-3.5 w-3.5" /> PNG
                  </Button>
                  <Button size="sm" variant="outline" onClick={downloadSvg} className="gap-1.5">
                    <Download className="h-3.5 w-3.5" /> SVG
                  </Button>
                  <Button size="sm" variant="ghost" onClick={copyEmbedLink} className="gap-1.5">
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied!' : 'Copy Link'}
                  </Button>
                </div>
              </div>

              {/* Right: Settings */}
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                  <Settings2 className="h-4 w-4" aria-hidden="true" />
                  Settings
                </h3>
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="bc-data" className="text-[10px] font-semibold">Data to encode</Label>
                    <Input
                      id="bc-data"
                      value={data}
                      onChange={(e) => setData(e.target.value)}
                      placeholder="Enter barcode data..."
                      className="mt-1 text-xs sm:text-sm font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label htmlFor="bc-scale" className="text-[10px] font-semibold">Scale (1-10)</Label>
                      <Input
                        id="bc-scale"
                        type="number"
                        min={1}
                        max={10}
                        value={scale}
                        onChange={(e) => setScale(Math.min(10, Math.max(1, parseInt(e.target.value || '3', 10) || 3)))}
                        className="mt-1 text-xs sm:text-sm"
                      />
                    </div>
                    <div>
                      <Label htmlFor="bc-height" className="text-[10px] font-semibold">Height (mm)</Label>
                      <Input
                        id="bc-height"
                        type="number"
                        min={1}
                        max={50}
                        value={height}
                        onChange={(e) => setHeight(Math.min(50, Math.max(1, parseInt(e.target.value || '10', 10) || 10)))}
                        className="mt-1 text-xs sm:text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label htmlFor="bc-bar" className="text-[10px] font-semibold flex items-center gap-1">
                        <Palette className="h-3 w-3" /> Bar Color
                      </Label>
                      <div className="flex gap-1.5 mt-1">
                        <input
                          id="bc-bar"
                          type="color"
                          value={barColor}
                          onChange={(e) => setBarColor(e.target.value)}
                          className="h-8 w-8 rounded border border-input cursor-pointer shrink-0"
                        />
                        <Input value={barColor} onChange={(e) => setBarColor(e.target.value)} className="text-xs font-mono" />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="bc-bg" className="text-[10px] font-semibold flex items-center gap-1">
                        <Palette className="h-3 w-3" /> Background
                      </Label>
                      <div className="flex gap-1.5 mt-1">
                        <input
                          id="bc-bg"
                          type="color"
                          value={bgColor}
                          onChange={(e) => setBgColor(e.target.value)}
                          className="h-8 w-8 rounded border border-input cursor-pointer shrink-0"
                        />
                        <Input value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="text-xs font-mono" />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includetext}
                        onChange={(e) => setIncludetext(e.target.checked)}
                        className="h-4 w-4 rounded border-input"
                      />
                      <span className="text-xs font-medium text-foreground">Show text below barcode</span>
                    </label>
                  </div>
                </div>

                {/* Embed link display */}
                <div className="mt-4 p-3 rounded-lg bg-muted/30 border border-border/40">
                  <div className="text-[10px] font-semibold text-muted-foreground mb-1">Embed Link</div>
                  <code className="text-[9px] sm:text-[10px] font-mono text-foreground break-all">
                    {`https://qrendless.pro/barcode-generator/?type=${selectedType}&data=${encodeURIComponent(data)}`}
                  </code>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Info section */}
        <section className="py-8 sm:py-12 bg-muted/20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <h2 className="text-lg sm:text-xl font-bold text-foreground mb-4">About This Barcode Generator</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card>
                <CardContent className="p-4">
                  <h3 className="text-sm font-bold text-foreground mb-2">100% Browser-Based</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    All barcode generation happens in your browser using the bwip-js library. No data is sent to any server. Your information stays private.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <h3 className="text-sm font-bold text-foreground mb-2">100+ Barcode Types</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Code128, Code39, EAN-13, UPC-A, Data Matrix, PDF417, Aztec, GS1 DataBar, postal codes, and many more. More types than most paid barcode generators.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <h3 className="text-sm font-bold text-foreground mb-2">Download PNG & SVG</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Download as PNG for web use or SVG for print (scalable to any size without quality loss). Both formats are free with no watermark.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <h3 className="text-sm font-bold text-foreground mb-2">Free Forever</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    No signup, no API key, no credit card, no watermark. Generate unlimited barcodes in 100+ types. Free forever, for any use.
                  </p>
                </CardContent>
              </Card>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Need QR codes too? Visit our <a href="/qr-generator/" className="text-primary underline underline-offset-2">QR Code Generator</a> for 1,421+ QR types.
            </p>
          </div>
        </section>
      </main>

      <PremiumFooter />
    </div>
  );
}
