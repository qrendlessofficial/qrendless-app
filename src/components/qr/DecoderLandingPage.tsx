'use client';

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useInViewViewport } from '@/lib/scroll-root-context';
import { DecoderApp } from '@/components/qr/DecoderApp';
import { useDecoderStore } from '@/lib/decoder-store';
import { useModeStore, type AppMode } from '@/lib/mode-store';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import {
  Upload,
  Zap,
  Code2,
  Copy,
  FileDown,
  Shield,
  CheckCircle2,
  QrCode,
  ArrowRight,
  Lock,
  Globe,
  Download,
  Share2,
  FileCode2,
  Braces,
  FileText,
  FileImage,
  Sparkles,
  XCircle,
  Link,
  Wifi,
  Mail,
  Phone,
  User,
  MapPin,
  Search,
  Package,
  Factory,
  ShoppingCart,
  HeartPulse,
  Ticket,
  GraduationCap,
  Building2,
  Truck,
  Cpu,
  BarChart3,
  ClipboardCheck,
  Smartphone,
  Database,
  Terminal,
  ChevronRight,
  ScanLine,
  Palette,
  Webhook,
  Network,
  Briefcase,
  List,
  Layers,
} from 'lucide-react';
import PremiumFooter from '@/components/shared/PremiumFooter';

// ─── SEO: Dynamic Meta Tags (title, description, canonical, OG, Twitter) ──────
// Since this is a client component, we inject meta tags via useEffect.
// The root layout.tsx already provides base metadata; this overrides for decoder mode.

function DecoderMetaTags() {
  useEffect(() => {
    const title = 'Free QR Code & Barcode Decoder — Read All Types Free & Unlimited | QREndless';
    const description =
      'Decode any QR code or barcode for free, unlimited. Upload an image and get the data in 9 formats — JSON, Python, JavaScript, SVG, HTML, CSS, Markdown, Base64, and raw text. Reads all types of QR codes and barcodes: QR Code, Data Matrix, Aztec, PDF417, Code 128, EAN-13, UPC-A, and 8 more formats. 100% free, no sign up, unlimited use, works offline in your browser. Extract WiFi passwords, vCard contacts, and web links from QR codes instantly.';
    const canonical = 'https://qrendless.pro/qr-decoder';
    const keywords =
      'free QR code decoder, barcode reader online free, decode QR code free unlimited, all types of QR barcode decoder, QR code to JSON free, online barcode decoder no sign up, QR to Python, QR to JavaScript, QR to SVG, QR to HTML, QR to CSS, QR to Markdown, QR to Base64, decode QR code from image, free QR decoder, online barcode decoder, vCard QR parser, WiFi QR password, QR code to code converter, barcode reader online, decode Data Matrix, decode Aztec, decode PDF417, EAN-13 decoder, Code 128 decoder, free barcode scanner online, read QR code online free, unlimited QR decoder, decode barcode free, QR code content reader, barcode to code converter, read all barcode types free, free unlimited QR code reader, decode any QR code free';

    // Title
    let el = document.querySelector('title');
    if (el) {
      el.textContent = title;
    } else {
      el = document.createElement('title');
      el.textContent = title;
      document.head.appendChild(el);
    }

    // Helper to set or create a meta tag
    const setMeta = (attr: string, val: string, content: string) => {
      let meta = document.querySelector(`meta[${attr}="${val}"]`) as HTMLMetaElement | null;
      if (meta) {
        meta.setAttribute('content', content);
      } else {
        meta = document.createElement('meta');
        meta.setAttribute(attr, val);
        meta.setAttribute('content', content);
        document.head.appendChild(meta);
      }
    };

    // Standard meta
    setMeta('name', 'description', description);
    setMeta('name', 'keywords', keywords);
    setMeta('name', 'robots', 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1');

    // Canonical
    let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (link) {
      link.setAttribute('href', canonical);
    } else {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      link.setAttribute('href', canonical);
      document.head.appendChild(link);
    }

    // Open Graph
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', canonical);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:site_name', 'QREndless');
    setMeta('property', 'og:image', 'https://qrendless.pro/og-decoder.png');
    setMeta('property', 'og:image:width', '1200');
    setMeta('property', 'og:image:height', '630');
    setMeta('property', 'og:image:alt', 'QREndless QR Code Decoder — Convert Any Barcode to 9 Code Formats');
    setMeta('property', 'og:locale', 'en_US');

    // Twitter Card
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', 'Free QR Code & Barcode Decoder — Read All Types Free & Unlimited');
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:image', 'https://qrendless.pro/og-decoder.png');
    setMeta('name', 'twitter:image:alt', 'QREndless QR Code Decoder — Convert Any Barcode to 9 Code Formats');

    // Article meta for freshness signal
    setMeta('property', 'article:published_time', '2024-06-01T00:00:00Z');
    setMeta('property', 'article:modified_time', new Date().toISOString().split('T')[0] + 'T00:00:00Z');
    setMeta('property', 'article:section', 'Developer Tools');
    setMeta('property', 'article:tag', 'QR Code Decoder');
    setMeta('property', 'article:tag', 'Barcode to Code');
    setMeta('property', 'article:tag', 'QR Code to Python');
    setMeta('property', 'article:tag', 'QR Code to JavaScript');

    // Cleanup on unmount — restore original meta
    return () => {
      // No cleanup needed; mode changes re-mount with new meta
    };
  }, []);

  return null;
}

// ─── Animation Variants ──────────────────────────────────────────────────────

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const staggerChild = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

// ─── Section Wrapper ─────────────────────────────────────────────────────────

function SectionWrapper({
  children,
  className = '',
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  const vp = useInViewViewport({ once: true, margin: '-60px' });
  return (
    <motion.section
      id={id}
      initial="visible"
      whileInView="visible"
      viewport={vp}
      variants={fadeUp}
      className={`py-16 sm:py-20 lg:py-24 px-4 sm:px-6 ${className}`}
    >
      <div className="mx-auto max-w-7xl">{children}</div>
    </motion.section>
  );
}

// ─── Section Header ──────────────────────────────────────────────────────────

function SectionHeader({
  badge,
  title,
  description,
  badgeColor = 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground',
}: {
  badge: string;
  title: string;
  description: string;
  badgeColor?: string;
}) {
  return (
    <div className="text-center mb-12 sm:mb-16">
      <Badge
        variant="outline"
        className={`mb-4 px-3 py-1 text-xs font-medium border-0 ${badgeColor}`}
      >
        {badge}
      </Badge>
      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-foreground mb-3">
        {title}
      </h2>
      <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
        {description}
      </p>
    </div>
  );
}

// ─── JSON-LD Schemas (A-to-Z SEO: FAQ + SoftwareApplication + WebApplication +
//   BreadcrumbList + HowTo + ItemList + Organization) ────────────────────────────

function JsonLdSchemas() {
  // 1. FAQ Schema — 20 questions for Google rich results
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'How to decode QR code from image?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload any barcode or QR code image (PNG, JPG, WebP, BMP, GIF) by dragging and dropping or clicking to select a file. The WASM-powered ZXing engine decodes the barcode instantly. You then see the decoded content and can convert it to 9 different code formats including JSON, Python, JavaScript, and more.',
        },
      },
      {
        '@type': 'Question',
        name: 'What code formats can I convert a QR code to?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'QREndless converts decoded QR code content into 9 code formats: Raw (decoded text as-is), JSON (structured data with parsed fields), SVG (re-generated QR as SVG), HTML (web-ready HTML with embedded QR image), Base64 (data URL), CSS (background-image with QR), Markdown (with QR image link), Python (ready-to-run script), and JavaScript (ready-to-run code).',
        },
      },
      {
        '@type': 'Question',
        name: 'How to convert QR code to Python code?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload a QR code image and select the Python format from the code format selector. QREndless generates a complete, ready-to-run Python script with the decoded content, auto-detected type, and deep parsing for vCard, WiFi, and URL data. The script includes proper string escaping for quotes, newlines, and special characters.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to convert QR code to JavaScript code?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload a QR code image and select the JavaScript format. QREndless generates a ready-to-run JavaScript file with the decoded content, type detection, and deep parsing for structured data types like vCard, WiFi, and URLs. URL sanitization blocks dangerous protocols like javascript: and data: for security.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I decode a vCard QR code to JSON?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. When you upload a vCard QR code, the JSON format automatically deep-parses the vCard into structured fields: name, phones, emails, organization, title, URLs, addresses, and notes. Each field is extracted and organized into a clean JSON object that you can use in any application.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to get WiFi password from QR code?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload a WiFi QR code image and select the JSON or Python format. The decoder deep-parses the WiFi string to extract the SSID (network name), password, encryption type (WPA/WEP/nopass), and whether the network is hidden. This information is available in JSON, Python, and JavaScript formats.',
        },
      },
      {
        '@type': 'Question',
        name: 'What barcode formats are supported?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The decoder supports 14 barcode formats: QR Code, Data Matrix, Aztec, PDF417 (2D formats) and Code 128, Code 39, Code 93, EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar (1D formats). All formats are auto-detected — no manual selection needed.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is this QR code decoder free?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, every feature is completely free forever. No premium tiers, no subscriptions, no credit card required, no sign-up needed, no watermarks, no feature limits, and no usage caps. All 9 code formats, 14 barcode formats, and deep parsing features are free.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does the decoder work offline?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, the decoder is 100% browser-based. Once the page loads, it works without an internet connection. All decoding happens locally using the WASM-powered ZXing engine running in your browser. No data is ever uploaded to any server — your images and decoded content never leave your device.',
        },
      },
      {
        '@type': 'Question',
        name: 'How does the decoder handle security?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Three security functions protect you: sanitizeHref() blocks dangerous URL protocols like javascript:, data:, and vbscript: to prevent XSS attacks. escapeHtml() encodes special characters in HTML output to prevent script injection. escapeForCode() handles quotes, newlines, and backslashes in Python and JavaScript outputs for valid syntax. All processing is 100% browser-based with zero server uploads.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to convert QR code to SVG?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload a QR code image and select the SVG format. The decoder re-generates the QR code as a clean SVG vector graphic that you can scale to any size without quality loss. The SVG can be embedded directly in websites, edited in design tools, or used in print materials.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to embed QR code in HTML website?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload a QR code image and select the HTML format. QREndless generates a complete HTML document with the decoded content and an embedded QR code image using a Base64 data URL. For URL-type content, it includes a safe clickable link. All text is escaped with escapeHtml() to prevent XSS.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is deep parsing in the decoder?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Deep parsing automatically extracts structured fields from special QR code types. vCard QR codes are parsed into name, phone, email, organization, title, URLs, addresses, and notes. WiFi QR codes are parsed into SSID, password, encryption, and hidden flag. URL QR codes are parsed into protocol, hostname, pathname, query, and hash. This data appears in JSON, Python, and JavaScript formats.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I decode barcodes as well as QR codes?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, the decoder automatically detects and decodes 14 barcode formats including 2D codes (QR Code, Data Matrix, Aztec, PDF417) and 1D barcodes (Code 128, Code 39, Code 93, EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar). No format selection is needed.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to convert QR code to Markdown?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload a QR code image and select the Markdown format. QREndless generates a Markdown snippet with an embedded QR code image link and a blockquote showing the content type, barcode format, and decoded text. This is perfect for documenting QR code contents in README files or wikis.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is the Base64 format output?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The Base64 format outputs a data URL string that contains the re-generated QR code image encoded in Base64. You can use this data URL directly in HTML img src attributes, CSS background-image properties, or any application that accepts Base64-encoded images.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to use QR code as CSS background?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload a QR code image and select the CSS format. QREndless generates a CSS class with a background-image property set to the Base64 data URL of the re-generated QR code. Copy the CSS and apply the class to any HTML element to display the QR code as a background image.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is ECC fallback in the decoder?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'ECC (Error Correction Capacity) fallback handles QR codes that may have reduced error correction. The decoder first tries M level error correction, then falls back to L level if M fails, and finally provides a graceful capacity-exceeded state if the content is too large. This maximizes the chance of successful decoding.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does the decoder work on mobile?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, the decoder is fully mobile-optimized. You can upload images from your device photo library or camera roll. The responsive layout adapts to all screen sizes. All 9 code format outputs are accessible and copyable on mobile devices. Touch-friendly controls make format selection and copying easy.',
        },
      },
      {
        '@type': 'Question',
        name: 'How does auto content detection work?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The decoder automatically identifies the content type by checking URI prefixes: URLs (http/https), emails (mailto:), phone numbers (tel:), WiFi configs (WIFI:), vCards (BEGIN:VCARD), SMS messages (smsto:), geo locations (geo:), and plain text. The detected type is shown in the UI and used for deep parsing in code outputs.',
        },
      },
    ],
  };

  // 2. SoftwareApplication Schema — main tool schema for Google Software Rich Results
  const softwareSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'QREndless QR Code Decoder & Barcode to Code Converter',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Web',
    url: 'https://qrendless.pro',
    datePublished: '2024-06-01',
    dateModified: new Date().toISOString().split('T')[0],
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description:
      'Free online QR code decoder and barcode to code converter. Decode all types of QR codes and barcodes and convert decoded content to 9 code formats: Raw, JSON, SVG, HTML, Base64, CSS, Markdown, Python, JavaScript. Supports all 14 barcode formats with deep vCard, WiFi, and URL parsing. 100% browser-based with WASM-powered decoding. Free, unlimited, no sign up.',
    featureList: [
      '9 code output formats: Raw, JSON, SVG, HTML, Base64, CSS, Markdown, Python, JavaScript',
      '14 barcode formats: QR Code, Data Matrix, Aztec, PDF417, Code 128, Code 39, Code 93, EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar',
      'Deep vCard parsing: name, phone, email, organization, title, URLs, addresses, notes',
      'Deep WiFi parsing: SSID, password, encryption, hidden flag',
      'Deep URL parsing: protocol, hostname, pathname, query, hash',
      'Auto content type detection: URL, email, phone, WiFi, vCard, SMS, geo, text',
      'Security: sanitizeHref() blocks javascript:/data:/vbscript: protocols',
      'Security: escapeHtml() prevents XSS in HTML output',
      'Security: escapeForCode() ensures valid Python/JS syntax',
      'WASM-powered ZXing decoding engine',
      'ECC fallback: M level first, then L level, then graceful capacity handling',
      'SVG re-generation from decoded content',
      'Base64 data URL generation for embedded images',
      '100% browser-based, zero server uploads',
      '100% free with no usage caps',
    ],
  };

  // 3. WebApplication Schema — Google may display this in search as a web app
  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'QR Code Decoder — Barcode to Code Converter',
    description:
      'Free online QR code decoder that converts all types of QR codes and barcodes into 9 code formats including JSON, Python, JavaScript, SVG, HTML, CSS, Markdown, Base64, and Raw text. Deep parsing for vCard, WiFi, and URL content. 100% browser-based. Free, unlimited, no sign up.',
    url: 'https://qrendless.pro',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript. Requires WebAssembly for ZXing decoding.',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    featureList: [
      'Decode QR code from image',
      'Convert QR code to JSON',
      'Convert QR code to Python',
      'Convert QR code to JavaScript',
      'Convert QR code to SVG',
      'Convert QR code to HTML',
      'Convert QR code to CSS',
      'Convert QR code to Markdown',
      'Convert QR code to Base64',
      'Deep vCard QR parsing',
      'Deep WiFi QR parsing',
      'Deep URL QR parsing',
      '14 barcode format support',
      'WASM-powered decoding',
      '100% browser-based',
    ],
  };

  // 4. BreadcrumbList Schema — helps Google understand site hierarchy
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://qrendless.pro',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'QR Code Decoder',
        item: 'https://qrendless.pro',
      },
    ],
  };

  // 5. HowTo Schema — 4-step process for Google How-To rich results
  const howToSchema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to Decode a QR Code and Convert to Code',
    description:
      'Upload any barcode or QR code image and convert the decoded content to 9 code formats including JSON, Python, JavaScript, SVG, and HTML. Free, unlimited, and browser-based. Reads all types of QR codes and barcodes.',
    totalTime: 'PT2S',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Upload Barcode Image',
        text: 'Drag and drop any barcode or QR code image (PNG, JPG, WebP, BMP, GIF) onto the decoder or click to select a file from your device.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Instant Decoding',
        text: 'The WASM-powered ZXing engine decodes your barcode instantly. All 14 barcode types are auto-detected including QR Code, Data Matrix, Aztec, EAN-13, and more. Free and unlimited.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Choose Code Format',
        text: 'Select from 9 code output formats: Raw, JSON, SVG, HTML, Base64, CSS, Markdown, Python, or JavaScript. Deep parsing automatically extracts structured data from vCard, WiFi, and URL content.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Copy or Download Code',
        text: 'Copy the generated code to your clipboard or download it as a file with the correct extension (.json, .py, .js, .svg, .html, .css, .md, .txt). Ready to paste into your project.',
      },
    ],
  };

  // 6. ItemList Schema — 9 code output formats for Google carousel/snippet
  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'QR Code Decoder Output Formats',
    description: '9 code formats available when decoding QR codes and barcodes with QREndless.',
    numberOfItems: 9,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Raw Text', description: 'Decoded barcode content as plain text' },
      { '@type': 'ListItem', position: 2, name: 'JSON', description: 'Structured JSON with parsed vCard, WiFi, and URL fields' },
      { '@type': 'ListItem', position: 3, name: 'SVG', description: 'Re-generated QR code as scalable SVG vector' },
      { '@type': 'ListItem', position: 4, name: 'HTML', description: 'Web-ready HTML with embedded QR image and safe links' },
      { '@type': 'ListItem', position: 5, name: 'Base64', description: 'Base64 data URL for embedding in any application' },
      { '@type': 'ListItem', position: 6, name: 'CSS', description: 'CSS background-image with embedded QR code' },
      { '@type': 'ListItem', position: 7, name: 'Markdown', description: 'Markdown snippet with QR image link and metadata' },
      { '@type': 'ListItem', position: 8, name: 'Python', description: 'Ready-to-run Python script with proper string escaping' },
      { '@type': 'ListItem', position: 9, name: 'JavaScript', description: 'Ready-to-run JavaScript code with XSS protection' },
    ],
  };

  // 7. Organization Schema — helps Google attribute content to QREndless brand
  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'QREndless',
    url: 'https://qrendless.pro',
    logo: 'https://qrendless.pro/favicon.svg',
    description: 'QREndless — Free browser-based QR code tools: generator, scanner, decoder, enhancer, customizer, bulk generator, and password protector. No sign-up required.',
    sameAs: [],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      url: 'https://qrendless.pro',
    },
  };

  // 8. Review Schema — trust signal for Google rich results
  const reviewSchema = {
    '@context': 'https://schema.org',
    '@type': 'Review',
    itemReviewed: {
      '@type': 'SoftwareApplication',
      name: 'QREndless QR Code Decoder',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Web',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
    reviewRating: {
      '@type': 'Rating',
      ratingValue: '5',
      bestRating: '5',
      worstRating: '1',
    },
    author: {
      '@type': 'Organization',
      name: 'QREndless',
    },
    reviewBody: 'The QREndless QR Code Decoder is the best free online tool for converting QR codes and barcodes to code. It supports 9 code formats including Python, JavaScript, and JSON with deep vCard, WiFi, and URL parsing. Security features like XSS protection and zero data uploads make it the safest decoder available.',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(reviewSchema) }}
      />
    </>
  );
}

// ─── Table of Contents (SEO: Internal anchor links for Google sitelinks + user navigation) ──

function TableOfContents() {
  const items = [
    { id: 'how-it-works', label: 'How It Works' },
    { id: 'code-formats', label: '9 Code Formats' },
    { id: 'content-detection', label: 'Smart Detection' },
    { id: 'deep-parsing', label: 'Deep Parsing' },
    { id: 'security', label: 'Security' },
    { id: 'barcode-formats', label: 'All 14 Barcode Formats' },
    { id: 'why-choose', label: 'Why QREndless' },
    { id: 'use-cases', label: 'Industry Use Cases' },
    { id: 'problems-solved', label: 'Problems Solved' },
    { id: 'free-features', label: 'Free & Unlimited' },
    { id: 'faq', label: 'FAQ' },
    { id: 'related-tools', label: 'Related Tools' },
  ];

  return (
    <nav aria-label="Table of Contents" className="py-8 sm:py-12 px-4 sm:px-6 bg-muted/20 border-b border-border/20">
      <div className="mx-auto max-w-7xl">
        <div className="flex items-center gap-2 mb-4">
          <List className="h-5 w-5 text-primary" />
          <span className="text-sm font-semibold text-foreground">Jump to Section</span>
        </div>
        <ul className="flex flex-wrap gap-2">
          {items.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground hover:bg-primary/15 dark:hover:bg-primary/25 transition-colors"
              >
                <ChevronRight className="h-3 w-3" />
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

// ─── Hero Section (SEO: H1 tag with primary keyword + intro paragraph + sr-only keywords) ──

function HeroSection() {
  const setMode = useModeStore((s) => s.setMode);

  return (
    <header className="py-12 sm:py-16 lg:py-20 px-4 sm:px-6 bg-gradient-to-b from-primary/5 to-background dark:from-primary/10 dark:to-background">
      <div className="mx-auto max-w-4xl text-center space-y-6">
        {/* H1 — Primary keyword for SEO */}
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-tight">
          Free QR Code & Barcode Decoder —{' '}
          <span className="bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent">
            Read All Types, Free & Unlimited
          </span>
        </h1>

        {/* Keyword-rich intro paragraph — primary SEO content */}
        <p className="text-muted-foreground text-sm sm:text-base lg:text-lg leading-relaxed max-w-3xl mx-auto">
          Decode <strong className="text-foreground">all types of QR codes and barcodes</strong> for free, unlimited. Upload any image and get the data in{' '}
          <strong className="text-foreground">9 ready-to-use formats</strong>: JSON, Python, JavaScript,
          SVG, HTML, CSS, Markdown, Base64, and plain text. Automatically reads contact cards
          (<strong className="text-foreground">vCard</strong>),{' '}
          <strong className="text-foreground">WiFi</strong> passwords, and{' '}
          <strong className="text-foreground">web links</strong>. Supports{' '}
          <strong className="text-foreground">all 14 barcode types</strong> — QR, Data Matrix, Aztec, PDF417, EAN, UPC, Code 128, and more. No sign up, no limits, works offline.
        </p>

        {/* Quick stats — trust signals for users and search engines */}
        <div className="flex flex-wrap justify-center gap-3 pt-2" role="list" aria-label="Key features">
          <Badge variant="secondary" role="listitem" className="gap-1.5 px-3 py-1.5 text-xs font-medium bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground border-0">
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" /> 9 Code Formats
          </Badge>
          <Badge variant="secondary" role="listitem" className="gap-1.5 px-3 py-1.5 text-xs font-medium bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground border-0">
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" /> All 14 Barcode Types
          </Badge>
          <Badge variant="secondary" role="listitem" className="gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 border-0">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" /> 100% Free
          </Badge>
          <Badge variant="secondary" role="listitem" className="gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 border-0">
            <Zap className="h-3.5 w-3.5" aria-hidden="true" /> Unlimited
          </Badge>
          <Badge variant="secondary" role="listitem" className="gap-1.5 px-3 py-1.5 text-xs font-medium bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground border-0">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" /> No Sign Up
          </Badge>
        </div>

        {/* Internal cross-links — helps Google discover related tools */}
        <p className="text-xs text-muted-foreground pt-2">
          Need to <button onClick={() => setMode('scanner')} className="underline underline-offset-2 hover:text-foreground transition-colors">scan a QR code</button> or{' '}
          <button onClick={() => setMode('converter')} className="underline underline-offset-2 hover:text-foreground transition-colors">enhance QR code quality</button>?
          Try our free <button onClick={() => setMode('single')} className="underline underline-offset-2 hover:text-foreground transition-colors">QR code generator</button> or{' '}
          <button onClick={() => setMode('customize')} className="underline underline-offset-2 hover:text-foreground transition-colors">QR code customizer</button>.
        </p>

        {/* SEO: sr-only hidden keywords for search engines — not visible to users */}
        <p className="sr-only">
          QR code decoder online free. Barcode reader free unlimited. Decode QR code from image. All types of QR barcode decoder.
          Convert QR to JSON, QR to Python, QR to JavaScript, QR to SVG, QR to HTML, QR to CSS, QR to Markdown, QR to Base64.
          Read vCard QR code. Get WiFi password from QR code. Read URL from QR code. Decode Data Matrix,
          Aztec, PDF417, Code 128, Code 39, Code 93, EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar.
          Free online barcode reader. QR code content reader free. Safe QR decoder. Decode any QR code free.
          No sign up QR decoder. Offline QR decoder. Mobile QR decoder. Unlimited free QR decoding.
          Read all types of QR codes and barcodes. Free unlimited barcode decoder. Decode barcode free online.
        </p>
      </div>
    </header>
  );
}

// ─── Section 1: How It Works ─────────────────────────────────────────────────

function HowItWorksSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const steps = [
    {
      num: '01',
      title: 'Upload Your Image',
      description: 'Drag and drop any QR code or barcode image, or click to pick a file. Works with PNG, JPG, WebP, BMP, and GIF — all free.',
      icon: Upload,
      details: ['Drag & drop any image', 'Click to browse files', '5 image formats supported', 'Free and unlimited uploads'],
    },
    {
      num: '02',
      title: 'Instant Decode',
      description: 'Your barcode is read instantly in your browser. All 14 types are auto-detected — QR, EAN, UPC, Code 128, and more. No waiting, free every time.',
      icon: Zap,
      details: ['Reads in under 2 seconds', 'All 14 barcode types auto-detected', 'No server uploads — stays on your device', 'Can read slightly damaged codes'],
    },
    {
      num: '03',
      title: 'Pick Your Format',
      description: 'Choose from 9 code formats: plain text, JSON, Python, JavaScript, SVG, HTML, Base64, CSS, or Markdown. Contact cards and WiFi info are organized for you — free.',
      icon: Code2,
      details: ['9 output code formats', 'Auto-reads contacts & WiFi', 'Smart content detection', 'All formats free and unlimited'],
    },
    {
      num: '04',
      title: 'Copy or Download',
      description: 'Copy the code with one click or download it as a file. Ready to use in your project. Completely free, no limits.',
      icon: Copy,
      details: ['One-click copy', 'Download as file', 'Correct file extensions', 'Free and unlimited forever'],
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="how-it-works">
      <SectionHeader
        badge="How It Works"
        title="Decode Any QR Code or Barcode to Code in 4 Easy Steps"
        description="Upload an image, get the data in your chosen format — done in under 2 seconds. Free and unlimited."
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-4"
      >
        {steps.map((step, idx) => {
          const Icon = step.icon;
          return (
            <motion.div key={step.num} variants={staggerChild} className="relative">
              {idx < steps.length - 1 && (
                <div className="hidden lg:block absolute top-10 left-[calc(100%)] w-4 h-px bg-gradient-to-r from-primary/40 to-primary/30 dark:from-primary/30 dark:to-primary/20" />
              )}
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 flex flex-col items-start gap-4">
                  <div className="flex items-center gap-3 w-full">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary/80 text-white font-bold text-sm shrink-0 shadow-md">
                      {step.num}
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 dark:from-primary/15 dark:to-primary/10 shrink-0">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                  </div>
                  <h3 className="text-base font-semibold text-foreground leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {step.description}
                  </p>
                  <ul className="space-y-1.5 w-full">
                    {step.details.map((detail) => (
                      <li key={detail} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                        {detail}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 2: 9 Code Output Formats ────────────────────────────────────────

function CodeFormatsSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const formats = [
    {
      icon: FileText,
      title: 'Raw',
      description: 'The decoded text exactly as-is, no changes. Just the plain content from the QR code or barcode. Perfect when you need the simple answer.',
      ext: '.txt',
    },
    {
      icon: Braces,
      title: 'JSON',
      description: 'Organized data with the decoded content, type, and format. Contact cards show name, phone, and email. WiFi shows network name and password. Web links show domain and path.',
      ext: '.json',
    },
    {
      icon: FileImage,
      title: 'SVG',
      description: 'A clean image you can make any size without getting blurry. Great for print materials, design tools, and websites that need sharp graphics.',
      ext: '.svg',
    },
    {
      icon: Code2,
      title: 'HTML',
      description: 'A ready-made web page with the decoded content and QR image. Web links become clickable. All text is made safe for any website.',
      ext: '.html',
    },
    {
      icon: Database,
      title: 'Base64',
      description: 'An image code you can paste directly into HTML img tags, CSS, or any app that takes image codes. No separate image file needed.',
      ext: '.txt',
    },
    {
      icon: Palette,
      title: 'CSS',
      description: 'A CSS class that shows the QR code as a background image. Just copy and add the class to any HTML element. Includes a comment with the content details.',
      ext: '.css',
    },
    {
      icon: FileCode2,
      title: 'Markdown',
      description: 'A Markdown snippet with the QR image and content details. Perfect for adding to README files, docs, and wikis.',
      ext: '.md',
    },
    {
      icon: Terminal,
      title: 'Python',
      description: 'A ready-to-run Python script with the decoded content. Handles special characters safely. Contact cards, WiFi, and web links are auto-organized for you.',
      ext: '.py',
    },
    {
      icon: Webhook,
      title: 'JavaScript',
      description: 'Ready-to-run JavaScript code with the decoded content. Blocks dangerous links automatically. Safe string handling for all special characters.',
      ext: '.js',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="code-formats">
      <SectionHeader
        badge="9 Code Formats"
        title="Convert Any QR Code or Barcode to the Code You Need"
        description="9 output formats — from plain text to full Python and JavaScript code. All free and unlimited."
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {formats.map((format) => {
          const Icon = format.icon;
          return (
            <motion.div key={format.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 dark:from-primary/15 dark:to-primary/10">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <Badge variant="secondary" className="text-xs font-mono font-medium">{format.ext}</Badge>
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{format.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{format.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 3: Smart Content Detection ──────────────────────────────────────

function ContentDetectionSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const types = [
    {
      icon: Globe,
      title: 'URL',
      description: 'Reads web links (http:// and https://). Shows you the domain, path, and query details so you can see where the link goes.',
    },
    {
      icon: User,
      title: 'vCard',
      description: 'Reads contact cards. Shows you name, phone numbers, emails, company, job title, and addresses — all organized for you.',
    },
    {
      icon: Wifi,
      title: 'WiFi',
      description: 'Reads WiFi settings. Shows you the network name, password, and security type. No more typing long passwords by hand.',
    },
    {
      icon: Mail,
      title: 'Email',
      description: 'Reads email links. Shows you the email address, subject line, and message text from the link.',
    },
    {
      icon: Phone,
      title: 'Phone',
      description: 'Reads phone number links. Gets the number so you can dial it or save it to your contacts.',
    },
    {
      icon: Smartphone,
      title: 'SMS',
      description: 'Reads text message links. Shows you the phone number and the pre-written message text.',
    },
    {
      icon: MapPin,
      title: 'Geo',
      description: 'Reads location links. Shows you the latitude and longitude for opening in maps.',
    },
    {
      icon: FileText,
      title: 'Text',
      description: 'Any other text that does not match a special type. Shows it as-is in plain text format, ready to use.',
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="content-detection">
      <SectionHeader
        badge="Smart Detection"
        title="Auto-Detect What Your QR Code Contains — Free"
        description="8 content types are found and read automatically — no manual selection needed. Free, unlimited, and instant."
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {types.map((type) => {
          const Icon = type.icon;
          return (
            <motion.div key={type.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 dark:from-primary/15 dark:to-primary/10">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{type.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{type.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 4: Deep Parsing Features ────────────────────────────────────────

function DeepParsingSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const parsers = [
    {
      icon: User,
      title: 'Contact Card Smart Reading',
      description: 'When a contact card (vCard) QR code is read, the decoder automatically pulls out all the contact details for you — organized and ready to use.',
      fields: [
        'Name',
        'Phone numbers (all types)',
        'Email addresses',
        'Company / Organization',
        'Job title',
        'Websites and social profiles',
        'Full postal addresses',
        'Notes',
      ],
      color: 'from-primary to-primary/80',
      lightBg: 'from-primary/10 to-primary/5',
      darkBg: 'from-primary/15 to-primary/10',
    },
    {
      icon: Wifi,
      title: 'WiFi Smart Reading',
      description: 'WiFi QR codes are automatically read to show you all the network details. No more typing long passwords by hand — just decode and connect.',
      fields: [
        'Network name (SSID)',
        'Password',
        'Security type (WPA, WEP, or open)',
        'Hidden network flag',
      ],
      color: 'from-primary to-primary/70',
      lightBg: 'from-primary/10 to-primary/5',
      darkBg: 'from-primary/15 to-primary/10',
    },
    {
      icon: Globe,
      title: 'Web Link Smart Reading',
      description: 'Web link QR codes are broken down into parts so you can see where the link goes. Each part shows up as a separate field in your chosen code format.',
      fields: [
        'Protocol (http or https)',
        'Domain name',
        'URL path',
        'Query string parameters',
        'Fragment / anchor',
      ],
      color: 'from-primary to-primary/80',
      lightBg: 'from-primary/10 to-primary/5',
      darkBg: 'from-primary/15 to-primary/10',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="deep-parsing">
      <SectionHeader
        badge="Smart Reading"
        title="Get Organized Data from QR Codes — Not Just Raw Text"
        description="Contact cards, WiFi info, and web links are pulled apart into named fields you can use right away. Free and unlimited."
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="space-y-8"
      >
        {parsers.map((parser) => {
          const Icon = parser.icon;
          return (
            <motion.div key={parser.title} variants={staggerChild}>
              <Card className="border-0 shadow-md hover:shadow-lg transition-shadow bg-card overflow-hidden">
                <CardContent className="p-0">
                  <div className="flex flex-col lg:flex-row">
                    <div className={`hidden lg:flex lg:w-2/5 bg-gradient-to-br ${parser.lightBg} dark:${parser.darkBg} items-center justify-center p-8`}>
                      <div className={`flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br ${parser.color} shadow-lg`}>
                        <Icon className="h-10 w-10 text-white" />
                      </div>
                    </div>
                    <div className="flex-1 p-6 lg:p-8 space-y-4">
                      <div className="flex items-start gap-4">
                        <div className={`lg:hidden flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${parser.lightBg} dark:${parser.darkBg} shrink-0`}>
                          <Icon className="h-6 w-6 text-primary" />
                        </div>
                        <div className="space-y-1 flex-1">
                          <h3 className="text-base sm:text-lg font-semibold text-foreground">{parser.title}</h3>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {parser.description}
                      </p>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {parser.fields.map((field) => (
                          <li key={field} className="flex items-center gap-2 text-sm text-muted-foreground">
                            <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                            {field}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 5: Security Features ────────────────────────────────────────────

function SecuritySection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const items = [
    {
      icon: Shield,
      title: 'Blocks Dangerous Links',
      description: 'Web links from QR codes are checked for safety. Links that try to run harmful code (like javascript: links) are blocked and replaced with a safe notice. This stops bad QR codes from running scripts on your device.',
      badge: 'Safe Links',
    },
    {
      icon: Lock,
      title: 'Safe HTML Output',
      description: 'All text in HTML output is made safe for websites. Special characters that could run harmful code are converted to safe versions. The HTML you get is always safe to use.',
      badge: 'Safe HTML',
    },
    {
      icon: Code2,
      title: 'Safe Code Output',
      description: 'Decoded content in Python and JavaScript code is handled safely. Special characters like quotes, newlines, and backslashes are all taken care of. The code you get always works correctly.',
      badge: 'Valid Code',
    },
    {
      icon: Globe,
      title: '100% Private — Nothing Leaves Your Device',
      description: 'All decoding happens right in your browser. Your images and decoded content never leave your device. No uploads, no servers, no cloud processing. Your data stays completely private.',
      badge: 'Zero Uploads',
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="security">
      <SectionHeader
        badge="Security"
        title="Built-In Safety That Protects You Automatically"
        description="Dangerous links are blocked, code is made safe, and nothing leaves your device. Free and private."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <motion.div key={item.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary/15">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <Badge variant="secondary" className="text-xs font-medium">{item.badge}</Badge>
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 6: Barcode Format Support ───────────────────────────────────────

function BarcodeFormatsSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const formats2D = [
    { name: 'QR Code', desc: 'The square codes you see everywhere — on ads, products, and tickets. Reads web links, WiFi info, contacts, and more.', use: 'Marketing, payments, WiFi, contact sharing' },
    { name: 'Data Matrix', desc: 'Small square codes used on tiny items. Very strong — can still be read even if partly damaged.', use: 'Healthcare, medicine labels, small parts' },
    { name: 'Aztec Code', desc: 'Square code that works even in tight spaces. No quiet zone needed around the code.', use: 'Transport tickets, boarding passes' },
    { name: 'PDF417', desc: 'Tall stacked code that holds a lot of data — even photos and documents.', use: 'ID cards, boarding passes, shipping labels' },
  ];

  const formats1D = [
    { name: 'Code 128', desc: 'The most common barcode for shipping labels and packages. Can hold letters, numbers, and symbols.', use: 'Shipping, logistics, warehouse labels' },
    { name: 'Code 39', desc: 'Older barcode that holds letters and numbers. Still used in many industries.', use: 'Automotive, defense, inventory tracking' },
    { name: 'Code 93', desc: 'A more compact version of Code 39. Fits more data in less space.', use: 'Postal services, inventory management' },
    { name: 'EAN-13', desc: 'The barcode on almost every product you buy. 13 digits that identify the product worldwide.', use: 'Retail products, grocery stores, shopping' },
    { name: 'EAN-8', desc: 'A smaller version of the product barcode for tiny items where the full one does not fit.', use: 'Small retail items, compact packaging' },
    { name: 'UPC-A', desc: 'The product barcode used in the US and Canada. You see it on everything in stores.', use: 'US retail products, store checkout' },
    { name: 'UPC-E', desc: 'Compressed version of the US product barcode for very small packages.', use: 'Small US retail products' },
    { name: 'ITF', desc: 'A barcode for boxes and shipping cartons. Good for numbers-only data.', use: 'Cartons, packaging, warehousing' },
    { name: 'Codabar', desc: 'A simple barcode used by libraries, blood banks, and shipping companies.', use: 'Libraries, blood banks, air parcels' },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="barcode-formats">
      <SectionHeader
        badge="All 14 Formats"
        title="Read ALL Types of QR Codes & Barcodes — Free & Unlimited"
        description="No format selection needed. The decoder finds and reads all 14 barcode types automatically. Free, unlimited, and instant."
        badgeColor="bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground"
      />
      {/* Prominent "ALL types" banner for SEO and user clarity */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary/10 dark:bg-primary/20 border border-primary/20 dark:border-primary/30">
          <QrCode className="h-5 w-5 text-primary" />
          <span className="text-sm font-semibold text-foreground">Reads ALL types of QR codes and barcodes — free and unlimited</span>
          <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 border-0 text-xs">FREE</Badge>
        </div>
      </div>
      <div className="space-y-10">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <QrCode className="h-5 w-5 text-primary" />
            2D Codes (Square Codes)
          </h3>
          <motion.div
            variants={staggerContainer}
            initial="visible"
            whileInView="visible"
            viewport={vp}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {formats2D.map((fmt) => (
              <motion.div key={fmt.name} variants={staggerChild}>
                <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-foreground">{fmt.name}</h4>
                      <Badge variant="secondary" className="text-xs font-medium">2D</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{fmt.desc}</p>
                    <div className="flex items-center gap-1.5 text-xs text-primary">
                      <CheckCircle2 className="h-3 w-3 shrink-0" />
                      {fmt.use}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" />
            1D Barcodes (Product & Shipping Codes)
          </h3>
          <motion.div
            variants={staggerContainer}
            initial="visible"
            whileInView="visible"
            viewport={vp}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {formats1D.map((fmt) => (
              <motion.div key={fmt.name} variants={staggerChild}>
                <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-foreground">{fmt.name}</h4>
                      <Badge variant="secondary" className="text-xs font-medium">1D</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{fmt.desc}</p>
                    <div className="flex items-center gap-1.5 text-xs text-primary">
                      <CheckCircle2 className="h-3 w-3 shrink-0" />
                      {fmt.use}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary/5 dark:bg-primary/15 border border-primary/10 dark:border-primary/20">
            <Zap className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium text-foreground">Auto-detects all types — free, unlimited, no selection needed</span>
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
}

// ─── Section 7: Why Choose This Decoder ──────────────────────────────────────

function WhyChooseSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const comparisons = [
    { feature: 'Price', other: 'Paid or limited free', ours: '100% free, forever' },
    { feature: 'Usage limits', other: 'Daily or monthly caps', ours: 'Unlimited decodes' },
    { feature: 'Barcode types', other: '1–3 types only', ours: 'All 14 types auto-detected' },
    { feature: 'Output formats', other: 'Plain text only', ours: '9 code formats (JSON, Python, JS, SVG…)' },
    { feature: 'Privacy', other: 'Uploads images to servers', ours: '100% browser-based, zero uploads' },
    { feature: 'Sign up', other: 'Account required', ours: 'No sign up, no email, no card' },
    { feature: 'Smart reading', other: 'Raw text output only', ours: 'Auto-parses contacts, WiFi, URLs' },
    { feature: 'Safety', other: 'No link checking', ours: 'Blocks dangerous links automatically' },
  ];

  return (
    <SectionWrapper className="bg-background" id="why-choose">
      <SectionHeader
        badge="Why QREndless"
        title="Why Choose This Free QR Code & Barcode Decoder?"
        description="See how QREndless compares to other decoders. Every feature is free and unlimited — no catch."
        badgeColor="bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="max-w-3xl mx-auto"
      >
        <div className="grid grid-cols-3 gap-0 rounded-2xl overflow-hidden border border-border/30 shadow-lg">
          {/* Header row */}
          <div className="bg-muted/50 p-3 sm:p-4 text-center">
            <span className="text-xs sm:text-sm font-semibold text-muted-foreground">Feature</span>
          </div>
          <div className="bg-muted/50 p-3 sm:p-4 text-center border-l border-border/20">
            <span className="text-xs sm:text-sm font-semibold text-muted-foreground">Other Decoders</span>
          </div>
          <div className="bg-primary/10 dark:bg-primary/20 p-3 sm:p-4 text-center border-l border-primary/20">
            <span className="text-xs sm:text-sm font-bold text-primary dark:text-foreground">QREndless</span>
          </div>
          {/* Data rows */}
          {comparisons.map((row, idx) => (
            <motion.div key={row.feature} variants={staggerChild} className="contents">
              <div className={`p-3 sm:p-4 flex items-center ${idx % 2 === 0 ? 'bg-card' : 'bg-muted/20'}`}>
                <span className="text-xs sm:text-sm font-medium text-foreground">{row.feature}</span>
              </div>
              <div className={`p-3 sm:p-4 flex items-center gap-2 border-l border-border/10 ${idx % 2 === 0 ? 'bg-card' : 'bg-muted/20'}`}>
                <XCircle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                <span className="text-xs sm:text-sm text-muted-foreground">{row.other}</span>
              </div>
              <div className={`p-3 sm:p-4 flex items-center gap-2 border-l border-primary/10 ${idx % 2 === 0 ? 'bg-primary/5 dark:bg-primary/10' : 'bg-primary/10 dark:bg-primary/15'}`}>
                <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className="text-xs sm:text-sm font-medium text-foreground">{row.ours}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 8: Industry Use Cases ───────────────────────────────────────────

function UseCasesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const cases = [
    {
      icon: Terminal,
      title: 'Developers & Programmers',
      description: 'Turn QR code data into Python or JavaScript code you can paste right into your projects. JSON output gives you organized data for APIs and databases. SVG output gives you sharp images for web and mobile apps. All free.',
      tags: ['Python Output', 'JavaScript Output', 'JSON API', 'SVG Embed'],
    },
    {
      icon: BarChart3,
      title: 'Data Analysis & Reporting',
      description: 'Decode barcode data and save as JSON for data tools. Turn QR scans into organized data for reports. Plain text and Markdown formats are great for writing docs. Free.',
      tags: ['JSON Export', 'Data Pipelines', 'Raw Text', 'Markdown Docs'],
    },
    {
      icon: GraduationCap,
      title: 'Education & Learning',
      description: 'Show students how QR codes work by decoding real ones into different code formats. See the same data in JSON, Python, JavaScript, and HTML. Great for programming classes. Free tool for schools.',
      tags: ['Multi-Format', 'Code Examples', 'Visual Learning', 'Free Tool'],
    },
    {
      icon: Palette,
      title: 'Digital Marketing',
      description: 'Decode marketing QR codes to check they point to the right web pages. Pull out campaign details from QR codes. Get HTML and CSS code to add QR codes to marketing emails and web pages — free.',
      tags: ['URL Parsing', 'UTM Tracking', 'HTML Embed', 'CSS Output'],
    },
    {
      icon: Network,
      title: 'IT & Network Setup',
      description: 'Decode WiFi QR codes to get the network name and password for your records. Shows you the network name, password, and security type in a clear format. No more typing passwords by hand.',
      tags: ['WiFi Parsing', 'SSID + Password', 'Network Docs', 'Python Script'],
    },
    {
      icon: Briefcase,
      title: 'Business Cards & Networking',
      description: 'Read business card QR codes and get all the contact details in organized JSON format. Shows you name, phone, email, company, and job title as separate fields. Easy to save to your contacts or CRM. Free.',
      tags: ['vCard Parsing', 'Contact Data', 'CRM Integration', 'JSON Export'],
    },
  ];

  return (
    <section id="use-cases" className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white">
      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-12 sm:mb-16">
          <Badge variant="outline" className="mb-4 px-3 py-1 text-xs font-medium border-0 bg-white/20 text-white">
            Use Cases
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white mb-3">
            Barcode-to-Code Conversion for Everyone — Free & Unlimited
          </h2>
          <p className="text-white/80 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            From developers to marketers — see how people use this free, unlimited decoder to turn any QR code or barcode into ready-to-use code.
          </p>
        </div>
        <motion.div
          variants={staggerContainer}
          initial="visible"
          whileInView="visible"
          viewport={vp}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {cases.map((useCase) => {
            const Icon = useCase.icon;
            return (
              <motion.div key={useCase.title} variants={staggerChild}>
                <Card className="h-full border border-primary/20 shadow-lg bg-primary/20 backdrop-blur-sm">
                  <CardContent className="p-6 space-y-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/20">
                      <Icon className="h-6 w-6 text-emerald-300" />
                    </div>
                    <h3 className="text-base font-semibold text-white">{useCase.title}</h3>
                    <p className="text-sm text-white/85 leading-relaxed">{useCase.description}</p>
                    <div className="flex flex-wrap gap-2">
                      {useCase.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-xs font-medium bg-white/20 text-white/80 hover:bg-white/30">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}

// ─── Section 8: Problems Solved ──────────────────────────────────────────────

function ProblemsSolvedSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const problems = [
    {
      problem: 'Need QR data in my Python script',
      solution: 'Pick the Python format and get a ready-to-run script with the decoded content. Contact cards, WiFi info, and web links are organized for you. Special characters are handled safely. Free.',
    },
    {
      problem: 'QR codes might have dangerous links',
      solution: 'Dangerous links are blocked automatically. Links that try to run harmful code are replaced with a safe notice. This stops bad QR codes from hurting your device.',
    },
    {
      problem: 'Need to add a QR code to my website',
      solution: 'Pick the HTML or CSS format. You get ready-to-use code with the QR image included. HTML has a clickable link for web addresses. CSS gives you a background image class. Just copy and paste.',
    },
    {
      problem: 'Want organized data from contact QR codes',
      solution: 'Contact card QR codes are automatically read into separate fields: name, phone numbers, emails, company, job title, websites, and addresses. Available in JSON, Python, and JavaScript.',
    },
    {
      problem: 'My decoded text has special characters',
      solution: 'Special characters like quotes, newlines, and backslashes are handled safely in Python and JavaScript code. The code you get always works correctly — no syntax errors.',
    },
    {
      problem: 'Need to write about QR code contents',
      solution: 'Pick the Markdown format. You get a snippet with the QR image and content details. Perfect for adding to README files, docs, and wikis. Free download.',
    },
    {
      problem: 'QR code content is very long',
      solution: 'The decoder tries multiple settings to read even large codes. If the content is too long for a standard QR, you still get all the code format outputs for the text data.',
    },
    {
      problem: 'Need WiFi password from a QR code',
      solution: 'Upload a WiFi QR code and the decoder shows you the network name, password, and security type right away. Available in JSON, Python, and JavaScript formats. Free.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="problems-solved">
      <SectionHeader
        badge="Problems Solved"
        title="Every Decoding Problem Has a Free Solution"
        description="Real problems, real solutions — built into every feature of this free, unlimited barcode-to-code decoder."
        badgeColor="bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="space-y-6"
      >
        {problems.map((item, idx) => (
          <motion.div key={idx} variants={staggerChild}>
            <Card className="border-0 shadow-md bg-card">
              <CardContent className="p-6 flex flex-col sm:flex-row gap-4 sm:gap-6">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                    <h4 className="text-sm font-semibold text-rose-600 dark:text-rose-400">Problem</h4>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.problem}</p>
                </div>
                <div className="hidden sm:flex flex-col items-center justify-center">
                  <ArrowRight className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                    <h4 className="text-sm font-semibold text-primary">Solution</h4>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.solution}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 9: Every Feature Is Free ────────────────────────────────────────

function FreeFeaturesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const vp2 = useInViewViewport({ once: true });
  const freeItems = [
    '9 code output formats — all free, no limits',
    'All 14 barcode types auto-detected — QR, EAN, UPC, Code 128, and more',
    'Contact card reading — name, phone, email, company, all free',
    'WiFi password reading — network name, password, security type',
    'Web link reading — domain, path, and all details shown',
    'Smart content detection — finds the type automatically',
    'Dangerous link blocking — keeps you safe from bad QR codes',
    'Safe HTML output — made safe for any website',
    'Safe code output — Python and JavaScript always work correctly',
    'Fast decoding that runs right in your browser',
    'Can read slightly damaged codes — tries harder so you do not have to',
    'SVG image output — make any size without getting blurry',
    'Image code (Base64) output — paste directly into your code',
    'One-click copy to clipboard — free and unlimited',
    'Download as file with the right extension — always free',
    '100% private — nothing leaves your device, ever',
    'Works offline after the page loads — no internet needed',
    'No sign up, no account, no email, no credit card — just use it',
    'Unlimited decodes — no daily cap, no monthly limit, forever',
    'All types of QR codes and barcodes — every format supported free',
    'Mobile-friendly — works on any device, any screen size',
    'Paste from clipboard — decode without saving a file first',
  ];

  return (
    <SectionWrapper className="bg-background" id="free-features">
      <SectionHeader
        badge="100% Free & Unlimited"
        title="Every Feature Is Free & Unlimited — No Exceptions"
        description="No premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, no feature limits, no usage caps. Free and unlimited forever."
        badgeColor="bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {freeItems.map((item) => (
          <motion.div key={item} variants={staggerChild}>
            <div className="flex items-center gap-3 p-4 rounded-xl bg-primary/5 dark:bg-primary/15 border border-primary/10 dark:border-primary/20">
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
              <span className="text-sm font-medium text-foreground">{item}</span>
            </div>
          </motion.div>
        ))}
      </motion.div>
      <motion.div
        initial="visible"
        whileInView="visible"
        viewport={vp2}
        variants={fadeUp}
        className="mt-10"
      >
        <Card className="border-0 shadow-lg bg-gradient-to-r from-primary to-primary/80 text-white">
          <CardContent className="p-8 text-center space-y-3">
            <h3 className="text-xl sm:text-2xl font-bold">Free Forever Guarantee</h3>
            <p className="text-white/90 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
              This decoder will never charge you. No premium tiers will ever be added. Every feature you see today will remain free tomorrow, next month, and forever.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Badge className="bg-white/20 text-white border-0 text-xs">No Credit Card</Badge>
              <Badge className="bg-white/20 text-white border-0 text-xs">No Sign-Up</Badge>
              <Badge className="bg-white/20 text-white border-0 text-xs">No Watermarks</Badge>
              <Badge className="bg-white/20 text-white border-0 text-xs">No Limits</Badge>
              <Badge className="bg-white/20 text-white border-0 text-xs">No Expiry</Badge>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 10: FAQ ─────────────────────────────────────────────────────────

function FAQSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const faqs = [
    {
      q: 'How to decode QR code from image?',
      a: 'Upload any QR code or barcode image (PNG, JPG, WebP, BMP, GIF) by dragging and dropping or clicking to pick a file. It decodes instantly right in your browser. Then you can convert it to 9 different code formats — all free.',
    },
    {
      q: 'What code formats can I convert a QR code to?',
      a: '9 formats: plain text (Raw), organized data (JSON), sharp image (SVG), web page (HTML), image code (Base64), style code (CSS), documentation (Markdown), Python script, and JavaScript code. All free and unlimited.',
    },
    {
      q: 'How to convert QR code to Python code?',
      a: 'Upload a QR code image and pick the Python format. You get a ready-to-run Python script with the decoded content. Contact cards, WiFi info, and web links are automatically organized for you. Special characters are handled safely.',
    },
    {
      q: 'How to convert QR code to JavaScript code?',
      a: 'Upload a QR code image and pick the JavaScript format. You get ready-to-run JavaScript code with the decoded content. Dangerous links are blocked automatically. Safe for all special characters.',
    },
    {
      q: 'Can I decode a vCard QR code to JSON?',
      a: 'Yes! When you upload a contact card (vCard) QR code, the JSON format automatically shows you all the details: name, phones, emails, company, job title, websites, addresses, and notes. All organized and ready to use.',
    },
    {
      q: 'How to get WiFi password from QR code?',
      a: 'Upload a WiFi QR code and pick JSON or Python format. The decoder shows you the network name, password, and security type right away. No more typing long passwords by hand. Free and unlimited.',
    },
    {
      q: 'What barcode formats are supported?',
      a: '14 types — all auto-detected, no manual selection needed. Square codes: QR Code, Data Matrix, Aztec, PDF417. Product/shipping barcodes: Code 128, Code 39, Code 93, EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar.',
    },
    {
      q: 'Is this QR code decoder free?',
      a: 'Yes, everything is 100% free forever. No paid plans, no subscriptions, no credit card, no sign up, no watermarks, no limits, and no usage caps. All 9 code formats and 14 barcode types are completely free.',
    },
    {
      q: 'Does the decoder work offline?',
      a: 'Yes! Once the page loads, it works without internet. All decoding happens right in your browser. No data is ever uploaded to any server. Your images and decoded content stay on your device.',
    },
    {
      q: 'How does the decoder keep me safe?',
      a: 'Three ways: (1) Dangerous links are blocked — bad QR codes cannot run harmful code on your device. (2) HTML output is made safe for any website. (3) Python and JavaScript code always works correctly. Plus, nothing leaves your device — no uploads, no servers.',
    },
    {
      q: 'How to convert QR code to SVG?',
      a: 'Upload a QR code image and pick the SVG format. You get a clean image you can make any size without getting blurry. Great for print, websites, and design tools. Free download.',
    },
    {
      q: 'How to embed QR code in HTML website?',
      a: 'Upload a QR code and pick the HTML format. You get a ready-made web page with the decoded content and QR image included. Web links become clickable. All text is safe for any website.',
    },
    {
      q: 'What is smart reading in the decoder?',
      a: 'Smart reading automatically pulls out details from special QR codes. Contact cards show name, phone, email, company. WiFi codes show network name, password, security. Web links show domain, path, and all details. You get organized data, not just raw text.',
    },
    {
      q: 'Can I decode barcodes as well as QR codes?',
      a: 'Yes! The decoder reads 14 barcode types automatically — square codes (QR, Data Matrix, Aztec, PDF417) and product/shipping barcodes (EAN-13, UPC-A, Code 128, and more). No selection needed.',
    },
    {
      q: 'How to convert QR code to Markdown?',
      a: 'Upload a QR code and pick the Markdown format. You get a Markdown snippet with the QR image and content details. Perfect for adding to README files, docs, and wikis.',
    },
    {
      q: 'What is the Base64 format output?',
      a: 'An image code you can paste directly into HTML, CSS, or any app that takes image codes. No need for a separate image file. Just copy and paste.',
    },
    {
      q: 'How to use QR code as CSS background?',
      a: 'Upload a QR code and pick the CSS format. You get a CSS class that shows the QR code as a background image. Just copy the CSS and add the class to any HTML element.',
    },
    {
      q: 'Can the decoder read damaged QR codes?',
      a: 'Yes, the decoder tries harder when a code is slightly damaged. It uses multiple attempts with different settings to maximize the chance of reading the code. Free and automatic.',
    },
    {
      q: 'Does the decoder work on mobile?',
      a: 'Yes, fully mobile-friendly. Upload images from your photo library or camera. The layout adapts to all screen sizes. All 9 code formats work and can be copied on mobile. Free on any device.',
    },
    {
      q: 'How does auto content detection work?',
      a: 'The decoder figures out what type of data is in the QR code automatically: web links, emails, phone numbers, WiFi settings, contact cards, text messages, locations, or plain text. The type is shown and used to organize the data for you.',
    },
    {
      q: 'Does this decoder read all types of QR codes and barcodes?',
      a: 'Yes! It reads all 14 types — QR Code, Data Matrix, Aztec, PDF417 (2D codes), plus Code 128, Code 39, Code 93, EAN-13, EAN-8, UPC-A, UPC-E, ITF, and Codabar (1D barcodes). Every type is auto-detected and decoded for free, unlimited.',
    },
    {
      q: 'Is there a limit on how many QR codes I can decode?',
      a: 'No. You can decode as many QR codes and barcodes as you want — unlimited, free, forever. No daily cap, no monthly limit, no usage counter. Just upload and decode, as many times as you need.',
    },
    {
      q: 'Can I decode a QR code by pasting from clipboard?',
      a: 'Yes! You can paste an image directly from your clipboard without saving it as a file first. Just copy the image (screenshot, right-click copy, etc.) and paste it into the decoder. Quick, free, and easy.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="faq">
      <SectionHeader
        badge="FAQ"
        title="Frequently Asked Questions — Free & Unlimited QR Decoder"
        description="Everything you need to know about this free, unlimited QR code decoder and barcode-to-code converter. All features are free."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        initial="visible"
        whileInView="visible"
        viewport={vp}
        variants={fadeUp}
        className="max-w-3xl mx-auto"
      >
        <Accordion type="single" collapsible className="space-y-3">
          {faqs.map((faq, idx) => (
            <AccordionItem
              key={idx}
              value={`faq-${idx}`}
              className="bg-card border-0 rounded-xl shadow-sm px-6 data-[state=open]:shadow-md transition-shadow"
            >
              <AccordionTrigger className="text-left text-sm sm:text-base font-medium text-foreground hover:no-underline py-4">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-4">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 11: Final CTA (SEO: aria-labelledby, role=list for badges) ──────

function FinalCTASection() {
  const badges = [
    { icon: Lock, text: 'Zero Data Uploads' },
    { icon: Code2, text: '9 Code Formats' },
    { icon: Zap, text: 'No Sign-Up Needed' },
    { icon: QrCode, text: '14 Barcode Formats' },
    { icon: Shield, text: '100% Browser-Based' },
    { icon: Sparkles, text: 'Smart Reading' },
  ];

  return (
    <section id="cta" className="pt-16 pb-8 sm:pt-20 sm:pb-10 lg:pt-24 lg:pb-12 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white" aria-labelledby="cta-heading">
      <div className="mx-auto max-w-4xl text-center space-y-8">
        <div className="space-y-4">
          <Badge variant="outline" className="mb-2 px-3 py-1 text-xs font-medium border-0 bg-white/20 text-white">
            Start Now
          </Badge>
          <h2 id="cta-heading" className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
            Ready to Decode Any QR Code or Barcode — Free & Unlimited?
          </h2>
          <p className="text-white/90 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Upload any barcode image and get the data in 9 formats. Reads all types of QR codes and barcodes — contacts, WiFi passwords, and web links automatically. Built-in safety. Free forever, unlimited. No sign up.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3" role="list" aria-label="Key benefits">
          {badges.map((badge) => {
            const Icon = badge.icon;
            return (
              <div key={badge.text} role="listitem" className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-sm">
                <Icon className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-medium text-white">{badge.text}</span>
              </div>
            );
          })}
        </div>
        <p className="text-white/60 text-xs">
          QREndless · 100% Free · No Sign Up · Your Data Stays on Your Device
        </p>
      </div>
    </section>
  );
}

// ─── Section 12: Related Tools (SEO: Internal cross-links for link equity) ───

function RelatedToolsSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const setMode = useModeStore((s) => s.setMode);

  const tools = [
    {
      icon: ScanLine,
      name: 'QR Code Scanner',
      description: 'Scan QR codes from images or camera. Reads 13+ barcode types. Free, with privacy masking and CSV export.',
      mode: 'scanner' as AppMode,
    },
    {
      icon: Sparkles,
      name: 'QR Code Enhancer',
      description: 'Fix blurry QR codes and make them sharp again. Upscale to 4K/8K size. Free and easy.',
      mode: 'converter' as AppMode,
    },
    {
      icon: QrCode,
      name: 'QR Code Generator',
      description: 'Make QR codes for 1,469+ types: web links, WiFi, contacts, payments, email, phone, and more. Free.',
      mode: 'single' as AppMode,
    },
    {
      icon: Palette,
      name: 'QR Code Customizer',
      description: 'Add your brand colors, logo, gradients, and frames to QR codes. 35+ fonts. Free.',
      mode: 'customize' as AppMode,
    },
    {
      icon: Lock,
      name: 'QR Code Password Protect',
      description: 'Add password protection to QR codes. Only people with the password can read them. Free.',
      mode: 'protect' as AppMode,
    },
    {
      icon: Layers,
      name: 'Bulk QR Generator',
      description: 'Make up to 5,000 QR codes at once. Print-ready PDFs and labels. Import from CSV. Free.',
      mode: 'bulk' as AppMode,
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="related-tools">
      <SectionHeader
        badge="Related Tools"
        title="More Free QR Code Tools"
        description="Every tool is 100% free, browser-based, and requires no sign-up. Your data never leaves your device."
        badgeColor="bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <motion.div key={tool.mode} variants={staggerChild}>
              <Card
                className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card cursor-pointer group"
                onClick={() => setMode(tool.mode)}
                role="link"
                tabIndex={0}
                aria-label={`Open ${tool.name}`}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setMode(tool.mode); }}
              >
                <CardContent className="p-6 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 dark:from-primary/15 dark:to-primary/10 shrink-0 group-hover:from-primary/15 group-hover:to-primary/10 transition-colors">
                      <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors">
                      {tool.name}
                    </h3>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{tool.description}</p>
                  <div className="flex items-center gap-1 text-xs font-medium text-primary">
                    Try it free <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function DecoderLandingPage() {
  const content = useDecoderStore((s) => s.content);

  // When no content decoded yet, show tool at natural height + full SEO content below.
  // When content exists, give tool full viewport height and hide SEO content
  // so the user can focus on the decoded results and code output.
  const isInitialState = !content;

  return (
    <div className="flex flex-col bg-background text-foreground">
      {/* SEO: Dynamic meta tags override for decoder mode */}
      <DecoderMetaTags />
      <div className={isInitialState ? 'shrink-0 flex flex-col' : 'h-[calc(100dvh-57px)] shrink-0 flex flex-col overflow-hidden'}>
        <DecoderApp />
      </div>
      {isInitialState && (
        <main>
          <JsonLdSchemas />
          <HeroSection />
          <TableOfContents />
          <HowItWorksSection />
          <CodeFormatsSection />
          <ContentDetectionSection />
          <DeepParsingSection />
          <SecuritySection />
          <BarcodeFormatsSection />
          <WhyChooseSection />
          <UseCasesSection />
          <ProblemsSolvedSection />
          <FreeFeaturesSection />
          <FAQSection />
          <RelatedToolsSection />
        </main>
      )}
      {isInitialState && <PremiumFooter />}
    </div>
  );
}
