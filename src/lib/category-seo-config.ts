/**
 * Category-Level SEO Configuration
 * ─────────────────────────────────────────────────────────────────────────────
 * Provides unique SEO metadata (title, description, keywords, content paragraph)
 * for category-level route pages like /qr-generator/[category]/.
 *
 * This file is the single source of truth for category slug ↔ ID mapping
 * and all category-specific SEO content.
 *
 * Phase 1 pilot categories: payment, wifi, business
 * Phase 3 will extend to all 38 categories across all 3 tools.
 */

// ─── Types ──────────────────────────────────────────────────────────────────────

export interface CategorySeoData {
  /** URL slug used in /qr-generator/[category]/ */
  slug: string;
  /** Numeric category ID matching qr-categories.ts CATEGORIES array */
  categoryId: number;
  /** Category display name */
  name: string;
  /** SEO page title (without "| QREndlessPro" suffix — that's added by the page) */
  title: string;
  /** Meta description (150–160 characters ideal) */
  description: string;
  /** Keywords for meta keywords tag and internal reference */
  keywords: string[];
  /** Server-rendered SEO paragraph (100–150 words, unique per category) */
  seoParagraph: string;
  /** Feature list for ToolSeoContent component */
  features: string[];
  /** Use cases for ToolSeoContent component */
  useCases: string[];
  /** Tool modes this category applies to */
  applicableModes: ('single' | 'bulk' | 'customize')[];
}

// ─── Pilot Category Data ────────────────────────────────────────────────────────

const PILOT_CATEGORIES: CategorySeoData[] = [
  {
    slug: 'payment',
    categoryId: 3,
    name: 'Payment',
    title: 'Payment QR Code Generator — UPI, PayPal, Bank Transfer & 25+ Types',
    description: 'Create payment QR codes for UPI, PayPal, Razorpay, bank transfers & 25+ payment types. Free, no sign-up, 100% browser-based. Scan to pay instantly.',
    keywords: [
      'payment QR code', 'UPI QR code', 'PayPal QR code', 'QR code payment',
      'scan to pay QR', 'payment QR generator', 'free payment QR code',
      'Razorpay QR code', 'bank transfer QR', 'QR code for payment',
      'payment QR code generator', 'create payment QR code',
      'QR code for restaurant payment', 'QR code for invoice payment',
    ],
    seoParagraph: `Payment QR codes let your customers pay you by scanning a single code with their phone. No typing account numbers, no copying payment links — just scan and confirm. Create payment QR codes for UPI IDs, PayPal me links, Razorpay checkout pages, bank transfer details, and 25+ other payment methods. Each QR code stores the payment information directly, so customers land on the right payment screen instantly. Payment QR codes work great for restaurant tables, invoice emails, product packaging, and checkout counters. They are static QR codes, meaning they never expire and have no per-scan fee. Generate them free with QREndlessPro — no sign-up needed, no watermarks, and your payment data stays in your browser.`,
    features: ['25+ payment types', 'UPI, PayPal, Razorpay', 'No transaction fees', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Restaurant table payments', 'Invoice QR codes', 'Product packaging', 'Event ticket payments', 'Donation QR codes', 'Subscription payment links'],
    applicableModes: ['single', 'bulk', 'customize'],
  },
  {
    slug: 'wifi',
    categoryId: 1, // Communication category — WiFi types live here
    name: 'WiFi QR Code',
    title: 'WiFi QR Code Generator — Share Network Access Instantly',
    description: 'Create WiFi QR codes that let guests connect to your network by scanning. Supports WPA, WPA2, WPA3, WEP & open networks. Free, no sign-up, works offline.',
    keywords: [
      'WiFi QR code', 'WiFi QR code generator', 'QR code for WiFi',
      'WiFi QR code for guests', 'create WiFi QR code', 'free WiFi QR code',
      'WiFi QR code for cafe', 'WiFi QR code for hotel', 'WiFi QR code for office',
      'WPA2 QR code', 'WPA3 QR code', 'WiFi password QR code',
      'guest WiFi QR code', 'WiFi QR code generator free',
    ],
    seoParagraph: `WiFi QR codes make network access effortless for your guests, customers, and visitors. Instead of reading a long password off a sticky note or asking staff for the Wi-Fi details, they simply scan the QR code and their phone connects automatically. Create WiFi QR codes for WPA, WPA2, WPA3, WEP, and open networks. You set the network name, password, and encryption type — the QR code handles the rest. WiFi QR codes are static, so they never expire and work without internet after creation. They are perfect for cafes, hotels, co-working spaces, offices, and home guest networks. Print them on table tents, wall signs, or reception desk cards. Generate free WiFi QR codes with QREndlessPro — no sign-up, no watermarks, and your network credentials stay in your browser.`,
    features: ['WPA/WPA2/WPA3 support', 'Auto-connect on scan', 'Works offline', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Cafe and restaurant WiFi', 'Hotel guest WiFi', 'Office visitor WiFi', 'Home guest network', 'Co-working spaces', 'Event venue WiFi'],
    applicableModes: ['single', 'bulk', 'customize'],
  },
  {
    slug: 'business',
    categoryId: 4,
    name: 'Business & Marketing',
    title: 'Business QR Code Generator — Google Maps, Reviews, App Links & 28+ Types',
    description: 'Create business QR codes for Google Maps, reviews, app links, Shopify stores, menus & 28+ types. Free, no sign-up, 100% browser-based. Drive foot traffic and reviews.',
    keywords: [
      'business QR code', 'QR code for business', 'marketing QR code',
      'Google Maps QR code', 'Google Reviews QR code', 'QR code for restaurant menu',
      'Shopify QR code', 'booking QR code', 'QR code for marketing',
      'business QR code generator', 'free business QR code',
      'QR code for foot traffic', 'QR code for reviews',
    ],
    seoParagraph: `Business QR codes connect your physical presence to your digital presence. A Google Maps QR code on your storefront sends customers directly to your location pin. A Google Reviews QR code on your receipt drives five-star feedback. A menu QR code on your table lets diners browse without a printed menu. Create business QR codes for Google Maps locations, Google Review links, app store links, Shopify stores, digital menus, booking pages, and 28+ other business and marketing types. These QR codes are static, so they never expire and have no recurring cost. Place them on signage, receipts, packaging, business cards, and marketing materials. Generate free business QR codes with QREndlessPro — no sign-up, no watermarks, and your data stays private in your browser.`,
    features: ['28+ business types', 'Google Maps & Reviews', 'Shopify & app links', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Storefront location QR', 'Receipt review QR', 'Restaurant menu QR', 'Appointment booking QR', 'App download QR', 'Shopify store QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },
];

// ─── Lookup Functions ────────────────────────────────────────────────────────────

/** All pilot category data */
export const CATEGORY_SEO_DATA: CategorySeoData[] = PILOT_CATEGORIES;

/** All pilot category slugs for generateStaticParams */
export const PILOT_CATEGORY_SLUGS: string[] = PILOT_CATEGORIES.map((c) => c.slug);

/** Get SEO data by slug — returns undefined if not found */
export function getCategorySeoBySlug(slug: string): CategorySeoData | undefined {
  return PILOT_CATEGORIES.find((c) => c.slug === slug);
}

/** Get SEO data by category ID — returns undefined if not a pilot category */
export function getCategorySeoById(categoryId: number): CategorySeoData | undefined {
  return PILOT_CATEGORIES.find((c) => c.categoryId === categoryId);
}

/** Get the URL slug for a category ID — returns undefined if not a pilot category */
export function getCategorySlugById(categoryId: number): string | undefined {
  const data = PILOT_CATEGORIES.find((c) => c.categoryId === categoryId);
  return data?.slug;
}

/** Check if a category ID is a pilot category */
export function isPilotCategory(categoryId: number): boolean {
  return PILOT_CATEGORIES.some((c) => c.categoryId === categoryId);
}
