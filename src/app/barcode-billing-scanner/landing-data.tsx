'use client';

/**
 * Barcode Billing Scanner — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in BillingLandingPage.tsx:
 * HowItWorksSection → steps, BillingFeaturesSection → features,
 * SecuritySection → security (REAL tool content, kept verbatim), UseCasesSection
 * → useCases, FAQSection → faq, the SEO hero h2 → hero. Problems and
 * free-forever had no old section — they come from the barcode family
 * boilerplate (engine facts: @zxing/library camera decoding, qrcode UPI QR
 * generation, browser local-storage persistence), with problems #2 and #3
 * adapted to the POS context using the tool's real FAQ wording.
 *
 * Sections omitted (no real tool content — never invented):
 * - demo / formats / types / controls / compare: the tool is a multi-screen
 *   POS app (scan → cart → checkout → receipt); no demo image, download
 *   formats, or mode cards exist for it.
 * - finalCta: the old final CTA section is kept as JSX in the client because it
 *   contains an interactive "Start Billing Now" anchor that cannot be
 *   expressed in LandingFinalCta data.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  ScanLine,
  ShoppingCart,
  CreditCard,
  Printer,
  Store,
  QrCode,
  Receipt,
  Package,
  Lock,
  Shield,
  Globe,
  RefreshCw,
  Monitor,
} from '@/components/shared/sprite-icons';

export const barcodeBillingScannerLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <h2> SEO hero block) ───
  heroTitle: 'Free Barcode Billing Scanner Online',
  heroDescription:
    'Scan product barcodes to build a cart, accept cash or UPI Scan-to-Pay, and print 80mm thermal-style receipts — 100% in your browser, offline-first, nothing uploaded.',

  // ─── How it works (from old HowItWorksSection 1:1, details included) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Ring Up a Sale in 4 Simple Steps',
      description:
        'From scanning the first barcode to handing over the printed receipt — the full checkout flow takes seconds, entirely in your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Scan Product Barcode',
        description:
          'Point the camera at any product barcode — EAN-13, UPC-A, Code 128 and more are detected instantly. No barcode? Type the code manually or pick from saved products.',
        icon: ScanLine,
        details: [
          'Live camera scanning',
          'Instant beep + vibration feedback',
          'Manual barcode entry fallback',
          'Duplicate scans merge into cart',
        ],
      },
      {
        num: '02',
        title: 'Build the Cart',
        description:
          'Every scan adds the item to the cart with quantity, unit price and line total — exactly like a supermarket POS terminal. Adjust quantities with one tap.',
        icon: ShoppingCart,
        details: [
          'Auto quantity merge',
          'Per-item totals updated live',
          'Remove or clear items anytime',
          'Cart survives page refresh',
        ],
      },
      {
        num: '03',
        title: 'Checkout — Cash or UPI',
        description:
          'Review the order, adjust quantities, then accept cash or show the UPI Scan-to-Pay QR. The QR encodes the exact total with your shop UPI ID — any UPI app can pay it.',
        icon: CreditCard,
        details: [
          'Subtotal, tax & grand total',
          'Cash payment flow',
          'UPI QR generated from upi:// string',
          'Works with GPay, PhonePe, Paytm & more',
        ],
      },
      {
        num: '04',
        title: 'Print the Receipt',
        description:
          'One tap prints an 80mm thermal-style receipt with shop details, itemized lines and totals — straight from the browser print dialog to any receipt printer.',
        icon: Printer,
        details: [
          '80mm thermal receipt layout',
          'Shop name, address & phone printed',
          'Itemized lines with quantities',
          'Print to paper or save as PDF',
        ],
      },
    ],
  },

  // ─── Feature spotlights (from old BillingFeaturesSection 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Everything a Counter-Top POS Needs',
      description:
        'A complete point-of-sale workflow — scanning, cart, payments, receipts and catalog — converted screen-for-screen from the original Flutter billing app.',
    },
    items: [
      {
        icon: ScanLine,
        title: 'Camera Barcode Scanning',
        description:
          'Uses your device camera with a fast in-browser decoder. Scan retail barcodes to add products to the cart — the same workflow as handheld POS scanners, no hardware needed.',
        details: [
          'EAN-13, EAN-8, UPC-A, UPC-E',
          'Code 128, Code 39, ITF, Codabar',
          'Flashlight toggle for dark stores',
          'Manual code entry fallback',
        ],
        badges: ['Live Camera', 'Multi-Format', 'Beep Feedback'],
      },
      {
        icon: ShoppingCart,
        title: 'Smart Cart & Totals',
        description:
          'Scanned items merge into a live cart with quantity steppers and per-line totals. Subtotal, tax and grand total are computed exactly like the original billing app.',
        details: [
          'Quantity merge on duplicate scans',
          'Per-item line totals',
          'Subtotal → tax → grand total',
          'Clear cart or remove single items',
        ],
        badges: ['Live Totals', 'Tax Aware', 'One-Tap Edit'],
      },
      {
        icon: QrCode,
        title: 'UPI Scan-to-Pay QR',
        description:
          'Enter your shop UPI ID once and every checkout generates a payment QR encoding the exact amount. Customers scan with any UPI app — money lands in your account directly.',
        details: [
          'upi:// payment string',
          'Exact amount pre-filled',
          'Shop UPI ID saved once',
          'Any UPI app compatible',
        ],
        badges: ['upi:// Standard', 'Exact Amount', 'All UPI Apps'],
      },
      {
        icon: Receipt,
        title: '80mm Thermal Receipts',
        description:
          'Print itemized receipts through the standard browser print dialog — perfect for 80mm thermal printers, or save receipts as PDF for digital records.',
        details: [
          'Shop header with address & phone',
          'Itemized lines with qty & price',
          'Totals, tax and footer message',
          'Paper or PDF output',
        ],
        badges: ['80mm Layout', 'PDF Export', 'Branded'],
      },
      {
        icon: Package,
        title: 'Product Management',
        description:
          'Add, edit and delete products with barcode, name, price and details. Scan-ready — saved products are found instantly when their barcode comes up.',
        details: [
          'Full add / edit / delete flow',
          'Barcode & price validation',
          'Search your catalog',
          'Instant cart integration',
        ],
        badges: ['CRUD', 'Validated', 'Searchable'],
      },
      {
        icon: Store,
        title: 'Shop Details & Settings',
        description:
          'Configure your shop name, address, phone, UPI ID and receipt footer once — every receipt and payment QR uses them automatically from then on.',
        details: [
          'Shop profile saved on device',
          'UPI ID for payment QRs',
          'Custom receipt footer text',
          'Persistent across sessions',
        ],
        badges: ['Shop Profile', 'UPI Ready', 'Persistent'],
      },
    ],
  },

  // ─── Security (REAL content from the old SecuritySection, kept verbatim) ───
  security: {
    header: {
      badge: 'Privacy & Security',
      title: 'Your Shop Data Never Leaves Your Device',
      description:
        'No account, no cloud, no tracking — the entire POS runs locally in your browser.',
    },
    items: [
      {
        icon: Lock,
        title: '100% On-Device Storage',
        description:
          'Products, shop details and cart live in your browser local storage — the same offline-first model as the original Hive database. Nothing is transmitted.',
      },
      {
        icon: Shield,
        title: 'No Server Uploads',
        description:
          'Barcodes are decoded inside your browser tab. Product data, prices and payment QRs never leave your device — there is no backend to leak them.',
      },
      {
        icon: Globe,
        title: 'Works Offline',
        description:
          'Once the page is loaded, scanning, billing and receipt printing keep working without an internet connection. Ideal for market stalls and weak-signal shops.',
      },
      {
        icon: RefreshCw,
        title: 'Refresh-Proof Data',
        description:
          'Close the tab, refresh, or come back tomorrow — your catalog, shop profile and last cart are restored automatically from local storage.',
      },
    ],
  },

  // ─── Use cases (from old UseCasesSection 1:1; no tags in the old content) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Built for Every Counter',
      description:
        'One browser tab replaces a full billing terminal — anywhere you sell, it bills.',
    },
    items: [
      {
        icon: ShoppingCart,
        title: 'Kirana & Retail Shops',
        description:
          'Turn any phone or tablet at the counter into a barcode-billing terminal with UPI payments and printed receipts.',
      },
      {
        icon: Store,
        title: 'Cafés & Food Counters',
        description:
          'Build quick product lists for menu items, bill customers in seconds, and print or share receipts instantly.',
      },
      {
        icon: Package,
        title: 'Market Stalls & Pop-Ups',
        description:
          'No POS hardware needed — scan, bill and accept UPI payments even with no signal, fully offline.',
      },
      {
        icon: Monitor,
        title: 'Home & Small Business',
        description:
          'Track products, prices and sales on a spare laptop or tablet — a zero-cost POS that stays private.',
      },
    ],
  },

  // ─── Problems solved (barcode family boilerplate; #2/#3 adapted to the POS
  //     context using the tool's real FAQ wording) ───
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
          'Most barcode generators upload your data to a server and stamp watermarks or sign-up walls on results.',
        solution:
          'This tool scans, bills, and stores everything locally in your browser — your shop data never leaves your device, and every feature is free.',
      },
      {
        problem:
          'POS and billing software needs installation, licenses, and updates for one shop counter.',
        solution:
          'Nothing to install. The tool works in any modern browser on phone, tablet, and desktop.',
      },
      {
        problem:
          'Cloud POS systems store your products, prices, and sales on their servers — and charge monthly fees for the privilege.',
        solution:
          'Everything — products, shop details, cart and receipts — is stored in your browser local storage on your own device. There are no accounts and no servers holding your data.',
      },
      {
        problem:
          'Server-based tools are slow and stop working when the connection drops.',
        solution:
          'Processing is instant and local. Once the page is loaded it even works offline.',
      },
    ],
  },

  // ─── Free forever (boilerplate items = old feature titles + universal items) ───
  freeForever: {
    badge: '100% Free',
    title: 'Every Feature Is Free — No Exceptions',
    description:
      'No premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, no usage caps.',
    items: [
      'Camera Barcode Scanning',
      'Smart Cart & Totals',
      'UPI Scan-to-Pay QR',
      '80mm Thermal Receipts',
      'Product Management',
      'Shop Details & Settings',
      'No sign-up, no account',
      'No watermarks',
      'Unlimited use — no daily caps',
      'Works on phone, tablet, and desktop',
    ],
    guaranteeTitle: 'Free Forever Guarantee',
    guaranteeText:
      'This tool will never charge you. Scanning, billing, and storage run inside your browser with the ZXing decoder and local storage, so there are no server costs to pass on to you. Every feature you see today will remain free tomorrow, next month, and forever.',
    guaranteeBadges: ['No Credit Card', 'No Sign-Up', 'No Watermarks', 'No Limits', 'No Expiry'],
  },

  // ─── FAQ (from old FAQSection verbatim — every question kept) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Frequently Asked Questions',
      description:
        'Everything you need to know about the browser-based barcode billing scanner.',
    },
    items: [
      {
        q: 'Is the barcode billing scanner free to use?',
        a: 'Yes — 100% free with no signup, no watermark and no usage limits. Open the page and start billing immediately.',
      },
      {
        q: 'Does it work offline?',
        a: 'Yes. After the page loads, scanning, cart, checkout, UPI QR generation and receipt printing all work without an internet connection. Your data is stored locally on the device.',
      },
      {
        q: 'What barcode types can the camera scanner read?',
        a: 'The in-browser decoder reads common retail symbologies including EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, ITF and Codabar. If a code will not scan, you can type it manually.',
      },
      {
        q: 'Is my product or sales data uploaded anywhere?',
        a: 'No. Everything — products, shop details, cart and receipts — is stored in your browser local storage on your own device. There are no accounts and no servers holding your data.',
      },
      {
        q: 'How does the UPI Scan-to-Pay QR work?',
        a: 'Save your shop UPI ID in Shop Details once. At checkout the app builds a standard upi:// payment string with the exact grand total and renders it as a QR code. Customers scan it with any UPI app — GPay, PhonePe, Paytm, BHIM — and the amount is pre-filled.',
      },
      {
        q: 'Can I print real thermal receipts?',
        a: 'Yes. Print Receipt opens the browser print dialog with an 80mm thermal-style layout. With an 80mm receipt printer connected to your device, choose the printer and it prints like a real POS receipt. You can also save receipts as PDF.',
      },
      {
        q: 'Can I add my own products with prices?',
        a: 'Yes. Product Management lets you add, edit and delete products with barcode, name and price. Saved products are matched instantly when their barcode is scanned at the counter.',
      },
      {
        q: 'Will my data survive a page refresh or browser restart?',
        a: 'Yes. Products, shop details and the current cart are persisted in local storage and restored automatically when you return — just like the Hive database in the original app.',
      },
    ],
  },

  // ─── Final CTA: omitted — the old final CTA section is kept as JSX in the
  //     client (interactive "Start Billing Now" anchor that cannot be
  //     expressed in LandingFinalCta data).
};
