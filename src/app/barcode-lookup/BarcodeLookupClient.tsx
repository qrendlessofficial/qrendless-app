'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  Search,
  Loader2,
  Copy,
  Check,
  Package,
  Tag,
  Building2,
  ListTree,
  ShoppingCart,
  Package2,
  Boxes,
  BookOpen,
  Pill,
  Truck,
  AlertCircle,
  ArrowRight,
  Zap,
  Shield,
  Star,
  Database,
  History,
  Trash2,
  Sparkles,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Types ────────────────────────────────────────────────────────────────
interface ProductResult {
  barcode: string;
  productName?: string;
  brand?: string;
  categories?: string;
  imageUrl?: string;
  quantity?: string;
  ingredients?: string;
  nutriscore?: string;
  ecoscore?: string;
  source: string;
}

interface HistoryEntry {
  barcode: string;
  found: boolean;
  productName?: string;
  brand?: string;
  imageUrl?: string;
  timestamp: number;
}

// ─── Marketing data ───────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Database, label: 'OpenFoodFacts API', detail: 'Free public database' },
  { icon: Shield, label: '100% Browser-Based', detail: 'No server logging' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever' },
  { icon: Zap, label: 'Instant Results', detail: 'Name, brand, image' },
];

const FEATURE_CARDS = [
  {
    icon: Zap,
    title: 'Instant Product Lookup',
    desc: 'Enter a UPC, EAN, or ISBN barcode number and get product details in milliseconds — name, brand, category, image, ingredients.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Database,
    title: 'OpenFoodFacts Database',
    desc: 'Queries the free OpenFoodFacts public database of millions of food and grocery products. No API key, no rate limit, no cost.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Shield,
    title: '100% Private',
    desc: 'Your barcode lookup runs in your browser. The request goes straight to OpenFoodFacts — we do not proxy or log any of your queries.',
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: History,
    title: 'Recent Lookups',
    desc: 'The last 10 barcodes you searched are saved in your browser as a clickable history so you can re-view results without re-querying.',
    color: 'from-teal-600 to-teal-500',
  },
];

const HOW_IT_WORKS = [
  {
    icon: Search,
    title: '1. Enter Your Barcode',
    desc: 'Type or paste any UPC-A, UPC-E, EAN-13, EAN-8, or ISBN-13 barcode number. Dashes and spaces are stripped automatically.',
  },
  {
    icon: Database,
    title: '2. Browser Queries OpenFoodFacts',
    desc: 'Your browser fetches the product record directly from the world.openfoodfacts.org REST API. No middleman, no logging.',
  },
  {
    icon: Package,
    title: '3. View Product Details',
    desc: 'Get the product name, brand, categories, quantity, ingredients, nutrition and eco scores, plus the product image — ready to copy.',
  },
];

const USE_CASES = [
  { icon: ShoppingCart, name: 'Retail & Grocery', desc: 'Look up any product in your pantry or shelf to instantly get its name, brand, category, and image.' },
  { icon: Package2, name: 'Inventory Reconciliation', desc: 'Match a scanned EAN-13 or UPC-A against the OpenFoodFacts database to verify product identity during cycle counts.' },
  { icon: BookOpen, name: 'Books (ISBN)', desc: 'ISBN-13 barcodes (starting with 978 or 979) return book titles, publishers, and category information instantly.' },
  { icon: Pill, name: 'Healthcare & Pharma', desc: 'Identify OTC and supplement products by their GTIN. Cross-reference ingredients and nutrition data for safety checks.' },
  { icon: Truck, name: 'Shipping & Receiving', desc: 'Verify incoming shipments by scanning the ITF-14 or GS1-128 carton barcode against a public product database.' },
  { icon: Boxes, name: 'Warehouse Audits', desc: 'Quickly identify unlabelled stock — scan the EAN-13, look it up, and copy the product name straight into your inventory sheet.' },
];

const FAQ_ITEMS = [
  {
    q: 'What barcode formats does the lookup support?',
    a: 'UPC-A (12 digits), UPC-E, EAN-13 (13 digits), EAN-8, and ISBN-13 (978/979 prefix). Any numeric GTIN-8 / GTIN-12 / GTIN-13 barcode will work — dashes and spaces are stripped automatically before the query.',
  },
  {
    q: 'Where does the product data come from?',
    a: 'OpenFoodFacts — a free, open, collaborative database of food products from around the world. The lookup hits their public REST API at world.openfoodfacts.org directly from your browser.',
  },
  {
    q: 'Why does my barcode return "no product found"?',
    a: 'OpenFoodFacts focuses on food, grocery, and supplement products. Non-food items (electronics, books without ISBN food entries, industrial parts) are usually not in the database. For books, try an ISBN-13 lookup; for general items, search the UPC on Amazon or Google Shopping.',
  },
  {
    q: 'Is my barcode data private?',
    a: 'Yes. The lookup request goes directly from your browser to world.openfoodfacts.org. We do not proxy, log, or store the barcodes you search. Recent lookups are stored only in your browser\'s local React state (cleared on page reload).',
  },
  {
    q: 'Can I look up multiple barcodes at once?',
    a: 'This tool is designed for single lookups. The last 10 barcodes are kept as a clickable history so you can re-view results without re-querying. For batch barcode generation or scanning, try our Bulk Barcode Generator or Barcode Scanner.',
  },
  {
    q: 'How accurate is the product information?',
    a: 'OpenFoodFacts is a community-maintained database. Coverage and freshness vary by region — European grocery products are especially well-represented. Always verify critical data (allergens, ingredients) against the product label itself.',
  },
];

// ─── Component ────────────────────────────────────────────────────────────
export default function BarcodeLookupClient() {
  const [barcode, setBarcode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProductResult | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Strip dashes, spaces, and common ISBN hyphens; keep digits only
  const cleanBarcode = useCallback((raw: string): string => {
    return raw.replace(/[^0-9]/g, '');
  }, []);

  // Validate barcode format (UPC-A=12, EAN-13=13, EAN-8=8, ISBN-13=13, GTIN-14=14)
  const isValidBarcode = useCallback((raw: string): boolean => {
    const cleaned = cleanBarcode(raw);
    if (!/^\d+$/.test(cleaned)) return false;
    return [8, 11, 12, 13, 14].includes(cleaned.length);
  }, [cleanBarcode]);

  const pushHistory = useCallback((entry: HistoryEntry) => {
    setHistory((prev) => {
      // dedupe by barcode (move to front)
      const filtered = prev.filter((h) => h.barcode !== entry.barcode);
      return [entry, ...filtered].slice(0, 10);
    });
  }, []);

  const handleLookup = useCallback(
    async (overrideBarcode?: string) => {
      const raw = overrideBarcode ?? barcode;
      const cleaned = cleanBarcode(raw);

      if (!isValidBarcode(cleaned)) {
        setError(
          'Invalid barcode format. Enter a valid UPC-A (12 digits), EAN-13 (13 digits), EAN-8, ISBN-13, or GTIN-14 numeric barcode.',
        );
        setResult(null);
        setNotFound(false);
        return;
      }

      // Abort any in-flight request
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);
      setResult(null);
      setNotFound(false);

      try {
        const resp = await fetch(
          `https://world.openfoodfacts.org/api/v0/product/${cleaned}.json`,
          { signal: controller.signal },
        );
        if (!resp.ok) {
          throw new Error(`Network error: HTTP ${resp.status}`);
        }
        const json = (await resp.json()) as {
          status?: number;
          product?: {
            product_name?: string;
            product_name_en?: string;
            generic_name?: string;
            brands?: string;
            categories?: string;
            image_url?: string;
            image_front_url?: string;
            quantity?: string;
            ingredients_text?: string;
            nutriscore_grade?: string;
            ecoscore_grade?: string;
          };
        };

        if (json.status !== 1 || !json.product) {
          setNotFound(true);
          pushHistory({
            barcode: cleaned,
            found: false,
            timestamp: Date.now(),
          });
          return;
        }

        const p = json.product;
        const productName = p.product_name || p.product_name_en || p.generic_name || '';
        const product: ProductResult = {
          barcode: cleaned,
          productName: productName || undefined,
          brand: p.brands?.split(',')[0]?.trim() || undefined,
          categories: p.categories,
          imageUrl: p.image_front_url || p.image_url,
          quantity: p.quantity,
          ingredients: p.ingredients_text,
          nutriscore: p.nutriscore_grade,
          ecoscore: p.ecoscore_grade,
          source: 'OpenFoodFacts',
        };
        setResult(product);
        pushHistory({
          barcode: cleaned,
          found: true,
          productName: product.productName,
          brand: product.brand,
          imageUrl: product.imageUrl,
          timestamp: Date.now(),
        });
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
        setError(
          e instanceof Error
            ? `Lookup failed: ${e.message}. Check your network connection and try again.`
            : 'Lookup failed. Check your network connection and try again.',
        );
      } finally {
        setLoading(false);
        abortRef.current = null;
      }
    },
    [barcode, cleanBarcode, isValidBarcode, pushHistory],
  );

  const handleCopy = useCallback(async () => {
    if (!result) return;
    const lines = [
      `Barcode: ${result.barcode}`,
      result.productName ? `Product: ${result.productName}` : '',
      result.brand ? `Brand: ${result.brand}` : '',
      result.quantity ? `Quantity: ${result.quantity}` : '',
      result.categories ? `Categories: ${result.categories}` : '',
      result.ingredients ? `Ingredients: ${result.ingredients}` : '',
      result.nutriscore ? `Nutri-Score: ${result.nutriscore.toUpperCase()}` : '',
      result.ecoscore ? `Eco-Score: ${result.ecoscore.toUpperCase()}` : '',
      `Source: ${result.source}`,
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  }, [result]);

  const handleHistoryClick = useCallback(
    (h: HistoryEntry) => {
      setBarcode(h.barcode);
      // Defer to allow state to settle
      setTimeout(() => handleLookup(h.barcode), 0);
    },
    [handleLookup],
  );

  const clearHistory = useCallback(() => setHistory([]), []);

  // Cleanup any in-flight request on unmount
  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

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
                    OpenFoodFacts API
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Free · No Signup
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-300/90 font-semibold">
                    <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Instant Results
                  </span>
                </div>
              </div>

              {/* Headline */}
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">
                Free Barcode Lookup
              </h1>

              {/* Subtitle */}
              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Enter any UPC, EAN, or ISBN barcode number to instantly fetch product details —
                name, brand, category, image, ingredients. 100% browser-based, no signup.
              </p>

              {/* Stats row */}
              <div className="hidden lg:grid mt-6 pt-4 border-t border-white/10 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">∞</span>
                  <span className="text-[10px] text-white/60">Unlimited Lookups</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">100%</span>
                  <span className="text-[10px] text-white/60">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">5</span>
                  <span className="text-[10px] text-white/60">Barcode Formats</span>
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
            SECTION 3: LOOKUP TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" id="lookup-tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Lookup Tool
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Search a Barcode Number
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Enter a UPC-A, EAN-13, EAN-8, or ISBN-13 numeric barcode. Dashes and spaces are stripped automatically.
                </p>
              </div>

              <Card className="border-border/40 shadow-sm">
                <CardContent className="p-4 sm:p-6">
                  {/* Input row */}
                  <div className="space-y-3">
                    <Label htmlFor="barcode-input" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <Search className="h-4 w-4" /> Barcode Number
                    </Label>
                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-2.5">
                      <Input
                        id="barcode-input"
                        value={barcode}
                        onChange={(e) => setBarcode(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !loading) handleLookup();
                        }}
                        placeholder="e.g. 3017620422003 (EAN-13) or 037000284278 (UPC-A)"
                        className="text-sm h-12 font-mono flex-1"
                        inputMode="numeric"
                        autoComplete="off"
                        spellCheck={false}
                      />
                      <Button
                        onClick={() => handleLookup()}
                        disabled={loading || !barcode.trim()}
                        className="h-12 px-6 font-semibold"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" /> Looking up…
                          </>
                        ) : (
                          <>
                            <Search className="h-4 w-4 mr-2" /> Lookup
                          </>
                        )}
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <span className="text-[10px] text-muted-foreground self-center mr-1">Try:</span>
                      {[
                        { label: 'Nutella', code: '3017620422003' },
                        { label: 'Coca-Cola', code: '5449000000996' },
                        { label: 'Evian', code: '3274010001088' },
                      ].map((ex) => (
                        <button
                          key={ex.code}
                          type="button"
                          onClick={() => {
                            setBarcode(ex.code);
                            setTimeout(() => handleLookup(ex.code), 0);
                          }}
                          className="px-2 py-0.5 rounded-md bg-muted/40 hover:bg-primary/10 hover:text-primary text-[10px] font-medium text-foreground transition-colors"
                        >
                          {ex.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Error */}
                  {error && (
                    <div className="mt-4 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/40 dark:bg-red-950/30 p-3">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">{error}</p>
                      </div>
                    </div>
                  )}

                  {/* Not found */}
                  {notFound && !loading && !error && (
                    <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/30 p-4">
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-amber-900 dark:text-amber-200 mb-1">
                            No product found for this barcode.
                          </p>
                          <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                            This may be a non-food product or the barcode is not in the OpenFoodFacts database.
                            Try searching the same barcode on Amazon, Google Shopping, or a dedicated UPC database —
                            books with ISBN-13 (starting 978/979) can be looked up via the ISBN service.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Result */}
                  {result && !loading && !error && !notFound && (
                    <div className="mt-5 rounded-xl border border-border bg-card overflow-hidden">
                      <div className="flex flex-col sm:flex-row gap-4 p-4 sm:p-5">
                        {/* Image */}
                        {result.imageUrl && (
                          <div className="shrink-0 mx-auto sm:mx-0">
                            <img
                              src={result.imageUrl}
                              alt={result.productName || `Product ${result.barcode}`}
                              className="w-32 h-32 sm:w-36 sm:h-36 object-contain rounded-lg border border-border bg-white"
                              loading="lazy"
                            />
                          </div>
                        )}
                        {/* Details */}
                        <div className="flex-1 min-w-0">
                          {result.productName ? (
                            <h3 className="text-base sm:text-lg font-bold text-foreground leading-tight">
                              {result.productName}
                            </h3>
                          ) : (
                            <h3 className="text-base sm:text-lg font-bold text-muted-foreground italic">
                              (no product name available)
                            </h3>
                          )}
                          {result.brand && (
                            <p className="mt-1 text-xs sm:text-sm text-muted-foreground flex items-center gap-1.5">
                              <Building2 className="h-3.5 w-3.5 shrink-0" /> {result.brand}
                            </p>
                          )}
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <Badge variant="secondary" className="font-mono text-[10px]">
              <Tag className="h-3 w-3 mr-1" /> {result.barcode}
            </Badge>
                            {result.quantity && (
                              <Badge variant="outline" className="text-[10px]">
                <Package className="h-3 w-3 mr-1" /> {result.quantity}
              </Badge>
                            )}
                            {result.nutriscore && (
                              <Badge
                                className={`text-[10px] font-bold uppercase ${nutriScoreClass(result.nutriscore)}`}
                              >
                                Nutri-Score {result.nutriscore.toUpperCase()}
                              </Badge>
                            )}
                            {result.ecoscore && (
                              <Badge variant="outline" className="text-[10px] uppercase">
                                Eco {result.ecoscore.toUpperCase()}
                              </Badge>
                            )}
                          </div>
                          {result.categories && (
                            <div className="mt-3">
                              <div className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                                <ListTree className="h-3 w-3" /> Categories
                              </div>
                              <p className="text-xs text-muted-foreground leading-relaxed">{result.categories}</p>
                            </div>
                          )}
                          {result.ingredients && (
                            <div className="mt-3">
                              <div className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                                <Sparkles className="h-3 w-3" /> Ingredients
                              </div>
                              <p className="text-xs text-muted-foreground leading-relaxed max-h-40 overflow-y-auto custom-scrollbar pr-2">
                                {result.ingredients}
                              </p>
                            </div>
                          )}
                          <div className="mt-4 flex flex-wrap gap-2 items-center">
                            <Button onClick={handleCopy} variant="default" size="sm">
                              {copied ? (
                                <>
                                  <Check className="h-3.5 w-3.5 mr-1.5" /> Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy Result
                                </>
                              )}
                            </Button>
                            <span className="text-[10px] text-muted-foreground">
                              Source: {result.source}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Recent lookups */}
                  {history.length > 0 && (
                    <div className="mt-5">
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-[10px] font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                          <History className="h-3.5 w-3.5" /> Recent Lookups
                          <span className="text-muted-foreground/60 normal-case font-medium">
                            ({history.length})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={clearHistory}
                          className="text-[10px] text-muted-foreground hover:text-red-600 transition-colors flex items-center gap-1"
                        >
                          <Trash2 className="h-3 w-3" /> Clear
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto custom-scrollbar">
                        {history.map((h) => (
                          <button
                            key={`${h.barcode}-${h.timestamp}`}
                            type="button"
                            onClick={() => handleHistoryClick(h)}
                            className="group inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-border/40 bg-card hover:border-primary/60 hover:bg-primary/5 text-[10px] transition-colors"
                            title={h.found ? h.productName || h.brand || h.barcode : `Not found: ${h.barcode}`}
                          >
                            {h.imageUrl ? (
                              <img
                                src={h.imageUrl}
                                alt=""
                                className="h-4 w-4 rounded object-cover"
                                loading="lazy"
                              />
                            ) : h.found ? (
                              <Package className="h-3 w-3 text-primary" />
                            ) : (
                              <AlertCircle className="h-3 w-3 text-amber-500" />
                            )}
                            <span className="font-mono text-foreground/80 group-hover:text-primary">
                              {h.barcode}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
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
                The Best Free Barcode Lookup
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Look up any product by its barcode number. Free, fast, no signup, no rate limit.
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
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Look Up a Product in 3 Steps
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
            SECTION 6: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Use Cases
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Barcode Lookup for Every Industry
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From grocery shelves to warehouse audits — instantly identify any product by its barcode.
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
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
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
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">Ready to Look Up a Barcode?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no rate limit. UPC, EAN, ISBN lookup powered by OpenFoodFacts. 100% browser-based.
            </p>
            <a
              href="#lookup-tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Search className="h-4 w-4" /> Start Lookup
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              Need to scan first?{' '}
              <a
                href="/barcode-scanner/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Open the Barcode Scanner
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

// Nutri-Score badge color helper
function nutriScoreClass(grade: string): string {
  const g = grade.toLowerCase();
  switch (g) {
    case 'a':
      return 'bg-emerald-600 text-white hover:bg-emerald-600';
    case 'b':
      return 'bg-lime-600 text-white hover:bg-lime-600';
    case 'c':
      return 'bg-yellow-500 text-white hover:bg-yellow-500';
    case 'd':
      return 'bg-orange-500 text-white hover:bg-orange-500';
    case 'e':
      return 'bg-red-500 text-white hover:bg-red-500';
    default:
      return 'bg-muted text-foreground';
  }
}
