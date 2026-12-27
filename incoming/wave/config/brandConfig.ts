/**
 * BRAND, ROUTES & STORAGE REGISTRY (LOCKED SYSTEM)
 * ---------------------------------------------------------------------------
 * Single source of truth for QREndless brand strings, URLs, routes,
 * per-route SEO metadata, localStorage keys, and custom DOM event names.
 */

import { getPdfToolByPath, PDF_HUB_META } from './pdfToolsRegistry';

export const BRAND_LOCK = Object.freeze({
  name: 'QREndless',
  siteUrl: 'https://qrendless.pro',
  supportEmail: 'hello@qrendless.pro',
  redditUrl: 'https://www.reddit.com/user/qrendless/',
  footerDescription:
    'The most comprehensive free QR code toolkit on the web. Generate, customize, scan, enhance, and decode — all 100% browser-based with zero data uploads.',
  copyrightSuffix: 'Built for privacy-first speed.',
  defaultTitle: 'QREndless | Free QR Code, Barcode, PDF & Utility Studio',
  defaultDescription:
    'Free, privacy-first browser studio for QR codes, barcodes, calculators, generators, image tools, and PDF utilities. 100% private and fast.',
});

export const APP_ROUTES = Object.freeze({
  home: '/',
  blog: '/blog/',
  about: '/about',
  contact: '/contact',
  disclaimer: '/disclaimer',
  sitemap: '/sitemap',
  privacy: '/privacy',
  terms: '/terms',
  cookies: '/cookies',
  pdf: '/pdf/',
  qrGenerator: '/qr-generator/',
  qrCustomize: '/qr-customize/',
});

export interface RouteSeoEntry {
  title: string;
  description: string;
}

export const ROUTE_SEO_MAP: Record<string, RouteSeoEntry> = Object.freeze({
  [APP_ROUTES.home]: {
    title: BRAND_LOCK.defaultTitle,
    description: BRAND_LOCK.defaultDescription,
  },
  '/blog': {
    title: `Blog & Guides | ${BRAND_LOCK.name}`,
    description:
      'Guides, tutorials, and workflows for QR codes, barcodes, PDFs, images, calculators, and generators.',
  },
  [APP_ROUTES.about]: {
    title: `About Us | ${BRAND_LOCK.name}`,
    description: `Learn about ${BRAND_LOCK.name}, our 260+ client-side tools, browser privacy architecture, Chrome extension, and WordPress plugin.`,
  },
  [APP_ROUTES.contact]: {
    title: `Contact Us | ${BRAND_LOCK.name}`,
    description: `Contact ${BRAND_LOCK.name} support for tool questions, bug reports, feature requests, or Chrome extension & WordPress help.`,
  },
  [APP_ROUTES.disclaimer]: {
    title: `Disclaimer | ${BRAND_LOCK.name}`,
    description: `Important information on QR scannability, trademarks, and content responsibility on ${BRAND_LOCK.name}.`,
  },
  [APP_ROUTES.sitemap]: {
    title: `Sitemap | ${BRAND_LOCK.name}`,
    description: `Browse every QR code tool, barcode tool, PDF studio tool, image utility, calculator, generator, and guide on ${BRAND_LOCK.name}.`,
  },
  '/sitemap-page': {
    title: `Sitemap | ${BRAND_LOCK.name}`,
    description: `Browse every QR code tool, barcode tool, PDF studio tool, image utility, calculator, generator, and guide on ${BRAND_LOCK.name}.`,
  },
  [APP_ROUTES.privacy]: {
    title: `Privacy Policy | ${BRAND_LOCK.name}`,
    description: `How ${BRAND_LOCK.name} keeps tool processing 100% local in your browser with zero uploads.`,
  },
  [APP_ROUTES.terms]: {
    title: `Terms of Service | ${BRAND_LOCK.name}`,
    description: `Terms governing use of ${BRAND_LOCK.name} browser tools, Chrome extension, and WordPress plugin.`,
  },
  [APP_ROUTES.cookies]: {
    title: `Cookie Policy | ${BRAND_LOCK.name}`,
    description: `Details on cookies, local storage preferences, and regional consent controls on ${BRAND_LOCK.name}.`,
  },
  '/pdf': {
    title: `${PDF_HUB_META.headline} — 49 Browser-Based Tools | ${BRAND_LOCK.name}`,
    description: PDF_HUB_META.description,
  },
});

export function resolveRouteSeo(pathname: string): RouteSeoEntry {
  const normalized =
    pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (normalized.startsWith('/blog')) {
    return ROUTE_SEO_MAP['/blog'];
  }
  const pdfTool = getPdfToolByPath(normalized);
  if (pdfTool) {
    return {
      title: `Free ${pdfTool.label} Online | ${BRAND_LOCK.name}`,
      description: pdfTool.description,
    };
  }
  return ROUTE_SEO_MAP[normalized] ?? ROUTE_SEO_MAP[APP_ROUTES.home];
}

export const STORAGE_KEYS = Object.freeze({
  theme: 'theme',
  cookieConsent: 'cookie-consent',
  qrHistory: 'qrendless_qr_history_v1',
  qrDesigns: 'qrendless_qr_designs_v1',
});

export const WORKSPACE_EVENTS = Object.freeze({
  openDesigns: 'OPEN_MY_DESIGNS',
  openHistory: 'OPEN_HISTORY',
});

export const LEGAL_RELATED_LINKS = Object.freeze([
  { label: 'Privacy Policy', to: APP_ROUTES.privacy },
  { label: 'Terms of Service', to: APP_ROUTES.terms },
  { label: 'Cookie Policy', to: APP_ROUTES.cookies },
  { label: 'Disclaimer', to: APP_ROUTES.disclaimer },
  { label: 'About Us', to: APP_ROUTES.about },
  { label: 'Contact Us', to: APP_ROUTES.contact },
  { label: 'Sitemap', to: APP_ROUTES.sitemap },
]);
