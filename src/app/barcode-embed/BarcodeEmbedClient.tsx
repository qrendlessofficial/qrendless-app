'use client';

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { safeCopyToClipboard } from '@/lib/clipboard';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { StarButton } from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_BARCODE_TOOLS } from '@/components/shared/RelatedBarcodeTools';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Code2,
  Copy,
  Check,
  ExternalLink,
  Zap,
  Shield,
  ArrowRight,
  Download,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Image as ImageIcon,
  Link2,
  RotateCw,
  Settings2,
  FileDown,
  MousePointerClick,
  Sparkles,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Barcode type catalog (100+ types, same as barcode-generator) ──────────
import {
  BARCODE_CATEGORIES,
  TOTAL_BARCODE_TYPES,
  findBarcodeType,
} from '@/lib/barcode-catalog';

// ─── Marketing data ────────────────────────────────────────────────────────
// MARKETING_STATS removed — hero + stats bar sections removed per user request.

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

const PRESETS = [
  { id: 'code128', name: 'General — Code128', sample: 'ABC-1234', scale: 3, height: 10, desc: 'Most common, any ASCII text' },
  { id: 'ean13', name: 'Product — EAN-13', sample: '123456789012', scale: 3, height: 10, desc: 'European retail products' },
  { id: 'upca', name: 'Product — UPC-A', sample: '12345678901', scale: 3, height: 10, desc: 'North American retail' },
  { id: 'qrcode', name: 'Link — QR Code', sample: 'https://qrendless.pro', scale: 4, height: 10, desc: 'URL, vCard, contactless' },
  { id: 'isbn', name: 'Book — ISBN', sample: '978-1-23456-789-7', scale: 3, height: 10, desc: 'ISBN-13 with dashes' },
  { id: 'datamatrix', name: 'Parts — Data Matrix', sample: 'ABC-1234', scale: 4, height: 10, desc: 'Compact 2D code' },
  { id: 'pdf417', name: 'Docs — PDF417', sample: 'ABC-1234', scale: 3, height: 10, desc: 'High-density stacked' },
  { id: 'itf14', name: 'Logistics — ITF-14', sample: '01234567890128', scale: 3, height: 10, desc: 'Shipping containers' },
];

const FAQ_ITEMS = [
  {
    q: 'Is the barcode embed widget free?',
    a: `Yes. No API key, no credit card. Generate embeddable barcode HTML for unlimited websites, in ${TOTAL_BARCODE_TYPES}+ barcode types. Free forever — for personal, commercial, or enterprise use.`,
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
      return `<!-- QREndless Barcode Embed Widget — Free, No Signup -->
<a href="${linkHref.trim()}"${targetAttr}>
${imgTag}
</a>
<!-- Powered by QREndless — https://qrendless.pro/barcode-embed/ -->`;
    }
    return `<!-- QREndless Barcode Embed Widget — Free, No Signup -->
${imgTag}
<!-- Powered by QREndless — https://qrendless.pro/barcode-embed/ -->`;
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
  // HONEST FEEDBACK (audit H-7): delegate to the shared util — returns true
  // only if the copy actually succeeded (clipboard API OR execCommand result).
  const copyToClipboard = useCallback(
    (text: string): Promise<boolean> => safeCopyToClipboard(text),
    [],
  );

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
            SECTION 1+2: HERO + STATS BAR removed per user request —
            embed tool section below now leads the marketing view.
            ═══════════════════════════════════════════════════════════════════ */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1.5: HEADER (Blueprint Bench)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="qre-grid">
          <div className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 lg:px-8 xl:px-12 2xl:px-16">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Code2 className="h-5 w-5" /></div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.15] sm:mb-1.5">Barcode Embed — Add Barcodes to Any Website</h1>
                </div>
                <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">Generate an HTML or img embed tag for any barcode type. Copy and paste into your website, email, or document.</p>
              </div>
              <div className="mt-1 flex shrink-0 items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
                <StarButton />
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="qre-grid scroll-mt-14" id="embed-tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="w-full">
              <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">

                {/* ── LEFT panel — presets + barcode settings + embed styling ── */}
                <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                  <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Input</div>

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

                  <div className="mt-4 border-t border-border/40 pt-4">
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
                  </div>
                </div>

                {/* ── RIGHT panel — live preview + embed code + direct image URL ── */}
                <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                  <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Output</div>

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
                      <div className="flex flex-1 flex-col items-center justify-center min-h-[180px] bg-white rounded-lg border border-border/40 p-4 relative overflow-hidden">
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

                  <div className="mt-4 border-t border-border/40 pt-4">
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
                  </div>

                  <div className="mt-4 border-t border-border/40 pt-4">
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
                  </div>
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

        {/* More-in + Prev/Next — right after the tool (reference position) */}
        <section className="qre-grid">
          <div className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 xl:px-12 2xl:px-16">
            <ToolMoreNav tools={ALL_BARCODE_TOOLS} currentHref="/barcode-embed/" family="Barcode Tools" />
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
                  src="/images/barcode-tools/barcode-embed.webp"
                  alt="Free barcode embed widget generator creating HTML code snippet for any website — EAN-13, UPC-A, Code 128 embeddable barcodes"
                  width={1344}
                  height={768}
                  loading="eager"
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
                <figcaption className="sr-only">Illustration: generate HTML embed code for any barcode — paste into your website, blog, or WordPress. Customizable colors, sizes, formats.</figcaption>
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
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Free Barcode Embed Widget
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                A copy-ready HTML snippet for any website — fast, free. Rendered in your browser, embedded forever.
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
            SECTION 5: HOW IT WORKS
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                How It Works
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Embed a Barcode in 3 Steps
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
            SECTION 6: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  FAQ
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Frequently Asked Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details
                    key={i}
                    className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors"
                  >
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Embed a Barcode?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Copy embed-ready HTML or image URLs in seconds. No watermark, no account needed.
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
            <div className="mt-3 text-[10px] sm:text-[11px] text-white/50">
              More free image tools —{' '}
              <a href="/image-resizer/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Resizer</a>{' · '}
              <a href="/image-cropper/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Cropper</a>{' · '}
              <a href="/image-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Rotator</a>{' · '}
              <a href="/image-flipper/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Flipper</a>{' · '}
              <a href="/bulk-image-resizer/" className="text-white/80 underline underline-offset-2 hover:text-white">Bulk Image Resizer</a>{' · '}
              <a href="/image-to-pixel/" className="text-white/80 underline underline-offset-2 hover:text-white">Pixel Art</a>{' · '}
              <a href="/image-to-bw/" className="text-white/80 underline underline-offset-2 hover:text-white">B&amp;W Converter</a>{' · '}
              <a href="/image-to-blur/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Blur</a>{' · '}
              <a href="/image-upscaler/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Upscaler</a>{' · '}
              <a href="/image-to-oil-painting/" className="text-white/80 underline underline-offset-2 hover:text-white">Oil Painting</a>{' · '}
              <a href="/image-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">Image to PDF</a>{' · '}
              <a href="/image-combiner/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Combiner</a>{' · '}
              <a href="/image-color-picker/" className="text-white/80 underline underline-offset-2 hover:text-white">Color Picker</a>{' · '}
              <a href="/image-collage/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Collage</a>{' · '}
              <a href="/image-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Watermark</a>{' · '}
              <a href="/image-border/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Border</a>{' · '}
              <a href="/image-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Splitter</a>{' · '}
              <a href="/image-exif-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">EXIF Viewer</a>{' · '}
              <a href="/image-exif-remover/" className="text-white/80 underline underline-offset-2 hover:text-white">EXIF Remover</a>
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
