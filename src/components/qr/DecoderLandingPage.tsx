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
    const title = 'Free QR Code Decoder — Barcode to Code Converter | QREndless';
    const description =
      'Decode any QR code or barcode image and convert to 9 code formats: JSON, Python, JavaScript, SVG, HTML, CSS, Markdown, Base64, Raw. Deep vCard, WiFi, URL parsing. 14 barcode formats. 100% free, browser-based.';
    const canonical = 'https://qrendless.pro';
    const keywords =
      'QR code decoder, barcode to code, QR to JSON, QR to Python, QR to JavaScript, QR to SVG, QR to HTML, QR to CSS, QR to Markdown, QR to Base64, decode QR code from image, free QR decoder, online barcode decoder, vCard QR parser, WiFi QR password, QR code to code converter, barcode reader online, decode Data Matrix, decode Aztec, decode PDF417, EAN-13 decoder, Code 128 decoder, WASM QR decoder, browser-based QR decoder, QR code content extractor, QR code security checker';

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
    setMeta('name', 'twitter:title', 'Free QR Code Decoder — Barcode to Code Converter');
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
      'Free online QR code decoder and barcode to code converter. Upload any barcode or QR code image and convert decoded content to 9 code formats: Raw, JSON, SVG, HTML, Base64, CSS, Markdown, Python, JavaScript. Supports 14 barcode formats with deep vCard, WiFi, and URL parsing. 100% browser-based with WASM-powered decoding.',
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
      'Free online QR code decoder that converts any barcode or QR code image into 9 code formats including JSON, Python, JavaScript, SVG, HTML, CSS, Markdown, Base64, and Raw text. Deep parsing for vCard, WiFi, and URL content. 100% browser-based.',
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
      'Upload any barcode or QR code image and convert the decoded content to 9 code formats including JSON, Python, JavaScript, SVG, and HTML. Free and browser-based.',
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
        text: 'The WASM-powered ZXing engine decodes your barcode instantly. 14 barcode formats are auto-detected including QR Code, Data Matrix, Aztec, EAN-13, and more.',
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
    { id: 'barcode-formats', label: '14 Barcode Formats' },
    { id: 'use-cases', label: 'Industry Use Cases' },
    { id: 'problems-solved', label: 'Problems Solved' },
    { id: 'free-features', label: 'Free Features' },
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
          Free QR Code Decoder —{' '}
          <span className="bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent">
            Convert Any Barcode to Code
          </span>
        </h1>

        {/* Keyword-rich intro paragraph — primary SEO content */}
        <p className="text-muted-foreground text-sm sm:text-base lg:text-lg leading-relaxed max-w-3xl mx-auto">
          Upload any QR code or barcode image and instantly convert the decoded content into{' '}
          <strong className="text-foreground">9 production-ready code formats</strong>: JSON, Python, JavaScript,
          SVG, HTML, CSS, Markdown, Base64, and Raw text. Deep parsing automatically extracts structured data
          from <strong className="text-foreground">vCard</strong> (name, phone, email),{' '}
          <strong className="text-foreground">WiFi</strong> (SSID, password), and{' '}
          <strong className="text-foreground">URL</strong> (protocol, domain, path) QR codes.
          Supports <strong className="text-foreground">14 barcode formats</strong>. 100% browser-based, free, no sign-up.
        </p>

        {/* Quick stats — trust signals for users and search engines */}
        <div className="flex flex-wrap justify-center gap-3 pt-2" role="list" aria-label="Key features">
          <Badge variant="secondary" role="listitem" className="gap-1.5 px-3 py-1.5 text-xs font-medium bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground border-0">
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" /> 9 Code Formats
          </Badge>
          <Badge variant="secondary" role="listitem" className="gap-1.5 px-3 py-1.5 text-xs font-medium bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground border-0">
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" /> 14 Barcode Formats
          </Badge>
          <Badge variant="secondary" role="listitem" className="gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 border-0">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" /> XSS Protection
          </Badge>
          <Badge variant="secondary" role="listitem" className="gap-1.5 px-3 py-1.5 text-xs font-medium bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground border-0">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Zero Uploads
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
          QR code decoder online free. Barcode to code converter. Decode QR code from image. Convert QR to JSON,
          QR to Python, QR to JavaScript, QR to SVG, QR to HTML, QR to CSS, QR to Markdown, QR to Base64.
          vCard QR code parser. WiFi QR code password extractor. URL QR code deep parsing. Decode Data Matrix,
          Aztec, PDF417, Code 128, Code 39, Code 93, EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar. WASM QR decoder.
          Browser-based barcode reader. Free online QR code content extractor. QR code security checker.
          XSS-safe QR decoder. No signup QR decoder. Offline QR decoder. Mobile QR decoder.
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
      title: 'Upload Barcode Image',
      description: 'Drag and drop any barcode or QR code image onto the decoder, or click to select a file from your device. Supports PNG, JPG, WebP, BMP, and GIF formats.',
      icon: Upload,
      details: ['Drag & drop images', 'File browser select', '5 image formats supported', 'Auto barcode format detection'],
    },
    {
      num: '02',
      title: 'Instant Decoding',
      description: 'The WASM-powered ZXing engine decodes your barcode instantly. 14 barcode formats are auto-detected including QR Code, Data Matrix, Aztec, EAN-13, and more.',
      icon: Zap,
      details: ['WASM-powered ZXing engine', '14 barcode formats', 'Auto format detection', 'ECC fallback handling'],
    },
    {
      num: '03',
      title: 'Choose Code Format',
      description: 'Select from 9 code output formats: Raw, JSON, SVG, HTML, Base64, CSS, Markdown, Python, or JavaScript. Deep parsing automatically extracts structured data from vCard, WiFi, and URL content.',
      icon: Code2,
      details: ['9 output code formats', 'Deep vCard/WiFi/URL parsing', 'Auto content type detection', 'Structured data extraction'],
    },
    {
      num: '04',
      title: 'Copy or Download Code',
      description: 'Copy the generated code to your clipboard or download it as a file with the correct extension (.json, .py, .js, .svg, .html, .css, .md, .txt). Ready to paste into your project.',
      icon: Copy,
      details: ['One-click copy to clipboard', 'Download as formatted file', 'Correct file extensions', 'Paste-ready code output'],
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="how-it-works">
      <SectionHeader
        badge="How It Works"
        title="Decode Any Barcode to Code in 4 Simple Steps"
        description="From uploading an image to copying production-ready code — the entire process takes under 2 seconds."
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
      description: 'The decoded text exactly as-is, with no formatting or wrapping. Perfect when you just need the plain decoded content from a QR code or barcode.',
      ext: '.txt',
    },
    {
      icon: Braces,
      title: 'JSON',
      description: 'Structured JSON object with the decoded content, detected type, barcode format, and deep-parsed fields for vCard (name, phone, email), WiFi (SSID, password), and URL (protocol, domain, path) data.',
      ext: '.json',
    },
    {
      icon: FileImage,
      title: 'SVG',
      description: 'Re-generated QR code as a clean SVG vector graphic. Scale to any size without quality loss. Perfect for print materials, design tools, and websites that need vector graphics.',
      ext: '.svg',
    },
    {
      icon: Code2,
      title: 'HTML',
      description: 'Complete HTML document with the decoded content and an embedded QR code image using a Base64 data URL. URL-type content includes a safe clickable link. All text is escaped to prevent XSS.',
      ext: '.html',
    },
    {
      icon: Database,
      title: 'Base64',
      description: 'Base64 data URL string of the re-generated QR code image. Use directly in HTML img src attributes, CSS background-image properties, or any system that accepts Base64-encoded images.',
      ext: '.txt',
    },
    {
      icon: Palette,
      title: 'CSS',
      description: 'CSS class with background-image property set to the Base64 QR code data URL. Apply the class to any HTML element to display the QR code as a background image. Includes content comment.',
      ext: '.css',
    },
    {
      icon: FileCode2,
      title: 'Markdown',
      description: 'Markdown snippet with an embedded QR code image link and a blockquote showing content type, barcode format, and decoded text. Perfect for documenting QR code contents in README files.',
      ext: '.md',
    },
    {
      icon: Terminal,
      title: 'Python',
      description: 'Ready-to-run Python script with the decoded content, auto-detected type, and deep parsing for vCard, WiFi, and URL data. Proper string escaping handles quotes, newlines, and backslashes.',
      ext: '.py',
    },
    {
      icon: Webhook,
      title: 'JavaScript',
      description: 'Ready-to-run JavaScript code with the decoded content, type detection, and deep parsing for structured data. URL sanitization blocks dangerous protocols. escapeForCode ensures valid syntax.',
      ext: '.js',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="code-formats">
      <SectionHeader
        badge="9 Code Formats"
        title="Convert Any Barcode to the Code Format You Need"
        description="9 production-ready output formats — from raw text to complete Python and JavaScript scripts with deep parsing."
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
      description: 'Detects http:// and https:// links. Deep parsing extracts protocol, hostname, pathname, query string, and hash fragment for structured code output.',
    },
    {
      icon: User,
      title: 'vCard',
      description: 'Detects BEGIN:VCARD contact cards. Deep parsing extracts name, phone numbers, emails, organization, job title, URLs, addresses, and notes into structured fields.',
    },
    {
      icon: Wifi,
      title: 'WiFi',
      description: 'Detects WIFI: network configurations. Deep parsing extracts SSID (network name), password, encryption type (WPA/WEP/nopass), and hidden network flag.',
    },
    {
      icon: Mail,
      title: 'Email',
      description: 'Detects mailto: email links. Parses the recipient address, subject line, and body text from the URI parameters for structured email data.',
    },
    {
      icon: Phone,
      title: 'Phone',
      description: 'Detects tel: phone number links. Extracts the phone number for easy dialing or inclusion in structured code output formats.',
    },
    {
      icon: Smartphone,
      title: 'SMS',
      description: 'Detects smsto: SMS message links. Parses both the recipient phone number and the pre-written message text.',
    },
    {
      icon: MapPin,
      title: 'Geo',
      description: 'Detects geo: geographic coordinates. Extracts latitude and longitude values for mapping and location-based applications.',
    },
    {
      icon: FileText,
      title: 'Text',
      description: 'Plain text content that does not match any special URI scheme. Displayed as-is in raw format, or wrapped in appropriate code structures for other formats.',
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="content-detection">
      <SectionHeader
        badge="Smart Detection"
        title="Auto-Detect What Your QR Code Contains"
        description="8 content types are automatically detected and deep-parsed — no manual classification needed."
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
      title: 'vCard Deep Parsing',
      description: 'When a vCard (BEGIN:VCARD) QR code is decoded, the decoder automatically extracts all contact fields into structured data for JSON, Python, and JavaScript outputs.',
      fields: [
        'Name (FN — Formatted Name)',
        'Phone numbers (TEL — all types)',
        'Email addresses (EMAIL — all types)',
        'Organization (ORG — company name)',
        'Job title (TITLE — position)',
        'URLs (URL — websites, social profiles)',
        'Addresses (ADR — full postal addresses)',
        'Notes (NOTE — custom notes)',
      ],
      color: 'from-primary to-primary/80',
      lightBg: 'from-primary/10 to-primary/5',
      darkBg: 'from-primary/15 to-primary/10',
    },
    {
      icon: Wifi,
      title: 'WiFi Deep Parsing',
      description: 'WiFi QR codes (WIFI: format) are automatically parsed to extract all network configuration details. No more typing passwords from QR codes — just decode and read.',
      fields: [
        'SSID — Network name',
        'Password — Network password',
        'Encryption — WPA, WEP, or nopass',
        'Hidden — Whether the network is hidden',
      ],
      color: 'from-primary to-primary/70',
      lightBg: 'from-primary/10 to-primary/5',
      darkBg: 'from-primary/15 to-primary/10',
    },
    {
      icon: Globe,
      title: 'URL Deep Parsing',
      description: 'URL QR codes are broken down into their component parts using the URL API. Each part is available as a separate field in JSON, Python, and JavaScript outputs.',
      fields: [
        'Protocol — http or https',
        'Hostname — Domain name',
        'Pathname — URL path',
        'Query — Query string parameters',
        'Hash — Fragment identifier',
      ],
      color: 'from-primary to-primary/80',
      lightBg: 'from-primary/10 to-primary/5',
      darkBg: 'from-primary/15 to-primary/10',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="deep-parsing">
      <SectionHeader
        badge="Deep Parsing"
        title="Structured Data from QR Codes, Not Just Raw Text"
        description="vCard, WiFi, and URL content is deep-parsed into named fields you can use directly in your code."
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
      title: 'sanitizeHref() — Blocks Dangerous Protocols',
      description: 'URLs decoded from QR codes are checked for dangerous protocol schemes. javascript:, data:, and vbscript: URLs are blocked and replaced with a safe placeholder. This prevents XSS (cross-site scripting) attacks from malicious QR codes that try to execute scripts when opened.',
      badge: 'Anti-XSS',
    },
    {
      icon: Lock,
      title: 'escapeHtml() — Prevents Script Injection',
      description: 'All text injected into HTML output is escaped using HTML entity encoding. Characters like <, >, &, and " are converted to their safe HTML entities (&lt;, &gt;, &amp;, &quot;). This guarantees no script execution is possible in the generated HTML code.',
      badge: 'XSS Safe',
    },
    {
      icon: Code2,
      title: 'escapeForCode() — Valid Python & JavaScript',
      description: 'Decoded content embedded in Python and JavaScript string literals is properly escaped. Backslashes, double quotes, single quotes, newlines, carriage returns, and tabs are all handled. This ensures the generated code is syntactically valid and safe to run.',
      badge: 'Syntax Safe',
    },
    {
      icon: Globe,
      title: '100% Browser-Based — Zero Data Uploads',
      description: 'All processing happens locally in your browser using the WASM-powered ZXing engine. Your images and decoded content never leave your device. There are no server uploads, no API calls, and no cloud processing. Your data stays private.',
      badge: 'Zero Uploads',
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="security">
      <SectionHeader
        badge="Security"
        title="Built-In Security That Protects You Automatically"
        description="Three security functions and zero server uploads — your decoded data is safe from malicious QR codes and data leaks."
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
    { name: 'QR Code', desc: 'The most popular 2D barcode. Used for URLs, WiFi configs, vCards, payments, and more.', use: 'Marketing, payments, WiFi, contact sharing' },
    { name: 'Data Matrix', desc: 'High-density 2D code that can be very small while holding significant data. Extremely robust against damage.', use: 'Healthcare, pharma, manufacturing part marking' },
    { name: 'Aztec Code', desc: '2D barcode that does not require a quiet zone, making it ideal for limited space applications.', use: 'Transport tickets, boarding passes' },
    { name: 'PDF417', desc: 'Stacked linear barcode format capable of encoding large amounts of data including binary and text.', use: 'ID cards, boarding passes, shipping labels' },
  ];

  const formats1D = [
    { name: 'Code 128', desc: 'High-density linear barcode supporting all 128 ASCII characters. The most versatile 1D format.', use: 'Logistics, shipping, supply chain' },
    { name: 'Code 39', desc: 'Alphanumeric barcode supporting 43 characters. Widely used in non-retail applications.', use: 'Automotive, defense, inventory tracking' },
    { name: 'Code 93', desc: 'Compact version of Code 39 with improved data density and built-in error checking.', use: 'Postal services, inventory management' },
    { name: 'EAN-13', desc: '13-digit barcode standard for retail products worldwide. The most common product barcode.', use: 'Retail products, grocery stores, e-commerce' },
    { name: 'EAN-8', desc: 'Compact 8-digit version of EAN for small products where EAN-13 is too large.', use: 'Small retail items, compact packaging' },
    { name: 'UPC-A', desc: '12-digit barcode used primarily in the United States and Canada for retail scanning.', use: 'US retail products, point-of-sale systems' },
    { name: 'UPC-E', desc: 'Compressed 8-digit version of UPC-A for very small packages.', use: 'Small US retail products' },
    { name: 'ITF', desc: 'Interleaved 2 of 5 barcode for encoding pairs of digits. High density for numeric data.', use: 'Cartons, packaging, warehousing' },
    { name: 'Codabar', desc: 'Numeric barcode supporting a few special characters. Used in libraries and blood banks.', use: 'Libraries, blood banks, air parcels' },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="barcode-formats">
      <SectionHeader
        badge="14 Formats"
        title="QR Codes, Barcodes, and More — All Auto-Detected"
        description="No format selection needed. The decoder automatically identifies and decodes 14 barcode formats."
        badgeColor="bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground"
      />
      <div className="space-y-10">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <QrCode className="h-5 w-5 text-primary" />
            2D Barcode Formats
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
            1D Barcode Formats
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
            <span className="text-sm font-medium text-foreground">WASM-powered — auto-detection, no format selection needed</span>
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
}

// ─── Section 7: Industry Use Cases ───────────────────────────────────────────

function UseCasesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const cases = [
    {
      icon: Terminal,
      title: 'Developers & Programmers',
      description: 'Convert decoded QR code data directly into Python or JavaScript code that you can paste into your projects. JSON output provides structured data for APIs and databases. SVG output gives you vector graphics for web and mobile apps.',
      tags: ['Python Output', 'JavaScript Output', 'JSON API', 'SVG Embed'],
    },
    {
      icon: BarChart3,
      title: 'Data Analysis & Reporting',
      description: 'Decode barcode data and export as JSON for data pipelines and analysis workflows. Convert batch QR scans to structured data that feeds directly into reporting tools. Raw and Markdown formats are perfect for documentation.',
      tags: ['JSON Export', 'Data Pipelines', 'Raw Text', 'Markdown Docs'],
    },
    {
      icon: GraduationCap,
      title: 'Education & Learning',
      description: 'Teach students about QR code encoding and data formats by decoding real QR codes into multiple code formats. See how the same data looks in JSON, Python, JavaScript, and HTML. Great for computer science and programming courses.',
      tags: ['Multi-Format', 'Code Examples', 'Visual Learning', 'Free Tool'],
    },
    {
      icon: Palette,
      title: 'Digital Marketing',
      description: 'Decode marketing QR codes to verify they point to the correct URLs. Extract UTM parameters from campaign QR codes using URL deep parsing. Generate HTML and CSS code to embed QR codes in marketing emails and landing pages.',
      tags: ['URL Parsing', 'UTM Tracking', 'HTML Embed', 'CSS Output'],
    },
    {
      icon: Network,
      title: 'IT & Network Setup',
      description: 'Decode WiFi QR codes to extract SSID and password for network documentation. WiFi deep parsing gives you the network name, password, and encryption type in a structured format. No more typing passwords from QR codes.',
      tags: ['WiFi Parsing', 'SSID + Password', 'Network Docs', 'Python Script'],
    },
    {
      icon: Briefcase,
      title: 'Business Cards & Networking',
      description: 'Decode vCard QR codes from business cards to extract contact details in structured JSON format. Deep parsing gives you name, phone, email, organization, and title as separate fields. Export to Python or JavaScript for CRM integration.',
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
            Barcode-to-Code Conversion for Every Industry
          </h2>
          <p className="text-white/80 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            From developers to marketers, see how professionals use QREndless decoder to convert barcodes into production-ready code.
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
      solution: 'Direct Python code output generates a ready-to-run script with the decoded content, auto-detected type, and deep parsing for vCard, WiFi, and URL data. Proper string escaping handles quotes, newlines, and backslashes.',
    },
    {
      problem: 'QR codes contain dangerous URLs',
      solution: 'sanitizeHref() automatically blocks javascript:, data:, and vbscript: protocol schemes. Dangerous URLs are replaced with a safe placeholder, preventing XSS attacks from malicious QR codes.',
    },
    {
      problem: 'Need to embed QR code in my website',
      solution: 'HTML and CSS format outputs generate ready-to-use code with the QR code embedded as a Base64 data URL. HTML includes a safe link for URL content. CSS provides a background-image class. Both are copy-paste ready.',
    },
    {
      problem: 'Want structured data from vCard QR codes',
      solution: 'Deep vCard parsing extracts name, phone numbers, emails, organization, job title, URLs, addresses, and notes into structured fields. Available in JSON, Python, and JavaScript outputs with named properties.',
    },
    {
      problem: 'My decoded text has special characters',
      solution: 'escapeForCode() handles backslashes, double quotes, single quotes, newlines, carriage returns, and tabs in Python and JavaScript outputs. The generated code is always syntactically valid and safe to run.',
    },
    {
      problem: 'Need to document QR code contents',
      solution: 'Markdown format generates a snippet with an embedded QR code image link and a blockquote showing content type, barcode format, and decoded text. Perfect for README files, wikis, and technical documentation.',
    },
    {
      problem: 'QR content too large for standard codes',
      solution: 'ECC fallback first tries M level error correction, then L level for reduced error correction overhead, and finally provides a graceful capacity-exceeded state. This maximizes the chance of successful encoding.',
    },
    {
      problem: 'Need WiFi password from QR code',
      solution: 'Deep WiFi parsing automatically extracts the SSID (network name), password, encryption type (WPA/WEP/nopass), and hidden network flag. Available in JSON, Python, and JavaScript formats with named fields.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="problems-solved">
      <SectionHeader
        badge="Problems Solved"
        title="Every Decoding Challenge Has a Solution"
        description="Real problems, real solutions — built into every feature of this barcode-to-code decoder."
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
    '9 code output formats — Raw, JSON, SVG, HTML, Base64, CSS, Markdown, Python, JavaScript',
    '14 barcode formats auto-detected — QR, Data Matrix, Aztec, PDF417, Code 128, EAN-13, and more',
    'Deep vCard parsing — name, phone, email, org, title, URLs, addresses, notes',
    'Deep WiFi parsing — SSID, password, encryption, hidden',
    'Deep URL parsing — protocol, hostname, pathname, query, hash',
    'Auto content type detection — URL, email, phone, WiFi, vCard, SMS, geo, text',
    'sanitizeHref() — blocks javascript:/data:/vbscript: protocols',
    'escapeHtml() — prevents XSS in HTML output',
    'escapeForCode() — valid Python and JavaScript syntax',
    'WASM-powered ZXing decoding engine',
    'ECC fallback — M level, L level, graceful capacity handling',
    'SVG re-generation from decoded content',
    'Base64 data URL generation for embedded images',
    'One-click copy to clipboard',
    'Download as formatted file with correct extension',
    '100% browser-based — zero server uploads',
    'Works offline after page loads',
  ];

  return (
    <SectionWrapper className="bg-background" id="free-features">
      <SectionHeader
        badge="100% Free"
        title="Every Feature Is Free — No Exceptions"
        description="No premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, no feature limits, no usage caps."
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
      a: 'Upload any barcode or QR code image (PNG, JPG, WebP, BMP, GIF) by dragging and dropping or clicking to select. The WASM-powered ZXing engine decodes it instantly. You then see the decoded content and can convert it to 9 different code formats.',
    },
    {
      q: 'What code formats can I convert a QR code to?',
      a: 'QREndless converts decoded QR code content into 9 code formats: Raw (plain text), JSON (structured data), SVG (vector graphic), HTML (web page), Base64 (data URL), CSS (background image), Markdown (documentation), Python (script), and JavaScript (code).',
    },
    {
      q: 'How to convert QR code to Python code?',
      a: 'Upload a QR code image and select the Python format. QREndless generates a complete Python script with the decoded content, auto-detected type, and deep parsing for vCard, WiFi, and URL data. The script includes proper string escaping for special characters.',
    },
    {
      q: 'How to convert QR code to JavaScript code?',
      a: 'Upload a QR code image and select the JavaScript format. QREndless generates ready-to-run JavaScript code with decoded content, type detection, and deep parsing for vCard, WiFi, and URL data. URL sanitization blocks dangerous protocols for security.',
    },
    {
      q: 'Can I decode a vCard QR code to JSON?',
      a: 'Yes. When you upload a vCard QR code, the JSON format automatically deep-parses the vCard into structured fields: name, phones, emails, organization, title, URLs, addresses, and notes. Each field is extracted into a clean JSON object.',
    },
    {
      q: 'How to get WiFi password from QR code?',
      a: 'Upload a WiFi QR code image and select the JSON or Python format. The decoder deep-parses the WiFi string to extract the SSID (network name), password, encryption type (WPA/WEP/nopass), and hidden flag.',
    },
    {
      q: 'What barcode formats are supported?',
      a: 'The decoder supports 14 barcode formats: QR Code, Data Matrix, Aztec, PDF417 (2D) and Code 128, Code 39, Code 93, EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar (1D). All are auto-detected — no manual selection needed.',
    },
    {
      q: 'Is this QR code decoder free?',
      a: 'Yes, every feature is completely free forever. No premium tiers, no subscriptions, no credit card required, no sign-up needed, no watermarks, no feature limits, and no usage caps. All 9 code formats and 14 barcode formats are free.',
    },
    {
      q: 'Does the decoder work offline?',
      a: 'Yes, the decoder is 100% browser-based. Once the page loads, it works without an internet connection. All decoding happens locally using the WASM-powered ZXing engine. No data is ever uploaded to any server.',
    },
    {
      q: 'How does the decoder handle security?',
      a: 'Three security functions protect you: sanitizeHref() blocks dangerous URL protocols (javascript:, data:, vbscript:), escapeHtml() prevents XSS in HTML output, and escapeForCode() ensures valid Python/JavaScript syntax. All processing is browser-based with zero uploads.',
    },
    {
      q: 'How to convert QR code to SVG?',
      a: 'Upload a QR code image and select the SVG format. The decoder re-generates the QR code as a clean SVG vector graphic that scales to any size without quality loss. You can edit it in design tools or embed it in websites.',
    },
    {
      q: 'How to embed QR code in HTML website?',
      a: 'Upload a QR code image and select the HTML format. QREndless generates a complete HTML document with the decoded content and an embedded QR code image using a Base64 data URL. All text is HTML-escaped to prevent XSS.',
    },
    {
      q: 'What is deep parsing in the decoder?',
      a: 'Deep parsing automatically extracts structured fields from special QR code types. vCard codes are parsed into name, phone, email, org, title, URLs, addresses, and notes. WiFi codes into SSID, password, encryption, and hidden. URL codes into protocol, domain, path, query, and hash.',
    },
    {
      q: 'Can I decode barcodes as well as QR codes?',
      a: 'Yes, the decoder auto-detects and decodes 14 barcode formats including 2D codes (QR Code, Data Matrix, Aztec, PDF417) and 1D barcodes (Code 128, Code 39, Code 93, EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar).',
    },
    {
      q: 'How to convert QR code to Markdown?',
      a: 'Upload a QR code image and select the Markdown format. QREndless generates a Markdown snippet with an embedded QR code image link and a blockquote showing content type, barcode format, and decoded text. Perfect for README files.',
    },
    {
      q: 'What is the Base64 format output?',
      a: 'The Base64 format outputs a data URL string of the re-generated QR code image encoded in Base64. You can use this directly in HTML img src attributes, CSS background-image properties, or any application that accepts Base64 images.',
    },
    {
      q: 'How to use QR code as CSS background?',
      a: 'Upload a QR code image and select the CSS format. QREndless generates a CSS class with background-image set to the Base64 data URL of the QR code. Apply the class to any HTML element to display the QR code as a background.',
    },
    {
      q: 'What is ECC fallback in the decoder?',
      a: 'ECC (Error Correction Capacity) fallback handles QR codes with reduced error correction. The decoder first tries M level, then L level if M fails, then provides a graceful capacity-exceeded state. This maximizes decoding success.',
    },
    {
      q: 'Does the decoder work on mobile?',
      a: 'Yes, the decoder is fully mobile-optimized. Upload images from your photo library or camera roll. The responsive layout adapts to all screen sizes. All 9 code format outputs are accessible and copyable on mobile devices.',
    },
    {
      q: 'How does auto content detection work?',
      a: 'The decoder identifies content type by checking URI prefixes: URLs (http/https), emails (mailto:), phones (tel:), WiFi (WIFI:), vCards (BEGIN:VCARD), SMS (smsto:), geo (geo:), and plain text. The type is shown in the UI and used for deep parsing.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="faq">
      <SectionHeader
        badge="FAQ"
        title="Frequently Asked Questions"
        description="Everything you need to know about this free QR code decoder and barcode-to-code converter."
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
    { icon: Sparkles, text: 'Deep Parsing' },
  ];

  return (
    <section id="cta" className="pt-16 pb-8 sm:pt-20 sm:pb-10 lg:pt-24 lg:pb-12 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white" aria-labelledby="cta-heading">
      <div className="mx-auto max-w-4xl text-center space-y-8">
        <div className="space-y-4">
          <Badge variant="outline" className="mb-2 px-3 py-1 text-xs font-medium border-0 bg-white/20 text-white">
            Start Now
          </Badge>
          <h2 id="cta-heading" className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
            Ready to Decode Your QR Code or Barcode?
          </h2>
          <p className="text-white/90 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Upload any barcode image and convert decoded content to 9 code formats. Deep vCard, WiFi, and URL parsing. Security built in. All free, forever. No sign-up required.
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
          QREndless · 100% Browser-Based Decoding · No Server Processing · Your Data Never Leaves Your Device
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
      description: 'Scan QR codes from images or camera with 13+ barcode format support, PII masking, and CSV export.',
      mode: 'scanner' as AppMode,
    },
    {
      icon: Sparkles,
      name: 'QR Code Enhancer',
      description: 'Fix blurry QR codes, upscale to 4K/8K resolution, and increase error correction levels.',
      mode: 'converter' as AppMode,
    },
    {
      icon: QrCode,
      name: 'QR Code Generator',
      description: 'Create QR codes for 1,469+ types: URLs, WiFi, vCard, UPI, email, phone, SMS, and more.',
      mode: 'single' as AppMode,
    },
    {
      icon: Palette,
      name: 'QR Code Customizer',
      description: 'Customize QR codes with brand colors, logo embedding, gradients, frames, and 35+ fonts.',
      mode: 'customize' as AppMode,
    },
    {
      icon: Lock,
      name: 'QR Code Password Protect',
      description: 'Encrypt QR codes with AES-256 password protection. Only authorized viewers can scan.',
      mode: 'protect' as AppMode,
    },
    {
      icon: Layers,
      name: 'Bulk QR Generator',
      description: 'Generate up to 5,000 QR codes at once with print-ready grid PDFs, labels, and CSV import.',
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
