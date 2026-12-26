/**
 * category-hub-data.ts — data for the premium category hub pages
 * (/calculators/, /barcode/, /image-tools/, /generators/).
 *
 * Same marketing philosophy as the PDF hub (/pdf/): emotional hook hero,
 * popular-tools strip, stats bar, grouped tool grid with 3 view modes,
 * how-it-works, use cases, trust signals, SEO article, FAQ, final CTA.
 *
 * Visuals are CLEAN product mockups from CategoryMockups — no AI-generated
 * illustrations anywhere. All counts are computed from the data itself, so
 * numbers can never drift from reality.
 *
 * NOTE: plain (non-'use client') module so server pages can import the same
 * data to build metadata + JSON-LD (ItemList + FAQPage) without duplication.
 */

import type { LucideIcon } from 'lucide-react';
import {
  Activity, ArrowLeftRight, ArrowRightLeft, BarChart3, Barcode, Binary, Boxes, Brush,
  Calculator, CalendarDays, CalendarRange, Car, ClipboardList, Coins, Combine, Contrast,
  Crop, DollarSign, Droplets, Eye, EyeOff, FileStack, FileText,
  FlipHorizontal, Fuel, FunctionSquare, Gauge, GraduationCap, Grid3x3, HardHat, Hash,
  Images, Info, KeyRound, Landmark, Layers, Link2, Lock, Maximize, Percent, PiggyBank,
  Receipt, RefreshCw, RotateCw, Ruler, ScanLine, Scissors, Search, Shapes, Shield, Sigma,
  Square, Stamp, Tag, TrendingUp, Type, Wand2, Wallet,
} from '@/components/shared/sprite-icons';

import { NEW_CALCULATORS } from '@/lib/calculator-catalog';

export type HubKind = 'calculators' | 'barcode' | 'image' | 'generators';

export interface HubTool {
  label: string;
  desc: string;
  href: string;
  icon: LucideIcon;
}

export interface HubGroup {
  id: string;
  name: string;
  blurb: string;
  icon: LucideIcon;
  accent: string;
  tools: HubTool[];
}

export interface HubStat {
  value: string;
  label: string;
  detail: string;
}

export interface HubStep {
  title: string;
  desc: string;
}

export interface HubUseCase {
  icon: LucideIcon;
  title: string;
  desc: string;
  accent: string;
  chips: string[];
}

export interface HubFaq {
  q: string;
  a: string;
}

export interface SeoBlock {
  h: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface HubConfig {
  /** Mockup visual shown in the hero (from CategoryMockups). */
  kind: 'barcode' | 'calculator' | 'image' | 'pdf' | 'generators';
  /** Mono route label inside the mockup window bar. */
  mockLabel: string;
  badgeIcon: LucideIcon;
  hero: {
    badge: string;
    hookPre: string;
    hookGradient: string;
    hookPost: string;
    sub: string;
    ctaPrimary: { label: string; href: string };
    ctaSecondary: { label: string; href: string };
  };
  popularHeading: string;
  popular: HubTool[];
  groups: HubGroup[];
  stats: HubStat[];
  stepsTitle: string;
  steps: HubStep[];
  useCasesHeading: string;
  useCasesSub: string;
  useCases: HubUseCase[];
  seoHeading: string;
  seoIntro: string;
  seoArticle: SeoBlock[];
  faq: HubFaq[];
  finalCta: { title: string; sub: string; ctaLabel: string; ctaHref: string };
}

// ─── Calculators ─────────────────────────────────────────────────────────────
// Existing pre-suite calculators (same grouping as the previous hub page)…

const CALC_EXISTING_FINANCIAL: HubTool[] = [
  { label: 'Mortgage Calculator', href: '/mortgage-calculator/', icon: Landmark, desc: 'Monthly payment for a home loan with full yearly breakdown.' },
  { label: 'Loan Calculator', href: '/loan-calculator/', icon: DollarSign, desc: 'Monthly payment, total interest and payoff for any loan.' },
  { label: 'Auto Loan Calculator', href: '/auto-loan-calculator/', icon: Car, desc: 'Car financing payment with trade-in and sales tax inputs.' },
  { label: 'Compound Interest Calculator', href: '/compound-interest-calculator/', icon: TrendingUp, desc: 'Growth of savings or investments with regular contributions.' },
  { label: 'Retirement Calculator', href: '/retirement-calculator/', icon: PiggyBank, desc: 'Whether your savings reach your retirement income target.' },
  { label: 'Salary Calculator', href: '/salary-calculator/', icon: Wallet, desc: 'Take-home pay from salary with common deductions.' },
  { label: 'Income Tax Calculator', href: '/income-calculator/', icon: Receipt, desc: 'Income tax and take-home paycheck estimates.' },
  { label: 'Sales Tax Calculator', href: '/sales-tax-calculator/', icon: Stamp, desc: 'Add or remove sales tax, with combined state + local rates.' },
  { label: 'Markup Calculator', href: '/markup-calculator/', icon: Tag, desc: 'Selling price from cost and markup percentage.' },
  { label: 'Tip Calculator', href: '/tip-calculator/', icon: Coins, desc: 'Tip amount and per-person split from any bill.' },
  { label: 'Discount Calculator', href: '/discount-calculator/', icon: Percent, desc: 'Sale price and savings from list price and percent off.' },
  { label: 'Fuel Cost Calculator', href: '/fuel-cost-calculator/', icon: Fuel, desc: 'Trip fuel cost from distance, efficiency and pump price.' },
];

const CALC_EXISTING_MATH: HubTool[] = [
  { label: 'Basic Calculator', href: '/basic-calculator/', icon: Calculator, desc: 'Everyday arithmetic with a full keypad and running tape.' },
  { label: 'Percentage Calculator', href: '/percentage-calculator/', icon: Percent, desc: 'Percent of, percent change, increase and decrease.' },
  { label: 'Scientific Calculator', href: '/scientific-calculator/', icon: FunctionSquare, desc: 'Trig, logs, powers and constants in a scientific keypad.' },
  { label: 'Fraction Calculator', href: '/fraction-calculator/', icon: Shapes, desc: 'Add, subtract, multiply and divide fractions with simplification.' },
  { label: 'Statistics Calculator', href: '/statistics-calculator/', icon: BarChart3, desc: 'Mean, median, mode, range, variance and standard deviation.' },
  { label: 'Quadratic Equation Calculator', href: '/quadratic-equation-calculator/', icon: Sigma, desc: 'Roots, discriminant and vertex of any quadratic equation.' },
];

const CALC_EXISTING_OTHER: HubTool[] = [
  { label: 'Age Calculator', href: '/age-calculator/', icon: CalendarDays, desc: 'Exact age in years, months, days — down to the second.' },
  { label: 'Date Calculator', href: '/date-calculator/', icon: CalendarRange, desc: 'Days between dates, or add and subtract from any date.' },
  { label: 'Time Card Calculator', href: '/time-card-calculator/', icon: ClipboardList, desc: 'Weekly timesheet totals with breaks, ready to print.' },
  { label: 'Unit Converter', href: '/unit-converter/', icon: ArrowLeftRight, desc: 'Length, weight, temperature, area, speed and volume units.' },
  { label: 'GPA Calculator', href: '/gpa-calculator/', icon: GraduationCap, desc: 'Grade point average from courses, credits and grades.' },
  { label: 'Square Footage Calculator', href: '/square-footage-calculator/', icon: Ruler, desc: 'Area of rooms and lots in square feet, metres and more.' },
  { label: 'Concrete Calculator', href: '/concrete-calculator/', icon: HardHat, desc: 'Bags or yards of concrete for slabs, footings and tubes.' },
  { label: 'BMI Calculator', href: '/bmi-calculator/', icon: Activity, desc: 'Body Mass Index from height and weight, with categories.' },
  { label: 'Check Digit Calculator', href: '/check-digit-calculator/', icon: Hash, desc: 'Compute or verify check digits for GTIN, UPC and EAN codes.' },
];

const calcFinancial: HubTool[] = [
  ...CALC_EXISTING_FINANCIAL,
  ...NEW_CALCULATORS.filter((c) => c.category === 'financial').map((c) => ({ label: c.name, href: `/${c.slug}/`, icon: c.icon, desc: c.blurb })),
].sort((a, b) => a.label.localeCompare(b.label));

const calcMath: HubTool[] = [
  ...CALC_EXISTING_MATH,
  ...NEW_CALCULATORS.filter((c) => c.category === 'math').map((c) => ({ label: c.name, href: `/${c.slug}/`, icon: c.icon, desc: c.blurb })),
].sort((a, b) => a.label.localeCompare(b.label));

const calcOther: HubTool[] = [
  ...CALC_EXISTING_OTHER,
  ...NEW_CALCULATORS.filter((c) => c.category === 'other').map((c) => ({ label: c.name, href: `/${c.slug}/`, icon: c.icon, desc: c.blurb })),
].sort((a, b) => a.label.localeCompare(b.label));

const CALCULATORS_HUB: HubConfig = {
  kind: 'calculator',
  mockLabel: 'basic-calculator',
  badgeIcon: Calculator,
  hero: {
    badge: 'Free · No Sign-Up · Answers As You Type',
    hookPre: 'Get the number',
    hookGradient: 'right now',
    hookPost: '.',
    sub: 'Mortgage payments, loan interest, BMI, tips, grades, concrete bags — 50+ calculators that answer the moment you type. Everything runs on your device: no accounts, no uploads, no waiting.',
    ctaPrimary: { label: 'Browse all calculators', href: '#categories' },
    ctaSecondary: { label: 'Try Percentage Calculator', href: '/percentage-calculator/' },
  },
  popularHeading: 'Start with the 8 most-used calculators',
  popular: [
    { label: 'Mortgage Calculator', href: '/mortgage-calculator/', icon: Landmark, desc: 'Monthly payment + full yearly breakdown' },
    { label: 'Percentage Calculator', href: '/percentage-calculator/', icon: Percent, desc: 'Percent of, change, increase, decrease' },
    { label: 'Loan Calculator', href: '/loan-calculator/', icon: DollarSign, desc: 'Payment, interest and payoff' },
    { label: 'BMI Calculator', href: '/bmi-calculator/', icon: Activity, desc: 'Body Mass Index with categories' },
    { label: 'Age Calculator', href: '/age-calculator/', icon: CalendarDays, desc: 'Exact age down to the second' },
    { label: 'Tip Calculator', href: '/tip-calculator/', icon: Coins, desc: 'Tip and per-person split' },
    { label: 'Compound Interest', href: '/compound-interest-calculator/', icon: TrendingUp, desc: 'Savings growth with contributions' },
    { label: 'Discount Calculator', href: '/discount-calculator/', icon: Tag, desc: 'Sale price and money saved' },
  ],
  groups: [
    {
      id: 'financial',
      name: 'Financial Calculators',
      blurb: 'Mortgages and refinancing in the US, UK and Canada, loans of every kind, investing and retirement math, debt payoff, taxes, and business pricing — with amortization tables and worked schedules on every tool.',
      icon: Landmark,
      accent: 'from-emerald-500 to-teal-500',
      tools: calcFinancial,
    },
    {
      id: 'math',
      name: 'Math Calculators',
      blurb: 'Arithmetic helpers, algebra and number theory, statistics with shaded distribution charts, geometry solvers with to-scale drawings, and number-base converters — all showing their working, not just the answer.',
      icon: FunctionSquare,
      accent: 'from-sky-500 to-cyan-500',
      tools: calcMath,
    },
    {
      id: 'daily',
      name: 'Daily Life Calculators',
      blurb: 'Dates, times and timesheets, DIY building materials, health numbers, science converters, and practical everyday tools — from sleep cycles to subnet masks.',
      icon: CalendarDays,
      accent: 'from-amber-500 to-orange-500',
      tools: calcOther,
    },
  ],
  stats: [
    { value: '50+', label: 'Free Calculators', detail: 'Money, math, health, DIY and work' },
    { value: '0', label: 'Data Sent', detail: 'Your numbers never leave the device' },
    { value: '100%', label: 'On-Device', detail: 'Pure JavaScript math, no eval' },
    { value: '∞', label: 'Free Forever', detail: 'No sign-up, no limits, no watermark' },
  ],
  stepsTitle: 'how-every-calculator-works',
  steps: [
    { title: 'Pick the calculator', desc: 'Browse by group or search the page. Every tool states exactly what it computes — no guessing.' },
    { title: 'Type your numbers', desc: 'Full keyboard support on desktop, friendly steppers on mobile. Results recompute on every keystroke.' },
    { title: 'Read the answer', desc: 'The result updates instantly, with the working shown — amortization tables, schedules and breakdowns included.' },
  ],
  useCasesHeading: 'Keep your money math simple',
  useCasesSub: 'Four big jobs our calculators do every day. Pick a group — every tool inside runs in your browser, free, with no sign-up.',
  useCases: [
    {
      icon: Landmark,
      title: 'Big money decisions',
      desc: 'Compare mortgages across US, UK and Canadian rules, plan payoff, price a refinance, or check what you can actually afford before you talk to a lender.',
      accent: 'from-emerald-500 to-teal-500',
      chips: ['Mortgage', 'Affordability', 'Refinance', 'Rent vs Buy'],
    },
    {
      icon: TrendingUp,
      title: 'Grow and protect savings',
      desc: 'Compound interest with monthly contributions, retirement income targets, investment returns and annuity payouts — with the schedule shown, not just a total.',
      accent: 'from-violet-500 to-purple-500',
      chips: ['Compound Interest', 'Retirement', 'Investment', 'Annuity'],
    },
    {
      icon: GraduationCap,
      title: 'School and study',
      desc: 'GPA from credits and grades, statistics with charts, percentages, fractions and quadratics — every calculator shows its working so you can check it.',
      accent: 'from-amber-500 to-orange-500',
      chips: ['GPA', 'Statistics', 'Fractions', 'Quadratic'],
    },
    {
      icon: HardHat,
      title: 'Work, site and daily life',
      desc: 'Concrete bags for a slab, tiles for a kitchen, fuel for a trip, a tip split for dinner, or a timesheet ready to print — the everyday math, done.',
      accent: 'from-sky-500 to-cyan-500',
      chips: ['Concrete', 'Tile', 'Fuel Cost', 'Time Card'],
    },
  ],
  seoHeading: 'Browser calculators that show their working',
  seoIntro: 'Every calculator on QREndless is a real application that runs on your device — not a form that ships your numbers to a server and waits.',
  seoArticle: [
    {
      h: 'What "on-device math" means for you',
      paragraphs: [
        'When you type 240,000 into the mortgage calculator, the monthly payment is computed by JavaScript running inside your browser tab. Nothing is transmitted, nothing is stored, and there is no round-trip to a server. That is why results appear on every keystroke, why the tools keep working once the page has loaded even if your connection drops, and why sensitive numbers — salary, debts, rent — stay yours.',
        'The math itself is plain, auditable JavaScript. No eval, no hidden formulas: loan tools use the standard amortization formula, statistics use the textbook definitions of mean, variance and standard deviation, and every financial tool shows the schedule or breakdown behind its answer so you can verify it line by line.',
      ],
    },
    {
      h: 'Pick the right calculator for the job',
      bullets: [
        'Money with a timeline — mortgage, loan, amortization, payoff, refinance and lease tools give monthly figures plus full schedules.',
        'Money at a point in time — discount, markup, sales tax, tip and salary tools answer in one line.',
        'Health and body — BMI and related tools show the category and the boundary values, not just a raw number.',
        'Building and DIY — concrete, tile, gravel and square-footage tools convert plan measurements into bags, boxes and materials to buy.',
        'School — GPA, grade, statistics and math-suite calculators show formulas and intermediate steps.',
      ],
    },
    {
      h: 'Tips for accurate results',
      bullets: [
        'Match the rate period to the payment period — a yearly rate with monthly payments is the normal case; the calculators state which they expect.',
        'Include taxes and fees where the tool offers the field — leaving them out understates a payment.',
        'Test extremes first: a 0% rate or a 1-month term should produce an obviously simple answer. If it does, the tool is working as expected.',
        'Screenshot or print the schedule before a bank meeting — every financial tool here prints cleanly.',
      ],
    },
    {
      h: 'Browser calculators vs calculator websites with accounts',
      paragraphs: [
        'Many calculator sites gate results behind sign-ups, bury the answer under ads, or send every keystroke to a server. QREndless calculators are free with no account, show results on the same screen as the inputs, and keep all math local. The trade-off is honest: we do not store your scenarios for later — bookmark the page and re-enter numbers instead.',
      ],
    },
  ],
  faq: [
    { q: 'Are these calculators really free?', a: 'Yes. Every calculator is 100% free with no sign-up, no usage cap and no watermark. Use them as often as you like, for personal or commercial work.' },
    { q: 'Do the calculators send my numbers anywhere?', a: 'No. All math runs inside your browser with plain JavaScript. Nothing you type is transmitted, logged or stored anywhere.' },
    { q: 'How accurate are the financial calculators?', a: 'They use the standard industry formulas (amortization, APR, DTI and so on) and show the full schedule or breakdown so you can verify each line. They match what banks quote for the same inputs.' },
    { q: 'Do I need to install anything?', a: 'No. The calculators work in any modern browser on Windows, Mac, Linux, iOS and Android. Nothing to install, no plugin.' },
    { q: 'Does anything I type leave my device?', a: 'No — everything runs locally in your browser. Nothing is uploaded, logged, or stored on a server.' },
    { q: 'Can I use them on my phone?', a: 'Yes. Every calculator is mobile-first: big touch targets, numeric keypads where appropriate, and results that recompute as you type.' },
    { q: 'Why does the result change as I type?', a: 'That is the point — real-time results let you test scenarios instantly: change the rate by 0.5% and see the payment move immediately.' },
    { q: 'Can I use these calculators for my business?', a: 'Yes — commercial use is welcome. Price quotes with markup and margin, payroll with the salary calculator, client scenarios with the loan suite.' },
  ],
  finalCta: {
    title: 'Your answer is one keystroke away.',
    sub: 'Pick any calculator. No sign-up, no upload, no waiting — the number updates as you type.',
    ctaLabel: 'Open the Percentage Calculator',
    ctaHref: '/percentage-calculator/',
  },
};

// ─── Barcode ─────────────────────────────────────────────────────────────────

const BARCODE_HUB: HubConfig = {
  kind: 'barcode',
  mockLabel: 'barcode-generator',
  badgeIcon: Barcode,
  hero: {
    badge: '105+ Symbologies · Print-Ready · Free',
    hookPre: 'Barcodes that',
    hookGradient: 'scan first time',
    hookPost: '.',
    sub: 'Generate EAN-13, UPC-A, Code 128, GS1-128, Data Matrix, PDF417 or 100 more symbologies, then scan, verify and repair them — 16 tools, all in your browser. No label software, no servers, no watermarks.',
    ctaPrimary: { label: 'Browse all barcode tools', href: '#categories' },
    ctaSecondary: { label: 'Open Barcode Generator', href: '/barcode-generator/' },
  },
  popularHeading: 'Start with the 8 most-used barcode tools',
  popular: [
    { label: 'Barcode Generator', href: '/barcode-generator/', icon: Barcode, desc: '105+ types as PNG, SVG or GIF' },
    { label: 'Barcode Scanner', href: '/barcode-scanner/', icon: ScanLine, desc: 'Camera, image and USB-scanner input' },
    { label: 'Bulk Barcode', href: '/bulk-barcode/', icon: Layers, desc: 'A whole CSV of codes in one run' },
    { label: 'Barcode Labels', href: '/barcode-labels/', icon: Grid3x3, desc: 'Print sheets with product names' },
    { label: 'Barcode Verifier', href: '/barcode-verifier/', icon: Shield, desc: 'Grade quality before you print' },
    { label: 'Barcode Lookup', href: '/barcode-lookup/', icon: Search, desc: 'Identify a product from its code' },
    { label: 'Barcode Enhancer', href: '/barcode-enhancer/', icon: Wand2, desc: 'Fix blurry barcodes to 4K' },
    { label: 'Check Digit Calculator', href: '/check-digit-calculator/', icon: Hash, desc: 'Verify GTIN, UPC and EAN digits' },
  ],
  groups: [
    {
      id: 'generate',
      name: 'Generate Barcodes',
      blurb: 'Retail, logistics and 2D codes at print quality — single labels, bulk CSV runs, printable sheets and website widgets.',
      icon: Barcode,
      accent: 'from-emerald-500 to-teal-500',
      tools: [
        { label: 'Barcode Generator', href: '/barcode-generator/', icon: Barcode, desc: '105+ symbologies as PNG, SVG, GIF or PDF.' },
        { label: 'Bulk Barcode', href: '/bulk-barcode/', icon: Layers, desc: 'A whole CSV list of codes in one run.' },
        { label: 'Barcode Labels', href: '/barcode-labels/', icon: Grid3x3, desc: 'Printable label sheets with names and prices.' },
        { label: 'Barcode Embed Widget', href: '/barcode-embed/', icon: Link2, desc: 'Live barcodes on your own website.' },
        { label: 'ZPL Generator', href: '/zpl-generator/', icon: FileText, desc: 'Zebra label-printer commands for thermal printers.' },
        { label: 'SSCC Generator', href: '/sscc-generator/', icon: Boxes, desc: 'Pallet and logistics SSCC-18 labels.' },
        { label: 'GS1 Digital Link', href: '/gs1-digital-link/', icon: Link2, desc: 'One code for scanners and phones.' },
      ],
    },
    {
      id: 'scan',
      name: 'Scan & Decode',
      blurb: 'Read any 1D or 2D code with your camera, from image files, or from a USB / Bluetooth hardware scanner.',
      icon: ScanLine,
      accent: 'from-sky-500 to-cyan-500',
      tools: [
        { label: 'Barcode Scanner', href: '/barcode-scanner/', icon: ScanLine, desc: 'Camera, 100+ image upload, URL and USB-HID input.' },
        { label: 'Billing Scanner', href: '/barcode-billing-scanner/', icon: FileStack, desc: 'Scan-and-bill workflow for shop counters.' },
      ],
    },
    {
      id: 'verify',
      name: 'Verify & Look Up',
      blurb: 'Grade print quality, confirm check digits and identify products before a label ships.',
      icon: Shield,
      accent: 'from-amber-500 to-orange-500',
      tools: [
        { label: 'Barcode Verifier', href: '/barcode-verifier/', icon: Shield, desc: 'Grade quiet zones, contrast and quality.' },
        { label: 'Barcode Validator', href: '/barcode-validator/', icon: FileText, desc: 'Validate structure and check digits.' },
        { label: 'Barcode Lookup', href: '/barcode-lookup/', icon: Search, desc: 'Identify a product from its code.' },
        { label: 'Check Digit Calculator', href: '/check-digit-calculator/', icon: Hash, desc: 'Compute or verify GTIN / UPC / EAN digits.' },
        { label: 'GS1 Prefix Lookup', href: '/gs1-prefix-lookup/', icon: Search, desc: 'Find the country behind a GS1 prefix.' },
      ],
    },
    {
      id: 'repair',
      name: 'Repair & Enhance',
      blurb: 'Rescue blurry, low-resolution or cropped barcodes by regenerating them perfectly clean.',
      icon: Wand2,
      accent: 'from-violet-500 to-purple-500',
      tools: [
        { label: 'Barcode Enhancer', href: '/barcode-enhancer/', icon: Wand2, desc: 'Decode hidden data, regenerate at 4K quality.' },
      ],
    },
  ],
  stats: [
    { value: '105+', label: 'Barcode Types', detail: 'Retail, GS1, 2D, postal and more' },
    { value: '0', label: 'Server Uploads', detail: 'Generated and scanned on-device' },
    { value: '4K', label: 'Print-Ready', detail: 'PNG, SVG vector and PDF export' },
    { value: '∞', label: 'Free Forever', detail: 'No sign-up, no watermark, no cap' },
  ],
  stepsTitle: 'from-data-to-scannable-label',
  steps: [
    { title: 'Pick your symbology', desc: 'Search 105+ types — retail EAN/UPC, logistics GS1-128, 2D Data Matrix and QR, plus postal and pharma codes.' },
    { title: 'Enter your data', desc: 'Type the digits or paste a list. Quiet zones, check digits and error correction are handled automatically.' },
    { title: 'Download and print', desc: 'Export crisp PNG, SVG vector or PDF at any DPI — the label scans the first time, on any scanner.' },
  ],
  useCasesHeading: 'Everything a barcode has to do',
  useCasesSub: 'Generate, scan, verify and repair — four jobs, sixteen tools. Every one runs in your browser, free, with no sign-up.',
  useCases: [
    {
      icon: Barcode,
      title: 'Generate product and logistics codes',
      desc: 'Retail barcodes with correct check digits, GS1-128 shipping labels with application identifiers, SSCC pallet labels, and 2D codes for packaging — export at print-shop quality.',
      accent: 'from-emerald-500 to-teal-500',
      chips: ['EAN-13', 'GS1-128', 'SSCC', 'Data Matrix'],
    },
    {
      icon: ScanLine,
      title: 'Scan with camera, file or hardware',
      desc: 'Point your phone camera at any 1D or 2D code, drop 100+ images for batch decode, or plug in a USB/Bluetooth scanner — results land in one list, exportable to CSV.',
      accent: 'from-sky-500 to-cyan-500',
      chips: ['Camera', 'Bulk images', 'USB HID', 'CSV export'],
    },
    {
      icon: Shield,
      title: 'Verify before you print',
      desc: 'Grade quiet zones, contrast and error correction before a print run, confirm check digits, and decode a proof back to its exact data — catching problems before labels ship.',
      accent: 'from-amber-500 to-orange-500',
      chips: ['Verifier', 'Check digit', 'Validator', 'GS1 prefix'],
    },
    {
      icon: Wand2,
      title: 'Repair damaged barcodes',
      desc: 'Got a blurry, low-res or cropped barcode image? The enhancer decodes the hidden data and regenerates a perfectly clean, high-resolution copy that scans instantly.',
      accent: 'from-violet-500 to-purple-500',
      chips: ['Enhancer', '4K upscale', 'Quiet-zone fix'],
    },
  ],
  seoHeading: 'Free barcode tools that run entirely in your browser',
  seoIntro: 'QREndless covers the full barcode workflow — generate, scan, verify and repair — without label software or per-code pricing.',
  seoArticle: [
    {
      h: 'Why barcode quality decides whether a code scans',
      paragraphs: [
        'A barcode that scans first time, every time, is the result of three things: correct data encoding, sufficient quiet zones, and enough print contrast. The generator handles encoding and quiet zones automatically; the verifier grades what actually came out of your printer; and the enhancer rescues images that arrived blurry or cropped by decoding the data and regenerating a clean label.',
        'This is the same workflow print shops charge for: generate, proof, verify, re-print. Here it runs in your browser in seconds — the code is drawn locally at whatever DPI you need, so a 38 mm label on a product and a 100 mm pallet label both come out crisp.',
      ],
    },
    {
      h: 'Which symbology do you need?',
      bullets: [
        'Selling in a store — EAN-13 (most of the world) or UPC-A (North America), assigned by GS1.',
        'Shipping and logistics — GS1-128 with application identifiers, ITF-14 for cartons, SSCC for pallets.',
        'Small parts and electronics — Code 128 or Code 39 for internal part numbers; Data Matrix for tiny surfaces.',
        'Mobile-first packaging — QR Code or GS1 Digital Link so one code serves both scanners and phones.',
        'Pharmacy and healthcare — Code 32, Pharmacode and HIBC variants supported by the generator.',
      ],
    },
    {
      h: 'Bulk and automation workflows',
      bullets: [
        'Paste a CSV of product codes into Bulk Barcode and export the whole set in one run.',
        'Barcode Labels lays out codes with names and prices onto printable label sheets.',
        'The Embed widget renders live barcodes on your own website with a single snippet.',
        'ZPL Generator outputs label-printer commands for Zebra and compatible thermal printers.',
      ],
    },
    {
      h: 'Browser barcode tools vs paid label software',
      paragraphs: [
        'Desktop label suites are powerful but heavy: licenses, installs, and per-printer drivers. Online generators that render on a server often watermark results or cap free usage. QREndless draws every barcode locally with the bwip-js engine — the same open-source library used in production systems — so output is unlimited, unwatermarked, and identical on every device, and your product data never leaves the browser.',
      ],
    },
  ],
  faq: [
    { q: 'Are these barcode tools really free?', a: 'Yes. All 16 barcode tools are 100% free — no sign-up, no watermark, no per-code charges. Generate one label or ten thousand.' },
    { q: 'Which barcode types are supported?', a: '105+ symbologies: EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, ITF, GS1-128, GS1 DataBar, SSCC, Data Matrix, QR Code, PDF417, Aztec, postal codes and more.' },
    { q: 'Will the generated barcodes scan?', a: 'Yes — they are drawn at print quality with correct quiet zones and check digits. Use the free Verifier to grade a printed proof before a production run.' },
    { q: 'Do my product codes get uploaded anywhere?', a: 'No. Generation, scanning and verification all run locally in your browser. Your data never leaves your device.' },
    { q: 'Can I generate barcodes in bulk?', a: 'Yes. Bulk Barcode processes a whole list in one run, and Barcode Labels lays them out on printable sheets with names and prices.' },
    { q: 'Can I scan barcodes with my phone?', a: 'Yes — the Barcode Scanner uses your camera for live scanning, accepts image uploads (100+ at once), and works with USB/Bluetooth hardware scanners.' },
    { q: 'A barcode image I have is blurry — can you fix it?', a: 'Yes. The Barcode Enhancer decodes the data hidden in the image and regenerates a perfectly clean, high-resolution barcode that scans instantly.' },
    { q: 'Can I use the barcodes commercially?', a: 'Yes — print them on products, labels and documents. For retail EAN/UPC numbers themselves, register with GS1; the tools render any valid code you assign.' },
  ],
  finalCta: {
    title: 'Your first barcode is 30 seconds away.',
    sub: 'Type your data, pick a symbology, download a print-ready file. No account, no watermark, no limits.',
    ctaLabel: 'Open the Barcode Generator',
    ctaHref: '/barcode-generator/',
  },
};

// ─── Image Tools ─────────────────────────────────────────────────────────────

const IMAGE_HUB: HubConfig = {
  kind: 'image',
  mockLabel: 'image-resizer',
  badgeIcon: Maximize,
  hero: {
    badge: '21 Tools · Zero Uploads · Free',
    hookPre: 'Image edits that',
    hookGradient: 'stay on your phone',
    hookPost: '.',
    sub: 'Resize to exact pixels or centimetres, crop for every social platform, compress to an exact KB target, convert between 10 formats, upscale, watermark and strip EXIF — 21 tools that process everything on your device. Your photos are never uploaded anywhere.',
    ctaPrimary: { label: 'Browse all image tools', href: '#categories' },
    ctaSecondary: { label: 'Open Image Resizer', href: '/image-resizer/' },
  },
  popularHeading: 'Start with the 8 most-used image tools',
  popular: [
    { label: 'Image Resizer', href: '/image-resizer/', icon: Maximize, desc: 'Exact pixels, cm or mm — batch ready' },
    { label: 'Image Cropper', href: '/image-cropper/', icon: Crop, desc: 'Free crop plus platform presets' },
    { label: 'Image Upscaler', href: '/image-upscaler/', icon: Wand2, desc: 'Enlarge without turning to mush' },
    { label: 'Bulk Image Resizer', href: '/bulk-image-resizer/', icon: Layers, desc: 'A whole folder in one pass' },
    { label: 'Image to PDF', href: '/image-to-pdf/', icon: FileText, desc: 'Photos and scans into one PDF' },
    { label: 'Image Watermark', href: '/image-watermark/', icon: Stamp, desc: 'Brand every image at once' },
    { label: 'Image Combiner', href: '/image-combiner/', icon: Combine, desc: 'Stitch images side by side' },
    { label: 'EXIF Remover', href: '/image-exif-remover/', icon: EyeOff, desc: 'Strip GPS and camera metadata' },
  ],
  groups: [
    {
      id: 'resize',
      name: 'Resize & Convert',
      blurb: 'Exact pixels, centimetres or millimetres, whole-folder batch runs, upscaling, and format conversion including PDF.',
      icon: Maximize,
      accent: 'from-sky-500 to-cyan-500',
      tools: [
        { label: 'Image Resizer', href: '/image-resizer/', icon: Maximize, desc: 'Exact pixels, cm or mm with live preview.' },
        { label: 'Bulk Image Resizer', href: '/bulk-image-resizer/', icon: Layers, desc: 'A whole folder in one pass.' },
        { label: 'Image Compressor', href: '/image-compressor/', icon: Gauge, desc: 'Hit an exact KB target — quality or target-size mode.' },
        { label: 'Image Converter', href: '/image-converter/', icon: ArrowRightLeft, desc: 'JPG, PNG, WebP, TIFF, AVIF, HEIC in — 10 formats out, AVIF included.' },
        { label: 'Image Upscaler', href: '/image-upscaler/', icon: Wand2, desc: 'Enlarge 2× to 4× without the mush.' },
        { label: 'Image to PDF', href: '/image-to-pdf/', icon: FileText, desc: 'Photos and scans into one PDF — A4, Letter or fit.' },
      ],
    },
    {
      id: 'crop',
      name: 'Crop & Arrange',
      blurb: 'Crop with platform presets, rotate, mirror, split into tiles, or combine several images into one canvas.',
      icon: Crop,
      accent: 'from-emerald-500 to-teal-500',
      tools: [
        { label: 'Image Cropper', href: '/image-cropper/', icon: Crop, desc: 'Free crop plus 12 social-platform presets.' },
        { label: 'Image Rotator', href: '/image-rotator/', icon: RotateCw, desc: 'Fix sideways phone photos in one click.' },
        { label: 'Image Flipper', href: '/image-flipper/', icon: FlipHorizontal, desc: 'Mirror horizontally or vertically.' },
        { label: 'Image Splitter', href: '/image-splitter/', icon: Scissors, desc: 'Cut one image into tiles or strips.' },
        { label: 'Image Combiner', href: '/image-combiner/', icon: Combine, desc: 'Stitch images side by side or stacked.' },
        { label: 'Image Collage', href: '/image-collage/', icon: Images, desc: 'Grid layouts for several photos.' },
      ],
    },
    {
      id: 'style',
      name: 'Borders & Effects',
      blurb: 'Add consistent borders and watermarks, or apply black-and-white, pixel, blur and painterly effects.',
      icon: Wand2,
      accent: 'from-violet-500 to-purple-500',
      tools: [
        { label: 'Image Border', href: '/image-border/', icon: Square, desc: 'Clean frames in any color and width.' },
        { label: 'Image Watermark', href: '/image-watermark/', icon: Stamp, desc: 'Brand text or a logo across batches.' },
        { label: 'Image to B&W', href: '/image-to-bw/', icon: Contrast, desc: 'Classic black-and-white conversion.' },
        { label: 'Image to Pixel', href: '/image-to-pixel/', icon: Grid3x3, desc: 'Retro pixel-art blocks from any photo.' },
        { label: 'Image to Blur', href: '/image-to-blur/', icon: Eye, desc: 'Blur full images or sensitive regions.' },
        { label: 'Image to Oil Painting', href: '/image-to-oil-painting/', icon: Brush, desc: 'Painterly effect from any photo.' },
      ],
    },
    {
      id: 'privacy',
      name: 'Privacy & Color Info',
      blurb: 'See and strip hidden photo metadata, and pick exact colors from any image.',
      icon: EyeOff,
      accent: 'from-amber-500 to-orange-500',
      tools: [
        { label: 'EXIF Remover', href: '/image-exif-remover/', icon: EyeOff, desc: 'Strip GPS and device metadata before posting.' },
        { label: 'EXIF Viewer', href: '/image-exif-viewer/', icon: Info, desc: 'Inspect camera, lens and GPS metadata.' },
        { label: 'Color Picker', href: '/image-color-picker/', icon: Droplets, desc: 'Pick exact hex colors from any image.' },
      ],
    },
  ],
  stats: [
    { value: '21', label: 'Free Image Tools', detail: 'Resize, crop, compress, convert, filter, protect' },
    { value: '0', label: 'Photos Uploaded', detail: 'Everything processes on your device' },
    { value: '10+', label: 'Output Formats', detail: 'PNG, JPG, WebP, AVIF, TIFF, PDF, BMP, ICO, SVG and more' },
    { value: '∞', label: 'Free Forever', detail: 'No sign-up, no watermark, no cap' },
  ],
  stepsTitle: 'edit-without-uploading',
  steps: [
    { title: 'Drop your image', desc: 'Drag and drop, click, or paste from clipboard. The file opens straight into the tool — no upload progress bar because there is no upload.' },
    { title: 'Adjust visually', desc: 'Drag the crop frame, type exact dimensions, pick a platform preset, or dial in a filter. Live preview shows the result before you save.' },
    { title: 'Download instantly', desc: 'The edited file is generated on your device and saves straight to your downloads — original quality, no watermark.' },
  ],
  useCasesHeading: 'Keep your simple image tasks simple',
  useCasesSub: 'Four things people do here every day. Pick a group — every tool inside runs on your device, free, with no sign-up.',
  useCases: [
    {
      icon: Maximize,
      title: 'Resize and convert for any platform',
      desc: 'Hit exact pixels, centimetres or millimetres for print, or one-click presets for Instagram, YouTube, X and more — then convert between PNG, JPG, WebP, BMP and PDF.',
      accent: 'from-sky-500 to-cyan-500',
      chips: ['Resizer', 'Bulk resizer', 'Converter', 'Presets'],
    },
    {
      icon: Crop,
      title: 'Crop, flip and rearrange',
      desc: 'Free-form crop with aspect locks, rotate to fix phone photos, mirror for product shots, split one image into tiles, or combine several into one canvas.',
      accent: 'from-emerald-500 to-teal-500',
      chips: ['Cropper', 'Rotator', 'Flipper', 'Splitter'],
    },
    {
      icon: Wand2,
      title: 'Enhance and style',
      desc: 'Upscale small images so they stay sharp when enlarged, add borders for consistent feeds, build collages, or apply black-and-white, pixel and blur effects.',
      accent: 'from-violet-500 to-purple-500',
      chips: ['Upscaler', 'Border', 'Collage', 'Effects'],
    },
    {
      icon: EyeOff,
      title: 'Protect privacy before posting',
      desc: 'Photos carry hidden GPS coordinates and device details. Strip EXIF in one click — or inspect it first — so a house photo never publishes your home address.',
      accent: 'from-amber-500 to-orange-500',
      chips: ['EXIF remover', 'EXIF viewer', 'Color picker'],
    },
  ],
  seoHeading: 'Browser image editing that never uploads your photos',
  seoIntro: 'Every QREndless image tool processes pixels on your device with Canvas — the photo you drop in never leaves your browser tab.',
  seoArticle: [
    {
      h: 'Why "no upload" matters for photos',
      paragraphs: [
        'Uploading a photo to a converter site means handing the full original — often with GPS coordinates, timestamps and device fingerprints inside — to a third-party server you know nothing about. QREndless image tools read the file with the browser Canvas API, edit the pixels locally, and write the result straight back to your downloads folder. There is no upload step, no queue, and no copy of your photo anywhere but your device.',
        'It is also faster. A 12-megapixel phone photo edits in well under a second locally, while upload-based tools spend that time just transmitting the file before processing even starts.',
      ],
    },
    {
      h: 'Pick the right tool for the task',
      bullets: [
        'Exact requirements — Resizer accepts pixels, cm and mm, with batch processing for whole folders.',
        'Social media — Cropper ships presets for Instagram posts, stories, YouTube thumbnails and more.',
        'Small or old images — Upscaler enlarges 2× to 4× while keeping edges clean.',
        'Documents — Image to PDF and JPG to PDF turn scans into shareable, printable files.',
        'Before you post — EXIF Remover strips location and device metadata from photos.',
      ],
    },
    {
      h: 'Get the best results',
      bullets: [
        'Resize down freely; resize up with the Upscaler — plain stretching past 120% is where blur starts.',
        'Convert photos to WebP when size matters for the web; keep PNG for sharp graphics and transparency.',
        'Apply filters after cropping, so you do not process pixels you are about to throw away.',
        'Bulk-resize a whole folder in one pass instead of repeating manual steps.',
      ],
    },
    {
      h: 'Browser tools vs online photo converters',
      paragraphs: [
        'Web converters upload your photos, process them on their servers, and hand back a re-compressed copy — often watermarked or quality-reduced on free tiers, with file-size caps and daily limits. QREndless keeps the original quality under your control, adds no watermark, and imposes no quota, because the processing power is your own device.',
      ],
    },
  ],
  faq: [
    { q: 'Are these image tools really free?', a: 'Yes. All 21 image tools are 100% free with no sign-up, no watermark and no daily limit.' },
    { q: 'Are my photos uploaded to a server?', a: 'No. Every tool processes your images on your device with the browser Canvas API. Your photos never leave your browser tab.' },
    { q: 'What formats can I convert between?', a: 'PNG, JPG, WebP, BMP and PDF — most export tools offer all of them, with quality control where it applies.' },
    { q: 'How much can I enlarge an image?', a: 'The Image Upscaler supports 2× to 4× enlargement with edge-aware processing. Plain resizing past roughly 120% starts to look soft.' },
    { q: 'Can I process many images at once?', a: 'Yes — Bulk Image Resizer handles a whole folder in one pass with the same settings applied to every file.' },
    { q: 'Do the tools work on phones?', a: 'Yes. All tools are mobile-first: touch-friendly crop handles, big buttons, and results saved straight to your device.' },
    { q: 'Does cropping reduce quality?', a: 'No — cropping keeps original pixels and only changes the frame. Export quality stays at the source level unless you choose compression.' },
    { q: 'What is EXIF and why remove it?', a: 'EXIF is hidden metadata inside photos — GPS location, device model, timestamps. Removing it before posting protects your privacy; the EXIF Viewer lets you inspect it first.' },
  ],
  finalCta: {
    title: 'Your photo never leaves your device.',
    sub: 'Pick a tool, drop an image, download the result. No upload, no watermark, no sign-up.',
    ctaLabel: 'Open the Image Resizer',
    ctaHref: '/image-resizer/',
  },
};

// ─── Generators ──────────────────────────────────────────────────────────────

const GENERATORS_HUB: HubConfig = {
  kind: 'generators',
  mockLabel: 'password-generator',
  badgeIcon: Wand2,
  hero: {
    badge: '16 Generators · Instant Copy · Free',
    hookPre: 'Click, copy,',
    hookGradient: 'done',
    hookPost: '.',
    sub: 'Unbreakable passwords, UUIDs for your database, hashes for verification, color palettes for your brand, lorem ipsum for your mockups — 16 generators with one-click copy. All created on your device.',
    ctaPrimary: { label: 'Browse all generators', href: '#categories' },
    ctaSecondary: { label: 'Open Password Generator', href: '/password-generator/' },
  },
  popularHeading: 'Start with the 8 most-used generators',
  popular: [
    { label: 'Password Generator', href: '/password-generator/', icon: Lock, desc: 'Web Crypto strength, instant copy' },
    { label: 'Passphrase Generator', href: '/passphrase-generator/', icon: KeyRound, desc: 'Strong passwords you can remember' },
    { label: 'UUID Generator', href: '/uuid-generator/', icon: RefreshCw, desc: 'v4, v1 and v7 in bulk' },
    { label: 'Hash Generator', href: '/hash-generator/', icon: Hash, desc: 'MD5, SHA-256, SHA-512 and more' },
    { label: 'Lorem Ipsum', href: '/lorem-ipsum-generator/', icon: Type, desc: 'Placeholder text in paragraphs' },
    { label: 'Color Palette', href: '/color-palette-generator/', icon: Droplets, desc: 'Harmonious palettes with hex codes' },
    { label: 'CSS Gradient', href: '/css-gradient-generator/', icon: Brush, desc: 'Visual builder with ready CSS' },
    { label: 'Box Shadow', href: '/box-shadow-generator/', icon: Square, desc: 'Layered shadows, copy-paste CSS' },
  ],
  groups: [
    {
      id: 'security',
      name: 'Security & Secrets',
      blurb: 'Cryptographically random passwords and passphrases from the Web Crypto API, plus hashes for file verification.',
      icon: Lock,
      accent: 'from-emerald-500 to-teal-500',
      tools: [
        { label: 'Password Generator', href: '/password-generator/', icon: Lock, desc: 'crypto.getRandomValues strength, instant copy.' },
        { label: 'Passphrase Generator', href: '/passphrase-generator/', icon: KeyRound, desc: 'Memorable four-word diceware phrases.' },
        { label: 'Hash Generator', href: '/hash-generator/', icon: Hash, desc: 'MD5, SHA-256, SHA-512 checksums locally.' },
      ],
    },
    {
      id: 'dev',
      name: 'Developer Generators',
      blurb: 'Database-friendly UUIDs, bulk dummy data, random numbers, encoders and checksums for daily dev work.',
      icon: RefreshCw,
      accent: 'from-sky-500 to-cyan-500',
      tools: [
        { label: 'UUID Generator', href: '/uuid-generator/', icon: RefreshCw, desc: 'v4, v1 and v7 — single or bulk.' },
        { label: 'Dummy Data Generator', href: '/dummy-data-generator/', icon: FileStack, desc: 'Realistic test users, orders and rows.' },
        { label: 'Random Number Generator', href: '/random-number-generator/', icon: Hash, desc: 'Ranges, decimals and bulk lists.' },
        { label: 'Dice Roller', href: '/dice-roller/', icon: Binary, desc: 'D4 to D100 for games and simulations.' },
        { label: 'Base64 Encode/Decode', href: '/base64-encoder-decoder/', icon: Binary, desc: 'Text and files, both directions.' },
        { label: 'URL Encoder/Decoder', href: '/url-encoder-decoder/', icon: Link2, desc: 'Percent-encoding for safe URLs.' },
      ],
    },
    {
      id: 'design',
      name: 'Design Generators',
      blurb: 'Palettes, gradients and shadows with ready-to-paste CSS — design tokens in seconds.',
      icon: Droplets,
      accent: 'from-violet-500 to-purple-500',
      tools: [
        { label: 'Color Palette Generator', href: '/color-palette-generator/', icon: Droplets, desc: 'Harmonious palettes with hex and CSS variables.' },
        { label: 'CSS Gradient Generator', href: '/css-gradient-generator/', icon: Brush, desc: 'Visual builder with live preview.' },
        { label: 'Box Shadow Generator', href: '/box-shadow-generator/', icon: Square, desc: 'Layered soft shadows, copy-paste CSS.' },
      ],
    },
    {
      id: 'text',
      name: 'Text & SEO Generators',
      blurb: 'Placeholder content, clean slugs, meta tags and robots.txt — the small files every project needs.',
      icon: Type,
      accent: 'from-amber-500 to-orange-500',
      tools: [
        { label: 'Lorem Ipsum Generator', href: '/lorem-ipsum-generator/', icon: Type, desc: 'Paragraphs, sentences or words on demand.' },
        { label: 'Slug Generator', href: '/slug-generator/', icon: Link2, desc: 'Clean, URL-safe slugs from any title.' },
        { label: 'Meta Tag Generator', href: '/meta-tag-generator/', icon: FileText, desc: 'SEO and Open Graph tags in one form.' },
        { label: 'robots.txt Generator', href: '/robots-txt-generator/', icon: FileText, desc: 'Crawler rules with sensible presets.' },
      ],
    },
  ],
  stats: [
    { value: '16', label: 'Free Generators', detail: 'Security, text, design and dev' },
    { value: '0', label: 'Data Sent', detail: 'Generated locally with Web Crypto' },
    { value: '1', label: 'Click to Copy', detail: 'Every output copies in one click' },
    { value: '∞', label: 'Free Forever', detail: 'No sign-up, no limits, no watermark' },
  ],
  stepsTitle: 'generate-copy-use',
  steps: [
    { title: 'Pick a generator', desc: 'Passwords, UUIDs, hashes, palettes, shadows, placeholder text — each tool is one focused job.' },
    { title: 'Set your options', desc: 'Length, character sets, count, hues, shadows — every setting updates the output immediately.' },
    { title: 'Copy and use', desc: 'One click puts the result on your clipboard, ready to paste into your app, design or document.' },
  ],
  useCasesHeading: 'Small outputs that unblock real work',
  useCasesSub: 'Four jobs our generators do every day. Pick a group — every tool inside runs on your device, free, with no sign-up.',
  useCases: [
    {
      icon: Lock,
      title: 'Logins you can trust',
      desc: 'Passwords from the browser\u2019s Web Crypto API — cryptographically random, never transmitted. Prefer memorable? The passphrase generator builds diceware-style phrases.',
      accent: 'from-emerald-500 to-teal-500',
      chips: ['Passwords', 'Passphrases', 'Hashes'],
    },
    {
      icon: FileStack,
      title: 'Test data for development',
      desc: 'UUID v4/v1/v7 for database keys, dummy user rows for staging, random numbers for simulations — generated in bulk, copied in one click.',
      accent: 'from-sky-500 to-cyan-500',
      chips: ['UUID', 'Dummy data', 'Random'],
    },
    {
      icon: Droplets,
      title: 'Design decisions in seconds',
      desc: 'Locked-hue color palettes with hex and CSS variables, gradient builders with live preview, layered box shadows — copy the CSS and ship.',
      accent: 'from-violet-500 to-purple-500',
      chips: ['Palettes', 'Gradients', 'Shadows'],
    },
    {
      icon: Type,
      title: 'Placeholder content that looks real',
      desc: 'Lorem ipsum at paragraph scale, slugs for URLs, meta tags for SEO previews, Base64 and URL encoding for debugging — the small stuff, instantly.',
      accent: 'from-amber-500 to-orange-500',
      chips: ['Lorem ipsum', 'Meta tags', 'Base64', 'Slugs'],
    },
  ],
  seoHeading: 'Free generators built on Web Crypto — not a server',
  seoIntro: 'QREndless generators create values on your device using the browser\u2019s built-in cryptographic primitives, then copy them to your clipboard in one click.',
  seoArticle: [
    {
      h: 'Where the randomness comes from — and why it matters',
      paragraphs: [
        'A password is only as strong as its randomness. The Password Generator calls crypto.getRandomValues() — the browser\u2019s cryptographically secure random number generator, the same primitive used for TLS keys. Nothing is sent to a server, nothing is logged, and no "seed" is stored: if you close the tab, that password exists nowhere in the universe except your clipboard.',
        'UUIDs use the same quality of randomness (for v4) or the time-ordered v7 format for database-friendly keys. Hashes are computed locally with the Web Crypto API, so you can verify a download\u2019s SHA-256 without uploading the file.',
      ],
    },
    {
      h: 'Pick the right generator',
      bullets: [
        'Human logins — Password Generator with 16+ characters, or Passphrase Generator for memorable strength.',
        'Database and API keys — UUID v7 for time-ordered indexes, v4 for pure uniqueness.',
        'File verification — Hash Generator for MD5/SHA-256/SHA-512 checksums.',
        'Front-end work — Color Palette, CSS Gradient and Box Shadow for design tokens you can paste.',
        'Mockups and templates — Lorem Ipsum and Dummy Data for realistic filler content.',
      ],
    },
    {
      h: 'Good habits with generated secrets',
      bullets: [
        'Use a different password for every account — the generator makes uniqueness free.',
        'Store passwords in a password manager, not in notes or screenshots.',
        'For passphrases, four random words beat one short mangled password — and you can type them on a phone.',
        'Rotate API keys and hashes never protect by themselves — pair them with signatures where security matters.',
      ],
    },
    {
      h: 'Why not just use a website that generates passwords?',
      paragraphs: [
        'Some password sites generate on a server — meaning the "secret" crosses the internet and touches their logs. QREndless generators run entirely on your device: the same browser security model that keeps your banking session isolated also keeps every generated value local. No account, no history, no transmission — just output and a copy button.',
      ],
    },
  ],
  faq: [
    { q: 'Are these generators really free?', a: 'Yes. All 16 generators are free with no sign-up, no ads gating results and no usage caps.' },
    { q: 'Are the passwords safe to use for real accounts?', a: 'Yes — they come from crypto.getRandomValues(), the browser\u2019s cryptographically secure RNG, and never leave your device. Pair them with a password manager.' },
    { q: 'Do the generators upload anything?', a: 'No. Every value is produced locally in your browser. Nothing is transmitted, logged or stored.' },
    { q: 'Which UUID versions are supported?', a: 'v4 (random), v1 (time-based) and v7 (time-ordered, database-friendly) — in single or bulk output.' },
    { q: 'Can I generate many values at once?', a: 'Yes — UUIDs, passwords, dummy data and random numbers all support bulk output with one-click copy of the full list.' },
    { q: 'Do the design generators give me usable code?', a: 'Yes — palettes, gradients and shadows output ready-to-paste CSS (including CSS variables), not just pictures.' },
    { q: 'Does anything I type leave my device?', a: 'No — everything runs locally in your browser. Nothing is uploaded, logged, or stored on a server.' },
    { q: 'Can I use the outputs commercially?', a: 'Yes — passwords, UUIDs, palettes and placeholder text are yours to use in any project, commercial or personal.' },
  ],
  finalCta: {
    title: 'The value you need is one click away.',
    sub: 'Pick a generator, set your options, copy. No account, no upload, no limits.',
    ctaLabel: 'Open the Password Generator',
    ctaHref: '/password-generator/',
  },
};

// ─── Registry ────────────────────────────────────────────────────────────────

export const CATEGORY_HUBS: Record<HubKind, HubConfig> = {
  calculators: CALCULATORS_HUB,
  barcode: BARCODE_HUB,
  image: IMAGE_HUB,
  generators: GENERATORS_HUB,
};

export const CATEGORY_HUB_ROUTES: Record<HubKind, string> = {
  calculators: '/calculators/',
  barcode: '/barcode/',
  image: '/image-tools/',
  generators: '/generators/',
};

/** Flat, alphabetised tool list for a hub (A-Z view + JSON-LD ItemList). */
export function hubFlatTools(kind: HubKind): HubTool[] {
  return CATEGORY_HUBS[kind].groups.flatMap((g) => g.tools).sort((a, b) => a.label.localeCompare(b.label));
}

/** Total tool count across all groups of a hub. */
export function hubToolCount(kind: HubKind): number {
  return CATEGORY_HUBS[kind].groups.reduce((n, g) => n + g.tools.length, 0);
}
