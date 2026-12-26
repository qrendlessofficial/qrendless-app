/**
 * Unified instant tool search — ONE searchable index for every tool on the
 * site across ALL categories (QR, Barcode, Calculators, Image, Generators,
 * PDF, Design, hub pages).
 *
 * Consumers:
 *  - src/components/shared/ToolSearch.tsx  (global ⌘K search dialog in SiteNav)
 *  - src/components/qr/SingleCategoryGrid.tsx (QR search box also finds any tool)
 *
 * Design goals:
 *  - 100% client-side, zero network — instant results (<1ms for ~270 entries).
 *  - Smart matching: whole-name, word-start, substring, slug, synonym keywords
 *    and multi-word queries ("pdf merge", "resize image", "shrink pdf").
 *  - ADD-ONLY to the site: no existing listing/SEO/nav code is touched.
 */

import { NEW_CALCULATORS } from '@/lib/calculator-catalog';

// ─── Types ─────────────────────────────────────────────────────────────────────

export type ToolCategory =
  | 'qr'
  | 'barcode'
  | 'calculators'
  | 'image'
  | 'generators'
  | 'pdf'
  | 'design'
  | 'more';

export interface SearchableTool {
  /** Display name, e.g. "Merge PDF" */
  name: string;
  /** Canonical site path (trailing slash), e.g. "/pdf-merger/" */
  path: string;
  category: ToolCategory;
  /** Short one-line description (optional). */
  blurb?: string;
  /** Extra synonym keywords — space separated, lowercase. */
  keywords?: string;
  /** Featured in the empty-state "Popular tools" view of the search dialog. */
  hot?: boolean;
}

export const TOOL_CATEGORY_LABELS: Record<ToolCategory, string> = {
  qr: 'QR Tools',
  barcode: 'Barcode Tools',
  calculators: 'Calculators',
  image: 'Image Tools',
  generators: 'Generators',
  pdf: 'PDF Tools',
  design: 'Design',
  more: 'More',
};

// ─── Curated entries (hand-written names + keywords for precision) ─────────────

const QR_TOOLS: SearchableTool[] = [
  { name: 'QR Code Generator', path: '/qr-generator/', category: 'qr', blurb: 'Create QR codes for URL, WiFi, vCard, UPI, email and 1,400+ more types.', keywords: 'create make generate qr code url wifi vcard upi email sms link', hot: true },
  { name: 'Bulk QR Generator', path: '/bulk-qr/', category: 'qr', blurb: 'Generate hundreds of QR codes at once from a list or CSV.', keywords: 'mass batch multiple many csv list qr codes generate' },
  { name: 'Customize QR Code', path: '/qr-customize/', category: 'qr', blurb: 'Style your QR with colors, gradients, logo and frames.', keywords: 'style logo color gradient design frame dots rounded qr' },
  { name: 'QR Scanner', path: '/qr-scanner/', category: 'qr', blurb: 'Scan QR codes with your camera or from an image.', keywords: 'scan read camera webcam decode qr' },
  { name: 'QR Enhancer', path: '/qr-enhancer/', category: 'qr', blurb: 'Fix damaged, low-quality or hard-to-scan QR codes.', keywords: 'fix repair improve restore quality unscannable qr' },
  { name: 'QR Decoder', path: '/qr-decoder/', category: 'qr', blurb: 'Decode QR codes from uploaded images — no camera needed.', keywords: 'decode read extract image upload qr' },
  { name: 'QR Expiry Checker', path: '/qr-expiry-checker/', category: 'qr', blurb: 'Check if a dynamic QR code is still active and where it points.', keywords: 'check expire dynamic active redirect qr' },
];

const BARCODE_TOOLS: SearchableTool[] = [
  { name: 'Barcode Generator', path: '/barcode-generator/', category: 'barcode', blurb: 'Create EAN, UPC, Code 128, QR and 100+ barcode symbologies.', keywords: 'create make generate barcode ean upc code128 code39 itf gtin', hot: true },
  { name: 'Barcode Scanner', path: '/barcode-scanner/', category: 'barcode', blurb: 'Scan barcodes with camera, upload, URL or keyboard-wedge input.', keywords: 'scan read decode camera upload barcode bulk' },
  { name: 'Barcode Billing Scanner', path: '/barcode-billing-scanner/', category: 'barcode', blurb: 'Scan products and build bills fast — shop billing mode.', keywords: 'pos billing shop store cart products scan' },
  { name: 'Document Scanner', path: '/document-scanner/', category: 'barcode', blurb: 'Scan documents with the camera and save clean PDFs.', keywords: 'scan document paper pdf camera contract' },
  { name: 'Barcode Enhancer', path: '/barcode-enhancer/', category: 'barcode', blurb: 'Improve damaged or blurry barcodes so scanners read them again.', keywords: 'fix repair improve quality blurry damaged barcode' },
  { name: 'Barcode Embed', path: '/barcode-embed/', category: 'barcode', blurb: 'Embed live barcodes into any website or blog with one snippet.', keywords: 'embed website html blog iframe widget barcode' },
  { name: 'Barcode Lookup', path: '/barcode-lookup/', category: 'barcode', blurb: 'Look up product information from a barcode number (GTIN/EAN/UPC).', keywords: 'lookup product information gtin ean upc search' },
  { name: 'Bulk Barcode Generator', path: '/bulk-barcode/', category: 'barcode', blurb: 'Generate thousands of barcodes at once from a list.', keywords: 'mass batch multiple many list barcodes generate' },
  { name: 'Barcode Labels', path: '/barcode-labels/', category: 'barcode', blurb: 'Design and print barcode label sheets with layouts.', keywords: 'print label sheet sticker layout barcode' },
  { name: 'Check Digit Calculator', path: '/check-digit-calculator/', category: 'barcode', blurb: 'Calculate and verify GS1 check digits for barcode numbers.', keywords: 'check digit validate gs1 gtin calculate' },
  { name: 'GS1 Prefix Lookup', path: '/gs1-prefix-lookup/', category: 'barcode', blurb: 'Find the country / company behind a GS1 barcode prefix.', keywords: 'gs1 prefix country company lookup origin' },
  { name: 'Barcode Validator', path: '/barcode-validator/', category: 'barcode', blurb: 'Validate barcode numbers and their check digits.', keywords: 'validate verify check digit correct barcode' },
  { name: 'SSCC Generator', path: '/sscc-generator/', category: 'barcode', blurb: 'Generate SSCC logistics labels for shipping containers.', keywords: 'sscc logistics shipping container pallet label' },
  { name: 'GS1 Digital Link', path: '/gs1-digital-link/', category: 'barcode', blurb: 'Build GS1 Digital Link URIs and QR codes for products.', keywords: 'gs1 digital link uri web qr product' },
  { name: 'ZPL Generator', path: '/zpl-generator/', category: 'barcode', blurb: 'Create ZPL commands for Zebra label printers.', keywords: 'zpl zebra printer label command thermal' },
  { name: 'Barcode Verifier', path: '/barcode-verifier/', category: 'barcode', blurb: 'Verify printed barcode quality grades with analysis.', keywords: 'verify grade quality iso print analysis barcode' },
];

const BASE_CALCULATORS: SearchableTool[] = [
  { name: 'Basic Calculator', path: '/basic-calculator/', category: 'calculators', blurb: 'Simple everyday math calculator.', keywords: 'simple math arithmetic add subtract multiply divide', hot: true },
  { name: 'Percentage Calculator', path: '/percentage-calculator/', category: 'calculators', blurb: 'Percent of a number, increase, decrease and more.', keywords: 'percent increase decrease change of', hot: true },
  { name: 'Scientific Calculator', path: '/scientific-calculator/', category: 'calculators', blurb: 'Trig, logs, powers and constants in one calculator.', keywords: 'scientific sin cos tan log sqrt trigonometry' },
  { name: 'BMI Calculator', path: '/bmi-calculator/', category: 'calculators', blurb: 'Body Mass Index with healthy range guidance.', keywords: 'bmi body mass index weight height health', hot: true },
  { name: 'Age Calculator', path: '/age-calculator/', category: 'calculators', blurb: 'Exact age in years, months, days from a birth date.', keywords: 'age birthday birth date years months days dob', hot: true },
  { name: 'Loan Calculator', path: '/loan-calculator/', category: 'calculators', blurb: 'Monthly payment, total interest and payoff for any loan.', keywords: 'loan emi monthly payment interest bank', hot: true },
  { name: 'Mortgage Calculator', path: '/mortgage-calculator/', category: 'calculators', blurb: 'Home loan payments with taxes, insurance and amortization.', keywords: 'mortgage home house loan payment amortization', hot: true },
  { name: 'Compound Interest Calculator', path: '/compound-interest-calculator/', category: 'calculators', blurb: 'Growth of savings or investments with compounding.', keywords: 'compound interest investment savings growth' },
  { name: 'Tip Calculator', path: '/tip-calculator/', category: 'calculators', blurb: 'Tip amount and bill split per person.', keywords: 'tip gratuity restaurant bill split' },
  { name: 'Discount Calculator', path: '/discount-calculator/', category: 'calculators', blurb: 'Sale price after percent-off discounts.', keywords: 'discount sale off price save' },
  { name: 'Fraction Calculator', path: '/fraction-calculator/', category: 'calculators', blurb: 'Add, subtract, multiply and simplify fractions.', keywords: 'fraction simplify add subtract multiply' },
  { name: 'GPA Calculator', path: '/gpa-calculator/', category: 'calculators', blurb: 'Grade point average from courses and credits.', keywords: 'gpa grade point average college school' },
  { name: 'Date Calculator', path: '/date-calculator/', category: 'calculators', blurb: 'Days between dates, add or subtract days.', keywords: 'date days between add subtract duration' },
  { name: 'Unit Converter', path: '/unit-converter/', category: 'calculators', blurb: 'Convert length, weight, temperature, volume and more.', keywords: 'unit convert length weight temperature volume metric' },
  { name: 'Statistics Calculator', path: '/statistics-calculator/', category: 'calculators', blurb: 'Mean, median, mode, std-dev and quartiles.', keywords: 'statistics mean median mode standard deviation average' },
  { name: 'Retirement Calculator', path: '/retirement-calculator/', category: 'calculators', blurb: 'Plan retirement savings and income targets.', keywords: 'retirement savings pension plan 401k' },
  { name: 'Auto Loan Calculator', path: '/auto-loan-calculator/', category: 'calculators', blurb: 'Car loan payment with trade-in and taxes.', keywords: 'car auto vehicle loan payment finance' },
  { name: 'Salary Calculator', path: '/salary-calculator/', category: 'calculators', blurb: 'Convert salary between hourly, monthly and yearly.', keywords: 'salary hourly yearly monthly pay wage' },
  { name: 'ROI Calculator', path: '/roi-calculator/', category: 'calculators', blurb: 'Return on investment with annualized ROI.', keywords: 'roi return investment profit annualized' },
  { name: 'Income Calculator', path: '/income-calculator/', category: 'calculators', blurb: 'Take-home pay after taxes and deductions.', keywords: 'income take home paycheck tax salary' },
  { name: 'Sales Tax Calculator', path: '/sales-tax-calculator/', category: 'calculators', blurb: 'Add or remove sales tax from any price.', keywords: 'sales tax vat gst price add remove' },
  { name: 'Markup Calculator', path: '/markup-calculator/', category: 'calculators', blurb: 'Selling price, margin and markup for products.', keywords: 'markup margin price profit selling cost' },
  { name: 'Square Footage Calculator', path: '/square-footage-calculator/', category: 'calculators', blurb: 'Area of rooms and houses in sq ft / sq m.', keywords: 'square footage area room house feet meter' },
  { name: 'Concrete Calculator', path: '/concrete-calculator/', category: 'calculators', blurb: 'Concrete volume for slabs, footings and columns.', keywords: 'concrete cement slab volume bags construction' },
  { name: 'Quadratic Equation Calculator', path: '/quadratic-equation-calculator/', category: 'calculators', blurb: 'Solve ax²+bx+c=0 with steps and discriminant.', keywords: 'quadratic equation roots solve discriminant' },
  { name: 'Time Card Calculator', path: '/time-card-calculator/', category: 'calculators', blurb: 'Work hours with breaks and overtime pay.', keywords: 'time card work hours overtime timesheet payroll' },
  { name: 'Fuel Cost Calculator', path: '/fuel-cost-calculator/', category: 'calculators', blurb: 'Trip fuel cost from distance, mileage and price.', keywords: 'fuel petrol gas cost trip distance mileage' },
];

const IMAGE_TOOLS: SearchableTool[] = [
  { name: 'Image Resizer', path: '/image-resizer/', category: 'image', blurb: 'Resize images by pixels, percent or file size — quality kept.', keywords: 'resize scale dimension size kb percent shrink enlarge', hot: true },
  { name: 'Bulk Image Resizer', path: '/bulk-image-resizer/', category: 'image', blurb: 'Resize many images at once with the same settings.', keywords: 'bulk mass multiple batch resize images' },
  { name: 'Image Cropper', path: '/image-cropper/', category: 'image', blurb: 'Crop images to any size or aspect ratio.', keywords: 'crop cut trim aspect ratio image' },
  { name: 'Image Rotator', path: '/image-rotator/', category: 'image', blurb: 'Rotate images by 90° steps or fine angles.', keywords: 'rotate turn angle straighten image' },
  { name: 'Image Flipper', path: '/image-flipper/', category: 'image', blurb: 'Flip images horizontally or vertically (mirror).', keywords: 'flip mirror horizontal vertical reverse image' },
  { name: 'Image Border', path: '/image-border/', category: 'image', blurb: 'Add borders and frames around images.', keywords: 'border frame edge add outline image' },
  { name: 'Image Splitter', path: '/image-splitter/', category: 'image', blurb: 'Split one image into grid tiles or parts.', keywords: 'split cut tiles parts grid slice image' },
  { name: 'Image Combiner', path: '/image-combiner/', category: 'image', blurb: 'Merge multiple images side by side or stacked.', keywords: 'merge combine join stack images together' },
  { name: 'Image Collage', path: '/image-collage/', category: 'image', blurb: 'Make photo collages with grid layouts.', keywords: 'collage grid photos layout combine' },
  { name: 'Image Watermark', path: '/image-watermark/', category: 'image', blurb: 'Watermark images with text or a logo.', keywords: 'watermark logo text stamp protect image' },
  { name: 'Image Upscaler', path: '/image-upscaler/', category: 'image', blurb: 'AI upscaling 2x–8x — enlarge photos with sharp detail.', keywords: 'upscale enlarge bigger hd 4k ai quality enhance resolution', hot: true },
  { name: 'Image Blur', path: '/image-to-blur/', category: 'image', blurb: 'Blur photos or blur selected areas for privacy.', keywords: 'blur face privacy censor soften image' },
  { name: 'Image to Pixel', path: '/image-to-pixel/', category: 'image', blurb: 'Pixelate images — mosaic / 8-bit style censoring.', keywords: 'pixel pixelate mosaic censor 8bit image' },
  { name: 'Image to Black & White', path: '/image-to-bw/', category: 'image', blurb: 'Convert photos to black & white / grayscale.', keywords: 'black white bw grayscale mono desaturate image' },
  { name: 'Oil Painting Effect', path: '/image-to-oil-painting/', category: 'image', blurb: 'Turn photos into oil-painting style art.', keywords: 'oil painting art filter artistic image' },
  { name: 'Image to PDF', path: '/image-to-pdf/', category: 'image', blurb: 'Convert JPG/PNG photos into a single PDF.', keywords: 'image photo jpg png convert pdf' },
  { name: 'Image Color Picker', path: '/image-color-picker/', category: 'image', blurb: 'Pick exact HEX / RGB colors from any image.', keywords: 'color picker hex rgb eyedropper palette image' },
  { name: 'EXIF Viewer', path: '/image-exif-viewer/', category: 'image', blurb: 'View photo metadata — camera, GPS, settings.', keywords: 'exif metadata camera gps info viewer photo' },
  { name: 'EXIF Remover', path: '/image-exif-remover/', category: 'image', blurb: 'Strip EXIF metadata for privacy before sharing.', keywords: 'exif remove strip metadata privacy clean photo' },
  { name: 'Image Compressor', path: '/image-compressor/', category: 'image', blurb: 'Compress images to an exact KB target or quality level — all formats.', keywords: 'compress reduce size kb optimize jpeg png webp shrink smaller image', hot: true },
  { name: 'Image Converter', path: '/image-converter/', category: 'image', blurb: 'Convert JPG, PNG, WebP, TIFF, AVIF, HEIC and more — batch, no upload.', keywords: 'convert jpg png webp tiff avif heic bmp ico svg pdf format change image', hot: true },
];

const GENERATOR_TOOLS: SearchableTool[] = [
  { name: 'Password Generator', path: '/password-generator/', category: 'generators', blurb: 'Strong random passwords with strength meter.', keywords: 'password random secure strong generate symbols', hot: true },
  { name: 'Passphrase Generator', path: '/passphrase-generator/', category: 'generators', blurb: 'Memorable word-based passphrases.', keywords: 'passphrase words memorable diceware' },
  { name: 'UUID Generator', path: '/uuid-generator/', category: 'generators', blurb: 'Generate UUID v4 identifiers in bulk.', keywords: 'uuid guid v4 identifier unique generate' },
  { name: 'Hash Generator', path: '/hash-generator/', category: 'generators', blurb: 'SHA-256, SHA-1, MD5 hashes and checksums.', keywords: 'hash sha256 sha1 md5 checksum digest' },
  { name: 'Lorem Ipsum Generator', path: '/lorem-ipsum-generator/', category: 'generators', blurb: 'Placeholder text for designs and mockups.', keywords: 'lorem ipsum dummy placeholder text paragraphs' },
  { name: 'Color Palette Generator', path: '/color-palette-generator/', category: 'generators', blurb: 'Beautiful color palettes with HEX codes.', keywords: 'color palette scheme hex swatch generate' },
  { name: 'CSS Gradient Generator', path: '/css-gradient-generator/', category: 'generators', blurb: 'Linear and radial CSS gradients with code.', keywords: 'css gradient linear radial code color' },
  { name: 'Box Shadow Generator', path: '/box-shadow-generator/', category: 'generators', blurb: 'Design CSS box-shadows visually and copy the code.', keywords: 'box shadow css code design' },
  { name: 'Base64 Encoder & Decoder', path: '/base64-encoder-decoder/', category: 'generators', blurb: 'Encode or decode Base64 text and files.', keywords: 'base64 encode decode convert text file' },
  { name: 'URL Encoder & Decoder', path: '/url-encoder-decoder/', category: 'generators', blurb: 'Percent-encode or decode URLs and query strings.', keywords: 'url encode decode percent uri escape' },
  { name: 'Slug Generator', path: '/slug-generator/', category: 'generators', blurb: 'SEO-friendly URL slugs from any title.', keywords: 'slug url seo permalink slugify' },
  { name: 'Text Case Converter', path: '/text-case-converter/', category: 'generators', blurb: 'UPPER, lower, Title, camelCase, snake_case and more.', keywords: 'case upper lower title camel snake capitalize text' },
  { name: 'Dummy Data Generator', path: '/dummy-data-generator/', category: 'generators', blurb: 'Fake names, emails, addresses and JSON test data.', keywords: 'dummy fake mock data json names test' },
  { name: 'Robots.txt Generator', path: '/robots-txt-generator/', category: 'generators', blurb: 'Build robots.txt rules for search engines.', keywords: 'robots txt seo crawler sitemap disallow' },
  { name: 'Meta Tag Generator', path: '/meta-tag-generator/', category: 'generators', blurb: 'SEO + Open Graph meta tags for any page.', keywords: 'meta tags seo open graph og twitter head' },
];

const PDF_TOOLS: SearchableTool[] = [
  { name: 'Merge PDF', path: '/pdf-merger/', category: 'pdf', blurb: 'Combine multiple PDFs into one file, in order.', keywords: 'merge combine join unite add together pdf', hot: true },
  { name: 'Split PDF', path: '/pdf-splitter/', category: 'pdf', blurb: 'Split one PDF into many — by range, size or every-N pages.', keywords: 'split separate divide cut extract range pdf', hot: true },
  { name: 'Compress PDF', path: '/pdf-compressor/', category: 'pdf', blurb: 'Shrink PDF file size while keeping readable quality.', keywords: 'compress shrink reduce smaller size optimize kb mb', hot: true },
  { name: 'PDF Viewer', path: '/pdf-viewer/', category: 'pdf', blurb: 'Open and read any PDF in the browser with zoom and search.', keywords: 'view read open zoom search pdf' },
  { name: 'PDF Reader', path: '/pdf-reader/', category: 'pdf', blurb: 'Distraction-free reading with auto-scroll and night themes.', keywords: 'read reader auto scroll night theme book mode pdf' },
  { name: 'PDF Edit', path: '/pdf-edit/', category: 'pdf', blurb: 'Edit PDFs like a Word document — text, images and more.', keywords: 'edit change modify text word write pdf' },
  { name: 'PDF Flipper', path: '/pdf-flipper/', category: 'pdf', blurb: 'Mirror / flip PDF pages horizontally or vertically.', keywords: 'flip mirror reverse orientation pdf' },
  { name: 'Rotate PDF', path: '/pdf-rotator/', category: 'pdf', blurb: 'Rotate all or selected PDF pages and save permanently.', keywords: 'rotate turn orientation 90 180 degrees pdf' },
  { name: 'Crop PDF', path: '/pdf-crop/', category: 'pdf', blurb: 'Trim page margins or crop to a selected area.', keywords: 'crop trim margins cut edges area pdf' },
  { name: 'Remove PDF Pages', path: '/pdf-page-remover/', category: 'pdf', blurb: 'Delete unwanted pages from a PDF.', keywords: 'remove delete drop pages page pdf' },
  { name: 'Reorder PDF Pages', path: '/pdf-page-reorder/', category: 'pdf', blurb: 'Drag pages into any order and save.', keywords: 'reorder arrange sort move swap order pages pdf' },
  { name: 'Organize PDF', path: '/pdf-organizer/', category: 'pdf', blurb: 'Merge, reorder, rotate and delete pages in one place.', keywords: 'organize arrange manage merge rotate delete pages' },
  { name: 'Extract PDF Pages', path: '/pdf-extract-pages/', category: 'pdf', blurb: 'Pull selected pages out into a new PDF.', keywords: 'extract pull select pick out pages pdf' },
  { name: 'Watermark PDF', path: '/pdf-watermark/', category: 'pdf', blurb: 'Stamp text or image watermarks on every page.', keywords: 'watermark stamp logo text brand overlay pdf' },
  { name: 'Add Page Numbers to PDF', path: '/pdf-page-numbers/', category: 'pdf', blurb: 'Number pages with position, format and styling control.', keywords: 'page numbers numbering number paginate footer pdf' },
  { name: 'Bates Numbering', path: '/pdf-bates-numbering/', category: 'pdf', blurb: 'Sequential Bates stamps for legal documents.', keywords: 'bates legal sequential stamp numbering law' },
  { name: 'Protect PDF', path: '/pdf-protect/', category: 'pdf', blurb: 'Add a password and lock permissions on your PDF.', keywords: 'protect password lock encrypt secure permissions pdf' },
  { name: 'Unlock PDF', path: '/pdf-unlock/', category: 'pdf', blurb: 'Remove password protection from PDFs you own.', keywords: 'unlock remove password decrypt decrypting pdf' },
  { name: 'Sign PDF', path: '/pdf-sign/', category: 'pdf', blurb: 'Draw, type or upload your signature onto any PDF.', keywords: 'sign signature e-sign draw type initials sign pdf', hot: true },
  { name: 'Annotate PDF', path: '/pdf-annotate/', category: 'pdf', blurb: 'Highlight, draw, comment and mark up PDFs.', keywords: 'annotate highlight comment draw markup notes pen pdf' },
  { name: 'Add Text to PDF', path: '/pdf-add-text/', category: 'pdf', blurb: 'Write text anywhere on a PDF with full font control.', keywords: 'add write type insert text font pdf' },
  { name: 'Add Image to PDF', path: '/pdf-add-image/', category: 'pdf', blurb: 'Insert logos, stamps or photos into a PDF.', keywords: 'add insert image photo logo picture stamp pdf' },
  { name: 'PDF Link Editor', path: '/pdf-links/', category: 'pdf', blurb: 'Add, edit or remove clickable links inside a PDF.', keywords: 'link hyperlink url edit add clickable anchor pdf' },
  { name: 'PDF Header & Footer', path: '/pdf-header-footer/', category: 'pdf', blurb: 'Add running headers and footers to every page.', keywords: 'header footer heading title bottom top text pdf' },
  { name: 'PDF Background', path: '/pdf-background/', category: 'pdf', blurb: 'Change or add a page background color / image.', keywords: 'background color image behind pages pdf' },
  { name: 'Grayscale PDF', path: '/pdf-grayscale/', category: 'pdf', blurb: 'Convert a color PDF to black & white for printing.', keywords: 'grayscale black white bw mono print ink pdf' },
  { name: 'PDF Metadata', path: '/pdf-metadata/', category: 'pdf', blurb: 'View and edit PDF title, author, keywords and dates.', keywords: 'metadata info properties author title keywords edit pdf' },
  { name: 'Sanitize PDF', path: '/pdf-sanitize/', category: 'pdf', blurb: 'Strip scripts, metadata and hidden risks from PDFs.', keywords: 'sanitize clean safe strip scripts javascript metadata pdf' },
  { name: 'Compare PDF', path: '/pdf-compare/', category: 'pdf', blurb: 'Compare two PDFs side by side and spot differences.', keywords: 'compare diff difference two side by side pdf' },
  { name: 'PDF to Word', path: '/pdf-to-word/', category: 'pdf', blurb: 'Convert PDF to editable Word (.docx) documents.', keywords: 'word docx convert editable microsoft pdf', hot: true },
  { name: 'PDF to Text', path: '/pdf-to-text/', category: 'pdf', blurb: 'Extract plain text from any PDF.', keywords: 'text txt plain extract copy pdf' },
  { name: 'PDF to JPG', path: '/pdf-to-jpg/', category: 'pdf', blurb: 'Convert PDF pages to JPG/PNG images.', keywords: 'jpg jpeg png image picture convert pages pdf' },
  { name: 'PDF to HTML', path: '/pdf-to-html/', category: 'pdf', blurb: 'Convert PDF pages into HTML web content.', keywords: 'html web page convert code pdf' },
  { name: 'HTML to PDF', path: '/html-to-pdf/', category: 'pdf', blurb: 'Turn HTML or Markdown content into a clean PDF.', keywords: 'html markdown webpage convert pdf' },
  { name: 'PDF to Markdown', path: '/pdf-to-markdown/', category: 'pdf', blurb: 'Convert PDF documents to clean Markdown files.', keywords: 'markdown md convert headings pdf' },
  { name: 'PDF OCR', path: '/pdf-ocr/', category: 'pdf', blurb: 'Make scanned PDFs searchable with on-device OCR.', keywords: 'ocr scanned searchable text recognition recognize pdf' },
  { name: 'PDF Word Count', path: '/pdf-word-count/', category: 'pdf', blurb: 'Count words, characters and pages in a PDF.', keywords: 'word count words characters pages statistics pdf' },
  { name: 'PDF Booklet', path: '/pdf-booklet/', category: 'pdf', blurb: 'Re-order pages into a printable folded booklet.', keywords: 'booklet print fold saddle stitch pamphlet pdf' },
  { name: 'Fill PDF Form', path: '/pdf-form-filler/', category: 'pdf', blurb: 'Fill out fillable PDF forms and download the result.', keywords: 'fill form fillable fields acroform pdf' },
  { name: 'Create PDF Form', path: '/pdf-form-maker/', category: 'pdf', blurb: 'Build fillable PDF forms with text fields and boxes.', keywords: 'create make form fillable fields builder pdf' },
  { name: 'PDF Attachments', path: '/pdf-attachments/', category: 'pdf', blurb: 'View, add or extract files attached inside a PDF.', keywords: 'attachment embed files extract add pdf' },
  { name: 'PDF Bookmarks', path: '/pdf-bookmarks/', category: 'pdf', blurb: 'Add or edit the bookmark outline of a PDF.', keywords: 'bookmark outline toc contents navigation pdf' },
  { name: 'Extract Images from PDF', path: '/pdf-image-extract/', category: 'pdf', blurb: 'Save all images embedded in a PDF.', keywords: 'extract images photos save pictures pdf' },
  { name: 'Text to PDF', path: '/text-to-pdf/', category: 'pdf', blurb: 'Turn plain text or Markdown into a styled PDF.', keywords: 'text txt convert create pdf' },
  { name: 'Blank PDF', path: '/blank-pdf/', category: 'pdf', blurb: 'Create empty PDF pages in any size instantly.', keywords: 'blank empty create new page pdf' },
];

const DESIGN_TOOLS: SearchableTool[] = [
  { name: 'Book Cover Designer', path: '/book-cover-designer/', category: 'design', blurb: 'Design full-wrap book covers with templates and graphics.', keywords: 'book cover design template ebook kdp' },
  { name: 'Label & Cover Designer', path: '/label-cover-designer/', category: 'design', blurb: 'Design product labels and covers with QR / barcode support.', keywords: 'label cover product design sticker packaging' },
];

const MORE_TOOLS: SearchableTool[] = [
  // Category hub pages — searchable so users can jump straight to a category
  // landing (also surfaces in "barcode", "image", "generator", "pdf" queries).
  { name: 'All Barcode Tools', path: '/barcode/', category: 'barcode', blurb: 'Browse all 16 barcode tools — generate, scan, verify, label.', keywords: 'barcode hub browse all list symbology ean upc code128' },
  { name: 'All Image Tools', path: '/image-tools/', category: 'image', blurb: 'Browse all 21 image tools — resize, crop, compress, convert.', keywords: 'image hub browse all list photo picture editor convert' },
  { name: 'All Generators', path: '/generators/', category: 'generators', blurb: 'Browse all 16 generators — password, UUID, hash, palette.', keywords: 'generator hub browse all list random password uuid hash' },
  { name: 'All PDF Tools', path: '/pdf/', category: 'pdf', blurb: 'Browse all 40 PDF tools — merge, split, convert, sign.', keywords: 'pdf hub browse all list merge split convert compress' },
  { name: 'All Calculators', path: '/calculators/', category: 'more', blurb: 'Browse the full calculator suite — 160+ free calculators.', keywords: 'calculators hub browse all list financial math' },
  { name: 'Blog & Guides', path: '/blog/', category: 'more', blurb: 'Guides and tips for QR, barcode, PDF and tools.', keywords: 'blog guides articles tips how to' },
];

// ─── Index build (dedupe by path, precompute lowercase haystack) ───────────────

function slugOf(path: string): string {
  return path.replace(/\//g, ' ');
}

function buildEntry(t: SearchableTool): SearchableTool & { nameL: string; hay: string; slugL: string } {
  const nameL = t.name.toLowerCase();
  const slugL = slugOf(t.path);
  const hay = [nameL, slugL, t.keywords || '', t.blurb || '', TOOL_CATEGORY_LABELS[t.category].toLowerCase()].join(' ');
  return { ...t, nameL, hay, slugL };
}

const INDEX: Array<SearchableTool & { nameL: string; hay: string; slugL: string }> = (() => {
  const seen = new Set<string>();
  const out: Array<SearchableTool & { nameL: string; hay: string; slugL: string }> = [];
  // Auto-entries from the calculator catalog FIRST (134 tools with name+blurb).
  for (const c of NEW_CALCULATORS) {
    const p = `/${c.slug}/`;
    if (seen.has(p)) continue;
    seen.add(p);
    out.push(buildEntry({
      name: c.name,
      path: p,
      category: 'calculators',
      blurb: c.blurb,
      keywords: c.name.toLowerCase(),
    }));
  }
  const curated = [
    ...QR_TOOLS,
    ...BARCODE_TOOLS,
    ...BASE_CALCULATORS,
    ...IMAGE_TOOLS,
    ...GENERATOR_TOOLS,
    ...PDF_TOOLS,
    ...DESIGN_TOOLS,
    ...MORE_TOOLS,
  ];
  for (const t of curated) {
    if (seen.has(t.path)) continue;
    seen.add(t.path);
    out.push(buildEntry(t));
  }
  return out;
})();

export const TOOL_SEARCH_INDEX_SIZE = INDEX.length;

// ─── Hot list (default dialog view) ────────────────────────────────────────────

const HOT_TOOLS: Array<SearchableTool & { nameL: string; hay: string; slugL: string }> =
  INDEX.filter((t) => t.hot);

// ─── Smart search ──────────────────────────────────────────────────────────────

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeQuery(q: string): string {
  return q.toLowerCase().trim().replace(/\s+/g, ' ');
}

/**
 * Search all tools. Every query word must match somewhere (name, slug,
 * keywords, blurb or category) — that makes multi-word queries like
 * "pdf merge" or "resize image" precise while single words stay instant.
 */
export function searchTools(query: string, limit = 18): Array<SearchableTool & { score: number }> {
  const q = normalizeQuery(query);
  if (q.length === 0) return [];
  const tokens = q.split(' ');
  const results: Array<{ t: SearchableTool & { nameL: string; hay: string; slugL: string }; score: number }> = [];

  for (const t of INDEX) {
    let total = 0;
    let all = true;
    for (const tok of tokens) {
      let s = 0;
      if (t.nameL === tok) s = 130;
      else if (t.nameL.startsWith(tok)) s = 100;
      else if (new RegExp(`\\b${escapeRegExp(tok)}`).test(t.nameL)) s = 80;
      else if (t.nameL.includes(tok)) s = 55;
      else if (t.slugL.includes(tok)) s = 40;
      else if (new RegExp(`\\b${escapeRegExp(tok)}`).test(t.hay)) s = 30;
      else if (t.hay.includes(tok)) s = 16;
      if (s === 0) { all = false; break; }
      total += s;
    }
    if (!all) continue;
    total += 25; // all-words-matched bonus
    if (t.hot) total += 6;
    results.push({ t, score: total });
  }

  results.sort((a, b) => b.score - a.score || a.t.nameL.localeCompare(b.t.nameL));
  return results.slice(0, limit).map((r) => ({ ...r.t, score: r.score }));
}

/** Tools shown when the search dialog opens with an empty query. */
export function hotTools(): SearchableTool[] {
  return HOT_TOOLS;
}
