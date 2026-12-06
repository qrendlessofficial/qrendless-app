'use client';

/**
 * QREndless — Premium AdSense-Approval Footer
 *
 * Redesigned with:
 * - Brand + About section with trust badges
 * - Tools navigation (7 tools)
 * - QR Categories (top 8 active categories that navigate to QR Generator)
 * - Blog & Resources (helpful articles / guides)
 * - Share & Connect (social sharing, link copy)
 * - Legal links (Privacy Policy, Terms of Service, Cookie Policy, Disclaimer)
 * - Contact information
 * - Copyright notice
 * - All legal pages rendered in full-screen overlay (no routing needed)
 * - Dark/light mode support
 * - Responsive design
 */

import { useSyncExternalStore, useState, Children, isValidElement, cloneElement } from 'react';
import { isGDPRRegionSync } from '@/lib/geo-detect';
import { CATEGORIES } from '@/lib/qr-categories';
import {
  QrCode,
  Shield,
  Lock,
  Mail,
  Globe,
  FileText,
  Scale,
  Cookie,
  AlertCircle,
  ScanLine,
  Layers,
  Palette,
  Sparkles,
  Code2,
  ShieldCheck,
  ChevronRight,
  BookOpen,
  Lightbulb,
  Download,
  Zap,
  Heart,
  Eraser,
  Barcode,
  Search,
  FileDown,
  Pencil,
  // ── Icons for the 7 new Tier 1 barcode compliance & utility tools (Sep 2026) ──
  Calculator,
  Package,
  Link2,
  Gauge,
  MapPin,
  // ── Icons for the 5 image tools (Image Resizer category) ──
  Maximize,
  Crop,
  RotateCw,
  FileCode,
  FileType,
  Unlock,
  Hash,
  Droplets,
  ArrowUpDown,
  Trash2,
  FlipHorizontal,
  Images,
  Minimize2,
  Merge,
  Scissors,
  FileImage,
  Info,
  LayoutGrid,
  // ── Icons for the 6 new image tools (Pixel/BW/Blur/Upscaler/Oil/Image-to-PDF) ──
  Grid3x3,
  Contrast,
  Aperture,
  ZoomIn,
  Brush,
  // ── Icons for the 3 new batch-7 PDF tools (pdf-to-markdown, pdf-extract-pages, pdf-add-text) ──
  Type,
  FileInput,
  Braces,
  // ── Icons for the 15 new generator tools ──
  KeyRound,
  Fingerprint,
  AlignLeft,
  Blend,
  Square,
  Binary,
  Database,
  Bot,
  Tag,
  Link,
  Pipette,
  Camera,
  // ── Icons for the 15 new calculator tools ──
  Percent,
  FunctionSquare,
  DollarSign,
  Landmark,
  TrendingUp,
  Receipt,
  BadgePercent,
  Divide,
  GraduationCap,
  CalendarDays,
  Ruler,
  BarChart3,
  // ── Icons for the 12 more calculator tools ──
  PiggyBank,
  Car,
  Wallet,
  Hammer,
  Clock,
  Fuel,
  Sigma,
  Activity,
  Archive,
  ArrowLeftRight,
  ArrowRightLeft,
  ArrowUp,
  Atom,
  Award,
  Banknote,
  Beaker,
  Boxes,
  Briefcase,
  Building,
  Building2,
  CalendarRange,
  Circle,
  CircleDot,
  ClipboardList,
  Cloud,
  Coins,
  Columns2,
  Combine,
  CreditCard,
  Factory,
  FlaskConical,
  Gamepad2,
  GitCompare,
  Grid3X3,
  HardHat,
  Home,
  Hourglass,
  House,
  Languages,
  Leaf,
  LineChart,
  ListOrdered,
  Maximize2,
  Moon,
  MoveVertical,
  Network,
  PercentCircle,
  RefreshCcw,
  RefreshCw,
  Repeat,
  Route,
  Scan,
  ScrollText,
  Settings,
  Shapes,
  ShoppingBag,
  Shuffle,
  Sliders,
  SlidersHorizontal,
  Spline,
  SplitSquareHorizontal,
  Stamp,
  Sun,
  Table2,
  Thermometer,
  TrendingDown,
  Truck,
  Users,
  Warehouse,
  Weight,
  Wifi,
  Wrench,

} from '@/components/shared/sprite-icons';
import { Separator } from '@/components/ui/separator';
import { useLegalDialog } from '@/components/qr/LegalPageDialog';
import LegalPageOverlay from '@/components/qr/LegalPageDialog';
import { getCategorySlugById } from '@/lib/category-seo-config';

// ─── Footer Data ───────────────────────────────────────────────────────────

// Legal pages are now rendered via full-screen LegalPageOverlay from LegalPageDialog.tsx

const TOOLS_LIST = [
  { icon: QrCode, label: 'QR Generator', mode: 'single' as const },
  { icon: Layers, label: 'Bulk QR', mode: 'bulk' as const },
  { icon: Palette, label: 'Customize', mode: 'customize' as const },
  { icon: ScanLine, label: 'Scanner', mode: 'scanner' as const },
  { icon: Sparkles, label: 'Enhancer', mode: 'converter' as const },
  { icon: Code2, label: 'Decoder', mode: 'decoder' as const },
  { icon: ShieldCheck, label: 'Expiry Checker', mode: 'expiry' as const },
];

// Top 8 popular categories for footer (excluding Customize QR id=39)
const FOOTER_CATEGORIES = CATEGORIES.filter((c) => c.id !== 39 && c.active).slice(0, 8);

const TOOL_HREF: Record<string, string> = {
  single: '/qr-generator/',
  bulk: '/bulk-qr/',
  customize: '/qr-customize/',
  scanner: '/qr-scanner/',
  converter: '/qr-enhancer/',
  decoder: '/qr-decoder/',
  expiry: '/qr-expiry-checker/',
};

const LEGAL_HREF: Record<string, string> = {
  about: '/about/',
  contact: '/contact/',
  privacy: '/privacy/',
  terms: '/terms/',
  disclaimer: '/disclaimer/',
  cookies: '/cookies/',
};

const BLOG_POSTS = [
  { icon: Lightbulb, title: 'How QR Codes Work', desc: 'Learn the science behind QR code scanning and generation', slug: 'how-qr-codes-work' },
  { icon: Zap, title: '10 Ways to Use QR for Business', desc: 'Boost engagement with smart QR strategies', slug: '10-ways-qr-for-business' },
  { icon: BookOpen, title: 'QR Code Error Correction', desc: 'Understand L, M, Q, H levels for reliable scanning', slug: 'qr-code-error-correction' },
  { icon: Shield, title: 'Is Your QR Code Secure?', desc: 'Best practices for safe QR code sharing', slug: 'is-your-qr-code-secure' },
  { icon: Heart, title: 'Creative QR Code Designs', desc: 'Stand out with branded QR codes that get scanned', slug: 'creative-qr-code-designs' },
];



// ─── ExpandableUl — capped link list with in-place "+N more tools" expander ──
// Owner request: long categories must stay SIMPLE single-column lists that end
// aligned with the other columns; a "+N more" control gives access to the rest.
// ZERO-SEO-HARM: every <li>/<a> stays in the DOM at all times (collapsed items
// are only visually hidden via the `hidden` class — the standard accordion
// pattern big sites use; crawlers index the full link set exactly as before).
function ExpandableUl({ groupKey, cap = 10, unit = 'tools', children }: {
  groupKey: string;
  cap?: number;
  unit?: string;
  children: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const items = Children.toArray(children);
  const over = items.length > cap;
  return (
    <>
      <ul id={`footer-group-${groupKey}`} className="space-y-1.5 sm:space-y-2" role="list">
        {items.map((child, i) =>
          i >= cap && !expanded && isValidElement(child)
            ? cloneElement(child as React.ReactElement<{ className?: string }>, { className: 'hidden' })
            : child
        )}
      </ul>
      {over && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-controls={`footer-group-${groupKey}`}
          className="group flex items-center gap-1 text-[11px] sm:text-xs font-medium text-primary hover:text-primary/80 transition-colors min-h-[44px] sm:min-h-[28px] bg-transparent border-0 p-0 cursor-pointer"
        >
          <ChevronRight className={`h-2.5 w-2.5 transition-transform ${expanded ? 'rotate-90' : ''}`} />
          {expanded ? 'Show less' : `+${items.length - cap} more ${unit}`}
        </button>
      )}
    </>
  );
}

// ─── Main PremiumFooter Component ──────────────────────────────────────────

const emptySubscribe = () => () => {};

export default function PremiumFooter() {
  const { page: legalPage, open: legalOpen, openPage: openLegalPage, close: closeLegalPage } = useLegalDialog();

  // ── Google CMP revocation entrypoint (replaces the pre-Task-39 Cookie Settings button) ──
  // Only rendered for GDPR-region visitors (EU/EEA/UK/CH). The qrendless-country cookie is
  // set by the Cloudflare edge middleware, so useSyncExternalStore reads it client-side only
  // (server snapshot = false → no hydration mismatch).
  const showPrivacyOptions = useSyncExternalStore(
    emptySubscribe,
    () => isGDPRRegionSync() === true,
    () => false
  );
  const openPrivacyOptions = () => {
    // Google's documented API to reopen the consent message (Privacy & messaging / AdSense tag)
    const fc = (window as unknown as { googlefc?: { showRevocationMessage?: () => void } }).googlefc;
    if (fc && typeof fc.showRevocationMessage === 'function') {
      fc.showRevocationMessage();
    }
  };

  // PERF (audit H-1): the old handleCategoryClick (dead code — footer category
  // links are plain <a href> tags) was the ONLY reason this file imported
  // qr-store, which transitively pulled qr-types.ts (~129 KB gz) into the
  // footer chunk on 65+ pages (every calculator, legal page, etc.). Removing
  // the dead handler + import drops that weight from all those routes.



  return (
    <>
      <footer className="bg-card border-t border-border/70 mt-auto" role="contentinfo">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">

          {/* ═══════════════════════════════════════════════════════════════════
              TOP LINKS — 3 balanced bands (header/footer alignment fix)
              Mobile: 2-col grid
              Tablet+: 6-col grid (brand spans 2)
          ═══════════════════════════════════════════════════════════════════ */}
          {/* ═══════════════════════════════════════════════════════════════════
              BAND 1 — Brand + Tools + Categories + Blog + Services/Legal
              Desktop: 6 cols (brand spans 2). Mobile: 2 cols (brand full row).
              Column heights are balanced: 7 / 10 / 9 / ~11 rows.
          ═══════════════════════════════════════════════════════════════════ */}
          <div className="py-8 sm:py-10 lg:py-12 grid grid-cols-2 lg:grid-cols-6 gap-6 sm:gap-8 lg:gap-6">

            {/* ── Column 1: Brand & About (spans 2) ── */}
            {/* ── Column 1: Brand & About (spans 2) ── */}
            <div className="col-span-2 sm:col-span-2 lg:col-span-2">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
                  <QrCode className="h-4 w-4 text-primary-foreground" />
                </div>
                <span className="text-base font-bold tracking-[-0.03em] text-foreground">QREndless</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-xs sm:max-w-sm mb-4">
                The most comprehensive free QR code toolkit on the web. Generate, customize, scan,
                enhance, and decode — all 100% browser-based with zero data uploads.
              </p>
              {/* Trust badges */}
              <div className="flex flex-wrap gap-2 mb-4">
                <div className="flex items-center gap-1.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 rounded-full px-2.5 py-1.5 sm:py-1 border border-emerald-200/50 dark:border-emerald-800/50 min-h-[44px] sm:min-h-[28px]">
                  <Shield className="h-3 w-3" />
                  Zero-Upload
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 rounded-full px-2.5 py-1.5 sm:py-1 border border-emerald-200/50 dark:border-emerald-800/50 min-h-[44px] sm:min-h-[28px]">
                  <Lock className="h-3 w-3" />
                  Client-Side
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 rounded-full px-2.5 py-1.5 sm:py-1 border border-emerald-200/50 dark:border-emerald-800/50 min-h-[44px] sm:min-h-[28px]">
                  <Globe className="h-3 w-3" />
                  Works Offline
                </div>
              </div>
              {/* Social — Reddit (only official channel) — placed with the brand
                  logo & intro text (moved from the bottom legal bar) */}
              <div className="flex items-center gap-2.5">
                <a
                  href="https://www.reddit.com/user/qrendless/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="QREndless on Reddit"
                  className="inline-flex h-11 w-11 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                    <path d="M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z" />
                  </svg>
                </a>
                <span className="text-[11px] text-muted-foreground leading-snug">Follow us on Reddit</span>
              </div>
            </div>

            {/* ── Column 2: Tools ── */}
            {/* ── Column 2: Tools ── */}
            <div>
              <h3 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-foreground mb-3">
                Tools
              </h3>
              <ul className="space-y-1.5 sm:space-y-2" role="list">
                {TOOLS_LIST.map((tool) => (
                  <li key={tool.mode}>
                    <a
                      href={TOOL_HREF[tool.mode]}
                      className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px]"
                    >
                      <ChevronRight className="h-2.5 w-2.5 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                      {tool.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* ── Column 3: QR Categories ── */}
            {/* ── Column 3: QR Categories ── */}
            <div>
              <h3 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-foreground mb-3">
                Categories
              </h3>
              <ul className="space-y-1.5 sm:space-y-2" role="list">
                {FOOTER_CATEGORIES.map((cat) => (
                  <li key={cat.id}>
                    <a
                      href={`/qr-generator/${getCategorySlugById(cat.id) || ''}/`}
                      className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px]"
                    >
                      <span className="text-[13px] leading-none shrink-0">{cat.icon}</span>
                      {/* min-w-0: flex items default to min-width:auto — without it
                          the nowrap truncate span ("Health & Emergency Info" etc.)
                          keeps its full text as min-content and pushes the footer
                          column 7px past the viewport on 390px phones. */}
                      <span className="truncate min-w-0">{cat.name}</span>
                    </a>
                  </li>
                ))}
                <li>
                  <a
                    href="/qr-generator/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-primary font-medium hover:text-primary/80 transition-colors min-h-[44px] sm:min-h-[28px]"
                  >
                    <span className="text-[13px] leading-none shrink-0">📂</span>
                    All 38 Categories
                  </a>
                </li>
              </ul>
            </div>

            {/* ── Column 4: Blog & Resources ── */}
            {/* ── Column 4: Blog & Resources ── */}
            <div>
              <h3 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-foreground mb-3">
                Blog & Resources
              </h3>
              <ul className="space-y-2.5 sm:space-y-3" role="list">
                {/* Blog home — opens the main /blog/ listing (not a single post).
                    Placed first so clicking "Blog" under "Blog & Resources" lands on
                    https://qrendless.pro/blog/ simply, instead of a direct article. */}
                <li>
                  <a
                    href="/blog/"
                    className="group flex items-center min-h-[44px] sm:min-h-0"
                  >
                    <div className="flex items-start gap-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary shrink-0 mt-0.5">
                        <BookOpen className="h-3 w-3 text-primary-foreground" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] sm:text-xs font-bold text-primary group-hover:text-primary/80 transition-colors leading-tight">
                          Blog
                        </p>
                        <p className="text-[10px] text-muted-foreground leading-snug mt-0.5 line-clamp-1">
                          Browse all articles &amp; guides
                        </p>
                      </div>
                    </div>
                  </a>
                </li>
                {BLOG_POSTS.map((post) => (
                  <li key={post.slug}>
                    <a
                      href={`/blog/${post.slug}/`}
                      className="group flex items-center min-h-[44px] sm:min-h-0"
                    >
                      <div className="flex items-start gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 dark:bg-primary/15 shrink-0 mt-0.5">
                          <post.icon className="h-3 w-3 text-primary dark:text-foreground" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] sm:text-xs font-medium text-foreground group-hover:text-primary transition-colors leading-tight">
                            {post.title}
                          </p>
                          <p className="text-[10px] text-muted-foreground leading-snug mt-0.5 line-clamp-1">
                            {post.desc}
                          </p>
                        </div>
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* ── Column 5: Services + About & Legal — merged into ONE cell
                so Band 1 columns align (the old standalone 2-row Services column
                floated in whitespace next to the tall PDF/Calculator columns) ── */}
            {/* ── Column 5: Services (NEW) ── */}
            <div>
              <h3 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-foreground mb-3">
                Services
              </h3>
              <ul className="space-y-1.5 sm:space-y-2" role="list">
                <li>
                  <a
                    href="/wordpress-plugin/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Download className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    WordPress Plugin
                  </a>
                </li>
                <li>
                  <a
                    href="/chrome-extension/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <QrCode className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Chrome Extension
                  </a>
                </li>
              </ul>
              <h3 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-foreground mb-3 mt-5">
                About & Legal
              </h3>
              <ul className="space-y-1.5 sm:space-y-2" role="list">
                <li>
                  <a
                    href={LEGAL_HREF.about}
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <QrCode className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                    About Us
                  </a>
                </li>
                <li>
                  <a
                    href={LEGAL_HREF.contact}
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Mail className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Contact Us
                  </a>
                </li>
                <li>
                  <a
                    href={LEGAL_HREF.privacy}
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <FileText className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a
                    href={LEGAL_HREF.terms}
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Scale className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a
                    href={LEGAL_HREF.disclaimer}
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <AlertCircle className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                    Disclaimer
                  </a>
                </li>
                <li>
                  <a
                    href={LEGAL_HREF.cookies}
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Cookie className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                    Cookie Policy
                  </a>
                </li>
                {/* Privacy Options: Google CMP revocation entrypoint (EU/EEA/UK/CH only).
                    Reopens Google's certified consent message via googlefc.showRevocationMessage(). */}
                {showPrivacyOptions && (
                  <li>
                    <button
                      type="button"
                      onClick={openPrivacyOptions}
                      className="group flex w-full items-center gap-1.5 text-left text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] bg-transparent border-0 p-0 cursor-pointer"
                      aria-label="Reopen the consent message to manage your privacy choices"
                    >
                      <Cookie className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                      Privacy Options
                    </button>
                  </li>
                )}
              </ul>

            </div>

          </div>

          {/* ═══════════════════════════════════════════════════════════════════
              CATEGORIES BAND — ALL five category columns (Barcode | Generators |
              PDF | Calculators | Image) in ONE grid so every category section
              aligns in the same section (owner request: PDF/Calculators/Image
              must line up with the Barcode section). Each column is a SIMPLE
              single-column list capped at 10 with an in-place "+N more"
              expander (all links stay in the DOM — zero SEO harm) so every
              column ends aligned. Mobile: stacked / 2-col.
          ═══════════════════════════════════════════════════════════════════ */}
          <div className="pb-8 sm:pb-10 lg:pb-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 sm:gap-8 lg:gap-6">
            {/* ── Column: Barcode Tools ── */}
            {/* ── Column 5b: Barcode Tools (SEPARATE from QR Tools) ── */}
            <div>
              <h3 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-foreground mb-3">
                Barcode Tools
              </h3>
              <ExpandableUl groupKey="barcode" cap={10} unit="barcode tools">
                <li>
                  <a
                    href="/barcode-generator/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Barcode className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Barcode Generator
                  </a>
                </li>
                <li>
                  <a
                    href="/barcode-scanner/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <ScanLine className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Barcode Scanner
                  </a>
                </li>
                <li>
                  <a
                    href="/barcode-embed/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Code2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Barcode Embed Widget
                  </a>
                </li>
                <li>
                  <a
                    href="/barcode-lookup/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Search className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Barcode Lookup
                  </a>
                </li>
                <li>
                  <a
                    href="/bulk-barcode/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Layers className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Bulk Barcode Generator
                  </a>
                </li>
                <li>
                  <a
                    href="/barcode-labels/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <FileDown className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Barcode Label Generator
                  </a>
                </li>
                {/* ── New Tier 1 compliance & utility tools (Sep 2026) ── */}
                <li>
                  <a
                    href="/check-digit-calculator/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Calculator className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Check Digit Calculator
                  </a>
                </li>
                <li>
                  <a
                    href="/gs1-prefix-lookup/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <MapPin className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    GS1 Prefix Lookup
                  </a>
                </li>
                <li>
                  <a
                    href="/barcode-validator/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <ShieldCheck className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Barcode Validator
                  </a>
                </li>
                <li>
                  <a
                    href="/sscc-generator/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Package className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    SSCC-18 Generator
                  </a>
                </li>
                <li>
                  <a
                    href="/gs1-digital-link/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Link2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    GS1 Digital Link
                  </a>
                </li>
                <li>
                  <a
                    href="/zpl-generator/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Code2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    ZPL Generator
                  </a>
                </li>
                <li>
                  <a
                    href="/barcode-verifier/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Gauge className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Barcode Verifier
                  </a>
                </li>
              </ExpandableUl>
            </div>

            {/* ── Column: Generators ── */}
            {/* ── Column 5c: Generators ── */}
            <div>
              <h3 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-foreground mb-3">
                Generators
              </h3>
              <ExpandableUl groupKey="generators" cap={10} unit="generators">
                <li>
                  <a href="/password-generator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <KeyRound className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Password Generator
                  </a>
                </li>
                <li>
                  <a href="/passphrase-generator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <ShieldCheck className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Passphrase Generator
                  </a>
                </li>
                <li>
                  <a href="/uuid-generator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Fingerprint className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    UUID Generator
                  </a>
                </li>
                <li>
                  <a href="/lorem-ipsum-generator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <AlignLeft className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Lorem Ipsum
                  </a>
                </li>
                <li>
                  <a href="/color-palette-generator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Palette className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Color Palette
                  </a>
                </li>
                <li>
                  <a href="/css-gradient-generator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Blend className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    CSS Gradient
                  </a>
                </li>
                <li>
                  <a href="/box-shadow-generator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Square className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Box Shadow
                  </a>
                </li>
                <li>
                  <a href="/hash-generator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Hash className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Hash Generator
                  </a>
                </li>
                <li>
                  <a href="/base64-encoder-decoder/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Binary className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Base64 Encode/Decode
                  </a>
                </li>
                <li>
                  <a href="/url-encoder-decoder/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Link className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    URL Encoder
                  </a>
                </li>
                <li>
                  <a href="/slug-generator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Link2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Slug Generator
                  </a>
                </li>
                <li>
                  <a href="/text-case-converter/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Type className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Text Case Converter
                  </a>
                </li>
                <li>
                  <a href="/dummy-data-generator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Database className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Dummy Data
                  </a>
                </li>
                <li>
                  <a href="/robots-txt-generator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Bot className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Robots.txt
                  </a>
                </li>
                <li>
                  <a href="/meta-tag-generator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Tag className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Meta Tags
                  </a>
                </li>
              </ExpandableUl>
            </div>
            {/* ── Column: PDF Tools ── */}
            {/* ── Column 5c: PDF Tools ── */}
            <div>
              <h3 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-foreground mb-3">
                PDF Tools
              </h3>
              <ExpandableUl groupKey="pdf" cap={10} unit="PDF tools">
                <li>
                  <a href="/pdf/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-foreground hover:text-primary transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <FileText className="h-3 w-3 text-primary/60 group-hover:text-primary transition-colors shrink-0" />
                    PDF Tools Home
                  </a>
                </li>
                <li>
                  <a href="/pdf-compressor/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Minimize2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Compressor
                  </a>
                </li>
                <li>
                  <a href="/pdf-merger/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Merge className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Merger
                  </a>
                </li>
                <li>
                  <a href="/pdf-splitter/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Scissors className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Splitter
                  </a>
                </li>
                <li>
                  <a href="/pdf-to-jpg/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <FileImage className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF to JPG
                  </a>
                </li>
                <li>
                  <a href="/jpg-to-pdf/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <FileText className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    JPG to PDF
                  </a>
                </li>
                <li>
                  <a href="/pdf-rotator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <RotateCw className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Rotator
                  </a>
                </li>
                <li>
                  <a href="/pdf-to-html/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <FileText className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF to HTML
                  </a>
                </li>
                <li>
                  <a href="/html-to-pdf/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Code2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    HTML to PDF
                  </a>
                </li>
                <li>
                  <a href="/pdf-crop/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Crop className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Crop
                  </a>
                </li>
                <li>
                  <a
                    href="/pdf-page-remover/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Trash2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Page Remover
                  </a>
                </li>
                <li>
                  <a
                    href="/pdf-page-reorder/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <ArrowUpDown className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Page Reorder
                  </a>
                </li>
                <li>
                  <a
                    href="/pdf-watermark/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Droplets className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Watermark
                  </a>
                </li>
                <li>
                  <a
                    href="/pdf-page-numbers/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Hash className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Page Numbers
                  </a>
                </li>
                <li>
                  <a
                    href="/pdf-protect/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Lock className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Protect
                  </a>
                </li>
                <li>
                  <a
                    href="/pdf-unlock/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Unlock className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Unlock
                  </a>
                </li>
                <li>
                  <a
                    href="/pdf-metadata/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Info className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Metadata
                  </a>
                </li>
                <li>
                  <a
                    href="/pdf-organizer/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <LayoutGrid className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Organizer
                  </a>
                </li>
                <li>
                  <a
                    href="/pdf-redact/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Eraser className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Redact
                  </a>
                </li>
                <li>
                  <a
                    href="/pdf-compare/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Search className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Compare
                  </a>
                </li>
                <li>
                  <a
                    href="/pdf-to-markdown/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Braces className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF to Markdown
                  </a>
                </li>
                <li>
                  <a
                    href="/pdf-extract-pages/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <FileInput className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Extract Pages
                  </a>
                </li>
                <li>
                  <a
                    href="/pdf-add-text/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Type className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Add Text to PDF
                  </a>
                </li>
                <li><a href="/pdf-annotate/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Brush className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Annotate</a></li>
                <li><a href="/pdf-sign/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Fingerprint className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Sign</a></li>
                <li><a href="/pdf-form-filler/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FileInput className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Form Filler</a></li>
                <li><a href="/pdf-form-maker/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><LayoutGrid className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Form Maker</a></li>
                <li><a href="/pdf-add-image/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Images className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Add Image to PDF</a></li>
                <li><a href="/pdf-image-extract/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FileImage className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Extract PDF Images</a></li>
                <li><a href="/pdf-ocr/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Search className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF OCR</a></li>
                <li><a href="/pdf-viewer/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ZoomIn className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Viewer</a></li>
                <li><a href="/pdf-reader/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BookOpen className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Reader</a></li>
                <li><a href="/pdf-edit/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Pencil className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Edit</a></li>
                <li><a href="/pdf-flipper/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FlipHorizontal className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Flipper</a></li>
                <li><a href="/pdf-bookmarks/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BookOpen className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Bookmarks</a></li>
                <li><a href="/pdf-booklet/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Layers className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Booklet</a></li>
                <li><a href="/pdf-grayscale/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Contrast className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Grayscale</a></li>
                <li><a href="/pdf-header-footer/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><AlignLeft className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Header &amp; Footer</a></li>
                <li><a href="/pdf-links/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Link2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Links</a></li>
                <li><a href="/pdf-attachments/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Package className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Attachments</a></li>
                <li><a href="/pdf-word-count/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Sigma className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Word Count</a></li>
                <li><a href="/text-to-pdf/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FileCode className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Text to PDF</a></li>
                <li><a href="/blank-pdf/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Square className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Blank PDF</a></li>
                <li><a href="/pdf-to-word/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FileType className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF to Word</a></li>
                <li><a href="/pdf-to-text/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FileText className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF to Text</a></li>
                <li><a href="/pdf-bates-numbering/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Hash className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Bates Numbering</a></li>
                <li><a href="/pdf-background/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Droplets className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Background</a></li>
                <li><a href="/pdf-sanitize/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Eraser className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Sanitizer</a></li>
              </ExpandableUl>
            </div>

            {/* ── Column: Calculators ── */}
            {/* ── Column 5d: Calculators ── */}
            <div>
              <h3 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-foreground mb-3">
                Calculators
              </h3>
              <ExpandableUl groupKey="calculators" cap={10} unit="calculators">
                <li><a href="/calculators/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-foreground/80 hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Calculator className="h-3 w-3 text-primary/60 group-hover:text-primary transition-colors shrink-0" />All Calculators (hub)</a></li>
                <li><a href="/basic-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Calculator className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Basic Calculator</a></li>
                <li><a href="/percentage-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Percent className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Percentage Calculator</a></li>
                <li><a href="/scientific-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FunctionSquare className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Scientific Calculator</a></li>
                <li><a href="/bmi-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Scale className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />BMI Calculator</a></li>
                <li><a href="/age-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CalendarDays className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Age Calculator</a></li>
                <li><a href="/loan-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><DollarSign className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Loan Calculator</a></li>
                <li><a href="/mortgage-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Landmark className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Mortgage Calculator</a></li>
                <li><a href="/compound-interest-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><TrendingUp className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Compound Interest</a></li>
                <li><a href="/tip-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Receipt className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Tip Calculator</a></li>
                <li><a href="/discount-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BadgePercent className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Discount Calculator</a></li>
                <li><a href="/fraction-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Divide className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Fraction Calculator</a></li>
                <li><a href="/gpa-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><GraduationCap className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />GPA Calculator</a></li>
                <li><a href="/date-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CalendarDays className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Date Calculator</a></li>
                <li><a href="/unit-converter/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Ruler className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Unit Converter</a></li>
                <li><a href="/statistics-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BarChart3 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Statistics Calculator</a></li>
                <li><a href="/retirement-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><PiggyBank className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Retirement Calculator</a></li>
                <li><a href="/auto-loan-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Car className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Auto Loan Calculator</a></li>
                <li><a href="/salary-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Wallet className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Salary Calculator</a></li>
                <li><a href="/roi-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><TrendingUp className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />ROI Calculator</a></li>
                <li><a href="/income-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Receipt className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Income Tax Calculator</a></li>
                <li><a href="/sales-tax-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BadgePercent className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Sales Tax Calculator</a></li>
                <li><a href="/markup-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Tag className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Markup Calculator</a></li>
                <li><a href="/square-footage-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Ruler className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Square Footage</a></li>
                <li><a href="/concrete-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Hammer className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Concrete Calculator</a></li>
                <li><a href="/quadratic-equation-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FunctionSquare className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Quadratic Equation</a></li>
                <li><a href="/time-card-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Clock className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Time Card Calculator</a></li>
                <li><a href="/fuel-cost-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Fuel className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Fuel Cost Calculator</a></li>
                              <li><a href="/401k-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Briefcase className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />401K Calculator</a></li>
                <li><a href="/amortization-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Table2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Amortization Calculator</a></li>
                <li><a href="/annuity-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Repeat className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Annuity Calculator</a></li>
                <li><a href="/annuity-payout-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CalendarDays className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Annuity Payout Calculator</a></li>
                <li><a href="/apr-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BadgePercent className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />APR Calculator</a></li>
                <li><a href="/area-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Crop className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Area Calculator</a></li>
                <li><a href="/auto-lease-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Car className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Auto Lease Calculator</a></li>
                <li><a href="/average-return-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BarChart3 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Average Return Calculator</a></li>
                <li><a href="/bandwidth-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Wifi className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Bandwidth Calculator</a></li>
                <li><a href="/big-number-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Hash className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Big Number Calculator</a></li>
                <li><a href="/binary-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Binary className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Binary Calculator</a></li>
                <li><a href="/boat-loan-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Car className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Boat Loan Calculator</a></li>
                <li><a href="/bond-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ScrollText className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Bond Calculator</a></li>
                <li><a href="/btu-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Thermometer className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />BTU Calculator</a></li>
                <li><a href="/budget-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Wallet className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Budget Calculator</a></li>
                <li><a href="/business-loan-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Building className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Business Loan Calculator</a></li>
                <li><a href="/canadian-mortgage-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Building2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Canadian Mortgage Calculator</a></li>
                <li><a href="/cash-back-or-low-interest-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BadgePercent className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Cash Back or Low Interest Calculator</a></li>
                <li><a href="/cd-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Archive className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />CD Calculator</a></li>
                <li><a href="/circle-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Circle className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Circle Calculator</a></li>
                <li><a href="/college-cost-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BookOpen className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />College Cost Calculator</a></li>
                <li><a href="/commission-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ShoppingBag className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Commission Calculator</a></li>
                <li><a href="/confidence-interval-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><SlidersHorizontal className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Confidence Interval Calculator</a></li>
                <li><a href="/credit-card-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CreditCard className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Credit Card Calculator</a></li>
                <li><a href="/credit-card-payoff-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CalendarRange className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Credit Cards Payoff Calculator</a></li>
                <li><a href="/currency-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ArrowRightLeft className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Currency Calculator</a></li>
                <li><a href="/day-counter/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CalendarDays className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Day Counter</a></li>
                <li><a href="/day-of-the-week-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CalendarDays className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Day of the Week Calculator</a></li>
                <li><a href="/debt-consolidation-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Merge className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Debt Consolidation Calculator</a></li>
                <li><a href="/debt-payoff-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><TrendingDown className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Debt Payoff Calculator</a></li>
                <li><a href="/debt-ratio-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Scale className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Debt-to-Income Ratio Calculator</a></li>
                <li><a href="/density-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Beaker className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Density Calculator</a></li>
                <li><a href="/depreciation-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Factory className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Depreciation Calculator</a></li>
                <li><a href="/dew-point-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Droplets className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Dew Point Calculator</a></li>
                <li><a href="/dice-roller/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Gamepad2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Dice Roller</a></li>
                <li><a href="/distance-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><MapPin className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Distance Calculator</a></li>
                <li><a href="/down-payment-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><PiggyBank className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Down Payment Calculator</a></li>
                <li><a href="/electricity-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Lightbulb className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Electricity Calculator</a></li>
                <li><a href="/engine-horsepower-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Wrench className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Engine Horsepower Calculator</a></li>
                <li><a href="/estate-tax-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FileText className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Estate Tax Calculator</a></li>
                <li><a href="/exponent-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FunctionSquare className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Exponent Calculator</a></li>
                <li><a href="/factor-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Grid3X3 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Factor Calculator</a></li>
                <li><a href="/fha-loan-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Landmark className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />FHA Loan Calculator</a></li>
                <li><a href="/finance-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Calculator className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Finance Calculator</a></li>
                <li><a href="/future-value-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ArrowUp className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Future Value Calculator</a></li>
                <li><a href="/gas-mileage-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Fuel className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Gas Mileage Calculator</a></li>
                <li><a href="/gdp-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Activity className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />GDP Calculator</a></li>
                <li><a href="/golf-handicap-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CircleDot className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Golf Handicap Calculator</a></li>
                <li><a href="/grade-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Award className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Grade Calculator</a></li>
                <li><a href="/gravel-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Truck className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Gravel Calculator</a></li>
                <li><a href="/gcf-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><GitCompare className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Greatest Common Factor Calculator</a></li>
                <li><a href="/half-life-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Atom className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Half-Life Calculator</a></li>
                <li><a href="/heat-index-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Sun className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Heat Index Calculator</a></li>
                <li><a href="/height-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Maximize2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Height Calculator</a></li>
                <li><a href="/heloc-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Wallet className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />HELOC Calculator</a></li>
                <li><a href="/hex-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Code2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Hex Calculator</a></li>
                <li><a href="/home-equity-loan-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Home className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Home Equity Loan Calculator</a></li>
                <li><a href="/horsepower-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Settings className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Horsepower Calculator</a></li>
                <li><a href="/hours-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Hourglass className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Hours Calculator</a></li>
                <li><a href="/house-affordability-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Home className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />House Affordability Calculator</a></li>
                <li><a href="/inflation-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Activity className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Inflation Calculator</a></li>
                <li><a href="/interest-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Coins className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Interest Calculator</a></li>
                <li><a href="/interest-rate-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Percent className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Interest Rate Calculator</a></li>
                <li><a href="/investment-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><TrendingUp className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Investment Calculator</a></li>
                <li><a href="/ip-subnet-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Network className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />IP Subnet Calculator</a></li>
                <li><a href="/ira-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Landmark className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />IRA Calculator</a></li>
                <li><a href="/irr-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><LineChart className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />IRR Calculator</a></li>
                <li><a href="/lease-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ClipboardList className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Lease Calculator</a></li>
                <li><a href="/lcm-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Combine className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Least Common Multiple Calculator</a></li>
                <li><a href="/log-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Sigma className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Log Calculator</a></li>
                <li><a href="/long-division-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Divide className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Long Division Calculator</a></li>
                <li><a href="/margin-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Scale className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Margin Calculator</a></li>
                <li><a href="/mass-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Weight className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Mass Calculator</a></li>
                <li><a href="/matrix-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Sliders className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Matrix Calculator</a></li>
                <li><a href="/mean-median-mode-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BarChart3 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Mean, Median, Mode, Range Calculator</a></li>
                <li><a href="/mileage-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Route className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Mileage Calculator</a></li>
                <li><a href="/molarity-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FlaskConical className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Molarity Calculator</a></li>
                <li><a href="/molecular-weight-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Pipette className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Molecular Weight Calculator</a></li>
                <li><a href="/mortgage-payoff-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><TrendingDown className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Mortgage Payoff Calculator</a></li>
                <li><a href="/mortgage-calculator-uk/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><House className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />UK Mortgage Calculator</a></li>
                <li><a href="/mulch-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Leaf className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Mulch Calculator</a></li>
                <li><a href="/mutual-fund-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Boxes className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Mutual Fund Calculator</a></li>
                <li><a href="/number-sequence-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ListOrdered className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Number Sequence Calculator</a></li>
                <li><a href="/ohms-law-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Gauge className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Ohm's Law Calculator</a></li>
                <li><a href="/payback-period-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Hourglass className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Payback Period Calculator</a></li>
                <li><a href="/payment-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Receipt className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Payment Calculator</a></li>
                <li><a href="/pension-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Award className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Pension Calculator</a></li>
                <li><a href="/percent-error-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><PercentCircle className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Percent Error Calculator</a></li>
                <li><a href="/permutation-combination-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Columns2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Permutation and Combination Calculator</a></li>
                <li><a href="/p-value-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><PercentCircle className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />P-Value Calculator</a></li>
                <li><a href="/personal-loan-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Banknote className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Personal Loan Calculator</a></li>
                <li><a href="/present-value-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Coins className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Present Value Calculator</a></li>
                <li><a href="/probability-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Sparkles className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Probability Calculator</a></li>
                <li><a href="/pythagorean-theorem-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Square className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Pythagorean Theorem Calculator</a></li>
                <li><a href="/random-number-generator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Shuffle className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Random Number Generator</a></li>
                <li><a href="/ratio-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><SplitSquareHorizontal className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Ratio Calculator</a></li>
                <li><a href="/real-estate-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><House className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Real Estate Calculator</a></li>
                <li><a href="/refinance-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><RefreshCw className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Refinance Calculator</a></li>
                <li><a href="/rent-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Building2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Rent Calculator</a></li>
                <li><a href="/rent-vs-buy-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ArrowLeftRight className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Rent vs. Buy Calculator</a></li>
                <li><a href="/rental-property-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Warehouse className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Rental Property Calculator</a></li>
                <li><a href="/repayment-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><RefreshCcw className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Repayment Calculator</a></li>
                <li><a href="/resistor-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Sliders className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Resistor Color Code Calculator</a></li>
                <li><a href="/right-triangle-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Ruler className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Right Triangle Calculator</a></li>
                <li><a href="/rmd-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Table2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />RMD Calculator</a></li>
                <li><a href="/roman-numeral-converter/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Languages className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Roman Numeral Converter</a></li>
                <li><a href="/roofing-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><HardHat className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Roofing Calculator</a></li>
                <li><a href="/root-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Spline className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Root Calculator</a></li>
                <li><a href="/roth-ira-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ShieldCheck className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Roth IRA Calculator</a></li>
                <li><a href="/rounding-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CircleDot className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Rounding Calculator</a></li>
                <li><a href="/sample-size-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Scan className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Sample Size Calculator</a></li>
                <li><a href="/savings-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><PiggyBank className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Savings Calculator</a></li>
                <li><a href="/scientific-notation-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Type className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Scientific Notation Calculator</a></li>
                <li><a href="/shoe-size-conversion/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ShoppingBag className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Shoe Size Conversion</a></li>
                <li><a href="/simple-interest-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><DollarSign className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Simple Interest Calculator</a></li>
                <li><a href="/sleep-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Moon className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Sleep Calculator</a></li>
                <li><a href="/slope-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><TrendingUp className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Slope Calculator</a></li>
                <li><a href="/social-security-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Users className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Social Security Calculator</a></li>
                <li><a href="/speed-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Zap className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Speed Calculator</a></li>
                <li><a href="/stair-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><MoveVertical className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Stair Calculator</a></li>
                <li><a href="/student-loan-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><GraduationCap className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Student Loan Calculator</a></li>
                <li><a href="/surface-area-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Layers className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Surface Area Calculator</a></li>
                <li><a href="/tile-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><LayoutGrid className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Tile Calculator</a></li>
                <li><a href="/time-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Clock className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Time Calculator</a></li>
                <li><a href="/time-duration-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CalendarRange className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Time Duration Calculator</a></li>
                <li><a href="/time-zone-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Globe className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Time Zone Calculator</a></li>
                <li><a href="/tire-size-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Circle className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Tire Size Calculator</a></li>
                <li><a href="/triangle-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Shapes className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Triangle Calculator</a></li>
                <li><a href="/va-mortgage-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Shield className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />VA Mortgage Calculator</a></li>
                <li><a href="/vat-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Stamp className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />VAT Calculator</a></li>
                <li><a href="/voltage-drop-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Zap className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Voltage Drop Calculator</a></li>
                <li><a href="/volume-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Package className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Volume Calculator</a></li>
                <li><a href="/weight-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Scale className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Weight Calculator</a></li>
                <li><a href="/wind-chill-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Cloud className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Wind Chill Calculator</a></li>
                <li><a href="/z-score-calculator/" className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Gauge className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Z-score Calculator</a></li>
            </ExpandableUl>
            </div>

            {/* ── Column: Image Tools ── */}
            {/* ── Column 5b: Image Tools ── */}
            <div>
              <h3 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-foreground mb-3">
                Image Tools
              </h3>
              <ExpandableUl groupKey="image" cap={10} unit="image tools">
                <li>
                  <a
                    href="/image-resizer/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Maximize className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Resizer
                  </a>
                </li>
                <li>
                  <a
                    href="/image-cropper/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Crop className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Cropper
                  </a>
                </li>
                <li>
                  <a
                    href="/image-rotator/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <RotateCw className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Rotator
                  </a>
                </li>
                <li>
                  <a
                    href="/image-flipper/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <FlipHorizontal className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Flipper
                  </a>
                </li>
                <li>
                  <a
                    href="/bulk-image-resizer/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Images className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Bulk Image Resizer
                  </a>
                </li>
                <li>
                  <a
                    href="/image-to-pixel/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Grid3x3 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Pixel Art Converter
                  </a>
                </li>
                <li>
                  <a
                    href="/image-to-bw/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Contrast className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    B&amp;W Converter
                  </a>
                </li>
                <li>
                  <a
                    href="/image-to-blur/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Aperture className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Blur
                  </a>
                </li>
                <li>
                  <a
                    href="/image-upscaler/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <ZoomIn className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Upscaler
                  </a>
                </li>
                <li>
                  <a
                    href="/image-to-oil-painting/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Brush className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Oil Painting
                  </a>
                </li>
                <li>
                  <a
                    href="/book-cover-designer/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <BookOpen className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Book Cover Designer
                  </a>
                </li>
                <li>
                  <a
                    href="/image-to-pdf/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <FileText className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image to PDF
                  </a>
                </li>
                <li>
                  <a
                    href="/image-watermark/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Type className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Watermark
                  </a>
                </li>
                <li>
                  <a
                    href="/image-border/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Square className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Border
                  </a>
                </li>
                <li>
                  <a
                    href="/image-color-picker/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Pipette className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Color Picker
                  </a>
                </li>
                <li>
                  <a
                    href="/image-combiner/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Layers className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Combiner
                  </a>
                </li>
                <li>
                  <a
                    href="/image-collage/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <LayoutGrid className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Collage
                  </a>
                </li>
                <li>
                  <a
                    href="/image-splitter/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Grid3x3 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Splitter
                  </a>
                </li>
                <li>
                  <a
                    href="/image-exif-remover/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <ShieldCheck className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    EXIF Remover
                  </a>
                </li>
                <li>
                  <a
                    href="/image-exif-viewer/"
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Camera className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    EXIF Viewer
                  </a>
                </li>
              </ExpandableUl>
            </div>

          </div>



          {/* ═══════════════════════════════════════════════════════════════════
              BOTTOM BAR: Copyright + Legal links
          ═══════════════════════════════════════════════════════════════════ */}
          <Separator className="bg-border/30" />
          <div className="pt-4 sm:pt-5 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-[10px] sm:text-[11px] text-muted-foreground text-center sm:text-left leading-relaxed">
              &copy; {new Date().getFullYear()} QREndless. All rights reserved. Free, open-source QR code toolkit. 100% browser-based.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-2">
              <a
                href={LEGAL_HREF.about}
                className="text-[10px] sm:text-[11px] text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[44px] sm:min-h-[28px] px-2 sm:px-0 no-underline"
              >
                About
              </a>
              <span className="text-muted-foreground/30">|</span>
              <a
                href={LEGAL_HREF.contact}
                className="text-[10px] sm:text-[11px] text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[44px] sm:min-h-[28px] px-2 sm:px-0 no-underline"
              >
                Contact Us
              </a>
              <span className="text-muted-foreground/30">|</span>
              <a
                href={LEGAL_HREF.privacy}
                className="text-[10px] sm:text-[11px] text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[44px] sm:min-h-[28px] px-2 sm:px-0 no-underline"
              >
                Privacy
              </a>
              <span className="text-muted-foreground/30">|</span>
              <a
                href={LEGAL_HREF.terms}
                className="text-[10px] sm:text-[11px] text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[44px] sm:min-h-[28px] px-2 sm:px-0 no-underline"
              >
                Terms
              </a>
              <span className="text-muted-foreground/30">|</span>
              <a
                href={LEGAL_HREF.disclaimer}
                className="text-[10px] sm:text-[11px] text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[44px] sm:min-h-[28px] px-2 sm:px-0 no-underline"
              >
                Disclaimer
              </a>
              <span className="text-muted-foreground/30">|</span>
              <a
                href={LEGAL_HREF.cookies}
                className="text-[10px] sm:text-[11px] text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[44px] sm:min-h-[28px] px-2 sm:px-0 no-underline"
              >
                Cookies
              </a>
              <span className="text-muted-foreground/30">|</span>
              <a
                href="/sitemap-page/"
                className="text-[10px] sm:text-[11px] text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[44px] sm:min-h-[28px] px-2 sm:px-0 no-underline"
              >
                Sitemap
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Full-Screen Legal Page Overlay */}
      <LegalPageOverlay
        page={legalPage}
        open={legalOpen}
        onClose={closeLegalPage}
      />
    </>
  );
}
