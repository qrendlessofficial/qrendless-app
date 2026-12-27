/**
 * Category-Level SEO Configuration
 * ─────────────────────────────────────────────────────────────────────────────
 * Provides unique SEO metadata (title, description, keywords, content paragraph)
 * for category-level route pages like /qr-generator/[category]/.
 *
 * This file is the single source of truth for category slug <-> ID mapping
 * and all category-specific SEO content.
 *
 * Covers all 38 real QR code categories (ids 1-38).
 * Category 39 "Customize QR" is excluded — it lives at /qr-customize/.
 */

// ─── Types ──────────────────────────────────────────────────────────────────────

export interface CategorySeoData {
  /** URL slug used in /qr-generator/[category]/ */
  slug: string;
  /** Numeric category ID matching qr-categories.ts CATEGORIES array */
  categoryId: number;
  /** Category display name */
  name: string;
  /** SEO page title (without "| QREndless" suffix — that's added by the page) */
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

// ─── Category Data (1-38) ───────────────────────────────────────────────────────

const CATEGORY_SEO_LIST: CategorySeoData[] = [
  // ── 1. Communication ────────────────────────────────────────────────────────
  {
    slug: 'communication',
    categoryId: 1,
    name: 'Communication',
    title: 'Communication QR Code Generator — SMS, Call, Email, WhatsApp & 24+ Types',
    description: 'Create communication QR codes for SMS, phone calls, email, WhatsApp, Telegram, Zoom & 24+ types. Free, no sign-up, 100% browser-based. Scan to connect instantly.',
    keywords: [
      'communication QR code', 'SMS QR code', 'call QR code', 'email QR code',
      'WhatsApp QR code', 'Telegram QR code', 'Zoom QR code', 'vCard QR code',
      'contact QR code', 'meeting QR code', 'Calendly QR code',
      'communication QR generator', 'free communication QR code',
    ],
    seoParagraph: `Communication QR codes make it effortless for people to reach you. A single scan can open a pre-filled text message, dial a phone number, compose an email, or open a WhatsApp chat — no typing required. Create QR codes for SMS, phone calls, email, vCard contact cards, WhatsApp, Telegram, Zoom meeting links, Calendly booking pages, and 24+ communication types. These codes are perfect for business cards, storefronts, event badges, and customer service desks. Each QR code encodes the communication details directly, so the action triggers immediately on scan. Communication QR codes are static, meaning they never expire and have no per-scan fee. Generate free communication QR codes with QREndless — no sign-up, no watermarks, and your data stays private in your browser.`,
    features: ['24+ communication types', 'SMS, Call, Email, WhatsApp', 'vCard & contact sharing', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Business card contact QR', 'Customer support SMS QR', 'Sales team WhatsApp QR', 'Event speaker Zoom QR', 'Appointment Calendly QR', 'Storefront call QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 2. Social Media ──────────────────────────────────────────────────────────
  {
    slug: 'social-media',
    categoryId: 2,
    name: 'Social Media',
    title: 'Social Media QR Code Generator — Instagram, Facebook, YouTube & 22+ Types',
    description: 'Create social media QR codes for Instagram, Facebook, YouTube, LinkedIn, TikTok & 22+ platforms. Free, no sign-up, 100% browser-based. Scan to follow instantly.',
    keywords: [
      'social media QR code', 'Instagram QR code', 'Facebook QR code',
      'YouTube QR code', 'LinkedIn QR code', 'TikTok QR code',
      'QR code for social media', 'social media QR generator',
      'free social media QR code', 'follow QR code', 'profile QR code',
      'social link QR code', 'QR code for Instagram',
    ],
    seoParagraph: `Social media QR codes let your audience follow, like, and engage with your profiles in one scan. Place an Instagram QR code on your product packaging, a YouTube QR code on your presentation slides, or a LinkedIn QR code on your conference badge. Create QR codes for Instagram, Facebook, YouTube, LinkedIn, TikTok, and 22+ social media platforms. Each code links directly to your profile or specific post, removing the need for people to search your handle manually. Social media QR codes are static, never expire, and work without any recurring cost. They are ideal for print ads, event banners, business cards, and retail displays. Generate free social media QR codes with QREndless — no sign-up, no watermarks, and your data stays private in your browser.`,
    features: ['22+ social platforms', 'Instagram, Facebook, YouTube', 'LinkedIn & TikTok support', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Product packaging follow QR', 'Event banner social QR', 'Business card LinkedIn QR', 'Retail display Instagram QR', 'Presentation YouTube QR', 'Restaurant TikTok QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 3. Payment ───────────────────────────────────────────────────────────────
  {
    slug: 'payment',
    categoryId: 3,
    name: 'Payment',
    title: 'Payment QR Code Generator — UPI, PayPal, Bank Transfer & 24+ Types',
    description: 'Create payment QR codes for UPI, PayPal, Razorpay, bank transfers & 24+ payment types. Free, no sign-up, 100% browser-based. Scan to pay instantly.',
    keywords: [
      'payment QR code', 'UPI QR code', 'PayPal QR code', 'QR code payment',
      'scan to pay QR', 'payment QR generator', 'free payment QR code',
      'Razorpay QR code', 'bank transfer QR', 'QR code for payment',
      'payment QR code generator', 'create payment QR code',
      'QR code for restaurant payment', 'QR code for invoice payment',
    ],
    seoParagraph: `Payment QR codes let your customers pay you by scanning a single code with their phone. No typing account numbers, no copying payment links — just scan and confirm. Create payment QR codes for UPI IDs, PayPal me links, Razorpay checkout pages, bank transfer details, and 24+ other payment methods. Each QR code stores the payment information directly, so customers land on the right payment screen instantly. Payment QR codes work great for restaurant tables, invoice emails, product packaging, and checkout counters. They are static QR codes, meaning they never expire and have no per-scan fee. Generate free payment QR codes with QREndless — no sign-up, no watermarks, and your data stays private in your browser.`,
    features: ['24+ payment types', 'UPI, PayPal, Razorpay', 'No transaction fees', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Restaurant table payments', 'Invoice QR codes', 'Product packaging', 'Event ticket payments', 'Donation QR codes', 'Subscription payment links'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 4. Business & Marketing ─────────────────────────────────────────────────
  {
    slug: 'business-marketing',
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
    seoParagraph: `Business QR codes connect your physical presence to your digital presence. A Google Maps QR code on your storefront sends customers directly to your location pin. A Google Reviews QR code on your receipt drives five-star feedback. A menu QR code on your table lets diners browse without a printed menu. Create business QR codes for Google Maps locations, Google Review links, app store links, Shopify stores, digital menus, booking pages, and 28+ other business and marketing types. These QR codes are static, so they never expire and have no recurring cost. Place them on signage, receipts, packaging, business cards, and marketing materials. Generate free business QR codes with QREndless — no sign-up, no watermarks, and your data stays private in your browser.`,
    features: ['28+ business types', 'Google Maps & Reviews', 'Shopify & app links', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Storefront location QR', 'Receipt review QR', 'Restaurant menu QR', 'Appointment booking QR', 'App download QR', 'Shopify store QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 5. Networking & Identity ────────────────────────────────────────────────
  {
    slug: 'networking-identity',
    categoryId: 5,
    name: 'Networking & Identity',
    title: 'Networking QR Code Generator — vCard, Business Card, Link in Bio & 25+ Types',
    description: 'Create networking QR codes for vCard, business cards, employee badges, student IDs, Link in Bio & 25+ types. Free, no sign-up, 100% browser-based.',
    keywords: [
      'networking QR code', 'vCard QR code', 'business card QR code',
      'employee badge QR', 'student ID QR code', 'Link in Bio QR code',
      'Pet ID QR code', 'identity QR code', 'networking QR generator',
      'free networking QR code', 'digital business card QR',
      'QR code for networking', 'contact sharing QR code',
    ],
    seoParagraph: `Networking and identity QR codes replace physical cards and badges with a scannable digital alternative. Share your complete contact details through a vCard QR code, let event attendees exchange info with a business card QR, or provide quick identity verification with an employee badge QR. Create QR codes for vCard contacts, digital business cards, employee badges, student IDs, pet IDs, Link in Bio pages, and 25+ identity types. These codes are perfect for conferences, offices, schools, and co-working spaces. When someone scans your identity QR code, they get all your details instantly — no app download needed. Generate free networking QR codes with QREndless — no sign-up, no watermarks, and your data stays private in your browser.`,
    features: ['25+ identity types', 'vCard & business cards', 'Employee & student badges', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Conference badge QR', 'Digital business card QR', 'Employee ID verification', 'Student ID card QR', 'Pet ID tag QR', 'Link in Bio QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 6. Events & Venues ──────────────────────────────────────────────────────
  {
    slug: 'events-venues',
    categoryId: 6,
    name: 'Events & Venues',
    title: 'Events QR Code Generator — Calendar, Tickets, RSVP & 17+ Types',
    description: 'Create event QR codes for calendar invites, tickets, RSVP, venue maps, museum tours & 17+ types. Free, no sign-up, 100% browser-based. Scan to join or attend.',
    keywords: [
      'event QR code', 'ticket QR code', 'RSVP QR code',
      'calendar QR code', 'venue map QR code', 'museum QR code',
      'QR code for events', 'event ticket QR generator', 'free event QR code',
      'QR code for conference', 'QR code for museum', 'event QR code generator',
    ],
    seoParagraph: `Events and venues QR codes streamline everything from invitations to admission. A calendar QR code lets guests add your event to their schedule with one scan. A ticket QR code speeds up entry at the door. An RSVP QR code collects responses without paper forms. Create QR codes for calendar events, tickets, RSVP forms, venue maps, museum audio guides, and 17+ event types. These codes work seamlessly for conferences, weddings, concerts, trade shows, and museum exhibitions. They are static QR codes that never expire and have no per-scan cost. Print them on invitations, posters, wristbands, and venue signage. Generate free event QR codes with QREndless — no sign-up, no watermarks, and your data stays private in your browser.`,
    features: ['17+ event types', 'Calendar & ticket QR', 'RSVP & venue maps', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Conference ticket QR', 'Wedding RSVP QR', 'Concert entry QR', 'Museum tour QR', 'Venue map QR code', 'Event calendar QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 7. Education ─────────────────────────────────────────────────────────────
  {
    slug: 'education',
    categoryId: 7,
    name: 'Education',
    title: 'Education QR Code Generator — Courses, Assignments, Attendance & 25+ Types',
    description: 'Create education QR codes for courses, assignments, attendance, library, exams & 25+ types. Free, no sign-up, 100% browser-based. Scan to learn and teach.',
    keywords: [
      'education QR code', 'course QR code', 'assignment QR code',
      'attendance QR code', 'library QR code', 'exam QR code',
      'QR code for education', 'school QR code', 'QR code for students',
      'university QR code', 'education QR generator', 'free education QR code',
    ],
    seoParagraph: `Education QR codes transform classrooms and campuses into interactive learning environments. A course QR code on a syllabus handout links students to online resources. An attendance QR code on the whiteboard lets students check in with a scan. An assignment QR code on a worksheet opens the submission portal directly. Create QR codes for courses, assignments, attendance tracking, library catalogs, exam schedules, and 25+ education types. These codes are perfect for K-12 schools, universities, tutoring centers, and online learning platforms. They are static, never expire, and have no recurring cost. Print them on handouts, textbooks, classroom posters, and campus signage. Generate free education QR codes with QREndless — no sign-up, no watermarks, and your data stays private in your browser.`,
    features: ['25+ education types', 'Course & assignment QR', 'Attendance tracking QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Classroom attendance QR', 'Course resource QR', 'Assignment submission QR', 'Library catalog QR', 'Exam schedule QR', 'Campus map QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 8. Health & Emergency Info (was Healthcare & Wellness — renamed for AdSense safety) ───
  {
    slug: 'healthcare-wellness',
    categoryId: 8,
    name: 'Health & Emergency Info',
    title: 'Healthcare QR Code Generator — Appointments, Telemedicine, Fitness & 23+ Types',
    description: 'Create healthcare QR codes for appointments, telemedicine, fitness, mental health & 23+ types. Free, no sign-up, 100% browser-based. Scan to book or access care.',
    keywords: [
      'healthcare QR code', 'appointment QR code', 'telemedicine QR code',
      'fitness QR code', 'mental health QR code', 'organ donor QR code',
      'QR code for healthcare', 'hospital QR code', 'clinic QR code',
      'wellness QR code', 'health QR generator', 'free healthcare QR code',
    ],
    seoParagraph: `Healthcare and wellness QR codes simplify client engagement and care access. An appointment QR code in your waiting room lets visitors book their next visit with one scan. A telemedicine QR code on your website opens the virtual consultation link directly. A fitness QR code on gym equipment links to tutorial videos. Create QR codes for appointments, telemedicine, fitness programs, wellness resources, organ donor registration, and 23+ healthcare types. These codes are ideal for hospitals, clinics, gyms, pharmacies, and wellness centers. They are static, never expire, and work without internet after creation. Generate free healthcare QR codes with QREndless — no sign-up, no watermarks, and your data stays private in your browser.`,
    features: ['23+ healthcare types', 'Appointments & telemedicine', 'Fitness & mental health', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Clinic appointment QR', 'Telemedicine link QR', 'Gym workout QR', 'Pharmacy refill QR', 'Organ donor QR code', 'Mental health resource QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 9. Food & Restaurant QR ─────────────────────────────────────────────────
  {
    slug: 'food-restaurant',
    categoryId: 9,
    name: 'Food & Restaurant QR',
    title: 'Restaurant QR Code Generator — Menu, Ordering, Delivery & 162+ Types',
    description: 'Create restaurant QR codes for menus, ordering, delivery, kitchen, reviews, loyalty & 162+ types. Free, no sign-up, 100% browser-based. Scan to browse or order.',
    keywords: [
      'restaurant QR code', 'menu QR code', 'food ordering QR code',
      'delivery QR code', 'kitchen QR code', 'restaurant review QR',
      'loyalty QR code restaurant', 'cloud kitchen QR', 'franchise QR code',
      'food packaging QR code', 'QR code for restaurant', 'free restaurant QR code',
      'restaurant QR generator', 'menu QR code generator',
    ],
    seoParagraph: `Food and restaurant QR codes have transformed the dining industry. A menu QR code on the table lets guests browse your full menu without printed copies. An ordering QR code enables contactless ordering directly from the phone. A review QR code on the receipt drives Google and Yelp feedback. Create QR codes for digital menus, online ordering, delivery tracking, kitchen display, customer reviews, loyalty programs, marketing campaigns, staff management, cloud kitchens, franchise operations, food packaging, and 162+ restaurant types. These codes are essential for dine-in, takeout, and delivery operations. They are static, never expire, and have no per-scan fee. Create restaurant QR codes for free at QREndless — no account needed, instant generation, and every code is created locally in your browser.`,
    features: ['162+ restaurant types', 'Menu & ordering QR', 'Delivery & kitchen QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Table menu QR code', 'Contactless ordering QR', 'Delivery tracking QR', 'Review and feedback QR', 'Loyalty program QR', 'Food packaging QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 10. Smart Packaging & Product QR ────────────────────────────────────────
  {
    slug: 'smart-packaging',
    categoryId: 10,
    name: 'Smart Packaging & Product QR',
    title: 'Smart Packaging QR Code Generator — Product, Warranty, Authenticity & 106+ Types',
    description: 'Create smart packaging QR codes for product info, warranty, authenticity, GS1 & 106+ types. Free, no sign-up, 100% browser-based. Scan to verify or explore.',
    keywords: [
      'smart packaging QR code', 'product QR code', 'warranty QR code',
      'authenticity QR code', 'GS1 QR code', 'packaging QR code',
      'FMCG QR code', 'fashion QR code', 'cosmetics QR code',
      'product lifecycle QR', 'size guide QR code', 'QR code for packaging',
      'free packaging QR code',
    ],
    seoParagraph: `Smart packaging and product QR codes bridge the physical product with its digital identity. A warranty QR code inside the box lets customers register instantly. An authenticity QR code on the label verifies the product is genuine. A size guide QR code on the tag opens the fitting chart. Create QR codes for electronics, product lifecycle tracking, packaging, FMCG, fashion, cosmetics, warranty registration, authenticity verification, GS1 digital links, and 106+ packaging types. These codes help brands fight counterfeiting, reduce returns, and deliver richer product experiences. They are static, never expire, and cost nothing per scan. Create smart packaging QR codes for free at QREndless — no account needed, instant generation, and every code is created locally in your browser.`,
    features: ['106+ packaging types', 'Warranty & authenticity QR', 'GS1 digital link QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Product authenticity QR', 'Warranty registration QR', 'Size guide QR code', 'Product lifecycle QR', 'Cosmetics ingredient QR', 'Fashion care instructions QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 11. Public Services & Utilities (was Government & Public Services — renamed for AdSense safety) ───
  {
    slug: 'government',
    categoryId: 11,
    name: 'Public Services & Utilities',
    title: 'Government QR Code Generator — Forms, Transport, Emergency & 18+ Types',
    description: 'Create government QR codes for forms, transport, emergency, recycling & 18+ public service types. Free, no sign-up, 100% browser-based. Scan to access services.',
    keywords: [
      'government QR code', 'public service QR code', 'government form QR',
      'transport QR code', 'emergency QR code', 'recycling QR code',
      'community QR code', 'QR code for government', 'civic QR code',
      'municipal QR code', 'public service QR generator', 'free government QR code',
    ],
    seoParagraph: `Government and public services QR codes make civic services more accessible and efficient. A form QR code at the counter lets citizens fill applications on their phone. A transport QR code at the bus stop shows real-time schedules. An emergency QR code on public spaces provides quick access to helplines and first-aid instructions. Create QR codes for government forms, public transport, emergency contacts, recycling centers, community programs, and 18+ public service types. These codes are perfect for city halls, transit stations, parks, and government offices. They are static, never expire, and cost nothing per scan. Create government QR codes for free at QREndless — no account needed, instant generation, and every code is created locally in your browser.`,
    features: ['18+ public service types', 'Forms & transport QR', 'Emergency & recycling QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Government form QR', 'Bus schedule QR code', 'Emergency info QR code', 'Recycling center QR', 'Community program QR', 'City service directory QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 12. Real Estate QR ──────────────────────────────────────────────────────
  {
    slug: 'real-estate',
    categoryId: 12,
    name: 'Real Estate QR',
    title: 'Real Estate QR Code Generator — Property, Rental, Smart Home & 96+ Types',
    description: 'Create real estate QR codes for property listings, rentals, smart home, virtual tours & 96+ types. Free, no sign-up, 100% browser-based. Scan to explore properties.',
    keywords: [
      'real estate QR code', 'property QR code', 'rental QR code',
      'smart home QR code', 'building access QR', 'property management QR',
      'virtual tour QR code', 'floor plan QR code', 'QR code for real estate',
      'real estate QR generator', 'free real estate QR code',
      'property listing QR code', 'real estate marketing QR',
    ],
    seoParagraph: `Real estate QR codes revolutionize how properties are marketed and managed. A property QR code on the For Sale sign opens the full listing with photos and details. A virtual tour QR code in the brochure launches the 3D walkthrough. A building access QR code on the interkey panel grants entry to authorized residents. Create QR codes for property listings, rentals, smart home controls, building access, navigation, property management, marketing, documents, virtual tours, and 96+ real estate types. These codes are essential for agents, property managers, and developers. They are static, never expire, and have no per-scan cost. Create real estate QR codes for free at QREndless — no account needed, instant generation, and every code is created locally in your browser.`,
    features: ['96+ real estate types', 'Property & rental QR', 'Virtual tour & floor plan', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['For Sale sign QR code', 'Virtual tour QR code', 'Rental application QR', 'Building access QR', 'Floor plan QR code', 'Property document QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 13. Automotive QR ───────────────────────────────────────────────────────
  {
    slug: 'automotive',
    categoryId: 13,
    name: 'Automotive QR',
    title: 'Automotive QR Code Generator — Vehicle, EV Charging, Parking & 102+ Types',
    description: 'Create automotive QR codes for vehicle info, EV charging, parking, fleet, service & 102+ types. Free, no sign-up, 100% browser-based. Scan to drive smarter.',
    keywords: [
      'automotive QR code', 'vehicle QR code', 'EV charging QR code',
      'parking QR code', 'fleet QR code', 'car service QR code',
      'insurance QR code', 'logistics QR code', 'dealership QR code',
      'vehicle tracking QR', 'automotive QR generator', 'free automotive QR code',
    ],
    seoParagraph: `Automotive QR codes connect vehicles, drivers, and services through a simple scan. An EV charging QR code on the station starts the charging session. A parking QR code on the dash enables cashless payment. A vehicle QR code on the windshield links to service history and registration. Create QR codes for vehicle details, EV charging, parking, fleet management, service records, insurance, logistics, transport, dealership listings, and 102+ automotive types. These codes are valuable for car manufacturers, dealerships, fleet operators, and service centers. They are static, never expire, and cost nothing per scan. Create automotive QR codes for free at QREndless — no account needed, instant generation, and every code is created locally in your browser.`,
    features: ['102+ automotive types', 'EV charging & parking QR', 'Fleet & service QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['EV charging station QR', 'Parking payment QR code', 'Vehicle service QR code', 'Fleet management QR', 'Dealership listing QR', 'Car insurance QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 14. Policy & Compliance Info (was Legal & Compliance — renamed for AdSense safety) ───
  {
    slug: 'legal-compliance',
    categoryId: 14,
    name: 'Policy & Compliance Info',
    title: 'Legal QR Code Generator — Contracts, NDA, Compliance, Copyright & 22+ Types',
    description: 'Create legal QR codes for contracts, NDAs, compliance, copyright, GDPR & 22+ types. Free, no sign-up, 100% browser-based. Scan to review or sign documents.',
    keywords: [
      'legal QR code', 'contract QR code', 'NDA QR code',
      'compliance QR code', 'copyright QR code', 'GDPR QR code',
      'QR code for legal', 'legal document QR', 'compliance QR generator',
      'free legal QR code', 'QR code for contracts', 'legal QR code generator',
    ],
    seoParagraph: `Legal and compliance QR codes streamline document access and regulatory processes. A contract QR code on a proposal lets clients review and sign from their phone. An NDA QR code at the meeting table opens the agreement for instant review. A compliance QR code on the bulletin board links to the latest policy document. Create QR codes for contracts, NDAs, compliance documents, copyright registrations, GDPR policies, and 22+ legal types. These codes are useful for law firms, corporate legal teams, HR departments, and compliance officers. They are static, never expire, and have no per-scan fee. Create legal QR codes for free at QREndless — no account needed, instant generation, and every code is created locally in your browser.`,
    features: ['22+ legal types', 'Contracts & NDA QR', 'Compliance & GDPR QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Contract review QR code', 'NDA signing QR code', 'Compliance policy QR', 'GDPR consent QR code', 'Copyright registration QR', 'Legal document QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 15. Environment & Sustainability ─────────────────────────────────────────
  {
    slug: 'environment-sustainability',
    categoryId: 15,
    name: 'Environment & Sustainability',
    title: 'Sustainability QR Code Generator — Carbon, Recycling, EV, Solar & 24+ Types',
    description: 'Create sustainability QR codes for carbon tracking, recycling, EV charging, solar & 24+ types. Free, no sign-up, 100% browser-based. Scan to go green.',
    keywords: [
      'sustainability QR code', 'carbon QR code', 'recycling QR code',
      'EV charging QR code', 'solar QR code', 'environment QR code',
      'water dashboard QR', 'green QR code', 'eco QR code',
      'QR code for sustainability', 'sustainability QR generator',
      'free sustainability QR code',
    ],
    seoParagraph: `Environment and sustainability QR codes make green initiatives measurable and accessible. A recycling QR code on the bin tells residents what goes where. A carbon QR code on the product shows its footprint data. A solar QR code on the panel links to real-time energy generation stats. Create QR codes for carbon tracking, recycling guidance, EV charging stations, solar panel monitoring, water usage dashboards, and 24+ sustainability types. These codes help organizations demonstrate their environmental commitment and engage stakeholders in green practices. They are static, never expire, and cost nothing per scan. Create sustainability QR codes for free at QREndless — no account needed, instant generation, and every code is created locally in your browser.`,
    features: ['24+ sustainability types', 'Carbon & recycling QR', 'EV charging & solar QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Recycling bin QR code', 'Carbon footprint QR', 'EV charging info QR', 'Solar panel stats QR', 'Water usage QR code', 'Green initiative QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 16. Personal & Lifestyle ─────────────────────────────────────────────────
  {
    slug: 'personal-lifestyle',
    categoryId: 16,
    name: 'Personal & Lifestyle',
    title: 'Personal QR Code Generator — Portfolio, Resume, Blog, Finance & 17+ Types',
    description: 'Create personal QR codes for portfolios, resumes, blogs, gift registries, finance & 17+ types. Free, no sign-up, 100% browser-based. Scan to share your story.',
    keywords: [
      'personal QR code', 'portfolio QR code', 'resume QR code',
      'blog QR code', 'gift registry QR', 'finance tracker QR',
      'lifestyle QR code', 'QR code for personal use', 'personal QR generator',
      'free personal QR code', 'QR code for portfolio', 'personal brand QR code',
    ],
    seoParagraph: `Personal and lifestyle QR codes help you share your identity and interests effortlessly. A portfolio QR code on your business card opens your design work instantly. A resume QR code at the bottom of your CV links to the interactive version. A blog QR code on your social profiles drives traffic to your latest posts. Create QR codes for portfolios, resumes, blogs, gift registries, finance trackers, and 17+ personal types. These codes are perfect for freelancers, job seekers, content creators, and anyone building a personal brand. They are static, never expire, and have no recurring cost. Create personal QR codes for free at QREndless — no account needed, instant generation, and every code is created locally in your browser.`,
    features: ['17+ personal types', 'Portfolio & resume QR', 'Blog & finance QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Portfolio showcase QR', 'Interactive resume QR', 'Blog promotion QR code', 'Gift registry QR code', 'Finance tracker QR', 'Personal brand QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 17. Creative & Design QR ────────────────────────────────────────────────
  {
    slug: 'creative-design',
    categoryId: 17,
    name: 'Creative & Design QR',
    title: 'Creative QR Code Generator — Design Portfolio, Showcase, Assets & 69+ Types',
    description: 'Create creative QR codes for design portfolios, showcases, client workflow, assets & 69+ types. Free, no sign-up, 100% browser-based. Scan to view creative work.',
    keywords: [
      'creative QR code', 'design QR code', 'portfolio QR code',
      'showcase QR code', 'client workflow QR', 'design assets QR',
      'creative marketing QR', 'AI creative QR code', 'design QR generator',
      'free creative QR code', 'QR code for designers',
      'creative portfolio QR code',
    ],
    seoParagraph: `Creative and design QR codes help artists, designers, and agencies showcase their work and streamline client interactions. A portfolio QR code on your print piece opens your digital gallery. A client workflow QR code on the project brief links to the feedback form. A design assets QR code on the mood board shares files for instant download. Create QR codes for design platforms, portfolios, showcases, client workflows, design files, assets, creative marketing, AI creative tools, and 69+ creative types. These codes are perfect for agencies, freelancers, and studios. They are static, never expire, and cost nothing per scan. Make free creative QR codes with QREndless — codes never expire, no recurring cost, and everything runs locally in your browser.`,
    features: ['69+ creative types', 'Portfolio & showcase QR', 'Client workflow & assets QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Design portfolio QR code', 'Client feedback QR code', 'Mood board sharing QR', 'Creative assets QR code', 'Showcase presentation QR', 'AI creative tool QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 18. Access & Verification QR (was Security & Verification — renamed for AdSense safety) ───
  {
    slug: 'security-verification',
    categoryId: 18,
    name: 'Access & Verification QR',
    title: 'Security QR Code Generator — 2FA, Digital Signature, Authenticity & 22+ Types',
    description: 'Create security QR codes for 2FA, digital signatures, authenticity, access control & 22+ types. Free, no sign-up, 100% browser-based. Scan to verify access.',
    keywords: [
      'security QR code', '2FA QR code', 'digital signature QR',
      'authenticity verification QR', 'access control QR', 'visitor QR code',
      'QR code for security', 'verification QR code', 'security QR generator',
      'free security QR code', 'QR code for 2FA', 'access QR code',
    ],
    seoParagraph: `Security and verification QR codes provide trusted, scannable verification for identities, documents, and access points. A 2FA QR code enables two-factor authentication setup in one scan. A digital signature QR code on a document confirms its authenticity. A visitor check-in QR code at reception logs guests securely. Create QR codes for two-factor authentication, digital signatures, product authenticity, access control, visitor management, and 22+ security types. These codes are essential for IT departments, office buildings, events, and supply chain verification. They are static, never expire, and have no per-scan fee. Make free security QR codes with QREndless — codes never expire, no recurring cost, and everything runs locally in your browser.`,
    features: ['22+ security types', '2FA & digital signature QR', 'Access control & visitor QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['2FA setup QR code', 'Document signature QR', 'Visitor check-in QR code', 'Access control QR code', 'Product authenticity QR', 'Identity verification QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 19. Gaming & Esports QR ─────────────────────────────────────────────────
  {
    slug: 'gaming-esports',
    categoryId: 19,
    name: 'Gaming & Esports QR',
    title: 'Gaming QR Code Generator — Esports, Tournaments, Streaming & 77+ Types',
    description: 'Create gaming QR codes for esports, tournaments, game downloads, streaming & 77+ types. Free, no sign-up, 100% browser-based. Scan to play or join.',
    keywords: [
      'gaming QR code', 'esports QR code', 'tournament QR code',
      'game download QR code', 'streaming QR code', 'gamer identity QR',
      'QR code for gaming', 'gaming platform QR', 'esports QR generator',
      'free gaming QR code', 'QR code for tournaments', 'gaming community QR',
    ],
    seoParagraph: `Gaming and esports QR codes connect players, fans, and organizers through a simple scan. A game download QR code on the poster installs the game instantly. A tournament QR code at the event registers players on the spot. A streaming QR code on the channel art opens the live broadcast. Create QR codes for gaming platforms, gamer identities, esports teams, tournaments, game downloads, streaming channels, creator economy links, communities, marketing, analytics, and 77+ gaming types. These codes are perfect for game studios, esports organizers, streamers, and gaming conventions. They are static, never expire, and cost nothing per scan. Make free gaming QR codes with QREndless — codes never expire, no recurring cost, and everything runs locally in your browser.`,
    features: ['77+ gaming types', 'Esports & tournament QR', 'Streaming & download QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Game download QR code', 'Tournament registration QR', 'Esports team QR code', 'Streamer channel QR code', 'Gaming community QR', 'Game launch marketing QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 20. Travel & Tourism ────────────────────────────────────────────────────
  {
    slug: 'travel-tourism',
    categoryId: 20,
    name: 'Travel & Tourism',
    title: 'Travel QR Code Generator — Boarding Pass, Hotel, Audio Guide & 22+ Types',
    description: 'Create travel QR codes for boarding passes, hotels, audio guides, walking tours & 22+ types. Free, no sign-up, 100% browser-based. Scan to explore the world.',
    keywords: [
      'travel QR code', 'boarding pass QR code', 'hotel QR code',
      'audio guide QR code', 'walking tour QR', 'visa QR code',
      'train ticket QR code', 'tourism QR code', 'QR code for travel',
      'travel QR generator', 'free travel QR code', 'QR code for tourism',
    ],
    seoParagraph: `Travel and tourism QR codes enhance every step of the journey. A boarding pass QR code on your phone replaces the paper ticket. A hotel QR code in the room opens the concierge services menu. An audio guide QR code at the landmark starts the narrated tour on your phone. Create QR codes for boarding passes, hotel check-ins, audio guides, walking tours, visa applications, train tickets, and 22+ travel types. These codes are essential for airlines, hotels, tour operators, museums, and tourism boards. They are static, never expire, and work without internet after creation. Make free travel QR codes with QREndless — codes never expire, no recurring cost, and everything runs locally in your browser.`,
    features: ['22+ travel types', 'Boarding pass & hotel QR', 'Audio guide & tour QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Boarding pass QR code', 'Hotel concierge QR code', 'Audio guide tour QR', 'Walking tour map QR', 'Visa application QR', 'Train ticket QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 21. E-Commerce ──────────────────────────────────────────────────────────
  {
    slug: 'ecommerce',
    categoryId: 21,
    name: 'E-Commerce',
    title: 'E-Commerce QR Code Generator — Amazon, Shopify, Checkout & 41+ Types',
    description: 'Create e-commerce QR codes for Amazon, Shopify, checkout, coupons, flash sales & 41+ types. Free, no sign-up, 100% browser-based. Scan to shop instantly.',
    keywords: [
      'e-commerce QR code', 'Amazon QR code', 'Shopify QR code',
      'checkout QR code', 'coupon QR code', 'flash sale QR code',
      'product QR code', 'store QR code', 'affiliate QR code',
      'e-commerce QR generator', 'free e-commerce QR code',
      'QR code for online store', 'discount QR code',
    ],
    seoParagraph: `E-commerce QR codes bridge offline touchpoints with online shopping experiences. A product QR code on the shelf sends shoppers to the detailed listing. A coupon QR code on the flyer applies the discount at checkout. A flash sale QR code on the banner creates urgency and drives instant purchases. Create QR codes for Amazon, Shopify, WooCommerce, Etsy, eBay, product pages, checkout, carts, affiliate links, stores, flash sales, coupons, catalogs, invoices, shipping, and 41+ e-commerce types. These codes are essential for omnichannel retailers and online sellers. They are static, never expire, and have no per-scan fee. Make free e-commerce QR codes with QREndless — codes never expire, no recurring cost, and everything runs locally in your browser.`,
    features: ['41+ e-commerce types', 'Amazon & Shopify QR', 'Coupons & checkout QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Product listing QR code', 'Coupon and discount QR', 'Flash sale QR code', 'Affiliate link QR code', 'Store checkout QR code', 'Shipping tracking QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 22. Calendar & Scheduling ───────────────────────────────────────────────
  {
    slug: 'calendar-scheduling',
    categoryId: 22,
    name: 'Calendar & Scheduling',
    title: 'Calendar QR Code Generator — Apple Calendar, Booking, Countdown & 18+ Types',
    description: 'Create calendar QR codes for Apple Calendar, meeting scheduling, booking, countdowns & 18+ types. Free, no sign-up, 100% browser-based. Scan to book time.',
    keywords: [
      'calendar QR code', 'scheduling QR code', 'booking QR code',
      'meeting scheduler QR', 'countdown QR code', 'shift roster QR',
      'Apple Calendar QR', 'QR code for scheduling', 'calendar QR generator',
      'free calendar QR code', 'appointment QR code', 'time booking QR code',
    ],
    seoParagraph: `Calendar and scheduling QR codes eliminate the back-and-forth of finding a meeting time. A meeting scheduler QR code on your email signature opens your availability. A booking QR code on your storefront lets customers pick a time slot. A countdown QR code on the poster shows the days remaining to the event. Create QR codes for Apple Calendar events, meeting schedulers, booking pages, shift rosters, countdown timers, and 18+ scheduling types. These codes are perfect for consultants, salons, clinics, and teams managing shared calendars. They are static, never expire, and have no recurring cost. Make free calendar QR codes with QREndless — codes never expire, no recurring cost, and everything runs locally in your browser.`,
    features: ['18+ scheduling types', 'Calendar & booking QR', 'Meeting & countdown QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Meeting scheduler QR code', 'Appointment booking QR', 'Event countdown QR code', 'Shift roster QR code', 'Class schedule QR code', 'Follow-up reminder QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 23. Office & Productivity ───────────────────────────────────────────────
  {
    slug: 'office-productivity',
    categoryId: 23,
    name: 'Office & Productivity',
    title: 'Office QR Code Generator — Google Sheets, Excel, Notion, Figma & 25+ Types',
    description: 'Create office QR codes for Google Sheets, Excel, Forms, Notion, Trello, Figma & 25+ types. Free, no sign-up, 100% browser-based. Scan to open and collaborate.',
    keywords: [
      'office QR code', 'Google Sheets QR code', 'Excel QR code',
      'Notion QR code', 'Trello QR code', 'Figma QR code',
      'productivity QR code', 'QR code for office', 'office QR generator',
      'free office QR code', 'collaboration QR code', 'workspace QR code',
    ],
    seoParagraph: `Office and productivity QR codes give your team instant access to shared documents and tools. A Google Sheets QR code on the whiteboard opens the tracker everyone needs. A Notion QR code on the desk links to the project wiki. A Figma QR code on the monitor shares the design file for review. Create QR codes for Google Sheets, Excel, Forms, Docs, Slides, Notion, Trello, Figma, and 25+ office productivity types. These codes are perfect for team spaces, meeting rooms, co-working desks, and office signage. They are static, never expire, and work without recurring fees. Make free office QR codes with QREndless — codes never expire, no recurring cost, and everything runs locally in your browser.`,
    features: ['25+ office types', 'Google Sheets & Excel QR', 'Notion & Figma QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Shared spreadsheet QR code', 'Project wiki QR code', 'Design review Figma QR', 'Team Trello board QR', 'Meeting notes QR code', 'Office form QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 24. Brand & Logo ────────────────────────────────────────────────────────
  {
    slug: 'brand-logo',
    categoryId: 24,
    name: 'Brand & Logo',
    title: 'Brand QR Code Generator — Brand Guidelines, Logo, Style Guide & 25+ Types',
    description: 'Create brand QR codes for brand guidelines, logo downloads, style guides, color palettes & 25+ types. Free, no sign-up, 100% browser-based. Scan to access brand.',
    keywords: [
      'brand QR code', 'logo QR code', 'brand guidelines QR',
      'style guide QR code', 'color palette QR', 'typography QR code',
      'QR code for brand', 'brand asset QR code', 'brand QR generator',
      'free brand QR code', 'logo download QR', 'brand identity QR code',
    ],
    seoParagraph: `Brand and logo QR codes make brand assets accessible to everyone who needs them. A brand guidelines QR code in the press kit opens the full brand book. A logo download QR code on the vendor email shares all file formats. A style guide QR code on the office wall keeps the team aligned on colors and fonts. Create QR codes for brand guidelines, logo downloads, style guides, color palettes, typography specs, and 25+ brand types. These codes are essential for marketing teams, agencies, partners, and vendors who need consistent brand usage. They are static, never expire, and cost nothing per scan. Make free brand QR codes with QREndless — codes never expire, no recurring cost, and everything runs locally in your browser.`,
    features: ['25+ brand types', 'Guidelines & logo QR', 'Style guide & color QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Brand guidelines QR code', 'Logo download QR code', 'Style guide QR code', 'Color palette QR code', 'Typography spec QR code', 'Press kit QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 25. Music & Audio ───────────────────────────────────────────────────────
  {
    slug: 'music-audio',
    categoryId: 25,
    name: 'Music & Audio',
    title: 'Music QR Code Generator — YouTube Music, Spotify, Lyrics & 17+ Types',
    description: 'Create music QR codes for YouTube Music, Amazon Music, Bandcamp, lyrics, audiobooks & 17+ types. Free, no sign-up, 100% browser-based. Scan to listen now.',
    keywords: [
      'music QR code', 'YouTube Music QR code', 'Amazon Music QR code',
      'Bandcamp QR code', 'lyrics QR code', 'audiobook QR code',
      'sheet music QR code', 'QR code for music', 'music QR generator',
      'free music QR code', 'Spotify QR code', 'playlist QR code',
    ],
    seoParagraph: `Music and audio QR codes let listeners discover and play your content with one scan. A YouTube Music QR code on the concert poster opens the artist channel. A lyrics QR code in the CD booklet shows the full lyrics. An audiobook QR code on the book cover launches the audio edition. Create QR codes for YouTube Music, Amazon Music, Bandcamp, sheet music, lyrics, audiobooks, and 17+ audio types. These codes are perfect for musicians, podcasters, audiobook publishers, and live event promoters. They are static, never expire, and have no per-scan fee. Print them on posters, album covers, event flyers, and merchandise. Build music QR codes free with QREndless — three clicks, no sign-up, and your information never leaves your device.`,
    features: ['17+ audio types', 'YouTube Music & Amazon Music QR', 'Lyrics & audiobook QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Concert playlist QR code', 'Album launch QR code', 'Lyrics sheet QR code', 'Audiobook sample QR', 'Podcast promo QR code', 'Sheet music QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 26. PDF & Documents ─────────────────────────────────────────────────────
  {
    slug: 'pdf-documents',
    categoryId: 26,
    name: 'PDF & Documents',
    title: 'PDF QR Code Generator — Brochure, Whitepaper, Invoice & 25+ Types',
    description: 'Create PDF QR codes for brochures, whitepapers, invoices, catalogs, manuals & 25+ types. Free, no sign-up, 100% browser-based. Scan to download documents.',
    keywords: [
      'PDF QR code', 'brochure QR code', 'whitepaper QR code',
      'invoice QR code', 'catalog QR code', 'manual QR code',
      'price list QR code', 'document QR code', 'QR code for PDF',
      'PDF QR generator', 'free PDF QR code', 'QR code for documents',
    ],
    seoParagraph: `PDF and document QR codes give instant access to downloadable files from any printed or digital surface. A brochure QR code on the trade show banner opens the product catalog. A whitepaper QR code in the email signature links to the research report. An invoice QR code on the bill opens the detailed PDF. Create QR codes for PDF brochures, whitepapers, invoices, catalogs, manuals, price lists, and 25+ document types. These codes are essential for sales teams, accountants, publishers, and educators who need to distribute documents efficiently. They are static, never expire, and cost nothing per scan. Build PDF QR codes free with QREndless — three clicks, no sign-up, and your information never leaves your device.`,
    features: ['25+ document types', 'Brochure & whitepaper QR', 'Invoice & catalog QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Product brochure QR code', 'Research whitepaper QR', 'Invoice download QR code', 'Product catalog QR code', 'User manual QR code', 'Price list QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 27. Resume & Career ─────────────────────────────────────────────────────
  {
    slug: 'resume-career',
    categoryId: 27,
    name: 'Resume & Career',
    title: 'Resume QR Code Generator — Interactive Resume, Video Resume & 17+ Types',
    description: 'Create resume QR codes for interactive resumes, video resumes, cover letters, skills & 17+ types. Free, no sign-up, 100% browser-based. Scan to stand out.',
    keywords: [
      'resume QR code', 'interactive resume QR', 'video resume QR code',
      'cover letter QR code', 'skills QR code', 'certifications QR code',
      'career QR code', 'QR code for resume', 'resume QR generator',
      'free resume QR code', 'job application QR code', 'portfolio resume QR',
    ],
    seoParagraph: `Resume and career QR codes help job seekers stand out in a competitive market. An interactive resume QR code on your CV opens the web version with projects and animations. A video resume QR code lets hiring managers watch your pitch instantly. A certifications QR code links to verified credential pages. Create QR codes for interactive resumes, video resumes, cover letters, skills showcases, certifications, and 17+ career types. These codes are perfect for networking events, career fairs, LinkedIn profiles, and printed resumes. They are static, never expire, and have no recurring cost. Build resume QR codes free with QREndless — three clicks, no sign-up, and your information never leaves your device.`,
    features: ['17+ career types', 'Interactive & video resume QR', 'Cover letter & skills QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Interactive resume QR code', 'Video resume QR code', 'Career fair badge QR', 'LinkedIn profile QR code', 'Certification link QR', 'Job application QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 28. AI & Automation QR ──────────────────────────────────────────────────
  {
    slug: 'ai-automation',
    categoryId: 28,
    name: 'AI & Automation QR',
    title: 'AI QR Code Generator — ChatGPT, Gemini, Claude, Midjourney & 31+ Types',
    description: 'Create AI QR codes for ChatGPT, Gemini, Claude, Midjourney, AI agents, prompt libraries & 31+ types. Free, no sign-up, 100% browser-based. Scan to launch AI.',
    keywords: [
      'AI QR code', 'ChatGPT QR code', 'Gemini QR code',
      'Claude QR code', 'Midjourney QR code', 'AI agents QR code',
      'prompt library QR', 'automation QR code', 'QR code for AI',
      'AI QR generator', 'free AI QR code', 'AI tools QR code',
      'automation workflow QR',
    ],
    seoParagraph: `AI and automation QR codes provide quick access to leading AI tools and workflows. A ChatGPT QR code on the team wiki opens the shared conversation. A Midjourney QR code on the inspiration board links to the prompt gallery. An AI agents QR code on the dashboard launches the automation workflow. Create QR codes for ChatGPT, Gemini, Claude, Perplexity, Copilot, Midjourney, Runway, Suno, ElevenLabs, Notion AI, AI agents, prompt libraries, automation workflows, and 31+ AI types. These codes are perfect for AI teams, content creators, and workflow automation. They are static, never expire, and cost nothing per scan. Build AI QR codes free with QREndless — three clicks, no sign-up, and your information never leaves your device.`,
    features: ['31+ AI types', 'ChatGPT & Gemini QR', 'Midjourney & AI agents QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['ChatGPT conversation QR', 'Midjourney prompt QR code', 'AI agent launch QR code', 'Prompt library QR code', 'Automation workflow QR', 'AI tool directory QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 29. Marketing & Analytics QR ────────────────────────────────────────────
  {
    slug: 'marketing-analytics',
    categoryId: 29,
    name: 'Marketing & Analytics QR',
    title: 'Marketing QR Code Generator — Campaigns, Analytics, Dynamic QR & 86+ Types',
    description: 'Create marketing QR codes for campaigns, analytics, dynamic QR, lead capture, UTM tracking & 86+ types. Free, no sign-up, 100% browser-based. Scan to measure ROI.',
    keywords: [
      'marketing QR code', 'campaign QR code', 'analytics QR code',
      'dynamic QR code', 'lead capture QR', 'UTM QR code',
      'conversion QR code', 'A/B testing QR', 'QR code for marketing',
      'marketing QR generator', 'free marketing QR code',
      'tracking QR code', 'marketing analytics QR',
    ],
    seoParagraph: `Marketing and analytics QR codes turn every print ad, flyer, and billboard into a measurable channel. A UTM QR code on the magazine ad tracks the exact source in Google Analytics. A lead capture QR code on the tradeshow banner collects contact info from interested prospects. A dynamic QR code lets you update the destination URL without reprinting the code. Create QR codes for campaigns, analytics, SEO, dynamic QR, lead capture, UTM tracking, conversion pages, AI marketing, automation, A/B testing, and 86+ marketing types. These codes are essential for performance marketers and growth teams. They are static by default, never expire, and cost nothing per scan. Build marketing QR codes free with QREndless — three clicks, no sign-up, and your information never leaves your device.`,
    features: ['86+ marketing types', 'Campaign & analytics QR', 'Dynamic QR & lead capture', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Magazine ad tracking QR', 'Tradeshow lead capture QR', 'UTM campaign QR code', 'A/B test landing QR', 'Dynamic QR for promotions', 'Conversion tracking QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 30. Website & Landing Pages ─────────────────────────────────────────────
  {
    slug: 'website-landing-pages',
    categoryId: 30,
    name: 'Website & Landing Pages',
    title: 'Website QR Code Generator — Homepage, Pricing, SaaS & 21+ Types',
    description: 'Create website QR codes for homepages, landing pages, pricing, SaaS dashboards, blogs & 21+ types. Free, no sign-up, 100% browser-based. Scan to visit instantly.',
    keywords: [
      'website QR code', 'landing page QR code', 'homepage QR code',
      'pricing page QR code', 'SaaS QR code', 'blog QR code',
      'FAQ QR code', 'thank you page QR', 'QR code for website',
      'website QR generator', 'free website QR code',
      'QR code for landing page', 'web page QR code',
    ],
    seoParagraph: `Website and landing page QR codes drive offline audiences to your online presence. A homepage QR code on your business card sends prospects directly to your site. A pricing page QR code on the proposal links to the latest rates. A SaaS dashboard QR code on the welcome email opens the onboarding flow. Create QR codes for homepages, coming soon pages, pricing, SaaS dashboards, blogs, FAQs, thank you pages, and 21+ website types. These codes are perfect for startups, SaaS companies, and anyone running online campaigns. They are static, never expire, and have no per-scan fee. Build website QR codes free with QREndless — three clicks, no sign-up, and your information never leaves your device.`,
    features: ['21+ website types', 'Homepage & landing page QR', 'Pricing & SaaS QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Business card website QR', 'Pricing page QR code', 'SaaS onboarding QR code', 'Blog promotion QR code', 'FAQ page QR code', 'Coming soon page QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 31. Creator & Content Economy ───────────────────────────────────────────
  {
    slug: 'creator-content',
    categoryId: 31,
    name: 'Creator & Content Economy',
    title: 'Creator QR Code Generator — YouTube, Patreon, Ko-fi, Merch & 22+ Types',
    description: 'Create creator QR codes for YouTube, TikTok, Patreon, Ko-fi, merch, fan community & 22+ types. Free, no sign-up, 100% browser-based. Scan to support creators.',
    keywords: [
      'creator QR code', 'Patreon QR code', 'Ko-fi QR code',
      'YouTube creator QR', 'TikTok creator QR', 'merch QR code',
      'fan community QR', 'content QR code', 'QR code for creators',
      'creator QR generator', 'free creator QR code',
      'Buy Me a Coffee QR code',
    ],
    seoParagraph: `Creator and content economy QR codes help independent creators monetize and grow their audience. A Patreon QR code on the video description drives membership sign-ups. A Ko-fi QR code on the stream overlay collects tips instantly. A merch QR code on the Instagram story links to the store. Create QR codes for YouTube channels, TikTok profiles, Reels, Patreon, Ko-fi, Buy Me a Coffee, merch stores, fan communities, and 22+ creator types. These codes are perfect for streamers, podcasters, artists, and influencers. They are static, never expire, and cost nothing per scan. Print them on merchandise, overlays, and promotional materials. Build creator QR codes free with QREndless — three clicks, no sign-up, and your information never leaves your device.`,
    features: ['22+ creator types', 'Patreon & Ko-fi QR', 'Merch & fan community QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Patreon membership QR code', 'Ko-fi tip jar QR code', 'Merch store QR code', 'YouTube subscribe QR', 'Fan community QR code', 'Stream overlay QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 32. Finance Tools & Calculators (was Finance & Investment — renamed for AdSense safety) ───
  {
    slug: 'finance-investment',
    categoryId: 32,
    name: 'Finance Tools & Calculators',
    title: 'Finance QR Code Generator — EMI, FD, RD Calculators & 18+ Types',
    description: 'Create finance QR codes for EMI calculator, FD calculator, RD calculator, savings tools & 18+ types. Free, no sign-up, 100% browser-based. Scan to access financial calculators.',
    keywords: [
      'finance QR code', 'EMI calculator QR code', 'FD calculator QR',
      'RD calculator QR', 'savings calculator QR', 'loan calculator QR',
      'finance tool QR code', 'QR code for finance',
      'finance QR generator', 'free finance QR code',
      'calculator QR code', 'budgeting QR code',
    ],
    seoParagraph: `Finance tools and calculator QR codes give users instant access to helpful financial calculators and resources. An EMI calculator QR code on a loan brochure helps customers estimate payments. A savings calculator QR code on a bank flyer helps users plan savings goals. A fixed deposit calculator QR code helps compare FD rates. Create QR codes for EMI calculators, FD calculators, RD calculators, savings calculators, loan calculators, budgeting tools, and 18+ finance calculator types. These codes are ideal for banks, financial educators, fintech companies, and personal finance blogs. They are static, never expire, and have no per-scan fee. Build finance calculator QR codes free with QREndless — no sign-up, no watermarks, and your data never leaves your device.`,
    features: ['18+ finance calculator types', 'EMI & loan calculator QR', 'FD & RD calculator QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['EMI calculator QR code', 'Savings goal QR code', 'FD rate calculator QR', 'Loan calculator QR code', 'Budgeting tool QR code', 'RD calculator QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 33. URL & Website ───────────────────────────────────────────────────────
  {
    slug: 'url-website',
    categoryId: 33,
    name: 'URL & Website',
    title: 'URL QR Code Generator — Dynamic URL, Deep Link, UTM & 20+ Types',
    description: 'Create URL QR codes for any link, dynamic URLs, deep links, geo redirects, UTM campaigns & 20+ types. Free, no sign-up, 100% browser-based. Scan to navigate.',
    keywords: [
      'URL QR code', 'dynamic URL QR code', 'deep link QR code',
      'geo redirect QR code', 'UTM QR code', 'campaign QR code',
      'CTA QR code', 'retargeting QR code', 'conversion QR code',
      'URL QR generator', 'free URL QR code', 'QR code for URL',
      'website link QR code',
    ],
    seoParagraph: `URL and website QR codes are the most versatile type — they turn any link into a scannable gateway. A dynamic URL QR code lets you change the destination without reprinting. A deep link QR code opens a specific screen inside an app. A geo redirect QR code sends users to different pages based on their location. Create QR codes for static URLs, dynamic URLs, deep links, geo redirects, UTM-tagged links, campaign URLs, CTA pages, retargeting pixels, conversion pages, and 20+ URL types. These codes are the foundation of any QR strategy. They never expire and have no per-scan fee. Generate unlimited free URL QR codes at QREndless — no caps, no watermarks, and fully browser-based for complete privacy.`,
    features: ['20+ URL types', 'Dynamic URL & deep link QR', 'UTM & geo redirect QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Dynamic URL QR code', 'App deep link QR code', 'UTM campaign QR code', 'Geo redirect QR code', 'Retargeting pixel QR', 'Conversion tracking QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 34. Cloud Kitchen & Delivery QR ─────────────────────────────────────────
  {
    slug: 'cloud-kitchen-delivery',
    categoryId: 34,
    name: 'Cloud Kitchen & Delivery QR',
    title: 'Cloud Kitchen QR Code Generator — Ordering, Delivery, Analytics & 30+ Types',
    description: 'Create cloud kitchen QR codes for ordering, delivery platforms, operations, analytics & 30+ types. Free, no sign-up, 100% browser-based. Scan to order food.',
    keywords: [
      'cloud kitchen QR code', 'delivery QR code', 'smart ordering QR',
      'delivery platform QR', 'kitchen operations QR', 'food delivery QR code',
      'QR code for cloud kitchen', 'cloud kitchen QR generator',
      'free cloud kitchen QR code', 'delivery workflow QR',
      'QR code for food delivery', 'ghost kitchen QR code',
    ],
    seoParagraph: `Cloud kitchen and delivery QR codes are purpose-built for delivery-only food businesses. A smart ordering QR code on the flyer lets customers place orders without a phone call. A delivery platform QR code on the packaging links to the reorder page. An analytics QR code on the receipt tracks customer satisfaction. Create QR codes for cloud kitchen operations, delivery platforms, kitchen management, marketing campaigns, analytics, smart ordering, delivery workflows, and 30+ cloud kitchen types. These codes are essential for ghost kitchens, virtual restaurants, and food delivery startups. They are static, never expire, and have no per-scan fee. Generate unlimited free cloud kitchen QR codes at QREndless — no caps, no watermarks, and fully browser-based for complete privacy.`,
    features: ['30+ cloud kitchen types', 'Smart ordering & delivery QR', 'Operations & analytics QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Smart ordering QR code', 'Delivery platform QR code', 'Reorder from packaging QR', 'Kitchen operations QR', 'Customer analytics QR code', 'Delivery workflow QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 35. Google Services QR ─────────────────────────────────────────────────
  {
    slug: 'google-services',
    categoryId: 35,
    name: 'Google Services QR',
    title: 'Google QR Code Generator — Gmail, Drive, Docs, Meet, Maps & 21+ Types',
    description: 'Create Google QR codes for Gmail, Drive, Docs, Sheets, Meet, Maps, Classroom & 21+ types. Free, no sign-up, 100% browser-based. Scan to open Google apps.',
    keywords: [
      'Google QR code', 'Gmail QR code', 'Google Drive QR code',
      'Google Docs QR code', 'Google Meet QR code', 'Google Maps QR code',
      'Google Classroom QR', 'Google Forms QR code', 'QR code for Google',
      'Google QR generator', 'free Google QR code',
      'Google Business Profile QR', 'Google services QR code',
    ],
    seoParagraph: `Google services QR codes give instant access to any Google service or shared resource. A Google Drive QR code on the handout opens the shared folder. A Google Meet QR code on the conference room door joins the video call. A Google Maps QR code on the invitation opens the location pin. Create QR codes for Gmail, Drive, Docs, Sheets, Slides, Meet, Calendar, Maps, Forms, Classroom, Photos, Reviews, Business Profile, Play, YouTube, Gemini, and 21+ Google types. These codes are perfect for schools, offices, and teams using Google Workspace. They are static, never expire, and cost nothing per scan. Generate unlimited free Google QR codes at QREndless — no caps, no watermarks, and fully browser-based for complete privacy.`,
    features: ['21+ Google types', 'Gmail & Drive QR', 'Meet & Maps QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Shared Drive folder QR', 'Google Meet room QR code', 'Google Maps location QR', 'Google Classroom QR code', 'Google Form survey QR', 'Business Profile review QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 36. Microsoft Services QR ──────────────────────────────────────────────
  {
    slug: 'microsoft-services',
    categoryId: 36,
    name: 'Microsoft Services QR',
    title: 'Microsoft QR Code Generator — Outlook, Teams, OneDrive, Excel & 22+ Types',
    description: 'Create Microsoft QR codes for Outlook, Teams, OneDrive, Excel, Word, Azure & 22+ types. Free, no sign-up, 100% browser-based. Scan to open Microsoft apps.',
    keywords: [
      'Microsoft QR code', 'Outlook QR code', 'Teams QR code',
      'OneDrive QR code', 'Excel QR code', 'Word QR code',
      'PowerPoint QR code', 'Azure QR code', 'QR code for Microsoft',
      'Microsoft QR generator', 'free Microsoft QR code',
      'Microsoft Forms QR code', 'Xbox QR code',
    ],
    seoParagraph: `Microsoft services QR codes provide quick access to Microsoft 365 services and Azure resources. A Teams QR code on the meeting room display joins the virtual meeting. A OneDrive QR code on the handout opens the shared document. An Excel QR code on the whiteboard links to the team tracker. Create QR codes for Outlook, Teams, OneDrive, Excel, Word, PowerPoint, Forms, Azure, Xbox, and 22+ Microsoft types. These codes are perfect for enterprises, schools, and teams using Microsoft 365. They are static, never expire, and have no per-scan fee. Print them on office signage, handouts, and presentation slides. Generate unlimited free Microsoft QR codes at QREndless — no caps, no watermarks, and fully browser-based for complete privacy.`,
    features: ['22+ Microsoft types', 'Outlook & Teams QR', 'OneDrive & Excel QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Teams meeting QR code', 'OneDrive share QR code', 'Excel tracker QR code', 'PowerPoint deck QR code', 'Azure portal QR code', 'Microsoft Form QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 37. Apple Services QR ──────────────────────────────────────────────────
  {
    slug: 'apple-services',
    categoryId: 37,
    name: 'Apple Services QR',
    title: 'Apple QR Code Generator — Apple Maps, FaceTime, App Store & 20+ Types',
    description: 'Create Apple QR codes for Apple Maps, FaceTime, Apple Music, App Store, Wallet & 20+ types. Free, no sign-up, 100% browser-based. Scan to open Apple apps.',
    keywords: [
      'Apple QR code', 'Apple Maps QR code', 'FaceTime QR code',
      'Apple Music QR code', 'App Store QR code', 'Apple Wallet QR code',
      'Apple Calendar QR', 'QR code for Apple', 'Apple QR generator',
      'free Apple QR code', 'iOS QR code', 'Apple services QR code',
    ],
    seoParagraph: `Apple services QR codes connect users to Apple services and content with a native experience. An Apple Maps QR code on the store window opens directions on iPhone. A FaceTime QR code on the support card starts a video call. An Apple Wallet QR code on the ticket adds the pass to the wallet. Create QR codes for Apple Maps, FaceTime, Apple Music, App Store, Apple Wallet, Apple Calendar, and 20+ Apple types. These codes are perfect for iOS app developers, Apple-focused businesses, and event organizers using Apple Wallet passes. They are static, never expire, and cost nothing per scan. Generate unlimited free Apple QR codes at QREndless — no caps, no watermarks, and fully browser-based for complete privacy.`,
    features: ['20+ Apple types', 'Apple Maps & FaceTime QR', 'App Store & Wallet QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Apple Maps directions QR', 'FaceTime support QR code', 'App Store download QR', 'Apple Wallet ticket QR', 'Apple Music playlist QR', 'Apple Calendar event QR'],
    applicableModes: ['single', 'bulk', 'customize'],
  },

  // ── 38. Productivity App QR ─────────────────────────────────────────────────
  {
    slug: 'productivity-apps',
    categoryId: 38,
    name: 'Productivity App QR',
    title: 'Productivity App QR Code Generator — Notion, Trello, Slack, Zoom & 25+ Types',
    description: 'Create productivity QR codes for Notion, Trello, Slack, Zoom, Canva, Figma & 25+ apps. Free, no sign-up, 100% browser-based. Scan to open and collaborate.',
    keywords: [
      'productivity QR code', 'Notion QR code', 'Trello QR code',
      'Slack QR code', 'Zoom QR code', 'Canva QR code',
      'Figma QR code', 'Asana QR code', 'Jira QR code',
      'productivity app QR', 'QR code for productivity', 'productivity QR generator',
      'free productivity QR code',
    ],
    seoParagraph: `Productivity app QR codes give instant access to your favorite work tools and shared workspaces. A Notion QR code on the notebook opens the team wiki. A Slack QR code on the monitor joins the channel. A Zoom QR code on the desk starts the daily standup. Create QR codes for Notion, Trello, Slack, Zoom, Calendly, ClickUp, Asana, Monday, Airtable, Canva, Figma, Todoist, Jira, Basecamp, Linear, Miro, Evernote, Obsidian, Loom, Grammarly, and 25+ productivity types. These codes are perfect for co-working spaces, team offices, and remote work setups. They are static, never expire, and have no per-scan fee. Generate unlimited free productivity QR codes at QREndless — no caps, no watermarks, and fully browser-based for complete privacy.`,
    features: ['25+ productivity types', 'Notion & Trello QR', 'Slack & Zoom QR', 'Static QR (never expires)', 'No sign-up required', '100% browser-based'],
    useCases: ['Team wiki Notion QR code', 'Slack channel QR code', 'Daily standup Zoom QR', 'Project board Trello QR', 'Design review Figma QR', 'Task tracker Asana QR code'],
    applicableModes: ['single', 'bulk', 'customize'],
  },
];

// ─── Lookup Functions ────────────────────────────────────────────────────────────

/** All category SEO data (categories 1-38) */
export const CATEGORY_SEO_DATA: CategorySeoData[] = CATEGORY_SEO_LIST;

/** All category slugs for generateStaticParams */
export const SEO_CATEGORY_SLUGS: string[] = CATEGORY_SEO_LIST.map((c) => c.slug);

/** Get SEO data by slug — returns undefined if not found */
export function getCategorySeoBySlug(slug: string): CategorySeoData | undefined {
  return CATEGORY_SEO_LIST.find((c) => c.slug === slug);
}

/** Get SEO data by category ID — returns undefined if not an SEO category */
export function getCategorySeoById(categoryId: number): CategorySeoData | undefined {
  return CATEGORY_SEO_LIST.find((c) => c.categoryId === categoryId);
}

/** Get the URL slug for a category ID — returns undefined if not an SEO category */
export function getCategorySlugById(categoryId: number): string | undefined {
  const data = CATEGORY_SEO_LIST.find((c) => c.categoryId === categoryId);
  return data?.slug;
}

/** Check if a category ID is an SEO-enabled category (1-38) */
export function isSeoCategory(categoryId: number): boolean {
  return CATEGORY_SEO_LIST.some((c) => c.categoryId === categoryId);
}
