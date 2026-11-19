/**
 * Shared Route Configuration — Single source of truth for all tool routes.
 *
 * Used by:
 * - sitemap.ts (auto-generates sitemap.xml with all tool URLs)
 * - page.tsx (MODE_PATH, MODE_CANONICAL, PATH_TO_MODE)
 * - Any future code that needs to know all tool routes
 *
 * ADD A NEW TOOL? Just add one entry here. Everything else auto-updates:
 * - Sitemap includes it
 * - Canonical URL is generated
 * - hreflang is generated
 * - URL bar updates work
 */

export const BASE_URL = 'https://qrendless.pro';

export interface ToolRoute {
  mode: string;
  path: string;
  priority: number;
}

/**
 * All tool routes — add a new tool here and it appears in:
 * - /sitemap.xml automatically
 * - URL bar navigation automatically
 * - Dynamic SEO canonical/hreflang automatically
 */
export const TOOL_ROUTES: ToolRoute[] = [
  { mode: 'single', path: '/qr-generator/', priority: 0.9 },
  { mode: 'bulk', path: '/bulk-qr/', priority: 0.9 },
  { mode: 'customize', path: '/qr-customize/', priority: 0.9 },
  { mode: 'scanner', path: '/qr-scanner/', priority: 0.9 },
  { mode: 'converter', path: '/qr-enhancer/', priority: 0.9 },
  { mode: 'decoder', path: '/qr-decoder/', priority: 0.9 },
  { mode: 'expiry', path: '/qr-expiry-checker/', priority: 0.9 },
];

/**
 * Utility pages — rarely change, lower priority
 */
export const UTILITY_ROUTES: ToolRoute[] = [
  { mode: 'barcode-generator', path: '/barcode-generator/', priority: 0.9 },
  { mode: 'barcode-scanner', path: '/barcode-scanner/', priority: 0.8 },
  // Barcode Billing Scanner (renamed from /billing-app/ — old URL fully removed, never indexed).
  { mode: 'barcode-billing-scanner', path: '/barcode-billing-scanner/', priority: 0.9 },
  { mode: 'document-scanner', path: '/document-scanner/', priority: 0.8 },
  { mode: 'barcode-enhancer', path: '/barcode-enhancer/', priority: 0.8 },
  { mode: 'barcode-embed', path: '/barcode-embed/', priority: 0.7 },
  { mode: 'barcode-lookup', path: '/barcode-lookup/', priority: 0.8 },
  { mode: 'bulk-barcode', path: '/bulk-barcode/', priority: 0.8 },
  { mode: 'barcode-labels', path: '/barcode-labels/', priority: 0.7 },
  // ── New Tier 1 compliance & utility tools (Sep 2026) ──
  { mode: 'check-digit-calculator', path: '/check-digit-calculator/', priority: 0.8 },
  { mode: 'gs1-prefix-lookup', path: '/gs1-prefix-lookup/', priority: 0.8 },
  { mode: 'barcode-validator', path: '/barcode-validator/', priority: 0.8 },
  { mode: 'sscc-generator', path: '/sscc-generator/', priority: 0.8 },
  { mode: 'gs1-digital-link', path: '/gs1-digital-link/', priority: 0.9 },
  { mode: 'zpl-generator', path: '/zpl-generator/', priority: 0.8 },
  { mode: 'barcode-verifier', path: '/barcode-verifier/', priority: 0.8 },

  // ── Image Tools (Image Resizer category — 100% browser-based Canvas API) ──
  { mode: 'image-resizer', path: '/image-resizer/', priority: 0.9 },
  { mode: 'image-cropper', path: '/image-cropper/', priority: 0.8 },
  { mode: 'image-rotator', path: '/image-rotator/', priority: 0.8 },
  { mode: 'image-flipper', path: '/image-flipper/', priority: 0.8 },
  { mode: 'bulk-image-resizer', path: '/bulk-image-resizer/', priority: 0.8 },
  { mode: 'image-to-pixel', path: '/image-to-pixel/', priority: 0.8 },
  { mode: 'image-to-bw', path: '/image-to-bw/', priority: 0.8 },
  { mode: 'image-to-blur', path: '/image-to-blur/', priority: 0.8 },
  { mode: 'image-upscaler', path: '/image-upscaler/', priority: 0.8 },
  { mode: 'label-cover-designer', path: '/label-cover-designer/', priority: 0.8 },
  { mode: 'image-to-oil-painting', path: '/image-to-oil-painting/', priority: 0.7 },
  { mode: 'image-to-pdf', path: '/image-to-pdf/', priority: 0.8 },
  // ── New high-demand image editor/maker/utility tools (browser-based Canvas API) ──
  { mode: 'image-watermark', path: '/image-watermark/', priority: 0.8 },
  { mode: 'image-border', path: '/image-border/', priority: 0.7 },
  { mode: 'image-color-picker', path: '/image-color-picker/', priority: 0.7 },
  { mode: 'image-combiner', path: '/image-combiner/', priority: 0.7 },
  { mode: 'image-collage', path: '/image-collage/', priority: 0.8 },
  { mode: 'image-splitter', path: '/image-splitter/', priority: 0.7 },
  { mode: 'image-exif-remover', path: '/image-exif-remover/', priority: 0.8 },
  { mode: 'image-exif-viewer', path: '/image-exif-viewer/', priority: 0.7 },
  // ── Generators (100% browser-based, Web Crypto API + pure JS) ──
  { mode: 'password-generator', path: '/password-generator/', priority: 0.9 },
  { mode: 'passphrase-generator', path: '/passphrase-generator/', priority: 0.8 },
  { mode: 'uuid-generator', path: '/uuid-generator/', priority: 0.8 },
  { mode: 'lorem-ipsum-generator', path: '/lorem-ipsum-generator/', priority: 0.7 },
  { mode: 'color-palette-generator', path: '/color-palette-generator/', priority: 0.8 },
  { mode: 'css-gradient-generator', path: '/css-gradient-generator/', priority: 0.8 },
  { mode: 'box-shadow-generator', path: '/box-shadow-generator/', priority: 0.8 },
  { mode: 'hash-generator', path: '/hash-generator/', priority: 0.8 },
  { mode: 'base64-encoder-decoder', path: '/base64-encoder-decoder/', priority: 0.8 },
  { mode: 'url-encoder-decoder', path: '/url-encoder-decoder/', priority: 0.7 },
  { mode: 'slug-generator', path: '/slug-generator/', priority: 0.7 },
  { mode: 'text-case-converter', path: '/text-case-converter/', priority: 0.7 },
  { mode: 'dummy-data-generator', path: '/dummy-data-generator/', priority: 0.7 },
  { mode: 'robots-txt-generator', path: '/robots-txt-generator/', priority: 0.7 },
  { mode: 'meta-tag-generator', path: '/meta-tag-generator/', priority: 0.7 },
  // ── Calculators (100% browser-based, pure JS math) ──
  { mode: 'basic-calculator', path: '/basic-calculator/', priority: 0.9 },
  { mode: 'percentage-calculator', path: '/percentage-calculator/', priority: 0.9 },
  { mode: 'scientific-calculator', path: '/scientific-calculator/', priority: 0.8 },
  { mode: 'bmi-calculator', path: '/bmi-calculator/', priority: 0.9 },
  { mode: 'age-calculator', path: '/age-calculator/', priority: 0.8 },
  { mode: 'loan-calculator', path: '/loan-calculator/', priority: 0.9 },
  { mode: 'mortgage-calculator', path: '/mortgage-calculator/', priority: 0.9 },
  { mode: 'compound-interest-calculator', path: '/compound-interest-calculator/', priority: 0.8 },
  { mode: 'tip-calculator', path: '/tip-calculator/', priority: 0.8 },
  { mode: 'discount-calculator', path: '/discount-calculator/', priority: 0.8 },
  { mode: 'fraction-calculator', path: '/fraction-calculator/', priority: 0.7 },
  { mode: 'gpa-calculator', path: '/gpa-calculator/', priority: 0.7 },
  { mode: 'date-calculator', path: '/date-calculator/', priority: 0.7 },
  { mode: 'unit-converter', path: '/unit-converter/', priority: 0.8 },
  { mode: 'statistics-calculator', path: '/statistics-calculator/', priority: 0.7 },
  // ── More high-demand calculators (finance/business/construction/math/utility) ──
  { mode: 'retirement-calculator', path: '/retirement-calculator/', priority: 0.9 },
  { mode: 'auto-loan-calculator', path: '/auto-loan-calculator/', priority: 0.8 },
  { mode: 'salary-calculator', path: '/salary-calculator/', priority: 0.8 },
  { mode: 'roi-calculator', path: '/roi-calculator/', priority: 0.8 },
  { mode: 'income-calculator', path: '/income-calculator/', priority: 0.9 },
  { mode: 'sales-tax-calculator', path: '/sales-tax-calculator/', priority: 0.8 },
  { mode: 'markup-calculator', path: '/markup-calculator/', priority: 0.7 },
  { mode: 'square-footage-calculator', path: '/square-footage-calculator/', priority: 0.9 },
  { mode: 'concrete-calculator', path: '/concrete-calculator/', priority: 0.8 },
  { mode: 'quadratic-equation-calculator', path: '/quadratic-equation-calculator/', priority: 0.7 },
  { mode: 'time-card-calculator', path: '/time-card-calculator/', priority: 0.8 },
  { mode: 'fuel-cost-calculator', path: '/fuel-cost-calculator/', priority: 0.7 },
  // ── PDF Tools (100% browser-based, pdf-lib + pdfjs-dist) ──
  { mode: 'pdf-compressor', path: '/pdf-compressor/', priority: 0.9 },
  { mode: 'pdf-merger', path: '/pdf-merger/', priority: 0.9 },
  { mode: 'pdf-splitter', path: '/pdf-splitter/', priority: 0.8 },
  { mode: 'pdf-to-jpg', path: '/pdf-to-jpg/', priority: 0.8 },
  { mode: 'jpg-to-pdf', path: '/jpg-to-pdf/', priority: 0.8 },
  { mode: 'pdf-rotator', path: '/pdf-rotator/', priority: 0.8 },
  { mode: 'pdf-page-remover', path: '/pdf-page-remover/', priority: 0.8 },
  { mode: 'pdf-page-reorder', path: '/pdf-page-reorder/', priority: 0.8 },
  { mode: 'pdf-watermark', path: '/pdf-watermark/', priority: 0.8 },
  { mode: 'pdf-page-numbers', path: '/pdf-page-numbers/', priority: 0.8 },
  { mode: 'pdf-protect', path: '/pdf-protect/', priority: 0.8 },
  { mode: 'pdf-unlock', path: '/pdf-unlock/', priority: 0.8 },
  { mode: 'pdf-to-html', path: '/pdf-to-html/', priority: 0.7 },
  { mode: 'html-to-pdf', path: '/html-to-pdf/', priority: 0.7 },
  { mode: 'pdf-crop', path: '/pdf-crop/', priority: 0.7 },
  { mode: 'pdf-metadata', path: '/pdf-metadata/', priority: 0.7 },
  { mode: 'pdf-organizer', path: '/pdf-organizer/', priority: 0.8 },
  { mode: 'pdf-redact', path: '/pdf-redact/', priority: 0.7 },
  { mode: 'pdf-compare', path: '/pdf-compare/', priority: 0.7 },
  { mode: 'pdf-to-markdown', path: '/pdf-to-markdown/', priority: 0.7 },
  { mode: 'pdf-extract-pages', path: '/pdf-extract-pages/', priority: 0.7 },
  { mode: 'pdf-add-text', path: '/pdf-add-text/', priority: 0.7 },
  { mode: 'pdf-add-image', path: '/pdf-add-image/', priority: 0.7 },
  { mode: 'pdf-form-maker', path: '/pdf-form-maker/', priority: 0.8 },
  { mode: 'pdf-viewer', path: '/pdf-viewer/', priority: 0.8 },
  { mode: 'pdf-booklet', path: '/pdf-booklet/', priority: 0.7 },
  { mode: 'pdf-form-filler', path: '/pdf-form-filler/', priority: 0.8 },
  { mode: 'pdf-grayscale', path: '/pdf-grayscale/', priority: 0.7 },
  { mode: 'pdf-header-footer', path: '/pdf-header-footer/', priority: 0.7 },
  { mode: 'pdf-image-extract', path: '/pdf-image-extract/', priority: 0.7 },
  { mode: 'pdf-annotate', path: '/pdf-annotate/', priority: 0.7 },
  { mode: 'pdf-sign', path: '/pdf-sign/', priority: 0.8 },
  { mode: 'pdf-ocr', path: '/pdf-ocr/', priority: 0.8 },
  { mode: 'text-to-pdf', path: '/text-to-pdf/', priority: 0.7 },
  { mode: 'blank-pdf', path: '/blank-pdf/', priority: 0.7 },
  { mode: 'pdf-word-count', path: '/pdf-word-count/', priority: 0.7 },
  { mode: 'pdf-links', path: '/pdf-links/', priority: 0.7 },
  { mode: 'pdf-attachments', path: '/pdf-attachments/', priority: 0.7 },
  { mode: 'pdf-bookmarks', path: '/pdf-bookmarks/', priority: 0.7 },
  { mode: 'pdf-to-word', path: '/pdf-to-word/', priority: 0.9 },
  { mode: 'pdf-to-text', path: '/pdf-to-text/', priority: 0.9 },
  { mode: 'pdf-bates-numbering', path: '/pdf-bates-numbering/', priority: 0.7 },
  { mode: 'pdf-background', path: '/pdf-background/', priority: 0.8 },
  { mode: 'pdf-sanitize', path: '/pdf-sanitize/', priority: 0.8 },


  { mode: 'about', path: '/about/', priority: 0.5 },
  { mode: 'contact', path: '/contact/', priority: 0.5 },
  { mode: 'wordpress-plugin', path: '/wordpress-plugin/', priority: 0.6 },
  { mode: 'chrome-extension', path: '/chrome-extension/', priority: 0.6 },
  { mode: 'sitemap-page', path: '/sitemap-page/', priority: 0.5 },
  // SEO audit F8: /pdf/ hub was on disk + footer-linked but missing from the
  // registry → absent from sitemap.xml and the HTML sitemap-page. Registered
  // here so it is discovered automatically by both.
  { mode: 'pdf-hub', path: '/pdf/', priority: 0.6 },
  { mode: 'privacy', path: '/privacy/', priority: 0.4 },
  { mode: 'terms', path: '/terms/', priority: 0.4 },
  { mode: 'disclaimer', path: '/disclaimer/', priority: 0.4 },
  { mode: 'cookies', path: '/cookies/', priority: 0.4 },
];

/**
 * All non-home routes combined (tools + utility)
 */
export const ALL_ROUTES: ToolRoute[] = [...TOOL_ROUTES, ...UTILITY_ROUTES];
