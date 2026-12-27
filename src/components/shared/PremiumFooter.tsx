'use client';

import Link from 'next/link';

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
  Link as LinkIcon,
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
  Share2,
  FolderOpen,

} from '@/components/shared/sprite-icons';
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

// WAVE design lock: footer category icons are lucide (id → icon), matching
// QrendlessFooter CATEGORY_ICONS (1 Mail, 2 Share2, 3 CreditCard, 4 Briefcase,
// 5 Users, 6 CalendarDays, 7 GraduationCap, 8 Heart).
const CATEGORY_LUCIDE_ICONS: Record<number, React.ElementType> = {
  1: Mail,
  2: Share2,
  3: CreditCard,
  4: Briefcase,
  5: Users,
  6: CalendarDays,
  7: GraduationCap,
  8: Heart,
};

function FooterCategoryIcon({ id }: { id: number }) {
  const Icon = CATEGORY_LUCIDE_ICONS[id];
  if (!Icon) return null;
  return <Icon className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />;
}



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
      <ul id={`footer-group-${groupKey}`} className="space-y-3" role="list">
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
          className="group mt-5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card hover:border-primary text-foreground hover:text-primary-500 border border-border text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer min-h-[44px] sm:min-h-[32px]"
        >
          <ChevronRight className={`h-3 w-3 transition-transform ${expanded ? 'rotate-90' : ''}`} />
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
      <footer className="bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 mt-auto pt-14 sm:pt-20 pb-8 sm:pb-10 w-full" role="contentinfo">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-4 md:px-6">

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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-10 lg:gap-8 mb-14 sm:mb-16">

            {/* ── Column 1: Brand & About (spans 2) ── */}
            {/* ── Column 1: Brand & About (spans 2) ── */}
            <div className="col-span-2 sm:col-span-2 lg:col-span-2">
              <div className="flex items-center justify-center md:justify-start gap-3 group mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 shadow-md shadow-primary-500/20 group-hover:rotate-6 transition-transform shrink-0">
                  <QrCode className="h-4 w-4 text-white" />
                </div>
                <span className="text-xl font-black uppercase tracking-tighter text-foreground">QREndless<span className="text-primary-500">.</span></span>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed font-medium max-w-sm mx-auto md:mx-0 mb-4">
                The most comprehensive free QR code toolkit on the web. Generate, customize, scan,
                enhance, and decode — all 100% browser-based with zero data uploads.
              </p>
              {/* Trust badges */}
              <div className="flex flex-wrap gap-2 mb-4">
                <div className="flex items-center gap-1.5 text-[10px] font-black text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30 rounded-full px-2.5 py-1.5 sm:py-1 border border-primary-100 dark:border-primary-800 min-h-[44px] sm:min-h-[28px]">
                  <Shield className="h-3 w-3" />
                  Zero-Upload
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-black text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30 rounded-full px-2.5 py-1.5 sm:py-1 border border-primary-100 dark:border-primary-800 min-h-[44px] sm:min-h-[28px]">
                  <Lock className="h-3 w-3" />
                  Client-Side
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-black text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30 rounded-full px-2.5 py-1.5 sm:py-1 border border-primary-100 dark:border-primary-800 min-h-[44px] sm:min-h-[28px]">
                  <Globe className="h-3 w-3" />
                  Runs Locally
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
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-all hover:border-primary hover:bg-primary hover:text-white shadow-sm"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                    <path d="M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z" />
                  </svg>
                </a>
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Follow us on Reddit</span>
              </div>
            </div>

            {/* ── Column 2: Tools ── */}
            {/* ── Column 2: Tools ── */}
            <div>
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground mb-8">
                QR Tools
              </h3>
              <ul className="space-y-3 sm:space-y-4" role="list">
                {TOOLS_LIST.map((tool) => (
                  <li key={tool.mode}>
                    <Link prefetch={false}
                      href={TOOL_HREF[tool.mode]}
                      className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px]"
                    >
                      <tool.icon className="h-3.5 w-3.5 text-primary-500/80 shrink-0" />
                      {tool.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* ── Column 3: QR Categories ── */}
            {/* ── Column 3: QR Categories ── */}
            <div>
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground mb-8">
                Categories
              </h3>
              <ul className="space-y-1.5 sm:space-y-2" role="list">
                {FOOTER_CATEGORIES.map((cat) => (
                  <li key={cat.id}>
                    <Link prefetch={false}
                      href={`/qr-generator/${getCategorySlugById(cat.id) || ''}/`}
                      className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px]"
                    >
                      <FooterCategoryIcon id={cat.id} />
                      {/* min-w-0: flex items default to min-width:auto — without it
                          the nowrap truncate span ("Health & Emergency Info" etc.)
                          keeps its full text as min-content and pushes the footer
                          column 7px past the viewport on 390px phones. */}
                      <span className="truncate min-w-0">{cat.name}</span>
                    </Link>
                  </li>
                ))}
                <li>
                  <Link prefetch={false}
                    href="/qr-generator/"
                    className="group flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-primary dark:text-primary-400 hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px]"
                  >
                    <FolderOpen className="h-3.5 w-3.5 shrink-0" />
                    All 38 Categories
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                  </Link>
                </li>
              </ul>
            </div>

            {/* ── Column 4: Blog & Resources ── */}
            {/* ── Column 4: Blog & Resources ── */}
            <div>
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground mb-8">
                Blog & Resources
              </h3>
              <ul className="space-y-4" role="list">
                {/* Blog home — opens the main /blog/ listing (not a single post).
                    Placed first so clicking "Blog" under "Blog & Resources" lands on
                    https://qrendless.pro/blog/ simply, instead of a direct article. */}
                <li>
                  <Link prefetch={false}
                    href="/blog/"
                    className="group flex items-center min-h-[44px] sm:min-h-0"
                  >
                    <div className="flex items-start gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-sm shrink-0 mt-0.5">
                        <BookOpen className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black uppercase tracking-widest text-primary dark:text-primary-400 group-hover:text-primary-500 transition-colors leading-tight">
                          Blog
                        </p>
                        <p className="text-[10px] text-muted-foreground leading-snug mt-0.5 line-clamp-1">
                          Browse all articles &amp; guides
                        </p>
                      </div>
                    </div>
                  </Link>
                </li>
                {BLOG_POSTS.map((post) => (
                  <li key={post.slug}>
                    <Link prefetch={false}
                      href={`/blog/${post.slug}/`}
                      className="group flex items-center min-h-[44px] sm:min-h-0"
                    >
                      <div className="flex items-start gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-50 dark:bg-primary-900/30 text-primary dark:text-primary-400 shrink-0 mt-0.5">
                          <post.icon className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold uppercase tracking-wider text-foreground group-hover:text-primary-500 transition-colors leading-tight">
                            {post.title}
                          </p>
                          <p className="text-[10px] text-muted-foreground leading-snug mt-0.5 line-clamp-1">
                            {post.desc}
                          </p>
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* ── Column 5: Services + About & Legal — merged into ONE cell
                so Band 1 columns align (the old standalone 2-row Services column
                floated in whitespace next to the tall PDF/Calculator columns) ── */}
            {/* ── Column 5: Services (NEW) ── */}
            <div>
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground mb-8">
                Services
              </h3>
              <ul className="space-y-1.5 sm:space-y-2" role="list">
                <li>
                  <Link prefetch={false}
                    href="/wordpress-plugin/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Globe className="h-3 w-3 text-muted-foreground/60 group-hover:text-primary transition-colors shrink-0" />
                    WordPress Plugin
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/chrome-extension/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Download className="h-3 w-3 text-muted-foreground/60 group-hover:text-primary transition-colors shrink-0" />
                    Chrome Extension
                  </Link>
                </li>
              </ul>
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground mb-6 mt-6">
                About & Legal
              </h3>
              <ul className="space-y-1.5 sm:space-y-2" role="list">
                <li>
                  <Link prefetch={false}
                    href={LEGAL_HREF.about}
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Info className="h-3 w-3 text-muted-foreground/60 group-hover:text-primary transition-colors" />
                    About Us
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href={LEGAL_HREF.contact}
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Mail className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href={LEGAL_HREF.privacy}
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <FileText className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href={LEGAL_HREF.terms}
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Scale className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href={LEGAL_HREF.disclaimer}
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <AlertCircle className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                    Disclaimer
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href={LEGAL_HREF.cookies}
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Cookie className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                    Cookie Policy
                  </Link>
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
          <div className="py-10 sm:py-12 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8 sm:gap-10">
            {/* ── Column: Barcode Tools ── */}
            {/* ── Column 5b: Barcode Tools (SEPARATE from QR Tools) ── */}
            <div>
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground mb-8">
                Barcode Tools
              </h3>
              <ExpandableUl groupKey="barcode" cap={10} unit="barcode tools">
                <li>
                  <Link prefetch={false}
                    href="/barcode/"
                    className="group flex items-center gap-2 text-xs font-black uppercase tracking-widest text-primary dark:text-primary-400 hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                    Barcode Tools Home
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/barcode-generator/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Barcode className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Barcode Generator
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/barcode-scanner/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <ScanLine className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Barcode Scanner
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/barcode-embed/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Code2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Barcode Embed Widget
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/barcode-lookup/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Search className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Barcode Lookup
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/bulk-barcode/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Layers className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Bulk Barcode Generator
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/barcode-labels/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <FileDown className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Barcode Label Generator
                  </Link>
                </li>
                {/* ── New Tier 1 compliance & utility tools (Sep 2026) ── */}
                <li>
                  <Link prefetch={false}
                    href="/check-digit-calculator/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Calculator className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Check Digit Calculator
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/gs1-prefix-lookup/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <MapPin className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    GS1 Prefix Lookup
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/barcode-validator/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <ShieldCheck className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Barcode Validator
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/sscc-generator/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Package className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    SSCC-18 Generator
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/gs1-digital-link/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Link2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    GS1 Digital Link
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/zpl-generator/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Code2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    ZPL Generator
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/barcode-verifier/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Gauge className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Barcode Verifier
                  </Link>
                </li>
              </ExpandableUl>
            </div>

            {/* ── Column: Generators ── */}
            {/* ── Column 5c: Generators ── */}
            <div>
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground mb-8">
                Generator Tools
              </h3>
              <ExpandableUl groupKey="generators" cap={10} unit="generator tools">
                <li><Link prefetch={false} href="/generators/" className="group flex items-center gap-2 text-xs font-black uppercase tracking-widest text-primary dark:text-primary-400 hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><LayoutGrid className="h-3.5 w-3.5 shrink-0" />Generator Tools Home</Link></li>
                <li>
                  <Link prefetch={false} href="/password-generator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <KeyRound className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Password Generator
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/passphrase-generator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <ShieldCheck className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Passphrase Generator
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/uuid-generator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Fingerprint className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    UUID Generator
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/lorem-ipsum-generator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <AlignLeft className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Lorem Ipsum
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/color-palette-generator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Palette className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Color Palette
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/css-gradient-generator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Blend className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    CSS Gradient
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/box-shadow-generator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Square className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Box Shadow
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/hash-generator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Hash className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Hash Generator
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/base64-encoder-decoder/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Binary className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Base64 Encode/Decode
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/url-encoder-decoder/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <LinkIcon className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    URL Encoder
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/slug-generator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Link2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Slug Generator
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/text-case-converter/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Type className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Text Case Converter
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/dummy-data-generator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Database className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Dummy Data
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/robots-txt-generator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Bot className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Robots.txt
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/meta-tag-generator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Tag className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Meta Tags
                  </Link>
                </li>
              </ExpandableUl>
            </div>
            {/* ── Column: PDF Tools ── */}
            {/* ── Column 5c: PDF Tools ── */}
            <div>
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground mb-8">
                PDF Tools
              </h3>
              <ExpandableUl groupKey="pdf" cap={10} unit="PDF tools">
                <li>
                  <Link prefetch={false} href="/pdf/" className="group flex items-center gap-2 text-xs font-black uppercase tracking-widest text-primary dark:text-primary-400 hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <FileText className="h-3.5 w-3.5 shrink-0" />
                    PDF Tools Home
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/document-scanner/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <ScanLine className="h-3.5 w-3.5 text-muted-foreground/60 group-hover:text-primary transition-colors shrink-0" />
                    Document Scanner
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/image-to-pdf/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Images className="h-3.5 w-3.5 text-muted-foreground/60 group-hover:text-primary transition-colors shrink-0" />
                    Image to PDF
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/pdf-compressor/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Minimize2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Compressor
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/pdf-merger/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Merge className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Merger
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/pdf-splitter/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Scissors className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Splitter
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/pdf-to-jpg/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <FileImage className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF to JPG
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/jpg-to-pdf/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <FileText className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    JPG to PDF
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/pdf-rotator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <RotateCw className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Rotator
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/pdf-to-html/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <FileText className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF to HTML
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/html-to-pdf/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Code2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    HTML to PDF
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/pdf-crop/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline">
                    <Crop className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Crop
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/pdf-page-remover/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Trash2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Page Remover
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/pdf-page-reorder/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <ArrowUpDown className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Page Reorder
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/pdf-watermark/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Droplets className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Watermark
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/pdf-page-numbers/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Hash className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Page Numbers
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/pdf-protect/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Lock className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Protect
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/pdf-unlock/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Unlock className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Unlock
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/pdf-metadata/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Info className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Metadata
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/pdf-organizer/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <LayoutGrid className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Organizer
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/pdf-redact/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Eraser className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Redact
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/pdf-compare/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Search className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Compare
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/pdf-to-markdown/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Braces className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF to Markdown
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/pdf-extract-pages/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <FileInput className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    PDF Extract Pages
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/pdf-add-text/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Type className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Add Text to PDF
                  </Link>
                </li>
                <li><Link prefetch={false} href="/pdf-annotate/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Brush className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Annotate</Link></li>
                <li><Link prefetch={false} href="/pdf-sign/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Fingerprint className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Sign</Link></li>
                <li><Link prefetch={false} href="/pdf-form-filler/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FileInput className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Form Filler</Link></li>
                <li><Link prefetch={false} href="/pdf-form-maker/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><LayoutGrid className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Form Maker</Link></li>
                <li><Link prefetch={false} href="/pdf-add-image/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Images className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Add Image to PDF</Link></li>
                <li><Link prefetch={false} href="/pdf-image-extract/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FileImage className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Extract PDF Images</Link></li>
                <li><Link prefetch={false} href="/pdf-ocr/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Search className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF OCR</Link></li>
                <li><Link prefetch={false} href="/pdf-viewer/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ZoomIn className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Viewer</Link></li>
                <li><Link prefetch={false} href="/pdf-reader/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BookOpen className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Reader</Link></li>
                <li><Link prefetch={false} href="/pdf-edit/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Pencil className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Edit</Link></li>
                <li><Link prefetch={false} href="/pdf-flipper/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FlipHorizontal className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Flipper</Link></li>
                <li><Link prefetch={false} href="/pdf-bookmarks/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BookOpen className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Bookmarks</Link></li>
                <li><Link prefetch={false} href="/pdf-booklet/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Layers className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Booklet</Link></li>
                <li><Link prefetch={false} href="/pdf-grayscale/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Contrast className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Grayscale</Link></li>
                <li><Link prefetch={false} href="/pdf-header-footer/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><AlignLeft className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Header &amp; Footer</Link></li>
                <li><Link prefetch={false} href="/pdf-links/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Link2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Links</Link></li>
                <li><Link prefetch={false} href="/pdf-attachments/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Package className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Attachments</Link></li>
                <li><Link prefetch={false} href="/pdf-word-count/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Sigma className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Word Count</Link></li>
                <li><Link prefetch={false} href="/text-to-pdf/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FileCode className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Text to PDF</Link></li>
                <li><Link prefetch={false} href="/blank-pdf/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Square className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Blank PDF</Link></li>
                <li><Link prefetch={false} href="/pdf-to-word/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FileType className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF to Word</Link></li>
                <li><Link prefetch={false} href="/pdf-to-text/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FileText className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF to Text</Link></li>
                <li><Link prefetch={false} href="/pdf-bates-numbering/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Hash className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Bates Numbering</Link></li>
                <li><Link prefetch={false} href="/pdf-background/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Droplets className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Background</Link></li>
                <li><Link prefetch={false} href="/pdf-sanitize/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Eraser className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />PDF Sanitizer</Link></li>
              </ExpandableUl>
            </div>

            {/* ── Column: Calculators ── */}
            {/* ── Column 5d: Calculators ── */}
            <div>
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground mb-8">
                Calculator Tools
              </h3>
              <ExpandableUl groupKey="calculators" cap={10} unit="calculator tools">
                <li><Link prefetch={false} href="/calculators/" className="group flex items-center gap-2 text-xs font-black uppercase tracking-widest text-primary dark:text-primary-400 hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Calculator className="h-3.5 w-3.5 shrink-0" />Calculator Tools Home</Link></li>
                <li><Link prefetch={false} href="/basic-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Calculator className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Basic Calculator</Link></li>
                <li><Link prefetch={false} href="/percentage-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Percent className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Percentage Calculator</Link></li>
                <li><Link prefetch={false} href="/scientific-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FunctionSquare className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Scientific Calculator</Link></li>
                <li><Link prefetch={false} href="/bmi-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Scale className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />BMI Calculator</Link></li>
                <li><Link prefetch={false} href="/age-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CalendarDays className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Age Calculator</Link></li>
                <li><Link prefetch={false} href="/loan-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><DollarSign className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Loan Calculator</Link></li>
                <li><Link prefetch={false} href="/mortgage-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Landmark className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Mortgage Calculator</Link></li>
                <li><Link prefetch={false} href="/compound-interest-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><TrendingUp className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Compound Interest</Link></li>
                <li><Link prefetch={false} href="/tip-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Receipt className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Tip Calculator</Link></li>
                <li><Link prefetch={false} href="/discount-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BadgePercent className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Discount Calculator</Link></li>
                <li><Link prefetch={false} href="/fraction-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Divide className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Fraction Calculator</Link></li>
                <li><Link prefetch={false} href="/gpa-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><GraduationCap className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />GPA Calculator</Link></li>
                <li><Link prefetch={false} href="/date-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CalendarDays className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Date Calculator</Link></li>
                <li><Link prefetch={false} href="/unit-converter/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Ruler className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Unit Converter</Link></li>
                <li><Link prefetch={false} href="/statistics-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BarChart3 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Statistics Calculator</Link></li>
                <li><Link prefetch={false} href="/retirement-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><PiggyBank className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Retirement Calculator</Link></li>
                <li><Link prefetch={false} href="/auto-loan-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Car className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Auto Loan Calculator</Link></li>
                <li><Link prefetch={false} href="/salary-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Wallet className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Salary Calculator</Link></li>
                <li><Link prefetch={false} href="/roi-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><TrendingUp className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />ROI Calculator</Link></li>
                <li><Link prefetch={false} href="/income-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Receipt className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Income Tax Calculator</Link></li>
                <li><Link prefetch={false} href="/sales-tax-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BadgePercent className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Sales Tax Calculator</Link></li>
                <li><Link prefetch={false} href="/markup-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Tag className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Markup Calculator</Link></li>
                <li><Link prefetch={false} href="/square-footage-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Ruler className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Square Footage</Link></li>
                <li><Link prefetch={false} href="/concrete-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Hammer className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Concrete Calculator</Link></li>
                <li><Link prefetch={false} href="/quadratic-equation-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FunctionSquare className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Quadratic Equation</Link></li>
                <li><Link prefetch={false} href="/time-card-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Clock className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Time Card Calculator</Link></li>
                <li><Link prefetch={false} href="/fuel-cost-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Fuel className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Fuel Cost Calculator</Link></li>
                              <li><Link prefetch={false} href="/401k-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Briefcase className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />401K Calculator</Link></li>
                <li><Link prefetch={false} href="/amortization-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Table2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Amortization Calculator</Link></li>
                <li><Link prefetch={false} href="/annuity-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Repeat className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Annuity Calculator</Link></li>
                <li><Link prefetch={false} href="/annuity-payout-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CalendarDays className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Annuity Payout Calculator</Link></li>
                <li><Link prefetch={false} href="/apr-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BadgePercent className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />APR Calculator</Link></li>
                <li><Link prefetch={false} href="/area-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Crop className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Area Calculator</Link></li>
                <li><Link prefetch={false} href="/auto-lease-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Car className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Auto Lease Calculator</Link></li>
                <li><Link prefetch={false} href="/average-return-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BarChart3 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Average Return Calculator</Link></li>
                <li><Link prefetch={false} href="/bandwidth-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Wifi className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Bandwidth Calculator</Link></li>
                <li><Link prefetch={false} href="/big-number-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Hash className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Big Number Calculator</Link></li>
                <li><Link prefetch={false} href="/binary-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Binary className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Binary Calculator</Link></li>
                <li><Link prefetch={false} href="/boat-loan-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Car className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Boat Loan Calculator</Link></li>
                <li><Link prefetch={false} href="/bond-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ScrollText className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Bond Calculator</Link></li>
                <li><Link prefetch={false} href="/btu-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Thermometer className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />BTU Calculator</Link></li>
                <li><Link prefetch={false} href="/budget-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Wallet className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Budget Calculator</Link></li>
                <li><Link prefetch={false} href="/business-loan-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Building className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Business Loan Calculator</Link></li>
                <li><Link prefetch={false} href="/canadian-mortgage-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Building2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Canadian Mortgage Calculator</Link></li>
                <li><Link prefetch={false} href="/cash-back-or-low-interest-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BadgePercent className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Cash Back or Low Interest Calculator</Link></li>
                <li><Link prefetch={false} href="/cd-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Archive className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />CD Calculator</Link></li>
                <li><Link prefetch={false} href="/circle-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Circle className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Circle Calculator</Link></li>
                <li><Link prefetch={false} href="/college-cost-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BookOpen className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />College Cost Calculator</Link></li>
                <li><Link prefetch={false} href="/commission-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ShoppingBag className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Commission Calculator</Link></li>
                <li><Link prefetch={false} href="/confidence-interval-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><SlidersHorizontal className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Confidence Interval Calculator</Link></li>
                <li><Link prefetch={false} href="/credit-card-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CreditCard className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Credit Card Calculator</Link></li>
                <li><Link prefetch={false} href="/credit-card-payoff-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CalendarRange className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Credit Cards Payoff Calculator</Link></li>
                <li><Link prefetch={false} href="/currency-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ArrowRightLeft className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Currency Calculator</Link></li>
                <li><Link prefetch={false} href="/day-counter/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CalendarDays className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Day Counter</Link></li>
                <li><Link prefetch={false} href="/day-of-the-week-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CalendarDays className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Day of the Week Calculator</Link></li>
                <li><Link prefetch={false} href="/debt-consolidation-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Merge className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Debt Consolidation Calculator</Link></li>
                <li><Link prefetch={false} href="/debt-payoff-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><TrendingDown className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Debt Payoff Calculator</Link></li>
                <li><Link prefetch={false} href="/debt-ratio-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Scale className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Debt-to-Income Ratio Calculator</Link></li>
                <li><Link prefetch={false} href="/density-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Beaker className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Density Calculator</Link></li>
                <li><Link prefetch={false} href="/depreciation-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Factory className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Depreciation Calculator</Link></li>
                <li><Link prefetch={false} href="/dew-point-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Droplets className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Dew Point Calculator</Link></li>
                <li><Link prefetch={false} href="/dice-roller/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Gamepad2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Dice Roller</Link></li>
                <li><Link prefetch={false} href="/distance-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><MapPin className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Distance Calculator</Link></li>
                <li><Link prefetch={false} href="/down-payment-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><PiggyBank className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Down Payment Calculator</Link></li>
                <li><Link prefetch={false} href="/electricity-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Lightbulb className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Electricity Calculator</Link></li>
                <li><Link prefetch={false} href="/engine-horsepower-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Wrench className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Engine Horsepower Calculator</Link></li>
                <li><Link prefetch={false} href="/estate-tax-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FileText className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Estate Tax Calculator</Link></li>
                <li><Link prefetch={false} href="/exponent-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FunctionSquare className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Exponent Calculator</Link></li>
                <li><Link prefetch={false} href="/factor-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Grid3X3 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Factor Calculator</Link></li>
                <li><Link prefetch={false} href="/fha-loan-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Landmark className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />FHA Loan Calculator</Link></li>
                <li><Link prefetch={false} href="/finance-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Calculator className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Finance Calculator</Link></li>
                <li><Link prefetch={false} href="/future-value-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ArrowUp className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Future Value Calculator</Link></li>
                <li><Link prefetch={false} href="/gas-mileage-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Fuel className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Gas Mileage Calculator</Link></li>
                <li><Link prefetch={false} href="/gdp-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Activity className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />GDP Calculator</Link></li>
                <li><Link prefetch={false} href="/golf-handicap-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CircleDot className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Golf Handicap Calculator</Link></li>
                <li><Link prefetch={false} href="/grade-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Award className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Grade Calculator</Link></li>
                <li><Link prefetch={false} href="/gravel-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Truck className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Gravel Calculator</Link></li>
                <li><Link prefetch={false} href="/gcf-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><GitCompare className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Greatest Common Factor Calculator</Link></li>
                <li><Link prefetch={false} href="/half-life-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Atom className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Half-Life Calculator</Link></li>
                <li><Link prefetch={false} href="/heat-index-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Sun className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Heat Index Calculator</Link></li>
                <li><Link prefetch={false} href="/height-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Maximize2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Height Calculator</Link></li>
                <li><Link prefetch={false} href="/heloc-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Wallet className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />HELOC Calculator</Link></li>
                <li><Link prefetch={false} href="/hex-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Code2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Hex Calculator</Link></li>
                <li><Link prefetch={false} href="/home-equity-loan-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Home className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Home Equity Loan Calculator</Link></li>
                <li><Link prefetch={false} href="/horsepower-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Settings className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Horsepower Calculator</Link></li>
                <li><Link prefetch={false} href="/hours-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Hourglass className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Hours Calculator</Link></li>
                <li><Link prefetch={false} href="/house-affordability-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Home className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />House Affordability Calculator</Link></li>
                <li><Link prefetch={false} href="/inflation-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Activity className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Inflation Calculator</Link></li>
                <li><Link prefetch={false} href="/interest-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Coins className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Interest Calculator</Link></li>
                <li><Link prefetch={false} href="/interest-rate-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Percent className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Interest Rate Calculator</Link></li>
                <li><Link prefetch={false} href="/investment-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><TrendingUp className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Investment Calculator</Link></li>
                <li><Link prefetch={false} href="/ip-subnet-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Network className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />IP Subnet Calculator</Link></li>
                <li><Link prefetch={false} href="/ira-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Landmark className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />IRA Calculator</Link></li>
                <li><Link prefetch={false} href="/irr-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><LineChart className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />IRR Calculator</Link></li>
                <li><Link prefetch={false} href="/lease-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ClipboardList className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Lease Calculator</Link></li>
                <li><Link prefetch={false} href="/lcm-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Combine className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Least Common Multiple Calculator</Link></li>
                <li><Link prefetch={false} href="/log-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Sigma className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Log Calculator</Link></li>
                <li><Link prefetch={false} href="/long-division-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Divide className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Long Division Calculator</Link></li>
                <li><Link prefetch={false} href="/margin-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Scale className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Margin Calculator</Link></li>
                <li><Link prefetch={false} href="/mass-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Weight className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Mass Calculator</Link></li>
                <li><Link prefetch={false} href="/matrix-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Sliders className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Matrix Calculator</Link></li>
                <li><Link prefetch={false} href="/mean-median-mode-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><BarChart3 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Mean, Median, Mode, Range Calculator</Link></li>
                <li><Link prefetch={false} href="/mileage-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Route className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Mileage Calculator</Link></li>
                <li><Link prefetch={false} href="/molarity-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><FlaskConical className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Molarity Calculator</Link></li>
                <li><Link prefetch={false} href="/molecular-weight-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Pipette className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Molecular Weight Calculator</Link></li>
                <li><Link prefetch={false} href="/mortgage-payoff-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><TrendingDown className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Mortgage Payoff Calculator</Link></li>
                <li><Link prefetch={false} href="/mortgage-calculator-uk/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><House className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />UK Mortgage Calculator</Link></li>
                <li><Link prefetch={false} href="/mulch-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Leaf className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Mulch Calculator</Link></li>
                <li><Link prefetch={false} href="/mutual-fund-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Boxes className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Mutual Fund Calculator</Link></li>
                <li><Link prefetch={false} href="/number-sequence-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ListOrdered className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Number Sequence Calculator</Link></li>
                <li><Link prefetch={false} href="/ohms-law-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Gauge className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Ohm's Law Calculator</Link></li>
                <li><Link prefetch={false} href="/payback-period-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Hourglass className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Payback Period Calculator</Link></li>
                <li><Link prefetch={false} href="/payment-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Receipt className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Payment Calculator</Link></li>
                <li><Link prefetch={false} href="/pension-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Award className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Pension Calculator</Link></li>
                <li><Link prefetch={false} href="/percent-error-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><PercentCircle className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Percent Error Calculator</Link></li>
                <li><Link prefetch={false} href="/permutation-combination-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Columns2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Permutation and Combination Calculator</Link></li>
                <li><Link prefetch={false} href="/p-value-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><PercentCircle className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />P-Value Calculator</Link></li>
                <li><Link prefetch={false} href="/personal-loan-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Banknote className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Personal Loan Calculator</Link></li>
                <li><Link prefetch={false} href="/present-value-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Coins className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Present Value Calculator</Link></li>
                <li><Link prefetch={false} href="/probability-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Sparkles className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Probability Calculator</Link></li>
                <li><Link prefetch={false} href="/pythagorean-theorem-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Square className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Pythagorean Theorem Calculator</Link></li>
                <li><Link prefetch={false} href="/random-number-generator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Shuffle className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Random Number Generator</Link></li>
                <li><Link prefetch={false} href="/ratio-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><SplitSquareHorizontal className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Ratio Calculator</Link></li>
                <li><Link prefetch={false} href="/real-estate-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><House className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Real Estate Calculator</Link></li>
                <li><Link prefetch={false} href="/refinance-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><RefreshCw className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Refinance Calculator</Link></li>
                <li><Link prefetch={false} href="/rent-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Building2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Rent Calculator</Link></li>
                <li><Link prefetch={false} href="/rent-vs-buy-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ArrowLeftRight className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Rent vs. Buy Calculator</Link></li>
                <li><Link prefetch={false} href="/rental-property-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Warehouse className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Rental Property Calculator</Link></li>
                <li><Link prefetch={false} href="/repayment-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><RefreshCcw className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Repayment Calculator</Link></li>
                <li><Link prefetch={false} href="/resistor-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Sliders className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Resistor Color Code Calculator</Link></li>
                <li><Link prefetch={false} href="/right-triangle-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Ruler className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Right Triangle Calculator</Link></li>
                <li><Link prefetch={false} href="/rmd-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Table2 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />RMD Calculator</Link></li>
                <li><Link prefetch={false} href="/roman-numeral-converter/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Languages className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Roman Numeral Converter</Link></li>
                <li><Link prefetch={false} href="/roofing-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><HardHat className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Roofing Calculator</Link></li>
                <li><Link prefetch={false} href="/root-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Spline className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Root Calculator</Link></li>
                <li><Link prefetch={false} href="/roth-ira-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ShieldCheck className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Roth IRA Calculator</Link></li>
                <li><Link prefetch={false} href="/rounding-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CircleDot className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Rounding Calculator</Link></li>
                <li><Link prefetch={false} href="/sample-size-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Scan className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Sample Size Calculator</Link></li>
                <li><Link prefetch={false} href="/savings-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><PiggyBank className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Savings Calculator</Link></li>
                <li><Link prefetch={false} href="/scientific-notation-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Type className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Scientific Notation Calculator</Link></li>
                <li><Link prefetch={false} href="/shoe-size-conversion/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><ShoppingBag className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Shoe Size Conversion</Link></li>
                <li><Link prefetch={false} href="/simple-interest-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><DollarSign className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Simple Interest Calculator</Link></li>
                <li><Link prefetch={false} href="/sleep-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Moon className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Sleep Calculator</Link></li>
                <li><Link prefetch={false} href="/slope-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><TrendingUp className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Slope Calculator</Link></li>
                <li><Link prefetch={false} href="/social-security-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Users className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Social Security Calculator</Link></li>
                <li><Link prefetch={false} href="/speed-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Zap className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Speed Calculator</Link></li>
                <li><Link prefetch={false} href="/stair-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><MoveVertical className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Stair Calculator</Link></li>
                <li><Link prefetch={false} href="/student-loan-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><GraduationCap className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Student Loan Calculator</Link></li>
                <li><Link prefetch={false} href="/surface-area-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Layers className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Surface Area Calculator</Link></li>
                <li><Link prefetch={false} href="/tile-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><LayoutGrid className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Tile Calculator</Link></li>
                <li><Link prefetch={false} href="/time-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Clock className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Time Calculator</Link></li>
                <li><Link prefetch={false} href="/time-duration-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><CalendarRange className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Time Duration Calculator</Link></li>
                <li><Link prefetch={false} href="/time-zone-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Globe className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Time Zone Calculator</Link></li>
                <li><Link prefetch={false} href="/tire-size-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Circle className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Tire Size Calculator</Link></li>
                <li><Link prefetch={false} href="/triangle-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Shapes className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Triangle Calculator</Link></li>
                <li><Link prefetch={false} href="/va-mortgage-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Shield className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />VA Mortgage Calculator</Link></li>
                <li><Link prefetch={false} href="/vat-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Stamp className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />VAT Calculator</Link></li>
                <li><Link prefetch={false} href="/voltage-drop-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Zap className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Voltage Drop Calculator</Link></li>
                <li><Link prefetch={false} href="/volume-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Package className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Volume Calculator</Link></li>
                <li><Link prefetch={false} href="/weight-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Scale className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Weight Calculator</Link></li>
                <li><Link prefetch={false} href="/wind-chill-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Cloud className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Wind Chill Calculator</Link></li>
                <li><Link prefetch={false} href="/z-score-calculator/" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"><Gauge className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />Z-score Calculator</Link></li>
            </ExpandableUl>
            </div>

            {/* ── Column: Image Tools ── */}
            {/* ── Column 5b: Image Tools ── */}
            <div>
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground mb-8">
                Image Tools
              </h3>
              <ExpandableUl groupKey="image" cap={10} unit="image tools">
                <li>
                  <Link prefetch={false}
                    href="/image-tools/"
                    className="group flex items-center gap-2 text-xs font-black uppercase tracking-widest text-primary dark:text-primary-400 hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                    Image Tools Home
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-resizer/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Maximize className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Resizer
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-compressor/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Gauge className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Compressor
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-converter/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <ArrowRightLeft className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Converter
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-cropper/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Crop className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Cropper
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-rotator/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <RotateCw className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Rotator
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-flipper/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <FlipHorizontal className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Flipper
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/bulk-image-resizer/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Images className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Bulk Image Resizer
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-to-pixel/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Grid3x3 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Pixel Art Converter
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-to-bw/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Contrast className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    B&amp;W Converter
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-to-blur/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Aperture className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Blur
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-upscaler/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <ZoomIn className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Upscaler
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-to-oil-painting/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Brush className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Oil Painting
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/book-cover-designer/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <BookOpen className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Book Cover Designer
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-to-pdf/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <FileText className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image to PDF
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-watermark/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Type className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Watermark
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-border/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Square className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Border
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-color-picker/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Pipette className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Color Picker
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-combiner/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Layers className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Combiner
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-collage/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <LayoutGrid className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Collage
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-splitter/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Grid3x3 className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    Image Splitter
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-exif-remover/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <ShieldCheck className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    EXIF Remover
                  </Link>
                </li>
                <li>
                  <Link prefetch={false}
                    href="/image-exif-viewer/"
                    className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] no-underline"
                  >
                    <Camera className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                    EXIF Viewer
                  </Link>
                </li>
              </ExpandableUl>
            </div>

          </div>



          {/* ═══════════════════════════════════════════════════════════════════
              BOTTOM BAR: Copyright + Legal links
          ═══════════════════════════════════════════════════════════════════ */}
          <div className="pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row justify-between items-center gap-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground text-center lg:text-left">
              &copy; {new Date().getFullYear()} QREndless. Built for privacy-first speed.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-2">
              <Link prefetch={false}
                href={LEGAL_HREF.about}
                className="text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] px-2 sm:px-0 no-underline"
              >
                About
              </Link>
              <Link prefetch={false}
                href={LEGAL_HREF.contact}
                className="text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] px-2 sm:px-0 no-underline"
              >
                Contact Us
              </Link>
              <Link prefetch={false}
                href={LEGAL_HREF.privacy}
                className="text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] px-2 sm:px-0 no-underline"
              >
                Privacy
              </Link>
              <Link prefetch={false}
                href={LEGAL_HREF.terms}
                className="text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] px-2 sm:px-0 no-underline"
              >
                Terms
              </Link>
              <Link prefetch={false}
                href={LEGAL_HREF.disclaimer}
                className="text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] px-2 sm:px-0 no-underline"
              >
                Disclaimer
              </Link>
              <Link prefetch={false}
                href={LEGAL_HREF.cookies}
                className="text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] px-2 sm:px-0 no-underline"
              >
                Cookies
              </Link>
              <Link prefetch={false}
                href="/sitemap-page/"
                className="text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-primary-500 transition-colors min-h-[44px] sm:min-h-[28px] px-2 sm:px-0 no-underline"
              >
                Sitemap
              </Link>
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
