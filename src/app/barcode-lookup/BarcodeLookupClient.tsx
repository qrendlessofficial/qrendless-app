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
import { isUrlSafe } from '@/lib/url-validator';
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
  Camera,
  ExternalLink,
  RotateCw,
  AlertTriangle,
  Download,
  ChevronDown,
  ChevronUp,
  Info,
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
  source: 'OpenFoodFacts' | 'Open Library' | string;
  sourceUrl?: string;
  extras?: { label: string; value: string }[];
}

interface HistoryEntry {
  barcode: string;
  found: boolean;
  source?: string;
  productName?: string;
  brand?: string;
  imageUrl?: string;
  timestamp: number;
}

type LookupStatus = 'idle' | 'loading' | 'success' | 'not-found' | 'error';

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
    title: 'Multi-Source Database',
    desc: 'Food and grocery products come from OpenFoodFacts. Books are looked up via the Open Library. UPC-A codes auto-convert to EAN-13.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Shield,
    title: '100% Private',
    desc: 'Your barcode lookup runs in your browser. The request goes straight to the public databases — we do not proxy or log any of your queries.',
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: History,
    title: 'Persistent Recent Lookups',
    desc: 'The last 25 barcodes you searched are saved in your browser localStorage — they survive page reloads so you can re-view results without re-querying.',
    color: 'from-teal-600 to-teal-500',
  },
];

const HOW_IT_WORKS = [
  {
    icon: Search,
    title: '1. Enter Your Barcode',
    desc: 'Type or paste any UPC-A, EAN-13, EAN-8, or ISBN-13 barcode number. Dashes and spaces are stripped automatically. The check digit is validated.',
  },
  {
    icon: Database,
    title: '2. Browser Queries Public APIs',
    desc: 'Your browser fetches the product record directly. Food products hit the world.openfoodfacts.org REST API; books (978/979 prefix) hit Open Library. No middleman.',
  },
  {
    icon: Package,
    title: '3. View Product Details',
    desc: 'Get the product name, brand, categories, quantity, ingredients, nutrition and eco scores, plus the product image — ready to copy or export.',
  },
];

const USE_CASES = [
  { icon: ShoppingCart, name: 'Retail & Grocery', desc: 'Look up any product in your pantry or shelf to instantly get its name, brand, category, and image.' },
  { icon: Package2, name: 'Inventory Reconciliation', desc: 'Match a scanned EAN-13 or UPC-A against the OpenFoodFacts database to verify product identity during cycle counts.' },
  { icon: BookOpen, name: 'Books (ISBN)', desc: 'ISBN-13 barcodes (starting with 978 or 979) are queried against the Open Library database — book title, author, publisher, cover.' },
  { icon: Pill, name: 'Healthcare & Pharma', desc: 'Identify OTC and supplement products by their GTIN. Cross-reference ingredients and nutrition data for safety checks.' },
  { icon: Truck, name: 'Shipping & Receiving', desc: 'Verify incoming shipments by scanning the carton barcode against the OpenFoodFacts public database of food products.' },
  { icon: Boxes, name: 'Warehouse Audits', desc: 'Quickly identify unlabelled stock — scan the EAN-13, look it up, and copy the product name straight into your inventory sheet.' },
];

const FAQ_ITEMS = [
  {
    q: 'What barcode formats does the lookup support?',
    a: 'UPC-A (12 digits), EAN-13 (13 digits), EAN-8 (8 digits), and ISBN-13 (13 digits starting 978 or 979). Any numeric GTIN-8 / GTIN-12 / GTIN-13 barcode will work — dashes and spaces are stripped automatically, and the check digit is validated before the query runs.',
  },
  {
    q: 'Where does the product data come from?',
    a: 'Two public databases, queried in parallel by your browser. Food, grocery, and supplement products come from OpenFoodFacts (world.openfoodfacts.org). Books identified by ISBN-13 (978/979 prefix) come from the Open Library (openlibrary.org). Both are free, public, and CORS-enabled.',
  },
  {
    q: 'Why does my barcode return "no product found"?',
    a: 'OpenFoodFacts focuses on food, grocery, and supplement products. Non-food items (electronics, clothing, hardware) are usually not in the database. For books, make sure you entered the 13-digit ISBN-13 (starting 978 or 979) — the tool will automatically route book lookups to Open Library.',
  },
  {
    q: 'How does the ISBN book lookup work?',
    a: 'When you enter a 13-digit barcode starting with 978 or 979, the tool queries the Open Library Books API for that ISBN. The response includes title, authors, publisher, publish date, page count, cover image, and a link to the Open Library book page.',
  },
  {
    q: 'Is my barcode data private?',
    a: 'Yes. The lookup request goes directly from your browser to world.openfoodfacts.org and openlibrary.org. We do not proxy, log, or store the barcodes you search. Your recent lookup history (last 25 entries) is saved only in your own browser localStorage — never sent to our server.',
  },
  {
    q: 'Can I look up multiple barcodes at once?',
    a: 'This tool is designed for single lookups, but the last 25 barcodes are kept as a clickable history so you can re-view results without re-querying. You can export the entire history as CSV with one click. For batch barcode generation or scanning, try our Bulk Barcode Generator or Barcode Scanner.',
  },
  {
    q: 'How accurate is the product information?',
    a: 'Both OpenFoodFacts and Open Library are community-maintained databases. Coverage and freshness vary by region — European grocery products are especially well-represented in OpenFoodFacts. Always verify critical data (allergens, ingredients) against the product label itself.',
  },
  {
    q: 'What happens if the product image fails to load?',
    a: 'The tool silently replaces broken images with a package placeholder icon — no broken-image icon, no layout shift. The product details remain fully visible and copyable.',
  },
];

// ─── Barcode validation helpers ────────────────────────────────────────────
const VALID_LENGTHS = [8, 11, 12, 13, 14];

function cleanBarcode(raw: string): string {
  return raw.replace(/[^0-9]/g, '');
}

function isIsbn(cleaned: string): boolean {
  return cleaned.length === 13 && (cleaned.startsWith('978') || cleaned.startsWith('979'));
}

function isValidLength(cleaned: string): boolean {
  return VALID_LENGTHS.includes(cleaned.length);
}

/**
 * GTIN/UPC/EAN check digit validation (mod 10, weights 3/1 alternating).
 * Returns true for valid lengths that pass check-digit math; returns true
 * for lengths that don't have a standard check digit (e.g. 11) so we don't
 * block a legitimate lookup on a borderline format.
 */
function checkDigitValid(cleaned: string): boolean {
  if (cleaned.length < 8) return false;
  // 11-digit (UPC-E compressed) doesn't have a standard mod-10 check;
  // we let it through rather than block valid users.
  if (cleaned.length === 11) return true;

  // For GTIN-8/12/13/14 the last digit is the check digit.
  // Compute over the payload digits with weights 3/1 right-to-left
  // (no trailing check digit).
  const payload = cleaned.slice(0, -1);
  const expectedCheck = parseInt(cleaned[cleaned.length - 1], 10);
  let sum = 0;
  let weight = 3;
  for (let i = payload.length - 1; i >= 0; i--) {
    sum += parseInt(payload[i], 10) * weight;
    weight = weight === 3 ? 1 : 3;
  }
  const computed = (10 - (sum % 10)) % 10;
  return computed === expectedCheck;
}

/**
 * Normalize a 12-digit UPC-A to a 13-digit EAN-13 by prefixing 0.
 * OpenFoodFacts accepts both, but canonicalizing makes results consistent.
 */
function toEan13(cleaned: string): string {
  if (cleaned.length === 12) return '0' + cleaned;
  return cleaned;
}

/**
 * Fetch helper with built-in timeout + single retry on transient failures.
 */
async function fetchWithTimeout(
  url: string,
  opts: { method?: string; signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<Response> {
  const { signal, timeoutMs = 8000 } = opts;
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), timeoutMs);

  // Link caller's signal (for component-unmount cancellation) to our timeout controller.
  const onParentAbort = () => timeoutController.abort();
  if (signal) {
    if (signal.aborted) timeoutController.abort();
    else signal.addEventListener('abort', onParentAbort, { once: true });
  }

  try {
    // H1 SECURITY FIX: Validate URL before fetch — prevent SSRF to localhost/private IPs
    if (!isUrlSafe(url)) {
      throw new Error('URL not allowed — internal/private addresses are blocked for security.');
    }
    const resp = await fetch(url, {
      method: opts.method ?? 'GET',
      signal: timeoutController.signal,
      headers: { Accept: 'application/json' },
    });
    return resp;
  } finally {
    clearTimeout(timeoutId);
    if (signal) signal.removeEventListener('abort', onParentAbort);
  }
}

// ─── LocalStorage helpers (SSR-safe) ───────────────────────────────────────
const HISTORY_KEY = 'qrep:barcode-lookup:history:v1';
const MAX_HISTORY = 25;

function loadHistory(): HistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Filter to plausible-shape entries and cap.
    return parsed
      .filter(
        (e): e is HistoryEntry =>
          e &&
          typeof e === 'object' &&
          typeof e.barcode === 'string' &&
          typeof e.timestamp === 'number' &&
          typeof e.found === 'boolean',
      )
      .slice(0, MAX_HISTORY);
  } catch {
    return [];
  }
}

function saveHistory(entries: HistoryEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY)));
  } catch {
    // Quota exceeded or storage disabled — ignore.
  }
}

// ─── Nutri-Score badge color ───────────────────────────────────────────────
function nutriScoreClass(grade: string): string {
  const g = (grade || '').toLowerCase();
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

// ─── Component ────────────────────────────────────────────────────────────
export default function BarcodeLookupClient() {
  const [barcode, setBarcode] = useState('');
  const [status, setStatus] = useState<LookupStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [result, setResult] = useState<ProductResult | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [copied, setCopied] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [ingredientsExpanded, setIngredientsExpanded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [historyImageErrors, setHistoryImageErrors] = useState<Set<string>>(new Set());

  const abortRef = useRef<AbortController | null>(null);

  // Hydrate history from localStorage on mount (client-only).
  useEffect(() => {
    setHistory(loadHistory());
    setHydrated(true);
  }, []);

  // Persist history to localStorage whenever it changes (after hydration).
  useEffect(() => {
    if (hydrated) saveHistory(history);
  }, [history, hydrated]);

  // Cancel any in-flight request on unmount.
  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  // Reset image-error state whenever the displayed barcode changes.
  useEffect(() => {
    setImageError(false);
    setIngredientsExpanded(false);
  }, [result?.barcode]);

  const pushHistory = useCallback((entry: HistoryEntry) => {
    setHistory((prev) => {
      // Dedupe by barcode (move to front, keep most recent).
      const filtered = prev.filter((h) => h.barcode !== entry.barcode);
      return [entry, ...filtered].slice(0, MAX_HISTORY);
    });
  }, []);

  /**
   * Primary lookup pipeline:
   *  1. Validate format → if invalid, set error + return.
   *  2. Validate check digit → if invalid, show a warning but proceed.
   *  3. If ISBN-13 (978/979) → query Open Library.
   *  4. Else → query OpenFoodFacts (UPC-A auto-prefixed to EAN-13).
   *  5. On network error → retry once.
   *  6. On not-found → push to history as not-found, show amber banner.
   */
  const performLookup = useCallback(
    async (rawBarcode: string) => {
      const cleaned = cleanBarcode(rawBarcode);

      if (!cleaned) {
        setStatus('error');
        setError('Please enter a barcode number to look up.');
        setResult(null);
        return;
      }

      if (!isValidLength(cleaned)) {
        setStatus('error');
        setError(
          `Invalid barcode length (${cleaned.length} digit${cleaned.length === 1 ? '' : 's'}). Enter a valid UPC-A (12 digits), EAN-13 (13 digits), EAN-8 (8 digits), or ISBN-13 (13 digits starting 978 or 979).`,
        );
        setResult(null);
        return;
      }

      // Check digit warning (non-blocking).
      if (!checkDigitValid(cleaned)) {
        setWarning(
          'The check digit on this barcode does not validate. The lookup will still run, but the barcode may have been entered or scanned incorrectly.',
        );
      } else {
        setWarning(null);
      }

      // Cancel any in-flight request.
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setStatus('loading');
      setError(null);
      setResult(null);
      setImageError(false);

      const isbnMode = isIsbn(cleaned);

      try {
        let product: ProductResult | null = null;
        let lastError: Error | null = null;

        if (isbnMode) {
          product = await lookupIsbn(cleaned, controller.signal).catch((e) => {
            lastError = e instanceof Error ? e : new Error(String(e));
            return null;
          });
        } else {
          product = await lookupOpenFoodFacts(cleaned, controller.signal).catch((e) => {
            lastError = e instanceof Error ? e : new Error(String(e));
            return null;
          });
        }

        // If first attempt failed with a transient network error, retry once.
        if (product === null && lastError && !controller.signal.aborted) {
          const transient = isTransientError(lastError);
          if (transient) {
            product = isbnMode
              ? await lookupIsbn(cleaned, controller.signal).catch(() => null)
              : await lookupOpenFoodFacts(cleaned, controller.signal).catch(() => null);
          }
        }

        if (controller.signal.aborted) return;

        if (product) {
          setStatus('success');
          setResult(product);
          pushHistory({
            barcode: cleaned,
            found: true,
            source: product.source,
            productName: product.productName,
            brand: product.brand,
            imageUrl: product.imageUrl,
            timestamp: Date.now(),
          });
        } else if (lastError) {
          setStatus('error');
          setError(friendlyErrorMessage(lastError, isbnMode ? 'Open Library' : 'OpenFoodFacts'));
        } else {
          setStatus('not-found');
          pushHistory({
            barcode: cleaned,
            found: false,
            timestamp: Date.now(),
          });
        }
      } catch (e) {
        if ((e as Error)?.name === 'AbortError') return;
        setStatus('error');
        setError(
          e instanceof Error
            ? `Lookup failed: ${e.message}. Check your network connection and try again.`
            : 'Lookup failed. Check your network connection and try again.',
        );
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }
    },
    [pushHistory],
  );

  const handleLookup = useCallback(
    (overrideBarcode?: string) => {
      void performLookup(overrideBarcode ?? barcode);
    },
    [barcode, performLookup],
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
      ...(result.extras ?? []).map((e) => `${e.label}: ${e.value}`),
      `Source: ${result.source}`,
      result.sourceUrl ? `Source URL: ${result.sourceUrl}` : '',
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API may be unavailable (older browsers / iframe).
      // Fall back to a temporary textarea + execCommand.
      try {
        const ta = document.createElement('textarea');
        ta.value = lines.join('\n');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      } catch {
        // give up silently
      }
    }
  }, [result]);

  const handleHistoryClick = useCallback(
    (h: HistoryEntry) => {
      setBarcode(h.barcode);
      void performLookup(h.barcode);
    },
    [performLookup],
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    setHistoryImageErrors(new Set());
  }, []);

  const exportHistoryCsv = useCallback(() => {
    if (history.length === 0) return;
    const rows = [
      ['Barcode', 'Found', 'Source', 'Product Name', 'Brand', 'Timestamp'],
      ...history.map((h) => [
        h.barcode,
        h.found ? 'Yes' : 'No',
        h.source ?? '',
        (h.productName ?? '').replace(/"/g, '""'),
        (h.brand ?? '').replace(/"/g, '""'),
        new Date(h.timestamp).toISOString(),
      ]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${cell}"`).join(','))
      .join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `barcode-history-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [history]);

  const toggleHistoryImageError = useCallback((key: string) => {
    setHistoryImageErrors((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  }, []);

  // ─── Derived display state ───────────────────────────────────────────────
  const loading = status === 'loading';
  const showResult = status === 'success' && result && !error;
  const showNotFound = status === 'not-found' && !loading && !error;
  const showError = status === 'error' && !!error;
  const ingredientsLong = useMemo(
    () => !!result?.ingredients && result.ingredients.length > 280,
    [result?.ingredients],
  );
  const ingredientsDisplay = useMemo(() => {
    if (!result?.ingredients) return '';
    if (ingredientsLong && !ingredientsExpanded) {
      return result.ingredients.slice(0, 280) + '…';
    }
    return result.ingredients;
  }, [result?.ingredients, ingredientsLong, ingredientsExpanded]);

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
                    OpenFoodFacts · Open Library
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
                name, brand, category, image, ingredients. Food via OpenFoodFacts, books via Open Library. 100% browser-based, no signup.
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
                  <span className="text-lg font-bold text-white tabular-nums">4</span>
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
                  Enter a UPC-A, EAN-13, EAN-8, or ISBN-13 numeric barcode. Dashes and spaces are stripped, the check digit is validated, food products hit OpenFoodFacts, books (978/979) hit Open Library.
                </p>
              </div>

              <Card className="border-border/40 shadow-sm">
                <CardContent className="p-4 sm:p-6">
                  {/* Input row */}
                  <div className="space-y-3">
                    <Label
                      htmlFor="barcode-input"
                      className="text-xs font-bold text-foreground flex items-center gap-1.5"
                    >
                      <Search className="h-4 w-4" /> Barcode Number
                    </Label>
                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-2.5">
                      <Input
                        id="barcode-input"
                        value={barcode}
                        onChange={(e) => setBarcode(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !loading) {
                            e.preventDefault();
                            handleLookup();
                          }
                        }}
                        placeholder="e.g. 3017620422003 (Nutella · EAN-13) or 9780140328721 (ISBN-13)"
                        className="text-sm h-12 font-mono flex-1"
                        inputMode="numeric"
                        autoComplete="off"
                        spellCheck={false}
                        disabled={loading}
                        aria-describedby="barcode-hint"
                      />
                      <Button
                        onClick={() => handleLookup()}
                        disabled={loading || !barcode.trim()}
                        className="h-12 px-6 font-semibold"
                        aria-label="Look up barcode"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" aria-hidden="true" /> Looking up…
                          </>
                        ) : (
                          <>
                            <Search className="h-4 w-4 mr-2" aria-hidden="true" /> Lookup
                          </>
                        )}
                      </Button>
                    </div>
                    <div
                      id="barcode-hint"
                      className="flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground"
                    >
                      <span className="inline-flex items-center gap-1">
                        <Info className="h-3 w-3" aria-hidden="true" />
                        Press <kbd className="px-1 py-0.5 rounded bg-muted border border-border/40 text-[10px] font-mono">Enter</kbd> to search
                      </span>
                      <span className="hidden sm:inline text-muted-foreground/40">·</span>
                      <a
                        href="/barcode-scanner/"
                        className="inline-flex items-center gap-1 text-primary/80 hover:text-primary no-underline"
                      >
                        <Camera className="h-3 w-3" aria-hidden="true" /> Scan with camera
                      </a>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <span className="text-[10px] text-muted-foreground self-center mr-1">Try:</span>
                      {[
                        { label: 'Nutella · EAN-13', code: '3017620422003' },
                        { label: 'Coca-Cola · EAN-13', code: '5449000000996' },
                        { label: 'Evian · EAN-13', code: '3274010001088' },
                        { label: 'Matilda · ISBN-13', code: '9780140328721' },
                      ].map((ex) => (
                        <button
                          key={ex.code}
                          type="button"
                          onClick={() => {
                            setBarcode(ex.code);
                            void performLookup(ex.code);
                          }}
                          disabled={loading}
                          className="px-2 py-0.5 rounded-md bg-muted/40 hover:bg-primary/10 hover:text-primary disabled:opacity-50 disabled:cursor-not-allowed text-[10px] font-medium text-foreground transition-colors"
                        >
                          {ex.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Check-digit warning */}
                  {warning && !loading && (
                    <div className="mt-4 rounded-lg border border-yellow-200 bg-yellow-50 dark:border-yellow-900/40 dark:bg-yellow-950/30 p-3">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <p className="text-xs text-yellow-800 dark:text-yellow-200 leading-relaxed">{warning}</p>
                      </div>
                    </div>
                  )}

                  {/* Error */}
                  {showError && (
                    <div className="mt-4 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/40 dark:bg-red-950/30 p-3" role="alert">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="flex-1">
                          <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">{error}</p>
                          <button
                            type="button"
                            onClick={() => handleLookup()}
                            className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 dark:text-red-300 hover:text-red-900 dark:hover:text-red-100 transition-colors"
                          >
                            <RotateCw className="h-3 w-3" aria-hidden="true" /> Retry lookup
                        </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Not found */}
                  {showNotFound && (
                    <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/30 p-4" role="status">
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-amber-900 dark:text-amber-200 mb-1">
                            No product found for barcode {barcode.trim() ? cleanBarcode(barcode) : ''}.
                          </p>
                          <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                            This may be a non-food product or the barcode is not in the OpenFoodFacts / Open Library database.
                            For books, ensure you entered the 13-digit ISBN-13 (starting 978 or 979). For other items,
                            try searching the same barcode on Amazon, Google Shopping, or a dedicated UPC database.
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleLookup()}
                              className="h-8 text-[11px]"
                            >
                              <RotateCw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" /> Retry
                            </Button>
                            <a
                              href={`https://www.google.com/search?q=${encodeURIComponent(cleanBarcode(barcode))}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 h-8 px-3 text-[11px] font-medium rounded-md border border-border bg-background hover:bg-accent no-underline"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Search Google
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Loading skeleton */}
                  {loading && (
                    <div className="mt-5 rounded-xl border border-border bg-card overflow-hidden" role="status" aria-live="polite">
                      <div className="flex flex-col sm:flex-row gap-4 p-4 sm:p-5">
                        <div className="shrink-0 mx-auto sm:mx-0 w-32 h-32 sm:w-36 sm:h-36 rounded-lg bg-muted/60 animate-pulse" />
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="h-5 w-3/4 rounded bg-muted/60 animate-pulse" />
                          <div className="h-3 w-1/3 rounded bg-muted/50 animate-pulse" />
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            <div className="h-5 w-24 rounded bg-muted/50 animate-pulse" />
                            <div className="h-5 w-16 rounded bg-muted/40 animate-pulse" />
                          </div>
                          <div className="h-2 w-full rounded bg-muted/40 animate-pulse mt-3" />
                          <div className="h-2 w-5/6 rounded bg-muted/40 animate-pulse" />
                          <div className="h-2 w-2/3 rounded bg-muted/40 animate-pulse" />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Result */}
                  {showResult && result && (
                    <div className="mt-5 rounded-xl border border-border bg-card overflow-hidden" role="region" aria-label="Product details">
                      <div className="flex flex-col sm:flex-row gap-4 p-4 sm:p-5">
                        {/* Image (with onError fallback to Package icon) */}
                        {result.imageUrl && !imageError ? (
                          <div className="shrink-0 mx-auto sm:mx-0">
                            <img
                              src={result.imageUrl}
                              alt={result.productName || `Product ${result.barcode}`}
                              className="w-32 h-32 sm:w-36 sm:h-36 object-contain rounded-lg border border-border bg-white"
                              loading="lazy"
                              onError={() => setImageError(true)}
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        ) : (
                          <div className="shrink-0 mx-auto sm:mx-0">
                            <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-lg border border-border bg-muted/40 flex items-center justify-center">
                              <Package className="h-12 w-12 sm:h-14 sm:w-14 text-muted-foreground/60" aria-hidden="true" />
                            </div>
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
                              <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {result.brand}
                            </p>
                          )}
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <Badge variant="secondary" className="font-mono text-[10px]">
                              <Tag className="h-3 w-3 mr-1" aria-hidden="true" /> {result.barcode}
                            </Badge>
                            {result.quantity && (
                              <Badge variant="outline" className="text-[10px]">
                                <Package className="h-3 w-3 mr-1" aria-hidden="true" /> {result.quantity}
                              </Badge>
                            )}
                            {result.nutriscore && (
                              <Badge
                                className={`text-[10px] font-bold uppercase ${nutriScoreClass(result.nutriscore)}`}
                                title="Nutri-Score (nutrition quality, A=best E=worst)"
                              >
                                Nutri-Score {result.nutriscore.toUpperCase()}
                              </Badge>
                            )}
                            {result.ecoscore && (
                              <Badge variant="outline" className="text-[10px] uppercase" title="Eco-Score (environmental impact)">
                                Eco {result.ecoscore.toUpperCase()}
                              </Badge>
                            )}
                            <Badge variant="outline" className="text-[10px]" title="Data source">
                              <Database className="h-3 w-3 mr-1" aria-hidden="true" /> {result.source}
                            </Badge>
                          </div>
                          {result.categories && (
                            <div className="mt-3">
                              <div className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                                <ListTree className="h-3 w-3" aria-hidden="true" /> Categories
                              </div>
                              <p className="text-xs text-muted-foreground leading-relaxed">{result.categories}</p>
                            </div>
                          )}
                          {result.ingredients && (
                            <div className="mt-3">
                              <div className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                                <Sparkles className="h-3 w-3" aria-hidden="true" /> Ingredients
                              </div>
                              <p className="text-xs text-muted-foreground leading-relaxed max-h-40 overflow-y-auto custom-scrollbar pr-2 whitespace-pre-line">
                                {ingredientsDisplay}
                              </p>
                              {ingredientsLong && (
                                <button
                                  type="button"
                                  onClick={() => setIngredientsExpanded((v) => !v)}
                                  className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-primary hover:underline"
                                >
                                  {ingredientsExpanded ? (
                                    <>Show less <ChevronUp className="h-3 w-3" aria-hidden="true" /></>
                                  ) : (
                                    <>Show full ingredients <ChevronDown className="h-3 w-3" aria-hidden="true" /></>
                                  )}
                                </button>
                              )}
                            </div>
                          )}
                          {result.extras && result.extras.length > 0 && (
                            <div className="mt-3">
                              <div className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                                <Info className="h-3 w-3" aria-hidden="true" /> Details
                              </div>
                              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                                {result.extras.map((e) => (
                                  <div key={e.label} className="flex justify-between gap-2 text-[11px]">
                                    <dt className="text-muted-foreground">{e.label}:</dt>
                                    <dd className="text-foreground font-medium text-right">{e.value}</dd>
                                  </div>
                                ))}
                              </dl>
                            </div>
                          )}
                          <div className="mt-4 flex flex-wrap gap-2 items-center">
                            <Button onClick={handleCopy} variant="default" size="sm">
                              {copied ? (
                                <>
                                  <Check className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" /> Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" /> Copy Result
                                </>
                              )}
                            </Button>
                            {result.sourceUrl && (
                              <a
                                href={result.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 h-8 px-3 text-[11px] font-medium rounded-md border border-border bg-background hover:bg-accent no-underline"
                              >
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> View on {result.source}
                              </a>
                            )}
                            <a
                              href="/barcode-scanner/"
                              className="inline-flex items-center gap-1.5 h-8 px-3 text-[11px] font-medium rounded-md text-primary hover:bg-primary/10 no-underline"
                            >
                              <Camera className="h-3.5 w-3.5" aria-hidden="true" /> Scan another
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Recent lookups */}
                  {hydrated && history.length > 0 && (
                    <div className="mt-5">
                      <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                        <div className="text-[10px] font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                          <History className="h-3.5 w-3.5" aria-hidden="true" /> Recent Lookups
                          <span className="text-muted-foreground/60 normal-case font-medium">
                            ({history.length}{history.length >= MAX_HISTORY ? ' max' : ''})
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={exportHistoryCsv}
                            className="text-[10px] text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
                            aria-label="Export history as CSV"
                          >
                            <Download className="h-3 w-3" aria-hidden="true" /> Export CSV
                          </button>
                          <button
                            type="button"
                            onClick={clearHistory}
                            className="text-[10px] text-muted-foreground hover:text-red-600 transition-colors flex items-center gap-1"
                            aria-label="Clear recent lookups"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" /> Clear
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto custom-scrollbar" role="list">
                        {history.map((h) => {
                          const errKey = `${h.barcode}-${h.timestamp}`;
                          const showImg = !!h.imageUrl && !historyImageErrors.has(errKey);
                          return (
                            <button
                              key={errKey}
                              type="button"
                              onClick={() => handleHistoryClick(h)}
                              disabled={loading}
                              className="group inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-border/40 bg-card hover:border-primary/60 hover:bg-primary/5 disabled:opacity-50 disabled:cursor-not-allowed text-[10px] transition-colors"
                              title={
                                h.found
                                  ? h.productName || h.brand || h.barcode
                                  : `Not found: ${h.barcode}`
                              }
                              role="listitem"
                            >
                              {showImg ? (
                                <img
                                  src={h.imageUrl}
                                  alt={h.productName || ''}
                                  className="h-4 w-4 rounded object-cover"
                                  loading="lazy"
                                  onError={() => toggleHistoryImageError(errKey)}
                                  referrerPolicy="no-referrer"
                                />
                              ) : h.found ? (
                                <Package className="h-3 w-3 text-primary" aria-hidden="true" />
                              ) : (
                                <AlertCircle className="h-3 w-3 text-amber-500" aria-hidden="true" />
                              )}
                              <span className="font-mono text-foreground/80 group-hover:text-primary">
                                {h.barcode}
                              </span>
                              {h.source && (
                                <span className="hidden sm:inline text-[8px] uppercase text-muted-foreground/70">
                                  {h.source === 'OpenFoodFacts' ? 'OFF' : h.source === 'Open Library' ? 'ISBN' : h.source}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3.5: HERO IMAGE (Google Discover friendly)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background" aria-label="Barcode lookup illustration">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl mx-auto">
              <figure className="rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted/20">
                <img
                  src="/images/barcode-tools/barcode-lookup.png"
                  alt="Free barcode lookup tool finding product information from EAN-13, UPC-A, ISBN — OpenFoodFacts and Open Library database search online"
                  width={1344}
                  height={768}
                  loading="eager"
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
                <figcaption className="sr-only">Illustration: type any EAN-13, UPC-A, or ISBN barcode to instantly look up the product or book — OpenFoodFacts for food products, Open Library for ISBN books.</figcaption>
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
                The Best Free Barcode Lookup
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Look up any product by its barcode number — food, grocery, supplements, or books. Free, fast, no signup, no rate limit.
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
                From grocery shelves to warehouse audits and library catalogs — instantly identify any product by its barcode.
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
            SECTION 6.5: A-TO-Z GUIDE (long-form SEO content for AdSense)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to barcode lookup">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Barcode Lookup: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about barcode lookup, product search, and how to identify products from barcodes online.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
                <p>
                  Have you ever scanned a barcode on a product and wondered what it actually means? A barcode is just a number that a computer can read fast. But the number alone does not tell you the product name, brand, or picture. That is where a <strong>barcode lookup</strong> tool helps. You type the barcode number, and the tool finds the product for you. This guide explains everything in simple words — from what a barcode lookup is, to real examples, key terms, tips, and mistakes to avoid.
                </p>

                <h3>What Is a Barcode Lookup?</h3>
                <p>
                  A <strong>barcode lookup</strong> means typing a barcode number into a tool that searches a database and tells you what product or book that barcode belongs to. The number on a barcode (like <em>3017620422003</em>) is unique to one product. When you enter it in a lookup tool, the tool asks a public database, &quot;What product has this number?&quot; and shows you the answer with the name, brand, picture, and other details.
                </p>
                <p>
                  Think of it like searching a phone number to find out who it belongs to. The barcode is the &quot;phone number&quot; of a product. The lookup tool is like a phone book that finds the matching name and details. If the number is in the phone book, you get a name and address. If the barcode is in the database, you get a product name, brand, picture, and other useful details.
                </p>

                <h3>Why Use Our Free Barcode Lookup?</h3>
                <p>Here is what makes this barcode lookup tool easy and useful:</p>
                <ul>
                  <li><strong>Two databases in one tool:</strong> it searches <strong>OpenFoodFacts</strong> for food and grocery products, and <strong>Open Library</strong> for books. You do not need to switch sites.</li>
                  <li><strong>No signup needed:</strong> you do not have to make an account, give an email, or log in. Just open the page and type.</li>
                  <li><strong>100% browser-based:</strong> the tool runs in your browser. There is no app to install.</li>
                  <li><strong>Free forever:</strong> you can look up as many barcodes as you want, with no cost and no rate limit.</li>
                  <li><strong>History saved locally:</strong> your last 25 lookups are saved on your own device, so you can re-check them later without searching again.</li>
                </ul>

                <h3>How Barcode Lookup Works: A Simple Explanation</h3>
                <p>
                  When you type a barcode number and click <strong>Look up</strong>, the tool does three simple things. First, it cleans the number by removing dashes and spaces. Then it checks the last digit (the <em>check digit</em>) to make sure the barcode is valid. Finally, it sends the clean number to one of two free public databases.
                </p>
                <p>
                  If the barcode starts with <strong>978</strong> or <strong>979</strong> (the ISBN book prefix), the tool asks the <strong>Open Library</strong> API. Open Library is a free, open catalog of books. It sends back the book title, author, publisher, cover image, page count, and publish date.
                </p>
                <p>
                  For any other barcode (UPC-A, EAN-13, or EAN-8), the tool asks the <strong>OpenFoodFacts</strong> API. OpenFoodFacts is a free database of food, grocery, and supplement products from around the world. It returns the product name, brand, category, image, quantity, ingredients, nutrition score, and eco score.
                </p>
                <p>
                  The tool then shows all this info in a clean card. Your barcode never passes through our server — the request goes straight from your browser to the database. That keeps your lookups private.
                </p>

                <h3>Step-by-Step: Using the Barcode Lookup</h3>
                <p>Here is how to use the tool, step by step:</p>
                <ol>
                  <li><strong>Type or paste the barcode number</strong> into the input box. You can paste the full 12 or 13 digits, with or without dashes. The tool strips extra characters.</li>
                  <li><strong>Click the Look up button.</strong> The tool cleans the number, checks the check digit, and sends the query to the right database.</li>
                  <li><strong>See the product or book details.</strong> Within a few seconds, a card appears with the name, brand or author, category, image, ingredients, and nutrition score (for food) or page count and publish date (for books).</li>
                  <li><strong>Save it to history.</strong> The lookup is added to your recent history (last 25). You can re-open any past result, export all history as a CSV, or clear it any time.</li>
                </ol>

                <h3>Real-World Examples of Barcode Lookup</h3>
                <p>To see how it works, here are three real barcodes you can try right now:</p>
                <ul>
                  <li><strong>Nutella Hazelnut Spread (EAN-13: 3017620422003)</strong> — typing this barcode returns a Ferrero hazelnut cocoa spread. You will see the brand (Ferrero), category, ingredients, nutrition score, and a picture of the jar.</li>
                  <li><strong>Coca-Cola Can (EAN-13: 5449000000996)</strong> — this is the Belgian Coca-Cola EAN-13. The lookup shows the brand (Coca-Cola), the category (beverages), the quantity (330 ml), and nutrition details.</li>
                  <li><strong>Matilda by Roald Dahl (ISBN-13: 9780140328721)</strong> — because this starts with 978, the tool routes the lookup to Open Library. You get the book title (<em>Matilda</em>), author (Roald Dahl), publisher (Puffin), cover image, publish date, and page count.</li>
                </ul>
                <p>Try these barcodes yourself in the tool above to see the full result cards.</p>

                <h3>Who Uses a Barcode Lookup? Industries and Roles</h3>
                <p>A barcode lookup is useful for many people and jobs:</p>
                <ul>
                  <li><strong>Consumers and shoppers</strong> — check a product name, brand, or ingredients before buying, especially when the label is in a foreign language.</li>
                  <li><strong>Retail and price comparison</strong> — compare the same product across stores by barcode, since the same item has the same EAN everywhere.</li>
                  <li><strong>Libraries and bookstores</strong> — quickly find a book by scanning or typing the ISBN, see the author and cover, and check stock.</li>
                  <li><strong>Customs and product verification</strong> — verify that a product matches its declared barcode at the border or in a quality audit.</li>
                  <li><strong>Dietitians and nutritionists</strong> — pull the nutrition score, ingredients list, and eco score for a food product directly from OpenFoodFacts.</li>
                </ul>

                <h3>Barcode Lookup Glossary: Key Terms Explained</h3>
                <p>Here is a quick glossary of words you will see when doing barcode lookup:</p>
                <dl>
                  <dt><strong>Lookup</strong></dt>
                  <dd>The act of searching a barcode number in a database to find the matching product or book.</dd>
                  <dt><strong>OpenFoodFacts</strong></dt>
                  <dd>A free, open, public database of food, grocery, and supplement products from around the world. Visit at world.openfoodfacts.org.</dd>
                  <dt><strong>Open Library</strong></dt>
                  <dd>A free, open, public catalog of books. It is run by the Internet Archive and lives at openlibrary.org.</dd>
                  <dt><strong>EAN-13</strong></dt>
                  <dd>The 13-digit European Article Number used on products worldwide. The first 3 digits are a country/GS1 prefix, the next 9 are the company and item, and the last digit is a check digit.</dd>
                  <dt><strong>ISBN-13</strong></dt>
                  <dd>The 13-digit International Standard Book Number used on books since 2007. It always starts with the prefix 978 or 979.</dd>
                  <dt><strong>Product Information</strong></dt>
                  <dd>The bundle of details a lookup returns — name, brand, category, image, quantity, ingredients, nutrition score, or for books: title, author, publisher, cover, and publish date.</dd>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Use these tips to look up barcodes faster and more accurately:</p>
                <ul>
                  <li><strong>Type all 13 digits for EAN-13</strong> (or 12 for UPC-A). If you skip the last check digit, the lookup may fail the validation step.</li>
                  <li><strong>Use the ISBN-13 for books</strong> (starts with 978 or 979). Older ISBN-10 numbers are not directly searched, but you can usually find the ISBN-13 printed next to the barcode on the back cover.</li>
                  <li><strong>Check the GS1 prefix first.</strong> The first 3 digits tell you the country or use. For example, 300–379 is France, 400–440 is Germany, 978–979 is a book (ISBN).</li>
                  <li><strong>Save useful lookups to history.</strong> If you look up the same product often, just click it in the history list instead of typing the number again.</li>
                  <li><strong>Cross-verify with multiple sources.</strong> For critical use, check the same barcode on Amazon, the brand&rsquo;s own website, or a second barcode database, to confirm the product matches.</li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>Here are mistakes people often make when using a barcode lookup, and how to avoid them:</p>
                <ul>
                  <li><strong>Typing too few digits.</strong> If you paste only 11 digits of a 12-digit UPC-A, the check digit will fail and the lookup will say invalid. Always copy the full number.</li>
                  <li><strong>Using the wrong prefix (EAN vs UPC).</strong> A UPC-A has 12 digits and is used mostly in the USA and Canada. An EAN-13 has 13 digits and is used everywhere else. The tool auto-converts UPC-A to EAN-13 by adding a leading 0, so just paste what you have.</li>
                  <li><strong>Confusing lookup with validation.</strong> Validation only tells you &quot;the check digit is correct.&quot; Lookup tells you &quot;this barcode belongs to product X.&quot; Use the <a href="/barcode-validator/" className="text-primary underline underline-offset-2 hover:text-primary/80">Barcode Validator</a> if you only need to check the check digit.</li>
                  <li><strong>Expecting every barcode to be in the database.</strong> OpenFoodFacts covers food, grocery, and supplements — not electronics, clothing, or hardware. If your barcode returns no result, the product may simply not be in the free database. Try Amazon or Google Shopping for non-food items.</li>
                </ul>

                <h3>Barcode Lookup vs Other Methods</h3>
                <p>
                  There are a few other ways to find a product from a barcode. You can search the number on Google, but the results are often noisy — forum posts, eBay listings, and PDFs that mention the number in passing. You can use a paid barcode database like <strong>Barcode Index</strong> or <strong>UPCitemdb</strong>, but those charge a monthly fee, cap your daily lookups, or show only a partial preview until you pay. You can also type the barcode into Amazon, but Amazon only returns results for products it sells.
                </p>
                <p>
                  Our free barcode lookup tool is different. It hits two trusted public databases (OpenFoodFacts and Open Library) directly from your browser. There is no signup, no API key, no daily cap, and no paywall. The result card shows the full product info, the source database, and a link to the original record so you can verify everything. For food, grocery, supplements, and books, this free tool covers most daily needs. For non-food items, you can pair it with a regular Google search.
                </p>
                <p>
                  In short: paid databases give you breadth (electronics, clothing, hardware) for a fee, while our free tool gives you depth on food and books at zero cost. For most shoppers, students, librarians, and dietitians, that is exactly the trade-off that makes sense.
                </p>

                <h3>Ready to Look Up a Barcode?</h3>
                <p>
                  You now know what a barcode lookup is, how it works, who uses it, what to type, what to avoid, and how it compares to other methods. The tool above is free, browser-based, and ready to use. Just type any UPC-A, EAN-13, EAN-8, or ISBN-13 barcode and click Look up. Your result appears in a few seconds.
                </p>
                <p>
                  <a href="#lookup-tool" className="text-primary font-semibold underline underline-offset-2 hover:text-primary/80">Jump back to the lookup tool above &uarr;</a>
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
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
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">Ready to Look Up a Barcode?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no rate limit. UPC, EAN, ISBN lookup powered by OpenFoodFacts and Open Library. 100% browser-based.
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

// ─── Lookup implementations ────────────────────────────────────────────────

/**
 * Query OpenFoodFacts for a UPC-A / EAN-13 / EAN-8 / GTIN-14 barcode.
 * UPC-A (12-digit) is normalized to EAN-13 (13-digit with leading 0).
 * Returns null when the product is not found (status !== 1 or no payload).
 */
async function lookupOpenFoodFacts(cleaned: string, signal: AbortSignal): Promise<ProductResult | null> {
  const ean = toEan13(cleaned);
  const url = `https://world.openfoodfacts.org/api/v0/product/${ean}.json`;
  const resp = await fetchWithTimeout(url, { signal, timeoutMs: 8000 });
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} from OpenFoodFacts`);
  }
  const json = (await resp.json()) as {
    status?: number;
    code?: string;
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
  if (json.status !== 1 || !json.product) return null;

  const p = json.product;
  const productName = p.product_name || p.product_name_en || p.generic_name || '';
  const brand = p.brands?.split(',')[0]?.trim();
  const product: ProductResult = {
    barcode: cleaned,
    productName: productName || undefined,
    brand: brand || undefined,
    categories: p.categories,
    imageUrl: p.image_front_url || p.image_url,
    quantity: p.quantity,
    ingredients: p.ingredients_text,
    nutriscore: p.nutriscore_grade,
    ecoscore: p.ecoscore_grade,
    source: 'OpenFoodFacts',
    sourceUrl: `https://world.openfoodfacts.org/product/${ean}`,
  };
  return product;
}

/**
 * Query the Open Library Books API for an ISBN-13 barcode.
 * Returns null when the ISBN is not in Open Library.
 */
async function lookupIsbn(cleaned: string, signal: AbortSignal): Promise<ProductResult | null> {
  const url = `https://openlibrary.org/api/books?bibkeys=ISBN:${cleaned}&format=json&jscmd=data`;
  const resp = await fetchWithTimeout(url, { signal, timeoutMs: 8000 });
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} from Open Library`);
  }
  const json = (await resp.json()) as Record<string, OpenLibBook>;
  const key = `ISBN:${cleaned}`;
  const book = json[key];
  if (!book) return null;

  const authors = Array.isArray(book.authors)
    ? book.authors.map((a) => a?.name).filter(Boolean).join(', ')
    : '';
  const publishers = Array.isArray(book.publishers)
    ? book.publishers.map((p) => p?.name).filter(Boolean).join(', ')
    : '';
  const cover = book.cover?.medium || book.cover?.large || book.cover?.small || book.cover?.small;
  const extras: { label: string; value: string }[] = [];
  if (book.publish_date) extras.push({ label: 'Published', value: book.publish_date });
  if (book.number_of_pages) extras.push({ label: 'Pages', value: String(book.number_of_pages) });
  if (book.physical_dimensions) extras.push({ label: 'Dimensions', value: book.physical_dimensions });
  if (book.weight) extras.push({ label: 'Weight', value: book.weight });

  const product: ProductResult = {
    barcode: cleaned,
    productName: book.title || undefined,
    brand: publishers || undefined,
    categories: book.subjects?.map((s) => s?.name).filter(Boolean).join(', ') || undefined,
    imageUrl: cover || undefined,
    quantity: undefined,
    ingredients: undefined,
    source: 'Open Library',
    sourceUrl: book.url || `https://openlibrary.org/isbn/${cleaned}`,
    extras,
  };

  // Reuse the "brand" field label as "Author(s)" if we have authors.
  if (authors) product.brand = authors;

  return product;
}

interface OpenLibBook {
  url?: string;
  key?: string;
  title?: string;
  authors?: { url?: string; name?: string }[];
  publishers?: { name?: string }[];
  publish_places?: { name?: string }[];
  publish_date?: string;
  cover?: { small?: string; medium?: string; large?: string };
  number_of_pages?: number;
  weight?: string;
  physical_dimensions?: string;
  subjects?: { name?: string; url?: string }[];
}

/**
 * Heuristic: was the error transient (network/timeout) — worth retrying once?
 */
function isTransientError(e: Error): boolean {
  const msg = (e.message || '').toLowerCase();
  if (msg.includes('aborted')) return false;
  if (msg.includes('http 5')) return true; // 5xx server errors
  if (msg.includes('network') || msg.includes('fetch') || msg.includes('timeout')) return true;
  if (msg.includes('failed to fetch')) return true;
  return false;
}

/**
 * Translate a raw fetch/Abort error into a clear, user-facing message that
 * names the upstream source and explains *why* the lookup failed (timeout,
 * offline, server error) without leaking raw stack-trace text.
 */
function friendlyErrorMessage(e: Error, source: string): string {
  const msg = (e.message || '').toLowerCase();
  // Timeout / abort (our fetchWithTimeout fires AbortController after 8s).
  if (msg.includes('aborted') || msg.includes('timeout') || msg.includes('timed out')) {
    return `The ${source} database did not respond in time. Please check your internet connection and try again.`;
  }
  // 5xx upstream errors are usually transient.
  if (/http 5\d\d/.test(msg)) {
    return `The ${source} database is having a temporary problem (server error). Please try again in a moment.`;
  }
  // 4xx upstream errors (other than 404, which we already map to not-found) are usually permanent.
  if (/http 4\d\d/.test(msg)) {
    return `The ${source} database rejected the request (HTTP error). The barcode may be invalid or the service may be temporarily unavailable.`;
  }
  // Network-level failure (DNS, offline, CORS, refused).
  if (msg.includes('failed to fetch') || msg.includes('network')) {
    return `We couldn't reach the ${source} database. You may be offline, the network may be blocking the request, or the service may be down. Please check your connection and try again.`;
  }
  // Fallback — still include the raw error for transparency, but framed.
  return `We couldn't complete the lookup against ${source} right now. Please try again. (Detail: ${e.message || 'unknown error'})`;
}
