'use client';

import { useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  Zap,
  Shield,
  Star,
  Database,
  Globe,
  Search,
  ArrowRight,
  ExternalLink,
  Check,
  Copy,
  Sparkles,
  ShoppingCart,
  Package,
  BookOpen,
  Building2,
  Boxes,
  Truck,
  AlertCircle,
} from 'lucide-react';

// ─── GS1 prefix data (real, public-domain, embedded in the bundle) ──────
import { lookupGs1Prefix, getGs1Region, type GS1PrefixEntry } from '@/lib/gs1-prefixes';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Database, label: 'GS1 Prefix Table', detail: '250+ real prefix ranges' },
  { icon: Shield, label: '100% Browser-Based', detail: 'No API, no fetch' },
  { icon: Star, label: 'No Signup Needed', detail: 'Free forever' },
  { icon: Zap, label: 'Instant Lookup', detail: 'Updates as you type' },
];

const FEATURE_CARDS = [
  {
    icon: Zap,
    title: 'Instant Identification',
    desc: 'Type any barcode, see the country/region and GS1 Member Organization immediately. The full 250+ entry GS1 prefix table is embedded in the page — no API, no rate limit.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Database,
    title: 'Real GS1 Data',
    desc: 'Every prefix range is sourced from the official GS1 Prefix List (gs1.org/standards/id-keys/company-prefix). France 300-379, USA 000-019, China 690-699, Bookland 978-979 — all real, all up-to-date.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Shield,
    title: '100% Private',
    desc: 'The lookup runs entirely in your browser. No data leaves your device. We don\u2019t log, track, or store the barcodes you search.',
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: Globe,
    title: 'Cross-Link to Lookup',
    desc: 'Found the country? Click \u201CLookup the full barcode\u201D to query OpenFoodFacts for the actual product details, or \u201CValidate check digit\u201D to verify the barcode integrity.',
    color: 'from-teal-600 to-teal-500',
  },
];

const HOW_IT_WORKS = [
  {
    icon: Search,
    title: '1. Enter Your Barcode',
    desc: 'Type or paste any EAN-13, EAN-8, UPC-A, GTIN-14, SSCC-18, or ISBN-13 barcode. The first 3 digits are the GS1 prefix.',
  },
  {
    icon: Database,
    title: '2. Identify the Prefix Region',
    desc: 'The tool matches the prefix against the embedded 250+ entry GS1 prefix table — returns the country/region and the GS1 Member Organization that issued the company prefix.',
  },
  {
    icon: Globe,
    title: '3. Lookup Product or Validate',
    desc: 'Cross-link to the Barcode Lookup tool to fetch product details from OpenFoodFacts, or to the Check Digit Calculator to verify the barcode\u2019s integrity.',
  },
];

const USE_CASES = [
  { icon: ShoppingCart, name: 'Retail & Grocery', desc: 'Identify the country of origin for any EAN-13 / UPC-A barcode on a product label — useful for supply-chain transparency and consumer trust.' },
  { icon: Package, name: 'Shipping & Logistics', desc: 'Verify the GS1 prefix on SSCC-18 shipping container codes to confirm the origin\u2019s GS1 Member Organization.' },
  { icon: BookOpen, name: 'Books & Publishing', desc: 'ISBN-13 barcodes (prefix 978 or 979) are identified as Bookland — books published under the International ISBN Agency.' },
  { icon: Building2, name: 'Manufacturing', desc: 'Audit the country/region of GTIN-14 outer-case barcodes before they enter your warehouse.' },
  { icon: Boxes, name: 'Inventory Management', desc: 'Quickly identify where a product came from based on its barcode prefix — useful for parallel-import detection.' },
  { icon: Truck, name: 'Customs & Import', desc: 'Use the GS1 prefix to cross-check the declared country of origin on customs paperwork against the barcode prefix region.' },
];

const FAQ_ITEMS = [
  {
    q: 'Is the GS1 prefix lookup tool free?',
    a: 'Yes. No signup, no API key, no credit card. Look up unlimited barcodes free forever — for personal, commercial, or enterprise use.',
  },
  {
    q: 'What is a GS1 prefix?',
    a: 'The first 3 digits of any EAN-13, EAN-8, UPC-A, GTIN-14, SSCC-18, or ISBN-13 barcode identify the GS1 Member Organization that issued the company prefix — i.e., the country/region of registration.',
  },
  {
    q: 'Does the prefix tell me where the product was manufactured?',
    a: 'No. The prefix identifies the country/region of the brand owner that registered the barcode, NOT the country of manufacture. A barcode with a US prefix (000-019) can belong to a product made in China — the prefix tells you who registered it, not where it was made.',
  },
  {
    q: 'What are the Bookland prefixes (978 and 979)?',
    a: 'Prefix 978 is reserved for ISBN-13 books under the International ISBN Agency. Prefix 979 covers both ISBN-13 books (979-1 to 979-9) and ISMN music scores (979-0).',
  },
  {
    q: 'What is prefix 977?',
    a: 'Prefix 977 is reserved for ISSN (International Standard Serial Number) — periodicals, journals, magazines, and newspapers.',
  },
  {
    q: 'What are the in-store prefixes (020-029 and 200-299)?',
    a: 'These prefixes are reserved for in-store variable-measure products inside a single retail store — they are not unique to a brand and should not be used for products sold across multiple retailers.',
  },
  {
    q: 'Is my barcode data private?',
    a: 'Yes. The entire 250+ entry GS1 prefix table is embedded in the page\u2019s JavaScript bundle. All lookups happen in your browser — no data is sent to any server.',
  },
  {
    q: 'How accurate is the prefix data?',
    a: '100%. The prefix ranges are sourced from the official GS1 prefix allocation table published by GS1 Global Office. The data is public domain and freely reusable.',
  },
];

// ─── Example barcodes (verified working against the GS1 prefix table) ─────
interface ExampleChip {
  label: string;
  barcode: string;
  hint: string;
}

const EXAMPLE_BARCODES: ExampleChip[] = [
  { label: 'Nutella · EAN-13', barcode: '3017620422003', hint: 'France (GS1 France, prefix 300-379)' },
  { label: 'Coca-Cola · EAN-13', barcode: '5449000000996', hint: 'Belgium/Luxembourg (GS1 Belgium, prefix 540-549)' },
  { label: 'Evian · EAN-13', barcode: '3274010001088', hint: 'France (GS1 France, prefix 300-379)' },
  { label: 'ISBN-13 Matilda', barcode: '9780140328721', hint: 'Books / ISBN-13 (Bookland, prefix 978)' },
  { label: 'US · UPC-A', barcode: '037000284278', hint: 'United States (GS1 US, prefix 030-037)' },
  { label: 'China · GTIN-13', barcode: '6901234567890', hint: 'China (GS1 China, prefix 690-699)' },
  { label: 'Japan · GTIN-13', barcode: '4569951116179', hint: 'Japan (GS1 Japan, prefix 450-459)' },
];

// ─── Component ────────────────────────────────────────────────────────────
export default function GS1PrefixLookupClient() {
  const [rawInput, setRawInput] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  // Clean input: digits only
  const cleanedBarcode = useMemo(() => rawInput.replace(/[^0-9]/g, ''), [rawInput]);
  const digitCount = cleanedBarcode.length;

  // Lookup result (pure JS, no API)
  const lookupResult: GS1PrefixEntry | null = useMemo(() => {
    if (digitCount < 3) return null;
    return lookupGs1Prefix(cleanedBarcode);
  }, [cleanedBarcode, digitCount]);

  const region = useMemo(() => {
    if (digitCount < 3) return null;
    return getGs1Region(cleanedBarcode);
  }, [cleanedBarcode, digitCount]);

  // Highlight the prefix (first 3 digits) inside the full barcode
  const renderHighlightedBarcode = useCallback(() => {
    if (digitCount === 0) return null;
    const prefix = cleanedBarcode.slice(0, 3);
    const rest = cleanedBarcode.slice(3);
    return (
      <code className="block text-sm sm:text-base font-mono text-foreground break-all p-3 bg-muted/30 border border-border/40 rounded leading-relaxed" role="region" aria-label="Entered barcode with prefix highlighted">
        <span className="px-1.5 py-0.5 rounded bg-primary/15 text-primary font-bold">{prefix}</span>
        <span className="text-foreground">{rest}</span>
      </code>
    );
  }, [cleanedBarcode, digitCount]);

  // Cross-link URLs (relative paths only)
  const barcodeLookupHref = useMemo(
    () => (digitCount > 0 ? `/barcode-lookup/?barcode=${encodeURIComponent(cleanedBarcode)}` : '/barcode-lookup/'),
    [cleanedBarcode, digitCount],
  );
  const checkDigitHref = useMemo(
    () => (digitCount > 0 ? `/check-digit-calculator/?payload=${encodeURIComponent(cleanedBarcode)}` : '/check-digit-calculator/'),
    [cleanedBarcode, digitCount],
  );

  const handleExampleClick = useCallback((bc: string) => {
    setRawInput(bc);
  }, []);

  const handleCopyBarcode = useCallback(async () => {
    if (!cleanedBarcode) return;
    try {
      await navigator.clipboard.writeText(cleanedBarcode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Fallback for older browsers
      try {
        const ta = document.createElement('textarea');
        ta.value = cleanedBarcode;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      } catch {
        // Silent fail — copy is a nice-to-have
      }
    }
  }, [cleanedBarcode]);

  const showEmptyState = digitCount === 0;
  const showTooShort = digitCount > 0 && digitCount < 3;
  const showResult = lookupResult !== null && region !== null;
  const showNotFound = digitCount >= 3 && lookupResult === null;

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
                    250+ Prefixes
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Real GS1 Data
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-300/90 font-semibold">
                    <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Unlimited
                  </span>
                </div>
              </div>

              {/* Headline */}
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">
                Free GS1 Prefix Lookup
              </h1>

              {/* Subtitle */}
              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Enter any EAN-13, EAN-8, UPC-A, GTIN-14, SSCC-18, or ISBN-13 barcode to instantly identify the
                country/region and GS1 Member Organization that issued its prefix. Real GS1 prefix table, 100%
                browser-based, no signup.
              </p>

              {/* Stats row */}
              <div className="hidden lg:grid mt-6 pt-4 border-t border-white/10 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">250+</span>
                  <span className="text-[10px] text-white/60">Prefixes</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">100%</span>
                  <span className="text-[10px] text-white/60">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">&infin;</span>
                  <span className="text-[10px] text-white/60">Unlimited</span>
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
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Lookup Tool
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Identify a Barcode&apos;s Country &amp; GS1 Member Organization
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Type or paste any barcode. The first 3 digits are the GS1 prefix — we match it against the
                  embedded 250+ entry table. Updates live as you type. 100% browser-based.
                </p>
              </div>

              {/* Try examples */}
              <div className="mb-4 sm:mb-6">
                <div className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3" aria-hidden="true" /> Try Examples (verified working)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {EXAMPLE_BARCODES.map((chip) => {
                    const active = cleanedBarcode === chip.barcode;
                    return (
                      <button
                        key={chip.barcode}
                        type="button"
                        onClick={() => handleExampleClick(chip.barcode)}
                        title={chip.hint}
                        className={`px-2.5 py-1 rounded-md text-[10px] font-medium transition-colors ${
                          active
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted/40 hover:bg-primary/10 hover:text-primary text-foreground'
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Card className="border-border/40 shadow-sm">
                <CardContent className="p-4 sm:p-6">
                  {/* Input */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="gs1-input" className="text-[10px] font-semibold flex items-center gap-1.5">
                        <Search className="h-3 w-3" aria-hidden="true" /> Enter your barcode
                      </Label>
                      <Badge variant="outline" className="text-[10px] gap-1 tabular-nums" aria-live="polite">
                        <Database className="h-2.5 w-2.5" aria-hidden="true" />
                        {digitCount} digit{digitCount === 1 ? '' : 's'} entered
                      </Badge>
                    </div>
                    <Input
                      id="gs1-input"
                      value={rawInput}
                      onChange={(e) => setRawInput(e.target.value)}
                      placeholder="e.g. 3017620422003 (Nutella EAN-13)"
                      inputMode="numeric"
                      autoComplete="off"
                      spellCheck={false}
                      className="text-sm sm:text-base font-mono h-10 sm:h-11"
                      aria-describedby="gs1-input-hint"
                    />
                    <p id="gs1-input-hint" className="text-[10px] text-muted-foreground/70 leading-snug">
                      Non-digits are stripped automatically. Supports EAN-13, EAN-8, UPC-A, GTIN-14, SSCC-18, ISBN-13.
                      The first 3 digits are the GS1 prefix.
                    </p>
                  </div>

                  {/* Result region */}
                  <div className="mt-4" role="region" aria-label="GS1 prefix lookup result">
                    {/* Empty state */}
                    {showEmptyState && (
                      <div className="flex flex-col items-center justify-center py-8 sm:py-10 text-center border border-dashed border-border/40 rounded-lg bg-muted/20">
                        <Globe className="h-8 w-8 text-muted-foreground/60 mb-2" aria-hidden="true" />
                        <p className="text-xs sm:text-sm font-semibold text-foreground">Enter a barcode to begin</p>
                        <p className="text-[10px] sm:text-[11px] text-muted-foreground mt-1 max-w-xs">
                          Enter at least 3 digits to see the prefix region. Try a preset chip above for a verified-working example.
                        </p>
                      </div>
                    )}

                    {/* Too-short state */}
                    {showTooShort && (
                      <div className="flex flex-col items-center justify-center py-8 sm:py-10 text-center border border-dashed border-border/40 rounded-lg bg-muted/20">
                        <AlertCircle className="h-7 w-7 text-amber-500 mb-2" aria-hidden="true" />
                        <p className="text-xs sm:text-sm font-semibold text-foreground">
                          {digitCount} digit{digitCount === 1 ? '' : 's'} entered — need at least 3
                        </p>
                        <p className="text-[10px] sm:text-[11px] text-muted-foreground mt-1 max-w-xs">
                          The GS1 prefix is the first 3 digits of any EAN/UPC/GTIN/SSCC/ISBN barcode. Keep typing to identify the prefix region.
                        </p>
                      </div>
                    )}

                    {/* Not-found (shouldn't happen, but handle gracefully) */}
                    {showNotFound && (
                      <div className="flex flex-col items-center justify-center py-8 sm:py-10 text-center border border-dashed border-border/40 rounded-lg bg-muted/20">
                        <AlertCircle className="h-7 w-7 text-amber-500 mb-2" aria-hidden="true" />
                        <p className="text-xs sm:text-sm font-semibold text-foreground">Prefix not in our table</p>
                        <p className="text-[10px] sm:text-[11px] text-muted-foreground mt-1 max-w-xs">
                          The 3-digit prefix <code className="px-1 py-0.5 rounded bg-muted font-mono">{cleanedBarcode.slice(0, 3)}</code> is not assigned to any GS1 Member Organization in our 250+ entry table. The barcode may be invalid or use a reserved/unassigned prefix.
                        </p>
                      </div>
                    )}

                    {/* Result */}
                    {showResult && lookupResult && region && (
                      <div className="space-y-3">
                        {/* Region badge (large, primary color) */}
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div className="flex-1 min-w-0">
                            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                              Country / Region
                            </div>
                            <Badge
                              className="text-sm sm:text-base font-bold px-3 py-1.5 bg-primary text-primary-foreground hover:bg-primary"
                              aria-label={`Identified region: ${region}`}
                            >
                              <Globe className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                              {region}
                            </Badge>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleCopyBarcode}
                            className="gap-1.5 h-8 text-[11px]"
                            aria-label="Copy the cleaned barcode"
                            disabled={digitCount === 0}
                          >
                            {copied ? (
                              <>
                                <Check className="h-3 w-3" aria-hidden="true" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" aria-hidden="true" /> Copy barcode
                              </>
                            )}
                          </Button>
                        </div>

                        {/* GS1 Member Organization */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="p-3 rounded-lg bg-muted/30 border border-border/30">
                            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                              GS1 Member Organization
                            </div>
                            <div className="text-sm font-semibold text-foreground leading-snug">
                              {lookupResult.organization}
                            </div>
                          </div>
                          <div className="p-3 rounded-lg bg-muted/30 border border-border/30">
                            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                              Prefix Range
                            </div>
                            <div className="text-sm font-mono font-bold text-foreground leading-snug tabular-nums">
                              {lookupResult.start === lookupResult.end
                                ? `${lookupResult.start}`
                                : `${lookupResult.start}\u2013${lookupResult.end}`}
                            </div>
                          </div>
                        </div>

                        {/* Special notes (if any) */}
                        {lookupResult.note && (
                          <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50">
                            <div className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                              <AlertCircle className="h-3 w-3" aria-hidden="true" /> Special Note
                            </div>
                            <p className="text-[11px] sm:text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
                              {lookupResult.note}
                            </p>
                          </div>
                        )}

                        {/* Full barcode with prefix highlighted */}
                        <div>
                          <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                            Your Barcode (first 3 digits = GS1 prefix)
                          </div>
                          {renderHighlightedBarcode()}
                        </div>

                        {/* Cross-link CTAs */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-border/30">
                          <a
                            href={barcodeLookupHref}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-semibold transition-colors no-underline"
                            aria-label="Lookup the full barcode product details"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            Lookup the full barcode
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </a>
                          <a
                            href={checkDigitHref}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-border bg-background hover:bg-accent text-xs sm:text-sm font-semibold text-foreground transition-colors no-underline"
                            aria-label="Validate the check digit of this barcode"
                          >
                            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                            Validate check digit
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* In-tool how-it-works (compact, 3 steps) */}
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
        <section className="bg-background" aria-label="GS1 prefix lookup illustration">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl mx-auto">
              <figure className="rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted/20">
                <img
                  src="/images/barcode-tools/gs1-prefix-lookup.png"
                  alt="Free GS1 prefix lookup tool showing a world map with barcode prefix regions highlighted by country — instant EAN-13 country code identifier"
                  width={1344}
                  height={768}
                  loading="eager"
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
                <figcaption className="sr-only">Illustration: enter any barcode to instantly identify the country and GS1 Member Organization that issued its prefix — 250+ real prefix ranges.</figcaption>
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
                The Best Free GS1 Prefix Lookup
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Real GS1 prefix data, embedded in your browser, available instantly and forever free.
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
                GS1 Prefix Lookup for Every Industry
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From retail grocery to customs paperwork — identify where any barcode was registered in seconds.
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
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to GS1 prefix lookup">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  GS1 Prefix Lookup: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about barcode prefixes, country codes, and how to identify where any barcode was registered.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a GS1 Prefix?</h3>
                <p>
                  A <strong>GS1 prefix</strong> is the first 3 digits of any barcode. When you look at a barcode on a box of cereal, a bottle of shampoo, or the back of a book, the very first three numbers tell you something useful: <strong>which country or region the barcode was registered in</strong>. That country or region is managed by a local GS1 office. GS1 is the global, non-profit organization that hands out barcode prefixes to companies all over the world. So when you read the first 3 digits, you are reading a small piece of the barcode's origin story. A GS1 prefix lookup is a fast way to turn those three little numbers into a real place name — like France, China, or the United States — and the name of the GS1 member organization that issued it.
                </p>

                <h3>Why Use Our Free GS1 Prefix Lookup?</h3>
                <ul>
                  <li><strong>250+ real prefix ranges:</strong> Our table covers every assigned 3-digit prefix from 000 to 999, including special ranges like 977 for ISSN journals and 978 for ISBN books.</li>
                  <li><strong>Instant results:</strong> The answer appears the moment you type. No clicking, no waiting, no page reloads.</li>
                  <li><strong>100% browser-based:</strong> The entire prefix table is embedded in the page bundle. Your barcode never leaves your device. No server, no API, no tracking.</li>
                  <li><strong>Free forever:</strong> No signup, no credit card, no rate limit. Use it once or one million times — it costs nothing.</li>
                  <li><strong>No signup:</strong> Open the page and start typing. No account, no email, no password to remember.</li>
                </ul>

                <h3>How GS1 Prefixes Work: A Simple Explanation</h3>
                <p>
                  GS1 is a non-profit organization based in Brussels that runs the global barcode system. GS1 does not sell barcodes to companies directly. Instead, it works through <strong>local GS1 Member Organizations</strong> in over 100 countries. Each Member Organization gets its own block of 3-digit prefixes. When a company in that country joins GS1, it gets a company prefix that starts with one of those 3 digits. That is why the first 3 digits point to a country — they were assigned to a country's GS1 office.
                </p>
                <p>
                  For example, the prefix range <strong>000-019</strong> belongs to GS1 US (United States), <strong>300-379</strong> belongs to GS1 France, and <strong>690-699</strong> belongs to GS1 China. Some prefixes are reserved for special uses: <strong>978 and 979</strong> are for books (called Bookland), <strong>977</strong> is for magazines and journals (ISSN), and <strong>020-029</strong> is for in-store use only (like loose fruit weighed at the checkout).
                </p>

                <h3>Step-by-Step: Using the GS1 Prefix Lookup</h3>
                <ol>
                  <li><strong>Type or paste any barcode</strong> into the lookup box above. EAN-13, EAN-8, UPC-A, GTIN-14, SSCC-18, or ISBN-13 all work.</li>
                  <li><strong>Watch the prefix get highlighted</strong> as you type. The tool reads the first 3 digits in real time.</li>
                  <li><strong>Read the country and GS1 Member Organization</strong> that issued the prefix. The result card shows both.</li>
                  <li><strong>Optionally cross-link</strong> to our <a href="/barcode-validator/">barcode validator</a> to confirm the check digit, or our <a href="/gs1-check-digit/">check digit calculator</a> to build a new barcode.</li>
                </ol>

                <h3>Real-World Examples of GS1 Prefixes</h3>
                <p>
                  Here are three real barcodes you can find in stores right now:
                </p>
                <ul>
                  <li><strong>Nutella (3017620422003):</strong> The first 3 digits are <strong>301</strong>, which falls in the 300-379 range. That means it was registered with <strong>GS1 France</strong>. (Nutella is made by Ferrero, an Italian company, but Ferrero registered this product code in France.)</li>
                  <li><strong>Coca-Cola can (5449000000996):</strong> The first 3 digits are <strong>544</strong>, which falls in the 540-549 range. That block belongs to <strong>GS1 Belgium &amp; Luxembourg</strong>. (The Coca-Cola Company is American, but this specific barcode was registered in Belgium for the European market.)</li>
                  <li><strong>Matilda book (9780140328721):</strong> The first 3 digits are <strong>978</strong>, which is the Bookland prefix used for ISBN-13 books. The 978 block is administered by the <strong>International ISBN Agency</strong>, not a country GS1 office.</li>
                </ul>

                <h3>Who Uses a GS1 Prefix Lookup? Industries and Roles</h3>
                <p>
                  A barcode prefix identifier is useful in many fields:
                </p>
                <ul>
                  <li><strong>Retail &amp; Grocery:</strong> Buyers check where a product was registered before stocking it. A 690 prefix on a shampoo might raise questions about sourcing.</li>
                  <li><strong>Customs &amp; Import:</strong> Inspectors spot-check barcodes against shipping paperwork. A mismatch between the prefix and the declared origin is a red flag.</li>
                  <li><strong>Books &amp; Publishing:</strong> Librarians and booksellers confirm a 978/979 ISBN is legitimate and identify the registration group.</li>
                  <li><strong>Logistics:</strong> Warehouse managers spot SSCC-18 shipping labels (prefix 000-019 is common for US shippers) and route them correctly.</li>
                  <li><strong>Consumer Trust:</strong> Shoppers check a 544 prefix on a "Made in USA" claim. If the prefix says Belgium, the label might be misleading — this is how parallel-import detection works.</li>
                </ul>

                <h3>GS1 Prefix Glossary: Key Terms Explained</h3>
                <dl>
                  <dt><strong>GS1 Prefix</strong></dt>
                  <dd>The first 3 digits of an EAN/UPC/GTIN barcode. They identify which GS1 Member Organization issued the company prefix.</dd>
                  <dt><strong>EAN-13</strong></dt>
                  <dd>The 13-digit European Article Number, used worldwide outside North America for retail products. The first 3 digits are the GS1 prefix.</dd>
                  <dt><strong>UPC-A</strong></dt>
                  <dd>The 12-digit Universal Product Code, used mostly in the US and Canada. The first digit is the number system; the next digits include the company prefix.</dd>
                  <dt><strong>Bookland (978/979)</strong></dt>
                  <dd>Special GS1 prefixes reserved for ISBN-13 books under the International ISBN Agency. 978 was the original; 979 was added as ISBN-10 ran out of numbers.</dd>
                  <dt><strong>ISSN (977)</strong></dt>
                  <dd>The International Standard Serial Number — a barcode prefix reserved for serial publications like journals, magazines, and newspapers.</dd>
                  <dt><strong>GS1 Member Organization</strong></dt>
                  <dd>A local, non-profit GS1 office in a country or region (like GS1 US, GS1 France, GS1 China). They issue company prefixes to local businesses.</dd>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <ul>
                  <li><strong>Enter digits only.</strong> Don't paste the hyphens from an ISBN like 978-0-14-032872-1. The lookup reads the first 3 numeric characters.</li>
                  <li><strong>Remember prefix ≠ country of manufacture.</strong> A 000 prefix means the barcode was registered in the US, not that the product was made in the US.</li>
                  <li><strong>Know the special prefixes.</strong> 977 is for journals, 978/979 is for books, 020-029 is in-store only, and 981-984 are for coupons. Don't treat them as country codes.</li>
                  <li><strong>Use the cross-link tools.</strong> After the prefix lookup, validate the full barcode with our barcode validator to confirm the check digit is correct.</li>
                  <li><strong>Save the result.</strong> Screenshot or copy the result card if you need it for a customs form, an audit, or a shopping list.</li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <ul>
                  <li><strong>Confusing prefix with country of manufacture.</strong> A Coca-Cola can with a 544 prefix is not "made in Belgium." The prefix only tells you where the barcode was registered — the syrup could be made anywhere.</li>
                  <li><strong>Assuming 020-029 is a real country.</strong> It isn't. That range is reserved for in-store use (like loose produce weighed at the checkout). Every grocery store uses these numbers differently.</li>
                  <li><strong>Thinking 979 is only books.</strong> The 979 prefix covers both ISBN-13 books (979-1 through 979-9) and ISMN music scores (979-0). Don't assume a 979 barcode is automatically a book.</li>
                  <li><strong>Forgetting that prefixes can be reassigned.</strong> GS1 occasionally reassigns unused prefix ranges. Our table is current, but always cross-check with the official GS1 list for brand-new allocations.</li>
                </ul>

                <h3>GS1 Prefix Lookup vs Other Methods</h3>
                <p>
                  You could buy a paid GS1 company prefix database subscription for hundreds of dollars a year. Those services give you the full company-prefix table (not just the 3-digit prefix), but they are overkill for someone who just wants to know "what country is this barcode from?" Our free GS1 prefix lookup gives you the country and Member Organization instantly, with no contract, no rate limit, and no signup.
                </p>
                <p>
                  You could also Google the prefix and sift through Wikipedia or random forum posts. That works, but it takes 30 seconds and you can never be sure the page you found is up to date. Our tool embeds the full official 250+ entry table from GS1 Global Office, so the answer is one keystroke away and always accurate. The difference between this tool and Wikipedia is the difference between a calculator and a math textbook — same data, much faster.
                </p>

                <h3>Ready to Look Up a Barcode?</h3>
                <p>
                  You now know what a GS1 prefix is, how it works, what the special ranges mean, and how to avoid the common mistakes. The lookup tool above is ready whenever you are — type any EAN-13, UPC-A, ISBN-13, GTIN-14, or SSCC-18 and you'll see the country and Member Organization in milliseconds. It's free, private, and never expires. <a href="#tool">Jump back to the lookup tool above ↑</a>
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
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">Ready to Identify a Barcode&apos;s Origin?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no rate limit. 250+ real GS1 prefix ranges. 100% browser-based lookup.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Search className="h-4 w-4" />
              Open the Lookup Tool
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              Want more?{' '}
              <a
                href="/barcode-lookup/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Look up the full product
              </a>{' '}
              &middot;{' '}
              <a
                href="/check-digit-calculator/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Validate the check digit
              </a>{' '}
              &middot;{' '}
              <a
                href="/barcode-validator/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Run the barcode validator
              </a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
