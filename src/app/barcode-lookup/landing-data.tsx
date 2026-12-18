'use client';

/**
 * Barcode Lookup — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in BarcodeLookupClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, hero title → hero.
 *
 * ONLINE TOOL — this is NOT an offline/local-only tool: the browser queries the
 * public Open Food Facts and Open Library REST APIs directly. Security,
 * problems, and free-forever use the guide's online-lookup facts (no account,
 * no personal data, public databases, transparent sources) and NEVER claim
 * offline/local-only processing.
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the marketing hero illustration is passed through as the demoImage
 *   node from the client (together with the old hero CTA anchor).
 * - formats / types / controls / compare: no equivalent old content.
 * - finalCta: the old final CTA section is kept as JSX in the client because it
 *   contains an anchor button and real cross-tool link rows that
 *   LandingFinalCta data cannot express.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Shield,
  ShieldCheck,
  Lock,
  Globe,
  Zap,
  Database,
  History,
  Search,
  Package,
  ShoppingCart,
  Package2,
  Boxes,
  BookOpen,
  Pill,
  Truck,
} from '@/components/shared/sprite-icons';

export const barcodeLookupLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old hero-title section; the old hero had no
  //     tagline paragraph, so the description is a short factual line derived
  //     from the old feature/FAQ content) ───
  heroTitle: 'Barcode Lookup — Search Any UPC, EAN, or ISBN',
  heroDescription:
    'Enter a UPC, EAN, or ISBN barcode number and get product details from Open Food Facts and Open Library — free, no sign-up.',

  // ─── How it works (from old HOW_IT_WORKS; title WITHOUT the "1. " prefix;
  //     no details — the old content had title + description only) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Look Up a Product in 3 Steps',
      description:
        'Type a barcode, your browser queries the public databases directly, and the product record appears.',
    },
    items: [
      {
        num: '01',
        title: 'Enter Your Barcode',
        description:
          'Type or paste any UPC-A, EAN-13, EAN-8, or ISBN-13 barcode number. Dashes and spaces are stripped automatically. The check digit is validated.',
        icon: Search,
      },
      {
        num: '02',
        title: 'Browser Queries Public APIs',
        description:
          'Your browser fetches the product record directly. Food products hit the world.openfoodfacts.org REST API; books (978/979 prefix) hit Open Library. No middleman.',
        icon: Database,
      },
      {
        num: '03',
        title: 'View Product Details',
        description:
          'Get the product name, brand, categories, quantity, ingredients, nutrition and eco scores, plus the product image — ready to copy or export.',
        icon: Package,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Why Choose Us',
      title: 'The Best Free Barcode Lookup',
      description:
        'Look up any product by its barcode number — food, grocery, supplements, or books. Free, fast.',
    },
    items: [
      {
        icon: Zap,
        title: 'Instant Product Lookup',
        description:
          'Enter a UPC, EAN, or ISBN barcode number and get product details in milliseconds — name, brand, category, image, ingredients.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Database,
        title: 'Multi-Source Database',
        description:
          'Food and grocery products come from OpenFoodFacts. Books are looked up via the Open Library. UPC-A codes auto-convert to EAN-13.',
        color: 'from-emerald-600 to-emerald-500',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your barcode lookup runs in your browser. The request goes straight to the public databases — we do not proxy or log any of your queries.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: History,
        title: 'Persistent Recent Lookups',
        description:
          'The last 25 barcodes you searched are saved in your browser localStorage — they survive page reloads so you can re-view results without re-querying.',
        color: 'from-teal-600 to-teal-500',
      },
    ],
  },

  // ─── Security (ONLINE TOOL facts — never claim offline/local-only) ───
  security: {
    header: {
      badge: 'Security & Privacy',
      title: 'No Account, No Personal Data',
      description:
        'Lookups go directly from your browser to the public databases. We do not proxy, log, or store the barcodes you search.',
    },
    items: [
      {
        icon: Shield,
        title: 'No Account Needed',
        description:
          'Look up any barcode instantly without signing up, creating an account, or entering payment details.',
      },
      {
        icon: Lock,
        title: 'No Personal Data Required',
        description:
          'You only enter a product barcode — no name, email, or payment information is ever requested.',
      },
      {
        icon: Globe,
        title: 'Searches Public Product Databases',
        description:
          'The tool queries free public product databases (Open Food Facts, Open Library) to find product information.',
      },
      {
        icon: ShieldCheck,
        title: 'Transparent and Safe',
        description:
          'Product data comes from well-known open databases; qrendless.pro itself stores none of your lookups.',
      },
    ],
  },

  // ─── Use cases (from old USE_CASES 1:1; the old cards had no tag chips) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Barcode Lookup for Every Industry',
      description:
        'From grocery shelves to warehouse audits and library catalogs — instantly identify any product by its barcode.',
    },
    items: [
      {
        icon: ShoppingCart,
        title: 'Retail & Grocery',
        description:
          'Look up any product in your pantry or shelf to instantly get its name, brand, category, and image.',
      },
      {
        icon: Package2,
        title: 'Inventory Reconciliation',
        description:
          'Match a scanned EAN-13 or UPC-A against the OpenFoodFacts database to verify product identity during cycle counts.',
      },
      {
        icon: BookOpen,
        title: 'Books (ISBN)',
        description:
          'ISBN-13 barcodes (starting with 978 or 979) are queried against the Open Library database — book title, author, publisher, cover.',
      },
      {
        icon: Pill,
        title: 'Healthcare & Pharma',
        description:
          'Identify OTC and supplement products by their GTIN. Cross-reference ingredients and nutrition data for safety checks.',
      },
      {
        icon: Truck,
        title: 'Shipping & Receiving',
        description:
          'Verify incoming shipments by scanning the carton barcode against the OpenFoodFacts public database of food products.',
      },
      {
        icon: Boxes,
        title: 'Warehouse Audits',
        description:
          'Quickly identify unlabelled stock — scan the EAN-13, look it up, and copy the product name straight into your inventory sheet.',
      },
    ],
  },

  // ─── Problems solved (adapted honestly to an ONLINE lookup tool — no
  //     offline claims; emphasizes free, no sign-up, public databases,
  //     no personal data) ───
  problems: {
    header: {
      badge: 'Problems Solved',
      title: 'Every Barcode-Tool Headache — Fixed',
      description:
        'Real problems people have with online barcode tools, and exactly how this tool solves each one.',
      badgeColor: 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400',
    },
    items: [
      {
        problem:
          'Most product-database lookup services hide results behind paywalls, API keys, or daily query caps.',
        solution:
          'This lookup is free and unlimited — every search runs straight from your browser to the public databases, with no API key and no cap.',
      },
      {
        problem:
          'Retail barcode apps demand an account, your email, or an app installation for a single product search.',
        solution:
          'Nothing to install and nothing to sign up for. The tool works in any modern browser on phone, tablet, and desktop — no personal data is ever requested.',
      },
      {
        problem:
          'Product data on random lookup sites is scraped, stale, or unverifiable.',
        solution:
          'Results come from well-known open databases — Open Food Facts and Open Library — with a link to the source record for every product.',
      },
      {
        problem:
          'Lookup history on server-based tools is stored and profiled on their servers.',
        solution:
          'Your recent lookups are saved only in your own browser localStorage (last 25 entries) — never sent to any server, and clearable with one click.',
      },
    ],
  },

  // ─── Free forever (adapted to the online lookup tool) ───
  freeForever: {
    badge: '100% Free',
    title: 'Every Feature Is Free — No Exceptions',
    description:
      'No premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, no usage caps.',
    items: [
      'Instant product lookup',
      'Multi-source database — Open Food Facts + Open Library',
      '100% private — no proxy, no logging',
      'Persistent recent lookups in your browser',
      'No sign-up, no account',
      'No watermarks',
      'Unlimited lookups — no daily caps',
      'Works on phone, tablet, and desktop',
    ],
    guaranteeTitle: 'Free Forever Guarantee',
    guaranteeText:
      'The tool queries free public product databases directly from your browser, so there are no server costs to pass on to you. Every feature you see today will remain free tomorrow, next month, and forever.',
    guaranteeBadges: ['No Credit Card', 'No Sign-Up', 'No Watermarks', 'No Limits', 'No Expiry'],
  },

  // ─── FAQ (from old FAQ_ITEMS verbatim — EVERY question kept) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Frequently Asked Questions',
      description: 'Everything you need to know about the barcode lookup tool.',
    },
    items: [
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
    ],
  },
};
