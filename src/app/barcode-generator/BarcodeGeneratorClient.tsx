'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Download,
  Barcode,
  Loader2,
  Settings2,
  Palette,
  Copy,
  Check,
  Zap,
  Shield,
  Globe,
  Star,
  Layers,
  ArrowRight,
  ArrowLeft,
  Users,
  Package,
  ShoppingCart,
  Building2,
  Smartphone,
  MousePointerClick,
  FileDown,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';

// ─── Barcode type categories ────────────────────────────────────────────────
const BARCODE_CATEGORIES = [
  {
    label: 'Linear Codes',
    types: [
      { id: 'code128', name: 'Code 128', desc: 'Most popular — retail, shipping, logistics' },
      { id: 'code39', name: 'Code 39', desc: 'Industrial, automotive, defense' },
      { id: 'code39fullascii', name: 'Code 39 Full ASCII', desc: 'Extended Code 39' },
      { id: 'code93', name: 'Code 93', desc: 'Compact linear code' },
      { id: 'code11', name: 'Code 11', desc: 'Telecom equipment' },
      { id: 'code25interleaved', name: 'Code 2/5 Interleaved', desc: 'Warehousing, distribution' },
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
    ],
  },
  {
    label: 'GS1 DataBar',
    types: [
      { id: 'databaromni', name: 'GS1 DataBar Omni', desc: 'Retail POS scanning' },
      { id: 'databarstacked', name: 'GS1 DataBar Stacked', desc: 'Fresh produce labels' },
      { id: 'databarlimited', name: 'GS1 DataBar Limited', desc: 'Fresh meat labels' },
      { id: 'databarexpanded', name: 'GS1 DataBar Expanded', desc: 'Coupons, variable weight' },
    ],
  },
];

const ALL_TYPES = BARCODE_CATEGORIES.flatMap(c => c.types);
const TOTAL_BARCODE_TYPES = ALL_TYPES.length;

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Layers, label: `${TOTAL_BARCODE_TYPES}+ Barcode Types`, detail: 'Linear, 2D, Postal, GS1' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server processing' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'PNG + SVG Download', detail: 'Vector & raster, print-ready' },
];

const FEATURE_CARDS = [
  { icon: Zap, title: 'Instant Generation', desc: 'Barcodes appear instantly as you type. No waiting, no page reload. Pure JavaScript rendering in your browser.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'No data leaves your browser. No server uploads. No tracking. Your barcode data stays on your device.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Download, title: 'Download Free', desc: 'Export as PNG for web or SVG for print. Both formats are free with no watermark. Print-ready quality.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Offline with PWA.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: ShoppingCart, name: 'Retail Products', desc: 'Generate EAN-13, UPC-A barcodes for product packaging, shelf labels, and point-of-sale scanning.' },
  { icon: Package, name: 'Shipping & Logistics', desc: 'Create Code128, GS1-128 barcodes for shipping labels, tracking numbers, and warehouse management.' },
  { icon: Building2, name: 'Manufacturing', desc: 'Print Data Matrix codes for parts tracking, quality control, and production line identification.' },
  { icon: Smartphone, name: 'Mobile Tickets', desc: 'Generate Aztec codes for boarding passes, event tickets, and transport passes.' },
  { icon: Users, name: 'Libraries', desc: 'Create Telepen, Codabar barcodes for book tracking, member cards, and inventory management.' },
  { icon: Globe, name: 'Postal Services', desc: 'Generate Royal Mail, USPS, PostNet barcodes for mail sorting and delivery tracking.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Choose Your Type', desc: 'Select from 40+ barcode types — Code128, EAN-13, Data Matrix, PDF417, and more. Each type is optimized for its use case.' },
  { icon: Settings2, title: '2. Enter Your Data', desc: 'Type the text, number, or code you want to encode. Adjust colors, size, and scale. See your barcode update instantly.' },
  { icon: FileDown, title: '3. Download Free', desc: 'Download as PNG for web use or SVG for print. Both are free, no watermark. Ready to use immediately.' },
];

const FAQ_ITEMS = [
  { q: 'Is the barcode generator free?', a: 'Yes. No signup, no API key, no credit card. Generate unlimited barcodes in 40+ types. Free forever.' },
  { q: 'What barcode types are supported?', a: 'Code128, Code39, EAN-13, UPC-A, Data Matrix, PDF417, Aztec, GS1 DataBar, postal codes, and 40+ more. All generated in your browser.' },
  { q: 'Can I download barcodes as SVG?', a: 'Yes. Download as PNG (raster) or SVG (vector, scalable for print). Both formats are free.' },
  { q: 'Does it work offline?', a: 'The barcode generator runs 100% in your browser. If you install QREndlessPro as a PWA, it works offline after first load.' },
  { q: 'Is my data safe?', a: 'Yes. All barcode generation happens in your browser. No data is sent to any server. Your information stays private.' },
  { q: 'Can I use these barcodes commercially?', a: 'Yes. No attribution required. Use them on products, packaging, labels, tickets, or any commercial application. Free for any use.' },
];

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
  const [view, setView] = useState<'marketing' | 'tool'>('marketing');
  const [bwipReady, setBwipReady] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bwipjsRef = useRef<unknown>(null);

  useEffect(() => {
    import('bwip-js').then((mod) => {
      bwipjsRef.current = mod.default || mod;
      setBwipReady(true);
    }).catch(() => {});
  }, []);

  const currentType = ALL_TYPES.find(t => t.id === selectedType);

  // Scroll the inner scroll container (ContentPageShell uses overflow-y-auto) to top
  const scrollContainerToTop = useCallback(() => {
    requestAnimationFrame(() => {
      const scrollable = document.querySelector('[data-scroll-root] .overflow-y-auto');
      if (scrollable) (scrollable as HTMLElement).scrollTo({ top: 0, behavior: 'smooth' });
    });
  }, []);

  // Scroll the inner scroll container to a specific element (used by #types link)
  const scrollContainerToElement = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const scrollable = document.querySelector('[data-scroll-root] .overflow-y-auto');
    if (scrollable) {
      (scrollable as HTMLElement).scrollTo({ top: el.offsetTop - 56, behavior: 'smooth' });
    } else {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // Enter the dedicated generator view (feels like navigating to a new page)
  const enterTool = useCallback((typeId?: string) => {
    if (typeId) setSelectedType(typeId);
    setView('tool');
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', '#tool');
    }
    scrollContainerToTop();
  }, [scrollContainerToTop]);

  // Back to marketing overview
  const exitTool = useCallback(() => {
    setView('marketing');
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    scrollContainerToTop();
  }, [scrollContainerToTop]);

  // Sync view with URL hash (deep-link #tool + browser back/forward button)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#tool') {
      setView('tool');
    }
    const onHashChange = () => {
      setView(window.location.hash === '#tool' ? 'tool' : 'marketing');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const generateBarcode = useCallback(async () => {
    if (!bwipjsRef.current || !canvasRef.current) return;
    if (!data.trim()) { setError('Enter data to encode'); return; }
    setIsLoading(true);
    setError(null);
    try {
      const bwipjs = bwipjsRef.current as { toCanvas: (canvas: HTMLCanvasElement, opts: Record<string, unknown>) => void };
      bwipjs.toCanvas(canvasRef.current, {
        bcid: selectedType, text: data, scale, height, includetext,
        textxalign: 'center', barcolor: barColor, backgroundcolor: bgColor,
        paddingwidth: 10, paddingheight: 5,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate. Check your data format.');
    } finally {
      setIsLoading(false);
    }
  }, [selectedType, data, scale, height, includetext, barColor, bgColor]);

  // Generate when in tool view (or when bwip-js finishes loading while in tool view)
  useEffect(() => {
    if (view !== 'tool' || !bwipReady) return;
    const timer = setTimeout(generateBarcode, 200);
    return () => clearTimeout(timer);
  }, [generateBarcode, view, bwipReady]);

  const downloadPng = useCallback(() => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `barcode-${selectedType}-${Date.now()}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  }, [selectedType]);

  const downloadSvg = useCallback(async () => {
    if (!bwipjsRef.current) return;
    try {
      const bwipjs = bwipjsRef.current as { toSVG: (opts: Record<string, unknown>) => string };
      const svg = bwipjs.toSVG({
        bcid: selectedType, text: data, scale, height, includetext,
        textxalign: 'center', barcolor: barColor, backgroundcolor: bgColor,
        paddingwidth: 10, paddingheight: 5,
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

  const copyEmbedLink = useCallback(async () => {
    const link = `https://qrendless.pro/api/barcode/?data=${encodeURIComponent(data)}&code=${selectedType}&scale=${scale}&height=${height}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  }, [selectedType, data, scale, height]);

  return (
    <ContentPageShell>
      {view === 'marketing' ? (
        <>
          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 1: HERO (marketing landing)
              ═══════════════════════════════════════════════════════════════════ */}
          <ScrollFadeSection
            className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to"
          >
            <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10 lg:py-14">
              <div className="text-center max-w-3xl mx-auto">
                {/* Social proof */}
                <div className="flex justify-center mb-2 sm:mb-3">
                  <div className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-white/[0.08]" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
                    <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                      <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400" />
                      {TOTAL_BARCODE_TYPES}+ Types
                    </span>
                    <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                    <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                      <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                      Free · No Signup
                    </span>
                    <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                    <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-300/90 font-semibold">
                      <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                      No Watermark
                    </span>
                  </div>
                </div>

                {/* Headline */}
                <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">
                  Free Barcode Generator
                </h1>

                {/* Subtitle */}
                <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                  Generate Code128, EAN-13, UPC-A, Data Matrix, PDF417, Aztec, and {TOTAL_BARCODE_TYPES}+ barcode types. Download PNG or SVG. 100% browser-based, no signup, no watermark.
                </p>

                {/* CTA buttons */}
                <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                  <button
                    onClick={() => enterTool()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20"
                  >
                    <Barcode className="h-4 w-4" /> Start Generating
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </button>
                  <a
                    href="#types"
                    onClick={(e) => { e.preventDefault(); scrollContainerToElement(document.getElementById('types')); }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white/10 border-2 border-white/30 text-white hover:bg-white/20 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-all"
                  >
                    <Layers className="h-4 w-4" /> Browse Types
                  </a>
                </div>

                {/* Stats row */}
                <div className="hidden lg:grid mt-6 pt-4 border-t border-white/10 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                  <div className="flex flex-col items-center gap-0.5">
                    <span className="text-lg font-bold text-white tabular-nums">{TOTAL_BARCODE_TYPES}+</span>
                    <span className="text-[10px] text-white/60">Barcode Types</span>
                  </div>
                  <div className="flex flex-col items-center gap-0.5">
                    <span className="text-lg font-bold text-white tabular-nums">100%</span>
                    <span className="text-[10px] text-white/60">Browser-Based</span>
                  </div>
                  <div className="flex flex-col items-center gap-0.5">
                    <span className="text-lg font-bold text-white tabular-nums">2</span>
                    <span className="text-[10px] text-white/60">Formats (PNG+SVG)</span>
                  </div>
                  <div className="flex flex-col items-center gap-0.5">
                    <span className="text-lg font-bold text-white tabular-nums">$0</span>
                    <span className="text-[10px] text-white/60">Cost Forever</span>
                  </div>
                </div>
              </div>
            </div>
          </ScrollFadeSection>

          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 2: STATS BAR
              ═══════════════════════════════════════════════════════════════════ */}
          <section className="bg-background">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-4 sm:py-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
                {MARKETING_STATS.map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <div key={stat.label} className="flex items-center gap-2 sm:gap-2.5 p-2 sm:p-3 rounded-lg bg-muted/30 border border-border/20">
                      <div className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md bg-muted/60 shrink-0">
                        <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] sm:text-xs font-semibold text-foreground block leading-tight">{stat.label}</span>
                        <span className="text-[8px] sm:text-[10px] text-muted-foreground/70 block leading-tight hidden sm:block">{stat.detail}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 3: FEATURES
              ═══════════════════════════════════════════════════════════════════ */}
          <section className="bg-background scroll-mt-14">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  The Best Free Barcode Generator
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  More barcode types than most paid generators. No signup, no watermark, no limits. 100% browser-based.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {FEATURE_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                      <CardContent className="p-3 sm:p-5">
                        <div className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br ${card.color} text-white shadow-sm mb-2 sm:mb-3`}>
                          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                        </div>
                        <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{card.title}</h3>
                        <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{card.desc}</p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 4: HOW IT WORKS
              ═══════════════════════════════════════════════════════════════════ */}
          <section className="bg-muted/20 scroll-mt-14">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Create a Barcode in 3 Steps
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                {HOW_IT_WORKS.map((step, i) => {
                  const Icon = step.icon;
                  return (
                    <Card key={i} className="border-border/40">
                      <CardContent className="p-4 sm:p-5">
                        <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                        </div>
                        <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{step.title}</h3>
                        <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{step.desc}</p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 5: USE CASES
              ═══════════════════════════════════════════════════════════════════ */}
          <section className="bg-background scroll-mt-14">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Barcodes for Every Industry
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  From retail products to postal services — generate the right barcode type for your needs.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {USE_CASES.map((uc) => {
                  const Icon = uc.icon;
                  return (
                    <Card key={uc.name} className="border-border/40 hover:border-border/80 transition-all">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 shrink-0">
                            <Icon className="h-4 w-4 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-xs sm:text-sm font-bold text-foreground">{uc.name}</h3>
                            <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">{uc.desc}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 6: BARCODE TYPES (clickable → enter tool with that type)
              ═══════════════════════════════════════════════════════════════════ */}
          <section id="types" className="bg-muted/20 scroll-mt-14">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Supported Types</div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  {TOTAL_BARCODE_TYPES}+ Barcode Types
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  From retail barcodes to postal codes, industrial 2D codes to GS1 DataBar — we support more types than most paid generators. Click any type to start generating.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
                {BARCODE_CATEGORIES.map((cat) => (
                  <Card key={cat.label} className="border-border/40">
                    <CardContent className="p-3 sm:p-4">
                      <div className="text-[10px] sm:text-xs font-bold text-primary uppercase tracking-wider mb-2">{cat.label}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {cat.types.map((t) => (
                          <button
                            key={t.id}
                            onClick={() => enterTool(t.id)}
                            className="px-2 py-1 rounded-md bg-muted/40 hover:bg-primary/10 hover:text-primary text-[9px] sm:text-[10px] font-medium text-foreground transition-colors"
                          >
                            {t.name}
                          </button>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <div className="text-center mt-5 sm:mt-6">
                <button
                  onClick={() => enterTool()}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-sm"
                >
                  <Barcode className="h-4 w-4" /> Open the Generator
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </button>
              </div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 7: FAQ
              ═══════════════════════════════════════════════════════════════════ */}
          <section className="bg-background scroll-mt-14">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="max-w-3xl mx-auto">
                <div className="text-center mb-5 sm:mb-8">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                  <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                    Common Questions
                  </h2>
                </div>
                <div className="space-y-2">
                  {FAQ_ITEMS.map((item, i) => (
                    <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                      <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                        <span className="text-xs sm:text-sm font-semibold text-foreground flex-1">{item.q}</span>
                        <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                      </summary>
                      <p className="mt-2 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{item.a}</p>
                    </details>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 8: FINAL CTA
              ═══════════════════════════════════════════════════════════════════ */}
          <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
              <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">
                Ready to Generate Barcodes?
              </h2>
              <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
                Free, no signup, no watermark. {TOTAL_BARCODE_TYPES}+ barcode types. Download PNG or SVG. 100% browser-based.
              </p>
              <button
                onClick={() => enterTool()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20"
              >
                <Barcode className="h-4 w-4" /> Start Now
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </button>
              <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
                Also check out our <a href="/qr-generator/" className="text-white/80 underline underline-offset-2 hover:text-white">QR Code Generator</a> for 1,421+ QR types
              </div>
            </div>
          </section>
        </>
      ) : (
        <>
          {/* ═══════════════════════════════════════════════════════════════════
              TOOL VIEW — matches QR generator download page background layout
              Desktop: left showcase (primary gradient) + right controls (soft gradient)
              Mobile:  top showcase (primary gradient, 42vh) + bottom controls (bg-background, rounded overlap)
              ═══════════════════════════════════════════════════════════════════ */}
          <div className="h-full flex flex-col">
            {/* Top bar: back to overview + current type */}
            <div className="shrink-0 z-20 bg-background/95 backdrop-blur border-b border-border/40">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2.5 sm:py-3 flex items-center justify-between gap-3">
                <button
                  onClick={exitTool}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors active:scale-95"
                >
                  <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Back to</span> Overview
                </button>
                <div className="flex items-center gap-2 min-w-0">
                  <Badge variant="secondary" className="text-[10px] font-semibold gap-1">
                    <Barcode className="h-3 w-3" /> {currentType?.name}
                  </Badge>
                  <span className="text-[10px] text-muted-foreground hidden md:inline whitespace-nowrap">{TOTAL_BARCODE_TYPES}+ types</span>
                </div>
              </div>
            </div>

            {/* 3-part layout: preview (1st) → data+settings (2nd) → barcode list (3rd) */}
            <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
              {/* ── Part 1: Preview — primary gradient (left desktop / top mobile) ── */}
              <div className="relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to shrink-0 h-[42vh] md:h-auto md:w-[42%] xl:w-[40%] md:flex md:flex-col">
                <div className="h-full md:flex-1 flex flex-col items-center justify-center p-4 sm:p-5">
                  {/* preview canvas (always mounted so canvasRef stays valid across error→success) */}
                  <div className="relative flex flex-col items-center justify-center min-h-[120px] sm:min-h-[160px]">
                    <canvas
                      ref={canvasRef}
                      className="max-w-full rounded-md shadow-lg shadow-black/20 bg-white"
                      style={{ imageRendering: 'auto', display: error || isLoading ? 'none' : 'block' }}
                      aria-label={`${currentType?.name || 'Barcode'} preview`}
                    />
                    {isLoading && (
                      <Loader2 className="absolute h-6 w-6 animate-spin text-white/90" />
                    )}
                    {error && (
                      <div className="absolute inset-0 flex items-center justify-center p-4">
                        <div className="text-center text-xs text-white/90 max-w-xs bg-black/25 backdrop-blur-sm rounded-lg p-3 border border-white/20">
                          {error}
                        </div>
                      </div>
                    )}
                  </div>
                  {currentType && (
                    <p className="mt-3 text-center text-[10px] sm:text-xs text-white/70 font-medium">{currentType.desc}</p>
                  )}
                  {/* download buttons — styled for the gradient showcase */}
                  <div className="flex flex-wrap gap-2 mt-3 justify-center">
                    <Button size="sm" onClick={downloadPng} className="gap-1.5 bg-white text-primary hover:bg-white/90 border-0 shadow-sm">
                      <Download className="h-3.5 w-3.5" /> PNG
                    </Button>
                    <Button size="sm" variant="outline" onClick={downloadSvg} className="gap-1.5 bg-white/10 border-white/30 text-white hover:bg-white/20 hover:text-white">
                      <Download className="h-3.5 w-3.5" /> SVG
                    </Button>
                    <Button size="sm" variant="ghost" onClick={copyEmbedLink} className="gap-1.5 text-white hover:bg-white/10 hover:text-white">
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Copied!' : 'Link'}
                    </Button>
                  </div>
                </div>
              </div>

              {/* ── Part 2 + Part 3 wrapper — soft gradient, rounded overlap on mobile, flex-row on desktop ── */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain md:overflow-hidden bg-background md:bg-gradient-to-bl md:from-slate-50 md:via-white md:to-primary-gradient-to/30 dark:md:from-slate-950 dark:md:via-background dark:md:to-primary-gradient-to/10 rounded-t-[28px] sm:rounded-t-3xl md:rounded-none -mt-5 md:mt-0 relative z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.1)] md:shadow-none md:flex md:flex-row">
                {/* ── Part 2: Data input + Settings (middle desktop / 2nd mobile) ── */}
                <div className="md:flex-1 md:min-h-0 md:overflow-y-auto md:border-r md:border-border/40">
                  <div className="px-4 sm:px-5 md:px-5 xl:px-6 pt-4 md:pt-6 pb-6">
                    {/* heading */}
                    <div className="mb-4">
                      <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Generator</div>
                      <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-foreground">Create Your Barcode</h1>
                      <p className="text-[11px] sm:text-xs text-muted-foreground mt-1">Enter data, adjust settings, download free.</p>
                    </div>

                    {/* Data input */}
                    <div className="mb-4">
                      <Label htmlFor="bc-data" className="text-[10px] font-bold text-foreground flex items-center gap-1.5 mb-1.5">
                        <Settings2 className="h-3.5 w-3.5" /> Data
                      </Label>
                      <Input id="bc-data" value={data} onChange={(e) => setData(e.target.value)} placeholder="Enter data to encode..." className="text-xs font-mono" />
                      <p className="mt-1 text-[9px] text-muted-foreground/70">The text or numbers encoded into the barcode.</p>
                    </div>

                    {/* Settings */}
                    <div>
                      <h3 className="text-[10px] font-bold text-foreground mb-2 flex items-center gap-1.5">
                        <Palette className="h-3.5 w-3.5" /> Settings
                      </h3>
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label htmlFor="bc-scale" className="text-[10px] font-semibold">Scale</Label>
                            <Input id="bc-scale" type="number" min={1} max={10} value={scale} onChange={(e) => setScale(Math.min(10, Math.max(1, parseInt(e.target.value || '3', 10) || 3)))} className="mt-1 text-xs" />
                          </div>
                          <div>
                            <Label htmlFor="bc-height" className="text-[10px] font-semibold">Height</Label>
                            <Input id="bc-height" type="number" min={1} max={50} value={height} onChange={(e) => setHeight(Math.min(50, Math.max(1, parseInt(e.target.value || '10', 10) || 10)))} className="mt-1 text-xs" />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label htmlFor="bc-bar" className="text-[10px] font-semibold flex items-center gap-1"><Palette className="h-3 w-3" /> Bars</Label>
                            <div className="flex gap-1 mt-1">
                              <input id="bc-bar" type="color" value={barColor} onChange={(e) => setBarColor(e.target.value)} className="h-8 w-8 rounded border border-input cursor-pointer" />
                              <Input value={barColor} onChange={(e) => setBarColor(e.target.value)} className="text-[10px] font-mono" />
                            </div>
                          </div>
                          <div>
                            <Label htmlFor="bc-bg" className="text-[10px] font-semibold flex items-center gap-1"><Palette className="h-3 w-3" /> Bg</Label>
                            <div className="flex gap-1 mt-1">
                              <input id="bc-bg" type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-8 w-8 rounded border border-input cursor-pointer" />
                              <Input value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="text-[10px] font-mono" />
                            </div>
                          </div>
                        </div>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" checked={includetext} onChange={(e) => setIncludetext(e.target.checked)} className="h-4 w-4 rounded border-input" />
                          <span className="text-[10px] font-medium text-foreground">Show text</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── Part 3: Barcode type list (right desktop / 3rd mobile) ── */}
                <div className="md:w-[280px] xl:w-[300px] md:shrink-0 md:min-h-0 md:overflow-y-auto">
                  <div className="px-3 sm:px-4 md:px-4 pt-4 md:pt-6 pb-6">
                    <h3 className="text-[10px] sm:text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">
                      <Barcode className="h-4 w-4" /> Barcode Types
                    </h3>
                    {/* back-to-overview button (moved into barcode types section, upper area) */}
                    <button
                      onClick={exitTool}
                      className="w-full inline-flex items-center justify-center gap-1.5 mb-3 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted text-foreground text-[11px] sm:text-xs font-semibold transition-colors active:scale-95"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Back to Overview
                    </button>
                    <div className="space-y-3" style={{ scrollbarWidth: 'thin' }}>
                      {/* sticky mini-header so category labels stay visible while scrolling the list */}
                      {BARCODE_CATEGORIES.map((cat) => (
                        <div key={cat.label}>
                          <div className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider mb-1">{cat.label}</div>
                          <div className="space-y-0.5">
                            {cat.types.map((t) => (
                              <button
                                key={t.id}
                                onClick={() => setSelectedType(t.id)}
                                className={`w-full text-left p-1.5 rounded-lg border transition-all ${
                                  selectedType === t.id ? 'border-primary bg-primary/5 shadow-sm' : 'border-transparent hover:bg-accent/40'
                                }`}
                              >
                                <div className="text-[10px] sm:text-xs font-semibold text-foreground leading-tight">{t.name}</div>
                                <div className="text-[8px] sm:text-[9px] text-muted-foreground/60 leading-tight">{t.desc}</div>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Footer only on marketing overview (tool view is full-screen premium, matching QR download page) */}
      {view === 'marketing' && <PremiumFooter />}
    </ContentPageShell>
  );
}
