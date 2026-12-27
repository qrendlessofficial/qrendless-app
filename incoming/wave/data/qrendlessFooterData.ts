export interface FooterNavItem {
  href: string;
  label: string;
  icon: string;
  isHub?: boolean;
}

export interface FooterCategoryItem {
  id: number;
  name: string;
  href: string;
}

export interface FooterBlogItem {
  slug: string;
  title: string;
  desc: string;
  href: string;
  icon: string;
}

export interface FooterGroup {
  key: 'barcode' | 'generators' | 'pdf' | 'calculators' | 'image';
  title: string;
  cap: number;
  unit: string;
  items: FooterNavItem[];
}

export const FOOTER_TOOLS: FooterNavItem[] = [
  { href: '/qr-generator/', label: 'QR Generator', icon: 'QrCode' },
  { href: '/bulk-qr/', label: 'Bulk QR', icon: 'Layers' },
  { href: '/qr-customize/', label: 'Customize', icon: 'Palette' },
  { href: '/qr-scanner/', label: 'Scanner', icon: 'ScanLine' },
  { href: '/qr-enhancer/', label: 'Enhancer', icon: 'Sparkles' },
  { href: '/qr-decoder/', label: 'Decoder', icon: 'Code2' },
  { href: '/qr-expiry-checker/', label: 'Expiry Checker', icon: 'ShieldCheck' },
];

export const FOOTER_CATEGORIES: FooterCategoryItem[] = [
  {
    "id": 1,
    "name": "Communication",
    "href": "/qr-generator/communication/"
  },
  {
    "id": 2,
    "name": "Social Media",
    "href": "/qr-generator/social-media/"
  },
  {
    "id": 3,
    "name": "Payment",
    "href": "/qr-generator/payment/"
  },
  {
    "id": 4,
    "name": "Business & Marketing",
    "href": "/qr-generator/business-marketing/"
  },
  {
    "id": 5,
    "name": "Networking & Identity",
    "href": "/qr-generator/networking-identity/"
  },
  {
    "id": 6,
    "name": "Events & Venues",
    "href": "/qr-generator/events-venues/"
  },
  {
    "id": 7,
    "name": "Education",
    "href": "/qr-generator/education/"
  },
  {
    "id": 8,
    "name": "Health & Emergency Info",
    "href": "/qr-generator/healthcare-wellness/"
  }
];

export const FOOTER_BLOG_POSTS: FooterBlogItem[] = [
  {
    slug: 'how-qr-codes-work',
    title: 'How QR Codes Work',
    desc: 'Learn the science behind QR code scanning and generation',
    href: '/blog/how-qr-codes-work/',
    icon: 'Lightbulb',
  },
  {
    slug: '10-ways-qr-for-business',
    title: '10 Ways to Use QR for Business',
    desc: 'Boost engagement with smart QR strategies',
    href: '/blog/10-ways-qr-for-business/',
    icon: 'Zap',
  },
  {
    slug: 'qr-code-error-correction',
    title: 'QR Code Error Correction',
    desc: 'Understand L, M, Q, H levels for reliable scanning',
    href: '/blog/qr-code-error-correction/',
    icon: 'BookOpen',
  },
  {
    slug: 'is-your-qr-code-secure',
    title: 'Is Your QR Code Secure?',
    desc: 'Best practices for safe QR code sharing',
    href: '/blog/is-your-qr-code-secure/',
    icon: 'Shield',
  },
  {
    slug: 'creative-qr-code-designs',
    title: 'Creative QR Code Designs',
    desc: 'Stand out with branded QR codes that get scanned',
    href: '/blog/creative-qr-code-designs/',
    icon: 'Heart',
  },
];

export const FOOTER_SERVICES: FooterNavItem[] = [
  { href: '/wordpress-plugin/', label: 'WordPress Plugin', icon: 'Globe' },
  { href: '/chrome-extension/', label: 'Chrome Extension', icon: 'Download' },
];

export const FOOTER_LEGAL_LINKS: FooterNavItem[] = [
  { href: '/about/', label: 'About Us', icon: 'Info' },
  { href: '/contact/', label: 'Contact Us', icon: 'Mail' },
  { href: '/privacy/', label: 'Privacy Policy', icon: 'FileText' },
  { href: '/terms/', label: 'Terms of Service', icon: 'Scale' },
  { href: '/disclaimer/', label: 'Disclaimer', icon: 'AlertCircle' },
  { href: '/cookies/', label: 'Cookie Policy', icon: 'Cookie' },
];

export const FOOTER_BOTTOM_LINKS: Array<{ href: string; label: string }> = [
  { href: '/about/', label: 'About' },
  { href: '/contact/', label: 'Contact Us' },
  { href: '/privacy/', label: 'Privacy' },
  { href: '/terms/', label: 'Terms' },
  { href: '/disclaimer/', label: 'Disclaimer' },
  { href: '/cookies/', label: 'Cookies' },
  { href: '/sitemap-page/', label: 'Sitemap' },
];

export const FOOTER_GROUPS: FooterGroup[] = [
  {
    "key": "barcode",
    "title": "Barcode Tools",
    "cap": 10,
    "unit": "barcode tools",
    "items": [
      {
        "href": "/barcode/",
        "label": "Barcode Tools Home",
        "icon": "LayoutGrid",
        "isHub": true
      },
      {
        "href": "/barcode-generator/",
        "label": "Barcode Generator",
        "icon": "Barcode",
        "isHub": false
      },
      {
        "href": "/barcode-scanner/",
        "label": "Barcode Scanner",
        "icon": "ScanLine",
        "isHub": false
      },
      {
        "href": "/barcode-embed/",
        "label": "Barcode Embed Widget",
        "icon": "Code2",
        "isHub": false
      },
      {
        "href": "/barcode-lookup/",
        "label": "Barcode Lookup",
        "icon": "Search",
        "isHub": false
      },
      {
        "href": "/bulk-barcode/",
        "label": "Bulk Barcode Generator",
        "icon": "Layers",
        "isHub": false
      },
      {
        "href": "/barcode-labels/",
        "label": "Barcode Label Generator",
        "icon": "FileDown",
        "isHub": false
      },
      {
        "href": "/check-digit-calculator/",
        "label": "Check Digit Calculator",
        "icon": "Calculator",
        "isHub": false
      },
      {
        "href": "/gs1-prefix-lookup/",
        "label": "GS1 Prefix Lookup",
        "icon": "MapPin",
        "isHub": false
      },
      {
        "href": "/barcode-validator/",
        "label": "Barcode Validator",
        "icon": "ShieldCheck",
        "isHub": false
      },
      {
        "href": "/sscc-generator/",
        "label": "SSCC-18 Generator",
        "icon": "Package",
        "isHub": false
      },
      {
        "href": "/gs1-digital-link/",
        "label": "GS1 Digital Link",
        "icon": "Link2",
        "isHub": false
      },
      {
        "href": "/zpl-generator/",
        "label": "ZPL Generator",
        "icon": "Code2",
        "isHub": false
      },
      {
        "href": "/barcode-verifier/",
        "label": "Barcode Verifier",
        "icon": "Gauge",
        "isHub": false
      }
    ]
  },
  {
    "key": "generators",
    "title": "Generator Tools",
    "cap": 10,
    "unit": "generator tools",
    "items": [
      {
        "href": "/generators/",
        "label": "Generator Tools Home",
        "icon": "LayoutGrid",
        "isHub": true
      },
      {
        "href": "/password-generator/",
        "label": "Password Generator",
        "icon": "KeyRound",
        "isHub": false
      },
      {
        "href": "/passphrase-generator/",
        "label": "Passphrase Generator",
        "icon": "ShieldCheck",
        "isHub": false
      },
      {
        "href": "/uuid-generator/",
        "label": "UUID Generator",
        "icon": "Fingerprint",
        "isHub": false
      },
      {
        "href": "/lorem-ipsum-generator/",
        "label": "Lorem Ipsum",
        "icon": "AlignLeft",
        "isHub": false
      },
      {
        "href": "/color-palette-generator/",
        "label": "Color Palette",
        "icon": "Palette",
        "isHub": false
      },
      {
        "href": "/css-gradient-generator/",
        "label": "CSS Gradient",
        "icon": "Blend",
        "isHub": false
      },
      {
        "href": "/box-shadow-generator/",
        "label": "Box Shadow",
        "icon": "Square",
        "isHub": false
      },
      {
        "href": "/hash-generator/",
        "label": "Hash Generator",
        "icon": "Hash",
        "isHub": false
      },
      {
        "href": "/base64-encoder-decoder/",
        "label": "Base64 Encode/Decode",
        "icon": "Binary",
        "isHub": false
      },
      {
        "href": "/url-encoder-decoder/",
        "label": "URL Encoder",
        "icon": "LinkIcon",
        "isHub": false
      },
      {
        "href": "/slug-generator/",
        "label": "Slug Generator",
        "icon": "Link2",
        "isHub": false
      },
      {
        "href": "/text-case-converter/",
        "label": "Text Case Converter",
        "icon": "Type",
        "isHub": false
      },
      {
        "href": "/dummy-data-generator/",
        "label": "Dummy Data",
        "icon": "Database",
        "isHub": false
      },
      {
        "href": "/robots-txt-generator/",
        "label": "Robots.txt",
        "icon": "Bot",
        "isHub": false
      },
      {
        "href": "/meta-tag-generator/",
        "label": "Meta Tags",
        "icon": "Tag",
        "isHub": false
      }
    ]
  },
  {
    "key": "pdf",
    "title": "PDF Tools",
    "cap": 10,
    "unit": "PDF tools",
    "items": [
      {
        "href": "/pdf/",
        "label": "PDF Tools Home",
        "icon": "FileText",
        "isHub": true
      },
      {
        "href": "/document-scanner/",
        "label": "Document Scanner",
        "icon": "ScanLine",
        "isHub": false
      },
      {
        "href": "/image-to-pdf/",
        "label": "Image to PDF",
        "icon": "Images",
        "isHub": false
      },
      {
        "href": "/pdf-compressor/",
        "label": "PDF Compressor",
        "icon": "Minimize2",
        "isHub": false
      },
      {
        "href": "/pdf-merger/",
        "label": "PDF Merger",
        "icon": "Merge",
        "isHub": false
      },
      {
        "href": "/pdf-splitter/",
        "label": "PDF Splitter",
        "icon": "Scissors",
        "isHub": false
      },
      {
        "href": "/pdf-to-jpg/",
        "label": "PDF to JPG",
        "icon": "FileImage",
        "isHub": false
      },
      {
        "href": "/jpg-to-pdf/",
        "label": "JPG to PDF",
        "icon": "FileText",
        "isHub": false
      },
      {
        "href": "/pdf-rotator/",
        "label": "PDF Rotator",
        "icon": "RotateCw",
        "isHub": false
      },
      {
        "href": "/pdf-to-html/",
        "label": "PDF to HTML",
        "icon": "FileText",
        "isHub": false
      },
      {
        "href": "/html-to-pdf/",
        "label": "HTML to PDF",
        "icon": "Code2",
        "isHub": false
      },
      {
        "href": "/pdf-crop/",
        "label": "PDF Crop",
        "icon": "Crop",
        "isHub": false
      },
      {
        "href": "/pdf-page-remover/",
        "label": "PDF Page Remover",
        "icon": "Trash2",
        "isHub": false
      },
      {
        "href": "/pdf-page-reorder/",
        "label": "PDF Page Reorder",
        "icon": "ArrowUpDown",
        "isHub": false
      },
      {
        "href": "/pdf-watermark/",
        "label": "PDF Watermark",
        "icon": "Droplets",
        "isHub": false
      },
      {
        "href": "/pdf-page-numbers/",
        "label": "PDF Page Numbers",
        "icon": "Hash",
        "isHub": false
      },
      {
        "href": "/pdf-protect/",
        "label": "PDF Protect",
        "icon": "Lock",
        "isHub": false
      },
      {
        "href": "/pdf-unlock/",
        "label": "PDF Unlock",
        "icon": "Unlock",
        "isHub": false
      },
      {
        "href": "/pdf-metadata/",
        "label": "PDF Metadata",
        "icon": "Info",
        "isHub": false
      },
      {
        "href": "/pdf-organizer/",
        "label": "PDF Organizer",
        "icon": "LayoutGrid",
        "isHub": false
      },
      {
        "href": "/pdf-redact/",
        "label": "PDF Redact",
        "icon": "Eraser",
        "isHub": false
      },
      {
        "href": "/pdf-compare/",
        "label": "PDF Compare",
        "icon": "Search",
        "isHub": false
      },
      {
        "href": "/pdf-to-markdown/",
        "label": "PDF to Markdown",
        "icon": "Braces",
        "isHub": false
      },
      {
        "href": "/pdf-extract-pages/",
        "label": "PDF Extract Pages",
        "icon": "FileInput",
        "isHub": false
      },
      {
        "href": "/pdf-add-text/",
        "label": "Add Text to PDF",
        "icon": "Type",
        "isHub": false
      },
      {
        "href": "/pdf-annotate/",
        "label": "PDF Annotate",
        "icon": "Brush",
        "isHub": false
      },
      {
        "href": "/pdf-sign/",
        "label": "PDF Sign",
        "icon": "Fingerprint",
        "isHub": false
      },
      {
        "href": "/pdf-form-filler/",
        "label": "PDF Form Filler",
        "icon": "FileInput",
        "isHub": false
      },
      {
        "href": "/pdf-form-maker/",
        "label": "PDF Form Maker",
        "icon": "LayoutGrid",
        "isHub": false
      },
      {
        "href": "/pdf-add-image/",
        "label": "Add Image to PDF",
        "icon": "Images",
        "isHub": false
      },
      {
        "href": "/pdf-image-extract/",
        "label": "Extract PDF Images",
        "icon": "FileImage",
        "isHub": false
      },
      {
        "href": "/pdf-ocr/",
        "label": "PDF OCR",
        "icon": "Search",
        "isHub": false
      },
      {
        "href": "/pdf-viewer/",
        "label": "PDF Viewer",
        "icon": "ZoomIn",
        "isHub": false
      },
      {
        "href": "/pdf-reader/",
        "label": "PDF Reader",
        "icon": "BookOpen",
        "isHub": false
      },
      {
        "href": "/pdf-edit/",
        "label": "PDF Edit",
        "icon": "Pencil",
        "isHub": false
      },
      {
        "href": "/pdf-flipper/",
        "label": "PDF Flipper",
        "icon": "FlipHorizontal",
        "isHub": false
      },
      {
        "href": "/pdf-bookmarks/",
        "label": "PDF Bookmarks",
        "icon": "BookOpen",
        "isHub": false
      },
      {
        "href": "/pdf-booklet/",
        "label": "PDF Booklet",
        "icon": "Layers",
        "isHub": false
      },
      {
        "href": "/pdf-grayscale/",
        "label": "PDF Grayscale",
        "icon": "Contrast",
        "isHub": false
      },
      {
        "href": "/pdf-header-footer/",
        "label": "PDF Header & Footer",
        "icon": "AlignLeft",
        "isHub": false
      },
      {
        "href": "/pdf-links/",
        "label": "PDF Links",
        "icon": "Link2",
        "isHub": false
      },
      {
        "href": "/pdf-attachments/",
        "label": "PDF Attachments",
        "icon": "Package",
        "isHub": false
      },
      {
        "href": "/pdf-word-count/",
        "label": "PDF Word Count",
        "icon": "Sigma",
        "isHub": false
      },
      {
        "href": "/text-to-pdf/",
        "label": "Text to PDF",
        "icon": "FileCode",
        "isHub": false
      },
      {
        "href": "/blank-pdf/",
        "label": "Blank PDF",
        "icon": "Square",
        "isHub": false
      },
      {
        "href": "/pdf-to-word/",
        "label": "PDF to Word",
        "icon": "FileType",
        "isHub": false
      },
      {
        "href": "/pdf-to-text/",
        "label": "PDF to Text",
        "icon": "FileText",
        "isHub": false
      },
      {
        "href": "/pdf-bates-numbering/",
        "label": "Bates Numbering",
        "icon": "Hash",
        "isHub": false
      },
      {
        "href": "/pdf-background/",
        "label": "PDF Background",
        "icon": "Droplets",
        "isHub": false
      },
      {
        "href": "/pdf-sanitize/",
        "label": "PDF Sanitizer",
        "icon": "Eraser",
        "isHub": false
      }
    ]
  },
  {
    "key": "calculators",
    "title": "Calculator Tools",
    "cap": 10,
    "unit": "calculator tools",
    "items": [
      {
        "href": "/calculators/",
        "label": "Calculator Tools Home",
        "icon": "Calculator",
        "isHub": true
      },
      {
        "href": "/basic-calculator/",
        "label": "Basic Calculator",
        "icon": "Calculator",
        "isHub": false
      },
      {
        "href": "/percentage-calculator/",
        "label": "Percentage Calculator",
        "icon": "Percent",
        "isHub": false
      },
      {
        "href": "/scientific-calculator/",
        "label": "Scientific Calculator",
        "icon": "FunctionSquare",
        "isHub": false
      },
      {
        "href": "/bmi-calculator/",
        "label": "BMI Calculator",
        "icon": "Scale",
        "isHub": false
      },
      {
        "href": "/age-calculator/",
        "label": "Age Calculator",
        "icon": "CalendarDays",
        "isHub": false
      },
      {
        "href": "/loan-calculator/",
        "label": "Loan Calculator",
        "icon": "DollarSign",
        "isHub": false
      },
      {
        "href": "/mortgage-calculator/",
        "label": "Mortgage Calculator",
        "icon": "Landmark",
        "isHub": false
      },
      {
        "href": "/compound-interest-calculator/",
        "label": "Compound Interest",
        "icon": "TrendingUp",
        "isHub": false
      },
      {
        "href": "/tip-calculator/",
        "label": "Tip Calculator",
        "icon": "Receipt",
        "isHub": false
      },
      {
        "href": "/discount-calculator/",
        "label": "Discount Calculator",
        "icon": "BadgePercent",
        "isHub": false
      },
      {
        "href": "/fraction-calculator/",
        "label": "Fraction Calculator",
        "icon": "Divide",
        "isHub": false
      },
      {
        "href": "/gpa-calculator/",
        "label": "GPA Calculator",
        "icon": "GraduationCap",
        "isHub": false
      },
      {
        "href": "/date-calculator/",
        "label": "Date Calculator",
        "icon": "CalendarDays",
        "isHub": false
      },
      {
        "href": "/unit-converter/",
        "label": "Unit Converter",
        "icon": "Ruler",
        "isHub": false
      },
      {
        "href": "/statistics-calculator/",
        "label": "Statistics Calculator",
        "icon": "BarChart3",
        "isHub": false
      },
      {
        "href": "/retirement-calculator/",
        "label": "Retirement Calculator",
        "icon": "PiggyBank",
        "isHub": false
      },
      {
        "href": "/auto-loan-calculator/",
        "label": "Auto Loan Calculator",
        "icon": "Car",
        "isHub": false
      },
      {
        "href": "/salary-calculator/",
        "label": "Salary Calculator",
        "icon": "Wallet",
        "isHub": false
      },
      {
        "href": "/roi-calculator/",
        "label": "ROI Calculator",
        "icon": "TrendingUp",
        "isHub": false
      },
      {
        "href": "/income-calculator/",
        "label": "Income Tax Calculator",
        "icon": "Receipt",
        "isHub": false
      },
      {
        "href": "/sales-tax-calculator/",
        "label": "Sales Tax Calculator",
        "icon": "BadgePercent",
        "isHub": false
      },
      {
        "href": "/markup-calculator/",
        "label": "Markup Calculator",
        "icon": "Tag",
        "isHub": false
      },
      {
        "href": "/square-footage-calculator/",
        "label": "Square Footage",
        "icon": "Ruler",
        "isHub": false
      },
      {
        "href": "/concrete-calculator/",
        "label": "Concrete Calculator",
        "icon": "Hammer",
        "isHub": false
      },
      {
        "href": "/quadratic-equation-calculator/",
        "label": "Quadratic Equation",
        "icon": "FunctionSquare",
        "isHub": false
      },
      {
        "href": "/time-card-calculator/",
        "label": "Time Card Calculator",
        "icon": "Clock",
        "isHub": false
      },
      {
        "href": "/fuel-cost-calculator/",
        "label": "Fuel Cost Calculator",
        "icon": "Fuel",
        "isHub": false
      },
      {
        "href": "/401k-calculator/",
        "label": "401K Calculator",
        "icon": "Briefcase",
        "isHub": false
      },
      {
        "href": "/amortization-calculator/",
        "label": "Amortization Calculator",
        "icon": "Table2",
        "isHub": false
      },
      {
        "href": "/annuity-calculator/",
        "label": "Annuity Calculator",
        "icon": "Repeat",
        "isHub": false
      },
      {
        "href": "/annuity-payout-calculator/",
        "label": "Annuity Payout Calculator",
        "icon": "CalendarDays",
        "isHub": false
      },
      {
        "href": "/apr-calculator/",
        "label": "APR Calculator",
        "icon": "BadgePercent",
        "isHub": false
      },
      {
        "href": "/area-calculator/",
        "label": "Area Calculator",
        "icon": "Crop",
        "isHub": false
      },
      {
        "href": "/auto-lease-calculator/",
        "label": "Auto Lease Calculator",
        "icon": "Car",
        "isHub": false
      },
      {
        "href": "/average-return-calculator/",
        "label": "Average Return Calculator",
        "icon": "BarChart3",
        "isHub": false
      },
      {
        "href": "/bandwidth-calculator/",
        "label": "Bandwidth Calculator",
        "icon": "Wifi",
        "isHub": false
      },
      {
        "href": "/big-number-calculator/",
        "label": "Big Number Calculator",
        "icon": "Hash",
        "isHub": false
      },
      {
        "href": "/binary-calculator/",
        "label": "Binary Calculator",
        "icon": "Binary",
        "isHub": false
      },
      {
        "href": "/boat-loan-calculator/",
        "label": "Boat Loan Calculator",
        "icon": "Car",
        "isHub": false
      },
      {
        "href": "/bond-calculator/",
        "label": "Bond Calculator",
        "icon": "ScrollText",
        "isHub": false
      },
      {
        "href": "/btu-calculator/",
        "label": "BTU Calculator",
        "icon": "Thermometer",
        "isHub": false
      },
      {
        "href": "/budget-calculator/",
        "label": "Budget Calculator",
        "icon": "Wallet",
        "isHub": false
      },
      {
        "href": "/business-loan-calculator/",
        "label": "Business Loan Calculator",
        "icon": "Building",
        "isHub": false
      },
      {
        "href": "/canadian-mortgage-calculator/",
        "label": "Canadian Mortgage Calculator",
        "icon": "Building2",
        "isHub": false
      },
      {
        "href": "/cash-back-or-low-interest-calculator/",
        "label": "Cash Back or Low Interest Calculator",
        "icon": "BadgePercent",
        "isHub": false
      },
      {
        "href": "/cd-calculator/",
        "label": "CD Calculator",
        "icon": "Archive",
        "isHub": false
      },
      {
        "href": "/circle-calculator/",
        "label": "Circle Calculator",
        "icon": "Circle",
        "isHub": false
      },
      {
        "href": "/college-cost-calculator/",
        "label": "College Cost Calculator",
        "icon": "BookOpen",
        "isHub": false
      },
      {
        "href": "/commission-calculator/",
        "label": "Commission Calculator",
        "icon": "ShoppingBag",
        "isHub": false
      },
      {
        "href": "/confidence-interval-calculator/",
        "label": "Confidence Interval Calculator",
        "icon": "SlidersHorizontal",
        "isHub": false
      },
      {
        "href": "/credit-card-calculator/",
        "label": "Credit Card Calculator",
        "icon": "CreditCard",
        "isHub": false
      },
      {
        "href": "/credit-card-payoff-calculator/",
        "label": "Credit Cards Payoff Calculator",
        "icon": "CalendarRange",
        "isHub": false
      },
      {
        "href": "/currency-calculator/",
        "label": "Currency Calculator",
        "icon": "ArrowRightLeft",
        "isHub": false
      },
      {
        "href": "/day-counter/",
        "label": "Day Counter",
        "icon": "CalendarDays",
        "isHub": false
      },
      {
        "href": "/day-of-the-week-calculator/",
        "label": "Day of the Week Calculator",
        "icon": "CalendarDays",
        "isHub": false
      },
      {
        "href": "/debt-consolidation-calculator/",
        "label": "Debt Consolidation Calculator",
        "icon": "Merge",
        "isHub": false
      },
      {
        "href": "/debt-payoff-calculator/",
        "label": "Debt Payoff Calculator",
        "icon": "TrendingDown",
        "isHub": false
      },
      {
        "href": "/debt-ratio-calculator/",
        "label": "Debt-to-Income Ratio Calculator",
        "icon": "Scale",
        "isHub": false
      },
      {
        "href": "/density-calculator/",
        "label": "Density Calculator",
        "icon": "Beaker",
        "isHub": false
      },
      {
        "href": "/depreciation-calculator/",
        "label": "Depreciation Calculator",
        "icon": "Factory",
        "isHub": false
      },
      {
        "href": "/dew-point-calculator/",
        "label": "Dew Point Calculator",
        "icon": "Droplets",
        "isHub": false
      },
      {
        "href": "/dice-roller/",
        "label": "Dice Roller",
        "icon": "Gamepad2",
        "isHub": false
      },
      {
        "href": "/distance-calculator/",
        "label": "Distance Calculator",
        "icon": "MapPin",
        "isHub": false
      },
      {
        "href": "/down-payment-calculator/",
        "label": "Down Payment Calculator",
        "icon": "PiggyBank",
        "isHub": false
      },
      {
        "href": "/electricity-calculator/",
        "label": "Electricity Calculator",
        "icon": "Lightbulb",
        "isHub": false
      },
      {
        "href": "/engine-horsepower-calculator/",
        "label": "Engine Horsepower Calculator",
        "icon": "Wrench",
        "isHub": false
      },
      {
        "href": "/estate-tax-calculator/",
        "label": "Estate Tax Calculator",
        "icon": "FileText",
        "isHub": false
      },
      {
        "href": "/exponent-calculator/",
        "label": "Exponent Calculator",
        "icon": "FunctionSquare",
        "isHub": false
      },
      {
        "href": "/factor-calculator/",
        "label": "Factor Calculator",
        "icon": "Grid3X3",
        "isHub": false
      },
      {
        "href": "/fha-loan-calculator/",
        "label": "FHA Loan Calculator",
        "icon": "Landmark",
        "isHub": false
      },
      {
        "href": "/finance-calculator/",
        "label": "Finance Calculator",
        "icon": "Calculator",
        "isHub": false
      },
      {
        "href": "/future-value-calculator/",
        "label": "Future Value Calculator",
        "icon": "ArrowUp",
        "isHub": false
      },
      {
        "href": "/gas-mileage-calculator/",
        "label": "Gas Mileage Calculator",
        "icon": "Fuel",
        "isHub": false
      },
      {
        "href": "/gdp-calculator/",
        "label": "GDP Calculator",
        "icon": "Activity",
        "isHub": false
      },
      {
        "href": "/golf-handicap-calculator/",
        "label": "Golf Handicap Calculator",
        "icon": "CircleDot",
        "isHub": false
      },
      {
        "href": "/grade-calculator/",
        "label": "Grade Calculator",
        "icon": "Award",
        "isHub": false
      },
      {
        "href": "/gravel-calculator/",
        "label": "Gravel Calculator",
        "icon": "Truck",
        "isHub": false
      },
      {
        "href": "/gcf-calculator/",
        "label": "Greatest Common Factor Calculator",
        "icon": "GitCompare",
        "isHub": false
      },
      {
        "href": "/half-life-calculator/",
        "label": "Half-Life Calculator",
        "icon": "Atom",
        "isHub": false
      },
      {
        "href": "/heat-index-calculator/",
        "label": "Heat Index Calculator",
        "icon": "Sun",
        "isHub": false
      },
      {
        "href": "/height-calculator/",
        "label": "Height Calculator",
        "icon": "Maximize2",
        "isHub": false
      },
      {
        "href": "/heloc-calculator/",
        "label": "HELOC Calculator",
        "icon": "Wallet",
        "isHub": false
      },
      {
        "href": "/hex-calculator/",
        "label": "Hex Calculator",
        "icon": "Code2",
        "isHub": false
      },
      {
        "href": "/home-equity-loan-calculator/",
        "label": "Home Equity Loan Calculator",
        "icon": "Home",
        "isHub": false
      },
      {
        "href": "/horsepower-calculator/",
        "label": "Horsepower Calculator",
        "icon": "Settings",
        "isHub": false
      },
      {
        "href": "/hours-calculator/",
        "label": "Hours Calculator",
        "icon": "Hourglass",
        "isHub": false
      },
      {
        "href": "/house-affordability-calculator/",
        "label": "House Affordability Calculator",
        "icon": "Home",
        "isHub": false
      },
      {
        "href": "/inflation-calculator/",
        "label": "Inflation Calculator",
        "icon": "Activity",
        "isHub": false
      },
      {
        "href": "/interest-calculator/",
        "label": "Interest Calculator",
        "icon": "Coins",
        "isHub": false
      },
      {
        "href": "/interest-rate-calculator/",
        "label": "Interest Rate Calculator",
        "icon": "Percent",
        "isHub": false
      },
      {
        "href": "/investment-calculator/",
        "label": "Investment Calculator",
        "icon": "TrendingUp",
        "isHub": false
      },
      {
        "href": "/ip-subnet-calculator/",
        "label": "IP Subnet Calculator",
        "icon": "Network",
        "isHub": false
      },
      {
        "href": "/ira-calculator/",
        "label": "IRA Calculator",
        "icon": "Landmark",
        "isHub": false
      },
      {
        "href": "/irr-calculator/",
        "label": "IRR Calculator",
        "icon": "LineChart",
        "isHub": false
      },
      {
        "href": "/lease-calculator/",
        "label": "Lease Calculator",
        "icon": "ClipboardList",
        "isHub": false
      },
      {
        "href": "/lcm-calculator/",
        "label": "Least Common Multiple Calculator",
        "icon": "Combine",
        "isHub": false
      },
      {
        "href": "/log-calculator/",
        "label": "Log Calculator",
        "icon": "Sigma",
        "isHub": false
      },
      {
        "href": "/long-division-calculator/",
        "label": "Long Division Calculator",
        "icon": "Divide",
        "isHub": false
      },
      {
        "href": "/margin-calculator/",
        "label": "Margin Calculator",
        "icon": "Scale",
        "isHub": false
      },
      {
        "href": "/mass-calculator/",
        "label": "Mass Calculator",
        "icon": "Weight",
        "isHub": false
      },
      {
        "href": "/matrix-calculator/",
        "label": "Matrix Calculator",
        "icon": "Sliders",
        "isHub": false
      },
      {
        "href": "/mean-median-mode-calculator/",
        "label": "Mean, Median, Mode, Range Calculator",
        "icon": "BarChart3",
        "isHub": false
      },
      {
        "href": "/mileage-calculator/",
        "label": "Mileage Calculator",
        "icon": "Route",
        "isHub": false
      },
      {
        "href": "/molarity-calculator/",
        "label": "Molarity Calculator",
        "icon": "FlaskConical",
        "isHub": false
      },
      {
        "href": "/molecular-weight-calculator/",
        "label": "Molecular Weight Calculator",
        "icon": "Pipette",
        "isHub": false
      },
      {
        "href": "/mortgage-payoff-calculator/",
        "label": "Mortgage Payoff Calculator",
        "icon": "TrendingDown",
        "isHub": false
      },
      {
        "href": "/mortgage-calculator-uk/",
        "label": "UK Mortgage Calculator",
        "icon": "House",
        "isHub": false
      },
      {
        "href": "/mulch-calculator/",
        "label": "Mulch Calculator",
        "icon": "Leaf",
        "isHub": false
      },
      {
        "href": "/mutual-fund-calculator/",
        "label": "Mutual Fund Calculator",
        "icon": "Boxes",
        "isHub": false
      },
      {
        "href": "/number-sequence-calculator/",
        "label": "Number Sequence Calculator",
        "icon": "ListOrdered",
        "isHub": false
      },
      {
        "href": "/ohms-law-calculator/",
        "label": "Ohm's Law Calculator",
        "icon": "Gauge",
        "isHub": false
      },
      {
        "href": "/payback-period-calculator/",
        "label": "Payback Period Calculator",
        "icon": "Hourglass",
        "isHub": false
      },
      {
        "href": "/payment-calculator/",
        "label": "Payment Calculator",
        "icon": "Receipt",
        "isHub": false
      },
      {
        "href": "/pension-calculator/",
        "label": "Pension Calculator",
        "icon": "Award",
        "isHub": false
      },
      {
        "href": "/percent-error-calculator/",
        "label": "Percent Error Calculator",
        "icon": "PercentCircle",
        "isHub": false
      },
      {
        "href": "/permutation-combination-calculator/",
        "label": "Permutation and Combination Calculator",
        "icon": "Columns2",
        "isHub": false
      },
      {
        "href": "/p-value-calculator/",
        "label": "P-Value Calculator",
        "icon": "PercentCircle",
        "isHub": false
      },
      {
        "href": "/personal-loan-calculator/",
        "label": "Personal Loan Calculator",
        "icon": "Banknote",
        "isHub": false
      },
      {
        "href": "/present-value-calculator/",
        "label": "Present Value Calculator",
        "icon": "Coins",
        "isHub": false
      },
      {
        "href": "/probability-calculator/",
        "label": "Probability Calculator",
        "icon": "Sparkles",
        "isHub": false
      },
      {
        "href": "/pythagorean-theorem-calculator/",
        "label": "Pythagorean Theorem Calculator",
        "icon": "Square",
        "isHub": false
      },
      {
        "href": "/random-number-generator/",
        "label": "Random Number Generator",
        "icon": "Shuffle",
        "isHub": false
      },
      {
        "href": "/ratio-calculator/",
        "label": "Ratio Calculator",
        "icon": "SplitSquareHorizontal",
        "isHub": false
      },
      {
        "href": "/real-estate-calculator/",
        "label": "Real Estate Calculator",
        "icon": "House",
        "isHub": false
      },
      {
        "href": "/refinance-calculator/",
        "label": "Refinance Calculator",
        "icon": "RefreshCw",
        "isHub": false
      },
      {
        "href": "/rent-calculator/",
        "label": "Rent Calculator",
        "icon": "Building2",
        "isHub": false
      },
      {
        "href": "/rent-vs-buy-calculator/",
        "label": "Rent vs. Buy Calculator",
        "icon": "ArrowLeftRight",
        "isHub": false
      },
      {
        "href": "/rental-property-calculator/",
        "label": "Rental Property Calculator",
        "icon": "Warehouse",
        "isHub": false
      },
      {
        "href": "/repayment-calculator/",
        "label": "Repayment Calculator",
        "icon": "RefreshCcw",
        "isHub": false
      },
      {
        "href": "/resistor-calculator/",
        "label": "Resistor Color Code Calculator",
        "icon": "Sliders",
        "isHub": false
      },
      {
        "href": "/right-triangle-calculator/",
        "label": "Right Triangle Calculator",
        "icon": "Ruler",
        "isHub": false
      },
      {
        "href": "/rmd-calculator/",
        "label": "RMD Calculator",
        "icon": "Table2",
        "isHub": false
      },
      {
        "href": "/roman-numeral-converter/",
        "label": "Roman Numeral Converter",
        "icon": "Languages",
        "isHub": false
      },
      {
        "href": "/roofing-calculator/",
        "label": "Roofing Calculator",
        "icon": "HardHat",
        "isHub": false
      },
      {
        "href": "/root-calculator/",
        "label": "Root Calculator",
        "icon": "Spline",
        "isHub": false
      },
      {
        "href": "/roth-ira-calculator/",
        "label": "Roth IRA Calculator",
        "icon": "ShieldCheck",
        "isHub": false
      },
      {
        "href": "/rounding-calculator/",
        "label": "Rounding Calculator",
        "icon": "CircleDot",
        "isHub": false
      },
      {
        "href": "/sample-size-calculator/",
        "label": "Sample Size Calculator",
        "icon": "Scan",
        "isHub": false
      },
      {
        "href": "/savings-calculator/",
        "label": "Savings Calculator",
        "icon": "PiggyBank",
        "isHub": false
      },
      {
        "href": "/scientific-notation-calculator/",
        "label": "Scientific Notation Calculator",
        "icon": "Type",
        "isHub": false
      },
      {
        "href": "/shoe-size-conversion/",
        "label": "Shoe Size Conversion",
        "icon": "ShoppingBag",
        "isHub": false
      },
      {
        "href": "/simple-interest-calculator/",
        "label": "Simple Interest Calculator",
        "icon": "DollarSign",
        "isHub": false
      },
      {
        "href": "/sleep-calculator/",
        "label": "Sleep Calculator",
        "icon": "Moon",
        "isHub": false
      },
      {
        "href": "/slope-calculator/",
        "label": "Slope Calculator",
        "icon": "TrendingUp",
        "isHub": false
      },
      {
        "href": "/social-security-calculator/",
        "label": "Social Security Calculator",
        "icon": "Users",
        "isHub": false
      },
      {
        "href": "/speed-calculator/",
        "label": "Speed Calculator",
        "icon": "Zap",
        "isHub": false
      },
      {
        "href": "/stair-calculator/",
        "label": "Stair Calculator",
        "icon": "MoveVertical",
        "isHub": false
      },
      {
        "href": "/student-loan-calculator/",
        "label": "Student Loan Calculator",
        "icon": "GraduationCap",
        "isHub": false
      },
      {
        "href": "/surface-area-calculator/",
        "label": "Surface Area Calculator",
        "icon": "Layers",
        "isHub": false
      },
      {
        "href": "/tile-calculator/",
        "label": "Tile Calculator",
        "icon": "LayoutGrid",
        "isHub": false
      },
      {
        "href": "/time-calculator/",
        "label": "Time Calculator",
        "icon": "Clock",
        "isHub": false
      },
      {
        "href": "/time-duration-calculator/",
        "label": "Time Duration Calculator",
        "icon": "CalendarRange",
        "isHub": false
      },
      {
        "href": "/time-zone-calculator/",
        "label": "Time Zone Calculator",
        "icon": "Globe",
        "isHub": false
      },
      {
        "href": "/tire-size-calculator/",
        "label": "Tire Size Calculator",
        "icon": "Circle",
        "isHub": false
      },
      {
        "href": "/triangle-calculator/",
        "label": "Triangle Calculator",
        "icon": "Shapes",
        "isHub": false
      },
      {
        "href": "/va-mortgage-calculator/",
        "label": "VA Mortgage Calculator",
        "icon": "Shield",
        "isHub": false
      },
      {
        "href": "/vat-calculator/",
        "label": "VAT Calculator",
        "icon": "Stamp",
        "isHub": false
      },
      {
        "href": "/voltage-drop-calculator/",
        "label": "Voltage Drop Calculator",
        "icon": "Zap",
        "isHub": false
      },
      {
        "href": "/volume-calculator/",
        "label": "Volume Calculator",
        "icon": "Package",
        "isHub": false
      },
      {
        "href": "/weight-calculator/",
        "label": "Weight Calculator",
        "icon": "Scale",
        "isHub": false
      },
      {
        "href": "/wind-chill-calculator/",
        "label": "Wind Chill Calculator",
        "icon": "Cloud",
        "isHub": false
      },
      {
        "href": "/z-score-calculator/",
        "label": "Z-score Calculator",
        "icon": "Gauge",
        "isHub": false
      }
    ]
  },
  {
    "key": "image",
    "title": "Image Tools",
    "cap": 10,
    "unit": "image tools",
    "items": [
      {
        "href": "/image-tools/",
        "label": "Image Tools Home",
        "icon": "LayoutGrid",
        "isHub": true
      },
      {
        "href": "/image-resizer/",
        "label": "Image Resizer",
        "icon": "Maximize",
        "isHub": false
      },
      {
        "href": "/image-compressor/",
        "label": "Image Compressor",
        "icon": "Gauge",
        "isHub": false
      },
      {
        "href": "/image-converter/",
        "label": "Image Converter",
        "icon": "ArrowRightLeft",
        "isHub": false
      },
      {
        "href": "/image-cropper/",
        "label": "Image Cropper",
        "icon": "Crop",
        "isHub": false
      },
      {
        "href": "/image-rotator/",
        "label": "Image Rotator",
        "icon": "RotateCw",
        "isHub": false
      },
      {
        "href": "/image-flipper/",
        "label": "Image Flipper",
        "icon": "FlipHorizontal",
        "isHub": false
      },
      {
        "href": "/bulk-image-resizer/",
        "label": "Bulk Image Resizer",
        "icon": "Images",
        "isHub": false
      },
      {
        "href": "/image-to-pixel/",
        "label": "Pixel Art Converter",
        "icon": "Grid3x3",
        "isHub": false
      },
      {
        "href": "/image-to-bw/",
        "label": "B&W Converter",
        "icon": "Contrast",
        "isHub": false
      },
      {
        "href": "/image-to-blur/",
        "label": "Image Blur",
        "icon": "Aperture",
        "isHub": false
      },
      {
        "href": "/image-upscaler/",
        "label": "Image Upscaler",
        "icon": "ZoomIn",
        "isHub": false
      },
      {
        "href": "/image-to-oil-painting/",
        "label": "Oil Painting",
        "icon": "Brush",
        "isHub": false
      },
      {
        "href": "/book-cover-designer/",
        "label": "Book Cover Designer",
        "icon": "BookOpen",
        "isHub": false
      },
      {
        "href": "/image-to-pdf/",
        "label": "Image to PDF",
        "icon": "FileText",
        "isHub": false
      },
      {
        "href": "/image-watermark/",
        "label": "Watermark",
        "icon": "Type",
        "isHub": false
      },
      {
        "href": "/image-border/",
        "label": "Image Border",
        "icon": "Square",
        "isHub": false
      },
      {
        "href": "/image-color-picker/",
        "label": "Color Picker",
        "icon": "Pipette",
        "isHub": false
      },
      {
        "href": "/image-combiner/",
        "label": "Image Combiner",
        "icon": "Layers",
        "isHub": false
      },
      {
        "href": "/image-collage/",
        "label": "Image Collage",
        "icon": "LayoutGrid",
        "isHub": false
      },
      {
        "href": "/image-splitter/",
        "label": "Image Splitter",
        "icon": "Grid3x3",
        "isHub": false
      },
      {
        "href": "/image-exif-remover/",
        "label": "EXIF Remover",
        "icon": "ShieldCheck",
        "isHub": false
      },
      {
        "href": "/image-exif-viewer/",
        "label": "EXIF Viewer",
        "icon": "Camera",
        "isHub": false
      }
    ]
  }
];
