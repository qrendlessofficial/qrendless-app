'use client';

/**
 * Barcode Embed — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in BarcodeEmbedClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq, hero title/tagline → hero. Security/problems/free-forever
 * come from the barcode family boilerplate adapted to this tool's real engine
 * facts: the default data-URI mode is fully local (bwip-js in-browser), while
 * the optional hosted-URL mode sends the data to the public bwipjs-api
 * service — never claimed otherwise.
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the marketing hero illustration is passed through as the demoImage
 *   node from the client.
 * - formats / types / controls / compare: the type catalog lives in the tool's
 *   dropdown + presets (engine JSX); no static landing equivalent existed.
 * - finalCta: the old final CTA section is kept as JSX in the client because it
 *   contains an anchor button and real cross-tool link rows that
 *   LandingFinalCta data cannot express.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import { TOTAL_BARCODE_TYPES } from '@/lib/barcode-catalog';
import {
  Shield,
  Lock,
  WifiOff,
  Globe,
  Zap,
  Code2,
  Download,
  MousePointerClick,
  Settings2,
  FileDown,
  ShoppingCart,
  Package,
  Building2,
  Smartphone,
  Users,
  Boxes,
  BookOpen,
  Pill,
} from '@/components/shared/sprite-icons';

export const barcodeEmbedLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old hero-title section) ───
  heroTitle: 'Barcode Embed — Add Barcodes to Any Website',
  heroDescription:
    'Generate an HTML or img embed tag for any barcode type. Copy and paste into your website, email, or document.',

  // ─── How it works (from old HOW_IT_WORKS; title WITHOUT the "1. " prefix;
  //     no details — the old content had title + description only) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Embed a Barcode in 3 Steps',
      description:
        'Pick a type, enter your data, copy the embed code — the preview renders live in your browser.',
    },
    items: [
      {
        num: '01',
        title: 'Choose Your Barcode',
        description: `Pick from ${TOTAL_BARCODE_TYPES}+ barcode types (Code128, EAN-13, UPC-A, Data Matrix, PDF417, QR Code, ISBN, ISSN, and more). Pick a preset (Book ISBN, Product UPC, URL QR) or configure manually.`,
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Enter Your Data',
        description:
          'Type the data to encode. The live preview renders instantly using bwip-js. Adjust scale, height, colors, alt text, and add an optional link wrapping the image.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Copy Code or Download PNG',
        description:
          'Copy the embed code (data-URI or hosted-URL mode), download the PNG, or copy the direct image URL. Paste it into your website HTML — the barcode appears automatically.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Why Choose Us',
      title: 'The Best Free Barcode Embed Widget',
      description:
        'A copy-ready HTML snippet for any website — fast, free. Rendered in your browser, embedded forever.',
    },
    items: [
      {
        icon: Zap,
        title: 'Real-Time Live Preview',
        description:
          'See your barcode render instantly with bwip-js (the same engine used in our Barcode Generator). No broken image URLs, no API dependency — the preview is rendered in your browser as you type.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: 'Two Embed Modes',
        description:
          'Default: data URI — fully self-contained HTML, works on any site, no external dependency. Optional: hosted URL — tiny HTML, served from a global barcode API.',
        color: 'from-emerald-600 to-emerald-500',
      },
      {
        icon: Code2,
        title: 'Copy-Ready HTML',
        description:
          'One click copies a clean, accessible <img> tag with proper alt text, optional border, padding, background, and a wrapping link. Drop it in WordPress, Shopify, plain HTML, or a CMS.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Download,
        title: 'Download PNG + URL',
        description:
          'Download the rendered PNG (print-ready) or copy the direct image URL — perfect for email signatures, PDFs, and platforms that strip data URIs.',
        color: 'from-teal-600 to-teal-500',
      },
    ],
  },

  // ─── Security (barcode family boilerplate — adapted honestly to the two
  //     embed modes: data-URI is fully local, hosted-URL uses a public API) ───
  security: {
    header: {
      badge: 'Security & Privacy',
      title: 'Data-URI Mode Keeps Your Data Local',
      description:
        'The default data-URI mode renders and embeds the barcode entirely in your browser. The optional hosted-URL mode fetches the image from a public barcode API on page load.',
    },
    items: [
      {
        icon: Shield,
        title: '100% Browser-Based Preview',
        description:
          'The live preview is rendered in your browser with bwip-js. In the default data-URI mode the barcode is embedded as base64 — nothing leaves your device.',
      },
      {
        icon: Lock,
        title: 'Zero Data Uploads (Data-URI Mode)',
        description:
          'Data-URI embeds are fully self-contained: no server roundtrip, no logging, no tracking. The HTML works even offline.',
      },
      {
        icon: Globe,
        title: 'Hosted-URL Mode Uses a Public API',
        description:
          'Hosted-URL mode sends the barcode data as URL parameters to the public bwipjs-api.metafloor.com service on each page load. qrendless.pro never proxies or logs your data.',
      },
      {
        icon: WifiOff,
        title: 'Works Offline (Data-URI Mode)',
        description:
          'Data-URI embeds render from the HTML itself, even from disk or cache. Hosted-URL embeds fetch the image from the public API on each page load.',
      },
    ],
  },

  // ─── Use cases (from old USE_CASES 1:1; the old cards had no tag chips) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Barcode Embeds for Every Industry',
      description:
        'From retail product pages to library catalogs and pharmaceutical safety pages — embed barcodes anywhere HTML lives.',
    },
    items: [
      {
        icon: ShoppingCart,
        title: 'Retail Product Pages',
        description:
          'Embed EAN-13 or UPC-A barcodes on product detail pages so customers can scan-and-buy in-store. No API key, no rate limit.',
      },
      {
        icon: Package,
        title: 'Shipping & Logistics',
        description:
          'Embed Code128 or GS1-128 barcodes on tracking pages, return labels, and warehouse pick-lists rendered as static HTML.',
      },
      {
        icon: Building2,
        title: 'Manufacturing & Parts',
        description:
          'Embed Data Matrix codes for parts identification, quality control, and traceability on internal documentation portals.',
      },
      {
        icon: Smartphone,
        title: 'Mobile Tickets & Passes',
        description:
          'Embed Aztec or QR codes on event tickets, boarding passes, and transit passes served from your own CMS.',
      },
      {
        icon: Users,
        title: 'Libraries & Archives',
        description:
          'Embed Codabar or Telepen barcodes on book detail pages so patrons can scan a book and pull up its catalog record.',
      },
      {
        icon: Boxes,
        title: 'Inventory & Warehousing',
        description:
          'Embed ITF-14 or Code 25 barcodes on bin labels, cycle-count sheets, and stock-location pages served from your WMS.',
      },
      {
        icon: BookOpen,
        title: 'Publishing & Books',
        description:
          'Embed ISBN-13 barcodes on book product pages. Connect the barcode to a purchase link so customers can buy with one scan.',
      },
      {
        icon: Pill,
        title: 'Pharmaceuticals',
        description:
          'Embed Pharmacode or PZN barcodes on medication information pages for patient safety verification and recall lookups.',
      },
    ],
  },

  // ─── Problems solved (barcode family boilerplate, adapted to PNG/data-URI
  //     output of this tool) ───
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
          'The default data-URI mode encodes everything locally in your browser — your data never leaves your device, and every feature is free.',
      },
      {
        problem:
          'Label and packaging software needs installation, licenses, and updates for one batch of codes.',
        solution:
          'Nothing to install. The tool works in any modern browser on phone, tablet, and desktop.',
      },
      {
        problem:
          'Free generators export tiny, low-resolution images that fail to scan or print cleanly.',
        solution:
          'Download print-ready PNGs or copy self-contained data-URI embeds — no watermarks, no resolution caps.',
      },
      {
        problem:
          'Server-based tools are slow and stop working when the connection drops.',
        solution:
          'Data-URI embeds render from the HTML itself — once the page is loaded the preview even works offline.',
      },
    ],
  },

  // ─── Free forever (old feature titles + universal items) ───
  freeForever: {
    badge: '100% Free',
    title: 'Every Feature Is Free — No Exceptions',
    description:
      'No premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, no usage caps.',
    items: [
      'Real-time live preview',
      'Two embed modes — data URI + hosted URL',
      'Copy-ready accessible HTML',
      'PNG download + direct image URL',
      'No sign-up, no account',
      'No watermarks',
      'Unlimited use — no daily caps',
      'Works on phone, tablet, and desktop',
    ],
    guaranteeTitle: 'Free Forever Guarantee',
    guaranteeText:
      'bwip-js renders every preview inside your browser, so there are no server costs to pass on to you. Every feature you see today will remain free tomorrow, next month, and forever.',
    guaranteeBadges: ['No Credit Card', 'No Sign-Up', 'No Watermarks', 'No Limits', 'No Expiry'],
  },

  // ─── FAQ (from old FAQ_ITEMS verbatim — EVERY question kept) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Frequently Asked Questions',
      description: 'Everything you need to know about the barcode embed widget.',
    },
    items: [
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
        a: 'Yes. The dropdown exposes every barcode type supported by bwip-js (the Barcode Writer in Pure JavaScript — the open-source port of Barcode Writer in Pure PostScript). Pick any type, see the live preview, copy the embed code. Linear (Code128, Code39, EAN-13, UPC-A, Codabar, Telepen), 2D (Data Matrix, PDF417, Aztec, QR Code), GS1 DataBar, HIBC, postal (Royal Mail, USPS, PostNet), and more.',
      },
      {
        q: 'Does the embed code work offline?',
        a: "In data-URI mode: yes — the embedded PNG image data is part of the HTML, so when a visitor loads the page (even from disk or cache), the barcode appears with zero network requests. In hosted-URL mode: the visitor's browser fetches the image from the public API on each page load.",
      },
    ],
  },
};
