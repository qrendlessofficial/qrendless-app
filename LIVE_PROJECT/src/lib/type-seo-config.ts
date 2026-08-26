/**
 * Type-Level SEO Configuration
 * ─────────────────────────────────────────────────────────────────────────────
 * Helper functions for type-level URL routing: /qr-generator/[category]/[type]/
 *
 * Each of the 1,320+ unique QR types gets its own indexable URL with unique
 * SEO metadata targeting long-tail keywords like "WhatsApp QR code generator",
 * "UPI payment QR code", "WiFi QR code generator", etc.
 *
 * This multiplies the SEO surface from 38 category URLs to 1,358+ URLs
 * (38 categories + 1,320 type pages), matching competitor scale.
 */

import { getQRTypes } from './qr-types';
import { getCategorySeoBySlug, getCategorySlugById } from './category-seo-config';
import type { QRType } from './qr-types';

export interface TypeSeoData {
  typeId: number;
  typeName: string;
  typeDescription: string;
  typeIcon: string;
  filenamePrefix: string;
  categoryId: number;
  categorySlug: string;
  categoryName: string;
}

/**
 * Get a QR type by category slug + type slug (filenamePrefix).
 * Used by /qr-generator/[category]/[type]/page.tsx
 * CACHED — each (category, type) pair is only looked up once per build.
 */
const _typeBySlugsCache = new Map<string, TypeSeoData | null>();

export function getTypeBySlugs(categorySlug: string, typeSlug: string): TypeSeoData | null {
  const cacheKey = `${categorySlug}/${typeSlug}`;
  if (_typeBySlugsCache.has(cacheKey)) return _typeBySlugsCache.get(cacheKey) ?? null;

  const catSeo = getCategorySeoBySlug(categorySlug);
  if (!catSeo) { _typeBySlugsCache.set(cacheKey, null); return null; }

  const types = getQRTypes().filter(t => t.categoryId === catSeo.categoryId);
  const type = types.find(t => t.filenamePrefix === typeSlug);

  if (!type) { _typeBySlugsCache.set(cacheKey, null); return null; }

  const result: TypeSeoData = {
    typeId: type.id,
    typeName: type.name,
    typeDescription: type.description,
    typeIcon: type.icon,
    filenamePrefix: type.filenamePrefix,
    categoryId: catSeo.categoryId,
    categorySlug: catSeo.slug,
    categoryName: catSeo.name,
  };
  _typeBySlugsCache.set(cacheKey, result);
  return result;
}

/**
 * Get all [categorySlug, typeSlug] pairs for generateStaticParams.
 * Returns only unique types (deduplicated by name).
 * CACHED at module level — only computes once per build.
 */
let _cachedTypeSlugs: Array<{ category: string; type: string }> | null = null;

export function getAllTypeSlugs(): Array<{ category: string; type: string }> {
  if (_cachedTypeSlugs) return _cachedTypeSlugs;

  const seen = new Set<string>();
  const result: Array<{ category: string; type: string }> = [];

  for (const t of getQRTypes()) {
    // Skip non-SEO categories (id 39 = Customize)
    if (t.categoryId > 38) continue;

    const catSlug = getCategorySlugById(t.categoryId);
    if (!catSlug) continue;

    // Deduplicate by name (keep first occurrence)
    const nameKey = t.name.toLowerCase().trim();
    if (seen.has(nameKey)) continue;
    seen.add(nameKey);

    result.push({
      category: catSlug,
      type: t.filenamePrefix,
    });
  }

  _cachedTypeSlugs = result;
  return result;
}

/**
 * Generate unique SEO title for a type page.
 * Format: "{TypeName} QR Code Generator — {Description} | QREndlessPro"
 */
export function getTypeSeoTitle(typeSeo: TypeSeoData): string {
  // Strip trailing "QR" from type name if present (avoid "WhatsApp QR QR Code")
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  return `${cleanName} QR Code Generator — Free, No Sign-up | QREndlessPro`;
}

/**
 * Generate unique SEO description for a type page.
 * v3: Uses proper capitalization (WhatsApp not whatsapp) + correct article (a/an).
 */
export function getTypeSeoDescription(typeSeo: TypeSeoData): string {
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  // Use "an" before vowel sounds, "a" before consonant sounds
  const article = /^[AEIOUaeiou]/.test(cleanName) ? 'an' : 'a';
  return `Create ${article} ${cleanName} QR code for free. ${typeSeo.typeDescription} No sign-up, no watermark, 100% browser-based. Part of ${typeSeo.categoryName} QR codes.`;
}

/**
 * Generate unique SEO keywords for a type page.
 */
export function getTypeSeoKeywords(typeSeo: TypeSeoData): string[] {
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim().toLowerCase();
  return [
    `${cleanName} QR code`,
    `${cleanName} QR code generator`,
    `free ${cleanName} QR code`,
    `create ${cleanName} QR code`,
    `${cleanName} QR code maker`,
    `${typeSeo.categoryName.toLowerCase()} QR code`,
    'free QR code generator',
    'no sign-up QR code',
    'browser-based QR code',
  ];
}

// ─── Mode-Specific Type SEO (v4 — Customize + Bulk type URLs) ────────────────

export type ToolMode = 'single' | 'customize' | 'bulk';

/**
 * Generate mode-specific SEO title for a type page.
 * - single:    "{Type} QR Code Generator — Free, No Sign-up"
 * - customize: "Custom {Type} QR Code Designer — Add Logo, Colors & Frames"
 * - bulk:      "Bulk {Type} QR Code Generator — Create 5,000+ Codes"
 */
export function getTypeSeoTitleByMode(typeSeo: TypeSeoData, mode: ToolMode): string {
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  switch (mode) {
    case 'customize':
      return `Custom ${cleanName} QR Code Designer — Add Logo, Colors & Frames | QREndlessPro`;
    case 'bulk':
      return `Bulk ${cleanName} QR Code Generator — Create 5,000+ Codes | QREndlessPro`;
    default:
      return `${cleanName} QR Code Generator — Free, No Sign-up | QREndlessPro`;
  }
}

/**
 * Generate mode-specific SEO description for a type page.
 */
export function getTypeSeoDescriptionByMode(typeSeo: TypeSeoData, mode: ToolMode): string {
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  const article = /^[AEIOUaeiou]/.test(cleanName) ? 'an' : 'a';
  const base = typeSeo.typeDescription;
  switch (mode) {
    case 'customize':
      return `Design ${article} ${cleanName} QR code with your logo, brand colors, gradients, frames & 35+ fonts. ${base} No sign-up, no watermark, 100% browser-based.`;
    case 'bulk':
      return `Generate up to 5,000 ${cleanName} QR codes at once. CSV import, sequential numbering, print-ready Grid PDFs, ZIP download. ${base} Free, browser-based.`;
    default:
      return `Create ${article} ${cleanName} QR code for free. ${base} No sign-up, no watermark, 100% browser-based. Part of ${typeSeo.categoryName} QR codes.`;
  }
}

/**
 * Generate mode-specific SEO keywords for a type page.
 */
export function getTypeSeoKeywordsByMode(typeSeo: TypeSeoData, mode: ToolMode): string[] {
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim().toLowerCase();
  const catName = typeSeo.categoryName.toLowerCase();
  switch (mode) {
    case 'customize':
      return [
        `custom ${cleanName} QR code`,
        `${cleanName} QR code designer`,
        `branded ${cleanName} QR code`,
        `${cleanName} QR code with logo`,
        `colored ${cleanName} QR code`,
        `${cleanName} QR code branding`,
        `${catName} QR code`,
        'QR code customizer',
        'custom QR code design',
        'QR code with logo',
      ];
    case 'bulk':
      return [
        `bulk ${cleanName} QR code`,
        `batch ${cleanName} QR code`,
        `multiple ${cleanName} QR code`,
        `${cleanName} QR code grid PDF`,
        `bulk ${cleanName} QR generator`,
        `${cleanName} QR code sticker printer`,
        `${catName} QR code`,
        'bulk QR code generator',
        'batch QR code maker',
        'CSV QR code generator',
      ];
    default:
      return getTypeSeoKeywords(typeSeo);
  }
}

/**
 * Generate mode-specific SEO paragraph for a type page.
 */
export function getTypeSeoParagraphByMode(typeSeo: TypeSeoData, mode: ToolMode): string {
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  const catName = typeSeo.categoryName;
  switch (mode) {
    case 'customize':
      return `The Custom ${cleanName} QR Code Designer on QREndlessPro lets you design ${article(cleanName)} ${cleanName} QR code with your own branding — add a logo, choose brand colors, apply gradients, select from 35+ fonts, and add decorative frames. ${typeSeo.typeDescription} This QR code is part of the ${catName} category.

Customize your ${cleanName} QR code to match your brand identity. Change the foreground and background colors, embed your company logo in the center, choose from dot styles like rounded, square, or diamond, apply gradient fills, and add a branded frame with a call-to-action. The QR code maintains scannability even with extensive customization thanks to automatic error-correction adjustment.

Every customization is free, requires no sign-up, and works entirely in your browser — your ${cleanName} data and logo never leave your device. Export your branded ${cleanName} QR as PNG, SVG, PDF, or transparent PNG for any use case.`;
    case 'bulk':
      return `The Bulk ${cleanName} QR Code Generator on QREndlessPro lets you create up to 5,000 ${cleanName} QR codes at once — from a CSV upload, power-paste from spreadsheets, or sequential numbering. ${typeSeo.typeDescription} This QR code is part of the ${catName} category.

Generate bulk ${cleanName} QR codes for events, marketing campaigns, product packaging, or asset tagging. Import your data from a CSV file, paste directly from Excel or Google Sheets, or use the sequential number generator for asset labels. Export all QR codes as a print-ready Grid PDF (3×3, 4×4, or 5×5 layouts), a ZIP archive of individual PNG/SVG/PDF files, or a single multi-page PDF.

Every bulk generation is free, requires no sign-up, and works entirely in your browser — your ${cleanName} data is never uploaded to any server. Perfect for restaurants (menu QR codes), real estate (property listings), events (ticket QR codes), and marketing (campaign QR codes).`;
    default:
      return getTypeSeoParagraph(typeSeo);
  }
}

function article(name: string): string {
  return /^[AEIOUaeiou]/.test(name) ? 'an' : 'a';
}

// ─── Rich Content Generation (v2 — High-Value, Unique Per Type) ──────────────

/**
 * Generate a unique, substantial SEO paragraph for a type page.
 * v2: Avoids thin content by generating 150+ words of unique, valuable text
 *     per type. This prevents Google's Helpful Content Update from demoting
 *     the pages as "programmatic SEO spam".
 * v3: Uses proper capitalization (WhatsApp not whatsapp) throughout.
 */
export function getTypeSeoParagraph(typeSeo: TypeSeoData): string {
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  const catName = typeSeo.categoryName;

  return `The ${cleanName} QR code generator on QREndlessPro lets you create a scannable ${cleanName} QR code in seconds — entirely in your browser, with no sign-up, no watermark, and no data ever leaving your device. ${typeSeo.typeDescription} This QR code is part of the ${catName} category, which contains dozens of related QR types you can also generate for free.

To create your ${cleanName} QR code, simply fill in the required fields in the form above and the QR image updates in real time. You can then download it as a high-resolution PNG for digital use, an SVG vector for print and scaling, a PDF for documents, an EPS for professional design software, a JPG for social media, a WebP for modern websites, or a transparent PNG for overlaying on branded materials. Every export is free, instant, and processed locally on your device — your ${cleanName} data is never uploaded to any server.

${cleanName} QR codes are static, meaning the encoded data is fixed at generation time and the QR will never expire, never break, and never incur a per-scan fee. This makes them ideal for printed materials like business cards, product packaging, restaurant menus, event tickets, real-estate signage, and outdoor advertising where durability matters. For digital campaigns where you may need to update the destination later, consider pairing this static QR with a redirect URL you control.`;
}

/**
 * Generate unique "How to Use" steps for a type page.
 * v2: Returns 5 concrete steps tailored to the type's purpose.
 */
export function getTypeHowToSteps(typeSeo: TypeSeoData): string[] {
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  return [
    `Choose the ${cleanName} option from the QR type selector above (it should already be selected if you arrived via a direct link).`,
    `Fill in the required ${cleanName} details in the form fields — the QR code preview updates instantly as you type.`,
    `Optionally customize the QR appearance using the Customize tool: change foreground and background colors, add a logo, choose a dot style, or apply a branded frame.`,
    `Test the QR code by scanning it with your phone camera before downloading to make sure the ${cleanName} data is encoded correctly.`,
    `Click Download and choose your preferred format — PNG for digital, SVG for print, PDF for documents, or transparent PNG for overlays. No sign-up, no watermark, no limits.`,
  ];
}

/**
 * Generate unique benefits for a type page.
 * v2: Returns 6 concrete benefits tailored to the type.
 */
export function getTypeBenefits(typeSeo: TypeSeoData): string[] {
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  return [
    `100% free ${cleanName} QR code generation — no subscription, no credit card, no hidden fees`,
    `No sign-up required — generate and download instantly without creating an account`,
    `Browser-based privacy — your ${cleanName} data is processed locally and never sent to any server`,
    `Seven export formats — PNG, SVG, PDF, EPS, JPG, WebP, and transparent PNG — all free`,
    `Static QR that never expires — once generated, the ${cleanName} QR works forever with no per-scan cost`,
    `Works offline as a PWA — install QREndlessPro on your phone and generate ${cleanName} QR codes without internet`,
  ];
}

/**
 * Generate unique use cases for a type page.
 * v2: Returns 6 concrete use cases tailored to the type's category.
 */
export function getTypeUseCases(typeSeo: TypeSeoData): string[] {
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  const catName = typeSeo.categoryName;

  // Use category to generate relevant use cases
  const useCaseMap: Record<string, string[]> = {
    'Communication': [
      `Print the ${cleanName} QR code on business cards so contacts can reach you with one scan`,
      `Add a ${cleanName} QR to storefront windows for instant customer contact`,
      `Embed the ${cleanName} QR in email signatures for quick-action scanning`,
      `Place a ${cleanName} QR on event badges for instant networking`,
      `Include a ${cleanName} QR in printed brochures and flyers`,
      `Stick a ${cleanName} QR on conference tables for instant messaging`,
    ],
    'Payment': [
      `Display the ${cleanName} QR at checkout counters for instant customer payment`,
      `Print the ${cleanName} QR on restaurant tables for contactless billing`,
      `Embed the ${cleanName} QR in digital invoices for one-tap payment`,
      `Add a ${cleanName} QR to product packaging for warranty registration`,
      `Include a ${cleanName} QR in email receipts for quick repeat purchases`,
      `Place a ${cleanName} QR on event tickets for on-site payment`,
    ],
    'Social Media': [
      `Add the ${cleanName} QR to product packaging so customers can follow you in one scan`,
      `Print the ${cleanName} QR on event banners to grow your audience`,
      `Embed the ${cleanName} QR in print ads to drive social engagement`,
      `Place a ${cleanName} QR on business cards for instant profile access`,
      `Include a ${cleanName} QR in presentation slides for live audience follows`,
      `Stick a ${cleanName} QR on retail displays for instant social proof`,
    ],
    'Food & Restaurant': [
      `Print the ${cleanName} QR on table tents for instant customer access`,
      `Add the ${cleanName} QR to takeout packaging for reorder convenience`,
      `Display the ${cleanName} QR at the counter for quick menu access`,
      `Embed the ${cleanName} QR in window signage to attract walk-in customers`,
      `Include a ${cleanName} QR in delivery bags for feedback collection`,
      `Place a ${cleanName} QR on staff badges for instant training access`,
    ],
    'Real Estate': [
      `Print the ${cleanName} QR on For Sale signs for instant property details`,
      `Add the ${cleanName} QR to printed brochures for virtual tour access`,
      `Display the ${cleanName} QR at open houses for instant contact capture`,
      `Embed the ${cleanName} QR in listing photos for instant property info`,
      `Include a ${cleanName} QR on business cards for instant agent contact`,
      `Place a ${cleanName} QR on door knockers for tenant communication`,
    ],
    'Education': [
      `Print the ${cleanName} QR on worksheets for instant resource access`,
      `Add the ${cleanName} QR to classroom posters for interactive learning`,
      `Display the ${cleanName} QR on library shelves for digital catalogs`,
      `Embed the ${cleanName} QR in textbooks for supplementary materials`,
      `Include a ${cleanName} QR on student ID cards for instant access`,
      `Place a ${cleanName} QR on assignment sheets for submission links`,
    ],
  };

  // Fallback: generic use cases based on category name
  if (useCaseMap[catName]) {
    return useCaseMap[catName];
  }

  return [
    `Print the ${cleanName} QR code on marketing materials for instant customer action`,
    `Add a ${cleanName} QR to product packaging for instant information access`,
    `Display the ${cleanName} QR at events and trade shows for instant engagement`,
    `Embed the ${cleanName} QR in print advertisements for measurable response tracking`,
    `Include a ${cleanName} QR on business cards for instant digital contact`,
    `Place a ${cleanName} QR on retail signage for instant customer conversion`,
  ];
}

/**
 * Generate unique FAQ Q&A pairs for a type page.
 * v2: Returns 4 FAQ pairs tailored to the type, used for FAQPage schema.
 */
export function getTypeFaqs(typeSeo: TypeSeoData): Array<{ question: string; answer: string }> {
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();

  return [
    {
      question: `Is the ${cleanName} QR code generator really free?`,
      answer: `Yes, the ${cleanName} QR code generator is 100% free forever. There is no sign-up, no subscription, no watermark, and no per-scan fee. You can generate unlimited ${cleanName} QR codes and download them in all seven export formats (PNG, SVG, PDF, EPS, JPG, WebP, transparent PNG) without ever paying or creating an account.`,
    },
    {
      question: `Does the ${cleanName} QR code expire?`,
      answer: `No, the ${cleanName} QR code is static and never expires. Once generated, the QR code encodes the ${cleanName} data directly in the image — there is no server lookup, no short-link redirect, and no expiry date. The QR code will work forever, even if QREndlessPro shuts down, because the data is baked into the image itself.`,
    },
    {
      question: `Is my ${cleanName} data private when using this generator?`,
      answer: `Yes, your data is 100% private. All ${cleanName} QR code generation happens in your browser — your data is never uploaded to any server, never stored in a database, and never logged. QREndlessPro is a privacy-first tool that works entirely client-side. You can even use it offline after the first load by installing it as a PWA.`,
    },
    {
      question: `What export formats are available for the ${cleanName} QR code?`,
      answer: `You can download your ${cleanName} QR code in seven formats: PNG (raster, digital use), SVG (vector, print and scaling), PDF (documents), EPS (professional design), JPG (social media), WebP (modern web), and transparent PNG (overlay on branded materials). All formats are free and downloadable instantly.`,
    },
  ];
}

/**
 * Generate FAQPage JSON-LD structured data for a type page.
 * Used for rich results in Google SERPs.
 */
export function getTypeFaqJsonLd(typeSeo: TypeSeoData): object {
  const faqs = getTypeFaqs(typeSeo);
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(faq => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

/**
 * Generate HowTo JSON-LD structured data for a type page.
 * Used for step-by-step rich results in Google SERPs.
 */
export function getTypeHowToJsonLd(typeSeo: TypeSeoData): object {
  const steps = getTypeHowToSteps(typeSeo);
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: `How to Create a ${cleanName} QR Code`,
    description: `Step-by-step guide to creating a free ${cleanName.toLowerCase()} QR code with QREndlessPro.`,
    totalTime: 'PT2M',
    supply: ['A device with a web browser', 'Your ' + cleanName.toLowerCase() + ' details'],
    tool: ['QREndlessPro ' + cleanName + ' QR code generator (free, no sign-up)'],
    step: steps.map((step, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: `Step ${i + 1}`,
      text: step,
    })),
  };
}
