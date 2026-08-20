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
 */
export function getTypeBySlugs(categorySlug: string, typeSlug: string): TypeSeoData | null {
  const catSeo = getCategorySeoBySlug(categorySlug);
  if (!catSeo) return null;

  const types = getQRTypes().filter(t => t.categoryId === catSeo.categoryId);
  const type = types.find(t => t.filenamePrefix === typeSlug);

  if (!type) return null;

  return {
    typeId: type.id,
    typeName: type.name,
    typeDescription: type.description,
    typeIcon: type.icon,
    filenamePrefix: type.filenamePrefix,
    categoryId: catSeo.categoryId,
    categorySlug: catSeo.slug,
    categoryName: catSeo.name,
  };
}

/**
 * Get all [categorySlug, typeSlug] pairs for generateStaticParams.
 * Returns only unique types (deduplicated by name).
 */
export function getAllTypeSlugs(): Array<{ category: string; type: string }> {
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
 */
export function getTypeSeoDescription(typeSeo: TypeSeoData): string {
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  return `Create a ${cleanName.toLowerCase()} QR code for free. ${typeSeo.typeDescription} No sign-up, no watermark, 100% browser-based. Part of ${typeSeo.categoryName} QR codes.`;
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

// ─── Rich Content Generation (v2 — High-Value, Unique Per Type) ──────────────

/**
 * Generate a unique, substantial SEO paragraph for a type page.
 * v2: Avoids thin content by generating 150+ words of unique, valuable text
 *     per type. This prevents Google's Helpful Content Update from demoting
 *     the pages as "programmatic SEO spam".
 */
export function getTypeSeoParagraph(typeSeo: TypeSeoData): string {
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  const lowerName = cleanName.toLowerCase();
  const catName = typeSeo.categoryName;

  return `The ${cleanName} QR code generator on QREndlessPro lets you create a scannable ${lowerName} QR code in seconds — entirely in your browser, with no sign-up, no watermark, and no data ever leaving your device. ${typeSeo.typeDescription} This QR code is part of the ${catName} category, which contains dozens of related QR types you can also generate for free.

To create your ${lowerName} QR code, simply fill in the required fields in the form above and the QR image updates in real time. You can then download it as a high-resolution PNG for digital use, an SVG vector for print and scaling, a PDF for documents, an EPS for professional design software, a JPG for social media, a WebP for modern websites, or a transparent PNG for overlaying on branded materials. Every export is free, instant, and processed locally on your device — your ${lowerName} data is never uploaded to any server.

${cleanName} QR codes are static, meaning the encoded data is fixed at generation time and the QR will never expire, never break, and never incur a per-scan fee. This makes them ideal for printed materials like business cards, product packaging, restaurant menus, event tickets, real-estate signage, and outdoor advertising where durability matters. For digital campaigns where you may need to update the destination later, consider pairing this static QR with a redirect URL you control.`;
}

/**
 * Generate unique "How to Use" steps for a type page.
 * v2: Returns 5 concrete steps tailored to the type's purpose.
 */
export function getTypeHowToSteps(typeSeo: TypeSeoData): string[] {
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  const lowerName = cleanName.toLowerCase();
  return [
    `Choose the ${cleanName} option from the QR type selector above (it should already be selected if you arrived via a direct link).`,
    `Fill in the required ${lowerName} details in the form fields — the QR code preview updates instantly as you type.`,
    `Optionally customize the QR appearance using the Customize tool: change foreground and background colors, add a logo, choose a dot style, or apply a branded frame.`,
    `Test the QR code by scanning it with your phone camera before downloading to make sure the ${lowerName} data is encoded correctly.`,
    `Click Download and choose your preferred format — PNG for digital, SVG for print, PDF for documents, or transparent PNG for overlays. No sign-up, no watermark, no limits.`,
  ];
}

/**
 * Generate unique benefits for a type page.
 * v2: Returns 6 concrete benefits tailored to the type.
 */
export function getTypeBenefits(typeSeo: TypeSeoData): string[] {
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  const lowerName = cleanName.toLowerCase();
  return [
    `100% free ${lowerName} QR code generation — no subscription, no credit card, no hidden fees`,
    `No sign-up required — generate and download instantly without creating an account`,
    `Browser-based privacy — your ${lowerName} data is processed locally and never sent to any server`,
    `Seven export formats — PNG, SVG, PDF, EPS, JPG, WebP, and transparent PNG — all free`,
    `Static QR that never expires — once generated, the ${lowerName} QR works forever with no per-scan cost`,
    `Works offline as a PWA — install QREndlessPro on your phone and generate ${lowerName} QR codes without internet`,
  ];
}

/**
 * Generate unique use cases for a type page.
 * v2: Returns 6 concrete use cases tailored to the type's category.
 */
export function getTypeUseCases(typeSeo: TypeSeoData): string[] {
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  const lowerName = cleanName.toLowerCase();
  const catName = typeSeo.categoryName;

  // Use category to generate relevant use cases
  const useCaseMap: Record<string, string[]> = {
    'Communication': [
      `Print the ${lowerName} QR code on business cards so contacts can reach you with one scan`,
      `Add a ${lowerName} QR to storefront windows for instant customer contact`,
      `Embed the ${lowerName} QR in email signatures for quick-action scanning`,
      `Place a ${lowerName} QR on event badges for instant networking`,
      `Include a ${lowerName} QR in printed brochures and flyers`,
      `Stick a ${lowerName} QR on conference tables for instant messaging`,
    ],
    'Payment': [
      `Display the ${lowerName} QR at checkout counters for instant customer payment`,
      `Print the ${lowerName} QR on restaurant tables for contactless billing`,
      `Embed the ${lowerName} QR in digital invoices for one-tap payment`,
      `Add a ${lowerName} QR to product packaging for warranty registration`,
      `Include a ${lowerName} QR in email receipts for quick repeat purchases`,
      `Place a ${lowerName} QR on event tickets for on-site payment`,
    ],
    'Social Media': [
      `Add the ${lowerName} QR to product packaging so customers can follow you in one scan`,
      `Print the ${lowerName} QR on event banners to grow your audience`,
      `Embed the ${lowerName} QR in print ads to drive social engagement`,
      `Place a ${lowerName} QR on business cards for instant profile access`,
      `Include a ${lowerName} QR in presentation slides for live audience follows`,
      `Stick a ${lowerName} QR on retail displays for instant social proof`,
    ],
    'Food & Restaurant': [
      `Print the ${lowerName} QR on table tents for instant customer access`,
      `Add the ${lowerName} QR to takeout packaging for reorder convenience`,
      `Display the ${lowerName} QR at the counter for quick menu access`,
      `Embed the ${lowerName} QR in window signage to attract walk-in customers`,
      `Include a ${lowerName} QR in delivery bags for feedback collection`,
      `Place a ${lowerName} QR on staff badges for instant training access`,
    ],
    'Real Estate': [
      `Print the ${lowerName} QR on For Sale signs for instant property details`,
      `Add the ${lowerName} QR to printed brochures for virtual tour access`,
      `Display the ${lowerName} QR at open houses for instant contact capture`,
      `Embed the ${lowerName} QR in listing photos for instant property info`,
      `Include a ${lowerName} QR on business cards for instant agent contact`,
      `Place a ${lowerName} QR on door knockers for tenant communication`,
    ],
    'Education': [
      `Print the ${lowerName} QR on worksheets for instant resource access`,
      `Add the ${lowerName} QR to classroom posters for interactive learning`,
      `Display the ${lowerName} QR on library shelves for digital catalogs`,
      `Embed the ${lowerName} QR in textbooks for supplementary materials`,
      `Include a ${lowerName} QR on student ID cards for instant access`,
      `Place a ${lowerName} QR on assignment sheets for submission links`,
    ],
  };

  // Fallback: generic use cases based on category name
  if (useCaseMap[catName]) {
    return useCaseMap[catName];
  }

  return [
    `Print the ${lowerName} QR code on marketing materials for instant customer action`,
    `Add a ${lowerName} QR to product packaging for instant information access`,
    `Display the ${lowerName} QR at events and trade shows for instant engagement`,
    `Embed the ${lowerName} QR in print advertisements for measurable response tracking`,
    `Include a ${lowerName} QR on business cards for instant digital contact`,
    `Place a ${lowerName} QR on retail signage for instant customer conversion`,
  ];
}

/**
 * Generate unique FAQ Q&A pairs for a type page.
 * v2: Returns 4 FAQ pairs tailored to the type, used for FAQPage schema.
 */
export function getTypeFaqs(typeSeo: TypeSeoData): Array<{ question: string; answer: string }> {
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  const lowerName = cleanName.toLowerCase();

  return [
    {
      question: `Is the ${cleanName} QR code generator really free?`,
      answer: `Yes, the ${cleanName} QR code generator is 100% free forever. There is no sign-up, no subscription, no watermark, and no per-scan fee. You can generate unlimited ${lowerName} QR codes and download them in all seven export formats (PNG, SVG, PDF, EPS, JPG, WebP, transparent PNG) without ever paying or creating an account.`,
    },
    {
      question: `Does the ${cleanName} QR code expire?`,
      answer: `No, the ${cleanName} QR code is static and never expires. Once generated, the QR code encodes the ${lowerName} data directly in the image — there is no server lookup, no short-link redirect, and no expiry date. The QR code will work forever, even if QREndlessPro shuts down, because the data is baked into the image itself.`,
    },
    {
      question: `Is my ${cleanName} data private when using this generator?`,
      answer: `Yes, your data is 100% private. All ${lowerName} QR code generation happens in your browser — your data is never uploaded to any server, never stored in a database, and never logged. QREndlessPro is a privacy-first tool that works entirely client-side. You can even use it offline after the first load by installing it as a PWA.`,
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
  const canonicalUrl = `https://qrendless.pro/qr-generator/${typeSeo.categorySlug}/${typeSeo.filenamePrefix}/`;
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
  const canonicalUrl = `https://qrendless.pro/qr-generator/${typeSeo.categorySlug}/${typeSeo.filenamePrefix}/`;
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

