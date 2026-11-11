// ─────────────────────────────────────────────────────────────────────────
// Barcode Catalog — comprehensive list of 100+ barcode types matching TEC-IT
// (barcode.tec-it.com). All rendered 100% in the browser via bwip-js (BWIPP).
// Every sample below has been self-test verified to render without error.
// NOTE: This is a *different* module from barcode-types.ts (which holds the
// BarcodeFormat/QRContentType utilities). This file is the user-facing catalog
// of symbologies offered in the Barcode Generator tool.
// ─────────────────────────────────────────────────────────────────────────

export interface BarcodeType {
  id: string;
  name: string;
  desc: string;
  sample: string;
  hint: string;
}

export interface BarcodeCategory {
  label: string;
  types: BarcodeType[];
}

export const BARCODE_CATEGORIES: BarcodeCategory[] = [
  // ── 1. Linear Codes (1D) ──────────────────────────────────────────────
  {
    label: 'Linear Codes',
    types: [
      { id: 'code128', name: 'Code 128', desc: 'Most popular — retail, shipping, logistics', sample: 'ABC-1234', hint: 'Any ASCII text (alphanumeric)' },
      { id: 'code39', name: 'Code 39', desc: 'Industrial, automotive, defense', sample: 'ABC123', hint: 'Uppercase A-Z, 0-9 and - . $ / + % SPACE' },
      { id: 'code39ext', name: 'Code 39 Extended', desc: 'Full ASCII Code 39', sample: 'abc-123', hint: 'Any ASCII text (full ASCII via shift pairs)' },
      { id: 'code93', name: 'Code 93', desc: 'Compact linear code', sample: 'ABC-123', hint: 'Uppercase A-Z, 0-9 and - . $ / + % SPACE' },
      { id: 'code93ext', name: 'Code 93 Extended', desc: 'Full ASCII Code 93', sample: 'abc-123', hint: 'Any ASCII text (full ASCII)' },
      { id: 'code11', name: 'Code 11', desc: 'Telecom equipment labeling', sample: '123-456', hint: 'Digits 0-9 and hyphen' },
      { id: 'code32', name: 'Italian Pharmacode', desc: 'Italian pharmaceutical products', sample: '01234567', hint: '8 digits (numeric)' },
      { id: 'code49', name: 'Code 49', desc: 'Stacked linear multi-row', sample: 'ABC1234', hint: 'Any ASCII text' },
      { id: 'code16k', name: 'Code 16K', desc: 'Stacked linear multi-row', sample: 'ABC1234', hint: 'Any ASCII text' },
      { id: 'codablockf', name: 'Codablock F', desc: 'Stacked linear code', sample: 'ABC1234', hint: 'Any ASCII text' },
      { id: 'codeone', name: 'Code One', desc: '2D matrix code (Code One)', sample: 'ABC-1234', hint: 'Any ASCII text' },
      { id: 'msi', name: 'MSI Plessey', desc: 'Retail shelving / inventory', sample: '123456', hint: 'Digits 0-9' },
      { id: 'plessey', name: 'Plessey UK', desc: 'Cataloging (historical)', sample: '1234ABCD', hint: 'Hex: 0-9 A-F' },
      { id: 'telepen', name: 'Telepen', desc: 'Library / security systems', sample: 'ABC-1234', hint: 'Any ASCII text' },
      { id: 'telepennumeric', name: 'Telepen Numeric', desc: 'Numeric Telepen variant', sample: '123456', hint: 'Digits 0-9' },
      { id: 'rationalizedCodabar', name: 'Codabar', desc: 'Libraries, blood banks, parcels', sample: 'A12345B', hint: 'Digits + start/stop A B C D' },
      { id: 'channelcode', name: 'Channel Code', desc: 'High-density numeric', sample: '12345', hint: 'Digits 0-9' },
      { id: 'bc412', desc: 'Semiconductor wafer ID', name: 'BC412', sample: 'ABCDEFGH', hint: 'Uppercase A-Z 0-9' },
      { id: 'flattermarken', name: 'Flattermarken', desc: 'Postal sorting (historical)', sample: '12345', hint: 'Digits 0-9' },
      { id: 'posicode', name: 'PosiCode', desc: 'High-density numeric', sample: '123456', hint: 'Digits 0-9' },
    ],
  },
  // ── 2. Code 2 of 5 Family ────────────────────────────────────────────
  {
    label: 'Code 2 of 5 Family',
    types: [
      { id: 'code2of5', name: 'Code 25', desc: 'Standard 2 of 5', sample: '123456', hint: 'Digits 0-9' },
      { id: 'interleaved2of5', name: 'Interleaved 2 of 5 (ITF)', desc: 'Warehousing, distribution, packaging', sample: '12345678', hint: 'Even number of digits 0-9' },
      { id: 'itf14', name: 'ITF-14', desc: 'Shipping containers / GTIN-14', sample: '01234567890128', hint: '13-14 digits (numeric)' },
      { id: 'iata2of5', name: 'IATA 2 of 5', desc: 'Airline baggage tracking', sample: '123456', hint: 'Digits 0-9' },
      { id: 'industrial2of5', name: 'Industrial 2 of 5', desc: 'Industrial sorting', sample: '123456', hint: 'Digits 0-9' },
      { id: 'matrix2of5', name: 'Matrix 2 of 5', desc: 'Warehouse shelving', sample: '123456', hint: 'Digits 0-9' },
      { id: 'coop2of5', name: 'COOP 2 of 5', desc: 'Co-op retail', sample: '123456', hint: 'Digits 0-9' },
      { id: 'datalogic2of5', name: 'Datalogic 2 of 5', desc: 'Datalogic retail', sample: '123456', hint: 'Digits 0-9' },
    ],
  },
  // ── 3. EAN / UPC (Retail) ─────────────────────────────────────────────
  {
    label: 'EAN / UPC',
    types: [
      { id: 'ean13', name: 'EAN-13', desc: 'European product barcode (retail)', sample: '123456789012', hint: '12-13 digits (checksum auto)' },
      { id: 'ean8', name: 'EAN-8', desc: 'Compact European retail', sample: '1234567', hint: '7-8 digits (numeric)' },
      { id: 'ean14', name: 'EAN-14 / GTIN-14', desc: 'Shipping containers (GS1)', sample: '(01)12345678901231', hint: 'GS1 AI (01) + 14-digit GTIN' },
      { id: 'upca', name: 'UPC-A', desc: 'North American retail barcode', sample: '12345678901', hint: '11-12 digits (numeric)' },
      { id: 'upce', name: 'UPC-E', desc: 'Compact UPC for small products', sample: '1234567', hint: '6-8 digits (numeric)' },
      { id: 'ean2', name: 'EAN-2 Addon', desc: '2-digit addon (price)', sample: '12', hint: 'Exactly 2 digits' },
      { id: 'ean5', name: 'EAN-5 Addon', desc: '5-digit addon (price)', sample: '12345', hint: 'Exactly 5 digits' },
      { id: 'isbn', name: 'ISBN', desc: 'Book identification', sample: '978-1-23456-789-7', hint: 'ISBN with dashes (978/979 prefix)' },
      { id: 'ismn', name: 'ISMN', desc: 'Music score identification', sample: '979-0-12345-678-5', hint: 'ISMN with dashes (979-0 prefix)' },
      { id: 'issn', name: 'ISSN', desc: 'Periodical identification', sample: '0317-8595', hint: 'ISSN format XXXX-XXXX (with check)' },
      { id: 'sscc18', name: 'SSCC-18', desc: 'Serial Shipping Container Code', sample: '(00)123456789012345675', hint: 'GS1 AI (00) + 17-18 digits' },
      { id: 'pzn', name: 'PZN', desc: 'Pharmazentralnummer (Germany)', sample: '123456', hint: '6-7 digits (PZN-7)' },
    ],
  },
  // ── 4. 2D Codes ───────────────────────────────────────────────────────
  {
    label: '2D Codes',
    types: [
      { id: 'qrcode', name: 'QR Code', desc: 'Most popular 2D code — URLs, text, Wi-Fi, payments', sample: 'https://qrendless.pro', hint: 'Any text (URL, plain text, numbers)' },
      { id: 'microqrcode', name: 'Micro QR Code', desc: 'Compact QR for small spaces', sample: '1234', hint: 'Short text (alphanumeric)' },
      { id: 'datamatrix', name: 'Data Matrix', desc: 'Pharmaceutical, electronics, small items', sample: 'ABC-1234', hint: 'Any text (ECC200)' },
      { id: 'datamatrixrectangular', name: 'Data Matrix Rectangular', desc: 'Rectangular Data Matrix', sample: 'ABC-1234', hint: 'Any text' },
      { id: 'datamatrixrectangularextension', name: 'Data Matrix Rectangular Extension', desc: 'Rectangular extension', sample: 'ABC-1234', hint: 'Any text' },
      { id: 'pdf417', name: 'PDF417', desc: 'Logistics, ID cards, high-capacity', sample: 'ABC-1234', hint: 'Any text (up to ~2KB)' },
      { id: 'pdf417compact', name: 'Compact PDF417', desc: 'Compact PDF417 variant', sample: 'ABC-1234', hint: 'Any text' },
      { id: 'micropdf417', name: 'MicroPDF417', desc: 'Compact version of PDF417', sample: 'ABC-1234', hint: 'Any text' },
      { id: 'azteccode', name: 'Aztec Code', desc: 'Transport tickets, boarding passes', sample: 'ABC-1234', hint: 'Any text' },
      { id: 'azteccodecompact', name: 'Compact Aztec Code', desc: 'Compact Aztec variant', sample: 'ABC-1234', hint: 'Any text' },
      { id: 'aztecrune', name: 'Aztec Runes', desc: 'Small Aztec rune markers', sample: '123', hint: 'Integer 0-255' },
      { id: 'maxicode', name: 'MaxiCode', desc: 'UPS shipping labels', sample: 'ABC-1234', hint: 'Any text (fixed size)' },
      { id: 'hanxin', name: 'Han Xin Code', desc: 'Chinese 2D code (GB/T)', sample: 'ABC-1234', hint: 'Any text (incl. Chinese)' },
      { id: 'dotcode', name: 'DotCode', desc: 'High-speed marking (tobacco, pharma)', sample: 'ABC-1234', hint: 'Any text' },
      { id: 'ultracode', name: 'Ultracode', desc: 'Ultra high-density 2D', sample: 'ABC-1234', hint: 'Any text' },
      { id: 'swissqrcode', name: 'Swiss QR Code', desc: 'Swiss QR-bill payment', sample: 'SP;QRR;1234;CHF;John;Test', hint: 'Structured QR-bill format' },
    ],
  },
  // ── 5. GS1 DataBar ────────────────────────────────────────────────────
  {
    label: 'GS1 DataBar',
    types: [
      { id: 'databaromni', name: 'GS1 DataBar Omni', desc: 'Retail POS scanning (omnidirectional)', sample: '(01)12345678901231', hint: 'GS1 AI (01) + 14-digit GTIN' },
      { id: 'databarstacked', name: 'GS1 DataBar Stacked', desc: 'Fresh produce labels', sample: '(01)12345678901231', hint: 'GS1 AI (01) + 14-digit GTIN' },
      { id: 'databarstackedomni', name: 'GS1 DataBar Stacked Omni', desc: 'Stacked omnidirectional', sample: '(01)12345678901231', hint: 'GS1 AI (01) + 14-digit GTIN' },
      { id: 'databartruncated', name: 'GS1 DataBar Truncated', desc: 'Truncated variant', sample: '(01)12345678901231', hint: 'GS1 AI (01) + 14-digit GTIN' },
      { id: 'databarlimited', name: 'GS1 DataBar Limited', desc: 'Fresh meat labels', sample: '(01)01234567890128', hint: 'GS1 AI (01) + 14-digit GTIN (starts 0)' },
      { id: 'databarexpanded', name: 'GS1 DataBar Expanded', desc: 'Coupons, variable weight', sample: '(01)12345678901231', hint: 'GS1 AI (01) + 14-digit GTIN' },
      { id: 'databarexpandedstacked', name: 'GS1 DataBar Expanded Stacked', desc: 'Stacked expanded variant', sample: '(01)12345678901231', hint: 'GS1 AI (01) + 14-digit GTIN' },
    ],
  },
  // ── 6. GS1 Composite & GS1 ───────────────────────────────────────────
  {
    label: 'GS1 & GS1 Composite',
    types: [
      { id: 'gs1-128', name: 'GS1-128', desc: 'GS1 application identifiers (shipping)', sample: '(01)12345678901231', hint: 'GS1 AI in parentheses' },
      { id: 'gs1datamatrix', name: 'GS1 Data Matrix', desc: 'GS1 Data Matrix (healthcare)', sample: '(01)12345678901231', hint: 'GS1 AI in parentheses' },
      { id: 'gs1datamatrixrectangular', name: 'GS1 Data Matrix Rectangular', desc: 'Rectangular GS1 Data Matrix', sample: '(01)12345678901231', hint: 'GS1 AI in parentheses' },
      { id: 'gs1qrcode', name: 'GS1 QR Code', desc: 'GS1 QR Code', sample: '(01)12345678901231', hint: 'GS1 AI in parentheses' },
      { id: 'gs1dotcode', name: 'GS1 DotCode', desc: 'GS1 DotCode', sample: '(01)12345678901231', hint: 'GS1 AI in parentheses' },
      { id: 'gs1dldatamatrix', name: 'GS1 Digital Link DM', desc: 'GS1 Digital Link Data Matrix', sample: 'https://id.gs1.org/01/12345678901231', hint: 'GS1 Digital Link URL' },
      { id: 'gs1dlqrcode', name: 'GS1 Digital Link QR', desc: 'GS1 Digital Link QR Code', sample: 'https://id.gs1.org/01/12345678901231', hint: 'GS1 Digital Link URL' },
      { id: 'gs1-cc', name: 'GS1 Composite 2D', desc: 'GS1 Composite 2D component', sample: '(10)BATCH123', hint: 'GS1 AI in parentheses' },
      { id: 'ean13composite', name: 'EAN-13 Composite', desc: 'EAN-13 + 2D component', sample: '123456789012|(10)BATCH123', hint: 'linear|(AI) composite (| separator)' },
      { id: 'ean8composite', name: 'EAN-8 Composite', desc: 'EAN-8 + 2D component', sample: '1234567|(10)BATCH123', hint: 'linear|(AI) composite (| separator)' },
      { id: 'upcacomposite', name: 'UPC-A Composite', desc: 'UPC-A + 2D component', sample: '12345678901|(10)BATCH123', hint: 'linear|(AI) composite (| separator)' },
      { id: 'upcecomposite', name: 'UPC-E Composite', desc: 'UPC-E + 2D component', sample: '1234567|(10)BATCH123', hint: 'linear|(AI) composite (| separator)' },
      { id: 'gs1-128composite', name: 'GS1-128 Composite', desc: 'GS1-128 + 2D component', sample: '(01)12345678901231|(10)BATCH123', hint: 'linear|(AI) composite (| separator)' },
      { id: 'databaromnicomposite', name: 'GS1 DataBar Omni Composite', desc: 'DataBar Omni + 2D component', sample: '(01)12345678901231|(10)BATCH123', hint: 'linear|(AI) composite (| separator)' },
      { id: 'databarstackedcomposite', name: 'GS1 DataBar Stacked Composite', desc: 'DataBar Stacked + 2D', sample: '(01)12345678901231|(10)BATCH123', hint: 'linear|(AI) composite (| separator)' },
      { id: 'databarstackedomnicomposite', name: 'GS1 DataBar Stacked Omni Composite', desc: 'DataBar Stacked Omni + 2D', sample: '(01)12345678901231|(10)BATCH123', hint: 'linear|(AI) composite (| separator)' },
      { id: 'databartruncatedcomposite', name: 'GS1 DataBar Truncated Composite', desc: 'DataBar Truncated + 2D', sample: '(01)12345678901231|(10)BATCH123', hint: 'linear|(AI) composite (| separator)' },
      { id: 'databarlimitedcomposite', name: 'GS1 DataBar Limited Composite', desc: 'DataBar Limited + 2D', sample: '(01)12345678901231|(10)BATCH123', hint: 'linear|(AI) composite (| separator)' },
      { id: 'databarexpandedcomposite', name: 'GS1 DataBar Expanded Composite', desc: 'DataBar Expanded + 2D', sample: '(01)12345678901231|(10)BATCH123', hint: 'linear|(AI) composite (| separator)' },
      { id: 'databarexpandedstackedcomposite', name: 'GS1 DataBar Expanded Stacked Composite', desc: 'DataBar Exp Stacked + 2D', sample: '(01)12345678901231|(10)BATCH123', hint: 'linear|(AI) composite (| separator)' },
    ],
  },
  // ── 7. HIBC (Health Industry) ─────────────────────────────────────────
  {
    label: 'HIBC (Health Industry)',
    types: [
      { id: 'hibccode128', name: 'HIBC Code 128', desc: 'Healthcare products', sample: 'ABC123', hint: 'HIBC alphanumeric' },
      { id: 'hibccode39', name: 'HIBC Code 39', desc: 'Healthcare (Code 39)', sample: 'ABC123', hint: 'HIBC uppercase alphanumeric' },
      { id: 'hibcpdf417', name: 'HIBC PDF417', desc: 'Healthcare PDF417', sample: 'ABC123', hint: 'HIBC alphanumeric' },
      { id: 'hibcmicropdf417', name: 'HIBC MicroPDF417', desc: 'Healthcare MicroPDF417', sample: 'ABC123', hint: 'HIBC alphanumeric' },
      { id: 'hibcdatamatrix', name: 'HIBC Data Matrix', desc: 'Healthcare Data Matrix', sample: 'ABC123', hint: 'HIBC alphanumeric' },
      { id: 'hibcdatamatrixrectangular', name: 'HIBC Data Matrix Rectangular', desc: 'Healthcare DM Rectangular', sample: 'ABC123', hint: 'HIBC alphanumeric' },
      { id: 'hibcqrcode', name: 'HIBC QR Code', desc: 'Healthcare QR Code', sample: 'ABC123', hint: 'HIBC alphanumeric' },
      { id: 'hibcazteccode', name: 'HIBC Aztec Code', desc: 'Healthcare Aztec', sample: 'ABC123', hint: 'HIBC alphanumeric' },
      { id: 'hibccodablockf', name: 'HIBC Codablock F', desc: 'Healthcare Codablock F', sample: 'ABC123', hint: 'HIBC alphanumeric' },
    ],
  },
  // ── 8. Postal Codes ───────────────────────────────────────────────────
  {
    label: 'Postal Codes',
    types: [
      { id: 'postnet', name: 'USPS POSTNET', desc: 'USPS delivery point barcode', sample: '12345678901', hint: '5/9/11 digits (ZIP)' },
      { id: 'planet', name: 'USPS PLANET', desc: 'USPS tracking', sample: '12345678901', hint: '11-13 digits' },
      { id: 'onecode', name: 'USPS Intelligent Mail', desc: 'USPS OneCode (IMb)', sample: '12345678901234567890', hint: '20 digits / 31 chars' },
      { id: 'royalmail', name: 'Royal Mail 4-State', desc: 'UK postal sorting', sample: 'AB12CD', hint: 'Capital letters and digits' },
      { id: 'auspost', name: 'AusPost 4-State', desc: 'Australia Post customer code', sample: '1134567890', hint: 'Starts with FCC (11/45/59/62/87/92)' },
      { id: 'japanpost', name: 'Japan Post', desc: 'Japanese postal code', sample: '1234567890-AB', hint: 'Digits + alphanumeric' },
      { id: 'kix', name: 'KIX (Netherlands)', desc: 'Dutch postal sorting (KIX)', sample: '1234AB', hint: 'Dutch postcode chars' },
      { id: 'identcode', name: 'Deutsche Post Identcode', desc: 'German post identcode', sample: '12345678901', hint: '11-12 digits (numeric)' },
      { id: 'leitcode', name: 'Deutsche Post Leitcode', desc: 'German post leitcode', sample: '1234567890123', hint: '13-14 digits (numeric)' },
      { id: 'daft', name: 'Custom 4-State', desc: 'Custom 4-state symbology', sample: 'DAFTDAFT', hint: 'Letters D A F T only' },
      { id: 'mands', name: 'Marks & Spencer', desc: 'M&S private barcode', sample: '12345670', hint: '7-8 digits (EAN-8 check)' },
    ],
  },
  // ── 9. Pharmaceutical ─────────────────────────────────────────────────
  {
    label: 'Pharmaceutical',
    types: [
      { id: 'pharmacode', name: 'Pharmacode (Binary)', desc: 'Pharmaceutical binary code', sample: '12345', hint: 'Integer 3-131070' },
      { id: 'pharmacode2', name: 'Two-track Pharmacode', desc: 'Two-track pharmaceutical code', sample: '12345', hint: 'Digits (numeric)' },
    ],
  },
];

// Flatten for quick lookup
export const ALL_BARCODE_TYPES: BarcodeType[] = BARCODE_CATEGORIES.flatMap(c => c.types);

export const TOTAL_BARCODE_TYPES = ALL_BARCODE_TYPES.length;

// Pre-computed Map for O(1) lookup by id (was O(n) linear .find() — caused lag with 120+ types)
const BARCODE_TYPE_MAP = new Map<string, BarcodeType>(ALL_BARCODE_TYPES.map(t => [t.id, t]));

// Find a barcode type by id — O(1) Map lookup (was O(n) .find() — caused lag)
export function findBarcodeType(id: string): BarcodeType | undefined {
  return BARCODE_TYPE_MAP.get(id);
}

// ─── Clean URL slugs (matching TEC-IT's per-type clean URLs) ──────────────────
// Converts the human-readable type name into a clean, SEO-friendly URL slug.
// e.g. "Code 128" → "code-128", "GS1 DataBar Expanded Composite" → "gs1-databar-expanded-composite",
//      "Codabar" (id rationalizedCodabar) → "codabar"
export function slugifyBarcodeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\(.*?\)/g, '')   // drop parentheticals like "(Binary)"
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Pre-computed id → slug map (with collision de-duplication)
export const BARCODE_SLUGS: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  const seen = new Set<string>();
  for (const t of ALL_BARCODE_TYPES) {
    const base = slugifyBarcodeName(t.name);
    let slug = base;
    let n = 2;
    while (seen.has(slug)) {
      slug = `${base}-${n++}`;
    }
    seen.add(slug);
    map[t.id] = slug;
  }
  return map;
})();

// Reverse lookup: slug → barcode type
export function findBarcodeTypeBySlug(slug: string): BarcodeType | undefined {
  const id = Object.entries(BARCODE_SLUGS).find(([, s]) => s === slug)?.[0];
  return id ? findBarcodeType(id) : undefined;
}

// Get the clean URL slug for a barcode type id
export function getBarcodeSlug(id: string): string {
  return BARCODE_SLUGS[id] || slugifyBarcodeName(id);
}

// All slugs (for generateStaticParams)
export const ALL_BARCODE_SLUGS: string[] = Object.values(BARCODE_SLUGS);
