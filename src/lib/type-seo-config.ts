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
