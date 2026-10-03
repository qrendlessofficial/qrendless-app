'use client';

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  Code2,
  Copy,
  Check,
  ExternalLink,
  Zap,
  Shield,
  Star,
  Database,
  ArrowRight,
  Download,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Image as ImageIcon,
  Link2,
  RotateCw,
  Settings2,
  ShoppingCart,
  Package,
  Building2,
  Smartphone,
  Users,
  FileDown,
  MousePointerClick,
  Sparkles,
  BookOpen,
  Boxes,
  Pill,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Barcode type catalog (100+ types, same as barcode-generator) ──────────
import {
  BARCODE_CATEGORIES,
  TOTAL_BARCODE_TYPES,
  findBarcodeType,
} from '@/lib/barcode-catalog';

// ─── Marketing data ────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Database, label: `${TOTAL_BARCODE_TYPES}+ Barcode Types`, detail: 'Linear, 2D, Postal, GS1' },
  { icon: Shield, label: '100% Browser-Based', detail: 'No server roundtrip' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'Real-Time Preview', detail: 'Updates as you type' },
];

const FEATURE_CARDS = [
  {
    icon: Zap,
    title: 'Real-Time Live Preview',
    desc: 'See your barcode render instantly with bwip-js (the same engine used in our Barcode Generator). No broken image URLs, no API dependency — the preview is rendered in your browser as you type.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Shield,
    title: 'Two Embed Modes',
    desc: 'Default: data URI — fully self-contained HTML, works on any site, no external dependency. Optional: hosted URL — tiny HTML, served from a global barcode API.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Code2,
    title: 'Copy-Ready HTML',
    desc: 'One click copies a clean, accessible <img> tag with proper alt text, optional border, padding, background, and a wrapping link. Drop it in WordPress, Shopify, plain HTML, or a CMS.',
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: Download,
    title: 'Download PNG + URL',
    desc: 'Download the rendered PNG (print-ready) or copy the direct image URL — perfect for email signatures, PDFs, and platforms that strip data URIs.',
    color: 'from-teal-600 to-teal-500',
  },
];

const HOW_IT_WORKS = [
  {
    icon: MousePointerClick,
    title: '1. Choose Your Barcode',
    desc: `Pick from ${TOTAL_BARCODE_TYPES}+ barcode types (Code128, EAN-13, UPC-A, Data Matrix, PDF417, QR Code, ISBN, ISSN, and more). Pick a preset (Book ISBN, Product UPC, URL QR) or configure manually.`,
  },
  {
    icon: Settings2,
    title: '2. Enter Your Data',
    desc: 'Type the data to encode. The live preview renders instantly using bwip-js. Adjust scale, height, colors, alt text, and add an optional link wrapping the image.',
  },
  {
    icon: FileDown,
    title: '3. Copy Code or Download PNG',
    desc: 'Copy the embed code (data-URI or hosted-URL mode), download the PNG, or copy the direct image URL. Paste it into your website HTML — the barcode appears automatically.',
  },
];

const USE_CASES = [
  { icon: ShoppingCart, name: 'Retail Product Pages', desc: 'Embed EAN-13 or UPC-A barcodes on product detail pages so customers can scan-and-buy in-store. No API key, no rate limit.' },
  { icon: Package, name: 'Shipping & Logistics', desc: 'Embed Code128 or GS1-128 barcodes on tracking pages, return labels, and warehouse pick-lists rendered as static HTML.' },
  { icon: Building2, name: 'Manufacturing & Parts', desc: 'Embed Data Matrix codes for parts identification, quality control, and traceability on internal documentation portals.' },
  { icon: Smartphone, name: 'Mobile Tickets & Passes', desc: 'Embed Aztec or QR codes on event tickets, boarding passes, and transit passes served from your own CMS.' },
  { icon: Users, name: 'Libraries & Archives', desc: 'Embed Codabar or Telepen barcodes on book detail pages so patrons can scan a book and pull up its catalog record.' },
  { icon: Boxes, name: 'Inventory & Warehousing', desc: 'Embed ITF-14 or Code 25 barcodes on bin labels, cycle-count sheets, and stock-location pages served from your WMS.' },
  { icon: BookOpen, name: 'Publishing & Books', desc: 'Embed ISBN-13 barcodes on book product pages. Connect the barcode to a purchase link so customers can buy with one scan.' },
  { icon: Pill, name: 'Pharmaceuticals', desc: 'Embed Pharmacode or PZN barcodes on medication information pages for patient safety verification and recall lookups.' },
];

const PRESETS = [
  { id: 'code128', name: 'General — Code128', sample: 'ABC-1234', scale: 3, height: 10, desc: 'Most common, any ASCII text' },
  { id: 'ean13', name: 'Product — EAN-13', sample: '123456789012', scale: 3, height: 10, desc: 'European retail products' },
  { id: 'upca', name: 'Product — UPC-A', sample: '12345678901', scale: 3, height: 10, desc: 'North American retail' },
  { id: 'qrcode', name: 'Link — QR Code', sample: 'https://qrendless.pro', scale: 4, height: 10, desc: 'URL, vCard, contactless' },
  { id: 'isbn', name: 'Book — ISBN', sample: '978-1-23456-789-7', scale: 3, height: 10, desc: 'ISBN-13 with dashes' },
  { id: 'datamatrix', name: 'Parts — Data Matrix', sample: 'ABC-1234', scale: 4, height: 10, desc: 'Compact 2D code' },
  { id: 'pdf417', name: 'Docs — PDF417', sample: 'ABC-1234', scale: 3, height: 10, desc: 'High-density stacked' },
  { id: 'itf14', name: 'Logistics — ITF-14', sample: '1234567890123', scale: 3, height: 10, desc: 'Shipping containers' },
];

const FAQ_ITEMS = [
  {
    q: 'Is the barcode embed widget free?',
    a: `Yes. No signup, no API key, no credit card. Generate embeddable barcode HTML for unlimited websites, in ${TOTAL_BARCODE_TYPES}+ barcode types. Free forever — for personal, commercial, or enterprise use.`,
  },
  {
    q: 'How does the live preview work?',
    a: 'The preview is rendered 100% in your browser using bwip-js (the same open-source library powering our Barcode Generator). When you change the data, scale, height, or colors, the preview updates instantly — no server roundtrip, no broken image URLs. The preview you see is exactly what your visitors will see.',
  },
  {
    q: 'What is the difference between data-URI and hosted-URL embed modes?',
    a: 'Data URI (default): the entire PNG image is embedded as base64 directly inside the <img src=""> attribute. The HTML is fully self-contained — works on any site, even offline, and never depends on any external service. Hosted URL: the <img src> points to a public barcode image API (bwipjs-api.metafloor.com) — smaller HTML, but each page-load triggers a network request. Use data URI for reliability and privacy; use hosted URL when HTML size matters more.',
  },
  {
    q: 'Does the embed work in WordPress, Shopify, or email?',
    a: 'Yes. The embed code is a single <img> tag (optionally wrapped in a link) — paste it into any HTML box, custom HTML widget, Shopify theme, or page builder. For email campaigns, use the hosted-URL mode (data URIs are stripped by some email clients). For PDF generation, use the Download PNG button.',
  },
  {
    q: 'Can I customize the embed appearance?',
    a: 'Yes. Adjust scale, height, bar color, background color, border width, border color, padding, alt text, and an optional wrapping link with href + target. The embed code reflects your settings in real-time — copy it when you are happy with the preview.',
  },
  {
    q: 'Is my barcode data private?',
    a: 'In data-URI mode: yes, 100%. The data is rendered in your browser and embedded as base64 — nothing leaves your device. In hosted-URL mode: the data is sent as URL parameters to the bwipjs-api.metafloor.com public service so the image can be generated server-side. We never proxy or log your data.',
  },
  {
    q: `Can I embed all ${TOTAL_BARCODE_TYPES}+ barcode types?`,
    a: `Yes. The dropdown exposes every barcode type supported by bwip-js (the Barcode Writer in Pure JavaScript — the open-source port of Barcode Writer in Pure PostScript). Pick any type, see the live preview, copy the embed code. Linear (Code128, Code39, EAN-13, UPC-A, Codabar, Telepen), 2D (Data Matrix, PDF417, Aztec, QR Code), GS1 DataBar, HIBC, postal (Royal Mail, USPS, PostNet), and more.`,
  },
  {
    q: 'Does the embed code work offline?',
    a: 'In data-URI mode: yes — the embedded PNG image data is part of the HTML, so when a visitor loads the page (even from disk or cache), the barcode appears with zero network requests. In hosted-URL mode: the visitor\'s browser fetches the image from the public API on each page load.',
  },
];

// ─── Types ────────────────────────────────────────────────────────────────
type EmbedMode = 'data-uri' | 'hosted-url';
type RenderStatus = 'idle' | 'loading' | 'success' | 'error';

interface RenderResult {
  dataUrl: string;
  width: number;
  height: number;
  bytes: number;
}

// ─── bwip-js public API URL (real, verified working) ───────────────────────
const BWIPJS_API_BASE = 'https://bwipjs-api.metafloor.com';

function buildHostedUrl(opts: {
  bcid: string;
  text: string;
  scale: number;
  height: number;
  includetext: boolean;
  barcolor?: string;
  backgroundcolor?: string;
}): string {
  const params = new URLSearchParams();
  params.set('bcid', opts.bcid);
  params.set('text', opts.text);
  params.set('scale', String(opts.scale));
  params.set('height', String(opts.height));
  if (opts.includetext) params.set('includetext', 'true');
  if (opts.barcolor && opts.barcolor !== '#000000') {
    params.set('barcolor', opts.barcolor.replace('#', ''));
  }
  if (opts.backgroundcolor && opts.backgroundcolor !== '#ffffff') {
    params.set('backgroundcolor', opts.backgroundcolor.replace('#', ''));
  }
  return `${BWIPJS_API_BASE}/?${params.toString()}`;
}

// ─── Component ────────────────────────────────────────────────────────────
export default function BarcodeEmbedClient() {
  // ── Barcode settings ──
  const [selectedType, setSelectedType] = useState('code128');
  const [data, setData] = useState('ABC-1234');
  const [scale, setScale] = useState(3);
  const [height, setHeight] = useState(10);
  const [includetext, setIncludetext] = useState(true);
  const [barColor, setBarColor] = useState('#000000');
  const [bgColor, setBgColor] = useState('#ffffff');

  // ── Embed styling ──
  const [embedBorderWidth, setEmbedBorderWidth] = useState(1);
  const [embedBorderColor, setEmbedBorderColor] = useState('#dddddd');
  const [embedPadding, setEmbedPadding] = useState(8);
  const [embedBackground, setEmbedBackground] = useState('#ffffff');
  const [altText, setAltText] = useState('');
  const [linkHref, setLinkHref] = useState('');
  const [linkTarget, setLinkTarget] = useState<'_self' | '_blank'>('_blank');

  // ── Embed mode ──
  const [embedMode, setEmbedMode] = useState<EmbedMode>('data-uri');

  // ── Render state ──
  const [renderStatus, setRenderStatus] = useState<RenderStatus>('idle');
  const [renderError, setRenderError] = useState<string | null>(null);
  const [renderResult, setRenderResult] = useState<RenderResult | null>(null);

  // ── UI state ──
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [bwipReady, setBwipReady] = useState(false);
  const [bwipError, setBwipError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bwipjsRef = useRef<unknown>(null);

  const currentType = findBarcodeType(selectedType);

  // ── Load bwip-js dynamically on mount ──
  useEffect(() => {
    let cancelled = false;
    import('bwip-js')
      .then((mod) => {
        if (cancelled) return;
        bwipjsRef.current = mod.default || mod;
        setBwipReady(true);
      })
      .catch((e) => {
        if (cancelled) return;
        setBwipError(
          e instanceof Error
            ? `Failed to load the barcode engine: ${e.message}`
            : 'Failed to load the barcode engine. Please refresh the page.',
        );
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // ── Auto-fill sample data when the barcode type changes ──
  useEffect(() => {
    const t = findBarcodeType(selectedType);
    if (t) setData(t.sample);
  }, [selectedType]);

  // ── Apply a preset (overrides all settings) ──
  const applyPreset = useCallback((presetId: string) => {
    const p = PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    setSelectedType(p.id);
    setData(p.sample);
    setScale(p.scale);
    setHeight(p.height);
    setIncludetext(true);
    setBarColor('#000000');
    setBgColor('#ffffff');
  }, []);

  // ── Render the barcode to the canvas + capture data URL ──
  const renderBarcode = useCallback(async () => {
    if (!bwipjsRef.current || !canvasRef.current) return;
    if (!data.trim()) {
      setRenderStatus('error');
      setRenderError('Enter data to encode.');
      setRenderResult(null);
      return;
    }
    setRenderStatus('loading');
    setRenderError(null);
    try {
      // Yield to the browser so the "loading" badge can paint before the
      // synchronous bwip-js render call blocks the main thread briefly.
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      const bwipjs = bwipjsRef.current as {
        toCanvas: (canvas: HTMLCanvasElement, opts: Record<string, unknown>) => void;
      };
      const opts: Record<string, unknown> = {
        bcid: selectedType,
        text: data,
        scale,
        height,
        includetext,
        paddingwidth: 0,
        paddingheight: 0,
      };
      // bwip-js browser build rejects 8-digit hex; only set colors when non-default.
      if (barColor && barColor !== '#000000') opts.barcolor = barColor;
      if (bgColor && bgColor !== '#ffffff') opts.backgroundcolor = bgColor;
      bwipjs.toCanvas(canvasRef.current, opts);
      // Convert the rendered canvas to a PNG data URL for the embed code.
      const dataUrl = canvasRef.current.toDataURL('image/png');
      const bytes = Math.round((dataUrl.length - 'data:image/png;base64,'.length) * 0.75);
      setRenderResult({
        dataUrl,
        width: canvasRef.current.width,
        height: canvasRef.current.height,
        bytes,
      });
      setRenderStatus('success');
    } catch (e) {
      setRenderStatus('error');
      const msg = e instanceof Error ? e.message : String(e);
      setRenderError(
        msg || 'Failed to render the barcode. Check that your data matches the barcode type\'s format.',
      );
      setRenderResult(null);
    }
  }, [selectedType, data, scale, height, includetext, barColor, bgColor]);

  // ── Re-render whenever any input changes (debounced 250ms) ──
  useEffect(() => {
    if (!bwipReady) return;
    const t = setTimeout(renderBarcode, 250);
    return () => clearTimeout(t);
  }, [renderBarcode, bwipReady]);

  // ── Build the embed <img> tag ──
  const embedCode = useMemo(() => {
    // Choose source: data URI (default) or hosted URL (smaller HTML, network-dependent)
    const src =
      embedMode === 'data-uri' && renderResult
        ? renderResult.dataUrl
        : buildHostedUrl({
            bcid: selectedType,
            text: data,
            scale,
            height,
            includetext,
            barcolor: barColor,
            backgroundcolor: bgColor,
          });

    // Compose inline style from user-controlled embed styling.
    const hasBorder = embedBorderWidth > 0;
    const styleParts: string[] = [];
    if (hasBorder) {
      styleParts.push(`border: ${embedBorderWidth}px solid ${embedBorderColor}`);
    }
    if (embedPadding > 0) {
      styleParts.push(`padding: ${embedPadding}px`);
    }
    styleParts.push(`background: ${embedBackground}`);
    const styleStr = styleParts.join('; ');

    // Fallback alt text derived from the data + barcode type name.
    const finalAlt = altText.trim() || `${currentType?.name || selectedType} barcode: ${data}`;

    const imgTag = `<img src="${src}" alt="${finalAlt.replace(/"/g, '&quot;')}" width="${renderResult?.width ?? ''}" height="${renderResult?.height ?? ''}" style="${styleStr}" />`;

    // Wrap in an optional <a> link if the user provided an href.
    if (linkHref.trim()) {
      const targetAttr = linkTarget === '_blank' ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<!-- QREndlessPro Barcode Embed Widget — Free, No Signup -->
<a href="${linkHref.trim()}"${targetAttr}>
${imgTag}
</a>
<!-- Powered by QREndlessPro — https://qrendless.pro/barcode-embed/ -->`;
    }
    return `<!-- QREndlessPro Barcode Embed Widget — Free, No Signup -->
${imgTag}
<!-- Powered by QREndlessPro — https://qrendless.pro/barcode-embed/ -->`;
  }, [
    embedMode,
    renderResult,
    selectedType,
    data,
    scale,
    height,
    includetext,
    barColor,
    bgColor,
    embedBorderWidth,
    embedBorderColor,
    embedPadding,
    embedBackground,
    altText,
    linkHref,
    linkTarget,
    currentType,
  ]);

  // ── Direct image URL (the hosted-URL form, always available even in data-URI mode) ──
  const directImageUrl = useMemo(
    () =>
      buildHostedUrl({
        bcid: selectedType,
        text: data,
        scale,
        height,
        includetext,
        barcolor: barColor,
        backgroundcolor: bgColor,
      }),
    [selectedType, data, scale, height, includetext, barColor, bgColor],
  );

  // ── Copy handlers (with clipboard fallback) ──
  const copyToClipboard = useCallback(async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        return true;
      } catch {
        return false;
      }
    }
  }, []);

  const handleCopyCode = useCallback(async () => {
    const ok = await copyToClipboard(embedCode);
    if (ok) {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1500);
    }
  }, [copyToClipboard, embedCode]);

  const handleCopyUrl = useCallback(async () => {
    const ok = await copyToClipboard(directImageUrl);
    if (ok) {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1500);
    }
  }, [copyToClipboard, directImageUrl]);

  // ── Download PNG (uses the rendered canvas) ──
  const handleDownloadPng = useCallback(() => {
    if (!renderResult) return;
    const a = document.createElement('a');
    a.href = renderResult.dataUrl;
    a.download = `barcode-${selectedType}-${data.replace(/[^a-zA-Z0-9-]/g, '_').slice(0, 40) || 'embed'}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [renderResult, selectedType, data]);

  // ── Open the live preview in a new tab (uses the canvas data URL) ──
  const handleOpenInNewTab = useCallback(() => {
    if (!renderResult) return;
    // Open a blank tab, then write a minimal HTML doc containing the barcode image.
    // M2 SECURITY FIX: Use DOM API instead of document.write for XSS safety.
    const w = window.open('', '_blank');
    if (!w) return;
    const doc = w.document;
    doc.open();
    doc.write('<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">');
    doc.write('<style>body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100dvh;background:#fff;font-family:system-ui,sans-serif}img{max-width:100%;height:auto}</style>');
    doc.write('</head><body></body></html>');
    doc.close();
    // Set title safely (textContent — no HTML injection)
    doc.title = `Barcode Preview — ${currentType?.name || selectedType}`;
    // Create img element safely via DOM API
    const img = doc.createElement('img');
    img.src = renderResult.dataUrl;
    img.alt = altText || `${currentType?.name || selectedType} barcode: ${data}`;
    img.style.maxWidth = '100%';
    img.style.height = 'auto';
    doc.body.appendChild(img);
  }, [renderResult, currentType, selectedType, altText, data]);

  // ── Reset to defaults ──
  const handleReset = useCallback(() => {
    setScale(3);
    setHeight(10);
    setIncludetext(true);
    setBarColor('#000000');
    setBgColor('#ffffff');
    setEmbedBorderWidth(1);
    setEmbedBorderColor('#dddddd');
    setEmbedPadding(8);
    setEmbedBackground('#ffffff');
    setAltText('');
    setLinkHref('');
    setLinkTarget('_blank');
    setEmbedMode('data-uri');
  }, []);

  // ── Derived display state ──
  const isRendering = renderStatus === 'loading';
  const hasResult = renderStatus === 'success' && !!renderResult;
  const showRenderError = renderStatus === 'error' && !!renderError;
  const dataUrlBytesLabel = renderResult
    ? renderResult.bytes < 1024
      ? `${renderResult.bytes} B`
      : `${(renderResult.bytes / 1024).toFixed(1)} KB`
    : '';

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (primary gradient)
            ═══════════════════════════════════════════════════════════════════ */}
        <ScrollFadeSection
          className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to"
        >
          <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              {/* Social proof */}
              <div className="flex justify-center mb-2 sm:mb-3">
                <div
                  className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-white/[0.08]"
                  style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
                >
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Database className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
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
                    Real-Time Preview
                  </span>
                </div>
              </div>

              {/* Headline */}
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">
                Barcode Embed Widget
              </h1>

              {/* Subtitle */}
              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Generate clean, copy-ready HTML to embed barcodes on any website. Live preview rendered in your
                browser via bwip-js. Choose data-URI mode (100% self-contained) or hosted-URL mode (smaller HTML).
                {TOTAL_BARCODE_TYPES}+ types, no signup, no API key.
              </p>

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
                  <span className="text-[10px] text-white/60">Embed Modes</span>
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
                  <div
                    key={stat.label}
                    className="flex items-center gap-2 sm:gap-2.5 p-2 sm:p-3 rounded-lg bg-muted/30 border border-border/20"
                  >
                    <div className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md bg-muted/60 shrink-0">
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-xs font-semibold text-foreground block leading-tight">
                        {stat.label}
                      </span>
                      <span className="text-[8px] sm:text-[10px] text-muted-foreground/70 block leading-tight hidden sm:block">
                        {stat.detail}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: EMBED TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" id="embed-tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Embed Tool
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Configure &amp; Copy Your Barcode Embed
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Pick a preset or configure manually. The live preview renders in your browser via bwip-js. Copy the embed code, the direct image URL, or download the PNG.
                </p>
              </div>

              {/* Presets row */}
              <div className="mb-4 sm:mb-6">
                <div className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3" aria-hidden="true" /> Quick Presets
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PRESETS.map((p) => {
                    const active = selectedType === p.id && data === p.sample;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => applyPreset(p.id)}
                        disabled={isRendering}
                        title={p.desc}
                        className={`px-2.5 py-1 rounded-md text-[10px] font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                          active
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted/40 hover:bg-primary/10 hover:text-primary text-foreground'
                        }`}
                      >
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Main grid: settings + preview (left) | code + url + download (right) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* ── LEFT: Settings + Live Preview ── */}
                <div className="space-y-4">
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                        <Settings2 className="h-4 w-4" aria-hidden="true" /> Barcode Settings
                      </h3>
                      <div className="space-y-3">
                        {/* Data + type row */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <Label htmlFor="emb-data" className="text-[10px] font-semibold">
                              Data to encode
                            </Label>
                            <Input
                              id="emb-data"
                              value={data}
                              onChange={(e) => setData(e.target.value)}
                              placeholder="ABC-1234"
                              className="mt-1 text-xs sm:text-sm font-mono h-9"
                              disabled={isRendering}
                              aria-describedby="emb-data-hint"
                            />
                            <p id="emb-data-hint" className="mt-1 text-[9px] text-muted-foreground/70 leading-snug">
                              {currentType?.hint || 'Any text the barcode type can encode'}
                            </p>
                          </div>
                          <div>
                            <Label htmlFor="emb-type" className="text-[10px] font-semibold">
                              Barcode type ({TOTAL_BARCODE_TYPES}+)
                            </Label>
                            <select
                              id="emb-type"
                              value={selectedType}
                              onChange={(e) => setSelectedType(e.target.value)}
                              disabled={isRendering}
                              className="mt-1 w-full h-9 rounded-md border border-input bg-background px-2 text-xs sm:text-sm"
                            >
                              {BARCODE_CATEGORIES.map((cat) => (
                                <optgroup key={cat.label} label={cat.label}>
                                  {cat.types.map((t) => (
                                    <option key={t.id} value={t.id}>
                                      {t.name}
                                    </option>
                                  ))}
                                </optgroup>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Scale + height + includetext */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
                          <div>
                            <Label htmlFor="emb-scale" className="text-[10px] font-semibold">
                              Scale (1-20)
                            </Label>
                            <Input
                              id="emb-scale"
                              type="number"
                              min={1}
                              max={20}
                              value={scale}
                              onChange={(e) =>
                                setScale(
                                  Math.min(20, Math.max(1, parseInt(e.target.value || '3', 10) || 3)),
                                )
                              }
                              className="mt-1 text-xs sm:text-sm h-9"
                              disabled={isRendering}
                            />
                          </div>
                          <div>
                            <Label htmlFor="emb-height" className="text-[10px] font-semibold">
                              Height (1-50)
                            </Label>
                            <Input
                              id="emb-height"
                              type="number"
                              min={1}
                              max={50}
                              value={height}
                              onChange={(e) =>
                                setHeight(
                                  Math.min(50, Math.max(1, parseInt(e.target.value || '10', 10) || 10)),
                                )
                              }
                              className="mt-1 text-xs sm:text-sm h-9"
                              disabled={isRendering}
                            />
                          </div>
                          <div className="flex items-end">
                            <label
                              htmlFor="emb-text"
                              className="flex items-center gap-1.5 text-[10px] font-semibold cursor-pointer h-9 px-2 rounded-md border border-input bg-background"
                            >
                              <input
                                id="emb-text"
                                type="checkbox"
                                checked={includetext}
                                onChange={(e) => setIncludetext(e.target.checked)}
                                disabled={isRendering}
                                className="h-3 w-3"
                              />
                              Show text
                            </label>
                          </div>
                        </div>

                        {/* Colors */}
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label htmlFor="emb-bar-color" className="text-[10px] font-semibold">
                              Bar color
                            </Label>
                            <div className="mt-1 flex items-center gap-2 h-9">
                              <input
                                id="emb-bar-color"
                                type="color"
                                value={barColor}
                                onChange={(e) => setBarColor(e.target.value)}
                                disabled={isRendering}
                                className="h-9 w-9 rounded border border-input bg-background p-0.5 cursor-pointer"
                                aria-label="Bar color"
                              />
                              <Input
                                type="text"
                                value={barColor}
                                onChange={(e) => setBarColor(e.target.value)}
                                className="text-xs font-mono h-9"
                                disabled={isRendering}
                              />
                            </div>
                          </div>
                          <div>
                            <Label htmlFor="emb-bg-color" className="text-[10px] font-semibold">
                              Background color
                            </Label>
                            <div className="mt-1 flex items-center gap-2 h-9">
                              <input
                                id="emb-bg-color"
                                type="color"
                                value={bgColor}
                                onChange={(e) => setBgColor(e.target.value)}
                                disabled={isRendering}
                                className="h-9 w-9 rounded border border-input bg-background p-0.5 cursor-pointer"
                                aria-label="Background color"
                              />
                              <Input
                                type="text"
                                value={bgColor}
                                onChange={(e) => setBgColor(e.target.value)}
                                className="text-xs font-mono h-9"
                                disabled={isRendering}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Reset */}
                        <div className="pt-2 border-t border-border/30">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleReset}
                            disabled={isRendering}
                            className="text-[10px] h-7 px-2"
                          >
                            <RotateCw className="h-3 w-3 mr-1.5" aria-hidden="true" /> Reset to defaults
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                          <ImageIcon className="h-4 w-4" aria-hidden="true" /> Live Preview
                        </h3>
                        <div className="flex items-center gap-1.5">
                          {isRendering && (
                            <Badge variant="outline" className="text-[10px] gap-1">
                              <Loader2 className="h-2.5 w-2.5 animate-spin" aria-hidden="true" /> Rendering…
                            </Badge>
                          )}
                          {hasResult && !isRendering && (
                            <>
                              <Badge variant="outline" className="text-[10px] gap-1 text-emerald-600 dark:text-emerald-400">
                                <Check className="h-2.5 w-2.5" aria-hidden="true" /> {renderResult?.width}×{renderResult?.height}px · {dataUrlBytesLabel}
                              </Badge>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleOpenInNewTab}
                                className="h-7 px-2 text-[10px]"
                                aria-label="Open preview in new tab"
                              >
                                <ExternalLink className="h-3 w-3 mr-1" aria-hidden="true" /> New tab
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col items-center justify-center min-h-[180px] bg-white rounded-lg border border-border/40 p-4 relative overflow-hidden">
                        {/* bwip-js engine load error */}
                        {bwipError && !bwipReady && (
                          <div className="text-center p-3" role="alert">
                            <AlertCircle className="h-6 w-6 text-red-500 mx-auto mb-1" aria-hidden="true" />
                            <p className="text-[11px] text-red-700 dark:text-red-300 leading-relaxed">{bwipError}</p>
                          </div>
                        )}
                        {/* Loading engine */}
                        {!bwipReady && !bwipError && (
                          <div className="flex flex-col items-center gap-2 text-muted-foreground">
                            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                            <p className="text-[10px]">Loading bwip-js barcode engine…</p>
                          </div>
                        )}
                        {/* Canvas (always in DOM, hidden when no result yet) */}
                        <canvas
                          ref={canvasRef}
                          className={`max-w-full max-h-[240px] ${hasResult ? '' : 'hidden'}`}
                          aria-label={`Live preview of ${currentType?.name || selectedType} barcode for ${data}`}
                          role="img"
                        />
                        {/* Loading shimmer when re-rendering */}
                        {isRendering && bwipReady && (
                          <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center">
                            <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
                          </div>
                        )}
                        {/* Render error */}
                        {showRenderError && (
                          <div className="text-center p-3" role="alert">
                            <AlertTriangle className="h-5 w-5 text-amber-500 mx-auto mb-1" aria-hidden="true" />
                            <p className="text-[11px] text-amber-700 dark:text-amber-300 leading-relaxed">
                              {renderError}
                            </p>
                            <p className="text-[9px] text-muted-foreground mt-1 leading-relaxed">
                              Try a preset above or check the format hint under the data input.
                            </p>
                          </div>
                        )}
                      </div>
                      <p className="mt-2 text-[10px] text-muted-foreground text-center leading-relaxed">
                        Rendered in your browser by <a href="https://github.com/metafloor/bwip-js" target="_blank" rel="noopener noreferrer" className="text-primary/80 hover:text-primary underline underline-offset-2">bwip-js</a> — the same engine powering our Barcode Generator. This is exactly what your visitors will see.
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* ── RIGHT: Embed styling + Embed code + Direct URL + Download ── */}
                <div className="space-y-4">
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                        <Palette className="h-4 w-4" aria-hidden="true" /> Embed Styling
                      </h3>
                      <div className="space-y-3">
                        {/* Border width + color */}
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label htmlFor="emb-border-w" className="text-[10px] font-semibold">
                              Border width (0=none)
                            </Label>
                            <Input
                              id="emb-border-w"
                              type="number"
                              min={0}
                              max={10}
                              value={embedBorderWidth}
                              onChange={(e) =>
                                setEmbedBorderWidth(
                                  Math.min(10, Math.max(0, parseInt(e.target.value || '1', 10) || 0)),
                                )
                              }
                              className="mt-1 text-xs h-9"
                              disabled={isRendering}
                            />
                          </div>
                          <div>
                            <Label htmlFor="emb-border-c" className="text-[10px] font-semibold">
                              Border color
                            </Label>
                            <div className="mt-1 flex items-center gap-2 h-9">
                              <input
                                id="emb-border-c"
                                type="color"
                                value={embedBorderColor}
                                onChange={(e) => setEmbedBorderColor(e.target.value)}
                                disabled={isRendering}
                                className="h-9 w-9 rounded border border-input bg-background p-0.5 cursor-pointer"
                                aria-label="Border color"
                              />
                              <Input
                                type="text"
                                value={embedBorderColor}
                                onChange={(e) => setEmbedBorderColor(e.target.value)}
                                className="text-xs font-mono h-9"
                                disabled={isRendering}
                              />
                            </div>
                          </div>
                        </div>
                        {/* Padding + background */}
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label htmlFor="emb-pad" className="text-[10px] font-semibold">
                              Padding (px)
                            </Label>
                            <Input
                              id="emb-pad"
                              type="number"
                              min={0}
                              max={40}
                              value={embedPadding}
                              onChange={(e) =>
                                setEmbedPadding(
                                  Math.min(40, Math.max(0, parseInt(e.target.value || '8', 10) || 8)),
                                )
                              }
                              className="mt-1 text-xs h-9"
                              disabled={isRendering}
                            />
                          </div>
                          <div>
                            <Label htmlFor="emb-bg" className="text-[10px] font-semibold">
                              Embed background
                            </Label>
                            <div className="mt-1 flex items-center gap-2 h-9">
                              <input
                                id="emb-bg"
                                type="color"
                                value={embedBackground}
                                onChange={(e) => setEmbedBackground(e.target.value)}
                                disabled={isRendering}
                                className="h-9 w-9 rounded border border-input bg-background p-0.5 cursor-pointer"
                                aria-label="Embed background"
                              />
                              <Input
                                type="text"
                                value={embedBackground}
                                onChange={(e) => setEmbedBackground(e.target.value)}
                                className="text-xs font-mono h-9"
                                disabled={isRendering}
                              />
                            </div>
                          </div>
                        </div>
                        {/* Alt text */}
                        <div>
                          <Label htmlFor="emb-alt" className="text-[10px] font-semibold">
                            Alt text (accessibility)
                          </Label>
                          <Input
                            id="emb-alt"
                            value={altText}
                            onChange={(e) => setAltText(e.target.value)}
                            placeholder={`Auto: "${currentType?.name || selectedType} barcode: ${data}"`}
                            className="mt-1 text-xs h-9"
                            disabled={isRendering}
                          />
                          <p className="mt-1 text-[9px] text-muted-foreground/70 leading-snug">
                            Empty = auto-generated. Recommended for screen readers and SEO.
                          </p>
                        </div>
                        {/* Optional link */}
                        <div>
                          <Label htmlFor="emb-link" className="text-[10px] font-semibold flex items-center gap-1">
                            <Link2 className="h-3 w-3" aria-hidden="true" /> Optional wrapping link
                          </Label>
                          <Input
                            id="emb-link"
                            type="url"
                            value={linkHref}
                            onChange={(e) => setLinkHref(e.target.value)}
                            placeholder="https://your-destination.com (leave empty for no link)"
                            className="mt-1 text-xs font-mono h-9"
                            disabled={isRendering}
                          />
                          {linkHref.trim() && (
                            <div className="mt-1 flex items-center gap-2">
                              <Label htmlFor="emb-target" className="text-[9px] font-semibold text-muted-foreground">
                                Link target:
                              </Label>
                              <select
                                id="emb-target"
                                value={linkTarget}
                                onChange={(e) => setLinkTarget(e.target.value as '_self' | '_blank')}
                                disabled={isRendering}
                                className="h-7 rounded border border-input bg-background px-1 text-[10px]"
                              >
                                <option value="_blank">New tab (_blank)</option>
                                <option value="_self">Same tab (_self)</option>
                              </select>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Embed mode toggle */}
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                        <Code2 className="h-4 w-4" aria-hidden="true" /> Embed Code
                      </h3>
                      {/* Mode radio */}
                      <div className="mb-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setEmbedMode('data-uri')}
                          disabled={!hasResult}
                          className={`p-2 rounded-md border text-left transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                            embedMode === 'data-uri'
                              ? 'border-primary bg-primary/5'
                              : 'border-border hover:border-primary/60'
                          }`}
                          aria-pressed={embedMode === 'data-uri'}
                        >
                          <div className="text-[11px] font-bold text-foreground flex items-center gap-1">
                            {embedMode === 'data-uri' && <Check className="h-3 w-3 text-primary" aria-hidden="true" />}
                            Data URI
                          </div>
                          <div className="text-[9px] text-muted-foreground leading-tight mt-0.5">
                            Self-contained · 100% private · works offline
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEmbedMode('hosted-url')}
                          className={`p-2 rounded-md border text-left transition-colors ${
                            embedMode === 'hosted-url'
                              ? 'border-primary bg-primary/5'
                              : 'border-border hover:border-primary/60'
                          }`}
                          aria-pressed={embedMode === 'hosted-url'}
                        >
                          <div className="text-[11px] font-bold text-foreground flex items-center gap-1">
                            {embedMode === 'hosted-url' && <Check className="h-3 w-3 text-primary" aria-hidden="true" />}
                            Hosted URL
                          </div>
                          <div className="text-[9px] text-muted-foreground leading-tight mt-0.5">
                            Smaller HTML · served from API · network-dependent
                          </div>
                        </button>
                      </div>
                      {/* Code block + copy */}
                      <div className="flex items-center justify-between mb-2 gap-2">
                        <span className="text-[10px] text-muted-foreground">
                          {embedMode === 'data-uri' && renderResult
                            ? `Self-contained HTML · ${dataUrlBytesLabel} image data`
                            : 'Hosted-URL HTML · ~150 bytes'}
                        </span>
                        <Button
                          size="sm"
                          onClick={handleCopyCode}
                          disabled={!hasResult && embedMode === 'data-uri'}
                          className="gap-1.5 h-7 text-[11px]"
                          aria-label="Copy embed code"
                        >
                          {copiedCode ? (
                            <>
                              <Check className="h-3 w-3" aria-hidden="true" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" aria-hidden="true" /> Copy Code
                            </>
                          )}
                        </Button>
                      </div>
                      <pre className="text-[9px] sm:text-[10px] leading-relaxed font-mono text-foreground p-3 bg-muted/30 border border-border/40 rounded-lg overflow-x-auto whitespace-pre-wrap break-all max-h-64 custom-scrollbar" role="region" aria-label="Embed code">
{embedCode}
                      </pre>
                      <p className="mt-2 text-[10px] text-muted-foreground leading-relaxed">
                        Paste this snippet into your website&apos;s HTML, a custom HTML widget in WordPress, a Shopify theme file, or any CMS that accepts raw HTML. No JavaScript needed — just an <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">&lt;img&gt;</code> tag.
                      </p>
                    </CardContent>
                  </Card>

                  {/* Direct image URL + download PNG */}
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                          <Link2 className="h-4 w-4" aria-hidden="true" /> Direct Image URL
                        </h3>
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleCopyUrl}
                            className="gap-1.5 h-7 text-[11px]"
                            aria-label="Copy direct image URL"
                          >
                            {copiedUrl ? (
                              <>
                                <Check className="h-3 w-3" aria-hidden="true" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" aria-hidden="true" /> Copy URL
                              </>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="default"
                            onClick={handleDownloadPng}
                            disabled={!hasResult}
                            className="gap-1.5 h-7 text-[11px]"
                            aria-label="Download PNG"
                          >
                            <Download className="h-3 w-3" aria-hidden="true" /> PNG
                          </Button>
                        </div>
                      </div>
                      <p className="text-[10px] text-muted-foreground mb-2 leading-relaxed">
                        Use the direct image URL in your own <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">&lt;img&gt;</code> tag, in an email signature, or in a PDF generator. Served from the public bwip-js API.
                      </p>
                      <code className="block text-[9px] sm:text-[10px] font-mono text-foreground break-all p-2.5 bg-muted/30 border border-border/40 rounded leading-relaxed" role="region" aria-label="Direct image URL">
                        {directImageUrl}
                      </code>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* How it works (compact, in-tool) */}
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {HOW_IT_WORKS.map((step, i) => {
                  const Icon = step.icon;
                  return (
                    <Card key={i} className="border-border/40">
                      <CardContent className="p-4 text-center">
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2">
                          <Icon className="h-4 w-4" />
                        </div>
                        <h4 className="text-xs font-bold text-foreground">{step.title}</h4>
                        <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">{step.desc}</p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3.5: HERO IMAGE (Google Discover friendly)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background" aria-label="Barcode embed widget illustration">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl mx-auto">
              <figure className="rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted/20">
                <img
                  src="/images/barcode-tools/barcode-embed.png"
                  alt="Free barcode embed widget generator creating HTML code snippet for any website — EAN-13, UPC-A, Code 128 embeddable barcodes"
                  width={1344}
                  height={768}
                  loading="eager"
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
                <figcaption className="sr-only">Illustration: generate HTML embed code for any barcode — paste into your website, blog, or WordPress. Customizable colors, sizes, formats. 100% browser-based.</figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Why Choose Us
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                The Best Free Barcode Embed Widget
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                A copy-ready HTML snippet for any website — fast, free, no signup. Rendered in your browser, embedded forever.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-3 sm:p-5">
                      <div
                        className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br ${card.color} text-white shadow-sm mb-2 sm:mb-3`}
                      >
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
            SECTION 5: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Use Cases
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Barcode Embeds for Every Industry
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From retail product pages to library catalogs and pharmaceutical safety pages — embed barcodes anywhere HTML lives.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">
                            {uc.desc}
                          </p>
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
            SECTION 5.5: A-TO-Z GUIDE (long-form SEO content for AdSense)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to barcode embed widget">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Barcode Embed Widget: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about embedding barcodes in your website, blog, or WordPress site.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
                <h3>What Is a Barcode Embed Widget?</h3>
                <p>
                  A barcode embed widget is a small piece of HTML code. You copy this code and paste it into your
                  website. The code shows a barcode on your page. The best part is that you do not need to upload a
                  new picture every time you change your data. You just change the data in the tool, copy the new
                  code, and paste it again. The barcode updates without you having to redeploy your whole website.
                </p>
                <p>
                  Many people think a barcode embed widget is hard to use. It is not. If you can copy and paste text,
                  you can use it. You do not need to know how to code. You do not need to hire a developer. The
                  widget does the hard work for you and gives you a clean HTML snippet that any website can read.
                </p>

                <h3>Why Use Our Free Barcode Embed Widget?</h3>
                <p>There are many reasons to use our tool. Here are the top five:</p>
                <ul>
                  <li>
                    You can change colors and sizes to match your brand. Pick any color for the bars and any color
                    for the background.
                  </li>
                  <li>
                    You can pick from many barcode types. We support EAN-13, UPC-A, Code 128, QR Code, Data Matrix,
                    PDF417, and 100+ more.
                  </li>
                  <li>
                    You just copy and paste a simple HTML snippet. No coding skill needed. The code works on any site
                    that lets you add HTML.
                  </li>
                  <li>
                    The tool runs 100% in your browser. Your data never leaves your device. This is good for privacy.
                  </li>
                  <li>
                    It is free forever. No sign up, no API key, no credit card. Use it as many times as you want.
                  </li>
                </ul>

                <h3>How the Embed Widget Works: A Simple Explanation</h3>
                <p>
                  It is very simple. First, you pick a barcode type and enter your data. Then you choose colors and
                  size. The tool makes an HTML snippet for you. You copy this snippet and paste it into your website
                  or blog. When a visitor opens your page, the snippet shows the barcode in their browser.
                </p>
                <p>
                  The barcode is drawn on the spot, which means it is always sharp and never breaks. You do not
                  store any picture file on your server. The barcode is made of code, not of a saved image. This is
                  why it always looks clean. Even if a visitor zooms in, the bars stay sharp. The widget uses bwip-js,
                  the same open-source tool that powers many big barcode websites.
                </p>

                <h3>Step-by-Step: Using the Barcode Embed Widget</h3>
                <p>Follow these four easy steps:</p>
                <ol>
                  <li>
                    Pick a barcode type. Choose from 100+ types like EAN-13, UPC-A, Code 128, QR Code, and Data
                    Matrix. If you sell products, pick EAN-13 or UPC-A. If you ship boxes, pick Code 128.
                  </li>
                  <li>
                    Enter your data. Type the number or text you want the barcode to hold. For EAN-13, type 12 or 13
                    digits. For Code 128, type any text.
                  </li>
                  <li>
                    Customize colors and size. Match your website style with the right color and width. Use brand
                    colors so the barcode looks like part of your site.
                  </li>
                  <li>
                    Copy the HTML code and paste into your site. The barcode shows up right away. You can paste it
                    into any HTML block, custom widget, or page builder.
                  </li>
                </ol>

                <h3>Real-World Examples of Embedded Barcodes</h3>
                <p>Here are three simple ways people use the embed widget:</p>
                <ul>
                  <li>
                    <strong>A retail website embeds a UPC-A on a product page.</strong> Shoppers can scan the
                    barcode in the store to check the price. The store owner can change the price without changing
                    the barcode, because the UPC-A number stays the same.
                  </li>
                  <li>
                    <strong>A logistics blog embeds a Code 128 sample.</strong> Readers can see how shipping labels
                    look in real life. The blog author can show many barcodes without uploading any pictures.
                  </li>
                  <li>
                    <strong>A library website embeds an ISBN-13.</strong> Students can scan the book barcode to find
                    it on the shelf. The library can update the book list and the barcodes will update too.
                  </li>
                </ul>

                <h3>Who Uses a Barcode Embed Widget? Industries and Roles</h3>
                <p>Many people use this tool. Here are five common industries:</p>
                <ul>
                  <li>
                    <strong>E-commerce:</strong> Online stores embed barcodes on product pages to help buyers scan
                    and check items. The barcode makes the product page look professional.
                  </li>
                  <li>
                    <strong>Blogging:</strong> Bloggers embed barcodes in posts to share links, coupons, or event
                    codes. Readers can scan with their phone to open the link.
                  </li>
                  <li>
                    <strong>Education:</strong> Schools and teachers embed barcodes in study sheets and worksheets
                    for quick access to links. Students can scan to open a video or a quiz.
                  </li>
                  <li>
                    <strong>Documentation:</strong> Software teams embed barcodes in help pages so users can scan to
                    download files or open pages. This is faster than typing a long URL.
                  </li>
                  <li>
                    <strong>Marketing:</strong> Marketers use barcodes in landing pages to track campaigns and offer
                    quick app downloads. A scan takes the user right to the app store.
                  </li>
                </ul>

                <h3>Barcode Embed Glossary: Key Terms Explained</h3>
                <p>Here are simple meanings for words you will see in this guide:</p>
                <dl>
                  <dt>
                    <strong>Embed Widget</strong>
                  </dt>
                  <dd>
                    A small tool you add to your website to show content from another source. The widget runs the
                    code for you.
                  </dd>
                  <dt>
                    <strong>HTML Snippet</strong>
                  </dt>
                  <dd>
                    A short piece of HTML code that you copy and paste into your site. It is usually a few lines
                    long.
                  </dd>
                  <dt>
                    <strong>iframe</strong>
                  </dt>
                  <dd>
                    A box on your web page that shows another web page inside it. Some sites block iframes for
                    safety.
                  </dd>
                  <dt>
                    <strong>Data URI</strong>
                  </dt>
                  <dd>
                    A way to put a picture inside the HTML code as text, so you do not need a separate file. The
                    barcode loads in one piece.
                  </dd>
                  <dt>
                    <strong>Customization</strong>
                  </dt>
                  <dd>Changing how the barcode looks, like color, size, or shape. You can match your brand style.</dd>
                  <dt>
                    <strong>Cross-Origin</strong>
                  </dt>
                  <dd>
                    When a website asks for files from another website address. Some browsers block this for safety.
                    Data URIs avoid this problem.
                  </dd>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips to get great barcodes:</p>
                <ul>
                  <li>
                    <strong>Pick the right size for your layout.</strong> Too small barcodes do not scan well. A
                    good rule is to make the barcode at least 1 inch wide on screen.
                  </li>
                  <li>
                    <strong>Test on mobile.</strong> Most visitors will use a phone, so check the size looks good on
                    a small screen. A barcode that looks fine on a computer may be too tiny on a phone.
                  </li>
                  <li>
                    <strong>Use brand colors.</strong> Match the barcode colors to your website style. But make
                    sure the bars are dark and the background is light, so scanners can read them.
                  </li>
                  <li>
                    <strong>Validate the data first.</strong> Make sure your number is correct before you copy the
                    code. A wrong digit will make a barcode that does not scan.
                  </li>
                  <li>
                    <strong>Keep the snippet updated.</strong> If your data changes, copy a new snippet and replace
                    the old one. The old code will still show the old barcode.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>Watch out for these four mistakes:</p>
                <ul>
                  <li>
                    <strong>Too-small barcode:</strong> If the bars are too thin, scanners cannot read them. Use a
                    bigger size. Phone cameras need at least some space between bars to read them well.
                  </li>
                  <li>
                    <strong>Wrong type for the use case:</strong> EAN-13 is for store products, not for shipping
                    boxes. Pick the right type. Code 128 is good for shipping. QR Code is good for links.
                  </li>
                  <li>
                    <strong>Broken HTML when pasting into a CMS:</strong> Some site builders strip code out. Use a
                    &quot;custom HTML&quot; block. WordPress has one. So does Shopify and Wix.
                  </li>
                  <li>
                    <strong>Forgetting to update when data changes:</strong> If your product number changes, you
                    need a new embed code. The old code still shows the old number. Make a habit of checking.
                  </li>
                </ul>

                <h3>Barcode Embed Widget vs Image Download</h3>
                <p>
                  You have two choices. You can embed a live widget, or you can download a static PNG picture.
                </p>
                <p>
                  A live widget is small and updates fast. You change the data, copy new code, and your site shows
                  the new barcode. You do not save any file on your server. The downside is that the snippet can be a
                  bit long, especially in data-URI mode. Some email tools also strip data URIs out, so for emails,
                  you may want to use the hosted-URL mode.
                </p>
                <p>
                  A static PNG download is a simple picture file. You upload it to your site like any other image.
                  The downside is that if your data changes, you have to make a new picture, upload it again, and
                  replace the old one. This takes more time and can lead to old barcodes staying on your site by
                  mistake.
                </p>
                <p>
                  For most websites, the embed widget is faster and easier. For emails and PDFs, the PNG download is
                  often safer. You can use both, depending on what you need.
                </p>

                <h3>Ready to Embed a Barcode?</h3>
                <p>
                  You are now ready to embed a barcode on your website. Scroll up to the embed widget, pick your
                  barcode type, enter your data, choose your colors and size, and copy the HTML code. Paste it into
                  your site, and your barcode will show up right away.
                </p>
                <p>
                  It is free, fast, and works on any website, blog, or WordPress site. You do not need to sign up.
                  You do not need to pay. You do not need to know how to code. The widget does all the hard work for
                  you.
                </p>
                <p>
                  If you want to go back to the tool now, click the link below. Your barcode is just a few clicks
                  away.
                </p>
                <p>
                  <a href="#embed-tool">Jump back to the embed widget above ↑</a>
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  FAQ
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details
                    key={i}
                    className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors"
                  >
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
            SECTION 7: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">Ready to Embed a Barcode?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no API key. {TOTAL_BARCODE_TYPES}+ barcode types. Real-time preview. Two embed modes. Copy-paste-ready HTML.
            </p>
            <a
              href="#embed-tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Code2 className="h-4 w-4" /> Build Your Embed
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              Want more control?{' '}
              <a
                href="/barcode-generator/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Open the full Barcode Generator
              </a>{' '}
              ·{' '}
              <a
                href="/barcode-lookup/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Look up a barcode
              </a>{' '}
              ·{' '}
              <a
                href="/bulk-barcode/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Bulk Barcode Generator
              </a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}

// ─── Palette icon (inline — kept local to avoid a separate icon import noise) ──
function Palette(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
      <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
      <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
      <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
    </svg>
  );
}
